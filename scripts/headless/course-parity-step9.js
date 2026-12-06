// The course move's step-9 parity checks, the app half (docs/record/COURSE-MOVE-PLAN.md, step 9; course/parity.json rows ACCT-02, ACCT-03).
// course-parity.js merges CHECKS9 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// A course buyer signs in with a username, starts the run on the start page, sees the 85% on Home and in its sheet, can pause, and is shut out when Amir
// revokes the account. The server (stage136/137, written by another agent) is faked here: a made-up course programme whose cycles are dated from a
// start day, in the shape the server sends (athlete.course, data.run = { startedOn, pauses, repeat }), and a client whose sign-in, course_start_run and
// course_pause are patched in an init script (stub.js is shared, so it is not touched). Nothing here is real athlete data or real course words.
//
//   buyer-signin       a username with no @ is tried as athlete.<name> and then as tps.<name>@amirardekani.com, an email as typed; the field says "Email or
//                      username"; no address is ever on the screen; an athlete signs in with one call and a buyer keeps the course-login mark
//   start-run          before the start: one line on Home in place of the days, a door to the start page, Start week 0 today there (and only there, only
//                      before the start), the call course_start_run(p_restart false), the new programme kept and Home open; Start again after the last week
//   guarantee-count    the 85%: on track, at risk, missed, a late session, two sessions on one day, add-ons and week 0, a paused week, a repeat run
//   pause-sheet        the 85% sheet's grid, rules and Pause: the day choices (never more than what is left of 14), two taps, course_pause(p_days), hidden
//                      when 2 are used, 14 days are used, or the run is not going
//   revoke-wipes-app   a refused account loses the phone's plan copy and the course's IndexedDB copy, ends the session, and the sign-in screen says
//                      there is no access (a course login only; an athlete keeps the old screen)
//   guarantee-dormant  a 1:1 athlete, both demos and a programme with a run but no start page: none of it
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step9.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const { prog } = require('./course-parity-step4.js');
const J = x => JSON.stringify(x);

const loc = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// A made-up course programme. Main days: 1 and 2 (weeks 1-4 of both blocks), 5 (week 1 of block one only), 4 (weeks 3-4 of block one); an add-on (3) every week; a
// week-0 day (6). Block one: 3 + 2 + 3 + 3 = 11 main sessions, block two 2 x 4 = 8: 19 in all, so the target is ceil(0.85 x 19) = 17.
// o.k: today is k days after the start (null: not started: no dates, index 0). o.pauses: [{ from, days }] in days after the start, inside block one.
// The server's dating: week 0 is the first 7 days, block one 28 days plus every pause in it, then block two.
function runProg(H, o) {
  o = o || {};
  const P = prog(H, 'adult');
  P.athlete = { id: H.ID, firstName: 'Ana', lastName: '', version: 'adult', course: true };
  const base = JSON.parse(JSON.stringify(P.workouts.days[0]));
  const mk = (id, title, weeks, extra) => Object.assign(JSON.parse(JSON.stringify(base)), { id, title, focusTag: title, weeks, place: 'gym', minutes: 45 }, extra || {});
  const B1 = [mk(1, 'Strength A', [1, 2, 3, 4]), mk(2, 'Court B', [1, 2, 3, 4]), mk(5, 'First week', [1]), mk(4, 'Third session', [3, 4]), mk(3, 'Easy ride', [1, 2, 3, 4], { optional: true, forWhom: 'For a free afternoon' }), mk(6, 'Baseline day', [0])];
  const B2 = [mk(1, 'Strength A', [1, 2, 3, 4]), mk(2, 'Court B', [1, 2, 3, 4]), mk(3, 'Easy ride', [1, 2, 3, 4], { optional: true, forWhom: 'For a free afternoon' })];
  P.cycles = [{ num: 0, name: 'Baseline', weeks: 'Week 0', baseline: true }, { num: 1, name: 'Block One', weeks: 'Weeks 1-4', days: B1 }, { num: 2, name: 'Block Two', weeks: 'Weeks 5-8', days: B2 }];
  const ps = o.pauses || [], pd = ps.reduce((t, p) => t + p.days, 0);
  if (o.k == null) {
    P.run = { startedOn: null, pauses: [], repeat: 0, syncedOn: null, masterAt: '2026-12-01' };
    P.currentCycleIndex = 0;
  } else {
    const L = n => loc(n - o.k);
    P.cycles[0].startDate = L(0); P.cycles[0].endDate = L(6);
    P.cycles[1].startDate = L(7); P.cycles[1].endDate = L(34 + pd);
    P.cycles[2].startDate = L(35 + pd); P.cycles[2].endDate = L(62 + pd);
    P.currentCycleIndex = o.k < 7 ? 0 : o.k < 35 + pd ? 1 : 2;
    P.run = { startedOn: L(0), pauses: ps.map(p => ({ from: L(p.from), days: p.days })), repeat: o.repeat || 0, syncedOn: loc(0), masterAt: '2026-12-01' };
  }
  P.workouts.days = P.currentCycleIndex === 2 ? JSON.parse(JSON.stringify(B2)) : JSON.parse(JSON.stringify(B1));
  if (o.noStart) delete P.start;
  return P;
}
// History rows: [offset after the start, day id]
const histOf = (k, rows) => rows.map(([n, id]) => ({ completed_on: loc(n - k), day: String(id), log: [] }));

