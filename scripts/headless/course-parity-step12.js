// The course move's step-12 parity checks (docs/record/COURSE-MOVE-PLAN.md, step 12, part A; course/parity.json): the rows whose check was never written.
// course-parity.js merges CHECKS12 into its registry. A check here either runs one existing test file and demands its key facts (viaTest), or is a fact the
// athlete would see, proved on made-up programmes (nothing here is real athlete data). One browser serves every browser check; requiring this file launches nothing.
// A check that finds a function genuinely missing in program.html FAILS and says what is missing; it is never made green by loosening it.
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step12.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const wait = ms => new Promise(r => setTimeout(r, ms));
const J = x => JSON.stringify(x);
const { prog, startContent } = require('./course-parity-step4.js');
const { testsContent } = require('./course-parity-step5.js');
const { learnFixture } = require('./course-parity-step6.js');

// ── a test file as a check: it must exit 0, have no FAIL line, and show a PASS line for every fact asked for ──
function viaTest(file, musts) {
  return async () => {
    const r = cp.spawnSync(process.execPath, [file], { cwd: ROOT, env: process.env, encoding: 'utf8', timeout: 5 * 60 * 1000, maxBuffer: 64 << 20 });
    const lines = (String(r.stdout || '') + '\n' + String(r.stderr || '')).split(/\r?\n/);
    const fails = lines.filter(l => /^FAIL /.test(l)).slice(0, 3);
    const miss = musts.filter(([re]) => !lines.some(l => /^PASS /.test(l) && re.test(l))).map(m => m[1]);
    const ok = r.status === 0 && !fails.length && !miss.length;
    return { pass: ok, detail: ok ? `ok, ${file} passes and shows: ${musts.map(m => m[1]).join('; ')}` : `${file}: exit ${r.status}${fails.length ? '; ' + fails.join(' | ') : ''}${miss.length ? '; no passing line for: ' + miss.join('; ') : ''}` };
  };
}

// ── made-up programmes ──
const loc = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const liftOf = d => { for (const b of d.blocks) for (const e of b.exercises) if (e.name === 'Barbell Back Squat') return e; return null; };
// Four blocks of four weeks. Day 1 is Gym A (a test variant in week 4 of every block, 5RM for adults and 8RM under 16), day 2 Court B, day 3 an add-on,
// day 4 only in weeks 3-4 and day 5 only in week 1. o.idx: the block today is in; o.d: days into that block.
function blocks(H, o) {
  o = o || {};
  const P = prog(H, o.version || 'adult');
  P.athlete.version = o.version || 'adult';
  const base = JSON.parse(JSON.stringify(P.workouts.days[0]));
  const mk = (id, title, weeks, extra) => Object.assign(JSON.parse(JSON.stringify(base)), { id, title, focusTag: title, weeks, place: 'gym', minutes: 45 }, extra || {});
  const idx = o.idx || 0, k = 28 * idx + (o.d == null ? 14 : o.d);
  const B = [['Build', 'Move well, then add load', 'bedrock'], ['Develop', 'Get stronger on the big lifts', 'iron'], ['Perform', 'Turn strength into speed', 'voltage'], ['Peak', 'Sharpen for match play', 'peak']];
  P.cycles = B.map(([name, goal, art], i) => {
    const a = mk(1, 'Gym A', [1, 2, 3]); liftOf(a).rx.weeks = { '2': { reps: 5, rpe: 8 }, '3': { reps: 4, rpe: 9 } };
    const t5 = mk(1, 'Gym A', [4], { versions: ['adult'] }); liftOf(t5).test = '5RM';
    const t8 = mk(1, 'Gym A', [4], { versions: ['u16'] }); liftOf(t8).test = '8RM';
    return { num: i + 1, name, weeks: 'Weeks ' + (i * 4 + 1) + '-' + (i * 4 + 4), tagline: goal, focuses: [goal], art,
      days: [a, t5, t8, mk(2, 'Court B', [1, 2, 3, 4], { place: 'court' }), mk(4, 'Third session', [3, 4]), mk(5, 'First week', [1]), mk(3, 'Easy ride', [1, 2, 3, 4], { optional: true, forWhom: 'For a free afternoon' })],
      startDate: loc(28 * i - k), endDate: loc(28 * i + 27 - k) };
  });
  P.cycles[0].weekNotes = { '3': { title: 'Heavy week', text: 'Keep two reps in the tank.' } };
  P.currentCycleIndex = idx;
  P.workouts.days = JSON.parse(JSON.stringify(P.cycles[idx].days));
  P.learn = learnFixture();
  P.tests = testsContent();
  const sc = Object.assign({}, P.tests.list[0], { id: 'strength-check', name: 'Strength Check', optional: true });
  P.tests.list.push(sc);
  return P;
}

