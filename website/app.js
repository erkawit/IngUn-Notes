{
const $ = id => document.getElementById(id), root = document.documentElement, R = window.RELEASE;
const EN = {
  skip:"Skip to content", n0:"Tour", n1:"Try it", n2:"Sync", n3:"Security", n4:"Download", n5:"User guide",
  h1:"Write it once, open it on every device",
  sub:"IngUn Notes is for notes and tick lists on Windows, Mac, Linux and Android. Your notes live in your own Google Drive, not on our servers.",
  dev:"The app is built. The first release is being prepared for download.",
  cap:"Real screenshots of the app with sample notes. Switch dark and light at the top right",
  m1:"What IngUn Notes does", m2:"Real screenshots from Linux, which looks the same as Windows and Mac, and at the size of a phone",
  t1:"Try a shopping list right here", t2:"Type and press Enter to add an item. Tick it and it moves down. Pick a background colour, just like in the app.", t3:"In the app every note saves itself as you type, with no save button, and a deleted note comes back with Undo.",
  t4:"Groceries", t5:"Add",
  s1:"Your notes live in your Google Drive, not ours", s2:"Connect Google Drive once, and your notes follow you to every device signed in to the same IngUn account. It works offline and syncs by itself when you are back online.",
  s3:"Your device", s4:"Every note is here, to write and search at once", s5:"Your Google Drive", s6:"The folder \"IngUn Notes\", one file for each note", s7:"Your other devices", s8:"Windows, Mac, Linux or Android",
  s9:"Data", s10:"Where it is kept", s11:"Notes and lists", s12:"On your device, and in your own Google Drive", s13:"Settings such as theme, language and view", s14:"On your device, and in your IngUn account so every device looks the same",
  s15:"The keys to your IngUn account and Google", s16:"In the system's own password store: Credential Manager on Windows, Keychain on Mac, Secret Service on Linux and the app's private storage on Android", s17:"Your Google password", s18:"Never passes through the app. You sign in on Google's own page",
  v0:"Your notes stay in your hands", v0b:"This is what IngUn Notes does and does not do with your data.", v6:"Good to know first", v6b:"Notes in Google Drive are plain text files, so anyone who can get into your Google account can read them. Turn on Google's 2-Step Verification, and keep passwords out of your notes.",
  v7:"SHA-256 values for this version", v8:"Privacy policy",
  v1:"The app sees only the files it made", v1b:"It asks for the Google Drive permission that reaches its own files only, so it cannot see your documents, photos or other files. Google counts this permission as non-sensitive.",
  v2:"No notes on our servers, no trackers", v2b:"Your IngUn account keeps only your email and the app's settings. The app has no ads and sends us no usage data.",
  v3:"Keys are kept in your device's password store", v3b:"The keys to your accounts are kept by the system itself, never in a plain file. When you disconnect Google Drive, the app hands the permission back to Google at once.",
  v4:"Edit on two devices at once, lose nothing", v4b:"If the same note is changed on two devices before they sync, the app keeps both versions and marks the copy. A note deleted for good stays in the trash of Google Drive for 30 days.",
  v5:"Every file can be checked", v5b:"Written in Rust. Every download has a SHA-256 value to compare, and the libraries it uses are checked for known security problems with every build.",
  d1:"Download IngUn Notes", d2:"Free to use. The app tells you about new versions in its settings.",
  w1:"Download the file and open it", w2:"If a blue warning appears, see how to open it the first time", w3:"Portable version, no installation",
  k1:"Open the .dmg file and drag the icon to Applications", k2:"If your Mac blocks it, see how to open it the first time",
  x1:"Ubuntu or Debian: open the .deb file and install it", x2:"Other Linux: unpack the .tar.gz file and run install.sh", x3:".tar.gz file for other Linux",
  a1:"Download the APK and tap to open it", a2:"If asked, allow your browser to install apps. You can turn this off again afterwards",
  o0:"Your computer warns you the first time. What now?", o1:"The warning appears because the installer has no publisher certificate from Microsoft or Apple yet. It does not mean a virus was found. Open only files you downloaded from this page.",
  o9:"Open the installer. If a blue window says Windows protected your PC, press More info", o10:"Check that the file is IngUn-Notes-Setup-x64.exe, then press Run anyway", o11:"Follow the installer to the end. The app brings everything it needs, with no extra Visual C++ to install",
  o2:"Open the app once. When your Mac says it cannot be opened, press Done", o3:"Open the Apple menu, choose System Settings, then Privacy & Security", o4:"Under Security, press Open Anyway and enter your Mac's password",
  o12:"The windows are mock-ups. The real text can differ with your system's version and language",
  dn:"One coffee buys this project a little more time...", db:"Donate with Buy Me a Coffee", f1:"User guide", f2:"Privacy policy", src:"Source code on GitHub", top:"Back to top"
};
const ALT = { a1: ["IngUn Notes บนคอมพิวเตอร์ แสดงโน้ตแบบตาราง โทนสว่าง", "IngUn Notes on a computer, notes in a grid, light"], a2: ["IngUn Notes บนคอมพิวเตอร์ แสดงโน้ตแบบตาราง โทนมืด", "IngUn Notes on a computer, notes in a grid, dark"], a3: ["รายการซื้อของบน Android โทนสว่าง", "A shopping list on Android, light"], a4: ["รายการซื้อของบน Android โทนมืด", "A shopping list on Android, dark"] };
const nodes = [...document.querySelectorAll("[data-i]")], TH = {};
nodes.forEach(n => TH[n.dataset.i] = n.textContent);
const store = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v } catch {} };
let lang = store("lang") || (/^th/i.test(navigator.language) ? "th" : "en");
const L = (th, en) => lang === "th" ? th : en;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
const icon = k => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); s.setAttribute("class", "i"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#i-" + k); s.append(u); return s };

// Downloads
if (!R.published) for (const p of [R.windows, R.mac, R.linux, R.android]) p.url = p.portable = p.tgz = "";
const button = (box, p, label) => {
  const e = el(p.url ? "a" : "p", p.url ? "btn" : "wait");
  if (p.url) { e.href = p.url; e.append(icon("down"), label) } else e.append(icon("clock"), R.published ? L("จะมาในรุ่นถัดไป", "Coming in the next version") : L("กำลังเตรียมไฟล์ให้ดาวน์โหลด", "The download is being prepared"));
  $(box).replaceChildren(e);
};
const downloads = () => {
  button("dw", R.windows, L("ดาวน์โหลดสำหรับ Windows", "Download for Windows"));
  button("dm", R.mac, L("ดาวน์โหลดสำหรับ Mac", "Download for Mac"));
  button("dx", R.linux, L("ดาวน์โหลด .deb", "Download .deb"));
  button("da", R.android, L("ดาวน์โหลด APK", "Download APK"));
  const os = /Android/i.test(navigator.userAgent) ? "android" : /Mac/i.test(navigator.userAgent) ? "mac" : /Linux/i.test(navigator.userAgent) ? "linux" : "windows";
  const names = { windows: "Windows", mac: "Mac", linux: "Linux", android: "Android" };
  button("herodl", R[os], L("ดาวน์โหลดสำหรับ " + names[os], "Download for " + names[os]));
  $("dev").hidden = R.published;
  const meta = (id, text) => $(id).textContent = L(`รุ่น ${R.version}`, `Version ${R.version}`) + (text ? " · " + text : "");
  meta("mw", "Windows 10, 11 (64-bit)"); meta("mm", "macOS 12+"); meta("ml", L("Ubuntu 22.04+, Debian 12+", "Ubuntu 22.04+, Debian 12+")); if (R.android.url || !R.published) meta("ma", "Android 8+"); else $("ma").textContent = "Android 8+";
  $("zip").hidden = !R.windows.portable; if (R.windows.portable) $("zip").firstElementChild.href = R.windows.portable;
  $("tgz").hidden = !R.linux.tgz; if (R.linux.tgz) $("tgz").firstElementChild.href = R.linux.tgz;
  $("sums").hidden = !R.published; $("sums").href = R.sums;
  $("src").hidden = !R.published; $("src").href = R.repository;
};

// The tour
const TOUR = [
  ["1-notes", "โน้ตทั้งหมด", "All notes", "เห็นทุกโน้ตในหน้าเดียว", "Every note on one page", "โน้ตที่ปักหมุดอยู่ด้านบน ที่เหลือเรียงตามแก้ไขล่าสุด แสดงเป็นตารางแบบกระดานโน้ต หรือเป็นรายการยาวก็ได้", "Pinned notes stay on top, the rest follow by last edit. Show them as a board of cards or as one long list.", [["โน้ตใหม่", "New note", "Ctrl+N"], ["รายการใหม่", "New list", "Ctrl+Shift+N"]]],
  ["2-list", "รายการติ๊ก", "Tick lists", "ติ๊กแล้วย้ายลงไปเอง", "Ticked items move down", "รายการซื้อของหรืองานที่ต้องทำ ติ๊กแล้วรายการจะย้ายไปอยู่ท้าย กด Enter เพื่อเพิ่มรายการถัดไป ลากเพื่อสลับลำดับ", "For shopping or to-dos. Ticked items go to the end, Enter adds the next item, and dragging changes the order.", [["เพิ่มรายการถัดไป", "Next item", "Enter"], ["เสร็จ", "Done", "Ctrl+Enter"]]],
  ["3-edit", "แก้ไข", "Editing", "พิมพ์แล้วบันทึกเอง", "It saves as you type", "ไม่มีปุ่มบันทึก ทุกตัวอักษรถูกเก็บทันที และแอพบอกว่าแก้ไขล่าสุดเมื่อไร สลับโน้ตข้อความเป็นรายการติ๊กได้ในปุ่มเดียว", "There is no save button: every letter is kept at once, and the note shows when it was last edited. One button turns text into a tick list.", [["ปิดโน้ต", "Close", "Esc"]]],
  ["4-labels", "ป้ายกำกับ", "Labels", "จัดกลุ่มด้วยป้ายกำกับ", "Group notes with labels", "ใส่ป้ายเช่น งาน บ้าน หรือเที่ยว แล้วกดที่ป้ายในแถบข้างเพื่อดูเฉพาะกลุ่มนั้น เปลี่ยนชื่อหรือลบป้ายได้ทีเดียวทุกโน้ต", "Add labels such as work, home or travel, then choose one in the side bar to see only that group. Rename or delete a label on every note at once.", []],
  ["5-search", "ค้นหา", "Search", "พิมพ์ แล้วเจอทันที", "Type and find", "ค้นหาทั้งชื่อเรื่อง เนื้อความ รายการในลิสต์ และป้ายกำกับ ภาษาไทยก็ค้นเจอแม้ไม่มีเว้นวรรค", "Search titles, text, list items and labels. Thai words are found even without spaces.", [["ค้นหา", "Search", "Ctrl+F"]]],
  ["6-color", "สีพื้น", "Colours", "แยกโน้ตด้วยสีให้เห็นไว", "Colours you can spot", "เลือกสีพื้นได้ 11 สี ทั้งในโทนสว่างและมืด โน้ตที่ไม่ได้ใช้แล้วเก็บถาวรได้ หรือย้ายไปถังขยะซึ่งเก็บไว้ 30 วัน", "Pick one of 11 background colours that work in light and dark. Archive what you no longer need, or move it to the trash, which keeps it for 30 days.", []],
  ["7-settings", "ตั้งค่า", "Settings", "บัญชี IngUn และ Google Drive", "IngUn account and Google Drive", "เข้าสู่ระบบบัญชี IngUn แล้วเชื่อม Google Drive เพื่อซิงค์โน้ต เลือกโทนสี ภาษา มุมมอง และการเรียงได้ที่นี่", "Sign in to your IngUn account, then connect Google Drive to sync your notes. Choose the theme, language, view and sort order here.", []],
];
const DEVICES = [["desktop", "คอมพิวเตอร์", "Computer"], ["phone", "มือถือ", "Phone"]];
let scene = 0, device = /Android|iPhone/i.test(navigator.userAgent) ? 1 : 0;
const MAC = /Mac/i.test(navigator.userAgent);
const key = k => MAC ? k.replace("Ctrl+", "⌘").replace("Shift+", "⇧") : k;
const drawTour = () => {
  const [img, , , t1, t2, p1, p2, keys] = TOUR[scene], d = DEVICES[device][0];
  [...$("tabs").children].forEach((b, n) => { b.setAttribute("aria-selected", n === scene); b.tabIndex = n === scene ? 0 : -1 });
  [...$("devs").children].forEach((b, n) => b.setAttribute("aria-pressed", n === device));
  $("view").classList.toggle("phoneview", d === "phone");
  const size = d === "phone" ? [412, 880] : [1100, 720];
  $("shot").replaceChildren(...["light", "dark"].map(t => { const m = new Image(...size); m.className = t === "light" ? "lt" : "dk"; m.src = `img/tour/${d}-${img}-${t}.webp`; m.alt = L(t1, t2); m.loading = "lazy"; return m }));
  $("tt").textContent = L(t1, t2); $("tp").textContent = L(p1, p2);
  $("tk").replaceChildren(...(d === "phone" ? [] : keys).map(([a, b, k]) => { const r = el("div"), x = el("dt", "", L(a, b)), y = el("dd"), kb = el("kbd", "", key(k)); y.append(kb); r.append(x, y); return r }));
};
const buildTour = () => {
  $("tabs").replaceChildren(...TOUR.map(([, a, b], n) => { const t = el("button", "", L(a, b)); t.type = "button"; t.setAttribute("role", "tab"); t.id = "tab" + n; t.onclick = () => { scene = n; drawTour() }; return t }));
  $("devs").replaceChildren(...DEVICES.map(([, a, b], n) => { const t = el("button", "", L(a, b)); t.type = "button"; t.onclick = () => { device = n; drawTour() }; return t }));
  drawTour();
};
$("tabs").onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); scene = (scene + d + TOUR.length) % TOUR.length; drawTour(); $("tabs").children[scene].focus() } };

