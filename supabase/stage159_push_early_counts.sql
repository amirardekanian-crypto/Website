-- stage159_push_early_counts.sql — a session stopped early still counts for the reminder (logic audit X-3, 2026-12-10)
--
-- The audit: "Day 2 is waiting" arrived after a session the athlete stopped early ("Stop here", status 'Partial (n of m ...)').
-- Why: push_due() skips the workout reminder when the athlete finished a session in the last `quiet_days` days, but it looked for the
-- career fact kind 'session_finished' only. A session stopped early is recorded as 'session_finished_early' (stage66), so it did not
-- count, and the reminder came as if nothing had been done. push_next_day() already counts it (it reads session_history, every
-- confirmed finish, full or partial), which is why the day it named was the next one.
--
-- Now both kinds count. A Library session ('library_session') does NOT count (Amir decided): it is extra, never the plan's day.
-- The function is otherwise stage154's, word for word (the live copy in schema_snapshot.sql); one line changed, marked stage159.
-- Nothing to back up: no table or column changes. Safe to re-run.

begin;

create or replace function public.push_due(p_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(endpoint text, p256dh text, auth text, athlete_id text, kind text, title text, body text, tag text, ttl integer, day date)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with phone as (
    select s.*,
           public.push_local(p_now, s.tz_offset) as local_at,
           public.push_local(p_now, s.tz_offset)::date as local_day,
           extract(hour from public.push_local(p_now, s.tz_offset))::int as local_hour
      from public.push_subs s
     where s.fails < 5
  ),
  ripe as (
    select p.* from phone p where p.local_hour = p.hour
  ),
  coached as (
    select r.*, (select coalesce(pr.data->'athlete'->>'tier', 'coached') <> 'free'
                   from public.programs pr where pr.athlete_id = r.athlete_id) as is_coached
      from ripe r
  ),
  judged as (
    select c.*,
      (c.is_coached and public.push_on(c.kinds, 'workout')
        and not exists (select 1 from public.career_facts f
                         where f.athlete_id = c.athlete_id and f.kind in ('session_finished', 'session_finished_early')   -- stage159 (logic audit X-3): a session stopped early is a session done
                           and f.void_at is null and f.day > c.local_day - c.quiet_days)
        and not exists (select 1 from public.push_sent t
                         where t.athlete_id = c.athlete_id and t.day = c.local_day and t.kind = 'workout')
      ) as want_workout,
      (public.push_on(c.kinds, 'habits')
        and not exists (select 1 from public.career_facts f
                         where f.athlete_id = c.athlete_id and f.kind = 'habit_day'
                           and f.void_at is null and f.day = c.local_day)
        and not exists (select 1 from public.push_sent t
                         where t.athlete_id = c.athlete_id and t.day = c.local_day and t.kind = 'habits')
      ) as want_habits
      from coached c
  ),
  picked as (
    select j.*, case when j.want_workout then 'workout'
                     when j.want_habits then 'habits' end as kind
      from judged j
     where j.want_workout or j.want_habits
  )
  select p.endpoint, p.p256dh, p.auth, p.athlete_id, p.kind,
         l.title, l.body, p.kind as tag, 7200 as ttl, p.local_day
    from picked p
    -- stage154: the workout reminder names the next day (push_next_day(), the app's Next up); habits keep stage84's lines
    left join lateral (select nd.day_id, nd.day_name from public.push_next_day(p.athlete_id, p.local_day) nd
                        where p.kind = 'workout') nx on true
    cross join lateral (
      select w.title, w.body from public.push_workout_lines(nx.day_id, nx.day_name, p.lang) w where p.kind = 'workout'
      union all
      select h.title, h.body from public.push_lines(p.kind, p.lang) h where p.kind <> 'workout'
    ) l
   where public.push_cap_left(p.athlete_id, p.kind, p.local_day)   -- stage154: two a day in all
$function$;

revoke all on function public.push_due(timestamp with time zone) from public, anon, authenticated;
grant execute on function public.push_due(timestamp with time zone) to service_role;

commit;
