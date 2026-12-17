/* feature: share — «أرسل جواباً يليق بمن تحاوره». Owned by session C3.
   SH.shareItem(it) opens a sheet with five formats (short answer, question+evidence+source, timestamp link,
   calm wording for a researcher, image card). Every word comes from the item itself (q/a/p/refs/clips);
   the only fixed text is framing and the closing line with the page link.
   SH.shareKit exposes the same helpers to features/live.js. */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

const FOOT = "خلاصة من فهرس شبهات وردود المستقل";
const PARTIAL = "الرد في المقطع أكمل";
SH.strings({ shareTitle: "مشاركة", shareCopy: "نسخ النص", shareSend: "مشاركة", shareCopied: "نُسخ النص", copyFailed: "تعذّر النسخ",
  shareImgSend: "مشاركة الصورة", shareImgSave: "حفظ الصورة", shareImgSaved: "حُفظت الصورة" });
const T = k => SH.T(k);

/* ---------- helpers shared with live.js ---------- */
const base = () => location.origin + location.pathname.replace(/index\.html$/, "");
const pageUrl = it => (typeof SH.itemUrl === "function" ? SH.itemUrl(it) : `${base()}#/s/${it.id}`);
const src = it => (it.clips || [])[0] || null;            // clips[0] = the clip the summary was written from
const ytUrl = c => c ? `https://youtu.be/${c.v}${c.t ? `?t=${c.t}` : ""}` : "";
const vidTitle = c => (c && SH.VIDS[c.v] ? SH.VIDS[c.v][0] : "");
const flat = s => String(s || "").replace(/\s+/g, " ").trim();
const sentences = s => flat(s).split(/(?<=[.!؟?])\s+/).filter(Boolean);
const trim = (s, max) => {
  s = flat(s); if (s.length <= max) return s;
  const cut = s.slice(0, max - 1), i = cut.lastIndexOf(" ");
  return (i > max * .6 ? cut.slice(0, i) : cut).replace(/[\s،,؛:.]+$/, "") + "…";
};
// first sentence, plus the second when both fit
const shortA = (it, max = 320) => {
  const ss = sentences(it.a); let out = ss[0] || "";
  if (ss[1] && (out + " " + ss[1]).length <= max) out += " " + ss[1];
  return trim(out, max);
};
// harakat, tatweel and Quranic marks go; madda/hamza stay so «آل عمران» keeps its alef
const noTashkeel = s => String(s || "").normalize("NFC").replace(/[ً-ْـٰۖ-ۭ]/g, "").normalize("NFC");
const surah = r => noTashkeel(r.surahName).replace(/^سورة\s*/, "").trim();
/* refs as the detail page shows them. Quran text only when verified (type quran + text);
   Quran-like refs that never passed verification keep their label and lose their text. */
function refList(it) {
  const out = [], seen = new Set();
  for (const r of it.refs || []) {
    let x = null;
    if (r.type === "quran") { if (r.text) x = { label: `${surah(r)}: ${r.ayah}`, text: r.text, kind: "quran" }; }
    else if (r.type === "bible") { if (r.ref) x = { label: r.ref, text: r.ok ? r.text : "", kind: "bible" }; }
    else if (r.ref) x = { label: flat(r.ref), text: /^[؀-ۿ]/.test(r.type || "") || /quran|قر/i.test(r.type || "") ? "" : flat(r.quote), kind: "other" };
    if (x && !seen.has(x.label)) { seen.add(x.label); out.push(x); }
  }
  return out;
}
const refLabels = it => refList(it).map(r => r.label);
const ROLE = { caller: "ردّ الشيخ في المقطع", muslim: "جواب الشيخ في المقطع", sheikh: "طرح الشيخ الإشكال في المقطع" };
const role = it => ROLE[SH.modeOf(it)];
const at = c => c && c.t ? ` عند ${SH.fmtTime(c.t)}` : "";
const close = it => `${FOOT}\n${pageUrl(it)}`;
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
  { id: "short", title: "جواب مختصر", hint: "لواتساب وتيليغرام", text: it => {
    const c = src(it);
    return join([`*${flat(it.q)}*`, "", shortA(it), it.partial ? `(${PARTIAL})` : null, "",
      c ? `${role(it)}${at(c)}:\n${ytUrl(c)}` : null, "", close(it)]);
  } },
  { id: "evidence", title: "سؤال ودليل ومصدر", hint: "النص كاملاً مع الأدلة", text: it => {
    const c = src(it), sh = SH.modeOf(it) === "sheikh", refs = refList(it).slice(0, 5);
    const line = r => r.kind === "quran" ? `• ﴿${r.text}﴾ [${r.label}]` : `• ${r.label}${r.text ? `: «${trim(r.text, 220)}»` : ""}`;
    return join([`${sh ? "الإشكال" : "السؤال"}: ${flat(it.q)}`, "",
      `${sh ? "عرضه" : "الجواب"}: ${flat(it.a)}`, it.partial ? `(${PARTIAL})` : null,
      refs.length ? "\nالأدلة:\n" + refs.map(line).join("\n") : null, "",
      c ? `المصدر: ${vidTitle(c) ? `${vidTitle(c)}،` : ""}${at(c)}\n${ytUrl(c)}` : null, "", close(it)]);
  } },
  { id: "link", title: "رابط الموضع", hint: "يفتح المقطع عند الدقيقة", text: it => {
    const c = src(it);
    return join([flat(it.q), c ? `${role(it)}${at(c)}:\n${ytUrl(c)}` : null, "", close(it)]);
  } },
  { id: "calm", title: "للباحث", hint: "صياغة هادئة بلا اختصار", text: it => {
    const c = src(it), labels = refLabels(it).slice(0, 6);
    return join([`حول: ${flat(it.q)}`, "", flat(it.a), it.partial ? `(${PARTIAL})` : null,
      (it.p || []).length ? "\n" + it.p.map(p => `- ${flat(p)}`).join("\n") : null,
      labels.length ? `\nالنصوص المذكورة: ${labels.join("، ")}` : null, "",
      c ? `للاستماع إلى الحوار في سياقه${at(c)}:\n${ytUrl(c)}` : null, "",
      "الخلاصة مأخوذة من تفريغ المقطع، والمرجع كلام الشيخ في المقطع نفسه", close(it)]);
  } },
  { id: "card", title: "بطاقة صورة", hint: "PNG للحفظ أو الإرسال", card: true },
];

