// Stage 167 (a performance record improves ONE recognised earlier result, forward only from a first day), rehearsed on PGlite. Writes nothing live.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_rec_fix.mjs
//
// Two databases are built the same way (stand-in + schema snapshot + stage161/162/163 + the same Spine and rulebook seed as
// rehearse_record_engine.mjs): OLD keeps career_rec_scan() as the snapshot has it, NEW applies supabase/stage167_records_dominance.sql with
// __FIX_DAY__ = today - 5 days (FIX). Every case is one made-up athlete with the same sessions saved through save_session() in both, and
// career_record_events() read from both. "PR" = a row kind 'performance' with counts = true on the day of the last session.
// A Amir's Leg Press   B one earlier best   C2 trade-offs   D the reverse case   E forward only (before FIX = OLD, whole rows)
// F strength + feedback rows unchanged   G assisted   H bodyweight   I units   J cycle bests   K the stage's guard.   Exit 1 on any failure.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, PHASE1_REV } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ymd = d => d.toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };
const FIX = ago(5), fixAgo = k => 5 - k;        // FIX+k is fixAgo(k) days ago (k 0..5)
const SEC = {}; let pass = 0, fail = 0, sec = '?';
const q = async (db, sql, p) => (await db.query(sql, p)).rows;
function ok(c, what, detail) { SEC[sec] ??= [0, 0]; if (c) { pass++; SEC[sec][0]++; console.log('  ok   ' + what); } else { fail++; SEC[sec][1]++; console.log('  FAIL ' + what + (detail ? '\n         ' + detail : '')); } }

