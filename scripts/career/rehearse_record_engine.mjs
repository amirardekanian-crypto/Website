// The record engine in shadow (records Phase 1B, 2026-12-13), rehearsed away from the live project on PGlite.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_record_engine.mjs
//
// supabase/stage163_record_engine.sql adds public.career_record_events(athlete): a stable function that RETURNS rows ("this set is a baseline /
// a performance record / a strength record / feedback / a cycle best") and WRITES NOTHING. Nothing calls it. This file holds:
//   1. fifteen cases, one made-up athlete each (zz_r1 ...), made through the real doors (save_progress(), save_session() as the athlete,
//      coach_hide_session() as the coach), each asserting the exact rows and printing a compact table;
//   2. the proof that nothing else moved: the whole run is built TWICE, on a database with stage161+162 only (A) and on one that also has
//      stage163 applied (twice) and the engine called for every athlete (B); every athlete's live career facts and get_profile()->'career'
//      must be identical, and the row counts of every public table before and after the calls must be identical;
//   3. the timing: one athlete with ~400 sessions x 6 exercises x 4 sets, career_record_events() next to career_entry_sets(), median of 5.
//
// THE RULES, as built (the header of stage163 holds the short form)
//   Order: completed_on, then the session's finish time (fin; none sorts last), then the plan day. History before a session = every earlier
//     session in that order + Personal Records entries dated before its day (manual or tested only: never `auto`, never a deletion).
//   Identity: exId when the entry has a non-empty string one; a name-only entry joins an exId series only when the athlete logged that EXACT
//     stored string with exactly ONE distinct exId anywhere (visible sessions); otherwise it is its own series keyed `name:<exact string>`.
//     No case/space folding, no aliases. A series is (identity, measure): kg, lb, plates, reps (no weight at all), assist-kg/lb/plates.
//   Eligibility: the Spine entry by exId (approved) else the ONE approved entry with exactly that name or alias; impact none/null and a strength
//     pattern, or an isolation exercise on a cable whose name says single/one arm/hand. Never: circuits, `test` entries, entries with reps null,
//     warm|prep|activation|mobility blocks, sets without reps, sets not in the entry's measure (the first logged weighted set's unit),
//     a bodyweight set inside a weighted entry.
//   Performance: not matched (no earlier point with weight AND reps both at least as big; assisted: weight at most) and a meaningful step on a
//     comparable earlier point (more weight by a step at no more reps, or at least the weight and one more rep; assisted flipped). Bodyweight:
//     one rep more than ever.
//   Strength: estimate (career_set_est, the maths of career_entry_sets) above every earlier estimate (sets and Personal Records kg), and the set
//     never matched or surpassed. A matched/surpassed set with a higher estimate is 'feedback' (no reward). Needs an earlier estimate to beat.
//   One counted lifetime row per exercise identity per session (strength before performance, then kg, lb, plates, reps, assist).
//   Cycle best: same rules against the same cycle's earlier sessions only, when the set is no lifetime record; no row for a cycle's first result.
// Exit code 1 if anything failed.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, PHASE1_REV } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const COACH_JWT = JSON.stringify({ email: 'amirardekanian@gmail.com', role: 'authenticated', sub: '00000000-0000-4000-8000-00000000c0c0' });
let passed = 0, failed = 0;
let QUIET = false;
const say = s => { if (!QUIET) console.log(s); };
function ok(cond, what, detail) {
  if (QUIET) return;
  if (cond) { passed++; console.log('  ok   ' + what); }
  else { failed++; console.log('  FAIL ' + what + (detail ? '\n         ' + String(detail).split('\n').join('\n         ') : '')); }
}
const q = async (db, sql, params) => (await db.query(sql, params)).rows;
const ymd = d => d.toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };
const daysAgo = s => Math.round((Date.parse(ago(0)) - Date.parse(s)) / 86400000);

let uidN = 0;
const uids = {};
async function asAthlete(db, id) {
  if (!uids[id]) {
    uids[id] = '20000000-0000-4000-8000-' + String(++uidN).padStart(12, '0');
    await q(db, `insert into auth.users (id, email) values ($1, $2)`, [uids[id], `athlete.${id}@amirardekani.com`]);
    await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [uids[id], id]);
  }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uids[id], role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
}
const asCoach = db => q(db, `select set_config('request.jwt.claims', $1, false)`, [COACH_JWT]);

// log builders. sets: [[w, n, rpe], ...] (w '' = no weight)
const mkSets = sets => sets.map(([w, n, r]) => ({ w: String(w), n, r: r === undefined || r === '' ? '' : String(r), d: true }));
const E = (ex, sets, o = {}) => Object.assign({ ex, block: 'Main', reps: String(sets[0][1]), sets: mkSets(sets), note: '' }, o.id ? { exId: o.id } : {}, o.block ? { block: o.block } : {}, o.extra || {});
const SQ = (sets, o = {}) => E('Back Squat', sets, { id: 'barbell-back-squat', ...o });
const BP = (sets, o = {}) => E('Bench Press', sets, { id: 'barbell-bench-press', ...o });
const DL = (sets, o = {}) => E('Deadlift', sets, { id: 'deadlift', ...o });
const save = async (db, id, dayNo, onAgo, log, extra = {}) => {
  await asAthlete(db, id);
  await q(db, `select public.save_session($1, $2, $3, $4::date, $5::jsonb, null)`,
    [id, 'Zed ' + id, dayNo, ago(onAgo), JSON.stringify({ status: 'Complete', session_rpe: 7, duration_min: 50, summary: 'x', log, ...extra })]);
};

