"use strict";
// The interface. It shows what the core says and sends back what the user does. The core keeps the notes.
const $ = (s) => document.querySelector(s);
const post = (message) => {
  const text = JSON.stringify(message);
  if (window.ipc) window.ipc.postMessage(text);
  else if (window.ingunHost) window.ingunHost.post(text);
};
const send = (c, more) => post({ c, ...more });

let notes = new Map(), settings = {}, account = "", google = "", googleReady = false, syncInfo = {}, update = null, version = "", os = "", systemLang = "en";
let view = "notes", query = "", editing = null, saveTimer = 0, toastTimer = 0, accountBusy = false;
const ANDROID = () => os === "android";
const MAC = () => os === "macos";

function t(key, ...values) {
  const lang = settings.lang && settings.lang !== "auto" ? settings.lang : systemLang;
  return values.reduce((s, v, i) => s.replace(`{${i}}`, v), (TEXT[key] || [key, key])[lang === "th" ? 0 : 1]);
}
const lower = (s) => (s || "").toLocaleLowerCase();
const id = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ""); };

const ICONS = {
  notes: "M9 3h6M8 5h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM9 10h6M9 14h6M9 18h3",
  label: "M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8L3 11ZM7.5 7.5h.01", archive: "M4 4h16v5H4zM5 9v11h14V9M10 13h4", trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  settings: "M4 7h9m4 0h3M4 17h3m4 0h9M13 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4", menu: "M4 7h16M4 12h16M4 17h16", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", list: "M4 5h16v5H4zM4 14h16v5H4z",
  cloud: "M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1 0 8.5H7Z", sync: "M20 11a8 8 0 0 0-14.6-4.4M4 13a8 8 0 0 0 14.6 4.4M20 4v5h-5M4 20v-5h5",
  cloudOff: "M7 18a4.5 4.5 0 0 1-.6-8.96M10 5.5A6 6 0 0 1 18 9.5a4 4 0 0 1 2 7.4M3 3l18 18", plus: "M12 5v14M5 12h14", check: "M4 12l5 5L20 6",
  pin: "M9 4h6l-1 6 4 3v2H6v-2l4-3-1-6ZM12 15v6", palette: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5ZM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01",
  checklist: "M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M11 6.5h9M11 13.5h9M11 19h9M4.5 19h2", text: "M5 6h14M5 11h14M5 16h9",
  more: "M12 5h.01M12 12h.01M12 19h.01", restore: "M4 12a8 8 0 1 0 2.3-5.7L4 8.6M4 4v4.6h4.6", close: "M6 6l12 12M18 6 6 18", copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  share: "M12 4v11M7 9l5-5 5 5M5 14v6h14v-6", back: "M15 5l-7 7 7 7", unarchive: "M4 4h16v5H4zM5 9v11h14V9M12 18v-6M9 14.5l3-3 3 3", grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  edit: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
};

function h(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on") && typeof value === "function") node.addEventListener(name.slice(2), value);
    else if (name === "className" || name === "value" || name === "checked" || name === "disabled" || name === "hidden" || name === "textContent" || name === "type" || name === "placeholder") node[name] = value;
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name] || ICONS.notes);
  if (name === "more" || name === "grip") path.setAttribute("stroke-width", "3");
  svg.append(path);
  return svg;
}
const iconButton = (name, label, act, more = {}) => h("button", { className: "icon", type: "button", title: label, "aria-label": label, onclick: act, ...more }, icon(name));

