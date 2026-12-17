// Steps, Exercise and Total Movement — Section 1 proof (node scripts/movement-c/test.js). Local, synthetic, no server, no browser.
//
// Every named case states its expected results by hand, separately for TODAY (current.js: the live phone functions plus a pinned mirror
// of move_items()) and OPTION C (option-c.js, revision 2: the same standardised credit for every eligible session, watch or not).
// The parity grid states one expectation for every row: the same behaviour recorded with the watch on and off scores the same.
// New fairness problems are REPORTED at the end, never resolved here.
'use strict';
const cur = require('./current'), C = require('./option-c');

const DAY = '2026-12-16';
let pass = 0, fail = 0;
const fails = [];
const near = (a, b) => (a === null || b === null) ? a === b : Math.abs(a - b) < 1e-9;
function check(label, got, want) {
  const ok = typeof want === 'number' || want === null ? near(got, want) : JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}

// ── sessions ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const act = (kind, mins, effort, counted, stepsIn, extra) => Object.assign({ id: kind + mins + effort, src: 'act', kind, mins, effort, counted, stepsIn }, extra);
const tennis = (mins, counted, stepsIn, extra) => act('tennis', mins, 'normal', counted, stepsIn, extra);
const run = (mins, counted, stepsIn) => act('run', mins, 'normal', counted, stepsIn);
const swim = mins => act('swim', mins, 'normal', false);   // swim never asks
const plan = (id, mins, rpe) => ({ id, src: 'plan', kind: 'gym', mins, rpe, counted: false });
const lib = (id, mins, met, slug, extra) => Object.assign({ id, src: 'lib', mins, met, slug, counted: false }, extra);
const gymAct = (mins, extra) => Object.assign({ id: 'g' + mins, src: 'act', kind: 'gym', mins, effort: 'normal', counted: false }, extra);
const d = (recorded, sessions, target, day) => ({ day: day || DAY, target: target || 10000, recorded, sessions: sessions || [] });

