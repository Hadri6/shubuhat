/* features/compare.js: قارن بنفسك (#/compare)
   #/compare                     the first kind          #/compare/<kind>[/<topic>]   Quran and Bible on one topic, facing pages
   #/compare/<door>[/<topic>]    Islam and Judaism, Islam and atheism, Sunnis and Shia: both positions, then the sheikh's answer
   #/compare/pairs[/<id>]        Bible texts on one event #/compare/table              religions side by side
   #/compare/quiz                guess the source
   Data: data/compare.json (scripts/build_feature_compare.py), loaded on the first visit. Verse text is never typed here. */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;
const defaults = o => { const cur = SH._S || SH.strings({}); if (cur && typeof cur === "object") { for (const k in o) if (!(k in cur)) cur[k] = o[k]; } else SH.strings(o); };
defaults({
  cmp_title: "قارن بنفسك",
  cmp_intro: "الموضوع الواحد عند الطرفين جنباً إلى جنب، بنصوصه ومصادره. وتحت كل آية أو عدد رابط يفتح سياقه",
  cmp_tool_desc: "الإسلام مع المسيحية واليهودية والإلحاد، والسنة مع الشيعة، موضوعاً موضوعاً، ومعها جدول الأديان واختبار قصير",
  cmp_doors: "طرفا المقارنة",
  cmp_chr: "الإسلام والمسيحية",
  cmp_kinds: "أنواع المقارنة",
  cmp_topics: "المواضيع",
  cmp_pairs: "نصّان في أمر واحد",
  cmp_table: "جدول الأديان",
  cmp_quiz: "خمّن المصدر",
  cmp_quran: "القرآن الكريم",
  cmp_bible: "الكتاب المقدس",
  cmp_svd: "ترجمة فاندايك",
  cmp_read: "اقرأ السياق",
  cmp_smaller: "تصغير النص",
  cmp_larger: "تكبير النص",
  cmp_letter: "أ",
  cmp_copy: "نسخ المقارنة",
  cmp_copied: "نُسخت المقارنة",
  cmp_share: "مشاركة",
  cmp_prev: "السابق",
  cmp_next: "التالي",
  cmp_doubts: "شبهات في هذا الموضوع",
  cmp_src: "المصدر",
  cmp_asked: "كما طُرح على الشيخ زين",
  cmp_raised: "كما أورده الشيخ زين",
  cmp_full: "الجواب كاملاً مع المقطع",
  cmp_pairs_note: "نصوص من الكتاب المقدس في واقعة واحدة. لمفسّري النصارى أجوبة عن بعضها، فاقرأ السياق قبل الحكم",
  cmp_cols: "اضغط اسم الدين لإخفاء عموده أو إظهاره. يبقى عمودان على الأقل",
  cmp_subject: "الموضوع",
  cmp_col_1: "الدين الأول",
  cmp_col_2: "الدين الثاني",
  cmp_quiz_ask: "من أين هذا النص؟",
  cmp_quiz_q: "من القرآن",
  cmp_quiz_b: "من الكتاب المقدس",
  cmp_quiz_at: "{0} من {1}",
  cmp_quiz_right: "إجابة صحيحة. النص من {0}",
  cmp_quiz_wrong: "إجابة خاطئة. النص من {0}",
  cmp_quiz_next: "النص التالي",
  cmp_quiz_end: "اعرض النتيجة",
  cmp_quiz_score: "الإجابات الصحيحة: {0} من {1}",
  cmp_quiz_missed: "النصوص التي أخطأت فيها",
  cmp_again: "أعد المحاولة",
  cmp_loading: "جارٍ التحميل",
  cmp_fail: "تعذّر تحميل النصوص. تأكد من الاتصال ثم أعد المحاولة",
});
const T = (k, ...a) => SH.T(k, ...a), esc = s => SH.esc(s), num = n => SH.num(n);
const AR = ` lang="ar" dir="rtl"`;
// titles and table cells: from the language file (keys cmpk: cmpt: cmpp: cmpc: cmpr:), else Arabic with its own direction
const tt = (key, ar) => { const v = SH.lang === "ar" ? key : T(key); return v && v !== key ? v : ar; };
const own = (key, ar) => tt(key, ar) === ar && SH.lang !== "ar" ? AR : "";
const tkey = (kind, t) => (kind === "pairs" ? "cmpp:" : "cmpt:") + t.id;
const title = x => tt(tkey(x[0], x[1]), x[1].title), titleDir = x => own(tkey(x[0], x[1]), x[1].title);

