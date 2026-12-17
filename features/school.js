/* feature: school — «مدرسة الحوار». Owned by session C4. Registers on window.SH.
   #/drill      محاكي الاعتراضات: اعتراض حقيقي ← دقيقة تفكير ← نقاط جواب الشيخ وأدلته ← تقييم ذاتي ← اعتراض متابعة
   #/progress   أين ضعفت حجتي؟ حالة كل باب ومراجعات اليوم (تكرار متباعد بنظام الصناديق)
   #/today      ثلاث دقائق من مدرسة الحوار: درس يحدده التاريخ المحلي من app/data/school.json
   Progress lives in localStorage only ("sh.school.v1"); nothing leaves the device. */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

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

  const RELIGIONS = new Set(["trinity", "bible", "cross", "judaism", "otherrel"]);
  const ATHEISM = new Set(["atheism", "qadar", "science"]);
  const trackOf = it => it.b ? "" : it.s === "m" ? "muslims" : RELIGIONS.has(it.c) ? "religions"
    : ATHEISM.has(it.c) || (it.k || []).some(k => k === "ملحد" || k === "لاديني") ? "atheism" : "aqeedah";
  const TRACK_NAMES = { religions: "مقارنة الأديان", atheism: "الإلحاد والشك", aqeedah: "العقيدة والنبوة", muslims: "أسئلة المسلمين" };
  const TRACK_DESC = {
    religions: "الثالوث والكتاب المقدس والصلب واليهودية",
    atheism: "وجود الخالق والشر والقدر وأسئلة الملحدين",
    aqeedah: "اعتراضات غير المسلمين على القرآن والنبي والتشريع",
    muslims: "ما يسأل عنه المسلمون في العقيدة والفقه والقرآن",
  };

  // drill pool: real objections that have the sheikh's points; partial answers are left out
  const POOL = () => (POOL.m ||= SH.DB.items.filter(it => !it.b && !it.partial && (it.p || []).length >= 2 && (it.q || "").length >= 12));
  const catName = c => SH.CAT[c]?.name || "";

  /* ---------- spaced repetition (Leitner boxes) ---------- */
  const INT = [0, 1, 3, 7, 14, 30];   // days until the next review for box 0..5
  const RATES = [
    { k: "e", label: "استحضرت الدليل أيضاً", hint: "الجواب وأدلته" },
    { k: "g", label: "تذكرت أصل الجواب", hint: "دون الأدلة" },
    { k: "m", label: "نسيت نقطة مهمة", hint: "سيعود غداً" },
    { k: "r", label: "أحتاج إلى مراجعة المسألة", hint: "سيعود غداً" },
  ];
  function rate(it, k) {
    const S = st(), c = S.cards[it.id] || { b: 0, n: 0, h: "" };
    c.b = k === "e" ? Math.min(5, c.b + 2) : k === "g" ? Math.min(5, c.b + 1) : k === "m" ? Math.max(1, c.b - 1) : 1;
    const wait = k === "e" || k === "g" ? INT[c.b] : 1;
    c.d = today() + wait; c.r = k; c.n = (c.n || 0) + 1; c.c = it.c; c.h = ((c.h || "") + k).slice(-6);
    S.cards[it.id] = c; save();
    return wait;
  }
  const inDays = n => n <= 0 ? "اليوم" : n === 1 ? "غداً" : n === 2 ? "بعد يومين" : n <= 10 ? `بعد ${SH.num(n)} أيام` : `بعد ${SH.num(n)} يوماً`;
  const dueIds = () => { const t = today(), B = SH.BYID(); return Object.entries(st().cards).filter(([id, c]) => c.d <= t && B[id]).sort((a, b) => a[1].d - b[1].d).map(([id]) => id); };

  /* ---------- related objections (same section, shared tags) ---------- */
  function related(it, exclude = new Set(), n = 1) {
    const tags = new Set(it.tags || []);
    const scored = [];
    for (const x of POOL()) {
      if (x.id === it.id || exclude.has(x.id)) continue;
      let s = 0;
      for (const t of x.tags || []) if (tags.has(t)) s += 3;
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
    if (r.type === "quran" && r.text) return `<blockquote class="verse"><q>${esc(r.text)} ۝${num(r.ayah)}</q><cite>${esc(r.surahName)} · الآية ${num(r.ayah)}</cite></blockquote>`;
    if (r.type === "bible") return `<blockquote class="cite-plain">${r.ok && r.text ? `<q>${esc(r.text)}</q><cite>${esc(r.ref)} · ترجمة فاندايك</cite>` : `<cite>${esc(r.ref)} · لم يُطابَق النص بعد مع الترجمة، فارجع إلى المقطع</cite>`}</blockquote>`;
    return `<blockquote class="cite-plain">${r.quote ? `<q>${esc(r.quote)}</q>` : ""}<cite>${esc(r.ref)}</cite></blockquote>`;
  }
  const goodRef = r => (r.type === "quran" && r.text) || (r.type === "bible" && r.ok && r.text) || ((r.type === "hadith" || r.type === "sunnah") && r.quote);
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
  .sc-track[aria-pressed="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
  .sc-track b{display:block;font-weight:500;font-size:16px}
  .sc-track span{display:block;color:var(--muted);font-size:13px;line-height:1.5;margin-top:2px}
  .sc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .sc-sec{margin:28px 0 12px;font-size:15px;font-weight:500;color:var(--muted)}
  .sc-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-panel);padding:24px 28px;max-width:760px}
  .sc-card .kicker{font-size:13px;color:var(--muted);display:flex;gap:12px;flex-wrap:wrap}
  .sc-q{font-size:22px;line-height:1.55;font-weight:600;margin:8px 0 20px}
  .sc-timer{display:flex;align-items:center;gap:12px;margin-bottom:12px;color:var(--text-2);font-size:15px}
  .sc-clock{font-weight:600;color:var(--text);min-width:3.2em}
  .sc-bar{flex:1;height:4px;border-radius:2px;background:var(--surface-2);overflow:hidden}
  .sc-bar i{display:block;height:100%;width:100%;background:var(--accent);transform-origin:right;transition:transform 1s linear}
  [dir="ltr"] .sc-bar i{transform-origin:left}
  .sc-notes{width:100%;min-height:96px;resize:vertical;border:1px solid var(--line-strong);border-radius:var(--r-ctrl);background:var(--bg);padding:10px 12px;font:inherit;line-height:1.7;color:var(--text)}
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
  .sc-st{display:inline-block;padding:2px 8px;border-radius:6px;font-size:13px;background:var(--surface-2);color:var(--text-2);white-space:nowrap}
  .sc-st.ok{background:var(--accent-soft);color:var(--accent-ink)}
  .sc-st.weak{box-shadow:inset 0 0 0 1px var(--line-strong);background:transparent;color:var(--text)}
  .sc-stats{display:flex;gap:28px;flex-wrap:wrap;margin:0 0 20px}
  .sc-stats div b{display:block;font-size:22px;font-weight:600}
  .sc-stats div span{color:var(--muted);font-size:13px}
  .sc-point{font-family:var(--read);font-size:20px;line-height:1.9;margin:0}
  .sc-lessons{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 16px;margin-top:8px;padding:0;list-style:none}
  .sc-lessons a{display:flex;gap:8px;padding:4px 0;font-size:14px;color:var(--text-2);line-height:1.5}
  .sc-lessons a:hover{color:var(--text)}
  .sc-lessons .no{color:var(--muted);min-width:2.2em}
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
    if (params.get("due")) return { due: true, label: "مراجعات اليوم", q: "due=1" };
    const c = params.get("c"); if (c && SH.CAT[c]) return { c, label: catName(c), q: "c=" + c };
    const t = params.get("t"); if (t && TRACK_NAMES[t]) return { t, label: TRACK_NAMES[t], q: "t=" + t };
    return { label: "كل الأبواب", q: "" };
  }
  const inScope = (it, sc) => sc.c ? it.c === sc.c : sc.t ? trackOf(it) === sc.t : true;

  function nextFor(sc) {
    const S = st(), t = today(), B = SH.BYID();
    const due = dueIds().map(id => B[id]).filter(it => it && !session.seen.has(it.id) && (sc.due || inScope(it, sc)));
    if (due.length) return due[0];
    if (sc.due) return null;
    const fresh = POOL().filter(it => inScope(it, sc) && !S.cards[it.id] && !session.seen.has(it.id))
      .sort((a, b) => (b.n - a.n) || (b.clips.length - a.clips.length)).slice(0, 40);
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    const rest = POOL().filter(it => inScope(it, sc) && !session.seen.has(it.id))
      .sort((a, b) => ((S.cards[a.id]?.d ?? t) - (S.cards[b.id]?.d ?? t)));
    return rest[0] || null;
  }

  function renderDrillHome() {
    const { esc, num } = SH, S = st(), due = dueIds().length;
    const counts = {};
    POOL().forEach(it => { const k = trackOf(it); counts[k] = (counts[k] || 0) + 1; });
    const catsN = {};
    POOL().forEach(it => catsN[it.c] = (catsN[it.c] || 0) + 1);
    SH.view.innerHTML = `
    <div class="enter">
      <div class="sc-head"><h1>محاكي الاعتراضات</h1><span class="meta"><a href="#/progress">أين ضعفت حجتي؟</a></span></div>
      <p class="sc-lead">يظهر لك اعتراض طرحه محاور حقيقي على الشيخ. خذ دقيقة لتفكر في جوابك، ثم قارنه بنقاط جواب الشيخ وأدلته، وقيّم نفسك بصدق. ما تتعثر فيه يعود إليك للمراجعة في الأيام التالية.</p>
      ${due ? `<p class="sc-row"><a class="btn primary" href="#/drill/due">ابدأ مراجعات اليوم (${num(due)})</a></p>` : ""}
      <h2 class="sc-sec">اختر مساراً</h2>
      <div class="sc-tracks">${Object.keys(TRACK_NAMES).map(k => `<a class="sc-track" href="#/drill/go?t=${k}"><b>${TRACK_NAMES[k]}</b><span>${TRACK_DESC[k]} · ${num(counts[k] || 0)} اعتراضاً</span></a>`).join("")}
        <a class="sc-track" href="#/drill/go"><b>من كل الأبواب</b><span>اعتراضات متنوعة · ${num(POOL().length)}</span></a></div>
      <h2 class="sc-sec">أو باباً محدداً</h2>
      <div class="sc-row">${SH.DB.cats.filter(c => catsN[c.key]).map(c => `<a class="chip" style="display:inline-flex;align-items:center" href="#/drill/go?c=${c.key}">${esc(c.name)}<span class="n">${num(catsN[c.key])}</span></a>`).join("")}</div>
      ${Object.keys(S.cards).length ? `<p class="note">تدرّبت حتى الآن على ${num(Object.keys(S.cards).length)} اعتراضاً. التقدم محفوظ على هذا الجهاز فقط.</p>` : `<p class="note">التقدم يُحفظ على هذا الجهاز فقط، ولا يُرسل إلى أي مكان.</p>`}
    </div>`;
  }

  function renderDrill(parts, params) {
    injectCSS(); stopTimer();
    if (!parts[0]) return renderDrillHome();
    const sc = parts[0] === "due" ? scopeOf(new URLSearchParams("due=1")) : scopeOf(params);
    if (parts[0] === "go" || parts[0] === "due") {
      const it = nextFor(sc);
      if (!it) {
        SH.view.innerHTML = `<div class="enter sc-card"><p class="sc-q" style="font-size:19px">${sc.due ? "لا مراجعات متبقية اليوم" : "أنهيت كل اعتراضات هذا الاختيار في هذه الجلسة"}</p>
          <div class="sc-row"><a class="btn" href="#/drill">اختر مساراً آخر</a><a class="btn" href="#/progress">أين ضعفت حجتي؟</a></div></div>`;
        return;
      }
      history.replaceState(null, "", `#/drill/${it.id}${sc.q ? "?" + sc.q : ""}`);
      return drillItem(it, sc);
    }
    const it = SH.BYID()[parts[0]];
    if (!it || it.b) { SH.view.innerHTML = `<div class="empty">لم نجد هذا الاعتراض · <a class="tag" href="#/drill">ارجع إلى المحاكي</a></div>`; return; }
    drillItem(it, sc);
  }

  function drillItem(it, sc) {
    const { esc, num } = SH, S = st(), card = S.cards[it.id];
    session.seen.add(it.id);
    const refs = (it.refs || []).filter(goodRef);
    SH.view.innerHTML = `
    <a class="back" href="#/drill">${SH.icon("back", "ic-dir")}محاكي الاعتراضات · ${esc(sc.label)}</a>
    <article class="sc-card enter" id="sc-drill">
      <div class="kicker"><span>${esc(catName(it.c))}</span>${(it.k || []).length ? `<span class="sep">${esc(it.k.join("، "))}</span>` : ""}${card ? `<span class="sep">مراجعة</span>` : ""}</div>
      <p class="sc-q">${esc(it.q)}</p>
      <div id="sc-think">
        <div class="sc-timer"><span>دقيقة للتفكير</span><span class="sc-clock" id="sc-clock">${SH.fmtTime(60)}</span><span class="sc-bar"><i id="sc-bar"></i></span></div>
        <textarea class="sc-notes" id="sc-notes" placeholder="اكتب رؤوس جوابك هنا إن أردت. ما تكتبه لا يُحفظ ولا يُرسل."></textarea>
        <div class="actions" style="margin-top:12px"><button class="btn primary" type="button" id="sc-reveal">اكشف جواب الشيخ</button></div>
      </div>
      <div id="sc-answer" hidden>
        <h2>نقاط جواب الشيخ</h2>
        <ol class="points">${it.p.map(p => `<li>${esc(p)}</li>`).join("")}</ol>
        ${refs.length ? `<h2>الأدلة التي ذكرها</h2>${refs.slice(0, 4).map(refHTML).join("")}` : ""}
        <h2>المصدر</h2>
        ${sourceHTML(it)}
        <p class="note" style="margin-top:4px"><a class="tag" href="#/s/${it.id}">صفحة الاعتراض كاملة</a> · الخلاصة مستخرجة من تفريغ المقطع، والمرجع كلام الشيخ نفسه.</p>
        <h2>كيف كان جوابك؟</h2>
        <div class="sc-rate" id="sc-rate">${RATES.map(r => `<button type="button" data-r="${r.k}">${r.label}<small>${r.hint}</small></button>`).join("")}</div>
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
      if (!left) { stopTimer(); clock.parentElement.firstElementChild.textContent = "انتهت الدقيقة"; }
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
      done.textContent = `سجّلنا تقييمك. سيعود إليك هذا الاعتراض ${inDays(wait)}.`;
      const fu = related(it, session.seen, 1)[0];
      const nx = document.getElementById("sc-next"); nx.hidden = false;
      nx.innerHTML = `${fu ? `<h2 style="margin-top:0">اعتراض متابعة من حوار آخر</h2>
        <a class="card" href="#/drill/${fu.id}${sc.q ? "?" + sc.q : ""}"><h3>${esc(fu.q)}</h3><div class="row"><span class="tag">${esc(catName(fu.c))}</span><span class="sep">${SH.T("askedTimes", fu.n)}</span></div></a>` : ""}
        <div class="actions"><a class="btn${fu ? "" : " primary"}" href="#/drill/${sc.due ? "due" : "go" + (sc.q ? "?" + sc.q : "")}">${sc.due ? "المراجعة التالية" : "اعتراض آخر من " + esc(sc.label)}</a>
        <a class="btn" href="#/progress">أين ضعفت حجتي؟</a></div>`;
    });
  }

  /* ---------- #/progress ---------- */
  function catStatus(cards) {
    if (!cards.length) return ["لم أبدأ بعد", ""];
    const n = k => cards.filter(c => c.r === k).length, all = cards.length;
    if ((n("m") + n("r")) / all >= 0.5) return [n("r") >= n("m") ? "أحتاج إلى مراجعة الأجوبة" : "أنسى نقاطاً مهمة", "weak"];
    if (n("e") / all >= 0.6 && all >= 3) return ["أتقنت الأصول", "ok"];
    if (n("g") >= n("e")) return ["أتذكر الجواب وأنسى الأدلة", ""];
    return [all < 3 ? "بداية جيدة" : "أتقنت الأصول", "ok"];
  }

  function renderProgress() {
    injectCSS(); stopTimer();
    const { esc, num } = SH, S = st(), B = SH.BYID();
    const ids = Object.keys(S.cards).filter(id => B[id]);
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
      <div class="sc-head"><h1>أين ضعفت حجتي؟</h1><span class="meta"><a href="#/drill">محاكي الاعتراضات</a></span></div>
      <p class="sc-lead">خريطة لمستواك في كل باب، مبنية على تقييمك لنفسك في المحاكي. الاعتراضات التي تعثرت فيها تعود إليك في اليوم التالي.</p>
      <div class="sc-stats">
        <div><b>${num(due.length)}</b><span>مراجعة اليوم</span></div>
        <div><b>${num(ids.length)}</b><span>اعتراضاً تدرّبت عليه</span></div>
        <div><b>${num(mastered)}</b><span>ثبتت في ذاكرتك</span></div>
      </div>
      ${due.length ? `<p class="sc-row"><a class="btn primary" href="#/drill/due">ابدأ مراجعات اليوم</a></p>
        <div class="list" style="max-width:760px;margin-top:12px">${due.slice(0, 6).map(id => `<a class="card" href="#/drill/${id}?due=1"><h3>${esc(B[id].q)}</h3><div class="row"><span class="tag">${esc(catName(B[id].c))}</span></div></a>`).join("")}</div>`
        : `<p class="note" style="margin-top:0">${ids.length ? "لا مراجعات مستحقة اليوم." : "لم تتدرب بعد. ابدأ من المحاكي وستظهر حالتك هنا."}</p>`}
      <h2 class="sc-sec">حالتي في كل باب</h2>
      <table class="sc-table">
        <thead><tr><th>الباب</th><th>حالتي</th><th class="hide-m">تدرّبت على</th><th></th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.c.name)}</td><td><span class="sc-st ${r.cls}">${r.label}</span></td>
          <td class="n hide-m">${num(r.cards.length)} من ${num(poolN[r.c.key])}</td>
          <td><a href="#/drill/go?c=${r.c.key}">${r.cards.length ? "تدرّب" : "ابدأ"}</a></td></tr>`).join("")}</tbody>
      </table>
      ${ids.length ? `<p class="note">التقدم محفوظ على هذا الجهاز فقط. <button class="btn" type="button" id="sc-reset" style="height:32px;margin-inline-start:8px;font-size:13px">امسح تقدّمي</button></p>` : ""}
    </div>`;
    document.getElementById("sc-reset")?.addEventListener("click", () => {
      if (!confirm("سيُمسح سجل تدريبك ومراجعاتك ودروسك المنجزة من هذا الجهاز. هل تريد المتابعة؟")) return;
      const track = st().track; ST = { cards: {}, done: {}, track }; save(); renderProgress();
    });
  }

  /* ---------- #/today ---------- */
  const lessonOfDay = n => ((today() % n) + n) % n;
  const trackFor = mode => {
    const t = st().track;
    if (mode === "muslim") return "muslims";
    return t && t !== "muslims" ? t : "religions";
  };

  async function renderToday(parts, params) {
    injectCSS(); stopTimer();
    const S = st(), sch = await loadSchool();
    const { esc, num } = SH;
    if (params.get("t") && TRACK_NAMES[params.get("t")]) { S.track = params.get("t"); save(); }
    const key = S.track || "religions";
    const tr = sch.tracks.find(t => t.key === key) || sch.tracks[0];
    const B = SH.BYID();
    const lessons = tr.lessons.filter(l => B[l[0]]);
    if (!lessons.length) { SH.view.innerHTML = `<div class="empty">لا دروس في هذا المسار بعد</div>`; return; }
    const todayN = lessonOfDay(lessons.length);
    const n = parts[0] && /^\d+$/.test(parts[0]) ? Math.min(lessons.length - 1, Math.max(0, +parts[0] - 1)) : todayN;
    const [id, pi, ri] = lessons[n], it = B[id];
    const point = it.p?.[pi] || it.p?.[0] || "", ref = it.refs?.[ri];
    const doneN = lessons.filter(l => S.done[l[0]]).length;
    const isToday = n === todayN;
    SH.view.innerHTML = `
    <div class="enter">
      <div class="sc-head"><h1>ثلاث دقائق من مدرسة الحوار</h1><span class="meta">${doneN ? `أنهيت ${num(doneN)} من ${num(lessons.length)} درساً` : `${num(lessons.length)} درساً في كل مسار`}</span></div>
      <div class="sc-row" role="group" aria-label="المسار" style="margin-bottom:20px">${sch.tracks.map(t => `<a class="chip" style="display:inline-flex;align-items:center" aria-pressed="${t.key === tr.key}" href="#/today?t=${t.key}">${esc(TRACK_NAMES[t.key] || t.name)}</a>`).join("")}</div>
      <article class="sc-card" id="sc-lesson">
        <div class="kicker"><span>${isToday ? "درس اليوم" : "الدرس"} ${num(n + 1)} من ${num(lessons.length)}</span><span class="sep">${esc(catName(it.c))}</span>${S.done[id] ? `<span class="sep">أنهيته</span>` : ""}</div>
        <p class="sc-q">${esc(it.q)}</p>
        <div id="sc-think"><p class="sc-lead" style="margin-bottom:16px">قبل أن تكمل: كيف كنت ستجيب لو سُئلت هذا السؤال الآن؟ فكّر قليلاً.</p>
          <button class="btn primary" type="button" id="sc-show">أظهر الدرس</button></div>
        <div id="sc-body" hidden>
          <h2>النقطة التي يُستفاد منها</h2>
          <p class="sc-point">${esc(point)}</p>
          ${ref ? `<h2>دليل من الجواب</h2>${refHTML(ref)}` : ""}
          <h2>شاهد الموضع</h2>
          ${sourceHTML(it)}
          <div class="actions">
            <button class="btn${S.done[id] ? "" : " primary"}" type="button" id="sc-mark" aria-pressed="${!!S.done[id]}">${S.done[id] ? "أنهيت هذا الدرس" : "أنهيت الدرس"}</button>
            <a class="btn" href="#/s/${it.id}">الجواب كاملاً</a>
            <a class="btn" href="#/drill/${it.id}">تدرّب عليه</a>
          </div>
        </div>
      </article>
      <div class="actions" style="max-width:760px">
        ${n > 0 ? `<a class="btn" href="#/today/${n}">الدرس السابق</a>` : ""}
        ${n < lessons.length - 1 ? `<a class="btn" href="#/today/${n + 2}">الدرس التالي</a>` : ""}
        ${!isToday ? `<a class="btn" href="#/today">درس اليوم</a>` : ""}
      </div>
      <p class="note">يتغير الدرس كل يوم، ويمكنك أن تقرأ أي درس آخر متى شئت وبالترتيب الذي تريده.</p>
      <details class="sc-all"><summary>كل دروس مسار ${esc(TRACK_NAMES[tr.key] || tr.name)}</summary>
        <ol class="sc-lessons">${lessons.map((l, i) => { const x = B[l[0]];
          return `<li class="${S.done[l[0]] ? "ok" : ""}"><a href="#/today/${i + 1}" ${i === n ? 'aria-current="true"' : ""}><span class="no">${S.done[l[0]] ? "✓" : num(i + 1)}</span><span>${esc(x.q)}</span></a></li>`; }).join("")}</ol></details>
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
      b.textContent = S.done[id] ? "أنهيت هذا الدرس" : "أنهيت الدرس";
      if (S.done[id]) SH.toast("سجّلنا أنك أنهيت الدرس");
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
      const key = trackFor(state.mode), tr = sch.tracks.find(t => t.key === key);
      const B = SH.BYID(), lessons = (tr?.lessons || []).filter(l => B[l[0]]);
      if (!lessons.length) return;
      const it = B[lessons[lessonOfDay(lessons.length)][0]], due = dueIds().length;
      anchor.insertAdjacentHTML("afterend", `<a class="sc-home" href="#/today?t=${key}"><b>درس اليوم</b><span class="t">${SH.esc(it.q)}</span>${due ? `<span class="d">${SH.num(due)} للمراجعة</span>` : ""}</a>`);
    }).catch(() => { /* school.json missing: no strip */ });
  });

  /* ---------- registration ---------- */
  SH.routes.drill = { tab: "tools", render: renderDrill };
  SH.routes.progress = { tab: "tools", render: renderProgress };
  SH.routes.today = { tab: "tools", render: (p, q) => renderToday(p, q).catch(e => { console.error(e); SH.view.innerHTML = `<div class="empty">تعذّر تحميل الدروس</div>`; }) };
  SH.tools.push(
    { href: "#/today", title: "ثلاث دقائق من مدرسة الحوار", desc: "درس قصير كل يوم: سؤال تفكر فيه، ثم نقطة من جواب الشيخ ودليل، والموضع الذي قالها فيه" },
    { href: "#/drill", title: "محاكي الاعتراضات", desc: "اعتراض حقيقي ودقيقة لتفكر في جوابك، ثم تقارنه بجواب الشيخ وتقيّم نفسك. ومنه صفحة «أين ضعفت حجتي؟»" },
  );
  SH.school = { loadSchool, related, refHTML, goodRef, trackOf, TRACK_NAMES, POOL };
})();
