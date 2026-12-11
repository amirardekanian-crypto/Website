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
// The road lives in Progress's Your plan (SYS-4, 2026-12-10): Results opens first, so the road's checks switch to Your plan.
const toPlan = async p => { await p.evaluate(() => { goTo('plan'); pgView('plan'); }); await H.until(p, () => document.querySelector('#screen-plan.active') && document.querySelector('#road-wrap .rd-card')); await H.settle(p); };

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. the screen: title, the map and the deck, one stop Now, nothing sideways ──
  {
    const P = prog();
    const { ctx, p } = await H.openProgram(browser, { prog: P, w: 390, h: 844 });
    await p.evaluate(() => goTo('plan')); await H.settle(p);
    const v = await p.evaluate(() => ({ seg: [...document.querySelectorAll('#pg-seg button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'),
      segOn: !document.getElementById('pg-seg').hidden, results: !document.getElementById('pg-results').hidden, plan: !document.getElementById('pg-plan').hidden,
      goal: !!document.querySelector('#pg-results #goal-wrap .gl-card'), weeks: !!document.querySelector('#pg-results > #fw-wrap') }));   // its card draws with its server answer, which this fixture has not
    t.check('Progress opens on Results: the switch reads Results | Your plan, Results chosen, the road behind Your plan, the This cycle card and Your weeks on the page',
      v.seg === 'Results*|Your plan' && v.segOn && v.results && !v.plan && v.goal && v.weeks, JSON.stringify(v));
    await toPlan(p);
    const sw = await p.evaluate(() => ({ results: !document.getElementById('pg-results').hidden, plan: !document.getElementById('pg-plan').hidden, pressed: document.getElementById('pg-seg-plan').getAttribute('aria-pressed') }));
    t.check('Your plan: the road shows, Results hides, the switch says so', !sw.results && sw.plan && sw.pressed === 'true', JSON.stringify(sw));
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
        share: !!c.querySelector('[onclick*="share"]'), fwOut: !c.querySelector('#fw-wrap') && !!document.querySelector('#pg-results > #fw-wrap') }; });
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

  // ── 6. Past cycles (IA-P1-1, 2026-12-10): every past cycle has a door under More, a sheet newest first, each opening its page with its own name,
  // and ← back to the sheet. Three entries in the shapes the server holds: a full subtitle with dates, a bare name, and one from an earlier roadmap
  // ("Ground Work") that matches no cycle of this one and so keeps its own name, number and weeks, and borrows no picture. ──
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
    const { ctx, p } = await H.openProgram(browser, { prog: P, w: 390, h: 844 });
    await toPlan(p);
    const row = await p.evaluate(() => { const r = document.getElementById('cycles-row'), rw = document.getElementById('road-wrap');
      return r && { text: r.textContent.replace(/\s+/g, ' ').trim(), afterWeight: !!r.closest('#pg-plan') && !!(r.compareDocumentPosition(rw) & Node.DOCUMENT_POSITION_FOLLOWING), label: r.getAttribute('aria-label') }; });
    t.check('Past cycles: the row in Your plan, above the road, says how many and the newest names', !!row && row.afterWeight && row.text === `Past cycles3 cycles · ${P.cycles[1].name}, ${P.cycles[0].name}…`, JSON.stringify(row));
    t.check('Past cycles: the row is visible on Progress', await H.visible(p, '#cycles-row'));
    await p.click('#cycles-row'); await H.settle(p);
    const sh = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { open: ov.classList.contains('visible'), title: (ov.querySelector('.readiness-title') || {}).textContent,
      rows: [...ov.querySelectorAll('.pc-list .pg-row')].map(b => ({ n: b.querySelector('.pc-n').textContent.trim(), name: b.querySelector('b').textContent, line: b.querySelector('small').textContent.replace(/\s+/g, ' ').trim() })) }; });
    t.check('the sheet opens with every past cycle, newest first', sh.open && sh.title === 'Past cycles' && sh.rows.map(r => r.name).join('|') === [P.cycles[1].name, P.cycles[0].name, 'Ground Work'].join('|'), JSON.stringify(sh));
    t.check('each row: its number, and its dates and weeks (from the entry, else from the cycle), or only its weeks', sh.rows.length === 3 && sh.rows[0].n === '2' && sh.rows[0].line === '17 Oct – 20 Nov · 5 weeks'
      && sh.rows[1].n === '1' && /^\d{1,2} \w{3} – \d{1,2} \w{3} · 5 weeks$/.test(sh.rows[1].line) && sh.rows[2].n === '3' && sh.rows[2].line === '5 weeks', JSON.stringify(sh.rows));
    await p.click('.pc-list .pg-row:nth-child(3)'); await H.settle(p);
    const arc = await p.evaluate(() => ({ scr: document.querySelector('.screen.active').id, label: document.getElementById('archive-label').textContent, title: document.getElementById('archive-title').textContent,
      weeks: document.getElementById('archive-weeks').textContent.replace(/\s+/g, ' ').trim(), img: !document.getElementById('archive-img').hidden, sheet: document.getElementById('hist-overlay').classList.contains('visible'),
      back: document.querySelector('#screen-archive .archive-back').getAttribute('aria-label'), days: document.querySelectorAll('#archive-scroll .archive-day').length }));
    t.check('a row opens that cycle\'s page: its own name and number, its weeks and days, no borrowed picture, the sheet closed', arc.scr === 'screen-archive' && arc.label === 'Completed · Cycle 3' && arc.title === 'Ground Work'
      && arc.weeks === '5 weeks · 3 days a week' && !arc.img && !arc.sheet && arc.days === 3, JSON.stringify(arc));
    t.check('its ← says Back to Past cycles', arc.back === 'Back to Past cycles', arc.back);
    await p.click('#screen-archive .archive-back'); await H.settle(p);
    const back = await p.evaluate(() => ({ scr: document.querySelector('.screen.active').id, sheet: document.getElementById('hist-overlay').classList.contains('visible'), rows: document.querySelectorAll('.pc-list .pg-row').length }));
    t.check('← goes back to Progress with the sheet open again', back.scr === 'screen-plan' && back.sheet && back.rows === 3, JSON.stringify(back));
    await p.click('.pc-list .pg-row:nth-child(1)'); await H.settle(p);
    const first = await p.evaluate(() => ({ label: document.getElementById('archive-label').textContent, title: document.getElementById('archive-title').textContent, weeks: document.getElementById('archive-weeks').textContent.replace(/\s+/g, ' ').trim() }));
    t.check('the full entry: the cycle\'s name, not the raw subtitle, and its dates written out', first.label === 'Completed · Cycle 2' && first.title === P.cycles[1].name && first.weeks === '17 Oct – 20 Nov · 5 weeks · 2 days a week', JSON.stringify(first));
    await p.evaluate(() => { closeHistorySheet(); goTo('plan'); }); await H.settle(p);
    const door = await p.evaluate(() => { const b = document.querySelector('#road-wrap .road-arch'); return b ? b.textContent.replace(/\s+/g, ' ').trim() : null; });
    t.check('the road\'s door says what the page holds: What you trained', door === 'Cycle archiveWhat you trained›', String(door));
    await p.evaluate(() => goTo('archive', DATA.programHistory[0].id)); await H.settle(p);
    t.check('opened from the road, the page\'s ← says Back to Progress', await p.evaluate(() => document.querySelector('#screen-archive .archive-back').getAttribute('aria-label')) === 'Back to Progress');
    await p.click('#screen-archive .archive-back'); await H.settle(p);
    t.check('and goes back to Progress with no sheet', await p.evaluate(() => document.querySelector('.screen.active').id === 'screen-plan' && !document.getElementById('hist-overlay').classList.contains('visible')));
    t.check('no page errors (past cycles)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    // In Farsi: the words around the names, the names kept in English.
    const f = await H.openProgram(browser, { prog: pastProg(), w: 390, h: 844, init: "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');" });
    await toPlan(f.p);
    await f.p.click('#cycles-row'); await H.settle(f.p);
    const fa = await f.p.evaluate(() => ({ row: document.getElementById('cycles-row').textContent.replace(/\s+/g, ' ').trim(), title: (document.querySelector('#hist-overlay .readiness-title') || {}).textContent,
      line: (document.querySelector('.pc-list .pg-row small') || {}).textContent }));
    t.check('Farsi: the row, the sheet and a row\'s line in Farsi, the names in English', /دوره‌های قبلی/.test(fa.row) && /۳ دوره/.test(fa.row) && fa.title === 'دوره‌های قبلی' && /تا/.test(fa.line) && /هفته/.test(fa.line) && !/weeks|Oct|Nov/.test(fa.line), JSON.stringify(fa));
    await f.ctx.close();
    // No past cycle, no row.
    const P0 = prog(); P0.programHistory = [];
    const z = await H.openProgram(browser, { prog: P0, w: 390, h: 844 });
    await toPlan(z.p);
    t.check('no past cycle: no Past cycles row', await z.p.evaluate(() => !document.getElementById('cycles-row')));
    await z.ctx.close();
  }

  // Women's versions (2026-12-11, Amir: "keep both", "by gender, automatic"): athlete.sex 'female' sees a family's woman's picture where one
  // exists (iron, voltage), on the card and in the small map's circle alike; a man, and anyone not marked, the family's usual picture.
  for (const sex of ['female', 'male', null]) {
    const P = prog();
    ['bedrock', 'iron', 'voltage'].forEach((a, i) => { P.cycles[i].art = a; });
    if (sex) P.athlete.sex = sex; else delete P.athlete.sex;
    const { ctx, p } = await H.openProgram(browser, { prog: P, w: 390, h: 844 });
    await toPlan(p);
    const got = await p.evaluate(() => {
      const file = s => (String(s || '').match(/cycles\/([\w-]+)\.webp/) || [])[1];
      return { faces: [...document.querySelectorAll('#road-wrap .rd-face')].map(e => file(e.getAttribute('style'))),
        card: file((document.querySelector('#road-wrap .rd-card[data-i="1"] .cyc-img') || {}).src) };
    });
    const want = sex === 'female' ? ['bedrock-v3', 'iron-v3', 'voltage-v3', 'brakes-v2', 'peak-v2'] : ['bedrock-v3', 'iron-v2', 'voltage-v2', 'brakes-v2', 'peak-v2'];
    t.check(`athlete.sex ${sex || 'not set'}: the small map's circles show ${sex === 'female' ? 'the women\'s iron and voltage' : 'the usual pictures'}`, JSON.stringify(got.faces) === JSON.stringify(want), JSON.stringify(got.faces));
    t.check(`athlete.sex ${sex || 'not set'}: the iron card shows the same picture as its circle`, got.card === want[1], got.card);
    t.check(`no page errors (athlete.sex ${sex || 'not set'})`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