const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
const BEEP_INIT = "window.__beeps = []; window.__vib = []; function AC() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }"
  + " AC.prototype.resume = function () { return Promise.resolve(); };"
  + " AC.prototype.createOscillator = function () { var o = { frequency: { value: 0 }, connect: function () {}, stop: function () {}, start: function () { window.__beeps.push(o.frequency.value); } }; return o; };"
  + " AC.prototype.createGain = function () { return { gain: { setValueAtTime: function () {}, exponentialRampToValueAtTime: function () {} }, connect: function () {} }; };"
  + " window.AudioContext = AC; window.webkitAudioContext = AC; navigator.vibrate = function (p) { window.__vib.push(p); return true; };";
const SPINE_RPC = fa => "(function(){ var c = window.supabase && window.supabase.createClient && window.supabase.createClient(); if (!c) return; var o = c.rpc;"
  + " c.rpc = function (n) { if (n === 'get_exercises' || n === 'get_exercises_fa') { if (localStorage.getItem('__spineoff') === '1') return Promise.resolve({ data: null, error: { message: 'Failed to fetch' } });"
  + " return Promise.resolve({ data: n === 'get_exercises' ? JSON.parse(localStorage.getItem('__spineen')) : " + J(fa) + ", error: null }); } return o.apply(c, arguments); }; })();";
