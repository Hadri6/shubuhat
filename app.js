/* شبهات وردود — vanilla SPA. Data: data/shubuhat.json + data/videos.json.
   Languages: Arabic is the source (S below). Any other language = app/i18n/<lang>.json (UI) + app/data/i18n/<lang>/
   (items.json, quran.json, bible.json), loaded on demand. See I18N-GUIDE.md. */
"use strict";

/* ---------- language: ?lang= in the URL wins, then the last choice, then Arabic ---------- */
// code: [name in its own script, direction, number/date locale]
const LANGS = {
  ar: ["العربية", "rtl", "ar-EG"], en: ["English", "ltr", "en"], zh: ["中文（简体）", "ltr", "zh-CN"], hi: ["हिन्दी", "ltr", "hi-IN"],
  es: ["Español", "ltr", "es"], fr: ["Français", "ltr", "fr"], bn: ["বাংলা", "ltr", "bn-BD"], pt: ["Português", "ltr", "pt-BR"],
  ru: ["Русский", "ltr", "ru"], ur: ["اردو", "rtl", "ur-PK"], id: ["Bahasa Indonesia", "ltr", "id"],
  tr: ["Türkçe", "ltr", "tr-TR"], fa: ["فارسی", "rtl", "fa-IR"], sw: ["Kiswahili", "ltr", "sw"], ha: ["Hausa", "ltr", "ha"],
  de: ["Deutsch", "ltr", "de"], tl: ["Filipino", "ltr", "fil-PH"], ta: ["தமிழ்", "ltr", "ta-IN"], vi: ["Tiếng Việt", "ltr", "vi"],
  it: ["Italiano", "ltr", "it"], ko: ["한국어", "ltr", "ko-KR"],
};
const LANG = (() => {
  const q = new URLSearchParams(location.search).get("lang");
  if (q && LANGS[q]) { try { localStorage.setItem("lang", q); } catch { /* private mode */ } return q; }
  let s = null; try { s = localStorage.getItem("lang"); } catch { /* private mode */ }
  return LANGS[s] ? s : "ar";
})();
document.documentElement.lang = LANG;
document.documentElement.dir = LANGS[LANG][1];

/* UI strings, Arabic. A string with {0} {1} (or {name}) is a template: T(key, a, b) fills it. Counted nouns live in
   `forms` as {one, two, twoGen, few, many, other} per Intl.PluralRules, {n} being the number ("twoGen": the Arabic dual
   after a preposition). Other languages: app/i18n/<lang>.json carries the same keys (loaded into L, read before S). */
