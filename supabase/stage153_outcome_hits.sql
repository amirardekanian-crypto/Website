-- stage153_outcome_hits.sql — a "hit" tick for each cycle outcome (2026-12-08)
--
-- S4 of the redesign review (Content/redesign/02-build-rules.md §9, group C; the board's words, board/seen.py: "the cycle's outcomes
-- have no tick, so a finished cycle cannot say 'three of four reached'"). Amir approved the review's items as proposed on 2026-12-08.
-- Amir ticks each outcome on the athlete page in coach.html (The work → Outcomes); the athlete app reads the answer to say
-- "3 of 4 reached" on the road (redesign stage 4).
--
-- What this does:
--   1. public.outcome_hits: one row per athlete, cycle (its place in programs.data.cycles, the same index currentCycleIndex counts)
--      and outcome (its place in that cycle's message.outcomes). No row = not judged yet; hit true = reached, false = not reached.
--      The row keeps the outcome's English words as they were when Amir judged it: if the programme's words at that place change
--      later (a correction, a new roadmap), the old tick is not drawn against words it was never given. A PERSON'S DATA: in
--      BACKUP_TABLES, the snapshot and coach_erase_person()'s list the same day.
--   2. outcomes_of(id): the one reader, used by both sides, so the coach and the athlete can never count differently.
--   3. The athlete's call: get_my_outcomes(). The coach's: coach_outcomes(id) and coach_outcome_hit(id, cycle, idx, hit).
--   4. A tick never touches the programme (PRC-1, PRC-2): the outcomes' words stay where /program-engage wrote them, and
--      coach_outcome_hit() reads them only to check the place exists and to keep the words with the tick.
-- Safe to re-run.

do $stage153_guard$
begin
  if to_regprocedure('public.current_athlete_id()') is null or to_regprocedure('public.is_coach()') is null
     or to_regprocedure('public.coach_erase_person(text,text,text,uuid[],boolean)') is null then
    raise exception 'stage153: current_athlete_id(), is_coach() or coach_erase_person() is missing. Nothing was changed.';
  end if;
end $stage153_guard$;

-- ── 1. The table ───────────────────────────────────────────────────────────────────────────────
create table if not exists public.outcome_hits (
  athlete_id text not null,
  cycle_index integer not null check (cycle_index between 0 and 99),   -- the cycle's place in programs.data.cycles
  idx smallint not null check (idx between 0 and 19),                   -- the outcome's place in that cycle's message.outcomes
  outcome text not null check (char_length(outcome) between 1 and 600), -- the English words it was judged against
  hit boolean not null,                                                  -- true = reached, false = not reached
  at timestamptz not null default now(),
  primary key (athlete_id, cycle_index, idx)
);
alter table public.outcome_hits enable row level security;
drop policy if exists "coach reads outcome hits" on public.outcome_hits;
create policy "coach reads outcome hits" on public.outcome_hits for select to authenticated using (public.is_coach());
revoke all on table public.outcome_hits from anon;
revoke insert, update, delete on table public.outcome_hits from authenticated;   -- every write goes through coach_outcome_hit()
grant select on table public.outcome_hits to authenticated;                     -- the policy decides: the coach only (the backup reads it)
grant all on table public.outcome_hits to service_role;

-- ── 2. The one reader ──────────────────────────────────────────────────────────────────────────
-- For every cycle up to the current one that has outcomes: its place, its number (cycles[].num, else place + 1), how many outcomes,
-- how many reached, how many judged, and `hit`, one entry per outcome in the programme's order (true, false, or null = not judged).
-- A tick whose words no longer match the programme's words at that place counts as not judged.
create or replace function public.outcomes_of(p_athlete text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  with p as (
    select case when (pr.data ->> 'currentCycleIndex') ~ '^\d{1,3}$' then (pr.data ->> 'currentCycleIndex')::int else 0 end as cci,
           case when jsonb_typeof(pr.data -> 'cycles') = 'array' then pr.data -> 'cycles' else '[]'::jsonb end as cycles
      from public.programs pr where pr.athlete_id = p_athlete
  ),
  cy as (
    select (c.ord - 1)::int as ci, c.v as cyc
      from p cross join lateral jsonb_array_elements(p.cycles) with ordinality as c(v, ord)
     where c.ord - 1 <= p.cci
  ),
  oc as (
    select cy.ci, cy.cyc, (o.ord - 1)::int as idx, btrim(o.v #>> '{}') as words
      from cy cross join lateral jsonb_array_elements(
             case when jsonb_typeof(cy.cyc -> 'message' -> 'outcomes') = 'array' then cy.cyc -> 'message' -> 'outcomes' else '[]'::jsonb end
           ) with ordinality as o(v, ord)
  ),
  j as (
    select oc.ci, oc.cyc, oc.idx,
           case when h.outcome = oc.words then h.hit end as hit,
           case when h.outcome = oc.words then h.at end as at
      from oc left join public.outcome_hits h on h.athlete_id = p_athlete and h.cycle_index = oc.ci and h.idx = oc.idx
  ),
  per as (
    select j.ci,
           min(case when (j.cyc ->> 'num') ~ '^\d{1,3}$' then (j.cyc ->> 'num')::int end) as num,
           count(*)::int as total,
           count(*) filter (where j.hit)::int as reached,
           count(j.hit)::int as judged,
           jsonb_agg(to_jsonb(j.hit) order by j.idx) as hits,
           max(j.at) as at
      from j group by j.ci
  )
  select case when not exists (select 1 from p) then null else
    jsonb_build_object(
      'cycle_index', (select cci from p),
      'cycles', coalesce((select jsonb_agg(jsonb_build_object(
                  'cycle_index', per.ci, 'num', coalesce(per.num, per.ci + 1), 'total', per.total, 'reached', per.reached,
                  'judged', per.judged, 'hit', per.hits, 'at', per.at) order by per.ci) from per), '[]'::jsonb))
  end
$$;

-- ── 3. The athlete's call and the coach's two ──────────────────────────────────────────────────────
create or replace function public.get_my_outcomes()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare v_id text := public.current_athlete_id();
begin
  if v_id is null then raise exception 'outcomes:who'; end if;
  return public.outcomes_of(v_id);
end
$function$;

create or replace function public.coach_outcomes(p_athlete_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  return public.outcomes_of(p_athlete_id);
end
$function$;

-- p_hit true = reached, false = not reached, null = take the tick away (not judged). Only a cycle up to the current one, and only an
-- outcome the programme has at that place; the words kept are the programme's, never the page's.
create or replace function public.coach_outcome_hit(p_athlete_id text, p_cycle_index integer, p_idx integer, p_hit boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_cci integer; v_words text;
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  select case when (pr.data ->> 'currentCycleIndex') ~ '^\d{1,3}$' then (pr.data ->> 'currentCycleIndex')::int else 0 end,
         case when p_cycle_index between 0 and 99 and p_idx between 0 and 19
                   and jsonb_typeof(pr.data -> 'cycles' -> p_cycle_index -> 'message' -> 'outcomes' -> p_idx) = 'string'
              then btrim(pr.data -> 'cycles' -> p_cycle_index -> 'message' -> 'outcomes' ->> p_idx) end
    into v_cci, v_words
    from public.programs pr where pr.athlete_id = p_athlete_id;
  if v_cci is null then raise exception 'outcomes:no_programme'; end if;
  if p_cycle_index is null or p_cycle_index > v_cci then raise exception 'outcomes:future'; end if;
  if v_words is null or v_words = '' then raise exception 'outcomes:no_outcome'; end if;
  if p_hit is null then
    delete from public.outcome_hits where athlete_id = p_athlete_id and cycle_index = p_cycle_index and idx = p_idx;
  else
    insert into public.outcome_hits as h (athlete_id, cycle_index, idx, outcome, hit, at)
    values (p_athlete_id, p_cycle_index, p_idx, left(v_words, 600), p_hit, now())
    on conflict (athlete_id, cycle_index, idx) do update set outcome = excluded.outcome, hit = excluded.hit, at = now();
  end if;
  return public.outcomes_of(p_athlete_id);
end
$function$;

-- ── 4. coach_erase_person() learns the table ─────────────────────────────────────────────────────────────────────
do $stage153_erase$
declare
  d text := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  s_old constant text := '''athlete_words'', ';
  s_new constant text := '''athlete_words'', ''outcome_hits'', ';
  n integer;
begin
  if position('''outcome_hits''' in d) > 0 then return; end if;   -- already patched (a re-run)
  n := (length(d) - length(replace(d, s_old, ''))) / length(s_old);
  if n <> 1 then
    raise exception 'stage153: coach_erase_person() is not what this patch expects (its list found % times, not once). Nothing was changed.', n;
  end if;
  execute replace(d, s_old, s_new);
end $stage153_erase$;

-- ── 5. Grants ────────────────────────────────────────────────────────────────────────────────
revoke all on function public.outcomes_of(text) from public, anon, authenticated;
grant execute on function public.outcomes_of(text) to service_role;
revoke all on function public.get_my_outcomes() from public, anon;
grant execute on function public.get_my_outcomes() to authenticated, service_role;
revoke all on function public.coach_outcomes(text) from public, anon;
grant execute on function public.coach_outcomes(text) to authenticated, service_role;
revoke all on function public.coach_outcome_hit(text, integer, integer, boolean) from public, anon;
grant execute on function public.coach_outcome_hit(text, integer, integer, boolean) to authenticated, service_role;

do $stage153_check$
begin
  if to_regclass('public.outcome_hits') is null then raise exception 'stage153: outcome_hits is missing'; end if;
  if position('''outcome_hits''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) = 0 then
    raise exception 'stage153: coach_erase_person() does not know outcome_hits';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.outcome_hits'::regclass) then raise exception 'stage153: RLS is off'; end if;
  raise notice 'stage153: applied';
end
$stage153_check$;
