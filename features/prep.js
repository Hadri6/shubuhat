/* feature: prep — «بقيت خمس دقائق». Owned by session C4. Registers on window.SH.
   #/prep                           pick a topic (section or recurring tag) and the time available
   #/prep/<section|tag>?t=2|5|15    prep sheet: most frequent objections, each answer's opening sentences,
                                    strongest evidence, two likely follow-ups, one clip to listen to
   Item text (q/a/p/refs) is read from SH.DB.items at render time (a translated overlay shows through) and never reworded.
   Topics come from data/prep.json (built by scripts/build_feature_school.py).
   i18n: every visible string is a prep_* key in SH.strings; {name} is a variable. */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

  const STR = {
    prep_t2: "دقيقتان", prep_t5: "خمس دقائق", prep_t15: "ربع ساعة",
    prep_title: "بقيت خمس دقائق",
    prep_lead: "عندك حوار بعد قليل؟ اختر الموضوع والوقت المتاح، وستحصل على ورقة تحضير من أجوبة الشيخ: أكثر الاعتراضات تكراراً، وخلاصة كل جواب، وأقوى الأدلة، وما قد يُسأل بعدها، ومقطع تسمعه.",
    prep_time: "الوقت المتاح", prep_topics: "موضوعات تتكرر كثيراً", prep_orSection: "أو باباً كاملاً",
    prep_empty: "لا أجوبة كافية في هذا الموضوع بعد",
    prep_audN: "اعتراضات غير المسلمين", prep_audM: "أسئلة المسلمين",
    prep_sheetOf: "ورقة تحضير · {time}", prep_fromN: "من {count} في الفهرس",
    prep_topN: "أكثر الاعتراضات تكراراً", prep_topM: "أكثر الأسئلة تكراراً",
    prep_evidence: "أقوى الأدلة", prep_citedMany: "ذكره الشيخ في {count}، منها:", prep_citedOne: "ذكره الشيخ في جواب:",
    prep_followUps: "قد يُسأل بعدها", prep_listen: "اسمع قبل أن تبدأ", prep_fromAnswer: "من جواب:",
    prep_copy: "انسخ الورقة", prep_print: "اطبعها",
    prep_note: "الخلاصات مستخرجة من تفريغ المقاطع كما هي، والمرجع كلام الشيخ في المقطع نفسه.",
    prep_copyTitle: "ورقة تحضير: {topic} ({time})", prep_copyListen: "اسمع:",
    prep_copied: "نُسخت الورقة", prep_copyFail: "تعذّر النسخ. استخدم الطباعة", prep_fail: "تعذّر تحضير الورقة",
    prep_tool: "بقيت خمس دقائق",
    prep_toolDesc: "اختر موضوعاً والوقت المتاح لك، وخذ ورقة تحضير من أجوبة الشيخ قبل أن تدخل الحوار",
    prep_ellipsis: "…",
  };
  const FORMS = { prep_answer: ["جواب واحد", "جوابان", "جوابين", "# أجوبة", "# جواباً", "# جواب"] };
  SH.strings({ ...STR, forms: FORMS });   // the core merges forms (a language file lacking a noun falls back to Arabic)
  const ensureForms = () => { const f = SH.T && SH.T("forms"); if (f && typeof f === "object") for (const k in FORMS) f[k] ||= FORMS[k]; };
  const t = (k, v) => { const s = SH.T ? SH.T(k) : STR[k]; return String(s ?? k).replace(/\{(\w+)\}/g, (_, x) => v?.[x] ?? ""); };
  const cnt = (n, w, gen) => { ensureForms(); return SH.count ? SH.count(n, w, gen) : SH.num(n); };
  // optional translation of a topic label: key "prep_tag:<arabic label>" in i18n/<lang>.json
  const topicLabel = label => { const k = "prep_tag:" + label, v = SH.T ? SH.T(k) : k; return v && v !== k ? v : label; };

  const TIMES = { 2: { obj: 3, ev: 2, pts: 0 }, 5: { obj: 5, ev: 3, pts: 0 }, 15: { obj: 8, ev: 6, pts: 3 } };
  const PKEY = "sh.prep.t";
  const getT = params => { const n = +(params.get("t") || localStorage.getItem(PKEY) || 5); return TIMES[n] ? n : 5; };

  let TOPICS = null;
  const loadTopics = () => TOPICS ? Promise.resolve(TOPICS)
    : fetch("data/prep.json").then(r => r.json()).then(j => (TOPICS = j.topics || [])).catch(() => (TOPICS = []));

  const usable = it => !it.b && it.by !== "sheikh" && !it.partial && (it.p || []).length >= 1 && (it.a || "").length > 20;
  const goodRef = r => (r.type === "quran" && r.text) || (r.type === "bible" && r.ok && r.text && r.m !== 0) || ((r.type === "hadith" || r.type === "sunnah") && r.quote);
  const refKey = r => r.type === "quran" ? "q" + r.key : r.type === "bible" ? "b" + r.ref : "h" + (r.quote || "").slice(0, 40);

  /* The opening sentences of the summary as written, never reworded. Sentence ends: . ! ? when followed by a space
     or the end of the text (so "1.5" or "5.3" stay whole) and ؟ 。 । ۔ ！ ？ anywhere. */
  const ENDS = "؟。।۔！？", SOFT = "،؛,;、，";
  function sentences(s) {
    const out = []; let cur = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]; cur += ch;
      if (ENDS.includes(ch) || (".!?".includes(ch) && (i + 1 === s.length || /\s/.test(s[i + 1])))) { out.push(cur); cur = ""; }
    }
    if (cur.trim()) out.push(cur);
    return out;
  }
  function twoLines(a, max = 230) {
    a = (a || "").trim();
    if (/[぀-ヿ㐀-鿿]/.test(a)) max = Math.round(max * 0.4);   // CJK packs more meaning per character
    let out = "";
    for (const s of sentences(a)) { if (out && (out + s).length > max) break; out += s; if (out.length > max * 0.55) break; }
    out = out.trim();
    if (out.length > max * 1.2) {
      let cut = -1;
      for (const c of SOFT) cut = Math.max(cut, out.lastIndexOf(c, max));
      if (cut < max * 0.35) cut = out.lastIndexOf(" ", max);
      if (cut < max * 0.35) cut = max;
      out = out.slice(0, cut).trim() + t("prep_ellipsis");
    }
    return out.replace(new RegExp(`[${SOFT}]$`), t("prep_ellipsis"));
  }

  function topicOf(key) {
    if (SH.CAT[key]) return { key, label: SH.CAT[key].name, test: it => it.c === key };
    const tp = (TOPICS || []).find(x => x.label === key || x.tags.includes(key));
    if (tp?.ids) { const ids = new Set(tp.ids); return { key, label: topicLabel(tp.label), test: it => ids.has(it.id) }; }
    const tags = new Set(tp ? tp.tags : [key]);
    return { key, label: tp ? topicLabel(tp.label) : key, test: it => (it.tags || []).some(g => tags.has(g)) };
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
  .pp-obj{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:16px}
  .pp-obj>li{display:grid;grid-template-columns:28px 1fr;gap:0 8px}
  .pp-obj .no{color:var(--accent-ink);font-weight:600;padding-top:1px}
  .pp-obj h3{font-size:16px;font-weight:500;line-height:1.55;margin:0}
  .pp-obj h3 a:hover{color:var(--accent-ink)}
  .pp-obj p{margin:4px 0 0;color:var(--text-2);font-family:var(--read);font-size:18px;line-height:1.8}
  .pp-obj ul{margin:4px 0 0;padding-inline-start:18px;color:var(--text-2);font-size:15px}
  .pp-obj .meta{font-size:12px}
  .pp-ev .for{font-size:12px;color:var(--muted);margin:-4px 0 12px}
  .pp-ev .for a{color:var(--accent-ink)}
  .pp-actions{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 0}
  .pp-gap{width:8px}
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
    const tm = getT(params);
    if (params.get("t")) localStorage.setItem(PKEY, tm);
    if (!parts[0]) return renderPicker(tm);
    renderSheet(decodeURIComponent(parts[0]), tm, params);
  }

  function renderPicker(tm) {
    const { esc, num } = SH;
    const catN = {};
    SH.DB.items.forEach(it => { if (it.s !== "m" && usable(it)) catN[it.c] = (catN[it.c] || 0) + 1; });
    const timeRow = Object.keys(TIMES).map(k => `<a class="chip" aria-pressed="${+k === tm}" href="#/prep?t=${k}">${t("prep_t" + k)}</a>`).join("");
    SH.view.innerHTML = `
    <div class="enter">
      <div class="pp-head"><h1>${t("prep_title")}</h1></div>
      <p class="pp-lead">${t("prep_lead")}</p>
      <h2 class="pp-sec">${t("prep_time")}</h2>
      <div class="pp-row" role="group" aria-label="${esc(t("prep_time"))}">${timeRow}</div>
      <h2 class="pp-sec">${t("prep_topics")}</h2>
      <div class="pp-row">${(TOPICS || []).map(tp => `<a class="chip" href="#/prep/${encodeURIComponent(tp.label)}?t=${tm}">${esc(topicLabel(tp.label))}</a>`).join("")}</div>
      <h2 class="pp-sec">${t("prep_orSection")}</h2>
      <div class="pp-row">${SH.DB.cats.filter(c => catN[c.key]).map(c => `<a class="chip" href="#/prep/${c.key}?t=${tm}">${esc(c.name)}<span class="n">${num(catN[c.key])}</span></a>`).join("")}</div>
    </div>`;
  }

  function renderSheet(key, tm, params) {
    const { esc, num } = SH, cfg = TIMES[tm], tp = topicOf(key), timeLabel = t("prep_t" + tm);
    const inTopic = SH.DB.items.filter(it => usable(it) && tp.test(it));
    const callers = inTopic.filter(it => it.s !== "m"), muslims = inTopic.filter(it => it.s === "m");
    const aud = params.get("a") === "m" || callers.length < 3 ? "m" : "n";
    const pool = (aud === "m" ? muslims : callers).sort((a, b) => (b.n - a.n) || (b.clips.length - a.clips.length) || ((b.refs || []).length - (a.refs || []).length));
    const back = `<a class="back" href="#/prep?t=${tm}">${SH.icon("back", "ic-dir")}${t("prep_title")}</a>`;
    if (!pool.length) { SH.view.innerHTML = `${back}<div class="empty">${t("prep_empty")}</div>`; return; }

    const objs = pool.slice(0, cfg.obj);
    // strongest evidence: checked references, ranked by how often the sheikh used them across the topic
    const evCount = new Map();
    // only each answer's own source evidence, so "the sheikh cited it in this answer" is true of the linked answer
    const srcRefs = it => SH.sourceRefs ? SH.sourceRefs(it) : (it.refs || []).slice(0, it.pr ?? 0);
    pool.forEach(it => srcRefs(it).filter(goodRef).forEach(r => { const k = refKey(r); const e = evCount.get(k) || { r, n: 0, rank: r.type === "hadith" || r.type === "sunnah" ? 1 : 2, it }; e.n++; evCount.set(k, e); }));
    const fromTop = new Set(objs.flatMap(it => srcRefs(it).filter(goodRef).map(refKey)));
    const evs = [...evCount.entries()].map(([k, e]) => ({ ...e, top: fromTop.has(k) }))
      .sort((a, b) => (b.top - a.top) || (b.n - a.n) || (b.rank - a.rank)).slice(0, cfg.ev);
    // expected follow-ups: real related objections that are not on the sheet, same audience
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

    const refHTML = SH.refsHtml ? (r => SH.refsHtml([r])) : SH.school?.refHTML || (r => `<blockquote class="cite-plain"><q>${esc(r.text || r.quote || "")}</q><cite>${esc(r.ref || r.surahName || "")}</cite></blockquote>`);
    const times = it => SH.school?.timesOf ? SH.school.timesOf(it) : "";
    const enc = encodeURIComponent(key);
    const timeRow = Object.keys(TIMES).map(k => `<a class="chip" aria-pressed="${+k === tm}" href="#/prep/${enc}?t=${k}${aud === "m" && callers.length >= 3 ? "&a=m" : ""}">${t("prep_t" + k)}</a>`).join("");
    const audRow = callers.length >= 3 && muslims.length >= 3
      ? `<a class="chip" aria-pressed="${aud === "n"}" href="#/prep/${enc}?t=${tm}">${t("prep_audN")}</a><a class="chip" aria-pressed="${aud === "m"}" href="#/prep/${enc}?t=${tm}&a=m">${t("prep_audM")}</a>` : "";
    const short = q => q.length > 70 ? q.slice(0, 70) + t("prep_ellipsis") : q;

    SH.view.innerHTML = `${back}
    <article class="pp-sheet enter" id="pp-sheet">
      <h1>${esc(tp.label)}</h1>
      <div class="kicker"><span>${t("prep_sheetOf", { time: timeLabel })}</span><span class="sep">${t(aud === "m" ? "prep_audM" : "prep_audN")}</span><span class="sep">${t("prep_fromN", { count: cnt(pool.length, "prep_answer", true) })}</span></div>
      <div class="pp-row pp-noprint" style="margin-top:16px">${timeRow}${audRow ? `<span class="pp-gap"></span>${audRow}` : ""}</div>

      <h2>${t(aud === "m" ? "prep_topM" : "prep_topN")}</h2>
      <ol class="pp-obj">${objs.map((it, i) => `<li><span class="no">${num(i + 1)}</span><div>
        <h3 dir="auto"><a href="#/s/${it.id}">${esc(it.q)}</a></h3>
        <p dir="auto">${esc(twoLines(it.a))}</p>
        ${cfg.pts ? `<ul>${(it.p || []).slice(0, cfg.pts).map(p => `<li dir="auto">${esc(p)}</li>`).join("")}</ul>` : ""}
        <span class="meta">${times(it)}</span></div></li>`).join("")}</ol>

      ${evs.length ? `<h2>${t("prep_evidence")}</h2><div class="pp-ev">${evs.map(e => `${refHTML(e.r)}<p class="for">${e.n > 1 ? t("prep_citedMany", { count: cnt(e.n, "prep_answer", true) }) : t("prep_citedOne")} <a href="#/s/${e.it.id}">${esc(short(e.it.q))}</a></p>`).join("")}</div>` : ""}

      ${fu.length ? `<h2>${t("prep_followUps")}</h2><div class="list">${fu.slice(0, 2).map(x => `<a class="card" href="#/s/${x.id}"><h3 dir="auto">${esc(x.q)}</h3><p dir="auto">${esc(twoLines(x.a, 160))}</p></a>`).join("")}</div>` : ""}

      ${pick ? `<h2>${t("prep_listen")}</h2><div id="player-slot"></div>${SH.clipRow(pick.c, 0)}
        <p class="note" style="margin-top:4px">${t("prep_fromAnswer")} <a class="tag" href="#/s/${pick.it.id}">${esc(pick.it.q)}</a></p>` : ""}

      <div class="pp-actions">
        <button class="btn primary" type="button" id="pp-copy">${t("prep_copy")}</button>
        <button class="btn" type="button" id="pp-print">${t("prep_print")}</button>
      </div>
      <p class="note">${t("prep_note")}</p>
    </article>`;

    const sheet = document.getElementById("pp-sheet");
    sheet.querySelectorAll("[data-play]").forEach(b => b.onclick = ev => { ev.preventDefault(); SH.play(pick.c); });
    document.getElementById("pp-print").onclick = () => window.print();
    document.getElementById("pp-copy").onclick = async () => {
      const base = location.href.split("#")[0];
      const lines = [t("prep_copyTitle", { topic: tp.label, time: timeLabel }), "", t(aud === "m" ? "prep_topM" : "prep_topN") + ":"];
      objs.forEach((it, i) => { lines.push(`${i + 1}. ${it.q}`, `   ${twoLines(it.a)}`); if (cfg.pts) (it.p || []).slice(0, cfg.pts).forEach(p => lines.push(`   - ${p}`)); });
      if (evs.length) {
        lines.push("", t("prep_evidence") + ":");
        evs.forEach(e => lines.push(e.r.type === "quran" ? `- ﴿${e.r.text}﴾ (${e.r.surahName}: ${e.r.ayah})` : `- «${e.r.text || e.r.quote}» (${e.r.ref})`));
      }
      if (fu.length) { lines.push("", t("prep_followUps") + ":"); fu.slice(0, 2).forEach(x => lines.push(`- ${x.q}`)); }
      if (pick) lines.push("", `${t("prep_copyListen")} https://www.youtube.com/watch?v=${pick.c.v}&t=${pick.c.t || 0}s`);
      lines.push("", `${base}#/prep/${enc}?t=${tm}`);
      try { await navigator.clipboard.writeText(lines.join("\n")); SH.toast(t("prep_copied")); }
      catch { SH.toast(t("prep_copyFail")); }
    };
  }

  SH.routes.prep = { tab: "tools", render: (p, q) => renderPrep(p, q).catch(e => { console.error(e); SH.view.innerHTML = `<div class="empty">${t("prep_fail")}</div>`; }) };
  SH.tools.push({ href: "#/prep", get title() { return t("prep_tool"); }, get desc() { return t("prep_toolDesc"); } });
  SH.prep = { twoLines, sentences };
})();
