-- stage171_exercise_records.sql — Exercise personal records (Amir and Codex, 2026-12-17). APPLIED to the live project 2026-12-17 ("go live"), after the complete backup aa-backup-2026-12-16.json
-- (66 tables, 17,219 rows; live had only grown since) and with an exact rollback, scripts/career/rollback_stage171.sql, written from the live function text read just before. Rehearsed first on PGlite
-- (scripts/exercise-records/sql-check.mjs, 148 checks). It changes no row and adds no table; the only existing function it replaces is movement_json().
--
-- What it adds: ONE read-only function, exercise_records(athlete, today), and two one-line constants. No table, no column, no trigger, no XP.
-- The numbers are movement_day().exercise, the same Exercise the Your weeks card adds up (min × MET ÷ 4 for a session at 3 MET or more); nothing is
-- worked out a second way. The function only adds days up: the best day, the best complete training week, the best complete calendar month, the
-- weeks that reached the goal, the longest run of such weeks, the minutes in all.
--
-- WHERE THE HISTORY STARTS (docs/exercise-records-feasibility.md has the reasoning): exercise_records_from() = 2026-11-24.
--   · Add activity (a court sport, a run) began on 2026-11-21 (stage116). Before it a tennis or padel hour was never recorded anywhere, so every week
--     before it understates the athlete and cannot be compared with a week after it.
--   · move_full_from() is 2026-11-24: the first day Move minutes counted at their full rules and the Library's own MET values were in force.
--   Exercise before that date could be worked out from the sessions we do hold, but it would be a partial week set beside complete ones. It is never
--   counted, so a record never says "all time" for a history that is not all there: the app says "since" and the date.
--   An athlete whose first recorded session, Library workout or activity is later than that starts there instead (nothing before it to compare).
--
-- WHAT IS A COMPLETE PERIOD: a week (the athlete's plan week, from career_weeks(), cycle by cycle; see exercise_records() below) that lies wholly inside
--   [since, yesterday]; a month (calendar) wholly inside it. The week and month in progress are never in the history: the phone adds them from its own
--   live days and compares them with what is here. A day counts through yesterday; today's is the phone's.
--
-- WHAT THE FUNCTION NEVER DOES: write, pay, mint a fact, or touch an award. An edit or a deletion of a session simply changes the days it adds up,
--   which is the truth the athlete corrected. A record the phone has already celebrated is protected from a later correction by the phone's own mark
--   (program.html, the high-water mark in <id>_hl_seen), not by a stored copy here.
--
-- Not touched: movement_day(), move_items(), the 300 Move-minutes award (D4), any fact, award, XP or record that exists.

begin;

do $stage171_guard$
begin
  if to_regprocedure('public.movement_day(text,date,date,jsonb)') is null or to_regprocedure('public.movement_json(text)') is null
     or to_regprocedure('public.career_weeks(text)') is null then
    raise exception 'stage171: stage169 is missing. Nothing was changed.';
  end if;
end $stage171_guard$;

-- The first day a record can start from (see the header). A constant on purpose: it is a fact about when the app began to record, never a rule.
create or replace function public.exercise_records_from() returns date language sql immutable as $$ select date '2026-11-24' $$;

-- The weekly Exercise goal, once. movement_json() (which the app reads as `goal`) and exercise_records() both read it, so the 150 the athlete sees
-- and the 150 a qualifying week is counted against cannot drift apart. (A goal that differs by athlete will need effective dates: a new goal must
-- never change what counted in an earlier week. That is a later stage; today there is one goal.)
create or replace function public.movement_goal() returns numeric language sql immutable as $$ select 150::numeric $$;

do $stage171_goal$
declare
  d text := pg_get_functiondef('public.movement_json(text)'::regprocedure);
  s_old constant text := '''goal'', 150';
  s_new constant text := '''goal'', public.movement_goal()';
  n integer;
begin
  if position('public.movement_goal()' in d) > 0 then return; end if;   -- already patched (a re-run)
  n := (length(d) - length(replace(d, s_old, ''))) / length(s_old);
  if n <> 1 then
    raise exception 'stage171: movement_json() is not what this patch expects (its goal found % times, not once). Nothing was changed.', n;
  end if;
  execute replace(d, s_old, s_new);
end $stage171_goal$;

-- exercise_records(athlete, today): the completed history, as one small object. p_today is the athlete's own date (their phone's), accepted only
-- within a day of the server's, so a phone's clock can never move the history.
--
-- WEEKS ARE THE ATHLETE'S PLAN WEEKS, CYCLE BY CYCLE (Codex, 2026-12-17: "preserve historical week boundaries when later cycles change weekday"):
-- they come from career_weeks(), the same function the card's weeks come from, so a week here is a week there and a later cycle that starts on another
-- weekday never moves an earlier one. A day inside a cycle's week belongs to that week (the latest cycle wins if two overlap). A day outside every
-- cycle week (between cycles, after the last, before the first) falls in a 7-day block laid on the weekday of the nearest cycle start before it (the
-- first cycle's, if none) — what five_week_windows() does for the weeks outside a cycle — and a block is cut short where the next cycle starts. A week
-- shorter than 7 days (a gap between cycles, a cycle whose length is not whole weeks) is not a week to compare: it is left out of the weeks and breaks a run.
-- With no cycle at all the weeks start on a Monday, as five_week_windows() does.
--   start             exercise_records_from(): the first day a record can start from (a `since` after it is the athlete's own first day)
--   since / through   the days it covers: the later of the first day and the athlete's first recorded session, up to yesterday
--   cur               { from, to }: the week that holds today (the phone checks it is the week the card shows)
--   life              Exercise minutes in all, since → through
--   day / week / month  { v, d } the best (the earliest holder keeps it on a tie); week and month also say how many complete ones there were (n)
--   wk                the last 16 complete weeks, oldest first: [{ d: first day, v: Exercise minutes }]  (each is 7 days)
--   est               the days (since → today) with a programme session that has no minutes of its own: move_items() then uses the athlete's median, so
--                     a record that holds one of those days is approximate (the phone says so, «تقریبی»). Only a flag: nothing is worked out here.
--   qual_est          true when a complete week that reached the goal holds one of those days (any week, not only the last 16)
--   qual              complete weeks that reached the goal; run = the longest run of them in a row; run_now = the run that ends the week before cur
create or replace function public.exercise_records(p_athlete_id text, p_today date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_today date; v_through date; v_since date; v_first date; v_goal numeric := public.movement_goal(); v_out jsonb;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;
  v_today := case when p_today is not null and p_today between current_date - 1 and current_date + 1 then p_today else current_date end;
  v_through := v_today - 1;

  select min(x.d) into v_first from (
    select min(f.day) as d from public.career_facts f
     where f.athlete_id = p_athlete_id and f.void_at is null and f.kind in ('session_finished', 'session_finished_early')
    union all select min(l.completed_on) from public.library_sessions l where l.athlete_id = p_athlete_id
    union all select min(a.day) from public.activity_log a where a.athlete_id = p_athlete_id) x;
  v_since := least(greatest(public.exercise_records_from(), coalesce(v_first, v_today)), v_today);

  with cw as (select c.wfrom, c.wto, c.cstart from public.career_weeks(p_athlete_id) c),
  s as (select g.d::date as d from generate_series(v_since, v_today, interval '1 day') g(d)),
  dv0 as (   -- every day since → today, and the first day of the week it falls in
    select s.d,
           coalesce((select c.wfrom from cw c where s.d between c.wfrom and c.wto order by c.cstart desc, c.wfrom desc limit 1),
                    (select a.cs + (floor((s.d - a.cs)::numeric / 7) * 7)::int
                       from (select coalesce((select max(x.cstart) from cw x where x.cstart <= s.d), (select min(x.cstart) from cw x)) as cs) a where a.cs is not null),
                    s.d - (extract(isodow from s.d)::int - 1)) as wk
      from s),
  dv as (    -- …and its last day: seven days on, cut short where the next cycle's first week starts
    select dv0.d, dv0.wk, least(dv0.wk + 6, coalesce((select min(c.wfrom) from cw c where c.wfrom > dv0.wk) - 1, dv0.wk + 6)) as wend,
           date_trunc('month', dv0.d)::date as mo,
           case when dv0.d <= v_through then coalesce(m.exercise, 0) else 0 end as v   -- today is the phone's: the single source is movement_day().exercise
      from dv0 left join public.movement_day(p_athlete_id, v_since, greatest(v_through, v_since - 1)) m on m.day = dv0.d),
  hist as (select * from dv where dv.d <= v_through),
  wk as (   -- complete weeks only: seven days, wholly inside the history
    select h.wk as wfrom, max(h.wend) as wto, sum(h.v) as v from hist h
     group by h.wk having h.wk >= v_since and max(h.wend) - h.wk = 6 and max(h.wend) <= v_through),
  mo as (
    select h.mo as mfrom, sum(h.v) as v from hist h
     group by h.mo having h.mo >= v_since and (h.mo + interval '1 month' - interval '1 day')::date <= v_through),
  wq as (select wk.*, (wk.v >= v_goal) as q, lag(wk.wto) over (order by wk.wfrom) as pto, lag(wk.v >= v_goal) over (order by wk.wfrom) as pq from wk),
  wg as (   -- a run is weeks that reached the goal and touch: a missing or short week between two breaks it
    select wq.*, sum(case when wq.q and coalesce(wq.pq, false) and wq.pto + 1 = wq.wfrom then 0 else 1 end) over (order by wq.wfrom) as g from wq),
  isl as (select min(wg.wfrom) as rf, max(wg.wto) as rt, count(*) as n from wg where wg.q group by wg.g),
  cur as (select dv.wk as cfrom, dv.wend as cto from dv where dv.d = v_today),
  est_d as (   -- the same test move_items() uses for "no minutes": a programme session with none gets the athlete's median, so the day is approximate
    select distinct f.day from public.career_facts f
     where f.athlete_id = p_athlete_id and f.void_at is null and f.kind in ('session_finished', 'session_finished_early') and f.day between v_since and v_today
       and not (case when (f.value ->> 'minutes') ~ '^\d{1,4}$' then (f.value ->> 'minutes')::int > 0 else false end)),
  bd as (select h.d, h.v from hist h where h.v > 0 order by h.v desc, h.d limit 1),
  bw as (select wk.wfrom, wk.v from wk where wk.v > 0 order by wk.v desc, wk.wfrom limit 1),
  bm as (select mo.mfrom, mo.v from mo where mo.v > 0 order by mo.v desc, mo.mfrom limit 1),
  br as (select isl.* from isl order by isl.n desc, isl.rf limit 1)
  select jsonb_build_object(
      'v', 2, 'start', public.exercise_records_from(), 'since', v_since, 'through', v_through, 'goal', v_goal,
      'cur', (select jsonb_build_object('from', cur.cfrom, 'to', cur.cto) from cur),
      'days', (select count(*) from hist), 'life', (select round(coalesce(sum(h.v), 0), 4) from hist h),
      'day', (select jsonb_build_object('v', round(bd.v, 4), 'd', bd.d) from bd),
      'week', (select jsonb_build_object('v', round(bw.v, 4), 'd', bw.wfrom, 'n', (select count(*) from wk)) from bw),
      'month', (select jsonb_build_object('v', round(bm.v, 4), 'd', bm.mfrom, 'n', (select count(*) from mo)) from bm),
      'weeks', (select count(*) from wk), 'months', (select count(*) from mo),
      'wk', (select coalesce(jsonb_agg(jsonb_build_object('d', z.wfrom, 'v', round(z.v, 4)) order by z.wfrom), '[]'::jsonb) from (select * from wk order by wk.wfrom desc limit 16) z),
      'est', (select coalesce(jsonb_agg(e.day order by e.day), '[]'::jsonb) from est_d e),
      -- does any weekly goal that was reached hold such a day? over the WHOLE history (wk above is only the last 16 weeks)
      'qual_est', exists (select 1 from wq join est_d e on e.day between wq.wfrom and wq.wto where wq.q),
      'qual', (select count(*) from wq where wq.q),
      'run', (select jsonb_build_object('n', br.n, 'from', br.rf, 'to', br.rt) from br),
      'run_now', coalesce((select i.n from isl i, cur where i.rt = cur.cfrom - 1), 0))
    into v_out;
  return v_out;
end
$function$;

revoke all on function public.exercise_records(text, date) from public, anon, authenticated, service_role;
grant execute on function public.exercise_records(text, date) to authenticated, service_role;
revoke all on function public.exercise_records_from() from public, anon;
revoke all on function public.movement_goal() from public, anon;
grant execute on function public.exercise_records_from(), public.movement_goal() to authenticated, service_role;

do $stage171_check$
begin
  if to_regprocedure('public.exercise_records(text,date)') is null then raise exception 'stage171: exercise_records() is missing'; end if;
  if position('public.movement_goal()' in pg_get_functiondef('public.movement_json(text)'::regprocedure)) = 0 then
    raise exception 'stage171: movement_json() does not read movement_goal()';
  end if;
  raise notice 'stage171: applied, records start %', public.exercise_records_from();
end
$stage171_check$;

commit;
