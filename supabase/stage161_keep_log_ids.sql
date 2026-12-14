-- ============================================================================
--  STAGE 161 — A SESSION RESUBMITTED WITHOUT exId KEEPS THE exId IT HAD
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage160.
--  Safe to re-run: create or replace only; no table or column changes, nothing to back up.
--
--  Records Phase 1A, 2026-12-13 (Codex's risk A). Phones now write `exId` beside `ex` in every
--  log entry and in every circuit item. An older app (or a session queued before the update)
--  resubmits the same session WITHOUT exId; save_session() then replaced the stored log and
--  every id was lost.
--
--  1. public.log_keep_ids(p_new, p_old) — immutable. For the entry at position i of the new log it
--     copies `exId` from the OLD entry at the same position, and only when ALL hold (never guess):
--       - the new entry has no exId (a supplied id, valid or not, is never overwritten);
--       - the old entry has a non-empty string exId; same `ex`; same `block`;
--       - same type: `circuit` and `test` equal (a missing flag counts as false);
--       - standard/test entry: `sets` exactly equal (jsonb equality);
--       - circuit: same `rounds`, same number of items, every item's `name` equal at its index;
--         then each item takes the old item's exId at the same index when it has none and the
--         old one has a non-empty string.
--     A circuit whose parent exId differs from the old one's (both non-empty) carries no child id from
--     the old circuit at all; a child id the new entry supplies itself is always kept.
--     If the two logs differ in length, or either is not an array, nothing is copied. Every other
--     key and the entry order stay exactly as sent; entries are never added or removed.
--  2. save_session() is today's function (schema_snapshot.sql) with ONE line changed: in the update
--     branch, when the coach is not replacing the log,
--       log = public.log_keep_ids(coalesce(excluded.log, session_history.log), session_history.log)
--     A null new log still keeps the stored one. A coach replacement (replace_log) is untouched.
--  Same grants as before.
--
--  ROLLBACK: re-run today's save_session() from schema_snapshot.sql (its log line is
--  `log = case when v_replace then excluded.log else coalesce(excluded.log, session_history.log) end`),
--  then `drop function public.log_keep_ids(jsonb, jsonb);`. Logs already merged keep their ids (harmless).
--  Rehearsed on PGlite: node scripts/career/rehearse_identity.mjs
-- ============================================================================

begin;

create or replace function public.log_keep_ids(p_new jsonb, p_old jsonb)
returns jsonb
language plpgsql immutable
set search_path to 'public'
as $f$
declare
  v_out jsonb := '[]'::jsonb;
  n jsonb; o jsonb; i int; k int;
  v_items jsonb; v_ok boolean;
begin
  if p_new is null or p_old is null
     or jsonb_typeof(p_new) <> 'array' or jsonb_typeof(p_old) <> 'array'
     or jsonb_array_length(p_new) <> jsonb_array_length(p_old) then
    return p_new;
  end if;
  for i in 0 .. jsonb_array_length(p_new) - 1 loop
    n := p_new -> i; o := p_old -> i;
    if jsonb_typeof(n) = 'object' and jsonb_typeof(o) = 'object'
       and n->'ex' is not distinct from o->'ex'
       and n->'block' is not distinct from o->'block'
       and coalesce(n->'circuit', 'false'::jsonb) = coalesce(o->'circuit', 'false'::jsonb)
       and coalesce(n->'test', 'false'::jsonb) = coalesce(o->'test', 'false'::jsonb) then
      if coalesce(n->'circuit', 'false'::jsonb) = 'true'::jsonb then
        -- circuit: the parent must correspond (rounds, item count, item names), then each item
        v_ok := n->'rounds' is not distinct from o->'rounds'
                and jsonb_typeof(n->'items') = 'array' and jsonb_typeof(o->'items') = 'array'
                and jsonb_array_length(n->'items') = jsonb_array_length(o->'items');
        if v_ok then
          for k in 0 .. jsonb_array_length(n->'items') - 1 loop
            if jsonb_typeof(n->'items'->k) <> 'object' or jsonb_typeof(o->'items'->k) <> 'object'
               or (n->'items'->k->'name') is distinct from (o->'items'->k->'name') then
              v_ok := false; exit;
            end if;
          end loop;
        end if;
        -- both circuits carry a parent exId and they differ: a different exercise, so no child id comes from the old one
        if v_ok and jsonb_typeof(n->'exId') = 'string' and (n->>'exId') <> ''
           and jsonb_typeof(o->'exId') = 'string' and (o->>'exId') <> ''
           and (n->>'exId') <> (o->>'exId') then
          v_ok := false;
        end if;
        if v_ok then
          v_items := '[]'::jsonb;
          for k in 0 .. jsonb_array_length(n->'items') - 1 loop
            if not (n->'items'->k ? 'exId') and jsonb_typeof(o->'items'->k->'exId') = 'string' and (o->'items'->k->>'exId') <> '' then
              v_items := v_items || jsonb_build_array((n->'items'->k) || jsonb_build_object('exId', o->'items'->k->'exId'));
            else
              v_items := v_items || jsonb_build_array(n->'items'->k);
            end if;
          end loop;
          n := n || jsonb_build_object('items', v_items);
        end if;
      else
        v_ok := n->'sets' = o->'sets' and n->'sets' is not null;
      end if;
      if v_ok and not (n ? 'exId') and jsonb_typeof(o->'exId') = 'string' and (o->>'exId') <> '' then
        n := n || jsonb_build_object('exId', o->'exId');
      end if;
    end if;
    v_out := v_out || jsonb_build_array(n);
  end loop;
  return v_out;
