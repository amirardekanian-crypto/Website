// Weekly doses (course move, step 2; SCHEMA.md → rx.weeks, day.weeks, cycles[n].days): node scripts/headless/weekly-doses.js
//
// A programme may say what changes from week to week. program.html turns the programme into the plan of THIS week before anything reads it
// (resolveWeek(), adoptPlan(): DATA is the week, DATA_SRC the programme whole), so the cards, Guided and the finish card need no change of
// their own. This checks, on the made-up fixture made weekly IN THE TEST (fixture.json itself stays 1:1):
//   · a cycle dated so today is week 3: a lift with rx.weeks shows week 3's sets, reps and RPE on the card, in data-sets, in Guided's set
//     steps and in the finish card's total; a slot with two variants (weeks 1-2 and 3-5) shows the week-3 one, under the same day id;
//   · the same programme re-dated to week 1 shows the base rx and the first variant;
//   · a programme with NO weekly fields is the very same object (DATA === DATA_SRC) and its Home is byte for byte what a programme that
//     goes through the whole resolver (weekly fields that change nothing) draws: every live 1:1 athlete's app is untouched;
//   · the week turns while the app is open: idle, the app opens again on the new week; with a session under way, it never does.
// Serve the repo first (python -m http.server 8796 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const DAY = 86400000;
const loc = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// The current cycle (index 1) starts `daysAgo` days ago and runs five weeks: 15 days ago is week 3, 2 days ago is week 1.
function dated(P, daysAgo) {
  const s = new Date(); s.setHours(12, 0, 0, 0);
  const start = s.getTime() - daysAgo * DAY;
  P.cycles[1].startDate = loc(start); P.cycles[1].endDate = loc(start + 34 * DAY);
  return P;
}
const lift = (P, name) => { for (const d of P.workouts.days) for (const b of d.blocks) for (const e of b.exercises) if (e.name === name) return e; };

// The fixture, weekly: the squat changes every week; Day 2 has a second version for weeks 3 to 5, same id.
function weekly(daysAgo) {
  const P = dated(H.fixture(), daysAgo);
  lift(P, 'Barbell Back Squat').rx.weeks = { 2: { rpe: 6 }, 3: { sets: 2, reps: 5, rpe: 8 }, 4: { sets: 1, reps: 'RM', rpe: 10 } };
  const d2 = P.workouts.days[1], v2 = JSON.parse(JSON.stringify(d2));
  d2.weeks = [1, 2]; v2.weeks = [3, 4, 5]; v2.focusTag = 'Upper Body, Week Three On';
  P.workouts.days.push(v2);
  return P;
}
// What day 1's sets add up to in week `wk`, worked out here from the programme (not by the app): a warm-up line counts 1, a working card its sets.
function unitsOfDay1(P, wk) {
  let n = 0;
  P.workouts.days.filter(d => d.id === 1).forEach(d => d.blocks.forEach(b => b.exercises.forEach(e => {
    const rx = Object.assign({}, e.rx, (e.rx && e.rx.weeks && e.rx.weeks[wk]) || {});
    n += e.type === 'standard' ? (parseInt(rx.sets, 10) || 0) : 1;
  })));
  return n;
}

