/* شبهات وردود — vanilla SPA. Data: data/shubuhat.json + data/videos.json. Strings: i18n/<lang>.json */
"use strict";

const S = {            // UI strings (Arabic default). Other languages: i18n/<lang>.json overrides these keys.
  appName: "شبهات وردود", appSub: "من حوارات الشيخ زين خير الله", unofficial: "فهرس مستقل غير رسمي",
  tabShubuhat: "شبهات غير المسلمين", tabMuslims: "أسئلة المسلمين", tabVideos: "المقاطع", tabSaved: "المحفوظة", tabAbout: "عن الفهرس",
  heroTitle: "شبهات غير المسلمين التي طُرحت على الشيخ زين خير الله، وكيف ردّ عليها",
  muslimsTitle: "أسئلة المسلمين التي أجاب عنها الشيخ زين خير الله",
  muslimsText: "أسئلة طرحها مسلمون على الشيخ في بثوثه: في العقيدة والفقه والقرآن والسنة والأسرة، وكيف يرد المسلم على ما يسمعه. مع كل سؤال خلاصة جوابه، ورابط يفتح الحوار الذي أُخذت منه عند طرح السؤال",
  figQuestions: "سؤالاً", searchMuslims: "بحث في أسئلة المسلمين", backMuslims: "أسئلة المسلمين",
  heroText: "مع كل شبهة خلاصة ردّه بلغة واضحة، ورابط يفتح الحوار الذي أُخذت منه الخلاصة عند طرح السؤال. والشبهة التي تكررت جُمعت في مدخل واحد يدلّك على المواضع الأخرى التي تناولها الشيخ فيها",
  figShubuhat: "شبهة", figClips: "إحالة إلى مقطع", figClipsTail: "إلى موضع الحوار", figVideos: "مقطع وبث مفهرس",
  search: "بحث في الشبهات", searchVideos: "بحث في عناوين المقاطع",
  sections: "الأبواب", all: "كل الأبواب", asker: "صاحب الشبهة", askerM: "السائل", anyAsker: "الكل",
  sortFreq: "الأكثر طرحاً", sortAlpha: "أبجدياً", results: "نتيجة",
  // Arabic counted nouns: [one, two, two after a preposition, 3–10, 11–99, 100+/other]; # is the number
  forms: {
    place: ["موضع واحد", "موضعان", "موضعين", "# مواضع", "# موضعاً", "# موضع"],
    clip: ["مقطع واحد", "مقطعان", "مقطعين", "# مقاطع", "# مقطعاً", "# مقطع"],
    time: ["مرة واحدة", "مرتان", "مرتين", "# مرات", "# مرة", "# مرة"],
    result: ["نتيجة واحدة", "نتيجتان", "نتيجتين", "# نتائج", "# نتيجة", "# نتيجة"],
    entry: ["مدخل واحد", "مدخلان", "مدخلين", "# مداخل", "# مدخلاً", "# مدخل"],
    shubha: ["شبهة واحدة", "شبهتان", "شبهتين", "# شبهات", "# شبهة", "# شبهة"],
    question: ["سؤال واحد", "سؤالان", "سؤالين", "# أسئلة", "# سؤالاً", "# سؤال"],
    issue: ["إشكال واحد", "إشكالان", "إشكالين", "# إشكالات", "# إشكالاً", "# إشكال"],
    ref: ["إحالة واحدة", "إحالتان", "إحالتين", "# إحالات", "# إحالة", "# إحالة"],
    indexed: ["مقطع مفهرس", "مقطعان مفهرسان", "مقطعين مفهرسين", "# مقاطع مفهرسة", "# مقطعاً مفهرساً", "# مقطع مفهرس"],
  },
  // "111 موضعاً في 98 مقطعاً": how many places the entry gathers, and in how many different videos
  placesIn: (n, nv) => n === nv ? count(nv, "clip") : `${count(n, "place")} في ${count(nv, "clip", true)}`,
  askedTimes: n => count(n, "place"), clipsN: n => typeof n === "number" ? count(n, "clip") : `${n} مقطع`,
  noResults: "لا نتائج. جرّب كلمة أقصر أو باباً آخر", more: "عرض المزيد",
  backToList: "شبهات غير المسلمين", theAnswer: "خلاصة الرد", points: "نقاط الرد", evidence: "الأدلة التي ذكرها",
  evidenceHere: "الأدلة التي ذكرها في هذا الحوار", evidenceOther: "أدلة ذكرها في حوارات أخرى عن المسألة نفسها",
  whereAnswered: "أين ردّ عليها", watchHere: "شاهد هنا", openYoutube: "افتح في يوتيوب",
  share: "مشاركة", watchAnswer: "شاهد الحوار", save: "حفظ", saved: "محفوظة", copied: "نُسخ الرابط", updateReady: "أُضيفت شبهات وردود جديدة", updateNow: "تحديث",
  srcTitle: "مصدر هذه الخلاصة", srcTitleB: "مصدر هذا الإشكال",
  srcNote: t => `أُخذت الخلاصة من هذا الحوار. يبدأ ${t} بطرح السؤال، ثم يأتي الرد`,
  srcNoteB: t => `هنا طرح الشيخ الإشكال، ويبدأ الموضع ${t}`, fromStart: "من أول المقطع", at: t => `عند ${t}`,
  otherTitle: "مواضع أخرى تناول فيها الشيخ المسألة", otherTitleB: "مواضع أخرى طرح فيها الشيخ الإشكال",
  otherNote: "قد تختلف صياغة السؤال والرد من حوار إلى آخر",
  showAll: n => `عرض كل المواضع (${num(n)})`, startsAt: "يبدأ الحوار عند",
  report: "الإبلاغ عن خطأ",
  partialNote: "الرد في هذا الموضع لم يكتمل في التفريغ، فارجع إلى المقطع",
  summaryNote: "هذه خلاصة مستخرجة آلياً من تفريغ المقطع، والمرجع كلام الشيخ في المقطع نفسه",
  live: "بث", video: "مقطع", short: "قصير", noSaved: "لم تحفظ شيئاً بعد. اضغط «حفظ» في صفحة أي شبهة",
  indexed: "مفهرس", pending: "لم يُفهرس بعد", fromVideo: "ما ورد في هذا المقطع",
  tabBible: "إشكالات على الكتاب المقدس", tabTools: "أدوات",
  tabShubuhatShort: "الشبهات", tabMuslimsShort: "أسئلة المسلمين", tabBibleShort: "الكتاب المقدس",
  toolsText: "أدوات مبنية على الفهرس نفسه، تعين على البحث والتحضير للحوار",
  bibleTitle: "إشكالات طرحها الشيخ بنفسه على الكتاب المقدس",
  bibleText: pct => `تناقضات ونصوص مشكلة وأسئلة وجّهها الشيخ لمحاوريه من النصارى، مع رابط الموضع الذي طرح فيه كل إشكال. النصوص المعروضة من ترجمة فاندايك العربية (١٨٦٥)، وقد طوبق ${pct} منها آلياً مع ما قاله الشيخ. ما بقي إما استُرجع برقم الشاهد وحده وإما لم نعثر عليه، وتجد حالة كل نص تحته`,
  figIssues: "إشكالاً", book: "السفر", anyBook: "كل الأسفار", raisedBySheikh: "طرحه الشيخ",
  theIssue: "عرض الإشكال", issuePoints: "نقاط الإشكال", whereRaised: "أين طرحه", searchBible: "بحث في الإشكالات",
  unverifiedVerse: "لم نعثر على هذا الشاهد في الترجمة، فارجع إلى المقطع", svdSource: "ترجمة فاندايك",
  svdMatched: "طوبق مع كلام الشيخ", svdByRef: "استُرجع برقم الشاهد ولم يُطابَق لفظه",
  updated: "آخر تحديث", verseNum: "الآية", footNote: "فهرس مستقل غير رسمي. الخلاصات مستخرجة من تفريغ المقاطع، والمرجع كلام الشيخ في المقطع نفسه",
};
const T = (k, ...a) => typeof S[k] === "function" ? S[k](...a) : (S[k] ?? k);
// count(111, "place") -> "١١١ موضعاً"; gen = after a preposition (only the dual changes: "في مقطعين")
const PLURAL = new Intl.PluralRules("ar");
const count = (n, w, gen = false) => {
  const f = S.forms[w], c = PLURAL.select(n);
  return (c === "one" ? f[0] : c === "two" ? f[gen ? 2 : 1] : c === "few" ? f[3] : c === "many" ? f[4] : f[5]).replace("#", num(n));
};
// the counted noun alone, to sit under a big number ("شبهة" under ٢٬٧٣٣)
const unit = (n, w) => { const c = PLURAL.select(n), f = S.forms[w]; return (c === "few" ? f[3] : c === "many" ? f[4] : f[5]).replace("# ", ""); };
const digits = s => String(s ?? "").replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);   // "إشعياء 46:9" -> "إشعياء ٤٦:٩"
const placesOf = it => T("placesIn", it.n ?? it.clips.length, it.nv ?? new Set(it.clips.map(c => c.v)).size);

