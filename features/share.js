/* feature: share — «أرسل جواباً يليق بمن تحاوره». Owned by session C3.
   SH.shareItem(it) opens a sheet with five formats (short answer, question+evidence+source, timestamp link,
   calm wording for a researcher, image card). Every word of content comes from the item itself (q/a/p/refs/clips);
   the only fixed text is framing and the closing line with the page link.
   All visible/copied text lives in share_* strings ({name} placeholders) so i18n/<lang>.json can translate it.
   SH.shareKit exposes the same helpers to features/live.js. */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

/* ---------- strings (Arabic defaults; translations override them in i18n/<lang>.json) ---------- */
const L = {
  share_title: "مشاركة", share_close: "إغلاق", share_formats: "صيغة المشاركة",
  share_copy: "نسخ النص", share_send: "مشاركة", share_copied: "نُسخ النص", share_copyFailed: "تعذّر النسخ",
  share_imgSend: "مشاركة الصورة", share_imgSave: "حفظ الصورة", share_imgSaved: "حُفظت الصورة", share_drawing: "جارٍ رسم البطاقة",
  share_f_short: "جواب مختصر", share_f_short_hint: "لواتساب وتيليغرام",
  share_f_evidence: "سؤال ودليل ومصدر", share_f_evidence_hint: "النص كاملاً مع الأدلة",
  share_f_link: "رابط الموضع", share_f_link_hint: "يفتح المقطع عند الدقيقة",
  share_f_calm: "للباحث", share_f_calm_hint: "صياغة هادئة بلا اختصار",
  share_f_card: "بطاقة صورة", share_f_card_hint: "PNG للحفظ أو الإرسال",
  // copied text. {q} question, {a} answer, {time} m:ss, {role} one of share_role_*, {title} video title, {list} joined refs
  share_foot: "خلاصة من فهرس شبهات وردود المستقل",
  share_partial: "الرد في المقطع أكمل",
  share_partialLine: "({text})",
  share_bold: "*{q}*",
  share_role_caller: "ردّ الشيخ في المقطع", share_role_muslim: "جواب الشيخ في المقطع", share_role_sheikh: "طرح الشيخ الإشكال في المقطع",
  share_at: "{role} عند {time}",
  share_colon: "{label}:",
  share_question: "السؤال: {q}", share_issue: "الإشكال: {q}",
  share_answer: "الجواب: {a}", share_issueBody: "عرضه: {a}",
  share_evidence: "الأدلة في هذا الحوار:",
  share_byNumber: "ذُكرت بأرقامها ولم يُطابَق نصها: {list}",
  share_evidenceOther: "أدلة ذُكرت في حوارات أخرى عن المسألة نفسها:", share_otherLine: "• {ref}: {url}",
  share_quranLine: "• ﴿{text}﴾ [{ref}]", share_refLine: "• {ref}", share_refQuote: "• {ref}: «{text}»",
  share_source: "المصدر: {title}", share_sourceAt: "المصدر: {title}، عند {time}",
  share_about: "حول: {q}", share_point: "- {text}",
  share_texts: "النصوص المذكورة: {list}", share_listSep: "، ",
  share_listen: "للاستماع إلى الحوار في سياقه",
  share_caveat: "الخلاصة مأخوذة من تفريغ المقطع، والمرجع كلام الشيخ في المقطع نفسه",
  share_cardText: "{q}\n{url}",
};
const S = SH.strings({});                       // the live strings table (returned by Object.assign)
for (const k in L) if (!(k in S)) S[k] = L[k];  // never overwrite a translation boot may have loaded first
const tt = (k, v) => {
  let s = SH.T ? SH.T(k) : S[k]; if (s === k || s == null) s = L[k] ?? k;
  return v ? String(s).replace(/\{(\w+)\}/g, (m, n) => (v[n] ?? m)) : s;
};

