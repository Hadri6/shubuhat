/* feature: evidence (session C2) — the reverse evidence index.
   #/ref                    most cited verses of the Quran and the Bible, browse by surah / book
   #/ref/q/<sura>           cited verses of one surah          #/ref/q/<sura>/<aya>          one verse
   #/ref/b/<book>[/<ch>]    cited verses of one book/chapter   #/ref/b/<book>/<ch>/<verse>   one verse
   Data: data/evidence.json (scripts/build_feature_evidence.py), loaded on the first visit.
   UI not in Arabic: the Arabic text stays, and the meaning of the verse in the UI language comes from
   data/i18n/<lang>/quran.json and bible.json (SH.search.verses), with the translation named under it.
   On an entry page every verified citation links to its page (SH.hooks.detail).
   Strings: ev_* keys, {0} {1} placeholders; counted nouns through SH.count ("shubha", "clip", "ev_text"). */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

// defaults only: a language file that arrived first keeps its translations
const defaults = o => { const cur = SH._S || SH.strings({}); if (cur && typeof cur === "object") { for (const k in o) if (!(k in cur)) cur[k] = o[k]; } else SH.strings(o); };
defaults({
  ev_title: "فهرس الأدلة",
  ev_intro: "كل آية وكل نص من الكتاب المقدس ورد في الحوارات، ومعه الشبهات التي استُشهد به فيها والمقاطع التي ذُكر فيها",
  ev_find: "اكتب مرجعاً، مثل: يوحنا ١٠:٣٠ أو النساء ١٥٧",
  ev_no_ref: "لم يرد هذا النص في الشبهات المفهرسة حتى الآن",
  ev_bad_ref: "اكتب اسم السورة أو السفر ثم الرقم",
  ev_top_q: "الأكثر استشهاداً من القرآن",
  ev_top_b: "الأكثر استشهاداً من الكتاب المقدس",
  ev_by_surah: "حسب السورة",
  ev_by_book: "حسب السفر",
  ev_cited: "ورد في {0}",                         // {0} = "شبهتين" / "١٢ شبهة"
  ev_in: "الشبهات التي ورد فيها",
  ev_with: "نصوص ذُكرت معه",
  ev_with_note: "نصوص استُشهد بها في الشبهات نفسها. الرقم عدد الشبهات المشتركة",
  ev_clips: "مواضعه في المقاطع · {0}",           // {0} = "٣ مواضع"
  ev_quran: "القرآن الكريم",
  ev_bible: "الكتاب المقدس · ترجمة فاندايك",
  ev_verses: "{0} في الشبهات المفهرسة",          // {0} = "١٢ نصاً"
  ev_surah: "سورة {0}",
  ev_surah_verse: "سورة {0} · الآية {1}",
  ev_chapter: "الإصحاح {0}",
  ev_book_chapter: "{0} · الإصحاح {1}",
  ev_all: "فهرس الأدلة",
  ev_loading: "جارٍ التحميل",
  ev_fail: "تعذّر تحميل فهرس الأدلة",
  ev_tool_title: "فهرس الأدلة",
  ev_tool_desc: "ابحث بالآية أو بالإصحاح والعدد، وانتقل من النص إلى كل الشبهات التي ورد فيها",
  // shown only when the UI is not Arabic, above the translated text
  ev_meaning_q: "معنى الآية",
  ev_meaning_b: "النص في الترجمة",
  ev_tr_source: "الترجمة: {0}",
  ev_shown: "يظهر هنا {0} من {1}",
  ev_more: "عرض بقية المواضع ({0})",                // {0} = "١٧ موضعاً"
  ev_original: "النص العربي",
});
// "١٢ نصاً": the counted noun for cited texts, until the core forms carry it
if (SH.search?.FORMS) SH.search.FORMS.ev_text = ["نص واحد", "نصان", "نصين", "# نصوص", "# نصاً", "# نص"];

