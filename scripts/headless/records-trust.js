// Records you can trust (Amir, 2026-12-07). (1) An ASSISTED lift (Machine Assisted Pull-Up) logs HELP as its weight, so more is easier: it
// files no estimated record, never headlines Records or Getting stronger, gets no × body weight line, and has its own section showing the
// LEAST help; its History door and sheet say "help down". (2) A session whose RPE is a rep count (8 reps typed as "RPE 8" on three lifts at
// different rep counts) is a new athlete's mistake and files no record, its old automatic ones go, a record typed by hand stays; one real
// 8 at RPE 8 in an ordinary session IS a record. An automatic record's row names its grade (Sharp / Good / Rough estimate), and a lift's
// page has a door to its History. Made-up data only, at 390 px. Serve the repo first (see lib.js), then: node scripts/headless/records-trust.js
'use strict';
const H = require('./lib');

const day = ago => H.past(ago);
const S = (ex, reps, sets) => ({ ex, block: 'Strength', reps, note: '', sets });
const set = (w, n, r) => ({ w: w == null ? '' : String(w), n, r: String(r), d: true });
const sess = (ago, log) => ({ completed_on: day(ago), day: '1', readiness: 4, log });
const sp = (id, name, pattern) => ({ id, name, aliases: [], equipment: ['machine'], cues: { good: ['Ribs down'], bad: [] }, purpose: 'Strength.', pattern, impact: 'none' });
const SPINE = H.SPINE.map(e => (e.id === 'barbell-back-squat' ? Object.assign({}, e, { pattern: 'squat', impact: 'none' })
  : e.id === 'dumbbell-bulgarian-split-squat' ? Object.assign({}, e, { pattern: 'single-leg', impact: 'none' }) : e))
  .concat([sp('machine-assisted-pull-up', 'Machine Assisted Pull-Up', 'pull-vertical'), sp('barbell-bench-press', 'Barbell Bench Press', 'push-horizontal')]);

const AP = 'Machine Assisted Pull-Up';
// Newest first, as get_my_history() answers.
const ASSIST = [sess(6, [S(AP, 8, [set(50, 8, 7), set(50, 8, 7)])]), sess(13, [S(AP, 8, [set(60, 8, 7), set(60, 8, 7)])]), sess(20, [S(AP, 8, [set(70, 8, 7), set(70, 8, 7)])])];
const store = p => p.evaluate(() => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]'));
const text = (p, sel) => p.evaluate(s => document.querySelector(s).textContent.replace(/\s+/g, ' ').trim(), sel);

