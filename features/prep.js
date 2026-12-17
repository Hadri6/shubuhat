/* feature: prep — «بقيت خمس دقائق». Owned by session C4. Registers on window.SH.
   #/prep                 اختيار الموضوع (باب أو وسم متكرر) والوقت المتاح
   #/prep/<باب أو وسم>?t=2|5|15   ورقة تحضير: أهم الاعتراضات، خلاصة كل جواب، أقوى الأدلة، سؤالان متوقعان، مقطع مختار
   Everything comes from shubuhat.json as written (q/a/p/refs/clips); topics come from data/school.json. */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

  const TIMES = { 2: { label: "دقيقتان", obj: 3, ev: 2, pts: 0 }, 5: { label: "خمس دقائق", obj: 5, ev: 3, pts: 0 }, 15: { label: "ربع ساعة", obj: 8, ev: 6, pts: 3 } };
  const PKEY = "sh.prep.t";
  const getT = params => { const t = +(params.get("t") || localStorage.getItem(PKEY) || 5); return TIMES[t] ? t : 5; };

  let TOPICS = null;
  const loadTopics = () => TOPICS ? Promise.resolve(TOPICS)
    : (SH.school?.loadSchool ? SH.school.loadSchool() : fetch("data/school.json").then(r => r.json()))
      .then(j => (TOPICS = j.topics || [])).catch(() => (TOPICS = []));

  const usable = it => !it.b && !it.partial && (it.p || []).length >= 1 && (it.a || "").length > 20;
  const goodRef = r => (r.type === "quran" && r.text) || (r.type === "bible" && r.ok && r.text) || ((r.type === "hadith" || r.type === "sunnah") && r.quote);
  const refKey = r => r.type === "quran" ? "q" + r.key : r.type === "bible" ? "b" + r.ref : "h" + (r.quote || "").slice(0, 40);

  // the first sentences of the summary as written, cut at a sentence end (no rewording)
  function twoLines(a, max = 230) {
    const parts = (a || "").match(/[^.!؟?؛]+[.!؟?؛]*/g) || [a || ""];
    let out = "";
    for (const s of parts) { if (out && (out + s).length > max) break; out += s; if (out.length > max * 0.55) break; }
    out = out.trim().replace(/[؛،]$/, "…");
    if (out.length > max + 40) { const cut = Math.max(out.lastIndexOf("،", max), out.lastIndexOf("؛", max)); out = out.slice(0, cut > 80 ? cut : max).trim() + "…"; }
    return out;
  }

  function topicOf(key) {
    if (SH.CAT[key]) return { key, label: SH.CAT[key].name, test: it => it.c === key };
    const tp = (TOPICS || []).find(t => t.label === key || t.tags.includes(key));
    const tags = new Set(tp ? tp.tags : [key]);
    return { key, label: tp ? tp.label : key, test: it => (it.tags || []).some(t => tags.has(t)) };
  }

  const CSS = `
  .pp-head h1{font-size:24px;font-weight:600;margin:0 0 8px}
  .pp-lead{color:var(--text-2);margin:0 0 20px;max-width:62ch}
  .pp-sec{margin:24px 0 12px;font-size:15px;font-weight:500;color:var(--muted)}
  .pp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .pp-row .chip{display:inline-flex;align-items:center}
  .pp-sheet{max-width:780px}
  .pp-sheet h1{font-size:24px;font-weight:600;margin:0}
  .pp-sheet .kicker{font-size:13px;color:var(--muted);display:flex;gap:12px;flex-wrap:wrap;margin-top:4px}
  .pp-sheet h2{font-size:16px;font-weight:600;margin:28px 0 12px;padding-bottom:8px;border-bottom:1px solid var(--line)}
  .pp-obj{counter-reset:o;list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:16px}
  .pp-obj>li{counter-increment:o;display:grid;grid-template-columns:28px 1fr;gap:0 8px}
  .pp-obj>li::before{content:counter(o,arabic-indic);color:var(--accent-ink);font-weight:600;padding-top:1px}
  .pp-obj h3{font-size:16px;font-weight:500;line-height:1.55;margin:0}
  .pp-obj h3 a:hover{color:var(--accent-ink)}
  .pp-obj p{margin:4px 0 0;color:var(--text-2);font-family:var(--read);font-size:18px;line-height:1.8}
  .pp-obj ul{margin:6px 0 0;padding-inline-start:18px;color:var(--text-2);font-size:15px}
  .pp-obj .meta{font-size:12px}
  .pp-ev .for{font-size:12px;color:var(--muted);margin:-4px 0 10px}
  .pp-ev .for a{color:var(--accent-ink)}
  .pp-actions{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 0}
  @media (max-width:640px){.pp-obj p{font-size:17px}}
  @media print{
    .top,.foot,.back,.pp-actions,.pp-noprint,.updbar,.toast,#player-slot{display:none!important}
    body{background:#fff;color:#000}
    main{padding:0}
    .pp-sheet{max-width:none}
    .verse{background:none;border:1px solid #ccc}
    .pp-sheet a{color:inherit}
  }`;
  const injectCSS = () => { if (!document.getElementById("pp-css")) { const s = document.createElement("style"); s.id = "pp-css"; s.textContent = CSS; document.head.append(s); } };

  async function renderPrep(parts, params) {
    injectCSS();
    await loadTopics();
    const t = getT(params);
    if (params.get("t")) localStorage.setItem(PKEY, t);
    if (!parts[0]) return renderPicker(t);
    renderSheet(decodeURIComponent(parts[0]), t, params);
  }

  function renderPicker(t) {
    const { esc, num } = SH;
    const all = SH.DB.items.filter(usable);
    const catN = {};
    all.forEach(it => { if (it.s !== "m") catN[it.c] = (catN[it.c] || 0) + 1; });
    const timeRow = Object.entries(TIMES).map(([k, v]) => `<a class="chip" aria-pressed="${+k === t}" href="#/prep?t=${k}">${v.label}</a>`).join("");
    SH.view.innerHTML = `
    <div class="enter">
      <div class="pp-head"><h1>بقيت خمس دقائق</h1></div>
      <p class="pp-lead">عندك حوار بعد قليل؟ اختر الموضوع والوقت المتاح، وستحصل على ورقة تحضير من أجوبة الشيخ: أكثر الاعتراضات تكراراً، وخلاصة كل جواب، وأقوى الأدلة، وما قد يُسأل بعدها، ومقطع تسمعه.</p>
      <h2 class="pp-sec">الوقت المتاح</h2>
      <div class="pp-row" role="group" aria-label="الوقت المتاح">${timeRow}</div>
      <h2 class="pp-sec">موضوعات تتكرر كثيراً</h2>
      <div class="pp-row">${(TOPICS || []).map(tp => `<a class="chip" href="#/prep/${encodeURIComponent(tp.label)}?t=${t}">${esc(tp.label)}</a>`).join("")}</div>
      <h2 class="pp-sec">أو باباً كاملاً</h2>
      <div class="pp-row">${SH.DB.cats.filter(c => catN[c.key]).map(c => `<a class="chip" href="#/prep/${c.key}?t=${t}">${esc(c.name)}<span class="n">${num(catN[c.key])}</span></a>`).join("")}</div>
    </div>`;
  }

  function renderSheet(key, t, params) {
    const { esc, num } = SH, cfg = TIMES[t], tp = topicOf(key);
    const inTopic = SH.DB.items.filter(it => usable(it) && tp.test(it));
    const callers = inTopic.filter(it => it.s !== "m"), muslims = inTopic.filter(it => it.s === "m");
    const aud = params.get("a") === "m" || callers.length < 3 ? "m" : "n";
    const pool = (aud === "m" ? muslims : callers).sort((a, b) => (b.n - a.n) || (b.clips.length - a.clips.length) || ((b.refs || []).length - (a.refs || []).length));
    const back = `<a class="back" href="#/prep?t=${t}">${SH.icon("back", "ic-dir")}بقيت خمس دقائق</a>`;
    if (!pool.length) { SH.view.innerHTML = `${back}<div class="empty">لا أجوبة كافية في هذا الموضوع بعد</div>`; return; }

    const objs = pool.slice(0, cfg.obj);
    // strongest evidence: checked references, ranked by how often the sheikh used them across the topic
    const evCount = new Map();
    pool.forEach(it => (it.refs || []).filter(goodRef).forEach(r => { const k = refKey(r); const e = evCount.get(k) || { r, n: 0, rank: r.type === "hadith" || r.type === "sunnah" ? 1 : 2, it }; e.n++; evCount.set(k, e); }));
    const fromTop = new Set(objs.flatMap(it => (it.refs || []).filter(goodRef).map(refKey)));
    const evs = [...evCount.entries()].map(([k, e]) => ({ ...e, top: fromTop.has(k) }))
      .sort((a, b) => (b.top - a.top) || (b.n - a.n) || (b.rank - a.rank)).slice(0, cfg.ev);
    // expected follow-ups: real related objections that are not on the sheet
    const shown = new Set(objs.map(x => x.id));
    const fu = [];
    for (const it of objs) {
      for (const x of (SH.school?.related ? SH.school.related(it, new Set([...shown, ...fu.map(f => f.id)]), 2) : [])) {
        if (fu.length < 2 && (x.s === "m") === (aud === "m")) fu.push(x);
      }
      if (fu.length >= 2) break;
    }
    if (fu.length < 2) pool.slice(cfg.obj).forEach(x => { if (fu.length < 2 && !fu.includes(x)) fu.push(x); });
    // one listening clip: a short video if the topic has one, otherwise the source of the top objection
    let pick = null;
    for (const it of objs) { const c = it.clips.find(c => SH.VIDS[c.v]?.[1] === "short"); if (c) { pick = { it, c }; break; } }
    if (!pick && objs[0].clips.length) pick = { it: objs[0], c: objs[0].clips[0] };

    const refHTML = SH.school?.refHTML || (r => `<blockquote class="cite-plain"><q>${esc(r.text || r.quote || "")}</q><cite>${esc(r.ref || r.surahName || "")}</cite></blockquote>`);
    const timeRow = Object.entries(TIMES).map(([k, v]) => `<a class="chip" aria-pressed="${+k === t}" href="#/prep/${encodeURIComponent(key)}?t=${k}${aud === "m" && callers.length >= 3 ? "&a=m" : ""}">${v.label}</a>`).join("");
    const audRow = callers.length >= 3 && muslims.length >= 3
      ? `<a class="chip" aria-pressed="${aud === "n"}" href="#/prep/${encodeURIComponent(key)}?t=${t}">اعتراضات غير المسلمين</a><a class="chip" aria-pressed="${aud === "m"}" href="#/prep/${encodeURIComponent(key)}?t=${t}&a=m">أسئلة المسلمين</a>` : "";

    SH.view.innerHTML = `${back}
    <article class="pp-sheet enter" id="pp-sheet">
      <h1>${esc(tp.label)}</h1>
      <div class="kicker"><span>ورقة تحضير · ${cfg.label}</span><span class="sep">${aud === "m" ? "أسئلة المسلمين" : "اعتراضات غير المسلمين"}</span><span class="sep">من ${num(pool.length)} جواباً في الفهرس</span></div>
      <div class="pp-row pp-noprint" style="margin-top:16px">${timeRow}${audRow ? `<span style="width:8px"></span>${audRow}` : ""}</div>

      <h2>${aud === "m" ? "أكثر الأسئلة تكراراً" : "أكثر الاعتراضات تكراراً"}</h2>
      <ol class="pp-obj">${objs.map(it => `<li><div>
        <h3><a href="#/s/${it.id}">${esc(it.q)}</a></h3>
        <p>${esc(twoLines(it.a))}</p>
        ${cfg.pts ? `<ul>${it.p.slice(0, cfg.pts).map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
        <span class="meta">${SH.T("askedTimes", it.n)}</span></div></li>`).join("")}</ol>

      ${evs.length ? `<h2>أقوى الأدلة</h2><div class="pp-ev">${evs.map(e => `${refHTML(e.r)}<p class="for">${e.n > 1 ? `ذكره الشيخ في ${num(e.n)} أجوبة، منها:` : "ذكره الشيخ في جواب:"} <a href="#/s/${e.it.id}">${esc(e.it.q.length > 70 ? e.it.q.slice(0, 70) + "…" : e.it.q)}</a></p>`).join("")}</div>` : ""}

      ${fu.length ? `<h2>قد يُسأل بعدها</h2><div class="list">${fu.slice(0, 2).map(x => `<a class="card" href="#/s/${x.id}"><h3>${esc(x.q)}</h3><p>${esc(twoLines(x.a, 160))}</p></a>`).join("")}</div>` : ""}

      ${pick ? `<h2>اسمع قبل أن تبدأ</h2><div id="player-slot"></div>${SH.clipRow(pick.c, 0)}
        <p class="note" style="margin-top:4px">من جواب: <a class="tag" href="#/s/${pick.it.id}">${esc(pick.it.q)}</a></p>` : ""}

      <div class="pp-actions">
        <button class="btn primary" type="button" id="pp-copy">انسخ الورقة</button>
        <button class="btn" type="button" id="pp-print">اطبعها</button>
      </div>
      <p class="note">الخلاصات مستخرجة من تفريغ المقاطع كما هي، والمرجع كلام الشيخ في المقطع نفسه.</p>
    </article>`;

    const sheet = document.getElementById("pp-sheet");
    sheet.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); SH.play(pick.c); });
    document.getElementById("pp-print").onclick = () => window.print();
    document.getElementById("pp-copy").onclick = async () => {
      const base = location.href.split("#")[0];
      const lines = [`ورقة تحضير: ${tp.label} (${cfg.label})`, ""];
      lines.push(aud === "m" ? "أكثر الأسئلة تكراراً:" : "أكثر الاعتراضات تكراراً:");
      objs.forEach((it, i) => { lines.push(`${i + 1}. ${it.q}`, `   ${twoLines(it.a)}`); if (cfg.pts) it.p.slice(0, cfg.pts).forEach(p => lines.push(`   - ${p}`)); });
      if (evs.length) {
        lines.push("", "أقوى الأدلة:");
        evs.forEach(e => lines.push(e.r.type === "quran" ? `- ﴿${e.r.text}﴾ (${e.r.surahName}: ${e.r.ayah})` : `- «${e.r.text || e.r.quote}» (${e.r.ref})`));
      }
      if (fu.length) { lines.push("", "قد يُسأل بعدها:"); fu.slice(0, 2).forEach(x => lines.push(`- ${x.q}`)); }
      if (pick) lines.push("", `اسمع: https://www.youtube.com/watch?v=${pick.c.v}&t=${pick.c.t || 0}s`);
      lines.push("", `${base}#/prep/${encodeURIComponent(key)}?t=${t}`);
      try { await navigator.clipboard.writeText(lines.join("\n")); SH.toast("نُسخت الورقة"); }
      catch { SH.toast("تعذّر النسخ. استخدم الطباعة"); }
    };
  }

  SH.routes.prep = { tab: "tools", render: (p, q) => renderPrep(p, q).catch(e => { console.error(e); SH.view.innerHTML = `<div class="empty">تعذّر تحضير الورقة</div>`; }) };
  SH.tools.push({ href: "#/prep", title: "بقيت خمس دقائق", desc: "اختر موضوعاً والوقت المتاح لك، وخذ ورقة تحضير من أجوبة الشيخ قبل أن تدخل الحوار" });
})();
