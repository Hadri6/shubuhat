/* شبهات وردود — vanilla SPA. Data: data/shubuhat.json + data/videos.json. Strings: i18n/<lang>.json */
"use strict";

const S = {            // UI strings (Arabic default). Other languages: i18n/<lang>.json overrides these keys.
  appName: "شبهات وردود", appSub: "من حوارات الشيخ زين خير الله",
  tabShubuhat: "شبهات غير المسلمين", tabMuslims: "أسئلة المسلمين", tabVideos: "المقاطع", tabSaved: "المحفوظة", tabAbout: "عن الفهرس",
  heroTitle: "شبهات غير المسلمين التي طُرحت على الشيخ زين خير الله، وكيف ردّ عليها",
  muslimsTitle: "أسئلة المسلمين التي أجاب عنها الشيخ زين خير الله",
  muslimsText: "أسئلة طرحها مسلمون على الشيخ في بثوثه: في العقيدة والفقه والقرآن والسنة والأسرة، وكيف يرد المسلم على ما يسمعه. كل سؤال مع خلاصة جوابه ورابط يفتح المقطع عند موضع الجواب",
  figQuestions: "سؤالاً", searchMuslims: "بحث في أسئلة المسلمين", backMuslims: "أسئلة المسلمين",
  heroText: "كل شبهة مع خلاصة ردّه بلغة واضحة، ورابط يفتح المقطع عند الدقيقة التي بدأ فيها الرد. الشبهات المتكررة جُمعت في مدخل واحد مع كل المقاطع التي ورد فيها",
  figShubuhat: "شبهة", figClips: "إحالة إلى مقطع", figVideos: "مقطع وبث مفهرس",
  search: "بحث في الشبهات", searchVideos: "بحث في عناوين المقاطع",
  sections: "الأبواب", all: "كل الأبواب", asker: "صاحب الشبهة", askerM: "السائل", anyAsker: "الكل",
  sortFreq: "الأكثر طرحاً", sortAlpha: "أبجدياً", results: "نتيجة",
  askedTimes: n => n > 1 ? `طُرحت ${n} مرات` : "طُرحت مرة", clipsN: n => `${n} مقطع`,
  noResults: "لا نتائج. جرّب كلمة أقصر أو باباً آخر", more: "عرض المزيد",
  backToList: "الشبهات", theAnswer: "خلاصة الرد", points: "نقاط الرد", evidence: "الأدلة التي ذكرها",
  whereAnswered: "أين ردّ عليها", watchHere: "شاهد هنا", openYoutube: "افتح في يوتيوب",
  share: "مشاركة", watchAnswer: "شاهد الرد", save: "حفظ", saved: "محفوظة", copied: "نُسخ الرابط", updateReady: "أُضيفت شبهات وردود جديدة", updateNow: "تحديث",
  partialNote: "الرد في هذا الموضع لم يكتمل في التفريغ، فارجع إلى المقطع",
  summaryNote: "هذه خلاصة مستخرجة من تفريغ المقطع. المرجع هو كلام الشيخ في المقطع نفسه",
  live: "بث", video: "مقطع", short: "قصير", noSaved: "لم تحفظ شيئاً بعد. اضغط «حفظ» في صفحة أي شبهة",
  indexed: "مفهرس", pending: "لم يُفهرس بعد", fromVideo: "الشبهات في هذا المقطع",
  tabBible: "إشكالات على الكتاب المقدس",
  bibleTitle: "إشكالات طرحها الشيخ بنفسه على الكتاب المقدس",
  bibleText: "تناقضات ونصوص مشكلة وأسئلة وجّهها الشيخ لمحاوريه من النصارى. كل نص مذكور طُوبق مع ترجمة فاندايك العربية (١٨٦٥) قبل عرضه، مع رابط الموضع الذي طرح فيه الإشكال",
  figIssues: "إشكالاً", book: "السفر", anyBook: "كل الأسفار", raisedBySheikh: "طرحه الشيخ",
  theIssue: "عرض الإشكال", issuePoints: "نقاط الإشكال", whereRaised: "أين طرحه", searchBible: "بحث في الإشكالات",
  unverifiedVerse: "لم يُطابَق النص بعد مع الترجمة، فارجع إلى المقطع", svdSource: "ترجمة فاندايك",
  updated: "آخر تحديث", verseNum: "الآية", footNote: "فهرس غير رسمي. الخلاصات مستخرجة من تفريغ المقاطع، والمرجع كلام الشيخ في المقطع نفسه",
};
const T = (k, ...a) => typeof S[k] === "function" ? S[k](...a) : (S[k] ?? k);

