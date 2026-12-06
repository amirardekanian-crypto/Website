-- stage137 — one course for everyone, a copy per buyer kept in step (2026-12-06; course move step 9b). Safe to re-run.
--
-- Why: the TPS course moves into program.html. There is ONE course master per version-pair (public.programs, athlete_id = 'tps-master', holding both
-- versions in `versions`; step 10 fills it), and each buyer gets a COPY of it that the server keeps in step: a correction to the master reaches every
-- buyer at once, and what is the buyer's own (version, run start, pauses, repeat) is never lost. The buyer's logins already exist (tps_accounts, made
-- from coach.html → Buyers → course through the edge function tps-login, signing in as tps.<username>@amirardekani.com): they keep their username
-- and password. Nothing about a login changes; the account is only linked to the course.
--
-- What it adds (no new table: nothing for BACKUP_TABLES; the snapshot is made again in the same commit):
--   1. A buyer's athlete id is 'tps-' || lower(username). public.current_athlete_id() returns the athlete_identities id FIRST (so a 1:1 athlete is exactly
--      what it was), else that id for a live (revoked_at is null) tps_accounts row of auth.uid(), else null. Every RLS policy and rpc keyed on it works
--      for a live buyer, and a revoked buyer gets nothing at once. 'master' is reserved: a buyer named master would be 'tps-master', the master row itself,
--      so current_athlete_id() never answers for that name and a check constraint on tps_accounts refuses it (coach.html / tps-login should refuse it
--      too, with a plain message). Callers of current_athlete_id() (about 60 functions: get_progress, save_session, the crew, push, the career reads ...):
--      a 1:1 athlete has an identity row, which wins, so none of them changes for 1:1; for a buyer they now answer with the buyer's own id.
--   2. public.course_buyer_compose(p_master, p_old, p_athlete, p_label, p_today, p_master_at) — PURE: the master's data with the buyer's own header and dates.
--      From p_old it keeps ONLY athlete.version and `run` = { startedOn, pauses:[{from,days}], repeat }. athlete = { id, firstName (label, else the username),
--      lastName '', version, course: true }. Before startedOn: no cycle dates, currentCycleIndex 0. After: cycle 0 starts on startedOn, a cycle's endDate is
--      start + 7*weeks - 1, the next starts the day after, a pause shifts the cycle it falls in (its end moves later by its days) and every later cycle.
--      currentCycleIndex = the cycle holding p_today (the last after the end). workouts = { label: the cycle's name, days: that cycle's days }. Everything
--      else is the master's. data.run.syncedOn = p_today, data.run.masterAt = the master row's updated_at (UTC text). The 6th argument is an addition to the
--      brief's five (a pure function cannot see the row), with a default.
--      A cycle's weeks come from public.course_demo_cycle_weeks() (stage135), so stage135 must be applied first.
--   3. public.course_buyer_sync(p_athlete, p_patch default null) — writes the buyer's programs row (inserts it if none, with a master and a tps_accounts
--      row or an existing row to go on). No master: does nothing. The write is SKIPPED when only run.syncedOn differs, so program_versions is not flooded
--      (that means syncedOn can stay a day behind; get_program then recomposes on each call that day, which writes nothing). p_patch is a shallow patch
--      merged onto the stored data before composing (how the rpcs below change run / version in ONE write).
--   4. Triggers: AFTER INSERT/UPDATE on programs when athlete_id = 'tps-master' -> sync every buyer (a tps_accounts row or an existing tps-… programs
--      row, revoked buyers included, so a restore brings everything back; one buyer's failure is a warning, never a failed master save). AFTER INSERT (and
--      UPDATE of label, revoked_at: a new name or a restore) on tps_accounts -> sync that buyer. A buyer's own write cannot re-fire the master trigger.
--      Side effect to know: the buyer writes fire the existing programs triggers (career_on_programme, cycle_push_on_publish) for 'tps-…' ids, as for any
--      programme; cycle_push_due() decides whether a buyer with a phone subscription hears "next cycle ready" when currentCycleIndex moves.
--   5. get_program(): for a caller whose current_athlete_id() starts with 'tps-' and equals p_athlete_id, sync first when run.syncedOn is not today or
--      the master changed since run.masterAt, then return the row. For that the function is VOLATILE (it was STABLE): a POST rpc (supabase-js .rpc) is
--      fine, a GET rpc is refused by PostgREST. Every other path is word for word.
--   6. RPCs for the buyer (security definer, authenticated only, 'not a course buyer' for anyone else):
--        course_start_run(p_restart boolean default false) — startedOn = today if none; with p_restart a fresh start: pauses cleared, repeat + 1. Syncs, returns the data.
--        course_pause(p_days int) — 1 to 14 days, at most 2 pauses and 14 days in all, only while the run is going (started, not past its last day) and not inside
--          an earlier pause; starts today. Syncs, returns the data.
--        set_my_version(p_version) — a buyer's version goes into their row's athlete.version (it must be one of the master's `versions`) and syncs; the 1:1 path is unchanged.
--      "Today" is the server's current_date (UTC), the same everywhere.
--   7. Backfill: every tps_accounts row is synced once at the end (nothing while no master exists; the master trigger makes the rows when it appears).
--   8. Backup rule: no new table. coach_erase_person() ERASES BY athlete id, and a buyer's data sits under 'tps-<username>' (their programme copy, versions,
--      logs, progress ...) — but kind 'course' only deleted the login, the note and the account, which would have left all of it. So it is extended:
--      kind 'course' also empties every table of c_athlete_tables (and the crew rows that name them) under 'tps-<username>', and the "nothing may be left" check
--      runs for it too; 'tps-master' is protected, and kind 'athlete' refuses a 'tps-…' id (use kind course). Nothing else in that function changed.
--   9. Grants: the helpers are revoked from public, anon and authenticated (Supabase grants them by default); the two course rpcs are granted to authenticated.
--
-- Apply order: stage135 (already live), stage136, then THIS file. Apply with the Supabase MCP apply_migration, name stage137_course_buyers. Check after:
--   select public.course_buyer_id('Some_Name');                       -- tps-some_name
--   select public.current_athlete_id();                               -- (as the SQL runner: null)
--   select count(*) from public.programs where athlete_id like 'tps-%';   -- 0 until step 10 writes the master
--   select tgname from pg_trigger where tgname in ('course_master_sync_trg', 'course_buyer_account_trg');   -- two rows
-- Locally, never on the live project: node scripts/headless/course-buyers-sql.mjs (PGlite, made-up master and buyers; it carries the parity checks
-- buyer-logins-kept, revoke-wipes and course-access-rule). Then the snapshot (scripts/restore/README.md, Keeping the snapshot current), same commit.

