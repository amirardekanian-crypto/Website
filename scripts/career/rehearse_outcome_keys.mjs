// stage165 (a cycle goal's verdict is kept for its words AND its key) rehearsed away from the live project.
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_outcome_keys.mjs
//
// Builds a bare database with stubs for is_coach() / current_athlete_id(), applies stage153's table and functions (sections 1 to 3), writes
// verdicts the stage153 way, then applies supabase/stage165_outcome_goal_keys.sql twice (it must be safe to re-run) and checks:
//   1. an old programme (no outcome_goals) keeps every verdict it had, judged/reached counts unchanged;
//   2. a keyed goal is judged, and the verdict holds while the words and key stay;
//   3. the same words with a NEW key (the criterion changed) drop the verdict; the old key brought back restores it;
//   4. new words drop it (as stage153); reordering goals moves no verdict onto another goal;
//   5. undo (p_hit null) removes it; a goal that gains a key later starts unjudged.
// Exit code 1 if anything failed.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let passed = 0, failed = 0;
const ok = (c, what, d) => { if (c) { passed++; console.log('  ok   ' + what); } else { failed++; console.log('  FAIL ' + what + (d ? '\n         ' + d : '')); } };

const db = await openDb();
await runSql(db, `
  do $r$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
  end $r$;
  create table public.programs (athlete_id text primary key, data jsonb);
  create function public.is_coach() returns boolean language sql as $$ select true $$;
  create function public.current_athlete_id() returns text language sql as $$ select 'a1'::text $$;
`, 'stubs');
const s153 = read(path.join(ROOT, 'supabase', 'stage153_outcome_hits.sql'));
const body = s153.slice(s153.indexOf('-- ── 1. The table'), s153.indexOf('-- ── 4.'));
await runSql(db, body, 'stage153 sections 1-3');

const prog = (cycles, cci = 0) => db.query('insert into public.programs values ($1, $2) on conflict (athlete_id) do update set data = excluded.data',
  ['a1', JSON.stringify({ currentCycleIndex: cci, cycles })]);
const hit = async (ci, idx, h) => (await db.query('select public.coach_outcome_hit($1,$2,$3,$4) as r', ['a1', ci, idx, h])).rows[0].r;
const outs = async () => (await db.query("select public.outcomes_of('a1') as r")).rows[0].r;
const cyc = (o, ci = 0) => (o.cycles || []).find(c => c.cycle_index === ci);

// An old programme, judged before stage165.
const OLD = { num: 1, message: { outcomes: ['Four sessions a week', 'A hip thrust loaded for real', 'Clean landings'] } };
await prog([OLD]);
await hit(0, 0, true); await hit(0, 1, false);
const before = JSON.stringify(cyc(await outs()));

const s165 = read(path.join(ROOT, 'supabase', 'stage165_outcome_goal_keys.sql'));
await runSql(db, s165, 'stage165'); await runSql(db, s165, 'stage165 again');

console.log('\n1. an old programme keeps its verdicts');
ok(JSON.stringify(cyc(await outs())) === before, 'outcomes_of() answers exactly as before for an unkeyed programme', before + ' vs ' + JSON.stringify(cyc(await outs())));

console.log('\n2. a keyed goal');
const goals = (keys) => ({ num: 1, message: { outcomes: ['Finish all four plan days', 'Add weight from week 2', 'A starting weight each leg'],
  outcome_goals: keys.map(k => k ? { key: k, type: 'coach' } : null) } });
await prog([goals(['plan-days', 'w2-lifts', null])]);
let c = cyc(await outs());
ok(c.judged === 0, 'new words start unjudged (stage153 rule kept)', JSON.stringify(c));
await hit(0, 1, true); await hit(0, 2, true);
c = cyc(await outs());
ok(c.hit[1] === true && c.hit[2] === true && c.judged === 2, 'a keyed and an unkeyed goal can both be judged', JSON.stringify(c));
const stored = (await db.query("select outcome from public.outcome_hits where idx = 1")).rows[0].outcome;
ok(stored === 'Add weight from week 2\ngoal:w2-lifts', 'the stored signature is words + key', JSON.stringify(stored));

console.log('\n3. the criterion changes, the title stays');
await prog([goals(['plan-days', 'w2-lifts-v2', null])]);
c = cyc(await outs());
ok(c.hit[1] === null && c.hit[2] === true, 'a new key drops that verdict only', JSON.stringify(c));
await prog([goals(['plan-days', 'w2-lifts', null])]);
ok(cyc(await outs()).hit[1] === true, 'the old key brought back finds its verdict again');

console.log('\n4. new words, reordering');
const re = goals(['w2-lifts', 'plan-days', null]);
re.message.outcomes = ['Add weight from week 2', 'Finish all four plan days', 'A starting weight each leg'];
await prog([re]);
c = cyc(await outs());
ok(c.hit[0] === null && c.hit[1] === null, 'swapping two goals moves no verdict onto the other', JSON.stringify(c));
const nw = goals(['plan-days', 'w2-lifts', null]); nw.message.outcomes[1] = 'Add weight from week 3';
await prog([nw]);
ok(cyc(await outs()).hit[1] === null, 'new words with the same key drop the verdict');

console.log('\n5. undo; a key added later');
await prog([goals(['plan-days', 'w2-lifts', null])]);
await hit(0, 1, null);
ok(cyc(await outs()).hit[1] === null, 'undo removes the verdict');
await prog([goals(['plan-days', 'w2-lifts', 'leg-baseline'])]);
ok(cyc(await outs()).hit[2] === null, 'an unkeyed goal that gains a key starts unjudged');
let threw = '';
try { await hit(1, 0, true); } catch (e) { threw = String(e.message); }
ok(/outcomes:future/.test(threw), 'a future cycle is still refused', threw);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
