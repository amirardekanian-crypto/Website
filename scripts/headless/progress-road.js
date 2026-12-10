// Progress's road after REDESIGN STAGE 4 (2026-12-08): the small map of stops over ONE card per stop (a sideways deck), Open unfolding the stop in place
// (what it builds on, its outcomes, what it trains, its weeks, Amir's note, why, the archive), the picture with its name and week bar, the goal card above.
// This file replaces the 2026-10-13 Centre Court road (cover + paper rows); the intent stays: the right stop is Now, every state reads right, Open is a button
// that says what it did, the archive and Why doors still open their pages, the past-the-end and the days-left cases still read, nothing runs off the screen.
// Serve the repo first (python -m http.server 18804 --bind 127.0.0.1, see lib.js), then: node scripts/headless/progress-road.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const calDay = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const active = p => p.evaluate(() => document.querySelector('.screen.active').id);
const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

// Five cycles, the current one at idx, ending `endsIn` days from today (negative: ended that many days ago), five weeks each. Cycle 2 has its tagline, two aims, two paragraphs
// and two outcomes; cycle 3 a teaser. Three exercises carry a reason (so Why your plan has its door), and the archive has two days.
function prog({ endsIn = 20, idx = 1, whys = 3, name, msg } = {}) {
  const P = H.fixture();
  P.currentCycleIndex = idx;
  P.cycles.push(
    { art: 'brakes', num: 4, name: 'Brake Check', weeks: 'Weeks 16–20', focuses: ['Land softly.'], tagline: 'Stop well', teaser: { subtitle: 'Control the stop.', paragraphs: ['Cycle 4 teaches you to stop.', 'Then you go again.'] } },
    { art: 'peak', num: 5, name: 'Peak Season', weeks: 'Weeks 21–25', tagline: 'Peak' });
  const c2 = P.cycles[1];
  c2.tagline = 'Earn the adaptation';
  c2.focuses = ['Progress the squat and hinge with real, trackable load.', 'Keep the knee quiet.'];
  c2.message = msg || { paragraphs: ['This is where the body starts genuinely changing.', 'Load goes up, the reps stay honest.'], outcomes: ['Measurable strength gains in the back squat', 'A hinge you trust'] };
  P.cycles[2].teaser = { subtitle: 'Strength becomes court speed.', paragraphs: ['Cycle 3 is where the weights get lighter and the movements get faster.', 'Expect it to feel quick.'] };
  P.cycles.forEach((c, i) => { c.startDate = calDay(endsIn - 34 + (i - idx) * 35); c.endDate = calDay(endsIn + (i - idx) * 35); });
  if (name) P.cycles[idx].name = name;
  const ex = P.workouts.days[0].blocks[1].exercises;
  const texts = ['Your squat is the base for every sprint start.', 'A strong hinge protects the back.', 'The press balances the day.'];
  [ex[1], ex[2], P.workouts.days[0].blocks[2].exercises[0]].slice(0, whys).forEach((e, k) => { if (e) e.why = { src: 'goal', text: texts[k] }; });
  if (whys === 0) ex.forEach(e => { delete e.why; });
  P.programHistory = [{ id: 'prog' + idx, label: 'Program ' + idx, subtitle: P.cycles[idx - 1] ? P.cycles[idx - 1].name : 'Foundation Forge', days: [
    { label: 'Day 1', focus: 'Acceleration & Squat Strength', exercises: [{ name: 'Back Squat', detail: '3×10' }, { name: 'Box Jump', detail: '3×4' }] },
    { label: 'Day 2', focus: 'Upper', exercises: [{ name: 'Incline Dumbbell Press', detail: '3×8' }] }] }];
  return P;
}
const roadOf = p => p.evaluate(() => [...document.querySelectorAll('#road-wrap .rd-card')].map(c => ({
  i: c.dataset.i, state: ['done', 'now', 'next', 'locked'].find(k => c.classList.contains('is-' + k)) || '-', name: c.querySelector('.rd-nm').textContent, chip: c.querySelector('.rd-chip').textContent.replace(/\s+/g, ' ').trim(),
  seg: c.querySelectorAll('.rd-seg i.on').length, foot: (c.querySelector('.rd-ft small') || {}).textContent, more: c.querySelector('.rd-more') ? c.querySelector('.rd-more').getAttribute('aria-expanded') : null, open: !c.querySelector('.rd-open').hidden })).map(o => o))
  .then(a => a);
