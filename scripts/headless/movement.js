// Steps, Exercise and Total Movement in the athlete app (stage169, Amir and Codex, 2026-12-16): node scripts/headless/movement.js
//
// On a server with stage169 (the stub's fiveWeeks.mvc) Your weeks is ONE card (plan sessions and the calendar on tap, the last 7 days, daily steps from
// the RECORDED steps only, Exercise against 150, Total Movement against the athlete's target and best, Add activity) with How it works beside the
// heading; Home's Steps counts outside steps + the capped exercise credit from the switch-over and says why it differs from the device count; Add
// activity estimates the steps a counted activity holds, takes the athlete's own number, asks once about a 0, previews the day and leaves a receipt;
// a programme session's steps answer is corrected from the day's details (set_overlap(), no activity row). Without stage169 nothing changes.
// The numbers are the server's (the made-up items below, worked out by hand from the rules); the phone's own twin is held to the SQL by
// scripts/movement-c/sql-check.mjs. Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE).
'use strict';
const H = require('./lib');

const DAY = 86400000;
const ymd = d => d.toISOString().slice(0, 10);
const at = n => ymd(new Date(Date.now() + n * DAY));   // the pages here run in UTC
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const TEN = at(0);

// The server's items (movement_items()), worked out by hand: tennis 60 normal = 6.8 MET → Move 102, credit round(60×6.8/3.5)×100 = 11,700, rate 73;
// a plan session 60 at RPE 6 = 5.0 MET → Move 75, credit 8,600, rate 15; run 30 normal = 9.3 MET → Move 69.75, credit 8,000, rate 165.
const tennisItem = (day, ref, on, inn) => ({ day, src: 'act', ref, kind: 'tennis', mins: 60, met: 6.8, m: 102, cr: 11700, on, rate: 73, in: inn == null ? null : inn });
const planItem = (day, ref, on) => ({ day, src: 'plan', ref, kind: 'gym', mins: 60, met: 5, m: 75, cr: 8600, on, rate: 15, in: null });
function fiveWeeks(o = {}) {
  const fw = {
    n: 2, from: at(-9), to: at(11), current: true, move: { line: 300, mark: 150, xp: 150, est: { per: 4, met_floor: 3 } },
    weeks: [
      { w: 1, from: at(-9), to: at(-3), plan: 3, done: 2, held: false, now: false, days: [{ day: at(-8), k: 'plan', title: 'Legs', mins: 60, ref: 'p|8' }], move: { total: 200, xp: 0 } },
      { w: 2, from: at(-2), to: at(4), plan: 3, done: 1, held: false, now: true, days: [
        { day: at(-1), k: 'plan', title: 'Upper Push', mins: 60, ref: 'p|1' },
        { day: TEN, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 'a1', watch: true } ], move: { total: 180, xp: 0 } },
      { w: 3, from: at(5), to: at(11), plan: 3, done: 0, held: false, now: false, days: [] }
    ],
    acts: [{ day: TEN, kind: 'tennis', mins: 60, effort: 'normal', id: 'a1', watch: true }]
  };
  if (o.mvc !== false) fw.mvc = { from: o.from || at(-2), share: 0.5, goal: 150, per: 4, floor: 3, pref: false,
    rates: { tennis: 73, match: 73, padel: 60, beach_tennis: 50, pickleball: 50, squash: 75, badminton: 70, run: 165, football: 85, gym: 15, cycling: 0, swim: 0, other: null },
    days: [], items: [planItem(at(-8), 'p|8', false), planItem(at(-1), 'p|1', false), tennisItem(TEN, 'a1', true)] };
  return fw;
}
// Typed steps: today 12,500 (the device counted the tennis), yesterday 9,000, three days ago none (missing, never 0)
// six days ago a RECORDED 0 (a number, so it counts in the average), three days ago nothing (missing, never a 0)
const LOG = { [TEN]: { steps: 12500 }, [at(-1)]: { steps: 9000 }, [at(-2)]: { steps: 8000 }, [at(-4)]: { steps: 7000 }, [at(-6)]: { steps: 0 } };

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const settle = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));
async function open(browser, o = {}) {
  const { ctx, p } = await H.openProgram(browser, { w: o.w || 390, h: 844, tz: 'UTC', dark: !!o.dark,
    stub: Object.assign({ fiveWeeks: o.fw || fiveWeeks(o) }, o.stub || {}), seed: { _hab_cfg: CFG, _hab_log: o.log || LOG } });
  await p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await H.until(p, () => (window.__STUB.calls || []).includes('rpc:get_five_weeks'), 3000);
  await p.waitForTimeout(600);
  return { ctx, p };
}
const text = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. Your weeks: one card, How it works beside the heading, no Move minutes card ──────────────────────────────────────────
    {
      const { ctx, p } = await open(browser);
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      const c = await p.evaluate(() => { const w = document.getElementById('fw-wrap'), q = s => w.querySelectorAll(s).length;
        return { card: q('.mvw'), move: q('.fw-mv'), cal: q('.fw-cal'), tiles: q('.mvw-t'), how: !!document.getElementById('fw-how') && !document.getElementById('fw-how').hidden, add: q('.mvw-add') }; });
      ok('one card, no Move minutes card, no separate calendar card', [c.card, c.move, c.cal], [1, 0, 0]);
      ok('the last 7 days are 7 tiles', c.tiles, 7);
      ok('How it works sits beside the heading, Add activity inside the card', [c.how, c.add], [true, 1]);
      ok('daily steps are on Home → Steps, not on Your weeks (Codex, 2026-12-16)', await p.evaluate(() => document.querySelectorAll('#fw-wrap .mvw-steps').length), 0);
      ok('no target and no best yet: the dial is a neutral track, nothing filled', await p.evaluate(() => [!!document.querySelector('#fw-wrap .mvw-dt'), document.querySelectorAll('#fw-wrap .mvw-dv').length]), [true, 0]);
      // Exercise this week: yesterday's plan 75 + today's tennis 102 = 177 of 150
      ok('Exercise this week against 150', await text(p, '#fw-wrap .mvw-ex .mvw-rv'), '177 / 150 min');
      ok('Exercise: goal reached, minutes over', await text(p, '#fw-wrap .mvw-st'), 'Goal reached · 27 min over');
      // Total: yesterday 75 + 90 (9,000 outside) + today 102 + (12,500 − 4,380)/100 = 81.2; the day before yesterday 80 → 428.2
      ok('Total Movement this week (estimated: the tennis steps are an estimate)', await text(p, '#fw-wrap .mvw-dr'), 'This week 428 points, estimated');
      ok('no target before 4 full weeks', await text(p, '#fw-wrap .mvw-tl2 span'), 'Your target comes after 4 full weeks · 1 of 4');
      // the calendar opens inside the card
      await p.click('#fw-wrap .mvw-plan');
      await settle(p);
      ok('the cycle calendar opens in the card', await p.evaluate(() => { const c = document.getElementById('mvw-cal'); return !!c && !c.hidden && c.querySelectorAll('.fw-r').length > 0; }), true);
      // How it works: four folded parts
      await p.click('#fw-how');
      await settle(p);
      ok('How it works: four parts, each with its chevron', await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .mvs-how summary')].map(s => [s.textContent, !!s.querySelector('.mvs-chv')])),
        [['How much of your Steps goal can exercise fill?', true], ['Exercise minutes', true], ['Total Movement', true], ['Step estimates and corrections', true]]);
      ok('How it works: the cap is half of their goal', /up to half of your goal: 5,000 steps a day/.test(await text(p, '#hist-overlay .mvs-how')), true);
      await p.evaluate(() => document.getElementById('hist-overlay').classList.remove('visible'));
      // History and Compare
      await p.click('#fw-wrap .mvw-link');
      await settle(p);
      ok('History: this week first', await text(p, '#hist-overlay .mvs-wk.is-now'), 'This week 428');
      await p.click('#hist-overlay .mvs-go');
      await settle(p);
      // last 7 full days: 165 + 80 + 70 = 315; the 7 before: the plan session 8 days ago, 75 → +240 · +320%
      ok('Compare: the change in points and in %', await text(p, '#hist-overlay .mvs-big'), '315 points · +240 · +320%');
      ok('Compare: no step line here any more (it is on Home → Steps)', /Daily steps/.test(await text(p, '#hist-overlay .mvs')), false);
      ok('Compare: seven pairs', await p.evaluate(() => document.querySelectorAll('#hist-overlay .mvs-pr').length), 7);
      await ctx.close();
    }
    // ── 2. A server without stage169: the old cards, nothing new ─────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser, { mvc: false });
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .fw-card', 3000);
      const c = await p.evaluate(() => ({ mvw: document.querySelectorAll('#fw-wrap .mvw').length, cal: document.querySelectorAll('#fw-wrap .fw-cal').length, how: !!document.getElementById('fw-how') && !document.getElementById('fw-how').hidden }));
      ok('without stage169: the calendar card as before, no new card, no How it works', c, { mvw: 0, cal: 1, how: false });
      await ctx.close();
    }
    // ── 3. Home's Steps: outside steps + the capped credit, and the line that says why ───────────────────────────────────────────
    {
      const { ctx, p } = await open(browser);
      await p.evaluate(() => goTo('home'));
      await p.waitForTimeout(400);
      // today: 12,500 recorded − 4,380 (≈73 × 60) + min(5,000, 11,700) = 13,120; the server scores it the same (hab_log_credited())
      ok('Steps counts 13,120 (12,500 − ≈4,380 + 5,000)', await p.evaluate(() => window.AAHabits.valOf(window.AAHabits.TKEY(), 'steps')), 13120);
      await p.evaluate(() => openHabSheet('steps'));
      await p.waitForTimeout(300);
      ok('the line keeps the device count and says why', await text(p, '#hb-sheet .hb-wrap[data-h="steps"] .hb-mv'), '12,500 recorded − ≈4,380 in exercise + 5,000 exercise credit');
      // Home → Steps: the last 7 full days' RECORDED steps: 9,000 + 8,000 + 7,000 + a recorded 0, over 4 days (the missing day is left out)
      ok('Home → Steps: the 7-day average counts a recorded 0, not a missing day', await text(p, '#hb-sheet .hbs-sw .mvs-kv'), 'Daily average · last 7 full days 6,000');
      ok('Home → Steps: against their own goal', await text(p, '#hb-sheet .hbs-sw .hbs-swl'), '4,000 below your goal of 10,000');
      ok('Home → Steps: how many days had a number', await text(p, '#hb-sheet .hbs-sw .mvs-note'), 'In the last 7 days you recorded your steps on 4 days, and on 0 in the 7 days before. Only days you entered a number count in the average.');
      // the day before the switch-over keeps its old score: 3 days ago had no activity, so it is the typed number
      ok('a day before the switch-over is scored as before', await p.evaluate(d => window.AAHabits.valOf(d, 'steps'), at(-4)), 7000);
      await ctx.close();
    }
    // ── 4. Add activity: the estimate, Adjust, the 0 question, the preview, the save with the number, the receipt ─────────────────────
    {
      const { ctx, p } = await open(browser, { stub: { mvcItem: { mins: 30, met: 9.3, m: 69.75, cr: 8000, rate: 165 } } });
      await p.evaluate(() => { goTo('plan'); openActivitySheet(); });
      await settle(p);
      await p.evaluate(() => { actPick('kind', 'run'); actPick('mins', 30); actPick('watch', true); });
      await settle(p);
      ok('run 30, device Yes: estimated at 165 a minute', await text(p, '#act-estl'), 'Estimated in session · ≈4,950 steps');
      // 12,500 − (≈4,380 tennis + ≈4,950 run) + min(5,000, 11,700 + 8,000) = 8,170: logging corrects the Steps shown before (accepted, 2026-12-16)
      ok('the preview: steps after saving, against their goal', await text(p, '#act-pvw .act-pvh'), 'Steps after saving ≈ 8,170 / 10,000');
      await p.click('#hist-overlay .act-adj');
      await settle(p);
      await p.fill('#act-steps', '0');
      await p.dispatchEvent('#act-steps', 'input');
      await settle(p);
      ok('a 0 asks once and Save waits', [await text(p, '#act-pvw .act-warn'), await p.evaluate(() => document.querySelector('#act-foot .act-go').disabled)],
        ['No steps recorded during training? Choose No above.', true]);
      await p.fill('#act-steps', '4000');
      await p.dispatchEvent('#act-steps', 'input');
      await settle(p);
      ok('their own number: recorded, not estimated', await text(p, '#act-estl'), 'Recorded in session · 4,000 steps');
      await p.click('#act-foot .act-go');
      await H.until(p, () => !!document.querySelector('#hist-overlay .act-rc'), 3000);
      const sent = await p.evaluate(() => (window.__STUB.actLog || []).slice(-1)[0]);
      ok('saved with their number', [sent && sent.kind, sent && sent.minutes, sent && sent.watch, sent && sent.steps_in], ['run', 30, true, 4000]);
      ok('the receipt says it and shows the week', [await text(p, '#hist-overlay .readiness-title'), !!(await text(p, '#hist-overlay .act-rc-wk'))], ['Activity saved', true]);
      // Other has no rate: its number is typed
      await p.evaluate(() => { openActivitySheet(); actPick('kind', 'other'); actPick('watch', true); });
      await settle(p);
      ok('Other, device Yes: the number is asked for', [await text(p, '#act-pvw .act-warn'), await p.evaluate(() => document.querySelector('#act-foot .act-go').disabled)],
        ['Enter the steps counted during this activity.', true]);
      await ctx.close();
    }
    // ── 5. A programme session's answer, corrected from the day's details (no activity row) ────────────────────────────────────────
    {
      const { ctx, p } = await open(browser);
      await p.evaluate(d => { goTo('plan'); openFiveWeeksDay(d); }, at(-1));
      await settle(p);
      ok('the day says its steps: recorded, outside, credit', await text(p, '#hist-overlay .mvd-steps .dy-sh'), 'Steps 14,000 / 10,000');
      await p.evaluate(() => { const b = [...document.querySelectorAll('#hist-overlay .dy-man')].find(x => x.textContent === 'Adjust'); b.click(); });
      await settle(p);
      await p.evaluate(() => mvcOvlPick(true));
      await settle(p);
      await p.fill('#dy-ovl-n', '900');
      await p.dispatchEvent('#dy-ovl-n', 'input');
      await p.evaluate(() => mvcOvlSave());
      await H.until(p, () => (window.__STUB.ovlLog || []).length > 0, 3000);
      ok('set_overlap() takes the programme session\'s number', await p.evaluate(() => window.__STUB.ovlLog[0]), { src: 'plan', ref: 'p|1', day: at(-1), watch: true, steps_in: 900 });
      await settle(p);
      // 9,000 − 900 + min(5,000, 8,600) = 13,100
      ok('the day follows at once', await text(p, '#hist-overlay .mvd-steps .dy-sh'), 'Steps 13,100 / 10,000');
      await ctx.close();
    }
    // ── 6. 320 px, dark: nothing runs off the side ─────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser, { w: 320, dark: true });
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      ok('320 px dark: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
      if (process.argv.includes('--shots')) await p.screenshot({ path: process.argv[process.argv.indexOf('--shots') + 1] + '/weeks-320-dark.png', fullPage: true });
      await ctx.close();
    }
    // ── Farsi: every new screen, and nothing English left on it (the engine's own list of strings it had no words for) ──────────────
    {
      const { ctx, p } = await open(browser, { stub: { mvcItem: { mins: 30, met: 9.3, m: 69.75, cr: 8000, rate: 165 } } });
      await p.evaluate(() => localStorage.setItem('aa_lang', 'fa'));
      await p.reload(); await p.waitForTimeout(1500);
      await p.evaluate(() => { loadFiveWeeks(); }); await p.waitForTimeout(700);
      const visit = [() => goTo('plan'), () => mvcCalToggle(), () => openMvcHow(), () => { document.querySelectorAll('#hist-overlay details').forEach(d => d.open = true); }, () => openMvcHistory(), () => openMvcCompare(),
        () => openMvcExercise(), d => openFiveWeeksDay(d), d => openFiveWeeksDay(d), () => { openActivitySheet(); actPick('kind', 'run'); actPick('mins', 30); actPick('watch', true); },
        () => actStepsAdjust('act'), () => { actStepsInput('act', '0'); }, () => { actStepsInput('act', '99999'); }, () => { actStepsInput('act', '4000'); },
        () => { openActivitySheet(); actPick('kind', 'other'); actPick('watch', true); }, () => { goTo('home'); openHabSheet('steps'); }];
      const days = [TEN, at(-1)];
      let di = 0;
      for (const f of visit) { await p.evaluate(`(${f.toString()})(${JSON.stringify(f.length ? days[di++] : null)})`); await p.waitForTimeout(250); }
      // the day's correction panel and the receipt
      await p.evaluate(d => { openFiveWeeksDay(d); const b = [...document.querySelectorAll('#hist-overlay .dy-man')].find(x => x.closest('.dy-k-p')); if (b) b.click(); }, at(-1));
      await p.waitForTimeout(250); await p.evaluate(() => mvcOvlPick(true)); await p.waitForTimeout(250);
      await p.evaluate(() => { openActivitySheet(); actPick('kind', 'run'); actPick('mins', 30); actPick('watch', true); }); await p.waitForTimeout(200);
      await p.evaluate(() => saveActivity()); await H.until(p, () => !!document.querySelector('#hist-overlay .act-rc'), 3000); await p.waitForTimeout(300);
      await p.evaluate(() => { document.getElementById('hist-overlay').classList.remove('visible'); goTo('home'); openHabSheet('steps'); }); await p.waitForTimeout(300);
      ok('Farsi: a grouped number uses ٬, in Persian digits (Home → Steps average)', await p.evaluate(() => (document.querySelector('#hb-sheet .hbs-sw .mvs-kv b') || {}).textContent), '۶٬۰۰۰');
      const miss = await p.evaluate(() => [...(window.AAI18N && AAI18N.missing || [])]);
      // the made-up programme's own words (fixture.json: its cues, notes and names) are not this screen's
      const FIXTURE = /Sit Back|Upper Push|Legs|Alex|Rivera|Lift it off|^Stand |Swing your arms|Rest the bar|Lower your hips|Back foot|Front shin|^Day \d Done$|^Rest up\.$|Shoulder work|RPE 7|Earn the adaptation|Land soft|Brace before|Knees over|Drive the floor|Hips shooting|Ribs down|Stack the hips|Understanding effort|This is where the body|Measurable strength|AA Performance|amirardekani|Split Step|Off the Glass|Between Sets|^AA$|^AR$/;
      const ours = miss.filter(s => !FIXTURE.test(s));
      if (process.argv.includes('--missing')) console.log(JSON.stringify(ours, null, 1));
      ok('Farsi: every string on the new screens has words', ours, []);
      await ctx.close();
    }
    // ── Screens for review (--shots <folder>): the card, Add activity, the receipt, the day, How it works, Home's Steps; light and dark ──────────
    if (process.argv.includes('--shots')) {
      const dir = process.argv[process.argv.indexOf('--shots') + 1], fa = process.argv.includes('--fa'), W = process.argv.includes('--w') ? Number(process.argv[process.argv.indexOf('--w') + 1]) : 390;
      for (const dark of [false, true]) {
        const tag = (fa ? 'fa-' : '') + (W !== 390 ? W + '-' : '') + (dark ? 'dark' : 'light');
        const { ctx, p } = await open(browser, { w: W, dark, stub: { mvcItem: { mins: 30, met: 9.3, m: 69.75, cr: 8000, rate: 165 } } });
        if (fa) { await p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); }); await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => loadFiveWeeks()); await p.waitForTimeout(600); }
        const shot = async (name, sel) => { await settle(p); const el = sel ? await p.$(sel) : null; await (el || p).screenshot(Object.assign({ path: `${dir}/${tag}-${name}.png` }, el ? {} : { fullPage: false })); };
        await p.evaluate(() => goTo('plan'));
        await H.visible(p, '#fw-wrap .mvw', 3000);
        await p.evaluate(() => { document.getElementById('fw-title').scrollIntoView(); document.querySelectorAll('.tabbar, nav.bottom, #tabbar').forEach(e => e.style.visibility = 'hidden'); });
        await shot('1-your-weeks', '#fw-wrap');
        await p.evaluate(() => { openMvcHow(); document.querySelectorAll('#hist-overlay details').forEach((d, i) => { d.open = i < 2; }); }); await shot('2-how-it-works', '#hist-overlay .readiness-modal');
        await p.evaluate(() => openMvcHistory()); await shot('3-history', '#hist-overlay .readiness-modal');
        await p.evaluate(() => openMvcExercise()); await shot('4-exercise', '#hist-overlay .readiness-modal');
        await p.evaluate(d => openFiveWeeksDay(d), TEN); await shot('5-day-today', '#hist-overlay .readiness-modal');
        await p.evaluate(() => { openActivitySheet(); actPick('kind', 'run'); actPick('mins', 30); actPick('watch', true); }); await shot('6-add-activity', '#hist-overlay .readiness-modal');
        await p.click('#hist-overlay .act-adj'); await shot('7-add-adjust', '#hist-overlay .readiness-modal');
        await p.click('#act-foot .act-go'); await H.until(p, () => !!document.querySelector('#hist-overlay .act-rc'), 3000); await shot('8-receipt', '#hist-overlay .readiness-modal');
        await p.evaluate(() => { document.getElementById('hist-overlay').classList.remove('visible'); goTo('home'); openHabSheet('steps'); }); await shot('9-steps-sheet', '#hb-sheet');
        await ctx.close();
      }
    }
  } finally { await browser.close(); }
  console.log(`movement: ${pass} passed, ${fail} failed`);
  fails.forEach(f => console.log('  FAIL ' + f));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
