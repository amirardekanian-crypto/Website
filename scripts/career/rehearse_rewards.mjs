// Stage 174 (supabase/stage174_rewards.sql, rulebook version 19; scripts/career/rollback_stage174.sql), rehearsed on PGlite.
// A throwaway PostgreSQL in WebAssembly, made-up athletes only, nothing live.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_rewards.mjs
//
// ONE database: the stand-in for Supabase's auth, the schema snapshot (the live structure), the rulebook of 89e6abe3 (version 18, live before this stage) as the live one. The boundary
// day B is a week ago here (the release puts it on the seed day): every date in the working tree's version 19 that is "2026-12-21" becomes B.
//   A the stage on its own: it applies, a second run changes nothing, the way back gives every function its old text, it goes on again.
//   B history under version 18 (rows in with triggers off, then the server works them out as it did live): Exercise, Steps, Court Log, Move minutes.
//   C the release: version 19 seeded, career_reward_backfill(null), the silent batch. NOBODY'S XP MOVES, every award already won is the same row, every
//     new reward reached before B is won at 0 XP, the weeks and days come out as the rules say.
//   D after B, through the real save paths (Court Log rows and the habit log, triggers on): the new rewards pay once, the 300 Move-minute week pays 0 from
//     the first week that starts on or after B and still 150 for the week that started before it, the closed badges are never won, a sport rung pays,
//     the combined hours do not, five activity days a week at most, a row saved twice counts once, gym never counts.
//   E get_achievements(): the closed ones gone when unwon and marked when won, a sport never played left out, the measures of the new tests.
// Exit 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, snapshotWithout } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0;
const ok = (c, what, detail) => { if (c) { pass++; console.log('  ok   ' + what); } else { fail++; console.log('  FAIL ' + what + (detail !== undefined ? '\n         ' + String(detail).slice(0, 600) : '')); } };
const J = x => JSON.stringify(x);
const md5 = s => crypto.createHash('md5').update(s).digest('hex');

const db = await openDb();
const q = async (sql, p) => (await db.query(sql, p)).rows;
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
const SNAP = snapshotWithout(/stage174/);   // the snapshot from before this stage (the working copy holds it once it is live)
await runSql(db, SNAP.sql, 'snapshot');
await db.exec(`create or replace function public.is_coach() returns boolean language sql stable as $$ select current_setting('test.coach', true) = 'on' $$;`);
const TODAY = (await q(`select current_date::text as d`))[0].d;
const add = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const ago = n => add(TODAY, -n);
const B = ago(7);
console.log(`  ·    today ${TODAY}, the boundary B ${B}`);

// ---- the live rulebook: HEAD's version 18, for every day (starts_on null), the catalogue switch on
{
  const head = filesAt('89e6abe3'), out = seedFrom(head), parts = [...out.matchAll(/\$career_seed\$(.*?)\$career_seed\$/gs)].map(m => m[1]);
  const rules = JSON.parse(parts[0]), cat = JSON.parse(parts[1]);
  ok(rules.version === 18 && rules.fact.move_week.xp === 150, '89e6abe3 (the last release before this one) is rulebook version 18, the Move-minute week at 150');
  const xr = JSON.parse(read(path.join(ROOT, 'supabase/xp_rules_snapshot.json'))).rules;
  await q(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [J({ ...xr, questRuns: [] })]);
  await q(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 400)`);
  await q(`insert into public.career_rules (version, rules, source, starts_on) values (18, $1::jsonb, 'rehearsal: 89e6abe3', null)`, [J(rules)]);
  await q(`insert into public.career_catalogue (kind, id, body, version) select x.kind, x.id, x.body, 18 from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [J(cat)]);
}

// ---- A. the stage on its own
const FNS = ['career_move_safe(text)', 'career_more_key(jsonb)', 'career_more_kinds(jsonb)', 'career_measures(text,jsonb,text[])', 'career_entry_keys(text,jsonb,jsonb)',
  'career_entry_kinds(text,jsonb)', 'career_achievement_eval(text,text,jsonb,jsonb,jsonb)', 'get_achievements(text)', 'get_profile(text)'];
