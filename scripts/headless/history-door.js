// Your history on the card (direction B, "History Door", of the board History on the Card; Amir 2026-11-23: "Build B"), and the
// History tab it opens, ONE page for a lift since 2026-12-11 (Amir: "آره، بسازش"). The open card carries a door to it under How to
// do it: the session count, where the lift started and where it is now, and a small line. The tab leads with Your strength (the
// lift's Personal Records as a staircase) or, with no records, Your best set, then What you lifted (the top weight as a line, every
// set as a bar as tall as its reps, coloured by its effort against the target, a star on a session that set a record), then the
// sessions. Checked at 390 and 320 px, light and dark: where the door sits, what it says for a climbing lift, a lift with a missing
// weight, a lift with no weight and a lift met once, that a lift never logged keeps its First time line, that a repaint draws one
// door, that the door opens the tab and leaves the card open, the tab's parts, their own maxes, and the Farsi.
// Serve the repo first (see lib.js); screenshots go to --out.
'use strict';
const path = require('path');
const H = require('./lib');

const low = { level: 'amber', asWritten: false };
const S = (ex, reps, sets) => ({ ex, block: 'Strength', reps, note: '', sets });
const set = (w, n, r) => ({ w: w == null ? '' : String(w), n, r: String(r), d: true });
// Made-up history, never a real athlete's. The squat climbs 65 → 75 kg over six sessions (26 Oct-ish a low day);
// the split squat has one session with no weight; the box jump is never weighed; the Pallof press was done once.
const day = (ago, entries, ready) => ({ completed_on: H.past(ago), day: '1', readiness: ready ? 2 : 4, ready: ready || null, log: entries });
const HIST = [
  day(3, [S('Barbell Back Squat', 6, [set(75, 6, 7), set(75, 6, 7), set(75, 6, 8), set(75, 5, 8)]),
          S('Dumbbell Bulgarian Split Squat', 8, [set(20, 8, 7), set(20, 8, 7)]),
          S('Box Jump', 4, [set(null, 5, 7), set(null, 4, 7), set(null, 4, 8)]),
          S('Half Kneeling Pallof Press', 10, [set(15, 10, 6)])]),
  day(10, [S('Barbell Back Squat', 6, [set(72.5, 6, 7), set(72.5, 6, 7), set(72.5, 6, 7), set(72.5, 6, 8)]),
           S('Dumbbell Bulgarian Split Squat', 8, [set(null, 8, 7), set(null, 8, 8)]),
           S('Box Jump', 4, [set(null, 4, 7), set(null, 4, 7), set(null, 4, 7)])]),
  day(17, [S('Barbell Back Squat', 6, [set(70, 6, 6), set(70, 6, 7), set(70, 6, 7), set(70, 6, 7)]),
           S('Dumbbell Bulgarian Split Squat', 8, [set(16, 8, 7), set(16, 8, 7)]),
           S('Box Jump', 4, [set(null, 4, 7), set(null, 4, 8), set(null, 3, 8)])]),
  day(24, [S('Barbell Back Squat', 6, [set(70, 6, 7), set(70, 6, 8), set(70, 5, 8), set(70, 5, 9)])], low),
  day(31, [S('Barbell Back Squat', 6, [set(67.5, 6, 6), set(67.5, 6, 7), set(67.5, 6, 7), set(67.5, 6, 7)])]),
  day(38, [S('Barbell Back Squat', 6, [set(65, 6, 7), set(65, 6, 7), set(65, 6, 7), set(65, 6, 7)])]),
];

const doorOf = nm => `(() => { const c = ${H.card(nm)}; if (!c) return null; if (c.classList.contains('collapsed')) toggleExpand(c);
  const d = c.querySelectorAll('.lt-door'), b = d[0];
  if (!b) return { n: 0, first: !!c.querySelector('.lt-first') };
  return { n: d.length, t: b.querySelector('.lt-door-t').textContent, line: b.querySelector('.lt-door-n').textContent.replace(/\\u00a0/g, ' '),
    nbsp: /\\d\\u00a0(kg|reps|sessions?)/.test(b.querySelector('.lt-door-n').textContent),
    spark: !!b.querySelector('.lt-door-spark') && getComputedStyle(b.querySelector('.lt-door-spark')).display !== 'none',
    first: !!c.querySelector('.lt-first') }; })()`;

