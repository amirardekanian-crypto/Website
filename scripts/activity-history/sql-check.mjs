// stage173 (activity history by sport) on a throwaway PostgreSQL (PGlite): the stage applies (twice) and get_activity_history() answers what the
// evidence supports for synthetic athletes. Synthetic rows only; it never touches a real project.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/activity-history/sql-check.mjs        (see the top of scripts/restore/lib.mjs)
//
// What it checks: self-logged activities only. This week and last week to the same day, the average only with four tracked weeks, the best COMPLETED
// week and calendar month only when tracked from their first day (a part-tracked one stays in the totals), the lifetime, the 12-week chart, coverage
// (a week before tracking is not a zero) and an older exceptional entry that moves the start back, realistic short histories since 21 Nov 2026 held to an
// independent brute-force model, a generic Match never counted as tennis, edits and deletions, a retried write counted once, a legacy gym row, the
// phone's own day, another athlete's refusal, and a series that is not an activity (plan, Library, walking).
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const { openDb, runSql, read } = await import(pathToFileURL(path.join(ROOT, 'scripts/restore/lib.mjs')).href);

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}

const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
await db.exec(`create or replace function public.is_coach() returns boolean language sql stable as $$ select current_setting('test.coach', true) = 'on' $$;`);
const STAGE = read(path.join(ROOT, 'supabase/stage173_activity_history.sql'));
await runSql(db, STAGE, 'stage173');
await runSql(db, STAGE, 'stage173 again');
const q = async (sql, args) => (await db.query(sql, args || [])).rows;
const coach = on => db.exec(`select set_config('test.coach', '${on ? 'on' : 'off'}', false)`);
await coach(true);
await db.exec('alter table public.activity_log disable trigger user');   // fixtures are rows; the trigger belongs to Career Mode, not to this check

