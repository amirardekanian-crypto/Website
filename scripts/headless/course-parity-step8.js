// The course move's step-8a parity checks (docs/record/COURSE-MOVE-PLAN.md, step 8; course/parity.json rows DEMO-01 to DEMO-03).
// course-parity.js merges CHECKS8 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// The public course demo, program.html?course=demo. The server's course_demo() is stubbed with a HAND-MADE locked payload (nothing here is real course words): the free
// parts whole, every other week, lesson and test a stub marked locked, exactly the shape supabase/stage135_course_demo.sql sends (its own proof is
// scripts/headless/course-demo-sql.mjs, the check `demo-locks`, run on a throwaway PostgreSQL). The stub is a patch of the harness's fake supabase client made in an
// init script (stub.js is shared, so it is not touched). One browser serves the three checks; requiring this file launches nothing.
//
//   demo-buy      the bar and its Buy, the open counts, a lock on every shut thing and ONE sheet for every tap or link into one (the typed WhatsApp link, the course page,
//                 Sign in), nothing written to the server, the retry screen on a failed call and on {ready: false}, the version in the call
//   demo-events   Plausible: Demo opened, Demo failed, Demo locked {kind, item}, Demo buy {from}, in this mode only
//   demo-dormant  a normal athlete and ?client=demo look as before (no lock, the old banner), even when the programme carries a stub
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step8.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const { prog } = require('./course-parity-step4.js');
const WA = 'https://wa.me/447435363461?text=' + encodeURIComponent('Hi Amir, I saw the course demo and I want to buy “Tennis Performance System · Level 2”.');
const J = x => JSON.stringify(x);

function payload(H, o) {
  o = o || {};
  const P = prog(H, 'adult');
  if (!o.keepAthlete) P.athlete = { id: 'course-demo', firstName: 'Demo', lastName: '', version: o.version || 'adult' };
  const days = P.workouts.days;
  days.forEach(d => { d.weeks = [1, 2]; });
  days[0].blocks[0].exercises.filter(e => e.rx).slice(0, 1).forEach(e => { e.rx.weeks = { '1': { reps: 5 } }; });
  days.push({ id: 5, title: 'Day five', place: 'gym', minutes: 50, weeks: [2, 3, 4], locked: true });
  if (o.inWeek) days.push({ id: 6, title: 'Locked court day', place: 'court', minutes: 40, locked: true });
  P.cycles = [
    { num: 0, name: 'Baseline', weeks: 'Week 0', baseline: true },
    { num: 1, name: 'Block One', tagline: 'Goal one', weeks: 'Weeks 1–4', focuses: ['Goal A'] },
    { num: 2, name: 'Block Two', tagline: 'Goal two', weeks: 'Weeks 5–8', days: [{ id: 7, title: 'Two day', weeks: [1, 2, 3, 4], locked: true, place: 'gym', minutes: 45 }] },
  ];
  P.currentCycleIndex = 1;
  P.tests = { day: { title: 'Test day', intro: 'Five short tests.', ready: ['Rested'], order: ['Jump first'] }, why: 'We test to see change.', list: [
    { id: 'broad-jump', name: 'Broad jump', unit: 'cm', rule: 'best', better: 'up', tries: 3, real: { n: 6 }, guide: { why: 'Leg power.', steps: ['Jump far.'], tries: '3' } },
    { id: 'agility', name: 'Agility shuttle', unit: 's', locked: true },
    { id: 'yoyo', name: 'Yo-Yo test', unit: 'm', locked: true } ] };
  P.learn = { groups: [{ title: 'The basics', lessons: [
    { id: 'free-one', title: 'Free one', readMins: 2, blocks: [{ type: 'p', text: 'Open words one.' }] },
    { id: 'free-two', title: 'Free two', readMins: 2, blocks: [{ type: 'p', text: 'Open words two.' }] },
    { id: 'locked-a', title: 'Locked A', summary: 'What is in A.', locked: true },
    { id: 'locked-b', title: 'Locked B', locked: true } ] }] };
  P.demo = { weeks: [1], tests: ['broad-jump'], lessons: ['free-one', 'free-two'], missing: [], open: { weeks: 1, lessons: 2, tests: 1 }, total: { weeks: 8, lessons: 4, tests: 3 },
    cycleWeeks: [1, 4, 4], openCycle: 1, openWeek: 1 };
  P.ready = true;
  if (o.keepAthlete) [P.workouts.days, P.cycles[2].days].forEach(l => l.forEach(d => { if (d.locked) d.blocks = []; }));   // a normal athlete's app has no demo prep: the stub carries the empty list the app expects
  return P;
}

