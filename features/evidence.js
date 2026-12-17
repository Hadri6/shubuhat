/* feature: evidence (session C2) — the reverse evidence index.
   #/ref                    most cited verses of the Quran and the Bible, browse by surah / book
   #/ref/q/<sura>           cited verses of one surah          #/ref/q/<sura>/<aya>          one verse
   #/ref/b/<book>[/<ch>]    cited verses of one book/chapter   #/ref/b/<book>/<ch>/<verse>   one verse
   Data: data/evidence.json (scripts/build_feature_evidence.py), loaded on the first visit.
   On an entry page every verified citation links to its page (SH.hooks.detail). */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

SH.strings({
  evTitle: "فهرس الأدلة",
  evIntro: "كل آية وكل نص من الكتاب المقدس ورد في الحوارات، ومعه الشبهات التي استُشهد به فيها والمقاطع التي ذُكر فيها",
  evFind: "اكتب مرجعاً، مثل: يوحنا ١٠:٣٠ أو النساء ١٥٧",
  evNoRef: "لم يرد هذا النص في الشبهات المفهرسة حتى الآن",
  evBadRef: "اكتب اسم السورة أو السفر ثم الرقم",
  evTopQ: "الأكثر استشهاداً من القرآن",
  evTopB: "الأكثر استشهاداً من الكتاب المقدس",
  evBySurah: "حسب السورة",
  evByBook: "حسب السفر",
  evCited: n => `ورد في ${SH.search.countN(n, "شبهة واحدة", "شبهتين", "شبهات", "شبهة")}`,
  evCitedShort: n => SH.search.countN(n, "شبهة", "شبهتان", "شبهات", "شبهة"),
  evIn: "الشبهات التي ورد فيها",
  evWith: "نصوص ذُكرت معه",
  evWithNote: "نصوص استُشهد بها في الشبهات نفسها. الرقم عدد الشبهات المشتركة",
  evClips: "مواضعه في المقاطع",
  evQuran: "القرآن الكريم",
  evBible: "الكتاب المقدس · ترجمة فاندايك",
  evVerses: n => SH.search.countN(n, "نص واحد استُشهد به", "نصان استُشهد بهما", "نصوص استُشهد بها", "نصاً استُشهد به"),
  evChapter: "الإصحاح",
  evAll: "فهرس الأدلة",
  evLoading: "جارٍ التحميل",
});

let DATA = null, LOADING = null;
const load = () => DATA ? Promise.resolve(DATA) : (LOADING ||= fetch("data/evidence.json").then(r => r.json()).then(d => (DATA = d)));
const T = (k, ...a) => SH.T(k, ...a), esc = s => SH.esc(s), num = n => SH.num(n);
const S = () => SH.search;
const surahName = s => S()?.SURAHS?.[s - 1] || String(s);
const bookName = b => S()?.BOOK?.[b]?.name || b;

