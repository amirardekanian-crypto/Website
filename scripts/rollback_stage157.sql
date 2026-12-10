-- rollback_stage157.sql — takes "Hurts, or can't do it?" (supabase/stage157_athlete_reports.sql) back out.
--
-- Run it as one query. ⚠ It DELETES every report athletes sent (the table goes): take coach.html → ⚙ Tools → ⤓ Backup first if any
-- should be kept. It removes the trigger, report_send(), the report lines in coach_inbox, puts coach_inbox's kind list and
-- coach_push_words() back as stage123 left them, and takes athlete_reports off coach_erase_person()'s list.
-- Then remove 'athlete_reports' from BACKUP_TABLES in coach.html and make the schema snapshot again.

drop trigger if exists coach_inbox_report on public.athlete_reports;
drop function if exists public.coach_inbox_report_trg();
drop function if exists public.report_send(text, integer, text, text, integer, text, text, text, date, text);

delete from public.coach_inbox where kind = 'report';
alter table public.coach_inbox drop constraint if exists coach_inbox_kind_check;
alter table public.coach_inbox add constraint coach_inbox_kind_check check (kind in ('session', 'intake', 'test'));

create or replace function public.coach_push_words(p_kind text, p_ref text, out title text, out body text, out url text)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare s public.session_history; i public.hab_intake; v_name text; v_parts text[]; v_prog text;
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
end $function$;
revoke all on function public.coach_push_words(text, text) from public, anon, authenticated;

drop table if exists public.athlete_reports;

do $rb157_erase$
declare d text;
begin
  d := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  if position('''athlete_reports'', ' in d) > 0 then
    execute replace(d, '''athlete_reports'', ', '');
  end if;
end $rb157_erase$;
