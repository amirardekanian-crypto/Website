// The redesigned finished card, synthetic data only (made-up athlete, stubbed Supabase). node fsum-shots.js <repo> <out> [only]
'use strict';
const fs = require('fs'), path = require('path');
const REPO = process.argv[2], OUT = process.argv[3], ONLY = process.argv[4] || '';
fs.mkdirSync(OUT, { recursive: true });
const H = require(path.join(REPO, 'scripts/headless/lib.js'));
const DAY = 86400000, at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10), TODAY = at(0);
const LEVEL = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/career/xp_cases.json'), 'utf8')).rules.level;
function lvl(xp) {
  const cost = n => Math.max(10, Math.round(LEVEL.base * Math.pow(n, LEVEL.growth) / 10) * 10);
  let lv = 1, spent = 0, c = cost(1);
  while (xp - spent >= c) { spent += c; lv++; c = cost(lv); }
  return { level: lv, xp_in_level: xp - spent, level_cost: c, to_next: c - (xp - spent) };
}
const SWX = at(-40);
const LADDER = { century: { have: 24, name: 'Century', next: 25, phone: 'session', counts: ['session_finished', 'session_finished_early'], next_tier: 1, size_next: 'highlight' } };
function profile(xp, o = {}) {
  return { athlete_id: H.ID, ready: true, shadow: false, switch: { xp: SWX, catalogue: at(-3) }, rules_version: 3,
    career: Object.assign({ xp, habits: {}, facts: {}, facts_xp: 0 }, lvl(xp)),
    season: { name: 'S', starts_on: at(-30), points: 1 }, week: { from: at(-6), points: 900 }, since: '2026-06-06', kept: null,
    numbers: { weeks_held: { now: 3, best: 7 }, sessions_with_amir: 25, personal_bests: 12, comebacks: 5, days_on_target: 8, perfect_days: 1,
      four: { consistency: { key: 'weeks_held', value: 3, best: 7 }, commitment: { key: 'sessions_with_amir', value: 25 }, progress: { key: 'personal_bests', value: 12 }, resilience: { key: 'comebacks', value: 5 } } },
    titles_owned: [], rules: { version: 3, level: LEVEL, season: { title_points: 2000 }, prices: { session_finished: 400, session_finished_early: 200, full_log: 50, checkin_done: 20 } },
    missions: [], quest: null, badges: [], achievements: [], catalogue_version: '4@1', owned: (o.owned || ['achievement:first_best', 'badge:century:1']).slice().sort(), title_worn: null,
    slam: { consistency: null, commitment: null, progress: null, resilience: null, grand: null }, ladder: LADDER, near: [], moments: o.moments || [],
    records: o.records || [], session_xp: o.sx ? [o.sx] : [] };
}
const R = (lift, kinds, w, n, pw, pn, xp, x) => Object.assign({ day: TODAY, plan_day: 1, lift, kinds, w, n, was: pw != null || pn != null ? JSON.parse(JSON.stringify({ w: pw === null ? undefined : pw, n: pn })) : undefined, xp }, x || {});
const SQ = R('Barbell Back Squat', ['strength', 'performance'], 80, 6, 75, 6, 150, { est: 102.9, was: { w: 75, n: 6, est: 97.1 } });
const SS = R('Dumbbell Bulgarian Split Squat', ['performance'], 24, 8, 20, 8, 125);
const PU = R('Pull-Up', ['performance'], null, 10, null, 8, 100);
const AP = R('Assisted Dip', ['performance'], 25, 6, 30, 6, 75, { assisted: true });
const CB = R('Barbell Back Squat', [], 77.5, 6, null, null, 0, { cycle_best: true });
// a cycle best is never an exercise that set a record in the same session (stage163: no cycle_best row where the series has a lifetime record)
const CB2 = R('Romanian Deadlift', [], 100, 6, null, null, 0, { cycle_best: true });
const sx = (xp, parts) => ({ day: TODAY, plan_day: 1, xp, parts });
const P_FULL = [{ kind: 'session_finished', xp: 400 }, { kind: 'full_log', xp: 50 }, { kind: 'checkin_done', xp: 20 }];
function prog() {
  const P = H.fixture({ dated: false });
  P.cycles.forEach((c, i) => { const s = -10 + (i - P.currentCycleIndex) * 35; c.startDate = at(s); c.endDate = at(s + 34); });
  const d1 = P.workouts.days[0];
  d1.completionTitle = 'Strong work today.';
  d1.completionMessage = 'Legs are done for the week. Eat a proper meal tonight and get to bed early.';
  d1.completionTitle_fa = 'امروز عالی کار کردی.'; d1.completionMessage_fa = 'پاها برای این هفته تمومه. امشب یه غذای درست بخور و زود بخواب.';
  return P;
}
const SPINE = H.SPINE.map(e => e.id === 'barbell-back-squat' ? Object.assign({}, e, { pattern: 'squat', impact: 'none' }) : e);
const S = (w, n, r) => ({ w: String(w), n: String(n), r: String(r), d: true });
const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
// Day 2 done earlier this week, so the week reads 2 of 2 (or 1 of 2 when not).
const histDay2 = [{ completed_on: at(-1), day: '2', readiness: 4, log: [] }];

