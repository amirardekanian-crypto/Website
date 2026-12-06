// parity:buyer-logins-kept, parity:revoke-wipes, parity:course-access-rule (course move, step 9; course/parity.json ACCT-02, ACCT-03, ACCT-06), and the
// proof of stage136 (career_weeks dedupe) and stage137 (one course for everyone, a copy per buyer): run on a throwaway PostgreSQL, never on the live project.
//
// PGlite (PostgreSQL compiled to WebAssembly) gets the stand-in Supabase (scripts/restore/stand_in_supabase.sql), the live structure
// (supabase/schema_snapshot.sql: the real programs triggers, the real coach_erase_person()), then stage135, stage136 and stage137 on top. A MADE-UP master
// and made-up buyers; no real athlete or buyer is named anywhere. auth.uid() reads the request's claims from the setting request.jwt.claims, as on Supabase.
//
//     node scripts/headless/course-buyers-sql.mjs      (PGLITE=<folder of @electric-sql/pglite>, else $TEMP/pglite/node_modules/@electric-sql/pglite;
//                                                      install: npm install @electric-sql/pglite --prefix "$TEMP/pglite", see scripts/restore/README.md)
// Exit 0 when every assertion holds. Prints one line per assertion, one `CHECK <name> pass|fail` line per parity check and, last, `RESULT n passed, m failed`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const SQ = f => path.join(ROOT, 'supabase', f);
if (!process.env.PGLITE) {
  const guess = path.join(process.env.TEMP || os.tmpdir(), 'pglite', 'node_modules', '@electric-sql', 'pglite');
  if (fs.existsSync(guess)) process.env.PGLITE = guess;
}

let passed = 0, failed = 0, group = 'misc';
const groups = {};
const ok = (c, what, detail) => {
  groups[group] = groups[group] || { pass: 0, fail: 0 };
  if (c) { passed++; groups[group].pass++; console.log('  ok   ' + what); }
  else { failed++; groups[group].fail++; console.log('  FAIL ' + what + (detail ? ' :: ' + detail : '')); }
};
const sortKeys = x => Array.isArray(x) ? x.map(sortKeys) : (x && typeof x === 'object') ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sortKeys(x[k])])) : x;
const J = x => JSON.stringify(sortKeys(x));   // canonical: jsonb does not keep key order
const day = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ── the made-up master ─────────────────────────────────────────────────────────
const exx = n => ({ type: 'standard', name: n, exId: n.toLowerCase().replace(/\W+/g, '-'), rx: { sets: 3, reps: 8 } });
const dday = (id, title, extra) => Object.assign({ id, title, blocks: [{ title: 'B', exercises: [exx('Squat ' + id)] }] }, extra || {});
const master = (tag = 'v1') => ({
  athlete: { id: 'tps-master', firstName: 'MasterName', lastName: 'MasterLast', email: 'm@example.invalid', key: 'MASTER-KEY', version: 'adult' },
  versions: ['adult', 'u16'], currentCycleIndex: 0, sport: { badge: 'x' }, coachNotes: 'master coach notes ' + tag,
  start: { title: 'Start here ' + tag },
  cycles: [
    { num: 0, name: 'Baseline ' + tag, weeks: 'Week 0', baseline: true, startDate: '2000-01-01', endDate: '2000-01-07', days: [dday(90, 'Baseline test', { weeks: [0], testDay: true })] },
    { num: 1, name: 'Block One ' + tag, weeks: 'Weeks 1–4', days: [dday(1, 'Day one', { weeks: [1, 2, 3] }), dday(1, 'Day one test', { weeks: [4], testDay: true }), dday(2, 'Day two')] },
    { num: 2, name: 'Block Two ' + tag, weeks: 'Weeks 5–8', days: [dday(5, 'Block two day')] },
  ],
  workouts: { label: 'Course', days: [dday(90, 'Baseline test', { weeks: [0], testDay: true })] },
});

