// Headless harness for the athlete app, program.html. Built during the
// Fresh Eyes work (2026-09-26/27) and kept here so a new session does not rebuild it.
//
// The apps cannot reach Supabase from a cloud container, so stub.js replaces supabase-js before any app
// script runs and answers get_program with a local, MADE-UP programme (fixture.json: "Alex Rivera",
// athlete id rel01_athlete). Nothing here is real athlete data, and it must stay that way: this repo is
// public. For real Spine entries or a real programme's shape, read them with the Supabase MCP and keep
// the result in the session's scratchpad, never here.
//
//   1. From the repo root:  python3 -m http.server 8765 --bind 127.0.0.1
//   2. Then:                node scripts/headless/smoke.js [--out <dir for screenshots>]
//
// Write a new check as its own script that requires this file (smoke.js is the pattern). Playwright and
// Chromium are found where the cloud container keeps them; elsewhere set PLAYWRIGHT (its module path)
// and CHROMIUM (a browser binary), and BASE if the server is not on 127.0.0.1:8765.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');

// Amir's PC keeps Playwright in the npm cache and uses the installed Chrome (2026-12-09): found here, so no env is needed there.
const AMIR_PW = 'C:/Users/Amir/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright';
const AMIR_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// The PC whose user folder is amirf keeps it in %TEMP%\pw (npm --prefix), with Chromium in %LOCALAPPDATA%\ms-playwright (2026-12-11).
const TEMP_PW = path.join(os.tmpdir(), 'pw', 'node_modules', 'playwright');
const PW = process.env.PLAYWRIGHT
  || (fs.existsSync('/opt/node22/lib/node_modules/playwright') ? '/opt/node22/lib/node_modules/playwright'
    : fs.existsSync(AMIR_PW) ? AMIR_PW : fs.existsSync(TEMP_PW) ? TEMP_PW : 'playwright');
const { chromium } = require(PW);
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const ID = 'rel01_athlete';
const STUB = fs.readFileSync(path.join(__dirname, 'stub.js'), 'utf8');
const ymd = d => d.toISOString().slice(0, 10);
const past = n => ymd(new Date(Date.now() - n * 86400000));   // 'YYYY-MM-DD', n days ago

function launch() {
  const exe = process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : fs.existsSync(AMIR_CHROME) ? AMIR_CHROME : undefined);
  return chromium.launch(Object.assign({ args: ['--no-sandbox'] }, exe ? { executablePath: exe } : {}));
}

// The programme get_program answers: fixture.json (three cycles, currentCycleIndex 1, two days) plus
// the cases the working card needs: an intent pill, a Coach's Note, a Because, a jump, a hold, a carry
// with no Spine entry. The cycles are dated five weeks each, the current one started 10 days ago (week 2),
// as most live programmes are; fixture({ dated: false }) leaves them undated like the other few (Home
// then shows the small cycle line instead of the This cycle card).
function fixture({ dated = true } = {}) {
  const PROG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8'));
  if (dated) {
    const DAY = 86400000, start = Date.now() - 10 * DAY;
    PROG.cycles.forEach((c, i) => {
      const s = start + (i - PROG.currentCycleIndex) * 35 * DAY;
      c.startDate = ymd(new Date(s));
      c.endDate = ymd(new Date(s + 34 * DAY));
    });
  }
  const day = PROG.workouts.days[0];
  const sq = day.blocks[1].exercises[0];
  sq.rx.rest = 150;
  sq.intent = 'max intent';
  sq.note = 'Stop the set if the left knee pinches. Leave two reps in the tank on the first set, then build slowly across the sets and never grind.';
  sq.why = { src: 'body', part: 'knee', text: 'Your squat is the base for every sprint start.' };
  day.blocks[1].exercises[1].intent = 'neutral grip · straps';
  day.blocks[1].exercises.unshift({ name: 'Box Jump', exId: 'box-jump', type: 'standard', rx: { sets: 3, reps: 4, rest: 90 } });
  day.blocks[2].exercises[0].note = 'Ribs down.';
  day.blocks[2].exercises.push({ name: 'Side Plank', exId: 'side-plank', type: 'standard', rx: { sets: 3, time: '30 s', side: true } });
  day.blocks[2].exercises.push({ name: 'Mystery Carry', type: 'standard', rx: { sets: 2, distance: '20 m' } });
  return PROG;
}