function norm2(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
const toPlan = async p => { await p.evaluate(() => goTo('plan')); await H.until(p, () => document.querySelector('#screen-plan.active') && document.querySelector('#road-wrap .rd-card')); await H.settle(p); };

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. the screen: title, the map and the deck, one stop Now, nothing sideways ──
  {
    const P = prog();
    const { ctx, p } = await H.openProgram(browser, { prog: P, w: 390, h: 844 });
    await toPlan(p);
    const c = await p.evaluate(() => ({ title: (document.querySelector('#screen-plan .pg-title') || {}).textContent, stops: document.querySelectorAll('#road-wrap .rd-stop').length,
      cards: document.querySelectorAll('#road-wrap .rd-card').length, deck: !!document.getElementById('road-deck'), oldRows: document.querySelectorAll('.road-row, #cycle-card-wrap .cyc-card').length,
      habDoor: !!document.querySelector('#screen-plan [onclick*="habits"]') }));
    t.check('Progress: the title, five stops on the map, five cards in the deck, no old road rows or cover', c.title === 'Progress' && c.stops === 5 && c.cards === 5 && c.deck && c.oldRows === 0, JSON.stringify(c));
    t.check('Progress: the habits door is gone (Home\'s Your day opens Daily habits)', !c.habDoor, JSON.stringify(c.habDoor));
    const r = await roadOf(p);
    t.check('the road: Done, Now, Up next, Later, Later, each card reads its state', r.map(x => x.state).join() === 'done,now,next,locked,locked' && /^Done/.test(r[0].chip) && /^Now/.test(r[1].chip) && /^Up next/.test(r[2].chip) && /^Later/.test(r[3].chip), JSON.stringify(r.map(x => [x.state, x.chip])));
    t.check('the road: the Now card is Load & Build, its week bar fills to the week the foot names (Week N of 5), the finished stop fills all 5', r[1].name === 'Load & Build' && r[1].seg >= 1 && r[1].seg < 5 && r[1].foot === 'Week ' + r[1].seg + ' of 5' && r[0].seg === 5, JSON.stringify(r.map(x => [x.name, x.seg])));
    t.check('every stop starts folded (Open is the reader choice; the Now card is the one in view)', r.every(x => !x.open), JSON.stringify(r.map(x => x.open)));
    t.check('nothing runs off the side at 390', (await sideways(p)) <= 0, String(await sideways(p)));
    await p.screenshot({ path: path.join(shots, 'road-390.png') });
    t.check('no page errors (screen)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. Open and Close, the stop's contents ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), w: 390, h: 844 });
    await toPlan(p);
    const o = await p.evaluate(async () => {
      const c = document.querySelector('#road-wrap .rd-card.is-now'), b = c.querySelector('.rd-more');
      const read = () => ({ exp: b.getAttribute('aria-expanded'), hidden: c.querySelector('.rd-open').hidden, label: b.textContent.trim() });
      const a0 = read(); b.click(); const a1 = read(); b.click(); const a2 = read();   // toggleStop flips the fold at once
      return { a0, a1, a2 };
    });
    t.check('Open is a button that says what it did: Close when open, Open when folded, aria-expanded follows', o.a0.exp === 'false' && o.a0.label === 'Open' && o.a0.hidden && o.a1.exp === 'true' && o.a1.label === 'Close' && !o.a1.hidden && o.a2.exp === 'false' && o.a2.hidden, JSON.stringify(o));
    const k = await p.evaluate(() => { const c = document.querySelector('#road-wrap .rd-card.is-now'); c.querySelector('.rd-more').click(); const q = s => [...c.querySelectorAll(s)].map(e => norm2(e.textContent));
      function norm2(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
      return { built: norm2((c.querySelector('.rd-link-line') || {}).textContent), tiles: q('.rd-outs li').length, outs: q('.rd-outs li'), aims: q('.rd-chips li'), note: !!c.querySelector('[onclick*="openStopNote"]'), why: !!c.querySelector('.road-why, [onclick*="why"]'),
        share: !!c.querySelector('[onclick*="share"]'), fwOut: !c.querySelector('#fw-wrap') && !!document.querySelector('#screen-plan > #fw-wrap') }; });
    // Your weeks left the fold for the page itself (Amir, 2026-12-10: "Why is it gone?"): stage 4 had it here, hidden until Open.
    t.check('the open Now stop: what it is built on, one tile per outcome, its aims as chips, Amir\'s note; Your weeks is on the page, not in the fold', /Foundation Forge/.test(k.built) && k.tiles === 2 && k.aims.length === 2 && k.note && k.fwOut, JSON.stringify(k));
    t.check('outcomes are expectations, not verdicts: no tick Amir has not given', k.outs.every(s => /Not yet|Not judged yet/.test(s)), JSON.stringify(k.outs));
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now [onclick*="openStopNote"]').click());
    await H.until(p, () => { const s = document.querySelector('#hist-overlay .readiness-modal'); return s && s.innerText.length > 20; });
    const n = await p.evaluate(() => { const s = document.querySelector('#hist-overlay .readiness-modal'); return { open: !!s && s.innerText.length > 20, text: s ? norm3(s.innerText) : '' };
      function norm3(s) { return String(s || '').replace(/\s+/g, ' ').trim(); } });
    t.check('Amir\'s note opens as a sheet with his first paragraph', n.open && /genuinely changing/.test(n.text), JSON.stringify(n));
    t.check('no page errors (open)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. swiping to another stop: the next stop shows its teaser, the finished one its archive ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), w: 390, h: 844 });
    await toPlan(p);
    // roadJump glides the deck (smooth scroll); the map's ring follows the scroll, so wait for the ring, then open the card (toggleStop is immediate).
    const visit = async i => {
      await p.evaluate(i => document.querySelector(`#road-wrap .rd-stop[data-i="${i}"]`).click(), i);
      await H.until(p, i => { const v = document.querySelector('#road-wrap .rd-stop.is-view'); return v && v.dataset.i === String(i); }, 3000, i);
      return p.evaluate(i => { const c = document.querySelector(`#road-wrap .rd-card[data-i="${i}"]`), b = c.querySelector('.rd-more'); if (b.getAttribute('aria-expanded') !== 'true') b.click();
        return { view: document.querySelector('#road-wrap .rd-stop.is-view').dataset.i, text: String(c.querySelector('.rd-open').innerText).replace(/\s+/g, ' '), arch: !!c.querySelector('.road-arch') }; }, i);
    };
    const two = await visit(2), zero = await visit(0);
    const s = { two, arch: zero.arch, view0: zero.view };
    t.check('tapping a stop on the map brings its card into view and marks it', s.two.view === '2' && s.view0 === '0', JSON.stringify([s.two.view, s.view0]));
    t.check('the Up next stop shows its teaser', /Strength becomes court speed/.test(s.two.text) || /weights get lighter/.test(s.two.text), s.two.text.slice(0, 200));
    t.check('the finished stop has the Cycle archive door', s.arch);
    await p.evaluate(() => document.querySelector('#road-wrap .road-arch').click());
    await H.until(p, () => !document.querySelector('#screen-plan.active'), 3000);
    const a = await active(p);
    t.check('the archive door opens the archive page', /hist|archive|cycle/i.test(a), a);
    await ctx.close();
  }

  // ── 4. past the end date, and the days a stop has left ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog({ endsIn: -4 }), w: 390, h: 844 });
    await toPlan(p);
    const r = await roadOf(p);
    t.check('past its end date the stop still shows as a stop (no crash, one card per cycle)', r.length === 5 && !!r[1].name, JSON.stringify(r.map(x => [x.state, x.chip])));
    t.check('no page errors (past the end)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 5. Why your plan looks like this: the door is there with reasons, absent without ──
  for (const whys of [3, 0]) {
    const { ctx, p } = await H.openProgram(browser, { prog: prog({ whys }), w: 390, h: 844 });
    await toPlan(p);
    const w = await p.evaluate(() => !![...document.querySelectorAll('#screen-plan button, #screen-plan a')].find(b => /Why your plan/i.test(b.textContent)));
    t.check(`${whys} reasons: the Why your plan door is ${whys ? 'there' : 'absent'}`, w === !!whys, String(w));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
