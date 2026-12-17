// Stage 170 (supabase/stage170_within_reach.sql: shape, now, best, now_d on get_achievements(); scripts/career/rollback_stage170.sql), rehearsed on PGlite.
// A throwaway PostgreSQL in WebAssembly, made-up athletes only, nothing live.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_within_reach.mjs
//
// ONE database: the stand-in for Supabase's auth, the schema snapshot (the live structure), the working tree's rulebook and catalogue. Made-up athletes are seeded
// (rows inserted directly, triggers off): a steps streak going on (6 days to yesterday), one broken (6 days that ended three days ago), one finished today, steps in
// last month and this month, cycles with personal bests, weeks with every session checked in, kinds of activity inside a cycle. Then:
//   A before: every item of get_achievements() as it is (no shape, now, best, now_d); a checksum of every table.
//   B the stage, TWICE: it applies, the second run changes nothing (the function texts are identical), no error.
//   C after: every old field of every item is identical; the new ones are what the facts say, one scenario at a time (a run's `now` apart from its best, now_d only
//     when the run was counted today or yesterday, a month's now apart from its best, a cycle's, a weeks-checked-in run, `shape` per test, none on a won item).
//   D nothing else moved: a checksum of EVERY table is the same before and after (awards, XP, facts, records, scores).
//   E the way back (scripts/career/rollback_stage170.sql): the three functions are the snapshot's text again, the items have no new field, the tables are the same;
//     then the stage goes on again and gives the answers of C.
// Exit 1 on any failure.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, withRulebook } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ymd = d => d.toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };
let pass = 0, fail = 0;
const ok = (c, what, detail) => { if (c) { pass++; console.log('  ok   ' + what); } else { fail++; console.log('  FAIL ' + what + (detail !== undefined ? '\n         ' + String(detail).slice(0, 500) : '')); } };
const J = x => JSON.stringify(x);
const q = async (db, sql, p) => (await db.query(sql, p)).rows;
const md5 = s => crypto.createHash('md5').update(s).digest('hex');