let css = () => {
  css = () => {};
  const st = document.createElement("style");
  st.textContent = `
.cmp h1 { font-size: 24px; font-weight: 600; line-height: 1.4; margin: 0 0 8px; }
.cmp-intro { margin: 0; color: var(--text-2); max-width: 68ch; }
.cmp-kinds { display: flex; gap: 20px; margin-block: 16px 24px; border-block-end: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
.cmp-kinds a { flex: none; display: flex; align-items: center; min-block-size: 44px; color: var(--text-2); font-size: 15px; white-space: nowrap; border-block-end: 2px solid transparent; transition: color .15s var(--ease), border-color .15s var(--ease); }
.cmp-kinds a:hover { color: var(--text); border-color: var(--line-strong); }
.cmp-kinds a[aria-current] { color: var(--text); font-weight: 500; border-color: var(--accent); }
.cmp-kinds a:focus-visible, .cmp-side a:focus-visible { outline-offset: -2px; }
.cmp-doors + .cmp-kinds { margin-block-start: -8px; }
.cmp-doors { margin-block-end: 20px; }
.cmp-doors a { font-size: 16px; }
.cmp-sub { display: flex; gap: 8px; margin-block: 0 24px; overflow-x: auto; scrollbar-width: none; }
.cmp-sub a { flex: none; display: inline-flex; align-items: center; }
.cmp-sub a[aria-current] { background: var(--text); color: var(--bg); border-color: var(--text); }
.cmp-cols { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 32px; align-items: start; }
.cmp-side { position: sticky; inset-block-start: 96px; max-block-size: calc(100dvh - 120px); overflow: auto; scrollbar-width: thin; display: flex; flex-direction: column; gap: 4px; }
.cmp-side a { flex: none; display: flex; align-items: center; min-block-size: 36px; padding: 4px 12px; border-radius: var(--r-ctrl); color: var(--text-2); font-size: 15px; line-height: 1.5; transition: background-color .15s var(--ease), color .15s var(--ease); }
.cmp-side a:hover { background: var(--surface-2); }
.cmp-side a[aria-current] { background: var(--surface-2); color: var(--text); font-weight: 500; box-shadow: inset 0 0 0 1px var(--line); }
.cmp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; margin-block-end: 16px; scroll-margin-block-start: 12px; }
.cmp-head h2 { font-size: 22px; font-weight: 600; line-height: 1.4; margin: 0; outline: none; }
.cmp-acts { display: flex; gap: 8px; }
.cmp-size { display: flex; }
.cmp-size .btn { inline-size: 44px; padding: 0; justify-content: center; line-height: 1; }
.cmp-size .btn:first-child { border-start-end-radius: 0; border-end-end-radius: 0; font-size: 14px; }
.cmp-size .btn:last-child { border-start-start-radius: 0; border-end-start-radius: 0; border-inline-start: 0; font-size: 20px; }
.cmp .btn:disabled { color: var(--muted); cursor: default; background: transparent; }
.cmp-note { margin: 0 0 16px; color: var(--text-2); max-width: 68ch; }

/* the open book: one page each, a hairline between them */
.cmp-book { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); border: 1px solid var(--line-strong); border-radius: var(--r-panel); overflow: hidden; background: var(--surface); }
.cmp-page, .cmp-asked, .cmp h2, .cmp-turn a > * { min-width: 0; overflow-wrap: anywhere; }
.cmp-page { padding: 24px 28px 28px; }
.cmp-page + .cmp-page { border-inline-start: 1px solid var(--line-strong); }
.cmp-page.q { background: var(--quran-paper); }
.cmp-page > h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; font-size: 16px; font-weight: 500; line-height: 1.6; margin: 0 0 16px; }
.cmp-page > h3 small { font-size: 14px; font-weight: 400; color: var(--text-2); }
.cmp-say { margin: 0; font-size: 17px; line-height: 1.9; }
.cmp-say + .cmp-v, .cmp-say + .cmp-cite { margin-block-start: 20px; padding-block-start: 20px; border-block-start: 1px solid var(--line); }
.cmp-cite { margin: 20px 0 0; padding: 0; list-style: none; font-size: 14px; line-height: 1.7; color: var(--text-2); }
.cmp-cite a { color: var(--accent-ink); text-decoration: underline; text-decoration-color: var(--line-strong); text-underline-offset: 4px; }
.cmp-cite a:hover { text-decoration-color: currentColor; }
.cmp-asked { margin-block: 32px 24px; }
.cmp-asked > h2 { font-size: 18px; font-weight: 500; margin: 0 0 12px; }
.cmp-asked h3 { font-size: 18px; font-weight: 600; line-height: 1.6; margin: 0 0 12px; }
.cmp-asked .points { margin: 0 0 16px; }
.cmp-asked .answer { margin: 0 0 16px; }
.cmp-asked .note { margin: 12px 0 0; }
.cmp-v + .cmp-v { margin-block-start: 24px; padding-block-start: 24px; border-block-start: 1px solid var(--line); }
:root .cmp .cmp-t { margin: 0; font-family: var(--read); font-size: calc(20px * var(--cmp-z, 1)); line-height: 1.95; overflow-wrap: break-word; }
:root .cmp .q .cmp-t { font-family: var(--quran); font-size: calc(24px * var(--cmp-z, 1)); line-height: 2.2; }
:root .cmp .cmp-t.tr { font-family: var(--read); font-size: calc(18px * var(--cmp-z, 1)); line-height: 1.7; }
:root .cmp .cmp-t + .cmp-t.tr { margin-block-start: 12px; }
:root:is([lang="ur"], [lang="fa"]) .cmp .cmp-t.tr { line-height: 2; }
.cmp-t .no { font-family: var(--ui-ar); font-size: 16px; color: var(--text-2); margin-inline-end: 4px; }
.cmp-src { display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; margin: 8px 0 0; font-size: 14px; color: var(--text-2); }
.cmp-link { display: inline-flex; align-items: center; min-block-size: 32px; color: var(--accent-ink); text-decoration: underline; text-decoration-color: var(--line-strong); text-underline-offset: 4px; }
.cmp-link:hover { text-decoration-color: currentColor; }
.cmp-turn { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); overflow-wrap: anywhere; gap: 12px; margin-block-start: 12px; }
.cmp-turn a { display: flex; align-items: center; gap: 12px; min-block-size: 56px; padding: 8px 16px; border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface); font-size: 15px; line-height: 1.5; transition: border-color .15s var(--ease); }
.cmp-turn a:hover { border-color: var(--line-strong); }
.cmp-turn a.next { grid-column: 2; justify-content: flex-end; text-align: end; }
.cmp-turn small { display: block; font-size: 13px; color: var(--text-2); }
.cmp-turn .ic { color: var(--text-2); }
[dir="ltr"] .cmp-turn .prev .ic { transform: scaleX(-1); }
.cmp-doubts { margin-block-start: 32px; }
.cmp-doubts h2 { font-size: 18px; font-weight: 500; margin: 0 0 12px; }

/* religions */
.cmp-pick { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.cmp-pick .chip:disabled { cursor: default; }
.cmp table { inline-size: 100%; border-collapse: collapse; table-layout: fixed; }
.cmp th, .cmp td { text-align: start; vertical-align: top; line-height: 1.7; overflow-wrap: break-word; }
.cmp-wide th, .cmp-wide td { padding-block: 16px; padding-inline: 0 24px; border-block-end: 1px solid var(--line); }
.cmp-wide thead th { font-weight: 600; font-size: 16px; padding-block: 8px; border-block-end-color: var(--line-strong); }
.cmp-wide thead th:first-child { inline-size: 144px; }
.cmp-wide thead th:first-child, .cmp-wide tbody th { font-weight: 500; font-size: 15px; color: var(--text-2); }
.cmp-narrow { display: none; }

/* quiz */
.cmp-quiz { max-inline-size: 720px; margin-inline: auto; }
.cmp-quiz header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 16px; margin-block-end: 12px; }
.cmp-quiz h2 { font-size: 20px; font-weight: 600; line-height: 1.4; margin: 0; outline: none; }
.cmp-quiz header span { color: var(--text-2); white-space: nowrap; }
.cmp-one, .cmp-quiz .cmp-page { border: 1px solid var(--line-strong); border-radius: var(--r-panel); background: var(--surface); }
.cmp-quiz .cmp-page.q { background: var(--quran-paper); }
.cmp-ans { display: flex; flex-wrap: wrap; gap: 12px; margin-block-start: 16px; }
.cmp-ans .btn { flex: 1 1 40%; block-size: auto; min-block-size: 56px; justify-content: center; text-align: center; font-weight: 500; }
.cmp-res { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; margin-block-start: 16px; }
.cmp-res p { margin: 0; font-weight: 500; }
.cmp-score { font-size: 20px; font-weight: 600; margin: 0 0 16px; outline: none; }
.cmp-missed { list-style: none; margin: 0 0 24px; padding: 0; }
.cmp-missed li { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0 16px; min-block-size: 48px; border-block-end: 1px solid var(--line); }

@media (max-width: 860px) {
  .cmp-kinds { margin-block: 12px 12px; margin-inline: -16px; padding-inline: 16px; scroll-padding-inline: 16px; }
  .cmp-kinds a { font-size: 16px; min-inline-size: 44px; justify-content: center; }
  .cmp-doors { margin-block-end: 16px; }
  .cmp-sub { margin-block-end: 12px; margin-inline: -16px; padding-inline: 16px; }
  .cmp-sub a { min-block-size: 44px; font-size: 16px; }
  .cmp-cite { font-size: 16px; }
  .cmp-cite a { display: inline-block; padding-block: 8px; }
  .cmp-cols { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .cmp-side { position: static; flex-direction: row; gap: 8px; margin-inline: -16px; padding: 4px 16px; overflow-x: auto; scrollbar-width: none; }
  .cmp-side a { min-block-size: 44px; padding: 0 16px; font-size: 16px; white-space: nowrap; border: 1px solid var(--line-strong); background: var(--surface); }
  .cmp-side a[aria-current] { background: var(--text); color: var(--bg); border-color: var(--text); box-shadow: none; font-weight: 400; }
  .cmp-head h2 { font-size: 20px; flex-basis: 100%; }
  .cmp-acts { inline-size: 100%; }
  .cmp-acts > .btn { flex: 1 1 auto; justify-content: center; padding-inline: 8px; }
  .cmp-book { grid-auto-flow: row; grid-auto-columns: auto; grid-template-columns: minmax(0, 1fr); }
  .cmp-page { padding: 20px; }
  .cmp-page + .cmp-page { border-inline-start: 0; border-block-start: 1px solid var(--line-strong); }
  .cmp-src, .cmp-page > h3 small, .cmp-turn a, .cmp-turn small { font-size: 16px; }
  .cmp-link { min-block-size: 44px; }
  .cmp-turn a { padding: 8px 12px; gap: 8px; }
  .cmp-wide, .cmp-pick, .cmp-tnote { display: none; }
  .cmp-narrow { display: table; }
  .cmp-narrow thead th { position: sticky; inset-block-start: 0; z-index: 2; background: var(--bg); padding-block: 8px; font-weight: 400; }
  .cmp-narrow thead th:first-child, .cmp-narrow td:first-child { padding-inline-end: 8px; }
  .cmp-narrow thead th:last-child, .cmp-narrow td:last-child { padding-inline-start: 8px; }
  .cmp-narrow tbody th { font-weight: 500; font-size: 16px; color: var(--text-2); padding-block: 16px 4px; }
  .cmp-narrow td { padding-block: 0 16px; border-block-end: 1px solid var(--line); }
  .cmp-res .btn { inline-size: 100%; justify-content: center; }
}`;
  document.head.append(st);
};

