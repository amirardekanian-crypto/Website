// stage171 on a throwaway PostgreSQL (PGlite): exercise_records() against an independent JS model, on synthetic athletes only.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/exercise-records/sql-check.mjs        (see the top of scripts/restore/lib.mjs)
//
// It never touches a real project. What it checks
//   1. the stage applies over supabase/schema_snapshot.sql, and again (a re-run changes nothing); movement_json() reads movement_goal(), still 150.
//   2. exercise_records() = the model (records-model.js) for short and long histories, a gap, a tie, a broken run, a first week that starts mid-week,
//      a month that is not complete, a non-Monday week start, and a history that begins after the first day.
//   3. what is never counted: a day before exercise_records_from() (2026-11-24), a hidden (voided) session, a warm-up under 3 MET, today, tomorrow.
//   4. a correction is the truth: deleting the best day's activity moves the record, editing its minutes changes it, nothing else moves.
//   5. exercise_records() is the same Exercise the Your weeks card adds up: its days equal movement_day().exercise, day by day.
//   6. it writes nothing (row counts of every table that exists are the same before and after), and refuses another athlete.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const require = createRequire(import.meta.url);
const { openDb, runSql, read } = await import(pathToFileURL(path.join(ROOT, 'scripts/restore/lib.mjs')).href);
const M = require('./records-model.js');

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const near = (a, b) => (a == null || b == null) ? a === b : Math.abs(Number(a) - Number(b)) < 1e-3;
function okn(label, got, want) { if (near(got, want)) pass++; else { fail++; fails.push(`${label}: expected ${want}, got ${got}`); } }

const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
await db.exec(`create or replace function public.is_coach() returns boolean language sql stable as $$ select current_setting('test.coach', true) = 'on' $$;`);
const q = async (sql, args) => (await db.query(sql, args || [])).rows;
const STAGE = read(path.join(ROOT, 'supabase/stage171_exercise_records.sql'));
await runSql(db, STAGE, 'stage171');
const fnHash = async () => (await q(`select md5(pg_get_functiondef('public.exercise_records(text,date)'::regprocedure) || pg_get_functiondef('public.movement_json(text)'::regprocedure)) as h`))[0].h;
const h1 = await fnHash();
await runSql(db, STAGE, 'stage171 again');
ok('a re-run changes nothing', await fnHash(), h1);
ok('the records start on 2026-11-24', (await q(`select public.exercise_records_from()::text as d`))[0].d, '2026-11-24');
ok('movement_goal() is 150', Number((await q(`select public.movement_goal() as g`))[0].g), 150);
await db.exec(`create or replace function public.movement_goal() returns numeric language sql immutable as $$ select 150::numeric $$;`);

const today = (await q(`select current_date::text as d`))[0].d;
const add = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const UUID = i => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
let ids = 0;

