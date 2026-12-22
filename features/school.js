/* feature: school — «مدرسة الحوار». Owned by session C4. Registers on window.SH.
   #/drill      objection drill: real objection → one minute to think → the sheikh's points and evidence → self-rating → follow-up
   #/progress   where is my argument weak? status per section and today's reviews (Leitner boxes)
   #/today      three minutes of dialogue school: a lesson picked by the local date from app/data/school.json
   Progress lives in localStorage only ("sh.school.v1"); nothing leaves the device.
   i18n: every visible string is an sch_* key in SH.strings (i18n/<lang>.json overrides them); {name} is a variable.
   Item text (q/a/p/refs) is always read from SH.DB.items at render time, so a translated overlay shows through. */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

  /* ---------- strings ---------- */
  const STR = {
    sch_trk_religions: "مقارنة الأديان", sch_trk_atheism: "الإلحاد والشك", sch_trk_aqeedah: "العقيدة والنبوة", sch_trk_muslims: "أسئلة المسلمين",
    sch_trkd_religions: "الثالوث والكتاب المقدس والصلب واليهودية",
    sch_trkd_atheism: "وجود الخالق والشر والقدر وأسئلة الملحدين",
    sch_trkd_aqeedah: "اعتراضات غير المسلمين على القرآن والنبي والتشريع",
    sch_trkd_muslims: "ما يسأل عنه المسلمون في العقيدة والفقه والقرآن",
    sch_rate_e: "استحضرت الدليل أيضاً", sch_rate_e_hint: "الجواب وأدلته",
    sch_rate_g: "تذكرت أصل الجواب", sch_rate_g_hint: "دون الأدلة",
    sch_rate_m: "نسيت نقطة مهمة", sch_rate_m_hint: "سيعود غداً",
    sch_rate_r: "أحتاج إلى مراجعة المسألة", sch_rate_r_hint: "سيعود غداً",
    sch_today: "اليوم", sch_tomorrow: "غداً", sch_inDays: "بعد {days}",
    sch_drillTitle: "محاكي الاعتراضات", sch_progressTitle: "أين ضعفت حجتي؟",
    sch_drillLead: "يظهر لك اعتراض طرحه محاور حقيقي على الشيخ. خذ دقيقة لتفكر في جوابك، ثم قارنه بنقاط جواب الشيخ وأدلته، وقيّم نفسك بصدق. ما تتعثر فيه يعود إليك للمراجعة في الأيام التالية.",
    sch_startReviews: "ابدأ مراجعات اليوم ({n})", sch_startReviewsPlain: "ابدأ مراجعات اليوم",
    sch_pickTrack: "اختر مساراً", sch_orSection: "أو باباً محدداً",
    sch_allSections: "من كل الأبواب", sch_mixed: "اعتراضات متنوعة · {n}", sch_allLabel: "كل الأبواب", sch_reviewsLabel: "مراجعات اليوم",
    sch_practicedSoFar: "تدرّبت حتى الآن على {count}. التقدم محفوظ على هذا الجهاز فقط.",
    sch_localOnly: "التقدم يُحفظ على هذا الجهاز فقط، ولا يُرسل إلى أي مكان.",
    sch_noReviewsLeft: "لا مراجعات متبقية اليوم", sch_allSeen: "أنهيت كل اعتراضات هذا الاختيار في هذه الجلسة",
    sch_otherTrack: "اختر مساراً آخر", sch_notFound: "لم نجد هذا الاعتراض", sch_notObjection: "هذا سؤال طرحه الشيخ على محاوره، فلا يدخل في التدريب على الاعتراضات", sch_openEntry: "افتح المدخل", sch_backToDrill: "ارجع إلى المحاكي",
    sch_review: "مراجعة", sch_oneMinute: "دقيقة للتفكير", sch_timeUp: "انتهت الدقيقة",
    sch_notesPh: "اكتب رؤوس جوابك هنا إن أردت. ما تكتبه لا يُحفظ ولا يُرسل.",
    sch_reveal: "اكشف جواب الشيخ", sch_points: "نقاط جواب الشيخ", sch_evidence: "الأدلة التي ذكرها", sch_source: "المصدر",
    sch_fullPage: "صفحة الاعتراض كاملة", sch_sourceNote: "الخلاصة مستخرجة من تفريغ المقطع، والمرجع كلام الشيخ نفسه.",
    sch_howWasIt: "كيف كان جوابك؟", sch_rated: "سجّلنا تقييمك. سيعود إليك هذا الاعتراض {when}.",
    sch_followUp: "اعتراض متابعة من حوار آخر", sch_nextReview: "المراجعة التالية", sch_anotherFrom: "اعتراض آخر من {scope}",
    sch_st_none: "لم أبدأ بعد", sch_st_review: "أحتاج إلى مراجعة الأجوبة", sch_st_points: "أنسى نقاطاً مهمة",
    sch_st_mastered: "أتقنت الأصول", sch_st_noEvidence: "أتذكر الجواب وأنسى الأدلة", sch_st_start: "بداية جيدة",
    sch_progressLead: "خريطة لمستواك في كل باب، مبنية على تقييمك لنفسك في المحاكي. الاعتراضات التي تعثرت فيها تعود إليك في اليوم التالي.",
    sch_statDue: "للمراجعة اليوم", sch_statDone: "تدرّبت عليها", sch_statKept: "ثبتت في ذاكرتك",
    sch_noDue: "لا مراجعات مستحقة اليوم.", sch_notStarted: "لم تتدرب بعد. ابدأ من المحاكي وستظهر حالتك هنا.",
    sch_bySection: "حالتي في كل باب", sch_colSection: "الباب", sch_colStatus: "حالتي", sch_colDone: "تدرّبت على",
    sch_ofTotal: "{done} من {total}", sch_train: "تدرّب", sch_start: "ابدأ",
    sch_reset: "امسح تقدّمي", sch_resetConfirm: "سيُمسح سجل تدريبك ومراجعاتك ودروسك المنجزة من هذا الجهاز. هل تريد المتابعة؟",
    sch_todayTitle: "ثلاث دقائق من مدرسة الحوار", sch_doneOf: "أنهيت {done} من {total}", sch_perTrack: "{total} في كل مسار",
    sch_noLessons: "لا دروس في هذا المسار بعد", sch_track: "المسار",
    sch_lessonToday: "درس اليوم {n} من {total}", sch_lessonN: "الدرس {n} من {total}", sch_lessonDone: "أنهيته",
    sch_thinkFirst: "قبل أن تكمل: كيف كنت ستجيب لو سُئلت هذا السؤال الآن؟ فكّر قليلاً.",
    sch_showLesson: "أظهر الدرس", sch_point: "النقطة التي يُستفاد منها", sch_proof: "دليل من الجواب", sch_watch: "شاهد الموضع",
    sch_markDone: "أنهيت الدرس", sch_marked: "أنهيت هذا الدرس", sch_fullAnswer: "الجواب كاملاً", sch_drillIt: "تدرّب عليه",
    sch_prev: "الدرس السابق", sch_next: "الدرس التالي", sch_backToday: "درس اليوم",
    sch_todayNote: "يتغير الدرس كل يوم، ويمكنك أن تقرأ أي درس آخر متى شئت وبالترتيب الذي تريده.",
    sch_allLessons: "كل دروس مسار {track}", sch_doneToast: "سجّلنا أنك أنهيت الدرس", sch_loadFail: "تعذّر تحميل الدروس",
    sch_homeLabel: "درس اليوم", sch_homeDue: "{n} للمراجعة",
    sch_tool_today: "ثلاث دقائق من مدرسة الحوار",
    sch_tool_todayDesc: "درس قصير كل يوم: سؤال تفكر فيه، ثم نقطة من جواب الشيخ ودليل، والموضع الذي قالها فيه",
    sch_tool_drill: "محاكي الاعتراضات",
    sch_tool_drillDesc: "اعتراض حقيقي ودقيقة لتفكر في جوابك، ثم تقارنه بجواب الشيخ وتقيّم نفسك. ومنه صفحة «أين ضعفت حجتي؟»",
    sch_listSep: "، ", sch_byNumber: "استُرجع برقم الشاهد ولم يُطابَق لفظه", sch_bibleUnmatched: "لم يُطابَق النص بعد مع الترجمة، فارجع إلى المقطع", sch_svd: "ترجمة فاندايك", sch_verse: "الآية",
  };
  // counted nouns, in the core's format: [one, two, two after a preposition, 3–10, 11–99, 100+]; # is the number
  const FORMS = {
    sch_objection: ["اعتراض واحد", "اعتراضان", "اعتراضين", "# اعتراضات", "# اعتراضاً", "# اعتراض"],
    sch_lesson: ["درس واحد", "درسان", "درسين", "# دروس", "# درساً", "# درس"],
    sch_day: ["يوم واحد", "يومان", "يومين", "# أيام", "# يوماً", "# يوم"],
  };
  SH.strings({ ...STR, forms: FORMS });   // the core merges forms (a language file lacking a noun falls back to Arabic)
  // safety net for an older core whose SH.strings replaced forms instead of merging them
  const ensureForms = () => { const f = SH.T && SH.T("forms"); if (f && typeof f === "object") for (const k in FORMS) f[k] ||= FORMS[k]; };
  const t = (k, v) => { const s = SH.T ? SH.T(k) : STR[k]; return String(s ?? k).replace(/\{(\w+)\}/g, (_, x) => v?.[x] ?? ""); };
  const cnt = (n, w, gen) => { ensureForms(); return SH.count ? SH.count(n, w, gen) : SH.num(n); };

  /* ---------- storage ---------- */
  const KEY = "sh.school.v1";
  let ST = null;
  const st = () => {
    if (ST) return ST;
    try { ST = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { ST = {}; }
    ST.cards ||= {}; ST.done ||= {}; ST.track ||= "";
    // merged entries keep their old ids as aliases: carry progress over to the surviving id
    const AL = SH.DB?.alias || {};
    for (const bag of [ST.cards, ST.done]) for (const id of Object.keys(bag)) if (AL[id] && !bag[AL[id]]) { bag[AL[id]] = bag[id]; delete bag[id]; }
    return ST;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* private mode: progress stays for this visit */ } };
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  /* ---------- data ---------- */
  let SCHOOL = null;
  const loadSchool = () => SCHOOL ? Promise.resolve(SCHOOL)
    : fetch("data/school.json").then(r => r.json()).then(j => (SCHOOL = j));

  const TRACKS = ["religions", "atheism", "aqeedah", "muslims"];
  const RELIGIONS = new Set(["trinity", "bible", "cross", "judaism", "otherrel"]);
  const ATHEISM = new Set(["atheism", "qadar", "science"]);
  const trackOf = it => it.b ? "" : it.s === "m" ? "muslims" : RELIGIONS.has(it.c) ? "religions"
    : ATHEISM.has(it.c) || (it.k || []).some(k => k === "ملحد" || k === "لاديني") ? "atheism" : "aqeedah";
  const trackName = k => t("sch_trk_" + k);

  // drill pool: objections the guest actually raised (by !== "sheikh") that have the sheikh's points; partial answers are left out.
  // Holds references to SH.DB.items (never copies), rebuilt if the item list is replaced.
  /* The single drill-eligibility rule (Astra round 2, item 8), used by every path: random pick, direct link
     #/drill/<id>, due reviews, follow-ups, progress, today's lesson and the home strip. by is read from the data
     (guest | sheikh | absent); an entry the sheikh posed himself is never an objection to answer. */
  const drillable = it => !!it && !it.b && it.by !== "sheikh" && !it.partial && (it.p || []).length >= 2 && (it.q || "").length >= 12;
  const POOL = () => {
    if (POOL.src !== SH.DB.items) { POOL.src = SH.DB.items; POOL.m = SH.DB.items.filter(drillable); }
    return POOL.m;
  };
  const catName = c => SH.CAT[c]?.name || "";

  /* ---------- spaced repetition (Leitner boxes) ---------- */
  const INT = [0, 1, 3, 7, 14, 30];   // days until the next review for box 0..5
  const RATES = ["e", "g", "m", "r"];   // evidence too · gist · missed a point · needs review
  /* One attempt per question per day: the state before today's first rating is kept in c.p, and every rating
     given the same day (a changed mind, repeated presses, a reload) is computed again from that state. */
  function rate(it, k) {
    if (!drillable(it)) return 0;
    const S = st(), day = today(), old = S.cards[it.id];
    const base = old && old.a === day ? old.p : old ? { b: old.b, n: old.n, h: old.h, d: old.d, r: old.r } : { b: 0, n: 0, h: "" };
    const b = k === "e" ? Math.min(5, base.b + 2) : k === "g" ? Math.min(5, base.b + 1) : k === "m" ? Math.max(1, base.b - 1) : 1;
    const wait = k === "e" || k === "g" ? INT[b] : 1;
    S.cards[it.id] = { b, d: day + wait, r: k, n: (base.n || 0) + 1, c: it.c, h: ((base.h || "") + k).slice(-6), a: day, p: base };
    save();
    return wait;
  }
  const inDays = n => n <= 0 ? t("sch_today") : n === 1 ? t("sch_tomorrow") : t("sch_inDays", { days: cnt(n, "sch_day", true) });
  const dueIds = () => { const tt = today(), B = SH.BYID(); return Object.entries(st().cards).filter(([id, c]) => c.d <= tt && drillable(B[id])).sort((a, b) => a[1].d - b[1].d).map(([id]) => id); };

  /* ---------- related objections (same section, shared tags) ---------- */
  function related(it, exclude = new Set(), n = 1) {
    const tags = new Set(it.tags || []);
    const scored = [];
    for (const x of POOL()) {
      if (x.id === it.id || exclude.has(x.id)) continue;
      let s = 0;
      for (const g of x.tags || []) if (tags.has(g)) s += 3;
      if (!s && x.c !== it.c) continue;
      if (x.c === it.c) s += 2;
      if (x.s === it.s) s += 1;
      s += Math.min(x.n || 1, 6) * 0.25;
      scored.push([s, x]);
    }
    return scored.sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  }

  /* ---------- shared rendering ---------- */
  function refHTML(r) {
    const { esc, num } = SH;
    if (r.type === "quran" && r.text) return `<blockquote class="verse"><q>${esc(r.text)} ۝${num(r.ayah)}</q><cite>${esc(r.surahName)} · ${t("sch_verse")} ${num(r.ayah)}</cite></blockquote>`;
    if (r.type === "bible") return `<blockquote class="cite-plain">${r.ok && r.text ? `<q>${esc(r.text)}</q><cite><bdi>${esc(r.ref)}</bdi> · ${t("sch_svd")}${r.m === 0 ? ` · ${t("sch_byNumber")}` : ""}</cite>` : `<cite><bdi>${esc(r.ref)}</bdi> · ${t("sch_bibleUnmatched")}</cite>`}</blockquote>`;
    return `<blockquote class="cite-plain">${r.quote ? `<q>${esc(r.quote)}</q>` : ""}<cite><bdi>${esc(r.ref)}</bdi></cite></blockquote>`;
  }
  // the evidence of the clip the summary comes from (Astra round 1, item 3): never evidence from other dialogues
  const srcRefs = it => SH.sourceRefs ? SH.sourceRefs(it) : (it.refs || []).slice(0, it.pr ?? 0);
  const refsBlock = refs => SH.refsHtml ? SH.refsHtml(refs) : refs.map(refHTML).join("");
  const goodRef = r => (r.type === "quran" && r.text) || (r.type === "bible" && r.ok && r.text && r.m !== 0) || ((r.type === "hadith" || r.type === "sunnah") && r.quote);
  const timesOf = it => SH.placesOf ? SH.placesOf(it) : SH.T("askedTimes", it.n);
  function sourceHTML(it) {
    if (!it.clips?.length) return "";
    return `<div class="sc-src"><div id="player-slot"></div>${SH.clipRow(it.clips[0], 0)}</div>`;
  }
  function bindSource(it, root) {
    root.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); SH.play(it.clips[+b.dataset.play]); });
  }

  const CSS = `
  .sc-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}
  .sc-head h1{font-size:24px;font-weight:600;margin:0}
  .sc-head .meta a{color:var(--accent-ink)}
  .sc-lead{color:var(--text-2);margin:0 0 24px;max-width:62ch}
  .sc-tracks{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-bottom:24px}
  .sc-track{display:block;text-align:start;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-card);padding:12px 16px;cursor:pointer;transition:border-color .15s var(--ease)}
  .sc-track:hover{border-color:var(--line-strong)}
  .sc-track b{display:block;font-weight:500;font-size:16px}
  .sc-track span{display:block;color:var(--muted);font-size:13px;line-height:1.5;margin-top:2px}
  .sc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .sc-row .chip{display:inline-flex;align-items:center}
  .sc-sec{margin:28px 0 12px;font-size:15px;font-weight:500;color:var(--muted)}
  .sc-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-panel);padding:24px 28px;max-width:760px}
  .sc-card .kicker{font-size:13px;color:var(--muted);display:flex;gap:12px;flex-wrap:wrap}
  .sc-q{font-size:22px;line-height:1.55;font-weight:600;margin:8px 0 20px}
  .sc-timer{display:flex;align-items:center;gap:12px;margin-bottom:12px;color:var(--text-2);font-size:15px}
  .sc-clock{font-weight:600;color:var(--text);min-width:3.2em}
  .sc-bar{flex:1;height:4px;border-radius:2px;background:var(--surface-2);overflow:hidden}
  .sc-bar i{display:block;height:100%;width:100%;background:var(--accent);transform-origin:right;transition:transform 1s linear}
  [dir="ltr"] .sc-bar i{transform-origin:left}
  .sc-notes{width:100%;min-height:96px;resize:vertical;border:1px solid var(--line-strong);border-radius:var(--r-ctrl);background:var(--bg);padding:8px 12px;font:inherit;line-height:1.7;color:var(--text)}
  .sc-notes::placeholder{color:var(--muted)}
  .sc-card h2{font-size:15px;font-weight:500;color:var(--muted);margin:24px 0 8px}
  .sc-src{margin-top:8px}
  .sc-rate{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .sc-rate button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:start;padding:12px 16px;border-radius:var(--r-ctrl);border:1px solid var(--line-strong);background:var(--surface);cursor:pointer;line-height:1.45}
  .sc-rate button:hover{background:var(--surface-2)}
  .sc-rate button small{color:var(--muted);font-size:12px}
  .sc-rate button[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
  .sc-done{margin-top:12px;color:var(--text-2);font-size:14px}
  .sc-next{margin-top:20px;border-top:1px solid var(--line);padding-top:16px}
  .sc-next .card{margin-top:8px}
  .sc-table{width:100%;border-collapse:collapse;font-size:15px;max-width:860px}
  .sc-table th{font-weight:500;color:var(--muted);font-size:13px;text-align:start;padding:8px;border-bottom:1px solid var(--line-strong)}
  .sc-table td{padding:12px 8px;border-bottom:1px solid var(--line);vertical-align:middle}
  .sc-table td.n{color:var(--text-2);white-space:nowrap}
  .sc-table a{color:var(--accent-ink)}
  .sc-st{display:inline-block;padding:2px 8px;border-radius:6px;font-size:13px;background:var(--surface-2);color:var(--text-2)}
  .sc-st.ok{background:var(--accent-soft);color:var(--accent-ink)}
  .sc-st.weak{box-shadow:inset 0 0 0 1px var(--line-strong);background:transparent;color:var(--text)}
  .sc-stats{display:flex;gap:28px;flex-wrap:wrap;margin:0 0 20px}
  .sc-stats div b{display:block;font-size:22px;font-weight:600}
  .sc-stats div span{color:var(--muted);font-size:13px}
  .sc-point{font-family:var(--read);font-size:20px;line-height:1.9;margin:0}
  .sc-lessons{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 16px;margin-top:8px;padding:0;list-style:none}
  .sc-lessons a{display:flex;gap:8px;padding:4px 0;font-size:14px;color:var(--text-2);line-height:1.5}
  .sc-lessons a:hover{color:var(--text)}
  .sc-lessons .no{color:var(--muted);min-width:2.2em;flex:none}
  .sc-lessons .ok .no{color:var(--accent-ink)}
  .sc-lessons [aria-current="true"]{color:var(--text);font-weight:500}
  details.sc-all{margin-top:28px;max-width:860px}
  details.sc-all summary{cursor:pointer;color:var(--text-2);font-size:15px}
  .sc-home{display:flex;align-items:center;gap:12px;margin:12px 0 0;padding:8px 16px;border:1px solid var(--line);border-radius:var(--r-card);background:var(--surface);font-size:14px;color:var(--text-2)}
  .sc-home:hover{border-color:var(--line-strong)}
  .sc-home b{font-weight:500;color:var(--accent-ink);white-space:nowrap}
  .sc-home .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text)}
  .sc-home .d{white-space:nowrap;color:var(--muted);font-size:13px}
  @media (max-width:640px){
    .sc-card{padding:20px 16px}
    .sc-q{font-size:19px}
    .sc-rate{grid-template-columns:1fr}
    .sc-table .hide-m{display:none}
    .sc-home .d{display:none}
  }`;
  const injectCSS = () => { if (!document.getElementById("sc-css")) { const s = document.createElement("style"); s.id = "sc-css"; s.textContent = CSS; document.head.append(s); } };

  /* ---------- #/drill ---------- */
  const session = { seen: new Set() };
  let timer = 0;
  const stopTimer = () => { clearInterval(timer); timer = 0; };

  function scopeOf(params) {
    if (params.get("due")) return { due: true, label: t("sch_reviewsLabel"), q: "due=1" };
    const c = params.get("c"); if (c && SH.CAT[c]) return { c, label: catName(c), q: "c=" + c };
    const k = params.get("t"); if (k && TRACKS.includes(k)) return { t: k, label: trackName(k), q: "t=" + k };
    return { label: t("sch_allLabel"), q: "" };
  }
  const inScope = (it, sc) => sc.c ? it.c === sc.c : sc.t ? trackOf(it) === sc.t : true;

  function nextFor(sc) {
    const S = st(), tt = today(), B = SH.BYID();
    const due = dueIds().map(id => B[id]).filter(it => it && !session.seen.has(it.id) && (sc.due || inScope(it, sc)));
    if (due.length) return due[0];
    if (sc.due) return null;
    const fresh = POOL().filter(it => inScope(it, sc) && !S.cards[it.id] && !session.seen.has(it.id))
      .sort((a, b) => (b.n - a.n) || (b.clips.length - a.clips.length)).slice(0, 40);
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    const rest = POOL().filter(it => inScope(it, sc) && !session.seen.has(it.id))
      .sort((a, b) => ((S.cards[a.id]?.d ?? tt) - (S.cards[b.id]?.d ?? tt)));
    return rest[0] || null;
  }

  function renderDrillHome() {
    const { esc, num } = SH, S = st(), due = dueIds().length;
    const counts = {}, catsN = {};
    POOL().forEach(it => { const k = trackOf(it); counts[k] = (counts[k] || 0) + 1; catsN[it.c] = (catsN[it.c] || 0) + 1; });
    const B = SH.BYID(), practiced = Object.keys(S.cards).filter(id => drillable(B[id])).length;
    SH.view.innerHTML = `
    <div class="enter">
      <div class="sc-head"><h1>${t("sch_drillTitle")}</h1><span class="meta"><a href="#/progress">${t("sch_progressTitle")}</a></span></div>
      <p class="sc-lead">${t("sch_drillLead")}</p>
      ${due ? `<p class="sc-row"><a class="btn primary" href="#/drill/due">${t("sch_startReviews", { n: num(due) })}</a></p>` : ""}
      <h2 class="sc-sec">${t("sch_pickTrack")}</h2>
      <div class="sc-tracks">${TRACKS.map(k => `<a class="sc-track" href="#/drill/go?t=${k}"><b>${trackName(k)}</b><span>${t("sch_trkd_" + k)} · ${cnt(counts[k] || 0, "sch_objection")}</span></a>`).join("")}
        <a class="sc-track" href="#/drill/go"><b>${t("sch_allSections")}</b><span>${t("sch_mixed", { n: num(POOL().length) })}</span></a></div>
      <h2 class="sc-sec">${t("sch_orSection")}</h2>
      <div class="sc-row">${SH.DB.cats.filter(c => catsN[c.key]).map(c => `<a class="chip" href="#/drill/go?c=${c.key}">${esc(c.name)}<span class="n">${num(catsN[c.key])}</span></a>`).join("")}</div>
      <p class="note">${practiced ? t("sch_practicedSoFar", { count: cnt(practiced, "sch_objection", true) }) : t("sch_localOnly")}</p>
    </div>`;
  }

  function renderDrill(parts, params) {
    injectCSS(); stopTimer();
    if (!parts[0]) return renderDrillHome();
    const sc = parts[0] === "due" ? scopeOf(new URLSearchParams("due=1")) : scopeOf(params);
    if (parts[0] === "go" || parts[0] === "due") {
      const it = nextFor(sc);
      if (!it) {
        SH.view.innerHTML = `<div class="enter sc-card"><p class="sc-q" style="font-size:19px">${t(sc.due ? "sch_noReviewsLeft" : "sch_allSeen")}</p>
          <div class="sc-row"><a class="btn" href="#/drill">${t("sch_otherTrack")}</a><a class="btn" href="#/progress">${t("sch_progressTitle")}</a></div></div>`;
        return;
      }
      history.replaceState(null, "", `#/drill/${it.id}${sc.q ? "?" + sc.q : ""}`);
      return drillItem(it, sc);
    }
    const it = SH.BYID()[parts[0]];
    if (!drillable(it)) {
      SH.view.innerHTML = it && (it.b || it.by === "sheikh")
        ? `<div class="empty">${t("sch_notObjection")} · <a class="tag" href="#/s/${it.id}">${t("sch_openEntry")}</a> · <a class="tag" href="#/drill">${t("sch_backToDrill")}</a></div>`
        : `<div class="empty">${t("sch_notFound")} · <a class="tag" href="#/drill">${t("sch_backToDrill")}</a></div>`;
      return;
    }
    drillItem(it, sc);
  }

  function drillItem(it, sc) {
    const { esc } = SH, S = st(), card = S.cards[it.id];
    session.seen.add(it.id);
    const refs = srcRefs(it);
    SH.view.innerHTML = `
    <a class="back" href="#/drill">${SH.icon("back", "ic-dir")}${t("sch_drillTitle")} · ${esc(sc.label)}</a>
    <article class="sc-card enter" id="sc-drill">
      <div class="kicker"><span>${esc(catName(it.c))}</span>${(it.k || []).length ? `<span class="sep">${esc(it.k.join(t("sch_listSep")))}</span>` : ""}${card ? `<span class="sep">${t("sch_review")}</span>` : ""}</div>
      <p class="sc-q" dir="auto">${esc(it.q)}</p>
      <div id="sc-think">
        <div class="sc-timer"><span>${t("sch_oneMinute")}</span><span class="sc-clock" id="sc-clock">${SH.fmtTime(60)}</span><span class="sc-bar"><i id="sc-bar"></i></span></div>
        <textarea class="sc-notes" id="sc-notes" placeholder="${esc(t("sch_notesPh"))}"></textarea>
        <div class="actions" style="margin-top:12px"><button class="btn primary" type="button" id="sc-reveal">${t("sch_reveal")}</button></div>
      </div>
      <div id="sc-answer" hidden>
        <h2>${t("sch_points")}</h2>
        <ol class="points">${(it.p || []).map(p => `<li dir="auto">${esc(p)}</li>`).join("")}</ol>
        ${refs.length ? `<h2>${t("sch_evidence")}</h2>${refsBlock(refs)}` : ""}
        <h2>${t("sch_source")}</h2>
        ${sourceHTML(it)}
        <p class="note" style="margin-top:4px"><a class="tag" href="#/s/${it.id}">${t("sch_fullPage")}</a> · ${t("sch_sourceNote")}</p>
        <h2>${t("sch_howWasIt")}</h2>
        <div class="sc-rate" id="sc-rate">${RATES.map(k => `<button type="button" data-r="${k}">${t("sch_rate_" + k)}<small>${t("sch_rate_" + k + "_hint")}</small></button>`).join("")}</div>
        <p class="sc-done" id="sc-done" hidden></p>
        <div class="sc-next" id="sc-next" hidden></div>
      </div>
    </article>`;
    const root = document.getElementById("sc-drill");
    let left = 60;
    const clock = document.getElementById("sc-clock"), bar = document.getElementById("sc-bar");
    timer = setInterval(() => {
      if (!clock.isConnected) return stopTimer();
      left = Math.max(0, left - 1);
      clock.textContent = SH.fmtTime(left);
      bar.style.transform = `scaleX(${left / 60})`;
      if (!left) { stopTimer(); clock.parentElement.firstElementChild.textContent = t("sch_timeUp"); }
    }, 1000);
    document.getElementById("sc-reveal").onclick = () => {
      stopTimer();
      const notes = document.getElementById("sc-notes");
      document.querySelector("#sc-think .sc-timer").hidden = true;
      document.getElementById("sc-reveal").parentElement.hidden = true;
      if (!notes.value.trim()) notes.hidden = true; else notes.readOnly = true;
      const ans = document.getElementById("sc-answer"); ans.hidden = false;
      ans.querySelector("h2").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    bindSource(it, root);
    root.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      root.querySelectorAll("[data-r]").forEach(x => x.setAttribute("aria-pressed", x === b));
      const wait = rate(it, b.dataset.r);
      const done = document.getElementById("sc-done"); done.hidden = false;
      done.textContent = t("sch_rated", { when: inDays(wait) });
      const fu = related(it, session.seen, 1)[0];
      const nx = document.getElementById("sc-next"); nx.hidden = false;
      nx.innerHTML = `${fu ? `<h2 style="margin-top:0">${t("sch_followUp")}</h2>
        <a class="card" href="#/drill/${fu.id}${sc.q ? "?" + sc.q : ""}"><h3 dir="auto">${esc(fu.q)}</h3><div class="row"><span class="tag">${esc(catName(fu.c))}</span><span class="sep">${timesOf(fu)}</span></div></a>` : ""}
        <div class="actions"><a class="btn${fu ? "" : " primary"}" href="#/drill/${sc.due ? "due" : "go" + (sc.q ? "?" + sc.q : "")}">${sc.due ? t("sch_nextReview") : t("sch_anotherFrom", { scope: esc(sc.label) })}</a>
        <a class="btn" href="#/progress">${t("sch_progressTitle")}</a></div>`;
    });
  }

  /* ---------- #/progress ---------- */
  function catStatus(cards) {
    if (!cards.length) return ["sch_st_none", ""];
    const n = k => cards.filter(c => c.r === k).length, all = cards.length;
    if ((n("m") + n("r")) / all >= 0.5) return [n("r") >= n("m") ? "sch_st_review" : "sch_st_points", "weak"];
    if (n("e") / all >= 0.6 && all >= 3) return ["sch_st_mastered", "ok"];
    if (n("g") >= n("e")) return ["sch_st_noEvidence", ""];
    return [all < 3 ? "sch_st_start" : "sch_st_mastered", "ok"];
  }

  function renderProgress() {
    injectCSS(); stopTimer();
    const { esc, num } = SH, S = st(), B = SH.BYID();
    const ids = Object.keys(S.cards).filter(id => drillable(B[id]));
    const due = dueIds();
    const mastered = ids.filter(id => S.cards[id].b >= 4).length;
    const byCat = {}, poolN = {};
    POOL().forEach(it => poolN[it.c] = (poolN[it.c] || 0) + 1);
    ids.forEach(id => { const c = S.cards[id], k = B[id].c; (byCat[k] ||= []).push(c); });
    const rows = SH.DB.cats.filter(c => poolN[c.key]).map(c => {
      const cards = byCat[c.key] || [], [label, cls] = catStatus(cards);
      const weak = cards.filter(x => x.r === "m" || x.r === "r").length / (cards.length || 1);
      return { c, cards, label, cls, w: cards.length ? 1 + weak : 0 };
    }).sort((a, b) => b.w - a.w || b.cards.length - a.cards.length);
    SH.view.innerHTML = `
    <div class="enter">
      <div class="sc-head"><h1>${t("sch_progressTitle")}</h1><span class="meta"><a href="#/drill">${t("sch_drillTitle")}</a></span></div>
      <p class="sc-lead">${t("sch_progressLead")}</p>
      <div class="sc-stats">
        <div><b>${num(due.length)}</b><span>${t("sch_statDue")}</span></div>
        <div><b>${num(ids.length)}</b><span>${t("sch_statDone")}</span></div>
        <div><b>${num(mastered)}</b><span>${t("sch_statKept")}</span></div>
      </div>
      ${due.length ? `<p class="sc-row"><a class="btn primary" href="#/drill/due">${t("sch_startReviewsPlain")}</a></p>
        <div class="list" style="max-width:760px;margin-top:12px">${due.slice(0, 6).map(id => `<a class="card" href="#/drill/${id}?due=1"><h3 dir="auto">${esc(B[id].q)}</h3><div class="row"><span class="tag">${esc(catName(B[id].c))}</span></div></a>`).join("")}</div>`
        : `<p class="note" style="margin-top:0">${t(ids.length ? "sch_noDue" : "sch_notStarted")}</p>`}
      <h2 class="sc-sec">${t("sch_bySection")}</h2>
      <table class="sc-table">
        <thead><tr><th>${t("sch_colSection")}</th><th>${t("sch_colStatus")}</th><th class="hide-m">${t("sch_colDone")}</th><th></th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.c.name)}</td><td><span class="sc-st ${r.cls}">${t(r.label)}</span></td>
          <td class="n hide-m">${t("sch_ofTotal", { done: num(r.cards.length), total: num(poolN[r.c.key]) })}</td>
          <td><a href="#/drill/go?c=${r.c.key}">${t(r.cards.length ? "sch_train" : "sch_start")}</a></td></tr>`).join("")}</tbody>
      </table>
      ${ids.length ? `<p class="note">${t("sch_localOnly")} <button class="btn" type="button" id="sc-reset" style="height:32px;margin-inline-start:8px;font-size:13px">${t("sch_reset")}</button></p>` : ""}
    </div>`;
    document.getElementById("sc-reset")?.addEventListener("click", () => {
      if (!confirm(t("sch_resetConfirm"))) return;
      const track = st().track; ST = { cards: {}, done: {}, track }; save(); renderProgress();
    });
  }

  /* ---------- #/today ---------- */
  const lessonOfDay = n => ((today() % n) + n) % n;
  const trackFor = mode => {
    const k = st().track;
    if (mode === "muslim") return "muslims";
    return k && k !== "muslims" ? k : "religions";
  };

  async function renderToday(parts, params) {
    injectCSS(); stopTimer();
    const S = st(), sch = await loadSchool();
    const { esc, num } = SH;
    if (TRACKS.includes(params.get("t"))) { S.track = params.get("t"); save(); }
    const key = S.track || "religions";
    const tr = sch.tracks.find(x => x.key === key) || sch.tracks[0];
    const B = SH.BYID();
    const lessons = tr.lessons.filter(l => drillable(B[l[0]]));
    if (!lessons.length) { SH.view.innerHTML = `<div class="empty">${t("sch_noLessons")}</div>`; return; }
    const todayN = lessonOfDay(lessons.length);
    const n = parts[0] && /^\d+$/.test(parts[0]) ? Math.min(lessons.length - 1, Math.max(0, +parts[0] - 1)) : todayN;
    const [id, pi, ri] = lessons[n], it = B[id];
    // lesson evidence comes only from the source's own evidence; none there means no evidence shown
    const src = srcRefs(it), picked = it.refs?.[ri];
    const point = it.p?.[pi] ?? it.p?.[0] ?? "", ref = src.includes(picked) ? picked : src.find(goodRef);
    const doneN = lessons.filter(l => S.done[l[0]]).length;
    const isToday = n === todayN;
    const total = cnt(lessons.length, "sch_lesson");
    SH.view.innerHTML = `
    <div class="enter">
      <div class="sc-head"><h1>${t("sch_todayTitle")}</h1><span class="meta">${doneN ? t("sch_doneOf", { done: num(doneN), total }) : t("sch_perTrack", { total })}</span></div>
      <div class="sc-row" role="group" aria-label="${esc(t("sch_track"))}" style="margin-bottom:20px">${sch.tracks.map(x => `<a class="chip" aria-pressed="${x.key === tr.key}" href="#/today?t=${x.key}">${trackName(x.key)}</a>`).join("")}</div>
      <article class="sc-card" id="sc-lesson">
        <div class="kicker"><span>${t(isToday ? "sch_lessonToday" : "sch_lessonN", { n: num(n + 1), total: num(lessons.length) })}</span><span class="sep">${esc(catName(it.c))}</span>${S.done[id] ? `<span class="sep">${t("sch_lessonDone")}</span>` : ""}</div>
        <p class="sc-q" dir="auto">${esc(it.q)}</p>
        <div id="sc-think"><p class="sc-lead" style="margin-bottom:16px">${t("sch_thinkFirst")}</p>
          <button class="btn primary" type="button" id="sc-show">${t("sch_showLesson")}</button></div>
        <div id="sc-body" hidden>
          <h2>${t("sch_point")}</h2>
          <p class="sc-point" dir="auto">${esc(point)}</p>
          ${ref ? `<h2>${t("sch_proof")}</h2>${refsBlock([ref])}` : ""}
          <h2>${t("sch_watch")}</h2>
          ${sourceHTML(it)}
          <div class="actions">
            <button class="btn${S.done[id] ? "" : " primary"}" type="button" id="sc-mark" aria-pressed="${!!S.done[id]}">${t(S.done[id] ? "sch_marked" : "sch_markDone")}</button>
            <a class="btn" href="#/s/${it.id}">${t("sch_fullAnswer")}</a>
            ${drillable(it) ? `<a class="btn" href="#/drill/${it.id}">${t("sch_drillIt")}</a>` : ""}
          </div>
        </div>
      </article>
      <div class="actions" style="max-width:760px">
        ${n > 0 ? `<a class="btn" href="#/today/${n}">${t("sch_prev")}</a>` : ""}
        ${n < lessons.length - 1 ? `<a class="btn" href="#/today/${n + 2}">${t("sch_next")}</a>` : ""}
        ${!isToday ? `<a class="btn" href="#/today">${t("sch_backToday")}</a>` : ""}
      </div>
      <p class="note">${t("sch_todayNote")}</p>
      <details class="sc-all"><summary>${t("sch_allLessons", { track: trackName(tr.key) })}</summary>
        <ol class="sc-lessons">${lessons.map((l, i) => { const x = B[l[0]];
          return `<li class="${S.done[l[0]] ? "ok" : ""}"><a href="#/today/${i + 1}" ${i === n ? 'aria-current="true"' : ""}><span class="no">${S.done[l[0]] ? "✓" : num(i + 1)}</span><span dir="auto">${esc(x.q)}</span></a></li>`; }).join("")}</ol></details>
    </div>`;
    const root = document.getElementById("sc-lesson");
    const show = () => { document.getElementById("sc-think").hidden = true; document.getElementById("sc-body").hidden = false; };
    document.getElementById("sc-show").onclick = show;
    if (S.done[id]) show();
    bindSource(it, root);
    document.getElementById("sc-mark").onclick = e => {
      const b = e.currentTarget;
      if (S.done[id]) delete S.done[id]; else S.done[id] = today();
      save();
      b.setAttribute("aria-pressed", !!S.done[id]); b.classList.toggle("primary", !S.done[id]);
      b.textContent = t(S.done[id] ? "sch_marked" : "sch_markDone");
      if (S.done[id]) SH.toast(t("sch_doneToast"));
    };
  }

  /* ---------- home strip (quiet, one line) ---------- */
  SH.hooks.home.push(state => {
    if (state.mode === "sheikh" || state.q) return;
    const anchor = SH.view.querySelector(".chips") || SH.view.querySelector(".searchbar");
    if (!anchor) return;
    injectCSS();
    loadSchool().then(sch => {
      if (!anchor.isConnected || SH.view.querySelector(".sc-home")) return;
      const key = trackFor(state.mode), tr = sch.tracks.find(x => x.key === key);
      const B = SH.BYID(), lessons = (tr?.lessons || []).filter(l => drillable(B[l[0]]));
      if (!lessons.length) return;
      const it = B[lessons[lessonOfDay(lessons.length)][0]], due = dueIds().length;
      anchor.insertAdjacentHTML("afterend", `<a class="sc-home" href="#/today?t=${key}"><b>${t("sch_homeLabel")}</b><span class="t" dir="auto">${SH.esc(it.q)}</span>${due ? `<span class="d">${t("sch_homeDue", { n: SH.num(due) })}</span>` : ""}</a>`);
    }).catch(() => { /* school.json missing: no strip */ });
  });

  /* ---------- registration (titles are getters so a translation loaded at boot applies) ---------- */
  SH.routes.drill = { tab: "tools", render: renderDrill };
  SH.routes.progress = { tab: "tools", render: renderProgress };
  SH.routes.today = { tab: "tools", render: (p, q) => renderToday(p, q).catch(e => { console.error(e); SH.view.innerHTML = `<div class="empty">${t("sch_loadFail")}</div>`; }) };
  SH.tools.push(
    { href: "#/today", get title() { return t("sch_tool_today"); }, get desc() { return t("sch_tool_todayDesc"); } },
    { href: "#/drill", get title() { return t("sch_tool_drill"); }, get desc() { return t("sch_tool_drillDesc"); } },
  );
  SH.school = { drillable, dueIds, nextFor, rate, loadSchool, related, refHTML, refsBlock, srcRefs, goodRef, trackOf, trackName, POOL, t, cnt, ensureForms, timesOf };
})();