// ── named cases: [id, name, day, today's expected, Option C's expected] ────────────────────────────────────────────────────────
// today: scored (log value, scaled to 10,000), met, stepsXp, move.   C: pct, met, stepsXp, exercise, total, status, flags (+ extras).
const OK = 'confirmed';
const CASES = [
  // The brief's five, plus its no-watch test. Swim is 120 / 180 (D1).
  ['B1', 'Walk only', d(12000), { scored: 12000, met: true, stepsXp: 72, move: 60 },
    { pct: 1.2, met: true, stepsXp: 72, exercise: 0, total: 120, status: OK, flags: [] }],
  ['B2', 'Tennis, watch on (5,000 captured)', d(12000, [tennis(60, true, 5000)]), { scored: 12000, met: true, stepsXp: 72, move: 112 },
    { pct: 1.2, met: true, stepsXp: 72, exercise: 102, total: 172, status: OK, flags: [] }],
  ['B3', 'Swim, no overlap', d(6000, [swim(60)]), { scored: 16000, met: true, stepsXp: 72, move: 130 },
    { pct: 1.1, met: true, stepsXp: 72, exercise: 120, total: 180, status: OK, flags: [] }],
  ['B4', 'Plan gym, watch off', d(2000, [plan('p1', 60, 6)]), { scored: 2000, met: false, stepsXp: 12, move: 75 },
    { pct: 0.7, met: false, stepsXp: 42, exercise: 75, total: 95, status: OK, flags: [] }],
  ['B5', 'Tennis, nearly all steps on court (12,000 captured)', d(12500, [tennis(60, true, 12000)]), { scored: 12500, met: true, stepsXp: 72, move: 117 },
    { pct: 0.55, met: false, stepsXp: 33, exercise: 102, total: 107, status: OK, flags: [] }],
  ['B6', 'Tennis, no watch, 7,000 outside', d(7000, [tennis(60, false)]), { scored: 17000, met: true, stepsXp: 72, move: 122 },
    { pct: 1.2, met: true, stepsXp: 72, exercise: 102, total: 172, status: OK, flags: [] }],

  // Shorter sessions, below the 50% cap (revision 4: the MET credit, watch on or off)
  ['S1', 'Tennis 20 min, watch on (1,700 captured), 8,000 outside', d(9700, [tennis(20, true, 1700)]), { scored: 9700, met: false, stepsXp: 58, move: 61 },
    { pct: 1.19, met: true, stepsXp: 72, exercise: 34, total: 114, status: OK, flags: [] }],
  ['S2', 'Tennis 20 min, watch off, 8,000 outside', d(8000, [tennis(20, false)]), { scored: 11900, met: true, stepsXp: 72, move: 64 },
    { pct: 1.19, met: true, stepsXp: 72, exercise: 34, total: 114, status: OK, flags: [] }],
  ['S3', 'Run 30 min, phone on (4,500 captured), 4,500 outside', d(9000, [run(30, true, 4500)]), { scored: 9000, met: false, stepsXp: 54, move: 79.75 },
    { pct: 0.95, met: false, stepsXp: 57, exercise: 69.75, total: 114.75, status: OK, flags: [] }],
  ['S4', 'Run 30 min, no phone, 4,500 outside', d(4500, [run(30, false)]), { scored: 12500, met: true, stepsXp: 72, move: 69.75 },
    { pct: 0.95, met: false, stepsXp: 57, exercise: 69.75, total: 114.75, status: OK, flags: [] }],

  // Captured steps bigger than the standardised credit
  ['K1', 'Easy tennis 20 min, watch on, 4,000 captured (credit 2,900), 8,000 outside', d(12000, [act('tennis', 20, 'easy', true, 4000)]),
    { scored: 12000, met: true, stepsXp: 72, move: 75 },
    { pct: 1.09, met: true, stepsXp: 72, exercise: 25, total: 105, status: OK, flags: [] }],
  ['K2', 'Easy tennis 20 min, watch off, 8,000 outside', d(8000, [act('tennis', 20, 'easy', false)]), { scored: 10900, met: true, stepsXp: 72, move: 55 },
    { pct: 1.09, met: true, stepsXp: 72, exercise: 25, total: 105, status: OK, flags: [] }],
  ['K3', 'Tennis 60, watch on, 13,000 captured (credit 11,700), 2,000 outside', d(15000, [tennis(60, true, 13000)]), { scored: 15000, met: true, stepsXp: 72, move: 142 },
    { pct: 0.7, met: false, stepsXp: 42, exercise: 102, total: 122, status: OK, flags: [] }],
  ['K4', 'Tennis 60, watch off, 2,000 outside', d(2000, [tennis(60, false)]), { scored: 12000, met: true, stepsXp: 72, move: 102 },
    { pct: 0.7, met: false, stepsXp: 42, exercise: 102, total: 122, status: OK, flags: [] }],

  // Mixed activities and mixed watch use
  ['M1', 'Tennis watch on (5,000) + swim 30', d(11000, [tennis(60, true, 5000), swim(30)]), { scored: 17900, met: true, stepsXp: 72, move: 162 },
    { pct: 1.1, met: true, stepsXp: 72, exercise: 162, total: 222, status: OK, flags: [] }],
  ['M2', 'Tennis no watch + run 30 no phone, 4,000', d(4000, [tennis(60, false), run(30, false)]), { scored: 14000, met: true, stepsXp: 72, move: 171.75 },
    { pct: 0.9, met: false, stepsXp: 54, exercise: 171.75, total: 211.75, status: OK, flags: [] }],
  ['M3', 'Tennis 20 watch on (1,700) + run 20 no phone, 3,000 outside', d(4700, [tennis(20, true, 1700), run(20, false)]),
    { scored: 10000, met: true, stepsXp: 72, move: 80.5 },
    { pct: 0.8, met: false, stepsXp: 48, exercise: 80.5, total: 110.5, status: OK, flags: [] }],

  // Several workouts on one day, and duplicates (D7 revised)
  ['W1', 'Plan gym + Library conditioning + tennis watch on (5,000)', d(9000, [plan('p1', 60, 6), lib('l1', 30, 7.0, 'workouts/conditioning/floor-engine'), tennis(60, true, 5000)]),
    { scored: 9000, met: false, stepsXp: 54, move: 229.5 },
    { pct: 0.9, met: false, stepsXp: 54, exercise: 229.5, total: 269.5, status: OK, flags: [] }],
  ['W2', 'Plan gym + the same workout from the Library, confirmed', d(3000, [plan('p1', 60, 6), lib('l1', 45, 5.0, 'workouts/strength/x', { dupOf: 'p1' })]),
    { scored: 3000, met: false, stepsXp: 18, move: 131.25 },
    { pct: 0.8, met: false, stepsXp: 48, exercise: 75, total: 105, status: OK, flags: [] }],
  ['W3', 'Plan gym + an old Gym activity row, not confirmed either way', d(3000, [plan('p1', 60, 6), gymAct(60)]),
    { scored: 11600, met: true, stepsXp: 72, move: 75 },
    { pct: 0.8, met: false, stepsXp: 48, exercise: 150, total: 180, status: OK, flags: ['possible_duplicate'] }],
  ['W4', 'Plan gym + a strength Library session marked separate', d(3000, [plan('p1', 60, 6), lib('l1', 45, 5.0, 'workouts/strength/x', { separate: true })]),
    { scored: 3000, met: false, stepsXp: 18, move: 131.25 },
    { pct: 0.8, met: false, stepsXp: 48, exercise: 131.25, total: 161.25, status: OK, flags: [] }],

  // Personal targets other than 10,000
  ['T1', 'Court day at a 6,000 target', d(12500, [tennis(60, true, 12000)], 6000), { scored: 20833, met: true, stepsXp: 72, move: 117 },
    { pct: 3500 / 6000, met: false, stepsXp: 35, exercise: 102, total: 107, status: OK, flags: [] }],
  ['T2', 'Tennis no watch at a 12,000 target', d(7000, [tennis(60, false)], 12000), { scored: 15583, met: true, stepsXp: 72, move: 122 },
    { pct: 13000 / 12000, met: true, stepsXp: 72, exercise: 102, total: 172, status: OK, flags: [] }],
  ['T3', 'Tennis 20 watch on (1,700) at 6,000, 3,000 outside', d(4700, [tennis(20, true, 1700)], 6000), { scored: 7833, met: false, stepsXp: 47, move: 34 },
    { pct: 1, met: true, stepsXp: 72, exercise: 34, total: 64, status: OK, flags: [] }],
  ['T4', 'Tennis 20 watch off at 6,000, 3,000 outside', d(3000, [tennis(20, false)], 6000), { scored: 11500, met: true, stepsXp: 72, move: 34 },
    { pct: 1, met: true, stepsXp: 72, exercise: 34, total: 64, status: OK, flags: [] }],

  // Missing against zero, credit with no steps (D6), overlap bigger than the day (D5)
  ['E1', 'No steps entered, tennis no watch', d(null, [tennis(60, false)]), { scored: 10000, met: true, stepsXp: 72, move: 102 },
    { pct: 0.5, met: false, stepsXp: 30, exercise: 102, total: 102, totalMax: 102, status: 'incomplete', flags: ['steps_unknown'] }],
  ['E2', 'Zero steps entered, nothing else', d(0), { scored: 0, met: false, stepsXp: 0, move: 0 },
    { pct: 0, met: false, stepsXp: 0, exercise: 0, total: 0, status: OK, flags: [] }],
  ['E3', 'Nothing entered at all', d(null), { scored: null, met: false, stepsXp: 0, move: 0 },
    { pct: 0, met: false, stepsXp: 0, exercise: 0, total: 0, status: 'incomplete', flags: ['steps_unknown'] }],
  ['E4', 'Captured bigger than the day (4,000 day, 6,000 captured)', d(4000, [tennis(60, true, 6000)]), { scored: 4000, met: false, stepsXp: 24, move: 102 },
    { pct: 0.5, met: false, stepsXp: 30, exercise: 102, total: 102, status: OK, flags: ['overlap_exceeds_recorded'] }],

  // Overlap estimated or unknown (decision 3, 2026-12-16: an estimate counts like a typed number; nothing counted twice)
  ['X1', 'Court day, the 12,000 captured is an estimate', d(12500, [tennis(60, true, 12000, { estimated: true })]), { scored: 12500, met: true, stepsXp: 72, move: 117 },
    { pct: 0.55, met: false, stepsXp: 33, exercise: 102, total: 107, status: 'estimated', flags: [] }],
  ['X2', 'An estimate that changes nothing (8,000 day, 5,000 estimated)', d(8000, [tennis(60, true, 5000, { estimated: true })]), { scored: 8000, met: false, stepsXp: 48, move: 102 },
    { pct: 0.8, met: false, stepsXp: 48, exercise: 102, total: 132, status: 'estimated', flags: [] }],
  ['X3', 'Watch on, overlap left blank: estimated at 73 a minute (4,380)', d(12500, [tennis(60, true, null)]), { scored: 12500, met: true, stepsXp: 72, move: 117 },
    { pct: 1.312, met: true, stepsXp: 72, exercise: 102, total: 183.2, totalMax: 183.2, status: 'estimated', flags: [] }],
  ['X4', 'Old Other row, watch on, no number and no rate: counted once, credit withheld', d(12500, [act('other', 60, 'normal', true, null)]), { scored: 12500, met: true, stepsXp: 72, move: 90 },
    { pct: 1.25, met: true, stepsXp: 72, exercise: 75, total: 75, totalMax: 200, status: 'incomplete', flags: ['overlap_unknown'] }],

  // Recovery, an edit and a deletion
  ['R1', 'Recovery day: mobility (2.3 MET), 6,000', d(6000, [lib('l2', 30, 2.3, 'workouts/mobility/x')]), { scored: 6000, met: false, stepsXp: 36, move: 10 },
    { pct: 0.6, met: false, stepsXp: 36, exercise: 0, total: 60, status: OK, flags: [] }],
  ['R2', 'Recovery walk-through, watch on with 1,000 captured: not taken off', d(6000, [lib('l2', 30, 2.3, 'workouts/mobility/x', { counted: true, stepsIn: 1000 })]),
    { scored: 6000, met: false, stepsXp: 36, move: 10 },
    { pct: 0.6, met: false, stepsXp: 36, exercise: 0, total: 60, status: OK, flags: [] }],
  ['R3', 'Edited: tennis 60 → 90 min, no watch, 7,000', d(7000, [tennis(90, false)]), { scored: 17000, met: true, stepsXp: 72, move: 173 },
    { pct: 1.2, met: true, stepsXp: 72, exercise: 153, total: 223, status: OK, flags: [] }],
  ['R4', 'Deleted: the tennis is gone, 7,000', d(7000), { scored: 7000, met: false, stepsXp: 42, move: 20 },
    { pct: 0.7, met: false, stepsXp: 42, exercise: 0, total: 70, status: OK, flags: [] }],

  // Under-reporting the captured steps (watch on, 0 typed)
  ['G1', 'Court day, watch on, captured typed as 0', d(12500, [tennis(60, true, 0)]), { scored: 12500, met: true, stepsXp: 72, move: 117 },
    { pct: 1.75, met: true, stepsXp: 72, exercise: 102, total: 227, status: OK, flags: [] }],
];

