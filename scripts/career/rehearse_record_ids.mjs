// Personal Record identity (records Phase 1A, 2026-12-13), rehearsed away from the live project on PGlite.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_record_ids.mjs
//
// The phone keeps Personal Records as one key, `<athlete_id>_1rm`, in the progress blob. New phones write `exId` on new entries; an older app
// resubmits the list without it. supabase/stage162_keep_record_ids.sql makes save_progress() carry the stored exId over, only when exactly
// one stored entry is plainly the same record. This proves it, saved as the athlete through save_progress(), and that scoring never notices.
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
const J = JSON.stringify;
const strip = l => l.map(e => { const c = JSON.parse(J(e)); delete c.exId; return c; });

let nAth = 0;
async function mkAthlete(db) {
  const i = ++nAth, id = 'zz_rid_' + i, sub = '30000000-0000-4000-8000-' + String(i).padStart(12, '0');
  await q(db, `insert into auth.users (id, email) values ($1, $2)`, [sub, `athlete.${id}@amirardekani.com`]);
  await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [sub, id]);
  await signIn(db, id);
  return id;
}
const signIn = (db, id) => q(db, `select set_config('request.jwt.claims', $1, false)`, [J({ sub: '30000000-0000-4000-8000-' + String(Number(id.slice(7))).padStart(12, '0'), role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
const rec = (lift, kg, d, exId, more) => Object.assign({ lift, kg, w: kg, r: 5, rpe: 8, d, t: 1760000000000 + kg, note: undefined }, more || {}, exId ? { exId } : {});
const clean = o => JSON.parse(J(o));
// save the list as a string (the usual shape) or as an array; extra = other progress keys in the same save
const put = (db, id, list, asArray, extra) => q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`,
  [id, J(Object.assign({}, extra || {}, { [id + '_1rm']: asArray ? clean(list) : J(clean(list)) }))]);
const raw = async (db, id) => (await q(db, `select data -> $2 as v from public.athlete_progress where athlete_id = $1`, [id, id + '_1rm']))[0]?.v;
const list = async (db, id) => { const v = await raw(db, id); return typeof v === 'string' ? JSON.parse(v) : v; };
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => J(k) + ':' + canon(v[k])).join(',') + '}' : J(v);
const idsOf = l => J(l.map(e => e.exId || null));

async function main() {
  const db = await openDb();
  console.log('\n1. the database from the snapshot, the career seeded');
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [J({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 60)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  ok(seeded && seeded.version === 1, `the phase 1 rulebook (${PHASE1_REV}) seeded`);
  const stage = read(path.join(ROOT, 'supabase', 'stage162_keep_record_ids.sql'));
  const s161 = read(path.join(ROOT, 'supabase', 'stage161_keep_log_ids.sql'));
  await runSql(db, s161, 'stage161');
  await runSql(db, stage, 'stage162');
  await runSql(db, stage, 'stage162 again');
  ok(true, 'stage162 applies, and applies a second time');

  const A = () => rec('Back Squat', 100, ago(10), 'barbell-back-squat');
  const B = () => rec('Bench Press', 80, ago(9), 'barbell-bench-press');
  const base = () => [A(), B()];

  console.log('\n2. an identical resubmission without exId keeps every id');
  for (const asArray of [false, true]) {
    const id = await mkAthlete(db);
    await put(db, id, base(), asArray);
    const before = await list(db, id), shapeBefore = typeof await raw(db, id);
    await put(db, id, strip(base()), asArray);
    const after = await list(db, id), shapeAfter = typeof await raw(db, id);
    // a carried id rewrites a string as jsonb's own text (key order, spacing), so the list is compared parsed; the shape must not change
    ok(canon(after) === canon(before) && shapeAfter === shapeBefore && shapeAfter === (asArray ? 'object' : 'string') && idsOf(await list(db, id)) === J(['barbell-back-squat', 'barbell-bench-press']), `${asArray ? 'array' : 'string'} form: every id kept, the stored list the same and in the same shape`, J(after));
  }
  { // string stored, array sent (and the reverse)
    const id = await mkAthlete(db);
    await put(db, id, base(), false);
    await put(db, id, strip(base()), true);
    ok(idsOf(await list(db, id)) === J(['barbell-back-squat', 'barbell-bench-press']), 'stored string, array sent: ids kept');
  }

  console.log('\n3. repeated saves stay identical');
  { const id = await mkAthlete(db);
    await put(db, id, base(), false);
    const seen = [];
    for (let k = 0; k < 3; k++) { await put(db, id, strip(base()), false); seen.push(J(await raw(db, id))); }
    ok(seen[0] === seen[1] && seen[1] === seen[2] && idsOf(await list(db, id)) === J(['barbell-back-squat', 'barbell-bench-press']), 'three saves without ids: the stored list is identical each time', seen.join('\n')); }

  console.log('\n4. a changed record gets no id');
  for (const [what, mut] of [['kg', e => { e.kg = 105; }], ['w', e => { e.w = 99; }], ['r', e => { e.r = 6; }], ['rpe', e => { e.rpe = 9; }], ['t', e => { e.t += 1; }], ['d', e => { e.d = ago(8); }], ['lift', e => { e.lift = 'Front Squat'; }]]) {
    const id = await mkAthlete(db);
    await put(db, id, base(), false);
    const next = strip(base()); mut(next[0]);
    await put(db, id, next, false);
    const l = await list(db, id);
    ok(!l[0].exId && l[1].exId === 'barbell-bench-press', `a different ${what}: no id on that record, the other keeps its own`, idsOf(l));
  }

  console.log('\n5. a supplied exId is never overwritten');
  { const id = await mkAthlete(db);
    await put(db, id, base(), false);
    const next = strip(base()); next[0].exId = 'goblet-squat';
    await put(db, id, next, false);
    const l = await list(db, id);
    ok(l[0].exId === 'goblet-squat' && l[1].exId === 'barbell-bench-press', 'a different supplied id stays; the entry without one takes its own', idsOf(l)); }

  console.log('\n6. deletion markers');
  { const id = await mkAthlete(db);
    await put(db, id, base(), false);
    const next = strip(base()); next[0] = { lift: 'Back Squat', d: A().d, del: true, t: 1760000000100 };
    await put(db, id, next, false);
    const l = await list(db, id);
    ok(l[0].del === true && !l[0].exId && l.length === 2 && l[1].exId === 'barbell-bench-press', 'an incoming deletion marker stays a marker, gets no id', J(l));
    await put(db, id, [strip(base())[1]], false);
    const l2 = await list(db, id);
    ok(l2.length === 1 && l2[0].exId === 'barbell-bench-press', 'an omitted record is not restored (the list is what was sent)', J(l2));
    const a = A();
    const marker = Object.assign(clean(a), { del: true });
    await put(db, id, [marker, B()], false);
    await put(db, id, strip([a, B()]), false);   // the same record again, plainly there; the stored copy is a deletion marker
    const l3 = await list(db, id);
    ok(!l3[0].exId && !l3[0].del && l3[1].exId === 'barbell-bench-press', 'a stored deletion marker never gives its id', J(l3)); }

  console.log('\n7. mixed units');
  { const id = await mkAthlete(db);
    const kgE = rec('Back Squat', 100, ago(10), 'id-kg'), lbE = rec('Back Squat', 100, ago(10), 'id-lb', { u: 'lb' }), plE = rec('Back Squat', 100, ago(10), 'id-plates', { u: 'plates' });
    await put(db, id, [kgE, lbE, plE], false);
    await put(db, id, strip([lbE, plE, kgE]), false);   // reordered too
    const l = await list(db, id);
    ok(idsOf(l) === J(['id-lb', 'id-plates', 'id-kg']) && l[0].u === 'lb', 'kg, lb and plates entries of one lift and day each keep their own id, none swapped', idsOf(l)); }

  console.log('\n8. duplicates are ambiguous');
  { const id = await mkAthlete(db);
    await put(db, id, [rec('Back Squat', 100, ago(10), 'dup-a'), rec('Back Squat', 100, ago(10), 'dup-b')], false);
    await put(db, id, strip([rec('Back Squat', 100, ago(10))]), false);
    const l = await list(db, id);
    ok(l.length === 1 && !l[0].exId, 'two stored entries match one incoming: no id', J(l)); }

  console.log('\n9. automatic versus hand-entered, and tests');
  for (const [what, stored, sent] of [['hand-entered stored, automatic sent', {}, { auto: true }], ['automatic stored, hand-entered sent', { auto: true }, {}], ['test stored, plain sent', { test: true }, {}]]) {
    const id = await mkAthlete(db);
    await put(db, id, [rec('Back Squat', 100, ago(10), 'src-id', stored)], false);
    await put(db, id, [rec('Back Squat', 100, ago(10), null, sent)], false);
    ok(!(await list(db, id))[0].exId, `${what}: no id`);
  }
  { const id = await mkAthlete(db);
    await put(db, id, [rec('Back Squat', 100, ago(10), 'auto-id', { auto: true, t: 0 })], false);
    await put(db, id, [rec('Back Squat', 100, ago(10), null, { auto: true, t: 0 })], false);
    ok((await list(db, id))[0].exId === 'auto-id', 'automatic with automatic (t: 0): the id is kept'); }

  console.log('\n10. other progress keys are byte-identical to what was sent');
  { const id = await mkAthlete(db);
    const extra = { [id + '_note']: 'a "quoted"\nstring \\ with ünïcode', [id + '_1rmx']: '[{"lift":"x"}]', [id + '_obj']: { a: [1, 2, { b: null }], c: 'd' }, [id + '_num']: 12.5, [id + '_hab_x']: '{"2026-01-01":1}' };
    await put(db, id, base(), false, extra);
    await put(db, id, strip(base()), false, extra);
    const d = (await q(db, `select data from public.athlete_progress where athlete_id = $1`, [id]))[0].data;
    const same = Object.keys(extra).every(k => J(d[k]) === J(extra[k]));
    ok(same && idsOf(await list(db, id)) === J(['barbell-back-squat', 'barbell-bench-press']), 'every other key equals what was sent, and the ids were still kept', J(d)); }

  console.log('\n11. career facts and XP do not notice the ids');
  { const facts = async id => (await q(db, `select kind, ref, day::text as day, value from public.career_facts where athlete_id = $1 and void_at is null order by kind, ref`, [id]))
      .map(r => [r.kind, r.ref, r.day, J(r.value)].join(' ').split(id).join('<id>')).join('\n');
    const xp = async id => { await signIn(db, id); return J((await q(db, `select public.get_profile($1) -> 'career' -> 'xp' as x`, [id]))[0].x); };
    const au = { auto: true, t: 0 };
    const lifts = [rec('Back Squat', 100, ago(30), null, au), rec('Back Squat', 105, ago(20), null, au), rec('Back Squat', 110, ago(10), null, au), rec('Bench Press', 80, ago(25), null, au), rec('Bench Press', 85, ago(12), null, au)];
    const withIds = lifts.map((e, i) => Object.assign({}, e, { exId: 'x' + i }));
    const a = await mkAthlete(db);                        // saved with ids, then resubmitted without
    await put(db, a, withIds, false); await put(db, a, lifts, false);
    const b = await mkAthlete(db);                        // never had ids
    await put(db, b, lifts, false); await put(db, b, lifts, false);
    await q(db, `select public.career_derive($1)`, [a]); await q(db, `select public.career_derive($1)`, [b]);
    const fa = await facts(a), fb = await facts(b);
    ok(fa.length > 0 && fa === fb, `the same records with and without ids make the same facts (${fa.split('\n').length} facts)`, fa + '\n---\n' + fb);
    const xa = await xp(a), xb = await xp(b);
    ok(xa === xb && xa !== 'null', `career XP is the same: ${xa}`, xa + ' vs ' + xb);
    ok(idsOf(await list(db, a)) === J(['x0', 'x1', 'x2', 'x3', 'x4']), 'and the athlete resubmitted without ids still holds all five ids'); }

  console.log('\n12. nothing to do when the key is missing on either side');
  { const id = await mkAthlete(db);
    await q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`, [id, J({ [id + '_other']: 'a' })]);
    await put(db, id, strip(base()), false);
    const l = await list(db, id);
    ok(!l.some(e => e.exId) && l.length === 2, 'the stored row has no _1rm key: the incoming list is stored as sent', idsOf(l));
    await q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`, [id, J({ [id + '_other']: 'b' })]);
    ok(idsOf(await list(db, id)) === J([null, null]), 'the incoming has no _1rm key: the stored list stays as it was');
    const id2 = await mkAthlete(db);
    await put(db, id2, base(), false);
    await q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`, [id2, J({ [id2 + '_other']: 'c' })]);
    ok(idsOf(await list(db, id2)) === J(['barbell-back-squat', 'barbell-bench-press']), 'the incoming has no _1rm key: the stored list (with ids) stays'); }
  { const id = await mkAthlete(db);   // an empty or broken value never breaks a save
    await put(db, id, base(), false);
    await q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`, [id, J({ [id + '_1rm']: 'not json at all' })]);
    ok((await raw(db, id)) === 'not json at all', 'a value that is not JSON is stored as sent');
    await q(db, `select public.save_progress($1, 'Zed Rid', $2::jsonb, null, null)`, [id, J({ [id + '_1rm']: '[]' })]);
    ok((await raw(db, id)) === '[]', 'an empty list is stored as sent'); }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
