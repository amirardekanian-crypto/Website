// The About sheet (the ⓘ), Changeover (Amir, 2026-10-12: "lets go with A"). Opened from a card and from
// Library → Exercises, light and dark, at 390 and 320 px: the questions it asks, the green tiles with their
// marks, the body at its old size with the line under it ("Mostly your ● quads."), the three lists,
// Your history (from a card AND, since db286aa, from the Library), and what it must NOT carry any more (the WhatsApp door, impact). Also: the open exercise card
// has no Last time box, and the sheet's look comes off when History or a quality draws into the same frame and
// comes back with ‹ Back. Serve the repo first (see lib.js); screenshots go to --out.
'use strict';
const path = require('path');
const H = require('./lib');

// The fixture's Spine, with the fields the sheet shows. Made-up text, never a real athlete's.
const extra = {
  'barbell-back-squat': { pattern: 'squat', qualities: ['strength', 'muscle'], tennis: 'The low, loaded base you return to between shots.',
    muscles: { quads: 1, glutes: 1, hamstrings: 0.5, core: 0.5 }, loads: ['knee', 'hip-groin'], impact: 'none',
    easier: ['Goblet Squat'], harder: [], alts: ['dumbbell-bulgarian-split-squat'] },
  'box-jump': { pattern: 'jump-land', qualities: ['power', 'spring'], muscles: null, loads: ['knee', 'ankle-foot', 'hip-groin'], impact: 'plyometric',
    easier: [], harder: [], alts: [] },
  'dumbbell-bulgarian-split-squat': { pattern: 'single-leg', qualities: ['strength'], muscles: { quads: 1, glutes: 0.5 }, impact: 'none',
    easier: [], harder: [], alts: ['barbell-back-squat'] },
};
const SPINE = H.SPINE.map(e => Object.assign({}, e, extra[e.id] || {}));
const QUALS = ['armour', 'brakes', 'engine', 'movement', 'muscle', 'power', 'rotation', 'speed', 'spring', 'strength']
  .map((id, i) => ({ id, name: id[0].toUpperCase() + id.slice(1), line: 'What ' + id + ' means.', tennis: '', sort: i }));