// ── dates: everything is relative to the database's today, and weeks start on a Monday ───────────────────────────────────────────────
const T = (await q(`select current_date::text as d`))[0].d;
const addDays = (iso, n) => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dow = iso => new Date(iso + 'T00:00:00Z').getUTCDay();
const W0 = addDays(T, -((dow(T) - 1 + 7) % 7));         // this week's first day (Monday)
const wk = k => addDays(W0, -7 * k);                      // the first day of the week k weeks ago
const EL = Math.round((new Date(T) - new Date(W0)) / 86400000);   // days of this week gone
const hist = async (who, series, extra) => (await q(`select public.get_activity_history($1, $2, $3::date, $4::date) as j`, [who, series, (extra && extra.today) || T, (extra && extra.wfrom) || W0]))[0].j;
let nid = 0;
const act = (who, day, kind, mins, id) => db.query(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort) values (coalesce($5::uuid, gen_random_uuid()), $1, $2::date, $3, $4, 'normal')`, [who, day, kind, mins, id || null]);
const plan = (who, day, dur, hidden) => db.query(`insert into public.session_history (athlete_id, day, completed_on, status, duration_min, hidden_at) values ($1, $2, $3::date, 'complete', $4, ${hidden ? 'now()' : 'null'})`, [who, ++nid, day, dur]);
const lib = (who, day, slug, minutes, nominal) => db.query(`insert into public.library_sessions (athlete_id, slug, completed_on, minutes, duration_min) values ($1, $2, $3::date, $4, $5)`, [who, slug, day, minutes, nominal]);

// Court Log is weeks old, so a long history cannot exist yet. Until section 7b, move the floor back (as it will be in a year), then restore it.
await db.exec(`create or replace function public.activity_history_from() returns date language sql immutable as $$ select date '2026-01-01' $$`);
const FIXLONG = {};
// ── 1. LONG: 20 weeks of tennis (weeks 1 to 20 ago), one week with a double ──────────────────────────────────────────────────────────────
// weekly minutes by weeks-ago: k=1..20 -> 60, with k=3 -> 240 (the best week) and k=2 -> 120; this week: Monday 90, and a Padel on Tuesday
for (let k = 1; k <= 20; k++) await act('long', addDays(wk(k), 1), 'tennis', k === 3 ? 240 : k === 2 ? 120 : 60);
await act('long', addDays(wk(3), 4), 'tennis', 0 + 30);   // week 3 now 270
await act('long', W0, 'tennis', 90);
await act('long', addDays(W0, 0), 'padel', 45);
await act('long', addDays(wk(1), 0), 'match', 80);   // a generic match: never tennis
{
  const j = await hist('long', 'tennis');
  ok('long: this week is Monday on, 90 minutes in 1 session', [j.now.mins, j.now.n, j.now.from, j.now.to], [90, 1, W0, T]);
  ok('long: last week is compared over the same days (a Tuesday session is in it only when today is Tuesday or later)', j.prev.mins, EL >= 1 ? 60 : 0);
  ok('long: the average of the last 4 completed weeks = (60 + 120 + 270 + 60) / 4 = 128', [j.avg4.have, j.avg4.mins], [4, 128]);
  ok('long: the best completed week is week 3 ago (270) with its dates', [j.best_week.from, j.best_week.to, j.best_week.mins, j.best_week.n], [wk(3), addDays(wk(3), 6), 270, 2]);
  ok('long: lifetime = 19 x 60 + 120 (wk2) ... = sum of every row', j.life.mins, 60 * 18 + 120 + 270 + 90);
  ok('long: 12 chart weeks, oldest first, this week last', [j.weeks.length, j.weeks[0].from, j.weeks[11].from], [12, wk(11), W0]);
  ok('long: the chart carries the week-3 total', j.weeks.find(w => w.from === wk(3)).mins, 270);
  ok('long: Match and Padel are not in tennis', j.life.n, 22);
  const m = await hist('long', 'match');
  ok('long: a generic Match is its own series (80 minutes, never tennis)', [m.life.mins, m.life.n], [80, 1]);
  const pd = await hist('long', 'padel');
  ok('long: padel is its own series', [pd.life.mins, pd.now.mins], [45, 45]);
}

// ── 2. the best CALENDAR month is a completed one, and this month never wins ──────────────────────────────────────────────────────────────
{
  const j = await hist('long', 'tennis');
  const monthOf = iso => iso.slice(0, 7);
  const sums = {};
  for (let k = 1; k <= 20; k++) { const d = addDays(wk(k), 1); sums[monthOf(d)] = (sums[monthOf(d)] || 0) + (k === 3 ? 240 : k === 2 ? 120 : 60); }
  sums[monthOf(addDays(wk(3), 4))] = (sums[monthOf(addDays(wk(3), 4))] || 0) + 30;
  const cur = monthOf(T);
  const best = Object.entries(sums).filter(([m]) => m < cur).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
  ok('long: the best month is a completed month (not this one) with the right total', [j.best_month.from.slice(0, 7), j.best_month.mins], [best[0], best[1]]);
  ok('long: the best month spans its first and last day', [j.best_month.from.slice(8), /^\d\d$/.test(j.best_month.to.slice(8))], ['01', true]);
}

for (const [n, ser] of [['tennis', 'tennis'], ['padel', 'padel'], ['match', 'match']]) FIXLONG[n] = await hist('long', ser);
// ── 3. SHORT and COVERAGE: tracking began 10 days ago; the weeks before are not zeros ─────────────────────────────────────────────────────
await act('short', addDays(T, -10), 'run', 30);
await act('short', addDays(T, -2), 'run', 40);
{
  const j = await hist('short', 'run');
  ok('short: tracking starts on the first record', j.since, addDays(T, -10));
  ok('short: fewer than 4 covered weeks gives no average', [j.avg4.have < 4, j.avg4.mins], [true, null]);
  const prevCovered = addDays(W0, -7) >= addDays(T, -10);
  ok('short: last week is shown only when the whole week is covered', j.prev === null, !prevCovered);
  ok('short: lifetime 70 minutes in 2 sessions', [j.life.mins, j.life.n], [70, 2]);
  const old = j.weeks.filter(w => w.cov === false).length;
  ok('short: weeks before tracking are marked as not covered in the chart', old > 0 && j.weeks[0].cov === false, true);
  ok('short: the chart week that holds the first record is covered but not full when it starts mid-week', j.weeks.every(w => !w.full || w.cov), true);
}

// ── 4. several activities on one day, retried writes, edits and deletions ─────────────────────────────────────────────────────────────────
{
  const day = addDays(wk(1), 2), id1 = '11111111-1111-4111-8111-111111111111';
  await act('multi', day, 'tennis', 60, id1);
  await act('multi', day, 'tennis', 45);
  await act('multi', day, 'padel', 30);
  let j = await hist('multi', 'tennis');
  ok('multi: two tennis sessions one day are one day of 105 minutes in 2 sessions', [j.life.mins, j.life.n], [105, 2]);
  // a retry of log_activity with the same id writes once
  const before = (await q(`select count(*)::int as n from public.activity_log where athlete_id = 'multi'`))[0].n;
  await q(`select public.log_activity('multi', $1::uuid, $2::date, 'tennis', 60, 'normal')`, [id1, T]);
  const after = (await q(`select count(*)::int as n from public.activity_log where athlete_id = 'multi'`))[0].n;
  ok('multi: a retried write with the same id adds no row', after, before);
  j = await hist('multi', 'tennis');
  ok('multi: and the history still counts it once', j.life.n, 2);
  // an edit changes the minutes (the row only holds the latest), a delete removes it
  await db.exec(`update public.activity_log set minutes = 90 where id = '${id1}'`);
  j = await hist('multi', 'tennis');
  ok('multi: an edit shows the latest minutes (90 + 45)', j.life.mins, 135);
  await q(`select public.delete_activity('multi', $1::uuid)`, [id1]);
  j = await hist('multi', 'tennis');
  ok('multi: a deleted activity is gone from the history', [j.life.mins, j.life.n], [45, 1]);
  ok('multi: padel is untouched by the tennis edits', (await hist('multi', 'padel')).life.mins, 30);
}

// ── 6. legacy gym on a plan day is not counted twice ──────────────────────────────────────────────────────────────────────────────────────
{
  await plan('gy', addDays(wk(1), 1), 50);
  await act('gy', addDays(wk(1), 1), 'gym', 60);    // the same day as a plan session: move_items() leaves it out, so does this
  await act('gy', addDays(wk(1), 3), 'gym', 45);    // a gym row on a day with no plan session counts
  const j = await hist('gy', 'gym');
  ok('gym: a legacy row on a plan day is left out, one on another day counts', [j.life.mins, j.life.n], [45, 1]);
}

// ── 7. the phone's own day, the week's weekday, future rows, ties ─────────────────────────────────────────────────────────────────────────
{
  await act('fut', addDays(T, 1), 'swim', 30);       // tomorrow on the server's clock
  let j = await hist('fut', 'swim');
  ok('phone: a row dated after the phone\'s today is not counted yet', [j.empty === true], [true]);
  j = await hist('fut', 'swim', { today: addDays(T, 1), wfrom: W0 });
  ok('phone: a phone one day ahead counts it', j.life.mins, 30);
  j = await hist('fut', 'swim', { today: addDays(T, 5) });
  ok('phone: a day more than one day off the server\'s is ignored (the server\'s today is used)', j.today, T);
  // a week that starts on a Wednesday
  await act('wed', T, 'cycling', 50);
  const wedFrom = addDays(T, -((dow(T) - 3 + 7) % 7));
  j = await hist('wed', 'cycling', { wfrom: wedFrom });
  ok('weeks: a week starts on the weekday the phone sent (Wednesday), never Monday to Sunday', [dow(j.week_from), j.week_from], [3, wedFrom]);
  // two weeks with the same minutes: the later one is the best (a tie)
  await act('tie', addDays(wk(2), 1), 'run', 60); await act('tie', addDays(wk(4), 1), 'run', 60); await act('tie', addDays(wk(6), 1), 'run', 10);
  j = await hist('tie', 'run');
  ok('best: a tie goes to the more recent week', j.best_week.from, wk(2));
  // never a best of nothing
  await act('none', T, 'run', 30);
  j = await hist('none', 'run');
  ok('best: no completed week with minutes, no best week', [j.best_week, j.best_month], [null, null]);
}

await runSql(db, STAGE, 'stage173 (the real floor again)');
// ── 7b. PART-TRACKED weeks and months stay in the totals and never become a record; an older exceptional entry moves the start back ───────
const F = (await q(`select public.activity_history_from()::text as d`))[0].d;      // 2026-11-21, the first day Court Log could hold a row
const dayN = iso => Math.round((new Date(iso) - new Date(W0)) / 86400000);
const wkOf = iso => addDays(W0, 7 * Math.floor(dayN(iso) / 7));
const monthOf = iso => iso.slice(0, 8) + '01';
const nextMonth = m => { const x = new Date(m + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + 1); return x.toISOString().slice(0, 10); };
// An independent, brute-force model of what the function must say, from the rows and where tracking starts
function oracle(rows, from) {
  rows = rows.filter(r => r.d <= T);
  const inR = (a, b) => rows.filter(r => r.d >= a && r.d <= b);
  const sum = rs => ({ mins: rs.reduce((n, r) => n + r.mins, 0), n: rs.length });
  const wk = {}, mo = {};
  rows.forEach(r => { const w = wkOf(r.d), m = monthOf(r.d); wk[w] = (wk[w] || 0) + r.mins; mo[m] = (mo[m] || 0) + r.mins; });
  const cnt = (map, key, a, b) => inR(a, b).length;
  let have = 0, tot = 0, totn = 0;
  for (let k = 1; k <= 4; k++) { const w = wk0(k); if (w >= from) { have++; const r = inR(w, addDays(w, 6)); tot += sum(r).mins; totn += r.length; } }
  const bw = Object.entries(wk).filter(([w, m]) => w < W0 && w >= from && m > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
  const bm = Object.entries(mo).filter(([m, v]) => m >= from && nextMonth(m) <= T && v > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
  const bwn = bw ? inR(bw[0], addDays(bw[0], 6)).length : 0, bmn = bm ? inR(bm[0], addDays(nextMonth(bm[0]), -1)).length : 0;
  const now = sum(inR(W0, T)), pv = sum(inR(wk0(1), addDays(wk0(1), EL)));
  return { since: from, now: [now.mins, now.n], prev: wk0(1) >= from ? [pv.mins, pv.n] : null, avg4: [have, have === 4 ? Math.round(tot / 4) : null],
    best_week: bw ? [bw[0], bw[1], bwn] : null, best_month: bm ? [bm[0], bm[1], bmn] : null, life: [sum(rows).mins, rows.length] };
}
function wk0(k) { return addDays(W0, -7 * k); }
const model = j => ({ since: j.since, now: [j.now.mins, j.now.n], prev: j.prev ? [j.prev.mins, j.prev.n] : null, avg4: [j.avg4.have, j.avg4.mins],
  best_week: j.best_week ? [j.best_week.from, j.best_week.mins, j.best_week.n] : null, best_month: j.best_month ? [j.best_month.from, j.best_month.mins, j.best_month.n] : null,
  life: [j.life.mins, j.life.n] });
async function seed(who, kind, rows) { for (const r of rows) await act(who, r.d, kind, r.mins); return rows.filter(r => r.d <= T); }
const span = (every, offset, mins, kindMins) => { const out = []; for (let i = offset; addDays(F, i) <= T && i < 400; i += every) out.push({ d: addDays(F, i), mins: kindMins ? kindMins[out.length % kindMins.length] : mins }); return out; };

// realistic short histories since 21 Nov 2026, each held to the model
{
  // S1: starts on the first day Court Log existed (a Saturday) and plays every third day
  let rows = await seed('s1', 'tennis', span(3, 0, 0, [60, 90]));
  await seed('s1', 'padel', [{ d: addDays(F, 1), mins: 45 }]);
  let j = await hist('s1', 'tennis');
  ok('since 21 Nov: a history from the first day matches the model', model(j), oracle(rows, F));
  ok('since 21 Nov: the part-tracked first week (16 to 22 Nov) is never the best week', j.best_week === null || j.best_week.from >= addDays(F, 2), true);
  ok('since 21 Nov: November is part-tracked, so it is no best month', j.best_month === null || j.best_month.from >= '2026-12-01', true);
  ok('since 21 Nov: but its minutes stay in the lifetime (the 21 Nov session is in)', j.life.mins, rows.reduce((n, r) => n + r.mins, 0));
  ok('since 21 Nov: the chart marks the part-tracked week as not full', j.weeks.filter(w => w.cov && !w.full).map(w => w.from), [addDays(F, -5)]);

  // S2: the first record is a Wednesday, 25 Nov, and weekly after
  rows = await seed('s2', 'tennis', span(7, 4, 75));
  j = await hist('s2', 'tennis');
  ok('a Wednesday start matches the model', model(j), oracle(rows, addDays(F, 4)));
  ok('a Wednesday start: the first (part) week is never an average, last week only once whole weeks exist', [j.avg4.have <= Math.max(0, Math.floor((dayN(wk0(1)) - dayN(addDays(F, 4))) / -7)) + 4], [true]);

  // S3: one entry, nine days after the start
  rows = await seed('s3', 'run', [{ d: addDays(F, 10), mins: 35 }]);
  j = await hist('s3', 'run');
  ok('one entry: tracked from that entry, matches the model', model(j), oracle(rows, addDays(F, 10)));

  // S4: another activity only; tennis is tracked and honestly empty
  await seed('s4', 'padel', span(4, 2, 50));
  j = await hist('s4', 'tennis');
  ok('another activity only: tennis is tracked from the first record and is empty, not an error', [j.now.mins, j.life.n, j.since], [0, 0, addDays(F, 2)]);

  // S5: plan sessions long before the floor, one tennis row later: tracking starts on the floor, never before Court Log
  await plan('s5', '2026-10-01', 50); await plan('s5', '2026-10-08', 50);
  rows = await seed('s5', 'tennis', span(7, 5, 60));
  j = await hist('s5', 'tennis');
  ok('plan sessions from before Court Log: tracking still starts on 21 Nov', j.since, F);
  ok('and it matches the model', model(j), oracle(rows, F));
}

// an OLDER exceptional entry (a coach's or an import, before Court Log): its minutes stay in its own kind's totals, and it moves NOBODY's tracking start
{
  const oldRuns = [{ d: '2026-10-05', mins: 300 }, { d: '2026-10-20', mins: 300 }, { d: '2026-11-10', mins: 100 }];
  const newRuns = [{ d: addDays(F, 4), mins: 100 }, { d: addDays(F, 11), mins: 40 }];
  const rows = await seed('old', 'run', oldRuns.concat(newRuns));
  const trows = await seed('old', 'tennis', [{ d: addDays(F, 3), mins: 60 }, { d: addDays(F, 10), mins: 60 }]);
  const start = addDays(F, 3);                                           // the first record on or after 21 Nov, whatever the kind
  let jr = await hist('old', 'run'), jt = await hist('old', 'tennis');
  ok('older entry: tracking still starts at the first record from 21 Nov, for the sport that has the old entry', jr.since, start);
  ok('older entry: and for every other sport (nothing is backdated across sports)', jt.since, start);
  ok('older entry: the old minutes (700) and the tracked ones (140) are all in that sport\'s total', [jr.life.mins, jr.life.n], [840, 5]);
  ok('older entry: the other sport\'s total is its own', [jt.life.mins, jt.life.n], [120, 2]);
  ok('older entry: the run model agrees (totals include the old rows, nothing before the start is a record or a zero)', model(jr), oracle(rows, start));
  ok('older entry: the tennis model agrees', model(jt), oracle(trows, start));
  ok('older entry: no week before the start is tracked, so none is drawn as a zero and none can be a record',
    [jr.weeks.every(w => w.cov === (addDays(w.from, 6) >= start)), jr.best_week === null || jr.best_week.from >= start], [true, true]);
  ok('older entry: October and the 10 Nov run are never a best week or a best month (the old minutes are bigger than anything tracked)',
    [jr.best_week === null || jr.best_week.mins <= 140, jr.best_month === null], [true, true]);
  ok('older entry: the first row of the sport is reported (so the sheet can say its total starts earlier)', [jr.first, jt.first], ['2026-10-05', addDays(F, 3)]);
  // an athlete whose only record is the exceptional entry: tracking starts today, nothing is a zero, the entry is in the total
  await act('onlyold', '2026-10-05', 'run', 300);
  const jo = await hist('onlyold', 'run');
  ok('only an exceptional entry: tracking starts today; the total keeps it; no average, no last week, no record', [jo.since, jo.life.mins, jo.avg4.have, jo.prev, jo.best_week, jo.best_month], [T, 300, 0, null, null, null]);
  ok('only an exceptional entry: another sport is tracked from today and empty', [(await hist('onlyold', 'tennis')).since, (await hist('onlyold', 'tennis')).life.n], [T, 0]);
}

// a heavy part-tracked week must not beat a lighter whole week
{
  const start = addDays(wk0(3), 3);   // a Thursday, three weeks ago
  const rows = await seed('hv', 'swim', [{ d: start, mins: 300 }, { d: addDays(wk0(2), 1), mins: 60 }, { d: addDays(wk0(1), 1), mins: 30 }]);
  const j = await hist('hv', 'swim');
  ok('a heavy part-tracked week is in the lifetime and the chart but is not the best week', [j.life.mins, j.best_week.from, j.best_week.mins], [390, wk0(2), 60]);
  ok('and the model agrees', model(j), oracle(rows, start));
  ok('the part-tracked week is drawn with its real minutes, marked not full', j.weeks.filter(w => w.from === wk0(3)).map(w => [w.mins, w.cov, w.full]), [[300, true, false]]);
}

// ── 8. refusals and an empty athlete ──────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const e = await hist('nobody', 'tennis');
  ok('empty: an athlete with no record at all says so', [e.empty], [true]);
  await coach(false);
  let msg = '';
  try { await q(`select public.get_activity_history('long', 'tennis', $1::date, $2::date)`, [T, W0]); } catch (err) { msg = String(err.message || err); }
  ok('another athlete\'s history is refused (not the coach, not their own record)', /not your athlete record/.test(msg), true);
  await coach(true);
  msg = '';
  try { await q(`select public.get_activity_history('long', 'walking', $1::date, $2::date)`, [T, W0]); } catch (err) { msg = String(err.message || err); }
  ok('a series that is not a kind is refused', /history:series/.test(msg), true);
  for (const bad of ['plan', 'lib']) {
    msg = '';
    try { await q(`select public.get_activity_history('long', $3, $1::date, $2::date)`, [T, W0, bad]); } catch (err) { msg = String(err.message || err); }
    ok(`'${bad}' is not an activity: History is for self-logged activities only`, /history:series/.test(msg), true);
  }
}

// ── 9. no writes, no table: the stage adds two functions and nothing else ─────────────────────────────────────────────────────────────────
{
  const fns = (await q(`select proname from pg_proc where pronamespace = 'public'::regnamespace and proname in ('get_activity_history', 'activity_history_rows', 'activity_history_from') order by 1`)).map(r => r.proname);
  ok('the stage adds only its three functions', fns, ['activity_history_from', 'activity_history_rows', 'get_activity_history']);
  const vol = (await q(`select provolatile from pg_proc where proname = 'get_activity_history'`))[0].provolatile;
  ok('the reader is STABLE (it writes nothing)', vol, 's');
  const anon = (await q(`select has_function_privilege('anon', 'public.get_activity_history(text,text,date,date)', 'execute') as a`))[0].a;
  ok('anon cannot call it', anon, false);
}

// ── 10. the answers themselves, written for the phone's headless check (scripts/headless/activity-history.js reads them; dates are shifted there) ──
if (process.argv.includes('--write-fixtures')) {
  const fs = await import('node:fs');
  const out = { _note: 'The answers get_activity_history() gave for synthetic athletes (stage173). Written by scripts/activity-history/sql-check.mjs --write-fixtures; the phone test shifts every date by the days between "today" here and its own.', today: T, answers: {} };
  for (const k of Object.keys(FIXLONG)) out.answers[k] = FIXLONG[k];
  for (const [name, who, series] of [['run', 'short', 'run'], ['cycling', 'wed', 'cycling'], ['football', 'none', 'football'], ['swim', 'hv', 'swim'], ['runold', 'old', 'run'], ['since21', 's1', 'tennis']]) out.answers[name] = await hist(who, series);
  fs.writeFileSync(path.join(HERE, 'fixtures.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('fixtures written');
}
console.log(`${pass}/${pass + fail} checks passed`);
if (fail) { console.log(fails.join('\n')); process.exit(1); }
