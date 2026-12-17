/* search module (session C2). Registers SH.search = { build, match, highlight } plus helpers used by features/evidence.js:
   SH.search.norm(text)        Arabic-aware normalisation (hamza forms, ى/ي, ة/ه, diacritics, tatweel, digits, punctuation)
   SH.search.parseRef(query)   "يوحنا 10:30" | "يوحنا ١٠:٣٠" | "النساء 157" | "سورة لقمان 14" | "4:157" -> {kind, ...} or null
   SH.search.refKey(ref)       data ref -> evidence key ("q/4/157", "b/jo/10/30") or null
   SH.search.refIndex()        evidence key -> [items]  (built from the loaded data, no extra download)
   Ranking: question > cited references > tags > answer text. Not every word has to match: long queries pass with most words.
   data/search.json (scripts/build_feature_search.py) adds merged phrasings and plain verse text when it arrives.
   UI language (SH.lang, else <html lang>): Arabic keeps synonyms, clitics and stop words. Other languages search the
   entry text as given to build() (fields translated in place, or it.i18n[lang] = {q, a, p, tags}), lowercase and
   without Latin accents, words matched as word starts; Chinese by character pairs. Translated cited verses
   (data/i18n/<lang>/quran.json, bible.json) are searched too, and srch_surahs / srch_books names parse as references. */
