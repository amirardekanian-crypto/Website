-- ============================================================================
--  STAGE 156 — A LIBRARY WORKOUT IS RECORDED LIKE A TRAINING SESSION
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage155.
--  Safe to re-run: every statement is guarded.
--
--  Amir, 2026-12-08: "record it as an activity in their activity and training
--  logs". Until now a Library Done was one row saying "did this today" (stage28).
--  The row now also holds what was done:
--    minutes      the minutes they did (the workout's own length is duration_min)
--    effort       easy | normal | hard, the Court Log's three words
--    session_rpe  1-10, optional
--    log          the sets, the same shape as a training day's set log (an array;
--                 the redesign's Start fills it, stage 6 of Content/redesign/02-build-rules.md)
--    summary      a short text line, optional
--  ONE row, read in three places: the athlete's weeks (get_five_weeks, which already
--  listed Library rows, now with minutes and effort), coach.html (it reads the table),
--  and each exercise's history once the sets arrive.
--
--  THE PHONE QUEUES IT NOW (no finished session lost, docs/rules/program-app.md):
--  a queued Done can reach the server days later, so the window is 7 days, not 1.
--  A row that arrives later than yesterday is kept, but counts for NO habit
--  (counts_as stays what it was, NULL for a new row): stage28's reason for the
--  1-day window was the habit score, and a closed day never moves.
--
--  Nothing new to back up: library_sessions is already in BACKUP_TABLES, the
--  snapshot and coach_erase_person(); these are columns on it.
-- ============================================================================

begin;

alter table public.library_sessions add column if not exists minutes     integer;
alter table public.library_sessions add column if not exists effort      text;
alter table public.library_sessions add column if not exists session_rpe integer;
alter table public.library_sessions add column if not exists log         jsonb;
alter table public.library_sessions add column if not exists summary     text;

alter table public.library_sessions drop constraint if exists library_sessions_minutes_chk;
alter table public.library_sessions add constraint library_sessions_minutes_chk check (minutes is null or minutes between 1 and 600);
alter table public.library_sessions drop constraint if exists library_sessions_effort_chk;
alter table public.library_sessions add constraint library_sessions_effort_chk check (effort is null or effort in ('easy', 'normal', 'hard'));
alter table public.library_sessions drop constraint if exists library_sessions_rpe_chk;
alter table public.library_sessions add constraint library_sessions_rpe_chk check (session_rpe is null or session_rpe between 1 and 10);
alter table public.library_sessions drop constraint if exists library_sessions_log_chk;
alter table public.library_sessions add constraint library_sessions_log_chk check (log is null or (jsonb_typeof(log) = 'array' and octet_length(log::text) <= 60000));
alter table public.library_sessions drop constraint if exists library_sessions_summary_chk;
alter table public.library_sessions add constraint library_sessions_summary_chk check (summary is null or char_length(summary) <= 2000);

-- The old three-argument call (phones not yet updated) still lands here: every new argument has a default.
drop function if exists public.log_library_session(text, text, date);
drop function if exists public.log_library_session(text, text, date, integer, text, integer, jsonb, text);

create function public.log_library_session(
  p_athlete_id text, p_slug text, p_on date default null,
  p_minutes integer default null, p_effort text default null, p_rpe integer default null,
  p_log jsonb default null, p_summary text default null)
 returns table(logged_on date, counted_as text, workout_title text)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_item   jsonb;
  v_cat    text;
  v_when   date := coalesce(p_on, current_date);
  v_late   boolean;
  v_counts text;
  v_title  text;
  v_dur    int;
