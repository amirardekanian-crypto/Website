// Young athletes' habits (trust fix 5, Amir 2026-12-07: "go with your picks"): node scripts/headless/young-habits.js
//
// Under 18 (athlete.age or birthYear) the habit list never suggests supplements, and a supplements habit already on says
// "Only what your doctor gave you". Under 16 the sleep line says aim for 9 hours; the tick stays 7.5 h (the server's target too).
// An adult, or an age the programme does not know, sees the list as before.
// Serve the repo first (python -m http.server 8775 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const CFG_ON = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
function prog(age) {
  const p = H.fixture();
  p.athlete = Object.assign({}, p.athlete);
  delete p.athlete.age; delete p.athlete.birthYear;
  if (age != null) p.athlete.age = age;
  return p;
}
const list = p => p.evaluate(() => {
  goTo('habits');
  renderHabitList();
  const rows = [...document.querySelectorAll('#hab-list-body .hl-row')].map(r => r.querySelector('.hl-nm').textContent.replace(/\s+/g, ' ').trim());
  const adds = [...document.querySelectorAll('#hab-list-body .hl-add')].map(b => b.textContent.trim());
  return { rows, adds, sleep: rows.find(r => /^Sleep/.test(r)) || '', isDone75: window.AAHabits.HABITS.find(h => h.id === 'sleep').target };
});

(async () => {
  const C = H.checker();
  const browser = await H.launch();
  for (const [age, label] of [[null, 'age not known'], [30, 'adult (30)'], [17, '17'], [14, '14']]) {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: prog(age), seed: { _hab_cfg: CFG_ON } });
    const a = await list(p);
    const young18 = age != null && age < 18, young16 = age != null && age < 16;
    C.check(`${label}: supplements ${young18 ? 'are not' : 'are'} suggested`, young18 ? !a.adds.some(x => /supplement/i.test(x)) : a.adds.some(x => /supplement/i.test(x)), JSON.stringify(a.adds));
    C.check(`${label}: the sleep line ${young16 ? 'says aim for 9' : 'is the usual one'}, and the tick stays 7.5 h`,
      (young16 ? /aim for 9 at your age/.test(a.sleep) : !/aim for 9/.test(a.sleep)) && a.isDone75 === 7.5, a.sleep);
    if (age === 17) {
      // already switched on before: the row stays, with the doctor line
      const on = await p.evaluate(() => { const H = window.AAHabits; return habGoalLine(H.byId('supps'), 'Take your supplements'); });
      C.check('17: a supplements habit already on says "Only what your doctor gave you"', on === 'Only what your doctor gave you', on);
    }
    C.check(`${label}: no page errors`, !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