const uids = {}; let uidN = 0;
async function as(db, id) {
  if (!uids[id]) {
    uids[id] = '30000000-0000-4000-8000-' + String(++uidN).padStart(12, '0');
    await q(db, `insert into auth.users (id, email) values ($1,$2)`, [uids[id], `w.${id}@x.com`]);
    await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1,$2,null)`, [uids[id], id]);
  }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [J({ sub: uids[id], role: 'authenticated', email: `w.${id}@x.com` })]);
}

// ---- the database
const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
{
  const rules = JSON.parse(read(path.join(ROOT, 'supabase/xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [J({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 400)`);
  // the XP and catalogue switches may not go on in one seed: a stand-in for the rulebook before (the XP switch on, the catalogue off) comes first
  const wd = filesAt(null); withRulebook(wd, t => t.replace(/starts_on = "\d{4}-\d{2}-\d{2}"/, `starts_on = "${ago(0)}"`).replace(/^catalogue = "[^"]*"/m, `catalogue = "${ago(0)}"`));   // D20: a new version starts today
  const seedText = seedFrom(wd), parts = [...seedText.matchAll(/\$career_seed\$(.*?)\$career_seed\$/gs)].map(m => m[1]);
  const rules0 = JSON.parse(parts[0]), cat0 = JSON.parse(parts[1]);
  rules0.switch = { ...(rules0.switch || {}), catalogue: 'off' };
  await db.query(`insert into public.career_rules (version, rules, source) values (17, $1::jsonb, 'rehearsal stand-in')`, [J(rules0)]);
  await db.query(`insert into public.career_catalogue (kind, id, body, version) select x.kind, x.id, x.body, 17 from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [J(cat0)]);
  if (!(await q(db, seedSql(seedFrom(wd))))[0].r) throw new Error('the rulebook did not seed');
}
const live = (await q(db, `select public.career_switch_day(public.career_rules_now(), 'catalogue') as s`))[0].s;
console.log('  ·    the catalogue switch day of the seeded rulebook: ' + live);

// ---- the made-up athletes (rows go in with triggers off)
async function fact(id, kind, ref, day, value) { await q(db, `insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1,$2,$3,$4,$5::jsonb,'server')`, [id, kind, ref, day, J(value)]); }
const steps = (id, day, raw) => fact(id, 'habit_done', `${day}|steps`, day, { v: raw, raw });
async function program(id, cycles, cci, histDays) {
  await q(db, `insert into public.programs (athlete_id, data) values ($1,$2::jsonb)`, [id, J({ athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: cci, cycles,
    workouts: { days: [{ id: '1', title: 'Day one' }, { id: '2', title: 'Day two' }] }, programHistory: histDays.map(n => ({ id: 'prog' + n, days: [{}, {}] })) })]);
}
const ATH = ['zz_w1', 'zz_w2', 'zz_w3', 'zz_w4', 'zz_w5', 'zz_w6'];
const monthStart = (await q(db, `select to_char(date_trunc('month', current_date), 'YYYY-MM-DD') as d`))[0].d;
const dayOfThisMonth = async n => (await q(db, `select to_char(date_trunc('month', current_date) + ($1::int - 1) * interval '1 day', 'YYYY-MM-DD') as d`, [n]))[0].d;
const dayOfLastMonth = async n => (await q(db, `select to_char(date_trunc('month', current_date) - interval '1 month' + ($1::int - 1) * interval '1 day', 'YYYY-MM-DD') as d`, [n]))[0].d;
const todayN = (await q(db, `select extract(day from current_date)::int as n`))[0].n;
await q(db, `select set_config('session_replication_role', 'replica', false)`);
// zz_w1: a steps run of 6 days that ends YESTERDAY (and an old run of 4); last month 20 days of 10,000; this month the days so far
for (let i = 6; i >= 1; i--) await steps('zz_w1', ago(i), 10000);
for (let i = 41; i >= 38; i--) await steps('zz_w1', ago(i), 10000);
// zz_w2: a run of 6 days that ENDED three days ago: best 6, now 0
for (let i = 8; i >= 3; i--) await steps('zz_w2', ago(i), 10000);
// zz_w3: a run of 5 that includes TODAY
for (let i = 4; i >= 0; i--) await steps('zz_w3', ago(i), 10000);
// months: zz_w1 gets 20 days of 10,000 last month, and 3 days of 10,000 this month (the 1st to the 3rd, if they are not in the future)
for (let n = 12; n <= 30; n++) await fact('zz_w1', 'habit_done', `${await dayOfLastMonth(n)}|steps`, await dayOfLastMonth(n), { v: 10000, raw: 10000 });
// (this month: only the days that have come; the streak's own facts above are ones of large value and also count)
// zz_w4: three cycles, personal bests in the first two, the third going now (so the run of 2 still stands); weeks 2 to 4 of it checked in
await program('zz_w4', [{ num: 1, startDate: ago(90), endDate: ago(61) }, { num: 2, startDate: ago(60), endDate: ago(31) }, { num: 3, startDate: ago(30), endDate: ago(-30) }], 2, [1, 2]);
await fact('zz_w4', 'personal_best', `pb|${ago(80)}`, ago(80), { lift: 'x' }); await fact('zz_w4', 'personal_best', `pb|${ago(50)}`, ago(50), { lift: 'x' });
for (const o of [22, 15, 8]) { await fact('zz_w4', 'session_finished', `s|${o}`, ago(o), { plan_day: '1' }); await fact('zz_w4', 'checkin_done', `s|${o}`, ago(o), {}); }
await fact('zz_w4', 'activity_done', 'act|a', ago(70), { kind: 'run', mins: 30 }); await fact('zz_w4', 'activity_done', 'act|b', ago(65), { kind: 'tennis', mins: 30 });   // cycle 1: 2 kinds
await fact('zz_w4', 'activity_done', 'act|c', ago(10), { kind: 'run', mins: 30 });                                                                                         // cycle 3 (now): 1 kind
// zz_w5: four cycles, a best in the first two, none in the third (over) and none in the fourth (going now): the run broke: best 2, now 0; two weeks checked in, a week ago last
await program('zz_w5', [{ num: 1, startDate: ago(120), endDate: ago(91) }, { num: 2, startDate: ago(90), endDate: ago(61) }, { num: 3, startDate: ago(60), endDate: ago(31) }, { num: 4, startDate: ago(30), endDate: ago(-30) }], 3, [1, 2, 3]);
await fact('zz_w5', 'personal_best', `pb|${ago(110)}`, ago(110), { lift: 'x' }); await fact('zz_w5', 'personal_best', `pb|${ago(80)}`, ago(80), { lift: 'x' });
for (const o of [22, 15]) { await fact('zz_w5', 'session_finished', `s|${o}`, ago(o), { plan_day: '1' }); await fact('zz_w5', 'checkin_done', `s|${o}`, ago(o), {}); }
// zz_w6: a PB in the current cycle only: a run of 1 now
await program('zz_w6', [{ num: 1, startDate: ago(60), endDate: ago(31) }, { num: 2, startDate: ago(30), endDate: ago(-30) }], 1, [1]);
await fact('zz_w6', 'personal_best', `pb|${ago(5)}`, ago(5), { lift: 'x' });
// awards already won (a streak rung, a month, a Library one): they must come through the stage untouched, with their XP
for (const [id, item, xp] of [['zz_w1', 'first_steps', 30], ['zz_w1', 'three_on_your_feet', 60], ['zz_w1', 'steps_month_100k', 250], ['zz_w3', 'first_steps', 30]])
  await q(db, `insert into public.career_awards (athlete_id, award_id, kind, item, day, xp, size, meaning, how, rules_version, earned_on) values ($1,$2,'achievement',$3,$4,$5,'highlight','consistency','silent',17,$4)`, [id, `achievement:${item}`, item, ago(20), xp]);
await q(db, `select set_config('session_replication_role', 'origin', false)`);

// ---- what to compare
const items = async a => { await as(db, a); return (await q(db, `select public.get_achievements($1) as j`, [a]))[0].j; };
const byId = (j, id) => (j.items || []).find(i => i.id === id);
const OLD = ['id', 'name', 'meaning', 'test', 'reads', 'caption', 'rule', 'size', 'xp', 'origin', 'day', 'done_on', 'xp_won', 'times', 'have', 'need', 'spoilt'];
const pick = i => i && Object.fromEntries(OLD.filter(k => k in i).map(k => [k, i[k]]));
const oldView = j => J({ ...j, next: pick(j.next), items: (j.items || []).map(pick) });   // `next` is one of the items: it carries the new fields too
async function tableSums() {
  const out = {};
  for (const { t } of await q(db, `select table_name as t from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1`)) {
    const rows = await q(db, `select md5(coalesce(string_agg(x::text, '|' order by x::text), '')) as m, count(*)::int as n from public."${t}" x`);
    out[t] = rows[0].m + ':' + rows[0].n;
  }
  return out;
}
const defs = async () => { const o = {}; for (const f of ['career_measure_more(text,jsonb,text)', 'career_measures(text,jsonb,text[])', 'get_achievements(text)']) o[f] = md5((await q(db, `select pg_get_functiondef($1::regprocedure) as d`, ['public.' + f]))[0].d); return o; };

console.log('A before');
const BEFORE = {}; for (const a of ATH) BEFORE[a] = await items(a);
const DEF0 = await defs(), SUM0 = await tableSums();
ok(ATH.every(a => BEFORE[a].ready === true && BEFORE[a].items.length > 100), 'every athlete gets the catalogue (ready, 100+ items)', J(ATH.map(a => [a, BEFORE[a].ready, (BEFORE[a].items || []).length])));
ok(ATH.every(a => BEFORE[a].items.every(i => !('shape' in i) && !('now' in i) && !('best' in i) && !('now_d' in i))), 'before: no item has shape, now, best or now_d');
const b1 = byId(BEFORE.zz_w2, 'on_your_feet');
ok(b1 && b1.have === 6 && b1.need === 7, 'before: the BROKEN streak reads have 6 of 7 (the best as the present: the bug stage170 lets the app see through)', J(b1));

console.log('B the stage, twice');
const sql = read(path.join(ROOT, 'supabase/stage170_within_reach.sql'));
let e1 = null, e2 = null;
try { await runSql(db, sql, 'stage170'); } catch (e) { e1 = e.message; }
ok(e1 === null, 'stage170 applies on the snapshot', e1);
const DEF1 = await defs();
try { await runSql(db, sql, 'stage170 again'); } catch (e) { e2 = e.message; }
ok(e2 === null, 'stage170 applies a second time without an error', e2);
const DEF2 = await defs();
ok(J(DEF1) === J(DEF2), 'the second run changed nothing (the three function texts are the same)');
ok(ATH.length && DEF0['get_achievements(text)'] !== DEF1['get_achievements(text)'] && DEF0['career_measures(text,jsonb,text[])'] !== DEF1['career_measures(text,jsonb,text[])'] && DEF0['career_measure_more(text,jsonb,text)'] !== DEF1['career_measure_more(text,jsonb,text)'], 'all three functions changed');

console.log('C after');
const AFTER = {}; for (const a of ATH) AFTER[a] = await items(a);
for (const a of ATH) ok(oldView(BEFORE[a]) === oldView(AFTER[a]), `${a}: every old field of every item, and next and month, is identical`, '');
const W1 = byId(AFTER.zz_w1, 'on_your_feet'), W2 = byId(AFTER.zz_w2, 'on_your_feet'), W3 = byId(AFTER.zz_w3, 'on_your_feet');
ok(W1.shape === 'run' && W1.now === 6 && W1.best === 7 && W1.have === 7 && W1.now_d === ago(1), 'a streak that ends yesterday: run, now 6, best 7 (an old run of 19 days, capped at need), now_d yesterday', J(W1));
ok(W2.shape === 'run' && W2.now === 0 && W2.best === 6 && !('now_d' in W2), 'the broken streak: now 0, best 6, no now_d (not counted today or yesterday)', J(W2));
ok(W3.shape === 'run' && W3.now === 5 && W3.now_d === ago(0), 'a streak counted today: now 5, now_d today', J(W3));
const W1g = byId(AFTER.zz_w1, 'ground_covered_2');
ok(W1g.shape === 'run' && W1g.now === 6 && W1g.best === 19 && W1g.need === 21, 'the next rung of the same ladder: the same now (6), its own best (the old 19-day run)', J(W1g));
const M1 = byId(AFTER.zz_w1, 'steps_month_200k'), M1b = byId(AFTER.zz_w1, 'steps_month_300k');
ok(M1.shape === 'month' && M1.best === 200000 && M1.now === 60000 && M1.have === 200000, 'a month: shape month, best 200000 (last month\'s 230,000, capped at need; 100K is already won and carries nothing new), now 60000 (this month\'s six days), have unchanged', J(M1));
ok(M1b.shape === 'month' && M1b.best === 230000 && M1b.now === 60000, '300K: best is the biggest month (last month), now is smaller (this month so far)', J(M1b));
const Fm = byId(AFTER.zz_w1, 'full_moving_month'), Sx = byId(AFTER.zz_w1, 'sessions_30');
ok(Fm.shape === 'total' && !('now' in Fm) && Sx.shape === 'total', 'a count of months (month_all) and a lifetime total are "total": no now, no best', J([Fm, Sx]));
const A4 = byId(AFTER.zz_w4, 'best_cycles_3'), A5 = byId(AFTER.zz_w5, 'best_cycles_3'), A6 = byId(AFTER.zz_w6, 'best_cycles_3');
ok(A4.shape === 'run' && A4.now === 2 && A4.best === 2, 'cycles in a row: two bests then the cycle going now with none yet: the run of 2 still stands (now 2)', J(A4));
ok(A5.shape === 'run' && A5.now === 0 && A5.best === 2, 'cycles in a row: a cycle that ended without one broke it: now 0, best 2', J(A5));
ok(A6.shape === 'run' && A6.now === 1 && A6.best === 1, 'cycles in a row: a best in the cycle going now: now 1', J(A6));
const C4 = byId(AFTER.zz_w4, 'checked_in_4'), C5 = byId(AFTER.zz_w5, 'checked_in_4');
ok(C4.shape === 'run' && C4.now === 3 && C4.best === 3, 'weeks checked in: three weeks in a row, the last one a week ago: now 3, best 3', J(C4));
ok(C5.shape === 'run' && C5.now === 0 && C5.best === 2, 'weeks checked in: the run ended two weeks ago: now 0, best 2', J(C5));
const K4 = byId(AFTER.zz_w4, 'cross_court'), K5 = byId(AFTER.zz_w5, 'cross_court');
ok(K4.shape === 'cycle' && K4.now === 1 && K4.best === 2, 'kinds in one cycle: 2 in an old cycle, 1 in the one going now: now 1, best 2', J(K4));
ok(K5.shape === 'cycle' && K5.now === 0 && K5.best === 0, 'kinds in one cycle: none: now 0, best 0', J(K5));
const WA = AFTER.zz_w1.items.filter(i => i.day).map(i => i.id).sort().join(), WB = BEFORE.zz_w1.items.filter(i => i.day).map(i => i.id).sort().join();
ok(WA === 'first_steps,steps_month_100k,three_on_your_feet' && WA === WB && AFTER.zz_w1.items.filter(i => i.day).every(i => i.xp_won != null && i.done_on), 'awards already won are still won, with their day and the XP they were minted with', WA);
const wonCount = ATH.reduce((n, a) => n + AFTER[a].items.filter(i => i.day).length, 0);
ok(ATH.every(a => AFTER[a].items.filter(i => i.day).every(i => !('shape' in i) && !('now' in i) && !('best' in i))), `a won item gets none of the new fields (${wonCount} won in the fixtures)`);
ok(ATH.every(a => AFTER[a].items.every(i => ['run', 'month', 'cycle', 'total'].includes(i.shape) || i.day)), 'every unearned item has a shape');
ok(ATH.every(a => AFTER[a].items.every(i => !('now' in i) || (i.now >= 0 && i.now <= i.need))), 'now is never negative and never above need');
ok(ATH.every(a => AFTER[a].items.every(i => i.shape !== 'run' && i.shape !== 'month' || !('now' in i) || !('best' in i) || i.best >= i.now || i.test === 'best_run')), 'best is never below now (a run\'s or a month\'s)');

console.log('D nothing else moved');
const SUM1 = await tableSums();
ok(J(SUM0) === J(SUM1), `a checksum of every public table (${Object.keys(SUM0).length}) is the same: awards, XP, facts, records, scores untouched`, Object.keys(SUM0).filter(t => SUM0[t] !== SUM1[t]).join());

console.log('E the way back');
let e3 = null; try { await runSql(db, read(path.join(ROOT, 'scripts/career/rollback_stage170.sql')), 'rollback'); } catch (e) { e3 = e.message; }
ok(e3 === null, 'rollback_stage170.sql runs', e3);
const DEF3 = await defs();
ok(J(DEF3) === J(DEF0), 'the three functions are exactly the snapshot\'s again');
const BACK = {}; for (const a of ATH) BACK[a] = await items(a);
ok(ATH.every(a => J(BACK[a]) === J(BEFORE[a])), 'every answer is exactly what it was before the stage');
let e4 = null; try { await runSql(db, read(path.join(ROOT, 'scripts/career/rollback_stage170.sql')), 'rollback again'); } catch (e) { e4 = e.message; }
ok(e4 === null && J(await defs()) === J(DEF0), 'the rollback is safe to run twice');
ok(J(await tableSums()) === J(SUM0), 'the tables are the same after the way back');
let e5 = null; try { await runSql(db, sql, 'stage170 after rollback'); } catch (e) { e5 = e.message; }
ok(e5 === null && J(await defs()) === J(DEF1), 'the stage goes on again after the way back, to the same functions', e5);
const AGAIN = {}; for (const a of ATH) AGAIN[a] = await items(a);
ok(ATH.every(a => J(AGAIN[a]) === J(AFTER[a])), 'and gives the same answers as the first time');
ok(J(await tableSums()) === J(SUM0), 'the tables are still the same');

console.log(`\n${pass} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