function when(ms) {
  if (!ms) return "";
  const d = new Date(ms), now = new Date(), lang = settings.lang && settings.lang !== "auto" ? settings.lang : systemLang;
  const locale = lang === "th" ? "th-TH" : "en-GB";
  const clock = d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const minutes = Math.floor((now - d) / 60000);
  if (minutes < 1) return t("now");
  if (minutes < 60) return t("minutesAgo", minutes);
  if (d.toDateString() === now.toDateString()) return t("today", clock);
  if (new Date(now - 86400000).toDateString() === d.toDateString()) return t("yesterday", clock);
  return d.toLocaleDateString(locale, { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

// What is shown

function allLabels() {
  const seen = new Map();
  for (const n of notes.values()) if (!n.trashed) for (const l of n.labels || []) if (!seen.has(lower(l))) seen.set(lower(l), l);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "th"));
}

function matches(n, q) {
  const words = lower(q).split(/\s+/).filter(Boolean);
  const hay = lower([n.title, n.body, ...(n.items || []).map((i) => i.text), ...(n.labels || [])].join("\n"));
  return words.every((w) => hay.includes(w));
}

function shown() {
  let list = [...notes.values()];
  if (query) list = list.filter((n) => !n.trashed && matches(n, query));
  else if (view === "notes") list = list.filter((n) => !n.trashed && !n.archived);
  else if (view === "archive") list = list.filter((n) => !n.trashed && n.archived);
  else if (view === "trash") list = list.filter((n) => n.trashed);
  else if (view.startsWith("label:")) { const l = lower(view.slice(6)); list = list.filter((n) => !n.trashed && (n.labels || []).some((x) => lower(x) === l)); }
  const by = settings.sort || "changed";
  list.sort((a, b) => by === "title" ? (a.title || a.body).localeCompare(b.title || b.body, "th") : (b[by] || 0) - (a[by] || 0));
  return list;
}

function drawSide() {
  const item = (name, iconName, label, count) => h("button", { type: "button", className: view === name && !query ? "on" : "", "aria-current": view === name && !query ? "page" : null, onclick: () => go(name) },
    icon(iconName), h("span", {}, label), count ? h("small", {}, String(count)) : null);
  const labels = allLabels();
  $("#side").replaceChildren(...[
    item("notes", "notes", t("notes")),
    labels.length ? h("h3", {}, t("labels")) : null,
    ...labels.map((l) => item("label:" + l, "label", l)),
    labels.length ? h("button", { type: "button", onclick: () => go("labels") }, icon("edit"), h("span", {}, t("editLabels"))) : null,
    item("archive", "archive", t("archive")),
    item("trash", "trash", t("trash")),
    h("button", { type: "button", className: "last" + (view === "settings" ? " on" : ""), onclick: () => go("settings") }, icon("settings"), h("span", {}, t("settings")), update ? h("small", {}, "●") : null),
  ].filter(Boolean));
}

function go(name) {
  view = name;
  query = "";
  $("#q").value = "";
  $("#side").classList.remove("open");
  draw();
  $("#page").scrollTop = 0;
}

function drawTop() {
  $("#menuButton").replaceChildren(icon("menu"));
  $("#menuButton").title = t("menu");
  $("#searchIcon").replaceChildren(icon("search"));
  $("#q").placeholder = t("search");
  const grid = settings.view !== "list";
  $("#viewButton").replaceChildren(icon(grid ? "list" : "grid"));
  $("#viewButton").title = t(grid ? "list" : "grid");
  const b = $("#syncButton");
  b.className = "icon" + (!google ? " off" : syncInfo.busy ? " busy" : syncInfo.error ? " bad" : "");
  b.replaceChildren(icon(!google ? "cloudOff" : syncInfo.busy ? "sync" : "cloud"));
  b.title = !google ? t("syncOff") : syncInfo.busy ? t("syncing") : syncInfo.error ? t("syncError", t("f_" + syncInfo.error)) : t("syncedAt", when(syncInfo.at));
  b.setAttribute("aria-label", b.title);
  $("#fab").hidden = !ANDROID() && innerWidth > 760 || !["notes", "archive"].includes(view) && !view.startsWith("label:") || !!query;
  $("#fab").replaceChildren(icon("plus"));
  $("#fab").title = t("newNote");
}

function card(n) {
  const items = (n.items || []).filter((i) => i.text.trim());
  const open = n.list ? (settings.bottom ? items.filter((i) => !i.done) : items) : [];
  const ticked = n.list ? items.filter((i) => i.done) : [];
  const listed = n.list ? (settings.bottom ? open : items).slice(0, 8) : [];
  const more = n.list ? items.length - listed.length : 0;
  const acts = n.trashed
    ? [iconButton("restore", t("restore"), (e) => { e.stopPropagation(); change(n, { trashed: 0 }); toast(t("restored")); }), iconButton("trash", t("forever"), (e) => { e.stopPropagation(); forever(n); })]
    : [iconButton("palette", t("color"), (e) => { e.stopPropagation(); palette(e.currentTarget, n, (c) => change(n, { color: c })); }),
       iconButton(n.archived ? "unarchive" : "archive", t(n.archived ? "unarchive" : "archiveIt"), (e) => { e.stopPropagation(); archive(n); }),
       iconButton("trash", t("trashIt"), (e) => { e.stopPropagation(); trash(n); })];
  const node = h("article", { className: "card", tabindex: "0", "data-c": n.color || "", role: "button", "aria-label": n.title || n.body.slice(0, 60) || t("newNote"),
    onclick: () => openEditor(n.id), onkeydown: (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === node) { e.preventDefault(); openEditor(n.id); } } },
    n.trashed ? null : iconButton("pin", t(n.pinned ? "unpin" : "pin"), (e) => { e.stopPropagation(); change(n, { pinned: !n.pinned }); }, { className: "icon pin" + (n.pinned ? " on" : "") }),
    n.title ? h("h4", {}, n.title) : null,
    !n.list && n.body ? h("p", {}, n.body) : null,
    listed.length ? h("ul", {}, listed.map((i) => h("li", { className: i.done ? "done" : "" }, h("i"), h("span", {}, i.text)))) : null,
    more > 0 ? h("div", { className: "more" }, settings.bottom && ticked.length ? t("doneItems", ticked.length) : `+${more}`) : null,
    h("div", { className: "foot" }, n.copyOf ? h("span", { className: "chip copy", title: t("copyOf") }, "⟲") : null, (n.labels || []).map((l) => h("span", { className: "chip" }, l)), h("div", { className: "acts" }, acts)),
  );
  return node;
}