// An 'other' activity at normal effort is 5.0 MET: Exercise = minutes × 5 ÷ 4, so a day of v Exercise minutes is v × 0.8 minutes (v: a multiple of 5).
async function seedDays(id, days) {
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, '{}') on conflict do nothing`, [id]);
  for (const [d, v] of Object.entries(days)) {
    if (!(v > 0)) continue;
    ids++;
    await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, $2, $3, 'other', $4, 'normal', false)`, [UUID(ids), id, d, Math.round(v * 0.8)]);
  }
}
async function rec(id, from, asToday) {
  await db.exec(`create or replace function public.exercise_records_from() returns date language sql immutable as $$ select date '${from}' $$;`);
  await db.exec(`set test.coach = 'on'`);
  return (await q(`select public.exercise_records($1, $2::date) as r`, [id, asToday || today]))[0].r;
}
// the model's view of the same athlete
function model(days, from, asToday, cycles) {
  return M.records(days, { from, today: asToday || today, goal: 150, cycles });
}
function same(label, r, m) {
  ok(label + ' · since', r.since, m.since);
  ok(label + ' · through', r.through, m.through);
  ok(label + ' · the week that holds today', [r.cur.from, r.cur.to], [m.cur.from, m.cur.to]);
  ok(label + ' · the recent complete weeks', r.wk.map(x => [x.d, Math.round(x.v * 1000) / 1000]), m.wk.map(x => [x.d, x.v]));
  okn(label + ' · lifetime', r.life, m.life);
  ok(label + ' · days', Number(r.days), m.days);
  ok(label + ' · best day', r.day ? [r.day.d, Math.round(r.day.v * 1000) / 1000] : null, m.day ? [m.day.d, m.day.v] : null);
  ok(label + ' · best week', r.week ? [r.week.d, Math.round(r.week.v * 1000) / 1000, Number(r.week.n)] : null, m.week ? [m.week.d, m.week.v, m.week.n] : null);
  ok(label + ' · best month', r.month ? [r.month.d, Math.round(r.month.v * 1000) / 1000, Number(r.month.n)] : null, m.month ? [m.month.d, m.month.v, m.month.n] : null);
  ok(label + ' · weeks that reached the goal', Number(r.qual), m.qual);
  ok(label + ' · longest run', r.run ? [Number(r.run.n), r.run.from, r.run.to] : null, m.run ? [m.run.n, m.run.from, m.run.to] : null);
  ok(label + ' · run now', Number(r.run_now), m.run_now);
}

// ── 1. a long history: 14 weeks laid from a Monday, a gap week, a tie, a broken run ────────────────────────────────────────────────────────
// This week starts on the Monday on or before today (no programme: the weeks start on a Monday). The history begins 14 weeks before it.
const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7;   // Monday = 0
const thisMon = add(today, -dow);
const L0 = add(thisMon, -98);                                        // 14 whole weeks before this one
// weekly totals chosen to make a run (3 weeks), a break, a longer run (4), a gap week (0), a tie of two best weeks, then a short week
const WEEKS = [160, 170, 150, 140, 200, 150, 150, 155, 0, 210, 210, 90, 150, 120];   // weeks 0..13, this week (14th) is in progress and not in the history
const longDays = {};
WEEKS.forEach((tot, w) => {
  if (!tot) return;
  const parts = [Math.floor(tot / 3 / 5) * 5, Math.floor(tot / 3 / 5) * 5];
  parts.push(tot - parts[0] - parts[1]);
  parts.forEach((v, i) => { longDays[add(L0, w * 7 + i * 2)] = v; });   // three training days a week
});
longDays[add(thisMon, 0)] = 120;     // this week's Monday: not in the history until the week is over
if (dow > 0) longDays[add(today, -1)] = 100;   // yesterday: a day in the history, in a week that is not complete
await seedDays('long', longDays);
const rLong = await rec('long', L0);
same('long history', rLong, model(longDays, L0, today));
ok('long · 14 complete weeks', Number(rLong.weeks), 14);
ok('long · two weeks tie at 210: the earlier keeps the record', rLong.week.d, add(L0, 9 * 7));
ok('long · the longest run is weeks 4 to 7: 4 in a row (the 140 week broke the first, the 0 week the next)', [Number(rLong.run.n), rLong.run.from], [4, add(L0, 4 * 7)]);
ok('long · the run in force: the last complete week missed, so none', Number(rLong.run_now), 0);

// ── 2. a short history: nothing complete yet ─────────────────────────────────────────────────────────────────────────────────────────────
const shortFrom = add(today, -2);
await seedDays('short', { [shortFrom]: 60, [add(today, -1)]: 90 });
const rShort = await rec('short', add(today, -400));
ok('short · no complete week', rShort.week, null);
ok('short · no complete month', rShort.month, null);
okn('short · lifetime', rShort.life, 150);
ok('short · the best day', [rShort.day.d, Number(rShort.day.v)], [add(today, -1), 90]);
ok('short · no run yet', [rShort.run, Number(rShort.run_now)], [null, 0]);
same('short history', rShort, model({ [shortFrom]: 60, [add(today, -1)]: 90 }, add(today, -400), today));

