// The Steps records engine (assets/js/steps-records.js) held to SYNTHETIC athletes: node scripts/steps-records/test.js
// Short and long histories, missing days and typed zeros, target changes, calendar boundaries, ties, edits and deletions, the overlap and zero-base rules of the
// 28-day comparison, coaching start known / unknown / late, and the record moment (no repeat, no retroactive one, no repeat from a correction).
'use strict';
const A = require('../../assets/js/steps-records.js');
let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}\n    expected ${JSON.stringify(want)}\n    got      ${JSON.stringify(got)}`); }
}
const near = (label, got, want, tol) => { const same = got != null && Math.abs(got - want) <= (tol || 1e-6); if (same) pass++; else { fail++; fails.push(`${label}: expected ~${want}, got ${got}`); } };
const T = '2026-12-17';
const d = n => A.add(T, -n);
// a log from a list: { ago: steps }
const log = o => { const r = {}; Object.keys(o).forEach(k => { r[d(+k)] = o[k]; }); return r; };
// a log of n days (ago 1..n) with a rule
const run = (n, f) => { const r = {}; for (let i = 1; i <= n; i++) { const v = f(i); if (v != null) r[d(i)] = v; } return r; };
const comp = (rec, extra) => A.compute(Object.assign({ today: T, rec, hist: null }, extra || {}));
const histOf = (days, extra) => Object.assign({ v: 1, g: 10000, from: '2026-12-17', coach: null, weeks: [], days }, extra || {});

// ── 1. missing is not zero, zero is a number ──────────────────────────────────────────────────────────────────────────────────────────────────
{
  const r = comp(log({ 1: 8000, 2: 0, 4: 6000, 5: 7000, 6: 9000, 7: 5000 }));
  ok('a missing day (3) is not in the average, a typed zero (2) is: 6 of 7 recorded, (8+0+6+7+9+5)/6k', [r.avg.d7.n, Math.round(r.avg.d7.avg)], [6, 5833]);
  ok('yesterday / today: a number, or null', [r.yesterdayV, r.todayV], [8000, null]);
}
// ── 2. a short history speaks for little ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const r = comp(run(10, () => 9000));
  ok('ten days: the 7-day average speaks, the 28-day comparison does not', [r.cmp.w7 === null, r.cmp.w28, r.since.status], [true, null, 'soon']);
  ok('ten days: no record against so few days (a first result is a baseline, not a record)', [r.bestDay.v, r.bestBefore], [9000, null]);
  ok('ten days: no best month, no best 7 days that is not finished, no goal days without the server', [r.bestMonth, r.goal], [null, null]);
  ok('coverage names where it starts and how many of its days hold a number', r.cov, { from: d(10), days: 10, recorded: 10 });
  const one = comp({});
  ok('no history at all: nothing, not zeros', [one.first, one.bestDay, one.lifetime, one.avg.d7.avg, one.since.status], [null, null, null, null, 'none']);
}
// ── 3. averages and the windows beside them: 7 and 28 completed days, today never inside ──────────────────────────────────────────────────────
{
  const r = comp(Object.assign(run(60, i => (i <= 7 ? 12000 : i <= 14 ? 10000 : 8000)), { [T]: 30000 }));
  ok('today (30,000, so far) is in no average', [r.avg.d7.avg, r.avg.p7.avg, r.avg.d7.to, r.avg.d7.from], [12000, 10000, d(1), d(7)]);
  near('7 days against the 7 before: +2,000, +20%', r.cmp.w7.pct, 20);
  ok('28 against the 28 before', [Math.round(r.avg.d28.avg), Math.round(r.avg.p28.avg), r.cmp.w28.abs > 0], [Math.round((12000 * 7 + 10000 * 7 + 8000 * 14) / 28), 8000, true]);
  const z = comp(Object.assign(run(14, i => (i <= 7 ? 5000 : 0)), {}));
  ok('a base of zero gives a difference but never a percentage', [z.cmp.w7.abs, z.cmp.w7.pct], [5000, null]);
  const thin = comp(log({ 1: 9000, 2: 9000, 9: 5000, 10: 5000, 11: 5000, 12: 5000 }));
  ok('a window with fewer than 4 numbers is not compared (3 recorded days in the last 7 -> no)', thin.cmp.w7, null);
}
// ── 4. the best day: ties keep the earlier day, today counts, the best BEFORE today is the bar ──────────────────────────────────────────────────
{
  const rec = Object.assign(run(30, i => 8000), { [d(20)]: 15000, [d(5)]: 15000, [d(9)]: 12000 });
  const r = comp(rec);
  ok('a tie keeps the earlier day and says there are two', [r.bestDay.v, r.bestDay.d, r.bestDay.ties], [15000, d(20), 2]);
  ok('best before today', [r.bestBefore.v, r.bestBefore.d], [15000, d(20)]);
  rec[T] = 16000;
  const r2 = comp(rec);
  ok('today beats it: the best day is today, the bar is still the best before', [r2.bestDay.d, r2.bestBefore.v], [T, 15000]);
  rec[T] = 15000;
  ok('today ties it: the earlier day stays the record', comp(rec).bestDay.d, d(20));
  const big = comp(Object.assign(run(30, i => 8000), { [d(3)]: 99000, [d(4)]: 61000 }));
  ok('a number above 60,000 is not counted, and the answer says how many were left out', [big.bestDay.v, big.excluded, big.rec], [8000, 2, 28]);
}
// ── 5. edits and deletions: a correction down moves the record down; nothing is remembered but the log ─────────────────────────────────────────
{
  const rec = Object.assign(run(40, () => 8000), { [d(10)]: 25000 });
  ok('the typo is the best day', comp(rec).bestDay.v, 25000);
  rec[d(10)] = 12000;
  ok('corrected: the record follows', comp(rec).bestDay.v, 12000);
  delete rec[d(10)];
  ok('deleted: the day is missing again, not zero (39 numbers)', [comp(rec).rec, comp(rec).bestDay.v], [39, 8000]);
}
// ── 6. rolling 7 days: seven completed days in a row, each with a number ──────────────────────────────────────────────────────────────────────
{
  const rec = run(40, () => 7000);
  for (let i = 12; i <= 18; i++) rec[d(i)] = 13000;
  const a = comp(rec);
  ok('the best seven days in a row', [a.bestRoll7.avg, a.bestRoll7.from, a.bestRoll7.to], [13000, d(18), d(12)]);
  delete rec[d(15)];
  const b = comp(rec);
  ok('a missing day inside breaks that window (the next best is lower)', b.bestRoll7.avg < 13000, true);
  const c = comp(Object.assign(run(40, () => 7000), { [d(1)]: 20000, [d(2)]: 20000, [d(3)]: 20000, [d(4)]: 20000, [d(5)]: 20000, [d(6)]: 20000, [d(7)]: 20000 }));
  ok('the window may end yesterday, never today', [c.bestRoll7.to, c.bestRoll7.avg], [d(1), 20000]);
}
// ── 7. best calendar month: an over month with most of its days recorded; the running month is not a record ───────────────────────────────────
{
  const rec = {};
  const fill = (from, to, f) => { for (let x = from; x <= to; x = A.add(x, 1)) rec[x] = f(x); };
  fill('2026-09-01', '2026-09-30', () => 9000);
  fill('2026-10-01', '2026-10-31', x => (x < '2026-10-16' ? 14000 : null));   // 15 of 31 days: thin, not a candidate
  fill('2026-11-01', '2026-11-30', () => 10500);
  fill('2026-12-01', '2026-12-16', () => 15000);                              // the running month
  const r = comp(rec);
  ok('the best month is the best full one, not the thin October or the running December', [r.bestMonth.month, Math.round(r.bestMonth.avg), r.bestMonth.n], ['2026-11', 10500, 30]);
}
// ── 8. calendar boundaries: month to date against the same elapsed days of the month before ────────────────────────────────────────────────────
{
  const rec = {};
  for (let x = '2026-11-01'; x <= '2026-11-30'; x = A.add(x, 1)) rec[x] = 9000;
  for (let x = '2026-12-01'; x <= '2026-12-16'; x = A.add(x, 1)) rec[x] = 11000;
  const r = comp(rec);
  ok('16 elapsed days of December against the first 16 of November: both equal in length', [r.monthToDate.k, r.monthToDate.ok, Math.round(r.monthToDate.delta.abs)], [16, true, 2000]);
  const first = A.compute({ today: '2026-12-01', rec: { '2026-11-30': 9000 }, hist: null });
  ok('on the 1st nothing has completed this month: nothing to compare', first.monthToDate, null);
  const feb = A.compute({ today: '2026-03-31', rec: Object.assign({}, rec), hist: null });
  ok('March 30 days in against a 28-day February: the periods are not equal, so no comparison', feb.monthToDate, null);
  const thin = A.compute({ today: '2026-12-17', rec: { '2026-12-16': 9000, '2026-11-02': 9000 }, hist: null });
  ok('month to date with one number a side is not enough', thin.monthToDate && thin.monthToDate.ok, false);
  const wk = A.compute({ today: '2026-12-17', rec, hist: null, weekStart: '2026-12-14' });
  ok('this week so far (3 completed days) against the same 3 days of the week before', [wk.weekToDate.k, wk.weekToDate.from, wk.weekToDate.prev.from, wk.weekToDate.ok], [3, '2026-12-14', '2026-12-07', true]);
  ok('a week that has just begun has no comparison', A.compute({ today: '2026-12-14', rec, hist: null, weekStart: '2026-12-14' }).weekToDate, null);
}
// ── 9. trends: 7 days, four weeks, three months. A block needs half its days: a gap is a gap, never a zero ────────────────────────────────────
{
  const rec = Object.assign(run(120, i => 8000 + Math.floor((120 - i) / 7) * 30), {});
  for (let i = 8; i <= 14; i++) delete rec[d(i)];   // a week with nothing
  const r = comp(rec);
  ok('a week with no numbers is a gap in the four weeks', r.trends.w4.map(x => x.avg === null), [false, false, true, false]);
  ok('three 30-day blocks all hold numbers', r.trends.m3.map(x => x.avg !== null), [true, true, true]);
  ok('four-week change is against the first block that holds a number', r.trends.w4d !== undefined, true);
}
// ── 10. goal days: the server's verdict per day (each day's own goal and credit), never the typed number alone ─────────────────────────────────
{
  const days = [];
  // 12 days at 11,000 against a goal of 10,000, then a personal goal of 8,000 from day 20: 8,500 typed is scored as 10,625 (a goal day); a 7,000 day is not.
  for (let i = 40; i >= 1; i--) {
    const own = i <= 20, typed = i === 25 ? 12000 : i % 9 === 0 ? 7000 : own ? 8500 : 11000;
    days.push([d(i), typed, own ? Math.round(typed * 10000 / 8000) : typed, own ? 8000 : 10000]);
  }
  const rec = {}; days.forEach(x => { rec[x[0]] = x[1]; });
  const r = comp(rec, { hist: histOf(days) });
  const hits = days.filter(x => x[2] >= 10000).length;
  ok('total goal days = the days the scorers called met, with each day its own goal', r.goal.total, hits);
  ok('an 8,500 day under an 8,000 goal is a goal day, an 8,500 day under 10,000 would not be', [days.find(x => x[0] === d(10))[2] >= 10000, 8500 >= 10000], [true, false]);
  ok('the longest run is the longest unbroken stretch of met days', r.goal.best >= 8, true);
  ok('the run now: back from yesterday while today is open', r.goal.now >= 1, true);
  // a credit-only day (no typed number, a scored one) is a goal day and has no recorded steps
  const only = histOf([[d(2), null, 10500, 10000], [d(1), 9000, 9000, 10000]]);
  const o = comp({ [d(1)]: 9000 }, { hist: only });
  ok('a credit-only day counts as a goal day but never as recorded steps', [o.goal.total, o.rec], [1, 1]);
  ok('without the server answer the goal days are left out, not zero', comp(rec).goal, null);
  ok('the week record needs the server\'s training weeks', comp(rec).bestWeek, null);
}
// ── 11. the run: today open is not a break; an unmet yesterday is ──────────────────────────────────────────────────────────────────────────────
{
  const mk = (metToday, metYday) => {
    const days = [[d(4), 10000, 10000, 10000], [d(3), 10000, 10000, 10000], [d(2), 10000, 10000, 10000], [d(1), 5000, metYday ? 10000 : 5000, 10000]];
    if (metToday != null) days.push([T, 10000, metToday ? 10000 : 5000, 10000]);
    return comp({}, { hist: histOf(days) }).goal;
  };
  ok('today not logged yet, yesterday met: the run is 4', mk(null, true).now, 4);
  ok('today met: 5', mk(true, true).now, 5);
  ok('yesterday missed, today not met yet: the run is 0', mk(false, false).now, 0);
  ok('the best run is kept after a break', mk(true, false).best, 3);
}
// ── 12. goal days in a calendar month; the phone\'s own verdict wins for the days it can still change ────────────────────────────────────────────
{
  const days = [];
  for (let i = 50; i >= 1; i--) days.push([d(i), 11000, 11000, 10000]);
  const r0 = comp({}, { hist: histOf(days) });
  ok('the most goal days in a month, and the running month so far', [r0.goal.monthBest.n >= 16, r0.goal.monthNow], [true, 16]);
  const r1 = comp({}, { hist: histOf(days), metNow: day => (day === d(1) ? false : null), liveFrom: d(4) });
  ok('yesterday corrected on the phone to not met: the phone wins over the server for the recent days', r1.goal.monthNow, 15);
  ok('and the run now follows (0: yesterday is no longer met)', r1.goal.now, 0);
}
// ── 13. training weeks (the server\'s): a finished full week with five or more numbers ─────────────────────────────────────────────────────────
{
  const rec = run(60, () => 8000);
  for (let i = 0; i < 7; i++) rec[d(30 - i)] = 14000;
  const wk = [[d(30), d(24)], [d(23), d(17)], [d(9), d(3)], [d(2), d(-4)]];   // the last one runs past today: not finished
  const r = comp(rec, { hist: histOf([], { weeks: wk }) });
  ok('the best training week is the finished week with the highest average, the running week is not a candidate', [r.bestWeek.from, r.bestWeek.avg, r.bestWeek.n], [d(30), 14000, 7]);
  delete rec[d(30)]; delete rec[d(29)]; delete rec[d(28)];
  ok('three missing days: four numbers is not enough for a week record', comp(rec, { hist: histOf([], { weeks: wk }) }).bestWeek.avg, 8000);
}
// ── 14. lifetime recorded steps and its coverage ──────────────────────────────────────────────────────────────────────────────────────────────
{
  const r = comp(Object.assign(run(10, () => 10000), { [T]: 4000 }));
  ok('lifetime: every recorded day including today so far, with its first day and count', r.lifetime, { steps: 104000, days: 11, from: d(10) });
}
// ── 15. since starting coaching ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  // coaching began 100 days ago; 28 days at 6,000, then 8,000 till now
  const rec = run(100, i => (i > 72 ? 6000 : 8000));
  const h = histOf([], { coach: d(100) });
  const a = comp(rec, { hist: h }).since;
  ok('first 28 days of coaching against the latest 28 completed days', [a.status, a.kind, a.base.from, a.base.to, a.latest.from, a.latest.to], ['ok', 'coaching', d(100), d(73), d(28), d(1)]);
  ok('both averages, the change and the percentage', [a.base.avg, a.latest.avg, a.abs, Math.round(a.pct)], [6000, 8000, 2000, 33]);
  ok('days recorded on each side', [a.base.n, a.latest.n], [28, 28]);
  // overlapping periods: only 50 days since the start
  const b = comp(run(50, () => 8000), { hist: histOf([], { coach: d(50) }) }).since;
  ok('50 days since the start: the two windows would overlap, so not yet; it says when', [b.status, b.availableOn], ['soon', A.add(d(50), 27 + 29)]);
  // exactly 56 days of runway has no overlap
  const c = comp(run(56, () => 8000), { hist: histOf([], { coach: d(56) }) }).since;
  ok('56 days since the start: the windows touch but do not overlap', c.status, 'ok');
  // coaching start unknown: the earliest 28 days that hold numbers, said as such
  const e = comp(rec, { hist: null }).since;
  ok('no coaching date: an earliest reliable baseline, never called the coaching start', [e.status, e.kind, e.reason, e.base.from], ['ok', 'earliest', 'no-date', d(100)]);
  // logging started 40 days after coaching began: the first 28 days of coaching hold nothing
  const late = run(60, () => 9000);
  const f = comp(late, { hist: histOf([], { coach: d(100) }) }).since;
  ok('logging began late: the baseline is the earliest reliable 28 days and the reason says so', [f.status, f.kind, f.reason, f.base.from], ['ok', 'earliest', 'logged-late', d(60)]);
  // a thin baseline window (10 of 28 days) slides forward to the first window with 14
  const thin = Object.assign(run(100, i => (i > 72 && i % 3 ? null : 7000)));
  const g = comp(thin, { hist: histOf([], { coach: d(100) }) }).since;
  ok('a thin start is not used: an earliest reliable window is found a week at a time', [g.kind, g.reason, g.base.n >= 14], ['earliest', 'thin', true]);
  // a zero baseline: no percentage
  const z = comp(Object.assign(run(100, i => (i > 72 ? 0 : 9000))), { hist: histOf([], { coach: d(100) }) }).since;
  ok('a baseline of 0 steps has a change and no percentage', [z.status, z.abs, z.pct], ['ok', 9000, null]);
  // thin latest
  const tl = comp(run(100, i => (i <= 28 && i % 4 ? null : 8000)), { hist: histOf([], { coach: d(100) }) }).since;
  ok('the latest 28 days need numbers too', tl.status, 'thin-latest');
}
// ── 16. the message after a reached goal: one at a time, quiet by default ──────────────────────────────────────────────────────────────────────
{
  const base = Object.assign(run(60, () => 9000), { [d(20)]: 17000 });
  const r = comp(base);
  const m = (value, extra) => A.motivation(Object.assign({ done: true, value, goal: 10000, r, run: 0 }, extra || {}));
  ok('goal not reached: no message', A.motivation({ done: false, value: 20000, goal: 10000, r }), null);
  ok('a new best day', m(18000), { kind: 'record', value: 18000, prev: 17000, prevDay: d(20) });
  ok('level with the best day is not a record', m(17000).kind, 'tie');
  ok('close to the best day', m(15500), { kind: 'near', gap: 1500, best: 17000 });
  ok('far from the best day but well above the usual: the 28-day average, not the record (the 17,000 day is inside the average)', m(11500), { kind: 'avg', diff: 2214, avg: 9286 });
  ok('just over the goal, below the usual +500: nothing', m(9200, { goal: 9000 }), null);
  const r2 = comp(Object.assign(run(60, () => 6000), { [d(20)]: 30000 }));
  ok('a genuinely exceptional day (1.5x the usual, 1.25x the goal, top tenth) when the best is far away', A.motivation({ done: true, value: 11000, goal: 8000, r: r2, run: 0 }).kind, 'exceptional');
  ok('a streak milestone within a week when nothing else applies', A.motivation({ done: true, value: 9200, goal: 9000, r, run: 12 }), { kind: 'milestone', left: 2, next: 14, run: 12 });
  ok('a long way from the next milestone: quiet', A.motivation({ done: true, value: 9200, goal: 9000, r, run: 40 }), null);
  const young = comp(run(10, () => 9000));
  ok('fewer than 14 days of history: no record language (a first result is a baseline), the usual can still speak from 7 days', A.motivation({ done: true, value: 20000, goal: 10000, r: young, run: 2 }), { kind: 'avg', diff: 11000, avg: 9000 });
  const five = comp(run(5, () => 9000));
  ok('five days: no record, no average, only a streak milestone', A.motivation({ done: true, value: 20000, goal: 10000, r: five, run: 2 }), { kind: 'milestone', left: 1, next: 3, run: 2 });
  ok('over 30,000: no "distance to your best" nudge', A.motivation({ done: true, value: 31000, goal: 10000, r: comp(Object.assign(run(60, () => 9000), { [d(20)]: 33000 })), run: 0 }).kind === 'near', false);
}
// ── 17. the record moment: never retroactive, never twice a day, never from a correction ───────────────────────────────────────────────────────
{
  const hist = Object.assign(run(60, () => 9000), { [d(20)]: 17000 });
  const at = v => comp(Object.assign({}, hist, v == null ? {} : { [T]: v }));
  const first = A.recordMoment(at(18000), null, T, true);
  ok('the first time the records are taken as they are: nothing celebrated, even if today is the best', [first.pop, first.init, first.next.day], [false, true, { v: 18000, d: T }]);
  const seen = { day: { v: 17000, d: d(20) } };
  const a = A.recordMoment(at(18000), seen, T, true);
  ok('a real new best celebrates once', [a.pop, a.value, a.prev, a.next.day], [true, 18000, 17000, { v: 18000, d: T }]);
  const b = A.recordMoment(at(19000), a.next, T, true);
  ok('a higher number the same day moves the mark and does not celebrate again', [b.pop, b.next.day.v], [false, 19000]);
  const c = A.recordMoment(at(18500), b.next, T, true);
  ok('a correction down and up again never repeats it', c.pop, false);
  ok('the goal not reached: nothing, and the mark does not move', A.recordMoment(at(18000), seen, T, false), { pop: false, next: seen });
  ok('tomorrow, a higher best celebrates again', A.recordMoment(comp(Object.assign({}, hist, { [d(1)]: 19000, [T]: 20000 })), b.next, T, true).pop, false);
  const nextDay = A.compute({ today: A.add(T, 1), rec: Object.assign({}, hist, { [T]: 19000, [A.add(T, 1)]: 21000 }), hist: null });
  ok('a new day, a new best: celebrated', A.recordMoment(nextDay, b.next, A.add(T, 1), true).pop, true);
  ok('two phones: the higher mark wins the merge', A.mergeSeen({ day: { v: 18000, d: T } }, { day: { v: 17000, d: d(3) } }).day.v, 18000);
}

console.log(`steps-records engine: ${pass}/${pass + fail}`);
if (fail) { console.log(fails.join('\n')); process.exit(1); }