function empty(title, text, withButton) {
  return h("div", { className: "empty" }, h("img", { src: "logo.png", alt: "" }), h("h2", {}, title), h("p", {}, text),
    withButton ? h("button", { className: "main", type: "button", onclick: () => newNote(false) }, t("newNote")) : null);
}

const darkSystem = matchMedia("(prefers-color-scheme: dark)");
darkSystem.addEventListener("change", () => draw());

function draw() {
  document.documentElement.lang = t("notes") === "โน้ต" ? "th" : "en";
  document.documentElement.classList.toggle("dark", settings.theme === "dark" || settings.theme !== "light" && darkSystem.matches);
  drawTop();
  drawSide();
  const page = $("#page");
  const top = page.scrollTop;
  if (view === "settings" && !query) return drawSettings();
  if (view === "labels" && !query) return drawLabels();
  const list = shown();
  const grid = (cards) => h("div", { className: "grid" + (settings.view === "list" ? " list" : "") }, cards.map(card));
  const parts = [];
  if (!query && (view === "notes" || view.startsWith("label:"))) {
    parts.push(h("div", { className: "take", onclick: (e) => { if (!e.target.closest("button")) newNote(false); } }, h("span", {}, t("take")),
      iconButton("checklist", t("newList"), () => newNote(true))));
  }
  if (view === "trash" && !query && list.length) {
    parts.push(h("div", { className: "bar" }, h("span", {}, t("trashSays")), h("button", { className: "line bad", type: "button", onclick: emptyTrash }, t("clearTrash"))));
  }
  if (!list.length) {
    parts.push(query ? empty(t("noResults"), "") : view === "archive" ? empty(t("emptyArchive"), t("emptyArchiveText")) : view === "trash" ? empty(t("emptyTrash"), t("emptyTrashText"))
      : view.startsWith("label:") ? empty(t("emptyLabel"), "") : empty(t("emptyNotes"), t("emptyNotesText"), ANDROID()));
  } else if (query) {
    parts.push(h("div", { className: "note-head" }, t("results")), grid(list));
  } else if (view === "trash" || view === "archive") {
    parts.push(grid(list));
  } else {
    const pinned = list.filter((n) => n.pinned), others = list.filter((n) => !n.pinned);
    if (pinned.length) parts.push(h("div", { className: "note-head" }, t("pinned")), grid(pinned));
    if (others.length) parts.push(pinned.length ? h("div", { className: "note-head" }, t("others")) : null, grid(others));
  }
  page.replaceChildren(...parts.filter(Boolean));
  page.scrollTop = top;
}

// Changing notes

function save(n) {
  notes.set(n.id, n);
  send("save", { note: n });
}
function change(n, fields) {
  const next = { ...notes.get(n.id), ...fields };
  save(next);
  if (editing && editing.id === n.id) { Object.assign(editing, fields); drawEditor(); }
  draw();
}
function trash(n) {
  const before = { ...notes.get(n.id) };
  change(n, { trashed: Date.now(), pinned: false });
  toast(t("movedTrash"), () => save(before) || draw());
}
function archive(n) {
  const was = !!n.archived;
  change(n, { archived: !was, pinned: false });
  toast(t(was ? "unarchived" : "archived"), () => { change(n, { archived: was }); });
}
function forever(n) {
  ask(t("sureForever"), t("sureForeverText"), t("forever"), () => { notes.delete(n.id); send("remove", { id: n.id }); closeEditor(true); draw(); });
}
function emptyTrash() {
  const count = [...notes.values()].filter((n) => n.trashed).length;
  ask(t("sureTrash"), t("sureTrashText", count), t("clearTrash"), () => { for (const n of [...notes.values()]) if (n.trashed) notes.delete(n.id); send("emptyTrash"); draw(); });
}
function newNote(list) {
  const labels = view.startsWith("label:") ? [view.slice(6)] : [];
  const n = { id: id(), title: "", body: "", list, items: list ? [{ id: id(), text: "", done: false }] : [], color: "", pinned: false, archived: view === "archive", trashed: 0, labels, created: 0, changed: 0, copyOf: "", fresh: true };
  editing = n;
  showEditor(true);
}

// The editor

function openEditor(noteId) {
  const n = notes.get(noteId);
  if (!n) return;
  editing = JSON.parse(JSON.stringify(n));
  showEditor(false);
}