// Runs before the app: sign-in, course_start_run and course_pause patched. cfg: { ok: ['email', 'password'] (the one pair that signs in), after: the programme the two calls answer
// and get_program answers from then on, fail: the calls fail }. Everything is kept in localStorage (it survives the reload the app makes): __emails, __rpclog.
const initFor = cfg => "(function(){ var C = " + J(cfg || {}) + "; var c = window.supabase && window.supabase.createClient && window.supabase.createClient(); if (!c) return; var o = c.rpc;"
  + " var add = function (k, v) { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(v); localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} };"
  + " c.auth.signInWithPassword = function (x) { add('__emails', [x.email, x.password]); var ok = C.ok && C.ok[0] === x.email && C.ok[1] === x.password;"
  + " return Promise.resolve(ok ? { error: null, data: {} } : { error: { message: 'Invalid login credentials' } }); };"
  + " c.rpc = function (n, p) { if (n === 'course_start_run' || n === 'course_pause') { add('__rpclog', [n, p || null]); if (C.fail) return Promise.resolve({ data: null, error: { message: 'x' } });"
  + " localStorage.setItem('__after', JSON.stringify(C.after)); return Promise.resolve({ data: C.after, error: null }); }"
  + " if (n === 'get_program') { var a = localStorage.getItem('__after'); if (a) return Promise.resolve({ data: JSON.parse(a), error: null }); } return o.apply(c, arguments); }; })();";

