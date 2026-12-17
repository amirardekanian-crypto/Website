// stage169 on a throwaway PostgreSQL (PGlite): the stage applies (twice), and the SQL engine, the reference (option-c.js) and program.html's twin
// (mvcDayOf) give the same day for every case. Synthetic rows only; it never touches a real project.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/movement-c/sql-check.mjs        (see the top of scripts/restore/lib.mjs)
//
// What it checks
//   1. supabase/stage169_movement.sql applies over supabase/schema_snapshot.sql, and again (a re-run changes nothing and keeps movement_from()).
//   2. movement_day() = option-c.js day() for each case: captured, outside, credit, progress, Exercise, Total and the flags.
//   3. program.html's mvcDayOf(), fed movement_json()'s items, gives the same progress, outside, captured, sport and Total (the phone's twin).
//   4. hab_log_credited(): a day from movement_from() is scored by progress, a day before by the old rule (D20).
//   5. log_activity(8) / edit_activity(6) / set_overlap(): the athlete's own number lands, re-scores the day, and the old signatures still work.
//   6. coach_erase_person() knows movement_overlap; get_five_weeks() carries `mvc` and `steps_in`.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const require = createRequire(import.meta.url);
const { openDb, runSql, read } = await import(pathToFileURL(path.join(ROOT, 'scripts/restore/lib.mjs')).href);
const C = require('./option-c.js');

let pass = 0, fail = 0;
const fails = [];
const near = (a, b) => (a == null || b == null) ? a == b : Math.abs(Number(a) - Number(b)) < 1e-6;
function ok(label, got, want) {
  const same = typeof want === 'number' || want === null ? near(got, want) : JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}

// ── the database ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
// In this scratch database the coach is whoever sets test.coach (no address in this file)
await db.exec(`create or replace function public.is_coach() returns boolean language sql stable as $$ select current_setting('test.coach', true) = 'on' $$;`);
const STAGE = read(path.join(ROOT, 'supabase/stage169_movement.sql'));
await runSql(db, STAGE, 'stage169');
const q = async (sql, args) => (await db.query(sql, args || [])).rows;
const from1 = (await q(`select public.movement_from()::text as d`))[0].d;
await runSql(db, STAGE, 'stage169 again');
ok('a re-run keeps movement_from()', (await q(`select public.movement_from()::text as d`))[0].d, from1);
const today = (await q(`select current_date::text as d`))[0].d;
ok('movement_from() is the first full day after the apply', from1 > today, true);
ok('coach_erase_person() knows movement_overlap', (await q(`select position('''movement_overlap''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) > 0 as x`))[0].x, true);

// ── the phone's twin, cut out of program.html ─────────────────────────────────────────────────────────────────────────────────────
const A = read(path.join(ROOT, 'program.html')).replace(/\r/g, '');
function fnSrc(src, name) {
  const m = new RegExp('^function ' + name + '\\(', 'm').exec(src);
  if (!m) return null;
  const eol = src.indexOf('\n', m.index), first = src.slice(m.index, eol);
  try { new vm.Script(first); return first; } catch (e) { /* multi-line */ }
  let end = m.index;
  for (;;) { end = src.indexOf('\n}', end + 1); if (end < 0) return null; const code = src.slice(m.index, end + 2); try { new vm.Script(code); return code; } catch (e) { /* on */ } }
}
const phoneSrc = fnSrc(A, 'mvcDayOf');
const phone = {};
if (phoneSrc) vm.runInNewContext(phoneSrc + '\nout.mvcDayOf = mvcDayOf;', { out: phone });
else { fail++; fails.push('program.html: function mvcDayOf() not found (the phone twin)'); }

