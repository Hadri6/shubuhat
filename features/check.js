/* features/check.js: كاشف الاقتباس (#/check)
   #/check                    paste a verse, a comment or a reference -> the true wording, what was cut, changed or added, and the context
   #/check/q/4/157            one verse in its context (also #/check/b/jo/10/30); every citation on an entry page links here
   Matching is in features/quote.js. Texts: data/scripture/ (scripts/build_feature_check.py), loaded on first use only. */
(() => {
"use strict";
const SH = window.SH, Q = window.SHQ;
if (!SH || !Q) return;
const defaults = o => { const cur = SH._S || SH.strings({}); if (cur && typeof cur === "object") { for (const k in o) if (!(k in cur)) cur[k] = o[k]; } else SH.strings(o); };
defaults({
  chk_title: "كاشف الاقتباس",
  chk_intro: "الصق آية أو عدداً أو تعليقاً كاملاً، فترى النص الصحيح وما قبله وما بعده، والشبهات التي ورد فيها",
  chk_lang_note: "الكاشف يقارن بالنص العربي وحده. إن لم يكن معك النص العربي فاكتب المرجع، مثل النساء ١٥٧ أو يوحنا ١٠:٣٠",
  chk_label: "النص أو المرجع",
  chk_ph: "مثال: لا تقربوا الصلاة، أو النساء ١٥٧، أو يوحنا ١٠:٣٠",
  chk_go: "اكشف",
  chk_clear: "مسح",
  chk_try: "جرّب",
  chk_loading_q: "نبحث في القرآن الكريم",
  chk_loading_b: "نبحث في الكتاب المقدس",
  chk_fail: "تعذّر تحميل النصوص. تأكد من الاتصال ثم أعد المحاولة",
  chk_none: "لم نجد هذا النص في القرآن الكريم ولا في ترجمة فاندايك",
  chk_none_note: "قد يكون حديثاً أو كلاماً منقولاً بالمعنى، أو نصاً من ترجمة أخرى للكتاب المقدس. جرّب كلمات أقل من وسط الاقتباس",
  chk_also_b: "ابحث في الكتاب المقدس أيضاً",
  chk_ok: "مطابق للنص كاملاً",
  chk_ok_multi: "مطابق للنص",
  chk_part: "اللفظ صحيح، وهو جزء من نص أطول",
  chk_diff: "في اللفظ اختلاف عن النص",
  chk_part_note: "الكلمات المظللة لم يذكرها الاقتباس",
  chk_wrote: "في الاقتباس",
  chk_true: "في النص",
  chk_nothing: "غير موجود",
  chk_same: "بهذا اللفظ أيضاً في",
  chk_before: "ما قبله",
  chk_after: "ما بعده",
  chk_more_before: "اعرض ما قبله",
  chk_more_after: "اعرض ما بعده",
  chk_context: "السياق",
  chk_doubts: "شبهات ورد فيها هذا النص",
  chk_all_doubts: "كل الشبهات والمقاطع",
  chk_quran: "القرآن الكريم",
  chk_bible: "الكتاب المقدس · ترجمة فاندايك",
  chk_ref_wrong: "المرجع المكتوب ({0}) غير موضع هذا النص",
  chk_read: "اقرأ السياق",
  chk_copy: "نسخ النص الصحيح",
  chk_copied: "نُسخ النص",
  chk_new: "كشف نص آخر",
  chk_no_verse: "لا يوجد نص بهذا الرقم",
});
const T = (k, ...a) => SH.T(k, ...a), esc = s => SH.esc(s), num = n => SH.num(n), S = () => SH.search;

let css = () => {
  css = () => {};
  const st = document.createElement("style");
  st.textContent = `
:root { --chk-diff: #9a3324; }
@media (prefers-color-scheme: dark) { :root { --chk-diff: #e79a8b; } }
.chk { max-width: 760px; margin: 24px auto 0; }
.chk h1 { font-size: 24px; font-weight: 600; margin: 0 0 8px; }
.chk h2 { font-size: 18px; font-weight: 500; margin: 32px 0 8px; }
.chk .sub { color: var(--text-2); margin: 0 0 16px; max-width: 60ch; }
.chk label { display: block; font-size: 15px; margin-bottom: 4px; }
.chk textarea { display: block; width: 100%; box-sizing: border-box; min-height: 112px; resize: vertical; padding: 12px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-card); background: var(--surface); color: var(--text); font: 400 17px/1.8 var(--ui); }
.chk textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.chk-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; align-items: center; }
.chk-try { color: var(--text-2); font-size: 14px; }
.chk-hit { margin-top: 24px; border: 1px solid var(--line); border-radius: var(--r-panel); background: var(--surface); padding: 20px; }
.chk-hit > header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; margin-bottom: 12px; }
.chk-hit h2 { margin: 0; font-size: 18px; font-weight: 600; }
.chk-src { color: var(--text-2); font-size: 14px; }
.chk-state { margin: 0 0 12px; font-weight: 500; color: var(--accent-ink); }
.chk-state.diff { color: var(--chk-diff); }
.chk-text { margin: 0; padding: 16px 20px; border-radius: var(--r-card); background: var(--bg); font-family: var(--read); font-size: 20px; line-height: 2; }
.chk-text.q { background: var(--quran-paper); font-family: var(--quran); font-size: 24px; line-height: 2.2; }
.chk-text .out { background: linear-gradient(transparent 22%, var(--accent-soft) 22% 82%, transparent 82%); }
.chk-text .alt, .chk-text .gap { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 8px; text-decoration-color: var(--chk-diff); }
.chk-text .no { color: var(--muted); font-size: .7em; font-family: var(--ui); margin-inline: 4px; }
.chk-note { color: var(--text-2); font-size: 14px; margin: 8px 0 0; }
.chk-diffs { width: 100%; border-collapse: collapse; margin: 16px 0 0; table-layout: fixed; }
.chk-diffs th { text-align: start; font-weight: 500; font-size: 14px; color: var(--text-2); padding: 4px 0 4px 8px; }
.chk-diffs td { padding: 8px 0 8px 8px; border-top: 1px solid var(--line); font-family: var(--read); font-size: 18px; overflow-wrap: anywhere; }
.chk-diffs td.nil { font-family: var(--ui); font-size: 14px; color: var(--muted); }
.chk-ctx { margin-top: 16px; }
.chk-ctx summary { cursor: pointer; font-weight: 500; }
.chk-ctx .v { margin: 0; padding: 8px 0; font-family: var(--read); font-size: 18px; line-height: 1.9; color: var(--text-2); }
.chk-ctx.q .v { font-family: var(--quran); font-size: 21px; line-height: 2.1; }
.chk-ctx .v.me { color: var(--text); background: var(--accent-soft); border-radius: var(--r-ctrl); padding: 8px 12px; margin-inline: -12px; }
.chk-ctx .v .no { font-family: var(--ui); font-size: 13px; color: var(--muted); margin-inline-end: 8px; }
.chk-ctx .btn { margin: 8px 0; }
.chk-link { white-space: nowrap; }
.chk-doubts { margin-top: 16px; }
.chk-doubts .list { margin-top: 8px; }
.chk-doubts .all { display: inline-block; margin-top: 12px; }
@media (max-width: 860px) { .chk-hit { padding: 16px; } .chk .btn, .chk-ctx summary { min-block-size: 44px; } .chk-ctx summary { padding-block: 8px; } .chk-doubts .all, .chk-link { display: inline-block; padding-block: 12px; } }`;
  document.head.append(st);
};

/* ---------- texts, loaded on first use ---------- */
const once = f => { let p; return () => p ||= f().catch(e => { p = null; throw e; }); };
const get = async (f, tries = 3) => {
  try { const r = await fetch("data/scripture/" + f); if (!r.ok) throw new Error(f + " " + r.status); return await r.json(); }
  catch (e) { if (tries < 2) throw e; await new Promise(r => setTimeout(r, 400)); return get(f, tries - 1); }
};
const quran = once(() => get("quran.json"));
const books = once(() => get("books.json").then(j => j.books));
const BOOK = new Map();
const book = c => { if (!BOOK.has(c)) BOOK.set(c, get(`b/${c}.json`).catch(e => { BOOK.delete(c); throw e; })); return BOOK.get(c); };
const qCorpus = once(async () => {
  const d = await quran(), l = [];
  d.v.forEach((s, i) => s.forEach((a, j) => l.push([`q/${i + 1}/${j + 1}`, a[1]])));
  return Q.corpus(l, "q");
});
const bCorpus = once(async () => {
  const bs = await books(), all = [], l = [], queue = bs.map((b, i) => [b[0], i]);
  // six at a time: phones and small servers drop a burst of 66 requests
  await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = queue.shift());) all[j[1]] = await book(j[0]); }));
  all.forEach((chs, b) => chs.forEach((ch, i) => ch.forEach((t, j) => t && l.push([`b/${bs[b][0]}/${i + 1}/${j + 1}`, t]))));
  return Q.corpus(l, "b");
});
const evidence = once(() => fetch("data/evidence.json").then(r => r.ok ? r.json() : { refs: {} }));

