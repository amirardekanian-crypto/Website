-- stage157_athlete_reports.sql — "Hurts, or can't do it?": a problem reported mid-session reaches Amir like everything else (2026-12-10)
--
-- Amir, 2026-12-10: pain or "I can't do this one" mid-session is REPORTED to him, "they should report to me and i change the movements".
-- The app never swaps an exercise or offers an easier one. How he receives it: "it should be like those info i receive in my website, i
-- receive a notification anyway. this is just simpler for me to see and easier for my client to report". Direction A on the board
-- (https://claude.ai/artifact/THWzgmqD91aiqzqxfEhLJ4).
--
-- What it does:
--   1. public.athlete_reports: one row per report. A PERSON'S DATA (a body part that hurts): in BACKUP_TABLES, the snapshot and
--      coach_erase_person()'s list the same day (this stage patches the list). The coach reads every row (RLS: is_coach()); the athlete
--      writes only through report_send() and never reads the table (the phone keeps its own "Told Amir" note).
--   2. report_send(): the athlete's one call. It writes a row for current_athlete_id() only. The phone sends a random id (p_cid) with
--      every try, so a try that reached the server but lost its answer gets the same row back, never a second report.
--   3. A trigger AFTER INSERT rings the coach's doorbell (stage123): one line in coach_inbox (kind 'report', ref = the row's id,
--      athlete_id set, so coach_erase_person() clears it), and coach_push_fire() at once, inside coach_inbox_add()'s exception block.
--      A ring can never stop a report from being saved.
--   4. coach_push_words() learns the kind: "Alex R.: knee hurts · Barbell Back Squat, set 2", the note under it, opening that athlete.
--
-- There is no Done button and no reply: Amir changes the movement his usual way (/program-edit). coach.html shows the report in Came in
-- and on the athlete's page, and Needs you holds it until the programme is changed after it, or for 7 days.
-- Rollback: scripts/rollback_stage157.sql. Safe to re-run.

do $stage157_guard$
begin
  if to_regprocedure('public.current_athlete_id()') is null or to_regprocedure('public.is_coach()') is null
     or to_regprocedure('public.coach_inbox_add(text,text,text)') is null or to_regclass('public.coach_inbox') is null
     or to_regprocedure('public.coach_push_words(text,text)') is null
     or to_regprocedure('public.coach_erase_person(text,text,text,uuid[],boolean)') is null then
    raise exception 'stage157: current_athlete_id(), is_coach(), the doorbell (stage123) or coach_erase_person() is missing. Nothing was changed.';
  end if;
end $stage157_guard$;

-- ── 1. The table ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.athlete_reports (
  id           uuid primary key default gen_random_uuid(),
  cid          text not null unique check (char_length(cid) between 8 and 64),     -- the phone's id for this report: a retry gets the same row
  athlete_id   text not null,
  created_at   timestamptz not null default now(),
  day          integer check (day between 0 and 99),                                -- the programme day it was reported in
  exercise     text not null check (char_length(exercise) between 1 and 160),       -- the card's name, as the athlete saw it
  ex_id        text check (char_length(ex_id) <= 80),                               -- its Spine id, when the card has one
  set_no       smallint check (set_no between 1 and 50),                            -- the set they were on
  kind         text not null check (kind in ('hurts', 'no_kit', 'too_hard', 'other')),
  body_part    text check (body_part in ('ankle & calf', 'knee', 'hip & groin', 'quad', 'hamstring', 'low back', 'shoulder', 'elbow & wrist', 'other')),
  note         text check (char_length(note) <= 280),
  session_date date,                                                                -- the session's day on the phone
  lang         text not null default 'en' check (lang in ('en', 'fa')),
  check (kind = 'hurts' or body_part is null)                                       -- "Where?" is asked only when it hurts
);
create index if not exists athlete_reports_athlete on public.athlete_reports (athlete_id, created_at desc);
alter table public.athlete_reports enable row level security;
drop policy if exists "coach reads athlete reports" on public.athlete_reports;
create policy "coach reads athlete reports" on public.athlete_reports for select to authenticated using (public.is_coach());
revoke all on table public.athlete_reports from anon;
revoke insert, update, delete on table public.athlete_reports from authenticated;   -- every write goes through report_send()
grant select on table public.athlete_reports to authenticated;                     -- the policy decides: the coach only (and the backup reads it)
grant all on table public.athlete_reports to service_role;

