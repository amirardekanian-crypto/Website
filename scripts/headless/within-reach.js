// Within reach and the achievement details (Amir and Codex, 2026-12-17: the approved within-reach mockup): node scripts/headless/within-reach.js [--out <dir>] [--shots] [--only=en,fa]
//
// Progress → Achievements → Within reach, and one achievement's sheet, with the server of stage170 (shape, now, best, now_d on an unearned item). One made-up athlete in four
// moments (the repo is public): TODAY (a 6-day Steps streak with today still open, 268,400 steps this month, 64 sessions), MISSED (yesterday's goal was missed: the streak is
// 0 now, its best 6), NEWMONTH (the month just began: 8,200 steps, its best 294,000) and OLD (a server before stage170: no `now`, so a run or a month is unknown, never its best).
// The checks hold the page to the item's numbers; nothing here counts anything. --shots saves screenshots (320 and 390, English and Farsi, light and dark, the sheets).
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; BASE=http://127.0.0.1:<port>) or run it through check.js.
'use strict';
const path = require('path');
const H = require('./lib');
const R = require('./career');
const CB = require('./cabinet');
const { at, rwShelf, catRows, myMomentsFx } = R;
const RULES = [{ version: 17, switch: { xp: at(-60), catalogue: 'off' } }];
const SHOTS = process.argv.includes('--shots');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

// Every achievement the catalogue has, as get_achievements() sends one not won: its have and need, and from stage170 its shape, now, best and now_d.
function build(sc) {
  const rows = catRows().filter(r => r.kind === 'achievement');
  const items = rows.map(r => {
    const b = r.body, it = { id: r.id, name: b.name, meaning: b.meaning, test: b.test, reads: b.reads, caption: b.caption, rule: b.rule, size: b.size, xp: b.xp, origin: b.origin };
    const need = b.at != null ? b.at : b.proof_need > 1 ? b.proof_need : null;
    if (need != null) { it.need = need; it.have = 0; }
    const t = b.test, pm = String(b.proof_measure || '');
    if (['best_run', 'weeks_running', 'days_running'].includes(t) || (t === 'proof' && /^streak:/.test(pm))) it.shape = 'run';
    else if (['month_sum', 'month_days', 'month_count', 'month_all', 'month_held'].includes(t)) it.shape = 'month';
    else if (t === 'proof') it.shape = 'total';
    if (sc.stage170 === false) delete it.shape;
    return it;
  });
  const by = id => items.find(i => i.id === id);
  const won = (id, daysAgo, xp) => { const i = by(id); i.day = at(-daysAgo); i.done_on = i.day; i.xp_won = xp != null ? xp : i.xp; delete i.have; delete i.need; };
  won('first_steps', 40, 30); won('three_on_your_feet', 30, 60); won('steps_month_100k', 25); won('steps_month_200k', 12); won('sessions_30', 120); won('sessions_40', 90); won('month_one', 200, 0);
  if (sc.earnedStreak) won('on_your_feet', 1);
  const run = (id, now, best, nowD) => { const i = by(id); if (sc.stage170 === false) { i.have = best; return; } i.have = best; i.now = now; i.best = best; if (nowD) i.now_d = nowD; };
  const yest = at(-1), two = at(-2);
  if (!sc.earnedStreak) {
    if (sc.key === 'today') run('on_your_feet', 6, 6, yest);
    if (sc.key === 'missed') run('on_your_feet', 0, 6, two);
    if (sc.key === 'newmonth') run('on_your_feet', 3, 6, yest);
    if (sc.key === 'old') run('on_your_feet', 0, 6);
    if (sc.key === 'donetoday') run('on_your_feet', 6, 6, at(0));
    if (sc.key === 'twodays') run('on_your_feet', 6, 6, at(-2));
    if (sc.key === 'zeromonth') run('on_your_feet', 0, 0);
  }
  const g2 = by('ground_covered_2'); g2.have = 6; if (sc.stage170 !== false) { g2.now = sc.key === 'missed' ? 0 : sc.key === 'newmonth' ? 3 : 6; g2.best = 6; if (sc.key !== 'old') g2.now_d = sc.key === 'missed' ? two : yest; }
  const m3 = by('steps_month_300k');
  const mNow = sc.key === 'zeromonth' ? 0 : sc.key === 'newmonth' ? 8200 : 268400, mBest = sc.key === 'newmonth' ? 294000 : 279600;
  m3.have = Math.min(mBest, m3.need);
  if (sc.stage170 !== false) { m3.now = mNow; m3.best = Math.min(mBest, m3.need); m3.shape = 'month'; }
  by('sessions_75').have = sc.key === 'newmonth' ? 67 : 64; by('sessions_75').need = 75;
  by('all_court').have = 0;
  // weeks checked in and cycles in a row: runs too (stage170 shape), both broken here: best 2, now 0
  if (sc.stage170 !== false) for (const id of ['checked_in_4', 'best_cycles_3']) { const i = by(id); i.have = 2; i.now = 0; i.best = 2; i.shape = 'run'; } else for (const id of ['checked_in_4', 'best_cycles_3']) by(id).have = 2;
  // SWEEP: every run, month and cycle item of the catalogue not won, going now (one short of its need), as stage170 sends it: every one of their sheets is read in Farsi
  if (sc.key === 'sweep') {
    const sh = t => ['best_run', 'weeks_running', 'days_running', 'weeks_checked_in', 'cycles_running'].includes(t) ? 'run' : ['month_sum', 'month_days', 'month_count', 'month_held'].includes(t) ? 'month' : t === 'kinds_in_cycle' ? 'cycle' : '';
    for (const i of items) {
      const k = sh(i.test); if (!k || i.day) continue;
      if (i.test === 'month_held') i.need = 4;
      if (!(i.need > 1)) continue;
      i.shape = k; i.now = Math.max(1, i.need - 1); i.best = i.now; i.have = i.now;
      if (k === 'run' && ['days_running'].includes(i.test)) i.now_d = at(-1);
    }
    for (const i of items) if (i.id === 'on_your_feet') { i.shape = 'run'; i.now = 3; i.best = 6; i.have = 6; i.now_d = at(-1); }
  }
  return { athlete_id: H.ID, ready: true, items, next: by('sessions_75'), month: { weeks: 4, held: 1, spoilt: false } };
}
const SCS = { sweep: { key: 'sweep' }, donetoday: { key: 'donetoday' }, twodays: { key: 'twodays' }, zeromonth: { key: 'zeromonth' }, today: { key: 'today' }, missed: { key: 'missed' }, newmonth: { key: 'newmonth' }, old: { key: 'old', stage170: false }, earned: { key: 'today', earnedStreak: true } };

