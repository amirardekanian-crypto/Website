// Stage 168 (move_items(), move_parts() as its day sums, `walk` in move_meta(), `mv`/`walk` in get_five_weeks(), edit_activity()), rehearsed on PGlite. Writes nothing live.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_activity_edit.mjs
//
// ONE database: stand-in + schema snapshot + stage161/162/163 + the rulebook seed (as rehearse_rec_fix.mjs). Three made-up athletes are
// seeded (rows inserted directly, with triggers off) with a programme or none, typed steps, Court Log rows (court kinds, run, cycling, a watch row,
// a gym row on a plan-session day, a gym row on a day with no session, a low-MET Library session), session_finished facts with and without
// minutes. The numbers are captured BEFORE and AFTER supabase/stage168_activity_edit.sql is applied.
// A one engine: move_parts() and move_week() identical row for row, get_five_weeks() identical once the stage's additions are removed, and the additions are right
// B edit_activity()   C grants.   Exit 1 on any failure.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, PHASE1_REV } from './rehearse_lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ymd = d => d.toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };
const SEC = {}; let pass = 0, fail = 0, sec = '?';
const q = async (db, sql, p) => (await db.query(sql, p)).rows;
function ok(c, what, detail) { SEC[sec] ??= [0, 0]; if (c) { pass++; SEC[sec][0]++; console.log('  ok   ' + what); } else { fail++; SEC[sec][1]++; console.log('  FAIL ' + what + (detail ? '\n         ' + detail : '')); } }
const J = x => JSON.stringify(x);
const r1 = x => Math.round(x * 10000) / 10000;   // stage168 sends mv at 4 decimals (full precision until the sums)

