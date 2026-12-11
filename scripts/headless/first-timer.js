// The first-timer fixes (2026-10-11, Content/CLIENT-APP-MAP.md): the Library counts retry after a failed load, Game Plan's dates are
// local days, Reset clears a circuit's round ratings, the sore-only wording, sign-in's WhatsApp link, the readiness button's count and
// the scroll to the finish card, and the decisions of 2026-10-11: the closed circle and the empty-weight nudge for first-timers, the clock offer, the
// Welcome's ✕ and Back, Game Plan's banner-only tap, the notes in a centred box, and that the rest pill is gone. Serve the repo (see lib.js), then: TZ=America/Los_Angeles node scripts/headless/first-timer.js
// (the date check needs a zone west of UTC; in UTC it passes either way).
'use strict';
const H = require('./lib');

const t = H.checker();
(async () => {
  const browser = await H.launch();

  // ── the programme: the fixture plus one circuit in Day 1's Core block ──
  const prog = H.fixture();
  prog.workouts.days[0].blocks[2].exercises.push({
    type: 'circuit', name: 'Repeat-Effort Circuit', rx: { rounds: 2, rest: 60 },
    items: [{ name: 'Squat Jump', exId: 'squat-jump', rx: { time: '20 seconds' } }, { name: 'Mountain Climber', exId: 'mountain-climber', rx: { time: '20 seconds' } }],
  });
  const cur = prog.cycles[prog.currentCycleIndex];

  // ── 1. dates on Progress are the local day (needs TZ west of UTC) ──
  // Since 2026-10-13 the dates and the days left are on the This cycle cover (the header's dates line and the days-left banner are gone): the cover's
  // mono line reads "SEP 29 – NOV 2" and, in the cycle's last 14 days, "· 9 DAYS LEFT". The fixture's cycle ends in 24 days, so a second one ends in 9, to run the days-left check.
  {
    const mon = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    const f = iso => { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + mon[m - 1]; };   // day first (Love All B31, 2026-10-24)
    const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const endingIn = n => {   // the current cycle ends n local days from today, five weeks long
      const P = H.fixture(), c = P.cycles[P.currentCycleIndex], e = new Date(); e.setHours(12, 0, 0, 0); e.setDate(e.getDate() + n);
      const s = new Date(e); s.setDate(s.getDate() - 34);
      c.startDate = ymd(s); c.endDate = ymd(e);
      return P;
    };
    for (const [pg, tag] of [[prog, 'ends in 24 days'], [endingIn(9), 'ends in 9 days'], [endingIn(0), 'ends today'], [endingIn(1), 'ends tomorrow']]) {
      const c = pg.cycles[pg.currentCycleIndex];
      const { ctx, p } = await H.openProgram(browser, { prog: pg });
      await p.evaluate(() => goTo('plan'));
      await p.waitForTimeout(300);
      // stage 4: the road's Now card says "Week N of 5" (no dates line on it any more); N counts local days from the cycle's own start, 34 days before its end
      const got = await p.evaluate(() => { const e = document.querySelector('#road-wrap .rd-card.is-now .rd-ft small'); return e ? e.innerText : ''; });
      const todayLocal = new Date(); todayLocal.setHours(0, 0, 0, 0);
      const [sy, sm, sd] = c.startDate.split('-').map(Number);
      const wk = Math.min(5, Math.floor(Math.round((todayLocal - new Date(sy, sm - 1, sd)) / 86400000) / 7) + 1);
      t.check('Progress: the Now card counts its week from the local start day, ' + tag + ' (TZ ' + (process.env.TZ || 'default') + ')', got.replace(/\s+/g, ' ').trim() === 'Week ' + wk + ' of 5', 'want "Week ' + wk + ' of 5" got "' + got.replace(/\s+/g, ' ') + '"');
      t.check('no days-left banner and no dates line in the header, ' + tag, await p.evaluate(() => !document.getElementById('sub-banner-wrap') && !document.querySelector('.sub-banner, .athlete-card-dates')));
      await ctx.close();
    }
  }

  // ── 2. the check-in (stage 3, 2026-12-08, a card on the day page; since 2026-12-11 asked after Start in the sheet): Start is never grey, the
  //       questions stay open until Let's go, and the day then shows them folded ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    await p.evaluate(() => openDayView('1')); await p.waitForTimeout(300);
    const st = () => p.evaluate(() => { const c = document.getElementById('rdy-sheet'), d = document.querySelector('#day-view .day-content.active .rdy'), s = document.querySelector('#day-view .day-content.active .session-timer-btn:not(.guided)');
      return { sheet: !!c && document.getElementById('hist-overlay').classList.contains('visible'), dots: c ? c.querySelectorAll('.rdy-dot').length : 0, day: d && d.dataset.mode, start: s ? !s.disabled : null }; });
    let s = await st();
    t.check('check-in: before Start no check-in on the day, and Start is never grey', !s.sheet && !s.day && s.start === true, JSON.stringify(s));
    await p.evaluate(() => toggleSessionTimer('1')); await p.waitForTimeout(300);
    await p.evaluate(() => { pickReadiness('1', 'sleep', 3); pickReadiness('1', 'energy', 3); }); await p.waitForTimeout(150);
    s = await st();
    t.check('check-in: Start opens the three questions in the sheet; two answers and it is still open', s.sheet && s.dots === 15, JSON.stringify(s));
    await p.evaluate(() => { pickReadiness('1', 'soreness', 4); pickPain('1', false); }); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('#hist-overlay .rdy-go').click()); await p.waitForTimeout(300);
    s = await st();
    t.check('check-in: all four answered, Let\'s go, and the day shows it folded', !s.sheet && s.day === 'fold', JSON.stringify(s));
    await ctx.close();
  }

  // ── 3. Reset clears a circuit's round ratings, keeps its kg ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    await p.evaluate(() => openDayView('1')); await p.waitForTimeout(300);
    const found = await p.evaluate(() => { const c = document.querySelector('#day-view .round-group'); if (!c) return null; if (c.classList.contains('collapsed')) toggleExpand(c); return { rows: c.querySelectorAll('.rpe-row').length, rounds: c.dataset.rounds, logw: c.dataset.logWeight }; });
    t.check('circuit card is in Day 1', !!found, JSON.stringify(found));
    if (found) {
      await p.evaluate(() => { const c = document.querySelector('#day-view .round-group'); c.querySelectorAll('.rpe-row').forEach(r => r.classList.add('visible')); const b = c.querySelector('.rpe-row .rpe-btn[data-rpe="8"]'); b.click(); });
      let keys = await p.evaluate(() => Object.keys(localStorage).filter(k => k.includes('_rpe_Repeat-Effort_Circuit')));
      t.check('a round rating is stored before Reset', keys.length >= 1, keys.join(','));
      await p.evaluate(() => resetDay('1')); await p.waitForTimeout(300);
      keys = await p.evaluate(() => Object.keys(localStorage).filter(k => k.includes('_rpe_Repeat-Effort_Circuit')));
      const sel = await p.evaluate(() => document.querySelectorAll('#day-view .round-group .rpe-btn.selected').length);
      t.check('Reset removes the round rating from storage', keys.length === 0, keys.join(','));
      t.check('Reset un-selects the round rating on screen', sel === 0, sel);
    }
    t.check('no page errors (reset)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. sign-in: "Message Amir" is a real WhatsApp link ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    const href = await p.evaluate(() => { showSignIn(); const a = document.getElementById('si-help-wa'); return a ? a.href : 'no link'; });
    t.check('sign-in help link points at WhatsApp with the reason written', /^https:\/\/wa\.me\/447435363461\?text=Hi%20Amir/.test(href), href);
    await ctx.close();
  }

  // ── 5. Library counts: a failed first load is not frozen as 0 ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    await p.route('**/workouts/index.json', r => r.abort());
    await p.route('**/articles/index.json', r => r.abort());
    await p.evaluate(() => goLibrary()); await p.waitForTimeout(1500);
    const a = await p.evaluate(() => ({ s: document.getElementById('sessions-count').textContent.trim(), loaded: _libCountsLoaded }));
    t.check('failed load leaves the counts blank and not marked loaded', a.s === '' && a.loaded === false, JSON.stringify(a));
    await p.unroute('**/workouts/index.json'); await p.unroute('**/articles/index.json');
    await p.evaluate(() => { goTo('home'); goLibrary(); }); await p.waitForTimeout(2000);
    const b = await p.evaluate(() => ({ s: document.getElementById('sessions-count').textContent.trim(), r: document.getElementById('playbook-count').textContent.trim() }));
    t.check('the next visit loads them', /^\d+$/.test(b.s) && /^\d+$/.test(b.r) && b.s !== '0', JSON.stringify(b));
    await ctx.close();
  }

  // ── 6. the Today line's wording (stage 3: "Today: ..." says what the check-in did, in one plain line) ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    const out = await p.evaluate(() => ({
      sore: readinessBannerHtml('1', { level: 'green', sore: 'half' }, {}),
      low: readinessBannerHtml('1', { level: 'amber', sore: null }, {}),
      red: readinessBannerHtml('1', { level: 'red', sore: null }, {}),
    }));
    t.check('sore-only: "jumps and landings halved, because you are sore"', /jumps and landings halved, because you are sore/.test(out.sore), out.sore.replace(/\s+/g, ' ').slice(0, 200));
    t.check('lower day: "every effort 1 lower"', /every effort 1 lower/.test(out.low));
    t.check('short day: "a short day"', /a short day/.test(out.red));
    await ctx.close();
  }

  // ── 7. after the last card closes, the finish card is brought into view (a standard card last, then a circuit last) ──
  for (const [label, pr] of [['standard card last', H.fixture()], ['circuit last', prog]]) {
    const { ctx, p } = await H.openProgram(browser, { prog: pr });
    await p.evaluate(() => openDayView('1')); await p.waitForTimeout(300);
    await p.evaluate(() => { startTimerNow('1'); window.scrollTo(0, 0); });
    const n = await p.evaluate(() => document.querySelectorAll('#day-view .checklist-item').length);
    for (let i = 0; i < n; i++) {
      // like a person: open the card, tick it (a circuit: tick, then rate each round)
      await p.evaluate(i => {
        const c = document.querySelectorAll('#day-view .checklist-item')[i];
        if (c.classList.contains('collapsed')) toggleExpand(c);
        if (!c.classList.contains('checked')) toggleCheckOnly(c, '1');
        if (c.classList.contains('round-group')) c.querySelectorAll('.rpe-row').forEach(r => r.querySelector('.rpe-btn[data-rpe="7"]').click());
      }, i);
      await p.waitForTimeout(1000);
    }
    await p.waitForTimeout(1000);
    // The card's top and its Done on screen (2026-10-13). With a Still to log list (2026-10-25: nothing here was weighed or rated) the card is
    // taller than the phone, and Done is what must show. The WhatsApp row
    // under Done may sit below the fold on a short phone; Done is what the card is for.
    const r = await p.evaluate(() => { const c = document.getElementById('confirm-1'), b = c.getBoundingClientRect(), d = c.querySelector('.confirm-btn').getBoundingClientRect();
      return { vis: c.classList.contains('visible'), top: Math.round(b.top), done: Math.round(d.bottom), h: innerHeight, miss: c.querySelectorAll('.cf-miss-row').length }; });
    t.check('finish card is on screen after the last card closes, its Done visible (' + label + ')', r.vis && (r.top >= 0 || r.miss) && r.done <= r.h + 4, JSON.stringify(r));
    t.check('no page errors (' + label + ')', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 8. Welcome (stage 8: a half sheet, no ✕): Look around first and the dim page close it, and the phone's Back closes it without leaving the page ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    const open = () => p.evaluate(() => { localStorage.setItem('aa_fresh_signin', '1'); localStorage.removeItem(ATHLETE_ID + '_welcomed'); maybeWelcome(); return !!document.querySelector('.wel'); });
    t.check('Welcome opens', await open());
    t.check('Welcome has Look around first and no ✕', await p.evaluate(() => !!document.querySelector('.wel .wel-skip') && !document.querySelector('.wel .wel-x')));
    await p.click('.wel .wel-skip'); await p.waitForTimeout(300);
    t.check('Look around first closes the Welcome', await p.evaluate(() => !document.querySelector('.wel')));
    await open();
    await p.goBack().catch(() => {}); await p.waitForTimeout(500);
    const after = await p.evaluate(() => ({ wel: !!document.querySelector('.wel'), path: location.pathname }));
    t.check('Back closes the Welcome and stays on the app', !after.wel && /program\.html$/.test(after.path), JSON.stringify(after));
    t.check('no page errors (welcome)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 9. Progress: tapping the current cycle's row folds and unfolds it, and stays on Progress ──
  // (Until 2026-10-13 the Active card's text stayed and its photo banner went Home. There is no banner now: nothing on Progress jumps Home.)
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    await p.evaluate(() => goTo('plan')); await p.waitForTimeout(300);
    const on = () => p.evaluate(() => document.querySelector('.screen.active').id);
    const row = () => p.evaluate(() => { const r = document.querySelector('#road-wrap .rd-card.is-now'); const b = r.querySelector('.rd-more'); return { open: !r.querySelector('.rd-open').hidden, exp: b.getAttribute('aria-expanded') }; });
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now .rd-more').click()); await p.waitForTimeout(300);
    t.check('Open on the current stop unfolds it, and stays on Progress', (await on()) === 'screen-plan' && (await row()).open && (await row()).exp === 'true', JSON.stringify(await row()));
    await p.evaluate(() => { for (const sel of ['.rd-note', '.rd-chips li']) { const b = document.querySelector('#road-wrap .rd-card.is-now ' + sel); if (b) b.click(); } });   // his note opens a sheet, the aims do nothing: neither leaves Progress
    t.check('tapping the stop\'s note or aims stays on Progress, still open', (await on()) === 'screen-plan' && (await row()).open, await on());
    await p.evaluate(() => { const h = document.getElementById('hist-overlay'); if (h && h.classList.contains('visible') && window.closeHistorySheet) closeHistorySheet(); }); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now .rd-more').click()); await p.waitForTimeout(300);
    t.check('Close folds it, and stays on Progress', (await on()) === 'screen-plan' && !(await row()).open && (await row()).exp === 'false', JSON.stringify(await row()));
    await p.evaluate(() => document.querySelector('#road-wrap .rd-card.is-now .rd-more').click()); await p.waitForTimeout(300);
    t.check('Open again unfolds it, and stays on Progress', (await on()) === 'screen-plan' && (await row()).open && (await row()).exp === 'true', JSON.stringify(await row()));
    await ctx.close();
  }

  // ── 10. No rest pill: ticking a set brings up nothing at the bottom (Amir removed it, 2026-10-11); the card's own Rest button stays ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog });
    await p.evaluate(() => { openDayView('1'); startTimerNow('1'); }); await p.waitForTimeout(300);
    await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelector('.ex-set-check').click(); })()`);
    await p.waitForTimeout(300);
    t.check('no rest pill exists after a tick', await p.evaluate(() => !document.getElementById('restOffer') && !document.querySelector('.rest-offer')));
    t.check('the card keeps its own Rest button', await p.evaluate(`(() => !!${H.card('Barbell Back Squat')}.querySelector('.rest-btn'))()`));
    await ctx.close();
  }

  // ── 11. first-timer vs returning: the closed circle, the empty-weight nudge, the clock offer ──
  {
    const firstTimer = H.fixture(); firstTimer.currentCycleIndex = 0;
    const toast = p => p.evaluate(() => { const e = document.getElementById('aaToast'); return { shown: !e.hidden, txt: e.textContent.replace(/\s+/g, ' ').trim(), go: !!e.querySelector('.aa-toast-go') }; });
    // a first-timer: no history, cycle 1
    {
      const { ctx, p } = await H.openProgram(browser, { prog: firstTimer, hist: [], spine: H.SPINE });
      await p.evaluate(() => openDayView('1')); await p.waitForTimeout(300);
      const veteran = await p.evaluate(() => onbVeteran());
      t.check('the first-timer fixture is not a veteran', veteran === false, veteran);
      // closed circle opens the card, ticks nothing
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelector('.check-box').click(); })()`); await p.waitForTimeout(250);
      let s = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; return { open: !c.classList.contains('collapsed'), checked: c.classList.contains('checked'), done: c.querySelectorAll('.ex-set-row.done').length }; })()`);
      t.check('first-timer: the closed circle opens the card and ticks nothing', s.open && !s.checked && s.done === 0, JSON.stringify(s));
      let tt = await toast(p);
      t.check('first-timer: a note says how to log', tt.shown && /Log each set in the open card/.test(tt.txt), JSON.stringify(tt));
      const box = await p.evaluate(() => { const r = document.getElementById('aaToast').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), w: innerWidth, h: innerHeight, inside: r.left >= 0 && r.right <= innerWidth }; });
      t.check('the note is a box in the middle of the screen', Math.abs(box.cx - box.w / 2) <= 2 && Math.abs(box.cy - box.h / 2) <= 6 && box.inside, JSON.stringify(box));
      t.check('the note has a Got it button', await p.evaluate(() => /Got it/.test(document.querySelector('#aaToast .aa-toast-x').textContent)));
      // an empty weight box, ticked: a nudge, every time
      await p.evaluate(() => hideAaToast());
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelectorAll('.ex-set-check')[0].click(); })()`); await p.waitForTimeout(250);
      tt = await toast(p);
      t.check('first-timer: ticking a set with no weight nudges', tt.shown && /No weight saved/.test(tt.txt), JSON.stringify(tt));
      t.check('first-timer: the kg box pulses', await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; return c.querySelectorAll('.ex-set-wbox')[0].classList.contains('kg-nudge'); })()`));
      await p.evaluate(() => hideAaToast());
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelectorAll('.ex-set-check')[1].click(); })()`); await p.waitForTimeout(250);
      tt = await toast(p);
      t.check('first-timer: and again on the next set', tt.shown && /No weight saved/.test(tt.txt), JSON.stringify(tt));
      // the clock offer waits for a tick that has no nudge: weight typed, clock not started
      await p.evaluate(() => hideAaToast());
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; const w = c.querySelectorAll('.ex-set-weight')[2]; w.value = '60'; w.dispatchEvent(new Event('input', { bubbles: true })); c.querySelectorAll('.ex-set-check')[2].click(); })()`); await p.waitForTimeout(250);
      tt = await toast(p);
      t.check('clock not running: one offer to start it (a Start button)', tt.shown && /clock isn't running/.test(tt.txt) && tt.go, JSON.stringify(tt));
      if (tt.go) { await p.click('#aaToast .aa-toast-go'); await p.waitForTimeout(300); }
      t.check('Start on the offer starts the clock (no readiness modal any more)', await p.evaluate(() => { const t = loadTimer('1'); return !!(t && (t.sessionStart || t.running)) && !document.getElementById('readiness-overlay'); }));
      t.check('no page errors (first-timer)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
    // a returning athlete: the closed circle still ticks everything, the nudge speaks once a session
    {
      const { ctx, p } = await H.openProgram(browser, { prog });
      await p.evaluate(() => { openDayView('1'); startTimerNow('1'); }); await p.waitForTimeout(300);
      const veteran = await p.evaluate(() => onbVeteran());
      t.check('the returning fixture is a veteran', veteran === true, veteran);
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelector('.check-box').click(); })()`); await p.waitForTimeout(250);
      const s = await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; return { checked: c.classList.contains('checked'), done: c.querySelectorAll('.ex-set-row.done').length, want: parseInt(c.dataset.sets, 10) }; })()`);
      t.check('returning: the closed circle still ticks every set as written', s.checked && s.done === s.want, JSON.stringify(s));
      // untick, then tick two sets with no weight: one nudge only
      await p.evaluate(`(() => { const c = ${H.card('Barbell Back Squat')}; c.querySelector('.check-box').click(); })()`); await p.waitForTimeout(200);
      await p.evaluate(() => hideAaToast());
      await p.evaluate(`(() => { const c = ${H.card('Dumbbell Bulgarian Split Squat')}; if (c.classList.contains('collapsed')) toggleExpand(c); c.querySelectorAll('.ex-set-check')[0].click(); })()`); await p.waitForTimeout(250);
      let tt = await toast(p);
      t.check('returning: the first empty-weight tick nudges', tt.shown && /No weight saved/.test(tt.txt), JSON.stringify(tt));
      await p.evaluate(() => hideAaToast());
      await p.evaluate(`(() => { const c = ${H.card('Dumbbell Bulgarian Split Squat')}; c.querySelectorAll('.ex-set-check')[1].click(); })()`); await p.waitForTimeout(250);
      tt = await toast(p);
      t.check('returning: not again in the same session', !tt.shown, JSON.stringify(tt));
      t.check('no page errors (returning)', p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); t.report(); process.exit(2); });
