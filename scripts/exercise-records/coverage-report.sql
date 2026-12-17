-- coverage-report.sql — how complete is the Exercise history, per source? READ-ONLY. Counts only, no names, no values written. NOT RUN: it reads
-- live athlete data, so it waits for Amir's go-ahead (Codex/Amir, 2026-12-17: "Ask before accessing live athlete data"). Run it with the Supabase SQL
-- editor or MCP execute_sql when allowed; nothing here changes a row.
--
-- BEFORE stage171 IS APPLIED public.exercise_records_from() does not exist: write date '2026-11-24' in its place (that is what the 2026-12-17 live run did).
-- 1. The two small risks in docs/exercise-records-feasibility.md §4: sessions the Exercise sum has to guess the minutes of
-- 2. How much history there is to hold records over: athletes by weeks since 2026-11-24, and by first captured day
-- 3. Double counts (D7): a programme session and a Library session on the same day, and two activities of one kind and length on one day
with start as (select public.exercise_records_from() as d),
plan as (
  select f.athlete_id, f.day, (f.value ->> 'minutes') as m
    from public.career_facts f, start
   where f.kind in ('session_finished', 'session_finished_early') and f.void_at is null and f.day >= start.d),
lib as (select l.athlete_id, l.completed_on as day, l.duration_min from public.library_sessions l, start where l.completed_on >= start.d),
act as (select a.athlete_id, a.day, a.kind, a.minutes from public.activity_log a, start where a.day >= start.d)
select 'plan sessions since the start' as what, count(*)::int as n from plan
union all select 'plan sessions with no usable minutes (the median is used)', count(*)::int from plan where m is null or m !~ '^\d{1,4}$' or m::int = 0
union all select 'library sessions with no duration (count as 0)', count(*)::int from lib where coalesce(duration_min, 0) = 0
union all select 'library sessions since the start', count(*)::int from lib
union all select 'activity rows since the start', count(*)::int from act
union all select 'athletes with anything captured since the start', count(distinct x.athlete_id)::int from (select athlete_id from plan union select athlete_id from lib union select athlete_id from act) x
union all select 'athlete-days with a programme session and a Library session', count(*)::int from (select p.athlete_id, p.day from plan p join lib l on l.athlete_id = p.athlete_id and l.day = p.day group by 1, 2) z
union all select 'athlete-days with two activities of one kind and one length', count(*)::int from (select athlete_id, day, kind, minutes from act group by 1, 2, 3, 4 having count(*) > 1) z;
