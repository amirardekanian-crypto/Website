-- stage169_movement.sql — Steps, Exercise and Total Movement (Option C, Amir and Codex, 2026-12-16). APPLIED to the live project 2026-12-16, after a
-- complete backup checked against the live counts (aa-backup-2026-12-16.json: 66 tables, 17,219 rows); switch-over 2026-12-17. Rehearsed first on
-- PGlite (scripts/movement-c/sql-check.mjs); the live functions' hash matched the rehearsal's.
--
-- The rules (docs/movement-section1-plan.md, the decision log; scripts/movement-c/option-c.js, the reference):
--   credit    = round(minutes × MET ÷ 3.5) × 100 for every eligible session (MET ≥ met_floor), the same with the watch on or off
--   captured  = the steps the phone or watch counted inside eligible sessions it counted: the athlete's number, else rate × minutes
--               (overlap_rate(), Codex's trial rates, docs/ref/movement-overlap-research.md), never more than the day's recorded steps
--   outside   = recorded − captured
--   progress  = outside + min(50% of that day's own target, Σ credit)          (the Steps habit, from movement_from())
--   Exercise  = Σ minutes × MET ÷ per (move_items()'s Move minutes, unchanged)
--   Total     = Exercise + outside ÷ 100                                         (no credit, no cap)
-- An estimate counts like a typed number (no pending state). A session under met_floor earns no credit and nothing is taken off for it.
--
-- What this file does
--   1. movement_from(): the switch-over, the FIRST FULL DAY after the stage is applied (set once, never moved by a re-run).
--   2. activity_log.steps_in: the athlete's own number for an activity (null = the estimate).
--   3. movement_overlap: the same for a programme or Library session (no activity_log row), one row per session. A NEW TABLE: it is added
--      to coach_erase_person() here; coach.html's BACKUP_TABLES has it; the snapshot is made again in the same commit as the apply.
--   4. overlap_rate(), movement_pref(), movement_items(), movement_day(), movement_json(): one engine, built on move_items().
--   5. hab_log_credited(): days from movement_from() score Steps by movement_day()'s progress; every day before keeps its old rule (D20).
--   6. log_activity() / edit_activity() overloads with p_steps_in; set_overlap() for programme and Library sessions.
--   7. get_five_weeks(): `steps_in` on activity rows and `mvc`, the movement days and items, for both apps. Additive.
--   8. coach_movement_days(): the coach's habit grid reads the server's days (no third copy of the arithmetic).
--   9. Step totals: from the switch-over a Steps day's fact also carries `raw` (the recorded steps) and the two readers that add steps up read it.
--  10. steps_auto_pick(): from the switch-over the usual is the median of reliable outside-exercise steps; met is the habit met on a reliable day.
-- A programme or Library session takes the device answer that stood when it was recorded (movement_pref_at(); later answers never reach it).
-- Not touched: move_steps_credit() (history), move_week() and the legacy 300 award (D4), the facts and awards before the switch-over.

begin;   -- the whole stage is one transaction: any failure, however late (a guard, a text patch found other than once), rolls everything back

do $stage169_guard$
begin
  if to_regprocedure('public.move_items(text,date,date)') is null or to_regprocedure('public.edit_activity(text,uuid,integer,text,boolean)') is null then
    raise exception 'stage169: stage168 is missing. Nothing was changed.';
  end if;
  if position('stage169' in (select prosrc from pg_proc where oid = 'public.get_five_weeks(text)'::regprocedure)) > 0 then
    return;   -- already applied: a re-run replaces this file's own functions with the same text
  end if;
  if md5((select prosrc from pg_proc where oid = 'public.get_five_weeks(text)'::regprocedure)) <> '947c98dd1ff35d45c23b079351c2a75f'
     or md5((select prosrc from pg_proc where oid = 'public.hab_log_credited(text,jsonb)'::regprocedure)) <> '579cca9a409798fc18e38397d99e9628'
     or md5((select prosrc from pg_proc where oid = 'public.move_items(text,date,date)'::regprocedure)) <> '7e9e6e4a9acf2da87a26b5d1590868e1' then
    raise exception 'stage169: get_five_weeks(), hab_log_credited() or move_items() is not the text this file was written from. Nothing was changed.';
  end if;
end $stage169_guard$;

-- ── 1. The switch-over: the first full day after this stage is applied ──────────────────────────────────────────────────────────────
do $stage169_from$
begin
  if to_regprocedure('public.movement_from()') is null then   -- set once: a re-run keeps the day it was first applied
    execute format('create function public.movement_from() returns date language sql immutable as $f$ select %L::date $f$',
                   (now() at time zone 'Europe/London')::date + 1);
  end if;
end $stage169_from$;
create or replace function public.movement_share() returns numeric language sql immutable as $$ select 0.5 $$;   -- the cap: half the day's target

-- ── 2. activity_log: the athlete's own number for steps counted during an activity ──────────────────────────────────────────────────
alter table public.activity_log add column if not exists steps_in integer;
do $stage169_chk$ begin
  if not exists (select 1 from pg_constraint where conname = 'activity_log_steps_in_range') then
    alter table public.activity_log add constraint activity_log_steps_in_range check (steps_in is null or steps_in between 0 and 100000);
  end if;
end $stage169_chk$;

-- ── 3. movement_overlap: a correction for a programme or Library session ────────────────────────────────────────────────────────────
create table if not exists public.movement_overlap (
  athlete_id text not null,
  src text not null check (src in ('plan', 'lib')),
  ref text not null,                          -- move_items()'s ref: the session_finished fact's ref, or the Library session's slug
  day date not null,
  watch boolean not null,                     -- did the phone or watch count this session's steps (the answer in force)
  steps_in integer check (steps_in is null or steps_in between 0 and 100000),   -- their own number; null = the estimate
  updated_at timestamptz not null default now(),
  orig_watch boolean,                         -- the answer that stood when the session was recorded, kept for good (never changed after)
  auto boolean not null default false,        -- true = the kept answer, not one the athlete gave (it is never an answer for other sessions)
  primary key (athlete_id, src, ref, day)
);
alter table public.movement_overlap add column if not exists orig_watch boolean;
alter table public.movement_overlap add column if not exists auto boolean not null default false;
alter table public.movement_overlap enable row level security;
drop policy if exists "coach manage movement overlap" on public.movement_overlap;
create policy "coach manage movement overlap" on public.movement_overlap for all to authenticated using (public.is_coach()) with check (public.is_coach());
revoke all on table public.movement_overlap from anon;
grant select, insert, update, delete on table public.movement_overlap to authenticated;   -- the policy decides: the coach only. Athletes write through set_overlap().
grant all on table public.movement_overlap to service_role;

do $stage169_erase$
declare
  d text := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  s_old constant text := '''activity_log'', ''steps_targets''';
  s_new constant text := '''activity_log'', ''movement_overlap'', ''steps_targets''';
  n integer;
begin
  if position('''movement_overlap''' in d) > 0 then return; end if;   -- already patched (a re-run)
  n := (length(d) - length(replace(d, s_old, ''))) / length(s_old);
  if n <> 1 then
    raise exception 'stage169: coach_erase_person() is not what this patch expects (its list found % times, not once). Nothing was changed.', n;
  end if;
  execute replace(d, s_old, s_new);
end $stage169_erase$;

-- ── 4. The engine ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- Steps a phone or watch records in a minute of each kind: Codex's TRIAL rates (docs/ref/movement-overlap-research.md), product choices, not a
-- validated correction. 0 = never counted (no step counter counts cycling or swimming). null = no rate: the athlete's own number, else nothing.
-- program.html MOVE_RATE is the phone's copy; scripts/check_twins.js holds them equal.
create or replace function public.overlap_rate(p_kind text)
returns numeric language sql immutable as $$
  select case p_kind
    -- OVERLAP_RATE_BEGIN
    when 'tennis' then 73 when 'match' then 73 when 'padel' then 60 when 'beach_tennis' then 50 when 'pickleball' then 50
    when 'squash' then 75 when 'badminton' then 70 when 'run' then 165 when 'football' then 85 when 'gym' then 15
    when 'cycling' then 0 when 'swim' then 0
    -- OVERLAP_RATE_END
    else null end
$$;

-- The athlete's remembered device answer AS IT STOOD at a moment (Codex's review, 2026-12-16: a later answer never changes an earlier session):
-- the last answer given before it, from an activity (never cycling or swimming) or a correction. A programme or Library session with no answer
-- of its own takes the answer that stood when it was recorded, frozen. No answer yet: not counted. movement_pref(): the answer now (previews).
create or replace function public.movement_pref_at(p_athlete text, p_at timestamptz)
returns boolean language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select z.w from (
      select o.watch as w, o.updated_at as at from public.movement_overlap o where o.athlete_id = p_athlete and not o.auto and o.updated_at <= p_at
      union all
      select a.watch, a.created_at from public.activity_log a where a.athlete_id = p_athlete and a.kind not in ('cycling', 'swim') and a.created_at <= p_at
    ) z order by z.at desc limit 1), false)