const uids = {}; let uidN = 0;
async function as(db, id) {
  if (!uids[id]) { uids[id] = '20000000-0000-4000-8000-' + String(++uidN).padStart(12, '0'); await q(db, `insert into auth.users (id, email) values ($1,$2)`, [uids[id], `a.${id}@x.com`]); await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1,$2,null)`, [uids[id], id]); }
  await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uids[id], role: 'authenticated', email: `a.${id}@x.com` })]);
}
async function err(db, sql, p) { try { await db.query(sql, p); return null; } catch (e) { return String(e.message || e).split('\n')[0]; } }

// ---- the database
const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
{
  const rules = JSON.parse(read(path.join(ROOT, 'supabase/xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [JSON.stringify({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 400)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  if (!seeded) throw new Error('the rulebook did not seed');
  // the phase-1 rulebook (the one the live project was seeded from) has no activity_done or move_week fact: add both (xp 0, the file's other numbers) so B can see the facts
  await q(db, `update public.career_rules set rules = jsonb_set(rules, '{fact}', rules->'fact' || $1::jsonb)`, [J({
    activity_done: { meaning: 'commitment', xp: 0, source: 'server', pays_for: 'nothing' },
    move_week: { meaning: 'commitment', xp: 0, source: 'server', pays_for: 'act', limit: 1, limit_per: 'week', line: 300, mark: 150, per: 4, met_floor: 3, walk_floor: 5000, walk_steps_per_min: 100, walk_cap: 60, walk_met: 4 } })]);
  for (const f of ['stage161_keep_log_ids.sql', 'stage162_keep_record_ids.sql', 'stage163_record_engine.sql']) await runSql(db, read(path.join(ROOT, 'supabase', f)), f);
}
const hasMoveRule = (await q(db, `select public.career_rules_now() #> '{fact,move_week}' is not null as y`))[0].y;
const hasActRule = (await q(db, `select public.career_rules_now() #> '{fact,activity_done}' is not null as y`))[0].y;

// ---- the data (rows go in with triggers off: the stand-in need not run the whole career machine for a capture)
const EXP_OVER = {};      // athlete -> { day -> over }
const TYPED = {};         // athlete -> { day -> steps }
const A_ROWS = {};        // athlete -> [{ id, off }]
async function seed(id, withProgram, off) {
  await q(db, `select set_config('session_replication_role', 'replica', false)`);
  EXP_OVER[id] = {}; TYPED[id] = {}; A_ROWS[id] = [];
  if (withProgram)
    await q(db, `insert into public.programs (athlete_id, data) values ($1,$2::jsonb)`, [id, J({ athlete: { firstName: 'Zed', lastName: id }, currentCycleIndex: 0,
      cycles: [{ num: 1, startDate: ago(20), endDate: ago(-14) }], workouts: { days: [{ id: '1', title: 'Day one' }, { id: '2', title: 'Day two' }, { id: '3', title: 'Day three' }] } })]);
  const act = (o, kind, mins, effort, watch = false) => { const aid = crypto.randomUUID(); A_ROWS[id].push({ id: aid, off: o, kind, mins, effort, watch });
    return q(db, `insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch) values ($1,$2,$3,$4,$5,$6,$7)`, [aid, id, ago(o), kind, mins, effort, watch]); };
  const sess = async (o, planDay, minutes, rpe) => {
    await q(db, `insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1,'session_finished',$2,$3,$4::jsonb,'training')`,
      [id, `s|${planDay}|${ago(o)}|${minutes ?? 'x'}`, ago(o), J(minutes ? { plan_day: planDay, minutes } : { plan_day: planDay })]);
    if (rpe) await q(db, `insert into public.session_history (athlete_id, day, completed_on, status, session_rpe) values ($1,$2,$3,'Complete',$4)`, [id, Number(planDay), ago(o), rpe]);
  };
  const lib = async (o, slug, cat, mins) => {
    await q(db, `insert into public.library_sessions (athlete_id, slug, completed_on, title, category_id, duration_min, minutes) values ($1,$2,$3,$4,$5,$6,$6)`, [id, slug, ago(o), 'Lib ' + slug, cat, mins]);
    await q(db, `insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1,'library_session',$2,$3,$4::jsonb,'training')`, [id, `${slug}|${ago(o)}`, ago(o), J({ slug, minutes: mins })]);
  };
  const steps = {}; const typed = (o, s) => { steps[ago(o)] = { steps: s }; TYPED[id][ago(o)] = s; };
  await sess(18 - off, '1', 55, 8); await act(18 - off, 'gym', 45, 'normal');                    // a gym row on a plan-session day: counts nothing
  await act(16 - off, 'gym', 45, 'normal');                                                       // a gym row on a day with no session: counts
  await sess(15 - off, '2', null, 5);                                                             // a session without minutes (the athlete's usual)
  await act(14 - off, 'tennis', 90, 'hard');
  await act(13 - off, 'run', 40, 'normal'); typed(13 - off, 12000); EXP_OVER[id][ago(13 - off)] = 4000;
  await act(12 - off, 'tennis', 60, 'normal', true); typed(12 - off, 9000); EXP_OVER[id][ago(12 - off)] = 6000;     // a watch row
  await lib(11 - off, 'workouts/conditioning/steady-run', 'conditioning', 30); typed(11 - off, 11000); EXP_OVER[id][ago(11 - off)] = 3000;
  await act(10 - off, 'cycling', 60, 'easy'); await lib(10 - off, 'workouts/breath/box', 'breath', 10);   // breath: met 1, counts nothing
  await act(9 - off, 'padel', 75, 'normal');
  await act(8 - off, 'other', 30, 'easy');
  await sess(6 - off, '3', 70, null); await act(6 - off, 'match', 60, 'hard');
  typed(3 - off, 5000); EXP_OVER[id][ago(3 - off)] = 0;
  await act(1, 'tennis', 50, 'easy');
  await sess(0, '1', 40, null); typed(0, 15000); EXP_OVER[id][ago(0)] = 0;
  await q(db, `insert into public.athlete_progress (athlete_id, data) values ($1,$2::jsonb)`, [id, J({ [id + '_hab_log']: J(steps) })]);
  await q(db, `select set_config('session_replication_role', 'origin', false)`);
}
await seed('zz_ae1', true, 0);       // in a cycle
await seed('zz_ae2', false, 0);      // outside a cycle: the 5 weeks ending with this one
await seed('zz_ae3', true, 3);

const ATH = ['zz_ae1', 'zz_ae2', 'zz_ae3'];
async function capture() {
  const out = {};
  for (const a of ATH) {
    const wins = await q(db, `select week, to_char(wfrom,'YYYY-MM-DD') as wfrom, to_char(wto,'YYYY-MM-DD') as wto, plan, cycle_num from public.five_week_windows($1) order by week`, [a]);
    const o = { wins, parts: [], weeks: [], five: null };
    for (const w of wins) {
      o.parts.push(await q(db, `select to_char(day,'YYYY-MM-DD') as day, plan::float, lib::float, court::float, other::float, walk::float from public.move_parts($1,$2,$3) order by day`, [a, w.wfrom, w.wto]));
      o.weeks.push((await q(db, `select public.move_week($1,$2,$3) as j`, [a, w.wfrom, w.wto]))[0].j);
    }
    await as(db, a);
    o.five = (await q(db, `select public.get_five_weeks($1) as j`, [a]))[0].j;
    out[a] = o;
  }
  return out;
}
sec = 'setup';
const BEFORE = await capture();
for (const a of ATH) ok(BEFORE[a].wins.length === 5, `${a}: five_week_windows gives 5 weeks`, J(BEFORE[a].wins.map(w => w.wfrom)));
for (const a of ATH) ok(BEFORE[a].five && BEFORE[a].five.weeks.length === 5 && BEFORE[a].five.weeks.some(w => w.days.length), `${a}: get_five_weeks has weeks and day entries (before)`);
for (const a of ATH) ok(BEFORE[a].parts.flat().length > 5, `${a}: move_parts has day rows (before)`, String(BEFORE[a].parts.flat().length));
ok(BEFORE.zz_ae1.parts.flat().some(r => r.walk > 0) && BEFORE.zz_ae1.parts.flat().some(r => r.lib > 0) && BEFORE.zz_ae1.parts.flat().some(r => r.plan > 0) && BEFORE.zz_ae1.parts.flat().some(r => r.court > 0) && BEFORE.zz_ae1.parts.flat().some(r => r.other > 0), 'zz_ae1: every column of move_parts is exercised');

// ---- the stage
sec = 'stage';
let applied = true;
try { await runSql(db, read(path.join(ROOT, 'supabase/stage168_activity_edit.sql')), 'stage168'); ok(true, 'stage168 applies on the snapshot (md5 guards pass)'); }
catch (e) { applied = false; ok(false, 'stage168 applies on the snapshot', e.message); }
if (!applied) { console.log(`\n${pass} ok, ${fail} FAIL (stage did not apply; nothing else was run)`); process.exit(1); }
{
  const again = await err(db, 'select 1'); void again;
  let twice = null; try { await runSql(db, read(path.join(ROOT, 'supabase/stage168_activity_edit.sql')), 'stage168 again'); } catch (e) { twice = e.message; }
  ok(twice !== null && /not the text this file was written from/.test(twice), 'the md5 guard refuses a second run (the live text is now the new text)', String(twice));
}
const AFTER = await capture();

// ---- A
sec = 'A one engine';
const strip = five => { const c = JSON.parse(J(five)); if (c.move) { delete c.move.walk; delete c.move.est; } for (const w of c.weeks) { delete w.walk; for (const d of w.days) delete d.mv; } return c; };
for (const a of ATH) {
  ok(J(BEFORE[a].parts) === J(AFTER[a].parts), `${a}: move_parts identical, every window, row for row`, J(AFTER[a].parts).slice(0, 300));
  ok(J(BEFORE[a].weeks) === J(AFTER[a].weeks), `${a}: move_week identical, every window`);
  { const x = J(strip(BEFORE[a].five)), y = J(strip(AFTER[a].five)); let i = 0; while (i < x.length && x[i] === y[i]) i++;
    ok(x === y, `${a}: get_five_weeks identical once mv, week.walk, move.walk and move.est are removed`, `at ${i}: before ...${x.slice(Math.max(0, i - 80), i + 120)} | after ...${y.slice(Math.max(0, i - 80), i + 120)}`); }
  ok(J(BEFORE[a].wins) === J(AFTER[a].wins), `${a}: windows unchanged`);
  ok(BEFORE[a].five.weeks.every(w => w.days.every(d => !('mv' in d))) && BEFORE[a].five.move.walk === undefined && BEFORE[a].five.move.est === undefined, `${a}: the old output had no mv / walk (the comparison is meaningful)`);
}
ok(AFTER.zz_ae1.five.move.walk && AFTER.zz_ae1.five.move.walk.floor === 5000 && AFTER.zz_ae1.five.move.walk.spm === 100 && AFTER.zz_ae1.five.move.walk.cap === 60, 'move_meta().walk is { floor 5000, spm 100, cap 60 }', J(AFTER.zz_ae1.five.move));
const met = {};
for (const r of await q(db, `select k, e, public.activity_met(k,e)::float as m from unnest(array['tennis','match','padel','run','cycling','other','gym']) k, unnest(array['easy','normal','hard']) e`)) met[r.k + '|' + r.e] = r.m;
for (const a of ATH) {
  const five = AFTER[a].five, rows = A_ROWS[a], today = ago(0);
  const parts = new Map(AFTER[a].parts.flat().map(r => [r.day, r]));
  const planDays = new Set((await q(db, `select to_char(day,'YYYY-MM-DD') as d from public.career_facts where athlete_id=$1 and kind='session_finished'`, [a])).map(r => r.d));
  // each activity entry
  let nAct = 0, badAct = [];
  for (const w of five.weeks) for (const d of w.days) {
    if (!d.id) continue; nAct++;
    const row = rows.find(r => r.id === d.id); if (!row) { badAct.push('unknown ' + d.id); continue; }
    const m = met[row.kind + '|' + row.effort];
    const want = row.kind === 'gym' && planDays.has(d.day) ? 0 : (m >= 3 ? r1(row.mins * m / 4) : 0);
    if (Math.abs((d.mv ?? -1) - want) > 1e-9) badAct.push(`${row.kind} ${d.day}: mv ${d.mv}, want ${want}`);
  }
  ok(nAct === rows.length && badAct.length === 0, `${a}: every activity entry's mv = minutes x met / 4 (0 under met 3, 0 for a gym row on a plan-session day) [${nAct} rows]`, badAct.join('; '));
  ok(rows.some(r => r.kind === 'gym' && planDays.has(ago(r.off))) , `${a}: the gym-on-a-plan-day row is in the data`);
  // the day sums
  const byDay = {}; const cnt = {};
  for (const w of five.weeks) {
    for (const d of w.days) { byDay[d.day] = (byDay[d.day] || 0) + (d.mv ?? 0); cnt[d.day] = (cnt[d.day] || 0) + 1; }
    for (const k of w.walk) { byDay[k.day] = (byDay[k.day] || 0) + k.mv; cnt[k.day] = (cnt[k.day] || 0) + 1; }
  }
  const bad = [];
  for (const day of new Set([...parts.keys(), ...Object.keys(byDay)])) {
    const p = parts.get(day), tot = p ? p.plan + p.lib + p.court + p.other + p.walk : 0, got = byDay[day] || 0;
    if (Math.abs(tot - got) > 0.0001 * ((cnt[day] || 0) + 1)) bad.push(`${day}: parts ${tot.toFixed(2)} vs entries ${got.toFixed(2)}`);
  }
  ok(bad.length === 0, `${a}: per day, the entries' mv plus the walk's mv equal move_parts' total (to 4 decimals)`, bad.join('; '));
  // reconciliation: each week's category totals, summed from the items at full precision and rounded once, are move_week()'s own numbers
  const badWk = [];
  for (const w of five.weeks) {
    const s = { plan: 0, lib: 0, court: 0, other: 0, walk: 0 };
    for (const d of w.days) s[d.k === 'library' ? 'lib' : d.k] += d.mv ?? 0;
    for (const k of w.walk) s.walk += k.mv;
    for (const c of Object.keys(s)) if (Math.round(s[c]) !== Number(w.move[c])) badWk.push(`W${w.w} ${c}: items ${s[c].toFixed(4)} vs move_week ${w.move[c]}`);
  }
  ok(badWk.length === 0, `${a}: every week's category totals from the items, rounded once, equal move_week()`, badWk.join('; '));
  // walking
  const walks = five.weeks.flatMap(w => w.walk);
  const typed = TYPED[a];
  const wrongSteps = Object.entries(typed).filter(([day, s]) => { const e = walks.find(k => k.day === day); return !e || e.steps !== s; });
  ok(wrongSteps.length === 0 && walks.length === Object.keys(typed).length, `${a}: a walk entry for every typed day, its steps = the typed steps`, J(wrongSteps) + ' ' + walks.length);
  const wrongOver = walks.filter(k => k.over !== (EXP_OVER[a][k.day] ?? 0));
  ok(wrongOver.length === 0, `${a}: walk over = (run + watch minutes) x 100 (the run, watch and steady-run days)`, J(wrongOver) + ' want ' + J(EXP_OVER[a]));
  const wmv = walks.filter(k => { const want = Math.min(60, Math.max(0, Math.floor((k.steps - k.over - 5000) / 100))); return Math.abs(k.mv - r1(want)) > 1e-9; });
  ok(wmv.length === 0, `${a}: walk mv = capped minutes over the floor (met 4 / 4)`, J(wmv));
  ok(walks.filter(k => k.over > 0).length === 3 || a === 'zz_ae3' && walks.filter(k => k.over > 0).length === 3, `${a}: three walking days carry steps taken off`, J(walks));
}

// ---- B
sec = 'B edit_activity';
const X = 'zz_be_x', Y = 'zz_be_y';
await as(db, X); await as(db, Y);
await as(db, X);
const id1 = crypto.randomUUID();
const lg = (await q(db, `select public.log_activity($1,$2,current_date,'tennis',60,'normal',false) as j`, [X, id1]))[0].j;
ok(lg.id === id1, 'log_activity wrote the tennis row (told = ' + lg.told + ')');
let post = (await q(db, `select count(*)::int n from public.crew_posts where athlete_id=$1 and client_key=$2`, [X, id1]))[0].n;
if (!post) {   // the stand-in has no crew: put the post the crew would have had, so the quiet correction can be checked
  const e = await err(db, `insert into public.crew_posts (athlete_id, kind, body, session, client_key) values ($1,'post','',$2::jsonb,$3)`, [X, J({ act: 'tennis', mins: 60 }), id1]);
  post = (await q(db, `select count(*)::int n from public.crew_posts where athlete_id=$1 and client_key=$2`, [X, id1]))[0].n;
  ok(post === 1, 'a crew post for the activity is in place (inserted by hand: the crew did not tell it)', e || '');
}
const before = (await q(db, `select * from public.activity_log where id=$1`, [id1]))[0];
const postsBefore = (await q(db, `select count(*)::int n from public.crew_posts where athlete_id=$1`, [X]))[0].n;
const ed = (await q(db, `select public.edit_activity($1,$2,90,'hard',true) as j`, [X, id1]))[0].j;
const after = (await q(db, `select * from public.activity_log where id=$1`, [id1]))[0];
ok(after.id === before.id && after.kind === before.kind && ymd(new Date(after.day)) === ymd(new Date(before.day)) && +new Date(after.created_at) === +new Date(before.created_at), 'the row keeps its id, kind, day and created_at');
ok(after.minutes === 90 && after.effort === 'hard' && after.watch === true, 'minutes, effort and watch changed', J(after));
ok(ed.minutes === 90 && ed.effort === 'hard' && ed.watch === true && ed.id === id1, 'edit_activity returns the new row', J(ed));
if (hasActRule) {
  const f = await q(db, `select value from public.career_facts where athlete_id=$1 and kind='activity_done' and ref=$2 and void_at is null`, [X, 'act|' + id1]);
  ok(f.length === 1 && f[0].value.mins === 90 && f[0].value.effort === 'hard', "exactly one activity_done fact 'act|<id>', showing the new minutes", J(f));
} else ok(true, 'activity_done is not in the seeded rulebook: fact check skipped (SKIPPED)');
ok((await q(db, `select count(*)::int n from public.crew_posts where athlete_id=$1`, [X]))[0].n === postsBefore, 'the crew_posts count is unchanged by the edit');
const mins = (await q(db, `select session->>'mins' as m from public.crew_posts where athlete_id=$1 and client_key=$2`, [X, id1]))[0];
ok(mins && mins.m === '90', "the post's session mins is the new minutes", J(mins));
const snap = J(await q(db, `select * from public.activity_log where athlete_id=$1 order by id`, [X])) + J(await q(db, `select kind, ref, value, void_at, updated_at from public.career_facts where athlete_id=$1 order by kind, ref`, [X])) + J(await q(db, `select id, session from public.crew_posts where athlete_id=$1`, [X]));
await q(db, `select public.edit_activity($1,$2,90,'hard',true)`, [X, id1]);
ok(J(await q(db, `select * from public.activity_log where athlete_id=$1 order by id`, [X])) + J(await q(db, `select kind, ref, value, void_at, updated_at from public.career_facts where athlete_id=$1 order by kind, ref`, [X])) + J(await q(db, `select id, session from public.crew_posts where athlete_id=$1`, [X])) === snap, 'a second identical edit changes nothing (row, facts, posts)');
await as(db, Y);
ok((await err(db, `select public.edit_activity($1,$2,30,'easy',false)`, [Y, id1])) === 'not your athlete record', "athlete Y asking for their own id on X's row: 'not your athlete record'");
ok((await err(db, `select public.edit_activity($1,$2,30,'easy',false)`, [X, id1])) === 'not your athlete record', "athlete Y naming X: 'not your athlete record'");
await as(db, X);
const old = crypto.randomUUID();
await q(db, `insert into public.activity_log (id, athlete_id, day, kind, minutes, effort) values ($1,$2,current_date - 4,'tennis',60,'normal')`, [old, X]);
ok((await err(db, `select public.edit_activity($1,$2,70,'normal',false)`, [X, old])) === 'activity:day', "a row from 4 days ago: 'activity:day'");
for (const m of [4, 601]) ok((await err(db, `select public.edit_activity($1,$2,$3,'normal',false)`, [X, id1, m])) === 'activity:minutes', `minutes ${m}: 'activity:minutes'`);
ok((await err(db, `select public.edit_activity($1,$2,60,'brutal',false)`, [X, id1])) === 'activity:effort', "bad effort: 'activity:effort'");
ok((await err(db, `select public.edit_activity($1,$2,60,null,false)`, [X, id1])) === 'activity:effort', "null effort: 'activity:effort'");
ok((await err(db, `select public.edit_activity($1,$2,60,'easy',false)`, [X, crypto.randomUUID()])) === 'activity:gone', "unknown id: 'activity:gone'");
ok((await err(db, `select public.edit_activity($1,null,60,'easy',false)`, [X])) === 'activity:no_id', "null id: 'activity:no_id'");
ok((await q(db, `select minutes from public.activity_log where id=$1`, [id1]))[0].minutes === 90, 'the refused edits changed nothing');
// the move_week fact: an edit that drops a week from >= 300 to < 300 behaves like deleting the row would
if (hasMoveRule && hasActRule) {
  const mk = async id => { await as(db, id); const a = crypto.randomUUID(), b = crypto.randomUUID();
    await q(db, `select public.log_activity($1,$2,current_date,'tennis',120,'hard',false)`, [id, a]);   // 8.0 x 120 / 4 = 240
    await q(db, `select public.log_activity($1,$2,current_date,'tennis',60,'normal',false)`, [id, b]);   // 6.8 x 60 / 4 = 102
    return b; };
  const mw = async id => (await q(db, `select ref, void_at is not null as voided from public.career_facts where athlete_id=$1 and kind='move_week' order by ref`, [id]));
  const e1 = 'zz_be_e', d1 = 'zz_be_d';
  const be = await mk(e1), bd = await mk(d1);
  const live = rows => rows.filter(r => !r.voided).length;
  const m1 = await mw(e1), m2 = await mw(d1);
  ok(live(m1) === 1 && live(m2) === 1, 'both athletes reach the line (342 >= 300): one live move_week fact each', J([m1, m2]));
  await as(db, e1); await q(db, `select public.edit_activity($1,$2,30,'normal',false)`, [e1, be]);       // 240 + 51 = 291
  await q(db, `delete from public.activity_log where id=$1`, [bd]);                                          // 240
  const n1 = await mw(e1), n2 = await mw(d1);
  ok(J(n1) === J(n2) && live(n1) === 0, 'editing below the line leaves the same move_week facts as deleting the row would (none live)', J([n1, n2]));
  const t1 = (await q(db, `select public.move_week($1, date_trunc('week', current_date)::date, (date_trunc('week', current_date) + interval '6 day')::date) ->> 'total' as t`, [e1]))[0].t;
  ok(Number(t1) === 291, 'its move_week total after the edit is 291', t1);
} else ok(true, `move_week / activity_done rules not seeded (move_week ${hasMoveRule}, activity_done ${hasActRule}): the week-line comparison is SKIPPED`);

// ---- C
sec = 'C grants';
const g = async (fn) => (await q(db, `select has_function_privilege('authenticated', $1, 'execute') as a, has_function_privilege('anon', $1, 'execute') as n, has_function_privilege('service_role', $1, 'execute') as s`, [fn]))[0];
let gr = await g('public.edit_activity(text,uuid,integer,text,boolean)');
ok(gr.a && gr.s && !gr.n, 'edit_activity: authenticated and service_role can execute, anon cannot', J(gr));
gr = await g('public.move_items(text,date,date)');
ok(!gr.a && !gr.n && gr.s, 'move_items: authenticated and anon cannot execute, service_role can', J(gr));
gr = await g('public.get_five_weeks(text)');
ok(gr.a, 'get_five_weeks is still executable by authenticated (the stage did not strip its grants)', J(gr));

console.log('\n' + Object.entries(SEC).map(([k, [p, f]]) => `${k}: ${p} ok${f ? ', ' + f + ' FAIL' : ''}`).join('\n'));
console.log(`\n${pass} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
