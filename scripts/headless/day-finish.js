// The end of a training day and the slim bar (Amir, 2026-10-13: "the leftovers"): node scripts/headless/day-finish.js [--out <dir>]
//
// Three changes, each checked here the way the athlete meets it:
//   1. "Ask me on WhatsApp" is its OWN row under Done on the finish card (.finish-wa) and its own row on the finished card
//      (.complete-wa), outside the fold. Both build the link at tap time, so the note typed in the box comes along.
//   2. After Done the rating and the note fold behind one "Your rating" row (.rate-fold): closed every time the finished card is
//      shown, a line that says what is saved, Send the update and the send status OUTSIDE the fold, a reset brings the panel back.
//   3. Stop here joins Pause, Guided and Reset under ⋯ on the slim bar (.session-timer-finish): two taps (armedTap), the same
//      early step as the finish card's own button (finishEarlyStep), ⋯ folds, the card lands under the bar. With four buttons the
//      open row is a 2 x 2 grid, so a label that changes when it is armed never moves a neighbour between the two taps.
// Fit: every word whole, every button 44 px to hit, no sideways scroll, at 320, 360, 375 and 390 px, light and dark, with and
// without the week's limits row, armed or not, with the clock past an hour. week-notes.js pins the ⋯ row's gap; this adds the rest.
//
// Serve the repo first (python -m http.server 8775 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const SQUAT = 'Barbell Back Squat';
const WIDTHS = [320, 360, 375, 390];
const RDY_AREAS_T = 'ankle & calf|knee|hip & groin|quad|hamstring|low back|shoulder|elbow & wrist';   // the check-in's body list (RDY_AREAS)

// ── a programme with the week's limits row (the back-off week: Max RPE 7 and 1 set fewer, which wraps at 320 px) ──
const loc = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function limitsProg() {
  const P = H.fixture();
  const s = new Date(); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - 31);   // day 31 of 35: the final week
  const e = new Date(s); e.setDate(e.getDate() + 34);
  P.cycles[1].startDate = loc(s); P.cycles[1].endDate = loc(e);
  P.cycles[1].weekNotes = { last: { text: 'One set fewer on every exercise and nothing above RPE 7.', rpeCap: 7, setsDrop: 1 } };
  return P;
}
// A day with no standard exercise has no Guided button: the open row then holds Pause, Reset and Stop here.
function noGuidedProg() {
  const P = H.fixture();
  P.workouts.days[0].blocks = [{ icon: '🚣', title: 'Warm-Up', exercises: [
    { rx: { time: '5 minutes' }, exId: 'rowing', name: 'Rowing', type: 'simple' },
    { rx: { time: '5 minutes' }, name: 'Walk', type: 'simple' }] }];
  return P;
}

// ── helpers ──
async function openDay(browser, o = {}) {
  const { ctx, p } = await H.openProgram(browser, Object.assign({ w: 375, h: 667 }, o));
  await p.evaluate(() => {
    openDayView('1');
    // A WhatsApp link opens a new tab; the test only wants the href the tap builds.
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a.wa-inline')) e.preventDefault(); }, true);
  });
  await H.settle(p);
  return { ctx, p };
}
const clock = (p, ms) => p.evaluate(ms => {   // a running clock that has run `ms` already (default 12 min)
  const t0 = Date.now() - ms;
  localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 }));
  renderTimer('1');
}, ms || 754000);
const tickOne = async p => {
  await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelector('.ex-set-check').click(); hideAaToast(); })()`);
  await H.settle(p);
};
async function tickAll(p) {   // every card in Day 1, the way first-timer.js does it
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
  // A ticked card folds 700 ms later by the app's own timer (foldWhenDone), then the page slides to the finish card: wait for both.
  await H.until(p, () => [...document.querySelectorAll('#day1 .checklist-item.checked[data-sets]:not(.round-group)')].every(c => c.classList.contains('collapsed')), 3000);
  await still(p);
}
// The page is still: no animation running and the scroll stopped for 200 ms (a smooth scrollIntoView runs a few hundred ms).
async function still(p) {
  await H.settle(p);
  await p.evaluate(() => { window.__y = NaN; window.__yn = 0; });
  await H.until(p, () => { const y = scrollY; window.__yn = window.__y === y ? window.__yn + 1 : 0; window.__y = y; return window.__yn >= 4; }, 2000);
}
const R = (p, sel) => p.evaluate(sel => {
  const e = document.querySelector(sel);
  if (!e) return null;
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return { top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, left: Math.round(r.left * 10) / 10, right: Math.round(r.right * 10) / 10,
    w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, shown: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' };
}, sel);
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const T = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const cls = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? [...e.classList] : null; }, sel);
const has = async (p, sel, c) => ((await cls(p, sel)) || []).includes(c);
// The finish card, ready: every card ticked, the way the athlete gets there.
async function toReady(p) {
  await clock(p);
  await tickAll(p);
  await p.evaluate(() => { const c = document.getElementById('confirm-1'); c.scrollIntoView({ block: 'center' }); });
  await H.settle(p);
}
const rate = async (p, n) => { await p.click(`#confirm-1 .complete-rpe-btn[data-rpe="${n}"], #complete-1 .complete-rpe-btn[data-rpe="${n}"]`); await H.settle(p); };
const tapWa = (p, sel) => p.evaluate(sel => {
  const a = document.querySelector(sel);
  if (!a) return null;
  a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return decodeURIComponent(a.getAttribute('href'));
}, sel);
// "Finish" the report as if it had gone: the status says "With your coach", so a change after it offers Send the update.
const reportWent = p => p.evaluate(() => {
  localStorage.removeItem(outboxKey());
  localStorage.setItem(ATHLETE_ID + '_sent_d1', new Date().toISOString());
  localStorage.setItem(ATHLETE_ID + '_sentsig_d1', reportSig('1'));
  paintSendStatus('1');
});
// Tap Done for real: rate 7, then the Done button.
async function done(p, note) {
  await rate(p, 7);
  if (note) { await p.click('#confirm-1 .complete-note-label'); await p.fill('#confirm-1 .complete-note-input', note); await H.settle(p); }
  await p.click('#confirm-1 .confirm-btn');
  await H.until(p, () => document.getElementById('complete-1').classList.contains('visible'), 3000);
  await still(p);
}

