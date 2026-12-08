-- stage152_athlete_words.sql — Players' words: the end-of-cycle ask, consent, Amir's approval and the site cards (2026-12-08)
--
-- Piece 7 of the UI/UX roadmap. Amir, 2026-12-08, on the board https://claude.ai/artifact/YM6WDuGfsG9eJ4Jc4ZLGhP: "im ok with your picks".
-- His picks: ask once per cycle, in its last 7 days; three questions (how was the cycle in five words, one thing to change that only
-- Amir sees, what you would tell a friend who plays); consent shown on the card itself at four levels (just Amir, first name, full
-- name, full name and photo); nothing public without two yeses (the athlete's and Amir's; a shorter version Amir makes goes back to
-- the athlete for OK); taking it back is one tap and the card leaves the site at once; under 18 never public; no reward for words on
-- the site; the site reads approved cards live, in the language they were written in.
--
-- What this does:
--   1. public.athlete_words: one row per athlete per cycle. A PERSON'S DATA: in BACKUP_TABLES, the snapshot and coach_erase_person()'s
--      list the same day. The photo is a COPY of the athlete's crew photo, made only when they chose "full name and photo", stored as
--      a data URL (text, so the backup and restore carry it like any other column), and wiped when they take it back.
--   2. The athlete's three calls: words_mine() (their rows, the names a card would show, whether they may share and have a photo),
--      words_send() (one answer per cycle), words_answer() (OK or no to Amir's shorter version), words_withdraw() (take it back).
--   3. The coach's one call: coach_words(id, action) with read / approve / decline / take_down. The coach reads the table directly
--      (RLS: the coach only), like every other coaching table.
--   4. The sites' one call: site_words(lang), callable without signing in, returning ONLY live cards of athletes aged 18+ (or of no
--      recorded age), with the name the athlete agreed to, the text both sides agreed to, the photo only at the photo level, and the
--      athlete's cycle count and session count from the server.
--   5. coach_erase_person() learns the table (patched in place, as stage125 did).
-- Safe to re-run.

do $stage152_guard$
begin
  if to_regprocedure('public.current_athlete_id()') is null or to_regprocedure('public.is_coach()') is null
     or to_regprocedure('public.coach_erase_person(text,text,text,uuid[],boolean)') is null then
    raise exception 'stage152: current_athlete_id(), is_coach() or coach_erase_person() is missing. Nothing was changed.';
  end if;
end $stage152_guard$;

-- ── 1. The table ───────────────────────────────────────────────────────────────────────────────
create table if not exists public.athlete_words (
  id uuid primary key default gen_random_uuid(),
  athlete_id text not null,
  cycle_index integer not null check (cycle_index >= 0),
  cycle_name text check (char_length(cycle_name) <= 120),
  score smallint not null check (score between 1 and 5),            -- 1 Not for me · 2 Okay · 3 Good · 4 Great · 5 Best yet
  change_text text check (char_length(change_text) <= 1000),          -- "One thing I should change?": Amir only, always
  friend_text text check (char_length(friend_text) <= 600),           -- "What would you tell a friend who plays?": their words, unedited
  lang text not null default 'en' check (lang in ('en', 'fa')),       -- the language they wrote in = the site it may go on
  share text not null default 'none' check (share in ('none', 'first', 'full', 'photo')),
  shown_name text check (char_length(shown_name) <= 80),              -- the name the card shows, worked out by the server from the programme
  role_line text check (char_length(role_line) <= 60),                -- the line under the name, as the athlete typed it ("Club padel player")
  consent_words text check (char_length(consent_words) <= 400),       -- the exact sentence they agreed to, as the phone showed it
  consent_at timestamptz,
  photo text check (char_length(photo) <= 90000),                     -- data:image/jpeg;base64,... copied from crew_faces at the photo level
  proposed_text text check (char_length(proposed_text) <= 600),       -- Amir's shorter version, waiting for the athlete's OK
  proposed_role text check (char_length(proposed_role) <= 60),
  site_text text check (char_length(site_text) <= 600),               -- what the site shows: set only when both sides said yes
  site_role text check (char_length(site_role) <= 60),
  site_state text not null default 'none'
    check (site_state in ('none', 'waiting', 'needs_ok', 'live', 'declined', 'withdrawn')),
  coach_read_at timestamptz,
  decided_at timestamptz,
  ok_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (athlete_id, cycle_index)
);
create index if not exists athlete_words_live on public.athlete_words (lang, site_state);
alter table public.athlete_words enable row level security;
drop policy if exists "coach reads athlete words" on public.athlete_words;
create policy "coach reads athlete words" on public.athlete_words for select to authenticated using (public.is_coach());
revoke all on table public.athlete_words from anon;
revoke insert, update, delete on table public.athlete_words from authenticated;   -- every write goes through the functions below
grant select on table public.athlete_words to authenticated;                     -- the policy decides: the coach only
grant all on table public.athlete_words to service_role;

