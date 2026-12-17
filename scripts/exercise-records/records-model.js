// An independent model of exercise_records() (supabase/stage171_exercise_records.sql), written from the rules and not from the SQL, so the two can
// disagree. Used by sql-check.mjs (against the database) and by scripts/headless/exercise-records.js (the phone's own sums).
// days: { 'YYYY-MM-DD': Exercise minutes } · opts: { from, today, goal, anchorDow (0 = Monday … 6 = Sunday: the weekday the training weeks start on) }
'use strict';
const D = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const S = n => new Date(n * 86400000).toISOString().slice(0, 10);
const round = v => Math.round(v * 1000) / 1000;

function records(days, o) {
  const goal = o.goal == null ? 150 : o.goal, today = D(o.today), through = today - 1;
  const firstDay = Object.keys(days).filter(d => days[d] > 0).sort()[0];
  const since = Math.max(D(o.from), firstDay ? D(firstDay) : today);
  const dow = n => (((n + 3) % 7) + 7) % 7;                 // 0 = Monday (1970-01-01 was a Thursday)
  const thisWk = today - (((dow(today) - o.anchorDow) % 7) + 7) % 7;
  const out = { since: S(since), through: S(through), anchor: S(thisWk), days: 0, life: 0, day: null, week: null, month: null, qual: 0, weeks: 0, months: 0, run: null, run_now: 0 };
  if (through < since) return out;
  const v = n => Number(days[S(n)] || 0);
  const wk = {}, mo = {};
  for (let n = since; n <= through; n++) {
    out.days++; out.life += v(n);
    const w = thisWk + Math.floor((n - thisWk) / 7) * 7, ms = D(S(n).slice(0, 8) + '01');
    wk[w] = (wk[w] || 0) + v(n); mo[ms] = (mo[ms] || 0) + v(n);
  }
  out.life = round(out.life);
  let bd = null;
  for (let n = since; n <= through; n++) if (v(n) > 0 && (!bd || v(n) > bd.v)) bd = { d: S(n), v: round(v(n)) };
  out.day = bd;
  const ws = Object.keys(wk).map(Number).filter(w => w >= since && w + 6 <= through).sort((a, b) => a - b);
  const monthEnd = ms => { const d = new Date(ms * 86400000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) / 86400000; };
  const ms = Object.keys(mo).map(Number).filter(m => m >= since && monthEnd(m) <= through).sort((a, b) => a - b);
  out.weeks = ws.length; out.months = ms.length;
  let bw = null; ws.forEach(w => { if (wk[w] > 0 && (!bw || wk[w] > bw.v)) bw = { d: S(w), v: round(wk[w]), n: ws.length }; }); out.week = bw;
  let bm = null; ms.forEach(m => { if (mo[m] > 0 && (!bm || mo[m] > bm.v)) bm = { d: S(m), v: round(mo[m]), n: ms.length }; }); out.month = bm;
  let runs = [], cur = null;
  ws.forEach(w => {
    if (wk[w] >= goal) { out.qual++; if (cur && cur.last === w - 7) { cur.n++; cur.last = w; } else { cur = { n: 1, first: w, last: w }; runs.push(cur); } } else cur = null;
  });
  const br = runs.reduce((a, r) => (!a || r.n > a.n ? r : a), null);
  out.run = br ? { n: br.n, from: S(br.first), to: S(br.last + 6) } : null;
  const ending = runs.find(r => r.last + 6 === thisWk - 1);
  out.run_now = ending ? ending.n : 0;
  return out;
}
module.exports = { records, D, S };
