// Every timed exercise has its timer (Amir, 2026-11-29: "can we add that timer for every exercise that is timed? ... in ehsan ardakani
// program he asked for the same timer for his march in place exercise"). A warm-up row with a time dose ("March in Place · 4 min") counts on
// the hold screen from its own circle, as a timed set does (holdGate(), row null), and ticks the row at 0. Its number still ticks at once and
// stops a running clock. A clock of a minute or more reads 4:00 on the screen and a small 4:00 in the circle; ten minutes or more fit inside the ring.
// A range ("30-45 s") gets no timer. A set's hold keeps the word Hold.
// THE TIME IS THE BUTTON (Amir, 2026-12-11, direction A of the Timer board): the timer starts from the written time itself, a pill with a play
// mark (.hold-pill), on a warm-up row, on each set row (that set's timer) and on a superset's or circuit's movement (its timer, which ticks
// nothing at 0 and says the round and what comes next). At 0 the ring shows a tick for a moment, then the screen closes.
// Serve the repo first (python -m http.server 8851 --bind 127.0.0.1; BASE=http://127.0.0.1:8851; PLAYWRIGHT and CHROMIUM, see lib.js), then:
//   node scripts/headless/timed-rows.js
'use strict';
const H = require('./lib');
const t = H.checker();

const ROW = 'Rowing', MARCH = 'March in Place', BIKE = 'Bike', RANGE = 'Jump Rope', PLANK = 'Side Plank', SUPER = 'Core Superset';
function prog() {
  const P = H.fixture();
  const blocks = P.workouts.days[0].blocks;
  blocks[0].exercises[0].rx = { time: '2 s' };
  blocks[0].exercises.push({ name: MARCH, type: 'simple', rx: { time: '4 min' } },
    { name: BIKE, type: 'simple', rx: { time: '30 min' } },
    { name: RANGE, type: 'simple', rx: { time: '30-45 s' } });
  blocks[2].exercises.find(e => e.name === PLANK).rx = { sets: 2, time: '2 s', side: true, rest: 30 };
  blocks[2].exercises.push({ name: SUPER, type: 'circuit', rx: { rounds: 2, rest: 45 }, items: [
    { name: 'Dead Bug Hold', rx: { time: '2 s' } }, { name: 'Half Kneeling Pallof Press', exId: 'half-kneeling-pallof-press', rx: { reps: 8, side: true } }] });
  return P;
}
const timerBtn = nm => `${H.card(nm)}.querySelector('.hold-pill')`;
const tick = nm => `${H.card(nm)}.querySelector('.row-tick')`;
const row = (p, nm) => p.evaluate(`(() => { const c = ${H.card(nm)}, b = c.querySelector('.row-tick'); return { hold: c.dataset.hold || '', checked: c.classList.contains('checked'),
  holding: b.classList.contains('holding'), mins: b.classList.contains('mins'), text: b.textContent, label: b.getAttribute('aria-label') }; })()`);
const screen = p => p.evaluate(() => { const o = document.getElementById('holdOverlay'), d = document.getElementById('holdDisplay'), ring = o.querySelector('.timer-ring');
  return { open: o.classList.contains('visible'), num: d.textContent, phase: document.getElementById('holdPhase').textContent, set: document.getElementById('holdSet').textContent,
    name: document.getElementById('holdName').textContent, next: document.getElementById('holdNext').textContent, done: o.classList.contains('done'), long: d.classList.contains('long'),
    dw: d.getBoundingClientRect().width, rw: ring.getBoundingClientRect().width }; });
const tap = async (p, sel) => { await p.evaluate(`${sel}.scrollIntoView({ block: 'center' })`); await p.waitForTimeout(100);
  const h = await p.evaluateHandle(sel); await h.asElement().click(); };