// Runs before the app: the course_demo call answered by cfg (payload | fail | notready), the call's params kept, Plausible captured, the saved sign-in removed.
const initFor = cfg => "(function(){ try { if (!" + !!(cfg && cfg.keep) + ") localStorage.removeItem('sb-bvipfipbdcyqnbczjmaq-auth-token'); } catch (e) {}" +
  " window.__pl = []; window.plausible = function (n, o) { window.__pl.push([n, o && o.props ? o.props : null]); };" +
  " window.__cd = []; var C = " + JSON.stringify(cfg || {}) + ";" +
  " var c = window.supabase && window.supabase.createClient && window.supabase.createClient(); if (!c || !C.on) return; var o = c.rpc;" +
  " c.rpc = function (n, p) { if (n !== 'course_demo') return o.apply(c, arguments); window.__cd.push(p || null);" +
  " return Promise.resolve(C.mode === 'fail' ? { data: null, error: { message: 'x' } } : C.mode === 'notready' ? { data: { ready: false }, error: null } : { data: C.payload, error: null }); }; })();";

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const open = (cfg, extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], stub: { library: H.library() }, query: '?course=demo',
      init: initFor(Object.assign({ on: true }, cfg)) }, extra));
    const sheet = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!(o && o.classList.contains('visible')); });
    const sheetTxt = p => p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
    const isLocked = p => p.evaluate(() => { const m = document.querySelector('#hist-overlay.visible .readiness-modal'); return !!(m && /This opens in the full course/.test(m.textContent)); });
    const dayOpen = p => p.evaluate(() => { const d = document.getElementById('day-view'); return !!(d && !d.hidden); });
    const closeSheet = p => p.evaluate(() => closeHistorySheet());
    const pane = async p => { await p.evaluate(() => { goTo('workouts'); return setLibPane('playbook'); }); await wait(500); };
    const links = p => p.evaluate(() => Array.from(document.querySelectorAll('#hist-overlay.visible .readiness-modal a')).map(a => ({ t: a.textContent.trim(), h: a.getAttribute('href'), b: a.dataset.buy || null, tg: a.target })));
    try {
      // ── the open demo ──
      {
        const { ctx, p } = await open({ payload: payload(H, { inWeek: true }) });
        const st = await p.evaluate(() => ({ demo: window.IS_COURSE_DEMO, id: ATHLETE_ID, hasBar: document.body.classList.contains('is-demo'), vis: !document.getElementById('demo-banner').hidden,
          bar: document.querySelector('#demo-banner .demo-banner-text').textContent.replace(/\s+/g, ' ').trim(), cta: (() => { const a = document.querySelector('#demo-banner .demo-banner-cta'); return { t: a.textContent.trim(), h: a.getAttribute('href'), tg: a.target, b: a.dataset.buy }; })(),
          lang: !!document.getElementById('demo-lang'), exit: !!document.querySelector('#demo-banner .demo-banner-exit'), signin: document.getElementById('signin-screen').classList.contains('visible'),
          calls: (window.__STUB.calls || []).slice(), cd: window.__cd, course: courseEdition(), title: document.title }));
        note('demo-buy', st.demo && st.id === 'course-demo' && st.hasBar && st.vis && !st.signin, 'it opens with no sign-in, as the local athlete course-demo: ' + J([st.demo, st.id, st.vis, st.signin]));
        note('demo-buy', st.bar === 'Course demo · Week 1 open' && st.cta.t === 'Buy' && st.cta.h === WA && st.cta.tg === '_blank' && st.cta.b === 'bar', 'the bar reads "Course demo · Week 1 open" with a Buy link to the typed WhatsApp message: ' + J([st.bar, st.cta]));
        note('demo-buy', st.lang && st.exit && st.course, 'the language pill and Exit stay on the bar and the course edition is on');
        note('demo-buy', st.calls.indexOf('rpc:get_program') < 0 && st.cd.length === 1 && st.cd[0].p_version === 'adult', 'the data is one course_demo call (adult) and no get_program: ' + J([st.calls.filter(c => /rpc/.test(c)), st.cd]));
        const writes = st.calls.filter(c => /^rpc:(save|set_|log_|put|post|write|upsert|mark_|push|sync|delete|crew_post|add_)/.test(c) || /^from:/.test(c) && /session|progress|state/.test(c));
        note('demo-buy', writes.length === 0, 'nothing is written to the server while it loads: ' + J(writes));
        // locks in place: Home's locked day card
        await p.evaluate(() => goTo('home')); await wait(300);
        const row = await p.evaluate(() => { const r = document.querySelector('#home-overview .dc-row[data-dl="6"]'); return r && { lock: !!r.querySelector('.cd-lock'), txt: r.textContent.replace(/\s+/g, ' ').trim(), label: r.getAttribute('aria-label'), others: Array.from(document.querySelectorAll('#home-overview .dc-row .cd-lock')).length }; });
        note('demo-buy', row && row.lock && /Locked court day/.test(row.txt) && /locked/.test(row.label) && !/0 exercises/.test(row.txt) && row.others === 1, 'a locked day is a card with a lock and no "0 exercises": ' + J(row));
        await p.evaluate(() => document.querySelector('#home-overview .dc-row[data-dl="6"]').click()); await wait(400);
        note('demo-buy', (await isLocked(p)) && !(await dayOpen(p)), 'a tap on it opens the locked sheet, never the day');
        const txt = await sheetTxt(p), lk = await links(p);
        note('demo-buy', /This opens in the full course/.test(txt) && /8 weeks of sessions/.test(txt) && /4 lessons to read/.test(txt) && /3 tests, with a results page/.test(txt) && /Locked court day/.test(txt), 'the sheet says what you get, counted from the payload: ' + txt.slice(0, 260));
        const buy = lk.find(l => l.t === 'Buy on WhatsApp'), pg = lk.find(l => l.t === 'The course page'), si = lk.find(l => l.t === 'Sign in');
        note('demo-buy', buy && buy.h === WA && buy.tg === '_blank' && buy.b === 'sheet' && pg && pg.h === '/tennis/' && si && /^program\.html$/.test(si.h) && /Already bought\?/.test(txt), 'Buy on WhatsApp (message typed), The course page and Already bought? Sign in: ' + J(lk));
        await closeSheet(p);
        // week tiles
        await p.evaluate(() => goTo('plan')); await wait(400);
        const tiles = await p.evaluate(() => ({ all: document.querySelectorAll('.wk-tile').length, lock: document.querySelectorAll('.wk-tile.is-lock').length, open: Array.from(document.querySelectorAll('.wk-tile:not(.is-lock)')).map(b => b.dataset.wk + ':' + b.closest('.road-row').dataset.cycle),
          lockedHasIcon: Array.from(document.querySelectorAll('.wk-tile.is-lock')).every(b => b.querySelector('.cd-lock')), count: (document.querySelector('#road-wrap .cd-count') || {}).textContent, done: document.querySelectorAll('.wk-tile.is-done').length }));
        note('demo-buy', tiles.all === 9 && tiles.lock === 8 && J(tiles.open) === '["1:2"]' && tiles.lockedHasIcon && tiles.done === 0, 'the road has 9 week tiles: 8 locked (a lock in place, none "done") and only week 1 of block one open: ' + J(tiles));
        note('demo-buy', tiles.count === '1 of 8 weeks open', 'the road says how much is open: ' + J(tiles.count));
        await p.evaluate(() => document.querySelector('.road-row[data-cycle="3"] .wk-tile[data-wk="2"]').click()); await wait(400);
        const wtxt = await sheetTxt(p);
        note('demo-buy', (await isLocked(p)) && /Block Two/.test(wtxt) && /In week 2:/.test(wtxt) && /Two day/.test(wtxt), 'a locked week opens the sheet with its day cards, not the week: ' + wtxt.slice(0, 200));
        await closeSheet(p);
        await p.evaluate(() => document.querySelector('.road-row[data-cycle="2"] .wk-tile[data-wk="3"]').click()); await wait(400);
        note('demo-buy', (await isLocked(p)), 'a locked week of the open block opens the sheet too');
        await closeSheet(p);
        await p.evaluate(() => document.querySelector('.road-row[data-cycle="2"] .wk-tile[data-wk="1"]').click()); await wait(400);
        note('demo-buy', !(await isLocked(p)) && await sheet(p) && /Week 1/.test(await sheetTxt(p)), 'the free week opens as a week');
        await closeSheet(p);
        // lessons
        await pane(p);
        const ls = await p.evaluate(() => ({ cnt: (document.querySelector('#pb-course .lib-sec-n') || {}).textContent, lock: Array.from(document.querySelectorAll('#pb-course .lz-row.is-lock')).map(r => r.dataset.key), icons: document.querySelectorAll('#pb-course .lz-row.is-lock .cd-lock').length,
          nexts: Array.from(document.querySelectorAll('#pb-course .lz-row.is-next')).map(r => r.dataset.key), sum: Array.from(document.querySelectorAll('#pb-course .lz-row.is-lock .sr-for')).map(e => e.textContent), bar: document.querySelector('#pb-course .lz-bar').getAttribute('aria-valuemax') }));
        note('demo-buy', ls.cnt === '2 of 4 lessons open' && J(ls.lock) === '["course/locked-a","course/locked-b"]' && ls.icons === 2 && J(ls.nexts) === '["course/free-one"]' && ls.bar === '2', 'the track says 2 of 4 lessons open, locks the two stubs, and Next is the first OPEN one: ' + J(ls));
        note('demo-buy', J(ls.sum) === '["What is in A."]', 'a locked lesson shows its one line: ' + J(ls.sum));
        await p.evaluate(() => document.querySelector('#pb-course .lz-row[data-key="course/locked-a"]').click()); await wait(400);
        const lt = await sheetTxt(p);
        note('demo-buy', (await isLocked(p)) && /Locked A/.test(lt) && /What is in A\./.test(lt) && !/Open words/.test(lt), 'a locked lesson opens the sheet, with its title and its line: ' + lt.slice(0, 160));
        await closeSheet(p);
        await p.evaluate(() => openLesson('course/free-two')); await wait(600);
        const nxt = await p.evaluate(() => { const r = document.querySelector('.lz-nextrow'); return r && { t: r.textContent.replace(/\s+/g, ' ').trim(), lock: !!r.querySelector('.cd-lock') }; });
        note('demo-buy', nxt && /Next lesson/.test(nxt.t) && /Locked A/.test(nxt.t) && nxt.lock, 'the last free lesson\'s Next row names the locked lesson with a lock: ' + J(nxt));
        await p.evaluate(() => document.querySelector('.lz-nextrow').click()); await wait(500);
        const art = await p.evaluate(() => ({ locked: !!(document.querySelector('#hist-overlay.visible .readiness-modal') || { textContent: '' }).textContent.match(/This opens in the full course/), reader: (document.getElementById('ar-title') || {}).textContent === 'Locked A' }));
        note('demo-buy', art.locked && !art.reader, 'tapping that Next row opens the locked sheet, never the lesson: ' + J(art));
        await closeSheet(p);
        // tests
        await p.evaluate(() => openTestsPage()); await wait(400);
        const ts = await p.evaluate(() => ({ cnt: (document.querySelector('#hist-overlay .cd-count') || {}).textContent, rows: document.querySelectorAll('#hist-overlay .ts-row').length, lock: Array.from(document.querySelectorAll('#hist-overlay .ts-row.is-lock')).map(r => r.dataset.test), icons: document.querySelectorAll('#hist-overlay .ts-row.is-lock .cd-lock').length }));
        note('demo-buy', ts.cnt === '1 of 3 tests open' && ts.rows === 3 && J(ts.lock) === '["agility","yoyo"]' && ts.icons === 2, 'the tests page says 1 of 3 tests open and locks the two stubs: ' + J(ts));
        await p.evaluate(() => document.querySelector('#hist-overlay .ts-row[data-test="agility"]').click()); await wait(400);
        note('demo-buy', (await isLocked(p)) && /Agility shuttle/.test(await sheetTxt(p)), 'a locked test opens the sheet');
        await p.evaluate(() => document.querySelector('#hist-overlay .cs-sheet-back, #hist-overlay [data-sheet-back]') && 0);
        await p.evaluate(() => openTestsPage()); await wait(300);
        await p.evaluate(() => document.querySelector('#hist-overlay .ts-row[data-test="broad-jump"]').click()); await wait(400);
        note('demo-buy', !(await isLocked(p)) && /Test guide/.test(await sheetTxt(p)) && /Jump far/.test(await sheetTxt(p)), 'the open test opens its guide');
        await closeSheet(p);
        // a #start link is open (the start page is free); it never meets a lock
        await p.evaluate(() => { location.hash = '#start'; }); await wait(900);
        note('demo-buy', await sheet(p) && /Court Ready/.test(await sheetTxt(p)) && !(await isLocked(p)), 'a #start link opens the free start page, not a lock');
        note('demo-buy', p.errs.length === 0, 'no page errors: ' + J(p.errs.slice(0, 3)));
        await ctx.close();
      }
      // ── the version in the call ──
      {
        const { ctx, p } = await open({ payload: payload(H, { version: 'u16' }) }, { query: '?course=demo&v=u16' });
        note('demo-buy', J(await p.evaluate(() => window.__cd)) === '[{"p_version":"u16"}]', 'the link\'s &v=u16 is the version asked for');
        await ctx.close();
      }
      // ── the retry screen ──
      for (const [label, mode] of [['a failed call', 'fail'], ['{ready: false}', 'notready']]) {
        const { ctx, p } = await open({ mode });
        const e = await p.evaluate(() => ({ vis: document.getElementById('error-screen').classList.contains('visible'), title: document.getElementById('error-title').textContent, msg: document.getElementById('error-msg').textContent,
          acts: Array.from(document.querySelectorAll('#error-actions > *')).map(a => ({ t: a.textContent.trim(), h: a.getAttribute('href'), b: a.dataset.buy || null })), app: typeof _appUp !== 'undefined' && !!_appUp }));
        note('demo-buy', e.vis && !e.app && /Couldn't open the demo\. Check your connection and try again\./.test(e.msg) && e.title === 'Course demo', 'the retry screen on ' + label + ': ' + J([e.title, e.msg]));
        note('demo-buy', e.acts.length === 3 && e.acts[0].t === 'Try again' && e.acts[1].t === 'Buy on WhatsApp' && e.acts[1].h === WA && e.acts[2].t === 'The course page' && e.acts[2].h === '/tennis/', 'with Try again, Buy on WhatsApp and The course page: ' + J(e.acts));
        await ctx.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}
// the events and dormancy suites run in their own browser pass, so a failure in one never hides the other
let _suite2 = null;
async function suite2() {
  if (_suite2) return _suite2;
  _suite2 = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const OURS = ['Demo opened', 'Demo failed', 'Demo locked', 'Demo buy'];
    const pl = p => p.evaluate(() => window.__pl.slice());
    const ours = ev => ev.filter(e => OURS.indexOf(e[0]) >= 0);
    const open = (cfg, extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], stub: { library: H.library() }, query: '?course=demo', init: initFor(Object.assign({ on: true }, cfg)) }, extra));
    try {
      // ── demo-events ──
      {
        const { ctx, p } = await open({ payload: payload(H, { inWeek: true }) });
        let ev = await pl(p);
        note('demo-events', J(ev.filter(e => e[0] === 'Demo opened')) === '[["Demo opened",null]]', 'opening it sends "Demo opened": ' + J(ev));
        await p.evaluate(() => document.querySelector('#home-overview .dc-row[data-dl="6"]').click()); await wait(400);
        ev = await pl(p);
        note('demo-events', J(ev.filter(e => e[0] === 'Demo locked')) === '[["Demo locked",{"kind":"day","item":"6"}]]', 'a lock sheet sends "Demo locked" with its kind and item: ' + J(ev.filter(e => e[0] === 'Demo locked')));
        await p.evaluate(() => { document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-buy]')) e.preventDefault(); }, true); });
        await p.evaluate(() => document.querySelector('#hist-overlay [data-buy="sheet"]').click());
        await p.evaluate(() => document.querySelector('#demo-banner [data-buy="bar"]').click());
        ev = await pl(p);
        note('demo-events', J(ev.filter(e => e[0] === 'Demo buy')) === '[["Demo buy",{"from":"sheet"}],["Demo buy",{"from":"bar"}]]', 'each Buy sends "Demo buy" with where from: ' + J(ev.filter(e => e[0] === 'Demo buy')));
        await p.evaluate(() => closeHistorySheet()); await p.evaluate(() => openTestsPage()); await wait(300);
        await p.evaluate(() => document.querySelector('#hist-overlay .ts-row[data-test="yoyo"]').click()); await wait(300);
        ev = await pl(p);
        note('demo-events', ev.filter(e => e[0] === 'Demo locked').map(e => e[1].kind + ':' + e[1].item).join() === 'day:6,test:yoyo', 'a locked test names itself: ' + J(ev.filter(e => e[0] === 'Demo locked')));
        await ctx.close();
      }
      for (const mode of ['fail', 'notready']) {
        const { ctx, p } = await open({ mode });
        const ev = await pl(p);
        await p.evaluate(() => document.querySelector('#error-actions [data-buy="failed"]').addEventListener('click', e => e.preventDefault()));
        await p.evaluate(() => document.querySelector('#error-actions [data-buy="failed"]').click());
        const ev2 = await pl(p);
        note('demo-events', J(ev.filter(e => e[0] === 'Demo failed')) === '[["Demo failed",null]]' && !ev.some(e => e[0] === 'Demo opened'), 'a failed load (' + mode + ') sends "Demo failed" and not "Demo opened": ' + J(ev));
        note('demo-events', J(ev2.filter(e => e[0] === 'Demo buy')) === '[["Demo buy",{"from":"failed"}]]', 'the retry screen\'s Buy counts too');
        await ctx.close();
      }
      // a normal athlete and ?client=demo never send them, even asked to
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], prog: payload(H, { inWeek: true, keepAthlete: true }), stub: { library: H.library() }, init: initFor({ on: false, keep: true }) });
        await p.evaluate(() => { openLockedSheet('day', { id: 6, title: 'x' }); });
        await wait(200);
        note('demo-events', ours(await pl(p)).length === 0, 'a normal athlete sends none of the four, even when a lock sheet is asked for: ' + J(await pl(p)));
        await ctx.close();
      }
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], query: '?client=demo', stub: { demo: H.fixture(), library: H.library() }, init: initFor({ on: false, keep: true }) });
        await p.evaluate(() => { openLockedSheet('day', { id: 6, title: 'x' }); });
        note('demo-events', await p.evaluate(() => window.IS_DEMO && !window.IS_COURSE_DEMO) && ours(await pl(p)).length === 0, 'the sample-athlete demo (?client=demo) sends none of the four: ' + J(await pl(p)));
        await ctx.close();
      }
      // ── demo-dormant ──
      {
        // a normal athlete whose programme even carries stubs and a demo block: nothing is locked, nothing is counted, no demo bar
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], prog: payload(H, { inWeek: true, keepAthlete: true }), stub: { library: H.library() }, init: initFor({ on: false, keep: true }) });
        const s = await p.evaluate(async () => {
          goTo('plan'); await new Promise(r => setTimeout(r, 300));
          const plan = { locks: document.querySelectorAll('.cd-lock, .wk-tile.is-lock').length, count: !!document.querySelector('.cd-count') };
          goTo('workouts'); await setLibPane('playbook'); await new Promise(r => setTimeout(r, 400));
          const lz = { locks: document.querySelectorAll('#pb-course .lz-row.is-lock').length, cnt: (document.querySelector('#pb-course .lib-sec-n') || {}).textContent };
          goTo('home'); await new Promise(r => setTimeout(r, 200));
          return { plan, lz, home: document.querySelectorAll('#home-overview .cd-lock').length, flag: !!window.IS_COURSE_DEMO, bar: !document.getElementById('demo-banner').hidden, body: document.body.classList.contains('is-demo') };
        });
        note('demo-dormant', !s.flag && !s.bar && !s.body, 'a normal athlete has no demo flag and no bar: ' + J(s));
        note('demo-dormant', s.plan.locks === 0 && !s.plan.count && s.lz.locks === 0 && /^\d+ of \d+ read$/.test(s.lz.cnt) && s.home === 0, 'no lock icon, no open count and the old "N of M read" even when the programme carries stubs: ' + J([s.plan, s.lz, s.home]));
        await ctx.close();
      }
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], query: '?client=demo', stub: { demo: H.fixture(), library: H.library() }, init: initFor({ on: false, keep: true }) });
        const s = await p.evaluate(() => { const b = document.getElementById('demo-banner'), c = b.querySelector('.demo-banner-cta'); return { vis: !b.hidden, txt: b.querySelector('.demo-banner-text').textContent.replace(/\s+/g, ' ').trim(), cta: c.textContent.trim(), href: c.getAttribute('href'), buy: c.dataset.buy || null, cd: !!window.IS_COURSE_DEMO, locks: document.querySelectorAll('.cd-lock').length }; });
        note('demo-dormant', s.vis && /^Live demo · sample athlete/.test(s.txt) && s.cta === 'Apply' && s.href === '/form.html' && !s.buy && !s.cd && s.locks === 0, '?client=demo keeps its banner (Live demo, Apply) and has no lock: ' + J(s));
        await ctx.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite2;
}