// ── run the named cases ─────────────────────────────────────────────────────────────────────────────────────────────────────
cur.sqlPins().forEach(p => check(`SQL pin ${p.n} (${p.f})`, p.got, p.want));
const R = {};
CASES.forEach(([id, name, day, wantNow, wantC]) => {
  const now = cur.day(day), c = C.day(day);
  R[id] = { now, c, day };
  Object.keys(wantNow).forEach(k => check(`${id} ${name} — today ${k}`, now[k], wantNow[k]));
  Object.keys(wantC).forEach(k => check(`${id} ${name} — Option C ${k}`, c[k], wantC[k]));
});
check('Raw recorded steps are kept as typed (B5)', R.B5.c.recorded, 12500);
check('Captured steps never come back as credit (B5: 12,000 captured, credit 11,700, sport part 5,000)', [R.B5.c.captured, R.B5.c.credit, R.B5.c.sport], [12000, 11700, 5000]);
const four = [act('tennis', 20, 'easy'), act('run', 20, 'hard'), act('swim', 20, 'normal'), plan('p', 20, 9)];
check('Credit is round(min × MET ÷ 3.5) × 100 (revision 4)', four.map(s => C.creditOf(s)), [2900, 6300, 4600, 3400]);
check('The superseded duration rule, kept only to compare: 100 a minute', four.map(s => C.creditOf(s, 'duration')), [2000, 2000, 2000, 2000]);
// Codex's research (docs/ref/movement-overlap-research.md → What the choice changes), 10,000 target, after the cap
const resTable = [act('tennis', 20, 'normal'), plan('p', 30, 6), act('run', 30, 'normal'), plan('p', 60, 6)];
check('Research table: MET credit after the cap', resTable.map(s => Math.min(5000, C.creditOf(s))), [3900, 4300, 5000, 5000]);
check('Research table: duration credit after the cap', resTable.map(s => Math.min(5000, C.creditOf(s, 'duration'))), [2000, 3000, 3000, 5000]);
check('Research: run 30 with 6,000 outside is 110% under MET, 90% under duration', [C.day(d(6000, [run(30, false)])).pct, C.day(d(6000, [run(30, false)]), 'duration').pct], [1.1, 0.9]);
check('Research: padel 60 in a 10,000 day at 45 / 60 / 80 a minute gives 12,300 / 11,400 / 10,200',
  [45, 60, 80].map(r => C.day(d(10000, [act('padel', 60, 'normal', true, 60 * r)])).progress), [12300, 11400, 10200]);