$function$;
create or replace function public.movement_pref(p_athlete text)
returns boolean language sql stable security definer set search_path to 'public' as $function$ select public.movement_pref_at(p_athlete, now()) $function$;

-- THE ANSWER IS KEPT PER SESSION (Codex, 2026-12-16): a timestamp alone is not enough, because editing or deleting the activity that gave the
-- answer would change it. So the moment a programme or Library session is recorded, the answer that stood is WRITTEN on its own row
-- (watch = orig_watch, auto); sessions recorded before this stage get theirs when it is applied. Later answers, edits and deletions never reach it.
create or replace function public.movement_keep(p_athlete text, p_src text, p_ref text, p_day date, p_at timestamptz)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_w boolean := public.movement_pref_at(p_athlete, p_at);
begin
  insert into public.movement_overlap (athlete_id, src, ref, day, watch, orig_watch, auto, updated_at)
  values (p_athlete, p_src, p_ref, p_day, v_w, v_w, true, p_at)
  on conflict (athlete_id, src, ref, day) do nothing;
end $function$;
create or replace function public.movement_keep_fact() returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  begin
    perform public.movement_keep(new.athlete_id, 'plan', new.ref, new.day, coalesce(new.created_at, now()));
  exception when others then
    raise warning 'stage169: the steps answer of % % was not kept: % (%). The session itself was saved.', new.athlete_id, new.ref, sqlerrm, sqlstate;
  end;
  return null;
end $function$;
create or replace function public.movement_keep_lib() returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  begin
    perform public.movement_keep(new.athlete_id, 'lib', new.slug, new.completed_on, coalesce(new.created_at, now()));
  exception when others then
    raise warning 'stage169: the steps answer of % % was not kept: % (%). The session itself was saved.', new.athlete_id, new.slug, sqlerrm, sqlstate;
  end;
  return null;
end $function$;
drop trigger if exists movement_keep_fact_trg on public.career_facts;
create trigger movement_keep_fact_trg after insert on public.career_facts for each row
  when (new.kind in ('session_finished', 'session_finished_early')) execute function public.movement_keep_fact();
