// Finish card audit: synthetic screenshots only (made-up athlete "Alex Rivera", stubbed Supabase). Read-only on the app.
// node finish-audit.js <repo> <outdir>   (BASE env = the served worktree)
'use strict';
const fs = require('fs'), path = require('path');
const REPO = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const H = require(path.join(REPO, 'scripts/headless/lib.js'));
const DAY = 86400000, at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const CASES = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/career/xp_cases.json'), 'utf8'));
const LEVEL = CASES.rules.level;
function lvl(xp) {
  const cost = n => Math.max(10, Math.round(LEVEL.base * Math.pow(n, LEVEL.growth) / 10) * 10);
  let lv = 1, spent = 0, c = cost(1);
  while (xp - spent >= c) { spent += c; lv++; c = cost(lv); }
  return { level: lv, xp_in_level: xp - spent, level_cost: c, to_next: c - (xp - spent) };
}
const PRICES = { session_finished: 400, session_finished_early: 200, full_log: 50, checkin_done: 20, week_held: 400, bounce_back: 100 };
const SWX = at(-40);
const LADDER = {
  held_weeks: { now: 3, have: 7, name: 'Hold Serve', next: 8, tier: 1, phone: 'week', counts: ['week_held'], next_tier: 2, size_next: 'highlight' },
  century: { have: 24, name: 'Century', next: 25, phone: 'session', counts: ['session_finished', 'session_finished_early'], next_tier: 1, size_next: 'highlight' },
  full_log: { have: 9, name: 'Paper Trail', next: 10, phone: 'session', counts: ['full_log'], next_tier: 1, size_next: 'win' },
  bests: { have: 12, name: 'Record Breaker', next: 25, tier: 2, next_tier: 3, size_next: 'milestone' },
};
function profile(xp, o = {}) {
  return { athlete_id: H.ID, ready: true, shadow: false, switch: { xp: SWX, catalogue: at(-3) }, rules_version: 3,
    career: Object.assign({ xp, habits: {}, facts: {}, facts_xp: 0 }, lvl(xp)),
    season: { name: 'S', starts_on: at(-30), points: 1 }, week: { from: at(-6), points: 900 }, since: '2026-06-06', kept: null,
    numbers: { weeks_held: { now: 3, best: 7 }, sessions_with_amir: o.sessions || 24, personal_bests: o.bests || 12, comebacks: 5, days_on_target: 88, perfect_days: 19,
      four: { consistency: { key: 'weeks_held', value: 3, best: 7 }, commitment: { key: 'sessions_with_amir', value: o.sessions || 24 }, progress: { key: 'personal_bests', value: o.bests || 12 }, resilience: { key: 'comebacks', value: 5 } } },
    titles_owned: [], rules: { version: 3, level: LEVEL, season: { title_points: 2000 }, prices: PRICES },
    missions: [], quest: null, badges: [], achievements: [],
    catalogue_version: '4@1760774400', owned: (o.owned || ['achievement:first_best']).slice().sort(), title_worn: null,
    slam: { consistency: null, commitment: null, progress: null, resilience: null, grand: null }, ladder: o.ladder || LADDER,
    near: [{ id: 'century', name: 'Century', have: 24, next: 25, pct: 96 }], moments: o.moments || [], records: o.records };
}
const HAB_ON = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
function prog() {
  const P = H.fixture({ dated: false });
  P.cycles.forEach((c, i) => { const s = -10 + (i - P.currentCycleIndex) * 35; c.startDate = at(s); c.endDate = at(s + 34); });
  const d1 = P.workouts.days[0];
  d1.completionTitle = d1.completionTitle || 'Strong work today.';
  d1.completionMessage = d1.completionMessage || 'Legs done. Eat well tonight and sleep early.';
  return P;
}
const SPINE = H.SPINE.map(e => e.id === 'barbell-back-squat' ? Object.assign({}, e, { pattern: 'squat', impact: 'none' })
  : e.id === 'dumbbell-bulgarian-split-squat' ? Object.assign({}, e, { pattern: 'single-leg', impact: 'none' }) : e);