-- ── the reserved name ────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tps_accounts_username_not_master' and conrelid = 'public.tps_accounts'::regclass) then
    alter table public.tps_accounts add constraint tps_accounts_username_not_master check (lower(username) <> 'master');
  end if;
end $$;

-- ── helpers (pure) ───────────────────────────────────────────────────────────
create or replace function public.course_buyer_id(p_username text)
  returns text language sql immutable
as $$ select 'tps-' || lower(p_username) $$;

create or replace function public.course_buyer_stamp(p_at timestamptz)
  returns text language sql immutable
as $$ select to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') $$;

-- ── 1. the athlete id ────────────────────────────────────────────────────────
create or replace function public.current_athlete_id()
  returns text
  language sql
  stable security definer
  set search_path to 'public'
as $function$
  select coalesce(
    (select athlete_id from public.athlete_identities where user_id = auth.uid()),
    (select public.course_buyer_id(a.username) from public.tps_accounts a
      where a.user_id = auth.uid() and a.revoked_at is null and lower(a.username) <> 'master'))
$function$;

-- ── 2. the pure composer ─────────────────────────────────────────────────────
create or replace function public.course_buyer_compose(p_master jsonb, p_old jsonb, p_athlete text, p_label text, p_today date, p_master_at timestamptz default null)
  returns jsonb
  language plpgsql
  immutable
  set search_path = public
as $$
declare
  versions jsonb := case when jsonb_typeof(p_master -> 'versions') = 'array' and jsonb_array_length(p_master -> 'versions') > 0
                         then p_master -> 'versions' else '["adult"]'::jsonb end;
  v_ver text;
  v_old_ver text := p_old -> 'athlete' ->> 'version';
  v_start date;
  v_repeat int := 0;
  v_pauses jsonb := '[]'::jsonb;
  v_first text;
  cycles jsonb := case when jsonb_typeof(p_master -> 'cycles') = 'array' then p_master -> 'cycles' else '[]'::jsonb end;
  ncyc int;
  i int;
  w int;
  cur date;
  e date;
  c jsonb;
  p record;
  pf date;
  out_cycles jsonb := '[]'::jsonb;
  cci int := 0;
  cdays jsonb;
begin
  v_ver := versions ->> 0;
  if v_old_ver is not null and versions ? v_old_ver then v_ver := v_old_ver; end if;
  v_first := coalesce(nullif(btrim(p_label), ''), regexp_replace(p_athlete, '^tps-', ''));

  -- what the buyer owns: the run
  if jsonb_typeof(p_old -> 'run') = 'object' then
    if (p_old -> 'run' ->> 'startedOn') ~ '^\d{4}-\d{2}-\d{2}$' then
      begin v_start := (p_old -> 'run' ->> 'startedOn')::date; exception when others then v_start := null; end;
    end if;
    if (p_old -> 'run' ->> 'repeat') ~ '^\d{1,6}$' then v_repeat := (p_old -> 'run' ->> 'repeat')::int; end if;
    if jsonb_typeof(p_old -> 'run' -> 'pauses') = 'array' then
      for p in select x.v from jsonb_array_elements(p_old -> 'run' -> 'pauses') x(v) loop
        pf := null;
        if jsonb_typeof(p.v) = 'object' and (p.v ->> 'from') ~ '^\d{4}-\d{2}-\d{2}$' and (p.v ->> 'days') ~ '^\d{1,3}$' then
          begin pf := (p.v ->> 'from')::date; exception when others then pf := null; end;
          if pf is not null and (p.v ->> 'days')::int > 0 then
            v_pauses := v_pauses || jsonb_build_array(jsonb_build_object('from', to_char(pf, 'YYYY-MM-DD'), 'days', (p.v ->> 'days')::int));
          end if;
        end if;
      end loop;
    end if;
  end if;

  -- the dates
  ncyc := jsonb_array_length(cycles);
  cur := v_start;
  for i in 0 .. ncyc - 1 loop
    c := cycles -> i;
    w := public.course_demo_cycle_weeks(c, c -> 'days');
    c := c - 'startDate' - 'endDate';
    if v_start is not null then
      e := cur + 7 * w - 1;
      for p in select (x.v ->> 'from')::date as f, (x.v ->> 'days')::int as d
                 from jsonb_array_elements(v_pauses) x(v) order by 1 loop
        if p.f >= cur and p.f <= e then e := e + p.d; end if;
      end loop;
      c := c || jsonb_build_object('startDate', to_char(cur, 'YYYY-MM-DD'), 'endDate', to_char(e, 'YYYY-MM-DD'));
      if p_today >= cur then cci := i; end if;
      cur := e + 1;
    end if;
    out_cycles := out_cycles || jsonb_build_array(c);
  end loop;

  cdays := out_cycles -> cci -> 'days';
  if jsonb_typeof(cdays) <> 'array' then
    cdays := case when cci = coalesce((p_master ->> 'currentCycleIndex')::int, 0) and jsonb_typeof(p_master -> 'workouts' -> 'days') = 'array'
                  then p_master -> 'workouts' -> 'days' else '[]'::jsonb end;
  end if;

  return (p_master - 'athlete' - 'run' - 'cycles' - 'workouts' - 'currentCycleIndex') || jsonb_build_object(
    'athlete', jsonb_build_object('id', p_athlete, 'firstName', v_first, 'lastName', '', 'version', v_ver, 'course', true),
    'currentCycleIndex', cci,
    'cycles', out_cycles,
    'workouts', jsonb_build_object('label', coalesce(nullif(out_cycles -> cci ->> 'name', ''), p_master -> 'workouts' ->> 'label', 'Course'), 'days', cdays),
    'run', jsonb_build_object('startedOn', to_char(v_start, 'YYYY-MM-DD'), 'pauses', v_pauses, 'repeat', v_repeat,
                              'syncedOn', to_char(p_today, 'YYYY-MM-DD'),
                              'masterAt', case when p_master_at is null then null else public.course_buyer_stamp(p_master_at) end));
