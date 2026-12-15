// The Habit tracker redesign (2026-12-15, Amir's approved design): Home's card, a habit's sheet, Daily habits.  node scripts/headless/habit-tracker.js [--out <dir>]
//
// What this holds. HOME: the ring's number is the day gate's own share (dayParts(k, 'gate')), "N points to go" until the day counts and "Day counted" /
// "Perfect day" by the engine's gate (dayQualifies), never by the score alone; seven day buttons (today and 3 back fill in, older ones look only); six
// tiles with the day's number, a line, a bar to number / target, the personal Steps number everywhere; + on a tile changes the number; the footer's run and
// "N of M done"; "From your habits +N XP today" only with the career on and XP to say. THE SHEET: logging first in a well, then the last 7 days with the
// goal line and the real number over each bar, the run, both folds shut (and kept open through a tap on +), the XP words from XP_RULES, a way to the list.
// DAILY HABITS: the matrix (partial fill, tick, compact number, score row, counted days), a row opens its habit's sheet, the XP card. FARSI: no English left in
// these screens, no Latin digits. No page errors. --out saves screenshots (Home, Steps, Water, Supps, Daily habits at 320 and 390, light and dark, English
// and Farsi).
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const path = require('path');
const H = require('./lib');

const OUT = (() => { const i = process.argv.indexOf('--out'); return i > 0 ? process.argv[i + 1] : null; })();
const DAY = 86400000;
const key = n => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);   // the pages here run in UTC
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now(), roster: [{ from: '2026-11-01', ids: ['strength', 'steps', 'sleep', 'fuel', 'water', 'supps'] }] };
// [days ago, session, steps, sleep, protein, water, supps]
const LOG = {};
[[0, 0, 4200, 7, 1, 3, 0], [1, 1, 7800, 7.5, 3, 6, 1], [2, 0, 10800, 7.5, 3, 8, 1], [3, 1, 7800, 7.5, 2, 8, 0], [4, 0, 10800, 7.5, 2, 6, 1], [5, 1, 7000, 7.5, 3, 8, 1], [6, 0, 1500, 0, 2, 0, 0]]
  .forEach(([n, st, sp, sl, f, w, s]) => { LOG[key(n)] = { strength: st, steps: sp, sleep: sl, fuel: f, water: w, supps: s }; });
const TGT = { global: 10000, rows: [{ from: key(9), steps: 7000 }] };   // Amir's number for this athlete: 7,000 from 9 days ago

