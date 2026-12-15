// Add activity, compact, the day's sheet and Edit (Phase 1 of the approved Activities and Move minutes designs, 2026-12-15; stage168).
// node scripts/headless/activity-day.js [--out <dir for screenshots>]
//
// What this holds: the sheet opens on the last activity with its kind folded; the kind list opens and closes; presets and typing change
// the live estimate (the activity's Move minutes from MOVE_MET and the server's `est`, its activity credits from moveCreditOf()); 4 or
// 601 minutes disables Save; cycling never asks about steps; Yes, counted adds no credits; Save stays on screen at 320 px. The day's sheet
// shows the server's `mv` per row and the walking explanation, sums them, and says what the day gave the week; Manage opens Edit, Tell the
// crew and Delete; Edit saves through edit_activity with the same id and redraws from the server; a server without stage168 says so; a
// row older than 3 days has no Edit; no `mv` (a server before stage168) lists the day without numbers. How it works: no rollout line, and a
// future week is a dash. Farsi: the sheets draw right to left with no English left in the new words.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');
const path = require('path');

const OUT = (() => { const i = process.argv.indexOf('--out'); return i > 0 ? process.argv[i + 1] : null; })();
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000;
const at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);   // the pages here run in UTC
const T = at(0), Y = at(-1);

function fw(o) {
  o = o || {};
  const days = o.days || [
    { day: T, k: 'plan', title: 'Strength A', mins: 40, mv: 50 },
    { day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 't1', mv: 102, watch: false },
    { day: Y, k: 'library', title: 'Mobility Flow', shelf: 'mobility', mins: 20, effort: 'easy', mv: 0 },
    { day: at(-5), k: 'court', kind: 'padel', title: 'Padel', mins: 90, effort: 'hard', id: 'old1', mv: 158, watch: false }
  ];
  const strip = d => { if (o.noMv) { const c = Object.assign({}, d); delete c.mv; return c; } return d; };
  return {
    n: 2, from: at(-6), to: at(28), current: true,
    move: { line: 300, mark: 150, xp: 150, from: '2026-11-24', number: 9000, global: 10000,
      ...(o.noMv ? {} : { walk: { floor: 5000, spm: 100, cap: 60 }, est: { per: 4, met_floor: 3 } }) },
    weeks: [
      { w: 1, from: at(-6), to: at(0), plan: 3, done: 1, held: false, now: true, days: days.map(strip),
        move: { plan: 50, lib: 0, court: 260, other: 0, walk: 15, total: o.weekTotal != null ? o.weekTotal : 325 - 100, steps: 9800, xp: 0 },
        ...(o.noMv ? {} : { walk: o.walk || [{ day: T, steps: 26000, over: 0, mv: 60 }, { day: Y, steps: 8000, over: 0, mv: 30 }] }) },
      { w: 2, from: at(1), to: at(7), plan: 3, done: 0, held: false, now: false, days: [], move: { plan: 0, lib: 0, court: 0, other: 0, walk: 0, total: 0, xp: 0 } }
    ],
    acts: days.filter(d => d.id).map(d => ({ day: d.day, kind: d.kind, mins: d.mins, effort: d.effort, id: d.id, watch: !!d.watch, told: false }))
  };
}
async function open(browser, o) {
  const { ctx, p } = await H.openProgram(browser, { tz: 'UTC', w: o.width || 390, h: (o.width || 390) <= 320 ? 568 : 844, dark: !!o.dark,
    stub: Object.assign({ fiveWeeks: o.fw || fw() }, o.stub || {}), seed: { _hab_cfg: CFG, _hab_log: { [T]: { steps: 26000 } } }, opts: {},
    ...(o.fa ? { preload: () => localStorage.setItem('aa_lang', 'fa') } : {}) });
  if (o.fa) { await p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); }); await p.reload(); await p.waitForTimeout(1500); }
  await p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await p.waitForTimeout(900);
  return { ctx, p };
}
const M = '#hist-overlay .readiness-modal';
const txt = p => p.evaluate(m => document.querySelector(m).textContent.replace(/\s+/g, ' ').trim(), M);
const shot = async (p, name) => { if (OUT) await p.locator(M).screenshot({ path: path.join(OUT, name + '.png') }).catch(() => p.screenshot({ path: path.join(OUT, name + '.png') })); };
const tot = p => p.evaluate(() => [...document.querySelectorAll('#hist-overlay .act-tot b')].map(b => b.textContent.trim()));