drop trigger if exists movement_keep_lib_trg on public.library_sessions;
create trigger movement_keep_lib_trg after insert on public.library_sessions for each row execute function public.movement_keep_lib();
-- every session already recorded keeps the answer that stood when it was recorded (a re-run adds nothing: on conflict do nothing)
insert into public.movement_overlap (athlete_id, src, ref, day, watch, orig_watch, auto, updated_at)
select f.athlete_id, 'plan', f.ref, f.day, public.movement_pref_at(f.athlete_id, f.created_at), public.movement_pref_at(f.athlete_id, f.created_at), true, f.created_at
  from public.career_facts f where f.kind in ('session_finished', 'session_finished_early')
on conflict (athlete_id, src, ref, day) do nothing;
insert into public.movement_overlap (athlete_id, src, ref, day, watch, orig_watch, auto, updated_at)
select l.athlete_id, 'lib', l.slug, l.completed_on, public.movement_pref_at(l.athlete_id, l.created_at), public.movement_pref_at(l.athlete_id, l.created_at), true, l.created_at
  from public.library_sessions l
on conflict (athlete_id, src, ref, day) do nothing;

-- One row per session move_items() counts (never walking): its minutes, MET, Move minutes (Exercise), credit and overlap.
create or replace function public.movement_items(p_athlete text, p_from date, p_to date)
returns table(day date, src text, ref text, kind text, mins numeric, met numeric, m numeric, credit integer, counted boolean, rate numeric, steps_in integer)
language sql stable security definer set search_path to 'public' as $function$
  with k as (select public.move_rule('met_floor', 3) as floor_met),
  mi as (select * from public.move_items(p_athlete, p_from, p_to) x where x.src <> 'walk'),
  x as (
    select mi.day, case when mi.src in ('court', 'other') then 'act' else mi.src end as src, mi.ref, mi.mins, mi.met, mi.m,
           case when mi.src = 'plan' then 'gym'
                when mi.src = 'lib' then case when mi.ref in ('workouts/conditioning/steady-run', 'workouts/conditioning/run-warm-up') then 'run' else 'gym' end
                else a.kind end as kind,
           case when mi.src in ('court', 'other') then a.watch else o.watch end as watch,
           -- the answer that stood when a programme or Library session was recorded (frozen: later answers never reach it)
           case when mi.src = 'plan' then public.movement_pref_at(p_athlete, coalesce(
                  (select f.created_at from public.career_facts f where f.athlete_id = p_athlete and f.ref = mi.ref and f.kind in ('session_finished', 'session_finished_early') limit 1),
                  (mi.day + 1)::timestamptz))
                when mi.src = 'lib' then public.movement_pref_at(p_athlete, coalesce(
                  (select l.created_at from public.library_sessions l where l.athlete_id = p_athlete and l.slug = mi.ref and l.completed_on = mi.day limit 1),
                  (mi.day + 1)::timestamptz)) end as pref,
           case when mi.src in ('court', 'other') then a.steps_in else o.steps_in end as steps_in
      from mi
      left join public.activity_log a on mi.src in ('court', 'other') and a.athlete_id = p_athlete and a.id::text = mi.ref
      left join public.movement_overlap o on mi.src in ('plan', 'lib') and o.athlete_id = p_athlete and o.src = mi.src and o.ref = mi.ref and o.day = mi.day)
  select x.day, x.src, x.ref, x.kind, x.mins, x.met, x.m,
         case when x.met >= k.floor_met then (round(x.mins * x.met / 3.5) * 100)::integer else 0 end,
         x.met >= k.floor_met and coalesce(public.overlap_rate(x.kind), 1) <> 0
           and case when x.src = 'act' then coalesce(x.watch, false) else coalesce(x.watch, x.pref) end,
         public.overlap_rate(x.kind), x.steps_in
    from x, k
$function$;

-- One row per day with recorded steps or a session: the Steps habit's progress, Exercise and Total. p_log: the hab log to read the recorded
-- steps from (hab_log_credited() passes its own); null reads the stored one.
create or replace function public.movement_day(p_athlete text, p_from date, p_to date, p_log jsonb default null)
returns table(day date, recorded numeric, captured numeric, outside numeric, credit numeric, sport numeric, progress numeric, target numeric,
              exercise numeric, total numeric, est boolean, over boolean, unk boolean)