/* ---------- data ---------- */
let DATA = null, LOADING = null;
const load = () => DATA ? Promise.resolve(DATA) : (LOADING ||= fetch("data/compare.json")
  .then(r => { if (!r.ok) throw new Error("compare.json " + r.status); return r.json(); })
  .then(async d => { if (SH.lang !== "ar" && SH.search && SH.search.verses) await SH.search.verses(); return DATA = d; }).finally(() => { LOADING = null; }));

// "النساء ١٥٧–١٥٨": the name in the interface language when the search module knows it, else the label of the data file
function label(r) {
  const s = SH.search, z = r.v[r.v.length - 1][0];
  return s && s.keyLabel ? s.keyLabel(r.key) + (r.v.length > 1 ? `–${num(z)}` : "") : SH.digits(r.label);
}
// a number inside an Arabic verse keeps Arabic digits: the end-of-verse sign ۝ only encloses those
const arNum = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const isQ = r => r.key[0] === "q";
const link = r => `<a class="cmp-link" href="#/check/${esc(r.key)}">${esc(T("cmp_read"))}</a>`;
// the published translation of a passage, when every verse of it has one (data/i18n/<lang>/quran.json, bible.json)
function trans(r) {
  const s = SH.search;
  if (SH.lang === "ar" || !s || !s.trVerse) return null;
  const base = r.key.split("/").slice(0, isQ(r) ? 2 : 3).join("/"), out = r.v.map(([n]) => [n, s.trVerse(`${base}/${n}`)]);
  return out.every(x => x[1]) ? out : null;
}
const plain = (r, tr) => `<p class="cmp-t tr">${tr.map(([n, t]) => `${tr.length > 1 ? `<span class="no">${num(n)}</span>` : ""}${esc(t)}`).join(" ")}</p>`;
const by = r => trans(r) ? ` · ${SH.search.trSource(isQ(r) ? "q" : "b")}` : "";
// Quran: the Arabic, then its published meaning. Bible: the published translation, or the Arabic when there is none
const verse = r => { const tr = trans(r); return tr && !isQ(r) ? plain(r, tr) : arabic(r) + (tr ? plain(r, tr) : ""); };
const arabic = r => `<p class="cmp-t"${AR}>${r.v.map(([n, t]) => isQ(r) ? `${esc(t)} ۝${arNum(n)}` : `<span class="no">${arNum(n)}</span>${esc(t)}`).join(" ")}</p>`;
const block = r => `<div class="cmp-v">${verse(r)}<p class="cmp-src"><span>${esc(label(r) + by(r))}</span>${link(r)}</p></div>`;