const S = {
  appName: "شبهات وردود", appSub: "من حوارات الشيخ زين خير الله", unofficial: "فهرس مستقل غير رسمي",
  docTitle: "{0} · فهرس حوارات الشيخ زين خير الله", sheikhName: "الشيخ زين خير الله", home: "الرئيسية", navLabel: "الأقسام",
  langLabel: "اللغة", clear: "مسح", loadError: "تعذّر تحميل البيانات", listSep: "، ",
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
  forms: {
    place: { one: "موضع واحد", two: "موضعان", twoGen: "موضعين", few: "{n} مواضع", many: "{n} موضعاً", other: "{n} موضع" },
    clip: { one: "مقطع واحد", two: "مقطعان", twoGen: "مقطعين", few: "{n} مقاطع", many: "{n} مقطعاً", other: "{n} مقطع" },
    time: { one: "مرة واحدة", two: "مرتان", twoGen: "مرتين", few: "{n} مرات", many: "{n} مرة", other: "{n} مرة" },
    result: { one: "نتيجة واحدة", two: "نتيجتان", twoGen: "نتيجتين", few: "{n} نتائج", many: "{n} نتيجة", other: "{n} نتيجة" },
    entry: { one: "مدخل واحد", two: "مدخلان", twoGen: "مدخلين", few: "{n} مداخل", many: "{n} مدخلاً", other: "{n} مدخل" },
    shubha: { one: "شبهة واحدة", two: "شبهتان", twoGen: "شبهتين", few: "{n} شبهات", many: "{n} شبهة", other: "{n} شبهة" },
    question: { one: "سؤال واحد", two: "سؤالان", twoGen: "سؤالين", few: "{n} أسئلة", many: "{n} سؤالاً", other: "{n} سؤال" },
    issue: { one: "إشكال واحد", two: "إشكالان", twoGen: "إشكالين", few: "{n} إشكالات", many: "{n} إشكالاً", other: "{n} إشكال" },
    ref: { one: "إحالة واحدة", two: "إحالتان", twoGen: "إحالتين", few: "{n} إحالات", many: "{n} إحالة", other: "{n} إحالة" },
    indexed: { one: "مقطع مفهرس", two: "مقطعان مفهرسان", twoGen: "مقطعين مفهرسين", few: "{n} مقاطع مفهرسة", many: "{n} مقطعاً مفهرساً", other: "{n} مقطع مفهرس" },
  },
  // "111 موضعاً في 98 مقطعاً": {0} = count(n, "place"), {1} = count(nv, "clip", gen)
  placesInTpl: "{0} في {1}",
  noResults: "لا نتائج. جرّب كلمة أقصر أو باباً آخر", notFound: "لم نجد هذه الصفحة. ربما نُقلت أو حُذفت", goHome: "إلى الصفحة الأولى", more: "عرض المزيد",
  backToList: "شبهات غير المسلمين", theAnswer: "خلاصة الرد", points: "نقاط الرد", evidence: "الأدلة التي ذكرها",
  evidenceHere: "الأدلة التي ذكرها في هذا الحوار", evidenceOther: "أدلة ذكرها في حوارات أخرى عن المسألة نفسها",
  whereAnswered: "أين ردّ عليها", watchHere: "شاهد هنا", openYoutube: "افتح في يوتيوب",
  share: "مشاركة", watchAnswer: "شاهد الحوار", save: "حفظ", saved: "محفوظة", copied: "نُسخ الرابط", updateReady: "أُضيفت شبهات وردود جديدة", updateNow: "تحديث", offlineReady: "محفوظ على الجهاز، يعمل دون اتصال", citedIn: "ذكره في", askerCited: "ذكرها السائل",
  srcTitle: "مصدر هذه الخلاصة", srcTitleB: "مصدر هذا الإشكال",
  srcNote: "أُخذت الخلاصة من هذا الحوار. يبدأ {0} بطرح السؤال، ثم يأتي الرد",
  srcNoteB: "هنا طرح الشيخ الإشكال، ويبدأ الموضع {0}", fromStart: "من أول المقطع", at: "عند {0}",
  otherTitle: "مواضع أخرى تناول فيها الشيخ المسألة", otherTitleB: "مواضع أخرى طرح فيها الشيخ الإشكال",
  otherNote: "قد تختلف صياغة السؤال والرد من حوار إلى آخر",
  showAll: "عرض كل المواضع ({0})", startsAt: "يبدأ الحوار عند",
  report: "الإبلاغ عن خطأ", reportTitle: "خطأ في المدخل {0}",
  reportBody: "المدخل: {0}\nالرابط: {1}\nالمعرّف: {2}\n\nما الخطأ؟ (الخلاصة، التوقيت، الأدلة، الباب، السائل…)\n\n\nالصواب إن كنت تعرفه، ويفيدنا رابط المقطع مع الدقيقة:\n",
  partialNote: "الرد في هذا الموضع لم يكتمل في التفريغ، فارجع إلى المقطع",
  summaryNote: "هذه خلاصة مستخرجة آلياً من تفريغ المقطع، والمرجع كلام الشيخ في المقطع نفسه",
  live: "بث", video: "مقطع", short: "قصير", noSaved: "لم تحفظ شيئاً بعد. اضغط «حفظ» في صفحة أي شبهة",
  indexed: "مفهرس", pending: "لم يُفهرس بعد", fromVideo: "ما ورد في هذا المقطع",
  tabBible: "إشكالات على الكتاب المقدس", tabTools: "أدوات",
  tabShubuhatShort: "الشبهات", tabMuslimsShort: "أسئلة المسلمين", tabBibleShort: "الكتاب المقدس",
  toolsText: "أدوات مبنية على الفهرس نفسه، تعين على البحث والتحضير للحوار",
  bibleTitle: "إشكالات طرحها الشيخ بنفسه على الكتاب المقدس",
  bibleText: "تناقضات ونصوص مشكلة وأسئلة وجّهها الشيخ لمحاوريه من النصارى، مع رابط الموضع الذي طرح فيه كل إشكال. النصوص المعروضة من ترجمة فاندايك العربية (١٨٦٥)، وقد طوبق {0} منها آلياً مع ما قاله الشيخ. ما بقي إما استُرجع برقم الشاهد وحده وإما لم نعثر عليه، وتجد حالة كل نص تحته",
  figIssues: "إشكالاً", book: "السفر", anyBook: "كل الأسفار", raisedBySheikh: "طرحه الشيخ",
  theIssue: "عرض الإشكال", issuePoints: "نقاط الإشكال", whereRaised: "أين طرحه", searchBible: "بحث في الإشكالات",
  unverifiedVerse: "لم نعثر على هذا الشاهد في الترجمة، فارجع إلى المقطع", svdSource: "ترجمة فاندايك",
  svdMatched: "طوبق مع كلام الشيخ", svdByRef: "استُرجع برقم الشاهد ولم يُطابَق لفظه",
  updated: "آخر تحديث", verseNum: "الآية", footNote: "فهرس مستقل غير رسمي. الخلاصات مستخرجة من تفريغ المقاطع، والمرجع كلام الشيخ في المقطع نفسه",
  // translations (shown only when the interface is not Arabic)
  origLabel: "النص الأصلي", origNote: "لم يُترجم هذا المدخل بعد، فهو معروض بنصه العربي",
  showArabic: "اعرض الأصل العربي", hideArabic: "أخفِ الأصل العربي", arabicOriginal: "الأصل العربي",
  quranRef: "{0} {1}", bibleNoTr: "النص العربي (فاندايك)، إذ لا تتوفر ترجمة حرة لهذا الشاهد بهذه اللغة",
  trNote: "ترجمة آلية لخلاصة عربية. المرجع كلام الشيخ في المقطع",
  // about page
  aboutIntro: "فهرس مستقل غير رسمي، يجمع الشبهات والأسئلة التي طرحها محاورو الشيخ زين خير الله في بثوثه ومقاطعه على قناتيه في يوتيوب، من النصارى والملحدين والمسلمين وغيرهم. تحت كل مدخل خلاصة ردّه ونقاطه والأدلة التي ذكرها، ورابط يفتح الحوار الذي أُخذت منه الخلاصة.",
  aboutHowTitle: "كيف صُنع",
  aboutHow1: "فُرّغت أغلب المقاطع من الترجمة العربية الآلية في يوتيوب. ونحو {0} مقطع ليست لها ترجمة، ففُرّغت بنموذج Whisper لتحويل الكلام إلى نص على جهاز محلي. ثم استُخرجت من التفريغ الأسئلة وخلاصات الردود آلياً، وجُمع السؤال الذي تكرر في مدخل واحد.",
  aboutHow2: "لكل خلاصة مصدر واحد هو الحوار الذي أُخذت منه، ويفتحه زر «شاهد الحوار» عند اللحظة التي طُرح فيها السؤال، فالرد يأتي بعدها بقليل. وتحت المصدر المواضع الأخرى التي تناول فيها الشيخ المسألة، وقد تختلف فيها الصياغة.",
  aboutHow3: "الآيات تُطابَق مع نص المصحف قبل عرضها، وما لم يتطابق يُحذف. ونصوص الكتاب المقدس تُسترجع من ترجمة فاندايك العربية، ويُذكر تحت كل نص هل طوبق مع كلام الشيخ أم استُرجع برقم الشاهد وحده. أما الأحاديث والأقوال الأخرى فتُعرض كما وردت في كلامه، ولم يُتحقق من تخريجها.",
  aboutHow4: "عدد المقاطع والبثوث في القناتين {0}، فُهرس منها حتى الآن {1}، ويُحدَّث الفهرس كلما اكتملت دفعة جديدة.",
  aboutTrTitle: "الترجمة",
  aboutTr: "النص الأصلي لهذا الفهرس عربي. الخلاصات في هذه اللغة ترجمة آلية لم يراجعها بعدُ متحدث أصلي، وما لم يُترجم بعد يظهر بنصه العربي، وفي صفحة كل مدخل زر يعرض الأصل العربي. معاني الآيات من ترجمة منشورة: {0}. ونصوص الكتاب المقدس من: {1}.",
  aboutReviewTitle: "المراجعة",
  aboutReview: "الخلاصات آلية في أصلها، وتُراجَع على دفعات: يُصحَّح ما يظهر فيه خطأ في الخلاصة أو التوقيت أو الباب أو هوية السائل، ويُحذف ما لا يصح.",
  aboutReviewed: "صُحح حتى الآن {0}.",
  aboutReportTitle: "إن وجدت خطأ",
  aboutReport: "في صفحة كل مدخل رابط «الإبلاغ عن خطأ» يفتح نموذجاً جاهزاً في GitHub فيه رقم المدخل. اكتب فيه ما الخطأ، والصواب إن كنت تعرفه، ويفيدنا كثيراً رابط المقطع مع الدقيقة.",
  aboutNoteTitle: "تنبيه",
  aboutNote: "هذا الفهرس لا يمثّل الشيخ ولا فريقه. التفريغ الآلي قد يخطئ، والخلاصة لا تغني عن سماع الرد كاملاً، فالمرجع عند الاختلاف هو كلام الشيخ في المقطع.",
  aboutChannelsTitle: "القنوات", channelOfficial: "قناة زين خير الله الرسمية", channelOther: "قناة زين خير الله",
};