(() => {
"use strict";
const SH = window.SH;
if (!SH) return;

/* ---------- normalisation ---------- */
/* one table-driven pass per string (about 70 ms for the whole 6M-character corpus on a desktop):
   marks/tatweel/hamza dropped, alef forms -> ا, ى -> ي, ة -> ه, ؤ -> و, ئ -> ي, Arabic digits -> 0-9,
   punctuation -> one space, ":" kept only between digits ("10:30") */
const MAP = new Uint16Array(65536);
for (let c = 0; c < 65536; c++) MAP[c] = c;
const drop = (a, b = a) => { for (let c = a; c <= b; c++) MAP[c] = 0; };
drop(0x610, 0x61A); drop(0x64B, 0x65F); drop(0x670); drop(0x6D6, 0x6ED); drop(0x640); drop(0xFEFF); drop(0x200B, 0x200F); drop(0x621);
for (const c of [0x623, 0x625, 0x622, 0x671]) MAP[c] = 0x627;
MAP[0x649] = 0x64A; MAP[0x629] = 0x647; MAP[0x624] = 0x648; MAP[0x626] = 0x64A;
for (let d = 0; d < 10; d++) { MAP[0x660 + d] = 48 + d; MAP[0x6F0 + d] = 48 + d; }
for (let c = 65; c <= 90; c++) MAP[c] = c + 32;
for (let c = 0; c < 0xC0; c++) if (!(c >= 48 && c <= 57) && !(c >= 65 && c <= 90) && !(c >= 97 && c <= 122) && c !== 58) MAP[c] = 32;
for (const c of [0x60C, 0x61B, 0x61F, 0x66A, 0x66B, 0x66C, 0x66D, 0x6D4, 0xFD3E, 0xFD3F, 0xFF1A]) MAP[c] = 32;
for (let c = 0x2010; c <= 0x206F; c++) MAP[c] = 32;
MAP[0xFF1A] = 58;
/* other scripts (translated UI): Latin combining marks dropped (text is NFD first), Urdu letters as their Arabic
   twins, CJK and full-width punctuation -> space, full-width / Devanagari / Bengali digits -> 0-9, danda -> space */
drop(0x300, 0x36F);
MAP[0x6CC] = 0x64A; MAP[0x6A9] = 0x643; MAP[0x6C1] = 0x647; MAP[0x6C3] = 0x647; MAP[0x6BE] = 0x647;
for (let c = 0x3000; c <= 0x303F; c++) MAP[c] = 32;
for (let c = 0xFF01; c <= 0xFF65; c++) MAP[c] = 32;
for (let d = 0; d < 10; d++) { MAP[0xFF10 + d] = 48 + d; MAP[0x966 + d] = 48 + d; MAP[0x9E6 + d] = 48 + d; }
for (let c = 0; c < 26; c++) { MAP[0xFF21 + c] = 97 + c; MAP[0xFF41 + c] = 97 + c; }
MAP[0xFF1A] = 58; MAP[0x964] = 32; MAP[0x965] = 32;
const TD = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-16le") : null;
let BUF = new Uint16Array(4096);
const isDig = c => c >= 48 && c <= 57;
/* the language the data and the UI are in. Arabic keeps its own rules (synonyms, clitics, stop words);
   other languages: lowercase, Latin accents dropped, Chinese searched by character pairs */
const langNow = () => String(SH.lang || (typeof document !== "undefined" && document.documentElement?.lang) || "ar").slice(0, 2).toLowerCase();
let LG = (() => { try { return String(SH.lang || localStorage.getItem("lang") || "ar").slice(0, 2).toLowerCase(); } catch { return "ar"; } })();
const isAr = () => LG === "ar", isZh = () => LG === "zh";
// Arabic rules (clitics, word-start stems, fallbacks) go by script: they apply to Arabic words in every language
const ARS = /[\u0621-\u064A]/;
const arw = a => LG === "ar" || ARS.test(a);
function norm(s) {
  s = s == null ? "" : String(s);
  if (LG !== "ar") s = s.normalize("NFD").toLowerCase();
  if (s.length + 1 > BUF.length) BUF = new Uint16Array(s.length * 2 + 16);
  let n = 0, sp = true;
  for (let i = 0; i < s.length; i++) {
    let c = MAP[s.charCodeAt(i)];
    if (!c) continue;
    if (c === 58) {   // keep "10:30", drop other colons
      let j = i + 1; while (j < s.length && MAP[s.charCodeAt(j)] === 32) j++;
      if (n && isDig(BUF[n - 1]) && j < s.length && isDig(MAP[s.charCodeAt(j)])) { BUF[n++] = 58; i = j - 1; sp = false; continue; }
      c = 32;
    }
    if (c === 32) { if (sp) continue; sp = true; } else sp = false;
    BUF[n++] = c;
  }
  if (n && BUF[n - 1] === 32) n--;
  const v = BUF.subarray(0, n);
  if (TD) return TD.decode(v);
  let out = ""; for (let i = 0; i < n; i += 4096) out += String.fromCharCode.apply(null, v.subarray(i, i + 4096)); return out;
}
// Chinese has no spaces: every run of Han characters becomes its overlapping pairs ("三位一体" -> "三位 位一 一体"),
// so a query matches wherever its pairs occur; a single character stays a token of its own
const HAN = /[㐀-鿿豈-﫿]+/g;
const pairs = s => s.replace(HAN, run => { if (run.length < 2) return " " + run + " "; let o = ""; for (let i = 0; i < run.length - 1; i++) o += " " + run.slice(i, i + 2); return o + " "; }).replace(/\s+/g, " ").trim();
const normI = s => isZh() ? pairs(norm(s)) : norm(s);   // the form text is indexed and queried in
// Uthmani text writes some long vowels as a small alef (الصلوٰة، ٱلْكِتَٰبُ): index it once as an alef as well
const normUthmani = s => norm(s) + " " + norm(String(s ?? "").replace(/\u0670/g, "ا"));

const STOP = new Set("من في عن علي الي ما ماذا هل لماذا لما كيف و او ثم ان انه انها هو هي هم هذا هذه ذلك تلك التي الذي الذين يا مع كان قال لا لم لن قد بل عند كل اي ايه شو ليش ليه وش ازاي اللي يعني بس به بها له لها فيه منه عليه ولا وهل اذا عشان علشان لازم وين اسوي بدي ممكن ايش اش هيك هاد هاي هذي اللي انو انه احنا انا انت لو اذا شلون عاد حتي حتى وانا وانت واحنا كمان برضو برضه طيب اعمل افعل نعمل نسوي كم لنا لكم عندنا عندي".split(" "));
// a few function words per language; the IDF weighting handles the rest
const STOPL = {
  en: "a an the of to in on at for and or is are was were be been do does did what why how who which that this these those it its with as by from about not can i you he she they we my your his her their me him them there if so",
  fr: "le la les un une des de du d l et ou est sont a au aux en dans pour par sur que qui quoi pourquoi comment ce cette ces il elle ils elles je tu nous vous ne pas se sa son ses",
  es: "el la los las un una unos unas de del y o es son en por para con que qué por qué cómo como se su sus lo al no yo tú él ella",
  pt: "o a os as um uma de do da dos das e ou é são em no na nos nas por para com que se seu sua não como porque",
  id: "yang dan di ke dari ini itu dengan untuk adalah apa apakah mengapa kenapa bagaimana tidak ada pada dalam atau juga saya kamu dia mereka",
  ru: "и в во не что как а но на с со по к у из за от о об для ли же бы это то он она они мы вы я почему зачем кто где",
  hi: "का की के है हैं में से को और या क्या क्यों कैसे यह वह एक पर भी तो ही नहीं",
  bn: "এর এবং বা কি কী কেন কিভাবে এই সেই একটি হয় না থেকে জন্য",
  ur: "کا کی کے ہے ہیں میں سے کو اور یا کیا کیوں کیسے یہ وہ ایک پر بھی تو ہی نہیں",
};
const STOPS = {};
const stopOf = () => STOPS[LG] ||= new Set((STOPL[LG] || "").split(" ").filter(Boolean).map(norm));
const PREFIX = [["وال", 5], ["بال", 5], ["فال", 5], ["كال", 5], ["لل", 5], ["ال", 4]];
// the article and its clitics come off, unless too little is left ("الله" stays, it is not "له")
const core = t => { if (/^وال[دي]/.test(t)) return t; for (const [p, min] of PREFIX) if (t.length >= min && t.startsWith(p)) return t.length - p.length >= 3 ? t.slice(p.length) : t; return t; };

/* ---------- synonyms: each group is one concept; any member finds the others ---------- */
const GROUPS = [
  "الثالوث|التثليث|الاقانيم|الاقنوم|اقانيم|الثالوث القدوس|الاب والابن والروح القدس|ثلاثه في واحد|trinity",
  "عائشة|عايشه|زواج النبي من عائشة|زواج الرسول من عائشة|سن عائشة|عمر عائشة|ام المؤمنين عائشة|زواج النبي|زواج الرسول",
  "تعدد الزوجات|تعدد زوجات النبي|زوجات النبي|زوجات الرسول",
  "الناسخ والمنسوخ|النسخ|نسخ|ناسخ|منسوخ|المنسوخ|نسخ القران|نسخ الايات",
  "التطور|نظرية التطور|تطور|داروين|دارون|الداروينية|الانتقاء الطبيعي|اصل الانواع|evolution|darwin",
  "الصلب|صلب المسيح|الصليب|مصلوب|صلبوه|يصلب|يتصلب|اتصلب|شبه لهم|رفع المسيح|crucifixion",
  "الوهية المسيح|لاهوت المسيح|الوهية يسوع|المسيح اله|يسوع اله|هل المسيح هو الله|المسيح هو الله",
  "تحريف|التحريف|محرف|تحريف الكتاب المقدس|تحريف الانجيل|تحريف التوراة",
  "الروح القدس|الاقنوم الثالث",
  "البارقليط|الفارقليط|المعزي|المعزى|روح الحق|paraclete",
  "المسيح|يسوع|عيسي|عيسى|ابن مريم|اليسوع|jesus",
  "الالحاد|الملحد|ملحد|ملحدين|الملحدين|الملاحده|اللادينية|atheism",
  "الشر|مشكلة الشر|وجود الشر|معضلة الشر|الالم|المعاناه",
  "غير المسلم|غير المسلمين|الكافر|الكفار|الكافرين",
  "الذنوب|ذنوب|الخطايا|خطايا|الخطيه|خطيه|الخطيئه|المعاصي|معاصي",
  "يغفر|غفر|الغفران|غفران|المغفره|مغفره|يمحو|محو الخطايا",
  "القدر|القضاء والقدر|مسير ام مخير|مسير|مخير|التسيير والتخيير|الجبر",
  "الاسراء والمعراج|المعراج|الاسراء|البراق",
  "ابن الله|بنوه المسيح|ابناء الله",
  "الاعجاز العلمي|اعجاز علمي|الاعجاز",
  "شهادة المراة|شهاده المراه نصف شهاده الرجل|شهاده امراتين",
  "ميراث المراة|نصف الميراث|للذكر مثل حظ الانثيين|الميراث|المواريث",
  "ضرب الزوجة|ضرب المراة|واضربوهن|ضرب النساء",
  "ملك اليمين|ما ملكت ايمانكم|السبايا|السبي|الجواري|الاماء|العبيد|العبوديه|الرق|الاسترقاق|استرقاق",
  "الحجاب|النقاب|الخمار|غطاء الراس",
  "الردة|حد الردة|قتل المرتد|المرتد|من بدل دينه فاقتلوه|ترك الاسلام|يترك الاسلام|الخروج من الاسلام|عقوبه المرتد",
  "انتشار الاسلام بالسيف|الاسلام انتشر بالسيف|نشر الاسلام بالسيف|بحد السيف",
  "الجزية|جزيه|اهل الذمه|الذميين",
  "الخطيئة الاصلية|الخطيئه الموروثه|خطيئة ادم|الخطيه الاصليه",
  "الفداء|الكفارة|الخلاص|الفادي",
  "الثلاثة شهود|الثلاثه شهود|الشهود الثلاثه|الذين يشهدون في السماء|الفاصلة اليوحناوية|الفاصله اليوحنويه",
  "الصلاة|الصلوات|صلوات|الصلاتين|صلاه|يصلي|اصلي|نصلي|تصلي|صليت",
  "جمع الصلوات|الجمع بين الصلاتين|جمع الصلاة|الجمع بين الصلوات",
  "الصيام|الصوم|صيام|صوم|رمضان",
  "القران|المصحف|القرآن الكريم|quran",
  "الانجيل|الاناجيل|الاناجيل الاربعه",
  "بولس|بولس الرسول|شاول",
  "النبي|الرسول|نبي الاسلام|محمد صلى الله عليه وسلم",
  "الشيعة|الشيعه|شيعي|الامامية|الاثنا عشرية",
  "الختان|ختان|ختان البنات|ختان الاناث",
  "الحدود|قطع اليد|قطع يد السارق|الرجم|حد الزنا",
  "النسخة الاصلية|المخطوطات|المخطوطه|المخطوطات الاصلية",
  "ذو القرنين|ذي القرنين",
  "الموسيقي|المعازف|الاغاني|الغناء",
  "الانتحار|قتل النفس",
  "المثلية|الشذوذ|المثليين|قوم لوط",
  "الجن|الشياطين|المس|السحر",
  "يوم القيامه|الاخره|البعث|الساعه",
  "الجنه|الحور العين|الحوريات",
  "قسيس|القسيس|القساوسه|قس|كاهن|الكهنه|راهب",
  "شيخ|الشيخ|المشايخ|الشيوخ",
  "اساس الاخلاق|المرجعيه الاخلاقيه|مرجعيه اخلاقيه|مصدر الاخلاق|مرجعيه الاخلاق",
  "يخرج من الدين|خارج عن المله|خروج من المله|يخرج من المله|يكفر|كافر",
  "ابي|امي|اهلي|والدي|والداي|الوالدين|الوالدان|ابويا|امي وابي",
  "الساعه|يوم القيامه|علم الساعه",
  "ضعيف|تضعيف|ضعفه|كذاب|مجروح|جرح",
  "النصارى|نصارى|نصراني|نصرانيه|النصرانيه|مسيحي|المسيحيه|المسيحيين|المسيحيون",
  "خطا|اخطاء|الاخطاء|غلط|اغلاط|لحن|اخطاء لغويه",
  "الزوج|زوجي|جوزي|زوجها",
  "معجزه|معجزات|المعجزات|خوارق",
  "الانبياء|انبياء|الرسل|المرسلين|النبوه|ختم النبوه",
  "ضرب|يضرب|ضربني|تضربني|بتضربني|ضربتني|يضربني",
  "جهنم|النار|نار جهنم",
  "اكثر|اغلب|معظم",
  "الزوجة|زوجتي|مرتي|مراتي|زوجته",
  "يجوز|ينفع|جايز|حلال|حكم",
  "ترك|اترك|اسيب|يسيب|تارك",
  "تارك الصلاة|ترك الصلاة|لا يصلي|ما يصلي|ما بصلي|لا تصلي",
  "عمل المراة|خروج المراة للعمل|وظيفه|الوظيفه|توظيف",
  "صديقتي|صاحبتي|صاحبي|صديقي",
  "اقعد|اجلس|الجلوس|القعود",
  "عزاء|تعزيه|التعزيه|العزاء",
  "جنازه|الجنازه|تشييع",
  "دوكنز|دوكينز|ريتشارد دوكنز|dawkins",
  "الشفاء|الشفا|العلاج|يشفي",
  "قرض|القرض|القروض",
  "الربا|ربا|الفوايد|فوايد البنك|الفائدة",
];
const CONCEPTS = [];   // [{phrase (normalised), alts: [normalised cores]}] longest phrase first
const WORDSYN = new Map();  // single word core -> alts
for (const g of GROUPS) {
  const members = [...new Set(g.split("|").map(norm).filter(Boolean))];
  const alts = [...new Set(members.map(m => m.includes(" ") ? m : core(m)))];
  for (const m of members) {
    if (m.includes(" ")) CONCEPTS.push({ phrase: m, alts });
    else { const c = core(m); WORDSYN.set(c, [...new Set([...(WORDSYN.get(c) || []), ...alts])]); }
  }
}
CONCEPTS.sort((a, b) => b.phrase.length - a.phrase.length);

/* ---------- references ---------- */
const SURAHS = "الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");
const SURAH_ALIAS = { "بني اسراييل": 17, "الدهر": 76, "تبارك": 67, "اللهب": 111, "تبت": 111, "المومن": 40, "براءه": 9, "الانشراح": 94, "التوحيد": 112, "حم السجده": 41, "اقرا": 96 };
const SURAH_BY = new Map();
SURAHS.forEach((n, i) => { const k = norm(n); SURAH_BY.set(k, i + 1); SURAH_BY.set(core(k), i + 1); });
for (const [k, v] of Object.entries(SURAH_ALIAS)) SURAH_BY.set(k, v);
// Bible books: key, display name, normalised name stems, ordinal needed (same table as scripts/bible_ref.py)
const BOOKS = [
  ["gn", "التكوين", "تكوين|genesis", 0], ["ex", "الخروج", "خروج|exodus", 0], ["lv", "اللاويين", "لاويين|leviticus", 0],
  ["nm", "العدد", "عدد|numbers", 0], ["dt", "التثنية", "تثنيه|deuteronomy", 0], ["js", "يشوع", "يشوع|joshua", 0],
  ["jud", "القضاة", "قضاه|judges", 0], ["rt", "راعوث", "راعوث|ruth", 0], ["1sm", "صموئيل الأول", "صموييل|صمويل|samuel", 1],
  ["2sm", "صموئيل الثاني", "صموييل|صمويل|samuel", 2], ["1kgs", "الملوك الأول", "ملوك|kings", 1], ["2kgs", "الملوك الثاني", "ملوك|kings", 2],
  ["1ch", "أخبار الأيام الأول", "اخبار|chronicles", 1], ["2ch", "أخبار الأيام الثاني", "اخبار|chronicles", 2], ["ezr", "عزرا", "عزرا|ezra", 0],
  ["ne", "نحميا", "نحميا|nehemiah", 0], ["et", "أستير", "استير|esther", 0], ["job", "أيوب", "ايوب|job", 0], ["ps", "المزامير", "مزامير|مزمور|psalm|psalms", 0],
  ["prv", "الأمثال", "امثال|proverbs", 0], ["ec", "الجامعة", "جامعه|ecclesiastes", 0], ["so", "نشيد الأنشاد", "نشيد|song", 0],
  ["is", "إشعياء", "اشعياء|اشعيا|اشعيه|isaiah", 0], ["jr", "إرميا", "ارميا|ارمياء|jeremiah", 0], ["lm", "مراثي إرميا", "مراثي|lamentations", 0],
  ["ez", "حزقيال", "حزقيال|ezekiel", 0], ["dn", "دانيال", "دانيال|daniel", 0], ["ho", "هوشع", "هوشع|hosea", 0], ["jl", "يوئيل", "يويل|joel", 0],
  ["am", "عاموس", "عاموس|amos", 0], ["ob", "عوبديا", "عوبديا|obadiah", 0], ["jn", "يونان", "يونان|jonah", 0], ["mi", "ميخا", "ميخا|micah", 0],
  ["na", "ناحوم", "ناحوم|nahum", 0], ["hk", "حبقوق", "حبقوق|habakkuk", 0], ["zp", "صفنيا", "صفنيا|zephaniah", 0], ["hg", "حجي", "حجي|haggai", 0],
  ["zc", "زكريا", "زكريا|zechariah", 0], ["ml", "ملاخي", "ملاخي|malachi", 0], ["mt", "متى", "متي|متا|matthew|mat", 0], ["mk", "مرقس", "مرقس|مرقص|mark", 0],
  ["lk", "لوقا", "لوقا|luke", 0], ["jo", "يوحنا", "يوحنا|john", 0], ["act", "أعمال الرسل", "اعمال|acts", 0], ["rm", "رومية", "روميه|romans", 0],
  ["1co", "كورنثوس الأولى", "كورنثوس|corinthians", 1], ["2co", "كورنثوس الثانية", "كورنثوس|corinthians", 2], ["gl", "غلاطية", "غلاطيه|galatians", 0],
  ["eph", "أفسس", "افسس|ephesians", 0], ["ph", "فيلبي", "فيلبي|philippians", 0], ["cl", "كولوسي", "كولوسي|colossians", 0],
  ["1ts", "تسالونيكي الأولى", "تسالونيكي|thessalonians", 1], ["2ts", "تسالونيكي الثانية", "تسالونيكي|thessalonians", 2],
  ["1tm", "تيموثاوس الأولى", "تيموثاوس|timothy", 1], ["2tm", "تيموثاوس الثانية", "تيموثاوس|timothy", 2], ["tt", "تيطس", "تيطس|titus", 0],
  ["phm", "فليمون", "فليمون|philemon", 0], ["hb", "العبرانيين", "عبرانيين|hebrews", 0], ["jm", "يعقوب", "يعقوب|james", 0],
  ["1pe", "بطرس الأولى", "بطرس|peter", 1], ["2pe", "بطرس الثانية", "بطرس|peter", 2], ["1jo", "يوحنا الأولى", "يوحنا|john", 1],
  ["2jo", "يوحنا الثانية", "يوحنا|john", 2], ["3jo", "يوحنا الثالثة", "يوحنا|john", 3], ["jd", "يهوذا", "يهوذا|jude", 0],
  ["re", "الرؤيا", "رويا|رويه|revelation", 0],
].map(([key, name, stems, ord]) => ({ key, name, stems: stems.split("|"), ord }));
const BOOK = Object.fromEntries(BOOKS.map(b => [b.key, b]));
const ORD = [[1, /(^|\s)(1|الاول|الاولي|اولي|اول|first)(\s|$)/], [2, /(^|\s)(2|الثاني|الثانيه|ثاني|ثانيه|second)(\s|$)/], [3, /(^|\s)(3|الثالث|الثالثه|third)(\s|$)/]];
const NOISE = /(^|\s)(سفر|انجيل|رساله|بولس|الرسول|الي|اصحاح|الاصحاح|الاية|الايه|ايه|ايات|عدد|chapter|verse|book|of)(?=\s|$)/g;

// names in the UI language (strings srch_surahs / srch_books, "name|other name"), added when the UI is not Arabic
let NAMEBOOK = [];   // [normalised full name, key], longest first: "约翰二书", "1 corinthiens"
const altNames = v => String(v || "").split("|").map(x => x.trim()).filter(Boolean);
function addNames() {
  NAMEBOOK = [];
  if (isAr() || !SH.T) return;
  const ss = SH.T("srch_surahs"), bs = SH.T("srch_books");
  if (Array.isArray(ss) && ss !== SURAHS) ss.forEach((v, i) => altNames(v).forEach(n => { const k = norm(n); if (k) SURAH_BY.set(k, i + 1); }));
  if (TR?.surahs) for (const [i, n] of Object.entries(TR.surahs)) { const k = norm(n); if (k && +i) SURAH_BY.set(k, +i); }
  if (TR?.books) for (const [b, n] of Object.entries(TR.books)) { const k = norm(n); if (k) NAMEBOOK.push([k, b]); }
  if (SH.bookName) for (const b of BOOKS) { const n = SH.bookName(b.key); if (n && n !== b.key && n !== b.name) altNames(n).forEach(x => { const k = norm(x); if (k) NAMEBOOK.push([k, b.key]); }); }
  if (bs && typeof bs === "object") for (const [key, v] of Object.entries(bs)) if (BOOK[key] && v !== BOOK[key].name)
    altNames(v).forEach(n => { const k = norm(n); if (k) NAMEBOOK.push([k, key]); });
  NAMEBOOK.sort((a, b) => b[0].length - a[0].length);
}
function bookOf(nameNorm) {
  // nameNorm: normalised words before/around the numbers. Returns book key or null.
  if (NAMEBOOK.length) { const pad = " " + nameNorm + " "; for (const [n, key] of NAMEBOOK) if (pad.includes(" " + n + " ") || (n.length > 3 && !/[a-z]/.test(n) && pad.includes(n))) return key; }
  let ord = 0;
  for (const [n, re] of ORD) if (re.test(nameNorm)) ord = n;
  const toks = nameNorm.replace(NOISE, " ").split(/\s+/).filter(Boolean).map(t => core(t));
  if (!toks.length) return null;
  const joined = " " + toks.join(" ") + " ";
  for (const b of BOOKS) {
    if (!b.stems.some(st => joined.includes(" " + st + " ") || (st.length > 3 && joined.includes(st)))) continue;
    if (b.ord && b.ord !== (ord || 1)) continue;
    if (!b.ord && ord && b.key === "jo") continue;   // "يوحنا الأولى" is the epistle
    return b.key;
  }
  return null;
}

/* parse a whole query or a data ref label. Returns {kind:"b", book, c, v1, v2, rest} | {kind:"q", s, a, a2, rest} | null.
   rest = the normalised words that were not part of the reference */
function parseRef(text) {
  const s = norm(text).replace(/([㐀-鿿])(?=\d)|(\d)(?=[㐀-鿿])/g, "$1$2 ");
  if (!s) return null;
  // Bible / generic "name c:v[-v2]"
  let m = s.match(/(?:^|\s)(\d{1,3}):(\d{1,3})(?:\s+(\d{1,3}))?(?=\s|$)/);
  // "c:v-v2" -> after norm the dash is a space, so "\s v2" right after is a range only if bigger
  if (m) {
    const c = +m[1], v1 = +m[2], v2 = m[3] && +m[3] > v1 ? +m[3] : v1;
    const before = s.slice(0, m.index).trim(), after = s.slice(m.index + m[0].length).trim();
    // name usually precedes the numbers; allow "2 كورنثوس" style ordinal digit before the name
    const name = before.split(" ").slice(-4).join(" ");
    const bk = bookOf(name) || (after && bookOf(after.split(" ").slice(0, 3).join(" ")));
    if (bk) return { kind: "b", book: bk, c, v1, v2, rest: before.split(" ").slice(0, -4).join(" ") };
    const sn = surahOf(name);
    if (sn) return { kind: "q", s: sn.n, a: v1, a2: v2, rest: "" };
    if (!before && c >= 1 && c <= 114 && !after) return { kind: "q", s: c, a: v1, a2: v2, rest: "" };   // "4:157"
    return null;
  }
  // Quran "النساء 157" / "سورة لقمان 14" / "لقمان ١٤ ١٥"
  m = s.match(/^(.*?)(?:\s|^)(\d{1,3})(?:\s+(\d{1,3}))?$/);
  if (m && m[1]) {
    const sn = surahOf(m[1].split(" ").slice(-3).join(" "), true);
    if (sn) {
      const a = +m[2], a2 = m[3] && +m[3] > a ? +m[3] : a;
      return { kind: "q", s: sn.n, a, a2, rest: "" };
    }
    // Bible chapter only: "يوحنا 10" / "سفر التكوين 19"
    const bk = bookOf(m[1].split(" ").slice(-4).join(" "));
    if (bk && !m[3]) return { kind: "b", book: bk, c: +m[2], v1: 0, v2: 0, rest: "" };
  }
  return null;
}
function surahOf(words, strict) {
  const w = words.replace(/(^|\s)(سوره|سورت|ايه|الايه|ايات|surah|sura|surat|sourate|sourat|sure|сура|verse|ayah|aya)(?=\s|$)/g, " ").trim();
  const had = /(^|\s)سور(ه|ت)(\s|$)/.test(words);
  const toks = w.split(" ").filter(Boolean);
  for (let k = Math.min(3, toks.length); k >= 1; k--) {
    const cand = toks.slice(-k).join(" ");
    const n = SURAH_BY.get(cand) || SURAH_BY.get(core(cand));
    if (!n) continue;
    // one-letter and common-word surah names (ص، ق، نوح، محمد...) need "سورة" in strict mode only when ambiguous with a Bible book
    if (strict && cand.length <= 2 && !had) return null;
    return { n };
  }
  return null;
}

/* data ref -> evidence key. Quran keys are "q/<sura>/<aya>", Bible keys "b/<book>/<chapter>/<verse>" (first verse of a range). */
function refKey(r) {
  if (!r) return null;
  if (r.type === "quran" && r.key) { const [s, a] = String(r.key).split(":"); return s && a ? `q/${+s}/${+a}` : null; }
  if (r.type === "bible" && r.ref) {
    const p = parseRef(r.ref);
    return p && p.kind === "b" && p.v1 ? `b/${p.book}/${p.c}/${p.v1}` : null;
  }
  return null;
}
function refInfo(r) {   // -> {kind, book|s, c, v1, v2} for ranking against query refs
  if (r.type === "quran" && r.key) { const [s, a] = String(r.key).split(":"); return { kind: "q", s: +s, a: +a, a2: Math.max(+a, +r.to || 0) }; }   // "to": a verse range
  if (r.type === "bible" && r.ref) { const p = parseRef(r.ref); return p && p.kind === "b" ? p : null; }
  return null;
}
// display names in the UI language (first of "name|other name"), Arabic when there is no translation
// order: this module's strings in the language file, then the core (quran.json surah names, the language file's books)
const surahName = s => { const a = SH.T?.("srch_surahs"), own = altNames(Array.isArray(a) ? a[s - 1] : "")[0];
  return own && (isAr() || own !== SURAHS[s - 1]) ? own : (!isAr() && TR?.surahs?.[s]) || SURAHS[s - 1] || String(s); };
const bookName = k => { const m = SH.T?.("srch_books"), own = altNames(m && typeof m === "object" ? m[k] : "")[0];
  if (own && (isAr() || own !== BOOK[k]?.name)) return own;
  const core = !isAr() && SH.bookName ? SH.bookName(k) : "";
  return core && core !== k ? core : (!isAr() && TR?.books?.[k]) || BOOK[k]?.name || k; };
const keyLabel = key => {
  const p = key.split("/"), n = x => SH.num ? SH.num(+x) : x;
  if (p[0] === "q") return `${surahName(+p[1])} ${p[2] ? n(p[2]) : ""}`.trim();
  if (p[0] === "b") return `${bookName(p[1])}${p[2] ? " " + n(p[2]) : ""}${p[3] ? ":" + n(p[3]) : ""}`;
  return key;
};

/* ---------- translated verses (UI not in Arabic): data/i18n/<lang>/quran.json and bible.json ----------
   Accepted shapes: {"_source": "...", "4:157": "text"} or {"v": {...}} / {"verses": {...}}; Bible keys
   "jo 10:30", "jo/10/30", "b/jo/10/30" or nested {jo: {10: {30: "text"}}}; a value may be a string, [.., text] or {t|text} */
let TR = null, TRP = null, TRLG = "";
const trStr = x => typeof x === "string" ? x : Array.isArray(x) ? x.filter(y => typeof y === "string").pop() || "" : x && typeof x === "object" ? x.t || x.text || "" : "";
const trSrc = d => { const s = d && (d.name || d._source || d.source || d.edition); return typeof s === "string" ? s : s ? s.name || s.title || "" : ""; };
const trBody = d => d && typeof d === "object" ? (d.v && typeof d.v === "object" ? d.v : d.verses && typeof d.verses === "object" ? d.verses : d) : null;
function verses() {
  if (isAr()) return Promise.resolve(null);
  if (TRP && TRLG === LG) return TRP;
  TRLG = LG; TR = null;
  const get = f => fetch(`data/i18n/${LG}/${f}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
  return TRP = Promise.all([get("quran"), get("bible")]).then(([q, b]) => {
    if (TRLG !== LG) return TR;
    TR = { q: trBody(q), b: trBody(b), qs: trSrc(q), bs: trSrc(b), surahs: q && typeof q.surahs === "object" ? q.surahs : null, books: {} };
    // book names in the translation's own words: bible.json refs map "يوحنا 10:30" -> {ref: "John 10:30"}
    if (b && b.refs && typeof b.refs === "object") for (const [ar, x] of Object.entries(b.refs)) {
      const k = parseRef(ar), name = x && typeof x.ref === "string" ? x.ref.replace(/\s*\d+(?::[\d\-–,]+)?\s*$/, "").trim() : "";
      if (k && k.kind === "b" && name && !TR.books[k.book]) TR.books[k.book] = name;
    }
    addNames();   // the translation's surah names are searchable too
    if (TR.q || TR.b) { REFTEXT = null; CACHE = { q: null }; for (const r of RECORDS) if (r.all !== undefined) addTr(r); }
    return TR;
  });
}
const pick = (d, keys, path) => {
  if (!d) return "";
  for (const k of keys) if (d[k] != null) { const s = trStr(d[k]); if (s) return s; }
  let x = d; for (const k of path) x = x?.[k];
  return trStr(x);
};
// translated text of an evidence key ("q/4/157", "b/jo/10/30"); to = last verse of a Bible range
function trVerse(key, to) {
  if (!TR || !key) return "";
  const p = key.split("/");
  if (p[0] === "q" && p[2]) return pick(TR.q, [`${p[1]}:${p[2]}`, `${p[1]}/${p[2]}`, key], [p[1], p[2]]);
  if (p[0] === "b" && p[3]) {
    const out = [];
    for (let v = +p[3]; v <= Math.max(+p[3], to || 0) && out.length < 12; v++) {
      const t = pick(TR.b, [`${p[1]} ${p[2]}:${v}`, `${p[1]}/${p[2]}/${v}`, `b/${p[1]}/${p[2]}/${v}`, `${p[1]}.${p[2]}.${v}`], [p[1], p[2], String(v)]);
      if (t) out.push(t);
    }
    return out.join(" ");
  }
  return "";
}
const trSource = kind => TR ? (kind === "q" ? TR.qs : TR.bs) : "";
// the translated words of a record's cited verses join its cited-text field
function addTr(r) {
  if (!TR || r.trDone) return;
  r.trDone = true;
  const t = (r.it.refs || []).map(x => { const k = x.type === "bible" && !x.ok ? null : refKey(x), p = x.type === "bible" && k ? parseRef(x.ref) : null; return k ? trVerse(k, p?.v2) : ""; })
    .filter(Boolean).map(normI).join(" | ");
  if (!t) return;
  r.nr += t + " "; r.all = r.nq + (r.nx || "") + r.na + r.nt + r.nr + r.nb;
  addTokens(r, " " + t + " ", 3);
}

/* ---------- records ---------- */
let RECORDS = [], EXTRA = null, REFIDX = null, PREPPED = 0;
// the text of an entry in the UI language: fields translated in place, or it.i18n[lang] / it.tr[lang] = {q, a, p, tags}
// merged phrasings are Arabic: full weight for Arabic text, a step below when the entry shows a translation
const naW = r => isAr() || !r.it._tr ? 4.5 : 3.5;
const textOf = it => { const o = !isAr() && (it.i18n?.[LG] || it.tr?.[LG]); return o && typeof o === "object" ? { ...it, ...o } : it; };
function prep(r) {   // normalise one record once
  if (r.all !== undefined) return r;
  const it = textOf(r.it);
  // another language: the Arabic original of a translated entry (it._ar from the core's overlay) is searched too,
  // a step below the translation, so a query typed in Arabic still finds it
  const orig = !isAr() && it._ar && typeof it._ar === "object" ? it._ar : null;
  r.nq = " " + normI(it.q) + " ";
  r.nx = orig ? " " + norm(orig.q) + " " : "";
  r.nt = " " + normI((it.tags || []).join(" | ")) + " ";
  r.nb = " " + normI([it.a, ...(it.p || [])].join(" ")) + (orig ? " " + norm([orig.a, ...(orig.p || [])].join(" ")) : "") + " ";
  r.ri = [];
  const parts = [];
  for (const x of it.refs || []) {   // cited texts stay Arabic in every language; their translation joins in addTr()
    const info = refInfo(x);
    if (info) r.ri.push(info);
    if (x.type === "quran") parts.push(EXTRA?.qt?.[x.key] || normUthmani(x.text), norm(x.surahName));
    else parts.push(norm(x.ref), norm(x.text || x.quote || ""));
  }
  r.nr = " " + parts.join(" | ") + " ";
  r.na = EXTRA?.alt?.[it.id] ? " " + EXTRA.alt[it.id] + " " : "";   // Arabic phrasings of merged questions
  r.all = r.nq + r.nx + r.na + r.nt + r.nr + r.nb;
  r.boost = Math.log2((it.n || 1) + 1) * 0.35 + Math.min(it.clips?.length || 0, 6) * 0.05;
  addTokens(r, r.nq, 6); addTokens(r, r.nx, 4); addTokens(r, r.na, naW(r)); addTokens(r, r.nt, 3); addTokens(r, r.nr, 3);
  addTr(r);
  PREPPED++;
  return r;
}
/* inverted index: token -> records (with the best field weight). A query word is looked up by scanning the
   vocabulary (tens of thousands of short tokens) instead of every record's text. */
let VOC = new Map(), VKEYS = null, TOKCACHE = new Map();
function addTokens(r, field, lv) {
  if (!field) return;
  for (const tok of field.split(" ")) {
    if (!tok || tok === "|") continue;
    let e = VOC.get(tok);
    if (!e) { VOC.set(tok, e = { ids: [], lv: [] }); VKEYS = null; }
    const last = e.ids.length - 1;
    if (e.ids[last] === r.i) { if (e.lv[last] < lv) e.lv[last] = lv; continue; }
    e.ids.push(r.i); e.lv.push(lv);
  }
}
const RX = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let VSTR = "";
function tokensFor(a) {
  let hit = TOKCACHE.get(a);
  if (hit) return hit;
  if (VKEYS === null) { VKEYS = [...VOC.keys()]; VSTR = "\n" + VKEYS.join("\n") + "\n"; TOKCACHE = new Map(); }
  hit = [];
  const ar = arw(a), han = isZh() && /[㐀-鿿豈-﫿]/.test(a);
  if (a.length <= 2 && !han) { for (const t of ar ? [a, "ال" + a, "و" + a] : [a]) if (VOC.has(t)) hit.push(t); }
  else {
    // one native regex pass over the joined vocabulary. Arabic: 3-letter stems only at a word start (after ال/و/بال/لل);
    // other languages: the word as a word start ("trinit" finds "trinity"); Chinese pairs: anywhere in a token
    const anchored = ar ? a.length <= 3 : !han;
    const re = new RegExp(!anchored ? RX(a) : ar ? "\n(?:وال|بال|لل|ال|و)?" + RX(a) : "\n" + RX(a), "g");
    let m, lastEnd = -1;
    while ((m = re.exec(VSTR))) {
      const st = VSTR.lastIndexOf("\n", m.index + (anchored ? 1 : 0) - 1) + 1, en = VSTR.indexOf("\n", m.index + 1);
      if (st > lastEnd) hit.push(VSTR.slice(st, en));
      lastEnd = en; re.lastIndex = en;
    }
  }
  TOKCACHE.set(a, hit);
  return hit;
}
function build(items) {
  const lg = langNow();
  if (lg !== LG) { LG = lg; TRP = null; TR = null; }
  addNames();
  if (!isAr()) verses();
  RECORDS = items.map((it, i) => ({ it, i })); BYIT = null;
  REFIDX = null; REFTEXT = null; PREPPED = 0; CACHE = { q: null }; VOC = new Map(); VKEYS = null; TOKCACHE = new Map(); OFF = null;
  // normalise while the user reads the page, in small slices so scrolling stays smooth
  let i = 0;
  const idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 30));
  const step = dl => { while (i < RECORDS.length && dl.timeRemaining() > 1) prep(RECORDS[i++]); if (i < RECORDS.length) idle(step); };
  idle(step);
  return RECORDS;
}
fetch("data/search.json").then(r => r.ok ? r.json() : null).then(d => {
  if (!d) return;
  EXTRA = d; CACHE = { q: null }; OFF = null; REFTEXT = null;
  // records prepared before the file arrived take the extras now
  for (const r of RECORDS) if (r.all !== undefined) {
    r.na = d.alt?.[r.it.id] ? " " + d.alt[r.it.id] + " " : "";
    const qt = (r.it.refs || []).filter(x => x.type === "quran" && d.qt?.[x.key]).map(x => d.qt[x.key]).join(" | ");
    if (qt) { r.nr += qt + " "; addTokens(r, " " + qt + " ", 3); }
    r.all = r.nq + (r.nx || "") + r.na + r.nt + r.nr + r.nb;
    addTokens(r, r.na, naW(r));
  }
}).catch(() => {});

/* ---------- query ---------- */
// colloquial and inflected words: tried only when the word as typed is found nowhere
const SUFFIX = [["تها", "ه"], ["تهم", "ه"], ["ته", "ه"], ["تي", "ه"], ["وني", ""], ["ونا", ""], ["وا", ""], ["ين", ""], ["ون", ""], ["ات", ""], ["ها", ""], ["هم", ""], ["كم", ""], ["ه", ""], ["ي", ""]];
const ENDINGS = {
  en: /(?:ies|es|s|'s)$/, fr: /(?:es|s|x)$/, es: /(?:es|s)$/, pt: /(?:ões|es|s)$/, id: /(?:nya|kan|an|lah)$/,
  ru: /(?:ами|ями|ого|его|ому|ему|ах|ях|ов|ев|ей|ой|ом|ем|ам|ям|ую|юю|ая|яя|ые|ие|ый|ий|а|я|ы|и|у|ю|е|о)$/,
};
function fallbacks(w) {
  if (!arw(w)) {   // the word without a plural or case ending, matched as a word start ("prophets" -> "prophet")
    const re = ENDINGS[LG];
    const b = re && w.length >= 5 ? w.replace(re, "") : "";
    return b && b !== w && b.length >= 4 ? [b] : [];
  }
  const out = new Set();
  let a = w;
  if (/^[وفبلك]/.test(a) && a.length >= 4) out.add(a = core(a.slice(1)));
  for (const x of [w, a]) for (const [suf, rep] of SUFFIX) if (x.endsWith(suf) && x.length - suf.length >= 3) { out.add(x.slice(0, -suf.length) + rep); break; }
  if (/^(و?لا|ما)/.test(w) && w.length >= 6) out.add(w.replace(/^(و?لا|ما)/, ""));   // glued negation: "لايقرا", "مايصلي"
  // spoken present tense "ب" + verb ("بصلي" = أصلي, "بنسى" = أنسى, "بيقول" = يقول): the verb with its own prefix
  if (/^ب[^ا]/.test(w) && w.length >= 4) { const v = w.slice(1); out.add(v); if (!/^[يتنا]/.test(v) || /^ن../.test(v) && w.length === 4) out.add("ي" + v); }
  // the "انفعل" form ("ينصلب", "انصلب"): the plain verb
  if (/^[يت]ن/.test(w) && w.length >= 5) out.add(w[0] + w.slice(2));
  if (/^ان/.test(w) && w.length >= 5) out.add("ي" + w.slice(2));
  for (const x of [...out, w]) if (/^(ين|ان|يت|تت|ات|نت|ي|ت|ن)/.test(x) && x.length >= 5) out.add(x.replace(/^(ين|ان|يت|تت|ات|نت|ي|ت|ن)/, ""));
  if (/^[اينت]/.test(w) && w.length === 4) out.add(w.slice(1));   // a 4-letter present tense: its 3-letter root ("اقصر" -> قصر)
  out.delete(w);
  return [...out].filter(x => x.length >= 3);
}
let CACHE = { q: null }, QC = { q: null };
function compile(query) {
  if (QC.q === query && QC.lg === LG) return QC;
  const ar = isAr();
  const s = normI(query);
  const ref = parseRef(query);
  const terms = [];
  let pad = " " + s + " ";
  if (!ar) {   // other languages: no Arabic synonyms or clitics; words as typed, plain plural/case endings as a weaker hint
    const stop = stopOf();
    let words = pad.split(" ").filter(Boolean);
    const content = words.filter(w => !stop.has(w));
    if (content.length) words = content;
    // an Arabic word typed while the UI is in another language: Arabic stop words and clitics, no synonyms
    const arc = words.filter(w => !(ARS.test(w) && STOP.has(w)));
    if (arc.length) words = arc;
    for (const w of [...new Set(words)]) terms.push({ alts: [[ARS.test(w) ? core(w) : w, 1]], w: 1, word: w });
    QC = { q: query, lg: LG, s, ref, terms, phrase: s.includes(" ") ? " " + s + " " : "" };
    if (ref) QC.textTerms = terms.filter(t => !/^\d/.test(t.word) && !SURAH_BY.has(t.word) && !bookOf(t.word));
    return QC;
  }
  for (const c of CONCEPTS) {   // multi-word synonym concepts first, longest first
    const i = pad.indexOf(" " + c.phrase + " ");
    if (i >= 0) {
      // its own words count too, weakly, inside the same term: an entry that says it in other words still has it
      const own = c.phrase.split(" ").filter(x => x.length >= 3 && !STOP.has(x)).map(core);
      terms.push({ alts: [[c.phrase, 1], ...c.alts.filter(a => a !== c.phrase).map(a => [a, 0.85]), ...own.map(a => [a, 0.5])], w: Math.min(2, c.phrase.split(" ").length), concept: true });
      pad = pad.slice(0, i) + " " + pad.slice(i + c.phrase.length + 1);
    }
  }
  let words = pad.split(" ").filter(Boolean);
  // Latin words in an Arabic query: English function words drop; the rest are optional ("عيسى كلمة الله word of God",
  // "charlie تيك توك"): they add to the score where they match but an entry is not required to have them
  const hasAr = words.some(w => ARS.test(w)), stopEn = STOPS.en ||= new Set(STOPL.en.split(" ").map(norm));
  const content = words.filter(w => !STOP.has(w) && !(hasAr && /^[a-z]+$/.test(w) && stopEn.has(w)));
  if (content.length || terms.length) words = content;
  for (const w of [...new Set(words)]) {
    const c = core(w);
    const syn = WORDSYN.get(c);
    terms.push({ alts: [[c, 1], ...(syn || []).filter(a => a !== c).map(a => [a, 0.85])], w: 1, word: w, opt: hasAr && /^[a-z]+$/.test(w) });
  }
  QC = { q: query, lg: LG, s, ref, terms, phrase: s.includes(" ") ? " " + s + " " : "" };
  if (ref) {   // book, surah and numbers are not needed as text when the reference itself matches
    const isRefWord = w => /^\d/.test(w) || REFWORD.test(" " + w + " ") || SURAH_BY.has(w) || SURAH_BY.has(core(w)) || !!bookOf(w);
    QC.textTerms = terms.filter(t => !t.word || !isRefWord(t.word));
  }
  return QC;
}
const REFWORD = /\s(سوره|سورت|سفر|انجيل|رساله|اصحاح|الاصحاح|ايه|الايه|ايات|الاول|الاولي|الثاني|الثانيه|الثالث|الثالثه)\s/;
// does a normalised field contain the term? short stems only at a word start, so "الم" does not hit "العالم"
const has = (f, a) => a.length > 3 ? f.includes(a)
  : a.length === 3 ? f.includes(" " + a) || f.includes(" ال" + a) || f.includes(" وال" + a) || f.includes(" بال" + a) || f.includes(" لل" + a) || f.includes(" و" + a)
  : f.includes(" " + a + " ") || f.includes(" ال" + a + " ") || f.includes(" و" + a + " ");
// 0 no, 1 same chapter, 2 + position: the text itself, and how early the entry cites it (its first evidence = central)
const refHit = (ref, ri) => {
  let best = 0;
  for (let k = 0; k < ri.length; k++) {
    const x = ri[k];
    if (ref.kind === "q" && x.kind === "q" && x.s === ref.s && x.a <= ref.a2 && (x.a2 || x.a) >= ref.a) return 2 + Math.min(k, 200);
    if (ref.kind === "b" && x.kind === "b" && x.book === ref.book && x.c === ref.c) {
      if (!ref.v1) best = 1; else if (ref.v1 <= x.v2 && ref.v2 >= x.v1) return 2 + Math.min(k, 200);
    }
  }
  return best;
};
/* the answers and points are not tokenised (that is most of the text and would make the first search slow on a phone):
   they are joined into one string and searched natively, one pass per word form */
let ALL = "", OFF = null;
function corpus() {
  if (OFF) return;
  const parts = [], off = new Int32Array(RECORDS.length + 1);
  let pos = 0;
  RECORDS.forEach((r, i) => { off[i] = pos; parts.push(r.nb); pos += r.nb.length + 1; });
  off[RECORDS.length] = pos;
  ALL = parts.join("\n"); OFF = off; BODYCACHE = new Map();
}
const recAt = pos => { let lo = 0, hi = OFF.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (OFF[m] <= pos) lo = m; else hi = m - 1; } return lo; };
const PRE3 = [" ", " ال", " و", " وال", " بال", " لل"], PRE2 = [" ", " ال", " و"];
function scan(a, fn) {   // calls fn(record index) once for every record whose answer text contains a
  // other languages: the word at a word start (every word in ALL follows a space); Chinese pairs anywhere
  const ws = !arw(a) && !(isZh() && /[㐀-鿿豈-﫿]/.test(a));
  const re = new RegExp((ws ? " " : "") + RX(a), "g"), short = arw(a) && a.length <= 3 && !a.includes(" ");
  let m;
  while ((m = re.exec(ALL))) {
    if (short) {   // short stems only at a word start (2 letters: whole word)
      const at = m.index, pre = a.length === 3 ? PRE3 : PRE2;
      const ok = pre.some(p => ALL.startsWith(p, at - p.length)) && (a.length === 3 || " \n".includes(ALL[at + a.length] || " "));
      if (!ok) { re.lastIndex = at + 1; continue; }
    }
    const i = recAt(m.index); fn(i); re.lastIndex = OFF[i + 1];
  }
}
let BODYCACHE = new Map();
function bodyIds(a) {   // records whose answer contains a; kept between keystrokes
  let ids = BODYCACHE.get(a);
  if (!ids) {
    ids = []; scan(a, i => ids.push(i));
    if (BODYCACHE.size > 300) BODYCACHE = new Map();
    BODYCACHE.set(a, ids);
  }
  return ids;
}
// best field weight of one term in each record: question 6, merged phrasing 4.5, tags/cited texts 3, answer 1.5
function levels(alts) {
  corpus();
  const L = new Float32Array(RECORDS.length);
  for (const [a, aw] of alts) {
    if (a.includes(" ")) {   // phrase: records that have its rarest word, then the phrase itself
      let best = null, bestN = Infinity;
      for (const w of a.split(" ")) {
        if (w.length < 3) continue;
        const toks = tokensFor(w), n = toks.reduce((s, t) => s + VOC.get(t).ids.length, 0);
        if (n < bestN) { best = toks; bestN = n; }
      }
      const cand = new Set();
      for (const t of best || []) for (const id of VOC.get(t).ids) cand.add(id);
      for (const id of cand) {
        const r = RECORDS[id];
        if (!r.all.includes(a)) continue;
        const v = (r.nq.includes(a) ? 6 : r.na.includes(a) ? 4.5 : r.nt.includes(a) || r.nr.includes(a) ? 3 : 1.5) * aw;
        if (v > L[id]) L[id] = v;
      }
      if (aw >= 1) for (const id of bodyIds(a)) if (L[id] < 1.5 * aw) L[id] = 1.5 * aw;
      continue;
    }
    let n = 0;
    for (const t of tokensFor(a)) {
      const e = VOC.get(t);
      n += e.ids.length;
      for (let k = 0; k < e.ids.length; k++) { const v = e.lv[k] * aw; if (v > L[e.ids[k]]) L[e.ids[k]] = v; }
    }
    // answers are searched for the word as typed (and its fallbacks), not for every synonym, and not for words that
    // are already everywhere in questions and tags: that keeps typing fast on a phone
    const vb = 1.5 * aw;
    if (aw >= 0.8 && a.length >= (arw(a) ? 4 : isZh() ? 1 : 3) && n < 400) for (const id of bodyIds(a)) if (L[id] < vb) L[id] = vb;
  }
  let df = 0;
  for (let i = 0; i < L.length; i++) if (L[i]) df++;
  return { L, df };
}
/* score every record once per query (all sections), then match() is a lookup */
function run(query) {
  if (CACHE.q === query) return CACHE;
  const Q = compile(query);
  const N = RECORDS.length;
  if (PREPPED < N) for (let i = 0; i < N; i++) prep(RECORDS[i]);
  const S = new Float64Array(N);
  const H = new Uint8Array(N);
  if (Q.ref) for (let i = 0; i < N; i++) H[i] = refHit(Q.ref, RECORDS[i].ri);
  const T = Q.terms.map(t => {
    let { L, df } = levels(t.alts);
    if (t.word) {   // also try the word without clitics and endings: fully when it is (almost) nowhere as typed,
      let fb = fallbacks(t.word);   // as a weaker hint (questions and tags only) when it is long enough to have them
      if (fb.length && df < 3) {
        // the word is (almost) nowhere as typed: a fallback that is a known word brings its synonyms ("بصلي" -> "يصلي" -> الصلاة)
        if (isAr()) fb = [...new Set([...fb, ...fb.flatMap(a => (WORDSYN.get(a) || []).filter(x => !x.includes(" ")))])];
        ({ L, df } = levels([...t.alts, ...fb.map(a => [a, 0.8])]));
      }
      else if (fb.length && t.word.length >= 5) ({ L, df } = levels([...t.alts, ...fb.map(a => [a, 0.7])]));
    }
    return { t, L, df, idf: Math.log(1 + N / (1 + Math.max(df, 3))) };   // a word in 1-3 entries weighs like one in 3
  });
  // a word found nowhere (a typo, a word the entries never use, an English word in an Arabic query) cannot be matched
  // by any entry: it does not count against coverage, as long as some other word is known
  const known = T.some(x => x.df) ? T.filter(x => x.df) : T;
  const textOnly = Q.textTerms ? known.filter(x => Q.textTerms.includes(x.t)) : known;
  // a reference query ("الممتحنة 8"): entries that do not cite it are matched on the words, not on the numbers
  const plain = Q.ref ? known.filter(x => !/^\d+$/.test(x.t.word || "")) : known;
  for (let i = 0; i < N; i++) {
    const r = RECORDS[i];
    let score = 0;
    const h = H[i];
    if (h) score += h >= 2 ? 80 + 12 / (h - 1) : 30;
    const terms = h ? textOnly : plain;
    if (!terms.length) { S[i] = score ? score + r.boost : Q.terms.length || Q.ref ? 0 : 1; continue; }
    let got = 0, total = 0, gotIdf = 0, totIdf = 0, base = 0, inQ = 0;
    for (const x of terms) {
      const v = x.L[i];
      if (!v && x.t.opt) continue;
      total += x.t.w; totIdf += x.idf * x.t.w;
      if (!v) continue;
      got += x.t.w; gotIdf += x.idf * x.t.w; base += v * x.idf * x.t.w;
      if (v >= 6) inQ += x.t.w;
    }
    const need = total <= 2 ? total : Math.max(2, Math.ceil(total * 0.4));
    const cov = totIdf ? gotIdf / totIdf : 0;
    if (got >= need && cov >= 0.3) {
      score += base * cov * cov;
      if (inQ === total) score += 8;
      if (Q.phrase && (r.nq.includes(Q.phrase) || r.na.includes(Q.phrase))) score += 15;
    }
    if (Q.phrase && Q.s.length >= 8 && r.nr.includes(Q.phrase)) score += 25;   // the words of a cited verse
    S[i] = score > 0 ? score + r.boost : 0;
  }
  return CACHE = { q: query, S };
}
/* a record from somewhere else (an index built before this file arrived, Astra round 1 item 8): find its item in
   our records, and build them from SH.DB if build() was never called */
let BYIT = null;
function own(r) {
  if (r && RECORDS[r.i]?.it === r.it) return r.i;
  const it = r?.it || r;
  if (!RECORDS.length && SH.DB?.items) build(SH.DB.items);
  if (!BYIT || BYIT.n !== RECORDS.length) { BYIT = new Map(RECORDS.map(x => [x.it, x.i])); BYIT.n = RECORDS.length; }
  return BYIT.get(it) ?? -1;
}
function match(r, query) {
  if (!norm(query)) return 1;
  const i = own(r);
  return i < 0 ? 0 : run(query).S[i] || 0;
}

/* ---------- highlight ---------- */
const CH = { "ا": "[اأإآٱء]?", "ي": "[يىئ]", "ه": "[هة]", "و": "[وؤ]" };
const DIA = "[\\u064B-\\u065F\\u0670\\u0640]*";
// Latin letters with their accented forms, Cyrillic е with ё: highlight finds "jesus" in "Jésus"
const LAT = { a: "[aàáâãäåā]", c: "[cç]", e: "[eèéêëē]", i: "[iìíîïī]", n: "[nñ]", o: "[oòóôõöō]", u: "[uùúûüū]", y: "[yÿý]", "е": "[её]" };
function highlight(text, query) {
  let s = SH.esc(text);
  if (!query || !query.trim()) return s;
  const Q = compile(query);
  const alts = new Set();
  if (!isAr()) {   // the words as word starts, accents and case ignored; Chinese: the typed run itself, then its pairs
    for (const run of norm(query).match(HAN) || []) alts.add(run);
    for (const t of Q.terms) { const w = ARS.test(t.word) ? t.alts[0][0] : t.word; if (w.length > 1 || /[㐀-鿿]/.test(w)) alts.add(w); }
    if (!alts.size) return s;
    // Arabic words keep the Arabic letter classes and may follow a clitic; others start a word (Chinese: anywhere)
    const lead = isZh() ? "" : "(?<![\\p{L}\\p{M}])";
    const pats = [...alts].sort((a, b) => b.length - a.length).map(a => ARS.test(a)
      ? [...a].map(ch => ch === " " ? "\\s+" : (CH[ch] || RX(ch)) + DIA).join("")
      : lead + [...a].map(ch => LAT[ch] || (/\d/.test(ch) ? `[${ch}${String.fromCharCode(0x660 + +ch)}]` : RX(ch))).join(""));
    try { s = s.replace(new RegExp(`(${pats.join("|")})`, "giu"), "<mark>$1</mark>"); } catch { /* ignore */ }
    return s;
  }
  for (const t of Q.terms) for (const [a] of t.alts) if (a.length > 1 && !/^[\x00-\x7f]+$/.test(a) || a.length > 2) alts.add(a);
  if (!alts.size) return s;
  const pats = [...alts].sort((a, b) => b.length - a.length).map(a => [...a].map(ch => ch === " " ? "\\s+(?:[^\\s<]*\\s+)?" :
    (CH[ch] || (/\d/.test(ch) ? `[${ch}${String.fromCharCode(0x660 + +ch)}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))) + DIA).join(""));
  try { s = s.replace(new RegExp(`(${pats.join("|")})`, "gi"), "<mark>$1</mark>"); } catch { /* ignore */ }
  return s;
}