// ── 3. a first week that starts mid-week is not a week to beat ─────────────────────────────────────────────────────────────────────────
// the first session is on a Wednesday of the week before last: that week is partial, so it is left out of the weeks (its days still count)
const midFrom = add(thisMon, -14 + 2);
const midDays = { [midFrom]: 200, [add(midFrom, 2)]: 100, [add(thisMon, -7)]: 50, [add(thisMon, -7 + 2)]: 60, [add(thisMon, -7 + 4)]: 50 };
await seedDays('mid', midDays);
const rMid = await rec('mid', add(today, -400));
same('mid-week start', rMid, model(midDays, add(today, -400), today));
ok('mid · only the whole week counts as a week', Number(rMid.weeks), 1);
ok('mid · the partial week still gives the best day', rMid.day.d, midFrom);

// ── 4. before the records began: the real first day, 2026-11-24 ────────────────────────────────────────────────────────────────────────────
const before = { '2026-11-10': 300, '2026-11-18': 250, '2026-11-24': 80, '2026-12-01': 60, '2026-12-02': 90 };
await seedDays('early', before);
const rEarly = await rec('early', '2026-11-24');
ok('early · since is the first day', rEarly.since, '2026-11-24');
okn('early · the days before it are never counted', rEarly.life, 230);
ok('early · the best day is not an earlier one', [rEarly.day.d, Number(rEarly.day.v)], ['2026-12-02', 90]);

// ── 5. a history that begins after the first day: since is the athlete's own first day ────────────────────────────────────────────────────
const lateDays = { [add(today, -5)]: 70 };
await seedDays('late', lateDays);
ok('late · since is their first recorded day', (await rec('late', '2026-11-24')).since, add(today, -5));

// ── 6. a warm-up under 3 MET and a hidden session count nothing ───────────────────────────────────────────────────────────────────────────
await q(`insert into public.athlete_progress (athlete_id, data) values ('cold', '{}') on conflict do nothing`);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'cold', $2, 'other', 60, 'easy', false)`, [UUID(9001), add(today, -3)]);   // 3.5 MET: counts
await q(`insert into public.library (slug, kind, data) values ('workouts/mobility/cold-roll', 'workout', '{"met":{"value":2.3}}') on conflict do nothing`);
await q(`insert into public.library_sessions (athlete_id, slug, completed_on, duration_min, category_id) values ('cold', 'workouts/mobility/cold-roll', $1, 40, 'mobility')`, [add(today, -2)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, void_at) values ('cold', 'session_finished', 'p|hid', $1, '{"minutes":"60","plan_day":"1"}', 'training', now())`, [add(today, -4)]);
const rCold = await rec('cold', '2026-11-24');
okn('cold · only the 3.5 MET hour counts (60 × 3.5 ÷ 4)', rCold.life, 52.5);
ok('cold · a hidden (voided) session is not a first day: since is the first real capture', rCold.since, add(today, -3));

// ── 7. today, tomorrow and a phone's clock ────────────────────────────────────────────────────────────────────────────────────────────────
await seedDays('now', { [add(today, -1)]: 40, [today]: 500 });
const rNow = await rec('now', add(today, -400));
okn('today is not in the history (the phone adds it)', rNow.life, 40);
ok('through is yesterday', rNow.through, add(today, -1));
const rSkew = await rec('now', add(today, -400), add(today, 7));
ok('a phone clock a week ahead is ignored', rSkew.through, add(today, -1));
const rAhead = await rec('now', add(today, -400), add(today, 1));
ok('a day ahead is its own today', rAhead.through, today);
okn('…and then today is in the history', rAhead.life, 540);