// ── the cases: the reference's shapes, written as rows ──────────────────────────────────────────────────────────────────────────
const act = (kind, mins, effort, counted, stepsIn, extra) => Object.assign({ src: 'act', kind, mins, effort, counted, stepsIn }, extra);
const plan = (mins, counted, stepsIn) => ({ src: 'plan', kind: 'gym', mins, rpe: 6, counted, stepsIn });
const lib = (slug, mins, met, counted, stepsIn) => ({ src: 'lib', slug, mins, met, counted, stepsIn });
const CASES = [
  ['B1 walk only', 12000, []],
  ['B2 tennis watch on 5,000', 12000, [act('tennis', 60, 'normal', true, 5000)]],
  ['B3 swim', 6000, [act('swim', 60, 'normal', false)]],
  ['B4 plan gym watch off', 2000, [plan(60, false)]],
  ['B5 court day 12,000', 12500, [act('tennis', 60, 'normal', true, 12000)]],
  ['B6 tennis watch off', 7000, [act('tennis', 60, 'normal', false)]],
  ['S1 tennis 20 on 1,700', 9700, [act('tennis', 20, 'normal', true, 1700)]],
  ['S3 run 30 on 4,500', 9000, [act('run', 30, 'normal', true, 4500)]],
  ['K1 easy tennis 20, 4,000 captured', 12000, [act('tennis', 20, 'easy', true, 4000)]],
  ['M1 tennis on + swim', 11000, [act('tennis', 60, 'normal', true, 5000), act('swim', 30, 'normal', false)]],
  ['M2 tennis off + run off', 4000, [act('tennis', 60, 'normal', false), act('run', 30, 'normal', false)]],
  ['M3 tennis on + run off', 4700, [act('tennis', 20, 'normal', true, 1700), act('run', 20, 'normal', false)]],
  ['W1 plan + Library + tennis on', 9000, [plan(60, false), lib('workouts/conditioning/x1', 30, 7.0, false), act('tennis', 60, 'normal', true, 5000)]],
  ['T1 court day at 6,000', 12500, [act('tennis', 60, 'normal', true, 12000)], 6000],
  ['T2 tennis off at 12,000', 7000, [act('tennis', 60, 'normal', false)], 12000],
  ['E1 no steps, tennis off', null, [act('tennis', 60, 'normal', false)]],
  ['E2 zero steps', 0, []],
  ['E4 captured over the day', 4000, [act('tennis', 60, 'normal', true, 6000)]],
  ['X1 estimate 12,000 (typed as estimated)', 12500, [act('tennis', 60, 'normal', true, null)]],
  ['X3 blank: 73 a minute', 12500, [act('tennis', 60, 'normal', true, null)]],
  ['X4 old Other row, no number', 12500, [act('other', 60, 'normal', true, null)]],
  ['R1 mobility 2.3 MET', 6000, [lib('workouts/mobility/x2', 30, 2.3, false)]],
  ['R2 mobility counted, 1,000: not taken off', 6000, [lib('workouts/mobility/x3', 30, 2.3, true, 1000)]],
  ['P1 plan counted at 15 a minute (auto)', 8000, [plan(60, true, null)]],
  ['P2 plan counted, own number 2,000', 8000, [plan(60, true, 2000)]],
  ['P3 Library run, counted (165 a minute)', 9000, [lib('workouts/conditioning/steady-run', 30, 7.5, true, null)]],
  ['P4 padel 90 at 80 a minute (7,200)', 10000, [act('padel', 90, 'normal', true, 7200)]],
  ['P5 cycling never counted', 5000, [act('cycling', 60, 'normal', true, null)]],
];
let n = 0;
const UUID = i => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
async function seed(id, day, rec, sessions, target) {
  const log = rec == null ? {} : { [day]: { steps: rec } };
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, $2)`, [id, JSON.stringify({ [id + '_hab_log']: JSON.stringify(log) })]);
  if (target) await q(`insert into public.steps_targets (athlete_id, from_day, steps, source) values ($1, $2::date - 30, $3, 'coach')`, [id, day, target]);
  for (const s of sessions) {
    n++;
    if (s.src === 'act') {
      await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, steps_in, created_at) values ($1, $2, $3, $4, $5, $6, $7, $8, now() - interval '1 day' + ($9 || ' seconds')::interval)`,
        [UUID(n), id, day, s.kind, s.mins, s.effort, !!s.counted, s.counted && typeof s.stepsIn === 'number' ? s.stepsIn : null, n]);
    } else if (s.src === 'plan') {
      const ref = 'p|' + n;
      await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1, 'session_finished', $2, $3, $4, 'training')`,
        [id, ref, day, JSON.stringify({ minutes: String(s.mins), plan_day: '1' })]);
      await q(`insert into public.movement_overlap (athlete_id, src, ref, day, watch, steps_in) values ($1, 'plan', $2, $3, $4, $5)
               on conflict (athlete_id, src, ref, day) do update set watch = excluded.watch, steps_in = excluded.steps_in, auto = false`, [id, ref, day, !!s.counted, s.counted && typeof s.stepsIn === 'number' ? s.stepsIn : null]);
    } else {
      await q(`insert into public.library (slug, kind, data) values ($1, 'workout', $2) on conflict do nothing`, [s.slug, JSON.stringify({ met: { value: s.met } })]);
      await q(`insert into public.library_sessions (athlete_id, slug, completed_on, duration_min, category_id) values ($1, $2, $3, $4, 'x')`, [id, s.slug, day, s.mins]);
      await q(`insert into public.movement_overlap (athlete_id, src, ref, day, watch, steps_in) values ($1, 'lib', $2, $3, $4, $5)
               on conflict (athlete_id, src, ref, day) do update set watch = excluded.watch, steps_in = excluded.steps_in, auto = false`, [id, s.slug, day, !!s.counted, s.counted && typeof s.stepsIn === 'number' ? s.stepsIn : null]);
    }
  }
}
// The reference reads an activity the way the app writes it: no number = the estimate (X1 is the same row as X3 on the server).
const refDay = (rec, sessions, target) => C.day({ day: today, target: target || 10000, recorded: rec, sessions });
let ci = 0;
for (const [name, rec, sessions, target] of CASES) {
  const id = 'mv' + (++ci);
  await seed(id, today, rec, sessions, target);
  const row = (await q(`select * from public.movement_day($1, $2::date, $2::date)`, [id, today]))[0];
  const r = refDay(rec, sessions, target);
  if (!row) { ok(`${name}: movement_day() has the day`, false, true); continue; }
  ok(`${name} — progress`, row.progress, r.progress);
  ok(`${name} — outside`, row.outside, r.outside);
  ok(`${name} — captured`, row.captured, r.captured);
  ok(`${name} — sport (capped credit)`, row.sport, r.sport);
  ok(`${name} — Exercise`, row.exercise, r.exercise);
  ok(`${name} — Total`, row.total, r.total);
  ok(`${name} — estimated`, row.est, r.status === 'estimated');
  ok(`${name} — unknown overlap`, row.unk, r.flags.includes('overlap_unknown'));
  ok(`${name} — over the day's count`, row.over, r.flags.includes('overlap_exceeds_recorded'));
  // the phone's twin, fed what the server hands the phone
  if (phone.mvcDayOf) {
    const items = (await q(`select public.movement_json($1) -> 'items' as j`, [id]))[0].j.filter(i => i.day === today);
    const p = phone.mvcDayOf(rec, items, Number(row.target), 0.5);
    ok(`${name} — phone progress`, p.progress, Number(row.progress));
    ok(`${name} — phone outside`, p.outside, row.outside == null ? null : Number(row.outside));
    ok(`${name} — phone captured`, p.captured, Number(row.captured));
    ok(`${name} — phone sport`, p.sport, Number(row.sport));
    ok(`${name} — phone Total`, p.total, Number(row.total));
    ok(`${name} — phone estimated`, p.est, row.est);
  }
}

