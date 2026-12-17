// The emblem cabinet (2026-10-25; Amir picked direction A of the Emblem Cabinet: "go with your picks"): node scripts/headless/cabinet.js [--out <dir for screenshots>]
//
// Progress → Achievements is a cabinet of emblems (assets/js/emblems.js draws them), since the Trophy Room (2026-12-15) a head, the shelf (the level and its XP to the next,
// Your newest badges (Latest until then: the won ones not seen yet, with New; the three newest when nothing is new), All
// achievements with a filter (kept on the phone, never synced), a medal for every ten levels and a section per family, each emblem a button that opens its sheet (won: the day, what
// it paid, how many times, Share it, Tell the crew; not won: how far along, what it pays, the way to the next session); what is seen is this phone's own list; Progress's row says
// "N of M" and "3 new" and the tab carries a clay dot until the cabinet has been opened. A new level medal opens the full screen every tenth level. Someone else's page shows
// Trophies (won only, with the faces that cheered, and their level medal on their face), the share card draws the emblem, a Bell line carries it, and a finished session says the
// time it was finished (p_session.fin, for Early Bird and Night Owl).
// It works on the server of today (get_achievements() with no done_on, xp_won or times, none of the 33 new ids) and on the server of rulebook 11 (all of them).
// Made-up athletes only (the repo is public). Serve the repo first (python -m http.server 8791 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');
const R = require('./career');   // the career fixtures: rwProfile(), rwShelf(), lvl(), catRows(), myMomentsFx() (career.js only runs its own checks when it is the script)

const { at, lvl, rwProfile, rwShelf, catRows, myMomentsFx } = R;
const RULES = [{ version: 11, switch: { xp: at(-60), catalogue: 'off' } }];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayWord = iso => Number(iso.slice(8)) + ' ' + MON[Number(iso.slice(5, 7)) - 1];

