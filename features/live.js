/* feature: live — «غرفة البث» (#/live). Owned by session C3.
   A one-hand desk for live-stream moderators: one search box over every section, terse results,
   and per result: copy the timestamped YouTube link (clips[0] = the source of the summary), copy a chat-sized answer,
   copy the text reference, add to this stream's list (sessionStorage), watch the spot inline.
   Keys: / search · ↑↓ move · Enter link · C answer · R reference · A list · W watch · O open. Uses SH.shareKit (share.js). */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

const CHAT_MAX = 200;               // YouTube live chat limit, link included
const LIMIT = 30;
const KEY = "live-list";
const MODE = { caller: "شبهة", muslim: "سؤال مسلم", sheikh: "إشكال على الكتاب" };
const EXAMPLES = ["يوحنا 17", "أبي أعظم مني", "زواج عائشة", "تحريف الإنجيل", "الناسخ والمنسوخ"];
SH.strings({ liveTitle: "غرفة البث" });
SH.tools.push({ href: "#/live", title: "غرفة البث",
  desc: "لمشرفي البث المباشر: ابحث بكلمة أو بمرجع، وانسخ رابط موضع الرد أو جواباً قصيراً للدردشة في ثوانٍ" });

const K = () => SH.shareKit;
const ascii = s => String(s || "").replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const N = s => ascii(SH.norm(s)).replace(/\s*:\s*/g, ":").replace(/\s+/g, " ").trim();

/* ---------- index & search ---------- */
let IDX = null;
function index() {
  if (IDX) return IDX;
  let recs = null;
  if (SH.IDX) recs = new Map(SH.IDX.map(r => [r.it.id, r]));
  else if (SH.search?.build) { try { recs = new Map(SH.search.build(SH.DB.items).map(r => [r.it.id, r])); } catch (e) { console.error(e); } }
  IDX = SH.DB.items.map(it => {
    const labels = K().refLabels(it);
    return { it, rec: recs?.get(it.id) || null, q: N(it.q), refs: labels.map(N), refTxt: N(labels.join(" ") + " " + (it.bk || []).join(" ")),
      body: N([it.a, ...(it.p || []), ...(it.tags || [])].join(" ")) };
  });
  return IDX;
}
// "يوحنا 17" / "يوحنا 17:21" → exact reference hits rank first
const refQuery = q => { const m = N(q).match(/^(\D+?)\s?(\d+)(?::(\d+))?$/); return m ? N(q) : null; };
const refHit = (r, rq) => rq && r.refs.some(l => l === rq || l.startsWith(rq + ":") || l.startsWith(rq + "-"));
function search(q) {
  const terms = N(q).split(" ").filter(Boolean);
  if (!terms.length) return [];
  const rq = refQuery(q), ext = SH.search?.match, out = [];
  for (const r of index()) {
    let s = 0;
    if (ext && r.rec) { try { s = +ext(r.rec, q) || 0; } catch { s = 0; } }
    if (!s) {
      let ok = true;
      for (const t of terms) {
        if (r.q.includes(t)) s += 3; else if (r.refTxt.includes(t)) s += 2; else if (r.body.includes(t)) s += 1; else { ok = false; break; }
      }
      if (!ok) s = 0;
    }
    if (refHit(r, rq)) s += 20;
    if (s > 0) out.push([s, r.it]);
  }
  out.sort((a, b) => b[0] - a[0] || b[1].n - a[1].n || b[1].clips.length - a[1].clips.length);
  return out.map(x => x[1]);
}

/* ---------- this stream's list (sessionStorage) ---------- */
const listGet = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch { return []; } };
const listSet = ids => sessionStorage.setItem(KEY, JSON.stringify(ids));
const inList = id => listGet().includes(id);