// ── the remembered answer: a programme session with no answer of its own takes the latest one ──────────────────────────────────
await seed('pref1', today, 8000, [act('tennis', 30, 'normal', true, 2000)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ('pref1', 'session_finished', 'p|pref', $1, '{"minutes":"60","plan_day":"1"}', 'training')`, [today]);
const pref = (await q(`select * from public.movement_items('pref1', $1::date, $1::date) where src = 'plan'`, [today]))[0];
ok('a programme session with no answer takes the remembered Yes (the latest activity)', [pref.counted, Number(pref.rate)], [true, 15]);

// ── hab_log_credited(): from movement_from() progress; before it the old rule ─────────────────────────────────────────────────
await seed('hlc', today, null, []);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'hlc', $2, 'tennis', 60, 'normal', false), ($3, 'hlc', $4, 'tennis', 60, 'normal', false)`,
  [UUID(9001), from1, UUID(9002), today]);
const hl = (await q(`select public.hab_log_credited('hlc', $1::jsonb) as j`, [JSON.stringify({ [from1]: { steps: 7000 }, [today]: { steps: 7000 } })]))[0].j;
ok('hab_log_credited(): the switch-over day is outside + capped credit (7,000 + 5,000)', hl[from1].steps, 12000);
ok('hab_log_credited(): the day before keeps the old rule (7,000 + 10,000)', hl[today].steps, 17000);

// ── the athlete's own number, written through the functions ──────────────────────────────────────────────────────────────────
await db.exec(`select set_config('test.coach', 'on', false)`);
await seed('w1', today, 10000, []);
const r8 = (await q(`select public.log_activity('w1', $1, $2, 'tennis', 60, 'normal', true, 3000) as j`, [UUID(9101), today]))[0].j;
ok('log_activity(8): steps_in lands', r8.steps_in, 3000);
ok('log_activity(8): the row holds it', (await q(`select steps_in from public.activity_log where id = $1`, [UUID(9101)]))[0].steps_in, 3000);
const r7 = (await q(`select public.log_activity('w1', $1, $2, 'padel', 30, 'easy', false) as j`, [UUID(9102), today]))[0].j;
ok('log_activity(7) still answers (cached apps)', r7.kind, 'padel');
const e6 = (await q(`select public.edit_activity('w1', $1, 60, 'normal', true, null) as j`, [UUID(9101)]))[0].j;
ok('edit_activity(6): back to the estimate (null)', [e6.steps_in, (await q(`select steps_in from public.activity_log where id = $1`, [UUID(9101)]))[0].steps_in], [null, null]);
const e6b = (await q(`select public.edit_activity('w1', $1, 60, 'normal', false, 4000) as j`, [UUID(9101)]))[0].j;
ok('edit_activity(6): watch off keeps no number', e6b.steps_in, null);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ('w1', 'session_finished', 'p|w1', $1, '{"minutes":"45","plan_day":"1"}', 'training')`, [today]);
await q(`select public.set_overlap('w1', 'plan', 'p|w1', $1, true, 900)`, [today]);
ok('set_overlap(): a programme session takes its number', (await q(`select steps_in, watch from public.movement_overlap where athlete_id = 'w1'`))[0], { steps_in: 900, watch: true });
let refused = '';
try { await q(`select public.set_overlap('w1', 'plan', 'nope', $1, true, 900)`, [today]); } catch (e) { refused = String(e.message); }
ok('set_overlap(): a session that is not there is refused', /overlap:session/.test(refused), true);
await q(`select public.set_overlap('w1', 'plan', 'p|w1', $1, null, null)`, [today]);
ok('set_overlap(null): back to the answer kept when the session was recorded', (await q(`select watch, orig_watch, auto, steps_in from public.movement_overlap where athlete_id = 'w1' and ref = 'p|w1'`))[0],
  { watch: false, orig_watch: false, auto: true, steps_in: null });
const fw = (await q(`select public.get_five_weeks('w1') as j`))[0].j;
ok('get_five_weeks(): carries mvc and steps_in (rolling weeks with no programme, as stage122)', [!!fw.mvc, fw.acts.every(a => 'steps_in' in a)], [true, true]);
const mj = (await q(`select public.movement_json('w1') as j`))[0].j;
ok('movement_json(): the day, its items, the rates and the rules', [mj.days.length > 0, mj.items.length, mj.rates.tennis, mj.share, mj.goal, mj.from], [true, 3, 73, 0.5, 150, from1]);
let coachRows = [];
coachRows = await q(`select * from public.coach_movement_days($1::date, $1::date + 1)`, [from1]);
ok('coach_movement_days(): reads from the switch-over', coachRows.every(r => String(r.day.toISOString ? r.day.toISOString().slice(0, 10) : r.day) >= from1), true);
await db.exec(`select set_config('test.coach', '', false)`);
let notCoach = '';
try { await q(`select * from public.coach_movement_days($1::date, $1::date)`, [today]); } catch (e) { notCoach = String(e.message); }
ok('coach_movement_days(): coach only', /coach only/.test(notCoach), true);

// ── A device answer is frozen per session (Codex's review): a 60-minute gym session, then the athlete changes their answer ───────────────
await q(`insert into public.athlete_progress (athlete_id, data) values ('frz', '{}')`);
const T = (h) => `now() - interval '${h} hours'`;
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, created_at) values ($1, 'frz', current_date - 3, 'tennis', 30, 'normal', true, ${T(72)})`, [UUID(9201)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, created_at) values ('frz', 'session_finished', 'p|frz1', current_date - 2, '{"minutes":"60","plan_day":"1"}', 'training', ${T(48)})`);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, created_at) values ($1, 'frz', current_date - 1, 'padel', 30, 'normal', false, ${T(24)})`, [UUID(9202)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, created_at) values ('frz', 'session_finished', 'p|frz2', current_date, '{"minutes":"60","plan_day":"1"}', 'training', ${T(1)})`);
const frz = await q(`select ref, counted from public.movement_items('frz', current_date - 3, current_date) where src = 'plan' order by ref`);
ok('the gym session keeps the Yes that stood when it was recorded, after the athlete answers No', frz.map(r => [r.ref, r.counted]), [['p|frz1', true], ['p|frz2', false]]);
await q(`update public.movement_overlap set watch = false, auto = false where athlete_id = 'frz' and ref = 'p|frz1'`);
ok('an explicit correction of that day still works', (await q(`select counted from public.movement_items('frz', current_date - 2, current_date - 2) where ref = 'p|frz1'`))[0].counted, false);

// ── Editing or deleting the activity that gave the answer never changes the kept one (Codex, 2026-12-16) ─────────────────────────
await q(`insert into public.athlete_progress (athlete_id, data) values ('frz2', '{}')`);
await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, created_at) values ($1, 'frz2', current_date - 3, 'tennis', 30, 'normal', true, ${T(72)})`, [UUID(9211)]);
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source, created_at) values ('frz2', 'session_finished', 'p|gym60', current_date - 2, '{"minutes":"60","plan_day":"1"}', 'training', ${T(48)})`);
await q(`insert into public.library_sessions (athlete_id, slug, completed_on, duration_min, category_id, created_at) values ('frz2', 'workouts/conditioning/frz-lib', current_date - 2, 30, 'x', ${T(47)})`);
await q(`insert into public.library (slug, kind, data) values ('workouts/conditioning/frz-lib', 'workout', '{"met":{"value":7}}') on conflict do nothing`);
const kept = async () => (await q(`select src, counted from public.movement_items('frz2', current_date - 2, current_date - 2) where src in ('plan', 'lib') order by src`)).map(r => [r.src, r.counted]);
ok('the 60-minute gym session and the Library session keep the Yes that stood', await kept(), [['lib', true], ['plan', true]]);
await q(`update public.activity_log set watch = false where id = $1`, [UUID(9211)]);
ok('editing the earlier activity to No changes neither', await kept(), [['lib', true], ['plan', true]]);
await q(`delete from public.activity_log where id = $1`, [UUID(9211)]);
ok('deleting it changes neither', await kept(), [['lib', true], ['plan', true]]);
ok('the kept answer is written on the session\'s own row', (await q(`select watch, orig_watch, auto from public.movement_overlap where athlete_id = 'frz2' and ref = 'p|gym60'`))[0], { watch: true, orig_watch: true, auto: true });
await db.exec(`select set_config('test.coach', 'on', false)`);
await q(`select public.set_overlap('frz2', 'plan', 'p|gym60', current_date - 2, false, null)`);
ok('a correction still changes it', (await kept())[1], ['plan', false]);
await q(`select public.set_overlap('frz2', 'plan', 'p|gym60', current_date - 2, null, null)`);
ok('and back to the kept original, not today\'s answer (there is none now)', (await kept())[1], ['plan', true]);
await db.exec(`select set_config('test.coach', '', false)`);
ok('a kept answer is never an answer for another session', (await q(`select public.movement_pref('frz2') as w`))[0].w, false);

// ── Step totals count recorded steps from the switch-over; every earlier fact and award as it was (D10) ─────────────────────────────
ok('movement_raw(): from the switch-over, the recorded steps', (await q(`select public.movement_raw($1::jsonb, $2::date, 'steps') as j`, [JSON.stringify({ [from1]: { steps: 7000 } }), from1]))[0].j, { raw: 7000 });
ok('movement_raw(): a credit-only day records 0', (await q(`select public.movement_raw('{}'::jsonb, $1::date, 'steps') as j`, [from1]))[0].j, { raw: 0 });
ok('movement_raw(): before the switch-over, nothing', (await q(`select public.movement_raw($1::jsonb, $2::date, 'steps') as j`, [JSON.stringify({ [today]: { steps: 7000 } }), today]))[0].j, {});
ok('movement_raw(): never another habit', (await q(`select public.movement_raw('{}'::jsonb, $1::date, 'water') as j`, [from1]))[0].j, {});
await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ('tot', 'habit_done', $1 || '|steps', $1::date, '{"v":17000}', 'proof'), ('tot', 'habit_done', $2 || '|steps', $2::date, '{"v":12000,"raw":7000}', 'proof')`, [today, from1]);
const tot = (await q(`select public.career_measures('tot', '{"targets":{"steps":10000}}'::jsonb, array['sum:steps']) as j`))[0].j;
ok('the step total: 17,000 before the switch-over as it was, + 7,000 recorded after (not the 12,000 that counted)', tot['sum:steps'].have, 24000);
const patched = (await q(`select pg_get_functiondef('public.career_observe_proof(text)'::regprocedure) as d, pg_get_functiondef('public.career_measure_more(text,jsonb,text)'::regprocedure) as m`))[0];
ok('career_observe_proof() writes raw; the month sums read it', [/movement_raw\(v_raw, hv\.d, hv\.hid\)/.test(patched.d), /coalesce\(f\.value -> 'raw', f\.value -> 'v'\)/.test(patched.m)], [true, true]);

