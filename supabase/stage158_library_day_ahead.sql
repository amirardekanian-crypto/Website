-- ============================================================================
--  STAGE 158 — A LIBRARY DONE AFTER MIDNIGHT IN IRAN IS ACCEPTED
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage157.
--  Safe to re-run: one create or replace.
--
--  Logic audit B-1 (2026-12-10, Amir's yes to the "Now" items): the phone sends
--  its own day (ymdLocal()), and the server's current_date is UTC. Between 00:00
--  and 03:30 in Tehran the phone's day is the server's tomorrow, so
--  log_library_session() refused it with "completed_on must be within the last
--  7 days", and the phone dropped the Done as if it were sent (_lsqSend()).
--  Every other dated save already takes current_date + 1 (save_activity,
--  move credit, the crew's day, From Amir): this one now does too.
--  A date further ahead has its own message, so the phone can tell "not yet"
--  from "too old" (it keeps the first and drops only the second).
--  The function is otherwise stage156's, word for word.
--
--  Nothing new to back up: no table or column changes.
-- ============================================================================

begin;

create or replace function public.log_library_session(
  p_athlete_id text, p_slug text, p_on date default null,
  p_minutes integer default null, p_effort text default null, p_rpe integer default null,
  p_log jsonb default null, p_summary text default null)
 returns table(logged_on date, counted_as text, workout_title text)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_item   jsonb;
  v_cat    text;
  v_when   date := coalesce(p_on, current_date);
  v_late   boolean;
  v_counts text;
  v_title  text;
  v_dur    int;
begin
  if not public.is_coach() and p_athlete_id is distinct from public.current_athlete_id() then
    raise exception 'not your athlete record';
  end if;
  if p_slug is null or btrim(p_slug) = '' then
    raise exception 'slug required';
  end if;
  -- Stage158: the phone's day may be one ahead of the server's UTC day (Tehran is UTC+3:30).
  if v_when > current_date + 1 then
    raise exception 'completed_on is ahead of today';
  end if;
  if v_when < current_date - 7 then
    raise exception 'completed_on must be within the last 7 days';
  end if;
  v_late := v_when < current_date - 1;
  if p_effort is not null and p_effort not in ('easy', 'normal', 'hard') then raise exception 'effort is easy, normal or hard'; end if;
  if p_minutes is not null and (p_minutes < 1 or p_minutes > 600) then raise exception 'minutes must be 1-600'; end if;
  if p_rpe is not null and (p_rpe < 1 or p_rpe > 10) then raise exception 'rpe must be 1-10'; end if;
  if p_log is not null and (jsonb_typeof(p_log) <> 'array' or octet_length(p_log::text) > 60000) then raise exception 'log must be an array under 60 KB'; end if;

  select l.data, l.category_id into v_item, v_cat
  from public.library l
  where l.slug = p_slug and l.kind = 'workout' and l.published;

  if v_item is null then
    raise exception 'no published workout at that slug';
  end if;

  -- Whitelist, not a cast (stage28): anything unrecognised counts for nothing. A late row counts for nothing new.
  v_counts := case when v_late then null else
                case v_item ->> 'countsAs'
                  when 'strength' then 'strength'
                  when 'mobility' then 'mobility'
                  when 'breathe'  then 'breathe'
                  else null
                end
              end;
  v_title  := v_item ->> 'title';
  v_dur    := nullif(regexp_replace(coalesce(v_item ->> 'duration', ''), '\D', '', 'g'), '')::int;

  insert into public.library_sessions as s
    (athlete_id, slug, completed_on, counts_as, title, category_id, duration_min, minutes, effort, session_rpe, log, summary)
  values
    (p_athlete_id, p_slug, v_when, v_counts, v_title, v_cat, v_dur, p_minutes, p_effort, p_rpe, p_log, nullif(btrim(coalesce(p_summary, '')), ''))
  on conflict (athlete_id, slug, completed_on) do update
    set counts_as    = case when v_late then s.counts_as else excluded.counts_as end,
        title        = excluded.title,
        category_id  = excluded.category_id,
        duration_min = excluded.duration_min,
        minutes      = coalesce(excluded.minutes, s.minutes),
        effort       = coalesce(excluded.effort, s.effort),
        session_rpe  = coalesce(excluded.session_rpe, s.session_rpe),
        log          = coalesce(excluded.log, s.log),
        summary      = coalesce(excluded.summary, s.summary);

  return query select v_when, (select x.counts_as from public.library_sessions x where x.athlete_id = p_athlete_id and x.slug = p_slug and x.completed_on = v_when), v_title;
end;
$function$;

revoke all on function public.log_library_session(text, text, date, integer, text, integer, jsonb, text) from public, anon, authenticated, service_role;
grant execute on function public.log_library_session(text, text, date, integer, text, integer, jsonb, text) to anon, authenticated, service_role;

commit;
