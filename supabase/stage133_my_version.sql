-- stage133_my_version.sql — the athlete changes their version (16 and over, or under 16), and it is theirs on the server (2026-12-03)
--
-- Why (Amir, 2026-12-01, the course move): "no to changing their age before the next block, that is something that needs to be decided
-- before they start the journey and can only be changed into settings, with explanation of what happens if they change". Step 3 of
-- docs/record/COURSE-MOVE-PLAN.md: a programme written for more than one version names them (`versions` = ["adult", "u16"], SCHEMA.md →
-- versions), the athlete's own is `athlete.version`, and program.html keeps that version's days and exercises (resolveWeek()). The choice
-- before the journey is the start page (step 4); this is Settings → Your version, which explains what changes first (direction A of
-- https://claude.ai/artifact/XcZi1ponGH7WPk8Ni6qHwJ, Amir: "go with your picks").
--
-- What this adds: ONE function, set_my_version(text), for the signed-in athlete only (current_athlete_id(), as stage110's set_my_lang()).
-- It writes the version into their own programme's athlete.version, and ONLY when that programme names the version in its `versions`
-- list, so a 1:1 programme (no `versions`) can never be changed by it. Nothing else in the programme moves. No table, so nothing for
-- BACKUP_TABLES or coach_erase_person(); the programme's version history (stage44's trigger) keeps the row as it was before.
--
-- APPLIED 2026-12-03 to the live project as the migration `stage133_my_version` (the statements are this file from `do $stage133_guard$` on).
-- The way back: drop function public.set_my_version(text); (on Amir's word only). Safe to re-run.

do $stage133_guard$
begin
  if to_regprocedure('public.current_athlete_id()') is null then
    raise exception 'stage133: current_athlete_id() is missing. Nothing was changed.';
  end if;
end $stage133_guard$;

create or replace function public.set_my_version(p_version text) returns text
language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id  text := public.current_athlete_id();
  v_ver text := lower(btrim(coalesce(p_version, '')));
  v_n   int;
begin
  if v_id is null then raise exception 'set_my_version: not signed in as an athlete'; end if;
  if v_ver not in ('adult', 'u16') then raise exception 'set_my_version: the version is adult or u16'; end if;
  update public.programs
     set data = jsonb_set(data, '{athlete,version}', to_jsonb(v_ver), true),
         updated_at = now(), updated_by = 'athlete: version'
   where athlete_id = v_id and jsonb_typeof(data->'athlete') = 'object'
     and jsonb_typeof(data->'versions') = 'array' and (data->'versions') ? v_ver
     and coalesce(data->'athlete'->>'version', '') <> v_ver;
  get diagnostics v_n = row_count;
  if v_n = 0 and not exists (select 1 from public.programs where athlete_id = v_id and jsonb_typeof(data->'versions') = 'array' and (data->'versions') ? v_ver) then
    raise exception 'set_my_version: this programme has no % version', v_ver;
  end if;
  return v_ver;
end $function$;

revoke all on function public.set_my_version(text) from public, anon;
grant execute on function public.set_my_version(text) to authenticated;