/* ---------- copy actions ---------- */
const chatText = it => {
  const k = K(), c = k.src(it), link = c ? k.ytUrl(c) : k.pageUrl(it);
  const tail = it.partial ? ` (${k.PARTIAL})` : "";
  return `${k.trim(k.shortA(it, 400), CHAT_MAX - link.length - tail.length - 1)}${tail} ${link}`;
};
// references that match the query come first; chat needs a handful, not ten
const orderedRefs = it => {
  const terms = N(Q).split(" ").filter(Boolean), rq = refQuery(Q);
  const ls = K().refLabels(it), hit = l => { const n = N(l); return rq ? n === rq || n.startsWith(rq + ":") : terms.some(t => n.includes(t)); };
  return [...ls.filter(hit), ...ls.filter(l => !hit(l))];
};
const refText = it => orderedRefs(it).slice(0, 5).join("، ");
function exportText() {
  const k = K(), by = SH.BYID(), items = listGet().map(id => by[id]).filter(Boolean);
  const date = new Date().toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
  return [`قائمة البث · ${date}`, "",
    ...items.map((it, i) => `${SH.num(i + 1)}. ${k.flat(it.q)}\n${k.src(it) ? k.ytUrl(k.src(it)) : k.pageUrl(it)}\n`),
    k.FOOT, location.origin + location.pathname.replace(/index\.html$/, "")].join("\n");
}
async function doCopy(text, msg) { SH.toast(await K().copy(text) ? msg : SH.T("copyFailed")); }

/* ---------- view ---------- */
const CSS = `
.lv { display: flex; flex-direction: column; gap: 16px; }
.lv-head h1 { font-size: 24px; font-weight: 600; margin: 0 0 4px; }
.lv-head p { margin: 0; color: var(--text-2); font-size: 15px; max-width: 64ch; }
.lv-search { height: 60px; border-radius: var(--r-card); padding: 0 16px; }
.lv-search input { font-size: 19px; }
.lv-search .ic { width: 20px; height: 20px; }
kbd { display: inline-grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px; border: 1px solid var(--line-strong); border-bottom-width: 2px; border-radius: 6px; background: var(--surface); font: 500 12px/1 var(--ui); color: var(--text-2); direction: ltr; }
.lv-search kbd { flex: none; }
.lv-keys { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: -4px 0 0; font-size: 13px; color: var(--muted); }
.lv-keys span { display: inline-flex; align-items: center; gap: 4px; }
.lv-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
.lv-count { font-size: 13px; color: var(--muted); margin: 0 0 8px; min-height: 20px; }
.lv-res { container-type: inline-size; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; outline: none; }
.lv-row { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-card); padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 16px; align-items: center; cursor: default; transition: border-color .15s var(--ease), background-color .15s var(--ease); }
.lv-row[aria-selected="true"] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.lv-res:focus-visible .lv-row[aria-selected="true"] { background: var(--accent-soft); }
.lv-q { font-size: 16px; font-weight: 500; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lv-q:hover { color: var(--accent-ink); }
.lv-meta { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 13px; color: var(--muted); margin-top: 2px; }
.lv-meta .tag { color: var(--accent-ink); }
.lv-meta .ref { unicode-bidi: isolate; }
.lv-a { grid-column: 1; margin: 4px 0 0; font-size: 14px; color: var(--text-2); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.lv-acts { grid-column: 2; grid-row: 1 / span 2; display: flex; gap: 4px; }
.lv-acts button { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 10px; border: 1px solid var(--line-strong); background: var(--surface); border-radius: var(--r-ctrl); font-size: 14px; cursor: pointer; color: var(--text-2); transition: background-color .15s var(--ease), color .15s var(--ease); white-space: nowrap; }
.lv-acts button:hover { background: var(--surface-2); color: var(--text); }
.lv-acts button.main { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.lv-acts button.main:hover { background: var(--accent-ink); }
.lv-acts button[aria-pressed="true"] { color: var(--accent-ink); border-color: var(--accent); }
.lv-acts .ic { width: 16px; height: 16px; }
.lv-player { grid-column: 1 / -1; }
.lv-player:empty { display: none; }
.lv-player iframe { margin: 8px 0 0; }
.lv-empty { color: var(--text-2); padding: 16px 0; }
.lv-empty p { margin: 0 0 12px; }
.lv-ex { display: flex; flex-wrap: wrap; gap: 8px; }
.lv-side { position: sticky; top: 96px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-card); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.lv-side h2 { margin: 0; font-size: 15px; font-weight: 500; display: flex; justify-content: space-between; align-items: baseline; }
.lv-side h2 span { font-size: 13px; color: var(--muted); font-weight: 400; }
.lv-side ol { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; max-height: 50dvh; overflow: auto; counter-reset: n; }
.lv-side li { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto auto; gap: 4px; align-items: center; font-size: 14px; counter-increment: n; }
.lv-side li::before { content: counter(n, arabic-indic); color: var(--muted); font-size: 13px; }
.lv-side li a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lv-side li button { width: 32px; height: 32px; border: 0; background: none; color: var(--muted); border-radius: var(--r-ctrl); cursor: pointer; display: grid; place-items: center; }
.lv-side li button:hover { background: var(--surface-2); color: var(--text); }
.lv-side .lv-none { font-size: 14px; color: var(--muted); margin: 0; }
.lv-side .acts { display: flex; gap: 8px; flex-wrap: wrap; }
.lv-side .acts .btn { flex: 1; justify-content: center; height: 36px; font-size: 14px; padding: 0 8px; gap: 6px; white-space: nowrap; }
@container (max-width: 720px) {
  .lv-row { grid-template-columns: 1fr; }
  .lv-acts { grid-column: 1; grid-row: auto; margin-top: 8px; flex-wrap: wrap; }
}
@media (hover: none) { .lv-keys, .lv-search kbd { display: none; } }
@media (max-width: 860px) {
  .lv-grid { grid-template-columns: 1fr; }
  .lv-side { position: static; }
  .lv-row { grid-template-columns: 1fr; padding: 12px; }
  .lv-acts { grid-column: 1; grid-row: auto; margin-top: 8px; }
  .lv-acts button { flex: 1; flex-direction: column; justify-content: center; gap: 2px; height: 52px; padding: 0 4px; font-size: 12px; min-width: 0; }
  .lv-acts .ic { width: 18px; height: 18px; }
  .lv-head h1 { font-size: 22px; }
}`;
let styled = false;
const style = () => { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); };

