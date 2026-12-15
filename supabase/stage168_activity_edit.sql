-- stage168_activity_edit.sql — Correct an activity, and see what each one added to the day (2026-12-15). APPLIED to the live project 2026-12-15, after a complete backup checked against the live counts (aa-backup-2026-12-15.json: 66 tables, 17,076 rows).
--
-- Amir and Codex, 2026-12-15 (Phase 1 of the approved Activities and Move minutes designs): the day's sheet shows the day's Move
-- minutes and what each activity, session and the walking added; an athlete can correct the minutes, effort and steps answer of an
-- activity they logged in the last 3 days.
--
-- ONE ENGINE. Nothing here changes how anything is scored:
--   1. move_items(athlete, from, to) — NEW: move_parts()'s own arithmetic, one row per thing it counts (a plan session, a Library
--      session, an activity, a day's walking) with its own Move minutes, instead of the day's sums. Its body is move_parts()'s body
--      with three columns kept that move_parts() threw away (the item's ref, a walking day's typed steps and the minutes taken off them).
--   2. move_parts() — now the day's sums of move_items(). Same columns, same days, same numbers (rehearsed: scripts/career/
--      rehearse_activity_edit.mjs compares the old and the new on the same data). move_week(), career_move_sync() and the XP read it
--      as before.
--   3. move_meta() — adds `walk` { floor, spm, cap }, the walking rule the day's sheet explains, and `est` { per, met_floor }, what
--      Add activity's estimate divides by (move_rule(), read, never copied).
--   4. get_five_weeks() — each day's entry carries `mv` (its Move minutes from move_items()) and each week `walk`, its days of
--      walking [{ day, steps, over, mv }]. Additive: an app that does not read them is unchanged.
--   5. edit_activity(athlete, id, minutes, effort, watch) — NEW: the same checks as log_activity(), on a row of your own from the
--      last 3 days. The row keeps its id, kind, day and created_at. The existing trigger (career_activity_trg, AFTER UPDATE) works
--      out Steps, the activity_done fact, Move minutes (move_week, keyed by its week) and awards again, in place, by their refs:
--      nothing is paid twice. It never tells the crew (no activity_tell(), no new post, no push: crew_push_post fires on INSERT only);
--      an existing post of the activity has its minutes corrected quietly.
--
-- Forward only (D20): no fact or award is minted or voided by this file itself. No new table (activity_log is in BACKUP_TABLES, the
-- snapshot and coach_erase_person()). The md5 guards refuse a live function that is not the text this file was written from.

do $stage168_guard$
begin
  if to_regprocedure('public.move_parts(text,date,date)') is null or to_regprocedure('public.get_five_weeks(text)') is null
     or to_regprocedure('public.move_meta(text)') is null or to_regclass('public.activity_log') is null
     or to_regprocedure('public.log_activity(text,uuid,date,text,integer,text,boolean)') is null then
    raise exception 'stage168: stage127 or stage154 is missing. Nothing was changed.';
  end if;
  if md5((select prosrc from pg_proc where oid = 'public.move_parts(text,date,date)'::regprocedure)) <> '59aa253a277ec79822618e5bddf7e91a'
     or md5((select prosrc from pg_proc where oid = 'public.get_five_weeks(text)'::regprocedure)) <> '1f3a4fa73f3739c1cc7c015b03d9527c'
     or md5((select prosrc from pg_proc where oid = 'public.move_meta(text)'::regprocedure)) <> '5eff534c811c99c0ff1631c81f6005c2' then
    raise exception 'stage168: move_parts(), get_five_weeks() or move_meta() is not the text this file was written from. Nothing was changed.';
  end if;
end $stage168_guard$;

