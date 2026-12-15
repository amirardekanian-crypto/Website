// Progress → Results, redesigned (Amir and Codex, 2026-12-14, the boards "results-board" and "weeks-revised"): node scripts/headless/results-redesign.js [--out <dir>]
//
// On made-up data (the repo is public): the order of Results (the athlete card, Milestones, Training improvements, Your weeks, the month's goal, the tools);
// the athlete card's picture, medal and level with no XP figure; the four milestones two by two; Training improvements in its three looks (several lifts,
// one lift with a bar per session, only two sessions as First and Best), a lighter session kept as a lower bar (never a staircase), the win's best bar in
// the strength colour, a heavier-for-fewer-reps win said in words with no kg from → to, an effort-only win said in words with no graph, the last cycle's
// lifts labelled so in a new cycle's first days (and the Last cycle line not repeating them); Your weeks: the calendar with the week's row tinted, today
// ringed, sessions of planned and time trained; Move minutes with a bar a week, the dashed line, "N more to earn" only this week and only from the
// server's rule, the server's paid XP on a closed week and never a payout it has not made, a tap on a week choosing it in the chart AND the calendar,
// Back to this week; Add activity and How it works still there. Polish (2026-12-15): Milestones aligned across columns, XP kept with its number, the athlete card's picture drawn whole at 2:1. Screenshots at 390 and 320 px, English and Farsi, light and dark.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const path = require('path');
const H = require('./lib');
const C = require('./cabinet');   // openMe(): a career profile, the catalogue and the cabinet (cabinet.js runs its own checks only as the script)

const calDay = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

// The current cycle (Load & Build) began 24 days ago: week 4 of 5 is under way. The last cycle ran 35 days before it.
function prog() {
  const P = H.fixture();
  P.currentCycleIndex = 1;
  P.cycles.forEach((c, i) => { c.startDate = calDay(-24 + (i - 1) * 35); c.endDate = calDay(-24 + (i - 1) * 35 + 34); });
  return P;
}
// A session: [exercise, weight ('' for body weight), reps, effort] per lift, two sets each.
const S = (d, lifts, day) => ({ completed_on: calDay(d), day: day || '1', readiness: 4, log: lifts.map(([ex, w, n, r]) => ({ ex, block: 'Strength', reps: n, note: '',
  sets: [{ w: String(w), n, r: String(r || 7), d: true }, { w: String(w), n, r: String(r || 7), d: true }] })) });
