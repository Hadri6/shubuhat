/* feature: harvest (session C5). Registers on window.SH.
   #/harvest            indexed broadcasts, newest first (data/harvest.json)
   #/v/<id> (hook)      the broadcast's harvest: figures, YouTube chapters, most-asked questions, the sheikh's
                        own challenges, the evidence mentioned in THIS broadcast (data/harvest/rNN.json, verified at
                        build time), and spots that may work as short clips (+ CSV).
   i18n: every visible string is an hv_* key ({name} = variable) that i18n/<lang>.json may override; counts go
   through SH.count with the hv_* forms below (a language's own forms win when its json defines them). */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

  // Arabic counted nouns in the core's format: Intl.PluralRules categories, {n} = the number, twoGen = dual after a preposition
  const FORMS = {
    hv_masala: { one: "مسألة واحدة", two: "مسألتان", twoGen: "مسألتين", few: "{n} مسائل", many: "{n} مسألة", other: "{n} مسألة" },
    hv_dalil: { one: "دليل واحد", two: "دليلان", twoGen: "دليلين", few: "{n} أدلة", many: "{n} دليلاً", other: "{n} دليل" },
    hv_fasl: { one: "فصل واحد", two: "فصلان", twoGen: "فصلين", few: "{n} فصول", many: "{n} فصلاً", other: "{n} فصل" },
    hv_sec: { one: "ثانية واحدة", two: "ثانيتان", twoGen: "ثانيتين", few: "{n} ثوانٍ", many: "{n} ثانية", other: "{n} ثانية" },
    hv_bath: { one: "بث واحد", two: "بثان", twoGen: "بثين", few: "{n} بثوث", many: "{n} بثاً", other: "{n} بث" },
  };
  SH.strings({
    hv_title: "حصاد البث",
    hv_toolDesc: "كل بث مفهرس من الأحدث إلى الأقدم، ومعه فصول جاهزة لوصف يوتيوب وأبرز ما طُرح فيه والمواضع التي تصلح مقاطع قصيرة",
    hv_thisLive: "هذا البث", hv_thisVideo: "هذا المقطع", hv_startLive: "البث", hv_startVideo: "المقطع",
    hv_lead: "ما خرج من {this} مرتباً لمن يعيد نشره: فصول لوصف يوتيوب، وأكثر ما يتكرر من أسئلته، والأدلة التي ذُكرت فيه، ومواضع تصلح مقاطع قصيرة",
    hv_figItems: "في {this}", hv_overDur: "أُسقط من الحساب ما توقيته بعد نهاية المقطع: {count}، فارجع إلى المقطع نفسه", hv_figSheikh: "للشيخ", hv_figRefs: "في التفريغ", hv_figDur: "المدة", hv_figDate: "تاريخ النشر",
    hv_chapters: "فصول لوصف يوتيوب",
    hv_chaptersNote: "{count}، أولها عند بداية {start} وبين كل فصلين نصف دقيقة على الأقل. العناوين مقتطعة من الأسئلة نفسها، فراجعها قبل النشر",
    hv_chaptersNone: "يحتاج يوتيوب ثلاثة فصول على الأقل تفصل بينها نصف دقيقة، وهذا المقطع لا يكفي لذلك",
    hv_intro: "مقدمة", hv_copy: "نسخ الفصول", hv_copied: "نُسخت الفصول", hv_copyFail: "حدّد النص وانسخه يدوياً",
    hv_shorts: "مواضع تصلح مقاطع قصيرة",
    hv_shortsNote: "مقدَّمة بحسب تكرار السؤال في البثوث ووجود الأدلة. النهاية تقديرية: بداية المسألة التالية أو بعد ثلاث دقائق، أيهما أقرب، فاضبطها عند القص",
    hv_range: "{from} إلى {to}", hv_csv: "تنزيل CSV", hv_shortsNone: "لا توجد هنا مسألة مكتمل جوابها تصلح لذلك",
    hv_top: "أبرز الأسئلة", hv_topNote: "أسئلة من {this} تناولها الشيخ في حوارات أخرى أيضاً", hv_topNone: "لا يتكرر سؤال من {this} في غيره",
    hv_sheikh: "إشكالات طرحها الشيخ", hv_sheikhNote: "أسئلة وجّهها الشيخ لمحاوريه في {this}", hv_sheikhNone: "لم يطرح الشيخ إشكالاً مفهرساً هنا",
    hv_refs: "الأدلة التي ذُكرت فيه",
    hv_refsNote: "من تفريغ {this} وحده. الآيات مطابقة لنص المصحف، ونصوص الكتاب المقدس لترجمة فاندايك",
    hv_refsNone: "لم يُستخرج من تفريغه دليل موثّق",
    hv_quran: "آيات", hv_bible: "من الكتاب المقدس", hv_other: "مصادر أخرى", hv_forSheikh: "للشيخ",
    hv_listLead: "كل بث فُهرس، من الأحدث إلى الأقدم. افتح أي بث لتجد فصوله جاهزة لوصف يوتيوب، وأبرز ما طُرح فيه، والأدلة التي ذُكرت، والمواضع التي تصلح مقاطع قصيرة",
    hv_kindLive: "البثوث", hv_kindVideo: "المقاطع", hv_kindAll: "الكل", hv_kind: "النوع",
  });
  const T = (k, vars = {}) => String(SH.T(k)).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
  // the forms live in the active language's S.forms; add only the hv_* words a translation did not define
  const forms = () => { const f = SH.T("forms"); if (f && typeof f === "object") for (const k in FORMS) f[k] ||= FORMS[k]; };
  const count = (n, w, gen) => (forms(), SH.count(n, w, gen));
  const unit = (n, w) => (forms(), SH.unit(n, w));

  SH.tools.push({ href: "#/harvest", get title() { return T("hv_title"); }, get desc() { return T("hv_toolDesc"); } });

  const CSS = `
.hv { margin-top: 40px; display: flex; flex-direction: column; gap: 32px; }
.hv-head h2 { font-size: 20px; font-weight: 600; margin: 0 0 4px; }
.hv-head p { margin: 0; color: var(--text-2); font-size: 15px; max-width: 68ch; }
.hv-sec h3 { font-size: 17px; font-weight: 500; margin: 0 0 4px; }
.hv-sec .hv-sub { margin: 0 0 12px; color: var(--muted); font-size: 13px; max-width: 68ch; }
.hv-sec h4 { font-size: 15px; font-weight: 500; color: var(--muted); margin: 16px 0 8px; }
.hv-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: start; }
.hv-chap { margin: 0; padding: 12px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-card);
  font: 400 14px/1.9 var(--ui); white-space: pre-wrap; max-height: 360px; overflow: auto; user-select: all; }
.hv-bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 12px; }
.hv-bar .meta { margin-inline-start: 4px; }
.hv .clip { grid-template-columns: auto minmax(0, 1fr); }
.hv .clip .t { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.hv-ev .x { font-family: var(--read); font-size: 16px; line-height: 1.8; color: var(--text-2); overflow: hidden;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.hv-ev.q .x { font-family: var(--quran); }
.hv-empty { color: var(--muted); font-size: 14px; margin: 0; }
.hv-row { display: flex; flex-wrap: wrap; gap: 8px; }
.hv-filters { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0 4px; }
.hv-filters .chip { display: inline-flex; align-items: center; }
@media (max-width: 860px) {
  .hv-grid { grid-template-columns: 1fr; gap: 32px; }
}`;
  document.head.insertAdjacentHTML("beforeend", `<style id="hv-css">${CSS}</style>`);

  /* ---------- data ---------- */
  let HV = null;
  const harvest = () => HV ||= fetch("data/harvest.json").then(r => r.ok ? r.json() : { list: [] }).catch(() => ({ list: [] }));
  const SHARD = {};
  const evidence = vid => (SHARD[vid.charCodeAt(0) % 32] ||= fetch(`data/harvest/r${String(vid.charCodeAt(0) % 32).padStart(2, "0")}.json`)
    .then(r => r.ok ? r.json() : {}).catch(() => ({})))
    .then(m => m[vid] || []);

  /* ---------- helpers ---------- */
  const yt = (v, t) => `https://www.youtube.com/watch?v=${v}${t ? `&t=${t}s` : ""}`;
  const lang = () => document.documentElement.lang || "ar";
  const ago = d => {
    if (!d) return "";
    const RTF = new Intl.RelativeTimeFormat(lang() === "ar" ? "ar-EG" : lang(), { numeric: "auto" });
    const days = Math.round((Date.now() - new Date(d + "T12:00:00Z")) / 864e5);
    if (days < 1) return RTF.format(0, "day");
    if (days < 7) return RTF.format(-days, "day");
    if (days < 31) return RTF.format(-Math.round(days / 7), "week");
    if (days < 365) return RTF.format(-Math.round(days / 30.4), "month");
    return RTF.format(-Math.round(days / 365), "year");
  };
  // YouTube needs Latin digits in the description
  const ytTime = (s, long) => {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0");
    return long ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${String(m).padStart(2, "0")}:${x}`;
  };
  const short = (q, max = 60) => {
    let s = String(q || "").replace(/[«»"“”]/g, "")
      .replace(/(\d)\s*:\s*(?=\d)/g, "$1: ")              // "يوحنا 14:26" must not read as a timestamp
      .replace(/[؟?.!،,:\s]+$/u, "").trim();
    if (s.length <= max) return s;
    s = s.slice(0, max); const cut = s.lastIndexOf(" ");
    return (cut > max * .6 ? s.slice(0, cut) : s) + "…";
  };
  const places = it => SH.placesOf ? SH.placesOf(it) : SH.T("askedTimes", it.n || 1);
  const row = (href, t, title, meta, ext) => `<a class="clip" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>
    <span class="ts">${SH.icon("play", "fill")}${SH.fmtTime(t)}</span><span class="t">${SH.esc(title)}</span>${meta ? `<span class="k">${meta}</span>` : ""}</a>`;

  /* ---------- per-broadcast computations ---------- */
  function chapters(items, dur) {
    const long = (dur || items.at(-1)?.[0] || 0) >= 3600;
    const out = [];
    for (const [t, it] of items) {
      if (!out.length) { out.push(t < 30 ? [0, short(it.q), it.id] : [0, T("hv_intro"), ""]); if (t < 30) continue; }
      if (it.id === out.at(-1)[2]) continue;         // the same entry again right after itself: one chapter
      if (t - out.at(-1)[0] < 30) continue;          // too close to the previous chapter: YouTube would crowd them
      if (dur && dur - t < 10) continue;             // YouTube needs ≥10 s for the last chapter
      out.push([t, short(it.q), it.id]);
    }
    return { list: out, text: out.map(([t, s]) => `${ytTime(t, long)} ${s}`).join("\n"), ok: out.length >= 3 };
  }

  // a short clip starts where the question starts and ends at the next question, or 3 minutes later, whichever is first
  function candidates(vid, items, dur) {
    const ts = [...new Set(items.map(x => x[0]))].sort((a, b) => a - b);
    return items.map(([t, it]) => {
      const nx = ts.find(x => x > t) ?? dur ?? t + 180;
      return { t, gap: nx - t, end: Math.min(nx, t + 180), it };
    }).filter(c => c.gap >= 30 && !c.it.partial && !c.it.b)
      .map(c => ({ ...c, len: c.end - c.t,
        score: Math.log2(1 + (c.it.n || 1)) * 2 + ((c.it.refs || []).length ? 1 : 0) + (c.gap <= 180 ? 1 : 0) }))
      .sort((a, b) => b.score - a.score || a.t - b.t);
  }

  function csv(vid, cands) {
    const q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const base = location.href.split("#")[0];
    const lines = [["start", "end", "seconds", "question", "places", "youtube", "app"].join(",")]
      .concat(cands.map(c => [ytTime(c.t, true), ytTime(c.end, true), c.len, q(c.it.q), c.it.n || 1, yt(vid, c.t), `${base}#/s/${c.it.id}`].join(",")));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `harvest-${vid}.csv` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); SH.toast(T("hv_copied")); }
    catch { SH.toast(T("hv_copyFail")); }
  }

  /* ---------- #/v/<id>: the harvest panel ---------- */
  // every place an entry is raised in this video, not only its first: an entry can come back later in a long broadcast
  function occurrences(vid, coreItems) {
    const all = SH.DB?.items
      ? SH.DB.items.flatMap(it => it.clips.filter(c => c.v === vid).map(c => [c.t || 0, it]))
      : coreItems;
    return all.sort((a, b) => a[0] - b[0]);
  }

  SH.hooks.video.push((vid, coreItems, $view) => {
    const v = SH.VIDS[vid] || [vid, "video", null];
    const dur = v[2] || null;
    const live = v[1] === "live";
    let occ = occurrences(vid, coreItems);
    const over = dur ? occ.filter(([t]) => t > dur) : [];   // a timestamp past the end is a data error: left out, and said so
    if (over.length) occ = occ.filter(([t]) => t <= dur);
    if (!occ.length) return;
    const firstOf = new Map();
    for (const [t, it] of occ) if (!firstOf.has(it.id)) firstOf.set(it.id, [t, it]);
    const items = [...firstOf.values()];                  // one row per entry, at its first place
    const ch = chapters(occ, dur);
    const cands = candidates(vid, occ, dur);
    const shortList = []; const shown = new Set();
    for (const c of cands) if (!shown.has(c.it.id) && shortList.length < 6) { shown.add(c.it.id); shortList.push(c); }
    const top = items.filter(([, it]) => (it.n || 1) > 1).sort((a, b) => (b[1].n || 1) - (a[1].n || 1) || a[0] - b[0]).slice(0, 6);
    const sheikh = items.filter(([, it]) => it.b);
    const N = SH.num, THIS = { this: T(live ? "hv_thisLive" : "hv_thisVideo") };

    const ytBtn = $view.querySelector(".prose .btn");
    ytBtn?.parentElement.classList.add("hv-row");
    ytBtn?.insertAdjacentHTML("afterend", `<button class="btn hv-jump" type="button" id="hv-jump">${T("hv_title")}</button>`);

    $view.insertAdjacentHTML("beforeend", `<section class="hv enter" id="hv" aria-labelledby="hv-h">
      <div class="hv-head"><h2 id="hv-h">${T("hv_title")}</h2>
        <p>${T("hv_lead", THIS)}</p>
        <div class="figures">
          <div class="figure"><b>${N(items.length)}</b><span>${unit(items.length, "hv_masala")} ${T("hv_figItems", THIS)}</span></div>
          ${occ.length > items.length ? `<div class="figure"><b>${N(occ.length)}</b><span>${unit(occ.length, "place")} ${T("hv_figItems", THIS)}</span></div>` : ""}
          ${sheikh.length ? `<div class="figure"><b>${N(sheikh.length)}</b><span>${unit(sheikh.length, "issue")} ${T("hv_figSheikh")}</span></div>` : ""}
          <div class="figure"><b id="hv-evn">…</b><span id="hv-evw">${unit(3, "hv_dalil")} ${T("hv_figRefs")}</span></div>
          ${dur ? `<div class="figure"><b>${SH.fmtTime(dur)}</b><span>${T("hv_figDur")}</span></div>` : ""}
          <div class="figure" id="hv-date" hidden><b></b><span>${T("hv_figDate")}</span></div>
        </div>
        ${over.length ? `<p class="hv-sub">${T("hv_overDur", { count: count(over.length, "place") })}</p>` : ""}</div>

      <div class="hv-grid">
        <div class="hv-sec">
          <h3>${T("hv_chapters")}</h3>
          <p class="hv-sub">${ch.ok ? T("hv_chaptersNote", { count: count(ch.list.length, "hv_fasl"), start: T(live ? "hv_startLive" : "hv_startVideo") }) : T("hv_chaptersNone")}</p>
          ${ch.ok ? `<pre class="hv-chap" id="hv-chap">${SH.esc(ch.text)}</pre>
          <div class="hv-bar"><button class="btn primary" type="button" id="hv-copy">${T("hv_copy")}</button></div>` : ""}
        </div>
        <div class="hv-sec">
          <h3>${T("hv_shorts")}</h3>
          <p class="hv-sub">${T("hv_shortsNote")}</p>
          ${shortList.length ? shortList.map(c => row(yt(vid, c.t), c.t, c.it.q,
              `${T("hv_range", { from: SH.fmtTime(c.t), to: SH.fmtTime(c.end) })} · ${count(c.len, "hv_sec")}${(c.it.n || 1) > 1 ? ` · ${places(c.it)}` : ""}`, true)).join("")
            + `<div class="hv-bar"><button class="btn" type="button" id="hv-csv">${T("hv_csv")}</button><span class="meta">${count(cands.length, "place")}</span></div>`
            : `<p class="hv-empty">${T("hv_shortsNone")}</p>`}
        </div>
      </div>

      <div class="hv-grid">
        <div class="hv-sec">
          <h3>${T("hv_top")}</h3>
          <p class="hv-sub">${T("hv_topNote", THIS)}</p>
          ${top.length ? top.map(([t, it]) => row(`#/s/${it.id}`, t, it.q, places(it))).join("") : `<p class="hv-empty">${T("hv_topNone", THIS)}</p>`}
        </div>
        <div class="hv-sec">
          <h3>${T("hv_sheikh")}</h3>
          <p class="hv-sub">${T("hv_sheikhNote", THIS)}</p>
          ${sheikh.length ? sheikh.map(([t, it]) => row(`#/s/${it.id}`, t, it.q, "")).join("") : `<p class="hv-empty">${T("hv_sheikhNone")}</p>`}
        </div>
      </div>

      <div class="hv-sec" id="hv-ev">
        <h3>${T("hv_refs")}</h3>
        <p class="hv-sub">${T("hv_refsNote", THIS)}</p>
        <div id="hv-evl"><p class="hv-empty">…</p></div>
      </div>
    </section>`);

    const $ = id => document.getElementById(id);
    $("hv-jump")?.addEventListener("click", () => $("hv").scrollIntoView({ behavior: "smooth", block: "start" }));
    $("hv-copy")?.addEventListener("click", () => copy(ch.text));
    $("hv-csv")?.addEventListener("click", () => csv(vid, cands));

    harvest().then(h => {
      const r = (h.list || []).find(x => x[0] === vid);
      if (r?.[1] && $("hv-date")) { $("hv-date").hidden = false; $("hv-date").querySelector("b").textContent = ago(r[1]); }
    });
    evidence(vid).then(ev => {
      if (!$("hv-evl")) return;
      if (dur) ev = ev.filter(e => e.t <= dur);
      $("hv-evn").textContent = N(ev.length);
      $("hv-evw").textContent = `${unit(ev.length, "hv_dalil")} ${T("hv_figRefs")}`;
      const q = ev.filter(e => e.y === "q"), b = ev.filter(e => e.y === "b"), o = ev.filter(e => e.y === "o");
      const ins = (e, title, text, cls) => `<a class="clip hv-ev ${cls}" href="${yt(vid, e.t)}" target="_blank" rel="noopener">
        <span class="ts">${SH.icon("play", "fill")}${SH.fmtTime(e.t)}</span><span class="t">${SH.esc(title)}</span>${text ? `<span class="x">${SH.esc(text)}</span>` : ""}</a>`;
      const block = (h, list) => list.length ? `<h4>${h} · ${N(list.length)}</h4>${list.join("")}` : "";
      const ref = s => SH.digits ? SH.digits(s) : s;
      $("hv-evl").innerHTML = ev.length ? `<div class="hv-grid"><div>${block(T("hv_quran"), q.map(e => ins(e, `${e.s} · ${SH.T("verseNum")} ${N(e.a)}`, e.x, "q")))}</div>
        <div>${block(T("hv_bible"), b.map(e => ins(e, e.ok ? `${ref(e.r)} · ${SH.T(e.m === 0 ? "svdByRef" : "svdMatched")}` : ref(e.r), e.ok ? e.x : SH.T("unverifiedVerse"), "b")))}
        ${block(T("hv_other"), o.map(e => ins(e, e.r, e.x, "o")))}</div></div>`
        : `<p class="hv-empty">${T("hv_refsNone")}</p>`;
    });
  });

  /* ---------- #/harvest: indexed broadcasts, newest first ---------- */
  SH.routes.harvest = { tab: "tools", render(parts, params) {
    const kind = params.get("k") || "live";
    const $view = SH.view;
    $view.innerHTML = `<a class="back" href="#/tools">${SH.icon("back", "ic-dir")}${SH.T("tabTools")}</a>
      <div class="prose enter"><h1>${T("hv_title")}</h1><p>${T("hv_listLead")}</p></div>
      <div class="hv-filters" role="group" aria-label="${T("hv_kind")}">
        ${[["live", "hv_kindLive"], ["video", "hv_kindVideo"], ["all", "hv_kindAll"]].map(([k, l]) =>
          `<a class="chip" href="#/harvest${k === "live" ? "" : "?k=" + k}" aria-pressed="${k === kind}">${T(l)}</a>`).join("")}
      </div>
      <div class="toolbar"><span class="count" id="hv-count"></span></div>
      <div class="vlist" id="hv-list"><p class="hv-empty">…</p></div>
      <div class="more"><button class="btn" type="button" id="hv-more" hidden>${SH.T("more")}</button></div>`;
    const counts = {}, bc = {};
    SH.DB.items.forEach(it => new Set(it.clips.map(c => c.v)).forEach(v => { counts[v] = (counts[v] || 0) + 1; if (it.b) bc[v] = (bc[v] || 0) + 1; }));
    harvest().then(h => {
      let rows = (h.list || []).filter(([v]) => SH.VIDS[v] && counts[v]);
      if (!rows.length) rows = Object.keys(counts).filter(v => SH.VIDS[v]).map(v => [v, "", ""]);  // no harvest.json yet
      if (kind !== "all") rows = rows.filter(([v]) => (SH.VIDS[v][1] === "live") === (kind === "live") && SH.VIDS[v][1] !== "short");
      document.getElementById("hv-count").textContent = count(rows.length, kind === "live" ? "hv_bath" : kind === "video" ? "clip" : "result");
      let limit = 40;
      const draw = () => {
        document.getElementById("hv-list").innerHTML = rows.slice(0, limit).map(([v, d]) => {
          const x = SH.VIDS[v];
          return `<a class="vrow" href="#/v/${v}"><span class="t"><span class="vt">${SH.esc(x[0])}</span>
            <span class="k">${SH.T(x[1])}${x[2] ? ` · ${SH.fmtTime(x[2])}` : ""}${d ? ` · ${ago(d)}` : ""}</span></span>
            <span class="n">${count(counts[v], "hv_masala")}${bc[v] ? `<span class="meta"> · ${count(bc[v], "issue")} ${T("hv_forSheikh")}</span>` : ""}</span></a>`;
        }).join("") || `<div class="empty">${SH.T("noResults")}</div>`;
        document.getElementById("hv-more").hidden = rows.length <= limit;
      };
      document.getElementById("hv-more").onclick = () => { limit += 40; draw(); };
      draw();
    });
  } };
})();