async function open(browser, name, o = {}) {
  const sc = SCS[name], ach = build(sc);
  const profile = CB.profileFx({ level: 24 });
  const stub = { tables: { career_rules: RULES, career_facts: [], career_catalogue: catRows() }, profile, awards: rwShelf(profile), myMoments: myMomentsFx(), achievements: ach };
  const r = await H.openProgram(browser, { w: o.w || 390, h: 844, tz: o.tz || 'UTC', hist: [], stub, dark: !!o.dark,
    init: o.fa ? "localStorage.setItem('aa_lang', 'fa');" : "localStorage.setItem('aa_lang', 'en');",
    seed: { _hab_cfg: { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() } } });
  r.ach = ach;
  return r;
}
const toCab = async p => {
  await p.evaluate(() => { goTo('plan'); goTo('achievements'); });
  await H.until(p, () => !!document.querySelector('#ach-body .tr-hero'), 8000);
  await H.until(p, () => !!document.querySelector('#ach-body .tr-lv') && !!document.querySelector('#tr-share button'), 8000);
  await H.settle(p);
};
const T = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
const reach = p => p.evaluate(() => {
  const B = document.getElementById('ach-body'), q = s => B.querySelector(s), t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return { feat: q('.tr-feat') ? { k: q('.tr-feat').dataset.k, big: t(q('.tr-big')), left: t(q('.tr-fl')), small: t(q('.tr-feat .tr-row small')), bar: q('.tr-feat .tr-bar i') ? q('.tr-feat .tr-bar i').style.width : '', tag: t(q('.tr-feat .tr-tag')) } : null,
    tiles: [...B.querySelectorAll('.tr-reach .tr-tile')].map(x => ({ k: x.dataset.k, name: t(x.querySelector('.tr-row b')), sub: t(x.querySelector('.tr-tt .tr-row:nth-child(2) small')), n: t(x.querySelector('.tr-n')) })),
    keys: [...B.querySelectorAll('.tr-reach [data-k]')].map(x => x.dataset.k) };
});
const sheetOf = async (p, k) => {
  await p.evaluate(k => openEmblem(k), k); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p);
  return p.evaluate(() => { const ov = document.getElementById('hist-overlay'), q = s => ov.querySelector(s), t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
    return { title: t(q('.readiness-title')), strip: t(q('.tr-strip')), days: [...ov.querySelectorAll('.tr-days i')].map(i => i.classList.contains('on')), best: t(q('.tr-best')), bests: [...ov.querySelectorAll('.tr-best')].map(t),
      detail: t(q('.tr-detail')), xp: t(q('.tr-xp')), go: [...ov.querySelectorAll('.tr-go')].map(t), meta: [...ov.querySelectorAll('.cab-meta')].map(t), rungs: [...ov.querySelectorAll('.tr-rung')].map(b => b.dataset.k), left: t(q('.tr-scope')) }; });
};
const closeSheet = p => p.evaluate(() => { try { closeHistorySheet(); } catch (e) {} });
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const MON = new Date().toLocaleString('en-US', { month: 'long' });
const NEXT = '1 ' + new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleString('en-US', { month: 'long' });

