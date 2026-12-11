// Smoke test of both athlete apps against the stub (about a minute). Every main screen opens at phone
// width, light and dark, nothing throws and nothing scrolls sideways. Screenshots go to --out.
// Serve the repo first: python3 -m http.server 8765 --bind 127.0.0.1 (see lib.js).
'use strict';
const path = require('path');
const H = require('./lib');

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const noSideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const shot = (p, name) => p.screenshot({ path: path.join(shots, name + '.png') });

  // ── program.html ──
  for (const [w, dark] of [[390, false], [390, true], [320, false]]) {
    const tag = `${w}${dark ? ' dark' : ''}`, file = `program-${w}${dark ? '-dark' : ''}`;
    const { ctx, p } = await H.openProgram(browser, { w, dark });
    // The This cycle card moved to Progress (2026-10-12): Home opens with This Week and Next up (or the day rows), Progress shows the card.
    const home = await p.evaluate(() => ({ on: document.getElementById('screen-home').classList.contains('active'),
      week: !!document.querySelector('#home-week-wrap .hm-week'),
      next: !!document.querySelector('#home-next-wrap .dc-hero, #day-cards-wrap .dc-row'), cycle: !!document.querySelector('#screen-home .cyc-card'),
      text: document.getElementById('screen-home').innerText.length }));
    t.check(`program ${tag}: Home opens with This Week and a Next up card or day rows, no This cycle card`, home.on && home.week && home.next && !home.cycle && home.text > 100, JSON.stringify(home));
    const prog = await p.evaluate(() => { goTo('plan'); return { on: document.getElementById('screen-plan').classList.contains('active'), cycle: !!document.querySelector('#screen-plan #road-wrap #yp-now') }; });
    t.check(`program ${tag}: Progress holds Your plan, the current cycle's card first`, prog.on && prog.cycle, JSON.stringify(prog));
    t.check(`program ${tag}: Progress has no sideways scroll`, (await noSideways(p)) <= 0);
    await p.evaluate(() => goTo('home'));
    t.check(`program ${tag}: Home has no sideways scroll`, (await noSideways(p)) <= 0);
    await shot(p, file + '-home');

    await p.evaluate(() => openDayView('1'));
    await H.until(p, () => document.querySelectorAll('#day-view .checklist-item').length >= 4);
    await H.settle(p);   // the day view slides in: measure the rows where they land
    const day = await p.evaluate(() => document.querySelectorAll('#day-view .checklist-item').length);
    t.check(`program ${tag}: Day 1 opens with its exercises`, day >= 4, day);

    // Centre Court r2: the number is the tick (P24), and a chevron says a row opens. Since 2026-10-19 that chevron FOLLOWS
    // THE NAME (Amir: "everytime i want to click, i click on the i button instead"): it is drawn on .nm-tail, the name's
    // last word, and the ⓘ has the right column to itself. So every closed row: its zero-padded numeral centred in the
    // 44 px tap column that covers it, a chevron at the end of the name, and the ⓘ's 44 px target CLEAR OF IT — the two
    // never share a pixel, which is what used to send a low thumb into About. A done row has no chevron, a solid numeral.
    const rowsOk = await p.evaluate(() => {
      const out = [];
      document.querySelectorAll('#day-view .day-content.active .checklist-item.collapsed:not(.is-prep)').forEach(c => {
        const n = c.querySelector('.ex-num'), cb = c.querySelector('.check-box');
        const nr = n.getBoundingClientRect(), br = cb.getBoundingClientRect();
        const ns = getComputedStyle(n), ab = c.querySelector('.item-name-row .ex-about');
        const tail = c.querySelector('.item-name .nm-tail');
        const taf = tail ? getComputedStyle(tail, '::after') : null;
        const chev = !!(taf && taf.content !== 'none' && taf.content !== 'normal');
        // the chevron is the last inline box of the tail, so the tail's right edge is its right edge
        const tr = tail ? tail.getBoundingClientRect() : null;
        const a = ab && ab.offsetParent ? ab.getBoundingClientRect() : null;
        out.push({ name: c.querySelector('.item-name').textContent.trim(), text: n.textContent, done: c.classList.contains('checked'),
          numCx: Math.round(nr.left + nr.width / 2), boxCx: Math.round(br.left + br.width / 2), boxW: Math.round(br.width), boxH: Math.round(br.height),
          covers: br.top <= nr.top - 10 && br.bottom >= nr.bottom + 10, stroke: ns.webkitTextStrokeWidth, fill: ns.color, fs: ns.fontSize,
          chev, chevW: chev ? Math.round(parseFloat(taf.width)) : null,
          clear: a && chev ? Math.round(a.left - tr.right) : null, about: a ? Math.round(a.height) : null });
      });
      return out;
    });
    // Stage 3 (2026-12-08): the number sits in a ring (it fills set by set and becomes a tick), the card has no chevron (the whole head is the door),
    // and the warm-up is one card of its own. So: the number centred in the ring's column, which covers it, no chevron, the ⓘ's target 44 px.
    const badRows = rowsOk.filter(r => !/^\d+$/.test(r.text) || Math.abs(r.numCx - r.boxCx) > 1 || r.boxW < 40 || r.boxH < 40 || !r.covers
      || r.chev || (r.clear != null && r.clear < 0) || (r.about != null && r.about < 44));
    t.check(`program ${tag}: every closed card: its number is centred in the ring, no chevron, the ⓘ a 44 px target`,
      rowsOk.length >= 4 && rowsOk.some(r => r.about != null) && !badRows.length, JSON.stringify(badRows.length ? badRows : rowsOk.slice(0, 2)));

    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.scrollIntoView({ block: 'start' }); })()`);
    await H.settle(p);   // the card unfolds
    // No Last time box on the card since 2026-10-12 (Amir: "the history ... should be removed from exercise cards").
    const sets = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; return { rows: c.querySelectorAll('.ex-set-row').length, want: parseInt(c.dataset.sets, 10), last: !!c.querySelector('.lt-box, .lt-strip:not(.lt-first)') }; })()`);
    t.check(`program ${tag}: the squat card opens with its sets and no Last time box`, sets.rows === sets.want && sets.rows > 0 && !sets.last, JSON.stringify(sets));
    t.check(`program ${tag}: the open card has no sideways scroll`, (await noSideways(p)) <= 0);
    await shot(p, file + '-card');

    await p.evaluate(() => { startTimerNow('1'); openGuided('1'); });
    await H.until(p, () => typeof STEP !== 'undefined' && STEP.seq.length > 0 && document.getElementById('step-footer').getBoundingClientRect().height > 0);
    const g = await p.evaluate(() => ({ steps: STEP.seq.length, foot: document.getElementById('step-footer').getBoundingClientRect().height }));
    t.check(`program ${tag}: Guided opens on a step with its footer`, g.steps > 0 && g.foot > 0, JSON.stringify(g));
    await shot(p, file + '-guided');
    t.check(`program ${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── A per-side move with no kg box (Centre Court r2, E's p): its reps boxes read "4 each side", and that text is the
  // placeholder only. A tick records 4 reps (from the plan, never the text), and Guided's rest screen reads 4. ──
  {
    const prog = H.fixture();
    prog.workouts.days[0].blocks[1].exercises.unshift({ name: 'Single-Leg Box Jump', exId: 'single-leg-box-jump', type: 'standard',
      rx: { sets: 3, reps: 4, side: true, rpe: 7, rest: 60 } });
    const spine = H.SPINE.concat([{ id: 'single-leg-box-jump', name: 'Single-Leg Box Jump', aliases: [], equipment: ['box'],
      cues: { good: ['Land on the whole foot'], bad: [] }, purpose: 'One-leg power.' }]);
    const { ctx, p } = await H.openProgram(browser, { w: 390, prog, spine });
    await p.evaluate(() => openDayView('1'));
    await H.until(p, () => document.querySelectorAll('#day-view .checklist-item').length > 0);
    const nm = 'Single-Leg Box Jump';
    const ps = await p.evaluate(`(() => { const c = ${H.card(nm)}; if (c.classList.contains('collapsed')) toggleExpand(c);
      const log = c.querySelector('.ex-set-log');
      return { noKg: log.classList.contains('no-kg'), ph: [...c.querySelectorAll('.ex-set-reps')].map(i => i.getAttribute('placeholder')) }; })()`);
    t.check('per side, no kg box: every reps box reads "4 each side"', ps.noKg && ps.ph.length === 3 && ps.ph.every(x => x === '4 each side'), JSON.stringify(ps));
    const tick = await p.evaluate(`(() => { const c = ${H.card(nm)}; c.querySelector('.ex-set-row .ex-set-check').click();
      const s = loadSetLog(${JSON.stringify(nm)}, 3)[0];
      const e = ((buildSessionData('1') || {}).log || []).find(x => x.ex === ${JSON.stringify(nm)});
      return { d: s.d, n: s.n, recorded: e && e.sets[0].n, planned: e && e.reps }; })()`);
    t.check('per side: one tick records 4 reps (the plan, not the placeholder\'s words)', tick.d === true && tick.n === '' && tick.recorded === 4 && tick.planned === 4, JSON.stringify(tick));
    const rest = await p.evaluate(`(() => { startTimerNow('1'); openGuided('1');
      const i = STEP.seq.findIndex(s => s.name === ${JSON.stringify(nm)} && s.setI === 1); if (i < 0) return { found: false };
      STEP.pos = i; renderStep();
      const b = [...document.querySelectorAll('#step-footer button')].find(x => /Start Rest|Done/.test(x.textContent)); if (b) b.click();
      const t = document.getElementById('aaToast'); if (t && !t.hidden) { const k = t.querySelector('button'); if (k) k.click(); }
      const log = document.getElementById('timerLog'), v = log && log.querySelector('.tl-val');
      const s = loadSetLog(${JSON.stringify(nm)}, 3)[1];
      return { found: true, shown: !!(log && !log.hidden), val: v && v.textContent.trim(), kg: !!(log && log.querySelector('.tl-kg')), d: s.d, n: s.n }; })()`);
    t.check('per side: Guided\'s rest screen reads 4 reps (parseInt of "4 each side") and no kg', rest.found && rest.shown && rest.val === '4' && !rest.kg && rest.d === true && rest.n === '',
      JSON.stringify(rest));
    const minus = await p.evaluate(() => { const b = document.querySelector('#timerLog .tl-step[data-d="-1"]'); if (b) b.click();
      return { val: (document.querySelector('#timerLog .tl-val') || {}).textContent }; });
    t.check('per side: Guided\'s − makes it 3', minus.val === '3', JSON.stringify(minus));
    t.check('per side: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
