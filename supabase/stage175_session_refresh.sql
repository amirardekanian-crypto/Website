-- stage175_session_refresh.sql — a programme or Library session refreshes the day's Steps, and career_compare() knows the rest-day rule (2026-12-18). LOCAL ONLY.
--
-- Found by the career_compare() investigation of 2026-12-18 (read only; docs/ref/career-procedures/46-stage-175-session-refresh.md).
--
--   1. A SESSION SAVE REFRESHES THE HABIT FACTS. Since stage169 (2026-12-17) a programme or Library session's exercise credit counts toward that day's Steps
--      (movement_day()), but a session save never wrote the Steps fact again: career_observe_session() and career_observe_library() synced their own facts
--      and the Move minutes (career_move_safe()), not the habit facts. Only a habit save, a Court Log row or set_overlap() did. A day whose goal a session's
--      credit reached therefore stayed short until the next habit save, and if none came within the open window (career_settled_before(), 4 days) it settled
--      short: no Steps habit XP, no day on target or perfect day, no streak day, a goal day missing from Steady Steps, 100 / 365 Days and the Balanced Week.
--      Now both observers end with career_proof_safe(): career_observe_proof() (the habit facts, the derived days, the Move minutes and the stage174 reward
--      weeks), in its own exception block so a failure never loses the session's own facts, and if it fails the Movement calculation (career_move_safe()) still runs. It runs on every insert, update (an edit, a hidden session) and
--      delete, because the triggers call the observers on each. Settled days are never rewritten (career_sync()'s p_settled_before), awards are unique per
--      athlete and award id, and nothing minted is taken back (GAME-1), so a refresh can only add what the day earned.
--   2. THE LIBRARY TRIGGER EVALUATES WHAT CHANGED, as the session trigger already does: career_on_library() resets career.changed and, after the observer,
--      evaluates the changed kinds (insert and update; a delete takes nothing back). Before, a Library achievement minted only at the next get_profile().
--   3. career_compare() COUNTS A PERFECT DAY BY THE RULE IN FORCE. stage151 (2026-12-07) made a day from career_perfect_skip_from() (2026-12-08) perfect when
--      every habit but the session is done (a rest day can be perfect); the comparison's Proof side still used AA Proof's own formula, so every rest-day
--      perfect day showed as a difference (2 athletes on 2026-12-18). The Proof side stays independent of the facts: career_compare_perfect() counts from the
--      raw log and AA Proof's settings (the day's roster, or the switches; AA Proof's targets; the athlete's own habits) with the session left out from that
--      day, and with AA Proof's formula (career_probe()) before it.
--
-- No table, column or row. Guarded textual patches: each raises and changes nothing when a function is not the text this stage expects. Safe to re-run.
-- The way back: scripts/career/rollback_stage175.sql.

begin;

do $stage175_guard$
begin
  if to_regprocedure('public.career_observe_proof(text)') is null or to_regprocedure('public.career_observe_session(text,integer,date)') is null
     or to_regprocedure('public.career_observe_library(text,text,date)') is null or to_regprocedure('public.career_on_library()') is null
     or to_regprocedure('public.career_compare(date)') is null or to_regprocedure('public.career_perfect_skip_from()') is null
     or to_regprocedure('public.career_probe(jsonb,jsonb,date,date,jsonb)') is null then
    raise exception 'stage175: Career Mode, stage151 or the Move minutes are missing. Nothing was changed.';
  end if;
end $stage175_guard$;

-- ── 1. the habit facts, after a session's own ─────────────────────────────────────────────────────────────────────────────────────
create or replace function public.career_proof_safe(p_athlete text)
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
  perform public.career_observe_proof(p_athlete);   -- the habit facts, the derived days, then the Move minutes and reward weeks (career_move_safe())
exception when others then
  raise warning 'Career Mode could not refresh the habit facts of %: % (%). The save itself went through.', p_athlete, sqlerrm, sqlstate;
  -- the habit refresh failed part-way (and was undone): the Movement calculation must still run, as it did before this stage
  perform public.career_move_safe(p_athlete);
end $function$;
revoke all on function public.career_proof_safe(text) from public, anon, authenticated;
grant execute on function public.career_proof_safe(text) to service_role;