let RES = [], sel = 0, Q = "", playing = null;
const $ = id => document.getElementById(id);

function render(parts, params) {
  if (!K() || !SH.DB) return setTimeout(() => render(parts, params), 30);   // share.js not run yet
  style(); K().icons();
  Q = params.get("q") || "";
  document.title = `غرفة البث · ${SH.T("appName")}`;
  SH.view.innerHTML = `<section class="lv enter">
    <div class="lv-head"><h1>غرفة البث</h1>
      <p>اكتب كلمة من الشبهة أو مرجعاً مثل «يوحنا 17»، ثم انسخ رابط موضع الرد أو جواباً قصيراً للدردشة</p></div>
    <label class="searchbar lv-search">${SH.icon("search")}
      <input id="lvq" type="search" placeholder="ابحث في كل الأقسام" value="${SH.esc(Q)}" autocomplete="off" enterkeyhint="search" aria-controls="lvres" aria-label="بحث في كل الأقسام">
      <kbd title="اختصار البحث">/</kbd></label>
    <div class="lv-keys" aria-hidden="true">
      <span><kbd>↓</kbd><kbd>↑</kbd> تنقّل</span><span><kbd>Enter</kbd> نسخ الرابط</span><span><kbd>C</kbd> نسخ الجواب</span>
      <span><kbd>R</kbd> نسخ المرجع</span><span><kbd>A</kbd> أضف للقائمة</span><span><kbd>W</kbd> شاهد</span><span><kbd>Esc</kbd> رجوع للبحث</span></div>
    <div class="lv-grid">
      <div><p class="lv-count" id="lvcount" aria-live="polite"></p>
        <ol class="lv-res" id="lvres" role="listbox" tabindex="0" aria-label="النتائج"></ol></div>
      <aside class="lv-side" id="lvside" aria-label="قائمة هذا البث"></aside>
    </div></section>`;
  const inp = $("lvq");
  let tm;
  inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => {
    Q = inp.value; history.replaceState(null, "", "#/live" + (Q ? "?q=" + encodeURIComponent(Q) : "")); run();
  }, 120); });
  $("lvres").addEventListener("click", onClick);
  run(); side();
  inp.focus({ preventScroll: true });
  if (Q) inp.select();
}

function run() {
  RES = Q.trim() ? search(Q).slice(0, LIMIT) : [];
  sel = 0; playing = null;
  const res = $("lvres"); if (!res) return;
  $("lvcount").textContent = !Q.trim() ? "" : RES.length ? (RES.length === LIMIT ? `أول ${SH.num(LIMIT)} نتيجة` : `${SH.num(RES.length)} نتيجة`) : "";
  if (!Q.trim()) {
    res.innerHTML = `<li class="lv-empty"><p>جرّب مثلاً</p><div class="lv-ex">${EXAMPLES.map(e => `<button class="chip" type="button" data-ex="${SH.esc(e)}">${SH.esc(e)}</button>`).join("")}</div></li>`;
    res.removeAttribute("aria-activedescendant"); return;
  }
  if (!RES.length) { res.innerHTML = `<li class="lv-empty">${SH.T("noResults")}</li>`; res.removeAttribute("aria-activedescendant"); return; }
  res.innerHTML = RES.map(row).join("");
  mark();
}

