-- stage151: two trust fixes in Career Mode (2026-12-07; Amir on the roadmap's trust bugs: "go with your picks")
--
-- 1. A PERFECT DAY IS EVERY HABIT BUT THE SESSION, from 2026-12-08 on.
--    career_habit_days() called a day perfect only when every habit on its list was done, the session ('strength') included,
--    so a rest day the coach wrote could never be perfect, and THREE / SEVEN / TEN PERFECT DAYS and CLEAN SWEEP I-III asked an
--    athlete to train every day: the very thing HEAVY METAL was capped at two rungs to stop (rulebook version 10). The session
--    pays its own XP (session_finished); the perfect day now asks for every OTHER habit on the day's list. A day whose list
--    holds only the session is never perfect (nothing left to do).
--    ⚠️ D20, forward only, Amir's call: a day before career_perfect_skip_from() keeps the old rule, so no perfect_day fact,
--    award or XP from before it moves. The day is the day AFTER this stage was applied, so the go-live itself moves nobody.
--    The phone's copy is isPerfect() in assets/js/habits-core.js (PERFECT_SKIPS_SESSION_FROM, the same day);
--    scripts/check_xp_rules.py holds the two days equal.
--    This is how a fact is worked out, not a price, so it is SQL and not a seed (the seed refuses that kind of change).
--
-- 2. AN ASSISTED LIFT EARNS NO WIN AND NO LIFT GAIN.
--    Machine Assisted Pull-Up and Band-Assisted Pull-Up log HELP as their weight: more help is easier. career_cycle_wins()
--    (effort_win, 200 XP, Moving Up) and career_lift_gains() (lift_gain, Double Up: pull-vertical with the strength tag is a
--    main lift) read more help at the same reps as a heavier lift. Both now leave an assisted lift out, the way program.html's
--    cycleWins() does (the This cycle card) and its records do (recordsItself()): career_assisted() reads the name, as the
--    phone's assistedLift() does. Checked before writing: no effort_win or lift_gain fact names an assisted lift, so nothing
--    already minted changes.
--
-- Each live function is patched in place by replacing one exact piece of its text; a function that has moved since
-- 2026-12-07 makes the stage raise instead of guessing (stage94's way). The md5s are of pg_get_functiondef() that day.
--
-- The way back: run the three replacements the other way round (the old text is in each block), then drop the two new
-- functions. Nothing else reads them.

create or replace function public.career_perfect_skip_from()
returns date
language sql
immutable
set search_path to 'public'
as $function$ select date '2026-12-08' $function$;
revoke all on function public.career_perfect_skip_from() from public, anon, authenticated, service_role;
grant execute on function public.career_perfect_skip_from() to service_role;

create or replace function public.career_assisted(p_name text)
returns boolean
language sql
immutable
set search_path to 'public'
as $function$ select coalesce(p_name ~* '\massist', false) $function$;
revoke all on function public.career_assisted(p_name text) from public, anon, authenticated, service_role;
grant execute on function public.career_assisted(p_name text) to service_role;

do $stage$
declare
  v_def text; v_new text;
begin
  -- 1. career_habit_days(): count the day's habits without the session too, and judge a day from career_perfect_skip_from() on by those.
  v_def := pg_get_functiondef('public.career_habit_days(text)'::regprocedure);
  if md5(v_def) <> '6101f05df9ed91abbd2f4839fdad8e69' then
    raise exception 'stage151: career_habit_days() has changed since 2026-12-07 (md5 %); re-read it before patching', md5(v_def);
  end if;
  v_new := replace(v_def,
$old$           count(dv.hid)::int as nlive,
$old$,
$new$           count(dv.hid)::int as nlive,
           count(dv.hid) filter (
             where dv.hid <> 'strength'
               and jsonb_typeof(dl.vals -> dv.hid) = 'number'
               and (dl.vals ->> dv.hid)::numeric >= dv.tgt)::int as ndone_x,
           count(dv.hid) filter (where dv.hid <> 'strength')::int as nlive_x,
$new$);
  if v_new = v_def then raise exception 'stage151: career_habit_days(): the nlive line was not found'; end if;
  v_def := v_new;
  v_new := replace(v_def,
$old$(p.nlive > 0 and p.ndone >= p.nlive)$old$,
$new$(case when p.d >= public.career_perfect_skip_from()
               then p.nlive_x > 0 and p.ndone_x >= p.nlive_x       -- stage151: every habit but the session
               else p.nlive > 0 and p.ndone >= p.nlive end)        -- before it, every habit on the list (D20)$new$);
  if v_new = v_def then raise exception 'stage151: career_habit_days(): the perfect column was not found'; end if;
  execute v_new;

  -- 2a. career_cycle_wins(): an assisted lift is no win.
  v_def := pg_get_functiondef('public.career_cycle_wins(text,date,date,text[],jsonb)'::regprocedure);
  if md5(v_def) <> 'd464aeba889e6c0746e2cb114b491379' then
    raise exception 'stage151: career_cycle_wins() has changed since 2026-12-07 (md5 %); re-read it before patching', md5(v_def);
  end if;
  v_new := replace(v_def,
$old$where e0.lift <> ''$old$,
$new$where e0.lift <> '' and not public.career_assisted(e0.name)$new$);
  if v_new = v_def then raise exception 'stage151: career_cycle_wins(): the where clause was not found'; end if;
  execute v_new;

  -- 2b. career_lift_gains(): an assisted lift has no gain.
  v_def := pg_get_functiondef('public.career_lift_gains(text)'::regprocedure);
  if md5(v_def) <> '33e83e9070a1338e4a75cd9d0aaefd2d' then
    raise exception 'stage151: career_lift_gains() has changed since 2026-12-07 (md5 %); re-read it before patching', md5(v_def);
  end if;
  v_new := replace(v_def,
$old$where es.lift <> '' order by es.lift, es.d, es.plan_day, es.ord$old$,
$new$where es.lift <> '' and not public.career_assisted(es.name) order by es.lift, es.d, es.plan_day, es.ord$new$);
  if v_new = v_def then raise exception 'stage151: career_lift_gains(): the where clause was not found'; end if;
  execute v_new;
end
$stage$;