let DATA = null, LOADING = null;
const S = () => SH.search;
const isAr = () => S()?.isAr ? S().isAr() : true;
const load = () => DATA ? Promise.resolve(DATA) : (LOADING ||= Promise.all([
  fetch("data/evidence.json").then(r => r.json()),
  S()?.verses ? S().verses().catch(() => null) : null,     // translated verses: other languages only, may be missing
]).then(([d]) => (DATA = d)));
const T = k => SH.T(k), esc = s => SH.esc(s), num = n => SH.num(n);
// {0} {1}: SH.T fills them; whatever it leaves is filled here, so older cores work too
const fmt = (k, ...a) => String(SH.T(k, ...a)).replace(/\{(\d)\}/g, (m, x) => a[x] ?? m);
const cnt = (n, w, gen) => S()?.cnt ? S().cnt(n, w, gen) : num(n);
const surahName = s => S()?.surahName ? S().surahName(s) : String(s);
const bookName = b => S()?.bookName ? S().bookName(b) : b;
const tr = (key, to) => isAr() ? "" : S()?.trVerse?.(key, to) || "";
const AR = () => isAr() ? "" : ` lang="ar" dir="rtl"`;   // Arabic text inside a page in another language

// "سورة النساء · الآية ١٥٧" / "يوحنا ١٠:٣٠"
function label(key, e) {
  const p = key.split("/");
  if (p[0] === "q") return p[2] ? fmt("ev_surah_verse", surahName(+p[1]), num(+p[2])) : fmt("ev_surah", surahName(+p[1]));
  if (p[0] === "b") {
    const rng = e?.l ? e.l.split(":")[1].split("-") : null;
    return `${bookName(p[1])}${p[2] ? " " + num(+p[2]) : ""}${p[3] ? ":" + (rng ? `${num(+rng[0])}-${num(+rng[1])}` : num(+p[3])) : ""}`;
  }
  return key;
}
const shortLabel = key => {
  const p = key.split("/");
  return p[0] === "q" ? `${surahName(+p[1])} ${num(+p[2])}` : `${bookName(p[1])} ${num(+p[2])}:${num(+p[3])}`;
};
const chapterLabel = (b, c) => fmt("ev_book_chapter", bookName(b), num(c));
const lastVerse = e => e?.l ? +e.l.split(":")[1].split("-")[1] || 0 : 0;