function showEditor(fresh) {
  const d = $("#editor");
  drawEditor();
  if (!d.open) d.showModal();
  setTimeout(() => { const f = fresh ? (editing.list ? d.querySelector(".row input[type=text]") : d.querySelector("textarea")) : null; if (f) f.focus(); }, 0);
}

function dirty() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 500);
}

/** Saves what is being typed now. The desktop calls it before the window closes. */
function flush() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (!editing) return;
  const { fresh, ...n } = editing;
  const old = notes.get(n.id);
  const clean = { ...n, items: (n.items || []) };
  if (fresh && isBlank(clean)) return;
  if (old && JSON.stringify({ ...old, changed: 0, created: 0 }) === JSON.stringify({ ...clean, changed: 0, created: 0 })) return;
  delete editing.fresh;
  save(clean);
}
window.flush = flush;

const isBlank = (n) => !n.title.trim() && !n.body.trim() && !(n.items || []).some((i) => i.text.trim());

function closeEditor(silent) {
  const d = $("#editor");
  if (!editing) { if (d.open) d.close(); return; }
  if (!silent) {
    flush();
    const n = notes.get(editing.id);
    // Nothing written: the note is not kept.
    if (n && isBlank(n) && !n.trashed) { notes.delete(n.id); send("remove", { id: n.id }); if (!editing.fresh) toast(t("emptied")); }
  }
  editing = null;
  if (d.open) d.close();
  closeMenu();
  draw();
}

function grow(area) {
  area.style.height = "auto";
  area.style.height = area.scrollHeight + 2 + "px";
}

function drawEditor() {
  const n = editing, d = $("#editor");
  d.dataset.c = n.color || "";
  const title = h("input", { className: "t", type: "text", value: n.title, placeholder: t("title"), "aria-label": t("title"), maxlength: "1000",
    oninput: (e) => { n.title = e.target.value; dirty(); },
    onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); const next = d.querySelector(n.list ? ".row input[type=text]" : "textarea"); if (next) next.focus(); } } });
  let content;
  if (!n.list) {
    const area = h("textarea", { value: n.body, placeholder: t("body"), "aria-label": t("body"), oninput: (e) => { n.body = e.target.value; grow(e.target); dirty(); } });
    requestAnimationFrame(() => grow(area));
    content = area;
  } else {
    content = drawItems(n);
  }
  const chips = (n.labels || []).length ? h("div", { className: "chips" }, n.labels.map((l) => h("span", { className: "chip" }, l))) : null;
  const stamp = n.changed ? h("div", { className: "when", title: n.created ? t("createdAt", new Date(n.created).toLocaleString()) : "" }, t("edited", when(n.changed))) : null;
  const copy = n.copyOf ? h("div", { className: "chips" }, h("span", { className: "chip copy" }, t("copyOf"))) : null;
  const tools = n.trashed
    ? [iconButton("restore", t("restore"), () => { change(n, { trashed: 0 }); toast(t("restored")); }), iconButton("trash", t("forever"), () => forever(n))]
    : [iconButton(n.list ? "text" : "checklist", t(n.list ? "toText" : "toList"), () => toggleList(n)),
       iconButton("palette", t("color"), (e) => palette(e.currentTarget, n, (c) => { n.color = c; d.dataset.c = c; flush(); draw(); })),
       iconButton("label", t("label"), (e) => labelMenu(e.currentTarget, n)),
       iconButton(n.archived ? "unarchive" : "archive", t(n.archived ? "unarchive" : "archiveIt"), () => { flush(); const was = !!n.archived; closeEditor(true); if (notes.has(n.id)) archive({ ...notes.get(n.id), archived: was }); }),
       iconButton("trash", t("trashIt"), () => { flush(); closeEditor(true); if (notes.has(n.id)) trash(notes.get(n.id)); }),
       iconButton("more", t("more"), (e) => moreMenu(e.currentTarget, n))];
  d.replaceChildren(
    h("div", { className: "scroll" },
      h("div", { className: "head" }, title, n.trashed ? null : iconButton("pin", t(n.pinned ? "unpin" : "pin"), () => { n.pinned = !n.pinned; flush(); drawEditor(); draw(); }, { "aria-pressed": String(!!n.pinned) })),
      copy, content, chips, stamp),
    h("div", { className: "tools" }, tools, h("button", { className: "main", type: "button", onclick: () => closeEditor(false) }, t("done"))),
  );
}

