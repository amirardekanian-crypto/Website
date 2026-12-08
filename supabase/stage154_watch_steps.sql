-- stage154_watch_steps.sql — An activity your watch already counted adds no steps (2026-12-08)
--
-- Amir, 2026-12-08, after the habits "what counts" report named it: "fix the watch double count too".
--
-- The double count: an athlete who wears a watch (or carries the phone) on court types the watch's whole day into Steps, court
-- steps included, and then logs the hour on Add activity, which adds round(minutes x MET / 3.5) x 100 steps again (stage121).
-- The same hour was also counted twice in Move minutes: once as walking (typed steps over 5,000) and once as court time.
--
-- The fix, forward only (D20: a row saved before this stage has watch = false and keeps every step it paid):
--   1. activity_log gains `watch` (boolean, default false): "my phone or watch already counted these steps".
--   2. log_activity() takes p_watch (default false, so a phone on the old app still saves; the old six-argument function is dropped
--      and the new one answers the same named call).
--   3. move_steps_credit() leaves a watch row out, so hab_log_credited(), move_week() and every step total follow (one place).
--   4. move_parts(): a watch row's minutes come off the walking steps, 100 a minute, the rule a run already had (stage127), so the
--      hour is court time once, not court time plus walking.
--   5. get_five_weeks() sends `watch` on each activity (the day's rows and `acts`), so the phone's copy of the credit
--      (moveCreditOf() in program.html, moveCreditOfC() in coach.html, held equal by scripts/check_twins.js) leaves it out too.
--
-- get_five_weeks() and move_parts() are long; they are patched in place from their live text (pg_get_functiondef), each change
-- found exactly once or nothing is changed. No new table (activity_log is already in BACKUP_TABLES, the snapshot and
-- coach_erase_person()). Safe to re-run.

do $stage154_guard$
begin
  if to_regclass('public.activity_log') is null or to_regprocedure('public.move_steps_credit(text)') is null
     or to_regprocedure('public.get_five_weeks(text)') is null or to_regprocedure('public.move_parts(text,date,date)') is null
     or to_regprocedure('public.activity_tell(public.activity_log)') is null then
    raise exception 'stage154: stage121, stage126 or stage127 is missing. Nothing was changed.';
  end if;
end $stage154_guard$;

-- 1. The column
alter table public.activity_log add column if not exists watch boolean not null default false;

-- 2. log_activity(): the same checks, plus p_watch
drop function if exists public.log_activity(text, uuid, date, text, integer, text);
create or replace function public.log_activity(p_athlete_id text, p_id uuid, p_day date, p_kind text, p_minutes integer, p_effort text,
                                               p_watch boolean default false)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_row public.activity_log;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;
  if p_id is null then raise exception 'activity:no_id'; end if;
  if p_day is null or p_day < current_date - 3 or p_day > current_date + 1 then raise exception 'activity:day'; end if;
  if p_kind is null or not (p_kind = any (public.activity_kinds())) then raise exception 'activity:kind'; end if;   -- stage119: the list
  if p_minutes is null or p_minutes < 5 or p_minutes > 600 then raise exception 'activity:minutes'; end if;
  if p_effort is null or p_effort not in ('easy', 'normal', 'hard') then raise exception 'activity:effort'; end if;
  select * into v_row from public.activity_log where id = p_id;
  if found then
    if v_row.athlete_id is distinct from p_athlete_id then raise exception 'not your athlete record'; end if;
    return to_jsonb(v_row) || jsonb_build_object('told', public.activity_tell(v_row));   -- a retry of a write that already landed (stage126: told)
  end if;
  if (select count(*) from public.activity_log where athlete_id = p_athlete_id and day = p_day) >= 8 then
    raise exception 'activity:full';
  end if;
  insert into public.activity_log (id, athlete_id, day, kind, minutes, effort, watch)
  values (p_id, p_athlete_id, p_day, p_kind, p_minutes, p_effort, coalesce(p_watch, false))   -- stage154: steps the watch already counted
  returning * into v_row;
  return to_jsonb(v_row) || jsonb_build_object('told', public.activity_tell(v_row));   -- stage126: told to the crew as it is saved
end
$function$;
revoke all on function public.log_activity(text, uuid, date, text, integer, text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.log_activity(text, uuid, date, text, integer, text, boolean) to authenticated, service_role;

-- 3. move_steps_credit(): a row the watch already counted adds nothing
create or replace function public.move_steps_credit(p_athlete text)
 returns table(day date, steps integer, raw integer)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with tgt as (
    select coalesce(public.career_num(public.career_rules_now() #> '{habits,targets,steps}'), 10000) as t
  ),
  per as (
    select a.day,
           sum(round(a.minutes * coalesce(public.activity_met(a.kind, a.effort), 0) / 3.5) * 100)::integer as raw
      from public.activity_log a
     where a.athlete_id = p_athlete and a.day >= public.move_credit_from()
       and not a.watch   -- stage154: the steps are already in what they typed
     group by a.day
  )
  select per.day, least(per.raw, round(tgt.t * public.move_cap_on(per.day))::integer), per.raw
    from per, tgt
   where per.raw > 0
$function$;
revoke all on function public.move_steps_credit(text) from public, anon, authenticated, service_role;
grant execute on function public.move_steps_credit(text) to service_role;

-- 4 and 5. move_parts() and get_five_weeks(), patched in place
do $stage154_patch$
declare
  v_def text; v_new text;
  v_pairs text[][];
  i int;
  function_name text;
begin
  foreach function_name in array array['public.move_parts(text,date,date)', 'public.get_five_weeks(text)'] loop
    v_def := pg_get_functiondef(function_name::regprocedure);
    if position('stage154' in v_def) > 0 then continue; end if;   -- already patched (a re-run)
    if function_name like 'public.move_parts%' then
      v_pairs := array[
        array['coalesce(public.activity_met(a.kind, a.effort), 0) as met, a.kind' || chr(10),
              'coalesce(public.activity_met(a.kind, a.effort), 0) as met, a.kind, a.watch   /* stage154 */' || chr(10)],
        array['select al.day, al.mins from al where al.kind = ''run''' || chr(10),
              'select al.day, al.mins from al where al.kind = ''run'' or al.watch   /* stage154: steps the watch already counted */' || chr(10)]];
    else
      v_pairs := array[
        array['''mins'', a.minutes, ''effort'', a.effort, ''id'', a.id) as j',
              '''mins'', a.minutes, ''effort'', a.effort, ''id'', a.id, ''watch'', a.watch) as j   /* stage154 */'],
        array['''acts'', coalesce((select jsonb_agg(jsonb_build_object(''day'', a.day, ''kind'', a.kind, ''mins'', a.minutes, ''effort'', a.effort, ''id'', a.id,',
              '''acts'', coalesce((select jsonb_agg(jsonb_build_object(''day'', a.day, ''kind'', a.kind, ''mins'', a.minutes, ''effort'', a.effort, ''id'', a.id, ''watch'', a.watch,']];
    end if;
    v_new := v_def;
    for i in 1 .. array_length(v_pairs, 1) loop
      if (length(v_new) - length(replace(v_new, v_pairs[i][1], ''))) / length(v_pairs[i][1]) <> 1 then
        raise exception 'stage154: % no longer reads as expected (change %). Nothing was changed.', function_name, i;
      end if;
      v_new := replace(v_new, v_pairs[i][1], v_pairs[i][2]);
    end loop;
    execute v_new;
  end loop;
end $stage154_patch$;

notify pgrst, 'reload schema';
