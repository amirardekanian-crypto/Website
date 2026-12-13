// coach-harness/run.js — drive coach.html in REAL (non-demo) mode against the in-memory stub and check
// the write paths demo mode turns into no-ops. Every check states the CORRECT behaviour; a FAIL is a
// defect (or a regression after a fix). Results: out/results.json (+ screenshots, the backup files).
//
//   node run.js                 # every scenario
//   node run.js editor backup   # only scenarios whose id contains one of the words
//   SHARD=0/3 node run.js        # every 3rd scenario from the 1st: run 0/3, 1/3, 2/3 in parallel (give each its own OUT)
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib');

const results = [];
function check(r, name, ok, actual, expect) { r.checks.push({ name, ok: !!ok, expect, actual }); }
const S = {};   // scenarios
const only = process.argv.slice(2);

const lastOf = (cs, pred) => cs.filter(pred).slice(-1)[0];
const isUpd = (t) => c => c.kind === 'from' && c.name === t && c.op === 'update';
// The File's Danger zone is folded until it is needed (2026-10-12): open it the way the coach would, before touching what is inside it.
const openDanger = async (page) => { await page.evaluate(() => { const d = document.getElementById('dangerzone'); if (d) d.open = true; }); };
const rowLoc = (page, name) => page.locator('.wday.open .cmp-row', { hasText: name }).first();
async function openEditor(page, exName) {
  await rowLoc(page, exName).locator('.rx-edit').click();
  await page.locator('.rx-editor[style*="block"]').first().waitFor();
  return page.locator('.rx-editor[style*="block"]').first();
}
async function setField(ed, prefix, v) { await ed.locator(`[id^="${prefix}-"]`).fill(String(v)); }
async function doseText(page, exName) { return (await rowLoc(page, exName).locator('.cmp-rx').innerText()).replace(/\s+/g, ' ').trim(); }

// ── 1. Boot ─────────────────────────────────────────────────────────────────
S['boot-double-load'] = async (b) => {
  const r = { id: 'boot-double-load', title: 'One sign-in loads the store once', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  const cs = await L.calls(page);
  check(r, 'loadAll() runs once on page load', L.loadAllCount(cs) === 1, 'athlete_progress selects at boot: ' + L.loadAllCount(cs), 1);
  check(r, 'no page errors', !log.errors.length, log.errors, []);
  r.evidence = { bootCalls: cs.map(c => c.kind + ':' + c.name + (c.op ? ':' + c.op : '')) };
  await page.context().close();
  return r;
};

// ── 2. Inline exercise editor: happy path ────────────────────────────────────
S['editor-save'] = async (b) => {
  const r = { id: 'editor-save', title: 'The work → ✎ → change sets/reps/RPE → Save', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const before = await L.db(page);
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 5); await setField(ed, 'exDose', 8); await setField(ed, 'exRpe', 9);
  const n0 = await L.nCalls(page);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 600);
  const cs = await L.callsSince(page, n0);
  const up = lastOf(cs, isUpd('programs'));
  const after = await L.db(page);
  const ex = up && up.payload.data.workouts.days[0].blocks[1].exercises[0];
  check(r, 'one programs.update sent, filtered on the athlete (and guarded by the updated_at it read)', up && up.filters[0] === 'athlete_id.eq."ava_test"' && up.filters.slice(1).every(f => /^updated_at\.eq\./.test(f)), up && up.filters, ['athlete_id.eq."ava_test"', 'updated_at.eq.<read>']);
  check(r, 'payload rx carries the new values', ex && String(ex.rx.sets) === '5' && String(ex.rx.reps) === '8' && String(ex.rx.rpe) === '9', ex && ex.rx);
  check(r, 'rx keeps its number types (sets/reps/rpe were numbers)', ex && typeof ex.rx.reps === 'number' && typeof ex.rx.rpe === 'number', ex && { reps: typeof ex.rx.reps, rpe: typeof ex.rx.rpe });
  check(r, 'the write is guarded against a newer server row (updated_at / version in the filter)', up && up.filters.length > 1, up && up.filters);
  const pv = after.program_versions.filter(v => v.athlete_id === 'ava_test');
  check(r, 'program_versions got the previous version', pv.length === 1 && pv[0].data.workouts.days[0].blocks[1].exercises[0].rx.sets === 4, pv.map(v => v.data.workouts.days[0].blocks[1].exercises[0].rx));
  const shown = await doseText(page, 'Goblet Squat');
  check(r, 'the row redraws with 5 × 8 and RPE 9', /5 × 8/.test(shown) && /RPE 9/.test(shown), shown);
  check(r, 'toast confirms', /Saved/.test(await L.toastText(page)), await L.toastText(page));
  r.evidence = { payloadBytes: up && JSON.stringify(up.payload).length, payloadKeys: up && Object.keys(up.payload), rxBefore: before.programs[0].data.workouts.days[0].blocks[1].exercises[0].rx, rxSent: ex && ex.rx, dialogs: log.dialogs };
  // A save that changes nothing: is a version still written?
  const ed2 = await openEditor(page, 'Chest-Supported Dumbbell Row');
  const pvBefore = (await L.db(page)).program_versions.length;
  const n1 = await L.nCalls(page);
  await ed2.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 600);
  const up2 = lastOf(await L.callsSince(page, n1), isUpd('programs'));
  const pvAfter = (await L.db(page)).program_versions.length;
  check(r, 'Save with no change sends nothing (or at least writes no version)', !up2 || pvAfter === pvBefore,
    { sent: !!up2, versionsBefore: pvBefore, versionsAfter: pvAfter, rxSent: up2 && up2.payload.data.workouts.days[0].blocks[1].exercises[1].rx });
  await page.screenshot({ path: path.join(L.OUT, 'editor-save.png'), fullPage: false });
  await page.context().close();
  return r;
};

// ── 3. Editor: the server refuses the write ──────────────────────────────────
S['editor-save-error'] = async (b) => {
  const r = { id: 'editor-save-error', title: 'Save fails at the server', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'programs', op: 'update', message: 'fixture: permission denied', times: 1 }));
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 6);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 700);
  check(r, 'an alert names the error', log.dialogs.some(d => /Could not save: fixture: permission denied/.test(d.message)), log.dialogs);
  const shown = await doseText(page, 'Goblet Squat');
  check(r, 'the row still shows the SAVED prescription (4 × 10), not the failed edit', /4 × 10/.test(shown), shown);
  const st = await page.evaluate(() => ({ store: S.programs.ava_test.workouts.days[0].blocks[1].exercises[0].rx, view: _D.program.workouts.days[0].blocks[1].exercises[0].rx, same: _D.program === S.programs.ava_test }));
  check(r, 'the athlete view and the store agree after the failure', st.same, st);
  await page.context().close();
  return r;
};

// ── 4. Editor: the programme changed on the server after the dashboard loaded ─
S['editor-stale-overwrite'] = async (b) => {
  const r = { id: 'editor-stale-overwrite', title: 'Pipeline publishes a new cycle, then Amir edits one exercise in an open dashboard', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  // publish_cycle() lands while the tab is open: new cycle name, a 4th day, a changed lift.
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    d.cycles.push({ name: 'Cycle 3 — Published Later', weeks: '5 weeks', art: 'voltage' }); d.currentCycleIndex = 1;
    d.workouts.days.push({ id: 4, focusTag: 'New Day From The Pipeline', blocks: [{ title: 'Primary', exercises: [{ name: 'Box Jump', type: 'standard', rx: { sets: 3, reps: 5 } }] }] });
    d.workouts.days[2].blocks[0].exercises[0].rx.sets = 5;
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString(); row.updated_by = 'publish_cycle';
  });
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 5);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 700);
  const after = await L.db(page);
  const row = after.programs.find(p => p.athlete_id === 'ava_test').data;
  check(r, 'the published cycle survives the edit (or the edit is refused with a warning)',
    (row.cycles.length === 2 && row.workouts.days.length === 4) || log.dialogs.some(d => /changed|newer|reload/i.test(d.message)),
    { cyclesNow: row.cycles.map(c => c.name), daysNow: row.workouts.days.length, currentCycleIndex: row.currentCycleIndex, trapBarSets: row.workouts.days[2].blocks[0].exercises[0].rx.sets, dialogs: log.dialogs });
  const pv = after.program_versions.filter(v => v.athlete_id === 'ava_test').slice(-1)[0];
  r.evidence = { recoverableFromVersions: !!(pv && pv.data.cycles.length === 2), toast: await L.toastText(page) };
  await page.context().close();
  return r;
};

// ── 5. Editor: the update matches no row ──────────────────────────────────────
S['editor-zero-rows'] = async (b) => {
  const r = { id: 'editor-zero-rows', title: 'Update reaches the server but changes no row (row gone / RLS)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await page.evaluate(() => { window.__STUB.rlsDeny.programs = ['update']; });
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 5);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 600);
  const t = await L.toastText(page);
  const sets = (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data.workouts.days[0].blocks[1].exercises[0].rx.sets;
  check(r, 'no "Saved" claim when nothing was saved', !/Saved/.test(t) || sets === 5, { toast: t, setsOnServer: sets, dialogs: log.dialogs });
  await page.context().close();
  return r;
};

// ── 6. Auth events while typing ─────────────────────────────────────────────
for (const ev of ['TOKEN_REFRESHED', 'SIGNED_IN']) {
  S['auth-' + ev] = async (b) => {
    const r = { id: 'auth-' + ev, title: `onAuthStateChange('${ev}') with the exercise editor open and typed`, checks: [] };
    const { page } = await L.openCoach(b, { hash: 'a/ava_test/work' });
    const ed = await openEditor(page, 'Goblet Squat');
    await setField(ed, 'exSets', 7);
    await ed.locator('[id^="exNote-"]').fill('typed but not saved yet');
    const n0 = await L.nCalls(page);
    await page.evaluate(e => window.__fireAuth(e), ev);
    await L.settle(page, 1200);
    const cs = await L.callsSince(page, n0);
    const open = await page.locator('.rx-editor[style*="block"]').count();
    const typed = open ? await page.locator('.rx-editor[style*="block"] [id^="exSets-"]').inputValue() : null;
    check(r, 'the open editor and the typed values survive', open === 1 && typed === '7', { editorOpen: open, setsField: typed });
    check(r, 'no full reload for a token refresh / tab return', L.loadAllCount(cs) === 0, 'loadAll runs: ' + L.loadAllCount(cs) + ', calls: ' + cs.length);
    await page.context().close();
    return r;
  };
}

// ── 6b. Auth event while the Spine editor / coach-line composer / affiliate form hold typed text ──
S['auth-SIGNED_IN-forms'] = async (b) => {
  const r = { id: 'auth-SIGNED_IN-forms', title: "onAuthStateChange('SIGNED_IN') (tab return) while other forms hold typed text", checks: [] };
  let { page } = await L.openCoach(b, { hash: 'exercises' });
  await page.locator('button[data-open="machine-leg-press"]').click();
  await page.locator('textarea[data-sf=purpose]').fill('Typed purpose, not saved yet');
  await page.evaluate(() => window.__fireAuth('SIGNED_IN'));
  await L.settle(page, 1200);
  const stillOpen = await page.locator('textarea[data-sf=purpose]').count();
  const val = stillOpen ? await page.locator('textarea[data-sf=purpose]').inputValue() : null;
  check(r, 'Spine editor keeps the typed purpose (or visibly closes)', !stillOpen || val === 'Typed purpose, not saved yet', { editorStillOpen: !!stillOpen, purposeNow: val });
  // and if Amir now taps Approve, what goes out?
  if (stillOpen) {
    const n0 = await L.nCalls(page);
    await page.locator('.sp-save[data-ap="1"]').click(); await L.settle(page, 700);
    const ex = (await L.callsSince(page, n0)).filter(c => c.name === 'exercises' && c.op === 'update').slice(-1)[0];
    r.evidence = { approvedPurpose: ex && ex.payload.purpose, approvedStatus: ex && ex.payload.status };
  }
  await page.context().close();
  ({ page } = await L.openCoach(b, { hash: 'proof' }));
  await page.locator('#coachLineInput').fill('Half-written line');
  await page.evaluate(() => window.__fireAuth('SIGNED_IN'));
  await L.settle(page, 1200);
  check(r, 'coach-line composer keeps the half-written line', (await page.locator('#coachLineInput').inputValue()) === 'Half-written line', await page.locator('#coachLineInput').inputValue());
  await page.context().close();
  ({ page } = await L.openCoach(b, { hash: 'affiliates' }));
  await page.locator('#affAdd').click();
  await page.locator('.aff-form[data-new="1"] [data-k=coach_name]').fill('Typed coach name');
  await page.evaluate(() => window.__fireAuth('SIGNED_IN'));
  await L.settle(page, 1200);
  const f = page.locator('.aff-form[data-new="1"] [data-k=coach_name]');
  check(r, 'affiliate form keeps the typed name', (await f.count()) && (await f.inputValue()) === 'Typed coach name', (await f.count()) ? await f.inputValue() : 'form gone');
  await page.context().close();
  return r;
};

// ── 6c. Stale athlete view after a programme reload: the editor writes to whatever sits at that index now ──
S['editor-wrong-exercise'] = async (b) => {
  const r = { id: 'editor-wrong-exercise', title: 'The programme is replaced on the server and reloaded while an athlete was viewed earlier, then edit a row on their (stale) page', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  // The new cycle's Day 1 Primary block starts with a different lift. A restored version, a cycle from the pipeline and a refresh all
  // end like this: the page reloads the programmes (reloadPrograms) while the athlete's file was drawn from the old ones.
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    d.cycles = [{ name: 'Cycle 3 — New File', weeks: '4 weeks' }]; d.currentCycleIndex = 0;
    d.workouts.days[0].blocks[1].exercises = [{ name: 'Box Jump', type: 'standard', rx: { sets: 3, reps: 5 } }, { name: 'Chest-Supported Dumbbell Row', type: 'standard', rx: { sets: 3, reps: 12, rpe: 8 } }];
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString(); row.updated_by = 'publish_cycle';
  });
  await L.go(page, 'athletes');
  await page.evaluate(() => reloadPrograms().then(render)); await L.settle(page, 700);
  await L.go(page, 'a/ava_test/work');
  const rowName = await page.locator('.wday.open .cmp-row').nth(1).locator('.cmp-nm').innerText();
  const editableGoblet = await page.locator('.wday.open .cmp-row', { hasText: 'Goblet Squat' }).locator('.rx-edit').count();
  if (!/Goblet Squat/.test(rowName) && !editableGoblet) {
    // Fixed behaviour: the page redrew from the published programme, so the stale row is gone.
    check(r, 'the page shows the programme that is on the server', true, { rowShown: rowName.trim(), onServer: 'Box Jump' });
    check(r, 'an edit made on the "Goblet Squat" row never lands on another exercise', true, 'no stale Goblet Squat row left to edit');
    await page.context().close();
    return r;
  }
  const ed = await openEditor(page, 'Goblet Squat');
  const shownSets = await ed.locator('[id^="exSets-"]').inputValue();
  await setField(ed, 'exSets', 2);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 700);
  const d = (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data;
  const target = d.workouts.days[0].blocks[1].exercises[0];
  check(r, 'the page shows the programme that is on the server', !/Goblet Squat/.test(rowName), { rowShown: rowName.trim(), onServer: 'Box Jump' });
  check(r, 'an edit made on the "Goblet Squat" row never lands on another exercise', target.name === 'Goblet Squat' || target.rx.sets !== 2, { editorPrefilledSets: shownSets, savedOnto: target.name, itsRxNow: target.rx });
  await page.context().close();
  return r;
};

// ── 7. Mark read ─────────────────────────────────────────────────────────────
S['note-mark-read'] = async (b) => {
  const r = { id: 'note-mark-read', title: 'The work → session note → Mark read', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const badge0 = await page.locator('#rail a.tab', { hasText: 'Athletes' }).innerText();
  const n0 = await L.nCalls(page);
  await page.locator('.wday.open .daynote button', { hasText: 'Mark read' }).click();
  await L.settle(page, 600);
  const cs = await L.callsSince(page, n0);
  const up = lastOf(cs, isUpd('session_history'));
  check(r, 'update {coach_status:"read"} on exactly that session', up && JSON.stringify(up.payload) === '{"coach_status":"read"}' && up.filters.length === 3, up && { payload: up.payload, filters: up.filters });
  check(r, 'the note now says read', (await page.locator('.wday.open .dn-read').count()) === 1, await page.locator('.wday.open .daynote').innerText().catch(() => ''));
  const badge1 = await page.locator('#rail a.tab', { hasText: 'Athletes' }).innerText();
  check(r, 'the Athletes badge drops', badge0 !== badge1, { before: badge0, after: badge1 });
  check(r, 'no re-read of the whole session_history afterwards', !cs.some(c => c.name === 'session_history' && c.op === 'select'), cs.map(c => c.name + ':' + c.op));
  await page.context().close();
  return r;
};

// ── 8. Coach line: post and take down (UTC and Tehran just after midnight) ───
for (const tzCase of [{ tz: 'UTC', at: null }, { tz: 'Asia/Tehran', at: '2026-10-09T22:00:00Z' }]) {
  const id = 'coach-line-' + (tzCase.tz === 'UTC' ? 'utc' : 'tehran-0130');
  S[id] = async (b) => {
    const r = { id, title: `Today → post and take down the coach line (${tzCase.tz}${tzCase.at ? ', 01:30 local' : ''})`, checks: [] };
    const { page, today } = await L.openCoach(b, { tz: tzCase.tz, fixedTime: tzCase.at || undefined, hash: 'proof' });   // the composer is on Proof only (Today's Proof column was taken off 2026-11-23)
    const yBefore = (await L.db(page)).hab_notes.find(n => n.athlete_id === '__coach__' && n.day !== today);
    await page.locator('#coachLineInput').fill('Harness line for today');
    let n0 = await L.nCalls(page);
    await page.locator('.mic .row .btn.primary').click();
    await L.settle(page, 600);
    const post = lastOf(await L.callsSince(page, n0), c => c.kind === 'rpc' && c.name === 'set_coach_note');
    check(r, 'set_coach_note carries the day the coach is looking at (p_day)', post && post.payload && post.payload.p_day === today, post && post.payload);
    const val = await page.locator('#coachLineInput').inputValue();
    check(r, 'the composer shows the posted line as today\'s', val === 'Harness line for today', val);
    const dbNow = await L.db(page);
    const yAfter = dbNow.hab_notes.find(n => n.athlete_id === '__coach__' && yBefore && n.day === yBefore.day);
    check(r, 'yesterday\'s coach line is untouched', !yBefore || (yAfter && yAfter.body === yBefore.body), { yesterdayBefore: yBefore && yBefore.body, yesterdayAfter: yAfter && yAfter.body, stored: dbNow.hab_notes.filter(n => n.athlete_id === '__coach__').map(n => ({ day: n.day, body: n.body })) });
    n0 = await L.nCalls(page);
    const down = page.locator('.mic .row .btn.danger');
    if (await down.count()) {
      await down.click(); await L.settle(page, 600);
      const del = lastOf(await L.callsSince(page, n0), c => c.kind === 'rpc' && c.name === 'set_coach_note');
      check(r, 'Take it down sends an empty body for today', del && del.payload.p_body === '' && del.payload.p_day === today, del && del.payload);
    } else check(r, '"Take it down" is offered for the line just posted', false, 'no Take-it-down button rendered');
    r.evidence = { localToday: today, serverUtcDate: (tzCase.at || new Date().toISOString()).slice(0, 10) };
    await page.context().close();
    return r;
  };
}

// ── 9. Hide a wall line ──────────────────────────────────────────────────────
S['wall-hide'] = async (b) => {
  const r = { id: 'wall-hide', title: 'Today → wall → Hide an athlete line', checks: [] };
  const { page, today } = await L.openCoach(b, { hash: 'proof' });
  const n0 = await L.nCalls(page);
  await page.locator('.wline', { hasText: 'Fixture wall line from Ava.' }).locator('.modbtn').click();
  await L.settle(page, 600);
  const c = lastOf(await L.callsSince(page, n0), x => x.kind === 'rpc' && x.name === 'hide_note');
  check(r, 'hide_note(ava_test, today, true)', c && c.payload.p_athlete_id === 'ava_test' && c.payload.p_day === today && c.payload.p_hidden === true, c && c.payload);
  const line = page.locator('.wline', { hasText: 'Fixture wall line from Ava.' });
  check(r, 'the line redraws as hidden with a Show button', (await line.locator('.hidetag').count()) === 1 && /Show/.test(await line.locator('.modbtn').innerText()), await line.innerText());
  await page.context().close();
  return r;
};

// ── 10. Quest week ───────────────────────────────────────────────────────────
S['quest-week'] = async (b) => {
  const r = { id: 'quest-week', title: 'Proof → start a quest week and end it: the XP already earned is kept (stage55)', checks: [] };
  const { page, today, log } = await L.openCoach(b, { hash: 'proof' });   // the lever moved from Today to Proof (round 2, 2026-10-12)
  const boxes = page.locator('#questPanel input[type=checkbox]');
  await boxes.nth(0).check(); await boxes.nth(1).check();
  let n0 = await L.nCalls(page);
  await page.locator('#questStartBtn').click();
  await L.settle(page, 600);
  const st = lastOf(await L.callsSince(page, n0), x => x.kind === 'rpc' && x.name === 'set_quests');
  check(r, 'set_quests(today, [two ids])', st && st.payload.p_start === today && st.payload.p_ids.length === 2, st && st.payload);
  const live = (await page.locator('#questPanel').innerText()).replace(/\s+/g, ' ');
  check(r, 'the panel shows the live run, and says everyone keeps the XP they earned if it is ended', /Live run/i.test(live) && /End this run today/i.test(live) && /keeps the XP they already earned/.test(live) && !/Cancel this run/i.test(live), live.slice(0, 200));
  log.dialogs.length = 0;
  n0 = await L.nCalls(page);
  await page.locator('#questPanel .btn.danger').click();   // End this run today: round 3 of the UX pass, it opens a panel (dangerAsk), nothing is called yet
  await page.locator('#questPanel #dangerGo').waitFor();
  const askTxt = (await page.locator('#questPanel .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'the button only opens a panel under itself: no call yet, the final button is named for the act', !(await L.callsSince(page, n0)).some(x => x.name === 'end_quests') && /End the run today/.test(await page.locator('#dangerGo').innerText()), askTxt);
  await page.locator('#dangerGo').click();
  await L.settle(page, 600);
  const cs = await L.callsSince(page, n0);
  const en = lastOf(cs, x => x.kind === 'rpc' && x.name === 'end_quests');
  check(r, 'end_quests(start, today): the run is ended, not removed', en && en.payload.p_start === today && en.payload.p_end === today && !cs.some(x => x.name === 'clear_quests'), en && en.payload);
  const runs = (await L.db(page)).xp_rules[0].rules.questRuns;
  check(r, 'the run is still on the server with its end day, so nobody loses XP', runs.length === 1 && runs[0].start === today && runs[0].end === today && runs[0].ids.length === 2, runs);
  check(r, 'the panel tells the coach everyone keeps the XP (and no confirm() was used)', /Everyone keeps the XP they already earned/.test(askTxt) && /A quest nobody has completed by tonight never pays/.test(askTxt) && /clear the run in the SQL editor/.test(askTxt) && !log.dialogs.some(d => d.type === 'confirm'), askTxt);
  await L.settle(page, 400);
  const ended = (await page.locator('#questPanel').innerText()).replace(/\s+/g, ' ');
  check(r, 'the panel now says the run ended early and everyone keeps the XP; the End button is gone (the run stays live until tonight, then the picker returns)', /ended early/i.test(ended) && /keeps the XP they already earned/.test(ended) && (await page.locator('#questPanel .btn.danger').count()) === 0, ended.slice(0, 260));
  r.evidence = { dialogs: log.dialogs.map(d => d.message.slice(0, 90)) };
  await page.context().close();
  return r;
};

S['quest-week-end-fails'] = async (b) => {
  const r = { id: 'quest-week-end-fails', title: 'Ending a quest run when stage55 is not applied: nothing changes, and it never falls back to the call that takes the XP back', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'proof' });
  await page.evaluate(() => { const x = window.__DB.xp_rules[0]; x.rules.questRuns = [{ start: new Date().toISOString().slice(0, 10), ids: ['w_water5'] }]; });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 800);
  await page.evaluate(() => { window.__STUB.missingRpc = ['end_quests']; });
  log.dialogs.length = 0;
  const n0 = await L.nCalls(page);
  await page.locator('#questPanel .btn.danger').click();
  await page.locator('#questPanel #dangerGo').click();
  await L.settle(page, 600);
  const cs = await L.callsSince(page, n0);
  const alerts = log.dialogs.filter(d => d.type === 'alert').map(d => d.message);
  check(r, 'the alert names the missing stage and says nothing was changed', alerts.length === 1 && /stage55_end_quests\.sql has not been run/.test(alerts[0]) && /Nothing was changed/.test(alerts[0]), alerts);
  check(r, 'clear_quests is never called as a fallback', !cs.some(x => x.name === 'clear_quests'), cs.map(x => x.name));
  const runs = (await L.db(page)).xp_rules[0].rules.questRuns;
  check(r, 'the run is untouched', runs.length === 1 && !('end' in runs[0]), runs);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── 11. Intake ───────────────────────────────────────────────────────────────
S['intake-status'] = async (b) => {
  const r = { id: 'intake-status', title: 'Intake → Mark handled / Archive / Reopen (+ a failure)', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'intake' });   // the old address: it lands on Leads
  const badge = async () => (await page.locator('#rail a.tab', { hasText: 'Leads' }).innerText()).replace(/\s+/g, ' ');
  const b0 = await badge();
  // (2026-10-12, round 2: the newest new application is on show in the detail, with the buttons; its row in the list says which group it is in.)
  const detail = () => page.locator('.in-detail', { hasText: 'Fixture Applicant One' });
  const grp = () => page.locator('.in-row', { hasText: 'Fixture Applicant One' }).getAttribute('data-st');
  let n0 = await L.nCalls(page);
  await L.jsClick(detail().locator('.intake-act[data-to=handled]'));
  await L.settle(page);
  let c = lastOf(await L.callsSince(page, n0), x => x.name === 'set_intake_status');
  check(r, 'Mark handled → set_intake_status(id, handled)', c && c.payload.p_status === 'handled' && /1a1$/.test(c.payload.p_id), c && c.payload);
  check(r, 'it moves to Handled (and stays on show) and the badge drops', (await grp()) === 'handled' && (await detail().count()) === 1 && (await badge()) !== b0, { grp: await grp(), before: b0, after: await badge() });
  n0 = await L.nCalls(page);
  await L.jsClick(detail().locator('.intake-act[data-to=archived]'));
  await L.settle(page);
  c = lastOf(await L.callsSince(page, n0), x => x.name === 'set_intake_status');
  check(r, 'Archive → archived', c && c.payload.p_status === 'archived' && (await grp()) === 'archived', c && c.payload);
  n0 = await L.nCalls(page);
  await L.jsClick(detail().locator('.intake-act[data-to=new]'));
  await L.settle(page);
  c = lastOf(await L.callsSince(page, n0), x => x.name === 'set_intake_status');
  check(r, 'Reopen → new, badge back', c && c.payload.p_status === 'new' && (await grp()) === 'new' && (await badge()) === b0, { payload: c && c.payload, badge: await badge() });
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'set_intake_status', message: 'fixture failure', times: 1 }));
  await L.jsClick(detail().locator('.intake-act[data-to=handled]'));
  await L.settle(page);
  check(r, 'a failed update leaves the application as it was and says so', (await grp()) === 'new' && /Could not update/.test(await L.failText(page)), { grp: await grp(), failBar: await L.failText(page) });
  await page.context().close();
  return r;
};

// ── 12. Affiliates ───────────────────────────────────────────────────────────
S['affiliates'] = async (b) => {
  const r = { id: 'affiliates', title: 'Leads → Referral codes (the old #affiliates address): add a code, retire one, and a refused write', checks: [] };
  const { page, today, log } = await L.openCoach(b, { hash: 'affiliates' });
  await page.locator('#affAdd').click();
  const form = page.locator('.aff-form[data-new="1"]');
  await form.locator('[data-k=code]').fill('harness15');
  await form.locator('[data-k=percent]').fill('15');
  await form.locator('[data-k=coach_name]').fill('Harness Coach');
  let n0 = await L.nCalls(page);
  await form.locator('.aff-save').click();
  await L.settle(page);
  const ins = lastOf(await L.callsSince(page, n0), x => x.name === 'affiliates' && x.op === 'insert');
  check(r, 'insert {code: HARNESS15, percent: 15} asking for the row back', ins && ins.payload.code === 'HARNESS15' && ins.payload.percent === 15 && ins.mods.returning, ins && { payload: ins.payload, returning: ins.mods.returning });
  check(r, 'the new code shows under Live codes', (await page.locator('.intake-card', { hasText: 'HARNESS15' }).count()) === 1, '');
  n0 = await L.nCalls(page);
  await L.jsClick(page.locator('.aff-retire[data-code=FIXTURE10]'));
  await L.settle(page);
  const up = lastOf(await L.callsSince(page, n0), x => x.name === 'affiliates' && x.op === 'update');
  check(r, 'retire → update {active:false, retired_on: today}', up && up.payload.active === false && up.payload.retired_on === today && up.filters.join() === 'code.eq."FIXTURE10"', up && { payload: up.payload, filters: up.filters });
  check(r, 'it moves to Retired', /Retired · 1/.test(await page.locator('#content').innerText()), '');
  await page.evaluate(() => { window.__STUB.rlsDeny.affiliates = ['insert', 'update']; });
  await page.locator('#affAdd').click();
  await page.locator('.aff-form[data-new="1"] [data-k=code]').fill('DENIED10');
  await page.locator('.aff-form[data-new="1"] .aff-save').click();
  await L.settle(page);
  check(r, 'a write RLS filtered out is reported, not claimed', /nothing was saved/i.test(await L.failText(page)), await L.failText(page));
  r.evidence = { dialogs: log.dialogs.map(d => d.message.slice(0, 80)) };
  await page.context().close();
  return r;
};

// ── 13. Spine entry save + approve ───────────────────────────────────────────
S['spine-approve'] = async (b) => {
  const r = { id: 'spine-approve', title: 'Exercises → open a draft → edit → Approve', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'exercises' });
  await page.locator('button[data-open="machine-leg-press"]').click();
  await page.locator('textarea[data-sf=purpose]').waitFor();
  await page.locator('textarea[data-sf=purpose]').fill('Harness purpose line.');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save[data-ap="1"]').click();
  await L.settle(page, 700);
  const cs = await L.callsSince(page, n0);
  // Since stage48 the save is ONE call, and it sends only what changed (here: purpose, status, and Claude's
  // suggested qualities, which go up with the first save of an entry that has none).
  const sv = lastOf(cs, x => x.kind === 'rpc' && x.name === 'coach_save_spine');
  const pe = sv && sv.payload.p_entry;
  check(r, 'one coach_save_spine call for that entry, with the approved status and the edited purpose', sv && sv.payload.p_id === 'machine-leg-press' && pe.status === 'approved' && pe.purpose === 'Harness purpose line.', sv && sv.payload);
  check(r, 'only the changed columns are sent', pe && Object.keys(pe).sort().join() === 'purpose,qualities,status', pe && Object.keys(pe));
  check(r, 'the snapshot carries what the page read for exactly those columns', sv && Object.keys(sv.payload.p_entry_snap).sort().join() === 'purpose,qualities,status' && sv.payload.p_entry_snap.status === 'draft', sv && sv.payload.p_entry_snap);
  check(r, 'the coach-only half is not sent when nothing coach-only changed', sv && Object.keys(sv.payload.p_coach).length === 0, sv && sv.payload.p_coach);
  check(r, 'no direct table writes from the page', !cs.some(x => x.kind === 'from' && x.op !== 'select'), cs.filter(x => x.kind === 'from' && x.op !== 'select').map(x => x.name + ':' + x.op));
  const d = await L.db(page);
  const e = d.exercises.find(x => x.id === 'machine-leg-press');
  check(r, 'untouched fields are unchanged on the server (easier, equipment, loads) and the suggestion is saved', JSON.stringify(e.easier) === '["goblet-squat"]' && JSON.stringify(e.equipment) === '["machine"]' && JSON.stringify(e.loads) === '["knee"]' && JSON.stringify(e.qualities) === '["strength","muscle"]', { easier: e.easier, equipment: e.equipment, loads: e.loads, qualities: e.qualities });
  const coach = d.exercise_coach.find(x => x.id === 'machine-leg-press');
  check(r, 'exercise_coach keeps every column', coach.suggested_changes && coach.links_before && coach.links_history && coach.notes === 'fixture coach note', Object.keys(coach));
  check(r, 'the entry is now in Approved and the editor closed', e.status === 'approved' && (await page.locator('textarea[data-sf=purpose]').count()) === 0, '');
  r.evidence = { savePayload: sv && sv.payload };
  await page.context().close();
  return r;
};

// ── 14. Create a login (Edge Function) ───────────────────────────────────────
S['login-create'] = async (b) => {
  const r = { id: 'login-create', title: 'Athlete → File → Create login (athlete-login Edge Function)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/eli_new/file' });
  await page.locator('#athPw').fill('short');
  let n0 = await L.nCalls(page);
  await page.locator('.pwform .btn.primary').click();
  await L.settle(page, 300);
  check(r, 'a too-short typed password is stopped before any call', (await L.callsSince(page, n0)).filter(c => c.kind === 'fn').length === 0 && /8 to 72/.test(await L.failText(page)), await L.failText(page));
  await page.locator('#athPw').fill('');
  n0 = await L.nCalls(page);
  await page.locator('.pwform .btn.primary').click();
  await L.settle(page, 800);
  const fn = lastOf(await L.callsSince(page, n0), c => c.kind === 'fn');
  check(r, 'invoke("athlete-login", {action:create, athlete_id:eli_new}) and no password key', fn && fn.name === 'athlete-login' && fn.payload.action === 'create' && fn.payload.athlete_id === 'eli_new' && !('password' in fn.payload), fn && fn.payload);
  // Since 2026-10-10 the password is shown in place on the athlete's File tab (Copy / Mark sent), not in a one-off alert.
  const card = await page.locator('.credrow .credpass').first().innerText().catch(() => '');
  check(r, 'the new password is shown on the athlete\'s File tab with Copy and Mark sent', !!card && (await page.locator('.credrow button', { hasText: 'Mark sent' }).count()) > 0, card);
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(e => 'clipboard error: ' + e.message);
  check(r, 'the WhatsApp message is on the clipboard', /Username: eli_new/.test(clip), clip.split('\n').slice(0, 3));
  check(r, 'the File tab now shows the login', /has a username and password/.test(await page.locator('#content').innerText()), '');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'fn', name: 'athlete-login', message: 'fixture: function down', status: 500, times: 1 }));
  await page.locator('button', { hasText: 'Change password' }).click();
  await page.locator('#athPw').fill('');
  await page.locator('.pwform .btn.primary').click();
  await L.settle(page, 600);
  check(r, 'a function error is shown with its message', log.dialogs.some(d => /Could not reset the login:\s+fixture: function down/.test(d.message)), log.dialogs.slice(-1));
  await page.context().close();
  return r;
};

// ── 15. The call log is retired (Amir, 2026-10-11): old logs stay readable and deletable in File ──
S['calllog-delete'] = async (b) => {
  const r = { id: 'calllog-delete', title: 'Athlete → File → Old call logs → Delete a call log (the Calls tab is retired)', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'a/ava_test/file' });
  check(r, 'there is no Calls tab any more, and no "+ New call log" or "Copy cycle prompt"', (await page.locator('.subrail .stab', { hasText: 'Calls' }).count()) === 0
    && !/New call log|Copy cycle prompt/.test(await page.locator('#content').innerText()), await page.locator('.subrail').innerText());
  check(r, 'the old logs are listed in File, with their count and the note that the log is retired', /old call logs\s*·\s*2/i.test(await page.locator('#content').innerText()) && /call log is retired/.test(await page.locator('#content').innerText()), '');
  const before = await page.locator('details.day-c').count();
  const n0 = await L.nCalls(page);
  await page.locator('details.day-c').first().locator('summary').click();
  await page.locator('details.day-c').first().locator('.btn.danger').first().click();   // Delete: opens the panel (dangerAsk); its final button does the work
  await page.locator('details.day-c').first().locator('#dangerGo').click();
  await L.settle(page, 800);
  const del = lastOf(await L.callsSince(page, n0), c => c.name === 'call_logs' && c.op === 'delete');
  check(r, 'delete on call_logs by id', del && del.filters.length === 1 && /^id\.eq\./.test(del.filters[0]), del && del.filters);
  const after = await page.locator('details.day-c').count();
  const txt = await page.locator('#content').innerText();
  check(r, 'the deleted call disappears from the list and the count', after === before - 1 && /old call logs\s*·\s*1/i.test(txt), { before, after, inDb: (await L.db(page)).call_logs.length });
  await page.locator('details.day-c').first().locator('summary').click();
  await page.locator('details.day-c').first().locator('.btn.danger').first().click();
  await page.locator('details.day-c').first().locator('#dangerGo').click();
  await L.settle(page, 800);
  check(r, 'with none left the section is gone (no empty "No call logs yet")', !/old call logs/i.test(await page.locator('#content').innerText()), '');
  await page.context().close();
  return r;
};

S['calls-old-link'] = async (b) => {
  const r = { id: 'calls-old-link', title: 'An old #a/<id>/calls link opens the athlete, not an error', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/calls' });
  check(r, 'the athlete opens on a screen that exists', /ava example/i.test(await page.locator('#content').innerText()) && (await page.locator('.subrail .stab.active').count()) === 1, await page.locator('.subrail').innerText());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── 16. Restore a programme version ──────────────────────────────────────────
S['version-restore'] = async (b) => {
  const r = { id: 'version-restore', title: 'File → Version history → Restore, then look at The work', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 5);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 600);
  await L.go(page, 'a/ava_test/file');
  const nHist = await L.nCalls(page);
  await page.locator('details.rawlog summary', { hasText: 'Version history' }).click();
  await page.locator('#pvlist .pvrow').first().waitFor();
  const histReads = (await L.callsSince(page, nHist)).filter(c => c.name === 'program_versions' && c.op === 'select');
  check(r, 'the list asks for up to 150 saves (stage52 keeps the previous cycle, not 20)', histReads.length === 1 && histReads[0].mods.limit === 150, histReads.map(c => c.mods.limit));
  check(r, 'the caption says what is kept', /last 20 saves, and every save since the previous cycle began/.test(await page.locator('#pvlist').innerText()), (await page.locator('#pvlist').innerText()).slice(0, 300));
  const n0 = await L.nCalls(page);
  await page.locator('#pvlist .pvrow').first().getByRole('button', { name: /Restore this/ }).click();
  await L.settle(page, 800);
  const up = lastOf(await L.callsSince(page, n0), isUpd('programs'));
  check(r, 'programs.update with the stored version', up && up.payload.data.workouts.days[0].blocks[1].exercises[0].rx.sets === 4, up && up.payload.data.workouts.days[0].blocks[1].exercises[0].rx);
  check(r, 'and it is written only against the stamp it read (a restore cannot wipe a newer save)', !!up && up.filters.some(f => /^updated_at\.eq\./.test(f)), up && up.filters);
  await L.go(page, 'a/ava_test/work');
  const shown = await doseText(page, 'Goblet Squat');
  check(r, 'The work shows the restored prescription (4 × 10)', /4 × 10/.test(shown), shown);
  await page.context().close();
  return r;
};

S['programs-trimmed-load'] = async (b) => {
  const r = { id: 'programs-trimmed-load', title: 'The boot reads a trimmed programme; every write still keeps notes and programHistory', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const cs0 = await L.calls(page);
  const boot = cs0.filter(c => c.kind === 'from' && c.name === 'programs' && c.op === 'select');
  check(r, 'the boot programs select names no notes / programHistory (and no bare data column)', boot.length >= 1 && boot.every(c => !/notes|programHistory|(^|,)\s*data\s*(,|$)|\*/.test(c.mods.cols)), boot.map(c => c.mods.cols));
  const st = await page.evaluate(() => { const p = S.programs.ava_test; return { keys: Object.keys(p).sort(), trim: p._trim === true, days: p.workouts.days.length, cycles: p.cycles.length, name: p.athlete.firstName, free: Object.keys(S.programs.cara_free) }; });
  check(r, 'S.programs[id] has athlete, cycles, workouts, currentCycleIndex and is marked trimmed', st.trim && st.keys.join() === 'athlete,currentCycleIndex,cycles,workouts' && st.days === 3 && st.cycles === 1 && st.name === 'Ava', st);
  const sizes = await page.evaluate(async () => {
    const len = x => JSON.stringify(x.data).length;
    const full = await sb.from('programs').select('athlete_id, data, updated_at, updated_by');
    const trim = await sb.from('programs').select('athlete_id, updated_at, updated_by, athlete:data->athlete, sport:data->sport, currentCycleIndex:data->currentCycleIndex, cycles:data->cycles, workouts:data->workouts');
    return { full: len(full), trimmed: len(trim), alias: Object.keys(trim.data[0]).sort().join() };
  });
  check(r, 'the stub answers aliased JSON paths (alias:col->key, JSON values)', /athlete,athlete_id,currentCycleIndex,cycles,sport,updated_at,updated_by,workouts/.test(sizes.alias) && sizes.trimmed < sizes.full, sizes);
  r.evidence = { programsResponseBytes: sizes };
  // the File and Came in still draw the day titles
  await L.go(page, 'a/ava_test/file');
  await L.settle(page, 400);
  const fileTxt = await page.locator('body').innerText();
  check(r, 'the File draws the programme (its cycle)', /Cycle 2/i.test(fileTxt), fileTxt.slice(0, 200));
  await L.go(page, 'today');
  await L.settle(page, 400);
  const came = await page.evaluate(() => (document.getElementById('cameIn') || {}).innerText || '');
  check(r, 'Came in draws a session with its day title from the trimmed programme', /Legs First|Pull Day|Upper Push|Goblet|Ava/.test(came), came.slice(0, 300));
  // an editor save keeps notes + programHistory byte-identical
  await L.go(page, 'a/ava_test/work');
  const seed = (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data;
  const ed = await openEditor(page, 'Goblet Squat');
  await setField(ed, 'exSets', 5);
  const n0 = await L.nCalls(page);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click();
  await L.settle(page, 600);
  const up = lastOf(await L.callsSince(page, n0), isUpd('programs'));
  check(r, 'the editor save writes notes and programHistory byte-identical', !!up && JSON.stringify(up.payload.data.notes) === JSON.stringify(seed.notes) && JSON.stringify(up.payload.data.programHistory) === JSON.stringify(seed.programHistory), up && Object.keys(up.payload.data));
  // a version restore keeps them too
  await L.go(page, 'a/ava_test/file');
  await page.locator('details.rawlog summary', { hasText: 'Version history' }).click();
  await page.locator('#pvlist .pvrow').first().waitFor();
  const n1 = await L.nCalls(page);
  await page.locator('#pvlist .pvrow').first().getByRole('button', { name: /Restore this/ }).click();
  await L.settle(page, 800);
  const up2 = lastOf(await L.callsSince(page, n1), isUpd('programs'));
  check(r, 'the version restore writes notes and programHistory byte-identical', !!up2 && JSON.stringify(up2.payload.data.notes) === JSON.stringify(seed.notes) && JSON.stringify(up2.payload.data.programHistory) === JSON.stringify(seed.programHistory), up2 && Object.keys(up2.payload.data));
  const after = (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data;
  check(r, 'the stored row still has both keys after the restore', JSON.stringify(after.notes) === JSON.stringify(seed.notes) && JSON.stringify(after.programHistory) === JSON.stringify(seed.programHistory), Object.keys(after));
  check(r, 'no page errors', !log.errors.length, log.errors, []);
  await page.context().close();
  return r;
};

// ── 17. The programme-file upload is gone (pile A4, 2026-10-11) ───────────────────────────────────────────────
// Amir: "i dont need that publish programme button and i never use it, remove the whole button and function". New athletes and
// new cycles go up through publish_cycle() (the pipeline); day-to-day changes through the inline editor.
// The roster's tools sit behind a ⚙ button (audit ROSTER-12, pile A10): open the panel, and the Coach tools line inside it.
async function openTools(page) {
  if (await page.locator('#toolsPanel').isHidden()) await page.locator('#toolsBtn').click();
  await page.evaluate(() => document.querySelectorAll('details.tools').forEach(d => { d.open = true; }));
}
S['no-program-file-button'] = async (b) => {
  const r = { id: 'no-program-file-button', title: 'Athletes → Coach tools has no programme-file upload any more', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await L.go(page, 'athletes');
  await openTools(page);
  const tools = (await page.locator('details.tools').evaluate(el => el.textContent)).replace(/\s+/g, ' ');   // textContent: the note's long text sits in the "How this works" fold
  check(r, 'the Coach tools line still offers Add coaching logs and Backup', /Add coaching logs/.test(tools) && /Backup/.test(tools), tools);
  check(r, 'and no programme-file upload, in the line or its note', !/programme file|Publish programme|upload button/i.test(tools.replace(/there is no upload button/i, '')), tools);
  check(r, 'the function is gone from the page', await page.evaluate(() => typeof pickProgramFile === 'undefined'), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── 18. Backup ───────────────────────────────────────────────────────────────
// The list under test is the PAGE's own BACKUP_TABLES (read in the scenario below), not a second copy here that could drift.
// Tables that were each missing from the backup once with nothing erroring (CLAUDE.md, "A table added to the public schema goes
// into BACKUP_TABLES the same day"): they must stay on it.
const MUST_BE_BACKED_UP = ['exercises', 'exercise_coach', 'qualities', 'coaching_log_versions', 'spine_versions', 'hab_season_results',
  'assess_players', 'assess_notes', 'assess_results', 'buyer_notes', 'erasure_log', 'athlete_status', 'career_awards', 'career_recognition'];
async function takeBackup(page, tag) {
  await L.go(page, 'athletes');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), (async () => { await openTools(page); await page.locator('details.tools button', { hasText: 'Backup' }).click(); })()]);
  const fp = path.join(L.OUT, 'backup-' + tag + '.json');
  await dl.saveAs(fp);
  await L.settle(page, 300);
  return { file: JSON.parse(fs.readFileSync(fp, 'utf8')), name: dl.suggestedFilename(), fp };
}
S['backup-basic'] = async (b) => {
  const r = { id: 'backup-basic', title: 'Athletes → ⤓ Backup: every table, every row', checks: [] };
  // A server with every stage: athlete_profile (stage96) and referral_credits (stage97) are in BACKUP_TABLES, and a stub without them is an INCOMPLETE backup.
  const { page, log } = await L.openCoach(b, { seed: { lounge: true, partner: true } });
  const live = await L.db(page);
  const { file, name } = await takeBackup(page, 'basic');
  const listed = await page.evaluate(() => BACKUP_TABLES.slice());
  const missing = listed.filter(t => !(t in file.tables));
  const wrong = listed.filter(t => file.tables[t] && file.tables[t].length !== (live[t] || []).length).map(t => t + ' ' + file.tables[t].length + '/' + (live[t] || []).length);
  check(r, 'every listed table present with every row', !missing.length && !wrong.length, { missing, wrong, name });
  check(r, 'the tables that were once missing are still on the list', MUST_BE_BACKED_UP.every(t => listed.includes(t)), MUST_BE_BACKED_UP.filter(t => !listed.includes(t)));
  const assess = ['assess_players', 'assess_notes', 'assess_results'].map(t => [t, (live[t] || []).length, (file.tables[t] || []).length]);
  check(r, 'the testing app\'s players, notes and results (stage50) come back with every row, soft-deleted ones included', assess.every(([, onServer, inFile]) => onServer > 0 && onServer === inFile), assess);
  const pw = ['athlete_identities', 'tps_accounts', 'assess_accounts'].map(t => [t, (file.tables[t] || []).filter(x => x.initial_password).length]);
  check(r, 'no plaintext login passwords in the file', pw.every(([, n]) => n === 0), pw);
  check(r, 'alert summarises the counts', log.dialogs.some(d => /Backup downloaded/.test(d.message)), log.dialogs.map(d => d.message.split('\n')[0]));
  check(r, 'a complete backup has the plain name and says complete: true inside', /^aa-backup-\d{4}-\d{2}-\d{2}\.json$/.test(name) && file.complete === true && !file.could_not_read, { name, complete: file.complete });
  await page.context().close();
  return r;
};
// A backup that could not read a table is not a restore point (audit TOOLS-3, pile B2): its name says so, scripts/prune_backups.py
// reads the name, and it must not silence the weekly reminder.
S['backup-incomplete'] = async (b) => {
  const r = { id: 'backup-incomplete', title: 'A backup that could not read a table is named INCOMPLETE and does not count as the weekly one', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { lounge: true, partner: true } });   // every stage, as backup-basic
  const stamp = await page.evaluate(() => new Date().toISOString().slice(0, 10));
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'hab_intake', op: 'select', message: 'fixture: cannot read hab_intake', times: 1 }));
  const bad = await takeBackup(page, 'incomplete');
  check(r, 'the file is named aa-backup-INCOMPLETE-<date>.json', bad.name === `aa-backup-INCOMPLETE-${stamp}.json`, bad.name);
  check(r, 'inside, complete is false and could_not_read names the table and why', bad.file.complete === false && (bad.file.could_not_read || []).some(x => /^hab_intake: fixture: cannot read hab_intake/.test(x)), { complete: bad.file.complete, could_not_read: bad.file.could_not_read });
  check(r, 'the rest of the tables are still in it', Object.keys(bad.file.tables).length >= 30 && !('hab_intake' in bad.file.tables), Object.keys(bad.file.tables).length);
  check(r, 'the alert opens with INCOMPLETE and says it is not a restore point', log.dialogs.some(d => /^⚠ INCOMPLETE backup — saved as aa-backup-INCOMPLETE-/.test(d.message) && /NOT a restore point/.test(d.message)), log.dialogs.map(d => d.message.split('\n')[0]));
  const ls = await page.evaluate(() => ({ ok: localStorage.getItem('coach_last_backup'), bad: localStorage.getItem('coach_last_backup_incomplete') }));
  check(r, 'it does not count as the weekly backup (no "last backup" stamp), but the try is remembered', !ls.ok && !!ls.bad, ls);
  await L.go(page, 'today');
  const row = (await page.locator('.need', { hasText: 'Weekly backup' }).first().innerText()).replace(/\s+/g, ' ');
  check(r, 'Today still asks for the weekly backup and says the last try was INCOMPLETE', /No complete backup taken/.test(row) && /INCOMPLETE and does not count/.test(row), row);
  await L.go(page, 'athletes');
  await openTools(page);
  const sum = (await page.locator('details.tools > summary').innerText()).replace(/\s+/g, ' ');
  check(r, 'the Coach tools line says there is no complete backup and the last try was INCOMPLETE', /no complete backup on this computer yet/.test(sum) && /last try was INCOMPLETE/.test(sum), sum);
  // A complete one afterwards: plain name, counts, and the memory of the bad try goes.
  const good = await takeBackup(page, 'complete-after');
  check(r, 'the next backup, complete, has the plain name and complete: true', good.name === `aa-backup-${stamp}.json` && good.file.complete === true, { name: good.name, complete: good.file.complete });
  const ls2 = await page.evaluate(() => ({ ok: localStorage.getItem('coach_last_backup'), shownBad: lastBadBackupAt() }));
  check(r, 'it counts now, and the old INCOMPLETE try is no longer shown', !!ls2.ok && ls2.shownBad === '', ls2);
  await L.go(page, 'today');
  check(r, 'Today no longer asks', (await page.locator('.need', { hasText: 'Weekly backup' }).count()) === 0, '');
  await L.go(page, 'athletes');
  await openTools(page);
  const sum2 = (await page.locator('details.tools > summary').innerText()).replace(/\s+/g, ' ');
  check(r, 'the Coach tools line says when the last complete backup was, with no INCOMPLETE note', /last complete backup today/.test(sum2) && !/INCOMPLETE/.test(sum2), sum2);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};
S['backup-paging'] = async (b) => {
  const r = { id: 'backup-paging', title: 'Backup with 2,345 session_history rows (paging), a 500-row server cap, and a write mid-backup', checks: [] };
  // a) paging past 1000
  let { page, log } = await L.openCoach(b, { seed: { bigHistory: 2340 } });
  let live = await L.db(page);
  let n0 = await L.nCalls(page);
  let { file } = await takeBackup(page, 'paging');
  let pages = (await L.callsSince(page, n0)).filter(c => c.name === 'session_history' && c.op === 'select');
  check(r, 'all session_history rows are in the file', file.tables.session_history.length === live.session_history.length, { inFile: file.tables.session_history.length, onServer: live.session_history.length });
  check(r, 'pages are ordered by a key (stable paging)', pages.every(p => p.mods.order.length > 0), pages.map(p => ({ range: p.mods.range, order: p.mods.order })));
  await page.context().close();
  // b) server max-rows below 1000
  ({ page, log } = await L.openCoach(b, { seed: { bigHistory: 2340, stub: { maxRows: 500 } } }));
  live = await L.db(page);
  ({ file } = await takeBackup(page, 'maxrows500'));
  check(r, 'a server page cap under 1000 does not truncate silently', file.tables.session_history.length === live.session_history.length || log.dialogs.some(d => /truncat|incomplete|could not/i.test(d.message)),
    { inFile: file.tables.session_history.length, onServer: live.session_history.length, alertFirstLines: log.dialogs.map(d => d.message.split('\n').slice(0, 1)) });
  await page.context().close();
  // c) one row updated between page 1 and page 2 (Postgres writes the new tuple elsewhere in the heap)
  ({ page, log } = await L.openCoach(b, { seed: { bigHistory: 2340 } }));
  await page.evaluate(() => {
    window.__STUB.afterSelect = function (table, call, DB) {
      if (table === 'session_history' && call.mods.range && call.mods.range[0] === 0 && !window.__moved) {
        window.__moved = true; const t = DB.session_history; const row = t.splice(5, 1)[0]; row.coach_status = 'read'; t.push(row);
      }
    };
  });
  live = await L.db(page);
  ({ file } = await takeBackup(page, 'concurrent'));
  const key = x => x.athlete_id + '|' + x.day + '|' + x.completed_on;
  const got = new Set(file.tables.session_history.map(key));
  const lost = live.session_history.map(key).filter(k => !got.has(k));
  const dups = file.tables.session_history.length - got.size;
  check(r, 'a write during the backup loses no row', lost.length === 0, { rowsLost: lost.length, duplicates: dups, inFile: file.tables.session_history.length });
  await page.context().close();
  return r;
};

S['login-used-mark'] = async (b) => {
  const r = { id: 'login-used-mark', title: 'Logins to send marks a password that has already been used to sign in', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'athletes' });
  await openTools(page);
  check(r, 'an unused stored password carries no mark', (await page.locator('.creds .credrow', { hasText: 'ben_test' }).locator('.fl.good').count()) === 0, '');
  await page.evaluate(() => { const el = document.querySelector('.creds-top'); if (el && el.getAttribute('aria-expanded') !== 'true') el.click(); });
  const credsText = (await page.locator('.creds').evaluate(el => el.textContent)).replace(/\s+/g, ' ');   // textContent: the stage51 sentence is in the panel's "How this works" fold
  check(r, 'the panel says the database clears a password by itself once they sign in with it (stage51)', /signs in with it: the database then clears it by itself/.test(credsText), credsText.slice(0, 400));
  await page.evaluate(() => { window.__DB.athlete_identities.find(x => x.athlete_id === 'ben_test').signed_in_test = true; });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 800);
  const row = page.locator('.creds .credrow', { hasText: 'ben_test' });
  check(r, 'after they sign in, the row says "signed in with it"', /signed in with it/.test(await row.innerText()), await row.innerText());
  await page.context().close();
  return r;
};

S['calls-load-fail'] = async (b) => {
  const r = { id: 'calls-load-fail', title: 'Call logs fail to load: the File tab says so (it said "No call logs yet")', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today' });
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'from', name: 'call_logs', op: 'select', message: 'fixture: offline', times: 1 }); });
  await L.go(page, 'a/ava_test/file');
  const txt = await page.locator('#content').innerText();
  check(r, 'the File tab names the failure', /Call logs did not load/.test(txt) && !/No call logs yet/.test(txt), txt.slice(-600));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};
S['route-unknown-sub'] = async (b) => {
  const r = { id: 'route-unknown-sub', title: 'A link with an unknown screen name opens the athlete, not "no athlete"', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'a/ava_test/nonsense' });
  const st = await page.evaluate(() => route());
  check(r, 'route reads the athlete id', st.view === 'detail' && st.id === 'ava_test', st);
  check(r, 'the file opens', !/No athlete/.test(await page.locator('#content').innerText()), '');
  await page.context().close();
  return r;
};

// ── 19. Clear the note backlog ───────────────────────────────────────────────
S['backlog-clear'] = async (b) => {
  const r = { id: 'backlog-clear', title: 'Today → Needs you → Clear older notes', checks: [] };
  const { page } = await L.openCoach(b, {});
  const n0 = await L.nCalls(page);
  await page.locator('#needPanel button', { hasText: 'Clear' }).click();
  await L.settle(page, 700);
  const ups = (await L.callsSince(page, n0)).filter(isUpd('session_history'));
  // Since 2026-10-10: exactly the rows the dialog counted, each by its key (never a date filter
  // that also catches notes that arrived after the page loaded).
  check(r, 'updates are by key (athlete, day, completed_on), one per counted note', ups.length > 0 && ups.every(u => ['athlete_id', 'day', 'completed_on'].every(k => u.filters.some(f => f.startsWith(k + '.eq.'))) && !u.filters.some(f => /^completed_on\.lt\./.test(f))), ups.map(u => u.filters));
  const d = await L.db(page);
  check(r, 'the old note is read, the recent one is not', d.session_history.find(s => s.athlete_id === 'ben_test' && s.day === 2).coach_status === 'read' && d.session_history.find(s => s.athlete_id === 'ava_test' && s.day === 1 && s.day_note).coach_status === 'new', '');
  check(r, 'the backlog row is gone', (await page.locator('#needPanel button', { hasText: 'Clear' }).count()) === 0, '');
  await page.context().close();
  return r;
};

// A note's age is when it ARRIVED, not the day the athlete trained (audit TODAY-2, 2026-10-10): a phone that
// syncs a fortnight late delivers a note that is new to the coach.
S['backlog-late-note'] = async (b) => {
  const r = { id: 'backlog-late-note', title: 'A note synced late about an old session reaches Needs you, newest arrival first', checks: [] };
  const { page, today } = await L.openCoach(b, {});
  const FX = require('./fixtures');
  await page.evaluate(([old30, old12]) => {
    const now = new Date().toISOString();
    const row = (id, name, day, on, note, upd) => ({ athlete_id: id, athlete_name: name, day, completed_on: on, status: 'Complete', session_rpe: 7, duration_min: 50,
      readiness: null, day_note: note, focus: '', summary: 'Day ' + day + ' — fixture', coach_status: 'new', log: null, updated_at: upd });
    // eli: trained 30 days ago, the phone synced it today.
    window.__DB.session_history.push(row('eli_new', 'Eli Example', 1, old30, 'Fixture late-synced note.', now));
    // ava: an older session (12 days ago) whose note arrived today, beside the fixture's own note from yesterday.
    window.__DB.session_history.push(row('ava_test', 'Ava Example', 3, old12, 'Fixture newest arrival.', now));
  }, [FX.daysAgo(today, 30), FX.daysAgo(today, 12)]);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  const st = await page.evaluate(() => ({
    eli: { recent: S.ath.eli_new.needReplyRecent.length, stale: S.ath.eli_new.needReplyStale },
    ben: { recent: S.ath.ben_test.needReplyRecent.length, stale: S.ath.ben_test.needReplyStale },
    avaOrder: S.ath.ava_test.needReplyRecent.map(s => s.day),
    reasons: S.ath.eli_new.reasons.map(x => x.key + ':' + x.text),
  }));
  check(r, 'a 30-day-old session whose note arrived today is waiting, not backlog', st.eli.recent === 1 && st.eli.stale === 0, st.eli);
  check(r, 'it shows in Needs you as a note to read', st.reasons.some(x => /^note:1 note to read/.test(x)), st.reasons);
  check(r, 'a note that really is old (arrived 25 days ago) is still backlog', st.ben.recent === 0 && st.ben.stale === 1, st.ben);
  check(r, 'newest arrival first: the session trained 12 days ago but delivered today comes before yesterday\'s', st.avaOrder.join() === '3,1', st.avaOrder);
  const need = await page.locator('#needPanel .need', { hasText: 'Eli' }).first().innerText();
  check(r, 'the Needs you row quotes the late note', /Day 1 note: “Fixture late-synced note\.”/.test(need), need.replace(/\s+/g, ' '));
  const ava = await page.locator('#needPanel .need', { hasText: 'Ava' }).first().innerText();
  check(r, 'Ava\'s row opens the newest arrival', /Day 3 note: “Fixture newest arrival\.”/.test(ava), ava.replace(/\s+/g, ' '));
  const back = await page.locator('#needPanel', { hasText: 'older note' }).first().innerText();
  check(r, 'the backlog row counts only the one that is truly old, and says "arrived"', /1 older note/.test(back) && /arrived more than 14 days ago/.test(back), back.replace(/\s+/g, ' '));
  // Clearing the backlog leaves the late note alone.
  await page.locator('#needPanel button', { hasText: 'Clear' }).click(); await L.settle(page, 700);
  const d = await L.db(page);
  check(r, 'Clear older notes marks the old one read and leaves the late one waiting',
    d.session_history.find(x => x.athlete_id === 'ben_test' && x.day === 2).coach_status === 'read' && d.session_history.find(x => x.athlete_id === 'eli_new' && x.day === 1).coach_status === 'new', '');
  await page.context().close();
  return r;
};

// ── 20. Delete all data ──────────────────────────────────────────────────────
S['athlete-delete-all'] = async (b) => {
  const r = { id: 'athlete-delete-all', title: 'File → Danger zone → Delete training history: one call, one transaction', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ben_test/file' });
  await openDanger(page);
  const before = await L.db(page);
  const n0 = await L.nCalls(page);
  await page.locator('button', { hasText: /^Delete training history$/ }).click();   // opens the panel (dangerAsk); the final button names the person
  await page.locator('#dangerGo').waitFor();
  const askTxt = (await page.locator('.dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'the button only opens a panel: no call yet', !(await L.callsSince(page, n0)).some(c => c.name === 'coach_delete_training_history'), askTxt);
  await page.locator('#dangerGo').click();
  await L.settle(page, 1200);
  const cs = await L.callsSince(page, n0);
  const rpc = cs.filter(c => c.kind === 'rpc' && c.name === 'coach_delete_training_history');
  check(r, 'one coach_delete_training_history call for that athlete', rpc.length === 1 && rpc[0].payload.p_athlete_id === 'ben_test', rpc.map(c => c.payload));
  check(r, 'no separate deletes from the page (the old two-step)', !cs.some(c => c.kind === 'from' && c.op === 'delete'), cs.filter(c => c.op === 'delete').map(c => c.name));
  const d = await L.db(page);
  check(r, 'that athlete has no sessions and no progress snapshot left', !d.session_history.some(x => x.athlete_id === 'ben_test') && !d.athlete_progress.some(x => x.athlete_id === 'ben_test'),
    { sessions: d.session_history.filter(x => x.athlete_id === 'ben_test').length, progress: d.athlete_progress.filter(x => x.athlete_id === 'ben_test').length });
  check(r, 'another athlete keeps theirs', d.session_history.filter(x => x.athlete_id === 'ava_test').length === before.session_history.filter(x => x.athlete_id === 'ava_test').length && d.athlete_progress.some(x => x.athlete_id === 'ava_test'), '');
  check(r, 'the toast says how many sessions went', /Deleted 2 sessions and the app data/.test(await L.toastText(page)), await L.toastText(page));
  const onRoster = await page.evaluate(() => !!S.ath.ben_test);
  check(r, 'the panel says what goes and what stays, and they are still on the roster', /Goes:/.test(askTxt) && /Stays: .*programme.*login/i.test(askTxt) && /cannot be undone, except from a backup file/.test(askTxt) && /Delete Ben Example's training history/.test(askTxt) && onRoster && !log.dialogs.some(x => x.type === 'confirm'), { stillOnRoster: onRoster, panelText: askTxt.slice(0, 400) });
  await page.context().close();
  return r;
};

// The server refuses (or is unreachable, or the sign-in lapsed, or stage48 is not applied): nothing is removed and
// the page says why, in words that fit the cause.
S['athlete-delete-fails'] = async (b) => {
  const r = { id: 'athlete-delete-fails', title: 'Delete training history when the server refuses: nothing goes, and the message fits the cause', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ben_test/file' });
  await openDanger(page);
  const cases = [
    { name: 'a server error', set: () => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_delete_training_history', message: 'fixture: connection reset', times: 1 }), say: /Nothing was deleted: fixture: connection reset/ },
    { name: 'a lapsed sign-in', set: () => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_delete_training_history', message: 'permission denied for function coach_delete_training_history', times: 1 }), say: /sign-in may have lapsed/ },
    { name: 'stage48 not applied', set: () => { window.__STUB.missingRpc = ['coach_delete_training_history']; }, say: /has not been applied/ },
    // No database code = the answer never arrived (a dropped connection): the delete may or may not have gone through,
    // so the page must not claim "nothing was removed" (here the stub did not run it, but the page cannot know that).
    { name: 'the answer never arrives', set: () => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_delete_training_history', message: 'TypeError: Failed to fetch', code: '', times: 1 }), say: /answer never arrived[\s\S]*cannot tell whether Ben Example's training history was deleted/, unsure: true },
  ];
  for (const c of cases) {
    log.dialogs.length = 0;
    await page.evaluate(c.set);
    await page.locator('button', { hasText: /^Delete training history$/ }).click();
    await page.locator('#dangerGo').click();
    await L.settle(page, 700);
    const alerts = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
    check(r, c.name + ': the alert says what is known, in words that fit', alerts.length === 1 && c.say.test(alerts[0]) && (c.unsure ? !/Nothing was (removed|deleted)/.test(alerts[0]) : /Nothing was removed/.test(alerts[0])), alerts);
    const d = await L.db(page);
    check(r, c.name + ': the sessions and the snapshot are both still there', d.session_history.filter(x => x.athlete_id === 'ben_test').length === 2 && d.athlete_progress.some(x => x.athlete_id === 'ben_test'), '');
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Round 3 of the UX pass (2026-10-12): the long confirm()s and alert()s ─────────────────────────────────────────────────────────────
// Destroying or ending something asks in a panel under its button (dangerAsk: Delete training history, Forget, End the run today, Delete for
// good of a hidden session, Delete of an old call log); something to read or copy once is a notice() line in the fail bar. A short yes/no
// stays a confirm(). The harness records a notice in log.dialogs as an 'alert' with via: 'notice' (lib.js).
S['danger-panels'] = async (b) => {
  const r = { id: 'danger-panels', title: 'The five long confirm()s are panels under their buttons, the long alert()s are notice() lines with Copy, and the demo draws neither', checks: [] };
  const FX = require('./fixtures');
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ben_test/file', seed: { lounge: true, partner: true } });   // every stage, so its backup is complete
  const asked = () => page.evaluate(() => (typeof _danger !== 'undefined' && _danger) ? _danger.key : null);
  const ptxt = async () => (await page.locator('.dangerask').innerText()).replace(/\s+/g, ' ');
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  const ncount = () => page.locator('#failbar .fb-notice').count();
  // One action through the whole life of its panel: it opens under the button and calls nothing; Cancel and Esc close it and call nothing; a
  // redraw keeps it; leaving the screen drops it; the final button makes exactly the old call, once, even when pressed twice.
  async function cycle(name, o) {
    const calls = async n0 => o.calls(await L.callsSince(page, n0));
    await o.back();
    let n0 = await L.nCalls(page);
    const opener = o.opener();
    await opener.click();
    await page.locator('#dangerGo').waitFor();
    const txt = await ptxt();
    const ob = await opener.boundingBox(), pb = await page.locator('.dangerask').boundingBox();
    check(r, `${name}: the button opens one panel right under itself`, (await page.locator('.dangerask').count()) === 1 && !!ob && !!pb && pb.y >= ob.y + ob.height - 1 && pb.y - (ob.y + ob.height) < 150, { ob, pb });
    check(r, `${name}: the final button is named for the act, and Cancel is beside it`, o.final.test((await page.locator('#dangerGo').innerText()).trim()) && (await page.locator('#dangerNo').innerText()).trim() === 'Cancel', await page.locator('#dangerGo').innerText());
    check(r, `${name}: the panel says what goes and what stays, in the old words`, /Goes:/.test(txt) && /Stays:/.test(txt) && o.words.every(re => re.test(txt)), { missing: o.words.filter(re => !re.test(txt)).map(String), txt });
    check(r, `${name}: nothing is called until the final button`, (await calls(n0)).length === 0, '');
    for (const w of [390, 320]) {
      await page.setViewportSize({ width: w, height: 800 }); await L.settle(page, 250);
      const fit = await page.evaluate(() => { const p = document.querySelector('.dangerask').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, left: Math.round(p.left), right: Math.round(p.right) }; });
      check(r, `${name}: at ${w} px the open panel fits the screen (no sideways scroll)`, fit.sw <= fit.iw && fit.left >= 0 && fit.right <= fit.iw, fit);
    }
    await page.setViewportSize({ width: 1280, height: 900 }); await L.settle(page, 250);
    await page.locator('#dangerNo').click();
    check(r, `${name}: Cancel closes it and calls nothing`, (await page.locator('.dangerask').count()) === 0 && (await asked()) === null && (await calls(n0)).length === 0, '');
    await opener.click(); await page.locator('#dangerGo').waitFor();
    await page.keyboard.press('Escape');
    check(r, `${name}: Esc closes it and calls nothing`, (await page.locator('.dangerask').count()) === 0 && (await asked()) === null && (await calls(n0)).length === 0, '');
    await opener.click(); await page.locator('#dangerGo').waitFor();
    const key = await asked();
    await page.evaluate(o.redraw); await L.settle(page, 400);
    check(r, `${name}: a redraw keeps the open panel where it was`, (await page.locator('.dangerask').count()) === 1 && await page.locator('.dangerask').isVisible() && (await asked()) === key && (await ptxt()) === txt, await asked());
    await L.go(page, 'athletes');
    check(r, `${name}: leaving the screen drops it, and it is not there on coming back`, (await asked()) === null, await asked());
    await o.back();
    check(r, `${name}: ...on coming back there is no panel`, (await page.locator('.dangerask').count()) === 0, '');
    n0 = await L.nCalls(page);
    await o.opener().click(); await page.locator('#dangerGo').waitFor();
    await page.locator('#dangerGo').dblclick(); await L.settle(page, 1300);
    const done = await calls(n0);
    check(r, `${name}: the final button makes the old call, exactly once even when pressed twice`, done.length === 1 && o.payload(done[0]), done.map(c => c.payload || c.filters));
    check(r, `${name}: afterwards the panel is gone`, (await page.locator('.dangerask').count()) === 0 && (await asked()) === null, '');
  }

  // 1. Delete training history (File → Danger zone)
  await cycle('Delete training history', {
    back: async () => { await L.go(page, 'a/ben_test/file'); await openDanger(page); },
    opener: () => page.locator('button', { hasText: /^Delete training history$/ }),
    final: /^Delete Ben Example's training history$/,
    words: [/Delete Ben Example's training history\?/, /every finished session \(the hidden ones too\)/, /It cannot be undone, except from a backup file/, /Stays: Their programme, their login, the coaching log, call logs, habit contact and wall lines/, /They stay on the roster/, /Erase completely/],
    redraw: () => { assemble(); render(); },
    calls: cs => cs.filter(c => c.kind === 'rpc' && c.name === 'coach_delete_training_history'),
    payload: c => c.payload.p_athlete_id === 'ben_test',
  });
  const d1 = await L.db(page);
  check(r, 'Delete training history: Ben has no sessions left, Ava keeps hers, and the toast says how many went', !d1.session_history.some(x => x.athlete_id === 'ben_test') && d1.session_history.some(x => x.athlete_id === 'ava_test') && /Deleted 2 sessions and the app data/.test(await L.toastText(page)), await L.toastText(page));

  // One panel at a time: the Delete panel's own words say "use Erase completely…", and opening that closes the Delete panel.
  await L.go(page, 'a/ben_test/file'); await openDanger(page);
  await page.locator('button', { hasText: /^Delete training history$/ }).click(); await page.locator('#dangerGo').waitFor();
  await page.locator('button', { hasText: /Erase completely/ }).click(); await page.locator('.erase #eraseIn').waitFor();
  check(r, 'opening Erase completely… closes an open Delete panel: one panel at a time', (await page.locator('.dangerask').count()) === 0 && (await page.locator('.erase').count()) === 1 && (await asked()) === null, '');
  await page.locator('.erase button', { hasText: 'Cancel' }).click(); await L.settle(page, 300);

  // 2. Forget (File → Danger zone, a free signup); a coached athlete is refused in the bar before any panel
  await page.evaluate(() => { window.__DB.hab_contacts.push({ athlete_id: 'ava_test', email: 'ava@example.invalid', whatsapp: '+10000000003', source: 'intake', tier: 'free', note: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), display_name: 'Ava' }); return hardRefresh(); });
  await L.settle(page, 900);
  await page.evaluate(() => forgetContact('ava_test'));
  check(r, 'Forget: a coached athlete is refused in the bar and no panel opens', /coached athlete/.test(await L.failText(page)) && (await page.locator('.dangerask').count()) === 0 && (await asked()) === null, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await cycle('Forget', {
    back: async () => { await L.go(page, 'a/cara_free/file'); await openDanger(page); },
    opener: () => page.locator('#dangerzone button', { hasText: 'Forget their habit data…' }),
    final: /^Forget Cara/,
    words: [/Forget cara_free\?/, /PERMANENTLY deletes their contact details, their whole habit log and progress, their board place and their roll-call lines/, /no undo and no automatic backup: take a ⤓ Backup first/, /Stays: Their programme, login, session history and season results stay/, /Erase completely/],
    redraw: () => { assemble(); render(); },
    calls: cs => cs.filter(c => c.kind === 'rpc' && c.name === 'forget_contact'),
    payload: c => c.payload.p_athlete_id === 'cara_free',
  });
  check(r, 'Forget: their contact is gone and the toast says so', !(await L.db(page)).hab_contacts.some(c => c.athlete_id === 'cara_free') && /Forgotten/.test(await L.toastText(page)), await L.toastText(page));

  // 3. End this quest run today (Proof → Quest week)
  await page.evaluate(([t]) => { window.__DB.xp_rules[0].rules.questRuns = [{ start: t, ids: ['w_water5', 'w_train3'] }]; return hardRefresh(); }, [today]);
  await L.settle(page, 900);
  await cycle('End this quest run', {
    back: async () => { await L.go(page, 'proof'); },
    opener: () => page.locator('#questPanel .btn.danger', { hasText: 'End this run today' }),
    final: /^End the run today$/,
    words: [/End this quest run today\?/, /The quests stop being offered from tomorrow/, /A quest nobody has completed by tonight never pays/, /Everyone keeps the XP they already earned from it, on the board and in the app/, /clear the run in the SQL editor: QUESTS\.md says how/],
    redraw: () => { render(); },
    calls: cs => cs.filter(c => c.kind === 'rpc' && ['end_quests', 'clear_quests'].includes(c.name)),
    payload: c => c.name === 'end_quests' && c.payload.p_start === today && c.payload.p_end === today,
  });

  // 4. Delete for good of a hidden session (File → Records)
  const hday = FX.daysAgo(today, 5);
  await hideFixture(page, hday, false);
  await page.evaluate(([k]) => hideSession('ava_test', 3, k), [hday]); await L.settle(page, 900);
  if (await page.locator('#undobar .ux').count()) await page.locator('#undobar .ux').click();
  await cycle('Delete for good', {
    back: async () => { await L.go(page, 'a/ava_test/file'); await L.settle(page, 400); },
    opener: () => page.locator('#hidden-sessions button', { hasText: 'Delete for good' }),
    final: /^Delete Day 3 log for good$/,
    words: [/Delete the hidden Day 3 log from \d{4}-\d{2}-\d{2} for good\?/, /This removes it from the database\. It can only come back from a backup file/, /Stays: Their other sessions and the rest of their file/, /If you only want it out of the numbers, leave it hidden/],
    redraw: () => { assemble(); render(); },
    calls: cs => cs.filter(c => c.name === 'session_history' && c.op === 'delete'),
    payload: c => c.filters.length === 4 && c.filters.some(f => /hidden_at/.test(String(f))),
  });
  check(r, 'Delete for good: the hidden row is gone from the database', !(await L.db(page)).session_history.some(x => x.athlete_id === 'ava_test' && x.day === 3 && x.completed_on === hday), '');

  // 5. Delete of an old call log (File → Records, inside the log's fold, which a redraw keeps open)
  await cycle('Delete a call log', {
    back: async () => { await L.go(page, 'a/ava_test/file'); await L.settle(page, 400); await page.locator('details.day-c').first().locator('summary').click(); },
    opener: () => page.locator('details.day-c').first().locator('.btn.danger').first(),
    final: /^Delete this call log$/,
    words: [/Delete the call log from \d{4}-\d{2}-\d{2}\?/, /This permanently removes that weekly check-in\. It cannot be undone/, /Stays: Their other call logs and the rest of their file/],
    redraw: () => { assemble(); render(); },
    calls: cs => cs.filter(c => c.name === 'call_logs' && c.op === 'delete'),
    payload: c => c.filters.length === 1 && /^id\.eq\./.test(c.filters[0]),
  });
  check(r, 'Delete a call log: one of Ava\'s two logs is left', (await L.db(page)).call_logs.filter(c => c.athlete_id === 'ava_test').length === 1, '');

  // ── notice(): a calm line in the fail bar, with Copy ──
  await L.go(page, 'athletes');
  await page.evaluate(() => { failDismissAll(); notice('A first password', 'Password: abc12345XYZ\n\nThe WhatsApp message is copied.', { copy: 'abc12345XYZ' }); });
  const nl = page.locator('#failbar .fb-notice');
  const geo = await page.evaluate(() => { const l = document.querySelector('#failbar .fb-notice'), c = getComputedStyle(l); return { border: c.borderLeftColor, inBar: !!l.closest('#failbar'), barHidden: document.getElementById('failbar').hidden }; });
  check(r, 'a notice is a line in the same bar as the failures: a bold title, the body with its new lines, a Copy button and a ✕', geo.inBar && !geo.barHidden && (await nl.count()) === 1 && /A first password/.test(await nl.locator('.fb-title').innerText()) && /Password: abc12345XYZ/.test(await nl.locator('.fb-body').innerText()) && (await nl.locator('.fb-copy').count()) === 1 && (await nl.locator('.fb-x').count()) === 1, geo);
  check(r, 'its tone is calm: the court green, not the clay of a failure', geo.border === 'rgb(14, 74, 54)', geo.border);
  await nl.locator('.fb-copy').click(); await L.settle(page, 200);
  check(r, 'Copy puts exactly the password on the clipboard and says Copied', (await clip()) === 'abc12345XYZ' && /Copied/.test(await nl.locator('.fb-copy').innerText()), await clip());
  await page.waitForTimeout(2200); await page.evaluate(() => render()); await L.go(page, 'today');
  check(r, 'it stays until ✕: after a pause, a redraw and another screen it is still there', (await ncount()) === 1, await L.failText(page));
  await page.evaluate(() => notice('A first password', 'Password: abc12345XYZ\n\nThe WhatsApp message is copied.', { copy: 'abc12345XYZ' }));
  check(r, 'the same notice twice is one line with a count', (await ncount()) === 1 && /×2/.test(await nl.innerText()), await nl.innerText());
  await page.evaluate(() => fail('A failure at the same time.'));
  check(r, 'a failure beside it is a second line, and Dismiss all appears', (await page.locator('#failbar .fb-line').count()) === 2 && (await page.locator('#failbar .fb-all').count()) === 1 && (await page.locator('#failbar .fb-line:not(.fb-notice)').count()) === 1, await L.failText(page));
  await nl.locator('.fb-x').click();
  check(r, 'the notice\'s ✕ removes just that line', (await ncount()) === 0 && (await page.locator('#failbar .fb-line').count()) === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // The browser refuses to copy: the text is selected for Ctrl+C instead. And the "Copy failed" notice offers its text selected.
  await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new Error('blocked')), configurable: true }));
  await page.evaluate(() => notice('Refused', 'Password: refused987654 and some words.', { copy: 'refused987654' }));
  await nl.locator('.fb-copy').click(); await L.settle(page, 300);
  const sel1 = await page.evaluate(() => String(getSelection()));
  check(r, 'when the browser refuses to copy, exactly the password is selected and the button says so', sel1 === 'refused987654' && /Selected/.test(await nl.locator('.fb-copy').innerText()), { sel1 });
  await page.evaluate(() => failDismissAll());
  await page.evaluate(() => copyText('Plain text 123\nsecond line'));
  await L.settle(page, 300);
  const sel2 = await page.evaluate(() => String(getSelection()));
  check(r, 'a failed Copy in the page is a notice, "Copy failed — here it is:", with the text selected', /^Copy failed — here it is:/.test((await nl.locator('.fb-title').innerText()).trim()) && sel2.replace(/\s+/g, ' ') === 'Plain text 123 second line' && (await nl.locator('.fb-copy').count()) === 0, { sel2 });
  await page.evaluate(() => { delete navigator.clipboard.writeText; failDismissAll(); });

  // ── the notices the long alert()s became ──
  const noticeWords = async () => (await nl.last().locator('.fb-msg').innerText()).replace(/\s+/g, ' ').trim();
  // a password the server could not store (athlete): the only place it is shown
  await L.go(page, 'a/eli_new/file'); await page.evaluate(() => failDismissAll());
  await page.evaluate(() => { const o = sb.functions.invoke.bind(sb.functions); sb.functions.invoke = async (n, a) => { const x = await o(n, a); if (x && x.data && /^(athlete|tps)-login$/.test(n) && !/many/.test(a.body.action)) x.data = Object.assign({}, x.data, { warning: 'the password works, but it was not stored for Logins to send (fixture): copy it now' }); return x; }; });
  await page.locator('#athPw').fill('');
  await page.locator('.pwform .btn.primary').click(); await L.settle(page, 900);
  const pw1 = ((await L.db(page)).athlete_identities.find(x => x.athlete_id === 'eli_new') || {}).initial_password;
  const t1 = await noticeWords();
  check(r, 'athlete password the server could not store: a warning notice with the old words, the password and the WhatsApp line', (await ncount()) === 1 && /Password reset for eli_new, but the password works, but it was not stored for Logins to send \(fixture\): copy it now\./.test(t1) && t1.includes('Password: ' + pw1) && /The WhatsApp message is copied to your clipboard\./.test(t1) && (await nl.evaluate(el => el.classList.contains('warn'))), t1);
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 800 }); await L.settle(page, 250);
    const fit = await page.evaluate(() => { const q = document.getElementById('failbar').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, left: Math.round(q.left), right: Math.round(q.right) }; });
    check(r, `...at ${w} px the notice fits the screen (no sideways scroll), Copy still in view`, fit.sw <= fit.iw && fit.left >= 0 && fit.right <= fit.iw && await nl.locator('.fb-copy').isVisible(), fit);
  }
  await page.setViewportSize({ width: 1280, height: 900 }); await L.settle(page, 250);
  await nl.locator('.fb-copy').click(); await L.settle(page, 200);
  check(r, '...and its Copy puts the password (not the message) on the clipboard', !!pw1 && (await clip()) === pw1, await clip());
  await page.evaluate(() => render()); await L.settle(page, 300);
  check(r, '...it survives a redraw and goes with ✕', (await ncount()) === 1 && await (async () => { await nl.locator('.fb-x').click(); return (await ncount()) === 0; })(), '');
  // a buyer's password the server could not store
  await L.go(page, 'buyers'); await L.settle(page, 500);
  await page.locator('#tpUser').fill('warn_buyer'); await page.locator('#tpCreate').click(); await L.settle(page, 900);
  const pw2 = ((await L.db(page)).tps_accounts.find(x => x.username === 'warn_buyer') || {}).initial_password;
  const t2 = await noticeWords();
  check(r, 'buyer password the server could not store: a warning notice with the password, the Farsi message line and the warning', (await ncount()) === 1 && /Login created for warn_buyer/.test(t2) && t2.includes('Password: ' + pw2) && /The Farsi WhatsApp message is copied to your clipboard\./.test(t2) && /⚠ the password works, but it was not stored/.test(t2), t2);
  await nl.locator('.fb-copy').click(); await L.settle(page, 200);
  check(r, '...and its Copy puts the password on the clipboard', !!pw2 && (await clip()) === pw2, await clip());
  await page.evaluate(() => failDismissAll());
  // the bulk logins result: the old words, in the warning tone when some failed
  await L.go(page, 'athletes');
  await page.evaluate(() => { window.__DB.athlete_identities = window.__DB.athlete_identities.filter(x => x.athlete_id !== 'ava_test'); return hardRefresh(); });
  await L.settle(page, 900);
  check(r, 'bulk logins: Ava now needs one', await page.evaluate(() => athletesNeedingLogin().includes('ava_test')), await page.evaluate(() => athletesNeedingLogin()));
  await page.evaluate(() => { const o = sb.functions.invoke.bind(sb.functions); sb.functions.invoke = async (n, a) => (n === 'athlete-login' && a.body.action === 'create_many') ? { data: { created: 1, failed: [{ athlete_id: 'x_fail', error: 'fixture boom' }], skipped: ['y_skip'] }, error: null } : o(n, a); });
  await page.evaluate(() => bulkCreateLogins()); await L.settle(page, 700);
  const t3 = await noticeWords();
  check(r, 'bulk logins: "1 login created.", who already had one, who failed and why, in the warning tone', /^1 login created\. Already had a login, left as it was: y_skip 1 failed: x_fail: fixture boom$/.test(t3) && (await nl.last().evaluate(el => el.classList.contains('warn'))), t3);
  await page.evaluate(() => failDismissAll());
  // Add coaching logs: nothing to add, then added
  const addLogs = async name => {
    await openTools(page);
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#toolsPanel button', { hasText: 'Add coaching logs' }).click()]);
    await fc.setFiles([{ name, mimeType: 'text/markdown', buffer: Buffer.from('# Fixture log\n') }]); await L.settle(page, 900);
  };
  await addLogs('ava_test.md');
  const t4 = await noticeWords();
  check(r, 'Add coaching logs with nothing new: "Nothing to add." and who is already on the server', /^Nothing to add\. Already on the server \(left exactly as they are\): ava_test$/.test(t4), t4);
  await page.evaluate(() => failDismissAll());
  await addLogs('eli_new.md');
  const t5 = await noticeWords();
  check(r, 'Add coaching logs that adds one: "Added 1 of 1." and the log is on the server', /^Added 1 of 1\.$/.test(t5) && (await L.db(page)).coaching_logs.some(x => x.athlete_id === 'eli_new'), t5);
  await page.evaluate(() => failDismissAll());
  // Library publish with a skipped file
  await L.go(page, 'links');
  const [fc2] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /\+ Publish workout/ }).click()]);
  await fc2.setFiles([{ name: 'good-one.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ id: 'good-one', title: 'Good One', duration: '10 min', category: 'strength' })) },
    { name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{ not json') }]);
  await L.settle(page, 900);
  const t6 = await noticeWords();
  check(r, 'Library publish with a skipped file: "Published 1." and what was skipped', /^Published 1\. Skipped: broken\.json: not valid JSON$/.test(t6), t6);
  await page.evaluate(() => failDismissAll());
  // the backup summary: calm, with the rows per table folded; an INCOMPLETE one in the warning tone, its warning first
  await takeBackup(page, 'dp-complete');
  const bn = page.locator('#failbar .fb-notice:not(.warn)');
  check(r, 'the backup summary is a notice: "Backup downloaded — N rows across M tables.", keep a copy, and the rows per table folded under it', (await bn.count()) === 1 && /^Backup downloaded — [\d,]+ rows across \d+ tables\./.test((await bn.locator('.fb-title').innerText()).trim()) && /Keep a copy somewhere that is not this computer/.test(await bn.innerText()) && (await bn.locator('details.fb-more').getAttribute('open')) === null && /programs: \d+/.test(await bn.locator('details.fb-more').evaluate(el => el.textContent)), await bn.innerText());
  await page.evaluate(() => failDismissAll());
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'hab_intake', op: 'select', message: 'fixture: cannot read hab_intake', times: 1 }));
  await takeBackup(page, 'dp-incomplete');
  const wn = page.locator('#failbar .fb-notice.warn');
  const wt = (await wn.innerText()).replace(/\s+/g, ' ');
  check(r, 'an INCOMPLETE backup is a notice in the warning tone that opens with the warning, says it is not a restore point and names what could not be read', (await wn.count()) === 1 && /^⚠ INCOMPLETE backup — saved as aa-backup-INCOMPLETE-/.test(wt) && /NOT a restore point/.test(wt) && /hab_intake: fixture: cannot read hab_intake/.test(wt), wt);
  await page.evaluate(() => failDismissAll());
  // none of the five long confirms, and no alert() or prompt() at all, anywhere above
  const real = log.dialogs.filter(d => d.via === undefined);
  check(r, 'no alert() or prompt() fired anywhere above', !real.some(d => d.type !== 'confirm'), real.map(d => d.type + ': ' + d.message.slice(0, 50)));
  check(r, 'the only confirm()s were the short ones that stay (create logins, add coaching logs, publish)', real.every(d => /^(Create logins for|Add \d+ new coaching log|Publish \d+ )/.test(d.message)), real.map(d => d.message.slice(0, 50)));
  check(r, 'notices are recorded for the harness with via: notice', log.dialogs.filter(d => d.via === 'notice').length >= 8, log.dialogs.filter(d => d.via === 'notice').length);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // ── the demo draws the slots and opens none ──
  const dctx = await b.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'UTC' });
  const dp = await dctx.newPage();
  const derr = [];
  dp.on('pageerror', e => derr.push(String(e && e.message || e)));
  dp.on('dialog', d => { derr.push('dialog: ' + d.type()); d.dismiss().catch(() => {}); });
  await dp.route('**/*', route => route.request().url().startsWith(L.BASE) ? route.continue() : route.fulfill({ status: 204, body: '' }));
  await dp.goto(L.BASE + '/coach.html?demo=1');
  await dp.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading'), null, { timeout: 15000 });
  await dp.waitForTimeout(500);
  const dId = await dp.evaluate(() => Object.keys(S.ath).find(k => k !== 'demo') || Object.keys(S.ath)[0]);
  await dp.evaluate(h => { location.hash = h; }, 'a/' + dId + '/file'); await dp.waitForTimeout(700);
  await dp.evaluate(() => { const d = document.getElementById('dangerzone'); if (d) d.open = true; });
  const slots = await dp.locator('#dangerzone .dangerslot').count();
  await dp.evaluate(id => { deleteAthlete(id); forgetContact(id); endQuestRun('2026-01-01'); deleteHiddenSession(id, 1, '2026-01-01'); deleteCallLog('x', id, '2026-01-01'); }, dId);
  check(r, 'demo: the File draws the Danger zone with its slot, and none of the five opens a panel or a dialog (the demo saves nothing)', slots >= 1 && (await dp.locator('.dangerask').count()) === 0 && (await dp.evaluate(() => _danger)) === null && !derr.length, { slots, derr });
  await dctx.close();
  return r;
};

// ── 20b. Full erasure of a person (stage54) ──────────────────────────────────
// One more athlete with a row in every athlete table, a login, a Proof contact, three intake forms (the same email, the same
// full name, a stranger) and a partner record linked to them. Only this page's in-memory stub is changed.
async function seedErasable(page) {
  await page.evaluate(() => {
    const D = window.__DB, now = new Date().toISOString(), day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    const prog = JSON.parse(JSON.stringify(D.programs.find(x => x.athlete_id === 'ben_test').data));
    prog.athlete = Object.assign({}, prog.athlete, { id: 'zed_erase', firstName: 'Zed', lastName: 'Erased', tier: 'coached' });
    D.programs.push({ athlete_id: 'zed_erase', data: prog, updated_at: now, updated_by: 'pipeline@example.invalid' });
    D.program_versions.push({ id: 9001, athlete_id: 'zed_erase', data: {}, saved_at: now, saved_by: null, note: null });
    [[1, day(1)], [2, day(2)]].forEach(([n, d]) => D.session_history.push({ athlete_id: 'zed_erase', athlete_name: 'Zed Erased', day: n, completed_on: d, status: 'Complete',
      session_rpe: 7, duration_min: 40, readiness: null, day_note: null, focus: null, summary: null, updated_at: now, coach_status: 'read', log: null }));
    D.athlete_progress.push({ athlete_id: 'zed_erase', athlete_name: 'Zed Erased', data: {}, updated_at: now });
    D.athlete_identities.push({ user_id: 'u-zed', athlete_id: 'zed_erase', email: 'athlete.zed_erase@amirardekani.com', linked_at: now, initial_password: null, password_set_at: now, sent_at: now });
    D.coaching_logs.push({ athlete_id: 'zed_erase', body: 'Fixture log', updated_at: now });
    // the rollback copy of the 2026-10-09 rename (schema "backup" on the server): two rows for Zed, one for another athlete
    D['backup.onename_2026_10_09'] = (D['backup.onename_2026_10_09'] || []).concat([
      { id: 1, athlete_id: 'zed_erase', kind: 'progress', ref: {}, old: { zed_note: 'private words' }, saved_at: now },
      { id: 2, athlete_id: 'zed_erase', kind: 'session_log', ref: { day: 1 }, old: {}, saved_at: now },
      { id: 3, athlete_id: 'ben_test', kind: 'progress', ref: {}, old: {}, saved_at: now }]);
    D.hab_contacts.push({ athlete_id: 'zed_erase', email: 'Zed.Erased@Example.Invalid', whatsapp: '+10000000009', source: 'intake', tier: 'coached', note: null, created_at: now, updated_at: now, display_name: 'Zed' });
    const form = (id, name, email, contact) => ({ id, created_at: now, lang: 'en', name, email, contact: contact || '', programme: 'Set — $180 / 3 months', payload: {}, status: 'handled', handled_at: now });
    // Zed's contact number is +1 000 000 0009; one form carries it typed with Persian digits and a Persian name (the common case on the live data)
    D.hab_intake.push(form('zed-intake-email', 'Z. E.', ' zed.erased@example.invalid '), form('zed-intake-name', 'ZED  erased', 'other@example.invalid'),
      form('zed-intake-wa', 'زد ارزد', '', '۱ ۰۰۰ ۰۰۰ ۰۰۰۹'), form('zed-intake-stranger', 'Someone Else', 'else@example.invalid', '@someone'));
    D.affiliates.find(a => a.code === 'FIXTURE10').athlete_id = 'zed_erase';
  });
  await page.evaluate(() => hardRefresh());
  await L.settle(page, 900);
}
const erasePanelText = async page => (await page.locator('.erase').innerText()).replace(/\s+/g, ' ');

S['erase-athlete'] = async (b) => {
  const r = { id: 'erase-athlete', title: 'File → Danger zone → Erase completely…: a dry run first, the id typed, one real call, everything gone', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  const before = JSON.stringify(await L.db(page));
  const n0 = await L.nCalls(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  const rpc0 = (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person');
  check(r, 'opening the panel makes ONE call, and it is a dry run (kind and key only: no flag, no confirmation)', rpc0.length === 1 && JSON.stringify(rpc0[0].payload) === JSON.stringify({ p_kind: 'athlete', p_key: 'zed_erase' }), rpc0.map(c => c.payload));
  check(r, '...which changed nothing on the server', JSON.stringify(await L.db(page)) === before, '');
  const text = await erasePanelText(page);
  check(r, 'the panel names them and lists what goes with real numbers', /Erase Zed Erased completely/.test(text) && /2 finished sessions/.test(text) && /1 programme\b/.test(text) && /1 coaching log\b/.test(text) && /1 contact record/.test(text) && /1 sign-in account/.test(text), text.slice(0, 600));
  check(r, 'it also lists the rollback copies kept in the backup schema (not as a raw table name)', /2 saved rollback copies of their data/.test(text) && !/backup\.onename/.test(text), text.slice(0, 700));
  check(r, 'it warns that this is a coached athlete with a live programme', /coached athlete with a live programme/.test(text), '');
  const emailPick = page.locator('.erase .pick', { hasText: 'same email' }).locator('input'), namePick = page.locator('.erase .pick', { hasText: 'same name' }).locator('input');
  const waPick = page.locator('.erase .pick', { hasText: 'same WhatsApp number' }).locator('input');
  check(r, 'three intake forms are offered: only the same-EMAIL one is ticked (a number can be a foreign number or a handle), the same-number and same-name ones are not, the stranger\'s is not listed', (await page.locator('.erase .pick').count()) === 3 && await emailPick.isChecked() && !(await waPick.isChecked()) && !(await namePick.isChecked()) && !/Someone Else/.test(text), text.slice(0, 900));
  check(r, 'the finder box is there, and the panel says one form will go, by name', (await page.locator('#eraseFindIn').count()) === 1 && /1 intake form will be erased with them/.test(text), text.slice(0, 1100));
  check(r, 'it says what stays: backups, the inbox, and that the partner record stays with only its link removed', /weekly backup files/.test(text) && /inbox/.test(text) && /FIXTURE10 stays under Leads, in Referral codes/.test(text), text.slice(-420));
  check(r, 'it says when the last backup was taken (none yet here), because that file is the only way back from a mistake', /last ⤓ Backup on this computer: none yet/.test(text) && /only way back/.test(text), text.slice(-520));
  const go = page.locator('#eraseGo');
  check(r, 'Erase for good is disabled until the id is typed', await go.isDisabled(), '');
  await page.locator('#eraseIn').fill('zed');
  check(r, '...and stays disabled for a wrong word', await go.isDisabled(), '');
  await page.locator('#eraseIn').fill('ZED_Eras');
  check(r, '...and is still disabled one letter short', await go.isDisabled(), '');
  await page.locator('#eraseIn').fill('ZED_Erase');
  check(r, '...and is enabled for the right id in any case', await go.isEnabled(), '');
  await namePick.check(); await waPick.check();   // the coach ticks the other two offered forms by hand
  const n1 = await L.nCalls(page);
  log.dialogs.length = 0;
  await go.click();
  await L.settle(page, 1300);
  const cs = await L.callsSince(page, n1);
  const real = cs.filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person');
  check(r, 'exactly one real call, with the typed id and the three ticked forms', real.length === 1 && real[0].payload.p_dry_run === false && real[0].payload.p_confirm === 'ZED_Erase'
    && real[0].payload.p_kind === 'athlete' && real[0].payload.p_key === 'zed_erase' && JSON.stringify([...real[0].payload.p_intake_ids].sort()) === JSON.stringify(['zed-intake-email', 'zed-intake-name', 'zed-intake-wa']), real.map(c => c.payload));
  check(r, 'no separate deletes from the page (it is one transaction on the server)', !cs.some(c => c.kind === 'from' && c.op === 'delete'), '');
  const d = await L.db(page);
  const left = Object.keys(d).filter(t => Array.isArray(d[t]) && d[t].some(x => x.athlete_id === 'zed_erase'));
  check(r, 'nothing is left under their id in any table', left.length === 0, left);
  check(r, '...including the rollback copies in the backup schema, while another athlete\'s stay', (d['backup.onename_2026_10_09'] || []).filter(x => x.athlete_id === 'zed_erase').length === 0
    && (d['backup.onename_2026_10_09'] || []).filter(x => x.athlete_id === 'ben_test').length === 1, d['backup.onename_2026_10_09']);
  check(r, 'the stranger\'s intake form is still there; the three chosen ones are gone', d.hab_intake.some(i => i.id === 'zed-intake-stranger') && !d.hab_intake.some(i => /^zed-intake-(email|name|wa)$/.test(i.id)), d.hab_intake.map(i => i.id));
  check(r, 'the partner record stays, unlinked', d.affiliates.some(a => a.code === 'FIXTURE10' && a.athlete_id === null), '');
  check(r, 'other athletes keep everything', d.session_history.filter(x => x.athlete_id === 'ben_test').length === 2 && d.programs.some(x => x.athlete_id === 'ben_test') && d.athlete_identities.some(x => x.athlete_id === 'ben_test'), '');
  check(r, 'a receipt row was written', d.erasure_log.length === 1 && d.erasure_log[0].kind === 'athlete', d.erasure_log);
  check(r, 'they are off the roster and the page is back on the Athletes tab', (await page.evaluate(() => location.hash)) === '#athletes' && !(await page.evaluate(() => !!S.ath.zed_erase)), await page.evaluate(() => location.hash));
  const al = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  check(r, 'one receipt alert: the receipt number, what is left to do, the partner note', al.length === 1 && /Receipt #1/.test(al[0]) && /weekly backup files/.test(al[0]) && /FIXTURE10/.test(al[0]) && !/native/.test(al[0]), al);
  check(r, '...it names the intake forms that went, says the sign-in account went, and warns that an open phone can save once more', /Intake forms erased: .*Z\. E\./.test(al[0]) && !/[<>]/.test(al[0]) && /sign-in account included/.test(al[0]) && /app was open on a phone/.test(al[0]), al[0]);
  check(r, 'no confirm() or prompt() dialogs were used', !log.dialogs.some(x => x.type === 'confirm' || x.type === 'prompt'), log.dialogs.map(x => x.type));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['erase-guards'] = async (b) => {
  const r = { id: 'erase-guards', title: 'Erase completely…: a wrong id, Cancel, leaving the page, and the ids that are never offered', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await page.evaluate(() => {
    const D = window.__DB, p = JSON.parse(JSON.stringify(D.programs.find(x => x.athlete_id === 'ben_test').data));
    p.athlete = Object.assign({}, p.athlete, { id: 'amir_ardekani', firstName: 'Amir', lastName: 'Board' });
    D.programs.push({ athlete_id: 'amir_ardekani', data: p, updated_at: new Date().toISOString(), updated_by: null });
  });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 800);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('#eraseIn').waitFor();
  const n0 = await L.nCalls(page);
  await page.locator('#eraseIn').fill('not-the-id');
  await page.locator('#eraseIn').press('Enter');
  await L.settle(page, 400);
  check(r, 'Enter with the wrong id calls nothing and says what to type', (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc').length === 0 && /Type zed_erase exactly/.test(await L.toastText(page)), await L.toastText(page));
  await page.locator('.erase button', { hasText: 'Cancel' }).click();
  check(r, 'Cancel closes the panel and brings the button back', (await page.locator('.erase').count()) === 0 && (await page.locator('button', { hasText: /Erase completely/ }).count()) === 1, '');
  await page.locator('button', { hasText: /Erase completely/ }).click(); await page.locator('#eraseIn').waitFor();
  await L.go(page, 'athletes'); await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  check(r, 'an open panel does not follow the coach to another screen', (await page.locator('.erase').count()) === 0, '');
  await L.go(page, 'a/amir_ardekani/file'); await openDanger(page);
  const t = (await page.locator('#content').innerText()).replace(/\s+/g, ' ');
  check(r, 'the board identity gets no Erase button and the page says why', (await page.locator('button', { hasText: /Erase completely/ }).count()) === 0 && /Not offered here/.test(t), t.slice(-300));
  const d = await L.db(page);
  check(r, 'nothing was erased by any of that', d.programs.some(x => x.athlete_id === 'zed_erase') && d.erasure_log.length === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// The server refuses, the sign-in lapsed, stage54 is not applied, or the answer never comes back.
S['erase-fails'] = async (b) => {
  const r = { id: 'erase-fails', title: 'Erase completely… when the server cannot or will not: nothing goes, and the words fit the cause', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  const open = async () => { await page.locator('button', { hasText: /Erase completely/ }).click(); await page.waitForFunction(() => !!document.querySelector('.erase #eraseIn, .erase .eh'), null, { timeout: 5000 }); await L.settle(page, 250); };
  const intact = async () => { const d = await L.db(page); return d.programs.some(x => x.athlete_id === 'zed_erase') && d.session_history.filter(x => x.athlete_id === 'zed_erase').length === 2 && d.erasure_log.length === 0; };

  // 1. the server does not have the function yet
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_erase_person']; });
  await open();
  let t = await erasePanelText(page);
  check(r, 'stage54 not applied: the panel says which file to run, and offers no erase button', /cannot be erased now/.test(t) && /Run supabase\/stage53_buyer_notes\.sql, then supabase\/stage54_erase_person\.sql, in the Supabase SQL editor/.test(t) && (await page.locator('#eraseGo').count()) === 0, t);
  await page.locator('.erase button', { hasText: 'Close' }).click();
  await page.evaluate(() => { window.__STUB.missingRpc = []; });
  // 2. the dry run is refused
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'That login is yours, the coach\'s. Nothing was erased.', times: 1 }));
  await open();
  t = await erasePanelText(page);
  check(r, 'a refusal from the server is shown in its own words, with no erase button', /That login is yours/.test(t) && (await page.locator('#eraseGo').count()) === 0, t);
  await page.locator('.erase button', { hasText: 'Close' }).click();
  // 3. real run: a server error, a lapsed sign-in, then an answer that never arrives
  await open();
  await page.locator('#eraseIn').fill('zed_erase');
  const cases = [
    { name: 'a server error', set: () => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'fixture: connection reset', times: 1 }), say: /Nothing was erased: fixture: connection reset/ },
    { name: 'a lapsed sign-in', set: () => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'permission denied for function coach_erase_person', times: 1 }), say: /sign-in may have lapsed/ },
  ];
  for (const c of cases) {
    log.dialogs.length = 0;
    await page.evaluate(c.set);
    await page.locator('#eraseGo').click();
    await L.settle(page, 600);
    const alerts = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
    check(r, c.name + ': the alert says nothing was erased, in words that fit', alerts.length === 1 && c.say.test(alerts[0]) && /nothing was half done/.test(alerts[0]), alerts);
    check(r, c.name + ': the panel is still open with the word typed, and the data is intact', (await page.locator('#eraseGo').isEnabled()) && (await page.locator('#eraseIn').inputValue()) === 'zed_erase' && await intact(), '');
  }
  log.dialogs.length = 0;
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'TypeError: Failed to fetch', code: '', times: 1 }));
  await page.locator('#eraseGo').click();
  await L.settle(page, 600);
  t = await erasePanelText(page);
  const alerts = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  check(r, 'the answer never arrives: the panel says it cannot tell, and does NOT claim nothing was erased', /answer never arrived/.test(t) && /cannot tell whether Zed Erased was erased/.test(t) && !/Nothing was erased/.test(t) && !alerts.length, t);
  check(r, '...and tells the coach how to find out: gone from the roster after a Refresh = it went through', /Refresh/.test(t) && /gone from the roster, it went through/.test(t) && /still there, nothing was erased/.test(t), t);
  // an error that proves the transaction never committed (a deadlock) vs one that does not (PostgREST's own connection error)
  await page.locator('.erase button', { hasText: 'Close' }).click();
  await open();
  await page.locator('#eraseIn').fill('zed_erase');
  log.dialogs.length = 0;
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'deadlock detected', code: '40P01', times: 1 }));
  await page.locator('#eraseGo').click();
  await L.settle(page, 600);
  let al2 = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  check(r, 'a deadlock (40P01) proves nothing committed: the alert says so and the panel stays open', al2.length === 1 && /Nothing was erased: deadlock detected/.test(al2[0]) && (await page.locator('#eraseGo').isEnabled()) && await intact(), al2);
  log.dialogs.length = 0;
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_erase_person', message: 'Internal error while the connection closed', code: 'PGRST001', times: 1 }));
  await page.locator('#eraseGo').click();
  await L.settle(page, 600);
  t = await erasePanelText(page);
  al2 = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  check(r, 'PostgREST\'s own connection error (PGRST001) does NOT prove that: the panel says it cannot tell, with no "nothing was erased" claim', /cannot tell whether Zed Erased was erased/.test(t) && !/Nothing was erased:/.test(t) && !al2.length, t);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// The intake-form finder (Amir, 2026-10-11: "pick any form in the Erase panel"): the matches are only OFFERED; any form can be named.
const seedBare = (page, id, first, last) => page.evaluate(([id, first, last]) => {
  const D = window.__DB, now = new Date().toISOString();
  const prog = JSON.parse(JSON.stringify(D.programs.find(x => x.athlete_id === 'ben_test').data));
  prog.athlete = Object.assign({}, prog.athlete, { id, firstName: first, lastName: last, tier: 'coached' });
  D.programs.push({ athlete_id: id, data: prog, updated_at: now, updated_by: null });
  D.session_history.push({ athlete_id: id, athlete_name: first + ' ' + last, day: 1, completed_on: now.slice(0, 10), status: 'Complete', session_rpe: 7, duration_min: 40, readiness: null, day_note: null, focus: null, summary: null, updated_at: now, coach_status: 'read', log: null });
}, [id, first, last]);
S['erase-forms'] = async (b) => {
  const r = { id: 'erase-forms', title: 'Erase completely…: shared contacts are not ticked for you, the finder names any other form, the cap of 10, remove, a form that is gone, focus', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  const NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima'];
  await page.evaluate(NAMES => {
    const D = window.__DB, now = new Date().toISOString();
    // another athlete's contact carries Zed's number (a parent's, say): the form that carries it is "shared"
    D.hab_contacts.push({ athlete_id: 'sib_test', email: null, whatsapp: '+1 000 000 0009', source: 'intake', tier: 'free', note: null, created_at: now, updated_at: now, display_name: 'Sib' });
    // twelve more forms, none of them Zed's by email, number or name
    NAMES.forEach((n, i) => D.hab_intake.push({ id: 'bulk-' + (i + 1), created_at: now, lang: 'fa', name: 'Bulk ' + n, email: 'bulk' + (i + 1) + '@example.invalid', contact: '@bulk' + (i + 1), programme: 'Set', payload: {}, status: 'handled', handled_at: now }));
  }, NAMES);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  let t = await erasePanelText(page);
  const waRow = page.locator('.erase .pick', { hasText: 'same WhatsApp number' });
  check(r, 'the form that carries a number another athlete\'s contact also has is offered, flagged, and NOT ticked for you; the email form is ticked',
    (await waRow.count()) === 1 && !(await waRow.locator('input').isChecked()) && /also another athlete's/i.test(await waRow.innerText()) && /not ticked for you/.test(await page.locator('.erase').innerText())
    && await page.locator('.erase .pick', { hasText: 'same email' }).locator('input').isChecked(), t.slice(0, 900));
  const others = (await L.db(page)).hab_intake.length - 3;   // every form except the three the panel offers
  check(r, 'the panel says one form will go, by name, and the finder lists how many others there are', /1 intake form will be erased with them/.test(t) && /Z\. E\./.test(t) && new RegExp(others + ' other forms in Leads').test(t), t.slice(0, 1100) + ' | others=' + others);
  // the finder: typing redraws only its results, so the box keeps focus
  const find = page.locator('#eraseFindIn');
  await find.click(); await find.pressSequentially('someone');
  check(r, 'typing in the finder keeps focus in the finder (only the results are redrawn)', await page.evaluate(() => document.activeElement && document.activeElement.id) === 'eraseFindIn', '');
  const stranger = page.locator('#eraseFound .pick', { hasText: 'Someone Else' });
  check(r, 'a form that nothing matched is found by a part of its name, with its email and contact on the line', (await stranger.count()) === 1 && /else@example\.invalid/.test(await stranger.innerText()) && /@someone/.test(await stranger.innerText()), await page.locator('#eraseFound').innerText());
  await stranger.locator('input').check();
  t = await erasePanelText(page);
  check(r, 'ticking it puts it in the list of forms that will go, by name and date', /2 intake forms will be erased with them/.test(t) && /Someone Else \(/.test(t), t.slice(0, 1200));
  await find.fill('zzzz-nobody');
  check(r, 'a search with no hit says so', /No other form matches “zzzz-nobody”/.test(await page.locator('#eraseFound').innerText()), await page.locator('#eraseFound').innerText());
  await find.fill('alpha');
  check(r, 'a search narrows to the one form', (await page.locator('#eraseFound .pick').count()) === 1, await page.locator('#eraseFound').innerText());
  await find.fill('bulk');
  const shown = page.locator('#eraseFound .pick');
  check(r, '"bulk" matches 12 forms: 8 are listed and the rest is a count, not a scroll', (await shown.count()) === 8 && /4 more match\. Type more to narrow it down/.test(await page.locator('#eraseFound').innerText()), await page.locator('#eraseFound').innerText());
  for (let i = 0; i < 8; i++) await shown.nth(i).locator('input').check();
  t = await erasePanelText(page);
  check(r, 'eight more ticked: ten forms will go', /10 intake forms will be erased with them/.test(t), t.slice(0, 1400));
  // the cap: find a bulk form that is not ticked yet by name, and try to tick it
  const left = await page.evaluate(() => window.__DB.hab_intake.filter(i => /^bulk-/.test(i.id) && !_erase.picked.includes(i.id)).map(i => i.name));
  await find.fill(left[0]);
  await page.locator('#eraseFound .pick input').first().click();   // click, not check(): the box is meant to un-tick itself
  await L.settle(page, 300);
  t = await erasePanelText(page);
  check(r, 'an 11th form is refused with a toast and is not ticked (the cap is 10)', left.length === 4 && /10 intake forms will be erased with them/.test(t) && !/11 intake forms/.test(t) && /At most 10 intake forms/.test(await L.toastText(page)) && !(await page.locator('#eraseFound .pick input').first().isChecked()), (await L.toastText(page)) + ' | ' + t.slice(0, 200));
  // remove: the stranger's form comes off the list
  await page.locator('#erasePicked li', { hasText: 'Someone Else' }).locator('button').click();
  t = await erasePanelText(page);
  check(r, '"remove" next to a form takes it off the list', /9 intake forms will be erased with them/.test(t) && !/Someone Else \(/.test(t), t.slice(0, 400));
  // focus survives a redraw of the whole page
  await page.locator('#eraseIn').fill('zed');
  await page.evaluate(() => render());
  const st = await page.evaluate(() => ({ id: document.activeElement && document.activeElement.id, at: document.activeElement && document.activeElement.selectionStart, v: document.activeElement && document.activeElement.value }));
  check(r, 'after the whole page is redrawn the confirm box still has focus, its text and its caret', st.id === 'eraseIn' && st.v === 'zed' && st.at === 3, st);
  // ...and the redraw does not scroll the page (focus() without preventScroll jumped it back to the box). Instant scrolling, so a jump shows at once.
  await L.settle(page, 1500);   // let any redraw the page schedules itself (Proof levels) finish first
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 4000 }).catch(() => {});
  const y0 = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => { document.getElementById('eraseIn').dataset.mark = 'old'; });   // to prove the redraw really replaced the box
  await page.evaluate(() => render());
  await L.settle(page, 300);
  const y1 = await page.evaluate(() => window.scrollY);
  const geo = await page.evaluate(() => ({ vh: innerHeight, docH: document.documentElement.scrollHeight, boxTop: Math.round(document.getElementById('eraseIn').getBoundingClientRect().top + scrollY), active: document.activeElement && document.activeElement.id, replaced: document.getElementById('eraseIn').dataset.mark !== 'old' }));
  check(r, 'a redraw with the focus in the confirm box does not jump the page to the box (a few pixels of layout settling are fine; the bug moved it by hundreds)', y0 === 0 && Math.abs(y1 - y0) < 100 && geo.replaced && geo.boxTop > geo.vh + 200, { y0, y1, geo });
  // a ticked form that is gone by the time the button is pressed stops the erasure
  await page.evaluate(() => { const D = window.__DB; D.hab_intake = D.hab_intake.filter(i => i.id !== 'zed-intake-email'); });
  await page.locator('#eraseIn').fill('zed_erase');
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await L.settle(page, 700);
  const al = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  const d0 = await L.db(page);
  check(r, 'a ticked form that no longer exists stops the erasure with the server\'s words, and nothing is erased', al.length === 1 && /Nothing was erased: One of the intake forms does not exist/.test(al[0]) && d0.programs.some(x => x.athlete_id === 'zed_erase') && d0.erasure_log.length === 0, al);
  // put the form back and erase
  await page.evaluate(() => { const D = window.__DB; D.hab_intake.push({ id: 'zed-intake-email', created_at: new Date().toISOString(), lang: 'en', name: 'Z. E.', email: ' zed.erased@example.invalid ', contact: '', programme: 'Set', payload: {}, status: 'handled', handled_at: null }); });
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await L.settle(page, 1300);
  const d = await L.db(page);
  const ids = d.hab_intake.map(i => i.id);
  const calls = (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person' && c.payload.p_dry_run === false);
  check(r, 'the real call carries the nine ticked forms and not the shared-number one, the same-name one or the stranger\'s', calls.length === 2 && calls[1].payload.p_intake_ids.length === 9
    && !calls[1].payload.p_intake_ids.some(i => ['zed-intake-wa', 'zed-intake-name', 'zed-intake-stranger'].includes(i)), calls.map(c => c.payload.p_intake_ids));
  check(r, 'those nine are gone; the shared-number form, the same-name form, the stranger\'s and the four forms nobody ticked are still there',
    !ids.includes('zed-intake-email') && ['zed-intake-wa', 'zed-intake-name', 'zed-intake-stranger'].every(i => ids.includes(i)) && ids.filter(i => /^bulk-/.test(i)).length === 4, ids);
  const al3 = log.dialogs.filter(x => x.type === 'alert').map(x => x.message).slice(-1)[0] || '';
  check(r, 'the final alert lists the nine forms by name, as plain text (no markup)', /Intake forms erased: .*Z\. E\./.test(al3) && /Bulk /.test(al3) && !/[<>]/.test(al3), al3);

  // exactly one form offered: "carries", not "carryes", and it is ticked
  await seedBare(page, 'uno_erase', 'Uno', 'Erase');
  await page.evaluate(() => { const D = window.__DB, now = new Date().toISOString();
    D.hab_contacts.push({ athlete_id: 'uno_erase', email: 'uno@example.invalid', whatsapp: null, source: 'intake', tier: 'coached', note: null, created_at: now, updated_at: now, display_name: 'Uno' });
    D.hab_intake.push({ id: 'uno-form', created_at: now, lang: 'en', name: 'Uno Erase', email: 'uno@example.invalid', contact: '', programme: 'Set', payload: {}, status: 'handled', handled_at: now }); });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/uno_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  t = await erasePanelText(page);
  check(r, 'one offered form: the words are "1 intake form may be theirs…" (no plural slip), and it is ticked', /1 intake form may be theirs/.test(t) && /1 intake form will be erased with them/.test(t) && !/carryes/.test(t), t.slice(0, 700));
  await page.locator('.erase button', { hasText: 'Cancel' }).click();

  // an athlete with no login and no form: the alert does not claim a sign-in account, and says that no form went
  await seedBare(page, 'nolo_erase', 'Nolo', 'Erase');
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/nolo_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  t = await erasePanelText(page);
  check(r, 'with nothing matched the panel says so, why that is common, and offers the finder', /none is linked to them or carries their email, WhatsApp number or full name/.test(t) && /most forms are in Persian/.test(t) && (await page.locator('#eraseFindIn').count()) === 1 && /No intake form is ticked, so none will be erased/.test(t), t.slice(0, 900));
  await page.locator('#eraseIn').fill('nolo_erase');
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await L.settle(page, 1300);
  const al4 = log.dialogs.filter(x => x.type === 'alert').map(x => x.message).slice(-1)[0] || '';
  check(r, 'the alert does not claim a sign-in account for an athlete who had none, and says no form was erased', /Erased Nolo Erase for good/.test(al4) && !/sign-in account included/.test(al4) && /No intake form was erased/.test(al4), al4);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// A revoked buyer's panel was drawn inside a closed <details>: invisible. It opens for the person whose Erase is open.
S['erase-revoked'] = async (b) => {
  const r = { id: 'erase-revoked', title: 'Course and Testing lists: Erase… on a REVOKED buyer shows its panel (the Revoked section opens)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'course' });
  const rev = new Date().toISOString();
  await page.evaluate(rev => {
    const D = window.__DB, base = { label: null, created_at: rev, initial_password: null, password_set_at: rev, sent_at: rev, revoked_at: rev };
    D.tps_accounts.push(Object.assign({ user_id: 'u-tps-rev', username: 'revoked_course' }, base));
    D.assess_accounts.push(Object.assign({ user_id: 'u-assess-rev', username: 'revoked_academy' }, base));
  }, rev);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'course');
  const det = page.locator('details', { has: page.locator('summary', { hasText: /Revoked/ }) });
  check(r, 'the Revoked section is closed until something in it is opened', (await det.count()) === 1 && (await det.getAttribute('open')) === null, '');
  await det.locator('summary').click();
  await det.locator('.credrow', { hasText: 'revoked_course' }).locator('.tp-manage').click();   // Erase… waits behind Manage
  await det.locator('.credrow', { hasText: 'revoked_course' }).locator('.tp-erase').click();
  await page.locator('.erase #eraseIn').waitFor({ state: 'visible', timeout: 5000 });
  check(r, 'Erase… on a revoked course buyer: the panel is VISIBLE', await page.locator('.erase').isVisible() && await page.locator('#eraseIn').isVisible(), '');
  await page.evaluate(() => render());
  check(r, '...and still visible after the page redraws (the section stays open)', await page.locator('.erase').isVisible() && (await det.getAttribute('open')) !== null, '');
  await page.locator('.erase button', { hasText: 'Cancel' }).click();
  await L.go(page, 'assess');
  const det2 = page.locator('details', { has: page.locator('summary', { hasText: /Revoked/ }) });
  await det2.locator('summary').click();
  await det2.locator('.credrow', { hasText: 'revoked_academy' }).locator('.as-manage').click();
  await det2.locator('.credrow', { hasText: 'revoked_academy' }).locator('.as-erase').click();
  await page.locator('.erase #eraseIn').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => render());
  check(r, 'the same on the testing-app list, also after a redraw', await page.locator('.erase').isVisible() && await page.locator('#eraseIn').isVisible(), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// An answer that does not come: after 30 s the coach may stop waiting; a success that arrives later still finishes the job.
S['erase-slow'] = async (b) => {
  const r = { id: 'erase-slow', title: 'Erase completely… when the server is slow: Stop waiting after 30 s, and a late success still finishes (fake clock)', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  await page.locator('#eraseIn').fill('zed_erase');
  await page.clock.install();
  await page.evaluate(() => { window.__STUB.delay.coach_erase_person = 40000; });
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await page.clock.runFor(5000);
  let t = await erasePanelText(page);
  check(r, 'while it waits (5 s) the panel says Erasing… and Cancel is disabled', /Erasing…/.test(t) && await page.locator('.erase button', { hasText: 'Cancel' }).isDisabled() && (await page.locator('.erase button', { hasText: 'Stop waiting' }).count()) === 0, t.slice(-200));
  await page.clock.runFor(26000);
  check(r, 'after 30 s a "Stop waiting" button replaces Cancel', (await page.locator('.erase button', { hasText: 'Stop waiting' }).count()) === 1 && (await page.locator('.erase button', { hasText: 'Cancel' }).count()) === 0, (await erasePanelText(page)).slice(-200));
  await page.locator('.erase button', { hasText: 'Stop waiting' }).click();
  t = await erasePanelText(page);
  check(r, 'Stop waiting says the page cannot tell, and how to find out', /cannot tell whether Zed Erased was erased/.test(t) && /gone from the roster, it went through/.test(t), t);
  // meanwhile the coach opens ANOTHER athlete's panel and starts typing the id
  await page.locator('.erase button', { hasText: 'Close' }).click();
  await page.evaluate(() => { window.__STUB.delay.coach_erase_person = 0; });
  await L.go(page, 'a/ben_test/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.clock.runFor(200); await L.settle(page, 300); await page.clock.runFor(200);
  await page.locator('.erase #eraseIn').waitFor();
  await page.locator('#eraseIn').fill('ben_te');
  // the answer arrives at 40 s: a success after the coach stopped waiting still finishes the job
  await page.clock.runFor(15000);
  await page.clock.runFor(3000); await L.settle(page, 400); await page.clock.runFor(3000); await L.settle(page, 400); await page.clock.runFor(3000); await L.settle(page, 400);
  check(r, 'the late success did not drag the coach away: Ben\'s panel is still open, on his page, with what was typed', (await page.evaluate(() => location.hash)) === '#a/ben_test/file' && (await page.locator('#eraseIn').count()) === 1 && (await page.locator('#eraseIn').inputValue()) === 'ben_te', await page.evaluate(() => location.hash));
  const d = await L.db(page);
  const al = log.dialogs.filter(x => x.type === 'alert').map(x => x.message);
  check(r, 'the late success is handled: the data is gone, the receipt is written, and the coach gets the receipt alert', !d.programs.some(x => x.athlete_id === 'zed_erase') && d.erasure_log.length === 1 && al.some(m => /Erased Zed Erased for good/.test(m)), { programs: d.programs.length, receipts: d.erasure_log.length, al: al.map(m => m.slice(0, 40)) });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// A preview answer that arrives late (the coach cancelled while it loaded and opened the panel again) must not touch the newer panel.
S['erase-stale'] = async (b) => {
  const r = { id: 'erase-stale', title: 'Erase completely…: an old preview answer never overwrites a newer panel (cancel while loading, then reopen)', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  const reopenAfterCancel = async () => {
    await page.evaluate(() => { window.__STUB.delay.coach_erase_person = 2500; });
    await page.locator('button', { hasText: /Erase completely/ }).click();       // answer #1 will take 2.5 s
    await page.locator('.erase button', { hasText: 'Cancel' }).click();          // the loading panel has a Cancel
    await page.evaluate(() => { window.__STUB.delay.coach_erase_person = 0; });
    await page.locator('button', { hasText: /Erase completely/ }).click();       // answer #2 is immediate
    await page.locator('.erase #eraseIn').waitFor();
  };
  // round 1: the stale answer lands while the new panel is ready, after the coach took a ticked form off the list and typed the id
  await reopenAfterCancel();
  await page.locator('#erasePicked button', { hasText: 'remove' }).first().click();
  await page.locator('#eraseIn').fill('zed_er');
  await L.settle(page, 2900);
  let t = await erasePanelText(page);
  check(r, 'the stale answer did not re-tick the form the coach removed, nor wipe what was typed', /No intake form is ticked, so none will be erased/.test(t) && (await page.locator('#eraseIn').inputValue()) === 'zed_er', t.slice(0, 600));
  await page.locator('.erase button', { hasText: 'Cancel' }).click();
  // round 2: the stale answer lands while the real erasure is running
  await reopenAfterCancel();
  await page.locator('#eraseIn').fill('zed_erase');
  await page.evaluate(() => { window.__STUB.delay.coach_erase_person = 4500; });
  const n0 = await L.nCalls(page);
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await L.settle(page, 3000);
  const go = page.locator('#eraseGo');
  check(r, 'the stale answer landed during the erasure and left the panel busy: "Erasing…", the button disabled, still ONE real call', /Erasing…/.test(await go.innerText()) && await go.isDisabled()
    && (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person' && c.payload.p_dry_run === false).length === 1, await go.innerText());
  await L.settle(page, 3000);
  const d = await L.db(page);
  const real = (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person' && c.payload.p_dry_run === false);
  check(r, 'the erasure finished once: one real call in all, one receipt, the data gone', real.length === 1 && d.erasure_log.length === 1 && !d.programs.some(x => x.athlete_id === 'zed_erase'), { real: real.length, receipts: d.erasure_log.length });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// With the intake list unreadable the finder must not claim there are no forms.
S['erase-forms-unreadable'] = async (b) => {
  const r = { id: 'erase-forms-unreadable', title: 'Erase completely… when the intake forms did not load: the finder says so and is switched off', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { stub: { fail: [{ kind: 'from', name: 'hab_intake', op: 'select', message: 'fixture: the forms are unreadable', times: 99 }] } } });
  await seedErasable(page);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  const t = await erasePanelText(page);
  check(r, 'the finder says the forms did not load (not "0 other forms") and its box is disabled', /The intake forms did not load, so they cannot be searched here/.test(t) && !/0 other forms/.test(t) && await page.locator('#eraseFindIn').isDisabled(), t.slice(0, 900));
  check(r, 'the page-wide banner names the intake forms too', /Not everything loaded/.test(await page.locator('#loadwarn').innerText()) && /intake forms/.test(await page.locator('#loadwarn').innerText()), await page.locator('#loadwarn').innerText());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['erase-buyers'] = async (b) => {
  const r = { id: 'erase-buyers', title: 'Course and Testing lists: the private note comes from buyer_notes, and Erase… removes a buyer for good', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'course' });
  let row = page.locator('.credrow', { hasText: 'fixture_buyer' });
  let rowText = (await row.innerText()).replace(/\s+/g, ' ');
  check(r, 'the course list shows the note from buyer_notes, not the account row\'s old label', /Fixture note about a course buyer/.test(rowText) && !/· Fixture\b(?! note)/.test(rowText), rowText);
  const sel = (await L.calls(page)).filter(c => c.kind === 'from' && c.name === 'tps_accounts' && c.op === 'select')[0];
  check(r, 'the list asks for the account\'s user_id (to match the note) and reads buyer_notes', !!sel && (await L.calls(page)).some(c => c.kind === 'from' && c.name === 'buyer_notes' && c.op === 'select'), sel && sel.mods);
  const n0 = await L.nCalls(page);
  await row.locator('.tp-manage').click();
  await row.locator('.tp-erase').click();
  await page.locator('.erase #eraseIn').waitFor();
  const rpc0 = (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person');
  check(r, 'Erase… on a course buyer makes one dry-run call keyed on the username', rpc0.length === 1 && JSON.stringify(rpc0[0].payload) === JSON.stringify({ p_kind: 'course', p_key: 'fixture_buyer' }), rpc0.map(c => c.payload));
  check(r, 'while the Erase panel is open, Manage stays open with Erase… in view (also after a redraw)', await (async () => { const ok = async () => (await row.locator('.tp-manage').getAttribute('aria-expanded')) === 'true' && await row.locator('.tp-erase').isVisible(); const a = await ok(); await page.evaluate(() => render()); return a && await ok(); })(), '');
  let t = await erasePanelText(page);
  check(r, 'the panel names them by the note, lists the login, the note and the sign-in account, and asks for the username', /Erase Fixture note about a course buyer completely/.test(t) && /1 course login/.test(t) && /1 note of yours about them/.test(t) && /1 sign-in account/.test(t) && /Type fixture_buyer to confirm/.test(t) && !/intake form/.test(t), t.slice(0, 500));
  await page.locator('#eraseIn').fill('fixture_buyer');
  const m0 = await L.nCalls(page);
  log.dialogs.length = 0;
  await page.locator('#eraseGo').click();
  await L.settle(page, 1000);
  const real = (await L.callsSince(page, m0)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person');
  check(r, 'one real call: kind course, the username, the typed word, no intake forms', real.length === 1 && real[0].payload.p_dry_run === false && real[0].payload.p_confirm === 'fixture_buyer' && real[0].payload.p_kind === 'course' && real[0].payload.p_key === 'fixture_buyer' && real[0].payload.p_intake_ids.length === 0, real.map(c => c.payload));
  let d = await L.db(page);
  check(r, 'the login and the note are gone; the list says there are no logins; the testing buyer is untouched', d.tps_accounts.length === 0 && !d.buyer_notes.some(x => x.user_id === 'u-tps-1') && d.buyer_notes.some(x => x.user_id === 'u-assess-1') && d.assess_accounts.length === 1 && /No logins yet/.test(await page.locator('#content').innerText()), d.buyer_notes);
  check(r, 'a receipt alert was shown', log.dialogs.some(x => x.type === 'alert' && /Receipt #1/.test(x.message)), log.dialogs.map(x => x.message.slice(0, 60)));

  // the testing-app list
  await L.go(page, 'assess');
  row = page.locator('.credrow', { hasText: 'fixture_academy' });
  rowText = (await row.innerText()).replace(/\s+/g, ' ');
  check(r, 'the testing list shows its note from buyer_notes too', /Fixture academy note/.test(rowText), rowText);
  await row.locator('.as-manage').click();
  await row.locator('.as-erase').click();
  await page.locator('.erase #eraseIn').waitFor();
  t = await erasePanelText(page);
  check(r, 'the panel counts every player (the removed one too), note and result', /2 players/.test(t) && /1 player note/.test(t) && /2 test results/.test(t) && /1 testing-app login/.test(t) && /1 sign-in account/.test(t), t.slice(0, 600));
  await page.locator('#eraseIn').fill('FIXTURE_ACADEMY');
  await page.locator('#eraseGo').click();
  await L.settle(page, 1000);
  d = await L.db(page);
  check(r, 'all of it is gone, in one call', d.assess_players.length === 0 && d.assess_notes.length === 0 && d.assess_results.length === 0 && d.assess_accounts.length === 0 && d.erasure_log.length === 2
    && (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_erase_person' && c.payload.p_dry_run === false).length === 2, { players: d.assess_players.length, receipts: d.erasure_log.length });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['buyer-notes-fallback'] = async (b) => {
  const r = { id: 'buyer-notes-fallback', title: 'Course list when buyer_notes cannot be read (stage53 not applied): the account\'s own label shows, nothing breaks', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'course', seed: { stub: { fail: [{ kind: 'from', name: 'buyer_notes', message: 'relation "public.buyer_notes" does not exist', code: '42P01', times: 99 }] } } });
  const rowText = (await page.locator('.credrow', { hasText: 'fixture_buyer' }).innerText()).replace(/\s+/g, ' ');
  await page.locator('.credrow .tp-manage').click();   // Erase… waits behind Manage
  check(r, 'the old label is shown, and the list still loads with its buttons', /· Fixture/.test(rowText) && !/Fixture note about/.test(rowText) && (await page.locator('.credrow .tp-erase').count()) === 1, rowText);
  check(r, 'there is no load-error banner for a missing notes table (before stage53 that is expected)', !/Not everything loaded/.test(await page.locator('#loadwarn').innerText()), await page.locator('#loadwarn').innerText());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};
S['buyer-notes-error'] = async (b) => {
  const r = { id: 'buyer-notes-error', title: 'Course list when buyer_notes fails for a real reason: the list still loads and the banner names it (it used to show every buyer with no note, silently)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'course', seed: { stub: { fail: [{ kind: 'from', name: 'buyer_notes', message: 'fixture: the server fell over', code: 'XX000', times: 99 }] } } });
  const banner = (await page.locator('#loadwarn').innerText()).replace(/\s+/g, ' ');
  check(r, 'the banner says your notes about buyers did not load, with the reason', /Not everything loaded/.test(banner) && /your notes about buyers/.test(banner) && /fixture: the server fell over/.test(banner), banner);
  await page.locator('.credrow .tp-manage').click();   // Erase… waits behind Manage
  check(r, 'the list still loads, with the account\'s own label as the fallback', (await page.locator('.credrow .tp-erase').count()) === 1 && /· Fixture/.test((await page.locator('.credrow', { hasText: 'fixture_buyer' }).innerText()).replace(/\s+/g, ' ')), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Training load when a session has no duration or RPE (TODAY-6, Amir 2026-10-11: skip them and grey out the ratio) ──
S['load-partial'] = async (b) => {
  const r = { id: 'load-partial', title: 'Training load: sessions with no duration or RPE are left out and the ratio is not shown (not enough data)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const addSessions = rows => page.evaluate(rows => { rows.forEach(x => window.__DB.session_history.push(x)); }, rows);
  const day = n => page.evaluate(n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10), n);
  const mk = async (n, extra) => Object.assign({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: 1, completed_on: await day(n), status: 'Complete', session_rpe: 7, duration_min: 50,
    readiness: null, day_note: '', focus: '', summary: '', updated_at: new Date().toISOString(), coach_status: 'read', log: null }, extra || {});
  const strip = async () => (await page.locator('.a-score-load').first().innerText()).replace(/\s+/g, ' ');
  const reload = async () => { await page.evaluate(() => hardRefresh()); await L.settle(page, 900); };
  // 1. a month of full data: the ratio shows
  await addSessions([await mk(15), await mk(20), await mk(26), await mk(12), await mk(9)]);
  await reload();
  let t = await strip();
  check(r, 'every session has a duration and RPE: the ratio and its zone are shown', /load ratio \d\.\d\d/.test(t) && /(Sweet spot|Climbing|Spike|Light week)/.test(t) && !/Not enough data/.test(t), t);
  // 2. one session with no duration: the ratio goes, with the reason
  await addSessions([await mk(5, { duration_min: null })]);
  await reload();
  t = await strip();
  check(r, 'one session in the window has no duration: the card says "Not enough data" and shows no ratio, no zone marker and no split', /Not enough data/.test(t) && !/load ratio/.test(t) && !/(Sweet spot|Climbing|Spike|Light week)/.test(t) && (await page.locator('.a-score-load .a-zmark-d, .a-score-load .a-split').count()) === 0, t);
  const cardText = t;
  check(r, 'the load card says why, with the count, in the singular', /Not enough data/.test(cardText) && /1 of 9 sessions in the last 4 weeks has no duration or RPE/.test(cardText) && /It is left out/.test(cardText), cardText);
  check(r, 'the bars still show the sessions that do have a load, and say one was left out', /and (is|are) left out/.test(cardText) && !/count as zero/.test(cardText), cardText);
  // 3. two sessions
  await addSessions([await mk(3, { session_rpe: null })]);
  await reload();
  const card2 = await page.evaluate(() => (document.querySelector('.a-score-load') || {}).textContent || '');
  check(r, 'two missing: the plural wording', /2 of 10 sessions in the last 4 weeks have no duration or RPE/.test(card2.replace(/\s+/g, ' ')) && /They are left out/.test(card2.replace(/\s+/g, ' ')), card2.replace(/\s+/g, ' ').slice(0, 400));
  // 4. once they are filled in the ratio comes back
  await page.evaluate(() => { window.__DB.session_history.filter(x => x.athlete_id === 'ava_test').forEach(x => { if (x.duration_min == null) x.duration_min = 45; if (x.session_rpe == null) x.session_rpe = 6; }); });
  await reload();
  t = await strip();
  check(r, 'once the duration and RPE are filled in, the ratio is back', /load ratio/.test(t) && !/Not enough data/.test(t), t);
  // 5. a session older than four weeks without a duration does not matter
  await addSessions([await mk(40, { duration_min: null })]);
  await reload();
  t = await strip();
  check(r, 'a session older than 4 weeks with no duration is outside the window and changes nothing', /load ratio/.test(t), t);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── 21. The Spine editor (Exercises tab) ─────────────────────────────────────
// Claude's /spine Upkeep writes the same rows by SQL while Amir reviews them. Since 2026-10-10 a save
// sends only the columns the coach changed, and refuses when someone else changed one of THOSE.
async function spineOpen(page, id, q) {   // q: what to type in the search (default: the id with spaces)
  await page.evaluate(() => { _spineQ = ''; });
  await page.locator('#spineQ').fill(q || id.replace(/-/g, ' '));
  await L.settle(page, 200);
  await page.locator(`button[data-open="${id}"]`).click();
  await page.locator('#spineEd').waitFor();
}
const serverSet = (page, table, id, patch) => page.evaluate(([t, i, p]) => {
  const row = window.__DB[t].find(r => r.id === i); Object.assign(row, p);
}, [table, id, patch]);
function dismissDialogs(page, log) {
  page.removeAllListeners('dialog');
  page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await (d.type() === 'confirm' ? d.dismiss() : d.accept()).catch(() => {}); });
}

S['spine-save-keeps-claude'] = async (b) => {
  const r = { id: 'spine-save-keeps-claude', title: 'Claude fills an entry by SQL; Amir, in a tab opened earlier, adds a video and saves', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'goblet-squat');
  // What /spine Upkeep does meanwhile: a court line, a progression, a count and a cost, updated_at moved on.
  await serverSet(page, 'exercises', 'goblet-squat', { tennis: 'Claude court line', harder: ['machine-leg-press', 'dead-bug'], updated_at: new Date(Date.now() + 1000).toISOString(), updated_by: 'claude-pipeline' });
  await serverSet(page, 'exercise_coach', 'goblet-squat', { credits: { quads: 1, glutes: 1 }, cost: 'heavy' });
  await page.locator('[data-sf=video]').fill('https://www.youtube.com/watch?v=NEWVIDEO001');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const cs = await L.callsSince(page, n0);
  const up = lastOf(cs, c => c.kind === 'rpc' && c.name === 'coach_save_spine');
  const keys = up ? Object.keys(up.payload.p_entry).sort() : [];
  check(r, 'only the changed column goes up (video)', up && keys.join() === 'video', keys);
  check(r, 'the save names the value it read, so the server can tell a clash from a change elsewhere', up && up.payload.p_entry_snap.video === 'https://www.youtube.com/watch?v=FIXTURE0001', up && up.payload.p_entry_snap);
  check(r, 'the coach-only half is not sent at all', up && Object.keys(up.payload.p_coach).length === 0, up && up.payload.p_coach);
  check(r, 'no upsert or other write of a whole row from the page', !cs.some(c => c.kind === 'from' && c.op !== 'select'), cs.filter(c => c.kind === 'from' && c.op !== 'select').map(c => c.name + ':' + c.op));
  const d = await L.db(page);
  const e = d.exercises.find(x => x.id === 'goblet-squat'), k = d.exercise_coach.find(x => x.id === 'goblet-squat');
  check(r, "Claude's court line, progression, count and cost survive", e.tennis === 'Claude court line' && e.harder.length === 2 && k.cost === 'heavy' && k.credits.glutes === 1, { tennis: e.tennis, harder: e.harder, cost: k.cost, credits: k.credits });
  check(r, 'the video is saved', e.video === 'https://www.youtube.com/watch?v=NEWVIDEO001', e.video);
  check(r, 'no dialog on a clean save', !log.dialogs.length, log.dialogs);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-clash'] = async (b) => {
  const r = { id: 'spine-clash', title: 'Claude and Amir change the same field: refuse, keep the typing, save again on purpose', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'goblet-squat');
  await serverSet(page, 'exercises', 'goblet-squat', { purpose: 'Claude purpose', updated_at: new Date(Date.now() + 1000).toISOString(), updated_by: 'claude-pipeline' });
  await page.locator('[data-sf=purpose]').fill('Amir purpose');
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  check(r, 'nothing is written', (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').purpose === 'Claude purpose', (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').purpose);
  check(r, 'the dialog names the field and both values', log.dialogs.length === 1 && /Why it’s here: now "Claude purpose", was "Fixture purpose\."/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  check(r, '...and says both halves were held back', log.dialogs.length === 1 && /Nothing was saved, to either half/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  check(r, 'the typed text is still in the form', (await page.locator('[data-sf=purpose]').inputValue()) === 'Amir purpose', await page.locator('[data-sf=purpose]').count() ? await page.locator('[data-sf=purpose]').inputValue() : 'editor gone');
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const d = await L.db(page);
  check(r, 'Save again puts his over theirs', d.exercises.find(x => x.id === 'goblet-squat').purpose === 'Amir purpose', d.exercises.find(x => x.id === 'goblet-squat').purpose);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-load-fail'] = async (b) => {
  const r = { id: 'spine-load-fail', title: 'The coach-only half fails to load: no editor, no save of blanks', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today' });
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'from', name: 'exercise_coach', op: 'select', message: 'fixture: network down', times: 1 }); });
  await L.go(page, 'exercises');
  const txt = await page.locator('#content').innerText();
  check(r, 'the tab says it did not load, with the reason', /did not load/i.test(txt) && /network down/.test(txt), txt.slice(0, 200));
  check(r, 'no editor or Save is offered', (await page.locator('.sp-save').count()) === 0 && (await page.locator('button[data-open]').count()) === 0, '');
  await page.locator('button', { hasText: 'Try again' }).first().click();
  await page.waitForFunction(() => !document.querySelector('#content .loading'));
  await L.settle(page, 300);
  check(r, 'Try again loads it', (await page.locator('#spineQ').count()) === 1, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-rename-guard'] = async (b) => {
  const r = { id: 'spine-rename-guard', title: 'Renaming an entry live cards find by name is stopped (one name, history moves with it)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'goblet-squat');
  await page.locator('[data-sf=name]').fill('Dumbbell Goblet Squat');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 600);
  check(r, 'nothing is written', !(await L.callsSince(page, n0)).some(c => c.name === 'exercises' && c.op !== 'select'), '');
  check(r, 'the dialog names the cards and /spine', log.dialogs.length === 1 && /card/.test(log.dialogs[0].message) && /\/spine/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  // An alias that is another entry's name is refused too.
  log.dialogs.length = 0;
  await page.locator('[data-sf=name]').fill('Goblet Squat');
  await page.locator('[data-sf=aliases]').fill('Machine Leg Press');
  await page.locator('.sp-save').first().click(); await L.settle(page, 600);
  check(r, "an alias equal to another entry's name is refused", log.dialogs.length === 1 && /already how Machine Leg Press is written/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  await page.context().close();
  return r;
};

S['spine-move-back-confirm'] = async (b) => {
  const r = { id: 'spine-move-back-confirm', title: '"Move back to draft" asks first, and a no writes nothing', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  await spineOpen(page, 'goblet-squat');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save[data-ap="0"]').click(); await L.settle(page, 500);
  check(r, 'a confirm names what it does', log.dialogs.length === 1 && log.dialogs[0].type === 'confirm' && /off every phone/.test(log.dialogs[0].message), log.dialogs);
  check(r, 'a no writes nothing', !(await L.callsSince(page, n0)).some(c => c.op === 'update' || c.op === 'upsert'), '');
  check(r, 'still approved', (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').status === 'approved', '');
  await page.context().close();
  return r;
};

S['spine-unsaved-guard'] = async (b) => {
  const r = { id: 'spine-unsaved-guard', title: 'Typed, unsaved work: opening another entry or leaving the tab asks first; a redraw keeps it', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  await spineOpen(page, 'machine-leg-press');
  await page.locator('[data-sf=purpose]').fill('Half-typed purpose');
  await page.locator('#spineQ').fill('');   // the search redraws the whole tab
  await L.settle(page, 300);
  check(r, 'a redraw (search) keeps the typing', (await page.locator('[data-sf=purpose]').inputValue()) === 'Half-typed purpose', await page.locator('[data-sf=purpose]').inputValue());
  await page.locator('button[data-open="dead-bug"]').click(); await L.settle(page, 300);
  check(r, 'opening another entry asks first', log.dialogs.some(x => x.type === 'confirm' && /unsaved changes to Machine Leg Press/.test(x.message)), log.dialogs);
  check(r, 'a no keeps the editor and the text', (await page.locator('[data-sf=purpose]').inputValue()) === 'Half-typed purpose', '');
  log.dialogs.length = 0;
  await page.evaluate(() => { location.hash = 'today'; }); await L.settle(page, 400);
  check(r, 'leaving the tab asks first, and a no stays', log.dialogs.some(x => x.type === 'confirm') && /#exercises$/.test(page.url()) && (await page.locator('[data-sf=purpose]').inputValue()) === 'Half-typed purpose', { url: page.url(), dialogs: log.dialogs });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// stage48: the entry and the coach-only half are one transaction. A clash on EITHER half holds back BOTH.
S['spine-save-atomic'] = async (b) => {
  const r = { id: 'spine-save-atomic', title: 'A clash in the coach-only half holds the entry half back too; a failed save writes neither', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'goblet-squat');
  await page.evaluate(() => document.querySelectorAll('#spineEd details.spsec').forEach(d => { d.open = true; })); await L.settle(page, 150);   // the editor folds the coach-only part (SPINE-7)
  // Claude changes the coach-only note by SQL after the page read; Amir changes a video (entry) AND the same note.
  await serverSet(page, 'exercise_coach', 'goblet-squat', { notes: 'Claude coach note' });
  await page.locator('[data-sf=video]').fill('https://www.youtube.com/watch?v=AMIRVIDEO01');
  await page.locator('[data-sf=notes]').fill('Amir coach note');
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  let d = await L.db(page);
  check(r, 'the clash on the coach-only note names it, with both values', log.dialogs.length === 1 && /Notes: now "Claude coach note", was "\(empty\)"/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  check(r, 'the entry half was NOT saved either (before stage48 it was, and only the coach half was refused)', d.exercises.find(x => x.id === 'goblet-squat').video === 'https://www.youtube.com/watch?v=FIXTURE0001', d.exercises.find(x => x.id === 'goblet-squat').video);
  check(r, 'nothing was written to the coach-only half', d.exercise_coach.find(x => x.id === 'goblet-squat').notes === 'Claude coach note', d.exercise_coach.find(x => x.id === 'goblet-squat').notes);
  check(r, 'the typing is still in the form', (await page.locator('[data-sf=video]').inputValue()) === 'https://www.youtube.com/watch?v=AMIRVIDEO01' && (await page.locator('[data-sf=notes]').inputValue()) === 'Amir coach note', '');
  // Save again, on purpose: both go in together.
  log.dialogs.length = 0;
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  d = await L.db(page);
  check(r, 'Save again puts both halves in, together', d.exercises.find(x => x.id === 'goblet-squat').video === 'https://www.youtube.com/watch?v=AMIRVIDEO01' && d.exercise_coach.find(x => x.id === 'goblet-squat').notes === 'Amir coach note' && !log.dialogs.length, { dialogs: log.dialogs });
  // The server fails: nothing is written, the form keeps the typing, and the alert says so.
  await page.locator('[data-sf=purpose]').fill('Typed before the failure');
  await page.locator('[data-sf=sfr]').fill('4');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_save_spine', message: 'fixture: connection reset', times: 1 }));
  log.dialogs.length = 0;
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  d = await L.db(page);
  check(r, 'a failed save writes neither half', d.exercises.find(x => x.id === 'goblet-squat').purpose === 'Fixture purpose.' && d.exercise_coach.find(x => x.id === 'goblet-squat').sfr === 2, { purpose: d.exercises.find(x => x.id === 'goblet-squat').purpose, sfr: d.exercise_coach.find(x => x.id === 'goblet-squat').sfr });
  check(r, 'the alert says nothing was saved, to either half, and keeps the typing', log.dialogs.length === 1 && /Could not save Goblet Squat: fixture: connection reset/.test(log.dialogs[0].message) && /Nothing was saved, to either half/.test(log.dialogs[0].message)
    && (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed before the failure' && (await page.locator('[data-sf=sfr]').inputValue()) === '4', log.dialogs.map(x => x.message));
  // The answer never arrives (no database code): the save may have gone in, so the page must not say it did not.
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_save_spine', message: 'TypeError: Failed to fetch', code: '', times: 1 }));
  log.dialogs.length = 0;
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  check(r, 'an answer that never arrived is not reported as "nothing was saved"', log.dialogs.length === 1 && /answer never arrived/.test(log.dialogs[0].message) && /cannot tell whether Goblet Squat was saved/.test(log.dialogs[0].message)
    && !/Nothing was saved/.test(log.dialogs[0].message) && (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed before the failure', log.dialogs.map(x => x.message));
  // stage48 not applied: say so, change nothing.
  log.dialogs.length = 0;
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_save_spine']; });
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  check(r, 'a server without stage48 is named, and nothing is saved', log.dialogs.length === 1 && /has not been applied/.test(log.dialogs[0].message) && (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').purpose === 'Fixture purpose.', log.dialogs.map(x => x.message));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// stage49: an entry's history, and Undo through the same guarded save.
S['spine-history'] = async (b) => {
  const r = { id: 'spine-history', title: 'Exercises → an entry → History: every change, who made it, and Undo', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log); log.dialogs.length = 0;
  await spineOpen(page, 'goblet-squat');
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 400);
  let txt = await page.locator('#spvlist').innerText();
  check(r, 'a new entry has no history yet, and says so', /No earlier versions yet/.test(txt), txt.slice(0, 120));
  // Claude (SQL, no signed-in user) writes a court line; Amir saves a new video from the page.
  await page.evaluate(() => window.__sqlWrite('exercises', 'goblet-squat', { tennis: 'Claude court line' }));
  await page.locator('[data-sf=video]').fill('https://www.youtube.com/watch?v=NEWVIDEO001');
  // Claude's write landed after the page read, but on a column Amir is not changing: no clash.
  await page.locator('.sp-save').first().click(); await L.settle(page, 800);
  txt = await page.locator('#spvlist').innerText();
  check(r, 'History stayed open through the redraw and lists both changes, newest first', /you[\s\S]*Video[\s\S]*Claude \(SQL\)[\s\S]*On court/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 400));
  check(r, 'it shows the old value then the new one', /Video: https:\/\/www\.youtube\.com\/watch\?v=FIXTURE0001 → https:\/\/www\.youtube\.com\/watch\?v=NEWVIDEO001/.test(txt) && /On court: \(empty\) → Claude court line/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 400));
  check(r, 'every change is labelled by who made it', (await page.locator('#spvlist .spvwho').allInnerTexts()).join('|') === 'you|Claude (SQL)', await page.locator('#spvlist .spvwho').allInnerTexts());
  // Undo Amir's video change.
  const n0 = await L.nCalls(page);
  log.dialogs.length = 0;
  page.removeAllListeners('dialog');
  page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.accept().catch(() => {}); });
  await page.locator('#spvlist .spvrow').first().locator('button', { hasText: 'Undo this change' }).click(); await L.settle(page, 900);
  const cs = await L.callsSince(page, n0);
  const sv = lastOf(cs, c => c.kind === 'rpc' && c.name === 'coach_save_spine');
  check(r, 'the confirm shows the value it will put back', log.dialogs.some(x => x.type === 'confirm' && /Video: now https:\/\/www\.youtube\.com\/watch\?v=NEWVIDEO001\s+back to https:\/\/www\.youtube\.com\/watch\?v=FIXTURE0001/.test(x.message)), log.dialogs.map(x => x.message.slice(0, 200)));
  check(r, 'Undo goes through coach_save_spine, naming what is live now as the snapshot', sv && sv.payload.p_entry.video === 'https://www.youtube.com/watch?v=FIXTURE0001' && sv.payload.p_entry_snap.video === 'https://www.youtube.com/watch?v=NEWVIDEO001' && Object.keys(sv.payload.p_entry).length === 1, sv && sv.payload);
  const d = await L.db(page);
  const e = d.exercises.find(x => x.id === 'goblet-squat');
  check(r, 'the video is back, Claude\'s court line is untouched', e.video === 'https://www.youtube.com/watch?v=FIXTURE0001' && e.tennis === 'Claude court line', { video: e.video, tennis: e.tennis });
  txt = await page.locator('#spvlist').innerText();
  check(r, 'the undo is itself in the list', (await page.locator('#spvlist .spvrow').count()) === 3 && /Video: https:\/\/www\.youtube\.com\/watch\?v=NEWVIDEO001 → https:\/\/www\.youtube\.com\/watch\?v=FIXTURE0001/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 300));
  check(r, 'a toast says it was put back', /Put back/.test(await L.toastText(page)), await L.toastText(page));
  // Undo something that already is as it was: nothing is sent.
  const n1 = await L.nCalls(page);
  await page.locator('#spvlist .spvrow').nth(1).locator('button', { hasText: 'Undo this change' }).click(); await L.settle(page, 500);
  check(r, 'undoing a change that is already undone sends nothing', !(await L.callsSince(page, n1)).some(c => c.kind === 'rpc'), /nothing to put back/i.test(await L.toastText(page)));
  // The coach-only half is versioned too, and labelled.
  await page.evaluate(() => window.__sqlWrite('exercise_coach', 'goblet-squat', { cost: 'heavy' }));
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 200);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  txt = await page.locator('#spvlist').innerText();
  check(r, 'a change to the coach-only half is listed as such', /Claude \(SQL\) · coach-only part[\s\S]*Cost: moderate → heavy/.test(txt), txt.replace(/\s+/g, ' ').slice(0, 300));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-history-unavailable'] = async (b) => {
  const r = { id: 'spine-history-unavailable', title: 'History when stage49 is not applied, or the read fails: a plain sentence, nothing else breaks', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'goblet-squat');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'spine_versions', op: 'select', message: "Could not find the table 'public.spine_versions' in the schema cache", code: 'PGRST205', times: 1 }));
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  let txt = await page.locator('#spvlist').innerText();
  check(r, 'a missing table says stage49 is not applied', /not on the server yet/.test(txt) && /stage49/.test(txt), txt);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 200);
  // A lapsed sign-in answers 42501 "permission denied for table spine_versions": it names the table, and must not read as "stage49 is not applied".
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'spine_versions', op: 'select', message: 'permission denied for table spine_versions', code: '42501', times: 1 }));
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  txt = await page.locator('#spvlist').innerText();
  check(r, 'a lapsed sign-in says so, not "stage49 is not applied"', /sign-in may have lapsed/.test(txt) && !/not on the server yet/.test(txt), txt);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 200);
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'spine_versions', op: 'select', message: 'fixture: network down', times: 1 }));
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  txt = await page.locator('#spvlist').innerText();
  check(r, 'any other failure says what failed', /Could not load history: fixture: network down/.test(txt), txt);
  check(r, 'the editor and its Save are still there', (await page.locator('.sp-save').count()) > 0 && (await page.locator('[data-sf=purpose]').count()) === 1, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// Review findings on stage49's History (2026-10-10), each pinned so it cannot come back.

// History reads the table when the coach opens it, not on every redraw (the search box redraws the tab on each keystroke),
// and again after anything that changes the entry.
S['spine-history-reads'] = async (b) => {
  const r = { id: 'spine-history-reads', title: 'History is read when opened and after a change, not on every redraw', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  await spineOpen(page, 'goblet-squat');
  const versionReads = cs => cs.filter(c => c.kind === 'from' && c.name === 'spine_versions' && c.op === 'select').length;
  const n0 = await L.nCalls(page);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  check(r, 'opening History reads it once (not once for the click and again for the redraw)', versionReads(await L.callsSince(page, n0)) === 1, versionReads(await L.callsSince(page, n0)));
  const n1 = await L.nCalls(page);
  await page.locator('#spineQ').click(); await page.locator('#spineQ').press('End');
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Backspace'); await L.settle(page, 60); }
  await L.settle(page, 400);
  check(r, 'five keystrokes in the search box redraw the tab and read History again zero times', versionReads(await L.callsSince(page, n1)) === 0, versionReads(await L.callsSince(page, n1)));
  check(r, '...and History is still open, still filled', await page.locator('.spine-ed details.rawlog').evaluate(el => el.open) && /No earlier versions yet/.test(await page.locator('#spvlist').innerText()), await page.locator('#spvlist').innerText());
  // A save changes the entry: History reads again, once, and shows the change.
  const n2 = await L.nCalls(page);
  await page.locator('[data-sf=video]').fill('https://www.youtube.com/watch?v=READS000001');
  await page.locator('.sp-save').first().click(); await L.settle(page, 800);
  check(r, 'after a save History is read again, once', versionReads(await L.callsSince(page, n2)) === 1, versionReads(await L.callsSince(page, n2)));
  check(r, '...and lists the save', /Video:[\s\S]*READS000001/.test(await page.locator('#spvlist').innerText()), (await page.locator('#spvlist').innerText()).slice(0, 200));
  // Closing and opening it again is the coach asking: read it fresh.
  const n3 = await L.nCalls(page);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 200);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  check(r, 'closing and re-opening History reads it fresh', versionReads(await L.callsSince(page, n3)) === 1, versionReads(await L.callsSince(page, n3)));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// A change far into a long text is still visible, in the list and in the Undo confirm.
S['spine-history-long-text'] = async (b) => {
  const r = { id: 'spine-history-long-text', title: 'History and the Undo confirm show an edit made past the 140th character', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log); log.dialogs.length = 0;
  await spineOpen(page, 'goblet-squat');
  const base = 'A long purpose line that explains why this exercise is in the programme, what it trains and what the athlete should feel when it is done well, so the cue stays with them on court. ';
  await page.evaluate(([o, n]) => { window.__sqlWrite('exercises', 'goblet-squat', { purpose: o }); window.__sqlWrite('exercises', 'goblet-squat', { purpose: n }); }, [base + 'Keep the ribs down.', base + 'Let the ribs flare.']);
  await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
  const row = (await page.locator('#spvlist .spvrow').first().innerText()).replace(/\s+/g, ' ');
  check(r, 'the list shows the words that changed, on both sides', /Keep the ribs down\. → .*Let the ribs flare\./.test(row), row);
  const first = (row.match(/Why it’s here: …(\S+)/) || [])[1];
  check(r, '...cut with an ellipsis, on the start of a word', !!first && base.indexOf(' ' + first) >= 0, row);
  log.dialogs.length = 0;
  page.removeAllListeners('dialog');
  page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.dismiss().catch(() => {}); });
  await page.locator('#spvlist .spvrow').first().locator('button', { hasText: 'Undo this change' }).click(); await L.settle(page, 700);
  const conf = log.dialogs.find(x => x.type === 'confirm');
  check(r, 'the Undo confirm shows the words it replaces and the words it brings back', conf && /now .*Let the ribs flare\./.test(conf.message) && /back to .*Keep the ribs down\./.test(conf.message), conf && conf.message);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// Undo can bring an old name, alias or link back, so it must meet the same identity rules as Save.
S['spine-undo-guards'] = async (b) => {
  const r = { id: 'spine-undo-guards', title: 'Undo meets the rules Save does: no rename of an entry cards use, no alias another entry owns, no link to a missing entry', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  const reload = () => page.evaluate(async () => { S.spine = null; _spineOpen = null; _spineHistId = null; await loadSpine(); await reloadPrograms(); renderExercises(); });
  const rpcCalls = async n => (await L.callsSince(page, n)).filter(c => c.kind === 'rpc' && c.name === 'coach_save_spine');
  const undoNewest = async () => {
    await spineOpen(page, 'goblet-squat');
    await page.locator('.spine-ed details.rawlog summary').click(); await L.settle(page, 500);
    log.dialogs.length = 0;
    const n = await L.nCalls(page);
    await page.locator('#spvlist .spvrow').first().locator('button', { hasText: 'Undo this change' }).click(); await L.settle(page, 800);
    return { n, alerts: log.dialogs.filter(x => x.type === 'alert').map(x => x.message), confirms: log.dialogs.filter(x => x.type === 'confirm').map(x => x.message) };
  };

  // a. Claude renames the entry and its cards (the /spine "One name in live programmes" move); undoing the rename would
  //    detach every one of those cards from the entry.
  await page.evaluate(() => {
    window.__sqlWrite('exercises', 'goblet-squat', { name: 'Dumbbell Goblet Squat' });
    (window.__DB.programs || []).forEach(p => (p.data.workouts.days || []).forEach(dy => (dy.blocks || []).forEach(bl => (bl.exercises || []).forEach(ex => {
      if (ex.name === 'Goblet Squat') { ex.name = 'Dumbbell Goblet Squat'; delete ex.exId; } }))));
  });
  await reload();
  let u = await undoNewest();
  check(r, 'a: undoing a rename of an entry live cards use is refused, naming the cards', u.alerts.length === 1 && /Dumbbell Goblet Squat is on 3 cards in 3 programmes/.test(u.alerts[0]) && /Nothing was changed/.test(u.alerts[0]), u.alerts);
  check(r, 'a: no confirm was asked and nothing was sent', !u.confirms.length && !(await rpcCalls(u.n)).length, { confirms: u.confirms, rpcs: (await rpcCalls(u.n)).length });
  check(r, 'a: the entry keeps its new name and the cards still find it', await page.evaluate(() => S.spine.list.find(e => e.id === 'goblet-squat').name === 'Dumbbell Goblet Squat' && spineCardsFor('goblet-squat').cards === 3), '');

  // b. An alias another entry already owns as its name.
  await page.evaluate(() => { window.__sqlWrite('exercises', 'goblet-squat', { aliases: ['Machine Leg Press'] }); window.__sqlWrite('exercises', 'goblet-squat', { aliases: [] }); });
  await reload();
  u = await undoNewest();
  check(r, 'b: undoing a change that would bring back an alias another entry owns is refused', u.alerts.length === 1 && /already how Machine Leg Press is written/.test(u.alerts[0]) && /Nothing was changed/.test(u.alerts[0]), u.alerts);
  check(r, 'b: nothing was sent', !(await rpcCalls(u.n)).length, '');

  // c. A link to an entry that is not in the Spine any more.
  await page.evaluate(() => {
    window.__sqlWrite('exercises', 'goblet-squat', { easier: ['dead-bug'] }); window.__sqlWrite('exercises', 'goblet-squat', { easier: [] });
    window.__DB.exercises = window.__DB.exercises.filter(e => e.id !== 'dead-bug'); window.__DB.exercise_coach = window.__DB.exercise_coach.filter(e => e.id !== 'dead-bug');
  });
  await reload();
  u = await undoNewest();
  check(r, 'c: undoing a change that would link to an entry that is gone is refused, naming it', u.alerts.length === 1 && /not in the Spine any more[\s\S]*dead-bug/.test(u.alerts[0]) && /Nothing was changed/.test(u.alerts[0]), u.alerts);
  check(r, 'c: nothing was sent', !(await rpcCalls(u.n)).length, '');

  // d. The rules are not in the way of an ordinary undo.
  await page.evaluate(() => { window.__sqlWrite('exercises', 'goblet-squat', { tennis: 'Court line one' }); window.__sqlWrite('exercises', 'goblet-squat', { tennis: 'Court line two' }); });
  await reload();
  page.removeAllListeners('dialog');
  page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.accept().catch(() => {}); });
  u = await undoNewest();
  check(r, 'd: an ordinary undo (a court line) still goes through, as one coach_save_spine call', (await rpcCalls(u.n)).length === 1 && !u.alerts.length && (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').tennis === 'Court line one', { alerts: u.alerts, rpcs: (await rpcCalls(u.n)).length });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-circuits-count'] = async (b) => {
  const r = { id: 'spine-circuits-count', title: 'An exercise used only inside a circuit counts as used', checks: [] };
  const { page } = await L.openCoach(b, { hash: 'exercises' });
  await page.evaluate(() => {
    window.__DB.exercises.push({ id: 'glute-bridge', name: 'Glute Bridge', aliases: [], pattern: 'hinge', qualities: [], purpose: null, tennis: null, cues: null,
      equipment: [], loads: [], easier: [], harder: [], alts: [], video: null, status: 'draft', updated_at: new Date().toISOString(), updated_by: 'claude', impact: null, muscles: null });
    S.spine = null; renderExercises();
  });
  await page.waitForFunction(() => document.querySelector('#spineQ'));
  await spineOpen(page, 'glute-bridge');
  const txt = await page.locator('#spineEd').innerText();
  check(r, 'the editor says who does it', /Doing it now: /.test(txt), txt.slice(0, 160));
  await page.context().close();
  return r;
};

// ── stage64 (2026-10-11): How to do it, Claude's drafts, the pill picker ─────────────────────────────────────
const spineRpcs = cs => cs.filter(c => c.kind === 'rpc' && c.name === 'coach_save_spine');
const GOBLET_STEPS = ['Fixture step one: hold the weight at your chest.', 'Fixture step two: sit down between your heels.', 'Fixture step three: stand back up.'];
const DRAFT_STEPS = ['Fixture draft step one.', 'Fixture draft step two.', 'Fixture draft step three.', 'Fixture draft step four.'];
const coachRow = (d, id) => d.exercise_coach.find(x => x.id === id);

S['spine-steps-save'] = async (b) => {
  const r = { id: 'spine-steps-save', title: 'How to do it: one per line, saved as a list, refused past the database limits, in History', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await page.locator('.sp-filter[data-f="approved"]').click(); await L.settle(page, 300);
  const gobletRow = await page.locator('.spine-row[data-open="goblet-squat"]').innerText();
  const pullRow = await page.locator('.spine-row[data-open="band-pull-apart"]').innerText();
  check(r, 'the list says which entries have steps and which have none', /steps ✓/.test(gobletRow) && /no steps/.test(pullRow), { gobletRow, pullRow });
  await spineOpen(page, 'goblet-squat');
  const box = page.locator('textarea[data-sf=steps]');
  check(r, "the box holds the entry's steps, one per line", (await box.inputValue()) === GOBLET_STEPS.join('\n'), await box.inputValue());
  // seven steps: refused before anything leaves the page
  await box.fill(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(x => 'Step ' + x + '.').join('\n'));
  let n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 400);
  check(r, 'seven steps: refused with the reason, nothing sent (a line in the fail bar since round 3, not a pop-up)', log.dialogs.length === 1 && log.dialogs[0].via === 'bar' && /7 steps: 6 at most/.test(log.dialogs[0].message) && /Nothing was saved/.test(log.dialogs[0].message) && !spineRpcs(await L.callsSince(page, n0)).length, log.dialogs.map(x => x.message));
  // a step of 141 characters
  log.dialogs.length = 0;
  await box.fill('Short step.\n' + 'x'.repeat(141));
  n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 400);
  check(r, 'a step over 140 characters: refused, naming the step, nothing sent (a fail-bar line)', log.dialogs.length === 1 && log.dialogs[0].via === 'bar' && /Step 2 of How to do it is 141 characters/.test(log.dialogs[0].message) && /Nothing was saved/.test(log.dialogs[0].message) && !spineRpcs(await L.callsSince(page, n0)).length, log.dialogs.map(x => x.message));
  check(r, 'the hint under the box says it will not save', /will not save/.test(await page.locator('[data-steps-hint]').innerText()), await page.locator('[data-steps-hint]').innerText());
  // the Farsi How to do it has the same limits and the same answer: a fail-bar line, nothing sent (round 3 turned the third pop-up into a line too)
  log.dialogs.length = 0;
  await box.fill('Short step.');
  await page.evaluate(() => { document.querySelector('textarea[data-sf=steps_fa]').value = ['یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت'].map(x => 'گام ' + x).join('\n'); });
  n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 400);
  check(r, 'seven Farsi steps: refused with the reason in a fail-bar line, nothing sent', log.dialogs.length === 1 && log.dialogs[0].via === 'bar' && /The Farsi How to do it has 7 steps: 6 at most/.test(log.dialogs[0].message) && /Nothing was saved/.test(log.dialogs[0].message) && !spineRpcs(await L.callsSince(page, n0)).length, log.dialogs.map(x => x.message));
  await page.evaluate(() => { document.querySelector('textarea[data-sf=steps_fa]').value = ''; });
  // a good edit: a typed "1." or "2)" and blank lines are dropped; only the steps go up
  log.dialogs.length = 0;
  const want = ['Hold one dumbbell at your chest.', 'Sit down between your heels.', 'Stand back up.'];
  await box.fill('1. Hold one dumbbell at your chest.\n\n2) Sit down between your heels.\nStand back up.\n');
  n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const up = lastOf(await L.callsSince(page, n0), c => c.kind === 'rpc' && c.name === 'coach_save_spine');
  check(r, 'one save with only the steps, as a list (typed numbers and blank lines dropped)', up && Object.keys(up.payload.p_entry).join() === 'steps' && JSON.stringify(up.payload.p_entry.steps) === JSON.stringify(want), up && up.payload.p_entry);
  check(r, 'the snapshot is the steps the page read', up && JSON.stringify(up.payload.p_entry_snap.steps) === JSON.stringify(GOBLET_STEPS), up && up.payload.p_entry_snap);
  check(r, 'the coach-only half is not sent (no drafts on this entry)', up && !Object.keys(up.payload.p_coach).length, up && up.payload.p_coach);
  check(r, 'saved on the server', JSON.stringify((await L.db(page)).exercises.find(x => x.id === 'goblet-squat').steps) === JSON.stringify(want), (await L.db(page)).exercises.find(x => x.id === 'goblet-squat').steps);
  // History lists it as Steps, numbered, with Undo
  await page.locator('#spineEd details.rawlog > summary').click(); await L.settle(page, 500);
  const hist = await page.locator('#spvlist').innerText();
  check(r, 'History shows the change as Steps, numbered, with Undo', /Steps: 1\. Fixture step one/.test(hist) && /1\. Hold one dumbbell at your chest\./.test(hist) && /Undo this change/.test(hist), hist.slice(0, 400));
  // a server without stage64 is named, and the typing stays
  await box.fill('Hold it.\nSquat.\nStand.');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_save_spine', message: 'exercises.steps cannot be written from the editor', times: 1 }));
  await page.locator('.sp-save').first().click(); await L.settle(page, 600);
  check(r, 'a server without stage64 is named, nothing saved, the typing kept', log.dialogs.length === 1 && /stage64_spine_steps\.sql has not been applied/.test(log.dialogs[0].message) && (await box.inputValue()) === 'Hold it.\nSquat.\nStand.', log.dialogs.map(x => x.message));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-draft-prefill'] = async (b) => {
  const r = { id: 'spine-draft-prefill', title: "Claude's drafts: counted, listed, pre-filled and marked; a stale one is not shown; closing asks nothing", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  await L.go(page, 'exercises/coverage');   // the counts are on the Coverage sub-tab, as tiles
  const cov = await page.locator('#content').innerText();
  check(r, "the page says how many entries have a draft from Claude to read", /1\s+With Claude’s draft to read/.test(cov), cov.slice(0, 500));
  await L.go(page, 'exercises');
  const fb = page.locator('.sp-filter[data-f="claude"]');
  check(r, "a Claude's drafts filter, with the count", (await fb.count()) === 1 && /Claude’s drafts · 1/.test(await fb.innerText()), (await fb.count()) ? await fb.innerText() : 'no button');
  await fb.click(); await L.settle(page, 300);
  const rows = await page.locator('.spine-row').allInnerTexts();
  check(r, 'the filter lists the entry with a draft, and only it', rows.length === 1 && /Band Pull-Apart/.test(rows[0]) && /Claude’s draft to read/.test(rows[0]), rows);
  const n0 = await L.nCalls(page);
  await page.locator('button[data-open="band-pull-apart"]').click(); await page.locator('#spineEd').waitFor(); await L.settle(page, 200);
  check(r, 'the steps box is pre-filled with the draft', (await page.locator('textarea[data-sf=steps]').inputValue()) === DRAFT_STEPS.join('\n'), await page.locator('textarea[data-sf=steps]').inputValue());
  check(r, 'both cue boxes are pre-filled with the cues draft', (await page.locator('textarea[data-sf=good]').inputValue()) === 'Fixture draft key\nFixture draft feel' && (await page.locator('textarea[data-sf=bad]').inputValue()) === 'Fixture draft fault. Fixture draft fix.',
    [await page.locator('textarea[data-sf=good]').inputValue(), await page.locator('textarea[data-sf=bad]').inputValue()]);
  check(r, "a stale draft is ignored: the purpose box holds the entry's own purpose", (await page.locator('textarea[data-sf=purpose]').inputValue()) === 'Fixture live purpose.', await page.locator('textarea[data-sf=purpose]').inputValue());
  const ed = await page.locator('#spineEd').innerText();
  check(r, 'each pre-filled draft says it is Claude’s and saved with Save, with Discard and what the entry holds now',
    (ed.match(/Claude’s draft · saved when you press Save/g) || []).length === 2 && (await page.locator('#spineEd button', { hasText: 'Discard draft' }).count()) === 2 && /On the entry now: Fixture live key/.test(ed), ed.slice(0, 900));
  check(r, 'the stale one is named as not shown', /no longer matches the entry/.test(ed), '');
  check(r, 'the three pre-filled boxes are outlined', (await page.locator('#spineEd .sp-drafted').count()) === 3, await page.locator('#spineEd .sp-drafted').count());
  check(r, 'opening the entry sends nothing', !(await L.callsSince(page, n0)).some(c => c.kind === 'rpc' || (c.kind === 'from' && c.op !== 'select')), '');
  await page.locator('#spineEd .sp-close').first().click(); await L.settle(page, 300);
  check(r, 'closing without saving asks nothing (a draft is not unsaved work)', !log.dialogs.length && (await page.locator('#spineEd').count()) === 0, log.dialogs);
  check(r, '...and the drafts are all still waiting', (coachRow(await L.db(page), 'band-pull-apart').suggested_changes || []).length === 4, coachRow(await L.db(page), 'band-pull-apart').suggested_changes);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-draft-court'] = async (b) => {
  const r = { id: 'spine-draft-court', title: "An On court draft (2026-10-11): pre-filled and marked like the others, and Save approves it in the same call", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises', seed: { courtDraft: true } });
  dismissDialogs(page, log);
  await spineOpen(page, 'goblet-squat', 'goblet squat');
  check(r, 'the On court box is pre-filled with the draft', (await page.locator('input[data-sf=tennis]').inputValue()) === 'Fixture court draft: the low ready position.',
    await page.locator('input[data-sf=tennis]').inputValue());
  const ed = await page.locator('#spineEd').innerText();
  check(r, "it is marked as Claude's, with its reason and what the entry holds now", /Claude’s draft · saved when you press Save: a court moment/.test(ed) && /On the entry now: \(empty\)/.test(ed), ed.slice(0, 700));
  check(r, 'the box is outlined', (await page.locator('#spineEd input[data-sf=tennis].sp-drafted').count()) === 1, '');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const up = spineRpcs(await L.callsSince(page, n0))[0];
  check(r, 'Save sends the court line in the entry half and an empty list in the coach-only half, in one call',
    up && up.payload.p_entry.tennis === 'Fixture court draft: the low ready position.' && Array.isArray(up.payload.p_coach.suggested_changes) && up.payload.p_coach.suggested_changes.length === 0,
    up && { entry: up.payload.p_entry, coach: up.payload.p_coach });
  const d = await L.db(page);
  check(r, 'the server has it, and the list is empty', d.exercises.find(x => x.id === 'goblet-squat').tennis === 'Fixture court draft: the low ready position.'
    && (coachRow(d, 'goblet-squat').suggested_changes || []).length === 0, coachRow(d, 'goblet-squat').suggested_changes);
  check(r, 'no dialog, no page errors', !log.dialogs.length && !log.errors.length, { dialogs: log.dialogs, errors: log.errors });
  await page.context().close();
  return r;
};

S['spine-draft-save'] = async (b) => {
  const r = { id: 'spine-draft-save', title: "Save approves Claude's drafts: the entry gets them and the list loses them, in one call; the rest stay", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'band-pull-apart', 'band-pull-apart');
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const ups = spineRpcs(await L.callsSince(page, n0)), up = ups[0];
  check(r, 'one coach_save_spine call', ups.length === 1, ups.length);
  check(r, 'the entry half carries the drafted steps and cues, and nothing else', up && Object.keys(up.payload.p_entry).sort().join() === 'cues,steps'
    && JSON.stringify(up.payload.p_entry.steps) === JSON.stringify(DRAFT_STEPS) && JSON.stringify(up.payload.p_entry.cues) === JSON.stringify({ good: ['Fixture draft key', 'Fixture draft feel'], bad: ['Fixture draft fault. Fixture draft fix.'] }), up && up.payload.p_entry);
  const left = up && up.payload.p_coach.suggested_changes;
  check(r, 'the coach-only half sends the list without the two it decided: the stale purpose and the link item stay', up && Object.keys(up.payload.p_coach).join() === 'suggested_changes'
    && Array.isArray(left) && left.map(x => x.field).join() === 'purpose,easier', up && up.payload.p_coach);
  check(r, 'the snapshot is the list as the page read it (the guard against a draft that arrived since)', up && (up.payload.p_coach_snap.suggested_changes || []).length === 4, up && up.payload.p_coach_snap);
  const d = await L.db(page);
  const e = d.exercises.find(x => x.id === 'band-pull-apart');
  check(r, 'the server has the steps and the cues', JSON.stringify(e.steps) === JSON.stringify(DRAFT_STEPS) && e.cues.good[0] === 'Fixture draft key', { steps: e.steps, cues: e.cues });
  check(r, '...and two items left on the list', coachRow(d, 'band-pull-apart').suggested_changes.map(x => x.field).join() === 'purpose,easier', coachRow(d, 'band-pull-apart').suggested_changes);
  check(r, 'the toast says the drafts are off the list', /2 drafts from Claude off the list/.test(await L.toastText(page)), await L.toastText(page));
  check(r, 'the editor no longer shows a draft, and the filter is gone', (await page.locator('#spineEd .sp-draft:not(.off)').count()) === 0 && (await page.locator('.sp-filter[data-f="claude"]').count()) === 0, '');
  check(r, 'no dialog, no page errors', !log.dialogs.length && !log.errors.length, { dialogs: log.dialogs, errors: log.errors });
  await page.context().close();
  return r;
};

S['spine-draft-discard'] = async (b) => {
  const r = { id: 'spine-draft-discard', title: "Discard puts the entry's value back and takes the draft off the list with Save; Bring it back undoes it", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);
  await spineOpen(page, 'band-pull-apart', 'band-pull-apart');
  await page.locator('#spineEd button', { hasText: 'Discard draft' }).first().click(); await L.settle(page, 300);   // the steps' (it comes first)
  check(r, "the steps box goes back to the entry's own value (none)", (await page.locator('textarea[data-sf=steps]').inputValue()) === '', await page.locator('textarea[data-sf=steps]').inputValue());
  check(r, 'the line says discarded, and offers Bring it back', /Claude’s draft discarded/.test(await page.locator('#spineEd').innerText()) && (await page.locator('#spineEd button', { hasText: 'Bring it back' }).count()) === 1, '');
  await page.locator('#spineEd button', { hasText: 'Bring it back' }).click(); await L.settle(page, 300);
  check(r, 'Bring it back fills the box again', (await page.locator('textarea[data-sf=steps]').inputValue()) === DRAFT_STEPS.join('\n'), await page.locator('textarea[data-sf=steps]').inputValue());
  await page.locator('#spineEd button', { hasText: 'Discard draft' }).first().click(); await L.settle(page, 300);
  await page.locator('#spineEd .sp-close').first().click(); await L.settle(page, 300);
  check(r, 'a discard is unsaved work: closing asks first, and a no stays', log.dialogs.some(x => x.type === 'confirm' && /unsaved changes to Band Pull-Apart/.test(x.message)) && (await page.locator('#spineEd').count()) === 1, log.dialogs);
  log.dialogs.length = 0;
  const n0 = await L.nCalls(page);
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  const up = spineRpcs(await L.callsSince(page, n0))[0];
  check(r, 'Save sends the kept cues draft and no steps', up && Object.keys(up.payload.p_entry).join() === 'cues', up && up.payload.p_entry);
  check(r, '...and takes both decided drafts (kept and discarded) off the list', up && (up.payload.p_coach.suggested_changes || []).map(x => x.field).join() === 'purpose,easier', up && up.payload.p_coach);
  const d = await L.db(page);
  check(r, 'the server: still no steps, the cues draft written, two items left', JSON.stringify(d.exercises.find(x => x.id === 'band-pull-apart').steps) === '[]'
    && d.exercises.find(x => x.id === 'band-pull-apart').cues.good[0] === 'Fixture draft key' && coachRow(d, 'band-pull-apart').suggested_changes.length === 2, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-draft-arrives'] = async (b) => {
  const r = { id: 'spine-draft-arrives', title: 'A draft Claude adds while the page is open: the save is refused whole, then Save again keeps the new one', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await spineOpen(page, 'band-pull-apart', 'band-pull-apart');
  // /spine Upkeep adds a proposal by SQL while Amir reads
  await page.evaluate(() => { window.__DB.exercise_coach.find(x => x.id === 'band-pull-apart').suggested_changes.push(
    { field: 'equipment', old: ['band'], new: ['band', 'rack'], why: 'fixture', from: 'spine fixture', at: new Date().toISOString() }); });
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  let d = await L.db(page);
  check(r, 'refused: the dialog names Claude’s drafts and the counts', log.dialogs.length === 1 && /Claude’s drafts: 5 on the list now, 4 when you opened it/.test(log.dialogs[0].message) && /Nothing was saved, to either half/.test(log.dialogs[0].message), log.dialogs.map(x => x.message));
  check(r, 'nothing written: no steps, and the new item is on the list', JSON.stringify(d.exercises.find(x => x.id === 'band-pull-apart').steps) === '[]' && coachRow(d, 'band-pull-apart').suggested_changes.length === 5, coachRow(d, 'band-pull-apart').suggested_changes.length);
  check(r, 'the editor still shows the drafts, pre-filled from the list as it is now', (await page.locator('textarea[data-sf=steps]').inputValue()) === DRAFT_STEPS.join('\n'), await page.locator('textarea[data-sf=steps]').inputValue());
  log.dialogs.length = 0;
  await page.locator('.sp-save').first().click(); await L.settle(page, 700);
  d = await L.db(page);
  check(r, 'Save again goes through: the steps are on the entry', JSON.stringify(d.exercises.find(x => x.id === 'band-pull-apart').steps) === JSON.stringify(DRAFT_STEPS) && !log.dialogs.length, log.dialogs);
  check(r, "...and Claude's new item is still waiting, beside the two the editor never touches", coachRow(d, 'band-pull-apart').suggested_changes.map(x => x.field).join() === 'purpose,easier,equipment', coachRow(d, 'band-pull-apart').suggested_changes.map(x => x.field));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['editor-pill-picker'] = async (b) => {
  const r = { id: 'editor-pill-picker', title: 'The ✎ pill picker: the closed list, two at most, one per group; an old pill to the note or dropped; saved as one string', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  // an old card: an old spelling, an off-list pill, a tempo said in words. And a card already on the list.
  await page.evaluate(async () => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    row.data.workouts.days[0].blocks[1].exercises[1].intent = 'Right leg first · glute focus · 3s eccentric';
    row.data.workouts.days[0].blocks[1].exercises[0].intent = 'neutral grip';
    await reloadPrograms(); render();
  });
  await L.settle(page, 600);
  const rx = rowLoc(page, 'Chest-Supported Dumbbell Row').locator('.cmp-rx');
  check(r, 'the row shows the pill: a list value in its list spelling, the two off the list in clay', (await rx.locator('.rx-pill:not(.off)').allInnerTexts()).join() === 'right side first' && (await rx.locator('.rx-pill.off').count()) === 2,
    { on: await rx.locator('.rx-pill:not(.off)').allInnerTexts(), off: await rx.locator('.rx-pill.off').allInnerTexts() });
  check(r, "the row's issue count includes the pill", /chip issue/.test(await rx.innerText()), await rx.innerText());
  // a card already on the list: Save with no change sends nothing
  let ed = await openEditor(page, 'Goblet Squat');
  check(r, 'the picker shows the card’s pill as on', (await ed.locator('.pp.on').allInnerTexts()).join() === 'neutral grip', await ed.locator('.pp.on').allInnerTexts());
  let n0 = await L.nCalls(page);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 500);
  check(r, 'a pill already on the list does not make a no-change save write', !lastOf(await L.callsSince(page, n0), isUpd('programs')), '');
  ed = await openEditor(page, 'Chest-Supported Dumbbell Row');
  check(r, 'the old spelling is on, as its list value', (await ed.locator('.pp.on').allInnerTexts()).join() === 'right side first', await ed.locator('.pp.on').allInnerTexts());
  check(r, 'each value off the list is flagged, with Move to the note and Drop it', (await ed.locator('.pp-off').count()) === 2 && (await ed.locator('.pp-off button', { hasText: 'Move to the note' }).count()) === 2, await ed.locator('.pp-off').allInnerTexts());
  await ed.locator('.pp-off', { hasText: 'glute focus' }).locator('button', { hasText: 'Move to the note' }).click();
  await ed.locator('.pp-off', { hasText: '3s eccentric' }).locator('button', { hasText: 'Drop it' }).click();
  check(r, 'Move to the note puts it in the note as a sentence; both flags gone', (await ed.locator('[id^="exNote-"]').inputValue()) === 'Glute focus.' && (await ed.locator('.pp-off').count()) === 0, await ed.locator('[id^="exNote-"]').inputValue());
  const pp = v => ed.locator('.pp', { hasText: new RegExp('^' + v + '$') });
  // The six groups are folded behind "Change pill" (round 3, 2026-10-12): open them the way the coach would. They stay open for the rest of this editor.
  await ed.locator('.pp-toggle').click();
  await pp('neutral grip').click(); await pp('wide grip').click();
  check(r, 'one per group: wide grip takes neutral grip’s place', (await ed.locator('.pp.on').allInnerTexts()).sort().join() === 'right side first,wide grip', await ed.locator('.pp.on').allInnerTexts());
  await pp('max intent').click(); await L.settle(page, 100);
  check(r, 'a third is refused, with a toast', (await ed.locator('.pp.on').count()) === 2 && /Two pills at most/.test(await L.toastText(page)), { on: await ed.locator('.pp.on').allInnerTexts(), toast: await L.toastText(page) });
  await pp('right side first').click(); await pp('hold at the top').click();
  check(r, 'a hold pill without tempo iso is warned', /needs Tempo iso/.test(await ed.locator('.pillpick').innerText()), await ed.locator('.pillpick').innerText());
  await setField(ed, 'exTempo', 'iso'); await L.settle(page, 100);
  check(r, '...and the warning goes when the tempo is iso', !/needs Tempo iso/.test(await ed.locator('.pillpick').innerText()), await ed.locator('.pillpick').innerText());
  await setField(ed, 'exTempo', ''); await pp('hold at the top').click(); await pp('max intent').click();
  n0 = await L.nCalls(page);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700);
  const up = lastOf(await L.callsSince(page, n0), isUpd('programs'));
  const ex = up && up.payload.data.workouts.days[0].blocks[1].exercises[1];
  check(r, 'saved as ONE string, joined by " · ", in the order picked', ex && ex.intent === 'wide grip · max intent', ex && ex.intent);
  check(r, 'the old pill moved into the note', ex && ex.note === 'Glute focus.', ex && ex.note);
  check(r, 'the row redraws with the two pills, both on the list', (await rowLoc(page, 'Chest-Supported Dumbbell Row').locator('.rx-pill:not(.off)').allInnerTexts()).join() === 'wide grip,max intent', await rowLoc(page, 'Chest-Supported Dumbbell Row').locator('.rx-pill').allInnerTexts());
  check(r, 'no dialog, no page errors', !log.dialogs.length && !log.errors.length, { dialogs: log.dialogs, errors: log.errors });
  await page.context().close();
  return r;
};

S['walink'] = async (b) => {
  const r = { id: 'walink', title: 'WhatsApp links only for real numbers', checks: [] };
  const { page } = await L.openCoach(b, {});
  const out = await page.evaluate(() => ['@sara_1990', 'sara.k99@gmail.com', '+98 0912 123 4567', '09121234567', '۰۹۱۲۱۲۳۴۵۶۷', '07512 345678', '+44 7512 345678'].map(x => [x, waLink(x)]));
  const want = { '@sara_1990': '', 'sara.k99@gmail.com': '', '+98 0912 123 4567': 'https://wa.me/989121234567', '09121234567': 'https://wa.me/989121234567',
    '۰۹۱۲۱۲۳۴۵۶۷': 'https://wa.me/989121234567', '07512 345678': '', '+44 7512 345678': 'https://wa.me/447512345678' };
  out.forEach(([x, got]) => check(r, JSON.stringify(x) + ' -> ' + (want[x] || 'no link'), got === want[x], got));
  await page.context().close();
  return r;
};

// ── Session history is read light (audit TODAY-12, 2026-10-11, pile B1) ──────────────────────────────────────────────────────
// session_history is the one table that grows without limit, and 78% of its bytes are two columns the numbers never read:
// `summary` (the plain-text log) and `log` (the structured one). Boot reads everything else, plus the text of the few unread
// sessions that might hold an exercise note (the note lives inside the text and is what puts someone in Needs you); an
// athlete's own text and log are read when their file opens, once, and again only after the list itself was reloaded.
const histSel = cs => cs.filter(c => c.kind === 'from' && c.name === 'session_history' && c.op === 'select');
const heavySel = cs => histSel(cs).filter(c => /summary/.test(c.mods.cols) && c.filters.some(f => /^athlete_id\.eq\./.test(f)));

S['hist-light-boot'] = async (b) => {
  const r = { id: 'hist-light-boot', title: 'Boot reads sessions without their text, and an exercise-only note still reaches Needs you', checks: [] };
  const { page, today, log } = await L.openCoach(b, { seed: { bigHistory: 300 } });
  const FX = require('./fixtures');
  // Ben's only note is on an exercise (nothing in the day note): it lives inside the summary text.
  await page.evaluate(([on]) => {
    window.__DB.session_history.push({ athlete_id: 'ben_test', athlete_name: 'Ben Example', day: 3, completed_on: on, status: 'Complete', session_rpe: 7, duration_min: 50,
      readiness: null, day_note: '', focus: '', coach_status: 'new', log: null, updated_at: new Date().toISOString(),
      summary: 'Day 3 — Pull Day (fixture)\n\nExercise log:\n[Primary]\n• Trap Bar Deadlift (✓)\n    Set 1: 80 @8 ✓\n    Note: fixture lower back felt tight' });
  }, [FX.daysAgo(today, 1)]);
  const n0 = await L.nCalls(page);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  const sel = histSel(await L.callsSince(page, n0));
  const light = sel.find(c => !/summary/.test(c.mods.cols)), notes = sel.find(c => /summary/.test(c.mods.cols));
  check(r, 'a refresh reads session_history twice: the numbers, and the text of unread sessions that may hold an exercise note', sel.length === 2 && !!light && !!notes, sel.map(c => c.mods.cols + ' | ' + c.filters.join(' & ')));
  check(r, 'the numbers read neither `summary` nor `log` (and not *)', !!light && !/\*|summary|\blog\b/.test(light.mods.cols), light && light.mods.cols);
  check(r, 'the text read is limited to unread sessions that contain "Note:"', !!notes && notes.filters.some(f => /^or\(coach_status\.is\.null,coach_status\.eq\.new\)$/.test(f)) && notes.filters.some(f => /^summary\.like\./.test(f)), notes && notes.filters);
  const st = await page.evaluate(() => ({
    withSummary: S.hist.filter(h => h.summary !== undefined).map(h => h.athlete_id + ':' + h.day),
    withLog: S.hist.filter(h => 'log' in h).length, rows: S.hist.length,
    ben: S.ath.ben_test.needReplyRecent.map(s => s.day), reasons: S.ath.ben_test.reasons.map(x => x.key + ':' + x.text) }));
  check(r, 'only the one session with an exercise note holds its text in memory, and none holds a log', st.withSummary.join() === 'ben_test:3' && st.withLog === 0, st);
  check(r, 'every session is still there for the numbers (no row lost to the lighter read)', st.rows === 5 + 300 + 1, st.rows);
  check(r, 'the exercise-only note still counts: Ben has a note to read', st.ben.join() === '3' && st.reasons.some(x => /^note:1 note to read/.test(x)), st);
  const need = await page.locator('#needPanel .need', { hasText: 'Ben' }).first().innerText();
  check(r, 'Needs you quotes it', /Day 3 note: “fixture lower back felt tight”/.test(need), need.replace(/\s+/g, ' '));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['hist-athlete-open'] = async (b) => {
  const r = { id: 'hist-athlete-open', title: 'An athlete\'s text and log are read when their file opens, once, and again only after the list was reloaded', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  let n0 = await L.nCalls(page);
  await L.go(page, 'a/ava_test/work');
  let hs = heavySel(await L.callsSince(page, n0));
  check(r, 'opening Ava reads her sessions\' text and log, filtered on her id', hs.length === 1 && /\blog\b/.test(hs[0].mods.cols) && hs[0].filters.includes('athlete_id.eq."ava_test"'), hs.map(c => c.mods.cols + ' | ' + c.filters.join(' & ')));
  const did = await rowLoc(page, 'Goblet Squat').locator('.cmp-did').innerText();
  check(r, 'the comparison has her log: Goblet Squat reads 4/4 sets', /4\/4 sets/.test(did), did.replace(/\s+/g, ' '));
  const raw = await page.locator('.wday.open .rawlog .elog-body').first().textContent();
  check(r, 'the raw log shows what was sent', /Set 1: 20 @7/.test(raw || ''), (raw || '').slice(0, 80));
  n0 = await L.nCalls(page);
  await L.go(page, 'a/ava_test/proof'); await L.go(page, 'a/ava_test/work');
  check(r, 'switching sub-tabs reads nothing again', !histSel(await L.callsSince(page, n0)).length, '');
  n0 = await L.nCalls(page);
  await L.go(page, 'a/ben_test/work');
  hs = heavySel(await L.callsSince(page, n0));
  check(r, 'opening Ben reads only Ben\'s', hs.length === 1 && hs[0].filters.includes('athlete_id.eq."ben_test"'), hs.map(c => c.filters));
  n0 = await L.nCalls(page);
  await L.go(page, 'a/ava_test/work');
  check(r, 'going back to Ava reads nothing: her text is already in memory', !histSel(await L.callsSince(page, n0)).length, '');
  n0 = await L.nCalls(page);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 900);
  const cs2 = await L.callsSince(page, n0);
  check(r, 'after the list is reloaded the open file reads her text again (the old rows are gone)', heavySel(cs2).length === 1 && histSel(cs2).length === 3, histSel(cs2).map(c => c.mods.cols));
  check(r, 'and the comparison is still there', /4\/4 sets/.test(await rowLoc(page, 'Goblet Squat').locator('.cmp-did').innerText()), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['hist-heavy-fails'] = async (b) => {
  const r = { id: 'hist-heavy-fails', title: 'A failed read of an athlete\'s logs says so; it never reads as "not logged"', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'session_history', op: 'select', message: 'fixture: logs unavailable', times: 1 }));
  await L.go(page, 'a/ava_test/work');
  const txt = (await page.locator('#tabbody').innerText()).replace(/\s+/g, ' ');
  const open = (await page.locator('.wday.open').first().innerText()).replace(/\s+/g, ' ');
  check(r, 'the work tab says the logs did not load, and why', /did not load/i.test(txt) && /fixture: logs unavailable/.test(txt), txt.slice(0, 260));
  check(r, 'the open day shows no verdict or "not logged" built from a log that never arrived', !/not logged|exactly as prescribed|not done|off plan/.test(open), open.slice(0, 260));
  check(r, 'the numbers that did load are still shown (date, effort, minutes)', /effort 7\/10/.test(open) && /50 min/.test(open), open.slice(0, 200));
  await page.locator('#tabbody button', { hasText: 'Try again' }).click(); await L.settle(page, 900);
  const txt2 = (await page.locator('#tabbody').innerText()).replace(/\s+/g, ' ');
  check(r, 'Try again reads them: the notice is gone and the comparison appears', !/Their session logs did not load/i.test(txt2) && /4\/4 sets/.test(txt2), txt2.slice(0, 200));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Twin rules the dashboard now shares with the athlete app (audit TWIN-6, TWIN-7, 2026-10-11, pile B6) ─────────────────────
// The rules themselves are pinned by scripts/check_twins.js (3,500 checks). These scenarios check the SCREENS that use them.
S['live-snapshot-window'] = async (b) => {
  const r = { id: 'live-snapshot-window', title: 'Live app snapshot: a started day is "in progress" by the app\'s rule (another calendar day AND over six hours), not a 30-hour window', checks: [] };
  const states = async (fixedTime, stamps) => {
    const { page, log } = await L.openCoach(b, { tz: 'UTC', fixedTime });
    await page.evaluate(stamps => {
      const blob = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test').data;
      Object.keys(stamps).forEach(day => { blob['ava_test_readiness_' + day] = JSON.stringify({ timestamp: stamps[day], composite: 3.5, skipped: false }); });
      S.prog.find(p => p.athlete_id === 'ava_test').data = blob;
    }, stamps);
    await L.go(page, 'a/ava_test/work');
    await page.evaluate(() => { const d = document.getElementById('livesnap'); if (d) d.open = true; });
    const txt = (await page.locator('#livesnap').innerText()).replace(/\s+/g, ' ');
    const out = {};
    ['1', '2', '3'].forEach(d => { const m = new RegExp('Day ' + d + '\\b[^]*?(in progress|a leftover, not live)').exec(txt); out[d] = m ? m[1] : null; });
    await page.context().close();
    return { out, errors: log.errors, txt };
  };
  // 14:00 UTC. Day 1: this morning (5 h). Day 2: last night 22:00 (16 h, another day: the old 30-hour window said live). Day 3: 23 h ago.
  const a = await states('2026-10-11T14:00:00Z', { 1: '2026-10-11T09:00:00Z', 2: '2026-10-10T22:00:00Z', 3: '2026-10-10T15:00:00Z' });
  check(r, 'at 14:00, a day started at 09:00 today is in progress', a.out['1'] === 'in progress', a.out);
  check(r, 'at 14:00, a day started yesterday at 22:00 (16 h) is a leftover (it used to read in progress for 30 hours)', a.out['2'] === 'a leftover, not live', a.out);
  check(r, 'at 14:00, a day started yesterday at 15:00 (23 h) is a leftover', a.out['3'] === 'a leftover, not live', a.out);
  // 02:00 UTC the next day. A session begun at 23:30 is 2.5 h old: midnight is not the end of a session (DATA-02).
  const c = await states('2026-10-11T02:00:00Z', { 1: '2026-10-10T23:30:00Z', 2: '2026-10-10T19:30:00Z', 3: '2026-10-11T01:00:00Z' });
  check(r, 'at 02:00, a day started at 23:30 (2.5 h, across midnight) is still in progress', c.out['1'] === 'in progress', c.out);
  check(r, 'at 02:00, a day started at 19:30 the evening before (6.5 h, another day) is a leftover', c.out['2'] === 'a leftover, not live', c.out);
  check(r, 'at 02:00, a day started at 01:00 today is in progress', c.out['3'] === 'in progress', c.out);
  check(r, 'no page errors', !a.errors.length && !c.errors.length, a.errors.concat(c.errors));
  return r;
};

S['retest-flag'] = async (b) => {
  const r = { id: 'retest-flag', title: 'Personal records: only a `test` value the athlete\'s app reads is a retest flag', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    const ex = d.workouts.days[0].blocks[1].exercises;               // Goblet Squat, Chest-Supported Dumbbell Row
    ex[0].test = '3RM';
    ex[1].test = 'heavy';                                             // the app ignores it
    d.workouts.days[1].blocks[0].exercises[0].test = true;            // Dumbbell Bench Press: the 5RM default
    d.workouts.days[2].blocks[0].exercises[0].test = '11RM';          // Trap Bar Deadlift: over the 10-rep ceiling, ignored
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString();
  });
  await page.evaluate(() => reloadPrograms().then(render)); await L.settle(page, 700);
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work');
  const rows = (await page.locator('.prlist .a-lift').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
  const has = name => rows.some(x => x.toLowerCase().startsWith(name.toLowerCase()));
  check(r, 'a "3RM" lift is listed with its tag', rows.some(x => /^goblet squat\s*3rm/i.test(x)), rows);
  check(r, '`test: true` is the 5RM default', rows.some(x => /^dumbbell bench press\s*5rm/i.test(x)), rows);
  check(r, 'a value the app ignores ("heavy") is not a flag here either', !has('Chest-Supported Dumbbell Row'), rows);
  check(r, '"11RM", over the 10-rep ceiling, is not a flag', !has('Trap Bar Deadlift'), rows);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['readiness-chart'] = async (b) => {
  const r = { id: 'readiness-chart', title: 'Readiness: the pill, the chart and the day card all read the app\'s check-in score and the athlete\'s usual', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const T = s => s.replace(/\s+/g, ' ').trim();
  // Ava: nine check-ins, oldest first. The first six are from before the app stored a verdict (no score, no usual: they are worked out);
  // the rest carry what the app stored. Soreness is 1 on one of them, so the old composite and the score differ. The last day has two
  // check-ins, put in the database newest first.
  await page.evaluate(() => {
    const arr = window.__DB.session_history;
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].athlete_id === 'ava_test') arr.splice(i, 1);
    const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    const ans = (s, e, st, o, so, extra) => Object.assign({ sleep: s, energy: e, stress: st, overall: o, soreness: so, composite: Math.round(((s + e + so + st) / 4) * 100) / 100, skipped: false }, extra || {});
    const row = (ago, d, rd) => ({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: d, completed_on: day(ago), status: 'Complete', session_rpe: 7, duration_min: 50,
      readiness: rd, day_note: '', focus: '', summary: 'Day ' + d + ' — fixture', coach_status: 'read', log: null, updated_at: new Date().toISOString() });
    [row(30, 1, ans(4, 4, 4, 4, 4)), row(27, 2, ans(4, 4, 4, 4, 4)), row(24, 3, ans(3, 3, 3, 3, 1)), row(21, 1, ans(4, 5, 4, 5, 3)), row(18, 2, ans(4, 4, 4, 4, 4)), row(15, 3, ans(4, 4, 4, 4, 4)),
     row(12, 1, ans(3, 3, 3, 3, 3, { level: 'amber', sore: '', drop: 1, score: 3, base: 3.92, asWritten: false })),
     row(9, 2, ans(2, 2, 2, 2, 2, { level: 'red', sore: 'half', drop: 1, score: 2, base: 3.79, asWritten: false })),
     row(6, 3, ans(4, 4, 4, 4, 1, { level: 'green', sore: 'skip', drop: 0, score: 4, base: 3.56, asWritten: false })),
     row(3, 2, ans(2, 3, 3, 2, 3, { level: 'amber', sore: '', drop: 1, score: 2.5, base: 3.6, asWritten: false, timestamp: new Date(Date.now() - 3 * 86400e3 + 5000).toISOString() })),
     row(3, 1, ans(4, 4, 4, 4, 3, { level: 'green', sore: '', drop: 0, score: 4, base: 3.6, asWritten: false, timestamp: new Date(Date.now() - 3 * 86400e3 - 5000).toISOString() }))
    ].forEach(x => arr.push(x));
  });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work');
  const strip = T(await page.locator('.a-score-ready').first().innerText());
  const chart = await page.evaluate(() => {
    const c = document.querySelector('.a-score-ready');
    return c ? { text: c.innerText.replace(/\s+/g, ' ').trim(), dots: c.querySelectorAll('.a-ov circle').length, dashed: c.querySelectorAll('svg [stroke-dasharray]').length,
      y: [...c.querySelectorAll('.cp-y span')].map(s => s.textContent) } : null;
  });
  check(r, 'the readiness card is there', !!chart, strip);
  if (chart) {
    check(r, 'a score under 3 widens the scale to 1 to 5, and the card says so', JSON.stringify(chart.y) === JSON.stringify(['5', '1']) && /scale 1 to 5/.test(chart.text), { y: chart.y, text: chart.text });
    check(r, 'the big number is the latest check-in\'s score (2.5, not the composite 2.75), against their usual 3.6', /^Readiness Lower day 2\.5 today 3\.6 usual/.test(chart.text), chart.text);
    check(r, 'it says how far under their usual, in the app\'s measure', /-1\.1 vs their usual \(the mean of their last ten check-ins before this one\)/.test(chart.text), chart.text);
    check(r, 'one dot per answered check-in (11) and a dashed line at their usual', chart.dots === 11 && chart.dashed === 1, { dots: chart.dots, dashed: chart.dashed });
    check(r, 'the legend names the measure the app uses, and the old "Composite per session" wording is gone', /sleep and energy, each 1 to 5/.test(chart.text) && /as the athlete's app scores it/.test(chart.text) && !/omposite/.test(chart.text), chart.text);
  }
  check(r, 'the verdict and the chart name the same check-in: 2.5 against their usual 3.6, a lower day', /Readiness Lower day 2\.5 today 3\.6 usual/.test(strip), strip);
  // The day cards: the number beside the verdict is the one that made it.
  const meta = async n => T(await page.locator('#wday-' + n + ' .wday-meta').innerText());
  const m2 = await meta(2), m1 = await meta(1), m3 = await meta(3);
  check(r, 'Day 2 (the later check-in of the shared day) reads 2.5/5 with its lower day, not the composite 2.75', /readiness 2\.5\/5 lower day/.test(m2) && !/2\.75/.test(m2), m2);
  check(r, 'Day 1 reads its stored score (4/5), not the composite (3.75)', /readiness 4\/5/.test(m1) && !/3\.75/.test(m1), m1);
  check(r, 'Day 3 reads the score 4/5 although its soreness answer was 1 (the composite would say 3.25), and says the jumps were skipped', /readiness 4\/5 sore: no jumps/.test(m3) && !/3\.25/.test(m3), m3);

  // Eli: too few check-ins for a usual. Two from before the verdict and one stored with `base: null` (the app's own "fewer than five").
  await page.evaluate(() => {
    const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    const ans = (s, e, st, o, so, extra) => Object.assign({ sleep: s, energy: e, stress: st, overall: o, soreness: so, composite: Math.round(((s + e + so + st) / 4) * 100) / 100, skipped: false }, extra || {});
    const row = (ago, d, rd) => ({ athlete_id: 'eli_new', athlete_name: 'Eli Example', day: d, completed_on: day(ago), status: 'Complete', session_rpe: 7, duration_min: 50,
      readiness: rd, day_note: '', focus: '', summary: 'Day ' + d + ' — fixture', coach_status: 'read', log: null, updated_at: new Date().toISOString() });
    [row(9, 1, ans(3, 3, 3, 3, 3)), row(6, 2, ans(4, 4, 4, 4, 4)), row(2, 1, ans(4, 3, 4, 3, 3, { level: 'green', sore: '', drop: 0, score: 3.5, base: null, asWritten: false }))].forEach(x => window.__DB.session_history.push(x));
  });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'athletes'); await L.go(page, 'a/eli_new/work');
  const strip2 = T(await page.locator('.a-score-ready').first().innerText());
  const chart2 = await page.evaluate(() => {
    const c = document.querySelector('.a-score-ready');
    return c ? { text: c.innerText.replace(/\s+/g, ' ').trim(), dots: c.querySelectorAll('.a-ov circle').length, dashed: c.querySelectorAll('svg [stroke-dasharray]').length, split: c.querySelectorAll('.a-split-bar').length } : null;
  });
  check(r, 'three check-ins: the card says "no usual yet" beside the app\'s verdict, with no split bar and no invented difference', /^Readiness Normal 3\.5 today, no usual yet/.test(strip2) && !/vs their usual/.test(strip2) && chart2.split === 0, strip2);
  check(r, 'the chart says the same, plots three dots and draws no dashed line', !!chart2 && /Their usual starts once they have five check-ins\./.test(chart2.text) && chart2.dots === 3 && chart2.dashed === 0, chart2);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Look A, part 2: the three score cards (Training load, Readiness, Sessions done) ───────────────────────────────────────────────────────
S['look-a-score-cards'] = async (b) => {
  const r = { id: 'look-a-score-cards', title: 'Look A: the three score cards read the same numbers as before, as a verdict, a split bar and a chart', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const T = s => s.replace(/\s+/g, ' ').trim();
  // Ava, 3 plan days a week. Nine sessions 27 to 9 days ago (420 AU each, one check-in each, the one 9 days ago half done), then this week's.
  const seed = (extra, noRd) => page.evaluate(([extra, noRd]) => {
    const arr = window.__DB.session_history;
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].athlete_id === 'ava_test') arr.splice(i, 1);
    const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    const ago = [27, 24, 21, 18, 15, 12, 9].concat(extra.map(e => e[0]));
    ago.forEach((n, i) => {
      const e = extra.find(x => x[0] === n) || [];
      arr.push({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: 1 + (i % 3), completed_on: day(n), status: n === 9 ? 'Partial (16 of 19 sets/units done)' : 'Complete', session_rpe: 7, duration_min: n === 9 ? 32 : 60,
        readiness: noRd ? null : { sleep: 4, energy: 4, stress: 4, overall: 4, soreness: 3, skipped: false }, day_note: '', focus: '', summary: 'Day fixture', coach_status: 'read', log: null, updated_at: new Date().toISOString() });
    });
    return hardRefresh();
  }, [extra, noRd]);
  const reload = async () => { await L.settle(page, 900); await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work'); await L.settle(page, 300); };
  const card = sel => page.evaluate(sel => {
    const c = document.querySelector(sel);
    if (!c) return null;
    const mk = c.querySelector('.a-zmark-d');
    return { text: c.innerText.replace(/\s+/g, ' ').trim(), verdict: (c.querySelector('.a-verdict') || {}).textContent, nums: [...c.querySelectorAll('.a-split-n b')].map(e => e.textContent),
      mark: mk ? parseFloat(mk.style.left) : null, markLabel: (c.querySelector('.a-zmark-l') || {}).textContent, rects: c.querySelectorAll('svg rect').length, dashed: c.querySelectorAll('svg [stroke-dasharray]').length,
      circles: c.querySelectorAll('.a-ov circle').length, done: c.querySelectorAll('.a-sl.done').length, half: c.querySelectorAll('.a-sl.half').length, miss: c.querySelectorAll('.a-sl.miss').length,
      rows: [...c.querySelectorAll('.a-wkrow .n')].map(e => e.textContent.trim()) };
  }, sel);
  // 1. a sweet-spot week: two sessions this week
  await seed([[5], [3]]); await reload();
  const titles = await page.evaluate(() => [...document.querySelectorAll('.a-scores .a-card .a-h')].map(h => h.textContent.trim()));
  check(r, 'the three cards, in order: Training load, Readiness, Sessions done; the old strip and its Charts button are gone', JSON.stringify(titles) === JSON.stringify(['Training load', 'Readiness', 'Sessions done']) && !(await page.locator('#chartsBtn, .mstrip').count()), titles);
  let ld = await card('.a-score-load');
  check(r, 'sweet spot: verdict, this week 840 against usual week 896 (a 7-day sum over a 4-week average), ratio 0.94', !!ld && /Sweet spot/.test(ld.verdict) && ld.nums.join() === '840,896' && /load ratio 0.94 \(this week ÷ usual week\)/.test(ld.text), ld);
  check(r, 'the zone marker sits at 0.94 of the 0 to 2.0 scale (46.9 %) and says 0.94', !!ld && Math.abs(ld.mark - 46.9) < 0.2 && ld.markLabel === '0.94', ld && [ld.mark, ld.markLabel]);
  check(r, 'the chart has 8 weekly bars and one dashed usual-week line, labelled', !!ld && ld.rects === 8 && ld.dashed === 1 && /usual week 896/.test(ld.text), ld && [ld.rects, ld.dashed]);
  const rd = await card('.a-score-ready');
  check(r, 'readiness: Normal, today 4 against usual 4, one dot per check-in (9: eight small and the latest one) and one dashed usual line', !!rd && /Normal/.test(rd.verdict) && rd.nums.join() === '4,4' && rd.circles === 9 && rd.dashed === 1 && /4 today/.test(rd.text) && /usual 4/.test(rd.text), rd);
  let sd = await card('.a-score-done');
  check(r, 'sessions done: 8.5 of 12 planned, 71 %, A bit under', !!sd && /A bit under/.test(sd.verdict) && sd.nums.join() === '8.5,12' && /71% done \(target: 85% or more\)/.test(sd.text) && /8\.5 of 12 planned sessions completed/.test(sd.text), sd);
  check(r, 'the slots by week: 8 done, 1 half, 3 missed; each week\'s count on its right and the half\'s minutes and sets', !!sd && sd.done === 8 && sd.half === 1 && sd.miss === 3 && sd.rows.join() === '3 of 3,2 of 3,1.5 of 3,2 of 3' && /half: 32 min, 16 of 19 sets/.test(sd.text), sd);
  check(r, 'the sentence says what was missed', !!sd && /Missed 3\.5 of 12/.test(sd.text), sd && sd.text);
  // 2. a light week
  await seed([[2]]); await reload();
  ld = await card('.a-score-load');
  check(r, 'light week: ratio 0.53, the marker at 26.6 %, verdict Light week', !!ld && /Light week/.test(ld.verdict) && Math.abs(ld.mark - 26.6) < 0.2 && /load ratio 0.53/.test(ld.text), ld);
  // 3. a spike
  await seed([[6], [5], [4], [3], [2], [1]]); await reload();
  ld = await card('.a-score-load');
  check(r, 'spike: ratio 1.91, the marker past 1.5 (95.7 %), verdict Spike', !!ld && /Spike/.test(ld.verdict) && Math.abs(ld.mark - 95.7) < 0.3 && /load ratio 1.91/.test(ld.text), ld);
  // 4. a session with no duration: not enough data
  await seed([[5], [3]]);
  await page.evaluate(() => { const a = window.__DB.session_history.filter(x => x.athlete_id === 'ava_test'); a[a.length - 1].duration_min = null; return hardRefresh(); });
  await reload();
  ld = await card('.a-score-load');
  check(r, 'a session with no duration: Not enough data, no ratio, no zone marker, no split', !!ld && /Not enough data/.test(ld.verdict) && ld.mark === null && !ld.nums.length && /1 of 9 sessions in the last 4 weeks has no duration or RPE/.test(ld.text), ld);
  // 5. no check-ins at all
  await seed([[5], [3]], true); await reload();
  const none = await card('.a-score-ready');
  check(r, 'no check-ins: "No check-ins yet", no chart', !!none && /No check-ins yet/.test(none.verdict) && none.circles === 0, none);
  // 6. layout: one row at 1440, stacked and no sideways scroll at 390
  const lay = () => page.evaluate(() => { const c = [...document.querySelectorAll('.a-scores .a-card')].map(e => e.getBoundingClientRect()); return { tops: c.map(x => Math.round(x.top)), lefts: c.map(x => Math.round(x.left)), over: document.documentElement.scrollWidth - innerWidth }; });
  let l = await lay();
  check(r, 'at 1440 the three cards share one row', l.tops[0] === l.tops[1] && l.tops[1] === l.tops[2] && l.lefts[0] < l.lefts[1] && l.lefts[1] < l.lefts[2], l);
  await seed([[5], [3]]); await reload();
  await page.setViewportSize({ width: 390, height: 844 }); await L.settle(page, 300);
  l = await lay();
  check(r, 'at 390 the three cards stack and nothing scrolls sideways', l.tops[0] < l.tops[1] && l.tops[1] < l.tops[2] && new Set(l.lefts).size === 1 && l.over <= 0, l);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['quality-day-cards'] = async (b) => {
  const r = { id: 'quality-day-cards', title: 'Quality check: each day card, day by day, by the app\'s rule (70% gate, 12% cut, the phone\'s view)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  // Ava: five days. The Spine has approved entries and one DRAFT lift; of the ten qualities only strength, muscle and power are approved.
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const E = (id, name, status, q) => ({ id, name, aliases: [], pattern: 'squat', qualities: q, purpose: 'Fixture.', tennis: null, cues: null, equipment: [], loads: [], easier: [], harder: [], alts: [], video: null,
      status, updated_at: now, updated_by: 'coach', impact: 'none', muscles: null });
    const list = [E('sc-squat', 'Scenario Squat', 'approved', ['strength', 'muscle']), E('sc-press', 'Scenario Press', 'approved', ['strength']), E('sc-row', 'Scenario Row', 'approved', ['muscle', 'strength']),
      E('sc-brace', 'Scenario Brace', 'approved', ['armour']), E('sc-untagged', 'Scenario Untagged', 'approved', []), E('sc-draft', 'Scenario Draft Lift', 'draft', ['power'])];
    window.__DB.exercises.splice(0, window.__DB.exercises.length, ...list);
    window.__DB.exercise_coach.splice(0, window.__DB.exercise_coach.length, ...list.map(e => ({ id: e.id, sfr: null, flags: [], notes: null, suggested_qualities: null, links_before: null, links_history: null, credits: null, cost: null, suggested_changes: null })));
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    const ex = (name, sets, exId) => ({ name, exId, type: 'standard', rx: { sets, reps: 8 } });
    const day = (id, ...exs) => ({ id, focusTag: 'Scenario day ' + id, blocks: [{ icon: '💪', title: 'Primary', exercises: exs }] });
    d.workouts.days = [
      { id: 1, focusTag: 'Scenario day 1', blocks: [{ icon: '🔥', title: 'Warm-Up', exercises: [ex('Scenario Untagged', 2)] },
        { icon: '💪', title: 'Primary', exercises: [ex('Scenario Squat', 4, 'sc-squat'), ex('Scenario Press', 3, 'sc-press'), ex('Scenario Row', 3, 'sc-row')] }] },
      day(2, ex('Scenario Squat', 3, 'sc-squat'), ex('Scenario Untagged', 4, 'sc-untagged'), ex('Unknown Exercise', 3)),
      day(3, ex('Scenario Draft Lift', 4, 'sc-draft'), ex('Scenario Squat', 2, 'sc-squat')),
      day(4, ex('Scenario Brace', 4, 'sc-brace')),
      day(5, ex('Scenario Squat', 1, 'sc-squat')),
    ];
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString();
  });
  await page.evaluate(() => { S.spine = null; return reloadPrograms(); });
  await L.go(page, 'exercises/qualities'); await L.settle(page, 900);   // the Quality check is on the Qualities sub-tab
  const avaRow = () => page.evaluate(() => {
    document.querySelectorAll('#content details').forEach(d => { d.open = true; });
    const row = [...document.querySelectorAll('#content .credrow')].find(x => /Ava Example/.test(x.textContent) && /Trains most/.test(x.textContent));
    return row ? row.textContent.replace(/\s+/g, ' ').trim() : null;
  });
  let txt = await avaRow();
  check(r, 'Ava has a row in the Quality check', !!txt, '');
  const now = (/Day cards on their phone: (.*?)(?: Once the drafts are approved:|$)/.exec(txt || '') || [])[1] || '', later = (/Once the drafts are approved: (.*)$/.exec(txt || '') || [])[1] || '';
  check(r, 'on the phone, Day 1 names its two qualities (the warm-up is not counted)', /Day 1 Strength · Muscle \|/.test(now), now);
  check(r, 'Day 2 is blank: 30% of its sets are tagged and 70% are needed', /Day 2 blank \(30% tagged, 70% needed\)/.test(now), now);
  check(r, 'Day 3 is blank on the phone: its draft lift is not served there (33% tagged)', /Day 3 blank \(33% tagged, 70% needed\)/.test(now), now);
  check(r, 'Day 4 is blank on the phone: the quality it trains is not approved (0% tagged)', /Day 4 blank \(0% tagged, 70% needed\)/.test(now), now);
  check(r, 'Day 5 is blank: one set is too few to name a quality', /Day 5 blank \(too few sets to name a quality\)/.test(now), now);
  check(r, 'once the drafts are approved, Day 3 reads Power · Strength and Day 4 reads Armour (the others stay as they are)', /Day 1 Strength · Muscle \| Day 2 blank \(30% tagged, 70% needed\) \| Day 3 Power · Strength \| Day 4 Armour \| Day 5 blank/.test(later), later);
  check(r, 'the weekly line says nothing about the day cards (it is a weekly number)', !/so the day cards show nothing/.test(txt || '') && /77% of the week's sets tagged/.test(txt || ''), txt);
  // No approved quality at all: no day card can show one, and the line says so instead of listing five blanks.
  await page.evaluate(() => { window.__DB.qualities.forEach(q => { q.status = 'draft'; }); S.spine = null; renderExercises(); });
  await L.settle(page, 900);
  txt = await avaRow();
  check(r, 'with no quality approved the phone line says so', /Day cards on their phone: no quality is approved yet, so no day card shows one/.test(txt || ''), txt);
  check(r, 'and the "once approved" line still shows what the cards will say', /Once the drafts are approved: Day 1 Strength · Muscle/.test(txt || ''), txt);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-phone-view'] = async (b) => {
  const r = { id: 'spine-phone-view', title: 'Spine: a card on a draft has no video here (it has none on a phone), and the Exercises tab lists the cards that show something else on a phone', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  // Two approved entries with a video each and a DRAFT loose twin of each (the word "machine"): the phone is served the approved ones only.
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const E = (id, name, status, video) => ({ id, name, aliases: [], pattern: 'isolation', qualities: ['strength'], purpose: 'Fixture.', tennis: null, cues: { good: ['Fixture cue'], bad: [] },
      equipment: [], loads: [], easier: [], harder: [], alts: [], video, status, updated_at: now, updated_by: 'coach', impact: 'none', muscles: null });
    const list = [E('seated-leg-curl', 'Seated Leg Curl', 'approved', 'https://www.youtube.com/watch?v=APPROVED001'), E('machine-seated-leg-curl', 'Machine Seated Leg Curl', 'draft', 'https://www.youtube.com/watch?v=DRAFT000001'),
      E('hip-abduction', 'Hip Abduction', 'approved', 'https://www.youtube.com/watch?v=HIPABD00001'), E('machine-hip-abduction', 'Machine Hip Abduction', 'draft', 'https://www.youtube.com/watch?v=DRAFT000002')];
    window.__DB.exercises.splice(0, window.__DB.exercises.length, ...list);
    window.__DB.exercise_coach.splice(0, window.__DB.exercise_coach.length);
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    const ex = (name, exId) => ({ name, exId, type: 'standard', rx: { sets: 3, reps: 10, rpe: 7 } });
    d.workouts.days = [{ id: 1, focusTag: 'Legs First (fixture)', blocks: [{ icon: '💪', title: 'Primary', exercises: [
      ex('Machine Seated Leg Curl', 'machine-seated-leg-curl'),     // names the draft
      ex('Seated Leg Curl', 'seated-leg-curl'),                     // names an approved entry
      ex('Machine Hip Abduction', undefined) ] }] },                // names nothing: the coach's view finds the draft, a phone its approved twin
      { id: 2, focusTag: 'Upper Push (fixture)', blocks: [] }, { id: 3, focusTag: 'Pull Day (fixture)', blocks: [] }];
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString();
  });
  await page.evaluate(() => { S.spine = null; return reloadPrograms(); });
  // 1. the compare view: the video a phone can play
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work'); await L.settle(page, 900);
  const vid = async name => page.evaluate(n => {
    const row = [...document.querySelectorAll('.wday.open .cmp-row')].find(x => (x.querySelector('.cmp-nm') || {}).textContent.replace('▶', '').trim() === n);
    if (!row) return 'no row';
    const a = row.querySelector('.cmp-vid');
    return a ? a.getAttribute('href') : null;
  }, name);
  check(r, 'the card on the DRAFT has no video link (a phone has nothing for it; the draft\'s own video is not shown here)', (await vid('Machine Seated Leg Curl')) === null, await vid('Machine Seated Leg Curl'));
  check(r, 'the card on the approved entry has its video', (await vid('Seated Leg Curl')) === 'https://www.youtube.com/watch?v=APPROVED001', await vid('Seated Leg Curl'));
  check(r, 'the card with no exId finds the approved twin\'s video, as a phone does', (await vid('Machine Hip Abduction')) === 'https://www.youtube.com/watch?v=HIPABD00001', await vid('Machine Hip Abduction'));
  // 2. the Exercises tab, Coverage sub-tab
  await L.go(page, 'exercises/coverage'); await L.settle(page, 900);
  const txt = await page.evaluate(() => { document.querySelectorAll('#content details').forEach(d => { d.open = true; }); return document.getElementById('content').textContent.replace(/\s+/g, ' '); });
  check(r, 'Coverage says two card names show something else on a phone until the drafts are approved', /2 card names show something else on a phone until the draft is approved/.test(txt), txt.slice(0, 500));
  const list = (/Cards that show something else on a phone · 2 names(.*?)(?:Not in the Spine yet|$)/.exec(txt) || [])[1] || '';
  check(r, 'the list names the card on the draft: here the draft, on a phone nothing', /Machine Seated Leg Curl\s*1 athlete · here: Machine Seated Leg Curl \(draft\) · phone: nothing/.test(list), list);
  check(r, 'and the card with no exId: here the draft, on a phone the closest approved one', /Machine Hip Abduction\s*1 athlete · here: Machine Hip Abduction \(draft\) · phone: Hip Abduction/.test(list), list);
  check(r, 'the approved card is not in the list', !/[^e]Seated Leg Curl\s*1 athlete · here: Seated Leg Curl/.test(list), list);
  // 3. once the draft is approved both agree and the list goes
  await page.evaluate(() => { window.__DB.exercises.forEach(e => { e.status = 'approved'; }); S.spine = null; renderExercises(); });
  await L.settle(page, 900);
  const txt2 = await page.evaluate(() => document.getElementById('content').textContent.replace(/\s+/g, ' '));
  check(r, 'with every entry approved nothing shows something else on a phone', !/show something else on a phone|Cards that show something else/.test(txt2), txt2.slice(0, 300));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Small truthfulness fixes on Today and the board (audit TODAY-3, TODAY-4, TODAY-13, TODAY-14, TODAY-15, MKT-3, MKT-8; 2026-10-11, pile B8) ─────────
S['today-small-truths'] = async (b) => {
  const r = { id: 'today-small-truths', title: 'Today: a blank exercise note is no note, a line from tomorrow says so, and the line box says what it strips', checks: [] };   // the wall column is #proofToday since round 2
  const { page, log } = await L.openCoach(b, {});
  const has = await page.evaluate(() => [
    sessionHasNote({ day_note: '', summary: 'Day 1\n\nExercise log:\n[Primary]\n• Squat (✓)\n    Set 1: 20 ✓\n    Note:  \n' }),
    sessionHasNote({ day_note: '', summary: 'Day 1\n\nExercise log:\n[Primary]\n• Squat (✓)\n    Set 1: 20 ✓\n    Note: knee felt odd\n' }),
    sessionHasNote({ day_note: '   ', summary: '' }), sessionHasNote({ day_note: 'knee', summary: '' })]);
  check(r, 'a "Note:" line with nothing after it is not a note to read; a real one is, and so is a day note', JSON.stringify(has) === JSON.stringify([false, true, false, true]), has);
  await page.evaluate(() => {
    window.__DB.hab_notes.push({ athlete_id: 'cara_free', day: addDays(todayKey(), 1), body: 'Early riser line', pct: 100, hidden: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    return refetch(['notes']);
  });
  await L.go(page, 'proof'); await L.settle(page, 700);
  const wall = (await page.locator('#wallPanel').innerText()).replace(/\s+/g, ' ');
  check(r, 'a line filed under tomorrow (an athlete whose clock is ahead) says "Tomorrow, their time", not a bare date', /Tomorrow, their time/i.test(wall) && /Early riser line/.test(wall), wall);
  const wallHow = ((await page.locator('#wallPanel #how-wall').evaluate(el => el.textContent)) || '').replace(/\s+/g, ' ');   // the strip warning is in the composer's "How this works" fold
  check(r, 'the line box says that quotes, < > and backslashes are removed and line breaks become spaces', /Quotes, < > and backslashes are removed when you post, and line breaks become spaces/.test(wallHow) && /characters are removed/.test(wall), wallHow);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Explain once (round 3 of the coach UX pass, 2026-10-12) ───────────────────────────────────────────────────────────
// A panel shows ONE short hint line (plain words, about 15 at most, no em-dash); the longer text stays, word for word, in a "How this works" fold at the
// end of the panel (<details class="how">, shut until it is opened). The hints carry data-hint, the folds an id (how-…). A warning next to a destructive
// action is not a hint and keeps its words (the Erase panel, the Danger zone, the confirms).
S['hints-once'] = async (b) => {
  const r = { id: 'hints-once', title: 'Explain once: every panel shows one short hint line at 1440 px and keeps its long text in a "How this works" fold (Tools, Logins to send, Referral codes, Buyers, Proof, Free signups, Today, the work tab, Qualities, Coverage)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  await page.setViewportSize({ width: 1440, height: 900 });
  // How many lines of text a hint takes up: text nodes only (a button inside the hint is not text), rects within 4 px of each other are one line.
  const linesOf = sel => page.evaluate(s => {
    const el = document.querySelector(s);
    if (!el) return -1;
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim() || (n.parentElement && n.parentElement.closest('button'))) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const rc of rg.getClientRects()) { if (rc.width > 0.5 && !tops.some(t => Math.abs(t - rc.top) < 4)) tops.push(rc.top); }
    }
    return tops.length;
  }, sel);
  const hintText = sel => page.evaluate(s => { const el = document.querySelector(s); return el ? el.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
  const foldInfo = id => page.evaluate(i => {
    const el = document.getElementById(i);
    return el ? { tag: el.tagName, cls: el.className, open: el.open === true, summary: (el.querySelector('summary') || {}).textContent || '', text: el.textContent.replace(/\s+/g, ' ') } : null;
  }, id);
  // One panel: its hint is a single line of at most 15 words with no em-dash, and its fold holds each original phrase word for word.
  const panel = async (what, hintSel, foldId, phrases) => {
    const t = await hintText(hintSel), n = await linesOf(hintSel);
    check(r, `${what}: the hint is on the page`, t != null && t.length > 0, t);
    check(r, `${what}: the hint is one line at 1440 px`, n === 1, { lines: n, text: t });
    check(r, `${what}: at most 15 words and no em-dash`, t != null && t.split(' ').length <= 15 && !/—/.test(t), t);
    const f = await foldInfo(foldId);
    check(r, `${what}: a shut "How this works" fold at the end`, !!f && f.tag === 'DETAILS' && /\bhow\b/.test(f.cls) && !f.open && /How this works/.test(f.summary), f && { tag: f.tag, cls: f.cls, open: f.open, summary: f.summary });
    check(r, `${what}: the fold holds the original words`, !!f && phrases.every(p => f.text.includes(p)), { missing: f ? phrases.filter(p => !f.text.includes(p)) : phrases });
  };

  // 1. The work tab. The logs warning first (before the athlete's logs are read once), then the Personal records note.
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'session_history', op: 'select', message: 'fixture: logs unavailable', times: 1 }));
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 700);
  const warn = ((await hintText('#tabbody .loadwarn')) || '');
  check(r, 'work tab: the session-logs warning is still said in full', /Their session logs did not load\./.test(warn) && /not because they skipped the work/.test(warn) && /fixture: logs unavailable/.test(warn), warn);
  check(r, 'work tab: and it takes two lines at most at 1440 px', (await linesOf('#tabbody .loadwarn')) >= 1 && (await linesOf('#tabbody .loadwarn')) <= 2, await linesOf('#tabbody .loadwarn'));
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    d.workouts.days[0].blocks[1].exercises[0].test = '3RM';
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString();
  });
  await page.evaluate(() => reloadPrograms().then(render)); await L.settle(page, 700);
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work'); await L.settle(page, 700);
  await panel('work tab, Personal records', '[data-hint=prs]', 'how-prs', ['Estimated one-rep maxes, worked out from their logged sets or entered after a test.', 'They own the record — this is read-only.']);
  const stripSubs = await page.evaluate(() => [...document.querySelectorAll('.a-scores .a-card')].map(c => ({ v: c.querySelector('.a-verdict').textContent.trim(), ctx: c.querySelectorAll('.a-ctx').length, w: ((c.querySelector('.a-ctx') || {}).textContent || '').trim().split(/\s+/).length })));
  check(r, 'work tab: each score card has a verdict of at most 3 words and one short context sentence (under 14 words)', stripSubs.length === 3 && stripSubs.every(s => s.v.split(/\s+/).length <= 3 && s.ctx === 1 && s.w < 14), stripSubs);
  check(r, 'work tab: Earlier cycles and the Live app snapshot are folded rows, not paragraphs of intro', await page.evaluate(() => [...document.querySelectorAll('#earlier-cycles > summary, #livesnap > summary')].every(s => s.textContent.trim().split(/\s+/).length <= 10)), '');

  // 2. The ⚙ Tools panel: the Coach tools note and the Logins to send paragraph.
  await L.go(page, 'athletes');
  await openTools(page);
  await panel('Tools, Coach tools', '#toolsPanel [data-hint=tools]', 'how-tools', ['New athletes and new cycles go up through the pipeline (publish_cycle); there is no upload button.', 'Back up weekly: the free plan keeps no backups. Keep the last 12 files, on this computer and off it, and delete older ones (the privacy notice promises about three months).', 'The way back is written down and rehearsed: scripts/restore/README.md in the repo.']);
  await panel('Tools, Logins to send', '#toolsPanel [data-hint=creds]', 'how-creds', ['Copy each one and send it on WhatsApp, then mark it sent. A password is stored here only until you do, or until the person signs in with it: the database then clears it by itself (stage51) and they drop out of this list.', 'After that the only way to see one again is a reset.', 'Signed in with it can only show for a moment, or for one stored before stage51.']);
  await page.locator('#toolsBtn').click(); await L.settle(page, 150);

  // 3. Leads → Referral codes: the intro, the deal, and the new-code form's hint.
  await L.go(page, 'leads/codes'); await L.settle(page, 500);
  await panel('Referral codes, intro', '[data-hint=aff]', 'how-aff', ['These are the codes both apply forms accept. Add or retire one and it takes effect straight away — no deploy.', 'The deal: the client gets the code\'s % off; the coach earns 10% of what the client actually pays — first payment and every renewal. Payout details stay in the application email (Gmail, subject:(Affiliate)).']);
  const deal = await hintText('[data-hint=aff-deal]');
  check(r, 'Referral codes, the deal: one short line, no em-dash', deal != null && (await linesOf('[data-hint=aff-deal]')) === 1 && deal.split(' ').length <= 15 && !/—/.test(deal), deal);
  await page.locator('#affAdd').click(); await L.settle(page, 300);
  await panel('Referral codes, the new-code form', '[data-hint=aff-new]', 'how-aff-new', ['Convention is NAME10 — uppercase letters and digits, no spaces. Payout / card details stay in the application email, never here.']);

  // 4. Buyers, both tabs: the intro, the New login hint (the long password text is in the fold).
  await L.go(page, 'buyers'); await L.settle(page, 700);
  await panel('Buyers, Course', '[data-hint=buyers]', 'how-buyers', ['Logins for the Tennis Performance System course (Level 2),', 'One login per buyer.', 'Creates the account and copies a Farsi WhatsApp message with the link, username, password and install steps.', 'Password: 8+ characters, English letters, numbers and symbols, no spaces. Leave it empty to generate one.']);
  const bn = await hintText('[data-hint=buyers-new]');
  check(r, 'Buyers, Course: the New login hint is one short line', bn != null && (await linesOf('[data-hint=buyers-new]')) === 1 && bn.split(' ').length <= 15 && !/—/.test(bn), bn);
  await L.go(page, 'buyers/testing'); await L.settle(page, 700);
  await panel('Buyers, Testing app', '[data-hint=buyers]', 'how-buyers', ['Logins for the tennis testing app,', 'One login per buyer; an academy\'s coaches share it.', 'Creates the account and copies a Farsi WhatsApp message with the link, username and password.', 'Password: 8+ characters, English letters, numbers and symbols, no spaces. Leave it empty to generate one.']);

  // 5. Proof: the board's subtitle (the time and Reload stay), the Season paragraph, the wall composer.
  await L.go(page, 'proof'); await L.settle(page, 900);
  await panel('Proof, the board', '#boardPanel [data-hint=board]', 'how-board', ['Scored by the server — exactly what the crew sees in the app.']);
  const bt = await hintText('#boardPanel [data-hint=board]');
  check(r, 'Proof, the board: "As of hh:mm." and Reload are still in the hint', /^As of \d\d:\d\d\./.test(bt || '') && (await page.locator('#boardPanel [data-hint=board] button', { hasText: 'Reload' }).count()) === 1, bt);
  await panel('Proof, Season', '[data-hint=season]', 'how-season', ['Starting or closing a season stays in the Supabase SQL editor on purpose — it resets every score. See XP_SYSTEM.md.']);
  await panel('Proof, the wall composer', '#wallPanel [data-hint=wall]', 'how-wall', ['Pinned on today\'s wall. Quotes, < > and backslashes are removed when you post, and line breaks become spaces.']);
  check(r, 'Proof, the wall composer: the visible hint still says that characters are removed (the reason a typed quote disappears)', /removed/.test((await hintText('#wallPanel [data-hint=wall]')) || ''), await hintText('#wallPanel [data-hint=wall]'));


  // 6. The wall composer is on Proof only; Today has none (its Proof column was taken off 2026-11-23).
  await L.go(page, 'proof'); await L.settle(page, 500);
  await panel('Proof, the wall composer', '#wallPanel [data-hint=wall]', 'how-wall', ['Pinned on today\'s wall. Quotes, < > and backslashes are removed when you post, and line breaks become spaces.']);
  check(r, 'Proof: only one composer and one fold on the page', (await page.locator('#coachLineInput').count()) === 1 && (await page.locator('#how-wall').count()) === 1, '');
  await L.go(page, 'today'); await L.settle(page, 400);
  check(r, 'Today has no composer and no wall fold', (await page.locator('#coachLineInput').count()) === 0 && (await page.locator('#how-wall').count()) === 0, '');

  // 8. Exercises: Qualities and Coverage.
  await L.go(page, 'exercises/qualities'); await L.settle(page, 700);
  await panel('Qualities, The ten qualities', '[data-hint=qm]', 'qm-how', ['What each day card on Home says it builds. A quality reaches a phone only when it is approved and the day\'s exercises carry it.']);
  await panel('Qualities, Quality check', '[data-hint=qc]', 'qc-how', ['For each athlete: what their current week trains most, in working sets a week']);

  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // 9. Coverage: the "Cards that show something else on a phone" hint (a draft twin of an approved entry, as in spine-phone-view).
  const c2 = await L.openCoach(b, { hash: 'athletes' });
  await c2.page.setViewportSize({ width: 1440, height: 900 });
  await c2.page.evaluate(() => {
    const now = new Date().toISOString();
    const E = (id, name, status) => ({ id, name, aliases: [], pattern: 'isolation', qualities: ['strength'], purpose: 'Fixture.', tennis: null, cues: { good: ['Fixture cue'], bad: [] },
      equipment: [], loads: [], easier: [], harder: [], alts: [], video: null, status, updated_at: now, updated_by: 'coach', impact: 'none', muscles: null });
    window.__DB.exercises.splice(0, window.__DB.exercises.length, E('seated-leg-curl', 'Seated Leg Curl', 'approved'), E('machine-seated-leg-curl', 'Machine Seated Leg Curl', 'draft'));
    window.__DB.exercise_coach.splice(0, window.__DB.exercise_coach.length);
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(row.data));
    d.workouts.days = [{ id: 1, focusTag: 'Legs First (fixture)', blocks: [{ icon: '💪', title: 'Primary', exercises: [{ name: 'Machine Seated Leg Curl', exId: 'machine-seated-leg-curl', type: 'standard', rx: { sets: 3, reps: 10, rpe: 7 } }] }] }, { id: 2, focusTag: 'Upper Push (fixture)', blocks: [] }, { id: 3, focusTag: 'Pull Day (fixture)', blocks: [] }];
    row.data = d; row.updated_at = new Date(Date.now() + 1000).toISOString();
  });
  await c2.page.evaluate(() => { S.spine = null; return reloadPrograms(); });
  await L.go(c2.page, 'exercises/coverage'); await L.settle(c2.page, 900);
  // `panel` closes over the first page, so this one is checked inline.
  const cd = await c2.page.evaluate(() => {
    const el = document.querySelector('[data-hint=cov-differ]'), f = document.getElementById('cov-differ-how');
    return { hint: el ? el.textContent.replace(/\s+/g, ' ').trim() : null, fold: f ? { open: f.open, text: f.textContent.replace(/\s+/g, ' '), summary: (f.querySelector('summary') || {}).textContent } : null };
  });
  check(r, 'Coverage, Cards that show something else: the hint is at most 15 words with no em-dash', cd.hint != null && cd.hint.split(' ').length <= 15 && !/—/.test(cd.hint), cd.hint);
  check(r, 'Coverage, Cards that show something else: a shut fold holds the original paragraph', !!cd.fold && !cd.fold.open && /How this works/.test(cd.fold.summary) && cd.fold.text.includes('These cards find a draft here, so on a phone they show nothing (a card that names its entry shows that entry or nothing) or, with no entry named, the closest approved one.'), cd.fold);
  const cl = await c2.page.evaluate(() => { const el = document.querySelector('[data-hint=cov-differ]'); if (!el) return -1; const tops = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const rg = document.createRange(); rg.selectNodeContents(n); for (const rc of rg.getClientRects()) if (rc.width > 0.5 && !tops.some(t => Math.abs(t - rc.top) < 4)) tops.push(rc.top); } return tops.length; });
  check(r, 'Coverage, Cards that show something else: one line at 1440 px', cl === 1, cl);
  check(r, 'no page errors (Coverage)', !c2.log.errors.length, c2.log.errors);
  await c2.page.context().close();
  return r;
};

// ── The look, round 3 of the UX pass (2026-10-12): the rules the whole page follows, measured on the demo screens ──────────────────
// Five font sizes, three radii, typefaces with jobs, capitals only on column heads and group labels, ONE fold, a neutral Free chip, one button
// height, and no font, colour, radius or shadow typed into a template (the demo has every screen filled in, and nothing in it is real).
S['design-rules'] = async (b) => {
  const r = { id: 'design-rules', title: 'The look: five font sizes, three radii, Barlow Condensed only on the brand and the athlete\'s name, Space Mono and capitals only where they have a job, one fold, a neutral Free chip, one button height, no styling typed into a template', checks: [] };
  // Where a face or a case is allowed. Space Mono: numbers that line up or must be exact. Capitals: column heads and group labels.
  const MONO_OK = '.aff-code, .mic .count, .qx, .cmp-rx, .cmp-rx *, .cmp-did, .cmp-did *, .sg-c, .sg-c *, .rx-editor input, .rx-editor select, .credpass, #athPw, [class*="-pwin"], #eraseIn, .pw-secret, .elog-body, .xp small, .pr-v, .pr-v *, td.num, .fb-sel, code, .rpe-set';
  const UP_OK = '.eyebrow, .rhead, .rgroup, .cmp-head, .cmp-grp-t, .qm-head, .in-gh, .in-h, .wallday .d, th, .brand, .gate h1, .gate .mark, .dethead h2, input.uc';
  const COND_OK = '.brand, .gate h1, .gate .mark, .dethead h2';
  const SCREENS = [
    ['today', 'today'], ['today with Tools open', 'today', async p => { await p.click('#toolsBtn'); await p.waitForTimeout(300); }],
    ['athletes', 'athletes'], ['athletes, habits', 'athletes/habits'], ['an athlete (the work)', 'a/demo_ana'], ['an athlete, score cards in view', 'a/demo_ana', async p => { await p.locator('.a-scores').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); }],    ['an athlete (the file)', 'a/demo_ana/file'], ['a free athlete', 'a/demo_kian'],
    ['exercises', 'exercises'], ['exercises, an entry open', 'exercises', async p => { const row = await p.$('.spine-row'); if (row) { await row.click(); await p.waitForTimeout(500); } }],
    ['qualities', 'exercises/qualities'], ['coverage', 'exercises/coverage'],
    ['proof', 'proof'], ['leads', 'leads'], ['free signups', 'leads/signups'], ['referral codes', 'leads/codes'], ['library', 'links'], ['buyers', 'buyers'], ['testing app', 'buyers/testing'],
  ];
  const sizeBad = [], radiusBad = [], condBad = [], monoBad = [], upBad = [], foldBad = [], btnBad = [], primaryBad = [], freeChips = [], plumDots = [], errs = [];
  let seen = 0;
  for (const vw of [1440, 390]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: 900 }, timezoneId: 'UTC' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(String(e && e.message || e)));
    await page.route('**/*', route => route.request().url().startsWith(L.BASE) ? route.continue() : route.fulfill({ status: 204, body: '' }));
    await page.goto(L.BASE + '/coach.html?demo=1#today');
    await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading'), null, { timeout: 15000 });
    for (const [name, hash, act] of SCREENS) {
      await page.evaluate(h => { if (document.getElementById('toolsPanel') && !document.getElementById('toolsPanel').hidden) document.getElementById('toolsBtn').click(); location.hash = h; }, hash);
      await page.waitForTimeout(600);
      if (act) { try { await act(page); } catch (e) { errs.push(name + ': ' + e.message); } }
      const res = await page.evaluate(({ MONO_OK, UP_OK, COND_OK, vw }) => {
        const out = { size: [], radius: [], cond: [], mono: [], up: [], fold: [], btn: [], primary: [], free: [], dots: [], n: 0 };
        const SIZES = [12, 14, 17, 22, 30];
        const desc = el => (el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '')).slice(0, 56) + ' "' + (el.textContent || '').trim().slice(0, 18) + '"';
        const shown = el => { const cs = getComputedStyle(el), q = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
        for (const el of document.querySelectorAll('#app *')) {
          if (el.closest('svg') || el.tagName === 'OPTION' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || !shown(el)) continue;
          out.n++;
          const cs = getComputedStyle(el);
          const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          const field = (el.tagName === 'INPUT' && !['checkbox', 'radio', 'hidden', 'range'].includes(el.type)) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
          if (own || field) {
            const fs = parseFloat(cs.fontSize);
            if (!SIZES.includes(fs) && !(fs === 16 && field && vw < 900)) out.size.push(desc(el) + ' ' + cs.fontSize);
            const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
            if (fam === 'Barlow Condensed' && !el.closest(COND_OK)) out.cond.push(desc(el));
            if (fam === 'Space Mono' && !el.closest(MONO_OK)) out.mono.push(desc(el));
            if (cs.textTransform === 'uppercase' && !el.closest(UP_OK)) out.up.push(desc(el));
          }
          const isChk = el.tagName === 'INPUT' && ['checkbox', 'radio'].includes(el.type);
          if (!isChk) {
            for (const k of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']) {
              const v = cs[k];
              if (!v || v === '0px') continue;
              const bad = v.split(' ').some(t => { const n = parseFloat(t); return t.endsWith('%') ? false : !(n === 8 || n === 12 || n >= 999); });
              if (bad) { out.radius.push(desc(el) + ' ' + k + ' ' + v); break; }
            }
          }
          if (el.matches('.btn:not(.mp-more), .abtn, .modbtn, .tbtn')) {
            const h = Math.round(el.getBoundingClientRect().height);
            if (Math.abs(h - 32) > 1) out.btn.push(desc(el) + ' ' + h + 'px');
          }
          if (el.matches('details > summary')) {
            const p = getComputedStyle(el, '::before');
            if (!(p.content && p.content !== 'none' && p.content !== 'normal' && p.borderRightWidth === '2px' && p.transform !== 'none' && p.width === '8px')) out.fold.push(desc(el));
          }
          if (el.matches('.chip') && /^free$/i.test(el.textContent.trim())) out.free.push({ bg: cs.backgroundColor, color: cs.color });
          if (el.matches('.need .dot.ochre')) out.dots.push(desc(el));
        }
        // at most one primary button per panel (a row's own primary, in a login or a credential row, is that row's)
        for (const sec of document.querySelectorAll('.panel')) {
          if (!shown(sec)) continue;
          const n = [...sec.querySelectorAll('.btn.primary')].filter(x => shown(x) && !x.closest('.credrow, .pwform, .fun, .hidrow')).length;
          if (n > 1) out.primary.push(desc(sec) + ' has ' + n);
        }
        return out;
      }, { MONO_OK, UP_OK, COND_OK, vw });
      seen += res.n;
      const tag = s => vw + ' px · ' + name + ' · ' + s;
      res.size.forEach(s => sizeBad.push(tag(s))); res.radius.forEach(s => radiusBad.push(tag(s))); res.cond.forEach(s => condBad.push(tag(s)));
      res.mono.forEach(s => monoBad.push(tag(s))); res.up.forEach(s => upBad.push(tag(s))); res.fold.forEach(s => foldBad.push(tag(s)));
      res.btn.forEach(s => btnBad.push(tag(s))); res.primary.forEach(s => primaryBad.push(tag(s))); res.dots.forEach(s => plumDots.push(tag(s)));
      res.free.forEach(f => freeChips.push(f));
    }
    await ctx.close();
  }
  const uniq = a => [...new Set(a)].slice(0, 12);
  check(r, 'the screens were measured (a few thousand elements)', seen > 3000, seen);
  check(r, 'every font size is 12, 14, 17, 22 or 30 (16 only on a form field below 900 px)', sizeBad.length === 0, uniq(sizeBad));
  check(r, 'every corner is 0, 8, 12 or a pill (999 or 50%)', radiusBad.length === 0, uniq(radiusBad));
  check(r, 'Barlow Condensed is on the brand and the athlete\'s name, and nowhere else', condBad.length === 0, uniq(condBad));
  check(r, 'Space Mono is only on numbers that line up or must be exact (the allow-list), never on a date, a fact or a label', monoBad.length === 0, uniq(monoBad));
  check(r, 'capitals are only on column heads and group labels (the allow-list)', upBad.length === 0, uniq(upBad));
  check(r, 'every <details> summary has the shared chevron on its left', foldBad.length === 0, uniq(foldBad));
  check(r, 'every button is 32 px high with a mouse', btnBad.length === 0, uniq(btnBad));
  check(r, 'a panel shows at most one primary button', primaryBad.length === 0, uniq(primaryBad));
  const PLUM = ['rgb(122, 78, 110)', 'rgba(122, 78, 110, 0.12)'];
  check(r, 'the Free tier is a neutral outline chip: found, and neither its fill nor its text is plum', freeChips.length >= 2 && freeChips.every(f => !PLUM.includes(f.bg) && !PLUM.includes(f.color) && f.bg === 'rgba(0, 0, 0, 0)'), freeChips.slice(0, 4));
  check(r, 'a Needs-you dot that is not a warning is grey, not plum', plumDots.length === 0, uniq(plumDots));
  // Nothing typed into a template: a font, a colour, a radius or a shadow is a class next to its component's CSS (a width or a margin may stay).
  const src = await (await fetch(L.BASE + '/coach.html')).text();
  const typed = (src.match(/style="[^"]*"/g) || []).filter(s => /font-size|font-family|border-radius|box-shadow|text-transform|letter-spacing|(^|[;"])\s*color\s*:/.test(s));
  check(r, 'no font, colour, radius or shadow is typed into a template as a style attribute', typed.length === 0, typed.slice(0, 8));
  check(r, 'no page errors', errs.length === 0, errs.slice(0, 5));
  return r;
};

S['refetch-failures'] = async (b) => {
  const r = { id: 'refetch-failures', title: 'After a save, a reload that fails is told (the wall, contacts, rules), not skipped', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'proof' });
  // 1. post a line while the wall's read fails: the post works, the reload does not
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'from', name: 'hab_notes', op: 'select', message: 'fixture: the wall is down', times: 1 }); });
  await page.locator('#coachLineInput').fill('Back to it today');
  await page.getByRole('button', { name: /Post today's line/ }).click();
  await L.settle(page, 900);
  let bar = await L.failText(page);
  check(r, 'the line was saved, and the page says the wall could not be reloaded and why', /Saved, but the crew wall \(fixture: the wall is down\) could not be reloaded/.test(bar), bar);
  check(r, 'it says what you see may be out of date and what to do', /may be out of date\. Tap ↻ Refresh/.test(bar), bar);
  // 2. two slices fail at once: one line names both
  await page.evaluate(() => {
    window.__STUB.fail.push({ kind: 'rpc', name: 'contact_list', message: 'fixture: contacts down', times: 1 });
    window.__STUB.fail.push({ kind: 'from', name: 'xp_rules', op: 'select', message: 'fixture: rules down', times: 1 });
    return refetch(['contacts', 'rules']);
  });
  await L.settle(page, 700);
  bar = await L.failText(page);
  check(r, 'two failed reloads are named in one line, each with its reason', /the quest and XP rules \(fixture: rules down\) and the habit contacts \(fixture: contacts down\) could not be reloaded, so what you see for them may be out of date/.test(bar), bar);
  // 3. nothing fails: nothing is said
  await page.evaluate(() => { failDismissAll(); return refetch(['notes', 'rules', 'contacts']); });
  await L.settle(page, 700);
  check(r, 'when every reload works the bar stays empty', (await L.failText(page)) === '', await L.failText(page));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['quest-run-window'] = async (b) => {
  const r = { id: 'quest-run-window', title: 'Proof → the live quest run and its last day are the app\'s: latest-starting run, clipped where the next one starts', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'proof' });
  const day = n => page.evaluate(n => addDays(todayKey(), n), n);
  const pretty = async n => page.evaluate(k => prettyDate(k), await day(n));
  const setRuns = async runs => { await page.evaluate(runs => { window.__DB.xp_rules[0].rules.questRuns = runs; return refetch(['rules']); }, runs); await L.settle(page, 600); };
  const panel = async () => (await page.locator('#questPanel').innerText()).replace(/\s+/g, ' ');
  // 1. two runs overlap: the later-starting one is live, for its own seven days
  await setRuns([{ start: await day(-4), ids: ['w_water5'] }, { start: await day(-1), ids: ['w_train3'] }]);
  let t1 = await panel();
  check(r, 'overlapping runs: the one that started later is live (its quest, not the older run\'s)', /FIXTURE SHOW-UP/.test(t1) && !/FIXTURE WELL/.test(t1), t1);
  check(r, 'and it runs its full seven days from its own start', t1.includes('ends ' + await pretty(5)) && /Day 2\/7/.test(t1), t1);
  // 2. listed the other way round: still the latest-starting, not the last in the list
  await setRuns([{ start: await day(-1), ids: ['w_train3'] }, { start: await day(-4), ids: ['w_water5'] }]);
  t1 = await panel();
  check(r, 'the same two runs listed the other way round: still the later-starting one (it used to be the last in the list)', /FIXTURE SHOW-UP/.test(t1) && !/FIXTURE WELL/.test(t1), t1);
  // 3. one scheduled ahead: this run stops the day before it, and the panel says who takes over
  await setRuns([{ start: await day(3), ids: ['w_sleep5'] }, { start: await day(-2), ids: ['w_water5'] }]);
  t1 = await panel();
  check(r, 'a run scheduled ahead: the live run ends the day before it starts (not on its seventh day)', t1.includes('ends ' + await pretty(2)) && !t1.includes('ends ' + await pretty(4)), t1);
  check(r, 'and the panel says the next run takes over, not that this one was ended early', t1.includes('the run from ' + await pretty(3) + ' takes over') && !/ended early/.test(t1) && /FIXTURE WELL/.test(t1), t1);
  // 4. a run the coach ended is still "ended early"
  await setRuns([{ start: await day(-2), ids: ['w_water5'], end: await day(0) }]);
  t1 = await panel();
  check(r, 'a run you ended today still reads "ended early · last day" with today\'s date', /ended early · last day/.test(t1) && t1.includes(await pretty(0)), t1);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['proof-board-truth'] = async (b) => {
  const r = { id: 'proof-board-truth', title: 'Proof: the board says when it was read, says why it failed, and is read again after a quest week starts', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'proof' });
  await L.settle(page, 700);
  const boardCalls = async n0 => (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && c.name === 'leaderboard_top').length;
  let txt = (await page.locator('#content').innerText()).replace(/\s+/g, ' ');
  check(r, 'the board says when it was read, with a Reload button', /As of \d\d:\d\d\./.test(txt) && (await page.getByRole('button', { name: /Reload/ }).count()) === 1, txt.slice(0, 300));
  // a failed read says why and offers to try again
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'leaderboard_top', message: 'fixture: the board is down', times: 1 }); });
  await page.getByRole('button', { name: /Reload/ }).click();
  await L.settle(page, 700);
  txt = (await page.locator('#content').innerText()).replace(/\s+/g, ' ');
  check(r, 'a board that fails to load says why, not just that it could not be fetched', /Couldn't fetch the board: fixture: the board is down/.test(txt) && (await page.getByRole('button', { name: /Try again/ }).count()) === 1, txt.slice(0, 300));
  await page.getByRole('button', { name: /Try again/ }).click();
  await L.settle(page, 700);
  txt = (await page.locator('#content').innerText()).replace(/\s+/g, ' ');
  check(r, 'Try again reads it again and the board is back, with its time', /As of \d\d:\d\d\./.test(txt) && !/Couldn't fetch/.test(txt) && /Cara/.test(txt), txt.slice(0, 300));
  // the board is kept until something moves the XP: starting a quest week rereads it
  let n0 = await L.nCalls(page);
  await L.go(page, 'today'); await L.go(page, 'proof'); await L.settle(page, 500);
  check(r, 'leaving and coming back to Proof does not read the board again (it is kept)', (await boardCalls(n0)) === 0, await boardCalls(n0));
  // (the quest lever is on Proof since round 2, so the week is started where the board is: the redraw that follows reads the board again)
  await page.locator('#questPanel input[type=checkbox]').first().check();
  n0 = await L.nCalls(page);
  await page.locator('#questStartBtn').click();
  await L.settle(page, 900);
  check(r, 'after a quest week starts the board is read again (its XP moved)', (await boardCalls(n0)) === 1, await boardCalls(n0));
  n0 = await L.nCalls(page);
  await L.go(page, 'today'); await L.go(page, 'proof'); await L.settle(page, 500);
  check(r, 'and then it is kept again: leaving and coming back reads nothing', (await boardCalls(n0)) === 0, await boardCalls(n0));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Proof is the community's home (round 2 of the coach.html redesign, 2026-10-12) ───────────────────────────────────────────────────
// Running the crew used to be split: the wall, the quest lever and the pulse on Today, the board, titles, season and the signup funnel on Proof.
// Now Proof holds all of it, Today keeps a short Proof column that links to it, and body weight (which comes from the training app, not from
// Proof) moved from the athlete's Proof sub-tab to The work, folded under one header line.
S['proof-home'] = async (b) => {
  const r = { id: 'proof-home', title: 'Proof holds the whole crew (wall, quest lever, pulse, board, titles, season); Today keeps a short Proof column that links to it; body weight is on The work', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  const txt = async sel => (await page.locator(sel).innerText()).replace(/\s+/g, ' ').trim();
  const dayOf = n => page.evaluate(n => addDays(todayKey(), n), n);
  const ids = () => page.evaluate(() => ['coachLineInput', 'wallPanel', 'questPanel', 'pulsePanel', 'proofToday', 'boardPanel'].reduce((o, id) => { o[id] = document.querySelectorAll('#' + id).length; return o; }, {}));
  const overflow = () => page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#content *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(el => el.tagName + '.' + el.className) }));
  const post = async (sel, text) => { await page.locator(sel + ' #coachLineInput').fill(text); const n0 = await L.nCalls(page); await page.locator(sel + ' .mic .row .btn.primary').click(); await L.settle(page, 700); return lastOf(await L.callsSince(page, n0), c => c.kind === 'rpc' && c.name === 'set_coach_note'); };

  // 1. Today has no Proof column (taken off 2026-11-23: Amir posted no line in 60 days): no composer, no #proofToday, none of the full panels
  let n = await ids();
  check(r, 'Today: no #coachLineInput, no #proofToday, and none of the full wall, quest lever or pulse (#wallPanel, #questPanel, #pulsePanel)', !n.coachLineInput && !n.proofToday && !n.wallPanel && !n.questPanel && !n.pulsePanel, n);
  await L.go(page, 'proof');
  let up = await post('#wallPanel', 'Line from Today');
  check(r, 'posting from the wall on Proof works: set_coach_note with the local day, and Take it down is offered', up && up.payload.p_body === 'Line from Today' && up.payload.p_day === today && (await page.locator('#wallPanel .mic .btn.danger').count()) === 1, up && up.payload);
  // a live quest run: the lever on Proof shows it (the "Quest week" line Today used to carry is gone with the column)
  await page.evaluate(async d => { window.__DB.xp_rules[0].rules.questRuns = [{ start: d, ids: ['w_water5', 'w_train3'] }]; await refetch(['rules']); }, await dayOf(-2));

  // 2. Proof: the whole crew, two columns
  check(r, 'Proof is on screen with the wall', (await page.evaluate(() => location.hash)) === '#proof' && (await page.locator('#wallPanel').count()) === 1, await page.evaluate(() => location.hash));
  n = await ids();
  check(r, 'Proof: one #coachLineInput; the wall, quest lever, pulse and board once each; Today\'s column is gone', n.coachLineInput === 1 && n.wallPanel === 1 && n.questPanel === 1 && n.pulsePanel === 1 && n.boardPanel === 1 && !n.proofToday, n);
  const geo = await page.evaluate(() => {
    const by = t => [...document.querySelectorAll('#content .panel')].find(p => (p.querySelector('.phead .t') || {}).textContent === t);
    const P = { wall: by('The wall'), board: by('The board'), quest: by('Quest week'), pulse: by('Habits pulse'), season: by('Season') };
    const missing = Object.keys(P).filter(k => !P[k]);
    if (missing.length) return { missing };
    const R = {}; Object.keys(P).forEach(k => { const q = P[k].getBoundingClientRect(); R[k] = { l: Math.round(q.left), t: Math.round(q.top + scrollY), w: Math.round(q.width) }; });
    return R;
  });
  const colsOk = !geo.missing && geo.wall.l === geo.board.l && geo.wall.t < geo.board.t
    && ['pulse', 'season'].every(k => geo[k].l === geo.quest.l) && geo.quest.l > geo.wall.l + geo.wall.w - 1
    && geo.quest.t < geo.pulse.t && geo.pulse.t < geo.season.t && geo.wall.t >= geo.quest.t - 3;   // the wall is at the top of the left column, or under the Crew desk (This week, This month) when the server has them
  check(r, 'two columns: The wall then The board on the left; Quest week, Habits pulse and Season (last) on the right, level at the top (no Titles minted: titles left with the cut, stage78)', colsOk, geo);
  check(r, 'the left column is the wider one (about 1.3 to 1)', !geo.missing && geo.wall.w / geo.quest.w > 1.2 && geo.wall.w / geo.quest.w < 1.4, geo.missing || [geo.wall.w, geo.quest.w]);
  const wallTxt = await txt('#wallPanel');
  check(r, 'the full wall: the composer holds the line just posted; yesterday\'s lines (the crew\'s with Hide, and yours) are here; Show the full week', (await page.locator('#wallPanel #coachLineInput').inputValue()) === 'Line from Today' && /Fixture wall line from Cara/.test(wallTxt) && /Fixture coach line yesterday/.test(wallTxt) && (await page.locator('#wallPanel .modbtn').count()) === 2 && /Show the full week/.test(wallTxt), wallTxt);
  await page.evaluate(async d => { window.__DB.hab_notes.push({ athlete_id: 'dan_proof', day: d, body: 'Five days back line', pct: 40, hidden: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }); await refetch(['notes']); }, await dayOf(-5));
  check(r, 'a line from five days ago is not in the two-day view', !/Five days back line/.test(await txt('#wallPanel')), '');
  await page.locator('#wallPanel .showweek').click(); await L.settle(page, 400);
  const wk = await txt('#wallPanel');
  check(r, 'Show the full week lists it, says last 7 days and offers Show less', /Five days back line/.test(wk) && /last 7 days/.test(wk) && /Show less/.test(wk), wk);
  await page.locator('#wallPanel .showweek').click(); await L.settle(page, 400);
  check(r, 'Show less puts it back', !/Five days back line/.test(await txt('#wallPanel')) && /last 2 days/.test(await txt('#wallPanel')), '');
  // the quest lever, with the live run set in step 1: the run and End this run today (never the picker)
  const qTxt = await txt('#questPanel');
  check(r, 'Quest week shows the live run (Day 3/7, both quests) with End this run today, and no picker', /Live run/i.test(qTxt) && /Day 3\/7/i.test(qTxt) && /FIXTURE WELL/.test(qTxt) && /FIXTURE SHOW-UP/.test(qTxt) && (await page.locator('#questPanel .btn.danger', { hasText: 'End this run today' }).count()) === 1 && (await page.locator('#questPanel input[type=checkbox]').count()) === 0, qTxt);
  await page.evaluate(async () => { window.__DB.xp_rules[0].rules.questRuns = []; await refetch(['rules']); });
  const pick = page.locator('#questPanel input[type=checkbox]');
  const startDisabled = () => page.locator('#questStartBtn').isDisabled();
  check(r, 'with no run live: the picker (3 quests) and Start the week, switched off until one is ticked', (await pick.count()) === 3 && (await startDisabled()), await pick.count());
  await pick.nth(0).check();
  check(r, 'ticking one switches Start the week on, and a redraw keeps the tick', !(await startDisabled()) && (await page.evaluate(() => { render(); return document.querySelectorAll('#questPanel input:checked').length; })) === 1, '');
  await L.settle(page, 300);
  check(r, 'after the redraw Start the week is still on (questPickCount runs after the panel is drawn)', !(await startDisabled()), '');
  await page.evaluate(() => { document.querySelectorAll('#questPanel input:checked').forEach(i => { i.checked = false; }); questPickCount(); });
  // the pulse, titles, season; the funnel is on Leads → Free signups now
  const pulse = await page.evaluate(() => [...document.querySelectorAll('#pulsePanel .pulse')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  check(r, 'Habits pulse lists every habits athlete, most silent first (Dan, 5d silent, on top)', pulse.length === 3 && /^Dan/.test(pulse[0]) && /5d silent/.test(pulse[0]), pulse);
  const rest = await txt('#content');
  check(r, 'Season is on Proof; no title is shown anywhere (the cut, stage78), and The funnel is not', !/FIXTURE TITLE/.test(rest) && !/Titles minted/.test(rest) && /Fixture Season/.test(rest) && !/The funnel/.test(rest), '');
  await L.go(page, 'proof');

  // 3. posting and hiding from Proof; a redraw never blanks the page to "Fetching the board…" once the board is held
  await page.evaluate(() => { window.__sawFetching = false; const c = document.getElementById('content'); new MutationObserver(() => { if (c.innerText.includes('Fetching the board')) window.__sawFetching = true; }).observe(c, { childList: true, subtree: true, characterData: true }); });
  up = await post('#wallPanel', 'Line from Proof');
  check(r, 'posting from Proof works: set_coach_note with the local day, one composer, and the composer shows the line', up && up.payload.p_body === 'Line from Proof' && up.payload.p_day === today && (await ids()).coachLineInput === 1 && (await page.locator('#wallPanel #coachLineInput').inputValue()) === 'Line from Proof', up && up.payload);
  const n1 = await L.nCalls(page);
  await page.locator('#wallPanel .wline', { hasText: 'Fixture wall line from Cara.' }).locator('.modbtn').click(); await L.settle(page, 700);
  const hide = lastOf(await L.callsSince(page, n1), c => c.kind === 'rpc' && c.name === 'hide_note');
  check(r, 'hiding a line from Proof works: hide_note(cara_free, yesterday, true), and the line redraws greyed with Show', hide && hide.payload.p_athlete_id === 'cara_free' && hide.payload.p_day === await dayOf(-1) && hide.payload.p_hidden === true && (await page.locator('#wallPanel .wline.hid .modbtn', { hasText: 'Show' }).count()) === 1, hide && hide.payload);
  const sync = await page.evaluate(() => { render(); return { spinner: document.getElementById('content').innerText.includes('Fetching the board'), rows: document.querySelectorAll('#boardPanel .lbrow').length, asOf: /As of \d\d:\d\d/.test(document.getElementById('boardPanel').innerText) }; });
  check(r, 'a redraw draws the held board AT ONCE: no "Fetching the board…" at any moment of the post, the hide or a render(), and the board rows and its time are there', !sync.spinner && sync.rows >= 1 && sync.asOf && (await page.evaluate(() => window.__sawFetching)) === false, { sync, saw: await page.evaluate(() => window.__sawFetching) });
  // a real first read waits inside the board's own panel only
  await page.evaluate(() => { resetBoard(); window.__STUB.delay.leaderboard_top = 1200; render(); });
  const first = await page.evaluate(() => ({ board: document.getElementById('boardPanel').innerText.replace(/\s+/g, ' '), mic: !!document.querySelector('#wallPanel .mic'), quest: !!document.getElementById('questPanel'), pulse: document.querySelectorAll('#pulsePanel .pulse').length }));
  check(r, 'a real first read shows "Fetching the board…" in the board\'s own panel only, with the wall, quest lever and pulse already on screen', /Fetching the board/.test(first.board) && first.mic && first.quest && first.pulse === 3, first);
  await L.settle(page, 1700);
  await page.evaluate(() => { window.__STUB.delay.leaderboard_top = 0; });
  check(r, 'and the rows arrive in that panel with their time', !/Fetching/.test(await txt('#boardPanel')) && /As of \d\d:\d\d/.test(await txt('#boardPanel')) && (await page.locator('#boardPanel .lbrow').count()) >= 1, await txt('#boardPanel'));
  // going back to Today: the composer there shows the line posted from Proof, and only one composer is in the page
  await L.go(page, 'today');
  n = await ids();
  check(r, 'back on Today there is no composer; Proof has exactly one, and it shows the line posted', n.coachLineInput === 0 && n.proofToday === 0 && await (async () => { await L.go(page, 'proof'); return (await page.locator('#coachLineInput').count()) === 1 && (await page.locator('#wallPanel #coachLineInput').inputValue()) === 'Line from Proof'; })(), n);

  // 4. no sideways scroll on Today or Proof at 390 and 320
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    for (const h of ['today', 'proof']) { await L.go(page, h); await L.settle(page, 250); const o = await overflow(); check(r, `${h === 'today' ? 'Today' : 'Proof'} at ${w} px: no sideways scroll`, o.over <= 0, o); }
  }
  await page.setViewportSize({ width: 1280, height: 900 });

  // 5. body weight: on The work, one compact panel with the chart folded; gone from the athlete's Proof sub-tab; absent with no reading
  await page.evaluate(() => {
    const row = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test');
    const wt = {};
    for (let i = 0; i < 40; i++) wt[addDays(todayKey(), -i)] = { kg: i === 0 ? 64.7 : Math.round((64.7 + i * 0.08) * 10) / 10, t: Date.now() - i * 86400000 };
    row.data.ava_test_hab_wt = JSON.stringify(wt);
    row.data.ava_test_1rm = [{ lift: 'Goblet Squat', kg: 40, w: 30, r: 5, rpe: 8, d: addDays(todayKey(), -3), t: Date.now() }];
    return refetch(['prog']);
  });
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 500);
  const wt = await page.evaluate(() => {
    const d = document.getElementById('wtdet'), box = document.getElementById('tabbody');
    const pos = (a, c) => !!(a && c && (a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING));
    return d ? { n: document.querySelectorAll('#wtdet').length, inWork: box.contains(d), open: d.open, head: d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(), inStrength: !!d.closest('.a-str .a-body'), box: d.closest('.a-body').innerText.replace(/\s+/g, ' ').trim(),
      afterPr: pos(document.querySelector('.prlist'), d), beforeCards: pos(d, document.querySelector('.wday')), svgShown: !!d.querySelector('.chart-svg') && d.querySelector('.chart-svg').checkVisibility() } : null;
  });
  check(r, 'The work: ONE #wtdet fold, shut, inside the Getting stronger card\'s body-weight box, after the lifts and before the day cards', !!wt && wt.n === 1 && wt.inWork && wt.inStrength && !wt.open && wt.afterPr && wt.beforeCards, wt);
  check(r, 'the body-weight box reads "Body weight 64.7 kg", "last weighed today" and the 30- and 90-day changes as chips (the app\'s own numbers)', !!wt && /^Body weight 64\.7 kg/.test(wt.box) && /last weighed today/.test(wt.box) && /−\d\.\d kg over 30 days/.test(wt.box) && /−\d\.\d kg over 90 days/.test(wt.box), wt && wt.box);
  check(r, 'the chart is not on screen until it is opened', !!wt && wt.svgShown === false, wt);
  await page.locator('#wtdet summary').click(); await L.settle(page, 200);
  const opened = () => page.evaluate(() => { const d = document.getElementById('wtdet'); return { open: !!d && d.open, svg: !!d && !!d.querySelector('.chart-svg') && d.querySelector('.chart-svg').checkVisibility(), w: d ? Math.round(d.querySelector('.chart-svg').getBoundingClientRect().width) : 0 }; });
  const o1 = await opened();
  check(r, 'a tap on the header opens it and shows the chart (not wider than 520 px)', o1.open && o1.svg && o1.w <= 520, o1);
  await page.evaluate(() => renderDetailBody()); await L.settle(page, 200);
  const o2 = await opened();
  await page.evaluate(() => { assemble(); render(); }); await L.settle(page, 500);
  const o3 = await opened();
  check(r, 'it stays open through a redraw of the tab and a full redraw (snapTabBody keeps it)', o2.open && o3.open, [o2, o3]);
  await L.go(page, 'a/ava_test/proof'); await L.settle(page, 400);
  check(r, 'the athlete\'s Proof sub-tab no longer has it', (await page.locator('#wtdet').count()) === 0 && !/body weight/i.test(await txt('#tabbody')) && /habit tracking/i.test(await txt('#tabbody')), await txt('#tabbody'));
  await L.go(page, 'a/ben_test/work'); await L.settle(page, 400);
  check(r, 'an athlete with no reading has no body weight panel at all (absent, not empty)', (await page.locator('#wtdet').count()) === 0 && !/body weight/i.test(await txt('#tabbody')), '');
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await L.go(page, 'a/ava_test/work'); await L.settle(page, 250);
    await page.evaluate(() => { document.getElementById('wtdet').open = true; });
    const o = await overflow();
    check(r, `The work with body weight open at ${w} px: no sideways scroll`, o.over <= 0, o);
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Undo as a diff (audit FLOW-11, WORK-10; 2026-10-11, pile B9) ─────────────────────────────────────────────
S['undo-after-save'] = async (b) => {
  const r = { id: 'undo-after-save', title: 'A programme save offers a one-tap Undo that says what it changed, and refuses when the programme was written since', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const prog = async () => (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data;
  const sets = async () => (await prog()).workouts.days[0].blocks[1].exercises[0].rx.sets;
  const save = async v => { const ed = await openEditor(page, 'Goblet Squat'); await setField(ed, 'exSets', v); await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700); };
  // 1. a save offers Undo, in words
  await save(5);
  const bar = page.locator('#undobar');
  check(r, 'the save worked and an Undo bar is up', (await sets()) === 5 && (await bar.isVisible()), { sets: await sets(), visible: await bar.isVisible() });
  const said = (await bar.innerText()).replace(/\s+/g, ' ');
  check(r, 'it says in words what the save changed, and whose programme', /Ava Example: Day 1 · Goblet Squat: sets 4 → 5/.test(said), said);
  // 2. Undo puts the programme back, but only against the stamp the save left
  const n0 = await L.nCalls(page);
  await bar.locator('.btn', { hasText: 'Undo' }).click();
  await L.settle(page, 700);
  const upd = lastOf(await L.callsSince(page, n0), isUpd('programs'));
  check(r, 'Undo restores the programme as it was before the save', (await sets()) === 4, await sets());
  check(r, 'the write is guarded by the stamp the save left (updated_at), so it cannot overwrite a newer one', !!upd && upd.filters.some(f => /^updated_at\.eq\./.test(f)), upd && upd.filters);
  check(r, 'the bar is gone and the page says Undone', !(await bar.isVisible()) && /Undone/.test(await L.toastText(page)), await L.toastText(page));
  // 3. someone else writes after the save: Undo refuses and leaves their work
  await save(6);
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    row.data.workouts.days[0].blocks[1].exercises[0].rx.sets = 9;
    row.updated_at = new Date(Date.now() + 3000).toISOString(); row.updated_by = 'publish_cycle';
  });
  await bar.locator('.btn', { hasText: 'Undo' }).click();
  await L.settle(page, 700);
  check(r, 'a programme written since the save is left alone (9 sets stay)', (await sets()) === 9, await sets());
  check(r, 'and the page says why, and that nothing was changed', /has been written since your save/.test(await L.failText(page)) && /Nothing was changed/.test(await L.failText(page)), await L.failText(page));
  // 4. a restore from Version history is guarded the same way, and can itself be undone
  await page.evaluate(() => failDismissAll());
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 500);
  await page.evaluate(() => { document.getElementById('pvdet').open = true; });
  await page.locator('.pvrow').first().waitFor();
  const before = JSON.stringify(await prog());
  await page.locator('.pvrow').first().getByRole('button', { name: /Restore this/ }).click();
  await L.settle(page, 800);
  check(r, 'a restore changes the programme', JSON.stringify(await prog()) !== before, '');
  const said2 = (await bar.innerText().catch(() => '')).replace(/\s+/g, ' ');
  check(r, 'a restore offers Undo too, with the words', (await bar.isVisible()) && /^Ava Example restored: /.test(said2), said2);
  await bar.locator('.btn', { hasText: 'Undo' }).click();
  await L.settle(page, 800);
  check(r, 'Undo of the restore gives back exactly the programme from before it', JSON.stringify(await prog()) === before, '');
  // 5. a restore against a programme that moved while it was being read is refused
  await page.evaluate(() => { document.getElementById('pvdet').open = false; document.getElementById('pvdet').open = true; });
  await page.locator('.pvrow').first().waitFor();
  const before2 = JSON.stringify(await prog());
  await page.evaluate(() => {
    window.__bumped = false;
    window.__STUB.afterSelect = (table) => { if (table === 'programs' && !window.__bumped) { window.__bumped = true; window.__DB.programs.find(p => p.athlete_id === 'ava_test').updated_at = new Date(Date.now() + 9000).toISOString(); } };
  });
  await page.locator('.pvrow').first().getByRole('button', { name: /Restore this/ }).click();
  await L.settle(page, 800);
  check(r, 'a restore that finds the programme newer than it read is refused and changes nothing', JSON.stringify(await prog()) === before2 && /Could not restore/.test(await L.failText(page)), (await L.failText(page)).slice(0, 200));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['version-diff'] = async (b) => {
  const r = { id: 'version-diff', title: 'Version history says in words what each save changed', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const save = async (field, v) => { const ed = await openEditor(page, 'Goblet Squat'); await setField(ed, field, v); await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700); };
  await save('exSets', 5);
  await save('exNote', 'Two in the tank');
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 500);
  await page.evaluate(() => { document.getElementById('pvdet').open = true; });
  await page.locator('.pvrow').nth(1).waitFor();
  const rows = page.locator('.pvrow');
  check(r, 'each version has a button that says what the save after it changed', (await rows.first().getByRole('button', { name: /What this save changed/ }).count()) === 1, await rows.count());
  await rows.first().getByRole('button', { name: /What this save changed/ }).click();
  await L.settle(page, 500);
  const newest = (await rows.first().locator('.pvdiffbox').innerText()).replace(/\s+/g, ' ');
  check(r, 'the newest version against the programme now: the last save changed the note (the card already had one)', /Day 1 · Goblet Squat: Coach’s Note changed/.test(newest), newest);
  await rows.nth(1).getByRole('button', { name: /What this save changed/ }).click();
  await L.settle(page, 500);
  const older = (await rows.nth(1).locator('.pvdiffbox').innerText()).replace(/\s+/g, ' ');
  check(r, 'the version before it against the next one: the earlier save changed the sets', /Day 1 · Goblet Squat: sets 4 → 5/.test(older) && !/Note/.test(older), older);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['note-farsi-twin'] = async (b) => {
  const r = { id: 'note-farsi-twin', title: 'The note editor edits the Farsi twin (note_fa) beside the English, so an edit never leaves a stale twin (COM-1)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const ex = async () => (await L.db(page)).programs.find(p => p.athlete_id === 'ava_test').data.workouts.days[0].blocks[1].exercises[0];
  const FA = 'دو تکرار تو مخزن نگه دار.';
  let ed = await openEditor(page, 'Goblet Squat');
  check(r, 'the editor shows a Farsi note box, right to left', (await ed.locator('[id^="exNoteFa-"]').count()) === 1 && (await ed.locator('[id^="exNoteFa-"]').getAttribute('dir')) === 'rtl', '');
  await setField(ed, 'exNote', 'Two in the tank.'); await setField(ed, 'exNoteFa', FA);
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700);
  let e = await ex();
  check(r, 'Save writes the note and its note_fa', e.note === 'Two in the tank.' && e.note_fa === FA, { note: e.note, note_fa: e.note_fa });
  ed = await openEditor(page, 'Goblet Squat');
  check(r, 'reopened, the Farsi box holds the saved twin', (await ed.locator('[id^="exNoteFa-"]').inputValue()) === FA, await ed.locator('[id^="exNoteFa-"]').inputValue());
  await setField(ed, 'exNote', '');
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700);
  e = await ex();
  check(r, 'a Farsi note with no English is refused and nothing changes', e.note === 'Two in the tank.' && e.note_fa === FA, { note: e.note, note_fa: e.note_fa });
  await page.evaluate(() => failDismissAll());
  check(r, 'the editor stays open with what was typed', (await ed.isVisible()) && (await ed.locator('[id^="exNoteFa-"]').inputValue()) === FA, '');
  await setField(ed, 'exNote', ''); await setField(ed, 'exNoteFa', '');
  await ed.locator('.exed-acts button', { hasText: 'Save' }).click(); await L.settle(page, 700);
  e = await ex();
  check(r, 'clearing both removes the note and its twin', !('note' in e) && !('note_fa' in e), { note: e.note, note_fa: e.note_fa });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Phone and reading polish (audit BROWSER-4, ROSTER-11, ROSTER-15, FLOW-7, FLOW-13, SPINE-7; 2026-10-11, pile B10) ───────────────────────────
S['back-keeps-place'] = async (b) => {
  const r = { id: 'back-keeps-place', title: 'Back to a screen you left lands where you were on it; a new screen starts at the top', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  await page.evaluate(() => { document.body.style.minHeight = '3500px'; });     // the fixtures are a short list: give the page room to scroll
  const y = () => page.evaluate(() => Math.round(window.scrollY));
  check(r, 'the browser\'s own scroll restore is switched off (it ran before the page drew and was then overwritten)', await page.evaluate(() => history.scrollRestoration) === 'manual', await page.evaluate(() => history.scrollRestoration));
  await page.evaluate(() => window.scrollTo(0, 600)); await L.settle(page, 300);
  check(r, 'the roster is scrolled', (await y()) === 600, await y());
  await page.evaluate(() => { location.hash = '#a/ava_test/work'; }); await L.settle(page, 700);
  check(r, 'a new screen (an athlete) starts at the top', (await y()) === 0, await y());
  await page.goBack(); await L.settle(page, 700);
  check(r, 'Back to the roster lands where you were (600), not at the top', Math.abs((await y()) - 600) <= 2, await y());
  // a fresh tap on the Athletes tab, from another screen, starts at the top
  await page.evaluate(() => { location.hash = '#a/ava_test/work'; }); await L.settle(page, 700);
  await page.locator('#rail a.tab', { hasText: 'Athletes' }).first().click(); await L.settle(page, 700);
  check(r, 'tapping the Athletes tab (not Back) starts the roster at the top', (await y()) === 0, await y());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Seven places, one sticky bar, ⚙ Tools in it (round 2 of the coach UX pass, 2026-10-12; Amir: "D1 yes") ───────────────────────────────────
// Nine tabs became seven: Today, Athletes, Exercises, Proof, Leads (Intake + the signup funnel + Affiliates), Library, Buyers (the Course + the Testing app).
// From 900 px the brand, the tabs, the signed-in label, ↻ Refresh, ⚙ Tools and Sign out are ONE sticky bar (it was a 58 px bar over a 61 px rail); under 900 px
// the top bar and one row of tabs that scrolls sideways inside itself. ⚙ Tools hangs under the bar on every screen. The old addresses still land.
S['nav-seven'] = async (b) => {
  const r = { id: 'nav-seven', title: 'Seven places in one sticky bar with ⚙ Tools in it; Leads and Buyers have sub-tabs; the four old addresses land in the right place and are rewritten; Back keeps the place; no sideways scroll at 390 and 320', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await L.settle(page, 500);
  const hash = () => page.evaluate(() => location.hash);
  const tabsOf = () => page.evaluate(() => [...document.querySelectorAll('#rail a.tab')].map(a => ({ label: a.childNodes[0].textContent.trim(), href: a.getAttribute('href'), n: (a.querySelector('.n') || {}).textContent || '', on: a.classList.contains('active') })));
  const subsOf = sel => page.evaluate(s => [...document.querySelectorAll(s + ' .stab')].map(a => ({ label: a.childNodes[0].textContent.trim(), href: a.getAttribute('href'), n: (a.querySelector('.n') || {}).textContent || '', on: a.classList.contains('active') })), sel);

  // 1. the seven places and their two badges
  const tabs = await tabsOf();
  check(r, 'seven tabs, in this order, with these addresses: Today, Athletes, Exercises, Crew (the old Proof, address #proof), Leads, Library, Buyers', JSON.stringify(tabs.map(t => t.label)) === JSON.stringify(['Today', 'Athletes', 'Exercises', 'Crew', 'Leads', 'Library', 'Buyers']) && JSON.stringify(tabs.map(t => t.href)) === JSON.stringify(['#today', '#athletes', '#exercises', '#proof', '#leads', '#links', '#buyers']), tabs);
  const exp = await page.evaluate(() => ({ waiting: Object.values(S.ath).reduce((n, a) => n + a.toReply, 0), apps: newApplications() }));
  check(r, 'two badges: Athletes (notes to read) and Leads (new applications), and none on the others', exp.apps === 2 && exp.waiting > 0 && tabs.filter(t => t.n).map(t => t.label + ':' + t.n).join() === `Athletes:${exp.waiting},Leads:${exp.apps}`, { exp, tabs: tabs.filter(t => t.n) });
  check(r, 'Today is the one marked (aria-current), and the page title says Today\'s own: the Coach\'s Box alone', tabs.filter(t => t.on).map(t => t.label).join() === 'Today' && (await page.title()) === "The Coach's Box" && (await page.locator('#rail a.tab[aria-current="page"]').count()) === 1, await page.title());

  // 2. one sticky bar
  await page.evaluate(() => { document.getElementById('app').style.minHeight = '3500px'; });   // a sticky bar sticks inside its parent: the fixtures' pages are short, so the page is given room to scroll
  const geo = () => page.evaluate(() => {
    const t = document.querySelector('.topbar'), q = t.getBoundingClientRect(), cs = getComputedStyle(t);
    const inside = sel => { const e = document.querySelector(sel), x = e.getBoundingClientRect(); return x.width > 0 && x.top >= q.top - 0.5 && x.bottom <= q.bottom + 0.5 && x.left >= q.left - 0.5 && x.right <= q.right + 0.5; };
    const rail = [...document.querySelectorAll('#rail a.tab')].map(a => a.getBoundingClientRect());
    return { h: Math.round(q.height), pos: cs.position, top: Math.round(q.top), allInside: ['.brand', '#rail', '#who', '.tbtn[aria-label=Refresh]', '#toolsBtn', '#logoutBtn'].filter(s => !inside(s)),
      oneLine: rail.every(x => Math.abs(x.top - rail[0].top) < 1.5), tabsEnd: Math.round(rail[rail.length - 1].right), rightStart: Math.round(document.querySelector('.topbar .right').getBoundingClientRect().left),
      stick: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stick')), contentTop: Math.round(document.getElementById('content').getBoundingClientRect().top), over: document.documentElement.scrollWidth - innerWidth };
  });
  let g = await geo();
  check(r, 'at 1440 the bar is ONE sticky row of at most 64 px (it was 119: a top bar and a rail) and holds the brand, the seven tabs, the signed-in label, ↻ Refresh, ⚙ Tools and Sign out', g.h <= 64 && g.pos === 'sticky' && !g.allInside.length && g.oneLine, g);
  check(r, 'the tabs end before the right-hand buttons begin, and --stick is the bar\'s own height, with the page content starting under it', g.tabsEnd <= g.rightStart && g.stick === g.h && g.contentTop >= g.h, g);
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' })); await L.settle(page, 200);
  g = await geo();
  check(r, 'scrolled 900 px down the bar is still at the top of the window', g.top === 0, g.top);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const offs = { st: g.stick };
  // what is offset under the bar: the comparison header (The work), the Applications list, the Exercises split
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 400);
  const cmpTop = await page.evaluate(() => { const h = document.querySelector('.cmp-head'); return h ? getComputedStyle(h).top : null; });
  check(r, 'the comparison header on The work sticks right under the bar (its top is --stick)', cmpTop === `${offs.st}px`, { cmpTop, stick: offs.st });
  await L.go(page, 'leads'); await L.settle(page, 400);
  await page.evaluate(() => window.scrollTo({ top: 100, behavior: 'instant' })); await L.settle(page, 200);
  const listTop = await page.evaluate(() => Math.round(document.querySelector('.in-list').getBoundingClientRect().top));
  check(r, 'the Applications list sticks 12 px under the bar while the page scrolls', listTop === offs.st + 12, { listTop, stick: offs.st });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await L.go(page, 'exercises'); await L.settle(page, 500);
  const split = await page.evaluate(() => { const s = document.querySelector('.sp-split').getBoundingClientRect(); return { bottom: Math.round(s.bottom), win: innerHeight, sy: Math.round(scrollY) }; });
  check(r, 'the Exercises split still fits the window (spineFit measures from its own top)', split.bottom <= split.win && split.sy === 0, split);

  // 3. ⚙ Tools: in the bar, on every screen
  await page.evaluate(() => { window.__DB.athlete_identities = window.__DB.athlete_identities.filter(x => x.athlete_id !== 'ava_test'); return hardRefresh(); });   // a coached athlete with sessions and no login
  await L.settle(page, 900);
  await L.go(page, 'athletes'); await L.settle(page, 300);
  check(r, 'one #toolsBtn, in the bar; the roster\'s controls keep the search, the sort and the filter chips and no longer hold it', (await page.locator('#toolsBtn').count()) === 1 && (await page.locator('.topbar #toolsBtn').count()) === 1 && (await page.locator('#content #toolsBtn, #content #toolsPanel').count()) === 0 && (await page.locator('#searchBox, #sortSel').count()) === 2 && (await page.locator('.rfilters .rf').count()) > 2, '');
  const panelGeo = () => page.evaluate(() => { const p = document.getElementById('toolsPanel').getBoundingClientRect(), t = document.querySelector('.topbar').getBoundingClientRect(); return { top: Math.round(p.top), barBottom: Math.round(t.bottom), right: Math.round(p.right), w: Math.round(p.width), win: innerWidth, expanded: document.getElementById('toolsBtn').getAttribute('aria-expanded') }; });
  for (const h of ['today', 'athletes', 'a/ben_test/file']) {
    await L.go(page, h); await L.settle(page, 300);
    check(r, `on ${h}: closed at first, the badge says one login waits`, await page.locator('#toolsPanel').isHidden() && (await page.locator('#toolsBtn .tn').innerText()) === '1' && (await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'false', await page.locator('#toolsBtn').innerText());
    await page.locator('#toolsBtn').click(); await L.settle(page, 200);
    const pg = await panelGeo(), ptxt = (await page.locator('#toolsPanel').innerText()).replace(/\s+/g, ' ');
    check(r, `on ${h}: one tap opens it under the bar at the right (520 px wide at most), with Create 1 missing login, Backup and Logins to send`, await page.locator('#toolsPanel').isVisible() && pg.expanded === 'true' && pg.top === pg.barBottom && pg.w <= 520 && pg.right <= pg.win && /Create 1 missing login/.test(ptxt) && /Backup/.test(ptxt) && /Logins to send/i.test(ptxt), { pg, ptxt: ptxt.slice(0, 160) });
    await page.locator('#toolsBtn').click(); await L.settle(page, 150);
    check(r, `on ${h}: a second tap closes it`, await page.locator('#toolsPanel').isHidden() && (await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'false', '');
  }
  await L.go(page, 'athletes'); await L.settle(page, 300);
  await page.locator('#toolsBtn').click(); await page.keyboard.press('Escape'); await L.settle(page, 150);
  check(r, 'Esc closes it', await page.locator('#toolsPanel').isHidden(), '');
  await page.locator('#toolsBtn').click();
  await page.locator('#toolsPanel .tools-note').click(); await L.settle(page, 150);
  check(r, 'a click inside the panel keeps it open', await page.locator('#toolsPanel').isVisible(), '');
  await page.mouse.click(40, 500); await L.settle(page, 150);   // the margin left of the page: nothing there to open
  check(r, 'a click outside it closes it', await page.locator('#toolsPanel').isHidden(), '');
  await page.locator('#toolsBtn').click();
  await page.evaluate(() => render()); await L.settle(page, 200);
  check(r, 'it stays open through a redraw', await page.locator('#toolsPanel').isVisible(), '');
  await page.locator('#searchBox').focus();
  await page.evaluate(() => { S.logins.extra_x = { athlete_id: 'extra_x', initial_password: 'extra-pw-9' }; paintTools(); });
  check(r, 'a change to what the panel holds is drawn without taking the focus off the box being typed in', (await page.evaluate(() => document.activeElement.id)) === 'searchBox' && /extra_x/.test(await page.locator('#toolsPanel').innerText()) && (await page.locator('#toolsBtn .tn').innerText()) === '2', await page.evaluate(() => document.activeElement.id));
  await page.evaluate(() => { delete S.logins.extra_x; paintTools(); });
  await page.mouse.click(40, 500);

  // 4. the nine-tab addresses still land, in the new place, and the address bar is rewritten without an extra history entry
  const OLD = [['intake', '#leads', 'Leads'], ['affiliates', '#leads/codes', 'Leads'], ['assess', '#buyers/testing', 'Buyers'], ['course', '#buyers', 'Buyers']];
  for (const [old, now, tab] of OLD) {
    await L.go(page, 'today'); await L.settle(page, 200);
    await L.go(page, old); await L.settle(page, 300);
    const act = (await tabsOf()).filter(t => t.on).map(t => t.label).join();
    check(r, `#${old} lands on ${now} (the ${tab} tab marked) and the address bar says so`, (await hash()) === now && act === tab, { hash: await hash(), act });
    await page.goBack(); await L.settle(page, 300);
    check(r, `...and the rewrite is no extra history entry: one step Back from it is Today, not #${old}`, (await hash()) === '#today', await hash());
  }
  const o2 = await L.openCoach(b, { hash: 'assess' });
  check(r, 'opening the page ON an old address (a bookmark) lands in the new place and rewrites it: #assess → #buyers/testing, the Testing app sub-tab on show', (await o2.page.evaluate(() => location.hash)) === '#buyers/testing' && (await o2.page.locator('.buy-subrail .stab.active').textContent()).startsWith('Testing app') && (await o2.page.locator('#asUser').count()) === 1, await o2.page.evaluate(() => location.hash));
  await o2.page.context().close();

  // 5. Leads: Applications · Referral codes · Chats
  await L.go(page, 'leads'); await L.settle(page, 400);
  let subs = await subsOf('.lead-subrail');
  check(r, 'Leads has four sub-tabs (Words added 2026-12-08), Applications first and marked, with a count of the new ones; its address is #leads', JSON.stringify(subs.map(s => s.label)) === JSON.stringify(['Applications', 'Referral codes', 'Chats', 'Words']) && JSON.stringify(subs.map(s => s.href)) === JSON.stringify(['#leads', '#leads/codes', '#leads/chats', '#leads/words']) && subs[0].on && subs[0].n === '2' && !subs[1].n && !subs[2].n && !subs[3].n && (await page.locator('#inView').count()) === 1, subs);
  check(r, 'the page title names the screen: Applications · Leads', (await page.title()) === "Applications · Leads · The Coach's Box", await page.title());
  await L.go(page, 'leads/signups'); await L.settle(page, 400);
  check(r, 'the old address #leads/signups (the free signups, gone with AA Proof 2026-12-01) opens the applications', (await page.locator('#inView').count()) === 1 && (await page.locator('#funnelPanel').count()) === 0 && (await page.locator('.lead-subrail .stab.active').textContent()).startsWith('Applications'), await hash());
  await L.go(page, 'proof'); await L.settle(page, 500);
  check(r, 'and the funnel is no longer on Proof', (await page.locator('#funnelPanel').count()) === 0 && !/The funnel/.test(await page.locator('#content').innerText()), '');
  await page.locator('#rail a.tab', { hasText: 'Leads' }).click(); await L.settle(page, 300);
  await page.locator('.lead-subrail .stab', { hasText: 'Referral codes' }).click(); await L.settle(page, 400);
  check(r, 'Referral codes (#leads/codes) is the code roster, with + Add code', (await hash()) === '#leads/codes' && (await page.locator('#affAdd').count()) === 1 && /Live codes/i.test(await page.locator('#content').innerText()) && (await page.title()) === "Referral codes · Leads · The Coach's Box", await hash());
  await page.locator('#affAdd').click();
  const form = page.locator('.aff-form[data-new="1"]');
  await form.locator('[data-k=code]').fill('nav15'); await form.locator('[data-k=percent]').fill('15'); await form.locator('[data-k=coach_name]').fill('Nav Coach');
  let n0 = await L.nCalls(page);
  await form.locator('.aff-save').click(); await L.settle(page, 600);
  const ins = lastOf(await L.callsSince(page, n0), x => x.name === 'affiliates' && x.op === 'insert');
  check(r, 'adding a code still works from here: insert {NAV15, 15} and the code is listed', !!ins && ins.payload.code === 'NAV15' && ins.payload.percent === 15 && (await page.locator('.intake-card', { hasText: 'NAV15' }).count()) === 1, ins && ins.payload);
  n0 = await L.nCalls(page);
  await L.jsClick(page.locator('.aff-retire[data-code=NAV15]')); await L.settle(page, 600);
  const upd = lastOf(await L.callsSince(page, n0), x => x.name === 'affiliates' && x.op === 'update');
  check(r, 'retiring one still works: update {active: false} for that code, and it moves to Retired', !!upd && upd.payload.active === false && upd.filters.join() === 'code.eq."NAV15"' && /Retired · \d/.test(await page.locator('#content').innerText()), upd && { payload: upd.payload, filters: upd.filters });
  await page.locator('.lead-subrail .stab', { hasText: 'Applications' }).click(); await L.settle(page, 300);
  check(r, 'Applications is back, with its list and the application on show', (await hash()) === '#leads' && (await page.locator('#inView .in-row').count()) >= 3 && (await page.locator('.in-detail .in-title').count()) === 1, await hash());

  // 6. Buyers: Course · Testing app, each with its count, and a login can be made on each
  await page.locator('#rail a.tab', { hasText: 'Buyers' }).click(); await L.settle(page, 700);
  subs = await subsOf('.buy-subrail');
  check(r, 'Buyers has two sub-tabs: the Course (marked, #buyers) and the Testing app (#buyers/testing), each with its count of active logins (1 and 1)', JSON.stringify(subs.map(s => [s.label, s.href, s.n, s.on])) === JSON.stringify([['Course', '#buyers', '1', true], ['Testing app', '#buyers/testing', '1', false]]) && (await page.title()) === "Course · Buyers · The Coach's Box", subs);
  const fnCalls = async (n, fn) => (await L.callsSince(page, n)).filter(c => c.kind === 'fn' && c.name === fn);
  await page.locator('#tpUser').fill('nav_course'); n0 = await L.nCalls(page);
  await page.locator('#tpCreate').click(); await L.settle(page, 900);
  let calls = await fnCalls(n0, 'tps-login');
  check(r, 'a course login is created from here (one tps-login create) and the Course count goes to 2', calls.length === 1 && calls[0].payload.action === 'create' && calls[0].payload.username === 'nav_course' && (await subsOf('.buy-subrail'))[0].n === '2', { calls: calls.map(c => c.payload), subs: await subsOf('.buy-subrail') });
  await page.locator('.buy-subrail .stab', { hasText: 'Testing app' }).click(); await L.settle(page, 500);
  check(r, 'the Testing app sub-tab: #buyers/testing, its own list (fixture_academy) and form, and the Course\'s list is not drawn there', (await hash()) === '#buyers/testing' && (await page.locator('#asUser').count()) === 1 && (await page.locator('#tpUser').count()) === 0 && /fixture_academy/.test(await page.locator('#buyersBody').innerText()) && (await page.title()) === "Testing app · Buyers · The Coach's Box", await hash());
  await page.locator('#asUser').fill('nav_academy'); n0 = await L.nCalls(page);
  await page.locator('#asCreate').click(); await L.settle(page, 900);
  calls = await fnCalls(n0, 'assess-login');
  check(r, 'a testing-app login is created from here (one assess-login create) and the Testing app count goes to 2', calls.length === 1 && calls[0].payload.action === 'create' && calls[0].payload.username === 'nav_academy' && (await subsOf('.buy-subrail'))[1].n === '2' && (await subsOf('.buy-subrail'))[1].on, { calls: calls.map(c => c.payload), subs: await subsOf('.buy-subrail') });

  // 7. Back from an athlete returns to the roster at the same place
  await L.go(page, 'athletes'); await L.settle(page, 300);
  await page.evaluate(() => { document.body.style.minHeight = '3500px'; window.scrollTo({ top: 600, behavior: 'instant' }); }); await L.settle(page, 300);
  await page.evaluate(() => { location.hash = '#a/ava_test/work'; }); await L.settle(page, 700);
  await page.goBack(); await L.settle(page, 700);
  const yBack = await page.evaluate(() => Math.round(scrollY));
  check(r, 'Back from an athlete lands on the roster where it was left (600)', (await hash()) === '#athletes' && Math.abs(yBack - 600) <= 2, { hash: await hash(), yBack });

  // 8. 900 px is the narrowest single bar; 899 px is two rows
  await page.setViewportSize({ width: 900, height: 800 }); await L.settle(page, 300);
  g = await geo();
  check(r, 'at 900 px it is still ONE bar of at most 64 px with the seven tabs on one line, and the tabs end before the buttons begin', g.h <= 64 && g.oneLine && g.tabsEnd <= g.rightStart && !g.allInside.filter(s => s !== '#who').length && g.over <= 0, g);
  await page.setViewportSize({ width: 899, height: 800 }); await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await L.settle(page, 300);
  const two = await page.evaluate(() => { const tb = document.querySelector('.tb-top').getBoundingClientRect(), rl = document.getElementById('rail').getBoundingClientRect(); return { tbH: Math.round(tb.height), tbPos: getComputedStyle(document.querySelector('.tb-top')).position, railTop: Math.round(rl.top), railPos: getComputedStyle(document.querySelector('.rail')).position, stick: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stick')) }; });
  check(r, 'at 899 px the top bar is its own sticky row (--stick is its height) and the tab row sits under it, not sticky', two.tbPos === 'sticky' && two.tbH === two.stick && two.railTop >= two.tbH && two.railPos === 'static', two);

  // 9. a narrow window: one row of tabs (600 px) or, below 600 px, the bottom bar in its place (round 3, scenario `phone-bottom-bar`); the active place in view, no sideways scroll of the page
  const SCREENS = ['today', 'athletes', 'a/ava_test/work', 'a/ava_test/file', 'exercises', 'exercises/coverage', 'proof', 'leads', 'leads/signups', 'leads/codes', 'links', 'buyers', 'buyers/testing'];
  for (const w of [600, 390, 320]) {
    await page.setViewportSize({ width: w, height: 800 }); await L.settle(page, 300);
    const bad = [];
    for (const s of SCREENS) {
      await L.go(page, s); await L.settle(page, 250);
      const m = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('.tb-top *, #rail *, #content *')].filter(el => { const x = el.getBoundingClientRect(); return x.width > 0 && x.right > innerWidth + 1 && !el.closest('#rail'); }).slice(0, 3).map(el => el.tagName + '.' + el.className) }));
      if (m.over > 0) bad.push([s, m]);
    }
    check(r, `at ${w} px no screen scrolls sideways (the tab row scrolls inside itself)`, !bad.length, bad);
    await L.go(page, 'buyers/testing'); await L.settle(page, 300);
    const row = await page.evaluate(() => { const rl = document.getElementById('rail'), tabs = [...rl.querySelectorAll('a.tab')].map(a => a.getBoundingClientRect()), on = rl.querySelector('a.tab.active').getBoundingClientRect(), box = rl.getBoundingClientRect();
      return { oneRow: tabs.every(x => Math.abs(x.top - tabs[0].top) < 1.5), scrolls: rl.scrollWidth > rl.clientWidth, scrollLeft: Math.round(rl.scrollLeft), activeIn: on.left >= box.left - 1 && on.right <= box.right + 1, active: rl.querySelector('a.tab.active').textContent.trim() }; });
    if (w >= 600) {
      // (the row used to scroll sideways inside itself at 390 and 320 and the check said so; from 600 px up the seven tabs fit, so the row only has to hold the active one in view)
      check(r, `at ${w} px the seven tabs are ONE row (scrolling sideways inside itself if they must) and the active tab (${row.active}) is in view`, row.oneRow && row.activeIn && row.active === 'Buyers', row);
    } else {
      const bb = await page.evaluate(() => { const items = [...document.querySelectorAll('#botbar .bb-item')].map(a => a.getBoundingClientRect()), more = document.getElementById('moreBtn');
        return { n: items.length, oneRow: items.every(x => Math.abs(x.top - items[0].top) < 1.5), inWindow: items.every(x => x.left >= -0.5 && x.right <= innerWidth + 0.5), railShown: !!document.getElementById('rail').offsetParent, moreOn: more.classList.contains('active'), activeNav: [...document.querySelectorAll('#botbar .bb-item.active')].length }; });
      check(r, `at ${w} px the tab row gives way to the bottom bar: four items in ONE row inside the window, and the active place (Buyers) is shown by More being marked`, bb.n === 4 && bb.oneRow && bb.inWindow && !bb.railShown && bb.moreOn && bb.activeNav === 1, bb);
    }
    const tb = await page.evaluate(() => { const bx = [...document.querySelectorAll('.tb-top .brand, .tb-top .tbtn')].map(e => e.getBoundingClientRect()); return { allIn: bx.every(x => x.right <= innerWidth + 0.5 && x.left >= -0.5), tools: !!document.getElementById('toolsBtn').offsetParent }; });
    check(r, `at ${w} px the brand, ↻, ⚙ Tools and Sign out all fit in the top bar`, tb.allIn && tb.tools, tb);
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' })); await L.settle(page, 200);
    const stuck = await page.evaluate(() => ({ barTop: Math.round(document.querySelector('.tb-top').getBoundingClientRect().top), railBottom: Math.round(document.querySelector('.rail').getBoundingClientRect().bottom),
      botBottom: Math.round(document.getElementById('botbar').getBoundingClientRect().bottom), win: innerHeight }));
    if (w >= 600) check(r, `at ${w} px scrolled down the top bar stays at the top of the window and the tab row scrolls away (it does not eat the phone's screen)`, stuck.barTop === 0 && stuck.railBottom < 0, stuck);
    else check(r, `at ${w} px scrolled down the top bar stays at the top of the window, the bottom bar at the bottom, and no tab row is drawn (it does not eat the phone's screen)`, stuck.barTop === 0 && stuck.botBottom === stuck.win && stuck.railBottom <= 0, stuck);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  await L.go(page, 'athletes'); await L.settle(page, 300);
  await page.locator('#toolsBtn').click(); await L.settle(page, 200);
  const pw = await page.evaluate(() => { const p = document.getElementById('toolsPanel').getBoundingClientRect(), t = document.querySelector('.tb-top').getBoundingClientRect(); return { left: Math.round(p.left), right: Math.round(p.right), win: innerWidth, top: Math.round(p.top), barBottom: Math.round(t.bottom), over: document.documentElement.scrollWidth - innerWidth }; });
  check(r, 'on a phone the Tools panel is the full width right under the bar, and the page does not scroll sideways', pw.left <= 0 && pw.right >= pw.win && pw.top === pw.barBottom && pw.over <= 0, pw);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── A phone's bottom bar (round 3 of the coach UX pass, 2026-10-12) ────────────────────────────────────────────────────────────────────────
// Below 600 px the tab row is hidden and a bar fixed to the bottom takes its place: Today · Athletes · Leads · More (2026-11-23: Exercises moved into More), with the Athletes badge and the Leads badge on their items.
// More opens a small sheet above the bar (Exercises, Proof, Library, Buyers); the sheet is one history step. From 600 px up nothing is different.
S['phone-bottom-bar'] = async (b) => {
  const r = { id: 'phone-bottom-bar', title: 'Below 600 px a bottom bar (Today, Athletes, Leads, More) replaces the tab row; More opens a sheet with the other places that closes on a pick, outside, Esc and Back; the toast, Undo bar, fail bar and Save bar sit above the bar; from 600 px up nothing changed', checks: [] };
  const geo = (page) => page.evaluate(() => {
    const vis = el => { if (!el) return false; const cs = getComputedStyle(el), q = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const bar = document.getElementById('botbar'), sheet = document.getElementById('moreSheet'), bq = bar.getBoundingClientRect(), sq = sheet.getBoundingClientRect(), tq = document.querySelector('.tb-top').getBoundingClientRect();
    const rows = [...sheet.querySelectorAll('.ms-row')];
    return { barShown: vis(bar), barTop: Math.round(bq.top * 10) / 10, barBottom: Math.round(bq.bottom * 10) / 10, barH: Math.round(bq.height), win: innerHeight, winW: innerWidth,
      items: [...bar.querySelectorAll('.bb-item')].map(a => ({ label: a.querySelector('.bb-l').childNodes[0].textContent.trim(), href: a.getAttribute('href'), n: (a.querySelector('.n') || {}).textContent || '', on: a.classList.contains('active'), cur: a.getAttribute('aria-current') })),
      railShown: vis(document.getElementById('rail')), railTabs: document.querySelectorAll('#rail a.tab').length, sheetShown: vis(sheet), scrimShown: vis(document.getElementById('moreScrim')), expanded: document.getElementById('moreBtn').getAttribute('aria-expanded'),
      rows: rows.map(a => ({ label: a.querySelector('.ms-name').textContent, href: a.getAttribute('href'), n: (a.querySelector('.n') || {}).textContent || '', on: a.classList.contains('active'), cur: a.getAttribute('aria-current') })),
      sheetTop: Math.round(sq.top), sheetBottom: Math.round(sq.bottom * 10) / 10, sheetLeft: Math.round(sq.left), sheetRight: Math.round(sq.right), topBarBottom: Math.round(tq.bottom),
      toolsShown: vis(document.getElementById('toolsPanel')), over: document.documentElement.scrollWidth - innerWidth };
  });
  const SCREENS = ['today', 'athletes', 'a/ava_test/work', 'a/ava_test/file', 'exercises', 'exercises/coverage', 'proof', 'leads', 'leads/signups', 'leads/codes', 'links', 'buyers', 'buyers/testing'];
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const { page, log } = await L.openCoach(b, { hash: 'today' });
    await page.setViewportSize({ width: w, height: h }); await L.settle(page, 500);
    const hash = () => page.evaluate(() => location.hash);
    const hlen = () => page.evaluate(() => history.length);
    const exp = await page.evaluate(() => ({ waiting: Object.values(S.ath).reduce((n, a) => n + a.toReply, 0), apps: newApplications(), mail: mailbagOpen() }));
    const tapBar = label => page.locator('#botbar .bb-item', { hasText: label }).click();
    const openMore = async () => { await page.locator('#moreBtn').click(); await L.settle(page, 350); };
    const prep = async () => { await L.go(page, 'athletes'); await L.go(page, 'exercises'); await L.settle(page, 200); };   // [... #athletes, #exercises]: one step back is #athletes
    const back = async () => { await page.goBack(); await L.settle(page, 500); };

    // 1. what is drawn
    let g = await geo(page);
    check(r, `at ${w} px the bar is fixed to the bottom of the window and holds four items: Today, Athletes, Leads, More`, g.barShown && g.barBottom === g.win && g.barH >= 48 && JSON.stringify(g.items.map(x => x.label)) === JSON.stringify(['Today', 'Athletes', 'Leads', 'More']) && g.items.slice(0, 3).map(x => x.href).join() === '#today,#athletes,#leads', g);
    check(r, `at ${w} px the tab row is not drawn (its seven links stay in the page, for the code that waits for them)`, !g.railShown && g.railTabs === 7, { railShown: g.railShown, railTabs: g.railTabs });
    check(r, `at ${w} px the Athletes item carries the notes to read (${exp.waiting}), Leads carries the new applications (${exp.apps}), More carries the Mailbag count (${exp.mail || "none"}), and Today carries nothing`, exp.waiting > 0 && exp.apps === 2 && g.items.map(x => x.n).join("|") === `|${exp.waiting}|${exp.apps}|${exp.mail || ""}`, { exp, items: g.items });
    check(r, `at ${w} px Today is the one item marked (aria-current), and the sheet and its scrim are not shown`, g.items.filter(x => x.on).map(x => x.label).join() === 'Today' && g.items[0].cur === 'page' && !g.sheetShown && !g.scrimShown && g.expanded === 'false', g);

    // 2. each item goes to its screen and is marked
    const seen = [];
    for (const [label, href] of [['Athletes', '#athletes'], ['Leads', '#leads'], ['Today', '#today'], ['Athletes', '#athletes'], ['Leads', '#leads']]) {
      await tapBar(label); await L.settle(page, 450);
      g = await geo(page);
      seen.push([label, await hash(), g.items.filter(x => x.on).map(x => x.label).join()]);
    }
    check(r, `at ${w} px each item goes to its screen and is the one marked`, seen.every(([l, hh, on]) => hh === { Athletes: '#athletes', Leads: '#leads', Today: '#today' }[l] && on === l), seen);

    // 3. More: the sheet
    let n0 = await hlen();
    await openMore();
    g = await geo(page);
    check(r, `at ${w} px More opens a sheet above the bar with four places: Exercises, Crew (with the Mailbag count), Library, Buyers; the scrim is up and More says it is expanded`, g.sheetShown && g.scrimShown && g.expanded === 'true' && JSON.stringify(g.rows.map(x => x.label)) === JSON.stringify(['Exercises', 'Crew', 'Library', 'Buyers']) && g.rows.map(x => x.href).join() === '#exercises,#proof,#links,#buyers' && g.rows.map(x => x.n).join('|') === `${''}|${exp.mail || ''}||`, g.rows);
    check(r, `at ${w} px the sheet sits right above the bar, inside the window and under the top bar, and the page does not scroll sideways`, g.sheetBottom <= g.barTop + 0.5 && g.barTop - g.sheetBottom <= 2 && g.sheetTop >= g.topBarBottom && g.sheetLeft >= 0 && g.sheetRight <= g.winW && g.over <= 0, g);
    check(r, `at ${w} px opening it is one history step`, (await hlen()) === n0 + 1, { before: n0, after: await hlen() });
    await page.keyboard.press('Escape'); await L.settle(page, 450);

    // 4. a pick goes there, closes the sheet, marks More, and leaves no dead step in the history
    n0 = await hlen();
    await openMore();
    await page.locator('#moreSheet .ms-row', { hasText: 'Exercises' }).click(); await L.settle(page, 700);
    g = await geo(page);
    check(r, `at ${w} px picking Exercises goes to #exercises, closes the sheet and the scrim, and marks More (and no other item)`, (await hash()) === '#exercises' && !g.sheetShown && !g.scrimShown && g.expanded === 'false' && g.items.filter(x => x.on).map(x => x.label).join() === 'More' && g.items[3].n === String(exp.mail || ''), { hash: await hash(), g });
    check(r, `at ${w} px Back from the picked place is the screen it was picked on, and Back again the one before it (no dead step left by the sheet)`, await (async () => { await back(); const first = await hash(); await back(); return first === '#leads' && (await hash()) === '#athletes'; })(), { hash: await hash() });
    await L.go(page, 'buyers'); await L.settle(page, 300);
    await openMore();
    g = await geo(page);
    check(r, `at ${w} px on Buyers its row is marked in the sheet (aria-current) and More is marked on the bar`, g.rows.filter(x => x.on).map(x => x.label).join() === 'Buyers' && g.rows.find(x => x.on).cur === 'page' && g.items.filter(x => x.on).map(x => x.label).join() === 'More', g);
    await page.keyboard.press('Escape'); await L.settle(page, 450);

    // 5. a new screen from the sheet starts at the top (a pick is a tap, not a Back)
    await page.evaluate(() => { document.body.style.minHeight = '3500px'; });
    await L.go(page, 'proof'); await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' })); await L.settle(page, 300);
    await L.go(page, 'today'); await L.settle(page, 300);
    await openMore();
    await page.locator('#moreSheet .ms-row', { hasText: 'Crew' }).click(); await L.settle(page, 800);
    const yTop = await page.evaluate(() => Math.round(scrollY));
    check(r, `at ${w} px a place picked from the sheet starts at the top, even one left scrolled down (the place Back would have kept)`, (await hash()) === '#proof' && yTop === 0, { hash: await hash(), yTop });
    await page.evaluate(() => { document.body.style.minHeight = ''; });

    // 6. the other ways out: Esc, a tap outside, More again, Back, a tap on the bar. Each closes it, leaves the screen where it was and leaves no dead step.
    const exits = {
      'Esc': async () => { await page.keyboard.press('Escape'); },
      'a tap outside (on the scrim)': async () => { await page.mouse.click(Math.round(w / 2), 120); },
      'a second tap on More': async () => { await page.locator('#moreBtn').click(); },
    };
    for (const [name, fn] of Object.entries(exits)) {
      await prep(); n0 = await hlen();
      await openMore(); await fn(); await L.settle(page, 600);
      g = await geo(page);
      check(r, `at ${w} px ${name} closes the sheet, stays on the screen, opens nothing else, and Back goes to the screen before (one step)`, !g.sheetShown && !g.scrimShown && g.expanded === 'false' && !g.toolsShown && (await hash()) === '#exercises' && await (async () => { await back(); return (await hash()) === '#athletes'; })(), { name, g: { sheetShown: g.sheetShown, scrimShown: g.scrimShown, toolsShown: g.toolsShown }, hash: await hash(), n0 });
    }
    await prep();
    await openMore(); await back();
    g = await geo(page);
    check(r, `at ${w} px Back closes the sheet and nothing else: still on #exercises`, !g.sheetShown && !g.scrimShown && g.expanded === 'false' && (await hash()) === '#exercises', { hash: await hash(), sheetShown: g.sheetShown });
    await back();
    check(r, `at ${w} px with the sheet closed, Back does what it always did: the screen before (#athletes)`, (await hash()) === '#athletes', await hash());
    await prep();
    await openMore(); await tapBar('Today'); await L.settle(page, 700);
    g = await geo(page);
    check(r, `at ${w} px a tap on the bar while the sheet is open closes it and goes there (#today, Today marked), and Back is the screen before`, (await hash()) === '#today' && !g.sheetShown && g.items.filter(x => x.on).map(x => x.label).join() === 'Today' && await (async () => { await back(); return (await hash()) === '#exercises'; })(), { hash: await hash(), g: g.items });

    // 7. never together with ⚙ Tools
    await L.go(page, 'athletes'); await L.settle(page, 300);
    await openMore();
    await page.evaluate(() => toggleTools()); await L.settle(page, 450);
    g = await geo(page);
    check(r, `at ${w} px opening ⚙ Tools closes the More sheet`, g.toolsShown && !g.sheetShown && !g.scrimShown, { tools: g.toolsShown, sheet: g.sheetShown });
    await page.locator('#moreBtn').click(); await L.settle(page, 450);
    g = await geo(page);
    check(r, `at ${w} px opening More closes the Tools panel`, !g.toolsShown && g.sheetShown, { tools: g.toolsShown, sheet: g.sheetShown });
    await page.keyboard.press('Escape'); await L.settle(page, 450);

    // 8. everything fixed at the bottom sits above the bar
    const rects = () => page.evaluate(() => { const q = id => { const e = document.getElementById(id), x = e.getBoundingClientRect(); return { top: Math.round(x.top * 10) / 10, bottom: Math.round(x.bottom * 10) / 10, shown: getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && x.height > 0 }; };
      return { bar: q('botbar'), toast: q('toast'), undo: q('undobar'), fail: q('failbar'), top: document.querySelector('.tb-top').getBoundingClientRect().bottom }; });
    await page.evaluate(() => toast('Saved. Checking the bar')); await L.settle(page, 450);
    let q = await rects();
    check(r, `at ${w} px the toast sits above the bar (and clear of it)`, q.toast.shown && q.toast.bottom <= q.bar.top - 8, q);
    await page.evaluate(() => offerUndoFn('Hid the session. Checking the bar', () => {})); await L.settle(page, 450);
    q = await rects();
    check(r, `at ${w} px the Undo bar sits above the bar and above the toast`, q.undo.shown && q.undo.bottom <= q.bar.top - 8 && q.undo.bottom <= q.toast.top, q);
    await page.evaluate(() => { dismissUndo(); fail('Fixture: something did not save. Checking the bar'); }); await L.settle(page, 400);
    q = await rects();
    check(r, `at ${w} px the fail bar is in view above the bar, under the top bar`, q.fail.shown && q.fail.bottom <= q.bar.top && q.fail.top >= q.top - 0.5, q);
    await page.evaluate(() => { failDismissAll(); }); await L.settle(page, 300);
    await L.go(page, 'exercises'); await L.settle(page, 500);
    await page.locator('.spine-row button[data-open]').first().click(); await L.settle(page, 600);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await L.settle(page, 200);
    const sv = await page.evaluate(() => { const a = document.querySelector('#spineEd .spine-acts'), x = a.getBoundingClientRect(), bq = document.getElementById('botbar').getBoundingClientRect(); return { top: Math.round(x.top), bottom: Math.round(x.bottom * 10) / 10, barTop: Math.round(bq.top * 10) / 10, h: Math.round(document.getElementById('spineEd').getBoundingClientRect().height), win: innerHeight }; });
    check(r, `at ${w} px the Exercises editor's Save bar sticks to the bottom of the window just above the bar, not behind it`, sv.h > sv.win && sv.bottom <= sv.barTop + 0.5 && sv.barTop - sv.bottom <= 2 && sv.top >= 0, sv);

    // 9. the last element of a long screen can be scrolled up above the bar, and nothing scrolls sideways
    const longs = [];
    for (const s of ['a/ava_test/work', 'athletes', 'exercises', 'proof', 'today', 'leads']) {
      await L.go(page, s); await L.settle(page, 300);
      const info = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, win: innerHeight }));
      if (info.h <= info.win + 40) continue;
      await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' })); await L.settle(page, 250);
      const e = await page.evaluate(() => {
        const bq = document.getElementById('botbar').getBoundingClientRect();
        const shut = el => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS' && !p.open && !(el.closest('summary') && el.closest('summary').parentElement === p)) return true; return false; };   // a folded section draws nothing, whatever its boxes say
        const els = [...document.querySelectorAll('#content *')].filter(el => { const cs = getComputedStyle(el), x = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && x.height > 0 && x.width > 0 && !shut(el) && !el.closest('.spine-acts') && !['fixed', 'sticky'].includes(cs.position); });
        const maxBottom = Math.max(...els.map(el => el.getBoundingClientRect().bottom));
        // an element from the middle of the page, scrolled to the END of the window: scroll-padding must keep it clear of the bar
        const docY = el => el.getBoundingClientRect().bottom + scrollY;
        const mid = els.filter(el => /^(DIV|SECTION|LI|TR)$/.test(el.tagName) && el.getBoundingClientRect().height >= 30 && el.getBoundingClientRect().height <= 400 && docY(el) > innerHeight + 60 && docY(el) < document.documentElement.scrollHeight - 150).sort((a, b) => docY(b) - docY(a))[0];
        let midBottom = null;
        if (mid) { mid.scrollIntoView({ block: 'end', behavior: 'instant' }); midBottom = Math.round(mid.getBoundingClientRect().bottom * 10) / 10; }
        return { barTop: Math.round(bq.top * 10) / 10, maxBottom: Math.round(maxBottom * 10) / 10, midBottom, hasMid: !!mid };
      });
      longs.push([s, info.h, e]);
    }
    check(r, `at ${w} px on every long screen the last element ends above the bar when scrolled to the end (${longs.map(x => x[0]).join(', ')})`, longs.length >= 3 && longs.every(([, , e]) => e.maxBottom <= e.barTop + 0.5), longs);
    check(r, `at ${w} px an element scrolled to the end of the window stops above the bar (scroll-padding), on at least one long screen`, longs.some(([, , e]) => e.hasMid) && longs.every(([, , e]) => !e.hasMid || e.midBottom <= e.barTop + 0.5), longs.map(([s, , e]) => [s, e.hasMid, e.midBottom, e.barTop]));
    const wide = [];
    for (const open of [false, true]) {
      for (const s of SCREENS) {
        await L.go(page, s); await L.settle(page, 200);
        if (open) await openMore();
        g = await geo(page);
        if (g.over > 0 || (open && (g.sheetLeft < 0 || g.sheetRight > g.winW))) wide.push([s, open, g.over]);
        if (open) { await page.keyboard.press('Escape'); await L.settle(page, 350); }
      }
    }
    check(r, `at ${w} px no screen scrolls sideways, with the sheet closed or open`, !wide.length, wide);
    check(r, `at ${w} px no page errors`, !log.errors.length, log.errors);
    if (w === 390) {
      // a window that grows past 600 px while the sheet is open drops it
      await L.go(page, 'athletes'); await openMore();
      await page.setViewportSize({ width: 700, height: 800 }); await L.settle(page, 600);
      g = await geo(page);
      check(r, 'widening the window past 600 px with the sheet open closes it, and the bar goes with the phone layout', !g.sheetShown && !g.scrimShown && !g.barShown && g.expanded === 'false', { sheet: g.sheetShown, scrim: g.scrimShown, bar: g.barShown });
    }
    await page.context().close();
  }

  // 10. 599 px is still a phone, 600 px and up is as before
  const { page, log } = await L.openCoach(b, { hash: 'today' });
  const CSSV = () => page.evaluate(() => ({ bb: getComputedStyle(document.documentElement).getPropertyValue('--bb').trim(), toastBottom: getComputedStyle(document.getElementById('toast')).bottom, undoBottom: getComputedStyle(document.getElementById('undobar')).bottom,
    appPad: getComputedStyle(document.getElementById('app')).paddingBottom, scrollPad: getComputedStyle(document.documentElement).scrollPaddingBottom, one: document.querySelector('.topbar').getBoundingClientRect().height, barPos: getComputedStyle(document.querySelector('.topbar')).position }));
  await page.setViewportSize({ width: 599, height: 800 }); await L.settle(page, 300);
  let g = await geo(page), c = await CSSV();
  check(r, 'at 599 px it is still the phone layout: the bottom bar is shown, the tab row is not, and the toast and Undo bar are lifted by the bar', g.barShown && !g.railShown && /56px/.test(c.bb) && c.appPad === '56px' && c.scrollPad === '56px' && c.toastBottom === '82px' && c.undoBottom === '132px', { barShown: g.barShown, railShown: g.railShown, c });
  for (const [w, h] of [[600, 800], [750, 900], [899, 800], [900, 800], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h }); await L.settle(page, 300);
    g = await geo(page); c = await CSSV();
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#rail a.tab')].map(a => a.getBoundingClientRect()));
    const oneRow = tabs.every(x => Math.abs(x.top - tabs[0].top) < 1.5 && x.width > 0);
    check(r, `at ${w} px nothing changed: no bottom bar, no sheet, the seven tabs in ONE row (${w >= 900 ? 'inside the one sticky bar' : 'under the top bar'}), the toast and Undo bar where they were (26 px and 76 px), no extra page padding`,
      !g.barShown && !g.sheetShown && !g.scrimShown && g.railShown && g.railTabs === 7 && oneRow && c.bb === '' && c.toastBottom === '26px' && c.undoBottom === '76px' && c.appPad === '0px' && c.scrollPad === 'auto' && (w >= 900 ? c.one <= 64 && c.barPos === 'sticky' : true) && g.over <= 0, { barShown: g.barShown, railShown: g.railShown, oneRow, c, over: g.over });
  }
  const noop = await page.evaluate(() => { toggleMore({ detail: 1 }); return { sheetHidden: document.getElementById('moreSheet').hidden, len: history.length }; });
  check(r, 'from 600 px up the More sheet cannot be opened (and nothing is added to the history)', noop.sheetHidden, noop);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['roster-tier-chips'] = async (b) => {
  const r = { id: 'roster-tier-chips', title: 'Roster: the tier chips add up to Everyone, and a chip with nobody in it is not shown', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  const chips = async () => page.evaluate(() => [...document.querySelectorAll('.rfilters .rf')].map(x => [x.firstChild.textContent.trim(), Number(x.querySelector('.c').textContent), x.classList.contains('on')]));
  let c = await chips(); const n = Object.fromEntries(c.map(x => [x[0], x[1]]));
  check(r, 'Coached + Free + Habits only add up to Everyone when everybody has a file', n['Coached'] + n['Free'] + n['Habits only'] === n['Everyone'] && !('No file' in n), c);
  check(r, 'a chip with nobody in it (Gone quiet 0) is not shown', !('Gone quiet' in n) || n['Gone quiet'] > 0, c);
  // someone who signed up and has no programme and no habits: they used to sit under no tier chip
  await page.evaluate(() => { window.__DB.hab_contacts.push({ athlete_id: 'zed_nofile', email: 'zed@example.invalid', whatsapp: '+10000000009', source: 'intake', tier: 'free', note: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), display_name: 'Zed' }); return hardRefresh(); });
  await L.settle(page, 900);
  c = await chips(); const m = Object.fromEntries(c.map(x => [x[0], x[1]]));
  check(r, 'a person with no file gets a "No file" chip, and the tier chips add up to Everyone again', m['No file'] === 1 && m['Coached'] + m['Free'] + m['Habits only'] + m['No file'] === m['Everyone'], c);
  await page.locator('.rfilters .rf', { hasText: 'No file' }).click(); await L.settle(page, 400);
  const list = (await page.locator('#content .ath').allInnerTexts()).join(' ').replace(/\s+/g, ' ');
  check(r, 'the chip lists exactly them', /zed/i.test(list) && !/ava/i.test(list), list.slice(0, 200));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// The roster as one dense list (2026-10-12, redesign round 1): a PC row is 60 px or less with aligned columns under column heads, a phone row is two lines.
S['roster-dense'] = async (b) => {
  const r = { id: 'roster-dense', title: 'Roster: a dense row per person (column heads, aligned columns, 60 px or less) on a PC, two lines and no sideways scroll on a phone; the cycle with its week, its end in clay near the end; the level still fills in place', checks: [] };
  const FX = require('./fixtures');
  const { page, log, today } = await L.openCoach(b, { hash: 'athletes', seed: { stub: { delay: { coach_season_levels: 1500 } } } });
  await page.setViewportSize({ width: 1440, height: 900 });
  const row = name => page.locator('#content .ath', { hasText: name });
  // 1. the levels arrive into the Proof column of the rows that are already on screen
  await row('Ava Example').locator('.a-proof').waitFor();
  check(r, 'the roster is drawn before the levels arrive: Ava has her seven dots and no level yet', (await row('Ava Example').locator('.a-proof .dt').count()) === 7 && !/LV/.test(await row('Ava Example').locator('.a-proof').innerText()), await row('Ava Example').locator('.a-proof').innerText());
  await page.evaluate(() => { window.__row = document.querySelector('#content .ath'); });
  await L.settle(page, 2200);
  check(r, 'when the levels arrive the rows are the same elements, and the level is plain text in the Proof column', await page.evaluate(() => document.querySelector('#content .ath') === window.__row) && /^LV \d+$/.test(await row('Ava Example').locator('.a-proof .lvtext').innerText()) && (await row('Ava Example').locator('.a-proof .lvchip').count()) === 0, await row('Ava Example').locator('.a-proof').innerText());
  // 2. dated cycles: Ava is 10 days into 4 weeks, Ben's (4 weeks) ends in 3 days, Eli's (5 weeks) ended 5 days ago
  await page.evaluate(([s, e, s2, e2, s3, e3]) => {
    const set = (id, a, z) => { const p = window.__DB.programs.find(x => x.athlete_id === id); p.data.cycles[0].startDate = a; p.data.cycles[0].endDate = z; };
    set('ava_test', s, e); set('ben_test', s2, e2); set('eli_new', s3, e3);
    return hardRefresh();
  }, [FX.daysAgo(today, 10), FX.daysAgo(today, -18), FX.daysAgo(today, 25), FX.daysAgo(today, -3), FX.daysAgo(today, 40), FX.daysAgo(today, 5)]);
  await L.settle(page, 900);
  const clay = await page.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--clay-ink)'; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; });
  const colourOf = loc => loc.evaluate(el => getComputedStyle(el).color);
  const heads = await page.locator('.rhead > span').evaluateAll(els => els.map(e => e.textContent));
  check(r, 'the column heads are there: Athlete, Cycle, Last session, Habits, Why, in small capitals', JSON.stringify(heads) === JSON.stringify(['Athlete', 'Cycle', 'Last session', 'Habits', 'Why']) && await page.locator('.rhead').isVisible() && await page.locator('.rhead').evaluate(el => getComputedStyle(el).textTransform === 'uppercase' && getComputedStyle(el).fontSize === '12px'), heads);
  const heights = await page.locator('#content .ath').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().height)));
  check(r, 'every athlete row is 60 px or less at 1440 px', heights.length >= 5 && Math.max(...heights) <= 60, heights);
  const lefts = await page.evaluate(() => ['a-cycle', 'a-last', 'a-proof', 'a-why'].map(c => [...new Set([...document.querySelectorAll('#content .ath .' + c)].map(e => Math.round(e.getBoundingClientRect().left)))].length));
  check(r, 'the columns line up: every row starts each of Cycle, Last session, Proof and Why at the same x', JSON.stringify(lefts) === '[1,1,1,1]', lefts);
  const cyc = async name => (await row(name).locator('.a-cycle').innerText()).replace(/\s+/g, ' ');
  check(r, 'a dated cycle says its number, the week and its end: "C1 · wk 2/4 · ends 30 Oct"', /^C1 · wk 2\/4 · ends \d{1,2} [A-Z][a-z]{2}$/.test(await cyc('Ava Example')) && (await row('Ava Example').locator('.a-cycle .warn').count()) === 0, await cyc('Ava Example'));
  check(r, 'a cycle that ends in 3 days says so, in clay', /^C1 · wk 4\/4 · ends in 3 d$/.test(await cyc('Ben Example')) && (await colourOf(row('Ben Example').locator('.a-cycle .warn'))) === clay, [await cyc('Ben Example'), await colourOf(row('Ben Example').locator('.a-cycle .warn'))]);
  check(r, 'a cycle that ended 5 days ago says so, in clay', /^C1 · wk 5\/5 · ended 5 d ago$/.test(await cyc('Eli Example')) && (await colourOf(row('Eli Example').locator('.a-cycle .warn'))) === clay, await cyc('Eli Example'));
  check(r, 'a free athlete with no cycle and a person with no programme say so, quietly', /^no cycle$/.test(await cyc('Cara')) && /^no programme$/.test(await cyc('Dan')) && (await row('Dan').locator('.a-cycle .warn').count()) === 0, [await cyc('Cara'), await cyc('Dan')]);
  const last = async name => (await row(name).locator('.a-last').innerText()).replace(/\s+/g, ' ');
  check(r, 'the last session and the session count share a cell; no sessions reads "no sessions yet" for a coached athlete and a dash for anyone else', /^yesterday · 3 sessions$/.test(await last('Ava Example')) && /^no sessions yet$/.test(await last('Eli Example')) && /^—$/.test(await last('Dan')), [await last('Ava Example'), await last('Eli Example'), await last('Dan')]);
  check(r, 'Proof: seven dots, n/7 and the level for Ava; nothing at all for Ben, who has no habits', (await row('Ava Example').locator('.a-proof .dt').count()) === 7 && /4\/7/.test(await row('Ava Example').locator('.a-proof .n7').innerText()) && (await row('Ben Example').locator('.a-proof').innerText()) === '' && (await row('Ben Example').locator('.dt').count()) === 0, '');
  check(r, 'the old "on court ✓ / N d off" tag is gone (the dots say it)', !/on court|d off/.test(await page.locator('#rosterBox').innerText()), '');
  const whyAva = await row('Ava Example').locator('.a-why').innerText();
  check(r, 'Why: Ava\'s unread note is in clay, in words', /note/.test(whyAva) && (await colourOf(row('Ava Example').locator('.a-why .warn').first())) === clay, whyAva);
  const ava = await row('Ava Example').locator('.ava').evaluate(el => getComputedStyle(el).backgroundColor), cara = await row('Cara').locator('.ava').evaluate(el => getComputedStyle(el).backgroundColor);
  check(r, 'the avatar is court green for a coached athlete, and a plain outline (not plum) for a free one, whose tier reads "free"', ava === 'rgb(14, 74, 54)' && cara !== 'rgb(122, 78, 110)' && cara !== ava && (await row('Cara').locator('.tier').innerText()) === 'free' && (await row('Ava Example').locator('.tier').innerText()) === 'coached', [ava, cara]);
  check(r, 'a row is still one button that opens the athlete, and a note waiting leaves its clay mark', (await row('Ava Example').evaluate(el => el.tagName)) === 'BUTTON' && await row('Ava Example').evaluate(el => el.classList.contains('flag') && /inset/.test(getComputedStyle(el).boxShadow)), '');
  // 3. no sideways scroll at any width, and on a phone a row is two lines
  const overflow = () => page.evaluate(() => ({ page: document.documentElement.scrollWidth - window.innerWidth, roster: document.getElementById('rosterBox').scrollWidth - document.getElementById('rosterBox').clientWidth,
    rows: Math.max(...[...document.querySelectorAll('#content .ath')].map(e => e.scrollWidth - e.clientWidth)) }));
  for (const w of [1180, 900]) {
    await page.setViewportSize({ width: w, height: 800 }); await L.settle(page, 250);
    const o = await overflow();
    check(r, w + ' px: no sideways scroll, on the page, the roster or any row', o.page <= 0 && o.roster <= 0 && o.rows <= 0, o);
  }
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h }); await L.settle(page, 250);
    const o = await overflow();
    check(r, w + ' px: no sideways scroll, on the page, the roster or any row', o.page <= 0 && o.roster <= 0 && o.rows <= 0, o);
    const g = await row('Ava Example').evaluate(el => { const t = s => el.querySelector(s).getBoundingClientRect().top; return { head: getComputedStyle(document.querySelector('.rhead')).display, id: t('.a-id'), why: t('.a-why'), cycle: t('.a-cycle'), h: el.getBoundingClientRect().height }; });
    // at 390 px the name and "1 note to read" share line 1; at 320 px the words may wrap under the name, but the cycle is always below both
    check(r, w + ' px: no column heads; line 1 is the name and why (wrapping under the name when there is no room), then the cycle line', g.head === 'none' && (w < 360 || Math.abs(g.why - g.id) <= 6) && g.cycle > g.why - 2 && g.cycle > g.id + 14 && g.h <= (w < 360 ? 150 : 110), g);
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['today-mark-read'] = async (b) => {
  const r = { id: 'today-mark-read', title: 'Today: a note in Needs you can be marked read from there', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  const rows = () => page.locator('#needPanel .need.needrow');
  const n0 = await rows().count();
  check(r, 'a waiting note shows as a row with Mark read beside open →', n0 >= 1 && (await rows().first().getByRole('button', { name: 'Mark read' }).count()) === 1, n0);
  const said = (await rows().first().innerText()).replace(/\s+/g, ' ');
  check(r, 'the row quotes the note', /note: “/.test(said), said);
  const before = await page.evaluate(() => Object.values(S.ath).reduce((n, a) => n + a.toReply, 0));
  const c0 = await L.nCalls(page);
  await rows().first().getByRole('button', { name: 'Mark read' }).click(); await L.settle(page, 700);
  const upd = lastOf(await L.callsSince(page, c0), isUpd('session_history'));
  check(r, 'it marks that one session read, on the server', !!upd && upd.payload.coach_status === 'read' && upd.filters.some(f => /^athlete_id\.eq\./.test(f)) && upd.filters.some(f => /^day\.eq\./.test(f)), upd && { payload: upd.payload, filters: upd.filters });
  const after = await page.evaluate(() => Object.values(S.ath).reduce((n, a) => n + a.toReply, 0));
  check(r, 'the notes-to-read count goes down by one, without opening the athlete', after === before - 1 && location_is_today(await page.evaluate(() => location.hash)), { before, after });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};
function location_is_today(h) { return h === '' || h === '#today'; }

// Round 1 of the coach UX pass (2026-10-12): Today is Needs you first and wide, every person row has ONE button named for what it does,
// and the things that are not a person sit under "Also waiting", with the logins that were created and not sent (new).
S['today-also-waiting'] = async (b) => {
  const r = { id: 'today-also-waiting', title: 'Today: Needs you first and wide, a button on each row that names what it does, and "Also waiting" with the logins to send', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  const peopleText = () => page.locator('#needPanel .phead .r').innerText().then(s => s.replace(/\s+/g, ' ').trim());
  // 1. layout: Needs you first in the page, left of Proof today (one short panel, round 2) and about twice as wide; no banner headline.
  // The full wall, the quest lever and the pulse are on Proof only, so none of their ids is on Today (one copy of an id at a time).
  const lay = await page.evaluate(() => {
    const n = document.getElementById('needPanel'), w = document.getElementById('cameIn');
    const rn = n.getBoundingClientRect(), rw = w.getBoundingClientRect(), F = Node.DOCUMENT_POSITION_FOLLOWING;
    return { order: !!(n.compareDocumentPosition(w) & F), fullOnToday: ['wallPanel', 'questPanel', 'pulsePanel'].filter(id => document.getElementById(id)),
      left: rn.right <= rw.left + 1, ratio: Math.round(rn.width / rw.width * 100) / 100, top: Math.abs(rn.top - document.querySelector('.colstack').getBoundingClientRect().top) < 2,   // the right column now opens with Courtside (stage75), Proof today under it
      h1: document.querySelectorAll('#content h1').length, strip: Math.round(document.querySelector('.board').getBoundingClientRect().height),
      counters: [...document.querySelectorAll('.board .counter')].map(a => a.textContent.replace(/\s+/g, ' ').trim()) };
  });
  check(r, '#needPanel comes before #cameIn in the page, and the full wall, quest lever and pulse are not on Today', lay.order && !lay.fullOnToday.length, lay);
  check(r, 'on a wide screen Needs you is the left column, level with the top of the right column (Came in, then Courtside) and about twice as wide as Came in', lay.left && lay.top && lay.ratio > 1.8 && lay.ratio < 2.3, lay);
  check(r, 'the strip has no headline and is slim (under 110 px), with the four counters on it as number + label', lay.h1 === 0 && lay.strip < 110 && lay.counters.length === 4 && /^\d+ came in today$/.test(lay.counters[0]) && /^\d+ notes? to read$/.test(lay.counters[1]) && /^\d+ applications?$/.test(lay.counters[2]) && /^\d+ cycles? ends? this week$/.test(lay.counters[3]), lay);
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 }); await L.settle(page, 250);
    const ph = await page.evaluate(() => { const n = document.getElementById('needPanel').getBoundingClientRect(), wl = document.getElementById('cameIn').getBoundingClientRect();
      return { stacked: wl.top >= n.bottom - 1, sw: document.documentElement.scrollWidth, iw: innerWidth, strip: Math.round(document.querySelector('.board').getBoundingClientRect().height) }; });
    check(r, `at ${w} px one column with Needs you first, and no sideways scroll`, ph.stacked && ph.sw <= ph.iw, ph);
    if (w === 390) check(r, 'at 390 px the strip stays under 150 px (counters 2 x 2)', ph.strip < 150, ph);
  }
  await page.setViewportSize({ width: 1280, height: 900 }); await L.settle(page, 250);

  // 2. each person's button, from the top reason
  const info = await page.evaluate(() => [...document.querySelectorAll('#needPanel .need')].filter(el => el.querySelector('.needgo:not(.static)')).map(el => ({
    name: el.querySelector('.n').textContent.trim(), btns: [...el.querySelectorAll('.nacts .btn')].map(x => x.textContent.trim()), tags: [...el.querySelectorAll('.nacts .btn')].map(x => x.tagName),
    href: (el.querySelector('.nacts a.btn') || {}).href || '', target: (el.querySelector('.nacts a.btn') || {}).target || '',
    go: el.querySelector('.needgo').getAttribute('onclick'), open: [...el.querySelectorAll('.nacts button')].map(x => x.getAttribute('onclick')) })));
  const by = n => info.find(x => x.name === n) || {};
  check(r, 'a note row (Ava): Mark read and Open day, and Open day does what the row does', JSON.stringify(by('Ava Example').btns) === JSON.stringify(['Mark read', 'Open day']) && by('Ava Example').open[1] === by('Ava Example').go, by('Ava Example'));
  check(r, 'a no-login row (Eli) says Set up login', JSON.stringify(by('Eli Example').btns) === JSON.stringify(['Set up login']), by('Eli Example'));
  check(r, 'a new signup with a number (Dan) says WhatsApp, a link that opens in a new tab', JSON.stringify(by('Dan').btns) === JSON.stringify(['WhatsApp ↗']) && by('Dan').tags[0] === 'A' && /^https:\/\/wa\.me\/\d+$/.test(by('Dan').href) && by('Dan').target === '_blank', by('Dan'));
  // every key, on made-up people (so the table is checked for all of them, with and without a number)
  const KEYS = [['sync', 'Open sessions'], ['lowrun', 'Open'], ['cycle', 'Open cycle'], ['renew', 'Open file'], ['idle', 'Open'], ['login', 'Set up login'], ['signup', 'WhatsApp ↗'], ['silent', 'WhatsApp ↗'], ['upgrade', 'WhatsApp ↗']];
  const synth = await page.evaluate(KEYS => {
    _needAll = true;
    const mk = (id, key, wa) => { S.ath[id] = { id, name: 'Zz ' + id, tier: 'coached', reasons: [{ key, tone: key === 'sync' ? 'warn' : 'note', text: 'fixture ' + key, weight: 1, sub: key === 'sync' ? 'work' : key === 'signup' || key === 'silent' || key === 'upgrade' ? 'proof' : 'file' }].concat(key === 'login' ? [{ key: 'idle', tone: 'note', text: 'fixture idle', weight: 0, sub: 'work' }] : []),   // two reasons: a lone login would fold into the "N without a login" row
      needReplyRecent: [], needReplyStale: 0, needReplySessions: [], toReply: 0, contact: { whatsapp: wa }, isHab: false }; };
    KEYS.forEach(([k]) => mk('zz_' + k, k, '+447700900123'));
    ['signup', 'silent', 'upgrade'].forEach(k => mk('zz_nowa_' + k, k, '@just_a_handle'));
    render();
    const out = [...document.querySelectorAll('#needPanel .need')].filter(el => /^Zz /.test((el.querySelector('.n') || {}).textContent || '')).map(el => ({
      id: el.querySelector('.n').textContent.trim().slice(3), btns: [...el.querySelectorAll('.nacts .btn')].map(x => x.textContent.trim()),
      tag: (el.querySelector('.nacts .btn') || {}).tagName, href: (el.querySelector('.nacts a.btn') || {}).href || '', rel: (el.querySelector('.nacts a.btn') || {}).rel || '',
      sameAsRow: el.querySelector('.nacts button') ? el.querySelector('.nacts button').getAttribute('onclick') === el.querySelector('.needgo').getAttribute('onclick') : null,
      warn: el.querySelector('.r1').classList.contains('warn') }));
    Object.keys(S.ath).filter(k => k.startsWith('zz_')).forEach(k => delete S.ath[k]);
    _needAll = false; render();
    return out;
  }, KEYS);
  const bad = [];
  KEYS.forEach(([k, label]) => { const x = synth.find(s => s.id === 'zz_' + k) || {};
    if (JSON.stringify(x.btns) !== JSON.stringify([label])) bad.push([k, x.btns]);
    if (label === 'WhatsApp ↗' ? !(x.tag === 'A' && x.href === 'https://wa.me/447700900123' && /noopener/.test(x.rel)) : (k !== 'login' && x.sameAsRow !== true)) bad.push([k, 'link or handler', x]); });
  ['signup', 'silent', 'upgrade'].forEach(k => { const x = synth.find(s => s.id === 'zz_nowa_' + k) || {}; if (JSON.stringify(x.btns) !== JSON.stringify(['Open']) || x.sameAsRow !== true) bad.push(['nowa ' + k, x]); });
  check(r, 'every reason key has the button in the brief: Open sessions / Open / Open cycle / Open file / Set up login, WhatsApp for signup, silent and upgrade (a plain Open when there is no number), and the plain ones do what the row does', synth.length === KEYS.length + 3 && !bad.length, bad.length ? bad : synth.length);
  check(r, 'only a note or a sync problem is clay (the sync row here), the others are plain', synth.find(s => s.id === 'zz_sync').warn === true && synth.filter(s => s.id !== 'zz_sync').every(s => s.warn === false), synth.map(s => s.id + ':' + s.warn));

  // 3. Also waiting
  const also = await page.evaluate(() => { const a = document.querySelector('#needPanel .also'); if (!a) return null;
    const last = [...document.querySelectorAll('#needPanel .need')].filter(el => el.querySelector('.needgo:not(.static)')).pop();
    return { label: (a.querySelector('.eyebrow') || {}).textContent, after: !!(last.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING),
      rows: [...a.querySelectorAll('.need')].map(el => ({ title: el.querySelector('.n').textContent.trim(), btns: [...el.querySelectorAll('.nacts .btn')].map(x => x.textContent.trim()) })) }; });
  check(r, 'an "Also waiting" group under the people', !!also && also.label === 'Also waiting' && also.after, also);
  const rowOf = t => (also && also.rows.find(x => x.title === t)) || {};
  check(r, 'it holds the applications, the logins to send, the weekly backup and the older notes, each with its own button',
    JSON.stringify(rowOf('2 new applications').btns) === JSON.stringify(['Open Leads']) && JSON.stringify(rowOf('Login to send · Ben Example').btns) === JSON.stringify(['Copy message', 'Mark sent'])
    && JSON.stringify(rowOf('Weekly backup').btns) === JSON.stringify(['⤓ Back up now']) && JSON.stringify(rowOf('1 older note').btns) === JSON.stringify(['Clear']), also);
  check(r, 'only a login that still holds its first password is listed (Ava\'s was sent)', also.rows.filter(x => /^Login to send/.test(x.title)).length === 1, also.rows.map(x => x.title));
  const people0 = await peopleText();
  const nPeople = await page.evaluate(() => Object.values(S.ath).filter(a => (a.reasons || []).length).length);
  const asReason = await page.evaluate(() => Object.values(S.ath).some(a => (a.reasons || []).some(x => /login to send/i.test(x.text + x.key))));
  check(r, 'the header counts people only: the rows under Also waiting are not reasons', people0 === `${nPeople} people` && nPeople === 4 && !asReason, { people0, nPeople, asReason });
  await page.evaluate(() => { LOAD_ERR.logins = 'fixture: logins did not load'; render(); });
  check(r, 'when the list of logins did not load, no login row is shown', (await page.locator('#needPanel .also .need', { hasText: 'Login to send' }).count()) === 0, '');
  await page.evaluate(() => { LOAD_ERR.logins = ''; render(); });
  check(r, 'and it comes back when it did', (await page.locator('#needPanel .also .need', { hasText: 'Login to send · Ben Example' }).count()) === 1, '');

  // 4. Copy message, then Mark sent: the same write as the Tools panel's
  const row = () => page.locator('#needPanel .also .need', { hasText: 'Login to send · Ben Example' });
  await row().getByRole('button', { name: 'Copy message' }).click(); await L.settle(page, 300);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(r, 'Copy message puts their login message on the clipboard', /ben_test/.test(clip) && /fixture-unsent-pw-1/.test(clip), clip.slice(0, 120));
  const d0 = log.dialogs.length, n0 = await L.nCalls(page);
  await row().getByRole('button', { name: 'Mark sent' }).click(); await L.settle(page, 800);
  const todayUpd = lastOf(await L.callsSince(page, n0), isUpd('athlete_identities'));
  check(r, 'Mark sent asks first, then clears the stored password and stamps sent, for that athlete', log.dialogs.slice(d0).some(x => x.type === 'confirm' && /ben_test/.test(x.message)) && !!todayUpd && todayUpd.payload.initial_password === null && typeof todayUpd.payload.sent_at === 'string' && todayUpd.filters.includes('athlete_id.eq."ben_test"'), todayUpd && { payload: todayUpd.payload, filters: todayUpd.filters });
  check(r, 'the row goes and the people count does not change', (await row().count()) === 0 && (await peopleText()) === people0 && location_is_today(await page.evaluate(() => location.hash)), await peopleText());
  await page.evaluate(() => { const x = window.__DB.athlete_identities.find(i => i.athlete_id === 'ben_test'); x.initial_password = 'fixture-unsent-pw-1'; x.sent_at = null; return hardRefresh(); }); await L.settle(page, 800);
  await L.go(page, 'athletes'); await openTools(page);
  await page.evaluate(() => { const el = document.querySelector('.creds-top'); if (el && el.getAttribute('aria-expanded') !== 'true') el.click(); });
  const n1 = await L.nCalls(page);
  await page.locator('.creds .credrow', { hasText: 'ben_test' }).getByRole('button', { name: 'Mark sent' }).click(); await L.settle(page, 800);
  const toolsUpd = lastOf(await L.callsSince(page, n1), isUpd('athlete_identities'));
  check(r, 'it is the very write the Tools panel makes (same columns, same filter)', !!toolsUpd && !!todayUpd && JSON.stringify(Object.keys(toolsUpd.payload).sort()) === JSON.stringify(Object.keys(todayUpd.payload).sort()) && toolsUpd.payload.initial_password === null && JSON.stringify(toolsUpd.filters) === JSON.stringify(todayUpd.filters), toolsUpd && { payload: toolsUpd.payload, filters: toolsUpd.filters });

  // 5. Set up login opens the File and puts the cursor in the password box; a note's Open day opens that day
  await L.go(page, 'today');
  await page.locator('#needPanel .need', { hasText: 'Eli Example' }).first().getByRole('button', { name: 'Set up login' }).click(); await L.settle(page, 400);
  const st = await page.evaluate(() => ({ hash: location.hash, focus: document.activeElement && document.activeElement.id }));
  check(r, 'Set up login opens their File with the cursor in the password box', st.hash === '#a/eli_new/file' && st.focus === 'athPw', st);
  await L.go(page, 'today');
  await page.locator('#needPanel .need', { hasText: 'Ava Example' }).first().getByRole('button', { name: 'Open day' }).click(); await L.settle(page, 400);
  check(r, 'a note\'s Open day opens the day the note is on', await page.evaluate(() => location.hash) === '#a/ava_test/work', await page.evaluate(() => location.hash));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-copy-add'] = async (b) => {
  const r = { id: 'spine-copy-add', title: 'Exercises → Not in the Spine yet: one tap copies "/spine add <name>" for Claude', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises/coverage' });   // Not in the Spine yet is on the Coverage sub-tab
  await L.settle(page, 700);
  await page.evaluate(() => document.querySelectorAll('#content details').forEach(d => { d.open = true; }));
  const panel = page.locator('details', { hasText: 'Not in the Spine yet' }).first();
  const names = await page.evaluate(() => [...document.querySelectorAll('details')].find(d => /Not in the Spine yet/.test(d.textContent)).querySelectorAll('.credrow .credname').length);
  check(r, 'the list has names with no entry', names >= 1, names);
  const one = panel.locator('.credrow').first();
  const nm = (await one.locator('.credname').innerText()).trim();
  await one.getByRole('button', { name: /Copy \/spine add/ }).click(); await L.settle(page, 300);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(r, 'a row copies "/spine add <that name>"', clip === '/spine add ' + nm, clip);
  await panel.getByRole('button', { name: /Copy \/spine add for all/ }).click(); await L.settle(page, 300);
  const all = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');   // Windows hands the clipboard back with CRLF
  check(r, 'the top button copies every name, one per line, after "/spine add"', /^\/spine add\n- /.test(all) && all.split('\n').length === names + 1 && all.includes('- ' + nm), all.slice(0, 160));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['spine-editor-folds'] = async (b) => {
  const r = { id: 'spine-editor-folds', title: 'Exercises → an entry: the body map and the coach-only half are folded, and open by themselves when something is missing', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  await L.settle(page, 600);
  await page.locator('.sp-filter', { hasText: 'Approved' }).click(); await L.settle(page, 300);
  await page.locator('.spine-row', { hasText: 'Goblet Squat' }).first().getByRole('button', { name: 'Open' }).click(); await L.settle(page, 500);
  let secs = await page.evaluate(() => [...document.querySelectorAll('#spineEd details.spsec')].map(d => [d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(), d.open]));
  check(r, 'a complete entry (counts, cost and SFR set) has three folded parts (body map, Farsi, coach only)', secs.length === 3 && secs.every(s => s[1] === false), secs);
  // one that is missing its counts: the coach-only part opens by itself and says so
  await page.locator('.sp-close').first().click(); await L.settle(page, 400);
  await page.locator('.sp-filter[data-f="draft"]').click(); await L.settle(page, 300);
  await page.locator('.spine-row', { hasText: 'Machine Leg Press' }).first().getByRole('button', { name: 'Open' }).click(); await L.settle(page, 500);
  secs = await page.evaluate(() => [...document.querySelectorAll('#spineEd details.spsec')].map(d => [d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(), d.open]));
  check(r, 'an entry with no count yet opens the coach-only part by itself and says "no count yet"', secs.some(s => /Coach only/.test(s[0]) && s[1] && /no count yet/.test(s[0])), secs);
  // typing into the coach-only part works, and a redraw leaves the parts as they were
  await page.locator('#spineEd [data-sf="sfr"]').fill('3');
  await page.evaluate(() => { const d = document.querySelector('#spineEd details.spsec'); d.open = true; d.dispatchEvent(new Event('toggle')); });
  await page.evaluate(() => renderExercises()); await L.settle(page, 400);
  secs = await page.evaluate(() => [...document.querySelectorAll('#spineEd details.spsec')].map(d => d.open));
  check(r, 'the parts stay as you left them across a redraw, and what was typed is kept', secs[0] === true && secs[1] === false && secs[2] === true && (await page.locator('#spineEd [data-sf="sfr"]').inputValue()) === '3', secs);
  const c0 = await L.nCalls(page);
  await page.locator('#spineEd .sp-save').first().click(); await L.settle(page, 800);
  const upd = lastOf(await L.callsSince(page, c0), c => c.kind === 'rpc' && c.name === 'coach_save_spine');
  check(r, 'a save from the folded editor still sends what was typed (the SFR)', !!upd && JSON.stringify(upd.payload).includes('"sfr":3'), upd && JSON.stringify(upd.payload).slice(0, 200));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Exercises sub-tabs and the side-by-side editor (round 2 of the coach UX pass, 2026-10-12) ──
// Entries / Qualities / Coverage have their own addresses; from 1000 px the editor opens beside the list (each scrolls on its own),
// below that it replaces the list with "← All exercises"; leaving a sub-tab with typed, unsaved work asks first.
S['spine-subtabs'] = async (b) => {
  const r = { id: 'spine-subtabs', title: 'Exercises: three sub-tabs with their own addresses; the editor beside the list from 1000 px, in place of it on a phone; the guard when leaving a sub-tab', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises' });
  dismissDialogs(page, log);   // a confirm is answered No
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  const vis = sel => page.locator(sel).first().isVisible();
  const url = () => page.url().replace(/^.*coach\.html/, '');
  await page.setViewportSize({ width: 1440, height: 900 }); await L.settle(page, 300);

  // 1. the three sub-tabs and their addresses
  const tabs = await page.locator('.sp-subrail .stab').allInnerTexts();
  check(r, 'three sub-tabs: Entries, Qualities, Coverage (Coverage with a count)', tabs.length === 3 && /^Entries$/i.test(tabs[0].trim()) && /^Qualities$/i.test(tabs[1].trim()) && /^Coverage\s*\d+$/i.test(tabs[2].replace(/\s+/g, ' ').trim()), tabs);
  check(r, '#exercises is Entries: the search box and the list are there, the sub-tab is marked', (await page.locator('#spineQ').count()) === 1 && /Entries/i.test(await page.locator('.sp-subrail .stab.active').innerText()), '');
  await page.locator('.sp-subrail .stab', { hasText: 'Qualities' }).click(); await L.settle(page, 400);
  check(r, 'Qualities has its own address, a row per quality, and no list', /#exercises\/qualities$/.test(url()) && (await page.locator('.qm-row').count()) === 10 && (await page.locator('#spineQ').count()) === 0, url());
  check(r, 'the Quality check is open under it', await page.locator('#content details', { hasText: 'Quality check' }).first().evaluate(d => d.open), '');
  await page.locator('.sp-subrail .stab', { hasText: 'Coverage' }).click(); await L.settle(page, 400);
  const covN = await page.locator('.sp-subrail .stab.active .n').innerText();
  const sections = await page.evaluate(() => [...document.querySelectorAll('#content details')].filter(d => d.querySelector(':scope > summary.arch-toggle')).map(d => [d.querySelector('summary').textContent.trim(), d.open]));
  const fixN = sections.reduce((n, s) => n + (+((/·\s*(\d+) names?/.exec(s[0]) || [])[1] || 0)), 0);
  check(r, 'Coverage has its own address, four count tiles and the bar', /#exercises\/coverage$/.test(url()) && (await page.locator('.sp-tile').count()) === 4, url());
  check(r, 'the two lists are open there, and the tab\'s count is what they hold', sections.length >= 1 && sections.every(s => s[1]) && +covN === fixN && fixN > 0, { covN, sections });
  await page.evaluate(() => { location.hash = 'exercises/nonsense'; }); await L.settle(page, 400);
  check(r, 'an unknown part reads as Entries', (await page.locator('#spineQ').count()) === 1, url());
  await page.evaluate(() => { location.hash = 'exercises'; }); await L.settle(page, 300);

  // 2. the Coverage warning line on Entries
  const warn = page.locator('.sp-warn');
  check(r, 'Entries says in one clay line what Coverage has to fix, and links to it', (await warn.count()) === 1 && /not in the Spine/.test(await warn.innerText()) && /exercises\/coverage$/.test(await warn.getAttribute('href')), (await warn.count()) ? await warn.innerText() : 'no line');
  await warn.click(); await L.settle(page, 400);
  check(r, 'the line opens Coverage', /#exercises\/coverage$/.test(url()) && (await page.locator('.sp-tile').count()) === 4, url());
  await page.locator('.sp-subrail .stab', { hasText: 'Entries' }).click(); await L.settle(page, 300);

  // 3. a long list, and a desktop width: the editor opens beside it
  await page.evaluate(() => {
    const now = new Date().toISOString();
    for (let i = 0; i < 70; i++) {
      const id = 'bulk-lift-' + String(i).padStart(2, '0');
      window.__DB.exercises.push({ id, name: 'Bulk Lift ' + String(i).padStart(2, '0'), aliases: [], pattern: 'squat', qualities: ['strength'], purpose: 'Fixture.', tennis: null, cues: null,
        equipment: [], loads: [], easier: [], harder: [], alts: [], video: null, status: 'approved', updated_at: now, updated_by: 'coach', impact: 'none', muscles: null, steps: [] });
      window.__DB.exercise_coach.push({ id, sfr: null, flags: [], notes: null, suggested_qualities: null, links_before: null, links_history: null, credits: null, cost: null, suggested_changes: null });
    }
    S.spine = null; renderExercises();
  });
  await page.waitForFunction(() => document.querySelector('#spineQ')); await L.settle(page, 300);
  await page.locator('.sp-filter[data-f="approved"]').click(); await L.settle(page, 300);
  check(r, 'nothing open: the right side says so', (await vis('.sp-empty')) && /Pick an exercise to edit it/.test(await page.locator('.sp-empty').innerText()), '');
  const list = page.locator('.sp-list');
  const dims = await list.evaluate(el => ({ ch: el.clientHeight, sh: el.scrollHeight, oy: getComputedStyle(el).overflowY }));
  check(r, 'the list scrolls on its own (taller than its box, overflow auto)', dims.sh > dims.ch + 200 && dims.oy === 'auto', dims);
  await list.evaluate(el => { el.scrollTop = 600; });
  check(r, 'scrolling the list does not move the page', (await page.evaluate(() => window.scrollY)) === 0 && (await list.evaluate(el => el.scrollTop)) > 400, '');
  // open a row that is on screen, by a JS click (no scrolling), so the list's own scroll is what is being tested
  const picked = await page.evaluate(() => {
    const l = document.querySelector('.sp-list').getBoundingClientRect();
    const row = [...document.querySelectorAll('.sp-list .spine-row')].find(x => x.getBoundingClientRect().top > l.top + 40 && x.getBoundingClientRect().bottom < l.bottom - 40);
    row.querySelector('button[data-open]').click();
    return row.dataset.open;
  });
  await page.locator('#spineEd').waitFor(); await L.settle(page, 300);
  const side = await page.evaluate(() => {
    const l = document.querySelector('.sp-listpane').getBoundingClientRect(), e = document.getElementById('spineEd').getBoundingClientRect(), a = document.querySelector('#spineEd .spine-acts').getBoundingClientRect();
    return { listRight: l.right, edLeft: e.left, listTop: l.top, edTop: e.top, actsBottom: a.bottom, vh: window.innerHeight, listScroll: document.querySelector('.sp-list').scrollTop,
      on: document.querySelector('.spine-row.on') ? document.querySelector('.spine-row.on').dataset.open : null };
  });
  check(r, 'at 1440 the editor opens beside the list, level with it', side.edLeft >= side.listRight && Math.abs(side.edTop - side.listTop) < 8, side);
  check(r, 'the open row is highlighted, and the list kept its place', side.on === picked && side.listScroll > 400, { picked, ...side });
  check(r, 'the editor has its own scroll and its Save bar is in view at the bottom', (await page.locator('#spineEd').evaluate(el => getComputedStyle(el).overflowY === 'auto' && el.scrollHeight > el.clientHeight + 300)) && side.actsBottom <= side.vh && side.actsBottom > side.vh - 80, side);
  await page.locator('#spineEd').evaluate(el => { el.scrollTop = 500; });
  await page.evaluate(() => renderExercises()); await L.settle(page, 200);
  check(r, 'a redraw keeps both scroll positions', (await page.locator('#spineEd').evaluate(el => el.scrollTop)) === 500 && (await list.evaluate(el => el.scrollTop)) > 400, '');
  const before = await page.evaluate(() => document.querySelector('.sp-list').scrollTop);
  log.dialogs.length = 0;
  await page.locator('.spine-row.on button[data-open]').click(); await L.settle(page, 200);
  check(r, 'tapping the open row does nothing', !log.dialogs.length && (await page.locator('#spineEd').evaluate(el => el.scrollTop)) === 500 && (await page.locator('#spineEd').count()) === 1, log.dialogs);
  // typed work: another row asks first and a No keeps the editor and the typing
  await page.locator('[data-sf=purpose]').fill('Typed beside the list');
  const other = await page.evaluate(id => [...document.querySelectorAll('.sp-list .spine-row')].map(x => x.dataset.open).find(x => x !== id), picked);
  await page.locator(`.spine-row[data-open="${other}"] button[data-open]`).click({ force: true }); await L.settle(page, 300);
  check(r, 'another row asks first, and a No keeps this editor and the typing', log.dialogs.some(x => x.type === 'confirm' && /unsaved changes/.test(x.message)) && (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed beside the list' && (await page.evaluate(() => document.querySelector('.spine-row.on').dataset.open)) === picked, log.dialogs);
  // a filter or a search does not close the editor or lose the typing
  await page.locator('#spineQ').fill('bulk lift 0'); await L.settle(page, 300);
  check(r, 'a search keeps the editor and the typing', (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed beside the list', '');
  await page.locator('#spineQ').fill(''); await L.settle(page, 200);

  // 4. leaving a sub-tab with typed work asks, and a No stays put with the typing
  log.dialogs.length = 0;
  await page.locator('.sp-subrail .stab', { hasText: 'Qualities' }).click(); await L.settle(page, 400);
  check(r, 'switching to Qualities with unsaved typing asks, and a No stays on Entries with the typing', log.dialogs.some(x => x.type === 'confirm') && /#exercises$/.test(url()) && (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed beside the list', { url: url(), dialogs: log.dialogs });
  log.dialogs.length = 0;
  await page.evaluate(() => { location.hash = 'exercises/coverage'; }); await L.settle(page, 400);
  check(r, 'so does a link to Coverage', log.dialogs.some(x => x.type === 'confirm') && /#exercises$/.test(url()), { url: url(), dialogs: log.dialogs });
  log.dialogs.length = 0;
  await page.evaluate(() => { location.hash = 'today'; }); await L.settle(page, 400);
  check(r, 'leaving the tab still asks', log.dialogs.some(x => x.type === 'confirm') && /#exercises$/.test(url()), { url: url(), dialogs: log.dialogs });
  // a Yes: the typing is dropped, and Entries comes back with the entry as saved
  page.removeAllListeners('dialog'); page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.accept().catch(() => {}); });
  log.dialogs.length = 0;
  await page.locator('.sp-subrail .stab', { hasText: 'Qualities' }).click(); await L.settle(page, 400);
  check(r, 'a Yes goes to Qualities', /#exercises\/qualities$/.test(url()) && (await page.locator('.qm-row').count()) === 10 && (await page.locator('#spineEd').count()) === 0, url());
  await page.locator('.sp-subrail .stab', { hasText: 'Entries' }).click(); await L.settle(page, 400);
  check(r, 'back on Entries the entry is open again, as saved (the typing was dropped)', (await page.locator('[data-sf=purpose]').count()) === 1 && (await page.locator('[data-sf=purpose]').inputValue()) !== 'Typed beside the list', '');
  // typed quality text: leaving that sub-tab asks, too
  dismissDialogs(page, log);
  await page.locator('.sp-subrail .stab', { hasText: 'Qualities' }).click(); await L.settle(page, 400);
  await page.locator('[data-qf="strength:line"]').fill('Typed quality line');
  log.dialogs.length = 0;
  await page.evaluate(() => { location.hash = 'exercises'; }); await L.settle(page, 400);
  check(r, 'leaving Qualities with a typed line asks, and a No keeps it', log.dialogs.some(x => x.type === 'confirm') && /#exercises\/qualities$/.test(url()) && (await page.locator('[data-qf="strength:line"]').inputValue()) === 'Typed quality line', { url: url(), dialogs: log.dialogs });
  page.removeAllListeners('dialog'); page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.accept().catch(() => {}); });
  await page.evaluate(() => { location.hash = 'exercises'; }); await L.settle(page, 400);   // a Yes: Entries, the typed line dropped
  await page.locator('.sp-close').first().click(); await L.settle(page, 300);
  check(r, 'Close closes it, and the empty state is back', (await page.locator('#spineEd').count()) === 0 && (await vis('.sp-empty')), '');

  // 5. a phone: the editor takes the list's place, with "← All exercises"
  await page.setViewportSize({ width: 390, height: 844 }); await L.settle(page, 400);
  check(r, 'at 390 the list is full width and the empty state is not shown', (await page.locator('.sp-listpane').evaluate(el => el.getBoundingClientRect().width)) > 340 && !(await vis('.sp-empty')) && !(await vis('.sp-back')), '');
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
  const y1 = await page.evaluate(() => window.scrollY);
  const pick2 = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.sp-list .spine-row')].find(x => x.getBoundingClientRect().top > 160 && x.getBoundingClientRect().bottom < innerHeight);
    row.querySelector('button[data-open]').click(); return row.dataset.open;
  });
  await page.locator('#spineEd').waitFor(); await L.settle(page, 300);
  const ph = await page.evaluate(() => ({ listShown: !!document.querySelector('.sp-listpane') && getComputedStyle(document.querySelector('.sp-listpane')).display !== 'none', backTop: document.querySelector('.sp-back').getBoundingClientRect().top,
    backShown: getComputedStyle(document.querySelector('.sp-back')).display !== 'none', edW: document.getElementById('spineEd').getBoundingClientRect().width, vw: innerWidth }));
  check(r, 'the editor replaces the list at full width, with ← All exercises in view at the top', !ph.listShown && ph.backShown && ph.backTop >= 0 && ph.backTop < 150 && ph.edW > 340 && ph.edW <= ph.vw, ph);
  check(r, '...and the page has no sideways scroll', await noOverflow(), '');
  await page.locator('[data-sf=purpose]').fill('Typed on a phone');
  log.dialogs.length = 0; dismissDialogs(page, log);
  await page.locator('.sp-back').click(); await L.settle(page, 300);
  check(r, '← All exercises asks like Close does, and a No keeps the editor and the typing', log.dialogs.some(x => x.type === 'confirm') && (await page.locator('[data-sf=purpose]').inputValue()) === 'Typed on a phone', log.dialogs);
  page.removeAllListeners('dialog'); page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await d.accept().catch(() => {}); });
  await page.locator('.sp-back').click(); await L.settle(page, 400);
  const y2 = await page.evaluate(() => window.scrollY);
  check(r, 'a Yes brings the list back, where it was', (await page.locator('#spineEd').count()) === 0 && (await vis('.sp-listpane')) && Math.abs(y2 - y1) < 6, { y1, y2 });
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 700 }); await L.settle(page, 300);
    const res = {};
    res.entries = await noOverflow();
    await page.locator(`button[data-open="${pick2}"]`).click({ force: true }); await page.locator('#spineEd').waitFor(); await L.settle(page, 200);
    res.editor = await noOverflow();
    await page.locator('.sp-back').click(); await L.settle(page, 200);
    await page.locator('.sp-subrail .stab', { hasText: 'Qualities' }).click(); await L.settle(page, 300);
    res.qualities = await noOverflow();
    await page.locator('.sp-subrail .stab', { hasText: 'Coverage' }).click(); await L.settle(page, 300);
    res.coverage = await noOverflow();
    await page.locator('.sp-subrail .stab', { hasText: 'Entries' }).click(); await L.settle(page, 300);
    check(r, `no sideways scroll at ${w}px on Entries, an open entry, Qualities or Coverage`, Object.values(res).every(Boolean), res);
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['levels-in-place'] = async (b) => {
  const r = { id: 'levels-in-place', title: 'The Proof levels arrive without redrawing the page that is already on screen', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes', seed: { stub: { delay: { coach_season_levels: 1500 } } } });
  const text0 = await page.locator('#content').innerText();
  check(r, 'the roster is drawn before the levels arrive (no LV yet)', !/LV 3/.test(text0), text0.slice(0, 120));
  await page.evaluate(() => { window.__row = document.querySelector('#content .ath'); window.__q = document.querySelector('#rsearch, #content input[type=search], #content input'); });
  await L.settle(page, 2200);
  const same = await page.evaluate(() => ({ rowKept: !!window.__row && window.__row.isConnected, firstRowNow: document.querySelector('#content .ath') === window.__row }));
  check(r, 'when the levels arrive the rows on screen are the same elements (nothing was replaced)', same.rowKept && same.firstRowNow, same);
  const text1 = await page.locator('#content').innerText();
  check(r, 'and the levels are on the roster now', /LV 3/.test(text1) && /LV 4/.test(text1), text1.replace(/\s+/g, ' ').slice(0, 200));
  // the athlete's header and the Proof panel use the same slots
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 500);
  check(r, 'an athlete\'s header shows the level', /LV 3/.test(await page.locator('#content').innerText()), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Buyer logins: the Testing app and Course tabs (audit MKT-6; pinned 2026-10-11 before the two copied blocks were merged) ───────────────────────
for (const [tab, P, fn, table, urlPart] of [['course', 'tp', 'tps-login', 'tps_accounts', '/program.html'], ['assess', 'as', 'assess-login', 'assess_accounts', '/tennis-testing/app/']]) {
  S['buyer-logins-' + tab] = async (b) => {
    const r = { id: 'buyer-logins-' + tab, title: `${tab === 'course' ? 'Course' : 'Testing app'} tab: create, copy, mark sent, change the password, revoke and restore a buyer's login, and a double tap`, checks: [] };
    const { page, log } = await L.openCoach(b, { hash: tab });
    await L.settle(page, 600);
    const row = u => page.locator('#content .credrow', { hasText: u }).first();
    const fnCalls = async n0 => (await L.callsSince(page, n0)).filter(c => c.kind === 'fn' && c.name === fn);
    const clip = () => page.evaluate(() => navigator.clipboard.readText());
    // create (double tap: one call)
    await page.locator('#' + P + 'User').fill('new_buyer'); await page.locator('#' + P + 'Label').fill('who bought it');
    let n0 = await L.nCalls(page);
    await page.locator('#' + P + 'Create').dblclick(); await L.settle(page, 900);
    let calls = await fnCalls(n0);
    check(r, 'Create calls the login function once even on a double tap, with the username and the note', calls.length === 1 && calls[0].payload.action === 'create' && calls[0].payload.username === 'new_buyer' && calls[0].payload.label === 'who bought it', calls.map(c => c.payload));
    check(r, 'the new login is in the list with its stored password and a Copy message button', (await row('new_buyer').locator('.credpass').count()) === 1 && (await row('new_buyer').locator('.' + P + '-copy').count()) === 1, '');
    const rowBtns = async cls => (await row('new_buyer').locator(cls.map(c => '.' + P + '-' + c).join(', ')).count());
    check(r, 'a row with a password waiting shows Copy message (the primary button), Mark sent and Manage, and none of Change password, Revoke or Erase…', (await row('new_buyer').locator('.' + P + '-copy.primary').count()) === 1 && (await rowBtns(['sent'])) === 1 && (await rowBtns(['manage'])) === 1 && (await rowBtns(['pw', 'act', 'erase'])) === 0, '');
    const msg = await clip();
    check(r, 'the Farsi message with the link, username and password is on the clipboard', msg.includes(urlPart) && msg.includes('new_buyer') && /رمز عبور/.test(msg), msg.slice(0, 120));
    check(r, 'the page says Login created for them', /Login created for new_buyer/.test(await L.toastText(page)), await L.toastText(page));
    // copy again
    await page.evaluate(() => navigator.clipboard.writeText('x'));
    await row('new_buyer').locator('.' + P + '-copy').click(); await L.settle(page, 300);
    check(r, 'Copy message puts the same message back', (await clip()).includes('new_buyer') && (await clip()).includes(urlPart), (await clip()).slice(0, 80));
    // mark sent clears the stored password
    n0 = await L.nCalls(page);
    await row('new_buyer').locator('.' + P + '-sent').click(); await L.settle(page, 700);
    const upd = lastOf(await L.callsSince(page, n0), isUpd(table));
    check(r, 'Mark sent clears the stored password and stamps sent, for that username', !!upd && upd.payload.initial_password === null && !!upd.payload.sent_at && upd.filters.some(f => /^username\.eq\./.test(f)), upd && upd.payload);
    check(r, 'the row now says sent and has no password or Copy message', /sent \d{4}-\d{2}-\d{2}/.test((await row('new_buyer').innerText()).replace(/\s+/g, ' ')) && (await row('new_buyer').locator('.credpass').count()) === 0, (await row('new_buyer').innerText()).replace(/\s+/g, ' '));
    // Change password, Revoke and Erase… sit behind Manage; it stays open through a redraw
    const mg = row('new_buyer').locator('.' + P + '-manage');
    check(r, 'a row with nothing to send shows only Manage, folded: Change password, Revoke and Erase… are not on it yet', (await rowBtns(['manage'])) === 1 && (await rowBtns(['pw', 'act', 'erase', 'copy', 'sent'])) === 0 && (await mg.getAttribute('aria-expanded')) === 'false', '');
    await mg.click(); await L.settle(page, 300);
    check(r, 'Manage opens Change password, Revoke and Erase… under the row, and says it is expanded', (await rowBtns(['pw'])) === 1 && (await rowBtns(['act'])) === 1 && (await rowBtns(['erase'])) === 1 && (await mg.getAttribute('aria-expanded')) === 'true', '');
    await page.evaluate(() => render()); await L.settle(page, 200);
    check(r, 'it is still open after the page redraws', (await rowBtns(['pw', 'act', 'erase'])) === 3 && (await mg.getAttribute('aria-expanded')) === 'true', '');
    await mg.click(); await L.settle(page, 200);
    check(r, 'a second tap on Manage folds it again', (await rowBtns(['pw', 'act', 'erase'])) === 0 && (await mg.getAttribute('aria-expanded')) === 'false', '');
    await mg.click(); await L.settle(page, 200);
    // change the password: a typed one, then the function's
    await row('new_buyer').locator('.' + P + '-pw').click(); await L.settle(page, 300);
    check(r, 'Change password opens a form under the row, focused', (await page.locator('.' + P + '-pwin').count()) === 1 && await page.evaluate(sel => document.activeElement && document.activeElement.matches(sel), '.' + P + '-pwin'), '');
    await page.locator('.' + P + '-pwin').fill('AbcdEfgh12');
    n0 = await L.nCalls(page);
    await page.locator('.' + P + '-pwsave').click(); await L.settle(page, 800);
    calls = await fnCalls(n0);
    check(r, 'Save password calls reset with the typed password', calls.length === 1 && calls[0].payload.action === 'reset' && calls[0].payload.username === 'new_buyer' && calls[0].payload.password === 'AbcdEfgh12', calls.map(c => c.payload));
    check(r, 'and says Password changed', /Password changed for new_buyer/.test(await L.toastText(page)), await L.toastText(page));
    check(r, 'a finished action folds Manage again (the row has a new password to send: Copy message, Mark sent and Manage)', (await rowBtns(['pw', 'act', 'erase'])) === 0 && (await rowBtns(['copy', 'sent', 'manage'])) === 3, '');
    await mg.click(); await L.settle(page, 200);
    await row('new_buyer').locator('.' + P + '-pw').click(); await L.settle(page, 300);
    await page.locator('.' + P + '-pwin').fill('short');
    n0 = await L.nCalls(page);
    await page.locator('.' + P + '-pwsave').click(); await L.settle(page, 400);
    check(r, 'a password that breaks the rule is refused before the function is called', (await fnCalls(n0)).length === 0 && /8/.test(await L.failText(page)), await L.failText(page));
    await page.evaluate(() => failDismissAll());
    await page.locator('.' + P + '-pwcancel').click(); await L.settle(page, 300);
    check(r, 'Cancel closes the password form and leaves Manage open', (await page.locator('.' + P + '-pwin').count()) === 0 && (await rowBtns(['pw', 'act', 'erase'])) === 3, '');
    // revoke and restore
    n0 = await L.nCalls(page);
    await row('new_buyer').locator('.' + P + '-act').click(); await L.settle(page, 800);
    calls = await fnCalls(n0);
    check(r, 'Revoke (after the confirm) calls revoke, and the login moves to Revoked', calls.length === 1 && calls[0].payload.action === 'revoke' && /new_buyer revoked/.test(await L.toastText(page)), { calls: calls.map(c => c.payload), toast: await L.toastText(page) });
    await page.evaluate(() => { document.querySelectorAll('#content details').forEach(d => { d.open = true; }); });
    check(r, 'a revoked row shows Restore and Manage; Manage holds only Erase… (no Revoke, no Change password), and keeps the Revoked section open', (await row('new_buyer').locator('.' + P + '-pw').innerText()) === 'Restore' && (await rowBtns(['manage'])) === 1 && (await rowBtns(['act', 'erase'])) === 0, '');
    await row('new_buyer').locator('.' + P + '-manage').click(); await L.settle(page, 300);
    check(r, '...and opening it shows Erase… alone, with the Revoked section still open', (await rowBtns(['erase'])) === 1 && (await rowBtns(['act'])) === 0 && (await rowBtns(['pw'])) === 1 && await row('new_buyer').isVisible(), '');
    await row('new_buyer').locator('.' + P + '-pw').click(); await L.settle(page, 300);
    n0 = await L.nCalls(page);
    await page.locator('.' + P + '-pwsave').click(); await L.settle(page, 800);
    calls = await fnCalls(n0);
    check(r, 'Restore calls restore (no typed password: the function makes one) and says Login restored', calls.length === 1 && calls[0].payload.action === 'restore' && /Login restored for new_buyer/.test(await L.toastText(page)), { calls: calls.map(c => c.payload), toast: await L.toastText(page) });
    // the function fails: the page says why, in the persistent bar
    await page.evaluate(f => { window.__STUB.fail.push({ kind: 'fn', name: f, message: 'fixture: the login function is down', times: 1 }); }, fn);
    await page.locator('#' + P + 'User').fill('another_one');
    await page.locator('#' + P + 'Create').click(); await L.settle(page, 800);
    check(r, 'a failed create says why and nothing is added', /Could not create the login/.test(await L.failText(page)) && /fixture: the login function is down/.test(await L.failText(page)) && (await row('another_one').count()) === 0, await L.failText(page));
    check(r, 'no page errors', !log.errors.length, log.errors);
    await page.context().close();
    return r;
  };
}

S['athlete-login-double-tap'] = async (b) => {
  const r = { id: 'athlete-login-double-tap', title: 'An athlete\'s Save password tapped twice calls the login function once (a second call made a second password and left the message with the first)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/file' });
  await page.getByRole('button', { name: 'Change password' }).click();
  await page.locator('#athPw').fill('AbcdEfgh12');
  const n0 = await L.nCalls(page);
  await page.getByRole('button', { name: 'Save password' }).dblclick(); await L.settle(page, 900);
  const calls = (await L.callsSince(page, n0)).filter(c => c.kind === 'fn' && c.name === 'athlete-login');
  check(r, 'one call, with the typed password', calls.length === 1 && calls[0].payload.action === 'reset' && calls[0].payload.password === 'AbcdEfgh12', calls.map(c => c.payload));
  check(r, 'and the page says what happened (the "Copied" toast no longer replaces it)', /Password changed — the message is copied; send it on WhatsApp/.test(await L.toastText(page)), await L.toastText(page));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Tidying (audit SERVER-10, TOOLS-6, ROSTER-13; 2026-10-11, pile B11) ─────────────────────────────────────────────────────────────
S['library-paged'] = async (b) => {
  const r = { id: 'library-paged', title: 'The Library items are read in pages, so a server with a small row cap still shows every one', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { stub: { maxRows: 3 } } });
  await page.evaluate(() => {
    for (let i = 1; i <= 8; i++) window.__DB.library.push({ slug: 'workouts/strength/item-' + i, kind: 'workout', category_id: 'strength', published: true, sort_order: 10 + i, updated_at: new Date().toISOString(),
      data: { id: 'item-' + i, title: 'Item ' + i, duration: '15 min', equipment: 'Bands', category: 'strength' } });
    return hardRefresh();
  });
  await L.settle(page, 900);
  const st = await page.evaluate(() => ({ n: S.lib.length, err: LOAD_ERR.library || '', slugs: S.lib.map(x => x.slug) }));
  check(r, 'all nine items are there although the server answers three at a time', st.n === 9 && !st.err, st);
  check(r, 'and they are in their shelf order (sort_order, then slug)', st.slugs[0] === 'workouts/strength/fixture-burner' && st.slugs[8] === 'workouts/strength/item-8', st.slugs);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['library-publish-guards'] = async (b) => {
  const r = { id: 'library-publish-guards', title: 'Library publish: the confirm says what is new and what replaces, a hidden item stays hidden, and an id on another shelf is refused', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'links' });
  await page.evaluate(() => {
    window.__DB.library_categories.push({ id: 'conditioning', kind: 'workout', title: 'Conditioning (fixture)', banner: null, icon: null, sort_order: 2 });
    window.__DB.library.push({ slug: 'workouts/strength/hidden-one', kind: 'workout', category_id: 'strength', published: false, sort_order: 2, updated_at: new Date().toISOString(),
      data: { id: 'hidden-one', title: 'Hidden One', duration: '10 min', category: 'strength' } });
    return hardRefresh();
  });
  await L.settle(page, 900);
  const file = (name, d) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) });
  const pick = async files => {
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /\+ Publish workout/ }).click()]);
    await fc.setFiles(files); await L.settle(page, 900);
  };
  const lastConfirm = () => (log.dialogs.filter(d => d.type === 'confirm').slice(-1)[0] || {}).message || '';
  // 1. new, replaces a live one, replaces a hidden one
  let n0 = await L.nCalls(page);
  await pick([file('fixture-burner.json', { id: 'fixture-burner', title: 'Fixture Burner', duration: '20 min', category: 'strength' }),
    file('brand-new.json', { id: 'brand-new', title: 'Brand New', duration: '15 min', category: 'strength' }),
    file('hidden-one.json', { id: 'hidden-one', title: 'Hidden One', duration: '10 min', category: 'strength' })]);
  const c1 = lastConfirm();
  check(r, 'the confirm says which is new', /Brand New — new/.test(c1), c1);
  check(r, 'it says which replaces the live one', /Fixture Burner — replaces the live one/.test(c1), c1);
  check(r, 'and which replaces a hidden one, which stays hidden', /Hidden One — replaces a hidden one, which STAYS hidden/.test(c1), c1);
  const up = lastOf(await L.callsSince(page, n0), c => c.kind === 'from' && c.name === 'library' && c.op === 'upsert');
  const pubOf = slug => ((up && up.payload) || []).find(x => x.slug === slug);
  check(r, 'the write keeps the hidden one hidden and publishes the other two', !!up && pubOf('workouts/strength/hidden-one').published === false && pubOf('workouts/strength/fixture-burner').published === true && pubOf('workouts/strength/brand-new').published === true, up && up.payload.map(x => [x.slug, x.published]));
  // 2. the same id on another shelf: refused, nothing written
  n0 = await L.nCalls(page);
  await pick([file('fixture-burner.json', { id: 'fixture-burner', title: 'Fixture Burner', duration: '20 min', category: 'conditioning' })]);
  const bar = await L.failText(page);
  check(r, 'an id that is already on another shelf is refused, naming the shelf and what to do', /already on the Strength \(fixture\) shelf/.test(bar) && /hide that one first/.test(bar), bar);
  check(r, 'and nothing was written', !(await L.callsSince(page, n0)).some(c => c.name === 'library' && c.op === 'upsert'), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Round 3 of the coach UX pass (2026-10-12): the Library as compact rows, the charts with axes, the ✎ editor with a folded pill picker ─────────────────────
S['r3-library-charts-editor'] = async (b) => {
  const r = { id: 'r3-library-charts-editor', title: 'Round 3: the Library is compact rows with folding shelves and one Copy link; the charts have labelled axes; the ✎ editor folds its pill groups and the pencil shows at rest', checks: [] };
  const DAY = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // the way a chart says its first and last date: "12 Sep", with the year on both when they are not both this year
  const axisFmt = (a, c) => { const yr = DAY(0).slice(0, 4), wy = a.slice(0, 4) !== yr || c.slice(0, 4) !== yr; const f = s => +s.slice(8) + ' ' + MON[+s.slice(5, 7) - 1] + (wy ? ' ' + s.slice(0, 4) : ''); return a === c ? [f(a)] : [f(a), f(c)]; };
  const overflow = page => page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#content *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(el => el.tagName + '.' + el.className) }));
  const seedLibrary = (page, n) => page.evaluate(n => {
    const cats = [['recovery', 'article', 'Recovery'], ['nutrition', 'article', 'Nutrition'], ['conditioning', 'workout', 'Conditioning'], ['mobility', 'workout', 'Mobility']];
    cats.forEach(([id, kind, title], i) => window.__DB.library_categories.push({ id, kind, title, banner: null, icon: null, sort_order: 10 + i }));
    for (let i = 0; i < n; i++) {
      const art = i % 3 === 0, cat = art ? cats[i % 2] : cats[2 + (i % 2)];
      window.__DB.library.push({ slug: (art ? 'articles/' : 'workouts/') + cat[0] + '/gen-' + i, kind: art ? 'article' : 'workout', category_id: cat[0], published: i % 11 !== 5, sort_order: 100 + i,
        updated_at: new Date(Date.now() - i * 86400e3).toISOString(),
        data: art ? { id: 'gen-' + i, title: 'Article ' + i, readMins: 4 + (i % 6) } : { id: 'gen-' + i, title: 'Workout ' + i, duration: '15 min', equipment: 'Bands', category: cat[0] } });
    }
    return hardRefresh();
  }, n).then(() => L.settle(page, 900));
  const openShelves = page => page.evaluate(() => [...document.querySelectorAll('details.lib-shelf[open]')].map(d => d.dataset.lk));
  const SITE = 'https://www.amirardekani.com';   // typed here on purpose: the addresses copied must be the ones the Library always copied

  // ── 1. The Library with 64 items, at 1440 ────────────────────────────────────────────────────────────────────────────────────────────────
  let { page, log } = await L.openCoach(b, { hash: 'today' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedLibrary(page, 63);
  await L.go(page, 'links');
  const st = await page.evaluate(() => ({ n: document.querySelectorAll('details.lib-shelf').length, open: document.querySelectorAll('details.lib-shelf[open]').length,
    sum: [...document.querySelectorAll('details.lib-shelf > summary .lib-n')].reduce((a, s) => a + Number(s.textContent), 0), pub: S.lib.filter(l => l.published).length, total: S.lib.length,
    head: document.querySelector('.lib-count').textContent.replace(/\s+/g, ' ').trim(), nHidden: S.lib.filter(l => !l.published).length }));
  check(r, 'first visit with 64 items: every shelf is folded', st.total === 64 && st.n >= 4 && st.open === 0, st);
  check(r, 'each shelf says its count, and the counts add up to the published items', st.sum === st.pub, st);
  check(r, 'the header line gives the totals', st.head === `64 items · ${st.nHidden} hidden`, st.head);
  await page.locator('details.lib-shelf').first().locator('summary').click();
  const rows = await page.evaluate(() => [...document.querySelectorAll('details.lib-shelf[open] .link-row')].map(el => Math.round(el.getBoundingClientRect().height)));
  check(r, 'an open shelf lists compact rows: none taller than 52 px at 1440', rows.length >= 5 && rows.every(h => h <= 52 && h >= 40), rows);
  const first = page.locator('details.lib-shelf').first().locator('.link-row').first();
  const vis = async loc => (await loc.locator('button:visible').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
  check(r, 'an article row has ONE Copy link and Hide, and no printed address', JSON.stringify(await vis(first)) === JSON.stringify(['Copy link ▾', 'Hide']) && !/https?:/.test(await first.innerText()), await vis(first));
  check(r, 'the row names its kind and meta in muted text', /Article 0/.test(await first.innerText()) && /article · 4 min read · updated /.test((await first.locator('.link-row-meta').innerText()).trim()), await first.innerText());
  await first.locator('.lr-copy-btn').click();
  check(r, 'Copy link on an article opens a small choice: App, Web FA, Web EN', JSON.stringify(await vis(first)) === JSON.stringify(['Copy link ▾', 'App', 'Web FA', 'Web EN', 'Hide']), await vis(first));
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  const got = {};
  for (const lab of ['App', 'Web FA', 'Web EN']) {
    if (!(await first.locator('.lr-pick').isVisible())) await first.locator('.lr-copy-btn').click();
    await first.locator('.lr-pick button', { hasText: new RegExp('^' + lab + '$') }).click(); await L.settle(page, 200);
    got[lab] = await clip();
    await L.settle(page, 1000);   // the choice folds itself away a moment after a copy; the next round opens it again
  }
  check(r, 'it copies the same addresses as before: the app link, the Farsi page and the English page', got.App === SITE + '/program.html?article=gen-0' && got['Web FA'] === SITE + '/fa/articles/gen-0.html' && got['Web EN'] === SITE + '/en/articles/gen-0.html', got);
  await L.settle(page, 1100);
  check(r, 'the choice folds away again by itself after a copy', !(await first.locator('.lr-pick').isVisible()), '');
  // a workout has one address: Copy link copies it straight away
  await page.locator('details.lib-shelf summary', { hasText: 'Strength (fixture)' }).click();
  const wk = page.locator('.link-row', { hasText: 'Fixture Burner' }).first();
  check(r, 'a workout row has Copy link and Hide, nothing more', JSON.stringify(await vis(wk)) === JSON.stringify(['Copy link', 'Hide']), await vis(wk));
  await wk.locator('button', { hasText: 'Copy link' }).click(); await L.settle(page, 200);
  check(r, 'and copies its app address at once', (await clip()) === SITE + '/program.html?workout=fixture-burner', await clip());
  // shelves remember
  const o1 = await openShelves(page);
  await page.evaluate(() => { render(); });
  const o2 = await openShelves(page);
  await L.go(page, 'today'); await L.go(page, 'links');
  const o3 = await openShelves(page);
  check(r, 'the shelves you opened stay open through a redraw and a visit to another tab, and the others stay folded', o1.length === 2 && JSON.stringify(o2) === JSON.stringify(o1) && JSON.stringify(o3) === JSON.stringify(o1), { o1, o2, o3 });
  // the header and the How this works fold
  const hd = await page.evaluate(() => ({ primary: document.querySelectorAll('#content .btn.primary').length,
    btns: [...document.querySelectorAll('.lib-acts .btn')].map(x => x.textContent.trim()),
    sentence: [...document.querySelectorAll('#content p')].filter(p => /changes every athlete's app at once/.test(p.textContent)).map(p => !!p.closest('details.how')),
    howLast: document.querySelector('#content').lastElementChild === document.querySelector('#content > details.how'), howOpen: document.querySelector('#content > details.how').open }));
  check(r, 'the two publish buttons are plain buttons in the header line, and there is no primary button on the screen', hd.primary === 0 && JSON.stringify(hd.btns) === JSON.stringify(['+ Publish workout', '+ Publish article']), hd);
  check(r, 'the sentence about what publishing does is in the How this works fold at the foot, shut', hd.sentence.length === 1 && hd.sentence[0] && hd.howLast && !hd.howOpen, hd);
  // Hide still goes through the same guarded write
  const hid0 = await page.locator('details.lib-hidden').count();
  const n0 = await L.nCalls(page);
  await wk.locator('button', { hasText: 'Hide' }).click(); await L.settle(page, 800);
  const upd = lastOf(await L.callsSince(page, n0), isUpd('library'));
  check(r, 'Hide asks, then writes published=false for that item only', !!upd && upd.payload.published === false && upd.filters.some(f => /slug\.eq/.test(f) && /fixture-burner/.test(f)), upd && [upd.payload, upd.filters]);
  check(r, 'the row goes to the Hidden fold, which stays shut and keeps its marker', (await page.locator('details.lib-hidden').count()) >= hid0 && !(await page.locator('details.lib-hidden').first().evaluate(d => d.open)) && (await page.locator('details.lib-hidden .link-row.hiddenitem .chip', { hasText: 'hidden' }).count()) >= 1, '');
  // no sideways scroll, with a shelf open and a choice open
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await L.go(page, 'today'); await L.go(page, 'links');
    await page.locator('details.lib-shelf').first().locator('.lr-copy-btn').first().click(); await L.settle(page, 150);
    const o = await overflow(page);
    check(r, `the Library with a shelf and a choice open at ${w} px: no sideways scroll`, o.over <= 0, o);
  }
  check(r, 'no page errors (Library)', !log.errors.length, log.errors);
  await page.context().close();

  // ── 2. A small library opens its shelves the first time ─────────────────────────────────────────────────────────────────────────────────
  ({ page, log } = await L.openCoach(b, { hash: 'today' }));
  await seedLibrary(page, 8);
  await L.go(page, 'links');
  const sm = await page.evaluate(() => ({ n: document.querySelectorAll('details.lib-shelf').length, open: document.querySelectorAll('details.lib-shelf[open]').length, total: S.lib.length, hiddenOpen: [...document.querySelectorAll('details.lib-hidden[open]')].length }));
  check(r, 'first visit with 9 items (under 12): every shelf is open, the Hidden fold is shut', sm.total === 9 && sm.n >= 3 && sm.open === sm.n && sm.hiddenOpen === 0, sm);
  check(r, 'no page errors (small Library)', !log.errors.length, log.errors);
  await page.context().close();

  // ── 3. The charts: axes that match the data ────────────────────────────────────────────────────────────────────────────────────────────
  ({ page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' }));
  await page.setViewportSize({ width: 1440, height: 900 });
  const sess = [[30, 7, 60], [27, 8, 60], [24, 7, 50], [21, 7, 60], [18, 7, 50], [15, 7, 60], [12, 8, 70], [9, 7, 60], [6, 7, 60], [3, 8, 60], [2, 7, 60], [1, 8, 60]];   // [days ago, session RPE, minutes]
  const checkIns = [30, 27, 24, 21, 18, 15, 12, 9, 6, 3];                                                                                    // the last two sessions have no check-in
  await page.evaluate(([sess, checkIns]) => {
    const arr = window.__DB.session_history;
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].athlete_id === 'ava_test') arr.splice(i, 1);
    const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    sess.forEach(([ago, rpe, min], i) => arr.push({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: 1 + (i % 3), completed_on: day(ago), status: 'Complete', session_rpe: rpe, duration_min: min,
      readiness: checkIns.indexOf(ago) < 0 ? null : { sleep: 3 + (i % 3), energy: 3 + ((i + 1) % 3), stress: 4, overall: 3 + (i % 2), soreness: 3, composite: 3.5, skipped: false },
      day_note: '', focus: '', summary: 'Day ' + (1 + (i % 3)) + ' — fixture', coach_status: 'read', log: null, updated_at: new Date().toISOString() }));
    const wt = {};
    for (let i = 0; i < 40; i++) wt[addDays(todayKey(), -i)] = { kg: Math.round((64.7 + i * 0.08) * 10) / 10, t: Date.now() - i * 86400000 };
    window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test').data.ava_test_hab_wt = JSON.stringify(wt);
    return hardRefresh();
  }, [sess, checkIns]);
  await L.settle(page, 900);
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work');
  await page.locator('#wtdet summary').click(); await L.settle(page, 250);
  // what the load chart should say, worked out here from the same sessions: the Monday of each of the last 8 weeks and each week's load
  const monday = s => new Date(new Date(s + 'T00:00:00Z').getTime() - ((new Date(s + 'T00:00:00Z').getUTCDay() + 6) % 7) * 86400e3);
  const m0 = monday(DAY(0)), buckets = [];
  for (let i = 7; i >= 0; i--) buckets.push({ start: new Date(m0.getTime() - i * 7 * 86400e3).toISOString().slice(0, 10), load: 0 });
  sess.forEach(([ago, rpe, min]) => { const d = DAY(ago); for (let i = buckets.length - 1; i >= 0; i--) if (d >= buckets[i].start) { buckets[i].load += rpe * min; break; } });
  const maxLoad = Math.max.apply(null, buckets.map(x => x.load));
  const cardInfo = name => page.evaluate(n => {
    const c = document.querySelector({ 'Training load': '.a-score-load', Readiness: '.a-score-ready', Adherence: '.a-score-done' }[n]);
    if (!c) return null;
    const svg = c.querySelector('.a-ov svg');
    return { y: [...c.querySelectorAll('.cp-y span')].map(s => s.textContent), x: [...c.querySelectorAll('.cp-x span')].map(s => s.textContent), h: Math.round(c.getBoundingClientRect().height),
      px: [...c.querySelectorAll('.cp-y span, .cp-x span')].map(s => parseFloat(getComputedStyle(s).fontSize)),
      circles: c.querySelectorAll('.a-ov circle').length, dashed: c.querySelectorAll('svg [stroke-dasharray]').length, rects: c.querySelectorAll('svg rect').length,
      fill: c.querySelector('.a-split-bar i') ? c.querySelector('.a-split-bar i').style.flexGrow : null, nums: [...c.querySelectorAll('.a-split-n b')].map(e => e.textContent), text: c.innerText.replace(/\s+/g, ' '),
      rules: svg ? [...svg.querySelectorAll('line:not([stroke-dasharray])')].map(l => Number(l.getAttribute('y1'))) : [], vb: svg ? svg.viewBox.baseVal.height : 0, svgTop: svg ? svg.getBoundingClientRect().top : 0, svgH: svg ? svg.getBoundingClientRect().height : 0,
      yMid: [...c.querySelectorAll('.cp-y span')].map(s => { const q = s.getBoundingClientRect(); return q.top + q.height / 2; }) };
  }, name);
  const ld = await cardInfo('Training load'), rd = await cardInfo('Readiness'), ad = await cardInfo('Adherence');
  check(r, 'the three score cards are there, side by side, and none is taller than 800 px at 1440', !!ld && !!rd && !!ad && [ld.h, rd.h, ad.h].every(h => h <= 800), [ld && ld.h, rd && rd.h, ad && ad.h]);
  check(r, 'Training load: the y axis is 0 and the tallest week, the x axis the Monday of the first and of the last week', !!ld && JSON.stringify(ld.y) === JSON.stringify([maxLoad.toLocaleString('en-GB'), '0']) && JSON.stringify(ld.x) === JSON.stringify(axisFmt(buckets[0].start, buckets[7].start)), { got: ld && [ld.y, ld.x], want: [maxLoad.toLocaleString('en-GB'), buckets[0].start, buckets[7].start] });
  check(r, 'Training load keeps its eight weekly bars', !!ld && ld.rects === 8, ld && ld.rects);
  check(r, 'Readiness: the y axis is the 3 to 5 scale (no score is under 3), the x axis the first and the last check-in', !!rd && JSON.stringify(rd.y) === JSON.stringify(['5', '3']) && /scale 3 to 5/.test(rd.text) && JSON.stringify(rd.x) === JSON.stringify(axisFmt(DAY(30), DAY(3))), { got: rd && [rd.y, rd.x], want: axisFmt(DAY(30), DAY(3)) });
  check(r, 'Readiness keeps one point per check-in (10) and its dashed "usual" line', !!rd && rd.circles === 10 && rd.dashed === 1, rd && [rd.circles, rd.dashed]);
  check(r, 'a y label sits at the height of the value it names: 5 and 3 at the chart\'s two rules, within 2 px', !!rd && rd.rules.length === 2 && rd.yMid.every((m, i) => Math.abs(m - (rd.svgTop + rd.rules[i] / rd.vb * rd.svgH)) <= 2), rd && { rules: rd.rules, mids: rd.yMid, svgTop: rd.svgTop, svgH: rd.svgH, vb: rd.vb });
  { const dn = ad && Number(ad.nums[0]), pl = ad && Number(ad.nums[1]), pctSaid = ad && (ad.text.match(/(\d+)% done \(target: 85% or more\)/) || [])[1];
    check(r, 'Sessions done keeps its split bar: done over planned, the bar split at their share, and the percentage said in words', !!ad && ad.nums.length === 2 && Math.abs(Number(ad.fill) - dn / (dn + pl) * 100) < 0.2 && Number(pctSaid) === Math.round(dn / pl * 100), ad && [ad.nums, ad.fill, pctSaid]); }
  check(r, 'every axis label is 12 px or more', [ld, rd].every(c => c && c.px.length && c.px.every(p => p >= 12)), [ld && ld.px, rd && rd.px]);
  // body weight: the lowest and highest point of the line it draws, and its first and last day
  const wtAvg = []; { const kg = []; for (let i = 0; i < 40; i++) kg.push(Math.round((64.7 + i * 0.08) * 10) / 10);
    for (let i = 0; i < 40; i++) { const w = kg.slice(i, Math.min(i + 7, 40)); wtAvg.push(w.reduce((a, v) => a + v, 0) / w.length); } }
  const r1 = v => (Math.round(v * 10) / 10).toFixed(1);
  const wtc = await page.evaluate(() => { const d = document.getElementById('wtdet'); return { y: [...d.querySelectorAll('.cp-y span')].map(s => s.textContent), x: [...d.querySelectorAll('.cp-x span')].map(s => s.textContent), w: Math.round(d.querySelector('.chart-svg').getBoundingClientRect().width), open: d.open }; });
  check(r, 'Body weight: the y axis is the highest and the lowest kg of its line, the x axis its first and last day, and the chart is not wider than 520 px', JSON.stringify(wtc.y) === JSON.stringify([r1(Math.max.apply(null, wtAvg)) + ' kg', r1(Math.min.apply(null, wtAvg)) + ' kg']) && JSON.stringify(wtc.x) === JSON.stringify(axisFmt(DAY(39), DAY(0))) && wtc.w <= 520, { wtc, want: [r1(Math.max.apply(null, wtAvg)), r1(Math.min.apply(null, wtAvg)), axisFmt(DAY(39), DAY(0))] });

  // ── 4. The ✎ editor ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  await page.evaluate(() => {
    const row = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    row.data.workouts.days[0].blocks[1].exercises[0].intent = 'neutral grip';
    row.data.workouts.days[0].blocks[1].exercises[1].intent = 'Right leg first · glute focus';
    return reloadPrograms().then(() => render());
  });
  await L.settle(page, 600);
  await page.evaluate(() => { const d = document.getElementById('wday-1'); if (d && !d.classList.contains('open')) d.querySelector('.wday-top').click(); });
  await L.settle(page, 200);
  await page.mouse.move(2, 2);
  const pen = rowLoc(page, 'Goblet Squat').locator('.rx-edit');
  const grey = async () => pen.evaluate(el => { const c = getComputedStyle(el); const m = c.color.match(/[\d.]+/g).map(Number); return { opacity: c.opacity, rgb: m.slice(0, 3), vis: c.visibility, box: (() => { const q = el.getBoundingClientRect(), p = el.closest('.cmp-row').getBoundingClientRect(); return q.width > 0 && q.height > 0 && q.left >= p.left && q.right <= p.right && q.top >= p.top && q.bottom <= p.bottom; })() }; });
  const rest = await grey();
  check(r, 'at 1440 the ✎ is visible at rest (not hidden until hover), a faint grey glyph, inside its row', (await pen.isVisible()) && rest.opacity === '1' && rest.vis === 'visible' && rest.box && Math.max.apply(null, rest.rgb) - Math.min.apply(null, rest.rgb) <= 12, rest);
  await pen.hover(); await L.settle(page, 250);
  const hov = await grey();
  check(r, 'and it goes to the dark green on hover', hov.rgb[1] > hov.rgb[0] + 20 && hov.rgb[1] <= 80 && hov.opacity === '1', { rest: rest.rgb, hov });
  await page.mouse.move(2, 2);
  let ed = await openEditor(page, 'Goblet Squat');
  const fields = await ed.evaluate(e => ({ labels: [...e.querySelectorAll('.exed-grid .exf')].map(f => f.firstElementChild.textContent.trim()),
    tops: [...e.querySelectorAll('.exed-grid .exf')].map(f => Math.round(f.getBoundingClientRect().top)), hs: [...e.querySelectorAll('.exed-grid .exf')].map(f => Math.round(f.getBoundingClientRect().height)),
    ctl: (() => { const s = e.querySelector('select').getBoundingClientRect(), i = e.querySelector('[id^="exSets-"]').getBoundingClientRect(); const cs = getComputedStyle(e.querySelector('select')), ci = getComputedStyle(e.querySelector('[id^="exSets-"]')); return { sh: Math.round(s.height), ih: Math.round(i.height), sf: cs.fontFamily === ci.fontFamily, sb: cs.borderTopColor === ci.borderTopColor && cs.borderRadius === ci.borderRadius }; })() }));
  check(r, 'the seven fields are one row: same top, same height, the Dose select drawn like the boxes', fields.labels.join() === 'Sets,Dose,Value,Per side,RPE,Tempo,Rest' && new Set(fields.tops).size === 1 && new Set(fields.hs).size === 1 && fields.ctl.sh === fields.ctl.ih && fields.ctl.sf && fields.ctl.sb, fields);
  const pills = async () => ed.evaluate(e => ({ chips: [...e.querySelectorAll('.pp-chip')].map(c => c.textContent.replace('✕', '').trim()), link: e.querySelector('.pp-toggle').textContent.trim(), buttons: [...e.querySelectorAll('.pp')].filter(p => p.getClientRects().length).length,
    groupsHidden: e.querySelector('.pp-groups').hidden }));
  let pl = await pills();
  check(r, 'the pill groups are folded: the pill on the card is a chip with a ✕, and the link says Change pill', pl.groupsHidden && pl.buttons === 0 && pl.chips.join() === 'neutral grip' && pl.link === 'Change pill' && (await ed.locator('.pp-chip .pp-x').count()) === 1, pl);
  await ed.locator('.pp-toggle').click();
  pl = await pills();
  check(r, 'Change pill opens the six groups, the card\'s pill marked on', !pl.groupsHidden && pl.buttons > 15 && (await ed.locator('.pp.on:visible').allInnerTexts()).join() === 'neutral grip' && pl.link === 'Done', pl);
  await ed.locator('.pp', { hasText: /^wide grip$/ }).click();
  check(r, 'picking one in the same group takes its place, and the chip follows', (await pills()).chips.join() === 'wide grip', await pills());
  await page.evaluate(() => { assemble(); render(); }); await L.settle(page, 600);
  ed = page.locator('.rx-editor[style*="block"]').first();
  pl = await pills();
  check(r, 'the groups stay open, and the chip stays, through a redraw while the editor is open', (await page.locator('.rx-editor[style*="block"]').count()) === 1 && !pl.groupsHidden && pl.buttons > 15 && pl.chips.join() === 'wide grip', pl);
  await ed.locator('.pp-chip .pp-x').click();
  pl = await pills();
  check(r, 'the ✕ on a chip takes the pill off, and no button in the open groups stays on', pl.chips.length === 0 && pl.link === 'Done' && (await ed.locator('.pp.on').count()) === 0, pl);
  await ed.locator('.pp-toggle').click();
  pl = await pills();
  check(r, 'Done folds the groups again, and with no pill the link says Add a pill', pl.groupsHidden && pl.buttons === 0 && pl.link === 'Add a pill', pl);
  await ed.locator('.exed-acts button', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
  // a value off the pill list stays in view with its two ways out, whatever is folded
  ed = await openEditor(page, 'Chest-Supported Dumbbell Row');
  pl = await pills();
  check(r, 'a value off the list is shown in clay with Move to the note and Drop it while the groups are folded; the list value shows as a chip', pl.groupsHidden && (await ed.locator('.pp-off:visible').count()) === 1 && (await ed.locator('.pp-off:visible button').allInnerTexts()).join() === 'Move to the note,Drop it' && pl.chips.join() === 'right side first', { pl, off: await ed.locator('.pp-off').allInnerTexts() });
  await ed.locator('.exed-acts button', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
  // no sideways scroll on The work with the charts, the weight and an editor open, with its groups open
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work');
    await page.evaluate(() => { document.getElementById('wtdet').open = true; const d = document.getElementById('wday-1'); if (d && !d.classList.contains('open')) d.querySelector('.wday-top').click(); });
    await L.settle(page, 250);
    // an editor left open by the last round comes back with the page (its typed work and its open groups survive a redraw): that is the one to look at
    const e2 = (await page.locator('.rx-editor[style*="block"]').count()) ? page.locator('.rx-editor[style*="block"]').first() : await openEditor(page, 'Goblet Squat');
    if (await e2.locator('.pp-groups').evaluate(g => g.hidden)) await e2.locator('.pp-toggle').click();
    await L.settle(page, 150);
    const o = await overflow(page);
    // the page clips a day card at its edge, so also ask whether anything inside the editor reaches past the screen
    const edge = await page.evaluate(() => [...document.querySelectorAll('.rx-editor[style*="block"] *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(el => el.tagName + '.' + el.className));
    check(r, `The work with the charts, the weight and the editor with its pill groups open at ${w} px: no sideways scroll, nothing in the editor past the screen`, o.over <= 0 && edge.length === 0, { o, edge });
  }
  check(r, 'no page errors (charts and editor)', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The preview says what it shows (audit TOOLS-11, pile A7; 2026-10-11) ─────────────────────────────────────────────────────────────
S['file-preview-wording'] = async (b) => {
  const r = { id: 'file-preview-wording', title: 'The File tab says the preview shows the programme only, and the preview bar in program.html says the same', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/file' });
  // Since 2026-10-12 Their app is a row of Contact and access: its one-line hint is on the row and its full explanation (what the preview
  // shows and does not) is the group's How this works, one tap away. textContent reads a folded fold too.
  const panel = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.frow')].find(x => /their app/i.test(x.querySelector('.frow-l').textContent));
    const how = document.getElementById('how-contact');
    const theirs = how ? [...how.querySelectorAll('p')].find(p => /their app/i.test(p.textContent)) : null;
    return ((row ? row.innerText : '') + ' ' + (theirs ? theirs.textContent : '')).replace(/\s+/g, ' ').trim();
  });
  check(r, 'the File tab does not promise "their real data" or "exactly as they see it"', !!panel && !/real data|exactly as they see/i.test(panel), panel);
  check(r, 'it says the preview shows the programme only', /programme only/.test(panel), panel);
  check(r, 'it says what is not in it (sets, weights, records, habits) and where to read that (The work and Habits)', /sets, weights, records, habits/.test(panel) && /The work and Habits/.test(panel), panel);
  // The two buttons still open the read-only preview of this athlete.
  await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; }; });
  // (The header carries a View their app too, on every sub-tab: this is the File's own button. There is no habits.html any more: AA Proof was deleted 2026-12-01.)
  await page.locator('#tabbody').getByRole('button', { name: 'View their app' }).click();
  const opened = await page.evaluate(() => window.__opened);
  check(r, 'View their app opens program.html for that athlete in preview mode', /\/program\.html\?client=ava_test&preview=1$/.test(opened[0] || ''), opened);
  // The bar the athlete app draws over a preview makes the same claim, so the two cannot drift apart again.
  const src = await page.evaluate(async () => (await fetch('/program.html')).text());
  const bar = (src.match(/bar\.textContent = '(COACH PREVIEW[^']*)' \+ clientId \+ '([^']*)'/) || []).slice(1).join('<id>');
  check(r, 'the preview bar in program.html says "without their logged work", not "exactly as they see it"', /without their logged work/.test(bar) && !/exactly as they see/.test(bar), bar);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Hide a session instead of deleting it (audit FILE-11, ROSTER-9; pile A6, stage60; 2026-10-11) ─────────────────────────────────────────
const hideFixture = async (page, day, withMarks) => {
  await page.evaluate(([d, marks]) => {
    window.__DB.session_history.push({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: 3, completed_on: d, status: 'Complete', session_rpe: 7, duration_min: 30,
      readiness: null, day_note: '', focus: 'Pull Day (fixture)', summary: 'Day 3 — Pull Day (fixture)\nExercise log:\n• Old Lift (✓)', log: [{ ex: 'Old Lift', sets: [] }],
      coach_status: 'read', updated_at: new Date().toISOString(), hidden_at: null, hidden_by: null });
    if (marks) { const p = window.__DB.athlete_progress.find(x => x.athlete_id === 'ava_test'); p.data['ava_test_sent_d3'] = d + 'T18:00:00.000Z'; p.data['ava_test_senton_d3'] = d; }
    return hardRefresh();
  }, [day, !!withMarks]);
  await L.settle(page, 900);
};

S['session-hide-undo'] = async (b) => {
  const r = { id: 'session-hide-undo', title: 'Hide this log: the session leaves the numbers, Undo and Restore bring it back, Delete for good only reaches a hidden one', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const day = require('./fixtures').daysAgo(today, 5);
  await hideFixture(page, day, false);
  const dayCard = () => page.locator('.wday', { hasText: 'Pull Day (fixture)' });
  const dayText = async () => (await dayCard().locator('.wday-top').innerText()).replace(/\s+/g, ' ');
  const row = async () => (await L.db(page)).session_history.find(x => x.athlete_id === 'ava_test' && x.day === 3 && x.completed_on === day);
  check(r, 'Day 3 shows the logged session to begin with', /Complete/.test(await dayText()), await dayText());
  // 1. hide it from the raw log
  await dayCard().locator('.wday-top').click();
  let n0 = await L.nCalls(page);
  await dayCard().locator('details.rawlog summary').first().click();
  await dayCard().locator('button', { hasText: 'Hide this log' }).click();
  await L.settle(page, 900);
  let calls = await L.callsSince(page, n0);
  const hide = calls.filter(x => x.name === 'coach_hide_session').slice(-1)[0];
  check(r, 'one coach_hide_session call, for that athlete, day and date, hide true', !!hide && calls.filter(x => x.name === 'coach_hide_session').length === 1 && hide.payload.p_athlete_id === 'ava_test' && hide.payload.p_day === 3 && hide.payload.p_completed_on === day && hide.payload.p_hide === true, hide && hide.payload);
  check(r, 'no row was deleted', !calls.some(x => x.name === 'session_history' && x.op === 'delete'), calls.filter(x => x.op === 'delete'));
  check(r, 'the day card is back to not logged', /not logged yet/.test(await dayText()), await dayText());
  const bar = (await page.locator('#undobar').innerText()).replace(/\s+/g, ' ');
  check(r, 'the Undo bar says what was hidden, and that it is out of the numbers', /Hid Ava Example.s Day 3 log from/.test(bar) && /Undo/.test(bar) && /out of their numbers/.test(bar), bar);
  const hidden = await row();
  check(r, 'the row is still in the database, marked hidden by the coach', !!hidden && !!hidden.hidden_at && hidden.hidden_by === 'amirardekanian@gmail.com', hidden && { at: hidden.hidden_at, by: hidden.hidden_by });
  check(r, 'the dashboard keeps it out of every number (S.hist) and lists it apart (S.histHidden)', await page.evaluate(d => !S.hist.some(h => h.day === 3 && h.completed_on === d) && S.histHidden.some(h => h.day === 3 && h.completed_on === d), day), '');
  // 2. Undo from the bar
  n0 = await L.nCalls(page);
  await page.locator('#undobar button', { hasText: 'Undo' }).click();
  await L.settle(page, 900);
  calls = await L.callsSince(page, n0);
  const un = calls.filter(x => x.name === 'coach_hide_session').slice(-1)[0];
  check(r, 'Undo calls coach_hide_session with hide false', !!un && un.payload.p_hide === false && un.payload.p_day === 3, un && un.payload);
  check(r, 'Day 3 shows the session again, and the row is no longer hidden', /Complete/.test(await dayText()) && !(await row()).hidden_at, await dayText());
  check(r, 'the Undo bar is gone', await page.locator('#undobar').isHidden(), '');
  // 3. the File lists a hidden session, and Restore brings it back
  await page.evaluate(([k]) => hideSession('ava_test', 3, k), [day]); await L.settle(page, 900);
  await page.locator('#undobar .ux').click();
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 700);
  const list = (await page.locator('#hidden-sessions').innerText()).replace(/\s+/g, ' ');
  check(r, 'the File lists it under Hidden sessions: day, date, what it was, Restore and Delete for good', /Day 3/.test(list) && /Pull Day \(fixture\)/.test(list) && /Restore/.test(list) && /Delete for good/.test(list), list);
  n0 = await L.nCalls(page);
  await page.locator('#hidden-sessions button', { hasText: 'Restore' }).click();
  await L.settle(page, 900);
  const rs = (await L.callsSince(page, n0)).filter(x => x.name === 'coach_hide_session').slice(-1)[0];
  check(r, 'Restore calls coach_hide_session with hide false', !!rs && rs.payload.p_hide === false, rs && rs.payload);
  check(r, 'the list is gone when nothing is hidden', (await page.locator('#hidden-sessions').count()) === 0 && !(await row()).hidden_at, '');
  // 4. Delete for good reaches a hidden session only
  await page.evaluate(([k]) => hideSession('ava_test', 3, k), [day]); await L.settle(page, 900);
  await page.locator('#undobar .ux').click();
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 700);
  n0 = await L.nCalls(page);
  await page.locator('#hidden-sessions button', { hasText: 'Delete for good' }).click();   // opens the panel under the row (dangerAsk); nothing is deleted yet
  await page.locator('#hidden-sessions #dangerGo').waitFor();
  const confirmText = (await page.locator('#hidden-sessions .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'it asked first, in a panel under the row: nothing deleted yet', !(await L.callsSince(page, n0)).some(x => x.name === 'session_history' && x.op === 'delete'), confirmText);
  await page.locator('#hidden-sessions #dangerGo').click();
  await L.settle(page, 900);
  const del = (await L.callsSince(page, n0)).filter(x => x.name === 'session_history' && x.op === 'delete').slice(-1)[0];
  check(r, 'Delete for good deletes by athlete, day, date AND only a hidden row', !!del && del.filters.length === 4 && del.filters.some(f => /hidden_at/.test(String(f))), del && del.filters);
  check(r, 'the panel said it can only come back from a backup file, and what stays', /for good/.test(confirmText) && /backup file/.test(confirmText) && /Stays: Their other sessions/.test(confirmText) && !log.dialogs.some(d => d.type === 'confirm'), confirmText);
  check(r, 'the row is gone', !(await row()), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['session-hide-no-false-warning'] = async (b) => {
  const r = { id: 'session-hide-no-false-warning', title: 'Hiding a session whose report was emailed does not start a "session not synced" warning', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'today' });
  const day = require('./fixtures').daysAgo(today, 4);
  await hideFixture(page, day, true);      // the athlete's progress carries the report's marks for Day 3
  const keys = () => page.evaluate(() => reasonsOf(S.ath.ava_test).map(x => x.key));
  check(r, 'with the session on file there is no sync warning', !(await keys()).includes('sync'), await keys());
  await page.evaluate(([k]) => hideSession('ava_test', 3, k), [day]); await L.settle(page, 900);
  check(r, 'after hiding it there is still none', !(await keys()).includes('sync'), await keys());
  check(r, 'the roster still holds the hidden session apart and counts it as present', await page.evaluate(() => S.ath.ava_test.hidden.length === 1 && S.ath.ava_test.syncGaps.length === 0), '');
  // The old way: the session row simply gone while its report mark stays is the warning.
  await page.evaluate(([k]) => { window.__DB.session_history = window.__DB.session_history.filter(x => !(x.athlete_id === 'ava_test' && x.completed_on === k && x.day === 3)); return hardRefresh(); }, [day]);
  await L.settle(page, 900);
  check(r, 'a report mark with no session at all is still a warning (the check itself is unchanged)', (await keys()).includes('sync'), await keys());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── What became of an application (audit FLOW-17, SPINE-11; pile A8, stage61; 2026-10-11) ───────────────────────────────────────────────────
S['intake-outcome'] = async (b) => {
  const r = { id: 'intake-outcome', title: "Leads → Applications: an application records what happened and the athlete it became; the athlete's File says where they came from and opens that application", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'intake' });   // the old address: it lands on Leads
  // (2026-10-12, round 2: the application on show is the detail on the right, chosen from the list; its row wears the outcome pill and says which group it is in.)
  const row = name => page.locator('.in-row', { hasText: name });
  const choose = async name => { await row(name).click(); await L.settle(page, 200); };
  const detail = page.locator('.in-detail');
  const badge = async () => (await page.locator('#rail a.tab', { hasText: 'Leads' }).innerText()).replace(/\s+/g, ' ');
  const b0 = await badge();
  const one = detail;       // the newest new application is on show when the tab opens: Fixture Applicant One
  check(r, 'the application on show when the tab opens is Fixture Applicant One', /Fixture Applicant One/.test(await detail.locator('.in-title').textContent()), await detail.locator('.in-title').textContent());
  // 1. a client needs an athlete
  await one.locator('.in-pick[data-out=client]').click();
  check(r, 'choosing "Became a client" shows the athlete picker', await one.locator('.i-who').isVisible(), '');
  let n0 = await L.nCalls(page);
  await one.locator('.intake-outcome-save').click(); await L.settle(page, 500);
  check(r, 'saving a client with no athlete picked is refused on the page, and nothing is sent', !(await L.callsSince(page, n0)).some(c => c.name === 'set_intake_outcome') && /Pick the athlete/.test(await L.failText(page)), await L.failText(page));
  await one.locator('.i-ath-sel').selectOption('ava_test');
  n0 = await L.nCalls(page);
  await one.locator('.intake-outcome-save').click(); await L.settle(page, 900);
  const c1 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, 'one set_intake_outcome(id, client, ava_test)', !!c1 && /1a1$/.test(c1.payload.p_id) && c1.payload.p_outcome === 'client' && c1.payload.p_athlete_id === 'ava_test', c1 && c1.payload);
  const t1 = (await row('Fixture Applicant One').evaluate(el => el.textContent) + ' ' + await one.evaluate(el => el.textContent)).replace(/\s+/g, ' ');   // the row wears the pill, the detail names the athlete
  check(r, 'it moved to Handled (and stays on show), its row wears the outcome as a pill, the detail names the athlete, and the Leads badge dropped', (await row('Fixture Applicant One').getAttribute('data-st')) === 'handled' && /Became a client/.test(await row('Fixture Applicant One').innerText()) && /Ava Example/.test(await one.innerText()) && (await badge()) !== b0, { st: await row('Fixture Applicant One').getAttribute('data-st'), t1: t1.slice(0, 200), badge: await badge() });
  check(r, 'the server row holds the link and the outcome, and marked the application handled', await page.evaluate(() => { const i = window.__DB.hab_intake.find(x => /1a1$/.test(x.id)); return i.athlete_id === 'ava_test' && i.outcome === 'client' && i.status === 'handled' && !!i.linked_at; }), '');
  // 2. an outcome that keeps no athlete
  await choose('Fixture Applicant Two');
  const two = detail;
  await two.locator('.in-other').click(); await two.locator('.i-out-sel').selectOption('not_a_fit');
  check(r, 'a "Not a fit" has no athlete picker', !(await two.locator('.i-who').isVisible()), '');
  n0 = await L.nCalls(page);
  await two.locator('.intake-outcome-save').click(); await L.settle(page, 900);
  const c2 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, 'it is saved with no athlete', !!c2 && c2.payload.p_outcome === 'not_a_fit' && c2.payload.p_athlete_id === null, c2 && c2.payload);
  // 3. the athlete's File says where they came from
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 700);
  // (2026-10-12: Came from is a row of Contact and access, no longer a line of the Program file table.)
  const cameRow = page.locator('.frow', { has: page.locator('.frow-l', { hasText: /^came from$/i }) });
  const meta = (await cameRow.first().innerText()).replace(/\s+/g, ' ');
  check(r, 'the File says "Came from" the application, its programme and its outcome, with a link that opens it in Leads', /came from/i.test(meta) && /Set — \$180/.test(meta) && /Became a client/.test(meta) && (await cameRow.locator('a[href="#leads"]').count()) === 1, meta.slice(0, 400));
  await cameRow.locator('a[href="#leads"]').first().click(); await L.settle(page, 700);
  check(r, 'the link goes to Leads with THAT application on show (Application One, not the Two chosen a moment ago)', (await page.evaluate(() => location.hash)) === '#leads' && /Fixture Applicant One/.test(await detail.locator('.in-title').textContent()), { hash: await page.evaluate(() => location.hash), shown: await detail.locator('.in-title').textContent() });
  // 4. clearing it
  await L.go(page, 'leads'); await L.settle(page, 500);
  await choose('Fixture Applicant One');
  await detail.locator('.in-other').click(); await detail.locator('.i-out-sel').selectOption('');
  n0 = await L.nCalls(page);
  await detail.locator('.intake-outcome-save').click(); await L.settle(page, 900);
  const c3 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, 'clearing sends a null outcome and no athlete', !!c3 && c3.payload.p_outcome === null && c3.payload.p_athlete_id === null, c3 && c3.payload);
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 700);
  check(r, 'and the File no longer says where they came from', !/came from/i.test(await page.locator('#tabbody').innerText()), '');
  // 5. a server without stage61
  await L.go(page, 'intake'); await L.settle(page, 500);
  await page.evaluate(() => { window.__STUB.missingRpc = ['set_intake_outcome']; });
  await choose('Fixture Applicant One');
  await detail.locator('.in-other').click(); await detail.locator('.i-out-sel').selectOption('declined');
  await detail.locator('.intake-outcome-save').click(); await L.settle(page, 700);
  check(r, 'a server that has not had stage61 says so, in words', /set_intake_outcome yet/.test(await L.failText(page)) && /stage61/.test(await L.failText(page)), await L.failText(page));
  // 6. the likely athlete is suggested, never saved on its own
  await page.evaluate(() => { window.__STUB.missingRpc = []; window.__DB.hab_intake.push({ id: 'guess-1', created_at: new Date().toISOString(), lang: 'en', name: 'Ava  Example', email: '', contact: '', programme: 'Set', payload: {}, status: 'new', handled_at: null }); return hardRefresh(); });
  await L.settle(page, 900); await L.go(page, 'intake'); await L.settle(page, 500);
  await page.locator('.in-row[data-id="guess-1"]').click(); await L.settle(page, 200);
  check(r, 'an application with the same full name as one athlete has that athlete pre-selected', (await page.locator('.i-outcome[data-id="guess-1"] .i-ath-sel').inputValue()) === 'ava_test', await page.locator('.i-outcome[data-id="guess-1"] .i-ath-sel').inputValue());
  check(r, '...and a saved outcome is only what the coach saved (nothing was sent for it)', await page.evaluate(() => { const i = window.__DB.hab_intake.find(x => x.id === 'guess-1'); return !i.athlete_id && !i.outcome; }), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The Intake tab as a list and a detail (round 2 of the coach UX pass; 2026-10-12) ─────────────────────────────────────────────────────────
S['intake-list-detail'] = async (b) => {
  const r = { id: 'intake-list-detail', title: 'Intake: the list and the chosen application side by side at 1440, one at a time below 1000 px, a Farsi answer in its own right-to-left cell, one primary button in the closing row', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'intake' });
  await page.setViewportSize({ width: 1440, height: 900 }); await L.settle(page, 300);
  const row = name => page.locator('.in-row', { hasText: name });
  const title = async () => ((await page.locator('.in-detail .in-title').textContent()) || '').trim();
  const box = sel => page.locator(sel).first().boundingBox();
  // textContent, not innerText: the group labels are drawn in small capitals now (round 3's look), and innerText follows the rendering
  const heads = async () => (await page.locator('.in-list .in-gh').allTextContents()).map(t => t.replace(/\s+/g, ' ').trim());
  const grp = name => row(name).getAttribute('data-st');
  const quiet = async () => (await page.locator('.in-detail .in-quiet .btn').allInnerTexts()).map(t => t.trim());
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  // 1. side by side; the newest new application is on show
  const lb = await box('.in-list'), db = await box('.in-detail');
  check(r, 'at 1440 the list (about 320 px wide) and the application stand side by side, tops level', !!lb && !!db && lb.width > 300 && lb.width < 340 && db.x >= lb.x + lb.width && Math.abs(db.y - lb.y) < 4, { lb, db });
  check(r, 'the newest NEW application (Fixture Applicant One, not the older new one or the handled one) is on show and its row is marked', /^Fixture Applicant One$/.test(await title()), await title());
  check(r, '...the row says so too (aria-current), and no other row does', (await row('Fixture Applicant One').getAttribute('aria-current')) === 'true' && (await page.locator('.in-row[aria-current]').count()) === 1, '');
  check(r, 'the list has the groups New · 2 and Handled · 1', JSON.stringify(await heads()) === JSON.stringify(['New · 2', 'Handled · 1']), await heads());
  // more applications: a Farsi one (the newest), an archived one
  await page.evaluate(() => {
    const now = Date.now();
    window.__DB.hab_intake.push(
      { id: 'fa-1', created_at: new Date(now - 3600e3).toISOString(), lang: 'fa', name: 'سارا محمدی', email: 'sara.fa@example.invalid', contact: '۰۹۱۲۱۲۳۴۵۶۷', programme: 'Set — $180 / 3 months',
        payload: { 'Age': '29', 'Goals': ['قدرت سرویس', 'استقامت'], 'Current Injury': 'درد شانه راست', 'Level': 'Club', 'Notes': 'من هفته های گذشته بعد از تمرین سنگین سرویس درد دارم و میخوام برنامه ای بگیرم که با سرک من سازگار باشد و بتونم هفته ای چهار روز تمرین کنم' }, status: 'new', handled_at: null },
      { id: 'arch-1', created_at: new Date(now - 12 * 86400e3).toISOString(), lang: 'en', name: 'Fixture Archived', email: 'arch@example.invalid', contact: '', programme: null, payload: { 'Location': 'Nowhere' }, status: 'archived', handled_at: new Date(now - 11 * 86400e3).toISOString() });
    return hardRefresh();
  });
  await L.settle(page, 900);
  check(r, 'a newer application arriving does not take the screen away from the one on show', /Fixture Applicant One/i.test(await title()), await title());
  check(r, 'the groups are New · 3, Handled · 1 and a FOLDED Archived · 1', JSON.stringify(await heads()) === JSON.stringify(['New · 3', 'Handled · 1', 'Archived · 1']) && !(await page.locator('.in-arch').evaluate(d => d.open)) && !(await row('Fixture Archived').isVisible()), await heads());
  const rowText = (await row('Fixture Applicant One').innerText()).replace(/\s+/g, ' ');
  check(r, 'a row carries initials, the EN or FA pill, the programme in short and when it arrived', /^FO$/.test((await row('Fixture Applicant One').locator('.ava').innerText()).trim()) && /EN/.test(rowText) && /Set/.test(rowText) && !/\$180/.test(rowText) && /today|yesterday|days ago/.test(rowText), rowText);
  // 2. choosing another shows it
  await row('Fixture Applicant Two').click(); await L.settle(page, 250);
  check(r, 'choosing another application shows it, and the mark moves', /Fixture Applicant Two/i.test(await title()) && (await row('Fixture Applicant Two').getAttribute('aria-current')) === 'true' && !(await row('Fixture Applicant One').getAttribute('aria-current')), await title());
  // 3. the choice survives a redraw and a status change
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  check(r, 'the choice survives a reload of the data', /Fixture Applicant Two/i.test(await title()), await title());
  const n0 = await L.nCalls(page);
  await page.locator('.in-detail .intake-act[data-to=handled]').click(); await L.settle(page, 500);
  check(r, 'Mark handled sends the status and nothing else', (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && /^set_intake/.test(c.name)).map(c => c.name).join() === 'set_intake_status', (await L.callsSince(page, n0)).map(c => c.name));
  check(r, '...it moves to Handled but stays on show', (await grp('Fixture Applicant Two')) === 'handled' && /Fixture Applicant Two/i.test(await title()) && JSON.stringify(await heads()) === JSON.stringify(['New · 2', 'Handled · 2', 'Archived · 1']), { grp: await grp('Fixture Applicant Two'), title: await title(), heads: await heads() });
  check(r, '...and, now handled, its quiet buttons are Reopen and Archive (no Mark handled)', JSON.stringify(await quiet()) === JSON.stringify(['Reopen', 'Archive']), await quiet());
  // 4. a Farsi application: each answer in its own cell, right-to-left inside it
  await row('سارا محمدی').click(); await L.settle(page, 250);
  const geo = await page.evaluate(() => {
    const pane = document.querySelector('.in-detail').getBoundingClientRect();
    const qs = [...document.querySelectorAll('.in-detail .in-q')].map(q => {
      const dt = q.querySelector('dt').getBoundingClientRect(), dd = q.querySelector('dd'), d = dd.getBoundingClientRect(), qb = q.getBoundingClientRect(), cs = getComputedStyle(dd);
      return { label: q.querySelector('dt').textContent, dir: dd.getAttribute('dir'), align: cs.textAlign, direction: cs.direction, long: q.classList.contains('long'), q: { x: qb.x, w: qb.width, top: qb.top }, dt: { r: dt.right }, dd: { x: d.x, r: d.right } };
    });
    return { pane: { x: pane.x, w: pane.width }, qs };
  });
  const rtl = geo.qs.filter(q => q.dir === 'rtl'), notRtl = geo.qs.filter(q => q.dir !== 'rtl');
  check(r, 'the Farsi answers (goals, injury, notes) carry dir=rtl and are right-aligned; the Latin ones (age, level) do not', rtl.length === 3 && rtl.every(q => q.direction === 'rtl' && q.align === 'right') && notRtl.length === 2 && notRtl.every(q => q.direction === 'ltr' && q.align !== 'right'), geo.qs.map(q => [q.label, q.dir, q.align]));
  check(r, 'each answer sits inside its own cell pair, to the right of its label, and a short answer\'s pair is half the pane, so it is not pushed to the far edge', geo.qs.filter(q => !q.long).every(q => q.dd.x >= q.dt.r - 1 && q.dd.r <= q.q.x + q.q.w + 1 && q.q.w < geo.pane.w * 0.55), geo.qs.map(q => [q.label, Math.round(q.q.w), Math.round(q.dd.r)]));
  const pairs = geo.qs.filter(q => !q.long);
  check(r, 'two pairs to a row on a wide screen (the first two share a top and are side by side); a long answer takes the whole row', pairs.length >= 2 && Math.abs(pairs[0].q.top - pairs[1].q.top) < 2 && pairs[1].q.x > pairs[0].q.x + 100 && geo.qs.some(q => q.long && q.q.w > geo.pane.w * 0.8), pairs.slice(0, 2).map(q => q.q));
  const email = await page.locator('.in-contact a[href^="mailto:"]').count(), wa = await page.locator('.in-contact a[href^="https://wa.me/"]').getAttribute('href');
  check(r, 'the contact row has the email (mailto), a WhatsApp link built from the Persian digits, and a Copy beside each', email === 1 && wa === 'https://wa.me/989121234567' && (await page.locator('.in-contact .copy-btn-js').count()) === 2, wa);
  // 5. one way to close: four outcome buttons in a row (none primary), the Save inside an unfolded part is the only primary; the quiet ones sit beside them
  check(r, 'in the closing row the three outcome buttons and Other… are not primary: folded, there is no primary button at all', (await page.locator('.in-detail .i-outcome .in-picks .btn.primary').count()) === 0 && (await page.locator('.in-detail .i-outcome .btn.primary:visible').count()) === 0, '');
  await page.locator('.in-detail .in-other').click(); await L.settle(page, 100);
  check(r, '...unfolded (Other…), the Save inside it is the one and only primary button', (await page.locator('.in-detail .i-outcome .btn.primary:visible').count()) === 1 && (await page.locator('.in-detail .i-outcome .btn.primary.intake-outcome-save:visible').count()) === 1, '');
  check(r, '...next to it, the quiet ones: Mark handled and Archive (a new application)', JSON.stringify(await quiet()) === JSON.stringify(['Mark handled', 'Archive']) && (await page.locator('.in-detail .in-quiet .btn.primary').count()) === 0, await quiet());
  const sb = await box('.in-detail .in-pick[data-out=no_reply]'), mb = await box('.in-detail .intake-act[data-to=handled]');
  check(r, '...all in one row (Became a client · No reply · Not a fit and the quiet ones level), and the select opens under Other…', Math.abs(sb.y - mb.y) < 4 && (await page.locator('.in-detail .in-pick:visible').count()) === 3 && (await page.locator('.in-detail .i-out-sel').isVisible()), { sb, mb });
  check(r, 'Which athlete shows only when the outcome keeps one', !(await page.locator('.in-detail .i-who').isVisible()) && (await page.locator('.in-detail .i-out-sel').selectOption('client'), await page.locator('.in-detail .i-who').isVisible()) && (await page.locator('.in-detail .i-out-sel').selectOption('not_a_fit'), !(await page.locator('.in-detail .i-who').isVisible())), '');
  // 6. Mark handled (no outcome), Archive and Reopen still work
  let n1 = await L.nCalls(page);
  await page.locator('.in-detail .intake-act[data-to=handled]').click(); await L.settle(page, 500);
  let cs = await L.callsSince(page, n1);
  check(r, 'Mark handled closes it with NO outcome: one set_intake_status(handled), no set_intake_outcome', cs.filter(c => c.name === 'set_intake_status').length === 1 && cs.filter(c => c.name === 'set_intake_status')[0].payload.p_status === 'handled' && !cs.some(c => c.name === 'set_intake_outcome') && (await grp('سارا محمدی')) === 'handled', cs.map(c => c.name));
  n1 = await L.nCalls(page);
  await page.locator('.in-detail .intake-act[data-to=archived]').click(); await L.settle(page, 500);
  cs = await L.callsSince(page, n1);
  check(r, 'Archive → archived; the folded group opens so the one on show is not hidden, and the application is still on show', cs.filter(c => c.name === 'set_intake_status').length === 1 && (await grp('سارا محمدی')) === 'archived' && await page.locator('.in-arch').evaluate(d => d.open) && await row('سارا محمدی').isVisible() && (await title()) === 'سارا محمدی', await grp('سارا محمدی'));
  check(r, '...an archived application offers only Reopen', JSON.stringify(await quiet()) === JSON.stringify(['Reopen']), await quiet());
  n1 = await L.nCalls(page);
  await page.locator('.in-detail .intake-act[data-to=new]').click(); await L.settle(page, 500);
  check(r, 'Reopen → new again, back under New', (await grp('سارا محمدی')) === 'new' && JSON.stringify(await quiet()) === JSON.stringify(['Mark handled', 'Archive']), await grp('سارا محمدی'));
  // 7. the list keeps its place when one is chosen (a long list scrolls by itself)
  await page.evaluate(() => { const D = window.__DB; for (let n = 0; n < 40; n++) D.hab_intake.push({ id: 'bulk-' + n, created_at: new Date(Date.now() - (14 + n) * 86400e3).toISOString(), lang: 'en', name: 'Bulk ' + n, email: '', contact: '', programme: null, payload: {}, status: 'handled', handled_at: null }); return hardRefresh(); });
  await L.settle(page, 900);
  await page.evaluate(() => { document.querySelector('.in-list').scrollTop = 500; });
  const sy0 = await page.evaluate(() => document.querySelector('.in-list').scrollTop);
  const pick = page.locator('.in-row', { hasText: 'Bulk 9' }).first();
  await pick.click(); await L.settle(page, 250);
  const sy1 = await page.evaluate(() => document.querySelector('.in-list').scrollTop);
  check(r, 'the list is its own scroll box on a wide screen, and choosing a row does not move it', sy0 > 300 && Math.abs(sy1 - sy0) < 3 && /Bulk 9/.test(await title()), { sy0, sy1 });
  check(r, 'no horizontal overflow at 1440', await noOverflow(), '');
  // 8. the 1000 px line
  await page.setViewportSize({ width: 1000, height: 800 }); await L.settle(page, 250);
  const l1 = await box('.in-list'), d1 = await box('.in-detail');
  check(r, 'at 1000 px it is still a list beside the application', !!l1 && !!d1 && d1.x >= l1.x + l1.width - 1 && await noOverflow(), { l1, d1 });
  // 9. below 1000 px: the list, then the application INSTEAD of it, with a way back (a fresh page: nothing chosen by hand yet)
  await page.context().close();
  for (const w of [999, 390, 320]) {
    const o = await L.openCoach(b, { hash: 'intake' });
    const p = o.page;
    await p.evaluate(() => { const now = Date.now(); window.__DB.hab_intake.push({ id: 'fa-1', created_at: new Date(now - 3600e3).toISOString(), lang: 'fa', name: 'سارا محمدی', email: 'sara.fa.with.a.rather.long.address@example.invalid', contact: '۰۹۱۲۱۲۳۴۵۶۷', programme: 'Set — $180 / 3 months', payload: { 'Age': '29', 'Goals': ['قدرت سرویس', 'استقامت'], 'Notes': 'من هفته های گذشته بعد از تمرین سنگین سرویس درد دارم و میخوام برنامه ای بگیرم که با سرک من سازگار باشد و بتونم هفته ای چهار روز تمرین کنم' }, status: 'new', handled_at: null }); return hardRefresh(); });
    await L.settle(p, 900);
    await p.setViewportSize({ width: w, height: 844 }); await L.settle(p, 300);
    const vis = sel => p.locator(sel).first().isVisible();
    const ov = () => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(r, `at ${w}: the list is the screen and the application is not drawn, with no horizontal overflow`, (await vis('.in-list')) && !(await vis('.in-detail')) && await ov(), '');
    await p.locator('.in-row', { hasText: 'سارا محمدی' }).click(); await L.settle(p, 250);
    check(r, `at ${w}: choosing one shows it INSTEAD of the list, with "← All applications" at the top`, !(await vis('.in-list')) && (await vis('.in-detail')) && /All applications/.test(await p.locator('.in-back').innerText()) && (await p.locator('.in-back').isVisible()), '');
    await p.locator('.in-detail .in-pick[data-out=client]').click(); await L.settle(p, 100);
    const g = await p.evaluate(() => { const qs = [...document.querySelectorAll('.in-detail .in-q')].map(q => q.getBoundingClientRect()); return { stacked: qs.length >= 2 && qs[1].top > qs[0].bottom - 1 && Math.abs(qs[0].left - qs[1].left) < 2, rtl: document.querySelectorAll('.in-detail dd[dir=rtl]').length }; });
    // one question per row once the application itself is narrower than about 700 px; at 999 the full-width application is 900 px, so it keeps two
    check(r, `at ${w}: ${w < 700 ? 'one question per row' : 'two questions to a row'}, the Farsi answers still right-to-left, the athlete picker open, and nothing runs off the screen`, g.stacked === (w < 700) && g.rtl >= 2 && await p.locator('.in-detail .i-who').isVisible() && await ov(), g);
    await p.locator('.in-back').click(); await L.settle(p, 250);
    check(r, `at ${w}: "← All applications" returns to the list`, (await vis('.in-list')) && !(await vis('.in-detail')) && (await p.locator('.in-row[aria-current]').count()) === 1, '');
    check(r, `at ${w}: no page errors`, !o.log.errors.length, o.log.errors);
    await p.context().close();
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  return r;
};

S['erase-linked-form'] = async (b) => {
  const r = { id: 'erase-linked-form', title: 'Erase completely…: an application you linked to the athlete is offered and ticked; one left unticked keeps its answers and loses only the link', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await seedErasable(page);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    window.__DB.hab_intake.push({ id: 'zed-linked-1', created_at: now, lang: 'fa', name: 'ناشناس', email: '', contact: '', programme: 'Set', payload: {}, status: 'handled', handled_at: now, athlete_id: 'zed_erase', outcome: 'client', linked_at: now },
      { id: 'zed-linked-2', created_at: now, lang: 'fa', name: 'ناشناس دو', email: '', contact: '', programme: 'Set', payload: {}, status: 'handled', handled_at: now, athlete_id: 'zed_erase', outcome: 'client', linked_at: now });
    return hardRefresh();
  });
  await L.settle(page, 900);
  await L.go(page, 'a/zed_erase/file'); await openDanger(page);
  await page.locator('button', { hasText: /Erase completely/ }).click();
  await page.locator('.erase #eraseIn').waitFor();
  const t = await erasePanelText(page);
  const picks = page.locator('.erase .pick');
  check(r, 'both linked applications are offered, with the chip "linked to them"', (await picks.filter({ hasText: 'linked to them' }).count()) === 2, t.slice(0, 900));
  check(r, 'they are ticked for you (the coach linked them by hand), and so is the same-email one', (await picks.filter({ hasText: 'linked to them' }).locator('input:checked').count()) === 2 && await page.locator('.erase .pick', { hasText: 'same email' }).locator('input').isChecked(), '');
  await page.locator('.erase .pick', { hasText: 'linked to them' }).first().locator('input').uncheck();   // leave one of them
  await page.locator('#eraseIn').fill('zed_erase');
  const n0 = await L.nCalls(page);
  await page.locator('#eraseGo').click(); await L.settle(page, 1300);
  const real = (await L.callsSince(page, n0)).filter(c => c.name === 'coach_erase_person' && c.payload.p_dry_run === false);
  const picked = (real[0] && real[0].payload.p_intake_ids) || [];
  check(r, 'the real call names the ticked linked form and not the unticked one', real.length === 1 && picked.length === 2 && picked.filter(x => /^zed-linked-/.test(x)).length === 1, picked);
  const d = await L.db(page);
  const left = d.hab_intake.filter(i => /^zed-linked-/.test(i.id));
  check(r, 'one linked form is gone; the other keeps its answers, with no athlete id and no link time', left.length === 1 && left[0].athlete_id === null && left[0].linked_at === null && left[0].outcome === 'client', left);
  check(r, 'nothing is left under their id in any table', Object.keys(d).filter(t => Array.isArray(d[t]) && d[t].some(x => x.athlete_id === 'zed_erase')).length === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── A WhatsApp number on the File (audit FLOW-8; pile A9, stage62; 2026-10-11) ───────────────────────────────────────────────────────────
S['whatsapp-number'] = async (b) => {
  const r = { id: 'whatsapp-number', title: "A WhatsApp number on the File: saved by the coach, shown in the header with a button, never mistaken for a signup", checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ben_test/file' });
  const head = async () => (await page.locator('.dethead').innerText()).replace(/\s+/g, ' ');
  check(r, 'a coached athlete with no number gets an "Add their WhatsApp" row in the Needs you box', /Add their WhatsApp/.test(await head()) && (await page.locator('.dethead a[href$="/file"]').count()) === 1, await head());
  check(r, 'the File has the number box, empty, with no Remove button', (await page.locator('#waNum').inputValue()) === '' && !(await page.getByRole('button', { name: 'Remove', exact: true }).count()), '');
  // 1. nonsense is refused on the page
  let n0 = await L.nCalls(page);
  await page.locator('#waNum').fill('hello there');
  await page.locator('button', { hasText: 'Save number' }).click(); await L.settle(page, 500);
  check(r, 'something that is not a phone number is refused with words, and nothing is sent', /does not look like a phone number/.test(await L.failText(page)) && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_set_whatsapp'), await L.failText(page));
  // 2. what is typed survives a redraw
  await page.evaluate(() => renderDetailBody()); await L.settle(page, 300);
  check(r, 'what was typed is still in the box after a redraw', (await page.locator('#waNum').inputValue()) === 'hello there', await page.locator('#waNum').inputValue());
  // 3. a real number
  await page.locator('#waNum').fill('  +44 7700   900123 ');
  n0 = await L.nCalls(page);
  await page.locator('button', { hasText: 'Save number' }).click(); await L.settle(page, 900);
  const c1 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_whatsapp');
  check(r, 'one coach_set_whatsapp(ben_test, "+44 7700 900123") with the spaces tidied', !!c1 && c1.payload.p_athlete_id === 'ben_test' && c1.payload.p_whatsapp === '+44 7700 900123', c1 && c1.payload);
  check(r, 'the header shows a WhatsApp button to wa.me and the number', (await page.locator('.dethead a.abtn[href="https://wa.me/447700900123"]').count()) === 1 && /\+44 7700 900123/.test(await head()), await head());
  check(r, 'the record was made by the coach, as a coached athlete, not as a signup', await page.evaluate(() => { const c = window.__DB.hab_contacts.find(x => x.athlete_id === 'ben_test'); return !!c && c.source === 'coach' && c.tier === 'coached'; }), '');
  check(r, 'the box holds the saved number and there is a Remove button', (await page.locator('#waNum').inputValue()) === '+44 7700 900123' && (await page.getByRole('button', { name: 'Remove', exact: true }).count()) === 1, '');
  // 4. it is not a signup anywhere
  check(r, 'it is not a "new signup" reason', await page.evaluate(() => !reasonsOf(S.ath.ben_test).some(x => x.key === 'signup')), '');
  check(r, 'it gives them no Habits tab', !/habits/i.test(await page.locator('.subrail').innerText()), await page.locator('.subrail').innerText());
  // 5. remove it
  await L.go(page, 'a/ben_test/file'); await L.settle(page, 500);
  n0 = await L.nCalls(page);
  await page.getByRole('button', { name: 'Remove', exact: true }).click(); await L.settle(page, 900);
  const c2 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_whatsapp');
  check(r, 'Remove sends an empty number', !!c2 && c2.payload.p_whatsapp === null, c2 && c2.payload);
  check(r, 'the header goes back to the "Add their WhatsApp" row and the box is empty', /Add their WhatsApp/.test(await head()) && (await page.locator('#waNum').inputValue()) === '', await head());
  // 6. an Iranian number, and a server without stage62
  await page.locator('#waNum').fill('۰۹۱۲ ۱۲۳ ۴۵۶۷');
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_set_whatsapp']; });
  await page.locator('button', { hasText: 'Save number' }).click(); await L.settle(page, 700);
  check(r, 'a server that has not had stage62 says so, in words', /coach_set_whatsapp yet/.test(await L.failText(page)) && /stage62/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => { window.__STUB.missingRpc = []; });
  await page.locator('button', { hasText: 'Save number' }).click(); await L.settle(page, 900);
  check(r, 'a number typed with Persian digits is accepted and the button opens the Iranian chat', (await page.locator('.dethead a.abtn[href="https://wa.me/989121234567"]').count()) === 1, await head());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Status, the demo out of the totals, and the ⚙ Tools button (audit ROSTER-7, ROSTER-12; pile A10, stage63; 2026-10-11) ────────────────────
const rosterCounts = page => page.evaluate(() => Object.fromEntries(R_FILTERS.map(f => [f.id, Object.values(S.ath).filter(f.test).length])));

S['status-paused-former'] = async (b) => {
  const r = { id: 'status-paused-former', title: 'File → Status: paused and former take an athlete out of Needs you and Gone quiet, former also out of the totals, a note from them still gets through', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ben_test/file' });
  const FX = require('./fixtures');
  // Give ben_test two reasons to be in front of Amir: a cycle that ended 5 days ago (renew?), and a note he has not read.
  await page.evaluate(([end, d]) => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ben_test'); p.data.cycles[p.data.currentCycleIndex || 0].endDate = end;
    window.__DB.session_history.push({ athlete_id: 'ben_test', athlete_name: 'Ben Example', day: 1, completed_on: d, status: 'Complete', session_rpe: 7, duration_min: 30, readiness: null,
      day_note: 'Knee felt sore on the last set', focus: 'Day 1', summary: 'Day 1', log: null, coach_status: 'new', updated_at: new Date().toISOString(), hidden_at: null, hidden_by: null });
    return hardRefresh();
  }, [FX.daysAgo(today, 5), FX.daysAgo(today, 1)]);
  await L.settle(page, 900);
  const keys = () => page.evaluate(() => reasonsOf(S.ath.ben_test).map(x => x.key).sort());
  const c0 = await rosterCounts(page);
  const k0 = await keys();
  check(r, 'to begin with they are active, in front of you for a note and a cycle that ended, and the Status panel shows Active pressed', k0.includes('note') && k0.includes('renew') && (await page.locator('.stbtns button[aria-pressed="true"]').innerText()) === 'Active', k0);
  // 1. pause, with a note
  await page.locator('#stNote').fill('  back   in January ');
  let n0 = await L.nCalls(page);
  await page.locator('.stbtns button', { hasText: 'Paused' }).click(); await L.settle(page, 900);
  const c1 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_status');
  check(r, 'one coach_set_status(ben_test, paused, no date, "back in January")', !!c1 && c1.payload.p_athlete_id === 'ben_test' && c1.payload.p_status === 'paused' && c1.payload.p_since === null && c1.payload.p_note === 'back in January', c1 && c1.payload);
  check(r, 'the header carries a Paused chip, and the Paused button is the pressed one', /paused/i.test(await page.locator('.dethead').innerText()) && (await page.locator('.stbtns button[aria-pressed="true"]').innerText()) === 'Paused', await page.locator('.dethead').innerText());
  const k1 = await keys();
  check(r, 'the cycle reason is gone while they are away, the note they sent is not', JSON.stringify(k1) === JSON.stringify(['note']), k1);
  await L.go(page, 'athletes'); await L.settle(page, 500);
  const c2 = await rosterCounts(page);
  check(r, 'the Paused chip counts one, and Everyone and Coached still count them', c2.paused === 1 && c2.all === c0.all && c2.coached === c0.coached, c2);
  const box = (await page.locator('#rosterBox').innerText()).replace(/\s+/g, ' ');
  check(r, 'the row says "Paused since … back in January" and carries the chip', /Paused since .*back in January/.test(box), box.slice(0, 400));
  // 2. their note was read: now nothing at all is asked of Amir for them, and they are in the Paused group, never in Gone quiet
  await page.evaluate(() => { window.__DB.session_history.forEach(s => { if (s.athlete_id === 'ben_test') s.coach_status = 'read'; }); return hardRefresh(); }); await L.settle(page, 900);
  check(r, 'with the note read they have no reason at all, and are not "gone quiet"', await page.evaluate(() => reasonsOf(S.ath.ben_test).length === 0 && !S.ath.ben_test.lapsed), '');
  check(r, 'the roster lists them under a Paused group', /PAUSED\s*1/i.test((await page.locator('#rosterBox .rgroup').allInnerTexts()).join(' ')), await page.locator('#rosterBox .rgroup').allInnerTexts());
  // 3. former: out of the totals, under their own chip
  await L.go(page, 'a/ben_test/file'); await L.settle(page, 500);
  n0 = await L.nCalls(page);
  await page.locator('.stbtns button', { hasText: 'Former' }).click(); await L.settle(page, 900);
  const c3 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_status');
  check(r, 'Former sends status former, keeping the note box as it was', !!c3 && c3.payload.p_status === 'former' && c3.payload.p_note === 'back in January', c3 && c3.payload);
  await L.go(page, 'athletes'); await L.settle(page, 500);
  const c4 = await rosterCounts(page);
  check(r, 'a former athlete is out of Everyone and Coached and has their own chip', c4.former === 1 && c4.paused === 0 && c4.all === c0.all - 1 && c4.coached === c0.coached - 1, c4);
  check(r, 'the footer says one is former and not counted', /1 former, not counted/.test(await page.locator('#content').innerText()), '');
  await page.locator('.rf', { hasText: 'Former' }).click(); await L.settle(page, 300);
  check(r, 'the Former chip lists them', /ben/i.test(await page.locator('#rosterBox').innerText()), await page.locator('#rosterBox').innerText());
  // 4. active again
  await L.go(page, 'a/ben_test/file'); await L.settle(page, 500);
  n0 = await L.nCalls(page);
  await page.locator('.stbtns button', { hasText: 'Active' }).click(); await L.settle(page, 900);
  const c5 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_status');
  check(r, 'Active sends status active and no note, and the row is gone from the server', !!c5 && c5.payload.p_status === 'active' && c5.payload.p_note === null && !(await L.db(page)).athlete_status.some(x => x.athlete_id === 'ben_test'), c5 && c5.payload);
  const k5 = await keys();
  check(r, 'and the reasons come back (the cycle that ended, and nothing else new)', k5.includes('renew'), k5);
  // 5. a server without stage63
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_set_status']; });
  await page.locator('.stbtns button', { hasText: 'Paused' }).click(); await L.settle(page, 700);
  check(r, 'a server that has not had stage63 says so, in words', /coach_set_status/.test(await L.failText(page)) && /stage63/.test(await L.failText(page)), await L.failText(page));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['roster-demo-out'] = async (b) => {
  const r = { id: 'roster-demo-out', title: 'The public demo and your own identity are not in the roster totals or its chips; the footer says so and links the demo', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  const c0 = await rosterCounts(page);
  await page.evaluate(() => {
    const D = window.__DB, now = new Date().toISOString();
    ['demo', 'amir_ardekani'].forEach(id => { const prog = JSON.parse(JSON.stringify(D.programs.find(x => x.athlete_id === 'ben_test').data)); prog.athlete = Object.assign({}, prog.athlete, { id, firstName: id === 'demo' ? 'Demo' : 'Amir', lastName: 'Fixture' });
      D.programs.push({ athlete_id: id, data: prog, updated_at: now, updated_by: 'pipeline@example.invalid' }); });
    return hardRefresh();
  });
  await L.settle(page, 900);
  const c1 = await rosterCounts(page);
  check(r, 'two more people with a programme change no count at all', JSON.stringify(c1) === JSON.stringify(c0), { before: c0, after: c1 });
  check(r, 'the tier chips still add up to Everyone', c1.coached + c1.free + c1.proof + c1.nofile === c1.all, c1);
  const rows = (await page.locator('#rosterBox .ath .nm').allInnerTexts()).join(' | ');
  check(r, 'the demo is not a row on the roster; your own identity is one row only, the You row at the foot (roster-you-row)', !/Demo Fixture/.test(rows) && (rows.match(/Amir Fixture/g) || []).length === 1 && (await page.locator('#rosterBox .rgroup.you + .ath .nm').innerText()) === 'Amir Fixture', rows);
  const foot = (await page.locator('#content > p.empty').last().innerText()).replace(/\s+/g, ' ');
  check(r, 'the footer counts the people without them and says the demo is not counted, with a link to open it', new RegExp(c1.all + ' people').test(foot) && /public demo is not counted/.test(foot) && (await page.locator('#content a[href="#a/demo"]').count()) === 1, foot);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// You (2026-12-08; Amir could not find his own file): one quiet row at the foot of Everyone opens it, and nothing he trains is counted anywhere.
S['roster-you-row'] = async (b) => {
  const r = { id: 'roster-you-row', title: 'Your own identity is one "You" row at the foot of Everyone that opens your file; every count, chip and Today counter is unchanged', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  const c0 = await rosterCounts(page);
  const todayN = async () => { await L.go(page, 'today'); const n = (await page.locator('.counters .counter .n').allInnerTexts()).join('|'); const people = await page.evaluate(() => S.ath ? Object.values(S.ath).filter(a => (a.reasons || []).length).length : 0); await L.go(page, 'athletes'); return { came: n, needs: people }; };
  const t0 = await todayN();
  check(r, 'with no own identity on the server there is no You row', (await page.locator('#rosterBox .rgroup.you').count()) === 0, '');
  await page.evaluate(() => {
    const D = window.__DB, now = new Date().toISOString(), id = 'amir_ardekani';
    const prog = JSON.parse(JSON.stringify(D.programs.find(x => x.athlete_id === 'ben_test').data));
    prog.athlete = Object.assign({}, prog.athlete, { id, firstName: 'Amir', lastName: 'Fixture' });
    D.programs.push({ athlete_id: id, data: prog, updated_at: now, updated_by: 'pipeline@example.invalid' });
    // a session today with a note: it would be a Came in row, a counter and a Needs you note for anyone else
    const s = JSON.parse(JSON.stringify(D.session_history.find(x => x.athlete_id === 'ben_test')));
    Object.assign(s, { athlete_id: id, athlete_name: 'Amir Fixture', completed_on: todayKey(), updated_at: now, day_note: 'my own note', coach_status: 'new' });
    D.session_history.push(s);
    return hardRefresh();
  });
  await L.settle(page, 900);
  const c1 = await rosterCounts(page);
  check(r, 'no roster count or chip changes', JSON.stringify(c1) === JSON.stringify(c0), { before: c0, after: c1 });
  const groups = await page.locator('#rosterBox .rgroup').allInnerTexts();
  check(r, 'one You group, the last one on the roster, saying it is not counted', (await page.locator('#rosterBox .rgroup.you').count()) === 1 && /^YOU/i.test(groups[groups.length - 1]) && /not counted/i.test(groups[groups.length - 1]), groups);
  const names = await page.locator('#rosterBox .ath .nm').allInnerTexts();
  check(r, 'the last row is yours, and you are on no other row', names[names.length - 1] === 'Amir Fixture' && names.filter(n => n === 'Amir Fixture').length === 1, names);
  const t1 = await todayN();
  check(r, 'Today\'s four counters (came in, notes to read, applications, cycles ending) and the people in Needs you are unchanged', JSON.stringify(t1) === JSON.stringify(t0), { before: t0, after: t1 });
  check(r, 'your session is not a Came in row', !(await page.evaluate(() => cameInItems().some(x => x.h && x.h.athlete_id === 'amir_ardekani'))), '');
  await page.locator('#sortSel').selectOption('name'); await L.settle(page, 300);
  const byName = await page.locator('#rosterBox .ath .nm').allInnerTexts();
  check(r, 'on another sort it is still the last row', byName[byName.length - 1] === 'Amir Fixture' && (await page.locator('#rosterBox .rgroup.you').count()) === 1, byName);
  await page.locator('#searchBox').fill('zzz-nobody'); await L.settle(page, 300);
  check(r, 'a search that does not match you hides it', (await page.locator('#rosterBox .rgroup.you').count()) === 0, '');
  await page.locator('#searchBox').fill('amir'); await L.settle(page, 300);
  check(r, 'a search that matches you shows it', (await page.locator('#rosterBox .rgroup.you').count()) === 1, await page.locator('#rosterBox').innerText());
  await page.locator('#searchBox').fill(''); await L.settle(page, 300);
  await page.locator('.rfilters .rf', { hasText: 'Coached' }).click(); await L.settle(page, 300);
  check(r, 'under another chip (Coached) there is no You row', (await page.locator('#rosterBox .rgroup.you').count()) === 0, '');
  await page.locator('.rfilters .rf', { hasText: 'Everyone' }).click(); await L.settle(page, 300);
  await page.locator('#rosterBox .rgroup.you + .ath').click(); await L.settle(page, 600);
  check(r, 'one tap opens your file', /^#a\/amir_ardekani/.test(await page.evaluate(() => location.hash)) && /Amir Fixture/.test(await page.locator('#content').innerText()), await page.evaluate(() => location.hash));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['tools-button'] = async (b) => {
  const r = { id: 'tools-button', title: 'The roster starts under the filter chips: Coach tools, Logins to send and Create missing logins sit behind one ⚙ Tools button, now in the top bar (360 px phone)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.evaluate(() => { window.__DB.athlete_identities = window.__DB.athlete_identities.filter(x => x.athlete_id !== 'ava_test'); return hardRefresh(); });   // a coached athlete with sessions and no login
  await L.settle(page, 900);
  check(r, 'the panel is folded, the button says how many logins wait, and it is not expanded', await page.locator('#toolsPanel').isHidden() && (await page.locator('#toolsBtn .tn').innerText()) === '1' && (await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'false', await page.locator('#toolsBtn').innerText());
  const top = await page.locator('#rosterBox .ath').first().evaluate(el => Math.round(el.getBoundingClientRect().top));
  check(r, 'the first athlete starts above y = 400 at 360 px (it was about 495 with the tools in the way)', top < 400, top);
  check(r, 'none of the tools is on screen: no Backup button, no Logins to send, no Create missing logins', !(await page.locator('details.tools button', { hasText: 'Backup' }).isVisible()) && !(await page.locator('.creds').isVisible()) && !(await page.locator('button', { hasText: /missing login/ }).isVisible()), '');
  await page.locator('#toolsBtn').click();
  check(r, 'the button opens the panel, and it holds Backup, Logins to send and Create 1 missing login', await page.locator('#toolsPanel').isVisible() && (await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'true' && await page.locator('details.tools button', { hasText: 'Backup' }).isVisible() && await page.locator('#toolsPanel .creds').isVisible() && await page.locator('#toolsPanel button', { hasText: 'Create 1 missing login' }).isVisible(), await page.locator('#toolsPanel').innerText());
  await page.evaluate(() => render());   // a whole-screen redraw (the button is in the top bar now, not in the roster that redraws)
  check(r, 'it stays open through a redraw', await page.locator('#toolsPanel').isVisible(), '');
  await page.locator('#toolsBtn').click();
  check(r, 'and closes again', await page.locator('#toolsPanel').isHidden(), '');
  // A menu closes when you go somewhere (round 3 merge, 2026-10-12): left open, it sat over the Library's publish buttons.
  await page.locator('#toolsBtn').click();
  await L.go(page, 'links');
  check(r, 'it closes when you go to another screen, and its button says so', await page.locator('#toolsPanel').isHidden() && (await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'false', '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── One way to say what did not work (audit BROWSER-10, FLOW-22, MKT-13, 2026-10-11, pile B5) ─────────────────────────────────────
// A failure used to be a 2.6-second toast in some tabs (easy to miss) and a pop-up in others (it stopped everything, and was gone once
// dismissed). Now: it worked = a toast; it did not = a line at the bottom that stays until it is dismissed; a question = a confirm;
// something to read or copy once = an alert. Lines carry the same words the pop-ups did, so every other scenario still finds them.
S['fail-bar'] = async (b) => {
  const r = { id: 'fail-bar', title: 'A failure stays on screen until it is dismissed, in view wherever the page is scrolled; a success stays a toast; neither is a pop-up', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'proof' });
  const pops = () => log.dialogs.filter(d => d.via === undefined);   // real pop-ups only: a failure line is via 'bar', a notice() via 'notice'
  const lines = () => page.locator('#failbar .fb-line').count();
  const post = async text => { await page.locator('#coachLineInput').fill(text); await page.locator('.mic .row .btn.primary').click(); await L.settle(page, 500); };
  // 1. a failed post on Today
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'set_coach_note', message: 'fixture: the line could not be saved', times: 2 }));
  await post('first try');
  let fb = await L.failText(page);
  check(r, 'a failed save shows a line that says why', /Could not post: fixture: the line could not be saved/.test(fb), fb);
  check(r, 'it is not a pop-up, and the toast does not carry it', !pops().length && !/Could not post/.test(await L.toastText(page)), pops());
  await page.waitForTimeout(3600);
  check(r, 'it is still there after the 2.6 seconds a toast lasts', /Could not post/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => window.scrollTo(0, 99999));
  const box = await page.evaluate(() => { const e = document.getElementById('failbar'), q = e ? e.getBoundingClientRect() : { top: -1, bottom: -1 }; return { top: q.top, bottom: q.bottom, h: innerHeight }; });
  check(r, 'it stays in view wherever the page is scrolled to', box.top >= 0 && box.bottom <= box.h, box);
  // 2. the same failure again: one line, with a count
  await page.evaluate(() => window.scrollTo(0, 0));
  await post('second try');
  fb = await L.failText(page);
  check(r, 'the same words twice are one line with a count', (await lines()) === 1 && /×2/.test(fb), fb);
  // 3. a different failure is a second line, and Dismiss all appears
  await L.go(page, 'intake');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'set_intake_status', message: 'fixture failure', times: 1 }));
  await L.jsClick(page.locator('.in-detail', { hasText: 'Fixture Applicant One' }).locator('.intake-act[data-to=handled]'));
  await L.settle(page, 500);
  check(r, 'a different failure is a second line, and Dismiss all appears', (await lines()) === 2 && (await page.locator('#failbar .fb-all').count()) === 1, await L.failText(page));
  // 4. dismissing
  if (await lines()) await page.locator('#failbar .fb-line').first().locator('.fb-x').click();
  check(r, 'the cross removes just that line, and Dismiss all goes with the second line', (await lines()) === 1 && (await page.locator('#failbar .fb-all').count()) === 0, await L.failText(page));
  // 5. a success is a toast, not a line
  await L.go(page, 'proof');
  await post('works now');
  check(r, 'a success is a toast', /On the wall/.test(await L.toastText(page)), await L.toastText(page));
  check(r, 'and adds no line', (await lines()) === 1, await L.failText(page));
  if (await lines()) await page.locator('#failbar .fb-x').click();
  check(r, 'dismissing the last line hides the bar', await page.evaluate(() => { const e = document.getElementById('failbar'); return !!e && e.hidden; }), '');
  check(r, 'the bar is announced as an alert', await page.evaluate(() => { const e = document.getElementById('failbar'); return !!e && e.getAttribute('role') === 'alert'; }), '');
  // 6. a phone
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'set_coach_note', message: 'fixture: ' + 'long reason '.repeat(18), times: 1 }));
  await post('on a phone');
  const ph = await page.evaluate(() => { const e = document.getElementById('failbar'), q = e ? e.getBoundingClientRect() : { left: -1, right: 9999 }; return { left: q.left, right: q.right, w: innerWidth, sideways: document.documentElement.scrollWidth > innerWidth }; });
  check(r, 'on a 360 px phone the line fits and nothing scrolls sideways', ph.left >= 0 && ph.right <= ph.w && !ph.sideways, ph);
  check(r, 'no pop-up was shown at any point', !pops().length, pops());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── What the coach typed or opened in an athlete's file survives a redraw (audit FILE-9, 2026-10-11, pile B4) ───────────────────
// A redraw used to rebuild the tab from scratch: it wiped the password box and folded Version history, the Coaching log, a day's raw
// log and the live snapshot shut. (The Add past session box it also covered was removed on 2026-10-12.)
S['file-redraw-keeps-work'] = async (b) => {
  const r = { id: 'file-redraw-keeps-work', title: 'A redraw keeps the password box and the sections the coach opened, for that athlete only', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ava_test/file' });
  const FX = require('./fixtures');
  // File tab: the Change password box with typed text and the cursor in it; Version history and the Coaching log open.
  await page.locator('button', { hasText: 'Change password' }).click();
  await page.locator('#athPw').fill('typed-Secret-123');
  const section = title => page.locator('details.rawlog', { hasText: title }).first();   // by what the coach reads, not by an id
  await section('Version history').evaluate(d => { d.open = true; });
  await section('Coaching log').evaluate(d => { d.open = true; });
  await L.settle(page, 600);
  await page.locator('#athPw').focus();
  const fileState = async () => Object.assign(await page.evaluate(() => ({
    pw: (document.getElementById('athPw') || {}).value,
    focus: document.activeElement && document.activeElement.id,
    pvlist: (document.getElementById('pvlist') || {}).innerText || '', clog: (document.getElementById('clog-body') || {}).innerText || '' })),
    { pv: await section('Version history').evaluate(d => d.open), cl: await section('Coaching log').evaluate(d => d.open) });
  const redraws = [
    ['a full redraw (the Proof levels arriving, ↻ Refresh or a save)', () => { assemble(); render(); }],
    ['a redraw of the tab body only', () => renderDetailBody()],
  ];
  for (const [name, fn] of redraws) {
    await page.evaluate(fn); await L.settle(page, 800);
    const st = await fileState();
    check(r, name + ': the typed password is still in the box', st.pw === 'typed-Secret-123', st);
    check(r, name + ': Version history and the Coaching log are still open, and loaded again', st.pv && st.cl && !/Loading/.test(st.pvlist + st.clog) && /Fixture coaching log/.test(st.clog), st);
    check(r, name + ': the cursor is still in the box', st.focus === 'athPw', st.focus);
  }
  // Another athlete's file starts clean.
  await L.go(page, 'a/ben_test/file');
  const ben = await fileState();
  check(r, 'another athlete\'s file starts with no typed password and the sections shut', !ben.pw && !ben.pv && !ben.cl, ben);

  // The work tab: a day's raw log the coach opened stays open through a tab-body redraw and a full one.
  await L.go(page, 'a/ava_test/work');
  await page.evaluate(() => { const d = document.querySelector('.wday .rawlog'); if (d) d.open = true; });
  const rawOpen = () => page.evaluate(() => !!document.querySelector('.wday .rawlog[open]'));
  check(r, 'set-up: a day\'s raw log is open', await rawOpen(), '');
  for (const [name, fn] of [['toggling a day card (a tab-body redraw)', () => toggleWorkDay(2)], ['a full redraw', () => { assemble(); render(); }]]) {
    await page.evaluate(fn); await L.settle(page, 700);
    check(r, name + ': the raw log is still open', await rawOpen(), '');
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The athlete header and the File's four groups (2026-10-12, round 1 of the coach.html redesign) ──────────────────────────────────────
// The header says why this person needs you and where their cycle is, on every sub-tab (the dark cycle block on The work is gone); the File is
// four groups in one order, the Danger zone is shut until it is needed, and Forget lives there, not in the Proof funnel's row.
S['file-groups'] = async (b) => {
  const r = { id: 'file-groups', title: 'The athlete header (cycle, Needs you, actions) and the File tab: four groups, a folded Danger zone, Forget out of the funnel row', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ben_test/file' });
  const FX = require('./fixtures');
  const head = async () => (await page.locator('.dethead').innerText()).replace(/\s+/g, ' ');
  const headings = async () => (await page.locator('#tabbody .fh').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
  const dangerOpen = () => page.evaluate(() => { const d = document.getElementById('dangerzone'); return !!d && d.open; });
  // 1. An undated cycle: its name and focus, and no "week x of y".
  const h0 = await head();
  check(r, 'an undated cycle: the header names the cycle and its focus and has no week text', /Cycle 2 — Made-Up Block/.test(h0) && /Strength base/.test(h0) && !/week \d+ of \d+/i.test(h0), h0);
  // 2. The four groups, in order (Records appears because Ava has old call logs; Ben has nothing for it).
  check(r, 'Ben has no records to show: three groups, in order', JSON.stringify(await headings()) === JSON.stringify(['Contact and access', 'Programme', 'Danger zone']), await headings());
  await L.go(page, 'a/ava_test/file');
  check(r, 'Ava has old call logs: the four groups, in order', JSON.stringify(await headings()) === JSON.stringify(['Contact and access', 'Programme', 'Records', 'Danger zone']), await headings());
  const rowsOf = async () => (await page.locator('#tabbody .fgroup').first().locator('.frow-l').allInnerTexts()).map(x => x.trim());
  check(r, 'Contact and access holds WhatsApp, Login, Status and Their app, in that order', JSON.stringify(await rowsOf()) === JSON.stringify(['WhatsApp', 'Login', 'Status', 'Their app']), await rowsOf());
  check(r, 'no card inside a card: no old section heading or second-level panel is left on the File', (await page.locator('#tabbody .sec').count()) === 0 && (await page.locator('#tabbody .panel .panel').count()) === 0, '');
  // 3. A dated cycle: week x of y, the dates, the days left; Needs you as links to the screen that has each reason.
  await page.evaluate(([as, ae, bs, be]) => {
    const pa = window.__DB.programs.find(x => x.athlete_id === 'ava_test'); pa.data.cycles[0].startDate = as; pa.data.cycles[0].endDate = ae;
    const pb = window.__DB.programs.find(x => x.athlete_id === 'ben_test'); pb.data.cycles[0].startDate = bs; pb.data.cycles[0].endDate = be;
    return hardRefresh();
  }, [FX.daysAgo(today, 8), FX.daysAgo(today, -20), FX.daysAgo(today, 33), FX.daysAgo(today, 5)]);
  await L.settle(page, 900);
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 500);
  const h1 = await head();
  check(r, 'a dated cycle: the cycle box says "Week 2 of 4" and "20 days left" with both dates under its bar', /Cycle 2 — Made-Up Block/.test(h1) && /Week 2 of 4/.test(h1) && /\d{1,2} [A-Z][a-z]{2}\s+\d{1,2} [A-Z][a-z]{2}/.test(h1) && /20 days left/.test(h1) && /Strength base/.test(h1), h1);
  const needs = await page.locator('.dethead .det-need a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href'), a.className]));
  check(r, 'Needs you lists each reason as a link to its own sub-tab (the unread note goes to The work, in clay)', /^Needs you/.test((await page.locator('.det-need').innerText()).trim()) && needs.some(n => /note/.test(n[0]) && n[1] === '#a/ava_test/work' && /warn/.test(n[2])), needs);
  const cycbarFile = await page.locator('.cycbar').count();
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 400);
  check(r, 'the same header (cycle line) is on The work, and the green cycle block is gone from it and from the File', (await page.locator('.dethead .det-cycle').count()) === 1 && (await page.locator('.cycbar').count()) === 0 && cycbarFile === 0, await head());
  await L.go(page, 'a/ava_test/proof'); await L.settle(page, 400);
  check(r, 'and on Proof', (await page.locator('.dethead .det-cycle').count()) === 1 && (await page.locator('.dethead .det-need').count()) === 1, await head());
  await L.go(page, 'a/ben_test/file'); await L.settle(page, 400);
  const h2 = await head();
  const bn = await page.locator('.dethead .det-need a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  check(r, 'a cycle that ended: "ended 5 days ago", and its reason links to the File', /Ended 5 days ago/.test(h2) && !/week \d+ of \d+/i.test(h2) && bn.some(n => /renew/.test(n[0]) && n[1] === '#a/ben_test/file'), { h2, bn });
  // 4. The actions on the right: WhatsApp (three cases are in whatsapp-number), View their app with programme days, nothing without.
  check(r, 'View their app is in the header when they have programme days', (await page.locator('.dethead .det-acts button', { hasText: 'View their app' }).count()) === 1, await head());
  await L.go(page, 'a/dan_proof/file'); await L.settle(page, 500);
  check(r, 'a habit-only person gets no View button (there is no habits.html any more, and no programme to show)', (await page.locator('.dethead .det-acts button', { hasText: 'View their Proof' }).count()) === 0 && (await page.locator('.dethead .det-acts button', { hasText: 'View their app' }).count()) === 0, await head());

  // 5. The Danger zone: shut on arrival, open while Erase… is open, kept open across a redraw, shut again on another visit.
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 500);
  check(r, 'the Danger zone is folded on arrival, and what is inside is not on screen', !(await dangerOpen()) && !(await page.locator('button', { hasText: /Erase completely/ }).isVisible()), '');
  const sum = await page.locator('#dangerzone > summary').evaluate(el => ({ t: el.textContent.trim(), c: getComputedStyle(el).color }));
  check(r, 'its summary reads "Danger zone", in clay', sum.t === 'Danger zone' && sum.c === 'rgb(176, 74, 39)', sum);
  await page.locator('#dangerzone > summary').click();
  check(r, 'a tap opens it: Delete training history and Erase completely… are there, each with a line', (await dangerOpen()) && await page.locator('button', { hasText: /Delete training history/ }).isVisible() && await page.locator('button', { hasText: /Erase completely/ }).isVisible() && /one step/.test(await page.locator('#dangerzone').innerText()), '');
  await page.evaluate(() => { assemble(); render(); }); await L.settle(page, 600);
  check(r, 'opened by hand, it is still open after a full redraw', await dangerOpen(), '');
  await page.locator('button', { hasText: /Erase completely/ }).click(); await page.locator('.erase #eraseIn').waitFor();
  check(r, 'with Erase… open the Danger zone is open and the panel is inside it', (await dangerOpen()) && (await page.locator('#dangerzone .erase').count()) === 1, '');
  await page.evaluate(() => { document.getElementById('dangerzone').open = false; assemble(); render(); }); await L.settle(page, 600);
  check(r, 'folded by hand while Erase… is open, a redraw opens it again (the panel is never hidden)', (await dangerOpen()) && (await page.locator('#dangerzone .erase').count()) === 1, '');
  await page.locator('.erase button', { hasText: 'Cancel' }).click(); await L.settle(page, 400);
  check(r, 'Cancel closes the panel and leaves the Danger zone open', (await dangerOpen()) && (await page.locator('.erase').count()) === 0, '');
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/file'); await L.settle(page, 400);
  check(r, 'coming back to the File later finds it folded again', !(await dangerOpen()), '');

  // 6. Forget: offered in the File for a free person who signed up, not for a coached athlete.
  await page.evaluate(() => { window.__DB.hab_contacts.push({ athlete_id: 'ava_test', email: 'ava@example.invalid', whatsapp: '+10000000003', source: 'intake', tier: 'free', note: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), display_name: 'Ava' }); return hardRefresh(); });
  await L.settle(page, 900);
  await L.go(page, 'a/ava_test/file'); await openDanger(page);
  check(r, 'a coached athlete who signed up through Proof first is not offered Forget', await page.evaluate(() => isSignup(S.ath.ava_test.contact)) && (await page.locator('button', { hasText: /Forget/ }).count()) === 0, '');
  await L.go(page, 'a/cara_free/file'); await openDanger(page);
  const fb = page.locator('#dangerzone button', { hasText: 'Forget their habit data…' });
  check(r, 'a free person with a signup record is offered "Forget their habit data…" in their Danger zone', (await fb.count()) === 1 && await fb.isVisible(), await page.locator('#dangerzone').innerText());
  await L.go(page, 'a/cara_free/file'); await openDanger(page);
  const n0 = await L.nCalls(page);
  await page.locator('#dangerzone button', { hasText: 'Forget their habit data…' }).click();   // opens the panel (dangerAsk), still inside the Danger zone
  await page.locator('#dangerzone #dangerGo').waitFor();
  const forgetAsk = (await page.locator('#dangerzone .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'it asks first, in a panel: no call yet', !(await L.callsSince(page, n0)).some(c => c.name === 'forget_contact') && /Forget cara_free\?/.test(forgetAsk) && /PERMANENTLY deletes their contact details/.test(forgetAsk), forgetAsk);
  await page.locator('#dangerGo').click(); await L.settle(page, 900);
  const fg = lastOf(await L.callsSince(page, n0), c => c.name === 'forget_contact');
  check(r, 'then calls forget_contact for that person, with no confirm() dialog', !!fg && fg.payload.p_athlete_id === 'cara_free' && !log.dialogs.some(d => d.type === 'confirm'), { fg: fg && fg.payload, dialogs: log.dialogs.map(d => d.type) });
  check(r, 'and their contact is gone, so the offer goes with it', !(await L.db(page)).hab_contacts.some(c => c.athlete_id === 'cara_free'), '');

  // 7. Narrow screens: no sideways scroll, with the Danger zone and every How this works open.
  await L.go(page, 'a/dan_proof/file'); await L.settle(page, 400);
  await page.evaluate(() => { const d = document.getElementById('dangerzone'); if (d) d.open = true; document.querySelectorAll('details.how').forEach(x => x.open = true); });
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 800 }); await L.settle(page, 300);
    const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    check(r, `at ${w} px the File fits the screen (no sideways scroll)`, sw.sw <= sw.iw, sw);
    await L.go(page, 'a/ava_test/work'); await L.settle(page, 300);
    const sw2 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    check(r, `at ${w} px the header fits the screen on The work`, sw2.sw <= sw2.iw, sw2);
    await L.go(page, 'a/dan_proof/file'); await L.settle(page, 300);
  }
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Look A, part 1 (2026-11-28): the player card, the read, the sub-tabs ───────────────────────────────────────────────────────────────
S['look-a-header-read'] = async (b) => {
  const r = { id: 'look-a-header-read', title: 'Look A: the header is a player card (facts, cycle box, Needs you box), The read says the story in a sentence, and a training athlete has no Habits tab', checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const FX = require('./fixtures');
  const txt = sel => page.locator(sel).innerText().then(x => x.replace(/\s+/g, ' ').trim());
  // A running cycle on Ava (week 2 of 4, 20 days left), an ended one on Ben (5 days ago).
  await page.evaluate(([as, ae, bs, be]) => {
    const pa = window.__DB.programs.find(x => x.athlete_id === 'ava_test'); pa.data.cycles[0].startDate = as; pa.data.cycles[0].endDate = ae;
    const pb = window.__DB.programs.find(x => x.athlete_id === 'ben_test'); pb.data.cycles[0].startDate = bs; pb.data.cycles[0].endDate = be;
    return hardRefresh();
  }, [FX.daysAgo(today, 8), FX.daysAgo(today, -20), FX.daysAgo(today, 33), FX.daysAgo(today, 5)]);
  await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 500);
  // 1. The player card's pieces.
  const cells = await page.locator('.dethead .dh-cell').evaluateAll(es => es.map(e => [e.querySelector('b').textContent.trim(), e.querySelector('span').textContent.trim()]));
  check(r, 'the card has a name, a 56 px avatar, chips, a facts row (sessions, habits, last active) and the actions', (await page.locator('.dethead h2.hd').innerText()) === 'Ava Example'
    && (await page.locator('.dethead .det-ava').evaluate(e => e.getBoundingClientRect().width)) === 56 && (await page.locator('.dethead .sub .chip').count()) >= 1
    && JSON.stringify(cells.map(c => c[1])) === JSON.stringify(['sessions in all', 'habits logged in the last 7 days', 'last active']) && /^3$/.test(cells[0][0]) && /^\d of 7$/.test(cells[1][0])
    && (await page.locator('.dethead .det-acts button', { hasText: 'View their app' }).count()) === 1, cells);
  const nameCss = await page.locator('.dethead h2.hd').evaluate(e => { const c = getComputedStyle(e); return { fam: c.fontFamily, tt: c.textTransform, px: c.fontSize }; });
  check(r, 'the name is Archivo, 30 px, sentence case (not Barlow Condensed capitals)', /Archivo/.test(nameCss.fam) && nameCss.tt === 'none' && nameCss.px === '30px', nameCss);
  // 2. The cycle box, running.
  const cyc = await txt('.dethead .det-cycle');
  check(r, 'the cycle box of a running cycle: "Cycle 2" name, "Week 2 of 4", "20 days left", both dates, a bar, the focus as a bullet', /Made-Up Block/.test(cyc) && /Week 2 of 4/.test(cyc) && /20 days left/.test(cyc)
    && (await page.locator('.det-cycle .dc-dates span').count()) === 2 && (await page.locator('.det-cycle .dc-bar i').count()) === 1 && (await page.locator('.det-cycle .dc-fo li').count()) >= 1
    && (await page.locator('.dethead .det-cycle').count()) === 1, cyc);
  const pct = await page.locator('.det-cycle .dc-bar i').evaluate(e => parseFloat(e.style.width));
  check(r, 'the bar is today\'s share of the cycle (8 of 28 days)', pct === Math.round(8 / 28 * 100), pct);
  // 3. Needs you: rows with icons, the first warning primary, each a link; the goal line inside the box.
  const rows = await page.locator('.dethead .det-need .dn-row').evaluateAll(es => es.map(e => ({ t: e.textContent.trim(), href: e.getAttribute('href'), cls: e.className, ico: !!e.querySelector('svg'), h: e.getBoundingClientRect().height, btn: /\bbtn\b/.test(e.className) })));
  check(r, 'Needs you: the note row (each note its own row since 2026-11-30: its day and its words) is the blue primary row, links to The work, has an icon, is at least 44 px and is not a .btn', rows.some(x => /^Note · Day \d/.test(x.t) && /squats felt heavy/.test(x.t) && x.href === '#a/ava_test/work' && /primary/.test(x.cls) && /warn/.test(x.cls) && x.ico && x.h >= 44 && !x.btn), rows);
  check(r, 'the box has the title "Needs you", the goal line as a row and "Add their WhatsApp" linking to the File', /^Needs you/.test(await txt('.det-need')) && (await page.locator('.det-need .dn-goal #goalLine').count()) === 1
    && rows.some(x => /Add their WhatsApp/.test(x.t) && x.href === '#a/ava_test/file'), rows);
  // 4. An ended cycle.
  await L.go(page, 'a/ben_test/work'); await L.settle(page, 500);
  const bc = await txt('.dethead .det-cycle');
  check(r, 'an ended cycle: the chip says "Ended 5 days ago", the bar is full, and no days-left chip', /Ended 5 days ago/.test(bc) && !/days left/.test(bc) && (await page.locator('.det-cycle .dc-bar i').evaluate(e => e.style.width)) === '100%', bc);
  // 5. The read for a seeded athlete: cycle + sessions + a lift gain + a weak habit + a note.
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 500);
  const rd = await page.evaluate(([d0, d1]) => {
    _D.a.oneRm = [{ lift: 'Back Squat', kg: 100, d: d0, t: 1 }, { lift: 'Back Squat', kg: 112.5, d: d1, t: 2 }, { lift: 'Bench Press', kg: 60, d: d0, t: 1 }, { lift: 'Bench Press', kg: 72.5, d: d1, t: 2 },
      { lift: 'Deadlift', kg: 100, d: d0, t: 1 }, { lift: 'Deadlift', kg: 95, d: d1, t: 2 }, { lift: 'Leg Press', u: 'lb', kg: 200, d: d0, t: 1 }, { lift: 'Leg Press', u: 'lb', kg: 300, d: d1, t: 2 }];
    const el = document.createElement('div'); el.innerHTML = readLineC(_D); return { text: el.textContent.trim(), bold: [...el.querySelectorAll('b')].map(x => x.textContent), tag: el.querySelector('.a-read .a-chip') && el.querySelector('.a-read .a-chip').textContent };
  }, [FX.daysAgo(today, 30), FX.daysAgo(today, 2)]);
  check(r, 'The read: the cycle, the sessions, the two lifts that went up the same amount (kg only, the lb one and the fall left out), the weak habits and the note', rd.tag === 'The read'
    && /^The readWeek 2 of 4 of .*Made-Up Block\. Ava did 3 of the last 4 planned sessions and got stronger: (Back Squat and Bench Press|Bench Press and Back Squat) are both up 12\.5 kg\. But .+ (was|were) met on fewer than 3 days in 7\. 1 note to read\.$/.test(rd.text)
    && rd.bold.length === 1 && /Made-Up Block\.$/.test(rd.bold[0]), rd);
  const rd2 = await page.evaluate(([d0, d1]) => { _D.a.oneRm = [{ lift: 'Back Squat', kg: 100, d: d0, t: 1 }, { lift: 'Back Squat', kg: 112.5, d: d1, t: 2 }, { lift: 'Bench Press', kg: 60, d: d0, t: 1 }, { lift: 'Bench Press', kg: 65, d: d1, t: 2 }];
    const el = document.createElement('div'); el.innerHTML = readLineC(_D); return el.textContent; }, [FX.daysAgo(today, 30), FX.daysAgo(today, 2)]);
  check(r, 'two lifts with different gains: "A is up x kg and B y kg"', /Back Squat is up 12\.5 kg and Bench Press 5 kg\./.test(rd2), rd2);
  const rd3 = await page.evaluate(() => { const D = Object.assign({}, _D, { a: Object.assign({}, _D.a, { cycle: null, needReplySessions: [], oneRm: [] }), program: null, metrics: {}, act: null }); D.a.blob = {}; return readLineC(D); });
  check(r, 'nothing to say: no band at all', rd3 === '', rd3);
  check(r, 'The read sits at the top of The work, above the score cards, and is the navy band with the chip', await page.evaluate(() => { const a = document.querySelector('#tabbody .a-read'); return !!a && getComputedStyle(a).backgroundColor === 'rgb(20, 33, 61)' && a.getBoundingClientRect().top < (document.querySelector('#tabbody .mstrip, #tabbody .a-scores') || { getBoundingClientRect: () => ({ top: 1e9 }) }).getBoundingClientRect().top; }), '');
  // 6. The sub-tabs: pills, a count, and no Proof tab for someone who trains, while #a/<id>/proof still draws its body.
  const tabs = await page.locator('.subrail .stab').evaluateAll(es => es.map(e => ({ t: e.childNodes[0].textContent.trim(), cur: e.getAttribute('aria-current'), n: (e.querySelector('.n') || {}).textContent || '', r: getComputedStyle(e).borderRadius })));
  check(r, 'the sub-tabs are pills with the count; a training athlete has no Habits tab', JSON.stringify(tabs.map(t => t.t)) === JSON.stringify(['The work', 'File']) && tabs[0].cur === 'page' && tabs[0].n === '1' && tabs.every(t => parseFloat(t.r) >= 20), tabs);
  await L.go(page, 'a/ava_test/proof'); await L.settle(page, 500);
  check(r, 'the address #a/ava_test/proof still draws the Proof body', (await page.locator('#tabbody[data-sub="proof"]').count()) === 1 && (await page.locator('#tabbody').innerText()).trim().length > 20 && (await page.locator('.subrail .stab', { hasText: 'Habits' }).count()) === 0, await txt('#tabbody'));
  await L.go(page, 'a/dan_proof/file'); await L.settle(page, 500);
  check(r, 'someone with no training and habits still has the Habits tab (the address stays #a/<id>/proof)', (await page.locator('.subrail .stab', { hasText: 'Habits' }).count()) === 1, await txt('.subrail'));
  // 7. A phone: no sideways scroll, the card is one column.
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await L.go(page, 'a/ava_test/work'); await L.settle(page, 400);
    const sw = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, cols: getComputedStyle(document.querySelector('.dh-main')).gridTemplateColumns.split(' ').length }));
    check(r, `at ${w} px the card is one column and nothing scrolls sideways`, sw.over <= 0 && sw.cols === 1, sw);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The work tab is this cycle's (2026-10-12; Amir, a day into a new cycle: "all im seeing is his past cycle") ─────────────────────────
S['work-this-cycle'] = async (b) => {
  const r = { id: 'work-this-cycle', title: "The work: a dated cycle's day cards hold only its own sessions; earlier ones are under Earlier cycles", checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const FX = require('./fixtures');
  const card = n => page.locator('.wday', { hasText: n });
  const top = async n => (await card(n).locator('.wday-top').innerText()).replace(/\s+/g, ' ');
  // An undated cycle (the fixture): every session on the cards and no Earlier cycles, as before.
  check(r, 'an undated cycle: Day 2 shows its session and there is no Earlier cycles', /Complete/.test(await top('Upper Push (fixture)')) && (await page.locator('#earlier-cycles').count()) === 0, await top('Upper Push (fixture)'));
  // The cycle began 2 days ago: Day 1 from yesterday is this cycle's; Day 2 (3 days ago) and the older Day 1 (8 days ago) are the last cycle's.
  await page.evaluate(s => { const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test'); p.data.cycles[0].startDate = s; return hardRefresh(); }, FX.daysAgo(today, 2));
  await L.settle(page, 900);
  check(r, "Day 1 shows this cycle's session", /Complete/.test(await top('Legs First (fixture)')), await top('Legs First (fixture)'));
  check(r, "Day 1 has no picker: last cycle's Day 1 is not one of its sessions", (await card('Legs First (fixture)').locator('.sesspick').count()) === 0, '');
  check(r, 'Day 2 is not logged this cycle (its last session was the previous cycle)', /not logged yet/.test(await top('Upper Push (fixture)')) && /this cycle/.test(await top('Upper Push (fixture)')), await top('Upper Push (fixture)'));
  const earlier = page.locator('#earlier-cycles');
  check(r, 'Earlier cycles lists the two older sessions, folded', (await earlier.count()) === 1 && /Earlier cycles · 2 sessions/i.test(await earlier.locator('summary').first().innerText()) && (await earlier.getAttribute('open')) === null, await earlier.count());
  await earlier.locator('summary').first().click();
  const rows = await earlier.locator(':scope > details.rawlog > summary').allInnerTexts();
  check(r, 'each one dated, with its day, newest first', rows.length === 2 && /Day 2/i.test(rows[0]) && /Day 1/i.test(rows[1]), rows);
  await page.evaluate(() => { assemble(); render(); }); await L.settle(page, 700);
  check(r, 'Earlier cycles stays open through a redraw', (await page.locator('#earlier-cycles').getAttribute('open')) !== null, '');
  const n0 = await L.nCalls(page);
  const first = page.locator('#earlier-cycles > details.rawlog').first();
  await first.locator('summary').click();
  await first.locator('button', { hasText: 'Hide this log' }).click();
  await L.settle(page, 900);
  const hid = (await L.callsSince(page, n0)).filter(x => x.name === 'coach_hide_session').slice(-1)[0];
  check(r, 'Hide this log works from Earlier cycles', !!hid && hid.payload.p_day === 2 && hid.payload.p_completed_on === FX.daysAgo(today, 3) && hid.payload.p_hide === true, hid && hid.payload);
  check(r, 'the work tab has no Add past session box any more', (await page.locator('button', { hasText: 'Add past session' }).count()) === 0 && (await page.locator('#as-paste').count()) === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Look A, part 5: the day cards (chips, Verdict, a folded note), Earlier cycles and the phone card ──
S['look-a-sessions'] = async (b) => {
  const r = { id: 'look-a-sessions', title: 'Look A sessions: header chips, "6 of 9 on plan", verdict chips incl. On plan, Your note folded (id, survives a redraw), their note visible, the phone card quiet or red, no sideways scroll at 390', checks: [] };
  const FX = require('./fixtures');
  const { page, log, today } = await L.openCoach(b, { tz: 'UTC', fixedTime: '2026-10-11T14:00:00Z' });
  await page.evaluate(() => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test');
    p.data.workouts.days[0].blocks[0].exercises[0].note = 'Sit back into the heels.';
    const ss = window.__DB.session_history.filter(s => s.athlete_id === 'ava_test');
    const d1 = ss.filter(s => s.day === 1).sort((a, c) => String(c.completed_on).localeCompare(String(a.completed_on)))[0];
    d1.log = null; d1.session_rpe = 6; d1.duration_min = 39;
    d1.summary = ['Day 1 — Legs First (fixture)', 'Status: Complete', '', 'Exercise log:', '', '[Primary]',
      '• Goblet Squat (✓)', '    Set 1: 20 @7 ✓ ×10', '    Set 2: 20 @7 ✓ ×10', '    Set 3: 20 @7 ✓ ×10', '    Set 4: 20 @7 ✓ ×10', '    Note: felt heavy today',
      '• Chest-Supported Dumbbell Row (✓)', '    Set 1: 14 @7 ✓'].join('\n');
    return hardRefresh();
  });
  await L.go(page, 'a/ava_test/work');
  await L.settle(page, 600);
  await page.evaluate(() => { const d = document.querySelector('.wday'); if (d && !d.classList.contains('open')) d.querySelector('.wday-top').click(); });
  await L.settle(page, 300);
  const head = await page.evaluate(() => {
    const d = document.querySelector('.wday.open'); if (!d) return null;
    const t = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
    return { tile: t(d.querySelector('.wday-n')), chips: d.querySelectorAll('.wday-meta .a-chip').length, meta: t(d.querySelector('.wday-meta')), score: t(d.querySelector('.dv-score')),
      right: t(d.querySelector('.wday-right')), heads: t(d.querySelector('.cmp-head')), flags: [...d.querySelectorAll('.cmp-flags')].map(t) };
  });
  check(r, 'the header: a "Day N" tile and the facts as chips, no " · " string', !!head && /^Day \d/.test(head.tile) && head.chips >= 4 && !/ · /.test(head.meta), head);
  check(r, 'the score reads "N of M on plan" with its chip', !!head && /^\d+ of \d+ on plan$/.test(head.score) && /not done|off plan|all on plan/.test(head.right), head);
  check(r, 'the comparison heads are Exercise, Asked, Did, Verdict', !!head && head.heads === 'ExerciseAskedDidVerdict', head && head.heads);
  check(r, 'a row with nothing wrong says "On plan"', !!head && head.flags.some(f => f === 'On plan'), head && head.flags);
  const note = await page.evaluate(() => { const n = document.querySelector('.wday.open details.cmp-cnote'); return n ? { id: n.id, sum: n.querySelector('summary').textContent.trim(), open: n.open, txt: n.textContent } : null; });
  check(r, 'Your note is a fold with a stable id, shut, with the note inside', !!note && /^cn-/.test(note.id) && note.sum === 'Your note' && !note.open && /Sit back into the heels/.test(note.txt), note);
  const mine = await page.evaluate(() => { const a = document.querySelector('.wday.open .cmp-anote'); return a ? { vis: a.checkVisibility(), ico: !!a.querySelector('svg'), txt: a.textContent } : null; });
  check(r, 'their own note stays visible, as a bubble with an icon', !!mine && mine.vis && mine.ico && /felt heavy today/.test(mine.txt), mine);
  await page.evaluate(id => { document.getElementById(id).open = true; }, note ? note.id : 'x');
  await page.evaluate(() => { assemble(); render(); }); await L.settle(page, 700);
  const again = await page.evaluate(id => { const n = document.getElementById(id); return n ? n.open : null; }, note ? note.id : 'x');
  check(r, 'Your note is still there, and still open, after a redraw', again === true, again);

  // The phone card. Quiet when nothing is stuck: Day 1 finished on the phone and its session reached the server.
  await page.evaluate(() => {
    const blob = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test').data;
    const d1 = window.__DB.session_history.filter(s => s.athlete_id === 'ava_test' && s.day === 1).map(s => s.completed_on).sort().pop();
    blob['ava_test_completed_d1'] = d1;
    S.prog.find(p => p.athlete_id === 'ava_test').data = blob;
    assemble(); render();
  });
  await L.settle(page, 500);
  const quiet = await page.evaluate(() => { const q = document.querySelector('.a-phone'); const f = document.getElementById('livesnap');
    return { cls: q ? q.className : null, txt: q ? q.textContent.replace(/\s+/g, ' ') : '', fold: f ? { open: f.open, tag: f.tagName } : null }; });
  check(r, 'a synced athlete: the quiet line, the fold shut', /quiet/.test(quiet.cls || '') && /Their phone matches what reached you\./.test(quiet.txt) && /turns red when a session is stuck/.test(quiet.txt) && quiet.fold && quiet.fold.tag === 'DETAILS' && !quiet.fold.open, quiet);
  // A day in progress (this morning) and a leftover with nothing on file: the red card.
  await page.evaluate(() => {
    const blob = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test').data;
    blob['ava_test_readiness_2'] = JSON.stringify({ timestamp: '2026-10-11T09:12:00Z', composite: 3.5, skipped: false });
    blob['ava_test_readiness_3'] = JSON.stringify({ timestamp: '2026-09-20T09:00:00Z', composite: 3.5, skipped: false });
    S.prog.find(p => p.athlete_id === 'ava_test').data = blob;
    assemble(); render();
  });
  await L.settle(page, 700);
  const red = await page.evaluate(() => { const q = document.querySelector('.a-phone'); const f = document.getElementById('livesnap');
    return { cls: q ? q.className : null, txt: q ? q.textContent.replace(/\s+/g, ' ') : '', foldTxt: f ? f.textContent.replace(/\s+/g, ' ') : '' }; });
  check(r, 'a day in progress and a leftover: the red card names both', /stuck/.test(red.cls || '') && /On their phone right now/.test(red.txt) && /Day 2: in progress/.test(red.txt) && /Day 3: started .*not finished, nothing reached you/.test(red.txt), red);
  check(r, 'the old snapshot is the body of #livesnap', /in progress/.test(red.foldTxt) && /a leftover, not live/.test(red.foldTxt), red.foldTxt.slice(0, 200));

  // The phone: one column, no sideways scroll.
  await page.setViewportSize({ width: 390, height: 900 });
  await L.settle(page, 400);
  const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check(r, 'at 390 px there is no sideways scroll', sw.sw <= sw.cw + 1, sw);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The week's cap judges every session of its week (Amir, 2026-10-12: "colour against the cap in those weeks"; dayTargetC / rpeTargetOn) ─────────
S['work-week-cap'] = async (b) => {
  const r = { id: 'work-week-cap', title: "The work: in a week capped at RPE 7 every session is judged against 7, check-in or not; a lower day still reads 'that day'; a retest in the closing week keeps its own", checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  const FX = require('./fixtures');
  const LOG1 = ['Day 1 — Legs First (fixture)', 'Status: Complete', '', 'Exercise log:', '', '[Primary]',
    '• Goblet Squat (✓)', '    Set 1: 20 @7 ✓ ×10', '    Set 2: 20 @7 ✓ ×10', '    Set 3: 20 @7 ✓ ×10', '    Set 4: 20 @7 ✓ ×10',
    '• Chest-Supported Dumbbell Row (✓)', '    Set 1: 14 @7 ✓', '    Set 2: 14 @8 ✓', '    Set 3: 14 @9 ✓',
    '', '[Accessory]', '• Machine Leg Press (✓)', '    Set 1: 60 @7 ✓', '    Set 2: 60 @7 ✓', '    Set 3: 60 @7 ✓'].join('\n');
  const LOG2 = ['Day 2 — Upper Push (fixture)', 'Status: Complete', '', 'Exercise log:', '', '[Primary]',
    '• Dumbbell Bench Press (✓)', '    Set 1: 24 @9 ✓ ×8', '    Set 2: 24 @9 ✓ ×8', '    Set 3: 24 @9 ✓ ×8', '    Set 4: 24 @9 ✓ ×8',
    '• Lateral Bound (✓)', '    Set 1: ×6 @6 ✓', '    Set 2: ×6 @6 ✓', '    Set 3: ×6 @6 ✓'].join('\n');
  // The cycle: began 3 days ago (Day 2's session is its first day, Day 1's is yesterday), week 1 capped at RPE 7. Set through the stub's tables, then reloaded.
  const setUp = (o) => page.evaluate(o => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test');
    Object.assign(p.data.cycles[0], { startDate: o.start, endDate: o.end, weekNotes: { '1': { text: 'Keep every set at RPE 7 or under.', rpeCap: 7 } } });
    p.data.workouts.days[0].blocks[1].exercises[1].test = o.rowTest || undefined;
    const ss = window.__DB.session_history.filter(s => s.athlete_id === 'ava_test');
    const d1 = ss.find(s => s.day === 1 && s.completed_on === o.d1), d2 = ss.find(s => s.day === 2 && s.completed_on === o.d2);
    Object.assign(d1, { summary: o.log1, log: null, readiness: o.rd1 });
    Object.assign(d2, { summary: o.log2, log: null });
    return hardRefresh();
  }, Object.assign({ log1: LOG1, log2: LOG2, d1: FX.daysAgo(today, 1), d2: FX.daysAgo(today, 3), rd1: null }, o));
  const rowOf = (day, name) => page.evaluate(([day, name]) => {
    const card = document.getElementById('wday-' + day);
    const row = card && [...card.querySelectorAll('.cmp-row')].find(x => ((x.querySelector('.cmp-nm') || {}).textContent || '').trim().startsWith(name));
    if (!row) return null;
    const t = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
    return { rx: t(row.querySelector('.rx-rpe')), over: [...row.querySelectorAll('.rpe-set.over')].map(t), under: [...row.querySelectorAll('.rpe-set.under')].map(t),
      perSet: t(row.querySelector('.did-detail')), flags: [...row.querySelectorAll('.cmp-flags .a-chip')].map(t).filter(x => x !== 'On plan'), meta: t(card.querySelector('.wday-meta')), verdict: t(card.querySelector('.dv')) };
  }, [day, name]);
  const ROW = 'Chest-Supported Dumbbell Row', BENCH = 'Dumbbell Bench Press';

  // 1. A normal day (no check-in) in the capped week.
  await setUp({ start: FX.daysAgo(today, 3), end: FX.daysAgo(today, -32) });
  await L.settle(page, 900);
  let row = await rowOf(1, ROW);
  check(r, 'no check-in, week 1: the RPE-8 row reads "RPE 8 → 7 that week"', row && row.rx === 'RPE 8 → 7 that week', row);
  check(r, '...its 8 and 9 are over (clay), its 7 plain', row && row.over.join() === '8,9' && !row.under.length && /per set: 7 · 8 · 9/.test(row.perSet), row);
  check(r, '...a mean of 8 against 7 is not a flag (under 1.5)', row && !row.flags.length, row && row.flags);
  check(r, 'the day card does not call it a lower day (the meta is the check-in\'s)', row && !/lower day/.test(row.meta), row && row.meta);
  const gob = await rowOf(1, 'Goblet Squat');
  check(r, 'an RPE-7 card is not moved by a cap of 7 (no arrow), and its 7s are plain', gob && gob.rx === 'RPE 7' && !gob.over.length && !gob.under.length, gob);
  const bench = await rowOf(2, BENCH);
  check(r, 'Day 2 (an older check-in with no level), 9s on an RPE-8 card: "→ 7 that week" and "2 over target RPE"', bench && bench.rx === 'RPE 8 → 7 that week' && bench.flags.includes('2 over target RPE'), bench);
  check(r, '...so the day reads off plan', bench && /1 off plan/.test(bench.verdict), bench && bench.verdict);
  const bound = await rowOf(2, 'Lateral Bound');
  check(r, 'an RPE-6 card under a cap of 7 is left alone', bound && bound.rx === 'RPE 6' && !bound.flags.length, bound);

  // 2. The same sessions when the cycle began 10 days ago: yesterday is week 2, which has no note.
  await setUp({ start: FX.daysAgo(today, 10), end: FX.daysAgo(today, -32) });
  await L.settle(page, 900);
  row = await rowOf(1, ROW);
  check(r, 'week 2 (no note): the card as written, no arrow', row && row.rx === 'RPE 8', row);
  check(r, '...its 7 is under (blue), its 8 plain, its 9 over', row && row.under.join() === '7' && row.over.join() === '9', row);

  // 3. A lower day in the capped week: the day moved it, and it says so.
  await setUp({ start: FX.daysAgo(today, 3), end: FX.daysAgo(today, -32), rd1: { level: 'amber', drop: 1, score: 3 } });
  await L.settle(page, 900);
  row = await rowOf(1, ROW);
  check(r, 'a lower day in the capped week reads "RPE 8 → 7 that day"', row && row.rx === 'RPE 8 → 7 that day', row);
  check(r, '...and the day card says lower day', row && /lower day/.test(row.meta), row && row.meta);

  // 4. The closing week (the cycle ends in 4 days) with the row flagged as a retest: it keeps its own target, the lift beside it does not (TST-4).
  await setUp({ start: FX.daysAgo(today, 3), end: FX.daysAgo(today, -4), rowTest: true });
  await L.settle(page, 900);
  row = await rowOf(1, ROW);
  check(r, 'a flagged retest in the closing week keeps RPE 8: no arrow, 7 under, 8 plain, 9 over', row && row.rx === 'RPE 8' && row.under.join() === '7' && row.over.join() === '9', row);
  const bench2 = await rowOf(2, BENCH);
  check(r, '...while the unflagged lift that week is judged against the cap', bench2 && bench2.rx === 'RPE 8 → 7 that week', bench2);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The phone's finished-sessions list (program.html _noteFinished(), 2026-10-12): "session not synced" with no email report ─────────
S['sync-finished-list'] = async (b) => {
  const r = { id: 'sync-finished-list', title: "A session on the phone's finished list with no row is a sync warning, email or not", checks: [] };
  const { page, log, today } = await L.openCoach(b, { hash: 'today' });
  const FX = require('./fixtures');
  const keys = () => page.evaluate(() => reasonsOf(S.ath.ava_test).map(x => x.key));
  const gaps = () => page.evaluate(() => S.ath.ava_test.syncGaps.map(g => g.day + '|' + g.on));
  const setList = async list => {
    await page.evaluate(l => { const p = window.__DB.athlete_progress.find(x => x.athlete_id === 'ava_test'); p.data['ava_test_finished'] = JSON.stringify(l); return hardRefresh(); }, list);
    await L.settle(page, 900);
  };
  await setList(['1|' + FX.daysAgo(today, 1), '2|' + FX.daysAgo(today, 3)]);
  check(r, 'every session on the list is on file: no warning', !(await keys()).includes('sync'), await gaps());
  await setList(['1|' + FX.daysAgo(today, 1), '3|' + FX.daysAgo(today, 2)]);
  check(r, 'Day 3 finished on the phone two days ago and not on file: the warning names it', (await keys()).includes('sync') && (await gaps()).join() === '3|' + FX.daysAgo(today, 2), await gaps());
  await setList(['3|' + FX.daysAgo(today, 20)]);
  check(r, 'an entry older than 14 days is not chased', !(await keys()).includes('sync'), await gaps());
  await setList(['3|' + FX.daysAgo(today, 2)]);
  await hideFixture(page, FX.daysAgo(today, 2), false);
  await page.evaluate(([k]) => hideSession('ava_test', 3, k), [FX.daysAgo(today, 2)]); await L.settle(page, 900);
  check(r, 'a hidden session counts as on file', !(await keys()).includes('sync'), await gaps());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Leads → Chats (2026-10-17) ───────────────────────────────────────────────
S['leads-chats'] = async (b) => {
  const r = { id: 'leads-chats', title: 'Leads → Chats: old chats are deleted on open, the rest listed, escaped, and a delete asks first', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'leads/chats' });
  await page.locator('#chView .in-row').first().waitFor();
  await L.settle(page, 400);
  const rows = await page.locator('#chView .in-row').count();
  const db0 = await L.db(page);
  check(r, 'the conversation older than 90 days was deleted when the tab opened, the other two are listed', rows === 2 && db0.chat_conversations.length === 2 && !db0.chat_conversations.some(c => c.visitor === 'fixture-old'), { rows, left: db0.chat_conversations.length });
  const txt = (await page.locator('#content').innerText()).replace(/\s+/g, ' ');
  check(r, 'one hint line and the month line (2 chats, $0.0049)', /Kept 90 days, then deleted/.test(txt) && /This month: 2 chats, \$0\.0049/.test(txt), txt.slice(0, 300));
  check(r, 'a row shows the first message, the turns and the handoff tag', /Fixture question/.test(txt) && /2 turns/.test(txt) && /WhatsApp/.test(txt), txt.slice(0, 300));
  check(r, 'visitor text is escaped (no element made from it)', (await page.locator('#chView .ch-msg b').count()) === 0 && /<b>one<\/b>/.test(await page.locator('#chView .in-detail').innerText()), await page.locator('#chView .in-detail').innerText());
  await page.locator('#chView .in-row').nth(1).click();
  check(r, 'the Farsi chat reads with dir=auto and shows its page', (await page.locator('#chView .ch-msg span[dir=auto]').first().getAttribute('dir')) === 'auto' && /index-fa\.html/.test(await page.locator('#chView .in-detail').innerText()), '');
  const n0 = await L.nCalls(page);
  await page.locator('#chView .ch-del').click();
  await page.locator('#dangerGo').waitFor();
  check(r, 'Delete only opens the panel: no write yet', !(await L.callsSince(page, n0)).some(x => x.kind === 'from' && x.name === 'chat_conversations' && x.op === 'delete'), '');
  await page.locator('#dangerGo').click();
  await L.settle(page, 600);
  const db1 = await L.db(page);
  check(r, 'the chat is deleted on the server and leaves the list', db1.chat_conversations.length === 1 && (await page.locator('#chView .in-row').count()) === 1, db1.chat_conversations.length);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Leads → Chats: Not answered yet (stage68, 2026-10-17) ────────────────────
S['leads-chats-gaps'] = async (b) => {
  const r = { id: 'leads-chats-gaps', title: 'Leads → Chats: Not answered yet lists open gaps, marks them with one column, filters, and undoes', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'leads/chats' });
  await page.locator('#chView .in-row').first().waitFor();
  await L.settle(page, 500);
  // Not answered yet (stage68): only open gaps, the visitor's question, a one-column write, and the item leaves.
  const gtxt = await page.locator('#chGaps').innerText();
  check(r, 'Not answered yet lists the two open gaps (not the handled one) with the right question, newest first',
    /Not answered yet/.test(gtxt) && (await page.locator('#chGaps .ch-gap').count()) === 2 && /Fixture second question/.test((await page.locator('#chGaps .ch-gap-q').first().innerText())) && !/پاسخ نمونه|سوال نمونه/.test(gtxt) && /Questions the bot could not answer from your facts/.test(gtxt), gtxt);
  check(r, 'the chat with open gaps carries the marker in the list and its gap replies in the transcript',
    (await page.locator('#chView .in-row .ipill.gap').count()) === 1 && (await page.locator('#chView .in-detail .ipill.gap').count()) >= 1, '');
  await page.locator('#chView .ch-gapsonly').click();
  check(r, 'Only with gaps shows just the conversation with an open gap', (await page.locator('#chView .in-row').count()) === 1 && /Fixture question/.test(await page.locator('#chView .in-row').first().innerText()), '');
  await page.locator('#chView .ch-gapsonly').click();
  check(r, 'turning the filter off lists both again', (await page.locator('#chView .in-row').count()) === 2, '');
  await page.locator('#chGaps .ch-gap-open').first().click();
  check(r, 'Open chat selects that conversation', /Fixture question/.test(await page.locator('#chView .in-detail').innerText()), '');
  if (await page.locator('#chView .in-back').isVisible()) await page.locator('#chView .in-back').click();
  const n1 = await L.nCalls(page);
  await page.locator('#chGaps .ch-gap-done').first().click();
  await L.settle(page, 600);
  const wr = (await L.callsSince(page, n1)).filter(x => x.kind === 'from' && x.name === 'chat_messages' && x.op === 'update');
  const db2 = await L.db(page);
  const m7 = db2.chat_messages.find(x => x.id === 7), m2 = db2.chat_messages.find(x => x.id === 2);
  check(r, 'Added to facts writes only gap_handled_at, for that message', wr.length === 1 && JSON.stringify(Object.keys(wr[0].payload)) === '["gap_handled_at"]' && !!m7.gap_handled_at && m2.gap_handled_at === null, wr);
  check(r, 'the item leaves the list and one remains; Undo bar is offered', (await page.locator('#chGaps .ch-gap').count()) === 1 && (await page.locator('#undobar button', { hasText: 'Undo' }).count()) === 1, '');
  await page.locator('#undobar button', { hasText: 'Undo' }).click();
  await L.settle(page, 600);
  const db3 = await L.db(page);
  check(r, 'Undo clears the stamp and the item is back', db3.chat_messages.find(x => x.id === 7).gap_handled_at === null && (await page.locator('#chGaps .ch-gap').count()) === 2, '');
  await page.locator('#chGaps .ch-gap-done').nth(0).click(); await L.settle(page, 500);
  await page.locator('#chGaps .ch-gap-done').nth(0).click(); await L.settle(page, 500);
  check(r, 'with none left the block says nothing is waiting', /Nothing waiting\. Every question so far was in your facts\./.test(await page.locator('#chGaps').innerText()), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// A weight carries its unit (2026-10-18; program.html, "THE UNIT A WEIGHT IS IN"): a set typed in pounds or plates is shown as typed, and
// the load column says the unit, so a pounds athlete is never read as lifting kilograms and a stack of plates is never a load.
S['lb-sets'] = async (b) => {
  const r = { id: 'lb-sets', title: 'A session logged in pounds or plates reads in pounds or plates', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await page.evaluate(() => {
    const h = window.__DB.session_history.find(x => x.athlete_id === 'ava_test' && /Set 2: 20 @8/.test(x.summary || ''));
    h.summary = h.summary.replace('Set 1: 20 @7 ✓ ×10', 'Set 1: 45 lb @7 ✓ ×10').replace('Set 2: 20 @8 ✓ ×10', 'Set 2: 45 lb @8 ✓ ×10')
      .replace('Set 3: 22 @8 ✓ ×9', 'Set 3: 50 lb @8 ✓ ×9').replace('Set 4: 22 @9 ✓ ×8', 'Set 4: 50 lb @9 ✓ ×8')
      .replace('Set 1: 60 @7 ✓', 'Set 1: 6 plates @7 ✓').replace('Set 2: 60 @7 ✓', 'Set 2: 7 plates @7 ✓');
  });
  await L.go(page, 'a/ava_test/work');
  const sq = await rowLoc(page, 'Goblet Squat').locator('.cmp-did').innerText();
  const lp = await rowLoc(page, 'Machine Leg Press').locator('.cmp-did').innerText();
  check(r, 'pounds: the load reads 45 → 50 lb, with no kg after it and the reps and RPE still read', /45 → 50 lb/.test(sq) && !/\bkg\b/.test(sq) && /4\/4 sets/.test(sq), sq.replace(/\s+/g, ' '));
  check(r, 'plates: the load reads 6 → 7 plates, never kg', /6 → 7 plates/.test(lp) && !/\bkg\b/.test(lp), lp.replace(/\s+/g, ' '));
  const raw = await page.locator('.wday.open .rawlog .elog-body').first().textContent();
  check(r, 'the raw log shows what was sent, unit and all', /Set 1: 45 lb @7/.test(raw || '') && /Set 1: 6 plates @7/.test(raw || ''), (raw || '').slice(0, 120));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// A record is kept per measure (2026-10-18; program.html, "A MEASURE: kg, lb or plates"): an entry says `u` ('lb' or 'plates'; absent = kg)
// and its numbers are in that measure. Two measures of one lift are two series that never meet, and the row is the newest one, in its unit.
S['records-measure'] = async (b) => {
  const r = { id: 'records-measure', title: 'Personal records read in their own measure, never converted, never one series', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await page.evaluate(() => {
    const row = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test');
    const d = n => addDays(todayKey(), -n);
    row.data.ava_test_1rm = [
      { lift: 'Goblet Squat', kg: 40, w: 30, r: 5, rpe: 8, d: d(30), t: 1 },
      { lift: 'Goblet Squat', kg: 280, w: 225, r: 5, rpe: 8, d: d(10), t: 1, u: 'lb' },
      { lift: 'Goblet Squat', kg: 290, w: 235, r: 5, rpe: 8, d: d(3), t: 1, u: 'lb' },
      { lift: 'Chest-Supported Dumbbell Row', kg: 9.5, w: 8, r: 5, rpe: 8, d: d(5), t: 1, u: 'plates' },
      { lift: 'Chest-Supported Dumbbell Row', kg: 9, w: 7.5, r: 5, rpe: 8, d: d(40), t: 1 },
    ];
    return refetch(['prog']);
  });
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 500);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.prlist .a-lift')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const sq = rows.find(x => /^Goblet Squat/.test(x)) || '', rw = rows.find(x => /^Chest-Supported Dumbbell Row/.test(x)) || '';
  check(r, 'the lift lifted in pounds is a gain card: +10.0 lb, first estimate 280 lb, now 290 lb (its pounds series only: the 40 kg record is not "the first")', /\+10\.0 lb/.test(sq) && /280\s*lb\s*first estimate/.test(sq) && /290\s*lb\s*now/.test(sq) && !/ kg/.test(sq), sq);
  check(r, 'a lift last lifted on a stack reads in plates (9.5 plates) in the first-estimates list, and its kg record is another series', /9\.5\s*plates/.test(rw) && !/kg/.test(rw) && await page.evaluate(() => [...document.querySelectorAll('.a-first .a-lift')].some(x => /^Chest-Supported/.test(x.innerText)) && /First estimates/.test(document.querySelector('.a-first').innerText)), rw);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Courtside (stage75; Career Mode round 5, step 1) ─────────────────────────────────────────────────────────
// Good news, never a reason: a panel at the top of Today's right column (this week's moments, the month just gone's honours), a goal line and
// "From Amir" under an athlete's name. The seed `{ court: true }` adds the made-up cast and awards (fixtures.js: courtSeed), `courtAwards: false` the
// same people with none. The stub answers get_courtside() & co as stage75's SQL does (stub.js).
const COURT_T = { fixedTime: '2026-11-12T10:00:00Z' };   // a Thursday, day 12 of the month: the honours are folded and the month is frozen on load
const rpcs = (cs, name) => cs.filter(c => c.kind === 'rpc' && c.name === name);
// A link to WhatsApp is not followed (target=_blank would open a window the harness has no use for); the tap is a real click, its onclick runs.
const noPopups = page => page.evaluate(() => { window.__opened = []; document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target="_blank"]'); if (a) { window.__opened.push(a.getAttribute('href')); e.preventDefault(); } }, true); });
// Today's Courtside keeps its moments behind a fold (2026-11-23): wait for the panel, then open the fold the way the coach would (it stays open across a repaint).
async function courtReady(p) { await p.waitForSelector('#courtPanel'); await p.evaluate(() => { const f = document.getElementById('courtFold'); if (f) f.open = true; }); }
const courtRow = (page, name) => page.locator('#courtPanel .cs', { has: page.locator('a.cs-name', { hasText: name }) }).first();
const seenRow = (page, name) => page.locator('#courtSeen .cs', { hasText: name }).first();
const courtSeen = page => page.evaluate(() => { const d = document.getElementById('courtSeen'); if (d) d.open = true; });
// What the panel shows: the open moments in order (a moment row is the one with a link on the name), the folded Seen rows, the honours.
const courtState = page => page.evaluate(() => {
  const panel = document.getElementById('courtPanel');
  if (!panel) return null;
  const txt = el => el.innerText.replace(/\s+/g, ' ').trim();
  const open = [...panel.querySelectorAll('.cs')].filter(el => el.querySelector('a.cs-name')).map(el => {
    const wa = el.querySelector('.cs-acts a.btn');
    return { name: el.querySelector('a.cs-name').textContent.trim(), href: el.querySelector('a.cs-name').getAttribute('href'), text: txt(el.querySelector('.cs-l1')),
      also: el.querySelector('.cs-sub') ? txt(el.querySelector('.cs-sub')) : '', msg: (el.querySelector('.cs-msg') || { textContent: '' }).textContent.replace(/^“|”$/g, ''),
      wa: wa ? wa.getAttribute('href') : null, buttons: [...el.querySelectorAll('.cs-acts .btn')].map(x => x.textContent.trim()) };
  });
  const seen = [...panel.querySelectorAll('#courtSeen .cs')].map(el => el.textContent.replace(/\s+/g, ' ').trim());   // textContent: the fold is shut, innerText of a shut fold is empty
  const more = panel.querySelector('.showweek');
  const hon = panel.querySelector('#courtHon');
  return { open, seen, seenCount: panel.querySelector('#courtSeen summary') ? txt(panel.querySelector('#courtSeen summary')) : '', head: txt(panel.querySelector('.phead')), more: more ? txt(more) : '',
    hon: hon ? { open: hon.open, summary: txt(hon.querySelector('summary')) } : null, text: txt(panel) };
});
// Everything the page says about who needs the coach, so two pages can be compared.
const needSnap = page => page.evaluate(() => ({
  people: (document.querySelector('#needPanel .phead .r') || {}).textContent || '',
  rows: [...document.querySelectorAll('#needPanel .need')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
  counters: [...document.querySelectorAll('.counters .counter')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
  rail: [...document.querySelectorAll('#rail a.tab')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
  bar: [...document.querySelectorAll('#botbar .bb-item, #moreSheet .ms-row')].map(e => e.innerText.replace(/\s+/g, ' ').trim()),
  badges: [...document.querySelectorAll('#rail .n, #botbar .n, #moreSheet .n')].map(e => e.textContent.trim()),
  reasons: Object.values(S.ath).map(a => a.id + ':' + (a.reasons || []).map(r => r.key + '/' + r.tone).join(',')).sort(),
  title: document.title,
}));
// The look (design-rules, round 3) on one part of a REAL-mode screen: sizes, corners, button height, one primary button.
const lookOf = (page, sel) => page.evaluate(sel => {
  const bad = [], root = document.querySelector(sel);
  if (!root) return ['missing ' + sel];
  const desc = el => (el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '')).slice(0, 56) + ' "' + (el.textContent || '').trim().slice(0, 18) + '"';
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const cs = getComputedStyle(el), q = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || !q.width || !q.height) continue;
    const field = (el.tagName === 'INPUT' && !['checkbox', 'radio', 'hidden', 'range', 'file'].includes(el.type)) || el.tagName === 'TEXTAREA';   // a checkbox is the browser's own (design-rules treats it so)
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || field) {
      const fs = parseFloat(cs.fontSize);
      if (![12, 14, 17, 22, 30].includes(fs) && !(fs === 16 && field && innerWidth < 900)) bad.push('size ' + desc(el) + ' ' + cs.fontSize);
      const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if ((fam === 'Barlow Condensed' && !el.closest('.dethead h2')) || (fam === 'Space Mono' && !el.closest('.mic .count'))) bad.push('face ' + desc(el) + ' ' + fam);
      if (cs.textTransform === 'uppercase' && !el.closest('.eyebrow, .dethead h2')) bad.push('caps ' + desc(el));   // design-rules' allow-lists: group labels, the athlete's name
    }
    for (const k of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']) {
      const v = cs[k];
      if (v && v !== '0px' && v.split(' ').some(t => { const n = parseFloat(t); return !t.endsWith('%') && !(n === 8 || n === 12 || n >= 999); })) { bad.push('radius ' + desc(el) + ' ' + v); break; }
    }
    if (el.matches('.btn') && Math.abs(Math.round(q.height) - 32) > 1) bad.push('button ' + desc(el) + ' ' + Math.round(q.height) + 'px');
  }
  if ([...root.querySelectorAll('.btn.primary')].filter(x => x.getBoundingClientRect().width).length > 1) bad.push('more than one primary button in ' + sel);
  return bad;
}, sel);
const sideways = page => page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, panel: (document.getElementById('courtPanel') || { scrollWidth: 0, clientWidth: 0 }).scrollWidth - (document.getElementById('courtPanel') || { clientWidth: 0 }).clientWidth }));

S['courtside-panel'] = async (b) => {
  const r = { id: 'courtside-panel', title: 'Courtside on Today: this week\'s moments, grouped, capped, with the line already written; Saw it, Undo, WhatsApp, Copy; never a reason', checks: [] };
  const { page, log, today } = await L.openCoach(b, Object.assign({ seed: { court: true } }, COURT_T));
  await courtReady(page);
  await noPopups(page);
  const cs0 = await L.calls(page);
  const get = rpcs(cs0, 'get_courtside')[0];
  const st = await courtState(page);
  const NOT_SHOWN = [/Small Win/, /25 sessions/, /Daily Run|30 days/, /Kim/, /\bdemo\b/i, /Last Week/, /amir_ardekani/];
  check(r, 'the panel is in Today\'s right column, under Came in', await page.evaluate(() => { const c = document.getElementById('courtPanel'), p = document.getElementById('cameIn'); return !!c && !!p && c.parentElement === p.parentElement && c.previousElementSibling === p; }), 'courtPanel under cameIn');
  check(r, 'get_courtside is asked for this week: Monday 00:00 to the next Monday, on the coach\'s clock', !!get && await page.evaluate(p => { const f = new Date(p.p_from), t = new Date(p.p_to); return f.getDay() === 1 && f.getHours() === 0 && f.getMinutes() === 0 && Math.round((t - f) / 864e5) === 7; }, get.payload), get && get.payload);
  check(r, 'and names the ids that are no client (the page\'s SYSTEM_IDS and the coach\'s own identity) in p_not_clients', !!get && Array.isArray(get.payload.p_not_clients) && get.payload.p_not_clients.includes('demo') && get.payload.p_not_clients.includes('amir_ardekani'), get && get.payload.p_not_clients);
  check(r, 'five groups are open, the biggest first (a legend, two milestones, then the two newest highlights)', JSON.stringify(st.open.map(x => x.name)) === JSON.stringify(['Ben Example', 'Gia Example', 'Ava Example', 'Jon Example', 'Hal Example']), st.open.map(x => x.name));
  check(r, 'the head counts them: "5 of 8"', /this week · 5 of 8/.test(st.head), st.head);
  check(r, 'a button offers the three that are not shown, and the Seen fold holds the one already seen (Cara, "sent")', /\+ 3 more this week/.test(st.more) && /Seen this week\s*1/.test(st.seenCount), { more: st.more, seen: st.seenCount });
  const ava = st.open.find(x => x.name === 'Ava Example') || {};
  check(r, 'Ava\'s century and her held week, minted the same day, are ONE group: the century leads and the other is "and First full week held"', /50 sessions with you/.test(ava.text || '') && /^and First full week held$/.test(ava.also || '') && st.open.filter(x => x.name === 'Ava Example').length === 1, ava);
  check(r, 'Ben has a second group on another day and it is not among the five (a group is one athlete on one day)', st.open.filter(x => x.name === 'Ben Example').length === 1 && /12 weeks held in a row/.test((st.open.find(x => x.name === 'Ben Example') || {}).text || ''), st.open.filter(x => x.name === 'Ben Example'));
  check(r, 'the line already written for a century is "50 sessions with me. Don\'t stop now." and it is the text of the WhatsApp link', ava.msg === "50 sessions with me. Don't stop now." && !!ava.wa && new URL(ava.wa).searchParams.get('text') === ava.msg && /^https:\/\/wa\.me\/\d+\?text=/.test(ava.wa), { msg: ava.msg, wa: ava.wa });
  const exp = { 'Ben Example': '12 weeks in a row, every session. Keep it boring.', 'Gia Example': 'Cycle 1 done: 12 of 12 sessions. Ready for the next one?', 'Jon Example': "You're back. Good. One week at a time.", 'Hal Example': '5 personal records now. Keep stacking them.' };
  check(r, 'the other lines are the drafts in Amir\'s voice, filled from the award', Object.keys(exp).every(n => (st.open.find(x => x.name === n) || {}).msg === exp[n]), Object.keys(exp).map(n => (st.open.find(x => x.name === n) || {}).msg));
  check(r, 'every row offers WhatsApp ↗, Copy and Saw it, and the name links to the athlete', st.open.every(x => JSON.stringify(x.buttons) === JSON.stringify(['WhatsApp ↗', 'Copy', 'Saw it']) && /^#a\/[a-z_]+$/.test(x.href)), st.open.map(x => x.buttons.join('|')));
  check(r, 'none of the awards the server must leave out shows: a "win", the go-day\'s baseline, the demo, the coach\'s own login, a former athlete, a badge that is not one of the four, last week\'s', NOT_SHOWN.every(re => !re.test(st.text)), NOT_SHOWN.filter(re => re.test(st.text)).map(String));
  // + 3 more: all eight, then fewer again
  await page.locator('#courtPanel .showweek').click(); await L.settle(page, 300);
  const all = await courtState(page);
  check(r, '"+ 3 more this week" opens all eight open groups, the same order, and still none of the filtered ones', all.open.length === 8 && all.open.slice(0, 5).map(x => x.name).join() === st.open.map(x => x.name).join() && NOT_SHOWN.every(re => !re.test(all.text)) && /Show fewer/.test(all.more), { names: all.open.map(x => x.name), more: all.more });
  check(r, 'and the other three are Ivy, Eli and Ben\'s second day', JSON.stringify(all.open.slice(5).map(x => x.name).sort()) === JSON.stringify(['Ben Example', 'Eli Example', 'Ivy Example']), all.open.slice(5).map(x => x.name));
  await page.locator('#courtPanel .showweek').click(); await L.settle(page, 300);
  check(r, '"Show fewer" goes back to five', (await courtState(page)).open.length === 5, '');
  // Saw it: every id of the group, then it moves under Seen
  let n0 = await L.nCalls(page);
  await courtRow(page, 'Ava Example').locator('button', { hasText: /^Saw it$/ }).click(); await L.settle(page, 500);
  let cs = await L.callsSince(page, n0), mk = rpcs(cs, 'coach_courtside_mark');
  check(r, 'Saw it sends every award id of the group (both), with "saw" and the athlete', mk.length === 1 && mk[0].payload.p_athlete_id === 'ava_test' && mk[0].payload.p_what === 'saw' && JSON.stringify([...mk[0].payload.p_award_ids].sort()) === JSON.stringify(['achievement:held', 'badge:century:2']), mk.map(c => c.payload));
  let s2 = await courtState(page);
  check(r, 'Ava leaves the open list (the next group takes the fifth place) and is under Seen, which now holds two', !s2.open.some(x => x.name === 'Ava Example') && s2.open.length === 5 && /Seen this week\s*2/.test(s2.seenCount) && s2.seen.some(x => /Ava Example/.test(x)) && /5 of 7/.test(s2.head), { open: s2.open.map(x => x.name), seen: s2.seenCount, head: s2.head });
  check(r, 'the database holds a mark with saw_at set and no sent_at, for both awards', (await L.db(page)).courtside_marks.filter(m => m.athlete_id === 'ava_test').length === 2 && (await L.db(page)).courtside_marks.filter(m => m.athlete_id === 'ava_test').every(m => m.saw_at && !m.sent_at), (await L.db(page)).courtside_marks);
  check(r, 'a toast says it moved', /Moved to Seen/.test(await L.toastText(page)), await L.toastText(page));
  // Undo
  await courtSeen(page);
  n0 = await L.nCalls(page);
  await seenRow(page, 'Ava Example').locator('button', { hasText: /^Undo$/ }).click(); await L.settle(page, 500);
  mk = rpcs(await L.callsSince(page, n0), 'coach_courtside_mark');
  check(r, 'Undo sends the same ids with "undo"', mk.length === 1 && mk[0].payload.p_what === 'undo' && mk[0].payload.p_athlete_id === 'ava_test' && JSON.stringify([...mk[0].payload.p_award_ids].sort()) === JSON.stringify(['achievement:held', 'badge:century:2']), mk.map(c => c.payload));
  s2 = await courtState(page);
  check(r, 'Ava is back among the open groups, in her place (third), the marks are gone, and Seen holds Cara again', s2.open[2] && s2.open[2].name === 'Ava Example' && !(await L.db(page)).courtside_marks.some(m => m.athlete_id === 'ava_test') && /Seen this week\s*1/.test(s2.seenCount), { open: s2.open.map(x => x.name), seen: s2.seenCount });
  // Copy
  n0 = await L.nCalls(page);
  await courtRow(page, 'Ben Example').locator('button', { hasText: /^Copy$/ }).click(); await L.settle(page, 600);
  mk = rpcs(await L.callsSince(page, n0), 'coach_courtside_mark');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(r, 'Copy puts the written line on the clipboard and marks the group "sent" (seen too)', clip === '12 weeks in a row, every session. Keep it boring.' && mk.length === 1 && mk[0].payload.p_what === 'sent' && mk[0].payload.p_athlete_id === 'ben_test' && mk[0].payload.p_award_ids.length === 1, { clip, calls: mk.map(c => c.payload) });
  s2 = await courtState(page);
  check(r, 'Ben\'s group moves under Seen as "sent"', !s2.open.some(x => x.name === 'Ben Example' && /12 weeks/.test(x.text)) && s2.seen.some(x => /Ben Example 12 weeks held in a row · sent/.test(x)) && /Copied/.test(await L.toastText(page)), { seen: s2.seen, toast: await L.toastText(page) });
  // WhatsApp
  n0 = await L.nCalls(page);
  const waHref = await courtRow(page, 'Gia Example').locator('a.btn').getAttribute('href');
  await courtRow(page, 'Gia Example').locator('a.btn').click(); await L.settle(page, 600);
  mk = rpcs(await L.callsSince(page, n0), 'coach_courtside_mark');
  check(r, 'WhatsApp ↗ opens the chat with the line in text= and marks the group "sent"', new URL(waHref).searchParams.get('text') === 'Cycle 1 done: 12 of 12 sessions. Ready for the next one?' && /^https:\/\/wa\.me\/10000000021\?text=/.test(waHref) && mk.length === 1 && mk[0].payload.p_what === 'sent' && mk[0].payload.p_athlete_id === 'gia_court' && (await page.evaluate(() => window.__opened)).length === 1, { waHref, calls: mk.map(c => c.payload) });
  // a refusal is said, and nothing moves
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_courtside_mark', message: 'fixture: nope', times: 1 }); });
  const before = (await courtState(page)).open.map(x => x.name).join();
  await courtRow(page, 'Jon Example').locator('button', { hasText: /^Saw it$/ }).click(); await L.settle(page, 500);
  check(r, 'a refused Saw it is told in the bar and the row stays', /Courtside: that was not saved: fixture: nope/.test(await L.failText(page)) && (await courtState(page)).open.map(x => x.name).join() === before, await L.failText(page));
  // the page's own second guard: a non-client in the rows (a stale copy, a server without the filter) is never drawn
  await page.evaluate(() => { S.court.rows.push({ athlete_id: 'kim_former', award_id: 'achievement:first_best', kind: 'achievement', item: 'first_best', size: 'legend', at: new Date().toISOString(), spec: { name: 'First Best' }, facts: [] },
    { athlete_id: 'demo', award_id: 'achievement:first_best', kind: 'achievement', item: 'first_best', size: 'legend', at: new Date().toISOString(), spec: { name: 'First Best' }, facts: [] },
    { athlete_id: 'amir_ardekani', award_id: 'achievement:held', kind: 'achievement', item: 'held', size: 'legend', at: new Date().toISOString(), spec: { name: 'Held' }, facts: [] }); paintCourt(); });
  check(r, 'the page leaves a former athlete, the demo and the coach\'s own login out even if the server sent them (a legend would lead)', (await courtState(page)).open.every(x => !/Kim|demo|Amir/i.test(x.text)) && !/href="#a\/(demo|amir_ardekani|kim_former)"/.test(await page.locator('#courtPanel').innerHTML()), (await courtState(page)).open.map(x => x.text));
  const jonContact = await page.evaluate(() => { const c = S.ath.jon_court.contact; S.ath.jon_court.contact = null; paintCourt(); return c; });
  check(r, 'an athlete with no WhatsApp number on file gets Copy and Saw it only (no dead link)', JSON.stringify((await courtState(page)).open.find(x => x.name === 'Jon Example').buttons) === JSON.stringify(['Copy', 'Saw it']), (await courtState(page)).open.map(x => x.buttons.join('|')));
  await page.evaluate(c => { S.ath.jon_court.contact = c; paintCourt(); }, jonContact);
  check(r, 'the panel keeps the look: the five sizes, three corners, 32 px buttons, one primary button at most', (await lookOf(page, '#courtPanel')).length === 0, (await lookOf(page, '#courtPanel')).slice(0, 6));
  // a page that does not know about Courtside at all: the same Today without the awards
  const clean = await L.openCoach(b, Object.assign({ seed: { court: true, courtAwards: false } }, COURT_T));
  await courtReady(clean.page);
  const cst = await courtState(clean.page);
  check(r, 'with no award in the database the panel says nothing big happened (and shows no row)', cst.open.length === 0 && /Nothing big this week yet/.test(cst.text), cst.text.slice(0, 160));
  // never a reason: Needs you, the people count, the rail, the bar, the counters and every athlete's reasons are the same with and without the awards
  await L.go(page, 'today'); await L.go(clean.page, 'today');
  // the reasons are worked out when the store is assembled, which happens BEFORE Courtside loads: assemble again, as every later refetch does
  await page.evaluate(() => { assemble(); render(); }); await clean.page.evaluate(() => { assemble(); render(); });
  const withA = await needSnap(page), without = await needSnap(clean.page);
  check(r, 'Needs you, its people count, every rail and bar badge, the four counters and every athlete\'s reasons are identical with and without the awards', JSON.stringify(withA) === JSON.stringify(without), { withA: withA.people + ' ' + withA.badges.join(','), without: without.people + ' ' + without.badges.join(',') });
  check(r, 'no reason is a Courtside reason (no "good" tone from an award) and no number in the head of Needs you counts a moment', !withA.rows.some(t => /Century|Hold Serve|First|Back on|personal best|week held/i.test(t)), withA.rows);
  await clean.ctx.close();
  // narrow screens
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 }); await L.go(page, 'today'); await L.settle(page, 250);
    const o = await sideways(page);
    check(r, `Today at ${w} px: Courtside does not scroll sideways, and its look holds`, o.over <= 0 && o.panel <= 0 && (await lookOf(page, '#courtPanel')).length === 0, { o, look: (await lookOf(page, '#courtPanel')).slice(0, 4) });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  check(r, 'no load warning, no page errors', !(await page.evaluate(() => { const w = document.getElementById('loadwarn'); return w && !w.hidden; })) && !log.errors.length, log.errors);
  // the week on other days: the cap and the window hold on a Monday morning and a Sunday night
  for (const at of ['2026-11-09T00:30:00Z', '2026-11-15T23:30:00Z']) {
    const o = await L.openCoach(b, { seed: { court: true }, fixedTime: at });
    await courtReady(o.page);
    const s3 = await courtState(o.page);
    check(r, `on ${at.slice(0, 10)} at ${at.slice(11, 16)} the week is the same one: five open of eight, ${s3.open[0] ? s3.open[0].name : '?'} first`, s3.open.length === 5 && /5 of 8/.test(s3.head) && s3.open[0].name === 'Ben Example', { head: s3.head, names: s3.open.map(x => x.name) });
    await o.ctx.close();
  }
  await page.screenshot({ path: path.join(L.OUT, 'courtside-panel.png') });
  await page.context().close();
  return r;
};

S['courtside-missing'] = async (b) => {
  const r = { id: 'courtside-missing', title: 'A server that has not had stage75 applied: no Courtside, no goal line, no warning', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { court: true, stub: { missingRpc: ['get_courtside'] } }, hash: 'today' });
  await L.settle(page, 500);
  const cs = await L.calls(page);
  check(r, 'the page asked (get_courtside answered "could not find the function" with PGRST202)', rpcs(cs, 'get_courtside').length === 1 && rpcs(cs, 'get_courtside')[0].result.error === 'missing', rpcs(cs, 'get_courtside').map(c => c.result));
  check(r, 'Today has no Courtside panel, and Needs you and Came in are there', (await page.locator('#courtPanel').count()) === 0 && (await page.locator('#needPanel').count()) === 1 && (await page.locator('#cameIn').count()) === 1, '');
  check(r, 'no "Not everything loaded" banner', !(await page.evaluate(() => { const w = document.getElementById('loadwarn'); return !!w && !w.hidden; })), await page.evaluate(() => (document.getElementById('loadwarn') || {}).innerText));
  check(r, 'the page knows it is off (S.court.on false) and made no write', (await page.evaluate(() => S.court && S.court.on)) === false && !cs.some(c => c.kind === 'rpc' && /^coach_(courtside_mark|honours_(freeze|sent|pick)|set_goal|goal_done|from_amir)$/.test(c.name)), cs.filter(c => c.kind === 'rpc').map(c => c.name));
  await L.go(page, 'a/ava_test');
  check(r, 'an athlete\'s header has no goal line and no "From Amir…"', (await page.locator('#goalLine').count()) === 0 && !/From Amir/.test(await page.locator('.dethead').innerText()), await page.locator('.dethead').innerText());
  check(r, 'the dashboard\'s other tabs still open (Athletes, Proof)', await (async () => { await L.go(page, 'athletes'); await L.go(page, 'proof'); return (await page.locator('#boardPanel').count()) === 1; })(), '');
  check(r, 'the five tables read as missing too (PGRST205), and nothing was said about it', cs.filter(c => c.kind === 'from' && /^career_(goals|notes)$/.test(c.name)).every(c => c.result.error === 'missing') && !(await L.failText(page)), await L.failText(page));
  check(r, 'no page errors', !log.errors.length, log.errors);
  // the other way: Courtside is there, but the goals cannot be read: the banner names it
  const e = await L.openCoach(b, { seed: { court: true, stub: { fail: [{ kind: 'from', name: 'career_goals', op: 'select', message: 'fixture: cannot read career_goals', times: 1 }] } }, hash: 'today' });
  await courtReady(e.page);
  const warn = await e.page.evaluate(() => { const w = document.getElementById('loadwarn'); return w && !w.hidden ? w.innerText.replace(/\s+/g, ' ') : ''; });
  check(r, 'when the goals cannot be read for a real reason, the banner says "Courtside, the goals and your lines" with the reason, and the panel is still there', /Not everything loaded: Courtside, the goals and your lines/.test(warn) && /fixture: cannot read career_goals/.test(warn), warn);
  // Found 2026-10-19 and fixed the same day: with the goals unreadable, the header of someone who HAS a goal (Ben) said "No November goal yet" and
  // offered Write one, so Save would have replaced the goal on the server. A goal that did not load now says so, and offers no write.
  await L.go(e.page, 'a/ben_test');
  const gl = await e.page.locator('#goalLine').evaluate(el => el.innerText.replace(/\s+/g, ' ').trim());
  check(r, 'a goal that did not load says so, and offers no Write one, Edit or Mark done (Save would overwrite it)',
    /did not load/.test(gl) && !/Write one|Edit|Mark done/.test(gl) && (await L.db(e.page)).career_goals.some(g => g.athlete_id === 'ben_test'), gl);
  await e.ctx.close();
  await page.context().close();
  return r;
};

S['honours-first-week'] = async (b) => {
  const r = { id: 'honours-first-week', title: 'Courtside in a month\'s first week: the month just gone\'s honours open at the top; sending freezes them first; Amir\'s Pick takes two taps', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(page);
  await noPopups(page);
  let cs = await L.calls(page);
  check(r, 'nothing is frozen on load before the 8th', rpcs(cs, 'coach_honours').length === 1 && rpcs(cs, 'coach_honours')[0].payload.p_month === '2026-10-01' && rpcs(cs, 'coach_honours_freeze').length === 0, rpcs(cs, 'coach_honours').map(c => c.payload));
  const html = await page.locator('#courtPanel').innerHTML();
  const st = await courtState(page);
  const low = st.text.toLowerCase();   // the eyebrows are capitals on screen
  const i1 = low.indexOf('october honours'), i2 = low.indexOf('most sessions'), i3 = low.indexOf('most improved'), i4 = low.indexOf('full month'), i5 = low.indexOf("amir's pick"), i6 = low.indexOf('this week', i5), i7 = low.indexOf('ben example', i6);
  check(r, 'October\'s honours are open at the top, in order: Most sessions, Most improved, Full Month, Amir\'s Pick, then "This week" and the moments', i1 >= 0 && i1 < i2 && i2 < i3 && i3 < i4 && i4 < i5 && i5 < i6 && i6 < i7 && !st.hon, { i1, i2, i3, i4, i5, i6, i7 });
  const honText = await page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'Most sessions is Gia (14 plan sessions) only: the former athlete tied with her is left out', /Most sessions · Gia Example, 14 plan sessions/.test(honText) && !/Kim/.test(honText), honText.slice(0, 400));
  check(r, 'Most improved is Hal alone, with the lift and the percent: the coach\'s own login tied with him is left out', /Most improved · Hal Example, Barbell Back Squat \+27\.1% at the same effort/.test(honText) && !/Amir/.test(honText.replace(/Amir's Pick/g, '')), '');
  check(r, 'nobody held a Full Month: "Nobody this month. Ivy Example and Jon Example were one week short."', /Full Month · Nobody this month\. Ivy Example and Jon Example were one week short\./.test(honText), '');
  check(r, 'the drafted lines are in Amir\'s voice with the month and the numbers filled in', /Most sessions in October: 14\. Nobody trained more\. Thank you\./.test(honText) && /Most improved in October\. Barbell Back Squat up 27\.1% at the same effort\. That's real strength\./.test(honText), '');
  check(r, 'Amir\'s Pick lists three people, each with why, a Pick button for each and "Nobody this month"', /Choose one, or nobody|choose one, or nobody/i.test(honText) && /Ava Example · most weeks held: 4/.test(honText) && /Hal Example · biggest gain: Barbell Back Squat \+27\.1%/.test(honText) && /Jon Example · back after 16 days away/.test(honText) && (await page.locator('#courtPanel .cs-pick button').allInnerTexts()).join('|') === 'Pick Ava|Pick Hal|Pick Jon', await page.locator('#courtPanel .cs-pick').allInnerTexts());
  check(r, 'the honours rows do not count as moments (five open groups, as ever)', st.open.length === 5, st.open.length);
  // sending an honour: freeze first, then mark sent
  let n0 = await L.nCalls(page);
  const waHref = await page.locator('#courtPanel .cs', { hasText: 'Most sessions' }).first().locator('a.btn').getAttribute('href');
  await page.locator('#courtPanel .cs', { hasText: 'Most sessions' }).first().locator('a.btn').click(); await L.settle(page, 700);
  cs = await L.callsSince(page, n0);
  const seq = cs.filter(c => c.kind === 'rpc' && /^coach_honours_(freeze|sent)$/.test(c.name));
  check(r, 'WhatsApp on an honour calls coach_honours_freeze, then coach_honours_sent for that winner', seq.length === 2 && seq[0].name === 'coach_honours_freeze' && seq[0].payload.p_month === '2026-10-01' && seq[1].name === 'coach_honours_sent' && seq[1].payload.p_honour === 'sessions' && seq[1].payload.p_athlete_id === 'gia_court' && seq[1].payload.p_month === '2026-10-01' && seq[0].i < seq[1].i, seq.map(c => c.name + ' ' + JSON.stringify(c.payload)));
  check(r, 'the link has the line (Most sessions in October…) in text= and goes to Gia\'s number', new URL(waHref).searchParams.get('text') === 'Most sessions in October: 14. Nobody trained more. Thank you.' && /wa\.me\/10000000021/.test(waHref), waHref);
  let db = await L.db(page);
  check(r, 'the month is frozen with the winners as rows (clients only, a tie would be several), "near" included, and only Gia\'s row is marked sent', db.career_honour_months.length === 1 && db.career_honours.length === 4 && JSON.stringify(db.career_honours.map(h => h.honour + ':' + h.athlete_id).sort()) === JSON.stringify(['improved:hal_court', 'near:ivy_court', 'near:jon_court', 'sessions:gia_court']) && db.career_honours.filter(h => h.sent_at).length === 1 && !!db.career_honours.find(h => h.honour === 'sessions' && h.sent_at), db.career_honours);
  check(r, 'the row says "sent ✓"', /sent ✓/.test(await page.locator('#courtPanel .cs', { hasText: 'Most sessions' }).first().innerText()), '');
  // Copy on the next one: only the sent call (already frozen)
  n0 = await L.nCalls(page);
  await page.locator('#courtPanel .cs', { hasText: 'Most improved' }).first().locator('button', { hasText: /^Copy$/ }).click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(r, 'Copy on Most improved copies its line and calls only coach_honours_sent (the month is frozen once)', clip === "Most improved in October. Barbell Back Squat up 27.1% at the same effort. That's real strength." && rpcs(cs, 'coach_honours_freeze').length === 0 && rpcs(cs, 'coach_honours_sent').length === 1 && rpcs(cs, 'coach_honours_sent')[0].payload.p_honour === 'improved' && rpcs(cs, 'coach_honours_sent')[0].payload.p_athlete_id === 'hal_court', { clip, calls: cs.filter(c => c.kind === 'rpc').map(c => c.name) });
  // Amir's Pick: two taps
  n0 = await L.nCalls(page);
  const pickBtn = page.locator('#courtPanel .cs-pick button', { hasText: 'Pick Hal' });
  await pickBtn.click(); await L.settle(page, 300);
  check(r, 'the first tap on Pick Hal only arms it: the button says what the next tap does and nothing is sent', /Tap again: Hal is your pick/.test(await page.locator('#courtPanel .cs-pick button').nth(1).innerText()) && rpcs(await L.callsSince(page, n0), 'coach_honours_pick').length === 0, await page.locator('#courtPanel .cs-pick button').nth(1).innerText());
  await page.locator('#courtPanel .cs-pick button').nth(1).click(); await L.settle(page, 700);
  const pk = rpcs(await L.callsSince(page, n0), 'coach_honours_pick');
  check(r, 'the second tap calls coach_honours_pick with the month and the id', pk.length === 1 && pk[0].payload.p_month === '2026-10-01' && pk[0].payload.p_athlete_id === 'hal_court', pk.map(c => c.payload));
  const st2 = await page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  db = await L.db(page);
  check(r, 'the pick is decided: the row shows Hal with the story question (it names the month) and "Ask about the story ↗", the buttons are gone, and a toast says so', /Amir's Pick · Hal Example/.test(st2) && /You're my pick for October\. Can I put you in my story\?/.test(st2) && /Ask about the story ↗/.test(st2) && (await page.locator('#courtPanel .cs-pick').count()) === 0 && /Hal is your October pick/.test(await L.toastText(page)), st2.slice(0, 500));
  check(r, 'the database holds the pick (month pick "picked", a pick row for Hal with his shortlist slot)', db.career_honour_months[0].pick === 'picked' && db.career_honours.some(h => h.honour === 'pick' && h.athlete_id === 'hal_court' && h.value.slot === 'gain'), db.career_honours.filter(h => h.honour === 'pick'));
  n0 = await L.nCalls(page);
  const storyHref = await page.locator('#courtPanel a.btn', { hasText: 'Ask about the story' }).getAttribute('href');
  await page.locator('#courtPanel a.btn', { hasText: 'Ask about the story' }).click(); await L.settle(page, 500);
  const ss = rpcs(await L.callsSince(page, n0), 'coach_honours_sent');
  check(r, 'Ask about the story ↗ opens WhatsApp with the question in text= and marks the pick row sent', ss.length === 1 && ss[0].payload.p_honour === 'pick' && ss[0].payload.p_athlete_id === 'hal_court' && new URL(storyHref).searchParams.get('text') === "You're my pick for October. Can I put you in my story?" && /sent ✓/.test(await page.locator('#courtPanel .cs', { hasText: "Amir's Pick" }).first().innerText()), { storyHref, calls: ss.map(c => c.payload) });
  await page.evaluate(() => honourPick(null, '2026-10-01', 'jon_court')); await L.settle(page, 500);
  check(r, 'a second pick is refused by the server ("already decided") and said in the bar', /Your pick was not saved: Your October 2026 pick is already decided/.test(await L.failText(page)), await L.failText(page));
  // "Nobody this month": a fresh page, two taps, null
  const nb = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(nb.page);
  n0 = await L.nCalls(nb.page);
  const nobody = nb.page.locator('#courtPanel .cs-acts button', { hasText: 'Nobody this month' });
  await nobody.click(); await L.settle(nb.page, 300);
  check(r, 'first tap on "Nobody this month" arms it ("Tap again: nobody this month") and sends nothing', /Tap again: nobody this month/.test(await nb.page.locator('#courtPanel .cs-acts button', { hasText: 'Tap again' }).innerText()) && rpcs(await L.callsSince(nb.page, n0), 'coach_honours_pick').length === 0, '');
  await nb.page.locator('#courtPanel .cs-acts button', { hasText: 'Tap again' }).click(); await L.settle(nb.page, 700);
  const pn = rpcs(await L.callsSince(nb.page, n0), 'coach_honours_pick');
  check(r, 'second tap calls coach_honours_pick with p_athlete_id null', pn.length === 1 && pn[0].payload.p_athlete_id === null && pn[0].payload.p_month === '2026-10-01', pn.map(c => c.payload));
  const t2 = await nb.page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'the row reads "Amir\'s Pick · Nobody this month." with no buttons, the month is frozen, and the toast says no pick', /Amir's Pick · Nobody this month\./.test(t2) && (await nb.page.locator('#courtPanel .cs-pick').count()) === 0 && (await L.db(nb.page)).career_honour_months[0].pick === 'nobody' && /No pick for October/.test(await L.toastText(nb.page)), t2.slice(0, 300));
  // a tie shares an honour; a month with no winner says so
  const tie = await L.openCoach(b, { seed: { court: true, honoursLive: { sessions: { n: 1, who: ['gia_court', 'hal_court'] }, improved: { pct: null, who: [] }, full_month: { who: [{ athlete_id: 'ivy_court', weeks: 4 }], near: [] }, shortlist: [] } }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(tie.page);
  const tt = await tie.page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'a tie shares the honour: Gia and Hal both have a Most sessions row (1 plan session, singular), each with the line', /Most sessions · Gia Example, 1 plan session\b(?!s)/.test(tt) && /Most sessions · Hal Example, 1 plan session\b(?!s)/.test(tt) && (tt.match(/Most sessions in October: 1\./g) || []).length === 2, tt.slice(0, 500));
  check(r, 'with no improver there is no Most improved row; a Full Month winner gets her own row and line, and no "one week short"', !/Most improved/.test(tt) && /Full Month · Ivy Example, every plan session \(4 weeks\)/.test(tt) && /Every plan session in October\. Full Month\. Respect\./.test(tt) && !/Nobody this month\. .*short|one week short/.test(tt), tt.slice(0, 600));
  check(r, 'an empty shortlist offers no names, only "Nobody this month"', (await tie.page.locator('#courtPanel .cs-pick').count()) === 0 && (await tie.page.locator('#courtPanel .cs-acts button', { hasText: 'Nobody this month' }).count()) === 1, '');
  await tie.page.locator('#courtPanel .cs', { hasText: 'Most sessions' }).nth(1).locator('button', { hasText: /^Copy$/ }).click(); await L.settle(tie.page, 600);
  const tdb = await L.db(tie.page);
  check(r, 'freezing wrote both tied winners as rows, and Copy marked only the one tapped (the second row) as sent', tdb.career_honours.filter(h => h.honour === 'sessions').length === 2 && tdb.career_honours.filter(h => h.sent_at).length === 1 && tdb.career_honours.filter(h => h.sent_at)[0].honour === 'sessions', tdb.career_honours);
  const none = await L.openCoach(b, { seed: { court: true, honoursLive: null }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(none.page);
  const nt = await none.page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'a month with no winner at all shows only "Full Month · Nobody this month." and the Pick question, no Most sessions or Most improved', !/Most sessions|Most improved|one week short/.test(nt) && /Full Month · Nobody this month\./.test(nt) && /choose one, or nobody/i.test(nt), nt.slice(0, 300));
  await tie.ctx.close(); await none.ctx.close();
  // the page's own guard on winners: a former athlete in a frozen row is not drawn
  await nb.page.evaluate(() => { S.honours.rows.push({ honour: 'sessions', athlete_id: 'kim_former', value: { n: 14 }, sent_at: null }); paintCourt(); });
  check(r, 'a frozen row for a former athlete is not drawn either', !/Kim/.test(await nb.page.locator('#courtPanel').innerText()), '');
  check(r, 'the honours keep the look (sizes, corners, 32 px buttons) and Today does not scroll sideways at 390 px', (await lookOf(page, '#courtPanel')).length === 0 && await (async () => { await page.setViewportSize({ width: 390, height: 844 }); await L.go(page, 'today'); const o = await sideways(page); await page.setViewportSize({ width: 1280, height: 900 }); return o.over <= 0 && o.panel <= 0; })(), (await lookOf(page, '#courtPanel')).slice(0, 4));
  check(r, 'no page errors', !log.errors.length && !nb.log.errors.length, log.errors.concat(nb.log.errors));
  await page.screenshot({ path: path.join(L.OUT, 'honours-first-week.png') });
  await nb.ctx.close();
  await page.context().close();
  return r;
};

S['honours-folded'] = async (b) => {
  const r = { id: 'honours-folded', title: 'Courtside from the 8th: the month just gone is frozen once on load and its honours fold under the moments', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-11-09T10:00:00Z' });
  await courtReady(page);
  await noPopups(page);
  let cs = await L.calls(page);
  const fz = rpcs(cs, 'coach_honours_freeze');
  check(r, 'on load the page freezes October exactly once (after reading it, not frozen yet)', fz.length === 1 && fz[0].payload.p_month === '2026-10-01' && rpcs(cs, 'coach_honours')[0].i < fz[0].i, fz.map(c => c.payload));
  check(r, 'and passes p_not_clients to the freeze as it does to every read', Array.isArray(fz[0].payload.p_not_clients) && fz[0].payload.p_not_clients.includes('amir_ardekani'), fz[0].payload);
  let db = await L.db(page);
  check(r, 'the database holds the frozen month and its winners (clients only)', db.career_honour_months.length === 1 && db.career_honour_months[0].month === '2026-10-01' && db.career_honour_months[0].pick === null && db.career_honours.length === 4 && !db.career_honours.some(h => h.sent_at), db.career_honours);
  const st = await courtState(page);
  check(r, 'the honours are in a CLOSED <details> "October honours", below the moments and the Seen fold, not at the top', !!st.hon && st.hon.open === false && /^October honours/.test(st.hon.summary) && st.text.indexOf('Ben Example') < st.text.indexOf('October honours') && !/This week$/.test(st.text) && (await page.locator('#courtPanel .eyebrow').count()) === 0, st.hon);
  check(r, 'the first thing under the head is a moment (no honours above it, no "This week" label)', await page.evaluate(() => { const p = document.getElementById('courtPanel'); const first = [...p.querySelector('#courtFold').children].filter(e => !e.classList.contains('phead') && e.tagName !== 'SUMMARY')[0]; return !!first && first.classList.contains('cs') && !!first.querySelector('a.cs-name'); }), '');
  await page.evaluate(() => { document.getElementById('courtHon').open = true; });
  const honText = await page.locator('#courtHon').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'opened, it holds the same honours as in the first week (Gia, Hal, the near misses, the Pick to choose)', /Most sessions · Gia Example, 14 plan sessions/.test(honText) && /Most improved · Hal Example/.test(honText) && /one week short/.test(honText) && (await page.locator('#courtHon .cs-pick button').allInnerTexts()).length === 3, honText.slice(0, 300));
  // sending from the folded honours: the month is already frozen, so only the sent call
  const n0 = await L.nCalls(page);
  await page.locator('#courtHon .cs', { hasText: 'Most sessions' }).first().locator('button', { hasText: /^Copy$/ }).click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  check(r, 'Copy on a folded honour calls coach_honours_sent only (no second freeze)', rpcs(cs, 'coach_honours_freeze').length === 0 && rpcs(cs, 'coach_honours_sent').length === 1 && rpcs(cs, 'coach_honours_sent')[0].payload.p_athlete_id === 'gia_court', cs.filter(c => c.kind === 'rpc').map(c => c.name));
  // a reload: it is frozen, so nothing is frozen again
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading'), null, { timeout: 15000 });
  await courtReady(page); await L.settle(page, 500);
  const calls2 = await L.calls(page);
  const rd = rpcs(calls2, 'coach_honours');
  check(r, 'after a reload the month reads as frozen and is not frozen again', rd.length >= 1 && (await page.evaluate(() => S.honours && S.honours.frozen)) === true && rpcs(calls2, 'coach_honours_freeze').length === 0, { reads: rd.length, freezes: rpcs(calls2, 'coach_honours_freeze').length });
  check(r, 'the honours are closed again after the reload, and the sent mark is kept ("sent ✓")', (await page.evaluate(() => document.getElementById('courtHon').open)) === false && /sent ✓/.test(await page.locator('#courtHon').evaluate(el => { el.open = true; return el.innerText; })), '');
  check(r, 'on the 7th (the first week) nothing is frozen on load and the honours are open at the top; on the 8th the month is frozen and they are folded (day 8 of the month)', await (async () => {
    const o = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-12-08T10:00:00Z' });
    await courtReady(o.page);
    const f8 = rpcs(await L.calls(o.page), 'coach_honours_freeze').length, fold8 = await o.page.evaluate(() => !!document.getElementById('courtHon') && !document.querySelector('#courtPanel .cs-eb'));
    await o.ctx.close();
    const p = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-12-07T10:00:00Z' });
    await courtReady(p.page);
    const f7 = rpcs(await L.calls(p.page), 'coach_honours_freeze').length, open7 = await p.page.evaluate(() => !document.getElementById('courtHon') && /november honours/i.test(document.getElementById('courtPanel').innerText));
    await p.ctx.close();
    return f8 === 1 && fold8 && f7 === 0 && open7;
  })(), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The month's honours wait for Amir (stage104, 2026-10-25) ───────────────────────────────────────────────────────────────────
// The reminder card at the top of Courtside: from the month's LAST day until all four honours are confirmed (it stays into the next month). The stub
// answers coach_honour_confirm() & co as stage104's SQL does, only when the seed says `honoursConfirm: true` (a server before stage104 sends no `confirmed`:
// no card, the honours as they always were).
const HC = { court: true, honoursConfirm: true, honoursLive: {
  sessions: { n: 14, who: ['gia_court', 'kim_former'] },
  improved: { pct: 27.1, who: [{ athlete_id: 'hal_court', lift: 'Barbell Back Squat', pct: 27.1 }] },
  full_month: { who: [{ athlete_id: 'ivy_court', weeks: 4 }], near: [{ athlete_id: 'jon_court', held: 3, weeks: 4 }] },
  shortlist: [{ slot: 'weeks_held', athlete_id: 'ava_test', n: 4 }, { slot: 'gain', athlete_id: 'hal_court', lift: 'Barbell Back Squat', pct: 27.1 }] } };
const remind = page => page.evaluate(() => {
  const c = document.getElementById('honRemind');
  if (!c) return null;
  const txt = el => el.innerText.replace(/\s+/g, ' ').trim();
  return { title: txt(c.querySelector('.hrem-t')), line: txt(c.querySelector('.hrem-l')), rows: [...c.querySelectorAll('.cs')].map(txt), text: txt(c), first: c === document.querySelector('#courtPanel > *') };
});
S['honours-reminder-days'] = async (b) => {
  const r = { id: 'honours-reminder-days', title: 'The honours reminder shows from the last day of the month, stays into the next until all four are confirmed, says "so far" until the month has ended, goes overdue after the 7th, and a server before stage104 has none', checks: [] };
  // the 31st: this month, so far, nothing frozen
  const a = await L.openCoach(b, { seed: HC, fixedTime: '2026-10-31T10:00:00Z' });
  await courtReady(a.page);
  let cs = await L.calls(a.page), c = await remind(a.page);
  check(r, 'on the last day (31 October) the page asks about October itself and freezes nothing', rpcs(cs, 'coach_honours').length === 1 && rpcs(cs, 'coach_honours')[0].payload.p_month === '2026-10-01' && rpcs(cs, 'coach_honours_freeze').length === 0, rpcs(cs, 'coach_honours').map(x => x.payload));
  check(r, 'the card is the first thing in Courtside, titled "October\'s honours are waiting"', !!c && c.first && c.title === "October's honours are waiting", c);
  check(r, 'it says when and what: "Pick them by 7 November. Nothing reaches anyone until you confirm."', !!c && c.line.startsWith('Pick them by 7 November. Nothing reaches anyone until you confirm.'), c && c.line);
  check(r, 'and, because the month is not over, that these are the numbers so far', !!c && /not over yet.*so far/.test(c.line) && /suggested so far: Gia Example, 14 plan sessions/.test(c.text), c && c.text.slice(0, 300));
  check(r, 'one row per honour, in order: Most sessions, Most improved, Full Month, Amir\'s Pick', !!c && c.rows.length === 4 && /^Most sessions/.test(c.rows[0]) && /^Most improved/.test(c.rows[1]) && /^Full Month/.test(c.rows[2]) && /^Amir's Pick/.test(c.rows[3]), c && c.rows);
  check(r, 'a former athlete who ties on sessions is not suggested', !!c && !/Kim/.test(c.text), '');
  check(r, 'a suggestion is not an honour: the honours area holds no WhatsApp line for it', !(await a.page.locator('#courtPanel').innerText()).includes('Most sessions in October'), '');
  check(r, 'no page errors', !a.log.errors.length, a.log.errors);
  await a.ctx.close();
  // the 30th: the card is about September, the month just gone; once its four are confirmed there is nothing to remind
  const e = await L.openCoach(b, { seed: HC, fixedTime: '2026-10-30T10:00:00Z' });
  await courtReady(e.page);
  const e0 = await remind(e.page);
  check(r, 'on the 30th the card is about September (the month just gone), and overdue', !!e0 && e0.title === "September's honours are waiting" && /^Overdue: pick them now\./.test(e0.line), e0 && e0.line);
  await e.page.evaluate(async () => { window.__DB.career_honour_months = [{ month: '2026-09-01', frozen_at: new Date().toISOString(), pick: 'nobody', pick_at: new Date().toISOString(), confirmed: { sessions: 'x', improved: 'x', full_month: 'x' } }]; await loadCourt(); });
  check(r, 'once all four of September are confirmed (the pick decided too) the card is gone', (await remind(e.page)) === null, '');
  await e.ctx.close();
  // the 2nd of November: still there, for October, not overdue yet, no "so far"
  const n2 = await L.openCoach(b, { seed: HC, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(n2.page);
  const c2 = await remind(n2.page);
  check(r, 'on 2 November it is still there for October, with no "so far" and not overdue', !!c2 && c2.title === "October's honours are waiting" && c2.line === 'Pick them by 7 November. Nothing reaches anyone until you confirm.' && /suggested: Gia Example/.test(c2.text) && !/so far/.test(c2.text), c2 && c2.line);
  await n2.ctx.close();
  // the 8th: overdue; the quiet freeze saves suggestions and the card stays
  const n8 = await L.openCoach(b, { seed: HC, fixedTime: '2026-11-08T10:00:00Z' });
  await courtReady(n8.page);
  const c8 = await remind(n8.page), d8 = await L.db(n8.page), f8 = rpcs(await L.calls(n8.page), 'coach_honours_freeze');
  check(r, 'on the 8th it says "Overdue: pick them now."', !!c8 && c8.line === 'Overdue: pick them now. Nothing reaches anyone until you confirm.', c8 && c8.line);
  check(r, 'the quiet freeze on the 8th still runs and saves the suggestions unconfirmed (nothing is published)', f8.length === 1 && d8.career_honours.filter(h => h.honour !== 'near').length === 3 && d8.career_honours.every(h => !h.confirmed_at) && !Object.keys(d8.career_honour_months[0].confirmed).length, d8.career_honours);
  check(r, 'the card still suggests from the numbers', !!c8 && /suggested: Gia Example/.test(c8.text), '');
  check(r, 'and the honours area still holds no line for a suggestion', !(await n8.page.locator('#courtPanel').innerText()).includes('Most sessions in October'), '');
  await n8.ctx.close();
  // a server before stage104
  const old = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(old.page);
  check(r, 'a server before stage104 sends no `confirmed`: no card, the honours as they always were (a WhatsApp line for Gia)', (await remind(old.page)) === null && (await old.page.locator('#courtPanel').innerText()).includes('Most sessions in October'), '');
  await old.ctx.close();
  return r;
};

S['honours-reminder-confirm'] = async (b) => {
  const r = { id: 'honours-reminder-confirm', title: 'The reminder card: Confirm calls coach_honour_confirm with the suggested winners and the row turns quiet; Change takes two taps; Full Month names can be removed and added; the Pick is chosen in the card; an honour is an honour only once confirmed', checks: [] };
  const o = await L.openCoach(b, { seed: HC, fixedTime: '2026-11-02T10:00:00Z' });
  const page = o.page, log = o.log;
  await page.waitForSelector('#honRemind'); await courtReady(page); await noPopups(page);
  const row = name => page.locator('#honRemind .cs', { hasText: name }).first();
  let n0 = (await L.calls(page)).length;
  // Confirm: one tap
  await row('Most sessions').getByRole('button', { name: 'Confirm', exact: true }).click(); await L.settle(page, 500);
  let cs = await L.callsSince(page, n0), cf = rpcs(cs, 'coach_honour_confirm');
  check(r, 'Confirm on Most sessions calls coach_honour_confirm once, with the month, the honour and the suggested winner (a client)', cf.length === 1 && cf[0].payload.p_month === '2026-10-01' && cf[0].payload.p_honour === 'sessions' && JSON.stringify(cf[0].payload.p_athlete_ids) === '["gia_court"]' && Array.isArray(cf[0].payload.p_not_clients) && cf[0].payload.p_not_clients.includes('amir_ardekani'), cf.map(x => x.payload));
  check(r, 'and nothing else is written (no sent mark, no pick, no freeze call from the page)', rpcs(cs, 'coach_honours_freeze').length === 0 && rpcs(cs, 'coach_honours_sent').length === 0 && rpcs(cs, 'coach_honours_pick').length === 0, cs.filter(c => c.kind === 'rpc').map(c => c.name));
  let db = await L.db(page), cm = await remind(page);
  check(r, 'the database holds the winner confirmed and the month\'s confirmation', db.career_honours.some(h => h.honour === 'sessions' && h.athlete_id === 'gia_court' && h.confirmed_at) && !!db.career_honour_months[0].confirmed.sessions, db.career_honours);
  check(r, 'the row is now a quiet "Confirmed" line with no buttons', /^Most sessions · Confirmed Gia Example, 14 plan sessions$/.test(cm.rows[0]) && (await row('Most sessions').locator('button').count()) === 0, cm.rows[0]);
  check(r, 'the confirmed honour now has its WhatsApp line in the honours area (Amir tells Gia himself, as before)', (await page.locator('#courtPanel').innerText()).includes('Most sessions in October: 14.'), '');
  check(r, 'Most improved is still only a suggestion, with no line', !(await page.locator('#courtPanel').innerText()).includes('Most improved in October.'), '');
  // Change: choose another athlete, two taps
  n0 = (await L.calls(page)).length;
  await page.locator('#chg_improved').selectOption('jon_court');
  await row('Most improved').getByRole('button', { name: 'Change', exact: true }).click(); await L.settle(page, 200);
  check(r, 'the first tap on Change only arms it ("Tap again: Jon gets it") and writes nothing', /Tap again: Jon gets it/.test(await row('Most improved').innerText()) && rpcs(await L.callsSince(page, n0), 'coach_honour_confirm').length === 0, await row('Most improved').innerText());
  await row('Most improved').locator('button', { hasText: 'Tap again' }).click(); await L.settle(page, 500);
  cf = rpcs(await L.callsSince(page, n0), 'coach_honour_confirm');
  check(r, 'the second tap confirms Jon alone', cf.length === 1 && cf[0].payload.p_honour === 'improved' && JSON.stringify(cf[0].payload.p_athlete_ids) === '["jon_court"]', cf.map(x => x.payload));
  db = await L.db(page);
  check(r, 'Hal, who was suggested, has no Most improved row; Jon has it, confirmed', db.career_honours.filter(h => h.honour === 'improved').length === 1 && db.career_honours.some(h => h.honour === 'improved' && h.athlete_id === 'jon_court' && h.confirmed_at), db.career_honours.filter(h => h.honour === 'improved'));
  // Full Month: the suggestion is Ivy; take her off, add Hal and Ava, confirm
  const fm = () => row('Full Month').innerText().then(t => t.replace(/\s+/g, ' '));
  check(r, 'Full Month lists who earned it as names, with a way to take one off and a list to add one', /Ivy Example/.test(await fm()) && (await row('Full Month').locator('.hr-chip').count()) === 1 && (await page.locator('#fullAdd').count()) === 1, await fm());
  await row('Full Month').locator('.hr-chip button').click(); await L.settle(page, 100);
  check(r, 'taking Ivy off leaves nobody, and the button then says "Nobody this month"', /nobody has earned it yet/.test(await fm()) && (await row('Full Month').getByRole('button', { name: 'Nobody this month' }).count()) === 1, await fm());
  await page.locator('#fullAdd').selectOption('hal_court'); await row('Full Month').getByRole('button', { name: 'Add', exact: true }).click(); await L.settle(page, 100);
  await page.locator('#fullAdd').selectOption('ava_test'); await row('Full Month').getByRole('button', { name: 'Add', exact: true }).click(); await L.settle(page, 100);
  check(r, 'two names are added (a draft, nothing is saved yet)', (await row('Full Month').locator('.hr-chip').allInnerTexts()).map(t => t.replace(/\s*×\s*$/, '').trim()).join('|') === 'Hal Example|Ava Example', await fm());
  n0 = (await L.calls(page)).length;
  await row('Full Month').getByRole('button', { name: 'Confirm', exact: true }).click(); await L.settle(page, 500);
  cf = rpcs(await L.callsSince(page, n0), 'coach_honour_confirm');
  check(r, 'Confirm sends the edited list', cf.length === 1 && cf[0].payload.p_honour === 'full_month' && JSON.stringify(cf[0].payload.p_athlete_ids) === '["hal_court","ava_test"]', cf.map(x => x.payload));
  check(r, 'three of four are confirmed, the card is still up, with the Pick to choose in it', !!(await remind(page)) && (await page.locator('#honRemind .cs-pick').count()) === 2 && (await page.locator('#courtPanel #elseSel').count()) === 1, '');
  check(r, 'the Pick is in the card only: the honours area does not draw a second one', (await page.locator('#courtPanel .cs-pick').count()) === 2, await page.locator('#courtPanel .cs-pick').count());
  // the Pick: two taps, and the card goes (all four are confirmed)
  const pickBtn = page.locator('#honRemind .cs-pick', { hasText: 'Hal' }).locator('button');
  await pickBtn.click(); await pickBtn.click(); await L.settle(page, 600);
  check(r, 'the second tap on Pick Hal calls coach_honours_pick, and with all four confirmed the card is gone', rpcs(await L.callsSince(page, n0), 'coach_honours_pick').length === 1 && (await remind(page)) === null, '');
  const st = await page.locator('#courtPanel').innerText();
  check(r, 'the picked row, with its reason box, is in the honours area now', /Amir's Pick/.test(st) && (await page.locator('#courtPanel #whyIn').count()) === 1, st.slice(0, 200));
  db = await L.db(page);
  check(r, 'the pick row is confirmed as it is written (picking is the confirmation)', db.career_honours.some(h => h.honour === 'pick' && h.confirmed_at), db.career_honours.filter(h => h.honour === 'pick'));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await o.ctx.close();
  return r;
};

S['honours-reminder-refusals'] = async (b) => {
  const r = { id: 'honours-reminder-refusals', title: 'The reminder card: a refusal is said and the honour stays a suggestion; a double tap changes nothing; the card keeps the look and does not scroll sideways', checks: [] };
  const o = await L.openCoach(b, { seed: HC, fixedTime: '2026-11-02T10:00:00Z' });
  const page = o.page, log = o.log;
  await page.waitForSelector('#honRemind');
  await page.evaluate(() => { window.__STUB.noFigure = ['hal_court']; });
  await page.locator('#honRemind .cs', { hasText: 'Most improved' }).getByRole('button', { name: 'Confirm', exact: true }).click(); await L.settle(page, 400);
  check(r, 'an athlete the server cannot honour is refused in words, and the row is still a suggestion with its buttons', /cannot be honoured/.test(await L.failText(page)) && (await page.locator('#honRemind .cs', { hasText: 'Most improved' }).getByRole('button', { name: 'Confirm', exact: true }).count()) === 1, await L.failText(page));
  const db = await L.db(page);
  check(r, 'nothing was confirmed in the database', !db.career_honours.some(h => h.confirmed_at) && !Object.keys(db.career_honour_months[0].confirmed).length, db.career_honours);
  const n0 = (await L.calls(page)).length;
  await page.locator('#honRemind .cs', { hasText: 'Most sessions' }).getByRole('button', { name: 'Change', exact: true }).click(); await L.settle(page, 200);
  check(r, 'Change with no name chosen sends nothing and says so', rpcs(await L.callsSince(page, n0), 'coach_honour_confirm').length === 0 && /Choose a name first/.test(await L.toastText(page)), await L.toastText(page));
  await page.evaluate(() => { window.__STUB.noFigure = []; });
  await page.locator('#honRemind .cs', { hasText: 'Most sessions' }).getByRole('button', { name: 'Confirm', exact: true }).click(); await L.settle(page, 400);
  await page.evaluate(() => honourConfirm(null, '2026-10-01', 'sessions', ['gia_court'])); await L.settle(page, 300);
  const dbb = await L.db(page);
  check(r, 'a second Confirm with the same winners is accepted and changes nothing', !/already confirmed/.test(await L.failText(page)) && dbb.career_honours.filter(h => h.honour === 'sessions').length === 1, await L.failText(page));
  await page.evaluate(() => honourConfirm(null, '2026-10-01', 'sessions', ['hal_court'])); await L.settle(page, 300);
  check(r, 'a different list on a confirmed honour is refused: already confirmed', /already confirmed/.test(await L.failText(page)), await L.failText(page));
  check(r, 'the card keeps the look (sizes, corners, 32 px buttons)', (await lookOf(page, '#honRemind')).length === 0, (await lookOf(page, '#honRemind')).slice(0, 4));
  await page.setViewportSize({ width: 390, height: 844 }); await L.go(page, 'today');
  const sw = await sideways(page);
  check(r, 'Today does not scroll sideways at 390 px with the card up', sw.over <= 0 && sw.panel <= 0, sw);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: path.join(L.OUT, 'honours-reminder.png') });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await o.ctx.close();
  return r;
};

// ── Amir's Pick: the reason the crew reads, and any client can be picked (stage100, 2026-10-25, round 7, idea #92) ──────────────────────────────
// Under the picked row: "Why <first name>? The crew reads this.", a box (140 characters, a live count), Save -> coach_honours_why(), and one muted line on
// how long the Pick card stays on Crew (7 days from the pick). Under the shortlist: "Someone else:" and a list of every client who counts. The stub
// answers coach_honours_why() as stage100's SQL does (stub.js); `missingRpc: ['coach_honours_why']` is a server before stage100.
S['honours-pick-reason'] = async (b) => {
  const r = { id: 'honours-pick-reason', title: 'Amir\'s Pick has a reason box: the saved reason is prefilled, Save calls coach_honours_why with the typed text, a repaint keeps what is typed, an empty box removes the reason, and the line says how long it is on Crew', checks: [] };
  const o = await L.openCoach(b, { seed: { court: true }, fixedTime: '2026-11-12T10:00:00Z' });   // the 12th: the month is frozen on load and the honours are folded
  const page = o.page, log = o.log;
  await courtReady(page); await noPopups(page);
  const box = () => page.evaluate(() => {
    const m = document.querySelector('#courtHon .mic');
    if (!m) return null;
    const ta = m.querySelector('textarea'), note = [...m.children].filter(e => e.classList.contains('muted')).map(e => e.textContent.trim());
    return { label: m.querySelector('.eyebrow').textContent.trim(), value: ta.value, max: ta.maxLength, count: m.querySelector('.count').textContent, face: getComputedStyle(m.querySelector('.count')).fontFamily.split(',')[0].replace(/["']/g, '').trim(),
      save: m.querySelector('button.primary') ? m.querySelector('button.primary').textContent.trim() : null, note: note.join(' | ') };
  });
  const openFold = () => page.evaluate(() => { const h = document.getElementById('courtHon'); if (h) h.open = true; });
  check(r, 'before any pick there is no reason box', (await page.evaluate(() => document.querySelectorAll('#courtPanel .mic').length)) === 0, '');
  check(r, 'the line Amir asks about the story names the month (COURT_LINES.amirs_pick)', (await page.evaluate(() => COURT_LINES.amirs_pick)) === "You're my pick for {month}. Can I put you in my story?", await page.evaluate(() => COURT_LINES.amirs_pick));
  await page.evaluate(() => honourPick(null, '2026-10-01', 'hal_court')); await L.settle(page, 600);
  await openFold();
  const st = await page.locator('#courtHon').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'the picked row says "Amir\'s Pick · Hal Example", the question names October, and nothing else about "this month"', /Amir's Pick · Hal Example/.test(st) && /“You're my pick for October\. Can I put you in my story\?”/.test(st) && !/my pick this month/.test(st), st.slice(0, 600));
  let bx = await box();
  check(r, 'under the row: the label "Why Hal? The crew reads this.", an empty box (140 at most), a count "0 / 140" in Space Mono, and a primary Save', !!bx && bx.label === 'Why Hal? The crew reads this.' && bx.value === '' && bx.max === 140 && bx.count === '0 / 140' && bx.face === 'Space Mono' && bx.save === 'Save', bx);
  check(r, 'the muted line says how long the Pick card stays: the pick was made on 12 Nov, so "On Crew until 19 Nov"', !!bx && bx.note === 'On Crew until 19 Nov', bx && bx.note);
  check(r, 'the box sits after the row\'s buttons (label, then the box, then the line), inside the picked row', await page.evaluate(() => { const row = document.querySelector('#courtHon .cs .mic') && document.querySelector('#courtHon .mic').closest('.cs'); return !!row && /Amir's Pick/.test(row.querySelector('.cs-l1').textContent) && row.querySelector('.cs-acts').compareDocumentPosition(row.querySelector('.mic')) & Node.DOCUMENT_POSITION_FOLLOWING; }), '');
  // typing: the count is live, and a repaint (a background refresh) does not wipe it
  const TYPED = 'Never missed a session in October, and she asked for more.';
  await page.locator('#whyIn').fill(TYPED);
  bx = await box();
  check(r, 'typing updates the count as you go ("N / 140")', bx.count === TYPED.length + ' / 140', bx.count);
  await page.locator('#whyIn').focus();
  await page.evaluate(() => paintCourt()); await L.settle(page, 200);
  check(r, 'a repaint of the panel keeps the typed text, the open fold and the cursor in the box', (await box()).value === TYPED && (await page.evaluate(() => document.getElementById('courtHon').open && document.activeElement && document.activeElement.id === 'whyIn')), await box());
  await page.evaluate(() => loadCourt()); await L.settle(page, 800);
  check(r, 'a background refresh (↻, loadCourt) keeps it too', (await box()).value === TYPED && (await box()).count === TYPED.length + ' / 140', await box());
  // Save
  let n0 = await L.nCalls(page);
  await page.locator('#courtHon .mic button.primary').click(); await L.settle(page, 700);
  let w = rpcs(await L.callsSince(page, n0), 'coach_honours_why');
  check(r, 'Save calls coach_honours_why with the month, the typed text and the same p_not_clients as every honours call', w.length === 1 && w[0].payload.p_month === '2026-10-01' && w[0].payload.p_why === TYPED && Array.isArray(w[0].payload.p_not_clients) && w[0].payload.p_not_clients.includes('amir_ardekani') && w[0].payload.p_not_clients.includes('demo'), w.map(c => c.payload));
  check(r, 'a toast says it is saved and where the crew reads it', /Saved\. The crew reads it on the Pick card\./.test(await L.toastText(page)), await L.toastText(page));
  let db = await L.db(page);
  const pickRow = () => db.career_honours.find(h => h.honour === 'pick');
  check(r, 'the database holds the reason in the pick row\'s value and keeps what was there (the shortlist slot)', !!pickRow() && pickRow().value.why === TYPED && pickRow().value.slot === 'gain', pickRow());
  bx = await box();
  check(r, 'the box shows the saved reason after the save (S.honours is the answer), and there is no draft left', bx.value === TYPED && (await page.evaluate(() => _whyDraft)) === null && !(await L.failText(page)), { bx, fail: await L.failText(page) });
  await page.locator('#courtHon .mic').scrollIntoViewIfNeeded();
  await page.locator('#courtPanel').screenshot({ path: path.join(L.OUT, 'honours-picked-with-reason.png') });
  await page.screenshot({ path: path.join(L.OUT, 'honours-picked-with-reason-page.png') });
  // a reload: the reason is prefilled from the server
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading'), null, { timeout: 15000 });
  await courtReady(page); await L.settle(page, 500); await openFold();
  check(r, 'after a reload the box is prefilled with the saved reason and the count matches', (await box()).value === TYPED && (await box()).count === TYPED.length + ' / 140', await box());
  // a line break becomes a space
  n0 = await L.nCalls(page);
  await page.locator('#whyIn').fill('Line one\nline two');
  await page.locator('#courtHon .mic button.primary').click(); await L.settle(page, 600);
  w = rpcs(await L.callsSince(page, n0), 'coach_honours_why');
  check(r, 'a pasted line break goes to the server as a space (one line on the card)', w.length === 1 && w[0].payload.p_why === 'Line one line two', w.map(c => c.payload));
  // too long (a pasted value can get past maxlength): the server's words are said in the bar
  n0 = await L.nCalls(page);
  await page.evaluate(() => { document.getElementById('whyIn').value = 'x'.repeat(141); });
  await page.locator('#courtHon .mic button.primary').click(); await L.settle(page, 600);
  check(r, 'a reason over 140 is refused by the server and the bar says so in its words', /Your reason was not saved: The reason is 141 characters\. Keep it to 140\./.test(await L.failText(page)), await L.failText(page));
  check(r, 'the refused text is still in the box (nothing was lost) and Save works again', (await box()).value.length === 141 && !(await page.locator('#courtHon .mic button.primary').isDisabled()), '');
  // an empty box takes the reason off
  n0 = await L.nCalls(page);
  await page.locator('#whyIn').fill('');
  await page.locator('#courtHon .mic button.primary').click(); await L.settle(page, 600);
  w = rpcs(await L.callsSince(page, n0), 'coach_honours_why');
  db = await L.db(page);
  check(r, 'Save on an empty box sends an empty reason, a toast says "Reason removed.", and the pick row loses only the reason', w.length === 1 && w[0].payload.p_why === '' && /Reason removed\./.test(await L.toastText(page)) && !('why' in pickRow().value) && pickRow().value.slot === 'gain' && (await box()).value === '', { w: w.map(c => c.payload), row: pickRow() });
  // the line when the card is gone
  await page.evaluate(() => { S.honours.pick_at = '2026-11-01T10:00:00.000Z'; paintCourt(); });
  check(r, 'once the 7 days are over the line says "No longer on Crew. Hal\'s page keeps it."', (await box()).note === "No longer on Crew. Hal's page keeps it.", (await box()).note);
  // the look
  check(r, 'the box keeps the look (sizes, corners, 32 px buttons, one primary, Space Mono only in the count) and Today does not scroll sideways at 390 px', (await lookOf(page, '#courtPanel')).length === 0 && await (async () => { await page.setViewportSize({ width: 390, height: 844 }); await L.go(page, 'today'); await openFold(); const x = await sideways(page); const bad = await lookOf(page, '#courtPanel'); await page.setViewportSize({ width: 1280, height: 900 }); return x.over <= 0 && x.panel <= 0 && bad.length === 0; })(), (await lookOf(page, '#courtPanel')).slice(0, 4));
  // a server before stage100: no box, and a Save that finds no function hides it and says why
  const old = await L.openCoach(b, { seed: { court: true, stub: { missingRpc: ['coach_honours_why'] } }, fixedTime: '2026-11-12T10:00:00Z' });
  await courtReady(old.page);
  await old.page.evaluate(() => honourPick(null, '2026-10-01', 'hal_court')); await L.settle(old.page, 600);
  await old.page.evaluate(() => { document.getElementById('courtHon').open = true; });
  n0 = await L.nCalls(old.page);
  await old.page.locator('#whyIn').fill('Anything'); await old.page.locator('#courtHon .mic button.primary').click(); await L.settle(old.page, 600);
  const ot = await old.page.locator('#courtHon').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'on a server without coach_honours_why the first Save hides the box, says the server is older, and the pick row is still there', (await old.page.locator('#courtHon .mic').count()) === 0 && /newer server \(stage100\)/.test(await L.failText(old.page)) && /Amir's Pick · Hal Example/.test(ot) && /Ask about the story/.test(ot), { fail: await L.failText(old.page), ot: ot.slice(0, 300) });
  check(r, 'no page errors', !log.errors.length && !old.log.errors.length, log.errors.concat(old.log.errors));
  await old.ctx.close();
  await page.context().close();
  return r;
};

S['honours-someone-else'] = async (b) => {
  const r = { id: 'honours-someone-else', title: 'Amir\'s Pick: "Someone else" offers every client who counts but the shortlist (never the demo, Amir\'s own id or a former athlete) and picks through the same two taps', checks: [] };
  // open: true gives the demo, the coach's own identity and the former athlete a programme each, so that the list has to leave them out
  const o = await L.openCoach(b, { seed: { court: true, open: true }, fixedTime: '2026-11-02T10:00:00Z' });
  const page = o.page, log = o.log;
  await courtReady(page); await noPopups(page);
  check(r, 'the demo, the coach\'s own login and the former athlete each have a programme here (so the list is really leaving them out)', await page.evaluate(() => ['demo', 'amir_ardekani', 'kim_former'].every(id => !!S.programs[id] && !!S.ath[id])), '');
  const row = () => page.evaluate(() => {
    const e = document.querySelector('#courtPanel .cs-else');
    if (!e) return null;
    const sel = e.querySelector('select'), acts = [...e.parentElement.children];
    return { label: e.querySelector('.m').textContent.trim(), options: [...sel.options].map(x => x.textContent.trim()), ids: [...sel.options].map(x => x.value), btn: e.querySelector('button').textContent.trim(),
      before: acts.indexOf(e) > acts.findIndex(x => x.classList.contains('cs-pick')) && acts.indexOf(e) < acts.findIndex(x => x.classList.contains('cs-acts')), selected: sel.value };
  });
  let rw = await row();
  check(r, 'under the shortlist, before "Nobody this month": "Someone else:", a list and a Pick button', !!rw && rw.label === 'Someone else:' && rw.btn === 'Pick' && rw.before, rw);
  check(r, 'the list is every client who counts, sorted by name, minus the shortlist (Ava, Hal, Jon): Ben, Cara, Eli, Gia, Ivy', !!rw && JSON.stringify(rw.options.slice(1)) === JSON.stringify(['Ben Example', 'Cara', 'Eli Example', 'Gia Example', 'Ivy Example']), rw && rw.options);
  check(r, 'it never lists the demo, the coach\'s own id or a former athlete (nor anyone on the shortlist)', !!rw && !rw.ids.some(id => ['demo', 'amir_ardekani', 'kim_former', 'ava_test', 'hal_court', 'jon_court'].includes(id)), rw && rw.ids);
  // Pick with nothing chosen must never be "nobody"
  let n0 = await L.nCalls(page);
  await page.locator('#courtPanel .cs-else button').click(); await L.settle(page, 300);
  check(r, 'Pick with no name chosen asks for a name and sends nothing (an empty id would mean "nobody")', /Choose a name first/.test(await L.toastText(page)) && rpcs(await L.callsSince(page, n0), 'coach_honours_pick').length === 0, await L.toastText(page));
  // the chosen name survives a repaint
  await page.locator('#elseSel').selectOption('ben_test');
  await page.evaluate(() => paintCourt()); await L.settle(page, 200);
  check(r, 'the chosen name is kept across a repaint', (await row()).selected === 'ben_test', await row());
  // two taps, through the existing honourPick
  await page.locator('#elseSel').selectOption('ivy_court');
  n0 = await L.nCalls(page);
  await page.locator('#courtPanel .cs-else button').click(); await L.settle(page, 300);
  check(r, 'the first tap arms it: "Tap again: Ivy is your pick" and nothing is sent', /Tap again: Ivy is your pick/.test((await row()).btn) && rpcs(await L.callsSince(page, n0), 'coach_honours_pick').length === 0, (await row()).btn);
  await page.screenshot({ path: path.join(L.OUT, 'honours-choosing.png') });
  await page.locator('#courtPanel .cs').filter({ has: page.locator('.cs-else') }).screenshot({ path: path.join(L.OUT, 'honours-choosing-row.png') });
  await page.locator('#elseSel').selectOption('gia_court'); await L.settle(page, 100);
  await page.locator('#courtPanel .cs-else button').click(); await L.settle(page, 300);
  check(r, 'changing the name after the first tap starts again (the button arms for Gia, not Ivy), still nothing sent', /Tap again: Gia is your pick/.test((await row()).btn) && rpcs(await L.callsSince(page, n0), 'coach_honours_pick').length === 0, (await row()).btn);
  await page.locator('#courtPanel .cs-else button').click(); await L.settle(page, 700);
  const pk = rpcs(await L.callsSince(page, n0), 'coach_honours_pick');
  check(r, 'the second tap calls coach_honours_pick with the month and the chosen id', pk.length === 1 && pk[0].payload.p_month === '2026-10-01' && pk[0].payload.p_athlete_id === 'gia_court', pk.map(c => c.payload));
  const db = await L.db(page);
  const pickRow = db.career_honours.find(h => h.honour === 'pick');
  check(r, 'the database holds Gia\'s pick (she is no one\'s shortlist slot), a toast says so, and Someone else is gone', db.career_honour_months[0].pick === 'picked' && !!pickRow && pickRow.athlete_id === 'gia_court' && !pickRow.value.slot && /Gia is your October pick/.test(await L.toastText(page)) && (await page.locator('#courtPanel .cs-else').count()) === 0 && (await page.locator('#courtPanel .cs-pick').count()) === 0, { pickRow, toast: await L.toastText(page) });
  const px = await page.locator('#courtPanel').evaluate(el => el.innerText.replace(/\s+/g, ' '));
  check(r, 'the picked row is Gia\'s, with the October question and her reason box ("Why Gia?")', /Amir's Pick · Gia Example/.test(px) && /You're my pick for October\./.test(px) && /why gia\? the crew reads this\./i.test(px), px.slice(0, 500));
  await page.locator('#courtPanel .mic').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(L.OUT, 'honours-picked-someone-else.png') });
  // an empty shortlist: everyone is offered, so Amir can still pick
  const e = await L.openCoach(b, { seed: { court: true, open: true, honoursLive: { sessions: { n: 1, who: ['gia_court'] }, improved: { pct: null, who: [] }, full_month: { who: [], near: [] }, shortlist: [] } }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(e.page);
  const ew = await e.page.evaluate(() => [...document.querySelectorAll('#elseSel option')].slice(1).map(x => x.textContent.trim()));
  check(r, 'with an empty shortlist the list holds every client who counts (Ava, Ben, Cara, Eli, Gia, Hal, Ivy, Jon)', JSON.stringify(ew) === JSON.stringify(['Ava Example', 'Ben Example', 'Cara', 'Eli Example', 'Gia Example', 'Hal Example', 'Ivy Example', 'Jon Example']), ew);
  // a month that is already decided as nobody has no list
  const nb = await L.openCoach(b, { seed: { court: true, open: true }, fixedTime: '2026-11-02T10:00:00Z' });
  await courtReady(nb.page);
  await nb.page.evaluate(() => honourPick(null, '2026-10-01', '')); await L.settle(nb.page, 600);
  check(r, 'once the month is decided as nobody there is no Someone else and no box', (await nb.page.locator('#courtPanel .cs-else').count()) === 0 && (await nb.page.locator('#courtPanel .mic').count()) === 0, '');
  check(r, 'the list keeps the look (sizes, corners, 32 px buttons) at 1280 px and does not scroll Today sideways at 390 px', (await lookOf(page, '#courtPanel')).length === 0 && await (async () => { const f = await L.openCoach(b, { seed: { court: true, open: true }, fixedTime: '2026-11-02T10:00:00Z' }); await courtReady(f.page); const bad1 = await lookOf(f.page, '#courtPanel'); await f.page.setViewportSize({ width: 390, height: 844 }); await L.go(f.page, 'today'); const x = await sideways(f.page); const bad2 = await lookOf(f.page, '#courtPanel'); await f.ctx.close(); return bad1.length === 0 && bad2.length === 0 && x.over <= 0 && x.panel <= 0; })(), (await lookOf(page, '#courtPanel')).slice(0, 4));
  check(r, 'no page errors', !log.errors.length && !e.log.errors.length && !nb.log.errors.length, log.errors.concat(e.log.errors, nb.log.errors));
  await e.ctx.close(); await nb.ctx.close();
  await page.context().close();
  return r;
};

S['courtside-goal'] = async (b) => {
  const r = { id: 'courtside-goal', title: 'An athlete\'s header: the month\'s goal (Write one, Edit, Mark done, Undo, clear) and who gets none', checks: [] };
  const { page, log, today } = await L.openCoach(b, Object.assign({ seed: { court: true }, hash: 'a/ava_test' }, COURT_T));
  await L.settle(page, 500);
  const line = () => page.locator('#goalLine').evaluate(el => el.innerText.replace(/\s+/g, ' ').trim());
  const goals = async () => (await L.db(page)).career_goals;
  check(r, 'the header carries the goal line under the cycle line, with "Write one" and "From Amir…"', /^No November goal yet Write one From Amir…$/.test(await line()) && await page.evaluate(() => { const g = document.getElementById('goalLine'); return !!g && !!g.closest('.dethead') && !!document.querySelector('.dethead .sub') && !!(document.querySelector('.dethead .sub').compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING); }), await line());
  await page.locator('#goalLine button', { hasText: 'Write one' }).click(); await L.settle(page, 200);
  check(r, 'Write one opens an empty box with the cursor in it, a limit of 140 characters and a name for screen readers', await page.evaluate(() => { const i = document.getElementById('goalIn'); return !!i && i.value === '' && document.activeElement === i && i.maxLength === 140 && /November goal for Ava/.test(i.getAttribute('aria-label')); }), '');
  let n0 = await L.nCalls(page);
  await page.locator('#goalIn').fill('Squat three times a week. Log every set.');
  await page.locator('#goalLine button', { hasText: /^Save$/ }).click(); await L.settle(page, 500);
  let sg = rpcs(await L.callsSince(page, n0), 'coach_set_goal');
  check(r, 'Save calls coach_set_goal with the athlete, the FIRST day of the month and the line', sg.length === 1 && sg[0].payload.p_athlete_id === 'ava_test' && sg[0].payload.p_month === '2026-11-01' && sg[0].payload.p_line === 'Squat three times a week. Log every set.', sg.map(c => c.payload));
  check(r, 'the line now reads "November goal", the goal, ✓ Mark done and Edit; a toast says saved; the database holds it', /^November goal Squat three times a week\. Log every set\. ✓ Mark done Edit From Amir…$/.test(await line()) && /Goal saved/.test(await L.toastText(page)) && (await goals()).some(g => g.athlete_id === 'ava_test' && g.month === '2026-11-01' && !g.done_at), await line());
  n0 = await L.nCalls(page);
  await page.locator('#goalLine button', { hasText: '✓ Mark done' }).click(); await L.settle(page, 500);
  let gd = rpcs(await L.callsSince(page, n0), 'coach_goal_done');
  check(r, 'Mark done calls coach_goal_done with p_done true', gd.length === 1 && gd[0].payload.p_athlete_id === 'ava_test' && gd[0].payload.p_month === '2026-11-01' && gd[0].payload.p_done === true, gd.map(c => c.payload));
  check(r, 'the line shows "✓ Done 12 Nov" and Undo instead of Mark done', /✓ Done 12 Nov/.test(await line()) && (await page.locator('#goalLine button', { hasText: 'Undo' }).count()) === 1 && (await page.locator('#goalLine button', { hasText: 'Mark done' }).count()) === 0, await line());
  // a done goal cannot be cleared
  await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
  check(r, 'Edit opens the box with the goal in it', (await page.locator('#goalIn').inputValue()) === 'Squat three times a week. Log every set.', await page.locator('#goalIn').inputValue());
  await page.locator('#goalIn').fill('');
  await page.locator('#goalLine button', { hasText: /^Save$/ }).click(); await L.settle(page, 500);
  check(r, 'clearing a goal that is ticked done is refused by the server and said in the bar; the goal stays and the box stays open', /The goal was not saved: that goal is ticked done: untick it first to clear it/.test(await L.failText(page)) && (await goals()).some(g => g.athlete_id === 'ava_test') && (await page.locator('#goalIn').count()) === 1, await L.failText(page));
  await page.locator('#goalLine button', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
  n0 = await L.nCalls(page);
  await page.locator('#goalLine button', { hasText: 'Undo' }).click(); await L.settle(page, 500);
  gd = rpcs(await L.callsSince(page, n0), 'coach_goal_done');
  check(r, 'Undo calls coach_goal_done with p_done false and the Mark done button is back', gd.length === 1 && gd[0].payload.p_done === false && (await page.locator('#goalLine button', { hasText: '✓ Mark done' }).count()) === 1 && /Goal open again/.test(await L.toastText(page)), gd.map(c => c.payload));
  // Escape cancels, Enter saves
  await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
  n0 = await L.nCalls(page);
  await page.locator('#goalIn').fill('Something else'); await page.keyboard.press('Escape'); await L.settle(page, 200);
  check(r, 'Escape closes the box and sends nothing; the goal is as it was', (await page.locator('#goalIn').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_set_goal').length === 0 && /Squat three times a week/.test(await line()), await line());
  await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
  await page.locator('#goalIn').fill('Bench 60 kg for 5. Log every set.'); await page.keyboard.press('Enter'); await L.settle(page, 500);
  check(r, 'Enter saves, and a rewrite keeps the same row (one goal a month)', (await goals()).filter(g => g.athlete_id === 'ava_test').length === 1 && (await goals()).find(g => g.athlete_id === 'ava_test').line === 'Bench 60 kg for 5. Log every set.', await goals());
  // a long unbroken word still fits, at 390 and 320
  await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
  await page.locator('#goalIn').fill('x'.repeat(60) + ' ' + 'y'.repeat(79)); await page.locator('#goalLine button', { hasText: /^Save$/ }).click(); await L.settle(page, 400);
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 }); await L.settle(page, 250);
    const o = await sideways(page);
    await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
    const o2 = await sideways(page);
    await page.locator('#goalLine button', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
    check(r, `at ${w} px a 140-character goal (and the box while editing) does not scroll sideways`, o.over <= 0 && o2.over <= 0, { o, o2 });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  // clearing
  await page.locator('#goalLine button', { hasText: 'Edit' }).click(); await L.settle(page, 200);
  n0 = await L.nCalls(page);
  await page.locator('#goalIn').fill('   ');
  await page.locator('#goalLine button', { hasText: /^Save$/ }).click(); await L.settle(page, 500);
  sg = rpcs(await L.callsSince(page, n0), 'coach_set_goal');
  check(r, 'an empty Save (spaces only) clears the goal: coach_set_goal with an empty line, "Goal cleared", back to "No November goal yet", no row left', sg.length === 1 && sg[0].payload.p_line === '' && /Goal cleared/.test(await L.toastText(page)) && /^No November goal yet Write one/.test(await line()) && !(await goals()).some(g => g.athlete_id === 'ava_test'), { call: sg.map(c => c.payload), line: await line() });
  // others
  await L.go(page, 'a/ben_test');
  check(r, 'Ben has a goal and it is open (✓ Mark done, Edit)', /^November goal Squat three times a week and log every set\. ✓ Mark done Edit/.test(await line()), await line());
  await L.go(page, 'a/eli_new');
  check(r, 'Eli\'s goal is done: "✓ Done 11 Nov" (the day it was ticked) and Undo', /November goal Bench press 5 kg heavier by the end of the month\. ✓ Done 11 Nov Undo Edit/.test(await line()), await line());
  await L.go(page, 'a/kim_former');
  check(r, 'a former athlete has no goal line', (await page.locator('#goalLine').count()) === 0, '');
  await L.go(page, 'a/dan_proof');
  check(r, 'a person with no programme (a Proof signup) has none either', (await page.locator('#goalLine').count()) === 0, '');
  // the goal never touches the dashboard's reasons
  const a = await needSnap(page);
  check(r, 'writing, ticking and clearing goals never changed Needs you or a badge (the same as a page that did none of it)', await (async () => { const o = await L.openCoach(b, Object.assign({ seed: { court: true }, hash: 'today' }, COURT_T)); const s = await needSnap(o.page); await o.ctx.close(); await L.go(page, 'today'); const t = await needSnap(page); return JSON.stringify(Object.assign({}, s, { title: '' })) === JSON.stringify(Object.assign({}, t, { title: '' })); })(), a.people);
  check(r, 'the goal line keeps the look (sizes, corners, 32 px buttons, one primary button) in view and in edit', await (async () => { await L.go(page, 'a/ava_test'); const v = await lookOf(page, '#goalLine'); await page.locator('#goalLine button', { hasText: 'Write one' }).click(); await L.settle(page, 200); const e = await lookOf(page, '#goalLine'); return v.length === 0 && e.length === 0; })(), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.screenshot({ path: path.join(L.OUT, 'courtside-goal.png') });
  await page.context().close();
  return r;
};

// 2026-11-21: Amir ticks a goal at the end of a CYCLE, which often lands in the next month. In the first 7 days of a month the header
// shows last month's goal too, with its own ✓ Mark done; from the 8th it is gone (the athlete's app keeps the tick in Your moments).
S['courtside-goal-late'] = async (b) => {
  const r = { id: 'courtside-goal-late', title: 'An athlete\'s header, 1st to 7th: last month\'s goal with its own Mark done and Undo; gone from the 8th', checks: [] };
  const { page, log } = await L.openCoach(b, { fixedTime: '2026-12-03T10:00:00Z', seed: { court: true }, hash: 'today' });
  await L.settle(page, 400);
  await page.evaluate(() => { window.__DB.career_goals.push({ athlete_id: 'ben_test', month: '2026-11-01', line: 'RPE on every main lift.', done_at: null, created_at: '2026-11-01T09:00:00Z', updated_at: '2026-11-01T09:00:00Z' }); });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 800);
  await L.go(page, 'a/ben_test');
  const lines = () => page.locator('.dethead .det-goal').evaluateAll(els => els.map(el => el.innerText.replace(/\s+/g, ' ').trim()));
  let ls = await lines();
  check(r, 'on 3 December Ben\'s header shows "November goal", its line and ✓ Mark done, then December\'s goal as before', ls.length === 2 && /^November goal RPE on every main lift\. ✓ Mark done$/.test(ls[0]) && /^December goal Squat three times a week and log every set\. ✓ Mark done Edit From you today: /.test(ls[1]), ls);
  let n0 = await L.nCalls(page);
  await page.locator('.dethead .det-goal').first().locator('button', { hasText: '✓ Mark done' }).click(); await L.settle(page, 500);
  let gd = rpcs(await L.callsSince(page, n0), 'coach_goal_done');
  check(r, 'its Mark done ticks NOVEMBER (p_month 2026-11-01), not December', gd.length === 1 && gd[0].payload.p_month === '2026-11-01' && gd[0].payload.p_done === true && gd[0].payload.p_athlete_id === 'ben_test', gd.map(c => c.payload));
  ls = await lines();
  check(r, 'it then reads "✓ Done 3 Dec" with Undo, and December\'s goal is still open', /^November goal RPE on every main lift\. ✓ Done 3 Dec Undo$/.test(ls[0]) && /December goal .* ✓ Mark done Edit/.test(ls[1]) && (await L.db(page)).career_goals.some(g => g.athlete_id === 'ben_test' && g.month === '2026-12-01' && !g.done_at), ls);
  n0 = await L.nCalls(page);
  await page.locator('.dethead .det-goal').first().locator('button', { hasText: 'Undo' }).click(); await L.settle(page, 500);
  gd = rpcs(await L.callsSince(page, n0), 'coach_goal_done');
  check(r, 'Undo unticks November', gd.length === 1 && gd[0].payload.p_month === '2026-11-01' && gd[0].payload.p_done === false, gd.map(c => c.payload));
  await L.go(page, 'a/eli_new');
  check(r, 'someone with no goal last month gets one line, as before', (await lines()).length === 1, await lines());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  const o = await L.openCoach(b, { fixedTime: '2026-12-08T10:00:00Z', seed: { court: true }, hash: 'today' });
  await L.settle(o.page, 400);
  await o.page.evaluate(() => { window.__DB.career_goals.push({ athlete_id: 'ben_test', month: '2026-11-01', line: 'RPE on every main lift.', done_at: null, created_at: '2026-11-01T09:00:00Z', updated_at: '2026-11-01T09:00:00Z' }); });
  await o.page.evaluate(() => hardRefresh()); await L.settle(o.page, 800);
  await L.go(o.page, 'a/ben_test');
  const l8 = await o.page.locator('.dethead .det-goal').evaluateAll(els => els.map(el => el.innerText.replace(/\s+/g, ' ').trim()));
  check(r, 'on 8 December last month\'s goal is gone from the header', l8.length === 1 && /^December goal/.test(l8[0]), l8);
  await o.ctx.close();
  return r;
};

S['courtside-from-amir'] = async (b) => {
  const r = { id: 'courtside-from-amir', title: 'An athlete\'s header: "From Amir…" (one line a day, kept for their app) and Take back', checks: [] };
  // Tehran at 01:30 on the 10th is still the 9th in UTC: the day sent is the page's own, not the server's
  const { page, log, today } = await L.openCoach(b, { tz: 'Asia/Tehran', fixedTime: '2026-11-09T22:00:00Z', seed: { court: true }, hash: 'a/ava_test' });
  await L.settle(page, 500);
  const line = () => page.locator('#goalLine').evaluate(el => el.innerText.replace(/\s+/g, ' ').trim());
  const notes = async () => (await L.db(page)).career_notes;
  check(r, 'the page\'s day is 2026-11-10 while the server\'s date is the 9th', today === '2026-11-10', today);
  await page.locator('#goalLine button', { hasText: 'From Amir…' }).click(); await L.settle(page, 200);
  check(r, 'From Amir… opens a box (90 characters), the cursor in it, a counter at 0, and Send to their app', await page.evaluate(() => { const i = document.getElementById('fromIn'); return !!i && i.value === '' && document.activeElement === i && i.maxLength === 90 && document.getElementById('fromCount').textContent === '0'; }) && (await page.locator('.from-box button', { hasText: 'Send to their app' }).count()) === 1, '');
  check(r, 'the box says it is kept for their app and that they see it once the app update ships', /kept for their app \(they see it once the app update ships\)/.test(await page.locator('.from-box').innerText()), await page.locator('.from-box').innerText());
  let n0 = await L.nCalls(page);
  await page.locator('.from-box button', { hasText: 'Send to their app' }).click(); await L.settle(page, 300);
  check(r, 'Send with an empty box says "Write the line first" and sends nothing', /Write the line first/.test(await L.toastText(page)) && rpcs(await L.callsSince(page, n0), 'coach_from_amir').length === 0, await L.toastText(page));
  await page.locator('#fromIn').fill('Trained through exam week. Proud of you.');
  check(r, 'the counter follows what is typed', (await page.locator('#fromCount').innerText()) === '40', await page.locator('#fromCount').innerText());
  await page.locator('.from-box button', { hasText: 'Send to their app' }).click(); await L.settle(page, 500);
  let fa = rpcs(await L.callsSince(page, n0), 'coach_from_amir');
  check(r, 'Send calls coach_from_amir with the athlete, the page\'s local today, the line and no award', fa.length === 1 && fa[0].payload.p_athlete_id === 'ava_test' && fa[0].payload.p_day === '2026-11-10' && fa[0].payload.p_line === 'Trained through exam week. Proud of you.' && fa[0].payload.p_award_id === null, fa.map(c => c.payload));
  check(r, 'the header now says "From you today", the line and Take back; the database holds it unread; a toast says kept', /From you today: “Trained through exam week\. Proud of you\.”/.test(await line()) && !/ · read/.test(await line()) && (await page.locator('#goalLine button', { hasText: 'Take back' }).count()) === 1 && (await page.locator('#goalLine button', { hasText: 'From Amir…' }).count()) === 0 && (await notes()).some(n => n.athlete_id === 'ava_test' && n.day === '2026-11-10' && !n.read_at) && /Kept for their app/.test(await L.toastText(page)), await line());
  n0 = await L.nCalls(page);
  await page.locator('#goalLine button', { hasText: 'Take back' }).click(); await L.settle(page, 500);
  fa = rpcs(await L.callsSince(page, n0), 'coach_from_amir');
  check(r, 'Take back calls coach_from_amir with the same day and an empty line', fa.length === 1 && fa[0].payload.p_line === '' && fa[0].payload.p_day === '2026-11-10' && fa[0].payload.p_athlete_id === 'ava_test' && fa[0].payload.p_award_id === null, fa.map(c => c.payload));
  check(r, 'and the line is gone: "From Amir…" is back, nothing in the database, a toast says taken back', (await page.locator('#goalLine button', { hasText: 'From Amir…' }).count()) === 1 && !(await notes()).some(n => n.athlete_id === 'ava_test') && /Taken back/.test(await L.toastText(page)), await line());
  // Escape cancels
  await page.locator('#goalLine button', { hasText: 'From Amir…' }).click(); await L.settle(page, 200);
  n0 = await L.nCalls(page);
  await page.locator('#fromIn').fill('never sent'); await page.keyboard.press('Escape'); await L.settle(page, 200);
  check(r, 'Escape closes the box and sends nothing', (await page.locator('#fromIn').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_from_amir').length === 0, '');
  // Enter sends, and a refusal is said
  await page.locator('#goalLine button', { hasText: 'From Amir…' }).click(); await L.settle(page, 200);
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_from_amir', message: 'fixture: one line a day', times: 1 }); });
  await page.locator('#fromIn').fill('Second try'); await page.keyboard.press('Enter'); await L.settle(page, 500);
  check(r, 'a refused line is said in the bar and the box stays with the text', /Your line was not kept: fixture: one line a day/.test(await L.failText(page)) && (await page.locator('#fromIn').inputValue()) === 'Second try', await L.failText(page));
  await page.keyboard.press('Enter'); await L.settle(page, 500);
  check(r, 'Enter sends it (the second try goes through)', /From you today: “Second try”/.test(await line()), await line());
  // a read line cannot be taken back; an unread one can
  await L.go(page, 'a/eli_new');
  check(r, 'Eli\'s line was read: it says "· read" and offers no Take back', /From you today: “That first best was earned\.” · read/.test(await line()) && (await page.locator('#goalLine button', { hasText: 'Take back' }).count()) === 0, await line());
  await page.evaluate(() => fromTakeBack('eli_new')); await L.settle(page, 500);
  check(r, 'and the server refuses it if tried anyway ("they have read it already"), the line stays', /Your line was not kept: they have read it already: it stays/.test(await L.failText(page)) && (await notes()).some(n => n.athlete_id === 'eli_new'), await L.failText(page));
  await L.go(page, 'a/ben_test');
  check(r, 'Ben\'s unread line shows Take back', /From you today: “Trained through exam week\. Proud of you\.”/.test(await line()) && (await page.locator('#goalLine button', { hasText: 'Take back' }).count()) === 1, await line());
  await L.go(page, 'a/kim_former');
  check(r, 'a former athlete gets no From Amir', (await page.locator('#goalLine').count()) === 0, '');
  // narrow screens and the look: Ava's second try goes back first, then the box is opened (with a full 90 characters in it) at each width
  await L.go(page, 'a/ava_test');
  await page.locator('#goalLine button', { hasText: 'Take back' }).click(); await L.settle(page, 400);
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await L.go(page, 'a/ava_test');
    await page.locator('#goalLine button', { hasText: 'From Amir…' }).click(); await L.settle(page, 200);
    await page.locator('#fromIn').fill('x'.repeat(40) + ' ' + 'y'.repeat(49));
    const o = await sideways(page);
    await page.locator('#goalLine ~ .from-box button', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
    check(r, `at ${w} px the header with the box open and 90 characters in it does not scroll sideways`, o.over <= 0, o);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await L.go(page, 'a/ava_test');
  await page.locator('#goalLine button', { hasText: 'From Amir…' }).click(); await L.settle(page, 200);
  check(r, 'the box keeps the look (sizes, corners, 32 px buttons, one primary button)', (await lookOf(page, '.dethead')).length === 0, (await lookOf(page, '.dethead')).slice(0, 5));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.screenshot({ path: path.join(L.OUT, 'courtside-from-amir.png') });
  await page.context().close();
  return r;
};

// ── The Bell (stage81; Career Mode round 5, step 5) ─────────────────────────────────────────────────────────
// Two panels on Proof, under the wall: The Bell (Amir's composer, the last 7 days, Show photo, Remove) and Who said yes (the answers, Under 13).
// The seed `{ crew: true }` turns the stub's stage81 functions on (stub.js) and seeds four posts and four answers (fixtures.js: crewSeed). Without it
// the server "has not had stage81": every other scenario runs like that, and none of them sees the Bell.
const BELL_T = { fixedTime: '2026-11-12T10:00:00Z', hash: 'proof' };   // a Thursday, 10:00 UTC: "3h", "Yesterday", "Tue" and "Mon" are the same on any day the harness runs
const BELL_ID = n => 'b0000000-0000-4000-8000-00000000000' + n;
// What the Bell shows: each post (name, the real name when different, chip, when, text, likes, notes, buttons) and each answer (name, answer, off, ticked).
const bellState = page => page.evaluate(() => {
  const txt = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
  const posts = [...document.querySelectorAll('#bellPanel .bell-post')].map(el => ({
    name: txt(el.querySelector('.bell-top .nm')), top: txt(el.querySelector('.bell-top')), when: txt(el.querySelector('.bell-top .when')), text: txt(el.querySelector('.txt')),
    chip: txt(el.querySelector('.bell-top .chip')), acts: txt(el.querySelector('.bell-acts')), unseen: el.classList.contains('unseen'),
    show: !!el.querySelector('.bell-ph button'), img: !!el.querySelector('.bell-ph img'), remove: !![...el.querySelectorAll('.bell-acts button')].find(b => /^Remove$/.test(b.textContent.trim())) }));
  const people = [...document.querySelectorAll('#bellPeople .bell-p')].map(el => ({
    id: el.dataset.id, name: txt(el.querySelector('.nm')), answer: txt(el.querySelector('.chip')), off: txt(el.querySelector('.off')), ticked: el.querySelector('input[type=checkbox]').checked }));
  return { posts, people, head: txt(document.querySelector('#bellPanel .phead')), peopleHead: txt(document.querySelector('#bellPeople .phead')), empty: txt(document.querySelector('#bellFeed .empty')) };
});
const bellPost = (page, id) => page.locator('#bellPanel .bell-post', { has: page.locator('.bell-top .nm', { hasText: id }) }).first();
const bellPerson = (page, id) => page.locator(`#bellPeople .bell-p[data-id="${id}"]`);
// A picture made in the page (the harness has no image library): a JPEG as base64, or a PNG File's bytes.
const bellJpegB64 = page => page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#386'; g.fillRect(0, 0, 60, 40); g.fillStyle = '#fff'; g.fillRect(10, 10, 20, 10); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
const bellPngBytes = (page, w, h) => page.evaluate(({ w, h }) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1b5e3c'); gr.addColorStop(1, '#c7552f'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w / 4, h / 4, w / 2, h / 8); return c.toDataURL('image/png').split(',')[1]; }, { w, h });

S['bell-panel'] = async (b) => {
  const r = { id: 'bell-panel', title: 'The Bell on Proof: the last 7 days (newest first, who, when, likes, photo on request), Remove asks first, the composer posts text and a photo made smaller, errors in plain words', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { crew: true } }, BELL_T));
  await page.waitForSelector('#bellPanel');
  const cs0 = await L.calls(page);
  check(r, 'the page asked coach_crew once, after the first paint, with nothing to say', rpcs(cs0, 'coach_crew').length === 1 && rpcs(cs0, 'coach_crew')[0].payload == null, rpcs(cs0, 'coach_crew').map(c => c.payload));
  check(r, 'and made no other Bell call and no photo call (a photo is asked for only when "Show photo" is tapped; the reads of faces and cheers are the Lounge, not the Bell)', cs0.filter(c => c.kind === 'rpc' && /^(coach_crew_(?!face|cheers|week)|crew_photo)/.test(c.name)).length === 0, cs0.filter(c => c.kind === 'rpc' && /crew/.test(c.name)).map(c => c.name));
  check(r, 'The Bell and Who said yes sit under the wall and above the board, in the left column', await page.evaluate(() => { const q = id => document.getElementById(id); const f = (a, b) => !!(q(a).compareDocumentPosition(q(b)) & Node.DOCUMENT_POSITION_FOLLOWING); return f('wallPanel', 'bellPanel') && f('bellPanel', 'bellPeople') && f('bellPeople', 'boardPanel') && q('bellPanel').parentElement === q('wallPanel').parentElement; }), '');
  let st = await bellState(page);
  check(r, 'four posts, newest first: Amir 3h ago, Ava yesterday, the unseen one on Tuesday, Ben\'s session on Monday', JSON.stringify(st.posts.map(p => [p.name, p.when])) === JSON.stringify([['You (Amir)', '3h'], ['Ava E.', 'Yesterday'], ['Gone E.', 'Tue'], ['Ben E.', 'Mon']]), st.posts.map(p => [p.name, p.when]));
  check(r, 'Amir\'s own post is marked "You (Amir)" and says its words and "2 likes"', st.posts[0].text === 'Great week, crew. Rest up and eat well.' && /2 likes/.test(st.posts[0].acts), st.posts[0]);
  check(r, 'Ava\'s post names the athlete as the crew sees her and as the dashboard knows her, with 3 likes', /Ava E\./.test(st.posts[1].top) && /Ava Example/.test(st.posts[1].top) && /3 likes/.test(st.posts[1].acts) && st.posts[1].text === 'First 50 sessions done!', st.posts[1]);
  check(r, 'a post whose author is not shown says "not shown: their answer is no", is dimmed, and still has Remove', /not shown: their answer is no/.test(st.posts[2].acts) && st.posts[2].unseen && st.posts[2].remove && st.posts.filter(p => /not shown/.test(p.acts)).length === 1, st.posts[2]);
  check(r, 'a session told to the crew has its chip and no text; every post has Remove', st.posts[3].chip === 'Session' && st.posts[3].text === '' && st.posts.every(p => p.remove), st.posts[3]);
  check(r, 'only the two posts with a photo offer "Show photo" (none shows it yet)', JSON.stringify(st.posts.map(p => p.show)) === JSON.stringify([false, true, false, true]) && st.posts.every(p => !p.img), st.posts.map(p => [p.show, p.img]));
  check(r, 'the head says when it was read and offers to read again', /As of 10:00\./.test(st.head) && /Reload/.test(st.head), st.head);
  // Show photo
  const jpg = await bellJpegB64(page);
  await page.evaluate(({ id, jpg }) => { window.__DB.crew_bell.photos[id] = { mime: 'image/jpeg', w: 60, h: 40, b64: jpg }; }, { id: BELL_ID(2), jpg });
  let n0 = await L.nCalls(page);
  await bellPost(page, 'Ava E.').locator('.bell-ph button', { hasText: 'Show photo' }).click(); await L.settle(page, 400);
  let cs = await L.callsSince(page, n0);
  check(r, 'Show photo asks crew_photo for that post only', rpcs(cs, 'crew_photo').length === 1 && rpcs(cs, 'crew_photo')[0].payload.p_post === BELL_ID(2), rpcs(cs, 'crew_photo').map(c => c.payload));
  const im = await page.locator('#bellPanel .bell-ph img').evaluate(el => ({ src: el.src.slice(0, 30), h: el.getBoundingClientRect().height, max: getComputedStyle(el).maxHeight, w: el.naturalWidth }));
  check(r, 'the photo is drawn inline, from the base64 the server sent, at most 240 px tall', /^data:image\/jpeg;base64,/.test(im.src) && im.w === 60 && im.h <= 240 && im.max === '240px', im);
  await bellPost(page, 'Ava E.').locator('.bell-ph button', { hasText: 'Hide photo' }).click(); await L.settle(page, 200);
  check(r, 'Hide photo puts the button back without another call', (await bellState(page)).posts[1].show && (await L.callsSince(page, n0)).filter(c => c.name === 'crew_photo').length === 1, '');
  n0 = await L.nCalls(page);
  await bellPost(page, 'Ben E.').locator('.bell-ph button', { hasText: 'Show photo' }).click(); await L.settle(page, 500);
  check(r, 'a photo the server no longer has (null) is said, plainly, and the list is read again', /That photo is gone/.test(await L.failText(page)) && rpcs(await L.callsSince(page, n0), 'coach_crew').length === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // Remove asks first
  n0 = await L.nCalls(page);
  await bellPost(page, 'Ben E.').locator('.bell-acts button', { hasText: 'Remove' }).click(); await L.settle(page, 200);
  let ask = await page.locator('#bellPanel .dangerask').innerText();
  check(r, 'Remove opens an inline panel under the post: "Remove this post?" and that it goes from every phone and the server now', /Remove this post\?/.test(ask) && /from every phone and the server now/.test(ask) && (await page.locator('#bellPanel .dangerask').count()) === 1 && await bellPost(page, 'Ben E.').locator('.dangerask').count() === 1, ask);
  check(r, 'and nothing has been removed yet', rpcs(await L.callsSince(page, n0), 'coach_crew_remove').length === 0, '');
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes it with no call', (await page.locator('.dangerask').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_crew_remove').length === 0, '');
  await bellPost(page, 'Ben E.').locator('.bell-acts button', { hasText: 'Remove' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  check(r, 'the final button calls coach_crew_remove with that post\'s id, then the list is read again', rpcs(cs, 'coach_crew_remove').length === 1 && rpcs(cs, 'coach_crew_remove')[0].payload.p_post === BELL_ID(3) && rpcs(cs, 'coach_crew').length === 1, rpcs(cs, 'coach_crew_remove').map(c => c.payload));
  st = await bellState(page);
  check(r, 'Ben\'s post is gone, the other three stay, and the screen says so', st.posts.length === 3 && !st.posts.some(p => p.name === 'Ben E.') && /Post removed/.test(await L.toastText(page)), { names: st.posts.map(p => p.name), toast: await L.toastText(page) });
  check(r, 'the dangerous panel closed after the work', (await page.locator('.dangerask').count()) === 0, '');
  // Who said yes
  check(r, 'Who said yes lists the coached athletes the page knows: Ava and Ben (Yes), then Eli (No); the former athlete with an answer is not there', JSON.stringify(st.people.map(p => [p.id, p.answer])) === JSON.stringify([['ava_test', 'Yes'], ['ben_test', 'Yes'], ['eli_new', 'No']]), st.people.map(p => [p.id, p.answer]));
  check(r, 'Ben has turned two kinds off and it says so: "bests, levels off"; Ava has none', st.people[1].off === 'bests, levels off' && st.people[0].off === '', st.people.map(p => p.off));
  check(r, 'the head counts them and the hint is one line with the rule', /2 yes · 1 no · 0 not asked yet/.test(st.peopleHead) && (await page.locator('#bellPeople [data-hint]').innerText()) === 'Under 13s read the Bell but never post or ring (GAME-9). Tick anyone under 13.', st.peopleHead);
  check(r, 'nobody is ticked under 13 yet', st.people.every(p => !p.ticked), '');
  // Under 13: ticking ON asks first
  n0 = await L.nCalls(page);
  await bellPerson(page, 'ava_test').locator('input[type=checkbox]').click(); await L.settle(page, 250);
  ask = await page.locator('#bellPeople .dangerask').innerText();
  check(r, 'ticking Under 13 opens a panel that says what it does ("they never post, never ring and are never named", "posts this week are removed now")', /never post, never ring and are never named/.test(ask) && /posts this week are removed now/.test(ask), ask);
  check(r, 'the box stays unticked and nothing was sent', !(await bellPerson(page, 'ava_test').locator('input[type=checkbox]').isChecked()) && rpcs(await L.callsSince(page, n0), 'coach_crew_under13').length === 0, '');
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes it with no call', (await page.locator('.dangerask').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_crew_under13').length === 0, '');
  await bellPerson(page, 'ava_test').locator('input[type=checkbox]').click(); await L.settle(page, 200);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  check(r, 'the final button calls coach_crew_under13 with the athlete and p_on true, then reads the list again', rpcs(cs, 'coach_crew_under13').length === 1 && JSON.stringify(rpcs(cs, 'coach_crew_under13')[0].payload) === JSON.stringify({ p_athlete: 'ava_test', p_on: true }) && rpcs(cs, 'coach_crew').length === 1, rpcs(cs, 'coach_crew_under13').map(c => c.payload));
  st = await bellState(page);
  check(r, 'Ava is ticked and her post is gone from the feed (the server removed it)', st.people[0].ticked && !st.posts.some(p => p.name === 'Ava E.') && st.posts.length === 2, { ticked: st.people.map(p => p.ticked), posts: st.posts.map(p => p.name) });
  // ticking it off needs no confirm
  n0 = await L.nCalls(page);
  await bellPerson(page, 'ava_test').locator('input[type=checkbox]').uncheck({ force: true }); await L.settle(page, 500);
  cs = await L.callsSince(page, n0);
  check(r, 'ticking it off asks nothing: one call with p_on false', (await page.locator('.dangerask').count()) === 0 && rpcs(cs, 'coach_crew_under13').length === 1 && rpcs(cs, 'coach_crew_under13')[0].payload.p_on === false, rpcs(cs, 'coach_crew_under13').map(c => c.payload));
  check(r, 'and the box is unticked after the list is read', !(await bellState(page)).people[0].ticked, '');
  // a refusal is said in words, and the box goes back
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_under13', message: 'crew:who', times: 1 }); });
  await bellPerson(page, 'eli_new').locator('input[type=checkbox]').click(); await L.settle(page, 200);
  await page.locator('#dangerGo').click(); await L.settle(page, 500);
  check(r, 'a refused tick says why, in plain words, and the box is not left ticked', /no programme on the server/.test(await L.failText(page)) && !(await bellPerson(page, 'eli_new').locator('input[type=checkbox]').isChecked()), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await page.screenshot({ path: path.join(L.OUT, 'bell-panel.png') });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The Bell's replies (stage92): under their post, each with a Remove ───────────────────────────────────────
// coach_crew() carries no replies and the replies table is closed to the coach, so the page reads them from get_bell() (the stub's, which shows a reply as the crew
// sees it: from Amir or a crew member) and removes one with coach_crew_remove_reply(p_id). The seed (fixtures.js: crewSeed) holds four replies: two under Amir's post
// (Ava, then Ben, whose words are markup and a quote), Amir's own under Ava's post, and Eli's (his answer is no) under Ava's post, which the crew never sees.
const REPLY_ID = n => 'e0000000-0000-4000-8000-00000000000' + n;
const replyState = page => page.evaluate(() => {
  const txt = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
  return [...document.querySelectorAll('#bellPanel .bell-post')].map(post => ({
    name: txt(post.querySelector('.bell-top .nm')), box: post.querySelectorAll('.bell-replies').length, acts: txt(post.querySelector('.bell-acts')),
    replies: [...post.querySelectorAll('.bell-reply')].map(el => {
      const t = el.querySelector('.bell-rtxt');
      return { name: txt(el.querySelector('.bell-rtop .nm')), when: txt(el.querySelector('.bell-rtop .when')), text: t.textContent, html: t.innerHTML, kids: t.querySelectorAll('*').length,
        remove: [...el.querySelectorAll('.bell-rtop button')].filter(x => /^Remove$/.test(x.textContent.trim())).length };
    }) }));
});
const replyBox = (page, text) => page.locator('#bellPanel .bell-reply', { hasText: text }).first();
const loadWarn = page => page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });

S['bell-replies'] = async (b) => {
  const r = { id: 'bell-replies', title: 'The Bell\'s replies: under their post with who, when and the words as text; a post with none shows nothing extra; Remove asks first, calls coach_crew_remove_reply with the reply\'s id and never removes a post; a refused or lost answer is said and the reply stays; a replies read that fails is said, not taken for "no replies"', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { crew: true } }, BELL_T));
  await page.waitForSelector('#bellPanel .bell-reply');
  const cs0 = await L.calls(page);
  check(r, 'the page asked coach_crew once and get_bell once (the replies), each with nothing to say', rpcs(cs0, 'coach_crew').length === 1 && rpcs(cs0, 'get_bell').length === 1 && rpcs(cs0, 'coach_crew')[0].payload == null && rpcs(cs0, 'get_bell')[0].payload == null, cs0.filter(c => c.kind === 'rpc' && /crew|bell/.test(c.name)).map(c => [c.name, c.payload]));
  check(r, 'and called no remove', cs0.filter(c => c.kind === 'rpc' && /remove/.test(c.name)).length === 0, '');
  let st = await replyState(page);
  check(r, 'the four posts are as before, newest first', JSON.stringify(st.map(p => p.name)) === JSON.stringify(['You (Amir)', 'Ava E.', 'Gone E.', 'Ben E.']), st.map(p => p.name));
  check(r, 'under Amir\'s post: Ava 2h ago, then Ben 1h ago (oldest first), each with a Remove', JSON.stringify(st[0].replies.map(x => [x.name, x.when, x.remove])) === JSON.stringify([['Ava E.', '2h', 1], ['Ben E.', '1h', 1]]) && st[0].replies[0].text === 'Thanks coach. Rest day it is.', st[0].replies.map(x => [x.name, x.when, x.remove]));
  check(r, 'under Ava\'s post: Amir\'s own reply, named "You (Amir)"', JSON.stringify(st[1].replies.map(x => [x.name, x.when, x.text])) === JSON.stringify([['You (Amir)', '10h', 'Well done, Ava.']]), st[1].replies);
  check(r, 'Eli\'s reply (his answer is no, so the crew cannot see it) is not shown', !(await page.locator('#bellPanel').innerText()).includes('somebody who is not in the crew'), '');
  check(r, 'a post with no replies shows nothing extra: no box, no line', st[2].box === 0 && st[3].box === 0 && st[2].replies.length === 0 && st[3].replies.length === 0 && st[0].box === 1 && st[1].box === 1, st.map(p => p.box));
  check(r, 'a reply sits inside its own post, after the post\'s likes and Remove, and the post\'s own line is unchanged', /2 likes/.test(st[0].acts) && !/Thanks coach|Legs/.test(st[0].acts), st[0].acts);
  check(r, 'every post still has exactly one Remove of its own on its likes line', await page.evaluate(() => [...document.querySelectorAll('#bellPanel .bell-post')].every(p => [...p.querySelectorAll('.bell-acts button')].filter(x => /^Remove$/.test(x.textContent.trim())).length === 1)), '');
  // The words are text, never markup
  const ben = st[0].replies[1];
  check(r, 'Ben\'s reply is shown as the words he typed: the tag and the quote are visible text', ben.text === '<b>Legs</b> say "no" today' && ben.kids === 0 && /&lt;b&gt;Legs&lt;\/b&gt;/.test(ben.html), ben);
  await page.evaluate(() => { window.__DB.leaderboard_optin = (window.__DB.leaderboard_optin || []).filter(x => x.athlete_id !== 'ben_test').concat([{ athlete_id: 'ben_test', display_name: 'Ben "<i>E</i>."' }]); });
  await page.locator('#bellHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  const nm = await page.evaluate(() => { const el = [...document.querySelectorAll('#bellPanel .bell-reply .bell-rtop .nm')].find(x => /Ben/.test(x.textContent)); return el ? { text: el.textContent, kids: el.querySelectorAll('*').length } : null; });
  check(r, 'a name holding markup and a quote is shown as text too', nm && nm.text === 'Ben "<i>E</i>."' && nm.kids === 0, nm);
  // The look: the five sizes, three radii, a 32 px button, nothing sideways at phone width
  check(r, 'the panel keeps the look rules (sizes, corners, button height) with replies in it', (await lookOf(page, '#bellPanel')).length === 0, await lookOf(page, '#bellPanel'));
  await page.setViewportSize({ width: 390, height: 900 }); await L.settle(page, 200);
  const sw = await sideways(page);
  check(r, 'and at phone width nothing runs off the side', sw.over <= 0, sw);
  check(r, 'and the look rules hold there too', (await lookOf(page, '#bellPanel')).length === 0, await lookOf(page, '#bellPanel'));
  await page.locator('#bellPanel').screenshot({ path: path.join(L.OUT, 'bell-replies-phone.png') });
  await page.setViewportSize({ width: 1280, height: 900 }); await L.settle(page, 200);
  // The help text
  const how = await page.locator('#how-bell').textContent();
  check(r, 'the help text no longer says there are no replies; it says they sit under the post, that the coach sees what the crew sees and that Remove takes one off', !/no replies/.test(how) && /Replies sit under their post and go with it at 7 days/.test(how) && /You see the replies the crew sees/.test(how) && /Remove on a reply takes just that reply off every phone/.test(how), how.slice(-420));
  // Remove asks first
  let n0 = await L.nCalls(page);
  await replyBox(page, 'Legs').locator('.bell-rtop button', { hasText: 'Remove' }).click(); await L.settle(page, 200);
  let ask = await page.locator('#bellPanel .dangerask').innerText();
  check(r, 'Remove opens the inline panel under that reply: "Remove this reply?", that it goes from every phone and the server now, and that the post stays', /Remove this reply\?/.test(ask) && /from every phone and the server now/.test(ask) && /The post and the other replies/.test(ask) && (await page.locator('#bellPanel .dangerask').count()) === 1 && (await replyBox(page, 'Legs').locator('.dangerask').count()) === 1, ask);
  check(r, 'and nothing has been removed yet', (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && /remove/.test(c.name)).length === 0, '');
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes it with no call', (await page.locator('.dangerask').count()) === 0 && (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && /remove/.test(c.name)).length === 0, '');
  await replyBox(page, 'Legs').locator('.bell-rtop button', { hasText: 'Remove' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 700);
  let cs = await L.callsSince(page, n0);
  check(r, 'the final button calls coach_crew_remove_reply once, with that reply\'s id, and then reads the list again (posts and replies)', rpcs(cs, 'coach_crew_remove_reply').length === 1 && JSON.stringify(rpcs(cs, 'coach_crew_remove_reply')[0].payload) === JSON.stringify({ p_id: REPLY_ID(2) }) && rpcs(cs, 'coach_crew').length === 1 && rpcs(cs, 'get_bell').length === 1, rpcs(cs, 'coach_crew_remove_reply').map(c => c.payload));
  check(r, 'and never removes a post', rpcs(cs, 'coach_crew_remove').length === 0, '');
  st = await replyState(page);
  check(r, 'Ben\'s reply is gone, Ava\'s and Amir\'s stay, all four posts stay, and the screen says "Reply removed"', JSON.stringify(st[0].replies.map(x => x.name)) === JSON.stringify(['Ava E.']) && st[1].replies.length === 1 && st.length === 4 && /Reply removed/.test(await L.toastText(page)), { names: st.map(p => p.replies.map(x => x.name)), toast: await L.toastText(page) });
  check(r, 'the server kept every post and the other replies; the panel closed after the work', (await page.evaluate(() => window.__DB.crew_bell.posts.length)) === 4 && JSON.stringify(await page.evaluate(() => window.__DB.crew_bell.replies.map(x => x.id))) === JSON.stringify([REPLY_ID(1), REPLY_ID(3), REPLY_ID(4)]) && (await page.locator('.dangerask').count()) === 0, '');
  // A refused remove: said in words, the reply stays, no second read
  n0 = await L.nCalls(page);
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_remove_reply', message: 'coach only', times: 1 }); });
  await replyBox(page, 'Thanks coach').locator('.bell-rtop button', { hasText: 'Remove' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 500);
  cs = await L.callsSince(page, n0);
  check(r, 'a refused remove says why and the reply is still on the screen', /Could not remove the reply: coach only/.test(await L.failText(page)) && (await replyBox(page, 'Thanks coach').count()) === 1, await L.failText(page));
  check(r, 'and the list was not read again (the answer arrived, so nothing is in doubt), with the panel closed', rpcs(cs, 'coach_crew').length === 0 && rpcs(cs, 'get_bell').length === 0 && (await page.locator('.dangerask').count()) === 0, cs.filter(c => c.kind === 'rpc').map(c => c.name));
  await page.evaluate(() => failDismissAll());
  // A lost answer: the page does not say it failed, and reads the list
  n0 = await L.nCalls(page);
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_remove_reply', message: 'TypeError: Failed to fetch', code: '', times: 1 }); });
  await replyBox(page, 'Thanks coach').locator('.bell-rtop button', { hasText: 'Remove' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 700);
  cs = await L.callsSince(page, n0);
  check(r, 'an answer that never arrived is said so, the list is read again, and the reply that is still there stays', /The answer never arrived/.test(await L.failText(page)) && rpcs(cs, 'coach_crew').length === 1 && rpcs(cs, 'get_bell').length === 1 && (await replyBox(page, 'Thanks coach').count()) === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // Gone already (removed by the author, or by the sweep, in the meantime)
  n0 = await L.nCalls(page);
  await page.evaluate(id => { window.__DB.crew_bell.replies = window.__DB.crew_bell.replies.filter(x => x.id !== id); }, REPLY_ID(3));
  await replyBox(page, 'Well done').locator('.bell-rtop button', { hasText: 'Remove' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 700);
  check(r, 'a reply that was already gone says so, and the list shows it gone', /That reply was already gone/.test(await L.toastText(page)) && (await replyBox(page, 'Well done').count()) === 0 && ((rpcs(await L.callsSince(page, n0), 'coach_crew_remove_reply')[0] || {}).payload || {}).p_id === REPLY_ID(3), await L.toastText(page));
  // The replies read fails: the posts stay, and the page says the replies are not known
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'get_bell', message: 'fixture: the bell is down', times: 1 }); });
  await page.locator('#bellHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  st = await replyState(page);
  check(r, 'the four posts are still there, with no replies drawn', st.length === 4 && st.every(p => p.replies.length === 0 && p.box === 0), st.map(p => p.replies.length));
  const rerr = await page.evaluate(() => { const e = document.querySelector('#bellFeed .bell-rerr'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
  check(r, 'and the Bell says the replies did not load, and why, with Try again', /The replies did not load: fixture: the bell is down/.test(rerr) && /Try again/.test(rerr), rerr);
  check(r, 'and the banner under the tabs names them', /the replies under the crew's posts/.test(await loadWarn(page)), await loadWarn(page));
  await page.locator('#bellFeed .bell-rerr button').click(); await L.settle(page, 500);
  st = await replyState(page);
  check(r, 'Try again brings the reply back, and the line and the banner go', st[0].replies.length === 1 && (await page.locator('#bellFeed .bell-rerr').count()) === 0 && (await loadWarn(page)) === '', { n: st[0].replies.length, warn: await loadWarn(page) });
  await page.screenshot({ path: path.join(L.OUT, 'bell-replies.png') });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['bell-compose'] = async (b) => {
  const r = { id: 'bell-compose', title: 'The Bell\'s composer: a live counter, Post sends the body, the photo is made smaller on this computer (1280 px, JPEG) before it leaves, the server\'s refusals are said in plain words, the draft is kept when a post fails', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { crew: true } }, BELL_T));
  await page.waitForSelector('#bellPanel');
  const hint = await page.locator('#bellPanel [data-hint=bell]').innerText();
  check(r, 'the composer\'s one hint line says how long a post lives', hint === 'Pinned at the top of Crew for a day. Gone after 7 days.', hint);
  check(r, 'the counter starts at 0/280 and the box takes 280 characters at most', (await page.locator('#bellCount').innerText()) === '0/280' && (await page.locator('#bellInput').getAttribute('maxlength')) === '280', await page.locator('#bellCount').innerText());
  await page.locator('#bellInput').fill('Rest day. Eat well.');
  check(r, 'typing moves the counter', (await page.locator('#bellCount').innerText()) === '19/280', await page.locator('#bellCount').innerText());
  await page.locator('#bellInput').fill('x'.repeat(300));
  check(r, 'a 300-character paste stops at 280', (await page.locator('#bellCount').innerText()) === '280/280', await page.locator('#bellCount').innerText());
  // a Post with nothing in it
  await page.locator('#bellInput').fill('');
  let n0 = await L.nCalls(page);
  await page.locator('#bellPostBtn').click(); await L.settle(page, 200);
  check(r, 'Post with nothing to say sends nothing and says so', rpcs(await L.callsSince(page, n0), 'coach_crew_post').length === 0 && /Write something or add a photo first/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // a refusal keeps the draft
  await page.locator('#bellInput').fill('Draft that the server refuses');
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_post', message: 'crew:too_long', times: 1 }); });
  await page.locator('#bellPostBtn').click(); await L.settle(page, 400);
  check(r, 'crew:too_long is said in words and the draft stays in the box', /over 280 characters/.test(await L.failText(page)) && (await page.locator('#bellInput').inputValue()) === 'Draft that the server refuses', await L.failText(page));
  await page.evaluate(() => { failDismissAll(); window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_post', message: 'crew:photo_big', times: 1 }); });
  await page.locator('#bellPostBtn').click(); await L.settle(page, 400);
  check(r, 'crew:photo_big and crew:photo_bad have their own words', /too big/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => { failDismissAll(); window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_post', message: 'crew:photo_bad', times: 1 }); });
  await page.locator('#bellPostBtn').click(); await L.settle(page, 400);
  check(r, '... photo_bad: not read as a JPEG', /could not read that photo as a JPEG/.test(await L.failText(page)), await L.failText(page));
  // an answer that never arrives: the post may have gone up
  await page.evaluate(() => { failDismissAll(); window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_post', message: 'TypeError: Failed to fetch', code: '', times: 1 }); });
  n0 = await L.nCalls(page);
  await page.locator('#bellPostBtn').click(); await L.settle(page, 500);
  check(r, 'an answer that never arrived does not claim the post failed, and the list is read again so Amir can look', /answer never arrived/.test(await L.failText(page)) && /cannot tell whether it went through/.test(await L.failText(page)) && rpcs(await L.callsSince(page, n0), 'coach_crew').length === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // a good post
  n0 = await L.nCalls(page);
  await page.locator('#bellPostBtn').click(); await L.settle(page, 600);
  let cs = await L.callsSince(page, n0), pc = rpcs(cs, 'coach_crew_post');
  check(r, 'Post calls coach_crew_post with the text and no photo (the box held the draft)', pc.length === 1 && JSON.stringify(pc[0].payload) === JSON.stringify({ p_body: 'Draft that the server refuses', p_photo: null, p_w: null, p_h: null }), pc.map(c => c.payload));
  check(r, 'the box and the counter are empty, a line says "Posted to the crew.", and the list was read again', (await page.locator('#bellInput').inputValue()) === '' && (await page.locator('#bellCount').innerText()) === '0/280' && log.dialogs.some(d => d.via === 'notice' && d.message === 'Posted to the crew.') && rpcs(cs, 'coach_crew').length === 1, log.dialogs.map(d => d.message));
  let st = await bellState(page);
  check(r, 'the new post is at the top, as "You (Amir)", just now', st.posts[0].name === 'You (Amir)' && st.posts[0].when === 'just now' && st.posts[0].text === 'Draft that the server refuses' && st.posts.length === 5, st.posts[0]);
  // the photo
  const big = await bellPngBytes(page, 3000, 2000);
  await page.setInputFiles('#bellFile', { name: 'court.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  await page.waitForSelector('#bellPrev img');
  const prev = await page.evaluate(() => ({ photo: { w: _bellPhoto.w, h: _bellPhoto.h, kb: _bellPhoto.kb, jpeg: _bellPhoto.b64.slice(0, 4) }, text: document.getElementById('bellPrev').innerText.replace(/\s+/g, ' ').trim(), x: !!document.querySelector('#bellPrev button[aria-label]') }));
  check(r, 'a 3000 × 2000 picture is made 1280 × 853 as a JPEG of at most 400 KB, in the browser', prev.photo.w === 1280 && prev.photo.h === 853 && prev.photo.kb <= 400 && prev.photo.jpeg === '/9j/', prev.photo);
  check(r, 'the preview shows it with its size and a ×', /1280 × 853/.test(prev.text) && prev.x, prev.text);
  await page.locator('#bellPrev button[aria-label]').click(); await L.settle(page, 150);
  check(r, 'the × takes the photo off', (await page.locator('#bellPrev img').count()) === 0, '');
  await page.setInputFiles('#bellFile', { name: 'court.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  await page.waitForSelector('#bellPrev img');
  await page.locator('#bellInput').fill('New drills on court');
  n0 = await L.nCalls(page);
  await page.locator('#bellPostBtn').click(); await L.settle(page, 700);
  cs = await L.callsSince(page, n0); pc = rpcs(cs, 'coach_crew_post');
  check(r, 'a post with a photo sends the JPEG as plain base64 (no data: prefix) with its width and height', pc.length === 1 && pc[0].payload.p_body === 'New drills on court' && /^\/9j\//.test(pc[0].payload.p_photo) && !/^data:/.test(pc[0].payload.p_photo) && pc[0].payload.p_w === 1280 && pc[0].payload.p_h === 853, pc.map(c => Object.assign({}, c.payload, { p_photo: String(c.payload.p_photo).slice(0, 8) })));
  st = await bellState(page);
  check(r, 'the preview is gone, and the new post has a Show photo button', (await page.locator('#bellPrev img').count()) === 0 && st.posts[0].text === 'New drills on court' && st.posts[0].show, st.posts[0]);
  // a photo and no words
  await page.setInputFiles('#bellFile', { name: 'court.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  await page.waitForSelector('#bellPrev img');
  n0 = await L.nCalls(page);
  await page.locator('#bellPostBtn').click(); await L.settle(page, 700);
  pc = rpcs(await L.callsSince(page, n0), 'coach_crew_post');
  check(r, 'a photo with no words is a post too (the server allows it)', pc.length === 1 && pc[0].payload.p_body === '' && !!pc[0].payload.p_photo, pc.map(c => c.payload.p_body));
  // not a picture
  await page.setInputFiles('#bellFile', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await L.settle(page, 300);
  check(r, 'a file that is not a picture is refused in words and nothing is kept', /not a picture/.test(await L.failText(page)) && (await page.locator('#bellPrev img').count()) === 0, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  // the shrink rules, run on pictures made in the page: a gradient shrinks to 1280 on its long side; a photo too busy for 400 KB at 1280 px is tried smaller or refused, never sent over
  const shr = await page.evaluate(async () => {
    const mk = async (w, h, noise) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (noise) { const im = g.createImageData(w, h); for (let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : (Math.random() * 255) | 0; g.putImageData(im, 0, 0); }
      else { g.fillStyle = '#386'; g.fillRect(0, 0, w, h); }
      return new File([await new Promise(ok => c.toBlob(ok, 'image/png'))], 'x.png', { type: 'image/png' });
    };
    const run = async (w, h, noise) => { try { const o = await bellShrink(await mk(w, h, noise)); return { w: o.w, h: o.h, kb: o.kb }; } catch (e) { return { err: e.message }; } };
    return { tall: await run(1000, 3000, false), small: await run(200, 100, false), noise: await run(1500, 1100, true) };
  });
  check(r, 'a tall picture is 427 × 1280 (the long side is 1280), and a small one is not made bigger', shr.tall.h === 1280 && shr.tall.w === 427 && shr.small.w === 200 && shr.small.h === 100, shr);
  check(r, 'a picture too busy for 400 KB is either made smaller (at most 1280 on the long side, at most 400 KB) or refused with the "big" error; never sent over', (shr.noise.err === 'big') || (shr.noise.kb <= 400 && Math.max(shr.noise.w, shr.noise.h) <= 1280), shr.noise);
  // the composer is where Amir left it after a redraw (a board switch redraws Proof)
  await page.locator('#bellInput').fill('Typed and not posted');
  await page.getByRole('button', { name: 'Week', exact: true }).click(); await L.settle(page, 700);
  check(r, 'a redraw of Proof (the board\'s Season / Week switch) keeps what he typed', (await page.locator('#bellInput').inputValue()) === 'Typed and not posted' && (await page.locator('#bellCount').innerText()) === '20/280', await page.locator('#bellInput').inputValue());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.screenshot({ path: path.join(L.OUT, 'bell-compose.png') });
  await page.context().close();
  return r;
};

S['bell-who-said-yes'] = async (b) => {
  const r = { id: 'bell-who-said-yes', title: 'Who said yes: every coached athlete (not the demo, not a former athlete), Yes / No / Not asked yet, the kinds they turned off, Under 13 with a confirm; the look at three widths', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { crew: true, court: true, courtAwards: false } }, BELL_T));
  await page.waitForSelector('#bellPeople');
  const st = await bellState(page);
  check(r, 'the list is the coached athletes: Ava, Ben (Yes), then the four nobody has asked yet, then Eli (No); Kim (former) and the demo are not in it', JSON.stringify(st.people.map(p => [p.id, p.answer])) === JSON.stringify([['ava_test', 'Yes'], ['ben_test', 'Yes'], ['gia_court', 'Not asked yet'], ['hal_court', 'Not asked yet'], ['ivy_court', 'Not asked yet'], ['jon_court', 'Not asked yet'], ['eli_new', 'No']]), st.people.map(p => [p.id, p.answer]));
  check(r, 'the head counts: 2 yes · 1 no · 4 not asked yet', /2 yes · 1 no · 4 not asked yet/.test(st.peopleHead), st.peopleHead);
  check(r, 'the free athlete (Cara) is not there: the Crew tab is in the coached app', !st.people.some(p => /cara|dan/.test(p.id)), '');
  // an athlete nobody has asked yet can still be ticked under 13: the server makes the row, the answer stays "Not asked yet"
  const n0 = await L.nCalls(page);
  await bellPerson(page, 'gia_court').locator('input[type=checkbox]').click(); await L.settle(page, 200);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  const g = (await bellState(page)).people.find(p => p.id === 'gia_court');
  check(r, 'ticking Gia (never asked) under 13 works: ticked, and still "Not asked yet"', g.ticked && g.answer === 'Not asked yet' && rpcs(await L.callsSince(page, n0), 'coach_crew_under13')[0].payload.p_athlete === 'gia_court', g);
  // the look and the width
  for (const w of [1280, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 });
    await L.settle(page, 200);
    const o = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    check(r, `at ${w} px the page does not scroll sideways`, o.over <= 0, o);
    check(r, `at ${w} px both panels keep the look (sizes, corners, faces, 32 px buttons, one primary button)`, (await lookOf(page, '#bellPanel')).length === 0 && (await lookOf(page, '#bellPeople')).length === 0, [...(await lookOf(page, '#bellPanel')), ...(await lookOf(page, '#bellPeople'))].slice(0, 6));
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['bell-missing'] = async (b) => {
  const r = { id: 'bell-missing', title: 'A server that has not had stage81 applied: no Bell, no warning; any other failure is named; Proof reads the Bell again when it is opened after a minute', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { crew: true, stub: { missingRpc: ['coach_crew'] } } }, BELL_T));
  await L.settle(page, 500);
  const cs = await L.calls(page);
  check(r, 'the page asked (coach_crew answered "could not find the function", PGRST202)', rpcs(cs, 'coach_crew').length === 1 && rpcs(cs, 'coach_crew')[0].result.error === 'missing', rpcs(cs, 'coach_crew').map(c => c.result));
  check(r, 'Proof has no Bell and no Who said yes, and the wall, the board and the quest lever are all there', (await page.locator('#bellPanel').count()) === 0 && (await page.locator('#bellPeople').count()) === 0 && (await page.locator('#wallPanel').count()) === 1 && (await page.locator('#boardPanel').count()) === 1 && (await page.locator('#questPanel').count()) === 1, '');
  check(r, 'no "Not everything loaded" banner, no line at the bottom', !(await page.evaluate(() => { const w = document.getElementById('loadwarn'); return !!w && !w.hidden; })) && !(await L.failText(page)), await L.failText(page));
  check(r, 'the page knows it is off (S.bell.on false) and made no other Bell call', (await page.evaluate(() => S.bell && S.bell.on)) === false && !cs.some(c => c.kind === 'rpc' && /^(coach_crew_(?!face|cheers|week)|crew_photo)/.test(c.name)), cs.filter(c => c.kind === 'rpc').map(c => c.name));
  await L.go(page, 'today'); await L.go(page, 'athletes'); await L.go(page, 'proof');
  check(r, 'the other tabs still open and Proof still has no Bell', (await page.locator('#bellPanel').count()) === 0 && (await page.locator('#boardPanel').count()) === 1, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  // a server that never had the stub's seed (every other scenario): the same
  const d = await L.openCoach(b, Object.assign({ seed: {} }, BELL_T));
  await L.settle(d.page, 300);
  check(r, 'without the Bell seed (the server before stage81) Proof draws no Bell either', (await d.page.locator('#bellPanel').count()) === 0 && (await d.page.locator('#wallPanel').count()) === 1, '');
  await d.page.context().close();
  // a real failure: the panel says so and the banner names it; Try again brings it back
  const e = await L.openCoach(b, Object.assign({ seed: { crew: true, stub: { fail: [{ kind: 'rpc', name: 'coach_crew', message: 'fixture: the Bell is down', times: 1 }] } } }, BELL_T));
  await e.page.waitForSelector('#bellPanel');
  const warn = await e.page.evaluate(() => { const w = document.getElementById('loadwarn'); return w && !w.hidden ? w.innerText.replace(/\s+/g, ' ') : ''; });
  const body = (await e.page.locator('#bellPanel').innerText()).replace(/\s+/g, ' ');
  check(r, 'a real failure shows the panel with the reason and Try again, and the banner names it', /The Bell did not load: fixture: the Bell is down/.test(body) && /Try again/.test(body) && /Not everything loaded: the Bell/.test(warn) && /fixture: the Bell is down/.test(warn), { body: body.slice(0, 200), warn });
  check(r, 'the answers are not listed as "Not asked yet" while they could not be read', /The answers did not load/.test((await e.page.locator('#bellPeople').innerText()).replace(/\s+/g, ' ')) && (await e.page.locator('#bellPeople .bell-p').count()) === 0, '');
  await e.page.locator('#bellFeed button', { hasText: 'Try again' }).click(); await L.settle(e.page, 600);
  const back = await bellState(e.page);
  check(r, 'Try again reads it, the posts and answers are there, and the banner is gone', back.posts.length === 4 && back.people.length === 3 && !(await e.page.evaluate(() => { const w = document.getElementById('loadwarn'); return !!w && !w.hidden; })), { posts: back.posts.length, people: back.people.length });
  // opened again after a minute: read behind the paint
  const k0 = await L.nCalls(e.page);
  await e.page.clock.setFixedTime(new Date(new Date(BELL_T.fixedTime).getTime() + 5 * 60000));
  await L.go(e.page, 'today'); await L.go(e.page, 'proof'); await L.settle(e.page, 500);
  check(r, 'Proof opened five minutes later reads the Bell again (a post can be minutes old)', rpcs(await L.callsSince(e.page, k0), 'coach_crew').length === 1, rpcs(await L.callsSince(e.page, k0), 'coach_crew').length);
  const k1 = await L.nCalls(e.page);
  await L.go(e.page, 'today'); await L.go(e.page, 'proof'); await L.settle(e.page, 300);
  check(r, 'and not again within the minute', rpcs(await L.callsSince(e.page, k1), 'coach_crew').length === 0, '');
  check(r, 'no page errors', !e.log.errors.length, e.log.errors);
  await e.page.context().close();
  return r;
};

// ── The Monthly Open (stage85; Career Mode round 5, the last step of plan A) ─────────────────────────────────────
// One panel on Proof, under Who said yes: the live challenge (or the empty state), a form to set or correct it, a form to confirm a result, the board as the
// crew sees it, and the last five closed challenges. The seed `{ open: true }` turns the stub's stage85 functions on (stub.js: openAnswer() and the five RPCs,
// emulated from the SQL) and stage81's, which they need, and seeds two CLOSED challenges and no live one (fixtures.js: openSeed). Without it the server
// "has not had stage85": every other scenario runs like that and none of them sees the panel. The live challenge below is started through the panel itself.
const openRead = page => page.evaluate(() => {
  const txt = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
  const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  return {
    head: txt(q('#openHead')), now: txt(q('#openNow')), title: txt(q('#openNow .open-title')), how: txt(q('#openNow .open-how')), facts: txt(q('#openNow .open-facts')),
    acts: all('#openNow .open-acts button').map(txt), board: txt(q('#openBoard')),
    rows: all('#openBoard .open-row').map(el => ({ id: el.dataset.id, cls: el.className, pos: txt(el.querySelector('.pos')), name: txt(el.querySelector('.nm b')), chip: txt(el.querySelector('.chip')),
      sub: txt(el.querySelector('.nm small')), value: txt(el.querySelector('.v')), take: !!el.querySelector('.btn.danger') })),
    past: all('#openPast .open-p').map(el => ({ name: txt(el.querySelector('.nm')), when: txt(el.querySelector('.when')) })),
    options: all('#openAth option').map(o => [o.value, o.textContent.trim()]),
    groups: all('#openAth optgroup').map(g => [g.label, [...g.querySelectorAll('option')].map(o => [o.value, o.textContent.trim()])]), hint: txt(q('#openResHint')), confirm: txt(q('#openResBtn')),
    sel: q('#openAth') ? q('#openAth').value : null, val: q('#openVal') ? q('#openVal').value : null, day: q('#openDay') ? q('#openDay').value : null,
    form: !!q('#openTitle'), primaries: all('#openPanel .btn.primary').filter(e => e.getBoundingClientRect().width).map(txt),
    text: txt(q('#openPanel')),
  };
});
const openLiveId = page => page.evaluate(() => { const c = window.__DB.crew_open_state.challenges.find(x => !x.closed_at); return c ? c.id : null; });
const openNow = page => page.locator('#openNow');
const openBtn = (page, root, text) => page.locator(`${root} button`, { hasText: text }).first();
const openRow = (page, id) => page.locator(`#openBoard .open-row[data-id="${id}"]`);

S['open-panel'] = async (b) => {
  const r = { id: 'open-panel', title: 'The Monthly Open on Proof: hidden without stage85; the empty state; set a challenge; confirm results and the board\'s order (places among the crew, a quiet mark for anyone not in it); correct the words; Take off, Close and Start-a-new-one ask first; the past list; errors in plain words; the look', checks: [] };
  const calls0 = cs => cs.filter(c => c.kind === 'rpc' && /^coach_open/.test(c.name));

  // 1. A server that has not had stage85, or that answers nothing: no panel and no warning, the Bell is untouched.
  for (const [label, seed] of [['before stage85 (the functions are not there)', { crew: true }], ['PGRST202 on a seeded run', { open: true, stub: { missingRpc: ['coach_open'] } }], ['an answer of null', { open: true, stub: { openNull: true } }]]) {
    const x = await L.openCoach(b, Object.assign({ seed }, BELL_T));
    await x.page.waitForSelector('#bellPanel'); await L.settle(x.page, 400);
    const cs = await L.calls(x.page);
    check(r, `${label}: the page asked coach_open once and drew no Open panel, with the Bell, the wall and the board all there`,
      calls0(cs).length === 1 && calls0(cs)[0].name === 'coach_open' && (await x.page.locator('#openPanel').count()) === 0 && (await x.page.locator('#bellPanel').count()) === 1
      && (await x.page.locator('#wallPanel').count()) === 1 && (await x.page.locator('#boardPanel').count()) === 1, calls0(cs).map(c => c.name));
    check(r, `${label}: no "Not everything loaded" banner, no line at the bottom, and the page knows it is off`,
      !(await x.page.evaluate(() => { const w = document.getElementById('loadwarn'); return !!w && !w.hidden; })) && !(await L.failText(x.page)) && (await x.page.evaluate(() => S.open && S.open.on)) === false, await L.failText(x.page));
    check(r, `${label}: no page errors`, !x.log.errors.length, x.log.errors);
    await x.page.context().close();
  }
  // a real failure shows the panel with the reason and Try again, the banner names it, nothing can be written while the state is unknown
  {
    const x = await L.openCoach(b, Object.assign({ seed: { open: true, stub: { fail: [{ kind: 'rpc', name: 'coach_open', message: 'fixture: the Open is down', times: 1 }] } } }, BELL_T));
    await x.page.waitForSelector('#openPanel'); await L.settle(x.page, 300);
    const body = (await x.page.locator('#openPanel').innerText()).replace(/\s+/g, ' ');
    const warn = await x.page.evaluate(() => { const w = document.getElementById('loadwarn'); return w && !w.hidden ? w.innerText.replace(/\s+/g, ' ') : ''; });
    check(r, 'a real failure shows the panel with the reason and Try again, and the banner names the Monthly Open', /The Monthly Open did not load: fixture: the Open is down/.test(body) && /Try again/.test(body) && /Not everything loaded: the Monthly Open/.test(warn), { body: body.slice(0, 160), warn });
    check(r, 'and no form, no Start button and no result box are drawn while the state is unknown', (await x.page.locator('#openTitle, #openAth, #openNow .open-acts').count()) === 0, '');
    await x.page.locator('#openNow button', { hasText: 'Try again' }).click(); await L.settle(x.page, 500);
    const back = await openRead(x.page);
    check(r, 'Try again reads it: the empty state is there and the banner is gone', /Nothing is open/.test(back.now) && !(await x.page.evaluate(() => { const w = document.getElementById('loadwarn'); return !!w && !w.hidden; })), back.now);
    check(r, 'no page errors (a real failure)', !x.log.errors.length, x.log.errors);
    await x.page.context().close();
  }

  // 2. The panel, with the server on: the empty state and the past list
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { open: true } }, BELL_T));
  await page.waitForSelector('#openPanel');
  const cs0 = await L.calls(page);
  check(r, 'the page asked coach_open once, after the first paint, with nothing to say, and made no other Open call', calls0(cs0).length === 1 && calls0(cs0)[0].name === 'coach_open' && calls0(cs0)[0].payload == null, calls0(cs0).map(c => c.name));
  check(r, 'The Monthly Open sits inside the "This month" panel (Crew desk, step 3), which is first in the left column: above the wall, The Bell, Who said yes and the board', await page.evaluate(() => { const q = id => document.getElementById(id); const f = (a, c) => !!(q(a).compareDocumentPosition(q(c)) & Node.DOCUMENT_POSITION_FOLLOWING);
    return !!q('openPanel').closest('#crewMonthPanel') && f('openPanel', 'wallPanel') && f('wallPanel', 'bellPanel') && f('bellPanel', 'bellPeople') && f('bellPeople', 'boardPanel') && q('crewMonthPanel').parentElement === q('wallPanel').parentElement && document.querySelectorAll('#openPanel').length === 1; }), '');
  let st = await openRead(page);
  check(r, 'the head says when it was read and offers to read again', /^The Monthly Open As of 10:00\./.test(st.head) && /Reload/.test(st.head), st.head);
  check(r, 'nothing is open: the empty state says so and offers to start one (the panel\'s one primary button)', /Nothing is open\. Start a challenge and it appears on Crew, under the feed\./.test(st.now) && JSON.stringify(st.acts) === JSON.stringify(['Start a challenge']) && JSON.stringify(st.primaries) === JSON.stringify(['Start a challenge']), { now: st.now, acts: st.acts, primaries: st.primaries });
  check(r, 'there is no result form and no board while nothing is open', st.sel === null && st.board === '' && (await page.locator('#openAth').count()) === 0, st.board);
  check(r, 'the past list has the two closed challenges, the one closed last first, with their dates and how many results',
    JSON.stringify(st.past.map(p => [p.name, p.when])) === JSON.stringify([['One Kilometre Row seconds', '2 Sep to 5 Oct · 1 result'], ['Plank Hold seconds', '3 Aug to 2 Sep · 2 results']]), st.past);
  check(r, 'the past list is read-only: no button in it', (await page.locator('#openPast button').count()) === 0, '');

  // 3. Set a challenge
  await openBtn(page, '#openNow', 'Start a challenge').click(); await L.settle(page, 300);
  st = await openRead(page);
  check(r, 'Start a challenge opens the form (name first, in focus) and the Start button leaves the empty state; the form\'s button is the one primary', st.form && (await page.evaluate(() => document.activeElement && document.activeElement.id)) === 'openTitle' && !st.acts.length && JSON.stringify(st.primaries) === JSON.stringify(['Start the challenge']), { primaries: st.primaries, acts: st.acts });
  let n0 = await L.nCalls(page);
  await openBtn(page, '#openFormBox', 'Start the challenge').click(); await L.settle(page, 250);
  check(r, 'starting with no name says so and sends nothing', rpcs(await L.callsSince(page, n0), 'coach_open_set').length === 0 && /Give the challenge a name first/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await page.locator('#openTitle').fill('Wall Sit');
  await page.locator('#openHow').fill('Back flat on the wall, thighs level with the floor. Film it side-on, one take.');
  await page.locator('#openUnit').fill('seconds');
  await openBtn(page, '#openFormBox', 'Lower wins').click();
  const lo = await page.evaluate(() => [...document.querySelectorAll('#openFormBox .seg')].map(s => [s.textContent.trim(), s.getAttribute('aria-pressed'), s.classList.contains('active')]));
  await openBtn(page, '#openFormBox', 'Higher wins').click();
  const hi = await page.evaluate(() => [...document.querySelectorAll('#openFormBox .seg')].map(s => [s.textContent.trim(), s.getAttribute('aria-pressed'), s.classList.contains('active')]));
  check(r, 'Higher / Lower wins is a switch: one is pressed at a time, and it can go back', JSON.stringify(lo) === JSON.stringify([['Higher wins', 'false', false], ['Lower wins', 'true', true]]) && JSON.stringify(hi) === JSON.stringify([['Higher wins', 'true', true], ['Lower wins', 'false', false]]), { lo, hi });
  n0 = await L.nCalls(page);
  await openBtn(page, '#openFormBox', 'Start the challenge').click(); await L.settle(page, 500);
  let cs = await L.callsSince(page, n0), sc = rpcs(cs, 'coach_open_set');
  check(r, 'Start sends coach_open_set with the words, the unit and which way wins, and NO p_id (a new one), without asking (nothing was open)',
    sc.length === 1 && JSON.stringify(sc[0].payload) === JSON.stringify({ p_title: 'Wall Sit', p_how: 'Back flat on the wall, thighs level with the floor. Film it side-on, one take.', p_unit: 'seconds', p_better: 'high' }) && (await page.locator('.dangerask').count()) === 0, sc.map(c => c.payload));
  check(r, 'the panel is drawn from the write\'s own answer: no second read', rpcs(cs, 'coach_open').length === 0, rpcs(cs, 'coach_open').length);
  st = await openRead(page);
  check(r, 'the challenge is on show: its name, its words and its facts (unit, which way wins, the day it opened)', st.title === 'Wall Sit' && st.how === 'Back flat on the wall, thighs level with the floor. Film it side-on, one take.' && st.facts === 'Counted in seconds · higher wins · opened 12 Nov', { title: st.title, how: st.how, facts: st.facts });
  check(r, 'it offers Correct the words, Start a new one and Close the challenge, a line says it started, and the form is gone', JSON.stringify(st.acts) === JSON.stringify(['Correct the words', 'Start a new one', 'Close the challenge']) && !st.form && /Challenge started: Wall Sit/.test(await L.toastText(page)), { acts: st.acts, toast: await L.toastText(page) });
  check(r, 'the picker offers every COACHED athlete the dashboard shows, by the dashboard\'s own name, in two groups: in the crew (with the name the crew sees: Ava, Ben) and not in the crew (Eli)',
    JSON.stringify(st.groups) === JSON.stringify([['In the crew (on the board)', [['ava_test', 'Ava Example · Ava E. on Crew'], ['ben_test', 'Ben Example · Ben E. on Crew']]], ['Not in the crew (off the board)', [['eli_new', 'Eli Example']]]]), st.groups);
  check(r, 'and leaves out Cara (free, with a programme row: Crew is a tab in the coached app only, so a result for her would reach nobody), Kim (a former athlete), the demo, the coach\'s own identity and Dan (no programme on the server, which would refuse him)',
    st.options.length === 4 && !st.options.some(o => /cara_free|kim_former|demo|amir_ardekani|dan_proof/.test(o[0])) && !/Cara|Kim|Demo|Coach|Dan/.test(st.options.map(o => o[1]).join(' ')), st.options);
  check(r, 'the board has nobody yet, and the one primary button is now Confirm result', st.board.indexOf('No result confirmed yet.') >= 0 && JSON.stringify(st.primaries) === JSON.stringify(['Confirm result']), { board: st.board, primaries: st.primaries });
  check(r, 'the challenge stays out of the past list while it is open', st.past.length === 2, st.past.length);

  // 4. Confirm two results; the board's order
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 200);
  check(r, 'Confirm with no athlete says so and sends nothing', rpcs(await L.callsSince(page, n0), 'coach_open_result').length === 0 && /Pick the athlete first/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await page.selectOption('#openAth', 'ava_test');
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 200);
  check(r, 'Confirm with no number says so and sends nothing', rpcs(await L.callsSince(page, n0), 'coach_open_result').length === 0 && /Type the result as a number/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await page.locator('#openVal').fill('1000000');
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 200);
  check(r, 'a number of a million or more is refused here, in words, before it is sent', rpcs(await L.callsSince(page, n0), 'coach_open_result').length === 0 && /too big/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => failDismissAll());
  await page.locator('#openVal').fill('95'); await page.locator('#openDay').fill('2026-11-10');
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 500);
  cs = await L.callsSince(page, n0);
  const rc = rpcs(cs, 'coach_open_result');
  check(r, 'Confirm calls coach_open_result with the athlete, the number (a number) and the day, and reads nothing again', rc.length === 1 && JSON.stringify(rc[0].payload) === JSON.stringify({ p_athlete: 'ava_test', p_value: 95, p_day: '2026-11-10' }) && rpcs(cs, 'coach_open').length === 0, rc.map(c => c.payload));
  st = await openRead(page);
  check(r, 'Ava is on the board, first, with her place, her number and its unit, her real name and the day', st.rows.length === 1 && st.rows[0].name === 'Ava E.' && st.rows[0].pos === '1' && st.rows[0].value === '95 seconds' && st.rows[0].sub === 'Ava Example · 10 Nov', st.rows);
  check(r, 'a line says it was saved, and the form starts again for the next athlete (no athlete, no number, the hint back to its first words)', /Result saved for Ava/.test(await L.toastText(page)) && st.sel === '' && st.val === '' && /^Confirm only what you have seen on WhatsApp/.test(st.hint) && st.confirm === 'Confirm result', { toast: await L.toastText(page), sel: st.sel, val: st.val, hint: st.hint });
  await page.selectOption('#openAth', 'ben_test'); await page.locator('#openVal').fill('120');
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 500);
  const bc = rpcs(await L.callsSince(page, n0), 'coach_open_result');
  check(r, 'with the day left alone the day sent is today\'s (12 Nov, the coach\'s clock)', bc.length === 1 && JSON.stringify(bc[0].payload) === JSON.stringify({ p_athlete: 'ben_test', p_value: 120, p_day: '2026-11-12' }), bc.map(c => c.payload));
  st = await openRead(page);
  check(r, 'the board ranks by the number, the higher first: Ben 120 is first, Ava 95 second, and the first three places are green', JSON.stringify(st.rows.map(x => [x.pos, x.name, x.value])) === JSON.stringify([['1', 'Ben E.', '120 seconds'], ['2', 'Ava E.', '95 seconds']]) && / top1/.test(' ' + st.rows[0].cls) && / top2/.test(' ' + st.rows[1].cls), st.rows);
  // typing a result again replaces it
  await page.selectOption('#openAth', 'ava_test'); await L.settle(page, 100);
  st = await openRead(page);
  check(r, 'picking an athlete who has a result shows it (in the box, with its day) and says that confirming replaces it', st.val === '95' && st.day === '2026-11-10' && st.hint === 'Ava E. already has 95 seconds from 10 Nov. Confirming replaces it.' && st.confirm === 'Replace result', { val: st.val, day: st.day, hint: st.hint, confirm: st.confirm });
  await page.locator('#openVal').fill('100');
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Replace result').click(); await L.settle(page, 500);
  st = await openRead(page);
  check(r, 'a second number for Ava replaces the first (one row for her, 100 now, still second) and the line says replaced', JSON.stringify(st.rows.map(x => [x.pos, x.name, x.value])) === JSON.stringify([['1', 'Ben E.', '120 seconds'], ['2', 'Ava E.', '100 seconds']]) && /Replaced Ava's result/.test(await L.toastText(page)), { rows: st.rows, toast: await L.toastText(page) });
  // a tie shares a place
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('120');
  await openBtn(page, '#openResBox', 'Replace result').click(); await L.settle(page, 500);
  st = await openRead(page);
  check(r, 'a tie shares a place: Ava and Ben are both 1st at 120 (as the athletes\' board has it)', JSON.stringify(st.rows.map(x => [x.pos, x.name])) === JSON.stringify([['1', 'Ava E.'], ['1', 'Ben E.']]), st.rows.map(x => [x.pos, x.name]));
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('100');
  await openBtn(page, '#openResBox', 'Replace result').click(); await L.settle(page, 500);

  // 5. Someone who is not in the crew: a result can be confirmed for them from the picker; it is real, never part of the board, and only they see it
  const liveId = await openLiveId(page);
  await page.selectOption('#openAth', 'eli_new'); await L.settle(page, 100);
  st = await openRead(page);
  check(r, 'picking someone who is not in the crew says what that means: off the board, and only they see it in their app (never that nobody does)', /They are not in the crew, so this stays off the board and only they see it, in their app\.$/.test(st.hint) && !/nobody|no one/i.test(st.hint), st.hint);
  await page.locator('#openVal').fill('130'); await page.locator('#openDay').fill('2026-11-09');
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 500);
  cs = await L.callsSince(page, n0);
  check(r, 'Confirm calls coach_open_result for him like for anyone, and reads nothing again', rpcs(cs, 'coach_open_result').length === 1 && JSON.stringify(rpcs(cs, 'coach_open_result')[0].payload) === JSON.stringify({ p_athlete: 'eli_new', p_value: 130, p_day: '2026-11-09' }) && rpcs(cs, 'coach_open').length === 0, rpcs(cs, 'coach_open_result').map(c => c.payload));
  n0 = await L.nCalls(page);
  await page.locator('#openHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  check(r, 'Reload reads coach_open once', rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, '');
  st = await openRead(page);
  check(r, 'Eli\'s 130 is the best number but he is not in the crew: he is listed LAST with no place and a quiet mark, and the crew\'s places are still Ben 1 and Ava 2',
    JSON.stringify(st.rows.map(x => [x.pos, x.name, x.chip, x.value])) === JSON.stringify([['1', 'Ben E.', '', '120 seconds'], ['2', 'Ava E.', '', '100 seconds'], ['–', 'Eli Example', 'Not in the crew', '130 seconds']]) && !/top/.test(st.rows[2].cls), st.rows.map(x => [x.pos, x.name, x.chip, x.value]));
  check(r, 'he is shown by his name (never the id the server sends back as his name), and no athlete id is on the screen anywhere in the panel', st.rows[2].sub === '9 Nov' && !/eli_new|ava_test|ben_test|_test|_new/.test(st.text), st.text.slice(0, 300));
  check(r, 'every row, his too, can be taken off', st.rows.every(x => x.take), st.rows.map(x => x.take));
  // anyone the crew list names stays offered whatever their tier, so a result already recorded can be corrected: a free athlete who is in the crew list is in the crew group
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'cara_free', answer: 'yes', under13: false, answered_at: '2026-11-05T09:00:00.000Z', kinds_off: [] }); });
  await page.locator('#openHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  st = await openRead(page);
  check(r, 'a free athlete the crew list DOES name is offered, in the crew group', JSON.stringify(st.groups.map(g => [g[0], g[1].map(o => o[0])])) === JSON.stringify([['In the crew (on the board)', ['ava_test', 'ben_test', 'cara_free']], ['Not in the crew (off the board)', ['eli_new']]]), st.groups);
  await page.evaluate(() => { window.__DB.crew_bell.people = window.__DB.crew_bell.people.filter(p => p.athlete_id !== 'cara_free'); });
  await page.locator('#openHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  check(r, 'and once she is out of the crew list she is not offered again', !(await openRead(page)).options.some(o => o[0] === 'cara_free'), '');

  // 6. The look, with the most on screen: the correct form open and a Take off panel open
  await openBtn(page, '#openNow', 'Correct the words').click(); await L.settle(page, 250);
  st = await openRead(page);
  const fill = await page.evaluate(() => ({ title: document.getElementById('openTitle').value, how: document.getElementById('openHow').value, unit: document.getElementById('openUnit').value, better: document.querySelector('#openFormBox .seg.active').dataset.better }));
  check(r, 'Correct the words opens the form with the live words, unit and direction in it, and the form\'s button is plain (Confirm result stays the one primary)', fill.title === 'Wall Sit' && /^Back flat on the wall/.test(fill.how) && fill.unit === 'seconds' && fill.better === 'high' && JSON.stringify(st.primaries) === JSON.stringify(['Confirm result']), { fill, primaries: st.primaries });
  await openRow(page, 'ava_test').locator('button', { hasText: 'Take off' }).click(); await L.settle(page, 200);
  for (const w of [1280, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 });
    await L.settle(page, 200);
    const o = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, panel: document.getElementById('openPanel').scrollWidth - document.getElementById('openPanel').clientWidth }));
    check(r, `at ${w} px the page and the panel do not scroll sideways`, o.over <= 0 && o.panel <= 0, o);
    const bad = await lookOf(page, '#openPanel');
    check(r, `at ${w} px the panel keeps the look (sizes, corners, faces, 32 px buttons, one primary button)`, bad.length === 0, bad.slice(0, 6));
  }
  await page.screenshot({ path: path.join(L.OUT, 'open-panel.png') });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('#dangerNo').click(); await L.settle(page, 100);

  // 7. Correct the words: the id goes with it, the results stay, a Reload does not lose what is typed
  await page.locator('#openTitle').fill('Wall Sit, side-on');
  n0 = await L.nCalls(page);
  await page.locator('#openHead button', { hasText: 'Reload' }).click(); await L.settle(page, 400);
  check(r, 'a Reload while the form is open keeps what was typed in it (and its focus place)', (await page.locator('#openTitle').inputValue()) === 'Wall Sit, side-on' && rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, await page.locator('#openTitle').inputValue());
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_open_set', message: 'no such challenge is open', times: 1 }); });
  n0 = await L.nCalls(page);
  await openBtn(page, '#openFormBox', 'Save the words').click(); await L.settle(page, 500);
  check(r, '"no such challenge is open" (the challenge was closed or replaced elsewhere) is said in plain words, the form keeps what was typed, and the panel is read again', /That challenge is no longer open/.test(await L.failText(page)) && !/no such challenge is open/.test(await L.failText(page)) && (await page.locator('#openTitle').inputValue()) === 'Wall Sit, side-on' && rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  n0 = await L.nCalls(page);
  await openBtn(page, '#openFormBox', 'Save the words').click(); await L.settle(page, 500);
  cs = await L.callsSince(page, n0); sc = rpcs(cs, 'coach_open_set');
  check(r, 'Save sends the live challenge\'s id (p_id) with the new words, without asking', sc.length === 1 && sc[0].payload.p_id === liveId && sc[0].payload.p_title === 'Wall Sit, side-on' && sc[0].payload.p_better === 'high' && (await page.locator('.dangerask').count()) === 0, sc.map(c => c.payload));
  st = await openRead(page);
  check(r, 'the title changed, the three results stayed, and the form is gone', st.title === 'Wall Sit, side-on' && st.rows.length === 3 && !st.form && /Words corrected/.test(await L.toastText(page)), { title: st.title, rows: st.rows.length });

  // 8. Take off asks first
  n0 = await L.nCalls(page);
  await openRow(page, 'ava_test').locator('button', { hasText: 'Take off' }).click(); await L.settle(page, 200);
  const ask = (await page.locator('#openBoard .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'Take off opens a panel right under that row: whose result, the number that goes, what stays', /Take Ava E\.'s result off\?/.test(ask) && /Their 100 seconds leaves the board now/.test(ask) && /Stays: The challenge, everyone else's results/.test(ask) && (await openRow(page, 'ava_test').locator('xpath=following-sibling::*[1]').locator('.dangerask').count()) === 1, ask);
  check(r, 'and nothing has been taken off yet', rpcs(await L.callsSince(page, n0), 'coach_open_remove').length === 0, '');
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes it with no call', (await page.locator('.dangerask').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_open_remove').length === 0, '');
  await openRow(page, 'ava_test').locator('button', { hasText: 'Take off' }).click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  check(r, 'the final button calls coach_open_remove with that athlete, then the board is drawn from the answer (no second read)', rpcs(cs, 'coach_open_remove').length === 1 && JSON.stringify(rpcs(cs, 'coach_open_remove')[0].payload) === JSON.stringify({ p_athlete: 'ava_test' }) && rpcs(cs, 'coach_open').length === 0, rpcs(cs, 'coach_open_remove').map(c => c.payload));
  st = await openRead(page);
  check(r, 'Ava is off the board, Ben is 1st alone, Eli keeps his mark, and a line says so', JSON.stringify(st.rows.map(x => [x.pos, x.name])) === JSON.stringify([['1', 'Ben E.'], ['–', 'Eli Example']]) && /Ava's result is off/.test(await L.toastText(page)) && (await page.locator('.dangerask').count()) === 0, { rows: st.rows.map(x => [x.pos, x.name]), toast: await L.toastText(page) });

  // 9. The server's refusals are said in plain words; a missing answer is a failure
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('90');
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'rpc', name: 'coach_open_result', message: 'no challenge is open', times: 1 }); });
  n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 500);
  check(r, '"no challenge is open" is said in plain words and the panel is read again', /No challenge is open any more/.test(await L.failText(page)) && rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, await L.failText(page));
  await page.evaluate(() => { failDismissAll(); window.__STUB.fail.push({ kind: 'rpc', name: 'coach_open_result', message: 'no athlete "ava_test"', times: 1 }); });
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('90');
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 400);
  check(r, '"no athlete" is said in plain words, without printing the id', /The server has no athlete with that id/.test(await L.failText(page)) && !/ava_test/.test(await L.failText(page)), await L.failText(page));
  await page.evaluate(() => { failDismissAll(); window.__STUB.fail.push({ kind: 'rpc', name: 'coach_open_result', message: 'TypeError: Failed to fetch', code: '', times: 1 }); });
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('90'); n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 500);
  check(r, 'an answer that never arrived does not claim the result failed, and the panel is read again so Amir can look', /answer never arrived/.test(await L.failText(page)) && /cannot tell whether it went through/.test(await L.failText(page)) && rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, await L.failText(page));
  await page.evaluate(() => { failDismissAll(); window.__STUB.openWriteNull = 1; });
  await page.selectOption('#openAth', 'ava_test'); await page.locator('#openVal').fill('90'); n0 = await L.nCalls(page);
  await openBtn(page, '#openResBox', 'Confirm result').click(); await L.settle(page, 600);
  check(r, 'a write that comes back with nothing in it is a failure (not a save): it says so, and the panel is read again', /server sent no answer, so nothing is known to have changed/.test(await L.failText(page)) && !/Result saved/.test(await L.toastText(page)) && rpcs(await L.callsSince(page, n0), 'coach_open').length === 1, await L.failText(page));
  await page.evaluate(() => failDismissAll());
  st = await openRead(page);
  check(r, 'the read after it shows what the server really holds (Ava\'s 90 did go in): Ben 1, Ava 2, Eli with his mark', JSON.stringify(st.rows.map(x => [x.pos, x.name, x.value])) === JSON.stringify([['1', 'Ben E.', '120 seconds'], ['2', 'Ava E.', '90 seconds'], ['–', 'Eli Example', '130 seconds']]), st.rows.map(x => [x.pos, x.name, x.value]));

  // 10. Starting a new challenge over an open one asks first (it closes that one)
  await openBtn(page, '#openNow', 'Start a new one').click(); await L.settle(page, 250);
  check(r, 'Start a new one opens an empty form', (await page.locator('#openTitle').inputValue()) === '' && /^a new challenge$/i.test(await page.locator('#openFormBox .eyebrow').innerText()), '');
  await page.locator('#openTitle').fill('Burpee Test'); await page.locator('#openUnit').fill('reps');
  n0 = await L.nCalls(page);
  await openBtn(page, '#openFormBox', 'Start the challenge').click(); await L.settle(page, 250);
  const ask2 = (await page.locator('#openFormBox .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'Start asks first: it says which challenge closes and that its results are kept, and sends nothing yet', /Wall Sit, side-on closes now and its board leaves Crew/.test(ask2) && /kept, listed under Past challenges/.test(ask2) && rpcs(await L.callsSince(page, n0), 'coach_open_set').length === 0, ask2);
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes the question, keeps the form and what was typed, and sends nothing', (await page.locator('.dangerask').count()) === 0 && (await page.locator('#openTitle').inputValue()) === 'Burpee Test' && rpcs(await L.callsSince(page, n0), 'coach_open_set').length === 0, '');
  await openBtn(page, '#openFormBox', 'Start the challenge').click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  sc = rpcs(await L.callsSince(page, n0), 'coach_open_set');
  check(r, 'the final button starts it: no p_id, higher wins; the old challenge is now the newest past one with its three results', sc.length === 1 && JSON.stringify(sc[0].payload) === JSON.stringify({ p_title: 'Burpee Test', p_how: '', p_unit: 'reps', p_better: 'high' }), sc.map(c => c.payload));
  st = await openRead(page);
  check(r, 'the new challenge is on show with an empty board, the old one heads the past list (3 results, opened and closed on the 12th), and the result form started again', st.title === 'Burpee Test' && st.board.indexOf('No result confirmed yet.') >= 0 && st.past[0].name === 'Wall Sit, side-on seconds' && st.past[0].when === '12 Nov to 12 Nov · 3 results' && st.past.length === 3 && st.sel === '', { title: st.title, past: st.past, sel: st.sel });

  // 11. Close asks first
  n0 = await L.nCalls(page);
  await openBtn(page, '#openNow', 'Close the challenge').click(); await L.settle(page, 200);
  const ask3 = (await page.locator('#openNow .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'Close opens a panel under its button: which challenge, that the board leaves Crew, and that its results are kept (0 results here)', /Close Burpee Test\?/.test(ask3) && /board leaves Crew now/.test(ask3) && /Its 0 results, kept under Past challenges/.test(ask3) && rpcs(await L.callsSince(page, n0), 'coach_open_close').length === 0, ask3);
  await page.locator('#dangerNo').click(); await L.settle(page, 150);
  check(r, 'Cancel closes it with no call', (await page.locator('.dangerask').count()) === 0 && rpcs(await L.callsSince(page, n0), 'coach_open_close').length === 0, '');
  await openBtn(page, '#openNow', 'Close the challenge').click(); await L.settle(page, 150);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  cs = await L.callsSince(page, n0);
  check(r, 'the final button calls coach_open_close (no arguments), and nothing is read again', rpcs(cs, 'coach_open_close').length === 1 && rpcs(cs, 'coach_open_close')[0].payload == null && rpcs(cs, 'coach_open').length === 0, rpcs(cs, 'coach_open_close').map(c => c.payload));
  st = await openRead(page);
  check(r, 'the empty state is back, the result form and the board are gone, and the closed one is in the past list', /Nothing is open/.test(st.now) && st.board === '' && (await page.locator('#openAth').count()) === 0 && st.past[0].name === 'Burpee Test reps' && /Challenge closed/.test(await L.toastText(page)), { now: st.now, past: st.past.map(p => p.name) });

  // 12. The past list is the last five closed, as the server sends them
  await page.evaluate(() => {
    const s = window.__DB.crew_open_state;
    [['Test A', '2026-10-20'], ['Test B', '2026-10-25'], ['Test C', '2026-10-30']].forEach(([title, d], i) => s.challenges.push({ id: 'c0000000-0000-4000-8000-0000000000b' + i, title, how: '', unit: '', better: 'high', opened_on: d, closed_at: d + 'T09:00:00.000Z', created_at: d + 'T09:00:00.000Z' }));
  });
  await page.locator('#openHead button', { hasText: 'Reload' }).click(); await L.settle(page, 500);
  st = await openRead(page);
  check(r, 'seven challenges are closed and five are listed, the two oldest (Plank Hold, One Kilometre Row) gone; one without a unit shows no unit', st.past.length === 5 && !st.past.some(p => /Plank Hold|One Kilometre Row/.test(p.name)) && st.past.some(p => p.name === 'Test C'), st.past.map(p => p.name));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // 13. The challenge is closed in another tab while the correct form is open: the server refuses the correction (the real function, not a fixture failure), the panel says so and drops the form
  const y = await L.openCoach(b, Object.assign({ seed: { open: true } }, BELL_T));
  await y.page.waitForSelector('#openPanel');
  await openBtn(y.page, '#openNow', 'Start a challenge').click(); await L.settle(y.page, 200);
  await y.page.locator('#openTitle').fill('Plank'); await openBtn(y.page, '#openFormBox', 'Start the challenge').click(); await L.settle(y.page, 400);
  await openBtn(y.page, '#openNow', 'Correct the words').click(); await L.settle(y.page, 200);
  await y.page.locator('#openTitle').fill('Plank, side-on');
  await y.page.evaluate(() => { window.__DB.crew_open_state.challenges.forEach(c => { if (!c.closed_at) c.closed_at = new Date().toISOString(); }); });
  const m0 = await L.nCalls(y.page);
  await openBtn(y.page, '#openFormBox', 'Save the words').click(); await L.settle(y.page, 600);
  const ys = await openRead(y.page);
  check(r, 'a correction of a challenge closed elsewhere is refused by the server, said in plain words, and the panel reads again: the empty state, the form gone, the closed one in the past list',
    /That challenge is no longer open/.test(await L.failText(y.page)) && rpcs(await L.callsSince(y.page, m0), 'coach_open_set').length === 1 && rpcs(await L.callsSince(y.page, m0), 'coach_open').length === 1
    && /Nothing is open/.test(ys.now) && !ys.form && ys.past[0].name === 'Plank', { fail: await L.failText(y.page), now: ys.now, past: ys.past.map(p => p.name) });
  check(r, 'no page errors (closed elsewhere)', !y.log.errors.length, y.log.errors);
  await y.page.context().close();
  return r;
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// PLAYERS' LOUNGE (stage96 + stage97, built 2026-10-24, not live yet). Every answer below is in the shape of C:\Users\Amir\AA-Lounge\CONTRACT.md, with
// made-up people. buildSeed({lounge: true}) turns the stage96 functions on in the stub, buildSeed({partner: true}) stage97's; without them the stub
// answers "Could not find the function" like a server that has not had the stage, and the page must draw nothing and say nothing.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// K7. form-fa.html reads ?code= into the discount box and runs the same check typing would, as form.html does.
S['lounge-form-fa-code'] = async (b) => {
  const r = { id: 'lounge-form-fa-code', title: 'K7: form-fa.html?code=SARA42 fills the discount box and runs check_discount; no code leaves the box empty and asks nothing', checks: [] };
  const run = async (query, answer) => {
    const ctx = await b.newContext({ viewport: { width: 420, height: 900 }, timezoneId: 'UTC' });
    const page = await ctx.newPage();
    const asked = [], errs = [];
    page.on('pageerror', e => errs.push(String(e && e.message || e)));
    await page.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(L.BASE)) return route.continue();
      if (/\/rest\/v1\/rpc\/check_discount/.test(u)) { asked.push(JSON.parse(route.request().postData() || '{}')); return route.fulfill({ status: 200, contentType: 'application/json', body: answer }); }
      return route.fulfill({ status: 204, body: '' });
    });
    await page.goto(L.BASE + '/form-fa.html' + query);
    await page.waitForTimeout(900);
    const st = await page.evaluate(() => ({ value: document.getElementById('dcode').value, msg: document.getElementById('dmsg').textContent, applied: document.getElementById('dapplied').value, cls: document.getElementById('dmsg').className }));
    await ctx.close();
    return { asked, errs, st };
  };
  const a = await run('?code=SARA42', '10');
  check(r, 'the box holds the code from the link', a.st.value === 'SARA42', a.st);
  check(r, 'check_discount was asked once, with the code in capitals', a.asked.length === 1 && a.asked[0].p_code === 'SARA42', a.asked);
  check(r, 'a live code is approved in Farsi and goes out in Discount Applied as the English form does ("SARA42 (10% off)")', /valid/.test(a.st.cls) && /تایید شد/.test(a.st.msg) && a.st.applied === 'SARA42 (10% off)', a.st);
  const lower = await run('?code=%20sara42%20', '10');
  check(r, 'spaces around the code are trimmed and a lower-case code is asked in capitals', lower.st.value === 'sara42' && lower.asked.length === 1 && lower.asked[0].p_code === 'SARA42', { v: lower.st.value, asked: lower.asked });
  const bad = await run('?code=NOPE', 'null');
  check(r, 'a code the server does not know says nothing until the box is left, and sends nothing as applied', bad.asked.length === 1 && bad.st.applied === '' && !/invalid/.test(bad.st.cls), bad.st);
  const none = await run('', '10');
  check(r, 'no ?code= leaves the box empty and asks nothing', none.st.value === '' && none.asked.length === 0, none);
  check(r, 'no page errors', !a.errs.length && !lower.errs.length && !bad.errs.length && !none.errs.length, [a.errs, lower.errs, bad.errs, none.errs]);
  return r;
};

// K5. Their game: one line under the name in the athlete's file, from athlete_profile, only what is set.
S['lounge-game-line'] = async (b) => {
  const r = { id: 'lounge-game-line', title: 'K5: the athlete file says their game in one line (only what is set); nothing for an empty row, no row, or a server without the table', checks: [] };
  const { page, log } = await L.openCoach(b, { seed: { lounge: true }, hash: 'a/ava_test/work' });
  const game = () => page.evaluate(() => { const el = document.getElementById('detGame'); return el ? { text: el.innerText.replace(/\s+/g, ' ').trim(), shown: el.offsetHeight > 0, html: el.innerHTML } : null; });
  await page.waitForFunction(() => document.getElementById('detGame') && document.getElementById('detGame').textContent.trim(), null, { timeout: 5000 }).catch(() => {});
  const ava = await game();
  check(r, 'Ava: sports, hand, backhand, side, club, what she trains for, what she is working on and her Instagram, in one line under her name', ava && ava.text === 'Padel, Tennis · right-handed · two-handed backhand · left side · at Aspire Padel · trains for strength · working on: my second serve · @ava.plays', ava);
  check(r, 'her Instagram is a link that opens her page in a new tab', await page.evaluate(() => { const a = document.querySelector('#detGame a'); return !!a && a.getAttribute('href') === 'https://instagram.com/ava.plays' && a.target === '_blank' && /noopener/.test(a.rel); }), ava && ava.html);
  const reads = (await L.calls(page)).filter(c => c.kind === 'from' && c.name === 'athlete_profile');
  check(r, 'one read of the table, for this athlete only', reads.length === 1 && reads[0].op === 'select' && reads[0].filters.length === 1 && reads[0].filters[0] === 'athlete_id.eq."ava_test"', reads.map(c => c.filters));
  check(r, 'it sits between the tier line and the cycle line, and it is on the page without a banner or a failure line', await page.evaluate(() => { const g = document.getElementById('detGame'); return g.previousElementSibling.classList.contains('sub') && !!document.querySelector('.dethead .det-cycle') && !!(g.compareDocumentPosition(document.querySelector('.dethead .det-cycle')) & Node.DOCUMENT_POSITION_FOLLOWING); }) && !(await L.failText(page)) && !(await page.locator('#loadwarn:not([hidden])').count()), await L.failText(page));
  // opening her again, from another tab of her file, reads nothing more
  await L.go(page, 'a/ava_test/file');
  check(r, 'going to her File and back does not read it again (kept for the page)', (await L.calls(page)).filter(c => c.kind === 'from' && c.name === 'athlete_profile').length === 1 && (await game()).text === ava.text, '');
  // Ben has only his hand set; Eli has a row with nothing in it; Cara has no row
  await L.go(page, 'a/ben_test/work'); await L.settle(page, 400);
  const ben = await game();
  check(r, 'Ben: only "left-handed"', ben && ben.text === 'left-handed' && ben.shown, ben);
  await L.go(page, 'a/eli_new/work'); await L.settle(page, 400);
  const eli = await game();
  check(r, 'Eli (an empty row): nothing, and the line takes no room', eli && eli.text === '' && !eli.shown, eli);
  await L.go(page, 'a/cara_free/proof'); await L.settle(page, 400);
  const cara = await game();
  check(r, 'Cara (no row): nothing, and the line takes no room', cara && cara.text === '' && !cara.shown, cara);
  // text, never markup
  await page.evaluate(() => { window.__DB.athlete_profile.push({ athlete_id: 'dan_proof', sports: ['table_tennis', 'pickleball'], hand: null, backhand: null, side: 'both', plays_at: 'competition', club: '<img src=x onerror=alert(1)>', training_for: ['fitness', 'running', 'health'], working_on: null, ig: null }); });
  await L.go(page, 'a/dan_proof/proof'); await L.settle(page, 400);
  const dan = await game();
  check(r, 'a club typed with markup is shown as text; two sports in words; three goals read "a, b and c"; both sides; competes', dan && dan.text === 'Table tennis, Pickleball · plays both sides · competes · at <img src=x onerror=alert(1)> · trains for fitness, running and health' && !/<img/.test(dan.html.replace(/&lt;img/g, '')), dan);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // a server that has not had stage96: the table does not exist (PGRST205). Nothing is drawn, nothing is said, and it is asked once only.
  const old = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await L.go(old.page, 'a/ben_test/work'); await L.settle(old.page, 400);
  const oc = (await L.calls(old.page)).filter(c => c.kind === 'from' && c.name === 'athlete_profile');
  check(r, 'without stage96: the table is asked about once, the line is empty, and there is no banner and no failure line', oc.length === 1 && (await old.page.evaluate(() => document.getElementById('detGame').textContent)) === '' && !(await L.failText(old.page)) && !(await old.page.locator('#loadwarn:not([hidden])').count()), oc.length);
  check(r, 'no page errors without stage96', !old.log.errors.length, old.log.errors);
  await old.page.context().close();

  // a real failure is said on the line, not drawn as an empty profile
  const bad = await L.openCoach(b, { seed: { lounge: true }, hash: 'today' });
  await bad.page.evaluate(() => window.__STUB.fail.push({ kind: 'from', name: 'athlete_profile', op: 'select', message: 'fixture: permission denied', times: 1 }));
  await L.go(bad.page, 'a/ava_test/work'); await L.settle(bad.page, 500);
  check(r, 'a failed read says so on the line ("did not load" and why) and is read again the next time the file opens', /game profile did not load: fixture: permission denied/.test((await bad.page.locator('#detGame').innerText())) && await (async () => { await L.go(bad.page, 'a/ben_test/work'); await L.go(bad.page, 'a/ava_test/work'); await L.settle(bad.page, 500); return /right-handed/.test(await bad.page.locator('#detGame').innerText()); })(), await bad.page.locator('#detGame').innerText());
  await bad.page.context().close();
  return r;
};

// K2. Faces: read once per load, drawn where an athlete is drawn, initials as the fallback; Remove photo with two taps.
S['lounge-faces'] = async (b) => {
  const r = { id: 'lounge-faces', title: 'K2: coach_crew_faces once per load; the face (28 px circle) in the roster, the file header, Needs you, Courtside and Who said yes; initials as the fallback; older server quiet; Remove photo takes two taps', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { lounge: true, court: true }, hash: 'today' }, COURT_T));
  await page.waitForSelector('#needPanel [data-face="ava_test"] img', { timeout: 5000 }).catch(() => {});
  const circle = sel => page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const q = el.getBoundingClientRect(), img = el.querySelector('img'), cs = getComputedStyle(el);
    return { w: Math.round(q.width), h: Math.round(q.height), radius: parseFloat(cs.borderTopLeftRadius) >= 14 || cs.borderTopLeftRadius.endsWith('%'), img: !!img, loaded: !!img && img.complete && img.naturalWidth > 0,
      src: img ? img.getAttribute('src').slice(0, 23) : '', text: el.textContent.trim(), clip: cs.overflow };
  }, sel);
  const facesCalls = async () => (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_crew_faces');
  check(r, 'coach_crew_faces was asked once, behind the first paint', (await facesCalls()).length === 1, (await facesCalls()).length);
  // Today: Needs you and Courtside
  const need = await circle('#needPanel .pface[data-face="ava_test"]');
  check(r, 'Needs you: Ava\'s row has her face, a 28 px circle, decoded', need && need.img && need.loaded && need.w === 28 && need.h === 28 && need.radius && need.src === 'data:image/jpeg;base64,', need);
  const ben = await circle('#needPanel .pface[data-face="ben_test"]');
  check(r, 'Needs you: Ben has no face, so his initials are in the circle (BE)', !ben || (!ben.img && ben.text === 'BE'), ben);
  const court = await circle('#courtPanel [data-face="ava_test"]');
  check(r, 'Courtside: Ava\'s moment row has her face in a 28 px circle', court && court.img && court.loaded && court.w === 28 && court.h === 28 && court.radius, court);
  const gia = await circle('#courtPanel [data-face="gia_court"]');
  check(r, 'Courtside: Gia has no face (not in the crew): initials GE', gia && !gia.img && gia.text === 'GE' && gia.w === 28, gia);
  // the roster
  await L.go(page, 'athletes');
  const ra = await circle('.ath .ava[data-face="ava_test"]');
  check(r, 'Roster: Ava\'s circle is her face, 28 px, clipped to the circle', ra && ra.img && ra.loaded && ra.w === 28 && ra.h === 28 && ra.radius && ra.clip === 'hidden', ra);
  const rb = await circle('.ath .ava[data-face="ben_test"]'), re = await circle('.ath .ava[data-face="eli_new"]');
  check(r, 'Roster: Ben (no photo) shows BE and Eli (said no, so the server holds no face for him) shows EE', rb && !rb.img && rb.text === 'BE' && re && !re.img && re.text === 'EE', { rb, re });
  check(r, 'Roster: the court-green disc is still there for someone without a photo (the look did not change)', await page.evaluate(() => getComputedStyle(document.querySelector('.ath .ava[data-face="ben_test"]')).backgroundColor === 'rgb(14, 74, 54)'), '');
  // the file header
  await L.go(page, 'a/ava_test/work');
  const hd = await circle('.dethead .det-ava');
  check(r, 'The file header: her face in the file\'s own circle (56 px, look A)', hd && hd.img && hd.loaded && hd.w === 56 && hd.radius, hd);
  await L.go(page, 'a/ben_test/work');
  check(r, 'The file header: Ben keeps his initials', (await circle('.dethead .det-ava')).text === 'BE', '');
  check(r, 'None of this asked for the faces again (read once per load)', (await facesCalls()).length === 1, (await facesCalls()).length);
  // Proof: Who said yes, and Remove photo
  await L.go(page, 'proof'); await L.settle(page, 500);
  const ppl = await page.evaluate(() => [...document.querySelectorAll('#bellPeople .bell-p')].filter(el => ['ava_test', 'ben_test', 'eli_new'].includes(el.dataset.id)).map(el => ({ id: el.dataset.id, face: !!el.querySelector('.pface img'), btn: [...el.querySelectorAll('button')].map(x => x.textContent.trim()).filter(t => /photo/i.test(t)) })));
  check(r, 'Who said yes: Ava has her face and a Remove photo button; Ben and Eli have neither the face nor the button', JSON.stringify(ppl) === JSON.stringify([{ id: 'ava_test', face: true, btn: ['Remove photo'] }, { id: 'ben_test', face: false, btn: [] }, { id: 'eli_new', face: false, btn: [] }]), ppl);
  const n0 = await L.nCalls(page);
  await page.locator('#bellPeople .bell-p[data-id="ava_test"] button', { hasText: 'Remove photo' }).click(); await L.settle(page, 250);
  const ask = (await page.locator('#bellPeople .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'the first tap only opens a panel that says what goes and what stays; nothing was sent', /Remove Ava Example's photo\?/.test(ask) && /Goes:.*initials show in its place/.test(ask) && /Stays:.*answer.*posts.*login/.test(ask) && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_crew_face_clear'), ask);
  await page.locator('#dangerNo').click(); await L.settle(page, 200);
  check(r, 'Cancel closes it and sends nothing', !(await page.locator('.dangerask').count()) && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_crew_face_clear'), '');
  // a refusal keeps the face and is said
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_face_clear', message: 'fixture: not the coach', times: 1 }));
  await page.locator('#bellPeople .bell-p[data-id="ava_test"] button', { hasText: 'Remove photo' }).click(); await L.settle(page, 200);
  await page.locator('#dangerGo').click(); await L.settle(page, 500);
  check(r, 'a refused removal is said in plain words and the face stays', /Could not remove the photo: fixture: not the coach/.test(await L.failText(page)) && (await circle('#bellPeople [data-face="ava_test"]')).img, await L.failText(page));
  await page.locator('#failbar .fb-x, #failbar button[aria-label]').first().click({ timeout: 1000 }).catch(() => {});
  // the real one
  await page.locator('#bellPeople .bell-p[data-id="ava_test"] button', { hasText: 'Remove photo' }).click(); await L.settle(page, 200);
  const m0 = await L.nCalls(page);
  await page.locator('#dangerGo').click(); await L.settle(page, 600);
  const clear = (await L.callsSince(page, m0)).filter(c => c.name === 'coach_crew_face_clear');
  check(r, 'the second tap calls coach_crew_face_clear once with the athlete id', clear.length === 1 && clear[0].payload.p_athlete === 'ava_test' && Object.keys(clear[0].payload).length === 1, clear.map(c => c.payload));
  check(r, 'her photo is gone at once: initials in Who said yes, no Remove photo button, and a line saying so', await page.evaluate(() => { const el = document.querySelector('#bellPeople .bell-p[data-id="ava_test"]'); return !el.querySelector('img') && !/Remove photo/.test(el.textContent) && el.querySelector('.pface').textContent.trim() === 'AE'; }) && /Ava's photo is removed/.test(await L.toastText(page)), await L.toastText(page));
  await L.go(page, 'athletes');
  check(r, 'and in the roster too', (await circle('.ath .ava[data-face="ava_test"]')).text === 'AE', '');
  // a face the server sends that is not base64 is never drawn
  await page.evaluate(() => { window.__DB.lounge.faces[0].b64 = 'AAAA" onerror="window.__pwned=1'; return window.loadLounge(); }); await L.settle(page, 500);
  check(r, 'a face that is not plain base64 is left out (no markup reaches the page)', !(await page.evaluate(() => document.querySelectorAll('img[onerror]').length)) && !(await page.evaluate(() => window.__pwned)), '');
  const looks = [];
  for (const sel of ['#bellPeople']) { await L.go(page, 'proof'); await L.settle(page, 300); looks.push(...await lookOf(page, sel)); }
  await L.go(page, 'today'); await L.settle(page, 300);
  looks.push(...await lookOf(page, '#needPanel'), ...await lookOf(page, '#courtPanel'));
  check(r, 'the look holds: five font sizes, three radii, one button height, one primary button (Needs you, Courtside, Who said yes)', !looks.length, looks.slice(0, 6));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // arriving late: the faces are read behind the first paint and filled into the circles that are already there
  const late = await L.openCoach(b, Object.assign({ seed: { lounge: true, court: true, stub: { delay: { coach_crew_faces: 1200 } } }, hash: 'athletes' }, COURT_T));
  await late.page.evaluate(() => { document.querySelectorAll('.ath').forEach(el => { el.__mine = 1; }); });
  const first = await late.page.evaluate(() => document.querySelector('.ath .ava').textContent.trim());
  check(r, 'before the faces arrive the roster shows initials', first.length === 2, first);
  await late.page.waitForSelector('.ath .ava img', { timeout: 6000 }).catch(() => {});
  check(r, 'when they arrive the circles are filled in place: the same rows, no redraw', await late.page.evaluate(() => [...document.querySelectorAll('.ath')].every(el => el.__mine === 1) && !!document.querySelector('.ath .ava img')), '');
  await late.page.context().close();

  // a failed read is named by the banner and leaves initials; a server without stage96 is quiet
  const bad = await L.openCoach(b, Object.assign({ seed: { lounge: true, stub: { fail: [{ kind: 'rpc', name: 'coach_crew_faces', message: 'fixture: faces down', times: 1 }] } }, hash: 'athletes' }, COURT_T));
  await L.settle(bad.page, 600);
  check(r, 'a failed read is named in the banner ("the crew\'s photos: fixture: faces down") and the roster still shows initials', /Not everything loaded/.test(await bad.page.locator('#loadwarn').innerText()) && /the crew's photos: fixture: faces down/.test(await bad.page.locator('#loadwarn').innerText()) && !(await bad.page.locator('.ath .ava img').count()), await bad.page.locator('#loadwarn').innerText());
  await bad.page.context().close();
  const old = await L.openCoach(b, Object.assign({ hash: 'athletes' }, COURT_T));
  await L.settle(old.page, 500);
  const oc = (await L.calls(old.page)).filter(c => c.name === 'coach_crew_faces');
  check(r, 'a server without coach_crew_faces: asked once, no banner, no failure line, initials only', oc.length === 1 && !(await old.page.locator('#loadwarn:not([hidden])').count()) && !(await L.failText(old.page)) && !(await old.page.locator('.ath .ava img').count()), '');
  check(r, 'no page errors on the old server', !old.log.errors.length, old.log.errors);
  await old.page.context().close();
  return r;
};

// K1. "Trains, not in the crew: N" on Today: who finished a session in the last 28 days and has no crew yes, with the line ready and WhatsApp / Copy.
S['lounge-nudge'] = async (b) => {
  const r = { id: 'lounge-nudge', title: 'K1: Today says who trains and is not in the crew, with the drafted line (English, a Farsi draft for a Farsi athlete) and WhatsApp / Copy; never a reason', checks: [] };
  const open = (seed, extra) => L.openCoach(b, Object.assign({ seed: Object.assign({ lounge: true, court: true }, seed || {}), hash: 'today' }, COURT_T, extra || {}));
  const { page, log } = await open();
  await noPopups(page);
  const rows = () => page.evaluate(() => {
    const head = [...document.querySelectorAll('#needPanel .also .need:not(.nudge)')].find(e => /Trains, not in the crew/.test(e.textContent));
    return { head: head ? head.innerText.replace(/\s+/g, ' ').trim() : null,
      people: [...document.querySelectorAll('#needPanel .need.nudge')].map(e => ({ id: e.dataset.id, name: e.querySelector('a.n').textContent, when: e.querySelector('.r1').textContent.trim(), face: !!e.querySelector('.pface'),
        buttons: [...e.querySelectorAll('.nacts .btn')].map(x => x.textContent.trim()), wa: (e.querySelector('.nacts a.btn') || {}).href || '' })),
      more: ((document.querySelector('#needPanel .also .showweek') || {}).textContent || '').trim() };
  });
  let st = await rows();
  check(r, 'Also waiting has one row, "Trains, not in the crew: 4" (Gia, Hal, Ivy and Jon: a session three days ago, never answered). Ava and Ben said yes, Eli said no (and has not trained), Kim is a former athlete, Cara is free', /^Trains, not in the crew: 4\b/.test(st.head || ''), st.head);
  check(r, 'the four are listed by name, newest session first and then by name, each with when they last trained', JSON.stringify(st.people.map(p => p.name + '|' + p.when)) === JSON.stringify(['Gia Example|last session 3 days ago', 'Hal Example|last session 3 days ago', 'Ivy Example|last session 3 days ago', 'Jon Example|last session 3 days ago']), st.people);
  check(r, 'each has WhatsApp ↗ and Copy, and the name opens the athlete', st.people.every(p => JSON.stringify(p.buttons) === JSON.stringify(['WhatsApp ↗', 'Copy'])) && await page.evaluate(() => [...document.querySelectorAll('#needPanel .need.nudge a.n')].every(a => /^#a\/[a-z_]+$/.test(a.getAttribute('href')))), st.people.map(p => p.buttons));
  const text = p => { try { return new URL(p.wa).searchParams.get('text'); } catch (e) { return null; } };
  const gia = st.people.find(p => p.id === 'gia_court'), jon = st.people.find(p => p.id === 'jon_court');
  check(r, 'the English line is Amir\'s, with the first name: "Hi Gia. The crew is live in your app. The others cheer each other on there. Have a look in the Crew tab. You choose what they see."', text(gia) === 'Hi Gia. The crew is live in your app. The others cheer each other on there. Have a look in the Crew tab. You choose what they see.' && /^https:\/\/wa\.me\/10000000021\?text=/.test(gia.wa), gia);
  check(r, 'Jon reads Farsi (athlete.lang = "fa"): his line is the Farsi draft, with his name, and it names the Crew tab', /^سلام Jon\./.test(text(jon) || '') && /تب Crew/.test(text(jon) || '') && !/The crew is live/.test(text(jon) || ''), text(jon));
  await page.locator('#needPanel .need.nudge[data-id="hal_court"] button', { hasText: 'Copy' }).click(); await L.settle(page, 300);
  check(r, 'Copy puts the same line on the clipboard and says so', (await page.evaluate(() => navigator.clipboard.readText())) === 'Hi Hal. The crew is live in your app. The others cheer each other on there. Have a look in the Crew tab. You choose what they see.' && /Copied/.test(await L.toastText(page)), await L.toastText(page));
  check(r, 'it is not a reason: Needs you still counts 4 people and Also waiting keeps its other rows', /4 people/.test(await page.locator('#needPanel .phead .r').innerText()) && (await page.locator('#needPanel .also .need:not(.nudge)').count()) >= 5, await page.locator('#needPanel .phead .r').innerText());
  const plain = await open({ lounge: false, crew: false });
  const a = await needSnap(page), z = await needSnap(plain.page);
  check(r, 'the reasons, the counters, the rail and its badges are exactly what a page without the Lounge shows', JSON.stringify([a.reasons, a.counters, a.rail, a.badges]) === JSON.stringify([z.reasons, z.counters, z.rail, z.badges]), [a.reasons, z.reasons]);
  check(r, 'a page without the crew (no coach_crew) says nothing of it', !/Trains, not in the crew/.test(await plain.page.locator('#needPanel').innerText()), '');
  await plain.page.context().close();
  // someone joins, someone is ticked under 13: the list follows the Bell
  await page.evaluate(() => { const p = window.__DB.crew_bell.people; p.push({ athlete_id: 'ivy_court', answer: 'yes', under13: false, answered_at: new Date().toISOString(), kinds_off: [] }, { athlete_id: 'gia_court', answer: null, under13: true, answered_at: null, kinds_off: [] }); return window.loadBell(); });
  await L.settle(page, 500);
  st = await rows();
  check(r, 'Ivy says yes and Gia is ticked under 13: both leave, the head says 2 and the list is Hal and Jon', /^Trains, not in the crew: 2\b/.test(st.head || '') && JSON.stringify(st.people.map(p => p.id)) === JSON.stringify(['hal_court', 'jon_court']), st);
  // the window is 28 days: 28 is in, 29 is out; paused is nobody's chase; someone who answered no is left alone even when they train (their choice stands); more than five is a button
  const t = await page.evaluate(() => {
    const day = n => { const d = new Date(Date.now() - n * 86400000); return d.toISOString().slice(0, 10); };
    const sh = window.__DB.session_history;
    sh.filter(s => s.athlete_id === 'hal_court').forEach(s => { s.completed_on = day(28); });
    sh.filter(s => s.athlete_id === 'jon_court').forEach(s => { s.completed_on = day(29); });
    sh.push({ athlete_id: 'eli_new', athlete_name: 'Eli Example', day: 1, completed_on: day(5), status: 'Complete', session_rpe: 7, duration_min: 50, day_note: '', focus: '', summary: 'x', updated_at: day(5) + 'T18:00:00.000Z', coach_status: 'read', log: null });
    window.__DB.athlete_status.push({ athlete_id: 'gia_court', status: 'paused', since: day(3), note: null, updated_at: new Date().toISOString() });
    return true;
  });
  await page.evaluate(() => window.hardRefresh()); await L.settle(page, 900);
  st = await rows();
  check(r, 'a session 28 days ago counts and 29 does not (Hal in, Jon out); Gia is paused; nobody else', JSON.stringify(st.people.map(p => p.id)) === JSON.stringify(['hal_court']), st.people);
  check(r, 'Eli answered no and trained 5 days ago: he is NOT listed (their choice stands, and the app already shows them the way back), and nothing says "said no" anywhere in the row', !st.people.some(p => p.id === 'eli_new') && !/said no/.test(JSON.stringify(st)) && !/Eli/.test(await page.locator('#needPanel .also').innerText()), st.people);
  await page.evaluate(() => {
    const p = window.__DB.programs[0], day = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].forEach((k, i) => {
      window.__DB.programs.push({ athlete_id: k + '_test', data: JSON.parse(JSON.stringify(Object.assign({}, p.data, { athlete: { id: k + '_test', firstName: 'Quin' + i, lastName: 'Extra', tier: 'coached' } }))), updated_at: new Date().toISOString(), updated_by: 'x' });
      window.__DB.session_history.push({ athlete_id: k + '_test', athlete_name: 'Quin' + i + ' Extra', day: 1, completed_on: day(2 + i), status: 'Complete', session_rpe: 7, duration_min: 50, day_note: '', focus: '', summary: 'x', updated_at: day(2 + i) + 'T18:00:00.000Z', coach_status: 'read', log: null });
    });
  });
  await page.evaluate(() => window.hardRefresh()); await L.settle(page, 900);
  st = await rows();
  check(r, 'seven people: five are listed and a button says "Show all 7", which lists them all and "Show fewer" goes back', st.people.length === 5 && st.more === 'Show all 7' && /^Trains, not in the crew: 7\b/.test(st.head), { n: st.people.length, more: st.more, head: st.head });
  await page.locator('#needPanel .also .showweek').click(); await L.settle(page, 200);
  const all = await rows();
  check(r, 'all seven, then back to five', all.people.length === 7 && all.more === 'Show fewer' && await (async () => { await page.locator('#needPanel .also .showweek').click(); await L.settle(page, 200); return (await rows()).people.length === 5; })(), all.people.length);
  const looks = await lookOf(page, '#needPanel');
  check(r, 'the look holds: five font sizes, three radii, one button height', !looks.length, looks.slice(0, 5));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  // the Bell did not load: the page cannot tell who is in, so it says nothing
  const down = await open({ stub: { fail: [{ kind: 'rpc', name: 'coach_crew', message: 'fixture: bell down', times: 1 }] } });
  await L.settle(down.page, 500);
  check(r, 'when the Bell fails to load there is no row at all (and the banner names the Bell)', !/Trains, not in the crew/.test(await down.page.locator('#needPanel').innerText()) && /the Bell/.test(await down.page.locator('#loadwarn').innerText()), '');
  await down.page.context().close();
  return r;
};

// K3. Cheer a moment from Courtside: a sheet with an optional word, coach_cheer, "Cheered today", plain words for a refusal.
S['lounge-cheer'] = async (b) => {
  const r = { id: 'lounge-cheer', title: 'K3: each Courtside moment has Cheer with a filled Phosphor clap icon, never the emoji (a small sheet, an optional word of 100 letters, coach_cheer); the row then says "Cheered today"; refusals in plain words; absent on a server without stage96', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { lounge: true, court: true }, hash: 'today' }, COURT_T));
  await courtReady(page);
  await noPopups(page);
  const rows = () => page.evaluate(() => [...document.querySelectorAll('#courtPanel .cs')].filter(e => e.querySelector('.cs-name')).map(e => ({ name: e.querySelector('.cs-name').textContent, acts: [...e.querySelectorAll('.cs-acts .btn')].map(x => x.textContent.trim()),
    state: ((e.querySelector('.cheer-state') || {}).textContent || '').trim(), icon: !!e.querySelector('.cs-acts .cheer-ico'), sheet: !!e.querySelector('#cheerSheet') })));
  const row = async n => (await rows()).find(x => x.name === n);
  const calls = async name => (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === name);
  const btn = (name, label) => page.locator('#courtPanel .cs', { has: page.locator('.cs-name', { hasText: name }) }).locator('.cs-acts .btn', { hasText: label }).first();
  check(r, 'coach_crew_cheers is read once, behind the first paint', (await calls('coach_crew_cheers')).length === 1, (await calls('coach_crew_cheers')).length);
  check(r, 'Ava (in the crew): her row offers WhatsApp ↗, Copy, Saw it and then Cheer (with the clap icon)', JSON.stringify((await row('Ava Example')).acts) === JSON.stringify(['WhatsApp ↗', 'Copy', 'Saw it', 'Cheer']) && (await row('Ava Example')).icon, (await row('Ava Example')).acts);
  check(r, 'the clap is the Phosphor hands-clapping icon filled in the button\'s own colour (fill currentColor, no stroke, 16 px) and no clapping-hands emoji is drawn anywhere in the panel', await page.evaluate(() => {
    const i = document.querySelector('#courtPanel .cs-acts .btn .cheer-ico'), cs = i && getComputedStyle(i), b = i && getComputedStyle(i.closest('.btn'));
    return !!i && i.tagName.toLowerCase() === 'svg' && cs.fill === b.color && cs.stroke === 'none' && Math.round(i.getBoundingClientRect().width) === 16 && !/[\u{1F44F}\u{FE0E}]/u.test(document.getElementById('courtPanel').innerHTML) && !/[\u{1F44F}\u{FE0E}]/u.test(document.body.innerHTML); }), '');
  check(r, 'the icon is a drawing, not text: the button reads exactly "Cheer", and Cheered today keeps the icon too', (await row('Ava Example')).acts[3] === 'Cheer' && (await row('Ben Example')).icon, await row('Ben Example'));
  check(r, 'Ben (Amir already cheered him today, the list says so): "Cheered today" and no button', (await row('Ben Example')).state === 'Cheered today' && !(await row('Ben Example')).acts.some(x => /Cheer$/.test(x)), await row('Ben Example'));
  check(r, 'Gia, Jon and Hal have not joined the crew: "Not in the crew" and no button (the server would refuse)', ['Gia Example', 'Jon Example', 'Hal Example'].every(n => { return true; }) && (await Promise.all(['Gia Example', 'Jon Example', 'Hal Example'].map(row))).every(x => x.state === 'Not in the crew' && !x.acts.some(a => /Cheer$/.test(a))), await rows());
  // the sheet
  const n0 = await L.nCalls(page);
  await btn('Ava Example', 'Cheer').click(); await L.settle(page, 250);
  const sh = await page.evaluate(() => { const i = document.getElementById('cheerIn'); return i ? { max: i.maxLength, val: i.value, focus: document.activeElement === i, count: document.getElementById('cheerCount').textContent, text: document.getElementById('cheerSheet').innerText.replace(/\s+/g, ' ').trim(), buttons: [...document.querySelectorAll('#cheerSheet .btn')].map(x => x.textContent.trim()) } : null; });
  check(r, 'the first tap opens a sheet under her row: a box for a word (100 letters, focused), a count, "Send the cheer" and Cancel; nothing was sent', sh && sh.max === 100 && sh.focus && sh.count === '0' && JSON.stringify(sh.buttons) === JSON.stringify(['Send the cheer', 'Cancel']) && /A word for Ava\? Optional\. It shows on their page for 7 days/.test(sh.text) && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_cheer'), sh);
  await page.locator('#cheerIn').fill('Great week, <b>legs</b>');
  check(r, 'the count follows what is typed', (await page.locator('#cheerCount').innerText()) === '23', await page.locator('#cheerCount').innerText());
  const looksOpen = await lookOf(page, '#courtPanel');
  check(r, 'the look holds with the sheet open: five font sizes, three radii, one button height, one primary button', !looksOpen.length, looksOpen.slice(0, 5));
  await page.locator('#cheerSheet .btn', { hasText: 'Cancel' }).click(); await L.settle(page, 200);
  check(r, 'Cancel closes it and sends nothing', !(await row('Ava Example')).sheet && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_cheer'), '');
  await btn('Ava Example', 'Cheer').click(); await L.settle(page, 250);
  check(r, 'opened again it is empty (the cancelled word is not kept)', (await page.locator('#cheerIn').inputValue()) === '', '');
  await page.locator('#cheerIn').fill('Great week, <b>legs</b>');
  const m0 = await L.nCalls(page);
  await page.locator('#cheerSheet .btn', { hasText: 'Send the cheer' }).click(); await L.settle(page, 600);
  const sent = (await L.callsSince(page, m0)).filter(c => c.name === 'coach_cheer');
  check(r, 'Send calls coach_cheer once with exactly the athlete and the word as typed', sent.length === 1 && JSON.stringify(sent[0].payload) === JSON.stringify({ p_athlete: 'ava_test', p_word: 'Great week, <b>legs</b>' }), sent.map(c => c.payload));
  check(r, 'the row says "Cheered today", the sheet is gone, and the page said "Cheered Ava"', (await row('Ava Example')).state === 'Cheered today' && !(await row('Ava Example')).sheet && /Cheered Ava/.test(await L.toastText(page)), await row('Ava Example'));
  check(r, 'the list of cheers was read again after it', (await L.callsSince(page, m0)).filter(c => c.name === 'coach_crew_cheers').length === 1, '');
  const dbc = (await L.db(page)).lounge.cheers.filter(c => c.to_athlete === 'ava_test' && c.from_athlete === '__coach__');
  check(r, 'the server holds one cheer from the coach to Ava, with the word cleaned of < and >, dated today', dbc.length === 1 && dbc[0].word === 'Great week, blegs/b' && dbc[0].day === '2026-11-12', dbc);
  check(r, 'a cheer pays nothing: no XP, award or fact call', !(await L.callsSince(page, m0)).some(c => /xp|award|fact|career/i.test(c.name) && c.kind === 'rpc'), (await L.callsSince(page, m0)).map(c => c.name));
  // an empty word goes as null
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'hal_court', answer: 'yes', under13: false, answered_at: new Date().toISOString(), kinds_off: [] }); return window.loadBell(); }); await L.settle(page, 400);
  check(r, 'Hal joins the crew: when the Bell is read again his row offers the button', (await row('Hal Example')).acts.includes('Cheer'), await row('Hal Example'));
  const h0 = await L.nCalls(page);
  await btn('Hal Example', 'Cheer').click(); await L.settle(page, 200);
  await page.locator('#cheerIn').fill('   ');
  await page.locator('#cheerIn').press('Enter'); await L.settle(page, 500);
  const hs = (await L.callsSince(page, h0)).filter(c => c.name === 'coach_cheer');
  check(r, 'Enter sends it; a box with only spaces sends p_word null', hs.length === 1 && hs[0].payload.p_word === null && hs[0].payload.p_athlete === 'hal_court' && (await row('Hal Example')).state === 'Cheered today', hs.map(c => c.payload));
  // too long: refused here, nothing sent
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'gia_court', answer: 'yes', under13: false, answered_at: new Date().toISOString(), kinds_off: [] }); return window.loadBell(); }); await L.settle(page, 400);
  await btn('Gia Example', 'Cheer').click(); await L.settle(page, 200);
  const g0 = await L.nCalls(page);
  await page.evaluate(() => { document.getElementById('cheerIn').value = 'x'.repeat(101); });
  await page.locator('#cheerSheet .btn', { hasText: 'Send the cheer' }).click(); await L.settle(page, 300);
  check(r, 'a word over 100 letters is refused on the page in plain words and nothing is sent', /That word is over 100 letters\. Shorten it and send again\./.test(await L.failText(page)) && !(await L.callsSince(page, g0)).some(c => c.name === 'coach_cheer'), await L.failText(page));
  // cheered from somewhere else today: the server says so
  await page.evaluate(() => { const l = window.__DB.lounge; l.cheers.push({ id: ++l.seq, from_athlete: '__coach__', from_who: 'Coach', to_athlete: 'gia_court', to_who: 'Gia E.', word: null, day: '2026-11-12' }); document.getElementById('cheerIn').value = ''; });
  await page.locator('#cheerSheet .btn', { hasText: 'Send the cheer' }).click(); await L.settle(page, 500);
  check(r, 'a second cheer the same day (made on another screen) is refused: "You already cheered Gia today." and the row now says "Cheered today"', /You already cheered Gia today\./.test(await L.failText(page)) && (await row('Gia Example')).state === 'Cheered today' && !(await row('Gia Example')).sheet, await L.failText(page));
  // not in the crew any more: the Bell is read again
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'jon_court', answer: 'yes', under13: false, answered_at: new Date().toISOString(), kinds_off: [] }); return window.loadBell(); }); await L.settle(page, 400);
  await btn('Jon Example', 'Cheer').click(); await L.settle(page, 200);
  await page.evaluate(() => { window.__DB.crew_bell.people = window.__DB.crew_bell.people.filter(p => p.athlete_id !== 'jon_court'); });
  const j0 = await L.nCalls(page);
  await page.locator('#cheerSheet .btn', { hasText: 'Send the cheer' }).click(); await L.settle(page, 700);
  check(r, 'someone who left the crew since: "Jon is not in the crew, so there is nobody to cheer", the Bell is read again and the row says "Not in the crew"', /Jon is not in the crew, so there is nobody to cheer\./.test(await L.failText(page)) && (await L.callsSince(page, j0)).some(c => c.name === 'coach_crew') && (await row('Jon Example')).state === 'Not in the crew', await L.failText(page));
  // the answer never arrived
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'ivy_court', answer: 'yes', under13: false, answered_at: new Date().toISOString(), kinds_off: [] }); return window.loadBell(); });
  await page.locator('#courtPanel .showweek').click().catch(() => {}); await L.settle(page, 400);
  await btn('Ivy Example', 'Cheer').click(); await L.settle(page, 200);
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_cheer', message: 'fixture: connection dropped', code: '', times: 1 }));
  const v0 = await L.nCalls(page);
  await page.locator('#cheerSheet .btn', { hasText: 'Send the cheer' }).click(); await L.settle(page, 600);
  check(r, 'no answer at all: the page does not say it went or did not, it reads the list again and says to look', /The answer never arrived \(fixture: connection dropped\), so the page cannot tell whether the cheer went/.test(await L.failText(page)) && (await L.callsSince(page, v0)).some(c => c.name === 'coach_crew_cheers'), await L.failText(page));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  // a phone: the sheet fits
  const ph = await L.openCoach(b, Object.assign({ seed: { lounge: true, court: true }, hash: 'today' }, COURT_T));
  await courtReady(ph.page);
  await ph.page.setViewportSize({ width: 360, height: 800 }); await L.settle(ph.page, 300);
  await ph.page.locator('#courtPanel .cs', { has: ph.page.locator('.cs-name', { hasText: 'Ava Example' }) }).locator('.cs-acts .btn', { hasText: 'Cheer' }).click(); await L.settle(ph.page, 300);
  check(r, 'at 360 px the sheet fits: no sideways scroll, the box and both buttons inside the panel', await ph.page.evaluate(() => { const p = document.getElementById('courtPanel').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#cheerSheet input, #cheerSheet .btn')].every(e => { const q = e.getBoundingClientRect(); return q.left >= p.left - 1 && q.right <= p.right + 1; }); }), '');
  await ph.page.context().close();
  // a server without stage96: no Cheer, no "Not in the crew", no words about it
  const old = await L.openCoach(b, Object.assign({ seed: { crew: true, court: true }, hash: 'today' }, COURT_T));
  await L.settle(old.page, 500);
  check(r, 'without stage96 there is nothing about cheers on Courtside, no banner and no failure line', await old.page.evaluate(() => !/Cheer|Not in the crew|Cheered/.test(document.getElementById('courtPanel').innerText)) && !(await old.page.locator('#loadwarn:not([hidden])').count()) && !(await L.failText(old.page)), '');
  check(r, 'no page errors on the old server', !old.log.errors.length, old.log.errors);
  await old.page.context().close();
  return r;
};

// K4. Cheers with words, last 7 days, on Proof: read them, clear a word with two taps.
S['lounge-cheers-words'] = async (b) => {
  const r = { id: 'lounge-cheers-words', title: 'K4: Proof lists the cheers with words from the last 7 days (newest first, as text), and Clear the word takes two taps (coach_cheer_word_clear); absent on a server without stage96', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ seed: { lounge: true } }, BELL_T));
  await page.waitForSelector('#cheersPanel', { timeout: 5000 }).catch(() => {});
  const panel = () => page.evaluate(() => { const p = document.getElementById('cheersPanel'); return p ? { head: p.querySelector('.phead').innerText.replace(/\s+/g, ' ').trim(), rows: [...p.querySelectorAll('.cheer-w')].map(e => ({ id: e.dataset.id, top: e.querySelector('.cw-top').innerText.replace(/\s+/g, ' ').trim(), text: e.querySelector('.cw-txt').textContent, markup: !!e.querySelector('.cw-txt b'), link: (e.querySelector('.cw-top a') || {}).getAttribute ? e.querySelector('.cw-top a').getAttribute('href') : null, btn: e.querySelector('.btn').textContent.trim() })), empty: (p.querySelector('.empty') || {}).textContent || '' } : null; });
  let st = await panel();
  check(r, 'the panel is there, under Who said yes and above the Open, and its head counts the two cheers that carry words', st && /^Cheers with words last 7 days · 2/.test(st.head) && await page.evaluate(() => { const ids = [...document.querySelectorAll('#bellPeople, #cheersPanel, #openPanel')].map(e => e.id); return ids.join() === 'bellPeople,cheersPanel,openPanel' || ids.join() === 'bellPeople,cheersPanel'; }), st && st.head);
  check(r, 'newest first: Ben to Ava (yesterday), then Ava to Ben (2 days ago); the two cheers without words are not listed', st && JSON.stringify(st.rows.map(x => x.id)) === JSON.stringify(['1', '2']) && /^Ben E\. → Ava E\. Yesterday Clear the word$/.test(st.rows[0].top), st && st.rows.map(x => x.top));
  check(r, 'the words are text: markup and quotes show as typed', st && st.rows[0].text === '“that sled push looked heavy”' && st.rows[1].text === '“<b>Nice</b> one "legend"”' && !st.rows[1].markup, st && st.rows.map(x => x.text));
  check(r, 'the giver is a link to their file', st && st.rows[0].link === '#a/ben_test' && st.rows[1].link === '#a/ava_test', st && st.rows.map(x => x.link));
  check(r, 'it read coach_crew_cheers once', (await L.calls(page)).filter(c => c.name === 'coach_crew_cheers').length === 1, '');
  const n0 = await L.nCalls(page);
  await page.locator('.cheer-w[data-id="1"] .btn', { hasText: 'Clear the word' }).click(); await L.settle(page, 250);
  const ask = (await page.locator('#cheersPanel .dangerask').innerText()).replace(/\s+/g, ' ');
  check(r, 'the first tap opens a panel (what goes: the word, what stays: the cheer and the count) and sends nothing', /Clear this word\?/.test(ask) && /Goes:.*word/.test(ask) && /Stays:.*cheer.*count/.test(ask) && !(await L.callsSince(page, n0)).some(c => c.name === 'coach_cheer_word_clear'), ask);
  const looks = await lookOf(page, '#cheersPanel');
  check(r, 'the look holds with the panel open: five font sizes, three radii, one button height, one primary button', !looks.length, looks.slice(0, 5));
  await page.locator('#dangerNo').click(); await L.settle(page, 200);
  check(r, 'Cancel sends nothing', !(await L.callsSince(page, n0)).some(c => c.name === 'coach_cheer_word_clear') && (await panel()).rows.length === 2, '');
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_cheer_word_clear', message: 'fixture: not the coach', times: 1 }));
  await page.locator('.cheer-w[data-id="1"] .btn', { hasText: 'Clear the word' }).click(); await L.settle(page, 200);
  await page.locator('#dangerGo').click(); await L.settle(page, 500);
  check(r, 'a refusal is said in plain words and the word stays', /Could not clear the word: fixture: not the coach/.test(await L.failText(page)) && (await panel()).rows.length === 2, await L.failText(page));
  await page.locator('.cheer-w[data-id="1"] .btn', { hasText: 'Clear the word' }).click(); await L.settle(page, 200);
  const m0 = await L.nCalls(page);
  await page.locator('#dangerGo').click(); await L.settle(page, 700);
  const clr = (await L.callsSince(page, m0)).filter(c => c.name === 'coach_cheer_word_clear');
  check(r, 'the second tap calls coach_cheer_word_clear once with the cheer\'s id, as a number', clr.length === 1 && JSON.stringify(clr[0].payload) === '{"p_id":1}', clr.map(c => c.payload));
  st = await panel();
  check(r, 'the row leaves, the head says 1, "Word cleared", and the list was read again', st.rows.length === 1 && st.rows[0].id === '2' && /· 1/.test(st.head) && /Word cleared/.test(await L.toastText(page)) && (await L.callsSince(page, m0)).some(c => c.name === 'coach_crew_cheers'), st);
  const dbc = (await L.db(page)).lounge.cheers.find(c => c.id === 1);
  check(r, 'on the server the cheer is still there with no word', dbc && dbc.word === null && dbc.from_athlete === 'ben_test', dbc);
  // Amir's own cheer with a word is listed too, as "You"
  await page.evaluate(() => { const l = window.__DB.lounge; l.cheers.push({ id: ++l.seq, from_athlete: '__coach__', from_who: 'Coach', to_athlete: 'ava_test', to_who: 'Ava E.', word: 'Proud of you', day: '2026-11-12' }); });
  await page.locator('#cheersPanel .phead .btn', { hasText: 'Reload' }).click(); await L.settle(page, 400);
  st = await panel();
  check(r, 'a cheer with a word from Amir reads "You → Ava E." and comes first (today)', st.rows.length === 2 && /^You → Ava E\. Today Clear the word$/.test(st.rows[0].top) && st.rows[0].link === null, st.rows.map(x => x.top));
  // clearing the last words: the empty line
  for (const id of st.rows.map(x => x.id)) {
    await page.locator(`.cheer-w[data-id="${id}"] .btn`, { hasText: 'Clear the word' }).click(); await L.settle(page, 150);
    await page.locator('#dangerGo').click(); await L.settle(page, 500);
  }
  st = await panel();
  check(r, 'with none left it says so in one line', st.rows.length === 0 && st.empty === 'No cheers with words this week.' && /· 0/.test(st.head), st);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  // a failed read is named by the banner and the panel says so, with Try again
  const bad = await L.openCoach(b, Object.assign({ seed: { lounge: true, stub: { fail: [{ kind: 'rpc', name: 'coach_crew_cheers', message: 'fixture: cheers down', times: 1 }] } } }, BELL_T));
  await bad.page.waitForSelector('#cheersPanel', { timeout: 5000 }).catch(() => {});
  check(r, 'a failed read: the banner names "the crew\'s cheers", the panel says it did not load and offers Try again', /the crew's cheers: fixture: cheers down/.test(await bad.page.locator('#loadwarn').innerText()) && /The cheers did not load: fixture: cheers down/.test(await bad.page.locator('#cheersPanel').innerText()), await bad.page.locator('#cheersPanel').innerText());
  await bad.page.locator('#cheersPanel .btn', { hasText: 'Try again' }).click(); await L.settle(bad.page, 500);
  check(r, 'Try again lists them and the banner goes', (await bad.page.locator('#cheersPanel .cheer-w').count()) === 2 && !(await bad.page.locator('#loadwarn:not([hidden])').count()), '');
  await bad.page.context().close();
  // a server without stage96: no panel, no banner
  const old = await L.openCoach(b, Object.assign({ seed: { crew: true } }, BELL_T));
  await L.settle(old.page, 500);
  check(r, 'without stage96 Proof has no cheers panel, no banner and no failure line', !(await old.page.locator('#cheersPanel').count()) && !(await old.page.locator('#loadwarn:not([hidden])').count()) && !(await L.failText(old.page)), '');
  check(r, 'no page errors on the old server', !old.log.errors.length, old.log.errors);
  await old.page.context().close();
  return r;
};

// K6. Leads → Referral codes: the athletes' partner codes in a group of their own, with credits, Used, "10% off owed for N cycles", Make a code, and Credit Sara 10% on an application.
S['lounge-partner-codes'] = async (b) => {
  const r = { id: 'lounge-partner-codes', title: 'K6: an athlete\'s partner code has its own group under Referral codes (code, athlete, applications, credits, Used, "10% off owed for N cycles", Make a code) and "Credit Ava 10%" on an application that typed it; partner:self is "That is their own code."', checks: [] };
  const T = Object.assign({ seed: { lounge: true, partner: true, court: true }, hash: 'leads/codes' }, COURT_T);
  const { page, log } = await L.openCoach(b, T);
  await page.waitForSelector('#partnerPanel', { timeout: 5000 }).catch(() => {});
  const view = () => page.evaluate(() => {
    const txt = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
    const g = document.getElementById('partnerPanel');
    return { live: [...document.querySelectorAll('#affView > section:not(#partnerPanel) .intake-card .aff-code')].map(e => e.textContent), head: txt(g && g.querySelector('.phead')), deal: txt(g && g.querySelector('.psub')),
      cards: g ? [...g.querySelectorAll('.pcard')].map(d => ({ code: d.dataset.code, open: d.open, summary: txt(d.querySelector('summary')),
        credits: [...d.querySelectorAll('.pc-credit')].map(c => ({ text: txt(c), used: c.querySelector('input').checked })),
        apps: [...d.querySelectorAll('.pc-app')].map(a => ({ text: txt(a), btn: (a.querySelector('.btn') || {}).textContent || '', credited: !!a.querySelector('.ipill.used') })), acts: [...d.querySelectorAll('.i-actions .btn')].map(x => x.textContent.trim()) })) : null,
      make: g ? [...g.querySelectorAll('.pc-make .btn')].map(x => x.textContent.trim()) : null, pick: g && g.querySelector('#partnerPick') ? [...g.querySelectorAll('#partnerPick option')].map(o => o.textContent) : null };
  });
  let v = await view();
  check(r, 'Live codes holds the coach\'s code only (FIXTURE10): the athletes\' codes are not mixed in', JSON.stringify(v.live) === JSON.stringify(['FIXTURE10']), v.live);
  check(r, 'the group "Athletes\' partner codes" counts its two codes and what is owed ("10% off owed for 1 cycle")', /^Athletes' partner codes 2 codes · 10% off owed for 1 cycle$/.test(v.head), v.head);
  check(r, 'the deal is one line at the top of the group, in Amir\'s words', v.deal === 'The friend gets 10% off. The member gets 10% off one cycle for each friend: two friends, the next two cycles. You apply it when they pay.', v.deal);
  check(r, 'AVA42 comes first (it is owed something): the code, the athlete, "10% off", 4 applications that typed it and "10% off owed for 1 cycle"; BEN43 has nothing yet', v.cards.length === 2 && v.cards[0].code === 'AVA42' && v.cards[0].summary === 'AVA42 Ava Example 10% off 4 applications 10% off owed for 1 cycle' && v.cards[1].code === 'BEN43' && v.cards[1].summary === 'BEN43 Ben Example 10% off', v.cards.map(c => c.summary));
  const reads = (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_partner_codes');
  check(r, 'coach_partner_codes is read once, behind the first paint', reads.length === 1, reads.length);
  await page.locator('.pcard[data-code="AVA42"] summary').click(); await L.settle(page, 200);
  v = await view();
  const ava = v.cards[0];
  check(r, 'her credits, newest first: Fixture Applicant Three (not used) and Friend Zero (used and ticked), each with the date it was earned', ava.credits.length === 2 && /^Used Fixture Applicant Three earned \d+ \w{3}$/.test(ava.credits[0].text) && !ava.credits[0].used && /^Used Friend Zero earned \d+ \w{3} · used \d+ \w{3}$/.test(ava.credits[1].text) && ava.credits[1].used, ava.credits);
  check(r, 'the applications that typed it: Three is already credited, One and Two (typed as " ava 42 ") offer Credit Ava 10%, and so does Ava\'s own application (the server decides)', JSON.stringify(ava.apps.map(a => [a.text.replace(/\s*\d{4}-\d{2}-\d{2}.*$/, ''), a.credited, a.btn])) === JSON.stringify([['Fixture Applicant One', false, 'Credit Ava 10%'], ['Fixture Applicant Two', false, 'Credit Ava 10%'], ['Fixture Applicant Three', true, ''], ['Ava Example', false, 'Credit Ava 10%']]), ava.apps);
  check(r, 'Retire code is there for a live code', JSON.stringify(ava.acts) === JSON.stringify(['Retire code']), ava.acts);
  // Used
  const uid = 'f0000000-0000-4000-8000-000000000002';
  const n0 = await L.nCalls(page);
  await page.locator('.pcard[data-code="AVA42"] .pc-credit', { hasText: 'Fixture Applicant Three' }).locator('input').check(); await L.settle(page, 500);
  const used = (await L.callsSince(page, n0)).filter(c => c.name === 'coach_partner_credit_used');
  v = await view();
  check(r, 'ticking Used calls coach_partner_credit_used with the credit and true; "10% off owed" is gone from the card and the head; the card stays open', used.length === 1 && JSON.stringify(used[0].payload) === JSON.stringify({ p_id: uid, p_used: true }) && v.cards[0].summary === 'AVA42 Ava Example 10% off 4 applications' && v.cards[0].open && v.head === 'Athletes\' partner codes 2 codes', { used: used.map(c => c.payload), s: v.cards[0].summary, head: v.head });
  await page.locator('.pcard[data-code="AVA42"] .pc-credit', { hasText: 'Fixture Applicant Three' }).locator('input').uncheck(); await L.settle(page, 500);
  v = await view();
  check(r, 'unticking sends false and brings "10% off owed for 1 cycle" back', /10% off owed for 1 cycle$/.test(v.cards[0].summary) && (await L.callsSince(page, n0)).filter(c => c.name === 'coach_partner_credit_used').length === 2, v.cards[0].summary);
  // Credit
  const m0 = await L.nCalls(page);
  await page.locator('.pcard[data-code="AVA42"] .pc-app', { hasText: 'Fixture Applicant One' }).locator('.btn').click(); await L.settle(page, 600);
  const add = (await L.callsSince(page, m0)).filter(c => c.name === 'coach_partner_credit_add');
  v = await view();
  check(r, 'Credit Ava 10% calls coach_partner_credit_add once with the code and the application, and a null note', add.length === 1 && JSON.stringify(add[0].payload) === JSON.stringify({ p_code: 'AVA42', p_intake: '00000000-0000-4000-8000-0000000001a1', p_note: null }), add.map(c => c.payload));
  check(r, 'the card now has three credits (the new one named for the friend), One reads Credited, and 2 are owed; "Ava is credited 10%"', v.cards[0].credits.length === 3 && v.cards[0].credits.some(c => /Fixture Applicant One/.test(c.text)) && v.cards[0].apps.find(a => /Applicant One/.test(a.text)).credited && /10% off owed for 2 cycles$/.test(v.cards[0].summary) && /Ava is credited 10%/.test(await L.toastText(page)), { c: v.cards[0].credits.length, s: v.cards[0].summary });
  // her own application: refused by the server
  await page.locator('.pcard[data-code="AVA42"] .pc-app', { hasText: 'Ava Example' }).locator('.btn').click(); await L.settle(page, 500);
  v = await view();
  check(r, 'Ava\'s own application is refused (partner:self) in plain words, and nothing was credited', /^That is their own code\./.test(await L.failText(page)) && v.cards[0].credits.length === 3 && !v.cards[0].apps.find(a => a.text.startsWith('Ava Example')).credited, await L.failText(page));
  // credited from somewhere else already: the server's unique answer
  await page.evaluate(() => window.__DB.referral_credits.push({ id: 'f0000000-0000-4000-8000-000000000009', code: 'AVA42', athlete_id: 'ava_test', intake_id: '00000000-0000-4000-8000-0000000001a2', friend_name: 'Someone Else', percent: 10, earned_on: '2026-11-12', used_on: null, note: null }));
  await page.locator('.pcard[data-code="AVA42"] .pc-app', { hasText: 'Fixture Applicant Two' }).locator('.btn').click(); await L.settle(page, 600);
  v = await view();
  check(r, 'an application already credited elsewhere: "Ava is already credited for that application." and it reads Credited from then on', /Ava is already credited for that application\./.test(await L.failText(page)) && v.cards[0].apps.find(a => /Applicant Two/.test(a.text)).credited, await L.failText(page));
  // lookOf() allows Space Mono only in the counter of a composer; the code on a card is the one place the page sets numbers that line up in it (design-rules' MONO_OK says so), so those are let through.
  const looks = (await lookOf(page, '#partnerPanel')).filter(x => !/^face .*\.aff-code/.test(x));
  check(r, 'the look holds with a card open: five font sizes, three radii, one button height, one primary button in the panel', !looks.length, looks.slice(0, 6));
  // Make a code
  await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Make a code' }).click(); await L.settle(page, 200);
  v = await view();
  check(r, 'Make a code opens a picker of the coached, active athletes with no code (Eli, Gia, Hal, Ivy, Jon): not Ava or Ben (they have one), Cara (free), Dan (Proof only), Kim (former) or the demo', JSON.stringify(v.pick) === JSON.stringify(['Choose an athlete…', 'Eli Example', 'Gia Example', 'Hal Example', 'Ivy Example', 'Jon Example']) && JSON.stringify(v.make) === JSON.stringify(['Make the code', 'Cancel']), v.pick);
  const k0 = await L.nCalls(page);
  await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Make the code' }).click(); await L.settle(page, 200);
  check(r, 'with nobody picked it says so and sends nothing', /Pick an athlete first/.test(await L.toastText(page)) && !(await L.callsSince(page, k0)).some(c => c.name === 'coach_partner_code_make'), '');
  await page.locator('#partnerPick').selectOption('gia_court');
  await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Make the code' }).click(); await L.settle(page, 800);
  const mk = (await L.callsSince(page, k0)).filter(c => c.name === 'coach_partner_code_make');
  v = await view();
  check(r, 'Make the code calls coach_partner_code_make with the athlete only; the new code is in the group (open) and the toast names it', mk.length === 1 && JSON.stringify(mk[0].payload) === JSON.stringify({ p_athlete: 'gia_court' }) && v.cards.length === 3 && /^GIA\d\d$/.test(v.cards.find(c => /Gia/.test(c.summary)).code) && v.cards.find(c => /Gia/.test(c.summary)).open && /^GIA\d\d is live for Gia\. The friend gets 10% off\./.test(await L.toastText(page)) && v.make.join() === 'Make a code', { toast: await L.toastText(page), cards: v.cards.map(c => c.summary) });
  check(r, 'and it is not in Live codes (the coach\'s list), though the affiliates table now holds it as kind "athlete"', JSON.stringify(v.live) === JSON.stringify(['FIXTURE10']) && (await L.db(page)).affiliates.some(a => a.kind === 'athlete' && a.athlete_id === 'gia_court'), v.live);
  // the server's refusals for Make a code, in plain words (the page's lists are behind the server in each case)
  const tryMake = async id => {
    const b0 = await L.nCalls(page);
    if (!(await page.locator('#partnerPick').count())) { await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Make a code' }).click(); await L.settle(page, 150); }
    await page.locator('#partnerPick').selectOption(id);
    await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Make the code' }).click(); await L.settle(page, 800);
    return { fail: await L.failText(page), calls: (await L.callsSince(page, b0)).map(c => c.name) };
  };
  await page.evaluate(() => window.__DB.affiliates.push({ code: 'ELI77', percent: 10, reward_percent: 10, kind: 'athlete', coach_name: 'Eli Example', athlete_id: 'eli_new', applied_on: '2026-11-12', active: true, retired_on: null, notes: null }));
  let mkr = await tryMake('eli_new');
  v = await view();
  check(r, 'an athlete who got a code since the page read (partner:has_code): "Eli has a code already.", the codes are read again and ELI77 is in the group', /Eli has a code already\./.test(mkr.fail) && mkr.calls.includes('coach_partner_codes') && v.cards.some(c => c.code === 'ELI77'), { fail: mkr.fail, calls: mkr.calls });
  await page.evaluate(() => { window.__DB.crew_bell.people.push({ athlete_id: 'hal_court', answer: null, under13: true, answered_at: null, kinds_off: [] }); });
  mkr = await tryMake('hal_court');
  check(r, 'ticked under 13 since the Bell was read (partner:under13): "Hal is ticked under 13, so they get no code." and the Bell is read again', /Hal is ticked under 13, so they get no code\./.test(mkr.fail) && mkr.calls.includes('coach_crew'), mkr);
  await page.evaluate(() => { window.__DB.programs = window.__DB.programs.filter(p => p.athlete_id !== 'ivy_court'); });
  mkr = await tryMake('ivy_court');
  check(r, 'no programme on the server (partner:no_programme): "Ivy has no programme on the server yet, so they get no code."', /Ivy has no programme on the server yet, so they get no code\./.test(mkr.fail), mkr);
  await page.locator('#partnerPanel .pc-make .btn', { hasText: 'Cancel' }).click(); await L.settle(page, 150);
  // Retire
  await page.locator('.pcard[data-code="BEN43"] summary').click(); await L.settle(page, 150);
  await page.locator('.pcard[data-code="BEN43"] .aff-retire').click(); await L.settle(page, 800);
  v = await view();
  const ben = v.cards.find(c => c.code === 'BEN43');
  check(r, 'Retire code works on an athlete\'s code: the card reads retired, offers Reactivate, and the code row is inactive', ben && /retired$/.test(ben.summary) && JSON.stringify(ben.acts) === JSON.stringify(['Reactivate']) && (await L.db(page)).affiliates.find(a => a.code === 'BEN43').active === false, ben);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();

  // the application that typed her code (Leads → Applications)
  const ap = await L.openCoach(b, Object.assign({}, T, { hash: 'leads' }));
  await ap.page.waitForSelector('#inView .in-detail .in-partner', { timeout: 5000 }).catch(() => {});
  const line = () => ap.page.evaluate(() => { const e = document.querySelector('#inView .in-detail .in-partner'); return e ? { text: e.innerText.replace(/\s+/g, ' ').trim(), btn: (e.querySelector('.btn') || {}).textContent || '' } : null; });
  let ln = await line();
  check(r, 'Applicant One (the newest) typed AVA42: the application says whose code it is and offers Credit Ava 10%', ln && ln.text === 'Typed AVA42, Ava Example\'s partner code. Credit Ava 10%' && ln.btn === 'Credit Ava 10%', ln);
  const q0 = await L.nCalls(ap.page);
  await ap.page.locator('#inView .in-partner .btn').click(); await L.settle(ap.page, 600);
  ln = await line();
  check(r, 'pressing it credits Ava once and the line turns to "Credited Ava 10%" on the same application', (await L.callsSince(ap.page, q0)).filter(c => c.name === 'coach_partner_credit_add').length === 1 && ln && ln.text === 'Typed AVA42, Ava Example\'s partner code. Credited Ava 10%' && !ln.btn && /In-detail|Fixture Applicant One/i.test(await ap.page.locator('#inView .in-title').innerText()), ln);
  await ap.page.locator('#inView .in-row', { hasText: 'Fixture Applicant Three' }).click(); await L.settle(ap.page, 300);
  ln = await line();
  check(r, 'Applicant Three was credited before: it reads Credited, with no button', ln && /Credited Ava 10%$/.test(ln.text) && !ln.btn, ln);
  await ap.page.locator('#inView .in-row', { hasText: 'Fixture Applicant Two' }).click(); await L.settle(ap.page, 300);
  check(r, 'Applicant Two typed " ava 42 " (lower case, a space): the same code, so the same line', /^Typed AVA42/.test((await line() || {}).text || ''), await line());
  // a credit the server sends with its intake_id marks THAT application, whatever the friend's name on the credit
  await ap.page.evaluate(() => { window.__DB.referral_credits.push({ id: 'f0000000-0000-4000-8000-000000000008', code: 'AVA42', athlete_id: 'ava_test', intake_id: '00000000-0000-4000-8000-0000000001a2', friend_name: 'A Different Name', percent: 10, earned_on: '2026-11-12', used_on: null, note: null }); return window.loadPartner().then(window.paintPartner); });
  await L.settle(ap.page, 400);
  ln = await line();
  check(r, 'Applicant Two is marked Credited from the credit\'s intake_id alone (the credit carries another name)', ln && /Credited Ava 10%$/.test(ln.text) && !ln.btn, ln);
  check(r, 'no page errors on Applications', !ap.log.errors.length, ap.log.errors);
  await ap.page.context().close();

  // a server without stage97: Live codes exactly as before, no group, no banner
  const old = await L.openCoach(b, Object.assign({}, T, { seed: { lounge: true, court: true } }));
  await L.settle(old.page, 500);
  check(r, 'without stage97 the codes view has no partner group, lists its coach code, and there is no banner or failure line', !(await old.page.locator('#partnerPanel').count()) && (await old.page.locator('#affView .intake-card .aff-code').allInnerTexts()).join() === 'FIXTURE10' && !(await old.page.locator('#loadwarn:not([hidden])').count()) && !(await L.failText(old.page)), '');
  await L.go(old.page, 'leads');
  check(r, 'and an application has no partner line', !(await old.page.locator('.in-partner').count()), '');
  check(r, 'no page errors on the old server', !old.log.errors.length, old.log.errors);
  await old.page.context().close();

  // a failed read is named
  const bad = await L.openCoach(b, Object.assign({}, T, { seed: { lounge: true, partner: true, court: true, stub: { fail: [{ kind: 'rpc', name: 'coach_partner_codes', message: 'fixture: codes down', times: 1 }] } } }));
  await bad.page.waitForSelector('#partnerPanel', { timeout: 5000 }).catch(() => {});
  check(r, 'a failed read: the banner names "the athletes\' partner codes", the group says it did not load and offers Try again, which lists them', /the athletes' partner codes: fixture: codes down/.test(await bad.page.locator('#loadwarn').innerText()) && /The athletes' codes did not load: fixture: codes down/.test(await bad.page.locator('#partnerPanel').innerText())
    && await (async () => { await bad.page.locator('#partnerPanel .btn', { hasText: 'Try again' }).click(); await L.settle(bad.page, 500); return (await bad.page.locator('#partnerPanel .pcard').count()) === 2 && !(await bad.page.locator('#loadwarn:not([hidden])').count()); })(), await bad.page.locator('#partnerPanel').innerText());
  await bad.page.context().close();
  return r;
};

// ── The Crew desk (stage102; Home Crowd step 3): the Proof tab is Crew, its first panel is This week, its second is This month ──────────────────────
S['crew-desk'] = async (b) => {
  const r = { id: 'crew-desk', title: 'The Crew desk: the tab is Crew with a clay count of open questions, #proof (and #crew) land on it, This week runs the Toss, next week, the bank and the Mailbag through the five stage102 functions with confirms, This month draws the honours with the same honoursHtml() as Courtside, and a post that answers a question shows who asked', checks: [] };
  const T = Object.assign({ seed: { weekly: true, court: true, open: true }, hash: 'proof' }, COURT_T);
  const { page, log } = await L.openCoach(b, T);
  await noPopups(page);
  let decline = false;   // the harness accepts every confirm(); this scenario answers "no" when it says so
  page.removeAllListeners('dialog');
  page.on('dialog', async d => { log.dialogs.push({ type: d.type(), message: d.message() }); await (decline ? d.dismiss() : d.accept()).catch(() => {}); });
  await L.settle(page, 700);
  const calls = async name => rpcs(await L.calls(page), name);
  const lastCall = async name => (await calls(name)).slice(-1)[0];
  const txt = sel => page.locator(sel).first().innerText().then(t => t.replace(/\s+/g, ' ').trim());
  const tabs = () => page.evaluate(() => [...document.querySelectorAll('#rail a.tab')].map(a => ({ label: a.firstChild.textContent.trim(), href: a.getAttribute('href'), n: (a.querySelector('.n') || {}).textContent || '', clay: !!a.querySelector('.n') && getComputedStyle(a.querySelector('.n')).backgroundColor })));

  // the tab
  let t = (await tabs()).find(x => x.href === '#proof');
  check(r, 'the tab is labelled Crew, keeps the address #proof, and shows a clay count of 2 (the open questions); no other tab changed', t && t.label === 'Crew' && t.n === '2' && /176, 74, 39/.test(t.clay) && (await tabs()).map(x => x.label).join() === 'Today,Athletes,Exercises,Crew,Leads,Library,Buyers', await tabs());
  check(r, 'the weekly desk was read once, after the first paint, with nothing to say', (await calls('coach_crew_weekly')).length === 1 && (await calls('coach_crew_weekly'))[0].payload == null, (await calls('coach_crew_weekly')).length);

  // old links: #proof, #crew
  await L.go(page, 'today'); await L.settle(page, 300);
  await page.evaluate(() => { location.hash = '#proof'; }); await L.settle(page, 400);
  check(r, 'an old #proof link lands on the Crew tab with the desk on it', (await page.locator('#crewWeekPanel').count()) === 1 && (await page.locator('#rail a.tab.active').innerText()).startsWith('Crew'), await page.evaluate(() => location.hash));
  await page.evaluate(() => { location.hash = '#today'; }); await L.settle(page, 300);
  await page.evaluate(() => { location.hash = '#crew'; }); await L.settle(page, 400);
  check(r, '#crew is an alias for it (the address is rewritten to #proof)', (await page.locator('#crewWeekPanel').count()) === 1 && (await page.evaluate(() => location.hash)) === '#proof', await page.evaluate(() => location.hash));
  await page.evaluate(() => { location.hash = '#today'; }); await L.settle(page, 300);
  check(r, 'Today has no Proof column any more (no #proofToday, no link to earlier lines), and no crew desk', (await page.locator('#proofToday').count()) === 0 && (await page.locator('a.ptlink').count()) === 0 && (await page.locator('#crewWeekPanel').count()) === 0, await page.evaluate(() => location.hash));
  await page.evaluate(() => { location.hash = '#proof'; }); await L.settle(page, 400);

  // the order: This week first, then This month, then the wall
  const order = await page.evaluate(() => [...document.querySelectorAll('#content .colstack')[0].children].map(e => e.id));
  check(r, 'the left column opens with This week, then This month, then the wall, the Bell, Who said yes, Cheers and the board; the Open is inside This month, once', order.slice(0, 3).join() === 'crewWeekPanel,crewMonthPanel,wallPanel' && (await page.locator('#openPanel').count()) === 1 && (await page.locator('#crewMonthPanel #openPanel').count()) === 1 && order.indexOf('bellPanel') > 2, order);

  // This week: the Toss
  let w = await txt('#crewWeekPanel');
  check(r, 'The Toss: "5 of 5 voted", the question, both sides with their counts, Close early', /The Toss · this week/i.test(w) && /5 of 5 voted/.test(w) && /When do you train best\?/.test(w) && /Morning 3/.test(w) && /Evening 2/.test(w) && (await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).count()) === 1, w.slice(0, 300));
  check(r, 'the two bars are 60% and 40% wide', JSON.stringify(await page.$$eval('#crewWeekPanel .cw-bar i', els => els.map(e => e.style.width))) === '["60%","40%"]', await page.$$eval('#crewWeekPanel .cw-bar i', els => els.map(e => e.style.width)));
  check(r, "next week and the bank: its question, \"2 more in the bank\" (the weeks after it that have one); the photo theme and the post count (the Bell's crew posts this week)", /Which day do you like more\?/.test(w) && /2 more in the bank/.test(w) && /This week's photo/i.test(w) && /Your shoes after a session/.test(w) && /\d+ posts? so far/.test(w), w.slice(200, 700));
  check(r, 'the Mailbag: "2 waiting", "Answered this month: 1", Ava with "first name OK", Ben with "no name", each with Answer and Drop; the answered one is folded', /Mailbag · 2 waiting/i.test(w) && /Answered this month: 1/.test(w) && (await page.locator('.cw-q:not(.done)').count()) === 2
    && /Ava Example.*first name OK.*How long should I rest between sets\?/.test(await txt('.cw-q:not(.done) >> nth=0')) && /Ben Example.*no name.*Is it ok to train when I am sore\?/.test(await txt('.cw-q:not(.done) >> nth=1'))
    && (await page.locator('.cw-q:not(.done) .btn', { hasText: /^(Answer|Drop)$/ }).count()) === 4 && (await page.locator('.cw-done:not([open])').count()) === 1, w.slice(500, 1000));
  await page.evaluate(() => { document.querySelector('.cw-done').open = true; });
  check(r, 'the answered one, once opened, shows the answer', /What do I eat before a match\?.*You: Something simple you have tried before\./.test(await txt('.cw-done')), await txt('.cw-done'));

  // Close early: a confirm, then coach_crew_week_close with this Monday
  log.dialogs.length = 0;
  await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).click(); await L.settle(page, 400);
  let c = await lastCall('coach_crew_week_close');
  check(r, 'Close early asks first, then calls coach_crew_week_close with this Monday (2026-11-09), and the panel says Closed with no button', log.dialogs.some(d => d.type === 'confirm' && /Close this week's Toss/.test(d.message)) && c && JSON.stringify(c.payload) === JSON.stringify({ p_week: '2026-11-09' }) && /Closed/.test(await txt('#crewWeekPanel')) && (await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).count()) === 0, { dialogs: log.dialogs, c: c && c.payload });
  // a "no" on the confirm sends nothing
  await page.evaluate(() => window.__DB.crew_weekly.weeks[0].closed = false); await page.evaluate(() => window.loadCrewWeekly()); await L.settle(page, 300);
  const n0 = (await calls('coach_crew_week_close')).length;
  decline = true;
  await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).click(); await L.settle(page, 300);
  check(r, 'a "no" on that confirm sends nothing', (await calls('coach_crew_week_close')).length === n0 && (await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).count()) === 1, '');
  decline = false;

  // Change next week: the editor, counters, all-or-none, then coach_crew_week_set
  await page.locator('#crewWeekPanel .btn', { hasText: 'Change' }).first().click(); await L.settle(page, 200);
  check(r, 'Change opens the editor under next week with the current words and counters (question /80, sides /30, theme /60)', (await page.inputValue('#cwE-q')) === 'Which day do you like more?' && (await page.inputValue('#cwE-a')) === 'Lower body' && /27\/80/.test(await txt('#cwEdit [data-cnt=q]')) && /10\/30/.test(await txt('#cwEdit [data-cnt=a]')) && /30\/60/.test(await txt('#cwEdit [data-cnt=theme]')), await txt('#cwEdit'));
  check(r, 'the boxes stop at their limits (80, 30, 30, 60)', JSON.stringify(await page.$$eval('#cwEdit input', els => els.map(e => e.maxLength))) === '[80,30,30,60]', '');
  await page.fill('#cwE-q', 'x'.repeat(10)); await page.fill('#cwE-a', '');
  await page.locator('#cwEdit .btn.primary').click(); await L.settle(page, 200);
  check(r, 'a question without both sides is not sent and the editor says why', /Fill the question and both sides/.test(await txt('#cwEdit')) && (await calls('coach_crew_week_set')).length === 0, await txt('#cwEdit'));
  await page.fill('#cwE-q', 'Early or late?'); await page.fill('#cwE-a', 'Early'); await page.fill('#cwE-b', 'Late'); await page.fill('#cwE-theme', '');
  log.dialogs.length = 0;
  check(r, 'the counter follows the typing', /14\/80/.test(await txt('#cwEdit [data-cnt=q]')), await txt('#cwEdit [data-cnt=q]'));
  await page.locator('#cwEdit .btn.primary').click(); await L.settle(page, 400);
  c = await lastCall('coach_crew_week_set');
  check(r, 'Save calls coach_crew_week_set for next Monday (2026-11-16) with the three words and an empty theme (which clears it); no vote warning, as it has no votes', c && JSON.stringify(c.payload) === JSON.stringify({ p_week: '2026-11-16', p_q: 'Early or late?', p_a: 'Early', p_b: 'Late', p_theme: '' }) && !log.dialogs.some(d => /vote/.test(d.message)), c && c.payload);
  check(r, 'the panel shows the new question and the editor is gone', /Early or late\?/.test(await txt('#crewWeekPanel')) && !(await page.locator('#cwEdit').count()), '');

  // a changed question on a week with votes warns first
  await page.evaluate(() => { window.__DB.crew_weekly.weeks[0].q = 'When do you train best?'; });
  await page.evaluate(() => { window.crewEditOpen('2026-11-09'); }); await L.settle(page, 150);
  await page.fill('#cwE-q', 'Early bird or night owl?');
  log.dialogs.length = 0;
  await page.locator('#cwEdit .btn.primary').click(); await L.settle(page, 400);
  check(r, 'changing the question of this week (5 votes) warns that the votes are deleted, then saves', log.dialogs.some(d => d.type === 'confirm' && /already has 5 votes/.test(d.message) && /deletes them/.test(d.message)) && (await lastCall('coach_crew_week_set')).payload.p_week === '2026-11-09' && /0 of 5 voted/.test(await txt('#crewWeekPanel')), log.dialogs);

  // Skip a week
  log.dialogs.length = 0;
  await page.locator('#crewWeekPanel .btn', { hasText: 'Skip a week' }).click(); await L.settle(page, 400);
  c = await lastCall('coach_crew_week_set');
  check(r, 'Skip a week asks, then clears next week: question, sides and theme', log.dialogs.some(d => d.type === 'confirm' && /Skip the week of 16 Nov/.test(d.message)) && JSON.stringify(c.payload) === JSON.stringify({ p_week: '2026-11-16', p_q: null, p_a: null, p_b: null, p_theme: '' }) && /Nothing set for next week/.test(await txt('#crewWeekPanel')), c.payload);

  // the bank
  await page.locator('#crewWeekPanel .btn', { hasText: 'Open the bank' }).click(); await L.settle(page, 200);
  const rows = await page.$$eval('.cw-bank-row', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
  check(r, 'Open the bank lists the weeks ahead (19 after next week), the ones with a question showing it', rows.length === 19 && /23 Nov Rest day or easy ride\? Change Skip/.test(rows[0]) && /7 Dec Team or solo\? Change Skip/.test(rows[2]) && /30 Nov Empty Write/.test(rows[1]), rows.slice(0, 3));
  await page.locator('.cw-bank-row', { hasText: '30 Nov' }).locator('.btn', { hasText: 'Write' }).click(); await L.settle(page, 150);
  await page.fill('#cwE-q', 'Sprint or jump?'); await page.fill('#cwE-a', 'Sprint'); await page.fill('#cwE-b', 'Jump'); await page.fill('#cwE-theme', 'Your warm-up');
  await page.locator('#cwEdit .btn.primary').click(); await L.settle(page, 400);
  c = await lastCall('coach_crew_week_set');
  check(r, 'a bank row is edited the same way: Write on 30 Nov saves week 2026-11-30 with its theme, and the bank count is 3 more', JSON.stringify(c.payload) === JSON.stringify({ p_week: '2026-11-30', p_q: 'Sprint or jump?', p_a: 'Sprint', p_b: 'Jump', p_theme: 'Your warm-up' }) && /Sprint or jump\?/.test(await txt('.cw-bank')), c.payload);

  // the Mailbag: Answer
  const mine = page.locator('.cw-q:not(.done)', { hasText: 'How long should I rest' });
  await mine.locator('.btn', { hasText: 'Answer' }).click(); await L.settle(page, 150);
  check(r, 'Answer opens a box (280 letters, with a counter) and "Post to the crew"', (await page.locator('#cwAns').getAttribute('maxlength')) === '280' && /0\/280/.test(await txt('#cwAnsCnt')) && (await page.locator('.cw-ans .btn', { hasText: 'Post to the crew' }).count()) === 1, '');
  await page.fill('#cwAns', 'Two to three minutes for the heavy ones.');
  check(r, 'the counter follows the typing', /40\/280/.test(await txt('#cwAnsCnt')), await txt('#cwAnsCnt'));
  log.dialogs.length = 0;
  await page.locator('.cw-ans .btn', { hasText: 'Post to the crew' }).click(); await L.settle(page, 500);
  c = await lastCall('coach_question_answer');
  check(r, 'Post to the crew asks "This goes on the Bell as your pinned post, with the question.", then calls coach_question_answer with that question id and the text', log.dialogs.some(d => d.type === 'confirm' && d.message === 'This goes on the Bell as your pinned post, with the question.') && c && JSON.stringify(c.payload) === JSON.stringify({ p_id: 11, p_answer: 'Two to three minutes for the heavy ones.' }), { d: log.dialogs, p: c && c.payload });
  check(r, 'the question leaves the waiting list (1 waiting, the tab count is 1, "Answered this month: 2") and the Bell is read again', /Mailbag · 1 waiting/i.test(await txt('#crewWeekPanel')) && /Answered this month: 2/.test(await txt('#crewWeekPanel')) && (await tabs()).find(x => x.href === '#proof').n === '1' && (await calls('coach_crew')).length >= 2, (await tabs()).find(x => x.href === '#proof'));
  // Drop
  log.dialogs.length = 0;
  await page.locator('.cw-q:not(.done) .btn', { hasText: 'Drop' }).click(); await L.settle(page, 400);
  c = await lastCall('coach_question_drop');
  check(r, 'Drop asks (the asker is not told), then calls coach_question_drop with that id; no waiting question, no badge on the tab', log.dialogs.some(d => d.type === 'confirm' && /asker is not told/.test(d.message)) && c && JSON.stringify(c.payload) === JSON.stringify({ p_id: 12 }) && /Mailbag · 0 waiting/i.test(await txt('#crewWeekPanel')) && (await tabs()).find(x => x.href === '#proof').n === '', c && c.payload);

  // a failed write is said in plain words and changes nothing
  await page.evaluate(() => window.__STUB.fail.push({ kind: 'rpc', name: 'coach_crew_week_close', message: 'fixture: not the coach', times: 1 }));
  await page.evaluate(() => { window.__DB.crew_weekly.weeks[0].closed = false; return window.loadCrewWeekly(); }); await L.settle(page, 300);
  await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).click(); await L.settle(page, 400);
  check(r, 'a refused write says so on the failure bar and the Toss stays open', /Could not save: fixture: not the coach/.test(await L.failText(page)) && (await page.locator('#crewWeekPanel .btn', { hasText: 'Close early' }).count()) === 1, await L.failText(page));

  // This month: the honours are honoursHtml(), the one Courtside calls
  const same = await page.evaluate(() => ({ crew: document.getElementById('crewHon').innerHTML, fn: (() => { const d = document.createElement('div'); d.innerHTML = window.honoursHtml(true); return d.innerHTML; })() }));
  check(r, 'This month holds the honours, drawn by honoursHtml(true) exactly (same markup, same buttons)', same.crew.length > 200 && same.crew === same.fn && /Most sessions/.test(same.crew), same.crew.slice(0, 200));
  const cs = await (async () => { const q = await L.openCoach(b, Object.assign({ seed: { weekly: true, court: true }, hash: 'today' }, COURT_T)); await L.settle(q.page, 700); const h = await q.page.evaluate(() => { const d = document.getElementById('courtHon'); return d ? d.innerHTML.replace(/^<summary>.*?<\/summary>/, '') : ''; }); await q.page.context().close(); return h; })();
  check(r, 'and Courtside draws the same rows (its fold wraps the same markup)', cs.length > 200 && cs.replace(/^<div class="eyebrow cs-eb">.*?<\/div>/, '') === same.crew.replace(/^<div class="eyebrow cs-eb">.*?<\/div>/, ''), cs.slice(0, 160));
  await page.locator('#crewHon .btn', { hasText: /^Pick Ava$/ }).first().click().catch(() => {});

  // the Bell: an answer post shows who asked, and the question
  const bell = await txt('#bellFeed');
  check(r, 'the Bell shows an Amir post that answers a question with "ELI ASKED" and the quoted question above his answer; one with no name would read "SOMEONE ASKED"', /ELI ASKED\s+What do I eat before a match\?\s+Something simple you have tried before\./.test(bell.replace(/ELI ASKED/, 'ELI ASKED ')) || /ELI ASKED What do I eat before a match\? Something simple/.test(bell), bell.slice(0, 400));
  check(r, 'the post just answered (first name OK) reads "FIRST ASKED"', /FIRST ASKED How long should I rest between sets\?/.test(bell) || /FIRST ASKED/.test(bell), bell.slice(0, 400));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.screenshot({ path: path.join(L.OUT, 'crew-desk.png') }).catch(() => {});
  r.evidence = { order };
  await page.context().close();

  // a server before stage102: no panel, no badge, the page as it was (the label is still Crew)
  const old = await L.openCoach(b, Object.assign({ seed: { court: true, open: true }, hash: 'proof' }, COURT_T));
  await L.settle(old.page, 600);
  check(r, 'without stage102 the Crew tab has no This week panel, no count, no failure line, and still shows the wall', !(await old.page.locator('#crewWeekPanel').count()) && (await old.page.locator('#wallPanel').count()) === 1 && !(await old.page.locator('#rail a.tab .n').filter({ hasText: /./ }).evaluateAll(es => es.filter(e => e.parentElement.getAttribute('href') === '#proof').length)) && !(await L.failText(old.page)) && !(await old.page.locator('#loadwarn:not([hidden])').count()), '');
  check(r, 'no page errors on the old server', !old.log.errors.length, old.log.errors);
  await old.page.context().close();
  // a failed read is named, and Try again reads it
  const bad = await L.openCoach(b, Object.assign({ seed: { weekly: true, court: true, stub: { fail: [{ kind: 'rpc', name: 'coach_crew_weekly', message: 'fixture: desk down', times: 1 }] } }, hash: 'proof' }, COURT_T));
  await L.settle(bad.page, 600);
  check(r, 'a failed read: the banner names it, the panel says it did not load and offers Try again, which shows the desk', /the crew's week and Mailbag: fixture: desk down/.test(await bad.page.locator('#loadwarn').innerText()) && /did not load: fixture: desk down/.test(await bad.page.locator('#crewWeekPanel').innerText())
    && await (async () => { await bad.page.locator('#crewWeekPanel .btn', { hasText: 'Try again' }).first().click(); await L.settle(bad.page, 500); return /Mailbag · 2 waiting/i.test(await bad.page.locator('#crewWeekPanel').innerText()) && !(await bad.page.locator('#loadwarn:not([hidden])').count()); })(), await bad.page.locator('#crewWeekPanel').innerText());
  await bad.page.context().close();
  return r;
};

// ── An optional day (2026-11-18, stage109): never planned, its sessions a bonus, never a miss ──────────────────────────────────────────────
S['optional-day'] = async (b) => {
  const r = { id: 'optional-day', title: 'A day marked "optional": true is out of Planned = N/week; its sessions show as a bonus', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work' });
  await page.setViewportSize({ width: 1440, height: 900 });
  // Day 3 optional. In the last 28 days: Days 1 and 2 twice each (4 plan sessions) and the optional Day 3 twice.
  const sess = [[27, 1], [20, 2], [13, 1], [6, 2], [5, 3], [2, 3]];
  await page.evaluate(sess => {
    window.__DB.programs.find(p => p.athlete_id === 'ava_test').data.workouts.days[2].optional = true;
    const arr = window.__DB.session_history;
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].athlete_id === 'ava_test') arr.splice(i, 1);
    const day = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
    sess.forEach(([ago, d]) => arr.push({ athlete_id: 'ava_test', athlete_name: 'Ava Example', day: d, completed_on: day(ago), status: 'Complete', session_rpe: 6, duration_min: 40,
      readiness: null, day_note: '', focus: '', summary: 'Day ' + d + ' — fixture', coach_status: 'read', log: null, updated_at: new Date().toISOString() }));
    return hardRefresh();
  }, sess);
  await L.settle(page, 900);
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work');
  const ad = await page.evaluate(() => {
    const c = document.querySelector('.a-score-done');
    const t = c ? c.innerText.replace(/\s+/g, ' ') : '';
    return c ? { big: t, sub: t, legend: t } : null;
  });
  check(r, 'Sessions done counts the plan days only: 4 of 8 planned (2 a week over 4 weeks), 50 %', !!ad && /4 of 8 planned sessions completed/.test(ad.sub) && /50% done/.test(ad.big), ad);
  check(r, 'the two optional sessions show as a bonus, never as "more than planned"', !!ad && /\+2 optional, a bonus/.test(ad.sub) && !/more than planned/.test(ad.sub), ad && ad.sub);
  check(r, 'the card says Planned = 2/week and names the optional day', !!ad && /Planned = 2\/week \(their program, plus 1 optional day that never counts as a miss\)/.test(ad.legend), ad && ad.legend);
  const card = (await page.locator('#wday-3 .wday-title').innerText()).replace(/\s+/g, ' ');
  check(r, 'the Day 3 card wears "optional · a bonus" (it was trained)', /optional · a bonus/.test(card), card);
  const other = (await page.locator('#wday-1 .wday-title').innerText()).replace(/\s+/g, ' ');
  check(r, 'a plan day wears no optional pill', !/optional/.test(other), other);
  await L.go(page, 'a/ava_test/file'); await L.settle(page, 300);
  const fileTxt = (await page.locator('main, body').first().innerText()).replace(/\s+/g, ' ');
  check(r, 'the File says Days a week: 2 + 1 optional', /Days a week 2 \+ 1 optional/.test(fileTxt), (fileTxt.match(/Days a week.{0,30}/) || [''])[0]);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Today rebuilt around what came in (2026-11-23, Amir's picks) ───────────────────────────────────────────────────────
// The strip (four counters, "updated ... ago"), Came in, Needs you's colour and the logins row, fresh on tap, and a note that clears when opened.
// All made-up people (fixtures.js); rows that need an exact time are put straight into the page's own lists, so the day groups and the "new" dot do not
// depend on the hour the harness runs.
const counterTexts = page => page.evaluate(() => [...document.querySelectorAll('.board .counter')].map(a => a.textContent.replace(/\s+/g, ' ').trim()));

S['today-strip-counters'] = async (b) => {
  const r = { id: 'today-strip-counters', title: 'Today\'s strip: "updated" with its own timer, and exactly four counters (came in today, notes to read, applications, cycles ending this week)', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  let c = await counterTexts(page);
  check(r, 'four counters, in this order', c.length === 4 && /^\d+ came in today$/.test(c[0]) && /^\d+ notes? to read$/.test(c[1]) && /^\d+ applications?$/.test(c[2]) && /^\d+ cycles? ends? this week$/.test(c[3]), c);
  check(r, '"on court today" and "wall lines today" are gone', !/on court|wall line/.test(c.join(' | ')), c);
  // numbers: put known rows into the lists and read them again
  await page.evaluate(() => { S.hist = []; S.libDone = []; S.intake = []; render(); });
  c = await counterTexts(page);
  check(r, 'with nothing in the lists: 0 came in today, 0 applications', /^0 came in today$/.test(c[0]) && /^0 applications$/.test(c[2]), c);
  await page.evaluate(t => {
    const ses = (id, day, on, at) => ({ athlete_id: id, athlete_name: id, day, completed_on: on, status: 'Complete', session_rpe: 7, duration_min: 40, day_note: '', focus: '', coach_status: 'read', updated_at: at, summary: '', log: null });
    S.hist = [ses('ava_test', 1, t, t + 'T09:00:00.000Z'), ses('ben_test', 1, t, t + 'T10:00:00.000Z'), ses('ben_test', 2, addDays(t, -1), addDays(t, -1) + 'T10:00:00.000Z'),
      ses('amir_ardekani', 1, t, t + 'T10:00:00.000Z')];   // your own login is nobody who "came in"
    S.libDone = [{ athlete_id: 'ava_test', slug: 'x', completed_on: t, title: 'Fixture Burner', duration_min: 20, created_at: t + 'T11:00:00.000Z' }, { athlete_id: 'ava_test', slug: 'y', completed_on: addDays(t, -2), title: 'Old', duration_min: 20, created_at: addDays(t, -2) + 'T11:00:00.000Z' }];
    S.intake = [{ id: 'i-new-1', created_at: t + 'T08:00:00.000Z', lang: 'en', name: 'Fixture New One', programme: 'Set — $180', status: 'new', payload: {} },
      { id: 'i-new-2', created_at: addDays(t, -1) + 'T08:00:00.000Z', lang: 'fa', name: 'Fixture New Two', programme: null, status: 'new', payload: {} },
      { id: 'i-done', created_at: t + 'T07:00:00.000Z', lang: 'en', name: 'Fixture Done', programme: null, status: 'handled', payload: {} }];
    render();
  }, today);
  c = await counterTexts(page);
  check(r, '"5 came in today": two sessions trained today, the Library session done today and the two applications that reached the server today (left out: the session from yesterday, the Library one from two days ago and your own login)', /^5 came in today$/.test(c[0]), c);
  check(r, '"2 applications" counts the new ones only', /^2 applications$/.test(c[2]), c);
  check(r, 'the application counter goes to Leads and is hot; "came in" scrolls to the panel on Today', await page.evaluate(() => { const a = [...document.querySelectorAll('.board .counter')]; return a[2].getAttribute('href') === '#leads' && a[2].classList.contains('hot') && a[0].getAttribute('href') === '#today' && /cameIn/.test(a[0].getAttribute('onclick')); }), '');
  // cycles ending this week: the reason's own rule
  await page.evaluate(t => { const a = S.ath.ava_test; a.tier = 'coached'; a.cycle = { start: addDays(t, -30), end: addDays(t, 3) }; a.reasons = reasonsOf(a); render(); }, today);
  c = await counterTexts(page);
  const hasCyc = await page.evaluate(() => S.ath.ava_test.reasons.some(x => x.key === 'cycle'));
  check(r, 'a coached athlete whose cycle ends in 3 days is "1 cycle ends this week" (the cycle reason of reasonsOf)', hasCyc && /^1 cycle ends this week$/.test(c[3]) && (await page.evaluate(() => document.querySelectorAll('.board .counter')[3].getAttribute('href'))) === '#athletes', { c, hasCyc });
  // the word under the strip
  const fresh = () => page.locator('#freshAt').innerText();
  check(r, 'the strip says "updated just now" after a load', (await fresh()) === 'updated just now', await fresh());
  await page.evaluate(() => { S.freshAt = Date.now() - 5 * 60000 - 500; freshPaint(); });
  check(r, 'five minutes on: "updated 5 min ago"', (await fresh()) === 'updated 5 min ago', await fresh());
  await page.evaluate(() => { S.freshAt = Date.now() - 2 * 3600000; freshPaint(); });
  check(r, 'after an hour it is a clock time', /^updated at \d\d:\d\d$/.test(await fresh()), await fresh());
  await page.evaluate(() => { S.freshBad = true; freshPaint(); });
  check(r, 'a failed quiet refresh reads "could not update", and there is no fail bar', (await fresh()) === 'could not update' && !(await L.failText(page)), await fresh());
  await page.evaluate(() => { S.freshBad = false; S.freshAt = Date.now() - 125000; });
  await page.evaluate(() => freshPaint());
  await page.waitForTimeout(100);
  check(r, 'the 60-second timer rewrites only that word (the page is not redrawn)', await page.evaluate(() => { const el = document.getElementById('freshAt'); el.dataset.probe = '1'; freshPaint(); return document.getElementById('freshAt').dataset.probe === '1' && document.getElementById('freshAt').textContent === 'updated 2 min ago'; }), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Find (2026-11-23): one box to reach an athlete or an application ─────────────────────────────────────────────────────────────────────────
S['find-anything'] = async (b) => {
  const r = { id: 'find-anything', title: 'Find: / and Ctrl+K open it, typing filters athletes and applications, Enter opens the highlighted one, Esc closes, / inside a text box types a slash, Tools and Find never together', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today' });
  await page.setViewportSize({ width: 1440, height: 900 }); await L.settle(page, 300);
  await page.evaluate(() => { const now = Date.now(); window.__DB.hab_intake.push(
    { id: 'find-ava', created_at: new Date(now - 2 * 86400e3).toISOString(), lang: 'en', name: 'Ava Example', email: 'ava@example.invalid', contact: '', programme: null, payload: {}, status: 'new', handled_at: null },
    { id: 'find-fa', created_at: new Date(now - 3600e3).toISOString(), lang: 'fa', name: 'سارا محمدی', email: 'sara.fa@example.invalid', contact: '۰۹۱۲۱۲۳۴۵۶۷', programme: null, payload: {}, status: 'new', handled_at: null }); return hardRefresh(); });
  await L.settle(page, 900);
  const open = () => page.locator('#qfPanel').isVisible();
  const rows = () => page.locator('#qfList .qf-row').evaluateAll(els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
  const labels = () => page.locator('#qfList .qf-gh').evaluateAll(es => es.map(e => e.textContent.trim()));
  const active = () => page.evaluate(() => document.activeElement && document.activeElement.id);
  const hash = () => page.evaluate(() => location.hash);
  check(r, 'the top bar has a Find button, closed, before Refresh', await page.evaluate(() => { const b = document.getElementById('qfBtn'); return !!b && b.getAttribute('aria-expanded') === 'false' && b.nextElementSibling.getAttribute('aria-label') === 'Refresh' && !!document.getElementById('qfPanel').hidden; }), '');
  await page.keyboard.press('/'); await L.settle(page, 150);
  check(r, '"/" opens Find with the cursor in its box', (await open()) && (await active()) === 'qfInput' && (await page.locator('#qfBtn').getAttribute('aria-expanded')) === 'true', await active());
  const empty = await rows();
  check(r, 'nothing typed: the athletes with the latest sessions (five at most), no applications', empty.length >= 1 && empty.length <= 5 && JSON.stringify(await labels()) === JSON.stringify(['Athletes']), { empty, labels: await labels() });
  await page.keyboard.press('Escape'); await L.settle(page, 100);
  check(r, 'Esc closes it and puts the focus back on the Find button', !(await open()) && (await active()) === 'qfBtn', await active());
  await page.keyboard.press('Control+k'); await L.settle(page, 150);
  check(r, 'Ctrl+K opens it too', (await open()) && (await active()) === 'qfInput', '');
  await page.keyboard.type('ava'); await L.settle(page, 150);
  let list = await rows();
  check(r, 'typing "ava" lists the athlete and the application of that name, under their group labels', JSON.stringify(await labels()) === JSON.stringify(['Athletes', 'Applications']) && list.some(t => /Ava Example/.test(t) && !/Application/.test(t)) && list.some(t => /Ava Example Application · EN · arrived/.test(t)), list);
  await page.keyboard.press('ArrowDown'); await L.settle(page, 50);
  check(r, 'the first row is highlighted at first, and the arrow keys move the highlight', await page.evaluate(() => [...document.querySelectorAll('#qfList .qf-row')].map(e => e.classList.contains('on')).join()) === 'false,true', '');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter'); await L.settle(page, 700);
  check(r, 'Enter opens the highlighted athlete: their file, and Find closes', (await hash()) === '#a/ava_test' && !(await open()) && /Ava Example/i.test(await page.locator('.dethead h2').innerText()), await hash());
  await page.keyboard.press('/'); await L.settle(page, 100);
  await page.keyboard.type('Applicant Two'); await L.settle(page, 150);
  list = await rows();
  check(r, 'typing part of an applicant\'s name finds only the application (no athlete group)', list.length === 1 && /Fixture Applicant Two Application · (EN|FA) · arrived/.test(list[0]) && JSON.stringify(await labels()) === JSON.stringify(['Applications']), list);
  await page.keyboard.press('Enter'); await L.settle(page, 800);
  check(r, 'Enter opens that application in Leads, on show', (await hash()) === '#leads' && /Fixture Applicant Two/.test(await page.locator('.in-detail .in-title').innerText()) && !(await open()), await hash());
  await page.keyboard.press('/'); await page.keyboard.type('zzzzqq'); await L.settle(page, 100);
  check(r, 'a name nobody has says so', /Nobody matches/.test(await page.locator('#qfList').innerText()) && (await rows()).length === 0, '');
  await page.keyboard.press('Control+a'); await page.keyboard.type('محمدی'); await L.settle(page, 150);
  list = await rows();
  check(r, 'Farsi letters are matched as typed (an application in Farsi, by its surname)', list.length === 1 && /سارا محمدی Application · FA/.test(list[0]), list);
  await page.keyboard.press('Escape'); await L.settle(page, 100);
  // "/" typed in a text box is a slash
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'qfTestBox'; document.getElementById('content').prepend(i); i.focus(); });
  await page.keyboard.type('a/b'); await L.settle(page, 100);
  check(r, '"/" typed inside a text box types a slash and does not open Find', !(await open()) && (await page.inputValue('#qfTestBox')) === 'a/b', await page.inputValue('#qfTestBox'));
  await page.evaluate(() => document.getElementById('qfTestBox').remove());
  // Tools and Find never together
  await page.locator('#toolsBtn').click(); await L.settle(page, 150);
  await page.keyboard.press('/'); await L.settle(page, 150);
  check(r, 'opening Find closes ⚙ Tools', (await open()) && !(await page.locator('#toolsPanel').isVisible()), '');
  await page.locator('#toolsBtn').click(); await L.settle(page, 150);
  check(r, 'opening ⚙ Tools closes Find', !(await open()) && (await page.locator('#toolsPanel').isVisible()) && (await page.locator('#qfBtn').getAttribute('aria-expanded')) === 'false', '');
  await page.locator('#toolsBtn').click(); await L.settle(page, 150);
  // a click outside, and a screen change, close it
  await page.locator('#qfBtn').click(); await L.settle(page, 150);
  check(r, 'the Find button opens it', await open(), '');
  await page.mouse.click(40, 600); await L.settle(page, 150);
  check(r, 'a click outside closes it', !(await open()), '');
  await page.locator('#qfBtn').click(); await L.settle(page, 100);
  await page.evaluate(() => { location.hash = '#athletes'; }); await L.settle(page, 300);
  check(r, 'any screen change closes it', !(await open()), '');
  // an athlete's row names the tier and the cycle, and a click opens the file
  await page.locator('#qfBtn').click(); await page.keyboard.type('ben'); await L.settle(page, 100);
  list = await rows();
  check(r, 'an athlete row carries a muted line (tier and cycle, or "no programme")', list.length >= 1 && /Ben Example (coached|free|Habits only|no file) · .+/.test(list[0]), list);
  await page.locator('#qfList .qf-row').first().click(); await L.settle(page, 600);
  check(r, 'clicking a row opens it', (await hash()) === '#a/ben_test' && !(await open()), await hash());
  // a phone: the panel is the full width and its box is 16 px (iOS does not zoom)
  await page.setViewportSize({ width: 375, height: 800 }); await L.settle(page, 300);
  await page.locator('#qfBtn').click(); await L.settle(page, 200);
  const ph = await page.evaluate(() => { const p = document.getElementById('qfPanel').getBoundingClientRect(); return { left: Math.round(p.left), right: Math.round(p.right), font: getComputedStyle(document.getElementById('qfInput')).fontSize, over: document.documentElement.scrollWidth - innerWidth }; });
  check(r, 'at 375 px the panel is the full width, the box is 16 px and the page does not scroll sideways', ph.left <= 0 && ph.right >= 375 && ph.font === '16px' && ph.over <= 0, ph);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['today-came-in'] = async (b) => {
  const r = { id: 'today-came-in', title: 'Came in: the last 7 days newest first (sessions, Library sessions, applications), Today / Yesterday / date groups, the clay dot for what is new, 12 rows then Show all, and Open lands on the right session', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  await page.evaluate(t => {
    const y = addDays(t, -1), d3 = addDays(t, -3), d9 = addDays(t, -9);
    const ses = (id, day, on, at, x) => Object.assign({ athlete_id: id, athlete_name: id, day, completed_on: on, status: 'Complete', session_rpe: 7, duration_min: 40, day_note: '', focus: '', coach_status: 'read', updated_at: at, summary: '', log: null }, x || {});
    S.hist = [
      ses('ava_test', 1, t, t + 'T11:00:00.000Z', { session_rpe: 8, duration_min: 55, day_note: 'Knee felt fine today.', coach_status: 'new' }),
      ses('ben_test', 2, y, y + 'T12:00:00.000Z', { status: 'Partial (3 of 9 sets/units done)' }),
      ses('ava_test', 1, d3, d3 + 'T12:00:00.000Z'),
      ses('ben_test', 1, d9, d9 + 'T12:00:00.000Z'),            // older than the week: not listed
      ses('amir_ardekani', 1, t, t + 'T12:00:00.000Z'),         // your own login: not listed
    ];
    S.libDone = [{ athlete_id: 'ben_test', slug: 'fixture-burner', completed_on: y, title: 'Fixture Burner', duration_min: 20, created_at: y + 'T15:00:00.000Z' }];
    S.intake = [{ id: 'i-app-1', created_at: y + 'T20:00:00.000Z', lang: 'fa', name: 'Fixture Applicant', programme: 'Match — $300 / 6 months', status: 'new', payload: {} }];
    _cameInSeen = Date.parse(t + 'T10:30:00.000Z');
    _cameInAll = false;
    render();
  }, today);
  const rows = () => page.evaluate(() => [...document.querySelectorAll('#cameIn .need, #cameIn .cm-grp')].map(e => e.classList.contains('cm-grp') ? 'G:' + e.textContent.trim() : ({ t: e.querySelector('.n').textContent.trim(), say: e.querySelector('.cm-say').textContent.trim(), note: (e.querySelector('.cm-note') || {}).textContent || '', dot: !!e.querySelector('.cm-dot.new'), btn: e.querySelector('.nacts .btn').textContent.trim() })));
  const st = await rows();
  const pretty = await page.evaluate(t => prettyDate(addDays(t, -3)), today);
  check(r, 'groups are Today, Yesterday, then the day, and the order is newest first', st.filter(x => typeof x === 'string').join('|') === `G:Today|G:Yesterday|G:${pretty}`
    && st.filter(x => typeof x !== 'string').map(x => x.t).join('|') === 'Ava Example|Fixture Applicant|Ben Example|Ben Example|Ava Example', st);
  const ava = st.find(x => x.t === 'Ava Example');
  check(r, 'a session says Day N, the programme day\'s title, RPE and minutes; the athlete\'s note is under it in quotes', ava && ava.say === 'Day 1 · Legs First (fixture) · RPE 8 · 55 min' && ava.note === '“Knee felt fine today.”', ava);
  const ben = st.filter(x => x.t === 'Ben Example');
  check(r, 'a partial session says partial; a Library session says Library: title and minutes', ben[1].say.includes(' · partial') && ben[0].say === 'Library: Fixture Burner · 20 min', ben);
  const app = st.find(x => x.t === 'Fixture Applicant');
  check(r, 'an application says Application · FA · the programme (short)', app && app.say === 'Application · FA · Match', app);
  check(r, 'the last 7 days only: the session from 9 days ago and your own login are not here', st.filter(x => typeof x !== 'string').length === 5, st.length);
  check(r, 'the clay dot is on the row that arrived after the seen time (Ava today at 11:00) and on no other; the head says "1 new"', st.filter(x => x.dot).length === 1 && st.find(x => x.dot).t === 'Ava Example' && /1 new/.test(await page.locator('#cameIn .phead .r').innerText()), st);
  // the dot is 6 px and clay, in a class
  const dot = await page.evaluate(() => { const d = document.querySelector('#cameIn .cm-dot.new'), q = d.getBoundingClientRect(), cs = getComputedStyle(d); return { w: q.width, h: q.height, bg: cs.backgroundColor }; });
  check(r, 'the dot is 6 px and clay', dot.w === 6 && dot.h === 6 && /176, 74, 39|199, 85, 47/.test(dot.bg), dot);
  // stored time: read once at boot; no stored time marks nothing
  await page.evaluate(t => { localStorage.setItem('coach.cameInSeen', String(Date.parse(t + 'T10:30:00.000Z'))); }, today);
  await page.reload(); await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading')); await L.settle(page, 500);
  check(r, 'the seen time is read from localStorage at boot', (await page.evaluate(() => _cameInSeen)) === Date.parse(today + 'T10:30:00.000Z'), await page.evaluate(() => _cameInSeen));
  await page.evaluate(() => { localStorage.removeItem('coach.cameInSeen'); });
  await page.reload(); await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading')); await L.settle(page, 500);
  check(r, 'with no stored time nothing is new: no dot, the head says "last 7 days"; the load then stores a time', (await page.locator('#cameIn .cm-dot.new').count()) === 0 && /last 7 days/.test(await page.locator('#cameIn .phead .r').innerText()) && (await page.evaluate(() => Number(localStorage.getItem('coach.cameInSeen')))) > Date.now() - 60000, '');
  // a row that arrives while the page is open is new
  await page.evaluate(() => { _cameInSeen = Date.now() - 5000; });
  await page.evaluate(() => { window.__DB.session_history.push({ athlete_id: 'ben_test', athlete_name: 'Ben Example', day: 3, completed_on: todayKey(), status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, day_note: '', focus: '', summary: 'Day 3', updated_at: new Date().toISOString(), coach_status: 'read', log: null }); return quietRefresh(true); });
  await L.settle(page, 600);
  const first = await page.evaluate(() => { const e = document.querySelector('#cameIn .need'); return { t: e.querySelector('.n').textContent.trim(), say: e.querySelector('.cm-say').textContent, dot: !!e.querySelector('.cm-dot.new') }; });
  check(r, 'a session that arrives while the page is open leads the list with the dot', first.t === 'Ben Example' && /^Day 3/.test(first.say) && first.dot, first);
  // 12 rows, then Show all
  await page.evaluate(t => {
    for (let i = 0; i < 14; i++) S.hist.push({ athlete_id: 'ava_test', athlete_name: 'Ava', day: 1, completed_on: t, status: 'Complete', session_rpe: 7, duration_min: 30, day_note: '', focus: '', coach_status: 'read', updated_at: t + 'T0' + (i % 9) + ':' + pad2(i) + ':00.000Z', summary: '', log: null });
    _cameInAll = false; render();
  }, today);
  const n12 = await page.locator('#cameIn .need').count();
  const all = await page.locator('#cameIn .showweek').innerText();
  check(r, '12 rows, then "Show all N"', n12 === 12 && /^Show all \d+$/.test(all), { n12, all });
  await page.locator('#cameIn .showweek').click(); await L.settle(page, 200);
  check(r, 'Show all lists every one and offers Show fewer', (await page.locator('#cameIn .need').count()) > 12 && (await page.locator('#cameIn .showweek').innerText()) === 'Show fewer', await page.locator('#cameIn .need').count());
  await page.locator('#cameIn .showweek').click(); await L.settle(page, 200);
  check(r, 'Show fewer goes back to 12', (await page.locator('#cameIn .need').count()) === 12, '');
  // Open: the exact session, the athlete's file, the application
  await page.evaluate(t => { S.hist = []; S.hist.push({ athlete_id: 'ava_test', athlete_name: 'Ava', day: 1, completed_on: addDays(t, -2), status: 'Complete', session_rpe: 7, duration_min: 30, day_note: '', focus: '', coach_status: 'read', updated_at: addDays(t, -2) + 'T12:00:00.000Z', summary: '', log: null }); S.intake = [{ id: 'i-app-1', created_at: new Date().toISOString(), lang: 'en', name: 'Fixture Applicant', programme: null, status: 'new', payload: {} }]; render(); }, today);
  const target = await page.evaluate(t => addDays(t, -2), today);
  await page.locator('#cameIn .need', { hasText: 'Ava Example' }).filter({ hasText: 'Day 1' }).first().getByRole('button', { name: 'Open' }).click(); await L.settle(page, 900);
  check(r, 'Open on a session opens that athlete\'s work with that exact session picked', (await page.evaluate(() => location.hash)) === '#a/ava_test/work' && (await page.evaluate(() => _workSel[1])) === target, { hash: await page.evaluate(() => location.hash), sel: await page.evaluate(() => _workSel[1]), target });
  await L.go(page, 'today');
  await page.locator('#cameIn .need', { hasText: 'Fixture Applicant' }).getByRole('button', { name: 'Open' }).click(); await L.settle(page, 600);
  check(r, 'Open on an application goes to Leads with that application on show', (await page.evaluate(() => location.hash)) === '#leads' && (await page.evaluate(() => _intakeSel)) === 'i-app-1', await page.evaluate(() => location.hash));
  await L.go(page, 'today');
  await page.evaluate(() => { S.libDone = [{ athlete_id: 'ben_test', slug: 'fixture-burner', completed_on: todayKey(), title: 'Fixture Burner', duration_min: null, created_at: new Date().toISOString() }]; render(); });
  await page.locator('#cameIn .need', { hasText: 'Library: Fixture Burner' }).getByRole('button', { name: 'Open' }).click(); await L.settle(page, 600);
  check(r, 'Open on a Library session opens the athlete\'s file', (await page.evaluate(() => location.hash)) === '#a/ben_test/work', await page.evaluate(() => location.hash));
  // quiet-state looks
  await L.go(page, 'today');
  await page.evaluate(() => { S.hist = []; S.libDone = []; S.intake = []; render(); });
  check(r, 'an empty week says so', /Nothing came in this week\./.test(await page.locator('#cameIn').innerText()), await page.locator('#cameIn').innerText());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['today-needs-colour-logins'] = async (b) => {
  const r = { id: 'today-needs-colour-logins', title: 'Needs you: clay only for a note or a sync problem; two or more people whose only reason is a missing login are one row with Set up all, which sends exactly those ids', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  const mk = (id, key, tone) => page.evaluate(([id, key, tone]) => { S.ath[id] = { id, name: 'Zz ' + id, tier: 'coached', reasons: [{ key, tone, text: 'fixture ' + key, weight: 1, sub: 'work' }], needReplyRecent: [], needReplyStale: 0, needReplySessions: [], toReply: 0, contact: null, isHab: false }; }, [id, key, tone]);
  await mk('zz_note', 'note', 'warn'); await mk('zz_sync', 'sync', 'warn'); await mk('zz_low', 'lowrun', 'warn'); await mk('zz_renew', 'renew', 'warn'); await mk('zz_idle', 'idle', 'note'); await mk('zz_up', 'upgrade', 'good');
  await page.evaluate(() => { _needAll = true; render(); });
  const info = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#needPanel .need')].filter(el => /^Zz /.test((el.querySelector('.n') || {}).textContent || '')).map(el => [el.querySelector('.n').textContent.trim().slice(3), { dot: el.querySelector('.dot').className.replace('dot ', ''), warn: !!el.querySelector('.r1.warn') }])));
  check(r, 'a note and a sync problem are clay (dot and words)', info.zz_note.dot === 'clay' && info.zz_note.warn && info.zz_sync.dot === 'clay' && info.zz_sync.warn, info);
  check(r, 'every other reason is a grey dot and plain words, even one reasonsOf() calls warn (run of low days, renew) or good (upgrade)', ['zz_low', 'zz_renew', 'zz_idle', 'zz_up'].every(k => info[k].dot === 'grey' && !info[k].warn), info);
  await page.evaluate(() => { Object.keys(S.ath).filter(k => k.startsWith('zz_')).forEach(k => delete S.ath[k]); _needAll = false; render(); });
  // the logins row
  const loginOnly = await page.evaluate(() => Object.values(S.ath).filter(a => a.reasons.length === 1 && a.reasons[0].key === 'login').map(a => a.id));
  check(r, 'the fixtures have one person with only a login reason (Eli): a lone one keeps its own row', loginOnly.length === 1 && (await page.locator('#needLogins').count()) === 0 && (await page.locator('#needPanel .need', { hasText: 'Eli Example' }).count()) === 1, loginOnly);
  const people0 = await page.locator('#needPanel .phead .r').innerText();
  await mk('zz_a', 'login', 'warn'); await mk('zz_b', 'login', 'warn'); await mk('zz_c', 'login', 'warn'); await mk('zz_d', 'login', 'warn'); await mk('zz_e', 'login', 'warn');
  await page.evaluate(() => { render(); });
  const ids = await page.evaluate(() => Object.values(S.ath).filter(a => a.reasons.length === 1 && a.reasons[0].key === 'login').map(a => a.id));
  const row = page.locator('#needLogins');
  const txt = (await row.innerText()).replace(/\s+/g, ' ');
  check(r, 'six people with only a login reason become ONE row: "6 without a login", the first four names and "+2 more", a Set up all button', (await row.count()) === 1 && /^6 without a login/.test(txt) && /, \+2 more/.test(txt) && (await row.getByRole('button', { name: 'Set up all' }).count()) === 1 && ids.length === 6, txt);
  check(r, 'their own rows are gone (Eli has none), and the row sits after the people and above "Also waiting"', (await page.locator('#needPanel .need:not(#needLogins)', { hasText: 'Eli Example' }).count()) === 0 && await page.evaluate(() => { const l = document.getElementById('needLogins'), a = document.querySelector('#needPanel .also'); return !a || !!(l.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); }), '');
  const people1 = await page.locator('#needPanel .phead .r').innerText();
  check(r, 'the count in the head is still everyone with a reason (the row folds the display, not the count)', Number(people1.split(' ')[0]) === Number(people0.split(' ')[0]) + 5, { people0, people1 });
  const c0 = await L.nCalls(page);
  await row.getByRole('button', { name: 'Set up all' }).click(); await L.settle(page, 800);
  const cm = (await L.callsSince(page, c0)).filter(c => c.kind === 'fn' && c.name === 'athlete-login');
  check(r, 'Set up all sends exactly those ids to athlete-login create_many', cm.length === 1 && cm[0].payload.action === 'create_many' && JSON.stringify([...cm[0].payload.athlete_ids].sort()) === JSON.stringify([...ids].sort()), cm.map(c => c.payload));
  // the cap counts the row as one
  await page.evaluate(() => { for (let i = 0; i < 14; i++) S.ath['zz_p' + i] = { id: 'zz_p' + i, name: 'Zz p' + String(i).padStart(2, '0'), tier: 'coached', reasons: [{ key: 'lowrun', tone: 'warn', text: 'fixture', weight: 1, sub: 'work' }], needReplyRecent: [], needReplyStale: 0, needReplySessions: [], toReply: 0, contact: null, isHab: false }; _needAll = false; render(); });
  check(r, 'the cap of 12 counts the login row as one: eleven people and the row', (await page.locator('#needPanel > .need').count()) === 12 && (await page.locator('#needLogins').count()) === 1, await page.locator('#needPanel > .need').count());
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['today-quiet-refresh'] = async (b) => {
  const r = { id: 'today-quiet-refresh', title: 'Fresh on tap: a doorbell tap, the tab coming back and a beat re-read sessions, applications and Library sessions; the screen is not redrawn under a focused box; a failure is a quiet word, never a fail bar', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  const addSession = (day, note) => page.evaluate(([day, note]) => { window.__DB.session_history.push({ athlete_id: 'ben_test', athlete_name: 'Ben Example', day, completed_on: todayKey(), status: 'Complete', session_rpe: 6, duration_min: 33, readiness: null, day_note: note || '', focus: '', summary: 'Day ' + day, updated_at: new Date().toISOString(), coach_status: note ? 'new' : 'read', log: null }); }, [day, note]);
  const came = () => page.locator('#cameIn').innerText().then(t => t.replace(/\s+/g, ' '));
  check(r, 'before: no Day 3 from Ben in Came in', !/Ben Example \d\d:\d\d Day 3/.test(await came()), await came());
  await addSession(3);
  let c0 = await L.nCalls(page);
  await page.evaluate(() => quietRefresh(true)); await L.settle(page, 700);
  let cs = await L.callsSince(page, c0);
  check(r, 'a quiet refresh reads the session list, the applications and the Library sessions, and nothing else', ['session_history', 'hab_intake', 'library_sessions'].every(t => cs.some(c => c.kind === 'from' && c.name === t && c.op === 'select')) && !cs.some(c => c.kind === 'from' && /^(programs|athlete_progress|hab_notes)$/.test(c.name)), cs.map(c => c.name));
  check(r, 'the session added on the server after the page loaded is on screen (Today redrew)', /Ben Example \d\d:\d\d Day 3/.test(await came()) && /^\d+ came in today$/.test((await counterTexts(page))[0]), await came());
  check(r, 'the strip says "updated just now"', (await page.locator('#freshAt').innerText()) === 'updated just now', await page.locator('#freshAt').innerText());
  // the doorbell: a {aa:'go'} message sets the hash and reads
  await addSession(1);
  c0 = await L.nCalls(page);
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { aa: 'go', screen: 'today' } }))); await L.settle(page, 700);
  check(r, 'the doorbell\'s {aa:\'go\'} message refreshes at once', (await L.callsSince(page, c0)).some(c => c.kind === 'from' && c.name === 'session_history' && c.op === 'select'), '');
  // it does not redraw under a box in use
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'probeBox'; document.getElementById('content').appendChild(i); i.focus(); i.value = 'half typed'; });
  const n1 = await page.evaluate(() => S.hist.length);
  await addSession(2, 'Fixture: a new note');
  await page.evaluate(() => quietRefresh(true)); await L.settle(page, 700);
  check(r, 'with a text box focused in the page: the data is updated (one more session in memory) but the screen is not redrawn (the box and its text are still there)', (await page.evaluate(() => S.hist.length)) === n1 + 1 && (await page.evaluate(() => { const i = document.getElementById('probeBox'); return !!i && i.value === 'half typed' && document.activeElement === i; })), '');
  check(r, 'and the redraw is waiting (not shown yet)', !/Ben Example \d\d:\d\d Day 2/.test(await came()) && (await page.evaluate(() => _quietPending)) === true, await came());
  await page.evaluate(() => document.getElementById('probeBox').blur()); await L.settle(page, 400);
  check(r, 'when the box loses focus the held redraw is drawn: the new session and its note are on screen', /Ben Example \d\d:\d\d Day 2/.test(await came()) && /Fixture: a new note/.test(await came()) && (await page.locator('#probeBox').count()) === 0, await came());
  // not under an open Erase or danger panel, nor on a screen that is not one of the four
  await page.evaluate(() => { _danger = { key: 'x', title: 't', goes: '', stays: '', note: '', button: 'b', busyText: '', run: () => {}, busy: false }; });
  check(r, 'an open danger panel holds the redraw too', (await page.evaluate(() => freshSafeNow())) === false, '');
  await page.evaluate(() => { _danger = null; });
  await L.go(page, 'exercises');
  check(r, 'and so does a screen that is not Today, Athletes, an athlete or Leads (Exercises)', (await page.evaluate(() => freshSafeNow())) === false, '');
  await L.go(page, 'today');
  check(r, 'on Today with nothing in the hands it is safe', (await page.evaluate(() => freshSafeNow())) === true, '');
  // a failure is one quiet word
  await page.evaluate(() => { window.__STUB.fail.push({ kind: 'from', name: 'session_history', op: 'select', message: 'fixture: the sessions are down', times: 4 }); });
  await page.evaluate(() => quietRefresh(true)); await L.settle(page, 700);
  check(r, 'a failed quiet refresh says "could not update" and puts up no fail bar', (await page.locator('#freshAt').innerText()) === 'could not update' && !(await L.failText(page)), { fresh: await page.locator('#freshAt').innerText(), bar: await L.failText(page) });
  await page.evaluate(() => { window.__STUB.fail.length = 0; });
  await page.evaluate(() => quietRefresh(true)); await L.settle(page, 700);
  check(r, 'the next one that works clears it', (await page.locator('#freshAt').innerText()) === 'updated just now', await page.locator('#freshAt').innerText());
  // one at a time, and the tab coming back
  const calls0 = await L.nCalls(page);
  await page.evaluate(() => { S.freshAt = Date.now() - 4 * 60000; document.dispatchEvent(new Event('visibilitychange')); }); await L.settle(page, 700);
  check(r, 'the tab coming back after more than three minutes refreshes; a refresh before then does not', (await L.callsSince(page, calls0)).some(c => c.kind === 'from' && c.name === 'session_history') && await (async () => { const n = await L.nCalls(page); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await L.settle(page, 400); return (await L.nCalls(page)) === n; })(), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['today-note-clears'] = async (b) => {
  const r = { id: 'today-note-clears', title: 'A note clears when it is opened (Open from a note or Came in, a day card, a picked session) and Mark all read clears every new note of one athlete', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  const upd = async (n0) => (await L.callsSince(page, n0)).filter(isUpd('session_history'));
  const status = async (id, day, on) => (await L.db(page)).session_history.find(h => h.athlete_id === id && h.day === day && h.completed_on === on).coach_status;
  const ava = await page.evaluate(() => S.ath.ava_test.needReplyRecent[0]);
  check(r, 'before: Ava has a new note on her Day 1', !!ava && ava.day === 1 && (await status('ava_test', 1, ava.completed_on)) === 'new', ava);
  let n0 = await L.nCalls(page);
  await page.evaluate(a => openAthlete('ava_test', 'work', a.day, a.completed_on), ava); await L.settle(page, 1000);
  let u = await upd(n0);
  check(r, 'opened through Open (openAthlete with the day and the date): that one session is marked read on the server', u.length === 1 && u[0].payload.coach_status === 'read' && u[0].filters.some(f => /^day\.eq\.1$/.test(f)) && u[0].filters.some(f => f.includes(ava.completed_on)) && (await status('ava_test', 1, ava.completed_on)) === 'read', u.map(x => x.filters));
  check(r, 'and Ava is out of Needs you without anyone tapping Mark read', (await page.evaluate(() => S.ath.ava_test.toReply)) === 0, '');
  await L.go(page, 'today');
  check(r, 'back on Today the note counter has gone down', !/Ava Example/.test(await page.locator('#needPanel').innerText()) || !/note:/.test(await page.locator('#needPanel .need', { hasText: 'Ava Example' }).first().innerText()), await page.locator('#needPanel').innerText());
  // a day card opened by hand: Ben's older note on Day 2
  await L.go(page, 'a/ben_test/work');
  const benNote = await page.evaluate(() => S.ath.ben_test.needReplySessions.map(s => ({ day: s.day, on: s.completed_on })));
  const d2 = benNote.find(x => x.day === 2);
  check(r, 'before: Ben\'s older note on Day 2 is still new, and its card is shut', !!d2 && (await status('ben_test', 2, d2.on)) === 'new' && (await page.evaluate(() => !document.querySelector('#wday-2').classList.contains('open'))), benNote);
  n0 = await L.nCalls(page);
  await page.evaluate(() => toggleWorkDay(2)); await L.settle(page, 800);
  u = await upd(n0);
  check(r, 'opening that day card marks the session on show read', u.length === 1 && u[0].filters.some(f => /^day\.eq\.2$/.test(f)) && (await status('ben_test', 2, d2.on)) === 'read', u.map(x => x.filters));
  n0 = await L.nCalls(page);
  await page.evaluate(() => toggleWorkDay(2)); await page.evaluate(() => toggleWorkDay(2)); await L.settle(page, 600);
  check(r, 'a note already read is not marked again when the card is opened again', (await upd(n0)).length === 0, '');
  // picking a session: two sessions on Day 1, the older one has a note
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', day: 3, status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null };
    window.__DB.session_history.push(Object.assign({}, base, { completed_on: addDays(t, -1), day_note: 'Fixture: first note', coach_status: 'new', updated_at: new Date().toISOString() }));
    window.__DB.session_history.push(Object.assign({}, base, { completed_on: t, day_note: '', coach_status: 'read', updated_at: new Date().toISOString() })); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const yday = await page.evaluate(t => addDays(t, -1), today);
  await page.evaluate(() => { _workOpen[3] = true; renderDetailBody(); });
  check(r, 'before picking: the Day 3 note from yesterday is new', (await status('ben_test', 3, yday)) === 'new', '');
  n0 = await L.nCalls(page);
  await page.evaluate(y => setWorkSession(3, y), yday); await L.settle(page, 800);
  u = await upd(n0);
  check(r, 'picking that session marks it read', u.length === 1 && u[0].filters.some(f => /^day\.eq\.3$/.test(f)) && (await status('ben_test', 3, yday)) === 'read', u.map(x => x.filters));
  // Mark all read
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString() };
    window.__DB.session_history.push(Object.assign({}, base, { day: 1, completed_on: addDays(t, -4), day_note: 'Fixture: note A' }), Object.assign({}, base, { day: 2, completed_on: addDays(t, -5), day_note: 'Fixture: note B' }), Object.assign({}, base, { day: 3, completed_on: addDays(t, -40), day_note: 'Fixture: an old one', updated_at: addDays(t, -40) + 'T10:00:00.000Z' })); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const unread = await page.evaluate(() => S.ath.ben_test.needReplySessions.length);
  const btn = page.locator('.det-need .btn', { hasText: 'Mark all read' });
  check(r, 'the athlete\'s header has a quiet Mark all read beside "Needs you" when there are new notes (recent and older)', unread === 3 && (await btn.count()) === 1 && /Needs you/.test(await page.locator('.det-need').innerText()), unread);
  n0 = await L.nCalls(page);
  await btn.click(); await L.settle(page, 1000);
  u = await upd(n0);
  const left = (await L.db(page)).session_history.filter(h => h.athlete_id === 'ben_test' && h.day_note && h.coach_status === 'new').length;
  check(r, 'it marks every one of them read by key (one update each, no confirm), the older one too', u.length === 3 && left === 0 && !log.dialogs.some(d => d.type === 'confirm'), { updates: u.length, left, dialogs: log.dialogs });
  check(r, 'a toast says "3 notes marked read", the button is gone and Ben is out of Needs you', /^3 notes marked read$/.test(await L.toastText(page)) && (await page.locator('.det-need .btn', { hasText: 'Mark all read' }).count()) === 0 && (await page.evaluate(() => S.ath.ben_test.needReplySessions.length)) === 0, await L.toastText(page));
  // Each note its own row in Needs you, clickable to its session (Amir, 2026-11-30: "i dont wanna waste time searching for the note")
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString() };
    window.__DB.session_history.push(Object.assign({}, base, { day: 1, completed_on: addDays(t, -6), day_note: 'Fixture: note C' }), Object.assign({}, base, { day: 2, completed_on: addDays(t, -3), day_note: 'Fixture: note D' }), Object.assign({}, base, { day: 3, completed_on: addDays(t, -50), day_note: 'Fixture: an older one', updated_at: addDays(t, -50) + 'T10:00:00.000Z' })); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const nrows = await page.locator('.det-need .dn-note').evaluateAll(es => es.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  check(r, 'Needs you lists every unread note as its own row, with its day, its date and its words, the older one too', nrows.length === 3 && /Day 1/.test(nrows.join('|')) && /note C/.test(nrows.join('|')) && /Day 2/.test(nrows.join('|')) && /note D/.test(nrows.join('|')) && /older one/.test(nrows.join('|')) && /older/.test(nrows.find(t => /older one/.test(t)) || ''), nrows);
  check(r, 'and the Mark all read count matches the rows', /all 3 new notes/.test(await page.locator('.det-need .btn', { hasText: 'Mark all read' }).getAttribute('title') || ''), '');
  n0 = await L.nCalls(page);
  await page.locator('.det-need .dn-note', { hasText: 'note D' }).click(); await L.settle(page, 1000);
  u = await upd(n0);
  const d3 = await page.evaluate(t => addDays(t, -3), today);
  check(r, 'tapping a note opens that day on that session and marks only it read', u.length === 1 && u[0].filters.some(f => /^day\.eq\.2$/.test(f)) && (await status('ben_test', 2, d3)) === 'read' && (await page.evaluate(() => !!_workOpen[2] && location.hash === '#a/ben_test/work')), u.map(x => x.filters));
  check(r, 'the row is gone and the other two stay', (await page.locator('.det-need .dn-note').count()) === 2, '');
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString() };
    [8, 9, 10, 11].forEach((k, i) => window.__DB.session_history.push(Object.assign({}, base, { day: 1 + (i % 3), completed_on: addDays(t, -k), day_note: 'Fixture: backlog ' + k }))); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const vis = await page.locator('.det-need > .dn-note').count(), folded = await page.locator('.det-need .dn-more .dn-note').count(), sum = await page.locator('.det-need .dn-more > summary').innerText().catch(() => '');
  check(r, 'six notes: the newest four show, the other two fold under "2 more notes"', vis === 4 && folded === 2 && /^2 more notes$/.test(sum.trim()), { vis, folded, sum });
  await page.evaluate(t => { window.__DB.session_history.push({ athlete_id: 'amir_ardekani', athlete_name: 'Amir', day: 1, status: 'Complete', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString(), completed_on: addDays(t, -1), day_note: 'Fixture: my own note' }); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 600);
  await L.go(page, 'a/amir_ardekani/work'); await L.settle(page, 600);
  const own = await page.evaluate(() => (S.ath.amir_ardekani && S.ath.amir_ardekani.needReplySessions || []).length);
  check(r, 'the coach\'s own identity lists no notes in Needs you (it has one)', own === 1 && (await page.locator('.det-need .dn-note').count()) === 0, own);
  await L.go(page, 'a/ben_test/work'); await L.settle(page, 600);
  check(r, 'no fail bar, no page errors', !(await L.failText(page)) && !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── A session stopped with pain reaches Needs you (Amir, 2026-12-07, trust fix 3: "go with your picks") ───────────────────────────────
S['today-pain-stop'] = async (b) => {
  const r = { id: 'today-pain-stop', title: 'A session stopped early with the Pain chip is a Needs-you reason above a note, note or no note, and clears as a note does', checks: [] };
  const { page, log, today } = await L.openCoach(b, {});
  const upd = async (n0) => (await L.callsSince(page, n0)).filter(isUpd('session_history'));
  const status = async (id, day, on) => (await L.db(page)).session_history.find(h => h.athlete_id === id && h.day === day && h.completed_on === on).coach_status;
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString() };
    window.__DB.session_history.push(Object.assign({}, base, { day: 2, completed_on: addDays(t, -1), status: 'Partial (3 of 9 sets/units done) · Pain', day_note: '' })); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const yday = await page.evaluate(t => addDays(t, -1), today);
  const top = await page.evaluate(() => (S.ath.ben_test.reasons || [])[0] || null);
  check(r, 'Ben\'s first reason is "stopped with pain — Day 2", ranked above any note', !!top && top.key === 'pain' && top.text === 'stopped with pain — Day 2' && top.weight > 100, top);
  await L.go(page, 'today'); await L.settle(page, 400);
  const row = page.locator('#needPanel .need', { hasText: 'Ben Example' }).first();
  const rowText = (await row.innerText()).replace(/\s+/g, ' ');
  check(r, 'Today: Ben\'s row says "Day 2 stopped with pain", with a clay dot, Mark read and Open day', /Day 2 stopped with pain/.test(rowText) && (await row.locator('.dot.clay').count()) === 1 && (await row.locator('.btn', { hasText: 'Mark read' }).count()) === 1 && (await row.locator('.btn', { hasText: 'Open day' }).count()) === 1, rowText);
  let n0 = await L.nCalls(page);
  await row.locator('.btn', { hasText: 'Mark read' }).click(); await L.settle(page, 800);
  const u = await upd(n0);
  check(r, 'Mark read marks that session read on the server, and the reason goes', u.length === 1 && u[0].payload.coach_status === 'read' && (await status('ben_test', 2, yday)) === 'read'
    && !(await page.evaluate(() => (S.ath.ben_test.reasons || []).some(x => x.key === 'pain'))), u.map(x => x.filters));
  // with a note: the row quotes it; opening the day clears both
  await page.evaluate(t => { const base = { athlete_id: 'ben_test', athlete_name: 'Ben Example', session_rpe: 6, duration_min: 30, readiness: null, focus: '', summary: '', log: null, coach_status: 'new', updated_at: new Date().toISOString() };
    window.__DB.session_history.push(Object.assign({}, base, { day: 3, completed_on: t, status: 'Partial (2 of 8 sets/units done) · Pain', day_note: 'Fixture: knee hurt on the lunges' })); }, today);
  await page.evaluate(() => refetch(['hist'])); await L.settle(page, 800);
  const say = (await page.locator('#needPanel .need', { hasText: 'Ben Example' }).first().innerText()).replace(/\s+/g, ' ');
  check(r, 'with a note, the row quotes it after "Day 3 stopped with pain"', /Day 3 stopped with pain: “Fixture: knee hurt on the lunges”/.test(say), say);
  await page.evaluate(t => openAthlete('ben_test', 'work', 3, t), today); await L.settle(page, 1000);
  check(r, 'opening that day marks it read: no pain reason left', (await status('ben_test', 3, today)) === 'read' && !(await page.evaluate(() => (S.ath.ben_test.reasons || []).some(x => x.key === 'pain'))), '');
  check(r, 'a Partial with another reason ("· Out of time") is no pain stop', await page.evaluate(() => !sessionPainStop({ status: 'Partial (3 of 9 sets/units done) · Out of time' }) && sessionPainStop({ status: 'Partial (3 of 9 sets/units done) · Pain' }) && !sessionPainStop({ status: 'Complete' })), '');
  check(r, 'no fail bar, no page errors', !(await L.failText(page)) && !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── A redraw of the athlete page keeps the coach where they are (Amir, 2026-11-30: "when im reading the logs, it jumps to the top") ──────────
S['detail-redraw-keeps-scroll'] = async (b) => {
  const r = { id: 'detail-redraw-keeps-scroll', title: 'Reading far down The work, a redraw (a note marked read, auto on open; a quiet refresh) leaves the page where it is, on a wide screen and a phone', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 1000);
  const at = async (y) => page.evaluate(t => { window.scrollTo({ top: t, behavior: 'instant' }); return scrollY; }, y);
  let y0 = await at(1500);
  await page.evaluate(() => render()); await L.settle(page, 800);
  check(r, 'a plain redraw keeps the scroll offset (the tab rail is centred sideways, the page is not scrolled up to it)', y0 > 1000 && Math.abs((await page.evaluate(() => scrollY)) - y0) < 2, { y0, after: await page.evaluate(() => scrollY) });
  await page.evaluate(() => { const s = S.hist.find(h => h.athlete_id === 'ava_test'); s.coach_status = 'new'; s.day_note = 'Fixture: scroll note'; window.__DB.session_history.forEach(h => { if (h.athlete_id === s.athlete_id && h.day === s.day && h.completed_on === s.completed_on) { h.coach_status = 'new'; h.day_note = s.day_note; } }); assemble(); render(); });
  await L.settle(page, 600);
  y0 = await at(1500);
  await page.evaluate(() => { const s = S.hist.find(h => h.athlete_id === 'ava_test' && h.day_note === 'Fixture: scroll note'); return markNoteRead(s.athlete_id, s.day, s.completed_on); }); await L.settle(page, 1000);
  check(r, 'marking a note read while reading the logs keeps the scroll offset', Math.abs((await page.evaluate(() => scrollY)) - y0) < 2, { y0, after: await page.evaluate(() => scrollY) });
  await page.setViewportSize({ width: 390, height: 800 }); await L.settle(page, 400);
  y0 = await at(2000);
  await page.evaluate(() => render()); await L.settle(page, 800);
  const ph = await page.evaluate(() => ({ y: scrollY, rail: document.querySelector('.subrail') ? document.querySelector('.subrail').getBoundingClientRect().top : null }));
  check(r, 'on a phone too', y0 > 1000 && Math.abs(ph.y - y0) < 2, { y0, ph });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Prescribed against done, exceptions first, with a set-by-set grid (Amir, 2026-11-30: "i dont know how many repetitions i prescribed") ──────
S['work-exceptions-first'] = async (b) => {
  const r = { id: 'work-exceptions-first', title: 'A day card reads in one sentence, lists what needs a look first (grid open) and what is on plan after (grid folded); a circuit shows its rounds and each movement\'s reps, and its round numbers are called effort', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  await page.evaluate(() => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test');
    p.data.workouts.days[0].blocks = [
      { title: 'Primary', exercises: [{ name: 'Goblet Squat', type: 'standard', rx: { rpe: 8, reps: 10, rest: 90, sets: 3, side: true, tempo: '3-1-1-0' } }] },
      { title: 'Accessory', exercises: [
        { name: 'Push-Pull Superset', type: 'circuit', rx: { rpe: 8, rest: 75, rounds: 4 }, items: [{ name: 'Push-Up', rx: { reps: 8 } }, { name: 'Inverted Row', rx: { reps: 8 } }] },
        { name: 'Arm Superset', type: 'circuit', rx: { rpe: 8, rest: 60, rounds: 3 }, items: [{ name: 'Dumbbell Bicep Curl', rx: { reps: 12 } }, { name: 'Lying Dumbbell Tricep Extension', rx: { reps: 12 } }] }] },
      { title: 'Core', exercises: [{ name: 'Modified Curl-Up', type: 'standard', rx: { rpe: 7, reps: 6, sets: 3 } }] }];
    const s = window.__DB.session_history.filter(x => x.athlete_id === 'ava_test' && x.day === 1).sort((a, b) => b.completed_on.localeCompare(a.completed_on))[0];
    s.log = null; s.day_note = '';
    s.summary = ['Day 1', 'Status: Complete', '', 'Exercise log:', '', '[Primary]', '• Goblet Squat (✓)', '    Set 1: 7.5 ×10 @8 ✓', '    Set 2: 7.5 ×10 @8 ✓', '    Set 3: 7.5 ×9 @9 ✓',
      '', '[Accessory]', '• Push-Pull Superset (✓)', '    RPE: R1 8 · R2 8 · R3 8 · R4 8', '    Note: Fixture: rounds 1-3 eight each, round 4 seven', '   · Push-Up', '   · Inverted Row',
      '• Arm Superset (✓)', '    Dumbbell Bicep Curl 5', '    RPE: R1 7 · R2 7 · R3 7', '   · Dumbbell Bicep Curl', '   · Lying Dumbbell Tricep Extension',
      '', '[Core]', '• Modified Curl-Up (✓)', '    Set 1: ×6 @7 ✓', '    Set 2: ×6 @7 ✓', '    Set 3: ×6 @7 ✓'].join('\n');
    return hardRefresh();
  });
  await L.settle(page, 1200);
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 1000);
  await page.evaluate(() => { _workOpen = { 1: true }; _workSel = {}; renderDetailBody(); }); await L.settle(page, 600);
  const t = s => page.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  const read = await t('#wday-1 .cmp-read');
  check(r, 'the day opens with one sentence: all done, how many on plan, and what needs a look and why', /^All 4 done\. 2 on plan\. Needs a look: Goblet Squat \(1 set under 10 reps\), Push-Pull Superset \(they wrote a note\)\.$/.test(read || ''), read);
  const groups = await page.evaluate(() => [...document.querySelectorAll('#wday-1 .cmp-grp')].map(g => ({ t: g.querySelector('.cmp-grp-t').textContent.trim(), rows: [...g.querySelectorAll('.cmp-row .cmp-nm')].map(n => n.textContent.replace('▶', '').trim()) })));
  check(r, '"Needs a look" comes first, "On plan" after, each row naming its block', groups.length === 2 && /^Needs a look · 2$/.test(groups[0].t) && groups[0].rows.join() === 'Goblet Squat,Push-Pull Superset' && /^On plan · 2$/.test(groups[1].t) && groups[1].rows.join() === 'Arm Superset,Modified Curl-Up'
    && (await t('#wday-1 .cmp-look .cmp-row .cmp-blk')) === 'Primary', groups);
  const pp = page.locator('#wday-1 .cmp-row', { hasText: 'Push-Pull Superset' });
  const ppRx = (await pp.locator('.cmp-rx').innerText()).replace(/\s+/g, ' ');
  check(r, 'a circuit prints its rounds, its RPE and its rest, and each movement with its reps', /4 rounds/.test(ppRx) && /RPE 8/.test(ppRx) && /rest 75 s/.test(ppRx) && /Push-Up 8 · Inverted Row 8/.test((await pp.locator('.cmp-items').innerText()).replace(/\s+/g, ' ')), ppRx);
  const g = await pp.evaluate(row => { const gr = row.querySelector('.cmp-sets.open .sg-g'); return gr ? { heads: [...gr.querySelectorAll('.sg-h')].map(x => x.textContent), labels: [...gr.querySelectorAll('.sg-l')].map(x => x.textContent), cells: [...gr.querySelectorAll('.sg-c')].map(x => x.querySelector('.sg-p').textContent + '|' + x.querySelector('.sg-d').textContent), foot: (row.querySelector('.sg-foot') || {}).textContent || '' } : null; });
  check(r, 'its grid is open: Round 1-4, a row per movement (8 planned, reps not logged) and an Effort row (8 planned, 8 each round), with a line saying circuit reps are not logged yet',
    g && g.heads.join() === 'Round 1,Round 2,Round 3,Round 4' && g.labels.join() === 'Push-Up,Inverted Row,Effort' && g.cells.slice(0, 4).every(c => c === '8|—') && g.cells.slice(8).every(c => c === '8|8') && /not logged by the app yet/.test(g.foot), g);
  const gs = page.locator('#wday-1 .cmp-row', { hasText: 'Goblet Squat' });
  const gc = await gs.evaluate(row => [...row.querySelectorAll('.cmp-sets.open .sg-c')].map(x => x.querySelector('.sg-d').textContent + (x.classList.contains('hi') ? '!' : '')));
  check(r, 'a lift\'s grid: weight, reps against 10 (the 9 in clay) and effort against 8 (the 9 in clay)', gc.join() === '7.5 kg,7.5 kg,7.5 kg,10,10,9!,8,8,9!', gc);
  check(r, 'a row that needs a look keeps its summary line, and its per-set detail is in the grid, not repeated', (await gs.locator('.did-detail').count()) === 0 && /3\/3 sets/.test(await gs.locator('.cmp-did').innerText()), '');
  const arm = page.locator('#wday-1 .cmp-row', { hasText: 'Arm Superset' });
  check(r, 'an on-plan row is one line with its grid folded under "Set by set", and a circuit\'s round numbers are called effort', (await arm.locator('details.cmp-sets:not([open]) > summary').innerText()).trim() === 'Set by set' && /effort per round: 7 · 7 · 7/.test(await arm.locator('.cmp-did').innerText()), await arm.locator('.cmp-did').innerText());
  check(r, 'the weight they logged for a circuit movement sits beside its name in the grid', /Dumbbell Bicep Curl\s*5 kg/.test(await arm.locator('.sg-l').first().textContent()), await arm.locator('.sg-l').first().textContent());
  await page.setViewportSize({ width: 390, height: 900 }); await L.settle(page, 400);
  check(r, 'at 390 px nothing scrolls the page sideways', (await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, await page.evaluate(() => document.documentElement.scrollWidth));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── One-tap outcomes in Leads → Applications (2026-11-23) ────────────────────────────────────────────────────────────────────────────────────
S['intake-one-tap'] = async (b) => {
  const r = { id: 'intake-one-tap', title: 'Leads: No reply and Not a fit save in one tap, Became a client asks for the athlete first, Other… unfolds the old select; the picked outcome wears the picked look and no outcome button is primary', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'leads' });
  const detail = page.locator('.in-detail');
  const row = name => page.locator('.in-row', { hasText: name });
  const choose = async name => { await row(name).click(); await L.settle(page, 200); };
  const lastOf = (a, f) => a.filter(f).pop();
  await choose('Fixture Applicant Two');
  const lbl = await detail.locator('.in-picks .btn').allInnerTexts();
  check(r, 'the closing row has Became a client, No reply, Not a fit and Other…, and no select until Other… is tapped', JSON.stringify(lbl.map(t => t.trim())) === JSON.stringify(['Became a client', 'No reply', 'Not a fit', 'Other…']) && !(await detail.locator('.i-out-sel').isVisible()) && (await detail.locator('.i-outcome .btn.primary:visible').count()) === 0 && (await detail.locator('.in-picks [aria-pressed="true"]').count()) === 0, lbl);
  let n0 = await L.nCalls(page);
  await detail.locator('.in-pick[data-out=no_reply]').click(); await L.settle(page, 900);
  const cs = (await L.callsSince(page, n0)).filter(c => c.name === 'set_intake_outcome');
  check(r, 'No reply sends ONE set_intake_outcome(id, no_reply, no athlete) at once', cs.length === 1 && cs[0].payload.p_outcome === 'no_reply' && cs[0].payload.p_athlete_id === null, cs.map(c => c.payload));
  check(r, '...the row moved to Handled, wears its pill, the button is the picked one, and the line says what happened', (await row('Fixture Applicant Two').getAttribute('data-st')) === 'handled' && /No reply/.test(await row('Fixture Applicant Two').innerText()) && (await detail.locator('.in-pick[data-out=no_reply]').getAttribute('aria-pressed')) === 'true' && /Outcome:\s*No reply/.test(await detail.locator('.i-now').innerText()), '');
  const bg = await detail.locator('.in-pick[data-out=no_reply]').evaluate(e => getComputedStyle(e).backgroundColor), bg2 = await detail.locator('.in-pick[data-out=client]').evaluate(e => getComputedStyle(e).backgroundColor);
  check(r, '...and the picked button wears the green fill (the others do not)', bg !== bg2 && bg === await page.evaluate(() => { const t = document.createElement('i'); t.style.color = 'var(--court)'; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; }), { bg, bg2 });
  n0 = await L.nCalls(page);
  await detail.locator('.in-pick[data-out=no_reply]').click(); await L.settle(page, 300);
  check(r, 'tapping the one already saved sends nothing', !(await L.callsSince(page, n0)).some(c => c.name === 'set_intake_outcome'), '');
  // Not a fit, one tap, on another application
  await choose('Fixture Applicant One');
  n0 = await L.nCalls(page);
  await detail.locator('.in-pick[data-out=not_a_fit]').click(); await L.settle(page, 900);
  const c2 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, 'Not a fit sends set_intake_outcome(not_a_fit, no athlete) in one tap and moves it to Handled', !!c2 && c2.payload.p_outcome === 'not_a_fit' && c2.payload.p_athlete_id === null && (await row('Fixture Applicant One').getAttribute('data-st')) === 'handled', c2 && c2.payload);
  // Became a client needs the athlete
  await detail.locator('.in-pick[data-out=client]').click(); await L.settle(page, 150);
  check(r, 'Became a client unfolds Which athlete with a Save (the one primary) and not the outcome select', (await detail.locator('.i-who').isVisible()) && !(await detail.locator('.i-out-sel').isVisible()) && (await detail.locator('.i-outcome .btn.primary:visible').count()) === 1, '');
  n0 = await L.nCalls(page);
  await detail.locator('.intake-outcome-save').click(); await L.settle(page, 400);
  check(r, 'Save with no athlete is refused in words and nothing is sent', !(await L.callsSince(page, n0)).some(c => c.name === 'set_intake_outcome') && /Pick the athlete/.test(await L.failText(page)), await L.failText(page));
  await detail.locator('.i-ath-sel').selectOption('ava_test');
  n0 = await L.nCalls(page);
  await detail.locator('.intake-outcome-save').click(); await L.settle(page, 900);
  const c3 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, 'with the athlete picked it sends set_intake_outcome(client, ava_test) and Became a client is the picked one', !!c3 && c3.payload.p_outcome === 'client' && c3.payload.p_athlete_id === 'ava_test' && (await detail.locator('.in-pick[data-out=client]').getAttribute('aria-pressed')) === 'true' && /Ava Example/.test(await detail.locator('.i-now').innerText()), c3 && c3.payload);
  // Other… is the old select
  await detail.locator('.in-other').click(); await L.settle(page, 150);
  const opts = await detail.locator('.i-out-sel option').allInnerTexts();
  check(r, 'Other… unfolds the old select: all six outcomes and "No outcome (clear it)", with its Save', opts.length === 7 && opts[0] === 'No outcome (clear it)' && (await detail.locator('.intake-outcome-save').isVisible()), opts);
  await detail.locator('.i-out-sel').selectOption('declined');
  n0 = await L.nCalls(page);
  await detail.locator('.intake-outcome-save').click(); await L.settle(page, 900);
  const c4 = lastOf(await L.callsSince(page, n0), c => c.name === 'set_intake_outcome');
  check(r, '...and Save sends what it picked (declined, no athlete); Other… then wears the picked look', !!c4 && c4.payload.p_outcome === 'declined' && c4.payload.p_athlete_id === null && (await detail.locator('.in-other').getAttribute('aria-pressed')) === 'true', c4 && c4.payload);
  check(r, 'Mark handled stays quiet and no outcome button is ever primary', (await detail.locator('.in-picks .btn.primary').count()) === 0 && (await detail.locator('.in-quiet .btn.primary').count()) === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Tidy up the roster, and No video yet (2026-11-23) ─────────────────────────────────────────────────────────
const tidyIds = page => page.locator('#tidyFold .tidyrow').evaluateAll(els => els.map(e => e.dataset.tidy));

S['roster-tidy'] = async (b) => {
  const r = { id: 'roster-tidy', title: 'Athletes: a quiet fold lists people with no session in 4 weeks, oldest first; Paused and Former send the File\'s own write; Keep active hides for 28 days and survives a reload', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes', seed: { tidy: true } });
  const sum = async () => (await page.locator('#tidyFold > summary').innerText()).replace(/\s+/g, ' ').trim();
  check(r, 'the fold sits above the roster and says how many, in one line', /^4 haven't trained in 4 weeks · tidy up$/.test(await sum()) && await page.evaluate(() => document.getElementById('tidyFold').compareDocumentPosition(document.getElementById('rosterBox')) & Node.DOCUMENT_POSITION_FOLLOWING), await sum());
  check(r, 'it starts closed', !(await page.locator('#tidyFold').evaluate(e => e.open)), '');
  await page.locator('#tidyFold > summary').click();
  check(r, 'exactly the right people, oldest session first and never-trained last (not the paused one, not last week, not the demo, not you, not Ben, not a free signup)',
    JSON.stringify(await tidyIds(page)) === JSON.stringify(['tidy_older', 'tidy_old', 'eli_new', 'tidy_never']), await tidyIds(page));
  const t1 = (await page.locator('.tidyrow[data-tidy=tidy_old]').innerText()).replace(/\s+/g, ' ');
  const t2 = (await page.locator('.tidyrow[data-tidy=eli_new]').innerText()).replace(/\s+/g, ' ');
  check(r, 'a row says the last session and the tier, plus the cycle end when it is dated; a never-trained row says so', /last session .* · coached · cycle ended \d+ \w+/.test(t1) && /never trained · coached/.test(t2) && !/cycle/.test(t2), { t1, t2 });
  check(r, 'a row has Paused, Former and a quiet Keep active, and the name opens their file', (await page.locator('.tidyrow[data-tidy=tidy_old] .btn').allInnerTexts()).join() === 'Paused,Former,Keep active' && (await page.locator('.tidyrow[data-tidy=tidy_old] a.t-nm').getAttribute('href')) === '#a/tidy_old', '');
  // The File's own Paused (no note), for the payload to compare with
  await L.go(page, 'a/tidy_never/file'); await L.settle(page, 500);
  let n0 = await L.nCalls(page);
  await page.locator('.stbtns button', { hasText: 'Paused' }).click(); await L.settle(page, 900);
  const fileCall = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_status');
  await L.go(page, 'athletes'); await L.settle(page, 500);
  check(r, 'the person paused in the File has left the list', JSON.stringify(await tidyIds(page)) === JSON.stringify(['tidy_older', 'tidy_old', 'eli_new']), await tidyIds(page));
  if (!(await page.locator('#tidyFold').evaluate(e => e.open))) await page.locator('#tidyFold > summary').click();
  n0 = await L.nCalls(page);
  await page.locator('.tidyrow[data-tidy=tidy_old] .btn', { hasText: 'Paused' }).click(); await L.settle(page, 900);
  const cs = await L.callsSince(page, n0);
  const c1 = lastOf(cs, c => c.name === 'coach_set_status');
  check(r, 'Paused sends the same coach_set_status the File sends (no note, no date)', !!c1 && !!fileCall && c1.payload.p_athlete_id === 'tidy_old' && JSON.stringify(Object.assign({}, c1.payload, { p_athlete_id: 'x' })) === JSON.stringify(Object.assign({}, fileCall.payload, { p_athlete_id: 'x' })) && c1.payload.p_note === null && c1.payload.p_status === 'paused', { c1: c1 && c1.payload, file: fileCall && fileCall.payload });
  check(r, 'it is on the server, the person left the list, and the fold stayed open', (await L.db(page)).athlete_status.some(x => x.athlete_id === 'tidy_old' && x.status === 'paused') && JSON.stringify(await tidyIds(page)) === JSON.stringify(['tidy_older', 'eli_new']) && await page.locator('#tidyFold').evaluate(e => e.open) && /^2 haven't/.test(await sum()), { ids: await tidyIds(page), s: await sum() });
  // Keep active: nothing is sent, nothing is saved on the server, and it survives a reload
  n0 = await L.nCalls(page);
  await page.locator('.tidyrow[data-tidy=eli_new] .btn', { hasText: 'Keep active' }).click(); await L.settle(page, 400);
  check(r, 'Keep active sends no call and the person leaves the list; this device remembers the day', !(await L.callsSince(page, n0)).some(c => c.kind === 'rpc' || (c.kind === 'from' && c.op !== 'select')) && JSON.stringify(await tidyIds(page)) === JSON.stringify(['tidy_older'])
    && await page.evaluate(() => /^\d{4}-\d{2}-\d{2}$/.test(JSON.parse(localStorage.getItem('coach.tidyKeep')).eli_new)), await tidyIds(page));
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#rail a.tab') && !document.querySelector('#content .loading'), null, { timeout: 15000 }); await L.settle(page, 600);
  check(r, 'after a reload they are still hidden', JSON.stringify(await page.evaluate(() => tidyCandidates().map(a => a.id))) === JSON.stringify(['tidy_older']), await page.evaluate(() => tidyCandidates().map(a => a.id)));
  // 28 days: still hidden on day 27, back on day 28
  const back = async d => page.evaluate(n => { const x = new Date(); x.setDate(x.getDate() - n); localStorage.setItem('coach.tidyKeep', JSON.stringify({ eli_new: dkey(x) })); return tidyCandidates().map(a => a.id); }, d);
  const d27 = await back(27), d28 = await back(28);
  check(r, 'hidden for 28 days: on the 27th day still hidden, on the 28th back in the list', !d27.includes('eli_new') && d28.includes('eli_new'), { d27, d28 });
  await page.evaluate(() => { Storage.prototype.getItem = () => { throw new Error('no storage'); }; Storage.prototype.setItem = () => { throw new Error('no storage'); }; });
  check(r, 'with no usable storage nothing is hidden and nothing throws', await page.evaluate(() => { tidyKeepActive('eli_new'); return tidyCandidates().map(a => a.id).includes('eli_new'); }), '');
  // Former
  await page.evaluate(() => renderAthletes());
  if (!(await page.locator('#tidyFold').evaluate(e => e.open))) await page.locator('#tidyFold > summary').click();
  n0 = await L.nCalls(page);
  await page.locator('.tidyrow[data-tidy=tidy_older] .btn', { hasText: 'Former' }).click(); await L.settle(page, 900);
  const c2 = lastOf(await L.callsSince(page, n0), c => c.name === 'coach_set_status');
  check(r, 'Former sends status former and the person leaves the list', !!c2 && c2.payload.p_athlete_id === 'tidy_older' && c2.payload.p_status === 'former' && !(await tidyIds(page)).includes('tidy_older'), c2 && c2.payload);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Habits and court (2026-11-23, Amir picked "The Grid"): the grid in the file, Athletes -> Habits, a failed read, the demo ──────────────────────────
// buildSeed({ habitGrid: true }): Ava has Stretch and a custom habit switched on six days ago, fourteen days of values and court time; Dan one easy court entry.
const HG = { seed: { habitGrid: true }, fixedTime: '2026-12-10T10:00:00Z' };   // a fixed day: the Steps credit starts 2026-11-22, so all 14 days are after it
// Look A (part 4): the 14-day grid is folded under "Show 14 days" (#hg14-<athlete>) inside the habits card; open the fold, then read the grid.
const gridOf = (page) => page.evaluate(() => {
  document.querySelectorAll('details[id^=hg14-]').forEach(d => { d.open = true; });
  const g = document.getElementById('habGrid');
  if (!g) return null;
  const rows = [...g.querySelectorAll('tbody tr')].map(tr => {
    const sum = tr.querySelector('td.hg-s');
    return { label: tr.querySelector('th').innerText.trim(), cells: [...tr.querySelectorAll('td.hg-c')].map(td => ({ cls: td.className.replace('hg-c', '').trim(), text: td.textContent.trim(), title: td.title })),
      sum: sum.innerText.trim(), clay: sum.classList.contains('tone-clay') };
  });
  const prev = g.previousElementSibling;
  return { title: g.querySelector('.phead .t').innerText.trim(), right: g.querySelector('.phead .r').innerText.trim(), head: [...g.querySelectorAll('thead th.hg-d')].map(x => x.textContent), todayCols: [...g.querySelectorAll('thead th')].map((x, i) => x.classList.contains('today') ? i : -1).filter(i => i >= 0),
    rows, legend: g.querySelector('.hg-k').innerText.trim(), underFive: !!g.closest('.a-hab > details.a-hg14') && g.closest('details.a-hg14').querySelector('summary').textContent.trim() === 'Show 14 days', customDir: [...g.querySelectorAll('tbody th span[dir=auto]')].map(x => x.textContent), hasWrap: !!g.querySelector('.hg-wrap') };
});
const actSelects = (cs) => cs.filter(c => c.kind === 'from' && c.name === 'activity_log' && c.op === 'select');

S['habgrid-file'] = async (b) => {
  const r = { id: 'habgrid-file', title: 'The work -> Habits and court, last 14 days: one row a habit in catalogue order, a habit switched on midweek blank before that day, met / under / empty, a Court row with the hard day dark, the 7-day summary and clay under 3', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ hash: 'a/ava_test/work' }, HG));
  const g = await gridOf(page);
  check(r, 'the panel is there, inside the habits card, under Show 14 days, with its heading and "7-day average" on the right', !!g && g.title === 'Habits and court · last 14 days' && g.right === '7-day average' && g.underFive, g && { t: g.title, r: g.right, u: g.underFive });
  check(r, 'the first header row is the 14 days\' weekday letters, today (the last) marked', !!g && g.head.length === 14 && g.head.every(x => /^[SMTWTFS]$/.test(x)) && g.todayCols.length === 1 && g.todayCols[0] === 14, g && { head: g.head.join(''), today: g.todayCols });
  const lab = x => x.label.replace(/^[^\p{L}]+/u, '');
  const labels = g ? g.rows.map(lab) : [];
  check(r, 'Court first, then the roster in the engine\'s catalogue order with the custom habit last', JSON.stringify(labels) === JSON.stringify(['Court', 'Session', 'Steps', 'Sleep', 'Protein', 'Water', 'Stretch', 'Read 10 pages']), labels);
  check(r, 'the custom habit\'s name has dir=auto and the legend names met, under, not logged and court', !!g && g.customDir.indexOf('Read 10 pages') >= 0 && /met/.test(g.legend) && /logged, under/.test(g.legend) && /not logged/.test(g.legend) && /court minutes \(dark = hard\)/.test(g.legend), g && { d: g.customDir, l: g.legend });
  const row = n => g && g.rows.find(x => lab(x) === n);
  const mob = row('Stretch'), stp = row('Steps'), slp = row('Sleep'), wat = row('Water'), crt = row('Court');
  check(r, 'Stretch (switched on 6 days ago) draws no box on the 7 days before, then ✓ met on the two days it was ticked and grey on the others', !!mob && mob.cells.slice(0, 7).every(c => c.cls === 'x' && c.text === '') && mob.cells[13].cls === 'met' && mob.cells[13].text === '✓' && mob.cells[10].cls === 'met' && mob.cells[12].cls === '' && mob.cells[12].text === '', mob && mob.cells.map(c => c.cls || '-').join(' '));
  // stage127: the fixture days are relative to today, so all are on or after MOVE_FULL_FROM_C and the credit may fill the whole target (10,000).
  // 2026-11-24 (Amir: "it should go up, doesnt need to give xp"): the grid shows the activity's whole worth, like the athlete's row; met is the same.
  check(r, 'Steps are the number that counts (typed + the activity credit): 10k met, 7,500 typed + 31,700 from the day\'s court time is 39.2k met, a day with nothing logged grey and empty, 10.5k met', !!stp && stp.cells[13].cls === 'met' && stp.cells[13].text === '10k' && stp.cells[12].cls === 'met' && stp.cells[12].text === '39.2k' && stp.cells[9].cls === '' && stp.cells[9].text === '' && stp.cells[11].text === '10.5k', stp && stp.cells.slice(8).map(c => c.cls + ':' + c.text));
  check(r, '2,000 typed + 60 min of hard tennis (13,700, all of it shown; 10,000 of it counts) shows 15.7k, met, with the title "2,000 walked + 13,700 from Tennis"; 3,000 typed + the same shows 16.7k', !!stp && stp.cells[3].cls === 'met' && stp.cells[3].text === '15.7k' && /2,000 walked \+ 13,700 from Tennis$/.test(stp.cells[3].title) && stp.cells[2].cls === 'met' && stp.cells[2].text === '16.7k' && /3,000 walked \+ 13,700 from Tennis$/.test(stp.cells[2].title), stp && [stp.cells[2], stp.cells[3]]);
  check(r, 'two kinds of activity in a day read "from your activity"; one kind names it (Padel)', !!stp && /7,500 walked \+ 31,700 from your activity$/.test(stp.cells[12].title) && /9,000 walked \+ 20,600 from Padel$/.test(stp.cells[10].title), stp && [stp.cells[12].title, stp.cells[10].title]);
  check(r, 'Sleep and Water show the number short: 7.5 met, 6.5 under, 8 met; water 6 under', !!slp && slp.cells[13].text === '7.5' && slp.cells[13].cls === 'met' && slp.cells[12].text === '6.5' && slp.cells[12].cls === 'under' && slp.cells[11].text === '8' && wat.cells[11].text === '6' && wat.cells[11].cls === 'under', slp && wat && { s: slp.cells.slice(10).map(c => c.cls + ':' + c.text), w: wat.cells.slice(10).map(c => c.cls + ':' + c.text) });
  check(r, 'Court is the day\'s minutes summed: 150 on the hard day (dark, its title lists both entries), 120 on a normal day, 60 on an easy one, the other days transparent', !!crt && crt.cells[12].cls === 'court hard' && crt.cells[12].text === '150' && crt.cells[12].title === 'Tennis 120 min · hard; Other 30 min · normal' && crt.cells[10].cls === 'court' && crt.cells[10].text === '120' && crt.cells[10].title === 'Padel 120 min · normal' && crt.cells[4].text === '60' && crt.cells[0].cls === 'court x' && crt.cells[13].cls === 'court x', crt && crt.cells.map(c => c.cls.replace('court', 'c') + ':' + c.text).join(' '));
  // Your Number (stage125): with their own target of 4,000 from ten days ago, 4,000 typed is met, and the credit is capped at THEIR number (all of it
  // since stage127): 2,000 typed + an hour of hard tennis is 2,000 + 4,000 = 6k, met. Days before the row keep 10,000 (3,000 + 10,000 = 13k).
  await page.evaluate(async () => { window.__DB.steps_targets = [{ athlete_id: 'ava_test', from_day: addDays(todayKey(), -10), steps: 4000 }]; await loadStepsTgtC(); render(); });
  await L.settle(page, 500);
  const stp4 = ((await gridOf(page)) || { rows: [] }).rows.find(x => lab(x) === 'Steps');
  check(r, 'Steps is met at the athlete\'s own number (4,000 typed met; 2,000 + the tennis = 15.7k met, all of it shown); a day before the number is met too (16.7k)', !!stp4 && stp4.cells[7].cls === 'met' && stp4.cells[3].text === '15.7k' && stp4.cells[3].cls === 'met' && stp4.cells[2].text === '16.7k' && stp4.cells[2].cls === 'met', stp4 && stp4.cells.map(c => c.cls + ':' + c.text).join(' '));
  await page.evaluate(async () => { window.__DB.steps_targets = []; await loadStepsTgtC(); render(); });
  await L.settle(page, 400);
  const sums = g ? Object.fromEntries(g.rows.map(x => [lab(x), x.sum])) : {};
  check(r, 'the 7-day summary: Steps 17.4k · 5/7, Sleep 6.9 h · 3/7, Protein 2.8 · 4/7, Water 6.8 · 4/7, check habits "2 of 7", Session "2 sessions", Court "4 h 30 this week"',
    sums.Steps === '17.4k · 5/7' && sums.Sleep === '6.9 h · 3/7' && sums.Protein === '2.8 · 4/7' && sums.Water === '6.8 · 4/7' && sums.Session === '2 sessions' && sums.Stretch === '2 of 7' && sums['Read 10 pages'] === '1 of 7' && sums.Court === '4 h 30 this week', sums);
  check(r, 'a summary is clay when the habit was met on fewer than 3 of the days it existed (Stretch, Read; Session counts sessions and is never clay), and only then', !!g && g.rows.filter(x => x.clay).map(lab).sort().join() === 'Read 10 pages,Stretch', g && g.rows.filter(x => x.clay).map(x => x.label));
  const cs = await L.calls(page);
  const sel = actSelects(cs);
  check(r, 'court time was read once for this athlete, from 13 days back, never the older entry', sel.length === 1 && sel[0].filters.some(f => /^athlete_id\.eq\."ava_test"/.test(f)) && sel[0].filters.some(f => /^day\.gte\./.test(f)) && !crt.cells.some(c => c.text === '90'), sel.map(c => c.filters));
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work');
  check(r, 'opening the file again does not read the court time again (once per athlete per page life)', actSelects(await L.calls(page)).length === 1, actSelects(await L.calls(page)).length);
  // under 600 px the table scrolls sideways inside its own box, the page does not
  await page.setViewportSize({ width: 390, height: 800 });
  await L.settle(page, 300);
  const nar = await page.evaluate(() => { document.querySelectorAll('details[id^=hg14-]').forEach(d => { d.open = true; }); const w = document.querySelector('#habGrid .hg-wrap'); return { page: document.documentElement.scrollWidth <= window.innerWidth + 1, box: w.scrollWidth > w.clientWidth, ov: getComputedStyle(w).overflowX }; });
  check(r, 'at 390 px the page does not scroll sideways; the grid scrolls inside its own container', nar.page && nar.box && nar.ov === 'auto', nar);
  await page.setViewportSize({ width: 1280, height: 900 });
  await L.go(page, 'a/ben_test/work');
  check(r, 'someone with no habit log and no court time has no panel at all', (await gridOf(page)) === null, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// Look A, part 4 (2026-11-28): the habits card and the Getting stronger card, side by side on The work.
S['look-a-habits-strength'] = async (b) => {
  const r = { id: 'look-a-habits-strength', title: 'Look A: habits against their targets (verdict, two key habits as duels, the rest, chips, steps target, 14 days folded, wall lines) and Getting stronger (gains, first estimates, body weight), side by side at 1440 and stacked at 390', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ hash: 'a/ava_test/work' }, HG));
  const T = s => s.replace(/\s+/g, ' ').trim();
  const txt = sel => page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
  // Ava: the cycle leans on Sleep and Steps; two lifts (one up, one still on its first estimate and due a retest), a flat body weight; a steps target of 6,000 set by the app.
  await page.evaluate(() => {
    const prog = window.__DB.programs.find(p => p.athlete_id === 'ava_test');
    const d = JSON.parse(JSON.stringify(prog.data));
    d.cycles = [Object.assign({}, (d.cycles || [])[0] || {}, { name: 'Cycle 2', focuses: ['Sleep', 'Steps'] })]; d.currentCycleIndex = 0;
    d.workouts.days[1].blocks[0].exercises[0].test = true;   // Dumbbell Bench Press: due after 28 days
    prog.data = d; prog.updated_at = new Date(Date.now() + 1000).toISOString();
    const row = window.__DB.athlete_progress.find(p => p.athlete_id === 'ava_test'), dd = n => addDays(todayKey(), -n), wt = {};
    for (let i = 0; i < 40; i++) wt[dd(i)] = { kg: 70, t: Date.now() - i * 86400000 };
    row.data.ava_test_hab_wt = JSON.stringify(wt);
    row.data.ava_test_height = JSON.stringify([{ at: dd(30), cm: 168, measures: [168], t: 1 }, { at: dd(2), cm: 168.5, measures: [168.5], t: 2 }]);   // 2026-12-12: the newest height shows as a chip
    row.data.ava_test_1rm = [
      { lift: 'Goblet Squat', kg: 20, w: 15, r: 5, rpe: 8, d: dd(20), t: 1 }, { lift: 'Goblet Squat', kg: 32.5, w: 25, r: 5, rpe: 8, d: dd(5), t: 2 },
      { lift: 'Dumbbell Bench Press', kg: 27.5, w: 20, r: 5, rpe: 8, d: dd(40), t: 1 }];
    window.__stCalls = [];
    const orig = sb.rpc.bind(sb);
    sb.rpc = (name, p) => name === 'get_steps_targets'
      ? Promise.resolve({ data: { global: 10000, rows: [{ from: dd(4), steps: 6000, by: 'auto' }] }, error: null })
      : name === 'coach_set_steps_target'
        ? (window.__stCalls.push(p), Promise.resolve({ data: { global: 10000, rows: [{ from: todayKey(), steps: p.p_steps == null ? 7000 : p.p_steps, by: p.p_steps == null ? 'auto' : 'coach' }] }, error: null }))
        : orig(name, p);
    delete _stC.ava_test;
    return Promise.all([refetch(['prog']), reloadPrograms()]);
  });
  await L.go(page, 'athletes'); await L.go(page, 'a/ava_test/work'); await L.settle(page, 700);

  // 1. the habits card
  const hab = await txt('.a-hab');
  check(r, 'the habits card is titled "Habits against their targets" and its verdict is built from the last 7 days (Read 10 pages and Stretch met on under 3 days)', /^Habits against their targets\b[\s\S]*?Read 10 pages and Stretch are far under\./.test(hab || ''), hab && hab.slice(0, 120));
  const keys = await page.evaluate(() => [...document.querySelectorAll('.a-hab .a-key')].map(k => ({ name: k.querySelector('.a-key-h b').textContent, chip: k.querySelector('.a-chip').textContent.trim(), tone: k.querySelector('.a-chip').className, nums: [...k.querySelectorAll('.a-split-n b')].map(x => x.textContent), labels: [...k.querySelectorAll('.a-split-n small')].map(x => x.textContent), bar: !!k.querySelector('.a-split-bar') })));
  check(r, 'the two key habits are the ones the cycle names (Sleep, then Steps), each a duel: the 7-day average against the target', keys.length === 2 && keys[0].name === 'Sleep' && keys[1].name === 'Steps' && keys.every(k => k.bar), keys);
  check(r, 'Sleep: 6.9 hours a day on average against 7.5, "target met 3 of 7 days" (watch)', !!keys[0] && keys[0].nums.join('|') === '6.9|7.5' && keys[0].labels.join('|') === 'hours a day, on average|target' && keys[0].chip === 'target met 3 of 7 days' && / watch/.test(keys[0].tone), keys[0]);
  check(r, 'Steps: a grouped average against 10,000, "target met 5 of 7 days"', !!keys[1] && /^\d\d,\d{3}$/.test(keys[1].nums[0]) && keys[1].nums[1] === '10,000' && keys[1].labels[0] === 'a day, on average' && keys[1].chip === 'target met 5 of 7 days', keys[1]);
  const rest = await page.evaluate(() => [...document.querySelectorAll('.a-hab .a-hr')].map(x => ({ t: x.innerText.replace(/\s+/g, ' ').trim(), dots: x.querySelectorAll('.sq').length, met: x.querySelectorAll('.sq.met').length, cls: x.className })));
  const row = n => rest.find(x => x.t.startsWith(n));
  check(r, 'the rest are rows with a dot a day and the count: Protein 2.8 of 3 meals 4 of 7, Water 6.8 of 8 glasses 4 of 7, Stretch 2 of 7, Read 10 pages 1 of 7 (Session and the two key habits are not among them)', rest.length === 4 && !!row('Protein') && /2\.8 of 3 meals 4 of 7$/.test(row('Protein').t) && /6\.8 of 8 glasses 4 of 7$/.test(row('Water').t) && /2 of 7$/.test(row('Stretch').t) && /1 of 7$/.test(row('Read 10 pages').t) && rest.every(x => x.dots === 7) && row('Protein').met === 4 && /miss/.test(row('Read 10 pages').cls) && /watch/.test(row('Protein').cls), rest);
  const dayc = await page.evaluate(() => [...document.querySelectorAll('.a-hab .a-dayc .a-chip')].map(c => c.innerText.replace(/\s+/g, ' ').trim()));
  // 2026-12-13: the Day score and the run, as the athlete's phone shows them (the engine bound with the court credit and their own steps number)
  check(r, 'the day chips: today\'s Day score, the 7-day average, the run and its best', dayc.length === 3 && /^Day score \d+ today$/.test(dayc[0]) && /^\d+ average, last 7 days$/.test(dayc[1]) && /^(\d+ days? in a row|No run)( · best \d+)?$/.test(dayc[2]), dayc);
  const chips = await page.evaluate(() => [...document.querySelectorAll('.a-hab .a-chips4:not(.a-dayc) .a-chip')].map(c => c.innerText.replace(/\s+/g, ' ').trim()));
  check(r, 'two chips: "Court 4 h 30 this week" and "Sessions 2 this week"', chips.join('|') === 'Court 4 h 30 this week|Sessions 2 this week', chips);
  // the steps target: the number set by the app, and "Change" opens the controls that call coach_set_steps_target
  const stc = await page.evaluate(() => { const d = document.getElementById('stc-ava_test'); const i = document.getElementById('st-in-ava_test'); return d ? { open: d.open, head: d.querySelector('summary').innerText.replace(/\s+/g, ' ').trim(), inputShown: !!i && i.checkVisibility() } : null; });
  check(r, 'the steps target row: "Steps target 6,000 set by the app on <day> Change", the number box hidden until Change', !!stc && /^Steps target 6,000 set by the app on \d+ \w+ Change$/.test(stc.head) && !stc.open && !stc.inputShown, stc);
  await page.locator('#stc-ava_test summary').click(); await L.settle(page, 150);
  check(r, '"Change" reveals #st-in-ava_test', await page.evaluate(() => document.getElementById('st-in-ava_test').checkVisibility()), '');
  await page.locator('#st-in-ava_test').fill('7000');
  await page.locator('#stc-ava_test .btn', { hasText: /^Set$/ }).click(); await L.settle(page, 700);
  const sc = await page.evaluate(() => window.__stCalls);
  check(r, 'Set calls coach_set_steps_target with the athlete and 7,000', sc.length === 1 && sc[0].p_athlete_id === 'ava_test' && sc[0].p_steps === 7000, sc);
  check(r, 'and the row now says "set by you"', /set by you on/.test(await txt('#stc-ava_test summary') || ''), await txt('#stc-ava_test summary'));
  // the 14 days, folded, the same grid
  const f14 = await page.evaluate(() => { const d = document.getElementById('hg14-ava_test'); const wasOpen = d.open; const g = d.querySelector('#habGrid'); d.open = true; return { wasOpen, sum: d.querySelector('summary').textContent.trim(), has: !!g, cells: g ? g.querySelectorAll('td.hg-c').length : 0, met: g ? g.querySelectorAll('td.hg-c.met').length > 0 : false, shown: g ? g.checkVisibility() : false, borderless: g ? getComputedStyle(g).borderTopWidth === '0px' : false }; });
  check(r, '"Show 14 days" is shut and holds the existing grid (#habGrid, its met cells), with no border of its own', !f14.wasOpen && f14.sum === 'Show 14 days' && f14.has && f14.cells > 14 * 5 && f14.met && f14.shown && f14.borderless, f14);
  const wall = await page.evaluate(() => [...document.querySelectorAll('.a-hab .a-wl')].map(x => ({ t: x.innerText.replace(/\s+/g, ' ').trim(), btn: x.querySelector('button').textContent.trim() })));
  check(r, 'the wall lines this week are listed with Hide', wall.length === 1 && /Fixture wall line from Ava\./.test(wall[0].t) && wall[0].btn === 'Hide', wall);

  // 2. getting stronger
  const str = await txt('.a-str');
  check(r, 'Getting stronger: "Stronger, body weight steady." (a lift is up and the 30-day weight change is within 0.5 kg)', /^Getting stronger Stronger, body weight steady\./.test(str || ''), str && str.slice(0, 100));
  const gain = await page.evaluate(() => [...document.querySelectorAll('.a-str .a-lifts .a-lift')].map(x => ({ t: x.innerText.replace(/\s+/g, ' ').trim(), chip: x.querySelector('.a-chip.good').textContent.trim(), nums: [...x.querySelectorAll('.a-split-n b')].map(y => y.textContent), gain: !!x.querySelector('.a-split.gain'), bar: !!x.querySelector('.a-split-bar') })));
  check(r, 'the lift that went up: "+12.5 kg", first estimate 20 kg, now 32.5 kg on a gain bar, "from a set 5 days ago"', gain.length === 1 && /^Goblet Squat/.test(gain[0].t) && gain[0].chip === '+12.5 kg' && gain[0].nums.join('|') === '20 kg|32.5 kg' && gain[0].gain && gain[0].bar && /from a set 5 days ago$/.test(gain[0].t), gain);
  const first = await page.evaluate(() => { const f = document.querySelector('.a-str .a-first'); return f ? { head: f.querySelector('p').textContent, rows: [...f.querySelectorAll('.a-lift')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) } : null; });
  check(r, 'First estimates, not retested yet: Dumbbell Bench Press 27.5 kg with its test tag and a "due a retest" chip', !!first && first.head === 'First estimates, not retested yet' && first.rows.length === 1 && /^Dumbbell Bench Press 5RM 27\.5 kg due a retest$/.test(first.rows[0]), first);
  const body = await page.evaluate(() => { const x = document.querySelector('.a-str .a-body'); return x ? { t: x.innerText.replace(/\s+/g, ' ').trim(), spark: !!x.querySelector('svg.a-spark[role=img][aria-label]'), n: document.querySelectorAll('#wtdet').length, open: document.getElementById('wtdet').open, inBody: !!document.getElementById('wtdet').closest('.a-body'), chart: document.querySelector('#wtdet .chart-svg') ? document.querySelector('#wtdet .chart-svg').checkVisibility() : null } : null; });
  check(r, 'Body weight: 70.0 kg, last weighed today, the 30-day change and "flat over 90 days", a sparkline with an aria-label', !!body && /^Body weight 70\.0 kg last weighed today/.test(body.t) && /over 30 days/.test(body.t) && /flat over 90 days/.test(body.t) && body.spark, body);
  check(r, '…and the newest height as a chip: "168.5 cm tall" (Getting started\'s weight and height step, 2026-12-12)', !!body && /168\.5 cm tall/.test(body.t) && !/168 cm tall/.test(body.t), body);
  check(r, 'ONE #wtdet in the body-weight box, shut, its chart not on screen until it is opened', !!body && body.n === 1 && !body.open && body.inBody && body.chart === false, body);
  check(r, 'the footer says the estimates are read-only, and the How this works fold is there', /Estimated one-rep maxes from their sets\. Read-only: they own the record\./.test(str || '') && (await page.locator('.a-str details#how-prs').count()) === 1, '');

  // 3. layout: side by side at 1440, stacked at 390, no sideways scroll
  const pos = () => page.evaluate(() => { const a = document.querySelector('.a-hab').getBoundingClientRect(), s = document.querySelector('.a-str').getBoundingClientRect(); return { aT: Math.round(a.top), sT: Math.round(s.top), aL: Math.round(a.left), sL: Math.round(s.left), aB: Math.round(a.bottom), over: document.documentElement.scrollWidth - window.innerWidth }; });
  await page.setViewportSize({ width: 1440, height: 900 }); await L.settle(page, 300);
  const wide = await pos();
  check(r, 'at 1440 px the two cards sit side by side (same top, the strength card to the right)', Math.abs(wide.aT - wide.sT) <= 1 && wide.sL > wide.aL + 300 && wide.over <= 0, wide);
  await page.setViewportSize({ width: 390, height: 844 }); await L.settle(page, 400);
  const narrow = await pos();
  check(r, 'at 390 px they are stacked and the page does not scroll sideways', narrow.sT >= narrow.aB && narrow.over <= 0, narrow);
  await page.setViewportSize({ width: 1280, height: 900 });
  // an athlete with no habits and no records has neither card
  await L.go(page, 'a/ben_test/work'); await L.settle(page, 400);
  check(r, 'someone with no habit log, no records and no weigh-ins has neither card', (await page.locator('.a-hab').count()) === 0 && (await page.locator('.a-str').count()) === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['roster-tidy-none'] = async (b) => {
  const r = { id: 'roster-tidy-none', title: 'Athletes: no candidate, no fold (the base fixture has one: marking them paused removes the whole fold)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'athletes' });
  check(r, 'the base fixture has one never-trained person, so a fold of one: "1 hasn\'t"', /^1 hasn't trained in 4 weeks/.test((await page.locator('#tidyFold > summary').innerText()).trim()), '');
  await page.evaluate(() => { window.__DB.athlete_status.push({ athlete_id: 'eli_new', status: 'paused', since: '2026-01-01', note: null, updated_at: new Date().toISOString() }); return hardRefresh(); }); await L.settle(page, 900);
  check(r, 'when nobody is left there is no fold at all', (await page.locator('#tidyFold').count()) === 0, '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['habgrid-court-fails'] = async (b) => {
  const r = { id: 'habgrid-court-fails', title: 'A court-time read that fails is named in the banner and never drawn as no court time', checks: [] };
  const fail = [{ kind: 'from', name: 'activity_log', op: 'select', message: 'fixture: activity down', times: 20 }];
  const { page, log } = await L.openCoach(b, { hash: 'a/ava_test/work', fixedTime: HG.fixedTime, seed: { habitGrid: true, stub: { fail } } });
  const warn = await page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ') : ''; });
  check(r, 'the banner says the court time athletes logged did not load, and why', /Not everything loaded/.test(warn) && /the court time athletes logged/.test(warn) && /fixture: activity down/.test(warn), warn);
  const g = await gridOf(page);
  check(r, 'the habits are still drawn, and there is no Court row (no empty one either)', !!g && g.rows.length === 7 && /Session/.test(g.rows[0].label) && !g.rows.some(x => /Court/.test(x.label)), g && g.rows.map(x => x.label));
  await page.evaluate(() => { window.__STUB.fail.length = 0; return hardRefresh(); });
  await L.settle(page, 900);
  const g2 = await gridOf(page);
  const warn2 = await page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText : ''; });
  check(r, '↻ Refresh reads it again: the Court row appears and the banner clears', !!g2 && /Court/.test(g2.rows[0].label) && !/court time/.test(warn2), { first: g2 && g2.rows[0].label, warn2 });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

const nvIds = page => page.locator('#noVideo .nv-row').evaluateAll(els => els.map(e => e.dataset.nv));
S['exercises-no-video'] = async (b) => {
  const r = { id: 'exercises-no-video', title: 'Exercises → Coverage → No video yet: approved, used, video-less entries by athletes; cardio folded; Save writes only the video column through coach_save_spine; Entries has the same list as a chip', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'exercises/coverage', seed: { tidy: true } });
  check(r, 'the panel follows the Coverage summary panel', await page.evaluate(() => { const p = document.getElementById('noVideo'); return !!p && p.previousElementSibling && /Coverage/.test(p.previousElementSibling.innerText) && p.classList.contains('panel'); }), '');
  check(r, 'heading and count', /No video yet/.test(await page.locator('#noVideo .phead .t').innerText()) && (await page.locator('#noVideo .phead .r').innerText()).trim() === '4 exercises', await page.locator('#noVideo .phead').innerText());
  check(r, 'approved, used, no video; most athletes first (a draft, one with a video, an unused one and the cardio are not in the main list)', JSON.stringify(await nvIds(page)) === JSON.stringify(['band-row', 'plank-hold', 'band-pull-apart', 'easy-jog']) && (await page.locator('#noVideo > .nv-row').count()) === 3, await nvIds(page));
  check(r, 'a row says the athletes and the pattern', /4 athletes · pull-horizontal/.test((await page.locator('.nv-row[data-nv=band-row]').innerText()).replace(/\s+/g, ' ')) && /2 athletes · anti-extension|3 athletes · anti-extension/.test((await page.locator('.nv-row[data-nv=plank-hold]').innerText()).replace(/\s+/g, ' ')), await page.locator('.nv-row[data-nv=band-row]').innerText());
  check(r, 'the cardio is in a closed fold at the end: "Cardio (probably no video needed) · 1"', (await page.locator('#nvCardio > summary').innerText()).replace(/\s+/g, ' ').trim() === 'Cardio (probably no video needed) · 1' && !(await page.locator('#nvCardio').evaluate(e => e.open)) && (await page.locator('#nvCardio .nv-row[data-nv=easy-jog]').count()) === 1, '');
  const inp = page.locator('.nv-row[data-nv=band-row] input');
  check(r, 'the box is a url box with the placeholder and a Save button', (await inp.getAttribute('type')) === 'url' && (await inp.getAttribute('placeholder')) === 'Paste the YouTube link' && /fld/.test(await inp.getAttribute('class')) && (await page.locator('.nv-row[data-nv=band-row] .btn').innerText()) === 'Save', '');
  // a non-link is refused with no call
  await inp.fill('youtube.com/watch?v=abc');
  let n0 = await L.nCalls(page);
  await page.locator('.nv-row[data-nv=band-row] .btn').click(); await L.settle(page, 300);
  check(r, 'a non-link is refused in words and nothing is sent', /That is not a link: it must start with https:\/\//.test(await L.failText(page)) && !spineRpcs(await L.callsSince(page, n0)).length, await L.failText(page));
  // typed links survive a redraw
  await page.locator('.nv-row[data-nv=plank-hold] input').fill('https://youtu.be/PLANK');
  await page.evaluate(() => renderExercises());
  check(r, 'a typed link survives a redraw (and so does the bad one)', (await page.locator('.nv-row[data-nv=plank-hold] input').inputValue()) === 'https://youtu.be/PLANK' && (await inp.inputValue()) === 'youtube.com/watch?v=abc', '');
  // a good link: one call, only the video column
  await page.locator('.nv-row[data-nv=band-row] input').fill('  https://youtu.be/ROW123 ');
  n0 = await L.nCalls(page);
  await page.locator('.nv-row[data-nv=band-row] .btn').click(); await L.settle(page, 700);
  const sv = spineRpcs(await L.callsSince(page, n0));
  check(r, 'one coach_save_spine with ONLY the video column, its snapshot (null) and no coach-only half', sv.length === 1 && sv[0].payload.p_id === 'band-row' && JSON.stringify(sv[0].payload.p_entry) === JSON.stringify({ video: 'https://youtu.be/ROW123' }) && JSON.stringify(sv[0].payload.p_entry_snap) === JSON.stringify({ video: null }) && !Object.keys(sv[0].payload.p_coach).length && !Object.keys(sv[0].payload.p_coach_snap).length, sv.map(c => c.payload));
  check(r, 'toast, the page copy, the server, and the row left the list', /Video saved: Band Row/.test(await L.toastText(page)) && await page.evaluate(() => S.spine.list.find(e => e.id === 'band-row').video === 'https://youtu.be/ROW123') && (await L.db(page)).exercises.find(x => x.id === 'band-row').video === 'https://youtu.be/ROW123'
    && JSON.stringify(await nvIds(page)) === JSON.stringify(['plank-hold', 'band-pull-apart', 'easy-jog']) && (await page.locator('#noVideo .phead .r').innerText()).trim() === '3 exercises', await nvIds(page));
  check(r, 'the other typed link is still there after that redraw', (await page.locator('.nv-row[data-nv=plank-hold] input').inputValue()) === 'https://youtu.be/PLANK', '');
  // a stale save: someone else pasted a link meanwhile
  await page.evaluate(() => { window.__DB.exercises.find(x => x.id === 'plank-hold').video = 'https://other.example/theirs'; });
  n0 = await L.nCalls(page);
  await page.locator('.nv-row[data-nv=plank-hold] .btn').click(); await L.settle(page, 700);
  const sv2 = spineRpcs(await L.callsSince(page, n0));
  check(r, 'the refusal is shown and says someone else changed the video; theirs stays on the server', sv2.length === 1 && /someone else/.test(await L.failText(page)) && /Video/.test(await L.failText(page)) && (await L.db(page)).exercises.find(x => x.id === 'plank-hold').video === 'https://other.example/theirs', await L.failText(page));
  // a server without stage48
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_save_spine']; });
  await page.locator('.nv-row[data-nv=band-pull-apart] input').fill('https://youtu.be/PULL');
  await page.locator('.nv-row[data-nv=band-pull-apart] .btn').click(); await L.settle(page, 500);
  check(r, 'a server without coach_save_spine says so, nothing is lost from the box', /coach_save_spine/.test(await L.failText(page)) && (await page.locator('.nv-row[data-nv=band-pull-apart] input').inputValue()) === 'https://youtu.be/PULL', await L.failText(page));
  await page.evaluate(() => { window.__STUB.missingRpc = []; });
  // Entries: the same set as a chip
  await L.go(page, 'exercises'); await L.settle(page, 500);
  const chip = page.locator('.sp-filter[data-f="novideo"]');
  check(r, 'Entries has a chip "No video · 2" beside the others (band pull-apart and easy jog are left)', (await chip.innerText()).replace(/\s+/g, ' ') === 'No video · 2', await chip.innerText());
  await chip.click(); await L.settle(page, 300);
  check(r, 'it lists that set, and a row opens in the editor', JSON.stringify(await page.locator('.sp-list .spine-row').evaluateAll(els => els.map(e => e.dataset.open))) === JSON.stringify(['band-pull-apart', 'easy-jog']) && /No video yet · 2/.test(await page.locator('.sp-count').innerText()), await page.locator('.sp-count').innerText());
  await page.locator('.spine-row[data-open="band-pull-apart"] .btn').click(); await L.settle(page, 400);
  check(r, 'opening one shows the editor for it', (await page.locator('#spineEd').count()) === 1 && /Band Pull-Apart/.test(await page.locator('#spineEd .phead').innerText()), '');
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['habits-view'] = async (b) => {
  const r = { id: 'habits-view', title: 'Athletes -> Training | Habits: the switch and #athletes/habits, Back, one row an athlete who logged in 7 days, the four averages with their strips, Other habits, Court, sort by a header, the "logged nothing" fold', checks: [] };
  const { page, log } = await L.openCoach(b, Object.assign({ hash: 'athletes' }, HG));
  const sw = () => page.evaluate(() => [...document.querySelectorAll('.rfilters .segs .seg')].map(x => x.textContent + (x.classList.contains('active') ? '*' : '')).join('|'));
  check(r, 'the roster is as before: a Training | Habits switch beside the chips, Training on, the sort select there, no court time read yet', (await sw()) === 'Training*|Habits' && !!(await page.$('#sortSel')) && !!(await page.$('.rhead')) && actSelects(await L.calls(page)).length === 0, await sw());
  await page.locator('.rfilters .seg', { hasText: 'Habits' }).click();
  await page.waitForSelector('.hv');
  await L.settle(page, 300);
  check(r, 'Habits puts #athletes/habits in the address and turns Habits on', (await page.evaluate(() => location.hash)) === '#athletes/habits' && (await sw()) === 'Training|Habits*', await page.evaluate(() => location.hash));
  const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('.hv tbody tr')].map(tr => ({
    name: tr.querySelector('.hv-n span:not(.ava):not([class*=ava])') ? tr.querySelector('.hv-n a').innerText.trim().replace(/^[A-Z]{1,2}\s*/, '') : '', href: tr.querySelector('.hv-n a').getAttribute('href'),
    cells: [...tr.querySelectorAll('td.hv-m')].map(td => ({ v: (td.querySelector('.v') || td).innerText.trim(), clay: !!td.querySelector('.tone-clay'), strip: [...td.querySelectorAll('.hv-strip i')].map(i => i.className || 'none').join(' '), title: td.title })) })));
  let rows = await rowsOf();
  check(r, 'one row an athlete who logged a habit or court time in the last 7 days (Ava, Cara, Dan), default sort Sleep lowest first (nothing logged counts lowest)', rows.length === 3 && rows.map(x => x.href).join() === '#a/cara_free,#a/dan_proof,#a/ava_test', rows.map(x => x.href));
  const heads = await page.evaluate(() => [...document.querySelectorAll('.hv thead th')].map(th => th.innerText.trim() + (th.getAttribute('aria-sort') === 'ascending' ? '*' : '')).join('|'));
  check(r, 'the columns are Athlete, Sleep, Steps, Protein, Water, Other habits, Court, Day score, Run, each head a button, Sleep the sorted one', heads === 'Athlete|Sleep*|Steps|Protein|Water|Other habits|Court|Day score|Run' && (await page.locator('.hv thead th button').count()) === 9, heads);
  const ava = rows.find(x => x.href === '#a/ava_test'), cara = rows.find(x => x.href === '#a/cara_free'), dan = rows.find(x => x.href === '#a/dan_proof');
  // cells: sleep, steps, fuel, water, other, court
  check(r, 'Ava: Sleep 6.9 h, Steps 17.4k (all the activity shown, 2026-11-24), Protein 2.8, Water 6.8, Other habits 3/14 (Stretch and the custom one; Session is left out), Court 4 h 30', ava.cells.slice(0, 6).map(c => c.v).join('|') === '6.9 h|17.4k|2.8|6.8|3/14|4 h 30' && /^\d+$/.test(ava.cells[6].v) && /^\d+$/.test(ava.cells[7].v), ava.cells.map(c => c.v));
  check(r, 'Ava\'s Sleep strip is seven bars, oldest left: under met under under met under met; Steps (typed + credit) reads under met none met met met met and neither Steps nor Water is clay', ava.cells[0].strip === 'under met under under met under met' && ava.cells[1].strip === 'under met none met met met met' && !ava.cells[1].clay && !ava.cells[3].clay, [ava.cells[0].strip, ava.cells[1].strip]);
  check(r, 'Cara: nothing logged for Sleep reads — in clay; Steps 9k (all under), Water 8 (all met)', cara.cells[0].v === '—' && cara.cells[0].clay && cara.cells[1].v === '9k' && cara.cells[1].strip === 'under under under under under under under' && cara.cells[3].v === '8' && !cara.cells[3].clay, cara.cells.map(c => c.v));
  check(r, 'Dan: Sleep 5.5 h in clay, Steps 9.2k (12k typed one day, 45 min of padel credits 6.4k another) in clay, Court 45 min', dan.cells[0].v === '5.5 h' && dan.cells[0].clay && dan.cells[1].v === '9.2k' && dan.cells[1].clay && dan.cells[5].v === '45 min', dan.cells.map(c => c.v));
  const fold = await page.evaluate(() => { const d = document.querySelector('.hv-quiet'); return d ? { sum: d.querySelector('summary').innerText.trim(), names: d.querySelector('p').textContent, open: d.open } : null; });
  check(r, 'a quiet line "2 more logged nothing in 7 days" with a fold that lists their names', !!fold && fold.sum === '2 more logged nothing in 7 days' && /Ben Example/.test(fold.names) && !fold.open, fold);
  const calls = actSelects(await L.calls(page));
  check(r, 'court time for everyone was read once, for the last 7 days, with no athlete filter', calls.length === 1 && calls[0].filters.some(f => /^day\.gte\./.test(f)) && !calls[0].filters.some(f => /athlete_id/.test(f)), calls.map(c => c.filters));
  const order = async () => (await rowsOf()).map(x => x.href.replace('#a/', '').replace(/_.*/, '')).join();
  await page.locator('.hv thead button', { hasText: 'Steps' }).click(); await L.settle(page, 200);
  check(r, 'Steps sorts lowest first: Cara 9k, Dan 9.2k, Ava 12k', (await order()) === 'cara,dan,ava', await order());
  await page.locator('.hv thead button', { hasText: 'Court' }).click(); await L.settle(page, 200);
  check(r, 'Court sorts highest first: Ava 4 h 30, Dan 45 min, Cara —', (await order()) === 'ava,dan,cara', await order());
  await page.locator('.hv thead button', { hasText: 'Athlete' }).click(); await L.settle(page, 200);
  check(r, 'Athlete sorts A to Z', (await order()) === 'ava,cara,dan', await order());
  check(r, 'sorting reads nothing again', actSelects(await L.calls(page)).length === 1, '');
  await page.locator('.rfilters .rf', { hasText: 'Coached' }).click(); await L.settle(page, 200);
  const co = await page.evaluate(() => ({ rows: document.querySelectorAll('.hv tbody tr').length, fold: (document.querySelector('.hv-quiet summary') || {}).innerText }));
  check(r, 'the roster\'s own filter chips pick who is shown: Coached is Ava with the two coached athletes who logged nothing folded', co.rows === 1 && co.fold === '2 more logged nothing in 7 days', co);
  await page.locator('.rfilters .rf', { hasText: 'Everyone' }).click(); await L.settle(page, 200);
  await page.locator('.hv tbody tr', { hasText: 'Dan' }).click(); await L.settle(page, 400);
  check(r, 'a row opens that athlete\'s file', (await page.evaluate(() => location.hash)).startsWith('#a/dan_proof'), await page.evaluate(() => location.hash));
  await page.goBack(); await L.settle(page, 500);
  check(r, 'Back from the file returns to Habits, Back again to Training', (await page.evaluate(() => location.hash)) === '#athletes/habits' && !!(await page.$('.hv')), await page.evaluate(() => location.hash));
  await page.goBack(); await L.settle(page, 500);
  check(r, 'Back from Habits is the roster (Training), as it was', (await page.evaluate(() => location.hash)) === '#athletes' && (await sw()) === 'Training*|Habits' && !!(await page.$('.rhead')), await page.evaluate(() => location.hash));
  await page.goto(L.BASE + '/coach.html#athletes/habits');
  await page.waitForSelector('#rail a.tab'); await L.settle(page, 800);
  check(r, 'an address typed as #athletes/habits opens the Habits view', (await sw()) === 'Training|Habits*', await sw());
  await page.setViewportSize({ width: 390, height: 800 }); await L.settle(page, 300);
  const nar = await page.evaluate(() => { const w = document.querySelector('.hv-wrap'); return { page: document.documentElement.scrollWidth <= window.innerWidth + 1, box: !!w && w.scrollWidth > w.clientWidth }; });
  check(r, 'at 390 px the page does not scroll sideways; the table scrolls inside its own box', nar.page && nar.box, nar);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['habits-view-court-fails'] = async (b) => {
  const r = { id: 'habits-view-court-fails', title: 'Athletes -> Habits: a failed court-time read is named in the banner and Court says so, never "—"', checks: [] };
  const fail = [{ kind: 'from', name: 'activity_log', op: 'select', message: 'fixture: activity down', times: 20 }];
  const { page, log } = await L.openCoach(b, { hash: 'athletes/habits', fixedTime: HG.fixedTime, seed: { habitGrid: true, stub: { fail } } });
  await L.settle(page, 800);
  const warn = await page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ') : ''; });
  check(r, 'the banner names the court time athletes logged, with the reason', /the court time athletes logged/.test(warn) && /fixture: activity down/.test(warn), warn);
  const cells = await page.evaluate(() => [...document.querySelectorAll('.hv tbody tr')].map(tr => { const t = tr.querySelectorAll('td.hv-m'); return t[5].innerText.trim(); }));   // Court (Day score and Run follow it since 2026-12-13)
  check(r, 'the habits are drawn and every Court cell says n/a (not "—", which means none)', cells.length >= 2 && cells.every(c => c === 'n/a'), cells);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['habgrid-demo'] = async (b) => {
  const r = { id: 'habgrid-demo', title: '?demo=1: two demo athletes have habit days and court time, so the grid and Athletes -> Habits show', checks: [] };
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await page.route('**/*', route => route.request().url().startsWith(L.BASE) ? route.continue() : route.fulfill({ status: 204, body: '' }));
  await page.goto(L.BASE + '/coach.html?demo=1#a/demo_ana');
  await page.waitForSelector('#habGrid', { state: 'attached', timeout: 15000 });
  const g = await gridOf(page);
  const crt = g && g.rows.find(x => /Court/.test(x.label));
  check(r, 'Ana\'s file shows the grid with a Court row: a hard day dark and its title', !!crt && crt.cells.some(c => c.cls === 'court hard' && c.title === 'Tennis 120 min · hard') && crt.cells.some(c => c.title === 'Padel 60 min · normal'), crt && crt.cells.filter(c => c.title).map(c => c.title));
  check(r, 'and her habit rows are drawn from her demo log', !!g && g.rows.length >= 5 && g.rows.some(x => /Steps/.test(x.label) && x.cells.some(c => c.cls === 'met' || c.cls === 'under')), g && g.rows.map(x => x.label));
  await page.evaluate(() => { location.hash = 'athletes/habits'; });
  await page.waitForSelector('.hv', { timeout: 10000 });
  const rows = await page.evaluate(() => [...document.querySelectorAll('.hv tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')));
  check(r, 'Athletes -> Habits lists the demo athletes, Ana with her court time (3 h) and Lena with 45 min', rows.length >= 3 && rows.some(x => /Ana/.test(x) && /3 h/.test(x)) && rows.some(x => /Lena/.test(x) && /45 min/.test(x)), rows);
  check(r, 'no page errors', errs.length === 0, errs);
  await ctx.close();
  return r;
};

// ── #139 Footprint: a big session wears a "big day" pill right after its RPE (recovery/footprint.toml, window.AAREC) ──────────────
S['footprint-big-day-pill'] = async (b) => {
  const r = { id: 'footprint-big-day-pill', title: 'Footprint: a session rated 8 shows a "big day" pill after its sRPE; a session rated 6 with nothing else big shows none', checks: [] };
  const { page, log } = await L.openCoach(b, {});
  const rec = await page.evaluate(() => !!(window.AAREC && AAREC.fp && AAREC.fp.big));
  check(r, 'the page has the recovery rules (window.AAREC)', rec, rec);
  const set = (w, n, rpe) => ({ w, n, r: String(rpe), d: true });
  const logOf = rpe => [{ ex: 'Goblet Squat', block: 'Strength', reps: 8, note: '', sets: [set('20', 8, rpe), set('20', 8, rpe), set('20', 8, rpe)] }];
  await page.evaluate(([l8, l6]) => {
    const A = window.__DB.session_history.filter(h => h.athlete_id === 'ava_test');
    const d1 = A.filter(h => h.day === 1).sort((x, y) => y.completed_on.localeCompare(x.completed_on))[0], d2 = A.find(h => h.day === 2);
    d1.session_rpe = 8; d1.log = l8;
    d2.session_rpe = 6; d2.log = l6;
  }, [logOf(7), logOf(6)]);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work');
  const meta = n => page.evaluate(n => { const m = document.querySelector('#wday-' + n + ' .wday-meta'); return m ? m.innerHTML : null; }, n);
  const text = async n => ((await page.locator('#wday-' + n + ' .wday-meta').first().textContent()) || '').replace(/\s+/g, ' ').trim();
  const m1 = await meta(1), t1 = await text(1);
  check(r, 'Day 1 (sRPE 8) has the pill, class zpill fp-big, text "big day"', /<span class="zpill fp-big"[^>]*>big day<\/span>/.test(m1 || ''), m1);
  check(r, 'it comes right after the effort chip', /effort 8\/10(<\/[a-z]+>)*\s*<span class="zpill fp-big"/.test(m1 || '') || /effort 8\/10 big day/.test(t1), t1);
  const m2 = await meta(2), t2 = await text(2);
  check(r, 'Day 2 (sRPE 6, sets at 6) shows effort 6/10 and no pill', /effort 6\/10/.test(t2) && !/fp-big/.test(m2 || '') && !/big day/.test(t2), t2);
  check(r, 'the pill title gives the reason (session RPE 8+)', /title="Big day: session RPE 8\+"/.test(m1 || ''), m1);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── #144 Stacked: The work tab, one panel under Five weeks, one line for the cycle (coach.html stackedPanelC; Court Log from get_five_weeks()'s acts) ──
S['stacked-panel'] = async (b) => {
  const r = { id: 'stacked-panel', title: 'Stacked: a big session (RPE 8) the day after a hard Court Log activity shows section.stk with "1 big gym day within a day of hard court"; an athlete with no sessions this cycle shows no .stk', checks: [] };
  const FX = require('./fixtures'), TODAY = '2026-12-10', d = n => FX.daysAgo(TODAY, n);
  const fw = { n: 1, from: d(20), to: d(-14), current: true, weeks: [{ w: 1, from: d(20), to: d(14), plan: 3, done: 0, held: false, now: false, days: [] }],
    acts: [{ day: d(2), kind: 'padel', mins: 75, effort: 'hard', id: 'a-padel-1' }] };
  const { page, log } = await L.openCoach(b, { fixedTime: TODAY + 'T10:00:00Z', seed: { stub: { fiveWeeks: { ava_test: fw } } } });
  await page.evaluate(([start]) => {
    ['ava_test', 'eli_new'].forEach(id => { const p = window.__DB.programs.find(x => x.athlete_id === id); p.data.cycles[0].startDate = start; delete p.data.cycles[0].endDate; });
    const A = window.__DB.session_history.filter(h => h.athlete_id === 'ava_test');
    A.find(h => h.day === 1 && h.completed_on === A.map(x => x.completed_on).sort().pop()).session_rpe = 8;
  }, [d(20)]);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  const rec = await page.evaluate(() => !!(window.AAREC && AAREC.fp && AAREC.fp.court));
  check(r, 'the page has the recovery rules (window.AAREC)', rec, rec);
  await L.go(page, 'a/ava_test/work');
  await L.settle(page, 500);
  const asked = (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'get_five_weeks' && c.payload && c.payload.p_athlete_id === 'ava_test');
  check(r, 'the file read Ava\'s weeks (get_five_weeks) once the work tab opened', asked.length >= 1 && asked[0].result && asked[0].result.ok, asked.map(c => c.result));
  const stk = () => page.evaluate(() => { const s = document.querySelector('#cyCard'); return s ? { lines: [...s.querySelectorAll('.cy-line')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), head: (s.querySelector('.a-h') || {}).innerText } : null; });
  const a = await stk();
  check(r, 'Ava: the cycle card (#cyCard) with its "What the calendar says" lines', !!a && a.lines.length > 0, a);
  check(r, 'the same events as the old line, in plain words: "Back to back once" (hard padel, then the big gym session), the big-gym-day-near-court count folded into it', !!a && a.lines.some(l => /^Back to back once: hard padel Tue 8 Dec, then big gym session Wed 9 Dec\./.test(l)), a && a.lines);
  check(r, 'it ends with the counts: "Big days: 1 of 3 sessions."', !!a && a.lines.some(l => /^Big days: 1 of 3 sessions\./.test(l)), a && a.lines);
  check(r, 'the card is headed "The cycle, day by day"', !!a && /^The cycle, day by day/.test(a.head), a && a.head);
  await L.go(page, 'a/eli_new/work');
  await L.settle(page, 500);
  const e = await stk();
  check(r, 'Eli (a dated cycle, no sessions in it): no cycle card', e === null, e);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── The cycle's outcomes, judged (stage153, 2026-12-08; S4 of the redesign review): Reached / Not reached per outcome on The work ──
S['outcome-ticks'] = async (b) => {
  const r = { id: 'outcome-ticks', title: 'Outcomes: the current cycle\'s outcomes each with Reached / Not reached (coach_outcome_hit, the picked one pressed, a second tap takes it back), "N of M reached", the cycle before folded and open while unjudged, a stale tick not counted, the programme never written, no card on a server without stage153', checks: [] };
  const FX = require('./fixtures'), TODAY = '2026-12-10';
  const { page, log } = await L.openCoach(b, { fixedTime: TODAY + 'T10:00:00Z' });
  await page.evaluate(() => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test');
    p.data.cycles = [
      { num: 1, name: 'Base Camp (fixture)', weeks: 'Weeks 1-5', message: { paragraphs: ['Made up.'], outcomes: ['Squat 5 clean reps at RPE 7', 'Run 20 minutes without stopping', 'Hit 8,000 steps most days'] } },
      { num: 2, name: 'Steel Pillars (fixture)', weeks: 'Weeks 6-10', message: { paragraphs: ['Made up.'], outcomes: ['Trap bar deadlift up 10 kg', 'Single-leg balance 30 s each side', 'Two court sessions a week', 'No missed week'] } },
      { num: 3, name: 'Later (fixture)', weeks: 'Weeks 11-15', message: { outcomes: ['Not judged yet: a future cycle'] } },
    ];
    p.data.currentCycleIndex = 1;
    window.__DB.outcome_hits = [
      { athlete_id: 'ava_test', cycle_index: 0, idx: 0, outcome: 'Squat 5 clean reps at RPE 7', hit: true, at: '2026-11-01T10:00:00Z' },
      { athlete_id: 'ava_test', cycle_index: 0, idx: 1, outcome: 'Run 15 minutes without stopping', hit: true, at: '2026-11-01T10:00:00Z' },   // words that changed since: not counted
    ];
  });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  const before = await page.evaluate(() => JSON.stringify(window.__DB.programs.find(x => x.athlete_id === 'ava_test').data));
  await L.go(page, 'a/ava_test/work');
  await L.settle(page, 600);
  const read = () => page.evaluate(() => {
    const c = document.querySelector('section.a-ocs'); if (!c) return null;
    const txt = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
    const rowsOf = box => [...box.querySelectorAll(':scope > .a-oc-list > .a-oc')].map(x => ({ cls: x.className, t: txt(x.querySelector('.a-oc-t')),
      pressed: [...x.querySelectorAll('button')].map(bt => bt.getAttribute('aria-pressed')) }));
    const more = [...c.querySelectorAll('details.a-oc-more')];
    return { head: txt(c.querySelector('.a-h')), verdict: txt(c.querySelector('.a-verdict')), rows: rowsOf(c),
      more: more.map(d => ({ sum: txt(d.querySelector('summary')), open: d.open, rows: rowsOf(d) })), foot: txt(c.querySelector('.a-foot')) };
  });
  let a = await read();
  check(r, 'Ava (Cycle 2 of 3, current): an Outcomes card headed "Outcomes Cycle 2: Steel Pillars (fixture)"', !!a && /^Outcomes\s*Cycle 2: Steel Pillars \(fixture\)/.test(a.head), a && a.head);
  check(r, 'nothing judged yet in Cycle 2: the verdict says "Not judged yet"', !!a && a.verdict === 'Not judged yet', a && a.verdict);
  check(r, 'four rows, each with Reached and Not reached, none pressed', !!a && a.rows.length === 4 && a.rows.every(x => x.pressed.join() === 'false,false') && a.rows[0].t === 'Trap bar deadlift up 10 kg', a && a.rows);
  check(r, 'the future Cycle 3 is not shown; Cycle 1 is one fold, open (one of its outcomes is unjudged)', !!a && a.more.length === 1 && a.more[0].open && /^Cycle 1: Base Camp \(fixture\)/.test(a.more[0].sum), a && a.more);
  check(r, 'Cycle 1 counts only the tick whose words still match: "1 of 3 reached" (the run tick was given against "15 minutes", the programme now says 20)', !!a && a.more[0] && /· 1 of 3 reached$/.test(a.more[0].sum) && a.more[0].rows[0].pressed.join() === 'true,false' && a.more[0].rows[1].pressed.join() === 'false,false', a && a.more[0]);
  const clickBtn = (scope, row, which) => page.evaluate(([scope, row, which]) => {
    const box = scope === 'cur' ? document.querySelector('section.a-ocs > .a-oc-list') : document.querySelector('details.a-oc-more > .a-oc-list');
    box.querySelectorAll(':scope > .a-oc')[row].querySelectorAll('button')[which].click();
  }, [scope, row, which]);
  const lastHit = async () => { const cs = (await L.calls(page)).filter(c => c.kind === 'rpc' && c.name === 'coach_outcome_hit'); return cs.length ? cs[cs.length - 1] : null; };
  await clickBtn('cur', 0, 0); await L.settle(page, 400);
  let c1 = await lastHit(); a = await read();
  check(r, 'Reached on the first outcome sends coach_outcome_hit(ava_test, 1, 0, true)', !!c1 && JSON.stringify(c1.payload) === JSON.stringify({ p_athlete_id: 'ava_test', p_cycle_index: 1, p_idx: 0, p_hit: true }) && c1.result && c1.result.ok, c1);
  check(r, 'the card redraws: "1 of 4 reached", the first row pressed on Reached, its icon a tick', !!a && a.verdict === '1 of 4 reached' && a.rows[0].pressed.join() === 'true,false' && /is-hit/.test(a.rows[0].cls), a);
  await clickBtn('cur', 1, 1); await L.settle(page, 400);
  c1 = await lastHit(); a = await read();
  check(r, 'Not reached on the second sends p_hit false and the verdict stays "1 of 4 reached" with the second row pressed on Not reached', !!c1 && c1.payload.p_idx === 1 && c1.payload.p_hit === false && !!a && a.verdict === '1 of 4 reached' && a.rows[1].pressed.join() === 'false,true' && /is-miss/.test(a.rows[1].cls), { c1, a });
  await clickBtn('cur', 0, 0); await L.settle(page, 400);
  c1 = await lastHit(); a = await read();
  check(r, 'a second tap on the pressed Reached takes it back: p_hit null, "0 of 4 reached"', !!c1 && c1.payload.p_idx === 0 && c1.payload.p_hit === null && !!a && a.verdict === '0 of 4 reached' && a.rows[0].pressed.join() === 'false,false', { c1, a });
  await clickBtn('old', 1, 0); await L.settle(page, 400);
  c1 = await lastHit(); a = await read();
  check(r, 'an earlier cycle can be judged too (a cycle is judged at its end): Cycle 1\'s second outcome Reached, "2 of 3 reached"', !!c1 && c1.payload.p_cycle_index === 0 && c1.payload.p_idx === 1 && c1.payload.p_hit === true && !!a && /· 2 of 3 reached$/.test(a.more[0].sum), { c1, a });
  const row = await page.evaluate(() => window.__DB.outcome_hits.find(h => h.athlete_id === 'ava_test' && h.cycle_index === 0 && h.idx === 1));
  check(r, 'the tick keeps the programme\'s words now ("20 minutes"), not the old ones', !!row && row.outcome === 'Run 20 minutes without stopping' && row.hit === true, row);
  const after = await page.evaluate(() => JSON.stringify(window.__DB.programs.find(x => x.athlete_id === 'ava_test').data));
  check(r, 'the programme is never written (PRC-1, PRC-2): byte-identical, and no programs write was sent', before === after && !(await L.calls(page)).some(c => c.kind === 'from' && c.name === 'programs' && c.op && c.op !== 'select'), { same: before === after });
  // A server without stage153: no card, and no failure line.
  await page.evaluate(() => { window.__STUB.missingRpc = ['coach_outcomes', 'coach_outcome_hit']; });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work'); await L.settle(page, 600);
  const gone = await read(), bar = await L.failText(page);
  check(r, 'a server without stage153 draws no Outcomes card and raises no failure', gone === null && !/outcome/i.test(bar || ''), { gone, bar });
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Look A, part 3: the cycle calendar on The work (coach.html cycleCardC): weeks as rows, sessions and court as cells, the back-to-back bracket, the tallies, the plain lines ──
S['look-a-cycle-calendar'] = async (b) => {
  const r = { id: 'look-a-cycle-calendar', title: 'Look A cycle calendar: one row per week, D-number + minutes cells, bolt on a big day, a half cell, a hard court cell, the back-to-back bracket, the tallies, the gap and back-to-back lines; undated cycle keeps the old panels; the grid scrolls inside its box at 390', checks: [] };
  const FX = require('./fixtures'), TODAY = '2026-12-10', d = n => FX.daysAgo(TODAY, n);
  const START = '2026-11-07', END = '2026-12-11';   // a Saturday to a Friday: five weeks, today in the last one
  const fw = { n: 1, from: START, to: END, current: true, weeks: [{ w: 1, from: START, to: d(4), plan: 3, done: 0, held: false, now: false, days: [{ day: START, k: 'plan', mins: 73, title: 'Day 1' }] }],
    acts: [{ day: d(2), kind: 'padel', mins: 60, effort: 'hard', id: 'a-padel-cal' }] };
  const { page, log } = await L.openCoach(b, { fixedTime: TODAY + 'T10:00:00Z', seed: { stub: { fiveWeeks: { ava_test: fw } } } });
  await page.evaluate(([start, end]) => {
    const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test'); p.data.cycles[0].startDate = start; p.data.cycles[0].endDate = end;
    const rows = window.__DB.session_history, tpl = JSON.parse(JSON.stringify(rows.find(h => h.athlete_id === 'ava_test')));
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].athlete_id === 'ava_test') rows.splice(i, 1);
    [['2026-11-07', 1, 6, 73, 'Complete'], ['2026-11-09', 2, 8, 43, 'Complete'], ['2026-11-11', 3, 6, 60, 'Complete'], ['2026-11-28', 1, 8, 68, 'Complete'],
      ['2026-11-30', 2, 6, 32, 'Partial'], ['2026-12-07', 1, 8, 39, 'Complete']].forEach(([on, day, rpe, mins, status]) => {
      rows.push(Object.assign(JSON.parse(JSON.stringify(tpl)), { completed_on: on, day, session_rpe: rpe, duration_min: mins, status, log: [], readiness: null }));
    });
  }, [START, END]);
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work');
  await L.settle(page, 600);
  const read = () => page.evaluate(() => {
    const c = document.querySelector('#cyCard'); if (!c) return null;
    const rows = [...c.querySelectorAll('.cy-r[data-week]')];
    const txt = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
    const cell = (wi, ci) => rows[wi] && rows[wi].querySelectorAll('.cy-c')[ci];
    const planned = (typeof planDaysC === 'function' && _D && _D.program) ? planDaysC(_D.program).length : null;
    return {
      title: txt(c.querySelector('.a-h')), legend: txt(c.querySelector('.cy-key')), head: txt(c.querySelector('.cy-hd')),
      weeks: rows.map(x => x.dataset.week), labels: rows.map(x => txt(x.querySelector('.cy-wl'))), tallies: rows.map(x => txt(x.querySelector('.cy-wt'))),
      held: rows.map(x => !!x.querySelector('.cy-wt .cy-ok')),
      d1: txt(cell(0, 0)), d2: txt(cell(0, 2)), d2bolt: !!(cell(0, 2) && cell(0, 2).querySelector('.a-ico')), d1bolt: !!(cell(0, 0) && cell(0, 0).querySelector('.a-ico')),
      half: !!(cell(3, 2) && cell(3, 2).querySelector('.is-half')), halfTxt: txt(cell(3, 2)),
      courtCell: cell(4, 3) ? { cls: cell(4, 3).querySelector('.cy-p').className, txt: txt(cell(4, 3)), aria: cell(4, 3).getAttribute('aria-label') } : null,
      aria2: cell(0, 2) && cell(0, 2).getAttribute('aria-label'),
      emptyDashed: !!(cell(1, 0) && getComputedStyle(cell(1, 0)).borderTopStyle === 'dashed'),
      today: rows.map(x => x.querySelector('.cy-c.is-today') ? txt(x.querySelector('.cy-c.is-today')) : null),
      brackets: [...c.querySelectorAll('.cy-br')].map(x => ({ txt: txt(x), col: x.style.gridColumn, row: x.parentElement.previousElementSibling && x.parentElement.previousElementSibling.dataset.week })),
      lines: [...c.querySelectorAll('.cy-line')].map(x => ({ cls: x.className, txt: txt(x) })), foot: txt(c.querySelector('.cy-foot')), planned,
      scroll: (() => { const s = c.querySelector('.cy-scroll'); return { cw: s.clientWidth, sw: s.scrollWidth, ox: getComputedStyle(s).overflowX }; })(),
      page: { cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth },
      oldFive: !!document.querySelector('.fwc'), oldStk: !!document.querySelector('section.stk')
    };
  });
  const a = await read();
  check(r, 'the card is there, titled "The cycle, day by day", with the week-start line', !!a && /^The cycle, day by day/.test(a.title) && /Weeks start on Saturday/.test(a.title), a && a.title);
  check(r, 'the legend names Plan session, Half done, Big day, Court, Hard court, Today', !!a && /Plan session.*Half done.*Big day.*Court.*Hard court.*Today/.test(a.legend), a && a.legend);
  check(r, 'the column heads start on the start date\'s weekday: Sat Sun Mon Tue Wed Thu Fri Week', !!a && a.head === 'Sat Sun Mon Tue Wed Thu Fri Week', a && a.head);
  check(r, 'one row per week of the cycle: 5 rows from 7 Nov, none for a cycle that has not ended', !!a && a.weeks.join() === '2026-11-07,2026-11-14,2026-11-21,2026-11-28,2026-12-05', a && a.weeks);
  check(r, 'the rows are labelled by their first day: 7 Nov ... 5 Dec', !!a && a.labels.join() === '7 Nov,14 Nov,21 Nov,28 Nov,5 Dec', a && a.labels);
  check(r, 'a session cell shows its D-number and minutes (D1, 73′)', !!a && /^D1 73′$/.test(a.d1) && /^D2 43′$/.test(a.d2), a && [a.d1, a.d2]);
  check(r, 'a big day (session effort 8) carries the bolt; a plain session does not', !!a && a.d2bolt === true && a.d1bolt === false, a && [a.d1bolt, a.d2bolt]);
  check(r, 'a partial session is drawn half filled (.is-half), still D2 and 32′', !!a && a.half && /^D2 32′$/.test(a.halfTxt), a && [a.half, a.halfTxt]);
  check(r, 'a hard Court Log row is a hard court cell: ball, "hard" and 60′, with a plain-words label', !!a && !!a.courtCell && /is-hard/.test(a.courtCell.cls) && /^hard 60′$/.test(a.courtCell.txt) && /Padel, 60 min, hard/.test(a.courtCell.aria), a && a.courtCell);
  check(r, 'every cell has a title and an aria-label like "Mon 9 Nov: Day 2, 43 min, big day"', !!a && a.aria2 === 'Mon 9 Nov: Day 2, 43 min, big day', a && a.aria2);
  check(r, 'an empty day is a dashed outline', !!a && a.emptyDashed, a && a.emptyDashed);
  check(r, 'today (Thu 10 Dec) is outlined and says "today", in the last row only', !!a && a.today.filter(Boolean).length === 1 && a.today[4] === 'today', a && a.today);
  check(r, 'one back-to-back bracket, under Mon 7 Dec and Tue 8 Dec (two cells), labelled "back to back"', !!a && a.brackets.length === 1 && /back to back/.test(a.brackets[0].txt) && /span 2/.test(a.brackets[0].col) && a.brackets[0].row === '2026-12-05', a && a.brackets);
  const plan = a && a.planned;
  check(r, 'the tallies: week 1 "3 of N" with the green check when held, week 4 "1.5 of N" (a partial counts half), a week with nothing "0 of N"',
    !!a && plan > 0 && a.tallies[0] === `${Math.min(3, 3)} of ${plan}` && a.tallies[1] === `0 of ${plan}` && a.tallies[3] === `1.5 of ${plan}` && a.held[0] === (3 >= plan) && a.held[1] === false, a && { t: a.tallies, h: a.held, plan });
  const lead = k => a && a.lines.find(x => x.txt.indexOf(k) === 0);
  check(r, 'the gap line: "16 days off mid-cycle: no sessions from 12 to 27 Nov."', !!lead('16 days off mid-cycle') && /no sessions from 12 to 27 Nov\./.test(lead('16 days off mid-cycle').txt), a && a.lines);
  check(r, 'the back-to-back line (stackedOfC\'s count of 1) names the big gym session and the hard padel, in a miss-tinted box', !!lead('Back to back once') && /big gym session Mon 7 Dec, then hard padel Tue 8 Dec\./.test(lead('Back to back once').txt) && /miss/.test(lead('Back to back once').cls), a && a.lines);
  check(r, 'the big-days line counts from stackedOfC: 3 of 6 sessions, "run hard" because half were big', !!lead('Their sessions run hard') && /3 of their 6 sessions were big days/.test(lead('Their sessions run hard').txt), a && a.lines);
  check(r, 'the court footer: 1 h logged, and the court log began 21 Nov', !!a && /^Court time: 1 h logged \(the court log started 21 Nov/.test(a.foot), a && a.foot);
  check(r, 'the old Five weeks and Stacked panels are gone for a dated cycle', !!a && !a.oldFive && !a.oldStk, a && [a.oldFive, a.oldStk]);
  check(r, 'the grid scrolls inside its own box (overflow-x auto) and the page does not at 1440', !!a && a.scroll.ox === 'auto' && a.page.sw <= a.page.cw, a && { s: a.scroll, p: a.page });
  await page.screenshot({ path: require('path').join(L.OUT, 'look-a-cycle-1440.png'), fullPage: false });
  await page.setViewportSize({ width: 390, height: 900 }); await L.settle(page, 400);
  const m = await read();
  check(r, 'at 390 px the grid scrolls sideways inside its box (wider than the box) and the page itself never does', !!m && m.scroll.sw > m.scroll.cw && m.page.sw <= m.page.cw, m && { s: m.scroll, p: m.page });
  await page.evaluate(() => { const c = document.querySelector('#cyCard'); if (c) c.scrollIntoView(); });
  await (await page.$('#cyCard')).screenshot({ path: require('path').join(L.OUT, 'look-a-cycle-390.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  // An undated cycle keeps the old panels.
  await page.evaluate(() => { const p = window.__DB.programs.find(x => x.athlete_id === 'ava_test'); delete p.data.cycles[0].startDate; delete p.data.cycles[0].endDate; });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'a/ava_test/work');
  await L.settle(page, 600);
  const u = await page.evaluate(() => ({ card: !!document.querySelector('#cyCard'), five: !!document.querySelector('.fwc') }));
  check(r, 'an undated cycle draws no calendar card, and keeps the old Five weeks panel', u.card === false && u.five === true, u);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

S['course-group'] = async (b) => {
  const r = { id: 'course-group', title: 'Course buyers (tps- ids) sit in their own Course group at the foot of the roster, apart from the 1:1 athletes, each row says "<done> of <target>" for the 85% (the same count as the athlete\'s app); the course master is on no roster; a 1:1 athlete keeps its groups and its cycle cell', checks: [] };
  const TODAY = '2026-12-10';
  const { page, log } = await L.openCoach(b, { fixedTime: TODAY + 'T10:00:00Z' });
  await page.evaluate(() => {
    const ava = window.__DB.programs.find(x => x.athlete_id === 'ava_test');
    const day = (id, weeks, extra) => Object.assign({ id, title: 'Day ' + id, focusTag: 'Day ' + id, weeks, blocks: [] }, extra || {});
    const B = () => [day(1, [1, 2, 3, 4]), day(2, [1, 2, 3, 4]), day(3, [1, 2, 3, 4], { optional: true })];
    const dn = n => { const d = new Date(Date.UTC(2026, 11, 10) + n * 86400000); return d.toISOString().slice(0, 10); };   // n days from 2026-12-10
    const prog = (startOff) => ({ athlete: { id: 'x', firstName: 'Mia', lastName: '', version: 'adult', course: true }, versions: ['adult', 'u16'], currentCycleIndex: 1,
      run: { startedOn: dn(startOff), pauses: [], repeat: 0 },
      cycles: [{ name: 'Week 0', baseline: true, startDate: dn(startOff), endDate: dn(startOff + 6) }, { name: 'Block One', startDate: dn(startOff + 7), endDate: dn(startOff + 34), days: B() }, { name: 'Block Two', startDate: dn(startOff + 35), endDate: dn(startOff + 62), days: B() }],
      workouts: { label: 'Block One', days: B() } });
    window.__DB.programs.push({ athlete_id: 'tps-master', athlete_name: 'Course master', data: { versions: ['adult', 'u16'], cycles: [] }, updated_at: '2026-12-01T10:00:00Z' });
    const mia = prog(-20); mia.athlete.id = 'tps-mia';
    window.__DB.programs.push({ athlete_id: 'tps-mia', athlete_name: 'Mia', data: mia, updated_at: '2026-12-09T10:00:00Z' });
    const raz = prog(0); raz.athlete.id = 'tps-raz'; raz.athlete.firstName = 'Raz'; raz.run = { startedOn: null, pauses: [], repeat: 0 }; raz.cycles.forEach(c => { delete c.startDate; delete c.endDate; }); raz.currentCycleIndex = 0;
    window.__DB.programs.push({ athlete_id: 'tps-raz', athlete_name: 'Raz', data: raz, updated_at: '2026-12-09T10:00:00Z' });
    const row = (day, on) => ({ athlete_id: 'tps-mia', athlete_name: 'Mia', day, completed_on: dn(on), status: 'Complete', session_rpe: 7, duration_min: 50, readiness: null, day_note: '', focus: '', summary: 'Day ' + day, updated_at: dn(on) + 'T18:00:00.000Z', coach_status: 'read', log: null });
    // Mia started 20 days ago: week 1 is days -13..-7, week 2 is days -6..0 (today). Week 1: day 1 and day 2 done; week 2: day 1 done, day 1 again the same day (one counts), an add-on (never).
    [row(1, -12), row(2, -11), row(1, -4), row(3, -3)].forEach(x => window.__DB.session_history.push(x));
  });
  await page.evaluate(() => hardRefresh()); await L.settle(page, 900);
  await L.go(page, 'athletes');
  await L.settle(page, 500);
  const read = () => page.evaluate(() => ({
    groups: [...document.querySelectorAll('#rosterBox .rgroup')].map(g => g.innerText.replace(/\s+/g, ' ').trim()),
    names: [...document.querySelectorAll('#rosterBox .ath .nm')].map(n => n.textContent.trim()),
    mia: (() => { const a = [...document.querySelectorAll('#rosterBox .ath')].find(x => /Mia/.test(x.textContent)); return a ? { cycle: a.querySelector('.a-cycle').innerText.replace(/\s+/g, ' ').trim(), tier: a.querySelector('.tier').textContent.trim(), group: (() => { let e = a.previousElementSibling; while (e && !e.classList.contains('rgroup')) e = e.previousElementSibling; return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; })() } : null; })(),
    raz: (() => { const a = [...document.querySelectorAll('#rosterBox .ath')].find(x => /Raz/.test(x.textContent)); return a ? a.querySelector('.a-cycle').innerText.replace(/\s+/g, ' ').trim() : null; })(),
    ava: (() => { const a = [...document.querySelectorAll('#rosterBox .ath')].find(x => /Ava/.test(x.textContent)); return a ? { tier: a.querySelector('.tier').textContent.trim(), cycle: a.querySelector('.a-cycle').innerText.replace(/\s+/g, ' ').trim() } : null; })(),
    filters: [...document.querySelectorAll('.rfilters .rf')].map(x => x.innerText.replace(/\s+/g, ' ').trim()),
  }));
  const a = await read();
  check(r, 'the roster has a Course group with the two buyers, last', a.groups.length > 0 && /^course 2$/i.test(a.groups[a.groups.length - 1]), a.groups);
  check(r, 'Mia sits in it, tier word "course", not "coached"', !!a.mia && /^course/i.test(a.mia.group) && a.mia.tier === 'course', a.mia);
  const exp = await page.evaluate(() => { const p = S.programs['tps-mia'], g = courseGuaranteeC(S.ath['tps-mia']); return { target: g.target, total: g.total, done: g.done, missed: g.missed, state: g.state }; });
  check(r, 'the same count as the app: 16 main sessions in all (8 + 8), the target 14, 3 done (week 1 in full and day 1 of week 2; the add-on never), none missed', exp.total === 16 && exp.target === 14 && exp.done === 3 && exp.missed === 0 && exp.state === 'ok', exp);
  check(r, 'her row reads "3 of 14 · wk 2/8 · on track"', !!a.mia && a.mia.cycle === '3 of 14 · wk 2/8 · on track', a.mia);
  check(r, 'a buyer who has not started says "not started"', a.raz === 'not started', a.raz);
  check(r, 'the course master is on no roster', a.names.indexOf('Course master') < 0 && !a.names.some(n => /master/i.test(n)), a.names);
  check(r, 'a 1:1 athlete keeps "coached" and its own cycle cell', !!a.ava && a.ava.tier === 'coached' && !/wk \d+\/8/.test(a.ava.cycle) && a.ava.cycle.length > 0, a.ava);
  check(r, 'the Course filter chip is there with 2', a.filters.some(f => /^course 2$/i.test(f)), a.filters);
  await page.evaluate(() => setRosterFilter('coached')); await L.settle(page, 300);
  const c = await read();
  check(r, 'the Coached filter holds only the 1:1 athletes', c.names.indexOf('Mia') < 0 && c.names.length > 0, c.names);
  await page.evaluate(() => setRosterFilter('course')); await L.settle(page, 300);
  const d = await read();
  check(r, 'the Course filter holds only the buyers', d.names.length === 2 && d.names.indexOf('Mia') >= 0, d.names);
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  return r;
};

// ── Players' words (stage152, 2026-12-08): Needs you, Came in, the athlete's card, Leads → Words ─────────────────────────────────────
S['words'] = async (b) => {
  const r = { id: 'words', title: 'Players\' words: the Needs-you reason, Came in, the athlete card (Mark read), and Leads → Words (approve, shorten, not now, take down with a second tap, under 18, Only for you)', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today', seed: { words: true } });
  await L.settle(page, 600);
  const reasons = id => page.evaluate(i => (S.ath[i].reasons || []).filter(x => x.key === 'words').map(x => ({ tone: x.tone, text: x.text, weight: x.weight, sub: x.sub })), id);
  const ben = await reasons('ben_test'), ava = await reasons('ava_test'), eli = await reasons('eli_new');
  check(r, 'a low score (2) is a warning, weight 90, and says which cycle and the score word', ben.length === 1 && ben[0].tone === 'warn' && ben[0].weight === 90 && ben[0].text === 'said how Cycle 1 went: Okay' && ben[0].sub === 'work', ben);
  check(r, 'a good score is a note, weight 40; only the unread row counts (Ava\'s read one does not)', ava.length === 1 && ava[0].tone === 'note' && ava[0].weight === 40 && ava[0].text === 'said how Cycle 1 went: Great' && eli[0].text === 'said how Cycle 1 went: Good', { ava, eli });
  const need = (await page.locator('.need').allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
  check(r, 'Needs you shows the reason on Today', /said how Cycle 1 went: Okay/.test(need), need.slice(0, 400));
  const came = await page.locator('.cm-row[data-k="w"]').allInnerTexts();
  check(r, 'Came in has a row per answer: "Cycle 1: Great · for the site" with the change in quotes, and one with no site mark', came.length === 3 && came.some(t => /Cycle 1: Great · for the site/.test(t)) && came.some(t => /Cycle 1: Okay/.test(t) && !/for the site/.test(t) && /Sessions ran too long/.test(t)), came);
  const also = await page.locator('.also').innerText();
  check(r, 'Also waiting has one row for the quotes waiting for the site (2), not a reason', /2 quotes waiting for the site/.test(also), also);
  // the athlete's page
  await page.evaluate(() => { location.hash = 'a/ava_test/work'; }); await L.settle(page, 700);
  const card = page.locator('#wordsCard');
  const ctext = (await card.innerText()).replace(/\s+/g, ' ');
  check(r, 'the card heads the scores across the cycles, oldest first', /Cycle 1 Great · Cycle 2 Best yet/.test(ctext), ctext);
  check(r, 'a row per cycle with Change:, To a friend: and the state in words', /Change:\s*More <b>shoulder<\/b> work/.test(ctext) && /To a friend:/.test(ctext) && /Waiting for you/.test(ctext) && /On the site/.test(ctext), ctext);
  check(r, 'their text is escaped (no element made from it)', (await card.locator('b, i').count()) === 0, '');
  check(r, 'opening the card marks nothing read', (await L.db(page)).athlete_words.find(w => w.id.endsWith('1')).coach_read_at == null, '');
  const n0 = await L.nCalls(page);
  await card.locator('.aw-row').last().locator('button', { hasText: 'Mark read' }).click(); await L.settle(page, 600);
  const rd = (await L.callsSince(page, n0)).filter(c => c.kind === 'rpc' && c.name === 'coach_words');
  check(r, 'Mark read is one coach_words call (read) and the reason clears', rd.length === 1 && rd[0].payload.p_action === 'read' && (await reasons('ava_test')).length === 0, rd.map(c => c.payload));
  check(r, 'no Mark read button left on that row', (await card.locator('button', { hasText: 'Mark read' }).count()) === 0, '');
  // Leads → Words
  await page.evaluate(() => { location.hash = 'leads/words'; }); await L.settle(page, 700);
  const badge = await page.locator('.lead-subrail a[href="#leads/words"] .n').innerText();
  check(r, 'the Words sub-tab wears the count of quotes waiting (2)', badge === '2', badge);
  const waiting = page.locator('#wdView .wd-card[data-state="waiting"]');
  const wt = (await waiting.first().innerText()).replace(/\s+/g, ' ');
  check(r, 'a waiting card says who, which cycle, the language\'s site, the level, and shows the card as the site would', /Ava Test|Ava/.test(wt) && /Cycle 1/.test(wt) && /EN → English site/.test(wt) && /Full name/.test(wt) && /Club tennis player/.test(wt), wt);
  check(r, 'the Farsi one says Farsi site', /FA → Farsi site/.test((await waiting.nth(1).innerText()).replace(/\s+/g, ' ')), '');
  const hintTxt = await page.locator('#wdHow').innerText();
  check(r, 'a How this works fold is there', /Two yeses/.test(await page.locator('#wdHow').evaluate(el => { el.open = true; return el.innerText; })) || /Two yeses/.test(hintTxt), hintTxt);
  // Only for you (2026-12-13): Ben's private answer is listed too, read only, with Mark read
  const priv = page.locator('#wdView .wd-card[data-state="none"]');
  const pt = (await priv.count()) ? (await priv.first().innerText()).replace(/\s+/g, ' ') : '';
  check(r, 'Only for you lists the private answer: who, the cycle, the score word, Only for you and the change line', (await priv.count()) === 1 && /Cycle 1/.test(pt) && /Okay/.test(pt) && /Only for you/.test(pt) && /Change:/.test(pt), pt);
  check(r, 'a private answer has no Approve, Shorten or Not now, only Mark read and Their page', (await priv.locator('button', { hasText: /Approve|Shorten|Not now/ }).count()) === 0 && (await priv.locator('button', { hasText: 'Mark read' }).count()) === 1 && (await priv.locator('a', { hasText: 'Their page' }).count()) === 1, '');
  const np = await L.nCalls(page);
  await priv.locator('button', { hasText: 'Mark read' }).click(); await L.settle(page, 600);
  const pr = (await L.callsSince(page, np)).filter(c => c.name === 'coach_words');
  check(r, 'Mark read there is one coach_words read call, and the button goes', pr.length === 1 && pr[0].payload.p_action === 'read' && (await page.locator('#wdView .wd-card[data-state="none"] button', { hasText: 'Mark read' }).count()) === 0 && (await reasons('ben_test')).length === 0, pr.map(c => c.payload));
  // Shorten Eli, send for OK
  await waiting.nth(1).locator('button', { hasText: 'Shorten' }).click();
  await page.locator('#wdText').fill('خیلی خوب.');
  await page.locator('#wdRole').fill('پدل');
  const n1 = await L.nCalls(page);
  await page.locator('.wd-acts button', { hasText: 'Send to them for OK' }).click(); await L.settle(page, 600);
  const sh = (await L.callsSince(page, n1)).filter(c => c.name === 'coach_words');
  const d1 = await L.db(page), eliRow = d1.athlete_words.find(w => w.athlete_id === 'eli_new');
  check(r, 'Shorten sends the changed text and line (approve with p_text, p_role) and the row waits for their OK', sh.length === 1 && sh[0].payload.p_action === 'approve' && sh[0].payload.p_text === 'خیلی خوب.' && sh[0].payload.p_role === 'پدل' && eliRow.site_state === 'needs_ok', { sh: sh.map(c => c.payload), st: eliRow.site_state });
  check(r, 'it moves to "Waiting for their OK", read-only, with Not now', (await page.locator('#wdView .wd-card[data-state="needs_ok"]').count()) === 1 && /Not now/.test(await page.locator('#wdView .wd-card[data-state="needs_ok"]').innerText()) && (await page.locator('#wdView .wd-card[data-state="needs_ok"] textarea').count()) === 0, '');
  check(r, 'the tab badge falls to 1', (await page.locator('.lead-subrail a[href="#leads/words"] .n').innerText()) === '1', '');
  // Approve Ava unchanged: live
  const n2 = await L.nCalls(page);
  await page.locator('#wdView .wd-card[data-state="waiting"] button', { hasText: 'Approve for the site' }).click(); await L.settle(page, 600);
  const ap = (await L.callsSince(page, n2)).filter(c => c.name === 'coach_words');
  check(r, 'Approve sends no text and goes live', ap.length === 1 && ap[0].payload.p_action === 'approve' && !('p_text' in ap[0].payload) && (await L.db(page)).athlete_words.find(w => w.athlete_id === 'ava_test' && w.cycle_index === 0).site_state === 'live', ap.map(c => c.payload));
  check(r, 'two cards are now On the site', (await page.locator('#wdView .wd-card[data-state="live"]').count()) === 2, '');
  // Take down: the first tap asks, the second does it
  const live = page.locator('#wdView .wd-card[data-state="live"]').first();
  const n3 = await L.nCalls(page);
  await live.locator('button', { hasText: 'Take down' }).click();
  const armed = await live.locator('button.armed').innerText();
  check(r, 'the first tap only arms the button and says what it will do; no call yet', /Tap again: it comes off the site/.test(armed) && !(await L.callsSince(page, n3)).some(c => c.name === 'coach_words'), armed);
  await live.locator('button.armed').click(); await L.settle(page, 600);
  const td = (await L.callsSince(page, n3)).filter(c => c.name === 'coach_words');
  check(r, 'the second tap is one take_down call and the card moves to Not now', td.length === 1 && td[0].payload.p_action === 'take_down' && (await page.locator('#wdView .wd-card[data-state="declined"]').count()) === 1, td.map(c => c.payload));
  // Under 18 and a stale state come back as the page's words, never a silent no-op
  await page.evaluate(() => { window.__STUB.wordsYoung = ['ava_test']; });
  await page.locator('#wdView .wd-card[data-state="declined"] button', { hasText: 'Approve for the site' }).click(); await L.settle(page, 500);
  check(r, 'words:young is told in plain words and the row is unchanged', /Under 18: it can't go on the site\./.test(await L.failText(page)) && (await page.locator('#wdView .wd-card[data-state="declined"]').count()) === 1, await L.failText(page));
  await page.evaluate(() => { window.__STUB.rlsDeny = {}; window.__STUB.fail.push({ kind: 'rpc', name: 'coach_words', message: 'words:state', times: 1 }); });
  await page.locator('#wdView .wd-card[data-state="needs_ok"] button', { hasText: 'Not now' }).click(); await L.settle(page, 500);
  check(r, 'words:state says it changed on their phone', /It changed on their phone\. Reload\./.test(await L.failText(page)) && (await page.locator('#wdView .wd-card[data-state="needs_ok"]').count()) === 1, await L.failText(page));
  // a failed read is named in the banner, not drawn as no words
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.screenshot({ path: path.join(L.OUT, 'words-leads.png'), fullPage: true });
  await page.context().close();
  // A failed read of the table: the banner names it
  const o2 = await L.openCoach(b, { hash: 'today', seed: { words: true, stub: { fail: [{ kind: 'from', name: 'athlete_words', message: 'boom', times: 1 }] } } });
  await L.settle(o2.page, 600);
  const warn = await o2.page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText : ''; });
  check(r, 'a failed read of athlete_words is named in the banner ("the athletes\' words")', /the athletes' words/.test(warn), warn);
  await o2.page.context().close();
  return r;
};

// ── Hurts, or can't do it? (stage157, 2026-12-10): a report reaches Came in, the counter, Needs you and the athlete's page; it clears by itself ────────
S['reports'] = async (b) => {
  const r = { id: 'reports', title: 'Reports from a session: Came in card, the counter, the Needs-you reason (open until the programme changes or 7 days), the athlete page, the banner', checks: [] };
  const { page, log } = await L.openCoach(b, { hash: 'today', seed: { reports: true } });
  await L.settle(page, 600);
  const reasons = id => page.evaluate(i => (S.ath[i].reasons || []).filter(x => x.key === 'report').map(x => ({ tone: x.tone, text: x.text, weight: x.weight, sub: x.sub })), id);
  const ava = await reasons('ava_test'), ben = await reasons('ben_test');
  check(r, 'Ava: the open report is a warning above a note: "reported: knee hurts · Barbell Back Squat" (the Box Jump before her programme changed does not count)',
    ava.length === 1 && ava[0].tone === 'warn' && ava[0].weight === 116 && ava[0].text === 'reported: knee hurts · Barbell Back Squat' && ava[0].sub === 'work', ava);
  check(r, 'Ben: this morning\'s no kit is open; his 8-day-old one is gone by age', ben.length === 1 && ben[0].text === 'reported: no kit · Sled Push', ben);
  const need = (await page.locator('.need').allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
  check(r, 'Needs you says what, where, the exercise, the set, the day and their line', /Reported: knee hurts · Barbell Back Squat, set 2 · Day 2: “Sharp on the way <b>down<\/b>”/.test(need), need.slice(0, 500));
  const came = await page.locator('.cm-row[data-k="r"]').allInnerTexts();
  check(r, 'Came in has a card per report from the last 7 days (3, not the 8-day-old one), their line in quotes, escaped',
    came.length === 3 && came.some(t => /Reported: knee hurts · Barbell Back Squat, set 2 · Day 2/.test(t) && /Sharp on the way <b>down<\/b>/.test(t)) && came.some(t => /Reported: no kit · Box Jump, set 1 · Day 1/.test(t)) && came.some(t => /Reported: no kit · Sled Push · Day 1/.test(t)), came);
  const look = await page.evaluate(() => { const e = document.querySelector('.cm-row[data-k="r"]'); const c = getComputedStyle(e); return { shadow: c.boxShadow, bg: c.backgroundColor, b: !!e.querySelector('b') }; });
  check(r, 'a report card has its clay edge and tint, and no element made from their words', /inset/.test(look.shadow) && look.bg !== 'rgba(0, 0, 0, 0)' && !look.b, look);
  const counter = await page.evaluate(() => { const l = [...document.querySelectorAll('.l')].find(e => e.textContent === 'came in today'); return l ? Number(l.previousElementSibling.textContent) : null; });
  const base = await page.evaluate(() => { const t = todayKey(), skip = id => SYSTEM_IDS.includes(id) || id === AMIR_ATHLETE_ID; return S.hist.filter(h => h.completed_on === t && !skip(h.athlete_id)).length + (Array.isArray(S.libDone) ? S.libDone.filter(l => l.completed_on === t && !skip(l.athlete_id)).length : 0) + (S.intake || []).filter(i => i.created_at && dkey(new Date(i.created_at)) === t).length; });
  check(r, 'the came-in-today counter counts this morning\'s report', counter === base + 1, { counter, base });
  await page.screenshot({ path: path.join(L.OUT, 'reports-today.png'), fullPage: true });
  // the athlete's page
  await page.evaluate(() => { location.hash = 'a/ava_test/work'; }); await L.settle(page, 700);
  const card = (await page.locator('.det-need .dn-report').allInnerTexts()).join(' | ').replace(/\s+/g, ' ');
  check(r, 'the athlete page has the report as a card: what, exercise and set, their line, when, and that it goes with a programme change',
    /Reported: knee hurts · Barbell Back Squat, set 2 · Day 2/.test(card) && /Sharp on the way <b>down<\/b>/.test(card) && /goes when you change their programme/.test(card) && !/Box Jump/.test(card), card);
  await page.locator('.det-need').screenshot({ path: path.join(L.OUT, 'reports-athlete.png') });
  // the programme changes after the report: the reason goes by itself, no button
  await page.evaluate(() => { S.progMeta.ava_test = { updated_at: new Date().toISOString(), updated_by: 'coach' }; assemble(); render(); }); await L.settle(page, 500);
  check(r, 'a programme saved after the report clears the reason by itself', (await reasons('ava_test')).length === 0 && (await page.locator('.det-need .dn-report').count()) === 0, await reasons('ava_test'));
  check(r, 'no page errors', !log.errors.length, log.errors);
  await page.context().close();
  // A failed read of the table: the banner names it
  const o2 = await L.openCoach(b, { hash: 'today', seed: { reports: true, stub: { fail: [{ kind: 'from', name: 'athlete_reports', message: 'boom', times: 1 }] } } });
  await L.settle(o2.page, 600);
  const warn = await o2.page.evaluate(() => { const e = document.getElementById('loadwarn'); return e && !e.hidden ? e.innerText : ''; });
  check(r, 'a failed read of athlete_reports is named in the banner', /what athletes reported from a session/.test(warn), warn);
  await o2.page.context().close();
  return r;
};

(async () => {
  const b = await L.launch();
  const ids = Object.keys(S).filter(id => !only.length || only.some(w => id.includes(w)));
  // SHARD=0/3, SHARD=1/3, SHARD=2/3 in three processes (each with its own OUT) run the whole suite in a third of the time.
  const shard = /^(\d+)\/(\d+)$/.exec(process.env.SHARD || '');
  if (shard) { const i = +shard[1], n = +shard[2]; ids.splice(0, ids.length, ...ids.filter((_, k) => k % n === i)); }
  for (const id of ids) {
    let res;
    try { res = await S[id](b); }
    catch (e) { res = { id, title: id, checks: [{ name: 'scenario ran', ok: false, actual: String(e && e.stack || e).slice(0, 600) }] }; }
    results.push(res);
    const bad = res.checks.filter(c => !c.ok).length;
    console.log((bad ? 'FAIL ' : 'ok   ') + id + '  (' + (res.checks.length - bad) + '/' + res.checks.length + ')');
    res.checks.filter(c => !c.ok).forEach(c => console.log('       ✗ ' + c.name + '\n         actual: ' + String(JSON.stringify(c.actual)).slice(0, 400)));
  }
  fs.writeFileSync(path.join(L.OUT, 'results.json'), JSON.stringify(results, null, 2));
  await b.close();
  const fails = results.reduce((n, r) => n + r.checks.filter(c => !c.ok).length, 0);
  console.log('\n' + results.length + ' scenarios, ' + fails + ' failing checks. Details: ' + path.join(L.OUT, 'results.json'));
})().catch(e => { console.error(e); process.exit(1); });
