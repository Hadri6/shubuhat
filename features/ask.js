/* features/ask.js: شبهة تؤرقني
   #/ask                 write a doubt -> entries that already answer it -> if none does, send it to the sheikh
   #/ask/t/<ticket>      one sent question, private: whoever has the ticket reads it. The ticket lives in the hash only,
                         never in a query, so no server and no referrer sees it
   #/answered[/<id>]     questions the sheikh answered here and chose to publish
   Server address: data/ask.json {"api": "https://..."}; empty = the page still searches, and says that sending is closed.
   Everything the server returns goes through SH.esc. Tickets: localStorage "ask_tickets"; the text being written:
   sessionStorage "ask_draft", so a reload or a failed request never loses it. */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;
const defaults = o => { const cur = SH._S || SH.strings({}); if (cur && typeof cur === "object") { for (const k in o) if (!(k in cur)) cur[k] = o[k]; } else SH.strings(o); };
defaults({
  ask_title: "شبهة تؤرقني",
  ask_tool: "اكتب ما يشغلك، ونبحث لك عن جوابه في حوارات الشيخ",
  ask_intro: "اكتب ما يشغلك كما يخطر لك، مسلماً كنت أو غير مسلم. نبحث لك أولاً في أجوبة الشيخ زين خير الله",
  ask_open: "إن لم تجد جوابك فيها، فأرسل سؤالك إليه من هذه الصفحة",
  ask_closed: "إرسال الأسئلة إلى الشيخ غير متاح الآن. البحث يعمل كالمعتاد",
  ask_label: "ما الذي يشغلك؟",
  ask_ph: "مثال: قرأت أن القرآن أخذ قصصه من كتب اليهود، ولم أعرف كيف أرد",
  ask_count: "{0} من {1} حرف",
  ask_start: "أو اختر موضوعاً",
  // quick starts: the label, then the texts it searches for, separated by |
  ask_s1: "أشك في إيماني", ask_s1_q: "أزمة إيمانية وشكوك|الوساوس والشكوك العقائدية|الإيمان بوجود الخالق وكيف نتيقن من وجوده",
  ask_s2: "وساوس تلازمني", ask_s2_q: "أفكار كفرية ووساوس|الوسواس القهري في الأمور الدينية",
  ask_s3: "لماذا يوجد الشر", ask_s3_q: "رحمة الله وعدله وجود الشر والمعاناة|عدل الله والمعاناة",
  ask_s4: "المرأة في الإسلام", ask_s4_q: "ظلم المرأة في الإسلام|حقوق المرأة في الإسلام",
  ask_s5: "تناقض في القرآن", ask_s5_q: "هل في القرآن تناقض",
  ask_similar: "هل هذه شبهتك؟",
  ask_topic: "أجاب عنه الشيخ في هذا الموضوع",
  ask_found: "وجدنا {0}",
  ask_nothing: "لم نجد في الفهرس ما يشبه سؤالك",
  ask_none: "لم أجد جوابي، أرسل السؤال",
  ask_near: "وجدنا {0} قد يكون فيها جوابك",
  ask_near_go: "راجعها أولاً",
  ask_send_h: "أرسل سؤالك إلى الشيخ",
  ask_who: "من يسأل؟ (اختياري)",
  ask_who_: "أفضّل ألا أذكر", ask_who_muslim: "مسلم", ask_who_christian: "مسيحي", ask_who_jewish: "يهودي", ask_who_atheist: "ملحد أو لا ديني", ask_who_other: "غير ذلك",
  ask_n1: "لا يرى سؤالك إلا الشيخ ومن يساعده في إدارة الموقع",
  ask_n2: "لا تكتب اسمك ولا رقمك ولا أي وسيلة للتواصل معك",
  ask_n3: "قد ينشر الشيخ السؤال وجوابه لاحقاً، دون أي شيء يدل عليك",
  ask_n4: "يمكنك حذف سؤالك في أي وقت",
  ask_send: "أرسل السؤال",
  ask_sending: "جارٍ الإرسال",
  ask_retry: "أعد المحاولة",
  ask_e_short: "السؤال قصير جداً. اكتب جملة كاملة على الأقل",
  ask_e_long: "السؤال أطول من {0} حرف. اختصره ثم أرسله",
  ask_e_closed: "أُغلق استقبال الأسئلة قبل أن يصل سؤالك. نصك باقٍ في مكانه",
  ask_e_rate: "أرسلت أكثر من سؤال في وقت قصير. نصك باقٍ في مكانه، فحاول لاحقاً",
  ask_e_full: "وصل عدد كبير من الأسئلة ولا نستقبل المزيد الآن. نصك باقٍ في مكانه، فحاول في يوم آخر",
  ask_e_offline: "لا يوجد اتصال بالإنترنت. نصك باقٍ في مكانه، فأرسله حين يعود الاتصال",
  ask_e_timeout: "تأخر الرد ولا نعرف هل وصل سؤالك. نصك باقٍ في مكانه، فانتظر قليلاً ثم أعد الإرسال",
  ask_e_net: "تعذّر الإرسال. نصك باقٍ في مكانه، فحاول بعد قليل",
  ask_arrived: "وصل سؤالك",
  ask_arrived_note: "حين يكتب الشيخ جوابه تجده في هذه الصفحة",
  ask_yours: "سؤالك",
  ask_link: "الرابط الخاص بسؤالك",
  ask_link_note: "هذا الرابط هو الطريق الوحيد إلى الجواب من جهاز آخر، فاحفظه ولا تشاركه",
  ask_copy: "انسخ الرابط",
  ask_copied: "نُسخ الرابط",
  ask_keep: "احفظه على هذا الجهاز",
  ask_kept: "حُفظ على هذا الجهاز",
  ask_keep_fail: "المتصفح لا يسمح بالحفظ على هذا الجهاز. انسخ الرابط واحتفظ به",
  ask_mine: "أسئلتي",
  ask_mine_load: "نجلب أسئلتك",
  ask_one_load: "نجلب السؤال",
  ask_mine_fail: "تعذّر جلب السؤال وجوابه الآن. أعد المحاولة بعد قليل",
  ask_st_new: "وصل، ولم يُجب عنه بعد",
  ask_st_answered: "أجاب عنه الشيخ",
  ask_st_closed: "أُغلق دون جواب",
  ask_st_gone: "لم يعد هذا السؤال موجوداً على الموقع",
  ask_answer: "جواب الشيخ",
  ask_sent_on: "أُرسل في {0}",
  ask_answered_on: "أُجيب عنه في {0}",
  ask_pub: "نُشر بين الشبهات الجديدة",
  ask_del: "احذف السؤال",
  ask_del_q: "يُحذف سؤالك من الموقع ولا يمكن استرجاعه",
  ask_del_yes: "احذفه نهائياً",
  ask_del_ok: "حُذف سؤالك",
  ask_del_fail: "تعذّر الحذف. حاول بعد قليل",
  ask_forget: "أزله من هذا الجهاز",
  ask_forget_q: "يبقى السؤال عند الشيخ، ولن تصل إليه من هنا إلا بالرابط الخاص",
  ask_forget_yes: "أزله",
  ask_forget_ok: "أُزيل من هذا الجهاز",
  ask_cancel: "تراجع",
  ask_new: "اكتب سؤالاً آخر",
  ans_title: "شبهات جديدة أُجيب عنها على موقعنا",
  ans_tool: "أسئلة أرسلها زوار الموقع وأجاب عنها الشيخ",
  ans_intro: "أسئلة وصلت من زوار الموقع، وأجاب عنها الشيخ زين خير الله واختار نشرها",
  ans_empty: "لم يُنشر جواب هنا بعد. حين ينشر الشيخ جواباً عن سؤال وصله من الموقع تجده في هذه الصفحة",
  ans_fail: "تعذّر جلب الشبهات الجديدة. تأكد من الاتصال ثم أعد المحاولة",
  ans_load: "نجلب الشبهات الجديدة",
  ans_missing: "لم نجد هذه الشبهة. ربما أُزيلت من الموقع",
  ans_back: "الشبهات الجديدة",
  ans_write: "اكتب شبهتك",
  ask_home: "اكتبها ونبحث لك عن جوابها",
  ans_home: "شبهات جديدة",
});
const T = (k, ...a) => SH.T(k, ...a), esc = s => SH.esc(s), t = (k, ...a) => esc(T(k, ...a)), num = n => SH.num(n);
const MIN = 15, MAX = 1500, WHO = ["", "muslim", "christian", "jewish", "atheist", "other"], STARTS = ["s1", "s2", "s3", "s4", "s5"];