create or replace function public.athlete_words_touch() returns trigger
language plpgsql set search_path to 'public'
as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists athlete_words_touch on public.athlete_words;
create trigger athlete_words_touch before update on public.athlete_words for each row execute function public.athlete_words_touch();

-- ── 2. Helpers: the names a card may show, and who may share ─────────────────────────────────────────────────
-- The names come from the programme, never from the phone, so a card can only carry the athlete's own name.
-- Farsi cards use athlete.name_fa ({ first, last }, 43 of 54 programmes have it) when the programme has one, else the English names.
create or replace function public.words_names(p_athlete text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  with a as (
    select nullif(btrim(p.data #>> '{athlete,firstName}'), '') as fn, nullif(btrim(p.data #>> '{athlete,lastName}'), '') as ln,
           nullif(btrim(p.data #>> '{athlete,name_fa,first}'), '') as ff, nullif(btrim(p.data #>> '{athlete,name_fa,last}'), '') as fl
      from public.programs p where p.athlete_id = p_athlete
  )
  select jsonb_build_object(
    'en_first', a.fn,
    'en_full', nullif(btrim(concat_ws(' ', a.fn, a.ln)), ''),
    'fa_first', coalesce(a.ff, a.fn),
    'fa_full', coalesce(nullif(btrim(concat_ws(' ', a.ff, a.fl)), ''), nullif(btrim(concat_ws(' ', a.fn, a.ln)), '')))
  from a
$$;

-- Under 18 never goes on the site (Amir's pick). An athlete with no age on the programme is treated as an adult: Amir records the age
-- of every young athlete (the trust fixes added Nil's), and the coach approves every card by hand.
create or replace function public.words_can_share(p_athlete text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce((select case when (p.data #>> '{athlete,age}') ~ '^\d{1,3}$' then (p.data #>> '{athlete,age}')::int >= 18 else true end
                     from public.programs p where p.athlete_id = p_athlete), false)
$$;

create or replace function public.words_row(w public.athlete_words)
returns jsonb
language sql
stable
set search_path to 'public'
as $$
  select jsonb_build_object('id', w.id, 'cycle_index', w.cycle_index, 'cycle_name', w.cycle_name, 'score', w.score,
    'change_text', w.change_text, 'friend_text', w.friend_text, 'lang', w.lang, 'share', w.share, 'shown_name', w.shown_name,
    'role_line', w.role_line, 'has_photo', w.photo is not null, 'proposed_text', w.proposed_text, 'proposed_role', w.proposed_role,
    'site_text', w.site_text, 'site_role', w.site_role, 'site_state', w.site_state, 'created_at', w.created_at,
    'decided_at', w.decided_at, 'ok_at', w.ok_at, 'withdrawn_at', w.withdrawn_at)
$$;

-- ── 3. The athlete's calls ───────────────────────────────────────────────────────────────────────────
create or replace function public.words_mine()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare v_id text := public.current_athlete_id();
begin
  if v_id is null then raise exception 'words:who'; end if;
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(public.words_row(w) order by w.cycle_index desc) from public.athlete_words w where w.athlete_id = v_id), '[]'::jsonb),
    'names', coalesce(public.words_names(v_id), '{}'::jsonb),
    'can_share', public.words_can_share(v_id),
    'has_face', exists (select 1 from public.crew_faces f where f.athlete_id = v_id),
    'cycle_index', (select case when (p.data ->> 'currentCycleIndex') ~ '^\d+$' then (p.data ->> 'currentCycleIndex')::int else 0 end
                      from public.programs p where p.athlete_id = v_id));
end
$function$;

create or replace function public.words_send(p_cycle_index integer, p_cycle_name text, p_score integer, p_change text, p_friend text,
                                              p_lang text, p_share text, p_role text, p_consent_words text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_id text := public.current_athlete_id();
  v_cur integer; v_names jsonb; v_share text := coalesce(p_share, 'none'); v_lang text := case when p_lang = 'fa' then 'fa' else 'en' end;
  v_change text := nullif(btrim(coalesce(p_change, '')), ''); v_friend text := nullif(btrim(coalesce(p_friend, '')), '');
  v_role text := nullif(btrim(coalesce(p_role, '')), ''); v_consent text := nullif(btrim(coalesce(p_consent_words, '')), '');
  v_name text; v_photo text; w public.athlete_words;
begin
  if v_id is null or v_id = 'demo' then raise exception 'words:who'; end if;
  select case when (p.data ->> 'currentCycleIndex') ~ '^\d+$' then (p.data ->> 'currentCycleIndex')::int else 0 end into v_cur
    from public.programs p where p.athlete_id = v_id;
  if v_cur is null then raise exception 'words:who'; end if;
  -- this cycle, or the one just before it (a new cycle published while the sheet was open)
  if p_cycle_index is null or p_cycle_index not between greatest(v_cur - 1, 0) and v_cur then raise exception 'words:cycle'; end if;
  if p_score is null or p_score not between 1 and 5 then raise exception 'words:score'; end if;
  if v_share not in ('none', 'first', 'full', 'photo') then raise exception 'words:share'; end if;
  if char_length(coalesce(v_change, '')) > 1000 or char_length(coalesce(v_friend, '')) > 600 or char_length(coalesce(v_role, '')) > 60 then
    raise exception 'words:long';
  end if;
  if v_friend is null or not public.words_can_share(v_id) then v_share := 'none'; end if;
  if v_share <> 'none' then
    if v_consent is null then raise exception 'words:consent'; end if;
    v_names := public.words_names(v_id);
    v_name := case when v_share = 'first' then v_names ->> (v_lang || '_first') else v_names ->> (v_lang || '_full') end;
    if v_name is null then raise exception 'words:name'; end if;
    if v_share = 'photo' then
      select 'data:' || coalesce(f.mime, 'image/jpeg') || ';base64,' || replace(encode(f.bytes, 'base64'), E'\n', '') into v_photo
        from public.crew_faces f where f.athlete_id = v_id;
      if v_photo is null then raise exception 'words:photo'; end if;
    end if;
  end if;
  if exists (select 1 from public.athlete_words x where x.athlete_id = v_id and x.cycle_index = p_cycle_index) then
    raise exception 'words:sent';
  end if;
  insert into public.athlete_words (athlete_id, cycle_index, cycle_name, score, change_text, friend_text, lang, share, shown_name, role_line,
                                    consent_words, consent_at, photo, site_state)
  values (v_id, p_cycle_index, left(nullif(btrim(coalesce(p_cycle_name, '')), ''), 120), p_score, v_change, v_friend, v_lang, v_share,
          case when v_share = 'none' then null else v_name end, case when v_share = 'none' then null else v_role end,
          case when v_share = 'none' then null else v_consent end, case when v_share = 'none' then null else now() end,
          v_photo, case when v_share = 'none' then 'none' else 'waiting' end)
  returning * into w;
  return public.words_row(w);
end
$function$;

create or replace function public.words_answer(p_id uuid, p_ok boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_id text := public.current_athlete_id(); w public.athlete_words;
begin
  if v_id is null then raise exception 'words:who'; end if;
  select * into w from public.athlete_words x where x.id = p_id and x.athlete_id = v_id for update;
  if not found then raise exception 'words:gone'; end if;
  if w.site_state <> 'needs_ok' then raise exception 'words:state'; end if;
  if coalesce(p_ok, false) and public.words_can_share(v_id) then
    update public.athlete_words set site_text = w.proposed_text, site_role = w.proposed_role, proposed_text = null, proposed_role = null,
           site_state = 'live', ok_at = now() where id = w.id returning * into w;
  else
    update public.athlete_words set share = 'none', photo = null, proposed_text = null, proposed_role = null, site_text = null, site_role = null,
           site_state = 'withdrawn', withdrawn_at = now() where id = w.id returning * into w;
  end if;
  return public.words_row(w);
end
$function$;

-- Taking it back: the card leaves the site at once, the photo copy is deleted, the words stay with Amir as feedback.
create or replace function public.words_withdraw(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_id text := public.current_athlete_id(); w public.athlete_words;
begin
  if v_id is null then raise exception 'words:who'; end if;
  select * into w from public.athlete_words x where x.id = p_id and x.athlete_id = v_id for update;
  if not found then raise exception 'words:gone'; end if;
  if w.share = 'none' then return public.words_row(w); end if;
  update public.athlete_words set share = 'none', photo = null, proposed_text = null, proposed_role = null, site_text = null, site_role = null,
         site_state = 'withdrawn', withdrawn_at = now() where id = w.id returning * into w;
  return public.words_row(w);
end
$function$;

-- ── 4. The coach's call ──────────────────────────────────────────────────────────────────────────────
-- read: mark it read (Today stops asking). approve: with no text and no role, or the athlete's own, the card goes live; any change
-- Amir makes waits for the athlete's OK (needs_ok). decline: "Not now" (it can be approved later). take_down: a live card leaves the site.
create or replace function public.coach_words(p_id uuid, p_action text, p_text text default null, p_role text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare w public.athlete_words; v_text text; v_role text;
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  select * into w from public.athlete_words x where x.id = p_id for update;
  if not found then raise exception 'words:gone'; end if;
  if p_action = 'read' then
    update public.athlete_words set coach_read_at = coalesce(coach_read_at, now()) where id = w.id returning * into w;
  elsif p_action = 'approve' then
    if w.share = 'none' or w.friend_text is null then raise exception 'words:private'; end if;
    if w.site_state not in ('waiting', 'declined', 'needs_ok') then raise exception 'words:state'; end if;
    if not public.words_can_share(w.athlete_id) then raise exception 'words:young'; end if;
    v_text := coalesce(nullif(btrim(coalesce(p_text, '')), ''), w.friend_text);
    v_role := coalesce(nullif(btrim(coalesce(p_role, '')), ''), w.role_line);
    if char_length(v_text) > 600 or char_length(coalesce(v_role, '')) > 60 then raise exception 'words:long'; end if;
    if v_text = w.friend_text and v_role is not distinct from w.role_line then
      update public.athlete_words set site_text = v_text, site_role = v_role, proposed_text = null, proposed_role = null, site_state = 'live',
             decided_at = now(), coach_read_at = coalesce(coach_read_at, now()) where id = w.id returning * into w;
    else
      update public.athlete_words set proposed_text = v_text, proposed_role = v_role, site_text = null, site_role = null, site_state = 'needs_ok',
             decided_at = now(), coach_read_at = coalesce(coach_read_at, now()) where id = w.id returning * into w;
    end if;
  elsif p_action = 'decline' then
    if w.site_state not in ('waiting', 'needs_ok') then raise exception 'words:state'; end if;
    update public.athlete_words set proposed_text = null, proposed_role = null, site_state = 'declined', decided_at = now(),
           coach_read_at = coalesce(coach_read_at, now()) where id = w.id returning * into w;
  elsif p_action = 'take_down' then
    if w.site_state <> 'live' then raise exception 'words:state'; end if;
    update public.athlete_words set site_text = null, site_role = null, site_state = 'declined', decided_at = now() where id = w.id returning * into w;
  else
    raise exception 'words:action';
  end if;
  return public.words_row(w);
end
$function$;

-- ── 5. The sites' call ───────────────────────────────────────────────────────────────────────────────
-- Live cards only, newest first, at most 24. "cycles" is the athlete's cycle number now (current index + 1); "sessions" every session
-- on the server that is not hidden. No id, no athlete id, nothing the athlete did not see on the card.
create or replace function public.site_words(p_lang text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(jsonb_agg(c.card order by c.at desc), '[]'::jsonb) from (
    select jsonb_build_object(
             'name', w.shown_name, 'role', w.site_role, 'text', w.site_text,
             'photo', case when w.share = 'photo' then w.photo end,
             'cycles', (select case when (p.data ->> 'currentCycleIndex') ~ '^\d+$' then (p.data ->> 'currentCycleIndex')::int + 1 else 1 end
                          from public.programs p where p.athlete_id = w.athlete_id),
             'sessions', (select count(*) from public.session_history s where s.athlete_id = w.athlete_id and s.hidden_at is null)) as card,
           coalesce(w.ok_at, w.decided_at, w.created_at) as at
      from public.athlete_words w
     where w.site_state = 'live' and w.share <> 'none' and w.site_text is not null and w.shown_name is not null
       and w.lang = case when p_lang = 'fa' then 'fa' else 'en' end
       and public.words_can_share(w.athlete_id)
     order by coalesce(w.ok_at, w.decided_at, w.created_at) desc
     limit 24
  ) c
$$;

-- ── 6. coach_erase_person() learns the table ─────────────────────────────────────────────────────────────────────
do $stage152_erase$
declare
  d text := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  s_old constant text := '''steps_targets'', ';
  s_new constant text := '''steps_targets'', ''athlete_words'', ';
  n integer;
begin
  if position('''athlete_words''' in d) > 0 then return; end if;   -- already patched (a re-run)
  n := (length(d) - length(replace(d, s_old, ''))) / length(s_old);
  if n <> 1 then
    raise exception 'stage152: coach_erase_person() is not what this patch expects (its list found % times, not once). Nothing was changed.', n;
  end if;
  execute replace(d, s_old, s_new);
end $stage152_erase$;

-- ── 7. Grants ────────────────────────────────────────────────────────────────────────────────
revoke all on function public.athlete_words_touch() from public, anon, authenticated;
revoke all on function public.words_names(text) from public, anon, authenticated;
grant execute on function public.words_names(text) to service_role;
revoke all on function public.words_can_share(text) from public, anon, authenticated;
grant execute on function public.words_can_share(text) to service_role;
revoke all on function public.words_row(public.athlete_words) from public, anon, authenticated;
grant execute on function public.words_row(public.athlete_words) to service_role;
revoke all on function public.words_mine() from public, anon;
grant execute on function public.words_mine() to authenticated, service_role;
revoke all on function public.words_send(integer, text, integer, text, text, text, text, text, text) from public, anon;
grant execute on function public.words_send(integer, text, integer, text, text, text, text, text, text) to authenticated, service_role;
revoke all on function public.words_answer(uuid, boolean) from public, anon;
grant execute on function public.words_answer(uuid, boolean) to authenticated, service_role;
revoke all on function public.words_withdraw(uuid) from public, anon;
grant execute on function public.words_withdraw(uuid) to authenticated, service_role;
revoke all on function public.coach_words(uuid, text, text, text) from public, anon;
grant execute on function public.coach_words(uuid, text, text, text) to authenticated, service_role;
revoke all on function public.site_words(text) from public;
grant execute on function public.site_words(text) to anon, authenticated, service_role;

do $stage152_check$
begin
  if to_regclass('public.athlete_words') is null then raise exception 'stage152: athlete_words is missing'; end if;
  if position('''athlete_words''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) = 0 then
    raise exception 'stage152: coach_erase_person() does not know athlete_words';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.athlete_words'::regclass) then raise exception 'stage152: RLS is off'; end if;
  raise notice 'stage152: applied';
end
$stage152_check$;