(async () => {
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. Add activity ──
  {
    const { ctx, p } = await open(browser, { width: 320 });
    await p.evaluate(() => openActivitySheet());
    await p.waitForTimeout(200);
    const s0 = await p.evaluate(() => ({ kind: document.querySelector('#hist-overlay .act-kind b').textContent, exp: document.querySelector('#hist-overlay .act-kind').getAttribute('aria-expanded'),
      opts: document.getElementById('act-opts').hidden, mins: document.getElementById('act-mins').value }));
    t.check('opens on the last activity (today\'s tennis, 60), the kind list folded', s0.kind === 'Tennis' && s0.exp === 'false' && s0.opts === true && s0.mins === '60', JSON.stringify(s0));
    // tennis normal 60: 60 x 6.8 / 4 = 102; today's tennis already filled the day's 10,000 activity credits, so this one adds 0 and says so
    const t0 = await tot(p);
    t.check('the estimate: 102 Move minutes, 0 credits (the day is at its limit), and the hint says so', t0[0] === '102' && t0[1] === '0'
      && /already has the most activity credits: 10,000/.test(await txt(p)), JSON.stringify(t0));
    const vis = await p.evaluate(() => { const b = document.querySelector('#hist-overlay .act-go').getBoundingClientRect(); return b.bottom <= window.innerHeight + 1 && b.top >= 0; });
    t.check('Save is on screen at 320 px without scrolling', vis);
    await shot(p, 'add-320-light');
    await p.evaluate(() => actToggleKinds());
    t.check('Change opens the list of kinds with icons', await p.evaluate(() => !document.getElementById('act-opts').hidden && document.querySelectorAll('#act-opts .act-opt svg').length === 12));
    await shot(p, 'add-320-kinds');
    await p.evaluate(() => actPick('kind', 'cycling'));
    const s1 = await p.evaluate(() => ({ exp: document.querySelector('#hist-overlay .act-kind').getAttribute('aria-expanded'), q: /Did your phone or watch/.test(document.querySelector('#hist-overlay .act-sheet').textContent) }));
    t.check('picking a kind folds the list; cycling never asks about steps', s1.exp === 'false' && !s1.q, JSON.stringify(s1));
    await p.evaluate(() => { actPick('kind', 'tennis'); actPick('effort', 'normal'); actPick('mins', 60); actPick('watch', true); });
    const t1 = await tot(p);
    t.check('tennis 60 normal, Yes, counted: 102 Move minutes, 0 activity credits', t1[0] === '102' && t1[1] === '0' && /already has these steps/.test(await txt(p)), JSON.stringify(t1));
    await p.evaluate(() => actPick('watch', false));
    await p.fill('#act-mins', '45');
    const t2 = await tot(p);
    t.check('typing 45 updates the estimate without a redraw (77)', t2[0] === '77' && await p.evaluate(() => document.activeElement && document.activeElement.id === 'act-mins'), JSON.stringify(t2));
    await p.fill('#act-mins', '4');
    t.check('4 minutes: Save is disabled and the foot says why', await p.evaluate(() => document.querySelector('#hist-overlay .act-go').disabled && /5 to 600/.test(document.querySelector('#hist-overlay .act-tot').textContent)));
    await p.fill('#act-mins', '60');
    await p.evaluate(() => saveActivity());
    await p.waitForTimeout(1200);
    const sv = await p.evaluate(() => { const l = window.__STUB.actLog || []; return l[l.length - 1]; });
    t.check('Save sends the activity (tennis 60 normal, steps added)', sv && sv.kind === 'tennis' && sv.minutes === 60 && sv.watch === false, JSON.stringify(sv));
    await ctx.close();
  }

  // ── 2. The day's sheet ──
  {
    const { ctx, p } = await open(browser, { width: 390 });
    await p.evaluate(d => openFiveWeeksDay(d), T);
    await p.waitForTimeout(200);
    const s = await txt(p);
    t.check('the day sums its rows: 50 + 102 + 60 walking = 212', /Move minutes\s*212/.test(s), s.slice(0, 200));
    t.check('each row says what it added', /\+50/.test(s) && /\+102/.test(s) && /\+60/.test(s));
    t.check('tennis says its activity credits', /activity credits/.test(s));
    t.check('walking explains itself, and reaches the 60', /Why 60 walking minutes\?/.test(s) && /26,000 steps recorded − 5,000 before walking counts/.test(s) && /reached the 60/.test(s), s);
    t.check('the week: 225 / 300, 212 from this day, 75 more to earn 150 XP', /225 \/ 300/.test(s) && /212 of them from this day/.test(s) && /75 more Move minutes to earn 150 XP/.test(s), s);
    await shot(p, 'day-390-light');
    await p.evaluate(() => fwDayManage('t1'));
    const m = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .dy-panel button')].map(b => b.textContent.trim()));
    t.check('Manage: Edit and Delete (Tell the crew only with a crew)', m.includes('Edit') && m.includes('Delete'), JSON.stringify(m));
    await p.evaluate(() => fwDayEdit('t1'));
    await p.fill('#dy-mins', '90');
    const est = await p.evaluate(() => document.getElementById('dy-est').textContent);
    t.check('Edit estimates the corrected activity (90 min: about 153)', /About 153 Move minutes/.test(est), est);
    await shot(p, 'day-390-edit');
    await p.evaluate(() => { window.__STUB.editMv = 153; window.__STUB.fiveWeeks.weeks[0].move.total = 276; });
    await p.evaluate(() => saveActEdit('t1'));
    await p.waitForTimeout(1500);
    const e = await p.evaluate(() => (window.__STUB.editLog || [])[0]);
    t.check('Save changes sends edit_activity with the same id', e && e.id === 't1' && e.minutes === 90 && e.effort === 'normal', JSON.stringify(e));
    const s2 = await txt(p);
    t.check('the sheet redraws from the server: 263 today, 276 / 300', /Move minutes\s*263/.test(s2) && /276 \/ 300/.test(s2) && /90 min/.test(s2), s2.slice(0, 260));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, { width: 390, stub: { noEdit: true } });
    await p.evaluate(d => { openFiveWeeksDay(d); fwDayManage('t1'); fwDayEdit('t1'); }, T);
    await p.evaluate(() => saveActEdit('t1'));
    await p.waitForTimeout(800);
    t.check('edit_activity refused as missing: it says Editing is not available, never delete and add again', /Editing is not available yet/.test(await txt(p)) && !/add it again/.test(await txt(p)));
    await p.evaluate(d => { openFiveWeeksDay(d); fwDayManage('old1'); }, at(-5));
    const m = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .dy-panel button')].map(b => b.textContent.trim()));
    t.check('a row from 5 days ago: no Edit, and the sheet says why', !m.includes('Edit') && /last 3 days can be changed/.test(await txt(p)), JSON.stringify(m));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, { width: 390, fw: fw({ noMv: true }) });
    await p.evaluate(d => openFiveWeeksDay(d), T);
    const s = await txt(p);
    t.check('a server before stage168: the day is listed, with no Move minutes', !/Move minutes/.test(s) && /Tennis/.test(s) && /Manage/.test(s), s);
    await p.evaluate(() => fwDayManage('t1'));
    const m = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .dy-panel button')].map(b => b.textContent.trim()));
    t.check('a server before stage168: Manage offers no Edit, and no "last 3 days" line', !m.includes('Edit') && m.includes('Delete') && !/last 3 days/.test(await txt(p)), JSON.stringify(m));
    await ctx.close();
  }

  // ── 2b. Codex's corrections (2026-12-15) ──
  {   // rounding: three items of 33.4 are 100.2, so the day says 100 and its rows add up to 100 (34 + 33 + 33), never 99
    const days = [{ day: T, k: 'plan', title: 'Strength A', mins: 40, mv: 33.4 }, { day: T, k: 'library', title: 'Flow', shelf: 'conditioning', mins: 20, effort: 'normal', mv: 33.4 },
      { day: T, k: 'other', kind: 'other', title: 'Other', mins: 30, effort: 'normal', id: 'o1', mv: 33.4, watch: false }];
    const { ctx, p } = await open(browser, { width: 390, fw: fw({ days, walk: [], weekTotal: 99 }) });
    await p.evaluate(d => openFiveWeeksDay(d), T);
    t.check('the day\'s share never shows more than its week (100 rounded, week 99)', /99 of them from this day/.test(await txt(p)) && !/100 of them/.test(await txt(p)));
    const r = await p.evaluate(() => ({ tot: document.querySelector('#hist-overlay .dy-n').textContent, rows: [...document.querySelectorAll('#hist-overlay .dy-mv')].map(b => Number(b.textContent.replace(/[+,]/g, ''))) }));
    t.check('rounding: the day is rounded once (100) and its rows add up to it', r.tot === '100' && r.rows.reduce((a, b) => a + b, 0) === 100, JSON.stringify(r));
    await ctx.close();
  }
  {   // a capped day with two activities, in saved order: tennis 60 (11,700 raw) fills the 10,000, padel 30 (5,100) after it gets 0.
      // Editing the tennis to 30 (5,800) keeps its first place: +5,800 (put last, as before, it would have said +4,900).
    const days = [{ day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 't1', mv: 102, watch: false },
      { day: T, k: 'court', kind: 'padel', title: 'Padel', mins: 30, effort: 'normal', id: 'p2', mv: 45, watch: false }];
    const { ctx, p } = await open(browser, { width: 390, fw: fw({ days, walk: [] }) });
    await p.evaluate(d => openFiveWeeksDay(d), T);
    const s0 = await txt(p);
    t.check('saved order: tennis +10,000, padel none (the day is at its limit)', /\+10,000 activity credits/.test(s0) && /No activity credits: the day is at its limit/.test(s0), s0);
    await p.evaluate(() => { fwDayManage('t1'); fwDayEdit('t1'); });
    await p.fill('#dy-mins', '30');
    const est = await p.evaluate(() => document.getElementById('dy-est').textContent);
    t.check('Edit keeps the tennis in its saved place: +5,800 activity credits', /\+5,800 activity credits/.test(est), est);
    await p.evaluate(() => { fwDayManage('t1'); fwDayManage('p2'); fwDayEdit('p2'); });
    await p.fill('#dy-mins', '20');
    const est2 = await p.evaluate(() => document.getElementById('dy-est').textContent);
    t.check('Edit on the padel, still after the full tennis: +0 activity credits', /\+0 activity credits/.test(est2), est2);
    await ctx.close();
  }
  {   // walking words: exactly 5,000; activities that cover every step over it; the estimate is said to be an estimate
    const days = [{ day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 't1', mv: 102, watch: true }];
    const { ctx, p } = await open(browser, { width: 390, fw: fw({ days, walk: [{ day: T, steps: 9000, over: 6000, mv: 0 }, { day: Y, steps: 5000, over: 0, mv: 0 }] }) });
    await p.evaluate(d => openFiveWeeksDay(d), T);
    const a = await txt(p);
    t.check('overlap over the eligible steps: words, no negative sum', /4,000 of them over 5,000\. Your activities are estimated at 6,000 steps, which covers them/.test(a) && !/− 6,000/.test(a), a);
    t.check('the overlap is called an estimate', /estimated from its minutes/.test(a));
    await p.evaluate(d => openFiveWeeksDay(d), Y);
    const b = await txt(p);
    t.check('exactly 5,000: "only the steps over 5,000", never "under 5,000"', /Walking counts only the steps over 5,000/.test(b) && !/under 5,000/.test(b), b);
    await ctx.close();
  }
  {   // cycling and swimming: automatic credit, and the cap still shows when the day is full
    const { ctx, p } = await open(browser, { width: 390 });
    await p.evaluate(() => { openActivitySheet(); actPick('kind', 'cycling'); });
    const h = await p.evaluate(() => document.getElementById('act-hint').textContent);
    t.check('cycling on a full day: the cap line, not the automatic line', /already has the most activity credits: 10,000/.test(h), h);
    await p.evaluate(() => { actPick('day', actDays()[2][0]); actPick('kind', 'swim'); actPick('mins', 30); });
    const h2 = await p.evaluate(() => document.getElementById('act-hint').textContent);
    t.check('swimming on an empty day: estimated credits automatically, up to the daily step goal', /gets estimated activity credits automatically, up to your daily step goal/.test(h2), h2);
    await ctx.close();
  }

  // ── 3. How it works ──
  {
    const { ctx, p } = await open(browser, { width: 390 });
    await p.evaluate(() => openMoveSheet());
    const s = await txt(p);
    t.check('How it works: no November rollout line', !/24 November/.test(s) && /Reach 300 in a week to earn 150 XP/.test(s) && /estimate of the steps/.test(s), s);
    const fut = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .fw-mv-wk')].map(x => x.textContent.trim()));
    t.check('a week still to come is a dash, as on the chart', fut[1] === '–', JSON.stringify(fut));
    await shot(p, 'how-390-light');
    await ctx.close();
  }

  // ── 4. Dark and Farsi screenshots ──
  if (OUT) {
    for (const o of [{ dark: true, width: 320, n: 'dark-320' }, { fa: true, width: 320, n: 'fa-320' }, { fa: true, dark: true, width: 390, n: 'fa-390-dark' }]) {
      const { ctx, p } = await open(browser, o);
      await p.evaluate(() => openActivitySheet()); await p.waitForTimeout(400); await shot(p, 'add-' + o.n);
      await p.evaluate(d => { openFiveWeeksDay(d); fwDayManage('t1'); }, T); await p.waitForTimeout(400); await shot(p, 'day-' + o.n);
      await p.evaluate(() => fwDayEdit('t1')); await p.waitForTimeout(300); await shot(p, 'edit-' + o.n);
      await p.evaluate(() => openMoveSheet()); await p.waitForTimeout(300); await shot(p, 'how-' + o.n);
      await ctx.close();
    }
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