end $f$;

create or replace function public.save_session(p_athlete_id text, p_athlete_name text, p_day integer, p_completed_on date, p_session jsonb, p_key text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_expected text;
        v_replace boolean := public.is_coach() and coalesce((p_session->>'replace_log')::boolean, false);
begin
  select secret_key into v_expected from public.athlete_keys where athlete_id = p_athlete_id;
  if not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id() and (v_expected is null or p_key is null or p_key is distinct from v_expected) then
    raise exception 'invalid athlete key';
  end if;
  insert into public.session_history
    (athlete_id, athlete_name, day, completed_on, status, session_rpe,
     duration_min, readiness, day_note, focus, summary, log, updated_at, fin)
  values (
    p_athlete_id, p_athlete_name, p_day, p_completed_on,
    p_session->>'status', round(nullif(p_session->>'session_rpe','')::numeric)::int,
    round(nullif(p_session->>'duration_min','')::numeric)::int, p_session->'readiness',
    p_session->>'day_note', p_session->>'focus', p_session->>'summary',
    case when jsonb_typeof(p_session->'log') = 'array' then p_session->'log' end,
    now(),
    /* stage99: the phone's local finish time, "H:MM" or "HH:MM"; anything else is dropped */ case when (p_session->>'fin') ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' then lpad(p_session->>'fin', 5, '0') end)
  on conflict (athlete_id, day, completed_on) do update
    set athlete_name = excluded.athlete_name, status = excluded.status,
        session_rpe = excluded.session_rpe, duration_min = excluded.duration_min,
        readiness = excluded.readiness, day_note = excluded.day_note,
        focus = excluded.focus, summary = excluded.summary,
        log = case when v_replace then excluded.log else public.log_keep_ids(coalesce(excluded.log, session_history.log), session_history.log) end,   /* stage161: ids the old copy had survive an app that writes none */
        coach_status = case
          when not public.is_coach()
           and ((coalesce(btrim(excluded.day_note), '') <> '' and excluded.day_note is distinct from session_history.day_note)
             or (public.session_ex_notes(excluded.log, excluded.summary) <> ''
             and public.session_ex_notes(excluded.log, excluded.summary)
                 is distinct from public.session_ex_notes(session_history.log, session_history.summary))) then 'new'
          else session_history.coach_status end,
        -- stage60: the phone re-sending a session the coach hid leaves it hidden; the coach saving over it brings it back.
        hidden_at = case when public.is_coach() then null else session_history.hidden_at end,
        hidden_by = case when public.is_coach() then null else session_history.hidden_by end,
        fin = coalesce(session_history.fin, excluded.fin),   /* stage99: the first finish time stays */
        updated_at = now();
end; $function$;

revoke all on function public.save_session(p_athlete_id text, p_athlete_name text, p_day integer, p_completed_on date, p_session jsonb, p_key text) from public, anon, authenticated, service_role;
grant execute on function public.save_session(p_athlete_id text, p_athlete_name text, p_day integer, p_completed_on date, p_session jsonb, p_key text) to anon, authenticated, service_role;
revoke all on function public.log_keep_ids(jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.log_keep_ids(jsonb, jsonb) to service_role;   -- only save_session() (security definer) calls it; no client needs it

commit;