-- ── 2. The athlete's call ──────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.report_send(p_cid text, p_day integer, p_exercise text, p_ex_id text, p_set integer, p_kind text,
                                              p_where text, p_note text, p_session_date date, p_lang text default 'en')
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_id   text := public.current_athlete_id();
  v_row  uuid;
  v_kind text := lower(btrim(coalesce(p_kind, '')));
  v_where text := nullif(lower(btrim(coalesce(p_where, ''))), '');
begin
  if v_id is null or v_id = 'demo' then raise exception 'report:who'; end if;
  if nullif(btrim(coalesce(p_cid, '')), '') is null then raise exception 'report:cid'; end if;
  select r.id into v_row from public.athlete_reports r where r.cid = btrim(p_cid) and r.athlete_id = v_id;
  if v_row is not null then return v_row; end if;            -- the same report sent again: the row it already made
  if v_kind not in ('hurts', 'no_kit', 'too_hard', 'other') then raise exception 'report:kind'; end if;
  if v_kind <> 'hurts' then v_where := null; end if;
  if nullif(btrim(coalesce(p_exercise, '')), '') is null then raise exception 'report:exercise'; end if;
  if (select count(*) from public.athlete_reports r where r.athlete_id = v_id and r.created_at > now() - interval '1 day') >= 30 then
    raise exception 'report:too_many';
  end if;
  insert into public.athlete_reports (cid, athlete_id, day, exercise, ex_id, set_no, kind, body_part, note, session_date, lang)
  values (btrim(p_cid), v_id,
          case when p_day between 0 and 99 then p_day end,
          left(btrim(p_exercise), 160),
          nullif(left(btrim(coalesce(p_ex_id, '')), 80), ''),
          case when p_set between 1 and 50 then p_set end,
          v_kind,
          case when v_where in ('ankle & calf', 'knee', 'hip & groin', 'quad', 'hamstring', 'low back', 'shoulder', 'elbow & wrist', 'other')
               then v_where when v_kind = 'hurts' and v_where is not null then 'other' end,
          nullif(left(btrim(coalesce(p_note, '')), 280), ''),
          p_session_date,
          case when p_lang = 'fa' then 'fa' else 'en' end)
  returning id into v_row;
  return v_row;
end
$function$;

-- ── 3. The ring ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.coach_inbox drop constraint if exists coach_inbox_kind_check;
alter table public.coach_inbox add constraint coach_inbox_kind_check check (kind in ('session', 'intake', 'test', 'report'));

create or replace function public.coach_inbox_report_trg()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if new.athlete_id is distinct from 'demo' then
    perform public.coach_inbox_add('report', new.id::text, new.athlete_id);
  end if;
  return null;
exception when others then
  raise warning 'coach_inbox_report_trg: %', sqlerrm;
  return null;
end $function$;

drop trigger if exists coach_inbox_report on public.athlete_reports;
create trigger coach_inbox_report after insert on public.athlete_reports
  for each row execute function public.coach_inbox_report_trg();