/* ---------- helpers shared with live.js ---------- */
const lang = () => SH.lang || document.documentElement.lang || "ar";
const rtl = () => (document.documentElement.dir || "rtl") === "rtl";
const txt = it => (typeof SH.itemText === "function" && SH.itemText(it)) || it;   // translated q/a/p when the core offers it
const base = () => location.origin + location.pathname.replace(/index\.html$/, "");
const pageUrl = it => (typeof SH.itemUrl === "function" ? SH.itemUrl(it) : `${base()}#/s/${it.id}`);
const src = it => (it.clips || [])[0] || null;            // clips[0] = the clip the summary was written from
const ytUrl = c => c ? `https://youtu.be/${c.v}${c.t ? `?t=${c.t}` : ""}` : "";
const vidTitle = c => (c && SH.VIDS[c.v] ? SH.VIDS[c.v][0] : "");
const flat = s => String(s || "").replace(/\s+/g, " ").trim();
const sentences = s => flat(s).split(/(?<=[.!؟?।۔])\s+|(?<=[。！？])\s*/).filter(Boolean);
const trim = (s, max) => {
  s = flat(s); if (s.length <= max) return s;
  const cut = s.slice(0, max - 1), i = cut.lastIndexOf(" ");
  return (i > max * .6 ? cut.slice(0, i) : cut).replace(/[\s،,؛:.]+$/, "") + "…";
};
// first sentence, plus the second when both fit
const shortA = (it, max = 320) => {
  const ss = sentences(txt(it).a); let out = ss[0] || "";
  if (ss[1] && (out + " " + ss[1]).length <= max) out += (/[。！？]$/.test(out) ? "" : " ") + ss[1];
  return trim(out, max);
};
// harakat, tatweel and Quranic marks go; madda/hamza stay so «آل عمران» keeps its alef
const noTashkeel = s => String(s || "").normalize("NFC").replace(/[ً-ْـٰۖ-ۭ]/g, "").normalize("NFC");
const surah = r => noTashkeel(r.surahName).replace(/^سورة\s*/, "").trim();
/* Evidence. Only refs[:pr] (SH.sourceRefs) were cited in the dialogue the summary comes from (clips[0]); the rest were
   cited in other dialogues of the same entry and are shared only with their own citation point (SH.refSources).
   Text is shown only when it was matched: Quran resolved to an ayah, Bible text matched to the sheikh's words (m !== 0),
   or the quote of a non-scripture source. A Bible verse found by its number only (m === 0), an unverified one (!ok)
   and Quran-like refs that never resolved keep their reference and lose their text. */
const sourceRefs = it => (typeof SH.sourceRefs === "function" ? SH.sourceRefs(it) : (it.refs || []).slice(0, it.pr ?? 0)) || [];
const otherRefs = it => { const own = new Set(sourceRefs(it)); return (it.refs || []).filter(r => !own.has(r)); };
const refSources = r => (typeof SH.refSources === "function" ? SH.refSources(r) : r.src) || [];
function refList(refs) {
  const out = [], seen = new Set();
  for (const r of refs || []) {
    let x = null;
    if (r.type === "quran") { if (r.text) x = { label: `${surah(r)}: ${r.ayah}`, text: r.text, kind: "quran", matched: true }; }
    else if (r.type === "bible") { if (r.ref) x = r.ok && r.m !== 0 ? { label: r.ref, text: r.text, kind: "bible", matched: true } : { label: r.ref, text: "", kind: "bible", matched: false }; }
    else if (r.ref) {
      const quranLike = /^[\u0600-\u06FF]/.test(r.type || "") || /quran|قر/i.test(r.type || "");
      x = { label: flat(r.ref), text: quranLike ? "" : flat(r.quote), kind: "other", matched: !quranLike };
    }
    if (x && !seen.has(x.label)) { seen.add(x.label); x.r = r; out.push(x); }
  }
  return out;
}
const refLabels = it => refList(sourceRefs(it)).map(r => r.label);          // the source dialogue's references only
const otherLabels = it => refList(otherRefs(it)).map(r => r.label);
const role = it => tt(`share_role_${SH.modeOf(it)}`);
const roleAt = (it, c, r = role(it)) => c && c.t ? tt("share_at", { role: r, time: SH.fmtTime(c.t) }) : r;
const partialLine = () => tt("share_partialLine", { text: tt("share_partial") });
const close = it => `${tt("share_foot")}\n${pageUrl(it)}`;
const join = parts => parts.filter(p => p !== null && p !== undefined && p !== false).join("\n").replace(/\n{3,}/g, "\n\n").trim();

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  const ta = document.createElement("textarea");
  ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0;inset:0";
  document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { /* none */ }
  ta.remove(); return ok;
}

