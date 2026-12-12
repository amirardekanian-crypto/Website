// The tour: Amir walks you through (course move, step 11, 2026-12-06; Amir picked direction B). node scripts/headless/tour.js
//
// A clay ring round the REAL control and Amir's green tile right under it, one step at a time, each finished by DOING it: Home's Next up, the
// session bar's Guided, a set's circle (or Guided's Done), the effort keys, the rest, ← Home; a course buyer's safety question and start button
// first. This walks it by doing it, in Guided and in the list, at 390 and 320 px, and fails when a step's control is missing (the tile is only
// ever drawn beside a control that is on the screen). Then: the four tab tiles once, a veteran sees none, the coach's preview none, the demo
// always, Skip tour, the replay row and ?tour=1, a course buyer's c-safe and c-run first, "3 of 8", the ring takes no room, and sits still under
// reduced motion. Only made-up athletes: the harness fixture (rel01_athlete), the demo, and the course fixture of the step-9 check.
// Serve the repo first (python -m http.server 8765 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');
const { runProg } = require('./course-parity-step9.js');

const day = 86400000, ymd = d => new Date(d).toISOString().slice(0, 10);
// A first-timer: cycle 1, no history, dated so Home has a Next up (the fixture's own dates belong to its second cycle).
function fresh() {
  const P = H.fixture();
  P.currentCycleIndex = 0;
  P.cycles.forEach((c, i) => { c.startDate = ymd(Date.now() - 10 * day + i * 35 * day); c.endDate = ymd(Date.now() + 24 * day + i * 35 * day); });
  return P;
}
const t = H.checker();
// Wait for the tour's tile to be the step k (null: no tile), then for any fold or fade to finish: never by the clock.
// A step painted after a timer in the app (the list's next card opens 700 ms after the effort key) is still caught: until() polls up to 3 s.
const tile = async (p, k) => { await H.until(p, k => { const e = document.getElementById('onbHint'); return k === null ? !e : !!e && e.dataset.k === k; }, 3000, k); await H.settle(p); };

