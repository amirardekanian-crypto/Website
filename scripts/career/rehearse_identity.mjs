// Exercise identity in session logs (records Phase 1A, 2026-12-13), rehearsed away from the live project on PGlite.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_identity.mjs
//
// Phase 1A writes `exId` beside `ex` in every NEW log entry (program.html logExId()). This holds two facts:
//   1. Identity is invisible to scoring: the same sessions saved with and without `exId` make exactly the same career facts (career_derive()).
//   2. Codex's risk A, fixed by supabase/stage161_keep_log_ids.sql: a newer phone saves a session whose entries carry `exId`; an older app (or a
//      session queued before the update) then resubmits the SAME session without them. Before the fix save_session() kept the stored log only when
//      the new one was null, so the ids were lost; log_keep_ids() now carries them over, only where the entry plainly corresponds (section 3 is the
//      proof, including a circuit whose parent exId differs: no child id is carried then).
// Nothing here touches a real project. Exit code 1 if anything failed.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, PHASE1_REV } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let passed = 0, failed = 0;
function ok(cond, what, detail) {
  if (cond) { passed++; console.log('  ok   ' + what); }
  else { failed++; console.log('  FAIL ' + what + (detail ? '\n         ' + String(detail).split('\n').join('\n         ') : '')); }
}
const q = async (db, sql, params) => (await db.query(sql, params)).rows;
const ymd = d => d.toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };

async function asAthlete(db, id, i) {
  const sub = '20000000-0000-4000-8000-' + String(i).padStart(12, '0');
  await q(db, `insert into auth.users (id, email) values ($1, $2)`, [sub, `athlete.${id}@amirardekani.com`]);
  await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [sub, id]);
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub, role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
}
const entry = (ex, w, n, r, exId) => Object.assign({ ex, block: 'A', reps: String(n), sets: [{ w: String(w), n, r: String(r), d: true }, { w: String(w), n, r: String(r), d: true }], note: '' }, exId ? { exId } : {});
const stripIds = log => log.map(e => { const c = JSON.parse(JSON.stringify(e)); delete c.exId; (c.items || []).forEach(it => delete it.exId); return c; });
const save = (db, id, day, on, log) => q(db, `select public.save_session($1, 'Zed Id', $2, $3::date, $4::jsonb, null)`,
  [id, day, on, JSON.stringify({ status: 'done', session_rpe: 7, duration_min: 50, summary: 'x', log })]);

