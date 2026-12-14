// Records 2C: the record engine pays (rulebook version 18 + supabase/stage164_records_switch.sql), rehearsed away from the live project on PGlite.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_records_switch.mjs
//
// How the CURRENT rulebook (version 17, both switches on) is reached on a fresh database: the live structure (supabase/schema_snapshot.sql), then the
// rulebook and catalogue of the COMMITTED career files (git HEAD: version 17, xp and catalogue switches on since 2026-10-18) read with that
// commit's own career_seed.py --json and INSERTED straight into career_rules / career_catalogue (the way rehearse_d20.mjs does it: a seed of a
// first rulebook with both switches already on is refused by career_seed() itself). Version 18 is then seeded for real with the working files
// through career_seed() (D20 check, backfill and all), starts_on = today.
//
// Three databases (each its own PGlite):
//   1. THE GO-DAY: made-up athletes with history BEFORE the switch (sessions, `_1rm` lists, a cycle with effort wins, recent records that queued
//      a crew push), stage161-163, a snapshot of their facts, awards and profile XP, stage164 twice, version 18 seeded today (cutoff = today).
//      (a): everything before the cutoff is byte-identical; a record from today on is paid by the engine; a late pre-cutoff save writes nothing.
//   2. THE ENGINE PAYING: the same up to the seed, then the cutoff is moved back to today - 40 with a direct UPDATE of career_rules.starts_on (a seed
//      refuses any older day, as rehearse_catalogue.mjs's go-day device does), so there are days after the cutoff to work with. (b) to (g).
//   3. THE NUMBERS: three made-up lifters (light, typical, heavy; 40 / 80 / 120 sessions) under the old rule (flat 150 per personal best from the
//      phone's `_1rm` entries, effort wins 200) and then, the same sessions, under the new one (cutoff moved to before the first). (h). And a
//      400-session athlete for the timings, before stage164, with it, and with the cutoff on. (i).
// Exit code 1 if anything failed.
import path from 'node:path';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { ROOT, filesAt, seedFrom, seedSql, withRulebook } from './rehearse_lib.mjs';

const COACH_JWT = JSON.stringify({ email: 'amirardekanian@gmail.com', role: 'authenticated', sub: '00000000-0000-4000-8000-00000000c0c0' });
let passed = 0, failed = 0;
const T0 = Date.now();
const say = s => console.log(s);
const step = s => console.error(`[${Math.round((Date.now() - T0) / 1000)}s] ${s}`);
function ok(cond, what, detail) {
  if (cond) { passed++; console.log('  ok   ' + what); }
  else { failed++; console.log('  FAIL ' + what + (detail ? '\n         ' + String(detail).split('\n').join('\n         ') : '')); }
}
const q = async (db, sql, params) => (await db.query(sql, params)).rows;
const one = async (db, sql, params) => (await q(db, sql, params))[0];
const val = async (db, sql, params) => { const r = await one(db, sql, params); return r ? Object.values(r)[0] : null; };
const ymd = d => d.toISOString().slice(0, 10);
let BASE = null;   // the database's own current_date (set in main), never a fixed day
const ago = n => { const d = BASE ? new Date(BASE + 'T00:00:00Z') : new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };
const j = x => JSON.stringify(x);
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

