// A finished session is never lost on the way to the server (2026-10-12): node scripts/headless/session-queue.js
//
// Until then a session went into the phone's retry queue (<id>_csq) only when save_session came back with an
// error. A call that never came back (no signal in the gym, a hanging connection, the app put away or closed
// mid-save) lost it without a trace: 10 sessions of 4 athletes reached Amir by email and never reached the
// dashboard. Now every save goes into the queue FIRST and leaves it when the server has it; a day left
// unfinished is filed by itself at the next open (fileUnfinished()); the queue never syncs; and the phone keeps
// a synced list of what it finished (<id>_finished) for coach.html's syncGapsOf().
//
// Serve the repo first (python -m http.server <port>, see lib.js; BASE=http://127.0.0.1:<port>), then run this.
'use strict';
const H = require('./lib');

const DAY = 86400000;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ID = H.ID;
const SQUAT_DONE = [{ w: '70', n: '', r: '7', d: true }, { w: '70', n: '', r: '7', d: true }, { w: '', n: '', r: '', d: false }, { w: '', n: '', r: '', d: false }];

const queue = p => p.evaluate(id => JSON.parse(localStorage.getItem(id + '_csq') || '[]'), ID);
const saves = p => p.evaluate(() => (window.__STUB.params || []).filter(x => x[0] === 'save_session').map(x => x[1]));
const pushes = p => p.evaluate(() => (window.__STUB.params || []).filter(x => x[0] === 'save_progress').map(x => x[1]));
async function waitLoaded(p) {
  await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
}
// How many times an RPC was called so far, and a wait until it is called again (never by the clock).
const nCalls = (p, rpc) => p.evaluate(n => (window.__STUB.calls || []).filter(c => c === 'rpc:' + n).length, rpc);
const calledAgain = (p, rpc, n0) => H.until(p, ([n, k]) => (window.__STUB.calls || []).filter(c => c === 'rpc:' + n).length > k, 5000, [rpc, n0]);
// The stub's config lives in localStorage; change it and open the app again.
async function reopen(p, change) {
  await p.evaluate(ch => { const c = JSON.parse(localStorage.getItem('__stubcfg') || '{}'); Object.assign(c, ch); localStorage.setItem('__stubcfg', JSON.stringify(c)); }, change || {});
  await p.reload({ waitUntil: 'domcontentloaded' });
  await waitLoaded(p);
}
// Tick two squat sets on Day 1, rate it and tap Done, the way the athlete does.
async function finishDay1(p, rpe) {
  const n0 = await nCalls(p, 'save_session');
  await p.evaluate(([id, sets, rpe]) => {
    localStorage.setItem(id + '_setlog_Barbell_Back_Squat', JSON.stringify(sets));
    localStorage.setItem(id + '_srpe_1', String(rpe));
    finishDay('1');
  }, [ID, SQUAT_DONE, rpe]);
  await calledAgain(p, 'save_session', n0);   // the queue is written before the call is made
}

