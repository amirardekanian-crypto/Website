-- stage136 — career_weeks() counts each planned day id once per week (2026-12-06; course move step 9a). Safe to re-run.
--
-- Why: the course master holds days that SHARE an id: a test-day variant (week 4's test day) has the same id as the slot it replaces, and a day that
-- exists in some weeks only is listed once per variant. career_weeks() built each week's `plan` from every day of the cycle, so a shared id landed
-- twice in a week's plan and inflated the planned counts in the cycle-finished fact, get_five_weeks, crew_page and the hold card (found 2026-12-03 by
-- step 2's engine). A 1:1 programme has one day per id, so for it nothing changes.
--
-- What: public.career_weeks(p_athlete) is redefined with the SAME columns and the SAME everything, except that the array_agg(...) calls that build `plan`
-- (the current cycle, the newest saved version of an earlier cycle, and the two history fallbacks: four calls, three sources) are wrapped in
-- public.career_uniq(...), which keeps each id once, in first-seen order. An empty plan is still NULL, so the coalesce(...) fall-through between
-- the three sources behaves as before. The body below is the live definition (schema_snapshot.sql, md5 checked 2026-12-06) with those four wraps.
-- Helper: public.career_uniq(text[]) — pure; revoked from public, anon and authenticated (service_role keeps its default, like career_weeks itself).
--
-- Apply with the Supabase MCP apply_migration, name stage136_career_weeks_dedupe. Check after:
--   select public.career_uniq(array['1','2','1','3','2']);                       -- {1,2,3}
--   select public.career_uniq(null) is null, public.career_uniq('{}') is null;   -- true, true
--   select count(*) from public.career_weeks('<a 1:1 athlete>');                 -- the same rows as before the stage (plan arrays unchanged)
-- Locally, never on the live project: node scripts/headless/course-buyers-sql.mjs (PGlite, the dedupe is its first test).
-- Then make schema_snapshot.sql again (scripts/restore/README.md, Keeping the snapshot current) in the same commit.

create or replace function public.career_uniq(a text[])
  returns text[] language sql immutable
as $$
  select array_agg(s.x order by s.n)
    from (select t.x, min(t.n) as n from unnest(a) with ordinality as t(x, n) group by t.x) s
$$;

revoke all on function public.career_uniq(text[]) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.career_weeks(p_athlete text)
 RETURNS TABLE(cycle_index integer, cycle_num integer, week integer, weeks integer, wfrom date, wto date, cstart date, cend date, plan text[], is_current boolean, is_last boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with p as (select pr.data from public.programs pr where pr.athlete_id = p_athlete),
  cur as (
    select p.data,
           case when jsonb_typeof(p.data -> 'currentCycleIndex') = 'number'
                     and public.career_num(p.data -> 'currentCycleIndex') = trunc(public.career_num(p.data -> 'currentCycleIndex'))
                then public.career_num(p.data -> 'currentCycleIndex')::int else 0 end as cci,
           case when jsonb_typeof(p.data -> 'cycles') = 'array' then p.data -> 'cycles' else '[]'::jsonb end as cycles,
           case when jsonb_typeof(p.data -> 'programHistory') = 'array' then p.data -> 'programHistory' else '[]'::jsonb end as hist
      from p
  ),
  c as (
    select (x.o - 1)::int as idx,
           coalesce(case when public.career_num(x.c -> 'num') = trunc(public.career_num(x.c -> 'num'))
                         then public.career_num(x.c -> 'num')::int end, x.o::int) as num,
           public.career_day(x.c ->> 'startDate') as s, public.career_day(x.c ->> 'endDate') as e,
           cur.cci, jsonb_array_length(cur.cycles) as ncyc, cur.data, cur.hist
      from cur, jsonb_array_elements(cur.cycles) with ordinality x(c, o)
  ),
  planned as (
    select c.*,
           case when c.idx = c.cci then
             (select public.career_uniq(array_agg(coalesce(y.d ->> 'id', y.o::text) order by y.o)
                     filter (where (y.d -> 'optional') is distinct from 'true'::jsonb))   /* stage109: an optional day is never in the plan */
                from jsonb_array_elements(case when jsonb_typeof(c.data -> 'workouts' -> 'days') = 'array'
                                               then c.data -> 'workouts' -> 'days' else '[]'::jsonb end) with ordinality y(d, o))
           else coalesce(
             (select public.career_uniq(array_agg(coalesce(y.d ->> 'id', y.o::text) order by y.o)
                     filter (where (y.d -> 'optional') is distinct from 'true'::jsonb))   /* stage109: an optional day is never in the plan */
                from (select v.data from public.program_versions v
                       where v.athlete_id = p_athlete and jsonb_typeof(v.data -> 'currentCycleIndex') = 'number'
                         and public.career_num(v.data -> 'currentCycleIndex') = c.idx
                       order by v.saved_at desc limit 1) lv,
                     jsonb_array_elements(case when jsonb_typeof(lv.data -> 'workouts' -> 'days') = 'array'
                                               then lv.data -> 'workouts' -> 'days' else '[]'::jsonb end) with ordinality y(d, o)),
             (select public.career_uniq(array_agg(g::text order by g)
                     filter (where (hp.h -> 'days' -> (g - 1) -> 'optional') is distinct from 'true'::jsonb))   /* stage109 */
                from (select h.v as h from jsonb_array_elements(c.hist) as h(v)
                       where h.v ->> 'id' = 'prog' || c.num limit 1) hp,
                     generate_series(1, case when jsonb_typeof(hp.h -> 'days') = 'array' then jsonb_array_length(hp.h -> 'days') else 0 end) g),
             (select public.career_uniq(array_agg(g::text order by g)
                     filter (where (hp.h -> 'days' -> (g - 1) -> 'optional') is distinct from 'true'::jsonb))   /* stage109 */
                from (select c.hist -> (c.cci - 1 - c.idx) as h where jsonb_array_length(c.hist) = c.cci) hp,
                     generate_series(1, case when jsonb_typeof(hp.h -> 'days') = 'array' then jsonb_array_length(hp.h -> 'days') else 0 end) g))
           end as plan
      from c
     where c.idx <= c.cci
  )
  select pl.idx, pl.num, k::int, t.tot, pl.s + 7 * (k - 1), least(pl.s + 7 * k - 1, pl.e), pl.s, pl.e, pl.plan,
         pl.idx = pl.cci, pl.idx = pl.ncyc - 1
    from planned pl
   cross join lateral (select greatest(1, round((pl.e - pl.s) / 7.0)::int) as tot) t
   cross join lateral generate_series(1, t.tot) k
   where pl.s is not null and pl.e is not null and pl.e >= pl.s and cardinality(pl.plan) > 0
$function$;
