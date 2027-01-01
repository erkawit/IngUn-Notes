{
const $ = id => document.getElementById(id), root = document.documentElement;
const store = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v } catch {} };
const { GROUPS, PAGES } = window.MANUAL;
const DEVICES = [["windows", "Windows"], ["mac", "Mac"], ["linux", "Linux"], ["android", "Android"]];
let lang = store("lang") || (/^th/i.test(navigator.language) ? "th" : "en");
let device = store("manualDevice");
if (!DEVICES.some(d => d[0] === device)) device = /Android/i.test(navigator.userAgent) ? "android" : /Mac/i.test(navigator.userAgent) ? "mac" : /Linux/i.test(navigator.userAgent) ? "linux" : "windows";
let read = new Set((store("notesManualRead") || "").split(",").filter(id => PAGES.some(p => p.id === id)));
const TOTAL = PAGES.length - 1;
let page = PAGES[0];
const L = (th, en) => lang === "th" ? th : en, T = p => p[lang];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
const button = (cls, text, f) => { const b = el("button", cls, text); b.type = "button"; b.onclick = f; return b };
const logo = () => { const i = new Image(120, 120); i.src = "img/logo.png"; i.alt = ""; return i };

const keyText = s => device !== "mac" ? s : s.replace("Ctrl+", "⌘").replace("Shift+", "⇧").replace("Alt+", "⌥").replace("Backspace", "⌫").replace("Enter", "↩");
/* [[Ctrl+N]] is a key, {{Done}} a button in the app. */
const inline = s => s.replace(/\[\[(.+?)\]\]/g, (_, k) => `<kbd>${keyText(k)}</kbd>`).replace(/\{\{(.+?)\}\}/g, `<b class="ui">$1</b>`);
const parse = html => { const d = new DOMParser().parseFromString(inline(html), "text/html"); d.querySelectorAll("[data-p]").forEach(e => { if (!e.dataset.p.split(" ").includes(device)) e.remove() }); return d.body };
const plain = html => parse(html).textContent.replace(/\s+/g, " ").trim();

const picture = f => {
  const phone = device === "android", size = phone ? [412, 880] : [1100, 720], fr = el("div", "fr");
  if (phone) f.classList.add("ph");
  ["light", "dark"].forEach(t => { const m = new Image(...size); m.className = t === "light" ? "lt" : "dk"; m.loading = "lazy"; m.alt = f.dataset.alt; m.src = `img/tour/${phone ? "phone" : "desktop"}-${f.dataset.shot}-${t}.webp`; fr.append(m) });
  f.className = "pic" + (phone ? " ph" : ""); f.replaceChildren(fr, el("figcaption", "", f.dataset.alt));
};

