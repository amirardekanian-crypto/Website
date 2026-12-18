// The habit half of Progress, and the list behind its one door: node scripts/headless/habits-list.js
//
// AA Proof is being retired into this app (2026-10-19). Direction B's second screen is two figures, the
// last seven days as a table and ONE door — no per-habit page (Amir: "cut the per habit door") — and the
// list behind it is where the three old add-ons and anything the athlete writes live together.
// What this holds:
//   the figures   days in a row and days this month, both gated the same way as the day streak
//   the table     a row per habit, 7 columns, and a day a habit was NOT tracked draws as not tracked
//   the door      one row, the count, into the list
//   the list      the five with no off switch; yours; the suggestions; a habit of your own
//   the rules     on today / off tomorrow, the two-tap confirm to switch one ON, the cap of three,
//                 the duplicate name, and that ✕ takes a habit's points while the switch keeps them
// Serve the repo first (python -m http.server 8765 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE).
'use strict';
const H = require('./lib');

const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000;
const key = n => { const d = new Date(Date.now() - n * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

(async () => {
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. the figures and the table ───────────────────────────────────────────────────────────────────
  {
    const LOG = {};
    [0, 1, 2, 3, 5, 6].forEach(n => { LOG[key(n)] = { strength: n % 2 ? 0 : 1, sleep: 8, water: n === 1 ? 4 : 8, fuel: 3, steps: n === 3 ? 7000 : 10000 }; });
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: CFG, _hab_log: LOG } });
    await p.evaluate(() => goTo('plan'));
    await H.until(p, () => document.querySelector('#screen-plan.active'));
    // Stage 4 (2026-12-08): Progress has no habit door any more (Home's Your day opens the page); the figures and the table are on the page itself.
    const b = await p.evaluate(() => ({ onPlan: document.querySelectorAll('#screen-plan .hab-fig, #screen-plan .hab-grid').length }));
    t.check('Progress carries neither the habit figures nor the table', b.onPlan === 0, JSON.stringify(b));
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => document.querySelectorAll('#screen-habits .hab-grid .hw-c').length);
    const g = await p.evaluate(() => ({
      figs: [...document.querySelectorAll('#screen-habits .hab-fig')].map(f => f.textContent.replace(/\s+/g, ' ').trim()),
      rows: [...document.querySelectorAll('#screen-habits .hab-grid button.hw-row .hw-n')].map(n => n.textContent),   // the rows are buttons since 2026-12-15 (a row opens its habit's sheet)
      cells: document.querySelectorAll('#screen-habits .hab-grid .hw-c').length,
      part: document.querySelectorAll('#screen-habits .hw-c.is-part').length,
      title: (document.querySelector('#screen-habits .ceil-title') || {}).textContent,
    }));
    t.check('the habits page: its title, two figures, the table of five habits over seven days', g.title === 'Daily habits' && g.figs.length === 2 && g.rows.length === 5 && g.cells === 35, JSON.stringify(g));
    t.check('the figures are the day streak and the days this month, both by the same gate',
      /^4days? in a row$/.test(g.figs[0]) && /^\d+this month$/.test(g.figs[1]), JSON.stringify(g.figs));
    t.check('a counter left part way draws as part of the job, not as a miss', g.part >= 1, g.part);
    t.check('no page errors (Progress)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. a habit that did not exist on a day is not drawn as a miss on it ────────────────────────────
  {
    // A roster stamped BEFORE today, so a habit switched on now cannot reach back over the week.
    const cfg = Object.assign({}, CFG, { roster: [{ from: key(6), ids: ['strength', 'steps', 'sleep', 'fuel', 'water'] }] });
    const LOG = {}; [0, 1, 2, 3, 4, 5, 6].forEach(n => { LOG[key(n)] = { sleep: 8 }; });
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: cfg, _hab_log: LOG } });
    await p.evaluate(() => { habToggleOn('mobility'); habToggleOn('mobility'); goTo('habits'); });
    await H.until(p, () => [...document.querySelectorAll('#screen-habits .hab-grid .hw-n')].some(n => n.textContent === 'Stretch'));
    const r = await p.evaluate(() => {
      const names = [...document.querySelectorAll('#screen-habits .hab-grid button.hw-row .hw-n')].map(n => n.textContent);
      const i = names.indexOf('Stretch');
      const all = [...document.querySelectorAll('#screen-habits .hab-grid .hw-c')];
      const row = all.slice(i * 7, i * 7 + 7);
      return { has: i >= 0, pre: row.filter(c => c.classList.contains('is-pre')).length, last: row[6].className };
    });
    t.check('a habit switched on today owns today only: the six days behind it read as not tracked, never as misses',
      r.has && r.pre === 6 && !/is-pre/.test(r.last), JSON.stringify(r));
    await ctx.close();
  }

  // ── 3. the list ────────────────────────────────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: CFG } });
    await p.evaluate(() => goTo('plan'));
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => document.querySelectorAll('#screen-habits .hl-row.is-core').length);
    const l = await p.evaluate(() => ({
      screen: (document.querySelector('.screen.active') || {}).id,
      secs: [...document.querySelectorAll('#screen-habits .prog-sec')].map(s => s.textContent),
      core: document.querySelectorAll('#screen-habits .hl-row.is-core').length,
      switches: document.querySelectorAll('#screen-habits .hl-row.is-core .hl-sw').length,
      adds: [...document.querySelectorAll('.hl-add')].map(a => a.textContent.trim()),
    }));
    t.check('the door opens the list: the five, with no off switch on any of them, and the ways to add one',
      l.screen === 'screen-habits' && l.core === 5 && l.switches === 0 && l.secs.indexOf('For everyone') >= 0 && l.secs.indexOf('For everyone') < l.secs.indexOf('Add one'), JSON.stringify(l));
    // Home's "Add your own" tile lands on "Add one", on screen, not at the top of the page (IA-P3-2)
    await p.evaluate(() => goTo('home'));
    const addTile = await H.visible(p, '#screen-home .hm-add', 4000);
    if (addTile) await p.click('#screen-home .hm-add'); else await p.evaluate(() => habitsAtAdd());
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-habits', 3000);
    const at = await p.evaluate(() => { const r = document.getElementById('hl-add-sec').getBoundingClientRect(); return { top: Math.round(r.top), y: Math.round(scrollY), h: innerHeight }; });
    t.check('"Add your own" on Home opens Daily habits at Add one, in view', addTile && at.y > 0 && at.top >= 0 && at.top < at.h - 120, JSON.stringify(Object.assign({ addTile }, at)));
    t.check('the three old add-ons are suggestions now, beside what athletes actually wrote for themselves',
      l.adds.length === 6 && /Breathe/.test(l.adds.join()) && /sport/i.test(l.adds.join()), JSON.stringify(l.adds));

    // ⚠️ switching one ON is a two-tap confirm, because a toast is easy to have never read
    await p.evaluate(() => habToggleOn('supps'));
    await H.until(p, () => document.querySelector('.hl-add.is-arm, .hl-sw.is-arm'));
    const armed = await p.evaluate(() => ({ arm: !!document.querySelector('.hl-sw.is-arm, .hl-add.is-arm'), said: (document.querySelector('.hl-add.is-arm') || {}).textContent, live: AAHabits.live().some(h => h.id === 'supps') }));
    t.check('switching one on arms first, says what the second tap signs up to, and changes nothing',
      armed.arm && !armed.live && /Counts from today/.test(armed.said || ''), JSON.stringify(armed));
    await p.evaluate(() => habToggleOn('supps'));
    await H.until(p, () => AAHabits.live().some(h => h.id === 'supps'));
    const on = await p.evaluate(() => ({ live: AAHabits.live().some(h => h.id === 'supps'), card: [...document.querySelectorAll('#home-today-wrap .hb-name')].length, stored: !!JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_cfg')).on.supps }));
    t.check('the second tap commits it, to the config and to today\'s card', on.live && on.stored, JSON.stringify(on));

    // a habit of their own, the cap, and the duplicate
    await p.evaluate(() => habAddOwn('Read 10 minutes'));
    await p.evaluate(() => habAddOwn('Play your sport'));
    const own = await p.evaluate(() => ({ names: (HAB_CFG.custom || []).map(c => c.name), room: AAHabits.customRoom() }));
    t.check('a habit of their own is stored as they wrote it, not shouted back in capitals',
      own.names.join() === 'Read 10 minutes,Play your sport', JSON.stringify(own.names));
    await p.evaluate(() => habAddOwn('read 10 MINUTES'));
    const dup = await p.evaluate(() => (HAB_CFG.custom || []).length);
    t.check('the same name in another case is the same habit, not a second one that scores twice', dup === 2, dup);
    await p.evaluate(() => { habAddOwn('No sugar'); habAddOwn('One more'); });
    const cap = await p.evaluate(() => ({ n: (HAB_CFG.custom || []).length, max: AAHabits.MAX_CUSTOM }));
    t.check('three of their own is the cap, because the server pays for no more than three a day', cap.n === cap.max, JSON.stringify(cap));

    // Nothing said in a box (2026-12-12): what an add did is a line under Add one, and the new row flashes; the cap is said there in red
    const said = await p.evaluate(() => ({ line: (document.querySelector('#screen-habits .hl-said') || {}).textContent || '', err: !!document.querySelector('#screen-habits .hl-said.is-err'),
      toast: (() => { const e = document.getElementById('aaToast'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && /of your own|is on/.test(e.textContent); })() }));
    t.check('the cap is said in the page, in red, under Add one, and no note box comes up over the rows', /That is all 3 of your own/.test(said.line) && said.err && !said.toast, JSON.stringify(said));
    const tile = await p.evaluate(() => { paintTodayCard(); return !!document.querySelector('#home-today-wrap .hm-add'); });
    t.check('with three of their own, Home still offers Add your own while a suggestion is off (Stretch, Breathe)', tile, tile);

    // ONE way to stop a habit (2026-12-12): its switch, which keeps every point. Delete is offered only on one of their own that is off.
    await p.evaluate(() => { const id = HAB_CFG.custom[0].id; const k = AAHabits.TKEY(); habSetVal(id, 1); });
    const before = await p.evaluate(() => { const id = HAB_CFG.custom[0].id; return { logged: AAHabits.valOf(AAHabits.TKEY(), id), x: document.querySelectorAll('#screen-habits .hl-x').length,
      delOnLive: document.querySelectorAll('#screen-habits .hl-row:not(.is-off) .hl-del').length }; });
    await p.evaluate(() => { const id = HAB_CFG.custom[0].id; habRemoveOwn(id); habRemoveOwn(id); });
    const kept = await p.evaluate(() => (HAB_CFG.custom || []).length);
    t.check('no ✕ and no Delete on a habit that is on, and deleting one that is on does nothing', before.x === 0 && before.delOnLive === 0 && kept === 3, JSON.stringify([before, kept]));
    await p.evaluate(() => { habToggleOn(HAB_CFG.custom[0].id); });
    const offOwn = await p.evaluate(() => { const r = document.querySelector('#screen-habits .hl-row[data-h="' + HAB_CFG.custom[0].id + '"]');
      return { off: !!r && r.classList.contains('is-off'), del: !!(r && r.querySelector('.hl-del')), said: r && r.querySelector('small').textContent }; });
    t.check('switched off, one of their own stays in Yours, still counting today, with Delete under it', offOwn.off && offOwn.del && /still counts today/.test(offOwn.said || ''), JSON.stringify(offOwn));
    await p.evaluate(() => habRemoveOwn(HAB_CFG.custom[0].id));
    const armedDel = await p.evaluate(() => { const b = document.querySelector('#screen-habits .hl-del'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { n: HAB_CFG.custom.length, word: b.textContent, warn: (b.closest('.hl-nm').querySelector('small.is-warn') || {}).textContent || '', onTop: top === b || b.contains(top) }; });
    t.check('the first Delete changes nothing and says, in the row, what the second does; the button it asks for is not covered', armedDel.n === 3 && armedDel.word === 'Delete for good' && /Points from earlier days stay yours/.test(armedDel.warn)   /* stage175: the true account of what deleting does */ && armedDel.onTop, JSON.stringify(armedDel));
    await p.evaluate(() => habRemoveOwn(HAB_CFG.custom[0].id));
    const after = await p.evaluate(() => ({ n: (HAB_CFG.custom || []).length, log: JSON.stringify(JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_log') || '{}')), said: document.querySelector('.hl-said').textContent }));
    t.check('the second Delete takes the habit and every day of it, and says so in the page', before.logged === 1 && after.n === 2 && !/c_/.test(after.log) && /deleted\. Points from earlier days stay yours/.test(after.said), JSON.stringify([before, after]));
    const goneRec = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_cfg')).gone || {}));
    t.check('a delete is remembered in the config (gone), so another phone cannot bring it back', goneRec.length === 1 && /^c_/.test(goneRec[0]), JSON.stringify(goneRec));
    // One of their own switched off BEFORE today: it used to vanish from every list while still taking one of the three places
    await p.evaluate(() => { const id = 'c_old_one_x'; HAB_CFG.custom.push({ id, name: 'Old one', goal: 'Old one' }); HAB_CFG.on[id] = false; renderHabitList(); });
    const gone = await p.evaluate(() => { const r = document.querySelector('#screen-habits .hl-row[data-h="c_old_one_x"]'); return { shown: !!r, said: r && r.querySelector('small').textContent, del: !!(r && r.querySelector('.hl-del')), sw: !!(r && r.querySelector('.hl-sw:not(.is-on)')) }; });
    t.check('one of their own switched off before today is still in Yours: off, its points kept, with its switch and Delete', gone.shown && /point it earned is kept/.test(gone.said || '') && gone.del && gone.sw, JSON.stringify(gone));
    await p.evaluate(() => { HAB_CFG.custom = HAB_CFG.custom.filter(c => c.id !== 'c_old_one_x'); delete HAB_CFG.on.c_old_one_x; renderHabitList(); });
    // Enter in the box adds, as the Add button does
    await p.evaluate(() => { document.getElementById('hab-new').scrollIntoView({ block: 'center' }); });
    await p.click('#hab-new'); await p.keyboard.type('Cold shower'); await p.keyboard.press('Enter');
    await H.until(p, () => (HAB_CFG.custom || []).some(c => c.name === 'Cold shower'), 2000);
    const ent = await p.evaluate(() => ({ added: (HAB_CFG.custom || []).some(c => c.name === 'Cold shower'), box: document.getElementById('hab-new').value, line: document.querySelector('.hl-said').textContent,
      flash: !!document.querySelector('#screen-habits .hl-row.is-new') }));
    t.check('Enter in the box adds the habit, empties the box, says where it went, and the new row flashes', ent.added && ent.box === '' && /under Yours/.test(ent.line) && ent.flash, JSON.stringify(ent));

    // off is dated TOMORROW: today still counts
    await p.evaluate(() => habToggleOn('supps'));
    await H.until(p, () => !AAHabits.live().some(h => h.id === 'supps'));
    const off = await p.evaluate(() => ({
      live: AAHabits.live().some(h => h.id === 'supps'),
      todayRoster: AAHabits.rosterOn(AAHabits.TKEY()).some(h => h.id === 'supps'),
      said: [...document.querySelectorAll('#screen-habits .hl-row .hl-nm small')].map(s => s.textContent).join(' | '),
    }));
    t.check('switching one off is dated tomorrow: it leaves the list of what is live, still counts today, and says so',
      !off.live && off.todayRoster && /still counts today/i.test(off.said), JSON.stringify(off));
    t.check('no page errors (the list)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3b. the week first, and a habit's sheet (2026-12-12, Amir: "we used to be able to see the past week of habits in a glance on habit
  //        screen", and "the how it works links to a wrong line of explanation and its very boring") ─────────────────────────────────────
  {
    const LOG = {};
    [1, 2, 3, 4, 5].forEach(n => { LOG[key(n)] = { strength: 1, sleep: 8, water: n === 1 ? 5 : 8, fuel: 3, steps: 10000 }; });
    const cfg = Object.assign({}, CFG, { roster: [{ from: key(20), ids: ['fuel', 'sleep', 'steps', 'strength', 'water'] }] });
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: cfg, _hab_log: LOG } });
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => document.querySelectorAll('#screen-habits .hw-ok').length);
    const w = await p.evaluate(() => {
      const figs = document.getElementById('hab-figs-body');
      const kids = [...figs.children].map(e => e.className);
      const heads = [...figs.querySelectorAll('.hw-d')].map(d => d.textContent);
      const want = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); want.push(d.toLocaleDateString('en-GB', { weekday: 'narrow' })); }
      const water = [...figs.querySelectorAll('.hw-c')].slice(4 * 7, 5 * 7);
      return { first: kids.slice(0, 2).join(' / '), heads, want, today: (figs.querySelector('.hw-d.is-today') || {}).textContent, ok: figs.querySelectorAll('.hw-ok').length, okOn: figs.querySelectorAll('.hw-ok.is-ok').length,
        hitTick: water.filter(c => c.classList.contains('is-hit') && c.querySelector('svg')).length, part: water[5].className, kind: /hk-hab/.test(water[2].className) };
    });
    t.check('Daily habits opens on the week: its title, then the table, above the figures', /hab-week-t/.test(w.first) && /hab-week/.test(w.first), w.first);
    t.check('the week\'s head is each day\'s own letter (no T for TODAY beside a Tuesday), today the last', JSON.stringify(w.heads) === JSON.stringify(w.want) && w.today === w.want[6], JSON.stringify(w));
    t.check('a done day is a tick in the habit\'s own colour, a day part way is its tint, and the last row says which days counted', w.hitTick === 4 && /is-part/.test(w.part) && w.kind && w.ok === 7 && w.okOn === 5, JSON.stringify(w));

    // Home's 7-day strip (2026-12-12): today and the 3 days behind it fill in; an older day opens to LOOK at, closed, with nothing to change
    await p.evaluate(() => goTo('home'));
    await H.until(p, () => document.querySelectorAll('.today-card .yd-week .ws-d').length === 7);
    const st = await p.evaluate(() => [...document.querySelectorAll('.today-card .yd-week .ws-d')].map(d => d.getAttribute('aria-label')));
    t.check('the strip: seven days, a day before the first log closed, the old ones say Tap to look, the last four Tap to fill it in, today named',
      st.length === 7 && /before you started\. Closed$/.test(st[0]) && st.slice(1, 3).every(x => /Tap to look$/.test(x)) && st.slice(3).every(x => /Tap to fill it in$/.test(x)) && /^Today: /.test(st[6]) && /: counted\./.test(st[2]), JSON.stringify(st));
    await p.evaluate(() => document.querySelectorAll('.today-card .yd-week .ws-d')[1].click());
    await H.until(p, () => document.querySelector('.today-card.is-peek'));
    const pk = await p.evaluate(() => ({ head: (document.querySelector('.today-card .yd-k') || {}).textContent, said: (document.querySelector('.today-card .yd-sub') || {}).textContent,
      verdict: (document.querySelector('.today-card .today-v') || {}).textContent, buttons: document.querySelectorAll('.today-card .yd-grid .hm-plus').length, sel: document.querySelectorAll('.today-card .ws-d.is-sel').length,
      day: AAHabits.AKEY(), today: AAHabits.TKEY() }));
    // 2026-12-15 (the Habit tracker redesign): the head is the day's date over "Day score", a closed day's tiles open its sheet to look at (a › on each) but carry no + or tick to press
    t.check('an old day opens to look at: its date, what can still change, its own score (100), no + in its tiles (they only open a read-only sheet), and nothing writes to it',
      /^\w{3} \d+ \w{3} · Day score$/.test(pk.head || '') && /today and the 3 days before it/.test(pk.said || '') && pk.verdict === '100' && pk.buttons === 0 && pk.sel === 1 && pk.day === pk.today, JSON.stringify(pk));
    await p.evaluate(() => document.querySelector('.today-card .yd-slip .yd-link').click());
    const bk = await p.evaluate(() => ({ peek: !!document.querySelector('.today-card.is-peek'), head: (document.querySelector('.today-card .yd-k') || {}).textContent || '' }));
    t.check('Back to today leaves the closed day', !bk.peek && bk.head === 'Today · Day score', JSON.stringify(bk));
    await p.evaluate(() => { goTo('home'); openHabSheet('water'); });
    await H.until(p, () => document.querySelector('#hb-sheet .hbs-det'));
    // 2026-12-15 (the Habit tracker redesign): the bars carry the day's number over them (yesterday's 5 glasses a part bar, today's none a dash), both folds are <details> and shut
    const s1 = await p.evaluate(() => ({ dots: document.querySelectorAll('#hb-sheet .hbc-d').length, hit: document.querySelectorAll('#hb-sheet .hbc-bar.is-hit').length, part: (() => { const d = document.querySelectorAll('#hb-sheet .hbc-d')[5]; const b = d.querySelector('.hbc-bar'); return b && b.className + ' ' + d.querySelector('.hbc-v').textContent; })(), tip: (document.querySelector('#hb-sheet .hbc-d.is-today .hbc-v') || {}).textContent,
      n: (document.querySelector('#hb-sheet .hbs-week .hbs-h span') || {}).textContent, open: document.querySelectorAll('#hb-sheet details[open]').length, folds: document.querySelectorAll('#hb-sheet details.hbs-det').length, oldLink: !!document.querySelector('#hb-sheet .hbs-how') }));
    t.check('a habit\'s sheet shows its last 7 days as bars (4 full, yesterday a part bar saying 5, today\'s dash) and both folds shut, and the old link to the guide is gone', s1.dots === 7 && s1.hit === 4 && /is-part 5$/.test(s1.part || '') && s1.tip === '–' && s1.n === '4 of 7 days' && s1.open === 0 && s1.folds === 2 && !s1.oldLink, JSON.stringify(s1));
    await p.click('#hb-sheet details.hbs-det:last-of-type summary');
    await H.until(p, () => document.querySelector('#hb-sheet details.hbs-det[open]'));
    const s2 = await p.evaluate(() => ({ lines: [...document.querySelectorAll('#hb-sheet details.hbs-det:last-of-type .hbs-line')].map(l => l.textContent), help: !!document.querySelector('#hist-overlay .help-list'), all: !!document.querySelector('#hb-sheet .hbs-all') }));
    t.check('How it works opens in the sheet: short lines about THIS habit (tap + for a counter), the days back; not the app guide',
      s2.lines.length >= 2 && /Tap \+/.test(s2.lines[0]) && /3 days/.test(s2.lines.join(' ')) && !s2.help && s2.all, JSON.stringify(s2));
    await p.click('#hb-sheet .hbs-all');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-system', 3000);
    const s3 = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, sheet: document.getElementById('hist-overlay').classList.contains('visible') }));
    await p.evaluate(() => sysBack());
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-home', 3000);
    const back = await p.evaluate(() => document.querySelector('.screen.active').id);
    t.check('What everything is worth closes the sheet and opens the XP page, and its back comes home', s3.screen === 'screen-system' && !s3.sheet && back === 'screen-home', JSON.stringify([s3, back]));

    // a habit of their own: its sheet says what to do (it said "Custom"), and leads to the list to stop or delete it
    await p.evaluate(() => { habAddOwn('Cold shower'); openHabSheet(HAB_CFG.custom[0].id); document.querySelector('#hb-sheet details.hbs-det:last-of-type').open = true; });
    await H.until(p, () => document.querySelector('#hb-sheet details.hbs-det[open] .hbs-line'));
    const s4 = await p.evaluate(() => ({ text: document.getElementById('hb-sheet').innerText, first: (document.querySelector('#hb-sheet details.hbs-det[open] .hbs-line') || {}).textContent }));
    t.check('one of their own: no "Custom", the row has a Mark done pill, How it works says tap the circle, and a way to stop or delete it',
      !/Custom/.test(s4.text) && /Mark done/.test(s4.text) && /Tap the circle/.test(s4.first || '') && /Stop or delete it on Daily habits/.test(s4.text), JSON.stringify(s4).slice(0, 300));
    await p.click('#hb-sheet .hbs-list');
    await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-habits', 3000);
    const s5 = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, sheet: document.getElementById('hist-overlay').classList.contains('visible') }));
    t.check('Stop or delete it closes the sheet and opens Daily habits', s5.screen === 'screen-habits' && !s5.sheet, JSON.stringify(s5));
    // the add-on's short name is its name: Stretch on Home, not Mobility
    await p.evaluate(() => { habToggleOn('mobility'); habToggleOn('mobility'); goTo('home'); paintTodayCard(); });
    const tn = await p.evaluate(() => { const t = document.querySelector('#home-today-wrap .hb-wrap[data-h="mobility"] .hm-tn'); return t && t.textContent; });
    t.check('Stretch 10 minutes is Stretch on its Home tile (it said Mobility)', tn === 'Stretch', tn);
    t.check('no page errors (the week and the sheet)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3c. streaks you can see and feel (2026-12-12, Amir: "it should be celebrated in a way that the person knows he is on a streak") ──
  {
    const LOG = {};
    for (let n = 1; n <= 6; n++) LOG[key(n)] = { steps: 10500, sleep: 8, fuel: 3, water: n <= 4 ? 8 : 2 };
    [9, 10, 11, 12, 13, 14].forEach(n => { LOG[key(n)] = { water: 8 }; });
    LOG[key(0)] = { sleep: 8, fuel: 3 };
    const cfg = Object.assign({}, CFG, { roster: [{ from: key(30), ids: ['fuel', 'sleep', 'steps', 'strength', 'water'] }] });
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: cfg, _hab_log: LOG } });
    await H.until(p, () => document.querySelector('#home-today-wrap .yd-week'));
    const a = await p.evaluate(() => ({ runs: [...document.querySelectorAll('#home-today-wrap .hm-streak')].map(b => b.closest('.hb-wrap').dataset.h + '=' + b.textContent).sort().join(' '),
      pill: (document.querySelector('#home-today-wrap .yd-run') || {}).textContent, sub: (document.querySelector('#home-today-wrap .today-s') || {}).textContent }));
    // Amir, 2026-12-12: no flame on the tiles ("not needed") and no "Keep it going: today makes it 7." ("everyone knows that"); the day's pill stays
    t.check('Home: the day\'s run as a pill, no flame on the tiles and no "today makes it" line',
      a.runs === '' && a.pill === '6 days in a row' && /^\d+ points to go$/.test(a.sub), JSON.stringify(a));
    // The Day score (direction A, Amir 2026-12-12): the score where "2 of 5" was, the striped bar filled to it, A's arc round each tile's corner
    // 2026-12-15 (the Habit tracker redesign): the score is the ring's number and its sweep (--p), and each tile's slim bar says how far the habit got
    const ds = await p.evaluate(() => { const bar = id => { const w = document.querySelector('#home-today-wrap .hb-wrap[data-h="' + id + '"] .hm-pg i'); return w ? w.style.width : 'none'; };
      const ring = document.querySelector('#home-today-wrap .yd-ring');
      return { v: (document.querySelector('#home-today-wrap .today-v') || {}).textContent, p: ring && ring.style.getPropertyValue('--p'), counts: !!document.querySelector('#home-today-wrap .yd-ring.is-on'),
        sleep: bar('sleep'), water: bar('water'), steps: bar('steps'), session: bar('strength') }; });
    t.check('the Day score is the ring\'s number and its sweep, and each tile has a bar: full when done, none when not started',
      /^\d+$/.test(ds.v) && ds.p === ds.v && !ds.counts && ds.sleep === '100%' && ds.water === '0%' && ds.steps === '0%' && ds.session === '0%', JSON.stringify(ds));
    await p.evaluate(() => habSetVal('water', 8));
    const pop1 = await H.until(p, () => { const e = document.querySelector('.hb-runpop'); return e && e.closest('.hb-wrap').dataset.h + ':' + e.textContent + ':' + e.classList.contains('is-big'); }, 3000);
    t.check('a tick that makes a run longer says so, rising off that habit, with nothing to dismiss', pop1 === 'water:5 days in a row:false' && !(await p.evaluate(() => !document.getElementById('aaToast').hidden && /in a row/.test(document.getElementById('aaToast').textContent))), pop1);
    await H.until(p, () => !document.querySelector('.hb-runpop'), 4000);
    await p.evaluate(() => habSetVal('steps', 10000));
    const pop2 = await H.until(p, () => { const e = document.querySelector('.hb-runpop.is-big'); return e && e.textContent + ':' + e.closest('.hb-wrap').classList.contains('is-burst'); }, 3000);
    const b = await p.evaluate(() => ({ pill: (document.querySelector('#home-today-wrap .yd-run') || {}).textContent, sub: (document.querySelector('#home-today-wrap .today-s') || {}).textContent }));
    t.check('7 days is a milestone: "A week in a row!", bigger, and the tile glows once', pop2 === 'A week in a row!:true', pop2);
    // the day just became perfect (2026-12-13): a burst and Perfect day! over the bar, then gone; the bar's end is a star, never words that collide at 320 px
    const perf = await H.until(p, () => { const b = document.querySelector('#home-today-wrap .yd-perf b'); return b && b.textContent + ':' + document.querySelectorAll('#home-today-wrap .yd-perf i').length; }, 3000);
    t.check('a day that becomes perfect has its moment: Perfect day! and a burst over the bar, nothing to dismiss', perf === 'Perfect day!:18' && await p.evaluate(() => !!document.querySelector('#home-today-wrap .yd-ring.is-shine')), perf);
    await H.until(p, () => !document.querySelector('.yd-perf'), 4000);
    t.check('once today counts the run stays on Home (it used to go): Perfect day and 7 days in a row', b.sub === 'Perfect day' && b.pill === '7 days in a row', JSON.stringify(b));
    await p.evaluate(() => { habSetVal('water', 7); });
    const part = await p.evaluate(() => (document.querySelector('#home-today-wrap .hb-wrap[data-h="water"] .hm-pg i') || { style: {} }).style.width);
    t.check('a habit part way has its bar part way (7 of 8 glasses: 88%)', part === '88%', part);
    await H.until(p, () => !document.querySelector('.hb-runpop'), 4000);
    await p.evaluate(() => { habSetVal('water', 8); });
    const again = await H.until(p, () => (document.querySelector('.hb-runpop') || {}).textContent, 2000);
    t.check('taking a tick back and giving it again says the run again, never more than it is', again === '5 days in a row', again);
    await p.evaluate(() => openHabSheet('water'));
    await H.until(p, () => document.querySelector('#hb-sheet .hbs-run'));
    const sh = await p.evaluate(() => document.querySelector('#hb-sheet .hbs-run').innerText.replace(/\n/g, ' | '));
    t.check('a habit\'s sheet opens on its run, big, with its best when the best was longer', sh === '5 days in a row | Best: 6 days', sh);
    await p.evaluate(() => { closeHistorySheet(); openHabSheet('strength'); });
    await H.until(p, () => document.querySelector('#hb-sheet .hbs-week'));
    t.check('the session\'s sheet has no run (it is done on training days only)', await p.evaluate(() => !document.querySelector('#hb-sheet .hbs-run')));
    t.check('no page errors (streaks)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3d. a habit deleted on phone A stays deleted on phone B (2026-12-13): B still holds its days; the log's union merge handed them back,
  //        hidden, and B's next push gave them to the server, which pays any key in the log ──
  {
    const c = 'c_cold_shower_x1', LOGB = {}, LOGA = {};
    for (let n = 1; n <= 5; n++) { LOGB[key(n)] = { water: 8, [c]: 1 }; LOGA[key(n)] = { water: 8 }; }
    const cfgB = Object.assign({}, CFG, { custom: [{ id: c, name: 'Cold shower', goal: 'Cold shower' }], on: { [c]: true }, updatedAt: Date.now() - 2 * DAY,
      roster: [{ from: key(20), ids: ['fuel', 'sleep', 'steps', 'strength', 'water', c].sort() }] });
    const cfgA = Object.assign({}, cfgB, { custom: [], on: {}, gone: { [c]: Date.now() - 3600e3 }, updatedAt: Date.now() - 3600e3 });
    const progress = { [H.ID + '_hab_cfg']: JSON.stringify(cfgA), [H.ID + '_hab_log']: JSON.stringify(LOGA), [H.ID + '_snapAt']: new Date(Date.now() - 3600e3).toISOString() };
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_cfg: cfgB, _hab_log: LOGB, _lastEditAt: new Date(Date.now() - 2 * DAY).toISOString() }, stub: { progress } });
    const b = await p.evaluate(c => { const log = JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_log') || '{}'), cfg = JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_cfg') || '{}');
      return { days: Object.keys(log).filter(d => log[d] && c in log[d]).length, water: Object.keys(log).filter(d => log[d] && log[d].water === 8).length, onList: (cfg.custom || []).some(x => x.id === c), gone: !!(cfg.gone || {})[c] }; }, c);
    t.check('phone B after its sync: the habit A deleted is off its list AND its days are out of its log (the rest kept), the delete remembered',
      b.days === 0 && b.water === 5 && !b.onList && b.gone, JSON.stringify(b));
    t.check('no page errors (a delete across phones)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. the narrowest phone ─────────────────────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser, { w: 320, h: 568, seed: { _hab_cfg: CFG } });
    await p.evaluate(() => goTo('habits'));
    await H.until(p, () => document.querySelector('#screen-habits.active .hl-field'));
    const n = await p.evaluate(() => ({
      side: document.documentElement.scrollWidth - window.innerWidth,
      field: Math.round(document.querySelector('.hl-field').getBoundingClientRect().width),
      save: Math.round(document.querySelector('.hl-save').getBoundingClientRect().width),
      tap: Math.min(...[...document.querySelectorAll('.hl-sw, .hl-add, .hl-save')].map(e => Math.round(e.getBoundingClientRect().height))),
    }));
    t.check('at 320: nothing sideways, the name field keeps the row (it was 26 px beside the button) and every control is 32 px or more',
      n.side <= 0 && n.field > 150 && n.save < 120 && n.tap >= 32, JSON.stringify(n));
    await ctx.close();
  }

  {   // logic audit N-3: what a habit's number box holds, on phones where the dot is the group mark and the comma the decimal
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 800, seed: { _hab_cfg: CFG } });
    await p.evaluate(() => goTo("habits")); await H.settle(p);
    const r = await p.evaluate(() => { const w = { step: 500 }, d = { step: 0.5 }; return [habParseNum('4,500', w), habParseNum('4.500', w), habParseNum('1.234.567', w), habParseNum('\u06F4\u066C\u06F5\u06F0\u06F0', w), habParseNum('4,5', d), habParseNum('7.5', d), habParseNum('abc', w)]; });
    t.check('4,500 and 4.500 are both 4500 steps (Persian digits and group mark too); 4,5 and 7.5 are decimals for sleep; words are not numbers',
      r[0] === 4500 && r[1] === 4500 && r[2] === 1234567 && r[3] === 4500 && r[4] === 4.5 && r[5] === 7.5 && Number.isNaN(r[6]), JSON.stringify(r));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report());
})();
