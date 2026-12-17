-- stage172_steps_history.sql — the Steps history the app needs for records and comparisons (2026-12-17). APPLIED to the live project 2026-12-17 (Amir: "go live"); it creates one function and replaces nothing, so there was nothing to back up (rollback: drop function public.get_steps_history(text)). READ ONLY: no table, no column,
-- no award, no XP, no rule changes. Stage 171 is reserved for the exercise-records work.
--
-- Why one function. The phone already holds every RECORDED step the athlete ever typed (the habit log, `<id>_hab_log`: day → steps; it is never pruned and
-- never carries a credit), so the volume records, averages and trends need nothing from the server. What the phone cannot work out for itself is the DAY'S
-- VERDICT, "was the goal reached that day", over a long history: that day's goal can have been the athlete's own number (steps_targets), and before
-- 2026-12-17 the day also took the Court Log credit (the activity_log, which the phone reads for five weeks only) and from the switch-over the movement
-- credit. hab_log_credited() is the one place that already scores a day with every rule in force on that day, so this function READS it, it does not
-- repeat it. A day is a goal day when its scored Steps reach the global target (what career_observe_proof()'s habit_done facts and the streak
-- achievements already do: the scorers scale a personal number to everyone's).
--
--   {
--     "v": 1,
--     "g": 10000,                      the global target (what a scored day is compared with)
--     "gfrom": "2026-10-26" | null,    the first day the GLOBAL goal is VERIFIED as this number: the start of the earliest rulebook version after the last one
--                                      that had a different Steps target (career_rules). The app counts goal days only from here and never assumes an earlier
--                                      goal; null (no rulebook rows) means no goal day is counted at all
--     "from": "2026-12-17",            movement_from(): from this day Steps is outside steps + capped credit; before it, the older rule
--     "coach": "2026-10-06" | null,    the first programme session Amir coached (session_finished / session_finished_early facts): the start of coaching
--     "weeks": [["2026-11-02","2026-11-08"], ...],   every FINISHED full training week of every cycle on the roadmap (career_weeks(), the weeks_held weeks)
--     "days": [["2026-12-01", 12400, 12400, 10000], ...]   [day, recorded (null = none typed), scored, that day's own goal]
--   }
--
-- recorded = exactly what the athlete typed (null when they typed nothing that day: a missing day, never a zero). scored = Steps as the scorers read it
-- (recorded plus the credit, scaled to the global target; null when the day has neither). goal = steps_target_on(): the athlete's own number in force that
-- day, which a new number never rewrites (D20). Only the athlete themself, or the coach, can read it (the same check as get_steps_targets()).
-- Safe to re-run.

do $stage172_guard$
begin
  if to_regprocedure('public.hab_log_credited(text,jsonb)') is null or to_regprocedure('public.steps_target_on(text,date)') is null
     or to_regprocedure('public.steps_global_target()') is null or to_regprocedure('public.career_weeks(text)') is null
     or to_regprocedure('public.hab_log_of(jsonb,text)') is null or to_regprocedure('public.movement_from()') is null then
    raise exception 'stage172: stage125 / stage169 (Your Number, Steps and movement) or Career Mode is missing. Nothing was changed.';
  end if;
end $stage172_guard$;

create or replace function public.get_steps_history(p_athlete_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_raw jsonb; v_sc jsonb; v_days jsonb; v_weeks jsonb; v_coach date; v_gfrom date;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;
  select public.hab_log_of(ap.data, ap.athlete_id) into v_raw from public.athlete_progress ap where ap.athlete_id = p_athlete_id;
  if jsonb_typeof(v_raw) is distinct from 'object' then v_raw := '{}'::jsonb; end if;
  v_sc := public.hab_log_credited(p_athlete_id, v_raw);   -- the log as every scorer reads it; it starts from v_raw, so it holds every day v_raw does
  if jsonb_typeof(v_sc) is distinct from 'object' then v_sc := v_raw; end if;

  select coalesce(jsonb_agg(jsonb_build_array(d.day, d.rec, d.sc, d.goal) order by d.day), '[]'::jsonb) into v_days
    from (
      select k.key as day,
             case when jsonb_typeof(v_raw -> k.key -> 'steps') = 'number' then (v_raw -> k.key ->> 'steps')::numeric end as rec,
             case when jsonb_typeof(v_sc -> k.key -> 'steps') = 'number' then (v_sc -> k.key ->> 'steps')::numeric end as sc,
             public.steps_target_on(p_athlete_id, k.key::date) as goal
        from (select jk.key from jsonb_object_keys(v_sc) jk(key) where jk.key ~ '^\d{4}-\d{2}-\d{2}$') k
    ) d
   where d.rec is not null or d.sc is not null;

  select coalesce(jsonb_agg(jsonb_build_array(w.wfrom, w.wto) order by w.wfrom), '[]'::jsonb) into v_weeks
    from (select distinct cw.wfrom, cw.wto from public.career_weeks(p_athlete_id) cw
           where cw.wto - cw.wfrom = 6 and cw.wto < current_date) w;

  select min(coalesce(r.starts_on, r.loaded_at::date)) into v_gfrom from public.career_rules r
   where r.version > coalesce((select max(x.version) from public.career_rules x
                                where public.career_num(x.rules #> '{habits,targets,steps}') is distinct from public.steps_global_target()), 0);

  select min(cf.day) into v_coach from public.career_facts cf
   where cf.athlete_id = p_athlete_id and cf.void_at is null and cf.kind in ('session_finished', 'session_finished_early');

  return jsonb_build_object('v', 1, 'g', public.steps_global_target(), 'gfrom', v_gfrom, 'from', public.movement_from(), 'coach', v_coach,
                            'weeks', v_weeks, 'days', v_days);
end
$function$;

revoke all on function public.get_steps_history(text) from public, anon;
grant execute on function public.get_steps_history(text) to authenticated, service_role;

do $stage172_check$
begin
  if to_regprocedure('public.get_steps_history(text)') is null then raise exception 'stage172: get_steps_history() is missing'; end if;
  raise notice 'stage172: applied';
end
$stage172_check$;