// ── Step 8b: the course on the phone (course/parity.json OFFL-01, OFFL-02) ──
// A made-up course programme (prog() from step 4, a `learn` of two Library articles and one course-only lesson, two tests with guides). offline-course runs in a browser WITH the
// service worker allowed, so the page itself reopens with the network switched off (context.setOffline); the stub's server is told "no signal" too, as a real offline phone would
// get it. course-art-offline runs sw.js on a small server of its own, and a copy of sw.js whose CACHE is bumped, to see a picture outlive the bump.
const fsx = require('fs'), pathx = require('path');
const LK1 = 'training/what-tennis-demands', LK2 = 'training/why-strength-training';
function offProg(H) {
  const P = prog(H, 'adult');
  P.tests = { day: { title: 'Test day', intro: 'Two short tests.', ready: ['Rested'], order: ['Jump first'] }, why: 'We test to see change.', list: [
    { id: 'broad-jump', name: 'Broad jump', unit: 'cm', rule: 'best', better: 'up', tries: 3, guide: { why: 'Leg power for the offline guide.', steps: ['Jump far.'], tries: '3' } },
    { id: 'agility', name: 'Agility shuttle', unit: 's', rule: 'best', better: 'down', tries: 2, guide: { why: 'Quick feet.', steps: ['Run it.'], tries: '2' } } ] };
  P.learn = { groups: [{ title: 'The basics', lessons: [LK1, LK2, { id: 'own-one', title: 'Own one', readMins: 2, blocks: [{ type: 'p', text: 'Own words one.' }] }] }] };
  return P;
}
function libTitle(H, key) { let t = ''; H.library().article.forEach(c => (c.items || []).forEach(it => { if (c.id + '/' + it.id === key) t = it.title; })); return t; }
const FREEZE = "(function(){ try { var s = window.supabase; Object.defineProperty(window, 'supabase', { configurable: true, get: function () { return s; }, set: function () {} }); } catch (e) {} })();"
  + " window.__persist = 0; try { navigator.storage.persist = function () { window.__persist++; return Promise.resolve(true); }; } catch (e) {}";