let css = () => {
  css = () => {};
  const st = document.createElement("style");
  st.textContent = `
.ask { max-width: 760px; margin: 24px auto 0; --ask-warn: #9a3324; }
@media (prefers-color-scheme: dark) { .ask { --ask-warn: #e59c88; } }
.ask h1 { font-size: 24px; line-height: 1.4; font-weight: 600; margin: 0 0 8px; }
.ask h1:focus, .ask h2:focus { outline: none; }
.ask h2 { font-size: 18px; line-height: 1.4; font-weight: 500; margin: 0 0 12px; scroll-margin-top: 152px; }
.ask .sub { color: var(--text-2); margin: 0; max-width: 68ch; text-wrap: pretty; }
.ask .state { color: var(--text-2); margin: 4px 0 0; min-block-size: 1.7em; }
.ask .state.off { color: var(--text); font-weight: 500; }
.ask-jump { margin-top: 12px; }
.ask form { margin-top: 20px; }
.ask label { display: block; font-size: 16px; font-weight: 500; margin-bottom: 8px; }
.ask textarea { display: block; width: 100%; min-height: 176px; max-height: 70vh; field-sizing: content; resize: vertical; padding: 16px 20px; border: 1px solid var(--line-strong); border-radius: var(--r-card); background: var(--surface); color: var(--text); font: 400 20px/1.9 var(--read); }
:root .ask textarea { font-size: 20px; }
.ask textarea::placeholder { color: var(--text-2); opacity: .8; }
.ask textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; border-radius: var(--r-card); }
.ask textarea[aria-invalid="true"] { border-color: var(--ask-warn); }
.ask-under { display: flex; justify-content: space-between; gap: 16px; color: var(--text-2); font-size: 14px; }
.ask-under p { margin: 0; }
.ask-under p:not(:empty) { margin-top: 8px; }
.ask-under .n { margin-inline-start: auto; white-space: nowrap; }
.ask .bad { color: var(--ask-warn); }
.ask-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ask-start { margin-top: 20px; }
.ask-start > span { color: var(--text-2); font-size: 14px; margin-inline-end: 4px; }
.ask-sec { margin-top: 32px; }
.ask-sec[hidden], .ask [hidden] { display: none; }
.ask-found { color: var(--text-2); margin: 0; }
.ask-none, .ask-main { margin-top: 16px; }
.ask-near { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.ask-near:empty { display: none; }
.ask-send { margin-top: 16px; padding: 20px; border: 1px solid var(--line); border-radius: var(--r-panel); background: var(--surface); }
.ask-send .select { max-width: 280px; display: block; background: var(--bg); }
.ask-send ul { margin: 20px 0; padding-inline-start: 20px; color: var(--text-2); display: flex; flex-direction: column; gap: 4px; }
.ask-send li::marker { color: var(--accent); }
.ask-send p { margin: 0 0 12px; }
.ask-send .err:empty, .ask-msg:empty { display: none; }
.ask-send .err { margin: 12px 0 0; }
.ask-hp { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
.ask-vh { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ask .btn[aria-disabled="true"] { opacity: .6; cursor: progress; }
.ask-q { border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface); }
.ask-q + .ask-q { margin-top: 12px; }
.ask-q summary { cursor: pointer; padding: 16px 20px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; list-style: none; }
.ask-q summary .ic { grid-column: 2; grid-row: 1 / span 2; color: var(--text-2); transform: rotate(90deg); }
.ask-q[open] summary .ic { grid-row: 1; transform: rotate(-90deg); }
.ask-q summary::-webkit-details-marker { display: none; }
.ask-q summary .t { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ask-q[open] summary .t { display: none; }
.ask-st { color: var(--text-2); font-size: 14px; }
.ask-st.answered { color: var(--accent-ink); font-weight: 500; }
.ask-body { padding: 0 20px 20px; }
.ask-body.solo { padding: 20px; }
.ask-body .text { margin: 0; font-size: 17px; line-height: 1.8; }
.ask-text { white-space: pre-line; overflow-wrap: anywhere; }
.ask-date { color: var(--text-2); font-size: 14px; margin: 4px 0 0; }
.ask-body h3 { font-size: 15px; font-weight: 500; color: var(--accent-ink); margin: 0 0 4px; }
.ask-a { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--line); }
.ask-a .pub { display: inline-block; margin-top: 12px; color: var(--accent-ink); text-decoration: underline; text-underline-offset: 4px; }
.ask-acts { margin-top: 20px; }
.ask-acts p { margin: 0; flex: 1 1 100%; }
.ask .btn.warn { color: var(--ask-warn); border-color: var(--ask-warn); }
.ask-link { margin-top: 24px; }
.ask-link .ask-row { flex-wrap: nowrap; }
.ask-link input { flex: 1; min-width: 0; height: 40px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--r-ctrl); background: var(--surface); color: var(--text-2); font-size: 14px; text-align: end; text-overflow: ellipsis; }
.ask-link .btn { flex: none; }
.ask-link p { color: var(--text-2); margin: 8px 0 12px; }
.ask-foot { margin-top: 32px; }
.ask-empty { padding: 32px 0; color: var(--text-2); max-width: 52ch; }
.ask-empty p { margin: 0 0 16px; }
.ask .doc .answer, .ask-a .answer { white-space: pre-line; overflow-wrap: anywhere; }
.ask .doc .acts { margin-top: 24px; }
.ask .list { margin-top: 24px; }
.ask-sec .list { margin-top: 0; }
.ask .list .card h3 { white-space: pre-line; overflow-wrap: anywhere; }
.ask-home { display: flex; align-items: stretch; margin: 12px 0 0; border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface); font-size: 14px; color: var(--text); }
.ask-home:hover { border-color: var(--line-strong); }
.ask-home a { display: flex; align-items: center; gap: 12px; padding: 8px 16px; min-width: 0; }
.ask-home a:first-child { flex: 1; }
.ask-home b { font-weight: 500; color: var(--accent-ink); white-space: nowrap; }
.ask-home a + a { color: var(--accent-ink); white-space: nowrap; border-inline-start: 1px solid var(--line); }
@media (max-width: 860px) {
  .ask { margin-top: 8px; }
  .ask h1 { font-size: 22px; }
  .ask .btn, .ask-link input { min-block-size: 44px; }
  .ask-under, .ask-start > span, .ask-st, .ask-date, .ask-body h3, .ask-home { font-size: 16px; }
  .ask-start > span { flex: 1 1 100%; }
  .ask textarea { padding: 12px 16px; }
  .ask-send { padding: 16px; }
  .ask-send .select { max-width: none; }
  .ask-main, .ask-send .btn.primary { inline-size: 100%; justify-content: center; }
  .ask-q summary, .ask-body.solo { padding: 16px; }
  .ask-body { padding: 0 16px 16px; }
  .ask-link .ask-row { flex-wrap: wrap; }
  .ask-link input { flex: 1 1 100%; }
  .ask-a .pub { padding-block: 10px; margin-top: 4px; }
  .ask-home a { min-block-size: 44px; box-sizing: border-box; flex-wrap: wrap; column-gap: 12px; row-gap: 0; }
  .ask-home a:first-child span { min-width: 0; }
  .ask-home a:first-child span { line-height: 1.5; }
  .ask-home a:not(:last-child) span { display: none; }   /* no room for the hint beside the second link */
}`;
  document.head.append(st);
};