function row(it, i) {
  const k = K(), c = k.src(it), refs = orderedRefs(it), cat = SH.CAT[it.c]?.name || "";
  const hl = SH.search?.highlight ? t => SH.search.highlight(t, Q) : SH.esc;
  return `<li class="lv-row" id="lv-${i}" role="option" aria-selected="false" data-i="${i}">
    <div><a class="lv-q" href="#/s/${it.id}">${hl(it.q)}</a>
      <div class="lv-meta"><span class="tag">${MODE[SH.modeOf(it)]}</span>${cat ? `<span>${SH.esc(cat)}</span>` : ""}
        ${refs.length ? `<span class="ref">${SH.esc(refs.slice(0, 2).join("، "))}</span>` : ""}
        ${c && c.t ? `<span>${SH.fmtTime(c.t)}</span>` : ""}${it.partial ? `<span>الرد في المقطع أكمل</span>` : ""}</div></div>
    <p class="lv-a">${SH.esc(k.shortA(it, 200))}</p>
    <div class="lv-acts">
      ${c ? `<button class="main" type="button" data-a="link" title="Enter">${SH.icon("link")}الرابط</button>` : ""}
      <button type="button" data-a="answer" title="C">${SH.icon("chat")}الجواب</button>
      ${refs.length ? `<button type="button" data-a="refs" title="R">${SH.icon("quote")}المرجع</button>` : ""}
      <button type="button" data-a="add" title="A" aria-pressed="${inList(it.id)}">${SH.icon(inList(it.id) ? "check" : "plus")}<span>${inList(it.id) ? "في القائمة" : "أضف"}</span></button>
      ${c ? `<button type="button" data-a="watch" title="W">${SH.icon("play", "fill")}شاهد</button>` : ""}
    </div>
    <div class="lv-player"></div></li>`;
}

function mark(scroll) {
  const res = $("lvres"); if (!res) return;
  res.querySelectorAll(".lv-row").forEach(r => r.setAttribute("aria-selected", +r.dataset.i === sel));
  res.setAttribute("aria-activedescendant", `lv-${sel}`);
  if (scroll) $(`lv-${sel}`)?.scrollIntoView({ block: "nearest" });
}

function onClick(e) {
  const ex = e.target.closest("[data-ex]");
  if (ex) { const inp = $("lvq"); inp.value = ex.dataset.ex; inp.dispatchEvent(new Event("input")); inp.focus(); return; }
  const r = e.target.closest(".lv-row"); if (!r) return;
  sel = +r.dataset.i; mark();
  const b = e.target.closest("[data-a]");
  if (b) act(b.dataset.a);
}

