/* feature: live — «غرفة البث» (#/live). Owned by session C3.
   A one-hand desk for live-stream moderators: one search box over every section, terse results,
   and per result: copy the timestamped YouTube link (clips[0] = the source of the summary), copy a chat-sized answer,
   copy the text reference, add to this stream's list (sessionStorage), watch the spot inline.
   Keys (by position, e.code, so any keyboard layout works): / search · ↑↓ move · Enter link · C answer · R reference ·
   A list · W watch · O open · Esc back to search. Visible text lives in live_* strings ({name} placeholders).
   Uses SH.shareKit (share.js). */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

const CHAT_MAX = 200;               // YouTube live chat limit, link included
const LIMIT = 30;
const KEY = "live-list";

/* ---------- strings (Arabic defaults; translations override them in i18n/<lang>.json) ---------- */
const L = {
  live_title: "غرفة البث",
  live_toolDesc: "لمشرفي البث المباشر: ابحث بكلمة أو بمرجع، وانسخ رابط موضع الرد أو جواباً قصيراً للدردشة في ثوانٍ",
  live_intro: "اكتب كلمة من الشبهة أو مرجعاً مثل «يوحنا 17»، ثم انسخ رابط موضع الرد أو جواباً قصيراً للدردشة",
  live_placeholder: "ابحث في كل الأقسام", live_searchKey: "اختصار البحث", live_results: "النتائج",
  live_k_move: "تنقّل", live_k_link: "نسخ الرابط", live_k_answer: "نسخ الجواب", live_k_refs: "نسخ المرجع",
  live_k_add: "أضف للقائمة", live_k_watch: "شاهد", live_k_back: "رجوع للبحث",
  live_first: "أول {n}",
  live_try: "جرّب مثلاً",
  // search queries over the Arabic data: keep them Arabic in every translation
  live_examples: ["يوحنا 17", "أبي أعظم مني", "زواج عائشة", "تحريف الإنجيل", "الناسخ والمنسوخ"],
  live_mode_caller: "شبهة", live_mode_muslim: "سؤال مسلم", live_mode_sheikh: "إشكال على الكتاب",
  live_b_link: "الرابط", live_b_answer: "الجواب", live_b_refs: "المرجع", live_b_add: "أضف", live_b_inList: "في القائمة", live_b_watch: "شاهد",
  live_player: "المقطع",
  live_t_link: "نُسخ رابط الموضع {time}", live_t_linkVideo: "نُسخ رابط المقطع", live_t_url: "نُسخ الرابط",
  live_t_answer: "نُسخ الجواب", live_t_refs: "نُسخ المرجع", live_t_noRefs: "لا مرجع نصياً في هذه الخلاصة",
  live_t_added: "أُضيفت إلى القائمة", live_t_removed: "أُزيلت من القائمة", live_t_listCopied: "نُسخت القائمة", live_t_cleared: "فُرّغت القائمة",
  live_chatPartial: "{text} ({partial})",
  live_via: "المرجع ذُكر في حوار آخر عن المسألة",
  live_list: "قائمة هذا البث", live_listEmpty: "أضف إليها ما تجيب به أثناء البث، ثم انسخها كاملة في آخره. تبقى ما دامت هذه النافذة مفتوحة",
  live_l_copy: "نسخ الرابط", live_l_del: "إزالة", live_l_export: "نسخ", live_l_file: "ملف", live_l_clear: "تفريغ", live_l_confirm: "تأكيد",
  live_exportTitle: "قائمة البث · {date}", live_exportItem: "{n}. {q}",
  live_refSep: "، ",
};
const S = SH.strings({});                       // the live strings table (returned by Object.assign)
for (const k in L) if (!(k in S)) S[k] = L[k];  // never overwrite a translation boot may have loaded first
const tt = (k, v) => {
  let s = SH.T ? SH.T(k) : S[k]; if (s === k || s == null) s = L[k] ?? k;
  return v ? String(s).replace(/\{(\w+)\}/g, (m, n) => (v[n] ?? m)) : s;
};
const et = (k, v) => SH.esc(tt(k, v));
SH.tools.push({ href: "#/live", get title() { return tt("live_title"); }, get desc() { return tt("live_toolDesc"); } });

const K = () => SH.shareKit;
const ascii = s => String(s || "").replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const N = s => ascii(SH.norm(s)).replace(/\s*:\s*/g, ":").replace(/\s+/g, " ").trim();
const locale = () => { const l = K()?.lang() || "ar"; return l === "ar" ? "ar-EG" : l; };
const cnt = (n, w) => { try { return SH.count ? SH.count(n, w) : SH.num(n); } catch { return SH.num(n); } };