async function checks(browser, C) {
  // ── TODAY ──
  {
    const { ctx, p } = await open(browser, 'today', { w: 390 });
    await toCab(p);
    const g = await reach(p);
    C.check('today: a streak one day short with today still open leads, large, and says to do it today', !!g.feat && g.feat.k === 'on_your_feet' && g.feat.left === 'Hit your Steps goal today' && g.feat.small === '6 of 7 days' && g.feat.bar === '86%', JSON.stringify(g.feat));
    C.check('today: then the monthly target by its share done (89%), then sessions (64/75); one per ladder', g.tiles.length === 2 && g.tiles[0].k === 'steps_month_300k' && g.tiles[0].n === '89%' && g.tiles[0].sub === '31,600 more steps this month'
      && g.tiles[1].k === 'sessions_75' && g.tiles[1].n === '64/75' && g.tiles[1].sub === '11 more sessions', JSON.stringify(g.tiles));
    const s = await sheetOf(p, 'on_your_feet');
    C.check('today: the streak\'s sheet: its seven days (six lit), what is left, its best apart, what counts, and the Steps shortcut', s.days.length === 7 && s.days.filter(Boolean).length === 6 && /Hit your Steps goal today/.test(s.strip) && /6 of 7 days/.test(s.strip)
      && s.best === 'Best · 6 days' && /exercise credit/.test(s.detail) && s.go.includes('Open Steps') && s.xp === '+150 XP when you win it', JSON.stringify(s));
    if (SHOTS) await p.screenshot({ path: path.join(OUT, 'sheet-streak-en-light-390.png') });
    await p.evaluate(() => { const b = document.querySelector('#hist-overlay .tr-go[onclick*="steps"]'); b && b.click(); }); await H.settle(p);
    C.check('today: Open Steps opens the Steps habit sheet', await p.evaluate(() => !!document.querySelector('#hist-overlay #hb-sheet')), '');
    await closeSheet(p);
    const m = await sheetOf(p, 'steps_month_300k');
    C.check('today: the monthly sheet: this month\'s count, its bar, what is left, the best month apart, when the count begins again', m.left === MON + ' · 268,400 of 300,000 steps' && /31,600 more steps this month/.test(m.strip) && m.bests.includes('Best month · 279,600 steps')
      && m.bests.includes('New count begins ' + NEXT) && /Only recorded steps count/.test(m.detail) && m.rungs.join() === 'steps_month_100k,steps_month_200k,steps_month_300k', JSON.stringify(m));
    if (SHOTS) await p.screenshot({ path: path.join(OUT, 'sheet-month-en-light-390.png') });
    await closeSheet(p);
    const l = await sheetOf(p, 'sessions_75');
    C.check('today: the lifetime sheet: All time, its count, what is left, "carries over", and the Next up shortcut stays', /All time · 64 of 75 sessions/.test(l.meta.join('|')) && /11 more sessions/.test(l.strip) && /carries over/.test(l.detail) && !l.best, JSON.stringify(l));
    await closeSheet(p);
    const cell = await p.evaluate(() => { const c = cabItems().find(x => x.id === 'ground_covered_2'); return { sh: cabShape(c), now: cabNow(c) }; });
    C.check('today: shape and now are read from the server\'s item', cell.sh === 'run' && cell.now === 6, JSON.stringify(cell));
    C.check('today: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // ── MISSED ──
  {
    const { ctx, p } = await open(browser, 'missed', { w: 390 });
    await toCab(p);
    const g = await reach(p);
    C.check('missed: the broken streak is gone from Within reach (never its best as the present); the month and the sessions are there', !g.keys.includes('on_your_feet') && !g.keys.includes('ground_covered_2') && g.feat && g.feat.k === 'steps_month_300k', JSON.stringify(g));
    const s = await sheetOf(p, 'on_your_feet');
    C.check('missed: its sheet says Start again today and keeps the best (6 days) apart; no bar of the old run', /Start again today/.test(s.strip) && s.best === 'Best · 6 days' && !s.days.length && !/6 of 7/.test(s.strip), JSON.stringify(s));
    if (SHOTS) await p.screenshot({ path: path.join(OUT, 'sheet-broken-en-light-390.png') });
    await closeSheet(p);
    const cell = await p.evaluate(() => { const c = cabItems().find(x => x.id === 'on_your_feet'); return cabCell(c).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); });
    C.check('missed: in the collection it reads Not yet, not 6 of 7', /Not yet/.test(cell) && !/6 of 7/.test(cell), cell);
    await ctx.close();
  }
  // ── NEW MONTH ──
  {
    const { ctx, p } = await open(browser, 'newmonth', { w: 390 });
    await toCab(p);
    const g = await reach(p);
    C.check('newmonth: the month counts from this month\'s 8,200 (3%), never last month\'s best (98%), so it does not lead; the 3-day streak is far from 7', !!g.feat && g.feat.k === 'sessions_75' && !g.keys.includes('on_your_feet'), JSON.stringify(g));
    const m = await sheetOf(p, 'steps_month_300k');
    C.check('newmonth: the sheet counts 8,200 and keeps the best month (294,000) apart', m.left === MON + ' · 8,200 of 300,000 steps' && m.bests.includes('Best month · 294,000 steps'), JSON.stringify(m));
    await ctx.close();
  }
  // ── YESTERDAY ONLY ──
  for (const [nm, want] of [['today', true], ['donetoday', false], ['twodays', false]]) {
    const { ctx, p } = await open(browser, nm, { w: 390 });
    await toCab(p);
    const g = await reach(p);
    const fin = g.feat && g.feat.k === 'on_your_feet' && g.feat.left === 'Hit your Steps goal today';
    C.check('finishable today needs yesterday: ' + nm + (want ? ' says do it today' : ' does NOT say it (counted ' + (nm === 'donetoday' ? 'today: tomorrow finishes it' : 'two days ago: the run is not claimed') + ')'), fin === want, JSON.stringify(g.feat));
    await ctx.close();
  }
  // ── A RUN LAST COUNTED TWO DAYS AGO IS OVER, WHATEVER `now` SAYS; THE FALLBACK NEVER BRINGS IT BACK ──
  {
    const { ctx, p } = await open(browser, 'twodays', { w: 390 });
    p.on('pageerror', () => {});
    await p.evaluate(() => {});
    await toCab(p);
    const g = await reach(p), s = await sheetOf(p, 'on_your_feet');
    const fb = await p.evaluate(() => { MOM_T.ach.next = { id: 'on_your_feet' }; return cabReach(cabItems().filter(c => c.id === 'on_your_feet')).map(c => c.id); });
    C.check('a day run last counted two days ago: not in Within reach, its sheet says Start again today, and the server\'s own next (the same streak) is not used as a fallback', !g.keys.includes('on_your_feet') && /Start again today/.test(s.strip) && !fb.includes('on_your_feet'), JSON.stringify([g.keys, s.strip, fb]));
    await ctx.close();
  }
  // ── A MONTH AT ZERO, A BROKEN RUN, A RUN NEVER STARTED, UNKNOWN: four different things ──
  {
    const { ctx, p } = await open(browser, 'zeromonth', { w: 390 });
    await toCab(p);
    const m = await sheetOf(p, 'steps_month_300k');
    C.check('zero month: the month begins at its own 0 of 300,000 (no "Start again today"), the best month apart, the count begins again', m.left === MON + ' · 0 of 300,000 steps' && !/Start again/.test(m.strip) && m.bests.includes('Best month · 279,600 steps') && m.bests.includes('New count begins ' + NEXT), JSON.stringify(m));
    await closeSheet(p);
    const s = await sheetOf(p, 'on_your_feet');
    C.check('never started run (now 0, best 0): no strip, no "Start again today"', !s.strip, JSON.stringify(s));
    await closeSheet(p);
    const w = await sheetOf(p, 'checked_in_4');
    C.check('a weeks-checked-in run that broke (now 0, best 2): Start again this week and Best · 2 weeks; never 2 of 4 as current', /Start again this week/.test(w.strip) && w.best === 'Best · 2 weeks' && !/2 of 4/.test(w.strip), JSON.stringify(w));
    await closeSheet(p);
    const c = await sheetOf(p, 'best_cycles_3');
    C.check('a cycles-in-a-row run that broke: Best · 2 cycles', /Start again this cycle/.test(c.strip) && c.best === 'Best · 2 cycles', JSON.stringify(c));
    const g = await reach(p);
    C.check('none of the broken runs is in Within reach', !g.keys.includes('checked_in_4') && !g.keys.includes('best_cycles_3'), JSON.stringify(g.keys));
    await ctx.close();
  }
  // ── OLD SERVER ──
  {
    const { ctx, p } = await open(browser, 'old', { w: 320 });
    await toCab(p);
    const g = await reach(p);
    C.check('old: a server before stage170 sends no `now`: a run or a month is unknown, so none of them leads Within reach; the sessions still do', !g.keys.includes('on_your_feet') && !g.keys.includes('steps_month_300k') && g.keys.includes('sessions_75'), JSON.stringify(g));
    const s = await sheetOf(p, 'on_your_feet');
    C.check('old: the streak\'s sheet shows its rule and XP and no strip', !s.strip && /150 XP/.test(s.xp), JSON.stringify(s));
    C.check('old: 320 px, nothing sideways, no page errors', (await sideways(p)) <= 0 && !p.errs.length, JSON.stringify([await sideways(p), p.errs]));
    await ctx.close();
  }
  // ── EARNED ──
  {
    const { ctx, p } = await open(browser, 'earned', { w: 390 });
    await toCab(p);
    const s = await sheetOf(p, 'on_your_feet');
    C.check('earned: an earned streak keeps its sheet (Won, the XP it was minted with, Share) and shows no progress strip', /^Won /.test(s.meta[0] || '') && !s.strip && /\+150 XP/.test(s.meta[0]), JSON.stringify(s));
    await ctx.close();
  }
  // ── FARSI, RTL, 320 ──
  for (const name of ['today', 'missed']) {
    const { ctx, p } = await open(browser, name, { fa: true, w: 320 });
    await toCab(p);
    await sheetOf(p, 'on_your_feet'); await p.waitForTimeout(400); const lad = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .tr-rung small')].map(e => e.textContent.trim()));
    C.check('farsi ' + name + ': the ladder\'s rung names are all Farsi', lad.length >= 4 && lad.every(t => /[؀-ۿ]/.test(t)), JSON.stringify(lad));
    C.check('farsi ' + name + ': the streak rule is the approved line', await p.evaluate(() => /۷ روز پشت‌سرهم به هدف قدم‌هات برس\./.test(document.querySelector('#hist-overlay .cab-sh-p').textContent)), '');
    await closeSheet(p);
    await sheetOf(p, 'steps_month_300k'); await p.waitForTimeout(400);
    C.check('farsi ' + name + ': the monthly line is the approved one', await p.evaluate(() => /فقط قدم‌هایی که ثبت کردی حساب می‌شن\. سهم ورزش اینجا حساب نمی‌شه\./.test(document.querySelector('#hist-overlay .tr-detail').textContent)), '');
    const mf = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .tr-scope, #hist-overlay .tr-best')].map(e => e.textContent.trim()));
    C.check('farsi ' + name + ': the month line and the new-count line are Farsi, the month Gregorian', mf.length >= 2 && mf.every(t => /[؀-ۿ]/.test(t)) && /(ژانویه|فوریه|مارس|آوریل|مه|ژوئن|ژوئیه|اوت|سپتامبر|اکتبر|نوامبر|دسامبر)/.test(mf.join(' ')), JSON.stringify(mf));
    const latin = await p.evaluate(() => { const out = []; for (const root of [document.querySelector('#ach-body .tr-reach'), document.querySelector('#hist-overlay .cab-sh')]) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (/[A-Za-z]{2,}/.test(t) && !(n.parentElement && n.parentElement.closest('[translate=no],.tr-big'))) out.push(t); } } return out; });
    C.check('farsi ' + name + ': Within reach and the sheets have no English left (an emblem\'s own name stays)', !latin.filter(t => !/^[A-Z0-9 ]+$/.test(t)).length, JSON.stringify(latin.filter(t => !/^[A-Z0-9 ]+$/.test(t)).slice(0, 12)));
    const digits = await p.evaluate(() => { const out = []; for (const root of [document.querySelector('#ach-body .tr-reach'), document.querySelector('#hist-overlay .cab-sh')]) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/[0-9]/.test(n.textContent) && !(n.parentElement && n.parentElement.closest('[translate=no],svg'))) out.push(n.textContent.trim()); } return out; });
    C.check('farsi ' + name + ': every number is in Persian digits', !digits.length, JSON.stringify(digits.slice(0, 10)));
    C.check('farsi ' + name + ': right to left, 320 px, nothing sideways, no page errors', (await p.evaluate(() => document.documentElement.dir)) === 'rtl' && (await sideways(p)) <= 0 && !p.errs.length, JSON.stringify([await sideways(p), p.errs]));
    await ctx.close();
  }
  // ── YESTERDAY IS A CALENDAR DAY ──
  {
    const { ctx, p } = await open(browser, 'today', { w: 390, tz: 'Europe/London' });
    const r = await p.evaluate(() => {
      const RD = Date, fix = (y, m, d, h, mi) => { const t = new RD(y, m, d, h, mi).getTime(); class D extends RD { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } } window.Date = D; };
      const out = {};
      fix(2026, 2, 30, 0, 30); out.after = cabYesterdayYmd();      // the day after the clocks went forward: 24 hours back is 23:30 on the 28th
      fix(2026, 9, 26, 0, 30); out.back = cabYesterdayYmd();       // the day after they went back: a 25-hour day
      fix(2027, 0, 1, 0, 30); out.year = cabYesterdayYmd();
      window.Date = RD; return out;
    });
    C.check('yesterday is calendar arithmetic: the 29th after the spring clocks change, the 25th after the autumn one, 31 December across a year', r.after === '2026-03-29' && r.back === '2026-10-25' && r.year === '2026-12-31', JSON.stringify(r));
    await ctx.close();
  }
  // ── EVERY RUN, MONTH AND CYCLE, IN FARSI (the sweep) ──
  {
    const { ctx, p } = await open(browser, 'sweep', { fa: true, w: 320 });
    await toCab(p);
    const ids = await p.evaluate(() => cabItems().filter(c => c.kind === 'ach' && !c.won && ['run', 'month', 'cycle'].indexOf(cabShape(c)) >= 0 && cabNow(c) != null).map(c => c.key));
    const bad = [], strips = {};
    for (const k of ids) {
      await sheetOf(p, k); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const out = [], root = document.querySelector('#hist-overlay .cab-sh'), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { if (n.parentElement.closest('svg,script,style')) continue; const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t) out.push(t); }
        const st = root.querySelector('.tr-strip'); return { all: out, strip: st ? st.textContent.replace(/\s+/g, ' ').trim() : '' }; });
      strips[k] = r.strip;
      for (const t0 of r.all) {
        const t = t0.replace(/[\u2066-\u2069]/g, '').replace(/ [IVX]+$/, '');
        if (/^[A-Z0-9 ·'’&+-]+$/.test(t)) continue;
        if (/[A-Za-z]/.test(t) || /[0-9]/.test(t) || /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)\s*·|·\s*(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|بهمن|اسفند)/.test(t) || /[۰-۹],[۰-۹]/.test(t)) bad.push(k + ': ' + t);
      }
      await closeSheet(p);
    }
    C.check('farsi sweep: every run, month and cycle sheet (' + ids.length + ') is all Farsi: no English, no Latin digits, no Shamsi month beside a Gregorian one, Persian thousands separators', ids.length > 25 && !bad.length, JSON.stringify(bad.slice(0, 30)));
    C.check('farsi sweep: Court Month says its minutes, Library Regular its sessions, Three-Best Month its records',
      /دقیقه/.test(strips['court_month'] || '') && /جلسه/.test(strips['library_month'] || '') && /رکورد/.test(strips['bests_month_3'] || ''), JSON.stringify([strips['court_month'], strips['library_month'], strips['bests_month_3']]));
    const mon = await p.evaluate(() => {
      const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], out = [];
      const shams = /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/;
      for (const m of M) for (const tail of ['435 of 600 minutes', '268,400 of 300,000 steps', '12 of 20 days', '2 of 4 weeks', '3 of 4 sessions', '2 of 3 records', '2 of 3', '0 of 3 records', '0 of 600 minutes'].concat([''])) {
        const en = tail ? m + ' · ' + tail : 'New count begins 1 ' + m, fa = AAI18N.t(en);
        if (fa === en || /[A-Za-z]/.test(fa.replace(/[\u2066-\u2069]/g, '')) || /[0-9]/.test(fa) || shams.test(fa) || /[۰-۹],[۰-۹]/.test(fa)) out.push(en + ' => ' + fa);
      }
      return out;
    });
    const words = await p.evaluate(() => ['Your steps number in one day, for the first time.', 'Oiled Up I', 'Oiled Up II', 'Three Days Loose', 'Fifteen Days Loose', 'Hold every training week of a calendar month, at least four. It is decided when the month ends.'].map(x => AAI18N.t(x).replace(/[\u2066-\u2069]/g, '')));
    C.check('farsi: Codex\'s lines (First Steps rule, Oiled Up I and II, Three Days Loose, Fifteen Days Loose) are exactly as approved, and Full Month has no technical text',
      words[0] === 'برای اولین بار به هدف روزانهٔ قدم‌هات برس.' && words[1] === 'انعطاف و تحرک I' && words[2] === 'انعطاف و تحرک II' && words[3] === 'سه روز تمرین تحرک‌پذیری' && words[4] === '۱۵ روز تمرین تحرک‌پذیری' && !/[A-Za-z]/.test(words[5]), JSON.stringify(words));
    C.check('farsi: every Gregorian month with every unit (minutes, steps, days, weeks, sessions, records) and every new-count line is Farsi, Gregorian, in Persian digits and separators', !mon.length, JSON.stringify(mon.slice(0, 12)));
    C.check('farsi sweep: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
}