// A reason on an exercise with no Spine entry: its sheet is the reason alone.
function programme() {
  const P = H.fixture();
  const carry = P.workouts.days[0].blocks[2].exercises.find(x => x.name === 'Mystery Carry');
  carry.why = { src: 'goal', text: 'Carries build the grip you asked for.' };
  return P;
}

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const sheetShot = async (p, name) => {
    // The sheet scrolls inside itself; let it run full length for the picture, then put it back.
    await p.evaluate(() => { const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
      ov.style.position = 'absolute'; ov.style.bottom = 'auto'; ov.style.minHeight = '100%'; m.style.maxHeight = 'none'; });
    await H.settle(p);
    await p.screenshot({ path: path.join(shots, name + '.png'), fullPage: true });
    await p.evaluate(() => { const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
      ov.style.position = ''; ov.style.bottom = ''; ov.style.minHeight = ''; m.style.maxHeight = ''; });
  };
  // Everything a check needs to know about the sheet as drawn now.
  const read = p => p.evaluate(() => {
    const m = document.querySelector('#hist-overlay .readiness-modal');
    const txt = m.innerText;
    const feel = m.querySelector('.ax-feel'), svg = m.querySelector('.bmap svg');
    const dots = feel ? [...feel.querySelectorAll('.ax-mw')].map(w => w.querySelector('.ax-dot').classList.contains('main') ? 'M:' + w.textContent : 'H:' + w.textContent) : [];
    return {
      feel: feel ? [...feel.children].map(s => s.textContent) : [], dots, bodyH: svg ? Math.round(svg.getBoundingClientRect().height) : 0,
      middle: !!m.querySelector('.ax-stage, .ax-co, .ax-wires, .ax-tg'),
      ax: m.classList.contains('ax-sheet'), ex: m.classList.contains('ex-page'), visible: document.getElementById('hist-overlay').classList.contains('visible'),
      name: (m.querySelector('.ex-name, .ax-name') || {}).textContent || '',
      tabs: [...m.querySelectorAll('.ex-seg [data-tab]')].map(b => b.dataset.tab + (b.classList.contains('on') ? '*' : '')).join(), dot: !!m.querySelector('.ex-seg .ex-dot'),
      thumb: !!m.querySelector('.ex-top .ex-thumb'), player: !!m.querySelector('.ex-top .ex-vunit'), playing: !!m.querySelector('.ex-video.playing'), body: (m.querySelector('.ex-body') || {}).innerText || '', qs: [...m.querySelectorAll('h3.ax-q, .ax-oq')].map(q => q.textContent.trim()),
      why: !!m.querySelector('.ax-because'), sig: !!m.querySelector('.ax-by .wn-sig'), photo: !!m.querySelector('.ax-by .wn-av'),
      src: (m.querySelector('.ax-src') || {}).textContent || '',
      tiles: [...m.querySelectorAll('.ax-tile')].map(b => ({ q: b.dataset.q, ico: (b.querySelector('svg').innerHTML || '').length })),
      court: !!m.querySelector('.ax-court'), rings: m.querySelectorAll('.bmap .ring[data-on]').length,
      lists: [...m.querySelectorAll('.ax-qa')].map(q => q.querySelector('.ax-ow').textContent),
      links: [...m.querySelectorAll('.ax-nlink')].map(b => b.dataset.id), plain: [...m.querySelectorAll('.ax-nplain')].map(s => s.firstChild.textContent),
      hist: (m.querySelector('#ax-hist') || {}).innerText || '',
      wa: !!m.querySelector('.wa-inline, a[href*="wa.me"], a[href*="whatsapp"]') || /whatsapp/i.test(txt),
      impact: /\bimpact\b|jumping|landing|running/i.test(txt),
      game: /help my game/i.test(txt), how: !!m.querySelector('.ax-how'), video: !!m.querySelector('.ax-how .ex-vunit, .ex-top .ex-vunit'),
      steps: m.querySelectorAll('.ax-steps li').length, stepsShown: [...m.querySelectorAll('.ax-steps li')].filter(li => li.offsetParent).length,
      cues: m.querySelectorAll('.ax-cue').length, bad: m.querySelectorAll('.ax-cue.bad').length, plan: (m.querySelector('.ax-inplan') || {}).innerText || '',
      over: m.scrollWidth - m.clientWidth, bg: getComputedStyle(m).backgroundColor,
    };
  });

  for (const [w, dark] of [[390, false], [390, true], [320, false]]) {
    const tag = `${w}${dark ? ' dark' : ''}`, file = `about-${w}${dark ? '-dark' : ''}`;
    const { ctx, p } = await H.openProgram(browser, { w, dark, spine: SPINE, prog: programme() });
    await p.evaluate(q => { setQualities(q); paintSpine(); }, QUALS);
    await p.evaluate(() => openDayView('1'));
    await H.until(p, () => document.querySelector('.ex-about')); await H.settle(p);

    // 1. The open exercise card: no Last time box (Amir: "should be removed from exercise cards").
    const cardNow = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c);
      return { box: c.querySelectorAll('.lt-box, .lt-head').length, strip: c.querySelectorAll('.lt-strip:not(.lt-first)').length, rows: c.querySelectorAll('.ex-set-row').length }; })()`);
    t.check(`${tag}: the open squat card has its sets and no Last time box`, cardNow.box === 0 && cardNow.strip === 0 && cardNow.rows > 0, JSON.stringify(cardNow));

    // 2. From the card (the squat carries a reason).
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelector('.ex-about').click(); })()`);
    await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible') && document.querySelector('#hist-overlay .ax-feel')); await H.settle(p);
    const s = await read(p);
    t.check(`${tag}: from a card the page opens on Why, with three tabs and the orange dot (a note from Amir)`, s.visible && s.ex && !s.ax && /barbell back squat/i.test(s.name) && s.tabs === 'how,why*,hist' && s.dot && !s.player && s.thumb, JSON.stringify({ ex: s.ex, ax: s.ax, name: s.name, tabs: s.tabs, dot: s.dot, thumb: s.thumb }));
    t.check(`${tag}: the reason leads, signed with his signature and photo`, s.why && s.sig && s.photo && /your knee/i.test(s.src) && s.qs[0] === 'Why am I doing this?', JSON.stringify(s.qs) + ' ' + s.src);
    t.check(`${tag}: the questions, in order, with "on court" (not "my game")`,
      JSON.stringify(s.qs.filter(q => /\?$/.test(q))) === JSON.stringify(['Why am I doing this?', 'What does it do?', 'How does it help on court?', 'Where will I feel it?', 'Too hard?', 'Other kit?']) && !s.game && s.court, JSON.stringify(s.qs));
    t.check(`${tag}: what it builds is green tiles, each with its mark`, s.tiles.length === 2 && s.tiles.every(x => x.ico > 20) && s.tiles.map(x => x.q).join() === 'strength,muscle', JSON.stringify(s.tiles));
    t.check(`${tag}: the body at its old size with nothing in the middle (Amir: "too busy")`, s.bodyH === 300 && !s.middle, JSON.stringify({ h: s.bodyH, middle: s.middle }));
    t.check(`${tag}: under it, a line per kind with the colours' dots: main first, then helping`,
      s.feel.join('|') === 'Mostly your quads and glutes.|Your hamstrings and core help.' && s.dots.join() === 'M:quads,M:glutes,H:hamstrings,H:core', JSON.stringify({ f: s.feel, d: s.dots }));
    t.check(`${tag}: the lists: a plain name says it has no page, a link opens one`,
      s.lists.join() === 'Regressions,Alternatives' && s.plain.join() === 'Goblet Squat' && s.links.join() === 'dumbbell-bulgarian-split-squat', JSON.stringify({ l: s.lists, p: s.plain, k: s.links }));
    t.check(`${tag}: no WhatsApp door and no impact on the sheet`, !s.wa && !s.impact, JSON.stringify({ wa: s.wa, impact: s.impact }));
    t.check(`${tag}: no sideways scroll in the sheet`, s.over <= 0, s.over);
    // The redesign's dark paper (--paper #0F1015, body[data-dark]); it was #181818 before the redesign palette.
    if (dark) t.check(`${tag}: dark sheet`, s.bg === 'rgb(15, 16, 21)', s.bg);
    await sheetShot(p, file + '-card');

    // 2b. How: the video big on top and not playing, You need, the steps folded after two, the cues. History: the numbers, the video a thumbnail. A tap on the thumbnail plays it.
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="how"]').click()); await H.settle(p);
    const hw = await read(p);
    t.check(`${tag}: How: the video big on top and not playing, the steps folded after two, the cues`, hw.tabs === 'how*,why,hist' && hw.player && !hw.thumb && !hw.playing && hw.steps === 5 && hw.stepsShown === 2 && hw.cues === 4 && hw.bad === 1, JSON.stringify({ t: hw.tabs, p: hw.player, th: hw.thumb, pl: hw.playing, n: hw.steps, shown: hw.stepsShown, c: hw.cues }));
    await sheetShot(p, file + '-how');
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="hist"]').click()); await H.settle(p);
    const hh = await read(p);
    t.check(`${tag}: History: the count and last time's sets, the video a thumbnail`, hh.tabs === 'how,why,hist*' && /1 time logged/.test(hh.body) && /70 kg × 6 · 6 · 6 · 5/.test(hh.body) && hh.thumb && !hh.player, hh.tabs + ' ' + hh.body.slice(0, 160));
    await sheetShot(p, file + '-history');
    await p.evaluate(() => document.querySelector('#hist-overlay .ex-thumb').click());
    await H.until(p, () => document.querySelector('#hist-overlay .ex-video.playing'));
    const tp = await read(p);
    t.check(`${tag}: one tap on the thumbnail opens How and plays the video`, tp.tabs === 'how*,why,hist' && tp.playing && tp.player, JSON.stringify({ t: tp.tabs, pl: tp.playing }));
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="why"]').click()); await H.settle(p);
    const wv = await read(p);
    t.check(`${tag}: leaving How stops the video`, !wv.playing && wv.tabs === 'how,why*,hist', JSON.stringify({ pl: wv.playing, t: wv.tabs }));

    // 3. A tile opens the quality's page on the plain frame; ‹ Back brings the About sheet back in its look.
    await p.evaluate(() => document.querySelector('#hist-overlay .ax-tile').click());
    await H.until(p, () => !document.querySelector('#hist-overlay .readiness-modal').classList.contains('ex-page'));
    const q = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal');
      return { ax: m.classList.contains('ax-sheet'), ex: m.classList.contains('ex-page'), title: (m.querySelector('.readiness-title') || {}).textContent, back: !!m.querySelector('.sheet-back') }; });
    t.check(`${tag}: a tile opens its quality on the plain frame with ‹ Back`, !q.ax && !q.ex && q.title === 'Strength' && q.back, JSON.stringify(q));
    await p.evaluate(() => sheetBack());
    await H.until(p, () => document.querySelector('#hist-overlay .readiness-modal').classList.contains('ex-page'));
    const b1 = await read(p);
    t.check(`${tag}: ‹ Back returns to the page, on the tab it was left on`, b1.ex && b1.tabs === 'how,why*,hist' && b1.feel.length === 2, JSON.stringify({ ex: b1.ex, t: b1.tabs, feel: b1.feel }));
    // 5. A linked alternative opens its own page; with ‹ Back.
    await p.evaluate(() => document.querySelector('#hist-overlay .ax-nlink').click());
    await H.until(p, () => /split squat/i.test((document.querySelector('#hist-overlay .ex-name') || {}).textContent || '')); await H.settle(p);
    const alt = await read(p);
    const back = await p.evaluate(() => !!document.querySelector('#hist-overlay .sheet-back'));
    t.check(`${tag}: a link opens that exercise's page in the same frame, with ‹ Back`, alt.ex && /split squat/i.test(alt.name) && alt.feel.join('|') === 'Mostly your quads.|Your glutes help.' && back, alt.name + ' ' + alt.feel.join('|') + ' ' + back);
    await p.evaluate(() => closeHistorySheet());

    // 6. From Library → Exercises: the page opens on How: the player, steps folded after two, the cues; In my plan is on Why; History has the numbers.
    await p.evaluate(() => openExerciseSheet('barbell-back-squat', null, true));
    await H.until(p, () => document.querySelector('#hist-overlay .ex-body .ax-steps')); await H.settle(p);
    const L = await read(p);
    t.check(`${tag}: from the Library: it opens on How, with the player, steps folded after two`, L.tabs === 'how*,why,hist' && L.video && !L.playing && L.steps === 5 && L.stepsShown === 2, JSON.stringify({ t: L.tabs, v: L.video, n: L.steps, shown: L.stepsShown }));
    t.check(`${tag}: from the Library: three cues, the fault marked`, L.cues === 4 && L.bad === 1, JSON.stringify({ c: L.cues, b: L.bad }));
    await p.evaluate(() => document.querySelector('#hist-overlay .ax-unfold').click());
    const shown = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .ax-steps li')].filter(li => li.offsetParent).length);
    t.check(`${tag}: All 5 steps unfolds them`, shown === 5, shown);
    await sheetShot(p, file + '-library');
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="why"]').click()); await H.settle(p);
    const LW = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { plan: (m.querySelector('.ax-ip-days') || {}).innerText || '', wa: /whatsapp/i.test(m.innerText) }; });
    t.check(`${tag}: from the Library: Why holds In my plan (Day 1), no WhatsApp`, /day 1/i.test(LW.plan) && !LW.wa, JSON.stringify(LW));
    // Your history shows from the Library too (db286aa, 2026-10-20): the entry's own name stands in where there is no card.
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="hist"]').click()); await H.settle(p);
    const LH = await read(p);
    t.check(`${tag}: from the Library: History says the count and last time, no impact`, /1 time logged/.test(LH.body) && /70 kg × 6 · 6 · 6 · 5/.test(LH.body) && !LH.impact, JSON.stringify({ h: LH.body.slice(0, 120), imp: LH.impact }));
    await p.evaluate(() => closeHistorySheet());

    // 7. An entry with no muscles lights its body parts, rings on the knee and the ankle, and names them.
    await p.evaluate(() => openExerciseSheet('box-jump', null, true, 'why'));
    await H.until(p, () => /box jump/i.test((document.querySelector('#hist-overlay .ex-name') || {}).textContent || '')); await H.settle(p);
    const J = await read(p);
    t.check(`${tag}: no muscles: the body parts lit and named, the joints ringed, no impact word`,
      J.feel.join('|') === 'It loads your knee, ankle & foot and hip & groin.' && J.rings >= 2 && !J.impact && !J.middle,
      JSON.stringify({ f: J.feel, rings: J.rings, imp: J.impact }));
    // The muscles a helper alone works: "No one muscle does the main work here."
    const T = await p.evaluate(() => { SPINE_BY_ID['side-plank'].muscles = { core: 0.5 }; openExerciseSheet('side-plank', null, true, 'why');
      return [...document.querySelectorAll('#hist-overlay .ax-feel > span')].map(s => s.textContent); });
    t.check(`${tag}: a helper alone: no one muscle does the main work, your core helps`, T.join('|') === 'No one muscle does the main work here. Your core helps.', T.join('|'));
    await sheetShot(p, file + '-thin');
    await p.evaluate(() => closeHistorySheet());

    // 8. A reason on an exercise with no entry: the sheet is the reason alone.
    const carry = await p.evaluate(`(() => { const c = ${H.card('Mystery Carry')}; const b = c && c.querySelector('.ex-about'); if (!b) return null; b.click();
      const m = document.querySelector('#hist-overlay .readiness-modal');
      return { ex: m.classList.contains('ex-page'), why: !!m.querySelector('.ex-reason .ax-because'), cards: m.querySelectorAll('.ex-card').length, tabs: m.querySelectorAll('.ex-seg').length, wa: /whatsapp/i.test(m.innerText) }; })()`);
    t.check(`${tag}: a reason with no entry: just the reason, signed, no row of tabs`, carry && carry.ex && carry.why && carry.cards === 0 && carry.tabs === 0 && !carry.wa, JSON.stringify(carry));
    await p.evaluate(() => closeHistorySheet());

    // 9. The other pages of the frame are untouched: the Why page and Account draw plain.
    const plain = await p.evaluate(() => { openExerciseSheet('barbell-back-squat', null, true); openWhyPlan();
      const m = document.querySelector('#hist-overlay .readiness-modal'); const r = m.classList.contains('ax-sheet') || m.classList.contains('ex-page'); closeHistorySheet(); return r; });
    t.check(`${tag}: the Why page draws on the plain frame`, plain === false, plain);
    t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // 10. History is always one tap behind the ⓘ (the card has no Last time box): a lift with no weight reads in
  // words, a lift whose entry is not approved (or a phone with no Spine at all) still gets the ⓘ and its row.
  {
    const { ctx, p } = await H.openProgram(browser, { spine: SPINE, prog: programme() });
    await p.evaluate(q => { setQualities(q); paintSpine(); }, QUALS);
    await p.evaluate(() => openDayView('1')); await H.until(p, () => document.querySelector('.ex-about'));
    await p.evaluate(`(() => { ${H.card('Box Jump')}.querySelector('.ex-about').click(); })()`);
    await p.evaluate(() => document.querySelector('#hist-overlay [data-tab="hist"]').click()); await H.settle(p);
    const bw = await p.evaluate(() => document.querySelector('#hist-overlay .ex-body').innerText);
    t.check('a lift with no weight: the History tab reads in reps, never kg', /1 time logged/.test(bw) && /4 · 4 · 3/.test(bw) && !/ kg/.test(bw), bw);
    await p.evaluate(() => closeHistorySheet());
    const lib = await p.evaluate(() => { openExerciseSheet('barbell-back-squat', null, true);
      const bands = [...document.querySelectorAll('#hist-overlay .ex-card')];
      const at = q => bands.findIndex(b => [...b.querySelectorAll('h3.ax-q')].some(h => h.textContent === q));
      const r = { how: at('How do I do it?'), think: at('What should I think about?'), wrong: at('What do people get wrong?') }; closeHistorySheet(); return r; });
    t.check('from the Library the cues are their own cards, after How do I do it?', lib.how === 0 && lib.think === 1 && lib.wrong === 2, JSON.stringify(lib));
    await ctx.close();
  }
  for (const [label, spine] of [['an entry that is not approved', SPINE.filter(e => e.id !== 'half-kneeling-pallof-press')], ['no Spine on the phone at all', []]]) {
    const { ctx, p } = await H.openProgram(browser, { spine, prog: programme() });
    await p.evaluate(() => { if (!SPINE || !SPINE.length) setSpine([]); paintSpine(); });
    await p.evaluate(() => openDayView('1')); await H.until(p, () => document.querySelector('.ex-about'));
    const r = await p.evaluate(`(() => { const c = ${H.card('Half Kneeling Pallof Press')}; const b = c && c.querySelector('.ex-about'); if (!b) return { ab: false };
      b.click(); const m = document.querySelector('#hist-overlay .readiness-modal'), tb = m.querySelector('.ex-body');
      const out = { ab: true, ex: m.classList.contains('ex-page'), tab: !m.querySelector('.ex-seg') };
      out.row = tb.innerText; closeHistorySheet(); return out; })()`);
    t.check(`${label}: the lift with history keeps its ⓘ, and its page is History alone, with no row of tabs`, r.ab && r.ex && r.tab && /1 time logged/.test(r.row) && /15 kg × 10/.test(r.row), JSON.stringify(r));
    t.check(`${label}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
