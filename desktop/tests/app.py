#!/usr/bin/env python3
"""Uses the real app as a person would, against stand-ins for the IngUn account and Google Drive:
python3 app.py <program built with the feature testing> [folder for screenshots]"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
import http.server

program = os.path.abspath(sys.argv[1])
shots = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if shots:
    shots.mkdir(parents=True, exist_ok=True)
work = pathlib.Path(tempfile.mkdtemp(prefix="ingun-notes-"))

# Google Drive and the IngUn account, in memory.
files, account_items, counter = {}, {}, [0]
lock = threading.Lock()


def next_id():
    counter[0] += 1
    return f"f{counter[0]:04d}"


class Server(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *_):
        pass

    def reply(self, status, body=b"", kind="application/json"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        return self.rfile.read(int(self.headers.get("Content-Length") or 0))

    def authorized(self):
        return self.headers.get("Authorization", "").startswith("Bearer ")

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(url.query)
        with lock:
            if url.path == "/drive/v3/about":
                return self.reply(200, {"user": {"emailAddress": "tester@gmail.com"}})
            if url.path == "/drive/v3/files":
                query = q.get("q", [""])[0]
                live = [f for f in files.values() if not f["trashed"]]
                if "appProperties has" in query:
                    found = [f for f in live if f["meta"].get("appProperties", {}).get("ingun") == "notes"]
                else:
                    parent = re.search(r"'([^']+)' in parents", query)[1]
                    found = [f for f in live if parent in f["meta"].get("parents", [])]
                return self.reply(200, {"files": [{"id": f["id"], "name": f["meta"].get("name"), "version": str(f["version"]), "appProperties": f["meta"].get("appProperties", {})} for f in found]})
            m = re.fullmatch(r"/drive/v3/files/([^/]+)", url.path)
            if m and m[1] in files:
                f = files[m[1]]
                if q.get("alt") == ["media"]:
                    return self.reply(200, f["data"])
                return self.reply(200, {"id": f["id"], "trashed": f["trashed"]})
        self.reply(404, {"error": "not found"})

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        data = self.body()
        with lock:
            if url.path == "/token":
                form = urllib.parse.parse_qs(data.decode())
                if form.get("grant_type") == ["authorization_code"] and form.get("code") == ["test-code"] and form.get("code_verifier"):
                    return self.reply(200, {"access_token": "g-access", "refresh_token": "g-refresh", "expires_in": 3600})
                if form.get("grant_type") == ["refresh_token"] and form.get("refresh_token") == ["g-refresh"]:
                    return self.reply(200, {"access_token": "g-access", "expires_in": 3600})
                return self.reply(400, {"error": "invalid_grant"})
            if url.path == "/revoke":
                return self.reply(200, {})
            if url.path == "/drive/v3/files":
                meta = json.loads(data)
                fid = next_id()
                files[fid] = {"id": fid, "meta": meta, "data": b"", "version": 1, "trashed": False}
                return self.reply(200, {"id": fid})
            if url.path == "/upload/drive/v3/files":
                meta, content = multipart(data)
                fid = next_id()
                files[fid] = {"id": fid, "meta": meta, "data": content, "version": 1, "trashed": False}
                return self.reply(200, {"id": fid, "version": "1"})
            # The IngUn account.
            if url.path == "/auth/v1/token":
                j = json.loads(data)
                if j.get("password") == "wrong-password":
                    return self.reply(400, {"error_code": "invalid_credentials"})
                return self.reply(200, {"access_token": "a-access", "refresh_token": "a-refresh-" + next_id(), "expires_in": 3600, "user": {"email": j.get("email", "me@example.com")}})
            if url.path == "/functions/v1/signup":
                return self.reply(200, {})
            if url.path == "/auth/v1/logout":
                return self.reply(204)
            if url.path == "/rest/v1/rpc/sync":
                j = json.loads(data)
                assert j["p_app"] == "notes"
                for item in j["p_items"]:
                    old = account_items.get(item["key"])
                    if not old or item["changed"] > old["changed"]:
                        account_items[item["key"]] = item
                return self.reply(200, list(account_items.values()))
        self.reply(404, {})

    def do_PATCH(self):
        url = urllib.parse.urlparse(self.path)
        data = self.body()
        with lock:
            m = re.fullmatch(r"/upload/drive/v3/files/([^/]+)", url.path)
            if m and m[1] in files:
                meta, content = multipart(data)
                f = files[m[1]]
                f["meta"].update(meta)
                f["data"], f["version"] = content, f["version"] + 1
                return self.reply(200, {"id": f["id"], "version": str(f["version"])})
            m = re.fullmatch(r"/drive/v3/files/([^/]+)", url.path)
            if m and m[1] in files:
                files[m[1]]["trashed"] = bool(json.loads(data).get("trashed"))
                files[m[1]]["version"] += 1
                return self.reply(200, {"id": m[1]})
        self.reply(404, {})


def multipart(data):
    boundary = data.split(b"\r\n", 1)[0]
    parts = [p.split(b"\r\n\r\n", 1)[1].rstrip(b"\r\n") for p in data.split(boundary)[1:-1]]
    return json.loads(parts[0]), parts[1]


class Quiet(http.server.ThreadingHTTPServer):
    daemon_threads = True


server = Quiet(("127.0.0.1", 0), Server)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
environment = {k: v for k, v in os.environ.items() if "proxy" not in k.lower()} | {
    "INGUN_VAULT_FILES": "1", "INGUN_ACCOUNT": base, "INGUN_GOOGLE_ID": "test.apps.googleusercontent.com", "INGUN_GOOGLE_TOKEN": base + "/token",
    "INGUN_GOOGLE_REVOKE": base + "/revoke", "INGUN_GOOGLE_API": base + "/drive/v3", "INGUN_GOOGLE_UPLOAD": base + "/upload/drive/v3", "BROWSER": "true",
}


class App:
    def __init__(self, name, lang="th", theme="light"):
        self.profile = work / name
        self.profile.mkdir()
        (self.profile / "settings.json").write_text(json.dumps({"lang": lang, "theme": theme}), encoding="utf-8")
        self.process = subprocess.Popen([program], env=environment | {"INGUN_PROFILE": str(self.profile)})
        self.until("the window", lambda: self.run("document.querySelector('#page') && window.receive ? 1 : 0") == 1, 40)
        self.run("window.__said = []; const r = window.receive; window.receive = (m) => { window.__said.push(m); r(m); }; 1")

    def run(self, script, seconds=10):
        (self.profile / "did").unlink(missing_ok=True)
        # The page allows no eval, so a script that does more than give a value ends with "; 1", which becomes a return.
        script = script.strip()
        body = script[:-3] + "; return 1" if script.endswith("; 1") else "return " + script
        (self.profile / "do.new").write_text(f"JSON.stringify((() => {{ {body}; }})())", encoding="utf-8")
        (self.profile / "do.new").rename(self.profile / "do")
        end = time.time() + seconds
        while time.time() < end:
            try:
                text = (self.profile / "did").read_text(encoding="utf-8")
                value = json.loads(text)
                return json.loads(value) if isinstance(value, str) else value
            except (FileNotFoundError, json.JSONDecodeError):
                time.sleep(0.05)
        return None

    def until(self, what, check, seconds=20):
        end = time.time() + seconds
        while time.time() < end:
            try:
                if check():
                    return
            except Exception:
                pass
            time.sleep(0.2)
        raise SystemExit(f"FAILED: {what}")

    def shot(self, name):
        if not shots:
            return
        time.sleep(0.6)
        if shutil.which("import"):
            subprocess.run(["import", "-window", "root", str(shots / f"{name}.png")], check=False)
        elif shutil.which("screencapture"):
            subprocess.run(["screencapture", "-x", str(shots / f"{name}.png")], check=False)

    def quit(self):
        self.process.terminate()
        self.process.wait(10)


def step(text):
    print("·", text, flush=True)


step("first start, empty")
a = App("a")
a.shot("1-empty")

step("a note and a list")
a.run("newNote(false); 1")
a.until("editor opens", lambda: a.run("document.querySelector('#editor').open"))
a.run("""(() => { const d = document.querySelector('#editor');
  const t = d.querySelector('.t'); t.value = 'ทริปเชียงใหม่'; t.dispatchEvent(new Event('input'));
  const b = d.querySelector('textarea'); b.value = 'จองรถตู้\\nซื้อของฝากที่ตลาดวโรรส'; b.dispatchEvent(new Event('input')); return 1 })()""")
a.shot("2-editor")
a.run("closeEditor(false); 1")
a.run("newNote(true); 1")
a.run("""(() => { const d = document.querySelector('#editor');
  const t = d.querySelector('.t'); t.value = 'ซื้อของ'; t.dispatchEvent(new Event('input'));
  ['นม', 'ไข่', 'ขนมปัง'].forEach((x, i) => { const rows = d.querySelectorAll('.row input[type=text]'); const r = rows[rows.length - 1]; r.value = x; r.dispatchEvent(new Event('input')); if (i < 2) addItem(editing, editing.items[editing.items.length - 1]); });
  d.querySelector('.row input[type=checkbox]').click(); return 1 })()""")
a.run("editing.color = 'yellow'; editing.pinned = true; editing.labels = ['บ้าน']; flush(); closeEditor(false); 1")
a.until("both notes saved", lambda: len(json.loads((a.profile / "notes.json").read_text(encoding="utf-8"))) == 2 and "yellow" in (a.profile / "notes.json").read_text(encoding="utf-8"))
saved = json.loads((a.profile / "notes.json").read_text(encoding="utf-8"))
shopping = next(n for n in saved if n["title"] == "ซื้อของ")
assert shopping["list"] and [i["text"] for i in shopping["items"]] == ["นม", "ไข่", "ขนมปัง"] and shopping["items"][0]["done"], shopping
assert shopping["pinned"] and shopping["color"] == "yellow" and shopping["labels"] == ["บ้าน"], shopping
a.shot("3-notes")

step("search")
a.run("const q = document.querySelector('#q'); q.value = 'วโรรส'; q.dispatchEvent(new Event('input')); 1")
assert a.run("document.querySelectorAll('.card').length") == 1
a.run("const q = document.querySelector('#q'); q.value = ''; q.dispatchEvent(new Event('input')); 1")

step("trash and restore")
trip = next(n for n in saved if n["title"] == "ทริปเชียงใหม่")
a.run(f"trash(notes.get('{trip['id']}')); 1")
a.until("in the trash", lambda: any(n["trashed"] for n in json.loads((a.profile / "notes.json").read_text(encoding="utf-8"))))
a.run("go('trash'); 1")
a.shot("4-trash")
a.run(f"change(notes.get('{trip['id']}'), {{trashed: 0}}); go('notes'); 1")

step("sign in to the IngUn account")
a.run("go('settings'); 1")
a.run("""(() => { const f = document.querySelector('.form'); f.querySelector('[type=email]').value = 'me@example.com'; f.querySelector('[type=password]').value = 'wrong-password'; f.requestSubmit(); return 1 })()""")
a.until("a wrong password is told", lambda: a.run("window.__said.some(m => m.type === 'fail' && m.code === 'wrong')"))
a.run("""(() => { const f = document.querySelector('.form'); f.querySelector('[type=email]').value = 'me@example.com'; f.querySelector('[type=password]').value = 'a-good-password'; f.requestSubmit(); return 1 })()""")
a.until("signed in", lambda: a.run("account") == "me@example.com")
a.run("send('set', {key: 'theme', value: 'dark'}); 1")
a.until("the theme reaches the account", lambda: account_items.get("theme", {}).get("value", {}).get("v") == "dark", 30)

step("connect Google Drive")
a.run("send('googleConnect'); 1")
a.until("the browser is asked to open Google", lambda: a.run("window.__said.some(m => m.type === 'open')"))
url = a.run("window.__said.find(m => m.type === 'open').url")
assert url.startswith("https://accounts.google.com/") and "drive.file" in url and "code_challenge" in url, url
a.shot("5-google")
ask = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
back = ask["redirect_uri"][0] + "/?" + urllib.parse.urlencode({"state": ask["state"][0], "code": "test-code", "scope": "x"})
page = urllib.request.build_opener(urllib.request.ProxyHandler({})).open(back).read().decode()
assert "IngUn Notes" in page, page
a.until("connected", lambda: a.run("google") == "tester@gmail.com")
a.until("the notes reach Google Drive", lambda: len([f for f in files.values() if f["meta"].get("appProperties", {}).get("ingun") == "note"]) == 2, 40)
a.shot("6-settings")
assert not (a.profile / "notes.json").read_text(encoding="utf-8").count("g-refresh"), "no key among the notes"

step("a second device gets everything")
b = App("b", theme="light")
b.run("go('settings'); 1")
b.run("""(() => { const f = document.querySelector('.form'); f.querySelector('[type=email]').value = 'me@example.com'; f.querySelector('[type=password]').value = 'a-good-password'; f.requestSubmit(); return 1 })()""")
b.until("signed in on b", lambda: b.run("account") == "me@example.com")
b.until("the theme comes from the account", lambda: b.run("settings.theme") == "dark", 30)
b.run("send('googleConnect'); 1")
b.until("b asks for Google", lambda: b.run("window.__said.some(m => m.type === 'open')"))
url = b.run("window.__said.find(m => m.type === 'open').url")
ask = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
urllib.request.build_opener(urllib.request.ProxyHandler({})).open(ask["redirect_uri"][0] + "/?" + urllib.parse.urlencode({"state": ask["state"][0], "code": "test-code"})).read()
b.until("the notes arrive on b", lambda: b.run("notes.size") == 2, 40)
b.run("go('notes'); 1")
b.shot("7-second-device")

step("a change on b reaches a")
b.run(f"change(notes.get('{trip['id']}'), {{body: 'จองรถตู้แล้ว'}}); send('syncNow'); 1")
b.until("sent from b", lambda: any(b"\\u0e41\\u0e25\\u0e49\\u0e27" in f["data"] or "แล้ว".encode() in f["data"] for f in files.values()), 30)
a.run("send('syncNow'); 1")
a.until("a has the change", lambda: a.run(f"notes.get('{trip['id']}').body") == "จองรถตู้แล้ว", 30)

step("delete for good on a, gone on b")
a.run(f"notes.delete('{trip['id']}'); send('remove', {{id: '{trip['id']}'}}); 1")
a.until("in the trash of Google Drive", lambda: any(f["trashed"] and f["meta"]["appProperties"].get("note") == trip["id"] for f in files.values()), 30)
b.run("send('syncNow'); 1")
b.until("gone on b", lambda: b.run("notes.size") == 1, 30)

b.quit()
step("English and dark")
a.run("send('set', {key: 'lang', value: 'en'}); go('notes'); 1")
a.until("English", lambda: a.run("document.querySelector('#q').placeholder") == "Search notes")
a.until("dark", lambda: a.run("document.documentElement.classList.contains('dark')"))
a.shot("8-english-dark")

step("sign out keeps the notes")
a.run("send('signOut'); 1")
a.until("signed out", lambda: a.run("account === '' && google === ''"))
assert a.run("notes.size") == 1
a.quit()
shutil.rmtree(work, ignore_errors=True)
print("all good")