// ── Your Number adapts to reliable outside-exercise steps (D10): the switch-over moved 10 days back in this scratch database ───────────
await db.exec(`create or replace function public.movement_from() returns date language sql immutable as $f$ select current_date - 10 $f$;`);
const lg = {};
for (let i = 14; i >= 1; i--) lg[(await q(`select (current_date - ${i})::text as d`))[0].d] = { steps: i > 10 ? 8000 : 12000 };
await q(`insert into public.athlete_progress (athlete_id, data) values ('ada', $1)`, [JSON.stringify({ ada_hab_log: JSON.stringify(lg) })]);
for (let i = 10; i >= 1; i--) await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, steps_in) values ($1, 'ada', current_date - ${i}, 'tennis', 60, 'normal', true, 4380)`, [UUID(9300 + i)]);
// 4 days of 8,000 typed before; 10 days of 12,000 recorded − 4,380 (their own number) = 7,620 outside after: median 7,620, +10% to the nearest 500 = 8,500
ok('the usual is the median of reliable outside steps (8,500, not 12,000 from the device count)', (await q(`select public.steps_auto_pick('ada', current_date, false) as n`))[0].n, 8500);
// the same days with the overlap ESTIMATED (no number): not reliable, so only the 4 days before count, fewer than 7: no number yet
await q(`insert into public.athlete_progress (athlete_id, data) values ('ada2', $1)`, [JSON.stringify({ ada2_hab_log: JSON.stringify(lg) })]);
for (let i = 10; i >= 1; i--) await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, 'ada2', current_date - ${i}, 'tennis', 60, 'normal', true)`, [UUID(9400 + i)]);
ok('estimated days are left out of the usual', (await q(`select public.steps_auto_pick('ada2', current_date, false) as n`))[0].n, null);
// five of seven: the credit never raises the target by itself. Target 8,000 (auto). met1: 5,000 recorded + tennis credit (progress 10,000) every day;
// met2: 9,000 recorded, no exercise (outside 9,000 ≥ 8,000) every day
for (const [id, steps, tennis] of [['met1', 5000, true], ['met2', 9000, false]]) {
  const log = {};
  for (let i = 9; i >= 1; i--) log[(await q(`select (current_date - ${i})::text as d`))[0].d] = { steps };
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, $2)`, [id, JSON.stringify({ [id + '_hab_log']: JSON.stringify(log) })]);
  await q(`insert into public.steps_targets (athlete_id, from_day, steps, source) values ($1, current_date - 20, 8000, 'auto')`, [id]);
  if (tennis) for (let i = 9; i >= 1; i--) await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1, $2, current_date - ${i}, 'tennis', 60, 'normal', false)`, [UUID((id === 'met1' ? 9500 : 9600) + i), id]);
}
ok('five of seven met only with exercise credit: no increase', (await q(`select public.steps_auto_pick('met1', current_date, false) as n`))[0].n, null);
ok('five of seven met on outside steps: up (9,000 → 10,000)', (await q(`select public.steps_auto_pick('met2', current_date, false) as n`))[0].n, 10000);