function drawItems(n) {
  const box = h("div", { className: "items" });
  const rowOf = (item) => {
    const text = h("input", { type: "text", value: item.text, placeholder: t("item"), "aria-label": t("item"), maxlength: "10000",
      oninput: (e) => { item.text = e.target.value; dirty(); },
      onkeydown: (e) => {
        if (e.key === "Enter") { e.preventDefault(); addItem(n, item); }
        else if (e.key === "Backspace" && !item.text && n.items.length > 1) { e.preventDefault(); removeItem(n, item, true); }
      } });
    const tick = h("input", { type: "checkbox", checked: item.done, "aria-label": item.text || t("item"), onchange: (e) => { item.done = e.target.checked; flush(); drawEditor(); draw(); } });
    const row = h("div", { className: "row" + (item.done ? " done" : ""), "data-id": item.id, draggable: "true" }, h("span", { className: "grip" }, icon("grip")), tick, text, iconButton("close", t("removeItem"), () => removeItem(n, item, false)));
    row.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", item.id); row.style.opacity = ".4"; });
    row.addEventListener("dragend", () => { row.style.opacity = ""; });
    row.addEventListener("dragover", (e) => e.preventDefault());
    row.addEventListener("drop", (e) => {
      e.preventDefault();
      const from = n.items.findIndex((i) => i.id === e.dataTransfer.getData("text/plain")), to = n.items.findIndex((i) => i.id === item.id);
      if (from < 0 || to < 0 || from === to) return;
      const [moved] = n.items.splice(from, 1);
      n.items.splice(to, 0, moved);
      flush(); drawEditor(); draw();
    });
    return row;
  };
  const open = settings.bottom ? n.items.filter((i) => !i.done) : n.items;
  const ticked = settings.bottom ? n.items.filter((i) => i.done) : [];
  box.append(...open.map(rowOf), h("button", { className: "add", type: "button", onclick: () => addItem(n, null) }, icon("plus"), h("span", {}, t("addItem"))));
  if (ticked.length) box.append(h("div", { className: "split" }, t("doneItems", ticked.length)), ...ticked.map(rowOf));
  return box;
}

function addItem(n, after) {
  const item = { id: id(), text: "", done: false };
  const at = after ? n.items.indexOf(after) + 1 : n.items.filter((i) => !settings.bottom || !i.done).length;
  n.items.splice(at, 0, item);
  drawEditor();
  const input = $(`#editor .row[data-id="${item.id}"] input[type=text]`);
  if (input) input.focus();
}

function removeItem(n, item, focusPrevious) {
  const at = n.items.indexOf(item);
  n.items.splice(at, 1);
  flush();
  drawEditor();
  const previous = n.items[Math.max(0, at - 1)];
  const input = previous && focusPrevious ? $(`#editor .row[data-id="${previous.id}"] input[type=text]`) : null;
  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

function toggleList(n) {
  if (n.list) {
    n.body = [n.body, ...n.items.filter((i) => i.text.trim()).map((i) => i.text)].filter(Boolean).join("\n");
    n.items = [];
    n.list = false;
  } else {
    n.items = n.body.split("\n").map((line) => line.replace(/^\s*([-*•]|\[[ xX]?\])\s*/, "")).filter((line) => line.trim()).map((text) => ({ id: id(), text, done: false }));
    if (!n.items.length) n.items.push({ id: id(), text: "", done: false });
    n.body = "";
    n.list = true;
  }
  flush();
  drawEditor();
  draw();
}

function noteText(n) {
  return [n.title, n.list ? n.items.filter((i) => i.text.trim()).map((i) => (i.done ? "☑ " : "☐ ") + i.text).join("\n") : n.body].filter(Boolean).join("\n\n");
}

// Menus and dialogs

function closeMenu() { $("#menu").hidden = true; }
function openMenu(anchor, children) {
  const menu = $("#menu");
  menu.replaceChildren(...children);
  menu.hidden = false;
  // In a modal dialog the menu must be inside it to be on top.
  const d = $("#editor");
  if (d.open && menu.parentElement !== d) d.append(menu); else if (!d.open && menu.parentElement !== document.body) document.body.append(menu);
  const r = anchor.getBoundingClientRect(), m = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(innerWidth - m.width - 8, r.left)) + "px";
  menu.style.top = (r.bottom + m.height + 8 > innerHeight ? Math.max(8, r.top - m.height - 4) : r.bottom + 4) + "px";
  const first = menu.querySelector("input, button");
  if (first) first.focus();
}

function palette(anchor, n, pick) {
  const colors = ["", "red", "orange", "yellow", "green", "teal", "blue", "navy", "purple", "pink", "brown", "gray"];
  openMenu(anchor, [h("div", { className: "palette" }, colors.map((c) => h("button", { type: "button", "data-c": c, title: t("c_" + c), "aria-label": t("c_" + c), "aria-pressed": String((n.color || "") === c),
    onclick: () => { pick(c); closeMenu(); } })))]);
}