// The 33 new achievements of rulebook 11 (the contract's table): [id, name, meaning, test, reads, at, xp, size, rule, caption]. The server answers them only after stage99.
const V11 = [
  ['sessions_3', '3 Sessions', 'commitment', 'total', 'session_finished', 3, 60, 'win', '3 sessions with Amir.', 'Three sessions in. You have started.'],
  ['sessions_5', '5 Sessions', 'commitment', 'total', 'session_finished', 5, 80, 'win', '5 sessions with Amir.', 'Five sessions. It is a habit now.'],
  ['sessions_7', '7 Sessions', 'commitment', 'total', 'session_finished', 7, 100, 'win', '7 sessions with Amir.', 'Seven sessions. Keep stacking them.'],
  ['sessions_10', '10 Sessions', 'commitment', 'total', 'session_finished', 10, 150, 'highlight', '10 sessions with Amir.', 'Ten sessions. Double figures.'],
  ['sessions_15', '15 Sessions', 'commitment', 'total', 'session_finished', 15, 200, 'highlight', '15 sessions with Amir.', 'Fifteen sessions on the board.'],
  ['sessions_20', '20 Sessions', 'commitment', 'total', 'session_finished', 20, 250, 'highlight', '20 sessions with Amir.', 'Twenty sessions. This is real work.'],
  ['sessions_30', '30 Sessions', 'commitment', 'total', 'session_finished', 30, 350, 'highlight', '30 sessions with Amir.', 'Thirty sessions. You keep coming back.'],
  ['sessions_40', '40 Sessions', 'commitment', 'total', 'session_finished', 40, 450, 'milestone', '40 sessions with Amir.', 'Forty sessions. Most people stop long before this.'],
  ['sessions_75', '75 Sessions', 'commitment', 'total', 'session_finished', 75, 1000, 'milestone', '75 sessions with Amir.', 'Seventy-five sessions. Three quarters of the way to a hundred.'],
  ['sessions_300', '300 Sessions', 'commitment', 'total', 'session_finished', 300, 4000, 'milestone', '300 sessions with Amir.', 'Three hundred sessions. That is years of work.'],
  ['sessions_400', '400 Sessions', 'commitment', 'total', 'session_finished', 400, 5000, 'legend', '400 sessions with Amir.', 'Four hundred sessions. Very few get here.'],
  ['weeks_3', '3 Weeks in a Row', 'consistency', 'best_run', 'week_held', 3, 175, 'highlight', 'Three training weeks held in a row.', 'Three weeks in a row. Every session, on your days.'],
  ['weeks_5', '5 Weeks in a Row', 'consistency', 'best_run', 'week_held', 5, 250, 'highlight', 'Five training weeks held in a row.', 'Five weeks in a row, held.'],
  ['weeks_6', '6 Weeks in a Row', 'consistency', 'best_run', 'week_held', 6, 300, 'milestone', 'Six training weeks held in a row.', 'Six weeks in a row. Nothing missed.'],
  ['weeks_7', '7 Weeks in a Row', 'consistency', 'best_run', 'week_held', 7, 350, 'milestone', 'Seven training weeks held in a row.', 'Seven weeks in a row. Almost two months without a gap.'],
  ['months_4', '4 Months in a Row', 'consistency', 'best_run', 'week_held', 16, 800, 'milestone', '16 training weeks held in a row.', 'Four months without a broken week.'],
  ['months_5', '5 Months in a Row', 'consistency', 'best_run', 'week_held', 20, 1000, 'milestone', '20 training weeks held in a row.', 'Five months without a broken week.'],
  ['months_7', '7 Months in a Row', 'consistency', 'best_run', 'week_held', 28, 1400, 'milestone', '28 training weeks held in a row.', 'Seven months in a row. That is a different athlete.'],
  ['months_9', '9 Months in a Row', 'consistency', 'best_run', 'week_held', 36, 1800, 'legend', '36 training weeks held in a row.', 'Nine months in a row, held. Hardly anyone does this.'],
  ['bests_3', '3 Personal Bests', 'progress', 'total', 'personal_best', 3, 150, 'win', '3 personal bests.', 'Three personal bests. You are getting better.'],
  ['bests_15', '15 Personal Bests', 'progress', 'total', 'personal_best', 15, 600, 'milestone', '15 personal bests.', 'Fifteen personal bests.'],
  ['bests_75', '75 Personal Bests', 'progress', 'total', 'personal_best', 75, 2200, 'legend', '75 personal bests.', 'Seventy-five personal bests. Stronger, again and again.'],
  ['month_one', 'Month One', 'commitment', 'total', 'month_with_amir', 1, 100, 'win', 'A whole month since your first session.', 'One month with Amir. The first one is the hardest.'],
  ['year_two', 'Year Two', 'commitment', 'total', 'month_with_amir', 24, 2000, 'legend', 'Twenty-four whole months since your first session.', 'Two years with Amir. Two years of work.'],
  ['down_under', 'Down Under', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session during the Australian Open fortnight.', 'You trained while Melbourne played.'],
  ['red_clay', 'Red Clay', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session during the clay Slam in Paris.', 'You trained while Paris played on clay.'],
  ['the_lawns', 'The Lawns', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session during the grass Slam in London.', 'You trained while London played on grass.'],
  ['big_apple', 'Big Apple', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session during the US Open fortnight.', 'You trained while New York played.'],
  ['calendar_slam', 'Calendar Slam', 'commitment', 'slam_year', 'session_finished', null, 1000, 'legend', 'A session in all four Slam fortnights of one year.', 'All four Slams in one year. You trained through every one.'],
  ['nowruz', 'Nowruz', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session in the Nowruz holidays.', 'New year, same work. Happy Nowruz.'],
  ['yalda', 'Yalda', 'commitment', 'on_dates', 'session_finished', null, 150, 'highlight', 'A session on Yalda night.', 'The longest night of the year, and you trained.'],
  ['early_bird', 'Early Bird', 'commitment', 'clock', 'session_finished', null, 100, 'win', 'A session finished before 7 in the morning.', 'Done before most people wake up.'],
  ['night_owl', 'Night Owl', 'commitment', 'clock', 'session_finished', null, 100, 'win', 'A session finished after 9 at night.', 'The day was long. You trained anyway.'],
];

// A made-up athlete at level 24 (the board's "Alex"): 64 sessions, a best run of 12 held weeks, 14 personal bests, 3 months with Amir, 3 comebacks.
// `stage` = the server of rulebook 11 (the 33 ids, done_on, xp_won, times); without it, the server of today.
const ME = { sessions: 64, run: 12, bests: 14, months: 3, comebacks: 3 };
const WON = ['moving_up', 'rematch_won', 'rebound', 'back', 'human_sprinkler_2', 'lights_out', 'on_your_feet', 'week_that_counted', 'complete_day', 'dawn_patrol_1', 'dawn_patrol_2', 'on_target_1', 'heavy_metal_1',
  'first_cycle', 'every_rep_counted', 'extra_mile', 'clean_sheet', 'held', 'back_to_back', 'first_blood', 'first_best', 'season_ticket', 'the_notebook'];
const NEW_WON = ['sessions_3', 'sessions_5', 'sessions_7', 'sessions_10', 'sessions_15', 'sessions_20', 'sessions_30', 'sessions_40', 'weeks_3', 'weeks_5', 'weeks_6', 'weeks_7', 'bests_3', 'month_one', 'big_apple', 'early_bird'];
const TIMES = { held: 11, back_to_back: 4, rebound: 2, rematch_won: 3, complete_day: 14 };
function achFx(o = {}) {
  const stage = !!o.stage, won = new Set(WON.concat(stage ? NEW_WON : []));
  const have = { total_session: ME.sessions, best_run: ME.run, personal_best: ME.bests, month_with_amir: ME.months };
  // The server of today is the catalogue without rulebook 11's 33 (career/achievements.toml carries them, `added_in = 11`, since stage99 went live);
  // `stage` adds them back from V11, the contract's table.
  const rows = catRows().filter(r => r.kind === 'achievement' && !(r.body && Number(r.body.added_in) >= 11)).map(r => {
    const b = r.body;
    return { id: r.id, name: b.name, meaning: b.meaning, test: b.test, reads: b.reads, caption: b.caption, rule: b.rule, size: b.size, xp: b.xp, origin: b.origin, _at: b.at != null ? b.at : (b.proof_need > 1 ? b.proof_need : undefined) };
  }).concat(stage ? V11.map(v => ({ id: v[0], name: v[1], meaning: v[2], test: v[3], reads: v[4], caption: v[9], rule: v[8], size: v[7], xp: v[6], origin: 'new', _at: v[5] })) : []);
  let n = 0;
  const items = rows.map(r => {
    const it = Object.assign({}, r), isWon = won.has(it.id);
    if ('_at' in it) { if (it._at != null) it.need = it._at; delete it._at; }
    const day = at(-(3 + (n++ * 3) % 70));
    if (isWon) {
      // A back-fill is given on the day rulebook 11 lands (recent), for something done long ago (done_on): C-6 counts the award day.
      it.day = stage && NEW_WON.indexOf(it.id) >= 0 ? at(-(1 + n % 10)) : day;
      if (stage) { it.done_on = NEW_WON.indexOf(it.id) >= 0 ? at(-(120 + (n * 7) % 200)) : day; it.xp_won = NEW_WON.indexOf(it.id) >= 0 ? 0 : it.xp; if (TIMES[it.id]) it.times = TIMES[it.id]; }
    } else if (it.test === 'total' || it.test === 'best_run') {
      const k = [].concat(it.reads || [])[0];
      it.have = k === 'week_held' ? ME.run : k === 'personal_best' ? ME.bests : k === 'month_with_amir' ? ME.months : k === 'session_finished' ? ME.sessions : 0;
    }
    return it;
  });
  const nx = items.find(i => !i.day && i.id === (stage ? 'sessions_75' : 'straight_talk')) || items.find(i => !i.day);
  return { athlete_id: H.ID, ready: true, items, next: nx, month: { weeks: 4, held: 1, spoilt: false } };
}
// get_awards()'s shelf for the four marks: the days each tier was reached (held weeks 4 · 8 · 12 (run 12), sessions 25 · 50, bests 5 · 10, comebacks 3).
function shelfRows() {
  return [
    { id: 'held_weeks', name: 'Hold Serve', meaning: 'consistency', tier: 3, day: at(-12), days: [at(-70), at(-40), at(-12)] },
    { id: 'century', name: 'Century', meaning: 'commitment', tier: 2, day: at(-18), days: [at(-65), at(-18)] },
    { id: 'bests', name: 'Record Breaker', meaning: 'progress', tier: 2, day: at(-25), days: [at(-60), at(-25)] },
    { id: 'comebacks', name: 'HARD TO KILL', meaning: 'resilience', tier: 1, day: at(-30), days: [at(-30)] },
  ];
}
function xpForLevel(L) { let x = 0; for (; ;) { if (lvl(x).level >= L) return x + 600; x += 50; } }
function profileFx(o = {}) {
  const L = o.level || 24;
  return rwProfile(xpForLevel(L), { sessions: ME.sessions, badges: shelfRows(), achievements: [],
    four: { consistency: { key: 'weeks_held', value: ME.run, best: ME.run }, commitment: { key: 'sessions_with_amir', value: ME.sessions },
            progress: { key: 'personal_bests', value: ME.bests }, resilience: { key: 'comebacks', value: ME.comebacks } } });
}
async function openMe(browser, o = {}) {
  const prof = o.profile || profileFx(o);
  const stub = Object.assign({ tables: { career_rules: RULES, career_facts: [], career_catalogue: catRows() }, profile: prof, awards: rwShelf(prof), myMoments: myMomentsFx(),
    achievements: o.noAch ? undefined : achFx(o) }, o.stub || {});
  return H.openProgram(browser, Object.assign({ w: o.w || 390, h: o.h || 844, tz: 'UTC', hist: [], stub,
    seed: Object.assign({ _hab_cfg: { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() } }, o.seed || {}) }, o.opts || {}));
}
const goCab = async p => { await p.evaluate(() => { goTo('plan'); goTo('achievements'); });   // through Progress, where its door is (it lights the tab it came from, IA-P3-1)
  await H.until(p, () => !!document.querySelector('#ach-body .cab-grid') && !!document.querySelector('#ach-body .tr-lv') && !!document.querySelector('#ach-body .cab-sec[data-sec="level"]'), 15000); await H.settle(p); await p.evaluate(() => document.querySelectorAll('#ach-body .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p);
  await p.evaluate(() => document.querySelectorAll('#ach-body .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p); };   // P3-2: a group is one folded row until it is opened (twice: an answer that lands between redraws the page)
const waitDoor = p => H.until(p, () => !!document.querySelector('#achievements-row-wrap .tw'), 10000);
// Back: history.back() is answered by the app's popstate handler (it closes the top layer), so wait for that event, not the clock; 1.5 s if nothing was armed.
const back = async p => { await p.evaluate(() => new Promise(r => { const t = setTimeout(r, 1500); addEventListener('popstate', () => { clearTimeout(t); setTimeout(r, 0); }, { once: true }); history.back(); })); await H.settle(p); };
// The first answer on this phone only notes the medal it is on (<id>_lvseen): the sign that the boot's get_profile has landed.
const firstLook = p => H.until(p, id => !!localStorage.getItem(id + '_lvseen'), 8000, H.ID);
// A big moment is drawn in one go (openMoment); wait for it, then for its entrance to finish.
const momentIn = async (p, max) => { const ok = await H.until(p, () => { const m = document.querySelector('.hl-moment'); return !!m && (!!m.querySelector('.hl-m-bar') || !!(m.querySelector('.hl-m-title') || {}).textContent); }, max || 8000); await H.settle(p); return ok; };
// A check that NOTHING opens: a short look, not a long sleep (a moment opens in the same task as the answer that decides it).
const noMoment = async p => !(await H.until(p, () => !!document.querySelector('.hl-moment'), 300));
// Someone's Player Page: goTo('crewplayer') then crewPageRefresh() fetches the page and stamps _pageAt[key].
const toPlayer = async (p, k) => { await crewTab(p); await p.evaluate(k => openPlayer(k), k);   // openPlayer does nothing until the Bell has answered (the Crew tab shows)
  await H.until(p, k => !!_pageAt[k === 'me' ? 'me' : String(k)], 5000, k); await H.settle(p); };
// The app asks for the Bell 2.5 s after it opens (setTimeout(crewFirstLook, 2500), so the first paint is not slowed); these checks are not about that delay,
// so they make that same call now. The timer then finds the Bell there and asks nothing.
const bellNow = p => p.evaluate(() => { try { crewFirstLook(); } catch (e) { /* no crew in this build */ } });
const crewTab = async p => { await bellNow(p); return H.until(p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="crew"]'), 8000); };

module.exports = { achFx, shelfRows, profileFx, openMe, goCab, waitDoor, V11, ME, WON, NEW_WON, dayWord, xpForLevel };

// ── what the checks read ──
const T = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const seenKeys = p => p.evaluate(id => JSON.parse(localStorage.getItem(id + '_cabseen') || 'null'), H.ID);
const doorOf = p => p.evaluate(() => { const b = document.querySelector('#achievements-row-wrap .tw'); return b ? { v: b.querySelector('.tw-s').textContent.split(' \u00b7 ')[0].trim(), nw: ((b.querySelector('.pg-new') || {}).textContent || '').trim(), s: b.querySelector('.tw-n').textContent.trim(), newest: /newest /.test(b.querySelector('.tw-s').textContent), lv: ((b.querySelector('.tw-lt b') || {}).textContent || '').replace(/^Level /, '').trim(), badges: [...b.querySelectorAll('.tw-bd .tw-bn')].map(x => x.textContent.trim()), svgs: b.querySelectorAll('.tw-bd svg').length, xp: ((b.querySelector('.tw-lt small') || {}).textContent || '').trim(), medal: !!b.querySelector('.tw-lm svg') } : null; });   // Achievements, the last tool on Results (2026-12-11: a card with a window: the level, its bar, the three newest emblems; a row before)
const goProgress = async p => { await p.evaluate(() => goTo('plan')); await H.until(p, () => !!document.querySelector('#screen-plan.active')); await H.settle(p); };
const dotOn = p => p.evaluate(() => !!document.querySelector('#global-tabs .nav-item[data-tab="plan"] .nav-dot'));
const sheetOpen = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!o && o.classList.contains('visible'); });
const screenNow = p => p.evaluate(() => (document.querySelector('.screen.active') || {}).id || '');
const calls = (p, name) => p.evaluate(n => (window.__STUB.params || []).filter(x => x[0] === n).map(x => x[1]), name);
const dayT = iso => dayWord(iso) + (Number(iso.slice(0, 4)) !== new Date().getFullYear() ? ' ' + iso.slice(0, 4) : '');   // the app's cabDay()
const tap = async (p, sel) => { await p.evaluate(s => document.querySelector(s).click(), sel); await H.settle(p); };   // a sheet or a filter paints in the tap's own task: only its slide-in is left
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
// every won key of the example athlete on the server of today: the achievements, then the marks' tiers (held weeks 3, sessions 2, bests 2, comebacks 1)
const WON_KEYS = WON.concat(['mark:held_weeks:0', 'mark:held_weeks:1', 'mark:held_weeks:2', 'mark:century:0', 'mark:century:1', 'mark:bests:0', 'mark:bests:1', 'mark:comebacks:0']);

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 1. THE SERVER OF TODAY: get_achievements() with no done_on, xp_won, times, none of the 33 new ids
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function today(browser, C) {
  const ach = achFx(), by = id => ach.items.find(i => i.id === id);
  // first look on a phone: what was already won is not new; the door counts achievements, mark tiers and level medals together
  {
    const { ctx, p } = await openMe(browser, {});
    await waitDoor(p);
    const d = await doorOf(p);
    C.check('today: Progress\'s door says "34 of 94" (23 achievements and 8 mark tiers won, 3 level medals: 83 items and 11 medals), with nothing new on a first look',
      !!d && d.v === '34 of 94' && d.nw === '', JSON.stringify(d));
    C.check('today: a first look marks what is already won as seen, and the Progress tab has no dot', (await seenKeys(p)) && Object.keys(await seenKeys(p)).length === 31 && !(await dotOn(p)), JSON.stringify(await seenKeys(p)));
    // P3-2 B (Amir, 2026-12-10), as the Trophy Room draws it (2026-12-15): a group is one folding row (its name, its next, three small emblems, a chevron), the first
    // one the filter shows is open; a tap opens the grid and a second folds it.
    await p.evaluate(() => goTo('achievements')); await H.until(p, () => !!document.querySelector('#ach-body .cab-sec[data-sec="streaks"] .tr-stack') && !!document.querySelector('#ach-body .tr-lv'), 15000); await H.settle(p);
    const fold = () => p.evaluate(() => { const s = [...document.querySelectorAll('#ach-body .cab-sec')].find(x => x.dataset.sec === 'streaks'), b = s.querySelector('.cab-fold'), body = s.querySelector('.cab-body');
      return { n: document.querySelectorAll('#ach-body .cab-sec').length, folds: document.querySelectorAll('#ach-body .cab-fold').length, open: b.getAttribute('aria-expanded'), hidden: body.hidden, vis: !!body.querySelector('.cab-cell').offsetParent,
        first: document.querySelector('#ach-body .cab-sec .cab-fold').getAttribute('aria-expanded'), mini: s.querySelectorAll('.tr-stack .tr-art').length, w: Math.round(s.querySelector('.tr-stack .tr-art').getBoundingClientRect().width),
        date: getComputedStyle(document.querySelector('#ach-body .cab-s')).fontSize, stored: Object.keys(localStorage).some(k => /cab_open|cabopen/i.test(k)) }; });
    const f0 = await fold();
    C.check('P3-2: every group is one folding row: its name and next, three small emblems (36 px) and a chevron; the first is open, the rest folded', f0.folds === f0.n && f0.first === 'true' && f0.open === 'false' && f0.hidden && !f0.vis && f0.w === 36 && f0.mini === 3, JSON.stringify(f0));
    C.check('P3-2: the dates under a badge are 12 px (the type token)', f0.date === '12px', f0.date);
    await p.evaluate(() => document.querySelector('#ach-body .cab-sec[data-sec="streaks"] .cab-fold').click()); await H.settle(p);
    const f1 = await fold();
    C.check('P3-2: a tap on the row opens the group\'s grid, nothing is stored', f1.open === 'true' && !f1.hidden && f1.vis && !f1.stored, JSON.stringify(f1));
    await p.evaluate(() => document.querySelector('#ach-body .cab-sec[data-sec="streaks"] .cab-fold').click()); await H.settle(p);
    C.check('P3-2: a second tap folds it again', (await fold()).open === 'false');
    await p.evaluate(() => cabSetFilter('won')); await H.settle(p);
    const f2 = await p.evaluate(() => ({ open: [...document.querySelectorAll('#ach-body .cab-fold')].map(b => b.getAttribute('aria-expanded')) }));
    C.check('P3-2: a new filter starts from its own first row open', f2.open.length > 1 && f2.open[0] === 'true' && f2.open.slice(1).every(x => x === 'false'), JSON.stringify(f2));
    await p.evaluate(() => cabSetFilter('all')); await H.settle(p);
    await goCab(p);
    const pg = await p.evaluate(() => ({
      title: document.querySelector('#ach-body .tr-h1').textContent.trim(), line: document.getElementById('ach-line').textContent.trim(),
      heads: [...document.querySelectorAll('#ach-body .cab-t')].map(e => e.textContent.trim()), tiles: document.querySelectorAll('#ach-body .cab-cell').length,
      next: (document.querySelector('#ach-body .tr-feat .tr-big') || {}).textContent, latest: [...document.querySelectorAll('#ach-body .tr-hero .tr-bd')].map(c => ({ n: c.querySelector('.tr-bn').textContent, nw: !!c.querySelector('.tr-new') })), cards: document.querySelectorAll('#ach-body .cab-card:not(.cab-hon)').length,
      cover: (() => { const c = document.querySelector('#ach-body .tr-hero'), lv = c && c.querySelector('.tr-lv'); return c && { h1: document.querySelector('#ach-body > .tr-head h1').textContent, sum: document.querySelector('#ach-body .tr-count').textContent.replace(/\s+/g, ' ').trim(),
        lv: (c.querySelector('.tr-lt b') || {}).textContent, next: (c.querySelector('.tr-lt small') || {}).textContent, medal: !!c.querySelector('.tr-lv .tr-lm svg'), tag: lv && lv.tagName, click: lv && lv.getAttribute('onclick'),
        first: document.querySelector('#ach-body').firstElementChild.classList.contains('tr-head') && document.querySelector('#ach-body').children[1] === c, oldLine: getComputedStyle(document.getElementById('ach-line')).display, h1s: [...document.querySelectorAll('#screen-achievements h1')].filter(h => h.getBoundingClientRect().height > 0).length }; })(),
      dots: document.querySelectorAll('#ach-body .cab-dot').length, lit: (document.querySelector('#global-tabs .nav-item.active') || {}).dataset.tab,
      v11: !!document.querySelector('#ach-body .cab-cell[data-k="sessions_3"]'), chips: [...document.querySelectorAll('#ach-body .cab-chip')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'),
      won: document.querySelector('#ach-body .cab-cell[data-k="first_blood"] svg').innerHTML.indexOf('var(--ghost') < 0, ghost: document.querySelector('#ach-body .cab-cell[data-k="the_distance"] svg').innerHTML.indexOf('var(--ghost') >= 0,
      sub: ['first_blood', 'the_distance', 'half_year'].map(k => document.querySelector('#ach-body .cab-cell[data-k="' + k + '"] .cab-s').textContent), labs: document.querySelector('#ach-body .cab-cell[data-k="the_distance"]').getAttribute('aria-label') }));
    C.check('today: the page is the cabinet: title Achievements, "34 won · 60 to win" under it, the Progress tab lit', pg.title === 'Achievements' && pg.line === '34 won · 60 to win' && pg.lit === 'plan', JSON.stringify([pg.title, pg.line, pg.lit]));
    C.check('today: Within reach leads with the nearest one started', !!pg.next, pg.next);
    C.check('today: the collection, one row per family in the emblem map\'s order (Streaks holds weeks and months), then the level medals and Honours', pg.heads.join() === 'Sessions,Streaks,Getting stronger,Comebacks,Habits,With Amir,Trophies,Level medals,Honours', pg.heads.join());
    const L24 = lvl(profileFx().career.xp);
    C.check('the Trophy Room: the head (h1 Achievements, "34 of 94"), then the shelf: the level\'s medal and Level 24 as one button to its medal, the bar, and the XP to level 25 (the design shows it); the old line is hidden and one h1 shows',
      !!pg.cover && pg.cover.first && pg.cover.h1 === 'Achievements' && pg.cover.sum === '34 of 94' && pg.cover.lv === 'Level 24' && pg.cover.next === L24.to_next.toLocaleString('en-US') + ' XP to level 25' && pg.cover.medal && pg.cover.tag === 'BUTTON' && pg.cover.click === "openEmblem('level:20')" && pg.cover.oldLine === 'none' && pg.cover.h1s === 1, JSON.stringify(pg.cover));
    C.check('today: every emblem is a button (83 items and 11 medals) and none of the 33 new ids is there', pg.tiles === 94 && !pg.v11, JSON.stringify([pg.tiles, pg.v11]));
    C.check('today: nothing is new, so Your newest badges (Latest until 2026-12-11) are the three most recent, with no New tag and no clay dot anywhere; Latest\'s big cards are gone', pg.latest.length === 3 && pg.latest.every(c => !c.nw) && pg.dots === 0 && pg.cards === 0, JSON.stringify([pg.latest, pg.dots, pg.cards]));
    C.check('today: the filter: All is on, then Earned and To win', pg.chips === 'All*|Earned|To win', pg.chips);
    C.check('today: won is drawn in colour, not won is a ghost (the same shape, grey)', pg.won && pg.ghost);
    const fbDay = dayT(by('first_blood').day), distNo = by('the_distance');
    C.check('today: under a won emblem its day, under a not-won one "Not yet", the aria label says Not won yet', pg.sub[0] === fbDay && pg.sub[1] === 'Not yet' && /Not won yet/.test(pg.labs), JSON.stringify([pg.sub, pg.labs, fbDay]));
    // a won emblem's sheet
    await tap(p, '#ach-body .cab-cell[data-k="first_blood"]');
    const s1 = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return { open: document.getElementById('hist-overlay').classList.contains('visible'), kind: q('.cab-sh-kind'), t: q('.readiness-title'), rule: q('.cab-sh-p'), meta: q('.cab-meta'), times: q('.cab-times'), btns: [...m.querySelectorAll('.cab-go, .cab-tell')].map(b => b.textContent.trim() || b.getAttribute('aria-label') || '') }; });
    C.check('today: a won emblem\'s sheet: "Commitment · Ink", its name, the rule as one sentence, "Won <day> · +50 XP" (the catalogue\'s price: the server sends no xp_won), Share it, and no Tell the crew without a crew',
      s1.open && s1.kind === 'Commitment · Ink' && s1.t === 'First Blood' && s1.rule === 'The first day with a session done (the WORKOUT habit).' && s1.meta === 'Won ' + fbDay + ' · +50 XP' && !s1.times && s1.btns.join() === 'Share it', JSON.stringify(s1));
    await back(p);
    C.check('today: Back closes the sheet and the cabinet is still the screen', !(await sheetOpen(p)) && (await screenNow(p)) === 'screen-achievements');
    // a not-won one: how far along, what it pays, no way to a session (it is a month count)
    await tap(p, '#ach-body .cab-cell[data-k="half_year"]');
    const s2 = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return { kind: q('.cab-sh-kind'), t: q('.readiness-title'), ghost: m.querySelector('.readiness-title').classList.contains('is-ghost'), rule: q('.cab-sh-p'), bar: (m.querySelector('.cab-bar i') || {}).style && m.querySelector('.cab-bar i').style.width,
        meta: [...m.querySelectorAll('.cab-meta')].map(e => e.textContent.trim()), btns: [...m.querySelectorAll('.cab-go, .cab-tell')].map(b => b.textContent.trim() || b.getAttribute('aria-label') || '') }; });
    C.check('today: a not-won emblem\'s sheet: kind and step, its name, the rule, a bar and "3 of 6 months", "+500 XP when you win it", and no way to a session',
      s2.t === 'Half Year' && s2.ghost && s2.kind === 'Commitment · Clay' && s2.rule === 'Six whole months since the first session.' && s2.bar === '50%' && s2.meta.join('|') === '3 of 6 months|+500 XP when you win it' && !s2.btns.length, JSON.stringify(s2));
    await back(p);
    // a session count: Open Next up when a plan day is next
    await tap(p, '#ach-body .cab-cell[data-k="mark:century:2"]');
    const s3 = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { t: m.querySelector('.readiness-title').textContent, meta: [...m.querySelectorAll('.cab-meta')].map(e => e.textContent.trim()), btn: (m.querySelector('.cab-go') || {}).textContent || (m.querySelector('.cab-go') || { getAttribute: () => '' }).getAttribute('aria-label'), day: typeof suggestedDayId === 'function' ? suggestedDayId() : null }; });
    C.check('today: a mark\'s tier not won ("100 sessions with Amir"): "All time · 64 of 100 sessions" (Within reach, 2026-12-17), no XP line, and "Open Next up: Day N" for the day that is next', s3.t === '100 sessions with Amir' && s3.meta.join('|') === 'All time · 64 of 100 sessions' && !!s3.day && s3.btn === 'Open Next up: Day ' + s3.day, JSON.stringify(s3));
    await tap(p, '#hist-overlay .cab-go');
    C.check('today: Open Next up closes the sheet and opens that day', !(await sheetOpen(p)) && (await screenNow(p)) === 'screen-home' && (await p.evaluate(() => !document.getElementById('day-view').hidden)));
    await goCab(p);
    // a level medal
    await tap(p, '#ach-body .cab-cell[data-k="level:20"]');
    const s4 = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const q = s => { const e = m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      return { kind: q('.cab-sh-kind'), t: q('.readiness-title'), p: q('.cab-sh-p'), meta: q('.cab-meta') }; });
    C.check('today: the level medal you are on: "Level 24", its name, when the next comes, and the XP to level 25', s4.kind === 'Level medal · 20 to 29' && s4.t === 'Level 24' && s4.p === 'Green glaze. Your medal now. The next one comes at level 30.' && /^[\d,]+ XP to level 25$/.test(s4.meta), JSON.stringify(s4));
    await back(p);
    await tap(p, '#ach-body .cab-cell[data-k="level:40"]');
    C.check('today: a medal you have not reached is a ghost that says when it is yours', (await T(p, '#hist-overlay .cab-sh-p')) === 'Glazed. Yours when you reach level 40.' && (await T(p, '#hist-overlay .readiness-title')) === 'Level 40', await T(p, '#hist-overlay .cab-sh-p'));
    await back(p);
    C.check('today: no page errors, nothing runs sideways', !p.errs.length && (await sideways(p)) <= 0, JSON.stringify([p.errs, await sideways(p)]));
    await ctx.close();
  }
  // what is NEW: three left unseen on this phone
  {
    const left = WON_KEYS.filter(k => ['moving_up', 'rematch_won', 'mark:century:1'].indexOf(k) < 0), seen = {}; left.forEach(k => { seen[k] = 1; });
    const { ctx, p } = await openMe(browser, { seed: { _cabseen: seen } });
    await waitDoor(p);
    const d = await doorOf(p);
    C.check('seen: three won emblems this phone has not shown: the door says "34 of 94" and "3 new" in clay', !!d && d.v === '34 of 94' && d.nw === '3 new', JSON.stringify(d));
    const clay = await p.evaluate(() => getComputedStyle(document.querySelector('#achievements-row-wrap .pg-new')).color);
    C.check('seen: the "3 new" has its own colour (stage 4: the new-badge colour, not the old clay)', /rgb\(\d+, \d+, \d+\)/.test(clay) && clay !== 'rgb(0, 0, 0)', clay);
    // (2026-12-14, Results redesigned) the level (medal, Level 24, bar, next level) moved to the athlete card on Results; the tool keeps its word and the three newest emblems
    C.check('seen: the Achievements tool in Results: the word Achievements, no level bar (it is on the athlete card, checked in results-redesign.js), the three newest emblems drawn, no big share button, no other door on Progress',
      d.s === 'Achievements' && !d.lv && !d.medal && !d.xp && !d.newest && d.badges.length === 3 && d.svgs === 3 && await p.evaluate(() => !document.querySelector('.cs-card .cs-share') && document.querySelectorAll('#career-courts-wrap .hrow, #career-moments-wrap .hrow').length === 0)
      , JSON.stringify(d));
    await goProgress(p);
    C.check('seen: the Progress tab carries a dot, and no number', await dotOn(p) && (await p.evaluate(() => document.querySelector('#global-tabs .nav-item[data-tab="plan"] .nav-dot').textContent === '')));
    await goCab(p);
    const n = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#ach-body .tr-hero .tr-bd')].map(c => c.querySelector('.tr-bn').textContent + (c.querySelector('.tr-new') ? ' NEW' : '')), dots: [...document.querySelectorAll('#ach-body .cab-cell .cab-dot')].map(d => d.closest('.cab-cell').dataset.k).sort() }));
    C.check('seen: Your newest badges show the three with New, and each carries a clay dot in its section', n.cards.length === 3 && n.cards.every(c => / NEW$/.test(c)) && n.dots.join() === 'mark:century:1,moving_up,rematch_won', JSON.stringify(n));
    C.check('seen: opening the cabinet marks everything on it as seen: the key holds all 34 won and the dot is gone', Object.keys(await seenKeys(p)).length === 31 && !(await dotOn(p)), JSON.stringify(Object.keys(await seenKeys(p)).length));
    await tap(p, '#ach-body .cab-cell[data-k="moving_up"]');
    C.check('seen: opening an emblem takes its dot', (await p.evaluate(() => !document.querySelector('#ach-body .cab-cell[data-k="moving_up"] .cab-dot'))) && (await p.evaluate(() => document.querySelectorAll('#ach-body .cab-cell .cab-dot').length)) === 2);
    await back(p);
    await goProgress(p);
    const d2 = await doorOf(p);
    C.check('seen: back on Progress there is nothing new, the door says so and the tab has no dot', d2.nw === '' && !(await dotOn(p)), JSON.stringify(d2));
    await goCab(p);
    C.check('seen: the next visit has no New tag and no dot', await p.evaluate(() => !document.querySelector('#ach-body .tr-new') && !document.querySelector('#ach-body .cab-dot')));
    C.check('seen: the list is this phone\'s own: never in the synced snapshot', await p.evaluate(id => !Object.keys(_snapshot()).some(k => /cabseen|lvseen/.test(k)) && !!localStorage.getItem(id + '_cabseen'), H.ID));
    await ctx.close();
  }
  // a tap on the Achievements row opens the cabinet (2026-10-25: the row replaced the door on Progress)
  {
    const { ctx, p } = await openMe(browser, {});
    await waitDoor(p);
    await p.evaluate(() => document.querySelector('#achievements-row-wrap .tw').click());
    await H.until(p, () => !!document.querySelector('#screen-achievements.active'), 3000);
    const scr = await screenNow(p);
    C.check('today: a tap on the Achievements row opens the cabinet', scr === 'screen-achievements', scr);
    await ctx.close();
  }
  // Home's habits page, "From your habits": opens the cabinet on its Habits shelf (filter All, scrolled to the Habits section), 2026-10-25
  {
    const { ctx, p } = await openMe(browser, { seed: { aa_cab_filter: 'won' } });
    await waitDoor(p);
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => !!document.querySelector('#screen-habits.active .hrow'), 3000);
    const has = await p.evaluate(() => !![...document.querySelectorAll('#screen-habits .hrow')].find(x => /From your habits/.test(x.textContent)));
    await p.evaluate(() => { localStorage.setItem('aa_cab_filter', 'won'); const b = [...document.querySelectorAll('#screen-habits .hrow')].find(x => /From your habits/.test(x.textContent)); if (b) b.click(); });
    // the cabinet opens and scrolls to its Habits section
    await H.until(p, () => { const sec = [...document.querySelectorAll('#screen-achievements.active #ach-body .cab-sec')].find(x => ((x.querySelector('.cab-t') || {}).textContent || '').trim() === 'Habits'); const t = sec && sec.getBoundingClientRect().top; return sec && t >= -2 && t < innerHeight * 0.5; }, 3000);
    await H.settle(p);
    const sh = await p.evaluate(() => { const sec = [...document.querySelectorAll('#ach-body .cab-sec')].find(x => ((x.querySelector('.cab-t') || {}).textContent || '').trim() === 'Habits'); const r = sec && sec.getBoundingClientRect();
      return { screen: (document.querySelector('.screen.active') || {}).id, pressed: [...document.querySelectorAll('#ach-body .cab-chip[aria-pressed="true"]')].map(b => b.textContent).join(), sec: !!sec, top: r ? Math.round(r.top) : null, vh: innerHeight }; });
    C.check('habits: "From your habits" opens the cabinet on the Habits shelf: filter set to All, scrolled to the Habits section',
      has && sh.screen === 'screen-achievements' && sh.pressed === 'All' && sh.sec && sh.top >= -2 && sh.top < sh.vh * 0.5, JSON.stringify([has, sh]));
    await ctx.close();
  }
  // no answer: no door, no page, nothing else changes
  {
    const { ctx, p } = await openMe(browser, { noAch: true });
    await H.until(p, () => (window.__STUB.calls || []).indexOf('rpc:get_achievements') >= 0, 8000);   // the question went (and got no answer)
    await H.settle(p);
    await goProgress(p);
    const o = await p.evaluate(() => ({ door: !!document.querySelector('#achievements-row-wrap .tw'), medal: true }));
    C.check('today: no get_achievements answer: no Achievements row in Results (the level lives in the cabinet and on that row)', !o.door, JSON.stringify(o));
    C.check('today: no answer: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 2. THE SERVER OF RULEBOOK 11: the 33 new ids, done_on, xp_won, times
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function staged(browser, C) {
  const ach = achFx({ stage: true }), by = id => ach.items.find(i => i.id === id);
  const { ctx, p } = await openMe(browser, { stage: true });
  await waitDoor(p);
  const d = await doorOf(p);
  C.check('stage: the 33 new ids are back-filled as won and are exactly what is new: "50 of 127" and "16 new"', !!d && d.v === '50 of 127' && d.nw === '16 new', JSON.stringify(d));
  C.check('stage: the Progress tab has its dot', await dotOn(p));
  await goCab(p);
  const g = await p.evaluate(() => ({ line: document.getElementById('ach-line').textContent, cells: document.querySelectorAll('#ach-body .cab-cell').length,
    all33: ['sessions_3', 'sessions_400', 'weeks_7', 'months_9', 'bests_75', 'month_one', 'year_two', 'down_under', 'calendar_slam', 'nowruz', 'yalda', 'early_bird', 'night_owl'].every(k => !!document.querySelector('#ach-body .cab-cell[data-k="' + k + '"]')),
    latest: [...document.querySelectorAll('#ach-body .tr-hero .tr-bd')].length, news: document.querySelectorAll('#ach-body .tr-hero .tr-new').length, dots: document.querySelectorAll('#ach-body .cab-cell .cab-dot').length,
    secs: [...document.querySelectorAll('#ach-body .cab-sec')].map(s => s.dataset.sec) }));
  C.check('stage: the page counts them: "50 won · 77 to win", 127 emblems', g.line === '50 won · 77 to win' && g.cells === 127 && g.all33, JSON.stringify([g.line, g.cells, g.all33]));
  C.check('stage: the shelf holds three of the new ones, each with New; every new one keeps its dot in the collection', g.latest === 3 && g.news === 3 && g.dots === 16, JSON.stringify([g.latest, g.news, g.dots]));
  C.check('stage: one row per family, then the level medals and Honours', g.secs.join() === 'sessions,streaks,stronger,comebacks,habits,amir,trophies,level,honours', g.secs.join(' | '));
  // done_on is the day shown; xp_won 0 shows no XP; times
  const s3 = by('sessions_3'), subs = await p.evaluate(() => ({ s3: document.querySelector('.cab-cell[data-k="sessions_3"] .cab-s').textContent, held: document.querySelector('.cab-cell[data-k="held"] .cab-s').textContent, b2b: document.querySelector('.cab-cell[data-k="back_to_back"] .cab-s').textContent }));
  C.check('stage: an emblem shows the day the work was DONE (done_on), "11 times" where times says so', subs.s3 === dayT(s3.done_on) && subs.held === '11 times' && subs.b2b === '4 times', JSON.stringify([subs, s3.done_on]));
  await tap(p, '#ach-body .cab-cell[data-k="sessions_3"]');
  const m0 = await p.evaluate(() => ({ meta: document.querySelector('#hist-overlay .cab-meta').textContent.trim(), t: document.querySelector('#hist-overlay .readiness-title').textContent }));
  C.check('stage: a back-filled one says "Won <the day it was done>" and no XP (xp_won is 0)', m0.t === '3 Sessions' && m0.meta === 'Won ' + dayT(s3.done_on), JSON.stringify(m0));
  await back(p);
  await tap(p, '#ach-body .cab-cell[data-k="held"]');
  const m1 = await p.evaluate(() => ({ meta: document.querySelector('#hist-overlay .cab-meta').textContent.trim(), times: (document.querySelector('#hist-overlay .cab-times') || {}).textContent }));
  C.check('stage: one won after the seed says "+100 XP" (xp_won) and "Won 11 times"', m1.meta === 'Won ' + dayT(by('held').day) + ' · +100 XP' && m1.times === 'Won 11 times', JSON.stringify(m1));
  await back(p);
  // a not-won new one: weeks, with the way to the session
  await tap(p, '#ach-body .cab-cell[data-k="months_4"]');
  const m2 = await p.evaluate(() => ({ kind: document.querySelector('#hist-overlay .cab-sh-kind').textContent, meta: [...document.querySelectorAll('#hist-overlay .cab-meta')].map(e => e.textContent.trim()), btn: (document.querySelector('#hist-overlay .cab-go') || {}).textContent || document.querySelector('#hist-overlay .cab-go').getAttribute('aria-label'), rule: document.querySelector('#hist-overlay .cab-sh-p').textContent }));
  C.check('stage: "4 Months in a Row": Consistency · Clay, "12 of 16 weeks", "+800 XP when you win it", Open Next up', m2.kind === 'Consistency · Clay' && m2.meta.join('|') === '12 of 16 weeks|+800 XP when you win it' && /^Open Next up: Day \d+$/.test(m2.btn) && m2.rule === '16 training weeks held in a row.', JSON.stringify(m2));
  await back(p);
  // an id the emblem map does not know goes into Trophies with the plain drawing
  await p.evaluate(() => { MOM_T.ach.items.push({ id: 'made_up_one', name: 'Made Up One', meaning: 'commitment', rule: 'Do the made-up thing.', caption: 'Made up.', xp: 120, size: 'win', day: '2026-10-01' }); renderAchievements(); });
  const u = await p.evaluate(() => { const c = document.querySelector('#ach-body .cab-cell[data-k="made_up_one"]'); return c ? { sec: c.closest('.cab-sec').querySelector('.cab-t').textContent, svg: !!c.querySelector('svg'), l: c.querySelector('.cab-l').textContent } : null; });
  C.check('stage: an id the emblem map does not know sits in Trophies with the fallback drawing', !!u && u.sec === 'Trophies' && u.svg && u.l === 'Made Up One', JSON.stringify(u));
  await p.evaluate(() => { MOM_T.ach.items.pop(); renderAchievements(); });
  // the filter: kept on this phone, never synced
  await tap(p, '#ach-body .cab-chip:nth-child(2)');
  await p.evaluate(() => document.querySelectorAll('#ach-body .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p);
  const f1 = await p.evaluate(() => ({ stored: localStorage.getItem('aa_cab_filter'), pressed: [...document.querySelectorAll('#ach-body .cab-chip[aria-pressed="true"]')].map(b => b.textContent).join(), ghosts: [...document.querySelectorAll('#ach-body .cab-cell')].filter(c => /Not won yet/.test(c.getAttribute('aria-label'))).length,
    cells: document.querySelectorAll('#ach-body .cab-cell').length, medals: document.querySelectorAll('#ach-body .cab-cell[data-k^="level:"]').length, synced: Object.keys(_snapshot()).some(k => /cab_filter/.test(k)) }));
  C.check('filter: Earned shows only what is won (50 emblems, the three medals reached), keeps the choice on the phone and never syncs it', f1.stored === 'won' && f1.pressed === 'Earned' && f1.ghosts === 0 && f1.cells === 50 && f1.medals === 3 && !f1.synced, JSON.stringify(f1));
  await tap(p, '#ach-body .cab-chip:nth-child(3)');
  await p.evaluate(() => document.querySelectorAll('#ach-body .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p);
  const f2 = await p.evaluate(() => ({ cells: document.querySelectorAll('#ach-body .cab-cell').length, wonOnes: [...document.querySelectorAll('#ach-body .cab-cell')].filter(c => !/Not won yet/.test(c.getAttribute('aria-label'))).length }));
  C.check('filter: To win shows only what is left (77 including the 8 medals not reached)', f2.cells === 77 && f2.wonOnes === 0, JSON.stringify(f2));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
  await goCab(p);
  C.check('filter: the choice is still there after the app is opened again', (await p.evaluate(() => [...document.querySelectorAll('#ach-body .cab-chip[aria-pressed="true"]')].map(b => b.textContent).join())) === 'To win');
  await tap(p, '#ach-body .cab-chip:nth-child(1)');
  // a kind chosen on this phone before the Trophy Room (the four kinds were the filter until 2026-12-15) opens on All
  await p.evaluate(() => { localStorage.setItem('aa_cab_filter', 'progress'); _cabFilter = null; renderAchievements(); }); await H.settle(p);
  C.check('filter: a kind kept from before opens on All', (await p.evaluate(() => [...document.querySelectorAll('#ach-body .cab-chip[aria-pressed="true"]')].map(b => b.textContent).join())) === 'All');
  C.check('stage: no page errors', !p.errs.length, JSON.stringify(p.errs));
  await ctx.close();
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 3. THE BIG MOMENT: an achievement's and a mark's emblem as the hero, and a new level medal every tenth level
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function moments(browser, C, OUT) {
  const TODAY = at(0);
  const heroOf = p => p.evaluate(() => { const m = document.querySelector('.hl-moment'); const q = s => { const e = m && m.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
    return m ? { eb: q('.hl-m-eyebrow'), t: q('.hl-m-title'), sub: q('.hl-m-sub'), em: !!m.querySelector('.hl-m-em svg'), num: !!m.querySelector('.hl-m-num'), card: !!m.querySelector('.hl-m-card'), words: q('.hl-m-sheet p, .hl-m-half p'), btns: [...m.querySelectorAll('.hl-m-go, .hl-m-crew, .hl-m-skip')].map(b => b.textContent.trim()),
      has: !!m.querySelector('.hl-m-em svg'), side: document.documentElement.scrollWidth - innerWidth } : null; });
  const crewOn = { athlete_id: H.ID, at: new Date().toISOString(), days: 7, kinds: ['achievement', 'level'], me: { answer: 'yes', name: 'Alex R.', on_board: true, under13: false, can_post: true, photos_left: 3, posts_left: 10, kinds: { achievement: true, level: true } },
    honours: { month: null, rows: [] }, items: [] };
  // an achievement: its emblem over the rays, its name, its line, Amir's words, Share it, Tell the crew
  {
    const prof = rwProfile(xpForLevel(24), { owned: { 'achievement:big_apple': TODAY }, badges: shelfRows(), achievements: [], moments: [R.mom('achievement:big_apple', 'milestone', true, 150, { kind: 'achievement', name: 'Big Apple', meaning: 'commitment', caption: 'You trained while New York played.', date: TODAY })] });
    const { ctx, p } = await openMe(browser, { stage: true, profile: prof, stub: { bell: JSON.parse(JSON.stringify(crewOn)) } });
    await momentIn(p);
    const h = await heroOf(p);
    C.check('moment: an achievement\'s emblem is the hero (no big number, no small card), its kind, its name, its line, Amir\'s words, Share it',
      !!h && h.has && h.em && !h.num && !h.card && h.eb === 'Commitment' && h.t === 'Big Apple' && h.sub === 'You trained while New York played.' && h.words === 'That took weeks. It stays yours.' && h.btns[0] === 'Share it', JSON.stringify(h));
    await bellNow(p); await H.until(p, () => { const b = document.querySelector('.hl-m-crew'); return !!b && !b.hidden; }, 8000);   // Tell the crew shows once the Bell has answered
    C.check('moment: Tell the crew is still offered, with its line', (await p.evaluate(() => (document.querySelector('.hl-m-crew') || {}).dataset.line)) === 'Just won Big Apple. You trained while New York played.');
    await p.screenshot({ path: path.join(OUT, 'moment-achievement-390.png') }).catch(() => {});
    // Share it opens the achievement card with the emblem in it
    await tap(p, '.hl-m-go');
    const sp = await p.evaluate(() => { const s = (typeof _SHARE !== 'undefined' && _SHARE) || null; return { open: !!document.querySelector('#hist-overlay.visible .hl-prev'), spec: window._lastShareSpec || null }; });
    C.check('moment: Share it opens the share sheet', sp.open);
    C.check('moment: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // a mark: the tier's emblem, not the big number
  {
    const m1 = R.mom('badge:held_weeks:3', 'milestone', true, 600, R.badgeSpec('Hold Serve', 'consistency', 'emerald', 3, 12, '12 weeks in a row. You keep showing up.', at(-1)));
    const prof = rwProfile(xpForLevel(24), { moments: [m1], owned: { 'badge:held_weeks:3': at(0) }, badges: shelfRows(), achievements: [] });
    const { ctx, p } = await openMe(browser, { profile: prof });
    await momentIn(p);   // the bar closes itself after 3 s: tap it soon, never after a sleep
    C.check('moment: a mark\'s next tier is a small bar at the top (round 8), not the full screen', await p.evaluate(() => !!document.querySelector('.hl-moment.is-bar .hl-m-bar') && !document.querySelector('.hl-m-hero')));
    await tap(p, '.hl-m-bar'); await H.until(p, () => !!document.querySelector('.hl-moment:not(.is-bar) .hl-m-title'), 3000); await H.settle(p);
    const h = await heroOf(p);
    C.check('moment: a mark\'s tier shows its emblem, "12 weeks in a row", the next mark, Amir\'s line, Share the card; the number is in the emblem, so no big number',
      !!h && h.has && h.em && !h.num && !h.card && h.eb === 'A new mark' && h.t === '12 weeks in a row' && h.words === 'Every session, 12 weeks running. Keep it boring.' && h.btns[0] === 'Share the card', JSON.stringify(h));
    await ctx.close();
  }
  // a new level medal: only a tenth level opens it
  {
    const lowerXp = xpForLevel(29), upperXp = xpForLevel(30);
    const { ctx, p } = await openMe(browser, { profile: rwProfile(lowerXp, { badges: shelfRows(), achievements: [] }), stub: { bell: JSON.parse(JSON.stringify(crewOn)) } });
    await firstLook(p);
    C.check('level: the first look on a phone opens no moment and only notes the medal it is on (level 29: the 20s)', (await noMoment(p)) && JSON.stringify(await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem(id + '_lvseen') || '{}')), H.ID)) === '["20"]');
    // 29 → 30: a new medal
    await p.evaluate(s => { const c = JSON.parse(localStorage.getItem('__stubcfg')); c.profile = JSON.parse(s); localStorage.setItem('__stubcfg', JSON.stringify(c)); window.__STUB.profile = c.profile; }, JSON.stringify(rwProfile(upperXp, { badges: shelfRows(), achievements: [] })));
    await p.evaluate(() => refreshCareer());   // async: evaluate waits for the answer, and the moment is decided in it
    await momentIn(p, 6000);
    const h = await heroOf(p);
    C.check('level: crossing 30 opens the full-screen moment with the medal: "Level up · a new medal", "Level 30", the decade\'s name, from 30 to 39, when the next comes; Share it and Tell the crew',
      !!h && h.has && h.em && !h.card && h.eb === 'Level up · a new medal' && h.t === 'Level 30' && h.sub === 'Terracotta, from 30 to 39. The next medal comes at 40.' && h.btns.join('|') === 'Share it|Tell the crew|Not now' && !h.words, JSON.stringify(h));
    C.check('level: Tell the crew\'s one line, and it is kept on this phone as shown (the 30s)', (await p.evaluate(() => document.querySelector('.hl-m-crew').dataset.line)) === 'Just reached level 30.'
      && JSON.stringify(await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem(id + '_lvseen') || '{}')).sort(), H.ID)) === '["10","20","30"]');
    await p.screenshot({ path: path.join(OUT, 'moment-level-390.png') }).catch(() => {});
    await tap(p, '.hl-m-go');
    C.check('level: Share it is the level card in the share sheet', await p.evaluate(() => !!document.querySelector('#hist-overlay.visible .hl-prev')) && !(await p.$('.hl-moment')));
    await back(p);
    // and not again
    await p.evaluate(() => refreshCareer());
    C.check('level: not again, and a level between (31) opens nothing', await noMoment(p));
    await p.evaluate(s => { window.__STUB.profile = JSON.parse(s); }, JSON.stringify(rwProfile(xpForLevel(31), { badges: shelfRows(), achievements: [] })));
    await p.evaluate(() => refreshCareer());
    C.check('level: level 31 on the same medal is no moment', (await noMoment(p)) && !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // a new athlete: level 9 → 10 is a moment, and the first look at level 1 to 9 notes the chalk medal
  {
    const { ctx, p } = await openMe(browser, { profile: rwProfile(xpForLevel(9), { badges: [], achievements: [] }) });
    await firstLook(p);
    await p.evaluate(s => { window.__STUB.profile = JSON.parse(s); }, JSON.stringify(rwProfile(xpForLevel(10), { badges: [], achievements: [] })));
    await p.evaluate(() => refreshCareer());
    await momentIn(p, 6000);
    const h = await heroOf(p);
    C.check('level: a new athlete reaching 10 gets the Slate medal: "Level 10", "Slate, from 10 to 19. The next medal comes at 20."', !!h && h.t === 'Level 10' && h.sub === 'Slate, from 10 to 19. The next medal comes at 20.', JSON.stringify(h));
    await ctx.close();
  }
  // never in the demo or the coach's preview; never over another moment
  for (const [name, query] of [['demo', '?client=demo'], ['coach preview', '?client=rel01_athlete&preview=1']]) {
    const { ctx, p } = await openMe(browser, { query: undefined, opts: { query }, profile: rwProfile(xpForLevel(30), { badges: [], achievements: [] }) });
    await H.settle(p);   // the demo and the preview never ask for the profile (refreshCareer returns at once)
    C.check(`level: ${name}: no moment`, await noMoment(p));
    await ctx.close();
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 4. SOMEONE ELSE'S PAGE: the level medal on their face, Trophies (won only, with the faces that cheered), All ›
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ck = n => 'a0000000-0000-4000-8000-0000000000' + String(n).padStart(2, '0');
function bellFx() {
  const now = Date.now(), iso = ms => new Date(ms).toISOString();
  const kinds = { level: true, week: true, mark: true, achievement: true, best: true, cycle: true, honour: true, open: true };
  const crew = [['Alex R.', 1, 24, true], ['Sam R.', 7, 27], ['Mina S.', 2, 14], ['Reza K.', 3, 22], ['Leila M.', 6, 9], ['Omid P.', 8, 5]].map(([who, n, lv, me]) => ({ who, me: !!me, ck: ck(n), fv: null, lv, since: '2026-10-19' }));
  return { lounge: 1, athlete_id: H.ID, at: iso(now), days: 7, kinds: Object.keys(kinds), me: { answer: 'yes', name: 'Alex R.', on_board: true, under13: false, can_post: true, photos_left: 3, posts_left: 10, ck: ck(1), fv: null, kinds },
    week: { members: 6, sessions: 14, held: 3 }, crew, honours: { month: '2026-09-01', rows: [] },
    items: [
      { t: 'line', key: ck(2) + ':a', who: 'Mina S.', me: false, ck: ck(2), fv: null, at: iso(now - 3600e3), kudos: { n: 0, mine: false, names: [] }, parts: [{ k: 'achievement', id: 'big_apple', name: 'Big Apple' }] },
      { t: 'line', key: ck(3) + ':b', who: 'Reza K.', me: false, ck: ck(3), fv: null, at: iso(now - 7200e3), kudos: { n: 0, mine: false, names: [] }, parts: [{ k: 'mark', item: 'century', at: 50 }] },
      { t: 'line', key: ck(6) + ':c', who: 'Leila M.', me: false, ck: ck(6), fv: null, at: iso(now - 9000e3), kudos: { n: 0, mine: false, names: [] }, parts: [{ k: 'level', n: 9 }] }] };
}
function samPage() {
  const s = (n, who) => ({ ck: ck(n), who, fv: null });
  const A = (id, name, day, signed, n) => ({ id: 'achievement:' + id, name, day, size: 'win', signed: signed || [], signed_n: n != null ? n : (signed || []).length });
  return { lv: 27, numbers: { weeks: { now: 15, best: 15 }, sessions: 88, bests: 19 }, cheers: { total: 42, season: 4, recent: [] },
    achievements: [A('night_owl', 'Night Owl', at(-3), [s(2, 'Mina S.'), s(3, 'Reza K.'), s(6, 'Leila M.')], 9), A('sessions_75', '75 Sessions', at(-9), [s(2, 'Mina S.')], 3), A('flawless', 'Flawless', at(-15), [s(3, 'Reza K.'), s(2, 'Mina S.'), s(8, 'Omid P.')], 12),
      A('the_lawns', 'The Lawns', at(-20)), A('red_clay', 'Red Clay', at(-30)), A('nowruz', 'Nowruz', at(-60)), A('by_the_book', 'By the Book', at(-70)), A('first_cycle', 'First Cycle', at(-90)), A('rematch_won', 'Rematch Won', at(-100)),
      A('held', 'Held', at(-120)), A('weeks_5', '5 Weeks in a Row', at(-110)), A('months_4', '4 Months in a Row', at(-40)),
      // stage105: a mark's step is a trophy on a Player Page too (the id is the award id: badge, then the step 1 to 5)
      { id: 'badge:century:2', name: 'Century', day: at(-5), size: 'milestone', signed: [], signed_n: 0 }, { id: 'badge:century:1', name: 'Century', day: at(-80), size: 'highlight', signed: [], signed_n: 0 }] };
}
async function player(browser, C, OUT) {
  const mk = o => openMe(browser, Object.assign({ stage: true, stub: { bell: bellFx(), crewPages: { [ck(7)]: samPage() } } }, o || {}));
  const { ctx, p } = await mk();
  await crewTab(p);
  await toPlayer(p, ck(7));
  const g = await p.evaluate(() => ({ medal: !!document.querySelector('#crewplayer-body .pl-lvm svg'), chip: !!document.querySelector('#crewplayer-body .pl-lv'), medalLab: (document.querySelector('#crewplayer-body .pl-lvm') || {}).getAttribute && document.querySelector('#crewplayer-body .pl-lvm').getAttribute('aria-label'),
    secs: [...document.querySelectorAll('#crewplayer-body .prog-sec')].map(e => e.textContent.replace(/\s+/g, ' ').trim()), cells: [...document.querySelectorAll('#crewplayer-body .cab-cell')].map(c => ({ l: c.querySelector('.cab-l').textContent, s: (c.querySelector('.cab-s') || {}).textContent, btn: c.tagName === 'BUTTON', faces: c.querySelectorAll('.pl-stk > *').length, more: (c.querySelector('.pl-mo') || {}).textContent })),
    all: (document.querySelector('#crewplayer-body .cab-all') || {}).textContent, allChev: !!document.querySelector('#crewplayer-body .cab-all .rd-chev'), ghosts: document.querySelectorAll('#crewplayer-body .cab-cell svg').length && [...document.querySelectorAll('#crewplayer-body .cab-cell svg')].filter(s => s.innerHTML.indexOf('var(--ghost') >= 0).length, side: document.documentElement.scrollWidth - innerWidth }));
  C.check('player: their level medal is on the corner of their face (the LV chip is gone)', g.medal && !g.chip && g.medalLab === 'Level 27', JSON.stringify([g.medal, g.chip, g.medalLab]));
  C.check('player: "Trophies · 17" (14 won, two of them a mark step, and the 3 level medals they have reached), and All with the drawn chevron (UI-P3-1: no typed ›)', g.secs.indexOf('Trophies · 17') >= 0 && g.all === 'All' && g.allChev, JSON.stringify([g.secs, g.all, g.allChev]));
  // Amir, 2026-10-25: "we dont need to see who cheered for their trophy": no faces, no +N, every trophy a button to what it is
  C.check('player: their three newest, newest first: Night Owl, the 50 sessions step of Century, 75 Sessions; no faces of who cheered, each a button',
    JSON.stringify(g.cells.map(c => c.l)) === JSON.stringify(['Night Owl', '50 sessions', '75 sessions']) && g.cells.every(c => c.btn && c.faces === 0 && !c.more), JSON.stringify(g.cells));
  C.check('player: nothing on the page says who cheered a trophy', !(await p.evaluate(() => /every cheer|Cheered by/.test(document.getElementById('crewplayer-body').textContent))));
  C.check('player: only what they have won: every emblem is in colour, none is a ghost', g.ghosts === 0 && g.side <= 0, JSON.stringify([g.ghosts, g.side]));
  await p.screenshot({ path: path.join(OUT, 'player-top-390.png') }).catch(() => {});
  await p.evaluate(() => { const e = document.querySelector('#crewplayer-body .cab-trh'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90); }); await H.settle(p);
  await p.screenshot({ path: path.join(OUT, 'player-trophies-390.png') }).catch(() => {});
  // a trophy opens what it is: its emblem, its name, what it asks for, and who won it when (no Share, no Tell the crew: those are the winner's)
  // The rule comes from the achievements catalogue (get_achievements() -> MOM_T.ach, read by achItems()), which arrives after the page paints: a tap before it
  // lands opens the sheet with rule "" (the flake). Wait for the catalogue to hold Night Owl's rule, then tap; what the check asserts is unchanged.
  await p.waitForFunction(() => { const c = achItems().find(x => String(x.id) === 'night_owl'); return !!(c && (c.rule || c.caption)); }, null, { timeout: 15000 }).catch(() => null);
  await tap(p, '#crewplayer-body .cab-cell');
  const ts = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { t: (m.querySelector('.readiness-title') || {}).textContent, em: !!m.querySelector('.cab-sh-em svg'),
    rule: (m.querySelector('.cab-sh-p') || {}).textContent || '', meta: (m.querySelector('.cab-meta') || {}).textContent || '', btns: m.querySelectorAll('.cab-go, .cab-tell').length }; });
  C.check('player: a trophy opens what it is: Night Owl, its emblem, its rule, "Won by Sam" and the day, and no Share or Tell the crew',
    (await sheetOpen(p)) && ts.t === 'Night Owl' && ts.em && /after 9 at night/.test(ts.rule) && /^Won by Sam · \d+ [A-Z][a-z]{2}$/.test(ts.meta) && ts.btns === 0, JSON.stringify(ts));
  await back(p);
  // stage105: the 50 sessions step opens as what it is, a mark's step, the way an achievement does
  await tap(p, '#crewplayer-body .cab-cell[data-aid="badge:century:2"]');
  const ms = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { t: (m.querySelector('.readiness-title') || {}).textContent, em: !!m.querySelector('.cab-sh-em svg'),
    kind: (m.querySelector('.cab-sh-kind') || {}).textContent || '', rule: (m.querySelector('.cab-sh-p') || {}).textContent || '', meta: (m.querySelector('.cab-meta') || {}).textContent || '', btns: m.querySelectorAll('.cab-go, .cab-tell').length }; });
  C.check('player: the 50 sessions step opens: its emblem, "Commitment", "Finish 50 sessions with Amir.", "Won by Sam", and no Share or Tell the crew',
    (await sheetOpen(p)) && ms.t === '50 sessions with Amir' && ms.em && /^Commitment/.test(ms.kind) && ms.rule === 'Finish 50 sessions with Amir.' && /^Won by Sam · \d+ [A-Z][a-z]{2}$/.test(ms.meta) && ms.btns === 0, JSON.stringify(ms));
  // All ›: the whole shelf, won only, grouped by the same sections, the level medals first
  await tap(p, '#crewplayer-body .cab-all');
  const a = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { t: m.querySelector('.readiness-title').textContent, sub: m.querySelector('.readiness-sub').textContent, keys: [...m.querySelectorAll('.cab-pl-k')].map(e => e.textContent.trim()),
    cells: m.querySelectorAll('.cab-cell').length, ghosts: [...m.querySelectorAll('.cab-cell svg')].filter(s => s.innerHTML.indexOf('var(--ghost') >= 0).length, medals: [...m.querySelectorAll('.cab-pl-k')][0] && [...m.querySelectorAll('.cab-grid')][0].querySelectorAll('.cab-cell').length }; });
  C.check('player: All › is their whole shelf: "Sam\'s trophies", 17 won, the level medals first (1, 10, 20), then Sessions, Streaks, Habits… won only, no ghosts',
    a.t === 'Sam\'s trophies' && a.sub === '17 won so far.' && a.keys[0] === 'Level medals' && a.medals === 3 && a.cells === 17 && a.ghosts === 0 && a.keys.length >= 5, JSON.stringify(a));
  await p.screenshot({ path: path.join(OUT, 'player-all-390.png') }).catch(() => {});
  await back(p);
  // their own switches decide: achievements off, level off
  const off = await openMe(browser, { stage: true, stub: { bell: bellFx(), crewPages: { [ck(7)]: Object.assign(samPage(), { achievements: [], lv: null }) } } });
  await crewTab(off.p);
  await toPlayer(off.p, ck(7));
  const o2 = await off.p.evaluate(() => ({ trophies: !!document.querySelector('#crewplayer-body .cab-trh'), medal: !!document.querySelector('#crewplayer-body .pl-lvm') }));
  C.check('player: what they switched off is not there: no Trophies, no medal', !o2.trophies && !o2.medal, JSON.stringify(o2));
  await off.ctx.close();
  // your own page: the medal, Trophies, and "Only you" on what the crew cannot see
  const own = await mk({ stub: { bell: Object.assign(bellFx(), { me: Object.assign(bellFx().me, { kinds: { level: false, achievement: false } }) }), crewPages: { me: Object.assign(samPage(), { kinds: { level: false, achievement: false } }) } } });
  await crewTab(own.p);
  await toPlayer(own.p, 'me');
  const o3 = await own.p.evaluate(() => ({ secs: [...document.querySelectorAll('#crewplayer-body .prog-sec')].map(e => e.textContent.replace(/\s+/g, ' ').trim()), lvl: (document.querySelector('#crewplayer-body .pl-lvl') || {}).textContent, medal: !!document.querySelector('#crewplayer-body .pl-lvm svg') }));
  C.check('player: on your own page a switched-off level and achievements still show, each marked Only you', o3.medal && /Level medal\s*Only you/.test(o3.lvl || '') && o3.secs.some(s => /^Trophies · \d+\s*Only you$/.test(s)), JSON.stringify(o3));
  await own.ctx.close();
  // 320 px and dark
  for (const dark of [false, true]) {
    const x = await mk({ w: 320, opts: { dark } });
    await crewTab(x.p);
    await toPlayer(x.p, ck(7));
    const f = await x.p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, right: Math.max(...[...document.querySelectorAll('#crewplayer-body .cab-cell')].map(c => c.getBoundingClientRect().right)) }));
    C.check(`player: 320px${dark ? ' dark' : ''}: Trophies fit, no sideways scroll`, f.side <= 0 && f.right <= 320, JSON.stringify(f));
    await x.ctx.close();
  }
  // the Bell (Amir, 2026-10-25: "every achievement that any one gets in crew should be clickable"). Since 2026-11-20 (moment cards, direction A) a moment is a CARD with
  // the cabinet's own emblem as its badge, so the 2026-10-25 line "we dont need the medal of it on the crew screen" no longer holds; the achievement's and the mark's
  // badge is still the button that opens what it is, and a level card's badge is a picture with no button. (scripts/headless/crew.js, section 21, checks the cards in full.)
  const bl = await mk();
  await crewTab(bl.p);
  await bl.p.evaluate(() => goTo('crew')); await H.until(bl.p, () => document.querySelectorAll('#crew-body .cr-line').length >= 3, 5000); await H.settle(bl.p);
  const b = await bl.p.evaluate(() => [...document.querySelectorAll('#crew-body .cr-line')].map(l => ({ t: (l.querySelector('.cr-mcbig') || {}).textContent || '', card: l.classList.contains('cr-mc'), svg: !!l.querySelector('.cr-mcb svg.aae, .cr-mmo svg.aae'), link: !!l.querySelector('button.cr-mcb, button.cr-mmo') })));
  C.check('crew: every moment is a card with an emblem for its badge; the achievement and the mark badges are buttons, a level card\'s is not', b.length === 3 && b.every(x => x.card && x.svg) && b[0].link && b[1].link && !b[2].link, JSON.stringify(b));
  await bl.p.screenshot({ path: path.join(OUT, 'crew-line-390.png') }).catch(() => {});
  for (const [i, want] of [[0, 'an achievement'], [1, 'a mark']]) {
    await bl.p.evaluate(n => document.querySelectorAll('#crew-body .cr-line')[n].querySelector('button.cr-mcb, button.cr-mmo').click(), i); await H.until(bl.p, () => document.getElementById('hist-overlay').classList.contains('visible'), 2000); await H.settle(bl.p);
    const s = await bl.p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), em: !!m.querySelector('.cab-sh-em svg'), t: (m.querySelector('.readiness-title') || {}).textContent || '', meta: (m.querySelector('.cab-meta') || {}).textContent || '' }; });
    C.check(`crew: tapping ${want}'s badge on a card opens what it is, with its emblem, name and who won it`, s.open && s.em && !!s.t && (/^Won by /.test(s.meta) || /^Won /.test(s.meta)), JSON.stringify(s));
    await back(bl.p);
  }
  // the emblem's sheet offers Tell the crew (one plain line, sent on the tap) while the athlete can post
  await bl.p.evaluate(() => goTo('achievements'));
  await H.until(bl.p, () => !!document.querySelector('#ach-body .cab-grid'), 8000);
  await tap(bl.p, '#ach-body .cab-cell[data-k="held"]');
  const tc = await bl.p.evaluate(() => { const b = document.querySelector('#hist-overlay .cab-tell'); return b ? { t: b.textContent.trim(), line: b.dataset.line } : null; });
  C.check('sheet: with the crew on, a won emblem offers Tell the crew with its one line, and nothing is posted before the tap', !!tc && tc.t === 'Tell the crew' && tc.line === 'Just won Held. Your first held week. Every session, on your days.' && (await calls(bl.p, 'crew_post')).length === 0, JSON.stringify(tc));
  await tap(bl.p, '#hist-overlay .cab-tell'); await H.until(bl.p, () => /crew knows/i.test((document.querySelector('#hist-overlay .cab-tell') || {}).textContent || ''), 3000);
  C.check('sheet: the tap puts that line on the Bell as a plain post and the button says so', (await calls(bl.p, 'crew_post')).length === 1 && /crew knows/i.test(await T(bl.p, '#hist-overlay .cab-tell')), await T(bl.p, '#hist-overlay .cab-tell'));
  await back(bl.p);
  C.check('crew: no page errors', !bl.p.errs.length, JSON.stringify(bl.p.errs));
  await bl.ctx.close();
  C.check('player: no page errors', !p.errs.length, JSON.stringify(p.errs));
  await ctx.close();
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 5. THE SHARE CARD draws the emblem
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function shareCard(browser, C, OUT) {
  const { ctx, p } = await openMe(browser, { stage: true });
  await waitDoor(p);
  await goCab(p);
  await tap(p, '#ach-body .cab-cell[data-k="big_apple"]');
  const r = await p.evaluate(async () => {
    const SC = await hlLib();
    const base = { kind: 'achievement', first: 'Alex', name: 'Big Apple', meaning: 'commitment', caption: 'You trained while New York played.', date: '2026-10-20' };
    const px = async spec => { const c = await SC.paint(spec, { size: 'story' }); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; return { c, d, w: c.width }; };
    const a = await px(base), b = await px(Object.assign({}, base, { emblem: { k: 'ach', id: 'big_apple' } }));
    let diff = 0, n = 0; for (let i = 0; i < a.d.length; i += 4 * 7) { n++; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 60) diff++; }
    const bad = await SC.paint(Object.assign({}, base, { emblem: { k: 'ach', id: 'no_such_one' } }), { size: 'story' });
    return { diff, n, bad: !!bad };
  });
  C.check('share card: an achievement\'s card with its emblem differs from the seal card where the seal was (and still draws with an unknown id)', r.diff > 300 && r.bad, JSON.stringify(r));
  const b64 = await p.evaluate(async () => { const SC = await hlLib(); const c = await SC.paint({ kind: 'achievement', first: 'Alex', name: 'Big Apple', meaning: 'commitment', caption: 'You trained while New York played.', date: '2026-10-20', emblem: { k: 'ach', id: 'big_apple' } }, { size: 'story' }); return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync(path.join(OUT, 'sharecard-achievement-emblem.png'), Buffer.from(b64, 'base64'));
  // with no signal the emblem still draws: the font and the gradients come from the page and this site's own files
  await ctx.setOffline(true);
  const off = await p.evaluate(async () => { const SC = await hlLib(); const base = { kind: 'achievement', first: 'Alex', name: 'Big Apple', meaning: 'commitment', caption: 'x', date: '2026-10-20' };
    const a = await SC.paint(base, { size: 'story' }), b = await SC.paint(Object.assign({}, base, { emblem: { k: 'ach', id: 'big_apple' } }), { size: 'story' });
    const da = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, db = b.getContext('2d').getImageData(0, 0, b.width, b.height).data; let diff = 0; for (let i = 0; i < da.length; i += 28) if (Math.abs(da[i] - db[i]) > 40) diff++; return diff; });
  C.check('share card: offline it still draws the emblem', off > 300, off);
  await ctx.setOffline(false);
  C.check('share card: no page errors', !p.errs.length, JSON.stringify(p.errs));
  await ctx.close();
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 6. EARLY BIRD AND NIGHT OWL: the moment a session was finished, p_session.fin
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function finish(browser, C) {
  const { toReady } = R;
  const saves = p => calls(p, 'save_session');
  const finishIt = async p => { await toReady(p); await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click()); await p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn'))); await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'save_session'), 5000); };
  // recordSessionToCloud is async and evaluate waits for it; then the new save_session call is in the stub's list
  const resave = async p => { const n = (await saves(p)).length; await p.evaluate(() => recordSessionToCloud('1')); await H.until(p, n => (window.__STUB.params || []).filter(x => x[0] === 'save_session').length > n, 3000, n); };
  const { ctx, p } = await openMe(browser, {});
  const t0 = new Date();
  await finishIt(p);
  const s1 = (await saves(p)), last = s1[s1.length - 1];
  const t1 = new Date();
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  C.check('fin: Done sends the local time it was finished in p_session.fin ("HH:MM")', !!last && /^\d{2}:\d{2}$/.test(last.p_session.fin) && [hm(t0), hm(t1)].indexOf(last.p_session.fin) >= 0, JSON.stringify(last && last.p_session.fin));
  // a later rating or note re-saves the same session: the same time, however late
  const fin0 = last.p_session.fin;
  await p.evaluate(() => { const t = loadTimer('1'); t.sessionEnd = Date.now() + 3 * 3600000; saveTimer('1', t); });   // the clock says something else now: the stamp must hold
  await resave(p);
  const s2 = await saves(p);
  C.check('fin: a re-save (a later rating, note or replay) says the same time and never "now"', s2.length > s1.length && s2[s2.length - 1].p_session.fin === fin0, JSON.stringify([fin0, s2[s2.length - 1].p_session.fin]));
  // a clock from before this stamp existed: its sessionEnd is read
  await p.evaluate(() => { const t = loadTimer('1'); delete t.fin; t.sessionEnd = new Date(2026, 9, 20, 6, 45).getTime(); saveTimer('1', t); });
  await resave(p);
  const s3 = await saves(p);
  C.check('fin: a timer from before reads its sessionEnd ("06:45")', s3[s3.length - 1].p_session.fin === '06:45', s3[s3.length - 1].p_session.fin);
  // unknown: no clock, or Done never pressed: the key is left out, and the save still goes
  await p.evaluate(() => { localStorage.removeItem(timerKey('1')); });
  await p.evaluate(() => { const q = _csqLoad().filter(e => false); _csqSave(q); });   // an empty queue: nothing to carry from
  await resave(p);
  const s4 = await saves(p), q4 = await p.evaluate(id => JSON.parse(localStorage.getItem(id + '_csq') || '[]'), H.ID);
  C.check('fin: no clock, no time: the key is left out and the save still goes', s4.length > s3.length && !('fin' in s4[s4.length - 1].p_session) && Array.isArray(q4), JSON.stringify(s4[s4.length - 1].p_session).slice(0, 80));
  // the queue carries it: an earlier version of the same session still waiting says it
  await p.evaluate(() => { const q = _csqLoad(); q.push({ p_athlete_id: ATHLETE_ID, p_day: 1, p_completed_on: sessionDateFor('1'), p_session: { status: 'x', fin: '05:55' }, _q: 'k1' }); _csqSave(q); });
  await resave(p);
  const s5 = await saves(p);
  C.check('fin: a session still waiting in the queue keeps the time it was queued with when the clock has gone', s5[s5.length - 1].p_session.fin === '05:55', s5[s5.length - 1].p_session.fin);
  // a save never fails because of it: an old server answers the same call
  C.check('fin: no page errors', !p.errs.length, JSON.stringify(p.errs));
  await ctx.close();
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 7. THE PICTURES, 390 px wide, light and dark (into --out)
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function pictures(browser, C, OUT) {
  for (const dark of [false, true]) {
    const tag = dark ? 'dark' : 'light';
    const { ctx, p } = await openMe(browser, { stage: true, opts: { dark }, stub: { bell: bellFx(), crewPages: { [ck(7)]: samPage() } } });
    await waitDoor(p);
    await goCab(p);
    const y = t => p.evaluate(t => { const e = [...document.querySelectorAll('#ach-body .cab-t')].find(x => x.textContent === t); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : 0; }, t);
    const at0 = async (name, yy) => { await p.evaluate(v => window.scrollTo(0, v), yy); await H.settle(p); await p.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) }); };
    await at0('cabinet-top', 0);
    await at0('cabinet-levels', (await y('Level 24')) - 24);
    await at0('cabinet-streaks', (await y('Streaks')) - 24);
    await at0('cabinet-habits', (await y('Habits')) - 24);
    await p.evaluate(() => window.scrollTo(0, 0));
    await tap(p, '#ach-body .cab-cell[data-k="held"]');
    await p.screenshot({ path: path.join(OUT, `sheet-won-${tag}.png`) });
    await back(p);
    await tap(p, '#ach-body .cab-cell[data-k="months_4"]');
    await p.screenshot({ path: path.join(OUT, `sheet-notwon-${tag}.png`) });
    await back(p);
    await toPlayer(p, ck(7));
    await p.evaluate(() => window.scrollTo(0, 0)); await H.settle(p);
    await p.screenshot({ path: path.join(OUT, `player-face-${tag}.png`) });
    await p.evaluate(() => { const e = document.querySelector('#crewplayer-body .cab-trh'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 96); }); await H.settle(p);
    await p.screenshot({ path: path.join(OUT, `player-trophies-${tag}.png`) });
    C.check(`pictures ${tag}: no page errors`, !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
    // the level moment
    const lo = rwProfile(xpForLevel(29), { badges: shelfRows(), achievements: [] }), hi = rwProfile(xpForLevel(30), { badges: shelfRows(), achievements: [] });
    const m = await openMe(browser, { profile: lo, opts: { dark }, stub: { bell: bellFx() } });
    await firstLook(m.p);
    await m.p.evaluate(s => { window.__STUB.profile = JSON.parse(s); }, JSON.stringify(hi));
    await m.p.evaluate(() => refreshCareer());
    await momentIn(m.p, 6000);
    await bellNow(m.p); await H.until(m.p, () => { const b = document.querySelector('.hl-m-crew'); return !b || !b.hidden; }, 3000); await H.settle(m.p);   // the picture shows Tell the crew, as a phone would by now
    await m.p.screenshot({ path: path.join(OUT, `moment-level-${tag}.png`) });
    await m.ctx.close();
    // the first medal after the chalk one: level 10, the Slate medal
    const n9 = rwProfile(xpForLevel(9), { badges: [], achievements: [] }), n10 = rwProfile(xpForLevel(10), { badges: [], achievements: [] });
    const t = await openMe(browser, { profile: n9, opts: { dark }, stub: { bell: bellFx() } });
    await firstLook(t.p);
    await t.p.evaluate(s => { window.__STUB.profile = JSON.parse(s); }, JSON.stringify(n10));
    await t.p.evaluate(() => refreshCareer());
    await momentIn(t.p, 6000);
    await bellNow(t.p); await H.until(t.p, () => { const b = document.querySelector('.hl-m-crew'); return !b || !b.hidden; }, 3000); await H.settle(t.p);   // the picture shows Tell the crew, as a phone would by now
    await t.p.screenshot({ path: path.join(OUT, `moment-level10-${tag}.png`) });
    await t.ctx.close();
  }
}

// ── 320 px, and the cabinet's layout ──
async function narrow(browser, C) {
  for (const dark of [false, true]) {
    const { ctx, p } = await openMe(browser, { stage: true, w: 320, opts: { dark } });
    await waitDoor(p);
    await goCab(p);
    const f = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, cells: [...document.querySelectorAll('#ach-body .cab-cell')].map(c => c.getBoundingClientRect()).filter(r => r.width).every(r => r.left >= 0 && r.right <= innerWidth + 0.5),
      chip: Math.min(...[...document.querySelectorAll('#ach-body .cab-chip')].map(b => { const r = b.getBoundingClientRect(); return Math.round(r.height + 8); })), cell: Math.min(...[...document.querySelectorAll('#ach-body .cab-cell')].map(b => Math.round(b.getBoundingClientRect().height))) }));
    C.check(`320px${dark ? ' dark' : ''}: the cabinet fits, nothing runs sideways, every emblem and chip is 44 px or more to hit`, f.side <= 0 && f.cells && f.chip >= 44 && f.cell >= 44, JSON.stringify(f));
    await ctx.close();
  }
}