language sql stable security definer set search_path to 'public' as $function$
  with lg as (
    select coalesce(p_log, (select public.hab_log_of(ap.data, ap.athlete_id) from public.athlete_progress ap where ap.athlete_id = p_athlete)) as j),
  rec as (
    select public.career_day(e.key) as day, (e.value ->> 'steps')::numeric as s
      from lg, jsonb_each(case when jsonb_typeof(lg.j) = 'object' then lg.j else '{}'::jsonb end) e
     where e.key ~ '^\d{4}-\d{2}-\d{2}$' and jsonb_typeof(e.value -> 'steps') = 'number' and public.career_day(e.key) between p_from and p_to),
  it as (
    select i.day,
           sum(case when i.counted then coalesce(i.steps_in::numeric, round(coalesce(i.rate, 0) * i.mins)) else 0 end) as cap,
           bool_or(i.counted and i.steps_in is null and coalesce(i.rate, 0) > 0) as est,
           -- a counted session with no number and no rate (an old Other row) counts once, through the device: its credit is withheld
           sum(case when i.counted and i.steps_in is null and i.rate is null then 0 else i.credit end) as cr, sum(i.m) as ex,
           bool_or(i.counted and i.steps_in is null and i.rate is null) as unk
      from public.movement_items(p_athlete, p_from, p_to) i group by i.day),
  d as (
    select coalesce(r.day, it.day) as day, r.s, coalesce(it.cap, 0) as cap, coalesce(it.cr, 0) as cr, coalesce(it.ex, 0) as ex,
           coalesce(it.est, false) as est, coalesce(it.unk, false) as unk
      from rec r full join it on it.day = r.day),
  t as (select d.*, public.steps_target_on(p_athlete, d.day) as tg, case when d.s is null then 0 else least(d.s, d.cap) end as cp from d)
  -- outside is unknown on a day with an unknown overlap (its Total is the floor: Exercise only); Steps still reads the whole device count
  select t.day, t.s, t.cp, case when t.unk then null else t.s - t.cp end, t.cr, least(public.movement_share() * t.tg, t.cr),
         coalesce(t.s - t.cp, 0) + least(public.movement_share() * t.tg, t.cr), t.tg,
         t.ex, t.ex + case when t.unk then 0 else coalesce(t.s - t.cp, 0) / 100 end, t.est and t.s is not null, t.s is not null and t.cap > t.s, t.unk
    from t
$function$;

-- What both apps draw: the last 12 weeks of days and sessions, the rates, the remembered answer and the rules' numbers.
create or replace function public.movement_json(p_athlete text)
returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select jsonb_build_object(
    'from', public.movement_from(), 'share', public.movement_share(), 'goal', 150,
    'per', public.move_rule('per', 4), 'floor', public.move_rule('met_floor', 3), 'pref', public.movement_pref(p_athlete),
    'rates', (select jsonb_object_agg(k.k, public.overlap_rate(k.k)) from unnest(public.activity_kinds() || array['gym']) k(k)),
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', m.day, 'rec', m.recorded, 'cap', m.captured, 'out', m.outside, 'cr', m.credit,
                                                          'sp', m.sport, 'pr', m.progress, 't', m.target, 'ex', round(m.exercise, 4),
                                                          'tot', round(m.total, 4), 'est', m.est, 'over', m.over, 'unk', m.unk) order by m.day)
                        from public.movement_day(p_athlete, current_date - 83, current_date) m), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('day', i.day, 'src', i.src, 'ref', i.ref, 'kind', i.kind, 'mins', i.mins, 'met', i.met,
                                                           'm', round(i.m, 4), 'cr', i.credit, 'on', i.counted, 'rate', i.rate, 'in', i.steps_in)
                                         order by i.day, i.src, i.ref)
                         from public.movement_items(p_athlete, current_date - 83, current_date) i), '[]'::jsonb))
$function$;

revoke all on function public.movement_pref(text) from public, anon, authenticated;
revoke all on function public.movement_pref_at(text, timestamptz) from public, anon, authenticated;
revoke all on function public.movement_keep(text, text, text, date, timestamptz) from public, anon, authenticated;
grant execute on function public.movement_keep(text, text, text, date, timestamptz) to service_role;
grant execute on function public.movement_pref_at(text, timestamptz) to service_role;
revoke all on function public.movement_items(text, date, date) from public, anon, authenticated;
revoke all on function public.movement_day(text, date, date, jsonb) from public, anon, authenticated;
revoke all on function public.movement_json(text) from public, anon, authenticated;
grant execute on function public.movement_pref(text), public.movement_items(text, date, date), public.movement_day(text, date, date, jsonb),
                          public.movement_json(text) to service_role;

