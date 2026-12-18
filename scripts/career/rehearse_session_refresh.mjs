// Stage 175 (supabase/stage175_session_refresh.sql; scripts/career/rollback_stage175.sql), rehearsed on PGlite. Made-up athletes only, nothing live.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_session_refresh.mjs
//
// The schema snapshot of the live project (stage174 in it), the working tree's rulebook (version 19) as the live one. Each scenario saves through the real triggers.
//   A the stage applies, a second run changes nothing, the way back gives every function its old text, it goes on again.
//   B THE MISSED CASE, without the stage: 8,000 typed steps on an open day, then a programme session whose exercise credit takes the day past 10,000. The
//     day's Steps fact stays 8,000 (the gap). With the stage: the same save writes the credited Steps, the day is on target, Steady Steps counts it.
//   C an edit (a shorter session), a hidden session and a deleted session each refresh the day: the credit goes and the fact follows down on an open day.
//   D a Library workout does the same, and its trigger now evaluates the awards it changed.
//   E a settled day (older than the open window) is never rewritten, whatever is saved later; nothing is paid twice for one day; no award is removed.
//   F career_compare(): a rest day where every other habit is done is perfect on both sides (the stage151 rule), a session-only day is not.
// Exit 1 on any failure.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, snapshotWithout } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0;
const ok = (c, what, detail) => { if (c) { pass++; console.log('  ok   ' + what); } else { fail++; console.log('  FAIL ' + what + (detail !== undefined ? '\n         ' + String(detail).slice(0, 600) : '')); } };
const J = x => JSON.stringify(x);
const md5 = s => crypto.createHash('md5').update(s).digest('hex');

const db = await openDb();
const q = async (sql, p) => (await db.query(sql, p)).rows;
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, snapshotWithout(/career_proof_safe/).sql, 'snapshot');   // the snapshot from before this stage (the working copy holds it once live)
await db.exec(`create or replace function public.is_coach() returns boolean language sql stable as $$ select true $$;`);
const TODAY = (await q(`select current_date::text as d`))[0].d;
const add = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const ago = n => add(TODAY, -n);
{
  const out = seedFrom(filesAt(null)), parts = [...out.matchAll(/\$career_seed\$(.*?)\$career_seed\$/gs)].map(m => m[1]);
  const xr = JSON.parse(read(path.join(ROOT, 'supabase/xp_rules_snapshot.json'))).rules;
  await q(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [J({ ...xr, questRuns: [] })]);
  await q(`insert into public.seasons (name, starts_on) values ('S', current_date - 60)`);
  await q(`insert into public.career_rules (version, rules, source, starts_on) values (19, $1::jsonb, 'rehearsal', null)`, [J(JSON.parse(parts[0]))]);
  await q(`insert into public.career_catalogue (kind, id, body, version) select x.kind, x.id, x.body, 19 from jsonb_to_recordset($1::jsonb) as x(kind text, id text, body jsonb)`, [parts[1]]);
}
const FNS = ['career_observe_session(text,integer,date)', 'career_observe_library(text,text,date)', 'career_on_library()', 'career_compare(date)'];
const defs = async () => { const o = {}; for (const f of FNS) o[f] = md5((await q(`select pg_get_functiondef($1::regprocedure) as d`, ['public.' + f]))[0].d); return o; };
const LF = s => s.replace(/\r\n/g, '\n');   // the files as they are sent to the server (a checkout on Windows may give them CRLF)
const STAGE = LF(read(path.join(ROOT, 'supabase/stage175_session_refresh.sql'))), BACK = LF(read(path.join(ROOT, 'scripts/career/rollback_stage175.sql')));