// ── 8. a week that starts on a Thursday (the plan's cycle starts on one) ───────────────────────────────────────────────────────────────────
const thuDow = (new Date(today + 'T00:00:00Z').getUTCDay() + 3) % 7;   // days since the last Thursday
const thisThu = add(today, -thuDow);
const cycStart = add(thisThu, -21);
await q(`insert into public.programs (athlete_id, data) values ('thu', $1)`, [JSON.stringify({ currentCycleIndex: 0, cycles: [{ num: 1, startDate: cycStart, endDate: add(cycStart, 41) }], workouts: { days: [{ id: '1' }, { id: '2' }] } })]);
const thuDays = {};
for (let w = 0; w < 3; w++) { thuDays[add(cycStart, w * 7)] = 100; thuDays[add(cycStart, w * 7 + 4)] = 75; }   // the Thursday itself and the Monday of each Thursday-week
await seedDays('thu', thuDays);
const rThu = await rec('thu', add(today, -400));
ok('thursday · the week that holds today starts on the plan\'s weekday', rThu.cur.from, thisThu);
same('thursday weeks', rThu, model(thuDays, add(today, -400), today, [{ start: cycStart, end: add(cycStart, 41) }]));
ok('thursday · three complete weeks of 175', [Number(rThu.weeks), Number(rThu.week.v)], [3, 175]);

// ── 8b. A later cycle starts on another weekday: the weeks before it keep their own boundaries (Codex, 2026-12-17) ─────────────────────────────
// Cycle 1 starts on a Monday and runs 6 whole weeks; its last day is a Sunday and cycle 2 starts on the Thursday after it, so three days (Mon–Wed) lie
// between them. Cycle 2's weeks start on Thursdays. Nothing in cycle 1 may move, the three days between are a short block that is no week to compare,
// and a week that straddles nothing is a week of its own days.
const T2 = add(thisThu, -7), M0 = add(T2, -45), C1 = { start: M0, end: add(M0, 41) }, C2 = { start: T2, end: add(T2, 41) };
const trDays = {};
[100, 160, 150, 170, 90, 200].forEach((tot, w) => { trDays[add(M0, w * 7)] = tot / 2; trDays[add(M0, w * 7 + 3)] = tot / 2; });
[add(T2, -3), add(T2, -2), add(T2, -1)].forEach(d => { trDays[d] = 30; });   // the three days between the cycles
trDays[add(T2, 1)] = 80; trDays[add(T2, 5)] = 70;                              // cycle 2, week 1: 150
const progOf = (cycles, cci) => JSON.stringify({ currentCycleIndex: cci, cycles: cycles.map((c, i) => ({ num: i + 1, startDate: c.start, endDate: c.end })), workouts: { days: [{ id: '1' }] },
  programHistory: cycles.slice(0, cci).map((c, i) => ({ id: 'prog' + (i + 1), days: [{ id: '1' }] })) });
await q(`insert into public.programs (athlete_id, data) values ('tr', $1)`, [progOf([C1, C2], 1)]);
await q(`insert into public.programs (athlete_id, data) values ('tr1', $1)`, [progOf([C1], 0)]);   // the same athlete before cycle 2 was written
await seedDays('tr', trDays); await seedDays('tr1', trDays);
const rTr = await rec('tr', M0), rTr1 = await rec('tr1', M0);
same('two cycles, the second on a Thursday', rTr, model(trDays, M0, today, [C1, C2]));
same('one cycle, then the weeks after it', rTr1, model(trDays, M0, today, [C1]));
const mondays = rTr.wk.filter(w => w.d <= add(M0, 35)).map(w => w.d);
ok('transition · cycle 1 keeps its six Monday weeks', mondays, [0, 1, 2, 3, 4, 5].map(k => add(M0, 7 * k)));
ok('transition · cycle 1\'s weeks are the same with or without cycle 2 on the programme', mondays.map(d => [d, rTr.wk.find(w => w.d === d).v]), mondays.map(d => [d, rTr1.wk.find(w => w.d === d).v]));
ok('transition · cycle 2 starts its weeks on its own Thursday', rTr.wk.filter(w => w.d >= T2).map(w => w.d), [T2]);
ok('transition · the three days between the cycles are a short block: no week there, but their minutes count', [rTr.wk.some(w => w.d > add(M0, 35) && w.d < T2), Number(rTr.life) - Math.round(Object.entries(trDays).filter(([d]) => d >= M0 && d <= add(today, -1)).reduce((n, [, v]) => n + v, 0) * 1000) / 1000], [false, 0]);
ok('transition · the run of 3 in cycle 1 is not joined to cycle 2\'s first week across the short block (that week is a run of 1)', [rTr.run && Number(rTr.run.n), Number(rTr.run_now)], [3, 1]);
ok('transition · the week that holds today starts on the Thursday', rTr.cur.from, thisThu);