const NF = new Intl.NumberFormat("ar-EG");
const num = n => NF.format(n);
const fmtTime = sec => {
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  const p = x => NF.format(x).padStart(2, "٠");
  return h ? `${NF.format(h)}:${p(m)}:${p(s)}` : `${NF.format(m)}:${p(s)}`;
};
const norm = s => (s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا")
  .replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (id, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const ASKERS = ["نصراني", "ملحد", "لاديني", "يهودي", "هندوسي", "بوذي"];
const ASKERS_M = ["مسلم", "شيعي", "قرآني"];
// three sections: caller = shubuhat of non-Muslims, muslim = questions of Muslims, sheikh = his own challenges on the Bible
const modeOf = it => it.b ? "sheikh" : it.s === "m" ? "muslim" : "caller";
const MODE_HASH = { caller: "#/", muslim: "#/muslims", sheikh: "#/bible" };

let DB = null, VIDS = {}, CAT = {}, IDX = [];
const state = { q: "", c: "", k: "", bk: "", sort: "freq", limit: 40, mode: "caller" };
const sheikhMode = () => state.mode === "sheikh";
const saved = new Set(JSON.parse(localStorage.getItem("saved") || "[]"));
const $view = document.getElementById("view");

async function boot() {
  document.body.insertAdjacentHTML("afterbegin", document.getElementById("tpl-icons").innerHTML);
  const lang = localStorage.getItem("lang") || "ar";
  if (lang !== "ar") {
    try { Object.assign(S, await (await fetch(`i18n/${lang}.json`)).json()); document.documentElement.lang = lang;
      document.documentElement.dir = S.dir || "ltr"; } catch { /* keep Arabic */ }
  }
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = T(el.dataset.i18n));
  const [db, vids] = await Promise.all([fetch("data/shubuhat.json").then(r => r.json()), fetch("data/videos.json").then(r => r.json())]);
  DB = db; VIDS = vids;
  // merged duplicates keep their old ids as aliases: old links and bookmarks still open the merged entry
  const AL = DB.alias || {};
  [...saved].forEach(id => { if (AL[id]) { saved.delete(id); saved.add(AL[id]); } });
  localStorage.setItem("saved", JSON.stringify([...saved]));
  DB.cats.forEach(c => CAT[c.key] = c);
  IDX = DB.items.map(it => ({ it, q: norm(it.q), body: norm([it.a, ...(it.p || []), ...(it.tags || [])].join(" ")) }));
  document.getElementById("updated").textContent = `${T("updated")}: ${new Date(DB.updated).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" })}`;
  window.addEventListener("hashchange", route);
  route();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").then(reg => {
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update(); });
      setInterval(() => reg.update(), 30 * 60 * 1000);
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) updateBar(); });
  }
}

function updateBar() {
  if (document.querySelector(".updbar")) return;
  const b = document.createElement("div"); b.className = "updbar"; b.setAttribute("role", "status");
  b.innerHTML = `<span>${T("updateReady")}</span><button type="button">${T("updateNow")}</button>`;
  b.querySelector("button").onclick = () => location.reload();
  document.body.append(b);
}

function parseHash() {
  const h = location.hash.slice(1) || "/";
  const [path, qs] = h.split("?");
  return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(qs || "") };
}