console.log('A the stage on its own');
const D0 = await defs();
let e = null; try { await runSql(db, STAGE, 's175'); } catch (x) { e = x.message; }
const D1 = await defs();
ok(e === null && FNS.every(f => D0[f] !== D1[f]), 'stage175 applies and changes the four functions', e);
e = null; try { await runSql(db, STAGE, 's175 again'); } catch (x) { e = x.message; }
ok(e === null && J(await defs()) === J(D1), 'a second run changes nothing', e);
e = null; try { await runSql(db, BACK, 'back'); } catch (x) { e = x.message; }
ok(e === null && J(await defs()) === J(D0), 'the way back gives every function its text from before', e || J(await defs()));
ok((await q(`select count(*)::int n from pg_proc where proname in ('career_proof_safe','career_compare_perfect')`))[0].n === 0, 'and drops the two new functions');
e = null; try { await runSql(db, BACK, 'back again'); } catch (x) { e = x.message; }
ok(e === null && J(await defs()) === J(D0), 'the way back is safe twice', e);

// ---- athletes
async function athlete(id, start) {
  await q(`insert into public.programs (athlete_id, data) values ($1,$2::jsonb)`, [id, J({ athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: 0,
    cycles: [{ num: 1, startDate: start, endDate: add(start, 55) }], workouts: { days: [{ id: '1', title: 'Day one' }, { id: '2', title: 'Day two' }] }, programHistory: [] })]);
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, '{}')`, [id]);
}
async function habits(id, days) {   // the habit log through the real save path (the athlete_progress trigger)
  const cur = (await q(`select data from public.athlete_progress where athlete_id = $1`, [id]))[0].data, k = id + '_hab_log';
  cur[k] = { ...(cur[k] || {}) }; for (const [d, v] of Object.entries(days)) cur[k][d] = { ...(cur[k][d] || {}), ...v };
  await q(`update public.athlete_progress set data = $2::jsonb where athlete_id = $1`, [id, J(cur)]);
}
const session = (id, day, on, mins, rpe) => q(`insert into public.session_history (athlete_id, day, completed_on, status, duration_min, session_rpe, log) values ($1,$2,$3::date,'complete',$4,$5,'[]'::jsonb)`, [id, day, on, mins, rpe]);
const stepsFact = async (id, d) => { const r = await q(`select (value->>'v')::numeric v from public.career_facts where athlete_id = $1 and kind = 'habit_done' and ref = $2 and void_at is null`, [id, d + '|steps']); return r[0] ? Number(r[0].v) : null; };
const progress = async (id, d) => { const r = await q(`select progress, credit, target from public.movement_day($1, $2::date, $2::date)`, [id, d]); return r[0] ? { p: Number(r[0].progress), cr: Number(r[0].credit), t: Number(r[0].target) } : null; };
const perfect = async (id, d) => (await q(`select count(*)::int n from public.career_facts where athlete_id = $1 and kind = 'perfect_day' and day = $2 and void_at is null`, [id, d]))[0].n;
const onTarget = async (id, d) => (await q(`select count(*)::int n from public.career_facts where athlete_id = $1 and kind = 'day_on_target' and day = $2 and void_at is null`, [id, d]))[0].n;
const D = ago(1);
const DAY = { steps: 8000, sleep: 8, water: 8, fuel: 3, mobility: 1, breathe: 1, supps: 1 };   // every habit but the session and Steps done: only Steps stands between the day and a perfect day

console.log('B the missed case, without the stage');
await athlete('zz_gap', ago(20));
await habits('zz_gap', { [D]: DAY });
const g0 = await stepsFact('zz_gap', D);
await session('zz_gap', 1, D, 75, 6);
const gp = await progress('zz_gap', D), g1 = await stepsFact('zz_gap', D);
ok(g0 === 8000 && gp && gp.p >= 10000, `before the stage: the session's credit takes the day to ${gp && gp.p} (credit ${gp && gp.cr}, goal ${gp && gp.t})`, J({ g0, gp }));
ok(g1 === 8000 && (await perfect('zz_gap', D)) === 0, 'before the stage: the stored Steps fact stays 8,000 and the day is not perfect, though the session completed it (the gap)', J({ g1 }));

