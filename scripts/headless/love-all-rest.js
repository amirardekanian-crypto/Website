// Love All round 5 (2026-10-24): two things Amir decided, checked the way the athlete meets them.
//   rest  a tick in the day's list opens NO rest by itself (Amir, 2026-10-25, undoing 2026-10-24: "go back i dont like it"). The card's
//         Rest button opens it, and Guided rests itself. The old "Rest 2:00" pill stays gone.
//   before  a Library session's Before you start is ONE folded row every time (Amir, 2026-12-08; it used to open the first time it was
//         viewed, ws_before_seen), with the one-row head, the count and the "Just for this workout" line.
// Serve the repo first (python -m http.server 8881 --bind 127.0.0.1; BASE=http://127.0.0.1:8881; PLAYWRIGHT and CHROMIUM, see lib.js), then:
//   node scripts/headless/love-all-rest.js
'use strict';
const H = require('./lib');

const t = H.checker();

// The fixture's day 1: Rowing (a simple warm-up), Box Jump x3 (rest 90), Back Squat x4 (150), Split Squat x3 and Pallof x3 (no rest
// written), Side Plank x3 (a timed hold), Mystery Carry x2. Here Pallof, the plank and the carry get a written rest, the split squat none.
function prog() {
  const P = H.fixture();
  const ex = n => P.workouts.days[0].blocks.flatMap(b => b.exercises).find(e => e.name === n);
  ex('Half Kneeling Pallof Press').rx.rest = 45;
  ex('Side Plank').rx.rest = 40;
  ex('Mystery Carry').rx.rest = 30;
  return P;
}
const open = async (browser, extra = {}) => {
  const o = await H.openProgram(browser, Object.assign({ w: 390, h: 844, prog: prog() }, extra));
  o.p.setDefaultTimeout(8000);
  await o.p.evaluate(() => { openDayView('1'); });
  await o.p.waitForTimeout(400);
  return o;
};
const card = H.card;
// Every card open, so a circle is there to click.
const openAll = p => p.evaluate(() => document.querySelectorAll('#day-view .checklist-item.collapsed').forEach(c => toggleExpand(c)));
// A real click on set i's circle of a card (the page scrolls to it first).
async function tick(p, nm, i) {
  await p.evaluate(([nm, i]) => {
    const c = [...document.querySelectorAll('#day-view .checklist-item')].find(c => c.querySelector('.item-name').textContent.trim() === nm);
    c.querySelectorAll('.ex-set-check').forEach((b, k) => b.classList.toggle('__t', k === i));
    try { hideAaToast(); } catch (e) {}
  }, [nm, i]);
  await p.click('.ex-set-check.__t');
  await p.evaluate(() => document.querySelectorAll('.__t').forEach(b => b.classList.remove('__t')));
  await p.waitForTimeout(150);
}
const rest = p => p.evaluate(() => {
  const ov = document.getElementById('timerOverlay');
  return { on: ov.classList.contains('visible'), clock: document.getElementById('timerDisplay').textContent,
    name: document.getElementById('timer-exercise-name').textContent, running: timerRunning, ends: timerEndsAt };
});
const close = async p => { await p.click('#startStopBtn'); await p.waitForTimeout(150); };