let L = {};          // the current language's strings (app/i18n/<lang>.json); empty for Arabic
let QTR = null, BTR = null;   // published Quran / Bible translations for the current language
const T = (k, ...a) => {
  let v = k in L ? L[k] : S[k];
  if (typeof v === "function") return v(...a);
  if (v == null) return k;
  if (typeof v === "string" && a.length) {
    const o = a.length === 1 && a[0] && typeof a[0] === "object" ? a[0] : a;
    v = v.replace(/\{(\w+)\}/g, (m, x) => o[x] != null ? o[x] : m);
  }
  return v;
};
let NF = new Intl.NumberFormat(LANGS[LANG][2]);
let PLURAL = new Intl.PluralRules(LANGS[LANG][2]);
const num = n => NF.format(n);
// count(111, "place") -> "١١١ موضعاً" / "111 places". gen: after a preposition (only the Arabic dual changes: "في مقطعين")
// forms come from the language file (L.forms) per noun, else Arabic. Legacy array forms ([one, two, twoGen, few, many, other],
// "#" = number) are still accepted.
const formOf = w => w && typeof w === "object" ? w : (L.forms && L.forms[w]) || S.forms[w];   // a noun key, or forms given inline
const pickForm = (n, w, gen) => {
  const f = formOf(w); if (!f) return String(n);
  const c = PLURAL.select(n);
  if (Array.isArray(f)) return c === "one" ? f[0] : c === "two" ? f[gen ? 2 : 1] : c === "few" ? f[3] : c === "many" ? f[4] : f[5];
  return (gen && c === "two" && f.twoGen) || f[c] || f.other;
};
const count = (n, w, gen = false) => pickForm(n, w, gen).replace(/\{n\}|#/, num(n));
// the counted noun alone, to sit under a big number ("شبهة" under ٢٬٧٣٣, "entries" under 2,733)
const unit = (n, w) => {
  let s = pickForm(n, w);
  if (!/\{n\}|#/.test(s)) { const f = formOf(w); s = (Array.isArray(f) ? f[5] : f && f.other) || s; }
  return s.replace(/\s*(\{n\}|#)\s*/, " ").trim();
};
const digits = s => String(s ?? "").replace(/\d/g, d => NF.format(+d));   // "إشعياء 46:9" -> "إشعياء ٤٦:٩" in Arabic
const placesOf = it => {
  const n = it.n ?? it.clips.length, nv = it.nv ?? new Set(it.clips.map(c => c.v)).size;
  return n === nv ? count(nv, "clip") : T("placesInTpl", count(n, "place"), count(nv, "clip", true));
};
S.askedTimes = n => count(n, "place"); S.clipsN = n => typeof n === "number" ? count(n, "clip") : `${n}`;   // computed, not translated
const askerName = k => (L.askers && L.askers[k]) || k;    // asker labels stay Arabic in the data; the language file names them
let BOOKS_TR = null;   // Arabic book -> translated book, read off bible.json refs when the language file has no books key
// the source of a hadith or a book quotation: its name in the reader's language; nothing where the index says "unspecified"
const srcName = s => /^غير (محدد|مذكور)|^لم يذكر/.test(s || "") ? "" : (LANG !== "ar" && L.sources && L.sources[s]) || digits(s || "");
const bookName = b => {
  if (L.books && L.books[b]) return L.books[b];
  if (!BTR || !BTR.refs) return b;
  if (!BOOKS_TR) {
    BOOKS_TR = {};
    for (const [ar, t] of Object.entries(BTR.refs)) {
      const m = /^(.+?)\s+\d/.exec(ar), e = t && t.ref && /^(.+?)\s+\d/.exec(t.ref);
      if (m && e && !BOOKS_TR[m[1]]) BOOKS_TR[m[1]] = e[1];
    }
  }
  return BOOKS_TR[b] || b;
};
const listJoin = a => a.join(T("listSep"));

/* Extension contract for feature modules (app/search.js, app/features/*.js load after this file):
   SH.routes[name] = { tab: "tools"|<nav tab>, render(parts, params) }  -> handles #/<name>/...
   SH.tools.push({ href, title, desc })                                  -> listed on #/tools
   SH.hooks.{home,results,detail,video}.push(fn)                         -> called after each render
   SH.search = { build(items) -> records with .it, match(record, query) -> score>0 | 0/null, highlight?(text, query) }
   SH.shareItem = it => {...}                                            -> replaces the plain share button
   SH.strings(obj)                                                       -> adds Arabic UI strings; read them with SH.T(key, ...args)
     (templates "{0}"/"{name}" rather than functions, so app/i18n/<lang>.json can translate them)
   i18n: SH.lang, SH.LANGS, SH.count(n, noun, gen), SH.unit, SH.num, SH.digits, SH.askerName(k), SH.bookName(b), SH.listJoin(arr),
     SH.quranTr(key) -> {text, name, surah} | null, SH.bibleTr(arabicRef) -> {ref, text, name} | null, SH.refsHtml(refs).
     An item translated in the current language has it._tr = 1 and it._ar = {q, a, p} (the Arabic original);
     an untranslated one has it._orig = 1 (its q/a/p are Arabic). SH.CAT[key].name is translated, .ar is the Arabic name.
   Evidence: SH.sourceRefs(it) -> the refs cited in the dialogue the summary comes from (it.refs[:it.pr], the same objects);
     SH.refSources(ref) -> [{v, t}] where that evidence is really cited ([] = nowhere proven). Quran refs carry only text from
     data/quran.json (key, ayah, to?, surahName, text); a free quote is never shown for the Quran.
   SH.count(n, noun | forms, gen) is the one counting helper (forms: {one, two, twoGen, few, many, other} with {n}, or the legacy
     6-slot array with #). SH.strings({forms: {...}}) adds nouns to the forms instead of replacing them.
   SH.itemText(it) -> {q, a, p} in the reading language (entries are translated in place at boot).
   SH.ready -> a promise resolved once every deferred module has registered (boot builds the index after it).
   After boot: SH.DB, SH.VIDS, SH.CAT, SH.BYID(), SH.IDX, helpers below. */
const SP = new Proxy(S, { get: (t, k) => (typeof k === "string" && k in L ? L[k] : t[k]) });
const SH = window.SH = { routes: {}, tools: [], hooks: { home: [], results: [], detail: [], video: [] }, search: null, shareItem: null,
  strings: o => {   // returns a view that reads the current language first
    if (o && o.forms && typeof o.forms === "object") { for (const k in o.forms) if (!S.forms[k]) S.forms[k] = o.forms[k]; o = { ...o }; delete o.forms; }
    Object.assign(S, o); return SP;
  },
  sourceRefs: it => (it.refs || []).slice(0, it.pr ?? (it.refs || []).length),
  refSources: r => (r && Array.isArray(r.src) ? r.src : []),
  itemText: it => ({ q: it.q, a: it.a, p: it.p || [] }),
  lang: LANG, LANGS, T, _S: S, count, unit, num, digits,   // usable before boot
  // permanent, shareable address of an entry: its static page (built by scripts/build_feature_static.py into app/q/<id>/)
  itemUrl: it => new URL(`q/${it.id}/`, location.href.split("#")[0].split("?")[0]).href };
// every deferred script (search.js, features/*) has run once DOMContentLoaded fires; app.js itself is deferred, so when it
// runs readyState is already "interactive" and only the event tells that the later modules are in
SH.ready = new Promise(res => {
  if (document.readyState === "complete") return res();
  document.addEventListener("DOMContentLoaded", () => res(), { once: true });
  window.addEventListener("load", () => res(), { once: true });
});
const runHooks = (name, ...args) => SH.hooks[name].forEach(f => { try { f(...args); } catch (e) { console.error(name, e); } });

const fmtTime = sec => {
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  const z = NF.format(0), p = x => NF.format(x).padStart(2, z);
  return h ? `${NF.format(h)}:${p(m)}:${p(s)}` : `${NF.format(m)}:${p(s)}`;
};
// search normalisation: Arabic letter variants folded, Latin accents stripped (NFD also splits أ إ آ ؤ ئ into letter + mark)
const norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا")
  .replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (id, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
// Arabic text inside a page in another language: marked so it gets Arabic shaping, direction and fonts
const arAttr = it => it && it._orig ? ' lang="ar" dir="rtl"' : "";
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
const getJSON = url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);

async function loadLanguage() {
  if (LANG === "ar") return null;
  const base = `data/i18n/${LANG}/`;
  const [ui, items, quran, bible] = await Promise.all([getJSON(`i18n/${LANG}.json`), getJSON(base + "items.json"),
    getJSON(base + "quran.json"), getJSON(base + "bible.json")]);
  if (ui) {
    L = ui;
    const loc = ui._meta && ui._meta.locale;
    if (loc) { try { NF = new Intl.NumberFormat(loc); PLURAL = new Intl.PluralRules(loc); } catch { /* keep the table's */ } }
  }
  QTR = quran; BTR = bible;
  return items || {};
}

// translated q/a/p over the Arabic items; the original stays on it._ar so a reader can compare
function applyTranslation(tr) {
  for (const it of DB.items) {
    if (it._tr) continue;
    const t = tr[it.id];
    if (t && t.q) {
      it._ar = { q: it.q, a: it.a, p: it.p };
      it.q = t.q; if (t.a) it.a = t.a; if (Array.isArray(t.p) && t.p.length === (it.p || []).length) it.p = t.p;
      it._tr = 1; delete it._orig;
    } else it._orig = 1;
  }
}
const buildIndex = () => SH.IDX = IDX = SH.search?.build ? SH.search.build(DB.items)   // features reuse the search index instead of building their own
  : DB.items.map(it => ({ it, q: norm(it.q + (it._ar ? " " + it._ar.q : "")),
    body: norm([it.a, ...(it.p || []), ...(it.tags || []), ...(it._ar ? [it._ar.a, ...(it._ar.p || [])] : [])].join(" ")) }));

/* the less asked entries of a language (more.json, several MB) come after the page is usable, so a phone opens as fast
   as before. The page is drawn again with them only while the reader is at its top and not typing; anywhere else the
   next page they open has them */
async function loadMore() {
  const more = await getJSON(`data/i18n/${LANG}/more.json`);
  if (!more) return;
  applyTranslation(more);
  if (!IDX.length) return;      // boot is still waiting for this file and builds the index itself
  buildIndex();
  const redraw = () => { if ((window.scrollY || 0) < 200 && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) route(); };
  if (/^#?\/?(muslims|bible|s|v|saved)?(\/|\?|$)/.test(location.hash)) redraw();
}

function langPicker(avail) {
  const sel = document.getElementById("lang");
  if (!sel) return;
  const codes = ["ar", ...Object.keys(LANGS).filter(c => c !== "ar" && (avail.includes(c) || c === LANG))];
  if (codes.length < 2) return;   // nothing to choose from yet
  sel.innerHTML = codes.map(c => `<option value="${c}" lang="${c}" ${c === LANG ? "selected" : ""}>${LANGS[c][0]}</option>`).join("");
  sel.setAttribute("aria-label", T("langLabel"));
  sel.hidden = false;
  sel.onchange = () => {
    try { localStorage.setItem("lang", sel.value); } catch { /* private mode */ }
    const u = new URL(location.href);
    sel.value === "ar" ? u.searchParams.delete("lang") : u.searchParams.set("lang", sel.value);
    location.href = u.href;
  };
}

function translateStatic() {
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = T(el.dataset.i18n));
  // data-i18n-attr="aria-label:navLabel;alt:sheikhName"
  document.querySelectorAll("[data-i18n-attr]").forEach(el => el.dataset.i18nAttr.split(";").forEach(p => {
    const [attr, key] = p.split(":"); if (attr && key) el.setAttribute(attr.trim(), T(key.trim()));
  }));
}

async function boot() {
  document.body.insertAdjacentHTML("afterbegin", document.getElementById("tpl-icons").innerHTML);
  registerSW();  // before the data download, so the first visit is already controlled on the next open
  const [tr, db, vids, avail] = await Promise.all([loadLanguage(), getJSON("data/shubuhat.json"), getJSON("data/videos.json"),
    getJSON("i18n/index.json")]);
  // a language whose interface is not published yet: back to Arabic, and do not remember it (index read, language not in it)
  if (LANG !== "ar" && avail && !(avail.langs || {})[LANG]) {
    try { localStorage.removeItem("lang"); } catch { /* private mode */ }
    const u = new URL(location.href);
    if (!u.searchParams.has("lang")) return location.reload();
    u.searchParams.delete("lang");
    return location.replace(u.href);
  }
  if (!db) throw new Error("data/shubuhat.json");
  translateStatic();
  langPicker(Object.keys((avail && avail.langs) || {}));
  DB = db; VIDS = vids || {};
  if (tr) applyTranslation(tr);
  // merged duplicates keep their old ids as aliases: old links and bookmarks still open the merged entry
  const AL = DB.alias || {};
  [...saved].forEach(id => { if (AL[id]) { saved.delete(id); saved.add(AL[id]); } });
  localStorage.setItem("saved", JSON.stringify([...saved]));
  DB.cats.forEach(c => { c.ar = c.name; if (L.cats && L.cats[c.key]) c.name = L.cats[c.key]; CAT[c.key] = c; });
  Object.assign(SH, { DB, VIDS, CAT, BYID, T, num, count, unit, digits, placesOf, esc, icon, norm, fmtTime, card, clipRow, play, share, toast,
    modeOf, saved, toggleSave, view: $view, MODE_HASH, askerName, bookName, listJoin, refsHtml, quranTr, bibleTr, L });
  await SH.ready;   // the search engine and the feature routes are registered: build with them, never with a stand-in
  const more = tr ? loadMore() : null;
  // a link straight to one of those entries waits for its translation instead of showing Arabic first
  if (more && BYID()[parseHash().parts[1]]?._orig) await more;
  buildIndex();
  document.getElementById("updated").textContent = `${T("updated")}: ${new Date(DB.updated).toLocaleDateString(LANGS[LANG][2], { day: "numeric", month: "long", year: "numeric" })}`;
  window.addEventListener("hashchange", route);
  route();
  warmOffline();
}

// after the first visit the app must reopen without a network: ask the service worker to confirm (and complete) its copy
// of everything this page needs, then say so in the footer
function warmOffline() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  const urls = ["data/shubuhat.json", "data/videos.json", "i18n/index.json"];
  if (LANG !== "ar") urls.push(`i18n/${LANG}.json`, ...["items", "more", "quran", "bible"].map(f => `data/i18n/${LANG}/${f}.json`));
  navigator.serviceWorker.ready.then(reg => {
    if (!reg.active) return;
    const ch = new MessageChannel();
    ch.port1.onmessage = e => {
      const el = document.getElementById("offline");
      if (el && e.data) { el.hidden = !e.data.ok; el.textContent = T("offlineReady"); }
      SH.offline = !!(e.data && e.data.ok);
    };
    reg.active.postMessage({ type: "warm", urls }, [ch.port2]);
  }).catch(() => {});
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

const renderMissing = () => { $view.innerHTML = `<div class="empty"><p>${T("notFound")}</p><p><a class="btn" href="#/">${T("goHome")}</a></p></div>`; scrollTo(0, 0); };
const PAGES = ["s", "v", "videos", "saved", "about", "bible", "muslims"];

function route() {
  const { parts, params } = parseHash();
  const ext = parts[0] === "tools" ? { tab: "tools", render: renderTools } : SH.routes[parts[0]];
  if (ext) {
    document.querySelectorAll(".tabs a").forEach(a => a.dataset.tab === (ext.tab || "tools") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = T("docTitle", T("appName"));
    try { ext.render(parts.slice(1), params); } catch (e) { console.error(e); $view.innerHTML = `<div class="empty">${T("noResults")}</div>`; }
    return scrollTo(0, 0);
  }
  const sItem = parts[0] === "s" && DB && BYID()[parts[1]];
  const tab = parts[0] === "videos" || parts[0] === "v" ? "videos" : parts[0] === "saved" ? "saved" : parts[0] === "about" ? "about"
    : parts[0] === "bible" || (sItem && sItem.b) ? "bible" : parts[0] === "muslims" || (sItem && modeOf(sItem) === "muslim") ? "muslims" : "home";
  document.querySelectorAll(".tabs a").forEach(a => a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.title = T("docTitle", T("appName"));
  if (parts[0] && !PAGES.includes(parts[0])) return renderMissing();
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
    : state.sort === "alpha" ? a[1].q.localeCompare(b[1].q, LANG) : (b[1].n - a[1].n) || (b[1].clips.length - a[1].clips.length));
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
    const pct = new Intl.NumberFormat((L._meta && L._meta.locale) || LANGS[LANG][2], { style: "percent" }).format(bib.length ? bib.filter(r => r.ok && r.m !== 0).length / bib.length : 0);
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
    <div class="portrait"><img src="img/sheikh.jpg" alt="${esc(T("sheikhName"))}" width="132" height="132"></div>
  </section>
  <label class="searchbar ${state.q ? "has-q" : ""}">
    ${icon("search")}
    <input id="q" type="search" placeholder="${T(sm ? "searchBible" : mm ? "searchMuslims" : "search")}" value="${esc(state.q)}" autocomplete="off" enterkeyhint="search">
    <button class="clear-btn" type="button" aria-label="${esc(T("clear"))}">${icon("close")}</button>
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
        .map(b => `<option value="${esc(b)}" ${state.bk === b ? "selected" : ""}>${esc(bookName(b))} (${num(books[b])})</option>`).join("")
    : `<option value="">${T(mm ? "askerM" : "asker")}: ${T("anyAsker")}</option>` + askerList(mine)
        .map(([a, n]) => `<option value="${esc(a)}" ${state.k === a ? "selected" : ""}>${esc(askerName(a))} (${num(n)})</option>`).join("");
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
    <h3${arAttr(it)}>${highlight(it.q)}</h3>
    <p${arAttr(it)}>${highlight(it.a)}</p>
    <div class="row"><span class="tag">${esc(CAT[it.c]?.name || "")}</span>
      <span class="sep">${placesOf(it)}</span>
      ${(it.k || []).length ? `<span class="sep">${esc(listJoin(it.k.map(askerName)))}</span>` : ""}
      ${it._orig ? `<span class="sep orig-tag">${T("origLabel")}</span>` : ""}</div>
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
  if (!it) return renderMissing();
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
      <div class="kicker"><span>${esc(CAT[it.c]?.name || "")}</span>${it.b ? `<span class="sep">${T("raisedBySheikh")}</span>` : ""}<span class="sep">${placesOf(it)}</span>${!it.b && (it.k || []).length ? `<span class="sep">${esc(listJoin(it.k.map(askerName)))}</span>` : ""}${it._orig ? `<span class="sep orig-tag">${T("origLabel")}</span>` : ""}</div>
      ${it._orig ? `<p class="note orig-note">${T("origNote")}</p>` : ""}
      <div class="body"${arAttr(it)}>
      <h1>${esc(it.q)}</h1>
      <h2>${T(it.b ? "theIssue" : "theAnswer")}</h2>
      <p class="answer">${esc(it.a)}</p>
      ${(it.p || []).length ? `<h2>${T(it.b ? "issuePoints" : "points")}</h2><ul class="points">${it.p.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      </div>
      ${it._ar ? `<button class="btn ghost" id="arToggle" type="button" aria-expanded="false" aria-controls="arOrig">${T("showArabic")}</button>
      <div class="orig" id="arOrig" lang="ar" dir="rtl" hidden><h2>${T("arabicOriginal")}</h2><p class="orig-q">${esc(it._ar.q)}</p><p class="answer">${esc(it._ar.a)}</p>${(it._ar.p || []).length ? `<ul class="points">${it._ar.p.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}</div>` : ""}
      ${own.length ? `<h2>${T(more.length ? "evidenceHere" : "evidence")}</h2>${refsHtml(own)}` : ""}
      ${more.length ? `<h2>${T("evidenceOther")}</h2><div class="refs-other">${refsHtml(more, { src: true })}</div>` : ""}
      ${it.partial ? `<p class="note">${T("partialNote")}</p>` : ""}
      <div class="actions">
        ${src ? `<button class="btn primary" id="watch" type="button">${icon("play", "fill")}${T("watchAnswer")}</button>` : ""}
        <button class="btn" id="share" type="button">${icon("share")}${T("share")}</button>
        <button class="btn" id="save" type="button" aria-pressed="${saved.has(it.id)}">${icon("bookmark")}<span>${saved.has(it.id) ? T("saved") : T("save")}</span></button>
      </div>
      <p class="note">${T(it._tr ? "trNote" : "summaryNote")} · <a class="report" href="${reportUrl(it)}" target="_blank" rel="noopener">${T("report")}</a></p>
    </article>
    <aside class="clips">
      ${src ? `<h2>${T(it.b ? "srcTitleB" : "srcTitle")}</h2>
      <div id="player-slot"></div>
      ${clipRow(src, 0)}
      <p class="clip-note">${T(it.b ? "srcNoteB" : "srcNote", src.t ? T("at", fmtTime(src.t)) : T("fromStart"))}</p>` : `<div id="player-slot"></div>`}
      ${rest.length ? `<h2 class="clips-more">${T(it.b ? "otherTitleB" : "otherTitle")} · ${num(rest.length)}</h2>
      <p class="clip-note">${T("otherNote")}</p>
      ${rest.map((c, i) => clipRow(c, i + 1)).join("")}
      ${rest.length > FOLD ? `<button class="btn showall" type="button" id="showall">${T("showAll", num(rest.length))}</button>` : ""}` : ""}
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
  document.getElementById("arToggle")?.addEventListener("click", e => {
    const box = document.getElementById("arOrig"), open = box.hidden;
    box.hidden = !open; e.currentTarget.setAttribute("aria-expanded", open); e.currentTarget.textContent = T(open ? "hideArabic" : "showArabic");
  });
  $view.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); play(it.clips[+b.dataset.play]); });
  scrollTo(0, 0);
  runHooks("detail", it, $view);
}

// the meaning of a verse from a published translation (app/data/i18n/<lang>/quran.json) — never a machine translation
function quranTr(key, to) {
  const [sn, a] = key.split(":").map(Number);
  const t = QTR && QTR.v && Array.from({ length: Math.max(1, (to || a) - a + 1) }, (_, i) => QTR.v[`${sn}:${a + i}`]).filter(Boolean).join(" ");
  if (!t) return null;
  const n = +key.split(":")[0], own = Array.isArray(L.srch_surahs) && L.srch_surahs[n - 1];   // the language file's surah names win
  return { text: t, name: QTR.name || "", surah: own ? String(own).split("|")[0] : QTR.surahs && QTR.surahs[n] };
}
// a Bible passage from a published, freely licensed translation (app/data/i18n/<lang>/bible.json):
// refs maps the Arabic display reference to {ref, text}; v holds single verses as "jo 10:30" for search.js
function bibleTr(ref) {
  const t = BTR && BTR.refs && BTR.refs[ref];
  return t && t.text ? { ref: t.ref, text: t.text, name: BTR.name || "" } : null;
}

// where a piece of evidence was really cited: links to those dialogues at that moment (opts.src on the other dialogues' list)
function srcHtml(r) {
  const s = (r.src || []).slice(0, 3);
  if (!s.length) return "";
  return `<span class="ref-src">${T("citedIn")} ${s.map(x => `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(x.v)}${x.t ? `&t=${x.t}s` : ""}" target="_blank" rel="noopener"><bdi lang="ar">${esc((VIDS[x.v] || [x.v])[0])}</bdi> · ${fmtTime(x.t || 0)}</a>`).join(T("listSep"))}</span>`;
}

// refs -> evidence blocks. Quran: only the verse text stored from data/quran.json (r.text), never a free quote.
function refsHtml(refs, opts = {}) {
  const quran = refs.filter(r => r.type === "quran" && r.text), other = refs.filter(r => r.type !== "quran");
  const src = r => opts.src ? srcHtml(r) : "";
  return quran.map(r => {
    const tr = LANG !== "ar" && quranTr(r.key, r.to);
    const span = r.to ? `${num(r.ayah)}–${num(r.to)}` : num(r.ayah);
    const where = tr ? T("quranRef", tr.surah || r.surahName, digits(r.key + (r.to ? "-" + r.to : ""))) : `${r.surahName} · ${T("verseNum")} ${span}`;
    return `<blockquote class="verse"><q lang="ar" dir="rtl">${esc(r.text)} ۝${num(r.to || r.ayah)}</q>${tr ? `<p class="meaning">${esc(tr.text)}</p>` : ""}
      <cite>${esc(where)}${tr && tr.name ? ` · ${esc(tr.name)}` : ""}${r.who === "asker" ? ` · ${T("askerCited")}` : ""}</cite>${src(r)}</blockquote>`;
  }).join("")
    + other.map(r => {
      if (r.type !== "bible")
        return `<blockquote class="cite-plain">${r.quote ? `<q lang="ar" dir="rtl">${esc(r.quote)}</q>` : ""}${srcName(r.ref) ? `<cite>${esc(srcName(r.ref))}</cite>` : ""}${src(r)}</blockquote>`;
      if (!r.ok) return `<blockquote class="cite-plain"><cite>${esc(digits(r.ref))} · ${T("unverifiedVerse")}</cite>${src(r)}</blockquote>`;
      const status = T(r.m === 0 ? "svdByRef" : "svdMatched");
      const tr = LANG !== "ar" && bibleTr(r.ref);
      if (tr) return `<blockquote class="cite-plain"><q>${esc(tr.text)}</q><cite>${esc(tr.ref)} · ${esc(tr.name)} · ${status}</cite>${src(r)}</blockquote>`;
      return `<blockquote class="cite-plain"><q lang="ar" dir="rtl">${esc(r.text)}</q><cite>${esc(digits(LANG === "ar" ? r.ref : bookName(r.book || "") + r.ref.slice((r.book || "").length))) } · ${T("svdSource")} · ${status}</cite>${LANG !== "ar" ? `<span class="note">${T("bibleNoTr")}</span>` : ""}${src(r)}</blockquote>`;
    }).join("");
}

// "report a mistake": a pre-filled GitHub issue on the public repo, carrying the entry id
function reportUrl(it) {
  const page = `${location.origin}${location.pathname}#/s/${it.id}`;
  const body = T("reportBody", it.q, page, it.id) + (LANG !== "ar" ? `\n(${LANG})` : "");
  return `https://github.com/Hadri6/shubuhat/issues/new?title=${encodeURIComponent(T("reportTitle", it.id))}&body=${encodeURIComponent(body)}`;
}

function clipRow(c, i) {
  const v = VIDS[c.v] || [c.v, "video"];
  const url = `https://www.youtube.com/watch?v=${c.v}${c.t ? `&t=${c.t}s` : ""}`;
  return `<a class="clip" href="${url}" target="_blank" rel="noopener" data-play="${i}">
    <span class="ts" title="${T("startsAt")} ${fmtTime(c.t || 0)}">${icon("play", "fill")}${fmtTime(c.t || 0)}</span>
    <span class="t" lang="ar" dir="rtl">${esc(v[0])}</span>
    <span class="k">${T(v[1])}</span></a>`;
}

function play(c) {
  const slot = document.getElementById("player-slot");
  slot.innerHTML = `<iframe class="player" src="https://www.youtube-nocookie.com/embed/${c.v}?start=${c.t || 0}&autoplay=1&rel=0" title="${esc(T("video"))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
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
      <span class="t"><span class="vt" lang="ar" dir="rtl">${esc(v[0])}</span><span class="k">${T(v[1])}${v[2] ? ` · ${fmtTime(v[2])}` : ""}</span></span>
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
  $view.innerHTML = `<div class="prose"><h1>${T("tabVideos")}</h1></div><label class="searchbar">${icon("search")}<input id="vq" type="search" placeholder="${T("searchVideos")}" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label>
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
  if (!VIDS[vid]) return renderMissing();
  const v = VIDS[vid];
  const items = DB.items.filter(it => it.clips.some(c => c.v === vid))
    .map(it => [it.clips.find(c => c.v === vid).t || 0, it]).sort((a, b) => a[0] - b[0]);
  $view.innerHTML = `<a class="back" href="#/videos">${icon("back", "ic-dir")}${T("tabVideos")}</a>
    <div class="prose enter"><h1 lang="ar" dir="rtl">${esc(v[0])}</h1><p><a class="btn" href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">${icon("external")}${T("openYoutube")}</a></p>
    <h2>${T("fromVideo")}</h2></div>
    <div class="list">${items.map(([t, it]) => `<a class="card" href="#/s/${it.id}"><h3${arAttr(it)}>${esc(it.q)}</h3><div class="row"><span class="tag">${fmtTime(t)}</span><span class="sep">${esc(CAT[it.c]?.name || "")}</span></div></a>`).join("")}</div>`;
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
  $view.innerHTML = `<div class="prose"><h1>${T("tabSaved")}</h1></div>` + (items.length ? `<div class="list enter">${items.map(card).join("")}</div>` : `<div class="empty">${T("noSaved")}</div>`);
}

function renderAbout() {
  const st = DB.stats;
  const P = k => `<p>${T(k)}</p>`;
  $view.innerHTML = `<div class="prose enter">
    <h1>${T("tabAbout")}</h1>
    ${P("aboutIntro")}
    <h2>${T("aboutHowTitle")}</h2>
    <p>${T("aboutHow1", num(1500))}</p>${P("aboutHow2")}${P("aboutHow3")}
    <p>${T("aboutHow4", num(st.totalVideos), num(st.indexedVideos))}</p>
    ${LANG !== "ar" ? `<h2>${T("aboutTrTitle")}</h2><p>${T("aboutTr", esc((QTR && QTR._meta && QTR._meta.name) || "—"), esc((BTR && BTR._meta && BTR._meta.name) || T("svdSource")))}</p>` : ""}
    <h2>${T("aboutReviewTitle")}</h2>
    <p>${T("aboutReview")} ${st.reviewedOverrides ? T("aboutReviewed", count(st.reviewedOverrides, "entry")) : ""}</p>
    <h2>${T("aboutReportTitle")}</h2>${P("aboutReport")}
    <h2>${T("aboutNoteTitle")}</h2>${P("aboutNote")}
    <h2>${T("aboutChannelsTitle")}</h2>
    <ul><li><a class="tag" href="https://www.youtube.com/@Zaink-r8q" target="_blank" rel="noopener">${T("channelOfficial")}</a></li>
    <li><a class="tag" href="https://www.youtube.com/@قناةزينخيرالله" target="_blank" rel="noopener">${T("channelOther")}</a></li></ul>
  </div>`;
}

boot().catch(e => { $view.innerHTML = `<div class="empty">${T("loadError")}</div>`; console.error(e); });