const SIGNIN_INIT = cfg => "(function(){ var C = " + J(cfg) + "; var c = window.supabase && window.supabase.createClient && window.supabase.createClient(); if (!c) return;"
  + " c.auth.signInWithPassword = function (x) { var a = JSON.parse(localStorage.getItem('__emails') || '[]'); a.push([x.email, x.password]); localStorage.setItem('__emails', JSON.stringify(a));"
  + " if (C.net) return Promise.resolve({ error: { message: 'Failed to fetch' } }); var ok = C.ok && C.ok[0] === x.email && C.ok[1] === x.password;"
  + " return Promise.resolve(ok ? { error: null, data: {} } : { error: { message: 'Invalid login credentials' } }); };"
  + " if (C.last) localStorage.setItem('aa_last_user', C.last);"
  + " window.PasswordCredential = function (o) { this.id = o.id; this.password = o.password; };"
  + " try { Object.defineProperty(navigator, 'credentials', { configurable: true, value: { store: function (cr) { localStorage.setItem('__cred', JSON.stringify([cr.id, cr.password])); return Promise.resolve(cr); } } }); } catch (e) {} })();";

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const open = (P, extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], prog: P, stub: { library: H.library() } }, extra));
    const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    const sheetOn = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!(o && o.classList.contains('visible')); });
    const section = async (keys, fn) => { try { await fn(); } catch (e) { keys.forEach(k => note(k, false, 'the check crashed: ' + String(e.message || e).split('\n')[0].slice(0, 160))); } };
    try {
      // ═══ nav-reach (START-10): every course section within two taps of the tab bar ═══
      await section(['nav-reach'], async () => {
        const P = blocks(H, { idx: 0, d: 21 });
        const tab = async (p, t) => { await p.click('#global-tabs .nav-item[data-tab="' + t + '"]'); await wait(600); };
        const fresh = async () => { const o = await open(P); await o.p.evaluate(() => goTo('home')); await wait(300); return o; };
        let o = await fresh();
        await tab(o.p, 'plan');
        let n = await o.p.evaluate(() => document.querySelectorAll('#road-wrap .road-row').length);
        note('nav-reach', n === 4, 'Programme: one tap on Progress shows the road of ' + n + ' blocks');
        await o.ctx.close();
        o = await fresh(); await tab(o.p, 'workouts'); await o.p.click('#lib-tab-exercises'); await wait(600);
        n = await o.p.evaluate(() => { const h = document.getElementById('lib-exercises'); return !h.hidden && document.querySelectorAll('#lib-exercises .xl-row').length; });
        note('nav-reach', n > 0, 'Exercises: Library, then Exercises (two taps): ' + n + ' rows');
        await o.ctx.close();
        o = await fresh(); await tab(o.p, 'workouts'); await o.p.click('#lib-tab-playbook'); await wait(700);
        n = await o.p.evaluate(() => document.querySelectorAll('#pb-course .lz-row').length);
        note('nav-reach', n > 0, 'Learn: Library, then Playbook (two taps), Your course shows ' + n + ' lessons');
        await o.ctx.close();
        o = await fresh(); await tab(o.p, 'notes'); await o.p.click('#hb-start'); await wait(500);
        note('nav-reach', (await sheetOn(o.p)) && /Court Ready/.test(await txt(o.p, '#hist-overlay .cs-name') || ''), 'Start: Coach tab, then Start page (two taps) opens the start page');
        await o.ctx.close();
        o = await fresh(); await tab(o.p, 'notes'); await o.p.click('#hb-tests'); await wait(500);
        n = await o.p.evaluate(() => document.querySelectorAll('#hist-overlay .ts-row').length);
        note('nav-reach', (await sheetOn(o.p)) && n >= 5, 'Tests: Coach tab, then Tests (two taps) lists ' + n + ' tests');
        await o.ctx.close();
      });

      // ═══ weekly-doses extra (PLAN-01): days that belong to some weeks only ═══
      await section(['weekly-doses'], async () => {
        const want = { 0: [['First week'], ['Third session']], 14: [['Third session'], ['First week']], 21: [['Third session'], []] };
        for (const d of [0, 14, 21]) {
          const { ctx, p } = await open(blocks(H, { idx: 0, d }));
          const t = await p.evaluate(() => (DATA.workouts.days || []).map(x => x.title));
          const [yes, no] = d === 0 ? [['First week'], ['Third session']] : [['Third session'], d === 14 ? ['First week'] : ['First week']];
          note('weekly-doses', yes.every(x => t.includes(x)) && no.every(x => !t.includes(x)), `week ${Math.floor(d / 7) + 1}: ${J(t)}`);
          await ctx.close();
        }
      });

      // ═══ road-weeks (PLAN-02) ═══
      await section(['road-weeks'], async () => {
        const P = blocks(H, { idx: 0, d: 14 });
        const { ctx, p } = await open(P);
        await p.evaluate(() => goTo('plan')); await wait(600);
        const r = await p.evaluate(() => ({
          rows: [...document.querySelectorAll('#road-wrap .road-row')].map(x => ({ name: (x.querySelector('.road-nm') || {}).textContent, goal: !!x.querySelector('.road-tagline'), tiles: x.querySelectorAll('.wk-tile').length, tests: [...x.querySelectorAll('.wk-tile.is-test')].map(t => t.dataset.wk).join() })),
          cover: (document.querySelector('.cyc-img') || {}).src || '', urls: DATA.cycles.map(c => cycleArtUrl(c)) }));
        note('road-weeks', r.rows.length === 4 && r.rows.every(x => x.name && x.goal), 'four blocks, each with its name and goal line: ' + J(r.rows.map(x => [x.name, x.goal])));
        note('road-weeks', r.rows.reduce((t, x) => t + x.tiles, 0) === 16 && r.rows.every(x => x.tiles === 4), 'sixteen week tiles, four a block: ' + J(r.rows.map(x => x.tiles)));
        note('road-weeks', r.rows.every(x => x.tests === '4'), 'the test week (4) of every block is the one captioned test: ' + J(r.rows.map(x => x.tests)));
        const codes = await p.evaluate(async us => Promise.all(us.map(u => fetch(u).then(x => x.status))), r.urls);
        note('road-weeks', new Set(r.urls).size === 4 && codes.every(c => c === 200) && r.cover.endsWith(r.urls[0].split('/').pop()), 'each block has its own picture file that is served, and the This cycle cover draws the current block\'s: ' + J([r.urls.map(u => u.split('/').pop()), codes]));
        const opened = await p.evaluate(async () => { let ok = 0; const ts = [...document.querySelectorAll('#road-wrap .wk-tile')]; for (const t of ts) { t.click(); const o = document.getElementById('hist-overlay'); if (o.classList.contains('visible') && o.querySelector('.wk-hero')) ok++; closeHistorySheet(); } return [ok, ts.length]; });
        note('road-weeks', opened[0] === 16 && opened[1] === 16, 'every one of the 16 weeks opens its page: ' + J(opened));
        await ctx.close();
      });

      // ═══ week-page (PLAN-03) ═══
      await section(['week-page'], async () => {
        const { ctx, p } = await open(blocks(H, { idx: 0, d: 14 }));
        await p.evaluate(() => openWeekSheet(0, 3)); await wait(500);
        const w = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const h = m.querySelector('.wk-hero');
          return { eb: h && h.querySelector('.ax-eyebrow').textContent.replace(/\s+/g, ' ').trim(), title: h && h.querySelector('.ax-name').textContent, say: (h.querySelector('.ax-say') || {}).textContent, sig: !!h.querySelector('.ax-sig'),
            pic: !!m.querySelector('img:not(.wn-av img)') || /url\(/.test(getComputedStyle(h).backgroundImage),
            days: [...m.querySelectorAll('.wk-day')].map(d => ({ n: d.querySelector('.wk-dn span').textContent, opt: !!d.querySelector('.wk-opt'), doses: d.querySelectorAll('.wk-xd').length })) }; });
        note('week-page', /Week 3/.test(w.eb) && w.title === 'Heavy week', 'the week\'s title: ' + J([w.eb, w.title]));
        note('week-page', /two reps/.test(w.say) && w.sig, 'Amir\'s note for the week, signed: ' + J([w.say, w.sig]));
        const core = w.days.filter(d => !d.opt), add = w.days.filter(d => d.opt), order = w.days.map(d => d.opt);
        note('week-page', core.length === 3 && add.length === 1 && order.join() === 'false,false,false,true', 'three core sessions, then the add-on: ' + J(w.days.map(d => d.n + (d.opt ? ' (optional)' : ''))));
        note('week-page', w.days.every(d => d.doses > 0), 'each session lists its doses');
        note('week-page', w.pic, 'the block\'s picture on the week page: ' + (w.pic ? 'drawn' : 'MISSING: the week page is a green header with no picture (openWeekSheet draws none; the block picture is only on the This cycle cover)'));
        await ctx.close();
      });

      // ═══ day-block-titles (SESS-03) ═══
      await section(['day-block-titles'], async () => {
        const P = H.fixture(); P.workouts.days[0].blocks[1].slot = 'P1'; P.workouts.days[0].blocks[2].slot = 'L2';
        const { ctx, p } = await open(P);
        await p.evaluate(() => openDayView('1')); await wait(500);
        const d = await p.evaluate(() => { const root = document.querySelector('#day-view .day-content.active'); const seq = [...root.querySelectorAll('.section-header-prog, .checklist-item')]; const g = []; seq.forEach(e => { if (e.classList.contains('section-header-prog')) g.push({ t: e.textContent.replace(/[^\p{L}\p{N}\- ]/gu, '').trim(), n: 0 }); else if (g.length) g[g.length - 1].n++; }); return { g, txt: root.innerText }; });
        note('day-block-titles', J(d.g.map(x => x.t)) === J(['Warm-Up', 'Strength', 'Core']), 'the groups carry the block titles in order: ' + J(d.g));
        note('day-block-titles', J(d.g.map(x => x.n)) === J([1, 3, 3]), 'each title heads its own exercises: ' + J(d.g.map(x => x.n)));
        note('day-block-titles', !/\bP1\b|\bL2\b/.test(d.txt), 'the slot code (P1, L2) is not drawn: the title carries the meaning');
        await ctx.close();
      });

      // ═══ rest-beep (STEP-01) ═══
      await section(['rest-beep'], async () => {
        for (const sound of [true, false]) {
          const { ctx, p } = await open(H.fixture(), { init: BEEP_INIT + (sound ? '' : " localStorage.setItem('rest_sound', '0');") });
          await p.evaluate(() => openDayView('1')); await wait(400);
          await p.evaluate(() => { window.__done = 0; openTimerAuto(30, 'Box Jump', () => { window.__done++; }, null); }); await wait(300);
          await p.evaluate(() => { timerEndsAt = Date.now() + 500; }); await wait(900);
          const r = await p.evaluate(() => ({ beeps: window.__beeps.slice(), vib: window.__vib.slice(), go: document.getElementById('timerDisplay').textContent }));
          await wait(1500);
          const done = await p.evaluate(() => window.__done);
          note('rest-beep', r.go === 'GO!', 'at zero the timer says GO!' + (sound ? '' : ' (sound off)'));
          note('rest-beep', sound ? J(r.beeps) === '[880,1320]' : r.beeps.length === 0, (sound ? 'two beeps at the end of rest: ' : 'sound off: no beep: ') + J(r.beeps));
          note('rest-beep', J(r.vib.filter(v => Array.isArray(v) && v.length === 3)) === '[[280,120,280]]', 'a buzz at the end of rest (kept when the sound is off): ' + J(r.vib));
          note('rest-beep', done === 1, 'the next set starts by itself: the rest\'s own hand-on ran once: ' + done);
          await ctx.close();
        }
      });

      // ═══ about-in-plan-weeks (EXER-03) ═══
      await section(['about-in-plan-weeks'], async () => {
        const { ctx, p } = await open(blocks(H, { idx: 0, d: 14 }));
        await p.evaluate(() => openExerciseSheet('barbell-back-squat', null, true)); await wait(600);
        const r = await p.evaluate(() => { const rows = [...document.querySelectorAll('#hist-overlay .ax-ip-day')]; return rows.map(x => ({ t: x.textContent.replace(/\s+/g, ' ').trim(), link: !!x.closest('button, a') || !!x.querySelector('button, a') || x.tagName === 'BUTTON' })); });
        const weeks = [1, 2, 3, 4].filter(w => r.some(x => new RegExp('Week ' + w + '\\b').test(x.t)));
        note('about-in-plan-weeks', weeks.length === 4, 'the About sheet\'s In my plan names every week of the course that uses the lift: ' + (weeks.length === 4 ? 'yes' : 'MISSING: it lists only the days of this week, with no week names; seen: ' + J(r.map(x => x.t))));
        note('about-in-plan-weeks', r.length > 0 && r.every(x => x.link), 'each entry is a link: ' + J(r.map(x => x.link)));
        await ctx.close();
      });

      // ═══ spine-fa-offline (EXER-05) ═══
      await section(['spine-fa-offline'], async () => {
        const FA = [{ id: 'barbell-back-squat', steps: ['میله را روی کتف بگذارید.', 'بنشینید.', 'بلند شوید.'], cues: { good: ['قبل از برداشتن سفت کنید'], bad: ['لگن زودتر بالا نرود'] }, purpose: 'قدرت پا.', tennis: 'شروع سریع از خط.' }];
        const { ctx, p } = await open(H.fixture(), { init: FARSI + " localStorage.setItem('__spineen', " + J(J(H.SPINE)) + ");" + SPINE_RPC(FA), spine: [] });
        await wait(1500);
        const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('spinecache_fa') || 'null'));
        note('spine-fa-offline', Array.isArray(kept) && kept.length === 1 && kept[0].id === 'barbell-back-squat', 'online, the Farsi texts are saved on the phone (spinecache_fa)');
        await p.evaluate(() => localStorage.setItem('__spineoff', '1'));
        await p.reload({ waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
        await wait(800);
        await p.evaluate(() => openExerciseSheet('barbell-back-squat', null, true)); await wait(600);
        const t = await p.evaluate(() => document.querySelector('#hist-overlay').innerText);
        note('spine-fa-offline', /میله را روی کتف/.test(t) && /بنشینید/.test(t), 'offline, the steps read in Farsi');
        note('spine-fa-offline', /قبل از برداشتن سفت کنید/.test(t) && /لگن زودتر/.test(t), 'offline, the cues read in Farsi');
        note('spine-fa-offline', /قدرت پا/.test(t), 'offline, the purpose reads in Farsi');
        note('spine-fa-offline', /شروع سریع از خط/.test(t), 'offline, the On court line reads in Farsi');
        note('spine-fa-offline', await p.evaluate(() => !!document.querySelector('#hist-overlay iframe, #hist-overlay .video-wrap, #hist-overlay [class*=video]')), 'the video stays');
        await ctx.close();
      });

      // ═══ strength-check-weeks (TEST-07) ═══
      await section(['strength-check-weeks'], async () => {
        const grid = (p) => p.evaluate(() => [0, 1, 2, 3].map(ci => [1, 2, 3, 4].map(wk => { const ds = weekDaysMemo(ci, wk) || []; const a = ds.find(d => d.title === 'Gym A'); let lab = ''; if (a) a.blocks.forEach(b => b.exercises.forEach(e => { const s = exTestSpec(e); if (s) lab = s.label; })); return { t: weekHasTest(ds), gymA: !!a, lab }; })));
        for (const [version, label] of [['adult', '5RM'], ['u16', '8RM']]) {
          const { ctx, p } = await open(blocks(H, { idx: 0, d: 14, version }));
          const g = await grid(p);
          const flat = g.map(r => r.map(c => (c.t ? 'T' : '-') + (c.gymA ? 'A' : '-') + c.lab).join(' '));
          note('strength-check-weeks', g.every(r => r.every((c, i) => c.t === (i === 3) && c.gymA && c.lab === (i === 3 ? label : ''))), `${version}: the ${label} sits in Gym A of weeks 4, 8, 12, 16 only: ${J(flat)}`);
          if (version === 'adult') {
            const tile = await p.evaluate(() => { goTo('plan'); const t = document.querySelector('#road-wrap .road-row[data-cycle="1"] .wk-tile[data-wk="4"]'); return t && t.className + '|' + t.textContent; });
            note('strength-check-weeks', /is-test/.test(tile || '') && /test/.test(tile || ''), 'week 4 is captioned test on the road: ' + tile);
          }
          await ctx.close();
        }
        const { ctx, p } = await open(blocks(H, { idx: 0, d: 21 }));
        await p.evaluate(() => openDayView('1')); await wait(500);
        await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); })()`); await wait(400);
        const link = await p.evaluate(() => { const b = document.querySelector('#day-view .tg-link'); if (!b) return null; b.click(); return b.textContent; });
        await wait(500);
        note('strength-check-weeks', link === 'How this test works' && /Strength Check/.test(await txt(p, '#hist-overlay') || ''), 'the flagged card links to the strength check\'s guide: ' + J(link));
        await ctx.close();
      });

      // ═══ guide-course-rows (TOUR-02) ═══
      await section(['guide-course-rows'], async () => {
        const { ctx, p } = await open(blocks(H, { idx: 0, d: 14 }));
        await p.evaluate(() => openHelp()); await wait(500);
        const g = await p.evaluate(() => document.querySelector('#hist-overlay').innerText);
        const topics = [['the version switch', /(switch|change).{0,40}version|version.{0,40}(switch|change)|under 16 version/i], ['step by step', /Guided|step by step/i], ['the warm-up timer', /warm-?up timer|timer.{0,30}warm-?up/i],
          ['exercise search', /search (the )?exercises|exercise search|search box/i], ['the calculator', /calculator/i], ['the Yo-Yo sound', /yo-?yo/i], ['printing the results', /print/i], ['what works offline', /offline|no signal|without (a )?signal/i]];
        const miss = topics.filter(t => !t[1].test(g)).map(t => t[0]);
        note('guide-course-rows', !miss.length, miss.length ? 'MISSING from the guide of a course buyer: ' + miss.join(', ') : 'every course row is in the guide');
        note('guide-course-rows', /Show me the tour again/.test(g), 'the replay button is in the guide');
        await ctx.close();
      });

      // ═══ signin-details (ACCT-01) ═══
      await section(['signin-details'], async () => {
        const go = async (cfg, run) => {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'block' });
          await ctx.route('**/*', r => { const u = r.request().url(); if (/\/assets\/js\/supabase-[\d.]+\.js/.test(u)) return r.abort(); return u.startsWith(H.BASE + '/') ? r.continue() : r.abort(); });
          await ctx.addInitScript({ content: "try { localStorage.setItem('__stubcfg', JSON.stringify({ mode: 'online', session: null })); } catch (e) {}" });
          await ctx.addInitScript({ content: H.STUB });
          await ctx.addInitScript({ content: SIGNIN_INIT(cfg) });
          const p = await ctx.newPage();
          await p.goto(H.BASE + '/program.html', { waitUntil: 'domcontentloaded' });
          await p.waitForSelector('#signin-screen.visible', { timeout: 15000 });
          try { return await run(p); } finally { await ctx.close(); }
        };
        const calls = p => p.evaluate(() => JSON.parse(localStorage.getItem('__emails') || '[]'));
        const base = await go({ last: 'ana' }, async p => p.evaluate(() => ({ at: document.getElementById('signin-screen').classList.contains('visible') && document.getElementById('loading').classList.contains('hidden'), user: document.getElementById('si-user').value,
          a: [document.getElementById('si-user').autocomplete, document.getElementById('si-user').name, document.getElementById('si-pass').autocomplete, document.getElementById('si-pass').name, document.getElementById('signin-form').autocomplete] })));
        note('signin-details', base.at, 'the sign-in shows at once');
        note('signin-details', base.user === 'ana', 'the last username is filled: ' + base.user);
        note('signin-details', J(base.a) === J(['username', 'username', 'current-password', 'password', 'on']), 'the phone\'s password manager finds the fields: ' + J(base.a));
        const eye = await go({}, async p => { const f = () => p.evaluate(() => [document.getElementById('si-pass').type, document.getElementById('si-eye').getAttribute('aria-pressed')]); const a = await f(); await p.click('#si-eye'); const b = await f(); await p.click('#si-eye'); return [a, b, await f()]; });
        note('signin-details', J(eye) === J([['password', 'false'], ['text', 'true'], ['password', 'false']]), 'the reveal eye: ' + J(eye));
        const auto = await go({}, async p => { await p.evaluate(() => { document.getElementById('si-user').value = 'filled'; document.getElementById('si-pass').value = 'secret'; }); await wait(1200); const a = (await calls(p)).length; await wait(2500); return [a, (await calls(p)).length, await p.evaluate(() => !document.getElementById('si-err').hidden)]; });
        note('signin-details', auto[0] === 2 && auto[1] === 2 && auto[2], 'filled by the password manager it submits once (athlete then course address), shows the error and never retries: ' + J(auto));
        const typed = await go({}, async p => { await p.type('#si-user', 'ana'); await p.type('#si-pass', 'pw'); await wait(1200); return (await calls(p)).length; });
        note('signin-details', typed === 0, 'typed by hand it waits for the tap: ' + typed + ' calls');
        const fold = await go({}, async p => { await p.fill('#si-user', '۱۲۳'); await p.fill('#si-pass', '۱۲۳۴'); await p.click('#si-go'); await wait(1500); return calls(p); });
        const f = fold.map(x => x[0].split('@')[0] + ':' + x[1]);
        note('signin-details', J(f.slice(0, 4)) === J(['athlete.123:۱۲۳۴', 'tps.123:۱۲۳۴', 'athlete.123:1234', 'tps.123:1234']), 'Farsi digits are folded in the username; the password is tried as typed, then folded: ' + J(f));
        const win = await go({ ok: ['athlete.ana@amirardekani.com', 'Pw-1'] }, async p => { await p.type('#si-user', 'Ana'); await p.type('#si-pass', 'Pw-1'); await p.click('#si-go'); await wait(1500); return p.evaluate(() => ({ last: localStorage.getItem('aa_last_user'), cred: localStorage.getItem('__cred') })); });
        note('signin-details', win.last === 'ana' && win.cred === J(['ana', 'Pw-1']), 'after success the username is remembered and the phone is asked to save the login: ' + J(win));
        const bad = await go({ ok: ['x', 'y'] }, async p => { await p.type('#si-user', 'ana'); await p.type('#si-pass', 'nope'); await p.click('#si-go'); await wait(900); return txt(p, '#si-err'); });
        note('signin-details', bad === 'That username or password is not right. Check the message Amir sent you.', 'a wrong login says so plainly: ' + J(bad));
        const net = await go({ net: true }, async p => { await p.type('#si-user', 'ana'); await p.type('#si-pass', 'pw'); await p.click('#si-go'); await wait(900); return txt(p, '#si-err'); });
        note('signin-details', net === 'Could not sign in just now. Check your connection and try again.', 'no internet says so: ' + J(net));
        note('signin-details', true, 'the "no access" line is ACCT-03\'s (revoke-wipes-app, step 9)');
      });

      // ═══ tour extras (TOUR-01): runs once, and a deep link ═══
      await section(['tour'], async () => {
        const day = 86400000, ymd = d => new Date(d).toISOString().slice(0, 10);
        const P = H.fixture(); P.currentCycleIndex = 0; P.cycles.forEach((c, i) => { c.startDate = ymd(Date.now() - 10 * day + i * 35 * day); c.endDate = ymd(Date.now() + 24 * day + i * 35 * day); });
        let o = await open(P, { fresh: true }); await o.p.evaluate(() => goTo('home')); await wait(600);
        note('tour', await o.p.evaluate(() => !!document.getElementById('onbHint')), 'a first-timer sees the tour on Home');
        await o.p.evaluate(() => { const k = ATHLETE_ID + '_onb'; const s = {}; ONB_TOUR.concat(Object.keys(ONB_TABS).map(x => ONB_TABS[x])).forEach(x => { s[x] = 1; }); localStorage.setItem(k, JSON.stringify(s)); });
        await o.p.reload({ waitUntil: 'domcontentloaded' }); await o.p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await wait(800);
        note('tour', await o.p.evaluate(() => !document.getElementById('onbHint') && !document.querySelector('.tour-ring')), 'once done it never comes back on a reopen');
        await o.ctx.close();
        const C = blocks(H, { idx: 0, d: 14 });
        o = await open(C, { fresh: true, query: '#start/howto' }); await wait(2500);
        note('tour', (await sheetOn(o.p)) && await o.p.evaluate(() => !document.getElementById('onbHint')), 'arriving by a deep link (#start/howto) opens the page asked for with no tour tile over it');
        await o.ctx.close();
      });

      // ═══ course-art (LOOK-10) ═══
      await section(['course-art'], async () => {
        const files = fs.readdirSync(path.join(ROOT, 'assets', 'tps')).filter(f => /\.webp$/.test(f));
        const code = ['program.html', 'sw.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + fs.readdirSync(path.join(ROOT, 'assets', 'js')).filter(f => /\.js$/.test(f)).map(f => fs.readFileSync(path.join(ROOT, 'assets', 'js', f), 'utf8')).join('\n');
        const used = files.filter(f => code.includes(f) || code.includes(f.replace(/\.webp$/, '')));
        note('course-art', files.length === 43 && used.length === 43, `the course's ${files.length} pictures are all used by the app: ${used.length} are (the rest are in assets/tps but nothing draws them; unused: ${files.filter(f => !used.includes(f)).slice(0, 6).join(', ')}...)`);
        const { ctx, p } = await open(blocks(H, { idx: 0, d: 14 }));
        const pic = async (sel, fn) => { await p.evaluate(fn); await wait(500); return p.evaluate(s => { const i = document.querySelector(s); return i ? i.getAttribute('src') : null; }, sel); };
        const surfaces = [];
        surfaces.push(['block cover', await pic('.cyc-img', () => goTo('plan'))]);
        surfaces.push(['lesson cover', await pic('#pb-course .pb-img', () => { goTo('workouts'); return setLibPane('playbook'); })]);
        await p.evaluate(() => { closeHistorySheet(); openStartPage(); }); await wait(400);
        surfaces.push(['start page (walk-on)', await p.evaluate(() => { const i = document.querySelector('#hist-overlay .cs-hero img, #hist-overlay .ax-hero img:not(.wn-av img)'); return i ? i.getAttribute('src') : null; })]);
        await p.evaluate(() => { closeHistorySheet(); openTestsPage(); }); await wait(400);
        surfaces.push(['tests and test day', await p.evaluate(() => { const i = document.querySelector('#hist-overlay .cs-hero img, #hist-overlay .ax-hero img:not(.wn-av img)'); return i ? i.getAttribute('src') : null; })]);
        await p.evaluate(() => { closeHistorySheet(); openLockedSheet('lesson', { title: 'x' }); }); await wait(400);
        surfaces.push(['locked page', await p.evaluate(() => { const i = document.querySelector('#hist-overlay .cs-hero img, #hist-overlay .ax-hero img:not(.wn-av img)'); return i ? i.getAttribute('src') : null; })]);
        await p.evaluate(() => { closeHistorySheet(); openDayView('1'); }); await wait(400);
        surfaces.push(['the session\'s end', await p.evaluate(() => { paintFinishArt('1'); const i = document.querySelector('#complete-art-1 img'); return i ? i.getAttribute('src') : null; })]);
        surfaces.push(['session rooms', await p.evaluate(() => [dayArtSrc({ place: 'gym' }), dayArtSrc({ place: 'court' }), dayArtSrc({ place: 'home' })].join())]);
        const none = surfaces.filter(s => !s[1]).map(s => s[0]);
        note('course-art', !none.length, none.length ? 'surfaces drawn with no picture: ' + none.join(', ') : 'every surface has its picture');
        const srcs = surfaces.filter(s => s[1]).flatMap(s => s[1].split(','));
        const codes = await p.evaluate(async us => Promise.all(us.map(u => fetch(u).then(x => x.status))), srcs);
        note('course-art', codes.every(c => c === 200), 'the pictures that are drawn are served: ' + J(codes));
        await p.evaluate(() => { goTo('plan'); const i = document.querySelector('.cyc-img'); if (i) cycleImgError(i); }); await wait(200);
        note('course-art', await p.evaluate(() => { const c = document.querySelector('.cyc-card'); const i = c && c.querySelector('.cyc-img'); return !!c && c.classList.contains('no-img') && getComputedStyle(i).display === 'none'; }), 'a failed picture leaves the plain green cover');
        await ctx.close();
      });
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}

