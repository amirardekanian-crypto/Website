-- ============================================================================
--  STAGE 162 — A PERSONAL RECORD SAVED WITHOUT exId KEEPS THE exId IT HAD
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage161.
--  Safe to re-run: create or replace only; no table or column changes, nothing to back up.
--
--  Records Phase 1A, 2026-12-13 (Codex). The phone keeps its Personal Records as ONE key,
--  `<athlete_id>_1rm`, inside the progress blob (athlete_progress.data), and save_progress() replaces
--  a key wholesale (`data = (athlete_progress.data - v_drop) || excluded.data`). New phones write
--  `exId` on new entries. An OLDER app merges the list keeping its own copy on a tie (automatic
--  entries all have t: 0) and pushes it WITHOUT exId, so the stored exId was lost.
--
--  1. public.recs_keep_ids(p_new, p_old) — immutable. The value is a JSON string holding an array, or
--     the array itself; each side is parsed, and if either is not an array after parsing p_new comes
--     back untouched. For each incoming entry with NO exId key that is not a deletion marker (`del`
--     truthy: never touched), it looks at the stored entries that are not deletion markers and have a
--     non-empty string exId, and carries that exId only when EXACTLY ONE of them has: the same lift
--     (exact string), the same d, the same unit (u 'lb' / 'plates', else kg), the same source (`auto`
--     truthy equal, `test` truthy equal), and the same kg, w, r, rpe and t (jsonb equal, a missing key
--     equals a missing key). Two matches is ambiguous: no id. Entries are never added, removed or
--     reordered, no other field changes, an omitted record is never restored, a deleted one never
--     comes back (a deletion marker is neither a source nor a target). If nothing was carried p_new
--     is returned EXACTLY as it came (a string stays the identical string); otherwise the result is in
--     the shape it came in (a string: the array as text; an array: the array).
--  2. save_progress() is today's function (schema_snapshot.sql) with ONE step added: when the incoming
--     data and the stored row both hold the key `p_athlete_id || '_1rm'`, the incoming value goes
--     through recs_keep_ids(incoming, stored) before the merge. The key check, p_drop, every other
--     key and the upsert are unchanged (there is no separate coach path in this function). Same grants.
--
--  ROLLBACK: re-run today's save_progress() from schema_snapshot.sql (no pre-merge step; `values (...,
--  p_data, ...)` and `excluded.data`), then `drop function public.recs_keep_ids(jsonb, jsonb);`.
--  Lists already merged keep their ids (harmless).
--  Rehearsed on PGlite: node scripts/career/rehearse_record_ids.mjs
-- ============================================================================

begin;

create or replace function public.recs_keep_ids(p_new jsonb, p_old jsonb)
returns jsonb
language plpgsql immutable
set search_path to 'public'
as $f$
declare
  v_new jsonb; v_old jsonb; v_str boolean;
  v_out jsonb := '[]'::jsonb;
  v_changed boolean := false;
  n jsonb; o jsonb; i int; j int; hits int; v_id jsonb;
begin
  if p_new is null or p_old is null then return p_new; end if;
  v_str := jsonb_typeof(p_new) = 'string';
  begin
    v_new := case when v_str then (p_new #>> '{}')::jsonb else p_new end;
    v_old := case when jsonb_typeof(p_old) = 'string' then (p_old #>> '{}')::jsonb else p_old end;
  exception when others then
    return p_new;
  end;
  if jsonb_typeof(v_new) is distinct from 'array' or jsonb_typeof(v_old) is distinct from 'array' then
    return p_new;
  end if;
  for i in 0 .. jsonb_array_length(v_new) - 1 loop
    n := v_new -> i;
    if jsonb_typeof(n) = 'object' and not (n ? 'exId')
       and coalesce(n->'del', 'false'::jsonb) not in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb) then
      hits := 0; v_id := null;
      for j in 0 .. jsonb_array_length(v_old) - 1 loop
        o := v_old -> j;
        if jsonb_typeof(o) = 'object'
           and coalesce(o->'del', 'false'::jsonb) not in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb)
           and jsonb_typeof(o->'exId') = 'string' and (o->>'exId') <> ''
           and (n->'lift') is not distinct from (o->'lift')
           and (n->'d') is not distinct from (o->'d')
           and (case when n->>'u' in ('lb', 'plates') then n->>'u' else 'kg' end)
               = (case when o->>'u' in ('lb', 'plates') then o->>'u' else 'kg' end)
           and (coalesce(n->'auto', 'false'::jsonb) in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb))
               = (coalesce(o->'auto', 'false'::jsonb) in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb))
           and (coalesce(n->'test', 'false'::jsonb) in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb))
               = (coalesce(o->'test', 'false'::jsonb) in ('true'::jsonb, '1'::jsonb, '"true"'::jsonb, '"1"'::jsonb))
           and (n->'kg') is not distinct from (o->'kg')
           and (n->'w') is not distinct from (o->'w')
           and (n->'r') is not distinct from (o->'r')
           and (n->'rpe') is not distinct from (o->'rpe')
           and (n->'t') is not distinct from (o->'t') then
          hits := hits + 1; v_id := o->'exId';
        end if;
      end loop;
      if hits = 1 then
        n := n || jsonb_build_object('exId', v_id);
        v_changed := true;
      end if;
    end if;
    v_out := v_out || jsonb_build_array(n);
  end loop;
  if not v_changed then return p_new; end if;
  return case when v_str then to_jsonb(v_out::text) else v_out end;
end $f$;

create or replace function public.save_progress(p_athlete_id text, p_athlete_name text, p_data jsonb, p_key text DEFAULT NULL::text, p_drop text[] DEFAULT NULL::text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_expected text;
  v_drop     text[];
  v_data     jsonb := p_data;
  v_rk       text := p_athlete_id || '_1rm';
  v_old      jsonb;
begin
  select secret_key into v_expected from public.athlete_keys where athlete_id = p_athlete_id;
  if not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id() and (v_expected is null or p_key is null or p_key is distinct from v_expected) then
    raise exception 'invalid athlete key';
  end if;

  select coalesce(array_agg(k), '{}'::text[])
    into v_drop
    from unnest(coalesce(p_drop, '{}'::text[])) as k
   where left(k, length(p_athlete_id) + 1) =  p_athlete_id || '_'
     and left(k, length(p_athlete_id) + 5) <> p_athlete_id || '_hab_';

  /* stage162: Personal Records an older app saved without exId keep the exId the stored list had */
  if jsonb_typeof(v_data) = 'object' and v_data ? v_rk then
    select data -> v_rk into v_old from public.athlete_progress where athlete_id = p_athlete_id;
    if v_old is not null then
      v_data := jsonb_set(v_data, array[v_rk], public.recs_keep_ids(v_data -> v_rk, v_old));
    end if;
  end if;

  insert into public.athlete_progress (athlete_id, athlete_name, data, updated_at)
  values (p_athlete_id, p_athlete_name, v_data, now())
  on conflict (athlete_id) do update
    set athlete_name = excluded.athlete_name,
        data         = (athlete_progress.data - v_drop) || excluded.data,
        updated_at   = now();
end;
$function$;

revoke all on function public.save_progress(p_athlete_id text, p_athlete_name text, p_data jsonb, p_key text, p_drop text[]) from public, anon, authenticated, service_role;
grant execute on function public.save_progress(p_athlete_id text, p_athlete_name text, p_data jsonb, p_key text, p_drop text[]) to anon, authenticated, service_role;
revoke all on function public.recs_keep_ids(jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.recs_keep_ids(jsonb, jsonb) to service_role;   -- only save_progress() (security definer) calls it; no client needs it

commit;