// What the tour shows now: the tile, the one ring, and how they sit.
const look = p => p.evaluate(() => {
  const el = document.getElementById('onbHint'), rings = [...document.querySelectorAll('.tour-ring')];
  if (!el) return { none: true, rings: rings.length };
  if (rings[0] && !el.closest('.timer-overlay, .step-overlay')) rings[0].scrollIntoView({ block: 'center' });   // as an athlete would have it on screen
  const ring = rings[0], er = el.getBoundingClientRect(), rr = ring && ring.getBoundingClientRect();
  const cs = ring && getComputedStyle(ring);
  return { k: el.dataset.k, text: el.querySelector('p').textContent.replace(/\s+/g, ' ').trim(), bolds: [...el.querySelectorAll('p b')].map(b => b.textContent.trim()),
    n: (el.querySelector('.sr-only') || {}).textContent, dots: el.querySelectorAll('.onb-dots i').length, on: el.querySelectorAll('.onb-dots i.on').length,
    skip: !!el.querySelector('.onb-skip'), ok: !!el.querySelector('.onb-hint-ok'), avatar: !!el.querySelector('.wn-av'),
    rings: rings.length, ringText: ring ? ring.textContent.replace(/\s+/g, ' ').trim() : '', ringCls: ring ? ring.className + ' #' + ring.id : '',
    outline: cs ? cs.outlineWidth + ' ' + cs.outlineStyle : '', offset: cs ? cs.outlineOffset : '',
    flow: !['fixed', 'absolute'].includes(getComputedStyle(el).position), under: rr ? er.top >= rr.bottom - 6 : false,
    visible: er.width > 0 && er.height > 0 && er.bottom > 0 && er.top < innerHeight, geo: [Math.round(er.top), Math.round(er.bottom), innerHeight, Math.round(((document.getElementById('step-footer')||{getBoundingClientRect(){return{top:0}}}).getBoundingClientRect().top))], over: document.documentElement.scrollWidth - innerWidth };
});
const ringIs = (p, sel) => p.evaluate(s => { const r = document.querySelector('.tour-ring'); return !!r && r.matches(s); }, sel);
const norm = s => String(s || '').replace(/[→←✓✕]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
// A named control is on the ring's own label (the words name real controls).
const named = (L, names) => names.every(b => norm(L.ringText).includes(norm(b)));
// Stage 3 (2026-12-08): the check-in is a card on the day page, no modal. Answer its questions, then the big Start begins (in Guided when the switch is on).
const readiness = async p => {
  await p.evaluate(() => { ['sleep', 'energy', 'soreness'].forEach(k => pickReadiness('1', k, 3)); pickPain('1', false); });
  await p.click('#timer-1 .session-timer-btn:not(.guided)'); await H.until(p, () => (STEP && document.getElementById('stepOverlay').classList.contains('visible')) || !guidedPref()); await H.settle(p);
};
const stateOf = p => p.evaluate(() => onbState());

// The ring takes no room: with it off and on, the page is as tall and the control is where it was.
async function ringTakesNoRoom(label, p) {
  const r = await p.evaluate(() => {
    const el = document.querySelector('.tour-ring'); if (!el) return null;
    const m = () => { const b = el.getBoundingClientRect(), n = document.getElementById('onbHint'), nb = n && n.getBoundingClientRect(); return [document.documentElement.scrollHeight, Math.round(b.top), Math.round(b.left), Math.round(b.width), Math.round(b.height), nb ? Math.round(nb.top) : 0].join(); };
    const a = m(); el.classList.remove('tour-ring'); const b = m(); el.classList.add('tour-ring');
    return { a, b };
  });
  t.check(label + ': the ring takes no room (nothing moves with it off)', !!r && r.a === r.b, JSON.stringify(r));
}

// One step: tile of this key, one ring on the right control, the tile in the flow under it, a dot per step, Skip tour and no Got it.
function step(label, L, k, ringSel, n, total, words) {
  t.check(label + ': the tile is the ' + k + ' step', L.k === k, JSON.stringify(L));
  t.check(label + ': one ring, on ' + ringSel, L.rings === 1 && L.ringCls && L.rings === 1, L.ringCls);
  t.check(label + ': "Step ' + n + ' of ' + total + '", ' + total + ' dots', L.n === 'Step ' + n + ' of ' + total && L.dots === total && L.on === 1, L.n + ' / ' + L.dots);
  t.check(label + ': Skip tour, his photo, no Got it', L.skip && L.avatar && !L.ok);
  // 2.5 px in the sheet; a 1x screen draws an outline whole pixels wide, so it reads 2px there and 2.5 px on a phone
  t.check(label + ': the ring is a 2.5 px outline, 3 px off', /^2(\.5)?px solid/.test(L.outline) && L.offset === '3px', L.outline + ' ' + L.offset);
  t.check(label + ': the tile is in the page flow, in view', (L.flow || k === 'bar') && L.visible, JSON.stringify([L.flow, L.visible, L.geo]));   // the Start step's tile rides above the held Start (UX P1-1)
  t.check(label + ': no sideways scroll', L.over <= 0, L.over);
  if (words) t.check(label + ': the words say ' + words, new RegExp(words).test(L.text), L.text);
}

(async () => {
  const browser = await H.launch();
  const open = (o, w) => H.openProgram(browser, Object.assign({ w: w || 390, h: w === 320 ? 640 : 844, hist: [], stub: { library: H.library() } }, o));

  // ═══ 1. The walk, in Guided: Home, open, Guided, tick, effort, rest, ← Home (at 390 and at 320) ═══
  for (const w of [390, 320]) {
    const L0 = 'Guided ' + w;
    const { ctx, p } = await open({ prog: fresh() }, w);
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goTo('home')); await tile(p, 'open');
    let L = await look(p);
    step(L0 + ' Home', L, 'open', '.dc-go', 1, 6, 'Open Day');
    t.check(L0 + ' Home: it names the button as it is labelled', named(L, L.bolds) && L.bolds.length === 1, JSON.stringify([L.bolds, L.ringText]));
    t.check(L0 + ' Home: the ring is on Next up\'s green button', await ringIs(p, '#home-overview .dc-hero .dc-go'));
    t.check(L0 + ' Home: the tile sits right under Next up', await p.evaluate(() => document.getElementById('onbHint').previousElementSibling === document.querySelector('#home-overview .dc-hero')));
    t.check(L0 + ' Home: nothing over the work (no dimmer, no overlay)', await p.evaluate(() => ![...document.querySelectorAll('body *')].some(e => { const s = getComputedStyle(e); return s.position === 'fixed' && e.offsetWidth >= innerWidth - 2 && e.offsetHeight >= innerHeight - 2 && e.id !== 'screen-home' && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0 && e.id !== 'loading'; })));
    if (w === 390) await ringTakesNoRoom(L0 + ' Home', p);

    await p.click('#home-overview .dc-hero .dc-go'); await tile(p, 'bar');
    L = await look(p);
    step(L0 + ' bar', L, 'bar', '.session-timer-btn:not(.guided)', 2, 6, 'Start');
    t.check(L0 + ' bar: the ring is on Start (the big button)', await ringIs(p, '#timer-1 .session-timer-btn:not(.guided)') && await p.evaluate(() => /Start/.test(document.querySelector('#timer-1 .session-timer-btn:not(.guided)').textContent)));
    t.check(L0 + ' bar: it names Start (bold), says tick each set (List is the normal way, 2026-12-12) and offers Train mode', L.bolds.join() === 'Start' && /Train mode/.test(L.text) && /tick each set/.test(L.text) && /start/i.test(L.ringText), JSON.stringify(L.bolds));
    t.check(L0 + ' bar: the tile sits right under the bar', await p.evaluate(() => document.getElementById('onbHint').previousElementSibling === document.getElementById('timer-1')));
    // a step whose control is gone shows nothing: take both buttons off the bar and ask again
    if (w === 390) {
      await ringTakesNoRoom(L0 + ' bar', p);
      const gone = await p.evaluate(() => { const bar = document.getElementById('timer-1'), keep = bar.innerHTML; bar.querySelectorAll('.session-timer-btn').forEach(b => b.remove()); dropHint(); paintHints('1');
        const r = { tile: !!document.getElementById('onbHint'), ring: document.querySelectorAll('.tour-ring').length }; bar.innerHTML = keep; paintHints('1'); return r; });
      t.check(L0 + ' bar: with the bar\'s buttons gone there is no tile and no ring (a missing control shows nothing)', !gone.tile && gone.ring === 0, JSON.stringify(gone));
      await H.settle(p);
    }
    await p.evaluate(() => { if (!guidedPref()) toggleGuidedPref(); });   // the Guided button shows once the clock runs; before it, the switch
    await readiness(p);
    t.check(L0 + ' Guided opened', await p.evaluate(() => !!STEP && document.getElementById('stepOverlay').classList.contains('visible')));
    L = await look(p);
    t.check(L0 + ' Guided: no tile on the warm-up step (nothing to tick with a set\'s control)', L.none === true && L.rings === 0, JSON.stringify(L));
    await p.click('#step-footer .step-primary-btn'); await tile(p, 'set');
    L = await look(p);
    step(L0 + ' set in Guided', L, 'set', '.step-primary-btn', 3, 6, 'Done · start rest');
    t.check(L0 + ' set in Guided: the ring is on Done and it names Done · Start Rest as labelled', await ringIs(p, '#step-footer .step-primary-btn') && named(L, L.bolds) && L.bolds.length === 1, JSON.stringify([L.bolds, L.ringText]));
    t.check(L0 + ' set in Guided: the tile is under the set row, inside Guided\'s screen', await p.evaluate(() => { const e = document.getElementById('onbHint'); return !!e && !!e.closest('#step-scroll') && e.previousElementSibling.classList.contains('gs-set'); }));
    await p.click('#onbHint p'); await H.settle(p);
    t.check(L0 + ' set in Guided: a tap on the tile does nothing else', await p.evaluate(() => !!document.getElementById('onbHint') && !!STEP));
    if (w === 390) await ringTakesNoRoom(L0 + ' Guided set', p);
    await p.click('#step-footer .step-primary-btn'); await tile(p, 'rpe');   // Done · Start Rest: the set is ticked, the rest opens
    L = await look(p);
    step(L0 + ' effort on the rest screen', L, 'rpe', '.tl-rpe', 4, 6, 'How hard');
    t.check(L0 + ' effort: the ring is on the 6 to 10 keys, under the rest screen\'s log', await ringIs(p, '#timerLog .tl-rpe') && await p.evaluate(() => document.getElementById('onbHint').previousElementSibling.id === 'timerLog'));
    await p.click('#timerLog .tl-rpe-btn[data-rpe="8"]'); await tile(p, 'rest');
    L = await look(p);
    step(L0 + ' rest in Guided', L, 'rest', '#startStopBtn', 5, 6, 'rest is timed');
    t.check(L0 + ' rest: the ring is on I’m ready (Guided has no Skip now), named as labelled', await ringIs(p, '#startStopBtn') && L.bolds.join() === "I'm ready" && /ready/i.test(L.ringText), JSON.stringify([L.bolds, L.ringText]));
    t.check(L0 + ' rest: the tile is under the green band, first on the paper', await p.evaluate(() => document.getElementById('onbHint').parentElement.classList.contains('timer-paper')));
    await p.click('#startStopBtn'); await H.until(p, () => onbState().rest === 1, 2000);   // I'm ready: the rest is over
    t.check(L0 + ' rest skipped: the rest step is done', (await stateOf(p)).rest === 1, JSON.stringify(await stateOf(p)));
    await p.click('#stepOverlay .step-exit'); await tile(p, 'home');   // out of Guided: the day, the slim bar, a set logged
    L = await look(p);
    step(L0 + ' home', L, 'home', '.day-view-back', 6, 6, 'Need your phone');
    t.check(L0 + ' home: the ring is on the back arrow, named as labelled', await ringIs(p, '#day-view-card .day-view-back') && L.bolds.join() === 'Back to Home', JSON.stringify([L.bolds, L.ringText]));
    t.check(L0 + ' home: the tile sits in the day page', await p.evaluate(() => document.getElementById('onbHint').parentElement === document.getElementById('day-view-card') || !!document.getElementById('onbHint').closest('#day-view')));
    await p.click('#day-view-card .day-view-back'); await tile(p, null);
    L = await look(p);
    const st = await stateOf(p);
    t.check(L0 + ' ← Home: the tour is over: no tile, no ring, six steps done', L.none && L.rings === 0 && ['open', 'bar', 'set', 'rpe', 'rest', 'home'].every(k => st[k] === 1), JSON.stringify(st));
    t.check(L0 + ' no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ 2. The walk in the list: Start, a set's circle, the effort strip, the rest (its ✕), ← Home ═══
  {
    const { ctx, p } = await open({ prog: fresh() });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => openDayView('1')); await tile(p, 'bar');
    let L = await look(p);
    t.check('list: opening a day by any door is the first step done (the tile is the bar\'s)', L.k === 'bar' && (await stateOf(p)).open === 1, JSON.stringify([L.k, await stateOf(p)]));
    await readiness(p);   // answers the check-in card, then Start
    L = await look(p);
    t.check('list: the clock started, so the bar step is done and no card is open yet: no tile', L.none === true, JSON.stringify(L));
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.scrollIntoView({ block: 'center' }); })()`); await tile(p, 'set');
    L = await look(p);
    step('list set', L, 'set', '.ex-set-check', 3, 6, 'circle');
    t.check('list set: the ring is on the set\'s circle and the tile sits under its row', await ringIs(p, '.ex-set-row.live .ex-set-check') && await p.evaluate(() => document.getElementById('onbHint').previousElementSibling.classList.contains('ex-set-row')));
    t.check('list set: the words are the row\'s own (weight, then reps)', /Weight in, set done: tap the circle\. One tap means done as written\. Different reps\? Type them first\./.test(L.text), L.text);
    await ringTakesNoRoom('list set', p);
    await p.click('#onbHint p'); await H.settle(p);
    t.check('list set: a tap on the tile never folds the card under it', await p.evaluate(`!${H.card('Barbell Back Squat')}.classList.contains('collapsed')`));
    await p.click('.tour-ring'); await tile(p, 'rpe');   // the circle: the set is ticked as written
    L = await look(p);
    step('list effort', L, 'rpe', '.ex-set-rpe', 4, 6, 'How hard');
    t.check('list effort: the ring is on the 6 to 10 keys', await ringIs(p, '.ex-set-row.rpe-open .ex-set-rpe'));
    await p.evaluate(() => document.querySelector('.tour-ring [data-rpe="8"]').click()); await tile(p, 'home');
    L = await look(p);
    t.check('list: with the effort in, the rest\'s control is not on the screen, so the next step to show is ← Home', L.k === 'home' && L.n === 'Step 6 of 6', JSON.stringify([L.k, L.n]));
    await p.evaluate(() => openRest(60, 'Barbell Back Squat', null)); await tile(p, 'rest');
    L = await look(p);
    step('list rest', L, 'rest', '#startStopBtn', 5, 6, 'rest is timed');
    t.check('list rest: the ring is on Im ready (the list\'s timer has no Skip), named so', await ringIs(p, '#startStopBtn') && L.bolds.join() === "I'm ready", JSON.stringify(L.bolds));
    await p.click('#startStopBtn'); await H.until(p, () => onbState().rest === 1 && !document.querySelector('.timer-paper > #onbHint'), 2000);
    t.check('list rest: closing the rest is the rest step done, and the tile leaves with it', (await stateOf(p)).rest === 1 && (await p.evaluate(() => !document.querySelector('.timer-paper > #onbHint'))));
    L = await look(p);
    t.check('list: back in the day, the back arrow is the step', L.k === 'home' && await ringIs(p, '.day-view-back'), JSON.stringify(L.k));
    await p.click('#day-view-card .day-view-back'); await H.until(p, () => onbState().home === 1, 2000);
    t.check('list ← Home: done, nothing left on screen', (await look(p)).none && (await stateOf(p)).home === 1);
    t.check('list: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ 3. Skip tour, the replay row, ?tour=1, a veteran, the preview, the demo ═══
  {
    const { ctx, p } = await open({ prog: fresh() });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goTo('home')); await tile(p, 'open');
    await p.click('#onbHint .onb-skip'); await tile(p, null);
    let L = await look(p), st = await stateOf(p);
    t.check('Skip tour: the tile and the ring go, every step is marked seen', L.none && L.rings === 0 && ['open', 'bar', 'set', 'rpe', 'rest', 'home'].every(k => st[k] === 1), JSON.stringify(st));
    await p.evaluate(() => openDayView('1')); await H.settle(p);
    t.check('Skip tour: nothing in the day either', (await look(p)).none === true);
    await p.evaluate(() => { closeDayView(); openHelp(); }); await H.until(p, () => document.querySelector('#hist-overlay .help-tour'));
    const row = await p.evaluate(() => { const r = document.querySelector('#hist-overlay .help-tour'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : null; });
    t.check('replay: How the app works has "Show me the tour again"', /Show me the tour again/.test(row || ''), row);
    await p.click('#hist-overlay .help-tour'); await tile(p, 'open');
    L = await look(p); st = await stateOf(p);
    t.check('replay: the sheet closes, Home is up and the tour starts again at its first step', L.k === 'open' && L.n === 'Step 1 of 6' && !st.open && !st.bar && !st.home && !(await p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible'))), JSON.stringify([L.k, st]));
    t.check('replay: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // a veteran (the fixture: a later cycle and a finished session)
    const { ctx, p } = await open({ prog: H.fixture(), hist: H.HISTORY });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goTo('home')); await H.settle(p);
    t.check('veteran: Home has no tile and no ring', (await look(p)).none && (await look(p)).rings === 0);
    await p.evaluate(() => openDayView('1')); await H.settle(p);
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); })()`); await H.settle(p);
    t.check('veteran: the day has no tile, even on the open card and the bar', (await look(p)).none && (await look(p)).rings === 0);
    const st = await stateOf(p);
    t.check('veteran: every step is marked done at once (as before)', ['open', 'bar', 'set', 'rpe', 'rest', 'home'].every(k => st[k] === 1), JSON.stringify(st));
    for (const s of ['plan', 'workouts', 'notes']) { await p.evaluate(x => goTo(x), s); await H.settle(p); }
    t.check('veteran: no tab tile on Progress, Library or Coach', await p.evaluate(() => !document.querySelector('.onb-tab')));
    // and the replay shows a veteran the tour, on purpose
    await p.evaluate(() => { closeDayView(); openHelp(); }); await H.until(p, () => document.querySelector('#hist-overlay .help-tour'));
    await p.click('#hist-overlay .help-tour'); await tile(p, 'open');
    t.check('veteran: "Show me the tour again" shows it to them anyway', (await look(p)).k === 'open', JSON.stringify(await look(p)));
    t.check('veteran: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // ?tour=1 starts it again on load, and leaves the address clean
    const { ctx, p } = await open({ prog: H.fixture(), hist: H.HISTORY, query: '?tour=1' });
    await tile(p, 'open');
    const L = await look(p), url = p.url();
    t.check('?tour=1: the tour starts on load (even for a veteran) and the address is clean', L.k === 'open' && !/tour=/.test(url), JSON.stringify([L.k, url]));
    await ctx.close();
  }
  {
    // the coach's preview: none, and nothing written
    const { ctx, p } = await open({ prog: fresh() });
    await p.evaluate(() => { window.IS_PREVIEW = true; localStorage.removeItem(ATHLETE_ID + '_onb'); goTo('home'); paintWeek(); openDayView('1'); goTo('plan'); goTo('workouts'); }); await H.settle(p);
    const r = await p.evaluate(() => ({ tile: !!document.getElementById('onbHint'), tab: !!document.querySelector('.onb-tab'), ring: document.querySelectorAll('.tour-ring').length, wrote: localStorage.getItem(ATHLETE_ID + '_onb') }));
    t.check('the coach\'s preview: no tile, no tab tile, no ring, nothing written', !r.tile && !r.tab && r.ring === 0 && r.wrote === null, JSON.stringify(r));
    await ctx.close();
  }
  {
    // the demo is always someone new
    const P = H.fixture();
    const { ctx, p } = await open({ prog: P, hist: H.HISTORY, query: '?client=demo', stub: { demo: P, library: H.library() } });
    await p.evaluate(() => { goTo('home'); openDayView('1'); }); await tile(p, 'bar');   // (the stub's demo has no Next up to ring, so its day is opened)
    const L = await look(p);
    t.check('the demo: the tour shows (everyone is new there), even with history and a later cycle', L.k === 'bar' && L.dots === 6 && L.n === 'Step 2 of 6', JSON.stringify(L));
    await ctx.close();
  }

  // ═══ 4. The other tabs explain themselves once ═══
  {
    const { ctx, p } = await open({ prog: fresh() });
    p.setDefaultTimeout(8000);
    const tabTile = () => p.evaluate(() => { const e = [...document.querySelectorAll('.onb-tab')]; return { n: e.length, k: e[0] && e[0].dataset.k, text: e[0] && e[0].querySelector('p').textContent.trim(), ok: !!(e[0] && e[0].querySelector('.onb-hint-ok')),
      skip: !!(e[0] && e[0].querySelector('.onb-skip')), dots: !!(e[0] && e[0].querySelector('.onb-dots')), top: e[0] ? Math.round(e[0].getBoundingClientRect().top) : -1, scr: e[0] ? e[0].closest('.screen').id : '' }; });
    const sentence = n => n >= 1;
    const tabs = [['plan', 'tab_plan', /your cycle: the weeks, your records and your weight/, 'screen-plan'], ['workouts', 'tab_library', /Workouts to train, the Playbook to read, and every exercise/, 'screen-workouts']];   // the Coach tab has no tile since stage 5 (2026-12-08): the thread and the WhatsApp card are its own welcome
    for (const [s, k, re, scr] of tabs) {
      await p.evaluate(x => goTo(x), s); await H.until(p, () => document.querySelector('.onb-tab'), 2000); await H.settle(p);
      let r = await tabTile();
      t.check(s + ': one tile, with Got it (and no Skip tour, no dots), words for what the tab holds', r.n === 1 && r.k === k && re.test(r.text) && r.ok && !r.skip && !r.dots && r.scr === scr, JSON.stringify(r));
      t.check(s + ': it is at the top of the tab', r.top >= 0 && r.top < 420, r.top);
      if (s === 'plan') {
        await p.click('.onb-tab .onb-hint-ok'); await H.until(p, () => !document.querySelector('.onb-tab'), 2000);
        t.check('plan: Got it takes it away and marks it', (await tabTile()).n === 0 && (await stateOf(p)).tab_plan === 1);
      } else {
        await p.evaluate(() => goTo('home')); await H.settle(p);   // left without Got it: it was seen
        t.check(s + ': leaving the tab marks it seen', (await stateOf(p))[k] === 1, JSON.stringify(await stateOf(p)));
      }
      await p.evaluate(() => goTo('home')); await H.settle(p);
      await p.evaluate(x => goTo(x), s); await H.settle(p);
      r = await tabTile();
      t.check(s + ': the second visit has no tile', r.n === 0, JSON.stringify(r));
    }
    await p.evaluate(() => goTo('notes')); await H.settle(p);
    t.check('notes: no tab tile on the Coach tab (stage 5: it is Amir\'s thread, not a screen to explain)', (await tabTile()).n === 0);
    // Crew: the tab exists only while the Bell answers, so ask the screen directly
    await p.evaluate(() => { paintTabTile('crew'); });
    const c = await p.evaluate(() => { const e = document.querySelector('#screen-crew .onb-tab'); return e ? { k: e.dataset.k, text: e.querySelector('p').textContent, ok: !!e.querySelector('.onb-hint-ok'), after: e.previousElementSibling.className } : null; });
    t.check('crew: the tile in the same look, under the head, with Got it', !!c && c.k === 'tab_crew' && /crew's place/.test(c.text) && c.ok && /crew-head/.test(c.after), JSON.stringify(c));
    t.check('tabs: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ 5. A course buyer: the safety question and the start button first, "3 of 8" ═══
  {
    const P = runProg(H, { k: null });   // not started: a run, no dates; the course's start page and safety question
    const { ctx, p } = await open({ prog: P });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goTo('home')); await H.settle(p);
    let L = await look(p);
    t.check('buyer: on Home, with the course waiting for the answer and the run not started, no Open Day tile', L.none === true, JSON.stringify(L));
    const list = await p.evaluate(() => onbTourList());
    t.check('buyer: the tour has eight steps, c-safe and c-run first', list.length === 8 && list[0] === 'c-safe' && list[1] === 'c-run' && list[2] === 'open', JSON.stringify(list));
    await p.evaluate(() => openSafetyGate()); await tile(p, 'c-safe');
    L = await look(p);
    step('buyer gate', L, 'c-safe', '#cs-none', 1, 8, 'One question before anything else');
    // The tile goes under BOTH answers since the new-customer walk (2026-12-07): under the first it split None of these from Yes, one is.
    t.check('buyer gate: the ring is on None of these, let\'s start, and the tile is under both answers', await ringIs(p, '#cs-none') && await p.evaluate(() => document.getElementById('onbHint').previousElementSibling.id === 'cs-yes'));
    await p.click('#cs-none'); await tile(p, 'c-run');   // answered: the start page, no day waiting
    L = await look(p);
    step('buyer start', L, 'c-run', '#cs-startrun', 2, 8, 'weeks start when you press this');
    t.check('buyer start: the ring is on Start week 1 today', await ringIs(p, '#cs-startrun') && /Start week 1 today/.test(L.ringText), L.ringText);
    t.check('buyer start: the safety step is done', (await stateOf(p))['c-safe'] === 1);
    // the run starts (the server's answer is a programme with startedOn): the step is done and the tile is gone
    await p.evaluate(() => { DATA_SRC.run.startedOn = new Date().toISOString().slice(0, 10); paintHints(null); }); await H.settle(p);
    t.check('buyer: a started run marks c-run done', (await stateOf(p))['c-run'] === 1 && (await look(p)).none === true);
    t.check('buyer: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // started, safety answered, Next up is a day: "3 of 8", and a test day is worded for the test
    const P = runProg(H, { k: 1 });
    const seed = { _safety: { answer: 'none', at: new Date().toISOString() } };
    const { ctx, p } = await open({ prog: P, seed });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goTo('home')); await tile(p, 'open');
    let L = await look(p);
    step('buyer open', L, 'open', '.dc-go', 3, 8, 'Open Day');
    await p.evaluate(() => { const d = DATA.workouts.days.find(x => String(x.id) === document.querySelector('#home-overview .dc-hero').dataset.dc); d.testDay = true; dropHint(); paintHints(null); }); await H.settle(p);
    L = await look(p);
    t.check('buyer: Next up a test day: the words are for a test day', L.k === 'open' && /Your first session is a test day\. Warm up, then the tests\./.test(L.text) && await ringIs(p, '.dc-go'), L.text);
    t.check('buyer: the course ring reads the same on test days (3 of 8)', L.n === 'Step 3 of 8', L.n);
    await ctx.close();
  }

  // ═══ 6. The ring sits still when the phone asks for less motion ═══
  for (const reduced of [false, true]) {
    const { ctx, p } = await open({ prog: fresh(), reduced });
    await p.evaluate(() => goTo('home')); await H.until(p, () => document.querySelector('.tour-ring'));
    const a = await p.evaluate(() => { const r = document.querySelector('.tour-ring'); return r ? getComputedStyle(r).animationName : null; });
    t.check(reduced ? 'reduced motion: the ring does not pulse' : 'the ring pulses', reduced ? a === 'none' : (!!a && a !== 'none'), a);
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); t.report(); process.exit(2); });