async function open(browser, o) {
  o = o || {};
  const w = o.w || 390;
  const { ctx, p } = await H.openProgram(browser, { tz: 'UTC', w, h: w <= 320 ? 640 : 844, dark: !!o.dark, seed: { _hab_cfg: CFG, _hab_log: LOG, _steps_tgt: TGT }, stub: {},
    ...(o.fa ? { preload: () => localStorage.setItem('aa_lang', 'fa') } : {}) });
  if (o.fa) { await p.evaluate(() => localStorage.setItem('aa_lang', 'fa')); await p.reload(); await p.waitForTimeout(1500); }
  await p.waitForTimeout(500);
  if (o.career) await career(p);
  return { ctx, p };
}
// The career on, with the habits' XP the server says (get_profile's career.habits.xp): the XP row, the XP words and Daily habits' XP number.
async function career(p) {
  await p.evaluate(() => { CAREER_T = { p: { ready: true, switch: { xp: true }, career: { xp: 13925, level: 18, habits: { xp: 8190 } }, rules: {} }, at: Date.now() }; paintTodayCard(); if (document.querySelector('#screen-habits.active')) renderHabitList(); });
  await p.waitForTimeout(150);
}
const shot = async (p, sel, name) => { if (OUT) await p.locator(sel).first().screenshot({ path: path.join(OUT, name + '.png') }).catch(e => console.log('shot', name, e.message)); };
const SHEET = '#hist-overlay .readiness-modal';
const txt = (p, sel) => p.evaluate(s => (document.querySelector(s) || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(), sel);
const gate = p => p.evaluate(() => { const H = AAHabits, g = H.dayParts(H.TKEY(), 'gate'); return g.total ? Math.round(g.done / g.total * 100) : 0; });

(async () => {
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. Home, 390, English, light ──
  {
    const { ctx, p } = await open(browser, { w: 390 });
    const score = await gate(p);
    const ring = await p.evaluate(() => ({ v: document.querySelector('.yd-ring .today-v').textContent, label: document.querySelector('.yd-ring').getAttribute('aria-label'), p: document.querySelector('.yd-ring').style.getPropertyValue('--p'),
      hl: document.querySelector('.yd-hl').textContent, sub: document.querySelector('.yd-sub').textContent, k: document.querySelector('.yd-k').textContent, bar: !!document.querySelector('.yd-bar'), arcs: document.querySelectorAll('.hm-arc').length,
      title: document.querySelector('.hm-hgo').textContent, view: document.querySelector('.hm-vw').textContent.trim(), counts: AAHabits.dayQualifies(AAHabits.TKEY()) }));
    t.check('the ring says the day gate\'s share (dayParts gate), and the ring draws that much', ring.v === String(score) && ring.p === String(score) && /of 100/.test(await txt(p, '.yd-ring')), JSON.stringify(ring));
    t.check('"N points to go" is the line minus the score while the day does not count; "A day counts at 80"; "Today · Day score"; no striped bar, no tile arcs',
      !ring.counts && ring.hl === (80 - score) + ' points to go' && ring.sub === 'A day counts at 80' && ring.k === 'Today · Day score' && !ring.bar && ring.arcs === 0, JSON.stringify(ring));
    t.check('the ring\'s accessible name: Day score N of 100 and the headline', ring.label === 'Day score ' + score + ' of 100. ' + ring.hl, ring.label);
    t.check('Habit tracker and View week open Daily habits', ring.title === 'Habit tracker' && ring.view === 'View week', JSON.stringify(ring));
    await p.evaluate(() => document.querySelector('.hm-vw').click());
    t.check('View week goes to Daily habits', await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-habits', 3000));
    await p.evaluate(() => goTo('home'));

    // the seven days
    const wk = await p.evaluate(() => [...document.querySelectorAll('.today-card .yd-week .ws-d')].map(d => ({ tag: d.tagName, on: d.getAttribute('onclick') || '', al: d.getAttribute('aria-label'), pressed: d.getAttribute('aria-pressed'), h: Math.round(d.getBoundingClientRect().height), cls: d.querySelector('.ws-sq').className })));
    t.check('seven days: the first three look only (habPeekDay), today and the 3 before it fill in (habSetDay), today is the selected one',
      wk.length === 7 && wk.slice(0, 3).every(d => /habPeekDay/.test(d.on)) && wk.slice(3).every(d => /habSetDay/.test(d.on)) && wk[6].pressed === 'true' && wk.filter(d => d.pressed === 'true').length === 1 && /^Today: /.test(wk[6].al), JSON.stringify(wk.map(d => d.on + d.pressed)));
    t.check('a day that counted is a tint with a tick, the others are quiet; every day is 44 px tall or more', wk.filter(d => /is-hit/.test(d.cls)).length === await p.evaluate(() => [-6, -5, -4, -3, -2, -1].filter(n => AAHabits.dayQualifies(AAHabits.fmtKey(AAHabits.addDays(AAHabits.today(), n)))).length) && wk.every(d => d.h >= 44), JSON.stringify(wk.map(d => d.cls + d.h)));

    // the tiles, with Amir's own Steps number
    const tl = await p.evaluate(() => {
      const o = {};
      document.querySelectorAll('.today-card .hm-tile.hb-wrap').forEach(el => {
        const tv = el.querySelector('.hm-tv'), ts = el.querySelector('.hm-ts'), tn = el.querySelector('.hm-tn'), b = el.querySelector('.hm-tb');
        o[el.dataset.h] = { name: tn.textContent, v: tv.textContent, sub: ts.textContent, w: el.querySelector('.hm-pg i').style.width, al: b.getAttribute('aria-label'), plus: !!el.querySelector('.hm-plus'), go: !!el.querySelector('.hm-tgo'), tk: !!el.querySelector('.hm-tk'),
          clip: tv.scrollWidth > tv.clientWidth + 1 || ts.scrollWidth > ts.clientWidth + 1, hit: Math.round(b.getBoundingClientRect().height) };
      });
      return o;
    });
    t.check('Steps: 4,200 of the athlete\'s own 7,000 (never 10,000, even in the aria name), the bar at 60%', tl.steps && tl.steps.v === '4,200' && tl.steps.sub === 'of 7,000 steps' && tl.steps.w === '60%' && /4,200 of 7,000 steps/.test(tl.steps.al) && !/10,000/.test(JSON.stringify(tl.steps)), JSON.stringify(tl.steps));
    t.check('Water 3 of 8 glasses (38%), Protein 1 of 3 meals, Sleep 7.0 of 7.5 hours', tl.water.v === '3' && tl.water.sub === 'of 8 glasses' && tl.water.w === '38%' && tl.fuel.v === '1' && tl.fuel.sub === 'of 3 meals' && tl.sleep.v === '7.0' && tl.sleep.sub === 'of 7.5 hours', JSON.stringify([tl.water, tl.fuel, tl.sleep]));
    t.check('the session and Supps: To do, From plan / Not logged, the session shows › and Supps a tick circle; a count habit has +', tl.strength.v === 'To do' && tl.strength.sub === 'From plan' && tl.strength.go && !tl.strength.plus && tl.supps.v === 'To do' && tl.supps.sub === 'Not logged' && tl.supps.plus && tl.steps.plus, JSON.stringify([tl.strength, tl.supps]));
    t.check('nothing is clipped on a tile, and every tile is 44 px tall or more', Object.values(tl).every(x => !x.clip && x.hit >= 44), JSON.stringify(Object.values(tl).map(x => x.clip + ':' + x.hit)));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    t.check('Home does not scroll sideways', ov <= 0, ov);

    // + on a tile
    await p.evaluate(() => document.querySelector('.hm-tile[data-h="water"] .hm-plus').click());
    const wa = await p.evaluate(() => ({ v: document.querySelector('.hm-tile[data-h="water"] .hm-tv').textContent, w: document.querySelector('.hm-tile[data-h="water"] .hm-pg i').style.width, log: HAB_LOG[AAHabits.TKEY()].water }));
    t.check('+ on the Water tile adds a glass (4, 50%)', wa.v === '4' && wa.w === '50%' && wa.log === 4, JSON.stringify(wa));
    await p.evaluate(() => document.querySelector('.hm-tile[data-h="supps"] .hm-plus').click());
    const su = await p.evaluate(() => ({ v: document.querySelector('.hm-tile[data-h="supps"] .hm-tv').textContent, sub: document.querySelector('.hm-tile[data-h="supps"] .hm-ts').textContent, tk: !!document.querySelector('.hm-tile[data-h="supps"] .hm-tk') }));
    t.check('the tick circle on Supps marks it done: Done, Goal met, a tick', su.v === 'Done' && su.sub === 'Goal met' && su.tk, JSON.stringify(su));

    // the footer
    const ft = await p.evaluate(() => ({ dn: (document.querySelector('.yd-foot .yd-dn') || {}).textContent, run: (document.querySelector('.yd-foot .yd-run') || {}).textContent || '', streak: AAHabits.dayStreak(), n: AAHabits.rosterOn(AAHabits.TKEY()).filter(h => AAHabits.isDone(h)).length, tot: AAHabits.rosterOn(AAHabits.TKEY()).length }));
    t.check('footer: "X of Y done", and the flame run only from 2 days in a row', ft.dn === ft.n + ' of ' + ft.tot + ' done' && (ft.streak >= 2 ? ft.run === ft.streak + ' days in a row' : ft.run === ''), JSON.stringify(ft));
    // the headline turns to Day counted by the engine's gate, then Perfect day
    await p.evaluate(() => { habSetVal('supps', 0); habSetVal('steps', 7000); habSetVal('sleep', 7.5); habSetVal('fuel', 3); habSetVal('water', 8); });
    const c1 = await p.evaluate(() => ({ hl: document.querySelector('.yd-hl').textContent, tick: !!document.querySelector('.yd-hl svg'), score: document.querySelector('.yd-ring .today-v').textContent, q: AAHabits.dayQualifies(AAHabits.TKEY()), ring: document.querySelector('.yd-ring').getAttribute('aria-label') }));
    t.check('all done but the session: "Day counted" with a tick (the gate, whatever the score says)', c1.q && c1.hl === 'Day counted' && c1.tick && /Day counted$/.test(c1.ring), JSON.stringify(c1));
    await p.evaluate(() => habSetVal('supps', 1));
    t.check('every habit done: "Perfect day"', await p.evaluate(() => document.querySelector('.yd-hl').textContent === 'Perfect day'));
    await p.evaluate(() => { habSetVal('steps', 4200); habSetVal('sleep', 7); habSetVal('fuel', 1); habSetVal('water', 3); habSetVal('supps', 0); });

    // a day to fill in, and a closed day to look at
    await p.evaluate(() => document.querySelectorAll('.today-card .yd-week .ws-d')[3].click());
    const fi = await p.evaluate(() => ({ k: document.querySelector('.yd-k').textContent, slip: (document.querySelector('.yd-slip') || {}).textContent || '', plus: document.querySelectorAll('.hm-plus').length, sel: document.querySelectorAll('.ws-d.is-sel').length, peek: !!document.querySelector('.today-card.is-peek'), foot: !!document.querySelector('.yd-foot') }));
    t.check('a day you may still fill in: its date in the head, the date and Back to today in the footer, + stays', / · Day score$/.test(fi.k) && !/^Today/.test(fi.k) && /Back to today/.test(fi.slip) && fi.plus > 0 && fi.sel === 1 && !fi.peek && !fi.foot, JSON.stringify(fi));
    await p.evaluate(() => document.querySelector('.yd-slip .yd-link').click());
    t.check('Back to today puts today back', await p.evaluate(() => /^Today/.test(document.querySelector('.yd-k').textContent) && !!document.querySelector('.yd-foot')));
    await p.evaluate(() => document.querySelectorAll('.today-card .yd-week .ws-d')[1].click());
    const pk = await p.evaluate(() => ({ hl: document.querySelector('.yd-hl').textContent, sub: document.querySelector('.yd-sub').textContent, peek: !!document.querySelector('.today-card.is-peek'), plus: document.querySelectorAll('.hm-plus').length, go: document.querySelectorAll('.hm-tgo, .hm-tk').length, tiles: document.querySelectorAll('.hm-tile.hb-wrap').length, add: !!document.querySelector('.hm-add'), q: AAHabits.dayQualifies(AAHabits.fmtKey(AAHabits.addDays(AAHabits.today(), -5))), day: AAHabits.AKEY(), today: AAHabits.TKEY() }));
    t.check('a closed day: how it ended, what can still change, no + and no Add your own, its tiles show › or a tick, nothing writes to it',
      pk.peek && pk.plus === 0 && !pk.add && pk.go === pk.tiles && /today and the 3 days before it/.test(pk.sub) && (pk.q ? /counted|Perfect/.test(pk.hl) : pk.hl === "Day didn't count") && pk.day === pk.today, JSON.stringify(pk));
    // its sheet only shows
    await p.evaluate(() => document.querySelector('.hm-tile[data-h="water"] .hm-tb').click());
    await p.waitForSelector('#hb-sheet');
    const cs = await p.evaluate(() => ({ well: !!document.querySelector('#hb-sheet .hbs-well.is-peek'), step: document.querySelectorAll('#hb-sheet .hb-step, #hb-sheet .hb-pill, #hb-sheet .hbs-hit').length, k: document.querySelector('#hb-sheet .hbs-k').textContent, v: document.querySelector('#hb-sheet .hbs-pv').textContent.trim(), g: document.querySelector('#hb-sheet .hbs-pg').textContent }));
    t.check('a closed day\'s sheet: its value and goal and nothing to press', cs.well && cs.step === 0 && !/^Today/.test(cs.k) && /glasses|Not logged/.test(cs.v) && cs.g === 'Goal 8 glasses', JSON.stringify(cs));
    await p.evaluate(() => { closeHistorySheet(); habSetDay(AAHabits.TKEY()); });
    t.check('no page errors (Home)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. XP row, the sheets, Daily habits (390, career on) ──
  {
    const { ctx, p } = await open(browser, { w: 390, career: true });
    const xpNow = await p.evaluate(() => habDayXp(AAHabits.TKEY()));
    const row = await p.evaluate(() => { const b = document.querySelector('.hm-xprow'); return b && { t: b.textContent.replace(/\s+/g, ' ').trim(), after: b.previousElementSibling && b.previousElementSibling.className }; });
    t.check('"From your habits +N XP today" is under the card and opens Daily habits', xpNow > 0 && row && row.t.replace(/\s/g, '') === 'Fromyourhabits+' + xpNow + 'XPtoday' && /today-card/.test(row.after), JSON.stringify([xpNow, row]));
    await p.evaluate(() => document.querySelector('.hm-xprow').click());
    t.check('it opens Daily habits', await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-habits', 3000));
    await p.evaluate(() => goTo('home'));

    // Steps' sheet
    await p.evaluate(() => openHabSheet('steps'));
    await H.until(p, () => document.querySelector('#hb-sheet .hb-row'));
    const s1 = await p.evaluate(() => {
      const q = s => document.querySelector('#hb-sheet ' + s), pos = (a, b) => !!(q(a).compareDocumentPosition(q(b)) & Node.DOCUMENT_POSITION_FOLLOWING);
      const days = [-6, -5, -4, -3, -2, -1, 0].map(n => AAHabits.fmtKey(AAHabits.addDays(AAHabits.today(), n)));
      return { title: q('.hbs-t').textContent, k: q('.hbs-k').textContent, sub: q('.hb-sub').textContent, goal: q('.hb-goal').textContent, now: q('.hb-now').textContent, unit: q('.hb-unit').textContent, hit: (q('.hbs-hit') || {}).textContent, hitIn: !!q('.hbs-well .hbs-hit'),
        order: pos('.hbs-well', '.hbs-week') && pos('.hbs-week', '.hbs-run') && pos('.hbs-run', '.hbs-det') && pos('.hbs-det', '.hbs-all2'), bar: q('.hb-bar i').style.width,
        dets: [...document.querySelectorAll('#hb-sheet details.hbs-det')].map(d => d.querySelector('summary').textContent + ':' + d.open), all: document.getElementById('hb-sheet').innerText, bars: document.querySelectorAll('#hb-sheet .hbc-d').length,
        goalLine: !!q('.hbc-goal'), vals: [...document.querySelectorAll('#hb-sheet .hbc-v')].map(v => v.textContent), hits: document.querySelectorAll('#hb-sheet .hbc-bar.is-hit').length,
        wantHits: days.filter(d => AAHabits.isDone(AAHabits.byId('steps'), d)).length, n: q('.hbs-h span').textContent, run: q('.hbs-run').innerText.replace(/\n/g, ' | '), runWant: AAHabits.habitRun('steps'), best: AAHabits.habitBest('steps'),
        stop: !!q('.hbs-list'), today: q('.hbc-d.is-today small').textContent };
    });
    t.check('Steps sheet head: the day and the task with Amir\'s own number', s1.title === 'Walk 7,000 steps' && /^Today · \w{3} \d+ \w{3}$/.test(s1.k), JSON.stringify([s1.title, s1.k]));
    t.check('logging first: 2,800 steps to go against Goal 7,000, 4,200 steps, Hit 7,000 inside the well, the bar at 60%', s1.sub === '2,800 steps to go' && s1.goal === 'Goal 7,000' && s1.now === '4,200' && s1.unit === 'steps' && s1.hit === 'Hit 7,000' && s1.hitIn && s1.bar === '60%', JSON.stringify(s1));
    t.check('the order: well, last 7 days, the run, the folds, See all habits', s1.order);
    t.check('the chart: 7 bars with the real number over each (9.3k style), a goal line, done days counted at the 7,000 goal', s1.bars === 7 && s1.goalLine && s1.vals.length === 7 && s1.vals[6] === '4.2k' && s1.vals[5] === '7.8k' && s1.vals[4] === '11k' && s1.hits === s1.wantHits && s1.n === s1.wantHits + ' of 7 days', JSON.stringify([s1.vals, s1.hits, s1.wantHits, s1.n]));
    t.check('the run row: the habit\'s own run and its best, today\'s label bold', s1.run.indexOf(s1.runWant > 0 ? s1.runWant + ' day' : 'No current streak') === 0 && s1.today.length > 0, s1.run);
    t.check('both folds start shut; no 10,000 anywhere in the sheet (the goal is the athlete\'s own 7,000)', s1.dets.join() === 'What counts?:false,How you earn XP:false' && !/10,000/.test(s1.all.replace(/\n/g, ' ')), JSON.stringify([s1.dets]));
    // the XP words, from XP_RULES
    await p.evaluate(() => { document.querySelectorAll('#hb-sheet details.hbs-det').forEach(d => { d.open = true; }); });
    await p.waitForTimeout(200);
    const xp = await p.evaluate(() => { const r = AAHabits.XP_RULES, w = r.weights.steps, full = Math.round(w * r.completionBonus); return { w, full, extra: full - w, lines: [...document.querySelectorAll('#hb-sheet details.hbs-det')[1].querySelectorAll('.hbs-line')].map(l => l.textContent), link: !!document.querySelector('#hb-sheet .hbs-all') }; });
    t.check('How you earn XP: the weight, the bonus and each 500 steps, all read from XP_RULES; the backfill line; the link', xp.lines[0] === `Reaching your goal earns ${xp.full} XP: ${xp.w} XP for the habit plus a ${xp.extra} XP bonus for finishing it.` && xp.lines[1] === `Part way earns part: each 500 steps earns its share of the ${xp.w} XP.` && xp.lines[2] === 'You can fill in the last 3 days too.' && xp.link, JSON.stringify(xp));
    await shot(p, SHEET, 'en-390-light-steps');
    // a fold stays open through a tap on +
    await p.evaluate(() => document.querySelector('#hb-sheet .hb-step[data-d="1"]').click());
    await p.waitForTimeout(300);
    t.check('a fold the athlete opened stays open when the number changes (+ pressed: 4,700)', await p.evaluate(() => document.querySelectorAll('#hb-sheet details[open]').length === 2 && document.querySelector('#hb-sheet .hb-now').textContent === '4,700'));
    await p.evaluate(() => document.querySelector('#hb-sheet .hbs-hit').click());
    const done = await p.evaluate(() => ({ sub: document.querySelector('#hb-sheet .hb-sub').textContent, hit: !!document.querySelector('#hb-sheet .hbs-hit'), cls: document.querySelector('#hb-sheet .hb-row').className, bar: document.querySelector('#hb-sheet .hb-bar i').style.width }));
    t.check('Hit 7,000 sets the number: Goal reached, no Hit button, the bar full', done.sub === 'Goal reached' && !done.hit && /is-done/.test(done.cls) && done.bar === '100%', JSON.stringify(done));
    await p.evaluate(() => { habSetVal('steps', 4200); });
    // See all habits
    await p.evaluate(() => document.querySelector('#hb-sheet .hbs-all2').click());
    t.check('See all habits closes the sheet and opens Daily habits', await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-habits' && !document.getElementById('hist-overlay').classList.contains('visible'), 3000));

    // Daily habits
    const dh = await p.evaluate(() => {
      const g = document.querySelector('#hab-figs-body'), rows = [...g.querySelectorAll('button.hw-row')];
      const H = AAHabits, days = [-6, -5, -4, -3, -2, -1, 0].map(n => H.fmtKey(H.addDays(H.today(), n)));
      const steps = rows.find(r => /Steps/.test(r.textContent)).querySelectorAll('.hw-c'), water = rows.find(r => /Water/.test(r.textContent)).querySelectorAll('.hw-c');
      const gs = days.map(d => { const p = H.dayParts(d, 'gate'); return Math.round(p.done / p.total * 100); });
      return { rows: rows.map(r => r.querySelector('.hw-n').textContent), cells: rows.map(r => r.querySelectorAll('.hw-c').length), stepsT: [...steps].map(c => c.textContent.trim()), stepsF: [...steps].map(c => c.style.getPropertyValue('--f')), stepsCls: [...steps].map(c => c.className.replace(/hw-c hk-\w+ ?/, '')),
        waterT: [...water].map(c => c.textContent.trim()), waterF: [...water].map(c => c.style.getPropertyValue('--f')), hitTicks: g.querySelectorAll('.hw-c.is-hit svg').length, hits: rows.reduce((n, r) => n + [...r.querySelectorAll('.hw-c.is-hit')].length, 0),
        wantHits: rows.length && AAHabits.rosterOn(H.TKEY()).reduce((n, hb) => n + days.filter(d => H.isDone(hb, d)).length, 0), score: [...g.querySelectorAll('.hw-ok')].map(c => c.textContent), gs, okOn: g.querySelectorAll('.hw-ok.is-ok').length, wantOk: days.filter(d => H.dayQualifies(d)).length,
        foot: g.querySelector('.hw-foot').textContent.replace(/\s+/g, ' ').trim(), range: g.querySelector('.hab-week-r').textContent, head: [...g.querySelectorAll('.hw-d')].length, todayHead: g.querySelector('.hw-d.is-today').textContent,
        how: document.querySelector('#hab-figs-body .hab-how').open, howT: document.querySelector('#hab-figs-body .hab-how p').textContent, run: g.querySelector('.hab-run').textContent.trim(), streak: H.dayStreak(), month: g.querySelector('.hab-mo b').textContent, xp: g.querySelector('.hab-xp b').textContent, chip: (g.querySelector('.hab-chip') || {}).textContent,
        order: [...g.children].map(c => c.className.split(' ')[0]).join(','), side: document.documentElement.scrollWidth - innerWidth };
    });
    t.check('Daily habits: a row a habit (Session, Steps, Sleep, Protein, Water, Supps), seven cells each', dh.rows.join() === 'Session,Steps,Sleep,Protein,Water,Supps' && dh.cells.every(n => n === 7) && dh.head === 7 && dh.range.includes(' – '), JSON.stringify([dh.rows, dh.cells, dh.range]));
    // steps 4,200 of 7,000 today = 60%; 1,500 = 21%; 10,800 / 7,800 / 7,000 are done days (a tick, the whole fill)
    t.check('Steps cells fill toward Amir\'s 7,000: 21% and 60% part way, ticks on done days, compact numbers (1.5k, 4.2k)', dh.stepsF[0] === '21%' && dh.stepsT[0] === '1.5k' && dh.stepsF[6] === '60%' && dh.stepsT[6] === '4.2k' && dh.stepsCls[6].indexOf('is-part') === 0 && dh.stepsCls[1] === 'is-hit' && dh.stepsT[1] === '' && dh.stepsF[1] === '100%', JSON.stringify([dh.stepsT, dh.stepsF, dh.stepsCls]));
    t.check('Water cells: a glass count as the number, 3 of 8 is 38%, ticks on 8', dh.waterT[6] === '3' && dh.waterF[6] === '38%' && dh.waterT[1] === '' && dh.waterF[1] === '100%' && dh.waterT[2] === '6' && dh.waterF[2] === '75%', JSON.stringify([dh.waterT, dh.waterF]));
    t.check('every done cell is a tick (the count equals the engine\'s done days)', dh.hits === dh.hitTicks && dh.hits === dh.wantHits, JSON.stringify([dh.hits, dh.hitTicks, dh.wantHits]));
    t.check('the Score row is Home\'s own score each day; the days that counted are marked; the footer says Goal met and N days counted', dh.score.join() === dh.gs.join() && dh.okOn === dh.wantOk && dh.foot.replace(/\s/g, '') === 'Goalmet' + dh.wantOk + (dh.wantOk === 1 ? 'daycounted' : 'dayscounted'), JSON.stringify([dh.score, dh.gs, dh.okOn, dh.foot]));
    t.check('the card under it: days in a row, this month, XP from habits (the server\'s number) with +N today, How a day counts shut and saying the real gate', dh.run.replace(/\s/g, '') === dh.streak + (dh.streak === 1 ? 'dayinarow' : 'daysinarow') && dh.xp === '8,190' && /^\+\d+ today$/.test(dh.chip || '') && !dh.how && /^Reach 80 of 100 points\./.test(dh.howT) && /only one habit is left/.test(dh.howT), JSON.stringify([dh.run, dh.xp, dh.chip, dh.how, dh.howT]));
    t.check('the page order: Last 7 days, the matrix, the card, then what was there (doors, list)', /^prog-sec,hab-week,hab-card/.test(dh.order) && dh.side <= 0, dh.order);
    await p.evaluate(() => document.querySelector('#hab-figs-body details.hab-how').open = true);
    await shot(p, '#screen-habits', 'en-390-light-week');
    await p.evaluate(() => [...document.querySelectorAll('#hab-figs-body button.hw-row')].find(r => /Steps/.test(r.textContent)).click());
    t.check('a row opens that habit\'s sheet', await H.until(p, () => (document.querySelector('#hb-sheet') || {}).dataset && document.querySelector('#hb-sheet').dataset.h === 'steps', 3000));

    // the other sheets
    await p.evaluate(() => { closeHistorySheet(); openHabSheet('water'); });
    await H.until(p, () => document.querySelector('#hb-sheet[data-h="water"]'));
    const w1 = await p.evaluate(() => { const r = AAHabits.XP_RULES, w = r.weights.water, full = Math.round(w * r.completionBonus); document.querySelectorAll('#hb-sheet details.hbs-det')[1].open = true;
      return { sub: document.querySelector('#hb-sheet .hb-sub').textContent, unit: document.querySelector('#hb-sheet .hb-unit').textContent, ml: document.querySelector('#hb-sheet .hb-ml').textContent, goal: document.querySelector('#hb-sheet .hb-goal').textContent, hit: !!document.querySelector('#hb-sheet .hbs-hit'), cl: document.querySelectorAll('#hb-sheet .hbc-goal').length,
        line: document.querySelectorAll('#hb-sheet details.hbs-det')[1].querySelectorAll('.hbs-line')[1].textContent, want: `Part way earns part: each glass earns its share of the ${w} XP.`, first: document.querySelectorAll('#hb-sheet details.hbs-det')[1].querySelector('.hbs-line').textContent, wf: `Reaching your goal earns ${full} XP: ${w} XP for the habit plus a ${full - w} XP bonus for finishing it.` }; });
    t.check('Water sheet: 5 glasses to go against Goal 8, 750 ml today, no Hit button, a goal line, the XP words say each glass', w1.sub === '5 glasses to go' && w1.unit === 'glasses' && w1.ml === '750 ml today' && w1.goal === 'Goal 8' && !w1.hit && w1.cl === 1 && w1.line === w1.want && w1.first === w1.wf, JSON.stringify(w1));
    await shot(p, SHEET, 'en-390-light-water');
    await p.evaluate(() => { closeHistorySheet(); openHabSheet('sleep'); });
    await H.until(p, () => document.querySelector('#hb-sheet[data-h="sleep"]'));
    const sl = await p.evaluate(() => ({ hit: (document.querySelector('#hb-sheet .hbs-hit') || {}).textContent, sub: document.querySelector('#hb-sheet .hb-sub').textContent, now: document.querySelector('#hb-sheet .hb-now').textContent, xp: (() => { document.querySelectorAll('#hb-sheet details.hbs-det')[1].open = true; return document.querySelectorAll('#hb-sheet details.hbs-det')[1].querySelectorAll('.hbs-line')[1].textContent; })() }));
    t.check('Sleep sheet: Hit 7.5 h, 0.5 hours to go (7.0 slept), each 0.5 hours in the XP words', sl.hit === 'Hit 7.5 h' && sl.now === '7.0' && /^0\.5 hours? to go$/.test(sl.sub) && /each 0\.5 hours earns its share/.test(sl.xp), JSON.stringify(sl));
    await p.evaluate(() => { closeHistorySheet(); openHabSheet('supps'); });
    await H.until(p, () => document.querySelector('#hb-sheet[data-h="supps"]'));
    const su = await p.evaluate(() => ({ pill: document.querySelector('#hb-sheet .hb-pill').textContent.trim(), left: document.querySelector('#hb-sheet .hb-sub').textContent, h: Math.round(document.querySelector('#hb-sheet .hb-pill').getBoundingClientRect().height), goal: !!document.querySelector('#hb-sheet .hbc-goal'), stop: (document.querySelector('#hb-sheet .hbs-list') || {}).textContent, last: document.querySelector('#hb-sheet').lastElementChild.className,
      xp: (() => { document.querySelectorAll('#hb-sheet details.hbs-det')[1].open = true; return document.querySelectorAll('#hb-sheet details.hbs-det')[1].querySelector('.hbs-line').textContent; })(), w: AAHabits.XP_RULES.weights.supps, bonus: AAHabits.XP_RULES.completionBonus, ticks: document.querySelectorAll('#hb-sheet .hbc-v').length }));
    t.check('Supps sheet (a tick habit): Today and Mark done (44 px), no goal line, the XP line, Stop it last', su.pill === 'Mark done' && su.left === 'Today' && su.h >= 44 && !su.goal && su.stop === 'Stop it on Daily habits' && su.last === 'hbs-list' && su.xp === `Done earns ${Math.round(su.w * su.bonus)} XP (${su.w} XP plus a ${Math.round(su.w * su.bonus) - su.w} XP bonus).` && su.ticks === 7, JSON.stringify(su));
    await shot(p, SHEET, 'en-390-light-supps');
    await p.evaluate(() => document.querySelector('#hb-sheet .hb-pill').click());
    const su2 = await p.evaluate(() => ({ pill: document.querySelector('#hb-sheet .hb-pill').textContent.trim(), cls: document.querySelector('#hb-sheet .hb-pill').className, v: HAB_LOG[AAHabits.TKEY()].supps }));
    t.check('Mark done writes the tick; the pill says Done', su2.pill === 'Done' && /is-done/.test(su2.cls) && su2.v === 1, JSON.stringify(su2));
    await p.evaluate(() => { habSetVal('supps', 0); closeHistorySheet(); openHabSheet('strength'); });
    await H.until(p, () => document.querySelector('#hb-sheet[data-h="strength"]'));
    const se = await p.evaluate(() => ({ wait: document.querySelector('#hb-sheet .hb-wait').textContent, note: document.querySelector('#hb-sheet .hb-note').textContent, run: !!document.querySelector('#hb-sheet .hbs-run'), xp: (() => { document.querySelectorAll('#hb-sheet details.hbs-det')[document.querySelectorAll('#hb-sheet details.hbs-det').length - 1].open = true; return document.querySelector('#hb-sheet details.hbs-det:last-of-type .hbs-line').textContent; })(), stop: !!document.querySelector('#hb-sheet .hbs-list'), btn: document.querySelectorAll('#hb-sheet .hb-pill, #hb-sheet .hb-step').length }));
    t.check('the session\'s sheet: Waiting for your session, ticks itself, no run, nothing to press, its XP line says the session pays', se.wait === 'Waiting for your session' && se.note === 'This updates when you finish training.' && !se.run && !se.stop && se.btn === 0 && se.xp === 'Your session earns its own XP, so this tick adds none.', JSON.stringify(se));
    t.check('no page errors (sheets, Daily habits)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. Without the career: no XP row, "How it works" in place of the XP words ──
  {
    const { ctx, p } = await open(browser, { w: 390 });
    await p.evaluate(() => openHabSheet('steps'));
    await H.until(p, () => document.querySelector('#hb-sheet .hbs-det'));
    const n = await p.evaluate(() => ({ row: !!document.querySelector('.hm-xprow'), titles: [...document.querySelectorAll('#hb-sheet .hbs-det summary')].map(s => s.textContent), body: document.querySelectorAll('#hb-sheet .hbs-det')[1].textContent }));
    t.check('no career: no XP row, no XP words; the fold is How it works and says how to log', !n.row && n.titles[1] === 'How it works' && !/XP/.test(n.body) && /Tap \+/.test(n.body), JSON.stringify(n));
    await ctx.close();
  }

  // ── 4. Home at 320 and a long number ──
  {
    const { ctx, p } = await open(browser, { w: 320, career: true });
    await p.evaluate(() => { habSetVal('steps', 10800); });
    const m = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, clip: [...document.querySelectorAll('.hm-tv, .hm-ts, .hm-tn, .yd-hl, .yd-sub')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
      v: document.querySelector('.hm-tile[data-h="steps"] .hm-tv').textContent, cls: document.querySelector('.hm-tile[data-h="steps"] .hm-tv').className, ring: Math.round(document.querySelector('.yd-ring').getBoundingClientRect().width) }));
    t.check('320 px: the Steps number (10,800) shrinks and is not clipped, nothing sideways, the ring is 92 px', m.side <= 0 && m.clip.length === 0 && m.v === '10,800' && /is-long/.test(m.cls) && m.ring === 92, JSON.stringify(m));
    await p.evaluate(() => { habSetVal('steps', 4200); });
    await ctx.close();
  }

  // ── 5. Farsi: nothing left in English, no Latin digit ──
  {
    const sweep = p => p.evaluate(() => {
      const bad = [], dig = [];
      const roots = ['#home-today-wrap', '#hb-sheet', '#hab-figs-body'].map(s => document.querySelector(s)).filter(Boolean);
      for (const r of roots) {
        const tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
        for (let n; (n = tw.nextNode());) {
          const s = n.textContent.replace(/\s+/g, ' ').trim();
          if (!s) continue;
          const cs = getComputedStyle(n.parentElement); if (cs.display === 'none') continue;
          if (/[A-Za-z]{2,}/.test(s.replace(/XP/g, '')) && !/^\d+(\.\d)?k$/.test(s)) bad.push(s);   // XP is kept Latin, as everywhere in the app
          if (/[0-9]/.test(s) && !/^[\d.]+k$/.test(s)) dig.push(s);
        }
        r.querySelectorAll('[aria-label]').forEach(e => { const a = e.getAttribute('aria-label').replace(/\u2068[^\u2069]*\u2069/g, ''); if (/[A-Za-z]{2,}/.test(a)) bad.push('aria: ' + a); });   // a habit's name kept English inside an isolate is the older patterns' way
      }
      return { bad: [...new Set(bad)], dig: [...new Set(dig)] };
    });
    const { ctx, p } = await open(browser, { w: 390, fa: true, career: true });
    const out = { bad: [], dig: [] };
    const add = r => { r.bad.forEach(x => out.bad.push(x)); r.dig.forEach(x => out.dig.push(x)); };
    add(await sweep(p));
    const rtl = await p.evaluate(() => ({ dir: document.documentElement.dir, ringFlip: getComputedStyle(document.querySelector('.yd-rg')).transform }));
    for (const id of ['steps', 'water', 'supps', 'strength']) {
      await p.evaluate(i => { closeHistorySheet(); openHabSheet(i); document.querySelectorAll('#hb-sheet details.hbs-det').forEach(d => { d.open = true; }); }, id);
      await p.waitForTimeout(250);
      add(await sweep(p));
    }
    await p.evaluate(() => { closeHistorySheet(); goTo('habits'); });
    await p.waitForTimeout(500);
    await p.evaluate(() => { const d = document.querySelector('#hab-figs-body .hab-how'); if (d) d.open = true; });
    add(await sweep(p));
    // a day to look at, and one to fill in
    await p.evaluate(() => { goTo('home'); document.querySelectorAll('.today-card .yd-week .ws-d')[1].click(); }); await p.waitForTimeout(300); add(await sweep(p));
    await p.evaluate(() => document.querySelectorAll('.today-card .yd-week .ws-d')[4].click()); await p.waitForTimeout(300); add(await sweep(p));
    await p.evaluate(() => document.querySelector('.yd-slip .yd-link').click());
    const miss = await p.evaluate(() => [...(window.AAI18N && AAI18N.missing || [])].filter(s => /\b(day score|points to go|habit|goal|steps|glass|XP|counts?|streak|Mark done|Waiting|Best)\b/i.test(s)).filter(x => !/Off the Glass|Lift it off/.test(x)).slice(0, 40));   // the two are an exercise's name and cue, drawn behind the sheet
    t.check('Farsi: the RTL page; Home, four sheets and Daily habits leave no English word', rtl.dir === 'rtl' && out.bad.length === 0, JSON.stringify([rtl, out.bad]));
    t.check('Farsi: every number is in Persian digits (only 9.3k-style numbers stay Latin)', out.dig.length === 0, JSON.stringify(out.dig));
    t.check('Farsi: the engine met no habit word it had no Farsi for', miss.length === 0, JSON.stringify(miss));
    t.check('no page errors (Farsi)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 6. Screenshots: Home, Steps, Water, Supps, Daily habits at 320 and 390, light and dark, English and Farsi ──
  if (OUT) {
    const combos = [];
    [320, 390].forEach(w => [false, true].forEach(d => combos.push({ w, dark: d })));
    combos.push({ w: 320, fa: true }, { w: 390, fa: true, dark: true });
    for (const o of combos) {
      const { ctx, p } = await open(browser, Object.assign({ career: true }, o));
      const n = (o.fa ? 'fa' : 'en') + '-' + o.w + '-' + (o.dark ? 'dark' : 'light');
      await p.evaluate(() => goTo('home')); await p.waitForTimeout(300);
      await shot(p, '#home-today-wrap', n + '-home');
      for (const id of ['steps', 'water', 'supps']) {
        await p.evaluate(i => { closeHistorySheet(); openHabSheet(i); }, id); await p.waitForTimeout(350);
        await shot(p, SHEET, n + '-' + id);
      }
      await p.evaluate(() => { closeHistorySheet(); goTo('habits'); }); await p.waitForTimeout(600);
      await p.evaluate(() => { const d = document.querySelector('#hab-figs-body .hab-how'); if (d) d.open = true; });
      await shot(p, '#hab-figs-body', n + '-week');
      await ctx.close();
    }
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