-- 1. move_items(): move_parts()'s arithmetic, one row per item
create or replace function public.move_items(p_athlete text, p_from date, p_to date)
 returns table(day date, src text, ref text, mins numeric, met numeric, m numeric, steps numeric, over numeric)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with k as (
    select public.move_rule('per', 4) as per, public.move_rule('met_floor', 3) as floor_met,
           public.move_rule('walk_floor', 5000) as wf, public.move_rule('walk_steps_per_min', 100) as spm,
           public.move_rule('walk_cap', 60) as wcap, public.move_rule('walk_met', 4) as wmet),
  usual as (
    select coalesce(percentile_cont(0.5) within group (order by (f.value ->> 'minutes')::numeric), 60)::numeric as m
      from public.career_facts f
     where f.athlete_id = p_athlete and f.void_at is null and f.kind in ('session_finished', 'session_finished_early')
       and (f.value ->> 'minutes') ~ '^\d{1,4}$' and (f.value ->> 'minutes')::int > 0 and f.day >= p_to - 120),
  ps as (
    select f.day, f.ref,
           case when (f.value ->> 'minutes') ~ '^\d{1,4}$' and (f.value ->> 'minutes')::int > 0 then (f.value ->> 'minutes')::numeric
                else (select u.m from usual u) end as mins,
           public.activity_met('gym', case when sh.rpe is null then 'normal' when sh.rpe <= 4 then 'easy'
                                           when sh.rpe <= 7 then 'normal' else 'hard' end) as met
      from public.career_facts f
      left join lateral (select s.session_rpe as rpe from public.session_history s
                          where s.athlete_id = p_athlete and s.completed_on = f.day and s.day::text = (f.value ->> 'plan_day')
                            and s.hidden_at is null
                          order by s.updated_at desc limit 1) sh on true
     where f.athlete_id = p_athlete and f.void_at is null and f.kind in ('session_finished', 'session_finished_early')
       and f.day between p_from and p_to),
  ls as (
    select l.completed_on as day, coalesce(l.duration_min, 0)::numeric as mins, public.move_lib_met(l.slug, l.category_id) as met, l.slug
      from public.library_sessions l
     where l.athlete_id = p_athlete and l.completed_on between p_from and p_to),
  al as (
    select a.day, a.minutes::numeric as mins, coalesce(public.activity_met(a.kind, a.effort), 0) as met, a.kind, a.watch, a.id   /* stage154 */
      from public.activity_log a
     where a.athlete_id = p_athlete and a.day between p_from and p_to
       and not (a.kind = 'gym' and exists (select 1 from ps where ps.day = a.day))),
  runs as (
    select r.day, sum(r.mins) as m from (
      select al.day, al.mins from al where al.kind = 'run' or al.watch   /* stage154: steps the watch already counted */
      union all
      select ls.day, ls.mins from ls where ls.slug in ('workouts/conditioning/steady-run', 'workouts/conditioning/run-warm-up')) r
     group by r.day),
  lg as (
    select public.hab_log_of(ap.data, ap.athlete_id) as j from public.athlete_progress ap where ap.athlete_id = p_athlete),
  steps as (
    select public.career_day(e.key) as day, (e.value ->> 'steps')::numeric as s
      from lg, jsonb_each(case when jsonb_typeof(lg.j) = 'object' then lg.j else '{}'::jsonb end) e
     where e.key ~ '^\d{4}-\d{2}-\d{2}$' and jsonb_typeof(e.value -> 'steps') = 'number'
       and public.career_day(e.key) between p_from and p_to),
  wk as (
    select st.day, least(k.wcap, greatest(0, floor((st.s - coalesce(r.m, 0) * k.spm - k.wf) / k.spm))) as mins,
           st.s, coalesce(r.m, 0) * k.spm as over
      from steps st cross join k left join runs r on r.day = st.day),
  items as (
    select ps.day, 'plan'::text as src, ps.ref, ps.mins, ps.met, null::numeric as s, null::numeric as over from ps
    union all select ls.day, 'lib', ls.slug, ls.mins, ls.met, null, null from ls
    union all select al.day, case when al.kind in ('tennis', 'padel', 'match', 'beach_tennis', 'pickleball', 'squash', 'badminton')
                                  then 'court' else 'other' end, al.id::text, al.mins, al.met, null, null from al
    union all select wk.day, 'walk', null, wk.mins, k.wmet, wk.s, wk.over from wk, k)
  select i.day, i.src, i.ref, i.mins, i.met, case when i.met >= k.floor_met then i.mins * i.met / k.per else 0 end, i.s, i.over
    from items i, k
$function$;
revoke all on function public.move_items(text, date, date) from public, anon, authenticated, service_role;
grant execute on function public.move_items(text, date, date) to service_role;

-- 2. move_parts(): the day's sums of move_items(), as before
create or replace function public.move_parts(p_athlete text, p_from date, p_to date)
 returns table(day date, plan numeric, lib numeric, court numeric, other numeric, walk numeric)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select mi.day,
         coalesce(sum(mi.m) filter (where mi.src = 'plan'), 0), coalesce(sum(mi.m) filter (where mi.src = 'lib'), 0),
         coalesce(sum(mi.m) filter (where mi.src = 'court'), 0), coalesce(sum(mi.m) filter (where mi.src = 'other'), 0),
         coalesce(sum(mi.m) filter (where mi.src = 'walk'), 0)
    from public.move_items(p_athlete, p_from, p_to) mi group by mi.day
$function$;