const cardOf = (day, name) => `[...document.querySelectorAll('#day${day} .checklist-item')].find(c => c.querySelector('.item-name') && c.querySelector('.item-name').textContent.trim() === ${JSON.stringify(name)})`;

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // ── 1. Week 3 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const P = weekly(15);
    const { ctx, p } = await H.openProgram(browser, { prog: P, stub: { library: H.library() } });
    const r = await p.evaluate(`(() => {
      const sq = ${cardOf(1, 'Barbell Back Squat')};
      const sq2 = ${cardOf(1, 'Box Jump')};
      refreshConfirmCard('1');
      const conf = document.getElementById('confirm-1');
      openDayView('1'); openStepMode('1');
      const steps = STEP.seq.filter(x => x.name === 'Barbell Back Squat' && !x.group).length;
      const jump = STEP.seq.filter(x => x.name === 'Box Jump' && !x.group).length;
      const o = { wk: DATA_WEEK, dataWeek: DATA._week, weekly: DATA_WEEKLY, whole: DATA !== DATA_SRC, srcDays: DATA_SRC.workouts.days.length, days: DATA.workouts.days.map(d => d.id + ':' + d.focusTag),
        rxKeys: Object.keys(lift().rx), sets: sq.dataset.sets, reps: sq.dataset.reps, text: sq.textContent.replace(/\\s+/g, ' '),
        jumpSets: sq2.dataset.sets, steps, jump, total: dayTotals['1'], confTotal: conf.dataset.total,
        panels: document.querySelectorAll('#day2').length, tabs: document.querySelectorAll('#home-days [data-dl], .dc-row[data-dl]').length,
        planIds: planDayIds(), src: JSON.stringify(DATA_SRC.workouts.days[0]).includes('"weeks"'),
        planOf: [weekPlanOf(1, 1), weekPlanOf(1, 4), weekPlanOf(0, 1), weekPlanOf(2, 1)].map(x => x && x.map(d => d.id + ':' + d.focusTag)) };
      function lift() { return DATA.workouts.days[0].blocks.flatMap(b => b.exercises).find(e => e.name === 'Barbell Back Squat'); }
      return o;
    })()`);
    C.check('today is week 3 of the cycle', r.wk === 3 && r.dataWeek === 3, JSON.stringify([r.wk, r.dataWeek]));
    C.check('the programme is weekly, and DATA is the week while DATA_SRC keeps it whole', r.weekly === true && r.whole === true && r.srcDays === 3 && r.src === true, JSON.stringify([r.weekly, r.whole, r.srcDays, r.src]));
    C.check('the resolved squat carries no `weeks`', !r.rxKeys.includes('weeks'), r.rxKeys.join());
    C.check('the card shows week 3: data-sets 2, data-reps 5', r.sets === '2' && r.reps === '5', JSON.stringify([r.sets, r.reps]));
    C.check('the card says 2 × 5 and Effort 8/10 (not the base 4 × 6, 7/10)', /2\s*×\s*5/.test(r.text) && /Effort\s*8\/10/.test(r.text) && !/4\s*×\s*6/.test(r.text), r.text.slice(0, 200));
    C.check('a lift with no weeks is as written (Box Jump, 3 sets)', r.jumpSets === '3', r.jumpSets);
    C.check('Guided has 2 set steps for the squat (week 3), 3 for the jump', r.steps === 2 && r.jump === 3, JSON.stringify([r.steps, r.jump]));
    C.check('the day total is week 3\'s', r.total === unitsOfDay1(P, 3), JSON.stringify([r.total, unitsOfDay1(P, 3), unitsOfDay1(P, 1)]));
    C.check('the finish card total matches', Number(r.confTotal) === unitsOfDay1(P, 3), r.confTotal);
    C.check('the slot with two variants shows week 3\'s, under the same id (Day 2 once)', r.days.join('|') === '1:Acceleration & Squat Strength|2:Upper Body, Week Three On' && r.panels === 1, r.days.join('|') + ' ' + r.panels);
    C.check('the week\'s plan days are the same ids as ever', JSON.stringify(r.planIds) === '["1","2"]', JSON.stringify(r.planIds));
    C.check('weekPlanOf(current cycle, week) picks the week\'s variant, a cycle with no days of its own gives null',
      r.planOf[0][1] === '2:Upper Body & Shoulder Armour' && r.planOf[1][1] === '2:Upper Body, Week Three On' && r.planOf[2] === null && r.planOf[3] === null, JSON.stringify(r.planOf));
    C.check('no page errors', !p.errs.length, JSON.stringify(p.errs));

    // The week turns while the app is open: a session under way is never disturbed; idle, the app opens again on the new week.
    await p.evaluate(() => { window.__mark = 'still here'; });
    const turn = async () => p.evaluate(() => {
      DATA_SRC.cycles[1].startDate = DATA_SRC.cycles[1].startDate;   // (the programme is read as it stands)
      return { now: weekNowOf(DATA_SRC), drawn: DATA_WEEK };
    });
    // Re-date the cycle on the phone and in the server's answer, so the reopened app reads week 1: the cycle "starts" two days ago.
    const redate = dated(JSON.parse(JSON.stringify(P)), 2);
    await p.evaluate(newP => {
      const cfg = JSON.parse(localStorage.getItem('__stubcfg')); cfg.program = newP; localStorage.setItem('__stubcfg', JSON.stringify(cfg));
      localStorage.removeItem('plancache');
      DATA_SRC.cycles[1].startDate = newP.cycles[1].startDate; DATA_SRC.cycles[1].endDate = newP.cycles[1].endDate;   // the clock moves on: the week now is 1
    }, redate);
    const t0 = await turn();
    C.check('the week now (1) is not the week drawn (3)', t0.now === 1 && t0.drawn === 3, JSON.stringify(t0));
    await p.evaluate(() => { document.body.classList.add('session-on'); weekTurnCheck(); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(1500);
    C.check('with a session under way the app stays as it is', await p.evaluate(() => window.__mark === 'still here' && DATA_WEEK === 3), 'it reloaded');
    await p.evaluate(() => { document.body.classList.remove('session-on'); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForFunction(() => typeof DATA_WEEK !== 'undefined' && DATA_WEEK === 1 && !window.__mark
      && document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(300);
    const after = await p.evaluate(`(() => {
      const sq = ${cardOf(1, 'Barbell Back Squat')};
      return { wk: DATA_WEEK, mark: window.__mark || null, sets: sq.dataset.sets, reps: sq.dataset.reps, days: DATA.workouts.days.map(d => d.id + ':' + d.focusTag) };
    })()`).catch(e => ({ err: String(e) }));
    C.check('idle, the week turning reopens the app on the new week', after.wk === 1 && after.mark === null, JSON.stringify(after));
    C.check('...and week 1 shows the base rx and the first variant', after.sets === '4' && after.reps === '6' && (after.days || []).join('|') === '1:Acceleration & Squat Strength|2:Upper Body & Shoulder Armour', JSON.stringify(after));
    C.check('no page errors after the turn', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // ── 2. Week 1 from the start ────────────────────────────────────────────────────────────────────────────────────────────
  {
    const P = weekly(2);
    const { ctx, p } = await H.openProgram(browser, { prog: P, stub: { library: H.library() } });
    const r = await p.evaluate(`(() => {
      const sq = ${cardOf(1, 'Barbell Back Squat')};
      return { wk: DATA_WEEK, sets: sq.dataset.sets, reps: sq.dataset.reps, text: sq.textContent.replace(/\\s+/g, ' '), total: dayTotals['1'],
               days: DATA.workouts.days.map(d => d.id + ':' + d.focusTag) };
    })()`);
    C.check('re-dated to week 1: the base rx (4 sets of 6) and the first variant', r.wk === 1 && r.sets === '4' && r.reps === '6' && /4\s*×\s*6/.test(r.text)
      && r.total === unitsOfDay1(P, 1) && r.days.join('|') === '1:Acceleration & Squat Strength|2:Upper Body & Shoulder Armour', JSON.stringify(r));
    await ctx.close();
  }

  // ── 3. A cycle with no dates is week 1 ──────────────────────────────────────────────────────────────────────────────────
  {
    const P = weekly(2); P.cycles[1].startDate = null; P.cycles[1].endDate = null;
    delete P.cycles[1].startDate; delete P.cycles[1].endDate;
    const { ctx, p } = await H.openProgram(browser, { prog: P, stub: { library: H.library() } });
    const r = await p.evaluate(() => ({ wk: DATA_WEEK, days: DATA.workouts.days.map(d => d.id).join() }));
    C.check('no dates: week 1, every id once', r.wk === 1 && r.days === '1,2', JSON.stringify(r));
    await ctx.close();
  }

  // ── 4. A programme with NO weekly fields is untouched ───────────────────────────────────────────────────────────────────
  {
    const plain = H.fixture();
    const noop = JSON.parse(JSON.stringify(plain));
    // The same plan through the WHOLE resolver: every day runs in every week, and the weekly rx names nothing that changes.
    noop.workouts.days.forEach(d => { d.weeks = [1, 2, 3, 4, 5]; });
    lift(noop, 'Barbell Back Squat').rx.weeks = { 3: {} };
    const open = async P => {
      const o = await H.openProgram(browser, { prog: P, stub: { library: H.library() } });
      const r = await o.p.evaluate(() => ({ same: DATA === DATA_SRC, weekly: DATA_WEEKLY, enumerable: JSON.stringify(Object.keys(DATA)),
        resolved: resolveWeek(DATA, 3) === DATA, json: JSON.stringify(DATA) === JSON.stringify(DATA_SRC),
        home: document.getElementById('screen-home').innerHTML, days: [...document.querySelectorAll('[id^="day"]')].map(e => e.id).join() }));
      await o.ctx.close();
      return r;
    };
    const a = await open(plain), b = await open(noop);
    C.check('no weekly fields: DATA is the very same object as the programme, not a copy', a.same === true && a.weekly === false && a.resolved === true && a.json === true, JSON.stringify([a.same, a.weekly, a.resolved]));
    C.check('...and the week number is not a key of the plan (it would travel with it)', !a.enumerable.includes('_week'), a.enumerable);
    C.check('weekly fields that change nothing go through the whole resolver (a copy)', b.same === false && b.weekly === true, JSON.stringify([b.same, b.weekly]));
    // A weekly programme's Home carries "Week N of M" (step 2 part 2: scripts/headless/week-tiles.js); that one door is the only difference.
    const bHome = b.home.replace(/<button[^>]*id="home-week-door"[\s\S]*?<\/button>/, '');
    C.check('Home is byte for byte the same with and without passing through resolveWeek (bar the Week N of M door)', a.home === bHome && a.home.length > 2000, `${a.home.length} vs ${bHome.length}`);
    C.check('the day panels are the same', a.days === b.days && a.days.length > 0, a.days + ' | ' + b.days);
    // A plain programme never reloads when the week turns: nothing about it changes with the week.
    const { ctx, p } = await H.openProgram(browser, { prog: dated(H.fixture(), 2), stub: { library: H.library() } });
    await p.evaluate(() => { window.__mark = 1; DATA_SRC.cycles[1].startDate = '2020-01-01'; DATA_SRC.cycles[1].endDate = '2020-02-05'; weekTurnCheck(); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(1200);
    C.check('a plain programme never reopens when the week turns', await p.evaluate(() => window.__mark === 1), 'it reloaded');
    C.check('no page errors (plain)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
