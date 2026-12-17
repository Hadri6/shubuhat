/* feature: harvest — owned by session C5. Registers on window.SH.
   #/harvest            indexed broadcasts, newest first (data/harvest.json)
   #/v/<id> (hook)      the broadcast's harvest: figures, YouTube chapters, most-asked questions, the sheikh's
                        own challenges, the evidence mentioned in THIS broadcast (data/harvest/rNN.json, verified at
                        build time), and spots that may work as short clips (+ CSV). */
(() => {
  "use strict";
  const SH = window.SH;
  if (!SH) return;

  SH.strings({ hvTitle: "حصاد البث" });
  SH.tools.push({ href: "#/harvest", title: "حصاد البث",
    desc: "كل بث مفهرس من الأحدث إلى الأقدم، ومعه فصول جاهزة لوصف يوتيوب وأبرز ما طُرح فيه والمواضع التي تصلح مقاطع قصيرة" });

  const CSS = `
.hv { margin-top: 40px; display: flex; flex-direction: column; gap: 32px; }
.hv-head h2 { font-size: 20px; font-weight: 600; margin: 0 0 4px; }
.hv-head p { margin: 0; color: var(--text-2); font-size: 15px; max-width: 68ch; }
.hv-sec h3 { font-size: 17px; font-weight: 500; margin: 0 0 4px; }
.hv-sec .hv-sub { margin: 0 0 12px; color: var(--muted); font-size: 13px; max-width: 68ch; }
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
.hv-jump { margin-inline-start: 8px; }
.hv-list .vrow .t a { font-weight: 500; }
.hv-filters { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0 4px; }
.hv-filters .chip { display: inline-flex; align-items: center; }
@media (max-width: 860px) {
  .hv-grid { grid-template-columns: 1fr; gap: 32px; }
  .hv-jump { margin-inline-start: 0; }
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
  const RTF = new Intl.RelativeTimeFormat("ar-EG", { numeric: "auto" });
  const ago = d => {
    if (!d) return "";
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
    let s = String(q || "").replace(/[«»"“”]/g, "").replace(/(\d)\s*:\s*(?=\d)/g, "$1: ")  /* "يوحنا 14:26" must not read as a timestamp */.replace(/[؟?.!،,:\s]+$/u, "").trim();
    if (s.length <= max) return s;
    s = s.slice(0, max); const cut = s.lastIndexOf(" ");
    return (cut > max * .6 ? s.slice(0, cut) : s) + "…";
  };
  // Arabic number agreement: [1, 2, 3–10, 11+]
  const PL = { masala: ["مسألة", "مسألتان", "مسائل", "مسألة"], ishkal: ["إشكال", "إشكالان", "إشكالات", "إشكالاً"],
    dalil: ["دليل", "دليلان", "أدلة", "دليلاً"], fasl: ["فصل", "فصلان", "فصول", "فصلاً"], mawdi: ["موضع", "موضعان", "مواضع", "موضعاً"],
    sec: ["ثانية", "ثانيتان", "ثوانٍ", "ثانية"], bath: ["بث", "بثان", "بثوث", "بثاً"], maqta: ["مقطع", "مقطعان", "مقاطع", "مقطعاً"],
    marra: ["مرة", "مرتين", "مرات", "مرة"] };
  const word = (n, k) => { const f = PL[k], m = n % 100; return n === 1 ? f[0] : n === 2 ? f[1] : m >= 3 && m <= 10 ? f[2] : m <= 2 ? f[0] : f[3]; };
  const ONE = { masala: "واحدة", sec: "واحدة", marra: "واحدة" };
  const cnt = (n, k) => n === 1 ? `${PL[k][0]} ${ONE[k] || "واحد"}` : n === 2 ? PL[k][1] : `${SH.num(n)} ${word(n, k)}`;
  const times = n => (n || 1) > 1 ? `طُرحت ${n === 2 ? "مرتين" : cnt(n, "marra")}` : "طُرحت مرة";
  const row = (href, t, title, meta, ext) => `<a class="clip" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>
    <span class="ts">${SH.icon("play", "fill")}${SH.fmtTime(t)}</span><span class="t">${SH.esc(title)}</span>${meta ? `<span class="k">${meta}</span>` : ""}</a>`;

  /* ---------- per-broadcast computations ---------- */
  function chapters(items, dur) {
    const long = (dur || items.at(-1)?.[0] || 0) >= 3600;
    const out = [];
    for (const [t, it] of items) {
      if (!out.length) { out.push(t < 30 ? [0, short(it.q)] : [0, "مقدمة"]); if (t < 30) continue; }
      if (t - out.at(-1)[0] < 30) continue;          // too close to the previous chapter: YouTube would crowd them
      if (dur && dur - t < 10) continue;             // YouTube needs ≥10 s for the last chapter
      out.push([t, short(it.q)]);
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
    const lines = [["start", "end", "seconds", "question", "times_asked", "youtube", "app"].join(",")]
      .concat(cands.map(c => [ytTime(c.t, true), ytTime(c.end, true), c.len, q(c.it.q), c.it.n || 1, yt(vid, c.t), `${base}#/s/${c.it.id}`].join(",")));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `harvest-${vid}.csv` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); SH.toast("نُسخت الفصول"); }
    catch { SH.toast("حدّد النص وانسخه يدوياً"); }
  }

  /* ---------- #/v/<id>: the harvest panel ---------- */
  SH.hooks.video.push((vid, items, $view) => {
    if (!items.length) return;
    const v = SH.VIDS[vid] || [vid, "video", null];
    const dur = v[2] || null;
    const ch = chapters(items, dur);
    const cands = candidates(vid, items, dur);
    const top = items.filter(([, it]) => (it.n || 1) > 1).sort((a, b) => (b[1].n || 1) - (a[1].n || 1) || a[0] - b[0]).slice(0, 6);
    const sheikh = items.filter(([, it]) => it.b);
    const N = SH.num;

    // a quiet jump link next to "open in YouTube"
    const ytBtn = $view.querySelector(".prose .btn");
    ytBtn?.insertAdjacentHTML("afterend", `<button class="btn hv-jump" type="button" id="hv-jump">${SH.T("hvTitle")}</button>`);

    $view.insertAdjacentHTML("beforeend", `<section class="hv enter" id="hv" aria-labelledby="hv-h">
      <div class="hv-head"><h2 id="hv-h">${SH.T("hvTitle")}</h2>
        <p>ما خرج من هذا ${v[1] === "live" ? "البث" : "المقطع"} مرتباً لمن يعيد نشره: فصول لوصف يوتيوب، وأكثر ما يتكرر من أسئلته، والأدلة التي ذُكرت فيه، ومواضع تصلح مقاطع قصيرة</p>
        <div class="figures">
          <div class="figure"><b>${N(items.length)}</b><span>${word(items.length, "masala")} ${v[1] === "live" ? "في البث" : "في المقطع"}</span></div>
          ${sheikh.length ? `<div class="figure"><b>${N(sheikh.length)}</b><span>${word(sheikh.length, "ishkal")} للشيخ</span></div>` : ""}
          <div class="figure"><b id="hv-evn">…</b><span id="hv-evw">أدلة في التفريغ</span></div>
          ${dur ? `<div class="figure"><b>${SH.fmtTime(dur)}</b><span>المدة</span></div>` : ""}
          <div class="figure" id="hv-date" hidden><b></b><span>تاريخ النشر</span></div>
        </div></div>

      <div class="hv-grid">
        <div class="hv-sec">
          <h3>فصول لوصف يوتيوب</h3>
          <p class="hv-sub">${ch.ok ? `${cnt(ch.list.length, "fasl")}، أولها عند بداية ${v[1] === "live" ? "البث" : "المقطع"} وبين كل فصلين نصف دقيقة على الأقل. العناوين مقتطعة من الأسئلة نفسها، فراجعها قبل النشر` : "يحتاج يوتيوب ثلاثة فصول على الأقل تفصل بينها نصف دقيقة، وهذا المقطع لا يكفي لذلك"}</p>
          ${ch.ok ? `<pre class="hv-chap" id="hv-chap" dir="rtl">${SH.esc(ch.text)}</pre>
          <div class="hv-bar"><button class="btn primary" type="button" id="hv-copy">نسخ الفصول</button></div>` : ""}
        </div>
        <div class="hv-sec">
          <h3>مواضع تصلح مقاطع قصيرة</h3>
          <p class="hv-sub">مقدَّمة بحسب تكرار السؤال في البثوث ووجود الأدلة. النهاية تقديرية: بداية المسألة التالية أو بعد ثلاث دقائق، أيهما أقرب، فاضبطها عند القص</p>
          ${cands.length ? cands.slice(0, 6).map(c => row(yt(vid, c.t), c.t, c.it.q,
              `${SH.fmtTime(c.t)} إلى ${SH.fmtTime(c.end)} · ${cnt(c.len, "sec")}${(c.it.n || 1) > 1 ? ` · ${times(c.it.n)}` : ""}`, true)).join("")
            + `<div class="hv-bar"><button class="btn" type="button" id="hv-csv">تنزيل CSV</button><span class="meta">${cnt(cands.length, "mawdi")}</span></div>`
            : `<p class="hv-empty">لا توجد هنا مسألة مكتمل جوابها تصلح لذلك</p>`}
        </div>
      </div>

      <div class="hv-grid">
        <div class="hv-sec">
          <h3>أبرز الأسئلة</h3>
          <p class="hv-sub">أسئلة من هذا ${v[1] === "live" ? "البث" : "المقطع"} طُرحت على الشيخ في حوارات أخرى أيضاً</p>
          ${top.length ? top.map(([t, it]) => row(`#/s/${it.id}`, t, it.q, times(it.n))).join("") : `<p class="hv-empty">لا يتكرر سؤال من هذا ${v[1] === "live" ? "البث" : "المقطع"} في غيره</p>`}
        </div>
        <div class="hv-sec">
          <h3>إشكالات طرحها الشيخ</h3>
          <p class="hv-sub">أسئلة وجّهها الشيخ لمحاوريه في هذا ${v[1] === "live" ? "البث" : "المقطع"}</p>
          ${sheikh.length ? sheikh.map(([t, it]) => row(`#/s/${it.id}`, t, it.q, "")).join("") : `<p class="hv-empty">لم يطرح الشيخ إشكالاً مفهرساً هنا</p>`}
        </div>
      </div>

      <div class="hv-sec" id="hv-ev">
        <h3>الأدلة التي ذُكرت فيه</h3>
        <p class="hv-sub">من تفريغ هذا ${v[1] === "live" ? "البث" : "المقطع"} وحده. الآيات مطابقة لنص المصحف، ونصوص الكتاب المقدس لترجمة فاندايك</p>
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
      $("hv-evn").textContent = N(ev.length); $("hv-evw").textContent = `${word(ev.length, "dalil")} في التفريغ`;
      const q = ev.filter(e => e.y === "q"), b = ev.filter(e => e.y === "b"), o = ev.filter(e => e.y === "o");
      const ins = (e, title, text, cls) => `<a class="clip hv-ev ${cls}" href="${yt(vid, e.t)}" target="_blank" rel="noopener">
        <span class="ts">${SH.icon("play", "fill")}${SH.fmtTime(e.t)}</span><span class="t">${SH.esc(title)}</span>${text ? `<span class="x">${SH.esc(text)}</span>` : ""}</a>`;
      const block = (h, list) => list.length ? `<h3 style="font-size:15px;color:var(--muted);margin:16px 0 8px">${h} · ${N(list.length)}</h3>${list.join("")}` : "";
      $("hv-evl").innerHTML = ev.length ? `<div class="hv-grid"><div>${block("آيات", q.map(e => ins(e, `${e.s} · ${SH.T("verseNum")} ${N(e.a)}`, e.x, "q")))}</div>
        <div>${block("من الكتاب المقدس", b.map(e => ins(e, e.r, e.ok ? e.x : SH.T("unverifiedVerse"), "b")))}
        ${block("مصادر أخرى", o.map(e => ins(e, e.r, e.x, "o")))}</div></div>`
        : `<p class="hv-empty">لم يُستخرج من تفريغه دليل موثّق</p>`;
    });
  });

  /* ---------- #/harvest: indexed broadcasts, newest first ---------- */
  SH.routes.harvest = { tab: "tools", render(parts, params) {
    const kind = params.get("k") || "live";
    const $view = SH.view;
    $view.innerHTML = `<a class="back" href="#/tools">${SH.icon("back", "ic-dir")}${SH.T("tabTools")}</a>
      <div class="prose enter"><h1>${SH.T("hvTitle")}</h1>
      <p>كل بث فُهرس، من الأحدث إلى الأقدم. افتح أي بث لتجد فصوله جاهزة لوصف يوتيوب، وأبرز ما طُرح فيه، والأدلة التي ذُكرت، والمواضع التي تصلح مقاطع قصيرة</p></div>
      <div class="hv-filters" role="group" aria-label="النوع">
        ${[["live", "البثوث"], ["video", "المقاطع"], ["all", "الكل"]].map(([k, l]) =>
          `<a class="chip" href="#/harvest${k === "live" ? "" : "?k=" + k}" aria-pressed="${k === kind}">${l}</a>`).join("")}
      </div>
      <div class="toolbar"><span class="count" id="hv-count"></span></div>
      <div class="hv-list" id="hv-list"><p class="hv-empty">…</p></div>
      <div class="more"><button class="btn" type="button" id="hv-more" hidden>${SH.T("more")}</button></div>`;
    const counts = {}, bc = {};
    SH.DB.items.forEach(it => new Set(it.clips.map(c => c.v)).forEach(v => { counts[v] = (counts[v] || 0) + 1; if (it.b) bc[v] = (bc[v] || 0) + 1; }));
    harvest().then(h => {
      let rows = (h.list || []).filter(([v]) => SH.VIDS[v] && counts[v]);
      if (!rows.length) rows = Object.keys(counts).filter(v => SH.VIDS[v]).map(v => [v, "", ""]);  // no harvest.json yet
      if (kind !== "all") rows = rows.filter(([v]) => (SH.VIDS[v][1] === "live") === (kind === "live") && SH.VIDS[v][1] !== "short");
      document.getElementById("hv-count").textContent = `${SH.num(rows.length)} ${kind === "live" ? word(rows.length, "bath") : kind === "video" ? word(rows.length, "maqta") : SH.T("results")}`;
      let limit = 40;
      const draw = () => {
        document.getElementById("hv-list").innerHTML = rows.slice(0, limit).map(([v, d]) => {
          const x = SH.VIDS[v];
          return `<div class="vrow"><div class="t"><a href="#/v/${v}">${SH.esc(x[0])}</a>
            <div class="k">${SH.T(x[1])}${x[2] ? ` · ${SH.fmtTime(x[2])}` : ""}${d ? ` · ${ago(d)}` : ""}</div></div>
            <span class="n">${cnt(counts[v], "masala")}${bc[v] ? `<span class="meta"> · ${bc[v] === 1 ? "إشكال" : cnt(bc[v], "ishkal")} للشيخ</span>` : ""}</span></div>`;
        }).join("") || `<div class="empty">${SH.T("noResults")}</div>`;
        const more = document.getElementById("hv-more");
        more.hidden = rows.length <= limit;
      };
      document.getElementById("hv-more").onclick = () => { limit += 40; draw(); };
      draw();
    });
  } };
})();