-- 3. move_meta(): the walking rule, for the day's sheet
create or replace function public.move_meta(p_athlete text)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select jsonb_build_object('line', public.move_rule('line', 300), 'mark', public.move_rule('mark', 150),
                            'xp', public.move_rule('xp', 0), 'from', public.move_full_from(),
                            'number', public.steps_target_on(p_athlete, current_date), 'global', public.steps_global_target(),
                            'walk', jsonb_build_object('floor', public.move_rule('walk_floor', 5000),               -- stage168
                                                       'spm', public.move_rule('walk_steps_per_min', 100),
                                                       'cap', public.move_rule('walk_cap', 60)),
                            -- stage168: what Add activity's estimate divides by (the rule, read, never copied)
                            'est', jsonb_build_object('per', public.move_rule('per', 4), 'met_floor', public.move_rule('met_floor', 3)))
$function$;

-- 4. get_five_weeks(): `mv` on each day's entry, `walk` on each week
create or replace function public.get_five_weeks(p_athlete_id text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare v_out jsonb;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;

  with w as (select * from public.five_week_windows(p_athlete_id)),   -- stage127
  mi as (select w.week, m.* from w cross join lateral public.move_items(p_athlete_id, w.wfrom, w.wto) m),   -- stage168
  pdays as (select p.data -> 'workouts' -> 'days' as days from public.programs p where p.athlete_id = p_athlete_id),
  f as (
    select cf.day as d, cf.ref, cf.kind,
           case when cf.kind in ('session_finished', 'session_finished_early') then nullif(btrim(cf.value ->> 'plan_day'), '') end as pday,
           case when (cf.value ->> 'minutes') ~ '^\d{1,4}$' then (cf.value ->> 'minutes')::int end as mins,
           cf.value ->> 'slug' as slug
      from public.career_facts cf
     where cf.athlete_id = p_athlete_id and cf.void_at is null
       and cf.kind in ('session_finished', 'session_finished_early', 'library_session')
       and cf.day between (select min(w1.wfrom) from w w1) and (select max(w2.wto) from w w2)),
  fw as (
    select w.week, cardinality(w.plan) as nplan, f.*,
           (f.pday is not null and f.pday = any (w.plan)
            and row_number() over (partition by w.week, f.pday order by f.d, f.ref) = 1) as in_plan
      from f join w on f.d between w.wfrom and w.wto),
  fd as (
    select fw.week, fw.d, fw.ref as sk, fw.in_plan,
           jsonb_strip_nulls(jsonb_build_object(
             'day', fw.d, 'k', case when fw.kind = 'library_session' then 'library' else 'plan' end,
             'title', left(btrim(regexp_replace(
                case when fw.kind = 'library_session'
                     then coalesce(ls.title, 'Library session')
                     else coalesce((select coalesce(nullif(btrim(e ->> 'title'), ''), nullif(btrim(e ->> 'focusTag'), ''))
                                      from pdays pd, jsonb_array_elements(case when jsonb_typeof(pd.days) = 'array' then pd.days else '[]'::jsonb end) e
                                     where e ->> 'id' = fw.pday limit 1), case when fw.pday is not null then 'Day ' || fw.pday else 'Session' end) end,
                '\s+', ' ', 'g')), 60),
             'mins', coalesce(ls.minutes, fw.mins), 'shelf', ls.category_id, 'effort', ls.effort,   -- stage156: what they did, and how hard
             'title_fa', case when fw.kind <> 'library_session' then (   -- stage117: the plan day's Farsi twin (COM-1)
                (select nullif(btrim(e ->> 'title_fa'), '')
                   from pdays pd, jsonb_array_elements(case when jsonb_typeof(pd.days) = 'array' then pd.days else '[]'::jsonb end) e
                  where e ->> 'id' = fw.pday limit 1)) end,
             'extra', case when fw.kind <> 'library_session' and not fw.in_plan and fw.nplan > 0 then true end,   -- stage122: nplan
             'mv', (select round(m.m, 4) from mi m where m.week = fw.week and m.day = fw.d   -- stage168: its Move minutes
                       and ((fw.kind <> 'library_session' and m.src = 'plan' and m.ref = fw.ref)
                            or (fw.kind = 'library_session' and m.src = 'lib' and m.ref = fw.slug))
                     limit 1))) as j
      from fw
      left join lateral (select l.title, l.category_id, l.minutes, l.effort from public.library_sessions l
                          where fw.kind = 'library_session' and l.athlete_id = p_athlete_id and l.slug = fw.slug and l.completed_on = fw.d
                          limit 1) ls on true),
  -- stage116: what the athlete logged themself (Court Log). Never a plan session, so never in `done`.
  ad as (
    select w.week, a.day as d, 'z' || a.created_at::text || a.id::text as sk, false as in_plan,
           jsonb_build_object('day', a.day, 'k', case when a.kind in ('tennis', 'padel', 'match', 'beach_tennis', 'pickleball', 'squash', 'badminton') then 'court' else 'other' end,
                              'kind', a.kind, 'title', initcap(replace(a.kind, '_', ' ')), 'mins', a.minutes, 'effort', a.effort, 'id', a.id, 'watch', a.watch,   /* stage154 */
                              'mv', coalesce((select round(m.m, 4) from mi m where m.week = w.week and m.ref = a.id::text and m.src in ('court', 'other') limit 1), 0)) as j   /* stage168 */
      from public.activity_log a join w on a.day between w.wfrom and w.wto
     where a.athlete_id = p_athlete_id),
  items as (select * from fd union all select * from ad),
  wk as (
    select it.week, count(*) filter (where it.in_plan) as done, jsonb_agg(it.j order by it.d, it.sk) as days
      from items it group by it.week)
  select jsonb_build_object(
           'n', case when bool_or(w.is_current) then max(w.cycle_num) end,
           'from', min(w.wfrom), 'to', max(w.wto), 'current', bool_or(w.is_current), 'move', public.move_meta(p_athlete_id),
           'weeks', coalesce(jsonb_agg(jsonb_build_object(
                      'w', w.week, 'from', w.wfrom, 'to', w.wto, 'plan', cardinality(w.plan), 'done', coalesce(wk.done, 0),
                      'held', w.cycle_num is not null and w.cweek is not null
                              and exists (select 1 from public.career_facts h
                                           where h.athlete_id = p_athlete_id and h.kind = 'week_held' and h.void_at is null
                                             and h.ref = 'c' || w.cycle_num || '|w' || w.cweek),
                      'now', current_date between w.wfrom and w.wto,
                      'days', coalesce(wk.days, '[]'::jsonb), 'move', public.move_week(p_athlete_id, w.wfrom, w.wto),
                      -- stage168: each day's walking, as move_items() counted it (typed steps, the steps taken off, its minutes)
                      'walk', coalesce((select jsonb_agg(jsonb_build_object('day', m.day, 'steps', round(m.steps), 'over', round(m.over), 'mv', round(m.m, 4)) order by m.day)
                                          from mi m where m.week = w.week and m.src = 'walk'), '[]'::jsonb)) order by w.week), '[]'::jsonb),
           -- stage122: the Court Log rows the Steps credit is worked from, whatever the weeks
           'acts', coalesce((select jsonb_agg(jsonb_build_object('day', a.day, 'kind', a.kind, 'mins', a.minutes, 'effort', a.effort, 'id', a.id, 'watch', a.watch,
                                                                 'told', exists (select 1 from public.crew_posts cp where cp.athlete_id = a.athlete_id and cp.client_key = a.id))   -- stage126
                                              order by a.day, a.created_at)
                               from public.activity_log a
                              where a.athlete_id = p_athlete_id
                                and a.day >= greatest(public.move_credit_from(), current_date - 70)), '[]'::jsonb))
    into v_out
    from w left join wk on wk.week = w.week
  having count(*) > 0;

  return v_out;
end
$function$;

-- 5. edit_activity(): correct the minutes, effort and steps answer of your own activity from the last 3 days
create or replace function public.edit_activity(p_athlete_id text, p_id uuid, p_minutes integer, p_effort text, p_watch boolean default false)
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
  select * into v_row from public.activity_log where id = p_id for update;
  if not found then raise exception 'activity:gone'; end if;
  if v_row.athlete_id is distinct from p_athlete_id then raise exception 'not your athlete record'; end if;
  if v_row.day < current_date - 3 then raise exception 'activity:day'; end if;   -- the window log_activity() takes
  if p_minutes is null or p_minutes < 5 or p_minutes > 600 then raise exception 'activity:minutes'; end if;
  if p_effort is null or p_effort not in ('easy', 'normal', 'hard') then raise exception 'activity:effort'; end if;
  if v_row.minutes is distinct from p_minutes or v_row.effort is distinct from p_effort or v_row.watch is distinct from coalesce(p_watch, false) then
    update public.activity_log set minutes = p_minutes, effort = p_effort, watch = coalesce(p_watch, false)
     where id = p_id returning * into v_row;   -- career_activity_trg works out Steps, facts, Move minutes and awards again, by ref
    -- its post on the crew (if it has one) says the new minutes; no new post, no push
    update public.crew_posts cp set session = cp.session || jsonb_build_object('mins', p_minutes)
     where cp.athlete_id = p_athlete_id and cp.client_key = p_id and cp.kind = 'post'
       and jsonb_typeof(cp.session) = 'object' and cp.session ? 'act';
  end if;
  return to_jsonb(v_row) || jsonb_build_object('told', exists (select 1 from public.crew_posts cp where cp.athlete_id = p_athlete_id and cp.client_key = p_id));
end
$function$;
revoke all on function public.edit_activity(text, uuid, integer, text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.edit_activity(text, uuid, integer, text, boolean) to authenticated, service_role;