// A few approved Spine entries (the shape get_exercises() returns), stored as 'spinecache'. Since
// 2026-10-11 an entry can carry `steps` (How to do it): the squat has a video and steps, the box jump
// and the side plank steps and no video, the split squat and the Pallof press none yet.
const SPINE = [
  { id: 'barbell-back-squat', name: 'Barbell Back Squat', aliases: [], equipment: ['barbell', 'rack'], cues: { good: ['Brace before you unrack', 'Knees over the middle toes', 'Drive the floor away'], bad: ['Hips shooting up first'] }, video: 'https://www.youtube.com/watch?v=ultWZbUMPL8', purpose: 'Leg strength.',
    steps: ['Set the hooks at armpit height and the safety bars a little below your lowest squat.',
      'Rest the bar on your upper back, not your neck, hands just outside your shoulders.',
      'Lift it off and take 3 small steps back. Feet shoulder-width, toes out a little.',
      'Hold a big breath and sit down until your thighs are level with the floor.',
      'Stand up, breathe out. After the last rep, walk forward until the bar touches the rack.'] },
  { id: 'box-jump', name: 'Box Jump', aliases: [], equipment: ['box', 'floor'], cues: { good: ['Land soft'], bad: [] }, purpose: 'Power.',
    steps: ['Stand facing a solid box on a non-slip floor, about one small step away.',
      'Swing your arms back as you push your hips back into a quarter squat.',
      'Swing your arms up and jump onto the box, landing on both whole feet.',
      'Stand tall on the box, then step down one foot at a time.'] },
  { id: 'dumbbell-bulgarian-split-squat', name: 'Dumbbell Bulgarian Split Squat', aliases: [], equipment: ['dumbbells', 'bench'], cues: { good: ['Back foot on the bench', 'Front shin vertical'], bad: [] }, video: 'https://youtu.be/2C-uNgKwPLE', purpose: 'Single leg.' },
  { id: 'half-kneeling-pallof-press', name: 'Half Kneeling Pallof Press', aliases: [], equipment: ['band'], cues: { good: ['Ribs down'], bad: [] }, purpose: 'Anti-rotation.' },
  { id: 'side-plank', name: 'Side Plank', aliases: [], equipment: ['floor'], cues: { good: ['Stack the hips'], bad: [] }, purpose: 'Lateral core.',
    steps: ['Lie on your side, elbow under your shoulder, legs straight and stacked.',
      'Lift your hips until your head, hips and feet make one straight line.',
      'Lower your hips to the floor, then turn over for the other side.'] },
];

// One finished session two days ago, stored as '<id>_histcache' (the shape of public.session_history).
const HISTORY = [
  { completed_on: past(2), day: '1', readiness: 4, log: [
    { ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: 'Last set grip went, knee fine',
      sets: [{ w: '70', n: 6, r: '6', d: true }, { w: '70', n: 6, r: '7', d: true }, { w: '70', n: 6, r: '7', d: true }, { w: '70', n: 5, r: '8', d: true }] },
    { ex: 'Box Jump', block: 'Strength', reps: 4, note: '', sets: [{ w: '', n: 4, r: '7', d: true }, { w: '', n: 4, r: '7', d: true }, { w: '', n: 3, r: '8', d: true }] },
    { ex: 'Half Kneeling Pallof Press', block: 'Core', reps: 10, note: '', sets: [{ w: '15', n: 10, r: '6', d: true }] },
  ] },
];