/* ---------- text size, kept between visits ---------- */
const SIZES = [.9, 1, 1.15, 1.3, 1.5];
let size = 1;
try { const s = localStorage.getItem("cmp_size"); if (s !== null && SIZES[+s]) size = +s; } catch { /* private mode */ }
function setSize(root, by) {
  size = Math.min(SIZES.length - 1, Math.max(0, size + by));
  try { localStorage.setItem("cmp_size", size); } catch { /* private mode */ }
  root.style.setProperty("--cmp-z", SIZES[size]);
  root.querySelectorAll("[data-size]").forEach(b => { b.disabled = +b.dataset.size < 0 ? !size : size === SIZES.length - 1; });
}

/* ---------- the page ---------- */
let PARTS = [], TURN = null;   // TURN = {prev, next}: addresses for the arrow keys
const here = () => /^#\/compare(\/|\?|$)/.test(location.hash);
SH.routes.compare = {
  tab: "tools",
  render(parts) {
    css();
    PARTS = parts.filter(Boolean); TURN = null;
    if (DATA) return draw();
    SH.view.innerHTML = `<p class="empty" role="status">${esc(T("cmp_loading"))}</p>`;
    load().then(() => { if (here()) draw(); }).catch(e => {
      console.error(e);
      if (!here()) return;
      SH.view.innerHTML = `<div class="empty" role="alert"><p>${esc(T("cmp_fail"))}</p><button class="btn" type="button">${esc(T("cmp_again"))}</button></div>`;
      SH.view.querySelector("button").onclick = () => SH.routes.compare.render(PARTS);
    });
  },
};

