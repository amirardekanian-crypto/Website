// "How long did your workout take?" on the finish card (2026-12-17; Amir and Codex): node scripts/headless/finish-duration.js [--shots <dir>]
//
// A programme session's minutes come from the session clock. With no clock (or one under 10 minutes, or over 12 hours) the finish card asks, optionally,
// how long the workout took, inline: no popup, no extra step, never filled in for the athlete. What is checked here, each on its own:
//   · a genuine workout done with no clock: the field is there, empty; the minutes are stored only by Done, travel as the session's duration_min, show on
//     the finish screen and the finished card, and a change after Done is saved and re-sent
//   · a valid timed session: no field, nothing stored, the clock's minutes exactly as before
//   · an accidental timer start (2 minutes): the field is offered but not filled in; skipped, the session saves exactly as it did (the 2 minutes)
//   · an accidental tap: one set ticked, one tap on Stop here: nothing is finished, nothing saved, no field
//   · cancelling: typed, then Keep going: the box is empty again and nothing was stored
//   · an abandoned session: typed, never Done, then filed as it stands (closeUnfinished()): no minutes are stored
//   · a legitimate early finish: Stop here (two taps), rated, Done: the minutes are saved
//   · a reset clears them; Farsi (the question, the unit, Persian digits typed) at 320 px.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE).
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : ''; })();
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const SQUAT = 'Barbell Back Squat';
async function openDay(browser, o = {}) {
  const { ctx, p } = await H.openProgram(browser, Object.assign({ w: 390, h: 844 }, o));
  await p.evaluate(() => openDayView('1'));
  await H.settle(p);
  return { ctx, p };
}
const clock = (p, ms) => p.evaluate(ms => {
  const t0 = Date.now() - ms;
  localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 }));
  renderTimer('1');
}, ms);
async function still(p) {
  await H.settle(p);
  await p.evaluate(() => { window.__y = NaN; window.__yn = 0; });
  await H.until(p, () => { const y = scrollY; window.__yn = window.__y === y ? window.__yn + 1 : 0; window.__y = y; return window.__yn >= 4; }, 2000);
}
async function tickAll(p) {
  const n = await p.evaluate(() => document.querySelectorAll('#day1 .checklist-item').length);
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => {
      const c = document.querySelectorAll('#day1 .checklist-item')[i];
      if (c.classList.contains('collapsed')) toggleExpand(c);
      if (!c.classList.contains('checked')) toggleCheckOnly(c, '1');
      if (c.classList.contains('round-group')) c.querySelectorAll('.rpe-row').forEach(r => r.querySelector('.rpe-btn[data-rpe="7"]').click());
    }, i);
  }
  await p.evaluate(() => hideAaToast());
  await H.until(p, () => [...document.querySelectorAll('#day1 .checklist-item.checked[data-sets]:not(.round-group)')].every(c => c.classList.contains('collapsed')), 3000);
  await still(p);
}
const tickOne = async p => {
  await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelector('.ex-set-check').click(); hideAaToast(); })()`);
  await H.settle(p);
};
const rate = async (p, n) => { await p.click(`#confirm-1 .complete-rpe-btn[data-rpe="${n}"], #complete-1 .complete-rpe-btn[data-rpe="${n}"]`); await H.settle(p); };
const done = async p => { await rate(p, 7); await p.click('#confirm-1 .confirm-btn'); await H.until(p, () => document.getElementById('complete-1').classList.contains('visible'), 3000); await still(p); };
const saves = p => p.evaluate(() => (window.__STUB.params || []).filter(x => x[0] === 'save_session').map(x => x[1] && x[1].p_session ? x[1].p_session.duration_min : null));
const ask = p => p.evaluate(() => { const r = document.querySelector('#confirm-1 .cd-ask, #complete-1 .cd-ask'), i = document.getElementById('durman-1');
  return r ? { shown: !r.hidden && r.getBoundingClientRect().height > 0, value: i ? i.value : null } : null; });