function route() {
  const { parts, params } = parseHash();
  const sItem = parts[0] === "s" && DB && BYID()[parts[1]];
  const tab = parts[0] === "videos" || parts[0] === "v" ? "videos" : parts[0] === "saved" ? "saved" : parts[0] === "about" ? "about"
    : parts[0] === "bible" || (sItem && sItem.b) ? "bible" : parts[0] === "muslims" || (sItem && modeOf(sItem) === "muslim") ? "muslims" : "home";
  document.querySelectorAll(".tabs a").forEach(a => a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = `${T("appName")} · فهرس حوارات الشيخ زين خير الله`;
  if (parts[0] === "s" && parts[1]) return renderDetail(parts[1]);
  if (parts[0] === "v" && parts[1]) return renderVideo(parts[1]);
  if (parts[0] === "videos") return renderVideos(params.get("q") || "");
  if (parts[0] === "saved") return renderSaved();
  if (parts[0] === "about") return renderAbout();
  state.q = params.get("q") || ""; state.c = params.get("c") || ""; state.k = params.get("k") || "";
  state.bk = params.get("b") || ""; state.sort = params.get("s") || "freq"; state.limit = 40;
  state.mode = parts[0] === "bible" ? "sheikh" : parts[0] === "muslims" ? "muslim" : "caller";
  renderHome();
}

function setHome(patch) {
  Object.assign(state, patch);
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q); if (state.c) p.set("c", state.c); if (state.k) p.set("k", state.k);
  if (state.sort !== "freq") p.set("s", state.sort); if (state.bk) p.set("b", state.bk);
  history.replaceState(null, "", MODE_HASH[state.mode] + (p.toString() ? "?" + p : ""));
  state.limit = 40;
  renderResults();
}

function filtered({ ignoreCat = false } = {}) {
  const terms = norm(state.q).split(/\s+/).filter(Boolean);
  let out = [];
  for (const r of IDX) {
    if (modeOf(r.it) !== state.mode) continue;
    if (state.bk && !(r.it.bk || []).includes(state.bk)) continue;
    if (!ignoreCat && state.c && r.it.c !== state.c) continue;
    if (state.k && !(r.it.k || []).includes(state.k)) continue;
    let score = 0, ok = true;
    for (const t of terms) {
      if (r.q.includes(t)) score += 3; else if (r.body.includes(t)) score += 1; else { ok = false; break; }
    }
    if (ok) out.push([score, r.it]);
  }
  out.sort((a, b) => terms.length && b[0] !== a[0] ? b[0] - a[0]
    : state.sort === "alpha" ? a[1].q.localeCompare(b[1].q, "ar") : (b[1].n - a[1].n) || (b[1].clips.length - a[1].clips.length));
  return out.map(x => x[1]);
}