const defs = async () => { const o = {}; for (const f of FNS) o[f] = md5((await q(`select pg_get_functiondef($1::regprocedure) as d`, ['public.' + f]))[0].d); return o; };
const LF = s => s.replace(/\r\n/g, '\n');   // the files as they are sent to the server (a checkout on Windows may give them CRLF)
const STAGE = LF(read(path.join(ROOT, 'supabase/stage174_rewards.sql'))), BACK = LF(read(path.join(ROOT, 'scripts/career/rollback_stage174.sql')));
console.log('A the stage on its own');
const D0 = await defs();
let e = null; try { await runSql(db, STAGE, 'stage174'); } catch (x) { e = x.message; }
ok(e === null, 'stage174 applies on the snapshot', e);
const D1 = await defs();
ok(FNS.every(f => D0[f] !== D1[f]), 'all nine functions it patches changed', J(FNS.filter(f => D0[f] === D1[f])));
e = null; try { await runSql(db, STAGE, 'stage174 again'); } catch (x) { e = x.message; }
ok(e === null && J(await defs()) === J(D1), 'a second run changes nothing', e);
e = null; try { await runSql(db, BACK, 'rollback'); } catch (x) { e = x.message; }
const D2 = await defs();
ok(e === null && J(D2) === J(D0), 'the way back gives every function its text from before the stage', e || J(FNS.filter(f => D2[f] !== D0[f])));
ok((await q(`select count(*)::int as n from pg_proc where proname in ('career_reward_sync','career_reward_weeks','career_reward_safe','career_reward_backfill','career_measure_reward')`))[0].n === 0, 'and drops the five new functions');
e = null; try { await runSql(db, BACK, 'rollback again'); } catch (x) { e = x.message; }
ok(e === null && J(await defs()) === J(D0), 'the way back is safe to run twice', e);
await runSql(db, STAGE, 'stage174 once more');
ok(J(await defs()) === J(D1), 'the stage goes on again, to the same functions');
// The stage alone, under version 18, writes nothing new: the sync returns before the rulebook has the facts
await runSql(db, BACK, 'off again for B');

// ---- the made-up athletes
const UUID = (() => { let n = 0; return () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0'); })();
async function program(id, start) {
  await q(`insert into public.programs (athlete_id, data) values ($1,$2::jsonb) on conflict (athlete_id) do update set data = excluded.data`, [id, J({ athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: 0,
    cycles: [{ num: 1, startDate: start, endDate: add(start, 55) }], workouts: { days: [{ id: '1', title: 'Day one' }, { id: '2', title: 'Day two' }] }, programHistory: [] })]);
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, '{}') on conflict do nothing`, [id]);
}
// one Court Log row; 'other' at normal effort is 5 MET: Exercise and Move minutes are minutes × 5 ÷ 4, so a week of v of them is v × 0.8 minutes
async function act(id, day, kind, mins, o = {}) {
  await q(`insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch, created_at) values ($1,$2,$3,$4,$5,$6,false,$7)`,
    [o.uuid || UUID(), id, day, kind, mins, o.effort || 'normal', o.at || new Date(Date.parse(day + 'T18:00:00Z') + (o.sec || 0) * 1000).toISOString()]);
}
const exWeek = async (id, from, v) => { const m = Math.round(v * 0.8); for (const [i, part] of [[0, Math.ceil(m / 2)], [2, Math.floor(m / 2)]]) if (part >= 5) await act(id, add(from, i), 'other', part); };
async function steps(id, days) {   // the habit log: day → { steps }, merged into the athlete's own key
  const cur = (await q(`select data from public.athlete_progress where athlete_id = $1`, [id]))[0];
  const data = cur ? cur.data : {}; const k = id + '_hab_log'; data[k] = { ...(data[k] || {}) };
  for (const [d, s] of Object.entries(days)) data[k][d] = { ...(data[k][d] || {}), steps: s };
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1,$2::jsonb) on conflict (athlete_id) do update set data = excluded.data`, [id, J(data)]);
}
const range = (from, to) => { const o = []; for (let d = from; d <= to; d = add(d, 1)) o.push(d); return o; };
const ATH = ['zz_ex', 'zz_move', 'zz_bal', 'zz_bal2', 'zz_steps', 'zz_sport', 'zz_court2', 'zz_cross', 'zz_cross2'];