end
$$;

-- ── 3. the sync ──────────────────────────────────────────────────────────────
create or replace function public.course_buyer_sync(p_athlete text, p_patch jsonb default null)
  returns void
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  m record;
  v_label text;
  v_user text;
  v_old jsonb;
  v_has boolean;
  v_new jsonb;
begin
  if p_athlete is null or p_athlete !~ '^tps-[a-z0-9_]{3,32}$' or p_athlete = 'tps-master' then return; end if;
  select pr.data, pr.updated_at into m from public.programs pr where pr.athlete_id = 'tps-master';
  if not found then return; end if;
  select a.label, a.username into v_label, v_user from public.tps_accounts a where public.course_buyer_id(a.username) = p_athlete;
  select pr.data into v_old from public.programs pr where pr.athlete_id = p_athlete for update;
  v_has := found;
  if not v_has and v_user is null then return; end if;
  v_new := public.course_buyer_compose(m.data, case when p_patch is null then v_old else coalesce(v_old, '{}'::jsonb) || p_patch end,
                                       p_athlete, v_label, current_date, m.updated_at);
  if v_has then
    if (v_new #- '{run,syncedOn}') = (v_old #- '{run,syncedOn}') then return; end if;
    update public.programs set data = v_new, updated_at = now(), updated_by = 'course sync' where athlete_id = p_athlete;
  else
    insert into public.programs (athlete_id, data, updated_at, updated_by) values (p_athlete, v_new, now(), 'course sync')
      on conflict (athlete_id) do nothing;
  end if;
end
$$;

-- ── 4. the triggers ──────────────────────────────────────────────────────────
create or replace function public.course_buyer_on_master()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
declare r record;
begin
  for r in select public.course_buyer_id(a.username) as id from public.tps_accounts a where lower(a.username) <> 'master'
           union
           select pr.athlete_id from public.programs pr where pr.athlete_id like 'tps-%' and pr.athlete_id <> 'tps-master'
  loop
    begin
      perform public.course_buyer_sync(r.id);
    exception when others then
      raise warning 'course_buyer_on_master: could not sync %: %', r.id, sqlerrm;
    end;
  end loop;
  return null;
end
$$;

drop trigger if exists course_master_sync_trg on public.programs;
create trigger course_master_sync_trg after insert or update on public.programs
  for each row when (new.athlete_id = 'tps-master') execute function public.course_buyer_on_master();

create or replace function public.course_buyer_on_account()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  begin
    perform public.course_buyer_sync(public.course_buyer_id(new.username));
  exception when others then
    raise warning 'course_buyer_on_account: could not sync %: %', new.username, sqlerrm;
  end;
  return null;
end
$$;

drop trigger if exists course_buyer_account_trg on public.tps_accounts;
create trigger course_buyer_account_trg after insert or update of label, revoked_at on public.tps_accounts
  for each row execute function public.course_buyer_on_account();

-- ── 5. get_program ───────────────────────────────────────────────────────────
create or replace function public.get_program(p_athlete_id text, p_key text DEFAULT NULL::text)
 returns jsonb
 language plpgsql
 volatile security definer
 set search_path to 'public'
as $function$
declare v_expected text; v_data jsonb; v_me text; v_master_at timestamptz;
begin
  -- 'demo' is the public showcase (synthetic athlete), linked openly from the site
  -- and opened by people who have no key and never will.
  if p_athlete_id = 'demo'
     or public.is_coach()
     or p_athlete_id = public.current_athlete_id() then
    -- stage137: a live course buyer's copy is brought in step with the master (and today) first
    v_me := public.current_athlete_id();
    if v_me like 'tps-%' and v_me = p_athlete_id then
      select data into v_data from public.programs where athlete_id = p_athlete_id;
      select updated_at into v_master_at from public.programs where athlete_id = 'tps-master';
      if v_master_at is not null
         and (v_data is null
              or coalesce(v_data #>> '{run,syncedOn}', '') <> current_date::text
              or (v_data #>> '{run,masterAt}') is distinct from public.course_buyer_stamp(v_master_at)) then
        perform public.course_buyer_sync(p_athlete_id);
      end if;
    end if;
    select data into v_data from public.programs where athlete_id = p_athlete_id;
    return v_data;
  end if;

  select secret_key into v_expected from public.athlete_keys where athlete_id = p_athlete_id;
  if v_expected is null or p_key is null or p_key is distinct from v_expected then
    raise exception 'invalid athlete key';
  end if;

  select data into v_data from public.programs where athlete_id = p_athlete_id;
  return v_data;
end $function$;

-- ── 6. the buyer's rpcs ──────────────────────────────────────────────────────
create or replace function public.course_buyer_me()
  returns text
  language plpgsql
  stable security definer
  set search_path = public
as $$
declare v text := public.current_athlete_id();
begin
  if v is null or v !~ '^tps-' or not exists (select 1 from public.tps_accounts a
        where a.user_id = auth.uid() and a.revoked_at is null and public.course_buyer_id(a.username) = v) then
    raise exception 'not a course buyer';
  end if;
  return v;
end
$$;

create or replace function public.course_start_run(p_restart boolean default false)
  returns jsonb
  language plpgsql
  security definer
  set search_path = public
as $$
declare v text := public.course_buyer_me(); o jsonb; r jsonb;
begin
  perform public.course_buyer_sync(v);
  select data into o from public.programs where athlete_id = v for update;
  if o is null then raise exception 'The course is not ready yet.'; end if;
  r := case when jsonb_typeof(o -> 'run') = 'object' then o -> 'run' else '{}'::jsonb end;
  if nullif(r ->> 'startedOn', '') is null then
    r := jsonb_build_object('startedOn', to_char(current_date, 'YYYY-MM-DD'), 'pauses', '[]'::jsonb, 'repeat', coalesce((r ->> 'repeat')::int, 0));
  elsif coalesce(p_restart, false) then
    r := jsonb_build_object('startedOn', to_char(current_date, 'YYYY-MM-DD'), 'pauses', '[]'::jsonb, 'repeat', coalesce((r ->> 'repeat')::int, 0) + 1);
  else
    return o;
  end if;
  perform public.course_buyer_sync(v, jsonb_build_object('run', r));
  select data into o from public.programs where athlete_id = v;
  return o;
end
$$;

create or replace function public.course_pause(p_days int)
  returns jsonb
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v text := public.course_buyer_me();
  o jsonb; r jsonb; v_end date; n int; tot int; last_p record;
begin
  if p_days is null or p_days < 1 or p_days > 14 then raise exception 'A pause is 1 to 14 days.'; end if;
  perform public.course_buyer_sync(v);
  select data into o from public.programs where athlete_id = v for update;
  if o is null then raise exception 'The course is not ready yet.'; end if;
  r := case when jsonb_typeof(o -> 'run') = 'object' then o -> 'run' else '{}'::jsonb end;
  if nullif(r ->> 'startedOn', '') is null then raise exception 'The course has not started: there is nothing to pause.'; end if;
  begin v_end := (o -> 'cycles' -> -1 ->> 'endDate')::date; exception when others then v_end := null; end;
  if v_end is null or current_date > v_end then raise exception 'This run is over: start again to pause.'; end if;
  select count(*), coalesce(sum((x.v ->> 'days')::int), 0) into n, tot
    from jsonb_array_elements(case when jsonb_typeof(r -> 'pauses') = 'array' then r -> 'pauses' else '[]'::jsonb end) x(v);
  if n >= 2 then raise exception 'You have used both pauses.'; end if;
  if tot + p_days > 14 then raise exception 'Pauses add up to at most 14 days (% used).', tot; end if;
  for last_p in select (x.v ->> 'from')::date as f, (x.v ->> 'days')::int as d
                  from jsonb_array_elements(case when jsonb_typeof(r -> 'pauses') = 'array' then r -> 'pauses' else '[]'::jsonb end) x(v) loop
    if current_date < last_p.f + last_p.d then raise exception 'You are already paused.'; end if;
  end loop;
  r := jsonb_set(r, '{pauses}', coalesce(case when jsonb_typeof(r -> 'pauses') = 'array' then r -> 'pauses' end, '[]'::jsonb)
                                 || jsonb_build_array(jsonb_build_object('from', to_char(current_date, 'YYYY-MM-DD'), 'days', p_days)));
  perform public.course_buyer_sync(v, jsonb_build_object('run', r));
  select data into o from public.programs where athlete_id = v;
  return o;
end
$$;

create or replace function public.set_my_version(p_version text)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_id  text := public.current_athlete_id();
  v_ver text := lower(btrim(coalesce(p_version, '')));
  v_n   int;
  v_vs  jsonb;
begin
  -- stage137: a live course buyer's version lives in their own copy of the course
  if v_id like 'tps-%' and exists (select 1 from public.tps_accounts a
        where a.user_id = auth.uid() and a.revoked_at is null and public.course_buyer_id(a.username) = v_id)
     and not exists (select 1 from public.athlete_identities i where i.user_id = auth.uid()) then
    select data -> 'versions' into v_vs from public.programs where athlete_id = 'tps-master';
    if v_vs is null then raise exception 'set_my_version: the course is not ready yet'; end if;
    if jsonb_typeof(v_vs) <> 'array' or not (v_vs ? v_ver) then raise exception 'set_my_version: this programme has no % version', v_ver; end if;
    perform public.course_buyer_sync(v_id, jsonb_build_object('athlete', jsonb_build_object('version', v_ver)));
    return v_ver;
  end if;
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

-- ── 8. coach_erase_person (see the header: kind 'course' also erases the buyer's data under 'tps-<username>') ──
CREATE OR REPLACE FUNCTION public.coach_erase_person(p_kind text, p_key text, p_confirm text DEFAULT NULL::text, p_intake_ids uuid[] DEFAULT '{}'::uuid[], p_dry_run boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  -- Every table that holds a row under an athlete id, in the order they are emptied. A table that is missing here but has an
  -- athlete_id column is caught by the check near the end, which undoes everything and names it.
  -- The first four are in the order publish_cycle() and the dashboard's editor lock them (programs, its versions, the coaching log,
  -- its versions): the same order means the two can wait for each other but never deadlock, and an erasure that starts while a
  -- cycle is being published waits at programs, so the publish's new version rows are committed before they are deleted.
  c_athlete_tables constant text[] := array[
    'programs', 'program_versions', 'coaching_logs', 'coaching_log_versions',
    'session_history', 'athlete_progress', 'hab_notes', 'hab_titles', 'hab_season_results', 'leaderboard_optin',
    'library_sessions', 'activity_log', 'steps_targets', 'messages', 'call_logs', 'cycle_reports', 'athlete_keys', 'hab_contacts', 'athlete_identities', 'athlete_status', 'career_facts', 'career_scores', 'career_awards', 'career_recognition', 'courtside_marks', 'career_honours', 'career_goals', 'career_notes', 'athlete_profile', 'crew_mentions', 'crew_replies', 'crew_award_likes', 'crew_cheers', 'crew_faces', 'crew_cheer_tally', 'crew_kudos', 'crew_photos', 'crew_posts', 'crew_open_results', 'crew_rings', 'crew_consent', 'push_sent', 'push_subs', 'crew_push_q', 'crew_push_seen', 'push_cycle_seen', 'referral_credits', 'crew_toss_votes', 'crew_questions', 'coach_inbox'];
  -- Not clients: the public demo, and the identity coach.html reads the board through (AMIR_ATHLETE_ID there).
  c_protected constant text[] := array['demo', 'tps-master'];   -- stage137: the course master. The coach's own id is no longer listed (Amir, 2026-12-06: he protects it himself later)
  -- Arabic-Indic (U+0660-0669) and Persian (U+06F0-06F9) digits, and what they fold to.
  c_digits_from constant text := U&'\0660\0661\0662\0663\0664\0665\0666\0667\0668\0669\06F0\06F1\06F2\06F3\06F4\06F5\06F6\06F7\06F8\06F9';
  c_digits_to   constant text := '01234567890123456789';
  v_kind      text    := lower(btrim(coalesce(p_kind, '')));
  v_key       text    := btrim(coalesce(p_key, ''));
  v_word      text;                         -- what the coach must type to confirm
  v_shown     text;                         -- a name for the confirmation text
  v_user      uuid;
  v_users     uuid[]  := '{}';              -- the logins that go with the person
  v_counts    jsonb   := '{}'::jsonb;
  v_total     bigint  := 0;
  v_n         bigint;
  v_emails    text[]  := '{}';
  v_phones    text[]  := '{}';              -- the last 9 digits of each WhatsApp number on their contact record
  v_fullname  text;
  v_cands     jsonb   := '[]'::jsonb;       -- intake forms that look like theirs
  v_unlinked  jsonb   := '[]'::jsonb;       -- affiliate codes whose link to this athlete was cleared
  v_ids       uuid[]  := coalesce(p_intake_ids, '{}');
  v_log_id    bigint;
  v_result    jsonb;
  v_other     text;
  t           text;
  sch         text;
  v_col       text;
  v_aid       text;                         -- stage137: a course buyer's athlete id, 'tps-<username>'
begin
  if not public.is_coach() then
    raise exception 'coach only';
  end if;
  -- NULL is neither a dry run nor a real run: "not null" is null, so every test of the flag below would be skipped while the deletes
  -- still ran and committed (found in review, 2026-10-11). Only an explicit true or false is accepted.
  if p_dry_run is null then
    raise exception 'p_dry_run must be true or false, not null. Nothing was erased.';
  end if;
  if v_kind not in ('athlete', 'course', 'testing') then
    raise exception 'Unknown kind of person "%": use athlete, course or testing.', v_kind;
  end if;
  if v_key = '' then
    raise exception 'Who? The id or username is empty.';
  end if;
  -- One erasure at a time (a double tap, two tabs): the second one waits, then finds nothing.
  perform pg_advisory_xact_lock(hashtext('coach_erase_person'));

  begin   -- everything that changes data is in this block; a dry run ends by raising ZZ100, which undoes all of it
    -- ── who is this, and which logins go with them ──────────────────────────────────────────────────────────────────────
    if v_kind = 'athlete' then
      if lower(v_key) = any (c_protected) then
        raise exception '"%" is not a client (the public demo, or the identity this dashboard reads the board through). It is never erased.', v_key;
      end if;
      if lower(v_key) like 'tps-%' then   -- stage137
        raise exception 'A "tps-" id is a course buyer''s data. Erase it with kind course and their username. Nothing was erased.';
      end if;
      v_word := v_key;
      -- The identity row for exactly this id, plus a sign-in on the internal address that NO identity row claims (the row was lost
      -- earlier). Ids are case-sensitive but GoTrue lower-cases the address, so a sign-in whose identity row names another id (a key
      -- typed in another case) is never taken: before this, typing ZZ_Case_A for zz_case_a deleted the login and left the data.
      select coalesce(array_agg(distinct x.id), '{}'::uuid[]) into v_users
        from (select i.user_id as id from public.athlete_identities i where i.athlete_id = v_key
              union
              select u.id from auth.users u
               where lower(u.email) = lower('athlete.' || v_key || '@amirardekani.com')
                 and not exists (select 1 from public.athlete_identities i2 where i2.user_id = u.id)) x;
      select nullif(btrim(concat_ws(' ', p.data -> 'athlete' ->> 'firstName', p.data -> 'athlete' ->> 'lastName')), '')
        into v_shown from public.programs p where p.athlete_id = v_key;
      if v_shown is null then
        select nullif(btrim(c.display_name), '') into v_shown from public.hab_contacts c where c.athlete_id = v_key;
      end if;
      if v_shown is null then
        select nullif(btrim(a.athlete_name), '') into v_shown from public.athlete_progress a where a.athlete_id = v_key;
      end if;
      v_shown := coalesce(v_shown, v_key);
      if exists (select 1 from public.tps_accounts a where a.user_id = any (v_users))
         or exists (select 1 from public.assess_accounts a where a.user_id = any (v_users)) then
        raise exception 'This athlete''s login is also a course or testing-app login. Nothing was erased: sort that out by hand first.';
      end if;
    elsif v_kind = 'course' then
      select a.user_id, a.username into v_user, v_word from public.tps_accounts a where lower(a.username) = lower(v_key);
      if v_user is null then
        raise exception 'There is no course login called "%". Nothing was erased.', v_key;
      end if;
      v_users := array[v_user];
      v_aid := 'tps-' || lower(v_word);   -- stage137
      select nullif(btrim(n.note), '') into v_shown from public.buyer_notes n where n.user_id = v_user;
      v_shown := coalesce(v_shown, v_word);
      if exists (select 1 from public.athlete_identities i where i.user_id = v_user)
         or exists (select 1 from public.assess_accounts a where a.user_id = v_user) then
        raise exception 'This course login is also an athlete or testing-app login. Nothing was erased: sort that out by hand first.';
      end if;
    else
      select a.user_id, a.username into v_user, v_word from public.assess_accounts a where lower(a.username) = lower(v_key);
      if v_user is null then
        raise exception 'There is no testing-app login called "%". Nothing was erased.', v_key;
      end if;
      v_users := array[v_user];
      select nullif(btrim(n.note), '') into v_shown from public.buyer_notes n where n.user_id = v_user;
      v_shown := coalesce(v_shown, v_word);
      if exists (select 1 from public.athlete_identities i where i.user_id = v_user)
         or exists (select 1 from public.tps_accounts a where a.user_id = v_user) then
        raise exception 'This testing-app login is also an athlete or course login. Nothing was erased: sort that out by hand first.';
      end if;
    end if;

    if exists (select 1 from auth.users u
                where u.id = any (v_users)
                  and (lower(coalesce(u.email, '')) = 'amirardekanian@gmail.com' or u.id = auth.uid())) then
      raise exception 'That login is yours, the coach''s. Nothing was erased.';
    end if;

    -- ── the typed confirmation: a real run only ─────────────────────────────────────────────────────────────────────────
    if not p_dry_run and lower(btrim(coalesce(p_confirm, ''))) <> lower(v_word) then
      raise exception 'The confirmation does not match. Type exactly "%" to erase. Nothing was erased.', v_word;
    end if;

    -- ── athlete: the intake forms that look like theirs, then everything under the id ───────────────────────────────────
    if v_kind = 'athlete' then
      -- What identifies them: the emails and WhatsApp numbers on their contact record, and their full name as the programme spells it.
      -- A number is compared by its last 9 digits with Persian and Arabic-Indic digits folded to 0-9, so 0912…, +98912… and ۰۹۱۲… are one.
      select coalesce(array_agg(distinct lower(btrim(c.email))) filter (where nullif(btrim(c.email), '') is not null), '{}'::text[]),
             coalesce(array_agg(distinct right(d.digits, 9)) filter (where length(d.digits) >= 9), '{}'::text[])
        into v_emails, v_phones
        from public.hab_contacts c
        cross join lateral (select regexp_replace(translate(coalesce(c.whatsapp, ''), c_digits_from, c_digits_to), '\D', '', 'g') as digits) d
       where c.athlete_id = v_key;
      select lower(regexp_replace(btrim(concat_ws(' ', p.data -> 'athlete' ->> 'firstName', p.data -> 'athlete' ->> 'lastName')), '\s+', ' ', 'g'))
        into v_fullname from public.programs p
       where p.athlete_id = v_key
         and nullif(btrim(p.data -> 'athlete' ->> 'firstName'), '') is not null
         and nullif(btrim(p.data -> 'athlete' ->> 'lastName'), '') is not null;
      -- 'shared' = the same email or number is also on ANOTHER athlete's contact record (a parent's address for two children): the
      -- dashboard never ticks such a form for you.
      with f as (
        select i.id, i.created_at, i.name, i.programme, i.lang, (i.athlete_id is not distinct from v_key) as linked,
               lower(btrim(coalesce(i.email, ''))) as em,
               case when length(q.digits) >= 9 then right(q.digits, 9) end as ph,
               lower(regexp_replace(btrim(coalesce(i.name, '')), '\s+', ' ', 'g')) as nm
          from public.hab_intake i
          cross join lateral (select regexp_replace(translate(coalesce(i.contact, ''), c_digits_from, c_digits_to), '\D', '', 'g') as digits) q),
      m as (
        select f.*, case when f.linked then 'linked' when f.em <> '' and f.em = any (v_emails) then 'email'
                         when f.ph is not null and f.ph = any (v_phones) then 'whatsapp'
                         when v_fullname is not null and f.nm = v_fullname then 'name' end as how
          from f)
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', m.id, 'created_at', m.created_at, 'name', m.name, 'programme', m.programme, 'lang', m.lang,
               'matched_on', m.how,
               'shared', (m.how = 'email' and exists (select 1 from public.hab_contacts c2
                                                       where c2.athlete_id <> v_key and lower(btrim(coalesce(c2.email, ''))) = m.em))
                      or (m.how = 'whatsapp' and exists (select 1 from public.hab_contacts c2
                                                          cross join lateral (select regexp_replace(translate(coalesce(c2.whatsapp, ''), c_digits_from, c_digits_to), '\D', '', 'g') as digits) q2
                                                         where c2.athlete_id <> v_key and length(q2.digits) >= 9 and right(q2.digits, 9) = m.ph)))
               order by m.created_at), '[]'::jsonb)
        into v_cands from m where m.how is not null;
      -- The forms to erase are the coach's pick (Amir, 2026-10-11): the matches above are only offered, and a form filled in under
      -- another name or number (most Farsi forms: the programme is in Latin letters) is found by hand in the dashboard. So any
      -- form that exists may be named, but not a runaway list, and a form that is already gone stops the erasure.
      if (select count(distinct s.id) from unnest(v_ids) s(id)) > 10 then
        raise exception 'More than 10 intake forms in one erasure is almost certainly a mistake. Nothing was erased.';
      end if;
      if exists (select 1 from unnest(v_ids) s(id)
                  where s.id is null or not exists (select 1 from public.hab_intake i where i.id = s.id)) then
        raise exception 'One of the intake forms does not exist (it may already be gone). Nothing was erased.';
      end if;

      foreach t in array c_athlete_tables loop
        execute format('delete from public.%I where athlete_id = $1', t) using v_key;
        get diagnostics v_n = row_count;
        v_counts := v_counts || jsonb_build_object(t, v_n);
        v_total := v_total + v_n;
      end loop;

      -- stage81: the kudos others gave to this person's Bell lines (crew_kudos.to_athlete; the loop above deleted the ones they gave).
      delete from public.crew_kudos where to_athlete = v_key;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('crew_kudos (to them)', v_n);
      v_total := v_total + v_n;

      -- stage96: what others did TO this person (the loop above deleted what they did): cheers to them, names signed on their achievements, mentions of them.
      delete from public.crew_cheers where to_athlete = v_key;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('crew_cheers (to them)', v_n);
      v_total := v_total + v_n;
      delete from public.crew_award_likes where to_athlete = v_key;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('crew_award_likes (to them)', v_n);
      v_total := v_total + v_n;
      delete from public.crew_mentions where to_athlete = v_key;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('crew_mentions (to them)', v_n);
      v_total := v_total + v_n;

      -- stage97: a friend whose application is erased below leaves no name on the member's credit (the credit stays the member's own until THEY are erased).
      update public.referral_credits set friend_name = null, intake_id = null where intake_id = any (v_ids);

      -- The rollback copies the pipeline keeps before a one-off change to live programmes sit in the "backup" schema, outside the list
      -- above (backup.onename_2026_10_09 holds 17 athletes' old progress and session logs from the rename of 2026-10-09). Whatever table
      -- there has an athlete_id column is emptied for this person too, so a table added later is covered without anyone remembering it.
      for t in
        select c.relname::text
          from pg_catalog.pg_attribute a
          join pg_catalog.pg_class c on c.oid = a.attrelid
          join pg_catalog.pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'backup' and a.attname = 'athlete_id' and a.attnum > 0 and not a.attisdropped
           and c.relkind in ('r', 'p')
         order by 1
      loop
        execute format('delete from backup.%I where athlete_id::text = $1', t) using v_key;
        get diagnostics v_n = row_count;
        v_counts := v_counts || jsonb_build_object('backup.' || t, v_n);
        v_total := v_total + v_n;
      end loop;

      -- The forms are counted in v_total only AFTER the "nothing is stored" check below: a mistyped id with forms ticked must raise
      -- that error, not erase the forms and write a receipt.
      delete from public.hab_intake where id = any (v_ids);
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('hab_intake', v_n);

      -- A partner record is a business record and stays; only its link to the erased athlete id goes.
      with u as (update public.affiliates set athlete_id = null where athlete_id = v_key returning code)
        select coalesce(jsonb_agg(code order by code), '[]'::jsonb) into v_unlinked from u;
      -- An application linked to this athlete (stage61) keeps its answers unless the coach ticked it above; only the link goes.
      update public.hab_intake set athlete_id = null, linked_at = null where athlete_id = v_key;

    elsif v_kind = 'course' then
      -- stage137: the buyer's own data sits under their athlete id (their copy of the course, its versions, logs, progress ...), in the same tables as an athlete's
      foreach t in array c_athlete_tables loop
        execute format('delete from public.%I where athlete_id = $1', t) using v_aid;
        get diagnostics v_n = row_count;
        v_counts := v_counts || jsonb_build_object(t, v_n);
        v_total := v_total + v_n;
      end loop;
      foreach t in array array['crew_kudos', 'crew_cheers', 'crew_award_likes', 'crew_mentions'] loop
        execute format('delete from public.%I where to_athlete = $1', t) using v_aid;
        get diagnostics v_n = row_count;
        v_counts := v_counts || jsonb_build_object(t || ' (to them)', v_n);
        v_total := v_total + v_n;
      end loop;
      delete from public.buyer_notes where user_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('buyer_notes', v_n);
      v_total := v_total + v_n;
      delete from public.tps_accounts where user_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('tps_accounts', v_n);
      v_total := v_total + v_n;

    else
      -- children first, so each count is the real number (a cascade would delete them uncounted)
      delete from public.assess_notes where account_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('assess_notes', v_n);
      v_total := v_total + v_n;
      delete from public.assess_results where account_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('assess_results', v_n);
      v_total := v_total + v_n;
      delete from public.assess_players where account_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('assess_players', v_n);
      v_total := v_total + v_n;
      delete from public.buyer_notes where user_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('buyer_notes', v_n);
      v_total := v_total + v_n;
      delete from public.assess_accounts where user_id = v_user;
      get diagnostics v_n = row_count;
      v_counts := v_counts || jsonb_build_object('assess_accounts', v_n);
      v_total := v_total + v_n;
    end if;

    -- ── the sign-in account itself; its sessions, tokens and identities go with it ───────────────────────────────────────
    delete from auth.users where id = any (v_users);
    get diagnostics v_n = row_count;
    v_counts := v_counts || jsonb_build_object('auth_users', v_n);
    v_total := v_total + v_n;

    -- ── nothing may be left ────────────────────────────────────────────────────────────────────────────────────────────
    if exists (select 1 from public.athlete_identities x where x.user_id = any (v_users))
       or exists (select 1 from public.tps_accounts x where x.user_id = any (v_users))
       or exists (select 1 from public.assess_accounts x where x.user_id = any (v_users))
       or exists (select 1 from public.buyer_notes x where x.user_id = any (v_users)) then
      raise exception 'Stopped, nothing was erased: a login row was still there after its sign-in account was deleted.';
    end if;
    -- A table added later that keys its rows on a sign-in (a uuid column called user_id or account_id) and is not emptied by the
    -- cascade from the deleted sign-in: for a buyer this is the only check that such a table was never forgotten.
    for sch, t, v_col in
      select n.nspname::text, c.relname::text, a.attname::text
        from pg_catalog.pg_attribute a
        join pg_catalog.pg_class c on c.oid = a.attrelid
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and a.attname in ('user_id', 'account_id') and a.atttypid = 'uuid'::regtype
         and a.attnum > 0 and not a.attisdropped and c.relkind in ('r', 'p')
       order by 1, 2, 3
    loop
      execute format('select count(*) from %I.%I where %I = any ($1)', sch, t, v_col) into v_n using v_users;
      if v_n > 0 then
        raise exception 'Stopped, nothing was erased: the table %.% still holds % row(s) for their sign-in (column %). coach_erase_person does not know that table yet.', sch, t, v_n, v_col;
      end if;
    end loop;
    if v_kind in ('athlete', 'course') then   -- stage137: course too
      for sch, t in
        select n.nspname::text, c.relname::text
          from pg_catalog.pg_attribute a
          join pg_catalog.pg_class c on c.oid = a.attrelid
          join pg_catalog.pg_namespace n on n.oid = c.relnamespace
         where n.nspname in ('public', 'backup') and a.attname = 'athlete_id' and a.attnum > 0 and not a.attisdropped
           and c.relkind in ('r', 'p')
         order by 1, 2
      loop
        execute format('select count(*) from %I.%I where athlete_id::text = $1', sch, t) into v_n using coalesce(v_aid, v_key);
        if v_n > 0 then
          raise exception 'Stopped, nothing was erased: the table %.% still holds % row(s) for "%". coach_erase_person does not know that table yet.', sch, t, v_n, coalesce(v_aid, v_key);
        end if;
      end loop;
    end if;
    -- "Nothing is stored" looks at DATA only: a sign-in account on its own (the identity row was lost earlier) does not count, or a key
    -- typed in another case would take that login and leave the data under the real id.
    if v_total - coalesce((v_counts ->> 'auth_users')::bigint, 0) = 0 then
      if v_kind = 'athlete' then   -- ids are case-sensitive: say so when only the case differs
        select p.athlete_id into v_other from public.programs p where lower(p.athlete_id) = lower(v_key) and p.athlete_id <> v_key limit 1;
        if v_other is null then
          select a.athlete_id into v_other from public.athlete_progress a where lower(a.athlete_id) = lower(v_key) and a.athlete_id <> v_key limit 1;
        end if;
      end if;
      raise exception 'Nothing is stored for "%". Nothing was erased.%', v_key,
        case when v_other is not null then ' (There is an athlete "' || v_other || '": ids are case-sensitive.)' else '' end;
    end if;
    v_total := v_total + coalesce((v_counts ->> 'hab_intake')::bigint, 0);

    -- ── the receipt (a real run only) and the answer ───────────────────────────────────────────────────────────────────
    if not p_dry_run then
      insert into public.erasure_log (erased_by, kind, subject_hash, counts)
      values (auth.jwt() ->> 'email', v_kind,
              encode(sha256(convert_to(v_kind || ':' || lower(v_word), 'UTF8')), 'hex'),
              v_counts || jsonb_build_object('affiliates_unlinked', jsonb_array_length(v_unlinked)))
      returning id into v_log_id;
    end if;
    v_result := jsonb_build_object(
      'ok', true, 'dry_run', p_dry_run, 'kind', v_kind, 'key', v_key, 'shown_as', v_shown, 'confirm_word', v_word,
      'counts', v_counts, 'total', v_total, 'intake_candidates', v_cands, 'intake_erased', (v_counts ->> 'hab_intake')::bigint,
      'affiliates_unlinked', v_unlinked, 'log_id', v_log_id);
    if p_dry_run then
      raise exception using errcode = 'ZZ100', message = v_result::text;
    end if;
  exception when sqlstate 'ZZ100' then
    return sqlerrm::jsonb;       -- the dry run: every change above has been undone, only the counts come back
  end;
  return v_result;
end; $function$;

-- ── 9. grants ────────────────────────────────────────────────────────────────
revoke all on function public.course_buyer_id(text) from public, anon, authenticated;
revoke all on function public.course_buyer_stamp(timestamptz) from public, anon, authenticated;
revoke all on function public.course_buyer_compose(jsonb, jsonb, text, text, date, timestamptz) from public, anon, authenticated;
revoke all on function public.course_buyer_sync(text, jsonb) from public, anon, authenticated;
revoke all on function public.course_buyer_on_master() from public, anon, authenticated;
revoke all on function public.course_buyer_on_account() from public, anon, authenticated;
revoke all on function public.course_buyer_me() from public, anon, authenticated;
revoke all on function public.course_start_run(boolean) from public, anon, authenticated;
revoke all on function public.course_pause(int) from public, anon, authenticated;
grant execute on function public.course_start_run(boolean) to authenticated;
grant execute on function public.course_pause(int) to authenticated;

-- ── 7. backfill: every live account once (a no-op while no master exists) ────
select public.course_buyer_sync(public.course_buyer_id(a.username)) from public.tps_accounts a where lower(a.username) <> 'master';
