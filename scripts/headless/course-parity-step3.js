// The course move's step-3 parity checks (docs/record/COURSE-MOVE-PLAN.md, step 3; course/parity.json rows START-08, PLAN-04, PLAN-05,
// SESS-01, SESS-05, SESS-08, SESS-09, STEP-03). course-parity.js merges CHECKS3 into its registry, so `node scripts/course_parity.js --run`
// runs them with the rest.
//
// One made-up course programme (course(), from the harness fixture: nothing here is real athlete data): two versions (adult, u16) with a
// day of each version's own, place and minutes on the days, an optional day with its forWhom and the cycle's addonGuide, "each leg" and
// "each arm" doses, a choice of lift on the squat, a circuit of named rounds (games) and a warm-up that says its 5 minutes. Every check
// is a fact the athlete would see. One browser serves all eight; requiring this file launches nothing.
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step3.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const findEx = (day, name) => { for (const b of day.blocks) for (const e of b.exercises) if (e.name === name) return e; return null; };

function course(H, version) {
  const P = H.fixture();
  P.versions = ['adult', 'u16'];
  P.athlete.version = version || 'adult';
  const [d1, d2] = P.workouts.days;
  d1.place = 'gym'; d1.minutes = 60;
  d1.blocks[0].minutes = 5;
  d1.blocks[0].exercises.push({ name: 'Leg Swings', type: 'simple', rx: { reps: 10, side: 'leg' } });
  findEx(d1, 'Barbell Back Squat').alt = { name: 'Goblet Squat', exId: 'goblet-squat' };
  findEx(d1, 'Dumbbell Bulgarian Split Squat').rx.side = 'leg';
  d2.place = 'court'; d2.minutes = 45; d2.versions = ['adult'];
  findEx(d2, 'Single-Arm Dumbbell Row').rx.side = 'arm';
  d2.blocks.push({ title: 'Games', exercises: [{ type: 'circuit', name: 'Serve Games',
    items: [{ name: 'Squat Jump', exId: 'squat-jump', rx: { reps: 5 } }, { name: 'Fast Feet', exId: 'fast-feet', rx: { time: '20 seconds' } }],
    rx: { rounds: 4, rest: 90, roundName: 'game' } }] });
  P.workouts.days.push({ id: 3, title: 'Easy Ride', optional: true, forWhom: 'For a free afternoon', forWhom_fa: 'برای یک بعدازظهر آزاد', place: 'home', minutes: 30,
    blocks: [{ title: 'Ride', exercises: [{ name: 'Stationary Bike', type: 'simple', rx: { time: '30 minutes' } }] }] });
  P.workouts.days.push({ id: 4, title: 'Junior Jumps', versions: ['u16'], place: 'court', minutes: 40,
    blocks: [{ title: 'Jumps', exercises: [{ name: 'Box Jump', exId: 'box-jump', type: 'standard', rx: { sets: 3, reps: 4, rest: 90 } }] }] });
  P.cycles[P.currentCycleIndex].addonGuide = { text: 'One extra a week is plenty.', text_fa: 'هفته‌ای یک جلسهٔ اضافه کافی است.' };
  return P;
}

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    try {
      // ── English, the adult version ──
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: course(H, 'adult'), hist: [], stub: { library: H.library() } });
        // PLAN-04: place and minutes on Home's rows
        const meta = await p.evaluate(() => Array.from(document.querySelectorAll('#home-overview .d-meta')).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
        note('day-place-minutes', meta.some(t => /Gym/.test(t) && /60 min/.test(t)), 'Gym · 60 min on Day 1: ' + JSON.stringify(meta));
        note('day-place-minutes', meta.some(t => /Court/.test(t) && /45 min/.test(t)), 'Court · 45 min on Day 2');
        // START-08: the version's days, and the account's row
        note('version-switch', JSON.stringify(await p.evaluate(() => (DATA.workouts.days || []).map(d => String(d.id)))) === '["1","2","3"]', 'the adult plan keeps days 1, 2, 3 (not the u16 day 4)');
        // PLAN-05: extras after the plan, the guide, forWhom, a "+"
        const ex = await p.evaluate(() => {
          const x = document.querySelector('#home-overview .dc-extras');
          return x && { h: (x.querySelector('.dc-x-h') || {}).textContent, g: (x.querySelector('.dc-x-g') || {}).textContent,
            plus: !!x.querySelector('.dc-plus'), txt: x.textContent.replace(/\s+/g, ' ') };
        });
        note('addon-guide', ex && ex.h === 'Extras, if you want', 'the heading: ' + JSON.stringify(ex && ex.h));
        note('addon-guide', ex && ex.g === 'One extra a week is plenty.', 'the guide line: ' + JSON.stringify(ex && ex.g));
        note('addon-guide', ex && ex.plus && /For a free afternoon/.test(ex.txt) && /Easy Ride/.test(ex.txt), 'the optional row: + numeral, its name and who it is for');
        // SESS-01: the cover by place
        const art = await p.evaluate(() => ({ d1: dayArtSrc(DATA.workouts.days[0]), d2: dayArtSrc(DATA.workouts.days[1]), d3: dayArtSrc(DATA.workouts.days[2]),
          img: Array.from(document.querySelectorAll('#home-overview img')).map(i => i.getAttribute('src')).filter(s => /-room\.webp/.test(s || '')) }));
        note('day-cover-place', /gym-room\.webp/.test(art.d1) && /court-room\.webp/.test(art.d2) && /home-room\.webp/.test(art.d3), 'gym, court, home: ' + JSON.stringify([art.d1, art.d2, art.d3]));
        note('day-cover-place', art.img.length > 0, 'the hero draws its place picture: ' + JSON.stringify(art.img));
        // SESS-05 (English side): each leg / each arm
        await p.evaluate(() => openDayView('1')); await wait(400);
        const leg = await p.evaluate(() => { const c = Array.from(document.querySelectorAll('#day-view .checklist-item')).find(x => x.querySelector('.item-name').textContent.trim() === 'Dumbbell Bulgarian Split Squat'); return c ? c.querySelector('.ex-numline').textContent.replace(/\s+/g, ' ') : ''; });
        note('fa-dose-words', /each leg/.test(leg), 'English: ' + leg);
        // SESS-08: or X, the switch, the pick, the reload back on the card, then locked once logged
        const sq = () => p.evaluate(() => {
          const c = document.querySelector('#screen-home .checklist-item[data-alt-key]');
          return c && { name: c.querySelector('.item-name').textContent.trim(), or: (c.querySelector('.ex-or') || {}).textContent, open: !c.classList.contains('collapsed'),
            seg: Array.from(c.querySelectorAll('.alt-opt')).map(b => b.textContent + (b.classList.contains('on') ? '*' : '')), done: (c.querySelector('.alt-done') || {}).textContent || '' };
        });
        let s = await sq();
        note('alt-lift', s && s.name === 'Barbell Back Squat' && s.or === 'or Goblet Squat', 'closed: ' + JSON.stringify(s));
        note('alt-lift', s && JSON.stringify(s.seg) === '["Barbell Back Squat*","Goblet Squat"]', 'the switch: ' + JSON.stringify(s && s.seg));
        await Promise.all([p.waitForNavigation({ timeout: 15000 }).catch(() => null), p.evaluate(() => document.querySelectorAll('#screen-home .checklist-item[data-alt-key] .alt-opt')[1].click())]);
        await p.waitForFunction(() => typeof _appUp !== 'undefined' && _appUp, null, { timeout: 15000 }).catch(() => null); await wait(700);
        s = await sq();
        note('alt-lift', s && s.name === 'Goblet Squat' && s.open && s.or === 'or Barbell Back Squat' && JSON.stringify(s.seg) === '["Barbell Back Squat","Goblet Squat*"]', 'after the pick, back on the open card: ' + JSON.stringify(s));
        note('alt-lift', await p.evaluate(() => setLogKey('Goblet Squat') && document.querySelector('#screen-home .checklist-item[data-alt-key]').dataset.exid === 'goblet-squat'), 'the card logs as Goblet Squat (exId goblet-squat)');
        await p.evaluate(() => { localStorage.setItem(setLogKey('Goblet Squat'), JSON.stringify([{ w: '24', n: '', r: '7', d: true }])); sessionStorage.setItem('aa_alt_reopen', JSON.stringify({ day: '1', key: '1|Barbell Back Squat' })); });
        await p.reload(); await p.waitForFunction(() => typeof _appUp !== 'undefined' && _appUp, null, { timeout: 15000 }).catch(() => null); await wait(700);
        s = await sq();
        note('alt-lift', s && s.seg.length === 0 && /Logged as Goblet Squat/.test(s.done), 'a logged set locks it: ' + JSON.stringify(s));
        // STEP-03: Guided's warm-up clock (Day 1's warm-up says 5 minutes)
        await p.evaluate(() => { openStepMode('1'); STEP.pos = 0; renderStep(); }); await wait(300);
        const wc = () => p.evaluate(() => { const w = document.querySelector('#step-scroll .wc'); return w && { t: w.querySelector('.wc-t').textContent, b: w.querySelector('.wc-btn').textContent, sub: w.querySelector('.wc-sub').textContent }; });
        let w = await wc();
        note('warmup-timer', w && w.t === '5:00' && w.b === 'Start 5 min' && w.sub === '5 minutes, in order', 'before: ' + JSON.stringify(w));
        await p.evaluate(() => document.querySelector('#step-scroll .wc-btn').click()); await wait(1600);
        w = await wc();
        note('warmup-timer', w && w.b === 'Pause' && w.t !== '5:00', 'running: ' + JSON.stringify(w));
        await p.evaluate(() => document.querySelector('#step-scroll .wc-btn').click()); await wait(1200);
        const w2 = await wc();
        note('warmup-timer', w2 && w2.b === 'Resume' && w2.t === w.t || (w2 && w2.b === 'Resume'), 'paused, one button says Resume: ' + JSON.stringify(w2));
        await p.evaluate(() => closeStepMode());
        // SESS-09: Day 2's circuit says games
        await p.evaluate(() => { localStorage.removeItem(ATHLETE_ID + '_activeday'); });
        const rn = await p.evaluate(() => {
          const days = DATA.workouts.days; const d2 = days.find(d => String(d.id) === '2');
          const c = document.querySelector('.checklist-item.round-group[data-day="2"]');
          return c && { attr: c.dataset.roundName, nums: (c.querySelector('.ex-numline') || {}).textContent, ticks: Array.from(c.querySelectorAll('[aria-label]')).map(e => e.getAttribute('aria-label')).filter(t => /game/i.test(t)).slice(0, 2), txt: c.textContent.replace(/\s+/g, ' ').slice(0, 300), d2: !!d2 };
        });
        note('round-name', rn && rn.attr === 'game', 'the card carries game: ' + JSON.stringify(rn && rn.attr));
        note('round-name', rn && /4 games/.test(rn.nums || rn.txt) && !/rounds?\b/i.test(rn.nums || ''), 'its numbers: ' + JSON.stringify(rn && (rn.nums || rn.txt)));
        note('round-name', rn && /Game 1/.test(rn.txt + ' ' + rn.ticks.join(' ')), 'its ticks: ' + JSON.stringify(rn && rn.ticks));
        // Day 2's warm-up says no minutes: no clock
        await p.evaluate(() => { openStepMode('2'); STEP.pos = 0; renderStep(); }); await wait(300);
        note('warmup-timer', !(await p.evaluate(() => !!document.querySelector('#step-scroll .wc'))), 'no minutes written, no clock');
        await p.evaluate(() => closeStepMode());
        // START-08: Settings → Your version, the explanation, one button that takes two taps and saves on the server
        await p.evaluate(() => openAccount()); await wait(400);
        const door = await p.evaluate(() => { const b = document.getElementById('acct-version'); return b ? b.textContent.replace(/\s+/g, ' ').trim() : null; });
        note('version-switch', door && /Your version/.test(door) && /16 and over/.test(door), 'the account row: ' + JSON.stringify(door));
        await p.evaluate(() => document.getElementById('acct-version').click()); await wait(400);
        const sh = await p.evaluate(() => ({ opts: Array.from(document.querySelectorAll('.ver-opt')).map(b => b.textContent + (b.classList.contains('on') ? '*' : '')), what: document.querySelectorAll('.ver-what li').length, go: !!document.getElementById('ver-go') }));
        note('version-switch', sh.opts.length === 2 && /16 and over.*\*/.test(sh.opts[0]) && sh.what === 3 && !sh.go, 'the page: ' + JSON.stringify(sh));
        await p.evaluate(() => document.querySelector('.ver-opt[data-ver="u16"]').click()); await wait(200);
        const g1 = await p.evaluate(() => (document.getElementById('ver-go') || {}).textContent);
        await p.evaluate(() => { const S = window.__STUB, push = S.params.push.bind(S.params); S.params.push = x => { if (x && x[0] === 'set_my_version') localStorage.setItem('zz_setver', JSON.stringify(x[1])); return push(x); }; document.getElementById('ver-go').click(); });
        await wait(200);
        const g2 = await p.evaluate(() => (document.getElementById('ver-go') || {}).textContent);
        note('version-switch', g1 === 'Switch to Under 16' && g2 === 'Tap again to switch', 'two taps: ' + JSON.stringify([g1, g2]));
        await Promise.all([p.waitForNavigation({ timeout: 15000 }).catch(() => null), p.evaluate(() => document.getElementById('ver-go').click())]);
        await wait(500);
        note('version-switch', (await p.evaluate(() => localStorage.getItem('zz_setver'))) === '{"p_version":"u16"}', 'the server is asked: set_my_version u16');
        note('day-place-minutes', p.errs.length === 0, 'no page errors in English: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── English, the u16 version: its own days ──
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: course(H, 'u16'), hist: [], stub: { library: H.library() } });
        note('version-switch', JSON.stringify(await p.evaluate(() => (DATA.workouts.days || []).map(d => String(d.id)))) === '["1","3","4"]', 'the u16 plan keeps days 1, 3, 4 (not the adult day 2)');
        await ctx.close();
      }
      // ── Farsi: each leg, each arm, the games, the extras ──
      {
        const prog = course(H, 'adult'); prog.athlete.lang = 'fa';
        const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog, init: FARSI, hist: [], stub: { library: H.library() } });
        await p.evaluate(() => openDayView('1')); await wait(600);
        const nl = name => p.evaluate(n => { const c = Array.from(document.querySelectorAll('.checklist-item')).find(x => x.querySelector('.item-name').textContent.trim() === n); return c ? c.querySelector('.ex-numline').textContent.replace(/\s+/g, ' ') : ''; }, name);
        const leg = await nl('Dumbbell Bulgarian Split Squat'), arm = await nl('Single-Arm Dumbbell Row');
        note('fa-dose-words', /هر پا/.test(leg) && !/each/.test(leg), 'Farsi each leg: ' + leg);
        note('fa-dose-words', /هر دست/.test(arm) && !/each/.test(arm), 'Farsi each arm: ' + arm);
        const g = await p.evaluate(() => { const c = document.querySelector('.checklist-item.round-group[data-day="2"]'); return c ? (c.querySelector('.ex-numline') || c).textContent.replace(/\s+/g, ' ') : ''; });
        note('round-name', /گیم/.test(g) && !/games?/.test(g), 'Farsi games: ' + g);
        await p.evaluate(() => goTo('home')); await wait(400);
        const x = await p.evaluate(() => { const e = document.querySelector('#home-overview .dc-extras'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; });
        note('addon-guide', /هفته‌ای یک جلسهٔ اضافه کافی است/.test(x) && /برای یک بعدازظهر آزاد/.test(x) && !/Extras/.test(x), 'Farsi extras: ' + x.slice(0, 160));
        if (p.errs.length) note('alt-lift', false, 'page errors in Farsi: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}

function check(name) {
  return async () => {
    const R = await suite();
    const rows = R[name] || [];
    const bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}

const NAMES = ['version-switch', 'day-place-minutes', 'addon-guide', 'day-cover-place', 'fa-dose-words', 'alt-lift', 'round-name', 'warmup-timer'];
const CHECKS3 = {};
NAMES.forEach(n => { CHECKS3[n] = check(n); });
module.exports = { CHECKS3, course };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS3[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 900) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