/* ---------- the five formats ---------- */
const FORMATS = [
  { id: "short", text: it => {
    const c = src(it), x = txt(it);
    return join([tt("share_bold", { q: flat(x.q) }), "", shortA(it), it.partial ? partialLine() : null, "",
      c ? `${tt("share_colon", { label: roleAt(it, c) })}\n${ytUrl(c)}` : null, "", close(it)]);
  } },
  { id: "evidence", text: it => {
    const c = src(it), x = txt(it), sh = SH.modeOf(it) === "sheikh", own = refList(sourceRefs(it));
    const matched = own.filter(r => r.matched).slice(0, 5), byNum = own.filter(r => !r.matched).slice(0, 6);
    // other dialogues: only references that carry their own citation point, linked there
    const others = refList(otherRefs(it)).map(r => ({ ...r, at: refSources(r.r)[0] })).filter(r => r.at).slice(0, 3);
    const line = r => r.kind === "quran" ? tt("share_quranLine", { text: r.text, ref: r.label })
      : r.text ? tt("share_refQuote", { ref: r.label, text: trim(r.text, 220) }) : tt("share_refLine", { ref: r.label });
    const title = vidTitle(c) || (c ? c.v : "");
    return join([tt(sh ? "share_issue" : "share_question", { q: flat(x.q) }), "",
      tt(sh ? "share_issueBody" : "share_answer", { a: flat(x.a) }), it.partial ? partialLine() : null,
      matched.length || byNum.length ? "\n" + tt("share_evidence") : null,
      matched.length ? matched.map(line).join("\n") : null,
      byNum.length ? tt("share_byNumber", { list: byNum.map(r => r.label).join(tt("share_listSep")) }) : null, "",
      c ? `${c.t ? tt("share_sourceAt", { title, time: SH.fmtTime(c.t) }) : tt("share_source", { title })}\n${ytUrl(c)}` : null,
      others.length ? "\n" + tt("share_evidenceOther") + "\n" + others.map(r => tt("share_otherLine", { ref: r.label, url: ytUrl(r.at) })).join("\n") : null,
      "", close(it)]);
  } },
  { id: "link", text: it => {
    const c = src(it);
    return join([flat(txt(it).q), c ? `${tt("share_colon", { label: roleAt(it, c) })}\n${ytUrl(c)}` : null, "", close(it)]);
  } },
  { id: "calm", text: it => {
    const c = src(it), x = txt(it), labels = refLabels(it).slice(0, 6);
    return join([tt("share_about", { q: flat(x.q) }), "", flat(x.a), it.partial ? partialLine() : null,
      (x.p || []).length ? "\n" + x.p.map(p => tt("share_point", { text: flat(p) })).join("\n") : null,
      labels.length ? "\n" + tt("share_texts", { list: labels.join(tt("share_listSep")) }) : null, "",
      c ? `${tt("share_colon", { label: roleAt(it, c, tt("share_listen")) })}\n${ytUrl(c)}` : null, "",
      tt("share_caveat"), close(it)]);
  } },
  { id: "card", card: true },
];

/* ---------- image card (Canvas, 1080×1350) ----------
   Layout follows the UI direction (RTL for Arabic/Urdu, LTR otherwise); every text block is drawn in its own
   direction, so an Arabic answer stays right-aligned on an English card. Font stacks fall back to system fonts
   that cover Devanagari, Bengali and CJK. */