/* Extension contract for feature modules (app/search.js, app/features/*.js load after this file):
   SH.routes[name] = { tab: "tools"|<nav tab>, render(parts, params) }  -> handles #/<name>/...
   SH.tools.push({ href, title, desc })                                  -> listed on #/tools
   SH.hooks.{home,results,detail,video}.push(fn)                         -> called after each render
   SH.search = { build(items) -> records with .it, match(record, query) -> score>0 | 0/null, highlight?(text, query) }
   SH.shareItem = it => {...}                                            -> replaces the plain share button
   SH.strings(obj)                                                       -> adds UI strings
   After boot: SH.DB, SH.VIDS, SH.CAT, SH.BYID(), helpers below. */
const SH = window.SH = { routes: {}, tools: [], hooks: { home: [], results: [], detail: [], video: [] }, search: null, shareItem: null,
  strings: o => Object.assign(S, o),
  // permanent, shareable address of an entry: its static page (built by scripts/build_feature_static.py into app/q/<id>/)
  itemUrl: it => new URL(`q/${it.id}/`, location.href.split("#")[0]).href };
const runHooks = (name, ...args) => SH.hooks[name].forEach(f => { try { f(...args); } catch (e) { console.error(name, e); } });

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
// asker filter: every background present in the section, most frequent first (labels are unified in build_data.py)
const askerList = items => {
  const n = {};
  items.forEach(it => (it.k || []).forEach(k => n[k] = (n[k] || 0) + 1));
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
};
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
  registerSW();  // before the data download, so the first visit is already controlled on the next open
  const [db, vids] = await Promise.all([fetch("data/shubuhat.json").then(r => r.json()), fetch("data/videos.json").then(r => r.json())]);
  DB = db; VIDS = vids;
  // merged duplicates keep their old ids as aliases: old links and bookmarks still open the merged entry
  const AL = DB.alias || {};
  [...saved].forEach(id => { if (AL[id]) { saved.delete(id); saved.add(AL[id]); } });
  localStorage.setItem("saved", JSON.stringify([...saved]));
  DB.cats.forEach(c => CAT[c.key] = c);
  Object.assign(SH, { DB, VIDS, CAT, BYID, T, num, count, unit, digits, placesOf, esc, icon, norm, fmtTime, card, clipRow, play, share, toast, modeOf, saved, toggleSave, view: $view, MODE_HASH });
  IDX = SH.search?.build ? SH.search.build(DB.items)
    : DB.items.map(it => ({ it, q: norm(it.q), body: norm([it.a, ...(it.p || []), ...(it.tags || [])].join(" ")) }));
  SH.IDX = IDX;  // features reuse the search index instead of building their own
  document.getElementById("updated").textContent = `${T("updated")}: ${new Date(DB.updated).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" })}`;
  // feature scripts (defer, after app.js) must have registered their routes before the first route()
  if (document.readyState === "loading") await new Promise(r => document.addEventListener("DOMContentLoaded", r, { once: true }));
  window.addEventListener("hashchange", route);
  route();
}