console.log('B history under version 18');
await q(`select set_config('session_replication_role', 'replica', false)`);
// zz_ex: weeks from ago(21): 160 Exercise minutes, then 320 (both before B)
await program('zz_ex', ago(21)); await exWeek('zz_ex', ago(21), 160); await exWeek('zz_ex', ago(14), 320);
// zz_move: weeks from ago(23): 320 and 320 Move minutes before B (2 Full Weeks in a row), then the week that starts ago(9), before B
await program('zz_move', ago(23)); await exWeek('zz_move', ago(23), 320); await exWeek('zz_move', ago(16), 320);
// zz_bal: weeks from ago(21): 4 goal days and 200 (no), then 5 goal days and 160 (a balanced week before B)
await program('zz_bal', ago(21)); await exWeek('zz_bal', ago(21), 200); await exWeek('zz_bal', ago(14), 160);
await steps('zz_bal', Object.fromEntries(range(ago(21), ago(18)).concat(range(ago(14), ago(10))).map(d => [d, 11000])));
await program('zz_bal2', ago(21));
// zz_steps: 10,000 a day from ago(370) to ago(8): Steady Steps (last month), 100 days and 2.5 million before B; 363 goal days
await steps('zz_steps', Object.fromEntries(range(ago(370), ago(8)).map(d => [d, 10000])));
// zz_sport: 120 hours of tennis (24 rows of 300 min), one of them saved twice in 30 seconds; 3 hours of padel
await program('zz_sport', ago(21));
for (let i = 44; i >= 21; i--) await act('zz_sport', ago(i), 'tennis', 300);
for (const i of [40, 35, 30]) await act('zz_sport', ago(i), 'padel', 60);
// zz_cross: a full moving week before B (weeks from ago(16)); its second, which starts before B, is reached after B (D). zz_cross2: weeks from ago(9), nothing before B
await program('zz_cross', ago(16)); await exWeek('zz_cross', ago(16), 320);
await program('zz_cross2', ago(9));
// zz_court2: 20 hours of tennis before B
for (let i = 30; i >= 27; i--) await act('zz_court2', ago(i), 'tennis', 300);
await q(`insert into public.athlete_progress (athlete_id, data) values ('zz_court2', '{}') on conflict do nothing`);
await q(`select set_config('session_replication_role', 'origin', false)`);
// the server works them out as it did live (version 18): facts, then the rewards
await q(`select public.career_backfill(null)`);
for (const a of ATH) { await q(`select public.career_observe_activity($1)`, [a]); await q(`select public.career_evaluate($1, null, 'live')`, [a]); }
const xpOf = async a => Number((await q(`select coalesce(sum(p.xp), 0) as x from public.career_facts_paid($1) p`, [a]))[0].x);
const awardsOf = async a => (await q(`select award_id, xp, pays, day::text, earned_on::text from public.career_awards where athlete_id = $1 order by award_id`, [a]));
const XP1 = {}, AW1 = {};
for (const a of ATH) { XP1[a] = await xpOf(a); AW1[a] = await awardsOf(a); }
const has = (aw, item) => aw.find(r => r.award_id === 'achievement:' + item);
ok(has(AW1.zz_move, 'full_week') && has(AW1.zz_move, 'full_weeks_row_2'), 'version 18: two full moving weeks won Full Week and 2 in a Row', J(AW1.zz_move.map(r => r.award_id)));
ok(has(AW1.zz_sport, 'court_hours_100') && has(AW1.zz_court2, 'court_hours_10') && !has(AW1.zz_court2, 'court_hours_25'), 'version 18: the combined hours as they were (120 h: 100 Hours; 20 h: 10 Hours only)');
const mwBefore = await q(`select f.ref, f.day::text as day from public.career_facts f where f.athlete_id = 'zz_move' and f.kind = 'move_week' and f.void_at is null order by f.day`);
ok(mwBefore.length === 2, 'version 18: two move_week facts for zz_move', J(mwBefore));