const SPINE = [
  ['leg-press', 'Leg Press', [], 'squat', 'none', ['machine'], ['strength']],
  ['barbell-back-squat', 'Back Squat', ['back squat'], 'squat', 'none', ['barbell', 'rack'], ['strength']],
  ['push-up', 'Push-Up', [], 'push-horizontal', 'none', ['floor'], ['strength']],
  ['machine-assisted-pull-up', 'Machine Assisted Pull-Up', [], 'pull-vertical', 'none', ['machine'], ['strength']],
];
async function setup(newRule, fixDay) {
  const db = await openDb();
  await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase/xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [JSON.stringify({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 400)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  if (!seeded || seeded.version !== 1) throw new Error('the rulebook did not seed');
  for (const f of ['stage161_keep_log_ids.sql', 'stage162_keep_record_ids.sql', 'stage163_record_engine.sql']) await runSql(db, read(path.join(ROOT, 'supabase', f)), f);
  for (const [id, name, aliases, pattern, impact, equipment, qualities] of SPINE)
    await q(db, `insert into public.exercises (id, name, aliases, pattern, impact, equipment, qualities, status) values ($1,$2,$3::text[],$4,$5,$6::text[],$7::text[],'approved')`, [id, name, aliases, pattern, impact, equipment, qualities]);
  // FIX is in the past, which the stage's own guard refuses (that is what K proves), so NEW gets the file with only the guard block cut out
  if (newRule) await runSql(db, stageSql(fixDay ?? FIX).replace(/do \$g\$ begin[\s\S]*?end \$g\$;/, ''), 'stage167');
  return db;
}
const stageSql = day => read(path.join(ROOT, 'supabase/stage167_records_dominance.sql')).split('2026-12-15').join(day);   // the live first day, replaced by the test's

const uids = [{}, {}]; let uidN = 0;
async function as(db, k, id) {
  if (!uids[k][id]) { uids[k][id] = '20000000-0000-4000-8000-' + String(++uidN).padStart(12, '0'); await q(db, `insert into auth.users (id, email) values ($1,$2)`, [uids[k][id], `a.${id}@x.com`]); await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1,$2,null)`, [uids[k][id], id]); }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uids[k][id], role: 'authenticated', email: `a.${id}@x.com` })]);
}
const mk = sets => sets.map(([w, n, r]) => ({ w: String(w), n, r: r === undefined || r === '' ? '' : String(r), d: true }));
const E = (ex, id, sets) => ({ ex, exId: id, block: 'Main', reps: String(sets[0][1]), sets: mk(sets), note: '' });
const LP = (...s) => E('Leg Press', 'leg-press', s);
const SQ = (...s) => E('Back Squat', 'barbell-back-squat', s);
let DBS, nth = 0;
// one athlete, the same sessions in OLD and NEW; sessions: [[daysAgo, [entries]], ...]; cycles: [[startAgo, endAgo], ...] optional (program)
async function run(sessions, cycles) {
  const id = 'zz_f' + (++nth), out = [];
  for (const [k, db] of DBS.entries()) {
    if (cycles) await q(db, `insert into public.programs (athlete_id, data) values ($1,$2::jsonb)`, [id, JSON.stringify({ athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: cycles.length - 1,
      cycles: cycles.map((c, i) => ({ num: i + 1, startDate: ago(c[0]), endDate: ago(c[1]) })), workouts: { days: [{ id: 1, blocks: [{ exercises: [{ type: 'standard', name: 'Back Squat' }] }] }] }, programHistory: cycles.slice(0, -1).map((c, i) => ({ id: 'p' + i, days: [{}] })) })]);
    await as(db, k, id);
    for (const [a, log] of sessions) await q(db, `select public.save_session($1,$2,1,$3::date,$4::jsonb,null)`, [id, 'Zed ' + id, ago(a), JSON.stringify({ status: 'Complete', session_rpe: 7, duration_min: 50, summary: 'x', log })]);
    out.push((await q(db, `select to_char(d,'YYYY-MM-DD') as d, plan_day, session_order, cycle, ex_key, ex_name, ex_id, measure, kind, lifetime, set_w::float as set_w, set_n::float as set_n, set_rpe::float as set_rpe, est::float as est, prev, reason, retest, counts from public.career_record_events($1)`, [id])));
  }
  return { id, old: out[0], neu: out[1] };
}
const last = sessions => ago(Math.min(...sessions.map(s => s[0])));
const pr = (rows, day) => rows.filter(r => r.kind === 'performance' && r.counts && r.d === day);
const show = rs => rs.length ? rs.map(r => `${r.set_w}x${r.set_n} (prev ${r.prev})`).join('; ') : 'no PR';
const RES = [];
// one case: baseline entries at FIX-20 (or base), a single later set; expect NEW PR prev string (or null), optional OLD expectation
async function pcase(tag, base, later, newPrev, oldPr, o = {}) {
  const baseAgo = o.baseAgo ?? 25, laterAgo = o.laterAgo ?? fixAgo(2), mkE = o.mk ?? LP;
  const ss = [[baseAgo, [].concat(base)], [laterAgo, [mkE(later)]]];
  const r = await run(ss, o.cycles), day = ago(laterAgo), pn = pr(r.neu, day), po = pr(r.old, day);
  const wantN = newPrev !== null, okN = wantN ? pn.length === 1 && `${pn[0].prev}`.replace(/kg|lb/g, '').replace(/\s/g, '') === newPrev : pn.length === 0;
  RES.push([tag, show(pn), show(po)]);
  ok(okN, `${tag}: NEW ${show(pn)}`, `expected ${wantN ? 'PR prev ' + newPrev : 'no PR'}; old ${show(po)}`);
  if (oldPr !== undefined) ok((po.length > 0) === oldPr, `${tag}: OLD ${oldPr ? 'is' : 'is not'} a PR (${show(po)})`);
  return r;
}
const sameRows = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function main() {
  DBS = [await setup(false), await setup(true)];
  const lpBase = () => LP([120, 10, 7], [140, 12, 7], [160, 10, 8], [180, 10, 8]);
  const sing = (w, n, r = 7) => [w, n, r];

  sec = 'A'; console.log('\nA. Amir Leg Press: 120x10, 140x12, 160x10, 180x10 then one set');
  await pcase('A 180x10', lpBase(), sing(180, 10), null, false);
  await pcase('A 180x11', lpBase(), sing(180, 11), '180x10', false);
  await pcase('A 180x12', lpBase(), sing(180, 12), '180x10', false);
  await pcase('A 180x13', lpBase(), sing(180, 13), '180x10', true);
  await pcase('A 182.5x10', lpBase(), sing(182.5, 10), '180x10', true);
  // the old-bug proof printed as checks on the table above: 180x11 and 180x12 are not PRs in OLD (asserted).

  sec = 'B'; console.log('\nB. one earlier best 100x10');
  const b = () => LP([100, 10, 8]);
  await pcase('B 100x10', b(), sing(100, 10, 8), null);
  await pcase('B 100x11', b(), sing(100, 11), '100x10');
  await pcase('B 105x10', b(), sing(105, 10), '100x10');
  await pcase('B 105x11', b(), sing(105, 11), '100x10');
  await pcase('B 110x5', b(), sing(110, 5), null);
  await pcase('B 95x12', b(), sing(95, 12), null);
  { const r = await pcase('B 100x5 at RPE 6 (base RPE 8)', LP([100, 5, 8]), sing(100, 5, 6), null, false);
    const day = ago(fixAgo(2)), kn = r.neu.filter(x => x.d === day).map(x => x.kind + (x.counts ? '+' : '')), ko = r.old.filter(x => x.d === day).map(x => x.kind + (x.counts ? '+' : ''));
    ok(sameRows(kn, ko) && kn.includes('feedback'), `B lower RPE: NEW rows [${kn}] equal OLD [${ko}] and the row is feedback`); }

  sec = 'C2'; console.log('\nC2. trade-offs');
  await pcase('C2 110x5 over 100x10 + 120x3', LP([100, 10, 8], [120, 3, 8]), sing(110, 5), null);
  await pcase('C2 100x11 over 100x10 + 110x12', LP([100, 10, 8], [110, 12, 8]), sing(100, 11), null);

  sec = 'D'; console.log('\nD. reverse case: 100x10 and 108x8, then 105x10');
  await pcase('D 105x10', LP([100, 10, 8], [108, 8, 8]), sing(105, 10), '100x10', false);

  sec = 'E'; console.log('\nE. forward only');
  { const cases = [['A 180x11', lpBase(), sing(180, 11)], ['A 182.5x10', lpBase(), sing(182.5, 10)], ['B 105x10', b(), sing(105, 10)], ['B 100x11', b(), sing(100, 11)], ['D 105x10', LP([100, 10, 8], [108, 8, 8]), sing(105, 10)]];
    for (const [t, base, later] of cases) { const r = await run([[25, [].concat(base)], [fixAgo(-2) < 0 ? 7 : 7, [LP(later)]]]); ok(sameRows(r.old, r.neu), `E ${t} dated FIX-2: every row, every column identical OLD/NEW (${r.neu.length} rows)`); }
    // mixed history: before FIX identical; after FIX the new rule shows its difference
    const r = await run([[30, [lpBase()]], [20, [LP(sing(180, 11))]], [10, [LP(sing(182.5, 10))]], [fixAgo(1), [LP(sing(182.5, 11))]], [fixAgo(3), [LP(sing(185, 12))]]]);
    const before = x => x.filter(w => w.d < FIX);
    ok(sameRows(before(r.old), before(r.neu)) && before(r.neu).length > 0, `E mixed history: ${before(r.neu).length} rows dated before FIX identical OLD/NEW`);
    console.log('       after FIX NEW: ' + show(r.neu.filter(w => w.d >= FIX && w.kind === 'performance' && w.counts)) + ' | OLD: ' + show(r.old.filter(w => w.d >= FIX && w.kind === 'performance' && w.counts))); }

  sec = 'F'; console.log('\nF. strength and feedback unchanged');
  { for (const [nm, ss] of [
      ['rising estimate, easier matched sets', [[30, [SQ([100, 5, 9])]], [20, [SQ([100, 5, 8])]], [12, [SQ([110, 5, 8])]], [fixAgo(1), [SQ([110, 5, 7])]], [fixAgo(3), [SQ([120, 3, 9], [110, 5, 6])]], [1, [SQ([120, 3, 6])]]]],
      ['a performance record and strength together after FIX', [[30, [SQ([100, 5, 9])]], [fixAgo(1), [SQ([105, 5, 8], [100, 6, 9])]], [fixAgo(3), [SQ([105, 5, 6])]], [fixAgo(4), [SQ([110, 6, 8])]]]]]) {
      const r = await run(ss), sf = x => x.filter(w => w.kind === 'strength' || w.kind === 'feedback').map(w => [w.d, w.ex_key, w.kind, w.counts, w.est, w.prev]);
      ok(sameRows(sf(r.old), sf(r.neu)) && sf(r.neu).length > 0, `F ${nm}: ${sf(r.neu).length} strength/feedback rows identical (kind, counts, est, prev)`);
      const cnt = {}; for (const w of r.neu) if (w.counts && w.lifetime) { const k = w.d + w.ex_key; cnt[k] = (cnt[k] || 0) + 1; }
      ok(Object.values(cnt).every(c => c <= 1), `F ${nm}: at most one counted lifetime row per exercise per session in NEW`); } }

  sec = 'G'; console.log('\nG. assisted (help, less is better)');
  { const AS = (...s) => E('Machine Assisted Pull-Up', 'machine-assisted-pull-up', s), base = () => AS([40, 8, 8]), o = { mk: (s) => AS(s) };
    await pcase('G 40x9', base(), sing(40, 9), '40x8', undefined, o); await pcase('G 35x8', base(), sing(35, 8), '40x8', undefined, o); await pcase('G 45x10', base(), sing(45, 10), null, undefined, o); }

  sec = 'H'; console.log('\nH. bodyweight');
  { const PU = (...s) => E('Push-Up', 'push-up', s), o = { mk: s => PU(s) };
    await pcase('H 13 reps', PU(['', 12, '']), ['', 13, ''], '12reps', undefined, o); await pcase('H 12 reps', PU(['', 12, '']), ['', 12, ''], null, undefined, o); }

  sec = 'I'; console.log('\nI. units stay separate');
  { const lb = (w, n) => LP([w + ' lb', n, 7]);
    const r = await run([[25, [LP([100, 10, 8])]], [fixAgo(2), [lb(220, 11)]]]);
    const dd = ago(fixAgo(2)), m = r.neu.filter(w => w.d === dd);
    console.log('       measures on the later day: ' + m.map(w => w.measure + ' ' + w.kind + (w.counts ? '+' : '')).join(', '));
    ok(m.length === 1 && m[0].measure === 'lb' && m[0].kind === 'baseline' && sameRows(r.old, r.neu), 'I a lb set (220 lb x 11) is its own series: a lb baseline, no PR against the kg 100x10, rows identical to OLD', JSON.stringify(m.map(w => [w.measure, w.kind]))); }

  sec = 'J'; console.log('\nJ. cycle bests');
  { const cyc = [[100, 61], [60, 0]], cb = (r, day) => r.filter(w => w.d === day && w.kind === 'cycle_best').map(w => `${w.set_w}x${w.set_n}`);
    let r = await run([[90, [LP([200, 10, 8])]], [40, [LP([150, 12, 8])]], [fixAgo(2), [LP([160, 12, 8])]]], cyc); let d = ago(fixAgo(2));
    console.log(`       J1 160x12 over cycle 150x12: NEW [${cb(r.neu, d)}] OLD [${cb(r.old, d)}]`); ok(cb(r.neu, d).length === 1, 'J1 160x12 is a cycle best in NEW');
    r = await run([[90, [LP([190, 12, 8])]], [40, [LP([140, 12, 8])]], [30, [LP([180, 10, 8])]], [fixAgo(2), [LP([180, 11, 8])]]], cyc);
    console.log(`       J2 (the example as written) 180x11 after 140x12, 180x10: NEW [${cb(r.neu, d)}] OLD [${cb(r.old, d)}], lifetime PR NEW ${show(pr(r.neu, d))}`);
    ok(pr(r.neu, d).length === 0, 'J2 not a lifetime record (190x12 earlier)'); RES.push(['J2 cycle_best 180x11 (example as written)', cb(r.neu, d).join() || 'none', cb(r.old, d).join() || 'none']);
    r = await run([[90, [LP([190, 12, 8])]], [40, [LP([120, 10, 7], [140, 12, 7], [160, 10, 8], [180, 10, 8])]], [fixAgo(2), [LP([180, 11, 8])]]], cyc);
    console.log(`       J3 cycle holds 120x10..180x10 in one session, then 180x11: NEW [${cb(r.neu, d)}] OLD [${cb(r.old, d)}]`);
    ok(pr(r.neu, d).length === 0 && cb(r.neu, d).length === 1 && cb(r.old, d).length === 0, 'J3 cycle_best in NEW, not in OLD, and not a lifetime record'); RES.push(['J3 cycle_best 180x11 (cycle has the whole session)', cb(r.neu, d).join() || 'none', cb(r.old, d).join() || 'none']); }

  sec = 'K'; console.log('\nK. the stage guard');
  { const def = async db => (await q(db, `select pg_get_functiondef('public.career_rec_scan(jsonb)'::regprocedure) as f`))[0].f;
    const tryApply = async (db, sql) => { try { await runSql(db, sql, 'k'); return null; } catch (e) { try { await db.exec('rollback'); } catch {} return e.message.split('\n')[0]; } };
    let db = await setup(false), before = await def(db), err = await tryApply(db, stageSql(ago(0)));
    ok(err && /must be after today/.test(err) && before === await def(db), 'K a first day of today is refused and the function is unchanged', err);
    err = await tryApply(db, stageSql(ago(1)));
    ok(err && /must be after today/.test(err) && before === await def(db), 'K a first day in the past is refused', err);
    await as(db, 0, 'zz_k1'); await q(db, `select public.save_session('zz_k1','Zed',1,$1::date,$2::jsonb,null)`, [ago(0), JSON.stringify({ status: 'Complete', session_rpe: 7, duration_min: 50, summary: 'x', log: [LP([100, 10, 8])] })]);
    await q(db, `update public.session_history set completed_on = current_date + 3 where athlete_id = 'zz_k1'`);
    err = await tryApply(db, stageSql(ago(-1)));
    ok(err && /already dated on or after/.test(err) && before === await def(db), 'K a future day with a session already dated on or after it is refused', err);
    err = await tryApply(db, stageSql(ago(-4)));
    ok(err === null && before !== await def(db), 'K a day after every session applies (control)', err); }

  console.log('\nTable (NEW | OLD):'); for (const r of RES) console.log('  ' + r[0].padEnd(52) + ' NEW: ' + r[1].padEnd(34) + ' OLD: ' + r[2]);
  console.log('\nPer section: ' + Object.entries(SEC).map(([k, v]) => `${k} ${v[0]}/${v[0] + v[1]}`).join('  '));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