function registerSW() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(reg => {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update(); });
    setInterval(() => reg.update(), 30 * 60 * 1000);
  }).catch(e => console.warn("sw", e));
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) updateBar(); });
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
  const ext = parts[0] === "tools" ? { tab: "tools", render: renderTools } : SH.routes[parts[0]];
  if (ext) {
    document.querySelectorAll(".tabs a").forEach(a => a.dataset.tab === (ext.tab || "tools") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = `${T("appName")} · فهرس حوارات الشيخ زين خير الله`;
    try { ext.render(parts.slice(1), params); } catch (e) { console.error(e); $view.innerHTML = `<div class="empty">${T("noResults")}</div>`; }
    return scrollTo(0, 0);
  }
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
    if (SH.search?.match) {
      if (!terms.length) { out.push([0, r.it]); continue; }
      const sc = SH.search.match(r, state.q);
      if (sc > 0) out.push([sc, r.it]);
      continue;
    }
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
  if (SH.search?.highlight) return SH.search.highlight(text, state.q);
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
  const refsN = mine.reduce((s, it) => s + it.clips.length, 0);
  let intro;
  if (sm) {  // say how far the Bible texts were really checked, from the data itself
    const bib = mine.flatMap(it => (it.refs || []).filter(r => r.type === "bible"));
    const pct = new Intl.NumberFormat("ar-EG", { style: "percent" }).format(bib.length ? bib.filter(r => r.ok && r.m !== 0).length / bib.length : 0);
    intro = T("bibleText", pct);
  } else intro = T(mm ? "muslimsText" : "heroText");
  $view.innerHTML = `
  <section class="intro enter">
    <div>
      <h1>${T(sm ? "bibleTitle" : mm ? "muslimsTitle" : "heroTitle")}</h1>
      <p>${intro}</p>
      <div class="figures">
        <div class="figure"><b>${num(mine.length)}</b><span>${unit(mine.length, sm ? "issue" : mm ? "question" : "shubha")}</span></div>
        <div class="figure"><b>${num(refsN)}</b><span>${unit(refsN, "ref")} ${T("figClipsTail")}</span></div>
        <div class="figure"><b>${num(vidsN)}</b><span>${unit(vidsN, "indexed")}</span></div>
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
    : `<option value="">${T(mm ? "askerM" : "asker")}: ${T("anyAsker")}</option>` + askerList(mine)
        .map(([a, n]) => `<option value="${esc(a)}" ${state.k === a ? "selected" : ""}>${esc(a)} (${num(n)})</option>`).join("");
  const sortOpts = `<option value="freq">${T("sortFreq")}</option><option value="alpha" ${state.sort === "alpha" ? "selected" : ""}>${T("sortAlpha")}</option>`;
  for (const id of ["k", "k-m"]) { const el = document.getElementById(id); el.innerHTML = askerOpts; el.onchange = () => setHome(sm ? { bk: el.value } : { k: el.value }); }
  for (const id of ["s", "s-m"]) { const el = document.getElementById(id); el.innerHTML = sortOpts; el.onchange = () => setHome({ sort: el.value }); }
  new IntersectionObserver(es => { if (es[0].isIntersecting && DB) { state.limit += 40; renderList(); } }).observe(document.getElementById("more"));
  renderResults();
  runHooks("home", state, $view);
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
  document.getElementById("count").textContent = count(LAST.length, "result");
  renderList();
  runHooks("results", LAST, state, $view);
}

function card(it) {
  return `<a class="card" href="#/s/${it.id}">
    <h3>${highlight(it.q)}</h3>
    <p>${highlight(it.a)}</p>
    <div class="row"><span class="tag">${esc(CAT[it.c]?.name || "")}</span>
      <span class="sep">${placesOf(it)}</span>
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
  // refs[:pr] were cited in the dialogue the summary comes from; the rest in other dialogues of the same entry
  const pr = it.pr ?? refs.length;
  const own = refs.slice(0, pr), more = refs.slice(pr);
  const src = it.clips[0], rest = it.clips.slice(1);
  const FOLD = 8;
  const mode = modeOf(it);
  document.title = `${it.q} · ${T("appName")}`;
  $view.innerHTML = `
  <a class="back" href="${MODE_HASH[mode]}${it.c ? "?c=" + it.c : ""}">${icon("back", "ic-dir")}${esc(it.b ? T("tabBible") : mode === "muslim" ? T("backMuslims") : T("backToList"))}</a>
  <div class="detail enter">
    <article class="doc">
      <div class="kicker"><span>${esc(CAT[it.c]?.name || "")}</span>${it.b ? `<span class="sep">${T("raisedBySheikh")}</span>` : ""}<span class="sep">${placesOf(it)}</span>${!it.b && (it.k || []).length ? `<span class="sep">${esc(it.k.join("، "))}</span>` : ""}</div>
      <h1>${esc(it.q)}</h1>
      <h2>${T(it.b ? "theIssue" : "theAnswer")}</h2>
      <p class="answer">${esc(it.a)}</p>
      ${(it.p || []).length ? `<h2>${T(it.b ? "issuePoints" : "points")}</h2><ul class="points">${it.p.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${own.length ? `<h2>${T(more.length ? "evidenceHere" : "evidence")}</h2>${refsHtml(own)}` : ""}
      ${more.length ? `<h2>${T("evidenceOther")}</h2><div class="refs-other">${refsHtml(more)}</div>` : ""}
      ${it.partial ? `<p class="note">${T("partialNote")}</p>` : ""}
      <div class="actions">
        ${src ? `<button class="btn primary" id="watch" type="button">${icon("play", "fill")}${T("watchAnswer")}</button>` : ""}
        <button class="btn" id="share" type="button">${icon("share")}${T("share")}</button>
        <button class="btn" id="save" type="button" aria-pressed="${saved.has(it.id)}">${icon("bookmark")}<span>${saved.has(it.id) ? T("saved") : T("save")}</span></button>
      </div>
      <p class="note">${T("summaryNote")} · <a class="report" href="${reportUrl(it)}" target="_blank" rel="noopener">${T("report")}</a></p>
    </article>
    <aside class="clips">
      ${src ? `<h2>${T(it.b ? "srcTitleB" : "srcTitle")}</h2>
      <div id="player-slot"></div>
      ${clipRow(src, 0)}
      <p class="clip-note">${T(it.b ? "srcNoteB" : "srcNote", src.t ? T("at", fmtTime(src.t)) : T("fromStart"))}</p>` : `<div id="player-slot"></div>`}
      ${rest.length ? `<h2 class="clips-more">${T(it.b ? "otherTitleB" : "otherTitle")} · ${num(rest.length)}</h2>
      <p class="clip-note">${T("otherNote")}</p>
      ${rest.map((c, i) => clipRow(c, i + 1)).join("")}
      ${rest.length > FOLD ? `<button class="btn showall" type="button" id="showall">${T("showAll", rest.length)}</button>` : ""}` : ""}
    </aside>
  </div>`;
  if (rest.length > FOLD) {
    const aside = $view.querySelector(".clips");
    aside.classList.add("folded");
    aside.querySelectorAll(".clip").forEach((el, i) => { if (i > FOLD) el.classList.add("fold"); });
    document.getElementById("showall").onclick = e => { aside.classList.remove("folded"); e.currentTarget.remove(); };
  }
  document.getElementById("share").onclick = () => SH.shareItem ? SH.shareItem(it) : share(it.q, location.href);
  document.getElementById("watch")?.addEventListener("click", () => play(src));
  document.getElementById("save").onclick = e => toggleSave(it.id, e.currentTarget);
  $view.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); play(it.clips[+b.dataset.play]); });
  scrollTo(0, 0);
  runHooks("detail", it, $view);
}

function refsHtml(refs) {
  const quran = refs.filter(r => r.type === "quran" && r.text), other = refs.filter(r => r.type !== "quran");
  return quran.map(r => `<blockquote class="verse"><q>${esc(r.text)} ۝${num(r.ayah)}</q><cite>${esc(r.surahName)} · ${T("verseNum")} ${num(r.ayah)}</cite></blockquote>`).join("")
    + other.map(r => r.type === "bible"
      ? `<blockquote class="cite-plain">${r.ok ? `<q>${esc(r.text)}</q><cite>${esc(digits(r.ref))} · ${T("svdSource")} · ${T(r.m === 0 ? "svdByRef" : "svdMatched")}</cite>`
        : `<cite>${esc(digits(r.ref))} · ${T("unverifiedVerse")}</cite>`}</blockquote>`
      : `<blockquote class="cite-plain">${r.quote ? `<q>${esc(r.quote)}</q>` : ""}<cite>${esc(digits(r.ref))}</cite></blockquote>`).join("");
}

// "report a mistake": a pre-filled GitHub issue on the public repo, carrying the entry id
function reportUrl(it) {
  const page = `${location.origin}${location.pathname}#/s/${it.id}`;
  const body = `المدخل: ${it.q}\nالرابط: ${page}\nالمعرّف: ${it.id}\n\nما الخطأ؟ (الخلاصة، التوقيت، الأدلة، الباب، السائل…)\n\n\nالصواب إن كنت تعرفه، ويفيدنا رابط المقطع مع الدقيقة:\n`;
  return `https://github.com/Hadri6/shubuhat/issues/new?title=${encodeURIComponent(`خطأ في المدخل ${it.id}`)}&body=${encodeURIComponent(body)}`;
}

function clipRow(c, i) {
  const v = VIDS[c.v] || [c.v, "video"];
  const url = `https://www.youtube.com/watch?v=${c.v}${c.t ? `&t=${c.t}s` : ""}`;
  return `<a class="clip" href="${url}" target="_blank" rel="noopener" data-play="${i}">
    <span class="ts" title="${T("startsAt")} ${fmtTime(c.t || 0)}">${icon("play", "fill")}${fmtTime(c.t || 0)}</span>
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
  const STEP = 120;
  let rows = [], shown = 0;
  const row = ([id, v]) => `
      <a class="vrow" href="${counts[id] ? `#/v/${id}` : `https://www.youtube.com/watch?v=${id}`}" ${counts[id] ? "" : 'target="_blank" rel="noopener"'}>
      <span class="t"><span class="vt">${esc(v[0])}</span><span class="k">${T(v[1])}${v[2] ? ` · ${fmtTime(v[2])}` : ""}</span></span>
      <span class="n">${counts[id] ? count(counts[id], "entry") : `<span class="meta">${T("pending")}</span>`}</span></a>`;
  const page = () => {  // progressive: the next STEP rows each time the sentinel comes into view
    document.getElementById("vlist").insertAdjacentHTML("beforeend", rows.slice(shown, shown + STEP).map(row).join(""));
    shown = Math.min(rows.length, shown + STEP);
    document.getElementById("vmore").textContent = shown < rows.length ? T("more") : "";
  };
  const draw = () => {
    const terms = norm(q).split(/\s+/).filter(Boolean);
    rows = all.filter(([, v]) => terms.every(t => norm(v[0]).includes(t)))
      .sort((a, b) => (counts[b[0]] || 0) - (counts[a[0]] || 0));
    document.getElementById("vcount").textContent = count(rows.length, "result");
    document.getElementById("vlist").innerHTML = ""; shown = 0; page();
  };
  $view.innerHTML = `<label class="searchbar">${icon("search")}<input id="vq" type="search" placeholder="${T("searchVideos")}" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label>
    <div class="toolbar vtoolbar"><span class="count" id="vcount"></span></div><div id="vlist" class="vlist"></div><div class="more" id="vmore"></div>`;
  const inp = document.getElementById("vq"); let tm;
  inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { q = inp.value; history.replaceState(null, "", "#/videos" + (q ? "?q=" + encodeURIComponent(q) : "")); draw(); }, 150); };
  draw();
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting || shown >= rows.length) return;
    page(); io.unobserve(es[0].target); io.observe(es[0].target);  // re-check: a tall screen may need another page
  }, { rootMargin: "600px" });
  io.observe(document.getElementById("vmore"));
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
  runHooks("video", vid, items, $view);
}

function renderTools() {
  $view.innerHTML = `<div class="prose enter"><h1>${T("tabTools")}</h1><p>${T("toolsText")}</p></div>
    <div class="tools enter">${SH.tools.map(t => `<a class="card tool" href="${esc(t.href)}"><h3>${esc(t.title)}</h3><p>${esc(t.desc || "")}</p>
      <span class="go">${icon("back", "ic-dir")}</span></a>`).join("")
    || `<div class="empty">${T("noResults")}</div>`}</div>`;
}

function renderSaved() {
  const items = DB.items.filter(it => saved.has(it.id));
  $view.innerHTML = items.length ? `<div class="list enter">${items.map(card).join("")}</div>` : `<div class="empty">${T("noSaved")}</div>`;
}

function renderAbout() {
  const st = DB.stats;
  $view.innerHTML = `<div class="prose enter">
    <h1>${T("tabAbout")}</h1>
    <p>فهرس مستقل غير رسمي، يجمع الشبهات والأسئلة التي طرحها محاورو الشيخ زين خير الله في بثوثه ومقاطعه على قناتيه في يوتيوب، من النصارى والملحدين والمسلمين وغيرهم. تحت كل مدخل خلاصة ردّه ونقاطه والأدلة التي ذكرها، ورابط يفتح الحوار الذي أُخذت منه الخلاصة.</p>
    <h2>كيف صُنع</h2>
    <p>فُرّغت أغلب المقاطع من الترجمة العربية الآلية في يوتيوب. ونحو ١٬٥٠٠ مقطع ليست لها ترجمة، ففُرّغت بنموذج Whisper لتحويل الكلام إلى نص على جهاز محلي. ثم استُخرجت من التفريغ الأسئلة وخلاصات الردود آلياً، وجُمع السؤال الذي تكرر في مدخل واحد.</p>
    <p>لكل خلاصة مصدر واحد هو الحوار الذي أُخذت منه، ويفتحه زر «شاهد الحوار» عند اللحظة التي طُرح فيها السؤال، فالرد يأتي بعدها بقليل. وتحت المصدر المواضع الأخرى التي تناول فيها الشيخ المسألة، وقد تختلف فيها الصياغة.</p>
    <p>الآيات تُطابَق مع نص المصحف قبل عرضها، وما لم يتطابق يُحذف. ونصوص الكتاب المقدس تُسترجع من ترجمة فاندايك العربية، ويُذكر تحت كل نص هل طوبق مع كلام الشيخ أم استُرجع برقم الشاهد وحده. أما الأحاديث والأقوال الأخرى فتُعرض كما وردت في كلامه، ولم يُتحقق من تخريجها.</p>
    <p>عدد المقاطع والبثوث في القناتين ${num(st.totalVideos)}، فُهرس منها حتى الآن ${num(st.indexedVideos)}، ويُحدَّث الفهرس كلما اكتملت دفعة جديدة.</p>
    <h2>المراجعة</h2>
    <p>الخلاصات آلية في أصلها، وتُراجَع على دفعات: يُصحَّح ما يظهر فيه خطأ في الخلاصة أو التوقيت أو الباب أو هوية السائل، ويُحذف ما لا يصح. ${st.reviewedOverrides ? `صُحح حتى الآن ${count(st.reviewedOverrides, "entry")}.` : ""}</p>
    <h2>إن وجدت خطأ</h2>
    <p>في صفحة كل مدخل رابط «الإبلاغ عن خطأ» يفتح نموذجاً جاهزاً في GitHub فيه رقم المدخل. اكتب فيه ما الخطأ، والصواب إن كنت تعرفه، ويفيدنا كثيراً رابط المقطع مع الدقيقة.</p>
    <h2>تنبيه</h2>
    <p>هذا الفهرس لا يمثّل الشيخ ولا فريقه. التفريغ الآلي قد يخطئ، والخلاصة لا تغني عن سماع الرد كاملاً، فالمرجع عند الاختلاف هو كلام الشيخ في المقطع.</p>
    <h2>القنوات</h2>
    <ul><li><a class="tag" href="https://www.youtube.com/@Zaink-r8q" target="_blank" rel="noopener">قناة زين خير الله الرسمية</a></li>
    <li><a class="tag" href="https://www.youtube.com/@قناةزينخيرالله" target="_blank" rel="noopener">قناة زين خير الله</a></li></ul>
  </div>`;
}

boot().catch(e => { $view.innerHTML = `<div class="empty">تعذّر تحميل البيانات</div>`; console.error(e); });