/* ---------- index & search ---------- */
let IDX = null, FROM = null;   // FROM: the search index it was made of (a new one when more translations arrive)
function index() {
  if (IDX && FROM === SH.IDX) return IDX;
  FROM = SH.IDX;
  let recs = null;
  if (SH.IDX) recs = new Map(SH.IDX.map(r => [r.it.id, r]));
  else if (SH.search?.build) { try { recs = new Map(SH.search.build(SH.DB.items).map(r => [r.it.id, r])); } catch (e) { console.error(e); } }
  IDX = SH.DB.items.map(it => {
    // source refs (cited in clips[0]) and refs cited in other dialogues of the entry are kept apart
    const own = K().refLabels(it), other = K().otherLabels(it), ar = it._ar || {};
    return { it, rec: recs?.get(it.id) || null, q: N(it.q + " " + (ar.q || "")), refs: own.map(N), orefs: other.map(N),
      refTxt: N([...own, ...other, ...(it.bk || [])].join(" ")),
      body: N([it.a, ...(it.p || []), ...(it.tags || []), ar.a || "", ...(ar.p || [])].join(" ")) };
  });
  return IDX;
}
// "يوحنا 17" / "يوحنا 17:21" → exact reference hits rank first
const refQuery = q => { const m = N(q).match(/^(\D+?)\s?(\d+)(?::(\d+))?$/); return m ? N(q) : null; };
const refIn = (ls, rq) => rq && ls.some(l => l === rq || l.startsWith(rq + ":") || l.startsWith(rq + "-"));
let VIA = new Set();      // ids whose reference match comes only from another dialogue (their link is not where it is cited)
function search(q) {
  const terms = N(q).split(" ").filter(Boolean);
  if (!terms.length) return [];
  const rq = refQuery(q), ext = SH.search?.match, out = [];
  VIA = new Set();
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
    if (refIn(r.refs, rq)) s += 20;
    else if (refIn(r.orefs, rq)) { s += 6; VIA.add(r.it.id); }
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
  const room = CHAT_MAX - link.length - 1;
  if (!it.partial) return `${k.trim(k.shortA(it, 400), room)} ${link}`;
  const frame = tt("live_chatPartial", { text: "", partial: tt("share_partial") }).length;
  return `${tt("live_chatPartial", { text: k.trim(k.shortA(it, 400), room - frame), partial: tt("share_partial") })} ${link}`;
};
// references that match the query come first; chat needs a handful, not ten
const orderedRefs = it => {
  const terms = N(Q).split(" ").filter(Boolean), rq = refQuery(Q);
  const ls = K().refLabels(it), hit = l => { const n = N(l); return rq ? n === rq || n.startsWith(rq + ":") : terms.some(t => n.includes(t)); };
  return [...ls.filter(hit), ...ls.filter(l => !hit(l))];
};
const refText = it => orderedRefs(it).slice(0, 5).join(tt("live_refSep"));
function exportText() {
  const k = K(), by = SH.BYID(), items = listGet().map(id => by[id]).filter(Boolean);
  const date = new Date().toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" });
  return [tt("live_exportTitle", { date }), "",
    ...items.map((it, i) => `${tt("live_exportItem", { n: SH.num(i + 1), q: k.flat(k.txt(it).q) })}\n${k.src(it) ? k.ytUrl(k.src(it)) : k.pageUrl(it)}\n`),
    tt("share_foot"), location.origin + location.pathname.replace(/index\.html$/, "")].join("\n");
}
async function doCopy(text, msg) { SH.toast(await K().copy(text) ? msg : tt("share_copyFailed")); }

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
.lv-meta .via { color: var(--text-2); }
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
.lv-side li::before { content: counter(n); color: var(--muted); font-size: 13px; }
:lang(ar) .lv-side li::before, :lang(ur) .lv-side li::before { content: counter(n, arabic-indic); }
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
  .lv-acts { grid-column: 1; grid-row: auto; margin-top: 8px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .lv-acts button { flex-direction: column; justify-content: center; gap: 2px; height: 56px; padding: 0 4px; font-size: 16px; min-width: 0; }
  .lv-meta, .lv-meta span, .lv-count, .lv-side h2, .lv-side li::before { font-size: 16px; }
  .lv-acts .ic { width: 18px; height: 18px; }
  .lv-head h1 { font-size: 22px; }
  .lv-head p, .lv-side .lv-none { font-size: 16px; }
  .lv-a { font-size: 16px; -webkit-line-clamp: 2; }
  .lv-q { padding-block: 10px; margin-block: -10px; }
  .lv-side .acts .btn { height: 44px; }
  .lv-side li { grid-template-columns: 20px minmax(0, 1fr) 44px 44px; font-size: 16px; }
  .lv-side li a { line-height: 44px; }
  .lv-side li button { width: 44px; height: 44px; }
  .lv-search { height: 56px; position: sticky; top: max(8px, env(safe-area-inset-top)); z-index: 4; box-shadow: 0 0 0 8px var(--bg); }
}`;
let styled = false;
const style = () => { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); };

let RES = [], sel = 0, Q = "", playing = null;
const $ = id => document.getElementById(id);
const kbd = (keys, k) => `<span>${keys.map(x => `<kbd>${x}</kbd>`).join("")} ${et(k)}</span>`;

function render(parts, params) {
  if (!K() || !SH.DB) return setTimeout(() => render(parts, params), 30);   // share.js not run yet
  style(); K().icons();
  Q = params.get("q") || "";
  document.title = `${tt("live_title")} · ${SH.T("appName")}`;
  SH.view.innerHTML = `<section class="lv enter">
    <div class="lv-head"><h1>${et("live_title")}</h1><p>${et("live_intro")}</p></div>
    <label class="searchbar lv-search">${SH.icon("search")}
      <input id="lvq" type="search" placeholder="${et("live_placeholder")}" value="${SH.esc(Q)}" autocomplete="off" enterkeyhint="search" aria-controls="lvres" aria-label="${et("live_placeholder")}">
      <kbd title="${et("live_searchKey")}">/</kbd></label>
    <div class="lv-keys" aria-hidden="true">
      ${kbd(["↓", "↑"], "live_k_move")}${kbd(["Enter"], "live_k_link")}${kbd(["C"], "live_k_answer")}${kbd(["R"], "live_k_refs")}
      ${kbd(["A"], "live_k_add")}${kbd(["W"], "live_k_watch")}${kbd(["Esc"], "live_k_back")}</div>
    <div class="lv-grid">
      <div><p class="lv-count" id="lvcount" aria-live="polite"></p>
        <ol class="lv-res" id="lvres" role="listbox" tabindex="0" aria-label="${et("live_results")}"></ol></div>
      <aside class="lv-side" id="lvside" aria-label="${et("live_list")}"></aside>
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
  $("lvcount").textContent = !Q.trim() || !RES.length ? "" : RES.length === LIMIT ? tt("live_first", { n: cnt(LIMIT, "result") }) : cnt(RES.length, "result");
  if (!Q.trim()) {
    const ex = tt("live_examples");
    res.innerHTML = `<li class="lv-empty"><p>${et("live_try")}</p><div class="lv-ex">${(Array.isArray(ex) ? ex : L.live_examples).map(e =>
      `<button class="chip" type="button" data-ex="${SH.esc(e)}" dir="auto">${SH.esc(e)}</button>`).join("")}</div></li>`;
    res.removeAttribute("aria-activedescendant"); return;
  }
  if (!RES.length) { res.innerHTML = `<li class="lv-empty">${SH.esc(SH.T("noResults"))}</li>`; res.removeAttribute("aria-activedescendant"); return; }
  res.innerHTML = RES.map(row).join("");
  mark();
}