// The bar's fit, measured (stage 3b: the black bar at the bottom and the ⋯ menu above it): every visible control 44 px to hit, no word cut,
// nothing overlapping, nothing past the edges. `count` is the rows of the open ⋯ menu.
const fit = p => p.evaluate(() => {
  const bar = document.getElementById('timer-1'), vw = innerWidth;
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const NAMES = [['stbm-pause', 'pause'], ['stbm-rest', 'restm'], ['dv-sw', 'guided'], ['session-timer-ask', 'ask'], ['session-timer-finish', 'finish'], ['session-timer-reset', 'reset'], ['session-timer-btn', 'btn'], ['stb-rest', 'rest'], ['session-timer-more', 'more']];
  const ctl = [...bar.querySelectorAll('.session-timer-btn, .stb-rest, .session-timer-more, .stb-menu .stbm-i')].filter(vis);
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const rows = ctl.map(b => {
    const r = box(b), inner = b.classList.contains('session-timer-btn') ? [] : [b, ...b.querySelectorAll('.sta-txt, span')];
    const nm = NAMES.find(x => b.classList.contains(x[0]));
    return { n: nm ? nm[1] : '', text: b.textContent.trim().replace(/\s+/g, ' '), h: Math.round((r.b - r.t) * 10) / 10, cut: inner.some(x => x.scrollWidth > x.clientWidth + 1), l: r.l, r: r.r, t: r.t, b: r.b };
  });
  const time = bar.querySelector('.session-timer-time');
  const overlaps = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const a = rows[i], b = rows[j];
    if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) overlaps.push(a.n + '/' + b.n);
  }
  const wk = bar.querySelector('.session-timer-week');
  const menuRows = rows.filter(x => !['btn', 'rest', 'more'].includes(x.n));
  return { rows, tooSmall: rows.filter(x => x.h < 43.5).map(x => x.n + ' ' + x.h), cut: rows.filter(x => x.cut).map(x => x.text),
    outside: rows.filter(x => x.l < -0.5 || x.r > vw + 0.5).map(x => x.n), overlaps,
    clockCut: time.scrollWidth > time.clientWidth + 1, clockClear: true, clock: time.textContent,
    barSide: bar.scrollWidth > bar.clientWidth + 1, week: !!(wk && vis(wk)), sideways: document.documentElement.scrollWidth - vw,
    actionRows: menuRows.length, count: menuRows.length };
});
const fitOk = f => !f.tooSmall.length && !f.cut.length && !f.outside.length && !f.overlaps.length && !f.clockCut && f.clockClear && !f.barSide && f.sideways <= 0;
const barOpen = async p => { await H.until(p, () => document.getElementById('timer-1').classList.contains('open'), 2000); await H.settle(p); };
const disarm = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); clearTimeout(b._armT); b.dataset.armed = ''; b.classList.remove('armed'); if (b.dataset.label != null) b.textContent = b.dataset.label; }, sel);

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const shot = (p, name) => p.screenshot({ path: require('path').join(shots, name + '.png'), fullPage: false });

  // ═══ 1. WhatsApp under Done ═══════════════════════════════════════════════════════════════════════════════════════════
  {
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    t.check('in progress: the finish card is small and its WhatsApp row is hidden', await has(p, '#confirm-1', 'partial') && !(await R(p, '#confirm-1 .finish-wa')).shown && !(await R(p, '#confirm-1 .wa-inline')).shown);
    await tickAll(p);
    await p.evaluate(() => document.getElementById('confirm-1').scrollIntoView({ block: 'center' }));
    await H.settle(p);
    t.check('every set done: the card is ready', await has(p, '#confirm-1', 'ready'));
    const m = await p.evaluate(() => {
      const c = document.getElementById('confirm-1'), foot = c.querySelector('.confirm-foot'), wa = c.querySelector('.finish-wa'), a = wa && wa.querySelector('a.wa-inline');
      const done = c.querySelector('.confirm-btn').getBoundingClientRect(), ar = a && a.getBoundingClientRect();
      return { next: foot && foot.nextElementSibling === wa, doneText: c.querySelector('.confirm-btn').textContent, underDone: !!ar && ar.top >= done.bottom - 0.5, gap: ar && Math.round(ar.top - done.bottom),
        h: ar && Math.round(ar.height), inNote: !!c.querySelector('.complete-note .wa-inline'), inRate: !!c.querySelector('.finish-rate .wa-inline'), label: a && a.querySelector('b').textContent,
        shown: !!ar && ar.height > 0, onClick: a && a.getAttribute('onclick'), count: c.querySelectorAll('.wa-inline').length };
    });
    t.check('ready: the WhatsApp row is the card\'s last child, UNDER Done, not inside the note or the rating', m.next && m.shown && !m.inNote && !m.inRate && m.count === 1 && /Done/.test(m.doneText), JSON.stringify(m));
    t.check('ready: the row says "Ask me on WhatsApp", is 64 px tall and builds its link at tap time (sessionWaUrl)', m.label === 'Ask me on WhatsApp' && m.h >= 63 && /sessionWaUrl\('1'\)/.test(m.onClick || ''), JSON.stringify(m));
    // The note typed in the finish card's box comes along (it used to be read from the finished card only).
    await p.click('#confirm-1 .complete-note-label'); await p.fill('#confirm-1 .complete-note-input', 'left knee pinches on the squat');
    const href = await tapWa(p, '#confirm-1 .finish-wa a.wa-inline');
    t.check('ready: the link carries the day, the cycle and the note typed in the box', /^https:\/\/wa\.me\/\d+\?text=/.test(href) && /About Day 1/.test(href) && /left knee pinches on the squat/.test(href), href);
    t.check('ready: the card has no sideways scroll, no page errors', (await sideways(p)) <= 0 && p.errs.length === 0, p.errs.join(' | '));
    await p.screenshot({ path: require('path').join(shots, 'finish-ready-375.png') });
    await ctx.close();
  }
  {   // Finishing early shows it too, and Keep going takes it away again
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    await p.click('#confirm-1 .confirm-btn'); await p.click('#confirm-1 .confirm-btn');
    await H.until(p, () => document.getElementById('confirm-1').classList.contains('early'), 2000); await still(p);
    t.check('finishing early: the card is early and the WhatsApp row shows', await has(p, '#confirm-1', 'early') && (await R(p, '#confirm-1 .finish-wa a.wa-inline')).shown);
    await p.evaluate(() => keepGoing('1')); await H.settle(p);
    t.check('Keep going: back to in progress, the row is hidden', await has(p, '#confirm-1', 'partial') && !(await R(p, '#confirm-1 .finish-wa')).shown);
    await ctx.close();
  }

  // ═══ 2. The finished card: its own WhatsApp row, and the rating behind one row ═════════════════════════════════════════
  {
    const { ctx, p } = await openDay(browser);
    await toReady(p);
    await done(p, 'first note');
    t.check('Done: the day is finished and the finished card shows', await has(p, '#complete-1', 'visible') && await p.evaluate(() => completedHere(localStorage.getItem(ATHLETE_ID + '_completed_d1'))));
    const m = await p.evaluate(() => {
      const c = document.getElementById('complete-1'), q = s => c.querySelector(s), r = e => e && e.getBoundingClientRect();
      const fold = q('.rate-fold'), slot = q('.complete-rate-slot'), wa = q('.complete-wa'), st = q('#send-status-1'), hab = q('#habit-tick-1');
      return { foldText: fold.querySelector('.rf-txt b').textContent, line: fold.querySelector('.rf-line').textContent, exp: fold.getAttribute('aria-expanded'), ctl: fold.getAttribute('aria-controls'),
        slotId: slot.id, open: c.classList.contains('rate-open'), slotShown: r(slot).height > 0, panelInSlot: !!slot.querySelector('.finish-rate'), panelInConfirm: !!document.querySelector('#confirm-1 .finish-rate'),
        waShown: r(wa).height > 0, waBeforeFold: r(wa).bottom <= r(fold).top + 0.5, waAfterStatus: r(wa).top >= r(st).bottom - 0.5, waAfterHabit: !hab || hab.hidden || r(wa).top >= r(hab).bottom - 0.5,
        waInFold: !!(slot.contains(wa) || fold.contains(wa)), waCount: c.querySelectorAll('.wa-inline').length, foldH: Math.round(r(fold).height), tag: fold.tagName };
    });
    t.check('Done: "Your rating" is a closed row (aria-expanded false, aria-controls the slot), the panel waits in the slot', m.tag === 'BUTTON' && m.foldText === 'Your rating' && m.exp === 'false' && m.ctl === m.slotId && !m.open && !m.slotShown && m.panelInSlot && !m.panelInConfirm, JSON.stringify(m));
    t.check('Done: the row reads "7 of 10 · Note: "first note"" and is at least 64 px tall', m.line === '7 of 10 · Note: "first note"' && m.foldH >= 63, JSON.stringify(m));
    // the finish card redesign (Amir, 2026-12-14: "Remove the WhatsApp invitation entirely from the after-Done screen"): the row is in the page and not shown;
    // the finish card's own row before Done (and the Coach tab) keep theirs
    const waPre = await p.evaluate(() => !!document.querySelector('#confirm-1 .finish-wa a.wa-inline'));
    t.check('Done: the finished card shows no WhatsApp row (the finish card before Done still has its own)', !m.waShown && waPre, JSON.stringify({ waShown: m.waShown, waPre }));
    // the fold opens and closes
    await p.evaluate(() => document.querySelector('#complete-1 .rate-fold').scrollIntoView({ block: 'center' }));
    await p.click('#complete-1 .rate-fold');
    await H.until(p, () => document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded') === 'true', 2000); await H.settle(p);
    let o = await p.evaluate(() => ({ exp: document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded'), open: document.getElementById('complete-1').classList.contains('rate-open'),
      slot: document.querySelector('#complete-1 .complete-rate-slot').getBoundingClientRect().height, key: document.querySelector('#complete-1 .complete-rpe-btn').getBoundingClientRect().height,
      note: document.querySelector('#complete-1 .complete-note-input').getBoundingClientRect().height, sel: document.querySelector('#complete-1 .complete-rpe-btn.selected').dataset.rpe,
      chev: getComputedStyle(document.querySelector('#complete-1 .rf-go')).transform }));
    t.check('tap Your rating: it opens (aria-expanded true), the ten keys and the note box show, 7 is selected, the chevron turns', o.exp === 'true' && o.open && o.slot > 100 && o.key >= 44 && o.note >= 72 && o.sel === '7' && o.chev !== 'none', JSON.stringify(o));
    await p.screenshot({ path: require('path').join(shots, 'finished-open-375.png') });
    await p.click('#complete-1 .rate-fold');
    await H.until(p, () => document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded') === 'false', 2000); await H.settle(p);
    o = await p.evaluate(() => ({ exp: document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded'), slot: document.querySelector('#complete-1 .complete-rate-slot').getBoundingClientRect().height }));
    t.check('tap again: it closes', o.exp === 'false' && o.slot === 0, JSON.stringify(o));

    // The line follows the rating and the note. The report has gone, so a change offers Send the update.
    await reportWent(p);
    t.check('the report has gone: Send the update is not offered', !(await R(p, '#complete-1 .send-session-btn')).shown && /With your coach/.test(await T(p, '#send-status-1')), await T(p, '#send-status-1'));
    await p.click('#complete-1 .rate-fold'); await H.settle(p);
    await p.click('#complete-1 .complete-rpe-btn[data-rpe="8"]'); await H.settle(p);
    t.check('a changed rating: the line says 8 of 10, Send the update appears with the fold open', (await T(p, '#complete-1 .rf-line')) === '8 of 10 · Note: "first note"' && (await R(p, '#complete-1 .send-session-btn')).shown, await T(p, '#complete-1 .rf-line'));
    await p.fill('#complete-1 .complete-note-input', 'a much longer note than forty characters, written after Done');
    t.check('a changed note: the line shows its first 40 characters and "…"', (await T(p, '#complete-1 .rf-line')) === '8 of 10 · Note: "a much longer note than forty characters…"', await T(p, '#complete-1 .rf-line'));
    await p.click('#complete-1 .rate-fold');
    await H.until(p, () => document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded') === 'false', 2000); await H.settle(p);
    const s = await R(p, '#complete-1 .send-session-btn');
    t.check('the fold closed again: Send the update stays outside it, visible and 44 px tall', s.shown && s.h >= 44 && !(await R(p, '#complete-1 .complete-rate-slot')).shown, JSON.stringify(s));
    t.check('…and the finished card still has no WhatsApp row', !(await R(p, '#complete-1 .complete-wa a.wa-inline')).shown);
    await p.fill('#complete-1 .complete-note-input', '', { force: true, timeout: 300 }).catch(() => {});   // a hidden box takes no typing: the note stays as it was
    // the WhatsApp link on the finished card carries the note saved in the (folded) box
    const href2 = await tapWa(p, '#complete-1 .complete-wa a.wa-inline');
    t.check('the finished card\'s WhatsApp link carries the saved note while the fold is closed', /About Day 1/.test(href2) && /a much longer note than forty characters, written after Done/.test(href2), href2);
    // an empty note, and a rating taken off
    await p.evaluate(() => { document.querySelector('#complete-1 .rate-fold').click(); });
    await p.fill('#complete-1 .complete-note-input', '');
    await p.click('#complete-1 .complete-rpe-btn[data-rpe="8"]'); await H.settle(p);   // the same key again takes the rating off
    t.check('no rating and no note: "Not rated · No note"', (await T(p, '#complete-1 .rf-line')) === 'Not rated · No note', await T(p, '#complete-1 .rf-line'));
    await p.click('#complete-1 .complete-rpe-btn[data-rpe="6"]'); await H.settle(p);
    t.check('a rating and no note: "6 of 10 · No note"', (await T(p, '#complete-1 .rf-line')) === '6 of 10 · No note', await T(p, '#complete-1 .rf-line'));
    t.check('no page errors (finished card)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {   // A reload of a finished day: the card is folded again, the line says what is saved
    const { ctx, p } = await openDay(browser);
    await toReady(p); await done(p, 'kept note');
    await p.click('#complete-1 .rate-fold'); await H.settle(p);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await p.evaluate(() => openDayView('1'));
    await H.until(p, () => document.getElementById('complete-1') && document.getElementById('complete-1').classList.contains('visible'), 3000); await H.settle(p);
    const r = await p.evaluate(() => ({ open: document.getElementById('complete-1').classList.contains('rate-open'), exp: document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded'),
      line: document.querySelector('#complete-1 .rf-line').textContent, vis: document.getElementById('complete-1').classList.contains('visible') }));
    t.check('a reload of a finished day: folded again, the line says what is saved', !r.open && r.exp === 'false' && r.line === '7 of 10 · Note: "kept note"', JSON.stringify(r));
    await ctx.close();
  }
  {   // Reset brings the panel back into the finish card, and it works there
    const { ctx, p } = await openDay(browser);
    await toReady(p); await done(p, 'before the reset');
    await p.click('#complete-1 .rate-fold'); await H.settle(p);   // open on purpose: a reset must clear it
    await p.evaluate(() => resetDay('1'));
    await H.until(p, () => !document.getElementById('complete-1').classList.contains('visible'), 3000); await still(p);
    const r = await p.evaluate(() => ({ open: document.getElementById('complete-1').classList.contains('rate-open'), exp: document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded'),
      inConfirm: !!document.querySelector('#confirm-1 .finish-rate'), inSlot: !!document.querySelector('#complete-1 .complete-rate-slot .finish-rate'), doneStamp: localStorage.getItem(ATHLETE_ID + '_completed_d1'),
      completeShown: document.getElementById('complete-1').classList.contains('visible') }));
    t.check('Reset: the panel is back in the finish card, the fold is cleared, the day is not finished', r.inConfirm && !r.inSlot && !r.open && r.exp === 'false' && !r.doneStamp && !r.completeShown, JSON.stringify(r));
    t.check('Reset: the Stop here under ⋯ is gone with the ticks (nothing is logged)', await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden));
    await clock(p); await tickAll(p);
    await p.evaluate(() => document.getElementById('confirm-1').scrollIntoView({ block: 'center' })); await H.settle(p);
    const k = await R(p, '#confirm-1 .finish-rate .complete-rpe-btn');
    const n = await R(p, '#confirm-1 .finish-rate .complete-note-label');
    t.check('after a reset the finish card is ready again with the rating keys and the note box showing (44 px keys)', await has(p, '#confirm-1', 'ready') && k.shown && k.h >= 44 && n.shown, JSON.stringify({ k, n }));
    await p.click('#confirm-1 .complete-rpe-btn[data-rpe="5"]'); await H.settle(p);
    t.check('…and the keys still rate the session', (await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_srpe_1'))) === '5');
    t.check('no page errors (reset)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {   // Done still needs the rating
    const { ctx, p } = await openDay(browser);
    await toReady(p);
    await p.click('#confirm-1 .confirm-btn');
    await H.until(p, () => /Rate the session first/.test(document.querySelector('#confirm-1 .finish-hint').textContent), 2000);
    t.check('Done without a rating: not finished, "Rate the session first" shows', !(await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_completed_d1'))) && /Rate the session first/.test(await T(p, '#confirm-1 .finish-hint')), await T(p, '#confirm-1 .finish-hint'));
    await ctx.close();
  }

  // ═══ 3. Stop here under ⋯ ═══════════════════════════════════════════════════════════════════════════════════════════
  {
    const { ctx, p } = await openDay(browser);
    const hidden = async () => (await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden));
    t.check('before Start: Stop here is hidden', await hidden());
    await tickOne(p);   // a set logged with the clock never started: the bar is not slim, so the button has no place on it
    const nb = await p.evaluate(() => { const b = document.querySelector('#timer-1 .session-timer-finish'); return { hidden: b.hidden, shown: b.getBoundingClientRect().height > 0, slim: document.getElementById('timer-1').classList.contains('slim') }; });
    t.check('a set logged but the clock never started: the bar is not slim, Stop here is not drawn', !nb.slim && !nb.shown, JSON.stringify(nb));
    await ctx.close();
  }
  {
    const { ctx, p } = await openDay(browser);
    const hidden = async () => (await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden));
    await clock(p);
    t.check('the clock running and nothing logged yet: hidden (the finish card is not on the page either)', await hidden());
    await tickOne(p);
    t.check('mid-session (a set done, not all): Stop here is for the bar', !(await hidden()));
    const closed = await R(p, '#timer-1 .session-timer-finish');
    t.check('…but it is only drawn on the open row (⋯ closed: not drawn)', !closed.shown, JSON.stringify(closed));
    t.check('⋯ names what is under it', (await p.getAttribute('#timer-1 .session-timer-more', 'aria-label')) === 'More: Pause, Rest timer, Train mode, Ask Amir, Stop here and Reset');   // Ask Amir under ⋯ since 2026-10-13
    await p.click('#timer-1 .session-timer-more'); await barOpen(p);
    const f = await fit(p);
    t.check('⋯ open: Pause, Rest timer, One set at a time, Ask Amir, How this works, Stop here and Reset as one list, each 44 px to hit, nothing cut', f.count === 7 && fitOk(f), JSON.stringify(f.rows.map(x => [x.n, x.text, x.h, Math.round(x.l), Math.round(x.t)])));
    // one tap arms and does nothing else
    await p.click('#timer-1 .session-timer-finish'); await H.settle(p);
    let a = await p.evaluate(() => { const b = document.querySelector('#timer-1 .session-timer-finish'), c = document.getElementById('confirm-1'); return { txt: b.textContent, armed: b.classList.contains('armed'), early: c.dataset.early || '', partial: c.classList.contains('partial'),
      open: document.getElementById('timer-1').classList.contains('open'), done: localStorage.getItem(ATHLETE_ID + '_completed_d1') }; });
    t.check('one tap arms it ("Stop here?") and does nothing else: ⋯ stays open, the card is not early, nothing finished', a.txt === 'Tap again to stop here' && a.armed && !a.early && a.partial && a.open && !a.done, JSON.stringify(a));
    const fa = await fit(p);
    t.check('armed: still the whole list, nothing cut, nothing moved to another row', fa.count === 7 && fitOk(fa) && JSON.stringify(fa.rows.map(x => [x.n, Math.round(x.l), Math.round(x.t)])) === JSON.stringify(f.rows.map(x => [x.n, Math.round(x.l), Math.round(x.t)])), JSON.stringify(fa.rows.map(x => [x.n, x.text, Math.round(x.l), Math.round(x.t)])));
    await p.screenshot({ path: require('path').join(shots, 'bar-more-armed-375.png') });
    // the second tap
    await p.click('#timer-1 .session-timer-finish');
    await H.until(p, () => document.getElementById('confirm-1').dataset.early === '1' && document.querySelector('#timer-1 .session-timer-finish').hidden, 2000); await still(p);
    a = await p.evaluate(() => {
      const c = document.getElementById('confirm-1'), bar = document.getElementById('timer-1'), br = bar.getBoundingClientRect(), cr = c.getBoundingClientRect(), tx = c.querySelector('.fin-h').getBoundingClientRect();
      return { early: c.dataset.early, ready: c.classList.contains('ready'), cls: c.className, open: bar.classList.contains('open'), exp: bar.querySelector('.session-timer-more').getAttribute('aria-expanded'),
        btnHidden: bar.querySelector('.session-timer-finish').hidden, text: c.querySelector('.confirm-text').textContent, missing: c.querySelectorAll('.cf-miss-row').length,
        cardTop: Math.round(cr.top), barBottom: Math.round(br.bottom), titleTop: Math.round(tx.top), vh: innerHeight, done: localStorage.getItem(ATHLETE_ID + '_completed_d1') };
    });
    t.check('the second tap: the finish card is early (rating, what is not done, Done), nothing is finished yet', a.early === '1' && a.ready && /early/.test(a.cls) && /Stopping Day 1 here/.test(a.text) && a.missing > 0 && !a.done, JSON.stringify(a));
    t.check('…⋯ folds and the button goes', !a.open && a.exp === 'false' && a.btnHidden, JSON.stringify(a));
    t.check('…and the finish card is on screen, its picture first and its heading in view', a.cardTop >= -1 && a.cardTop < a.vh - 100 && a.titleTop > 0 && a.titleTop < a.vh, JSON.stringify(a));
    await p.screenshot({ path: require('path').join(shots, 'bar-early-landed-375.png') });
    // finishing from here ends up the same as from the card
    await done(p, 'early finish');
    const e = await p.evaluate(() => ({ done: !!localStorage.getItem(ATHLETE_ID + '_completed_d1'), partial: (buildSessionData('1') || {}).isPartial, btnHidden: document.querySelector('#timer-1 .session-timer-finish').hidden,
      fin: document.getElementById('timer-1').classList.contains('finished') }));
    t.check('Done after the bar\'s Stop here finishes the day as a partial session; the bar is finished and has no Stop here', e.done && e.partial === true && e.btnHidden && e.fin, JSON.stringify(e));
    t.check('no page errors (Stop here under ⋯)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {   // The armed label goes by itself, and Keep going brings the bar's button back
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    await p.click('#timer-1 .session-timer-more'); await p.click('#timer-1 .session-timer-finish');
    // armedTap disarms by its own 4 s clock: wait for that, not a fixed 4.4 s
    await H.until(p, () => { const b = document.querySelector('#timer-1 .session-timer-finish'); return b.dataset.label && !b.classList.contains('armed'); }, 6000);
    const a = await p.evaluate(() => { const b = document.querySelector('#timer-1 .session-timer-finish'); return { txt: b.textContent, armed: b.classList.contains('armed') }; });
    t.check('an armed Stop here disarms by itself after 4 s', a.txt === 'Stop here' && !a.armed, JSON.stringify(a));
    await p.evaluate(() => finishEarlyFromBar('1')); await still(p);
    t.check('after the early step the bar\'s button is gone', await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden));
    await p.evaluate(() => keepGoing('1')); await H.settle(p);
    t.check('Keep going: the bar\'s Stop here is back', !(await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden)));
    await ctx.close();
  }
  {   // The finish card's OWN Stop here still works (two taps), and shares the early step
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    await p.evaluate(() => document.getElementById('confirm-1').scrollIntoView({ block: 'center' })); await H.settle(p);
    await p.click('#confirm-1 .confirm-btn'); await H.settle(p);
    let a = await p.evaluate(() => { const b = document.querySelector('#confirm-1 .confirm-btn'); return { txt: b.textContent, early: document.getElementById('confirm-1').dataset.early || '' }; });
    t.check('the card\'s Stop here: one tap arms ("Tap again to stop here")', a.txt === 'Tap again to stop here' && !a.early, JSON.stringify(a));
    await p.click('#confirm-1 .confirm-btn');
    await H.until(p, () => document.getElementById('confirm-1').dataset.early === '1', 2000); await still(p);
    a = await p.evaluate(() => ({ early: document.getElementById('confirm-1').dataset.early, cls: document.getElementById('confirm-1').className, btn: document.querySelector('#confirm-1 .confirm-btn').textContent,
      barBtnHidden: document.querySelector('#timer-1 .session-timer-finish').hidden, shared: typeof finishEarlyStep === 'function' && finishTap.toString().includes('finishEarlyStep') && finishEarlyFromBar.toString().includes('finishEarlyStep') }));
    t.check('…the second tap makes the card early, with Done; the bar\'s button goes; both buttons call finishEarlyStep', a.early === '1' && /ready/.test(a.cls) && /early/.test(a.cls) && /Done/.test(a.btn) && a.barBtnHidden && a.shared, JSON.stringify(a));
    await ctx.close();
  }
  {   // Every set done: the card asks for Done, so the bar has no Stop here; the coach preview never has it
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    await tickAll(p);
    t.check('every set done: Stop here is hidden (the card asks for the rating and Done)', await p.evaluate(() => document.querySelector('#timer-1 .session-timer-finish').hidden));
    t.check('…and the ⋯ menu keeps the six that are left (Pause, Rest timer, One set at a time, Ask Amir, How this works, Reset)', (await p.evaluate(() => document.querySelectorAll('#timer-1 .stb-menu .stbm-i:not([hidden])').length)) === 6);
    await ctx.close();
    const o = await openDay(browser);
    await clock(o.p); await tickOne(o.p);
    const pv = await o.p.evaluate(() => { window.IS_PREVIEW = true; paintResetBtn('1'); const b = document.querySelector('#timer-1 .session-timer-finish'); return { hidden: b.hidden, reset: document.querySelector('#timer-1 .session-timer-reset').hidden }; });
    t.check('the coach preview never shows Stop here (as Reset)', pv.hidden && pv.reset, JSON.stringify(pv));
    await o.ctx.close();
  }
  {   // A day with no Guided: three buttons, Pause on the first row on its own
    const { ctx, p } = await openDay(browser, { prog: noGuidedProg() });
    await clock(p);
    await p.evaluate(() => { const c = document.querySelector('#day1 .checklist-item'); if (c.classList.contains('collapsed')) toggleExpand(c); toggleCheckOnly(c, '1'); hideAaToast(); });
    await H.settle(p);
    t.check('no Guided on the day: the label does not name it', (await p.getAttribute('#timer-1 .session-timer-more', 'aria-label')) === 'More: Pause, Rest timer, Ask Amir, Stop here and Reset');
    await p.click('#timer-1 .session-timer-more'); await barOpen(p);
    const f = await fit(p);
    t.check('no Guided: Pause, Rest timer, Ask Amir, Stop here and Reset, all whole', f.count === 6 && fitOk(f), JSON.stringify(f.rows.map(x => [x.n, x.text, x.h, Math.round(x.l), Math.round(x.t)])));
    await ctx.close();
  }

  // ═══ 4. Fit: four widths x light/dark x with/without the limits row, idle and armed, the clock past an hour ══════════════
  for (const w of WIDTHS) for (const dark of [false, true]) for (const lim of [false, true]) {
    const { ctx, p } = await openDay(browser, { w, h: w <= 320 ? 568 : 700, dark, prog: lim ? limitsProg() : H.fixture() });
    await clock(p, 3725000);   // 1:02:05
    await tickOne(p);
    await p.click('#timer-1 .session-timer-more'); await barOpen(p);
    const idle = await fit(p);
    await p.click('#timer-1 .session-timer-finish'); await p.click('#timer-1 .session-timer-reset'); await H.settle(p);
    const armed = await fit(p);
    // positions against the first row: clicking a button near the foot of a short screen scrolls the page a little (stage 3: the bar sits lower on the new day page), and the whole bar moves with it
    const rel = r => { const o = r.rows[0]; return JSON.stringify(r.rows.map(x => [x.n, Math.round(x.l - o.l), Math.round(x.t - o.t)])); };
    const same = rel(idle) === rel(armed);
    const gap = await p.evaluate(() => { const b = document.getElementById('timer-1'); return Math.round(b.querySelector('.session-timer-actions').getBoundingClientRect().top - b.querySelector('.session-timer-more').getBoundingClientRect().bottom); });
    const tag = `${w} px, ${dark ? 'dark' : 'light'}, ${lim ? 'with' : 'no'} limits row`;
    t.check(`fit ${tag}: ⋯ open, clock ${idle.clock}, seven rows, Stop here and Reset armed`,
      idle.count === 7 && fitOk(idle) && fitOk(armed) && armed.count === 7 && same && p.errs.length === 0,
      JSON.stringify({ idle: fitOk(idle) ? 'ok' : idle, armed: fitOk(armed) ? 'ok' : armed, same, gap, week: idle.week, err: p.errs.join(' | ') }));
    if (!dark && !lim && (w === 320 || w === 375)) await p.screenshot({ path: require('path').join(shots, `bar-fit-${w}.png`) });
    await ctx.close();
  }
  for (const w of [320, 390]) {   // three buttons (no Guided), long clock
    const { ctx, p } = await openDay(browser, { w, h: 640, prog: noGuidedProg() });
    await clock(p, 3725000);
    await p.evaluate(() => { const c = document.querySelector('#day1 .checklist-item'); if (c.classList.contains('collapsed')) toggleExpand(c); toggleCheckOnly(c, '1'); hideAaToast(); });
    await H.settle(p);
    await p.click('#timer-1 .session-timer-more'); await p.click('#timer-1 .session-timer-finish'); await p.click('#timer-1 .session-timer-reset'); await H.settle(p);
    const f = await fit(p);
    t.check(`fit ${w} px, no Guided, both armed: five rows whole (Rest timer joined ⋯)`, f.count === 6 && fitOk(f), JSON.stringify(f.rows.map(x => [x.n, x.text, x.h, Math.round(x.l), Math.round(x.t)])));
    await ctx.close();
  }
  for (const w of WIDTHS) for (const dark of [false, true]) {   // the three-button row (Stop here gone) is as it was: Pause, Guided, Reset whole
    const { ctx, p } = await openDay(browser, { w, h: 700, dark });
    await clock(p, 3725000); await tickAll(p); await p.evaluate(() => scrollTo(0, 0)); await H.settle(p);   // the bar steps aside while the finish card is on screen (UX P2-6): look at it from the top
    await p.click('#timer-1 .session-timer-more'); await p.click('#timer-1 .session-timer-reset'); await H.settle(p);
    const f = await fit(p);
    t.check(`fit ${w} px, ${dark ? 'dark' : 'light'}: every set done, five rows (Stop here is gone), Reset armed`, f.count === 6 && fitOk(f), JSON.stringify(f.rows.map(x => [x.n, x.text, x.h, Math.round(x.l), Math.round(x.t)])));
    await ctx.close();
  }

  // ═══ 5. The cards at four widths: no sideways scroll, nothing cut, 44 px to hit ═════════════════════════════════════════
  const LONG = 'W'.repeat(120);   // an unbroken word: the line under "Your rating" must wrap inside the row, not push the page
  for (const w of WIDTHS) for (const dark of w === 320 || w === 390 ? [false, true] : [false]) {
    const { ctx, p } = await openDay(browser, { w, h: w <= 320 ? 568 : 700, dark });
    await toReady(p);
    const rd = await p.evaluate(() => {
      const c = document.getElementById('confirm-1'), vw = innerWidth, q = s => c.querySelector(s).getBoundingClientRect();
      const wa = q('.finish-wa a.wa-inline'), dn = q('.confirm-btn');
      const lab = c.querySelector('.finish-wa .wa-inline-txt b'), sub = c.querySelector('.finish-wa .wa-inline-txt small');
      return { waIn: wa.left >= 0 && wa.right <= vw, doneIn: dn.left >= 0 && dn.right <= vw, waH: Math.round(wa.height), doneH: Math.round(dn.height),
        cut: [lab, sub, c.querySelector('.finish-wa a.wa-inline')].some(x => x.scrollWidth > x.clientWidth + 1), side: document.documentElement.scrollWidth - vw };
    });
    const tag = `${w} px${dark ? ' dark' : ''}`;
    t.check(`finish card ${tag}: Done and the WhatsApp row inside the screen, both tall enough, nothing cut`, rd.waIn && rd.doneIn && rd.waH >= 44 && rd.doneH >= 44 && !rd.cut && rd.side <= 0, JSON.stringify(rd));
    await p.screenshot({ path: require('path').join(shots, `finish-ready-${w}${dark ? '-dark' : ''}.png`) });
    await done(p, LONG);
    const fd = await p.evaluate(() => {
      const c = document.getElementById('complete-1'), vw = innerWidth, f = c.querySelector('.rate-fold'), fr = f.getBoundingClientRect(), ln = c.querySelector('.rf-line'), wa = c.querySelector('.complete-wa a.wa-inline').getBoundingClientRect();
      return { foldH: Math.round(fr.height), foldIn: fr.left >= 0 && fr.right <= vw, lineCut: ln.scrollWidth > ln.clientWidth + 1, line: ln.textContent, waIn: wa.left >= 0 && wa.right <= vw, side: document.documentElement.scrollWidth - vw };
    });
    t.check(`finished card ${tag}: the "Your rating" row holds a 120-letter word inside it, 44 px+ tall, no sideways scroll`, fd.foldH >= 44 && fd.foldIn && !fd.lineCut && fd.waIn && fd.side <= 0 && /^7 of 10 · Note: "W+…"$/.test(fd.line), JSON.stringify(fd));
    await p.screenshot({ path: require('path').join(shots, `finished-closed-${w}${dark ? '-dark' : ''}.png`) });
    await p.click('#complete-1 .rate-fold');
    await H.until(p, () => document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded') === 'true', 2000); await H.settle(p);
    const op = await p.evaluate(() => { const c = document.getElementById('complete-1'), vw = innerWidth; const els = [...c.querySelectorAll('.complete-rpe-btn, .complete-note-input, .send-session-btn, .reset-session-btn, .rate-fold')].filter(e => e.getBoundingClientRect().height > 0);
      return { out: els.filter(e => { const r = e.getBoundingClientRect(); return r.left < -0.5 || r.right > vw + 0.5; }).length, small: els.filter(e => e.getBoundingClientRect().height < 43.5 && !e.matches('.complete-note-input')).map(e => e.className), n: els.length, side: document.documentElement.scrollWidth - vw }; });
    t.check(`finished card ${tag}: the fold open, every key and button inside the screen and 44 px to hit`, op.out === 0 && !op.small.length && op.n >= 12 && op.side <= 0 && p.errs.length === 0, JSON.stringify(op) + p.errs.join(' | '));
    await p.screenshot({ path: require('path').join(shots, `finished-open-${w}${dark ? '-dark' : ''}.png`) });
    await ctx.close();
  }

  // ═══ 6. Guided: the whole flow ═════════════════════════════════════════════════════════════════════════════════════════
  {
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickAll(p);
    await p.evaluate(() => { openGuided('1'); }); await H.until(p, () => !!STEP, 2000); await H.settle(p);
    const g = await p.evaluate(() => ({ on: !!STEP, steps: STEP && STEP.seq.length }));
    t.check('Guided opens on the day', g.on && g.steps > 0, JSON.stringify(g));
    await p.evaluate(() => { STEP.pos = STEP.seq.length - 1; renderStep(); }); await H.settle(p);
    const lab = await p.evaluate(() => { const b = [...document.querySelectorAll('#step-footer button')].find(x => /Finish session/.test(x.textContent)); return b ? b.textContent.trim() : null; });
    t.check('the last step offers Finish session ✓', !!lab, lab);
    await p.evaluate(() => { [...document.querySelectorAll('#step-footer button')].find(x => /Finish session/.test(x.textContent)).click(); });
    await H.until(p, () => !STEP && document.getElementById('confirm-1').classList.contains('ready'), 3000); await still(p);
    const r = await p.evaluate(() => { const c = document.getElementById('confirm-1'), r = c.getBoundingClientRect(), a = c.querySelector('.finish-wa a.wa-inline').getBoundingClientRect(), d = c.querySelector('.confirm-btn').getBoundingClientRect();
      return { closed: !STEP, ready: c.classList.contains('ready'), visible: c.classList.contains('visible'), onScreen: r.bottom > 0 && r.top < innerHeight, doneOn: d.bottom > 0 && d.top < innerHeight, waUnderDone: a.top >= d.bottom - 0.5 }; });
    t.check('Finish session ✓ closes Guided and lands on the ready finish card, with the WhatsApp row under Done', r.closed && r.ready && r.visible && r.onScreen && r.doneOn, JSON.stringify(r));
    await done(p, 'via guided');
    const f = await p.evaluate(() => ({ done: !!localStorage.getItem(ATHLETE_ID + '_completed_d1'), shown: document.getElementById('complete-1').classList.contains('visible'), exp: document.querySelector('#complete-1 .rate-fold').getAttribute('aria-expanded'), line: document.querySelector('#complete-1 .rf-line').textContent }));
    t.check('…rate, Done: the finished card with the fold closed', f.done && f.shown && f.exp === 'false' && f.line === '7 of 10 · Note: "via guided"', JSON.stringify(f));
    t.check('no page errors (Guided flow)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {   // Guided with sets left over: its Finish Session lands on the card in progress, and the bar then offers Stop here under ⋯
    const { ctx, p } = await openDay(browser);
    await clock(p); await tickOne(p);
    await p.evaluate(() => { openGuided('1'); }); await H.until(p, () => !!STEP, 2000); await H.settle(p);
    await p.evaluate(() => { stepFinish(); }); await H.until(p, () => !STEP, 3000); await still(p);
    const r = await p.evaluate(() => ({ closed: !STEP, partial: document.getElementById('confirm-1').classList.contains('partial'), btnHidden: document.querySelector('#timer-1 .session-timer-finish').hidden }));
    t.check('Guided closed with sets left: the card is in progress and the bar offers Stop here', r.closed && r.partial && !r.btnHidden, JSON.stringify(r));
    await ctx.close();
  }

  // ── UX P1-3: list-view logging folds as you go. Ticking set N+1 folds set N's unrated "How hard?" row into a tag, and the LAST set's
  // effort folds the card (even with earlier sets unrated) and opens the next card.
  {
    const { ctx, p } = await openDay(browser);
    await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; if (c.classList.contains('collapsed')) toggleExpand(c); window.__c = c; })()`);
    const n = await p.evaluate(() => window.__c.querySelectorAll('.ex-set-row').length);
    const tick = i => p.evaluate(i => { window.__c.querySelectorAll('.ex-set-check')[i].click(); hideAaToast(); }, i);
    await tick(0); await H.settle(p); await tick(1); await H.settle(p);
    const mid = await p.evaluate(() => ({ open: [...window.__c.querySelectorAll('.ex-set-row.rpe-open')].length, firstTag: window.__c.querySelector('.ex-set-row .ex-set-rpetag').textContent }));
    t.check('logging: after two ticks only the newest "How hard?" row is open, and the first set folded into its tag (the target the tick picked: Effort 7)', n >= 3 && mid.open === 1 && mid.firstTag === 'Effort 7', JSON.stringify({ n, mid }));
    for (let i = 2; i < n; i++) { await tick(i); await H.settle(p); }
    await p.evaluate(() => { const rows = window.__c.querySelectorAll('.ex-set-row'); rows[rows.length - 1].querySelector('.rpe-btn[data-rpe="7"]').click(); });
    const folded = await H.until(p, () => window.__c.classList.contains('collapsed'));
    const nextOpen = await H.until(p, () => { const cs = [...document.querySelectorAll('#day1 .checklist-item')]; const nx = cs.slice(cs.indexOf(window.__c) + 1).find(c => !c.classList.contains('checked') && !c.classList.contains('rd-skip')); return !nx || !nx.classList.contains('collapsed'); });
    t.check('logging: the effort on the last set folds the card with earlier sets unrated, and the next card opens', folded && nextOpen, JSON.stringify({ folded, nextOpen }));
    t.check('logging: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ 7. Hurts, or can't do it? (stage157, Amir 2026-12-10, direction A): the line, the sheet, the queued send ═══════════════════
  {
    const { ctx, p } = await openDay(browser);
    await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; if (c.classList.contains('collapsed')) toggleExpand(c); window.__c = c; })()`); await H.settle(p);
    const before = await p.evaluate(() => { const l = window.__c.querySelector('.rp-line'); return !!l && getComputedStyle(l.closest('.rp-slot')).display !== 'none'; });
    t.check('report: no "Hurts, or can’t do it?" line before the session starts', before === false, String(before));
    await clock(p); await p.evaluate(() => paintSessionChrome()); await H.settle(p);
    await p.evaluate(() => { window.__STUB.mode = 'offline'; window.__c.querySelectorAll('.ex-set-check')[0].click(); hideAaToast(); }); await H.settle(p);
    const line = await p.evaluate(() => { const l = window.__c.querySelector('.rp-line'); const r = l && l.getBoundingClientRect(); return { on: !!l && document.body.classList.contains('session-on') && getComputedStyle(l.closest('.rp-slot')).display !== 'none', text: l && l.textContent, h: r && Math.round(r.height) }; });
    t.check('report: during the session the squat card ends with the line, 44 px to hit', line.on && line.text === 'Hurts, or can’t do it?' && line.h >= 44, JSON.stringify(line));
    await p.evaluate(() => window.__c.querySelector('.rp-line').click()); await H.settle(p);
    const sh = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), title: (m.querySelector('.readiness-title') || {}).textContent,
      sub: (m.querySelector('.readiness-eyebrow') || {}).textContent, kinds: [...m.querySelectorAll('.rp-chip')].map(b => b.textContent), where: !!m.querySelector('[aria-label="Where?"]'), off: m.querySelector('.rp-send').disabled,
      foot: (m.querySelector('.rp-foot') || {}).textContent }; });
    t.check('report: the sheet says Tell Amir, the exercise and the set they are on, four kinds, no Where? yet, Send off until a kind is picked',
      sh.open && sh.title === 'Tell Amir' && sh.sub === 'Barbell Back Squat · set 2' && sh.kinds.join('|') === 'It hurts|No kit for it|Too hard today|Something else' && !sh.where && sh.off
      && sh.foot === 'Skip it for today. I’ll change it in your plan.', JSON.stringify(sh));
    await p.evaluate(() => rpPick('kind', 'hurts')); await H.settle(p);
    const wh = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay [aria-label="Where?"] .rp-chip')].map(b => b.textContent));
    t.check('report: It hurts asks Where?, the check-in\'s own body list and other', wh.join('|') === RDY_AREAS_T + '|other', wh.join('|'));
    await p.evaluate(() => { rpPick('where', 1); const n = document.querySelector('#hist-overlay .rp-note'); n.value = 'sharp on the way down'; n.dispatchEvent(new Event('input')); }); await H.settle(p);
    await H.until(p, () => { const o = document.getElementById('hist-overlay'), m = o.querySelector('.readiness-modal'); return getComputedStyle(o).opacity === '1' && /none|matrix\(1, 0, 0, 1, 0, 0\)/.test(getComputedStyle(m).transform); }, 2000);
    await p.screenshot({ path: require('path').join(shots, 'report-sheet.png') });
    await p.evaluate(() => document.querySelector('#hist-overlay .rp-send').click()); await H.settle(p);
    const sent = await p.evaluate(() => ({ closed: !document.getElementById('hist-overlay').classList.contains('visible'), q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_rpq') || '[]'),
      told: (window.__c.querySelector('.rp-told') || {}).textContent, line: !!window.__c.querySelector('.rp-line') }));
    const e = sent.q[0] || {};
    t.check('report: Send with no signal closes the sheet, keeps the report in its queue and the card says Told Amir: knee, set 2. Skip it today.',
      sent.closed && sent.q.length === 1 && e.p_kind === 'hurts' && e.p_where === 'knee' && e.p_set === 2 && e.p_exercise === SQUAT && e.p_day === 1 && e.p_note === 'sharp on the way down' && !!e.p_cid
      && sent.told === 'Told Amir: knee, set 2. Skip it today.' && !sent.line, JSON.stringify(sent));
    await p.evaluate(() => { const n = window.__c.querySelector('.rp-told'); if (n) n.scrollIntoView({ block: 'center' }); }); await H.settle(p);
    await p.screenshot({ path: require('path').join(shots, 'report-told.png') });
    await p.evaluate(() => { window.__STUB.mode = 'online'; _replayQueue(); });
    const gone = await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_rpq') || '[]').length === 0, 4000);
    const call = await p.evaluate(() => window.__STUB.calls.filter(c => c === 'rpc:report_send').length);
    t.check('report: back online, the queue sends it through report_send() and empties', gone && call >= 1, JSON.stringify({ gone, call }));
    await p.evaluate(() => { openDayView('1'); }); await H.settle(p);
    const kept = await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; return (c.querySelector('.rp-told') || {}).textContent; })()`);
    t.check('report: the note stays on the card for the session when the day is drawn again', kept === 'Told Amir: knee, set 2. Skip it today.', kept);
    t.check('report: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The workout screen, step 1 (Amir, 2026-12-11) ═══════════════════════════════════════════════════════════════════
  //   a. every set done, only the warm-up unticked: the finish card is ready (it said "warm-up left" with only Stop here), the bar
  //      drops Stop here, and the warm-up reminder's "Yes, tick it" ticks the warm-up so the day is whole.
  //   b. Pause you can see: the word on a light pill; paused, the bar is orange with Resume; Rest timer moved from the bar into ⋯.
  //   c. one exercise count: the day's head leaves the warm-up out, as Guided does.
  //   d. one tip a session: a told-once tip waits (and stays untold) once another was said.
  {
    const { ctx, p } = await openDay(browser, { w: 390, h: 844 });
    await clock(p);
    const n = await p.evaluate(() => document.querySelectorAll('#day1 .checklist-item').length);
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => {
        const c = document.querySelectorAll('#day1 .checklist-item')[i];
        if (c.classList.contains('is-prep')) return;
        if (c.classList.contains('collapsed')) toggleExpand(c);
        if (!c.classList.contains('checked')) toggleCheckOnly(c, '1');
        if (c.classList.contains('round-group')) c.querySelectorAll('.rpe-row').forEach(r => r.querySelector('.rpe-btn[data-rpe="7"]').click());
      }, i);
    }
    await still(p);
    const w = await p.evaluate(() => {
      refreshConfirmCard('1');
      const c = document.getElementById('confirm-1'), s = getDayCompletion('1'), toast = document.getElementById('aaToast');
      return { ready: c.classList.contains('ready'), text: c.querySelector('.confirm-text').textContent, count: c.querySelector('.confirm-count').textContent,
        btn: c.querySelector('.confirm-btn').textContent, done: s.done, total: s.total, stop: document.querySelector('#timer-1 .session-timer-finish').hidden,
        toast: toast && !toast.hidden ? toast.querySelector('.aa-toast-t').textContent : '', go: toast && !toast.hidden && toast.querySelector('.aa-toast-go') ? toast.querySelector('.aa-toast-go').textContent : '',
        x: toast && !toast.hidden ? toast.querySelector('.aa-toast-x').textContent : '', tail: endItTail('1') };
    });
    t.check('step 1a: every set done, warm-up unticked: the finish card is ready, says All done with Day 1 and offers Done', w.ready && w.text === 'All done with Day 1' && /^Done/.test(w.btn) && w.done < w.total, JSON.stringify(w));
    t.check('step 1a: the count is sets only, with no "warm-up left"', /^(\d+) of \1 sets$/.test(w.count), w.count);
    t.check('step 1a: the bar has no Stop here, and the way out named is Done', w.stop && w.tail === 'Open it and tap Done.', JSON.stringify(w));
    t.check('step 1a: the reminder asks once, in one tap: "Did you do it?" with Yes, tick it and Skipped it', /^You haven't ticked .+\. Did you do (it|them)\?$/.test(w.toast) && /^Yes, tick (it|them)$/.test(w.go) && /^Skipped (it|them)$/.test(w.x), JSON.stringify(w));
    await p.click('#aaToast .aa-toast-go');
    await still(p);
    const w2 = await p.evaluate(() => { const s = getDayCompletion('1'); return { done: s.done, total: s.total, preps: [...document.querySelectorAll('#day1 .is-prep')].every(c => c.classList.contains('checked')) }; });
    t.check('step 1a: Yes ticks the warm-up and the day is whole', w2.preps && w2.done === w2.total, JSON.stringify(w2));
    await p.waitForTimeout(800);   // Yes's own scroll to the finish card (nudgeFinishCard(), 700 ms after the tick) has started: with the warm-up a tray, still() can end before it (2026-12-12)
    await H.until(p, () => { const y = scrollY, was = window.__lastY; window.__lastY = y; return was === y; }, 2000);   // Start's own scroll to the warm-up (2026-12-12) has landed
    await p.evaluate(() => scrollTo(0, 0)); await still(p);   // the bar steps aside while the finish card is on screen (data-inview)
    await H.until(p, () => { const b = document.querySelector('#timer-1 .session-timer-btn'); return b && b.getBoundingClientRect().height > 0; }, 3000);   // and comes back once it is not

    const bar = await p.evaluate(() => {
      const b = document.querySelector('#timer-1 .session-timer-btn'), wd = b.querySelector('.stb-w').getBoundingClientRect(), r = b.getBoundingClientRect();
      return { word: b.querySelector('.stb-w').textContent, wordW: Math.round(wd.width), h: Math.round(r.height), bg: getComputedStyle(b).backgroundColor,
        rest: getComputedStyle(document.querySelector('#timer-1 .stb-rest')).display, menuRest: (document.querySelector('#timer-1 .stbm-rest') || {}).textContent };
    });
    t.check('step 1b: running, the bar\'s button says Pause in words on a light pill, 44 px tall', bar.word === 'Pause' && bar.wordW > 20 && bar.h >= 44 && bar.bg === 'rgb(255, 255, 255)', JSON.stringify(bar));
    t.check('step 1b: the rest icon is off the bar and Rest timer is under ⋯', bar.rest === 'none' && /Rest timer/.test(bar.menuRest || ''), JSON.stringify(bar));
    await p.evaluate(() => toggleSessionTimer('1')); await H.settle(p);
    const pz = await p.evaluate(() => { const el = document.getElementById('timer-1'), b = el.querySelector('.session-timer-btn');
      return { paused: el.classList.contains('paused'), bg: getComputedStyle(el).backgroundColor, word: b.querySelector('.stb-w').textContent, bbg: getComputedStyle(b).backgroundColor }; });
    t.check('step 1b: paused, the whole bar is orange and its button is a black Resume', pz.paused && pz.bg === 'rgb(255, 165, 82)' && pz.word === 'Resume' && pz.bbg === 'rgb(23, 23, 28)', JSON.stringify(pz));
    await shot(p, 'step1-paused');
    await p.evaluate(() => toggleSessionTimer('1')); await H.settle(p);
    t.check('step 1b: resumed, the bar is no longer orange', !(await has(p, '#timer-1', 'paused')));

    const cnt = await p.evaluate(() => { const m = /(\d+) exercises?/.exec(document.getElementById('day1').closest('#day-view').textContent); return m && +m[1]; });
    const want = await p.evaluate(() => [...document.querySelectorAll('#day1 .checklist-item')].filter(c => !c.classList.contains('is-prep')).length);
    t.check('step 1c: the day\'s head counts the exercises without the warm-up', cnt === want && want > 0, JSON.stringify({ cnt, want }));

    const tip = await p.evaluate(() => {
      localStorage.removeItem(ATHLETE_ID + '_orange_told');
      _tipAt = Date.now();
      const held = orangeNote(null), keptUntold = !localStorage.getItem(ATHLETE_ID + '_orange_told');
      hideAaToast(); _tipAt = 0;
      const said = orangeNote(null);
      hideAaToast();
      return { held, keptUntold, said };
    });
    t.check('step 1d: a second tip in one session waits, untold; with room it is said', tip.held === false && tip.keptUntold && tip.said === true, JSON.stringify(tip));
    t.check('step 1: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The workout screen, step 2: the card, sets first (Amir, 2026-12-11) ═══════════════════════════════════════════════
  //   a. the closed head says the whole dose, tempo and rest included, and the intent is a pill (Amir, 2026-12-12: "yes i want both back")
  //   b. open: the note, the sets, then Your history and How to do it; no tempo line of its own (the head says it)
  //   c. a tick with an empty kg box keeps last time's weight and picks the target effort; the How hard? row opens on it and folds by itself
  //   d. a tap on the picked target keeps it (it used to clear); tick every set fills the weights and the efforts the same way
  {
    const { ctx, p } = await openDay(browser, { w: 390, h: 844 });
    await clock(p);
    const head = await p.evaluate(`(() => { const c = ${H.card(SQUAT)}, nl = c.querySelector('.item-main .ex-numline');
      const vis = s => { const e = nl.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
      const pill = c.querySelector('.ex-summary-pill.modifier'), ps = pill && getComputedStyle(pill);
      return { dose: vis('.nl-dose'), rpe: vis('.nl-rpe'), tempo: vis('.nl-tempo'), rest: vis('.nl-rest'),
        pill: pill ? { t: pill.textContent, bg: ps.backgroundColor, r: parseFloat(ps.borderTopLeftRadius), pad: parseFloat(ps.paddingLeft) } : null }; })()`);
    t.check('step 2a: the closed head shows the dose, the effort, the tempo and the rest', head.dose && head.rpe && head.tempo && head.rest, JSON.stringify(head));
    t.check('step 2a: the intent is a pill (a filled, round-ended chip), not grey words', !!head.pill && head.pill.t === 'max intent' && !/rgba\(0, 0, 0, 0\)|transparent/.test(head.pill.bg)
      && head.pill.r >= 12 && head.pill.pad >= 6, JSON.stringify(head.pill));
    await p.evaluate(`(() => { const c = ${H.card(SQUAT)}; if (c.classList.contains('collapsed')) toggleExpand(c); c.id = 'sq'; })()`);
    await H.settle(p);
    const ord = await p.evaluate(() => { const c = document.getElementById('sq'), y = s => { const e = c.querySelector(s); return e && e.offsetParent ? Math.round(e.getBoundingClientRect().top) : null; };
      return { note: y('.ex-coach-note'), pace: !!c.querySelector('.ex-paceline'), sets: y('.ex-set-header'), hist: y('.lt-slot'), how: y('.ex-how'),
        lines: (() => { const t = c.querySelector('.ex-note-text'); return t ? Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)) : null; })() }; });
    t.check('step 2b: open, the order is the note, the sets, Your history, How to do it', ord.note < ord.sets && ord.sets < ord.hist && ord.hist < ord.how, JSON.stringify(ord));
    t.check('step 2b: no tempo line of its own on the open card, and the note is one line', !ord.pace && ord.lines === 1, JSON.stringify(ord));
    const lw = await p.evaluate(() => lastWeightOf('Barbell Back Squat', 0, loadSetLog(logNameOf(document.getElementById('sq')), 4, '1')[0]));
    await p.click('#sq .ex-set-row[data-set-idx="0"] .ex-set-check'); await H.settle(p);
    const s1 = await p.evaluate(() => ({ s: loadSetLog(logNameOf(document.getElementById('sq')), 4, '1')[0], open: document.querySelector('#sq .ex-set-row[data-set-idx="0"]').classList.contains('rpe-open'),
      sel: (document.querySelector('#sq .ex-set-row[data-set-idx="0"] .rpe-btn.selected') || {}).textContent }));
    t.check('step 2c: a tick with an empty kg box keeps last time\'s weight and the target effort', !!lw && s1.s.d && s1.s.w === lw && s1.s.r === '7', JSON.stringify({ lw, s1 }));
    t.check('step 2c: How hard? opens with the target picked', s1.open && s1.sel === '7', JSON.stringify(s1));
    await p.waitForTimeout(4300);   // PREPICK_MS (4 s) is the app's own clock for the row to fold by itself
    t.check('step 2c: left alone, the row folds by itself and the effort stays', !(await has(p, '#sq .ex-set-row[data-set-idx="0"]', 'rpe-open'))
      && (await p.evaluate(() => loadSetLog(logNameOf(document.getElementById('sq')), 4, '1')[0].r)) === '7');
    await p.click('#sq .ex-set-row[data-set-idx="1"] .ex-set-check'); await H.settle(p);
    await p.click('#sq .ex-set-row[data-set-idx="1"] .rpe-btn[data-rpe="7"]'); await H.settle(p);
    const s2 = await p.evaluate(() => ({ s: loadSetLog(logNameOf(document.getElementById('sq')), 4, '1')[1], open: document.querySelector('#sq .ex-set-row[data-set-idx="1"]').classList.contains('rpe-open') }));
    t.check('step 2d: a tap on the picked target keeps it and closes the row', s2.s.r === '7' && !s2.open, JSON.stringify(s2));
    await p.fill('#sq .ex-set-row[data-set-idx="2"] .ex-set-weight', '75');
    await p.click('#sq .ex-set-row[data-set-idx="2"] .ex-set-check'); await H.settle(p);
    await p.click('#sq .ex-set-row[data-set-idx="2"] .rpe-btn[data-rpe="9"]'); await H.settle(p);
    const s3 = await p.evaluate(() => loadSetLog(logNameOf(document.getElementById('sq')), 4, '1')[2]);
    t.check('step 2d: a typed weight and a picked effort are what is kept', s3.w === '75' && s3.r === '9', JSON.stringify(s3));
    const all = await p.evaluate(`(() => { const c = ${H.card('Dumbbell Bulgarian Split Squat')}; setAllSetsDone(c, true); return loadSetLog(logNameOf(c), parseInt(c.dataset.sets, 10), '1'); })()`);
    t.check('step 2d: tick every set fills each set\'s effort with the target', all.length > 0 && all.every(s => s.d && s.r === '7'), JSON.stringify(all));
    t.check('step 2: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The workout screen, step 3: the check-in after Start (Amir, 2026-12-11) ═════════════════════════════════════════════
  //   a. before Start the day shows its exercises and no check-in
  //   b. Start stores "skipped" at once (as before) and opens the questions in the sheet; each complete answer is stored as tapped
  //   c. Let's go closes it; the day then shows what was said, folded; three answers with no pain answer are kept the old way; Close with
  //      nothing answered keeps the skip
  for (const mode of ['full', 'nopain', 'none']) {
    const { ctx, p } = await openDay(browser, { w: 390, h: 844 });
    const pre = await p.evaluate(() => ({ card: !document.getElementById('rdy-1').hidden, dots: [...document.querySelectorAll('#day-view .rdy-dot')].filter(d => d.offsetParent).length }));
    if (mode === 'full') t.check('step 3a: before Start the day shows no check-in', !pre.card && pre.dots === 0, JSON.stringify(pre));
    await p.evaluate(() => toggleSessionTimer('1')); await H.settle(p);
    const st = await p.evaluate(() => ({ sheet: document.getElementById('hist-overlay').classList.contains('visible'), dots: document.querySelectorAll('#rdy-sheet .rdy-dot').length,
      go: (document.querySelector('#hist-overlay .rdy-go') || {}).textContent, r: JSON.parse(localStorage.getItem(readinessKey('1')) || 'null'), clock: !!(loadTimer('1') || {}).sessionStart }));
    if (mode === 'full') t.check('step 3b: Start runs the clock, stores the skip at once and opens the questions in the sheet with Let\'s go', st.sheet && st.dots === 15 && st.go === "Let's go" && st.r && st.r.skipped && st.clock, JSON.stringify(st));
    if (mode === 'full') {
      await p.evaluate(() => { pickReadiness('1', 'sleep', 4); pickReadiness('1', 'energy', 4); pickReadiness('1', 'soreness', 4); pickPain('1', false); }); await H.settle(p);
      const mid = await p.evaluate(() => { const r = rdyAnswered('1'); return r && { sleep: r.sleep, pain: r.pain, level: r.level }; });
      t.check('step 3b: a complete answer is stored as it is tapped, before the sheet closes', !!mid && mid.sleep === 4 && mid.pain === false && !!mid.level, JSON.stringify(mid));
      await p.click('#hist-overlay .rdy-go'); await H.settle(p);
    } else if (mode === 'nopain') {
      await p.evaluate(() => { pickReadiness('1', 'sleep', 3); pickReadiness('1', 'energy', 3); pickReadiness('1', 'soreness', 3); }); await H.settle(p);
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);   // the sheet's Close, a swipe or Back all end here
    } else {
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    }
    const after = await p.evaluate(() => ({ sheet: document.getElementById('hist-overlay').classList.contains('visible'), card: !document.getElementById('rdy-1').hidden,
      r: JSON.parse(localStorage.getItem(readinessKey('1')) || 'null') }));
    if (mode === 'full') t.check('step 3c: Let\'s go closes it and the day shows what was said, folded', !after.sheet && after.card && !after.r.skipped && after.r.sleep === 4, JSON.stringify(after));
    if (mode === 'nopain') t.check('step 3c: three answers with no pain answer are kept the old way when the sheet closes', !after.sheet && !after.r.skipped && after.r.sleep === 3 && !('pain' in after.r), JSON.stringify(after));
    if (mode === 'none') t.check('step 3c: closed with nothing answered, the skip stands and the day shows no check-in', !after.sheet && !after.card && after.r.skipped, JSON.stringify(after));
    t.check(`step 3 (${mode}): no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The workout screen, step 4: Train mode (Amir, 2026-12-11) ═══════════════════════════════════════════════════════════
  //   a. List is the default again (Amir, 2026-12-12: "list mode should be the standard"); the day's Train mode | List pick is kept on the phone
  //   b. Start (Train mode) opens it; its head has List, the session's clock and Pause; the strip has one piece per exercise and the warm-up
  //   c. the warm-up one move at a time (a two-move warm-up here)
  //   d. rest on by default; Train without the rest timer turns it off (kept), How hard? then sits on the set screen, Done goes on at once
  //   e. List leaves for the list, and the pill takes the athlete back
  {
    const P = H.fixture();
    const wu = P.workouts.days[0].blocks[0];
    wu.exercises.push(Object.assign(JSON.parse(JSON.stringify(wu.exercises[0])), { name: 'Glute Bridge', exId: '' }));
    const { ctx, p } = await openDay(browser, { w: 390, h: 844, prog: P, train: true });
    const a1 = await p.evaluate(() => { localStorage.removeItem('aa_guided'); return { pref: guidedPref(), modeShown: !!document.querySelector('#day-view .day-content.active .dv-mode-b[data-m="list"]') }; });
    t.check('step 4a: on a phone that never picked, List is the default, and the day offers Train mode | List', a1.pref === false && a1.modeShown, JSON.stringify(a1));
    await p.click('#day-view .day-content.active .dv-mode-b[data-m="list"]');
    const a2 = await p.evaluate(() => ({ key: localStorage.getItem('aa_guided'), pref: guidedPref() }));
    await p.click('#day-view .day-content.active .dv-mode-b[data-m="train"]');
    const a3 = await p.evaluate(() => localStorage.getItem('aa_guided'));
    t.check('step 4a: the pick is kept on the phone (List "0", Train mode "1")', a2.key === '0' && a2.pref === false && a3 === '1', JSON.stringify({ a2, a3 }));
    await p.evaluate(() => toggleSessionTimer('1')); await H.settle(p);
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);   // the check-in sheet over it
    // ⋯ in Train mode (2026-12-12): the bar's menu over Train mode, Stop here under the finger, Ask Amir there, and ⋯ again folds it
    await p.click('#stepOverlay .step-more'); await H.settle(p);
    const mo = await p.evaluate(() => { const m = document.querySelector('#stepOverlay .stb-menu.in-step'), r = m && m.getBoundingClientRect();
      const st = m && m.querySelector('.session-timer-ask'), rr = st && st.getBoundingClientRect(), hit = rr && rr.height && document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2);
      return { open: !!m && r.height > 100, stop: !!hit && !!hit.closest('.session-timer-ask'), ask: !!(m && m.querySelector('.session-timer-ask')) }; });
    t.check('step 4g: ⋯ in Train mode opens the session menu on top, with Ask Amir under the finger', mo.open && mo.stop && mo.ask, JSON.stringify(mo));
    await p.mouse.click(30, 300); await H.settle(p);
    t.check('step 4g: a tap outside folds it, and the menu goes back into its bar', await p.evaluate(() => !document.querySelector('.session-timer.open') && !document.body.classList.contains('step-more-on') && !!document.querySelector('#timer-' + STEP.day + ' .stb-menu')));
    const b1 = await p.evaluate(() => ({ step: !!STEP, exit: (document.querySelector('#stepOverlay .step-exit') || {}).textContent, clock: (document.getElementById('step-clock') || {}).textContent,
      strip: document.querySelectorAll('#step-prog > span').length, units: new Set(STEP.seq.map((it, i) => it.group ? 'g' + i : 'e' + it.exI)).size }));
    t.check('step 4b: Start opens Train mode, its head has List and the session clock', b1.step && /List/.test(b1.exit) && /^\d\d:\d\d$/.test(b1.clock), JSON.stringify(b1));
    t.check('step 4b: the strip has one piece per exercise and one for the warm-up', b1.strip === b1.units && b1.strip >= 2, JSON.stringify(b1));
    await p.click('#step-pause'); await H.settle(p);
    const b2 = await p.evaluate(() => ({ running: !!(loadTimer('1') || {}).running, paused: document.getElementById('step-pause').classList.contains('paused') }));
    await p.click('#step-pause'); await H.settle(p);
    const b3 = await p.evaluate(() => !!(loadTimer('1') || {}).running);
    t.check('step 4b: Pause in the head pauses the session (orange) and resumes it', !b2.running && b2.paused && b3, JSON.stringify({ b2, b3 }));
    const c1 = await p.evaluate(() => ({ group: !!STEP.seq[STEP.pos].group, now: (document.querySelector('#step-scroll .sg-now-k') || {}).textContent, btn: document.querySelector('#step-footer .step-primary-btn').textContent }));
    await p.click('#step-footer .step-primary-btn'); await H.settle(p);
    const c2 = await p.evaluate(() => ({ group: !!STEP.seq[STEP.pos].group, now: (document.querySelector('#step-scroll .sg-now-k') || {}).textContent, ticked: STEP.seq[STEP.pos].cards ? STEP.seq[STEP.pos].cards.filter(c => c.classList.contains('checked')).length : -1 }));
    t.check('step 4c: the warm-up is one move at a time: Now · 1 of 2 with Done · next move, then Now · 2 of 2', c1.group && c1.now === 'Now · 1 of 2' && /next move/.test(c1.btn) && c2.group && c2.now === 'Now · 2 of 2' && c2.ticked === 1, JSON.stringify({ c1, c2 }));
    await p.click('#step-footer .step-primary-btn'); await H.settle(p);
    const c3 = await p.evaluate(() => ({ group: !!STEP.seq[STEP.pos].group, name: STEP.seq[STEP.pos].name }));
    t.check('step 4c: the last move\'s Done moves on to the first exercise', !c3.group && !!c3.name, JSON.stringify(c3));
    await p.click('#step-footer .step-primary-btn'); await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 3000); await H.settle(p);
    const d1 = await p.evaluate(() => ({ rest: document.getElementById('timerOverlay').classList.contains('visible'), off: !document.getElementById('timerRestOff').hidden, pos: STEP.pos }));
    t.check('step 4d: rest is on by default, with Train without the rest timer on the rest screen', d1.rest && d1.off, JSON.stringify(d1));
    await p.click('#timerRestOff'); await H.settle(p);
    const d2 = await p.evaluate(() => ({ key: localStorage.getItem('aa_trainrest'), rest: document.getElementById('timerOverlay').classList.contains('visible'), rpe: !!document.querySelector('#gsSet .gs-rpe'), on: !!document.querySelector('#gsSet .gs-resto'), btn: document.querySelector('#step-footer .step-primary-btn').textContent }));
    t.check('step 4d: it turns rest off on the phone and moves on; How hard? and "turn it on" are on the set screen', d2.key === '0' && !d2.rest && d2.rpe && d2.on && d2.btn === 'Done · next', JSON.stringify(d2));
    const pos0 = await p.evaluate(() => STEP.pos);
    await p.click('#step-footer .step-primary-btn'); await H.settle(p);
    const d3 = await p.evaluate(p0 => ({ rest: document.getElementById('timerOverlay').classList.contains('visible'), moved: STEP.pos > p0 }), pos0);
    t.check('step 4d: with rest off, Done goes to the next set at once', !d3.rest && d3.moved, JSON.stringify(d3));
    await p.click('#gsSet .gs-resto'); await H.settle(p);
    t.check('step 4d: "turn it on" turns rest back on', (await p.evaluate(() => localStorage.getItem('aa_trainrest'))) === '1');
    // Hurts, or can't do it? on an exercise in Train mode (Amir, 2026-12-12: "why the hell its not there any more": it was scoped to the list)
    const rp = await p.evaluate(() => { const l = document.querySelector('#step-scroll .rp-line'); if (!l) return { line: false };
      let vis = true; for (let x = l; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') vis = false; }
      l.click(); return { line: vis && l.getBoundingClientRect().height >= 44, sheet: !!document.querySelector('#hist-overlay.visible'), name: _rp && _rp.name, card: STEP.homeCard && STEP.homeCard.querySelector('.item-name').textContent.trim() }; });
    t.check('step 4f: Train mode shows Hurts, or can\'t do it? on an exercise, and it opens Tell Amir for that exercise', rp.line && rp.sheet && !!rp.name && rp.name === rp.card, JSON.stringify(rp));
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    await p.click('#stepOverlay .step-exit'); await H.settle(p);
    const e1 = await p.evaluate(() => ({ step: !!STEP, pill: !!document.getElementById('trainBack') && !document.getElementById('trainBack').hidden, pref: guidedPref() }));
    t.check('step 4e: List leaves Train mode for the list (still the pick) and shows Back to Train mode', !e1.step && e1.pill && e1.pref, JSON.stringify(e1));
    await p.evaluate(() => toggleBarMore('1')); await H.settle(p);
    t.check('step 4e: with the ⋯ menu open, the Back to Train mode pill is out of the way', await p.evaluate(() => getComputedStyle(document.getElementById('trainBack')).display === 'none'));
    await p.evaluate(() => toggleBarMore('1')); await H.settle(p);
    const ph = await p.evaluate(() => { const n = document.querySelector('#day-view .ex-coach-note'); if (!n) return null; const b = getComputedStyle(n, '::before'); return { img: b.backgroundImage, w: b.width }; });
    t.check('Amir\'s note on an exercise carries his photo (2026-12-12)', !!ph && /coach\.jpg/.test(ph.img) && ph.w === '32px', JSON.stringify(ph));
    await p.click('#trainBack'); await H.settle(p);
    t.check('step 4e: the pill takes the athlete back into Train mode', await p.evaluate(() => !!STEP && document.getElementById('trainBack').hidden));
    t.check('step 4: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The walk-through fixes (Amir, 2026-12-12: "in the preparation and warm up, it doesnt show any of the activation exercises, it doesnt
  //     come with you to do 2 rounds") ═══════════════════════════════════════════════════════════════════════════════════════
  //   a. List: Start opens the warm-up with its circuit's movements showing; a round ticked says the next one and offers its rest
  //   b. a superset's How hard? waits for its round
  //   c. Train mode walks the warm-up circuit movement by movement, round by round, with its rest between rounds, and ticks it whole
  //   d. Train mode's last screen is the session's, and Back to Train mode stays off the finish card
  {
    const P = H.fixture();
    const d0 = P.workouts.days[0];
    d0.blocks = [
      { title: 'Activation & Prep', exercises: [
        { type: 'simple', name: 'Stationary Bike', exId: 'stationary-bike', rx: { time: '5 min' } },
        { type: 'circuit', name: 'Lower Primer', rx: { rounds: 2, rest: 30 }, items: [
          { name: 'Banded Glute Bridge', rx: { reps: 15 } }, { name: 'Bodyweight Squat', rx: { reps: 10 } }, { name: 'Dead Bug', rx: { reps: 8 } } ] } ] },
      { title: 'Strength', exercises: [
        { type: 'standard', name: 'Barbell Back Squat', exId: 'barbell-back-squat', rx: { sets: 2, reps: 6, rpe: 7, rest: 120 } },
        { type: 'circuit', name: 'Push-Pull Superset', rx: { rounds: 3, rest: 90 }, items: [
          { name: 'Dumbbell Bench Press', rx: { reps: 10, rpe: 8 } }, { name: 'Chest-Supported Dumbbell Row', rx: { reps: 12, rpe: 8 } } ] } ] } ];
    // a, b: the list
    {
      const { ctx, p } = await openDay(browser, { w: 390, h: 844, prog: P });
      await p.evaluate(() => beginSession('1')); await H.settle(p);
      await p.evaluate(() => { if (document.querySelector('#hist-overlay.visible')) closeHistorySheet(); }); await H.settle(p);
      const a1 = await p.evaluate(() => { const w = document.querySelector('#day1 .dv-grp.is-warm'), c = w && w.querySelector('.round-group');
        return { open: !!w && w.getBoundingClientRect().height > 0, shut: !!c && c.classList.contains('collapsed') }; });
      t.check('walk a: Start on the list: the warm-up is its own tray, its circuit a shut card like any other (2026-12-12)', a1.open && a1.shut, JSON.stringify(a1));
      await p.locator('#day-view .checklist-item', { hasText: 'Lower Primer' }).first().locator('.item-main').click(); await H.settle(p);
      const a1b = await p.evaluate(() => { const c = document.querySelector('#day1 .dv-grp.is-warm .round-group');
        return { open: !c.classList.contains('collapsed'), moves: [...c.querySelectorAll('.round-row')].filter(r => r.getBoundingClientRect().height > 0).length }; });
      t.check('walk a: a tap opens it, its three movements showing', a1b.open && a1b.moves === 3, JSON.stringify(a1b));
      await p.locator('#day-view .checklist-item', { hasText: 'Lower Primer' }).first().locator('.round-tick').nth(0).click(); await H.settle(p);
      const a2 = await p.evaluate(() => { const t = document.getElementById('aaToast'); return t && !t.hidden ? t.innerText.replace(/\s+/g, ' ') : ''; });
      t.check('walk a: round 1 ticked says Round 2 next and offers Start rest', /Round 1 done\. Round 2 next\./.test(a2) && /Start rest/.test(a2), a2);
      await p.locator('#aaToast .aa-toast-go').click(); await H.settle(p);
      const a3 = await p.evaluate(() => ({ rest: document.getElementById('timerOverlay').classList.contains('visible'), secs: timerDuration, title: document.getElementById('timer-exercise-name').textContent, line: document.getElementById('timerSetLine').textContent }));
      t.check('walk a: Start rest opens the 30 s written between rounds, named Lower Primer with Round 2 next under it', a3.rest && a3.secs === 30 && a3.title === 'Lower Primer' && a3.line === 'Round 2 next', JSON.stringify(a3));
      await p.evaluate(() => closeTimer()); await H.settle(p);
      const ss = p.locator('#day-view .checklist-item', { hasText: 'Push-Pull Superset' }).first();
      await ss.locator('.item-name').click(); await H.settle(p);
      const vis = () => ss.evaluate(c => [...(cardDetail(c) || c).querySelectorAll('.ex-log .rpe-row')].map(r => getComputedStyle(r).display !== 'none'));
      const b1 = await vis();
      await ss.locator('.round-tick').nth(0).click(); await H.settle(p);
      const b2 = await vis();
      t.check('walk b: a superset shows no How hard? before a round is ticked, then only round 1\'s', b1.length === 3 && b1.every(v => !v) && b2[0] && !b2[1] && !b2[2], JSON.stringify({ b1, b2 }));
      t.check('walk a-b: no page errors', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
    // c, d: Train mode
    {
      const { ctx, p } = await openDay(browser, { w: 390, h: 844, prog: P, train: true });
      await p.evaluate(() => beginSession('1')); await H.settle(p);
      await p.evaluate(() => { if (document.querySelector('#hist-overlay.visible')) closeHistorySheet(); }); await H.settle(p);
      const read = () => p.evaluate(() => ({ k: (document.querySelector('#step-scroll .sg-now-k') || {}).textContent, name: (document.querySelector('#step-scroll .sg-now-name') || {}).textContent,
        pill: document.getElementById('step-pill').textContent, btn: (document.querySelector('#step-footer .step-primary-btn') || {}).textContent, list: document.querySelectorAll('#step-scroll .sg-round li').length }));
      const done = async () => { await p.click('#step-footer .step-primary-btn'); await H.settle(p); };
      await done();   // the bike
      const seen = [];
      for (let k = 0; k < 6; k++) {
        const r = await read(); seen.push(r);
        await done();
        if (await p.evaluate(() => document.getElementById('timerOverlay').classList.contains('visible'))) {
          seen.push({ rest: await p.evaluate(() => ({ secs: timerDuration, title: document.getElementById('timerSetLine').textContent })) });
          await p.evaluate(() => closeTimer()); await H.settle(p);
        }
      }
      const moves = seen.filter(x => x.name);
      t.check('walk c: Train mode walks the circuit movement by movement, round by round (A, B, C, then again), naming the circuit and the round',
        moves.length === 6 && moves.map(m => m.name).join(',') === 'Banded Glute Bridge,Bodyweight Squat,Dead Bug,Banded Glute Bridge,Bodyweight Squat,Dead Bug'
        && /Lower Primer · Round 1 of 2/.test(moves[0].k) && /Round 2 of 2/.test(moves[3].k) && moves[0].pill === 'Round 1 of 2' && moves[0].list === 3, JSON.stringify(moves));
      const rest = seen.find(x => x.rest);
      t.check('walk c: the round\'s last movement says Done · rest 30 s, and the 30 s rest titled Round 2 next opens once, between the rounds',
        moves[2].btn === 'Done · rest 30 s' && seen.filter(x => x.rest).length === 1 && rest.rest.secs === 30 && rest.rest.title === 'Round 2 next', JSON.stringify(seen.map(x => x.btn || x.rest)));
      const c3 = await p.evaluate(() => ({ circ: document.querySelector('#day1 .round-group').classList.contains('checked'), on: STEP && !STEP.seq[STEP.pos].group, name: STEP && STEP.seq[STEP.pos].name }));
      t.check('walk c: after the last round the circuit is ticked and Train mode goes on to the first exercise', c3.circ && c3.on && c3.name === 'Barbell Back Squat', JSON.stringify(c3));
      // the superset in Train mode: its round circles and Log are off its screen
      await p.evaluate(() => { STEP.pos = STEP.seq.findIndex(it => it.circuit); renderStep(); }); await H.settle(p);
      const c4 = await p.evaluate(() => ({ circ: document.getElementById('step-scroll').classList.contains('is-circ'), ticks: [...document.querySelectorAll('#step-scroll .round-tick')].filter(b => b.getBoundingClientRect().height > 0).length,
        rpe: [...document.querySelectorAll('#step-scroll .ex-log .rpe-row')].filter(b => b.getBoundingClientRect().height > 0).length, pill: document.getElementById('step-pill').textContent }));
      t.check('walk b: Train mode\'s superset round shows the round, not every round\'s circle and How hard?', c4.circ && c4.ticks === 0 && c4.rpe === 0 && c4.pill === 'Round 1 of 3', JSON.stringify(c4));
      // to the end
      for (let k = 0; k < 12 && await p.evaluate(() => !!STEP && !document.querySelector('#step-scroll .step-complete')); k++) {
        await done();
        if (await p.evaluate(() => document.getElementById('timerOverlay').classList.contains('visible'))) { await p.evaluate(() => closeTimer()); await H.settle(p); }
      }
      const d1 = await p.evaluate(() => ({ eb: document.getElementById('step-eyebrow').textContent, pill: document.getElementById('step-pill').textContent, name: document.getElementById('step-name').textContent,
        title: (document.querySelector('.step-complete-title') || {}).textContent, boxes: document.querySelectorAll('#step-scroll .gs-in, #step-scroll .ex-set-row').length,
        foot: [...document.querySelectorAll('#step-footer button')].map(b => b.textContent.trim()) }));
      t.check('walk d: the last screen is the session\'s: Day 1 · All done, Session complete, Everything logged, no exercise boxes, ⋯ and Finish session',
        d1.eb === 'Day 1' && d1.pill === 'All done' && d1.name === 'Session complete' && d1.title === 'Everything logged.' && d1.boxes === 0 && d1.foot.join('|') === '⋯|Finish session ✓', JSON.stringify(d1));
      await p.click('#step-footer .step-primary-btn'); await H.settle(p);
      const d2 = await p.evaluate(() => ({ step: !!STEP, pill: !!document.getElementById('trainBack') && getComputedStyle(document.getElementById('trainBack')).display !== 'none' && !document.getElementById('trainBack').hidden }));
      t.check('walk d: Finish session lands on the finish card with no Back to Train mode over it', !d2.step && !d2.pill, JSON.stringify(d2));
      t.check('walk c-d: no page errors', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
  }

  // ── How hard? stays inside its card on a narrow phone (2026-12-22, Amir: "fix the 320 px sideways scroll on the day page"). The word
  //    beside five 44 px keys needed more than a 320 px phone's card (in Farsi, more than a 375 px one's): once a set was ticked the row
  //    ran past the card and the whole day page scrolled sideways. The keys now take a line of their own when they do not fit. ──
  for (const [w, lang, oneLine] of [[320, 'en', false], [320, 'fa', false], [375, 'fa', false], [414, 'en', true], [414, 'fa', true]]) {
    const P = H.fixture(); P.athlete.lang = lang;
    P.workouts.days[0].blocks.push({ title: 'Strength', exercises: [{ type: 'circuit', name: 'Row & Press Pair', rx: { rounds: 3, rpe: 8, rest: 90 },
      items: [{ name: 'Machine Plate-Loaded Row', rx: { reps: 10 } }, { name: 'Dumbbell Bench Press', rx: { reps: 10 } }] }] });
    const { ctx, p } = await openDay(browser, { w, h: 740, prog: P });
    await clock(p); await tickOne(p);
    await H.until(p, () => !!document.querySelector('.ex-set-row.rpe-open .ex-set-rpe')); await H.settle(p);
    const m = await p.evaluate(() => {
      const row = document.querySelector('.ex-set-row.rpe-open .ex-set-rpe'), cs = getComputedStyle(row), r = row.getBoundingClientRect();
      const lo = r.left + parseFloat(cs.paddingLeft) - 0.5, hi = r.right - parseFloat(cs.paddingRight) + 0.5;
      const keys = [...row.querySelectorAll('.rpe-btn')].map(b => b.getBoundingClientRect()), q = row.querySelector('.ex-set-rpe-q').getBoundingClientRect();
      return { sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, n: keys.length, inside: keys.concat([q]).every(k => k.left >= lo && k.right <= hi),
        minKey: Math.round(Math.min(...keys.map(k => k.width))), oneLine: keys.every(k => k.top < q.bottom - 1), fa: document.documentElement.classList.contains('is-fa') };
    });
    t.check(`How hard? at ${w} px in ${lang}: the day page does not scroll sideways, the word and the five keys sit inside the band, every key 44 px or wider, `
      + (oneLine ? 'all on one line' : 'the keys on a line of their own'),
      m.sideways === 0 && m.n === 5 && m.inside && m.minKey >= 44 && m.oneLine === oneLine && m.fa === (lang === 'fa'), JSON.stringify(m));
    // A superset's weight box (2026-12-22, Amir: "fix the kg tag at 320 px too"): beside the box a 320 px phone left the movement's name
    // 60 px, four broken lines; there the box goes under the name and dose. From 360 px it stays beside them, as before.
    await p.evaluate(`(() => { const c = ${H.card('Row & Press Pair')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.id = 'pairw'; c.scrollIntoView({ block: 'center' }); })()`);
    await H.until(p, () => !!document.querySelector('#pairw .wt-field')); await H.settle(p);
    const s = await p.evaluate(() => {
      const c = document.getElementById('pairw'), card = c.getBoundingClientRect(), r = e => e.getBoundingClientRect();
      return [...c.querySelectorAll('.round-row-main')].filter(x => x.querySelector('.wt-field')).map(row => {
        const n = r(row.querySelector('.round-name')), f = r(row.querySelector('.wt-field')), tg = r(row.querySelector('.circ-unit'));
        return { nameW: Math.round(n.width), fieldW: Math.round(f.width), tagW: Math.round(tg.width), tagH: Math.round(tg.height), under: f.top >= n.bottom - 1,
          inCard: f.left >= card.left && f.right <= card.right && n.left >= card.left && n.right <= card.right };
      }).concat([{ sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }]);
    });
    const rows = s.slice(0, -1);
    t.check(`a superset at ${w} px in ${lang}: each movement's name has 90 px or more, its 108 px weight box and 40 × 44 px unit tag sit inside the card, `
      + (w < 360 ? 'the box under the name' : 'the box beside the name') + ', no sideways scroll',
      rows.length === 2 && rows.every(x => x.nameW >= 90 && x.fieldW === 108 && x.tagW >= 40 && x.tagH >= 44 && x.inCard && x.under === (w < 360)) && s[s.length - 1].sideways === 0, JSON.stringify(s));
    t.check(`How hard? at ${w} px in ${lang}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