-- ── 5. hab_log_credited(): from movement_from(), Steps is movement_day()'s progress; every earlier day exactly as before ─────────────
create or replace function public.hab_log_credited(p_athlete text, p_log jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_log jsonb := case when jsonb_typeof(p_log) = 'object' then p_log else '{}'::jsonb end;
  v_g numeric := public.steps_global_target(); v_has boolean; r record; v_day jsonb; v_typed numeric; v_t numeric; v_cr numeric;
  v_from date := public.movement_from();   -- stage169
begin
  if p_athlete is null then return p_log; end if;
  v_has := exists (select 1 from public.steps_targets t where t.athlete_id = p_athlete);
  for r in
    select d.day, max(d.raw) as raw from (
      select c.day, c.raw from public.move_steps_credit(p_athlete) c
      union all
      select k.key::date, 0 from jsonb_object_keys(v_log) k(key)
       where v_has and k.key ~ '^\d{4}-\d{2}-\d{2}$' and jsonb_typeof(v_log -> k.key -> 'steps') = 'number'
    ) d group by d.day
  loop
    if r.day >= v_from then continue; end if;   -- stage169: scored below
    v_t := case when v_has then public.steps_target_on(p_athlete, r.day) else v_g end;
    v_cr := least(coalesce(r.raw, 0), round(v_t * public.move_cap_on(r.day)));
    if v_cr = 0 and v_t = v_g then continue; end if;
    v_day := v_log -> r.day::text;
    if jsonb_typeof(v_day) is distinct from 'object' then v_day := '{}'::jsonb; end if;
    v_typed := case when jsonb_typeof(v_day -> 'steps') = 'number' then (v_day ->> 'steps')::numeric else 0 end;
    v_log := jsonb_set(v_log, array[r.day::text], v_day || jsonb_build_object('steps', round((v_typed + v_cr) * v_g / v_t)));
  end loop;
  -- stage169: Steps = outside steps + the capped exercise credit, against the day's own target, scaled to everyone's (as before)
  for r in select m.day, m.recorded, m.progress, m.target from public.movement_day(p_athlete, v_from, current_date + 1, v_log) m loop
    if r.recorded is null and r.progress = 0 then continue; end if;   -- nothing logged and nothing earned: the day stays as it is
    if r.progress = r.recorded and r.target = v_g then continue; end if;   -- unchanged
    v_day := v_log -> r.day::text;
    if jsonb_typeof(v_day) is distinct from 'object' then v_day := '{}'::jsonb; end if;
    v_log := jsonb_set(v_log, array[r.day::text], v_day || jsonb_build_object('steps', round(r.progress * v_g / r.target)));
  end loop;
  return case when p_log is null and v_log = '{}'::jsonb then null else v_log end;
end
$function$;

-- ── 6. Writing the athlete's own number ───────────────────────────────────────────────────────────────────────────────────────────
-- log_activity() with p_steps_in: the same checks and the same retry rule (log_activity(7)), then the number. No default on p_steps_in, so a
-- call without it still finds the 7-argument function (PostgREST picks by the names it is given).
create or replace function public.log_activity(p_athlete_id text, p_id uuid, p_day date, p_kind text, p_minutes integer, p_effort text,
                                               p_watch boolean, p_steps_in integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_r jsonb; v_in integer := case when coalesce(p_watch, false) then p_steps_in end;
begin
  if v_in is not null and (v_in < 0 or v_in > 100000) then raise exception 'activity:steps'; end if;
  v_r := public.log_activity(p_athlete_id, p_id, p_day, p_kind, p_minutes, p_effort, p_watch);
  update public.activity_log set steps_in = v_in where id = p_id and athlete_id = p_athlete_id and steps_in is distinct from v_in;
  return v_r || jsonb_build_object('steps_in', v_in);
end
$function$;
revoke all on function public.log_activity(text, uuid, date, text, integer, text, boolean, integer) from public, anon;
grant execute on function public.log_activity(text, uuid, date, text, integer, text, boolean, integer) to authenticated, service_role;

create or replace function public.edit_activity(p_athlete_id text, p_id uuid, p_minutes integer, p_effort text, p_watch boolean, p_steps_in integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_r jsonb; v_in integer := case when coalesce(p_watch, false) then p_steps_in end;
begin
  if v_in is not null and (v_in < 0 or v_in > 100000) then raise exception 'activity:steps'; end if;
  v_r := public.edit_activity(p_athlete_id, p_id, p_minutes, p_effort, p_watch);   -- every check, and the 3-day window
  update public.activity_log set steps_in = v_in where id = p_id and athlete_id = p_athlete_id and steps_in is distinct from v_in;   -- the trigger re-scores
  return v_r || jsonb_build_object('steps_in', v_in);
end
$function$;
revoke all on function public.edit_activity(text, uuid, integer, text, boolean, integer) from public, anon;
grant execute on function public.edit_activity(text, uuid, integer, text, boolean, integer) to authenticated, service_role;

-- A programme or Library session's answer: p_watch null hands it back to the remembered answer. The last 3 days, like an activity.
create or replace function public.set_overlap(p_athlete_id text, p_src text, p_ref text, p_day date, p_watch boolean, p_steps_in integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_in integer := case when coalesce(p_watch, false) then p_steps_in end; v_changed text[];
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;
  if p_src is null or p_src not in ('plan', 'lib') or p_ref is null then raise exception 'overlap:session'; end if;
  if p_day is null or p_day < current_date - 3 or p_day > current_date + 1 then raise exception 'activity:day'; end if;
  if v_in is not null and (v_in < 0 or v_in > 100000) then raise exception 'activity:steps'; end if;
  if not exists (select 1 from public.move_items(p_athlete_id, p_day, p_day) m where m.src = p_src and m.ref = p_ref) then
    raise exception 'overlap:session';
  end if;
  perform public.movement_keep(p_athlete_id, p_src, p_ref, p_day, now());   -- a session with no kept answer yet gets one first (a no-op otherwise)
  if p_watch is null then   -- back to the kept answer: the one that stood when the session was recorded
    update public.movement_overlap set watch = coalesce(orig_watch, watch), steps_in = null, auto = true
     where athlete_id = p_athlete_id and src = p_src and ref = p_ref and day = p_day;
  else
    update public.movement_overlap set watch = p_watch, steps_in = v_in, auto = false, updated_at = now()
     where athlete_id = p_athlete_id and src = p_src and ref = p_ref and day = p_day;
  end if;
  -- the day's Steps, its facts and awards again, as an activity's trigger does (career_on_activity())
  perform set_config('career.changed', '', true);
  begin
    perform public.career_observe_proof(p_athlete_id);
    if public.career_catalogue_on() then
      v_changed := public.career_changed_kinds();
      if v_changed is not null then perform public.career_evaluate(p_athlete_id, v_changed, 'live'); end if;
    end if;
  exception when others then
    raise warning 'Career Mode could not read the steps answer of %: % (%). The answer itself was saved.', p_athlete_id, sqlerrm, sqlstate;
  end;
  return jsonb_build_object('src', p_src, 'ref', p_ref, 'day', p_day, 'watch', p_watch, 'steps_in', v_in);
end
$function$;
revoke all on function public.set_overlap(text, text, text, date, boolean, integer) from public, anon;
grant execute on function public.set_overlap(text, text, text, date, boolean, integer) to authenticated, service_role;

-- ── 7. get_five_weeks(): stage168's text, plus `steps_in` on activity rows and `mvc` ──────────────────────────────────────────────
create or replace function public.get_five_weeks(p_athlete_id text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare v_out jsonb;
begin
  if p_athlete_id is null or (not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id()) then
    raise exception 'not your athlete record';
  end if;

  with w as (select * from public.five_week_windows(p_athlete_id)),   -- stage127
  mi as (select w.week, m.* from w cross join lateral public.move_items(p_athlete_id, w.wfrom, w.wto) m),   -- stage168
  pdays as (select p.data -> 'workouts' -> 'days' as days from public.programs p where p.athlete_id = p_athlete_id),
  f as (
    select cf.day as d, cf.ref, cf.kind,
           case when cf.kind in ('session_finished', 'session_finished_early') then nullif(btrim(cf.value ->> 'plan_day'), '') end as pday,
           case when (cf.value ->> 'minutes') ~ '^\d{1,4}$' then (cf.value ->> 'minutes')::int end as mins,
           cf.value ->> 'slug' as slug
      from public.career_facts cf
     where cf.athlete_id = p_athlete_id and cf.void_at is null
       and cf.kind in ('session_finished', 'session_finished_early', 'library_session')
       and cf.day between (select min(w1.wfrom) from w w1) and (select max(w2.wto) from w w2)),
  fw as (
    select w.week, cardinality(w.plan) as nplan, f.*,
           (f.pday is not null and f.pday = any (w.plan)
            and row_number() over (partition by w.week, f.pday order by f.d, f.ref) = 1) as in_plan
      from f join w on f.d between w.wfrom and w.wto),
  fd as (
    select fw.week, fw.d, fw.ref as sk, fw.in_plan,
           jsonb_strip_nulls(jsonb_build_object(
             'day', fw.d, 'k', case when fw.kind = 'library_session' then 'library' else 'plan' end,
             'title', left(btrim(regexp_replace(
                case when fw.kind = 'library_session'
                     then coalesce(ls.title, 'Library session')
                     else coalesce((select coalesce(nullif(btrim(e ->> 'title'), ''), nullif(btrim(e ->> 'focusTag'), ''))
                                      from pdays pd, jsonb_array_elements(case when jsonb_typeof(pd.days) = 'array' then pd.days else '[]'::jsonb end) e
                                     where e ->> 'id' = fw.pday limit 1), case when fw.pday is not null then 'Day ' || fw.pday else 'Session' end) end,
                '\s+', ' ', 'g')), 60),
             'mins', coalesce(ls.minutes, fw.mins), 'shelf', ls.category_id, 'effort', ls.effort,   -- stage156: what they did, and how hard
             'title_fa', case when fw.kind <> 'library_session' then (   -- stage117: the plan day's Farsi twin (COM-1)
                (select nullif(btrim(e ->> 'title_fa'), '')
                   from pdays pd, jsonb_array_elements(case when jsonb_typeof(pd.days) = 'array' then pd.days else '[]'::jsonb end) e
                  where e ->> 'id' = fw.pday limit 1)) end,
             'extra', case when fw.kind <> 'library_session' and not fw.in_plan and fw.nplan > 0 then true end,   -- stage122: nplan
             'ref', case when fw.kind = 'library_session' then fw.slug else fw.ref end,   -- stage169: the session's key for set_overlap()
             'mv', (select round(m.m, 4) from mi m where m.week = fw.week and m.day = fw.d   -- stage168: its Move minutes
                       and ((fw.kind <> 'library_session' and m.src = 'plan' and m.ref = fw.ref)
                            or (fw.kind = 'library_session' and m.src = 'lib' and m.ref = fw.slug))
                     limit 1))) as j
      from fw
      left join lateral (select l.title, l.category_id, l.minutes, l.effort from public.library_sessions l
                          where fw.kind = 'library_session' and l.athlete_id = p_athlete_id and l.slug = fw.slug and l.completed_on = fw.d
                          limit 1) ls on true),
  -- stage116: what the athlete logged themself (Court Log). Never a plan session, so never in `done`.
  ad as (
    select w.week, a.day as d, 'z' || a.created_at::text || a.id::text as sk, false as in_plan,
           jsonb_build_object('day', a.day, 'k', case when a.kind in ('tennis', 'padel', 'match', 'beach_tennis', 'pickleball', 'squash', 'badminton') then 'court' else 'other' end,
                              'kind', a.kind, 'title', initcap(replace(a.kind, '_', ' ')), 'mins', a.minutes, 'effort', a.effort, 'id', a.id, 'watch', a.watch,   /* stage154 */
                              'steps_in', a.steps_in,   /* stage169 */
                              'mv', coalesce((select round(m.m, 4) from mi m where m.week = w.week and m.ref = a.id::text and m.src in ('court', 'other') limit 1), 0)) as j   /* stage168 */
      from public.activity_log a join w on a.day between w.wfrom and w.wto
     where a.athlete_id = p_athlete_id),
  items as (select * from fd union all select * from ad),
  wk as (
    select it.week, count(*) filter (where it.in_plan) as done, jsonb_agg(it.j order by it.d, it.sk) as days
      from items it group by it.week)
  select jsonb_build_object(
           'n', case when bool_or(w.is_current) then max(w.cycle_num) end,
           'from', min(w.wfrom), 'to', max(w.wto), 'current', bool_or(w.is_current), 'move', public.move_meta(p_athlete_id),
           'weeks', coalesce(jsonb_agg(jsonb_build_object(
                      'w', w.week, 'from', w.wfrom, 'to', w.wto, 'plan', cardinality(w.plan), 'done', coalesce(wk.done, 0),
                      'held', w.cycle_num is not null and w.cweek is not null
                              and exists (select 1 from public.career_facts h
                                           where h.athlete_id = p_athlete_id and h.kind = 'week_held' and h.void_at is null
                                             and h.ref = 'c' || w.cycle_num || '|w' || w.cweek),
                      'now', current_date between w.wfrom and w.wto,
                      'days', coalesce(wk.days, '[]'::jsonb), 'move', public.move_week(p_athlete_id, w.wfrom, w.wto),
                      -- stage168: each day's walking, as move_items() counted it (typed steps, the steps taken off, its minutes)
                      'walk', coalesce((select jsonb_agg(jsonb_build_object('day', m.day, 'steps', round(m.steps), 'over', round(m.over), 'mv', round(m.m, 4)) order by m.day)
                                          from mi m where m.week = w.week and m.src = 'walk'), '[]'::jsonb)) order by w.week), '[]'::jsonb),
           -- stage122: the Court Log rows the Steps credit is worked from, whatever the weeks
           'acts', coalesce((select jsonb_agg(jsonb_build_object('day', a.day, 'kind', a.kind, 'mins', a.minutes, 'effort', a.effort, 'id', a.id, 'watch', a.watch,
                                                                 'steps_in', a.steps_in,   /* stage169 */
                                                                 'told', exists (select 1 from public.crew_posts cp where cp.athlete_id = a.athlete_id and cp.client_key = a.id))   -- stage126
                                              order by a.day, a.created_at)
                               from public.activity_log a
                              where a.athlete_id = p_athlete_id
                                and a.day >= greatest(public.move_credit_from(), current_date - 70)), '[]'::jsonb))
    into v_out
    from w left join wk on wk.week = w.week
  having count(*) > 0;

  if v_out is not null then v_out := v_out || jsonb_build_object('mvc', public.movement_json(p_athlete_id)); end if;   -- stage169
  return v_out;
end
$function$;

-- ── 8. The coach's habit grid: the server's days, for every athlete, from the switch-over (31 days at most per call) ─────────────
create or replace function public.coach_movement_days(p_from date, p_to date)
returns table(athlete_id text, day date, recorded numeric, captured numeric, outside numeric, credit numeric, progress numeric, target numeric, est boolean)
language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 31 then raise exception 'movement:range'; end if;
  return query
    select ap.athlete_id, m.day, m.recorded, m.captured, m.outside, m.credit, m.progress, m.target, m.est
      from public.athlete_progress ap
      cross join lateral public.movement_day(ap.athlete_id, greatest(p_from, public.movement_from()), p_to) m;
end
$function$;
revoke all on function public.coach_movement_days(date, date) from public, anon;
grant execute on function public.coach_movement_days(date, date) to authenticated, service_role;

-- ── 9. Step totals count RECORDED steps, from the switch-over (D10; Codex's review, 2026-12-16) ────────────────────────────────────
-- The Steps habit's day (habit_done) keeps `v`, the number that counts for done, streaks and XP. From movement_from() its value also carries `raw`:
-- the steps the athlete recorded that day (0 when only an exercise credit counted). The two readers that ADD steps up (career_measures() 'sum':
-- the 250,000 and 1,000,000; career_measure_more() 'msumh': the month's 100K-300K) read `raw` where it is and `v` where it is not, so every fact
-- before the switch-over, and every award already minted, stays exactly as it was. Text patches, each found once or nothing changes.
create or replace function public.movement_raw(p_raw jsonb, p_day date, p_hid text)
returns jsonb language sql stable set search_path to 'public' as $function$
  select case when p_hid = 'steps' and p_day >= public.movement_from()
              then jsonb_build_object('raw', case when jsonb_typeof(p_raw -> p_day::text -> 'steps') = 'number' then (p_raw -> p_day::text ->> 'steps')::numeric else 0 end)
              else '{}'::jsonb end
$function$;
do $stage169_totals$
declare
  d text; n integer;
  procedure_patch constant text[][] := array[
    array['public.career_observe_proof(text)', 'v_data jsonb; v_log jsonb; v_cfg jsonb; v_want jsonb;', 'v_data jsonb; v_log jsonb; v_cfg jsonb; v_want jsonb; v_raw jsonb;   -- stage169'],
    array['public.career_observe_proof(text)', '  if jsonb_typeof(v_log) is distinct from ''object'' then v_log := ''{}''::jsonb; end if;',
          '  if jsonb_typeof(v_log) is distinct from ''object'' then v_log := ''{}''::jsonb; end if;' || chr(10) || '  v_raw := public.hab_log_of(v_data, p_athlete);   -- stage169: the recorded steps, for the step totals'],
    array['public.career_observe_proof(text)', '''value'', jsonb_build_object(''v'', hv.v)) as x', '''value'', jsonb_build_object(''v'', hv.v) || public.movement_raw(v_raw, hv.d, hv.hid)) as x'],
    array['public.career_measure_more(text,jsonb,text)', 'when v_pre = ''msumh'' then coalesce(public.career_num(f.value -> ''v''), 0)',
          'when v_pre = ''msumh'' then coalesce(public.career_num(coalesce(f.value -> ''raw'', f.value -> ''v'')), 0)'],
    array['public.career_measures(text,jsonb,text[])', 'select f.day as d, f.ref, (f.value ->> ''v'')::numeric as val from public.career_facts f',
          'select f.day as d, f.ref, coalesce(f.value ->> ''raw'', f.value ->> ''v'')::numeric as val from public.career_facts f']];
  i integer;
begin
  for i in 1 .. array_length(procedure_patch, 1) loop
    d := pg_get_functiondef(procedure_patch[i][1]::regprocedure);
    if position(procedure_patch[i][3] in d) > 0 then continue; end if;   -- already patched (a re-run)
    n := (length(d) - length(replace(d, procedure_patch[i][2], ''))) / length(procedure_patch[i][2]);
    if n <> 1 then
      raise exception 'stage169: % is not what this patch expects (found % times, not once): %. Nothing was changed.', procedure_patch[i][1], n, left(procedure_patch[i][2], 60);
    end if;
    execute replace(d, procedure_patch[i][2], procedure_patch[i][3]);
  end loop;
end $stage169_totals$;

-- ── 10. Your Number adapts to RELIABLE OUTSIDE-EXERCISE steps, from the switch-over (D10) ──────────────────────────────────────────
-- stage127's rule, unchanged before the switch-over. From it only RELIABLE days count: a recorded count with every overlap the athlete's own
-- number (no estimate, no unknown overlap). Their usual is the median of those days' outside-exercise steps, and a day is "met" when its
-- outside-exercise steps alone reach the target, so exercise credit never raises the target by itself (D10; Codex, 2026-12-16). Never down by itself.
do $stage169_auto_guard$
begin
  if position('stage169' in (select prosrc from pg_proc where oid = 'public.steps_auto_pick(text,date,boolean)'::regprocedure)) = 0
     and md5((select prosrc from pg_proc where oid = 'public.steps_auto_pick(text,date,boolean)'::regprocedure)) <> 'ac02d8320d0ba05fdd90addf466d8a05' then
    raise exception 'stage169: steps_auto_pick() is not the text this file was written from. Nothing was changed.';
  end if;
end $stage169_auto_guard$;
create or replace function public.steps_auto_pick(p_athlete text, p_day date, p_force boolean default false)
returns integer
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_lg jsonb; v_raw jsonb; v_vals numeric[]; v_n integer; v_usual numeric; v_sug integer; v_cur record; v_met integer;
  v_from date := public.movement_from();   -- stage169
begin
  select public.hab_log_of(ap.data, ap.athlete_id) into v_lg from public.athlete_progress ap where ap.athlete_id = p_athlete;
  if jsonb_typeof(v_lg) is distinct from 'object' then v_lg := '{}'::jsonb; end if;
  v_raw := v_lg;
  -- their usual: the median of the last 14 days before p_day: the typed steps before the switch-over, the reliable outside steps from it
  select array_agg(x.s order by x.s) into v_vals from (
    select (v_raw -> g.d::date::text ->> 'steps')::numeric as s
      from generate_series(p_day - 14, p_day - 1, interval '1 day') g(d)
     where g.d::date < v_from and jsonb_typeof(v_raw -> g.d::date::text -> 'steps') = 'number' and (v_raw -> g.d::date::text ->> 'steps')::numeric > 0
    union all
    select m.outside from public.movement_day(p_athlete, greatest(p_day - 14, v_from), p_day - 1, v_raw) m
     where m.recorded is not null and not m.unk and not m.est and m.outside > 0) x;
  v_n := coalesce(cardinality(v_vals), 0);
  select t.steps, t.source, t.from_day into v_cur from public.steps_targets t
   where t.athlete_id = p_athlete and t.from_day <= p_day order by t.from_day desc limit 1;
  if v_cur.source = 'coach' and not p_force then return null; end if;
  if v_n < 7 then return null; end if;
  v_usual := case when v_n % 2 = 1 then v_vals[(v_n + 1) / 2] else (v_vals[v_n / 2] + v_vals[v_n / 2 + 1]) / 2 end;
  v_sug := least(12000, greatest(6000, (round(round(v_usual) * 1.1 / 500) * 500)::integer));   -- coach.html stepsSuggestC()
  if v_cur.steps is null or v_cur.source = 'coach' then return v_sug; end if;
  -- met on 5 of the last 7 days: up by at least 500; never down by itself. Before the switch-over as scored; from it, a reliable day whose
  -- outside-exercise steps alone reach that day's target (the credit is left out).
  v_lg := public.hab_log_credited(p_athlete, v_lg);
  if jsonb_typeof(v_lg) is distinct from 'object' then v_lg := '{}'::jsonb; end if;
  select (select count(*)
            from generate_series(p_day - 7, p_day - 1, interval '1 day') g(d)
           where g.d::date < v_from and jsonb_typeof(v_lg -> g.d::date::text -> 'steps') = 'number'
             and (v_lg -> g.d::date::text ->> 'steps')::numeric >= public.steps_global_target())
       + (select count(*) from public.movement_day(p_athlete, greatest(p_day - 7, v_from), p_day - 1, v_raw) m
           where m.recorded is not null and not m.unk and not m.est and m.outside >= m.target)
    into v_met;
  if v_met >= 5 then
    return nullif(least(12000, greatest(v_cur.steps + 500, v_sug)), v_cur.steps);
  end if;
  return null;
end $function$;

do $stage169_check$
begin
  if to_regclass('public.movement_overlap') is null then raise exception 'stage169: movement_overlap is missing'; end if;
  if position('''movement_overlap''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) = 0 then
    raise exception 'stage169: coach_erase_person() does not know movement_overlap';
  end if;
  if position('stage169' in pg_get_functiondef('public.get_five_weeks(text)'::regprocedure)) = 0 then raise exception 'stage169: get_five_weeks() is not the new text'; end if;
  raise notice 'stage169: applied, switch-over %', public.movement_from();
end
$stage169_check$;

commit;