let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
  .ev-head { margin-bottom: 20px; }
  .ev-head h1 { font-size: 26px; line-height: 1.35; font-weight: 600; margin: 0 0 8px; }
  .ev-head p { margin: 0; color: var(--text-2); max-width: 62ch; }
  .ev-find { margin: 0 0 8px; }
  .ev-hint { min-height: 24px; font-size: 14px; color: var(--muted); margin: 0 0 20px; }
  .ev-hint a { color: var(--accent-ink); font-weight: 500; }
  .ev-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
  .ev-sec h2 { font-size: 15px; font-weight: 500; color: var(--muted); margin: 0 0 12px; }
  .ev-browse { margin-top: 32px; }
  .ev-row { padding: 12px 16px; }
  .ev-row h3 { display: flex; justify-content: space-between; gap: 12px; font-size: 15px; font-weight: 500; margin: 0 0 4px; }
  .ev-row h3 .n { color: var(--muted); font-weight: 400; font-size: 13px; white-space: nowrap; }
  .ev-row p { font-family: var(--read); font-size: 16px; line-height: 1.8; }
  .ev-row.q p { font-family: var(--quran); font-size: 17px; line-height: 2; }
  .ev-row p.tr, .ev-row.q p.tr { font-family: var(--ui); font-size: 15px; line-height: 1.7; color: var(--text-2); }
  .ev-list { display: flex; flex-direction: column; gap: 8px; }
  .ev-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .ev-chips a { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--r-ctrl); border: 1px solid var(--line-strong); background: var(--surface); color: var(--text-2); font-size: 14px; }
  .ev-chips a:hover { border-color: var(--accent); color: var(--text); }
  .ev-chips .n { font-size: 12px; color: var(--muted); }
  .ev-stat { color: var(--text-2); font-size: 15px; margin: 12px 0 0; }
  .ev-co { margin-top: 4px; }
  .ev-ch { font-size: 15px; font-weight: 500; color: var(--muted); margin: 24px 0 8px; }
  .ev-more-n { font-size: 13px; color: var(--muted); margin: 12px 0 8px; }
  .ev-lbl { font-size: 13px; color: var(--muted); margin: 16px 0 4px; }
  .ev-tr { border-inline-start: 2px solid var(--accent); padding: 4px 12px; margin: 0 0 8px; }
  .ev-tr q { quotes: none; display: block; font-family: var(--ui); font-size: 18px; line-height: 1.7; }
  .ev-tr cite { display: block; margin-top: 4px; font-style: normal; font-size: 13px; color: var(--muted); }
  .doc .ev-link { color: inherit; text-decoration: underline; text-decoration-color: var(--line-strong); text-underline-offset: 3px; }
  .doc .ev-link:hover { color: var(--accent-ink); text-decoration-color: currentColor; }
  .doc .ev-n { color: var(--muted); }
  @media (max-width: 800px) { .ev-cols { grid-template-columns: 1fr; gap: 0; } .ev-sec + .ev-sec { margin-top: 32px; } .ev-head h1 { font-size: 22px; } }`;
  document.head.append(st);
}
const back = (href, text) => `<a class="back" href="${href}">${SH.icon("back", "ic-dir")}${esc(text)}</a>`;
// a row shows the verse in the UI language when there is a translation, the Arabic text otherwise
const row = (key, e, n) => {
  const t = tr(key, lastVerse(e));
  return `<a class="card ev-row ${key[0] === "q" ? "q" : ""}" href="#/ref/${key}">
  <h3><span>${esc(label(key, e))}</span><span class="n">${cnt(n ?? e.ids.length, "shubha")}</span></h3>
  ${t ? `<p class="tr">${esc(t)}</p>` : e.t ? `<p${AR()}>${esc(e.t)}</p>` : ""}</a>`;
};
const loading = () => { SH.view.innerHTML = `<div class="empty">${esc(T("ev_loading"))}</div>`; };
const fail = e => { console.error(e); SH.view.innerHTML = `<div class="empty">${esc(T("ev_fail"))}</div>`; };

/* ---------- #/ref ---------- */
function renderIndex(d) {
  const all = Object.entries(d.refs);
  const top = kind => all.filter(([k]) => k[0] === kind).sort((a, b) => b[1].ids.length - a[1].ids.length).slice(0, 12);
  SH.view.innerHTML = `
  <div class="ev-head enter"><h1>${esc(T("ev_title"))}</h1><p>${esc(T("ev_intro"))}</p></div>
  <label class="searchbar ev-find">${SH.icon("search")}<input id="ev-q" type="search" placeholder="${esc(T("ev_find"))}" autocomplete="off" enterkeyhint="go"></label>
  <p class="ev-hint" id="ev-hint" role="status"></p>
  <div class="ev-cols enter">
    <section class="ev-sec"><h2>${esc(T("ev_top_q"))}</h2><div class="ev-list">${top("q").map(([k, e]) => row(k, e)).join("")}</div></section>
    <section class="ev-sec"><h2>${esc(T("ev_top_b"))}</h2><div class="ev-list">${top("b").map(([k, e]) => row(k, e)).join("")}</div></section>
  </div>
  <div class="ev-cols ev-browse">
    <section class="ev-sec"><h2>${esc(T("ev_by_surah"))}</h2><div class="ev-chips">${Object.entries(d.surahs).map(([s, n]) =>
      `<a href="#/ref/q/${s}">${esc(surahName(+s))}<span class="n">${num(n)}</span></a>`).join("")}</div></section>
    <section class="ev-sec"><h2>${esc(T("ev_by_book"))}</h2><div class="ev-chips">${d.books.map(([b, , n]) =>
      `<a href="#/ref/b/${b}">${esc(bookName(b))}<span class="n">${num(n)}</span></a>`).join("")}</div></section>
  </div>`;
  const inp = document.getElementById("ev-q"), hint = document.getElementById("ev-hint");
  const resolve = () => {
    const q = inp.value.trim();
    if (!q) { hint.textContent = ""; return null; }
    const key = S()?.queryKey(q);
    if (!key) { hint.textContent = T("ev_bad_ref"); return null; }
    const e = d.refs[key];
    const p = key.split("/");
    if (e) { hint.innerHTML = `<a href="#/ref/${key}">${esc(label(key, e))}</a> · ${esc(fmt("ev_cited", cnt(e.ids.length, "shubha", true)))}`; return key; }
    if (p[0] === "b" && p.length === 3 && all.some(([k]) => k.startsWith(key + "/"))) { hint.innerHTML = `<a href="#/ref/${key}">${esc(label(key))}</a>`; return key; }
    hint.textContent = `${label(key)}: ${T("ev_no_ref")}`;
    return null;
  };
  let tm;
  inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(resolve, 120); });
  inp.addEventListener("keydown", ev => { if (ev.key === "Enter") { const k = resolve(); if (k) location.hash = "#/ref/" + k; } });
}

/* ---------- #/ref/q/<s> and #/ref/b/<book>[/<ch>] ---------- */
function renderGroup(d, parts) {
  const prefix = parts.join("/") + "/";
  const rows = Object.entries(d.refs).filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => { const x = a[0].split("/").map(Number), y = b[0].split("/").map(Number); return (x[2] - y[2]) || (x[3] || 0) - (y[3] || 0); });
  const title = parts[0] === "q" ? fmt("ev_surah", surahName(+parts[1])) : parts[2] ? chapterLabel(parts[1], +parts[2]) : bookName(parts[1]);
  const upHref = parts[0] === "b" && parts[2] ? `#/ref/b/${parts[1]}` : "#/ref";
  const upText = parts[0] === "b" && parts[2] ? bookName(parts[1]) : T("ev_all");
  document.title = `${title} · ${T("appName")}`;
  let body = "";
  if (!rows.length) body = `<div class="empty">${esc(T("ev_no_ref"))}</div>`;
  else if (parts[0] === "b" && !parts[2]) {
    let ch = null;
    body = rows.map(([k, e]) => { const c = +k.split("/")[2]; const h = c !== ch ? `<h2 class="ev-ch"><a href="#/ref/b/${parts[1]}/${c}">${esc(fmt("ev_chapter", num(c)))}</a></h2>` : ""; ch = c; return h + row(k, e); }).join("");
  } else body = rows.map(([k, e]) => row(k, e)).join("");
  SH.view.innerHTML = `${back(upHref, upText)}
  <div class="ev-head enter"><h1>${esc(title)}</h1><p>${esc(fmt("ev_verses", cnt(rows.length, "ev_text")))}</p></div>
  <div class="ev-list enter">${body}</div>`;
}

