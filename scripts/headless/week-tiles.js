// Weeks on the road, the week sheet, Home's "Week N of M" (course move, step 2 part 2; Amir, 2026-12-03: "A, weeks on the road"):
//   node scripts/headless/week-tiles.js [--out <dir for screenshots>]
//
// In a WEEKLY programme (DATA_WEEKLY: any rx.weeks or day.weeks) Progress's road opens each dated cycle on one tile per week (done: green
// fill; this week: a 2 px clay ring; test: its caption in clay), a tap on a tile opens that week as a sheet (Amir's note signed, each day with
// its doses, what changed from the week before in green; read-only), and Home's This Week heading gets a "Week N of M" door to the same sheet.
// For every other programme none of it exists: the 1:1 guard. This checks, on the made-up fixture made weekly IN THE TEST:
//   · the tiles: count, states, the clay ring, a test caption, at 390, 375 and 320 px (one row of five at 320); a closed row opens on its fold;
//   · a tap opens the sheet (week 3's doses, the changed fields green, no ticks, no Start), the note and its signature where Amir wrote one and
//     no signature where he did not, an optional day says Optional, Back closes it; Home's line opens this week's, in a week with a note and one without;
//   · a programme with NO weekly fields has no tile, no Home line, and a Progress and Home byte for byte what the same app drew before this change
//     (the HEAD copy of program.html, served beside it);
//   · in Farsi the tiles read right to left, every numeral is Persian, the captions and Home's line are Farsi, and the sheet's text has no Latin digit.
// Serve the repo first (python -m http.server 8797 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = require('./lib');

const DAY = 86400000;
const loc = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
const find = (P, name) => { for (const d of P.workouts.days) for (const b of d.blocks) for (const e of b.exercises) if (e.name === name) return e; };

// The fixture, weekly. The current cycle (index 1, five weeks) started `daysAgo` days ago: 10 days ago is week 2.
//   · the squat changes in weeks 2, 3 and 4 (week 3: 2 × 5 at effort 8); Day 1 is a different day in week 5, a test day (same id)
//   · a note on week 2 (titled, with a Farsi twin), none on week 3; Day 2 is optional
//   · the done cycle (0) carries days of its own, and so does the next (2), whose week 3 holds a lift flagged "test"
function weekly(daysAgo, fa) {
  const P = H.fixture();
  const s = new Date(); s.setHours(12, 0, 0, 0);
  const start = s.getTime() - daysAgo * DAY;
  P.cycles[1].startDate = loc(start); P.cycles[1].endDate = loc(start + 34 * DAY);
  if (fa) P.athlete.lang = 'fa';
  find(P, 'Barbell Back Squat').rx.weeks = { 2: { rpe: 6 }, 3: { sets: 2, reps: 5, rpe: 8 }, 4: { sets: 2, reps: 5, rpe: 8, rest: 180 } };
  P.workouts.days[1].optional = true;
  const d1 = P.workouts.days[0], v5 = JSON.parse(JSON.stringify(d1));
  d1.weeks = [1, 2, 3, 4]; v5.weeks = [5]; v5.test = true; v5.focusTag = 'Retest Day';
  P.workouts.days.splice(1, 0, v5);
  P.cycles[1].weekNotes = { '2': { title: 'Heavier week', text: 'The squat gets heavier now. Keep two reps in the tank.', title_fa: 'هفتهٔ سنگین‌تر', text_fa: 'حالا اسکوات سنگین‌تر می‌شه. دو تکرار ته‌مونده نگه دارید.' } };
  P.programHistory = [{ id: 'arch1' }];   // so the done cycle before this one has its archive door
  const mk = tag => [{ id: 1, focusTag: tag, blocks: [{ title: 'Strength', exercises: [{ name: 'Barbell Back Squat', exId: 'barbell-back-squat', type: 'standard', rx: { sets: 3, reps: 5, rpe: 7 } }] }] }];
  P.cycles[0].days = mk('Old Day');
  P.cycles[2].days = mk('Next Day');
  P.cycles[2].days[0].blocks[0].exercises[0].rx.weeks = { 3: { reps: 3 } };
  P.cycles[2].days[0].blocks[0].exercises[0].test = true;
  P.cycles[2].days[0].weeks = [3];
  P.cycles[2].days.push(Object.assign(JSON.parse(JSON.stringify(P.cycles[2].days[0])), { weeks: [1, 2, 4, 5] }));
  P.cycles[2].days[1].blocks[0].exercises[0].test = false;
  return P;
}