const addBtn = on => `${SH.icon(on ? "check" : "plus")}<span>${et(on ? "live_b_inList" : "live_b_add")}</span>`;
function row(it, i) {
  const k = K(), c = k.src(it), x = k.txt(it), refs = orderedRefs(it), cat = SH.CAT[it.c]?.name || "";
  const hl = SH.search?.highlight && x === it ? t => SH.search.highlight(t, Q) : SH.esc;
  return `<li class="lv-row" id="lv-${i}" role="option" aria-selected="false" data-i="${i}">
    <div><a class="lv-q" href="#/s/${it.id}" dir="auto">${hl(x.q)}</a>
      <div class="lv-meta"><span class="tag">${et(`live_mode_${SH.modeOf(it)}`)}</span>${cat ? `<span>${SH.esc(cat)}</span>` : ""}
        ${refs.length ? `<span class="ref" dir="auto">${SH.esc(refs.slice(0, 2).join(tt("live_refSep")))}</span>` : ""}
        ${c && c.t ? `<span>${SH.fmtTime(c.t)}</span>` : ""}${it.partial ? `<span>${et("share_partial")}</span>` : ""}${VIA.has(it.id) ? `<span class="via">${et("live_via")}</span>` : ""}</div></div>
    <p class="lv-a" dir="auto">${SH.esc(k.shortA(it, 200))}</p>
    <div class="lv-acts">
      ${c ? `<button class="main" type="button" data-a="link" title="Enter">${SH.icon("link")}${et("live_b_link")}</button>` : ""}
      <button type="button" data-a="answer" title="C">${SH.icon("chat")}${et("live_b_answer")}</button>
      ${refs.length ? `<button type="button" data-a="refs" title="R">${SH.icon("quote")}${et("live_b_refs")}</button>` : ""}
      <button type="button" data-a="add" title="A" aria-pressed="${inList(it.id)}">${addBtn(inList(it.id))}</button>
      ${c ? `<button type="button" data-a="watch" title="W">${SH.icon("play", "fill")}${et("live_b_watch")}</button>` : ""}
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
  if (a === "link") { if (c) doCopy(k.ytUrl(c), c.t ? tt("live_t_link", { time: SH.fmtTime(c.t) }) : tt("live_t_linkVideo")); return; }
  if (a === "answer") return doCopy(chatText(it), tt("live_t_answer"));
  if (a === "refs") { const t = refText(it); return t ? doCopy(t, tt("live_t_refs")) : SH.toast(tt("live_t_noRefs")); }
  if (a === "open") { location.hash = `#/s/${it.id}`; return; }
  if (a === "add") {
    const ids = listGet(), on = ids.includes(it.id);
    listSet(on ? ids.filter(x => x !== it.id) : [...ids, it.id]);
    const b = $(`lv-${sel}`)?.querySelector('[data-a="add"]');
    if (b) { b.setAttribute("aria-pressed", !on); b.innerHTML = addBtn(!on); }
    SH.toast(tt(on ? "live_t_removed" : "live_t_added")); side(); return;
  }
  if (a === "watch" && c) {
    const slot = $(`lv-${sel}`)?.querySelector(".lv-player"); if (!slot) return;
    if (playing === sel) { slot.innerHTML = ""; playing = null; return; }
    document.querySelectorAll(".lv-player").forEach(p => p.innerHTML = "");
    slot.innerHTML = `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${c.v}?start=${c.t || 0}&autoplay=1&rel=0" title="${et("live_player")}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    playing = sel;
  }
}

let clearArm = 0;
function side() {
  const el = $("lvside"); if (!el) return;
  const k = K(), by = SH.BYID(), items = listGet().map(id => by[id]).filter(Boolean);
  el.innerHTML = `<h2>${et("live_list")} <span>${items.length ? SH.num(items.length) : ""}</span></h2>
    ${items.length ? `<ol>${items.map(it => { const q = k.flat(k.txt(it).q); return `<li><a href="#/s/${it.id}" title="${SH.esc(q)}" dir="auto">${SH.esc(q)}</a>
      <button type="button" data-l="copy" data-id="${it.id}" aria-label="${et("live_l_copy")}" title="${et("live_l_copy")}">${SH.icon("link")}</button>
      <button type="button" data-l="del" data-id="${it.id}" aria-label="${et("live_l_del")}" title="${et("live_l_del")}">${SH.icon("close")}</button></li>`; }).join("")}</ol>
      <div class="acts"><button class="btn" type="button" data-l="export">${SH.icon("copy")}<span>${et("live_l_export")}</span></button>
        <button class="btn" type="button" data-l="file">${SH.icon("download")}<span>${et("live_l_file")}</span></button>
        <button class="btn" type="button" data-l="clear">${SH.icon("close")}<span>${et("live_l_clear")}</span></button></div>`
    : `<p class="lv-none">${et("live_listEmpty")}</p>`}`;
  el.onclick = e => {
    const b = e.target.closest("[data-l]"); if (!b) return;
    const id = b.dataset.id, l = b.dataset.l;
    if (l === "copy") { const it = by[id], c = k.src(it); doCopy(c ? k.ytUrl(c) : k.pageUrl(it), tt("live_t_url")); }
    else if (l === "del") { listSet(listGet().filter(x => x !== id)); side(); syncRows(); }
    else if (l === "export") doCopy(exportText(), tt("live_t_listCopied"));
    else if (l === "file") {
      const url = URL.createObjectURL(new Blob([exportText()], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = `live-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (l === "clear") {
      if (Date.now() - clearArm > 3000) { clearArm = Date.now(); b.querySelector("span").textContent = tt("live_l_confirm"); return; }
      clearArm = 0; listSet([]); side(); syncRows(); SH.toast(tt("live_t_cleared"));
    }
  };
}
const syncRows = () => RES.forEach((it, i) => { const b = $(`lv-${i}`)?.querySelector('[data-a="add"]'); if (!b) return;
  const on = inList(it.id); b.setAttribute("aria-pressed", on); b.innerHTML = addBtn(on); });

/* ---------- keyboard ---------- */
const KEYS = { KeyC: "answer", KeyR: "refs", KeyA: "add", KeyW: "watch", KeyO: "open", KeyL: "link" };   // e.code: physical position
document.addEventListener("keydown", e => {
  if (!document.querySelector(".lv") || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (document.querySelector("dialog[open]")) return;
  const t = e.target, inp = $("lvq"), inSearch = t === inp;
  if (!inSearch && t.matches?.("input, textarea, select, [contenteditable]")) return;
  const onControl = !inSearch && t.closest?.("button, a");
  if ((e.key === "/" || e.code === "Slash") && !inSearch) { e.preventDefault(); inp.focus(); inp.select(); return; }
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