/* ---------- image card (Canvas, 1080×1350) ---------- */
const INK = { bg: "#f6f3ec", surface: "#fbfaf6", text: "#2b261c", text2: "#5d5546", muted: "#8a8172", accent: "#1d5a47", line: "rgba(43,38,28,.14)" };
const UI = "'IBM Plex Sans Arabic', 'Noto Sans Arabic', sans-serif", READ = "Amiri, 'Noto Naskh Arabic', serif";
async function fontsReady() {
  const sample = "شبهات وردود ١٢٣";
  try {
    await Promise.race([Promise.all([
      document.fonts.load(`600 56px ${UI}`, sample), document.fonts.load(`400 30px ${UI}`, sample),
      document.fonts.load(`400 40px ${READ}`, sample)]), new Promise(r => setTimeout(r, 2500))]);
  } catch { /* draw with fallbacks */ }
}
function wrap(ctx, text, width) {
  const words = flat(text).split(" "), lines = []; let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width <= width || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function clampLines(ctx, lines, n, width) {
  if (lines.length <= n) return lines;
  const out = lines.slice(0, n); let last = out[n - 1];
  while (last && ctx.measureText(last + "…").width > width) last = last.replace(/\s*\S+$/, "");
  out[n - 1] = last.replace(/[\s،,؛:.]+$/, "") + "…"; return out;
}
async function drawCard(it) {
  await fontsReady();
  const W = 1080, H = 1350, P = 88, R = W - P, inner = W - 2 * P;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H);
  ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
  const c = src(it), mode = SH.modeOf(it);
  // header: name and section
  ctx.fillStyle = INK.text; ctx.font = `600 34px ${UI}`; ctx.fillText("شبهات وردود", R, P + 34);
  ctx.fillStyle = INK.muted; ctx.font = `400 26px ${UI}`;
  ctx.fillText("من حوارات الشيخ زين خير الله", R, P + 76);
  ctx.textAlign = "left"; ctx.fillText(SH.CAT[it.c]?.name || "", P, P + 34); ctx.textAlign = "right";
  ctx.fillStyle = INK.line; ctx.fillRect(P, P + 112, inner, 2);
  // question: shrink until it fits in five lines
  let y = P + 112 + 96, qs = 58, ql;
  for (;; qs -= 4) { ctx.font = `600 ${qs}px ${UI}`; ql = wrap(ctx, it.q, inner); if (ql.length <= 4 || qs <= 42) break; }
  ql = clampLines(ctx, ql, 5, inner);
  ctx.fillStyle = INK.text;
  for (const l of ql) { ctx.fillText(l, R, y); y += Math.round(qs * 1.45); }
  y += 8; ctx.fillStyle = INK.accent; ctx.fillRect(R - 56, y, 56, 4); y += 72;
  // answer: as much of the opening as fits above the footer
  const footTop = H - P - 150, refs = refLabels(it).slice(0, 3);
  const bottom = footTop - (refs.length ? 72 : 24) - (it.partial ? 56 : 0);
  let as = 44, al, lh;
  const answer = shortA(it, 300);
  for (;; as -= 2) {
    ctx.font = `400 ${as}px ${READ}`; lh = Math.round(as * 1.75); al = wrap(ctx, answer, inner);
    if (y + (al.length - 1) * lh <= bottom || as <= 34) break;
  }
  al = clampLines(ctx, al, Math.max(1, Math.floor((bottom - y) / lh) + 1), inner);
  ctx.fillStyle = INK.text;
  for (const l of al) { ctx.fillText(l, R, y); y += lh; }
  if (it.partial) { ctx.font = `400 28px ${UI}`; ctx.fillStyle = INK.muted; ctx.fillText(`(${PARTIAL})`, R, y + 4); y += 56; }
  if (refs.length) { ctx.font = `500 30px ${UI}`; ctx.fillStyle = INK.accent; ctx.fillText(trim(refs.join(" · "), 70), R, Math.min(y + 24, footTop - 28)); }
  // footer: where to hear it, then the closing line and the site address
  ctx.fillStyle = INK.line; ctx.fillRect(P, footTop, inner, 2);
  ctx.font = `500 30px ${UI}`; ctx.fillStyle = INK.text2;
  if (c) ctx.fillText(`${ROLE[mode]}${at(c)}`, R, footTop + 62);
  ctx.font = `400 26px ${UI}`; ctx.fillStyle = INK.muted; ctx.fillText(FOOT, R, footTop + 112);
  ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.font = `500 26px ${UI}`; ctx.fillStyle = INK.accent;
  ctx.fillText(pageUrl(it).replace(/^https?:\/\//, "").replace(/\/?#.*$/, ""), P, footTop + 112);
  return cv;
}
const toBlob = cv => new Promise(r => cv.toBlob(r, "image/png"));

/* ---------- sheet ---------- */
const CSS = `
.shx { border: 0; padding: 0; background: transparent; max-width: 720px; width: calc(100% - 32px); max-height: calc(100dvh - 48px); color: var(--text); }
.shx::backdrop { background: rgba(22, 22, 20, .45); }
.shx-in { background: var(--surface); border: 1px solid var(--line-strong); border-radius: var(--r-panel); padding: 20px 24px 24px; display: flex; flex-direction: column; gap: 16px; max-height: calc(100dvh - 48px); }
.shx-hd { display: flex; align-items: start; gap: 12px; }
.shx-hd h2 { margin: 0; font-size: 18px; font-weight: 500; flex: 1; }
.shx-hd p { margin: 4px 0 0; font-size: 14px; color: var(--text-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.shx-x { border: 0; background: none; color: var(--muted); width: 40px; height: 40px; margin: -8px -8px 0 -8px; border-radius: var(--r-ctrl); cursor: pointer; display: grid; place-items: center; flex: none; }
.shx-x:hover { background: var(--surface-2); color: var(--text); }
.shx-fmts { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.shx-fmt { text-align: start; border: 1px solid var(--line-strong); background: var(--bg); border-radius: var(--r-ctrl); padding: 8px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 0; line-height: 1.45; transition: background-color .15s var(--ease), border-color .15s var(--ease); }
.shx-fmt b { font-weight: 500; font-size: 14px; }
.shx-fmt span { font-size: 12px; color: var(--muted); }
.shx-fmt:hover { background: var(--surface-2); }
.shx-fmt[aria-checked="true"] { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.shx-prev { flex: 1; min-height: 120px; overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: var(--r-card); }
.shx-prev pre { margin: 0; padding: 16px; white-space: pre-wrap; word-break: break-word; font: 400 15px/1.75 var(--ui); unicode-bidi: plaintext; }
.shx-prev img { display: block; width: auto; max-width: 100%; max-height: 52dvh; margin: 12px auto; border-radius: 8px; border: 1px solid var(--line); }
.shx-prev .wait { padding: 32px 16px; text-align: center; color: var(--muted); font-size: 14px; }
.shx-act { display: flex; gap: 8px; flex-wrap: wrap; }
.shx-act .btn { flex: 1; justify-content: center; height: 44px; min-width: 140px; }
@media (max-width: 640px) {
  .shx { width: 100%; max-width: none; margin: auto 0 0; max-height: 92dvh; }
  .shx-in { border-radius: var(--r-panel) var(--r-panel) 0 0; border-bottom: 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); max-height: 92dvh; }
  .shx-fmts { grid-template-columns: repeat(2, 1fr); }
  .shx-fmt:last-child { grid-column: 1 / -1; }
  .shx-prev pre { font-size: 14px; }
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
  dlg = document.createElement("dialog"); dlg.className = "shx"; dlg.setAttribute("aria-labelledby", "shx-t");
  dlg.innerHTML = `<div class="shx-in">
    <div class="shx-hd"><div style="flex:1"><h2 id="shx-t">${T("shareTitle")}</h2><p id="shx-q"></p></div>
      <button class="shx-x" type="button" aria-label="إغلاق">${SH.icon("close")}</button></div>
    <div class="shx-fmts" role="radiogroup" aria-label="صيغة المشاركة">${FORMATS.map(f =>
      `<button class="shx-fmt" type="button" role="radio" data-f="${f.id}" aria-checked="false"><b>${f.title}</b><span>${f.hint}</span></button>`).join("")}</div>
    <div class="shx-prev" id="shx-prev" tabindex="0" aria-live="polite"></div>
    <div class="shx-act" id="shx-act"></div></div>`;
  document.body.append(dlg);
  dlg.querySelector(".shx-x").onclick = () => dlg.close();
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });   // backdrop
  dlg.addEventListener("close", () => { if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = cardFile = null; });
  const fm = dlg.querySelector(".shx-fmts");
  fm.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) pick(b.dataset.f); });
  fm.addEventListener("keydown", e => {   // arrow keys inside the radio group (RTL: left = next)
    const ids = FORMATS.map(f => f.id), i = ids.indexOf(localStorage.getItem("share-fmt") || "short");
    const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const nx = ids[(i + d + ids.length) % ids.length]; pick(nx); fm.querySelector(`[data-f="${nx}"]`).focus();
  });
  return dlg;
}
function btn(id, label, ic, primary) { return `<button class="btn${primary ? " primary" : ""}" type="button" id="${id}">${SH.icon(ic)}${label}</button>`; }

async function pick(id) {
  const f = FORMATS.find(x => x.id === id) || FORMATS[0], it = cur;
  localStorage.setItem("share-fmt", f.id);
  dlg.querySelectorAll("[data-f]").forEach(b => { const on = b.dataset.f === f.id; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
  const prev = dlg.querySelector("#shx-prev"), act = dlg.querySelector("#shx-act");
  if (!f.card) {
    const text = f.text(it);
    prev.innerHTML = `<pre dir="rtl">${SH.esc(text)}</pre>`;
    act.innerHTML = (navigator.share ? btn("shx-send", T("shareSend"), "share", true) : "") + btn("shx-copy", T("shareCopy"), "copy", !navigator.share);
    act.querySelector("#shx-copy").onclick = async () => { SH.toast(await copy(text) ? T("shareCopied") : T("copyFailed")); };
    act.querySelector("#shx-send")?.addEventListener("click", async () => {
      try { await navigator.share({ title: flat(it.q), text }); } catch (e) { if (e.name !== "AbortError") SH.toast(await copy(text) ? T("shareCopied") : T("copyFailed")); }
    });
    return;
  }
  prev.innerHTML = `<div class="wait">جارٍ رسم البطاقة</div>`; act.innerHTML = "";
  if (!cardFile || cardFile.name !== `shubuhat-${it.id}.png`) {
    const blob = await toBlob(await drawCard(it));
    if (cur !== it || localStorage.getItem("share-fmt") !== "card") return;   // user moved on while drawing
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardFile = new File([blob], `shubuhat-${it.id}.png`, { type: "image/png" }); cardUrl = URL.createObjectURL(blob);
  }
  prev.innerHTML = `<img src="${cardUrl}" alt="${SH.esc(flat(it.q))}" width="1080" height="1350">`;
  const canFile = !!(navigator.canShare && navigator.canShare({ files: [cardFile] }));
  act.innerHTML = (canFile ? btn("shx-send", T("shareImgSend"), "share", true) : "") + btn("shx-save", T("shareImgSave"), "download", !canFile);
  act.querySelector("#shx-save").onclick = () => {
    const a = document.createElement("a"); a.href = cardUrl; a.download = cardFile.name; document.body.append(a); a.click(); a.remove();
    SH.toast(T("shareImgSaved"));
  };
  act.querySelector("#shx-send")?.addEventListener("click", async () => {
    try { await navigator.share({ files: [cardFile], title: flat(it.q), text: `${flat(it.q)}\n${pageUrl(it)}` }); }
    catch (e) { if (e.name !== "AbortError") act.querySelector("#shx-save").click(); }
  });
}

SH.shareItem = it => {
  const d = sheet();
  if (cur !== it) { if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = cardFile = null; }
  cur = it;
  d.querySelector("#shx-q").textContent = flat(it.q);
  if (!d.open) d.showModal();
  pick(localStorage.getItem("share-fmt") || "short");
  d.querySelector(".shx-fmt[aria-checked='true']")?.focus();
};

SH.shareKit = { FOOT, PARTIAL, pageUrl, src, ytUrl, vidTitle, flat, trim, shortA, refList, refLabels, role, copy, icons, drawCard, formats: FORMATS };
})();