/* ---------- #/ref/q/<s>/<a> and #/ref/b/<book>/<ch>/<v> ---------- */
function renderRef(d, key) {
  const BY = SH.BYID();
  const e = d.refs[key];
  // the same key from the loaded data, in case evidence.json is older than the data
  const live = S()?.refIndex().get(key) || [];
  const ids = [...new Set([...(e?.ids || []), ...live.map(it => it.id)])];
  const items = ids.map(id => BY[id]).filter(Boolean);
  const p = key.split("/");
  const isQ = p[0] === "q";
  let text = e?.t || "";
  if (!text) for (const it of items) { const r = (it.refs || []).find(x => S().refKey(x) === key); if (r?.text) { text = r.text; break; } }
  const title = label(key, e);
  document.title = `${title} · ${T("appName")}`;
  const up = isQ ? [`#/ref/q/${p[1]}`, fmt("ev_surah", surahName(+p[1]))] : [`#/ref/b/${p[1]}/${p[2]}`, chapterLabel(p[1], +p[2])];
  if (!items.length) { SH.view.innerHTML = `${back(up[0], up[1])}<div class="empty">${esc(title)}: ${esc(T("ev_no_ref"))}</div>`; return; }
  // the places where this text was actually cited (ref.src), never the summary's clip by default (Astra round 1, item 2)
  const clips = [], seen = new Set();
  const addClip = (c, it) => { const k = c.v + "@" + (c.t || 0); if (it && !seen.has(k)) { seen.add(k); clips.push([c, it]); } };
  for (const [id, v, t] of e?.src || []) addClip({ v, t }, BY[id]);
  for (const it of items) (it.refs || []).forEach((r, i) => { if (S().refKey(r) === key) S().refPoints(it, r, i).forEach(c => addClip(c, it)); });
  const co = (e?.co || []).filter(([k]) => d.refs[k]);
  // the Arabic text always; in another language its meaning follows, with the translation it comes from
  const original = text ? (isQ ? `<blockquote class="verse"${AR()}><q>${esc(text)} ۝${num(+p[2])}</q></blockquote>` : `<blockquote class="cite-plain"${AR()}><q>${esc(text)}</q></blockquote>`) : "";
  const meaning = tr(key, lastVerse(e)), src = meaning ? S()?.trSource?.(p[0]) || "" : "";
  const translated = meaning ? `<p class="ev-lbl">${esc(T(isQ ? "ev_meaning_q" : "ev_meaning_b"))}</p>
      <blockquote class="ev-tr"><q>${esc(meaning)}</q>${src ? `<cite>${esc(fmt("ev_tr_source", src))}</cite>` : ""}</blockquote>
      ${original ? `<p class="ev-lbl">${esc(T("ev_original"))}</p>` : ""}` : "";
  SH.view.innerHTML = `${back(up[0], up[1])}
  <div class="detail enter">
    <article class="doc">
      <div class="kicker"><span>${esc(T(isQ ? "ev_quran" : "ev_bible"))}</span></div>
      <h1>${esc(title)}</h1>
      ${translated}${original}
      <p class="ev-stat">${esc(fmt("ev_cited", cnt(items.length, "shubha", true)))}</p>
      <h2>${esc(T("ev_in"))}</h2>
      <div class="list">${items.map(SH.card).join("")}</div>
      ${co.length ? `<h2>${esc(T("ev_with"))}</h2><div class="ev-chips ev-co">${co.map(([k, n]) => `<a href="#/ref/${k}">${esc(shortLabel(k))}<span class="n">${num(n)}</span></a>`).join("")}</div><p class="note">${esc(T("ev_with_note"))}</p>` : ""}
    </article>
    <aside class="clips">
      <h2>${esc(fmt("ev_clips", cnt(clips.length, "place")))}</h2>
      <div id="player-slot"></div>
      <div id="ev-clips"></div>
    </aside>
  </div>`;
  // 30 at first, then all of them on request (Astra round 1, item 15)
  const box = document.getElementById("ev-clips");
  const show = all => {
    const list = all ? clips : clips.slice(0, CLIPS_FIRST);
    box.innerHTML = list.map(([c, it], i) => SH.clipRow(c, i) + `<p class="clip-note">${esc(it.q)}</p>`).join("") +
      (list.length < clips.length ? `<p class="ev-more-n">${esc(fmt("ev_shown", num(list.length), num(clips.length)))}</p>
        <button type="button" class="btn ev-more">${esc(fmt("ev_more", cnt(clips.length - list.length, "place")))}</button>` : "");
    box.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); SH.play(clips[+b.dataset.play][0]); });
    box.querySelector(".ev-more")?.addEventListener("click", () => show(true));
  };
  show(false);
}
const CLIPS_FIRST = 30;