// ── The whole stage is one transaction: a late mismatch rolls everything back ─────────────────────────────────────────────────────
// A fresh database where one function the last text patch looks for is not the expected text, then the stage as ONE script (as it is applied).
{
  const db2 = await openDb();
  await runSql(db2, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
  await runSql(db2, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
  await db2.exec(`do $x$ begin execute replace(pg_get_functiondef('public.career_measures(text,jsonb,text[])'::regprocedure),
    'select f.day as d, f.ref, (f.value ->> ''v'')::numeric as val from public.career_facts f', 'select f.day as d, f.ref, (f.value ->> ''v'')::numeric  as val from public.career_facts f'); end $x$;`);
  let err = '';
  try { await db2.exec(STAGE); } catch (e) { err = String(e.message || e); }
  try { await db2.exec('rollback;'); } catch (e) { /* already closed */ }
  ok('a late patch that does not match stops the stage', /career_measures/.test(err), true);
  const left = (await db2.query(`select to_regclass('public.movement_overlap') is not null as tbl,
      exists (select 1 from information_schema.columns where table_name = 'activity_log' and column_name = 'steps_in') as col,
      to_regprocedure('public.movement_from()') is not null as fr, to_regprocedure('public.movement_day(text,date,date,jsonb)') is not null as fn,
      position('stage169' in pg_get_functiondef('public.get_five_weeks(text)'::regprocedure)) > 0 as fw,
      position('movement_raw' in pg_get_functiondef('public.career_observe_proof(text)'::regprocedure)) > 0 as obs,
      exists (select 1 from pg_trigger where tgname = 'movement_keep_fact_trg') as trg`)).rows[0];
  ok('…and everything before it is rolled back: no table, column, function, trigger or patched text is left', left, { tbl: false, col: false, fr: false, fn: false, fw: false, obs: false, trg: false });
  ok('the stage file is wrapped in begin; … commit;', /^begin;/m.test(STAGE) && /^commit;\s*$/m.test(STAGE), true);
}

console.log(`\nstage169 on PGlite: switch-over ${from1}; ${CASES.length} cases (SQL = reference${phone.mvcDayOf ? ' = phone' : ''})`);
console.log(`${pass} passed, ${fail} failed`);
fails.forEach(f => console.log('  FAIL ' + f));
process.exit(fail ? 1 : 0);