check('Research: padel 90 at 45 / 60 / 80 a minute gives 10,950 / 9,600 / 7,800 (the estimate flips completion)',
  [45, 60, 80].map(r => C.day(d(10000, [act('padel', 90, 'normal', true, 90 * r)])).progress), [10950, 9600, 7800]);
check('Under 3 MET earns no credit (recovery rule kept)', C.creditOf(lib('l', 30, 2.3, 'workouts/mobility/x')), 0);
check('Unknown overlap: outside is unknown, nothing taken off, credit withheld (X4)', [R.X4.c.outside, R.X4.c.captured, R.X4.c.credit], [null, 0, 0]);
check('A blank answer is the estimate, never an advantage (X3 below the blank-free reading of 125%+50%)', R.X3.c.pct < R.G1.c.pct, true);

// ── history: days before the switch-over keep today's rules ──────────────────────────────────────────────────────────────────
const SWITCH = '2027-01-04';
const before = C.scoreDay(d(12500, [tennis(60, true, 12000)], 10000, '2027-01-03'), SWITCH);
const after = C.scoreDay(d(12500, [tennis(60, true, 12000)], 10000, '2027-01-04'), SWITCH);
check('History: the day before the switch-over is scored by today\'s rules', [before.rules, before.met, before.move], ['today', true, 117]);
check('History: from the switch-over, Option C', [after.rules, after.met, after.total], ['C', false, 107]);
const oldDup = C.scoreDay(d(3000, [plan('p1', 60, 6), gymAct(60)], 10000, '2027-01-03'), SWITCH);
check('History: an old gym row on a plan day keeps today\'s handling (Move once, credit counted)', [oldDup.move, oldDup.met], [75, true]);

