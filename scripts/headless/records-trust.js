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

  // ── 8. Records Phase 1A (2026-12-13): a NEW record carries `exId`; history with name-only entries reads exactly as before, and an old record is not rewritten ──
  {
    const oldS = sess(20, [S('Barbell Back Squat', 6, [set(80, 6, 7), set(80, 6, 7)]), S('Dumbbell Bulgarian Split Squat', 5, [set(20, 5, 9)])]);   // before the ids: name only
    const A = await H.openProgram(browser, { spine: SPINE, hist: [oldS], w: 390 });
    await H.until(A.p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').some(e => e.lift === 'Barbell Back Squat' && e.auto), 3000);
    const legacy = (await store(A.p)).filter(e => e.auto && !e.del).map(e => { const c = Object.assign({}, e); delete c.exId; return c; });   // the entries as they were before this change
    t.check('8: setup: the old session filed its records (both lifts)', legacy.length === 2, JSON.stringify(legacy));
    await A.ctx.close();
    const newS = sess(6, [Object.assign(S('Barbell Back Squat', 6, [set(90, 6, 7), set(90, 6, 7)]), { exId: 'barbell-back-squat' }), S('Dumbbell Bulgarian Split Squat', 5, [set(25, 5, 9)])]);
    const { ctx, p } = await H.openProgram(browser, { spine: SPINE, hist: [newS, oldS], seed: { _1rm: legacy }, w: 390 });
    await H.until(p, d => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').some(e => e.lift === 'Barbell Back Squat' && e.d === d && e.auto), 3000, day(6));
    await H.settle(p);
    const all = await store(p), au = all.filter(e => e.auto && !e.del);
    const sqNew = au.find(e => e.lift === 'Barbell Back Squat' && e.d === day(6)), dbNew = au.find(e => e.lift === 'Dumbbell Bulgarian Split Squat' && e.d === day(6));
    t.check('8: a new automatic record takes its session entry\'s exId', !!sqNew && sqNew.exId === 'barbell-back-squat', JSON.stringify(sqNew));
    t.check('8: …and a name-only entry takes NO id (not the cycle card\'s: today\'s card is no evidence of what was lifted; Codex\'s review)', !!dbNew && !('exId' in dbNew), JSON.stringify(dbNew));
    const olds = au.filter(e => e.d === day(20));
    t.check('8: an existing record with no exId is not rewritten (same fields, still no exId, still t: 0)', olds.length === 2 && olds.every(e => !('exId' in e) && legacy.some(l => JSON.stringify(l) === JSON.stringify(e))), JSON.stringify(olds));
    t.check('8: the merge key is unchanged: one entry per lift, day and measure', new Set(au.map(e => e.lift + '|' + e.d + '|' + (e.u || ''))).size === au.length);
    const hs = await p.evaluate(() => ({ sq: historyFor('Barbell Back Squat').length, series: histSeries('Barbell Back Squat').pts.length, db: historyFor('Dumbbell Bulgarian Split Squat').length }));
    t.check('8: History reads name-only and id entries together (2 sessions of the squat and the split squat)', hs.sq === 2 && hs.db === 2 && hs.series >= 2, JSON.stringify(hs));
    // Log a max: the picker row's exId goes on the entry
    await p.evaluate(() => { const i = ceilingPicks('').all.findIndex(c => c.name === 'Barbell Back Squat'); openCeilingForm(i, false); });
    await H.until(p, () => !!document.getElementById('cf-kg'), 3000);
    await p.evaluate(() => { document.getElementById('cf-kg').value = '100'; document.getElementById('cf-rp').value = '5'; document.getElementById('cf-rpe').value = '8'; saveCeilingForm(); });
    await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').some(e => e.lift === 'Barbell Back Squat' && !e.auto && e.kg > 0), 3000);
    const hand = (await store(p)).find(e => e.lift === 'Barbell Back Squat' && !e.auto && !e.del);
    t.check('8: Log a max saves the lift\'s exId on the new entry', !!hand && hand.exId === 'barbell-back-squat' && hand.w === 100 && hand.r === 5 && hand.rpe === 8, JSON.stringify(hand));
    t.check('8: no page error (ids)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    // a session logged under an OLD name that reaches this lift only through the rename alias (BB Back Squat → Barbell Back Squat): its record takes
    // NO id, not the old entry's and not the cycle card's (a join by name is the uncertain case; Phase 1A leaves it unresolved)
    const aliasS = sess(4, [Object.assign(S('BB Back Squat', 6, [set(95, 6, 7), set(95, 6, 7)]), { exId: 'some-older-squat' })]);
    const R = await H.openProgram(browser, { spine: SPINE, hist: [aliasS], w: 390 });
    await H.until(R.p, d => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').some(e => e.d === d && e.auto), 3000, day(4));
    const ar = await R.p.evaluate(d => ({ alias: (typeof HIST_ALIAS !== 'undefined' && HIST_ALIAS['BB Back Squat']) || null,
      recs: JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').filter(e => e.d === d && e.auto && !e.del) }), day(4));
    t.check('8: a record from an entry joined only by the rename alias carries no exId (neither the old entry\'s nor the card\'s)',
      ar.alias === 'Barbell Back Squat' && ar.recs.length === 1 && ar.recs[0].lift === 'Barbell Back Squat' && !('exId' in ar.recs[0]), JSON.stringify(ar));
    await R.ctx.close();
  }

  // ── 9. Records Phase 1A, Codex's review (2026-12-13): a historical name-only session never inherits today's programme id or today's Spine id ──
  {
    const rx = { sets: 3, reps: 5, rest: 120 };
    const progWith = cards => { const P = H.fixture(); P.workouts.days[0].blocks.push({ title: 'Phase 1A', exercises: cards.map(c => Object.assign({ type: 'standard', rx }, c)) }); return P; };
    const SP9 = SPINE.concat([sp('barbell-overhead-press', 'Barbell Overhead Press', 'push-vertical'), sp('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'push-vertical'),
      sp('front-squat', 'Front Squat', 'squat')]);
    const old = (ago, ex, w, extra) => sess(ago, [Object.assign(S(ex, 5, [set(w, 5, 8), set(w, 5, 8)]), extra || {})]);
    const autoOn = async (prog, hist, d) => {
      const { ctx, p } = await H.openProgram(browser, { prog, spine: SP9, hist, w: 390 });
      await H.until(p, dd => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').some(e => e.d === dd && e.auto), 3000, d);
      const recs = await p.evaluate(dd => JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm') || '[]').filter(e => e.d === dd && e.auto && !e.del), d);
      await ctx.close();
      return recs;
    };
    // two of today's cards share the name "Press" with different ids; a 2025 session logged "Press" by name only, then a newer one (so a record files)
    const PRESS = [{ name: 'Press', exId: 'barbell-overhead-press' }, { name: 'Press', exId: 'dumbbell-shoulder-press' }];
    const hP = [old(380, 'Press', 45), old(400, 'Press', 40)];
    const r1 = await autoOn(progWith(PRESS), hP, day(380)), r2 = await autoOn(progWith(PRESS.slice().reverse()), hP, day(380));
    t.check('9: duplicate names with different ids: the historical name-only "Press" record carries no id', r1.length === 1 && !('exId' in r1[0]), JSON.stringify(r1));
    t.check('9: reversing the programme order changes nothing (still no id; it gave the first card\'s id before)', r2.length === 1 && !('exId' in r2[0]) && r1[0].kg === r2[0].kg, JSON.stringify(r2));
    // a historical name reused by a different current exercise: today's "Front Squat" card and an exact Spine entry exist; the 2025 entry is name-only
    const FS = [{ name: 'Front Squat', exId: 'front-squat' }];
    const r3 = await autoOn(progWith(FS), [old(380, 'Front Squat', 70), old(400, 'Front Squat', 60)], day(380));
    t.check('9: a historical name-only entry whose name today\'s card and Spine reuse takes no id (neither the card\'s nor the exact Spine match)', r3.length === 1 && !('exId' in r3[0]), JSON.stringify(r3));
    // an explicit historical id that differs from today's card: the entry's own id is kept
    const r4 = await autoOn(progWith(FS), [old(380, 'Front Squat', 70, { exId: 'front-squat-2025' }), old(400, 'Front Squat', 60)], day(380));
    t.check('9: an explicit historical id that differs from today\'s card stays the entry\'s own (front-squat-2025)', r4.length === 1 && r4[0].exId === 'front-squat-2025', JSON.stringify(r4));
    // and a new session that carries the performed card's id still gives its record that id
    const r5 = await autoOn(progWith(FS), [old(3, 'Front Squat', 75, { exId: 'front-squat' }), old(10, 'Front Squat', 70)], day(3));
    t.check('9: a new session\'s record keeps the performed card\'s id', r5.length === 1 && r5[0].exId === 'front-squat', JSON.stringify(r5));
    // Log a max on a name two of today's cards share with different ids: no id
    const { ctx, p } = await H.openProgram(browser, { prog: progWith(PRESS), spine: SP9, hist: [], w: 390 });
    const lm = await p.evaluate(() => { const i = ceilingPicks('').all.findIndex(c => c.name === 'Press'); openCeilingForm(i, false); return _ceilAdd && _ceilAdd.exId; });
    t.check('9: Log a max on a name two of today\'s cards share with different ids carries no id', lm === '' || lm == null, JSON.stringify(lm));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