// The month's honours (stage104, Amir 2026-10-25 "A, go with your picks"): a shelf of legendary trophies above Latest, from the honours Amir
// confirmed (the fixture's four and a "near", which is never shown), a sheet with the month and Share it, the share sheet behind it.
async function honours(browser, C, OUT) {
  const { ctx, p } = await openMe(browser, {});
  await goCab(p);
  const r = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#ach-body .cab-hon')].map(c => c.querySelector('.cab-cn').firstChild.textContent + '/' + c.querySelector('.cab-cn small').textContent),
    svg: [...document.querySelectorAll('#ach-body .cab-hon svg')].length, first: ([...document.querySelectorAll('#ach-body .cab-t')].pop() || {}).textContent }));
  C.check('honours: the collection\'s last row holds four trophies (no "near"), each named with its month (the Trophy Room, 2026-12-15)', r.first === 'Honours' && r.cards.length === 4 && r.svg === 4
    && r.cards.map(c => c.split('/')[0]).sort().join() === 'Amir’s Pick,Full Month,Most improved,Most sessions' && r.cards.every(c => / \d{4}$/.test(c.split('/')[1])), JSON.stringify(r));
  await p.screenshot({ path: path.join(OUT, 'cabinet-honours.png') });
  await tap(p, '#ach-body .cab-hon[data-k$=":improved"]');
  const s = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const q = x => { const e = m.querySelector(x); return e ? e.textContent.trim() : null; };
    return { open: document.getElementById('hist-overlay').classList.contains('visible'), kind: q('.cab-sh-kind'), t: q('.readiness-title'), p: q('.cab-sh-p'), btn: q('.cab-go') || (m.querySelector('.cab-go') || { getAttribute: () => null }).getAttribute('aria-label'), hon: !!m.querySelector('.cab-sh-em.is-hon svg') }; });
  await p.screenshot({ path: path.join(OUT, 'cabinet-honour-sheet.png') });
  C.check('honours: its sheet says Honour and the month, the name, what was done, and Share it', s.open && /^Honour · \w+ \d{4}$/.test(s.kind) && s.t === 'Most improved' && s.p === 'On Barbell Back Squat.' && s.btn === 'Share it' && s.hon, JSON.stringify(s));
  await tap(p, '#hist-overlay .cab-go');
  C.check('honours: Share it opens the honour card in the share sheet', await p.evaluate(() => !!document.querySelector('#hist-overlay.visible .hl-prev')));
  await p.evaluate(() => cabSetFilter('todo')); await H.settle(p);
  C.check('honours: the To win filter has no honours shelf', !(await p.$('#ach-body .cab-hon')));
  C.check('honours: no page errors', !p.errs.length, JSON.stringify(p.errs));
  await ctx.close();
}
async function main() {
  const C = H.checker(), OUT = H.outDir(), browser = await H.launch();
  // The sections share nothing (each opens its own phones), so three run at a time; each writes its checks to its own list, and the lists are
  // replayed in the sections' order, so the report reads the same on every run.
  const parts = [today, staged, moments, player, shareCard, finish, narrow, honours, pictures].map(fn => ({ fn, out: [] }));
  try {
    let next = 0;
    const lane = async () => { while (next < parts.length) { const x = parts[next++]; await x.fn(browser, { check: (...a) => x.out.push(a) }, OUT); } };
    await Promise.all([lane(), lane(), lane()]);
  } finally { parts.forEach(x => x.out.forEach(a => C.check(...a))); await browser.close(); }
  process.exitCode = C.report() ? 1 : 0;
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