async function main() {
  const db = await openDb();
  const q = async (sql, params) => (await db.query(sql, params)).rows;
  const one = async (sql, params) => { const r = await q(sql, params); return r[0] ? Object.values(r[0])[0] : null; };
  const as = async (uid, email) => db.query("select set_config('request.jwt.claims', $1, false)", [uid ? J({ sub: uid, role: 'authenticated', email: email || null }) : '{}']);
  const raises = async (sql, params) => { try { await db.query(sql, params); return null; } catch (e) { return String(e.message || e); } };
  const stage = async (f, label) => runSql(db, read(SQ(f)), label || f);

  const U = { one: '00000000-0000-4000-8000-000000000001', alice: '00000000-0000-4000-8000-0000000000a1', bob: '00000000-0000-4000-8000-0000000000b2',
              carol: '00000000-0000-4000-8000-0000000000c3', both: '00000000-0000-4000-8000-0000000000d4', coach: '00000000-0000-4000-8000-00000000c0c0',
              nobody: '00000000-0000-4000-8000-0000000000ee' };
  const COACH = 'amirardekanian@gmail.com';

  // ── the database as it is today: stand-in, live structure, stage135; then buyers that ALREADY exist ──
  group = 'setup';
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(SQ('schema_snapshot.sql')), 'snapshot');
  await stage('stage135_course_demo.sql');
  ok(true, 'the live structure and stage135 load');

  for (const [k, id] of Object.entries(U)) await db.query('insert into auth.users (id, email, encrypted_password) values ($1, $2, $3)', [id, k + '@example.invalid', 'hash-' + k]);
  await db.query(`insert into public.tps_accounts (user_id, username, label, initial_password, password_set_at, sent_at) values
      ($1, 'alice_t', 'Alice', 'first-pass-a', now(), null), ($2, 'bob_t', null, null, now(), now()), ($3, 'carol_t', 'Carol', null, now(), now()), ($4, 'both_t', 'Both', null, now(), now())`,
    [U.alice, U.bob, U.carol, U.both]);
  await db.query("update public.tps_accounts set revoked_at = now() where username = 'carol_t'");
  await db.query("insert into public.athlete_identities (user_id, athlete_id, email) values ($1, 'zz_one', 'one@example.invalid'), ($2, 'zz_both', 'both@example.invalid')", [U.one, U.both]);
  await db.query("insert into public.programs (athlete_id, data) values ('zz_one', $1::jsonb), ('zz_both', $1::jsonb)",
    [J({ athlete: { id: 'zz_one', firstName: 'One', version: 'adult' }, versions: ['adult', 'u16'], currentCycleIndex: 0, cycles: [{ num: 1, name: 'C' }], workouts: { days: [{ id: 1 }] } })]);
  const loginState = async () => J([await q("select id, email, encrypted_password from auth.users order by id"),
    await q("select user_id, username, label, initial_password, password_set_at is null as ps, sent_at is null as se, revoked_at is null as rv from public.tps_accounts order by username")]);
  const before = await loginState();
  const beforeId = await one("select public.current_athlete_id()");   // runs as the SQL runner: no claims
  await as(U.alice);
  const aliceBefore = await one('select public.current_athlete_id()');
  // The snapshot is remade after each stage, so since step 10 it already holds stage137: a buyer is tps-<username> before the stage files load too (they must leave it so). Before stage137 existed it was null.
  ok(aliceBefore === null || aliceBefore === 'tps-alice_t', 'a buyer is no 1:1 athlete before the stage files load (null, or tps-<username> once the snapshot holds stage137)', String(aliceBefore));

  // ── stage136 and stage137, each loaded twice ──
  await stage('stage136_career_weeks_dedupe.sql');
  await stage('stage136_career_weeks_dedupe.sql', 'stage136 again');
  await stage('stage137_course_buyers.sql');
  await stage('stage137_course_buyers.sql', 'stage137 again');
  ok(true, 'stage136 and stage137 load, twice each (safe to re-run)');

  // ═══ stage136: the dedupe ═══
  group = 'dedupe';
  console.log('\nstage136: career_weeks keeps each id once');
  ok(J(await one("select public.career_uniq(array['1','2','1','3','2'])")) === '["1","2","3"]', 'career_uniq keeps first-seen order', J(await one("select public.career_uniq(array['1','2','1','3','2'])")));
  ok(await one("select public.career_uniq(null) is null and public.career_uniq('{}') is null"), 'career_uniq of nothing is NULL (the coalesce fall-through still works)');
  const startC = '2030-01-01', endC = '2030-01-28';
  const prog = (cci, days, extra) => J(Object.assign({ athlete: { id: 'zz_dd' }, currentCycleIndex: cci,
    cycles: [{ num: 1, startDate: startC, endDate: endC }, { num: 2, startDate: '2030-01-29', endDate: '2030-02-25' }], workouts: { days } }, extra || {}));
  // an earlier cycle's plan comes from its newest saved version: cycle 0 was current in that version, with shared ids 5,5,6
  await db.query("insert into public.programs (athlete_id, data) values ('zz_dd', $1::jsonb)", [prog(0, [{ id: 1 }, { id: 1, testDay: true }, { id: 2 }, { id: 3, optional: true }, { id: 4 }])]);
  let cw = await q("select cycle_index, week, plan from public.career_weeks('zz_dd') order by cycle_index, week");
  ok(cw.length === 4 && cw.every(r => J(r.plan) === '["1","2","4"]'), 'the current cycle: a shared id lands once per week, the optional day stays out, order kept', J(cw.map(r => r.plan)));
  await db.query("update public.programs set data = $1::jsonb where athlete_id = 'zz_dd'", [prog(1, [{ id: 7 }, { id: 7 }, { id: 8 }])]);
  cw = await q("select cycle_index, week, plan from public.career_weeks('zz_dd') order by cycle_index, week");
  ok(cw.filter(r => r.cycle_index === 1).every(r => J(r.plan) === '["7","8"]'), 'the new current cycle is deduped too', J(cw.map(r => [r.cycle_index, r.plan])));
  ok(cw.filter(r => r.cycle_index === 0).every(r => J(r.plan) === '["1","2","4"]'), 'an earlier cycle read from its newest saved version is deduped', J(cw.filter(r => r.cycle_index === 0).map(r => r.plan)));
  ok(cw.length === 8, 'same weeks as before (8 rows: 4 + 4)', String(cw.length));
  await db.query("delete from public.programs where athlete_id = 'zz_dd'");

  // ═══ stage137 ═══
  // ── the logins ──
  group = 'buyer-logins-kept';
  console.log('\nstage137: logins');
  ok(before === await loginState(), 'stage137 changed no login: the same auth users, passwords, first passwords and account rows');
  ok(await one("select count(*)::int from auth.users") === 7, 'no new auth user was made');
  await as(U.alice);
  ok(await one('select public.current_athlete_id()') === 'tps-alice_t', 'an existing buyer (a live tps_accounts row) is the athlete tps-alice_t, with no new password', await one('select public.current_athlete_id()'));
  await as(U.bob);
  group = 'revoke-wipes';
  await as(U.carol);
  ok(await one('select public.current_athlete_id()') === null, 'a revoked buyer is nobody (current_athlete_id is null)');
  group = 'course-access-rule';
  await as(U.one);
  ok(await one('select public.current_athlete_id()') === 'zz_one', '1:1 athlete: the identity id, as before');
  await as(U.both);
  ok(await one('select public.current_athlete_id()') === 'zz_both', 'a login that is both an athlete and a buyer: the athlete identity wins');
  await as(U.nobody);
  ok(await one('select public.current_athlete_id()') === null, 'an unknown login is nobody');
  await as(null);
  ok(await one('select public.current_athlete_id()') === null, 'no login at all is nobody');
  ok(/master/.test(await raises("insert into public.tps_accounts (user_id, username) values (gen_random_uuid(), 'master')") || ''), "a buyer cannot be called 'master' (it would be the master row's id)");
  ok(await one("select public.course_buyer_id('Some_Name')") === 'tps-some_name', 'course_buyer_id');

  // ── compose (pure) ──
  group = 'compose';
  console.log('\ncourse_buyer_compose');
  const compose = async (m, old, label, today, at) => (await q('select public.course_buyer_compose($1::jsonb, $2::jsonb, $3, $4, $5::date, $6::timestamptz) as r',
    [J(m), old === null ? null : J(old), 'tps-alice_t', label, today, at || null]))[0].r;
  const M = master();
  const dates = r => r.cycles.map(c => [c.startDate, c.endDate]);
  let r = await compose(M, null, 'Alice', '2030-01-01');
  ok(J(r.athlete) === '{"course":true,"firstName":"Alice","id":"tps-alice_t","lastName":"","version":"adult"}', 'header: id, first name from the label, last name empty, master version first, course true', J(r.athlete));
  ok(r.cycles.every(c => !('startDate' in c) && !('endDate' in c)) && r.currentCycleIndex === 0, 'a run not started: no cycle dates (the master\'s own are dropped), currentCycleIndex 0');
  ok((r.run.startedOn === null && r.run.repeat === 0 && J(r.run.pauses) === '[]' && r.run.syncedOn === '2030-01-01'), 'run: not started, no pauses, repeat 0, syncedOn stamped', J(r.run));
  ok(J(r.workouts) === J({ label: 'Baseline v1', days: M.cycles[0].days }), 'workouts = the current cycle\'s name and its days', J(r.workouts).slice(0, 120));
  ok(!r.sport === false && r.coachNotes === 'master coach notes v1' && !r.athlete.email && !r.athlete.key, 'the master\'s other fields come along; its athlete block does not');
  r = await compose(M, null, null, '2030-01-01');
  ok(r.athlete.firstName === 'alice_t', 'no label: the username part is the first name', r.athlete.firstName);
  r = await compose(M, { athlete: { version: 'u16', email: 'x', coachNotes: 'PERSONAL' }, coachNotes: 'PERSONAL', secret: 'PERSONAL' }, 'Alice', '2030-01-01', '2030-05-05T10:11:12.345678Z');
  ok(r.athlete.version === 'u16' && !/PERSONAL/.test(J(r)), 'from the old row only the version is kept: nothing else of it is copied', J(r.athlete));
  ok(r.run.masterAt === '2030-05-05T10:11:12.345678Z', 'masterAt is the master row\'s updated_at in UTC', r.run.masterAt);
  r = await compose(M, { athlete: { version: 'zz' } }, 'A', '2030-01-01');
  ok(r.athlete.version === 'adult', 'a version the master does not have falls back to its first');
  const run = (s, p, n) => ({ run: { startedOn: s, pauses: p || [], repeat: n || 0 } });
  r = await compose(M, run('2030-01-01'), 'A', '2030-01-01');
  ok(J(dates(r)) === J([['2030-01-01', '2030-01-07'], ['2030-01-08', '2030-02-04'], ['2030-02-05', '2030-03-04']]), 'dates without a pause: week 0 is 7 days, then 4 weeks each, back to back', J(dates(r)));
  const idx = async (old, today) => (await compose(M, old, 'A', today)).currentCycleIndex;
  const R0 = run('2030-01-01');
  ok([await idx(R0, '2029-12-31'), await idx(R0, '2030-01-01'), await idx(R0, '2030-01-07'), await idx(R0, '2030-01-08'), await idx(R0, '2030-02-04'), await idx(R0, '2030-02-05'),
      await idx(R0, '2030-03-04'), await idx(R0, '2031-06-01')].join() === '0,0,0,1,1,2,2,2', 'currentCycleIndex: 0 before the start, the cycle holding today, the last after the end',
    [await idx(R0, '2029-12-31'), await idx(R0, '2030-01-08'), await idx(R0, '2030-02-05'), await idx(R0, '2031-06-01')].join());
  r = await compose(M, run('2030-01-01', [{ from: '2030-01-10', days: 5 }]), 'A', '2030-01-01');
  ok(J(dates(r)) === J([['2030-01-01', '2030-01-07'], ['2030-01-08', '2030-02-09'], ['2030-02-10', '2030-03-09']]), 'a pause inside block one: its end moves later by the days, every later cycle by the same', J(dates(r)));
  r = await compose(M, run('2030-01-01', [{ from: '2030-01-03', days: 3 }]), 'A', '2030-01-01');
  ok(J(dates(r)) === J([['2030-01-01', '2030-01-10'], ['2030-01-11', '2030-02-07'], ['2030-02-08', '2030-03-07']]), 'a pause inside week 0 moves week 0\'s end and everything after', J(dates(r)));
  r = await compose(M, run('2030-01-01', [{ from: '2030-01-08', days: 2 }]), 'A', '2030-01-01');
  ok(J(dates(r)[1]) === J(['2030-01-08', '2030-02-06']), 'a pause on a cycle\'s first day belongs to that cycle', J(dates(r)));
  r = await compose(M, run('2030-01-01', [{ from: '2030-01-10', days: 5 }, { from: '2030-02-12', days: 4 }]), 'A', '2030-01-01');
  ok(J(dates(r)) === J([['2030-01-01', '2030-01-07'], ['2030-01-08', '2030-02-09'], ['2030-02-10', '2030-03-13']]), 'two pauses in two cycles', J(dates(r)));
  r = await compose(M, run('2030-01-01', [{ from: '2030-01-10', days: 5 }]), 'A', '2030-02-09');
  ok(r.currentCycleIndex === 1 && (await compose(M, run('2030-01-01', [{ from: '2030-01-10', days: 5 }]), 'A', '2030-02-10')).currentCycleIndex === 2, 'currentCycleIndex follows the pause-shifted dates');
  ok(J(r.workouts.days) === J(M.cycles[1].days) && r.workouts.label === 'Block One v1', 'workouts follow the current cycle');
  r = await compose(M, { run: { startedOn: 'junk', pauses: [{ from: 'x', days: 3 }, { from: '2030-01-10', days: 0 }, 'z'], repeat: 'q' } }, 'A', '2030-01-01');
  ok(r.run.startedOn === null && J(r.run.pauses) === '[]' && r.run.repeat === 0, 'a broken old run is read as not started, no pauses, repeat 0');
  r = await compose(M, run('2030-01-01', [], 2), 'A', '2030-01-01');
  ok(r.run.repeat === 2 && r.run.startedOn === '2030-01-01', 'repeat and startedOn are kept');

  // ── sync, triggers ──
  group = 'sync';
  console.log('\nsync and triggers');
  const nver = async id => Number(await one('select count(*) from public.program_versions where athlete_id = $1', [id]));
  const row = async id => (await q('select data, updated_at from public.programs where athlete_id = $1', [id]))[0];
  await db.query("select public.course_buyer_sync('tps-alice_t')");
  ok((await row('tps-alice_t')) === undefined, 'no master yet: sync does nothing');
  await db.query("insert into public.programs (athlete_id, data) values ('tps-master', $1::jsonb)", [J(master('v1'))]);
  ok(Number(await one("select count(*) from public.programs where athlete_id like 'tps-%' and athlete_id <> 'tps-master'")) === 4, 'the master appears: every buyer (live and revoked) gets a copy by the trigger');
  let a = (await row('tps-alice_t')).data;
  ok(a.athlete.id === 'tps-alice_t' && a.athlete.firstName === 'alice_t' && a.coachNotes === 'master coach notes v1' && a.run.startedOn === null && a.currentCycleIndex === 0, 'a buyer\'s copy: own header, the master\'s content, not started');
  ok((await row('tps-bob_t')).data.athlete.firstName === 'bob_t' && (await row('tps-carol_t')).data.athlete.firstName === 'carol_t', 'first name: the label, which the live trigger moves to the private note, so in practice the username (revoked buyers keep their copy)');
  ok((await row('tps-master')).data.athlete.id === 'tps-master', 'the master row itself is never rewritten by a sync');
  ok((await row('zz_one')).data.athlete.id === 'zz_one' && (await nver('zz_one')) === 0, 'a 1:1 programme is not touched');
  // the buyer's own choices
  await as(U.alice);
  await db.query("select public.set_my_version('u16')");
  ok((await row('tps-alice_t')).data.athlete.version === 'u16', 'set_my_version for a buyer stores the version in their copy');
  const started = await one('select public.course_start_run()::jsonb #>> \'{run,startedOn}\'');
  const today = await one('select current_date::text');
  ok(started === today, 'course_start_run starts the run today', J([started, today]));
  // the master is corrected: everyone follows, nobody loses their own choices
  const vBefore = { alice: await nver('tps-alice_t'), bob: await nver('tps-bob_t') };
  await db.query("update public.programs set data = $1::jsonb, updated_at = now() where athlete_id = 'tps-master'", [J(master('v2'))]);
  a = (await row('tps-alice_t')).data; const b = (await row('tps-bob_t')).data;
  ok(a.coachNotes === 'master coach notes v2' && b.coachNotes === 'master coach notes v2' && (await row('tps-carol_t')).data.coachNotes === 'master coach notes v2', 'a master update re-syncs every buyer');
  ok(a.athlete.version === 'u16' && a.run.startedOn === today && b.athlete.version === 'adult' && b.run.startedOn === null, 'each buyer keeps their own version and run');
  ok(a.cycles[0].name === 'Baseline v2' && a.cycles[0].startDate === today, 'the dates are the buyer\'s, the words the master\'s');
  ok((await nver('tps-alice_t')) === vBefore.alice + 1 && (await nver('tps-bob_t')) === vBefore.bob + 1, 'one program_versions row per buyer per master change');
  // a no-op sync writes nothing
  const t0 = (await row('tps-alice_t')).updated_at, n0 = await nver('tps-alice_t');
  await db.query("select public.course_buyer_sync('tps-alice_t'), public.course_buyer_sync('tps-bob_t')");
  ok((await nver('tps-alice_t')) === n0 && J((await row('tps-alice_t')).updated_at) === J(t0), 'a sync that changes nothing makes no new program_versions row and no write');
  const newU = '00000000-0000-4000-8000-0000000000f5';
  await db.query("insert into auth.users (id, email) values ($1, 'new@example.invalid')", [newU]);
  await db.query("insert into public.tps_accounts (user_id, username, label) values ($1, 'dave_t', 'Dave')", [newU]);
  ok((await row('tps-dave_t')).data.athlete.firstName === 'dave_t', 'a new tps_accounts row gets its copy at once');
  // recursion: the buyer's writes never fire the master trigger (no endless loop was seen, and the master version count did not grow)
  ok((await nver('tps-master')) === 1, 'the master has only the one version row from its own update (no loop)', String(await nver('tps-master')));
  // sync of unknown / reserved ids
  await db.query("select public.course_buyer_sync('tps-nobody_x'), public.course_buyer_sync('tps-master'), public.course_buyer_sync(null), public.course_buyer_sync('zz_one')");
  ok(!(await row('tps-nobody_x')) && (await row('tps-master')).data.athlete.id === 'tps-master', 'sync ignores an id with no account, the master, null and a 1:1 id');

  // ── get_program ──
  group = 'get_program';
  console.log('\nget_program');
  ok(await one("select provolatile from pg_proc where proname = 'get_program'") === 'v', 'get_program is volatile (it can write)');
  await as(U.alice);
  // stale by master: the master changed behind the trigger's back
  await db.query('alter table public.programs disable trigger course_master_sync_trg');
  await db.query("update public.programs set data = $1::jsonb, updated_at = now() where athlete_id = 'tps-master'", [J(master('v3'))]);
  await db.query('alter table public.programs enable trigger course_master_sync_trg');
  ok((await row('tps-alice_t')).data.coachNotes === 'master coach notes v2', 'precondition: the copy is behind the master');
  let g = await one("select public.get_program('tps-alice_t')");
  ok(g.coachNotes === 'master coach notes v3' && (await row('tps-alice_t')).data.coachNotes === 'master coach notes v3', 'get_program syncs a row that is behind the master, and answers with the new one');
  // stale by day: a copy whose dates are from another day
  const oldRun = { startedOn: day(today, -40), pauses: [], repeat: 0 };
  await db.query("update public.programs set data = jsonb_set(jsonb_set(data, '{run}', $1::jsonb || '{\"syncedOn\":\"2001-01-01\"}'::jsonb), '{currentCycleIndex}', '0') where athlete_id = 'tps-alice_t'", [J(oldRun)]);
  g = await one("select public.get_program('tps-alice_t')");
  ok(g.currentCycleIndex === 2 && g.run.startedOn === day(today, -40) && g.cycles[1].startDate === day(today, -33), 'get_program on a new day recomputes the dates (40 days in = block two)', J([g.currentCycleIndex, g.cycles[1].startDate]));
  const t1 = (await row('tps-alice_t')).updated_at; const n1 = await nver('tps-alice_t');
  g = await one("select public.get_program('tps-alice_t')");
  ok((await nver('tps-alice_t')) === n1 && J((await row('tps-alice_t')).updated_at) === J(t1), 'a second call writes nothing');
  // who can read what
  group = 'course-access-rule';
  let e = await raises("select public.get_program('tps-bob_t')");
  ok(/invalid athlete key/.test(e || ''), 'a buyer cannot read another buyer\'s copy', e);
  e = await raises("select public.get_program('tps-master')");
  ok(/invalid athlete key/.test(e || ''), 'a buyer cannot read the master row', e);
  e = await raises("select public.get_program('zz_one')");
  ok(/invalid athlete key/.test(e || ''), 'a buyer cannot read a 1:1 programme', e);
  await db.exec("set role authenticated");
  ok(Number(await one("select count(*) from public.programs")) === 0, 'a buyer reading the programs table directly sees nothing (RLS)');
  e = await raises("select public.course_buyer_sync('tps-alice_t')");
  ok(/permission denied/.test(e || ''), 'a signed-in user cannot call the sync helper', e);
  e = await raises("select public.course_buyer_compose('{}'::jsonb, null, 'x', null, current_date)");
  ok(/permission denied/.test(e || ''), 'nor the composer', e);
  await db.exec('reset role');
  await as(U.nobody);
  e = await raises("select public.get_program('tps-alice_t')");
  ok(/invalid athlete key/.test(e || ''), 'a login that is not a buyer cannot read a buyer\'s copy', e);
  await as(null);
  e = await raises("select public.get_program('tps-alice_t')");
  ok(/invalid athlete key/.test(e || ''), 'no login at all cannot read it either', e);
  await as(COACH ? U.coach : null, COACH);
  g = await one("select public.get_program('tps-alice_t')");
  ok(g && g.athlete.id === 'tps-alice_t', 'the coach reads any copy');
  group = 'get_program';
  await as(U.one);
  const oneRow = await row('zz_one'); const oneV = await nver('zz_one');
  g = await one("select public.get_program('zz_one')");
  ok(J(g) === J(oneRow.data) && J((await row('zz_one')).updated_at) === J(oneRow.updated_at) && (await nver('zz_one')) === oneV, '1:1: get_program returns the row exactly, writes nothing');
  e = await raises("select public.get_program('tps-alice_t')");
  ok(/invalid athlete key/.test(e || ''), '1:1: another athlete\'s id still fails with the key error', e);
  ok((await one("select public.get_program('demo')")) === null, "'demo' still answers without a login problem (no row here: null)");
  await as(U.both);
  g = await one("select public.get_program('zz_both')");
  ok(g.athlete.id === 'zz_one', 'a login that is both: its athlete identity\'s programme, as before');

  // ── revoke and restore ──
  group = 'revoke-wipes';
  console.log('\nrevoke and restore');
  await as(U.carol);
  e = await raises("select public.get_program('tps-carol_t')");
  ok(/invalid athlete key/.test(e || ''), 'a revoked buyer\'s get_program raises', e);
  e = await raises("select public.course_start_run()");
  ok(/not a course buyer/.test(e || ''), 'a revoked buyer cannot start a run', e);
  e = await raises("select public.course_pause(3)");
  ok(/not a course buyer/.test(e || ''), 'a revoked buyer cannot pause', e);
  e = await raises("select public.set_my_version('u16')");
  ok(e !== null, 'a revoked buyer cannot set a version', e);
  ok(!!(await row('tps-carol_t')), 'the revoked buyer\'s copy is kept (a restore brings everything back)');
  await as(U.alice);
  await db.query("update public.tps_accounts set revoked_at = now() where username = 'alice_t'");
  e = await raises("select public.get_program('tps-alice_t')");
  ok(/invalid athlete key/.test(e || ''), 'revoking takes effect at once: the very next get_program raises', e);
  await db.query("update public.tps_accounts set revoked_at = null where username = 'alice_t'");
  g = await one("select public.get_program('tps-alice_t')");
  ok(g.athlete.id === 'tps-alice_t' && g.run.startedOn === day(today, -40) && g.athlete.version === 'u16', 'restored: the same copy, the same run and version');

  // ── the rpcs ──
  group = 'rpc';
  console.log('\nrun rpcs');
  const setRun = (s, p, n) => db.query("select public.course_buyer_sync('tps-alice_t', $1::jsonb)", [J({ run: { startedOn: s, pauses: p || [], repeat: n || 0 } })]);
  await as(U.bob);
  e = await raises('select public.course_pause(3)');
  ok(/not started/.test(e || ''), 'pause before the run starts is refused', e);
  let d = await one('select public.course_start_run()');
  ok(d.run.startedOn === today && d.run.repeat === 0 && J(d.run.pauses) === '[]' && d.currentCycleIndex === 0, 'start: today, repeat 0, on the baseline week');
  const bobN = await nver('tps-bob_t');
  d = await one('select public.course_start_run()');
  ok(d.run.startedOn === today && (await nver('tps-bob_t')) === bobN, 'start again without restart: nothing changes, nothing written');
  d = await one('select public.course_pause(5)');
  ok(J(d.run.pauses) === J([{ from: today, days: 5 }]) && d.cycles[0].endDate === day(today, 6 + 5), 'a pause starts today and moves the cycle\'s end', J(d.run.pauses));
  e = await raises('select public.course_pause(2)');
  ok(/already paused/.test(e || ''), 'a second pause inside the first is refused', e);
  e = await raises('select public.course_pause(0)'); const e2 = await raises('select public.course_pause(15)'); const e3 = await raises('select public.course_pause(null)');
  ok(/1 to 14/.test(e || '') && /1 to 14/.test(e2 || '') && /1 to 14/.test(e3 || ''), 'a pause is 1 to 14 days');
  d = await one('select public.course_start_run(true)');
  ok(d.run.startedOn === today && d.run.repeat === 1 && J(d.run.pauses) === '[]', 'restart: fresh start today, pauses cleared, repeat + 1', J(d.run));
  d = await one('select public.course_start_run(true)');
  ok(d.run.repeat === 2, 'restart again: repeat 2');
  // limits, from states set directly
  await as(U.alice);
  await setRun(day(today, -30), [{ from: day(today, -25), days: 3 }, { from: day(today, -15), days: 3 }]);
  e = await raises('select public.course_pause(1)');
  ok(/both pauses/.test(e || ''), 'at most 2 pauses', e);
  await setRun(day(today, -30), [{ from: day(today, -25), days: 10 }]);
  e = await raises('select public.course_pause(5)');
  ok(/at most 14/.test(e || ''), '10 + 5 days is over 14 in all', e);
  d = await one('select public.course_pause(4)');
  ok(d.run.pauses.length === 2 && d.run.pauses[1].days === 4, '10 + 4 = 14 is allowed (the second pause)', J(d.run.pauses));
  await setRun(day(today, -400));
  e = await raises('select public.course_pause(3)');
  ok(/over/.test(e || ''), 'only while the run is going: a finished run cannot pause', e);
  d = await one('select public.course_start_run()');
  ok(d.run.startedOn === day(today, -400), 'start without restart on a finished run changes nothing');
  d = await one('select public.course_start_run(true)');
  ok(d.run.startedOn === today && d.run.repeat === 1, 'a finished run starts again with restart');
  // who may call
  await as(U.one);
  e = await raises('select public.course_start_run()'); ok(/not a course buyer/.test(e || ''), 'a 1:1 athlete cannot call course_start_run', e);
  e = await raises('select public.course_pause(3)'); ok(/not a course buyer/.test(e || ''), 'a 1:1 athlete cannot call course_pause', e);
  await as(U.nobody);
  e = await raises('select public.course_start_run()'); ok(/not a course buyer/.test(e || ''), 'a login with no account cannot either', e);
  ok(await one("select has_function_privilege('authenticated', 'public.course_start_run(boolean)', 'execute')") === true
     && await one("select has_function_privilege('authenticated', 'public.course_pause(integer)', 'execute')") === true
     && await one("select has_function_privilege('anon', 'public.course_start_run(boolean)', 'execute')") === false
     && await one("select has_function_privilege('anon', 'public.course_pause(integer)', 'execute')") === false, 'the two rpcs are granted to authenticated only');
  ok((await q("select proname from pg_proc where pronamespace = 'public'::regnamespace and proname in ('course_buyer_compose','course_buyer_sync','course_buyer_id','course_buyer_stamp','course_buyer_me','course_buyer_on_master','course_buyer_on_account','career_uniq') and (has_function_privilege('anon', oid, 'execute') or has_function_privilege('authenticated', oid, 'execute') or has_function_privilege('public', oid, 'execute'))")).length === 0,
    'every helper is revoked from public, anon and authenticated');
  // set_my_version
  await as(U.alice);
  e = await raises("select public.set_my_version('bogus')");
  ok(/no bogus version/.test(e || ''), 'a buyer cannot pick a version the master lacks', e);
  ok(await one("select public.set_my_version('adult')") === 'adult' && (await row('tps-alice_t')).data.athlete.version === 'adult', 'a buyer sets adult (and the dates stay)');
  await as(U.one);
  ok(await one("select public.set_my_version('u16')") === 'u16' && (await row('zz_one')).data.athlete.version === 'u16', '1:1 set_my_version: unchanged (writes the athlete\'s own row)');
  await db.query("insert into public.programs (athlete_id, data) values ('zz_nover', '{\"athlete\":{\"id\":\"zz_nover\"},\"cycles\":[]}'::jsonb)");
  await db.query("insert into public.athlete_identities (user_id, athlete_id) values ('00000000-0000-4000-8000-0000000000ee', 'zz_nover')");
  await as(U.nobody);
  e = await raises("select public.set_my_version('u16')");
  ok(/no u16 version/.test(e || ''), '1:1 set_my_version on a programme without versions: the old error, word for word', e);

  // ── erase ──
  group = 'erase';
  console.log('\ncoach_erase_person');
  await db.query("insert into public.athlete_progress (athlete_id, data) values ('tps-bob_t', '{\"x\":1}'::jsonb)");
  await as(U.coach, COACH);
  e = await raises("select public.coach_erase_person('athlete', 'tps-bob_t', 'tps-bob_t', '{}', false)");
  ok(/course buyer/.test(e || ''), 'kind athlete refuses a tps- id', e);
  e = await raises("select public.coach_erase_person('athlete', 'tps-master', 'tps-master', '{}', false)");
  ok(e !== null, 'the master is never erased', e);
  let dry = await one("select public.coach_erase_person('course', 'bob_t', null, '{}', true)");
  ok(dry.ok && dry.dry_run && dry.counts.programs === 1 && dry.counts.program_versions >= 1 && dry.counts.athlete_progress === 1 && dry.counts.tps_accounts === 1, 'a dry run of a course erase counts the buyer\'s copy, its versions and its progress', J(dry.counts).slice(0, 200));
  ok(!!(await row('tps-bob_t')), 'the dry run erased nothing');
  const real = await one("select public.coach_erase_person('course', 'bob_t', 'bob_t', '{}', false)");
  ok(real.ok && !real.dry_run, 'a real erase of a course buyer goes through');
  ok(!(await row('tps-bob_t')) && (await nver('tps-bob_t')) === 0 && Number(await one("select count(*) from public.athlete_progress where athlete_id = 'tps-bob_t'")) === 0
     && Number(await one("select count(*) from public.tps_accounts where username = 'bob_t'")) === 0 && Number(await one('select count(*) from auth.users where id = $1', [U.bob])) === 0,
    'it left nothing: no copy, no versions, no progress, no account, no sign-in');
  ok(!!(await row('tps-alice_t')) && !!(await row('tps-master')) && !!(await row('zz_one')), 'other buyers, the master and 1:1 programmes were not touched');
  const dry1 = await one("select public.coach_erase_person('athlete', 'zz_one', null, '{}', true)");
  ok(dry1.ok && dry1.counts.programs === 1, '1:1: an athlete erase still works as before (dry run)');

  // ── the parity checks and the result ──
  console.log('');
  for (const n of ['buyer-logins-kept', 'revoke-wipes', 'course-access-rule']) {
    const g2 = groups[n] || { pass: 0, fail: 1 };
    console.log('CHECK ' + n + ' ' + (g2.fail === 0 && g2.pass > 0 ? 'pass' : 'fail') + ' (' + g2.pass + ' assertions)');
  }
  console.log('\nRESULT ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.log('  FAIL crashed :: ' + String(e && e.message || e).split('\n').slice(0, 3).join(' | ')); console.log('\nRESULT ' + passed + ' passed, ' + (failed + 1) + ' failed'); process.exit(1); });