function highlight(text) {
  const terms = state.q.trim().split(/\s+/).filter(t => t.length > 1);
  let s = esc(text);
  if (!terms.length) return s;
  // highlight on the normalised form, mapped back by building a tolerant regex per term
  for (const t of terms) {
    const pat = [...norm(t)].map(ch => ({ "ا": "[اأإآٱ]", "ي": "[يى]", "ه": "[هة]", "و": "[وؤ]" }[ch] || ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + "[\\u064B-\\u065F\\u0670\\u0640]*").join("");
    try { s = s.replace(new RegExp(`(${pat})`, "gi"), "<mark>$1</mark>"); } catch { /* ignore */ }
  }
  return s;
}

function renderHome() {
  const sm = sheikhMode(), mm = state.mode === "muslim";
  const mine = DB.items.filter(it => modeOf(it) === state.mode);
  const vidsN = new Set(mine.flatMap(it => it.clips.map(c => c.v))).size;
  $view.innerHTML = `
  <section class="intro enter">
    <div>
      <h1>${T(sm ? "bibleTitle" : mm ? "muslimsTitle" : "heroTitle")}</h1>
      <p>${T(sm ? "bibleText" : mm ? "muslimsText" : "heroText")}</p>
      <div class="figures">
        <div class="figure"><b>${num(mine.length)}</b><span>${T(sm ? "figIssues" : mm ? "figQuestions" : "figShubuhat")}</span></div>
        <div class="figure"><b>${num(mine.reduce((s, it) => s + it.clips.length, 0))}</b><span>${T("figClips")}</span></div>
        <div class="figure"><b>${num(vidsN)}</b><span>${T("figVideos")}</span></div>
      </div>
    </div>
    <div class="portrait"><img src="img/sheikh.jpg" alt="الشيخ زين خير الله" width="132" height="132"></div>
  </section>
  <label class="searchbar ${state.q ? "has-q" : ""}">
    ${icon("search")}
    <input id="q" type="search" placeholder="${T(sm ? "searchBible" : mm ? "searchMuslims" : "search")}" value="${esc(state.q)}" autocomplete="off" enterkeyhint="search">
    <button class="clear-btn" type="button" aria-label="مسح">${icon("close")}</button>
  </label>
  <div class="chips" id="chips"></div>
  <div class="filters-m"><select class="select" id="k-m"></select><select class="select" id="s-m"></select></div>
  <div class="layout">
    <aside class="side">
      <div class="group"><h2>${T("sections")}</h2><ul class="cat-list" id="cats"></ul></div>
      <div class="group"><h2>${T(sm ? "book" : mm ? "askerM" : "asker")}</h2><select class="select" id="k"></select></div>
    </aside>
    <section>
      <div class="toolbar"><span class="count" id="count"></span><select class="select" id="s"></select></div>
      <div class="list" id="list"></div>
      <div class="more" id="more"></div>
    </section>
  </div>`;
  const q = document.getElementById("q");
  let tm;
  q.addEventListener("input", () => { clearTimeout(tm); q.closest(".searchbar").classList.toggle("has-q", !!q.value);
    tm = setTimeout(() => setHome({ q: q.value }), 150); });
  q.closest(".searchbar").querySelector(".clear-btn").onclick = () => { q.value = ""; q.closest(".searchbar").classList.remove("has-q"); setHome({ q: "" }); q.focus(); };
  const books = {};
  mine.forEach(it => (it.bk || []).forEach(b => books[b] = (books[b] || 0) + 1));
  const askerOpts = sm
    ? `<option value="">${T("anyBook")}</option>` + Object.keys(books).sort((a, b) => books[b] - books[a])
        .map(b => `<option value="${esc(b)}" ${state.bk === b ? "selected" : ""}>${esc(b)} (${num(books[b])})</option>`).join("")
    : `<option value="">${T(mm ? "askerM" : "asker")}: ${T("anyAsker")}</option>` + (mm ? ASKERS_M : ASKERS).map(a => `<option ${state.k === a ? "selected" : ""}>${a}</option>`).join("");
  const sortOpts = `<option value="freq">${T("sortFreq")}</option><option value="alpha" ${state.sort === "alpha" ? "selected" : ""}>${T("sortAlpha")}</option>`;
  for (const id of ["k", "k-m"]) { const el = document.getElementById(id); el.innerHTML = askerOpts; el.onchange = () => setHome(sm ? { bk: el.value } : { k: el.value }); }
  for (const id of ["s", "s-m"]) { const el = document.getElementById(id); el.innerHTML = sortOpts; el.onchange = () => setHome({ sort: el.value }); }
  new IntersectionObserver(es => { if (es[0].isIntersecting && DB) { state.limit += 40; renderList(); } }).observe(document.getElementById("more"));
  renderResults();
}

let LAST = [];
function renderResults() {
  const base = filtered({ ignoreCat: true });
  const counts = {};
  base.forEach(it => counts[it.c] = (counts[it.c] || 0) + 1);
  const catBtn = (key, label, n, cls) => `<${cls === "chip" ? "button" : "li"}${cls === "chip" ? ` class="chip" type="button" data-c="${key}" aria-pressed="${state.c === key}"` : ""}>${cls === "chip"
    ? `${esc(label)}<span class="n">${num(n)}</span>`
    : `<button class="cat-btn" type="button" data-c="${key}" aria-pressed="${state.c === key}"><span class="lbl"><span class="dot"></span>${esc(label)}</span><span class="n">${num(n)}</span></button>`}</${cls === "chip" ? "button" : "li"}>`;
  const cats = DB.cats.filter(c => counts[c.key]);
  document.getElementById("cats").innerHTML = catBtn("", T("all"), base.length) + cats.map(c => catBtn(c.key, c.name, counts[c.key])).join("");
  document.getElementById("chips").innerHTML = catBtn("", T("all"), base.length, "chip") + cats.map(c => catBtn(c.key, c.name, counts[c.key], "chip")).join("");
  document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => setHome({ c: b.dataset.c }));
  LAST = state.c ? base.filter(it => it.c === state.c) : base;
  document.getElementById("count").textContent = `${num(LAST.length)} ${T("results")}`;
  renderList();
}