const roadTiles = `(() => {
  const row = document.querySelector('#road-wrap .rd-card.is-now'); { const b = row.querySelector('.rd-more'); if (b.getAttribute('aria-expanded') !== 'true') b.click(); }
  const t = [...row.querySelectorAll('.wk-tile')];
  const cs = e => getComputedStyle(e);
  return { n: t.length, cls: t.map(e => e.className.replace('wk-tile', '').trim()), cap: t.map(e => e.querySelector('small').textContent), num: t.map(e => e.querySelector('b').textContent),
    ring: t.map(e => cs(e).borderTopWidth + ' ' + cs(e).borderTopColor), h: t.map(e => Math.round(e.getBoundingClientRect().height)),
    tops: t.map(e => Math.round(e.getBoundingClientRect().top)), lefts: t.map(e => Math.round(e.getBoundingClientRect().left)),
    clipped: t.filter(e => e.scrollWidth > e.clientWidth + 1).length, wide: document.documentElement.scrollWidth > innerWidth + 1,
    dir: cs(row.querySelector('.wk-tiles')).direction, text: row.querySelector('.wk-tiles').textContent,
    capColor: t.map(e => cs(e.querySelector('small')).color), bg: t.map(e => cs(e).backgroundColor) };
})()`;
const sheetRead = `(() => {
  const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
  return { open: ov.classList.contains('visible'), ax: m.classList.contains('ax-sheet'), eyebrow: (m.querySelector('.ax-eyebrow') || {}).textContent || '', name: (m.querySelector('.ax-name') || {}).textContent || '',
    say: (m.querySelector('.ax-say') || {}).textContent || '', sig: !!m.querySelector('.ax-sig .wn-sig'), days: [...m.querySelectorAll('.wk-dn')].map(e => e.textContent),
    rows: [...m.querySelectorAll('.wk-ex')].map(e => ({ n: (e.querySelector('.wk-xn') || {}).textContent, d: (e.querySelector('.wk-xd') || {}).textContent || '', up: [...e.querySelectorAll('.wk-up')].map(u => u.textContent) })),
    interactive: m.querySelectorAll('input, [onclick*="startSession"], .set-circle, .start-btn').length, bar: !!m.querySelector(':scope > .sheet-bar .sheet-close'),
    upColor: (m.querySelector('.wk-up') ? getComputedStyle(m.querySelector('.wk-up')).color : ''), text: m.textContent };
})()`;
const back = async p => { await p.evaluate(() => history.back()); await p.waitForTimeout(500); };
const isOpen = p => p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible'));