(async () => {
  const browser = await H.launch();
  for (const [w, h] of [[390, 844], [360, 600]]) {
    const { ctx, p } = await H.openProgram(browser, { w, h, prog: prog(), hist: [], stub: { library: H.library() } });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => { openDayView('1'); try { hideAaToast(); } catch (e) {} });
    await p.evaluate(() => { const w = document.querySelector('#day-view .dv-warm'); if (w) toggleWarm(w, true); });   // the warm-up list opens folded since the redesign
    await p.waitForTimeout(400);

    const ds = await p.evaluate(`({ row: ${H.card(ROW)}.dataset.hold, march: ${H.card(MARCH)}.dataset.hold, bike: ${H.card(BIKE)}.dataset.hold, range: ${H.card(RANGE)}.dataset.hold || '' })`);
    t.check(`a timed warm-up row carries its seconds, a range carries none (${w}x${h})`, ds.row === '2' && ds.march === '240' && ds.bike === '1800' && ds.range === '', JSON.stringify(ds));

    // a short one, left to run out
    await tap(p, timerBtn(ROW)); await p.waitForTimeout(300);
    let r = await row(p, ROW), sc = await screen(p);
    t.check(`a tap on a timed warm-up row's circle opens the timer with 3-2-1 and ticks nothing yet (${w}x${h})`, r.holding && r.text === '3' && !r.checked && sc.open && sc.num === '3' && /Get ready/.test(sc.phase) && sc.name === ROW, JSON.stringify([r, sc]));
    t.check(`…the name is the screen's title and the dose is under the ring (${w}x${h})`, sc.name === ROW && sc.set === '2 s', JSON.stringify(sc));
    await p.waitForTimeout(3300);
    sc = await screen(p);
    t.check(`…then counts, under Go (${w}x${h})`, sc.open && /^[12]$/.test(sc.num) && sc.phase === 'Go', JSON.stringify(sc));
    await H.until(p, () => document.getElementById('holdOverlay').classList.contains('done'), 4000);   // the app's own clock runs out
    r = await row(p, ROW); sc = await screen(p);
    t.check(`…at 0 the row ticks itself and the ring shows a tick for a moment (${w}x${h})`, r.checked && sc.open && sc.done, JSON.stringify([r, sc]));
    await H.until(p, () => !document.getElementById('holdOverlay').classList.contains('visible'), 2000);
    r = await row(p, ROW); sc = await screen(p);
    t.check(`…then the screen closes (${w}x${h})`, r.checked && !r.holding && !sc.open && r.label === `Tick ${ROW}`, JSON.stringify([r, sc]));
    await tap(p, tick(ROW)); await p.waitForTimeout(300);
    r = await row(p, ROW); sc = await screen(p);
    t.check(`a ticked row's circle unticks, with no clock (${w}x${h})`, !r.checked && !r.holding && !sc.open, JSON.stringify([r, sc]));

    // the timer is a choice (Amir, 2026-12-04): the circle only ticks, the Timer button counts
    await tap(p, tick(ROW)); await p.waitForTimeout(300);
    r = await row(p, ROW); sc = await screen(p);
    t.check(`a timed row's circle ticks at once, with no timer (${w}x${h})`, r.checked && !r.holding && !sc.open, JSON.stringify([r, sc]));
    const hid = await p.evaluate(`(() => { const s = getComputedStyle(${timerBtn(ROW)}); return s.pointerEvents + ' ' + s.backgroundColor; })()`);
    t.check(`…and a ticked row's time is plain words again, not a button to tap (${w}x${h})`, /^none rgba\(0, 0, 0, 0\)$/.test(hid), hid);
    await tap(p, tick(ROW)); await p.waitForTimeout(300);   // unticked again
    const lbl = await p.evaluate(`(${timerBtn(MARCH)}).textContent.trim()`);
    t.check(`the time is the pill: it says the dose, once (${w}x${h})`, lbl === '4 min' && await p.evaluate(`${H.card(MARCH)}.querySelectorAll('.ex-numline b').length`) === 0, lbl);

    // minutes
    await tap(p, timerBtn(MARCH)); await p.waitForTimeout(3500);
    r = await row(p, MARCH); sc = await screen(p);
    t.check(`four minutes read 4:00 / 3:59 on the screen and a small 4:00 in the circle (${w}x${h})`, /^(4:00|3:59|3:58)$/.test(sc.num) && /^(4:00|3:59|3:58)$/.test(r.text) && r.mins && sc.set === '4 min' && !sc.long, JSON.stringify([r, sc]));
    t.check(`…inside the ring (${w}x${h})`, sc.dw < sc.rw, JSON.stringify(sc));
    // the number ticks at once and stops the clock
    await p.evaluate(`${H.card(MARCH)}.querySelector('.check-box').click()`); await p.waitForTimeout(400);
    r = await row(p, MARCH); sc = await screen(p);
    t.check(`the row's number ticks it at once and stops the clock (${w}x${h})`, r.checked && !r.holding && !sc.open, JSON.stringify([r, sc]));
    await p.waitForTimeout(1200);
    r = await row(p, MARCH);
    t.check(`…and it stays ticked (${w}x${h})`, r.checked, JSON.stringify(r));

    // thirty minutes fit, Stop ticks nothing
    await tap(p, timerBtn(BIKE)); await p.waitForTimeout(3500);
    sc = await screen(p);
    t.check(`thirty minutes read 30:00 / 29:59, smaller, inside the ring (${w}x${h})`, /^(30:00|29:5\d)$/.test(sc.num) && sc.long && sc.dw < sc.rw, JSON.stringify(sc));
    await p.click('#holdStopBtn'); await p.waitForTimeout(300);
    r = await row(p, BIKE); sc = await screen(p);
    t.check(`Stop closes it and ticks nothing (${w}x${h})`, !r.checked && !r.holding && !sc.open && r.text === '' && r.label === `Tick ${BIKE}`, JSON.stringify([r, sc]));

    // a range: a plain tick
    await tap(p, tick(RANGE)); await p.waitForTimeout(300);
    r = await row(p, RANGE); sc = await screen(p);
    t.check(`a range's circle ticks at once, no clock (${w}x${h})`, r.checked && !sc.open, JSON.stringify([r, sc]));

    // a set's hold still says Hold
    await p.evaluate(`(() => { const c = ${H.card(PLANK)}; if (c.classList.contains('collapsed')) toggleExpand(c); })()`); await p.waitForTimeout(400);
    await tap(p, timerBtn(PLANK)); await p.waitForTimeout(3300);
    sc = await screen(p);
    t.check(`a set's hold keeps its set line, and says the other side comes next (${w}x${h})`, sc.open && sc.name === PLANK && /Set 1 of 2/.test(sc.set) && /Side 1 of 2/.test(sc.phase) && sc.next === 'Then side 2', JSON.stringify(sc));
    await p.click('#holdStopBtn');
    // each set row's time is its own timer: set 2's pill times set 2
    await tap(p, `${H.card(PLANK)}.querySelectorAll('.ex-set-row')[1].querySelector('.hold-pill')`); await p.waitForTimeout(300);
    sc = await screen(p);
    const c2 = await p.evaluate(`[...${H.card(PLANK)}.querySelectorAll('.ex-set-check')].map(b => b.classList.contains('holding'))`);
    t.check(`a set row's pill times that set (${w}x${h})`, sc.open && /Set 2 of 2/.test(sc.set) && c2.join() === 'false,true', JSON.stringify([sc, c2]));
    await p.click('#holdStopBtn'); await p.waitForTimeout(200);
    t.check(`the old Timer button beside Rest is gone (${w}x${h})`, await p.evaluate(`${H.card(PLANK)}.querySelectorAll('.ex-rest-bottom .hold-start, .ex-rest-bottom .hold-pill').length`) === 0, '');

    // a timed movement in a superset has its timer: the round, what comes next, and nothing ticked at 0 (2026-12-11)
    await p.evaluate(`(() => { const c = ${H.card(SUPER)}; if (c.classList.contains('collapsed')) toggleExpand(c); })()`); await p.waitForTimeout(400);
    const sp = `${H.card(SUPER)}.querySelector('.round-row .hold-pill')`;
    t.check(`a superset's timed movement has its pill (${w}x${h})`, await p.evaluate(`!!(${sp}) && (${sp}).textContent.trim() === '2 s'`), '');
    await tap(p, sp); await p.waitForTimeout(300);
    sc = await screen(p);
    t.check(`…it opens the hold screen with the movement, its round and the next movement (${w}x${h})`, sc.open && sc.name === 'Dead Bug Hold' && sc.set === 'Round 1 of 2 · 2 s' && sc.next === 'Then Half Kneeling Pallof Press', JSON.stringify(sc));
    await H.until(p, () => !document.getElementById('holdOverlay').classList.contains('visible'), 8000);   // the app's own 3-2-1 and 2 s, then its tick
    const rt = await p.evaluate(`({ ticks: roundTicks(${H.card(SUPER)}), checked: ${H.card(SUPER)}.classList.contains('checked'), pill: (${sp}).textContent.trim() })`);
    t.check(`…and at 0 it ticks nothing: the round's circle stays the athlete's (${w}x${h})`, rt.ticks.every(x => !x) && !rt.checked && rt.pill === '2 s', JSON.stringify(rt));

    // shorter / longer (holdAdjust()): the athlete's own time, this run only (Amir, 2026-11-29)
    await tap(p, timerBtn(BIKE)); await p.waitForTimeout(3400);   // 30 min, not yet ticked
    sc = await screen(p);
    const lab = await p.evaluate(() => [...document.querySelectorAll('#holdAdjust button')].map(b => b.textContent.trim()));
    await p.click('#holdMoreBtn'); await p.waitForTimeout(300);
    const up = await screen(p);
    await p.click('#holdLessBtn'); await p.click('#holdLessBtn'); await p.waitForTimeout(300);
    const dn = await screen(p);
    const sec = n => { const m = String(n).split(':'); return m.length > 1 ? +m[0] * 60 + +m[1] : +n; };
    t.check(`a 30 minute timer shows − 1:00 and + 1:00 (${w}x${h})`, lab.join('|') === '− 1:00|+ 1:00', lab.join('|'));
    t.check(`+ adds a minute to what is left, − takes it off, the card's own dose stays (${w}x${h})`,
      sec(sc.num) >= 1795 && sec(up.num) >= 1855 && sec(up.num) <= 1860 && sec(dn.num) >= 1735 && sec(dn.num) <= 1740 && await p.evaluate(`${H.card(BIKE)}.dataset.hold`) === '1800', JSON.stringify([sc.num, up.num, dn.num]));
    await p.click('#holdFinishBtn'); await p.waitForTimeout(300);
    r = await row(p, BIKE); sc = await screen(p);
    t.check(`Finish ticks the row at once and closes the screen (${w}x${h})`, r.checked && !r.holding && !sc.open, JSON.stringify([r, sc]));
    await tap(p, tick(BIKE)); await p.waitForTimeout(300);   // unticked again
    await tap(p, timerBtn(BIKE)); await p.waitForTimeout(3400);
    await p.click('#holdStopBtn'); await p.waitForTimeout(200);
    const lo = await p.evaluate(() => { const g = document.getElementById('holdAdjust'); return g ? g.querySelectorAll('button').length : 0; });
    t.check(`the buttons stay on the screen for the next timer (${w}x${h})`, lo === 2, String(lo));

    t.check(`no page errors (${w}x${h})`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
