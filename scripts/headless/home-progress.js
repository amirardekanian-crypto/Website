// Home and Progress in the Centre Court look (Amir, 2026-10-12): the tab bar (Home · Progress · Library · Coach), Progress (header, This cycle
// card, Your numbers, the Game Plan), Home (This Week, Next up as one card, the other days as rows, the habits door row), the one door-row look,
// the one gutter, the account button that scrolls away with its screen, and Records and Body weight going back to Progress. Serve the repo first
// (python -m http.server 8765 --bind 127.0.0.1, see lib.js), then: node scripts/headless/home-progress.js [--out <dir>]
// Career Mode round 5 (the light screens): "Records and body" is a title only when the career is on (Your numbers, Your moments, Records and body, Game Plan,
// in that order; without the career the two rows sit straight under Your numbers), the Career row carries Hold Serve's line, and the Daily habits row goes
// once the habits card says it is ready (paintHabitsCard()).
'use strict';
const path = require('path');
const fs = require('fs');
const H = require('./lib');
const R = require('./career');

const DAY = 86400000;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');   // the LOCAL calendar day
const day = n => ymd(new Date(Date.now() - n * DAY));

// The longest day name the demo programme has: the Next up card must never clip it.
const LONG = 'Change of Direction & Rotational Power';
function prog(title) {
  const P = H.fixture();
  if (title) P.workouts.days[0].title = title;
  return P;
}
// A record (a squat, three sessions apart) and four body weights: Progress's two number rows with data.
const SEED_NUMBERS = {
  _1rm: [
    { lift: 'Barbell Back Squat', kg: 92, w: '75', r: '6', rpe: 7, d: day(24), t: Date.now() - 24 * DAY },
    { lift: 'Barbell Back Squat', kg: 98, w: '80', r: '6', rpe: 7, d: day(10), t: Date.now() - 10 * DAY },
    { lift: 'Barbell Back Squat', kg: 104, w: '85', r: '6', rpe: 7, d: day(2), t: 0, auto: true },   // filed by the app from a session: a personal record, so New (records Phase 0: a max typed in is never New)
  ],
  _hab_wt: { [day(33)]: { kg: 81.4, t: 1 }, [day(18)]: { kg: 80.6, t: 2 }, [day(7)]: { kg: 80.1, t: 3 }, [day(1)]: { kg: 79.8, t: 4 } },
};
// AA Proof's snapshot for Home's habits row (it publishes it at every render).

// Every text node the active screen draws, as a client rect, against the account button's.
const OVERLAP = `(() => {
  const b = document.getElementById('global-account'), r = b.getBoundingClientRect();
  if (!r.width) return { hidden: true, hits: [] };
  const hits = [], tw = document.createTreeWalker(document.querySelector('.screen.active'), NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.textContent.trim() || !n.parentElement) continue;
    const cs = getComputedStyle(n.parentElement);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const q of range.getClientRects()) {
      if (q.width < 1 || q.height < 1) continue;
      if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) hits.push(n.textContent.trim().slice(0, 28));
    }
  }
  return { hidden: false, hits, rect: [r.left, r.top, r.right, r.bottom].map(Math.round) };
})()`;