console.log('B the missed case, with the stage');
await runSql(db, STAGE, 's175');
await athlete('zz_fix', ago(20));
await habits('zz_fix', { [D]: DAY });
await session('zz_fix', 1, D, 75, 6);
const f1 = await stepsFact('zz_fix', D), fp = await progress('zz_fix', D);
ok(f1 === fp.p && f1 >= 10000, `with the stage: the same session save writes the credited Steps (${f1})`, J({ f1, fp }));
ok((await onTarget('zz_fix', D)) === 1 && (await perfect('zz_fix', D)) === 1, 'with the stage: the day is on target and perfect, from the session save alone');
const xp1 = Number((await q(`select coalesce(sum(xp),0) x from public.career_facts_paid('zz_fix') where day = $1::date and kind in ('day_on_target','perfect_day')`, [D]))[0].x);
ok(xp1 === 60, `with the stage: the day pays 40 + 20 = 60 (${xp1})`);
// the gap athlete's next session save repairs its own open day too
await session('zz_gap', 2, D, 20, 4);
ok((await stepsFact('zz_gap', D)) === (await progress('zz_gap', D)).p && (await perfect('zz_gap', D)) === 1, 'the gap athlete: the next session save on the open day brings its Steps up to date and makes it perfect');

console.log('C an edit, a hidden session and a delete');
await q(`update public.session_history set duration_min = 10 where athlete_id = 'zz_fix' and day = 1 and completed_on = $1::date`, [D]);
const c1 = await stepsFact('zz_fix', D), cp = await progress('zz_fix', D);
ok(c1 === cp.p && c1 < f1, `an edit to 10 minutes: the fact follows the smaller credit (${f1} → ${c1}) on the open day`, J({ c1, cp }));
await q(`update public.session_history set duration_min = 75 where athlete_id = 'zz_fix' and day = 1 and completed_on = $1::date`, [D]);
ok((await stepsFact('zz_fix', D)) === f1, 'edited back to 75: the fact is back');
await q(`update public.session_history set hidden_at = now() where athlete_id = 'zz_fix' and day = 1 and completed_on = $1::date`, [D]);
ok((await stepsFact('zz_fix', D)) === 8000, 'a hidden session: its credit goes, the fact is 8,000 again');
await q(`update public.session_history set hidden_at = null where athlete_id = 'zz_fix' and day = 1 and completed_on = $1::date`, [D]);
ok((await stepsFact('zz_fix', D)) === f1, 'shown again: the credit is back');
const awBefore = (await q(`select count(*)::int n, coalesce(sum(xp),0)::int x from public.career_awards where athlete_id = 'zz_fix'`))[0];
await q(`delete from public.session_history where athlete_id = 'zz_fix' and day = 1 and completed_on = $1::date`, [D]);
ok((await stepsFact('zz_fix', D)) === 8000, 'a deleted session: the fact is 8,000 again');
const awAfter = (await q(`select count(*)::int n, coalesce(sum(xp),0)::int x from public.career_awards where athlete_id = 'zz_fix'`))[0];
ok(J(awAfter) === J(awBefore), 'no award is taken back by the delete', J({ awBefore, awAfter }));
await session('zz_fix', 1, D, 75, 6);
const awAgain = (await q(`select award_id, count(*)::int n from public.career_awards where athlete_id = 'zz_fix' group by 1 having count(*) > 1`));
ok(awAgain.length === 0, 'saved again: no award twice');

console.log('D a Library workout');
await athlete('zz_lib', ago(20));
await habits('zz_lib', { [D]: DAY });
await q(`insert into public.library_sessions (athlete_id, slug, completed_on, duration_min) values ('zz_lib', 'workouts/conditioning/steady-run', $1::date, 60)`, [D]);
const l1 = await stepsFact('zz_lib', D), lp = await progress('zz_lib', D);
ok(lp.cr > 0 && l1 === lp.p, `a Library workout writes the credited Steps on its save (${l1}, credit ${lp.cr})`, J({ l1, lp }));
ok((await onTarget('zz_lib', D)) === (lp.p >= lp.t ? 1 : 0), 'and the day on target follows it');
const libAw = (await q(`select count(*)::int n from public.career_awards where athlete_id = 'zz_lib' and item in ('first_steps')`))[0].n;
ok(libAw === 1, 'the Library trigger evaluated what changed: an award the save earned is minted at once (First Steps)', libAw);
await q(`delete from public.library_sessions where athlete_id = 'zz_lib'`);
ok((await stepsFact('zz_lib', D)) === 8000, 'the Library workout deleted: the fact is 8,000 again');