// ── weeks (D4, D8, D9, D10) ─────────────────────────────────────────────────────────────────────────────────────────────────
const weekA = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'R1'].map(k => R[k].day);
const nowA = cur.week(weekA), cA = C.week(weekA);
check('Week A — today Move minutes (legacy, rounded by part)', nowA.move, 626);
check('Week A — the legacy 300 award still pays (D4)', nowA.awardXp, 150);
check('Week A — today step total (scored steps, credit included)', nowA.stepTotal, 77500);
check('Week A — Option C Exercise / Total / status', [cA.exercise, cA.total, cA.status], [501, 906, OK]);
check('Week A — Option C step total (recorded steps only, D10)', cA.stepTotal, 57500);
const weekX = ['B1', 'X1', 'E1'].map(k => R[k].day);
check('A week with an estimate and a missing day is incomplete', C.week(weekX).status, 'incomplete');
check('A week with an estimate only is estimated', C.week(['B1', 'X1'].map(k => R[k].day)).status, 'estimated');
const weekW = Array.from({ length: 7 }, () => d(12000));
check('Walking week — the legacy award pays on walking alone (D4: kept)', [cur.week(weekW).move, cur.week(weekW).awardXp], [420, 150]);
check('Walking week — Option C Exercise / Total', [C.week(weekW).exercise, C.week(weekW).total], [0, 840]);
const weekR = Array.from({ length: 3 }, () => d(5000, [run(30, false)]));
check('Rounding week — Total kept precise (D9)', C.week(weekR).total, 359.25);
check('Rounding week — displayed once, at the end', C.display(C.week(weekR).total), 359);
check('Rounding week — adding the displayed days would say 360', weekR.map(x => C.display(C.day(x).total)).reduce((a, b) => a + b, 0), 360);
check('Adaptation input: confirmed outside steps only (D10)', ['B2', 'B5', 'X1', 'X3', 'E1'].map(k => R[k].c.adaptSteps), [7000, 500, null, null, null]);