// What get_library() answers, built from the repo's workouts/ and articles/ files (the database's copy of the
// Library, same fields): { workout: [{ id, title, banner, icon, items: [each session's JSON] }], article: [the
// same, each article's JSON] }. Pass it as
// stub: { library: library() }; without it get_library answers nothing and the app falls back to workouts/index.json,
// which has no focusTag or countsAs.
function library() {
  const root = path.join(__dirname, '..', '..');
  const shelf = (dir, key) => JSON.parse(fs.readFileSync(path.join(root, dir, 'index.json'), 'utf8')).categories
    .map(c => ({ id: c.id, title: c.title, banner: c.banner, icon: c.icon,
      items: (c[key] || []).map(w => JSON.parse(fs.readFileSync(path.join(root, w.file), 'utf8'))) }));
  return { workout: shelf('workouts', 'workouts'), article: shelf('articles', 'articles') };
}

async function context(browser, opts) {
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 },
    isMobile: true, hasTouch: !!opts.touch, serviceWorkers: 'block', ...(opts.tz ? { timezoneId: opts.tz } : {}),
    ...(opts.reduced ? { reducedMotion: 'reduce' } : {}), ...(opts.scheme ? { colorScheme: opts.scheme } : {}) });
  // Only the local server: Plausible and the CDN fail fast, as they would with no signal. program.html's fonts are local since
  // 2026-10-13 and AA Proof's strip's since 2026-10-17, so opts.fonts (Google Fonts let through) changes nothing in either app;
  // it stays so the callers that pass it still run.
  await ctx.route('**/*', r => {
    const u = r.request().url();
    // The apps' own copy of supabase-js (2026-10-13): never loaded here, so the stub stays the library, as the CDN copy never was.
    if (/\/assets\/js\/supabase-[\d.]+\.js/.test(u)) return r.abort();
    return u.startsWith(BASE + '/') || (opts.fonts && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) ? r.continue() : r.abort();
  });
  await ctx.addInitScript({ content: STUB });
  if (opts.init) await ctx.addInitScript({ content: opts.init });   // a script that runs before the page's own (e.g. a stand-in for the phone's permission box)
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e.message || e)));
  await p.goto(BASE + '/robots.txt');   // any page on the origin, to write its localStorage first
  return { ctx, p };
}

