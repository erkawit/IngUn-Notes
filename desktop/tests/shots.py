#!/usr/bin/env python3
"""Takes the pictures for the website and the user guide, with sample notes, in a virtual screen:
xvfb-run -a -s "-screen 0 1200x1000x24" python3 shots.py <program built with the feature testing> <folder>"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import time

program, out = os.path.abspath(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
DAY = 86400000
now = int(time.time() * 1000)


def item(text, done=False, n=[0]):
    n[0] += 1
    return {"id": f"item{n[0]:04d}x", "text": text, "done": done}


def note(i, title, body="", items=None, color="", pinned=False, labels=(), age=0):
    return {"id": f"sample{i:04d}", "title": title, "body": body, "list": items is not None, "items": items or [], "color": color, "pinned": pinned,
            "archived": False, "trashed": 0, "labels": list(labels), "created": now - age - DAY, "changed": now - age, "copyOf": ""}


NOTES = [
    note(1, "ซื้อของเข้าบ้าน", items=[item("นมจืด 2 ขวด"), item("ไข่ไก่ 1 แผง", True), item("ขนมปังโฮลวีท"), item("กาแฟคั่วกลาง"), item("น้ำยาล้างจาน")], color="yellow", pinned=True, labels=["บ้าน"], age=20 * 60000),
    note(2, "งานวันนี้", items=[item("ส่งรายงานยอดขาย", True), item("โทรหาคุณแม่"), item("ออกกำลังกาย 30 นาที"), item("ตอบอีเมลลูกค้า")], color="pink", pinned=True, labels=["งาน"], age=2 * 3600000),
    note(3, "ทริปเชียงใหม่ 12–15 ก.พ.", "จองรถตู้จากสนามบิน\nที่พักย่านนิมมาน\nขึ้นดอยสุเทพเช้าวันเสาร์\nซื้อของฝากที่ตลาดวโรรส", color="teal", labels=["เที่ยว"], age=5 * 3600000),
    note(4, "ประชุมทีม", "สรุปยอดขายไตรมาส 4\nวางแผนเปิดตัวแอพใหม่\nนัดลูกค้าวันพฤหัสบ่ายสองโมง", color="blue", labels=["งาน"], age=DAY),
    note(5, "หนังสือที่อยากอ่าน", items=[item("ประวัติศาสตร์ย่อของเกือบทุกสิ่ง"), item("คิดเร็ว คิดช้า", True), item("เศรษฐศาสตร์ฉบับพกพา")], color="green", labels=["ส่วนตัว"], age=2 * DAY),
    note(6, "ไอเดียจัดห้อง", "ย้ายโต๊ะทำงานไปริมหน้าต่าง\nเพิ่มชั้นวางหนังสือ\nเปลี่ยนหลอดไฟเป็นแสงวอร์ม", color="orange", labels=["บ้าน"], age=3 * DAY),
    note(7, "", "ล้างแอร์ทุก 6 เดือน รอบหน้าเดือนมีนาคม", age=4 * DAY),
    note(8, "สูตรต้มข่าไก่", "ข่า ตะไคร้ ใบมะกรูด\nกะทิ 2 ถ้วย\nน้ำปลา มะนาว พริกขี้หนู\nใส่เห็ดฟางตอนท้าย", color="purple", labels=["ส่วนตัว"], age=6 * DAY),
]


class App:
    def __init__(self, theme, size):
        self.profile = pathlib.Path(tempfile.mkdtemp(prefix="ingun-shots-"))
        (self.profile / "notes.json").write_text(json.dumps(NOTES, ensure_ascii=False), encoding="utf-8")
        (self.profile / "settings.json").write_text(json.dumps({"lang": "th", "theme": theme, "updates": False}), encoding="utf-8")
        self.size = size
        env = {k: v for k, v in os.environ.items() if "proxy" not in k.lower()} | {"INGUN_PROFILE": str(self.profile), "INGUN_VAULT_FILES": "1", "INGUN_SIZE": f"{size[0]}x{size[1]}", "INGUN_GOOGLE_ID": "shots"}
        self.process = subprocess.Popen([program], env=env, stderr=subprocess.DEVNULL)
        for _ in range(200):
            if self.run("document.querySelectorAll('.card').length") == len(NOTES):
                break
            time.sleep(0.1)
        time.sleep(1)

    def run(self, script):
        (self.profile / "did").unlink(missing_ok=True)
        script = script.strip()
        body = script[:-3] + "; return 1" if script.endswith("; 1") else "return " + script
        (self.profile / "do.new").write_text(f"JSON.stringify((() => {{ {body}; }})())", encoding="utf-8")
        (self.profile / "do.new").rename(self.profile / "do")
        for _ in range(100):
            try:
                value = json.loads((self.profile / "did").read_text(encoding="utf-8"))
                return json.loads(value) if isinstance(value, str) else value
            except (FileNotFoundError, json.JSONDecodeError):
                time.sleep(0.05)

    def shot(self, name):
        time.sleep(0.8)
        w, h = self.size
        subprocess.run(["import", "-window", "root", "-crop", f"{w}x{h}+0+0", "+repage", "-quality", "86", str(out / f"{name}.webp")], check=True)

    def quit(self):
        self.process.terminate()
        self.process.wait(10)


SCENES = [
    ("1-notes", "go('notes'); 1"),
    ("2-list", "openEditor('sample0001'); 1"),
    ("3-edit", "openEditor('sample0003'); 1"),
    ("4-labels", "closeEditor(true); go('label:งาน'); 1"),
    ("5-search", "go('notes'); const q = document.querySelector('#q'); q.value = 'ตลาด'; q.dispatchEvent(new Event('input')); 1"),
    ("6-color", "const q = document.querySelector('#q'); q.value = ''; q.dispatchEvent(new Event('input')); openEditor('sample0004'); palette(document.querySelector('#editor .tools button:nth-child(2)'), editing, () => {}); 1"),
    ("7-settings", "closeMenu(); closeEditor(true); go('settings'); 1"),
]

for theme in ("light", "dark"):
    for kind, size in (("desktop", (1100, 720)), ("phone", (412, 880))):
        app = App(theme, size)
        for name, script in SCENES:
            app.run(script)
            app.shot(f"{kind}-{name}-{theme}")
        app.quit()
print("done")