const appUp = p => p.waitForFunction(() => typeof _appUp !== 'undefined' && _appUp, null, { timeout: 20000 });
const planInit = (H, P) => "if (location.pathname === '/program.html') localStorage.setItem('plancache', JSON.stringify({ id: '" + H.ID + "', at: new Date().toISOString(), data: " + JSON.stringify(P) + " }));";

let _suite3 = null;
async function suite3() {
  if (_suite3) return _suite3;
  _suite3 = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const rowTxt = p => p.evaluate(async () => { openAccount(); await new Promise(r => setTimeout(r, 250)); const r = document.getElementById('acct-offline'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : null; });
    const recs = p => p.evaluate(async () => { const a = await coffAll(ATHLETE_ID + '/lib/'); const m = await coffGet(ATHLETE_ID + '/meta'); return { keys: a.map(r => r.key).sort(), at: Object.fromEntries(a.map(r => [r.key, r.at])), hash: Object.fromEntries(a.map(r => [r.key, r.hash])), meta: m }; });
    try {
      const P = offProg(H), T1 = libTitle(H, LK1);
      // ── one online open, then no internet: the plan, a lesson and a test guide open; the row reads saved ──
      {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'allow' });
        // supabase-js is NOT aborted here (lib.js does): the worker's install fetches it, and one refused file fails the whole install. FREEZE keeps the stub the library instead.
        await ctx.route('**/*', r => r.request().url().startsWith(H.BASE + '/') ? r.continue() : r.abort());
        await ctx.addInitScript({ content: H.STUB });
        await ctx.addInitScript({ content: FREEZE });
        const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
        await p.goto(H.BASE + '/robots.txt');
        await p.evaluate(([prog, id, spine, lib]) => {
          localStorage.clear();
          localStorage.setItem('__stubcfg', JSON.stringify({ mode: 'online', program: prog, session: { user: { id: 'u' } }, identity: id, library: lib }));
          localStorage.setItem('sb-bvipfipbdcyqnbczjmaq-auth-token', '{}'); localStorage.setItem('aa_athlete_id', id); localStorage.setItem('spinecache', JSON.stringify(spine));
          localStorage.setItem(id + '_histcache', '[]'); localStorage.setItem(id + '_welcomed', '1'); localStorage.setItem('a2hs_dismissed_v1', '1');
        }, [P, H.ID, H.SPINE, H.library()]);
        await p.goto(H.BASE + '/program.html', { waitUntil: 'domcontentloaded' });
        await appUp(p);
        await p.waitForFunction(async () => (await caches.keys()).some(k => /^aap-v\d+$/.test(k)) && !!(await caches.match('/program.html')), null, { timeout: 20000 });
        await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
        await p.reload({ waitUntil: 'domcontentloaded' }); await appUp(p);
        // Up to three tries, as the app itself does (each open and each 'online' tries again): under the full parity run's load the library's first answer
        // can come too late, and a sync with no answer keeps what is there and stops ("Not saved yet"), which is right, but not what this check is about.
        for (let t = 0; t < 3; t++) { await p.evaluate(() => courseOfflineSync(true)); if (await p.evaluate(() => COFF.st === 'done')) break; await wait(1500); }
        const on = await p.evaluate(() => ({ st: COFF.st, done: COFF.done, total: COFF.total, edition: courseEdition(), persist: window.__persist, plan: !!readPlanCopy(ATHLETE_ID) }));
        note('offline-course', on.edition && on.st === 'done' && on.done === 3 && on.total === 3 && on.plan, 'after one online open it is all saved: the plan and two lessons, 3 of 3: ' + J(on));
        const r1 = await recs(p);
        note('offline-course', J(r1.keys) === J([LK1, LK2]) && r1.meta && r1.meta.done === true && J(r1.meta.keys) === J([LK1, LK2]), 'the two Library lessons are kept on the phone (the course-only one is in the plan), the record says done: ' + J([r1.keys, r1.meta]));
        note('offline-course', on.persist === 1, 'the browser was asked to keep the storage once: ' + on.persist);
        await p.evaluate(() => courseOfflineSync(true));
        note('offline-course', (await p.evaluate(() => window.__persist)) === 1, 'and not asked again by the next sync');
        const saved = await rowTxt(p);
        const tick = await p.evaluate(() => !!document.querySelector('#acct-offline .hrow-ic path[d^="M8 12.5"]'));
        note('offline-course', saved === 'Saved for offline' && tick, 'Settings reads "Saved for offline" with a tick: ' + J([saved, tick]));
        const mid = await p.evaluate(() => { const s = [COFF.st, COFF.done, COFF.total]; COFF.st = 'saving'; COFF.done = 12; COFF.total = 30; courseOfflinePaint(); const t = document.getElementById('acct-offline').textContent.replace(/\s+/g, ' ').trim(); COFF.st = s[0]; COFF.done = s[1]; COFF.total = s[2]; courseOfflinePaint(); return t; });
        note('offline-course', mid === 'Saving for offline · 12 of 30', 'while it downloads the row counts: ' + J(mid));
        await p.evaluate(() => closeHistorySheet());
        // no internet at all
        await ctx.setOffline(true);
        await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('__stubcfg')); c.mode = 'offline'; localStorage.setItem('__stubcfg', JSON.stringify(c)); });
        await p.reload({ waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
        await appUp(p);
        const home = await p.evaluate(async () => { goTo('home'); await new Promise(r => setTimeout(r, 300)); return { days: document.querySelectorAll('#home-overview .dc-row').length, err: document.getElementById('error-screen').classList.contains('visible') }; });
        note('offline-course', home.days > 0 && !home.err, 'with no internet the app opens and the plan is there: ' + J(home));
        const pb = await p.evaluate(async () => { goTo('workouts'); await setLibPane('playbook'); await new Promise(r => setTimeout(r, 500)); return { keys: Array.from(document.querySelectorAll('#pb-course .lz-row')).map(r => r.dataset.key), cnt: (document.querySelector('#pb-course .lib-sec-n') || {}).textContent, gap: !!document.querySelector('.co-gap'), phone: _libFromPhone }; });
        note('offline-course', J(pb.keys) === J([LK1, LK2, 'course/own-one']) && !pb.gap && pb.phone && pb.cnt === '0 of 3 read', 'the lessons track draws from the phone: all three lessons, no "not on this phone" line: ' + J(pb));
        const les = await p.evaluate(async () => { openLesson('training/what-tennis-demands'); await new Promise(r => setTimeout(r, 600)); return { title: (document.getElementById('ar-title') || {}).textContent, body: ((document.getElementById('ar-body') || {}).textContent || '').length }; });
        note('offline-course', les.title === T1 && les.body > 200, 'a lesson from the Library opens with no internet: ' + J([les.title, les.body]));
        const own = await p.evaluate(async () => { openLesson('course/own-one'); await new Promise(r => setTimeout(r, 400)); return ((document.getElementById('ar-body') || {}).textContent || '').indexOf('Own words one.') >= 0; });
        note('offline-course', own, 'a course-only lesson opens too');
        const tg = await p.evaluate(async () => { openTestGuide('broad-jump'); await new Promise(r => setTimeout(r, 400)); const m = document.querySelector('#hist-overlay.visible .readiness-modal'); return m ? m.textContent.replace(/\s+/g, ' ') : ''; });
        note('offline-course', /Leg power for the offline guide\./.test(tg), 'a test guide opens with no internet: ' + tg.slice(0, 120));
        await p.evaluate(() => closeHistorySheet());
        const off = await rowTxt(p);
        note('offline-course', off === 'Saved for offline', 'and Settings still reads saved, offline: ' + J(off));
        note('offline-course', p.errs.length === 0, 'no page errors: ' + J(p.errs.slice(0, 3)));
        await ctx.close();
      }
      // ── only what changed is written; a broken download keeps what finished ──
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], prog: P, stub: { library: H.library() }, init: FREEZE });
        await appUp(p);
        await p.evaluate(() => courseOfflineSync(true));
        const a = await recs(p);
        await p.evaluate(async () => { await coffDel(ATHLETE_ID + '/lib/training/why-strength-training'); await coffDel(ATHLETE_ID + '/meta'); await courseOfflineLoad(); });
        const half = await p.evaluate(() => ({ st: COFF.st, done: COFF.done, total: COFF.total }));
        const hk = (await recs(p)).keys;
        note('offline-course', half.st === 'idle' && half.done === 2 && half.total === 3 && J(hk) === J([LK1]), 'a download that stopped after one lesson keeps it: 2 of 3 counted (plan + lesson), not saved yet: ' + J([half, hk]));
        await p.reload({ waitUntil: 'domcontentloaded' }); await appUp(p);
        await p.evaluate(() => courseOfflineSync(true));
        const b = await recs(p);
        note('offline-course', J(b.keys) === J([LK1, LK2]) && b.at[LK1] === a.at[LK1] && b.meta && b.meta.done, 'the next open fetches the missing lesson only: the first one is not written again: ' + J([a.at[LK1], b.at[LK1]]));
        // the library changes a lesson: only that one is written
        await p.evaluate(([k]) => { const c = JSON.parse(localStorage.getItem('__stubcfg')); c.library.article.forEach(cat => (cat.items || []).forEach(it => { if (cat.id + '/' + it.id === k) it.title = it.title + ' (revised)'; })); localStorage.setItem('__stubcfg', JSON.stringify(c)); }, [LK1]);
        await wait(20);
        await p.reload({ waitUntil: 'domcontentloaded' }); await appUp(p);
        await p.evaluate(() => courseOfflineSync(true));
        const c = await recs(p);
        note('offline-course', c.hash[LK1] !== b.hash[LK1] && c.at[LK1] !== b.at[LK1] && c.hash[LK2] === b.hash[LK2] && c.at[LK2] === b.at[LK2], 'a changed lesson is written again and the other is left alone: ' + J([b.hash, c.hash]));
        await ctx.close();
      }
      // ── no signal and no copy yet: it says so plainly; the row says not saved ──
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], prog: P, stub: { mode: 'offline', library: H.library() }, init: FREEZE + planInit(H, P) });
        await appUp(p);
        await ctx.route(/\/(articles|workouts)\/index\.json$/, r => r.abort());   // on the live site those files are a 404; here the local server would answer them
        const g = await p.evaluate(async () => { goTo('workouts'); await setLibPane('playbook'); await new Promise(r => setTimeout(r, 500)); const h = document.getElementById('lib-playbook'); return h ? h.textContent.replace(/\s+/g, ' ') : ''; });
        note('offline-course', /The course isn't on this phone yet/.test(g) && /The first time, the app needs the internet\./.test(g) && !/Couldn't load the Playbook/.test(g), 'no internet and no copy of the lessons: the course says so, plainly: ' + g.slice(0, 200));
        const nr = await rowTxt(p);
        note('offline-course', nr && nr.replace(/›$/, '') === 'Not saved yet: connect once to save the course', 'and Settings says: ' + J(nr));
        await ctx.close();
      }
      // ── a 1:1 athlete: no row, nothing kept, the old messages ──
      {
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], stub: { library: H.library() }, init: FREEZE });
        await appUp(p);
        const rt = await p.evaluate(async () => { openAccount(); await new Promise(r => setTimeout(r, 250)); const row = !!document.getElementById('acct-offline'); closeHistorySheet(); goTo('workouts'); await setLibPane('playbook'); await new Promise(r => setTimeout(r, 400));
          return { row, on: courseOfflineOn(), db: (await indexedDB.databases()).map(d => d.name).indexOf('aap-course') >= 0, persist: window.__persist }; });
        note('offline-course', !rt.row && !rt.on && !rt.db && rt.persist === 0, 'a 1:1 athlete has no Saved for offline row, keeps nothing on the phone and never asks to persist: ' + J(rt));
        await ctx.close();
      }
      {
        const F = H.fixture();
        const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, hist: [], prog: F, stub: { mode: 'offline', library: H.library() }, init: FREEZE + planInit(H, F) });
        await appUp(p);
        await ctx.route(/\/(articles|workouts)\/index\.json$/, r => r.abort());   // on the live site those files are a 404; here the local server would answer them
        const g = await p.evaluate(async () => { goTo('workouts'); await setLibPane('playbook'); await new Promise(r => setTimeout(r, 500)); const h = document.getElementById('lib-playbook'); return h ? h.textContent.replace(/\s+/g, ' ') : ''; });
        note('offline-course', /Couldn't load the Playbook\. Check your connection and try again\./.test(g) && !/isn't on this phone/.test(g), 'a 1:1 athlete offline sees the old Playbook line, not the course one: ' + g.slice(0, 120));
        await ctx.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite3;
}

