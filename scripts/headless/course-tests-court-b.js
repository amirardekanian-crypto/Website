// The course's tests in Court B's place (Amir, 2026-12-06, "A: tests replace Court B"): week 1's practice test day never counts, week 2's test day
// (`baseline: true`) is the start, week 4 compares with it, and the jump-and-reach card takes the standing reach off a chalk mark (step 12's bug A).
// A made-up programme (course-parity-step5.js's tprog()); nothing here is a real athlete or real course words.
//     node scripts/headless/course-tests-court-b.js   (serve the repo first; BASE, PLAYWRIGHT and CHROMIUM as in lib.js). Exit 1 on a failure.
'use strict';
const H = require('./lib.js');
const S5 = require('./course-parity-step5.js');
let failed = 0;
(async () => {
  const P = S5.tprog ? S5.tprog(H, { week: 2 }) : null;
  if (!P) { console.log('no tprog export'); process.exit(1); }
  const ci = P.currentCycleIndex;
  const td = (weeks, flag) => Object.assign({ id: 5, title: 'Test Day', weeks, testDay: true, place: 'court', blocks: [] }, flag);
  const add = d => { P.workouts.days.push(d); if (Array.isArray(P.cycles[ci].days)) P.cycles[ci].days.push(d); };
  P.workouts.days = P.workouts.days.filter(d => d.id !== 5);
  add(td([1], { practice: true })); add(td([2], { baseline: true }));
  P.tests.list.push({ id: 'jr', name: 'Jump and reach', unit: 'cm', rule: 'best', better: 'up', tries: 3, extra: [{ key: 'reach', label: 'Standing reach', unit: 'cm' }], real: { n: 5 } });
  const tests = { vj: [
    { at: '2026-11-20', week: 1, dayId: '5', cycle: ci, value: 30, unit: 'cm' },
    { at: '2026-11-27', week: 2, dayId: '5', cycle: ci, value: 40, unit: 'cm' } ] };
  const b = await H.launch();
  const { p } = await H.openProgram(b, { prog: P, seed: { _tests: tests } });
  const r = await p.evaluate((ci) => ({
    entries: testEntries('vj').map(e => e.value),
    base: testBaseVals('vj'),
    how: testStartHow(testResultOf(testOf('vj'))),
    vPractice: testVerdict('vj', 33, { week: 1, skip: { dayId: '5', week: 1, cycle: ci } }).text,
    vStart: testVerdict('vj', 40, { week: 2, skip: { dayId: '5', week: 2, cycle: ci } }).text,
    vLater: testVerdict('vj', 47, { week: 4, skip: { dayId: '1', week: 4, cycle: ci } }).text,
    reachMark: testValueOf(testOf('jr'), ['260', '262', '258'], { reach: 215 }),
    reachJump: testValueOf(testOf('jr'), ['45', '47', '44'], { reach: 215 }),
    noReach: testValueOf(testOf('jr'), ['45', '47', '44'], null),
  }), ci);
  const ok = (c, w) => { if (!c) failed++; console.log((c ? '  ok   ' : '  FAIL ') + w); };
  console.log(JSON.stringify(r));
  ok(JSON.stringify(r.entries) === '[40]', 'the practice entry never counts');
  ok(r.base && r.base.mean === 40 && r.base.week === 2 && r.base.from === 'base', 'the week-2 day is the start');
  ok(r.how === 'your start test day, week 2', 'My results says where the start came from');
  ok(/Practice run/.test(r.vPractice), 'the practice card says it does not count');
  ok(r.vStart === 'Your start number', 'the start card says start number');
  ok(/\+7 cm/.test(r.vLater), 'week 4 compares with the week-2 start');
  ok(r.reachMark === 47 && r.reachJump === 47 && r.noReach === 47, 'jump and reach: a mark minus the reach, a jump as it is');
  await b.close();
  console.log(failed ? 'RESULT ' + failed + ' failed' : 'RESULT all passed');
  process.exit(failed ? 1 : 0);
})();