const appUp = p => p.waitForFunction(() => typeof _appUp !== 'undefined' && _appUp, null, { timeout: 20000 });

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const open = (P, hist, extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, prog: P, hist: hist || [], stub: { library: H.library() } }, extra));
    const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    const sheet = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!(o && o.classList.contains('visible')); });
    const rpcLog = p => p.evaluate(() => JSON.parse(localStorage.getItem('__rpclog') || '[]'));
    const row = async (p) => { await p.evaluate(() => goTo('home')); await wait(300); return txt(p, '#home-guar .gr-t'); };
    const guar = p => p.evaluate(() => { const g = courseGuarantee(); return g && { done: g.done, missed: g.missed, total: g.total, target: g.target, state: g.state, weeks: g.rows.map(r => r.done + '/' + r.count + (r.paused ? 'p' : '') + (r.over ? 'o' : '')).join(' ') }; });
    const reload = async (p, fn) => { await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }), fn()]); await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await wait(500); };
    try {
      // ═══ buyer-signin ═══
      {
        const signin = async (user, pass, cfg) => {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'block' });
          await ctx.route('**/*', r => { const u = r.request().url(); if (/\/assets\/js\/supabase-[\d.]+\.js/.test(u)) return r.abort(); return u.startsWith(H.BASE + '/') ? r.continue() : r.abort(); });
          await ctx.addInitScript({ content: "try { localStorage.setItem('__stubcfg', JSON.stringify({ mode: 'online', session: null })); } catch (e) {}" });
          await ctx.addInitScript({ content: H.STUB });
          await ctx.addInitScript({ content: initFor(cfg) });
          const p = await ctx.newPage();
          await p.goto(H.BASE + '/program.html', { waitUntil: 'domcontentloaded' });
          await p.waitForSelector('#signin-screen.visible', { timeout: 15000 });
          await p.type('#si-user', user); await p.type('#si-pass', pass);
          await p.click('#si-go');
          await wait(900);
          const out = await p.evaluate(() => ({ emails: JSON.parse(localStorage.getItem('__emails') || '[]'), course: localStorage.getItem('aa_login_course'), last: localStorage.getItem('aa_last_user'), err: (document.getElementById('si-err') || {}).hidden === false ? document.getElementById('si-err').textContent : null,
            body: document.body.innerText + ' ' + document.documentElement.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').slice(0, 400000) }));
          const label = await txt(p, '#signin-form .signin-f > span');
          await ctx.close();
          return Object.assign(out, { label });
        };
        const a = await signin('  Ana ', 'pw-one', { ok: ['tps.ana@amirardekani.com', 'pw-one'] });
        note('buyer-signin', J(a.emails) === J([['athlete.ana@amirardekani.com', 'pw-one'], ['tps.ana@amirardekani.com', 'pw-one']]), 'a username is tried as athlete.ana first and then as tps.ana@amirardekani.com, lowercased and trimmed: ' + J(a.emails));
        note('buyer-signin', a.course === '1' && a.last === 'ana', 'the phone remembers a course login and the username: ' + J([a.course, a.last]));
        note('buyer-signin', a.label === 'Username', 'the field still says "Username" (1:1 sign-in unchanged): ' + J(a.label));
        const hidden = x => !/tps.ana@|athlete.ana@|@amirardekani/.test(x.body);
        note('buyer-signin', hidden(a), 'the hidden address is on no screen (not in the page text or its markup)');
        const b = await signin('Ana', 'wrong', { ok: ['tps.ana@amirardekani.com', 'pw-one'] });
        note('buyer-signin', b.err === 'That username or password is not right. Check the message Amir sent you.' && !/tps\.|@/.test(b.err) && b.course === null, 'a wrong password says the plain line and never an address: ' + J(b.err));
        const c = await signin('Sam', 'pw-two', { ok: ['athlete.sam@amirardekani.com', 'pw-two'] });
        note('buyer-signin', c.emails.length === 1 && c.emails[0][0] === 'athlete.sam@amirardekani.com' && c.course === null, 'an athlete signs in with one call, and no course-login mark is kept: ' + J([c.emails, c.course]));
        const d = await signin('sam@example.com', 'pw-three', { ok: ['sam@example.com', 'pw-three'] });
        note('buyer-signin', d.emails.length === 1 && d.emails[0][0] === 'sam@example.com' && d.course === null, 'an email is signed in as typed, once: ' + J(d.emails));
        const e = await signin('Ana', '۱۲۳', { ok: ['tps.ana@amirardekani.com', '123'] });
        note('buyer-signin', e.emails.map(x => x[0] + '/' + x[1]).join(',') === 'athlete.ana@amirardekani.com/۱۲۳,tps.ana@amirardekani.com/۱۲۳,athlete.ana@amirardekani.com/123,tps.ana@amirardekani.com/123' && e.course === '1', 'the password is tried as typed, then with the digits folded, for each address: ' + J(e.emails));
      }
      // ═══ start-run ═══
      {
        const before = runProg(H, { k: null }), after = runProg(H, { k: 0 });
        const { ctx, p } = await open(before, [], { init: initFor({ after }) });
        await appUp(p);
        const home = await p.evaluate(async () => { goTo('home'); await new Promise(r => setTimeout(r, 300)); return { line: (document.querySelector('#home-before .day-card-name') || {}).textContent, link: (document.getElementById('home-before-go') || {}).textContent,
          btn: (document.getElementById('home-startrun') || {}).textContent, pic: (document.querySelector('#home-before .cm-banner-img') || {}).getAttribute ? document.querySelector('#home-before .cm-banner-img').getAttribute('src') : '',
          rows: document.querySelectorAll('#home-overview .dc-row, #home-overview .dc-hero:not(#home-before)').length, guar: !!document.getElementById('home-guar'), sum: (document.getElementById('home-week-sum') || {}).textContent, door: !!document.getElementById('home-week-door') }; });
        note('start-run', home.line === 'Your course starts today' && home.btn === 'Start week 1 today' && /\.webp$/.test(home.pic) && home.link === 'Read the start page first', 'before the start Home is block 1\'s cover with the Start button and the start page link: ' + J(home));
        note('start-run', home.rows === 0 && !home.guar && !home.sum, 'no days, no 85% row and no count before the start: ' + J([home.rows, home.guar, home.sum]));
        const gate = await p.evaluate(async () => { const was = safetyLoad(); try { localStorage.removeItem(safetyKey()); } catch (e) {} safetyLoad.mem = null; document.getElementById('home-startrun').click(); await new Promise(r => setTimeout(r, 400));
          const r = { none: !!document.getElementById('cs-none'), open: document.getElementById('hist-overlay').classList.contains('visible') }; closeHistorySheet(); if (was) safetySave(was); return r; });
        note('start-run', gate.open && gate.none && J(await rpcLog(p)) === '[]', 'Home\'s Start with the safety question unanswered opens the question, and calls nothing: ' + J(gate));
        await p.click('#home-before-go'); await wait(500);
        let b = await p.evaluate(() => { const g = document.getElementById('cs-startrun'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), btn: g && g.textContent.trim(), go: !!document.getElementById('cs-go'), tall: g && g.getBoundingClientRect().height >= 44 }; });
        note('start-run', b.open && b.btn === 'Start week 1 today' && !b.go && b.tall, 'the link opens the start page, which ends in the one button: ' + J(b));
        await p.evaluate(() => { const b = topLayer(); if (b) b(); }); await wait(300);
        note('start-run', !(await sheet(p)), 'Back closes the start page');
        await p.evaluate(() => openStartPage('')); await wait(400);
        await reload(p, () => p.click('#cs-startrun'));
        const log = await rpcLog(p);
        note('start-run', J(log) === J([['course_start_run', { p_restart: false }]]), 'the button calls course_start_run with p_restart false, once: ' + J(log));
        const h2 = await p.evaluate(async () => { goTo('home'); await new Promise(r => setTimeout(r, 400)); return { before: !!document.getElementById('home-before'), rows: document.querySelectorAll('#home-overview .dc-row, #home-overview .dc-hero').length, guar: (document.querySelector('#home-guar .gr-t') || {}).textContent,
          on: document.getElementById('screen-home').classList.contains('active'), run: courseRun() && courseRun().startedOn, plan: JSON.parse(localStorage.getItem('plancache') || '{}').data.run.startedOn }; });
        note('start-run', !h2.before && h2.rows > 0 && h2.on && h2.run === loc(0) && h2.plan === loc(0), 'the new programme is the plan: Home shows the week 0 days and no line: ' + J(h2));
        note('start-run', /^0 of 17 done · 0 missed · on track$/.test(h2.guar), 'the 85% row is there from day one: ' + J(h2.guar));
        await p.evaluate(() => openStartPage('')); await wait(400);
        const g2 = await p.evaluate(() => ({ start: !!document.getElementById('cs-startrun'), go: !!document.getElementById('cs-go') }));
        note('start-run', !g2.start && g2.go, 'after the start the page has no start button (Start week 0 today is only for before): ' + J(g2));
        await ctx.close();
      }
      {
        // the last week is over: Start again, with one line; the call says p_restart true
        const over = runProg(H, { k: 70, repeat: 0 }), again = runProg(H, { k: 0, repeat: 1 });
        const { ctx, p } = await open(over, [], { init: initFor({ after: again }) });
        await appUp(p);
        await p.evaluate(() => openStartPage('')); await wait(400);
        const b = await p.evaluate(() => { const g = document.getElementById('cs-startrun'); const notes = Array.from(document.querySelectorAll('#hist-overlay .cs-note')).map(n => n.textContent.trim()); return { btn: g && g.textContent.trim(), restart: g && g.dataset.restart, notes, go: !!document.getElementById('cs-go') }; });
        note('start-run', b.btn === 'Start again' && b.restart === '1' && b.notes.indexOf('A new run starts at week 1. The guarantee is for the first run only.') >= 0 && !b.go, 'after the last week the page offers Start again with its one line: ' + J(b));
        await reload(p, () => p.click('#cs-startrun'));
        note('start-run', J(await rpcLog(p)) === J([['course_start_run', { p_restart: true }]]), 'Start again calls course_start_run with p_restart true');
        await ctx.close();
      }
      {
        // a call that fails: the button comes back, a plain line says so, nothing was adopted
        const { ctx, p } = await open(runProg(H, { k: null }), [], { init: initFor({ fail: true, after: runProg(H, { k: 0 }) }) });
        await appUp(p);
        await p.evaluate(() => openStartPage('')); await wait(400);
        await p.click('#cs-startrun'); await wait(700);
        const f = await p.evaluate(() => ({ dis: document.getElementById('cs-startrun').disabled, err: (document.getElementById('cs-run-err') || {}).textContent, hid: (document.getElementById('cs-run-err') || {}).hidden, plan: JSON.parse(localStorage.getItem('plancache') || '{}').data.run.startedOn }));
        note('start-run', !f.dis && !f.hid && /Check your connection/.test(f.err) && f.plan === null, 'a failed call leaves the page as it was, with a plain line: ' + J(f));
        await ctx.close();
      }
      // ═══ guarantee-count ═══
      {
        const cases = [
          { name: 'on track', k: 20, hist: [[8, 1], [9, 2], [10, 5], [15, 1]], row: '4 of 17 done · 0 missed · on track', state: 'ok' },
          { name: 'at risk', k: 34, hist: [[8, 1], [15, 1], [16, 2], [22, 1], [23, 2], [24, 4], [29, 1]], row: '7 of 17 done · 2 missed · at risk', state: 'risk' },
          { name: 'missed', k: 34, hist: [[8, 1], [15, 1], [22, 1], [23, 2], [24, 4]], row: '5 of 17 done · 3 missed · guarantee missed', state: 'lost' },
          { name: 'a late session', k: 20, hist: [[8, 1], [9, 2], [15, 5]], row: '2 of 17 done · 1 missed · at risk', state: 'risk' },
          { name: 'two sessions one day', k: 13, hist: [[9, 1], [9, 1], [9, 2]], row: '1 of 17 done · 0 missed · on track', state: 'ok' },
          { name: 'add-ons and week 0', k: 13, hist: [[8, 3], [9, 3], [1, 6], [2, 1], [3, 2]], row: '0 of 17 done · 0 missed · on track', state: 'ok' },
          { name: 'a pause inside a week', k: 25, pauses: [{ from: 16, days: 3 }], hist: [[8, 1], [9, 2], [10, 5], [15, 1], [17, 2]], row: '5 of 17 done · 0 missed · on track', state: 'ok' },
          { name: 'inside a pause', k: 17, pauses: [{ from: 16, days: 3 }], hist: [[8, 1], [9, 2], [10, 5]], row: '3 of 17 done · 0 missed · on track', state: 'ok' },
          { name: 'a repeat run', k: 20, repeat: 1, hist: [[8, 1], [9, 2]], row: '2 of 19 done', state: 'repeat' },
        ];
        for (const c of cases) {
          const { ctx, p } = await open(runProg(H, { k: c.k, pauses: c.pauses, repeat: c.repeat }), histOf(c.k, c.hist));
          await appUp(p);
          const r = await row(p), g = await guar(p);
          note('guarantee-count', r === c.row && g && g.state === c.state, c.name + ' (day ' + c.k + '): the row reads ' + J(c.row) + ' and the state ' + c.state + '; got ' + J([r, g && g.state, g && g.weeks]));
          if (c.name === 'at risk' || c.name === 'on track') {
            const cls = await p.evaluate(() => (document.getElementById("home-guar") || { className: "NO ROW" }).className);
            note('guarantee-count', new RegExp('is-' + c.state).test(cls) && !/guarantee-?missed/.test(cls), c.name + ': the dot class says ' + c.state + ': ' + cls);
          }
          if (c.name === 'a late session') note('guarantee-count', g.done === 2 && g.missed === 1, 'a session done after its week (day 5 in week 2) is not counted: ' + J(g));
          if (c.name === 'add-ons and week 0') note('guarantee-count', g.total === 19 && g.target === 17, 'an add-on and a week-0 day change neither the count nor the target: ' + J(g));
          if (c.name === 'a pause inside a week') note('guarantee-count', g.weeks.split(' ')[1] === '2/2po', 'week 2 is the paused one (a pause lengthens its window to days 14-23) and a session done on a paused day still counts in it: ' + J(g.weeks));
          if (c.name === 'inside a pause') note('guarantee-count', g.missed === 0, 'days inside a pause are never missed: ' + J(g));
          if (c.name === 'a repeat run') note('guarantee-count', !/missed|track|risk|guarantee/.test(r), 'a repeat run says only "done": ' + J(r));
          await ctx.close();
        }
        // the sheet of a run with a pause: its week is shown as paused, the others as they stand
        {
          const k = 20, { ctx, p } = await open(runProg(H, { k, pauses: [{ from: 16, days: 3 }] }), histOf(k, [[8, 1], [9, 2], [10, 5]]));
          await appUp(p); await row(p);
          await p.click('#home-guar'); await wait(500);
          const s = await p.evaluate(() => ({ title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, sub: (document.querySelector('.cs-hero .cs-sub') || {}).textContent,
            cells: Array.from(document.querySelectorAll('#gr-grid .gr-wk')).map(c => ({ n: c.dataset.n, paused: c.classList.contains('is-paused'), now: c.classList.contains('is-now'), cap: c.querySelector('small').textContent, marks: Array.from(c.querySelectorAll('.gr-m')).map(m => m.className.replace('gr-m is-', '')).join(','), label: c.getAttribute('aria-label') })),
            rules: Array.from(document.querySelectorAll('.gr-rules li')).map(l => l.textContent) }));
          note('guarantee-count', s.title === 'Your guarantee' && s.sub === '3 of 17 · on track', 'the sheet is titled Your guarantee and says "3 of 17 · on track": ' + J([s.title, s.sub]));
          note('guarantee-count', s.cells.length === 8 && s.cells[0].marks === 'done,done,done' && s.cells[1].marks === 'open,open' && s.cells[2].marks === 'open,open,open', 'eight weeks, one mark per main session, done or still open: ' + J(s.cells.map(c => c.marks)));
          note('guarantee-count', s.cells[1].paused && s.cells[1].cap === 'paused' && s.cells[1].now && !s.cells[0].paused && !s.cells[2].paused && /paused/.test(s.cells[1].label), 'the paused week shows as paused, and it is the one today is in: ' + J(s.cells[1]));
          note('guarantee-count', J(s.rules) === J(['Each week has 2 main sessions.', 'A session counts only in its own week.', 'One main session a day counts.', 'Extras never count, and never hurt.']), 'the four plain lines of the rule: ' + J(s.rules));
          await ctx.close();
        }
        // a missed week is drawn missed
        {
          const k = 34, { ctx, p } = await open(runProg(H, { k }), histOf(k, [[8, 1], [15, 1], [22, 1], [23, 2], [24, 4]]));
          await appUp(p); await row(p);
          await p.click('#home-guar'); await wait(500);
          const m = await p.evaluate(() => Array.from(document.querySelectorAll('#gr-grid .gr-wk')).map(c => Array.from(c.querySelectorAll('.gr-m')).map(x => x.className.replace('gr-m is-', '')).join(',')));
          note('guarantee-count', m[0] === 'done,missed,missed' && m[1] === 'done,missed' && m[2] === 'done,done,done' && m[3] === 'open,open,open' && m[4] === 'open,open', 'the sheet draws missed sessions of weeks that are over, and open ones after: ' + J(m));
          await ctx.close();
        }
      }
      // ═══ pause-sheet ═══
      {
        const k = 20, after = runProg(H, { k, pauses: [{ from: 20, days: 5 }] });
        const { ctx, p } = await open(runProg(H, { k }), histOf(k, [[8, 1]]), { init: initFor({ after }) });
        await appUp(p); await row(p);
        await p.click('#home-guar'); await wait(500);
        const pb = await txt(p, '#gr-pause');
        note('pause-sheet', pb === 'Pause · 0 of 2 used', 'a run that is going shows Pause · 0 of 2 used: ' + J(pb));
        await p.click('#gr-pause'); await wait(500);
        let s = await p.evaluate(() => ({ chips: Array.from(document.querySelectorAll('#gr-days .gr-day')).map(b => b.textContent), go: document.getElementById('gr-pause-go').textContent, dis: document.getElementById('gr-pause-go').disabled,
          tall: Array.from(document.querySelectorAll('#gr-days .gr-day')).every(b => b.getBoundingClientRect().height >= 44), title: (document.querySelector('.cs-hero .cs-name') || {}).textContent }));
        note('pause-sheet', s.chips.length === 14 && s.chips[0] === '1' && s.chips[13] === '14' && s.dis && s.tall && s.title === 'Pause', 'the choice is 1 to 14 days, big enough to hit, and nothing is chosen yet: ' + J([s.chips.length, s.dis, s.tall, s.title]));
        await p.click('#gr-days .gr-day[data-d="5"]'); await wait(150);
        s = await p.evaluate(() => ({ go: document.getElementById('gr-pause-go').textContent, dis: document.getElementById('gr-pause-go').disabled, on: document.querySelector('#gr-days .gr-day.on').textContent }));
        note('pause-sheet', s.on === '5' && !s.dis && s.go === 'Pause for 5 days', 'a choice enables the button and says the days: ' + J(s));
        await p.click('#gr-pause-go'); await wait(250);
        const t1 = await p.evaluate(() => document.getElementById('gr-pause-go').textContent);
        note('pause-sheet', t1 === 'Tap again to pause' && (await rpcLog(p)).length === 0, 'the first tap only arms it: ' + J([t1, await rpcLog(p)]));
        await reload(p, () => p.click('#gr-pause-go'));
        note('pause-sheet', J(await rpcLog(p)) === J([['course_pause', { p_days: 5 }]]), 'the second tap calls course_pause with p_days 5, once: ' + J(await rpcLog(p)));
        const ad = await p.evaluate(() => ({ pauses: courseRun().pauses.length, days: courseRun().pauses[0].days, plan: JSON.parse(localStorage.getItem('plancache') || '{}').data.run.pauses.length }));
        note('pause-sheet', ad.pauses === 1 && ad.days === 5 && ad.plan === 1, 'the returned programme is the plan now: ' + J(ad));
        await ctx.close();
      }
      {
        // limits: what is left of 14, hidden at 2 used, hidden at 14 days, hidden when not going
        const lim = async (name, o, want, hist) => {
          const { ctx, p } = await open(runProg(H, o), histOf(o.k, hist || [[8, 1]]));
          await appUp(p); await row(p);
          const has = await p.evaluate(() => !!document.getElementById('home-guar'));
          if (!has) { note('pause-sheet', want === null, name + ': no 85% row, so no way to Pause'); await ctx.close(); return; }
          await p.evaluate(() => openGuaranteeSheet()); await wait(450);   // by the function: between cycles (a run that is over) Home hides its days
          const btn = await txt(p, '#gr-pause');
          note('pause-sheet', btn === want.btn, name + ': the button reads ' + J(want.btn) + '; got ' + J(btn));
          if (want.chips) {
            await p.click('#gr-pause'); await wait(400);
            const chips = await p.evaluate(() => Array.from(document.querySelectorAll('#gr-days .gr-day')).map(b => +b.textContent));
            note('pause-sheet', chips.length === want.chips && chips[chips.length - 1] === want.chips, name + ': the choice stops at ' + want.chips + ' (what is left of 14): ' + J(chips));
          }
          await ctx.close();
        };
        await lim('one pause of 9 days', { k: 30, pauses: [{ from: 10, days: 9 }] }, { btn: 'Pause · 1 of 2 used', chips: 5 });
        await lim('two pauses', { k: 30, pauses: [{ from: 10, days: 2 }, { from: 14, days: 3 }] }, { btn: null });
        await lim('14 days used in one pause', { k: 30, pauses: [{ from: 10, days: 14 }] }, { btn: null });
        await lim('the run is over', { k: 80 }, { btn: null });
      }
      // ═══ revoke-wipes-app ═══
      {
        const k = 20;
        const { ctx, p } = await open(runProg(H, { k }), histOf(k, [[8, 1]]));
        await appUp(p);
        const pre = await p.evaluate(async () => { await coffPut(ATHLETE_ID + '/meta', { at: new Date().toISOString(), keys: [], done: true }); localStorage.setItem('aa_login_course', '1');
          const cfg = JSON.parse(localStorage.getItem('__stubcfg')); cfg.refuse = ['get_program']; localStorage.setItem('__stubcfg', JSON.stringify(cfg));
          return { plan: !!localStorage.getItem('plancache'), db: (await indexedDB.databases()).map(d => d.name).indexOf('aap-course') >= 0 }; });
        note('revoke-wipes-app', pre.plan && pre.db, 'before the refusal the phone holds the plan copy and the course database: ' + J(pre));
        await p.reload();
        await p.waitForFunction(() => document.getElementById('signin-screen').classList.contains('visible'), null, { timeout: 20000 });
        await wait(1500);
        const post = await p.evaluate(async () => ({ err: (document.getElementById('si-err') || {}).hidden === false ? document.getElementById('si-err').textContent : null, plan: localStorage.getItem('plancache'), athlete: localStorage.getItem('aa_athlete_id'),
          db: (await indexedDB.databases()).map(d => d.name).indexOf('aap-course') >= 0, errScreen: document.getElementById('error-screen').classList.contains('visible'), calls: (window.__STUB.calls || []).slice() }));
        note('revoke-wipes-app', post.plan === null, 'the phone\'s plan copy is gone: ' + J(post.plan && post.plan.slice(0, 40)));
        note('revoke-wipes-app', post.db === false, 'the course\'s offline copy (IndexedDB aap-course) is gone: ' + J(post.db));
        note('revoke-wipes-app', post.err === "This account has no access to the course. Message Amir on WhatsApp if you think that's wrong." && !post.errScreen, 'the sign-in screen says there is no access: ' + J([post.err, post.errScreen]));
        note('revoke-wipes-app', post.calls.indexOf('auth:signOut') >= 0 && post.athlete === null, 'the account is signed out on this phone: ' + J([post.calls.filter(c => /auth/.test(c)), post.athlete]));
        await ctx.close();
      }
      {
        // an athlete's refusal keeps the old screen and its words
        const { ctx, p } = await open(H.fixture(), [], {});
        await appUp(p);
        await p.evaluate(() => { const cfg = JSON.parse(localStorage.getItem('__stubcfg')); cfg.refuse = ['get_program']; localStorage.setItem('__stubcfg', JSON.stringify(cfg)); });
        await p.reload();
        await p.waitForFunction(() => document.getElementById('error-screen').classList.contains('visible') || document.getElementById('signin-screen').classList.contains('visible'), null, { timeout: 20000 });
        const o = await p.evaluate(() => ({ err: document.getElementById('error-screen').classList.contains('visible'), msg: (document.getElementById('error-msg') || {}).textContent, signin: document.getElementById('signin-screen').classList.contains('visible') }));
        note('revoke-wipes-app', o.err && !o.signin && /isn't accepted any more/.test(o.msg) && !/no access to the course/.test(o.msg), 'an athlete\'s refusal is the old "Plan not available" screen, not the course line: ' + J(o));
        await ctx.close();
      }
      // ═══ guarantee-dormant ═══
      {
        const none = p => p.evaluate(async () => { goTo('home'); await new Promise(r => setTimeout(r, 300));
          return { row: !!document.getElementById('home-guar'), before: !!document.getElementById('home-before'), run: courseRun(), state: courseRunState(), days: document.querySelectorAll('#home-overview .dc-row, #home-overview .dc-hero').length }; });
        {
          const { ctx, p } = await open(H.fixture(), [], {});
          await appUp(p);
          const o = await none(p);
          note('guarantee-dormant', !o.row && !o.before && o.run === null && o.state === 'none' && o.days > 0, 'a 1:1 athlete: no row, no line, the days as before: ' + J(o));
          await ctx.close();
        }
        {
          // a programme with a run but no start page is not the course edition
          const { ctx, p } = await open(runProg(H, { k: null, noStart: true }), [], {});
          await appUp(p);
          const o = await none(p);
          note('guarantee-dormant', !o.row && !o.before && o.run === null && o.days > 0, 'a programme with a run and no start page is not the course edition: ' + J(o));
          await ctx.close();
        }
        {
          // the sample-athlete demo, a started and a not-started run in its programme
          for (const k of [null, 20]) {
            const { ctx, p } = await open(H.fixture(), [], { query: '?client=demo', stub: { demo: runProg(H, { k }), library: H.library() } });
            await appUp(p);
            const o = await none(p);
            note('guarantee-dormant', !o.row && !o.before && o.run === null && o.state === 'none', '?client=demo (run ' + (k == null ? 'not started' : 'started') + '): none of it: ' + J(o));
            await ctx.close();
          }
        }
        {
          // the course demo (program.html?course=demo): its payload may carry a run, nothing shows
          const P = runProg(H, { k: null });
          P.athlete = { id: 'course-demo', firstName: 'Demo', lastName: '', version: 'adult' };
          P.demo = { weeks: [1], tests: [], lessons: [], missing: [], open: { weeks: 1, lessons: 0, tests: 0 }, total: { weeks: 8, lessons: 0, tests: 0 }, cycleWeeks: [1, 4, 4], openCycle: 1, openWeek: 1 };
          P.ready = true;
          const init = "(function(){ var c = window.supabase && window.supabase.createClient && window.supabase.createClient(); if (!c) return; var o = c.rpc; c.rpc = function (n, p) { if (n === 'course_demo') return Promise.resolve({ data: " + J(P) + ", error: null }); return o.apply(c, arguments); }; })();";
          const { ctx, p } = await open(H.fixture(), [], { query: '?course=demo', init });
          await appUp(p);
          const o = await none(p);
          note('guarantee-dormant', !o.row && !o.before && o.run === null && o.state === 'none', '?course=demo (the payload carries a run): none of it: ' + J(o));
          await ctx.close();
        }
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

const NAMES = ['buyer-signin', 'start-run', 'guarantee-count', 'pause-sheet', 'revoke-wipes-app', 'guarantee-dormant'];
const CHECKS9 = {};
NAMES.forEach(n => { CHECKS9[n] = check(n); });
module.exports = { CHECKS9, runProg };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS9[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 4000) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