/* one surah or chapter: [[key, text shown, simple text], ...] */
async function chapter(key) {
  const p = key.split("/");
  if (p[0] === "q") { const s = (await quran()).v[p[1] - 1]; return s ? s.map((a, i) => [`q/${p[1]}/${i + 1}`, a[0], a[1]]) : []; }
  if (!(await books()).some(b => b[0] === p[1])) return [];
  const c = (await book(p[1]))[p[2] - 1];
  return c ? c.map((t, i) => [`b/${p[1]}/${p[2]}/${i + 1}`, t, t]).filter(v => v[1]) : [];
}
const last = key => +key.split("/").pop();
const place = key => key.split("/").slice(0, -1).join("/");
function label(keys) {
  const a = S().keyLabel ? S().keyLabel(keys[0]) : name(keys[0]), z = keys[keys.length - 1];
  return keys.length < 2 ? a : place(z) === place(keys[0]) ? `${a}–${num(last(z))}` : `${a} – ${name(z)}`;
}
function name(key) {
  const p = key.split("/");
  return p[0] === "q" ? `${S().surahName(+p[1])} ${num(+p[2])}` : `${S().bookName(p[1])} ${num(+p[2])}:${num(+p[3])}`;
}

/* ---------- the page ---------- */
const SAMPLES = ["لا تقربوا الصلاة", "ولا تقتلوا النفس التي حرم الله", "ليس الله إنساناً فيكذب", "أما أعدائي فأتوا بهم إلى هنا واذبحوهم قدامي"];
let typed = "";
SH.routes.check = {
  tab: "tools",
  render(parts, params) {
    css();
    const p = parts.filter(Boolean), v = SH.view;
    const key = (p[0] === "q" && p.length === 3) || (p[0] === "b" && p.length === 4) ? p.join("/") : null;
    if (params && params.get && params.get("t")) typed = params.get("t");
    v.innerHTML = `<div class="chk enter"><h1>${esc(T("chk_title"))}</h1>
      ${key ? `<p class="chk-row"><a class="btn" href="#/check">${esc(T("chk_new"))}</a></p>` : `<p class="sub">${esc(T("chk_intro"))}</p>${SH.lang === "ar" ? "" : `<p class="sub">${esc(T("chk_lang_note"))}</p>`}
      <form><label for="chk-in">${esc(T("chk_label"))}</label>
        <textarea id="chk-in" dir="auto" maxlength="4000" placeholder="${esc(T("chk_ph"))}">${esc(typed)}</textarea>
        <div class="chk-row"><button class="btn primary" type="submit">${esc(T("chk_go"))}</button><button class="btn" type="reset">${esc(T("chk_clear"))}</button></div>
        <div class="chk-row"><span class="chk-try">${esc(T("chk_try"))}</span>${SAMPLES.map(s => `<button class="chip" type="button" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      </form>`}
      <div class="chk-out" aria-live="polite"></div></div>`;
    const out = v.querySelector(".chk-out");
    if (key) return void single(key, out).catch(() => fail(out));
    const form = v.querySelector("form"), box = v.querySelector("textarea");
    const go = () => { typed = box.value; run(box.value, out); };
    form.addEventListener("submit", e => { e.preventDefault(); go(); });
    form.addEventListener("reset", e => { e.preventDefault(); typed = box.value = ""; TURN++; out.innerHTML = ""; box.focus(); });
    form.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (b) { box.value = b.dataset.s; go(); } });
    box.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
    if (typed.trim()) go();
  },
};
const fail = out => { out.innerHTML = `<p class="empty">${esc(T("chk_fail"))}</p>`; };
const paint = () => new Promise(r => setTimeout(r, 30));   // let the "searching" line show before the index is built

let TURN = 0;
async function run(text, out, withBible) {
  const turn = ++TURN, on = () => turn === TURN && out.isConnected;
  if (!text.trim()) { out.innerHTML = ""; return; }
  // nothing but a reference
  const ref = text.length < 60 && S().parseRef(text);
  if (ref && (ref.kind === "q" || (ref.kind === "b" && ref.v1)) && Q.words(text.replace(/سوره|سورة|آية|الآية|اية|رقم|إنجيل|انجيل|سفر|رسالة/g, " ")).length <= 4)
    return single(ref.kind === "q" ? `q/${ref.s}/${ref.a}` : `b/${ref.book}/${ref.c}/${ref.v1}`, out).catch(() => on() && fail(out));
  try {
    out.innerHTML = `<p class="empty">${esc(T("chk_loading_q"))}</p>`;
    await paint();
    const qc = await qCorpus();
    if (!on()) return;
    let r = Q.find(text, [qc]);
    const covered = r.hits.reduce((s, h) => s + h.hit, 0) / Math.max(1, r.q.length);
    let bible = false;
    if (withBible || covered < 0.8) {
      out.innerHTML = `<p class="empty">${esc(T("chk_loading_b"))}</p>`;
      await paint();
      const bc = await bCorpus().catch(e => { if (r.hits.length) return null; throw e; });   // the Quran results stand on their own
      if (!on()) return;
      if (bc) { r = Q.find(text, [qc, bc]); bible = true; }
    }
    if (!r.hits.length) {
      out.innerHTML = `<div class="empty"><p>${esc(T("chk_none"))}</p><p class="chk-note">${esc(T("chk_none_note"))}</p></div>`;
      return;
    }
    const claimed = refsIn(text), html = [];
    for (const h of r.hits) html.push(await hitHtml(h, claimed));
    if (!on()) return;
    out.innerHTML = html.join("") + (bible ? "" : `<p class="chk-row"><button class="btn" type="button" data-bible>${esc(T("chk_also_b"))}</button></p>`);
    out.querySelector("[data-bible]")?.addEventListener("click", () => run(text, out, true));
    wire(out);
  } catch (e) { console.error(e); if (on()) fail(out); }
}

/* references written beside the quotation, "(النساء 34)" */
function refsIn(text) {
  const keys = [];
  for (const m of text.matchAll(/((?:[\u0621-\u0652]+\s+){0,2}[\u0621-\u0652]+)\s*[:،]?\s*(?:الآية|آية|اية)?\s*([0-9٠-٩]{1,3}(?:\s*:\s*[0-9٠-٩]{1,3})?)/g)) {
    const w = m[1].split(/\s+/);
    for (let i = 0; i < w.length; i++) {
      const p = S().parseRef(w.slice(i).join(" ") + " " + m[2].replace(/\s/g, ""));
      const k = p && (p.kind === "q" ? `q/${p.s}/${p.a}` : p.kind === "b" && p.v1 ? `b/${p.book}/${p.c}/${p.v1}` : null);
      if (k) { keys.push(k); break; }
    }
  }
  return keys;
}

async function hitHtml(h, claimed) {
  const isQ = h.corpus === "q", part = h.before || h.after || h.verses.some(v => v.words.some(w => w.s === "out"));
  const state = h.diffs.length ? "chk_diff" : part ? "chk_part" : h.keys.length > 1 ? "chk_ok_multi" : "chk_ok";
  const text = [];
  for (const v of h.verses) {
    let words = v.words.map(w => [w.raw, w.s]);
    if (isQ) {   // show the mushaf text, keeping the states of the plain words
      const [s, a] = v.key.split("/").slice(1).map(Number), [u, plain] = (await quran()).v[s - 1][a - 1], p = Q.pair(plain, u);
      if (p) { const st = []; p.map.forEach((j, i) => { if (st[j] !== "alt" && st[j] !== "gap") st[j] = v.words[i].s; }); words = p.words.map((w, j) => [w.raw, st[j] || "ok"]); }
    }
    const runs = [];
    for (const [w, s] of words) { const l = runs[runs.length - 1]; l && l[1] === s ? l[0].push(w) : runs.push([[w], s]); }
    text.push(runs.map(([w, s]) => s === "ok" ? esc(w.join(" ")) : `<span class="${s}">${esc(w.join(" "))}</span>`).join(" ") + ` <span class="no">${num(last(v.key))}</span>`);
  }
  const wrong = claimed.filter(k => k[0] === h.corpus);
  const miss = wrong.length && !wrong.some(k => h.keys.includes(k) || h.also.includes(k)) ? wrong[0] : null;
  const cell = t => t ? `<td lang="ar" dir="rtl">${esc(t)}</td>` : `<td class="nil">${esc(T("chk_nothing"))}</td>`;
  return `<section class="chk-hit" data-keys="${esc(h.keys.join(" "))}">
    <header><h2>${esc(label(h.keys))}</h2><span class="chk-src">${esc(T(isQ ? "chk_quran" : "chk_bible"))}</span></header>
    <p class="chk-state${h.diffs.length ? " diff" : ""}">${esc(T(state))}</p>
    <p class="chk-text${isQ ? " q" : ""}" lang="ar" dir="rtl">${text.join(" ")}</p>
    ${part ? `<p class="chk-note">${esc(T("chk_part_note"))}</p>` : ""}
    ${miss ? `<p class="chk-note">${esc(T("chk_ref_wrong", name(miss)))}</p>` : ""}
    ${h.diffs.length ? `<table class="chk-diffs"><thead><tr><th scope="col">${esc(T("chk_wrote"))}</th><th scope="col">${esc(T("chk_true"))}</th></tr></thead><tbody>${h.diffs.map(d => `<tr>${cell(d.wrote)}${cell(d.text)}</tr>`).join("")}</tbody></table>` : ""}
    ${h.also.length ? `<p class="chk-note">${esc(T("chk_same"))} ${h.also.map(k => `<a class="chk-link" href="#/check/${k}">${esc(name(k))}</a>`).join("، ")}</p>` : ""}
    <div class="chk-row"><button class="btn" type="button" data-copy>${esc(T("chk_copy"))}</button></div>
    <details class="chk-ctx${isQ ? " q" : ""}"><summary>${esc(T("chk_context"))}</summary><div></div></details>
    <div class="chk-doubts"></div></section>`;
}

/* a verse opened by its address */
async function single(key, out) {
  const ch = await chapter(key), i = ch.findIndex(v => v[0] === key);
  if (!out.isConnected) return;
  if (i < 0) { out.innerHTML = `<p class="empty">${esc(T("chk_no_verse"))}</p>`; return; }
  const isQ = key[0] === "q";
  out.innerHTML = `<section class="chk-hit" data-keys="${esc(key)}"><header><h2>${esc(label([key]))}</h2><span class="chk-src">${esc(T(isQ ? "chk_quran" : "chk_bible"))}</span></header>
    <div class="chk-ctx${isQ ? " q" : ""}" data-open></div>
    <div class="chk-row"><button class="btn" type="button" data-copy>${esc(T("chk_copy"))}</button></div><div class="chk-doubts"></div></section>`;
  wire(out);
}

function wire(out) {
  out.querySelectorAll(".chk-hit").forEach(sec => {
    const keys = sec.dataset.keys.split(" "), open = sec.querySelector(".chk-ctx[data-open]"), det = sec.querySelector("details.chk-ctx");
    if (open) context(open, keys);
    if (det) det.addEventListener("toggle", () => { const d = det.querySelector("div"); if (det.open && !d.firstChild) context(d, keys).catch(() => fail(d)); });
    sec.querySelector("[data-copy]")?.addEventListener("click", async () => {
      const t = []; for (const k of keys) t.push((await chapter(k)).find(v => v[0] === k)?.[1] || "");
      const text = `${t.join(" ")}\n${label(keys)}\n${location.href.split("#")[0]}#/check/${keys[0]}`;
      try { await navigator.clipboard.writeText(text); SH.toast(T("chk_copied")); } catch { prompt("", text); }
    });
    doubts(sec.querySelector(".chk-doubts"), keys);
  });
}