const S = (w, n, r) => ({ w: String(w), n: String(n), r: String(r), d: true });
const histSess = (on, sq, ss, o8) => ({ completed_on: at(on), day: '1', readiness: 4, log: [
  { ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: '', sets: [1, 2, 3].map(() => S(sq, 6, 7)) },
  { ex: 'Dumbbell Bulgarian Split Squat', block: 'Strength', reps: 8, note: '', sets: [1, 2, 3].map(() => S(ss, 8, o8 ? 8 : 7)) }] });

async function run(browser, name, o) {
  const P0 = profile(o.xp0, o.p0 || {});
  const seed = Object.assign({ _hab_cfg: HAB_ON, _srpe_1: '7' }, o.seed || {});
  if (o.lvseen) seed._lvseen = o.lvseen;
  const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, tz: 'UTC', prog: prog(), hist: o.hist || [], spine: SPINE,
    stub: { tables: { career_rules: [{ version: 4, switch: { xp: SWX, catalogue: 'off' } }], career_facts: [] }, profile: P0 }, seed });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await H.until(p, () => !!(window.CAREER_T && CAREER_T.p && CAREER_T.p.ready), 8000);
  await p.evaluate(() => {
    openDayView('1');
    const t0 = Date.now() - 52 * 60000;
    localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 }));
    renderTimer('1');
  });
  await H.until(p, () => document.querySelectorAll('#day1 .checklist-item').length > 0, 3000);
  const n = await p.evaluate(() => document.querySelectorAll('#day1 .checklist-item').length);
  const tickN = o.partial ? 3 : n;
  for (let i = 0; i < tickN; i++) await p.evaluate(i => { const c = document.querySelectorAll('#day1 .checklist-item')[i]; if (c.classList.contains('collapsed')) toggleExpand(c); if (!c.classList.contains('checked')) toggleCheckOnly(c, '1'); }, i);
  await p.evaluate(() => { try { hideAaToast(); } catch (e) {} });
  if (o.partial) await p.evaluate(() => { const c = document.getElementById('confirm-1'); c.dataset.early = '1'; localStorage.setItem(ATHLETE_ID + '_whyearly_d1', 'time'); refreshConfirmCard('1'); });
  await H.until(p, () => document.getElementById('confirm-1').classList.contains('ready'), 4000);
  await p.evaluate(() => { document.querySelectorAll('#day1 .checklist-item').forEach(c => { if (!c.classList.contains('collapsed')) toggleExpand(c); }); });
  await H.settle(p);
  const shots = [];
  const el = async (sel, file) => { const h = await p.$(sel); if (h) { await h.scrollIntoViewIfNeeded(); await H.settle(p); const f = path.join(OUT, file); await h.screenshot({ path: f }); shots.push(f); } };
  await el('#confirm-1', name + '-1-before-done.png');
  // what the server will answer after the session saves
  if (o.offline) await p.evaluate(() => { window.__STUB.mode = 'offline'; });
  else await p.evaluate(pr => { window.__STUB.profile = pr; }, profile(o.xp1, o.p1 || {}));
  await p.evaluate(() => finishDay('1'));
  if (!o.offline) {
    await H.until(p, () => { const e = document.querySelector('#earn-1'); return !!e && !e.hidden && !/adding it up/.test(e.textContent); }, 8000);
    await p.waitForTimeout(1400);   // moments open 0.7 s after the answer
  } else await p.waitForTimeout(1500);
  await H.settle(p);
  const vf = path.join(OUT, name + '-2-viewport-after-done.png'); await p.screenshot({ path: vf }); shots.push(vf);
  const mom = await p.evaluate(() => { const m = document.querySelector('.hl-moment'); return m ? m.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null; });
  if (mom) { await p.evaluate(() => { const m = document.querySelector('.hl-moment'); const b = m && [...m.querySelectorAll('button')].find(x => /not now|✕|close/i.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (b) b.click(); else if (m) m.remove(); }); await H.settle(p); }
  await p.waitForTimeout(2500); await H.settle(p);
  await el('#complete-1', name + '-3-finished-card.png');
  const info = await p.evaluate(() => ({
    earn: (document.getElementById('earn-1') || {}).innerText,
    bands: [...document.querySelectorAll('#hlwin-1 .hl-band, #hlwin-1 .hl-band-more')].map(b => b.innerText.replace(/\s+/g, ' ').trim()),
    status: (document.getElementById('send-status-1') || {}).innerText,
    earnRec: localStorage.getItem(ATHLETE_ID + '_earn_d1'),
    recs: localStorage.getItem(ATHLETE_ID + '_1rm'),
    title: (document.querySelector('#complete-1 .complete-title') || {}).innerText,
    rects: ['.complete-title', '.complete-sub', '.complete-by', '#earn-1', '.hl-band-slot', '.complete-sugg-slot'].map(s => { const e = document.querySelector('#complete-1 ' + s) || document.querySelector(s); if (!e) return s + ':none'; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return s + ' y' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' row ' + cs.gridRowStart + ' bg ' + cs.backgroundColor + ' op ' + cs.opacity; }),
    bandCss: (() => { const b = document.querySelector('#hlwin-1 .hl-band'); if (!b) return null; const cs = getComputedStyle(b), t = getComputedStyle(b.querySelector('b')); return { bg: cs.backgroundColor, color: t.color, op: cs.opacity, anim: cs.animationName, cls: b.className, dark: document.documentElement.className + ' ' + document.body.className.slice(0,120) }; })(),
  }));
  await ctx.close();
  return { name, moment: mom, info, errs, shots };
}

