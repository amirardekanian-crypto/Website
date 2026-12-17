-- stage171_exercise_records.sql — Exercise personal records (Amir and Codex, 2026-12-17). LOCAL ONLY: not applied to any live project.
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
-- WHAT IS A COMPLETE PERIOD: a week (the athlete's training week, the 7 days from the weekday their plan weeks start on) that lies wholly inside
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
     or to_regprocedure('public.five_week_windows(text)') is null then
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
--   start             exercise_records_from(): the first day a record can start from (a `since` after it is the athlete's own first day)
--   since / through   the days it covers: the later of the first day and the athlete's first recorded session, up to yesterday
--   anchor            the first day of the athlete's current training week (the phone lays its weeks on it)
--   life              Exercise minutes in all, since → through
--   day / week / month  { v, d } the best (the earliest holder keeps it on a tie); week and month also say how many complete ones there were (n)
--   qual              complete weeks that reached the goal; run = the longest run of them in a row; run_now = the run that ends the last complete week
create or replace function public.exercise_records(p_athlete_id text, p_today date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_today date; v_through date; v_since date; v_first date; v_goal numeric := public.movement_goal();
  v_anchor date; v_this date; v_out jsonb;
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
  v_since := greatest(public.exercise_records_from(), coalesce(v_first, v_today));

  -- the weekday the athlete's weeks start on, laid on the week that holds today (five_week_windows() reads the server's date, so only its weekday is used)
  select w.wfrom into v_anchor from public.five_week_windows(p_athlete_id) w order by w.wfrom desc limit 1;
  if v_anchor is null then v_anchor := v_today - (extract(isodow from v_today)::int - 1); end if;
  v_this := v_today - ((((v_today - v_anchor) % 7) + 7) % 7);

  if v_through < v_since then   -- nothing complete yet: the first day of records is today or later
    return jsonb_build_object('v', 1, 'start', public.exercise_records_from(), 'since', v_since, 'through', v_through, 'goal', v_goal, 'anchor', v_this, 'days', 0, 'life', 0,
                              'day', null, 'week', null, 'month', null, 'qual', 0, 'run', null, 'run_now', 0);
  end if;

  with s as (
    select g.d::date as d from generate_series(v_since, v_through, interval '1 day') g(d)),
  dv as (   -- every day since → through, 0 where nothing was recorded (the single source: movement_day().exercise)
    select s.d, coalesce(m.exercise, 0) as v,
           v_anchor + (floor((s.d - v_anchor)::numeric / 7) * 7)::int as wk,
           date_trunc('month', s.d)::date as mo
      from s left join public.movement_day(p_athlete_id, v_since, v_through) m on m.day = s.d),
  wk as (   -- complete weeks only: the whole week lies inside the history
    select dv.wk as wfrom, sum(dv.v) as v from dv
     group by dv.wk having dv.wk >= v_since and dv.wk + 6 <= v_through),
  mo as (
    select dv.mo as mfrom, sum(dv.v) as v from dv
     group by dv.mo having dv.mo >= v_since and (dv.mo + interval '1 month' - interval '1 day')::date <= v_through),
  wq as (select wk.wfrom, wk.v, (wk.v >= v_goal) as q, row_number() over (order by wk.wfrom) as rn from wk),
  wg as (select wq.*, wq.rn - row_number() over (partition by wq.q order by wq.wfrom) as g from wq),
  isl as (   -- runs of consecutive weeks that reached the goal
    select min(wg.wfrom) as rf, max(wg.wfrom) + 6 as rt, count(*) as n from wg where wg.q group by wg.g),
  bd as (select dv.d, dv.v from dv where dv.v > 0 order by dv.v desc, dv.d limit 1),
  bw as (select wk.wfrom, wk.v from wk where wk.v > 0 order by wk.v desc, wk.wfrom limit 1),
  bm as (select mo.mfrom, mo.v from mo where mo.v > 0 order by mo.v desc, mo.mfrom limit 1),
  br as (select isl.* from isl order by isl.n desc, isl.rf limit 1)
  select jsonb_build_object(
      'v', 1, 'start', public.exercise_records_from(), 'since', v_since, 'through', v_through, 'goal', v_goal, 'anchor', v_this,
      'days', (select count(*) from dv), 'life', (select round(coalesce(sum(dv.v), 0), 4) from dv),
      'day', (select jsonb_build_object('v', round(bd.v, 4), 'd', bd.d) from bd),
      'week', (select jsonb_build_object('v', round(bw.v, 4), 'd', bw.wfrom, 'n', (select count(*) from wk)) from bw),
      'month', (select jsonb_build_object('v', round(bm.v, 4), 'd', bm.mfrom, 'n', (select count(*) from mo)) from bm),
      'weeks', (select count(*) from wk), 'months', (select count(*) from mo),
      'qual', (select count(*) from wq where wq.q),
      'run', (select jsonb_build_object('n', br.n, 'from', br.rf, 'to', br.rt) from br),
      -- the run that ends the week before this one: 0 unless that week reached the goal
      'run_now', coalesce((select i.n from isl i where i.rt = v_this - 1), 0))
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