async function main() {
  const db = await openDb();
  console.log('\n1. the database from the snapshot, the career seeded');
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [JSON.stringify({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 60)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  ok(seeded && seeded.version === 1, `the phase 1 rulebook (${PHASE1_REV}) seeded`);

  console.log('\n2. ids in the log change no career fact');
  const plan = [[1, ago(20), 80], [1, ago(13), 85], [1, ago(6), 90]];
  const facts = async id => (await q(db, `select kind, ref, day::text as day, value from public.career_facts where athlete_id = $1 and void_at is null order by kind, ref`, [id]))
    .map(r => [r.kind, r.ref, r.day, JSON.stringify(r.value)].join(' ')).join('\n');
  await asAthlete(db, 'zz_id_with', 1);
  for (const [d, on, w] of plan) await save(db, 'zz_id_with', d, on, [entry('Back Squat', w, 5, 8, 'barbell-back-squat'), entry('Bench Press', w - 20, 5, 8, 'barbell-bench-press')]);
  await asAthlete(db, 'zz_id_without', 2);
  for (const [d, on, w] of plan) await save(db, 'zz_id_without', d, on, [entry('Back Squat', w, 5, 8), entry('Bench Press', w - 20, 5, 8)]);
  await q(db, `select public.career_derive('zz_id_with')`); await q(db, `select public.career_derive('zz_id_without')`);
  const fw = await facts('zz_id_with'), fo = await facts('zz_id_without');
  ok(fw.length > 0 && fw === fo, `the same sessions with and without exId make the same facts (${fw.split('\n').length} facts)`, 'with:\n' + fw + '\nwithout:\n' + fo);

  console.log('\n3. Codex\'s risk A, fixed by stage161: an older app resubmits a session without the ids');
  const stage = read(path.join(ROOT, 'supabase', 'stage161_keep_log_ids.sql'));
  await runSql(db, stage, 'stage161');
  await runSql(db, stage, 'stage161 again');
  ok(true, 'stage161 applies, and applies a second time');
  await asAthlete(db, 'zz_id_resub', 3);
  const circ = (name2, rounds) => ({ ex: 'Finisher', exId: 'finisher-circuit', block: 'B', circuit: true, items: [{ name: 'Push-Up', w: '', exId: 'push-up' }, { name: name2, w: '', exId: 'air-squat' }], rounds, note: '' });
  const test = { ex: 'Broad Jump', exId: 'broad-jump', block: 'T', reps: null, test: true, sets: [{ w: '', n: 1, r: '', d: true }], note: '' };
  const log = [entry('Back Squat', 90, 5, 8, 'barbell-back-squat'), circ('Air Squat', '3'), test];
  const get = async id => (await q(db, `select log from public.session_history where athlete_id = $1`, [id]))[0].log;
  const ids = l => JSON.stringify(l.map(e => [e.exId || null, (e.items || []).map(it => it.exId || null)]));
  await save(db, 'zz_id_resub', 1, ago(2), log);
  const stored1 = await get('zz_id_resub');
  ok(stored1[0].exId === 'barbell-back-squat' && stored1[1].items[0].exId === 'push-up' && stored1[2].exId === 'broad-jump', 'the newer phone\'s save keeps every exId (entries and circuit items)', JSON.stringify(stored1));
  const factsBefore = async () => { await q(db, `select public.career_derive('zz_id_resub')`); return facts('zz_id_resub'); };
  const fBefore = await factsBefore();

  console.log('\n3.1 the identical resubmission without ids keeps every id');
  await save(db, 'zz_id_resub', 1, ago(2), stripIds(log));
  const s2 = await get('zz_id_resub');
  ok(JSON.stringify(s2) === JSON.stringify(stored1), 'identical resubmission: the stored log is byte-for-byte the one with ids (entries, circuit, circuit items, test card)', JSON.stringify(s2));
  const rows = (await q(db, `select count(*)::int as n from public.session_history where athlete_id = 'zz_id_resub'`))[0].n;
  ok(rows === 1, 'the resubmission is one session, not two');
  const fAfter = await factsBefore();
  ok(fBefore === fAfter, `career_derive before and after the resubmission: identical facts (${fAfter.split('\n').length})`, fBefore + '\n---\n' + fAfter);

  console.log('\n3.2 a supplied id is never overwritten');
  const diff = stripIds(log); diff[0].exId = 'goblet-squat'; diff[1].items[0].exId = 'knee-push-up';
  await save(db, 'zz_id_resub', 1, ago(2), diff);
  const s3 = await get('zz_id_resub');
  ok(s3[0].exId === 'goblet-squat' && s3[1].items[0].exId === 'knee-push-up', 'a different supplied exId stays the new one (entry and circuit item)', JSON.stringify(s3));
  ok(s3[1].exId === 'finisher-circuit' && s3[1].items[1].exId === 'air-squat' && s3[2].exId === 'broad-jump', 'the entries without ids beside it still take theirs');

  console.log('\n3.3 a changed entry gets no id');
  const reset = async l => { await save(db, 'zz_id_resub', 1, ago(2), l); };
  await reset(log);
  const changed = stripIds(log);
  changed[0].sets = [{ w: '95', n: 5, r: '8', d: true }];           // different sets
  const s4 = await (async () => { await save(db, 'zz_id_resub', 1, ago(2), changed); return get('zz_id_resub'); })();
  ok(!s4[0].exId && s4[1].exId === 'finisher-circuit', 'different sets: no id on that entry, the others keep theirs', ids(s4));
  for (const [what, mut] of [
    ['a different block', l => { l[0].block = 'C'; }],
    ['a different ex', l => { l[0].ex = 'Front Squat'; }],
    ['a different type (standard became test)', l => { l[0].test = true; l[0].reps = null; }],
    ['a different type (test became standard)', l => { delete l[2].test; }],
    ['a different type (circuit became standard)', l => { delete l[1].circuit; l[1].sets = []; }],
  ]) {
    await reset(log);
    const c = stripIds(log); mut(c);
    await save(db, 'zz_id_resub', 1, ago(2), c);
    const st = await get('zz_id_resub');
    const idx = what.includes('test became') ? 2 : what.includes('circuit became') ? 1 : 0;
    ok(!st[idx].exId, `${what}: no id`, ids(st));
  }
  await reset(log);
  const c2 = stripIds(log); c2[1].items[1].name = 'Jump Squat';
  await save(db, 'zz_id_resub', 1, ago(2), c2);
  const s5 = await get('zz_id_resub');
  ok(!s5[1].exId && !s5[1].items[0].exId && !s5[1].items[1].exId, 'a circuit with a different item name: no id on the circuit or any item', ids(s5));
  await reset(log);
  const c3 = stripIds(log); c3[1].items.pop();
  await save(db, 'zz_id_resub', 1, ago(2), c3);
  const s6 = await get('zz_id_resub');
  ok(!s6[1].exId && !s6[1].items[0].exId, 'a circuit with a different item count: no id', ids(s6));
  await reset(log);
  const c4 = stripIds(log); c4[1].rounds = '4';
  await save(db, 'zz_id_resub', 1, ago(2), c4);
  const s7 = await get('zz_id_resub');
  ok(!s7[1].exId && !s7[1].items[0].exId, 'a circuit with different rounds: no id', ids(s7));

  console.log('\n3.3b circuit parent ids: a different parent carries no child ids');
  const circLog = (parentId, itemId) => [{ ex: 'Finisher', ...(parentId ? { exId: parentId } : {}), block: 'B', circuit: true, items: [{ name: 'Press', w: '', ...(itemId ? { exId: itemId } : {}) }], rounds: '3', note: '' }];
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-A', 'press-A'));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-B', null));
  let cs = await get('zz_id_resub');
  ok(cs[0].exId === 'parent-B' && !cs[0].items[0].exId, 'different parent ids: the incoming parent stays, its item gets no id', ids(cs));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-A', 'press-A'));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-A', null));
  cs = await get('zz_id_resub');
  ok(cs[0].exId === 'parent-A' && cs[0].items[0].exId === 'press-A', 'same parent id: the item id is carried', ids(cs));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-A', 'press-A'));
  await save(db, 'zz_id_resub', 1, ago(2), circLog(null, null));
  cs = await get('zz_id_resub');
  ok(cs[0].exId === 'parent-A' && cs[0].items[0].exId === 'press-A', 'incoming parent without an id: parent and item ids carried as before', ids(cs));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-A', 'press-A'));
  await save(db, 'zz_id_resub', 1, ago(2), circLog('parent-B', 'press-B'));
  cs = await get('zz_id_resub');
  ok(cs[0].exId === 'parent-B' && cs[0].items[0].exId === 'press-B', 'different parent ids: a supplied child id is kept', ids(cs));

  console.log('\n3.4 a log of a different length copies nothing');
  await reset(log);
  await save(db, 'zz_id_resub', 1, ago(2), stripIds(log).slice(0, 2));
  const s8 = await get('zz_id_resub');
  ok(s8.length === 2 && ids(s8) === JSON.stringify([[null, []], [null, [null, null]]]), 'shorter log: nothing copied, entries not added or removed', ids(s8));
  await reset(log);
  await save(db, 'zz_id_resub', 1, ago(2), [...stripIds(log), entry('Row', 50, 8, 8)]);
  const s9 = await get('zz_id_resub');
  ok(s9.length === 4 && !s9.some(e => e.exId), 'longer log: nothing copied', ids(s9));

  console.log('\n3.5 coach replacement is exactly as before');
  await reset(log);
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ email: 'amirardekanian@gmail.com', role: 'authenticated', sub: '00000000-0000-4000-8000-00000000c0c0' })]);
  await q(db, `select public.save_session($1, 'Zed Id', 1, $2::date, $3::jsonb, null)`,
    ['zz_id_resub', ago(2), JSON.stringify({ status: 'done', replace_log: true, log: stripIds(log) })]);
  const s10 = await get('zz_id_resub');
  ok(!s10.some(e => e.exId) && !s10.some(e => (e.items || []).some(it => it.exId)), 'replace_log by the coach: the log is the one sent, no id carried', ids(s10));
  await asAthlete(db, 'zz_id_resub_b', 4);

  console.log('\n3.6 a null or absent log keeps the stored one');
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: '20000000-0000-4000-8000-000000000004', role: 'authenticated', email: 'athlete.zz_id_resub_b@amirardekani.com' })]);
  await q(db, `select public.save_session('zz_id_resub_b', 'Zed B', 1, $1::date, $2::jsonb, null)`, [ago(2), JSON.stringify({ status: 'done', summary: 'x', log })]);
  const b1 = await get('zz_id_resub_b');
  await q(db, `select public.save_session('zz_id_resub_b', 'Zed B', 1, $1::date, $2::jsonb, null)`, [ago(2), JSON.stringify({ status: 'done', summary: 'y' })]);
  const b2 = await get('zz_id_resub_b');
  ok(JSON.stringify(b1) === JSON.stringify(b2) && b2[0].exId === 'barbell-back-squat', 'no log in the new session: the stored one (with its ids) stays', ids(b2));
  await q(db, `select public.save_session('zz_id_resub_b', 'Zed B', 1, $1::date, $2::jsonb, null)`, [ago(2), JSON.stringify({ status: 'done', summary: 'z', log: null })]);
  ok(JSON.stringify(await get('zz_id_resub_b')) === JSON.stringify(b1), 'a null log: the stored one stays');

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