/* the verses around the passage, three each way, more on request */
async function context(box, keys) {
  const ch = await chapter(keys[0]), a = ch.findIndex(v => v[0] === keys[0]);
  let b = ch.findIndex(v => v[0] === keys[keys.length - 1]);
  if (b < a) b = ch.length - 1;   // the passage runs into the next chapter
  let lo = Math.max(0, a - 3), hi = Math.min(ch.length - 1, b + 3);
  const draw = () => {
    box.innerHTML = `${lo > 0 ? `<button class="btn" type="button" data-up>${esc(T("chk_more_before"))}</button>` : ""}
      ${ch.slice(lo, hi + 1).map((v, i) => `<p class="v${lo + i >= a && lo + i <= b ? " me" : ""}" lang="ar" dir="rtl"><span class="no">${num(last(v[0]))}</span>${esc(v[1])}</p>`).join("")}
      ${hi < ch.length - 1 ? `<button class="btn" type="button" data-down>${esc(T("chk_more_after"))}</button>` : ""}`;
    box.querySelector("[data-up]")?.addEventListener("click", () => { lo = Math.max(0, lo - 7); draw(); });
    box.querySelector("[data-down]")?.addEventListener("click", () => { hi = Math.min(ch.length - 1, hi + 7); draw(); });
  };
  draw();
}

