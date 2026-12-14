// Records kept (supabase/stage166_records_kept.sql): get_profile()->records lists EVERY live personal_best, whatever its day; cycle bests keep 14 days;
// `kg` is passed through; `xp` is given only inside the last 14 days. Rehearsed away from the live project on PGlite, with one made-up athlete.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_records_kept.mjs
//
// The database is the one of scripts/career/rehearse_records_switch.mjs's section 2 (THE ENGINE PAYING): the snapshot (it holds stage164), rulebook 17
// inserted, version 18 seeded today, then career_rules.starts_on moved back to today - 40 with a direct UPDATE, so there are days after the cutoff.
// The athlete zz_h has: records 35 and 3 days ago (engine, personal_best), cycle bests 27 and 3 days ago (cycle 2), and an old-rule record
// (a personal_best fact { lift, kg } 50 days ago, before the cutoff, inserted directly: the old rule builds none under a cutoff). Stage166 is run twice, whole (its own DO block verifies inside it).
// Exit code 1 if anything failed.
import path from 'node:path';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { ROOT, filesAt, seedFrom, seedSql, withRulebook } from './rehearse_lib.mjs';

const COACH_JWT = JSON.stringify({ email: 'amirardekanian@gmail.com', role: 'authenticated', sub: '00000000-0000-4000-8000-00000000c0c0' });
let passed = 0, failed = 0;
function ok(cond, what, detail) {
  if (cond) { passed++; console.log('  PASS ' + what); }
  else { failed++; console.log('  FAIL ' + what + (detail ? '\n         ' + String(detail).split('\n').join('\n         ') : '')); }
}
const q = async (db, sql, params) => (await db.query(sql, params)).rows;
const one = async (db, sql, params) => (await q(db, sql, params))[0];
const val = async (db, sql, params) => { const r = await one(db, sql, params); return r ? Object.values(r)[0] : null; };
const j = x => JSON.stringify(x);
let BASE = null;   // the database's own current_date
const ago = n => { const d = new Date(BASE + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

let uidN = 0; const uids = {};
async function asAthlete(db, id) {
  if (!uids[id]) {
    uids[id] = '20000000-0000-4000-8000-' + String(++uidN).padStart(12, '0');
    await q(db, `insert into auth.users (id, email) values ($1, $2)`, [uids[id], `athlete.${id}@amirardekani.com`]);
    await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [uids[id], id]);
  }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [j({ sub: uids[id], role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
}
const asCoach = db => q(db, `select set_config('request.jwt.claims', $1, false)`, [COACH_JWT]);
const mkSets = sets => sets.map(([w, n, r]) => ({ w: String(w), n, r: String(r), d: true }));
const E = (ex, id, sets) => ({ ex, block: 'Main', reps: String(sets[0][1]), sets: mkSets(sets), note: '', exId: id });
const SQ = s => E('Back Squat', 'barbell-back-squat', s), BP = s => E('Bench Press', 'barbell-bench-press', s), DL = s => E('Deadlift', 'deadlift', s);
const save = async (db, id, dayNo, onAgo, log) => {
  await asAthlete(db, id);
  await q(db, `select public.save_session($1, $2, $3, $4::date, $5::jsonb, null)`, [id, 'Zed ' + id, dayNo, ago(onAgo), j({ status: 'Complete', session_rpe: 7, duration_min: 50, summary: 'x', log })]);
};
const SPINE = [['barbell-back-squat', 'Back Squat', ['back squat'], 'squat'], ['barbell-bench-press', 'Bench Press', [], 'push-horizontal'], ['deadlift', 'Deadlift', [], 'hinge'], ['overhead-press', 'Overhead Press', [], 'push-vertical']];

async function mk() {   // snapshot + version 17 + stage161..163 + the Spine, as rehearse_records_switch.mjs's mk()
  const db = await openDb();
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [j({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 1400)`);
  const REV = process.env.RULES_REV || 'c493a2b2';
  const P = JSON.parse(seedFrom(filesAt(REV), ['--json']));
  if (P.version !== 17) throw new Error(REV + ' holds rulebook version ' + P.version + ', not 17');
  await q(db, `insert into public.career_rules (version, rules, source, loaded_at) values ($1, $2::jsonb, 'rehearsal', now())`, [P.version, j(P.rules)]);
  await q(db, `insert into public.career_catalogue (kind, id, body, version, loaded_at) select x.kind, x.id, x.body, $2, now() from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [j(P.catalogue), P.version]);
  for (const f of ['stage161_keep_log_ids.sql', 'stage162_keep_record_ids.sql', 'stage163_record_engine.sql', 'stage164_records_switch.sql']) await runSql(db, read(path.join(ROOT, 'supabase', f)), f);
  for (const [id, name, aliases, pattern] of SPINE)
    await q(db, `insert into public.exercises (id, name, aliases, pattern, impact, equipment, qualities, status) values ($1, $2, $3::text[], $4, 'none', '{barbell}', '{strength}', 'approved')`, [id, name, aliases, pattern]);
  const dir = filesAt(null);
  withRulebook(dir, t => t.replace(/^starts_on = "[^"]*"/m, `starts_on = "${ago(0)}"`));
  const r = (await one(db, seedSql(seedFrom(dir)))).r;
  if (!r || r.version !== 18) throw new Error('the version 18 seed did not go: ' + j(r));
  await q(db, `update public.career_rules set starts_on = ($1::date) where version = 18`, [ago(40)]);   // the cutoff: today - 40
  return db;
}
async function profile(db, id) { await asCoach(db); return (await one(db, `select public.get_profile($1) as p`, [id])).p; }

async function main() {
  { const d0 = await openDb(); BASE = String((await d0.query(`select current_date::text as d`)).rows[0].d); await d0.close?.(); }
  console.log('database today: ' + BASE);
  const db = await mk(), ID = 'zz_h';
  // before the cutoff: the baseline sessions
  await save(db, ID, 1, 60, [SQ([[100, 5, 8]]), BP([[60, 8, 8]]), DL([[120, 5, 8]])]);
  await q(db, `insert into public.programs (athlete_id, data) values ($1, $2::jsonb)`, [ID, j({
    athlete: { firstName: 'Zed', lastName: ID }, currentCycleIndex: 1,
    cycles: [{ num: 1, startDate: ago(90), endDate: ago(31) }, { num: 2, startDate: ago(30), endDate: ago(2) }],
    workouts: { days: [1, 2, 3].map(i => ({ id: i, blocks: [{ exercises: [{ type: 'standard', name: 'Back Squat' }] }] })) }, programHistory: [{ id: 'prog1', days: [{}, {}, {}] }] })]);
  // after the cutoff: cycle 1 lifetime bests 35 days ago (engine records); cycle 2 lighter, then cycle bests 27 and 3 days ago; a new squat record 3 days ago
  await save(db, ID, 1, 35, [SQ([[120, 5, 8]]), BP([[70, 8, 8]]), DL([[140, 5, 8]])]);
  await save(db, ID, 2, 29, [BP([[55, 8, 8]]), DL([[100, 5, 8]])]);
  await save(db, ID, 2, 27, [BP([[62, 8, 8]])]);
  await save(db, ID, 3, 3, [SQ([[125, 5, 8]]), DL([[110, 5, 8]])]);
  // an old-rule record exactly as version 17's career_derive() filed it (ref lift|day, value { lift, kg }): with a cutoff in force the old rule builds
  // none any more and never touches a day before it, so it is inserted straight (a row like the live project's 14 old ones)
  await q(db, `insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1, 'personal_best', $2, $3::date, $4::jsonb, 'server')`,
          [ID, 'Overhead Press|' + ago(50), ago(50), j({ lift: 'Overhead Press', kg: 70 })]);
  const facts = async () => (await q(db, `select kind, day::text as day, ref, value from public.career_facts where athlete_id = $1 and void_at is null and kind in ('personal_best','cycle_best') order by day, ref`, [ID]));
  const nFacts = async () => Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = $1`, [ID]));
  const f0 = await facts();
  console.log('  live pb/cb facts: ' + j(f0.map(f => [f.kind, f.day === ago(35) ? '35d' : f.day === ago(3) ? '3d' : f.day === ago(27) ? '27d' : f.day, f.value.lift])));
  ok(f0.some(f => f.kind === 'personal_best' && f.day === ago(35)) && f0.some(f => f.kind === 'personal_best' && f.day === ago(3)), 'setup: personal_best facts 35 and 3 days ago exist');
  const old = f0.find(f => f.kind === 'personal_best' && f.day === ago(50));
  const cbOld = f0.find(f => f.kind === 'cycle_best' && f.day < ago(14));
  console.log(`  setup: old-rule record ${old ? 'made (' + j(old.value) + ')' : 'NOT made'}; old cycle best ${cbOld ? 'made' : 'NOT made'}; recent cycle best ${f0.some(f => f.kind === 'cycle_best' && f.day >= ago(14)) ? 'made' : 'NOT made'}`);

  // ---- a. before stage166
  const before = await profile(db, ID), x0 = await nFacts();
  const nPb = Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = $1 and kind = 'personal_best' and void_at is null`, [ID]));
  ok(!before.records.some(r => r.day === ago(35)), 'a) BEFORE: records lacks the 35-day-old personal_best');
  ok(before.records.length < nPb + 1 && before.records.filter(r => !r.cycle_best).length < nPb, `a) BEFORE: fewer personal records listed than live (${before.records.filter(r => !r.cycle_best).length} of ${nPb})`);

  // ---- b. stage166, the whole file, twice
  const s166 = read(path.join(ROOT, 'supabase', 'stage166_records_kept.sql'));
  await runSql(db, s166, 'stage166'); await runSql(db, s166, 'stage166 again');
  ok(true, 'b) stage166 ran twice without an error (its DO verify block passed both times)');
  const after = await profile(db, ID);
  const pbList = after.records.filter(r => !r.cycle_best);
  ok(pbList.length === nPb && nPb >= 3, `b) AFTER: records lists every live personal_best (${pbList.length} = ${nPb})`);
  ok(pbList.some(r => r.day === ago(35)), 'b) AFTER: the 35-day-old personal_best is listed');
  ok(!after.records.some(r => r.cycle_best && r.day < ago(14)), 'b) AFTER: no cycle_best older than 14 days' + (cbOld ? ` (the one from ${cbOld.day} is held back)` : ' (no old cycle best was made: only the recent rule is shown)'));
  ok(after.records.filter(r => r.cycle_best).length === before.records.filter(r => r.cycle_best).length, 'b) AFTER: the cycle bests listed are the same as before');
  ok(after.records.filter(r => r.day < ago(14)).every(r => !('xp' in r)), 'b) AFTER: every entry older than 14 days has no xp key');
  const rec0 = before.records.filter(r => r.day >= ago(14)), rec1 = after.records.filter(r => r.day >= ago(14));
  ok(rec0.length > 0 && j(rec0) === j(rec1), `b) AFTER: the entries inside 14 days are byte-identical to before (${rec1.length})`, j(rec0) + '\n' + j(rec1));
  const rest = p => { const { records, ...o } = p; return j(o); };
  ok(rest(before) === rest(after), 'b) AFTER: every other top-level key of get_profile is identical');
  ok(await nFacts() === x0, `b) career_facts row count unchanged (${x0})`);
  ok(j([before.career, before.numbers]) === j([after.career, after.numbers]), 'b) XP and level (career, numbers) unchanged: ' + j(after.career));
  // ---- c. the old-rule record
  if (old) { const r = after.records.find(r => r.day === ago(50)); ok(r && r.kg === old.value.kg && !('xp' in r), `c) the old-rule record is listed with kg (${j(r)})`); }
  else console.log('  SKIP c) no old-rule personal_best was made (the insert did not survive a profile read)');
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