async function restTests(browser) {
  let { ctx, p } = await open(browser);
  await openAll(p);
  // A pill above the tab bar is not here and not in the code.
  t.check('rest: offerRest() is gone and no Rest 2:00 pill exists', await p.evaluate(() => typeof offerRest === 'undefined' && !document.querySelector('.rest-offer, #restOffer')));
  // 1. a tick in the list opens nothing (Amir, 2026-10-25: "go back i dont like it")
  await tick(p, 'Box Jump', 0);
  let r = await rest(p);
  t.check('rest: a tap on Box Jump set 1 opens no rest by itself', !r.on, JSON.stringify(r));
  t.check('rest: restAfterTick() is gone', await p.evaluate(() => typeof restAfterTick === 'undefined'));
  // 2. the card's Rest button still opens it, running, at the card's time
  await p.evaluate(() => {
    const c = [...document.querySelectorAll('#day-view .checklist-item')].find(c => c.querySelector('.item-name').textContent.trim() === 'Box Jump');
    c.querySelector('.rest-btn').click();
  });
  await p.waitForTimeout(200);
  r = await rest(p);
  t.check('rest: the Rest button opens the rest at 1:30, running', r.on && r.clock === '1:30' && r.running, JSON.stringify(r));
  await close(p);
  t.check('rest: no page errors', p.errs.length === 0, p.errs.join(' | '));
  await ctx.close();

  // 3. Guided rests itself, once per set
  ({ ctx, p } = await open(browser));
  await p.evaluate(() => { window.__shows = 0; const s = showTimer; window.showTimer = function () { window.__shows++; return s.apply(this, arguments); }; });
  await p.evaluate(() => { openStepMode('1'); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { if (STEP && STEP.seq[STEP.pos].group) stepPrimary(); });
  await p.waitForTimeout(300);
  const g0 = await p.evaluate(() => window.__shows);
  await p.click('#step-footer .step-primary-btn');
  await p.waitForTimeout(500);
  const g1 = await p.evaluate(() => ({ shows: window.__shows, on: document.getElementById('timerOverlay').classList.contains('visible'), auto: !!timerOnComplete }));
  t.check('rest: Guided\'s Done rests once (one overlay opened, and it is Guided\'s own)', g1.shows - g0 === 1 && g1.on && g1.auto, JSON.stringify([g0, g1]));
  await ctx.close();
}

// ═════════ BEFORE YOU START: one folded row every time (Amir, 2026-12-08; it used to open the first time a session was viewed) ═════════
async function before(browser) {
  const LIB = H.library();
  const FULL = 'strength/full-body-power', OTHER = 'mobility/everyday-mobility';
  const view = (p, k) => p.evaluate(k => { goTo('workouts'); openWorkout(k); }, k).then(() => p.waitForTimeout(800));
  const info = p => p.evaluate(() => {
    const b = document.getElementById('ws-before-btn'), body = document.getElementById('ws-before-body');
    return { exp: b.getAttribute('aria-expanded'), vis: !!body.getClientRects().length, n: document.getElementById('ws-before-n').textContent,
      safety: b.querySelector('.wb-s').textContent, h: Math.round(b.getBoundingClientRect().height), seen: localStorage.getItem('ws_before_seen') };
  });
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, stub: { library: LIB } });
    p.setDefaultTimeout(8000);
    await p.evaluate(() => goLibrary()); await p.waitForTimeout(900);
    await view(p, FULL);
    const a1 = await info(p);
    t.check('before: the first time a session is viewed it is one folded row (text hidden), with the count on it (stage 6: the row says only "Before you start" and the count)',
      a1.exp === 'false' && !a1.vis && /^\d+ things?$/.test(a1.n) && a1.safety === a1.n && a1.h >= 44, JSON.stringify(a1));
    t.check('before: the phone keeps no ws_before_seen any more', a1.seen === null, a1.seen);
    await view(p, FULL);
    const a2 = await info(p);
    t.check('before: viewed again it is the same folded row', a2.exp === 'false' && !a2.vis && a2.n === a1.n && a2.safety === a1.safety, JSON.stringify(a2));
    await p.click('#ws-before-btn'); await p.waitForTimeout(200);
    t.check('before: a tap opens it, and the next view folds it again', (await info(p)).exp === 'true' && (await view(p, FULL), (await info(p)).exp === 'false'));
    await view(p, OTHER);
    const o1 = await info(p);
    t.check('before: another session is folded too', o1.exp === 'false' && !o1.vis, JSON.stringify(o1));
    t.check('before: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
}

(async () => {
  const browser = await H.launch();
  await restTests(browser);
  await before(browser);
  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