// ── parity grid: the same behaviour, watch on and off, must score the same ───────────────────────────────────────────────────
// Each row: one or two eligible sessions, a day's outside steps, a target. "On" = the device counted every countable session and the
// captured steps are typed (below, at and above the standardised credit); "off" = nothing counted. Swim and cycling are never counted.
const KINDS = ['tennis', 'padel', 'match', 'squash', 'run', 'football', 'other'], EFFORTS = ['easy', 'normal', 'hard'];
const MINS = [10, 20, 30, 45, 60, 90, 120], TARGETS = [4000, 6000, 8000, 10000, 12000], OUTSIDE = [0, 1500, 4000, 9000];
const CAPTURE = [0.3, 1, 1.6];   // captured as a share of the session's own credit
const KEYS = ['pct', 'met', 'stepsXp', 'exercise', 'total', 'status'];
let rows = 0, gridFails = 0;
function parity(sessions, outside, t, label) {
  const on = sessions.map(s => s.kind === 'swim' || s.kind === 'cycling' || s.src === 'plan' ? s : Object.assign({}, s, { counted: true }));
  const captured = on.reduce((n, s) => n + (s.counted ? s.stepsIn : 0), 0);
  const a = C.day(d(outside + captured, on, t)), b = C.day(d(outside, sessions.map(s => Object.assign({}, s, { counted: false, stepsIn: undefined })), t));
  rows++;
  KEYS.forEach(k => { const ok = typeof a[k] === 'number' ? near(a[k], b[k]) : a[k] === b[k]; if (!ok) { gridFails++; check(`Parity ${label} ${k}`, a[k], b[k]); } });
}
KINDS.forEach(kind => EFFORTS.forEach(effort => MINS.forEach(mins => CAPTURE.forEach(share => {
  const s = act(kind, mins, effort, false); s.stepsIn = Math.round(C.creditOf(s) * share);
  TARGETS.forEach(t => OUTSIDE.forEach(o => parity([s], o, t, `${kind} ${effort} ${mins}′ captured×${share} t${t} out${o}`)));
}))));
// mixed: tennis plus a run, a swim or a programme session (never counted), every pair of durations
[[30, 'normal'], [60, 'hard'], [90, 'easy']].forEach(([m1, e1]) => [[20, 'run'], [30, 'swim'], [45, 'football']].forEach(([m2, k2]) => TARGETS.forEach(t => OUTSIDE.forEach(o => {
  const a1 = act('tennis', m1, e1, false), a2 = act(k2, m2, 'normal', false);
  a1.stepsIn = Math.round(C.creditOf(a1) * 0.6); a2.stepsIn = Math.round(C.creditOf(a2) * 1.4);
  parity([a1, a2], o, t, `mixed tennis ${m1} ${e1} + ${k2} ${m2} t${t} out${o}`);
  parity([a1, plan('p1', 60, 8)], o, t, `mixed tennis ${m1} ${e1} + plan t${t} out${o}`);
}))));
if (!gridFails) pass++;   // the grid counts as one check when every row agrees; each disagreement is its own failure above

// ── logging an exercise: can it lower what the athlete already saw? (revision 4; revision 3 beside it) ───────────────────────
// Before = the day's recorded steps with nothing logged. After = the same day with one session logged that the device counted.
// The change is min(cap, credit) − captured. It goes down when the device caught more steps than the credit that counts: accepted
// (Amir, 2026-12-16), never prevented by weakening the scoring.
const LOG_CASES = [
  // [id, what, recorded, session, before {pct, met, stepsXp}, after under the MET credit {pct, met, stepsXp}]
  ['L1', 'Court day: tennis 60, 12,000 captured', 12500, tennis(60, true, 12000), { pct: 1.25, met: true, stepsXp: 72 }, { pct: 0.55, met: false, stepsXp: 33 }],
  ['L2', 'Run 30 with phone, 4,800 captured (160/min)', 10800, run(30, true, 4800), { pct: 1.08, met: true, stepsXp: 72 }, { pct: 1.1, met: true, stepsXp: 72 }],
  ['L3', 'Football 90 with watch, 9,900 captured (110/min)', 14000, act('football', 90, 'normal', true, 9900), { pct: 1.4, met: true, stepsXp: 72 }, { pct: 0.91, met: false, stepsXp: 55 }],
  ['L4', 'Tennis 60 with watch, 5,000 captured (83/min)', 12000, tennis(60, true, 5000), { pct: 1.2, met: true, stepsXp: 72 }, { pct: 1.2, met: true, stepsXp: 72 }],
  ['L5', 'Tennis 30 with watch, 2,500 captured (83/min)', 9000, tennis(30, true, 2500), { pct: 0.9, met: false, stepsXp: 54 }, { pct: 1.15, met: true, stepsXp: 72 }],
  ['L6', 'Easy tennis 20, 4,000 captured (200/min)', 12000, act('tennis', 20, 'easy', true, 4000), { pct: 1.2, met: true, stepsXp: 72 }, { pct: 1.09, met: true, stepsXp: 72 }],
  ['L7', 'Watch off: logging only ever adds', 8000, tennis(20, false), { pct: 0.8, met: false, stepsXp: 48 }, { pct: 1.19, met: true, stepsXp: 72 }],
  ['L8', 'Run 30 with phone, 4,800 estimated', 10800, run(30, true, 4800), { pct: 1.08, met: true, stepsXp: 72 }, { pct: 1.1, met: true, stepsXp: 72 }],
  ['L9', 'Padel 90 with watch, 7,200 captured (80/min), 10,000 day', 10000, act('padel', 90, 'normal', true, 7200), { pct: 1.0, met: true, stepsXp: 72 }, { pct: 0.78, met: false, stepsXp: 47 }],
];
LOG_CASES[7][3].estimated = true;
const logRows = [];
LOG_CASES.forEach(([id, what, rec, s, wantB, wantA]) => {
  const b = C.day(d(rec)), a = C.day(d(rec, [s])), aDur = C.day(d(rec, [s]), 'duration');
  Object.keys(wantB).forEach(k => check(`${id} ${what} — before ${k}`, b[k], wantB[k]));
  Object.keys(wantA).forEach(k => check(`${id} ${what} — after ${k}`, a[k], wantA[k]));
  logRows.push({ id, what, b, a, aDur });
});

