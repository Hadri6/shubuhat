/* features/quote.js: pure matching behind the quote checker (no DOM, also loaded by node in scripts/test_quote.js).
   SHQ.corpus(verses)            verses = [[key, text], ...] in reading order -> searchable corpus
   SHQ.find(text, corpora, opt)  -> [{key range, words with status, diffs, ...}] best passages quoted in the text
   A word matches when its normalised letters are equal; spelling variants of the mushaf count as equal only for text
   pasted in Uthmani script. Everything else that differs is reported, never silently accepted. */
(root => {
"use strict";
const MARKS = /[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640\u200c-\u200f\u202a-\u202e\ufeff]/g;
const letters = w => w.replace(/\u0670/g, "ا").replace(MARKS, "").replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "").replace(/[^\u0621-\u064a]/g, "");
const bones = n => n.replace(/[اوي]/g, "") || n;

/* words of a text; "يا" joins the next word, as the mushaf writes it */
function words(text) {
  const out = [];
  for (const raw of String(text).replace(/ﷺ|ﷻ/g, " ").split(/[\s،,.;؛:؟?!"“”«»()\[\]{}﴿﴾…'‘’*|/\\–—_-]+/)) {
    const n = letters(raw);
    if (!n) continue;
    const last = out[out.length - 1];
    if (last && last.open) { last.raw += " " + raw; last.n += n; last.k = bones(last.n); last.open = false; continue; }
    out.push({ raw, n, k: bones(n), open: n === "يا" || n === "ويا" });
  }
  return out;
}
/* display words of a verse: punctuation and pause marks stay with the word before them */
function shown(text) {
  const out = [];
  for (const raw of String(text).split(/\s+/)) {
    const n = letters(raw), last = out[out.length - 1];
    if (!n) { if (last) last.raw += " " + raw; continue; }
    if (last && last.open) { last.raw += " " + raw; last.n += n; last.k = bones(last.n); last.open = false; continue; }
    out.push({ raw, n, k: bones(n), open: n === "يا" || n === "ويا" });
  }
  return out;
}

function corpus(verses, id) {
  const n = [], k = [], at = [], vs = [], post = new Map();
  verses.forEach(([key, text], i) => {
    const w = shown(text), from = n.length;
    for (const x of w) {
      const p = n.length;
      n.push(x.n); k.push(x.k); at.push(i);
      const l = post.get(x.k); l ? l.push(p) : post.set(x.k, [p]);
    }
    vs.push({ key, text, from, to: n.length });
  });
  return { id, n, k, at, vs, post, idf: key => Math.log(n.length / ((post.get(key) || [1]).length)) };
}

function near(a, b) {   // one letter apart (two for long words)
  const max = Math.max(a.length, b.length), lim = max >= 8 ? 2 : max >= 4 ? 1 : 0;
  if (!lim || Math.abs(a.length - b.length) > lim) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= lim;
}
const same = (q, n, k, uth) => q.n === n || (uth && q.k === k);
const sim = (q, n, k, uth) => same(q, n, k, uth) ? 1 : (q.k === k && k.length > 1) || near(q.n, n) ? 0.6 : 0;

/* local alignment of q[a..b) with corpus positions [c..d) */
function align(q, a, b, C, c, d, uth) {
  const R = b - a, W = d - c, S = new Float32Array((R + 1) * (W + 1)), F = new Uint8Array((R + 1) * (W + 1));
  let best = 0, bi = 0, bj = 0;
  for (let i = 1; i <= R; i++) for (let j = 1; j <= W; j++) {
    const s = sim(q[a + i - 1], C.n[c + j - 1], C.k[c + j - 1], uth), o = i * (W + 1) + j;
    const m = S[o - W - 2] + (s || -0.7), u = S[o - W - 1] - 0.55, l = S[o - 1] - 0.55;
    let v = 0, f = 0;
    if (m > v) { v = m; f = 1; }
    if (u > v) { v = u; f = 2; }
    if (l > v) { v = l; f = 3; }
    S[o] = v; F[o] = f;
    if (v > best) { best = v; bi = i; bj = j; }
  }
  const ops = [];
  for (let i = bi, j = bj; ;) {
    const f = F[i * (W + 1) + j];
    if (!f) break;
    if (f === 1) { ops.push([a + i - 1, c + j - 1]); i--; j--; } else if (f === 2) { ops.push([a + i - 1, -1]); i--; } else { ops.push([-1, c + j - 1]); j--; }
  }
  return ops.length ? { score: best, ops: ops.reverse() } : null;
}

/* every passage of the corpus that part of the text seems to quote */
function candidates(q, C, uth) {
  const diag = new Map(), N = q.length;
  for (let i = 0; i < N; i++) {
    const l = C.post.get(q[i].k);
    if (!l || (l.length > 4000 && N > 6)) continue;
    const w = C.idf(q[i].k);
    for (const p of l) {
      const g = Math.floor((p - i + N) / 6);
      let e = diag.get(g); if (!e) diag.set(g, e = []);
      e.push(i, p, w);
    }
  }
  const runs = [];
  for (const [g, e] of diag) {
    const o = diag.get(g + 1), all = [];
    for (const src of o ? [e, o] : [e]) for (let x = 0; x < src.length; x += 3) all.push([src[x], src[x + 1], src[x + 2]]);
    if (all.length < Math.min(2, N)) continue;
    all.sort((x, y) => x[0] - y[0]);
    let cur = null;
    for (const [i, p, w] of all) {
      if (!cur || i - cur.b > 8) { cur = { a: i, b: i, lo: p, hi: p, w: 0 }; runs.push(cur); }
      if (i !== cur.b || !cur.w) cur.w += w;
      cur.b = i; cur.lo = Math.min(cur.lo, p); cur.hi = Math.max(cur.hi, p);
    }
  }
  runs.sort((x, y) => y.w - x.w);
  const out = [], seen = new Set();
  for (const r of runs.slice(0, 60)) {
    const al = align(q, Math.max(0, r.a - 8), Math.min(N, r.b + 9), C, Math.max(0, r.lo - 10), Math.min(C.n.length, r.hi + 11), uth);
    if (!al) continue;
    const m = measure(q, C, al.ops, uth);
    const id = m.c0 + ":" + m.c1 + ":" + m.q0;
    if (seen.has(id)) continue;
    seen.add(id); out.push(m);
  }
  return out;
}
function measure(q, C, ops, uth) {
  let hit = 0, exact = 0, w = 0, q0 = -1, q1 = -1, c0 = -1, c1 = -1;
  for (const [i, p] of ops) {
    if (i >= 0) { if (q0 < 0) q0 = i; q1 = i; }
    if (p >= 0) { if (c0 < 0) c0 = p; c1 = p; }
    if (i >= 0 && p >= 0) {
      const s = sim(q[i], C.n[p], C.k[p], uth);
      if (s) { hit++; w += s * C.idf(C.k[p]); if (s === 1) exact++; }
    }
  }
  return { C, ops, hit, exact, w, q0, q1, c0, c1, dense: hit / ops.length };
}

/* a quotation with words skipped in the middle comes back as two passages of one place: join them */
function join(list, q, uth) {
  for (let x = 0; x < list.length; x++) for (let y = 0; y < list.length; y++) {
    const A = list[x], B = list[y];
    if (x === y || A.C !== B.C) continue;
    const gq = B.q0 - A.q1 - 1, gc = B.c0 - A.c1 - 1;
    if (gq < 0 || gq > 3 || gc < 0 || gc > 60) continue;
    const mid = [];
    for (let i = A.q1 + 1; i < B.q0; i++) mid.push([i, -1]);
    for (let p = A.c1 + 1; p < B.c0; p++) mid.push([-1, p]);
    const J = measure(q, A.C, [...A.ops, ...mid, ...B.ops], uth);
    J.dense = Math.min(A.dense, B.dense); J.also = [];
    list = list.filter(z => z !== A && z !== B); list.push(J);
    return join(list, q, uth);
  }
  return list;
}

function find(text, corpora, opt = {}) {
  const q = words(text).slice(0, 500), N = q.length;
  if (!N) return { q, hits: [] };
  const uth = /[\u0671\u0670\u06e1\u06d6-\u06db]/.test(text);
  let all = [];
  for (const C of corpora) all.push(...candidates(q, C, uth));
  const short = N <= 25;
  all = all.filter(m => {
    const cover = m.hit / N;
    if (N <= 3) return m.exact >= Math.min(2, N) && m.exact === N && m.dense === 1;
    if (m.hit < 3 || m.dense < 0.55) return false;
    if (short && cover >= 0.6) return m.w >= 12;
    return m.exact >= 3 && m.hit >= 4 && m.w >= (m.dense >= 0.9 ? 24 : 30);
  });
  const rank = m => m.w + m.exact * 0.5 - (m.ops.length - m.hit) * 1.5;
  all.sort((a, b) => rank(b) - rank(a));
  const pick = [];
  for (const m of all) {
    const o = pick.find(p => m.q0 <= p.q1 && m.q1 >= p.q0);
    if (!o) { if (pick.length < (opt.max || 6)) { m.also = []; pick.push(m); } continue; }
    // the same words elsewhere in the text: named under the first one
    if (m.hit === o.hit && m.exact === o.exact && m.q0 === o.q0 && m.q1 === o.q1 && o.also.length < 8) {
      const key = m.C.vs[m.C.at[m.c0]].key, own = o.C.vs[o.C.at[o.c0]].key;
      if (key !== own && !o.also.includes(key)) o.also.push(key);
    }
  }
  return { q, uth, hits: join(pick, q, uth).sort((a, b) => a.q0 - b.q0).map(m => describe(m, q, uth)) };
}

/* what the page shows: verses with a state per word, and the list of differences */
function describe(m, q, uth) {
  const C = m.C, v0 = C.at[m.c0], v1 = C.at[m.c1], state = new Map(), diffs = [];
  let run = null;
  const flush = () => { if (run) { diffs.push(run); run = null; } };
  for (const [i, p] of m.ops) {
    const ok = i >= 0 && p >= 0 && same(q[i], C.n[p], C.k[p], uth);
    if (p >= 0) state.set(p, ok ? "ok" : i >= 0 ? "alt" : "gap");
    if (ok) { flush(); continue; }
    if (!run) run = { wrote: [], text: [] };
    if (i >= 0) run.wrote.push(q[i].raw);
    if (p >= 0) run.text.push(p);
  }
  flush();
  const verses = [];
  for (let v = v0; v <= v1; v++) {
    const V = C.vs[v], w = shown(V.text);
    verses.push({ key: V.key, index: v, words: w.map((x, j) => ({ raw: x.raw, n: x.n, k: x.k, s: state.get(V.from + j) || "out" })) });
  }
  const raw = p => { const V = C.vs[C.at[p]]; return shown(V.text)[p - V.from].raw.replace(/[،,.;؛:؟?!"«»()۔]+$/g, ""); };
  return {
    corpus: C.id, keys: verses.map(v => v.key), verses, also: m.also || [], q0: m.q0, q1: m.q1, hit: m.hit, exact: m.exact, w: m.w,
    diffs: diffs.map(d => ({ wrote: d.wrote.join(" "), text: d.text.map(raw).join(" ") })),
    before: m.c0 - C.vs[v0].from, after: C.vs[v1].to - m.c1 - 1,
  };
}

/* words of the simple text -> words of the Uthmani text of the same verse (null when they cannot be paired) */
function pair(simple, uthmani) {
  const a = shown(simple), b = shown(uthmani), map = [];
  let j = 0;
  for (let i = 0; i < a.length; j++) {
    if (j >= b.length) return null;
    if (a[i].k === b[j].k || bones(a[i].n) === bones(b[j].n)) { map[i++] = j; continue; }
    let s = "", e = i;
    while (e < a.length && bones(s).length < b[j].k.length) s += a[e++].n;
    if (e - i > 1 && bones(s) === b[j].k) { while (i < e) map[i++] = j; continue; }
    if (a.length - i === b.length - j) { map[i++] = j; continue; }
    return null;
  }
  return j === b.length ? { map, words: b } : null;
}
root.SHQ = { words, shown, corpus, find, pair, letters };
if (typeof module !== "undefined") module.exports = root.SHQ;
})(typeof window !== "undefined" ? window : globalThis);