const INK = { bg: "#f6f3ec", text: "#2b261c", text2: "#5d5546", muted: "#8a8172", accent: "#1d5a47", line: "rgba(43,38,28,.14)" };
const FALLBACK = "'Noto Sans', 'Segoe UI', 'Nirmala UI', 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', 'Hiragino Sans', system-ui, sans-serif";
const UI = `'IBM Plex Sans Arabic', ${FALLBACK}`;
const READ = `Amiri, 'Noto Naskh Arabic', ${FALLBACK}`;
const RTL_RE = /[֐-ࣿיִ-﷿ﹰ-﻿]/, LTR_RE = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿऀ-෿぀-ヿ㐀-鿿가-힯]/;
const dirOf = s => { for (const ch of String(s || "")) { if (RTL_RE.test(ch)) return "rtl"; if (LTR_RE.test(ch)) return "ltr"; } return rtl() ? "rtl" : "ltr"; };
async function fontsReady(sample) {
  try {
    await Promise.race([Promise.all([
      document.fonts.load(`600 56px ${UI}`, sample), document.fonts.load(`400 30px ${UI}`, sample),
      document.fonts.load(`400 40px ${READ}`, sample)]), new Promise(r => setTimeout(r, 2500))]);
  } catch { /* draw with fallbacks */ }
}
// words for wrapping: Intl.Segmenter handles languages without spaces (Chinese); spaces elsewhere
function tokens(text) {
  text = flat(text);
  if (window.Intl?.Segmenter && /[\u3040-\u30FF\u3400-\u9FFF]/.test(text))
    return [...new Intl.Segmenter(lang(), { granularity: "word" }).segment(text)].map(x => /^\s+$/.test(x.segment) ? " " : x.segment);
  return text.split(" ").flatMap((w, i) => (i ? [" ", w] : [w]));
}
function wrap(ctx, text, width) {
  const lines = []; let cur = "";
  for (const t of tokens(text)) {
    const next = cur + t;
    if (!cur.trim() || ctx.measureText(next.trimEnd()).width <= width) { cur = next; continue; }
    lines.push(cur.trim()); cur = t === " " ? "" : t;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
function clampLines(ctx, lines, n, width) {
  if (lines.length <= n) return lines;
  const out = lines.slice(0, n); let last = out[n - 1];
  while (last && ctx.measureText(last + "…").width > width) last = last.slice(0, -1);
  out[n - 1] = last.replace(/[\s،,؛:.]+$/, "") + "…"; return out;
}
async function drawCard(it) {
  const x = txt(it);
  await fontsReady(`${x.q.slice(0, 12)} ${tt("share_foot").slice(0, 12)} ١٢٣ abc`);
  const W = 1080, H = 1350, P = 88, inner = W - 2 * P, R = rtl();
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  // start/end in the card's layout direction; a block written in the other direction aligns to its own start
  const put = (s, y, { end = false, dir } = {}) => {
    const d = dir || dirOf(s), startRight = end ? !R : (dir ? d === "rtl" : R);
    ctx.direction = d; ctx.textAlign = startRight ? "right" : "left"; ctx.fillText(s, startRight ? W - P : P, y);
  };
  const c = src(it);
  // header: name, line under it, section on the other side
  ctx.fillStyle = INK.text; ctx.font = `600 34px ${UI}`; put(SH.T("appName"), P + 34);
  ctx.fillStyle = INK.muted; ctx.font = `400 26px ${UI}`; put(SH.T("appSub"), P + 76);
  put(SH.CAT[it.c]?.name || "", P + 34, { end: true });
  ctx.fillStyle = INK.line; ctx.fillRect(P, P + 112, inner, 2);
  // question: shrink until it fits in four lines, clamp at five
  const qd = dirOf(x.q);
  let y = P + 112 + 96, qs = 58, ql;
  for (;; qs -= 4) { ctx.font = `600 ${qs}px ${UI}`; ctx.direction = qd; ql = wrap(ctx, x.q, inner); if (ql.length <= 4 || qs <= 42) break; }
  ql = clampLines(ctx, ql, 5, inner);
  ctx.fillStyle = INK.text;
  for (const l of ql) { put(l, y, { dir: qd }); y += Math.round(qs * 1.45); }
  y += 8; ctx.fillStyle = INK.accent; ctx.fillRect(qd === "rtl" ? W - P - 56 : P, y, 56, 4); y += 72;
  // answer: as much of the opening as fits above the footer
  const footTop = H - P - 150, refs = refLabels(it).slice(0, 3);
  const bottom = footTop - (refs.length ? 72 : 24) - (it.partial ? 56 : 0);
  const answer = shortA(it, 300), ad = dirOf(answer), face = ad === "rtl" ? READ : UI;
  let as = 44, al, lh;
  for (;; as -= 2) {
    ctx.font = `400 ${as}px ${face}`; ctx.direction = ad; lh = Math.round(as * 1.75); al = wrap(ctx, answer, inner);
    if (y + (al.length - 1) * lh <= bottom || as <= 34) break;
  }
  al = clampLines(ctx, al, Math.max(1, Math.floor((bottom - y) / lh) + 1), inner);
  ctx.fillStyle = INK.text;
  for (const l of al) { put(l, y, { dir: ad }); y += lh; }
  if (it.partial) { ctx.font = `400 28px ${UI}`; ctx.fillStyle = INK.muted; put(partialLine(), y + 4); y += 56; }
  if (refs.length) { ctx.font = `500 30px ${UI}`; ctx.fillStyle = INK.accent; put(trim(refs.join(" · "), 70), Math.min(y + 24, footTop - 28), { dir: "rtl" }); }
  // footer: where to hear it, then the closing line; the site address sits on the far side
  ctx.fillStyle = INK.line; ctx.fillRect(P, footTop, inner, 2);
  ctx.font = `500 30px ${UI}`; ctx.fillStyle = INK.text2;
  if (c) put(roleAt(it, c), footTop + 62);
  ctx.font = `400 26px ${UI}`; ctx.fillStyle = INK.muted; put(tt("share_foot"), footTop + 112);
  ctx.font = `500 26px ${UI}`; ctx.fillStyle = INK.accent;
  put(pageUrl(it).replace(/^https?:\/\//, "").replace(/\/(q\/[^/]+\/?)?(#.*)?$/, ""), footTop + 112, { end: true, dir: "ltr" });
  return cv;
}
const toBlob = cv => new Promise(r => cv.toBlob(r, "image/png"));

/* ---------- sheet ---------- */
const CSS = `
.shx { border: 0; padding: 0; background: transparent; max-width: 720px; width: calc(100% - 32px); max-height: calc(100dvh - 48px); color: var(--text); }
.shx::backdrop { background: rgba(22, 22, 20, .45); }
.shx-in { background: var(--surface); border: 1px solid var(--line-strong); border-radius: var(--r-panel); padding: 20px 24px 24px; display: flex; flex-direction: column; gap: 16px; max-height: calc(100dvh - 48px); }
.shx-hd { display: flex; align-items: start; gap: 12px; }
.shx-hd > div { flex: 1; min-width: 0; }
.shx-hd h2 { margin: 0; font-size: 18px; font-weight: 500; }
.shx-hd p { margin: 4px 0 0; font-size: 14px; color: var(--text-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; unicode-bidi: plaintext; }
.shx-x { border: 0; background: none; color: var(--muted); width: 40px; height: 40px; margin: -8px; border-radius: var(--r-ctrl); cursor: pointer; display: grid; place-items: center; flex: none; }
.shx-x:hover { background: var(--surface-2); color: var(--text); }
.shx-fmts { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.shx-fmt { text-align: start; border: 1px solid var(--line-strong); background: var(--bg); border-radius: var(--r-ctrl); padding: 8px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 0; line-height: 1.45; transition: background-color .15s var(--ease), border-color .15s var(--ease); }
.shx-fmt b { font-weight: 500; font-size: 14px; }
.shx-fmt span { font-size: 12px; color: var(--muted); }
.shx-fmt:hover { background: var(--surface-2); }
.shx-fmt[aria-checked="true"] { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.shx-prev { flex: 1; min-height: 120px; overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: var(--r-card); }
.shx-prev pre { margin: 0; padding: 16px; white-space: pre-wrap; word-break: break-word; font: 400 15px/1.75 var(--ui); unicode-bidi: plaintext; text-align: start; }
.shx-prev img { display: block; width: auto; max-width: 100%; max-height: 52dvh; margin: 12px auto; border-radius: 8px; border: 1px solid var(--line); }
.shx-prev .wait { padding: 32px 16px; text-align: center; color: var(--muted); font-size: 14px; }
.shx-act { display: flex; gap: 8px; flex-wrap: wrap; }
.shx-act .btn { flex: 1; justify-content: center; height: 44px; min-width: 140px; }
@media (max-width: 640px) {
  .shx { width: 100%; max-width: none; margin: auto 0 0; max-height: 92dvh; }
  .shx-in { border-radius: var(--r-panel) var(--r-panel) 0 0; border-bottom: 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); max-height: 92dvh; }
  .shx-fmts { grid-template-columns: repeat(2, 1fr); }
  .shx-fmt:last-child { grid-column: 1 / -1; }
  .shx-prev pre { font-size: 16px; }
  .shx-fmt { min-height: 52px; }
  .shx-hd p, .shx-fmt b, .shx-fmt span, .shx-prev .wait { font-size: 16px; }
  .shx-x { width: 44px; height: 44px; }
}`;
let styled = false;
const style = () => { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); };
const ICONS = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></symbol>
  <symbol id="i-download" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></symbol>
  <symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></symbol>
  <symbol id="i-chat" viewBox="0 0 24 24"><path d="M5 5h14v10H9l-4 4z"/></symbol>
  <symbol id="i-quote" viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></symbol>
</svg>`;
let iconsIn = false;
const icons = () => { if (iconsIn) return; iconsIn = true; document.body.insertAdjacentHTML("afterbegin", ICONS); };

let dlg = null, cur = null, cardUrl = null, cardFile = null;
function sheet() {
  if (dlg) return dlg;
  style(); icons();
  addEventListener("hashchange", () => { if (dlg.open) dlg.close(); });   // the phone's back button must not leave it over another page
  dlg = document.createElement("dialog"); dlg.className = "shx"; dlg.setAttribute("aria-labelledby", "shx-t");
  dlg.innerHTML = `<div class="shx-in">
    <div class="shx-hd"><div><h2 id="shx-t">${SH.esc(tt("share_title"))}</h2><p id="shx-q"></p></div>
      <button class="shx-x" type="button" aria-label="${SH.esc(tt("share_close"))}">${SH.icon("close")}</button></div>
    <div class="shx-fmts" role="radiogroup" aria-label="${SH.esc(tt("share_formats"))}">${FORMATS.map(f =>
      `<button class="shx-fmt" type="button" role="radio" data-f="${f.id}" aria-checked="false"><b>${SH.esc(tt(`share_f_${f.id}`))}</b><span>${SH.esc(tt(`share_f_${f.id}_hint`))}</span></button>`).join("")}</div>
    <div class="shx-prev" id="shx-prev" tabindex="0" aria-live="polite"></div>
    <div class="shx-act" id="shx-act"></div></div>`;
  document.body.append(dlg);
  dlg.querySelector(".shx-x").onclick = () => dlg.close();
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });   // backdrop
  dlg.addEventListener("close", () => { if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = cardFile = null; });
  const fm = dlg.querySelector(".shx-fmts");
  fm.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) pick(b.dataset.f); });
  fm.addEventListener("keydown", e => {   // arrow keys inside the radio group, following the reading direction
    const ids = FORMATS.map(f => f.id), i = ids.indexOf(localStorage.getItem("share-fmt") || "short");
    const fwd = rtl() ? "ArrowLeft" : "ArrowRight", back = rtl() ? "ArrowRight" : "ArrowLeft";
    const d = { [fwd]: 1, ArrowDown: 1, [back]: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const nx = ids[(i + d + ids.length) % ids.length]; pick(nx); fm.querySelector(`[data-f="${nx}"]`).focus();
  });
  return dlg;
}
const btn = (id, label, ic, primary) => `<button class="btn${primary ? " primary" : ""}" type="button" id="${id}">${SH.icon(ic)}${SH.esc(label)}</button>`;

async function pick(id) {
  const f = FORMATS.find(x => x.id === id) || FORMATS[0], it = cur;
  localStorage.setItem("share-fmt", f.id);
  dlg.querySelectorAll("[data-f]").forEach(b => { const on = b.dataset.f === f.id; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
  const prev = dlg.querySelector("#shx-prev"), act = dlg.querySelector("#shx-act");
  if (!f.card) {
    const text = f.text(it);
    prev.innerHTML = `<pre dir="auto">${SH.esc(text)}</pre>`;
    act.innerHTML = (navigator.share ? btn("shx-send", tt("share_send"), "share", true) : "") + btn("shx-copy", tt("share_copy"), "copy", !navigator.share);
    act.querySelector("#shx-copy").onclick = async () => { SH.toast(await copy(text) ? tt("share_copied") : tt("share_copyFailed")); };
    act.querySelector("#shx-send")?.addEventListener("click", async () => {
      try { await navigator.share({ title: flat(txt(it).q), text }); } catch (e) { if (e.name !== "AbortError") SH.toast(await copy(text) ? tt("share_copied") : tt("share_copyFailed")); }
    });
    return;
  }
  prev.innerHTML = `<div class="wait">${SH.esc(tt("share_drawing"))}</div>`; act.innerHTML = "";
  if (!cardFile || cardFile.name !== `shubuhat-${it.id}.png`) {
    const blob = await toBlob(await drawCard(it));
    if (cur !== it || localStorage.getItem("share-fmt") !== "card") return;   // user moved on while drawing
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardFile = new File([blob], `shubuhat-${it.id}.png`, { type: "image/png" }); cardUrl = URL.createObjectURL(blob);
  }
  prev.innerHTML = `<img src="${cardUrl}" alt="${SH.esc(flat(txt(it).q))}" width="1080" height="1350">`;
  const canFile = !!(navigator.canShare && navigator.canShare({ files: [cardFile] }));
  act.innerHTML = (canFile ? btn("shx-send", tt("share_imgSend"), "share", true) : "") + btn("shx-save", tt("share_imgSave"), "download", !canFile);
  act.querySelector("#shx-save").onclick = () => {
    const a = document.createElement("a"); a.href = cardUrl; a.download = cardFile.name; document.body.append(a); a.click(); a.remove();
    SH.toast(tt("share_imgSaved"));
  };
  act.querySelector("#shx-send")?.addEventListener("click", async () => {
    try { await navigator.share({ files: [cardFile], title: flat(txt(it).q), text: tt("share_cardText", { q: flat(txt(it).q), url: pageUrl(it) }) }); }
    catch (e) { if (e.name !== "AbortError") act.querySelector("#shx-save").click(); }
  });
}

SH.shareItem = it => {
  const d = sheet();
  if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = cardFile = null;   // redraw: language or item text may have changed
  cur = it;
  d.querySelector("#shx-q").textContent = flat(txt(it).q);
  if (!d.open) d.showModal();
  pick(localStorage.getItem("share-fmt") || "short");
  d.querySelector(".shx-fmt[aria-checked='true']")?.focus();
};

SH.shareKit = { tt, txt, lang, rtl, pageUrl, src, ytUrl, vidTitle, flat, trim, shortA, sourceRefs, otherRefs, refSources, refList, refLabels, otherLabels, role, roleAt, partialLine, copy, icons, drawCard, formats: FORMATS };
})();
