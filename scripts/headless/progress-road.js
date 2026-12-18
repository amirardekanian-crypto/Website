// Progress → Your plan, redrawn (Amir, 2026-12-11: "go live with these"): the current cycle's card (picture, chip, name, line, the week and the days left over the
// week bar, three outcomes as a checklist and the rest behind "N more goals", Builds), Amir's note card (two sentences, Read all of it), the Why row, then Your
// road: one line, solid to where the athlete is and dashed after it; a big picture card for a done cycle (weeks · sessions, biggest jump, N of M reached once all
// are judged, Amir's note, What you trained), a dark You are here bar, the next cycle's picture with its date and teaser line, later ones greyscale with a lock and
// their date, the finish line. It replaces stage 4's checks (the small map over a sideways deck, Open); the intents stay: the right cycle is Now, every state
// reads right (done, now, next, later, before the start, past the end, the days left), the archive, the Why page and the note sheet still open, nothing runs off
// the screen sideways, Farsi reads right to left, and dark mode draws every colour from the app's tokens.
// Run: node scripts/headless/check.js progress   (or this file alone with a server, see lib.js)   [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const calDay = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dm = iso => { const d = new Date(iso + 'T00:00:00'); return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; };
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

// Five cycles, the current one (Load & Build) at idx 1, ending `endsIn` days from today. Cycles 1 to 3 are dated (35 days each); cycle 4 has no dates and its
// `weeks` text says 5 weeks, cycle 5 none either and lengthWeeks 4 (which wins over its text's 5): their dates are chained from cycle 3's end. Cycle 1 has three
// outcomes (all judged: 2 reached) and its archive; the current one five outcomes (one ticked, one not reached), a three-sentence note; cycle 3 a teaser.
function prog({ endsIn = 20, idx = 1, whys = 2, msg, start } = {}) {
  const P = H.fixture();
  P.currentCycleIndex = idx;
  P.cycles.push(
    { art: 'brakes', num: 4, name: 'Brake Check', weeks: 'Weeks 16–20', focuses: ['Land softly.'], tagline: 'Stop well', teaser: { subtitle: 'Control the stop.', paragraphs: ['Cycle 4 teaches you to stop.'] } },
    { art: 'peak', num: 5, name: 'Peak Season', weeks: 'Weeks 21–25', lengthWeeks: 4, tagline: 'Peak' });
  P.cycles[0].message = { paragraphs: ['This phase is not the most exciting one. It is the most important one.'], outcomes: ['Train three days a week', 'A squat you trust', 'Baseline loads for cycle 2'] };
  const c2 = P.cycles[1];
  c2.tagline = 'Earn the adaptation';
  c2.focuses = ['Progress the squat and hinge with real, trackable load.', 'Keep the knee quiet.'];
  c2.message = msg === undefined ? { paragraphs: ['This is where the body starts genuinely changing. Load goes up, the reps stay honest. Every week asks a little more.', 'Second paragraph of the note.'],
    outcomes: ['Measurable strength gains in the back squat', 'A hinge you trust', 'Four sessions a week', 'Two reps from failure, comfortably', 'Cardio kept up'] } : msg;
  if (c2.message === null) delete c2.message;
  P.cycles[2].teaser = { subtitle: 'Strength becomes court speed.', paragraphs: ['Cycle 3 is where the weights get lighter and the movements get faster.'] };
  P.cycles.forEach((c, i) => {
    if (i > 2) { delete c.startDate; delete c.endDate; return; }
    c.startDate = calDay(endsIn - 34 + (i - idx) * 35); c.endDate = calDay(endsIn + (i - idx) * 35);
  });
  if (start != null) { c2.startDate = calDay(start); c2.endDate = calDay(start + 34); }
  const ex = P.workouts.days[0].blocks[1].exercises;
  ['Your squat is the base for every sprint start.', 'A strong hinge protects the back.', 'The press balances the day.'].forEach((t, k) => { if (k < whys && ex[k + 1]) ex[k + 1].why = { src: 'goal', text: t }; });
  if (whys === 0) P.workouts.days.forEach(d => (d.blocks || []).forEach(b => (b.exercises || []).forEach(e => { delete e.why; })));
  P.programHistory = [{ id: 'prog1', label: 'Program 1', subtitle: 'Foundation Forge', days: [
    { label: 'Day 1', focus: 'Acceleration & Squat Strength', exercises: [{ name: 'Back Squat', detail: '3×10' }, { name: 'Box Jump', detail: '3×4' }] },
    { label: 'Day 2', focus: 'Upper', exercises: [{ name: 'Incline Dumbbell Press', detail: '3×8' }] }] }];
  return P;
}
// Five sessions inside cycle 1 (the squat 60 → 80 kg at the same reps and effort) and one in the current cycle.
function hist(endsIn = 20) {
  const s1 = endsIn - 34 - 35;
  const sq = (d, w) => ({ completed_on: calDay(d), day: '1', readiness: 4, log: [{ ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: '', sets: [{ w: String(w), n: 6, r: '7', d: true }, { w: String(w), n: 6, r: '7', d: true }] }] });
  return [sq(-1, 82.5), sq(s1 + 30, 80), sq(s1 + 23, 75), sq(s1 + 16, 70), sq(s1 + 9, 65), sq(s1 + 2, 60)];
}
// Amir's ticks (get_my_outcomes), as the phone keeps them: cycle 1 all judged, the current one 2 of 5 judged.
const MOM = { my: { athlete_id: H.ID, goal: null, notes: [] }, out: { cycles: [{ cycle_index: 0, hit: [true, false, true], total: 3, judged: 3, reached: 2 }, { cycle_index: 1, hit: [true, false, null, null, null], total: 5, judged: 2, reached: 1 }] } };
const open = (browser, o = {}) => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: hist(o.endsIn), seed: { _momentscache: MOM } }, o.open || {}, { prog: o.prog || prog(o) }));
// Your plan, the cycle moment (a finished cycle's full screen) put away first.
const toPlan = async p => {
  await p.evaluate(() => { try { if (document.querySelector('.hl-moment')) closeMoment(); } catch (e) { /* none */ } goTo('plan'); pgView('plan'); scrollTo(0, 0); });
  await H.until(p, () => document.querySelector('#screen-plan.active') && !document.getElementById('pg-plan').hidden);
  await H.settle(p);
};
const card = p => p.evaluate(() => {
  const c = document.getElementById('yp-now'), q = s => c && c.querySelector(s), t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return c && { chip: t(q('.yp-nchip')), name: t(q('.yp-hn')), line: t(q('.yp-hl')), big: t(q('.yp-wl')), side: [...c.querySelectorAll('.yp-left span')].map(t), on: c.querySelectorAll('.yp-seg i.on').length,
    segs: c.querySelectorAll('.yp-seg i').length, goals: [...c.querySelectorAll('.yp-g')].map(li => ({ text: t(li.querySelector('.yp-gt')), shown: !li.hidden, hit: li.classList.contains('is-hit'), miss: li.classList.contains('is-miss') })),
    more: q('.yp-more') && { label: t(q('.yp-more')), exp: q('.yp-more').getAttribute('aria-expanded') }, builds: [...c.querySelectorAll('.yp-q')].map(t), img: (q('.yp-img') || {}).src, share: !!q('.sh-ic') };
});
const road = p => p.evaluate(() => [...document.querySelectorAll('#road-wrap .yp-road > li')].map(li => {
  const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null, k = ['done', 'now', 'next', 'locked', 'end'].find(x => li.classList.contains('is-' + x)) || '-';
  return { k, here: li.classList.contains('is-here'), top: li.classList.contains('top-on'), bot: li.classList.contains('bot-on'), chip: t(li.querySelector('.yp-chip')), name: t(li.querySelector('.yp-nm, .yp-hb bdi')),
    meta: t(li.querySelector('.yp-meta')), jump: t(li.querySelector('.yp-jump b')), reach: t(li.querySelector('.yp-reach')), sub: t(li.querySelector('.yp-sub')), here2: t(li.querySelector('.yp-hb')),
    btns: [...li.querySelectorAll('.yp-btn')].map(t), lock: !!li.querySelector('.yp-chip svg'), grey: (() => { const i = li.querySelector('.yp-img'); return i ? getComputedStyle(i).filter : ''; })(),
    mirror: !!li.querySelector('.yp-img.is-mirror, .yp-th.is-mirror'), fin: t(li.querySelector('.yp-fin')), node: !!li.querySelector('.yp-node svg') };
}));

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  try {
    // ── 1. the screen: Results first, Your plan holds the current cycle, the note, the Why row and the road; the right cycle is Now; nothing sideways ──
    {
      const P = prog(), cur = P.cycles[1];
      const { ctx, p } = await open(browser, { prog: P });
      await p.evaluate(() => goTo('plan')); await H.settle(p);
      const v = await p.evaluate(() => ({ seg: [...document.querySelectorAll('#pg-seg button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'),
        results: !document.getElementById('pg-results').hidden, plan: !document.getElementById('pg-plan').hidden }));
      t.check('Progress opens on Results: the switch reads Results | Your plan, Results chosen, Your plan behind it', v.seg === 'Results*|Your plan' && v.results && !v.plan, JSON.stringify(v));
      await toPlan(p);
      t.check('Your plan: the current cycle\'s card is on the page', await H.visible(p, '#yp-now'));
      const old = await p.evaluate(() => document.querySelectorAll('#road-wrap .rd-card, #road-wrap .rd-map, #road-deck, #road-wrap .rd-dots, #road-wrap .rd-more, #road-wrap .rd-link-line').length);
      t.check('the sideways deck, its dots, the small map, Open and the "Built on" line are gone', old === 0, String(old));
      const c = await card(p);
      t.check('the card: "Now · cycle 2 of 5", the cycle\'s name and its line on the picture', c.chip === 'Now · cycle 2 of 5' && c.name === cur.name && c.line === 'Earn the adaptation', JSON.stringify([c.chip, c.name, c.line]));
      t.check('the card: Week 3 of 5, 20 days left and its end date, the bar filled to week 3', c.big === 'Week 3of 5' && c.side.join('|') === '20 days left|ends ' + dm(cur.endDate) && c.on === 3 && c.segs === 5, JSON.stringify([c.big, c.side, c.on, c.segs]));
      t.check('By the end of this cycle: the first three outcomes show, the other two wait behind "2 more goals"', c.goals.length === 5 && c.goals.filter(g => g.shown).length === 3 && c.goals.slice(3).every(g => !g.shown)
        && c.more && c.more.label === '2 more goals' && c.more.exp === 'false', JSON.stringify([c.goals.map(g => g.shown), c.more]));
      t.check('only Amir\'s ticks: the first reached (ticked), the second not reached (muted), the rest an empty circle', c.goals[0].hit && !c.goals[0].miss && c.goals[1].miss && !c.goals[1].hit && c.goals.slice(2).every(g => !g.hit && !g.miss), JSON.stringify(c.goals));
      // what an athlete can read (a screen reader's words, .sr-only, say reached and not reached: those are left out here)
      const words = await p.evaluate(() => { const sr = [...document.querySelectorAll('#pg-plan .sr-only')]; sr.forEach(e => { e.style.display = 'none'; }); const w = document.getElementById('pg-plan').innerText; sr.forEach(e => { e.style.display = ''; }); return w; });
      t.check('no "Not yet", "Not judged yet" or "Not reached" words on the screen, and What it trains (the roadmap\'s aims) is gone', !/Not yet|Not judged|Not reached|What it trains|Keep the knee quiet|trackable load/.test(words), words.slice(0, 160));
      await p.click('#yp-now .yp-more'); await H.settle(p);
      const c2 = await card(p);
      t.check('"2 more goals" opens all five in place and says Show fewer', c2.goals.every(g => g.shown) && c2.more.label === 'Show fewer' && c2.more.exp === 'true', JSON.stringify(c2.more));
      await p.click('#yp-now .yp-more'); await H.settle(p);
      t.check('Show fewer folds them again', (await card(p)).goals.filter(g => g.shown).length === 3);
      t.check('the Builds row hides when the cycle\'s exercises are not tagged enough (no qualities on this phone)', c.builds.length === 0 && !(await H.visible(p, '#yp-builds .yp-q')), JSON.stringify(c.builds));
      const note = await p.evaluate(() => { const n = document.querySelector('#road-wrap .yp-note'); return n && { who: n.querySelector('.yp-nw').textContent.replace(/\s+/g, ' ').trim(), lead: n.querySelector('.yp-lead').textContent, read: n.querySelector('.yp-read').textContent.trim(), face: !!n.querySelector('.yp-av img') }; });
      t.check('Amir\'s note: his face, "Amir · Why this cycle", the first two sentences of his note, Read all of it', !!note && note.face && note.who === 'AmirWhy this cycle'
        && note.lead === 'This is where the body starts genuinely changing. Load goes up, the reps stay honest.' && note.read === 'Read all of it', JSON.stringify(note));
      const why = await p.evaluate(() => { const b = document.querySelector('#road-wrap .yp-why'); return b && b.textContent.replace(/\s+/g, ' ').trim(); });
      t.check('the Why row: "Why your plan looks like this · 2 reasons, one per exercise"', why === 'Why your plan looks like this2 reasons, one per exercise', String(why));
      const order = await p.evaluate(() => ['#yp-now', '#road-wrap .yp-note', '#road-wrap .yp-why', '#road-wrap .yp-rh', '#road-wrap .yp-road'].map(s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; }));
      t.check('top to bottom: the cycle card, Amir\'s note, the Why row, Your road', order.every((y, i) => y != null && (i === 0 || y > order[i - 1])), JSON.stringify(order));
      const r = await road(p);
      t.check('the road: one item per cycle and the finish line, done · now · next · later · later · end', r.map(x => x.k).join() === 'done,now,next,locked,locked,end', JSON.stringify(r.map(x => x.k)));
      t.check('the line: solid to the current node, dashed after it', r[0].bot && r[1].top && !r[1].bot && !r[2].top && !r[3].top && !r[5].top, JSON.stringify(r.map(x => [x.top, x.bot])));
      const rail = await p.evaluate(() => { const st = (li, pe) => getComputedStyle(document.querySelector(`#road-wrap .yp-road > li:nth-child(${li}) .yp-rail`), pe).borderLeftStyle; return [st(1, '::after'), st(2, '::before'), st(2, '::after'), st(3, '::before')]; });
      t.check('the line as drawn: solid into Now, dashed out of it', rail.join() === 'solid,solid,dashed,dashed', rail.join());
      t.check('the done cycle: its picture with "Done · cycle 1", its name, "5 weeks · 5 sessions", its biggest jump, "2 of 3 reached", Amir\'s note and What you trained',
        r[0].chip === 'Done · cycle 1' && r[0].name === 'Foundation Forge' && r[0].meta === '5 weeks · 5 sessions' && r[0].jump === 'Back Squat 60 → 80 kg' && r[0].reach === '2 of 3 reached'
        && r[0].btns.join('|') === 'Amir’s note|What you trained' && r[0].node, JSON.stringify(r[0]));
      t.check('now: the dark bar, You are here, "Load & Build · week 3 of 5", no big picture', r[1].here2 === 'You are here' + cur.name + ' · week 3 of 5' && !r[1].chip && !r[1].node, JSON.stringify(r[1]));
      t.check('next: its picture, "Next · from" its start date, its name and its teaser\'s line (no tagline under it)', r[2].chip === 'Next · from ' + dm(P.cycles[2].startDate) && r[2].name === 'Power Translation' && r[2].sub === 'Strength becomes court speed.'
        && !/Turn strength into speed/.test(words), JSON.stringify(r[2]));
      const d4 = addDays(P.cycles[2].endDate, 1), d5 = addDays(d4, 35), end5 = addDays(d5, 27);
      t.check('later: greyscale (not blurred), a lock and the date each starts, chained from the cycle before: its weeks text (5), then lengthWeeks (4) over the text', r[3].lock && r[4].lock && /grayscale/.test(r[3].grey) && !/blur/.test(r[3].grey)
        && r[3].chip === 'From ' + dm(d4) && r[4].chip === 'From ' + dm(d5) && r[3].name === 'Brake Check' && !/Control the stop/.test(words), JSON.stringify([r[3].chip, r[4].chip, r[3].grey, dm(d4), dm(d5)]));
      t.check('the finish line and the last cycle\'s end date', r[5].fin === 'Finish line' + dm(end5), JSON.stringify(r[5].fin));
      t.check('the weeks text is never shown ("Weeks 16–20")', !/Weeks \d/.test(words));
      t.check('nothing runs off the side at 390', (await sideways(p)) <= 0, String(await sideways(p)));
      await p.screenshot({ path: path.join(shots, 'your-plan-390.png'), fullPage: true });
      t.check('no page errors (screen)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }

    // ── 2. the doors: Read all of it and Amir's note open the note sheet, What you trained the archive, the Why row the Why page, a quality chip its page ──
    {
      const { ctx, p } = await open(browser);
      await toPlan(p);
      const sheet = async () => { await H.until(p, () => { const s = document.querySelector('#hist-overlay.visible .readiness-modal'); return s && s.innerText.length > 20; }, 3000);
        return p.evaluate(() => { const s = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), text: s ? s.innerText.replace(/\s+/g, ' ') : '' }; }); };
      await p.click('#road-wrap .yp-read');
      const n1 = await sheet();
      t.check('Read all of it opens his whole note in the sheet', n1.open && /genuinely changing/.test(n1.text) && /Second paragraph of the note/.test(n1.text), n1.text.slice(0, 160));
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
      await p.click('#road-wrap .yp-road > li.is-done .yp-btn:not(.yp-arch)');
      const n2 = await sheet();
      t.check('the done cycle\'s Amir\'s note opens that cycle\'s note', n2.open && /most important one/.test(n2.text), n2.text.slice(0, 160));
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
      await p.click('#road-wrap .yp-why');
      const w = await sheet();
      t.check('the Why row opens the Why page', w.open && /Why/.test(w.text) && /sprint start/.test(w.text), w.text.slice(0, 160));
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
      await p.evaluate(() => { document.querySelector('#road-wrap .yp-arch').scrollIntoView({ block: 'center' }); }); await H.settle(p, 200);
      const yRoad = await p.evaluate(() => scrollY);
      await p.click('#road-wrap .yp-arch');
      await H.until(p, () => document.querySelector('#screen-archive.active'), 3000);
      // Your plan, Bedrock (2026-12-14): Logged this cycle (the road's own sessions and jump) apart from Original plan, each day folding on its own.
      const ar = await p.evaluate(() => { const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null, secs = [...document.querySelectorAll('#archive-scroll .arc-sec')];
        return { heads: secs.map(x => t(x.querySelector('.arc-h'))), tiles: [...document.querySelectorAll('.arc-log .arc-st')].map(t), sub: t(document.querySelector('.arc-sub')),
          days: [...document.querySelectorAll('.arc-day')].map(d => ({ open: d.open, sum: t(d.querySelector('summary')), ex: [...d.querySelectorAll('.archive-ex')].map(x => t(x.querySelector('.archive-ex-name')) + '|' + t(x.querySelector('.archive-ex-detail'))) })),
          weeks: t(document.getElementById('archive-weeks')) }; });
      t.check('the archive: Logged this cycle, then Original plan', ar.heads.join('|') === 'Logged this cycle|Original plan', JSON.stringify(ar.heads));
      t.check('Logged: the sessions and the biggest jump the road counts, never the targets', ar.tiles.join('|') === '5Sessions logged|60 → 80 kgBiggest jump · Back Squat', JSON.stringify(ar.tiles));
      t.check('Original plan: the days a week and whose targets they were; the cover keeps the dates and weeks', ar.sub === '2 days a week · Targets set by Amir' && !/days a week/.test(ar.weeks), JSON.stringify([ar.sub, ar.weeks]));
      t.check('every day folded, named, with every line and its prescription', ar.days.length === 2 && ar.days.every(d => !d.open) && ar.days[0].sum === '1Day 1Acceleration & Squat Strength'
        && ar.days[0].ex.join() === 'Back Squat|3×10,Box Jump|3×4' && ar.days[1].ex.join() === 'Incline Dumbbell Press|3×8', JSON.stringify(ar.days));
      await p.click('.arc-day:nth-of-type(1) > summary'); await H.settle(p, 200);
      const op = await p.evaluate(() => [...document.querySelectorAll('.arc-day')].map(d => d.open));
      await p.click('.arc-day:nth-of-type(2) > summary'); await p.click('.arc-day:nth-of-type(1) > summary'); await H.settle(p, 200);
      const op2 = await p.evaluate(() => [...document.querySelectorAll('.arc-day')].map(d => d.open));
      t.check('each day opens and closes on its own', op.join() === 'true,false' && op2.join() === 'false,true', JSON.stringify([op, op2]));
      await p.evaluate(() => paintRoadQuiet()); await H.settle(p, 100);
      t.check('the history arriving again keeps the open day open', (await p.evaluate(() => [...document.querySelectorAll('.arc-day')].map(d => d.open))).join() === 'false,true');
      const a = await p.evaluate(() => ({ scr: document.querySelector('.screen.active').id, title: document.getElementById('archive-title').textContent, back: document.querySelector('#screen-archive .archive-back').getAttribute('aria-label') }));
      t.check('What you trained opens that cycle\'s archive, whose ← goes back to Progress', a.scr === 'screen-archive' && a.title === 'Foundation Forge' && a.back === 'Back to Progress', JSON.stringify(a));
      await p.click('#screen-archive .archive-back'); await H.settle(p);
      t.check('and back on Progress it is still Your plan', await p.evaluate(() => document.querySelector('.screen.active').id === 'screen-plan' && !document.getElementById('pg-plan').hidden));
      const yBack = await p.evaluate(() => scrollY);
      t.check('where it was on the road (Your plan, 2026-12-14)', yRoad > 100 && Math.abs(yBack - yRoad) <= 2, JSON.stringify([yRoad, yBack]));
      // Builds: the Quality Map's rule over the whole cycle, once the Spine's entries and the qualities are on the phone.
      const b = await p.evaluate(() => {
        setQualities([{ id: 'strength', name: 'Strength', line: 'Force.', sort: 1 }, { id: 'muscle', name: 'Muscle', line: 'Size.', sort: 2 }, { id: 'armour', name: 'Armour', line: 'Robust.', sort: 9 }]);
        const names = new Map(); DATA.workouts.days.forEach(d => (d.blocks || []).forEach(bl => (bl.exercises || []).forEach(ex => (ex.type === 'circuit' ? ex.items || [] : [ex]).forEach(it => names.set(it.name, it.exId || '')))));
        setSpine([...names].map(([nm, id], k) => ({ id: id || 'x' + k, name: nm, aliases: [], equipment: [], cues: { good: [], bad: [] }, qualities: k % 3 === 2 ? ['armour', 'strength'] : ['strength', 'muscle'] })));
        paintDayQualities();
        return [...document.querySelectorAll('#yp-now .yp-q')].map(x => x.textContent.trim());
      });
      t.check('Builds: the cycle\'s top qualities as chips (two or three), strength first', b.length >= 2 && b.length <= 3 && b[0] === 'Strength', JSON.stringify(b));
      const tall = await p.evaluate(() => Math.min(...[...document.querySelectorAll('#road-wrap button, #yp-now button')].filter(x => x.getClientRects().length).map(x => Math.round(x.getBoundingClientRect().height))));
      t.check('every button on Your plan is at least 44 px tall', tall >= 44, String(tall));
      await p.click('#yp-now .yp-q');
      const q = await sheet();
      t.check('a quality chip opens that quality\'s page', q.open && /Strength/.test(q.text), q.text.slice(0, 120));
      t.check('no page errors (doors)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }

    // ── 3. the states: past the end, before the start, the last days, no note, no cycles ──
    {
      const { ctx, p } = await open(browser, { endsIn: -4 });
      await toPlan(p);
      const c = await card(p), r = await road(p);
      t.check('past its end: "Done · cycle 2 of 5", Cycle complete, ended and its date, the bar full', c.chip === 'Done · cycle 2 of 5' && c.big === 'Cycle complete' && /^ended \d{1,2} \w{3}$/.test(c.side[0]) && c.on === 5, JSON.stringify([c.chip, c.big, c.side, c.on]));
      t.check('past its end: the road\'s current bar says complete, its node is ticked, the line into it solid and out of it dashed', r[1].here && r[1].here2 === 'You are hereLoad & Build · complete' && r[1].node && r[1].top && !r[1].bot, JSON.stringify(r[1]));
      t.check('past its end: the next cycle, whose start date has passed, waits for Amir', r[2].chip === 'Next · waiting for Amir', String(r[2].chip));
      t.check('past its end: the Share icon on the card when there is something to share', c.share === await p.evaluate(() => { try { return hlCycleSpecs().length > 0; } catch (e) { return false; } }), String(c.share));
      t.check('no page errors (past the end)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { start: 3 });
      await toPlan(p);
      const c = await card(p), r = await road(p);
      t.check('before its start: "Starts" and the day, its weeks and its end date, nothing filled', /^Starts \w{3} \d{1,2} \w{3}$/.test(c.big) && c.side[0] === '5 weeks' && /^ends /.test(c.side[1]) && c.on === 0, JSON.stringify([c.big, c.side, c.on]));
      t.check('before its start: the road\'s bar says when it starts', /^You are hereLoad & Build · starts \d{1,2} \w{3}$/.test(r[1].here2), String(r[1].here2));
      await ctx.close();
    }
    for (const [endsIn, want] of [[1, '1 day left'], [0, 'Last day']]) {
      const { ctx, p } = await open(browser, { endsIn });
      await toPlan(p);
      const c = await card(p);
      t.check(`the days left: ${endsIn} → "${want}"`, c.side[0] === want, JSON.stringify(c.side));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { msg: null });
      await toPlan(p);
      const v = await p.evaluate(() => ({ note: !!document.querySelector('#road-wrap .yp-note'), goals: !!document.querySelector('#yp-now .yp-gl') }));
      t.check('a cycle with no message: no note card and no goals list', !v.note && !v.goals, JSON.stringify(v));
      await ctx.close();
    }
    {
      const P = prog(); P.cycles = []; P.programHistory = [];
      const { ctx, p } = await open(browser, { prog: P });
      await p.evaluate(() => goTo('plan')); await H.settle(p);
      const v = await p.evaluate(() => ({ seg: !document.getElementById('pg-seg').hidden, road: document.getElementById('road-wrap').innerHTML.trim().length }));
      t.check('no cycles and no past cycle: no Your plan (the switch hides, Results is the page)', !v.seg && v.road === 0, JSON.stringify(v));
      t.check('no page errors (no cycles)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
    for (const whys of [2, 0]) {
      const { ctx, p } = await open(browser, { whys });
      await toPlan(p);
      const w = await p.evaluate(() => !!document.querySelector('#road-wrap .yp-why'));
      t.check(`${whys} reasons: the Why row is ${whys ? 'there' : 'absent'}`, w === !!whys, String(w));
      await ctx.close();
    }

    // ── 4. pictures: two of one family in a row, the second mirrored; a woman's version where one exists, on the card and the bar alike ──
    {
      const P = prog(); P.cycles[3].art = 'peak';
      const { ctx, p } = await open(browser, { prog: P });
      await toPlan(p);
      const r = await road(p);
      t.check('two later cycles of one picture family: the second is mirrored, the first is not', !r[3].mirror && r[4].mirror && !r[0].mirror && !r[2].mirror, JSON.stringify(r.map(x => x.mirror)));
      await ctx.close();
    }
    for (const sex of ['female', 'male', null]) {
      const P = prog();
      ['bedrock', 'iron', 'voltage'].forEach((a, i) => { P.cycles[i].art = a; });
      if (sex) P.athlete.sex = sex; else delete P.athlete.sex;
      const { ctx, p } = await open(browser, { prog: P });
      await toPlan(p);
      const got = await p.evaluate(() => { const file = s => (String(s || '').match(/cycles\/([\w-]+)\.webp/) || [])[1];
        return { card: file((document.querySelector('#yp-now .yp-img') || {}).src), bar: file((document.querySelector('#road-wrap .yp-th') || {}).getAttribute('style')),
          road: [...document.querySelectorAll('#road-wrap .yp-road .yp-img')].map(i => file(i.src)) }; });
      const want = sex === 'female' ? 'iron-v3' : 'iron-v2', next = sex === 'female' ? 'voltage-v3' : 'voltage-v2';
      t.check(`athlete.sex ${sex || 'not set'}: the card and the You are here bar show ${want}, the next card ${next}`, got.card === want && got.bar === want && got.road[1] === next && got.road[0] === 'bedrock-v3', JSON.stringify(got));
      await ctx.close();
    }

    // ── 5. past cycles: each finished cycle opens its own archive; one from an earlier roadmap keeps a row of its own under the road, and its sheet lists all ──
    {
      const pastProg = () => {
        const P = prog({ idx: 2 }), c = P.cycles, day = n => ({ label: 'Day ' + n, focus: 'Lower', exercises: [{ name: 'Back Squat', detail: '4×6' }] });
        P.programHistory = [
          { id: 'prog2', label: 'Program 02 · ' + c[1].name, subtitle: c[1].name + ' · Weeks 6–10 · 2026-10-17 → 2026-11-20', days: [day(1), day(2)] },
          { id: 'prog1', label: 'Program 1', subtitle: c[0].name, days: [day(1)] },
          { id: 'old3', label: 'Program 03 · Ground Work', subtitle: 'Weeks 11–15 · 3 days', days: [day(1), day(2), day(3)] }];
        return P;
      };
      const P = pastProg();
      const { ctx, p } = await open(browser, { prog: P });
      await toPlan(p);
      const r = await road(p);
      t.check('each finished cycle on the road has What you trained', r[0].btns.includes('What you trained') && r[1].btns.includes('What you trained'), JSON.stringify(r.slice(0, 2).map(x => x.btns)));
      const row = await p.evaluate(() => { const b = document.getElementById('cycles-row'), rw = document.getElementById('road-wrap');
        return b && { text: b.textContent.replace(/\s+/g, ' ').trim(), under: !!(rw.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
      t.check('the cycle from an earlier roadmap: an Earlier cycles row under the road, naming it', !!row && row.under && row.text === 'Earlier cycles1 cycle · Ground Work', JSON.stringify(row));
      t.check('the row is on the screen', await H.visible(p, '#cycles-row'));
      await p.click('#cycles-row'); await H.settle(p);
      const sh = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { open: ov.classList.contains('visible'), title: (ov.querySelector('.readiness-title') || {}).textContent,
        rows: [...ov.querySelectorAll('.pc-list .pg-row')].map(b => ({ n: b.querySelector('.pc-n').textContent.trim(), name: b.querySelector('b').textContent, line: b.querySelector('small').textContent.replace(/\s+/g, ' ').trim() })) }; });
      t.check('its sheet lists every past cycle, newest first, with its number and its dates or weeks', sh.open && sh.title === 'Past cycles' && sh.rows.map(x => x.name).join('|') === [P.cycles[1].name, P.cycles[0].name, 'Ground Work'].join('|')
        && sh.rows[0].n === '2' && sh.rows[0].line === '17 Oct – 20 Nov · 5 weeks' && sh.rows[2].n === '3' && sh.rows[2].line === '5 weeks', JSON.stringify(sh));
      await p.click('.pc-list .pg-row:nth-child(3)'); await H.settle(p);
      const arc = await p.evaluate(() => ({ scr: document.querySelector('.screen.active').id, label: document.getElementById('archive-label').textContent, title: document.getElementById('archive-title').textContent,
        weeks: document.getElementById('archive-weeks').textContent.replace(/\s+/g, ' ').trim(), img: !document.getElementById('archive-img').hidden, back: document.querySelector('#screen-archive .archive-back').getAttribute('aria-label'),
        logged: !!document.querySelector('.arc-log'), sub: (document.querySelector('.arc-sub') || {}).textContent }));
      t.check('its page keeps its own name, number and weeks, borrows no picture, counts no Logged part for a cycle the road cannot place, and its ← says Back to Past cycles', arc.scr === 'screen-archive' && arc.label === 'Completed · Cycle 3' && arc.title === 'Ground Work'
        && arc.weeks === '5 weeks' && !arc.logged && /^\d+ days? a week · Targets set by Amir$/.test(arc.sub) && !arc.img && arc.back === 'Back to Past cycles', JSON.stringify(arc));
      await p.click('#screen-archive .archive-back'); await H.settle(p);
      t.check('← goes back to Progress with the sheet open again', await p.evaluate(() => document.querySelector('.screen.active').id === 'screen-plan' && document.getElementById('hist-overlay').classList.contains('visible')));
      t.check('no page errors (past cycles)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
      const z = await open(browser);
      await toPlan(z.p);
      t.check('every past cycle on the road: no extra row', await z.p.evaluate(() => !document.getElementById('cycles-row')));
      await z.ctx.close();
    }

    // ── 6. Farsi: right to left (the line on the right), the words in Farsi, the names in English, Shamsi dates ──
    {
      const P = prog(); P.athlete.lang = 'fa';
      const { ctx, p } = await open(browser, { prog: P, open: { init: "localStorage.setItem('aa_lang', 'fa');" } });
      await toPlan(p);
      await H.until(p, () => /دورهٔ/.test((document.querySelector('#yp-now .yp-nchip') || {}).textContent || ''), 4000);
      const f = await p.evaluate(() => {
        const t = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
        const li = document.querySelector('#road-wrap .yp-road > li.is-done'), node = li.querySelector('.yp-node').getBoundingClientRect(), cardR = li.querySelector('.yp-card').getBoundingClientRect();
        return { dir: document.documentElement.dir, chip: t('#yp-now .yp-nchip'), name: t('#yp-now .yp-hn'), big: t('#yp-now .yp-wl'), side: t('#yp-now .yp-left'), gh: t('#yp-now .yp-gh'), more: t('#yp-now .yp-more'),
          read: t('#road-wrap .yp-read'), rh: t('#road-wrap .yp-rh'), done: t('#road-wrap li.is-done .yp-chip'), here: t('#road-wrap .yp-hb small'), next: t('#road-wrap li.is-next .yp-chip'),
          later: t('#road-wrap li.is-locked .yp-chip'), fin: t('#road-wrap .yp-fin'), doneName: t('#road-wrap li.is-done .yp-nm'), lineRight: node.left > cardR.right };
      });
      t.check('Farsi: the page is right to left and the road\'s line runs on the right', f.dir === 'rtl' && f.lineRight, JSON.stringify([f.dir, f.lineRight]));
      t.check('Farsi: the card\'s words are Farsi (now, the week, the days left, the outcomes\' title, more goals), the cycle\'s name stays English',
        /^الان/.test(f.chip) && /دورهٔ ۲ از ۵/.test(f.chip) && f.name === 'Load & Build' && /هفته/.test(f.big) && /روز مونده/.test(f.side) && /^تا /.test(f.side.split('مونده')[1].trim()) && f.gh === 'تا آخر این دوره' && /هدف دیگه/.test(f.more), JSON.stringify(f));
      t.check('Farsi: the note, the road\'s title and every chip are Farsi, the done cycle\'s name English',
        f.read === 'همه‌ش رو بخون' && f.rh === 'مسیرت' && /^تموم شد/.test(f.done) && f.here === 'الان اینجایی' && /^بعدی/.test(f.next) && /^از /.test(f.later) && /^خط پایان/.test(f.fin) && f.doneName === 'Foundation Forge', JSON.stringify(f));
      t.check('Farsi: no English month or Latin digit in the dates', ![f.side, f.next, f.later, f.fin].some(s => /Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d/.test(s)), JSON.stringify([f.side, f.next, f.later, f.fin]));
      t.check('Farsi: nothing runs off the side', (await sideways(p)) <= 0, String(await sideways(p)));
      await p.screenshot({ path: path.join(shots, 'your-plan-fa-390.png'), fullPage: true });
      t.check('no page errors (Farsi)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }

    // ── 7. dark mode and 320 px: every colour on Your plan is one of the app's tokens, and nothing runs off the side ──
    {
      const { ctx, p } = await open(browser, { open: { dark: true, w: 320 } });
      await toPlan(p);
      const d = await p.evaluate(() => {
        const names = new Set();
        for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; }
          for (const r of rules) if (r.style && /^body(\[data-dark\])?$/.test(r.selectorText || '')) for (let i = 0; i < r.style.length; i++) if (r.style[i].startsWith('--')) names.add(r.style[i]); }
        const probe = document.createElement('i'); document.getElementById('pg-plan').appendChild(probe);
        const ok = new Set(['rgba(0, 0, 0, 0)']);
        names.forEach(n => { probe.style.color = 'var(' + n + ')'; ok.add(getComputedStyle(probe).color); probe.style.backgroundColor = 'var(' + n + ')'; ok.add(getComputedStyle(probe).backgroundColor); });
        probe.remove();
        const bad = [];
        document.querySelectorAll('#pg-plan *').forEach(el => {
          if (!el.getClientRects().length || el.closest('svg')) return;
          const cs = getComputedStyle(el);
          [['color', cs.color], ['background', cs.backgroundColor]].forEach(([k, v]) => { if (!ok.has(v)) bad.push(el.className + ' ' + k + ' ' + v); });
        });
        return { bad: bad.slice(0, 8), n: bad.length, card: getComputedStyle(document.getElementById('yp-now')).backgroundColor, note: getComputedStyle(document.querySelector('#road-wrap .yp-note')).backgroundColor, dark: document.body.hasAttribute('data-dark') };
      });
      t.check('dark mode: the card is the dark card colour and the note card Amir\'s dark voice', d.dark && d.card === 'rgb(26, 27, 34)' && d.note === 'rgb(42, 44, 53)', JSON.stringify([d.card, d.note]));
      t.check('dark mode: no raw colour on Your plan (every text and fill is a token)', d.n === 0, JSON.stringify(d.bad));
      t.check('320 px dark: nothing runs off the side', (await sideways(p)) <= 0, String(await sideways(p)));
      await p.screenshot({ path: path.join(shots, 'your-plan-dark-320.png'), fullPage: true });
      t.check('no page errors (dark)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }

    // ── Results: no month's goal, no "Aim:" line (2026-12-11: the roadmap's focuses are coach-facing; the fallback showed them) ──
    {
      const P = prog(), aim = (P.cycles[P.currentCycleIndex].focuses || [])[0] || '';
      const { ctx, p } = await open(browser, { prog: P });
      await p.evaluate(() => goTo('plan')); await H.settle(p);
      const r = await p.evaluate(() => { const g = document.getElementById('goal-wrap'); return { card: !!g.querySelector('.gl-card'), aimEl: !!g.querySelector('.gl-aim'), txt: g.innerText.trim() }; });
      // (2026-12-14, Results redesigned) with no month's goal the goal card is gone altogether: nothing in #goal-wrap, so no "Aim:" line and no focus
      t.check('Results with no month\'s goal: nothing is drawn in Your goal, with no "Aim:" line and no roadmap focus',
        !r.card && !r.aimEl && !r.txt && !/\bAim:/.test(r.txt) && (!aim || r.txt.indexOf(aim) < 0), JSON.stringify(r).slice(0, 300));
      await ctx.close();
    }

    // ── Results as a scoreboard (Amir, 2026-12-11: "i like your proposal start building", the board "Results: scoreboard and tools mockup") ──
    // Since day one (here with no career: the phone's three numbers, the last across the row), This cycle with no cycle name or week, the three lifts
    // that moved most with from → to and their History, the tools as windows, last cycle's line in a new cycle's first days, and all of it in Farsi.
    {
      const endsIn = 10, cyc0 = endsIn - 34;   // the current cycle began cyc0 days ago (negative)
      const S = (d, lifts) => ({ completed_on: calDay(d), day: '1', readiness: 4, log: lifts.map(([ex, w, n]) => ({ ex, block: 'Strength', reps: n, note: '', sets: [{ w: String(w), n, r: '7', d: true }, { w: String(w), n, r: '7', d: true }] })) });
      const three = [S(cyc0 + 1, [['Barbell Back Squat', 60, 6], ['Romanian Deadlift', 50, 8], ['Dumbbell Bench Press', 20, 8]]),
        S(cyc0 + 8, [['Barbell Back Squat', 65, 6], ['Romanian Deadlift', 55, 8], ['Dumbbell Bench Press', 22, 8]]),
        S(cyc0 + 15, [['Barbell Back Squat', 72.5, 6], ['Romanian Deadlift', 65, 8], ['Dumbbell Bench Press', 25, 8]])];   // one a week: three sessions of the plan
      const WT = { [calDay(-30)]: { kg: 81.4, t: 1 }, [calDay(-20)]: { kg: 80.9, t: 2 }, [calDay(-9)]: { kg: 80.2, t: 3 }, [calDay(-1)]: { kg: 79.8, t: 4 } };
      const LIFTS = [{ lift: 'Barbell Back Squat', kg: 84, w: '72.5', r: '6', rpe: 7, d: calDay(cyc0 + 15), t: Date.now(), auto: true }];
      const read = () => {
        const t = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
        const vis = s => { const e = document.querySelector(s); return !!e && !!e.getClientRects().length && !e.closest('[hidden]'); };
        // (2026-12-14, Results redesigned) Milestones: .sb-l is the name, .sb-n the number, .sb-of "of 25"; Training improvements: h2.im-t + small.im-c, rows with mini bars
        return { sbTitle: vis('#sb-wrap .sb-t') ? t('#sb-wrap .sb-t') : '', cells: [...document.querySelectorAll('#sb-wrap .sb-c')].map(c => ({ n: t2(c, '.sb-n'), l: t2(c, '.sb-l'), of: t2(c, '.sb-of'), x: t2(c, '.sb-x'), span: getComputedStyle(c).gridColumnStart })),
          cyTitle: vis('#cy-title') ? t('#cy-title') : '', goal: { all: t('#goal-wrap'), sn: !!document.querySelector('#goal-wrap .cy-s') }, last: { b: t('#cylast-wrap .cy-lt b'), s: t('#cylast-wrap .cy-lt small'), on: !!document.querySelector('#cylast-wrap .cy-last') },
          trTitle: vis('#trend-wrap .im-t') ? t('#trend-wrap .im-t') : '', trCap: t('#trend-wrap .im-c'), one: !!document.querySelector('#trend-wrap .im-cmp.is-one'), oneName: t('#trend-wrap .im-on'),
          lifts: [...document.querySelectorAll('#trend-wrap .im-cmp')].map(r => ({ n: t2(r, '.im-on'), f: [...r.querySelectorAll('.im-cr .im-cv b')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), meta: [...r.querySelectorAll('.im-cr .im-cv small')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), p: t2(r, '.lm-p'), stair: r.querySelectorAll('.im-cr .im-tr i').length === 2 })),
          toolsTitle: t('#tools-title'), tools: [...document.querySelectorAll('#body-card .tw')].map(b => ({ tag: b.tagName, name: t2(b, '.tw-n'), s: t2(b, '.tw-s'), w: t2(b, 'small.tw-w'), num: t2(b, '.tw-num'), avg: t2(b, '.wt-ta') })),
          chart: document.querySelectorAll('#weight-row-wrap .wt-ch.is-small .wt-pt').length === 4 && !document.querySelector('#weight-row-wrap .tw-ch, #weight-row-wrap polyline, #weight-row-wrap circle'), medals: document.querySelectorAll('#ceiling-row-wrap .tw-sh').length };
        function t2(el, s) { const e = el.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
      };
      const { ctx, p } = await open(browser, { prog: prog({ endsIn }), open: { hist: three, seed: { _momentscache: MOM, _hab_wt: WT, _1rm: LIFTS } } });
      await p.evaluate(() => { goTo('plan'); pgView('results'); }); await H.until(p, () => document.querySelectorAll('#trend-wrap .im-cmp').length === 3, 5000); await H.settle(p);
      const r = await p.evaluate(read);
      t.check('Results: Milestones leads (2026-12-14), with no career the phone\'s numbers (weeks in a row, sessions with Amir, records), each named, with its number and "of" its next mark',
        r.sbTitle === 'Next badges' && r.cells.length >= 3 && r.cells[0].l === 'Consecutive completed weeks'   /* 2026-12-18 (Amir): Milestones is Next badges */ && r.cells[1].l === 'Sessions with Amir' && r.cells[1].n === '3' && r.cells[1].of === 'of 25'
        && r.cells[2].l === 'Personal records' && /^of \d+$/.test(r.cells[2].of), JSON.stringify(r.cells));
      t.check('Results: Your goal is empty with no month\'s goal, and the sessions done of planned are no longer there (moved to Your weeks)',
        r.cyTitle === '' && !r.goal.sn && !r.goal.all, JSON.stringify([r.cyTitle, r.goal]));
      t.check('Results: Top improvements (This cycle) lists the three lifts that moved most, biggest first, each as two comparison bars (earlier set, improved set) with its gain',
        r.trTitle === 'Top improvements' && r.trCap === 'This cycle' && r.lifts.length === 3 && r.lifts[0].n === 'Romanian Deadlift' && /^50 kg/.test(r.lifts[0].f[0]) && /^65 kg/.test(r.lifts[0].f[1]) && r.lifts[0].p === '+15 kg' && r.lifts[1].n === 'Bench Press' && /^20 kg/.test(r.lifts[1].f[0]) && /^25 kg/.test(r.lifts[1].f[1]) && r.lifts[1].p === '+5 kg'
        && r.lifts.some(x => x.n === 'Back Squat' && /^60 kg/.test(x.f[0]) && /^72\.5 kg/.test(x.f[1]) && x.p === '+12.5 kg') && r.lifts.every(x => x.stair), JSON.stringify(r.lifts));
      t.check('Results: Your tools are buttons with a window each: Body weight (79.8 kg, when it was weighed, no trend sentence, the small chart of readings), then Personal records (a medal), in that order',
        r.toolsTitle === 'Your tools' && r.tools.length >= 2 && r.tools.every(x => x.tag === 'BUTTON') && r.tools[0].name === 'Body weight' && r.tools[0].num === '79.8kg' && /^\d+ [A-Z][a-z]{2}$/.test(r.tools[0].w) && r.tools[0].avg === '' && !/Average (down|up)/.test(r.tools[0].w)
        && r.tools[0].s === '4 readings' && r.chart && r.tools[1].name === 'Personal records' && /^\d+ lifts? tracked$/.test(r.tools[1].s)   /* records Phase 0 (2026-12-13): lifts tracked */ && r.medals >= 1 && r.medals <= 3, JSON.stringify(r.tools));
      t.check('Results: no last cycle\'s line once the new cycle has a session', !r.last.b, JSON.stringify(r.last));
      await p.evaluate(() => document.querySelectorAll('#trend-wrap .im-cmp')[0].click());
      t.check('Results: a lift opens its History', !!(await H.until(p, () => { const o = document.getElementById('hist-overlay'); return o && o.classList.contains('visible') && /Romanian Deadlift/.test(o.textContent); }, 4000)));
      await p.evaluate(() => { try { closeHistorySheet(); } catch (e) {} document.querySelector('#weight-row-wrap .tw').click(); });
      t.check('Results: the Body weight window opens its page', !!(await H.until(p, () => !!document.querySelector('#screen-weight.active'), 4000)));
      t.check('no page errors (Results)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
      // Farsi: the same page, every new line written in Farsi, the lift names English, the from → to written whole (no arrow reading backwards)
      const fa = await open(browser, { prog: Object.assign(prog({ endsIn }), {}), open: { hist: three, seed: { _momentscache: MOM, _hab_wt: WT, _1rm: LIFTS } } });
      await fa.p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); }); await fa.p.reload(); await H.until(fa.p, () => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), 15000);
      await fa.p.evaluate(() => { goTo('plan'); pgView('results'); }); await H.until(fa.p, () => document.querySelectorAll('#trend-wrap .im-cmp').length === 3 && document.documentElement.dir === 'rtl', 6000); await H.settle(fa.p);
      const f = await fa.p.evaluate(read);
      t.check('Farsi Results: the titles, the next-mark lines, the sessions, the lifts\' from → to and gains, and the tools\' counts are Farsi; lift names stay English',
        f.sbTitle === 'نشان‌های بعدی' &&   /* 2026-12-18 (Amir) */ f.toolsTitle === 'ابزارهای تو' && f.cells.every(c => !/[A-Za-z]/.test(c.l + c.of)) && f.lifts[0].n === 'Romanian Deadlift'
        && f.lifts[0].f.every(x => !/[A-Za-z]/.test(x.replace(/×/g, ''))) && /کیلو بیشتر$/.test(f.lifts[0].p) && f.tools.every(x => !/[A-Za-z]/.test(x.s)) && !/[A-Za-z]/.test(f.tools[0].w), JSON.stringify([f.cells, f.lifts, f.tools]).slice(0, 600));
      t.check('Farsi Results: no Latin digit in the new lines', ![...f.cells.map(c => c.of + c.n), ...f.lifts.map(x => x.f.join(' ') + x.meta.join(' ') + x.p), ...f.tools.map(x => x.s)].some(s => /\d/.test(s)), JSON.stringify([f.cells, f.lifts]).slice(0, 400));
      await fa.p.screenshot({ path: path.join(shots, 'results-fa-390.png'), fullPage: true });
      t.check('no page errors (Results, Farsi)', fa.p.errs.length === 0, fa.p.errs.join(' | '));
      await fa.ctx.close();
      // A new cycle's first days: no session yet in it, so Results says how the last one went, and a tap opens Your plan
      const w1 = await open(browser, { prog: prog({ endsIn: 33 }), open: { hist: hist(33).filter(h => h.completed_on < calDay(-1)), seed: { _momentscache: MOM } } });
      await w1.p.evaluate(() => { goTo('plan'); pgView('results'); }); await H.until(w1.p, () => !!document.querySelector('#trend-wrap .im-card'), 4000); await H.settle(w1.p);
      const w = await w1.p.evaluate(read);
      // (2026-12-14, Results redesigned) last cycle's squat win is now Training improvements, labelled "Last cycle"; the Last cycle line hides then
      t.check('Week one: Training improvements shows last cycle\'s one lift (Biggest improvement, "Last cycle", Back Squat) and the Last cycle line is hidden',
        w.trTitle === 'Biggest improvement' && w.trCap === 'Last cycle' && w.one && /Back Squat/.test(w.oneName) && !w.last.on && w.cyTitle === '', JSON.stringify([w.trTitle, w.trCap, w.oneName, w.last, w.cyTitle]));
      await w1.p.evaluate(() => document.querySelector('#trend-wrap .im-cmp').click());
      t.check('Week one: a tap on the improvement opens its History', !!(await H.until(w1.p, () => { const o = document.getElementById('hist-overlay'); return o && o.classList.contains('visible') && /Back Squat/.test(o.textContent); }, 4000)));
      t.check('no page errors (week one)', w1.p.errs.length === 0, w1.p.errs.join(' | '));
      await w1.ctx.close();
    }

    // ── Every cycle picture's face box is the one recorded for THAT file (2026-12-11: build-v3 shipped with build-v2's box, so the road's circle showed a black wall) ──
    {
      const fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..');
      const log = fs.readFileSync(path.join(ROOT, 'Content', 'redesign', 'pictures', 'LOG.md'), 'utf8'), want = {};
      log.split(/\r?\n/).forEach(l => { const m = /^\|[^|]*\|\s*`cycles\/([a-z]+-v\d+)\.webp`\s*\|[^|]*\|\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)\s*\|/.exec(l); if (m) want[m[1]] = [+m[2], +m[3], +m[4]]; });
      const { ctx, p } = await open(browser, { prog: prog() });
      const art = await p.evaluate(() => ({ cycles: APP_ART.cycles, face: APP_ART.face, cyclesF: APP_ART.cyclesF || {}, faceF: APP_ART.faceF || {} }));
      const bad = [];
      const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === 3 && a.every((v, k) => Math.abs(v - b[k]) < 0.0015);
      const look = (file, box, who) => {
        if (!fs.existsSync(path.join(ROOT, 'assets', 'art', 'cycles', file + '.webp'))) bad.push(who + ': ' + file + '.webp is missing');
        else if (!want[file]) bad.push(who + ': ' + file + ' has no face row in pictures/LOG.md');
        else if (!same(box, want[file])) bad.push(who + ': ' + file + ' box ' + JSON.stringify(box) + ', LOG.md says ' + JSON.stringify(want[file]));
      };
      Object.keys(art.cycles).forEach(f => look(art.cycles[f], art.face[f], f));
      Object.keys(art.cyclesF).forEach(f => look(art.cyclesF[f], art.faceF[f], f + ' (woman\'s)'));
      t.check('every cycle picture the app shows has the face box pictures/LOG.md records for that exact file (no black circle on the road)', bad.length === 0, bad.join(' | '));
      await ctx.close();
    }
    // ── Logged this cycle only for a cycle the archive names itself, that one cycle carries, and that the road hands to it (Codex, 2026-12-15) ──
    {
      const days = [{ label: 'Day 1', focus: 'Legs', exercises: [{ name: 'Back Squat', detail: '×2 Rounds · 3 × 12/side · RPE 7 · Glute Bridge, Dead Bug' }] }];
      const arcOf = async (P, id) => {
        const { ctx, p } = await open(browser, { prog: P });
        await toPlan(p);
        await p.evaluate(id => goTo('archive', id), id); await H.settle(p, 200);
        const r = await p.evaluate(() => ({ logged: !!document.querySelector('.arc-log'), plan: !!document.querySelector('.arc-day'),
          detail: [...document.querySelectorAll('.archive-ex-detail > *')].map(x => x.textContent) }));
        await ctx.close();
        return r;
      };
      const P1 = prog(); P1.programHistory = [{ id: 'prog1', label: 'Program 1', days }];   // names no cycle: archiveCycleOf()'s guess finds cycle 1
      const a = await arcOf(P1, 'prog1');
      t.check('an archive that names no cycle (only the guess places it): no Logged part, the plan still shown', !a.logged && a.plan, JSON.stringify(a));
      t.check('its prescription in pieces: rounds and each side as words, the numbers and the movement names kept', a.detail.join('|') === '2 rounds|3 × 12|each side|RPE 7|Glute Bridge, Dead Bug', JSON.stringify(a.detail));
      const P2 = prog(); P2.cycles[2].name = P2.cycles[0].name;   // two cycles of one name
      P2.programHistory = [{ id: 'prog1', label: 'Program 01 · ' + P2.cycles[0].name, subtitle: P2.cycles[0].name, days }];
      const b = await arcOf(P2, 'prog1');
      t.check('an archive whose name two cycles carry: no Logged part', !b.logged && b.plan, JSON.stringify(b));
      const P3 = prog(), nm = P3.cycles[0].name;
      P3.programHistory = [{ id: 'prog1b', label: 'Program 01 · ' + nm, subtitle: nm, days }, { id: 'prog1', label: 'Program 01 · ' + nm, subtitle: nm, days }];
      const c1 = await arcOf(P3, 'prog1b'), c2 = await arcOf(P3, 'prog1');
      t.check('two archives naming one cycle: only the one the road opens counts its sessions', c1.logged && !c2.logged, JSON.stringify([c1, c2]));
      const P4 = prog(); P4.programHistory[0].subtitle = 'Ground Work';   // a cycle of no roadmap of this athlete
      const d = await arcOf(P4, 'prog1');
      t.check('an archive matching no cycle: no Logged part', !d.logged && d.plan, JSON.stringify(d));
    }
  } finally { await browser.close(); }
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