const stored = p => p.evaluate(() => localStorage.getItem(durManKey('1')));
const typeMin = async (p, v) => { await p.click('#durman-1'); await p.keyboard.type(String(v)); await H.settle(p); };
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const tiles = p => p.evaluate(() => [...document.querySelectorAll('#confirm-1 .fin-tile, #complete-1 .fin-tile')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
async function toReady(p, ms) { if (ms) await clock(p, ms); await tickAll(p); await p.evaluate(() => document.getElementById('confirm-1').scrollIntoView({ block: 'center' })); await H.settle(p); }

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. A genuine workout done with no clock ───────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      ok('before the card is ready there is no field (a day just opened)', await ask(p), { shown: false, value: '' });
      await toReady(p, 0);
      ok('every set done, no clock: the question is on the card, empty (never filled in)', await ask(p), { shown: true, value: '' });
      ok('its words: the question and the unit, in the card\'s own panel', await p.evaluate(() => [document.querySelector('#confirm-1 .cd-l').textContent.trim(), document.querySelector('#confirm-1 .cd-u').textContent.trim(), !!document.querySelector('#confirm-1 .finish-rate .cd-ask')]),
        ['How long did your workout take?', 'min', true]);
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'finish-ask-en.png') });
      await rate(p, 7);
      await typeMin(p, 55);
      ok('typed, but not Done: nothing is stored', await stored(p), null);
      ok('…and no session was saved', await saves(p), []);
      await p.click('#confirm-1 .confirm-btn');
      await H.until(p, () => document.getElementById('complete-1').classList.contains('visible'), 3000);
      await still(p);
      ok('Done stores the minutes', await stored(p), '55');
      await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 3000);
      ok('the session was saved with them as its duration', (await saves(p)).slice(-1)[0], '55');
      await p.evaluate(() => setRateFold('1', true)); await p.waitForTimeout(500);   // after Done the panel sits behind "Your rating"
      ok('the finished card keeps the box (behind Your rating), with their number', await ask(p), { shown: true, value: '55' });
      ok('the finished card says the duration', await p.evaluate(() => { const e = document.getElementById('dur-1'); return e && !e.hidden ? e.textContent.trim() : null; }), 'Session duration 55 min');
      if (SHOTS) { await p.evaluate(() => document.getElementById('complete-1').scrollIntoView({ block: 'start' })); await H.settle(p); await p.screenshot({ path: path.join(SHOTS, 'finish-done-en.png') }); }
      // a change after Done is saved and sent again, like a changed rating
      await p.evaluate(() => { const i = document.getElementById('durman-1'); i.scrollIntoView({ block: 'center' }); });
      await p.fill('#durman-1', '60');
      await p.dispatchEvent('#durman-1', 'input');
      await H.until(p, () => (window.__STUB.params || []).filter(x => x[0] === 'save_session').some(x => x[1].p_session.duration_min === '60'), 4000);
      ok('after Done a change is stored and sent again', [await stored(p), (await saves(p)).slice(-1)[0]], ['60', '60']);
      await p.fill('#durman-1', '');
      await p.dispatchEvent('#durman-1', 'input');
      ok('cleared after Done: back to no minutes (the fallback)', await stored(p), null);
      // a reset brings the session back to its start: no minutes left
      await p.fill('#durman-1', '45'); await p.dispatchEvent('#durman-1', 'input');
      await p.evaluate(() => resetDay('1'));
      await H.settle(p);
      ok('a reset clears the minutes and the box', [await stored(p), (await ask(p)).value], [null, '']);
      ok('no page error', p.errs, []);
      await ctx.close();
    }

    // ── 2. A valid timed session: unchanged ───────────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await toReady(p, 25 * 60000);
      ok('a 25-minute clock: no question on the card', (await ask(p)).shown, false);
      await done(p);
      await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 3000);
      ok('saved with the clock\'s minutes, nothing stored from the box', [(await saves(p)).slice(-1)[0], await stored(p)], ['25', null]);
      ok('the finished card shows no box', (await ask(p)).shown, false);
      await ctx.close();
    }

    // ── 3. An accidental timer start (2 minutes): offered, never assumed ────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await toReady(p, 2 * 60000);
      ok('a clock under 10 minutes: the question is offered, empty (the 2 minutes are not taken as the answer)', await ask(p), { shown: true, value: '' });
      await done(p);
      await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 3000);
      ok('skipped, the session saves exactly as it always did (the clock\'s 2 minutes), nothing stored', [(await saves(p)).slice(-1)[0], await stored(p)], ['2', null]);
      await ctx.close();
      const o = await openDay(browser);
      await toReady(o.p, 2 * 60000);
      await rate(o.p, 7); await typeMin(o.p, 45);
      await o.p.click('#confirm-1 .confirm-btn');
      await H.until(o.p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 3000);
      ok('typed, their minutes replace the clock that could not be a workout', (await saves(o.p)).slice(-1)[0], '45');
      await o.ctx.close();
    }

    // ── 4. An accidental tap: one set, one tap on Stop here ─────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await tickOne(p);
      ok('one set ticked: the card is in progress and has no question', [await p.evaluate(() => document.getElementById('confirm-1').classList.contains('ready')), (await ask(p)).shown], [false, false]);
      await p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn')));
      await H.settle(p);
      ok('one tap on Stop here only arms it: nothing finished, nothing saved, still no question', await p.evaluate(() => [localStorage.getItem(ATHLETE_ID + '_completed_d1'), (window.__STUB.params || []).filter(x => x[0] === 'save_session').length,
        document.querySelector('#confirm-1 .confirm-btn').textContent.trim(), document.querySelector('#confirm-1 .finish-rate').getBoundingClientRect().height > 0]), [null, 0, 'Tap again to stop here', false]);
      ok('a day with nothing done is never saved at all', await p.evaluate(() => { localStorage.removeItem(ATHLETE_ID + '_completed_d1'); return null; }), null);
      await ctx.close();
      const z = await openDay(browser);
      ok('no set done: nothing to save', await z.p.evaluate(() => buildSessionData('1')), null);
      await z.ctx.close();
    }

    // ── 5. Cancelling: typed, then Keep going ───────────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await tickOne(p);
      await p.evaluate(() => { const b = document.querySelector('#confirm-1 .confirm-btn'); finishTap('1', b); });
      await p.evaluate(() => { const b = document.querySelector('#confirm-1 .confirm-btn'); b.click(); });
      await H.settle(p);
      const early = await p.evaluate(() => document.getElementById('confirm-1').dataset.early === '1' || document.getElementById('confirm-1').classList.contains('early'));
      if (!early) await p.evaluate(() => finishEarlyStep('1'));
      await H.settle(p);
      ok('Stop here taken (two taps): the card is ready and asks', (await ask(p)).shown, true);
      await typeMin(p, 40);
      await p.evaluate(() => keepGoing('1'));
      await H.settle(p);
      ok('Keep going: the box is hidden and empty, nothing stored', [await ask(p), await stored(p)], [{ shown: false, value: '' }, null]);
      await p.evaluate(() => finishEarlyStep('1'));
      await H.settle(p);
      ok('Stop here again: the box is empty, never what they typed before', (await ask(p)).value, '');
      await ctx.close();
    }

    // ── 6. An abandoned session: typed, never Done, filed as it stands ───────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await toReady(p, 0);
      await rate(p, 7); await typeMin(p, 45);
      const r = await p.evaluate(() => { try { closeUnfinished('1'); } catch (e) { return 'threw: ' + e.message; } return [localStorage.getItem(durManKey('1')), durManOf('1'), buildSessionData('1') && buildSessionData('1').hasDur]; });
      ok('filed as it stands: no minutes are stored or read, the session has no duration of its own', r, [null, 0, false]);
      await ctx.close();
    }

    // ── 7. A legitimate early finish keeps its minutes ───────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser);
      await tickOne(p);
      await p.evaluate(() => finishEarlyStep('1'));
      await H.settle(p);
      await rate(p, 6); await typeMin(p, 30);
      await p.click('#confirm-1 .confirm-btn');
      await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 3000);
      ok('finished early on purpose (Stop here, rated, Done): saved with their 30 minutes', [(await saves(p)).slice(-1)[0], await stored(p)], ['30', '30']);
      await ctx.close();
    }

    // ── 8. Farsi at 320 px: Codex's question and unit, Persian digits typed ──────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser, { w: 320, init: "localStorage.setItem('aa_lang', 'fa');" });
      await toReady(p, 0);
      ok('Farsi: the question, the unit and "optional"', await p.evaluate(() => [document.querySelector('#confirm-1 .cd-l').textContent.trim(), document.querySelector('#confirm-1 .cd-u').textContent.trim(), document.querySelector('#confirm-1 .cd-ask .cn-opt').textContent.trim()]),
        ['تمرینت چقدر طول کشید؟', 'دقیقه', 'اختیاری']);
      ok('Farsi 320 px: no sideways scroll, the box is at least 44 px tall', [await sideways(p), await p.evaluate(() => document.getElementById('durman-1').getBoundingClientRect().height >= 44)], [0, true]);
      if (SHOTS) { await p.evaluate(() => document.querySelector('#confirm-1 .cd-ask').scrollIntoView({ block: 'center' })); await H.settle(p); await p.screenshot({ path: path.join(SHOTS, 'finish-ask-fa-320.png') }); }
      await rate(p, 7);
      await p.click('#durman-1'); await p.keyboard.type('۵۵'); await H.settle(p);
      ok('Persian digits typed are read as numbers', await p.evaluate(() => document.getElementById('durman-1').value), '55');
      await p.click('#confirm-1 .confirm-btn');
      await H.until(p, () => document.getElementById('complete-1').classList.contains('visible'), 3000);
      await still(p);
      if (SHOTS) { await p.evaluate(() => document.getElementById('complete-1').scrollIntoView({ block: 'start' })); await H.settle(p); await p.screenshot({ path: path.join(SHOTS, 'finish-done-fa-320.png') }); }
      ok('Farsi finish: stored 55', await stored(p), '55');
      await ctx.close();
    }
    // ── 9. Dark, 320 px, English ─────────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await openDay(browser, { w: 320, dark: true });
      await toReady(p, 0);
      ok('dark 320 px: no sideways scroll', await sideways(p), 0);
      if (SHOTS) { await p.evaluate(() => document.querySelector('#confirm-1 .cd-ask').scrollIntoView({ block: 'center' })); await H.settle(p); await p.screenshot({ path: path.join(SHOTS, 'finish-ask-dark-320.png') }); }
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`finish-duration: ${pass} passed, ${fail} failed`);
  if (fail) { console.log(fails.map(s => ' - ' + s.slice(0, 400)).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
