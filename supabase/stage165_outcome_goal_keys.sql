-- stage165_outcome_goal_keys.sql — a cycle goal's verdict is kept for its words AND its key (2026-12-14; applied to the live project 2026-12-14 after a complete backup)
--
-- docs/progress-goals-brief.md §3 (Amir, 2026-12-14: "Protect existing verdicts using the goal's wording and key. Changing the success
-- criterion must invalidate the old verdict. Preserve existing programmes and their valid historical verdicts. No historical rebuild.")
--
-- A cycle's message may now carry `outcome_goals`, a list beside `outcomes` (same places; SCHEMA.md): each entry null or an object whose
-- `key` names the goal's success criterion. /program-edit gives a goal a NEW key whenever what counts as success changes, even when its
-- title stays the same. stage153 kept a verdict only while the words at its place were unchanged; this stage keeps it only while the
-- words AND the key are unchanged.
--
--   1. NEW public.outcome_sig(words, key): the words alone when there is no key (every programme written before today: its verdicts stay
--      exactly as they are), else the words, a line break and "goal:" + key. outcome_hits.outcome stores this signature from now on.
--   2. outcomes_of() compares a verdict's stored signature with the programme's signature at that place (stage153 compared the words).
--   3. coach_outcome_hit() stores the signature (stage153 stored the words).
-- No table, column, policy, backup list or erase change: outcome_hits keeps its shape. Nothing is rebuilt: an old verdict (words only)
-- still matches its unkeyed goal. A goal that gains a key later starts unjudged, which is the point (its criterion was just written down).
-- Safe to re-run. Rollback: re-apply sections 2 and 3 of supabase/stage153_outcome_hits.sql, then drop outcome_sig().

create or replace function public.outcome_sig(p_words text, p_key text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case when p_key is null or btrim(p_key) = '' then p_words else p_words || E'\n' || 'goal:' || btrim(p_key) end
$$;

-- The key at a place: outcome_goals[idx].key when it is a non-empty string, else null.
create or replace function public.outcome_key_at(p_cycle jsonb, p_idx integer)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case when jsonb_typeof(p_cycle -> 'message' -> 'outcome_goals' -> p_idx -> 'key') = 'string'
              then nullif(btrim(p_cycle -> 'message' -> 'outcome_goals' -> p_idx ->> 'key'), '') end
$$;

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
    select cy.ci, cy.cyc, (o.ord - 1)::int as idx,
           public.outcome_sig(btrim(o.v #>> '{}'), public.outcome_key_at(cy.cyc, (o.ord - 1)::int)) as sig
      from cy cross join lateral jsonb_array_elements(
             case when jsonb_typeof(cy.cyc -> 'message' -> 'outcomes') = 'array' then cy.cyc -> 'message' -> 'outcomes' else '[]'::jsonb end
           ) with ordinality as o(v, ord)
  ),
  j as (
    select oc.ci, oc.cyc, oc.idx,
           case when h.outcome = oc.sig then h.hit end as hit,
           case when h.outcome = oc.sig then h.at end as at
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

create or replace function public.coach_outcome_hit(p_athlete_id text, p_cycle_index integer, p_idx integer, p_hit boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_cci integer; v_words text; v_key text;
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  select case when (pr.data ->> 'currentCycleIndex') ~ '^\d{1,3}$' then (pr.data ->> 'currentCycleIndex')::int else 0 end,
         case when p_cycle_index between 0 and 99 and p_idx between 0 and 19
                   and jsonb_typeof(pr.data -> 'cycles' -> p_cycle_index -> 'message' -> 'outcomes' -> p_idx) = 'string'
              then btrim(pr.data -> 'cycles' -> p_cycle_index -> 'message' -> 'outcomes' ->> p_idx) end,
         case when p_cycle_index between 0 and 99 and p_idx between 0 and 19
              then public.outcome_key_at(pr.data -> 'cycles' -> p_cycle_index, p_idx) end
    into v_cci, v_words, v_key
    from public.programs pr where pr.athlete_id = p_athlete_id;
  if v_cci is null then raise exception 'outcomes:no_programme'; end if;
  if p_cycle_index is null or p_cycle_index > v_cci then raise exception 'outcomes:future'; end if;
  if v_words is null or v_words = '' then raise exception 'outcomes:no_outcome'; end if;
  if p_hit is null then
    delete from public.outcome_hits where athlete_id = p_athlete_id and cycle_index = p_cycle_index and idx = p_idx;
  else
    insert into public.outcome_hits as h (athlete_id, cycle_index, idx, outcome, hit, at)
    values (p_athlete_id, p_cycle_index, p_idx, left(public.outcome_sig(v_words, v_key), 600), p_hit, now())
    on conflict (athlete_id, cycle_index, idx) do update set outcome = excluded.outcome, hit = excluded.hit, at = now();
  end if;
  return public.outcomes_of(p_athlete_id);
end
$function$;

revoke all on function public.outcome_sig(text, text) from public, anon;
revoke all on function public.outcome_key_at(jsonb, integer) from public, anon;
grant execute on function public.outcome_sig(text, text) to authenticated, service_role;
grant execute on function public.outcome_key_at(jsonb, integer) to authenticated, service_role;

-- ── Verify ───────────────────────────────────────────────────────────────────────────────────────────────────
do $stage165_verify$
begin
  if public.outcome_sig('Add weight', null) <> 'Add weight' then raise exception 'stage165: an unkeyed signature must be the words'; end if;
  if public.outcome_sig('Add weight', 'w2-lifts') <> E'Add weight\ngoal:w2-lifts' then raise exception 'stage165: keyed signature'; end if;
  if position('outcome_sig' in pg_get_functiondef('public.outcomes_of(text)'::regprocedure)) = 0 then raise exception 'stage165: outcomes_of() not replaced'; end if;
  if position('outcome_sig' in pg_get_functiondef('public.coach_outcome_hit(text,integer,integer,boolean)'::regprocedure)) = 0 then
    raise exception 'stage165: coach_outcome_hit() not replaced';
  end if;
end
$stage165_verify$;