console.log('C the release: version 19, the back-fill, the silent batch');
await runSql(db, STAGE, 'stage174');
// The real seed takes version 19 only with starts_on = today (D20), so B is the seed day at release. Here: a dry run with B = today proves the seed takes
// the files and undoes itself; then the same rows go in as the seed puts them, with B a week ago, so both sides of B can be lived through.
const filesWith = day => { const w = filesAt(null); for (const f of ['rulebook', 'achievements']) { const p = path.join(w, 'career', f + '.toml'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split('"2026-12-18"').join(`"${day}"`)); } return w; };
const dry = (await q(seedSql(seedFrom(filesWith(TODAY), ['--dry-run']))))[0].r;
ok(dry && dry.version === 19 && dry.dry_run === true, 'the seed takes rulebook version 19 with starts_on today (a dry run: worked out, then undone)', J(dry).slice(0, 300));
ok((await q(`select max(version)::int as v from public.career_rules`))[0].v === 18, 'and the dry run left version 18 the newest');
{
  const out = seedFrom(filesWith(B)), parts = [...out.matchAll(/\$career_seed\$(.*?)\$career_seed\$/gs)].map(m => m[1]);
  const rules = JSON.parse(parts[0]), cat = JSON.parse(parts[1]);
  await q(`insert into public.career_rules (version, rules, source, starts_on) values (19, $1::jsonb, 'rehearsal: the working tree', $2::date)`, [J(rules), B]);
  await q(`delete from public.career_catalogue`);
  await q(`insert into public.career_catalogue (kind, id, body, version) select x.kind, x.id, x.body, 19 from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [J(cat)]);
  await q(`select public.career_backfill(null)`);   // what the seed runs after loading the rows
}
ok((await q(`select public.career_num(public.career_rules_now() #> '{fact,move_week,xp}') as x`))[0].x == 0, 'version 19 is the rulebook now: the Move-minute week at 0');
const bf = (await q(`select public.career_reward_backfill(null) as r`))[0].r;
ok(bf && bf.athletes >= ATH.length, 'career_reward_backfill(null) runs for everyone', J(bf));
for (let o = 0; o < 100; o += 5) { const r = (await q(`select public.career_rewards_batch($1, 5, 'silent') as r`, [o]))[0].r; if (!r.n) break; }
const XP2 = {}, AW2 = {};
for (const a of ATH) { XP2[a] = await xpOf(a); AW2[a] = await awardsOf(a); }
for (const a of ATH) ok(XP2[a] === XP1[a], `${a}: XP the same after the release (${XP1[a]})`, `${XP1[a]} → ${XP2[a]}`);
for (const a of ATH) ok(AW1[a].every(r => J(AW2[a].find(x => x.award_id === r.award_id)) === J(r)), `${a}: every award already won is the same row`);
const NEW = new Set(fs.readFileSync(path.join(ROOT, 'career/achievements.toml'), 'utf8').match(/^\[achievement\.([a-z0-9_]+)\]/gm).map(s => s.slice(13, -1)).filter(id => /^(steady_steps|steps_days_|steps_total_|exercise_|balanced_|sport_)/.test(id)));
const silent = a => AW2[a].filter(r => !AW1[a].find(x => x.award_id === r.award_id));
for (const a of ATH) ok(silent(a).every(r => r.xp === 0 && NEW.has(r.award_id.slice(12))), `${a}: what the release adds is new rewards only, all at 0 XP: ${silent(a).map(r => r.award_id.slice(12)).join(', ') || 'none'}`, J(silent(a)));
const ids = a => silent(a).map(r => r.award_id.slice(12)).sort().join();
ok(ids('zz_ex') === 'exercise_first_150,exercise_week_300', 'zz_ex: First 150 and Twice the Target, silently (both weeks before B)', ids('zz_ex'));
ok(ids('zz_steps') === 'steady_steps,steps_days_100,steps_total_2_5m', 'zz_steps: Steady Steps, 100 Days and 2.5 Million, silently', ids('zz_steps'));
ok(ids('zz_bal') === 'balanced_week_1,exercise_first_150', 'zz_bal: First Balanced Week and First 150, silently (the 4-day week is no balanced week)', ids('zz_bal'));
ok(ids('zz_sport') === 'exercise_first_150,exercise_week_300,exercise_week_500,sport_tennis_100,sport_tennis_25,sport_tennis_5,sport_tennis_50', 'zz_sport: tennis 5, 25, 50 and 100 hours silently, and the Exercise its tennis weeks made (tennis is Exercise too); padel (3 h) nothing', ids('zz_sport'));
const xw = async a => (await q(`select f.ref, f.value from public.career_facts f where f.athlete_id = $1 and f.kind = 'exercise_week' and f.void_at is null order by f.day`, [a]));
const exw = await xw('zz_ex');
ok(J(exw.map(r => [r.ref, Math.round(r.value.mins)])) === J([['xw|' + ago(21), 160], ['xw|' + ago(14), 320]]), 'the back-fill wrote the two settled weeks of zz_ex, with their minutes', J(exw));
const bw = await q(`select f.ref, f.value from public.career_facts f where f.athlete_id = 'zz_bal' and f.kind = 'balanced_week' and f.void_at is null`);
ok(bw.length === 1 && bw[0].ref === 'bw|' + ago(14) && bw[0].value.days === 5, 'one balanced week (5 goal days, 160 minutes); the week of 4 goal days is not one', J(bw));

console.log('D after B, through the real save paths');
// zz_ex: the week that starts on B, 520 Exercise minutes; and 200 today (the week that holds today)
await exWeek('zz_ex', ago(7), 520); await act('zz_ex', TODAY, 'other', 160);
// zz_move: the week that started before B (ago 9) reaches 320 after B; the next one (ago 2, after B) 320 too
for (const i of [5, 4]) await act('zz_move', ago(i), 'other', 128);
for (const i of [2, 1]) await act('zz_move', ago(i), 'other', 128);
// zz_bal: a second balanced week (B's): nothing new pays (First is won, 4 needs four)
await steps('zz_bal', Object.fromEntries(range(ago(7), ago(3)).map(d => [d, 12000]))); await exWeek('zz_bal', ago(7), 150);
// zz_bal2: the first balanced week ever, in B's week
await steps('zz_bal2', Object.fromEntries(range(ago(7), ago(3)).map(d => [d, 10500]))); await exWeek('zz_bal2', ago(7), 150);
// zz_steps: two more days: the 365th goal day lands after B
await steps('zz_steps', { [ago(7)]: 10000, [ago(6)]: 10000 });
// zz_sport: 130 more hours of tennis after B (13 rows of 600 min over 7 days), a gym hour today (never counts), two 15-minute runs today (30: a day)
for (let k = 0; k < 13; k++) await act('zz_sport', ago(7 - (k % 7)), 'tennis', 600, { sec: 600 + k * 300 });
await act('zz_sport', TODAY, 'gym', 60); await act('zz_sport', TODAY, 'run', 15, { sec: 1 }); await act('zz_sport', TODAY, 'run', 15, { sec: 900 });
// zz_court2: 10 more hours of tennis after B (30 in all), and two GENUINE identical 20-minute padel sessions logged 20 seconds apart (two ids: both count, 40 minutes)
await act('zz_court2', ago(5), 'tennis', 300); await act('zz_court2', ago(4), 'tennis', 300);
await act('zz_court2', ago(1), 'padel', 20); await act('zz_court2', ago(1), 'padel', 20, { sec: 20 });
// … and one submission sent twice through log_activity() (a retry with the same id): one row
await db.exec(`set test.coach = 'on'`);
const RID = UUID();
for (let i = 0; i < 2; i++) await q(`select public.log_activity('zz_court2', $1::uuid, $2::date, 'run', 30, 'normal', false, null::int)`, [RID, TODAY]);
await db.exec(`set test.coach = 'off'`);
// zz_cross: the week that started before B (ago 9) goes to 320 Move minutes after B; zz_cross2: the same week, then the week after B (ago 2) as well
for (const a of ['zz_cross', 'zz_cross2']) for (const i of [5, 4]) await act(a, ago(i), 'other', 128);
for (const i of [2, 1]) await act('zz_cross2', ago(i), 'other', 128);

const AW3 = {}; for (const a of ATH) AW3[a] = await awardsOf(a);
const got = (a, item) => AW3[a].find(r => r.award_id === 'achievement:' + item);
const paid = (a, item, xp) => { const r = got(a, item); return !!r && r.xp === xp; };
ok(paid('zz_ex', 'exercise_week_500', 300), 'zz_ex: 500 Club pays +300 (B\'s week, 520 minutes)', J(got('zz_ex', 'exercise_week_500')));
ok(paid('zz_ex', 'exercise_weeks_4', 200), 'zz_ex: 4 Weeks at 150 pays +200 (the fourth is the week that holds today)', J(got('zz_ex', 'exercise_weeks_4')));
ok(got('zz_ex', 'exercise_week_300').xp === 0 && got('zz_ex', 'exercise_first_150').xp === 0, 'zz_ex: First 150 and Twice the Target stay at 0 XP: nothing pays twice');
const mw = async a => (await q(`select p.ref, p.xp from public.career_facts_paid($1) p where p.kind = 'move_week' order by p.day`, [a]));
const mwz = await mw('zz_move');
ok(J(mwz.map(r => [r.ref, Number(r.xp)])) === J([['mw|' + ago(23), 150], ['mw|' + ago(16), 150], ['mw|' + ago(9), 150], ['mw|' + ago(2), 0]]),
  'zz_move: the 300 Move-minute week pays 150 for the week that started before B (even reached after it) and 0 from the first week that starts after it', J(mwz));
ok(!got('zz_move', 'full_weeks_4') && !got('zz_move', 'full_weeks_row_4'), 'zz_move: 4 Full Weeks and 4 in a Row are closed: never won though the fourth week came', J(AW3.zz_move.map(r => r.award_id)));
ok(got('zz_move', 'exercise_first_150').xp === 0 && paid('zz_move', 'exercise_weeks_4', 200), 'zz_move: First 150 rests on the week that started before B (0 XP, no double payment with its 150); 4 Weeks at 150 pays on the week after B');
ok(paid('zz_bal2', 'balanced_week_1', 50) && paid('zz_bal2', 'exercise_first_150', 100), 'zz_bal2: First Balanced Week +50 and First 150 +100, both in B\'s week', J(AW3.zz_bal2));
ok(AW3.zz_bal.filter(r => /^achievement:(balanced_|exercise_)/.test(r.award_id)).length === AW2.zz_bal.filter(r => /^achievement:(balanced_|exercise_)/.test(r.award_id)).length, 'zz_bal: a second balanced week wins no Balanced Week or Exercise reward (First is won, 4 needs four)', J(AW3.zz_bal.map(r => r.award_id)));
ok(paid('zz_steps', 'steps_days_365', 750), 'zz_steps: the 365th goal day after B pays +750', J(got('zz_steps', 'steps_days_365')));
ok(paid('zz_sport', 'sport_tennis_250', 600) && !got('zz_sport', 'sport_tennis_500'), 'zz_sport: 250 hours of tennis pays +600 (120 before B, no back-pay for 5 to 100); 500 not yet');
ok(paid('zz_court2', 'sport_tennis_25', 150) && got('zz_court2', 'sport_tennis_5').xp === 0, 'zz_court2: 25 hours of tennis pays +150 after B; its 5 hours (before B) stays at 0');
ok(!got('zz_court2', 'court_hours_25'), 'zz_court2: the combined 25 Hours is closed: never paid twice for the same hours');
const days = async a => (await q(`select p.day::text as d, p.xp from public.career_facts_paid($1) p where p.kind = 'activity_day' order by p.day`, [a]));
const sd = await days('zz_sport'), allAd = await q(`select f.day::text as d from public.career_facts f where f.athlete_id = 'zz_sport' and f.kind = 'activity_day' and f.void_at is null order by f.day`);
// zz_sport's training weeks start on its cycle's weekday (ago 21), never on a Monday
const planWk = d => Math.floor((Date.parse(d) - Date.parse(ago(21))) / 864e5 / 7);
const byWeek = {}; for (const r of sd) if (Number(r.xp) > 0) byWeek[planWk(r.d)] = (byWeek[planWk(r.d)] || 0) + 1;
ok(Object.values(byWeek).every(n => n <= 5) && sd.filter(r => r.d >= B).every(r => [0, 25].includes(Number(r.xp))), 'zz_sport: an activity day pays 25, five per TRAINING week at most', J({ byWeek, sd }));
const after = sd.filter(r => r.d >= B), expected = range(B, TODAY).filter(d => d !== ago(8));
ok(allAd.filter(r => r.d >= B).length === range(B, TODAY).length, 'zz_sport: an activity day every day from B to today (today: two 15-minute runs; the gym hour alone would not do)', J(allAd));
const paidAfter = after.filter(r => Number(r.xp) === 25).length;
ok(paidAfter === 6 && byWeek[planWk(B)] === 5 && byWeek[planWk(TODAY)] === 1, `zz_sport: ${paidAfter} paid days from B: 5 in the training week that starts on B (7 days active), then 1 in the one that starts today; a Monday-to-Sunday cap would differ`, J(byWeek));
ok(sd.filter(r => r.d < B).every(r => Number(r.xp) === 0), 'zz_sport: activity days before B pay nothing (version 18 has no such fact)');
const c2 = await days('zz_court2');
const ad1 = (await q(`select f.value from public.career_facts f where f.athlete_id = 'zz_court2' and f.kind = 'activity_day' and f.ref = $1 and f.void_at is null`, ['ad|' + ago(1)]))[0];
ok(ad1 && ad1.value.mins === 40, 'zz_court2: two genuine identical 20-minute sessions logged 20 seconds apart both count: a 40-minute activity day', J(ad1));
const rows = (await q(`select count(*)::int as n from public.activity_log where id = $1`, [RID]))[0].n, ad0 = (await q(`select f.value from public.career_facts f where f.athlete_id = 'zz_court2' and f.ref = $1 and f.void_at is null`, ['ad|' + TODAY]))[0];
ok(rows === 1 && ad0 && ad0.value.mins === 30, 'zz_court2: one submission sent twice (the same id) is one row and 30 minutes, never 60', J({ rows, ad0 }));
ok(c2.filter(r => Number(r.xp) === 25).length === 4, 'zz_court2: its four activity days after B pay 25 each', J(c2));
// ── weeks that cross the cutoff: a week belongs to its first day, for the payment, the badges and the Bell alike
const mwc = await mw('zz_cross'), mwc2 = await mw('zz_cross2');
ok(J(mwc.map(r => [r.ref, Number(r.xp)])) === J([['mw|' + ago(16), 150], ['mw|' + ago(9), 150]]), 'zz_cross: the week that started before B and reached 300 after it still pays 150', J(mwc));
ok(paid('zz_cross', 'full_weeks_row_2', 150), 'zz_cross: … and the badge it completes (2 Full Weeks in a Row) is won and paid: the week counts by its first day, before B', J(AW3.zz_cross.map(r => [r.award_id, r.xp])));
ok(paid('zz_cross2', 'full_week', 100) && J(mwc2.map(r => [r.ref, Number(r.xp)])) === J([['mw|' + ago(9), 150], ['mw|' + ago(2), 0]]),
  'zz_cross2: its first full week crosses B: Full Week +100 and 150 paid; the next week starts after B: 0', J({ mwc2, aw: AW3.zz_cross2.map(r => [r.award_id, r.xp]) }));
ok(!got('zz_cross2', 'full_weeks_row_2'), 'zz_cross2: two full weeks in a row, the second starting after B: 2 in a Row is closed, never won', J(AW3.zz_cross2.map(r => r.award_id)));
// the crew's Over the line follows the same boundary: get_bell() draws a move_week fact only when its day's rulebook priced it
const bellCond = await q(`select f.athlete_id || ' ' || f.ref as r from public.career_facts f where f.kind = 'move_week' and f.void_at is null and f.athlete_id in ('zz_move','zz_cross','zz_cross2')
  and coalesce(public.career_num(public.career_rules_on(f.day) #> '{fact,move_week,xp}'), 0) > 0 order by 1`);
ok(J(bellCond.map(r => r.r)) === J(['zz_cross mw|' + ago(16), 'zz_cross mw|' + ago(9), 'zz_cross2 mw|' + ago(9), 'zz_move mw|' + ago(23), 'zz_move mw|' + ago(16), 'zz_move mw|' + ago(9)]),
  'Over the line: every week that started before B is still a moment (history kept, the crossing weeks too); no week that starts on or after B is one', J(bellCond));
ok(/move_week,xp\}''?\), 0\) > 0 \/\* stage174/.test((await q(`select pg_get_functiondef('public.get_bell(text)'::regprocedure) as d`))[0].d), 'get_bell() holds that condition');
const XP3 = {}; for (const a of ATH) XP3[a] = await xpOf(a);
console.log('  ·    XP added after B: ' + ATH.map(a => `${a} +${XP3[a] - XP2[a]}`).join(', '));