(async () => {
  const C = H.checker(), out = H.outDir();
  const shots = [];
  const browser = await H.launch();
  const lib = { library: H.library() };

  // ── 1. A weekly programme, English, week 2 of 5 ──────────────────────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: weekly(10), stub: lib });
    await p.evaluate(() => goTo('plan'));
    await p.waitForTimeout(500);
    const t = await p.evaluate(roadTiles);
    C.check('a weekly programme: DATA_WEEKLY', await p.evaluate(() => DATA_WEEKLY === true), '');
    C.check('the Now row opens on 5 tiles, numbered 1 to 5', t.n === 5 && t.num.join() === '1,2,3,4,5', JSON.stringify([t.n, t.num]));
    C.check('week 1 done, week 2 this week, 3 and 4 plain, 5 a test week', JSON.stringify(t.cls) === JSON.stringify(['is-done', 'is-now', '', '', 'is-test']), JSON.stringify(t.cls));
    C.check('captions: done, now, week, week, test', t.cap.join() === 'done,now,week,week,test', t.cap.join());
    C.check('this week wears a 2 px clay ring (#C7552F)', t.ring[1] === '2px rgb(199, 85, 47)', t.ring[1]);
    C.check('no other tile has the clay ring', [0, 2, 3, 4].every(i => !/199, 85, 47/.test(t.ring[i])), JSON.stringify(t.ring));
    C.check('a done tile is green with a white numeral and a mint caption', t.bg[0] === 'rgb(14, 74, 54)' && t.capColor[0] === 'rgb(109, 190, 149)', JSON.stringify([t.bg[0], t.capColor[0]]));
    C.check('the test caption is clay ink, even inside Progress', t.capColor[4] === 'rgb(181, 70, 31)', t.capColor[4]);
    C.check('each tile is 52 px tall', t.h.every(x => x === 52), JSON.stringify(t.h));
    C.check('every numeral a tile says is Latin in English', /^1done2now3week4week5test$/.test(t.text.replace(/Week\s*/g, '')), t.text);
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now .wk-tiles').scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, 'week-tiles-road.png') }); shots.push(path.join(out, 'week-tiles-road.png'));

    // the other rows open on their fold: Done (cycle 1), Up next (cycle 3) and Locked have tiles too
    const others = await p.evaluate(() => {
      const r = {};
      document.querySelectorAll('#road-wrap .rd-card').forEach(row => {
        const hd = row.querySelector('.rd-more'); if (hd.getAttribute('aria-expanded') !== 'true') hd.click();
        r[String(+row.dataset.i + 1)] = { cls: row.className.replace(/rd-card|is-open/g, '').trim(), n: row.querySelectorAll('.wk-tile').length, done: row.querySelectorAll('.wk-tile.is-done').length, now: row.querySelectorAll('.wk-tile.is-now').length,
          test: [...row.querySelectorAll('.wk-tile.is-test')].map(e => e.dataset.wk).join(), arch: row.querySelectorAll('.road-arch').length };
      });
      return r;
    });
    C.check('a Done cycle: 5 tiles, all done, no ring', others[1].n === 5 && others[1].done === 5 && others[1].now === 0, JSON.stringify(others[1]));
    C.check('its archive door moved inside the fold', others[1].arch === 1, JSON.stringify(others[1]));
    C.check('the Up next cycle: 5 plain tiles and week 3 (a lift flagged test) says test', others[3].n === 5 && others[3].done === 0 && others[3].now === 0 && others[3].test === '3', JSON.stringify(others[3]));

    for (const w of [390, 375, 360, 320]) {
      await p.setViewportSize({ width: w, height: 844 });
      await p.waitForTimeout(300);
      const q = await p.evaluate(roadTiles);
      C.check(`${w} px: the five tiles are one row`, new Set(q.tops).size === 1 && q.n === 5, JSON.stringify(q.tops));
      C.check(`${w} px: nothing clipped, no sideways scroll`, q.clipped === 0 && !q.wide, JSON.stringify([q.clipped, q.wide]));
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(300);

    // a tap on week 3: the sheet
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now .wk-tile[data-wk="3"]').click());
    await p.waitForTimeout(500);
    const s3 = await p.evaluate(sheetRead);
    C.check('a tap opens the sheet in the About sheet\'s frame, with its one top row', s3.open && s3.ax && s3.bar, JSON.stringify([s3.open, s3.ax, s3.bar]));
    C.check('the green top: ● Week 3 · the cycle, and the cycle\'s name as the title (no note for week 3)', /Week 3\s*·\s*Load & Build/.test(s3.eyebrow) && s3.name === 'Load & Build', s3.eyebrow + ' | ' + s3.name);
    C.check('no note for week 3: no signature line, no quote', !s3.sig && s3.say === '', JSON.stringify([s3.sig, s3.say]));
    C.check('week 3\'s days: Day 1 (not the week-5 retest) and Day 2, which says Optional', s3.days.join('|') === 'Acceleration & Squat Strength|Upper Body & Shoulder ArmourOptional', s3.days.join('|'));
    const sq3 = s3.rows.find(r => r.n === 'Barbell Back Squat');
    C.check('week 3\'s squat: 2 × 5 · Effort 8/10 · Down 3 s · pause 1 s, from the card\'s own line', sq3 && /^2 × 5\s*·\s*Effort 8\/10\s*·\s*Down 3 s/.test(sq3.d), sq3 && sq3.d);
    C.check('what changed from week 2 is green: the sets × reps and the effort, not the tempo', sq3 && sq3.up.join('|') === '2 × 5|Effort 8/10', sq3 && JSON.stringify(sq3.up));
    C.check('the green is --green-ink', s3.upColor === 'rgb(14, 74, 54)', s3.upColor);
    const sp3 = s3.rows.find(r => r.n === 'Dumbbell Bulgarian Split Squat');
    C.check('a lift that did not change has nothing green', sp3 && sp3.up.length === 0, JSON.stringify(sp3));
    C.check('read-only: no box, no tick, no Start', s3.interactive === 0, String(s3.interactive));
    await back(p);
    C.check('Back closes the sheet', !(await isOpen(p)), '');

    // week 2 has a note; week 1 compares with nothing; week 5 is the retest day; the next cycle's week 3 is read from its own days
    await p.evaluate(() => openWeekSheet(1, 2)); await p.waitForTimeout(400);
    const s2 = await p.evaluate(sheetRead);
    C.check('week 2: the note\'s title and words, signed with his signature', s2.name === 'Heavier week' && /heavier now/.test(s2.say) && s2.sig, JSON.stringify([s2.name, s2.say, s2.sig]));
    await p.screenshot({ path: path.join(out, 'week-tiles-sheet.png') }); shots.push(path.join(out, 'week-tiles-sheet.png'));
    const sq2 = s2.rows.find(r => r.n === 'Barbell Back Squat');
    C.check('week 2: only the effort changed from week 1', sq2 && sq2.up.join('|') === 'Effort 6/10', sq2 && JSON.stringify(sq2.up));
    await back(p);
    await p.evaluate(() => openWeekSheet(1, 1)); await p.waitForTimeout(400);
    const s1 = await p.evaluate(sheetRead);
    C.check('week 1: nothing is compared, nothing green', s1.rows.every(r => r.up.length === 0), JSON.stringify(s1.rows.map(r => r.up)));
    await back(p);
    await p.evaluate(() => openWeekSheet(1, 5)); await p.waitForTimeout(400);
    const s5 = await p.evaluate(sheetRead);
    C.check('week 5 is the retest day, the same slot', s5.days.join('|').startsWith('Retest Day'), s5.days.join('|'));
    await back(p);
    await p.evaluate(() => openWeekSheet(2, 3)); await p.waitForTimeout(400);
    const n3 = await p.evaluate(sheetRead);
    const nsq = n3.rows.find(r => r.n === 'Barbell Back Squat');
    C.check('the next cycle\'s week 3 comes from its own days (3 reps, the one marked green, no earlier week-3 compare crash)', n3.days.join('|') === 'Next Day' && nsq && /3 × 3|× 3/.test(nsq.d) && nsq.up.length >= 1, JSON.stringify([n3.days, nsq]));
    await p.evaluate(() => closeHistorySheet());
    // a cycle with no days of its own: only the note (here none is written, so only the title)
    await p.evaluate(() => { DATA_SRC.cycles[0].days = null; _wkMemo = { src: null, map: {} }; openWeekSheet(0, 1); }); await p.waitForTimeout(400);
    const n0 = await p.evaluate(sheetRead);
    C.check('weekPlanOf null: the sheet draws the green top and no days', n0.open && n0.days.length === 0 && /Week 1/.test(n0.eyebrow), JSON.stringify([n0.open, n0.days, n0.eyebrow]));
    await p.evaluate(() => closeHistorySheet());

    // Home: Week 2 of 5, in the note's kicker (week 2 has a note)
    await p.evaluate(() => goTo('home')); await p.waitForTimeout(300);
    const h2 = await p.evaluate(() => { const b = document.getElementById('home-week-door'); const r = b.getBoundingClientRect(); const k = b.closest('.hm-wk'); return { t: b.textContent.trim(), h: Math.round(r.height), w: Math.round(r.width), kick: !!k, sum: document.getElementById('home-week-sum').textContent }; });
    C.check('Home (a week with a note): "Week 2 of 5" beside the week count, a 44 px target', /^Week 2 of 5\s*›$/.test(h2.t) && h2.h >= 44 && h2.kick, JSON.stringify(h2));
    C.check('...and the count beside it is as it was', /done|this week/i.test(h2.sum), h2.sum);
    await p.click('#home-week-door'); await p.waitForTimeout(400);
    const hs = await p.evaluate(sheetRead);
    C.check('Home\'s line opens this week\'s sheet', hs.open && /Week 2/.test(hs.eyebrow) && hs.name === 'Heavier week', JSON.stringify([hs.open, hs.eyebrow, hs.name]));
    await back(p);
    C.check('Back closes it', !(await isOpen(p)), '');
    C.check('no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // ── 2. Week 3 (no note): Home's line sits in the plain heading ──────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: weekly(15), stub: lib });
    const h3 = await p.evaluate(() => { const b = document.getElementById('home-week-door'); return b ? { t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height), inHead: !!b.closest('.hm-wk'), title: !!document.querySelector('.hm-week') } : null; });
    C.check('Home (a week with no note): "Week 3 of 5" beside the This Week heading', h3 && /^Week 3 of 5\s*›$/.test(h3.t) && h3.inHead && h3.h >= 44, JSON.stringify(h3));
    await p.click('#home-week-door'); await p.waitForTimeout(400);
    const hs = await p.evaluate(sheetRead);
    C.check('it opens week 3', hs.open && /Week 3/.test(hs.eyebrow), hs.eyebrow);
    await ctx.close();
  }

  // ── 3. The 1:1 guard: no weekly field, no tile, no door, and Progress and Home as they were ─────────────────────────────
  {
    const P = H.fixture();   // dated, the current cycle in week 2; none of rx.weeks / day.weeks
    const grab = async (page, base) => {
      await page.goto(base + '/program.html', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
      await page.waitForTimeout(400);
      return page.evaluate(() => { goTo('plan'); const road = document.getElementById('road-wrap').innerHTML; const plan = document.getElementById('screen-plan').innerHTML; goTo('home'); return { weekly: DATA_WEEKLY, road, plan, home: document.getElementById('screen-home').innerHTML, wk: document.documentElement.outerHTML.includes('wk-tile"') || !!document.querySelector('.wk-tile, #home-week-door') }; });
    };
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: P, stub: lib });
    const now = await grab(p, H.BASE);
    C.check('a 1:1 programme: not weekly, no tile and no Home line anywhere', now.weekly === false && now.wk === false, JSON.stringify([now.weekly, now.wk]));
    C.check('its road rows are as before (no .wk- class in the road)', !/wk-/.test(now.road), '');
    // the same app before this change: HEAD's program.html, served beside the working one
    let head = null;
    try {
      const root = path.join(__dirname, '..', '..'), tmp = path.join(root, 'program-head-compare.html');
      fs.writeFileSync(tmp, cp.execFileSync('git', ['show', 'HEAD:program.html'], { cwd: root, maxBuffer: 1 << 28 }));
      try {
        const q = await ctx.newPage(); q.errs = [];
        q.on('pageerror', e => q.errs.push(String(e.message || e)));
        await q.goto(H.BASE + '/robots.txt');
        const dumped = await (async () => {
          await q.goto(H.BASE + '/program-head-compare.html', { waitUntil: 'domcontentloaded' });
          await q.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
          await q.waitForTimeout(400);
          return q.evaluate(() => { goTo('plan'); const road = document.getElementById('road-wrap').innerHTML; const plan = document.getElementById('screen-plan').innerHTML; goTo('home'); return { road, plan, home: document.getElementById('screen-home').innerHTML }; });
        })();
        head = dumped;
      } finally { fs.unlinkSync(tmp); }
    } catch (e) { head = { err: String(e) }; }
    if (head && head.err) C.check('the HEAD copy of program.html could be compared', false, head.err);
    else {
      const eq = (a, b) => a === b;
      const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i + ': ' + JSON.stringify(a.slice(Math.max(0, i - 60), i + 80)) + ' vs ' + JSON.stringify(b.slice(Math.max(0, i - 60), i + 80)); };
      // stage 4 redrew Progress itself, so it can no longer equal HEAD's; what must still hold is that a 1:1 programme gets no weekly piece on it (checked above: no .wk- in the road)
      C.check('Progress (redesigned, stage 4) draws no weekly piece for a 1:1 programme', !/wk-|Weeks<\/h3>/.test(now.plan), '');
      C.check('the whole Home screen is byte for byte what HEAD draws', eq(now.home, head.home), eq(now.home, head.home) ? '' : firstDiff(now.home, head.home));
    }
    C.check('no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // ── 4. Farsi ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: weekly(10, true), stub: lib, init: FARSI });
    C.check('the app is in Farsi', await p.evaluate(() => !!(window.AAI18N && AAI18N.fa)), '');
    await p.evaluate(() => goTo('plan')); await p.waitForTimeout(600);
    const t = await p.evaluate(roadTiles);
    const latin = s => /[0-9]/.test(s);
    C.check('the tile row runs right to left (week 1 is the rightmost)', t.dir === 'rtl' && t.lefts[0] > t.lefts[4], JSON.stringify([t.dir, t.lefts]));
    C.check('every numeral on a tile is Persian', !latin(t.text) && t.num.join() === '۱,۲,۳,۴,۵', t.num.join() + ' / ' + t.text);
    C.check('the captions are Farsi: انجام شد, الان, هفته, آزمون', t.cap.join() === 'انجام شد,الان,هفته,هفته,آزمون', t.cap.join());
    C.check('the ring and the fit are the same in Farsi', t.ring[1] === '2px rgb(199, 85, 47)' && t.clipped === 0 && !t.wide, JSON.stringify([t.ring[1], t.clipped, t.wide]));
    await p.setViewportSize({ width: 320, height: 800 }); await p.waitForTimeout(300);
    const q = await p.evaluate(roadTiles);
    C.check('320 px in Farsi: one row of five, nothing clipped', new Set(q.tops).size === 1 && q.clipped === 0 && !q.wide, JSON.stringify([q.tops, q.clipped, q.wide]));
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
    await p.evaluate(() => openWeekSheet(1, 3)); await p.waitForTimeout(500);
    const s = await p.evaluate(sheetRead);
    const prose = s.text.replace(/Barbell Back Squat|Dumbbell Bulgarian Split Squat|Half Kneeling Pallof Press|Rowing|Acceleration & Squat Strength|Upper Body & Shoulder Armour|Load & Build/g, '');
    C.check('the sheet\'s eyebrow reads هفتهٔ ۳, the title stays English (the cycle\'s name)', /هفتهٔ ۳/.test(s.eyebrow) && s.name === 'Load & Build', s.eyebrow + ' | ' + s.name);
    C.check('the sheet has no Latin digit outside names', !latin(prose), (prose.match(/.{0,20}[0-9].{0,20}/) || [''])[0]);
    C.check('"Optional" is Farsi on the optional day', /اختیاری/.test(s.text), '');
    await p.evaluate(() => openWeekSheet(1, 2)); await p.waitForTimeout(400);
    const s2 = await p.evaluate(sheetRead);
    C.check('week 2\'s note comes in Farsi (its twin), signed', /سنگین/.test(s2.name) && /اسکوات/.test(s2.say) && s2.sig, JSON.stringify([s2.name, s2.say, s2.sig]));
    await p.evaluate(() => closeHistorySheet());
    await p.evaluate(() => goTo('home')); await p.waitForTimeout(400);
    const door = await p.evaluate(() => { const b = document.getElementById('home-week-door'); return b ? b.textContent.replace(/\s+/g, ' ').trim() : null; });
    C.check('Home\'s line reads هفتهٔ ۲ از ۵', door && /هفتهٔ ۲ از ۵/.test(door) && !/[0-9]/.test(door), door);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({ path: path.join(out, 'week-tiles-home-fa.png') }); shots.push(path.join(out, 'week-tiles-home-fa.png'));
    const miss = await p.evaluate(() => (window.AAI18N && AAI18N.missing ? [].concat(AAI18N.missing).filter(x => /^(week|test|done|now|this week|Cycle archive|What you logged|Week \d+ of \d+|\d+ rounds?|Optional)$/i.test(String(x))) : []));
    C.check('none of the new words is reported missing', miss.length === 0, JSON.stringify(miss));
    C.check('no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  await browser.close();
  console.log('screenshots:\n' + shots.join('\n'));
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