const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const active = p => p.evaluate(() => document.querySelector('.screen.active').id);
const lit = p => p.evaluate(() => [...document.querySelectorAll('#global-tabs .nav-item.active')].map(n => n.dataset.tab).join());

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const shot = (p, name) => p.screenshot({ path: path.join(shots, name + '.png'), fullPage: true });

  // ── 1. (stage 4) Progress: the title, the road, Your numbers, then More (Personal records, Body weight); the Progress tab is lit. (Replaces the This cycle card / Game Plan
  //      order checks of 2026-10-12, sections 1 and 1b: those pieces are gone, the road and the goal card replaced them.) ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
    await p.evaluate("goTo('plan')"); await H.settle(p);
    const o = await p.evaluate(() => { const top = s => { const e = document.querySelector(s); return e && !e.hidden && e.getBoundingClientRect().height > 0 ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
      return { title: top('#screen-plan .pg-title'), seg: top('#pg-seg'), pf: top('#pf-wrap .pf-card'), sb: top('#sb-wrap .sb-card'), trend: top('#trend-wrap .im-card'), weeks: top('#fw-title'), recs: top('#ceiling-row-wrap .tw'), weight: top('#weight-row-wrap .tw'), road: top('#road-wrap .yp-road') }; });
    t.check('Progress (Results as a scoreboard, 2026-12-11): the title, the switch, the athlete card (if any), Milestones, Training improvements (if any), Your weeks (if drawn), then the tools Body weight and Personal records, in that order; the road waits in Your plan (order 2026-12-14, Results redesigned)',
      o.title != null && o.seg > o.title && (o.pf == null || (o.pf > o.seg && o.sb > o.pf)) && o.sb > o.seg && (o.trend == null || o.trend > o.sb) && (o.weeks == null || (o.weeks > o.sb && o.weight > o.weeks))
      && o.weight > o.sb && o.recs > o.weight && o.road == null, JSON.stringify(o));   // Your weeks draws with its server answer
    t.check('Progress: the Progress tab is the lit one', /plan|progress/i.test(await lit(p)), await lit(p));
    t.check('no page errors (Progress)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }


  // ── 2. Home: no cycle card, no Records or Body weight row, one Next up card, the rest as rows, the in-app guide ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
    const h = await p.evaluate(() => {
      const home = document.getElementById('home-overview');
      const hero = [...home.querySelectorAll('.hm-next')];
      const rows = [...home.querySelectorAll('.dc-row')];
      return { cyc: !!home.querySelector('.cyc-card, .home-cyc'), ids: ['home-ceiling-wrap', 'home-weight-wrap', 'home-cycle-wrap'].filter(i => document.getElementById(i)),
        hrows: [...home.querySelectorAll('.hrow')].map(r => r.querySelector('.hrow-l').textContent.trim()),
        text: /personal records|body weight/i.test(home.innerText),
        cards: hero.length, hero: hero[0] && { cls: hero[0].className, role: hero[0].getAttribute('role'), tab: hero[0].getAttribute('tabindex'), dc: hero[0].dataset.dc, click: hero[0].getAttribute('onclick') },
        rows: rows.map(r => ({ dl: r.dataset.dl, dc: r.dataset.dc || null, label: r.getAttribute('aria-label'), done: r.classList.contains('is-done'), role: r.getAttribute('role') })),
        list: !!home.querySelector('.hm-days'), days: DATA.workouts.days.length,
        order: [...home.children].map(c => c.id || c.className).join(' | ') };
    });
    t.check('Home: no This cycle card, no small cycle line', !h.cyc, JSON.stringify(h.ids));
    t.check('Home: no Records or Body weight row (they are on Progress), no Daily habits row (it is Today\u2019s card), and none of the old wrappers',
      h.hrows.length === 0 && !h.text && h.ids.length === 0, JSON.stringify([h.hrows, h.text, h.ids]));
    t.check('Home: exactly one Next up card (.hm-next.dc-hero, data-dc, role button)',
      h.cards === 1 && /\bdc-hero\b/.test(h.hero.cls) && h.hero.role === 'button' && h.hero.tab === '0' && !!h.hero.dc && h.hero.click === `openDayView('${h.hero.dc}')`, JSON.stringify(h.hero));
    t.check('Home: every other day is a picture card (.dc-row) with data-dl and no data-dc, in the sideways row', h.list && h.rows.length === h.days - 1 && h.rows.every(r => r.dl && !r.dc && r.role === 'button' && r.dl !== h.hero.dc), JSON.stringify(h.rows));
    t.check('Home: the fixture has Day 1 done this week, so Next up is Day 2 and Day 1 is a done row', h.hero.dc === '2' && h.rows[0].dl === '1' && h.rows[0].done && /done this week/.test(h.rows[0].label), JSON.stringify([h.hero.dc, h.rows]));
    t.check('Home: order is the greeting, Next up, the week in one line, the other days, Amir\u2019s note, then Your day', /home-greeting-wrap.*home-offline.*home-unfinished-wrap.*home-next-wrap.*home-week-wrap.*home-sugg-wrap.*day-cards-wrap.*home-note-wrap.*home-today-wrap/.test(h.order), h.order);

    const g = await p.evaluate(() => {
      const gh = [...APP_GUIDE].find(c => c.title === 'Getting around'), st = [...APP_GUIDE].find(c => c.title === 'How your programme is structured'), rec = [...APP_GUIDE].find(c => /Personal records/i.test(c.title));
      const labels = (gh.body.match(/<li><strong>([^<]+)<\/strong>/g) || []).map(s => s.replace(/<[^>]+>/g, ''));
      return { labels, game: /<strong>Game Plan<\/strong> —/.test(gh.body), progress: /Progress<\/strong> is how it is going/.test(gh.body), home: /Home<\/strong> is your week/.test(gh.body),
        struct: /Game Plan<\/strong> explains/.test(st.body), structOk: /on <strong>Progress<\/strong>, in the Game Plan/.test(st.body) && /Tap <strong>Why this cycle matters<\/strong> for the rest of the note and <strong>Expected outcomes<\/strong>/.test(st.body), rec: /^<p>Every lift you train is a medal on Personal records, on Progress, newest first\./.test(rec.body) };
    });
    t.check('the guide, Getting around: the tabs in the new order and names, Game Plan no longer a tab', g.labels.join() === 'Home,Progress,Library,Coach' && !g.game && g.progress && g.home, JSON.stringify(g));
    t.check('the guide: "Why This Cycle Matters" is on Progress; Personal Records is opened from Progress', g.structOk && !g.struct && g.rec, JSON.stringify(g));
    t.check('no page errors (Home)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. the Next up card (redesign stage 2): its title is never clipped (320, 375, 390), its button is the round black play button, the card opens the day by touch and keyboard ──
  for (const w of [320, 375, 390]) {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(LONG), w, h: w === 320 ? 568 : 844, hist: [] });
    const c = await p.evaluate(() => {
      const hero = document.querySelector('.dc-hero'), body = hero.querySelector('.hm-nbody'), name = hero.querySelector('.day-card-name'), eb = hero.querySelector('.day-card-num');
      const hr = hero.getBoundingClientRect(), nr = name.getBoundingClientRect(), er = eb.getBoundingClientRect();
      const btn = hero.querySelector('.dc-go'), bs = getComputedStyle(btn), br = btn.getBoundingClientRect();
      return { name: name.textContent, eyebrow: eb.textContent.trim(), capScroll: body.scrollHeight, capClient: body.clientHeight, heroScroll: hero.scrollHeight, heroClient: hero.clientHeight,
        nameIn: nr.top >= hr.top && nr.bottom <= hr.bottom && nr.left >= hr.left && nr.right <= hr.right, eyebrowIn: er.top >= hr.top,
        nameSize: getComputedStyle(name).fontSize, sideScroll: name.scrollWidth - name.clientWidth,
        pic: (() => { const r = hero.querySelector('.hm-pic').getBoundingClientRect(); return Math.round(r.width / r.height * 10) / 10; })(),
        btn: { text: btn.textContent.replace(/\s+/g, ' ').trim(), label: btn.getAttribute('aria-label'), mark: !!btn.querySelector('svg.play-mk'), bg: bs.backgroundColor, h: Math.round(br.height), w: Math.round(br.width), tag: btn.tagName, radius: bs.borderRadius,
               clay: /199,\s*85,\s*47/.test(bs.backgroundImage + bs.backgroundColor + bs.borderColor) },
        corner: getComputedStyle(hero).borderRadius };
    });
    t.check(`Next up ${w}: the long day name is whole (the card shows everything it holds)`, c.capScroll <= c.capClient + 1 && c.heroScroll <= c.heroClient + 1 && c.nameIn && c.eyebrowIn && c.sideScroll <= 0, JSON.stringify(c));
    t.check(`Next up ${w}: "Day 1" over the name, the name at least 18 px`, c.eyebrow === 'Day 1' && c.name === LONG && parseFloat(c.nameSize) >= 18, JSON.stringify([c.eyebrow, c.nameSize]));
    t.check(`Next up ${w}: the 2:1 picture, then a round black play button (not clay), 48 px, "Open Day 1" for a screen reader, the drawn play mark`, !c.btn.clay && c.btn.bg === 'rgb(23, 23, 28)' && c.btn.h >= 48 && c.btn.w === c.btn.h && c.btn.tag === 'BUTTON' && c.btn.label === 'Open Day 1' && c.btn.mark && c.pic === 2, JSON.stringify([c.btn, c.pic]));
    t.check(`Next up ${w}: corners 20 px, no sideways scroll`, c.corner === '20px' && (await sideways(p)) <= 0, c.corner);
    t.check(`Next up ${w}: a day not done is a picture card in the sideways row, 240 px wide`, await p.evaluate(() => { const r = document.querySelector('.dc-row:not(.is-done)'); return !!r && Math.round(r.getBoundingClientRect().width) === 240; }));
    if (w === 320) await shot(p, 'next-up-long-name-320');
    t.check(`Next up ${w}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), hist: [] });
    await p.evaluate(() => { window.__opened = []; const o = window.openDayView; window.openDayView = id => { window.__opened.push(String(id)); return o(id); }; });
    // the card itself, by Enter and by Space, then the button inside it, by click and by Enter (once each, never twice)
    const count = () => p.evaluate(() => window.__opened.length);
    await p.focus('.dc-hero'); await p.keyboard.press('Enter');
    t.check('Next up: Enter on the card opens its day', (await count()) === 1 && (await p.evaluate(() => !document.getElementById('day-view').hidden)));
    await p.evaluate(() => { closeDayView(); window.__opened.length = 0; });
    await p.focus('.dc-hero'); await p.keyboard.press('Space');
    t.check('Next up: Space on the card opens its day', (await count()) === 1);
    await p.evaluate(() => { closeDayView(); window.__opened.length = 0; });
    await p.focus('.dc-go'); await p.keyboard.press('Enter');
    t.check('Next up: Enter on its button opens the day once, not twice', (await count()) === 1, await count());
    await p.evaluate(() => { closeDayView(); window.__opened.length = 0; });
    await p.click('.dc-row');
    t.check('a day row opens its day on a tap', (await count()) === 1, await count());
    await p.evaluate(() => { closeDayView(); window.__opened.length = 0; });
    await p.focus('.dc-row'); await p.keyboard.press('Enter');
    t.check('a day row opens its day on Enter', (await count()) === 1, await count());
    t.check('no page errors (keyboard)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. a day in progress is always Next up and Resumes; a finished week has rows only ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), hist: [] });
    await p.evaluate(() => { startTimerNow('2'); paintWeek(); });
    await H.until(p, () => (document.querySelector('.dc-hero .dc-clock') || {}).textContent);
    const s = await p.evaluate(() => {
      const hero = document.querySelector('.dc-hero'), clk = hero.querySelector('.dc-clock');
      return { dc: hero.dataset.dc, eyebrow: hero.querySelector('.day-card-num').textContent.trim(), line: hero.querySelector('.dc-prog').textContent.replace(/\s+/g, ' ').trim(), clock: clk && clk.textContent,
        btn: hero.querySelector('.dc-go').getAttribute('aria-label'), mark: !!hero.querySelector('.dc-go svg.play-mk'), cards: document.querySelectorAll('#home-overview .hm-next').length, suggested: document.querySelectorAll('.dc-hero.suggested').length,
        rows: [...document.querySelectorAll('.dc-row')].map(r => r.dataset.dl).join(), old: !!document.querySelector('.dc-resume, .dc-live') };
    });
    t.check('in progress: Next up is the day under way, says In progress, its sets and its clock, and Resumes',
      s.dc === '2' && s.eyebrow === 'Day 2' && /^\d+ of \d+ sets/.test(s.line) && /^\d+:\d\d/.test(s.clock) && s.btn === 'Resume' && s.mark && s.cards === 1 && s.suggested === 1 && s.rows === '1' && !s.old, JSON.stringify(s));
    await p.evaluate(() => startTimerNow('1'));
    await p.evaluate(() => paintWeek());
    const first = await p.evaluate(() => document.querySelector('.dc-hero').dataset.dc);
    t.check('in progress: two days under way, the first in day order is Next up and there is still exactly one card', first === '1' && (await p.evaluate(() => document.querySelectorAll('#home-overview .hm-next').length)) === 1, first);
    await shot(p, 'home-in-progress');
    await ctx.close();
  }
  {
    // every day done this week: rows only, solid numerals, no Next up and no week-done card without its library
    const all = [{ completed_on: day(1), day: '1', readiness: 4, log: [{ ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: '', sets: [{ w: '70', n: 6, r: '7', d: true }] }] },
                 { completed_on: day(0), day: '2', readiness: 4, log: [{ ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: '', sets: [{ w: '70', n: 6, r: '7', d: true }] }] }];
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), hist: all });
    const s = await p.evaluate(() => ({ hero: document.querySelectorAll('.dc-hero').length, cards: document.querySelectorAll('#home-overview .hm-next').length,
      rows: [...document.querySelectorAll('.dc-row')].map(r => r.classList.contains('is-done')).join(), st: [...document.querySelectorAll('.dc-st')].map(x => (x.querySelector('span') || x).textContent).join(),
      sum: (document.getElementById('home-week-sum') || {}).textContent, num: getComputedStyle(document.querySelector('.dc-row .dc-st')).color }));
    t.check('all done: no Next up, two done picture cards with a Done, the count says so', s.hero === 0 && s.cards === 0 && s.rows === 'true,true' && s.st === 'Done,Done' && /All 2/.test(s.sum || ''), JSON.stringify(s));
    t.check('all done: a done card carries its Done line in a kind colour', !!s.num && s.num !== 'rgb(0, 0, 0)', s.num);
    await shot(p, 'home-all-done');
    await ctx.close();
  }

  // ── 5. (stage 4) the door rows under More: Personal records and Body weight, one look with and without data (they sit in ONE white card, rows with a hairline) ──
  {
    const bare = await H.openProgram(browser, { prog: prog() });
        const a = await bare.p.evaluate(`(() => { goTo('plan'); const c = document.querySelector('#ceiling-row-wrap .tw'), w = document.querySelector('#weight-row-wrap .tw'); return { n: [!!c, !!w].join(), minH: [c, w].map(r => r && Math.round(r.getBoundingClientRect().height)).join() }; })()`);
    t.check('the tools (no data): Personal records and Body weight are both there, 64 px or taller', a.n === 'true,true' && a.minH.split(',').every(h => +h >= 64), JSON.stringify(a));
    await bare.ctx.close();
    const full = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
        const b = await full.p.evaluate(`(() => { goTo('plan'); const c = document.querySelector('#ceiling-row-wrap .tw'), w = document.querySelector('#weight-row-wrap .tw'), card = c, cc = getComputedStyle(card); return { card: [cc.backgroundColor, cc.borderTopLeftRadius].join('|'), minH: [c, w].map(r => r && Math.round(r.getBoundingClientRect().height)).join(), text: [c, w].map(r => r && r.innerText.replace(/\\s+/g, ' ').trim()) }; })()`);
    t.check('the tools (with data): each a white card with 24 px corners, 64 px or taller, each showing its number in its window', b.card === 'rgb(255, 255, 255)|24px' && b.minH.split(',').every(h => +h >= 64) && /^Personal records/.test(b.text[0]) && /104/.test(b.text[0]) && /^Body weight/.test(b.text[1]) && /79\.8/.test(b.text[1]), JSON.stringify(b));
    await full.ctx.close();
  }

  // ── 5b. TODAY: the day as one card (2026-10-19, direction B). AA Proof was retired into this app, so the Daily habits door row
  //        and the iframe of AA Proof under it are gone; the session and the habits are one list, logged here. ──
  {
    const CFG_ON = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
    // Redesign stage 2 (2026-12-08): Your day is a ring, a headline "N of M", a line, and the habits as tiles (.hm-tile.hb-wrap): the body of
    // a tile opens the habit's sheet (#hb-sheet, which holds the - / + row, the typed number and the meter), the corner button is a one-tap + or tick.
    // 2026-12-15 (the Habit tracker redesign): the ring says the Day score (.today-v is the number alone), the headline is "N points to go" / "Day counted" /
    // "Perfect day" (.today-s), the head line is "Today · Day score" or the day's date, and each tile's bar (.hm-pg i) says how far the habit got.
    const card = () => ({
      head: (document.querySelector('.today-card .yd-k') || {}).textContent || '',
      verdict: (document.querySelector('.today-card .today-v') || {}).textContent,
      said: (document.querySelector('.today-card .today-s') || {}).textContent,
      vcolor: (() => { const e = document.querySelector('.today-card .today-v'); return e ? getComputedStyle(e).color : ''; })(),
      tiles: [...document.querySelectorAll('.today-card .hm-tile.hb-wrap')].map(n => n.dataset.h),
      marks: [...document.querySelectorAll('.today-card .hm-tile.hb-wrap')].map(m => m.classList.contains('is-done')).join(),
      slip: (document.querySelector('.today-card .yd-slip') || {}).textContent || '',
      // THE RINGS (2026-12-12, Amir: the level ring went; each tile has its own ring, in proportion, whole when the habit is done)
      segs: document.querySelectorAll('.today-card .hm-tile.hb-wrap').length,
      on: [...document.querySelectorAll('.today-card .hm-pg i')].filter(i => i.style.width === '100%').length,
      part: [...document.querySelectorAll('.today-card .hm-pg i')].filter(i => parseInt(i.style.width) > 0 && parseInt(i.style.width) < 100).length,
      gone: !document.getElementById('home-habits-wrap') && !document.getElementById('home-proof-strip'),   // the row and the iframe both went with AA Proof
    });

    // Nobody has set the habits up: the first screen, which is the only place either app says what is tracked
    // before it starts scoring it.
    const fresh = await H.openProgram(browser, { prog: prog() });
    const start = await fresh.p.evaluate(() => ({
      head: (document.querySelector('.today-start .today-k') || {}).textContent,
      five: [...document.querySelectorAll('.today-start .hs-five b')].map(b => b.textContent),
      go: (document.querySelector('.today-start .hs-go') || {}).textContent,
      noRows: !document.querySelector('.today-card .hm-tile'),
    }));
    t.check('never set up: the first screen names the five and nothing is scored yet',
      start.head === 'The other 23 hours' && start.five.length === 5 && start.five[0] === 'Finish your session'
      && start.go === 'Start tracking' && start.noRows, JSON.stringify(start));
    await fresh.p.click('.hs-go');
    await H.until(fresh.p, () => document.querySelectorAll('.today-card .hm-tile.hb-wrap').length === 5);
    const after = await fresh.p.evaluate(card);
    t.check('Start tracking: the card is the five habits as tiles, and the state',
      after.head === 'Today · Day score' && after.tiles.length === 5 && after.verdict === '0' && after.said === '80 points to go' && after.gone, JSON.stringify(after));
    t.check('Start tracking: a tile per habit and no bar full or part way on any of them yet',
      after.segs === 5 && after.on === 0 && after.part === 0, JSON.stringify([after.segs, after.on, after.part]));
    t.check('the config it wrote is AA Proof\'s own key, so no history moves',
      await fresh.p.evaluate(() => !!JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_cfg') || '{}').onboarded));
    await fresh.ctx.close();

    // Logging: a tick, a +, and a number row. Every one of them writes <id>_hab_log and nothing else.
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: { _hab_cfg: CFG_ON } });

    // ── − and + on a counted habit (2026-10-20, Amir: "i need to have proper buttons to add to sleep and reduce it") ──
    // Before this there was a + and no way back but typing the number: four taps to undo one. Since stage 2 they live in the habit's sheet.
    const stepper = () => p.evaluate(() => {
      const row = id => { openHabSheet(id); return document.querySelector('#hb-sheet .hb-wrap[data-h="' + id + '"]'); };
      const of = id => { const r = row(id); const b = [...r.querySelectorAll('.hb-step')];
        return { now: (r.querySelector('.hb-now') || {}).textContent, off: b.map(x => x.disabled), n: b.length }; };
      return { sleep: of('sleep'), steps: of('steps'), session: (row('strength') || document.createElement('div')).querySelectorAll('.hb-step').length,
               val: id => 0, sleepV: AAHabits.valOf(AAHabits.AKEY(), 'sleep') };
    });
    const tap = (id, d) => p.evaluate(([i, dd]) => { openHabSheet(i); document.querySelector('#hb-sheet .hb-wrap[data-h="' + i + '"] .hb-step[data-d="' + dd + '"]').click(); }, [id, d]);
    const s0 = await stepper();
    t.check('every counted habit has a − and a +, with the number between them, and the session habit has neither',
      s0.sleep.n === 2 && s0.steps.n === 2 && s0.session === 0 && s0.sleep.now === '0' && s0.steps.now === '0', JSON.stringify(s0));   // nothing logged is a plain 0, sleep too (finish sweep, 2026-12-09: it read "0.0")
    t.check('nothing logged yet: the − is off, the + is on', JSON.stringify(s0.sleep.off) === '[true,false]', JSON.stringify(s0.sleep.off));
    await tap('sleep', '1'); await tap('sleep', '1');
    const up = await stepper();
    t.check('the + steps by the habit\'s own step, not by one (sleep: half an hour a tap)', up.sleepV === 1 && up.sleep.now === '1.0', JSON.stringify([up.sleepV, up.sleep.now]));
    await tap('sleep', '-1');
    const down = await stepper();
    t.check('the − takes the same step back off', down.sleepV === 0.5 && JSON.stringify(down.sleep.off) === '[false,false]', JSON.stringify([down.sleepV, down.sleep.off]));
    await tap('sleep', '-1');
    t.check('it stops at nothing, and says so', await p.evaluate(() => AAHabits.valOf(AAHabits.AKEY(), 'sleep')) === 0
      && (await stepper()).sleep.off[0] === true);
    // Holding it repeats, faster the longer it is held, and the XP pop adds the whole hold up instead of flashing every step.
    await p.evaluate(() => openHabSheet('steps'));
    const box = await p.evaluate(() => { const b = document.querySelector('#hb-sheet .hb-wrap[data-h="steps"] .hb-step[data-d="1"]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    // The hold is driven by the clock (HAB_HOLD_FIRST 420 ms, then faster to HAB_HOLD_MIN 70 ms): the 1.5 s hold IS the thing checked.
    await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up();
    const held = await p.evaluate(() => AAHabits.valOf(AAHabits.AKEY(), 'steps'));
    t.check('holding the + repeats: a second and a half of it is thousands of steps, not 500', held >= 2500, held);
    await p.waitForTimeout(250);   // three repeat intervals at full speed (70 ms): had the release not stopped it, the value would have moved
    t.check('the release stops it', held === (await p.evaluate(() => AAHabits.valOf(AAHabits.AKEY(), 'steps'))), held);
    // The daily cap (3 x the target) is the ceiling, and the + says so when it is reached.
    await p.evaluate(() => habSetVal('steps', 30000));
    const capped = await stepper();
    t.check('at the daily cap the + is off and the − is on', JSON.stringify(capped.steps.off) === '[false,true]', JSON.stringify(capped.steps.off));
    await p.evaluate(() => { habSetVal('steps', 0); habSetVal('sleep', 0); });

    // the tile's own corner + is a one tap bump of the habit's step, with no sheet in the way
    await p.evaluate(() => closeHistorySheet && closeHistorySheet());
    await p.evaluate(() => document.querySelector('.today-card .hm-tile[data-h="water"] .hm-plus').click());
    t.check('the corner + on a tile adds one step to that habit and opens nothing', await p.evaluate(() => AAHabits.valOf(AAHabits.AKEY(), 'water') === 1 && !document.getElementById('hist-overlay').classList.contains('visible')));
    await p.evaluate(() => { openHabSheet('sleep'); habTap('sleep'); });
    await H.until(p, () => document.getElementById('hab-num-sleep'), 1000);
    const numRow = await p.evaluate(() => { const i = document.getElementById('hab-num-sleep'); return i && { v: i.value, unit: i.parentElement.querySelector('span').textContent }; });
    t.check('a counted habit opens its number row, prefilled with the target (a full day is two taps)',
      !!numRow && numRow.v === '7.5' && numRow.unit === 'hours', JSON.stringify(numRow));
    await p.click('#hb-sheet .hb-save');
    await p.evaluate(() => closeHistorySheet && closeHistorySheet());
    const state = await p.evaluate(() => ({
      log: JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_log') || '{}'),
      marks: [...document.querySelectorAll('.today-card .hm-tile.hb-wrap')].map(m => m.classList.contains('is-done')).join(),
      verdict: (document.querySelector('.today-card .today-v') || {}).textContent,
      on: [...document.querySelectorAll('.today-card .hm-pg i')].filter(i => i.style.width === '100%').length,
    }));
    const today = Object.keys(state.log)[0];
    t.check('+ and the number row both land in <id>_hab_log, on today, and the card follows',
      state.log[today] && state.log[today].water === 1 && state.log[today].sleep === 7.5
      && state.marks === 'false,false,true,false,false' && /^\d+$/.test(state.verdict) && parseInt(state.verdict) > 0 && parseInt(state.verdict) < 80 && state.on === 1, JSON.stringify(state));

    // The line's three words: what is left asks for something; the other two are the good news.
    // Four of five leaves WATER short, not the session: from 2026-12-08 a perfect day is every habit but the session (stage151,
    // PERFECT_SKIPS_SESSION_FROM), so four ticks without the session are Perfect now, and this check went red on that date.
    await p.evaluate(() => { habSetVal('steps', 10000); habSetVal('fuel', 3); habTickSession(); });
    const on = await p.evaluate(card);
    // "A day slipped?" only offers days this phone was in use (finish sweep, 2026-12-09: a first-day visitor had no yesterday): one glass
    // yesterday, not enough to count, so the card has a day behind it to offer.
    await p.evaluate(() => { const y = AAHabits.fmtKey(AAHabits.addDays(AAHabits.today(), -1)); habSetDay(y); habSetVal('water', 1); habSetDay(AAHabits.TKEY()); });
    await p.evaluate(() => habSetVal('water', 8));
    const perfect = await p.evaluate(card);
    // ⚠️ THE HEADLINE AND THE RING COUNT THE SAME THING (2026-10-20): the headline is the habits done of the habits on the roster.
    t.check('the state: four of five reads "Day counted", all five reads "Perfect day"',
      on.said === 'Day counted' && parseInt(on.verdict) >= 80 && parseInt(on.verdict) < 100 && perfect.said === 'Perfect day' && perfect.verdict === '100', JSON.stringify([on.said, on.verdict, perfect.said, perfect.verdict]));
    t.check('the bars say what was done: four full while water is left, five when it is perfect',
      on.on === 4 && on.segs === 5 && perfect.on === 5, JSON.stringify([on.on, perfect.on]));
    t.check('a finished session ticks the session habit here, not through another app', perfect.marks === 'true,true,true,true,true', perfect.marks);

    // The backfill window is the 7-day strip at the top of the card (2026-12-12, Amir: "you could see the 7 days on the first screen, and you could
    // click on it"); it replaced "A day slipped? Fill in <day>". Yesterday was started (one glass) and did not count; today is perfect.
    const strip = await p.evaluate(() => [...document.querySelectorAll('.today-card .yd-week .ws-d')].map(d => (d.tagName === 'BUTTON' ? 'b' : 's') + ':' + d.querySelector('.ws-sq').className.replace('ws-sq ', '')));
    t.check('the card carries the 7-day strip: yesterday started and not counted, today ticked, and no "A day slipped?" line',
      strip.length === 7 && strip[5] === 'b:is-part' && strip[6] === 'b:is-hit' && !/A day slipped/.test(perfect.slip), JSON.stringify([strip, perfect.slip]));
    await p.evaluate(() => document.querySelectorAll('.today-card .yd-week .ws-d')[5].click());
    await H.until(p, () => /^[A-Z][a-z]{2} \d+ [A-Z][a-z]{2} · Day score$/.test((document.querySelector('.today-card .yd-k') || {}).textContent || ''), 1000);
    const past = await p.evaluate(() => ({
      head: (document.querySelector('.today-card .yd-k') || {}).textContent,
      verdict: (document.querySelector('.today-card .today-v') || {}).textContent,
      marks: [...document.querySelectorAll('.today-card .hm-tile.hb-wrap')].map(m => m.classList.contains('is-done')).join(),
      back: /Back to today/.test((document.querySelector('.today-card .yd-slip') || {}).textContent || ''),
    }));
    t.check('filling in an earlier day says so, shows THAT day empty, and offers the way back',
      /^[A-Z][a-z]{2} \d+ [A-Z][a-z]{2} · Day score$/.test(past.head) && past.marks === 'false,false,false,false,false' && past.back, JSON.stringify(past));
    await p.evaluate(() => { habSetVal('water', 8); });
    const back = await p.evaluate(() => { const log = JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_log') || '{}'); const ks = Object.keys(log).sort(); return { days: ks.length, oldest: log[ks[0]] }; });
    t.check('…and it lands on that day, not on today', back.days === 2 && back.oldest.water === 8, JSON.stringify(back));
    await p.evaluate(() => document.querySelector('.today-card .yd-slip .yd-link').click());
    await H.settle(p);
    t.check('no page errors (Today)', p.errs.length === 0, p.errs.join(' | '));
    await shot(p, 'home-today-card');
    await ctx.close();

    // Dark: the card is white-on-dark's own card colour, and the headline reads on it.
    const d = await H.openProgram(browser, { prog: prog(), dark: true, seed: { _hab_cfg: CFG_ON } });
    const dk = await d.p.evaluate(() => { const c = document.querySelector('.today-card'); const s = getComputedStyle(c);
      return { card: s.backgroundColor, page: getComputedStyle(document.body).backgroundColor, v: getComputedStyle(c.querySelector('.today-v')).color }; });
    t.check('dark: the card is lighter than the page and the headline is legible on it',
      dk.card !== dk.page && dk.v !== dk.card && dk.page === 'rgb(15, 16, 21)', JSON.stringify(dk));
    await d.ctx.close();

    // The narrowest phone: nothing clipped and no sideways scroll, every tile a 48 px tap target.
    const n = await H.openProgram(browser, { prog: prog(), w: 320, h: 568, seed: { _hab_cfg: CFG_ON } });
    const nar = await n.p.evaluate(() => ({
      side: document.documentElement.scrollWidth - window.innerWidth,
      clipped: [...document.querySelectorAll('.today-card .hm-tn')].some(e => e.scrollWidth > e.clientWidth + 1),
      tap: Math.min(...[...document.querySelectorAll('.today-card .hm-tb')].map(b => Math.round(b.getBoundingClientRect().height))),
    }));
    t.check('at 320: nothing sideways, no name clipped, every tile still a 48 px tap target',
      nar.side <= 0 && !nar.clipped && nar.tap >= 48, JSON.stringify(nar));
    await n.ctx.close();
  }

  // ── 6. the account button: absolute, off every screen's text at the top, gone when scrolled away ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS, w: 390, h: 568 });
    const pos = await p.evaluate(() => { const b = document.getElementById('global-account'), c = getComputedStyle(b); return { position: c.position, top: c.top, right: c.right, op: b.offsetParent && b.offsetParent.tagName }; });
    t.check('the initials button is position: absolute, at the top right of the page', pos.position === 'absolute' && pos.top === '14px' && pos.right === '14px' && (pos.op === 'BODY' || pos.op === null), JSON.stringify(pos));
    const screens = [
      ['Home', () => goTo('home')], ['Progress', () => goTo('plan')], ['Coach', () => goTo('notes')],
      ['Library', () => goLibrary()], ['Library: Sessions', async () => { goLibrary(); await setLibPane('sessions'); }], ['Library: Playbook', async () => { goLibrary(); await setLibPane('playbook'); }],
      ['Library: Exercises', async () => { goLibrary(); await setLibPane('exercises'); }],
      ['Personal Records', () => goTo('ceiling')], ['Body weight', () => goTo('weight')],
      ['an article', async () => { await openArticle('articles/training/what-tennis-demands.json'); }], ['a Library session', async () => { await openWorkout('workouts/strength/full-body-power.json'); }],
    ];
    for (const [name, go] of screens) {
      await p.evaluate(`(async () => { window.scrollTo(0, 0); await (${go.toString()})(); })()`);
      await H.settle(p);
      await p.evaluate(() => window.scrollTo(0, 0));
      const o = await p.evaluate(OVERLAP);
      // stage 6: an article and a Library workout open on a full-width picture with its own round back button, so the initials button is hidden there (nothing to overlap)
      const picScreen = name === 'an article' || name === 'a Library session';
      t.check(`the initials button overlaps no text at the top of ${name}`, (picScreen ? o.hidden : !o.hidden) && o.hits.length === 0, JSON.stringify(o));
      const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      if (max >= 60) {
        await p.evaluate(() => window.scrollTo(0, 600));
        const off = await p.evaluate(() => ({ y: Math.round(scrollY), bottom: Math.round(document.getElementById('global-account').getBoundingClientRect().bottom) }));
        t.check(`${name}: scrolled to ${off.y}, the initials button is off screen`, off.bottom <= 0, JSON.stringify(off));
      } else t.check(`${name}: too short to scroll here (the button check needs a tall screen)`, true, 'max scroll ' + max);
    }
    t.check('no page errors (the account button)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    // the narrowest phone: the two screens this work redrew, a long name and a long day name beside the button
    const long = prog(LONG); long.athlete = Object.assign({}, long.athlete, { firstName: 'Alexandrina-Maria', lastName: 'Rivera-Constantinopoulos' });
    const n = await H.openProgram(browser, { prog: long, seed: SEED_NUMBERS, w: 320, h: 568 });
    for (const [name, go] of [['Home', "goTo('home')"], ['Progress', "goTo('plan')"]]) {
      await n.p.evaluate(go); await H.settle(n.p);
      const o = await n.p.evaluate(OVERLAP);
      t.check(`320 px, a long name: the initials button overlaps no text at the top of ${name}`, !o.hidden && o.hits.length === 0, JSON.stringify(o));
    }
    await n.ctx.close();
  }

  // ── 7. one gutter: the left edges on Home and Progress are one line (16 px under 360, else 20) ──
  for (const w of [320, 375, 390]) {
    const want = w < 360 ? 16 : 20;
    const cyc = prog();
    const cur = cyc.cycles[cyc.currentCycleIndex];
    cur.weekNotes = { [String(1 + Math.floor(10 / 7))]: { text: 'Hold the load. Everything stays at RPE 7 this week.', rpeCap: 7 } };   // the fixture's cycle is in week 2
    const { ctx, p } = await H.openProgram(browser, { prog: cyc, w, h: w === 320 ? 568 : 844, seed: Object.assign({ _hab_cfg: { onboarded: true, updatedAt: Date.now() },
      _autofiled: [{ on: day(1), day: '1', done: 3, total: 9, at: Date.now() }] }, SEED_NUMBERS) });
    const e = await p.evaluate(() => {
      const left = (sel, text) => { const el = document.querySelector(sel); if (!el) return null; if (!text) return Math.round(el.getBoundingClientRect().left * 10) / 10;
        const n = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: x => x.textContent.trim() ? 1 : 3 }).nextNode(); const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getClientRects()[0].left * 10) / 10; };
      // the banners (offline line, filed-day card) are full width, white rows; their content starts at the gutter, inside their padding
      const padded = sel => { const el = document.querySelector(sel); if (!el) return null; return Math.round((el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft)) * 10) / 10; };
      const off = document.getElementById('home-offline'); off.hidden = false; off.textContent = 'Saved plan';
      document.getElementById('home-sugg-wrap').innerHTML = '<div class="lib-sugg">Extra</div>';
      return { greeting: null, offline: left('#home-offline'), unfinished: left('.uf-card'), thisWeek: left('.hm-week'),
        note: left('.hm-note'), hero: left('.dc-hero'), rows: padded('.hm-days'), sugg: left('#home-sugg-wrap .lib-sugg'), today: left('#home-today-wrap .today-card') };
    });
    // the greeting's eyebrow starts after its 7 px dot and 8 px gap: its box, not the text, is the gutter
    const gb = await p.evaluate(() => { const g = document.querySelector('.hm-greet'); return Math.round((g.getBoundingClientRect().left + parseFloat(getComputedStyle(g).paddingLeft)) * 10) / 10; });
    const homeEdges = Object.entries(Object.assign({}, e, { greeting: gb })).filter(([k, v]) => v != null && k !== 'name');
    t.check(`Home ${w}: the greeting, offline line, unfinished card, the week line, the week note, Next up, the sideways row of days, the extra and Your day start at ${want} px`,
      homeEdges.length >= 8 && homeEdges.every(([k, v]) => Math.abs(v - want) <= 0.6), JSON.stringify(homeEdges));
    await p.evaluate(() => goTo('plan'));
    await H.settle(p);
    const q = await p.evaluate(() => {
      const left = (sel, text) => { const el = document.querySelector(sel); if (!el) return null; if (!text) return Math.round(el.getBoundingClientRect().left * 10) / 10;
        const n = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: x => x.textContent.trim() ? 1 : 3 }).nextNode(); const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getClientRects()[0].left * 10) / 10; };
      const pad = el => el ? Math.round((el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft)) * 10) / 10 : null;
      const ml = sel => { const el = document.querySelector(sel); return el && el.getClientRects().length ? Math.round(el.getBoundingClientRect().left * 10) / 10 : null; };   // a part in the hidden view (Your plan) has no edge
      return { title: pad(document.querySelector('#screen-plan .pg-hd')), card: ml('#pf-wrap .pf-card') != null ? ml('#pf-wrap .pf-card') : ml('#sb-wrap .sb-card'), roadTitle: ml('#road-wrap .yp-rh'), map: ml('#road-wrap .yp-road'),
        seg: ml('#pg-seg'), body: ml('#body-card') };
    });
    const prEdges = Object.entries(q).filter(([k, v]) => v != null);
    // the title's glyph has a side bearing: allow 3 px for the 44 px capitals. The road's rows, the Now row's head and its door row start on the gutter; the aim numbers (1, 2) sit in
    // the numeral column of the aims, so they start there too (Doors, 2026-10-19); the section title inside a row starts on the gutter as well (its hairline runs to the edge), and the
    // aims' text sits on the card's one text edge, 38 px in (a 30 px numeral column and an 8 px gap).
    const inner = prEdges.filter(([k]) => k !== 'secText' && k !== 'aimText');
    t.check(`Progress ${w}: the title, the switch, the first Results card (athlete card or Milestones) and the rows card start at ${want} px`,
      inner.length >= 4 && inner.every(([k, v]) => Math.abs(v - want) <= 0.6), JSON.stringify(prEdges));
    t.check(`gutter ${w}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 8. no sideways scroll, light and dark, on Home, Progress, Records and Body weight ──
  for (const [w, dark] of [[320, false], [375, false], [390, false], [320, true], [375, true], [390, true]]) {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(LONG), w, h: w === 320 ? 568 : 844, dark, seed: SEED_NUMBERS });
    const out = {};
    for (const [name, go] of [['Home', "goTo('home')"], ['Progress', "goTo('plan')"], ['Records', "goTo('ceiling')"], ['Body weight', "goTo('weight')"]]) {
      await p.evaluate(go); await H.settle(p);
      out[name] = await sideways(p);
    }
    t.check(`${w}${dark ? ' dark' : ''}: no sideways scroll on Home, Progress, Records and Body weight`, Object.values(out).every(v => v <= 0), JSON.stringify(out));
    t.check(`${w}${dark ? ' dark' : ''}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 9. Records and Body weight: the Progress tab stays lit, ← lands on Progress (also by the phone's Back), a Records page opened from an exercise goes back to that exercise ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
    // the count-up: a new best is shown by counting up on arrival, never unseen at boot
    const seen = await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_1rm_seen'));
    t.check('Records row: nothing was counted unseen at boot (the seen number is still unset)', seen === null, seen);
    await p.evaluate(() => { localStorage.setItem(ATHLETE_ID + '_1rm_seen', '90'); goTo('plan'); });
    const start = await p.evaluate(() => { const b = document.querySelector('#ceiling-row-wrap .tw-mn[data-from]'); return b ? { from: b.dataset.from, to: b.dataset.to } : null; });
    await H.until(p, () => (document.querySelector('#ceiling-row-wrap .tw-mn[data-from]') || {}).textContent === '104', 3000);
    const cu = await p.evaluate(() => ({ seen: localStorage.getItem(ATHLETE_ID + '_1rm_seen'), shown: (document.querySelector('#ceiling-row-wrap .tw-mn[data-from]') || {}).textContent }));
    t.check('Records tool: arriving on Progress, the best lift\'s medal counts up from the number last shown (90) to the new best and notes it as seen (Amir, 2026-12-11: "yes it was nice")',
      !!start && start.from === '90' && start.to === '104' && cu.seen === '104' && cu.shown === '104', JSON.stringify([start, cu]));
    await p.evaluate(() => goTo('home')); await p.evaluate(() => goTo('plan')); await H.settle(p);
    t.check('Records tool: the next visit shows the same best without counting again', await p.evaluate(() => !document.querySelector('#ceiling-row-wrap .tw-mn[data-from]') && (document.querySelector('#ceiling-row-wrap .tw-mn') || {}).textContent === '104'));

    await p.click('#ceiling-row-wrap .tw');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-ceiling', 2000);
    t.check('the Records row opens Personal Records', (await active(p)) === 'screen-ceiling', await active(p));
    t.check('Records: the Progress tab stays lit', (await lit(p)) === 'plan', await lit(p));
    await p.click('#screen-ceiling .nav-back');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-plan', 2000);
    t.check('Records: ← lands on Progress, with the Progress tab lit', (await active(p)) === 'screen-plan' && (await lit(p)) === 'plan', (await active(p)) + ' ' + (await lit(p)));

    await p.click('#weight-row-wrap .tw');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-weight', 2000);
    const wk = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, back: document.querySelector('#screen-weight .nav-back').getAttribute('aria-label'), onclick: document.querySelector('#screen-weight .nav-back').getAttribute('onclick') }));
    t.check('the Body weight row opens Body Weight, whose ← says Back to Progress', wk.screen === 'screen-weight' && wk.back === 'Back to Progress' && wk.onclick === "subBack('weight')", JSON.stringify(wk));
    t.check('Body weight: the Progress tab stays lit', (await lit(p)) === 'plan', await lit(p));
    await p.click('#screen-weight .nav-back');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-plan', 2000);
    t.check('Body weight: ← lands on Progress', (await active(p)) === 'screen-plan' && (await lit(p)) === 'plan', await active(p));

    // the phone's Back (NAV-01) closes Records and Body weight through their own ←, then leaves Progress for Home
    await p.evaluate(() => goTo('ceiling'));
    await p.goBack(); await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-plan', 2000);
    t.check('the phone\'s Back from Records lands on Progress', (await active(p)) === 'screen-plan', await active(p));
    await p.evaluate(() => goTo('weight'));
    await p.goBack(); await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-plan', 2000);
    t.check('the phone\'s Back from Body weight lands on Progress', (await active(p)) === 'screen-plan', await active(p));

    // a weight logged on Body weight shows on Progress's row at once
    await p.evaluate(() => { goTo('weight'); document.getElementById('wt-input').value = '78.5'; logWeightToday(); goTo('plan'); });
    t.check('a weight logged on Body weight is on Progress\'s row', await p.evaluate(() => /78\.5\s*kg/.test(document.querySelector('#weight-row-wrap').innerText)));

    // Records opened from an exercise's History goes back to that exercise (two ←: out of the lift, then out of Records)
    await p.evaluate(() => { goTo('home'); openDayView('1'); });
    await H.until(p, () => !document.getElementById('day-view').hidden && document.querySelector('#day-view .checklist-item'), 3000);
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); openHistorySheet(c); })()`);
    await H.until(p, () => document.querySelector('#hs-rec'), 2000);
    const hasLink = await p.$('#hs-rec');
    t.check('the exercise\'s History offers "Open in Personal Records"', !!hasLink);
    if (hasLink) {
      await p.click('#hs-rec');
      await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-ceiling', 2000);
      t.check('...it opens that lift on the Records screen, the Progress tab lit', (await active(p)) === 'screen-ceiling' && (await lit(p)) === 'plan', (await active(p)) + ' ' + (await lit(p)));
      for (let i = 0; i < 3 && (await active(p)) === 'screen-ceiling'; i++) { await p.click('#screen-ceiling .nav-back'); await H.settle(p); }
      const back = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, dayOpen: !document.getElementById('day-view').hidden,
        card: !!document.querySelector('#day-view .checklist-item:not(.collapsed) .item-name') && document.querySelector('#day-view .checklist-item:not(.collapsed) .item-name').textContent.trim() }));
      t.check('...and ← brings the athlete back to the squat card in Day 1, not to Progress', back.screen === 'screen-home' && back.dayOpen && back.card === 'Barbell Back Squat', JSON.stringify(back));
    }
    t.check('no page errors (Records and Body weight)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 10. The Personal records tool (2026-12-11, Results as a scoreboard): the newest lifts as medals, the number in its measure, the name and the day, New on a
  //        best set in the last 7 days. Getting stronger is this cycle's three lifts now; its checks are in progress-road.js. ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
    await p.evaluate(() => goTo('plan')); await H.settle(p);
    const md = await p.evaluate(() => [...document.querySelectorAll('#ceiling-row-wrap .tw-md')].map(m => ({ n: m.querySelector('.tw-sh b').textContent, u: m.querySelector('.tw-sh small').textContent,
      name: m.querySelector('.tw-ml').textContent, day: m.querySelector(':scope > small').textContent, isNew: !!m.querySelector('.tw-new') })));
    // The seed is three squat estimates: 92 kg, 98 kg, 104 kg (the last 2 days ago).
    t.check('Records tool: the squat as a medal, 104 kg, Back Squat, its day and New (beaten in the last 7 days)',
      md.length >= 1 && md[0].n === '104' && md[0].u === 'kg' && md[0].name === 'Back Squat' && /^\d+ [A-Z][a-z]{2}$/.test(md[0].day) && md[0].isNew, JSON.stringify(md));
    t.check('no page errors (Records tool)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    const one = await H.openProgram(browser, { prog: prog(), seed: { _1rm: [SEED_NUMBERS._1rm[0]] } });
    await one.p.evaluate(() => goTo('plan')); await H.settle(one.p);
    const no = await one.p.evaluate(() => ({ n: (document.querySelector('#ceiling-row-wrap .tw-sh b') || {}).textContent, isNew: !!document.querySelector('#ceiling-row-wrap .tw-new') }));
    t.check('Records tool: a number set weeks ago is a medal with no New', no.n === '92' && !no.isNew, JSON.stringify(no));
    await one.ctx.close();
  }

  // ── 11. Day one: before the first finished session, no screen full of zeros (2026-10-20) ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), hist: [] });
    await p.evaluate(() => goTo('plan'));
    const d1 = await p.evaluate(() => {
      const shown = id => { const e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
      return { line: (document.querySelector('#dayone-wrap .day1') || {}).textContent || null,
        numbers: !!document.querySelector('#sb-wrap .sb-card'), card: !!document.querySelector('#pf-wrap .pf-card, #goal-wrap .gl-card'),   // (2026-12-14) the athlete card and the goal card
        records: shown('ceiling-row-wrap'),
        weight: !!document.querySelector('#weight-row-wrap .tw'), habits: shown('habits-block-wrap'),
        ach: shown('career-courts-wrap'), moments: shown('career-moments-wrap'),
        cover: !!document.querySelector('#screen-plan .pg-title'), road: !!document.querySelector('#road-wrap .yp-road') };
    });
    t.check('Day one: one line instead of the zeros — no run, no tiles, no Records row, neither earned door',
      /Nothing here yet/.test(d1.line || '') && !d1.numbers && !d1.card && !d1.records && !d1.ach && !d1.moments, JSON.stringify(d1));
    t.check('Day one: the title, the road and what can be filled in today (body weight) stay', d1.cover && d1.road && d1.weight, JSON.stringify(d1));
    t.check('no page errors (day one)', p.errs.length === 0, p.errs.join(' | '));
    await shot(p, 'progress-day-one');
    await ctx.close();
    // and once a session is finished the screen fills in again
    const after = await H.openProgram(browser, { prog: prog(), seed: SEED_NUMBERS });
    await after.p.evaluate(() => goTo('plan'));
    const on = await after.p.evaluate(() => ({ line: !!document.querySelector('#dayone-wrap .day1'), numbers: true,
      records: !!document.querySelector('#ceiling-row-wrap .tw') }));
    t.check('Day one is only day one: with a finished session the line goes and the Records row is back (SYS-4)', !on.line && on.numbers && on.records, JSON.stringify(on));
    await after.ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