function act(a) {
  const it = RES[sel]; if (!it) return;
  const k = K(), c = k.src(it);
  if (a === "link") { if (c) doCopy(k.ytUrl(c), c.t ? `نُسخ رابط الموضع ${SH.fmtTime(c.t)}` : "نُسخ رابط المقطع"); return; }
  if (a === "answer") return doCopy(chatText(it), "نُسخ الجواب");
  if (a === "refs") { const t = refText(it); return t ? doCopy(t, "نُسخ المرجع") : SH.toast("لا مرجع نصياً في هذه الخلاصة"); }
  if (a === "open") { location.hash = `#/s/${it.id}`; return; }
  if (a === "add") {
    const ids = listGet(), on = ids.includes(it.id);
    listSet(on ? ids.filter(x => x !== it.id) : [...ids, it.id]);
    const b = $(`lv-${sel}`)?.querySelector('[data-a="add"]');
    if (b) { b.setAttribute("aria-pressed", !on); b.innerHTML = `${SH.icon(on ? "plus" : "check")}<span>${on ? "أضف" : "في القائمة"}</span>`; }
    SH.toast(on ? "أُزيلت من القائمة" : "أُضيفت إلى القائمة"); side(); return;
  }
  if (a === "watch" && c) {
    const slot = $(`lv-${sel}`)?.querySelector(".lv-player"); if (!slot) return;
    if (playing === sel) { slot.innerHTML = ""; playing = null; return; }
    document.querySelectorAll(".lv-player").forEach(p => p.innerHTML = "");
    slot.innerHTML = `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${c.v}?start=${c.t || 0}&autoplay=1&rel=0" title="المقطع" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    playing = sel;
  }
}

let clearArm = 0;
function side() {
  const el = $("lvside"); if (!el) return;
  const by = SH.BYID(), items = listGet().map(id => by[id]).filter(Boolean);
  el.innerHTML = `<h2>قائمة هذا البث <span>${items.length ? SH.num(items.length) : ""}</span></h2>
    ${items.length ? `<ol>${items.map(it => `<li><a href="#/s/${it.id}" title="${SH.esc(it.q)}">${SH.esc(it.q)}</a>
      <button type="button" data-l="copy" data-id="${it.id}" aria-label="نسخ الرابط" title="نسخ الرابط">${SH.icon("link")}</button>
      <button type="button" data-l="del" data-id="${it.id}" aria-label="إزالة" title="إزالة">${SH.icon("close")}</button></li>`).join("")}</ol>
      <div class="acts"><button class="btn" type="button" data-l="export">${SH.icon("copy")}نسخ</button>
        <button class="btn" type="button" data-l="file">${SH.icon("download")}ملف</button>
        <button class="btn" type="button" data-l="clear">${SH.icon("close")}تفريغ</button></div>`
    : `<p class="lv-none">أضف إليها ما تجيب به أثناء البث، ثم انسخها كاملة في آخره. تبقى ما دامت هذه النافذة مفتوحة</p>`}`;
  el.onclick = e => {
    const b = e.target.closest("[data-l]"); if (!b) return;
    const k = K(), id = b.dataset.id, l = b.dataset.l;
    if (l === "copy") { const it = by[id], c = k.src(it); doCopy(c ? k.ytUrl(c) : k.pageUrl(it), "نُسخ الرابط"); }
    else if (l === "del") { listSet(listGet().filter(x => x !== id)); side(); syncRows(); }
    else if (l === "export") doCopy(exportText(), "نُسخت القائمة");
    else if (l === "file") {
      const url = URL.createObjectURL(new Blob([exportText()], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = `live-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (l === "clear") {
      if (Date.now() - clearArm > 3000) { clearArm = Date.now(); b.lastChild.textContent = "تأكيد"; return; }
      clearArm = 0; listSet([]); side(); syncRows(); SH.toast("فُرّغت القائمة");
    }
  };
}
const syncRows = () => RES.forEach((it, i) => { const b = $(`lv-${i}`)?.querySelector('[data-a="add"]'); if (!b) return;
  const on = inList(it.id); b.setAttribute("aria-pressed", on); b.innerHTML = `${SH.icon(on ? "check" : "plus")}<span>${on ? "في القائمة" : "أضف"}</span>`; });

/* ---------- keyboard ---------- */
const KEYS = { KeyC: "answer", KeyR: "refs", KeyA: "add", KeyW: "watch", KeyO: "open", KeyL: "link" };   // e.code: works on an Arabic layout too
document.addEventListener("keydown", e => {
  if (!document.querySelector(".lv") || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (document.querySelector("dialog[open]")) return;
  const t = e.target, inp = $("lvq"), inSearch = t === inp;
  const typing = !inSearch && t.matches?.("input, textarea, select, [contenteditable]");
  if (typing) return;
  const onControl = !inSearch && t.closest?.("button, a");
  if (e.key === "/" && !inSearch) { e.preventDefault(); inp.focus(); inp.select(); return; }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    if (!RES.length) return;
    e.preventDefault();
    if (inSearch) { if (e.key === "ArrowDown") $("lvres").focus({ preventScroll: true }); mark(true); return; }
    sel = Math.max(0, Math.min(RES.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1)));
    if (document.activeElement !== $("lvres")) $("lvres").focus({ preventScroll: true });
    mark(true); return;
  }
  if (e.key === "Enter") { if (onControl) return; if (RES.length) { e.preventDefault(); act("link"); } return; }
  if (e.key === "Escape") { if (inSearch) { if (inp.value) { inp.value = ""; inp.dispatchEvent(new Event("input")); } } else { e.preventDefault(); inp.focus(); inp.select(); } return; }
  if (inSearch || e.shiftKey) return;
  const a = KEYS[e.code];
  if (a && RES.length) { e.preventDefault(); act(a); }
});

SH.routes.live = { tab: "tools", render };
})();