console.log('E get_achievements()');
const uids = {}; let uidN = 0;
async function as(id) {
  if (!uids[id]) {
    uids[id] = '30000000-0000-4000-8000-' + String(++uidN).padStart(12, '0');
    await q(`insert into auth.users (id, email) values ($1,$2)`, [uids[id], `r.${id}@x.com`]);
    await q(`insert into public.athlete_identities (user_id, athlete_id, email) values ($1,$2,null)`, [uids[id], id]);
  }
  await q(`select set_config('request.jwt.claims', $1, false)`, [J({ sub: uids[id], role: 'authenticated', email: `r.${id}@x.com` })]);
}
const items = async a => { await as(a); return (await q(`select public.get_achievements($1) as j`, [a]))[0].j; };
const it = (j, id) => (j.items || []).find(i => i.id === id);
const M = await items('zz_move'), S = await items('zz_sport'), C2 = await items('zz_court2'), X = await items('zz_ex'), ST = await items('zz_steps');
ok(!it(M, 'full_weeks_4') && !it(M, 'full_weeks_26') && !it(M, 'full_moving_month'), 'an unwon closed badge is left out (4 and 26 Full Weeks, Full Moving Month)');
ok(it(M, 'full_week') && it(M, 'full_week').closed === true && it(M, 'full_week').day, 'a won closed badge stays, marked closed', J(it(M, 'full_week')));
ok(it(S, 'sport_tennis_500') && it(S, 'sport_padel_5') && it(S, 'sport_run_5') && !it(S, 'sport_squash_5'), 'a sport played shows its ladder (tennis, padel; a run today too); one never played (squash) is left out',
  J((S.items || []).filter(i => /^sport_/.test(i.id) && !i.day).map(i => i.id)));
