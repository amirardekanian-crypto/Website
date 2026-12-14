// Cycle goals with evidence in Progress → Your plan (2026-12-14, docs/progress-goals-brief.md §4 and §6), on made-up data:
//   a. an old programme (no outcome_goals): the plain checklist, exactly as before;
//   b. week 1: a plan goal's weeks (this week distinguished), a two-lift goal's starting weights, a coach goal, a linked note;
//   c. a later week: one lift heavier, the other not comparable (higher effort): no claim for it; See sets; Amir's tick says Confirmed by Amir;
//      the note row opens the Coach note sheet over Your plan and closing it leaves Your plan where it was;
//   d. the notes reordered: the row still opens its own card; a tag two cards carry: no row;
//   e. Farsi: the same numbers and states, right to left, no sideways scroll; screenshots English and Farsi, 320 and 390 px, light and dark.
// Run: PLAYWRIGHT=... BASE=http://127.0.0.1:<port> node scripts/headless/cycle-goals.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const calDay = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); };

// The current cycle starts `startAgo` days ago and runs 35 days (5 weeks). Two plan days.
function prog({ startAgo = 10, goals = true, cards } = {}) {
  const P = H.fixture();
  const c = P.cycles[P.currentCycleIndex];
  c.startDate = calDay(-startAgo); c.endDate = calDay(-startAgo + 34);
  c.message = { paragraphs: ['Strength first, then speed.'], paragraphs_fa: ['اول قدرت، بعد سرعت.'],
    outcomes: ['Every plan day, every week', 'Add weight from week 2', 'A split squat Amir signs off', 'Ribs down on every plank', 'Sleep eight hours'],
    outcomes_fa: ['همه‌ی روزهای برنامه، هر هفته', 'از هفته‌ی ۲ وزنه رو ببر بالا', 'اسپلیت اسکوات با تأیید امیر', 'تو همه‌ی پلانک‌ها دنده‌ها پایین', 'هشت ساعت خواب'] };
  if (goals) c.message.outcome_goals = [
    { type: 'plan', key: 'plan-days', note: 'goal-rpe' },
    { type: 'lift', key: 'w2-lifts', exIds: ['barbell-back-squat', 'incline-dumbbell-press'], from: 2, base: 1 },
    { type: 'coach', key: 'bss-ok', exIds: ['dumbbell-bulgarian-split-squat'] }, null, null];
  P.notes.cards[0].tags = ['goal-rpe'];
  Object.assign(P.notes.cards[0], { title_fa: 'شدت ست رو چطور بسنجی', body_fa: '<p>بعد از هر ست به خودت یه عدد بده: چند تکرار دیگه می‌تونستی بزنی؟</p>' });   // a bilingual card, as /program-engage writes it
  if (cards) P.notes.cards = cards(P.notes.cards);
  return P;
}
const set = (w, n, r) => ({ w: String(w), n, r: String(r), d: true });
const row = (ago, day, log) => ({ completed_on: calDay(-ago), day, readiness: 4, log });
const sq = (...s) => ({ ex: 'Barbell Back Squat', exId: 'barbell-back-squat', reps: 6, sets: s });
const pr = (...s) => ({ ex: 'Incline Dumbbell Press', exId: 'incline-dumbbell-press', reps: 8, sets: s });
const bss = (...s) => ({ ex: 'Dumbbell Bulgarian Split Squat', exId: 'dumbbell-bulgarian-split-squat', reps: 8, sets: s });
// Started 10 days ago: week 1 both days, week 2 day 1 (twice). The squat 60 → 65 at the same reps and effort; the press 20 → 22.5 but at a higher effort.
const HIST_LATER = [
  row(10, '1', [sq(set(60, 6, 7)), bss(set(12, 8, 8))]), row(8, '2', [pr(set(20, 8, 8))]),
  row(3, '1', [sq(set(65, 6, 7)), bss(set(12, 8, 8))]), row(2, '1', [pr(set(22.5, 8, 9))])];   // day 1 twice in week 2: one plan day
const MOM = hit => ({ my: { athlete_id: H.ID, goal: null, notes: [] }, out: { cycles: [{ cycle_index: 1, hit, total: 5, judged: hit.filter(x => x !== null).length, reached: hit.filter(x => x === true).length }] } });

