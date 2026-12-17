// An independent model of exercise_records() (supabase/stage171_exercise_records.sql), written from the rules and not from the SQL, so the two can
// disagree. Used by sql-check.mjs (against the database) and by scripts/headless/exercise-records.js (the phone's own sums).
// days: { 'YYYY-MM-DD': Exercise minutes } · opts: { from, today, goal, cycles: [{ start, end }] } (the athlete's cycles, as career_weeks() reads them;
// none: the weeks start on a Monday).
// Weeks: a day in a cycle's week (7 days from the cycle's start, the last cut at the cycle's end) is in that week; any other day is in a 7-day block laid
// on the weekday of the nearest cycle start at or before it (the first cycle's if none), cut short where the next cycle's week starts. Only a 7-day week
// that lies wholly inside the history is a week; a run is such weeks that reached the goal and touch.
'use strict';
const D = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const S = n => new Date(n * 86400000).toISOString().slice(0, 10);
const round = v => Math.round(v * 1000) / 1000;

function careerWeeks(cycles) {
  const out = [];
  (cycles || []).forEach(c => {
    const s = D(c.start), e = D(c.end), tot = Math.max(1, Math.round((e - s) / 7));
    for (let k = 1; k <= tot; k++) out.push({ wfrom: s + 7 * (k - 1), wto: Math.min(s + 7 * k - 1, e), cstart: s });
  });
  return out;
}
function records(days, o) {
  const goal = o.goal == null ? 150 : o.goal, today = D(o.today), through = today - 1, cw = careerWeeks(o.cycles);
  const firstDay = Object.keys(days).filter(d => days[d] > 0).sort()[0];
  const since = Math.min(Math.max(D(o.from), firstDay ? D(firstDay) : today), today);
  const dow = n => (((n + 3) % 7) + 7) % 7;   // 0 = Monday (1970-01-01 was a Thursday)
  const starts = cw.map(w => w.cstart);
  const bucket = d => {
    const inW = cw.filter(w => d >= w.wfrom && d <= w.wto).sort((a, b) => b.cstart - a.cstart || b.wfrom - a.wfrom)[0];
    let from;
    if (inW) from = inW.wfrom;
    else if (starts.length) { const prior = starts.filter(x => x <= d); const c = prior.length ? Math.max(...prior) : Math.min(...starts); from = c + Math.floor((d - c) / 7) * 7; }
    else from = d - dow(d);
    const nxt = cw.map(w => w.wfrom).filter(x => x > from);
    return { from, to: Math.min(from + 6, nxt.length ? Math.min(...nxt) - 1 : from + 6) };
  };
  const out = { since: S(since), through: S(through), cur: null, days: 0, life: 0, day: null, week: null, month: null, qual: 0, weeks: 0, months: 0, wk: [], run: null, run_now: 0 };
  const cb = bucket(today);
  out.cur = { from: S(cb.from), to: S(cb.to) };
  if (through < since) return out;
  const v = n => Number(days[S(n)] || 0);
  const wk = {}, mo = {};
  for (let n = since; n <= through; n++) {
    out.days++; out.life += v(n);
    const b = bucket(n), ms = D(S(n).slice(0, 8) + '01');
    (wk[b.from] = wk[b.from] || { v: 0, to: b.to }).v += v(n); mo[ms] = (mo[ms] || 0) + v(n);
  }
  out.life = round(out.life);
  let bd = null;
  for (let n = since; n <= through; n++) if (v(n) > 0 && (!bd || v(n) > bd.v)) bd = { d: S(n), v: round(v(n)) };
  out.day = bd;
  const ws = Object.keys(wk).map(Number).filter(w => w >= since && wk[w].to - w === 6 && wk[w].to <= through).sort((a, b) => a - b);
  const monthEnd = ms => { const d = new Date(ms * 86400000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) / 86400000; };
  const ms = Object.keys(mo).map(Number).filter(m => m >= since && monthEnd(m) <= through).sort((a, b) => a - b);
  out.weeks = ws.length; out.months = ms.length;
  out.wk = ws.slice(-16).map(w => ({ d: S(w), v: round(wk[w].v) }));
  let bw = null; ws.forEach(w => { if (wk[w].v > 0 && (!bw || wk[w].v > bw.v)) bw = { d: S(w), v: round(wk[w].v), n: ws.length }; }); out.week = bw;
  let bm = null; ms.forEach(m => { if (mo[m] > 0 && (!bm || mo[m] > bm.v)) bm = { d: S(m), v: round(mo[m]), n: ms.length }; }); out.month = bm;
  const runs = []; let cur = null, prev = null;
  ws.forEach(w => {
    if (wk[w].v >= goal) {
      out.qual++;
      if (cur && prev && wk[prev].to + 1 === w) { cur.n++; cur.last = w; } else { cur = { n: 1, first: w, last: w }; runs.push(cur); }
    } else cur = null;
    prev = w;
  });
  const br = runs.reduce((a, r) => (!a || r.n > a.n ? r : a), null);
  out.run = br ? { n: br.n, from: S(br.first), to: S(wk[br.last].to) } : null;
  const ending = runs.find(r => wk[r.last].to === cb.from - 1);
  out.run_now = ending ? ending.n : 0;
  return out;
}
module.exports = { records, D, S, careerWeeks };