const SPINE = [   // [id, name, aliases, pattern, impact, equipment, qualities]
  ['barbell-back-squat', 'Back Squat', ['back squat'], 'squat', 'none', ['barbell', 'rack'], ['strength']],
  ['barbell-bench-press', 'Bench Press', [], 'push-horizontal', 'none', ['barbell', 'bench'], ['strength']],
  ['deadlift', 'Deadlift', [], 'hinge', 'none', ['barbell'], ['strength']],
  ['barbell-row', 'Row', [], 'pull-horizontal', 'none', ['barbell'], ['strength']],
  ['goblet-squat', 'Goblet Squat', [], 'squat', 'none', ['dumbbell'], ['strength']],
  ['overhead-press', 'Overhead Press', ['Barbell Overhead Press'], 'push-vertical', 'none', ['barbell'], ['strength']],
  ['front-squat', 'Front Squat', [], 'squat', 'none', ['barbell'], ['strength']],
  ['push-up', 'Push-Up', [], 'push-horizontal', 'none', ['floor'], ['strength']],            // equipment all unloaded: bodyweight (the phone's kgWanted())
  ['box-squat', 'Box Squat', [], 'squat', 'none', [], ['strength']],                          // no equipment listed: the phone still asks a weight
  ['machine-assisted-pull-up', 'Machine Assisted Pull-Up', [], 'pull-vertical', 'none', ['machine'], ['strength']],
  ['jump-squat', 'Jump Squat', [], 'squat', 'plyometric', [], ['power']],
  ['hip-mobility-flow', 'Hip Mobility Flow', [], 'mobility', 'none', ['floor'], ['movement']],
  ['single-arm-cable-row', 'Single-Arm Cable Row', [], 'isolation', 'none', ['cable'], ['strength']],
  ['bicep-curl', 'Bicep Curl', [], 'isolation', 'none', ['dumbbell'], ['muscle']],
  ['dumbbell-bicep-curl', 'Dumbbell Bicep Curl', [], 'isolation', 'none', ['dumbbell'], ['muscle']],
  ['band-external-rotation', 'Band External Rotation', [], 'isolation', 'none', ['band'], ['armour', 'movement']],   // rehab: primary quality armour
  ['broad-jump', 'Broad Jump', [], 'power', 'plyometric', [], ['power']],
  ['draft-lift', 'Draft Lift', [], 'squat', 'none', [], ['strength']],   // a draft: never resolves
];

// ----- the compact row text -----
const fmt = r => `d${daysAgo(r.d)} ${r.kind}${r.counts ? '+' : ''}${r.retest ? ' [retest]' : ''} ${r.ex_key} ${r.measure} ${Number(r.set_w ?? 0)}x${Number(r.set_n)}${r.est != null ? ' est ' + Number(r.est) : ''}`;
const ROWS_SQL = `select to_char(d, 'YYYY-MM-DD') as d, plan_day, session_order, cycle, ex_key, ex_name, ex_id, measure, kind, lifetime, set_w, set_n, set_rpe, est, prev, reason, retest, counts
                    from public.career_record_events($1)`;
async function rows(db, id) { return (await q(db, ROWS_SQL, [id])).map(r => ({ ...r, set_w: r.set_w == null ? null : Number(r.set_w), set_n: r.set_n == null ? null : Number(r.set_n), est: r.est == null ? null : Number(r.est) })); }
const fmt2 = r => fmt({ ...r, set_w: r.set_w, set_n: r.set_n, d: r.d });
function table(rs) {
  for (const r of rs) say(`         ${('d' + daysAgo(r.d)).padEnd(5)} day ${r.plan_day} ord ${r.session_order}  ${r.kind.padEnd(11)} ${r.counts ? 'COUNTS' : '      '} ${r.ex_key} [${r.measure}] ${r.set_w ?? '-'}x${r.set_n}${r.set_rpe != null ? ' @' + r.set_rpe : ''}${r.est != null ? ' est ' + r.est : ''}${r.retest ? ' RETEST' : ''}\n               ${r.reason}${r.prev ? ' (prev: ' + r.prev + ')' : ''}`);
}
let ENGINE = false;
async function expectRows(db, id, title, expected) {
  if (!ENGINE) return [];
  const rs = await rows(db, id);
  const got = rs.map(fmt2);
  say(`  ${title}`);
  table(rs);
  ok(JSON.stringify(got) === JSON.stringify(expected), `${title}: ${expected.length} row${expected.length === 1 ? '' : 's'} as expected`, 'expected:\n' + expected.join('\n') + '\ngot:\n' + got.join('\n'));
  return rs;
}