const open = (browser, o = {}) => H.openProgram(browser, Object.assign({ w: o.w || 390, h: o.h || 900, dark: !!o.dark, hist: o.hist || HIST_LATER,
  seed: { _momentscache: MOM(o.hit || [null, null, null, null, null]) }, prog: o.prog || prog(o) }, o.fa ? { init: "localStorage.setItem('aa_lang', 'fa');" } : {}));
const toPlan = async p => {
  await p.evaluate(() => { try { if (document.querySelector('.hl-moment')) closeMoment(); } catch (e) { /* none */ } goTo('plan'); pgView('plan'); scrollTo(0, 0); });
  await H.until(p, () => document.querySelector('#screen-plan.active') && document.getElementById('yp-now'));
  await H.settle(p);
};
// The cycle header above the goals (redesign stage 4): its own .yp-wk grid with the week line and the bar or week tiles, never the goals' segments.
const header = p => p.evaluate(() => {
  const w = document.querySelector('#yp-now > .yp-wk'), cs = w && getComputedStyle(w);
  const bar = w && w.querySelector('.yp-seg, .wk-tiles'), segs = w ? w.querySelectorAll('.yp-seg i, .wk-tiles > *').length : 0;
  return { grid: !!cs && cs.display === 'grid' && cs.paddingTop === '16px', week: !!(w && w.querySelector('.yp-wl')), bar: !!bar && bar.getBoundingClientRect().height > 0 && segs >= 5,
    goalsInside: !!(w && w.querySelector('.yp-gw')), segBg: (() => { const i = w && w.querySelector('.yp-seg i'); return i ? getComputedStyle(i).display : 'tiles'; })() };
});
const read = p => p.evaluate(() => {
  const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return [...document.querySelectorAll('#yp-now .yp-g')].map(li => ({
    rich: li.classList.contains('is-rich'), shown: !li.hidden, text: t(li.querySelector('.yp-gt')), side: t(li.querySelector('.yp-gside')),
    weeks: [...li.querySelectorAll('.yp-gw')].map(w => w.className.replace(/.*is-/, '')),
    lifts: [...li.querySelectorAll('.yp-lr')].map(r => [t(r.querySelector('.yp-lv')), t(r.querySelector('.yp-lg'))]),
    sets: !!li.querySelector('.yp-sets'), ok: !!li.querySelector('.yp-ok'), review: t(li.querySelector('.yp-gs')),
    note: t(li.querySelector('.yp-gnw b')), tick: !!li.querySelector('.yp-gi svg') }));
});

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  try {
    // a. an old programme
    { const { ctx, p } = await open(browser, { goals: false }); await toPlan(p);
      const g = await read(p);
      t.check('a. an old programme: five plain lines, three shown, no evidence', g.length === 5 && g.every(x => !x.rich) && g.filter(x => x.shown).length === 3, g);
      await ctx.close(); }

    // b. week 1
    { const { ctx, p } = await open(browser, { startAgo: 2, hist: [row(2, '1', [sq(set(60, 6, 7)), bss(set(12, 8, 8))])] }); await toPlan(p);
      const g = await read(p);
      t.check('b. plan goal, week 1: W1 is this week, the rest to come; "1 of 2 days this week"', g[0].rich && g[0].weeks.join() === 'now,future,future,future,future' && g[0].side === '1 of 2 days this week', g[0]);
      t.check('b. two lifts, week 1: "Starting weights", the squat 60 kg, the press not logged yet', g[1].side === 'Starting weights' && g[1].lifts[0][0] === '60 kg' && g[1].lifts[1][0] === 'Not logged yet' && !g[1].sets, g[1]);
      t.check('b. coach goal: "Amir will review this one", no tick', g[2].review === 'Amir will review this one' && !g[2].ok, g[2]);
      t.check('b. the plan goal carries its note (Understanding RPE); the others none', /effort|RPE/.test(g[0].note || '') && !g[1].note && !g[2].note, g.map(x => x.note));
      t.check('b. goals 4 and 5 stay behind "2 more goals", plain', !g[3].shown && !g[3].rich && !g[4].rich);
      await ctx.close(); }

    // c. later
    { const { ctx, p } = await open(browser, { hit: [null, null, true, null, null] }); await toPlan(p);
      const g = await read(p);
      t.check('c. plan goal, week 2: W1 done, W2 this week (day 1 twice is one day), "1 of 2 days this week"', g[0].weeks.join() === 'full,now,future,future,future' && g[0].side === '1 of 2 days this week', g[0]);
      const bars = await p.evaluate(() => [...document.querySelectorAll('#yp-now .yp-lr')].map(r => { const b = r.querySelector('.yp-lb'); return b ? [b.children.length, b.querySelector('i') ? Math.round(b.querySelector('i').getBoundingClientRect().width / b.getBoundingClientRect().width * 100) : 0] : null; }));
      t.check('c. a bar only where the lift went up fairly (squat: start 92% of the best, then the gain); none for the press', JSON.stringify(bars) === JSON.stringify([[2, 92], [0, 0]]), bars);
      t.check('c. the cycle header is intact: grid, week line, week bar', await (async () => { const h = await header(p); return h.grid && h.week && h.bar && !h.goalsInside; })());
      t.check('c. squat 60 → 65 kg +5 kg; press at a higher effort: its start only, no gain', JSON.stringify(g[1].lifts) === JSON.stringify([['60 → 65 kg', '+5 kg'], ['20 kg', '']]) && g[1].sets && !g[1].side, g[1]);
      t.check('c. no goal is green or ticked before Amir; the coach goal he ticked says Confirmed by Amir', !g[0].ok && !g[1].ok && g[2].ok && !g[2].review, g.map(x => x.ok));
      const y0 = await p.evaluate(() => { const b = document.querySelector('#yp-now .yp-gn'); b.scrollIntoView({ block: 'center' }); return scrollY; });
      await p.click('#yp-now .yp-gn'); await H.settle(p);
      const sheet = await p.evaluate(() => { const o = document.getElementById('hist-overlay'); return o && o.classList.contains('visible') && o.querySelector('.readiness-title').textContent.trim(); });
      t.check('c. the note row opens the Coach note sheet on its card', /effort|RPE/.test(sheet || ''), sheet);
      await p.evaluate(() => { const o = document.getElementById('hist-overlay'); const x = o.querySelector('.readiness-close, [aria-label="Close"], .modal-close'); if (x) x.click(); else o.classList.remove('visible'); });
      await H.settle(p);
      const back = await p.evaluate(() => ({ plan: !!document.querySelector('#screen-plan.active'), y: scrollY, open: document.getElementById('hist-overlay').classList.contains('visible') }));
      t.check('c. closing it leaves Your plan where it was', back.plan && !back.open && Math.abs(back.y - y0) < 4, { y0, back });
      await p.evaluate(() => document.querySelector('#yp-now .yp-sets').open = true);
      t.check('c. See sets lists each set with its week', await p.evaluate(() => /Week 2/.test(document.querySelector('#yp-now .yp-sets').textContent)));
      await ctx.close(); }

    // d. reordered notes; an ambiguous tag
    { const { ctx, p } = await open(browser, { cards: cs => [{ icon: '•', title: 'Another note', body: '<p>x</p>' }, ...cs] }); await toPlan(p);
      await p.click('#yp-now .yp-gn'); await H.settle(p);
      const sheet = await p.evaluate(() => document.querySelector('#hist-overlay .readiness-title').textContent.trim());
      t.check('d. notes reordered: the row still opens its own card', /effort|RPE/.test(sheet), sheet);
      await ctx.close(); }
    { const { ctx, p } = await open(browser, { cards: cs => [...cs, { icon: '•', title: 'Twin', body: '<p>x</p>', tags: ['goal-rpe'] }] }); await toPlan(p);
      t.check('d. a tag two cards carry: no note row, no blank', (await read(p))[0].note === null && (await p.$$('#yp-now .yp-gn')).length === 0);
      await ctx.close(); }

    // b2. a lift logged only under its name (no exercise id): Amir's review line, not "Not logged yet"
    { const { ctx, p } = await open(browser, { startAgo: 2, hist: [row(2, '1', [sq(set(60, 6, 7)), { ex: 'Incline Dumbbell Press', sets: [set(20, 8, 8)] }])] }); await toPlan(p);
      const g = await read(p);
      t.check('b2. a name-only entry: the press says "Amir will review this one"; the squat its start', g[1].lifts[1][0] === 'Amir will review this one' && g[1].lifts[0][0] === '60 kg', g[1]);
      await ctx.close(); }

    // f. the records release's log entries (exIdField(), records Phase 1A) are the goals' evidence as written: built by the app's own function, through histFromRows()
    { const { ctx, p } = await open(browser, { hist: [] }); await toPlan(p);
      const got = await p.evaluate(([d1, d2]) => {
        const e = (name, id, w) => ({ ex: name, ...exIdField(name, id), block: 'Primary', reps: 6, sets: [{ w: String(w), n: 6, r: '7', d: true }], note: '' });
        HIST = histFromRows([{ completed_on: d2, day: '1', log: [e('Barbell Back Squat', 'barbell-back-squat', 70), { ex: 'Barbell Back Squat', exId: 'barbell-back-squat', test: true, reps: null, sets: [{ w: '100', n: 1, r: '10', d: true }] }] },
                             { completed_on: d1, day: '1', log: [e('Barbell Back Squat', 'barbell-back-squat', 60)] }]);
        paintRoad();
        const r = document.querySelectorAll('#yp-now .yp-g')[1];
        return { id: exIdField('Barbell Back Squat', 'barbell-back-squat').exId, v: r && r.querySelector('.yp-lv') && r.querySelector('.yp-lv').textContent.trim() };
      }, [calDay(-10), calDay(-3)]);
      t.check('f. an entry logged with exIdField() (records) is matched by its exId; a test card is not evidence', got.id === 'barbell-back-squat' && got.v === '60 → 70 kg', got);
      await ctx.close(); }

    // e. Farsi and the screenshots
    const en = await (async () => { const { ctx, p } = await open(browser, {}); await toPlan(p); const g = await read(p); await ctx.close(); return g; })();
    const tag0 = (w, dark, fa) => `${fa ? 'fa' : 'en'}-${w}${dark ? '-dark' : ''}`;
    for (const [w, dark, fa] of [[390, false, false], [320, true, false], [320, false, true], [390, true, true]]) {
      const { ctx, p } = await open(browser, { w, dark, fa, h: 1700 }); await toPlan(p);   // tall, so the bottom bar sits below the whole card
      const g = await read(p), side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const hd = await header(p);
      t.check(`e. ${tag0(w, dark, fa)}: the cycle header keeps its grid, week line and week bar (no goal class on it)`, hd.grid && hd.week && hd.bar && !hd.goalsInside, hd);
      const tag = `${fa ? 'fa' : 'en'}-${w}${dark ? '-dark' : ''}`;
      t.check(`e. ${tag}: no sideways scroll`, side <= 0, side);
      const out = await p.evaluate(() => { const c = document.getElementById('yp-now').getBoundingClientRect(); return [...document.querySelectorAll('#yp-now .yp-g.is-rich *')]
        .filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()).filter(r => r.right > c.right - 15.5 || r.left < c.left + 15.5).length; });
      t.check(`e. ${tag}: nothing in the goals runs past the card's padding`, out === 0, out);
      if (fa) {
        t.check(`e. ${tag}: right to left, the same week states and the same lifts' presence`, await p.evaluate(() => document.documentElement.dir === 'rtl')
          && JSON.stringify(g.map(x => x.weeks)) === JSON.stringify(en.map(x => x.weeks)) && JSON.stringify(g.map(x => x.lifts.length)) === JSON.stringify(en.map(x => x.lifts.length)) && g[2].ok === en[2].ok);
        const left = await p.evaluate(() => [...document.querySelectorAll('#yp-now .yp-g.is-rich')].map(li => li.cloneNode(true)).map(li => { li.querySelectorAll('[translate="no"], .sr-only').forEach(e => e.remove()); return li.textContent; }).join(' ').match(/[A-Za-z]{3,}/g));
        t.check(`e. ${tag}: no English left in the goals (exercise names aside; the note title is the card's Farsi)`, !left, left);
      }
      await p.evaluate(() => { const o = document.querySelector('#yp-now .yp-sets'); if (o) o.open = false; });
      await p.locator('#yp-now').screenshot({ path: path.join(shots, `goals-${tag}.png`) });   // the whole cycle card: header, week bar, goals
      await ctx.close();
    }
  } finally { await browser.close(); }
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