// program.html, signed in as the fixture athlete, past the loading screen. opts:
//   tz ('America/Los_Angeles': the browser's time zone) · w, h, dark, touch · prog / spine / hist (instead of the fixtures) · stub (extra stub config, e.g.
//   { mode: 'offline' }) · init: a script (a string) run before the page's own · fonts: true lets Google Fonts load (no app asks for them since 2026-10-17) · query ('?client=demo') · seed: { '<key suffix>': value } stored under '<id><suffix>' (e.g.
//   { _setlog_Barbell_Back_Squat: [...] }) · fresh: true skips the welcome and install stand-downs.
async function openProgram(browser, opts = {}) {
  const { ctx, p } = await context(browser, opts);
  await p.evaluate(([prog, id, spine, hist, dark, seed, stub, fresh, train]) => {
    localStorage.clear();
    localStorage.setItem('__stubcfg', JSON.stringify(Object.assign({ mode: 'online', program: prog, session: { user: { id: 'u' } }, identity: id }, stub)));
    localStorage.setItem('sb-bvipfipbdcyqnbczjmaq-auth-token', '{}');
    localStorage.setItem('aa_athlete_id', id);
    localStorage.setItem('spinecache', JSON.stringify(spine));
    localStorage.setItem(id + '_histcache', JSON.stringify(hist));
    if (!fresh) { localStorage.setItem(id + '_welcomed', '1'); localStorage.setItem('a2hs_dismissed_v1', '1'); }
    if (dark) localStorage.setItem('dark_mode', '1');
    // The checks run on the list (aa_guided '0') unless opts.train picks Train mode ('1').
    localStorage.setItem('aa_guided', train ? '1' : '0');   // List is the default again since 2026-12-12; opts.train picks Train mode
    Object.entries(seed).forEach(([k, v]) => localStorage.setItem(id + k, typeof v === 'string' ? v : JSON.stringify(v)));
    // A made-up course programme with no athlete.lang opens in Farsi since the move (2026-12-07, planLangOf()); the checks written before it
    // read English, so this phone picks English unless the programme or the check says otherwise.
    if (prog && prog.start && prog.start.safety && !(prog.athlete || {}).lang && !localStorage.getItem('aa_lang')) localStorage.setItem('aa_lang', 'en');
  }, [opts.prog || fixture(), ID, opts.spine || SPINE, opts.hist || HISTORY, !!opts.dark, opts.seed || {}, opts.stub || {}, !!opts.fresh, !!opts.train]);
  await p.goto(BASE + '/program.html' + (opts.query || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
  await settle(p, 800);   // was a fixed 300 ms on every open (2026-12-09)
  // The habit engine (assets/js/habits-core.js) is `defer` and boot() can paint first: the page loads it with HAB_CFG on its `load` event
  // (paintTodayCard()). Under parallel load the loading screen can lift before that, and a check that called openHabSheet() or habToggleOn()
  // at once got nothing (home-progress and habits-list crashed now and then, on main too). So wait for the page to have loaded (2026-12-12).
  await until(p, () => document.readyState === 'complete' && !!window.AAHabits, 10000);
  return { ctx, p };
}

// A card in the open day view, by exercise name, as an expression to use inside p.evaluate(`...`).
const card = nm => `[...document.querySelectorAll('#day-view .checklist-item')].find(c => c.querySelector('.item-name').textContent.trim() === ${JSON.stringify(nm)})`;

// PASS/FAIL lines and a total; report() prints them and returns the failure count.
function checker() {
  const out = []; let pass = 0, fail = 0;
  return {
    check(name, ok, detail) { ok ? pass++ : fail++; out.push((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  [' + String(detail).slice(0, 320) + ']' : '')); },
    report() { console.log(out.join('\n')); console.log(`\n${pass} passed, ${fail} failed`); return fail; },
  };
}

// An init script (pass it as opts.init) that keeps assets/js/emblems.js from ever setting window.AAEmblem, as if the deferred script never loaded.
// With stage96 on the Crew feed draws a Bell moment as a CARD only when AAEmblem is there (2026-11-20, moment cards); without it the slim row
// (round 10, Quiet Lines) stands in. A check that is about the slim row opens the app with this.
const NO_EMBLEMS = "try { Object.defineProperty(window, 'AAEmblem', { configurable: true, get: function () { return undefined; }, set: function () {} }); } catch (e) {}";

// --out <dir>, or a folder in the system temp directory.
function outDir() {
  const i = process.argv.indexOf('--out');
  const dir = i > 0 && process.argv[i + 1] ? process.argv[i + 1] : path.join(os.tmpdir(), 'headless-shots');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Wait for the page to be READY, never by the clock (Amir, 2026-12-09: the checks had 24 minutes of fixed sleeps in them).
// until(p, fn, max): polls fn (a page function returning truthy) every 50 ms, up to max ms (default 5000); returns its value, or false.
// settle(p): two animation frames and no running animation or transition, up to 1500 ms: use it where a sleep waited for a fold or a fade.
async function until(p, fn, max = 5000, arg) {
  try { const h = await p.waitForFunction(fn, arg, { timeout: max, polling: 50 }); return await h.jsonValue(); } catch (e) { return false; }
}
async function settle(p, max = 1500) {
  await until(p, () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() =>
    r(!document.getAnimations || document.getAnimations().every(a => a.playState !== 'running' || (a.effect && a.effect.getTiming().iterations === Infinity)))))), max);
}
// visible(p, sel, max): true only when the athlete could see it: the element and every parent are shown (computed display not none,
// visibility not hidden) and it has a size. With max, waits up to max ms for that. "Is it on the page" checks use this, never the
// element's own hidden flag: Your weeks sat folded inside a closed card from 2026-12-08 to 12-10 while five-weeks passed 45/0 that way.
const VIS = s => {
  const e = document.querySelector(s);
  if (!e) return false;
  for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') return false; }
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
async function visible(p, sel, max = 0) { return max ? !!(await until(p, VIS, max, sel)) : p.evaluate(VIS, sel); }
module.exports = { until, settle, visible, BASE, ID, STUB, launch, fixture, SPINE, HISTORY, library, openProgram, card, checker, outDir, past, NO_EMBLEMS };