SH.routes.ref = {
  tab: "tools",
  render(parts) {
    css();
    const p = parts.filter(Boolean);
    if (DATA) return draw(p);
    loading();
    load().then(() => { if (location.hash.startsWith("#/ref")) draw(p); }).catch(fail);
  },
};
function draw(p) {
  if (!p.length) return renderIndex(DATA);
  if ((p[0] === "q" && p.length === 3) || (p[0] === "b" && p.length === 4)) return renderRef(DATA, p.join("/"));
  if (p[0] === "q" || p[0] === "b") return renderGroup(DATA, p);
  renderIndex(DATA);
}
// read when #/tools renders, after the language file has loaded
SH.tools.push({ href: "#/ref", get title() { return SH.T ? SH.T("ev_tool_title") : "فهرس الأدلة"; }, get desc() { return SH.T ? SH.T("ev_tool_desc") : ""; } });

/* ---------- entry page: every verified citation links to its page ---------- */
SH.hooks.detail.push((it, $view) => {
  const s = S();
  if (!s) return;
  css();
  const refs = it.refs || [];
  const quran = refs.filter(r => r.type === "quran" && r.text), other = refs.filter(r => r.type !== "quran");
  const qs = [...$view.querySelectorAll(".doc blockquote.verse")], os = [...$view.querySelectorAll(".doc blockquote.cite-plain")];
  const pairs = [];
  if (qs.length === quran.length) qs.forEach((b, i) => pairs.push([b, quran[i]]));
  if (os.length === other.length) os.forEach((b, i) => pairs.push([b, other[i]]));
  const idx = s.refIndex();
  for (const [bq, r] of pairs) {
    if (r.type === "bible" && !r.ok) continue;
    if (s.refPoints && !s.refPoints(it, r, refs.indexOf(r)).length) continue;   // its page would not list this entry
    const key = s.refKey(r);
    const cite = bq.querySelector("cite");
    if (!key || !cite || cite.querySelector("a")) continue;
    const n = new Set((idx.get(key) || []).map(x => x.id)).size;
    // link the reference itself ("يوحنا ١٠:٣٠"), not the source notes that follow it
    const html = cite.innerHTML, cut = html.indexOf(" · ");
    const head = cut > 0 && !html.slice(0, cut).includes("<") ? html.slice(0, cut) : html, tail = head === html ? "" : html.slice(cut);
    cite.innerHTML = `<a class="ev-link" href="#/ref/${key}">${head}</a>${tail}${n > 1 ? ` <span class="ev-n">· ${esc(fmt("ev_cited", cnt(n, "shubha", true)))}</span>` : ""}`;
  }
});
})();