const DEMOS = {
  list(box, say) {
    let items = L([["นมจืด", 0], ["ไข่ไก่", 1], ["ขนมปัง", 0], ["กาแฟ", 0]], [["Milk", 0], ["Eggs", 1], ["Bread", 0], ["Coffee", 0]]).map(([text, done]) => ({ text, done: !!done }));
    const paper = el("div", "paper"), form = el("form"), input = el("input");
    input.type = "text"; input.maxLength = 60; input.placeholder = L("พิมพ์รายการ แล้วกด Enter", "Type an item and press Enter"); input.setAttribute("aria-label", input.placeholder);
    const draw = () => {
      const row = i => { const r = el("label", "row" + (i.done ? " done" : "")), c = el("input"); c.type = "checkbox"; c.checked = i.done; c.onchange = () => { i.done = c.checked; draw(); say(i.done ? L("ติ๊กแล้ว รายการย้ายลงไปด้านล่าง", "Ticked. It moved down.") : L("ย้ายกลับขึ้นไปแล้ว", "Moved back up.")) }; r.append(c, el("span", "", i.text)); return r };
      const open = items.filter(i => !i.done), done = items.filter(i => i.done);
      paper.replaceChildren(el("b", "t", L("ซื้อของ", "Shopping")), ...open.map(row), ...(done.length ? [el("div", "split", L(`เลือกแล้ว ${done.length} รายการ`, `${done.length} ticked`)), ...done.map(row)] : []));
    };
    form.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; items.splice(items.filter(i => !i.done).length, 0, { text: t, done: false }); input.value = ""; draw(); say(L(`เพิ่ม "${t}" แล้ว กด Enter อีกครั้งเพื่อเพิ่มต่อ`, `Added "${t}". Press Enter again for the next one.`)) };
    form.append(input); box.append(paper, form); draw(); say(L("ติ๊กรายการดู หรือพิมพ์รายการใหม่", "Tick an item, or type a new one."));
  },
  color(box, say) {
    const names = { "": ["ไม่มีสี", "Default"], yellow: ["เหลือง", "Yellow"], orange: ["ส้ม", "Orange"], red: ["แดง", "Red"], pink: ["ชมพู", "Pink"], purple: ["ม่วง", "Purple"], blue: ["ฟ้า", "Blue"], teal: ["เขียวอมฟ้า", "Teal"], green: ["เขียว", "Green"] };
    let color = "blue", pinned = false;
    const paper = el("div", "paper"), sw = el("div", "swatch"), acts = el("div", "acts");
    const pin = button("btn", "", () => { pinned = !pinned; draw(); say(pinned ? L("ปักหมุดแล้ว โน้ตจะอยู่บนสุดเสมอ", "Pinned. It stays on top.") : L("เลิกปักหมุดแล้ว", "Unpinned.")) });
    const draw = () => {
      paper.dataset.c = color;
      paper.replaceChildren(el("b", "t", (pinned ? "📌 " : "") + L("ประชุมทีม", "Team meeting")), el("span", "", L("สรุปยอดขาย และนัดลูกค้าวันพฤหัส", "Sales summary, client on Thursday")));
      sw.replaceChildren(...Object.keys(names).map(c => { const b = button("", "", () => { color = c; draw(); say(L(`เปลี่ยนเป็นสี${names[c][0]}แล้ว`, `Now ${names[c][1].toLowerCase()}.`)) }); b.dataset.c = c; if (!c) b.style.background = "var(--card)"; b.title = L(...names[c]); b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", c === color); return b }));
      pin.textContent = pinned ? L("เลิกปักหมุด", "Unpin") : L("ปักหมุด", "Pin");
    };
    acts.append(pin); box.append(paper, sw, acts); draw(); say(L("เลือกสี หรือกดปักหมุด", "Pick a colour, or pin the note."));
  },
  search(box, say) {
    const notes = L([["ทริปเชียงใหม่", "จองรถตู้ ซื้อของฝากที่ตลาดวโรรส", "เที่ยว"], ["ซื้อของเข้าบ้าน", "นม ไข่ ขนมปัง กาแฟ", "บ้าน"], ["ประชุมทีม", "สรุปยอดขาย นัดลูกค้าวันพฤหัส", "งาน"], ["สูตรต้มข่าไก่", "ข่า ตะไคร้ กะทิ", "ส่วนตัว"]],
      [["Chiang Mai trip", "Book a van, buy gifts at the market", "travel"], ["Groceries", "Milk eggs bread coffee", "home"], ["Team meeting", "Sales summary, client on Thursday", "work"], ["Chicken soup", "Galangal lemongrass coconut milk", "personal"]]);
    const input = el("input"), chips = el("div", "chips"), grid = el("div", "grid");
    input.type = "text"; input.setAttribute("aria-label", L("คำค้นหา", "Search words")); input.placeholder = L("ค้นหาโน้ต", "Search notes");
    const draw = () => {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      const hit = notes.filter(n => words.every(w => n.join(" ").toLowerCase().includes(w)));
      grid.replaceChildren(...hit.map(([t, b, l]) => { const p = el("div", "paper"); p.append(el("b", "t", t), el("span", "", b), el("br"), el("small", "", l)); return p }));
      say(words.length ? L(`เจอ ${hit.length} จาก ${notes.length} โน้ต`, `${hit.length} of ${notes.length} notes`) : L("พิมพ์คำ หรือกดตัวอย่างด้านบน", "Type a word, or press an example above."));
    };
    L(["ตลาด", "งาน", "นม กาแฟ"], ["market", "work", "milk coffee"]).forEach(t => chips.append(button("btn", t, () => { input.value = t; draw() })));
    input.oninput = draw; box.append(input, chips, grid); draw();
  },
};
const DEMO_TITLES = { list: ["ลองดู: รายการที่ติ๊กได้", "Try it: a tick list"], color: ["ลองดู: สีและหมุด", "Try it: colour and pin"], search: ["ลองดู: ค้นหา", "Try it: search"] };

const chapters = () => PAGES.slice(1).filter(p => !p.computer || device !== "android");
const drawNav = () => {
  const nav = $("nav");
  nav.replaceChildren(...GROUPS.flatMap(([g, th, en]) => {
    const list = chapters().filter(p => p.group === g);
    if (!list.length) return [];
    return [el("h2", "", L(th, en)), ...list.map(p => {
      const a = el("a"); a.href = "#" + p.id; if (p === page) a.setAttribute("aria-current", "page");
      const n = chapters().indexOf(p) + 1, tick = el("span", "tick" + (read.has(p.id) ? " y" : ""), read.has(p.id) ? "" : String(n));
      a.append(tick, el("span", "", T(p).title)); return a;
    })];
  }));
  const done = chapters().filter(p => read.has(p.id)).length, all = chapters().length;
  const score = $("score"), text = el("div"), bar = el("div", "bar"), fill = el("i");
  fill.style.width = (100 * done / all) + "%"; bar.append(fill);
  text.append(el("b", "", L(`อ่านแล้ว ${done} จาก ${all} บท`, `${done} of ${all} chapters read`)), bar);
  const i = new Image(52, 52); i.src = "img/logo.png"; i.alt = "";
  score.replaceChildren(i, text);
};

const devSwitch = () => {
  const d = el("div", "dev"); d.setAttribute("role", "group"); d.setAttribute("aria-label", L("ระบบของคุณ", "Your system"));
  DEVICES.forEach(([k, name]) => { const b = button("", name, () => { device = k; store("manualDevice", k); if (page.computer && k === "android") page = PAGES[0]; drawPage(false) }); b.setAttribute("aria-pressed", k === device); d.append(b) });
  return d;
};

const drawPage = (top = true) => {
  const p = T(page), main = $("page");
  document.title = (page === PAGES[0] ? "" : p.title + " · ") + L("คู่มือใช้งาน IngUn Notes", "IngUn Notes user guide");
  if (page === PAGES[0]) {
    const hello = el("div", "hello"), text = el("div");
    text.append(el("h1", "", L("คู่มือใช้งาน IngUn Notes", "IngUn Notes user guide")), el("p", "sum", L("อ่านทีละบท ลองเล่นได้ในหน้า และเลือกระบบของคุณเพื่อดูปุ่มและภาพที่ตรงกัน", "Read one chapter at a time, try things on the page, and choose your system to see its keys and pictures.")));
    const go = el("a", "btn", L("เริ่มจากบทแรก", "Start with chapter one")); go.href = "#" + chapters()[0].id; text.append(go);
    hello.append(text, logo());
    const cards = el("div", "cards");
    chapters().forEach(c => { const a = el("a"); a.href = "#" + c.id; a.append(el("b", "", T(c).title), el("small", "", T(c).sum)); cards.append(a) });
    main.replaceChildren(devSwitch(), hello, el("h2", "", L("ทุกบท", "Every chapter")), cards);
  } else {
    const group = GROUPS.find(g => g[0] === page.group), head = el("div", "top"), words = el("div");
    words.append(el("p", "crumb", L(group[1], group[2])), el("h1", "", p.title), el("p", "sum", p.sum));
    head.append(words, logo());
    const body = parse(p.body);
    body.querySelectorAll("figure[data-shot]").forEach(picture);
    body.querySelectorAll("[data-demo]").forEach(d => {
      const kind = d.dataset.demo, box = el("div"), say = el("p", "say"); say.setAttribute("aria-live", "polite");
      const h = el("div", "h"), i = new Image(42, 42); i.src = "img/logo.png"; i.alt = ""; h.append(i, el("span", "", L(...DEMO_TITLES[kind])));
      d.className = "demo"; d.replaceChildren(h, box, say); DEMOS[kind](box, t => say.textContent = t);
    });
    const list = chapters(), n = list.indexOf(page), next = el("nav", "next");
    const link = (q, label) => { const a = el("a"); a.href = "#" + q.id; a.append(el("small", "", label), T(q).title); return a };
    next.append(n > 0 ? link(list[n - 1], L("ก่อนหน้า", "Previous")) : el("span"));
    if (n < list.length - 1) next.append(link(list[n + 1], L("ถัดไป", "Next")));
    main.replaceChildren(devSwitch(), head, ...body.childNodes, next);
    read.add(page.id); store("notesManualRead", [...read].join(","));
    if (chapters().every(c => read.has(c.id)) && n === list.length - 1) { const party = el("div", "party"); party.append(logo(), el("b", "", L("อ่านครบทุกบทแล้ว", "You read every chapter")), el("p", "", L("พร้อมจดแล้ว ขอให้สนุกกับ IngUn Notes", "You are ready. Enjoy IngUn Notes."))); main.append(party) }
  }
  drawNav();
  $("side").classList.remove("open"); $("menu").setAttribute("aria-expanded", "false");
  if (top) { scrollTo(0, 0); main.focus({ preventScroll: true }) }
};

// Search over every chapter.
const search = () => {
  const q = $("q").value.trim().toLowerCase(), hits = $("hits");
  $("nav").hidden = !!q; hits.hidden = !q;
  if (!q) return;
  const words = q.split(/\s+/);
  const found = chapters().map(p => ({ p, text: T(p).title + " " + T(p).sum + " " + plain(T(p).body || "") })).filter(x => words.every(w => x.text.toLowerCase().includes(w)));
  hits.replaceChildren(...(found.length ? found.map(({ p, text }) => {
    const a = el("a"); a.href = "#" + p.id; a.onclick = () => { $("q").value = ""; search() };
    const at = Math.max(0, text.toLowerCase().indexOf(words[0]) - 30), bit = el("small");
    const piece = (at ? "…" : "") + text.slice(at, at + 120) + "…";
    let rest = piece; const low = piece.toLowerCase(), i = low.indexOf(words[0]);
    if (i >= 0) { bit.append(rest.slice(0, i)); const m = el("mark", "", rest.slice(i, i + words[0].length)); bit.append(m, rest.slice(i + words[0].length)) } else bit.append(piece);
    a.append(el("b", "", T(p).title), bit); return a;
  }) : [(() => { const d = el("div", "none"); const i = new Image(84, 84); i.src = "img/logo.png"; i.alt = ""; d.append(i, L("ไม่พบในคู่มือ ลองคำอื่น", "Not in the guide. Try other words.")); return d })()]));
};
$("q").oninput = search;

const themeIcon = () => {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  $("theme").innerHTML = dark ? '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>' : '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>';
  $("theme").title = dark ? L("โทนสว่าง", "Light") : L("โทนมืด", "Dark"); $("theme").setAttribute("aria-label", $("theme").title);
};
$("theme").onclick = () => { const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches; root.dataset.theme = dark ? "light" : "dark"; store("theme", root.dataset.theme); themeIcon() };
$("menu").onclick = () => { const open = $("side").classList.toggle("open"); $("menu").setAttribute("aria-expanded", open) };
const words = () => {
  root.lang = lang; $("here").textContent = L("คู่มือ", "Guide"); $("get").textContent = L("ดาวน์โหลด", "Download"); $("skip").textContent = L("ข้ามไปเนื้อหา", "Skip to content");
  $("lang").textContent = L("English", "ไทย"); $("lang").lang = L("en", "th"); $("q").placeholder = L("ค้นหาในคู่มือ", "Search the guide"); $("q").setAttribute("aria-label", $("q").placeholder); $("menu").textContent = L("สารบัญ", "Contents");
  themeIcon();
};
$("lang").onclick = () => { lang = L("en", "th"); store("lang", lang); words(); drawPage(false); search() };
const route = () => { page = PAGES.find(p => p.id === location.hash.slice(1)) || PAGES[0]; if (page.computer && device === "android") page = PAGES[0]; drawPage() };
addEventListener("hashchange", route);
words(); route();
}