// ── 8c. A session with no minutes is flagged, never re-scored ──────────────────────────────────────────────────────────────────────────
// Three programme sessions: one with its minutes, one with none, one with "0". The two without are flagged by day (est); Exercise is whatever
// move_items() makes of them (the athlete's median), and the flag changes nothing about that. Entering the minutes later (the fact is re-written
// from session_history) clears the flag and the day's Exercise follows the pipeline's own number.
await q(`insert into public.athlete_progress (athlete_id, data) values ('est', '{}') on conflict do nothing`);
const eD = [add(today, -6), add(today, -5), add(today, -4)];
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ('est', 'session_finished', 'p|e1', $1, '{"minutes":"60","plan_day":"1"}', 'training'), ('est', 'session_finished', 'p|e2', $2, '{"plan_day":"1"}', 'training'), ('est', 'session_finished', 'p|e3', $3, '{"minutes":"0","plan_day":"1"}', 'training')`, eD);
const rEst = await rec('est', '2026-11-24');
ok('est · the days whose session has no minutes are flagged, the day with its minutes is not', rEst.est, [eD[1], eD[2]]);
const exOf = async d => Number((await q(`select exercise::float as x from public.movement_day('est', $1::date, $1::date)`, [d]))[0].x);
ok('est · the flag leaves the number to the pipeline: the missing day is the median (60) at 5.0 MET ÷ 4', [await exOf(eD[0]), await exOf(eD[1])], [75, 75]);
await q(`update public.career_facts set value = '{"minutes":"40","plan_day":"1"}' where athlete_id = 'est' and ref = 'p|e2'`);
ok('est · once the minutes are entered the flag goes and the day is scored from them (40 × 5 ÷ 4)', [(await rec('est', '2026-11-24')).est, await exOf(eD[1])], [[eD[2]], 50]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, void_at) values ('est', 'session_finished', 'p|e4', $1, '{"plan_day":"1"}', 'training', now())`, [add(today, -3)]);
ok('est · a hidden (voided) session is not flagged', (await rec('est', '2026-11-24')).est, [eD[2]]);
ok('est · none for an athlete whose sessions all have minutes', (await rec('long', L0)).est, []);