// ---------------------------------------------------------------------------------------------------------- doors
let uidN = 0;
const uids = {};
async function asAthlete(db, id) {
  if (!uids[id]) {
    uids[id] = '20000000-0000-4000-8000-' + String(++uidN).padStart(12, '0');
    await q(db, `insert into auth.users (id, email) values ($1, $2)`, [uids[id], `athlete.${id}@amirardekani.com`]);
    await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [uids[id], id]);
  }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [j({ sub: uids[id], role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
}
const asCoach = db => q(db, `select set_config('request.jwt.claims', $1, false)`, [COACH_JWT]);
const mkSets = sets => sets.map(([w, n, r]) => ({ w: String(w), n, r: r === undefined || r === '' ? '' : String(r), d: true }));
const E = (ex, sets, o = {}) => Object.assign({ ex, block: 'Main', reps: String(sets[0][1]), sets: mkSets(sets), note: '' }, o.id ? { exId: o.id } : {});
const SQ = sets => E('Back Squat', sets, { id: 'barbell-back-squat' });
const BP = sets => E('Bench Press', sets, { id: 'barbell-bench-press' });
const DL = sets => E('Deadlift', sets, { id: 'deadlift' });
const RW = sets => E('Row', sets, { id: 'barbell-row' });
const OP = sets => E('Overhead Press', sets, { id: 'overhead-press' });
const FS = sets => E('Front Squat', sets, { id: 'front-squat' });
const LOGDEF = { status: 'Complete', session_rpe: 7, duration_min: 50, summary: 'x' };
const save = async (db, id, dayNo, onAgo, log) => {
  await asAthlete(db, id);
  await q(db, `select public.save_session($1, $2, $3, $4::date, $5::jsonb, null)`, [id, 'Zed ' + id, dayNo, ago(onAgo), j({ ...LOGDEF, log })]);
};
const saveRecs = async (db, id, recs) => {
  await asAthlete(db, id);
  await q(db, `select public.save_progress($1, 'Zed', $2::jsonb, null, null)`, [id, j({ [id + '_1rm']: j(recs) })]);
};
const SPINE = [
  ['barbell-back-squat', 'Back Squat', ['back squat'], 'squat', 'none', ['barbell', 'rack'], ['strength']],
  ['barbell-bench-press', 'Bench Press', [], 'push-horizontal', 'none', ['barbell', 'bench'], ['strength']],
  ['deadlift', 'Deadlift', [], 'hinge', 'none', ['barbell'], ['strength']],
  ['barbell-row', 'Row', [], 'pull-horizontal', 'none', ['barbell'], ['strength']],
  ['goblet-squat', 'Goblet Squat', [], 'squat', 'none', ['dumbbell'], ['strength']],
  ['overhead-press', 'Overhead Press', ['Barbell Overhead Press'], 'push-vertical', 'none', ['barbell'], ['strength']],
  ['front-squat', 'Front Squat', [], 'squat', 'none', ['barbell'], ['strength']],
];
const progDay = (id, exs) => ({ id, blocks: [{ exercises: exs }] });
async function program(db, id, cycles, dayExs) {   // cycles: [[startAgo, endAgo], ...]
  await q(db, `insert into public.programs (athlete_id, data) values ($1, $2::jsonb) on conflict (athlete_id) do update set data = excluded.data`, [id, j({
    athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: cycles.length - 1,
    cycles: cycles.map((c, i) => ({ num: i + 1, startDate: ago(c[0]), endDate: ago(c[1]) })),
    workouts: { days: dayExs.map((exs, i) => progDay(i + 1, exs)) }, programHistory: cycles.slice(0, -1).map((c, i) => ({ id: 'prog' + (i + 1), days: dayExs.map(() => ({})) })) })]);
}
const PLAN3 = [[{ type: 'standard', name: 'Back Squat' }], [{ type: 'standard', name: 'Row' }], [{ type: 'standard', name: 'Deadlift' }]];

// ---------------------------------------------------------------------------------------------------------- the database
// version 17 (both switches on) + stage161..163, the Spine, a push subscriber (so the crew trigger queues), and an athlete helper for consent
async function mk() {
  uidN = 0; for (const k of Object.keys(uids)) delete uids[k];
  const db = await openDb();
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [j({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 1400)`);
  // version 17 as committed before Phase 2C (c493a2b2; RULES_REV picks another commit), inserted as the rehearse_d20.mjs does. It read git HEAD
  // until 2C itself was committed (2026-12-14), and HEAD has held version 18 since.
  const REV = process.env.RULES_REV || 'c493a2b2';
  const P = JSON.parse(seedFrom(filesAt(REV), ['--json']));
  if (P.version !== 17) throw new Error(REV + ' holds rulebook version ' + P.version + ', not 17: this rehearsal starts from version 17');
  await q(db, `insert into public.career_rules (version, rules, source, loaded_at) values ($1, $2::jsonb, 'rehearsal', now())`, [P.version, j(P.rules)]);
  await q(db, `insert into public.career_catalogue (kind, id, body, version, loaded_at) select x.kind, x.id, x.body, $2, now() from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [j(P.catalogue), P.version]);
  for (const f of ['stage161_keep_log_ids.sql', 'stage162_keep_record_ids.sql', 'stage163_record_engine.sql']) await runSql(db, read(path.join(ROOT, 'supabase', f)), f);
  for (const [id, name, aliases, pattern, impact, equipment, qualities] of SPINE)
    await q(db, `insert into public.exercises (id, name, aliases, pattern, impact, equipment, qualities, status) values ($1, $2, $3::text[], $4, $5, $6::text[], $7::text[], 'approved')`, [id, name, aliases, pattern, impact, equipment, qualities]);
  await q(db, `insert into public.push_subs (endpoint, athlete_id, p256dh, auth) values ('https://push.example/zz', 'zz_sub', 'k', 'a')`);   // somebody is subscribed: the crew trigger now queues
  return db;
}
async function crewYes(db, id) {
  await q(db, `insert into public.crew_consent (athlete_id, answer, name, under13, answered_at, first_yes_at, yes_since) values ($1, 'yes', $1, false, now(), now(), now()) on conflict (athlete_id) do nothing`, [id]);
}
const stage164 = () => read(path.join(ROOT, 'supabase', 'stage164_records_switch.sql'));
async function apply164(db) { const s = stage164(); await runSql(db, s, 'stage164'); await runSql(db, s, 'stage164 again'); }
async function seed18(db) {   // the working career files, version 18, starts_on = today, through the real career_seed()
  const dir = filesAt(null);
  withRulebook(dir, t => t.replace(/^starts_on = "[^"]*"/m, `starts_on = "${ago(0)}"`));
  const r = (await one(db, seedSql(seedFrom(dir)))).r;
  if (!r || r.version !== 18) throw new Error('the version 18 seed did not go: ' + j(r));
  return r;
}
const moveCutoff = (db, n) => q(db, `update public.career_rules set starts_on = ($1::date) where version = 18`, [ago(n)]);

// ---------------------------------------------------------------------------------------------------------- readers
const pbs = async (db, id) => (await q(db, `select f.ref, f.day::text as day, f.value, f.void_at is not null as voided, f.updated_at::text as upd,
                                                  coalesce((select p.xp from public.career_facts_paid(f.athlete_id) p where p.kind = f.kind and p.ref = f.ref), 0)::float as xp
                                             from public.career_facts f where f.athlete_id = $1 and f.kind = 'personal_best' order by f.day, f.ref`, [id]));
const livePb = async (db, id) => (await pbs(db, id)).filter(r => !r.voided);
const kindXp = async (db, id, kind, from = null, to = null) => Number(await val(db, `select coalesce(sum(xp), 0)::float from public.career_facts_paid($1) where kind = $2 and day between coalesce($3::date, '-infinity') and coalesce($4::date, 'infinity')`, [id, kind, from, to]));
const totalXp = async (db, id) => Number(await val(db, `select coalesce(sum(xp), 0)::float from public.career_facts_paid($1)`, [id]));
async function profile(db, id) { await asCoach(db); return (await one(db, `select public.get_profile($1) as p`, [id])).p; }
async function derive(db, id) { await q(db, `select public.career_derive($1)`, [id]); }
const pushN = async (db, id) => Number(await val(db, `select count(*)::int from public.crew_push_q where athlete_id = $1`, [id]));
// everything a switch must not move for a day before the cutoff: every fact (all kinds) dated before it, whole rows, and every award
async function freeze(db, id, before) {
  const facts = (await q(db, `select to_jsonb(f)::text as t from public.career_facts f where f.athlete_id = $1 and f.day < $2::date order by f.kind, f.ref`, [id, before])).map(r => r.t);
  const awards = (await q(db, `select to_jsonb(a)::text as t from public.career_awards a where a.athlete_id = $1 order by a.award_id`, [id])).map(r => r.t);
  const paid = Number(await val(db, `select coalesce(sum(xp), 0)::float from public.career_facts_paid($1) where day < $2::date`, [id, before]));
  const prof = await profile(db, id);
  return { facts, awards, paid, career: j(prof.career), nfacts: facts.length, nawards: awards.length, push: await pushN(db, id) };
}

// ======================================================================================================== 1. the go-day
async function goDay() {
  say('\n=== 1. THE GO-DAY: history before the switch, stage164 twice, version 18 seeded today (cutoff = today) ===');
  const db = await mk();
  const ids = ['zz_g1', 'zz_g2', 'zz_gtoday'];
  for (const id of ids) await crewYes(db, id);
  // zz_g1: two cycles (effort wins in both), squat and bench records, auto entries in the Personal Records list (the old rule's personal bests),
  //        recent ones that queued a crew push
  await program(db, 'zz_g1', [[110, 56], [48, 2]], PLAN3);
  for (const [on, dayNo, sq, bp] of [[105, 1, [80, 5, 8], [60, 8, 8]], [95, 1, [85, 5, 8], [62.5, 8, 8]], [62, 1, [90, 5, 8], [65, 8, 8]], [45, 1, [105, 5, 8], [67.5, 8, 8]],
                                     [30, 1, [107.5, 5, 8], [70, 8, 8]], [20, 1, [110, 5, 8], [72.5, 8, 8]], [10, 1, [112.5, 5, 8], [75, 8, 8]], [3, 1, [115, 5, 8], [77.5, 8, 8]]])
    await save(db, 'zz_g1', dayNo, on, [SQ([sq]), BP([bp])]);
  await saveRecs(db, 'zz_g1', [
    { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 100, w: 80, r: 5, rpe: 8, d: ago(105), t: 0, auto: true }, { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 105, w: 85, r: 5, rpe: 8, d: ago(95), t: 0, auto: true },
    { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 122.5, w: 105, r: 5, rpe: 8, d: ago(45), t: 0, auto: true }, { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 127.5, w: 110, r: 5, rpe: 8, d: ago(20), t: 0, auto: true },
    { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 135, w: 115, r: 5, rpe: 8, d: ago(3), t: 0, auto: true },
    { lift: 'Bench Press', exId: 'barbell-bench-press', kg: 75, w: 60, r: 8, rpe: 8, d: ago(105), t: 0, auto: true }, { lift: 'Bench Press', exId: 'barbell-bench-press', kg: 82.5, w: 67.5, r: 8, rpe: 8, d: ago(45), t: 0, auto: true },
    { lift: 'Bench Press', exId: 'barbell-bench-press', kg: 95, w: 77.5, r: 8, rpe: 8, d: ago(3), t: 0, auto: true }]);
  // zz_g2: sessions only (the old rule found no personal best)
  for (const [on, sq] of [[70, 100], [50, 102.5], [30, 105], [12, 107.5]]) await save(db, 'zz_g2', 1, on, [SQ([[sq, 5, 8]]), DL([[sq + 20, 5, 8]])]);
  // zz_gtoday: an old-rule personal best dated TODAY (the cutoff day itself)
  for (const [on, bp] of [[30, 60], [10, 62.5], [0, 65]]) await save(db, 'zz_gtoday', 1, on, [BP([[bp, 8, 8]])]);
  await saveRecs(db, 'zz_gtoday', [{ lift: 'Bench Press', exId: 'barbell-bench-press', kg: 80, w: 60, r: 8, rpe: 8, d: ago(30), t: 0, auto: true }, { lift: 'Bench Press', exId: 'barbell-bench-press', kg: 82.5, w: 62.5, r: 8, rpe: 8, d: ago(10), t: 0, auto: true },
                                  { lift: 'Bench Press', exId: 'barbell-bench-press', kg: 85, w: 65, r: 8, rpe: 8, d: ago(0), t: 0, auto: true }]);
  for (const id of ids) await derive(db, id);

  const before = {};
  for (const id of ids) before[id] = await freeze(db, id, ago(0));
  const pbBefore = {}; for (const id of ids) pbBefore[id] = await livePb(db, id);
  say(`   before: ${ids.map(id => `${id} ${before[id].nfacts} facts/${before[id].nawards} awards/${pbBefore[id].length} personal bests/${before[id].push} pushes`).join(' · ')}; zz_g1 career block ${before.zz_g1.career}`);
  ok(pbBefore.zz_g1.length === 6 && pbBefore.zz_gtoday.length === 2 && pbBefore.zz_g2.length === 0, `the old rule made its personal bests: zz_g1 6 (squat 4, bench 2: ${j(pbBefore.zz_g1.map(r => r.day + ' ' + r.ref))}), zz_gtoday 2, zz_g2 0`);
  ok(before.zz_g1.push >= 1, `the recent old personal bests queued crew pushes (zz_g1 ${before.zz_g1.push})`);
  const effBefore = await kindXp(db, 'zz_g1', 'effort_win');
  ok(effBefore >= 200, `zz_g1 holds an effort win paid 200 before the switch (${effBefore})`);

  // --- the switch
  await apply164(db);
  say('   stage164 applied twice: no error');
  ok((await one(db, `select has_function_privilege('anon', 'public.career_derive(text)', 'execute') as a, has_function_privilege('authenticated', 'public.career_derive(text)', 'execute') as b, has_function_privilege('service_role', 'public.career_derive(text)', 'execute') as c,
                            has_function_privilege('anon', 'public.get_profile(text)', 'execute') as d, has_function_privilege('authenticated', 'public.get_profile(text)', 'execute') as e`)) .c === true, 'grants as before: career_derive() service_role only');
  const g = await one(db, `select has_function_privilege('anon', 'public.career_derive(text)', 'execute') as a, has_function_privilege('authenticated', 'public.career_derive(text)', 'execute') as b, has_function_privilege('anon', 'public.get_profile(text)', 'execute') as d, has_function_privilege('authenticated', 'public.get_profile(text)', 'execute') as e`);
  ok(!g.a && !g.b && !g.d && g.e, 'grants as before: nobody anonymous; get_profile() for the signed-in athlete');
  // stage164 with version 17 only (no cutoff yet): nothing moves
  const mid = {}; for (const id of ids) mid[id] = await freeze(db, id, ago(0));
  ok(ids.every(id => j(mid[id]) === j(before[id])), 'stage164 alone (no version 18 yet, so no cutoff): every fact, award, XP and profile exactly as before');
  const r18 = await seed18(db);
  say(`   version 18 seeded today: ${j({ version: r18.version, switch: r18.switch, backfill: r18.backfill && (r18.backfill.athletes ?? r18.backfill) })}`);
  const after = {}; for (const id of ids) after[id] = await freeze(db, id, ago(0));
  for (const id of ids) {
    const b = before[id], a = after[id];
    const dif = b.facts.length === a.facts.length && b.facts.every((x, i) => x === a.facts[i]);
    ok(dif, `(a) ${id}: all ${b.nfacts} facts dated before the cutoff (every kind, whole rows) are byte-identical after the switch`, dif ? '' : j(b.facts.filter(x => !a.facts.includes(x))) + '\n--\n' + j(a.facts.filter(x => !b.facts.includes(x))));
    ok(j(b.awards) === j(a.awards), `(a) ${id}: its ${b.nawards} awards are byte-identical (nothing minted from pre-cutoff work)`);
    ok(b.paid === a.paid, `(a) ${id}: XP from pre-cutoff facts unchanged (${a.paid})`);
    ok(b.career === a.career, `(a) ${id}: get_profile()->career identical`, b.career + '\n' + a.career);
  }
  ok(after.zz_g1.push === before.zz_g1.push && after.zz_g2.push === before.zz_g2.push, `(a) no crew push row for a pre-cutoff record (zz_g1 ${before.zz_g1.push} -> ${after.zz_g1.push}, zz_g2 ${before.zz_g2.push} -> ${after.zz_g2.push})`);
  const pbAfter = await livePb(db, 'zz_g1');
  ok(j(pbAfter.map(r => [r.ref, r.day, r.xp, r.upd])) === j(pbBefore.zz_g1.map(r => [r.ref, r.day, r.xp, r.upd])), '(a) zz_g1: its six personal bests are untouched, even their updated_at (150 each)');
  ok(await kindXp(db, 'zz_g1', 'effort_win') === effBefore, `(a) zz_g1's effort wins still pay ${effBefore} (dated before the cutoff)`);
  // the cutoff day itself
  const gt = await pbs(db, 'zz_gtoday');
  const todayLive = gt.filter(r => !r.voided && r.day === ago(0)), todayVoid = gt.filter(r => r.voided);
  say(`   the cutoff day: zz_gtoday's old-rule personal best of today: ${j(todayVoid.map(r => r.ref))} voided; the engine's: ${j(todayLive.map(r => [r.ref, r.xp]))}; pushes ${before.zz_gtoday.push} -> ${after.zz_gtoday.push}`);
  ok(todayVoid.length === 1 && todayLive.length === 1 && todayLive[0].xp === 150 && /^id:barbell-bench-press\|/.test(todayLive[0].ref),
     'the fact dated TODAY (the cutoff day) is the engine\'s from the switch on: the old-rule one voided, the engine\'s paid 150 (an old-rule fact of the cutoff day is replaced, not frozen)');
  ok((await pbs(db, 'zz_gtoday')).filter(r => r.day < ago(0) && !r.voided).length === 1, 'zz_gtoday: its older old-rule personal best (10 days ago) stays');

  // --- after the switch, the engine pays; a late save of a pre-cutoff session writes nothing; a late old-style entry writes nothing
  await save(db, 'zz_g1', 1, 0, [SQ([[120, 5, 8]]), BP([[80, 8, 8]])]);
  let live = (await livePb(db, 'zz_g1')).filter(r => r.day === ago(0));
  ok(live.length === 2 && j(live.map(r => r.xp)) === j([150, 125]), `a session saved today: two records, one fact each, 150 + 125 (${j(live.map(r => [r.ref, r.xp]))})`);
  const nBefore = (await pbs(db, 'zz_g1')).length;
  await save(db, 'zz_g1', 1, 20, [SQ([[117.5, 5, 8]]), BP([[72.5, 8, 8]])]);   // the d20 session corrected upwards: a record by the engine's reading, dated before the cutoff
  await saveRecs(db, 'zz_g1', [...JSON.parse(await val(db, `select data ->> 'zz_g1_1rm' from public.athlete_progress where athlete_id = 'zz_g1'`)),
                              { lift: 'Deadlift', exId: 'deadlift', kg: 130, w: 100, r: 5, rpe: 8, d: ago(25), t: 0, auto: true }, { lift: 'Deadlift', exId: 'deadlift', kg: 140, w: 110, r: 5, rpe: 8, d: ago(15), t: 0, auto: true }]);
  ok((await pbs(db, 'zz_g1')).length === nBefore, 'a pre-cutoff session saved late, and two late old-style entries in the Personal Records list, create no personal_best fact (frozen, and nothing inserted before the cutoff)');
  const pbOnly = f => f.filter(t => JSON.parse(t).kind === 'personal_best');
  ok(j(pbOnly((await freeze(db, 'zz_g1', ago(0))).facts)) === j(pbOnly(before.zz_g1.facts)), 'and every personal_best fact before the cutoff is still byte-identical (other kinds, such as an effort win, may follow a corrected session as they always did)');
  // get_profile for everyone
  for (const id of ids) { const p = await profile(db, id); ok(p.ready === true && Array.isArray(p.records), `get_profile('${id}') answers, with a records list (${p.records.length})`); }
  await db.close?.();
}

// ======================================================================================================== 2. the engine paying
async function paying() {
  say('\n=== 2. THE ENGINE PAYING: cutoff moved back to today - 40 (a direct update of career_rules.starts_on) ===');
  const db = await mk();
  const A = ['zz_b', 'zz_c', 'zz_d', 'zz_x', 'zz_f', 'zz_e'];
  for (const id of ['zz_f', 'zz_d']) await crewYes(db, id);
  // before the switch (version 17): the baselines, older than the cutoff-to-be, and the first cycle of zz_e
  for (const id of ['zz_b', 'zz_d', 'zz_x', 'zz_f']) await save(db, id, 1, 60, [SQ([[100, 5, 8]]), BP([[60, 8, 8]]), DL([[120, 5, 8]]), RW([[60, 8, 8]]), OP([[40, 8, 8]]), FS([[70, 5, 8]])]);
  await program(db, 'zz_e', [[130, 70], [60, 2]], PLAN3);
  await save(db, 'zz_e', 1, 120, [SQ([[80, 5, 8]])]); await save(db, 'zz_e', 1, 80, [SQ([[90, 5, 8]])]); await save(db, 'zz_e', 1, 55, [SQ([[100, 5, 8]])]);
  await derive(db, 'zz_e');
  const effOld = (await q(db, `select ref, day::text as day, xp::float from public.career_facts_paid('zz_e') where kind = 'effort_win'`));
  ok(effOld.length === 1 && effOld[0].xp === 200, `zz_e before the switch: one effort win (cycle 1), 200 (${j(effOld)})`);
  await apply164(db);
  await seed18(db);
  await moveCutoff(db, 40);
  say(`   rulebook ${await val(db, `select max(version) from public.career_rules`)} in force, cutoff ${await val(db, `select starts_on::text from public.career_rules where version = 18`)}`);
  ok(await val(db, `select min(r.starts_on)::text from public.career_rules r where r.rules #>> '{fact,personal_best,xp_from}' = 'value'`) === ago(40), 'the cutoff is the starts_on of the earliest version with personal_best paid from its value');
  for (const id of A) await derive(db, id);

  // ---- b. one personal_best per exercise per session, 150/125/100/75/50/0
  say('\n  b. new sessions after the cutoff');
  await save(db, 'zz_b', 2, 30, [SQ([[105, 5, 8]])]);                       // one record
  await save(db, 'zz_b', 3, 5, [SQ([[110, 5, 8]]), BP([[65, 8, 8]]), DL([[130, 5, 8]]), RW([[65, 8, 8]]), OP([[45, 8, 8]]), FS([[75, 5, 8]])]);   // six records
  let pb = await livePb(db, 'zz_b');
  const s1 = pb.filter(r => r.day === ago(30)), s6 = pb.filter(r => r.day === ago(5));
  ok(s1.length === 1 && s1[0].xp === 150, `a session with one record: one fact, 150 (${j(s1.map(r => [r.ref, r.xp]))})`);
  ok(s6.length === 6 && j(s6.map(r => r.xp).sort((a, c) => c - a)) === j([150, 125, 100, 75, 50, 0]) && s6.reduce((a, r) => a + r.xp, 0) === 500,
     `a session with six records: six facts (one per exercise), priced 150/125/100/75/50/0, totalling 500`, j(s6.map(r => [r.ref, r.xp])));
  ok(j(s6.map(r => r.ref)) === j(s6.map(r => r.ref).slice().sort()), 'one ref per exercise per session: ex_key|day|plan_day', j(s6.map(r => r.ref)));
  const byKey = Object.fromEntries(s6.map(r => [r.ref.split('|')[0], r.xp]));
  ok(byKey['id:barbell-back-squat'] === 150 && byKey['id:barbell-bench-press'] === 125 && byKey['id:barbell-row'] === 100 && byKey['id:deadlift'] === 75 && byKey['id:front-squat'] === 50 && byKey['id:overhead-press'] === 0,
     'in the order the engine ranks them (session order, then ex_key)', j(byKey));
  const v6 = s6.find(r => r.ref.startsWith('id:barbell-back-squat')).value;
  ok(Array.isArray(v6.kinds) && v6.lift === 'Back Squat' && v6.w === 110 && v6.n === 5 && v6.exId === 'barbell-back-squat' && v6.xp === 150 && v6.plan_day === 3 && v6.prev, `the value holds lift, kinds, w, n, rpe, est, prev, exId, plan_day, xp: ${j(v6)}`);
  const tot6 = await kindXp(db, 'zz_b', 'personal_best', ago(5), ago(5));
  ok(tot6 === 500, `career_facts_paid prices the day at 500 through the new version (${tot6})`);
  // a pre-cutoff old-style fact still gets the old price: zz_g1 covers it in section 1

  // retest: the record that is a retest pays 0 and retest_beaten pays 300
  await program(db, 'zz_c', [[90, 56], [48, 0]], [[{ type: 'standard', name: 'Back Squat', test: '3RM' }], [{ type: 'standard', name: 'Row' }], [{ type: 'standard', name: 'Deadlift' }]]);
  await saveRecs(db, 'zz_c', [{ lift: 'Back Squat', exId: 'barbell-back-squat', kg: 120, w: 100, r: 5, rpe: 8, d: ago(30), t: 1 }]);
  await save(db, 'zz_c', 1, 20, [SQ([[100, 5, 8]]), BP([[60, 8, 8]])]);
  await save(db, 'zz_c', 1, 1, [SQ([[110, 3, 9]]), BP([[65, 8, 8]])]);
  pb = await livePb(db, 'zz_c');
  const rt = pb.find(r => r.ref.startsWith('id:barbell-back-squat')), bn = pb.find(r => r.ref.startsWith('id:barbell-bench-press'));
  const rb = await q(db, `select day::text as day, xp::float from public.career_facts_paid('zz_c') where kind = 'retest_beaten'`);
  ok(rt && rt.xp === 0 && rt.value.retest === true && bn && bn.xp === 150, `the retest squat record pays 0 (flagged retest) and takes no slot: the bench record beside it is 150 (${j(pb.map(r => [r.ref, r.xp, r.value.retest]))})`);
  ok(rb.length === 1 && rb[0].xp === 300 && rb[0].day === ago(1), `retest_beaten pays 300 that day (${j(rb)}): the lift's session is worth 300 + 150`);

  // effort wins
  await save(db, 'zz_e', 1, 40, [SQ([[100, 5, 8]])]);   // before the cutoff? -40 is the cutoff day itself: part of cycle 2's history
  await save(db, 'zz_e', 1, 20, [SQ([[110, 5, 8]])]);
  const eff = await q(db, `select ref, day::text as day, xp::float from public.career_facts_paid('zz_e') where kind = 'effort_win' order by day`);
  ok(eff.length === 2 && eff[0].xp === 200 && eff[0].day < ago(40) && eff[1].xp === 0 && eff[1].day >= ago(40), `an effort win dated before the cutoff keeps 200; one dated after pays 0 (it is still a fact: ${j(eff)})`);
  ok((await one(db, `select count(*)::int as n from public.career_facts where athlete_id = 'zz_e' and kind = 'effort_win' and void_at is null`)).n === 2, 'the effort win after the cutoff is still derived and shown');

  // ---- c. repeated saves and derives
  say('\n  c. repeated saves of the same session, repeated derives');
  const snap = async id => j((await pbs(db, id)).map(r => [r.ref, r.day, r.value, r.voided, r.upd, r.xp]));
  const s0 = await snap('zz_b'), t0 = await totalXp(db, 'zz_b'), n0 = Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = 'zz_b'`));
  for (let i = 0; i < 3; i++) await save(db, 'zz_b', 3, 5, [SQ([[110, 5, 8]]), BP([[65, 8, 8]]), DL([[130, 5, 8]]), RW([[65, 8, 8]]), OP([[45, 8, 8]]), FS([[75, 5, 8]])]);
  for (let i = 0; i < 3; i++) await derive(db, 'zz_b');
  ok(await snap('zz_b') === s0, 'the same session saved three times and career_derive() three more: the same facts, the same values, the same updated_at');
  ok(await totalXp(db, 'zz_b') === t0 && Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = 'zz_b'`)) === n0, `no new fact of any kind, the same total XP (${t0})`);

  // ---- d. hiding
  say('\n  d. hiding and restoring');
  await save(db, 'zz_d', 2, 30, [SQ([[110, 5, 8]])]); await save(db, 'zz_d', 3, 20, [SQ([[120, 5, 8]]), BP([[65, 8, 8]])]); await save(db, 'zz_d', 1, 10, [SQ([[130, 5, 8]])]);
  const pd0 = await snap('zz_d'), xd0 = await kindXp(db, 'zz_d', 'personal_best'), n20 = (await livePb(db, 'zz_d')).filter(r => r.day === ago(20));
  await asCoach(db); await q(db, `select public.coach_hide_session('zz_d', 3, $1::date, true)`, [ago(20)]);
  const xd1 = await kindXp(db, 'zz_d', 'personal_best');
  ok(xd0 - xd1 === n20.reduce((a, r) => a + r.xp, 0) && n20.length === 2, `hiding the session of two records voids both: personal_best XP ${xd0} -> ${xd1} (down by ${xd0 - xd1} = their price ${n20.map(r => r.xp).join(' + ')})`);
  ok((await livePb(db, 'zz_d')).filter(r => r.day === ago(20)).length === 0, 'no live personal_best fact is left for the hidden day');
  await q(db, `select public.coach_hide_session('zz_d', 3, $1::date, false)`, [ago(20)]);
  const pd2 = await snap('zz_d');
  ok(await kindXp(db, 'zz_d', 'personal_best') === xd0, `restoring brings the XP back exactly (${xd0})`);
  ok(j(JSON.parse(pd2).map(r => r.slice(0, 4))) === j(JSON.parse(pd0).map(r => r.slice(0, 4))), 'and the same facts (ref, day, value, live) as before the hiding');

  // ---- e. corrections
  say('\n  e. corrections');
  await save(db, 'zz_x', 2, 30, [SQ([[105, 5, 8]])]);
  const rec = async () => (await livePb(db, 'zz_x')).map(r => [r.day, r.value.w, r.xp]);
  ok(j(await rec()) === j([[ago(30), 105, 150]]), 'the session is a record: 105 on a 100 baseline');
  await save(db, 'zz_x', 2, 30, [SQ([[95, 5, 8]])]);
  ok(j(await rec()) === j([]) && (await pbs(db, 'zz_x')).filter(r => r.voided).length === 1, 'corrected down to 95: it is no longer a record, the fact is voided (not deleted)');
  await save(db, 'zz_x', 2, 30, [SQ([[107.5, 5, 8]])]);
  ok(j(await rec()) === j([[ago(30), 107.5, 150]]) && (await pbs(db, 'zz_x')).length === 1, 'corrected up to 107.5: the same fact is back (one row), with the new weight');

  // ---- f. get_profile records
  say('\n  f. get_profile()->records');
  const p = await profile(db, 'zz_b');
  const rs = p.records;
  ok(Array.isArray(rs) && rs.length === 6 && rs.every(r => r.day === ago(5) && r.plan_day === 3), `zz_b: the six records of the session of 5 days ago, by day and plan_day (${rs.length})`, j(rs));
  ok(j(rs.map(r => r.xp)) === j([150, 125, 100, 75, 50, 0].map((x, i) => rs[i].xp)) && rs.reduce((a, r) => a + r.xp, 0) === 500 && rs.every(r => typeof r.lift === 'string' && Array.isArray(r.kinds) && r.kinds.length >= 1 && typeof r.retest === 'boolean' && r.exId), 'each with lift, exId, kinds, xp, retest; the xp total is 500');
  ok(!rs.some(r => r.day === ago(30)), 'the record of 30 days ago is not in it (the last fortnight only)');
  const pc = await profile(db, 'zz_c');
  ok(pc.records.length === 2 && pc.records.find(r => r.lift === 'Back Squat').retest === true && pc.records.find(r => r.lift === 'Back Squat').xp === 0, `zz_c's retest record: listed with retest true and xp 0 (${j(pc.records.map(r => [r.lift, r.xp, r.retest]))})`);
  for (const id of A) { const x = await profile(db, id); ok(x.ready === true && Array.isArray(x.records), `get_profile('${id}') works (${x.records.length} records)`); }
  await asAthlete(db, 'zz_b'); const own = (await one(db, `select public.get_profile() as p`)).p;
  ok(own.records.length === 6, 'and the athlete reads their own, as themselves');

  // ---- f2. the finish card's fields (2026-12-14): the set, the result it beat, cycle bests, what each session earned
  say('\n  f2. the finish card: records with the earlier result, cycle bests, session_xp');
  const sq = rs.find(r => r.lift === 'Back Squat');
  ok(sq && sq.w === 110 && sq.n === 5 && sq.was && sq.was.w === 105 && sq.was.n === 5 && Number(sq.was.est) > 0 && Number(sq.est) > Number(sq.was.est),
     `a record carries its set and the result it beat: 105 x 5 -> 110 x 5, the estimate ${sq && sq.was && sq.was.est} -> ${sq && sq.est}`, j(sq));
  await crewYes(db, 'zz_cb');
  await program(db, 'zz_cb', [[90, 31], [30, 2]], PLAN3);
  await save(db, 'zz_cb', 1, 35, [SQ([[120, 5, 8]])]);                     // cycle 1, after the cutoff: the lifetime best
  await save(db, 'zz_cb', 1, 20, [SQ([[100, 5, 8]])]);                     // cycle 2 starts lighter
  const cbPush0 = await pushN(db, 'zz_cb');
  await save(db, 'zz_cb', 1, 10, [SQ([[105, 5, 8]])]);                     // better than cycle 2's own 100, not the lifetime 120: a cycle best
  const pcb = await profile(db, 'zz_cb');
  const cbr = pcb.records.filter(r => r.day === ago(10));
  ok(cbr.length === 1 && cbr[0].cycle_best === true && cbr[0].xp === 0 && cbr[0].w === 105 && cbr[0].n === 5, `a cycle best: listed with cycle_best true, xp 0, its set (${j(cbr)})`);
  const cbPaid = await q(db, `select xp::float from public.career_facts_paid('zz_cb') where kind = 'cycle_best'`);
  ok(cbPaid.length === 1 && cbPaid[0].xp === 0, `its fact is priced 0 by the rulebook (${j(cbPaid)})`);
  ok(Number(await kindXp(db, 'zz_cb', 'personal_best')) === 0 || (await livePb(db, 'zz_cb')).every(r => r.day !== ago(10)), 'and no personal_best for that session');
  const cbPush1 = await pushN(db, 'zz_cb');
  ok(cbPush1 === cbPush0 || Number(await val(db, `select count(*)::int from public.crew_push_q where athlete_id = 'zz_cb' and kind = 'best'`)) === 0,
     `a cycle best queues no crew push of its own (${cbPush0} -> ${cbPush1} rows; none of kind best)`);
  const sx = p.session_xp, s5 = (sx || []).find(x => x.day === ago(5) && Number(x.plan_day) === 3);
  const paid5 = await q(db, `select p.kind, p.xp::float as xp from public.career_facts_paid('zz_b') p join public.career_facts f on f.athlete_id = 'zz_b' and f.kind = p.kind and f.ref = p.ref and f.void_at is null
                              where p.day = $1::date and p.xp > 0 and (public.career_num(f.value -> 'plan_day') = 3 or p.kind in ('week_held', 'bounce_back', 'retest_beaten'))`, [ago(5)]);
  const want5 = paid5.reduce((a, r) => a + r.xp, 0);
  ok(s5 && s5.xp === want5 && s5.parts.reduce((a, x) => a + Number(x.xp), 0) === s5.xp && s5.parts.some(x => x.kind === 'personal_best' && Number(x.xp) === 500),
     `session_xp: the session of 5 days ago earned ${s5 && s5.xp}, the sum of its own paid facts (${want5}), with its records' 500 as one part`, j(s5));
  const allSx = (sx || []).reduce((a, x) => a + Number(x.xp), 0);
  const allPaid = Number(await val(db, `select coalesce(sum(p.xp), 0)::float from public.career_facts_paid('zz_b') p join public.career_facts f on f.athlete_id = 'zz_b' and f.kind = p.kind and f.ref = p.ref and f.void_at is null
                                         where p.day >= current_date - 14 and p.xp > 0 and (f.value ? 'plan_day' or p.kind in ('week_held', 'bounce_back', 'retest_beaten'))`));
  ok(allSx <= allPaid && (sx || []).every(x => x.parts.every(pt => pt.kind !== 'habit_done' && pt.kind !== 'day_on_target')),
     `session_xp never counts a fact twice or a habit's XP (${allSx} of the ${allPaid} session-tied XP of the fortnight)`);

  // ---- g. crew push
  say('\n  g. crew pushes (crew_push_fact is an AFTER INSERT trigger on career_facts)');
  const pushBest = async () => Number(await val(db, `select count(*)::int from public.crew_push_q where athlete_id = 'zz_f' and kind = 'best'`));
  const p0 = await pushBest(), pAll0 = await pushN(db, 'zz_f');
  await save(db, 'zz_f', 2, 5, [SQ([[110, 5, 8]])]);
  const p1 = await pushBest();
  ok(p0 === 0 && p1 === 1, `a record after the cutoff inserts one push row of kind best: ${p0} -> ${p1} (the session's other facts, such as a held week, queue their own kinds: ${pAll0} -> ${await pushN(db, 'zz_f')} rows in all)`);
  await save(db, 'zz_f', 2, 5, [SQ([[110, 5, 8]])]); await derive(db, 'zz_f');
  ok(await pushBest() === p1, 're-saving the session and re-deriving queue nothing');
  await asCoach(db); await q(db, `select public.coach_hide_session('zz_f', 2, $1::date, true)`, [ago(5)]);
  ok(await pushBest() === p1 && (await livePb(db, 'zz_f')).length === 0, 'hiding it voids the fact and queues nothing');
  await q(db, `select public.coach_hide_session('zz_f', 2, $1::date, false)`, [ago(5)]);
  ok(await pushBest() === p1 && (await livePb(db, 'zz_f')).length === 1, 'restoring it brings the fact back by an UPDATE (career_sync un-voids): the INSERT trigger does not fire, so no second push');
  await save(db, 'zz_f', 2, 5, [SQ([[95, 5, 8]])]); await save(db, 'zz_f', 2, 5, [SQ([[112.5, 5, 8]])]);
  ok(await pushBest() === p1, 'a record lost by a correction and regained is the same fact again: still no second push');
  await db.close?.();
}

// ======================================================================================================== 3. the numbers
function lcg(seed) { let s = seed; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }
const est = (w, n, rpe) => { const eff = n + (10 - rpe); return eff <= 10 && rpe > 0 ? w * (1 + eff / 30) : w * (1 + n / 30); };
const r25 = x => Math.round(x / 2.5) * 2.5;
const LIFTS = [['Back Squat', 'barbell-back-squat', 100, 5], ['Bench Press', 'barbell-bench-press', 70, 8], ['Row', 'barbell-row', 60, 8], ['Deadlift', 'deadlift', 120, 5], ['Overhead Press', 'overhead-press', 40, 8], ['Front Squat', 'front-squat', 70, 5]];
const DAYS = [[0, 1, 2], [3, 4, 5], [0, 1, 3]];
// profile: sessions, slope per exposure, noise
function lifter(name, N, slope, noise, seed) {
  const rnd = lcg(seed), k = LIFTS.map(() => 0), out = [], weeks = Math.ceil(N / 3);
  for (let i = 0; i < N; i++) {
    const w = Math.floor(i / 3), jj = i % 3, dayNo = jj + 1, onAgo = 3 + (weeks - w) * 7 - jj * 2;
    const log = DAYS[jj].map(li => {
      const [nm, id, base, reps] = LIFTS[li]; k[li]++;
      const wt = r25(base * (1 + slope * k[li]) * (1 + (rnd() - 0.5) * 2 * noise));
      const rpe = 7 + Math.floor(rnd() * 3) / 1;
      return E(nm, [[wt, reps, rpe], [wt, reps, rpe], [Math.max(wt - 5, 20), reps, rpe]], { id });
    });
    out.push({ onAgo, dayNo, log });
  }
  return { name, N, sessions: out, weeks };
}
async function numbers() {
  say('\n=== 3. THE NUMBERS: three lifters under the old rule and the new one, and the timings ===');
  const db = await mk();
  const L = [lifter('light', 40, 0.004, 0.03, 11), lifter('typical', 80, 0.008, 0.025, 22), lifter('heavy', 120, 0.012, 0.02, 33)];
  const bulk = async (id, ss) => {
    await q(db, `alter table public.session_history disable trigger user`);
    for (const s of ss) await q(db, `insert into public.session_history (athlete_id, athlete_name, day, completed_on, status, session_rpe, duration_min, summary, log) values ($1, 'Zed', $2, $3::date, 'Complete', 7, 50, 'x', $4::jsonb)`, [id, s.dayNo, ago(s.onAgo), j(s.log)]);
    await q(db, `alter table public.session_history enable trigger user`);
  };
  for (const l of L) {
    const id = 'zz_sim_' + l.name;
    const first = l.sessions[0].onAgo, ncyc = Math.ceil((first + 3) / 42);
    const cyc = []; for (let c = 0; c < ncyc; c++) { const end = 3 + 42 * (ncyc - 1 - c); cyc.push([end + 41, end]); }
    await program(db, id, cyc, PLAN3);
    await bulk(id, l.sessions);
    // the phone's old rule: per session and lift, the best estimate beating every earlier one writes an automatic entry in the Personal Records list
    const best = {}, recs = [];
    for (const s of l.sessions) for (const e of s.log) {
      let top = null;
      for (const st of e.sets) { const w = Number(st.w), n = st.n, r = Number(st.r); const x = est(w, n, r); if (!top || x > top.x) top = { x, w, n, r }; }
      if (best[e.ex] === undefined) best[e.ex] = top.x;
      else if (top.x > best[e.ex]) { best[e.ex] = top.x; recs.push({ lift: e.ex, exId: e.exId, kg: r25(top.x), w: top.w, r: top.n, rpe: top.r, d: ago(s.onAgo), t: 0, auto: true }); }
      if (best[e.ex] === undefined) best[e.ex] = top.x;
    }
    // the first entry of each lift is the baseline the later ones beat (the old rule: a lift's first number is not a best)
    const base = L.length && l.sessions[0].log.map(e => { const st = e.sets[0]; return { lift: e.ex, exId: e.exId, kg: r25(est(Number(st.w), st.n, Number(st.r))), w: Number(st.w), r: st.n, rpe: Number(st.r), d: ago(l.sessions[0].onAgo), t: 0, auto: true }; });
    await saveRecs(db, id, [...base, ...recs]);
    await derive(db, id);
  }
  const tally = async (id, l) => {
    const rows = await q(db, `select day::text as day, xp::float as xp from public.career_facts_paid($1) where kind = 'personal_best'`, [id]);
    const days = new Set(l.sessions.map(s => ago(s.onAgo)));
    const per = {}; for (const r of rows) per[r.day] = (per[r.day] || 0) + r.xp;
    return { pbXp: rows.reduce((a, r) => a + r.xp, 0), nPb: rows.length, sessWith: Object.keys(per).length, effXp: await kindXp(db, id, 'effort_win'), nEff: Number(await val(db, `select count(*)::int from public.career_facts_paid($1) where kind = 'effort_win'`, [id])), total: await totalXp(db, id), best: Math.max(0, ...Object.values(per)), days: days.size };
  };
  step('sims built, old rule tallied');
  const oldT = {}; for (const l of L) oldT[l.name] = await tally('zz_sim_' + l.name, l);

  // ---- timing before stage164: a 400-session athlete
  const NS = Number(process.env.NS || 400), lifts = LIFTS;
  step('timing athlete loading');
  let seed = 7; const rnd = lcg(seed);
  await q(db, `alter table public.session_history disable trigger user`);
  for (let i = 0; i < NS; i++) {
    const log = lifts.map(([name, exId, base], li) => {
      const w = r25(base + Math.floor(i / 25) * 2.5 + (rnd() - 0.5) * 10);
      const e = { ex: name, block: 'Main', reps: '8', note: '', exId, sets: [0, 1, 2, 3].map(s => ({ w: String(w), n: 5 + ((s + i) % 4), r: String(7 + ((s + i) % 3)), d: true })) };
      return e;
    });
    await q(db, `insert into public.session_history (athlete_id, athlete_name, day, completed_on, status, session_rpe, duration_min, summary, log) values ('zz_perf', 'Zed Perf', $1, $2::date, 'Complete', 7, 50, 'x', $3::jsonb)`, [i % 3 + 1, ago(NS - i + 2), j(log)]);
  }
  await q(db, `alter table public.session_history enable trigger user`);
  step('first derive');
  const t0 = performance.now(); await derive(db, 'zz_perf'); const first0 = performance.now() - t0;
  const lastLog = (await one(db, `select log from public.session_history where athlete_id = 'zz_perf' order by completed_on desc limit 1`)).log;
  const timeit = async (label, fn) => { const t = []; for (let i = 0; i < 5; i++) { const a = performance.now(); await fn(); t.push(performance.now() - a); } return { label, med: Math.round(med(t)), all: t.map(x => Math.round(x)) }; };
  await asAthlete(db, 'zz_perf');
  const saveOne = () => q(db, `select public.save_session('zz_perf', 'Zed Perf', 1, $1::date, $2::jsonb, null)`, [ago(2), j({ ...LOGDEF, log: lastLog.map(e => ({ ...e })) })]);
  // the last session is re-saved with a changed set each time so that the trigger really works (a no-op update would be skipped)
  let flip = 0; const saveChanged = () => { flip++; const l2 = JSON.parse(JSON.stringify(lastLog)); l2[0].sets[0].w = String(60 + (flip % 2) * 2.5); return q(db, `select public.save_session('zz_perf', 'Zed Perf', 1, $1::date, $2::jsonb, null)`, [ago(2), j({ ...LOGDEF, log: l2 })]); };
  const tBeforeSave = await timeit('save_session', saveChanged), tBeforeDer = await timeit('career_derive', () => derive(db, 'zz_perf'));
  const nFactsBefore = Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = 'zz_perf' and void_at is null`));

  step('before timings done');
  // ---- stage164 applied, no version 18 yet
  await apply164(db);
  const tMidSave = await timeit('save_session', saveChanged), tMidDer = await timeit('career_derive', () => derive(db, 'zz_perf'));
  // ---- version 18 seeded today, then the cutoff moved before every session: the engine pays for everything
  step('mid timings done');
  const seedAt = performance.now(); await seed18(db); const seedMs = performance.now() - seedAt;
  await moveCutoff(db, 1000);
  const t1 = performance.now(); await derive(db, 'zz_perf'); const first1 = performance.now() - t1;
  step('cutoff first derive done');
  const tAfterSave = await timeit('save_session', saveChanged), tAfterDer = await timeit('career_derive', () => derive(db, 'zz_perf'));
  const nEv = await one(db, `select count(*)::int as n, count(*) filter (where counts)::int as c from public.career_record_events('zz_perf')`);
  const nPb = Number(await val(db, `select count(*)::int from public.career_facts where athlete_id = 'zz_perf' and kind = 'personal_best' and void_at is null`));

  step('after timings done');
  for (const l of L) await derive(db, 'zz_sim_' + l.name);
  const newT = {}; for (const l of L) newT[l.name] = await tally('zz_sim_' + l.name, l);
  say('\n  h. XP from records, the same sessions: the OLD rule (flat 150 per personal best the phone wrote, effort wins 200) against the NEW (the engine, 150/125/100/75/50/0 per session, effort wins 0)');
  say('   lifter   sessions | old: bests  XP  sessions-with-a-best  XP/session | new: bests  XP  sessions-with-a-best  XP/session  best-session | effort wins XP old -> new');
  for (const l of L) {
    const o = oldT[l.name], n = newT[l.name];
    say(`   ${l.name.padEnd(8)} ${String(l.N).padStart(8)} | ${String(o.nPb).padStart(10)} ${String(o.pbXp).padStart(4)} ${String(o.sessWith).padStart(21)} ${(o.pbXp / l.N).toFixed(1).padStart(10)} | ${String(n.nPb).padStart(9)} ${String(n.pbXp).padStart(4)} ${String(n.sessWith).padStart(21)} ${(n.pbXp / l.N).toFixed(1).padStart(10)} ${String(n.best).padStart(12)} | ${String(o.nEff).padStart(3)} wins ${String(o.effXp).padStart(5)} -> ${String(n.effXp).padStart(3)}`);
  }
  ok(L.every(l => newT[l.name].effXp === 0 && newT[l.name].nEff === oldT[l.name].nEff), 'the effort wins are still derived (same count) and pay 0 after the cutoff');
  ok(L.every(l => newT[l.name].pbXp > 0 && newT[l.name].best <= 500), 'every lifter earns record XP under the new rule, never more than 500 in a session');
  ok(L.every(l => oldT[l.name].pbXp > 0), 'every lifter earned record XP under the old rule too (the comparison means something)');
  say('\n  i. timings (PGlite is PostgreSQL compiled to WebAssembly, single-threaded: the live Postgres is several times faster). 400 sessions x 6 exercises x 4 sets, median of 5');
  say(`   ${'state'.padEnd(46)} save_session (runs career_derive)   career_derive alone`);
  for (const [lab, a, b] of [['before stage164 (rulebook 17)', tBeforeSave, tBeforeDer], ['stage164 applied, no version 18 (no cutoff)', tMidSave, tMidDer], ['stage164 + version 18, cutoff before every session', tAfterSave, tAfterDer]])
    say(`   ${lab.padEnd(46)} ${String(a.med).padStart(6)} ms  (${a.all.join(', ')})    ${String(b.med).padStart(6)} ms  (${b.all.join(', ')})`);
  say(`   first derive of the 400-session athlete: ${Math.round(first0)} ms before, ${Math.round(first1)} ms when the engine's ${nPb} personal bests are first written (${nEv.n} engine rows, ${nEv.c} counted; ${nFactsBefore} live facts before); the version 18 seed's own backfill ${Math.round(seedMs)} ms for all ${await val(db, `select count(distinct athlete_id)::int from public.career_facts`)} athletes`);
  await db.close?.();
}

// ======================================================================================================== main
async function main() {
  { const d0 = await openDb(); BASE = String((await d0.query(`select current_date::text as d`)).rows[0].d); await d0.close?.(); }
  say('database today: ' + BASE);
  const only = process.env.ONLY;
  if (!only || only === '1') await goDay();
  if (!only || only === '2') await paying();
  if (!only || only === '3') await numbers();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