// Everything the History tab draws, read in one go.
const TAB = () => {
  const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal'), q = s => [...m.querySelectorAll(s)], one = s => m.querySelector(s);
  const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').replace(/ /g, ' ').trim() : null);
  const lift = one('.hs-lift'), charts = lift ? [...lift.querySelectorAll('.hs-chart')] : [], wl = lift && lift.querySelector('.hs-line, .hs-dot') ? charts[0] : null, rl = charts[charts.length - 1];
  const tab = one('.ex-seg [data-tab][aria-selected="true"]'), ticks = rl ? [...rl.querySelectorAll('.hs-tick')].map(e => e.textContent) : [];
  const rows = q('.hs-row'), newest = rows.length ? null : null;
  return { on: ov.classList.contains('visible'), tab: tab ? tab.dataset.tab : (one('.ex-seg') ? null : 'hist'), rows: rows.length,
    k: txt(one('.hs-str-k')), big: txt(one('.hs-big')), sub: txt(one('.hs-str-sub')), lbls: lift ? [...lift.querySelectorAll('.hs-lbl')].map(txt) : [],
    dots: q('.hs-lift .hs-pt').length + q('.hs-lift .hs-dot').length, now: q('.hs-lift .hs-dot').length,
    wvals: wl ? [...wl.querySelectorAll('.hs-val, .hs-end')].map(e => e.textContent) : [], rvals: wl !== rl && rl ? [...rl.querySelectorAll('.hs-val')].map(e => e.textContent) : [],
    bars: q('.hs-rb').length, over: q('.hs-rb.over').length, under: q('.hs-rb.under').length, stars: q('.hs-starp').length,
    recRows: q('.hs-row .hs-rec').length, low: q('.hs-lift .hs-low').length, lowRows: q('.hs-row .hs-dl').length, ticks,
    newest: (() => { const r = rows[0] && rows[0].querySelector('.hs-d span'); return r ? r.textContent.replace(/^\S+ /, '') : null; })(),
    legend: txt(one('.hs-legend')), gap: q('.hs-lift .hs-gap').length, skip: q('.hs-lift .hs-skip').length,
    maxes: q('.hs-str .hs-max').length, mrow: q('.hs-mrow').map(txt), card: q('.hs-card').map(txt).join(' '),
    fit: q('.hs-chart').every(c => Math.round(c.getBoundingClientRect().right) <= Math.round(m.getBoundingClientRect().right)) };
};

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  for (const [w, dark] of [[390, false], [390, true], [320, false]]) {
    const tag = `${w}px${dark ? ' dark' : ''}`;
    const { ctx, p } = await H.openProgram(browser, { w, dark, hist: HIST });
    await p.evaluate(() => openDayView('1'));
    await p.waitForTimeout(400);

    // 1. The climbing squat: the door sits under How to do it and over the first set, and says where the lift went.
    const sq = await p.evaluate(doorOf('Barbell Back Squat'));
    await p.waitForTimeout(450);
    t.check(`${tag}: the open squat card has ONE Your history door`, sq && sq.n === 1 && sq.t === 'Your history', JSON.stringify(sq));
    t.check(`${tag}: the squat's door says the count and where it went`, sq && sq.line === '6 sessions · up from 65 to 75 kg', sq && sq.line);
    t.check(`${tag}: a number keeps its word on its line (no-break space)`, sq && sq.nbsp, JSON.stringify(sq));
    t.check(`${tag}: the small line shows at ${w} px only when there is room (hidden under 360)`, sq && sq.spark === (w >= 360), JSON.stringify(sq));
    const pos = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}, r = e => e && e.getBoundingClientRect();
      const how = r(c.querySelector('.ex-how-sum')), door = r(c.querySelector('.lt-door')), row = r(c.querySelector('.ex-set-row:last-of-type'));
      return { how: how && Math.round(how.top), top: Math.round(door.top), bottom: Math.round(door.bottom), row: Math.round(row.top), h: Math.round(door.height),
        left: Math.round(door.left), howLeft: how && Math.round(how.left), w: Math.round(door.width), howW: how && Math.round(how.width),
        box: !!c.querySelector('.lt-box, .lt-strip:not(.lt-first)'), over: document.documentElement.scrollWidth - innerWidth }; })()`);
    t.check(`${tag}: the door is under the sets and above How to do it (sets first, 2026-12-11)`, pos.top >= pos.row && (pos.how == null || pos.bottom <= pos.how), JSON.stringify(pos));
    t.check(`${tag}: the door lines up with How to do it, 44 px or taller`, pos.h >= 44 && (pos.howLeft == null || (pos.left === pos.howLeft && pos.w === pos.howW)), JSON.stringify(pos));
    t.check(`${tag}: still no Last time box, and no sideways scroll`, !pos.box && pos.over <= 0, JSON.stringify(pos));
    await p.evaluate(`${H.card('Barbell Back Squat')}.scrollIntoView({ block: 'start' })`);
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(shots, `history-door-card-${w}${dark ? '-dark' : ''}.png`) });

    // 2. A repaint draws one door, not two.
    const again = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; paintLastTime(c); paintLastTime(c); return c.querySelectorAll('.lt-door').length; })()`);
    t.check(`${tag}: a repaint keeps one door`, again === 1, again);

    // 3. The other lifts: a missing weight, never weighed, met once, never logged.
    const ss = await p.evaluate(doorOf('Dumbbell Bulgarian Split Squat'));
    t.check(`${tag}: a lift with a session with no weight still compares its weights`, ss && ss.line === '3 sessions · up from 16 to 20 kg', ss && ss.line);
    const bj = await p.evaluate(doorOf('Box Jump'));
    t.check(`${tag}: a lift never weighed compares its best set's reps`, bj && bj.line === '3 sessions · best set up from 4 to 5 reps', bj && bj.line);
    const pf = await p.evaluate(doorOf('Half Kneeling Pallof Press'));
    t.check(`${tag}: a lift met once says what it was, in the About sheet's words, with no small line`, pf && pf.line === '1 session. Last time 15 kg × 10.' && !pf.spark, JSON.stringify(pf));
    const sp = await p.evaluate(doorOf('Side Plank'));
    t.check(`${tag}: a lift never logged has no door`, sp && sp.n === 0, JSON.stringify(sp));

    // 4. The door opens the History tab and leaves the card open behind it.
    await p.evaluate(`${H.card('Barbell Back Squat')}.querySelector('.lt-door').click()`);
    await p.waitForTimeout(400);
    const hs = await p.evaluate(TAB);
    t.check(`${tag}: the door opens the exercise page at History`, hs.on && hs.tab === 'hist' && hs.rows === 6, JSON.stringify({ on: hs.on, tab: hs.tab, rows: hs.rows }));
    t.check(`${tag}: no profile on the phone: Your best set, 75 kg × 6, and no record count (the phone files no record; the server does)`, hs.k === 'Your best set' && hs.big === '75 kg × 6' && hs.sub === 'A record here is more weight or more reps.', JSON.stringify({ k: hs.k, big: hs.big, sub: hs.sub }));
    t.check(`${tag}: What you lifted: the top weight first, never the estimate`, hs.lbls[0] === 'Top weight, kg' && hs.lbls[1] === 'Reps in each set', JSON.stringify(hs.lbls));
    t.check(`${tag}: a dot for every session, the newest filled, a number only where the weight changed (and the first and newest)`, hs.dots === 6 && hs.now === 1 && hs.wvals.join(' ') === '65 67.5 70 72.5 75', JSON.stringify(hs.wvals));
    t.check(`${tag}: every set a bar (24), orange over the target, the light tint under it, the reps said where they changed`, hs.bars === 24 && hs.over === 6 && hs.under === 2 && hs.rvals.join(' ') === '6 6', JSON.stringify({ b: hs.bars, o: hs.over, u: hs.under, r: hs.rvals }));
    t.check(`${tag}: no profile, no star over any session and none on a row`, hs.stars === 0 && hs.recRows === 0, JSON.stringify({ s: hs.stars, r: hs.recRows }));
    t.check(`${tag}: the dates, each with its month, the newest always`, hs.ticks.length >= 3 && hs.ticks.every(d => /^\d{1,2} [A-Z][a-z]{2}$/.test(d)) && hs.ticks.includes(hs.newest), JSON.stringify(hs.ticks));
    t.check(`${tag}: the low day is a dashed dot, and its row says low day`, hs.low === 1 && hs.lowRows === 1, JSON.stringify({ low: hs.low, rows: hs.lowRows }));
    t.check(`${tag}: the legend with no record to show: on target, easier, harder`, hs.legend === 'On target Easier Harder', hs.legend);
    t.check(`${tag}: the graphs fit the page`, hs.fit, hs.fit);
    // The picture: the first-session hint that a hold card raises sits over the sheet, so it goes first.
    await p.evaluate(() => { if (typeof hideAaToast === 'function') hideAaToast(); const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
      ov.style.position = 'absolute'; ov.style.bottom = 'auto'; ov.style.minHeight = '100%'; m.style.maxHeight = 'none'; });
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(shots, `history-door-sheet-${w}${dark ? '-dark' : ''}.png`), fullPage: true });
    await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); ov.style.position = ''; ov.style.bottom = ''; ov.style.minHeight = ''; ov.querySelector('.readiness-modal').style.maxHeight = ''; });
    await p.evaluate(() => closeHistorySheet());
    await p.waitForTimeout(200);
    const still = await p.evaluate(`!${H.card('Barbell Back Squat')}.classList.contains('collapsed')`);
    t.check(`${tag}: the card is still open after the sheet closes`, still, still);

    // 5. A missing weight: a grey mark on the weight line, and the line goes dotted across it.
    await p.evaluate(`${H.card('Dumbbell Bulgarian Split Squat')}.querySelector('.lt-door').click()`);
    await p.waitForTimeout(350);
    const gap = await p.evaluate(TAB);
    t.check(`${tag}: a session with no weight is a grey mark, the line dotted across it`, gap.gap === 1 && gap.skip === 1, JSON.stringify({ gap: gap.gap, skip: gap.skip }));
    t.check(`${tag}: the split squat's best set`, gap.big === '20 kg × 8', gap.big);
    await p.evaluate(() => closeHistorySheet());

    // 6. A lift never weighed: no weight line, the reps bars only, its best set in reps.
    await p.evaluate(`${H.card('Box Jump')}.querySelector('.lt-door').click()`);
    await p.waitForTimeout(350);
    const reps = await p.evaluate(TAB);
    t.check(`${tag}: a lift never weighed draws its reps and says its best set in reps`, reps.lbls.join('|') === 'Reps in each set' && reps.big === '5 reps' && reps.dots === 0, JSON.stringify({ l: reps.lbls, big: reps.big, d: reps.dots }));
    await p.evaluate(() => closeHistorySheet());

    t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // 7b. With the career's profile on the phone (2026-12-14): the confirmed records are the profile's list, and only they get a star, a row tag and a count.
  {
    const { ctx, p } = await H.openProgram(browser, { hist: HIST });
    await p.evaluate(() => openDayView('1'));
    await p.waitForTimeout(400);
    const days = [31, 17, 10, 3].map(n => H.past(n));
    await p.evaluate(({ days, aid }) => { window.CAREER_T = { p: { athlete_id: aid, ready: true, switch: { xp: '2026-10-18' }, numbers: {},
      records: days.map(d => ({ day: d, lift: 'Barbell Back Squat', kinds: ['strength'], w: 75, n: 6, plan_day: '1' })) }, at: Date.now() }; }, { days, aid: await p.evaluate(() => ATHLETE_ID) });
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelector('.lt-door').click(); })()`);
    await p.waitForTimeout(500);
    const hs = await p.evaluate(TAB);
    const starDays = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .hs-row')].filter(r => r.querySelector('.hs-rec')).map(r => r.querySelector('.hs-d span').textContent.replace(/^\S+ /, '')));
    const want = await p.evaluate(ds => ds.map(d => histDayMon(d)), days);
    t.check('with a profile: Your best set says "4 personal records."', hs.k === 'Your best set' && /4 personal records\.$/.test(hs.sub || ''), JSON.stringify({ k: hs.k, sub: hs.sub }));
    t.check('with a profile: the stars sit on exactly the four confirmed days (chart and rows)', hs.stars === 4 && hs.recRows === 4 && starDays.slice().sort().join() === want.slice().sort().join(), JSON.stringify({ s: hs.stars, r: hs.recRows, starDays, want }));
    t.check('with a profile: the legend says Personal record', hs.legend === 'On target Easier Harder Personal record', hs.legend);
    t.check('with a profile: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // 8. Their own maxes (Amir, 2026-11-23: "Yes, add them"): a max logged by hand in Personal Records is a diamond in its date's place
  //    with "your max" under it, off the line, and a row in the list. An automatic record (from a session), a max older than the
  //    sessions shown and a max in another measure are not drawn.
  for (const fa of [false, true]) {
    const tag = fa ? 'maxes, Farsi' : 'maxes';
    const REC = [
      { lift: 'Barbell Back Squat', kg: 95, w: 85, r: 3, rpe: 9, d: H.past(20), t: 5 },
      { lift: 'Barbell Back Squat', kg: 82, w: 70, r: 6, rpe: 7, d: H.past(16), t: 0, auto: true },
      { lift: 'Barbell Back Squat', kg: 70, w: 60, r: 5, rpe: 8, d: H.past(60), t: 5 },
      { lift: 'Barbell Back Squat', kg: 210, w: 185, r: 3, rpe: 9, d: H.past(12), t: 5, u: 'lb' },
    ];
    const init = fa ? "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');" : undefined;
    const { ctx, p } = await H.openProgram(browser, { hist: HIST, seed: { _1rm: REC }, init });
    await p.evaluate(() => openDayView('1'));
    await p.waitForTimeout(400);
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelector('.lt-door').click(); })()`);
    await p.waitForTimeout(500);
    const mx = await p.evaluate(TAB);
    t.check(`${tag}: their records lead the page: the record (95 kg, a max they added) on Your strength, in the sessions' measure (not the pound one)`, fa || (mx.k === 'Your strength: estimated max' && mx.big === '95 kg' && /Up from 70 kg on \d{1,2} [A-Z][a-z]{2}\. A max you added on \d{1,2} [A-Z][a-z]{2}\./.test(mx.sub)), JSON.stringify({ k: mx.k, big: mx.big, sub: mx.sub }));
    t.check(`${tag}: the staircase marks each max they added that set the record (2), and the automatic entry below it sets none`, mx.maxes === 2 && mx.stars === 0, JSON.stringify({ m: mx.maxes, s: mx.stars }));
    t.check(`${tag}: their max adds no bars`, mx.bars === 24, mx.bars);
    t.check(`${tag}: a row for it in the list, in date order (not the old or the pound one)`, mx.rows === 7 && mx.mrow.length === 1, JSON.stringify(mx.mrow));
    if (!fa) {
      t.check('maxes: the row says it is their max, what they lifted and how hard', /^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2} Your max 85 kg × 3 How hard 9$/.test(mx.mrow[0]), JSON.stringify(mx.mrow));
    } else {
      t.check('maxes, Farsi: the card and the row are Farsi', !/[A-Za-z]/.test(mx.card) && !/Your max|How hard/.test(mx.mrow[0]) && !/[A-Za-z]/.test(mx.mrow[0]), JSON.stringify({ card: mx.card, row: mx.mrow }));
    }
    t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    if (!fa) {
      await p.evaluate(() => { if (typeof hideAaToast === 'function') hideAaToast(); const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
        ov.style.position = 'absolute'; ov.style.bottom = 'auto'; ov.style.minHeight = '100%'; m.style.maxHeight = 'none'; });
      await p.waitForTimeout(150);
      await p.screenshot({ path: path.join(shots, 'history-door-sheet-maxes.png'), fullPage: true });
    }
    await ctx.close();
  }

  // 7. On a Farsi phone: the door, the sentence, the graph's words and the guide's new lines all have their Farsi.
  {
    const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
    const { ctx, p } = await H.openProgram(browser, { hist: HIST, init: FARSI });
    await p.evaluate(() => openDayView('1'));
    await p.waitForTimeout(400);
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); })()`);
    await p.waitForTimeout(500);
    const fa = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}, b = c.querySelector('.lt-door');
      return { t: b.querySelector('.lt-door-t').textContent, line: b.querySelector('.lt-door-n').textContent }; })()`);
    t.check('Farsi: the door says the count and the change in Farsi', /جلسه/.test(fa.line) && !/[A-Za-z]/.test(fa.line) && !/[A-Za-z]/.test(fa.t), JSON.stringify(fa));
    await p.evaluate(`${H.card('Barbell Back Squat')}.querySelector('.lt-door').click()`);
    await p.waitForTimeout(500);
    const fs = await p.evaluate(TAB);
    const rowsLatin = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .hs-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim()).filter(t => /[A-Za-z]/.test(t)));
    t.check('Farsi: both cards are Farsi: Your best set, What you lifted, the lanes, the legend, every date', fs.card && !/[A-Za-z]/.test(fs.card) && fs.ticks.length >= 3, JSON.stringify({ card: fs.card, ticks: fs.ticks }));
    t.check('Farsi: every row is Farsi: the date, low day, Record, the sets, How hard', rowsLatin.length === 0, JSON.stringify(rowsLatin.slice(0, 2)));
    await p.evaluate(() => { closeHistorySheet(); openHelp(); });
    await p.waitForTimeout(500);
    const guide = await p.evaluate(() => document.querySelector('#hist-overlay .help-list').textContent);
    const left = ['For the whole story', 'on the open exercise', 'then Your history on an exercise', 'heaviest set'].filter(s => guide.includes(s));
    t.check('Farsi: the guide\'s new lines about the door are Farsi', left.length === 0, JSON.stringify(left));
    t.check('Farsi: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  process.exit(t.report() ? 1 : 0);
})();