function labelMenu(anchor, n) {
  const find = h("input", { type: "text", placeholder: t("labelName"), "aria-label": t("labelName"), maxlength: "50" });
  const list = h("div");
  const drawList = () => {
    const q = find.value.trim(), all = allLabels();
    (n.labels || []).forEach((l) => { if (!all.some((x) => lower(x) === lower(l))) all.push(l); });
    const fits = all.filter((l) => lower(l).includes(lower(q)));
    list.replaceChildren(...fits.map((l) => h("label", {}, h("input", { type: "checkbox", checked: (n.labels || []).some((x) => lower(x) === lower(l)),
      onchange: (e) => { n.labels = e.target.checked ? [...(n.labels || []), l] : n.labels.filter((x) => lower(x) !== lower(l)); flush(); drawEditor(); draw(); } }), h("span", {}, l))),
      q && !all.some((l) => lower(l) === lower(q)) ? h("button", { type: "button", onclick: () => { n.labels = [...(n.labels || []), q]; find.value = ""; flush(); drawEditor(); draw(); drawList(); } }, icon("plus"), h("span", {}, t("newLabel", q))) : null);
  };
  find.addEventListener("input", drawList);
  find.addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = list.querySelector("button"); if (b) b.click(); } });
  openMenu(anchor, [h("div", { className: "find" }, find), list]);
  drawList();
}

function moreMenu(anchor, n) {
  const entry = (name, label, act) => h("button", { type: "button", onclick: () => { closeMenu(); act(); } }, icon(name), h("span", {}, label));
  openMenu(anchor, [
    entry("copy", t("copyText"), () => { send("copy", { text: noteText(n) }); toast(t("copied")); }),
    ANDROID() ? entry("share", t("share"), () => send("share", { text: noteText(n), title: n.title })) : null,
    entry("notes", t("duplicate"), () => {
      flush();
      const copy = { ...JSON.parse(JSON.stringify(n)), id: id(), created: 0, changed: 0, pinned: false, copyOf: "" };
      delete copy.fresh;
      save(copy);
      openEditor(copy.id);
      draw();
    }),
  ].filter(Boolean));
}

function ask(title, text, yes, act, danger = true) {
  const d = $("#ask");
  d.replaceChildren(h("div", { className: "box" }, h("h2", {}, title), text ? h("p", {}, text) : null,
    h("div", { className: "buttons" }, h("button", { className: "line", type: "button", onclick: () => d.close() }, t("cancel")),
      h("button", { className: danger ? "line bad" : "main", type: "button", onclick: () => { d.close(); act(); } }, yes))));
  d.showModal();
}

function toast(text, undo) {
  const box = $("#toast");
  clearTimeout(toastTimer);
  box.replaceChildren(h("span", {}, text), undo ? h("button", { type: "button", onclick: () => { box.hidden = true; undo(); } }, t("undo")) : null);
  box.hidden = false;
  toastTimer = setTimeout(() => { box.hidden = true; }, 5000);
}

// Settings

function setRow(label, small, control) {
  return h("div", { className: "set" }, h("div", {}, h("span", {}, label), small ? h("small", {}, small) : null), control);
}
function choice(key, options) {
  return h("select", { "aria-label": t(key), onchange: (e) => send("set", { key, value: e.target.value }) }, options.map(([v, label]) => h("option", { value: v, selected: settings[key] === v ? "selected" : null }, label)));
}
function toggle(key) {
  return h("input", { type: "checkbox", className: "switch", checked: !!settings[key], "aria-label": t(key), onchange: (e) => send("set", { key, value: e.target.checked }) });
}