const CUR = [-23, -16, -9, -2];
const HISTS = {
  // Several lifts: the leg press 86 → 130 → 120 → 180 (a lighter third session stays lower), the row 16 → 18 → 20 → 18, push-ups 10 → 12 reps.
  // The fixture's plan has two days: day 1 carries the three lifts, day 2 a goblet squat held steady (no win). Six plan sessions in all, the same
  // days the calendar below shows (Codex, 2026-12-14: the count and the calendar must agree): two in weeks 1 and 2 (held), one in weeks 3 and 4.
  multi: CUR.map((d, i) => S(d, [['Leg Press', [86, 130, 120, 180][i], 10], ['Dumbbell Row', [16, 18, 20, 18][i], 10], ['Push-Up', '', [10, 10, 11, 12][i]]]))
    .concat([-20, -13].map(d => S(d, [['Goblet Squat', 20, 10]], '2'))),
  one: CUR.map((d, i) => S(d, [['Leg Press', [86, 130, 120, 180][i], 10]])),
  two: [S(-16, [['Leg Press', 86, 10]]), S(-2, [['Leg Press', 180, 10]])],
  // Heavier for fewer reps: an estimate, never "60 → 70 kg".
  fewer: [S(-16, [['Barbell Back Squat', 60, 10]]), S(-2, [['Barbell Back Squat', 70, 6]])],
  // The same weight and reps, rated easier: words only.
  easier: [S(-16, [['Barbell Back Squat', 60, 8, 8]]), S(-2, [['Barbell Back Squat', 60, 8, 6]])],
  // A new cycle's first days: the last cycle's squat 60 → 80 kg, nothing yet in this one.
  last: [S(-55, [['Barbell Back Squat', 60, 6]]), S(-48, [['Barbell Back Squat', 70, 6]]), S(-34, [['Barbell Back Squat', 80, 6]])]
};
// get_five_weeks(): the cycle's five weeks, week 4 now. Move minutes per week as the server sends them (move_week()), its rule in `move`.
function fw(o = {}) {
  const wk = i => calDay(-24 + i * 7);
  const day = (n, k, mins, extra) => Object.assign({ day: calDay(n), k, title: k === 'plan' ? 'Lower Strength' : k === 'library' ? 'First Light' : '', mins }, extra || {});
  const W = [
    { w: 1, held: true, days: [day(-23, 'plan', 60), day(-21, 'court', 90, { kind: 'tennis', effort: 'normal', id: 'a1' }), day(-20, 'plan', 55)],
      move: { total: 290, plan: 200, lib: 0, court: 60, other: 0, walk: 30, steps: 8500, xp: 0 } },
    { w: 2, held: true, days: [day(-16, 'plan', 62), day(-14, 'court', 60, { kind: 'padel', effort: 'hard', id: 'a2' }), day(-13, 'plan', 50), day(-13, 'library', 14)],
      move: { total: 320, plan: 224, lib: 0, court: 60, other: 0, walk: 36, steps: 7800, xp: 150 } },
    { w: 3, held: false, days: [day(-9, 'plan', 60), day(-8, 'court', 75, { kind: 'tennis', effort: 'normal', id: 'a3' }), day(-6, 'library', 14)],
      move: { total: 275, plan: 180, lib: 10, court: 55, other: 0, walk: 30, steps: 8100, xp: 0 } },
    { w: 4, held: false, now: true, days: [day(-2, 'plan', 55), day(-1, 'court', 66, { kind: 'tennis', effort: 'normal', id: 'a4' })],
      move: Object.assign({ total: 216, plan: 120, lib: 0, court: 66, other: 0, walk: 30, steps: 8500, xp: 0 }, o.now || {}) },
    { w: 5, held: false, days: [] }
  ].map((w, i) => Object.assign({ from: wk(i), to: calDay(-24 + i * 7 + 6), plan: 2, done: w.days.filter(d => d.k === 'plan').length }, w));
  return { n: 2, from: wk(0), to: calDay(10), current: true, weeks: W, move: Object.assign({ line: 300, mark: 150, xp: 150, from: '2026-11-24', number: 7000 }, o.meta || {}) };
}
async function open(browser, o = {}) {
  const r = await C.openMe(browser, { w: o.w || 390, h: 844, level: 18,
    stub: { fiveWeeks: fw(o.fw) }, opts: { prog: prog(), hist: HISTS[o.hist || 'multi'], dark: !!o.dark } });
  const p = r.p;
  if (o.fa) {
    await p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); location.reload(); });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden') && document.documentElement.dir === 'rtl', null, { timeout: 20000 });
  }
  await p.evaluate(() => { goTo('plan'); pgView('results'); scrollTo(0, 0); });
  await H.until(p, () => !!document.querySelector('#fw-wrap .fw-cal') && !!document.querySelector('#pf-wrap .pf-md svg') && !!document.querySelector('#sb-wrap .sb-card'), 10000);
  await H.settle(p);
  return r;
}
const T = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);