-- ── 4. The words (stage123's function, with the report kind added at the end) ─────────────────────────────────────────────────
create or replace function public.coach_push_words(p_kind text, p_ref text, out title text, out body text, out url text)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare s public.session_history; i public.hab_intake; r public.athlete_reports; v_name text; v_parts text[]; v_prog text; v_what text;
begin
  if p_kind = 'test' then title := 'Notifications are on'; body := 'This is how a new workout or application will reach you.'; url := '/coach.html'; return; end if;
  if p_kind = 'session' then
    v_parts := string_to_array(p_ref, '|');
    if array_length(v_parts, 1) <> 3 then return; end if;
    select * into s from public.session_history where athlete_id = v_parts[1] and day = v_parts[2]::int and completed_on = v_parts[3]::date;
    if not found then return; end if;
    select nullif(btrim(concat_ws(' ', p.data->'athlete'->>'firstName', p.data->'athlete'->>'lastName')), '') into v_name from public.programs p where p.athlete_id = s.athlete_id;
    v_name := coalesce(v_name, nullif(btrim(s.athlete_name), ''), s.athlete_id);
    title := v_name || case when coalesce(s.status, '') ilike 'complete%' then ' finished Day ' || s.day else ' logged part of Day ' || s.day end;
    body := concat_ws(' · ', nullif(btrim(coalesce(s.focus, '')), ''), case when s.session_rpe is not null then 'RPE ' || s.session_rpe end,
      case when s.duration_min is not null and s.duration_min > 0 then s.duration_min || ' min' end);
    if nullif(btrim(coalesce(s.day_note, '')), '') is not null then
      body := concat_ws(E'\n', nullif(body, ''), '"' || left(btrim(s.day_note), 90) || case when char_length(btrim(s.day_note)) > 90 then '…' else '' end || '"');
    end if;
    url := '/coach.html#a/' || s.athlete_id; return;
  end if;
  if p_kind = 'intake' then
    begin select * into i from public.hab_intake where id = p_ref::uuid; exception when others then return; end;
    if not found then return; end if;
    v_name := coalesce(nullif(btrim(i.name), ''), nullif(btrim(i.email), ''), 'someone');
    v_prog := coalesce(i.programme, '');
    title := case when v_prog ilike 'AA Proof%' then 'New Proof signup: ' when v_prog ilike 'Partner%' then 'New partner application: ' else 'New application: ' end || v_name;
    body := concat_ws(' · ', nullif(v_prog, ''), case when i.lang = 'fa' then 'Farsi' else 'English' end, nullif(btrim(coalesce(i.contact, '')), ''));
    url := '/coach.html#leads'; return;
  end if;
  if p_kind = 'report' then
    -- "Alex R.: knee hurts · Barbell Back Squat, set 2", the note under it in quotes (else the day), opening the athlete's page.
    begin select * into r from public.athlete_reports where id = p_ref::uuid; exception when others then return; end;
    if not found then return; end if;
    select nullif(btrim(concat_ws(' ', nullif(btrim(p.data->'athlete'->>'firstName'), ''),
                  case when nullif(btrim(p.data->'athlete'->>'lastName'), '') is not null then left(btrim(p.data->'athlete'->>'lastName'), 1) || '.' end)), '')
      into v_name from public.programs p where p.athlete_id = r.athlete_id;
    v_name := coalesce(v_name, r.athlete_id);
    v_what := case r.kind
                when 'hurts' then case when r.body_part is null or r.body_part = 'other' then 'it hurts' else r.body_part || ' hurts' end
                when 'no_kit' then 'no kit'
                when 'too_hard' then 'too hard today'
                else 'something else' end;
    title := v_name || ': ' || v_what || ' · ' || r.exercise || case when r.set_no is not null then ', set ' || r.set_no else '' end;
    body := case when r.note is not null then '"' || left(r.note, 120) || case when char_length(r.note) > 120 then '…' else '' end || '"'
                 when r.day is not null then 'Day ' || r.day || ' · tap to open their page'
                 else 'Tap to open their page' end;
    url := '/coach.html#a/' || r.athlete_id; return;
  end if;
end $function$;

-- ── who may call what ──────────────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.coach_inbox_report_trg() from public, anon, authenticated;
revoke all on function public.coach_push_words(text, text) from public, anon, authenticated;
revoke all on function public.report_send(text, integer, text, text, integer, text, text, text, date, text) from public, anon;
grant execute on function public.report_send(text, integer, text, text, integer, text, text, text, date, text) to authenticated, service_role;

-- ── 5. Erased with the person ──────────────────────────────────────────────────────────────────────────────────────────────────
do $stage157_erase$
declare d text;
begin
  d := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  if position('''athlete_reports''' in d) = 0 then
    if position('''athlete_words'', ' in d) = 0 then raise exception 'stage157: athlete_words was not found in coach_erase_person()''s list. Nothing was changed.'; end if;
    execute replace(d, '''athlete_words'', ', '''athlete_words'', ''athlete_reports'', ');
  end if;
end $stage157_erase$;

do $stage157_check$
begin
  if to_regclass('public.athlete_reports') is null then raise exception 'stage157: athlete_reports is missing'; end if;
  if position('''athlete_reports''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) = 0 then
    raise exception 'stage157: coach_erase_person() does not know athlete_reports';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.athlete_reports'::regclass) then raise exception 'stage157: RLS is off'; end if;
  raise notice 'stage157: applied';
end
$stage157_check$;
