// The course's tests in Court B's place (Amir, 2026-12-06, "A: tests replace Court B"): week 1's practice test day never counts, week 2's test day
// (`baseline: true`) is the start, week 4 compares with it, and the jump-and-reach card takes the standing reach off a chalk mark (step 12's bug A).
// Also the side by side's bug E: a test card says tries, a course sheet has its own name, and a new account sees no news from before it.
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
  const orig = P.workouts.days.find(d => d.id === 5);
  orig.blocks[1].exercises.forEach(e => { e.rx = e.testId === 'yo-yo-ir1' ? {} : { rest: 60 }; });   // as the course writes them: no sets, a test counts tries
  const td = (weeks, flag) => Object.assign({ id: 5, title: 'Test Day', weeks, testDay: true, place: 'court', blocks: orig.blocks }, flag);
  const add = d => { P.workouts.days.push(d); if (Array.isArray(P.cycles[ci].days)) P.cycles[ci].days.push(d); };
  P.workouts.days = P.workouts.days.filter(d => d.id !== 5);
  add(td([1], { practice: true })); add(td([2], { baseline: true }));
  P.tests.list.push({ id: 'jr', name: 'Jump and reach', unit: 'cm', rule: 'best', better: 'up', tries: 3, extra: [{ key: 'reach', label: 'Standing reach', unit: 'cm' }], real: { n: 5 } });
  const tests = { vj: [
    { at: '2026-11-20', week: 1, dayId: '5', cycle: ci, value: 30, unit: 'cm' },
    { at: '2026-11-27', week: 2, dayId: '5', cycle: ci, value: 40, unit: 'cm' } ] };
  const b = await H.launch();
  const { p } = await H.openProgram(b, { prog: P, seed: { _tests: tests } });
  const r = await p.evaluate(async (ci) => ({
    entries: testEntries('vj').map(e => e.value),
    base: testBaseVals('vj'),
    how: testStartHow(testResultOf(testOf('vj'))),
    vPractice: testVerdict('vj', 33, { week: 1, skip: { dayId: '5', week: 1, cycle: ci } }).text,
    vStart: testVerdict('vj', 40, { week: 2, skip: { dayId: '5', week: 2, cycle: ci } }).text,
    vLater: testVerdict('vj', 47, { week: 4, skip: { dayId: '1', week: 4, cycle: ci } }).text,
    reachMark: testValueOf(testOf('jr'), ['260', '262', '258'], { reach: 215 }),
    reachJump: testValueOf(testOf('jr'), ['45', '47', '44'], { reach: 215 }),
    noReach: testValueOf(testOf('jr'), ['45', '47', '44'], null),
    news: (() => { localStorage.setItem('aa_user_since', '2026-12-06T10:00:00Z');
      NEWS = [{ id: 'old', at: '2026-11-01', en: { title: 'Old' } }, { id: 'new', at: '2026-12-06', en: { title: 'New' } }];
      const a = newsLive().map(x => x.id); localStorage.removeItem('aa_user_since'); return a.join(); })(),
    sheet: (() => { const m = _csShow(_csHero('Test day', 'Test day', '', false)); const a = m.getAttribute('aria-label'); closeHistorySheet(); return a + '|' + m.getAttribute('aria-label'); })(),
    tries: await new Promise(res => { openDayView(5); setTimeout(() => res(Array.from(document.querySelectorAll('.checklist-item[data-test-id] .nl-dose')).map(e => e.textContent).join('|')), 600); }),
  }), ci);
  const ok = (c, w, d) => { if (!c) failed++; console.log((c ? '  ok   ' : '  FAIL ') + w + (!c && d ? ' :: ' + d : '')); };
  console.log(JSON.stringify(r));
  ok(JSON.stringify(r.entries) === '[40]', 'the practice entry never counts');
  ok(r.base && r.base.mean === 40 && r.base.week === 2 && r.base.from === 'base', 'the week-2 day is the start');
  ok(r.how === 'your start test day, week 2', 'My results says where the start came from');
  ok(/Practice run/.test(r.vPractice), 'the practice card says it does not count');
  ok(r.vStart === 'Your start number', 'the start card says start number');
  ok(/\+7 cm/.test(r.vLater), 'week 4 compares with the week-2 start');
  ok(r.news === 'new', 'an account never sees news from before it was made');
  ok(r.sheet === 'Test day|Exercise history', 'a course sheet is named by its own title, the history sheet keeps its name');
  ok(/1 try/.test(r.tries) && !/sets/.test(r.tries), 'a test card counts tries, not sets', r.tries);
  ok(r.reachMark === 47 && r.reachJump === 47 && r.noReach === 47, 'jump and reach: a mark minus the reach, a jump as it is');
  await b.close();
  console.log(failed ? 'RESULT ' + failed + ' failed' : 'RESULT all passed');
  process.exit(failed ? 1 : 0);
})();