(async () => {
  const t = H.checker();
  const browser = await H.launch();
  const errs = [];

  // ── 1 and 2. an assisted lift (with a squat beside it, so Records has a normal body) ──
  {
    const hist = [sess(3, [S('Barbell Back Squat', 6, [set(80, 6, 7), set(80, 6, 7)])])].concat(ASSIST);
    const seed = { _1rm: [{ lift: AP, kg: 86, w: '70', r: 8, rpe: 7, d: day(20), t: 0, auto: true },
      { lift: AP, kg: 80, w: '60', r: 8, rpe: 7, d: day(13), t: 0, auto: true, test: false },
      { lift: AP, kg: 77, w: '55', r: 8, rpe: 7, d: day(9), t: 5 }] };   // the third was typed by hand: it stays stored
    const { p } = await H.openProgram(browser, { spine: SPINE, hist, seed, w: 390 });
    await p.waitForTimeout(500);
    const all = await store(p);
    const mine = all.filter(e => e.lift === AP);
    t.check('1: no automatic record is filed for the assisted lift (the stored ones are tombstones)', mine.filter(e => e.auto && !e.del).length === 0 && mine.filter(e => e.del).length === 2, JSON.stringify(mine.map(e => [e.d, !!e.auto, !!e.del])));
    t.check('2: a stored automatic record for it is a tombstone, the hand-typed one stays', mine.some(e => e.del && e.d === day(20)) && mine.some(e => !e.auto && !e.del && e.d === day(9)), JSON.stringify(mine.map(e => [e.d, !!e.auto, !!e.del])));
    t.check('1: the squat still files its own record', all.some(e => e.lift === 'Barbell Back Squat' && e.auto && !e.del), JSON.stringify(all.map(e => e.lift)));
    const names = await p.evaluate(() => ceilingLifts().map(l => l.lift));
    t.check('1: ceilingLifts() leaves the assisted lift out', names.indexOf(AP) < 0 && names.indexOf('Barbell Back Squat') >= 0, JSON.stringify(names));
    await p.evaluate("goTo('plan')"); await p.waitForTimeout(500);
    const prog = await text(p, '.screen.active');
    t.check('1: Progress (the Records row, Getting stronger) never names the assisted lift', !/Assisted|Pull-Up/i.test(prog), prog.slice(0, 200));
    await p.evaluate("goTo('ceiling')"); await p.waitForTimeout(450);
    const rec = await text(p, '#ceil-body'), cover = await text(p, '#ceil-body .tp .tp-hero');   // the best lift's big medal (the tool pages, 2026-12-12; the cover's scoreboard before)
    t.check('1: Records shows the Assisted lifts section with "Least help 50 kg × 8" and "▼ 20 kg less help since you started"',
      /Assisted lifts/.test(rec) && /Least help 50 kg × 8/.test(rec) && /▼ 20 kg less help since you started/.test(rec) && /less is better/.test(rec), rec.slice(0, 600));
    t.check('1: the big medal (the best lift, × body weight) is the squat, never the assisted lift', /Barbell Back Squat/.test(cover) && !/Pull-Up/i.test(cover), cover);
    const door = await p.evaluate(`histDoorLine(histSeries(${JSON.stringify(AP)}))`);
    t.check('1: its History door line says "help down from 70 to 50 kg"', String(door).replace(/ /g, ' ') === '3 sessions · help down from 70 to 50 kg', door);
    // a tap on its row opens its History by name, in the words of help
    await p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-lift')].find(b => /Pull-Up/.test(b.textContent)).click());   // Assisted lifts keep their rows
    await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p);
    // History is the exercise's page at its History tab since 2026-12-11 (one page for a lift); its help line is the door's (histDoorLine(), checked above)
    const hs = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { on: document.getElementById('hist-overlay').classList.contains('visible'), name: (m.querySelector('.ex-name') || {}).textContent,
      lbl: (m.querySelector('.hs-lbl') || {}).textContent, vals: [...m.querySelectorAll('.hs-val, .hs-end')].map(e => e.textContent).slice(0, 3).join(' '), lifted: /What you lifted/.test(m.textContent), link: !!m.querySelector('#hs-rec') }; });
    t.check('1: the row opens its History by name, help first ("Least help, kg": 70, 60, 50) and no Personal Records link', hs.on && hs.name === AP && hs.lifted && hs.lbl === 'Least help, kg' && hs.vals === '70 60 50' && !hs.link, JSON.stringify(hs));
    t.check('7a: no page error (assisted)', p.errs.length === 0, p.errs.join(' | ')); errs.push(...p.errs);
  }
  // the empty-state Records page: only an assisted lift
  {
    const { p } = await H.openProgram(browser, { spine: SPINE, hist: ASSIST, w: 390 });
    await p.evaluate("goTo('ceiling')"); await p.waitForTimeout(450);
    const rec = await text(p, '#ceil-body');
    t.check('1: with no other record, Records still shows Nothing here yet and the Assisted lifts section', /Nothing here yet/.test(rec) && /Least help 50 kg × 8/.test(rec), rec.slice(0, 300));
    t.check('7b: no page error (empty)', p.errs.length === 0, p.errs.join(' | '));
  }

  // ── 3. a session whose RPE is a rep count ──
  {
    const hist = [sess(9, [S('Barbell Back Squat', 8, [set(80, 8, 8), set(80, 8, 8)]), S('Dumbbell Bulgarian Split Squat', 10, [set(20, 10, 10)]), S('Barbell Bench Press', 6, [set(60, 6, 6)])])];
    const seed = { _1rm: [{ lift: 'Barbell Back Squat', kg: 107, w: '80', r: 8, rpe: 8, d: day(9), t: 0, auto: true },
      { lift: 'Barbell Bench Press', kg: 72, w: '60', r: 6, rpe: 6, d: day(9), t: 0, auto: true },
      { lift: 'Dumbbell Bulgarian Split Squat', kg: 30, w: '20', r: 5, rpe: 8, d: day(9), t: 7 }] };   // typed by hand that day
    const { p } = await H.openProgram(browser, { spine: SPINE, hist, seed, w: 390 });
    await p.waitForTimeout(500);
    const all = await store(p), on9 = all.filter(e => e.d === day(9));
    const live = on9.filter(e => !e.del);
    t.check('3: the rep-count session files no automatic record, and its old automatic ones are tombstones',
      on9.filter(e => e.auto && !e.del).length === 0 && on9.filter(e => e.lift === 'Barbell Back Squat' && e.del).length === 1 && on9.filter(e => e.lift === 'Barbell Bench Press' && e.del).length === 1, JSON.stringify(on9.map(e => [e.lift, !!e.auto, !!e.del])));
    t.check('3: a record typed by hand on that day stays', live.length === 1 && live[0].lift === 'Dumbbell Bulgarian Split Squat' && !live[0].auto, JSON.stringify(live));
    const rc = await p.evaluate(() => rpeIsRepCount({ entries: [{ ex: 'A', sets: [{ w: '1', n: 8, r: '8', d: true }, { w: '1', n: 8, r: '7', d: true }, { w: '1', n: 8, r: '7', d: true }] }] }));
    t.check('3: rpeIsRepCount() is false for one 8 at RPE 8 among other efforts', rc === false, rc);
    t.check('7c: no page error (rep count)', p.errs.length === 0, p.errs.join(' | '));
  }

  // ── 4, 5, 6. an ordinary session: a real 8 at RPE 8 is a record, with its grade and its History door ──
  {
    const hist = [sess(9, [S('Barbell Back Squat', 8, [set(80, 8, 8), set(80, 8, 7), set(80, 8, 7), set(80, 8, 9)]), S('Dumbbell Bulgarian Split Squat', 5, [set(20, 5, 9)])])];
    const { p } = await H.openProgram(browser, { spine: SPINE, hist, w: 390 });
    await p.waitForTimeout(500);
    const all = await store(p), sq = all.filter(e => e.lift === 'Barbell Back Squat' && e.auto && !e.del);
    t.check('4: one real 8 at RPE 8 among other efforts DOES file a record', sq.length === 1 && Number(sq[0].r) === 8 && Number(sq[0].rpe) === 8, JSON.stringify(sq));
    await p.evaluate("renderCeilingLift('Barbell Back Squat')"); await p.waitForTimeout(450);
    const row = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-row-k > *')].map(e => e.textContent.trim()).join(' · '));
    t.check('5: the automatic record\'s row says its grade ("Rough estimate": 8 reps at RPE 8 is a long set)', /Estimated from your sets · Rough estimate$/.test(row), row);
    await p.evaluate("renderCeilingLift('Dumbbell Bulgarian Split Squat')"); await p.waitForTimeout(450);
    const row2 = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-row-k > *')].map(e => e.textContent.trim()).join(' · '));
    t.check('5: and "Good estimate" for 5 reps at RPE 9', /Estimated from your sets · Good estimate$/.test(row2), row2);
    await p.evaluate("renderCeilingLift('Barbell Back Squat')"); await p.waitForTimeout(450);
    const dr = await p.evaluate(() => { const b = document.querySelector('#ceil-body .hs-actions .hs-link'); return b && { l: b.querySelector('.hrow-l').textContent, q: b.querySelector('.hrow-q').textContent, h: Math.round(b.getBoundingClientRect().height) }; });
    t.check('6: the lift page has the Your history door', !!dr && dr.l === 'Your history' && dr.q === 'Every session of this lift' && dr.h >= 44, JSON.stringify(dr));
    await p.evaluate("document.querySelector('#ceil-body .hs-actions .hs-link').click()"); await p.waitForTimeout(400);
    const hs = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { on: document.getElementById('hist-overlay').classList.contains('visible'), name: (m.querySelector('.ex-name') || {}).textContent, rows: m.querySelectorAll('.hs-row').length, text: m.innerText.replace(/\s+/g, ' ').slice(0, 240) }; });
    t.check('6: tapping it opens the lift\'s History by name, its session listed (the exercise page at its History tab since 2026-12-11)', hs.on && hs.name === 'Barbell Back Squat' && hs.rows >= 1, JSON.stringify(hs));
    t.check('7d: no page error (ordinary session)', p.errs.length === 0, p.errs.join(' | '));
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