console.log('E a settled day');
await athlete('zz_old', ago(30));
const OLD = ago(10);
await habits('zz_old', { [OLD]: DAY });
const o0 = await stepsFact('zz_old', OLD);
const xpOld0 = Number((await q(`select coalesce(sum(xp),0) x from public.career_facts_paid('zz_old')`))[0].x);
await session('zz_old', 1, OLD, 75, 6);
ok((await stepsFact('zz_old', OLD)) === o0, `a session saved for a day past the open window leaves its settled Steps as it was (${o0})`);
const xpOld = Number((await q(`select coalesce(sum(xp),0) x from public.career_facts_paid('zz_old') where kind not in ('session_finished','session_finished_early','full_log','checkin_done')`))[0].x);
const xpOldHab = Number((await q(`select coalesce(sum(xp),0) x from public.career_facts_paid('zz_old') where kind not in ('session_finished','session_finished_early','full_log','checkin_done')`))[0].x);
ok((await perfect('zz_old', OLD)) === 0 && xpOldHab <= xpOld0, 'and no perfect day or habit XP appears for it (only the session itself pays)', J({ xpOld0, xpOldHab }));
const dup = await q(`select athlete_id, kind, ref, count(*)::int n from public.career_facts where void_at is null group by 1,2,3 having count(*) > 1`);
ok(dup.length === 0, 'no fact twice anywhere', J(dup));

console.log('E2 a failing habit refresh never stops the Movement calculation');
await athlete('zz_fail', ago(20));
await habits('zz_fail', { [D]: DAY });
const DD = (await q(`select pg_get_functiondef('public.career_derive_days(text)'::regprocedure) d`))[0].d;
await db.exec(DD.replace("begin", "begin if p_athlete = 'zz_fail' then raise exception 'made to fail'; end if;"));   // the habit refresh fails for this athlete only
await session('zz_fail', 1, D, 240, 9);
const sf = (await q(`select count(*)::int n from public.career_facts where athlete_id = 'zz_fail' and kind = 'session_finished' and void_at is null`))[0].n;
const xwf = (await q(`select count(*)::int n from public.career_facts where athlete_id = 'zz_fail' and kind = 'exercise_week' and void_at is null`))[0].n;
const stf = await stepsFact('zz_fail', D);
ok(sf === 1, 'the session itself is saved when the habit refresh fails');
ok(xwf >= 1, 'and the Movement calculation still ran: the Exercise week is written', xwf);
ok(stf === 8000, 'the failed habit refresh changed nothing (its work was undone)', stf);
await db.exec(DD);   // put it back
await q(`select public.career_proof_safe('zz_fail')`);   // the open-day refresh the release runs once
ok((await stepsFact('zz_fail', D)) === (await progress('zz_fail', D)).p, 'the open-day refresh repairs it afterwards');

console.log('F career_compare()');
await athlete('zz_rest', ago(20));
await habits('zz_rest', { [ago(2)]: { steps: 11000, sleep: 8, water: 8, fuel: 3, mobility: 1, breathe: 1, supps: 1 }, [ago(3)]: { strength: 1 } });
const cmp = (await q(`select public.career_compare() as j`))[0].j;
const row = id => cmp.rows.find(r => r.athlete_id === id);
const rr = row('zz_rest');
ok(rr && rr.probe.proof.perfect === rr.probe.facts.perfect && rr.probe.facts.perfect >= 1, 'a rest day with every other habit done: perfect on both sides', J(rr && rr.probe));
ok(rr && rr.ok, 'that athlete\'s row is ok', J(rr));
ok(cmp.rows.every(r => r.ok || r.settled), `every row ok or settled (${cmp.matched} of ${cmp.athletes} matched)`, J(cmp.rows.filter(r => !r.ok)));
ok(cmp.rules_equal === true, 'the rules are equal');
const t0 = Date.now(); for (let i = 0; i < 5; i++) await session('zz_fix', 3 + i, ago(2), 40 + i, 5); const per = (Date.now() - t0) / 5;
ok(per < 4000, `a session save with the refresh: ${Math.round(per)} ms on PGlite (the trigger budget is 8 s)`);

console.log(`\n${pass} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