function draw() {
  const kinds = [...DATA.kinds.map(k => k.id), "pairs"], known = [...kinds, ...DATA.doors.map(d => d.id), "table", "quiz"];
  const kind = known.includes(PARTS[0]) ? PARTS[0] : known[0], chr = kinds.includes(kind);
  const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null;
  const tab = (id, text, dir) => `<a href="#/compare/${esc(id)}" data-f="k:${esc(id)}"${id === kind ? ` aria-current="page"` : ""}${dir || ""}>${esc(text)}</a>`;
  const chip = (...a) => tab(...a).replace("<a ", `<a class="chip" `);
  SH.view.innerHTML = `<div class="cmp">
    <h1>${esc(T("cmp_title"))}</h1><p class="cmp-intro">${esc(T("cmp_intro"))}</p>
    <nav class="cmp-kinds cmp-doors" aria-label="${esc(T("cmp_doors"))}"><a href="#/compare/${esc(known[0])}" data-f="k:chr"${chr ? ` aria-current="true"` : ""}>${esc(T("cmp_chr"))}</a>${DATA.doors.map(d => tab(d.id, tt("cmpd:" + d.id, d.title), own("cmpd:" + d.id, d.title))).join("")}${["table", "quiz"].map(k => tab(k, T("cmp_" + k))).join("")}</nav>
    ${chr ? `<nav class="cmp-sub" aria-label="${esc(T("cmp_kinds"))}">${DATA.kinds.map(k => chip(k.id, tt("cmpk:" + k.id, k.title), own("cmpk:" + k.id, k.title))).join("")}${chip("pairs", T("cmp_pairs"))}</nav>` : ""}
    <div class="cmp-body"></div></div>`;
  const root = SH.view.querySelector(".cmp"), body = root.querySelector(".cmp-body");
  if (kind === "table") table(body);
  else if (kind === "quiz") quiz(body);
  else topic(root, body, kind);
  root.querySelectorAll(".cmp-kinds, .cmp-sub, .cmp-side").forEach(reveal);
  if (!focus) return;
  // the page was redrawn under the keyboard: stay on the same control, or on the title when that control is gone
  const el = [...root.querySelectorAll("[data-f]")].find(x => x.dataset.f === focus) || root.querySelector("h2");
  if (el) { if (el.tagName === "H2") el.tabIndex = -1; el.focus({ preventScroll: true }); }
  // a phone shows two rows of links above the text: turning a page goes to the text itself
  if (/^(t:|prev|next)/.test(focus) && matchMedia("(max-width: 860px)").matches) requestAnimationFrame(() => root.querySelector(".cmp-head")?.scrollIntoView());
}

// bring the open item of a sideways row into sight without moving the page
function reveal(row) {
  const a = row.querySelector("[aria-current]");
  if (!a || row.scrollWidth <= row.clientWidth) return;
  const r = row.getBoundingClientRect(), b = a.getBoundingClientRect();
  row.scrollLeft += (b.left + b.right - r.left - r.right) / 2;
}