// The note to try
const START = { th: [["นมจืด", false], ["ไข่ไก่", true], ["ขนมปัง", false]], en: [["Milk", false], ["Eggs", true], ["Bread", false]] };
let items = null, color = "yellow";
const COLORS = ["", "yellow", "orange", "red", "pink", "purple", "blue", "teal", "green"];
const COLOR_NAMES = { "": ["ไม่มีสี", "Default"], yellow: ["เหลือง", "Yellow"], orange: ["ส้ม", "Orange"], red: ["แดง", "Red"], pink: ["ชมพู", "Pink"], purple: ["ม่วง", "Purple"], blue: ["ฟ้า", "Blue"], teal: ["เขียวอมฟ้า", "Teal"], green: ["เขียว", "Green"] };
const say = t => $("say").textContent = t;
const drawNote = () => {
  $("note").dataset.c = color;
  const open = items.filter(i => !i.done), done = items.filter(i => i.done);
  const row = i => {
    const r = el("div", "row" + (i.done ? " done" : "")), c = el("input"), x = el("button");
    c.type = "checkbox"; c.checked = i.done; c.setAttribute("aria-label", i.text);
    c.onchange = () => { i.done = c.checked; drawNote(); say(i.done ? L("ติ๊กแล้ว ย้ายลงไปด้านล่าง", "Ticked, moved down") : L("ย้ายกลับขึ้นมาแล้ว", "Moved back up")) };
    x.type = "button"; x.append(icon("x")); x.setAttribute("aria-label", L("ลบ ", "Remove ") + i.text); x.onclick = () => { items = items.filter(y => y !== i); drawNote(); say(L("ลบรายการแล้ว", "Item removed")) };
    r.append(c, el("span", "", i.text), x); return r;
  };
  $("items").replaceChildren(...open.map(row), ...(done.length ? [el("div", "split", L(`เลือกแล้ว ${done.length} รายการ`, `${done.length} ticked`)), ...done.map(row)] : []));
  $("swatch").replaceChildren(...COLORS.map(c => { const b = el("button"); b.type = "button"; b.dataset.c = c; if (!c) b.style.background = "var(--surface)"; b.title = L(...COLOR_NAMES[c]); b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", c === color); b.onclick = () => { color = c; drawNote() }; return b }));
};
$("add").onsubmit = e => {
  e.preventDefault();
  const t = $("item").value.trim();
  if (!t) return;
  items.splice(items.filter(i => !i.done).length, 0, { text: t, done: false });
  $("item").value = ""; drawNote(); say(L(`เพิ่ม "${t}" แล้ว`, `Added "${t}"`));
};

// Theme and language
const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
const themeLabel = () => {
  const d = isDark(); $("theme").setAttribute("aria-label", L("โทนสี", "Colour theme"));
  document.querySelectorAll("#theme button").forEach(b => { const k = b.dataset.t === "dark"; b.setAttribute("aria-pressed", k === d); b.title = k ? L("โทนมืด", "Dark") : L("โทนสว่าง", "Light"); b.setAttribute("aria-label", b.title) });
};
document.querySelectorAll("#theme button").forEach(b => b.onclick = () => { root.dataset.theme = b.dataset.t; store("theme", b.dataset.t); themeLabel() });
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", themeLabel);
const render = () => {
  root.lang = lang; nodes.forEach(n => n.textContent = L(TH, EN)[n.dataset.i] ?? TH[n.dataset.i]);
  document.querySelectorAll("[data-alt]").forEach(m => m.alt = L(...ALT[m.dataset.alt]));
  $("lang").textContent = L("English", "ไทย"); $("lang").lang = L("en", "th"); themeLabel();
  $("item").placeholder = L("เพิ่มรายการ", "Add an item"); $("item").setAttribute("aria-label", $("item").placeholder);
  if (!items || items.every((i, n) => START.th[n] && (i.text === START.th[n][0] || i.text === START.en[n][0]))) items = START[lang].map(([text, done]) => ({ text, done }));
  downloads(); buildTour(); drawNote(); say("");
};
$("lang").onclick = () => { lang = L("en", "th"); store("lang", lang); render() };
render();
}