/* ---------- reverse reference index (shared with features/evidence.js) ---------- */
/* where a ref was actually cited: its src points from build_data; data without src: the summary's own clip for the
   source's evidence (refs[:pr]); otherwise nothing, and the ref is not filed under that entry (Astra round 1, item 2) */
function refPoints(it, r, i = (it.refs || []).indexOf(r)) {
  if (Array.isArray(r.src)) return r.src.filter(p => p && p.v).map(p => ({ v: p.v, t: +p.t || 0 }));
  const c = it.clips?.[0];
  return c && i >= 0 && i < (it.pr || 0) ? [{ v: c.v, t: c.t || 0 }] : [];
}
function refIndex() {
  if (REFIDX) return REFIDX;
  REFIDX = new Map();
  for (const it of SH.DB?.items || []) {
    const seen = new Set();
    for (const [i, r] of (it.refs || []).entries()) {
      if (r.type === "bible" && !r.ok) continue;      // unverified Bible refs are not linked
      if (r.type === "quran" && !r.text) continue;
      if (!refPoints(it, r, i).length) continue;      // not proven to be cited where this entry comes from
      const k = refKey(r);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      (REFIDX.get(k) || REFIDX.set(k, []).get(k)).push(it);
    }
  }
  return REFIDX;
}
// query -> evidence key the user most likely means: a reference, or the words of one cited verse
let REFTEXT = null;
function textKey(query) {
  const s = normI(query);
  if (s.length < 8 || !s.includes(" ")) return null;
  if (!REFTEXT) {
    REFTEXT = [];
    for (const [k, items] of refIndex()) {
      const r = items[0].refs.find(x => refKey(x) === k);
      // other languages: the words of the translated verse (none until data/i18n/<lang>/ has arrived)
      const t = !isAr() ? normI(trVerse(k)) : r.type === "quran" ? (EXTRA?.qt?.[r.key] || "") + " " + normUthmani(r.text) : norm(r.text);
      if (!t) continue;
      REFTEXT.push([k, " " + t + " ", new Set(items.map(i => i.id)).size]);
    }
  }
  let best = null;
  for (const [k, t, n] of REFTEXT) if (t.includes(" " + s + " ") && (!best || n > best[1])) best = [k, n];
  return best ? best[0] : null;
}
function queryKey(query) {
  const p = parseRef(query);
  if (!p) return textKey(query);
  if (p.kind === "q") return `q/${p.s}/${p.a}`;
  if (p.kind === "b" && p.v1) return `b/${p.book}/${p.c}/${p.v1}`;
  if (p.kind === "b") return `b/${p.book}/${p.c}`;
  return null;
}