function check(name) {
  return async () => {
    const R = await suite();
    const rows = R[name] || [], bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}

const NAMES = ['nav-reach', 'road-weeks', 'week-page', 'day-block-titles', 'rest-beep', 'about-in-plan-weeks', 'spine-fa-offline', 'strength-check-weeks', 'guide-course-rows', 'signin-details', 'course-art'];
const CHECKS12 = {};
NAMES.forEach(n => { CHECKS12[n] = check(n); });
// PLAN-01: the existing test, and the days that belong to some weeks only (the suite's own facts).
const wd = viaTest('scripts/headless/weekly-doses.js', [[/the card shows week 3/, 'week 3\'s doses on the card'], [/Guided has 2 set steps/, 'in Guided'], [/the slot with two variants shows week 3/, 'a slot with two variants'], [/re-dated to week 1/, 'week 1 again'], [/no weekly fields: DATA is the very same object/, 'a 1:1 programme untouched']]);
CHECKS12['weekly-doses'] = async () => { const a = await wd(), b = await check('weekly-doses')(); return { pass: a.pass && b.pass, detail: a.detail + ' | ' + b.detail }; };
// TOUR-01: tour.js (the ring, doing the steps, Guided for real, replay, ?tour=1, reduced motion) and the suite's own once / deep link facts.
const tr = viaTest('scripts/headless/tour.js', [[/the ring is a 2\.5 px outline/, 'a ring round the real control'], [/the tile is in the page flow/, 'follows the page'], [/set in Guided: the tile is the set step/, 'steps finished by doing them'], [/Guided opened/, 'opens Guided for real'],
  [/replay: the sheet closes/, 'replays from the guide'], [/reduced motion: the ring does not pulse/, 'reduced motion']]);
CHECKS12['tour'] = async () => { const a = await tr(), b = await check('tour')(); return { pass: a.pass && b.pass, detail: a.detail + ' | ' + b.detail }; };
// DEMO-04: the links already out there keep working after the move (2026-12-07). /tennis/app/ only redirects: ?demo=1 to the course demo (the
// under-16 version when the phone had picked it), the bare address to program.html's sign-in, the last username carried, the old app's keys gone.
// The product page, the Farsi home and the links page point straight at the demo.
CHECKS12['old-links'] = async () => {
  const L = require('./lib.js'), rows = [];
  const note = (ok, d) => rows.push({ ok: !!ok, d });
  const browser = await L.launch();
  try {
    const go = async (pathq, seed) => {
      const ctx = await browser.newContext(), p = await ctx.newPage();
      await p.route('**/program.html*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title>' }));
      await p.goto(L.BASE + '/robots.txt');
      await p.evaluate(s => { localStorage.clear(); Object.entries(s || {}).forEach(([k, v]) => localStorage.setItem(k, v)); }, seed);
      await p.goto(L.BASE + pathq, { waitUntil: 'domcontentloaded' });
      await p.waitForURL(/program\.html/, { timeout: 8000 }).catch(() => {});
      const url = p.url().replace(L.BASE, ''), ls = await p.evaluate(() => Object.assign({}, localStorage));
      await ctx.close();
      return { url, ls };
    };
    const a = await go('/tennis/app/?demo=1', { 'tps.prefs': '{"age":"u16"}', 'tps_last_user': 'made_up_buyer', 'tps-auth': '{}', 'tps.toured': '1' });
    note(a.url === '/program.html?course=demo&v=u16&lang=fa', 'the demo link opens the course demo, under-16 version: ' + a.url);
    note(a.ls.aa_last_user === 'made_up_buyer', 'the last username prefills the new sign-in');
    note(!Object.keys(a.ls).some(k => /^tps/.test(k)), 'the old app\'s keys are gone: ' + Object.keys(a.ls).join(','));
    const b = await go('/tennis/app/', {});
    note(b.url === '/program.html?lang=fa', 'a buyer\'s link opens program.html in Farsi: ' + b.url);
    for (const f of ['tennis/index.html', 'index-fa.html', 'links.html']) {
      const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
      note(!/\/tennis\/app\//.test(t.replace(/<!--[\s\S]*?-->/g, '')) && /\/program\.html\?course=demo&amp;lang=fa/.test(t), f + ' links the demo in program.html');
    }
  } finally { await browser.close(); }
  const bad = rows.filter(r => !r.ok);
  return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
};
module.exports = { CHECKS12, blocks };

if (require.main === module) {
  (async () => {
    for (const n of Object.keys(CHECKS12)) { const r = await CHECKS12[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 1500) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
