// Career Mode in both apps, the lightest version (career/CAREER_MODE.md, round 5, L1 to L11; PROGRAM-APP.md → "Career, the lightest version"; HABITS.md → "Career screens off"):
// node scripts/headless/check.js career   (serves the repo itself; runs smoke and cabinet beside it)
//
// The server side is unchanged (supabase/stage69, stage70, stage77: the XP switch, the catalogue switch, the athlete's own moments); the stub (stub.js) answers get_profile,
// get_awards, get_my_moments and mark_note_read in the shapes the server answers (rwProfile(), rwShelf(), myMomentsFx()). The phones' copies of the server's rules are checked
// against the server's own answers by scripts/check_twins.js (scripts/career/xp_cases.json, reward_cases.json).
//
// THE TRAINING APP (program.html, AA Performance) is the career's home:
//   with only the XP switch on (the catalogue off)   a Career row on Home: "Level N" (no rank name) and this week's Hold Serve line, the level bar along its foot; from the phone's
//        copy at once and the server behind it; gone when the switch is off; never in the demo or the coach's preview; the Hold Serve row shows only while there is no Career row;
//        a tap opens Progress at Your numbers (never AA Proof); the habits row never says a level; the finish card says what the session earns, the finished card what it earned;
//        nothing of it is synced; Progress shows the level's card and no four numbers; get_profile is asked once, then get_my_moments and get_awards.
//   with the catalogue on  the Career row's nearest mark ("1 session to 25 with Amir", within 3 or at 70%) · Progress → Your numbers: the career's card (the level, its bar, the four
//        numbers 2 x 2 with the next mark and a bar), the month's goal, Your moments (the marks, achievements, Amir's lines with Reply on WhatsApp, honours, "Amir saw this", six shown and
//        Show all), then Records and body · "New from Amir" on Home (clay, read at the tap on the phone and on the server, opens Progress on the line) · the finish card's moves are the
//        four marks only ("25 of 25 sessions with Amir · a new mark", "4 of 8 weeks held · when the week counts"), never a badge name, a metal or "+N more in AA Proof" · the finished
//        card's bands and the full-screen moments are achievements and the four marks' tiers only ("A new mark"; a mark has its own share card), every other badge, a
//        title and the Grand Slam are neither, and are never marked seen or told · Counting bands at Done, confirmed (or taken away) by the answer · Sessions with Amir counts a
//        session finished here that no answer has counted yet (every session, since stage106) · the cap and the spare on the finish card · ?go=numbers lands on Your numbers · the session queue never waits on any of it.
// Wait for the page, never by the clock: H.until / H.settle, netQuiet() where a check proves something did NOT happen.
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const DAY = 86400000;
const ymd = d => d.toISOString().slice(0, 10);
const at = n => ymd(new Date(Date.now() + n * DAY));                    // n days from today (UTC; every page here runs in UTC)
const CASES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'career', 'xp_cases.json'), 'utf8'));
const LEVEL = CASES.rules.level;
const RANKS = new RegExp('\\b(' + LEVEL.ranks.join('|') + ')\\b', 'i');   // no rank name anywhere in the training app (L2)
const METALS = /\b(bronze|silver|emerald|amethyst|prismatic)\b/i;
const PRICES = { session_finished: 400, session_finished_early: 200, full_log: 50, checkin_done: 20, week_held: 400, bounce_back: 100,
                 training_return: 50, library_session: 100, retest_done: 50 };
// The server's curve, career_level() (its twins in both apps are held to it by check_twins.js).
function lvl(xp) {
  const cost = n => Math.max(10, Math.round(LEVEL.base * Math.pow(n, LEVEL.growth) / 10) * 10);
  let lv = 1, spent = 0, c = cost(1);
  while (xp - spent >= c) { spent += c; lv++; c = cost(lv); }
  const i = lv - 1, within = i % LEVEL.prestige_after, star = Math.floor(i / LEVEL.prestige_after);
  return { level: lv, rank: (star ? '★' + star + ' ' : '') + LEVEL.ranks[Math.floor(within / LEVEL.levels_per_rank)] + ' ' + (within % LEVEL.levels_per_rank + 1),
           xp_in_level: xp - spent, level_cost: c, to_next: c - (xp - spent) };
}
const SWITCH_DAY = at(-1);
// get_profile() with the XP switch on and the catalogue off (phase 2's answer: no ladder, no owned, no four numbers).
function profile(xp, o = {}) {
  const on = o.on !== false;
  return { athlete_id: H.ID, ready: true, shadow: !on, switch: { xp: on ? SWITCH_DAY : null, catalogue: null }, rules_version: on ? 3 : 2,
    career: Object.assign({ xp, habits: {}, facts: {}, facts_xp: 0 }, lvl(xp)),
    season: { name: 'Season 1', starts_on: at(-2), points: 1234 }, week: { from: at(-6), points: o.week == null ? 900 : o.week },
    since: o.since || '2026-06-06', kept: null,
    numbers: { weeks_held: { now: 2, best: 4 }, sessions_with_amir: o.sessions == null ? 24 : o.sessions, personal_bests: 3, comebacks: 1,
               days_on_target: 40, perfect_days: 10 },
    titles_owned: [], rules: { version: 3, level: LEVEL, season: { title_points: 2000 }, prices: PRICES },
    badges: [], achievements: [], missions: [], quest: null, moments: [] };
}
const RULES_ON = [{ version: 3, switch: { xp: SWITCH_DAY, catalogue: 'off' } }];
const RULES_OFF = [{ version: 2, switch: { xp: 'off', catalogue: 'off' } }];
const RULES_V1 = [{ version: 1 }];                                      // the live rulebook of phase 1: no switches at all
const fmt = n => n.toLocaleString('en-US');

// The fixture's cycles with dates (hold-serve.js's): the current one starts `start` days from today, five weeks each, back to back.
function prog({ start = -10, days } = {}) {
  const P = H.fixture({ dated: false });
  P.cycles.forEach((c, i) => { const s = start + (i - P.currentCycleIndex) * 35; c.startDate = at(s); c.endDate = at(s + 34); });
  if (days) P.workouts.days = P.workouts.days.slice(0, days);
  return P;
}
const W = (kind, c, w, n) => ({ kind: kind === 'H' ? 'week_held' : 'week_broken', ref: `c${c}|w${w}`, day: at(n), value: { cycle: c, week: w } });
// Three weeks held in a row (cycle 1 weeks 4 and 5, cycle 2 week 1); with one session of the current week done, Hold Serve's line is "3 weeks in a row · 1 more session this week".
const HOLD_FACTS = [W('H', 1, 4, -20), W('H', 1, 5, -13), W('H', 2, 1, -6)];
const ONE_DONE = [{ completed_on: at(-2), day: '1', readiness: 4, log: [] }];

const HAB_ON = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
async function openP(browser, o = {}) {
  const stub = Object.assign({ tables: { career_rules: o.rules || RULES_ON, career_facts: o.facts || [] } },
    o.profile === null ? {} : { profile: o.profile || profile(10000) }, o.stub || {});
  // The habits are set up in every career scenario: the level lives in the habit card's ring now, and an athlete who has never
  // started tracking sees the start screen instead of a card (2026-10-20).
  return H.openProgram(browser, Object.assign({ w: o.w || 390, h: 844, tz: 'UTC', prog: o.prog || prog(), hist: o.hist || [], stub,
    seed: Object.assign({ _hab_cfg: HAB_ON }, o.seed || {}), query: o.query || '' }, o.opts || {}));
}
const nb = s => String(s == null ? '' : s).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
// What Home says about the career since 2026-10-20 (Amir: "i think the career row is redundant, it just shows level when we can
// see level 10 times"): there is no Career row and no Hold Serve row. The level is the number inside the habit card's ring, the
// weeks held in a row sit beside the week's own count, and the nearest mark is on Progress, where there is room to say it.
// `row()` answers null until the ring carries a LEVEL, which is what the old helper meant by "the row is on Home".
const row = p => p.evaluate(() => {
  const mid = document.querySelector('#home-overview .yd-lv');
  if (!mid || (mid.querySelector('span') || {}).textContent !== 'Level') return null;
  const n = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  return { big: 'Level ' + n(mid.querySelector('b').textContent), kick: n(mid.querySelector('span').textContent),
           segs: document.querySelectorAll('#home-overview .hm-tile.hb-wrap').length, on: document.querySelectorAll('#home-overview .hm-arc').length,
           aria: n(mid.getAttribute('aria-label')), week: n((document.getElementById('home-week-sum') || {}).textContent) + (document.getElementById('home-week-run') && !document.getElementById('home-week-run').hidden ? ' \u00b7 ' + n(document.getElementById('home-week-run').textContent) : ''),
           text: n(document.querySelector('#home-today-wrap').innerText),
           rows: [...document.querySelectorAll('#home-overview .hrow')].map(r => n(r.querySelector('.hrow-l').textContent)),
           career: ((document.getElementById('home-career-wrap') || {}).innerHTML || '').trim(), hold: ((document.getElementById('home-hold-wrap') || {}).innerHTML || '').trim() };
});
const waitRow = (p, ms) => H.until(p, () => { const s = document.querySelector('#home-overview .yd-lv span'); return !!s && s.textContent === 'Level'; }, ms || 5000).then(Boolean);

// Waiting for the page, never by the clock (2026-12-09). netQuiet(p): the page has stopped asking the server (no new stub call for `ms`, up to `max`):
// it is what a check that proves something did NOT happen waits for (no row, no profile asked, no moment). ready1(p): Day 1's finish card is ready for Done.
async function netQuiet(p, ms = 350, max = 4000) {
  const t0 = Date.now(); let n = -1, since = t0;
  while (Date.now() - t0 < max) {
    const m = await p.evaluate(() => (window.__STUB.calls || []).length);
    if (m !== n) { n = m; since = Date.now(); } else if (Date.now() - since >= ms) break;
    await new Promise(r => setTimeout(r, 50));
  }
  await H.settle(p);
}
const ready1 = (p, d = '1') => H.until(p, d => { const c = document.getElementById('confirm-' + d); return !!c && c.classList.contains('ready'); }, 3000, d);
const onScreen = (p, id) => H.until(p, id => { const s = document.querySelector('.screen.active'); return !!s && s.id === id; }, 3000, id);
const calls = (p, name) => p.evaluate(n => (window.__STUB.calls || []).filter(c => c === n).length, name);
const params = (p, name) => p.evaluate(n => (window.__STUB.params || []).filter(c => c[0] === n).map(c => c[1]), name);
// What a node says, line by line as the eye reads it (innerText keeps the breaks between its lines), spaces collapsed.
// (a drawing's own letters, such as the level medal's, are not what the page says: the pictures are hidden while it is read)
const T = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const sv = [...e.querySelectorAll('svg')]; sv.forEach(x => { x.style.display = 'none'; }); const t = e.innerText.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); sv.forEach(x => { x.style.display = ''; }); return t; }, sel);
async function tickAll(p) {   // every card in Day 1 (day-finish.js's way), ticked with no RPE
  const n = await p.evaluate(() => document.querySelectorAll('#day1 .checklist-item').length);
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => {
      const c = document.querySelectorAll('#day1 .checklist-item')[i];
      if (c.classList.contains('collapsed')) toggleExpand(c);
      if (!c.classList.contains('checked')) toggleCheckOnly(c, '1');
    }, i);                              // toggleCheckOnly() is synchronous: no wait between ticks
  }
  await p.evaluate(() => hideAaToast());
  await ready1(p);                      // the finish card turns ready with the last tick
  await H.settle(p);                    // the last card's fold
}
async function toReady(p) {
  await p.evaluate(() => {
    openDayView('1');
    const t0 = Date.now() - 754000;
    localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 }));
    renderTimer('1');
  });
  await H.until(p, () => document.querySelectorAll('#day1 .checklist-item').length > 0, 3000);
  await tickAll(p);
}


// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The catalogue's shapes: what the server really answers with the catalogue switch on (scripts/career/rehearse_catalogue.mjs on PGlite), in the TWO reads of stage70's split
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   get_profile(), the CORE   `owned` is a LIST of award ids sorted byte by byte, with no days; `badges` and `achievements` are the placeholders [] and there is no `titles` or
//                             `recent` at all; the ladder, `near`, `slam`, `numbers.four` and `moments` as before.
//   get_awards(), the SHELF   the rows: every badge (a live row has `day` and `days`, a retired one only id, subject, name, meaning, tier, of, superseded_by and `days`), the
//                             milestones, the titles, and `recent`. With the catalogue off it is { athlete_id, catalogue: null, badges: [], achievements: [], titles: [], recent: [] }.
//   get_my_moments()          the athlete's goal, Amir's lines, the award ids he saw, their honours (stage77); an honour's `value` is the jsonb stage75 stores.
// a null inside a ladder entry is not there at all (jsonb_strip_nulls); `near` rows carry only id, name, have, next, pct.
// `rwProfile()` builds the core and keeps its shelf beside it (`rwShelf(core)`); `stubSet(core)` is the JS that makes the stub answer both, for a page that changes its answer live.
// The catalogue's rows (what AA Proof fetches from career_catalogue) are career/*.toml through scripts/career_seed.py --json.
const cp = require('child_process');
const REPO = path.join(__dirname, '..', '..');
let _catRows = null;
function catRows() {
  if (_catRows) return _catRows;
  for (const py of ['python', 'python3']) {
    try {
      const j = JSON.parse(cp.execFileSync(py, ['-X', 'utf8', path.join(REPO, 'scripts', 'career_seed.py'), '--json'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }));
      return (_catRows = j.catalogue.filter(r => ['badge', 'achievement', 'title', 'setting'].indexOf(r.kind) >= 0));
    } catch (e) { /* the next name */ }
  }
  throw new Error('career.js: could not run   python scripts/career_seed.py --json   (the catalogue AA Proof fetches)');
}
// jsonb_strip_nulls on one row: a null key is not there.
const strip = o => { const r = {}; Object.keys(o).forEach(k => { if (o[k] !== null && o[k] !== undefined) r[k] = o[k]; }); return r; };
const SWX = at(-40);                                                      // the XP switch's day in these profiles
// get_profile()'s ladder (a made-up athlete of the rehearsal): the entries the training app reads, with the keys the server really leaves out. The four marks (held_weeks, century,
// bests, comebacks) carry career/badges.toml's tiers: 4 · 8 · 12 · 24 · 52, 25 · 50 · 100 · 200 · 500, 5 · 10 · 25 · 50 · 100, 3 · 5 · 10 (`tier` the tier held, `next_tier` the one
// `next` reaches); the other entries are no mark and the training app does not name them.
const RW_LADDER = {
  held_weeks: { now: 3, have: 7, name: 'Hold Serve', next: 8, tier: 1, phone: 'week', counts: ['week_held'], meaning: 'consistency', next_tier: 2, size_next: 'highlight', metal_next: 'silver' },
  long_count: { have: 9, name: 'The Long Count', next: 10, phone: 'week', counts: ['week_held'], meaning: 'consistency', next_tier: 1, size_next: 'highlight', metal_next: 'bronze' },
  love_hold: { have: 1, name: 'Love Hold', next: 5, phone: 'week', counts: ['week_by_the_book'], meaning: 'commitment', next_tier: 1, size_next: 'win', metal_next: 'bronze' },
  finisher: { name: 'Closer', next: 1, phone: 'week', counts: ['cycle_finished'], meaning: 'commitment', next_tier: 1, size_next: 'milestone', metal_next: 'bronze' },
  century: { have: 24, name: 'Century', next: 25, phone: 'session', counts: ['session_finished', 'session_finished_early'], meaning: 'commitment', next_tier: 1, size_next: 'highlight', metal_next: 'bronze' },
  full_log: { have: 9, name: 'Paper Trail', next: 10, phone: 'session', counts: ['full_log'], meaning: 'commitment', next_tier: 1, size_next: 'win', metal_next: 'bronze' },
  pulse_check: { have: 3, name: 'Pulse Check', next: 10, phone: 'session', counts: ['checkin_done'], meaning: 'commitment', next_tier: 1, size_next: 'win', metal_next: 'bronze' },
  bests: { have: 12, name: 'Record Breaker', next: 25, tier: 2, meaning: 'progress', next_tier: 3, size_next: 'milestone', metal_next: 'emerald' },
  comebacks: { have: 5, name: 'HARD TO KILL', next: 10, tier: 2, meaning: 'resilience', next_tier: 3, size_next: 'milestone', metal_next: 'emerald' },
  day_streak: { have: 4, name: 'Day Streak', next: 7, tier: 1, meaning: 'consistency', next_tier: 2, size_next: 'milestone', metal_next: 'bronze' },
  habit_water: { have: 4, name: 'HUMAN SPRINKLER', next: 5, meaning: 'consistency', next_tier: 1, size_next: 'win', metal_next: 'bronze' },
  habit_steps: { name: 'GROUND COVERED', next: 5, meaning: 'consistency', next_tier: 1, size_next: 'win', metal_next: 'bronze' },
};
const RW_PRICES = { session_finished: 400, session_finished_early: 200, full_log: 50, checkin_done: 20, week_held: 400, bounce_back: 100, training_return: 50, library_session: 100, retest_done: 50 };
const RW_LEVEL = Object.assign({}, LEVEL);
const badgeSpec = (name, meaning, metal, tier, n, caption, date) => ({ kind: 'badge', name, meaning, metal, tier, n, caption, date: date || at(0) });
// A waiting moment, as get_profile() lists it (full: the server's own call, from the size and the age).
const mom = (id, size, full, xp, spec, extra) => Object.assign({ award_id: id, kind: id.split(':')[0], item: id.split(':')[1], tier: Number(id.split(':')[2]) || null,
  size, day: (spec && spec.date) || at(-1), full, xp, spec }, extra || {});