// The sweep: every sport and effort, every duration, outside count and target, the device catching a fixed rate (40–200 a minute)
// or the research's trial rate for the sport. Run once with the MET credit (approved) and once with 100 a minute (superseded).
const SPM = [40, 60, 80, 100, 120, 140, 160, 180, 200], LMINS = [10, 20, 30, 45, 60, 90, 120];
const LOUT = [0, 2000, 4000, 6000, 8000, 10000, 12000], LTGT = [4000, 6000, 8000, 10000, 12000];
// Trial rates from docs/ref/movement-overlap-research.md: synthetic test inputs only, NOT an estimation table (not implemented).
const TRIAL = { tennis: 73, match: 73, padel: 60, beach_tennis: 50, pickleball: 50, squash: 75, badminton: 70, run: 165, football: 85, gym: 15 };
let ruleFails = 0;
function tally(rule, sessions, rateOf) {
  const t0 = { n: 0, lower: 0, metLost: 0, xpLost: 0, worstXp: 0 };
  sessions.forEach(mk => LMINS.forEach(mins => LOUT.forEach(o => LTGT.forEach(t => {
    const s = mk(mins), x = rateOf(s) * mins; s.stepsIn = x;
    const rec = o + x, b = C.day(d(rec, [], t), rule), a = C.day(d(rec, [s], t), rule);
    const want = Math.min(0.5 * t, C.creditOf(s, rule)) - Math.min(x, rec);
    if (!near(a.progress - b.progress, want)) { ruleFails++; check(`Logging rule ${rule} ${s.kind} ${mins}′ out${o} t${t}`, a.progress - b.progress, want); }
    t0.n++;
    if (a.progress < b.progress - 1e-9) t0.lower++;
    if (b.met && !a.met) t0.metLost++;
    if (a.stepsXp < b.stepsXp) { t0.xpLost++; t0.worstXp = Math.max(t0.worstXp, b.stepsXp - a.stepsXp); }
  }))));
  return t0;
}
const allSports = [];
KINDS.forEach(kind => EFFORTS.forEach(effort => allSports.push(m => act(kind, m, effort, true))));
const bySpm = {};
SPM.forEach(spm => { bySpm[spm] = { met: tally('met', allSports, () => spm), duration: tally('duration', allSports, () => spm) }; });
const byKind = {};
Object.keys(TRIAL).forEach(kind => {
  const mks = kind === 'gym' ? [2, 6, 9].map(rpe => m => Object.assign(plan('p', m, rpe), { counted: true }))
    : EFFORTS.map(effort => m => act(kind, m, effort, true));
  byKind[kind] = { met: tally('met', mks, () => TRIAL[kind]), duration: tally('duration', mks, () => TRIAL[kind]) };
});
if (!ruleFails) pass++;
const sumOf = (o, rule, k) => Object.values(o).reduce((n, r) => n + r[rule][k], 0);
check('With the research trial rates, the MET credit lowers progress less often than 100 a minute', sumOf(byKind, 'met', 'lower') < sumOf(byKind, 'duration', 'lower'), true);
check('The MET credit never lowers progress more often than 100 a minute, at any fixed rate', SPM.every(spm => bySpm[spm].met.lower <= bySpm[spm].duration.lower), true);