function card(it) {
  return `<a class="card" href="#/s/${it.id}">
    <h3>${highlight(it.q)}</h3>
    <p>${highlight(it.a)}</p>
    <div class="row"><span class="tag">${esc(CAT[it.c]?.name || "")}</span>
      <span class="sep">${T("askedTimes", it.n)}</span>
      ${(it.k || []).length ? `<span class="sep">${esc(it.k.join("، "))}</span>` : ""}</div>
  </a>`;
}

function renderList() {
  const list = document.getElementById("list"); if (!list) return;
  list.innerHTML = LAST.length ? LAST.slice(0, state.limit).map(card).join("") : `<div class="empty">${T("noResults")}</div>`;
  document.getElementById("more").textContent = LAST.length > state.limit ? T("more") : "";
}

const BYID = () => (BYID.m ||= (() => {
  const m = Object.fromEntries(DB.items.map(i => [i.id, i]));
  for (const [old, id] of Object.entries(DB.alias || {})) if (m[id] && !m[old]) m[old] = m[id];
  return m;
})());

function renderDetail(id) {
  const it = BYID()[id];
  if (!it) { $view.innerHTML = `<div class="empty">${T("noResults")}</div>`; return; }
  const refs = it.refs || [];
  const quran = refs.filter(r => r.type === "quran" && r.text);
  const other = refs.filter(r => r.type !== "quran");
  document.title = `${it.q} · ${T("appName")}`;
  $view.innerHTML = `
  <a class="back" href="${MODE_HASH[modeOf(it)]}${it.c ? "?c=" + it.c : ""}">${icon("back", "ic-dir")}${esc(it.b ? T("tabBible") : modeOf(it) === "muslim" ? T("backMuslims") + " · " + (CAT[it.c]?.name || "") : (CAT[it.c]?.name || T("backToList")))}</a>
  <div class="detail enter">
    <article class="doc">
      <div class="kicker"><span>${esc(CAT[it.c]?.name || "")}</span>${it.b ? `<span class="sep">${T("raisedBySheikh")}</span>` : ""}<span class="sep">${T("askedTimes", it.n)}</span>${!it.b && (it.k || []).length ? `<span class="sep">${esc(it.k.join("، "))}</span>` : ""}</div>
      <h1>${esc(it.q)}</h1>
      <h2>${T(it.b ? "theIssue" : "theAnswer")}</h2>
      <p class="answer">${esc(it.a)}</p>
      ${(it.p || []).length ? `<h2>${T(it.b ? "issuePoints" : "points")}</h2><ul class="points">${it.p.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${quran.length || other.length ? `<h2>${T("evidence")}</h2>` : ""}
      ${quran.map(r => `<blockquote class="verse"><q>${esc(r.text)} ۝${num(r.ayah)}</q><cite>${esc(r.surahName)} · ${T("verseNum")} ${num(r.ayah)}</cite></blockquote>`).join("")}
      ${other.map(r => r.type === "bible"
        ? `<blockquote class="cite-plain">${r.ok ? `<q>${esc(r.text)}</q><cite>${esc(r.ref)} · ${T("svdSource")}</cite>` : `<cite>${esc(r.ref)} · ${T("unverifiedVerse")}</cite>`}</blockquote>`
        : `<blockquote class="cite-plain">${r.quote ? `<q>${esc(r.quote)}</q>` : ""}<cite>${esc(r.ref)}</cite></blockquote>`).join("")}
      ${it.partial ? `<p class="note">${T("partialNote")}</p>` : ""}
      <div class="actions">
        ${it.clips.length ? `<button class="btn primary" id="watch" type="button">${icon("play", "fill")}${T("watchAnswer")}</button>` : ""}
        <button class="btn" id="share" type="button">${icon("share")}${T("share")}</button>
        <button class="btn" id="save" type="button" aria-pressed="${saved.has(it.id)}">${icon("bookmark")}<span>${saved.has(it.id) ? T("saved") : T("save")}</span></button>
      </div>
      <p class="note">${T("summaryNote")}</p>
    </article>
    <aside class="clips">
      <h2>${T(it.b ? "whereRaised" : "whereAnswered")} · ${T("clipsN", num(it.clips.length))}</h2>
      <div id="player-slot"></div>
      ${it.clips.map((c, i) => clipRow(c, i)).join("")}
    </aside>
  </div>`;
  document.getElementById("share").onclick = () => share(it.q, location.href);
  document.getElementById("watch")?.addEventListener("click", () => play(it.clips[0]));
  document.getElementById("save").onclick = e => toggleSave(it.id, e.currentTarget);
  $view.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); play(it.clips[+b.dataset.play]); });
  scrollTo(0, 0);
}

function clipRow(c, i) {
  const v = VIDS[c.v] || [c.v, "video"];
  const url = `https://www.youtube.com/watch?v=${c.v}${c.t ? `&t=${c.t}s` : ""}`;
  return `<a class="clip" href="${url}" target="_blank" rel="noopener" data-play="${i}">
    <span class="ts">${icon("play", "fill")}${fmtTime(c.t || 0)}</span>
    <span class="t">${esc(v[0])}</span>
    <span class="k">${T(v[1])}</span></a>`;
}

function play(c) {
  const slot = document.getElementById("player-slot");
  slot.innerHTML = `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${c.v}?start=${c.t || 0}&autoplay=1&rel=0" title="المقطع" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
    <a class="btn" href="https://www.youtube.com/watch?v=${c.v}&t=${c.t || 0}s" target="_blank" rel="noopener">${icon("external")}${T("openYoutube")}</a>`;
  slot.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function toggleSave(id, btn) {
  saved.has(id) ? saved.delete(id) : saved.add(id);
  localStorage.setItem("saved", JSON.stringify([...saved]));
  btn.setAttribute("aria-pressed", saved.has(id));
  btn.querySelector("span").textContent = saved.has(id) ? T("saved") : T("save");
}

async function share(title, url) {
  if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { return; } }
  await navigator.clipboard?.writeText(url); toast(T("copied"));
}
function toast(msg) {
  let t = document.querySelector(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.append(t); }
  t.textContent = msg; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 1800);
}