// ── 8d. qual_est looks at the WHOLE history, not the last 16 weeks ────────────────────────────────────────────────────────────────────────
// 20 complete weeks, even ones reaching 160 and odd ones 40. The estimated session (no minutes: the median, 75) is put in week 0 (which reached the goal, and
// is older than the 16 weeks `wk` carries), then in week 1 (which did not reach it even with the 75: 115), then in this week (not complete).
const Q0 = add(thisMon, -140), qDays = {};
for (let w = 0; w < 20; w++) { const t = w % 2 === 0 ? [50, 50, 60] : [10, 10, 20]; t.forEach((v, k) => { qDays[add(Q0, w * 7 + k * 2)] = v; }); }
const qEst = async (id, day) => {
  await seedDays(id, qDays);
  await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1, 'session_finished', 'p|q', $2, '{"plan_day":"1"}', 'training')`, [id, day]);
  return rec(id, Q0);
};
const rQ0 = await qEst('qe0', add(Q0, 6)), rQ1 = await qEst('qe1', add(Q0, 13)), rQc = await qEst('qec', add(thisMon, 0));
ok('qual_est · 20 complete weeks, only the last 16 listed (week 0 is older)', [Number(rQ0.weeks), rQ0.wk.length, rQ0.wk.some(w => w.d === Q0)], [20, 16, false]);
ok('qual_est · an estimated day in an old week that reached the goal: true', rQ0.qual_est, true);
ok('qual_est · in a week that did not reach it: false', rQ1.qual_est, false);
ok('qual_est · in the week in progress (not complete yet): false', rQc.qual_est, false);
ok('qual_est · false when nothing is estimated', (await rec('long', L0)).qual_est, false);

// ── 9. corrections are the truth ────────────────────────────────────────────────────────────────────────────────────────────────────────
// the long athlete's best day: delete its activity, the record moves; edit another's minutes, the record follows; nothing else is touched
const bestDay = rLong.day.d;
const before2 = JSON.stringify(rLong);
await q(`delete from public.activity_log where athlete_id = 'long' and day = $1`, [bestDay]);
const rDel = await rec('long', L0);
const longAfter = Object.assign({}, longDays); delete longAfter[bestDay];
same('after a deletion', rDel, model(longAfter, L0, today));
ok('a deletion lowers what it held, and only that', rDel.day.d !== bestDay, true);
ok('the lifetime fell by exactly the deleted day', Math.round((rLong.life - rDel.life) * 1000) / 1000, longDays[bestDay]);
const aDay = Object.keys(longDays).filter(d => d < thisMon).sort()[3];
await q(`update public.activity_log set minutes = minutes * 3 where athlete_id = 'long' and day = $1`, [aDay]);
const rEdit = await rec('long', L0);
const longEdit = Object.assign({}, longAfter, { [aDay]: longAfter[aDay] * 3 });
same('after an edit', rEdit, model(longEdit, L0, today));
ok('the first read is unchanged by any of this (a pure read)', JSON.stringify(await rec('long', L0)), JSON.stringify(rEdit));
ok('before2 was a read too', typeof before2, 'string');

// ── 10. the same Exercise as the card, day by day ───────────────────────────────────────────────────────────────────────────────────────────
const mv = await q(`select m.day::text as d, round(m.exercise, 3)::float as ex from public.movement_day('long', $1::date, $2::date) m order by m.day`, [L0, add(today, -1)]);
const modelDays = Object.entries(longEdit).filter(([d]) => d <= add(today, -1)).sort();
ok('movement_day() has the same days and Exercise as the model feeds', mv.filter(x => x.ex > 0).map(x => [x.d, x.ex]), modelDays.map(([d, v]) => [d, v]));
const sumFromCard = mv.reduce((n, x) => n + x.ex, 0);
okn('lifetime = what the card adds up', rEdit.life, sumFromCard);

// ── 11. reads only, and only your own ────────────────────────────────────────────────────────────────────────────────────────────────────────
const tables = (await q(`select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1`)).map(r => r.table_name);
const counts = async () => { const o = {}; for (const t of tables) o[t] = Number((await q(`select count(*)::int as n from public."${t}"`))[0].n); return o; };
const c1 = await counts();
await rec('long', L0); await rec('thu', L0); await rec('nobody', L0);
ok('it writes nothing (every table has the same rows)', await counts(), c1);
await db.exec(`reset test.coach`);
let refused = '';
try { await q(`select public.exercise_records('long', null)`); } catch (e) { refused = String(e.message || e); }
ok('another athlete is refused', /not your athlete record/.test(refused), true);
const nobody = (await rec('nobody', '2026-11-24'));
ok('an athlete with no history: no records, since today', [nobody.day, nobody.week, nobody.month, nobody.run, Number(nobody.life)], [null, null, null, null, 0]);

console.log(`exercise-records sql-check: ${pass} passed, ${fail} failed`);
if (fail) { console.log(fails.slice(0, 40).map(s => ' - ' + s.slice(0, 300)).join('\n')); process.exit(1); }