/* ---------- a topic (Quran and Bible) or a pair (Bible texts on one event) ---------- */
// every topic in order across the kinds, so "next" goes on to the next kind; pairs turn among themselves
const door = kind => DATA.doors.find(d => d.id === kind);
const shelf = kind => door(kind) ? door(kind).topics.map(t => [kind, t]) : kind === "pairs" ? DATA.pairs.map(t => ["pairs", t]) : DATA.kinds.flatMap(k => k.topics.map(t => [k.id, t]));
function topic(root, body, kind) {
  const all = shelf(kind), mine = all.filter(x => x[0] === kind);
  const [, t] = mine.find(x => x[1].id === PARTS[1]) || mine[0], i = all.findIndex(x => x[0] === kind && x[1] === t);
  const href = x => `#/compare/${x[0]}/${x[1].id}`, prev = all[i - 1], next = all[i + 1];
  const by = SH.BYID ? SH.BYID() : {}, items = t.ids.map(id => by[id]).filter(Boolean);
  TURN = { prev: prev && href(prev), next: next && href(next) };
  document.title = `${title([kind, t])} · ${T("cmp_title")} · ${T("appName")}`;
  const turn = (x, dir) => !x ? "" : `<a class="${dir}" href="${esc(href(x))}" data-f="${dir}" rel="${dir}">${dir === "prev" ? SH.icon("back") : ""}<span><small>${esc(T("cmp_" + dir))}</small><span${titleDir(x)}>${esc(title(x))}</span></span>${dir === "next" ? SH.icon("back", "ic-dir") : ""}</a>`;
  const D = door(kind), pages = D ? ["a", "b"].map(x => side(D, t, x))
    : kind === "pairs"
    ? t.r.map(r => `<section class="cmp-page">${block(r)}</section>`)
    : [`<section class="cmp-page q"><h3>${esc(T("cmp_quran"))}</h3>${t.q.map(block).join("")}</section>`,
       `<section class="cmp-page"><h3>${esc(T("cmp_bible"))} <small>${esc(SH.lang !== "ar" && SH.search.trSource("b") || T("cmp_svd"))}</small></h3>${t.b.map(block).join("")}</section>`];
  body.innerHTML = `<div class="cmp-cols">
    <nav class="cmp-side" aria-label="${esc(T("cmp_topics"))}">${mine.map(x => `<a href="${esc(href(x))}" data-f="t:${esc(x[1].id)}"${x[1] === t ? ` aria-current="page"` : ""}><bdi${titleDir(x)}>${esc(title(x))}</bdi></a>`).join("")}</nav>
    <div>
      <article class="enter">
        <div class="cmp-head"><h2${titleDir([kind, t])}>${esc(title([kind, t]))}</h2>
          <div class="cmp-acts"><span class="cmp-size"><button class="btn" type="button" data-size="-1" aria-label="${esc(T("cmp_smaller"))}">${esc(T("cmp_letter"))}</button><button class="btn" type="button" data-size="1" aria-label="${esc(T("cmp_larger"))}">${esc(T("cmp_letter"))}</button></span>
            <button class="btn" type="button" data-copy>${esc(T("cmp_copy"))}</button>${SH.share ? `<button class="btn" type="button" data-share>${esc(T("cmp_share"))}</button>` : ""}</div></div>
        ${D ? `<p class="cmp-note"${own(`cmpd:${D.id}:note`, D.note)}>${esc(tt(`cmpd:${D.id}:note`, D.note))}</p>` : ""}${kind === "pairs" ? `<p class="cmp-note">${esc(T("cmp_pairs_note"))}</p>` : ""}
        <div class="cmp-book">${pages.join("")}</div>
      </article>
      ${D && by[t.ask] ? asked(by[t.ask]) : ""}
      <nav class="cmp-turn">${turn(prev, "prev")}${turn(next, "next")}</nav>
      ${items.length ? `<section class="cmp-doubts"><h2>${esc(T("cmp_doubts"))}</h2><div class="list">${items.map(it => SH.card(it)).join("")}</div></section>` : ""}
    </div></div>`;
  setSize(root, 0);
  body.querySelectorAll("[data-size]").forEach(b => b.onclick = () => setSize(root, +b.dataset.size));
  const url = location.href.split("#")[0] + href([kind, t]);
  body.querySelector("[data-copy]").onclick = () => copy(asText(kind, t, url));
  const share = body.querySelector("[data-share]");
  if (share) share.onclick = () => Promise.resolve(SH.share(`${T("cmp_title")}: ${title([kind, t])}`, url)).catch(() => prompt("", url));
}
// one side of a door: the position in words, its verses, its sources
const say = (t, x) => tt(`cmpx:${t.id}:${x}`, t[x].t);
const cite = (t, x) => t[x].s.map((s, i) => [tt(`cmps:${t.id}:${x}:${i}`, s[0]), s[1], own(`cmps:${t.id}:${x}:${i}`, s[0])]);
const sideName = (D, x) => tt(`cmpd:${D.id}:${x}`, D[x]);
function side(D, t, x) {
  const s = cite(t, x);
  return `<section class="cmp-page${x === "a" && D.id !== "shia" ? " q" : ""}"><h3${own(`cmpd:${D.id}:${x}`, D[x])}>${esc(sideName(D, x))}</h3>
    <p class="cmp-say"${own(`cmpx:${t.id}:${x}`, t[x].t)}>${esc(say(t, x))}</p>${t[x].v.map(r => isQ(r) ? block(r).replace(`"cmp-v"`, `"cmp-v q"`) : block(r)).join("")}
    ${s.length ? `<ul class="cmp-cite">${s.map(([n, u, d]) => `<li>${esc(T("cmp_src"))}: ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener"${d}>${esc(n)}</a>` : `<bdi${d}>${esc(n)}</bdi>`}</li>`).join("")}</ul>` : ""}</section>`;
}
// the question as it was put to the sheikh, with the points of his answer
function asked(it) {
  const { q, a, p } = SH.itemText ? SH.itemText(it) : it, dir = it._orig ? AR : "";
  return `<section class="cmp-asked"><h2>${esc(T(it.b ? "cmp_raised" : "cmp_asked"))}</h2><div class="cmp-page cmp-one"><div${dir}><h3>${esc(q)}</h3>
    ${(p || []).length > 1 ? `<ul class="points">${p.slice(0, 5).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="answer">${esc(a)}</p>`}</div>
    <a class="btn" href="#/s/${esc(it.id)}" data-f="full">${esc(T("cmp_full"))}</a>
    <p class="note">${T(it._orig ? "origNote" : it._tr ? "trNote" : "summaryNote")}</p></div></section>`;
}
function asText(kind, t, url) {
  const D = door(kind);
  const one = r => `${(trans(r) || r.v).map(([n, x]) => r.v.length > 1 ? `${x} (${num(n)})` : x).join(" ")}\n${label(r)}${by(r)}`;
  const group = (name, rs) => `${name}\n\n${rs.map(one).join("\n\n")}`;
  return [title([kind, t]), ...(D ? ["a", "b"].map(x => [sideName(D, x), say(t, x), ...t[x].v.map(one), ...cite(t, x).map(s => `${T("cmp_src")}: ${s[0]}${s[1] ? " " + s[1] : ""}`)].join("\n\n")) : kind === "pairs" ? [group(T("cmp_bible"), t.r)] : [group(T("cmp_quran"), t.q), group(T("cmp_bible"), t.b)]), url].join("\n\n");
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); SH.toast(T("cmp_copied")); } catch { prompt("", text); }
}

// the arrow that points where the reading goes is "next": left in Arabic, right in English
document.addEventListener("keydown", e => {
  if (!TURN || !here() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
  if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
  const to = TURN[(e.key === "ArrowLeft") === (document.documentElement.dir === "rtl") ? "next" : "prev"];
  if (to) { e.preventDefault(); location.hash = to; }
});

/* ---------- religions ---------- */
let hidden = new Set(), two = [0, 1];   // kept while the app is open
function table(body) {
  const cols = DATA.table.cols.map((c, i) => tt("cmpc:" + i, c)), rows = DATA.table.rows.map((r, i) => r.map((c, j) => tt(`cmpr:${i}:${j}`, c)));
  const AR = own("cmpc:0", DATA.table.cols[0]);
  document.title = `${T("cmp_table")} · ${T("cmp_title")} · ${T("appName")}`;
  const shown = cols.map((_, i) => i).filter(i => !hidden.has(i));
  const pick = (k, name) => `<select class="select" data-two="${k}" aria-label="${esc(T(name))}">${cols.map((c, i) => `<option value="${i}"${two[k] === i ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>`;
  body.innerHTML = `<p class="cmp-note cmp-tnote" id="cmp-tnote">${esc(T("cmp_cols"))}</p>
    <div class="cmp-pick" role="group" aria-describedby="cmp-tnote"${AR}>${cols.map((c, i) => `<button class="chip" type="button" data-col="${i}" data-f="c:${i}" aria-pressed="${!hidden.has(i)}"${shown.length < 3 && !hidden.has(i) ? " disabled" : ""}>${esc(c)}</button>`).join("")}</div>
    <table class="cmp-wide"${AR}><thead><tr><th scope="col">${esc(T("cmp_subject"))}</th>${shown.map(i => `<th scope="col">${esc(cols[i])}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${shown.map(i => `<td>${esc(r[i + 1])}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <table class="cmp-narrow"${AR}><thead><tr><th scope="col">${pick(0, "cmp_col_1")}</th><th scope="col">${pick(1, "cmp_col_2")}</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="rowgroup" colspan="2">${esc(r[0])}</th></tr><tr>${two.map(i => `<td>${esc(r[i + 1])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  body.querySelectorAll("[data-col]").forEach(b => b.onclick = () => {
    const i = +b.dataset.col;
    hidden.has(i) ? hidden.delete(i) : hidden.add(i);
    table(body);
    body.querySelector(`[data-col="${i}"]`).focus();
  });
  body.querySelectorAll("[data-two]").forEach(s => s.onchange = () => {
    const k = +s.dataset.two, v = +s.value;
    if (two[1 - k] === v) two[1 - k] = two[k];   // the same religion twice: the two columns change places
    two[k] = v;
    table(body);
    body.querySelector(`[data-two="${k}"]`).focus();
  });
}

/* ---------- quiz ---------- */
let RUN = null;   // {order, i, answers}: kept, so "read the context" and the back button return to the same question
function newRun() {
  const o = DATA.quiz.map((_, i) => i);
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  RUN = { order: o, i: 0, answers: [] };
}
function quiz(body, focus) {
  if (!RUN) newRun();
  document.title = `${T("cmp_quiz")} · ${T("cmp_title")} · ${T("appName")}`;
  const n = RUN.order.length, go = f => { f(); quiz(body, true); };
  const name = r => T(r.src === "q" ? "cmp_quran" : "cmp_bible");
  if (RUN.i >= n) {
    const missed = RUN.order.map(i => DATA.quiz[i]).filter((r, i) => RUN.answers[i] !== r.src);
    body.innerHTML = `<div class="cmp-quiz"><h2 class="cmp-score" tabindex="-1">${esc(T("cmp_quiz_score", num(n - missed.length), num(n)))}</h2>
      ${missed.length ? `<p class="cmp-note">${esc(T("cmp_quiz_missed"))}</p><ul class="cmp-missed">${missed.map(r => `<li><span>${esc(label(r))}</span>${link(r)}</li>`).join("")}</ul>` : ""}
      <button class="btn primary" type="button" data-again>${esc(T("cmp_again"))}</button></div>`;
    body.querySelector("[data-again]").onclick = () => go(newRun);
    if (focus) body.querySelector("h2").focus();
    return;
  }
  const r = DATA.quiz[RUN.order[RUN.i]], given = RUN.answers[RUN.i];
  // before the answer both sources look alike: same letters, same paper, no verse numbers
  const tr = trans(r), text = given ? verse(r) : tr ? `<p class="cmp-t tr">${tr.map(x => esc(x[1])).join(" ")}</p>` : `<p class="cmp-t"${AR}>${esc(r.p || r.v.map(v => v[1]).join(" "))}</p>`;
  body.innerHTML = `<div class="cmp-quiz"><header><h2 tabindex="-1">${esc(T("cmp_quiz_ask"))}</h2><span>${esc(T("cmp_quiz_at", num(RUN.i + 1), num(n)))}</span></header>
    <div class="cmp-page${given && r.src === "q" ? " q" : ""}">${text}${given ? `<p class="cmp-src"><span>${esc(label(r) + by(r))}</span>${link(r)}</p>` : ""}</div>
    ${given ? `<div class="cmp-res"><p role="status">${esc(T(given === r.src ? "cmp_quiz_right" : "cmp_quiz_wrong", name(r)))}</p>
      <button class="btn primary" type="button" data-next>${esc(T(RUN.i + 1 < n ? "cmp_quiz_next" : "cmp_quiz_end"))}</button></div>`
    : `<div class="cmp-ans"><button class="btn" type="button" data-a="q">${esc(T("cmp_quiz_q"))}</button><button class="btn" type="button" data-a="b">${esc(T("cmp_quiz_b"))}</button></div>`}</div>`;
  body.querySelectorAll("[data-a]").forEach(b => b.onclick = () => go(() => { RUN.answers[RUN.i] = b.dataset.a; }));
  const nx = body.querySelector("[data-next]");
  if (nx) nx.onclick = () => go(() => { RUN.i++; });
  if (focus) (nx || body.querySelector("h2")).focus({ preventScroll: !!nx });
}

SH.tools.push({ href: "#/compare", get title() { return T("cmp_title"); }, get desc() { return T("cmp_tool_desc"); } });
})();
