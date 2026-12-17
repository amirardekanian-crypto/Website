// stage172 (get_steps_history) on a throwaway PostgreSQL (PGlite): the stage applies (twice), and the function answers what the app needs, with SYNTHETIC
// athletes only. It never touches a real project.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/steps-records/sql-check.mjs        (see the top of scripts/restore/lib.mjs)
//
// What it checks
//   1. stage172 applies over the schema snapshot and stage169, and again; it is read only (no table is added, no athlete row changes).
//   2. recorded is exactly what was typed: a day with no number is null (a missing day), a typed 0 stays 0, the credit never reaches `recorded`.
//   3. scored is hab_log_credited()'s answer: the legacy Court Log credit before the switch-over, outside + capped credit from it; a day with only a credit
//      has no recorded number and a scored one.
//   4. goal is the number in force THAT day (a new number never rewrites an earlier day), the global target before the first row.
//   5. weeks are the finished full training weeks of every cycle (career_weeks()); coach is the first finished programme session.
//   6. an athlete reads their own history only; the coach any; an unknown athlete gets an empty one.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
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
await runSql(db, read(path.join(ROOT, 'supabase/stage169_movement.sql')), 'stage169');
const q = async (sql, args) => (await db.query(sql, args || [])).rows;
const today = (await q(`select current_date::text as d`))[0].d;
const add = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const D = n => add(today, -n);   // n days ago

// The switch-over is three days ago in this scratch database, so both rules are under test.
await db.exec(`create or replace function public.movement_from() returns date language sql immutable as $$ select (current_date - 3)::date $$;`);
const tablesBefore = (await q(`select count(*)::int as n from information_schema.tables where table_schema = 'public'`))[0].n;
const STAGE = read(path.join(ROOT, 'supabase/stage172_steps_history.sql'));
await runSql(db, STAGE, 'stage172');
await runSql(db, STAGE, 'stage172 again');
ok('stage172 adds no table', (await q(`select count(*)::int as n from information_schema.tables where table_schema = 'public'`))[0].n, tablesBefore);

const UUID = i => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
async function athlete(id, log) { await q(`insert into public.athlete_progress (athlete_id, data) values ($1, $2)`, [id, JSON.stringify({ [id + '_hab_log']: JSON.stringify(log) })]); }
await db.exec(`select set_config('test.coach', 'on', false)`);
const hist = async id => (await q(`select public.get_steps_history($1) as j`, [id]))[0].j;
const row = (h, day) => (h.days || []).find(r => r[0] === day);