async function setup(withStage163) {
  uidN = 0; for (const k of Object.keys(uids)) delete uids[k];
  const db = await openDb();
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [JSON.stringify({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 400)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  if (!seeded || seeded.version !== 1) throw new Error('the phase 1 rulebook did not seed');
  for (const f of ['stage161_keep_log_ids.sql', 'stage162_keep_record_ids.sql']) {
    const sql = read(path.join(ROOT, 'supabase', f));
    await runSql(db, sql, f);
  }
  for (const [id, name, aliases, pattern, impact, equipment, qualities] of SPINE) {
    await q(db, `insert into public.exercises (id, name, aliases, pattern, impact, equipment, qualities, status) values ($1, $2, $3::text[], $4, $5, $6::text[], $7::text[], $8)`,
      [id, name, aliases, pattern, impact, equipment, qualities, id === 'draft-lift' ? 'draft' : 'approved']);
  }
  if (withStage163) {
    const sql = read(path.join(ROOT, 'supabase', 'stage163_record_engine.sql'));
    await runSql(db, sql, 'stage163');
    await runSql(db, sql, 'stage163 again');
  }
  return db;
}

const progDay = (id, exs) => ({ id, blocks: [{ exercises: exs }] });
async function program(db, id, cycles, dayExs) {
  await q(db, `insert into public.programs (athlete_id, data) values ($1, $2::jsonb)`, [id, JSON.stringify({
    athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: cycles.length - 1,
    cycles: cycles.map((c, i) => ({ num: i + 1, startDate: ago(c[0]), endDate: ago(c[1]) })),
    workouts: { days: dayExs.map((exs, i) => progDay(i + 1, exs)) }, programHistory: cycles.slice(0, -1).map((c, i) => ({ id: 'prog' + (i + 1), days: dayExs.map(() => ({})) })) })]);
}

// =============================== the fifteen cases ===============================
async function cases(db) {
  const A = [];                         // every athlete made
  const made = id => { A.push(id); return id; };

  say('\n1. first baselines');
  { const id = made('zz_r1');
    await save(db, id, 1, 30, [SQ([[60, 5, ''], [100, 5, 8]]), BP([[60, 8, 8]])]);
    await expectRows(db, id, 'a first session: the best set of each exercise is its baseline, nothing earns',
      ['d30 baseline id:barbell-back-squat kg 100x5 est 122.5', 'd30 baseline id:barbell-bench-press kg 60x8 est 80']); }

  say('\n2. Amir\'s sequence: 80x10, 100x10, 90x10, 95x10, 105x10');
  { const id = made('zz_r2');
    for (const [i, w] of [80, 100, 90, 95, 105].entries()) await save(db, id, 1, 50 - i * 5, [SQ([[w, 10, '']])]);
    await expectRows(db, id, 'only the 100 and the 105 earn',
      ['d50 baseline id:barbell-back-squat kg 80x10', 'd45 performance+ id:barbell-back-squat kg 100x10', 'd30 performance+ id:barbell-back-squat kg 105x10']); }

  say('\n3. high reps without RPE');
  { const id = made('zz_r3');
    await save(db, id, 1, 30, [SQ([[100, 12, '']])]); await save(db, id, 1, 20, [SQ([[110, 12, '']])]);
    await expectRows(db, id, '110x12 with no RPE is a performance record (no estimate, so no strength record)',
      ['d30 baseline id:barbell-back-squat kg 100x12', 'd20 performance+ id:barbell-back-squat kg 110x12']); }

  say('\n4. previously surpassed performances');
  { const id = made('zz_r4');
    for (const [i, [w, n]] of [[100, 10], [105, 10], [100, 10], [104, 10], [105, 11]].entries()) await save(db, id, 1, 50 - i * 5, [SQ([[w, n, '']])]);
    await expectRows(db, id, '100x10 again and 104x10 (105x10 already done) earn nothing; 105x11 does',
      ['d50 baseline id:barbell-back-squat kg 100x10', 'd45 performance+ id:barbell-back-squat kg 105x10', 'd30 performance+ id:barbell-back-squat kg 105x11']); }

  say('\n5. trade-offs');
  { const id = made('zz_r5');
    await save(db, id, 1, 30, [SQ([[100, 10, '']]), BP([[100, 10, '']]), DL([[100, 5, 8]])]);
    await save(db, id, 1, 20, [SQ([[110, 5, '']]), BP([[120, 3, '']]), DL([[110, 3, 8]])]);
    await save(db, id, 1, 10, [SQ([[95, 12, '']]), BP([[110, 5, '']])]);
    await expectRows(db, id, '110x5 and 95x12 after 100x10: none; 100x10 then 120x3 then 110x5: none; a trade-off with a higher estimate (110x3@8 after 100x5@8: 127.5 over 122.5) is a strength record',
      ['d30 baseline id:barbell-back-squat kg 100x10', 'd30 baseline id:barbell-bench-press kg 100x10', 'd30 baseline id:deadlift kg 100x5 est 122.5',
       'd20 strength+ id:deadlift kg 110x3 est 127.5']); }

  say('\n6. lower RPE alone');
  { const id = made('zz_r6');
    await save(db, id, 1, 30, [SQ([[100, 5, 9]])]); await save(db, id, 1, 20, [SQ([[100, 5, 8]])]); await save(db, id, 1, 10, [SQ([[100, 5, 7]])]);
    await expectRows(db, id, 'the same 100x5 easier twice: feedback only, never counted',
      ['d30 baseline id:barbell-back-squat kg 100x5 est 120', 'd20 feedback id:barbell-back-squat kg 100x5 est 122.5', 'd10 feedback id:barbell-back-squat kg 100x5 est 127.5']); }

  say('\n7. several sets and both kinds in one session; several exercises in one session');
  { const id = made('zz_r7');
    await save(db, id, 1, 30, [SQ([[100, 5, 8]]), BP([[60, 8, 8]])]);
    await save(db, id, 1, 20, [SQ([[105, 5, 8], [110, 5, 8], [100, 6, 9]]), BP([[65, 8, 8]])]);
    const rs = await expectRows(db, id, 'squat: strength AND performance qualify, one counts; bench: its own one counted',
      ['d30 baseline id:barbell-back-squat kg 100x5 est 122.5', 'd30 baseline id:barbell-bench-press kg 60x8 est 80',
       'd20 performance id:barbell-back-squat kg 110x5 est 135', 'd20 strength+ id:barbell-back-squat kg 110x5 est 135',
       'd20 performance id:barbell-bench-press kg 65x8 est 87.5', 'd20 strength+ id:barbell-bench-press kg 65x8 est 87.5']);
    }

  say('\n8. bodyweight reps, and an assisted lift (less help is better)');
  { const id = made('zz_r8');
    const pu = n => E('Push-Up', [['', n, '']], { id: 'push-up' }), as = (w, n) => E('Machine Assisted Pull-Up', [[w, n, '']], { id: 'machine-assisted-pull-up' });
    for (const [i, [n, w, m]] of [[20, 40, 8], [22, 35, 8], [22, 40, 8], [21, 35, 9]].entries()) await save(db, id, 1, 40 - i * 10, [pu(n), as(w, m)]);
    await expectRows(db, id, 'push-ups: only 22 earns; assisted: 35 kg help beats 40, 40 again earns nothing, 35 kg x 9 earns',
      ['d40 baseline id:machine-assisted-pull-up assist-kg 40x8', 'd40 baseline id:push-up reps 0x20',
       'd30 performance+ id:machine-assisted-pull-up assist-kg 35x8', 'd30 performance+ id:push-up reps 0x22',
       'd10 performance+ id:machine-assisted-pull-up assist-kg 35x9']); }

  say('\n9a. a manual Log a max benchmark raises the bar and never earns');
  { const id = made('zz_r9a');
    await asAthlete(db, id);
    await q(db, `select public.save_progress($1, 'Zed', $2::jsonb, null, null)`, [id, JSON.stringify({ [id + '_1rm']: JSON.stringify([
      { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 100, w: 100, r: 1, rpe: 10, d: ago(40), t: 1 },
      { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 500, w: 500, r: 1, d: ago(39), auto: true, t: 2 },
      { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 600, d: ago(38), t: 3 }, { lift: 'Back Squat', d: ago(38), del: true, t: 4 }]) })]);
    await save(db, id, 1, 30, [SQ([[90, 5, '']])]);
    await save(db, id, 1, 20, [SQ([[105, 1, 10]])]);
    await expectRows(db, id, '90x5 after a manual 100: no row; 105x1 earns both kinds, counted once; the manual entry, an automatic one and a deleted one never earn',
      ['d20 performance id:barbell-back-squat kg 105x1 est 105', 'd20 strength+ id:barbell-back-squat kg 105x1 est 105']); }

  say('\n9b. a programmed test set (flagged test), the retest beaten the same day');
  { const id = made('zz_r9b');
    await program(db, id, [[90, 56], [48, 0]], [[{ type: 'standard', name: 'Back Squat', test: '3RM' }], [{ type: 'standard', name: 'Row' }], [{ type: 'standard', name: 'Deadlift' }]]);
    await asAthlete(db, id);
    await q(db, `select public.save_progress($1, 'Zed', $2::jsonb, null, null)`, [id, JSON.stringify({ [id + '_1rm']: JSON.stringify([
      { lift: 'Back Squat', exId: 'barbell-back-squat', kg: 120, w: 100, r: 5, rpe: 8, d: ago(30), t: 1 }]) })]);
    await save(db, id, 1, 20, [SQ([[100, 5, 8]])]);
    await save(db, id, 1, 1, [SQ([[110, 3, 9]])]);
    const rs = await expectRows(db, id, 'the manual 120 (w100 x5) already matches the d20 set, so d20 is only feedback; the test-week set earns like any other and is flagged retest (the career\'s own retest_beaten of that day)',
      ['d20 feedback id:barbell-back-squat kg 100x5 est 122.5', 'd1 strength+ [retest] id:barbell-back-squat kg 110x3 est 125']);
    if (ENGINE) {
      const nf = await q(db, `select count(*)::int as n from public.career_facts where athlete_id = $1 and kind = 'retest_beaten' and void_at is null`, [id]);
      ok(nf[0].n === 1, 'the career holds its own retest_beaten fact for it (the engine reads that fact)');
    } }

  say('\n10. cycle resets');
  { const id = made('zz_r10');
    await program(db, id, [[100, 61], [60, 0]], [[{ type: 'standard', name: 'Back Squat' }], [{ type: 'standard', name: 'Row' }], [{ type: 'standard', name: 'Deadlift' }]]);
    await save(db, id, 1, 90, [SQ([[150, 5, '']])]);
    await save(db, id, 1, 50, [SQ([[100, 5, '']])]);
    await save(db, id, 1, 40, [SQ([[110, 5, '']])]);
    await save(db, id, 1, 30, [SQ([[120, 5, '']])]);
    await save(db, id, 1, 20, [SQ([[160, 5, '']])]);
    await expectRows(db, id, 'a lifetime 150 in cycle 1; cycle 2 starts at 100 (its baseline, no row), 110 and 120 are cycle bests only; 160 is a lifetime record (no cycle_best)',
      ['d90 baseline id:barbell-back-squat kg 150x5', 'd40 cycle_best id:barbell-back-squat kg 110x5', 'd30 cycle_best id:barbell-back-squat kg 120x5', 'd20 performance+ id:barbell-back-squat kg 160x5']); }

  say('\n11. hidden session and restoration');
  { const id = made('zz_r11');
    await save(db, id, 1, 30, [SQ([[100, 10, '']])]); await save(db, id, 2, 20, [SQ([[110, 10, '']])]); await save(db, id, 3, 10, [SQ([[120, 10, '']])]);
    const full = ['d30 baseline id:barbell-back-squat kg 100x10', 'd20 performance+ id:barbell-back-squat kg 110x10', 'd10 performance+ id:barbell-back-squat kg 120x10'];
    await expectRows(db, id, 'before hiding', full);
    await asCoach(db); await q(db, `select public.coach_hide_session($1, 2, $2::date, true)`, [id, ago(20)]);
    await expectRows(db, id, 'the 110 session hidden: its record is gone, the 120 still earns', ['d30 baseline id:barbell-back-squat kg 100x10', 'd10 performance+ id:barbell-back-squat kg 120x10']);
    await q(db, `select public.coach_hide_session($1, 1, $2::date, true)`, [id, ago(30)]);
    await expectRows(db, id, 'the first session hidden too: the 120 session is now the baseline', ['d10 baseline id:barbell-back-squat kg 120x10']);
    await q(db, `select public.coach_hide_session($1, 1, $2::date, false)`, [id, ago(30)]); await q(db, `select public.coach_hide_session($1, 2, $2::date, false)`, [id, ago(20)]);
    await expectRows(db, id, 'both restored: the first answer comes back exactly', full); }

  say('\n12. corrections, duplicate submissions, mixed units');
  { const id = made('zz_r12');
    await save(db, id, 1, 30, [SQ([[100, 5, '']])]);
    await save(db, id, 1, 20, [SQ([[105, 5, '']])]); await save(db, id, 1, 20, [SQ([[105, 5, '']])]);
    await expectRows(db, id, 'the same session saved twice: one row, no duplicate', ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 performance+ id:barbell-back-squat kg 105x5']);
    await save(db, id, 1, 20, [SQ([[95, 5, '']])]);
    await expectRows(db, id, 'a correction (105 was really 95): recalculated, the record is gone', ['d30 baseline id:barbell-back-squat kg 100x5']);
    await save(db, id, 1, 20, [SQ([[107.5, 5, '']])]);
    await expectRows(db, id, 'corrected up: back, once', ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 performance+ id:barbell-back-squat kg 107.5x5']);
    await save(db, id, 1, 10, [SQ([['225 lb', 5, '']])]);
    await expectRows(db, id, 'a first set in pounds is its own baseline: kg and lb are never compared', ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 performance+ id:barbell-back-squat kg 107.5x5', 'd10 baseline id:barbell-back-squat lb 225x5']);
    await save(db, id, 1, 5, [SQ([[110, 5, '']]), SQ([['235 lb', 5, '']])]);
    await expectRows(db, id, 'both measures qualify in one session: both rows, ONE counted (kg first)',
      ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 performance+ id:barbell-back-squat kg 107.5x5', 'd10 baseline id:barbell-back-squat lb 225x5',
       'd5 performance+ id:barbell-back-squat kg 110x5', 'd5 performance id:barbell-back-squat lb 235x5']); }

  say('\n13. ambiguous identities');
  { const a = made('zz_r13a');
    await save(db, a, 1, 30, [SQ([[100, 5, '']])]);
    await save(db, a, 1, 20, [E('Back Squat', [[105, 5, '']])]);
    await save(db, a, 1, 10, [E('back squat', [[110, 5, '']])]);
    await expectRows(db, a, 'one exId for the exact string: the name-only entry joins it; a lower-case name is never joined (its own series)',
      ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 performance+ id:barbell-back-squat kg 105x5', 'd10 baseline name:back squat kg 110x5']);
    const b = made('zz_r13b');
    await save(db, b, 1, 30, [SQ([[100, 5, '']])]);
    await save(db, b, 1, 20, [E('Back Squat', [[100, 5, '']], { id: 'bsq-2' })]);
    await save(db, b, 1, 10, [E('Back Squat', [[105, 5, '']])]);
    await expectRows(db, b, 'two exIds for the same string: the name-only entry stays its own series, compared with nothing',
      ['d30 baseline id:barbell-back-squat kg 100x5', 'd20 baseline id:bsq-2 kg 100x5', 'd10 baseline name:Back Squat kg 105x5']);
    const c = made('zz_r13c');
    await save(db, c, 1, 30, [E('Back  Squat', [[100, 5, '']])]);
    await expectRows(db, c, 'a name with a double space resolves to the Spine by career_norm() (eligible) but its stored string differs, so it is its own series',
      ['d30 baseline name:Back  Squat kg 100x5']); }

  say('\n14. eligibility');
  { const id = made('zz_r14');
    const circ = { ex: 'Finisher', exId: 'finisher-circuit', block: 'B', circuit: true, items: [{ name: 'Push-Up', w: '' }], rounds: '3', note: '' };
    await save(db, id, 1, 30, [
      E('Back Squat', [[60, 5, 5]], { id: 'barbell-back-squat', block: 'Warm-up' }),
      circ,
      { ex: 'Broad Jump', exId: 'broad-jump', block: 'T', reps: null, test: true, sets: [{ w: '', n: 1, r: '', d: true }], note: '' },
      E('Hip Mobility Flow', [[10, 10, 5]], { id: 'hip-mobility-flow' }),
      E('Jump Squat', [[40, 5, 7]], { id: 'jump-squat' }),
      E('Mystery Lift', [[50, 5, 7]]),
      E('Draft Lift', [[50, 5, 7]], { id: 'draft-lift' }),
      E('Bicep Curl', [[20, 10, 8]], { id: 'bicep-curl' }),
      E('Deadlift', [[100, 5, 8]], { id: 'deadlift', extra: { reps: null } }),
      E('Back Squat', [[60, 5, 5]], { id: 'barbell-back-squat', block: 'Prep' }),
      E('Front Squat', [[60, 5, 5]], { id: 'front-squat', block: 'Cool-down' }),
      E('Goblet Squat', [[20, 5, 5]], { id: 'goblet-squat', block: 'Priming' }),
      E('Overhead Press', [[30, 5, 5]], { id: 'overhead-press', block: 'Primer' }),
      E('Single-Arm Cable Row', [[20, 10, 8]], { id: 'single-arm-cable-row' }),
      E('Row', [[50, 8, 8]], { id: 'barbell-row' })]);
    await expectRows(db, id, 'a warm-up, Prep, Cool-down and Primer block (substring warm|mobility|activation|cool|prime|prep, as the phone isPrepBlockTitle()); a block called Priming is NOT prep on the phone (no prime in it), so it earns a baseline here too, a circuit, a test card, a mobility and an impact exercise, unresolved and draft names, an entry with reps null: no rows; an isolation curl, a one-handed cable row, a Priming-block Goblet Squat and a row: baselines (the curl is performance-only: no estimate)',
      ['d30 baseline id:barbell-row kg 50x8 est 67.5', 'd30 baseline id:bicep-curl kg 20x10', 'd30 baseline id:goblet-squat kg 20x5 est 27.5', 'd30 baseline id:single-arm-cable-row kg 20x10']); }

  say('\n16. a blank weight is not bodyweight (Codex 1)');
  { const id = made('zz_r16a');
    await save(db, id, 1, 30, [SQ([['', 8, '']]), E('Box Squat', [['', 8, '']], { id: 'box-squat' })]);
    await save(db, id, 1, 20, [SQ([['', 10, '']]), E('Box Squat', [['', 10, '']], { id: 'box-squat' })]);
    await expectRows(db, id, 'Back Squat (barbell) and Box Squat (no equipment listed) with no weight: incomplete sets, no baseline, no record', []);
    await save(db, id, 1, 10, [SQ([[100, 5, '']])]);
    await expectRows(db, id, 'the first weighted Back Squat is the baseline; the blank sets before it never counted', ['d10 baseline id:barbell-back-squat kg 100x5']);
    const b = made('zz_r16b');
    const pu = (w, n) => E('Push-Up', [[w, n, '']], { id: 'push-up' });
    await save(db, b, 1, 30, [pu('', 20)]); await save(db, b, 1, 20, [pu('', 22)]);
    await expectRows(db, b, 'Push-Up (floor: no loaded equipment) is bodyweight: 22 beats 20', ['d30 baseline id:push-up reps 0x20', 'd20 performance+ id:push-up reps 0x22']);
    await save(db, b, 1, 10, [pu(10, 8)]); await save(db, b, 1, 5, [pu('', 25)]);
    await expectRows(db, b, 'a weighted 10x8 later is its own baseline and never removes the earlier bodyweight record (22 stands); the blank-weight 25 after it is incomplete and ignored',
      ['d30 baseline id:push-up reps 0x20', 'd20 performance+ id:push-up reps 0x22', 'd10 baseline id:push-up kg 10x8']);
    const c = made('zz_r16c');
    await save(db, c, 1, 30, [pu(10, 8), pu('', 25)]);
    await expectRows(db, c, 'a blank-weight set in the same session as the first weighted one (a second entry) is ignored too', ['d30 baseline id:push-up kg 10x8']); }

  say('\n17. the frontier, and the step measured from the best comparable result (Codex 2 and 3)');
  { const seq = async (id, sets) => { for (const [i, ss] of sets.entries()) await save(db, id, 1, 60 - i * 5, [SQ(ss.map(x => [x[0], x[1], '']))]); };
    const a = made('zz_r17a');
    await seq(a, [[[80, 10]], [[100, 10]], [[100.1, 10]], [[100.5, 10]]]);
    await expectRows(db, a, '80x10, 100x10 (record), 100.1x10 (no record), then 100.5x10: a record, because the step is measured from the last RECOGNISED result (100), not from the below-step 100.1',
      ['d60 baseline id:barbell-back-squat kg 80x10', 'd55 performance+ id:barbell-back-squat kg 100x10', 'd45 performance+ id:barbell-back-squat kg 100.5x10']);
    const a2 = made('zz_r17a2');
    await seq(a2, [[[80, 10]], [[100, 10]], [[100.5, 10]]]);
    await expectRows(db, a2, '80x10, 100x10, 100.5x10: exactly one step above the best comparable: a record', ['d60 baseline id:barbell-back-squat kg 80x10', 'd55 performance+ id:barbell-back-squat kg 100x10', 'd50 performance+ id:barbell-back-squat kg 100.5x10']);
    const a3 = made('zz_r17a3');
    await seq(a3, [[[80, 10]], [[100, 10]], [[100.1, 10]]]);
    await expectRows(db, a3, '100.1x10 after 100x10: no record (a tenth of a kilo is not a step)', ['d60 baseline id:barbell-back-squat kg 80x10', 'd55 performance+ id:barbell-back-squat kg 100x10']);
    const b = made('zz_r17b');
    await seq(b, [[[50, 5], [100, 10]], [[110, 5]]]);
    await expectRows(db, b, 'Session 1: 50x5 and 100x10; session 2: 110x5: no record (the 50x5 is dominated and is not a yardstick)', ['d60 baseline id:barbell-back-squat kg 100x10']);
    const b2 = made('zz_r17b2');
    await seq(b2, [[[100, 10]], [[110, 5]]]);
    await expectRows(db, b2, 'the same without the 50x5: the same answer', ['d60 baseline id:barbell-back-squat kg 100x10']); }

  say('\n18. the minimum step: just below and exactly at it, in kg, lb, plates and assistance');
  { const unit = { kg: v => String(v), lb: v => v + ' lb', plates: v => v + ' plates' };
    const cases18 = [['kg', 100, 100.4, 100.5, 0.5], ['lb', 225, 225.9, 226, 1], ['plates', 10, 10.4, 10.5, 0.5]];
    for (const [m, base, below, at] of cases18) {
      const lo = made('zz_r18_' + m + '_below'), hi = made('zz_r18_' + m + '_at');
      const mk = v => [SQ([[unit[m](v), 8, '']])];
      await save(db, lo, 1, 30, mk(base)); await save(db, lo, 1, 20, mk(below));
      await expectRows(db, lo, `${m}: ${below} after ${base} is below the step: no record`, [`d30 baseline id:barbell-back-squat ${m} ${base}x8`]);
      await save(db, hi, 1, 30, mk(base)); await save(db, hi, 1, 20, mk(at));
      await expectRows(db, hi, `${m}: ${at} after ${base} is exactly one step: a record`, [`d30 baseline id:barbell-back-squat ${m} ${base}x8`, `d20 performance+ id:barbell-back-squat ${m} ${at}x8`]);
    }
    const as = (w, n) => [E('Machine Assisted Pull-Up', [[w, n, '']], { id: 'machine-assisted-pull-up' })];
    const lo = made('zz_r18_assist_below'), hi = made('zz_r18_assist_at');
    await save(db, lo, 1, 30, as(40, 8)); await save(db, lo, 1, 20, as(39.6, 8));
    await expectRows(db, lo, 'assistance: 0.4 kg less help is below the step: no record', ['d30 baseline id:machine-assisted-pull-up assist-kg 40x8']);
    await save(db, hi, 1, 30, as(40, 8)); await save(db, hi, 1, 20, as(39.5, 8));
    await expectRows(db, hi, 'assistance: exactly 0.5 kg less help: a record', ['d30 baseline id:machine-assisted-pull-up assist-kg 40x8', 'd20 performance+ id:machine-assisted-pull-up assist-kg 39.5x8']); }

  say('\n19. isolation lifts get performance records (Codex 4), never strength ones, and rehab work gets none');
  { const id = made('zz_r19');
    const cu = (w, n, r) => E('Dumbbell Bicep Curl', [[w, n, r]], { id: 'dumbbell-bicep-curl' }), er = (w, n) => E('Band External Rotation', [[w, n, 8]], { id: 'band-external-rotation' });
    await save(db, id, 1, 30, [cu(10, 8, ''), er(2, 10), E('Single-Arm Cable Row', [[20, 5, 8]], { id: 'single-arm-cable-row' })]);
    await save(db, id, 1, 20, [cu(12, 8, ''), er(3, 12), E('Single-Arm Cable Row', [[25, 5, 8]], { id: 'single-arm-cable-row' })]);
    await save(db, id, 1, 10, [E('Dumbbell Bicep Curl', [[14, 8, 8], [10, 8, 8]], { id: 'dumbbell-bicep-curl' })]);
    await expectRows(db, id, 'curl 10x8 then 12x8: a performance record, then 14x8@8: a performance record with NO estimate (not a strength record); the external rotation (primary quality armour) gets nothing; the one-handed cable row keeps its strength record',
      ['d30 baseline id:dumbbell-bicep-curl kg 10x8', 'd30 baseline id:single-arm-cable-row kg 20x5 est 25',
       'd20 performance+ id:dumbbell-bicep-curl kg 12x8', 'd20 performance id:single-arm-cable-row kg 25x5 est 30', 'd20 strength+ id:single-arm-cable-row kg 25x5 est 30',
       'd10 performance+ id:dumbbell-bicep-curl kg 14x8']); }


  say('\n20. the step is measured from the last recognised result (below-step results never move the bar)');
  { const mkSeq = async (id, m, vals) => { for (const [i, v] of vals.entries()) await save(db, id, 1, 60 - i * 10, [SQ([[m === 'kg' ? v : m === 'lb' ? v + ' lb' : v + ' plates', 8, '']])]); };
    for (const [m, vals, hit] of [['kg', [100, 100.25, 100.5], 100.5], ['lb', [225, 225.5, 226], 226], ['plates', [10, 10.25, 10.5], 10.5]]) {
      const id = made('zz_r20_' + m); await mkSeq(id, m, vals);
      await expectRows(db, id, `${m}: ${vals[0]} (baseline), ${vals[1]} (no), ${hit} (a step above the recognised ${vals[0]}): a record`, [`d60 baseline id:barbell-back-squat ${m} ${vals[0]}x8`, `d40 performance+ id:barbell-back-squat ${m} ${hit}x8`]);
    }
    const as = (w) => [E('Machine Assisted Pull-Up', [[w, 8, '']], { id: 'machine-assisted-pull-up' })];
    const ia = made('zz_r20_assist');
    for (const [i, w] of [40, 39.75, 39.5].entries()) await save(db, ia, 1, 60 - i * 10, as(w));
    await expectRows(db, ia, 'assistance: 40 (baseline), 39.75 (no), 39.5 (half a kilo less help than the recognised 40): a record', ['d60 baseline id:machine-assisted-pull-up assist-kg 40x8', 'd40 performance+ id:machine-assisted-pull-up assist-kg 39.5x8']);
    const ir = made('zz_r20_reps'), pu = n => [E('Push-Up', [['', n, '']], { id: 'push-up' })];
    for (const [i, n] of [20, 20, 21].entries()) await save(db, ir, 1, 60 - i * 10, pu(n));
    await expectRows(db, ir, 'reps: 20 (baseline), 20 again (no), 21 (a rep more): a record', ['d60 baseline id:push-up reps 0x20', 'd40 performance+ id:push-up reps 0x21']);
    const ic = made('zz_r20_cycle');
    await program(db, ic, [[100, 61], [60, 0]], [[{ type: 'standard', name: 'Back Squat' }], [{ type: 'standard', name: 'Row' }], [{ type: 'standard', name: 'Deadlift' }]]);
    for (const [i, [on, w]] of [[90, 150], [50, 100], [40, 100.25], [30, 100.5]].entries()) await save(db, ic, 1, on, [SQ([[w, 5, '']])]);
    await expectRows(db, ic, 'cycle best: lifetime 150 in cycle 1; cycle 2: 100 (its first result), 100.25 (nothing), 100.5 (a step above the recognised 100): a cycle best',
      ['d90 baseline id:barbell-back-squat kg 150x5', 'd30 cycle_best id:barbell-back-squat kg 100.5x5']); }

  say('\n15. repeated recalculation');
  if (ENGINE) {
    let same = true, detail = '';
    for (const id of A) {
      const r1 = JSON.stringify(await rows(db, id)), r2 = JSON.stringify(await rows(db, id)), r3 = JSON.stringify(await rows(db, id));
      if (r1 !== r2 || r2 !== r3) { same = false; detail += id + ' '; }
    }
    ok(same, `every one of the ${A.length} athletes: three calls, identical rows`, detail);
  }
  return A;
}

// the digest of what the rewards hold: live facts and the career block of get_profile()
async function rewardDigest(db, ids) {
  const out = {};
  for (const id of ids) {
    const f = (await q(db, `select kind, ref, day::text as day, value from public.career_facts where athlete_id = $1 and void_at is null order by kind, ref, day`, [id]))
      .map(r => [r.kind, r.ref, r.day, JSON.stringify(r.value)].join('|')).join('\n');
    await asCoach(db);
    let prof; try { prof = (await q(db, `select public.get_profile($1) -> 'career' as c`, [id]))[0].c; } catch (e) { prof = 'ERR ' + e.message; }
    out[id] = { facts: f, nfacts: f ? f.split('\n').length : 0, profile: JSON.stringify(prof) };
  }
  return out;
}
async function tableCounts(db) {
  const tabs = (await q(db, `select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1`)).map(r => r.table_name);
  const out = {};
  for (const t of tabs) out[t] = Number((await q(db, `select count(*)::int as n from public."${t}"`))[0].n);
  return out;
}

async function perf(db) {
  console.log('\n17. timing: one athlete per size, N sessions x 6 exercises x 4 sets (median of 5)');
  const lifts = [['Back Squat', 'barbell-back-squat', 100], ['Bench Press', 'barbell-bench-press', 70], ['Deadlift', 'deadlift', 120], ['Row', 'barbell-row', 60], ['Goblet Squat', 'goblet-squat', 24], ['Overhead Press', 'overhead-press', 40]];
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const sizes = process.env.PERFN ? process.env.PERFN.split(',').map(Number) : [100, 200, 400, 800];
  const table = [];
  for (const NS of sizes) {
    const pid = 'zz_perf' + NS;
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    await q(db, `alter table public.session_history disable trigger user`);   // a bulk load for timing only: no derive per row
    for (let i = 0; i < NS; i++) {
      const log = lifts.map(([name, exId, base], li) => {
        const lb = li === 3 && i >= NS * 0.75;                              // the row moves to pounds late
        const w = Math.round((base + Math.floor(i / 25) * 2.5 + (rnd() - 0.5) * 10) / 2.5) * 2.5;
        const nm = li === 0 && i >= NS / 2 && i % 2 ? 'Barbell Back Squat' : name;   // a few renames
        const e = { ex: nm, block: 'Main', reps: '8', note: '', sets: [0, 1, 2, 3].map(s => ({ w: lb ? Math.round(w * 2.2) + ' lb' : String(w), n: 5 + ((s + i) % 4), r: String(7 + ((s + i) % 3)), d: true })) };
        if (i % 3 !== 0) e.exId = exId;
        return e;
      });
      await q(db, `insert into public.session_history (athlete_id, athlete_name, day, completed_on, status, log) values ($1, 'Zed Perf', $2, $3::date, 'Complete', $4::jsonb)`, [pid, i % 3 + 1, ago(NS - i), JSON.stringify(log)]);
    }
    await q(db, `alter table public.session_history enable trigger user`);
    const time = async sql => { const t = []; for (let i = 0; i < 5; i++) { const t0 = performance.now(); await q(db, sql, [pid]); t.push(performance.now() - t0); } return { med: med(t), all: t.map(x => Math.round(x)) }; };
    const nRows = (await q(db, `select count(*)::int as n, count(*) filter (where counts)::int as c from public.career_record_events($1)`, [pid]))[0];
    const tEng = await time(`select * from public.career_record_events($1)`);
    const tEs = await time(`select * from public.career_entry_sets($1, null, null, null)`);
    console.log(`   ${String(NS).padStart(4)} sessions: career_record_events ${Math.round(tEng.med)} ms (runs ${tEng.all.join(', ')}; ${nRows.n} rows, ${nRows.c} counted) | career_entry_sets ${Math.round(tEs.med)} ms (runs ${tEs.all.join(', ')})`);
    table.push([NS, Math.round(tEng.med), Math.round(tEs.med)]);
  }
  console.log('   sessions | career_record_events (ms) | career_entry_sets (ms)\n' + table.map(r => `   ${String(r[0]).padStart(8)} | ${String(r[1]).padStart(25)} | ${String(r[2]).padStart(22)}`).join('\n'));
  console.log('   (PGlite is PostgreSQL compiled to WebAssembly, single-threaded: the live Postgres is several times faster)');
}
async function main() {
  if (process.env.PERFONLY) return perf(await setup(true));
  console.log('A. the database with stage161 and stage162 only; every case built (no engine yet)');
  ENGINE = false; QUIET = true;
  const dbA = await setup(false);
  const idsA = await cases(dbA);
  const digA = await rewardDigest(dbA, idsA);
  QUIET = false;
  console.log(`   built ${idsA.length} athletes, ${Object.values(digA).reduce((s, x) => s + x.nfacts, 0)} live career facts`);

  console.log('\nB. the same database with stage163 applied twice; the cases again, each asserting its rows');
  ENGINE = true;
  const db = await setup(true);
  ok((await q(db, `select count(*)::int as n from pg_proc where proname in ('career_record_events', 'career_recs_list', 'career_set_est', 'career_rec_scan', 'career_rec_nums', 'career_rec_add')`))[0].n === 6, 'stage163 applies, and applies a second time: its six functions exist');
  ok((await q(db, `select has_function_privilege('anon', 'public.career_record_events(text)', 'execute') as a, has_function_privilege('authenticated', 'public.career_record_events(text)', 'execute') as b, has_function_privilege('service_role', 'public.career_record_events(text)', 'execute') as c`))
    .every(r => !r.a && !r.b && r.c), 'only service_role may execute career_record_events()');
  const ids = await cases(db);

  console.log('\n16. nothing else moved');
  const digB0 = await rewardDigest(db, ids);      // get_profile() itself stores career_scores rows (as it always has): read it before counting
  const before = await tableCounts(db);
  for (let i = 0; i < 3; i++) for (const id of ids) await q(db, `select * from public.career_record_events($1)`, [id]);
  const after = await tableCounts(db);
  const digB = await rewardDigest(db, ids);
  ok(JSON.stringify(before) === JSON.stringify(after), `the engine writes nothing: the row counts of all ${Object.keys(before).length} public tables are the same before and after 3 calls for ${ids.length} athletes`,
    Object.keys(before).filter(t => before[t] !== after[t]).map(t => `${t}: ${before[t]} -> ${after[t]}`).join('\n'));
  ok(JSON.stringify(digB0) === JSON.stringify(digB), 'and the facts and the profile are the same before and after the calls');
  const diff = ids.filter(id => digA[id].facts !== digB[id].facts);
  ok(diff.length === 0, `every athlete's live career facts (kind, ref, day, value) are identical with and without stage163 (${Object.values(digB).reduce((s, x) => s + x.nfacts, 0)} facts, ${ids.length} athletes)`,
    diff.map(id => id + ':\n' + digA[id].facts + '\n---\n' + digB[id].facts).join('\n'));
  const diffP = ids.filter(id => digA[id].profile !== digB[id].profile);
  ok(diffP.length === 0, `every athlete's get_profile()->'career' is identical with and without stage163`, diffP.map(id => id + ':\n' + digA[id].profile + '\n---\n' + digB[id].profile).join('\n').slice(0, 2000));
  ok(Object.values(digB).every(x => !x.profile.startsWith('"ERR')), 'get_profile() answered for every athlete');

  if (process.env.NOPERF) { console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0); }
  await perf(db);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