(async () => {
  const browser = await H.launch();
  const out = [];
  const L19 = (() => { let x = 0; while (lvl(x).level < 20) x += 10; return x; })();   // first XP at level 20
  const prior = [histSess(-9, 75, 20), histSess(-16, 70, 18)];
  const seedSets = (sq, ss) => ({ _setlog_Barbell_Back_Squat: [1, 2, 3, 4].map(() => S(sq, 6, 8)), _setlog_Dumbbell_Bulgarian_Split_Squat: [1, 2, 3].map(() => S(ss, 8, 8)) });
  const scen = [
    ['a-ordinary', { xp0: 10000, xp1: 10470, hist: prior, seed: seedSets(75, 20) }],
    ['b-one-record', { xp0: 10000, xp1: 10620, hist: prior, seed: seedSets(80, 20) }],
    ['c-multiple-records', { xp0: 10000, xp1: 10745, hist: [histSess(-9, 75, 20, 1), histSess(-16, 70, 18, 1)], seed: seedSets(80, 24) }],
    ['d-achievement', { xp0: 10000, xp1: 10620, hist: prior, seed: seedSets(80, 20),
      p1: { owned: ['achievement:first_best', 'achievement:the_foundry'], moments: [{ award_id: 'achievement:the_foundry', kind: 'achievement', item: 'the_foundry', size: 'milestone', day: at(0), full: true, xp: 0,
        spec: { kind: 'achievement', name: 'THE FOUNDRY', meaning: 'commitment', caption: 'Four weeks of putting the work in.', date: at(0) } }] } }],
    ['e-level-up-decade', { xp0: L19 - 300, xp1: L19 + 170, hist: prior, seed: seedSets(80, 20), lvseen: { 10: 1 } }],
    ['f-partial', { xp0: 10000, xp1: 10250, hist: prior, seed: seedSets(80, 20), partial: true }],
    ['g-offline', { xp0: 10000, xp1: 0, hist: prior, seed: seedSets(80, 20), offline: true }],
  ];
  for (const [nm, o] of scen.filter(s => !process.env.ONLY || s[0] === process.env.ONLY)) { try { out.push(await run(browser, nm, o)); } catch (e) { out.push({ name: nm, error: String(e.stack || e) }); } }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results' + (process.env.ONLY ? '-' + process.env.ONLY : '') + '.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
})();