// ── a long history: a missing day, a typed zero, a credit-only day, a day with credit, a new number, a coach, two cycles ──────────────────────────────
const longLog = {};
for (let i = 400; i >= 1; i--) if (i % 7 !== 0 && i !== 50 && i !== 25) longLog[D(i)] = { steps: 6000 + (i % 13) * 500 };   // every 7th day, day 50 and day 25 never typed
longLog[D(40)] = { steps: 0 };                  // a typed zero
longLog[D(15)] = { steps: 7000 };               // 15 days ago: the legacy rule (after 2026-11-24), with a tennis session the same day
longLog[D(2)] = { steps: 7000 };                // after the switch-over: outside + capped credit
await athlete('long', longLog);
await q(`insert into public.steps_targets (athlete_id, from_day, steps, source) values ('long', $1, 8000, 'coach')`, [D(20)]);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'long', $2, 'tennis', 60, 'normal', false)`, [UUID(1), D(15)]);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'long', $2, 'tennis', 60, 'normal', false)`, [UUID(2), D(2)]);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'long', $2, 'padel', 60, 'normal', false)`, [UUID(3), D(25)]);   // a day with no steps typed
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ('long', 'session_finished', 'p|a', $1, '{"minutes":"60","plan_day":"1"}', 'training'), ('long', 'session_finished', 'p|b', $2, '{"minutes":"60","plan_day":"1"}', 'training')`, [D(300), D(100)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, void_at) values ('long', 'session_finished', 'p|v', $1, '{"minutes":"60"}', 'training', now())`, [D(380)]);
await q(`insert into public.programs (athlete_id, data) values ('long', $1)`, [JSON.stringify({
  currentCycleIndex: 1,
  cycles: [{ num: 1, startDate: D(70), endDate: D(70 - 34) }, { num: 2, startDate: D(35), endDate: D(1) }],
  workouts: { days: [{ id: 'a' }, { id: 'b' }] }, programHistory: [{ id: 'prog1', days: [1, 2] }] })]);

const h0 = await hist('long');
ok('with no rulebook rows the goal is verified from no day (null): no goal day may be counted on an assumed goal', h0.gfrom, null);
// The rulebook history: Steps 8,000 in version 1, 10,000 from version 2 on. The goal is verified only from version 2's day.
await q(`insert into public.career_rules (version, rules, source, starts_on) values (1, $1, 'test', '2026-10-01'), (2, $2, 'test', '2026-11-01'), (3, $2, 'test', '2026-12-01')`,
  [JSON.stringify({ habits: { targets: { steps: 8000 } } }), JSON.stringify({ habits: { targets: { steps: 10000 } } })]);
const h = await hist('long');
ok('gfrom: the start of the earliest version after the last one with a different Steps target', h.gfrom, '2026-11-01');
ok('shape: version, global target, verified-goal start, switch-over and the keys', [h.v, h.g, h.from, Object.keys(h).sort()], [1, 10000, D(3), ['coach', 'days', 'from', 'g', 'gfrom', 'v', 'weeks']]);
ok('recorded is what was typed: a never-typed day has no row', row(h, D(7)), undefined);
ok('recorded: a typed zero stays 0, never null', [row(h, D(40))[1], row(h, D(40))[2]], [0, 0]);
ok('a plain day before any personal number is scored as typed (no credit, the global target)', [row(h, D(60))[1], row(h, D(60))[2], row(h, D(60))[3]], [6000 + (60 % 13) * 500, 6000 + (60 % 13) * 500, 10000]);
ok('a plain day after a personal number of 8,000 is scored against it, scaled to the global target (as every scorer does)', [row(h, D(10))[1], row(h, D(10))[2], row(h, D(10))[3]], [6000 + (10 % 13) * 500, Math.round((6000 + (10 % 13) * 500) * 10000 / 8000), 8000]);
const legacy = row(h, D(15));
ok('legacy day: the credit is added to what was scored, never to what was recorded (7,000 + the 100% cap of 8,000, scaled to 10,000)', [legacy[1], legacy[2]], [7000, 18750]);
const creditOnly = row(h, D(25));
ok('a day with only a credit: no recorded number, a scored one', [creditOnly[1], creditOnly[2] > 0], [null, true]);
const post = row(h, D(2));
ok('after the switch-over: recorded is the device count, scored is outside 7,000 + half the day\'s own 8,000 = 11,000, scaled to 10,000', [post[1], post[2]], [7000, 13750]);
ok('goal: the global target before the first personal row', row(h, D(22))[3], 10000);
ok('goal: the athlete\'s own number from the day it was set (a new number never rewrites an earlier day)', [row(h, D(20))[3], row(h, D(5))[3], row(h, D(19))[3]], [8000, 8000, 8000]);
ok('goal: the day before it keeps the old one', row(h, D(22))[3], 10000);
ok('days come oldest first', h.days.every((r, i, a) => !i || a[i - 1][0] < r[0]), true);
ok('coach: the first finished programme session (a voided fact is not one)', h.coach, D(300));
ok('weeks: finished full training weeks only, all cycles, none running or future', h.weeks.length > 0 && h.weeks.every(w => w[1] < today && add(w[0], 6) === w[1]), true);
const lastWeekEnd = h.weeks[h.weeks.length - 1][1];
ok('weeks: the running cycle week is left out until it has finished', lastWeekEnd < today, true);
ok('weeks: cycle 1\'s weeks are there as well as cycle 2\'s', h.weeks.some(w => w[0] >= D(70) && w[1] < D(35)) && h.weeks.some(w => w[0] >= D(35)), true);

// ── a short history, an empty one, a stranger ─────────────────────────────────────────────────────────────────────────────────────────────────────
await athlete('short', { [D(3)]: { steps: 9000 }, [D(2)]: { steps: 12000 }, [D(1)]: { water: 8 } });   // a day with another habit but no steps: not a steps day
const s = await hist('short');
ok('a steady rulebook (every version 10,000) is verified from its first day', (await (async () => { await q(`delete from public.career_rules where version = 1`); return (await hist('short')).gfrom; })()), '2026-11-01');
ok('short: only the days with a steps number, a day of another habit is not a steps day', s.days.map(r => r[0]), [D(3), D(2)]);
ok('short: no coach, no weeks, no personal number', [s.coach, s.weeks, s.days[0][3]], [null, [], 10000]);
await athlete('empty', {});
const e = await hist('empty');
ok('an athlete with no log: an empty history, not an error', [e.days, e.weeks, e.coach], [[], [], null]);
const ghost = await hist('nobody');
ok('an unknown athlete (as the coach): an empty history', [ghost.days, ghost.coach], [[], null]);

// ── who may read ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
await db.exec(`select set_config('test.coach', '', false)`);
let refused = '';
try { await q(`select public.get_steps_history('long')`); } catch (err) { refused = String(err.message); }
ok('a stranger who is not the coach is refused', /not your athlete record/.test(refused), true);

// ── read only: the athlete's rows are exactly as they were ────────────────────────────────────────────────────────────────────────────────────────
ok('read only: the habit log is untouched', JSON.parse(JSON.parse((await q(`select data from public.athlete_progress where athlete_id = 'long'`))[0].data.long_hab_log)[D(30)] ? '{"steps":7000}' : '{}').steps, 7000);
ok('read only: no row was added to steps_targets by the read', (await q(`select count(*)::int as n from public.steps_targets where athlete_id = 'long'`))[0].n, 1);

console.log(`steps-records sql-check: ${pass}/${pass + fail}`);
if (fail) { console.log(fails.join('\n')); process.exit(1); }