begin
  if not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id() then
    raise exception 'not your athlete record';
  end if;
  if p_slug is null or btrim(p_slug) = '' then
    raise exception 'slug required';
  end if;
  if v_when > current_date or v_when < current_date - 7 then
    raise exception 'completed_on must be within the last 7 days';
  end if;
  v_late := v_when < current_date - 1;
  if p_effort is not null and p_effort not in ('easy', 'normal', 'hard') then raise exception 'effort is easy, normal or hard'; end if;
  if p_minutes is not null and (p_minutes < 1 or p_minutes > 600) then raise exception 'minutes must be 1-600'; end if;
  if p_rpe is not null and (p_rpe < 1 or p_rpe > 10) then raise exception 'rpe must be 1-10'; end if;
  if p_log is not null and (jsonb_typeof(p_log) <> 'array' or octet_length(p_log::text) > 60000) then raise exception 'log must be an array under 60 KB'; end if;

  select l.data, l.category_id into v_item, v_cat
  from public.library l
  where l.slug = p_slug and l.kind = 'workout' and l.published;

  if v_item is null then
    raise exception 'no published workout at that slug';
  end if;

  -- Whitelist, not a cast (stage28): anything unrecognised counts for nothing. A late row counts for nothing new.
  v_counts := case when v_late then null else
                case v_item ->> 'countsAs'
                  when 'strength' then 'strength'
                  when 'mobility' then 'mobility'
                  when 'breathe'  then 'breathe'
                  else null
                end
              end;
  v_title  := v_item ->> 'title';
  v_dur    := nullif(regexp_replace(coalesce(v_item ->> 'duration', ''), '\D', '', 'g'), '')::int;

  insert into public.library_sessions as s
    (athlete_id, slug, completed_on, counts_as, title, category_id, duration_min, minutes, effort, session_rpe, log, summary)
  values
    (p_athlete_id, p_slug, v_when, v_counts, v_title, v_cat, v_dur, p_minutes, p_effort, p_rpe, p_log, nullif(btrim(coalesce(p_summary, '')), ''))
  on conflict (athlete_id, slug, completed_on) do update
    set counts_as    = case when v_late then s.counts_as else excluded.counts_as end,
        title        = excluded.title,
        category_id  = excluded.category_id,
        duration_min = excluded.duration_min,
        minutes      = coalesce(excluded.minutes, s.minutes),
        effort       = coalesce(excluded.effort, s.effort),
        session_rpe  = coalesce(excluded.session_rpe, s.session_rpe),
        log          = coalesce(excluded.log, s.log),
        summary      = coalesce(excluded.summary, s.summary);

  return query select v_when, (select x.counts_as from public.library_sessions x where x.athlete_id = p_athlete_id and x.slug = p_slug and x.completed_on = v_when), v_title;
end;
$function$;

revoke all on function public.log_library_session(text, text, date, integer, text, integer, jsonb, text) from public, anon, authenticated, service_role;
grant execute on function public.log_library_session(text, text, date, integer, text, integer, jsonb, text) to anon, authenticated, service_role;

-- The athlete's weeks: a Library row says the minutes they did and how hard (stage156). Otherwise unchanged.
CREATE OR REPLACE FUNCTION public.get_five_weeks(p_athlete_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_out jsonb;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;

  with w as (select * from public.five_week_windows(p_athlete_id)),   -- stage127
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
             'extra', case when fw.kind <> 'library_session' and not fw.in_plan and fw.nplan > 0 then true end)) as j   -- stage122: nplan
      from fw
      left join lateral (select l.title, l.category_id, l.minutes, l.effort from public.library_sessions l
                          where fw.kind = 'library_session' and l.athlete_id = p_athlete_id and l.slug = fw.slug and l.completed_on = fw.d
                          limit 1) ls on true),
  -- stage116: what the athlete logged themself (Court Log). Never a plan session, so never in `done`.
  ad as (
    select w.week, a.day as d, 'z' || a.created_at::text || a.id::text as sk, false as in_plan,
           jsonb_build_object('day', a.day, 'k', case when a.kind in ('tennis', 'padel', 'match', 'beach_tennis', 'pickleball', 'squash', 'badminton') then 'court' else 'other' end,
                              'kind', a.kind, 'title', initcap(replace(a.kind, '_', ' ')), 'mins', a.minutes, 'effort', a.effort, 'id', a.id, 'watch', a.watch) as j   /* stage154 */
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
                      'days', coalesce(wk.days, '[]'::jsonb), 'move', public.move_week(p_athlete_id, w.wfrom, w.wto)) order by w.week), '[]'::jsonb),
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

commit;