let _suite4 = null;
async function suite4() {
  if (_suite4) return _suite4;
  _suite4 = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const http = require('http');
    const root = pathx.join(__dirname, '..', '..');
    const swText = fsx.readFileSync(pathx.join(root, 'sw.js'), 'utf8');
    const m = /const CACHE = 'aap-v(\d+)';/.exec(swText);
    const bumped = swText.replace(m[0], "const CACHE = 'aap-v" + (Number(m[1]) + 1000) + "';");
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
    const server = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u === '/sw-bumped.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); return res.end(bumped); }
      const f = pathx.join(root, u);
      if (f.indexOf(root) !== 0 || !fsx.existsSync(f) || !fsx.statSync(f).isFile()) { res.writeHead(404); return res.end('no'); }
      res.writeHead(200, { 'Content-Type': types[pathx.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fsx.createReadStream(f).pipe(res);
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const browser = await H.launch();
    try {
      const dir = pathx.join(root, 'assets', 'art', 'library');
      const files = fsx.readdirSync(dir).filter(n => /\.webp$/.test(n)).sort();
      const A1 = '/assets/art/library/' + files[0], A2 = '/assets/art/library/' + files[1], MISSING = '/assets/art/library/not-a-picture-v1.webp';
      const ctx = await browser.newContext({ serviceWorkers: 'allow' });
      const p = await ctx.newPage();
      await p.goto(base + '/robots.txt');
      await p.evaluate(async () => { const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; for (let i = 0; i < 100 && !(reg.active && reg.active.state === 'activated' && navigator.serviceWorker.controller); i++) await new Promise(r => setTimeout(r, 100)); });
      const got = await p.evaluate(async u => { const r = await fetch(u); const b = await r.blob(); return [r.status, b.size]; }, A1);
      const miss = await p.evaluate(async u => (await fetch(u)).status, MISSING);
      const st1 = await p.evaluate(async ([u, x]) => { const keys = await caches.keys(); const art = await caches.open('art-aap-v1'); const code = await caches.open(keys.find(k => /^aap-v\d+$/.test(k))); return { keys: keys, art: !!(await art.match(u)), inCode: !!(await code.match(u)), miss: !!(await art.match(x)) }; }, [A1, MISSING]);
      note('course-art-offline', got[0] === 200 && got[1] > 0 && st1.art && !st1.inCode, 'a picture seen once is kept in the art cache, not in the code cache that a bump wipes: ' + J([got, st1]));
      note('course-art-offline', miss === 404 && !st1.miss, 'a 404 is never kept: ' + J([miss, st1.miss]));
      // a CACHE bump: the new worker deletes the old aap-v cache, and the pictures stay
      await p.evaluate(async () => { const reg = await navigator.serviceWorker.register('/sw-bumped.js'); for (let i = 0; i < 150 && !(reg.active && /sw-bumped/.test(reg.active.scriptURL) && reg.active.state === 'activated'); i++) await new Promise(r => setTimeout(r, 100)); });
      const st2 = await p.evaluate(async u => { const keys = await caches.keys(); const art = await caches.open('art-aap-v1'); return { keys: keys, art: !!(await art.match(u)) }; }, A1);
      note('course-art-offline', st2.keys.some(k => /^aap-v1\d{3}$/.test(k)) && !st2.keys.some(k => k === 'aap-v' + m[1]) && st2.keys.indexOf('art-aap-v1') >= 0 && st2.art, 'after a CACHE bump the old code cache is gone and the art cache and its picture are still there: ' + J(st2));
      await ctx.setOffline(true);
      const off = await p.evaluate(async u => { try { const r = await fetch(u); const b = await r.blob(); return [r.status, b.size]; } catch (e) { return 'failed'; } }, A1);
      note('course-art-offline', Array.isArray(off) && off[0] === 200 && off[1] === got[1], 'after the bump, with no internet, the picture seen once still loads: ' + J(off));
      const unseen = await p.evaluate(async u => { try { await fetch(u); return 'loaded'; } catch (e) { return 'failed'; } }, A2);
      note('course-art-offline', unseen === 'failed', 'a picture never seen is not there (the plain banner shows): ' + J(unseen));
      await ctx.close();
    } finally { await browser.close(); server.close(); }
    return R;
  })();
  return _suite4;
}

function check(name, which) {
  return async () => {
    const R = await (which === 4 ? suite4() : which === 3 ? suite3() : which === 2 ? suite2() : suite());
    const rows = R[name] || [];
    const bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}

const CHECKS8 = { 'demo-buy': check('demo-buy', 1), 'demo-events': check('demo-events', 2), 'demo-dormant': check('demo-dormant', 2), 'offline-course': check('offline-course', 3), 'course-art-offline': check('course-art-offline', 4) };
module.exports = { CHECKS8, payload };

if (require.main === module) {
  (async () => {
    for (const n of Object.keys(CHECKS8)) { const r = await CHECKS8[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 3000) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