ok(it(S, 'sport_padel_5').have === 180 && it(S, 'sport_padel_5').need === 300, 'padel 5 hours: have 180 of 300 minutes', J(it(S, 'sport_padel_5')));
ok(it(S, 'sport_tennis_500').have === 15000 && it(S, 'sport_tennis_500').need === 30000, 'tennis 500 hours: 250 hours of 500', J(it(S, 'sport_tennis_500')));
ok(!it(C2, 'court_hours_25') && it(C2, 'court_hours_10').closed === true, 'zz_court2: 25 Hours gone (closed, unwon), 10 Hours won and marked closed');
ok(it(X, 'exercise_weeks_12') && it(X, 'exercise_weeks_12').have === 4 && it(X, 'exercise_weeks_12').need === 12, '12 Weeks at 150: 4 of 12', J(it(X, 'exercise_weeks_12')));
ok(it(ST, 'steps_total_5m').have === 3650000 && it(ST, 'steps_days_365').day, '5 Million Steps: 3,650,000 of 5,000,000; 365 Days won', J(it(ST, 'steps_total_5m')));
await as('zz_sport'); const prof = (await q(`select public.get_profile('zz_sport') as p`))[0].p;
ok(prof.rules && prof.rules.prices && prof.rules.prices.activity_day === 25 && prof.rules.prices.move_week === 0, 'get_profile(): the prices say activity_day 25 and move_week 0', J(prof.rules && prof.rules.prices));
const nx = X.next && X.next.id;
ok(!nx || !['full_weeks_4', 'full_weeks_12', 'court_hours_25'].includes(nx), 'Next up never names a closed badge', nx);
const t0 = Date.now(); for (let i = 0; i < 5; i++) await q(`select public.career_reward_sync('zz_sport')`); const per = (Date.now() - t0) / 5;
ok(per < 1500, `career_reward_sync() on a busy athlete: ${Math.round(per)} ms (PGlite, WebAssembly; the live server is faster)`);

console.log(`\n${pass} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