function drawSettings() {
  const page = $("#page");
  const email = h("input", { type: "email", placeholder: t("email"), "aria-label": t("email"), autocomplete: "username" });
  const password = h("input", { type: "password", placeholder: t("password"), "aria-label": t("password"), autocomplete: "current-password" });
  const go = (c) => { if (!email.value.trim() || !password.value) return; accountBusy = true; send(c, { email: email.value.trim(), password: password.value }); password.value = ""; drawSettings(); };
  const accountPart = account
    ? h("div", { className: "panel" }, h("div", {}, h("b", {}, account), h("small", {}, t("sAccount"))), h("button", { className: "line", type: "button", onclick: () => ask(t("sureSignOut"), t("signOutText"), t("signOut"), () => send("signOut")) }, t("signOut")))
    : accountBusy ? h("div", { className: "panel" }, h("div", { className: "wait" }), h("div", {}, t("waitAccount")))
    : h("form", { className: "form", onsubmit: (e) => { e.preventDefault(); go("signIn"); } }, email, password,
        h("div", { className: "buttons" }, h("button", { className: "main", type: "submit" }, t("signIn")), h("button", { className: "line", type: "button", onclick: () => { password.autocomplete = "new-password"; go("signUp"); } }, t("signUp"))));
  const drivePart = !googleReady ? h("p", { className: "say" }, t("noGoogle"))
    : !account ? h("p", { className: "say" }, t("needAccount"))
    : google ? h("div", { className: "panel" }, h("div", {}, h("b", {}, t("connectedAs", google)), h("small", {}, syncInfo.busy ? t("syncing") : syncInfo.error ? t("syncError", t("f_" + syncInfo.error)) : syncInfo.at ? t("syncedAt", when(syncInfo.at)) : "")),
        h("button", { className: "line", type: "button", onclick: () => send("syncNow") }, t("syncNow")),
        h("button", { className: "line", type: "button", onclick: () => send("link", { url: "https://drive.google.com/drive/search?q=" + encodeURIComponent('"IngUn Notes"') }) }, t("openDrive")),
        h("button", { className: "line bad", type: "button", onclick: () => ask(t("sureDisconnect"), t("disconnectText"), t("disconnect"), () => send("googleDisconnect")) }, t("disconnect")))
    : h("div", { className: "panel" }, h("div", {}, h("small", {}, t("syncOff"))), h("button", { className: "main", type: "button", onclick: () => send("googleConnect") }, icon("cloud"), " ", t("connect")));
  const site = "https://ingun-notes.vercel.app/";
  page.replaceChildren(h("div", { className: "settings" },
    h("h1", {}, t("settings")),
    h("h2", {}, t("sAccount")), h("p", { className: "say" }, t("sAccountText")), accountPart,
    h("h2", {}, t("sDrive")), h("p", { className: "say" }, t("sDriveText")), drivePart,
    h("h2", {}, t("sLook")), h("p", { className: "say" }, t("sSync")),
    setRow(t("theme"), "", choice("theme", [["system", t("system")], ["light", t("light")], ["dark", t("dark")]])),
    setRow(t("lang"), "", choice("lang", [["auto", t("auto")], ["th", "ไทย"], ["en", "English"]])),
    setRow(t("view"), "", choice("view", [["grid", t("vGrid")], ["list", t("vList")]])),
    setRow(t("sort"), "", choice("sort", [["changed", t("byChanged")], ["created", t("byCreated")], ["title", t("byTitle")]])),
    setRow(t("bottom"), "", toggle("bottom")),
    h("h2", {}, t("sUpdate")),
    update ? h("div", { className: "panel" }, h("div", {}, h("b", {}, t("newVersion", update.version)), h("small", {}, ((update.notes || {})[t("notes") === "โน้ต" ? "th" : "en"] || []).join(" · "))), h("button", { className: "main", type: "button", onclick: () => send("releases") }, t("getIt"))) : null,
    setRow(t("updates"), t("updatesText"), toggle("updates")),
    setRow(t("version", version), "", h("button", { className: "line", type: "button", onclick: () => send("checkUpdate") }, t("checkNow"))),
    h("h2", {}, t("sAbout")), h("p", { className: "say" }, t("aboutText")),
    h("div", { className: "bar", style: "justify-content:flex-start;margin-left:0" },
      h("button", { className: "line", type: "button", onclick: () => send("link", { url: site + "manual" }) }, t("manual")),
      h("button", { className: "line", type: "button", onclick: () => send("link", { url: site }) }, t("website")),
      h("button", { className: "line", type: "button", onclick: () => send("link", { url: site + "privacy" }) }, t("privacy")),
      h("button", { className: "line", type: "button", onclick: () => send("link", { url: "https://github.com/erkawit/IngUn-Notes" }) }, "GitHub")),
  ));
}

function drawLabels() {
  const labels = allLabels();
  $("#page").replaceChildren(h("div", { className: "settings" }, h("h1", {}, t("editLabels")),
    labels.length ? h("div", { className: "labels-edit" }, labels.map((l) => {
      const name = h("input", { type: "text", value: l, "aria-label": t("labelName"), maxlength: "50" });
      const rename = () => { const to = name.value.trim(); if (to && to !== l) { send("relabel", { from: l, to }); for (const n of notes.values()) n.labels = (n.labels || []).map((x) => lower(x) === lower(l) ? to : x); draw(); } };
      name.addEventListener("keydown", (e) => { if (e.key === "Enter") rename(); });
      return h("div", { className: "set" }, icon("label"), name, iconButton("check", t("rename"), rename),
        iconButton("trash", t("removeLabel"), () => ask(t("sureLabel", l), t("sureLabelText"), t("removeLabel"), () => { send("relabel", { from: l, to: "" }); for (const n of notes.values()) n.labels = (n.labels || []).filter((x) => lower(x) !== lower(l)); draw(); })));
    })) : h("p", { className: "say" }, t("noLabels"))));
}

// Messages of the core

