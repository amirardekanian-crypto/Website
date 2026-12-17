-- stage173_activity_history.sql — Activity history by sport: this week, last week, the last four, the best week and month, the lifetime (2026-12-17). APPLIED to the live project 2026-12-17 (three read-only functions, no row or table touched; the live functions were checked: grants, STABLE, a stranger refused).
--
-- Amir and Codex, 2026-12-17 (Progress queue, "Activity history by sport"): a small History link in a self-logged activity's details opens one sheet per
-- activity (tennis, padel, match, running, swimming, cycling and the rest) with the athlete's own ACTUAL minutes and sessions: this week, last week to the
-- same day, the average of the last four completed weeks, a weekly chart, the best completed week and calendar month with their dates, and the lifetime.
-- It pays nothing, scores nothing and is never weighted by effort. Plan sessions and Library workouts are NOT in this stage (Codex, 2026-12-17: self-logged
-- activities only for now), and a later stage can add them without changing this one.
--
-- WHAT THIS ADDS (one function and two helpers, read-only, no table, no trigger, nothing to back up or erase)
--   public.activity_history_from()                    the first day Court Log could hold a row (stage116, 2026-11-21)
--   public.get_activity_history(athlete, kind, today, week_from)
--       kind       one of public.activity_kinds()
--       today      the PHONE's local day (taken as it says, within one day of the server's)
--       week_from  any day the athlete's weeks start on (the phone sends this week's first day): the weeks are 7 days from that weekday, as
--                  mvcWeeks() draws them, never Monday to Sunday and never rebuilt on the phone.
--   Only the athlete (current_athlete_id()) and the coach can read it. Called on a tap, never on a paint.
--
-- WHAT COUNTS (the evidence, never a guess)
--   • public.activity_log, one kind: `minutes` are what the athlete typed. An edit keeps the latest minutes and a delete is gone, so the history
--     follows them. 'match' stays 'match' (it names no sport, so it is never tennis or padel); 'other' stays 'other'. A legacy 'gym' row on a day
--     with a plan session is left out, exactly as move_items() leaves it out.
--   • TRACKING STARTS on the athlete's first record anywhere (an activity, a plan session or a Library workout: the first sign they were using the app),
--     and never before the day Court Log existed. An activity row dated BEFORE that day (a coach's, an import) is an exception: its minutes stay in
--     that kind's lifetime, but it does not move the start for any kind. One old entry says nothing about the weeks around it, so it never makes
--     those weeks tracked, never makes a week without entries a zero, and never makes a period eligible for a record. With no other record at all, the
--     start is today.
--   • A week or a calendar month that began before that day is only PARTLY tracked (or not tracked at all). Its minutes and sessions are real: they stay in
--     the lifetime, in this week and last week, and in the chart (hatched). But it is never an average, never a best week and never a best month, because
--     the days before the start are not zeros, they are unknown. The best week and month are therefore COMPLETED periods tracked from their first day.
--   • The current week is a week in progress: "last week" is compared over the same number of days.
--
-- Safe to re-run.

do $stage173_guard$
begin
  if to_regprocedure('public.current_athlete_id()') is null or to_regprocedure('public.is_coach()') is null
     or to_regprocedure('public.activity_kinds()') is null or to_regclass('public.activity_log') is null
     or to_regclass('public.session_history') is null or to_regclass('public.library_sessions') is null then
    raise exception 'stage173: current_athlete_id(), is_coach(), activity_kinds(), activity_log, session_history or library_sessions is missing. Nothing was changed.';
  end if;
end $stage173_guard$;

create or replace function public.activity_history_from()
returns date
language sql
immutable
as $$ select date '2026-11-21' $$;   -- stage116: Court Log, the first day an activity could be logged

-- The rows of one activity kind, one per logged activity, up to the athlete's today: the single place that says what the history reads.
create or replace function public.activity_history_rows(p_athlete text, p_kind text, p_today date)
returns table(d date, mins integer)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select a.day, a.minutes::integer
    from public.activity_log a
   where a.athlete_id = p_athlete and a.kind = p_kind and a.day <= p_today
     and not (a.kind = 'gym' and exists (select 1 from public.session_history s
                                          where s.athlete_id = a.athlete_id and s.completed_on = a.day and s.hidden_at is null))
$function$;
revoke all on function public.activity_history_rows(text, text, date) from public, anon, authenticated;
grant execute on function public.activity_history_rows(text, text, date) to service_role;

create or replace function public.get_activity_history(p_athlete_id text, p_series text, p_today date default null, p_week_from date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_ser text := lower(btrim(coalesce(p_series, '')));
  v_today date; v_wd integer; v_wk0 date; v_el integer;
  v_any date; v_act date; v_floor date; v_from date; v_sfirst date; v_slast date; v_wfirst date;
  v_out jsonb;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;
  if not (v_ser = any (public.activity_kinds())) then raise exception 'history:series'; end if;

  v_today := case when p_today is not null and p_today between current_date - 1 and current_date + 1 then p_today else current_date end;
  v_wd := case when p_week_from is not null and p_week_from <= v_today and p_week_from >= v_today - 400 then extract(dow from p_week_from)::integer
               else 1 end;                                                           -- no day sent: Monday
  v_wk0 := v_today - ((extract(dow from v_today)::integer - v_wd + 7) % 7);         -- this week's first day
  v_el := v_today - v_wk0;                                                           -- days of it gone: 0 to 6

  -- Where tracking starts: the first record anywhere (an activity, a plan session, a Library workout), never before the day Court Log existed.
  -- An activity dated before that day is an exceptional entry: it counts in its kind's totals and moves nobody's start.
  v_floor := public.activity_history_from();
  select min(a.day) into v_act from public.activity_log a where a.athlete_id = p_athlete_id and a.day <= v_today;
  select min(x.d) into v_any from (
    select min(a.day) as d from public.activity_log a where a.athlete_id = p_athlete_id and a.day >= v_floor and a.day <= v_today
    union all select min(l.completed_on) from public.library_sessions l where l.athlete_id = p_athlete_id and l.completed_on <= v_today
    union all select min(s.completed_on) from public.session_history s where s.athlete_id = p_athlete_id and s.hidden_at is null and s.completed_on <= v_today) x;
  if v_any is null and v_act is null then
    return jsonb_build_object('series', v_ser, 'today', v_today, 'week_from', v_wk0, 'empty', true);
  end if;
  v_from := case when v_any is null then v_today else greatest(v_any, v_floor) end;  -- only exceptional entries: tracking starts today (greatest() skips a null)
  v_wfirst := v_wk0 - 7 * ((v_wk0 - v_from + 6) / 7);                                -- the first week that holds a tracked day

  select min(r.d), max(r.d) into v_sfirst, v_slast from public.activity_history_rows(p_athlete_id, v_ser, v_today) r;

  with dd as (select r.d, count(*)::integer as n, sum(r.mins)::integer as mins
                from public.activity_history_rows(p_athlete_id, v_ser, v_today) r group by r.d),
  wk as (select v_wk0 - 7 * ((v_wk0 - dd.d + 6) / 7) as w, sum(dd.n)::integer as n, sum(dd.mins)::integer as mins from dd group by 1),
  mo as (select date_trunc('month', dd.d)::date as m, sum(dd.n)::integer as n, sum(dd.mins)::integer as mins from dd group by 1),
  cur as (select coalesce(sum(dd.n), 0)::integer as n, coalesce(sum(dd.mins), 0)::integer as mins from dd where dd.d between v_wk0 and v_today),
  prv as (select coalesce(sum(dd.n), 0)::integer as n, coalesce(sum(dd.mins), 0)::integer as mins from dd where dd.d between v_wk0 - 7 and v_wk0 - 7 + v_el),
  -- the four weeks before this one, each counted only if the whole week was tracked
  av as (select count(*)::integer as have, coalesce(sum(coalesce(wk.mins, 0)), 0)::integer as mins, coalesce(sum(coalesce(wk.n, 0)), 0)::integer as n
           from generate_series(1, 4) k left join wk on wk.w = v_wk0 - 7 * k where v_wk0 - 7 * k >= v_from),
  -- records: a COMPLETED week or calendar month that was tracked from its first day (a part-tracked one stays in the totals, never a record)
  bw as (select wk.w, wk.mins, wk.n from wk where wk.w < v_wk0 and wk.w >= v_from and wk.mins > 0 order by wk.mins desc, wk.w desc limit 1),
  bm as (select mo.m, mo.mins, mo.n from mo where mo.m >= v_from and (mo.m + interval '1 month')::date <= v_today and mo.mins > 0 order by mo.mins desc, mo.m desc limit 1),
  life as (select coalesce(sum(dd.n), 0)::integer as n, coalesce(sum(dd.mins), 0)::integer as mins from dd),
  ch as (select jsonb_agg(jsonb_build_object('from', g.w, 'mins', coalesce(wk.mins, 0), 'n', coalesce(wk.n, 0),
                                              'cov', g.w + 6 >= v_from, 'full', g.w >= v_from) order by g.w) as j
           from (select v_wk0 - 7 * k as w from generate_series(0, 11) k) g left join wk on wk.w = g.w)
  select jsonb_build_object(
      'series', v_ser, 'today', v_today, 'week_from', v_wk0, 'elapsed', v_el,
      'since', v_from, 'first', v_sfirst, 'last', v_slast, 'floor', v_floor,
      'now', (select jsonb_build_object('from', v_wk0, 'to', v_today, 'mins', cur.mins, 'n', cur.n) from cur),
      'prev', case when v_wk0 - 7 >= v_from
                   then (select jsonb_build_object('from', v_wk0 - 7, 'to', v_wk0 - 7 + v_el, 'mins', prv.mins, 'n', prv.n) from prv) end,
      'avg4', (select jsonb_build_object('have', av.have, 'mins', case when av.have = 4 then round(av.mins / 4.0)::integer end,
                                         'n', case when av.have = 4 then round(av.n / 4.0, 1) end) from av),
      'best_week', (select jsonb_build_object('from', bw.w, 'to', bw.w + 6, 'mins', bw.mins, 'n', bw.n) from bw),
      'best_month', (select jsonb_build_object('from', bm.m, 'to', (bm.m + interval '1 month')::date - 1, 'mins', bm.mins, 'n', bm.n) from bm),
      'life', (select jsonb_build_object('mins', life.mins, 'n', life.n) from life),
      'weeks', (select ch.j from ch),
      'nweeks', (v_wk0 - v_wfirst) / 7 + 1)
    into v_out;
  return v_out;
end
$function$;

revoke all on function public.get_activity_history(text, text, date, date) from public, anon;
grant execute on function public.get_activity_history(text, text, date, date) to authenticated, service_role;
revoke all on function public.activity_history_from() from public, anon;
grant execute on function public.activity_history_from() to authenticated, service_role;

do $stage173_check$
begin
  if to_regprocedure('public.get_activity_history(text,text,date,date)') is null then
    raise exception 'stage173: get_activity_history() was not created';
  end if;
  raise notice 'stage173: applied';
end
$stage173_check$;