(async () => {
  const t = H.checker();
  const browser = await H.launch();
  const today = ymd(new Date());

  // 1. The server never answers (a hanging connection): the session is on the phone the moment Done is tapped.
  {
    const { ctx, p } = await H.openProgram(browser, { stub: { stall: { save_session: true } } });
    await finishDay1(p, 7);
    let q = await queue(p);
    t.check('Done with a server that never answers: the session waits in the queue', q.length === 1 && q[0].p_day === 1 && q[0].p_completed_on === today && q[0].p_session.session_rpe === '7', JSON.stringify(q.map(e => [e.p_day, e.p_completed_on, e.p_session.session_rpe])));
    t.check('…and the call was made (it hangs, it is not skipped)', (await saves(p)).length >= 1);
    // A rating changed after Done is a newer version of the SAME session: it replaces the waiting one.
    const s0 = await nCalls(p, 'save_session');
    await p.evaluate(id => { localStorage.setItem(id + '_srpe_1', '8'); recordSessionToCloud('1'); }, ID);
    await calledAgain(p, 'save_session', s0);
    q = await queue(p);
    t.check('a changed rating replaces the waiting version, still one entry', q.length === 1 && q[0].p_session.session_rpe === '8', JSON.stringify(q.map(e => e.p_session.session_rpe)));
    t.check('the finished list names the session', (await p.evaluate(id => JSON.parse(localStorage.getItem(id + '_finished') || '[]'), ID)).includes('1|' + today));
    // The queue is this phone's: never in a progress push.
    const pp0 = await nCalls(p, 'save_progress');
    await p.evaluate(() => _pushSnapshot(true));
    await calledAgain(p, 'save_progress', pp0);
    const pp = await pushes(p);
    const last = pp[pp.length - 1] || {};
    t.check('the queue never goes up with the progress, the finished list does', pp.length > 0 && !((ID + '_csq') in (last.p_data || {})) && ((ID + '_finished') in (last.p_data || {})), Object.keys(last.p_data || {}).filter(k => /csq|finished/.test(k)).join(','));

    // 2. The next open with a server that answers: the queue drains, the right version arrives, nothing is left.
    await reopen(p, { stall: {} });
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').length === 0, 5000, ID);
    q = await queue(p);
    const s = await saves(p);
    const got = s.find(x => x.p_day === 1 && x.p_completed_on === today);
    t.check('the next open sends it and empties the queue', q.length === 0 && !!got, JSON.stringify({ q: q.length, s: s.map(x => [x.p_day, x.p_completed_on]) }));
    t.check('…the newest version, and no stray field reaches save_session', got && got.p_session.session_rpe === '8' && !('_q' in got), got && JSON.stringify(Object.keys(got)));
    await ctx.close();
  }

  // 3. Two Day 1s from different weeks both wait: last week's is not replaced by this week's.
  {
    const old = { p_athlete_id: ID, p_athlete_name: 'Alex Rivera', p_day: 1, p_completed_on: ymd(new Date(Date.now() - 7 * DAY)), p_session: { status: 'Complete', session_rpe: '7', duration_min: '60', readiness: null, day_note: '', focus: 'Old', summary: 'Day 1', log: [] } };
    const { ctx, p } = await H.openProgram(browser, { stub: { stall: { save_session: true } }, seed: { _csq: [old] } });
    await finishDay1(p, 6);
    const q = await queue(p);
    t.check('last week\'s Day 1 still waiting is kept beside this week\'s', q.length === 2 && q.some(e => e.p_completed_on === old.p_completed_on) && q.some(e => e.p_completed_on === today), JSON.stringify(q.map(e => e.p_completed_on)));
    await ctx.close();
  }

  // 4. A newer cloud copy holding an empty queue (every progress row has one from before) never wipes the phone's.
  {
    const waiting = { p_athlete_id: ID, p_athlete_name: 'Alex Rivera', p_day: 2, p_completed_on: ymd(new Date(Date.now() - 2 * DAY)), p_session: { status: 'Complete', session_rpe: '7', duration_min: '', readiness: null, day_note: '', focus: '', summary: 'Day 2', log: [] } };
    const cloud = { [ID + '_csq']: '[]', [ID + '_snapAt']: new Date(Date.now() + 3600000).toISOString() };
    const { ctx, p } = await H.openProgram(browser, { stub: { stall: { save_session: true }, progress: cloud }, seed: { _csq: [waiting] } });
    await H.until(p, () => (window.__STUB.calls || []).includes('rpc:get_progress'), 5000);   // the pull was made
    await H.settle(p);
    const q = await queue(p);
    t.check('the pull leaves the waiting session alone', q.length === 1 && q[0].p_day === 2, JSON.stringify(q));
    await ctx.close();
  }

  // 5. A day trained two days ago and never finished is filed by itself at the next open, under the day it was
  //    trained, with that day's check-in, and Home says so. Nothing to tap, nothing to clear.
  {
    const trained = new Date(Date.now() - 2 * DAY); trained.setHours(18, 0, 0, 0);
    const readiness = { timestamp: trained.toISOString(), sleep: 4, energy: 4, soreness: 4, stress: 4, overall: 4, composite: 4, skipped: false };
    // The server holds every save for now, so the record can be read in the queue (the page opens again after filing).
    const { ctx, p } = await H.openProgram(browser, { stub: { stall: { save_session: true } }, seed: {
      _setlog_Barbell_Back_Squat: SQUAT_DONE,
      _touched_d1: trained.toDateString(),
      _readiness_1: readiness,
    } });
    // fileUnfinished() files it and opens the page again before the loading screen goes, so openProgram() is on the new page.
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').some(x => x.p_day === 1), 5000, ID);
    const got = (await queue(p)).find(x => x.p_day === 1);
    t.check('the unfinished day is filed into the queue at the next open', !!got, JSON.stringify((await queue(p)).map(x => [x.p_day, x.p_completed_on])));
    t.check('…under the day it was trained', got && got.p_completed_on === ymd(trained), got && got.p_completed_on);
    t.check('…as a partial session with its sets', got && /^Partial \(2 of/.test(got.p_session.status) && /70 ×6 @7 ✓/.test(got.p_session.summary), got && got.p_session.status);
    t.check('…with that day\'s check-in', got && got.p_session.readiness && got.p_session.readiness.composite === 4, got && JSON.stringify(got.p_session.readiness));
    // The session habit: only Done ticked it, so a day the app filed itself stayed empty on the athlete's habits (Ghazal, 2026-12-14).
    await H.until(p, ([id, on]) => { try { return (JSON.parse(localStorage.getItem(id + '_hab_log') || '{}')[on] || {}).strength === 1; } catch (e) { return false; } }, 5000, [ID, ymd(trained)]);
    const hab = await p.evaluate(id => ({ log: JSON.parse(localStorage.getItem(id + '_hab_log') || '{}'), notes: JSON.parse(localStorage.getItem(id + '_autofiled') || '[]') }), ID);
    t.check('…and it ticks the session habit on the day it was trained, not on today', (hab.log[ymd(trained)] || {}).strength === 1 && !(hab.log[today] || {}).strength, JSON.stringify(hab.log));
    t.check('…once: the note says it has ticked', hab.notes.length === 1 && hab.notes[0].hab === 1, JSON.stringify(hab.notes));
    await reopen(p, { stall: {} });
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').length === 0, 5000, ID);
    t.check('the server answers: it arrives under that day', (await saves(p)).some(x => x.p_day === 1 && x.p_completed_on === ymd(trained)) && (await queue(p)).length === 0);
    const home = await p.evaluate(id => ({
      card: (document.getElementById('home-unfinished-wrap') || {}).innerText || '',
      clear: !!document.querySelector('#home-unfinished-wrap .uf-clear'),
      touched: localStorage.getItem(id + '_touched_d1'),
      queue: JSON.parse(localStorage.getItem(id + '_csq') || '[]').length,
      ticks: JSON.parse(localStorage.getItem(id + '_setlog_Barbell_Back_Squat') || '[]').filter(x => x.d).length,
    }), ID);
    t.check('Home says it was saved, with no Clear button', /wasn't finished/.test(home.card) && /I still got it/.test(home.card) && !home.clear, home.card);
    t.check('the day starts clean: no ticks, no touched date, nothing waiting', !home.touched && home.ticks === 0 && home.queue === 0, JSON.stringify(home));
    await p.evaluate(() => document.querySelector('#home-unfinished-wrap .uf-send').click());
    t.check('OK puts the card away', !(await p.evaluate(() => document.getElementById('home-unfinished-wrap').innerText.trim())));
    await reopen(p);
    await H.settle(p);   // filing runs before the loading screen goes; this only lets a stray replay show
    const again = (await saves(p)).filter(x => x.p_day === 1);
    t.check('the next open files nothing again', again.length === 0 && !(await p.evaluate(() => document.getElementById('home-unfinished-wrap').innerText.trim())), JSON.stringify(again));
    t.check('no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // 5b. OK / Skip on the "Saved for you" card puts the card away, never the session habit's tick (Codex, 2026-12-17). The day is filed and
  //     waiting for its tick; OK is pressed while the habit engine is not there; the tick is kept and lands on its own day when it is.
  {
    const trained = new Date(Date.now() - 1 * DAY); trained.setHours(18, 0, 0, 0);
    const note = { day: '1', on: ymd(trained), done: 2, total: 19, at: Date.now(), from: 0, to: 0, min: 0, rated: true, p: null };
    const { ctx, p } = await H.openProgram(browser, { seed: { _autofiled: [note], _hab_log: { [ymd(new Date(Date.now() - 6 * DAY))]: { sleep: 7.5 } } } });
    const at0 = await H.until(p, ([id, on]) => { try { return (JSON.parse(localStorage.getItem(id + '_hab_log') || '{}')[on] || {}).strength === 1; } catch (e) { return false; } }, 5000, [ID, note.on]);
    t.check('5b. the filed day ticks the session habit at the open, before anything is tapped', !!at0);
    // Back to the moment before the tick: no tick, the note still waiting, the card showing, and the engine absent when OK is pressed.
    const r = await p.evaluate(([id, note]) => {
      const raw = (k, v) => Storage.prototype.setItem.call(localStorage, id + k, v);
      raw('_hab_log', JSON.stringify({})); raw('_autofiled', JSON.stringify([note]));
      paintUnfinished();
      const shown = !!document.querySelector('#home-unfinished-wrap .uf-card');
      const H = window.AAHabits; window.AAHabits = undefined;
      dismissFiled();
      window.AAHabits = H;
      return { shown, gone: !document.querySelector('#home-unfinished-wrap .uf-card'), kept: JSON.parse(localStorage.getItem(id + '_autofiled') || '[]') };
    }, [ID, note]);
    t.check('5b. OK puts the card away', r.shown && r.gone, JSON.stringify(r));
    t.check('5b. …and keeps the day waiting for its tick, marked as put away', r.kept.length === 1 && r.kept[0].dismissed === 1 && !r.kept[0].hab, JSON.stringify(r.kept));
    await p.evaluate(() => habLoad());
    const after = await p.evaluate(id => ({ log: JSON.parse(localStorage.getItem(id + '_hab_log') || '{}'), kept: localStorage.getItem(id + '_autofiled') }), ID);
    t.check('5b. the habit engine is back: the tick lands on the day it was trained, and the waiting note is gone', (after.log[note.on] || {}).strength === 1 && after.kept === null, JSON.stringify(after));
    // And OK with the engine there: ticked at once, nothing kept.
    await p.evaluate(([id, note]) => { Storage.prototype.setItem.call(localStorage, id + '_hab_log', '{}'); Storage.prototype.setItem.call(localStorage, id + '_autofiled', JSON.stringify([note])); habLoad(); }, [ID, Object.assign({}, note, { hab: undefined })]);
    const ok2 = await p.evaluate(id => { dismissFiled(); return { log: JSON.parse(localStorage.getItem(id + '_hab_log') || '{}'), kept: localStorage.getItem(id + '_autofiled') }; }, ID);
    t.check('5b. OK with the engine there: ticked on its day, nothing left behind', (ok2.log[note.on] || {}).strength === 1 && ok2.kept === null, JSON.stringify(ok2));
    t.check('no page errors (5b)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // 6. Offline at the next open (the app opens from the plan saved on the phone): the unfinished day is still
  //    filed into the queue, and goes once there is signal.
  {
    const trained = new Date(Date.now() - 3 * DAY); trained.setHours(19, 0, 0, 0);
    const { ctx, p } = await H.openProgram(browser);   // online once, so the phone has its saved plan
    await p.evaluate(([id, sets, on]) => {
      localStorage.setItem(id + '_setlog_Barbell_Back_Squat', JSON.stringify(sets));
      localStorage.setItem(id + '_touched_d1', on);
    }, [ID, SQUAT_DONE, trained.toDateString()]);
    await reopen(p, { mode: 'offline' });
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').length > 0, 3000, ID);
    let q = await queue(p);
    t.check('offline: the unfinished day waits in the queue', q.length === 1 && q[0].p_completed_on === ymd(trained), JSON.stringify(q.map(e => e.p_completed_on)));
    await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('__stubcfg')); c.mode = 'online'; localStorage.setItem('__stubcfg', JSON.stringify(c)); window.__STUB.mode = 'online'; window.dispatchEvent(new Event('online')); });
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').length === 0, 5000, ID);
    q = await queue(p);
    t.check('the connection comes back: it goes, the queue is empty', q.length === 0 && (await saves(p)).some(x => x.p_completed_on === ymd(trained)), JSON.stringify(q));
    await ctx.close();
  }

  // 7. Records Phase 1A (2026-12-13): a NEWLY written log carries `exId` beside `ex`, for each card, each circuit item and a test card. The card's
  //    own id wins; without one a name that is exactly ONE approved entry's (tier 0, or db/bb/kb spelled out) gets it; a name two entries
  //    share, or one only the looser tiers match, gets none. An alt-picked main lift logs the lift done. It survives the queue, a resend and a second save.
  {
    const P = H.fixture();
    const d0 = P.workouts.days[0];
    d0.blocks = [
      { title: 'Strength', exercises: [
        { type: 'standard', name: 'Barbell Back Squat', exId: 'barbell-back-squat', rx: { sets: 4, reps: 6, rpe: 7, rest: 120 } },
        { type: 'standard', name: 'Goblet Squat', exId: 'goblet-squat', alt: { name: 'Dumbbell Bulgarian Split Squat', exId: 'dumbbell-bulgarian-split-squat' }, rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'Custom Lift', exId: 'custom-lift-x', rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'Side Plank', rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'DB Bulgarian Split Squat', rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'Jump Box', rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'Plank Hold', rx: { sets: 2, reps: 8 } },
        { type: 'standard', name: 'Mystery Carry', rx: { sets: 2, reps: 8 } } ] },
      { title: 'Tests', exercises: [{ type: 'standard', name: 'Vertical Jump', exId: 'vertical-jump', testId: 'vj', rx: { sets: 1, reps: 5 } }] },
      { title: 'Core', exercises: [{ type: 'circuit', name: 'Core Circuit', rx: { rounds: 2, rest: 30 }, items: [
        { name: 'Side Plank', exId: 'side-plank', rx: { reps: 8 } }, { name: 'Box Jump', rx: { reps: 5 } }, { name: 'Mystery Move', rx: { reps: 5 } } ] },
        { type: 'circuit', name: 'Finisher', exId: 'finisher-given', rx: { rounds: 2, rest: 30 }, items: [{ name: 'Side Plank', exId: 'side-plank', rx: { reps: 8 } }] }] } ];
    P.tests = { list: [{ id: 'vj', name: 'Vertical Jump', unit: 'cm', rule: 'best', better: 'up', tries: 1 }] };
    const spine = H.SPINE.concat([
      { id: 'front-plank', name: 'Front Plank', aliases: ['Plank Hold'], equipment: [], cues: { good: [], bad: [] }, purpose: 'Core.' },
      { id: 'forearm-plank', name: 'Forearm Plank', aliases: ['Plank Hold'], equipment: [], cues: { good: [], bad: [] }, purpose: 'Core.' },
      { id: 'core-circuit-spine', name: 'Core Circuit', aliases: [], equipment: [], cues: { good: [], bad: [] }, purpose: 'A circuit title that happens to match.' }]);
    const ids = log => Object.fromEntries(log.map(e => [e.ex, e.exId === undefined ? null : e.exId]));
    const want = { 'Barbell Back Squat': 'barbell-back-squat', 'Dumbbell Bulgarian Split Squat': 'dumbbell-bulgarian-split-squat', 'Custom Lift': 'custom-lift-x',
      'Side Plank': 'side-plank', 'DB Bulgarian Split Squat': 'dumbbell-bulgarian-split-squat', 'Jump Box': null, 'Plank Hold': null, 'Mystery Carry': null,
      'Vertical Jump': 'vertical-jump', 'Core Circuit': null, 'Finisher': 'finisher-given' };   // a circuit title never takes an inferred id (a Spine entry named "Core Circuit" exists); a given one is kept
    const { ctx, p } = await H.openProgram(browser, { prog: P, spine, stub: { stall: { save_session: true } }, seed: { _altpick: { '1|Goblet Squat': 'alt' } } });
    await finishDay1(p, 7);
    let q = await queue(p);
    const log = (q[0] && q[0].p_session.log) || [];
    t.check('the queued log gives each card its id: own, an exact name, none for a loose or shared name', JSON.stringify(ids(log)) === JSON.stringify(want), JSON.stringify(ids(log)));
    t.check('an alt-picked main lift logs the lift done, the written one is not logged', !log.some(e => e.ex === 'Goblet Squat') && ids(log)['Dumbbell Bulgarian Split Squat'] === 'dumbbell-bulgarian-split-squat');
    const circ = log.find(e => e.circuit);
    t.check('a circuit\'s items carry theirs (own, exact name, none), `name` and `w` kept', !!circ && JSON.stringify(circ.items) === JSON.stringify([{ name: 'Side Plank', w: '', exId: 'side-plank' }, { name: 'Box Jump', w: '', exId: 'box-jump' }, { name: 'Mystery Move', w: '' }]), JSON.stringify(circ && circ.items));
    const vj = log.find(e => e.ex === 'Vertical Jump');
    t.check('a test card keeps test: true and carries its id', !!vj && vj.test === true && vj.exId === 'vertical-jump' && vj.reps === null);
    t.check('an entry with no id has no exId key at all (never null or empty)', log.filter(e => !e.exId).every(e => !('exId' in e)) && !JSON.stringify(log).includes('"exId":null') && !JSON.stringify(log).includes('"exId":""'));
    const firstIds = JSON.stringify(ids(log));
    // The same session saved again carries the same ids.
    const s0 = await nCalls(p, 'save_session');
    await p.evaluate(() => recordSessionToCloud('1'));
    await calledAgain(p, 'save_session', s0);
    q = await queue(p);
    t.check('the same session saved twice carries the same ids', q.length === 1 && JSON.stringify(ids(q[0].p_session.log)) === firstIds);
    // Offline resend: the server answers at the next open and receives the queued log with its ids.
    await reopen(p, { stall: {} });
    await H.until(p, id => JSON.parse(localStorage.getItem(id + '_csq') || '[]').length === 0, 5000, ID);
    const sent = (await saves(p)).filter(x => x.p_day === 1).pop();
    t.check('the resend after the queue carries the same ids', !!sent && JSON.stringify(ids(sent.p_session.log)) === firstIds, sent && JSON.stringify(ids(sent.p_session.log)));
    t.check('no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