async function main() {
  const t = H.checker(), shots = H.outDir();
  const browser = await H.launch();
  try {
    // ── The order, the athlete card, Milestones, several lifts ──
    {
      const { ctx, p } = await open(browser, {});
      const r = await p.evaluate(() => {
        const y = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top + scrollY) : -1; };
        const t2 = (e, s) => { const x = e.querySelector(s); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; };
        return { order: [y('#pg-seg'), y('#pf-wrap .pf-card'), y('#sb-wrap .sb-card'), y('#trend-wrap .im-card'), y('#fw-title'), y('#fw-wrap .fw-cal'), y('#fw-wrap .fw-mv'), y('#fw-wrap .fw-add'), y('#tools-title')],
          pf: { lv: t2(document, '.pf-lv b'), next: t2(document, '.pf-lv small'), img: !!document.querySelector('.pf-pic img'), medal: !!document.querySelector('.pf-md svg'), xp: /XP/.test(document.querySelector('.pf-card').textContent) },
          planPf: !!document.querySelector('#pg-plan .pf-card'),
          cells: [...document.querySelectorAll('#sb-wrap .sb-c')].map(c => ({ l: t2(c, '.sb-l'), n: t2(c, '.sb-n'), of: t2(c, '.sb-of'), bar: !!c.querySelector('.sb-bar i'), btn: c.tagName })),
          sbCols: getComputedStyle(document.querySelector('.sb-g')).gridTemplateColumns.split(' ').length,
          achLv: !!document.querySelector('#achievements-row-wrap .tw-lv'), achBadges: document.querySelectorAll('#achievements-row-wrap .tw-bd').length,
          im: { t: t2(document, '.im-t'), c: t2(document, '.im-c'), rows: [...document.querySelectorAll('#trend-wrap .im-cmp')].map(r => ({ n: t2(r, '.im-on'), p: t2(r, '.lm-p'),
            sets: [...r.querySelectorAll('.im-cr .im-cv b')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), meta: [...r.querySelectorAll('.im-cr .im-cv small')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
            bars: [...r.querySelectorAll('.im-cr .im-tr i')].map(i => parseFloat(i.style.width)), top: [...r.querySelectorAll('.im-cr')].findIndex(c => c.classList.contains('is-top')), graph: !!r.querySelector('.im-ch') })), all: document.getElementById('trend-wrap').textContent },
          share: !!document.querySelector('#trend-wrap .sh-ic'), goalSes: !!document.querySelector('#goal-wrap .cy-s') };
      });
      const o = r.order;
      t.check('Results in order: the switch, the athlete card, Milestones, Training improvements, Your weeks (calendar, Move minutes, Add activity), then the tools',
        o.every(v => v > 0) && o.every((v, i) => i === 0 || v > o[i - 1]), JSON.stringify(o));
      t.check('the athlete card: the cycle picture, the level medal, "Level 18", "Level 19", no XP figure; not on Your plan',
        r.pf.img && r.pf.medal && r.pf.lv === 'Level 18' && r.pf.next === 'Level 19' && !r.pf.xp && !r.planPf, JSON.stringify(r.pf));
      t.check('Milestones: the four numbers two by two, each its name, number, "of" its next mark and a bar, a door to Achievements',
        r.cells.length === 4 && r.sbCols === 2 && r.cells.map(c => c.l).join() === 'Weeks in a row,Sessions with Amir,Personal records,Comebacks' && r.cells.every(c => c.bar && c.btn === 'BUTTON' && /^of \d+$/.test(c.of)), JSON.stringify(r.cells));
      t.check('the Achievements tool keeps its badges and no longer repeats the level bar', !r.achLv && r.achBadges > 0, JSON.stringify([r.achLv, r.achBadges]));
      const lp = r.im.rows.find(x => x.n === 'Leg Press'), dr = r.im.rows.find(x => x.n === 'Row'), pu = r.im.rows.find(x => x.n === 'Push-Up');
      t.check('several lifts: "Top improvements", This cycle, three rows biggest first', r.im.t === 'Top improvements' && r.im.c === 'This cycle' && r.im.rows.length === 3, JSON.stringify(r.im).slice(0, 300));
      t.check('Leg Press: 86 kg × 10 then 180 kg × 10, +94 kg, two bars (the second the improved set, in full length, the first shorter), efforts and days named, no graph on a list',
        lp && lp.p === '+94 kg' && /^86 kg × 10$/.test(lp.sets[0]) && /^180 kg × 10$/.test(lp.sets[1]) && lp.bars.length === 2 && lp.bars[1] === 100 && lp.bars[0] < 60 && lp.top === 1
        && lp.meta.every(m => /^Effort 7 · \d{1,2} [A-Z][a-z]{2}$/.test(m)) && !lp.graph, JSON.stringify(lp));
      t.check('Dumbbell Row: 16 kg then 20 kg, +4 kg', dr && dr.p === '+4 kg' && /^16 kg/.test(dr.sets[0]) && /^20 kg/.test(dr.sets[1]) && dr.top === 1, JSON.stringify(dr));
      t.check('Push-Up: 10 reps then 12 reps, +2 reps', pu && pu.p === '+2 reps' && /^10 reps?/.test(pu.sets[0]) && /^12 reps?/.test(pu.sets[1]), JSON.stringify(pu));
      t.check('no percentage anywhere on Training improvements', !/%|≈/.test(r.im.all), r.im.all.slice(0, 200));
      t.check('Share a win sits on Training improvements now; the month\'s card no longer repeats the sessions count', r.share && !r.goalSes, JSON.stringify([r.share, r.goalSes]));
      await p.click('#trend-wrap .im-cmp');
      t.check('a comparison opens the lift\'s History', !!(await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000)));
      await ctx.close();
    }
    // ── One lift: the two comparison bars and, with three sessions or more, the graph under them; two sessions: the bars alone ──
    {
      const { ctx, p } = await open(browser, { hist: 'one' });
      const r = await p.evaluate(() => ({ t: document.querySelector('.im-t').textContent, cols: [...document.querySelectorAll('.im-col')].map(c => ({ v: c.querySelector('b').textContent, s: c.querySelector('small').textContent, top: c.classList.contains('is-top') })),
        sub: (document.querySelector('.im-sub') || {}).textContent, p: (document.querySelector('.im-cmp.is-one .lm-p') || {}).textContent, more: (document.querySelector('.im-cmp .im-more') || {}).textContent,
        sets: [...document.querySelectorAll('.im-cr .im-cv b')].map(b => b.textContent.trim()) }));
      t.check('one lift: "Biggest improvement", the two sets (86 kg × 10, 180 kg × 10), +94 kg, View sets and notes',
        r.t === 'Biggest improvement' && r.sets.join('|') === '86 kg × 10|180 kg × 10' && r.p === '+94 kg' && r.more === 'View sets and notes', JSON.stringify(r));
      t.check('one lift, four sessions: the graph, Best set each session (kg), 86 130 120 180 over Session 1 to 4, the last highlighted',
        r.sub === 'Best set each session (kg)' && r.cols.map(c => c.v).join() === '86,130,120,180' && r.cols[3].s === 'Session 4' && r.cols[3].top && !r.cols[1].top, JSON.stringify(r));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { hist: 'two' });
      const r = await p.evaluate(() => ({ sets: [...document.querySelectorAll('.im-cr .im-cv b')].map(e => e.textContent.trim()), graph: !!document.querySelector('.im-ch') }));
      t.check('only two sessions: the two bars (86 kg × 10, 180 kg × 10) and no graph', r.sets.join('|') === '86 kg × 10|180 kg × 10' && !r.graph, JSON.stringify(r));
      await ctx.close();
    }
    // ── Honest words ──
    {
      const { ctx, p } = await open(browser, { hist: 'fewer' });
      const r = await p.evaluate(() => ({ t: (document.querySelector('.im-t') || {}).textContent, cmp: !!document.querySelector('.im-cmp'), best: (document.querySelector('.im-best .im-bv b') || {}).textContent, more: !!document.querySelector('button.im-more'),
        all: document.getElementById('trend-wrap').textContent }));
      t.check('heavier for fewer reps (not comparable): the Best set card, 70 kg × 6, View sets and notes, no comparison, no percentage and no "60 → 70"',
        r.t === 'Best set' && !r.cmp && r.best === '70 kg × 6' && r.more && !/%|60 → 70/.test(r.all), JSON.stringify(r).slice(0, 300));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { hist: 'easier' });
      const r = await p.evaluate(() => ({ p: (document.querySelector('.im-cmp.is-one .lm-p') || {}).textContent, graph: !!document.querySelector('.im-ch'), sets: [...document.querySelectorAll('.im-cr .im-cv')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
        bars: [...document.querySelectorAll('.im-cr .im-tr i')].map(i => parseFloat(i.style.width)) }));
      t.check('effort alone: the pill Easier, the same set twice at Effort 8 then Effort 6, two equal bars, no graph',
        r.p === 'Easier' && !r.graph && /^60 kg × 8 ?Effort 8/.test(r.sets[0]) && /^60 kg × 8 ?Effort 6/.test(r.sets[1]) && r.bars[0] === r.bars[1], JSON.stringify(r));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { hist: 'last' });
      const r = await p.evaluate(() => ({ c: (document.querySelector('.im-c') || {}).textContent, f: [...document.querySelectorAll('#trend-wrap .im-cr .im-cv b')].map(b => b.textContent.trim()).join('|'), line: !!document.querySelector('#cylast-wrap .cy-last'), share: !!document.querySelector('#trend-wrap .sh-ic') }));
      t.check('a new cycle with nothing yet: the last cycle\'s squat 60 kg × 6 then 80 kg × 6 labelled Last cycle, no Share, and the Last cycle line does not repeat it',
        r.c === 'Last cycle' && r.f === '60 kg × 6|80 kg × 6' && !r.line && !r.share, JSON.stringify(r));
      await ctx.close();
    }
    // ── Your weeks ──
    {
      const { ctx, p } = await open(browser, {});
      const read = () => p.evaluate(() => {
        const t2 = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
        return { tm: t2('#fw-tm'), full: t2('.fw-full'), sel: [...document.querySelectorAll('#fw-wrap .fw-r.is-sel .fw-wl')].map(e => e.textContent.trim()), now: !!document.querySelector('#fw-wrap .fw-c.is-now'),
          held: [...document.querySelectorAll('#fw-wrap .fw-wl.is-held')].map(e => e.getAttribute('aria-label')), foot: t2('#fw-wrap .fw-f'), lg: t2('#fw-wrap .fw-lg'), fut: document.querySelectorAll('#fw-wrap .fw-c.is-fut').length, planCells: document.querySelectorAll('#fw-wrap .fw-c.is-p, #fw-wrap .fw-c.is-pl, #fw-wrap .fw-c[class*="fa-p"], #fw-wrap .fw-c[class*="fb-p"]').length,
          n: t2('#fw-wrap .fw-mv-n'), w: t2('#fw-wrap .fw-mv-w'), st: t2('#fw-wrap .fw-mv-st'), go: t2('#fw-wrap .fw-mv-go'), keys: t2('#fw-wrap .fw-mv-k'), steps: t2('#fw-wrap .fw-mv-s'),
          bars: [...document.querySelectorAll('#fw-wrap .fw-wc')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), selBar: t2('#fw-wrap .fw-wb.is-sel small'), line: !!document.querySelector('#fw-wrap .fw-wln'),
          add: !!document.querySelector('#fw-wrap .fw-add') };
      });
      let r = await read();
      t.check('Your weeks heading: Cycle 2 · Week 4 of 5', r.tm === 'Cycle 2 · Week 4 of 5', r.tm);
      t.check('the calendar: 2 full weeks, W1 and W2 ticked, this week\'s row chosen, today ringed, days to come outlined, the legend',
        r.full === '2 full weeks' && r.held.join() === 'Week 1, full,Week 2, full' && r.sel.join() === 'W4' && r.now && r.fut > 5 && /Plan/.test(r.lg) && /Court/.test(r.lg) && /Library/.test(r.lg), JSON.stringify(r).slice(0, 400));
      t.check('the calendar\'s foot: 6 of 10 plan sessions (cycleProgress(): the six plan sessions the calendar shows, two plan days a week for five weeks) and the time trained',
        /^6 of 10 plan sessions/.test(r.foot) && r.planCells === 6 && /trained$/.test(r.foot), JSON.stringify([r.foot, r.planCells]));
      t.check('this week: 216 of 300, This week, "84 more Move minutes to earn 150 XP" (the server\'s rule), How it works, the breakdown, steps with Includes activity credits and Goal 7,000',
        r.n === '216 of 300' && r.w === 'This week' && r.st === '84 more Move minutes to earn 150 XP' && r.go === 'How it works' && /Plan 120/.test(r.keys) && /Court 66/.test(r.keys)
        && /Includes activity credits/.test(r.steps) && /8,500 steps/.test(r.steps) && /Goal 7,000/.test(r.steps), JSON.stringify(r).slice(0, 500));
      t.check('the chart: five weeks, 290 320 275 216 and a dash for week 5, this week chosen, the dashed line; Add activity still there',
        r.bars.join('|') === '290W1|320W2|275W3|216W4|–W5' && r.selBar === 'W4' && r.line && r.add, JSON.stringify(r.bars));
      await p.click('#fw-wrap .fw-wb[data-from="' + await p.evaluate(() => FW.weeks[1].from) + '"]'); await H.settle(p);
      r = await read();
      t.check('a tap on week 2: chosen in the chart AND the calendar, 320 of 300, Week 2 and its day, Goal reached with the server\'s +150 XP, its breakdown and steps, no "more to earn", Back to this week, today still ringed',
        r.selBar === 'W2' && r.sel.length === 1 && /^W2/.test(r.sel[0]) && r.n === '320 of 300' && /^Week 2 · /.test(r.w) && r.st === 'Goal reached+150 XP' && /Plan 224/.test(r.keys) && /7,800 steps/.test(r.steps) && !/Goal 7,000/.test(r.steps) && r.go === 'Back to this week' && r.now, JSON.stringify(r).slice(0, 500));
      const pill = await p.evaluate(() => { const e = document.querySelector('#fw-wrap .fw-mv-st .fw-mv-xp'); return e ? { ws: getComputedStyle(e).whiteSpace, nb: /\d\u00a0XP$/.test(e.textContent), h: Math.round(e.getBoundingClientRect().height) } : null; });
      t.check('the paid week\'s "+150 XP" pill keeps its number and unit together (no-break space, no wrap, one line)', pill && pill.ws === 'nowrap' && pill.nb && pill.h < 30, JSON.stringify(pill));
      await p.screenshot({ path: path.join(shots, 'weeks-review-390.png'), fullPage: true });
      await p.click('#fw-wrap .fw-mv-go'); await H.settle(p);
      r = await read();
      t.check('Back to this week: week 4 again', r.selBar === 'W4' && r.go === 'How it works', JSON.stringify([r.selBar, r.go]));
      await p.click('#fw-wrap .fw-mv-go');
      t.check('How it works opens the counting sheet', !!(await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible') && /Move minutes/.test(document.getElementById('hist-overlay').textContent), 3000)));
      t.check('no page errors', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
    {
      // A closed week that reached the line with nothing paid (before the rule's first week): Goal reached and no XP; this week over the line, not yet paid: no payout claimed.
      const { ctx, p } = await open(browser, { fw: { now: { total: 354, plan: 228, court: 66, walk: 60, xp: 0 } } });
      const st = await T(p, '#fw-wrap .fw-mv-st');
      t.check('this week over the line but not yet paid: Goal reached and Best week yet, no XP claimed', /^Goal reached/.test(st) && !/XP/.test(st) && /Best week yet/.test(st), st);
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { fw: { meta: { xp: 0 } } });
      const st = await T(p, '#fw-wrap .fw-mv-st');
      t.check('a server whose rule pays nothing: no "more to earn" line', !st || !/XP/.test(st), String(st));
      await ctx.close();
    }
    // ── Screenshots and fit: 390 and 320, English and Farsi, light and dark ──
    for (const [w, fa, dark] of [[390, false, false], [390, false, true], [390, true, false], [390, true, true], [320, false, false], [320, false, true], [320, true, false], [320, true, true]]) {
      const { ctx, p } = await open(browser, { w, fa, dark });
      const side = await sideways(p);
      t.check(`${w}px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: nothing runs off the side`, side <= 0, String(side));
      // Every bar's number is the top thing where it stands (the dashed line runs behind the bars), and on a narrow phone a lift's name has the row.
      const clear = await p.evaluate(() => { const bad = []; document.querySelectorAll('#fw-wrap .fw-wb b').forEach(b => { b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || !b.contains(hit) && hit !== b) bad.push(b.textContent); }); scrollTo(0, 0); return bad; });
      t.check(`${w}px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: no Move number is crossed by the target line`, clear.length === 0, JSON.stringify(clear));
      // Polish (2026-12-15): in each row of Milestones the numbers and the bars line up across the two columns, whatever the names do ("Sessions with Amir" wraps at 320).
      const al = await p.evaluate(() => { const top = (e, s) => Math.round(e.querySelector(s).getBoundingClientRect().top * 10) / 10;
        const cs = [...document.querySelectorAll('#sb-wrap .sb-c')], rows = [[cs[0], cs[1]], [cs[2], cs[3]]];
        return rows.map(([a, b]) => ({ n: [top(a, '.sb-n'), top(b, '.sb-n')], bar: [top(a, '.sb-bar'), top(b, '.sb-bar')], lab: [a.querySelector('.sb-l').getClientRects().length && Math.round(a.querySelector('.sb-l').getBoundingClientRect().height), Math.round(b.querySelector('.sb-l').getBoundingClientRect().height)] })); });
      t.check(`${w}px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: Milestones' numbers and bars line up across both columns in both rows`, al.every(r => r.n[0] === r.n[1] && r.bar[0] === r.bar[1]), JSON.stringify(al));
      // The Move minutes' XP stays with its number (no break between them, the pill never wraps).
      const xp = await p.evaluate(() => { const l = document.querySelector('#fw-wrap .fw-mv-left'), x = l && l.textContent.trim();
        return { left: !!x && /[\d۰-۹]\u00a0(XP|امتیاز)$/.test(x), text: x, pills: [...document.querySelectorAll('#fw-wrap .fw-mv-xp')].map(e => getComputedStyle(e).whiteSpace) }; });
      t.check(`${w}px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: "more to earn N XP" ends in a no-break space between the number and its unit, and the XP pills do not wrap`, xp.left === true && xp.pills.every(x => x === 'nowrap'), JSON.stringify(xp));
      // The athlete card's picture is drawn whole, at its file's 2:1 shape (nothing cropped, so no head is cut), and the card does not run off the side.
      const crop = await p.evaluate(() => { const img = document.querySelector('.pf-pic img'), r = img.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), nat: img.naturalWidth && Math.round(img.naturalWidth / img.naturalHeight * 100) / 100, fit: getComputedStyle(img).objectFit }; });
      t.check(`${w}px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: the athlete card's picture is drawn whole at the file's 2:1 shape`, crop.nat === 2 && Math.abs(crop.w / crop.h - 2) < 0.02, JSON.stringify(crop));
      if (w === 320) {
        const nm = await p.evaluate(() => [...document.querySelectorAll('#trend-wrap .im-cmp .im-oh')].map(e => Math.round(e.getBoundingClientRect().width)));
        t.check(`320px ${fa ? 'Farsi' : 'English'}${dark ? ' dark' : ''}: each comparison's name row has the card's width`, nm.length === 3 && nm.every(x => x >= 200), JSON.stringify(nm));
      }
      if (fa) {
        const latin = await p.evaluate(() => [...document.querySelectorAll('#pf-wrap, #sb-wrap, #trend-wrap, #fw-title, #fw-wrap')].map(e => e.innerText).join(' ').replace(/Leg Press|Row|Push-Up|Load & Build/g, '').match(/[A-Za-z]{3,}/g));
        t.check(`${w}px Farsi${dark ? ' dark' : ''}: no English word left on the new parts (exercise and cycle names stay English)`, !latin, JSON.stringify(latin));
      }
      await p.screenshot({ path: path.join(shots, `results-${w}-${fa ? 'fa' : 'en'}-${dark ? 'dark' : 'light'}.png`), fullPage: true });
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log('screenshots: ' + shots);
  process.exit(t.report() ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