let OUT;
async function shots(browser) {
  const langs = ONLY.length ? ONLY : ['en', 'fa'];
  for (const name of ['today', 'missed', 'newmonth', 'old'])
    for (const lang of langs)
      for (const dark of [false, true])
        for (const w of [320, 390]) {
          const { ctx, p } = await open(browser, name, { w, dark, fa: lang === 'fa' });
          await toCab(p);
          const y = await p.evaluate(() => { const h = [...document.querySelectorAll('#ach-body .tr-sec')].find(e => e.nextElementSibling && e.nextElementSibling.classList.contains('tr-reach')); return h ? h.getBoundingClientRect().top + scrollY - 12 : 0; });
          await p.evaluate(y => window.scrollTo(0, y), y); await H.settle(p);
          await p.screenshot({ path: path.join(OUT, `reach-${name}-${lang}-${dark ? 'dark' : 'light'}-${w}.png`) });
          if (w === 390 || name === 'today') for (const [k, tag] of [['on_your_feet', 'streak'], ['steps_month_300k', 'month'], ['sessions_75', 'life']]) {
            if (name === 'old' && tag !== 'streak') continue;
            await sheetOf(p, k); await p.waitForTimeout(500);
            await p.screenshot({ path: path.join(OUT, `sheet-${tag}-${name}-${lang}-${dark ? 'dark' : 'light'}-${w}.png`) }); await closeSheet(p);
          }
          if (p.errs.length) console.log('ERRORS', name, lang, dark, w, p.errs);
          await ctx.close();
        }
}

if (require.main === module) (async () => {
  OUT = H.outDir();
  const browser = await H.launch();
  const C = H.checker();
  try {
    if (!process.argv.includes('--shots-only')) { try { await checks(browser, C); } catch (e) { C.check('the run finished', false, String(e.message || e).split('\n')[0]); } }
    if (SHOTS || process.argv.includes('--shots-only')) await shots(browser);
  } finally { await browser.close(); }
  process.exitCode = C.report() ? 1 : 0;
})();