do $stage175_observe$
declare d text; f text; a constant text := '  perform public.career_move_safe(p_athlete);   -- stage127';
begin
  foreach f in array array['public.career_observe_session(text,integer,date)', 'public.career_observe_library(text,text,date)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('career_proof_safe' in d) > 0 then continue; end if;   -- already patched
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then
      raise exception 'stage175: % is not the function this stage expects. Nothing was changed.', f;
    end if;
    -- career_observe_proof() ends with career_move_safe() itself, so the habit facts, the Move minutes and the reward weeks all follow
    execute replace(d, a, '  perform public.career_proof_safe(p_athlete);   /* stage175: the day''s Steps and habit facts, then the Move minutes (stage127, stage174) */');
  end loop;
end $stage175_observe$;

-- ── 2. the Library trigger evaluates what changed ─────────────────────────────────────────────────────────────────────────────────
do $stage175_lib$
declare d text := pg_get_functiondef('public.career_on_library()'::regprocedure);
begin
  if position('career_changed_kinds' in d) > 0 then return; end if;   -- already patched
  if position('perform public.career_observe_library(new.athlete_id, new.slug, new.completed_on);' in d) = 0
     or position('could not read a Library session of' in d) = 0 then
    raise exception 'stage175: career_on_library() is not the function this stage expects. Nothing was changed.';
  end if;
end $stage175_lib$;

create or replace function public.career_on_library()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_changed text[];
begin
  perform set_config('career.changed', '', true);   /* stage175 */
  begin
    if tg_op in ('UPDATE', 'DELETE') then
      perform public.career_observe_library(old.athlete_id, old.slug, old.completed_on);
    end if;
    if tg_op in ('INSERT', 'UPDATE') then
      perform public.career_observe_library(new.athlete_id, new.slug, new.completed_on);
    end if;
  exception when others then
    raise warning 'Career Mode (shadow) could not read a Library session of %: % (%). The save itself went through.',
                  coalesce(new.athlete_id, old.athlete_id), sqlerrm, sqlstate;
  end;
  begin   /* stage175: what the save changed is worked out now, as a programme session's is */
    if tg_op <> 'DELETE' and public.career_catalogue_on() then
      v_changed := public.career_changed_kinds();
      if v_changed is not null then perform public.career_evaluate(new.athlete_id, v_changed, 'live'); end if;
    end if;
  exception when others then
    raise warning 'Career Mode could not work out the awards of %: % (%). The save itself went through.', new.athlete_id, sqlerrm, sqlstate;
  end;
  return null;
end $function$;

-- ── 3. career_compare(): the perfect days by the rule in force, from the raw log ──────────────────────────────────────────────────
create or replace function public.career_compare_perfect(p_log jsonb, p_cfg jsonb, p_season date, p_to date, p_rules jsonb)
returns bigint
language sql
stable
set search_path to 'public'
as $function$
  with k as (select public.career_perfect_skip_from() as skip),
  -- before the rule: AA Proof's own formula, as career_probe() counts it
  old as (select case when least(p_to, k.skip - 1) >= p_season
                      then coalesce((public.career_probe(p_log, p_cfg, p_season, least(p_to, k.skip - 1), p_rules) ->> 'perfect')::bigint, 0) else 0 end as n from k),
  -- from it: every habit on the day's list but the locked ones (the session) is done, and there is at least one
  dl as (select (e.key)::date as d, e.value as vals from k, jsonb_each(coalesce(p_log, '{}'::jsonb)) e
          where e.key ~ '^\d{4}-\d{2}-\d{2}$' and jsonb_typeof(e.value) = 'object' and (e.key)::date between greatest(p_season, k.skip) and p_to),
  habits as (select t.key as hid, t.value::numeric as tgt from jsonb_each_text(coalesce(p_rules -> 'targets', '{}'::jsonb)) t
             union all
             select c.value ->> 'id', 1::numeric from jsonb_array_elements(coalesce(p_cfg -> 'custom', '[]'::jsonb)) c where c.value ->> 'id' is not null),
  roster as (select dl.d, (select r.value -> 'ids' from jsonb_array_elements(coalesce(p_cfg -> 'roster', '[]'::jsonb)) r(value)
                            where (r.value ->> 'from')::date <= dl.d order by (r.value ->> 'from')::date desc limit 1) as ids from dl),
  live as (select r.d, h.hid, h.tgt from roster r cross join habits h
            where case when r.ids is null then coalesce(p_cfg -> 'on' ->> h.hid, 'true') <> 'false' else jsonb_exists(r.ids, h.hid) end
              and not jsonb_exists(coalesce(p_rules -> 'unearnable', '[]'::jsonb), h.hid)),
  per as (select dl.d, count(l.hid) as n,
                 count(l.hid) filter (where jsonb_typeof(dl.vals -> l.hid) = 'number' and (dl.vals ->> l.hid)::numeric >= l.tgt) as done
            from dl left join live l on l.d = dl.d group by dl.d)
  select old.n + (select count(*) from per where per.n > 0 and per.done >= per.n) from old
$function$;
revoke all on function public.career_compare_perfect(jsonb, jsonb, date, date, jsonb) from public, anon, authenticated;
grant execute on function public.career_compare_perfect(jsonb, jsonb, date, date, jsonb) to service_role;

do $stage175_compare$
declare d text := pg_get_functiondef('public.career_compare(date)'::regprocedure);
  a constant text := '    v_probe := public.career_probe(v_log, v_cfg, v_s, v_t, v_x);';
begin
  if position('career_compare_perfect' in d) > 0 then return; end if;   -- already patched
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then
    raise exception 'stage175: career_compare() is not the function this stage expects. Nothing was changed.';
  end if;
  execute replace(d, a, a || chr(10)
    || '    v_probe := jsonb_set(v_probe, ''{perfect}'', to_jsonb(public.career_compare_perfect(v_log, v_cfg, v_s, v_t, v_x)));   /* stage175: the rest-day rule (stage151) */');
end $stage175_compare$;

do $stage175_check$
begin
  if position('career_proof_safe' in pg_get_functiondef('public.career_observe_session(text,integer,date)'::regprocedure)) = 0
     or position('career_proof_safe' in pg_get_functiondef('public.career_observe_library(text,text,date)'::regprocedure)) = 0
     or position('career_changed_kinds' in pg_get_functiondef('public.career_on_library()'::regprocedure)) = 0
     or position('career_compare_perfect' in pg_get_functiondef('public.career_compare(date)'::regprocedure)) = 0 then
    raise exception 'stage175: a patch did not take. Nothing was changed.';
  end if;
end $stage175_check$;

commit;