/* ---------- server ---------- */
const ERRORS = ["closed", "rate", "short", "long", "full"];
let API = null;
async function api() {
  if (API !== null) return API;
  const r = await fetch("data/ask.json", { cache: "no-cache" }).catch(() => null);
  if (!r) return "";                       // offline: ask again next time
  const u = String((await r.json().catch(() => null))?.api || "").trim().replace(/\/+$/, "");
  return API = /^https:\/\/[^\s/]+|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(u) ? u : "";
}
const err = code => Object.assign(new Error(code), { code });
/* one request; rejects with .code = closed|rate|short|long|full (said by the server) or offline|timeout|net */
async function call(path, body, ms = 15000) {
  const base = await api();
  if (!base) throw err(navigator.onLine === false ? "offline" : "closed");
  const ab = new AbortController(), tm = setTimeout(() => ab.abort(), ms);
  try {
    const r = await fetch(base + path, { method: body ? "POST" : "GET", signal: ab.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
    const j = await r.json().catch(e => { if (ab.signal.aborted) throw e; return null; });
    if (j && ERRORS.includes(j.error)) throw err(j.error);
    if (r.status === 429) throw err("rate");
    if (!r.ok || !j || j.error) throw err("net");
    return j;
  } catch (e) {
    throw e.code && typeof e.code === "string" ? e : err(ab.signal.aborted ? "timeout" : navigator.onLine === false ? "offline" : "net");
  } finally { clearTimeout(tm); }
}
let OPEN = null, OPENAT = 0;
async function isOpen(fresh) {
  if (!fresh && OPEN !== null && Date.now() - OPENAT < 60000) return OPEN;
  OPEN = await call("/api/status", null, 8000).then(j => j.open === true, () => false);
  OPENAT = Date.now();
  return OPEN;
}
let PUB = null, PUBAT = 0;
async function published() {
  if (PUB && Date.now() - PUBAT < 300000) return PUB;
  if (!(await api()) && navigator.onLine !== false) return [];
  const j = await call("/api/published", null, 10000);
  PUB = (Array.isArray(j.items) ? j.items : []).filter(x => x && x.id != null && x.q).sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
  PUBAT = Date.now();
  return PUB;
}
const catName = c => Object.hasOwn(SH.CAT || {}, c) ? SH.CAT[c].name : "";
const date = s => { const d = new Date(s || NaN); return isNaN(d) ? "" : d.toLocaleDateString(SH.LANGS[SH.lang][2], { day: "numeric", month: "long", year: "numeric" }); };

/* ---------- what this device keeps ---------- */
let MEM = null;       // the tickets, when the browser refuses to store them: they last until the page closes
const tickets = () => {
  if (MEM) return MEM;
  try { const a = JSON.parse(localStorage.getItem("ask_tickets") || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string" && x) : []; } catch { return []; }
};
const setTickets = a => { try { localStorage.setItem("ask_tickets", JSON.stringify(a)); MEM = null; return true; } catch { MEM = a; return false; } };
const keep = k => tickets().includes(k) ? !MEM : setTickets([k, ...tickets()]);
const drop = k => setTickets(tickets().filter(x => x !== k));
let draft = "", who = "";
try { draft = sessionStorage.getItem("ask_draft") || ""; } catch { /* storage refused */ }
const setDraft = s => { draft = s; try { s ? sessionStorage.setItem("ask_draft", s) : sessionStorage.removeItem("ask_draft"); } catch { /* storage refused */ } };
const ticketUrl = k => `${location.href.split("#")[0].split("?")[0]}#/ask/t/${encodeURIComponent(k)}`;

/* ---------- entries that already answer it ---------- */
const words = s => s.trim().split(/\s+/).filter(Boolean);
/* the index matches a query, not a story: a long text is searched in overlapping runs of 8 words, and whole */
function pieces(s) {
  const w = words(s), n = w.length;
  if (n <= 12) return [w.join(" ")];
  const step = Math.max(5, Math.ceil((n - 8) / 35)), out = [];
  for (let i = 0; i < n - 2; i += step) out.push(w.slice(i, i + 8).join(" "));
  return [...out, w.join(" ")];
}
const FLOOR = 10;     // below this score the entry only shares a common word
async function similar(list, on) {
  const match = SH.search?.match, best = new Map();
  if (!match || !SH.IDX) return [];
  for (const p of list) {
    const hits = [];
    for (const r of SH.IDX) { const s = match(r, p); if (s >= FLOOR) hits.push([s, r.it]); }
    hits.sort((a, b) => b[0] - a[0] || b[1].n - a[1].n);
    for (const [s, it] of hits.slice(0, 20)) { const c = best.get(it) || [0, 0]; best.set(it, [Math.max(c[0], s), c[1] + s]); }
    await new Promise(r => setTimeout(r));      // the keyboard stays responsive between two runs
    if (!on()) return null;
  }
  const all = [...best].map(([it, [mx, sum]]) => [mx + (sum - mx) / 2, it]).sort((a, b) => b[0] - a[0]);
  return all.filter(x => x[0] >= all[0][0] * 0.35).slice(0, 5).map(x => x[1]);
}
// SH.card marks the words of the last search made on the home page; they mean nothing here
const cards = items => `<div class="list">${items.map(it => SH.card(it).replace(/<\/?mark>/g, "")).join("")}</div>`;

/* ---------- #/ask ---------- */
let TURN = 0, sending = false, stepOpen = false, arrived = "";
function renderAsk() {
  const v = SH.view, n = tickets().length;
  v.innerHTML = `<div class="ask enter"><h1>${t("ask_title")}</h1>
    <p class="sub">${t("ask_intro")}</p><p class="state" role="status"></p>
    ${n ? `<button class="btn ask-jump" type="button">${t("ask_mine")} (${num(n)})</button>` : ""}
    <form novalidate>
      <label for="ask-in">${t("ask_label")}</label>
      <textarea id="ask-in" placeholder="${t("ask_ph")}" aria-describedby="ask-bad ask-n">${esc(draft)}</textarea>
      <div class="ask-under"><p class="bad" id="ask-bad" role="alert"></p><p class="n" id="ask-n"></p></div>
      <button class="btn primary ask-main" type="button">${t("ask_send")}</button>
      <section class="ask-send" hidden></section>
      <div class="ask-row ask-start" role="group" aria-label="${t("ask_start")}"><span aria-hidden="true">${t("ask_start")}</span>${STARTS.map(s => `<button class="chip" type="button" data-s="${s}" aria-pressed="false">${t("ask_" + s)}</button>`).join("")}</div>
      <p class="ask-vh" role="status" data-say></p>
      <section class="ask-sec" data-res hidden></section>
      <button class="btn ask-none" type="button" hidden>${t("ask_none")}</button>
    </form>
    <section class="ask-sec" data-mine ${n ? "" : "hidden"}></section></div>`;
  const root = v.querySelector(".ask"), $ = s => root.querySelector(s), box = $("textarea"), res = $("[data-res]"), none = $(".ask-none"), main = $(".ask-main"), step = $(".ask-send");
  const live = () => root.isConnected;

  /* the state of sending, said once under the title */
  const state = async fresh => {
    const open = await isOpen(fresh);
    if (!live()) return open;
    const p = $(".state"); p.textContent = T(open ? "ask_open" : "ask_closed"); p.classList.toggle("off", !open);
    return open;
  };

  const field = () => {
    const s = box.value, k = s.trim().length, over = k > MAX;
    box.dir = s ? "auto" : "";       // an empty field keeps the page's direction, or its hint would jump to the other side
    const c = $("#ask-n"); c.textContent = k > MAX - 300 ? T("ask_count", num(k), num(MAX)) : ""; c.classList.toggle("bad", over);
    if (!over && $("#ask-bad").textContent) { $("#ask-bad").textContent = ""; box.removeAttribute("aria-invalid"); }
  };
  const invalid = code => {
    $("#ask-bad").textContent = code === "long" ? T("ask_e_long", num(MAX)) : T("ask_e_short");
    box.setAttribute("aria-invalid", "true"); box.focus();
  };

  let shown = "", found = 0;
  /* sending comes after a look at what is already answered: the step says how many entries are close */
  const near = () => {
    const p = step.querySelector(".ask-near"); if (!p) return;
    p.innerHTML = found ? `<span>${t("ask_near", SH.count(found, "entry"))}</span><button class="btn" type="button">${t("ask_near_go")}</button>` : "";
    p.querySelector("button")?.addEventListener("click", () => { res.scrollIntoView({ block: "start" }); res.querySelector("h2")?.focus({ preventScroll: true }); });
  };
  const suggest = async topic => {
    const text = box.value.trim(), key = topic || text, enough = !!topic || words(text).length >= 3, turn = ++TURN;
    root.querySelectorAll("[data-s]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === topic)));
    step.hidden = !(stepOpen && text); main.hidden = !step.hidden; none.hidden = !step.hidden || !(topic || text.length >= MIN);
    if (!enough) { shown = ""; found = 0; near(); res.hidden = true; res.innerHTML = ""; $("[data-say]").textContent = ""; return; }
    if (key === shown) return;
    const items = await similar(topic ? T(`ask_${topic}_q`).split("|") : pieces(text), () => turn === TURN && live());
    if (!items) return;
    shown = key; res.hidden = false; found = topic ? 0 : items.length; near();
    $("[data-say]").textContent = items.length ? T("ask_found", SH.count(items.length, "entry")) : T("ask_nothing");
    res.innerHTML = items.length ? `<h2 tabindex="-1">${t(topic ? "ask_topic" : "ask_similar")}</h2>${cards(items)}` : `<p class="ask-found">${t("ask_nothing")}</p>`;
    if (!items.length && text.length >= MIN && step.hidden) showStep(false);
  };

  const showStep = async focus => {
    stepOpen = true; none.hidden = main.hidden = true; step.hidden = false;
    if (!step.firstChild) await drawStep();
    if (focus && live()) { step.scrollIntoView({ block: "center" }); step.querySelector("h2")?.focus({ preventScroll: true }); }
  };
  const drawStep = async fresh => {
    const open = await state(fresh);
    if (!live()) return;
    step.innerHTML = open ? `<h2 tabindex="-1">${t("ask_send_h")}</h2><p class="ask-near"></p>
      <label for="ask-who">${t("ask_who")}</label>
      <select class="select" id="ask-who">${WHO.map(w => `<option value="${w}" ${w === who ? "selected" : ""}>${t("ask_who_" + w)}</option>`).join("")}</select>
      <div class="ask-hp" aria-hidden="true"><input type="text" name="hp" tabindex="-1" autocomplete="off"></div>
      <ul><li>${t("ask_n1")}</li><li>${t("ask_n2")}</li><li>${t("ask_n3")}</li><li>${t("ask_n4")}</li></ul>
      <button class="btn primary" type="submit" aria-disabled="${sending}">${t(sending ? "ask_sending" : "ask_send")}</button>
      <p class="bad err" role="alert"></p>`
      : `<h2 tabindex="-1">${t("ask_send_h")}</h2><p>${t("ask_closed")}</p><p class="ask-near"></p><button class="btn" type="button" data-again>${t("ask_retry")}</button>`;
    near();
    step.querySelector("#ask-who")?.addEventListener("change", e => { who = e.target.value; });
    step.querySelector("[data-again]")?.addEventListener("click", async e => {
      e.currentTarget.setAttribute("aria-disabled", "true"); await drawStep(true); if (live()) step.querySelector("h2")?.focus();
    });
  };

  const busy = on => {
    sending = on;
    // the page may have been drawn again meanwhile: always the button and the field on screen now
    const b = SH.view.querySelector(".ask-send [type=submit]"), f = SH.view.querySelector("#ask-in");
    if (b) { b.setAttribute("aria-disabled", String(on)); b.textContent = T(on ? "ask_sending" : "ask_send"); }
    if (f) f.readOnly = on;
  };
  const send = async () => {
    if (sending || !step.querySelector("[type=submit]")) return;
    const q = box.value.trim(), out = step.querySelector(".err");
    out.textContent = "";
    if (q.length < MIN) return invalid("short");
    if (q.length > MAX) return invalid("long");
    busy(true);
    try {
      const j = await call("/api/ask", { q, who, lang: SH.lang, hp: step.querySelector("[name=hp]").value }, 20000);
      if (typeof j.ticket !== "string" || !j.ticket) throw err("net");
      setDraft(""); who = ""; stepOpen = false; arrived = j.ticket; keep(j.ticket);
      if (SH.view.querySelector("#ask-in")) location.hash = "#/ask/t/" + encodeURIComponent(j.ticket);
      else SH.toast(T("ask_arrived"));      // the reader went to another page while it was being sent
    } catch (e) {
      const code = e.code || "net";
      if (code === "closed") OPEN = null;
      if (!live()) return void SH.toast(T("ask_e_" + code, num(MAX)));
      if (code === "short" || code === "long") invalid(code); else out.textContent = T("ask_e_" + code);
    } finally { busy(false); }
  };

  let tm;
  box.addEventListener("input", () => { setDraft(box.value); field(); clearTimeout(tm); TURN++; tm = setTimeout(() => live() && suggest(), 350); });
  $(".ask-start").addEventListener("click", e => {
    const b = e.target.closest("[data-s]"); if (!b) return;
    clearTimeout(tm); suggest(b.getAttribute("aria-pressed") === "true" ? "" : b.dataset.s);
  });
  main.addEventListener("click", () => {
    const k = box.value.trim().length;
    if (k < MIN || k > MAX) return invalid(k > MAX ? "long" : "short");
    clearTimeout(tm); if (box.value.trim() !== shown) suggest();
    showStep(true);
  });
  none.addEventListener("click", () => { if (box.value.trim().length >= MIN) return showStep(true); box.scrollIntoView({ block: "center" }); box.focus({ preventScroll: true }); });
  $("form").addEventListener("submit", e => { e.preventDefault(); send(); });
  $(".ask-jump")?.addEventListener("click", () => { const h = $("[data-mine] h2"); h?.scrollIntoView({ block: "start" }); h?.focus({ preventScroll: true }); });

  box.readOnly = sending;
  field(); state();
  if (draft.trim()) suggest();
  if (draft.trim() && stepOpen) drawStep();
  // the map of related words arrives a little later: rank once more with it
  SH.search?.semantic?.().then(() => { if (live() && shown) { const s = shown; shown = ""; suggest(STARTS.includes(s) ? s : ""); } });
  if (n) mine($("[data-mine]"));
}

/* ---------- a sent question ---------- */
const statusOf = x => ["new", "answered", "closed"].includes(x.status) ? x.status : "new";
const bodyHtml = x => `<p class="text ask-text" dir="auto">${esc(x.q)}</p>${date(x.at) ? `<p class="ask-date">${t("ask_sent_on", date(x.at))}</p>` : ""}
  ${x.status === "answered" && x.a ? `<div class="ask-a"><h3>${t("ask_answer")}</h3><p class="answer" dir="auto">${esc(x.a)}</p>${date(x.answered_at) ? `<p class="ask-date">${t("ask_answered_on", date(x.answered_at))}</p>` : ""}
    ${x.published ? `<a class="pub" href="#/answered">${t("ask_pub")}</a>` : ""}</div>` : ""}`;
const goneHtml = () => `<span class="ask-st">${t("ask_st_gone")}</span>`;

async function fetchMine(list) {
  const got = new Map();
  for (let i = 0; i < list.length; i += 20) {
    const j = await call("/api/mine", { tickets: list.slice(i, i + 20) });
    for (const x of Array.isArray(j.items) ? j.items : []) if (x && typeof x.ticket === "string") got.set(x.ticket, x);
  }
  return got;
}

/* the row of actions of one question. A step that cannot be undone asks in the same place, with the way back first in focus */
function actions(row, k, { link, gone, done }) {
  const draw = focus => {
    row.innerHTML = `${link ? `<button class="btn" type="button" data-do="copy">${t("ask_copy")}</button>` : ""}
      ${tickets().includes(k) ? `<button class="btn" type="button" data-do="forget">${t("ask_forget")}</button>` : ""}
      ${gone ? "" : `<button class="btn" type="button" data-do="del">${t("ask_del")}</button>`}`;
    if (focus) row.querySelector(`[data-do=${focus}]`)?.focus();
  };
  const confirmStep = w => {
    row.innerHTML = `<p role="alert">${t(`ask_${w}_q`)}</p><button class="btn${w === "del" ? " warn" : ""}" type="button" data-do="${w}_yes">${t(`ask_${w}_yes`)}</button><button class="btn" type="button" data-do="back" data-w="${w}">${t("ask_cancel")}</button>`;
    row.querySelector("[data-do=back]").focus();
  };
  row.onclick = async e => {
    const b = e.target.closest("[data-do]"); if (!b || b.getAttribute("aria-disabled") === "true") return;
    const w = b.dataset.do;
    if (w === "copy") return copy(ticketUrl(k));
    if (w === "back") return draw(b.dataset.w);
    if (w === "forget" && gone) { drop(k); return done("forget"); }     // nothing left to lose
    if (w === "forget" || w === "del") return confirmStep(w);
    if (w === "forget_yes") { drop(k); return done("forget"); }
    b.setAttribute("aria-disabled", "true");
    try { const j = await call("/api/delete", { ticket: k }); if (!j.ok) throw err("net"); drop(k); if (row.isConnected) done("del"); }
    catch { if (row.isConnected) { b.removeAttribute("aria-disabled"); row.querySelector("p").textContent = T("ask_del_fail"); } }
  };
  draw();
}
async function copy(text, input) {
  try { await navigator.clipboard.writeText(text); SH.toast(T("ask_copied")); }
  catch { if (input) { input.focus(); input.select(); } else prompt("", text); }
}

/* «أسئلتي» on #/ask */
async function mine(sec) {
  const list = tickets();
  if (!list.length) { sec.hidden = true; return; }
  sec.innerHTML = `<h2 tabindex="-1">${t("ask_mine")}</h2><div aria-live="polite"><p class="ask-found">${t("ask_mine_load")}</p></div>`;
  const out = sec.querySelector("div");
  let got;
  try { got = await fetchMine(list); } catch {
    if (!sec.isConnected) return;
    out.innerHTML = `<p class="ask-found">${t("ask_mine_fail")}</p><div class="ask-row ask-acts"><button class="btn" type="button">${t("ask_retry")}</button></div>`;
    out.querySelector("button").onclick = () => mine(sec);
    return;
  }
  if (!sec.isConnected) return;
  out.innerHTML = list.map((k, i) => {
    const x = got.get(k);
    return x ? `<details class="ask-q" data-i="${i}" ${list.length === 1 ? "open" : ""}><summary><span class="ask-st ${statusOf(x)}">${t("ask_st_" + statusOf(x))}</span><span class="t"><bdi>${esc(x.q)}</bdi></span>${SH.icon("back")}</summary>
      <div class="ask-body">${bodyHtml(x)}<div class="ask-row ask-acts"></div></div></details>`
      : `<div class="ask-q" data-i="${i}"><div class="ask-body solo">${goneHtml()}<div class="ask-row ask-acts"></div></div></div>`;
  }).join("");
  out.querySelectorAll(".ask-q").forEach(el => {
    const k = list[+el.dataset.i];
    actions(el.querySelector(".ask-acts"), k, { link: got.has(k), gone: !got.has(k), done: w => {
      el.remove(); SH.toast(T(`ask_${w}_ok`));
      const jump = SH.view.querySelector(".ask-jump"), n = tickets().length;
      if (n) { if (jump) jump.textContent = `${T("ask_mine")} (${num(n)})`; sec.querySelector("h2").focus({ preventScroll: true }); }
      else { jump?.remove(); sec.hidden = true; SH.view.querySelector("#ask-in")?.focus({ preventScroll: true }); }
    } });
  });
}

/* #/ask/t/<ticket> */
async function renderTicket(k) {
  const v = SH.view, just = arrived === k; arrived = "";
  v.innerHTML = `<div class="ask enter"><a class="back" href="#/ask">${SH.icon("back", "ic-dir")}${t("ask_title")}</a>
    <h1 tabindex="-1">${t(just ? "ask_arrived" : "ask_yours")}</h1>
    ${just ? `<p class="sub">${t("ask_arrived_note")}</p>` : ""}
    <div class="ask-link"><label for="ask-url">${t("ask_link")}</label>
      <div class="ask-row"><input id="ask-url" type="text" dir="ltr" readonly value="${esc(ticketUrl(k))}"><button class="btn${just ? " primary" : ""}" type="button" data-copy>${t("ask_copy")}</button></div>
      <p>${t("ask_link_note")}</p><div data-keep></div></div>
    <div class="ask-sec" data-one aria-live="polite"></div>
    <p class="ask-foot"><a class="btn" href="#/ask">${t("ask_new")}</a></p></div>`;
  const root = v.querySelector(".ask"), $ = s => root.querySelector(s), one = $("[data-one]"), url = $("#ask-url"), slot = $("[data-keep]");
  if (just) $("h1").focus({ preventScroll: true });
  $("[data-copy]").onclick = () => copy(url.value, url);
  url.onfocus = () => url.select();
  const refused = () => { slot.innerHTML = `<p class="bad" role="alert">${t("ask_keep_fail")}</p>`; };
  if (MEM && tickets().includes(k)) refused();
  let x = null;
  const keeper = () => {
    if (!x || tickets().includes(k)) return;
    slot.innerHTML = `<button class="btn" type="button">${t("ask_keep")}</button>`;
    slot.firstChild.onclick = () => {
      if (!keep(k)) return refused();
      slot.innerHTML = ""; SH.toast(T("ask_kept")); acts(); url.focus({ preventScroll: true });
    };
  };
  const acts = () => {
    const row = one.querySelector(".ask-acts"); if (!row) return;
    actions(row, k, { gone: !x, done: w => {
      SH.toast(T(`ask_${w}_ok`));
      if (w === "del") { $(".ask-link").remove(); one.innerHTML = `<p class="ask-found">${t("ask_del_ok")}</p>`; $("h1").focus({ preventScroll: true }); }
      else { slot.innerHTML = ""; keeper(); acts(); $("h1").focus({ preventScroll: true }); }
    } });
  };
  const load = async () => {
    one.innerHTML = `<p class="ask-found">${t("ask_one_load")}</p>`;
    try { x = (await fetchMine([k])).get(k) || null; } catch {
      if (!root.isConnected) return;
      one.innerHTML = `<p class="ask-found">${t("ask_mine_fail")}</p><div class="ask-row ask-acts"><button class="btn" type="button">${t("ask_retry")}</button></div>`;
      one.querySelector("button").onclick = load;
      return;
    }
    if (!root.isConnected) return;
    one.innerHTML = `<div class="ask-q"><div class="ask-body solo">${x ? `<p class="ask-st ${statusOf(x)}" style="margin:0 0 8px">${t("ask_st_" + statusOf(x))}</p>${bodyHtml(x)}` : goneHtml()}<div class="ask-row ask-acts"></div></div></div>`;
    if (!x) $(".ask-link").hidden = true;
    keeper(); acts();
  };
  load();
}

/* ---------- #/answered ---------- */
async function renderAnswered(id) {
  const v = SH.view, one = id != null;
  v.innerHTML = `<div class="ask enter">${one ? `<a class="back" href="#/answered">${SH.icon("back", "ic-dir")}${t("ans_back")}</a>` : `<h1>${t("ans_title")}</h1><p class="sub">${t("ans_intro")}</p>`}
    <div data-out aria-busy="true"><p class="ask-empty" role="status">${t("ans_load")}</p></div></div>`;
  const root = v.querySelector(".ask"), out = root.querySelector("[data-out]");
  let items;
  try { items = await published(); } catch { /* said below */ }
  if (!root.isConnected) return;
  out.removeAttribute("aria-busy");
  if (!items) {
    out.innerHTML = `<div class="ask-empty" role="status"><p>${t("ans_fail")}</p><button class="btn" type="button">${t("ask_retry")}</button></div>`;
    out.querySelector("button").onclick = () => renderAnswered(id);
    return;
  }
  const row = x => `${catName(x.c) ? `<span class="tag">${esc(catName(x.c))}</span>` : ""}${date(x.at) ? `<span class="${catName(x.c) ? "sep" : ""}">${esc(date(x.at))}</span>` : ""}`;
  if (one) {
    const x = items.find(i => String(i.id) === id);
    if (!x) { out.innerHTML = `<p class="ask-empty" role="status">${t("ans_missing")}</p>`; return; }
    document.title = `${x.q} · ${T("appName")}`;
    out.innerHTML = `<article class="doc"><div class="kicker">${row(x)}</div><h1 class="ask-text" dir="auto">${esc(x.q)}</h1><h2>${t("ask_answer")}</h2><p class="answer" dir="auto">${esc(x.a)}</p>
      <div class="acts"><button class="btn" type="button">${SH.icon("share")}${t("share")}</button></div></article>`;
    out.querySelector("button").onclick = () => SH.share(x.q, location.href);
    return;
  }
  out.innerHTML = items.length ? `<div class="list">${items.map(x => `<a class="card" href="#/answered/${encodeURIComponent(x.id)}"><h3 dir="auto">${esc(x.q)}</h3><p dir="auto">${esc(x.a)}</p><div class="row">${row(x)}</div></a>`).join("")}</div>`
    : `<div class="ask-empty"><p>${t("ans_empty")}</p><a class="btn" href="#/ask">${t("ans_write")}</a></div>`;
}

/* ---------- registration ---------- */
const plain = s => { try { return decodeURIComponent(s); } catch { return s; } };
SH.routes.ask = { tab: "tools", render(parts) {
  css(); document.title = `${T("ask_title")} · ${T("appName")}`;
  parts[0] === "t" && parts[1] ? renderTicket(plain(parts[1])) : renderAsk();
} };
SH.routes.answered = { tab: "tools", render(parts) {
  css(); document.title = `${T("ans_title")} · ${T("appName")}`;
  renderAnswered(parts[0] ? plain(parts[0]) : null);
} };
SH.tools.push(
  { href: "#/ask", get title() { return T("ask_title"); }, get desc() { return T("ask_tool"); } },
  { href: "#/answered", get title() { return T("ans_title"); }, get desc() { return T("ans_tool"); } },
);
SH.hooks.home.push(state => {
  if (state.mode === "sheikh" || state.q) return;
  const anchor = SH.view.querySelector(".chips") || SH.view.querySelector(".searchbar");
  if (!anchor) return;
  css();
  anchor.insertAdjacentHTML("afterend", `<div class="ask-home"><a href="#/ask"><b>${t("ask_title")}</b><span>${t("ask_home")}</span></a></div>`);
  const box = SH.view.querySelector(".ask-home");
  published().then(l => { if (l.length && box.isConnected) box.insertAdjacentHTML("beforeend", `<a href="#/answered">${t("ans_home")} (${num(l.length)})</a>`); }).catch(() => { /* no published list, no link */ });
});
})();