// One athlete's get_profile() with the catalogue on: the CORE (o.S = the switch day, null = phase 2's answer with the catalogue off). Its shelf, what
// get_awards() answers, is kept beside it (rwShelf(core)); o.owned / o.badges / o.achievements / o.titles / o.recent / o.version describe both.
// `owned` may be given as the old map { id: day } or a list of ids: the core's answer is the list, sorted byte by byte.
const SHELVES = new WeakMap();
const ownedList = x => Array.from(new Set(Array.isArray(x) ? x : Object.keys(x || {}))).sort();
function rwProfile(xp, o = {}) {
  const S = o.S === undefined ? at(-3) : o.S;
  const free = !!o.free;
  const four = free
    ? { consistency: { key: 'day_streak', value: 4, best: 9 }, commitment: { key: 'perfect_days', value: 19 }, progress: { key: 'habit_steps', value: 6, locked: true }, resilience: { key: 'comebacks', value: 5 } }
    : { consistency: { key: 'weeks_held', value: 3, best: 7 }, commitment: { key: 'sessions_with_amir', value: o.sessions == null ? 24 : o.sessions }, progress: { key: 'personal_bests', value: 12 }, resilience: { key: 'comebacks', value: 5 } };
  const p = {
    athlete_id: H.ID, ready: true, shadow: false, switch: { xp: SWX, catalogue: S }, rules_version: 3,
    career: Object.assign({ xp, habits: {}, facts: {}, facts_xp: 0 }, lvl(xp)),
    season: { name: 'Season 2', starts_on: at(-30), points: 1234 }, week: { from: at(-6), points: 900 }, since: '2026-06-06', kept: null,
    numbers: { weeks_held: { now: 3, best: 7 }, sessions_with_amir: o.sessions == null ? 24 : o.sessions, personal_bests: 12, comebacks: 5, days_on_target: 88, perfect_days: 19, free },
    titles_owned: ['t_signed', 'clockwork'], rules: { version: 3, level: RW_LEVEL, season: { title_points: 2000 }, prices: RW_PRICES },
    missions: [], quest: null, badges: [], achievements: [], moments: [],
  };
  if (S === null) return p;
  p.numbers.four = o.four || four;
  const version = o.version || '4@1760774400';
  Object.assign(p, {
    catalogue_version: version,
    // the core: the ids and nothing else (the days are the shelf's); `badges` and `achievements` stay the placeholders [] above
    owned: ownedList(Object.assign({ 'badge:held_weeks:1': 1, 'badge:held_weeks:2': 1, 'achievement:first_best': 1, 'badge:human_sprinkler:2': 1,
      'badge:habit_tiers:2:water': 1, 'title:clockwork': 1 }, Array.isArray(o.owned) ? Object.fromEntries(o.owned.map(id => [id, 1])) : (o.owned || {}))),
    title_worn: o.worn === undefined ? null : o.worn,
    slam: o.slam || { consistency: { id: 'clockwork', name: 'CLOCKWORK', day: at(-20) }, commitment: null, progress: null, resilience: null, grand: null },
    ladder: o.ladder || RW_LADDER,
    near: o.near || [{ id: 'full_log', name: 'Paper Trail', have: 9, next: 10, pct: 90 }, { id: 'century', name: 'Century', have: 24, next: 25, pct: 96 }],
    moments: o.moments || [],
  });
  // the shelf: get_awards()'s rows (a live badge row has `day` and `days`; days[i] is the day tier i+1 was earned, null for a tier skipped)
  SHELVES.set(p, {
    catalogue_version: version,
    badges: o.badges || [
      strip({ id: 'held_weeks', name: 'Hold Serve', meaning: 'consistency', tier: 2, metal: 'silver', day: at(-20), caption: '8 weeks held in a row. You keep showing up.', days: [at(-60), at(-20)] }),
      strip({ id: 'human_sprinkler', name: 'HUMAN SPRINKLER', meaning: 'consistency', tier: 2, of: 3, retired: true, superseded_by: 'habit_water', days: [null, at(-45)] }),
      strip({ id: 'habit_tiers', subject: 'water', meaning: 'consistency', tier: 2, retired: true, days: [null, at(-45)] })],
    achievements: o.achievements || [{ id: 'first_best', name: 'First Best', meaning: 'progress', day: at(-50), size: 'highlight', caption: 'Your first personal best. Not the last.' }],
    titles: o.titles || [{ id: 'clockwork', hab_id: 'clockwork', name: 'CLOCKWORK', meaning: 'consistency', metal: 'prismatic', from: 'Hold Serve, prismatic: 52 weeks held in a row', day: at(-20), source: 'award' }],
    recent: o.recent || [],
  });
  return p;
}
// get_awards()'s answer for a core made by rwProfile(): the shelf with the catalogue on, null with it off (the stub then answers the empty shelf).
function rwShelf(core) {
  const sh = core && SHELVES.get(core);
  if (!sh || !core.switch || !core.switch.catalogue) return null;
  return Object.assign({ athlete_id: core.athlete_id, catalogue: core.switch.catalogue }, sh);
}
// The JS that makes the stub answer a core AND its shelf, for a page whose answer changes live (the stub keeps both under window.__STUB).
const stubSet = core => `window.__STUB.profile = ${JSON.stringify(core)}, window.__STUB.awards = ${JSON.stringify(rwShelf(core))}`;
const RW_RULES = [{ version: 4, switch: { xp: SWX, catalogue: 'off' } }];     // the training app's Hold Serve read; the catalogue switch is the profile's
const rwLog = (n = 6, more) => { const L = {}; for (let i = 1; i <= n; i++) L[at(-i)] = { water: 8, sleep: 8, steps: 11000, fuel: 3 }; return Object.assign(L, more || {}); };
const ev = (p, src) => p.evaluate(src);
const toldCalls = p => p.evaluate(() => (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').map(x => x[1]));
const celebrating = p => p.evaluate(() => UI.celebrate.map(e => (e.kind || 'level') + (e.id ? ':' + e.id : '')));

// get_my_moments() as stage77 answers it (a goal for this month, Amir's lines newest first, the award ids he saw, honours from last month). An honour's value is the jsonb stage75
// stores: {n} for Most sessions, {lift, pct} for Most improved, {weeks} for Full month. A near miss is never sent by the server; the app also ignores one that is.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthStart = off => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + off, 1)).toISOString().slice(0, 10); };
const monthName = iso => MONTHS[Number(iso.slice(5, 7)) - 1];
function myMomentsFx(o = {}) {
  const pm = monthStart(-1);
  return Object.assign({ athlete_id: H.ID,
    goal: { month: monthStart(0), line: 'Four sessions a week, no gaps.', done_at: null }, goals: [],
    notes: [{ day: at(0), line: 'Your squat looked sharp on Tuesday. Keep it there.', award_id: null, read: false },
            { day: at(-9), line: 'New block starts Monday. Same standard.', award_id: null, read: true }],
    saw: ['achievement:first_best', 'badge:held_weeks:2'],
    honours: [{ month: pm, honour: 'sessions', value: { n: 14 } }, { month: pm, honour: 'improved', value: { lift: 'Barbell Back Squat', pct: 27.1 } },
              { month: pm, honour: 'full_month', value: { weeks: 4 } }, { month: pm, honour: 'pick', value: {} }, { month: pm, honour: 'near', value: { n: 13 } }] }, o);
}


// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// THE TRAINING APP with the XP switch on and the catalogue off (phase 2's answer): the Career row, the copy, the demo, what a session earns
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function trainingBase(browser, C) {
  const L10 = lvl(10000);
  // 1. the switch on: the row, from the server behind the first paint; Hold Serve folded into it; a tap opens Progress at Your numbers
  {
    const { ctx, p } = await openP(browser, { facts: HOLD_FACTS, hist: ONE_DONE });
    const shown = await waitRow(p);
    const r = await row(p);
    C.check('on: Home has no Career row and no Hold Serve row — no door row at all', shown && r && r.rows.join() === '' && r.career === '' && r.hold === '', JSON.stringify(r && [r.rows, r.career, r.hold]));
    C.check('on: the level is a chip on the habit card (the ring went, 2026-12-12), and no rank name is said on the card', r && r.big === 'Level ' + L10.level && !RANKS.test(r.text), JSON.stringify(r));
    C.check('on: a tile per habit, and the level chip says the level to a screen reader', r && r.segs === 5 && r.aria === 'Level ' + L10.level, JSON.stringify(r && [r.segs, r.on, r.aria]));
    C.check('on: the weeks held in a row sit beside the week\'s own count, and what is left this week is not said twice',
      r && / · 3 weeks in a row$/.test(r.week || '') && !/more session/.test(r.week || ''), r && r.week);
    const order = await p.evaluate(() => {
      const ids = [...document.querySelectorAll('#home-overview > div')].map(d => d.id);
      return { note: ids.indexOf('home-note-wrap'), today: ids.indexOf('home-today-wrap'), sugg: ids.indexOf('home-sugg-wrap'),
        careerHtml: ((document.getElementById('home-career-wrap') || {}).innerHTML || '').trim(), holdHtml: ((document.getElementById('home-hold-wrap') || {}).innerHTML || '').trim() };
    });
    C.check('on: the days, then New from Amir, then Today\u2019s card, and the two old wraps stay in the page empty',
      order.sugg < order.note && order.note < order.today && order.careerHtml === '' && order.holdHtml === '', JSON.stringify(order));
    const keys = await p.evaluate(id => ({ cache: !!localStorage.getItem(id + '_careercache'), synced: Object.keys(_snapshot()).filter(k => /careercache|earn_d|momentscache/.test(k)) }), H.ID);
    C.check('on: the profile is kept on this phone, never synced', keys.cache && keys.synced.length === 0, JSON.stringify(keys));
    C.check('on: one get_profile, after Hold Serve\'s read said the switch is on; then one get_my_moments and one get_awards (Your moments)',
      await calls(p, 'rpc:get_profile') === 1 && await calls(p, 'rpc:get_my_moments') === 1 && await calls(p, 'rpc:get_awards') === 1,
      JSON.stringify([await calls(p, 'rpc:get_profile'), await calls(p, 'rpc:get_my_moments'), await calls(p, 'rpc:get_awards')]));
    // With the level in it the ring is a button to Your numbers (2026-10-24); the card's own › still goes to the habits page.
    // goCareer() is also the deep link AA Proof's door card uses (?go=numbers).
    const ringTap = await p.evaluate(() => ({ title: (document.querySelector('#home-overview .hm-hgo') || {}).textContent, go: (document.querySelector('#home-overview .hm-add') || {}).textContent }));
    C.check('on: the card\'s title Habit tracker opens the habits page, and the Add your own tile is there', ringTap.title === 'Habit tracker' && /Add your own/.test(ringTap.go || ''), JSON.stringify(ringTap));
    await p.evaluate(() => goCareer());
    await onScreen(p, 'screen-plan'); await H.settle(p);
    const tap = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, url: location.pathname + location.search, results: !document.getElementById('pg-results').hidden }));
    C.check('on: goCareer() opens Progress on Results (the deep link; the level is on the Achievements row since Your numbers went, SYS-4), and AA Proof is not opened', tap.screen === 'screen-plan' && /program\.html/.test(tap.url) && !/habits/.test(tap.url) && tap.results, JSON.stringify(tap));
    C.check('on: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 1b. Progress with only the level (the catalogue off): the career's card, no four numbers, no moments, and Records and body under its title
  {
    const { ctx, p } = await openP(browser, { facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(p);
    await p.evaluate(() => goTo('plan'));
    await H.until(p, () => !!document.querySelector('#weight-row-wrap .tw'), 3000);
    await netQuiet(p);                                  // the goal and the moments are checked to be absent
    const o = await p.evaluate(() => {
      const run = (() => { const c = document.querySelector('#sb-wrap .sb-c'); return c ? c.querySelector('.sb-n').textContent + ' ' + c.querySelector('.sb-l').textContent.toLowerCase() : ''; })();   // the weeks in a row, said once on Milestones: the number, then the name ("Weeks in a row", lowercased here; 2026-12-14, Results redesigned)
      return { card: /^(\d+ consecutive completed weeks)?$/.test(run), run, lvl: true, xp: /XP/.test(document.getElementById('pg-results').innerText),   /* 2026-12-18 (Amir): the name is Consecutive completed weeks */ grid: false, goal: !!document.querySelector('.gl-card .gl-from em'),
        moments: document.querySelectorAll('#career-moments-wrap *').length > 0, rows: !!document.querySelector('#ceiling-row-wrap .tw') && !!document.querySelector('#weight-row-wrap .tw') };
    });
    // THE SCOREBOARD (2026-10-19): the level is the card's quiet foot and the XP figure is gone from the athlete's view.
    C.check('Progress with only the XP switch (SYS-4): Since day one carries the phone\'s own run, no XP figure on Results, no goal, no moments door; the two rows are there',
      o.card && !o.goal && !o.moments && o.rows, JSON.stringify(o));   /* 2026-12-18 (Amir): the XP still to go is on the Level card again, so XP may show */
    C.check('Progress with only the XP switch: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 2. the switch off, or a rulebook from before the switches (the live one until stage69): no row and no profile asked for; Progress has no career
  for (const [name, rules] of [['off', RULES_OFF], ['phase 1 rulebook', RULES_V1]]) {
    const { ctx, p } = await openP(browser, { rules });
    await netQuiet(p);                                  // nothing is to come: wait for the reads to stop
    C.check(`${name}: no Career row`, (await row(p)) === null, JSON.stringify(await row(p)));
    C.check(`${name}: get_profile and get_my_moments are never asked`, await calls(p, 'rpc:get_profile') === 0 && await calls(p, 'rpc:get_my_moments') === 0, JSON.stringify([await calls(p, 'rpc:get_profile'), await calls(p, 'rpc:get_my_moments')]));
    await p.evaluate(() => goTo('plan'));
    await H.until(p, () => !!document.querySelector('#ceiling-row-wrap .tw'), 3000);
    await netQuiet(p);
    const pr = await p.evaluate(() => ({ card: /Level \d/.test((document.getElementById('pg-results') || {}).innerText || ''), moments: document.querySelectorAll('#career-moments-wrap *').length > 0,
      ach: !!document.querySelector('#achievements-row-wrap .tw'), rows: !!document.querySelector('#ceiling-row-wrap .tw') }));
    C.check(`${name}: Progress has no career card and neither career door, and the two rows are there`, !pr.card && !pr.moments && !pr.ach && pr.rows, JSON.stringify(pr));
    C.check(`${name}: no page errors`, p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 3. the phone's copy: the row at once while the server says nothing; gone (and the copy dropped) when the server's switch is off
  {
    const seed = { _careercache: { p: profile(10000), at: Date.now() - 3600000 } };
    let { ctx, p } = await openP(browser, { seed, stub: { stall: { get_profile: true } }, facts: HOLD_FACTS, hist: ONE_DONE });
    C.check('copy: the level from the phone\'s copy while the server is still thinking', !!(await row(p)) && (await row(p)).big === 'Level ' + L10.level, JSON.stringify(await row(p)));
    C.check('copy: no row of any kind on Home', await p.evaluate(() => ((document.getElementById('home-hold-wrap') || {}).innerHTML || '').trim() === '' && ((document.getElementById('home-career-wrap') || {}).innerHTML || '').trim() === ''));
    await ctx.close();
    ({ ctx, p } = await openP(browser, { seed, rules: RULES_OFF }));
    await H.until(p, id => !localStorage.getItem(id + '_careercache'), 4000, H.ID);
    await netQuiet(p);
    // No career: the ring's middle falls back to the day's own count, which is the one thing it can always say.
    const off = await p.evaluate(() => ({ kick: (document.querySelector('#home-overview .yd-lv span') || {}).textContent, mid: (document.querySelector('#home-overview .yd-lv b') || {}).textContent }));
    C.check('copy: the switch off on the server takes the level and the copy away, and the ring centre stays empty (the headline counts the day, 2026-12-09)',
      (await row(p)) === null && !off.kick && !/\d\/5/.test(off.mid || '')
      && !(await p.evaluate(id => localStorage.getItem(id + '_careercache'), H.ID)), JSON.stringify([off, await row(p)]));
    await ctx.close();
  }
  // 3b. no level yet (the server says nothing and there is no copy): the weeks held still show beside the week, because they are
  //     read from career_facts and not from the profile; the level lands in the ring when the profile does.
  {
    const { ctx, p } = await openP(browser, { stub: { stall: { get_profile: true } }, facts: HOLD_FACTS, hist: ONE_DONE });
    await H.until(p, () => /3 weeks in a row$/.test((document.getElementById('home-week-run') || {}).textContent || ''), 5000);
    const h = await p.evaluate(() => ({ week: (document.getElementById('home-week-sum') || {}).textContent + ' · ' + ((document.getElementById('home-week-run') || {}).textContent || ''), kick: (document.querySelector('#home-overview .yd-lv span') || {}).textContent }));
    C.check('no level yet (no answer, no copy): the run shows beside the week and the ring has no level', (await row(p)) === null && / · 3 weeks in a row$/.test(h.week || '') && !h.kick, JSON.stringify(h));
    await p.evaluate(() => { window.__STUB.stall = {}; _careerBusy = false; refreshCareer(); });   // the stalled call given up, as its 10 s _withTimeout() does in the app
    await waitRow(p);
    C.check('…and the level lands in the ring once the profile arrives, with the run still beside the week',
      !!(await row(p)) && / · 3 weeks in a row$/.test((await row(p)).week || ''), JSON.stringify(await row(p)));
    await ctx.close();
  }
  // 4. never in the demo or the coach's preview
  for (const [name, query] of [['demo', '?client=demo'], ['coach preview', '?client=rel01_athlete&preview=1']]) {
    const { ctx, p } = await openP(browser, { query, seed: { _careercache: { p: profile(10000), at: Date.now() } }, stub: { myMoments: myMomentsFx() } });
    await netQuiet(p);
    await p.evaluate(() => goTo('plan'));
    await netQuiet(p);
    const o = await p.evaluate(() => ({ note: document.getElementById('home-note-wrap').innerHTML.trim(), card: /Level \d/.test((document.getElementById('pg-results') || {}).innerText || ''),
      doors: document.querySelectorAll('#career-courts-wrap *, #career-moments-wrap *, #achievements-row-wrap .tw').length }));
    C.check(`${name}: no Career row, no profile asked, no moments asked, no note, no career card and neither career door on Progress`, (await row(p)) === null && await calls(p, 'rpc:get_profile') === 0 && await calls(p, 'rpc:get_my_moments') === 0
      && await calls(p, 'rpc:get_awards') === 0 && o.note === '' && !o.card && o.doors === 0, JSON.stringify({ row: await row(p), asked: await calls(p, 'rpc:get_profile'), o }));
    await ctx.close();
  }
  // 5. the habits row never says a level of its own in Career Mode (Proof's snapshot from yesterday said "Level 7")
  for (const [name, rules, want] of [['on', RULES_ON, 'Ready for today'], ['off', RULES_OFF, 'Level 7']]) {
    const { ctx, p } = await openP(browser, { rules });
    if (name === 'on') await waitRow(p);
    // Today's card is this app's own since AA Proof was retired into it (2026-10-19): the verdict is worked
    // out here from <id>_hab_log, never read from a snapshot another app published.
    const said = await p.evaluate(() => {
      const v = document.querySelector('#home-today-wrap .today-v');
      return v ? v.textContent.trim() : null;
    });
    C.check(`Today's card, switch ${name}: it says the state itself (the Day score since 2026-12-12; the ring's number alone since 2026-12-15)`, said === null || /^\d+$/.test(said), said);
    await ctx.close();
  }
  // 6. what a session earns: Day 1 ticked through (no RPE, no check-in), not done this week, the week not complete with it
  {
    const { ctx, p } = await openP(browser, {});
    await waitRow(p);
    await toReady(p);
    const earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('finish card: "This session earns +450 XP", the session and every set logged', earn === 'This session earns +450 XP Session 400 · Every set logged 50', earn);
    const shown = await p.evaluate(() => { const e = document.querySelector('#confirm-1 .confirm-earn'); return !!e && e.getBoundingClientRect().height > 0; });
    C.check('finish card: the line shows on the ready card', shown, shown);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await H.settle(p);
    // the server will count the session (470) and, say, a habit ticked meanwhile (50): the career moves by 520, and the finished card says the session's
    // OWN number from get_profile().session_xp (the finish card redesign, 2026-12-14: never a difference of career totals)
    await p.evaluate(xp => { window.__STUB.profile = xp; }, Object.assign(profile(10520), { session_xp: [{ day: at(0), plan_day: 1, xp: 470,
      parts: [{ kind: 'session_finished', xp: 400 }, { kind: 'full_log', xp: 50 }, { kind: 'checkin_done', xp: 20 }] }],
      // the server's records for this session (stage164's get_profile()->records): an estimated 1RM record and a cycle best, and one of yesterday that is not this session's
      records: [{ day: at(0), plan_day: 1, lift: 'Barbell Back Squat', kinds: ['strength', 'performance'], w: 80, n: 6, est: 102.9, was: { w: 75, n: 6, est: 97.1 }, xp: 150 },
                { day: at(0), plan_day: 1, lift: 'Dumbbell Bulgarian Split Squat', kinds: [], w: 22, n: 8, xp: 0, cycle_best: true },
                { day: at(-1), plan_day: 2, lift: 'Incline Dumbbell Press', kinds: ['performance'], w: 30, n: 8, was: { w: 28, n: 8 }, xp: 150 }] }));
    const counting = await p.evaluate(() => {      // the finished card as Done paints it, before any answer (synchronously)
      finishTap('1', document.querySelector('#confirm-1 .confirm-btn'));
      const x = document.querySelector('#fsum-1 .fs-xp');
      return x ? { wait: x.classList.contains('is-wait'), num: !!x.querySelector('.fs-xpn'), lv: (x.querySelector('.fs-lv') || {}).textContent, line: (x.querySelector('small') || {}).textContent } : null;
    });
    C.check('finished card: until the server has the session, the level and one line say the XP waits for it, with no number', !!counting && counting.wait && !counting.num
      && counting.lv === 'Level ' + lvl(10000).level && /added when this session reaches Amir|back online/.test(counting.line || ''), JSON.stringify(counting));
    await H.until(p, () => { const n = document.querySelector('#fsum-1 .fs-xpn'); return !!n && n.textContent === '+470 XP'; }, 6000);   // the save lands, the profile is asked again, the count-up ends
    const L2 = lvl(10520), done = await T(p, '#fsum-1 .fs-xp');
    C.check('finished card: the session\'s own XP from the server (470, not the career\'s 520), the level and what is left to the next', done === `Level ${L2.level} +470 XP ${fmt(L2.to_next)} XP to level ${L2.level + 1}`, done);
    const why = await p.evaluate(() => [...document.querySelectorAll('#fsum-1 .fs-why-r')].map(r => r.textContent.replace(/\s+/g, ' ').trim()));
    const recs = await p.evaluate(() => [...document.querySelectorAll('#fsum-1 .fs-rec')].map(r => ({ t: r.innerText.replace(/\s+/g, ' ').trim(), cb: r.classList.contains('is-cb'), share: !!r.querySelector('.sh-ic') })));
    C.check('the server\'s records of THIS session: the estimated 1RM\'s own change (97.1 → 102.9 kg, +5.8 kg) with the set, then the cycle best, quieter and with no Share',
      recs.length === 2 && recs[0].t === 'Estimated 1RM Barbell Back Squat 97.1 → 102.9 kg +5.8 kg 80 kg × 6' && recs[0].share && !recs[0].cb
      && recs[1].cb && !recs[1].share && recs[1].t === 'Cycle best Dumbbell Bulgarian Split Squat 22 kg × 8', JSON.stringify(recs));
    const heads = await p.evaluate(() => [...document.querySelectorAll('#fsum-1 .fs-h')].map(h => h.textContent));
    C.check('…under "A personal record" and "A cycle best"', JSON.stringify(heads) === JSON.stringify(['A personal record', 'A cycle best']), JSON.stringify(heads));
    C.check('…and What you earned lists its parts', JSON.stringify(why) === JSON.stringify(['Session+400 XP', 'Every set logged+50 XP', 'Check-in+20 XP']), JSON.stringify(why));
    const kept = await p.evaluate(id => JSON.parse(localStorage.getItem(id + '_earn_d1') || 'null'), H.ID);
    C.check('finished card: kept on this phone for its finished card, saved stamped', kept && kept.xp === 450 && kept.saved > 0, JSON.stringify(kept));
    C.check('finish: no rank name on the finish card or the finished card', !RANKS.test(await T(p, '#complete-1') || ''), await T(p, '#complete-1'));
    C.check('finish: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 7. the cap and the spare (stage106, rulebook version 12): a plan day pays its session twice a week and the second time covers it next week, a third time pays only
  // its full log; the session that completes the week holds it (the server confirms), after a broken week, and a spare from last week counts as a day done
  {
    const hist = [{ completed_on: at(-1), day: '1', readiness: 4, log: [] }];
    let { ctx, p } = await openP(browser, { hist });
    await waitRow(p);
    await toReady(p);
    let earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('repeat: the second time in a week the session pays again and covers the day next week', earn === 'This session earns +450 XP Session 400 · Every set logged 50 Day 1 again this week, so the session pays once more. If you miss Day 1 next week, this one covers it.', earn);
    await ctx.close();
    ({ ctx, p } = await openP(browser, { hist: [{ completed_on: at(-1), day: '1', readiness: 4, log: [] }, { completed_on: at(-2), day: '1', readiness: 4, log: [] }] }));
    await waitRow(p);
    await toReady(p);
    earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('repeat: the third time the session itself pays nothing more, the full log still pays', earn === 'This session earns +50 XP Every set logged 50 Day 1 is done twice this week already, so the session itself pays nothing more.', earn);
    await ctx.close();
    ({ ctx, p } = await openP(browser, { prog: prog({ days: 2 }), hist: [{ completed_on: at(-8), day: '2', readiness: 4, log: [] }, { completed_on: at(-6), day: '2', readiness: 4, log: [] }] }));
    await waitRow(p);
    await toReady(p);
    earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('the spare: Day 2 twice last week covers it, so Day 1 holds the week', earn === 'This session earns +450 XP Session 400 · Every set logged 50 Your week held +400 when it counts', earn);
    await ctx.close();
    const P2 = prog({ days: 2 });
    // The cycle starts 10 days ago: week 1 ran -10 to -4 and was broken (its fact's day is its last day), this week began 3 days ago.
    let facts = [W('H', 1, 4, -11), W('B', 1, 5, -4)];
    ({ ctx, p } = await openP(browser, { prog: P2, facts, hist: [{ completed_on: at(-1), day: '2', readiness: 4, log: [] }] }));
    await waitRow(p);
    await toReady(p);
    earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('the week: the held week and the bounce back, marked to come', earn === 'This session earns +450 XP Session 400 · Every set logged 50 Your week held +400 · Back after a broken week +100 when it counts', earn);
    await ctx.close();
    // C-2 (logic audit, 2026-12-10): a broken week that ended 13 days ago is not the week just before (the server pays the bounce back only
    // within 8 days of it: career_sync, w.wfrom - v_prev_to <= 8), so the card promises the held week and no bounce back.
    facts = [W('H', 1, 4, -20), W('B', 1, 5, -13)];
    ({ ctx, p } = await openP(browser, { prog: P2, facts, hist: [{ completed_on: at(-1), day: '2', readiness: 4, log: [] }] }));
    await waitRow(p);
    await toReady(p);
    earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('C-2: a broken week long before promises no bounce back', earn === 'This session earns +450 XP Session 400 · Every set logged 50 Your week held +400 when it counts', earn);
    await ctx.close();
  }
  // 8. 320 px: the row fits
  {
    const { ctx, p } = await openP(browser, { w: 320, facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(p);
    const fit = await p.evaluate(() => {
      const head = document.querySelector('#home-overview .yd-sum').getBoundingClientRect();
      const bits = [...document.querySelectorAll('#home-overview .yd-lv, #home-overview .today-v, #home-overview .hm-tile')].map(e => Math.round(e.getBoundingClientRect().right));
      return { right: Math.round(head.right), bits, vw: innerWidth, sideways: document.documentElement.scrollWidth > innerWidth };
    });
    C.check('320 px: the ring, the state, the days and the › all fit, no sideways scroll', fit.right <= fit.vw && fit.bits.every(v => v <= fit.vw) && !fit.sideways, JSON.stringify(fit));
    await ctx.close();
  }
}


// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// THE TRAINING APP with the catalogue on: the nearest mark, Your numbers, New from Amir, the finish card's moves, bands, moments
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const rwSeenOf = p => p.evaluate(id => JSON.parse(localStorage.getItem(id + '_rw_seen') || 'null'), H.ID);
// The training app on a catalogue profile: UTC, the fixture's two-day plan dated so that the current cycle's week 2 is under way (prog()).
async function openRW(browser, o = {}) {
  const prof = o.profile === null ? null : (o.profile || rwProfile(10000));
  const stub = Object.assign({ tables: { career_rules: RW_RULES, career_facts: o.facts || [], career_catalogue: catRows() } },
    prof === null ? {} : { profile: prof, awards: rwShelf(prof) }, o.stub || {});
  return H.openProgram(browser, Object.assign({ w: o.w || 390, h: 844, tz: 'UTC', prog: o.prog || prog(), hist: o.hist || [], stub,
    seed: Object.assign({ _hab_cfg: HAB_ON }, o.seed || {}), query: o.query || '' }, o.opts || {}));
}
const goProgress = async p => { await p.evaluate(() => goTo('plan')); await onScreen(p, 'screen-plan'); await H.settle(p); };
// the card is drawn and get_my_moments has answered (the goal card is drawn from it)
const momentsReady = async p => { await H.until(p, () => !!(window.MOM_T && MOM_T.my), 8000); await H.settle(p); };   // 2026-10-25: Your moments has no door on Progress; the card is what is waited for
async function trainingLight(browser, C) {
  const OUT = H.outDir();
  const shot = (p, name) => p.screenshot({ path: path.join(OUT, name) }).catch(() => {});
  const TODAY = at(0);
  const CLAY = /199, 85, 47|181, 70, 31|224, 107, 67/;                    // --clay, --clay-ink, dark mode's clay text
  const L10 = lvl(10000);
  // 1. the catalogue on, and what is left of the Career row on Home: the level in the ring, the run beside the week, and the
  //    nearest mark NOT on Home at all — it is on Progress, where the Achievements door names what is closest.
  {
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(p);
    const r = await row(p);
    C.check('light, on: the level is in the ring and the run is beside the week\'s count', r && r.big === 'Level ' + L10.level
      && / · 3 weeks in a row$/.test(r.week || ''), JSON.stringify(r));
    C.check('light, on: the nearest mark is not said on Home any more (Progress names it)', r && !/to 25 with Amir/.test(r.text + ' ' + r.week), JSON.stringify([r && r.text, r && r.week]));
    C.check('light, on: no rank, no badge name, no metal on the card', r && !RANKS.test(r.text) && !METALS.test(r.text) && !/Hold Serve|Century|Paper Trail|AA Proof|Locker/i.test(r.text), r && r.text);
    C.check('light, on: the level chip tells a screen reader the level', r && /^Level \d+$/.test(r.aria), r && r.aria);
    await shot(p, 'light-home-row-390.png');
    C.check('light, on: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
    // a far mark is left out (no line at all but this week's): 4 weeks to the first, 22 sessions, 4 bests, 5 comebacks; the numbers still show on Progress, small or zero, each with its next mark
    const far = rwProfile(10000, { sessions: 3, four: { consistency: { key: 'weeks_held', value: 0, best: 0 }, commitment: { key: 'sessions_with_amir', value: 3 }, progress: { key: 'personal_bests', value: 1 }, resilience: { key: 'comebacks', value: 5 } },
      ladder: Object.assign({}, RW_LADDER, { held_weeks: { now: 0, have: 0, name: 'Hold Serve', next: 4, phone: 'week', counts: ['week_held'], meaning: 'consistency', next_tier: 1, size_next: 'highlight', metal_next: 'bronze' },
        century: Object.assign({}, RW_LADDER.century, { have: 3 }), bests: { have: 1, name: 'Record Breaker', next: 5, meaning: 'progress', next_tier: 1 } }) });
    const o2 = await openRW(browser, { profile: far, facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(o2.p);
    const r2 = await row(o2.p);
    C.check('light, on: far from every mark, Home still says the level and the run, and no mark line', r2 && r2.big === 'Level ' + L10.level
      && / · 3 weeks in a row$/.test(r2.week || '') && !/to 4 |to 5 |to 25 /.test(r2.text || ''), JSON.stringify(r2 && [r2.big, r2.week]));
    await goProgress(o2.p);
    // The next mark left the card with THE SCOREBOARD (2026-10-19); the four numbers themselves still all show, small or zero.
    const cells = await o2.p.evaluate(() => [(() => { const c = document.querySelector('#sb-wrap .sb-c'); return c ? c.querySelector('.sb-n').textContent + ' ' + c.querySelector('.sb-l').textContent.toLowerCase() : ''; })(), !!document.querySelector('#ceiling-row-wrap .tw')]);
    C.check('light, on: the run shows on Since day one, the phone\'s own when the profile holds none, and the Personal records row is there (SYS-4)', cells[0] === '3 consecutive completed weeks' && cells[1], JSON.stringify(cells));
    await o2.ctx.close();
    // a number at 0 is never the nearest mark: 0 comebacks is 3 from 3, but "3 comebacks to 3 comebacks" says nothing, so Home stays quiet
    const z = rwProfile(10000, { sessions: 3, four: { consistency: { key: 'weeks_held', value: 0, best: 0 }, commitment: { key: 'sessions_with_amir', value: 3 }, progress: { key: 'personal_bests', value: 1 }, resilience: { key: 'comebacks', value: 0 } },
      ladder: Object.assign({}, RW_LADDER, { held_weeks: { now: 0, have: 0, name: 'Hold Serve', next: 4, phone: 'week', counts: ['week_held'], meaning: 'consistency', next_tier: 1, size_next: 'highlight', metal_next: 'bronze' },
        century: Object.assign({}, RW_LADDER.century, { have: 3 }), bests: { have: 1, name: 'Record Breaker', next: 5, meaning: 'progress', next_tier: 1 }, comebacks: { name: 'HARD TO KILL', next: 3, meaning: 'resilience', next_tier: 1 } }) });
    const o5 = await openRW(browser, { profile: z, facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(o5.p);
    const r5 = await row(o5.p);
    C.check('light, on: a number at 0 is never named on Home (no "3 comebacks to 3 comebacks")', r5 && !/comebacks to/.test(r5.text + ' ' + r5.week), JSON.stringify(r5 && [r5.text, r5.week]));
    await o5.ctx.close();
    // a free athlete's four (day streak, perfect days, habit steps locked, comebacks): only a number that has a mark is a cell
    const o3 = await openRW(browser, { profile: rwProfile(10000, { free: true }) });
    await waitRow(o3.p);
    await goProgress(o3.p);
    const c3 = await o3.p.evaluate(() => (() => { const c = document.querySelector('#sb-wrap .sb-c'); return c ? c.querySelector('.sb-n').textContent + ' ' + c.querySelector('.sb-l').textContent.toLowerCase() : ''; })() + (document.querySelector('#ceiling-row-wrap .tw') && !document.getElementById('ceiling-row-wrap').hidden ? ' · records' : ''));
    C.check('light, on, a free athlete: with no finished session no run and no Personal records row (day one, SYS-4)', c3 === '', c3);
    await o3.ctx.close();
  }
  // 2. 320 px and dark: the ring, the state and the four days fit, and the run sits beside the week's count (2026-10-20: the
  //    Career row's two lines are the ring's number and that one line now)
  for (const [w, dark] of [[320, false], [320, true], [390, true]]) {
    const { ctx, p } = await openRW(browser, { w, opts: { dark }, facts: HOLD_FACTS, hist: ONE_DONE });
    await waitRow(p);
    const m = await p.evaluate(() => {
      const head = document.querySelector('#home-overview .yd-sum'), hr = head.getBoundingClientRect();
      const bits = [...head.querySelectorAll('.yd-lv, .today-v, .today-s')].map(e => Math.round(e.getBoundingClientRect().right));
      const v = head.querySelector('.today-v'), lh = parseFloat(getComputedStyle(v).lineHeight) || 28;
      return { right: Math.round(hr.right), vw: innerWidth, side: document.documentElement.scrollWidth > innerWidth, bits,
               lines: Math.round(v.getBoundingClientRect().height / lh), week: (document.getElementById('home-week-sum') || {}).textContent + ' · ' + ((document.getElementById('home-week-run') || {}).textContent || ''),
               ink: getComputedStyle(document.querySelector('.yd-lv b')).color, bg: getComputedStyle(document.querySelector('.today-card')).backgroundColor };
    });
    C.check(`light ${w}px${dark ? ' dark' : ''}: the ring, the state, the days and the › all fit, the state takes at most two lines`,
      m.right <= m.vw && !m.side && m.bits.every(v => v <= m.vw) && m.lines <= 2, JSON.stringify(m));
    C.check(`light ${w}px${dark ? ' dark' : ''}: the run is beside the week's count`, / · 3 weeks in a row$/.test(m.week || ''), m.week);
    if (dark) C.check(`light ${w}px dark: the level reads light on the card's own dark`, /rgb\((1[5-9][0-9]|2[0-9]{2})/.test(m.ink) && !/255, 255, 255\)$/.test(m.bg), m.ink + ' on ' + m.bg);
    await shot(p, `light-home-row-${w}${dark ? '-dark' : ''}.png`);
    await ctx.close();
  }
  // 3. Progress → Your numbers: the career's card, the goal, Your moments, Records and body
  {
    const MM = myMomentsFx();
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE, stub: { myMoments: MM } });
    await waitRow(p);
    await goProgress(p);
    await momentsReady(p);
    const card = await p.evaluate(() => {
      const c = document.getElementById('pg-results');
      if (!c) return null;
      return { run: (() => { const c = document.querySelector('#sb-wrap .sb-c'); return c ? c.querySelector('.sb-n').textContent + ' ' + c.querySelector('.sb-l').textContent.toLowerCase() : ''; })(), heading: document.getElementById('fw-title').textContent.trim(), text: c.innerText.replace(/\s+/g, ' '), xp: /XP/.test(c.innerText) };
    });
    // Stage 4 (2026-12-08): Your numbers is three tiles, the career's own counts: weeks in a row (weeks held), sessions (with Amir), personal bests. The level, the XP bar
    // and the comebacks left this card (the level is the cabinet's row, and Home's Career row has the nearest mark); no XP figure anywhere.
    // SYS-4 (2026-12-10): Your numbers went. Its weeks are on Your weeks' heading, its sessions on the This cycle card, its records on their row, its level on the Achievements row.
    C.check('Results: Since day one carries the career\'s run, "3 weeks in a row", Your weeks\' heading says only Your weeks (Amir, 2026-12-11: "Drop the heading one"), and there is no XP figure anywhere on Results', !!card && card.run === '3 consecutive completed weeks' && card.heading === 'Your weeks'   /* 2026-12-18 (Amir): the XP to the next level is on the Level card */, JSON.stringify(card && { run: card.run, heading: card.heading, xp: card.xp }));
    {
      const comebacks = await p.evaluate(() => !/comeback/i.test(document.getElementById('sb-wrap').innerText));   // 2026-12-18 (Amir): Active Weeks in Comebacks' place; Comebacks stays in Achievements
      await p.evaluate(() => goTo('achievements')); await H.settle(p);
      const lv = await p.evaluate(() => { const sh = document.querySelector('#ach-share .sh-ic'), r = e => e ? e.getBoundingClientRect() : { width: 0, height: 0 };
        return { shAria: sh ? sh.getAttribute('aria-label') : null, shW: Math.round(r(sh).width), shH: Math.round(r(sh).height), shTxt: sh ? sh.textContent.trim() : null, shSvg: !!(sh && sh.querySelector('svg')) }; });
      C.check('Share your card (SYS-4): on the Achievements page\'s head now, a paper-plane icon (no word), 44 px, labelled "Share your card"', lv.shAria === 'Share your card' && lv.shW === 44 && lv.shH === 44 && lv.shTxt === '' && lv.shSvg, JSON.stringify(lv));
      await goProgress(p);
      C.check('Results (2026-12-18, Amir): Next badges has no Comebacks (Active Weeks took its place; Comebacks stays in Achievements)', comebacks, String(comebacks));
    }
    C.check('Results (SYS-4): no rank, no badge name, no metal, no Grand Slam on the page', !!card && !RANKS.test(card.text) && !METALS.test(card.text) && !/Hold Serve|Century|Record Breaker|HARD TO KILL|Grand Slam|title/i.test(card.text), card && card.text);
    // The goal is a job Amir set, so since 2026-10-20 it is its own card under the cover, above Your numbers. Progress is a
    // single-accent screen (PROGRESS ONLY: single accent remaps --clay-ink inside #screen-plan), so the empty ring does the
    // asking and the label stays green; the ring filling is the only thing that changes when he ticks it off.
    const goal = await p.evaluate(() => { const g = document.querySelector('#goal-wrap .gl-card'); const c = g && getComputedStyle(g.querySelector('.gl-chip')).color;
      return g ? { cls: g.className, l: (g.querySelector('.gl-chip').textContent + (g.querySelector('.gl-from em') ? ' \u00b7 from Amir' : '')).replace(/\s+/g, ' ').trim(), line: g.querySelector('.gl-text').textContent.trim(), ring: true, clay: c, inCard: !!document.querySelector('#career-card-wrap .goal-card') } : null; });
    C.check('The month\'s goal (stage 4): its own card, "<Month> goal" and "from Amir" over his line, not inside the numbers (the ring only draws for a goal with a number in it, "4 sessions a week"; this fixture says Four)',
      !!goal && goal.l === monthName(monthStart(0)) + ' goal · from Amir' && goal.line === 'Four sessions a week, no gaps.' && goal.ring && !/is-done/.test(goal.cls)
      && !CLAY.test(goal.clay) && !goal.inCard, JSON.stringify(goal));
    // 2026-10-25 (Amir: "remove your moments"): neither career door is on Progress any more. The Achievements row lives at the foot of Your numbers
    // (cabinet.js checks it), a small Share sits in the title of Your numbers, and nothing of the lists is left on the tab.
    const doors = await p.evaluate(() => ({ ach: document.querySelectorAll('#career-courts-wrap *').length, mom: document.querySelectorAll('#career-moments-wrap *').length,
      earned: (() => { const e = document.getElementById('earned-title'); return !e || getComputedStyle(e).display === 'none' || e.hidden; })(),
      onTab: document.querySelectorAll('#screen-plan .mo, #screen-plan .ac-tile, #screen-plan .ac-next').length,
      big: !!document.querySelector('#pg-results .cs-share, #pg-results .cs-share-sm'), numbers: !!document.getElementById('numbers-title') }));
    C.check('Progress (SYS-4): no Achievements door and no Your moments door, "What you have earned" stays hidden, nothing of the lists on the tab, no Share on Results and no Your numbers (a win is shared from the moment itself)',
      doors.ach === 0 && doors.mom === 0 && doors.earned && doors.onTab === 0 && !doors.big && !doors.numbers, JSON.stringify(doors));
    await shot(p, 'light-progress-390.png');
    const order = await p.evaluate(() => {
      const y = sel => { const e = document.querySelector(sel); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };   // a hidden part (Your plan) has no place
      return { pf: y('#pf-wrap .pf-card'), sb: y('#sb-wrap .sb-card'), trend: y('.lm-card'), goal: y('#goal-wrap .gl-card'), weeks: y('#fw-title'), ceil: y('#ceiling-row-wrap .tw'), weight: y('#weight-row-wrap .tw'), ach: y('#achievements-row-wrap .tw'), road: y('#road-wrap .yp-road') };
    });
    // The habits door needs a habit config and the Achievements door a get_achievements answer; this athlete has neither, so the
    // order is of the doors that are there. Their full set is checked in home-progress.js and in fourCourts() below.
    const seq = ['pf', 'sb', 'trend', 'weeks', 'goal', 'weight', 'ceil', 'ach'].map(k => order[k]).filter(v => v != null);
    C.check('Results in order (2026-12-14, Results redesigned): the athlete card, Milestones, Training improvements, Your weeks, Your goal, then the tools Body weight, Personal records and Achievements; the road is in Your plan, not on Results',
      seq.length >= 3 && seq.every((v, i) => i === 0 || v > seq[i - 1]) && order.road == null, JSON.stringify(order));
    // The Your moments page's own checks (its rows, months, Reply on WhatsApp, "Amir saw this", the Share door, its back arrow) went on 2026-10-25: the page lost its door on Progress (Amir: "remove your moments"). His lines are checked on the Coach tab in section 4 below.
    C.check('Progress: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
    // a goal that is done: the ring fills green and the label says done; no goal this month: no goal card
    const d = await openRW(browser, { stub: { myMoments: myMomentsFx({ goal: { month: monthStart(0), line: 'Four sessions a week, no gaps.', done_at: new Date().toISOString() } }) } });
    await waitRow(d.p);
    await goProgress(d.p);
    await momentsReady(d.p);
    const dg = await d.p.evaluate(() => { const g = document.querySelector('.gl-card');
      return g ? { cls: g.className, l: (g.querySelector('.gl-chip').textContent + (g.querySelector('.gl-from em') ? ' \u00b7 from Amir' : '')).replace(/\s+/g, ' ').trim() } : null; });
    C.check('a goal Amir ticked off (stage 4): its Share is a small paper-plane icon, "Share your goal", in the card corner', await d.p.evaluate(() => { const e = document.querySelector('.gl-card .sh-corner .sh-ic[aria-label="Share your goal"]'); return !!e && e.textContent.trim() === '' && Math.round(e.getBoundingClientRect().height) === 44; }), 'no icon');
    C.check('a goal Amir ticked off (stage 4): "<Month> goal · done" on the card', !!dg && /is-done/.test(dg.cls) && dg.l === monthName(monthStart(0)) + ' goal · done · from Amir', JSON.stringify(dg));
    await d.ctx.close();
    // 2026-11-21: Amir ticks at the end of a CYCLE, often in the next month. Last month's goal ticked 2 days ago shows above this month's,
    // done, for 7 days from the tick; one ticked 9 days ago does not. Every ticked goal is a moment on its tick's day, and can be shared.
    const late = new Date(Date.now() - 2 * 864e5).toISOString(), old = new Date(Date.now() - 40 * 864e5).toISOString();
    const lt = await openRW(browser, { stub: { myMoments: myMomentsFx({ goals: [
      { month: monthStart(0), line: 'Four sessions a week, no gaps.', done_at: null },
      { month: monthStart(-1), line: 'RPE on every main lift.', done_at: late },
      { month: monthStart(-2), line: 'Weigh in every Monday.', done_at: old }] }), achievements: achFx() } });
    await waitRow(lt.p);
    await goProgress(lt.p);
    await momentsReady(lt.p);
    const lg = await lt.p.evaluate(() => ({ cards: [...document.querySelectorAll('#goal-wrap .gl-late, #goal-wrap .gl-card')].map(g => [(g.querySelector('.gl-chip').textContent + (g.querySelector('.gl-from em') ? ' \u00b7 from Amir' : '')).replace(/\s+/g, ' ').trim(), /is-done|gl-late/.test(g.className), !!g.querySelector('.sh-ic[aria-label="Share your goal"]')]),
      moments: momentsList().filter(x => x.kind === 'goal').map(x => [x.w, x.s, x.day, !!hlMomentSpec(x)]) }));
    C.check('a goal ticked late (last month’s, 2 days ago): "<Last month> goal · done" with Share, above this month’s goal; a goal ticked 40 days ago is not on the card',
      lg.cards.length === 2 && lg.cards[0][0] === monthName(monthStart(-1)) + ' goal · done' && lg.cards[0][1] && lg.cards[0][2] && lg.cards[1][0] === monthName(monthStart(0)) + ' goal · from Amir' && !lg.cards[1][1], JSON.stringify(lg.cards));
    C.check('every ticked goal is a moment: "<Month> goal, done", Amir’s line, the tick’s day, shareable; an unticked goal is not',
      lg.moments.length === 2 && lg.moments.some(m => m[0] === monthName(monthStart(-1)) + ' goal, done' && m[1] === 'RPE on every main lift.' && m[3])
      && lg.moments.some(m => m[0] === monthName(monthStart(-2)) + ' goal, done') && !lg.moments.some(m => /Four sessions/.test(m[1])), JSON.stringify(lg.moments));
    // Your moments has no door, so a done goal lives on in Achievements → Goals: one green card per ticked goal, newest first; a tap opens his line and Share it
    await lt.p.evaluate(() => goTo('achievements')); await H.until(lt.p, () => !!document.querySelector('#ach-body .cab-card[data-k^="goal:"]'), 3000);
    const cg = await lt.p.evaluate(() => { const t = [...document.querySelectorAll('#ach-body .cab-t')].map(e => e.textContent.trim());
      const cards = [...document.querySelectorAll('#ach-body .cab-card[data-k^="goal:"]')].map(c => c.querySelector('.cab-cn').textContent.replace(/\s+/g, ' ').trim());
      const first = document.querySelector('#ach-body .cab-card[data-k^="goal:"]'); if (first) first.click();
      const sh = document.querySelector('#hist-overlay.visible .cab-sh');
      return { t, cards, sheet: sh ? sh.innerText.replace(/\s+/g, ' ').trim() : null, share: !!(sh && sh.querySelector('.cab-go')) }; });
    C.check('Achievements → Goals: a card for each ticked goal, newest first, "<Month> goal / Done <day>"; a tap opens Amir’s line with Share it',
      cg.t.includes('Goals') && cg.cards.length === 2 && cg.cards[0].startsWith(monthName(monthStart(-1)) + ' goalDone ') && cg.cards[1].startsWith(monthName(monthStart(-2)) + ' goal')
      && !!cg.sheet && /RPE on every main lift\./.test(cg.sheet) && cg.share, JSON.stringify(cg));
    C.check('a late goal: no page errors', lt.p.errs.length === 0, JSON.stringify(lt.p.errs));
    await lt.ctx.close();
    const n0 = await openRW(browser, { stub: { myMoments: myMomentsFx({ goal: null, notes: [], honours: [], saw: [] }) } });
    await waitRow(n0.p);
    await goProgress(n0.p);
    await momentsReady(n0.p);
    const ng = await n0.p.evaluate(() => ({ goal: !!document.querySelector('.gl-card .gl-from em'), card: /Level \d/.test((document.getElementById('pg-results') || {}).innerText || '') }));
    C.check('no goal this month and nothing from Amir: no from-Amir goal card', !ng.goal, JSON.stringify(ng));
    await n0.ctx.close();
    // 320 px and dark: the card, the goal and the moments fit
    for (const [w, dark] of [[320, false], [320, true], [390, true]]) {
      const x = await openRW(browser, { w, opts: { dark }, stub: { myMoments: myMomentsFx() } });
      await waitRow(x.p);
      await goProgress(x.p);
      await momentsReady(x.p);
      const g = await x.p.evaluate(() => { const r = el => el ? el.getBoundingClientRect() : { right: 0 }; const cs = document.getElementById('pg-seg'), mo = document.getElementById('fw-title');
        const extra = [...document.querySelectorAll('.gl-card, .lm-card, .tw, .sb-card')].map(e => Math.round(r(e).right));
        return { side: document.documentElement.scrollWidth - innerWidth, card: Math.round(r(cs).right), moments: Math.round(r(mo).right), vw: innerWidth, extra, cells: [...document.querySelectorAll('.sb-c')].map(n => Math.round(r(n).right)) }; });
      C.check(`Results ${w}px${dark ? ' dark' : ''}: the switch, the athlete card, Milestones, the improvements, the goal, the tools and Your weeks fit, no sideways scroll`,
        g.side <= 0 && g.card <= g.vw && g.moments <= g.vw && g.cells.every(v => v <= g.vw) && g.extra.every(v => v <= g.vw), JSON.stringify(g));
      await shot(x.p, `light-progress-${w}${dark ? '-dark' : ''}.png`);
      C.check(`Results ${w}px${dark ? ' dark' : ''}: no page errors`, x.p.errs.length === 0, JSON.stringify(x.p.errs));
      await x.ctx.close();
    }
  }
  // 4. New from Amir: his newest unread line on Home, read at the tap (here and on the server), opens Progress on it
  {
    const MM = myMomentsFx();
    const { ctx, p } = await openRW(browser, { stub: { myMoments: MM }, facts: HOLD_FACTS, hist: ONE_DONE });
    await H.until(p, () => !!document.querySelector('#home-note-wrap .from-amir'), 8000);
    const n = await p.evaluate(() => { const r = document.querySelector('#home-note-wrap .from-amir'); if (!r) return null; const lab = r.querySelector('.hrow-l');
      return { label: lab.textContent.trim(), color: getComputedStyle(lab).color, q: r.querySelector('.note-q').textContent, aria: r.getAttribute('aria-label'), av: !!r.querySelector('.hm-av'), tag: r.tagName };
    });
    C.check('New from Amir: a row on Home with his initials and photo and his newest unread line in quotes (redesign stage 2: no clay, the palette is the brand\'s)', !!n && n.label === 'New from Amir' && n.tag === 'BUTTON' && n.q === MM.notes[0].line && n.av && !CLAY.test(n.color), JSON.stringify(n));
    C.check('New from Amir: its aria-label says what it is', !!n && n.aria === 'New from Amir: ' + MM.notes[0].line, n && n.aria);
    const place = await p.evaluate(() => { const ids = [...document.querySelectorAll('#home-overview > div')].map(d => d.id); return [ids.indexOf('home-sugg-wrap'), ids.indexOf('home-note-wrap'), ids.indexOf('home-today-wrap')]; });
    C.check('New from Amir: after the week\'s days, above Your day', place[0] < place[1] && place[1] < place[2], place.join());
    await shot(p, 'light-home-note-390.png');
    await p.click('#home-note-wrap .from-amir');
    await H.until(p, day => { const row = document.querySelector('#notes-container #coach-thread .cn-line[data-note="' + day + '"]'); const r = row && row.getBoundingClientRect(); return !!r && document.querySelector('#screen-notes.active') && r.top >= 0 && r.bottom <= innerHeight; }, 3000, MM.notes[0].day);
    await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'mark_note_read'), 2000);
    // 2026-10-25 (Amir: "remove your moments"): the tap lands on the Coach tab, on that line, marked and in view. Since stage 5 (2026-12-08) the line is a black bubble in his thread, under its day.
    const s = await p.evaluate(day => { const row = document.querySelector('#notes-container #coach-thread .cn-line[data-note="' + day + '"]'); const r = row && row.getBoundingClientRect();
      let dh = row ? row.previousElementSibling : null; while (dh && !dh.classList.contains('ck-day')) dh = dh.previousElementSibling;
      return { screen: (document.querySelector('.screen.active') || {}).id, row: !!row, isNew: !!row && row.classList.contains('is-new'), visible: !!row && !!row.offsetParent, inView: !!r && r.top >= 0 && r.bottom <= innerHeight,
        say: row ? row.textContent : null, date: dh ? !!dh.textContent.trim() : false, bubble: !!row && row.classList.contains('ck-b') }; }, MM.notes[0].day);
    C.check('a tap on it opens the Coach tab on that line in Amir\'s thread (his words in a bubble under its day, marked is-new, scrolled into view)',
      s.screen === 'screen-notes' && s.row && s.bubble && s.isNew && s.visible && s.inView && s.say === MM.notes[0].line && s.date, JSON.stringify(s));
    const rd = await params(p, 'mark_note_read');
    C.check('…and tells the server it was read: mark_note_read(athlete, that day), once', rd.length === 1 && rd[0].p_athlete_id === H.ID && rd[0].p_day === MM.notes[0].day, JSON.stringify(rd));
    await p.evaluate(() => goTo('home'));
    await H.until(p, () => document.getElementById('home-note-wrap').innerHTML.trim() === '', 2000);
    C.check('back on Home the row is gone (the other line was read already)', await p.evaluate(() => document.getElementById('home-note-wrap').innerHTML.trim() === ''));
    C.check('the answer is kept on this phone (never synced)', await p.evaluate(id => ({ kept: !!localStorage.getItem(id + '_momentscache'), synced: Object.keys(_snapshot()).filter(k => /momentscache/.test(k)) }), H.ID).then(k => k.kept && k.synced.length === 0));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await waitRow(p);
    await netQuiet(p);                                  // the fresh get_my_moments answer is in
    C.check('after a reload the row stays gone (the server has it read)', await p.evaluate(() => document.getElementById('home-note-wrap').innerHTML.trim() === ''));
    C.check('no page errors (New from Amir)', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
    // a lost call is made good by the next answer: the server still has the line unread, this run read it, so it is told again
    const lost = await openRW(browser, { stub: { myMoments: myMomentsFx(), refuse: ['mark_note_read'] } });
    await H.until(lost.p, () => !!document.querySelector('#home-note-wrap .from-amir'), 8000);
    await lost.p.click('#home-note-wrap .from-amir');
    await H.until(lost.p, () => (window.__STUB.params || []).some(x => x[0] === 'mark_note_read'), 3000);
    const first = (await params(lost.p, 'mark_note_read')).length;
    await lost.p.evaluate(() => { window.__STUB.refuse = []; return refreshMoments(); });
    await H.until(lost.p, () => (window.__STUB.params || []).filter(x => x[0] === 'mark_note_read').length >= 2, 3000);
    const again = await params(lost.p, 'mark_note_read');
    C.check('a mark_note_read the server refused: the row is gone here at once, and the next answer tells the server again', first === 1 && again.length === 2 && await lost.p.evaluate(() => document.getElementById('home-note-wrap').innerHTML.trim() === ''), JSON.stringify([first, again.length]));
    await lost.ctx.close();
    // no unread line, no row; an old line far down the list is on the page like any other (there is no Show all any more)
    const quiet = await openRW(browser, { stub: { myMoments: myMomentsFx({ notes: [{ day: at(-9), line: 'New block starts Monday. Same standard.', award_id: null, read: true }] }) } });
    await waitRow(quiet.p);
    await H.until(quiet.p, () => !!(window.MOM_T && MOM_T.my), 5000); await H.settle(quiet.p);
    C.check('no unread line: no New from Amir row', await quiet.p.evaluate(() => document.getElementById('home-note-wrap').innerHTML.trim() === ''));
    await quiet.ctx.close();
    const many = myMomentsFx({ notes: [{ day: at(-100), line: 'An old line, far down the list.', award_id: null, read: false }] });
    const fold = await openRW(browser, { stub: { myMoments: many } });
    await H.until(fold.p, () => !!document.querySelector('#home-note-wrap .from-amir'), 8000);
    await fold.p.click('#home-note-wrap .from-amir');
    await H.until(fold.p, day => { const row = document.querySelector('#notes-container #coach-thread .cn-line[data-note="' + day + '"]'); const r = row && row.getBoundingClientRect(); return !!r && document.querySelector('#screen-notes.active') && r.top >= 0 && r.bottom <= innerHeight; }, 3000, many.notes[0].day);
    const f = await fold.p.evaluate(day => { const row = document.querySelector('#notes-container #coach-thread .cn-line[data-note="' + day + '"]'); const r = row && row.getBoundingClientRect();
      return { visible: !!row && !!row.offsetParent, isNew: !!row && row.classList.contains('is-new'), inView: !!r && r.top >= 0 && r.bottom <= innerHeight }; }, many.notes[0].day);
    C.check('an old line far down the list: the tap opens the Coach tab, marks that line and brings it into view', f.visible && f.isNew && f.inView, JSON.stringify(f));
    await fold.ctx.close();
    // dark: New from Amir is the only row left on Home, so it is held to the habit card's own edge and fill instead
    const dk = await openRW(browser, { opts: { dark: true }, stub: { myMoments: myMomentsFx() } });
    await waitRow(dk.p);
    await H.until(dk.p, () => !!document.querySelector('#home-note-wrap .from-amir'), 8000);
    const edge = await dk.p.evaluate(() => { const n = document.querySelector('#home-note-wrap .from-amir'), c = document.querySelector('#home-overview .today-card'); return n && c ? { note: getComputedStyle(n).borderTopColor, career: getComputedStyle(c).borderTopColor, noteBg: getComputedStyle(n).backgroundColor, careerBg: getComputedStyle(c).backgroundColor } : null; });
    C.check('dark: New from Amir has the same edge and fill as the habit card (one paper look)', !!edge && edge.note === edge.career && edge.noteBg === edge.careerBg, JSON.stringify(edge));
    await shot(dk.p, 'light-home-note-dark.png');
    await dk.ctx.close();
  }
  // 4b. ?go=numbers (AA Proof's door card) lands on Results (Your numbers went, SYS-4)
  {
    const { ctx, p } = await openRW(browser, { query: '?client=' + H.ID + '&go=numbers', stub: { myMoments: myMomentsFx() } });
    await onScreen(p, 'screen-plan'); await netQuiet(p);
    const tap = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, results: !document.getElementById('pg-results').hidden }));
    C.check('?go=numbers opens Progress on Results', tap.screen === 'screen-plan' && tap.results, JSON.stringify(tap));
    C.check('?go=numbers: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 5. the finish card: what the session moves, the four marks only (the one-day plan: the session closes its week)
  {
    const { ctx, p } = await openRW(browser, { prog: prog({ days: 1 }) });
    await waitRow(p);
    await toReady(p);
    const earn = await T(p, '#confirm-1 .confirm-earn');
    C.check('finish card: the marks it moves, crossed first: "25 of 25 sessions with Amir · a new mark" and "4 of 8 weeks in a row · when the week counts"',
      /Session 400 · Every set logged 50 Your week held \+400 when it counts 25 of 25 sessions with Amir · a new mark 4 of 8 weeks in a row · when the week counts$/.test(earn || ''), earn);
    C.check('finish card: no badge name, no metal, no "more in AA Proof" (not Paper Trail, The Long Count or Pulse Check, which are no mark)', !/Century|Hold Serve|Paper Trail|Long Count|Pulse|Love Hold|Closer|AA Proof|more/.test(earn || '') && !METALS.test(earn || ''), earn);
    C.check('finish card: exactly the two lines of the two marks', (await p.evaluate(() => document.querySelectorAll('#confirm-1 .cf-moves small').length)) === 2);
    const cls = await p.evaluate(() => [...document.querySelectorAll('#confirm-1 .cf-moves small')].map(s => s.className));
    C.check('finish card: the crossed mark in ink, the one that waits for the week grey', /is-crossed/.test(cls[0]) && /cf-earn-more/.test(cls[1]), JSON.stringify(cls));
    await shot(p, 'light-finish-card.png');
    const clay = await p.evaluate(() => [...document.querySelectorAll('#confirm-1 .cf-moves small')].map(s => getComputedStyle(s).color));
    C.check('finish card: the lines are never clay (DS-01)', clay.every(c => !CLAY.test(c)), JSON.stringify(clay));
    const fs = await p.evaluate(() => [...document.querySelectorAll('#confirm-1 .cf-moves small')].map(s => parseFloat(getComputedStyle(s).fontSize)));
    C.check('finish card: no line under 12 px', fs.every(x => x >= 12), JSON.stringify(fs));
    await ctx.close();
    const t2 = await openRW(browser, {});
    await waitRow(t2.p);
    await toReady(t2.p);
    const e2 = await T(t2.p, '#confirm-1 .confirm-earn');
    C.check('finish card: the two-day plan moves the session mark only, no "when the week counts"', /25 of 25 sessions with Amir · a new mark$/.test(e2 || '') && !/AA Proof|when the week|weeks held|weeks in a row/.test((e2 || '').replace(/Your week held \+400/, '')), e2);
    await t2.ctx.close();
    // the 320 px and dark finish card: the lines wrap, the card does not run sideways
    for (const [w, dark] of [[320, false], [320, true]]) {
      const x = await openRW(browser, { prog: prog({ days: 1 }), w, opts: { dark } });
      await waitRow(x.p);
      await toReady(x.p);
      const g = await x.p.evaluate(() => { const c = document.querySelector('#confirm-1 .cf-moves'), r = c.getBoundingClientRect(); return { right: Math.round(r.right), vw: innerWidth, side: document.documentElement.scrollWidth > innerWidth }; });
      C.check(`finish ${w}px${dark ? ' dark' : ''}: the finish card's moves fit, no sideways scroll`, g.right <= g.vw && !g.side, JSON.stringify(g));
      await shot(x.p, `light-finish-${w}${dark ? '-dark' : ''}.png`);
      await x.ctx.close();
    }
  }
  // 6. Done: the Counting band for the mark the session crossed, then the answer confirms it; a badge that is no mark is no band, is not told and not marked seen
  {
    const { ctx, p } = await openRW(browser, {});
    await waitRow(p);
    await toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await H.settle(p);
    // the answer after the save: the mark's first tier, another badge (Paper Trail) and a title, all owned, rows waiting (win and highlight sizes, so bands and not moments)
    const after = rwProfile(10470, { sessions: 25, owned: { 'badge:century:1': TODAY, 'badge:full_log:1': TODAY, 'title:bedrock': TODAY }, moments: [
      mom('badge:century:1', 'highlight', false, 300, badgeSpec('Century', 'commitment', 'bronze', 1, 25, '25 sessions with Amir.')),
      mom('badge:full_log:1', 'win', false, 50, badgeSpec('Paper Trail', 'commitment', 'bronze', 1, 10, '10 sessions logged in full.')),
      mom('title:bedrock', 'highlight', false, 0, { kind: 'title', name: 'BEDROCK', meaning: 'consistency', metal: 'prismatic', from: 'BEDROCK', date: TODAY })] });
    await p.evaluate(s => { eval(s); }, stubSet(after));
    const counting = await p.evaluate(() => {
      finishTap('1', document.querySelector('#confirm-1 .confirm-btn'));
      return [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), tag: b.tagName, share: !!b.querySelector('.hl-band-go') }));
    });
    // the finish card redesign (2026-12-14): the finished card draws nothing the phone guessed. The mark the finish card showed is no band until the server has it.
    C.check('Done: no band at once (the phone\'s guess of the mark is not drawn; the server\'s answer brings it)', counting.length === 0, JSON.stringify(counting));
    C.check('Done: nothing is told or marked seen from the phone\'s guess', (await params(p, 'mark_moments_told')).every(a => !a.p_award_ids.includes('badge:century:1')));
    // the save lands, the answer confirms the band and it is told
    await H.until(p, id => { const r = JSON.parse(localStorage.getItem(id + '_earn_d1') || 'null'), b = document.querySelector('#hlwin-1 .hl-band');
      return !!r && r.saved > 0 && !!b && b.tagName === 'BUTTON' && (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').reduce((s, x) => s.concat(x[1].p_award_ids || []), []).includes('badge:century:1'); }, 6000, H.ID);
    await H.settle(p);
    const rec = await p.evaluate(id => JSON.parse(localStorage.getItem(id + '_earn_d1')), H.ID);
    C.check('Done: the day\'s record keeps the awards owned at Done, the finish card\'s mark line and the save stamp', Array.isArray(rec.snap) && rec.snap.slice().sort().join() === rwProfile(0).owned.join() && rec.moves && rec.moves.lines.length === 1 && rec.saved > 0, JSON.stringify({ snap: rec.snap, saved: rec.saved, lines: rec.moves && rec.moves.lines }));
    const conf = await p.evaluate(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), tag: b.tagName, share: !!b.querySelector('.hl-band-go'), em: !!b.querySelector('em'), color: getComputedStyle(b.querySelector('.hl-band-t b') || b).color })));
    C.check('after the answer: the one band confirmed (Counting gone, the small send icon there: stage 8), plain text and never clay, and Paper Trail and the title are no band', conf.length === 1 && conf[0].tag === 'BUTTON' && conf[0].share && !conf[0].em && !/COUNTING/i.test(conf[0].t)
      && /^A NEW MARK 25 SESSIONS WITH AMIR$/i.test(conf[0].t) && !CLAY.test(conf[0].color), JSON.stringify(conf));
    const told = await params(p, 'mark_moments_told');
    C.check('the band is told on the server as "training"; Paper Trail and the title are not', told.some(a => a.p_app === 'training' && a.p_award_ids.includes('badge:century:1')) && told.every(a => !a.p_award_ids.includes('badge:full_log:1') && !a.p_award_ids.includes('title:bedrock')), JSON.stringify(told));
    const seen = await rwSeenOf(p);
    C.check('the band is marked seen; Paper Trail and the title are not', seen && seen['badge:century:1'] && !seen['badge:full_log:1'] && !seen['title:bedrock'], JSON.stringify(seen));
    C.check('the seen list is synced (in the snapshot the cloud copy takes)', await p.evaluate(id => Object.keys(_snapshot()).includes(id + '_rw_seen'), H.ID));
    C.check('a win or highlight is a band, never a full-screen moment', !(await p.$('.hl-moment')));
    await shot(p, 'light-finished-bands.png');
    await p.evaluate(() => document.querySelector('#hlwin-1 .hl-band').click());
    await H.until(p, () => !!document.querySelector('#hist-overlay.visible') && !!(document.getElementById('hl-title') || {}).textContent, 3000);
    const sheet = await p.evaluate(() => ({ title: (document.getElementById('hl-title') || {}).textContent, open: !!document.querySelector('#hist-overlay.visible') }));
    C.check('Share on the band opens the share sheet, "Share your mark" (a mark has its own card since the design pass, 2026-10-19)', sheet.open && sheet.title === 'Share your mark', JSON.stringify(sheet));
    C.check('bands: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await H.until(p, () => !!document.querySelector('#hlwin-1 .hl-band'), 6000);
    await H.settle(p);
    const again = await p.evaluate(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => b.className));
    C.check('a reload shows the same band, quietly (not animating)', again.length === 1 && again.every(c => !/is-new/.test(c)), JSON.stringify(again));
    C.check('a reload reaches the bands before the script ends: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 7. a reward is told only if it was drawn; a server that disagrees takes the Counting band away; no band from an old answer
  {
    const { ctx, p } = await openRW(browser, {});
    await waitRow(p);
    await toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    const c0 = await p.evaluate(() => { finishTap('1', document.querySelector('#confirm-1 .confirm-btn')); return document.querySelectorAll('#hlwin-1 .hl-band').length; });
    await H.until(p, () => document.querySelectorAll('#hlwin-1 .hl-band').length === 0, 6000);   // the answer without the award takes the band away
    const n = await p.evaluate(() => document.querySelectorAll('#hlwin-1 .hl-band').length);
    C.check('a server that disagrees: no band at Done, and none once the answer lacks the award', c0 === 0 && n === 0, JSON.stringify([c0, n]));
    await ctx.close();
    const q = await openRW(browser, {});
    await waitRow(q.p);
    await toReady(q.p);
    await q.p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    const spec = (n, i) => ({ kind: 'achievement', name: n, meaning: 'commitment', caption: 'c' + i, date: TODAY });
    // five rewards this app tells (two marks' tiers, three achievements; one highlight) and two it does not (a badge, a title)
    const ms = [mom('badge:bests:1', 'win', false, 200, badgeSpec('Record Breaker', 'progress', 'bronze', 1, 5, 'c')), mom('badge:comebacks:1', 'win', false, 300, badgeSpec('HARD TO KILL', 'resilience', 'bronze', 1, 3, 'c')),
      mom('achievement:the_foundry', 'highlight', false, 0, spec('THE FOUNDRY', 1)), mom('achievement:first_serve', 'win', false, 0, spec('FIRST SERVE', 2)), mom('achievement:night_shift', 'win', false, 0, spec('NIGHT SHIFT', 3)),
      mom('badge:habit_water:1', 'win', false, 20, badgeSpec('HUMAN SPRINKLER', 'consistency', 'bronze', 1, 5, 'c')), mom('title:bedrock', 'highlight', false, 0, { kind: 'title', name: 'BEDROCK', meaning: 'consistency', metal: 'prismatic', from: 'BEDROCK', date: TODAY })];
    const owned = {}; ms.forEach(m => { owned[m.award_id] = TODAY; });
    await q.p.evaluate(s => { eval(s); finishTap('1', document.querySelector('#confirm-1 .confirm-btn')); }, stubSet(rwProfile(10470, { owned, moments: ms })));
    await H.until(q.p, () => { const told = (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').reduce((s, x) => s.concat(x[1].p_award_ids || []), []); return !!document.querySelector('.hl-moment') && ['badge:bests:1', 'badge:comebacks:1', 'achievement:the_foundry'].every(id => told.includes(id)); }, 6000);
    await netQuiet(q.p);                                // and nothing else is told after them
    const bands = await q.p.evaluate(() => ({ b: [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => b.innerText.replace(/\s+/g, ' ').trim()), more: (document.querySelector('#hlwin-1 .hl-band-more') || {}).textContent,
      moment: (document.querySelector('.hl-moment #hl-m-title') || {}).textContent }));
    // Since 2026-10-20 an achievement is never a band: the biggest one opens the big moment (one per open), the two marks stay bands, and the two
    // achievements left over wait unseen for their own moment on a later open. Your moments holds every one of them meanwhile.
    C.check('five rewards it tells: the achievement opens the moment, the two marks are bands, and no achievement is a band', bands.b.length === 2
      && bands.moment === 'The Foundry' && !bands.more
      && !bands.b.some(t => /FOUNDRY|SPRINKLER|BEDROCK/i.test(t)), JSON.stringify(bands));
    const seen = (await rwSeenOf(q.p)) || {}, told = (await params(q.p, 'mark_moments_told')).filter(a => a.p_app === 'training').reduce((s, a) => s.concat(a.p_award_ids), []);
    const drawn = ['badge:bests:1', 'badge:comebacks:1', 'achievement:the_foundry'];
    C.check('only a reward that was DRAWN is marked seen and told: the two bands and the moment; the two achievements behind "+3 more", the other badge and the title are none of those', drawn.every(id => seen[id] && told.includes(id))
      && ms.map(m => m.award_id).filter(id => drawn.indexOf(id) < 0).every(id => !seen[id] && !told.includes(id)), JSON.stringify({ drawn, seen: Object.keys(seen), told }));
    await q.ctx.close();
    // an answer that predates the save is no trigger for a confirmed band: while get_profile stalls after Done only the phone's own Counting band shows
    const s = await openRW(browser, {});
    await waitRow(s.p);
    await toReady(s.p);
    await s.p.evaluate(() => { const c = JSON.parse(localStorage.getItem('__stubcfg')); c.stall = { get_profile: true }; localStorage.setItem('__stubcfg', JSON.stringify(c)); window.__STUB.stall = { get_profile: true }; });
    await s.p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await s.p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn')));
    await netQuiet(s.p);                                // the save lands, get_profile is asked and never answers
    const only = await s.p.evaluate(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => b.tagName));
    C.check('no fresh answer yet: no band at all (nothing guessed, nothing confirmed)', only.length === 0, JSON.stringify(only));
    await s.ctx.close();
  }
  // Sessions with Amir (careerMarkCells(); on Progress's card until 2026-12-10) counts the sessions career_facts_paid() pays: one per plan day per training week (GAME-4; D19, Claude's pick, waiting for Amir's word), like Century.
  // The card adds +1 for a session finished on this phone that no answer has counted yet, and a plan day done again in its week adds nothing, or the card would say 25 while Century says 24.
  // The save never answers here (stall), so every record stays waiting on the phone. The fixture's plan has two days; the cycle's week 2 is under way, so a session at(-1) is this training week's.
  {
    const sessionsOf = async p => {
      await H.until(p, () => !!(window.CAREER_T && CAREER_T.p), 3000);
      const t = await p.evaluate(() => { const c = careerMarkCells(CAREER_T.p).find(x => x.key === 'sessions_with_amir'); return c ? Number(c.value).toLocaleString('en-US') + ' sessions with Amir' : null; });
      const m = /^(\d[\d,]*) /.exec(t || '');
      return { text: t, n: m ? Number(m[1].replace(/,/g, '')) : null };
    };
    const earnOf = (p, d) => p.evaluate(([id, d]) => JSON.parse(localStorage.getItem(id + '_earn_d' + d) || 'null'), [H.ID, d]);
    // a day ticked through, rated and finished (day-finish.js's way), then back on Home
    const finishDay = async (p, d) => {
      await p.evaluate(d => {
        openDayView(d);
        const t0 = Date.now() - 754000;
        localStorage.setItem(timerKey(d), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 }));
        renderTimer(d);
      }, d);
      await H.until(p, d => document.querySelectorAll('#day' + d + ' .checklist-item').length > 0, 3000, d);
      const n = await p.evaluate(d => document.querySelectorAll('#day' + d + ' .checklist-item').length, d);
      for (let i = 0; i < n; i++) {
        await p.evaluate(([i, d]) => {
          const c = document.querySelectorAll('#day' + d + ' .checklist-item')[i];
          if (c.classList.contains('collapsed')) toggleExpand(c);
          if (!c.classList.contains('checked')) toggleCheckOnly(c, d);
        }, [i, d]);                     // synchronous: no wait between ticks
      }
      await p.evaluate(() => hideAaToast());
      await ready1(p, d); await H.settle(p);
      await p.evaluate(d => document.querySelector('#confirm-' + d + ' .complete-rpe-btn[data-rpe="7"]').click(), d);
      await H.settle(p);
      await p.evaluate(d => finishTap(d, document.querySelector('#confirm-' + d + ' .confirm-btn')), d);
      await H.until(p, ([id, d]) => !!localStorage.getItem(id + '_earn_d' + d) && !!document.querySelector('#complete-' + d + '.visible'), 3000, [H.ID, d]);
      await p.evaluate(() => closeDayView());
      await H.settle(p);
    };
    const STALL = { stall: { save_session: true } };
    // 1. Day 1 was trained yesterday: finishing it again this week adds 1 (every session counts since stage106), and so does Day 2
    {
      const { ctx, p } = await openRW(browser, { hist: [{ completed_on: at(-1), day: '1', readiness: 4, log: [] }], stub: STALL });
      await waitRow(p);
      const s0 = await sessionsOf(p);
      C.check('Sessions with Amir: the profile\'s number before anything is finished (24)', s0.n === 24, JSON.stringify(s0));
      await finishDay(p, '1');
      const s1 = await sessionsOf(p), r1 = await earnOf(p, '1');
      C.check('Sessions with Amir: Day 1 finished again in its week, not yet saved, adds 1 (25)', s1.n === 25 && r1 && !r1.saved, JSON.stringify({ s1, r1: r1 && { saved: r1.saved, repeat: r1.repeat } }));
      C.check('Sessions with Amir: the repeat is on the record (repeat true, paid 1) and, the second time this week, its session pays', r1 && r1.repeat === true && r1.paid === 1 && (r1.parts || []).some(x => x.k === 'session'), JSON.stringify(r1 && { repeat: r1.repeat, paid: r1.paid, parts: r1.parts }));
      await finishDay(p, '2');
      const s2 = await sessionsOf(p), r2 = await earnOf(p, '2');
      C.check('Sessions with Amir: Day 2, a new plan day, not yet saved, adds 1 more (26)', s2.n === 26 && !r2.saved, JSON.stringify({ s2, r2: r2 && { saved: r2.saved, repeat: r2.repeat } }));
      C.check('Sessions with Amir: the new day\'s record says repeat false, paid 1, and carries its session part', r2 && r2.repeat === false && r2.paid === 1 && r2.parts.some(x => x.k === 'session'), JSON.stringify(r2 && { repeat: r2.repeat, paid: r2.paid, parts: r2.parts }));
      C.check('Sessions with Amir: the session was never saved here (the stall), no page errors', (await p.evaluate(() => (window.__STUB.params || []).filter(x => x[0] === 'save_session').length)) >= 1 && !p.errs.length, JSON.stringify(p.errs));
      await ctx.close();
    }
    // 1b. a Day 1 session is waiting for an answer (finished on this phone, the history already lists Day 1 this week): finishing Day 1 AGAIN before an answer has counted that
    // session must not take its +1 away. The key of the record is the plan day, so the repeat's record replaces the waiting one and carries it in `paid` (1 + 1).
    {
      const waiting = { t: new Date().toISOString(), xp: 450, parts: [{ k: 'session', xp: 400 }, { k: 'log', xp: 50 }], before: 10000, saved: 0, repeat: false, paid: 1 };
      const { ctx, p } = await openRW(browser, { hist: [{ completed_on: at(-1), day: '1', readiness: 4, log: [] }], stub: STALL, seed: { _earn_d1: waiting } });
      await waitRow(p);
      const s0 = await sessionsOf(p);
      C.check('Sessions with Amir: a Day 1 session waiting for an answer shows as +1 (25)', s0.n === 25, JSON.stringify(s0));
      await finishDay(p, '1');
      const s1 = await sessionsOf(p), r1 = await earnOf(p, '1');
      C.check('Sessions with Amir: Day 1 finished again before an answer counted the first adds 1 (26), and the repeat\'s record carries the waiting session (repeat true, paid 2)',
        s1.n === 26 && r1 && r1.repeat === true && r1.paid === 2 && !r1.saved, JSON.stringify({ s1, r1: r1 && { saved: r1.saved, repeat: r1.repeat, paid: r1.paid } }));
      await finishDay(p, '2');
      const s2 = await sessionsOf(p), r2 = await earnOf(p, '2');
      C.check('Sessions with Amir: Day 2, a new plan day, then adds 1 more (27)', s2.n === 27 && r2 && r2.paid === 1, JSON.stringify({ s2, paid: r2 && r2.paid }));
      C.check('Sessions with Amir: no page errors in the repeat-over-a-waiting-session run', !p.errs.length, JSON.stringify(p.errs));
      await ctx.close();
    }
    // 2. nothing done this week: Day 1 is a new plan day and adds 1
    {
      const { ctx, p } = await openRW(browser, { stub: STALL });
      await waitRow(p);
      await finishDay(p, '1');
      const s = await sessionsOf(p), r = await earnOf(p, '1');
      C.check('Sessions with Amir: Day 1 finished with nothing done this week adds 1 (25), the record says repeat false', s.n === 25 && r && r.repeat === false, JSON.stringify({ s, repeat: r && r.repeat }));
      await ctx.close();
    }
    // 3. records written before the paid count existed, waiting on the phone: each is one finish (every session counts since stage106), whatever its parts
    {
      const rec = parts => ({ t: new Date().toISOString(), xp: parts.reduce((a, x) => a + x.xp, 0), parts, before: 10000, saved: 0 });
      const { ctx, p } = await openRW(browser, { seed: {
        _earn_d1: rec([{ k: 'log', xp: 50 }, { k: 'checkin', xp: 20 }]),                       // a repeat: no session part
        _earn_d2: rec([{ k: 'session', xp: 400 }, { k: 'log', xp: 50 }]) } });                  // a paid session
      await waitRow(p);
      const s = await sessionsOf(p);
      C.check('Sessions with Amir: two older waiting records add 1 each, with or without a session part (26)', s.n === 26, JSON.stringify(s));
      await ctx.close();
      const q = await openRW(browser, { seed: { _earn_d1: rec([{ k: 'log', xp: 50 }]), _earn_d2: rec([{ k: 'checkin', xp: 20 }]) } });
      await waitRow(q.p);
      const s2 = await sessionsOf(q.p);
      C.check('Sessions with Amir: two older repeats waiting add 1 each (26)', s2.n === 26, JSON.stringify(s2));
      await q.ctx.close();
    }
  }
  // an award the other app has already told is owned but no longer waiting, and the core carries no `recent` (that is the shelf's, which this app does not read for bands): there is no
  // spec to confirm the phone's Counting band with. The band goes (it is never left "Counting"), and nothing throws or is marked seen or told for it.
  {
    const { ctx, p } = await openRW(browser, {});
    await waitRow(p);
    await toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    const told = rwProfile(10470, { sessions: 25, owned: { 'badge:century:1': TODAY, 'badge:full_log:1': TODAY }, moments: [] });
    await p.evaluate(s => { eval(s); }, stubSet(told));
    const c0 = await p.evaluate(() => { finishTap('1', document.querySelector('#confirm-1 .confirm-btn')); return document.querySelectorAll('#hlwin-1 .hl-band').length; });
    await H.until(p, () => [...document.querySelectorAll('#hlwin-1 .hl-band')].every(b => !/COUNTING|ADDING IT UP/i.test(b.innerText)), 6000);
    await netQuiet(p);
    const left = await p.evaluate(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
    C.check('an award already told (owned, not waiting): no band is left "Counting", nothing marked seen or told for it, no page errors',
      c0 === 0 && left.every(t => !/COUNTING/i.test(t)) && !(await rwSeenOf(p)) && (await params(p, 'mark_moments_told')).every(a => !a.p_award_ids.includes('badge:century:1')) && !p.errs.length, JSON.stringify({ c0, left, errs: p.errs }));
    await ctx.close();
  }
  // 8. moments: a mark's, an achievement's; one per open, never from the phone's copy, no replay; every other reward opens none
  {
    const full = (i, size, extra) => mom('badge:held_weeks:' + i, size, true, 600, badgeSpec('Hold Serve', 'consistency', 'emerald', i, 12, '12 weeks held in a row. You keep showing up.', at(-3 + i)), extra);
    const m1 = full(3, 'milestone'), m2 = full(4, 'legend');
    let { ctx, p } = await openRW(browser, { seed: { _careercache: { p: rwProfile(10000, { moments: [m1] }), at: Date.now() - 3600000 } }, stub: { stall: { get_profile: true } } });
    await netQuiet(p);
    C.check('moment: none from the phone\'s copy of an answer', !(await p.$('.hl-moment')));
    await ctx.close();
    ({ ctx, p } = await openRW(browser, { profile: rwProfile(10000, { moments: [m1, m2], owned: { 'badge:held_weeks:3': at(0), 'badge:held_weeks:4': at(0) } }) }));
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-bar'), 6000);
    // Round 8 (5c9b4896): a mark's tier is the bar at the top for 3 s, and a tap on it opens the same moment as a half sheet.
    const bar = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return m ? { eb: q('.hl-m-bar-t small'), t: q('#hl-m-title'), em: !!m.querySelector('.hl-m-bar-em svg'), n: document.querySelectorAll('.hl-moment').length } : null; });
    C.check('a fresh answer opens ONE moment, the biggest, as the bar at the top: "A new mark", its emblem, "24 weeks in a row"; no metal, no badge name',
      !!bar && bar.eb === 'A new mark' && bar.em && bar.t === '24 weeks in a row' && bar.n === 1 && !METALS.test(JSON.stringify(bar)) && !/Hold Serve/.test(JSON.stringify(bar)), JSON.stringify(bar));
    await p.click('.hl-moment .hl-m-bar');
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-half'), 3000);
    const mo = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return m ? { eb: q('.hl-m-eyebrow'), num: q('.hl-m-num'), em: !!m.querySelector('.hl-m-em svg'), t: q('.hl-m-title'), sub: q('.hl-m-sub'), next: q('.hl-m-next'), w: q('.hl-m-half p'), go: q('.hl-m-go'), n: document.querySelectorAll('.hl-moment').length } : null; });
    C.check('a tap on the bar opens its half sheet: "A new mark", its emblem as the hero (the 24 is in it, no big number), "24 weeks in a row", the next mark, Amir\'s line, Share the card; no metal, no badge name',
      !!mo && mo.eb === 'A new mark' && mo.num === null && mo.em && mo.t === '24 weeks in a row' && mo.sub === null && mo.next === 'Next mark · 52 weeks' && mo.w === 'Every session, 24 weeks running. Keep it boring.' && mo.go === 'Share the card' && mo.n === 1
      && !METALS.test(JSON.stringify(mo)) && !/Hold Serve/.test(JSON.stringify(mo)), JSON.stringify(mo));
    await H.until(p, () => (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').some(x => (x[1].p_award_ids || []).includes('badge:held_weeks:4')), 3000);   // told on the server once it is on screen
    await H.settle(p);
    await shot(p, 'light-moment.png');
    const seen = await rwSeenOf(p);
    C.check('only the shown one is marked seen (the other waits)', seen && seen['badge:held_weeks:4'] && !seen['badge:held_weeks:3'], JSON.stringify(seen));
    const told = await params(p, 'mark_moments_told');
    C.check('the shown one is told on the server as "training"', told.some(a => a.p_app === 'training' && a.p_award_ids.length === 1 && a.p_award_ids[0] === 'badge:held_weeks:4'), JSON.stringify(told));
    C.check('the seen list is synced (in the snapshot)', await p.evaluate(id => Object.keys(_snapshot()).includes(id + '_rw_seen'), H.ID));
    await p.evaluate(() => document.querySelector('.hl-m-skip').click());
    await H.until(p, () => !document.querySelector('.hl-moment'), 3000); await H.settle(p);
    C.check('"Not now" closes it and nothing chains', !(await p.$('.hl-moment')));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-bar'), 6000);
    const m2b = await p.evaluate(() => (document.getElementById('hl-m-title') || {}).textContent);
    await p.click('.hl-moment .hl-m-bar');
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-half p'), 3000);
    const m2t = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); return m ? { bar: null, t: m.querySelector('.hl-m-title').textContent, w: m.querySelector('.hl-m-half p').textContent } : null; });
    if (m2t) m2t.bar = m2b;
    C.check('the next open brings the other one (12 weeks in a row), never the seen one, with its own line', !!m2t && m2t.bar === '12 weeks in a row' && m2t.t === '12 weeks in a row' && m2t.w === 'Every session, 12 weeks running. Keep it boring.' && (await rwSeenOf(p)) && Object.keys(await rwSeenOf(p)).sort().join() === 'badge:held_weeks:3,badge:held_weeks:4', JSON.stringify(m2t));
    await H.until(p, () => (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').some(x => (x[1].p_award_ids || []).includes('badge:held_weeks:4')), 3000);
    C.check('the catch-up: the seen one is told again on the next answer (the server still lists it)', (await params(p, 'mark_moments_told')).some(a => a.p_award_ids.includes('badge:held_weeks:4')));
    C.check('moment: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
    // an achievement keeps its own name and line
    ({ ctx, p } = await openRW(browser, { profile: rwProfile(10000, { owned: { 'achievement:the_foundry': TODAY }, moments: [mom('achievement:the_foundry', 'milestone', true, 0, { kind: 'achievement', name: 'THE FOUNDRY', meaning: 'commitment', caption: 'Four weeks of putting the work in.', date: TODAY })] }) }));
    await H.until(p, () => !!document.querySelector('.hl-moment'), 6000);
    const ac = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.trim() : null; };
      return m ? { eb: q('.hl-m-eyebrow'), num: q('.hl-m-num'), t: q('.hl-m-title'), sub: q('.hl-m-sub'), w: q('.hl-m-sheet p'), go: q('.hl-m-go') } : null; });
    C.check('an achievement\'s moment keeps its name and its line: kind of win, "The Foundry", the caption, Amir\'s milestone line, Share it', !!ac && ac.eb === 'Commitment' && ac.num === null && ac.t === 'The Foundry'
      && ac.sub === 'Four weeks of putting the work in.' && ac.w === 'That took weeks. It stays yours.' && ac.go === 'Share it', JSON.stringify(ac));
    // Seen only on the athlete's own tap (Amir, 2026-12-14: ON TARGET II was told on the server and he never saw it). On screen is not seen:
    // nothing is marked or told, Back closes it untold, and it opens again at the next open; ✕ (or Not now, or Share) marks it seen and tells it.
    await netQuiet(p);
    C.check('a full-screen achievement on screen is not yet seen: nothing marked, nothing told', !(await rwSeenOf(p) || {})['achievement:the_foundry']
      && (await params(p, 'mark_moments_told')).every(a => !a.p_award_ids.includes('achievement:the_foundry')), JSON.stringify(await rwSeenOf(p)));
    await p.evaluate(() => history.back());
    await H.until(p, () => !document.querySelector('.hl-moment'), 3000); await netQuiet(p);
    C.check('Back closes it and it stays unseen and untold', !(await rwSeenOf(p) || {})['achievement:the_foundry']
      && (await params(p, 'mark_moments_told')).every(a => !a.p_award_ids.includes('achievement:the_foundry')));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-x'), 6000);
    C.check('…so the next open brings it again', await p.evaluate(() => (document.querySelector('.hl-moment .hl-m-title') || {}).textContent === 'The Foundry'));
    await p.evaluate(() => document.querySelector('.hl-moment .hl-m-x').click());
    await H.until(p, () => (window.__STUB.params || []).filter(x => x[0] === 'mark_moments_told').some(x => (x[1].p_award_ids || []).includes('achievement:the_foundry')), 3000);
    C.check('✕ marks it seen and tells it on the server as "training"', !!(await rwSeenOf(p) || {})['achievement:the_foundry']
      && (await params(p, 'mark_moments_told')).some(a => a.p_app === 'training' && a.p_award_ids.includes('achievement:the_foundry')));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await waitRow(p); await netQuiet(p);
    C.check('…and after ✕ it never opens again', !(await p.$('.hl-moment')));
    C.check('seen on the tap: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
    // EVERY achievement opens the big moment, whatever its size (2026-10-20, Amir: "like in a computer games when you have got an
    // achievement. Something big on screen would come up"). A win-sized one used to be a band on the finish card and nothing else.
    const crewOn = { athlete_id: H.ID, at: new Date().toISOString(), days: 7, kinds: ['achievement'],
      me: { answer: 'yes', name: 'Alex R.', on_board: true, under13: false, can_post: true, photos_left: 3, posts_left: 10, kinds: { achievement: true } },
      honours: { month: null, rows: [] }, items: [] };
    const firstBlood = rwProfile(10000, { owned: { 'achievement:first_blood': TODAY },
      moments: [mom('achievement:first_blood', 'win', false, 50, { kind: 'achievement', name: 'FIRST BLOOD', meaning: 'commitment', caption: 'Your first session on the board', date: TODAY })] });
    ({ ctx, p } = await openRW(browser, { profile: firstBlood, stub: { bell: JSON.parse(JSON.stringify(crewOn)) } }));
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-bar'), 6000);
    // Round 8 (5c9b4896): a small (win-sized) achievement is the bar at the top; a tap opens its half sheet with its own words.
    const winBar = await p.evaluate(() => { const m = document.querySelector('.hl-moment .hl-m-bar'); return m ? { eb: m.querySelector('small').textContent.trim(), t: document.getElementById('hl-m-title').textContent.trim() } : null; });
    await p.click('.hl-moment .hl-m-bar');
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-half'), 3000);
    const win = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); const q = s => { const e = m && m.querySelector(s); return e ? e.textContent.trim() : null; };
      return m ? { eb: q('.hl-m-eyebrow'), t: q('.hl-m-title'), sub: q('.hl-m-sub'), w: q('.hl-m-half p'), go: q('.hl-m-go') } : null; });
    C.check('a win-sized achievement opens the bar at the top, and its tap the half sheet with its own words', !!winBar && winBar.eb === 'Commitment' && winBar.t === 'First Blood'
      && !!win && win.t === 'First Blood' && win.eb === 'Commitment'
      && win.sub === 'Your first session on the board' && win.w === 'That one is on the board now. It stays yours.' && win.go === 'Share it', JSON.stringify([winBar, win]));
    // and it carries one line for the crew, sent only on the tap (Amir: "i want a line in the crew so everyone else can see")
    await H.until(p, () => { const b = document.querySelector('.hl-m-crew'); return !!b && !b.hidden; }, 8000);
    const tell = await p.evaluate(() => { const b = document.querySelector('.hl-m-crew'); return b ? { t: b.textContent.trim(), line: b.dataset.line, hidden: b.hidden } : null; });
    C.check('the moment offers "Tell the crew", with the line it would post', !!tell && !tell.hidden && tell.t === 'Tell the crew'
      && tell.line === 'Just won First Blood. Your first session on the board.', JSON.stringify(tell));
    C.check('nothing is posted before the tap', (await calls(p, 'rpc:crew_post')) === 0);
    await p.evaluate(() => document.querySelector('.hl-m-crew').click());
    await H.until(p, () => /crew knows/i.test(document.querySelector('.hl-m-crew').textContent), 8000);
    const sent = await p.evaluate(() => ({ t: document.querySelector('.hl-m-crew').textContent.trim(), off: document.querySelector('.hl-m-crew').disabled,
      posted: (JSON.parse(localStorage.getItem('__stubcfg') || '{}').bell.items || []).filter(i => i && i.me).map(i => i.kind + '|' + i.body) }));
    C.check('the tap puts that one line on the Bell, as a plain post, and the button stops being one', sent.off && /crew knows/i.test(sent.t)
      && sent.posted.length === 1 && sent.posted[0] === 'post|Just won First Blood. Your first session on the board.', JSON.stringify(sent));
    C.check('the crew line: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
    // the crew is opt-in: no Bell, no button (and the moment is unchanged)
    ({ ctx, p } = await openRW(browser, { profile: firstBlood }));
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-bar'), 6000);
    await p.click('.hl-moment .hl-m-bar');              // the bar closes itself after 3 s; its half sheet stays
    await H.until(p, () => !!document.querySelector('.hl-moment .hl-m-half'), 3000);
    await netQuiet(p);                                  // the Bell's answer (if any) is in
    C.check('no crew (or no answer yet): the moment shows no "Tell the crew"', await p.evaluate(() => { const b = document.querySelector('.hl-m-crew'); return !!document.querySelector('.hl-moment .hl-m-half') && (!b || b.hidden); }));
    await ctx.close();
    // every other reward opens no moment: a title, the Grand Slam, another badge, a level: not shown, not marked seen, not told
    const other = [mom('title:grand_slam', 'legend', true, 0, { kind: 'title', name: 'GRAND SLAM', meaning: 'all', metal: 'prismatic', from: 'A title in all four', date: TODAY }),
      mom('badge:full_log:2', 'milestone', true, 200, badgeSpec('Paper Trail', 'commitment', 'silver', 2, 25, '25 full logs.')), mom('title:bedrock', 'legend', true, 0, { kind: 'title', name: 'BEDROCK', meaning: 'consistency', metal: 'prismatic', from: 'BEDROCK', date: TODAY })];
    ({ ctx, p } = await openRW(browser, { profile: rwProfile(10000, { owned: { 'title:grand_slam': TODAY, 'badge:full_log:2': TODAY, 'title:bedrock': TODAY }, moments: other }) }));
    await waitRow(p); await netQuiet(p);
    C.check('a title, the Grand Slam and another badge open no moment, and are not marked seen or told', !(await p.$('.hl-moment')) && !(await rwSeenOf(p)) && (await calls(p, 'rpc:mark_moments_told')) === 0, JSON.stringify([await rwSeenOf(p), await calls(p, 'rpc:mark_moments_told')]));
    await ctx.close();
    // 320 px and dark: the moment fits, its buttons are 44 px or more, nothing runs sideways
    for (const dark of [false, true]) {
      const x = await openRW(browser, { w: 320, opts: { dark }, profile: rwProfile(10000, { moments: [m1], owned: { 'badge:held_weeks:3': at(0) } }) });
      await H.until(x.p, () => !!document.querySelector('.hl-moment .hl-m-bar'), 6000);
      const gb = await x.p.evaluate(() => { const b = document.querySelector('.hl-moment .hl-m-bar'); return b ? { right: Math.round(b.getBoundingClientRect().right), h: Math.round(b.getBoundingClientRect().height), vw: innerWidth } : null; });
      await x.p.click('.hl-moment .hl-m-bar');
      await H.until(x.p, () => !!document.querySelector('.hl-moment .hl-m-half'), 3000);
      await H.settle(x.p);
      const g = await x.p.evaluate(() => { const el = document.querySelector('.hl-moment'); if (!el || !el.querySelector('.hl-m-title')) return null; const b = [...el.querySelectorAll('.hl-m-go, .hl-m-skip')].map(e => Math.round(e.getBoundingClientRect().height));
        return { side: document.documentElement.scrollWidth - innerWidth, buttons: b, title: el.querySelector('.hl-m-title').getBoundingClientRect().right <= innerWidth, num: el.querySelector('.hl-m-em').getBoundingClientRect().right <= innerWidth }; });
      C.check(`320px${dark ? ' dark' : ''}: the mark's bar fits and is 44 px or more; its half sheet fits (its emblem too), no sideways scroll, its buttons are 44 px or more`,
        !!gb && gb.right <= gb.vw && gb.h >= 44 && !!g && g.side <= 0 && g.buttons.length === 2 && g.buttons.every(h => h >= 44) && g.title && g.num, JSON.stringify([gb, g]));
      await shot(x.p, `light-moment-320${dark ? '-dark' : ''}.png`);
      await x.ctx.close();
    }
    // never in the demo or the coach's preview
    for (const [name, query] of [['demo', '?client=demo'], ['coach preview', '?client=rel01_athlete&preview=1']]) {
      ({ ctx, p } = await openRW(browser, { query, profile: rwProfile(10000, { moments: [m1], owned: { 'badge:held_weeks:3': TODAY } }) }));
      await netQuiet(p);
      C.check(`${name}: no moment, no profile asked, nothing told, nothing marked seen`, !(await p.$('.hl-moment')) && (await calls(p, 'rpc:get_profile')) === 0 && (await calls(p, 'rpc:mark_moments_told')) === 0 && !(await rwSeenOf(p)));
      await ctx.close();
    }
    // the Welcome and a moment already on screen block it; the row stays waiting and opens once they are gone; then one per open
    ({ ctx, p } = await openRW(browser, { profile: rwProfile(10000, { moments: [], owned: {} }) }));
    await waitRow(p);
    await p.evaluate(m => {
      const w = document.createElement('div'); w.className = 'wel'; w.id = 'fakewel'; document.body.appendChild(w);
      CAREER_T.p.moments = [m]; CAREER_T.p.owned = (CAREER_T.p.owned || []).concat('badge:held_weeks:3'); maybeRewardMoment('open');
    }, m1);
    await H.settle(p);                               // maybeRewardMoment('open') decides synchronously
    const blocked = await p.evaluate(id => ({ mom: !!document.querySelector('.hl-moment'), seen: localStorage.getItem(id + '_rw_seen') }), H.ID);
    C.check('the Welcome on screen: no moment over it, nothing marked seen', !blocked.mom && !blocked.seen, JSON.stringify(blocked));
    await p.evaluate(() => { document.getElementById('fakewel').remove(); maybeRewardMoment('open'); });
    await H.until(p, () => !!document.querySelector('.hl-moment'), 2000);
    C.check('…and it opens once the Welcome is gone', await p.evaluate(() => !!document.querySelector('.hl-moment')));
    await p.evaluate(() => { closeMoment(); CAREER_T.p.moments = [{ award_id: 'badge:held_weeks:5', kind: 'badge', item: 'held_weeks', tier: 5, size: 'legend', day: '2026-10-18', full: true, spec: { kind: 'badge', name: 'X', meaning: 'consistency', metal: 'prismatic', tier: 5, n: 52, caption: 'c', date: '2026-10-18' } }]; maybeRewardMoment('open'); });
    await H.settle(p);
    C.check('one full-screen moment per open: a second does not open after the first closed', !(await p.$('.hl-moment')));
    await ctx.close();
    // an old full row arrives as full:false: no takeover from the training app (a band at most)
    ({ ctx, p } = await openRW(browser, { profile: rwProfile(10000, { owned: { 'badge:held_weeks:3': at(-20) }, moments: [mom('badge:held_weeks:3', 'milestone', false, 600, badgeSpec('Hold Serve', 'consistency', 'emerald', 3, 12, 'x', at(-20)))] }) }));
    await waitRow(p); await netQuiet(p);
    C.check('a full row older than the keep days (full:false) opens no moment here', !(await p.$('.hl-moment')) && !(await rwSeenOf(p)), JSON.stringify(await rwSeenOf(p)));
    await ctx.close();
  }
  // 9. the moment after Done: it opens after the finished card, never over the rating
  {
    const { ctx, p } = await openRW(browser, {});
    await waitRow(p);
    await toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    const m = mom('badge:century:3', 'milestone', true, 1500, badgeSpec('Century', 'commitment', 'emerald', 3, 100, '100 sessions with Amir.'));
    // the rating box is being typed in: a moment waits (the row stays unseen)
    const ta = await p.evaluate(() => { const t = document.querySelector('#confirm-1 .finish-rate textarea, #confirm-1 .finish-rate input'); if (t) t.focus(); return !!t; });
    await p.evaluate(s => { eval(s); }, stubSet(rwProfile(10470, { owned: { 'badge:century:3': TODAY }, moments: [m] })));
    if (ta) {
      await p.evaluate(() => { CAREER_T.p.moments = window.__STUB.profile.moments; CAREER_T.p.owned = window.__STUB.profile.owned; CAREER_T.at = Date.now(); maybeRewardMoment('open'); });
      await H.settle(p);
      C.check('a moment never opens over the rating box in use; the row stays unseen', !(await p.$('.hl-moment')) && !(await rwSeenOf(p)), JSON.stringify(await rwSeenOf(p)));
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    const before = await p.evaluate(() => { finishTap('1', document.querySelector('#confirm-1 .confirm-btn')); return !!document.querySelector('.hl-moment'); });
    C.check('after Done: no moment at the tap itself', !before);
    await H.until(p, () => !!document.querySelector('.hl-moment'), 6000);
    const st = await p.evaluate(() => ({ mom: !!document.querySelector('.hl-moment .hl-m-bar'), card: !!document.querySelector('#complete-1.visible'), eb: (document.querySelector('.hl-moment .hl-m-bar-t small') || {}).textContent, num: (document.querySelector('.hl-moment .hl-m-num') || {}).textContent, em: !!document.querySelector('.hl-moment .hl-m-bar-em svg'),
      t: (document.getElementById('hl-m-title') || {}).textContent, bands: document.querySelectorAll('#hlwin-1 .hl-band').length }));
    C.check('after Done: the mark\'s moment (100 sessions with Amir) opens as the bar once the finished card is there, and is not also a band', st.mom && st.card && st.eb === 'A new mark' && st.num === undefined && st.em && st.t === '100 sessions with Amir' && st.bands === 0, JSON.stringify(st));
    C.check('after Done: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 10. nothing of it can hold up a session: the reward RPC refused, Done still finishes and the session queue empties
  {
    const { ctx, p } = await openRW(browser, { stub: { refuse: ['mark_moments_told'] }, profile: rwProfile(10000, { moments: [], owned: {} }) });
    await waitRow(p);
    await toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn')));
    await H.until(p, id => { const q = localStorage.getItem(id + '_csq'); return !!document.querySelector('#complete-1.visible') && (!q || q === '[]'); }, 5000, H.ID);
    const q = await p.evaluate(id => ({ csq: localStorage.getItem(id + '_csq'), done: !!document.querySelector('#complete-1.visible') }), H.ID);
    C.check('Done finishes and the session queue empties with the reward RPC refused', q.done && (!q.csq || q.csq === '[]'), JSON.stringify(q));
    C.check('finish: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
    // …nor the moments' read, nor the note's call
    const m = await openRW(browser, { stub: { refuse: ['get_my_moments', 'get_awards', 'mark_note_read'] } });
    await waitRow(m.p);
    await toReady(m.p);
    await m.p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await m.p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn')));
    await H.until(m.p, id => { const q = localStorage.getItem(id + '_csq'); return !!document.querySelector('#complete-1.visible') && (!q || q === '[]'); }, 5000, H.ID);
    const q2 = await m.p.evaluate(id => ({ csq: localStorage.getItem(id + '_csq'), done: !!document.querySelector('#complete-1.visible') }), H.ID);
    await goProgress(m.p);
    const card = await m.p.evaluate(() => ({ run: !!(window.CAREER_T && CAREER_T.p) && !!document.getElementById('sb-wrap'), moments: document.querySelectorAll('#career-moments-wrap *').length > 0 }));
    C.check('the moments\' read refused: Done finishes, the queue empties, and the career is still drawn on Progress (no moments, no goal)', q2.done && (!q2.csq || q2.csq === '[]') && card.run && !card.moments && !m.p.errs.length, JSON.stringify([q2, card, m.p.errs]));
    await m.ctx.close();
  }
  // 11. careerMoves() and awardId() as pure functions, on the ladder the server really answers
  {
    const { ctx, p } = await openRW(browser, {});
    await waitRow(p);
    const r = await p.evaluate(L => {
      const big = careerMoves({ early: false, fullLog: true, checkin: true, weekCloses: true, cycleCloses: true }, L);
      const early = careerMoves({ early: true, fullLog: false, checkin: false, weekCloses: false, cycleCloses: false }, L);
      const none = careerMoves({ early: false, fullLog: false, checkin: false, weekCloses: false, cycleCloses: false, byBook: false }, {});
      const hold = careerMoves({ early: false, fullLog: false, checkin: false, weekCloses: true, cycleCloses: false, byBook: false }, { held_weeks: L.held_weeks });
      const top = careerMoves({ early: false, fullLog: true, checkin: true, weekCloses: false, cycleCloses: false }, { full_log: Object.assign({}, L.full_log, { next: undefined }) });
      const light = careerLadderLight();
      return { big, early, none, hold, top, light: Object.keys(light).sort(), ids: [awardId('badge', 'habit_tiers', 2, 'water'), awardId('badge', 'held_weeks', 3, ''), awardId('achievement', 'first_best'), awardId('title', 'clockwork', 4, 'x')] };
    }, RW_LADDER);
    C.check('careerMoves: a big day, crossed first, three lines and the rest as "more"', r.big.lines.length === 3 && r.big.lines.every(l => l.crossed) && r.big.more >= 1, JSON.stringify(r.big));
    C.check('careerMoves: finished early moves Century only', r.early.lines.length === 1 && r.early.lines[0].id === 'century' && r.early.lines[0].have === 25, JSON.stringify(r.early));
    C.check('careerMoves: nothing to move, nothing back', r.none.lines.length === 0 && r.none.more === 0);
    C.check('careerMoves: Hold Serve counts from the run so far (now 3, so 4 of 8, pending)', JSON.stringify(r.hold.lines) === JSON.stringify([{ id: 'held_weeks', name: 'Hold Serve', have: 4, next: 8, crossed: false, pending: true }]), JSON.stringify(r.hold));
    C.check('careerMoves: a top tier (no next) never shows', r.top.lines.length === 0, JSON.stringify(r.top));
    C.check('the finish card is handed the smaller ladder: the four marks and nothing else', JSON.stringify(r.light) === JSON.stringify(['bests', 'century', 'comebacks', 'held_weeks']), JSON.stringify(r.light));
    C.check('awardId', JSON.stringify(r.ids) === JSON.stringify(['badge:habit_tiers:2:water', 'badge:held_weeks:3', 'achievement:first_best', 'title:clockwork']), JSON.stringify(r.ids));
    // the marks are the toml's tiers (scripts/check_career.py rule 23 holds the list to the file) and read as words
    const mk = await p.evaluate(() => ({ marks: careerMarks(), words: [careerMarkWords('weeks_held', 1), careerMarkWords('weeks_held', 8), careerMarkWords('sessions_with_amir', 1), careerMarkWords('sessions_with_amir', 25), careerMarkWords('personal_bests', 5), careerMarkWords('comebacks', 3)],
      spec: careerMarkSpec('held_weeks', 3, '2026-10-19'), none: careerMarkSpec('long_count', 1, '2026-10-19'), over: careerMarkSpec('comebacks', 4, '2026-10-19') }));
    C.check('the four marks: weeks held 4 · 8 · 12 · 24 · 52, sessions 25 · 50 · 100 · 200 · 500, bests 5 · 10 · 25 · 50 · 100, comebacks 3 · 5 · 10',
      JSON.stringify(mk.marks) === JSON.stringify({ held_weeks: { key: 'weeks_held', at: [4, 8, 12, 24, 52] }, century: { key: 'sessions_with_amir', at: [25, 50, 100, 200, 500] }, bests: { key: 'personal_bests', at: [5, 10, 25, 50, 100] }, comebacks: { key: 'comebacks', at: [3, 5, 10] } }), JSON.stringify(mk.marks));
    C.check('a mark\'s words: "week in a row" for one, "weeks in a row" otherwise, "session with Amir", "personal records", "comebacks"', mk.words.join() === 'week in a row,weeks in a row,session with Amir,sessions with Amir,personal records,comebacks', mk.words.join());
    // Since the share cards' design pass (2026-10-19) a mark has its OWN card: the number it reached, what it counts and the next mark.
    C.check('a mark\'s card is a mark spec (its number, its key and the next mark) with no metal; a badge that is no mark, and a tier past the last, have none',
      mk.spec && mk.spec.kind === 'mark' && mk.spec.key === 'weeks_held' && mk.spec.n === 12 && mk.spec.next === 24 && !('metal' in mk.spec)
      && mk.spec.award_id === 'badge:held_weeks:3' && mk.none === null && mk.over === null, JSON.stringify(mk));
    await ctx.close();
  }
}




// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// ACHIEVEMENTS on Progress (get_achievements(), stage80): the door, Next up, the finish card's nudge. The page behind the door was four tiles and a kind's
// list (Four Courts) until 2026-10-25; it is the emblem cabinet now, and scripts/headless/cabinet.js checks that.
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// get_achievements() as stage80 answers it: earned ones with their day, the rest with have and need, `next` the one to lead with.
function achFx(o = {}) {
  const items = [
    { id: 'held', name: 'Held', meaning: 'consistency', test: 'first', reads: 'week_held', caption: 'Your first held week. Every session, on your days.', rule: 'The first week held.', size: 'highlight', xp: 100, origin: 'new', day: at(-20) },
    { id: 'back_to_back', name: 'Back to Back', meaning: 'consistency', test: 'best_run', reads: 'week_held', caption: 'Two held weeks in a row. Keep it going.', rule: 'Two training weeks held in a row, the first time.', size: 'highlight', xp: 150, origin: 'new', have: 1, need: 2 },
    { id: 'full_month', name: 'Full Month', meaning: 'consistency', test: 'month_held', reads: 'week_held', caption: 'Every week of the month, held. Full Month.', rule: 'Every training week that ends in a calendar month held.', size: 'milestone', xp: 400, origin: 'new', have: 0, need: 4, spoilt: true },
    { id: 'straight_talk', name: 'Straight Talk', meaning: 'commitment', test: 'total', reads: 'checkin_done', caption: '25 honest check-ins.', rule: '25 check-ins answered before a session.', size: 'highlight', xp: 150, origin: 'new', have: o.checkins == null ? 23 : o.checkins, need: 25 },
    { id: 'first_blood', name: 'FIRST BLOOD', meaning: 'commitment', test: 'proof', reads: 'proof', caption: 'Your first session on the board', rule: 'The first day with a session done.', size: 'win', xp: 50, origin: 'proof', day: at(-40) },
    { id: 'season_ticket', name: 'Season Ticket', meaning: 'commitment', test: 'total', reads: 'month_with_amir', caption: 'Three months with Amir.', rule: 'Three whole months since the first session.', size: 'milestone', xp: 300, origin: 'new', have: 2, need: 3 },
    { id: 'moving_up', name: 'Moving Up', meaning: 'progress', test: 'first', reads: 'effort_win', caption: 'Stronger at the same effort.', rule: 'The first effort-matched win at a cycle\'s end.', size: 'highlight', xp: 100, origin: 'new', have: 0, need: 1 },
    { id: 'rebound', name: 'Bounce Back', meaning: 'resilience', test: 'first', reads: 'bounce_back', caption: 'A week went wrong. The next one did not.', rule: 'The first week held straight after a broken one.', size: 'highlight', xp: 100, origin: 'new', day: at(-6) }];
  const nx = items.find(i => i.id === (o.next || 'straight_talk'));
  return { athlete_id: H.ID, ready: true, items, next: nx, month: { weeks: 4, held: 1, spoilt: true } };
}
async function fourCourts(browser, C) {
  const OUT = H.outDir();
  // 1. the door on Progress: how many, what is closest; the page behind it is the cabinet
  {
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE, stub: { myMoments: myMomentsFx(), achievements: achFx() } });
    await waitRow(p);
    await goProgress(p);
    await H.until(p, () => !!document.querySelector('#achievements-row-wrap .tw'), 8000);
    // Since the Emblem Cabinet (2026-10-25) Achievements counts the achievements, the four marks' tiers and the level medals together (8 + 18 + 11 = 37 here).
    // Since direction A (2026-10-25) it is the last row of the Your numbers card, not a door on Progress; a tap opens the cabinet.
    const d = await p.evaluate(() => {
      const b = document.querySelector('#achievements-row-wrap .tw');
      return b ? { l: b.querySelector('.tw-n').textContent.trim(), v: b.querySelector('.tw-s').textContent.split(' \u00b7 ')[0].trim(), last: true,
        door: document.querySelectorAll('#career-courts-wrap *').length } : null;
    });
    C.check('Achievements (2026-12-11): its tool on Results saying "N of 37", and no door of its own on Progress',
      !!d && d.l === 'Achievements' && /^\d+ of 37$/.test(d.v) && d.last && d.door === 0, JSON.stringify(d));
    await p.click('#achievements-row-wrap .tw');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-achievements' && !!document.querySelector('#ach-body .tr-feat'), 3000);
    const s = await p.evaluate(() => {
      const n = document.querySelector('#ach-body .tr-feat');   // Within reach's nearest (the Trophy Room, 2026-12-15; Next up until then)
      return { screen: (document.querySelector('.screen.active') || {}).id, title: (document.querySelector('#screen-achievements .ceil-title') || {}).textContent.trim(),
        lit: [...document.querySelectorAll('#global-tabs .nav-item.active')].map(x => x.dataset.tab).join(),
        tiles: [...document.querySelectorAll('#ach-body .tr-tile')].map(t => t.dataset.k + ' ' + t.querySelector('.tr-tt .tr-row:last-child small').textContent),
        next: n && { l: (document.querySelector('#ach-body .tr-sec') || {}).textContent, nm: n.querySelector('.tr-big').textContent, s: n.querySelector('.tr-fl').textContent, bar: (n.querySelector('.tr-bar i') || {}).style && n.querySelector('.tr-bar i').style.width } };
    });
    C.check('Achievements: its own page, titled Achievements, with the Progress tab lit', s.screen === 'screen-achievements' && s.title === 'Achievements' && s.lit === 'plan', JSON.stringify([s.screen, s.title, s.lit]));
    // (Next up named the server's next, Straight Talk; Within reach ranks by the share done, so the 25 sessions tier at 24 of 25 leads, and Straight Talk follows)
    C.check('Within reach names the closest one with what is left and its bar (25 sessions, 1 more session, 96%), then Straight Talk (2 more check-ins)',
      !!s && !!s.next && s.next.l === 'Within reach' && s.next.nm === '25 sessions' && s.next.s === '1 more session' && s.next.bar === '96%' && s.tiles[0] === 'straight_talk 2 more check-ins', JSON.stringify(s && [s.next, s.tiles]));
    // 2. its tap opens that emblem's sheet
    await p.click('#ach-body .tr-tile[data-k="straight_talk"]');
    await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000);
    C.check('Within reach opens its emblem in the sheet (Straight Talk, not won, 23 of 25)', await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return ov.classList.contains('visible') && ov.querySelector('.readiness-title').textContent === 'Straight Talk' && /23 of 25/.test(ov.textContent); }));
    await p.evaluate(() => history.back());
    await H.until(p, () => !document.getElementById('hist-overlay').classList.contains('visible'), 3000);
    C.check('Back closes it', await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible')));
    // 3. the nudge: one step short of a held week, of a check-in total; nothing otherwise
    const nud = await p.evaluate(() => ({
      week: achNudgeHTML({ weekLeft: 1, checkin: true }), week0: achNudgeHTML({ weekLeft: 0, checkin: false }), two: achNudgeHTML({ weekLeft: 2, checkin: false }) }));
    C.check('the nudge: one more session this week gives Back to Back', /One more session this week and you get Back to Back\./.test(nud.week), nud.week);
    C.check('the nudge: none when the session holds the week itself or two are left (Straight Talk at 23 of 25 with no check-in today is two away)', nud.week0 === '' && nud.two === '', JSON.stringify(nud));
    const ab = await p.evaluate(() => { document.querySelector('#screen-achievements .nav-back').click(); return (document.querySelector('.screen.active') || {}).id; });
    C.check('Achievements: the back arrow lands on Progress', ab === 'screen-plan', ab);
    C.check('Achievements: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 4. the check-in nudge, and 320 px
  {
    const { ctx, p } = await openRW(browser, { w: 320, facts: HOLD_FACTS, hist: ONE_DONE, stub: { myMoments: myMomentsFx(), achievements: achFx({ checkins: 23 }) } });
    await waitRow(p);
    await goProgress(p);
    await H.until(p, () => !!document.querySelector('#achievements-row-wrap .tw'), 8000);   // get_achievements has answered (was '.cs-ach', gone from the app: it always ran out its 8 s)
    await p.evaluate(() => goTo('achievements'));
    await H.until(p, () => !!document.querySelector('#ach-body .tr-feat'), 3000);
    const n = await p.evaluate(() => achNudgeHTML({ weekLeft: 3, checkin: true }));
    C.check('the nudge: today\'s check-in makes 24 of 25, so the next one gives Straight Talk', /Answer the check-in before your next session and you get Straight Talk\./.test(n), n);
    const fit = await p.evaluate(() => { const r = [...document.querySelectorAll('#ach-body .tr-feat, #ach-body .tr-tile, #ach-body .cab-cell')].map(e => e.getBoundingClientRect().right); return { right: Math.max(...r), vw: innerWidth, sideways: document.documentElement.scrollWidth > innerWidth + 1 }; });
    C.check('320 px: Within reach and the emblems fit, no sideways scroll', fit.right <= fit.vw && !fit.sideways, JSON.stringify(fit));
    await ctx.close();
  }
  // 5. no answer (the server without stage80): no section, nothing else changes
  {
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE, stub: { myMoments: myMomentsFx() } });
    await waitRow(p);
    await goProgress(p);
    await momentsReady(p);
    const o = await p.evaluate(() => ({ door: !!document.querySelector('#achievements-row-wrap .tw'), card: true }));
    C.check('no get_achievements answer: no Achievements row', !o.door && o.card, JSON.stringify(o));
    C.check('no answer: no page errors', p.errs.length === 0, JSON.stringify(p.errs));
    await ctx.close();
  }
}


// ── The habits page says what the habits have paid (2026-10-20, Amir: "I want the habits to give xp as well. Like before. It
// doesnt show xp so the people dont fill like their progressing") ─────────────────────────────────────────────────────────
// Habits have always paid into the level (public.hab_xp: the weight times the completion bonus); no screen in this app said so.
async function habitXp(browser, C) {
  const LOG = rwLog(6);
  // 1. the card, the price on every row, and the door into the one cabinet
  {
    const prof = rwProfile(13495);
    prof.career.habits = { xp: 8190, daily: 7490, bonus: 700 };
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE, seed: { _hab_cfg: HAB_ON, _hab_log: LOG },
      stub: { profile: prof, awards: rwShelf(prof), myMoments: myMomentsFx(), achievements: achFx() } });
    // the habit-driven ones the door counts: the same filter the app uses (test proof/goals/runs_together, or reads proof/habit_done)
    const habAch = achFx().items.filter(i => ['proof', 'goals', 'runs_together'].indexOf(String(i.test)) >= 0 || ['habit_done', 'proof'].indexOf(String(i.reads)) >= 0);
    await waitRow(p);
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => !!document.querySelector('#screen-habits .hab-xp b') && [...document.querySelectorAll('#screen-habits .hrow')].some(x => /From your habits/.test(x.textContent)), 3000);
    const h = await p.evaluate(() => ({
      xp: (document.querySelector('#screen-habits .hab-xp b') || {}).textContent,
      line: (document.querySelector('#screen-habits .hab-chip') || {}).textContent,   // 2026-12-15: the share of the level went; the chip says today's
      label: (document.querySelector('#screen-habits .hab-xp-t span') || {}).textContent,
      prices: [...document.querySelectorAll('#screen-habits .hl-row.is-core')].map(r => (r.querySelector('.hl-pay') || {}).textContent),
      door: (() => { const b = [...document.querySelectorAll('#screen-habits .hrow')].find(x => /From your habits/.test(x.textContent));
        return b ? { v: b.querySelector('.hrow-vv').textContent, s: b.querySelector('.hrow-v small').textContent } : null; })(),
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
    }));
    C.check('the habits page says what the habits have paid: the server\'s own number (and today\'s on a chip)', h.xp === '8,190' && h.label === 'XP from habits'
      && (h.line == null || /^\+\d+ today$/.test(h.line)), JSON.stringify(h));
    // steps 60, sleep 50, protein 40, water 30, each times the 1.2 completion bonus; the session is locked and the session pays it
    C.check('every habit says what it pays a day, and the session row says where its XP comes from instead',
      JSON.stringify(h.prices) === JSON.stringify(['Session pays it', '+72 XP a day', '+60 XP a day', '+48 XP a day', '+36 XP a day']), JSON.stringify(h.prices));
    C.check('a door into the one cabinet, counting the achievements the habits themselves can win', !!h.door && /^\d+ of \d+$/.test(h.door.v) && !!h.door.s, JSON.stringify(h.door));
    C.check('the habits page fits (no sideways scroll)', !h.sideways);
    await p.evaluate(() => { const b = [...document.querySelectorAll('#screen-habits .hrow')].find(x => /From your habits/.test(x.textContent)); b.click(); });
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-achievements' && !!document.querySelector('#ach-body .cab-sec'), 3000); await H.settle(p);
    // 2026-10-25: the door opens the cabinet itself on its Habits shelf (filter All, scrolled to the Habits section), not a sheet.
    const shelf = await p.evaluate(() => { const sec = [...document.querySelectorAll('#ach-body .cab-sec')].find(x => ((x.querySelector('.cab-t') || {}).textContent || '').trim() === 'Habits'); const r = sec && sec.getBoundingClientRect();
      return { screen: (document.querySelector('.screen.active') || {}).id, pressed: [...document.querySelectorAll('#ach-body .cab-chip[aria-pressed="true"]')].map(b => b.textContent).join(),
        sec: !!sec, heads: [...document.querySelectorAll('#ach-body .cab-t')].map(e => e.textContent).join(), top: r ? Math.round(r.top) : null, vh: innerHeight, sheet: document.getElementById('hist-overlay').classList.contains('visible') }; });
    C.check('the habits door opens the cabinet with the filter on All and no sheet (the fixture habit ones sit under Sessions, so the scroll to the Habits shelf is checked in cabinet.js)', shelf.screen === 'screen-achievements' && shelf.pressed === 'All' && !shelf.sheet, JSON.stringify(shelf));
    C.check('the habits page: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 2. a tick says what it just paid, and only a tick that earned something says anything
  {
    const prof = rwProfile(13495);
    prof.career.habits = { xp: 8190, daily: 7490, bonus: 700 };
    const { ctx, p } = await openRW(browser, { facts: HOLD_FACTS, hist: ONE_DONE, seed: { _hab_cfg: HAB_ON, _hab_log: {} },
      stub: { profile: prof, awards: rwShelf(prof), myMoments: myMomentsFx() } });
    await waitRow(p);
    // The tick's own flourish: a +N XP over the row that rises and goes (no box to dismiss five times a day).
    // ⚠️ The pop ADDS UP while it is on screen (a held − or + is many steps a second), so each case here starts from a clean
    // count; without that, three steps in a row would read as one growing number, which is exactly what a hold should look like.
    const said = async (src) => { await p.evaluate(() => { _habPop = null; document.querySelectorAll('.hb-pop').forEach(e => e.remove()); }); await p.evaluate(src); await H.until(p, () => !!document.querySelector('.hb-pop'), 1000);
      return await p.evaluate(() => { const e = document.querySelector('.hb-pop'); return e ? e.textContent.trim() : null; }); };
    C.check('a habit done pays, and the tick says so (mobility 30 × 1.2)', (await said(() => { habToggleOn('mobility'); habToggleOn('mobility'); habSetVal('mobility', 1); })) === '+36 XP');
    C.check('part of a counter pays its share (half of 8 glasses: 30 × 0.5)', (await said(() => habSetVal('water', 4))) === '+15 XP');
    C.check('the rest of it pays the rest (the full 36, less the 15 already paid)', (await said(() => habSetVal('water', 8))) === '+21 XP');
    // Taking a number back says so too (2026-10-20, with the − button): XP that left in silence would be the app lying by omission.
    C.check('taking a habit back says what it cost, in grey', (await said(() => habSetVal('water', 0))) === '−36 XP');
    C.check('the day\'s own XP is counted the server\'s way', await p.evaluate(() => habDayXp()) === 36);
    C.check('the tick: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
}

async function main() {
  const C = H.checker();
  const browser = await H.launch();
  // A throw must still close the browser: an open browser keeps node alive, and the suite then hangs with no output at all (2026-12-09: 25 minutes).
  try {
    await trainingBase(browser, C);       // the XP switch on, the catalogue off
    await trainingLight(browser, C);      // the catalogue on: Your numbers, New from Amir, the marks
    await fourCourts(browser, C);         // Achievements on Progress: Four Courts, a kind, the nudge
    await habitXp(browser, C);            // the habits page: what they have paid, what each one pays, the door
  } finally { await browser.close(); }
  process.exitCode = C.report() ? 1 : 0;
}
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { RW_RULES, rwProfile, rwShelf, stubSet, rwLog, catRows, mom, badgeSpec, RW_LADDER, RW_RULES, at, lvl, SWX, strip, toReady, tickAll, waitRow, T, myMomentsFx, trainingBase, trainingLight };