// "سورة النساء · الآية ١٥٧" / "يوحنا ١٠:٣٠"
function label(key, e) {
  const p = key.split("/");
  if (p[0] === "q") return p[2] ? `سورة ${surahName(+p[1])} · ${T("verseNum")} ${num(+p[2])}` : `سورة ${surahName(+p[1])}`;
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
  .ev-list { display: flex; flex-direction: column; gap: 8px; }
  .ev-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .ev-chips a { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--r-ctrl); border: 1px solid var(--line-strong); background: var(--surface); color: var(--text-2); font-size: 14px; }
  .ev-chips a:hover { border-color: var(--accent); color: var(--text); }
  .ev-chips .n { font-size: 12px; color: var(--muted); }
  .ev-stat { color: var(--text-2); font-size: 15px; margin: 12px 0 0; }
  .ev-co { margin-top: 4px; }
  .ev-ch { font-size: 15px; font-weight: 500; color: var(--muted); margin: 24px 0 8px; }
  .doc .ev-link { color: inherit; text-decoration: underline; text-decoration-color: var(--line-strong); text-underline-offset: 3px; }
  .doc .ev-link:hover { color: var(--accent-ink); text-decoration-color: currentColor; }
  .doc .ev-n { color: var(--muted); }
  @media (max-width: 800px) { .ev-cols { grid-template-columns: 1fr; gap: 0; } .ev-sec + .ev-sec { margin-top: 32px; } .ev-head h1 { font-size: 22px; } }`;
  document.head.append(st);
}
const back = (href, text) => `<a class="back" href="${href}">${SH.icon("back", "ic-dir")}${esc(text)}</a>`;
const row = (key, e, n) => `<a class="card ev-row ${key[0] === "q" ? "q" : ""}" href="#/ref/${key}">
  <h3><span>${esc(label(key, e))}</span><span class="n">${T("evCitedShort", n ?? e.ids.length)}</span></h3>
  ${e.t ? `<p>${esc(e.t)}</p>` : ""}</a>`;
const loading = () => { SH.view.innerHTML = `<div class="empty">${T("evLoading")}</div>`; };
const fail = e => { console.error(e); SH.view.innerHTML = `<div class="empty">تعذّر تحميل فهرس الأدلة</div>`; };

/* ---------- #/ref ---------- */
function renderIndex(d) {
  const all = Object.entries(d.refs);
  const top = kind => all.filter(([k]) => k[0] === kind).sort((a, b) => b[1].ids.length - a[1].ids.length).slice(0, 12);
  SH.view.innerHTML = `
  <div class="ev-head enter"><h1>${T("evTitle")}</h1><p>${T("evIntro")}</p></div>
  <label class="searchbar ev-find">${SH.icon("search")}<input id="ev-q" type="search" placeholder="${T("evFind")}" autocomplete="off" enterkeyhint="go"></label>
  <p class="ev-hint" id="ev-hint" role="status"></p>
  <div class="ev-cols enter">
    <section class="ev-sec"><h2>${T("evTopQ")}</h2><div class="ev-list">${top("q").map(([k, e]) => row(k, e)).join("")}</div></section>
    <section class="ev-sec"><h2>${T("evTopB")}</h2><div class="ev-list">${top("b").map(([k, e]) => row(k, e)).join("")}</div></section>
  </div>
  <div class="ev-cols ev-browse">
    <section class="ev-sec"><h2>${T("evBySurah")}</h2><div class="ev-chips">${Object.entries(d.surahs).map(([s, n]) =>
      `<a href="#/ref/q/${s}">${esc(surahName(+s))}<span class="n">${num(n)}</span></a>`).join("")}</div></section>
    <section class="ev-sec"><h2>${T("evByBook")}</h2><div class="ev-chips">${d.books.map(([b, name, n]) =>
      `<a href="#/ref/b/${b}">${esc(name)}<span class="n">${num(n)}</span></a>`).join("")}</div></section>
  </div>`;
  const inp = document.getElementById("ev-q"), hint = document.getElementById("ev-hint");
  const resolve = () => {
    const q = inp.value.trim();
    if (!q) { hint.textContent = ""; return null; }
    const key = S()?.queryKey(q);
    if (!key) { hint.textContent = T("evBadRef"); return null; }
    const e = d.refs[key];
    const p = key.split("/");
    if (e) { hint.innerHTML = `<a href="#/ref/${key}">${esc(label(key, e))}</a> · ${T("evCited", e.ids.length)}`; return key; }
    if (p[0] === "b" && p.length === 3 && all.some(([k]) => k.startsWith(key + "/"))) { hint.innerHTML = `<a href="#/ref/${key}">${esc(label(key))}</a>`; return key; }
    hint.textContent = `${label(key)}: ${T("evNoRef")}`;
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
  const title = parts[0] === "q" ? `سورة ${surahName(+parts[1])}` : parts[2] ? `${bookName(parts[1])} · ${T("evChapter")} ${num(+parts[2])}` : bookName(parts[1]);
  const upHref = parts[0] === "b" && parts[2] ? `#/ref/b/${parts[1]}` : "#/ref";
  const upText = parts[0] === "b" && parts[2] ? bookName(parts[1]) : T("evAll");
  document.title = `${title} · ${T("appName")}`;
  let body = "";
  if (!rows.length) body = `<div class="empty">${T("evNoRef")}</div>`;
  else if (parts[0] === "b" && !parts[2]) {
    let ch = null;
    body = rows.map(([k, e]) => { const c = +k.split("/")[2]; const h = c !== ch ? `<h2 class="ev-ch"><a href="#/ref/b/${parts[1]}/${c}">${T("evChapter")} ${num(c)}</a></h2>` : ""; ch = c; return h + row(k, e); }).join("");
  } else body = rows.map(([k, e]) => row(k, e)).join("");
  SH.view.innerHTML = `${back(upHref, upText)}
  <div class="ev-head enter"><h1>${esc(title)}</h1><p>${T("evVerses", rows.length)}</p></div>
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
  const up = isQ ? [`#/ref/q/${p[1]}`, `سورة ${surahName(+p[1])}`] : [`#/ref/b/${p[1]}/${p[2]}`, `${bookName(p[1])} · ${T("evChapter")} ${num(+p[2])}`];
  if (!items.length) { SH.view.innerHTML = `${back(up[0], up[1])}<div class="empty">${esc(title)}: ${T("evNoRef")}</div>`; return; }
  // one timed clip per entry (clips[0] is where the summary comes from), then the rest
  const clips = [], seen = new Set();
  for (const it of items) for (const c of it.clips.slice(0, 1)) { const k = c.v + "@" + (c.t || 0); if (!seen.has(k)) { seen.add(k); clips.push([c, it]); } }
  const co = (e?.co || []).filter(([k]) => d.refs[k]);
  SH.view.innerHTML = `${back(up[0], up[1])}
  <div class="detail enter">
    <article class="doc">
      <div class="kicker"><span>${T(isQ ? "evQuran" : "evBible")}</span></div>
      <h1>${esc(title)}</h1>
      ${text ? (isQ ? `<blockquote class="verse"><q>${esc(text)} ۝${num(+p[2])}</q></blockquote>` : `<blockquote class="cite-plain"><q>${esc(text)}</q></blockquote>`) : ""}
      <p class="ev-stat">${T("evCited", items.length)}</p>
      <h2>${T("evIn")}</h2>
      <div class="list">${items.map(SH.card).join("")}</div>
      ${co.length ? `<h2>${T("evWith")}</h2><div class="ev-chips ev-co">${co.map(([k, n]) => `<a href="#/ref/${k}">${esc(shortLabel(k))}<span class="n">${num(n)}</span></a>`).join("")}</div><p class="note">${T("evWithNote")}</p>` : ""}
    </article>
    <aside class="clips">
      <h2>${T("evClips")} · ${T("clipsN", num(clips.length))}</h2>
      <div id="player-slot"></div>
      ${clips.slice(0, 30).map(([c, it], i) => SH.clipRow(c, i) + `<p class="clip-note">${esc(it.q)}</p>`).join("")}
    </aside>
  </div>`;
  SH.view.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); SH.play(clips[+b.dataset.play][0]); });
}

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
SH.tools.push({ href: "#/ref", title: "فهرس الأدلة", desc: "ابحث بالآية أو بالإصحاح والعدد، وانتقل من النص إلى كل الشبهات التي ورد فيها" });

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
    const key = s.refKey(r);
    const cite = bq.querySelector("cite");
    if (!key || !cite || cite.querySelector("a")) continue;
    const n = new Set((idx.get(key) || []).map(x => x.id)).size;
    // link the reference itself ("يوحنا ١٠:٣٠"), not the source notes that follow it
    const html = cite.innerHTML, cut = html.indexOf(" · ");
    const head = cut > 0 && !html.slice(0, cut).includes("<") ? html.slice(0, cut) : html, tail = head === html ? "" : html.slice(cut);
    cite.innerHTML = `<a class="ev-link" href="#/ref/${key}">${head}</a>${tail}${n > 1 ? ` <span class="ev-n">· ${T("evCited", n)}</span>` : ""}`;
  }
});
})();