// Total: logging lowers it only when the device caught more than 25 × MET steps a minute (Exercise gives MET/4, outside loses spm/100)
let totalRuleFails = 0;
const totalLower = [];
KINDS.forEach(kind => EFFORTS.forEach(effort => SPM.forEach(spm => {
  const s = act(kind, 60, effort, true, spm * 60), m = cur.phone.moveMet(kind, effort);
  const b = C.day(d(6000 + spm * 60)), a = C.day(d(6000 + spm * 60, [s]));
  const lower = a.total < b.total - 1e-9;
  if (lower !== (spm > 25 * m)) { totalRuleFails++; check(`Total rule ${kind} ${effort} spm${spm}`, lower, spm > 25 * m); }
  if (lower) totalLower.push(`${kind} ${effort} (${m} MET) at ${spm}/min`);
})));
if (!totalRuleFails) pass++;

// ── fairness report ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const pct = v => Math.round(v * 100) + '%';
const line = (x, what) => `${what.padEnd(58)} Steps ${pct(x.c.pct).padStart(4)} met ${String(x.c.met).padEnd(5)} XP ${String(x.c.stepsXp).padStart(2)} · Total ${x.c.total}${x.c.totalMax !== x.c.total ? '–' + x.c.totalMax : ''} (${x.c.status})`;
console.log(`\nPARITY GRID: ${rows} watch-on/off pairs, ${gridFails ? gridFails + ' disagreements' : 'all agree'} on ${KEYS.join(', ')}`);
console.log('\nFAIRNESS (reported, not resolved) — the same court day, 500 steps outside, 60 min tennis:');
console.log('  ' + line(R.B5, 'B5 watch on, 12,000 captured, typed'));
console.log('  ' + line(R.X1, 'X1 watch on, 12,000 captured, estimated'));
console.log('  ' + line(R.X3, 'X3 watch on, captured left blank (auto 73/min)'));
console.log('  ' + line(R.G1, 'G1 watch on, captured typed as 0'));
console.log('  ' + line({ c: C.day(d(500, [tennis(60, false)])) }, '   watch off'));
console.log('\nLOGGING ONE SESSION THE DEVICE COUNTED — Steps before → after (MET credit; 100-a-minute in brackets)');
logRows.forEach(r => console.log(`  ${r.id} ${r.what.padEnd(54)} ${pct(r.b.pct).padStart(4)} → ${pct(r.a.pct).padStart(4)} (${pct(r.aDur.pct).padStart(4)}) · met ${r.b.met}→${r.a.met} (${r.aDur.met}) · XP ${r.b.stepsXp}→${r.a.stepsXp} (${r.aDur.stepsXp})`));
const cell = r => `${String(r.lower).padStart(5)} ${String(r.metLost).padStart(5)} ${String(r.xpLost).padStart(5)} ${String(r.worstXp).padStart(4)}`;
console.log(`\nSWEEP, fixed rates (${KINDS.length} sports × 3 efforts × ${LMINS.length} durations × ${LOUT.length} outside × ${LTGT.length} targets = ${bySpm[40].met.n} rows each)`);
console.log('  steps/min   MET: lower  lost  XP↓ worst   100/min: lower  lost  XP↓ worst');
SPM.forEach(spm => console.log(`  ${String(spm).padStart(9)}        ${cell(bySpm[spm].met)}            ${cell(bySpm[spm].duration)}`));
console.log(`\nSWEEP, research trial rates (3 efforts × ${LMINS.length} durations × ${LOUT.length} outside × ${LTGT.length} targets = ${byKind.tennis.met.n} rows each)`);
console.log('  sport (rate)         MET: lower  lost  XP↓ worst   100/min: lower  lost  XP↓ worst');
Object.keys(TRIAL).forEach(k => console.log(`  ${(k + ' (' + TRIAL[k] + ')').padEnd(19)}       ${cell(byKind[k].met)}            ${cell(byKind[k].duration)}`));
const tot = rule => ['lower', 'metLost', 'xpLost'].map(k => sumOf(byKind, rule, k));
console.log(`  ${'all'.padEnd(19)}       ${tot('met').map(v => String(v).padStart(5)).join(' ')}                 ${tot('duration').map(v => String(v).padStart(5)).join(' ')}   (of ${Object.keys(TRIAL).length * byKind.tennis.met.n})`);
console.log(`\nTOTAL goes down on logging (60 min, ${KINDS.length} kinds × 3 efforts × ${SPM.length} rates): ${totalLower.length} of ${KINDS.length * 3 * SPM.length}`);
console.log('  ' + (totalLower.length ? totalLower.join(' · ') : 'never'));
console.log(`\n${pass} passed, ${fail} failed`);
fails.forEach(f => console.log('  FAIL ' + f));
process.exit(fail ? 1 : 0);