function receive(m) {
  switch (m.type) {
    case "system": os = m.os; systemLang = m.lang; document.body.classList.toggle("android", ANDROID()); break;
    case "state":
      notes = new Map(m.notes.map((n) => [n.id, n]));
      settings = m.settings; account = m.account; google = m.google; googleReady = m.googleReady; syncInfo = m.sync; version = m.version;
      update = m.update && m.update.version ? m.update : null;
      if (m.kind) os = os || m.kind;
      break;
    case "notes": {
      notes = new Map(m.notes.map((n) => [n.id, n]));
      // A note that is open changed on another device, or went away.
      if (editing && !editing.fresh) {
        const n = notes.get(editing.id);
        if (!n) { editing = null; $("#editor").close(); }
        else if (n.changed > (editing.changed || 0) && !saveTimer) { editing = JSON.parse(JSON.stringify(n)); drawEditor(); }
      }
      break;
    }
    case "saved": {
      const n = notes.get(m.id);
      if (n) { n.changed = m.changed; n.created = m.created; }
      if (editing && editing.id === m.id) { editing.changed = m.changed; editing.created = m.created; const w = $("#editor .when"); if (w) w.textContent = t("edited", when(m.changed)); }
      return;
    }
    case "settings": settings = m.settings; break;
    case "links":
      account = m.account; google = m.google; accountBusy = false;
      if ($("#ask").open && $("#ask").dataset.google) $("#ask").close();
      break;
    case "sync": syncInfo = m; drawTop(); if (view === "settings") drawSettings(); return;
    case "busy": return;
    case "open": {
      const d = $("#ask");
      d.dataset.google = "1";
      d.replaceChildren(h("div", { className: "box" }, h("div", { className: "wait" }), h("h2", {}, t("waitGoogle")), h("p", {}, t("waitGoogleText")),
        h("div", { className: "buttons" }, h("button", { className: "line", type: "button", onclick: () => { send("googleCancel"); d.close(); } }, t("cancel")))));
      d.addEventListener("close", () => delete d.dataset.google, { once: true });
      if (!d.open) d.showModal();
      return;
    }
    case "fail":
      accountBusy = false;
      if ($("#ask").open && $("#ask").dataset.google) $("#ask").close();
      toast(t("f_" + m.code));
      break;
    case "update": if (m.none) { toast(t("latest")); return; } update = m; break;
    // Text that another app shared. It is kept only if the person keeps it.
    case "shared":
      if (editing) closeEditor(false);
      newNote(false);
      editing.title = (m.title || "").slice(0, 1000);
      editing.body = m.text || "";
      drawEditor();
      return;
  }
  draw();
}
window.receive = receive;

/** The back button of Android: returns whether the page used it. */
function back() {
  if (!$("#menu").hidden) { closeMenu(); return true; }
  if ($("#ask").open) { $("#ask").close(); return true; }
  if (editing) { closeEditor(false); return true; }
  if ($("#side").classList.contains("open")) { $("#side").classList.remove("open"); return true; }
  if (query) { query = ""; $("#q").value = ""; draw(); return true; }
  if (view !== "notes") { go("notes"); return true; }
  return false;
}
window.back = back;

// Wiring

$("#q").addEventListener("input", (e) => { query = e.target.value.trim(); draw(); });
$("#viewButton").addEventListener("click", () => send("set", { key: "view", value: settings.view === "list" ? "grid" : "list" }));
$("#syncButton").addEventListener("click", () => { if (google) send("syncNow"); else go("settings"); });
$("#menuButton").addEventListener("click", () => $("#side").classList.toggle("open"));
$("#fab").addEventListener("click", () => newNote(false));
$("#editor").addEventListener("cancel", (e) => { e.preventDefault(); if (!$("#menu").hidden) closeMenu(); else closeEditor(false); });
$("#editor").addEventListener("click", (e) => { if (e.target === $("#editor")) closeEditor(false); else if (!e.target.closest("#menu") && !e.target.closest(".tools")) closeMenu(); });
document.addEventListener("click", (e) => { if (!e.target.closest("#menu") && !e.target.closest("button.icon")) closeMenu(); if (!e.target.closest("#side") && !e.target.closest("#menuButton")) $("#side").classList.remove("open"); });
document.addEventListener("keydown", (e) => {
  const mod = MAC() ? e.metaKey : e.ctrlKey;
  if (e.key === "Escape" && !$("#menu").hidden) { closeMenu(); e.preventDefault(); }
  else if (mod && e.key.toLowerCase() === "n" && !editing) { e.preventDefault(); newNote(e.shiftKey); }
  else if (mod && e.key.toLowerCase() === "f" && !editing) { e.preventDefault(); $("#q").focus(); }
  else if (mod && e.key === "Enter" && editing) { e.preventDefault(); closeEditor(false); }
});
addEventListener("resize", () => drawTop());
setInterval(() => { if (!editing && view !== "settings") drawTop(); }, 60000);
draw();
send("ready");