function renderVideos(q) {
  const counts = {};
  DB.items.forEach(it => it.clips.forEach(c => counts[c.v] = (counts[c.v] || 0) + 1));
  const all = Object.entries(VIDS);
  const draw = () => {
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const rows = all.filter(([, v]) => terms.every(t => norm(v[0]).includes(t)))
      .sort((a, b) => (counts[b[0]] || 0) - (counts[a[0]] || 0));
    document.getElementById("vcount").textContent = `${num(rows.length)} ${T("results")}`;
    document.getElementById("vlist").innerHTML = rows.slice(0, 300).map(([id, v]) => `
      <div class="vrow"><div class="t"><a href="${counts[id] ? `#/v/${id}` : `https://www.youtube.com/watch?v=${id}`}" ${counts[id] ? "" : 'target="_blank" rel="noopener"'}>${esc(v[0])}</a>
      <div class="k">${T(v[1])}${v[2] ? ` · ${fmtTime(v[2])}` : ""}</div></div>
      <span class="n">${counts[id] ? `${num(counts[id])} ${T("figShubuhat")}` : `<span class="meta">${T("pending")}</span>`}</span></div>`).join("");
  };
  $view.innerHTML = `<label class="searchbar">${icon("search")}<input id="vq" type="search" placeholder="${T("searchVideos")}" value="${esc(q)}"></label>
    <div class="toolbar" style="margin-top:16px"><span class="count" id="vcount"></span></div><div id="vlist"></div>`;
  const inp = document.getElementById("vq"); let tm;
  inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { q = inp.value; history.replaceState(null, "", "#/videos" + (q ? "?q=" + encodeURIComponent(q) : "")); draw(); }, 150); };
  draw();
}

function renderVideo(vid) {
  const v = VIDS[vid] || [vid, "video"];
  const items = DB.items.filter(it => it.clips.some(c => c.v === vid))
    .map(it => [it.clips.find(c => c.v === vid).t || 0, it]).sort((a, b) => a[0] - b[0]);
  $view.innerHTML = `<a class="back" href="#/videos">${icon("back", "ic-dir")}${T("tabVideos")}</a>
    <div class="prose enter"><h1>${esc(v[0])}</h1><p><a class="btn" href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">${icon("external")}${T("openYoutube")}</a></p>
    <h2>${T("fromVideo")}</h2></div>
    <div class="list">${items.map(([t, it]) => `<a class="card" href="#/s/${it.id}"><h3>${esc(it.q)}</h3><div class="row"><span class="tag">${fmtTime(t)}</span><span class="sep">${esc(CAT[it.c]?.name || "")}</span></div></a>`).join("")}</div>`;
  scrollTo(0, 0);
}

function renderSaved() {
  const items = DB.items.filter(it => saved.has(it.id));
  $view.innerHTML = items.length ? `<div class="list enter">${items.map(card).join("")}</div>` : `<div class="empty">${T("noSaved")}</div>`;
}

function renderAbout() {
  const st = DB.stats;
  $view.innerHTML = `<div class="prose enter">
    <h1>${T("tabAbout")}</h1>
    <p>يجمع هذا الفهرس الشبهات والأسئلة التي طرحها محاورو الشيخ زين خير الله من النصارى والملحدين وغيرهم في بثوثه ومقاطعه على قناتيه في يوتيوب، ويضع تحت كل شبهة خلاصة ردّه ونقاطه والأدلة التي ذكرها، مع روابط تفتح كل مقطع عند موضع الرد.</p>
    <h2>كيف صُنع</h2>
    <p>فُرّغت المقاطع آلياً من الترجمة العربية في يوتيوب، ثم استُخرجت منها الشبهات وخلاصات الردود، وجُمعت الشبهات المتكررة في مدخل واحد. الآيات المعروضة تُطابَق مع نص المصحف قبل نشرها، وما لم يتطابق يُحذف.</p>
    <p>عدد المقاطع والبثوث في القناتين ${num(st.totalVideos)}، فُهرس منها حتى الآن ${num(st.indexedVideos)}، ويُحدَّث الفهرس كلما اكتملت دفعة جديدة.</p>
    <h2>تنبيه</h2>
    <p>هذا فهرس غير رسمي ولا يمثّل الشيخ. التفريغ الآلي قد يخطئ، والخلاصة لا تغني عن سماع الرد كاملاً، فإن وجدت خطأ فالمرجع هو المقطع.</p>
    <h2>القنوات</h2>
    <ul><li><a class="tag" href="https://www.youtube.com/@Zaink-r8q" target="_blank" rel="noopener">قناة زين خير الله الرسمية</a></li>
    <li><a class="tag" href="https://www.youtube.com/@قناةزينخيرالله" target="_blank" rel="noopener">قناة زين خير الله</a></li></ul>
  </div>`;
}

boot().catch(e => { $view.innerHTML = `<div class="empty">تعذّر تحميل البيانات</div>`; console.error(e); });