async function run(browser, name, o) {
  const xp1 = o.xp1, got = o.sx ? o.sx.xp : 0, xp0 = xp1 - got;
  const seed = { _hab_cfg: { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() }, _srpe_1: '7',
    _setlog_Barbell_Back_Squat: [1, 2, 3, 4].map(() => S(80, 6, 8)), _setlog_Dumbbell_Bulgarian_Split_Squat: [1, 2, 3].map(() => S(24, 8, 8)) };
  const { ctx, p } = await H.openProgram(browser, Object.assign({ w: o.w || 390, h: 844, tz: 'UTC', dark: !!o.dark, prog: prog(), hist: o.week2 === false ? [] : histDay2, spine: SPINE, seed,
    reduced: !!o.reduced,
    stub: { tables: { career_rules: [{ version: 4, switch: { xp: SWX, catalogue: 'off' } }], career_facts: [] }, profile: profile(xp0) } }, o.fa ? { init: FARSI } : {}));
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await H.until(p, () => !!(window.CAREER_T && CAREER_T.p && CAREER_T.p.ready), 8000);
  await p.evaluate(() => { openDayView('1'); const t0 = Date.now() - 52 * 60000; localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 })); renderTimer('1'); });
  await H.until(p, () => document.querySelectorAll('#day1 .checklist-item').length > 0, 3000);
  const n = await p.evaluate(() => document.querySelectorAll('#day1 .checklist-item').length);
  for (let i = 0; i < (o.partial ? 3 : n); i++) await p.evaluate(i => { const c = document.querySelectorAll('#day1 .checklist-item')[i]; if (c.classList.contains('collapsed')) toggleExpand(c); if (!c.classList.contains('checked')) toggleCheckOnly(c, '1'); }, i);
  await p.evaluate(() => { try { hideAaToast(); } catch (e) {} });
  if (o.partial) await p.evaluate(() => { const c = document.getElementById('confirm-1'); c.dataset.early = '1'; refreshConfirmCard('1'); });
  await H.until(p, () => document.getElementById('confirm-1').classList.contains('ready'), 4000);
  if (o.offline) { await p.evaluate(() => { window.__STUB.mode = 'offline'; }); await ctx.setOffline(true); }
  else await p.evaluate(pr => { window.__STUB.profile = pr; }, profile(xp1, { records: o.records, sx: o.sx, moments: o.moments, owned: o.owned }));
  await p.evaluate(() => finishDay('1'));
  if (o.offline) await H.until(p, () => !!document.querySelector('#fsum-1 .fs-xp.is-wait'), 6000);
  else await H.until(p, () => !!document.querySelector('#fsum-1 .fs-xp:not(.is-wait)'), 8000);
  await p.waitForTimeout(1500);
  const mom = await p.evaluate(() => !!document.querySelector('.hl-moment'));
  if (mom) { const f = path.join(OUT, name + '-moment.png'); await p.screenshot({ path: f }); await p.evaluate(() => { const b = [...document.querySelectorAll('.hl-moment button')].find(x => /not now/i.test(x.textContent) || /بعدا|بعداً/.test(x.textContent)); if (b) b.click(); }); await H.settle(p); }
  if (o.openAll) await p.evaluate(() => { document.querySelectorAll('#fsum-1 details').forEach(d => { d.open = true; }); });
  if (o.openNext) await p.evaluate(() => { const d = document.getElementById('fs-next-1'); if (d) d.open = true; });
  await H.settle(p);
  const info = await p.evaluate(() => {
    const q = s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim());
    return { hero: q('#fsum-1 .fs-hero .fin-h, #fsum-1 .fs-early'), tiles: q('#fsum-1 .fin-tile'), heads: q('#fsum-1 .fs-h'), recs: q('#fsum-1 .fs-rec'),
      xp: q('#fsum-1 .fs-xp'), week: q('#fsum-1 .fs-week'), hab: q('#habit-tick-1'), wa: q('#complete-1 .complete-wa .wa-inline').filter(Boolean), waShown: [...document.querySelectorAll('#complete-1 .complete-wa .wa-inline')].some(e => e.offsetParent), next: q('#fs-next-1 .fs-next-k'), nextOpen: (document.getElementById('fs-next-1') || {}).open, lw: q('#sugg-1 .lw-l'), coach: q('#fsum-1 .fs-coach p'), rate: (document.getElementById('complete-1') || {}).classList && document.getElementById('complete-1').classList.contains('rate-open'), bands: q('#hlwin-1 .hl-band'), overflowX: document.documentElement.scrollWidth - innerWidth,
      missing: window.AAI18N && AAI18N.missing ? [...AAI18N.missing].slice(-40) : null };
  });
  await p.addStyleTag({ content: '#global-tabs { visibility: hidden !important; }' });   // the fixed tab bar would sit over an element shot
  const h = await p.$('#complete-1'); await h.scrollIntoViewIfNeeded(); await H.settle(p);
  const f = path.join(OUT, name + '.png'); await h.screenshot({ path: f });
  // the changed areas, cropped (2026-12-14 review): the records, the level card, Amir's message, and the bottom (status to Your rating)
  const crop = async (tag, sel1, sel2) => {
    const r = await p.evaluate(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b || a); if (!x || !y || !x.getBoundingClientRect().height) return null;
      const r1 = x.getBoundingClientRect(), r2 = y.getBoundingClientRect(); return { y: r1.top + scrollY - 8, h: r2.bottom - r1.top + 16 }; }, [sel1, sel2]);
    if (r) await p.screenshot({ path: path.join(OUT, name + '-' + tag + '.png'), fullPage: true, clip: { x: 0, y: Math.max(0, r.y), width: o.w || 390, height: r.h } });
  };
  await crop('records', '#fsum-1 .fs-hero .fin-h', '#fsum-1 .fs-xp');
  await crop('coach', '#fsum-1 .fs-week', '#fsum-1 .fs-share');
  await crop('bottom', '#send-status-1', '#complete-1 .rate-fold');
  await ctx.close();
  return Object.assign({ name, errs, file: f, moment: mom }, info);
}
(async () => {
  const browser = await H.launch(), out = [];
  const full = sx(470, P_FULL);
  const S1 = [
    ['01-ordinary-en-390', { xp1: 10470, sx: full }],
    ['02-one-record-en-390', { xp1: 10620, records: [SQ], sx: sx(620, P_FULL.concat([{ kind: 'personal_best', xp: 150 }])) }],
    ['03-multiple-records-en-390', { xp1: 10920, records: [SQ, SS, PU, AP], sx: sx(920, P_FULL.concat([{ kind: 'personal_best', xp: 450 }])), openAll: true }],
    ['04-cycle-best-en-390', { xp1: 10470, records: [CB, CB2], sx: full }],
    ['05-partial-en-390', { xp1: 10250, partial: true, sx: sx(250, [{ kind: 'session_finished_early', xp: 200 }, { kind: 'checkin_done', xp: 20 }, { kind: 'full_log', xp: 30 }]), week2: false }],
    ['06-offline-en-390', { xp1: 10000, offline: true }],
    ['07-level-up-en-390', { xp1: (() => { let x = 10000; while (lvl(x).level < 12) x += 10; return x + 120; })(), records: [SQ], sx: sx(620, P_FULL.concat([{ kind: 'personal_best', xp: 150 }])) }],
    ['08-multiple-fa-390', { fa: true, xp1: 10920, records: [SQ, SS, PU, AP], sx: sx(920, P_FULL.concat([{ kind: 'personal_best', xp: 450 }])), openAll: true }],
    ['09-one-record-fa-dark-390', { fa: true, dark: true, xp1: 10620, records: [SQ], sx: sx(620, P_FULL.concat([{ kind: 'personal_best', xp: 150 }])) }],
    ['10-multiple-en-dark-390', { dark: true, xp1: 10920, records: [SQ, SS, PU, AP], sx: sx(920, P_FULL.concat([{ kind: 'personal_best', xp: 450 }])) }],
    ['11-multiple-en-320', { w: 320, xp1: 10920, records: [SQ, SS, PU, AP], sx: sx(920, P_FULL.concat([{ kind: 'personal_best', xp: 450 }])), openAll: true }],
    ['12-multiple-fa-dark-320', { w: 320, fa: true, dark: true, xp1: 10920, records: [SQ, SS, PU, AP, CB2], sx: sx(920, P_FULL.concat([{ kind: 'personal_best', xp: 450 }])) }],
    ['13-partial-fa-320', { w: 320, fa: true, xp1: 10250, partial: true, sx: sx(250, [{ kind: 'session_finished_early', xp: 200 }, { kind: 'checkin_done', xp: 20 }, { kind: 'full_log', xp: 30 }]) }],
    ['14-offline-en-dark-320', { w: 320, dark: true, xp1: 10000, offline: true }],
    ['15-recovery-open-en-390', { xp1: 10620, records: [SQ], sx: sx(620, P_FULL.concat([{ kind: 'personal_best', xp: 150 }])), openNext: true }],
    ['16-recovery-open-fa-dark-390', { fa: true, dark: true, xp1: 10620, records: [SQ], sx: sx(620, P_FULL.concat([{ kind: 'personal_best', xp: 150 }])), openNext: true }],
  ];
  for (const [nm, o] of S1.filter(s => !ONLY || s[0].indexOf(ONLY) >= 0)) { try { out.push(await run(browser, nm, o)); } catch (e) { out.push({ name: nm, error: String(e.stack || e) }); } }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(out, null, 1));
  out.forEach(r => console.log(JSON.stringify(Object.assign({}, r, { file: undefined }))));
})();