/* records of every section, for the "results in another section" line */
const allRecords = () => RECORDS;

/* ---------- UI strings (srch_*), translated through i18n/<lang>.json like the core strings ----------
   {0} {1} placeholders (SH.T convention); counted nouns come from SH.count and its forms */
// defaults only: a language file that arrived first keeps its translations
const defaults = o => { const cur = SH._S || SH.strings({}); if (cur && typeof cur === "object") { for (const k in o) if (!(k in cur)) cur[k] = o[k]; return cur; } SH.strings(o); return {}; };
const S0 = defaults({
  srch_surahs: SURAHS,                                                   // 114 names; "name|other name" adds a searchable alias
  srch_books: Object.fromEntries(BOOKS.map(b => [b.key, b.name])),       // book key -> name (keys as in scripts/bible_ref.py)
  srch_elsewhere: "{0} في «{1}»",                                    // {0} = "٣ نتائج", {1} = a section name
  srch_ref_page: "افتح صفحة النص",
  srch_ref_cited: "ورد في {0}",                                          // {0} = "شبهتين" / "١٢ شبهة"
});
// forms this module counts with, when the core and the language file do not have them yet
const FORMS = {};
// {0} {1}: SH.T fills them; whatever it leaves is filled here, so older cores work too
const fmt = (k, ...a) => String(SH.T(k, ...a)).replace(/\{(\d)\}/g, (m, x) => a[x] ?? m);
const cnt = (n, w, gen) => {
  const f = (SH._S || SH.strings({}) || S0).forms;   // the Arabic base: a language file brings its own forms
  if (f && !f[w] && FORMS[w]) f[w] = FORMS[w];
  return SH.count && f?.[w] ? SH.count(n, w, gen) : SH.num(n);
};
// kept for older callers: Arabic counted noun from explicit forms
const countN = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${SH.num(n)} ${few}` : `${SH.num(n)} ${many}`;
const explain = q => { const Q = compile(q); run(q); return Q.terms.map(t => ({ word: t.word, alts: t.alts.map(a => a[0]).join('|'), df: levels(t.alts).df, fb: t.word ? fallbacks(t.word) : [] })); };
SH.search = { build, match, highlight, explain, countN, norm, parseRef, refKey, refIndex, queryKey, keyLabel, allRecords, SURAHS, BOOK, BOOKS,
  surahName, bookName, verses, trVerse, trSource, fmt, cnt, FORMS, lang: () => LG, isAr, refPoints };

/* ---------- other sections + reference suggestion above the results ---------- */
const SECTION = { caller: "tabShubuhat", muslim: "tabMuslims", sheikh: "tabBible" };   // core string keys
let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
  .srch-hint{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;margin:0 0 12px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--r-card);background:var(--surface);font-size:14px;color:var(--text-2)}
  .srch-hint a{color:var(--accent-ink);font-weight:500;text-decoration:none}
  .srch-hint a:hover{text-decoration:underline}
  .srch-ref{display:block;margin:0 0 12px;padding:12px 16px;border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--quran-paper);color:var(--text);text-decoration:none}
  .srch-ref .lbl{font-weight:600;color:var(--accent-ink)}
  .srch-ref .n{color:var(--muted);font-size:13px;margin-inline-start:8px}
  .srch-ref q{margin-top:4px;font-family:var(--read);font-size:17px;line-height:1.9;quotes:none;color:var(--text-2);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .srch-ref q.tr{font-family:var(--ui);font-size:15px;line-height:1.7}
  .srch-ref:hover{border-color:var(--accent)}`;
  document.head.append(st);
}
SH.hooks.results.push((LAST, state, $view) => {
  $view.querySelectorAll(".srch-hint,.srch-ref").forEach(e => e.remove());
  const q = (state.q || "").trim();
  const list = $view.querySelector("#list");
  if (!q || !list) return;
  css();
  // 1) a reference query: offer the page of that text first
  const key = queryKey(q);
  if (key && SH.routes.ref) {
    const idx = refIndex();
    let items = idx.get(key) || [], text = "";
    if (!items.length && key.split("/").length === 3 && key[0] === "b") {   // chapter only
      items = [...idx.entries()].filter(([k]) => k.startsWith(key + "/")).flatMap(([, v]) => v);
    }
    if (items.length) {
      const r = items[0].refs.find(x => refKey(x) === key);
      text = r ? (r.text || "") : "";
      const a = document.createElement("a");
      a.className = "srch-ref"; a.href = "#/ref/" + key;
      const tr = isAr() ? "" : trVerse(key);   // other languages: the translated verse when it has arrived
      a.innerHTML = `<span class="lbl">${SH.esc(keyLabel(key))}</span><span class="n">${fmt("srch_ref_cited", cnt(new Set(items.map(i => i.id)).size, "shubha", true))} · ${SH.T("srch_ref_page")}</span>${tr ? `<q class="tr">${SH.esc(tr)}</q>` : text ? `<q lang="ar" dir="rtl">${SH.esc(text)}</q>` : ""}`;
      list.before(a);
    }
  }
  // 2) few or no results here: say where else the query finds something
  if (LAST.length >= 5) return;
  const counts = {};
  for (const r of RECORDS) {
    const m = SH.modeOf(r.it);
    if (m === state.mode) continue;
    if (match(r, q) > 0) counts[m] = (counts[m] || 0) + 1;
  }
  const links = Object.entries(counts).filter(([, n]) => n).sort((a, b) => b[1] - a[1])
    .map(([m, n]) => `<a href="${SH.MODE_HASH[m]}?q=${encodeURIComponent(q)}">${SH.esc(fmt("srch_elsewhere", cnt(n, "result"), SH.T(SECTION[m])))}</a>`);
  if (!links.length) return;
  const d = document.createElement("div");
  d.className = "srch-hint"; d.setAttribute("role", "status");
  d.innerHTML = links.join("");
  list.before(d);
});
})();