async function doubts(box, keys) {
  const refs = (await evidence().catch(() => ({ refs: {} }))).refs || {}, by = SH.BYID ? SH.BYID() : {}, seen = new Set(), items = [];
  for (const k of keys) for (const id of refs[k]?.ids || []) if (!seen.has(id) && by[id]) { seen.add(id); items.push(by[id]); }
  if (!items.length || !box.isConnected) return;
  const main = keys.find(k => refs[k]?.ids?.length);
  box.innerHTML = `<h2>${esc(T("chk_doubts"))}</h2><div class="list">${items.slice(0, 4).map(it => SH.card(it)).join("")}</div>
    ${items.length > 4 ? `<a class="all" href="#/ref/${main}">${esc(T("chk_all_doubts"))}</a>` : ""}`;
}

SH.tools.push({ href: "#/check", get title() { return T("chk_title"); }, get desc() { return T("chk_intro"); } });

/* ---------- entry page: "read the context" under every verified citation ---------- */
SH.hooks.detail.push((it, $view) => {
  const s = S(), refs = it.refs || [];
  if (!s || !s.refKey) return;
  css();
  const quran = refs.filter(r => r.type === "quran" && r.text), other = refs.filter(r => r.type !== "quran");
  const add = (els, rs) => els.length === rs.length && els.forEach((b, i) => {
    const r = rs[i], key = r.type === "bible" && !r.ok ? null : s.refKey(r), cite = b.querySelector("cite");
    if (key && cite && !cite.querySelector(".chk-link")) cite.insertAdjacentHTML("beforeend", ` · <a class="chk-link" href="#/check/${key}">${esc(T("chk_read"))}</a>`);
  });
  add([...$view.querySelectorAll(".doc blockquote.verse")], quran);
  add([...$view.querySelectorAll(".doc blockquote.cite-plain")], other);
});
})();
