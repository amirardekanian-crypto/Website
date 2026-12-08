-- stage155_from_amir_push.sql — From Amir: his week note, a new cycle and his answer, on the phone (2026-12-08)
--
-- S54 of the redesign review (Content/redesign/02-build-rules.md §9, group C: "S54 the 'From Amir' switch"). Amir's answers,
-- 2026-12-08, in Farsi: the switch starts ON («روشن») — a kind nobody switched is on, the rule every kind has had since stage84 —
-- and anyone can turn it off; the words as he read them («خوبه، همینا»):
--   week note  "Amir wrote your week note" / "Have a read before you train."   «امیر یادداشت این هفته‌ت رو نوشت» / «قبل از تمرین یه نگاه بنداز.»
--   answer     "Amir answered your question" / "Open the app to read it."    «امیر جواب سؤالت رو داد» / «برنامه رو باز کن و بخونش.»
--   cycle      stage87's title, unchanged ("Your next cycle is ready" / «دوره‌ی بعدیت آماده‌ست»), over the cycle's name (English in both
--              languages, like a day's name) instead of "Open the app and have a look."
-- All under stage154's two a day in all (the kind is 'amir').
--
-- What this does:
--   1. public.push_amir_seen: per athlete, the week note last told about (`week_key`, '<cycle index>:<week>') and the answers told
--      up to (`answer_upto`), each with its `pending` half, the two-column shape stage86 explains. Short-lived like push_cycle_seen:
--      NOT in BACKUP_TABLES (it rebuilds itself: the first sight of a phone is never a notification, so a restore cannot announce
--      what anybody already has); in the restore scripts' SHORT_LIVED lists and in coach_erase_person()'s list the same day.
--   2. push_week_note(athlete, day): the server's copy of program.html's weekNoteNow() (TWIN: change both). The week note in force
--      on that day, or nothing: inside the cycle's dates only, the numeric key first, then `first` on week 1, `last` on the last.
--   3. amir_push_fold() / amir_push_due() / amir_push_done() / amir_push_words(): hourly, like the cycle. A week note is owed from
--      09:00 on its week's first day (any waking hour on the days after), for that week only; an answer is owed when
--      crew_questions.answered_at passes the mark. One notification per run, the answer first; the other waits for the next run.
--      Awake hours 08:00–21:59 and the kind's switch (push_on(kinds, 'amir'), on unless switched off).
--   4. A new cycle is From Amir too: cycle_push_fold() asks both switches, `cycle` and `amir`, and cycle_push_due() puts the
--      cycle's name in the body and keeps the cap.
--   5. crew_push_fold(): Amir's answer is his crew post (stage102), which rang the asker as "Amir posted". While From Amir is on,
--      the asker is not told that post a second time by the crew: it is the answer notification's.
--   6. push_kind_list() gains 'amir', so push_me().list names it. The app's switch row is the redesign's (it reads
--      push_me().kinds.amir, absent = on, and writes push_set({amir: false})).
-- The lock-screen rule stands: the notification says THAT Amir wrote or answered, never what.
-- Safe to re-run.

do $stage155_guard$
begin
  if to_regprocedure('public.push_cap_left(text,text,date)') is null or to_regclass('public.crew_questions') is null
     or to_regprocedure('public.cycle_push_due(timestamp with time zone,boolean)') is null
     or to_regprocedure('public.coach_erase_person(text,text,text,uuid[],boolean)') is null then
    raise exception 'stage155: stage154, stage87 or stage102 is not on this database. Nothing was changed.';
  end if;
end $stage155_guard$;

-- ── 1. The marks ───────────────────────────────────────────────────────────────────────────────
create table if not exists public.push_amir_seen (
  athlete_id text primary key,
  week_key text,                 -- the week note last told about (or found at first sight): '<cycle index>:<week>'
  week_pending text,             -- the one this send covers
  answer_upto timestamptz,       -- answers up to here are told
  answer_pending timestamptz,    -- the one this send covers
  at timestamptz not null default now()
);
alter table public.push_amir_seen enable row level security;   -- no policy: only the sender's functions touch it
revoke all on table public.push_amir_seen from anon, authenticated;
grant all on table public.push_amir_seen to service_role;

-- ── 2. The week note in force (TWIN of program.html's weekNoteNow(), with cycleWeekInfo()) ─────────
create or replace function public.push_week_note(p_athlete text, p_day date)
returns table(note_key text, week_from date)
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; cci int; cyc jsonb; notes jsonb; sd date; ed date; total int; wk int; k text;
begin
  select pr.data into d from public.programs pr where pr.athlete_id = p_athlete;
  if d is null or coalesce(d -> 'athlete' ->> 'tier', 'coached') = 'free' then return; end if;
  cci := case when jsonb_typeof(d -> 'currentCycleIndex') = 'number' and (d ->> 'currentCycleIndex') ~ '^\d{1,3}$'
              then (d ->> 'currentCycleIndex')::int else 0 end;
  cyc := case when jsonb_typeof(d -> 'cycles') = 'array' then d -> 'cycles' -> cci end;
  notes := cyc -> 'weekNotes';
  if notes is null or jsonb_typeof(notes) <> 'object' then return; end if;
  sd := public.career_day(cyc ->> 'startDate');
  ed := public.career_day(cyc ->> 'endDate');
  if sd is null or ed is null or p_day < sd or p_day > ed then return; end if;   -- only inside its cycle's dates
  total := greatest(1, round((ed - sd)::numeric / 7)::int);
  wk := least(greatest(floor((p_day - sd)::numeric / 7)::int + 1, 1), total);
  if jsonb_typeof(notes -> wk::text) = 'object' and nullif(btrim(notes -> wk::text ->> 'text'), '') is not null then k := wk::text;
  elsif wk = 1 and jsonb_typeof(notes -> 'first') = 'object' and nullif(btrim(notes -> 'first' ->> 'text'), '') is not null then k := 'first';
  elsif total > 1 and wk = total and jsonb_typeof(notes -> 'last') = 'object' and nullif(btrim(notes -> 'last' ->> 'text'), '') is not null then k := 'last';
  end if;
  if k is null then return; end if;
  note_key := cci::text || ':' || wk::text;   -- the week, not the key's spelling: a note moved from `first` to "1" is not news
  week_from := sd + (wk - 1) * 7;
  return next;
end $$;

-- ── 3. From Amir ───────────────────────────────────────────────────────────────────────────────
create or replace function public.amir_push_words(p_what text, p_lang text)
returns table(title text, body text)
language sql immutable set search_path = public as $$
  select t.title, t.body from (values
    ('week',   'en', 'Amir wrote your week note',       'Have a read before you train.'),
    ('week',   'fa', 'امیر یادداشت این هفته‌ت رو نوشت',  'قبل از تمرین یه نگاه بنداز.'),
    ('answer', 'en', 'Amir answered your question',     'Open the app to read it.'),
    ('answer', 'fa', 'امیر جواب سؤالت رو داد',           'برنامه رو باز کن و بخونش.')
  ) as t(what, lang, title, body)
  where t.what = p_what and t.lang = (case when p_lang = 'fa' then 'fa' else 'en' end)
$$;

-- Every phone awake, with the switch on, of a coached athlete with a programme: what is owed it (`what`: 'answer', 'week' or null)
-- and whether the athlete has been seen before.
create or replace function public.amir_push_fold(p_now timestamp with time zone default now())
returns table(athlete_id text, endpoint text, p256dh text, auth text, lang text, day date,
              seen boolean, week_key text, answer_at timestamptz, what text, crew boolean)
language sql stable security definer set search_path = public as $function$
  with phone as (
    select s.endpoint, s.p256dh, s.auth, s.athlete_id, s.lang, s.kinds,
           public.push_local(p_now, s.tz_offset)::date as local_day,
           extract(hour from public.push_local(p_now, s.tz_offset))::int as local_hour
      from public.push_subs s
     where s.fails < 5
  ),
  awake as (
    select p.* from phone p
     where p.local_hour between 8 and 21 and public.push_on(p.kinds, 'amir')
  ),
  prog as (
    select a.* from awake a
      join public.programs pr on pr.athlete_id = a.athlete_id
     where coalesce(pr.data -> 'athlete' ->> 'tier', 'coached') <> 'free'
  ),
  st as (
    select g.*, wn.note_key, wn.week_from,
           (select max(q.answered_at) from public.crew_questions q
             where q.athlete_id = g.athlete_id and q.answered_at is not null) as last_answer,
           sn.athlete_id is not null as was_seen, sn.week_key as seen_week, sn.answer_upto as seen_answer
      from prog g
      left join lateral public.push_week_note(g.athlete_id, g.local_day) wn on true
      left join public.push_amir_seen sn on sn.athlete_id = g.athlete_id
  )
  select s.athlete_id, s.endpoint, s.p256dh, s.auth, s.lang, s.local_day,
         s.was_seen, s.note_key, s.last_answer,
         case when s.last_answer is not null and s.last_answer > coalesce(s.seen_answer, '-infinity'::timestamptz) then 'answer'
              when s.note_key is not null and s.note_key is distinct from s.seen_week
                   and (s.local_day > s.week_from or s.local_hour >= 9) then 'week'
         end,
         exists (select 1 from public.crew_members() m where m.athlete_id = s.athlete_id)
    from st s
$function$;

create or replace function public.amir_push_due(p_now timestamp with time zone default now(), p_mark boolean default true)
returns table(endpoint text, p256dh text, auth text, athlete_id text, kind text, title text, body text, tag text, ttl integer, day date, url text)
language plpgsql security definer set search_path = public as $function$
-- The returned column athlete_id is also a column of push_amir_seen; the column is what is meant (stage86 explains).
#variable_conflict use_column
begin
  if coalesce(p_mark, true) then
    -- A mark whose athlete has no phone any more goes (cycle_push_sweep()'s rule, here so no new job is needed).
    delete from public.push_amir_seen s where not exists (select 1 from public.push_subs p where p.athlete_id = s.athlete_id);
    -- First sight: write down where they are and tell them nothing. An athlete whose phone is seen today is not told about the
    -- week note they already have, nor about an answer from before.
    insert into public.push_amir_seen (athlete_id, week_key, answer_upto, at)
    select distinct on (f.athlete_id) f.athlete_id, f.week_key, coalesce(f.answer_at, now()), now()
      from public.amir_push_fold(p_now) f where not f.seen
     order by f.athlete_id
    on conflict (athlete_id) do nothing;
    -- The cutoff this send covers, written before a single push leaves.
    update public.push_amir_seen s
       set week_pending = case when f.what = 'week' then f.week_key end,
           answer_pending = case when f.what = 'answer' then f.answer_at end,
           at = now()
      from (select distinct on (x.athlete_id) x.* from public.amir_push_fold(p_now) x
             where x.seen and x.what is not null and public.push_cap_left(x.athlete_id, 'amir', x.day)
             order by x.athlete_id) f
     where s.athlete_id = f.athlete_id;
  end if;

  return query
    select f.endpoint, f.p256dh, f.auth, f.athlete_id, 'amir'::text, w.title, w.body, 'amir'::text, 7200, f.day,
           case when f.what = 'answer' and f.crew then '/program.html#crew' end   -- his answer is his post on the Bell
      from public.amir_push_fold(p_now) f
      cross join lateral public.amir_push_words(f.what, f.lang) w
     where f.seen and f.what is not null and public.push_cap_left(f.athlete_id, 'amir', f.day);
end $function$;

create or replace function public.amir_push_done(p_athlete_id text, p_ok boolean default true)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.push_amir_seen
     set week_key = case when p_ok and week_pending is not null then week_pending else week_key end,
         answer_upto = case when p_ok and answer_pending is not null then greatest(coalesce(answer_upto, answer_pending), answer_pending)
                            else answer_upto end,
         week_pending = null, answer_pending = null, at = now()
   where athlete_id = p_athlete_id;
  -- The same bookkeeping push_done() does, so a handset that has stopped answering runs out of patience (fails = 5) here too.
  update public.push_subs
     set last_sent_at = now(),
         last_ok_at = case when p_ok then now() else last_ok_at end,
         fails = case when p_ok then 0 else least(32767, fails + 1) end
   where athlete_id = p_athlete_id;
end $$;

-- ── 4. A new cycle is From Amir too ────────────────────────────────────────────────────────────
create or replace function public.cycle_push_fold(p_now timestamp with time zone default now())
returns table(athlete_id text, endpoint text, p256dh text, auth text, lang text, day date, cci integer, seen integer)
language sql stable security definer set search_path = public as $function$
  with phone as (
    select s.endpoint, s.p256dh, s.auth, s.athlete_id, s.lang, s.kinds,
           public.push_local(p_now, s.tz_offset)::date as local_day,
           extract(hour from public.push_local(p_now, s.tz_offset))::int as local_hour
      from public.push_subs s
     where s.fails < 5
  ),
  -- Awake where they are, and the switch left on. stage155: both switches, the cycle's and From Amir's.
  awake as (
    select p.* from phone p
     where p.local_hour between 8 and 21 and public.push_on(p.kinds, 'cycle') and public.push_on(p.kinds, 'amir')
  ),
  -- A coached athlete with a roadmap. A free Proof athlete has no cycles to be told about, and a
  -- programme with no roadmap yet (an athlete mid-intake) has nothing to announce either.
  prog as (
    select a.*, (pr.data ->> 'currentCycleIndex')::int as cci
      from awake a
      join public.programs pr on pr.athlete_id = a.athlete_id
     where coalesce(pr.data -> 'athlete' ->> 'tier', 'coached') <> 'free'
       and jsonb_typeof(pr.data -> 'cycles') = 'array'
       and jsonb_array_length(pr.data -> 'cycles') > 0
       and (pr.data ->> 'currentCycleIndex') ~ '^\d{1,3}$'
  )
  select g.athlete_id, g.endpoint, g.p256dh, g.auth, g.lang, g.local_day, g.cci, sn.cycle_index
    from prog g left join public.push_cycle_seen sn on sn.athlete_id = g.athlete_id
$function$;

create or replace function public.cycle_push_due(p_now timestamp with time zone default now(), p_mark boolean default true)
returns table(endpoint text, p256dh text, auth text, athlete_id text, kind text, title text, body text, tag text, ttl integer, day date)
language plpgsql security definer set search_path = public as $function$
-- ⚠️ The returned column athlete_id is also a column of push_cycle_seen, so a bare name inside the
-- writes below is ambiguous; the column is what is meant. (stage86 hit this and says more about it.)
#variable_conflict use_column
begin
  -- First sight: write down where they are and tell them nothing. An athlete who subscribes today is
  -- not news-flashed about the cycle they are already training.
  if coalesce(p_mark, true) then
    insert into public.push_cycle_seen (athlete_id, cycle_index, at)
    select f.athlete_id, f.cci, now() from public.cycle_push_fold(p_now) f where f.seen is null
    on conflict (athlete_id) do nothing;
  end if;

  -- The cutoff this send covers, written before a single push leaves. stage155: not for a notification the day's cap stops.
  if coalesce(p_mark, true) then
    update public.push_cycle_seen s
       set pending = f.cci, at = now()
      from public.cycle_push_fold(p_now) f
     where s.athlete_id = f.athlete_id and f.seen is not null and f.cci > f.seen
       and public.push_cap_left(f.athlete_id, 'cycle', f.day);
  end if;

  -- stage155: the body is the cycle's name (English in both languages, as the app shows it); stage87's line when it has none.
  return query
    select f.endpoint, f.p256dh, f.auth, f.athlete_id, 'cycle'::text,
           w.title, coalesce(nm.name, w.body), 'cycle'::text, 7200, f.day
      from public.cycle_push_fold(p_now) f
      cross join lateral public.cycle_push_words(f.lang) w
      left join lateral (select left(nullif(btrim(pr.data -> 'cycles' -> f.cci ->> 'name'), ''), 120) as name
                           from public.programs pr where pr.athlete_id = f.athlete_id) nm on true
     where f.seen is not null and f.cci > f.seen
       and public.push_cap_left(f.athlete_id, 'cycle', f.day);
end $function$;

-- ── 5. The crew does not tell the asker about the answer a second time ─────────────────────────
-- stage154's crew_push_fold() with one line more (marked stage155).
create or replace function public.crew_push_fold(p_now timestamp with time zone default now())
returns table(athlete_id text, endpoint text, p256dh text, auth text, lang text, day date, n integer, one_kind text, one_who text, one_mine boolean)
language sql stable security definer set search_path = public as $function$
  with phone as (
    select s.endpoint, s.p256dh, s.auth, s.athlete_id, s.lang, s.kinds,
           public.push_local(p_now, s.tz_offset)::date as local_day,
           extract(hour from public.push_local(p_now, s.tz_offset))::int as local_hour
      from public.push_subs s
     where s.fails < 5
  ),
  -- Awake where they are: 08:00 to 21:59 local, so nothing lands after ten at night or before eight
  -- in the morning. What happened overnight waits in the queue and arrives at eight.
  -- stage154: and the crew's one notification of the day not sent yet (two a day in all, the crew one of them).
  awake as (
    select p.* from phone p
     where p.local_hour between 8 and 21 and public.push_on(p.kinds, 'crew')
       and public.push_cap_left(p.athlete_id, 'crew', p.local_day)
  ),
  -- Only a crew member is sent the crew. A no, an under-13, a former athlete and the demo are not
  -- crew_members(), and nothing of theirs is in the Bell either.
  mine as (
    select a.*, m.crew_key
      from awake a join public.crew_members() m on m.athlete_id = a.athlete_id
  ),
  mark as (
    select mi.*, coalesce(sn.upto, (select min(s2.created_at) from public.push_subs s2 where s2.athlete_id = mi.athlete_id)) as upto
      from mine mi left join public.crew_push_seen sn on sn.athlete_id = mi.athlete_id
  ),
  -- What each of them has not been told about: never their own doing, never older than the Bell's own
  -- seven days, never a kind the subject switched off, and only while the subject is still in the crew
  -- (so a no today takes yesterday's queued moments with it, exactly as it takes them off the Bell).
  ev as (
    select mk.athlete_id as to_id, mk.endpoint, mk.p256dh, mk.auth, mk.lang, mk.local_day,
           q.created_at, q.kind,
           -- stage154: Amir's own name in the phone's language, now that a named event leads every crew notification
           case when q.athlete_id = public.coach_note_id() then case when mk.lang = 'fa' then 'امیر' else 'Amir' end else d.name end as by_name,
           coalesce(q.target_key is not null and q.target_key = mk.crew_key, false) as to_me,
           (q.kind in ('cheer', 'reply', 'mention')) as aimed
      from mark mk
      join public.crew_push_q q
        on q.created_at > coalesce(mk.upto, q.created_at - interval '1 second')
       and q.athlete_id <> mk.athlete_id
      left join public.crew_members() d on d.athlete_id = q.athlete_id
     where q.created_at >= p_now - interval '7 days'
       and (d.athlete_id is not null or q.athlete_id = public.coach_note_id())
       and (q.kind not in ('level', 'week', 'mark', 'achievement', 'best', 'cycle', 'honour', 'open')
            or coalesce((d.kinds ->> q.kind)::boolean, true))
       -- stage96: an aimed event is owed to its target alone
       and (q.kind not in ('cheer', 'reply', 'mention') or (q.target_key is not null and q.target_key = mk.crew_key))
       -- stage155: Amir's answer to THEIR question is told to them by From Amir, not again as "Amir posted". The post and the answer are
       -- written in one transaction (coach_question_answer()), so the queue row and answered_at carry the same now().
       and not (q.athlete_id = public.coach_note_id() and q.kind = 'post' and public.push_on(mk.kinds, 'amir')
                and exists (select 1 from public.crew_questions cq where cq.athlete_id = mk.athlete_id and cq.answered_at = q.created_at))
  )
  -- stage154: ONE row per phone, counting everything owed (the aimed events too: stage96 sent each of them on its own, which the
  -- crew's one-a-day cannot carry), and naming one event: an aimed one first (it is about them), then a cheer on their own moment,
  -- then the newest. push-send sends the first row's words to every row it groups under one athlete, kind and day.
  select e.to_id, e.endpoint, e.p256dh, e.auth, e.lang, e.local_day, count(*)::int as n,
         (array_agg(e.kind order by e.aimed desc, (e.kind = 'kudos' and e.to_me) desc, e.created_at desc))[1] as one_kind,
         (array_agg(coalesce(e.by_name, 'Someone') order by e.aimed desc, (e.kind = 'kudos' and e.to_me) desc, e.created_at desc))[1] as one_who,
         (array_agg(e.to_me order by e.aimed desc, (e.kind = 'kudos' and e.to_me) desc, e.created_at desc))[1] as one_mine
    from ev e
   group by e.to_id, e.endpoint, e.p256dh, e.auth, e.lang, e.local_day
$function$;

-- ── 6. The list of kinds ───────────────────────────────────────────────────────────────────────
create or replace function public.push_kind_list()
returns text[]
language sql immutable set search_path = public as $$
  select array['habits', 'workout', 'crew', 'cycle', 'amir']::text[]
$$;

-- ── 7. coach_erase_person() learns the table ───────────────────────────────────────────────────
do $stage155_erase$
declare
  d text := pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure);
  s_old constant text := '''outcome_hits'', ';
  s_new constant text := '''outcome_hits'', ''push_amir_seen'', ';
  n integer;
begin
  if position('''push_amir_seen''' in d) > 0 then return; end if;   -- already patched (a re-run)
  n := (length(d) - length(replace(d, s_old, ''))) / length(s_old);
  if n <> 1 then
    raise exception 'stage155: coach_erase_person() is not what this patch expects (its list found % times, not once). Nothing was changed.', n;
  end if;
  execute replace(d, s_old, s_new);
end $stage155_erase$;

-- ── Grants: the sender's service role only ─────────────────────────────────────────────────────
revoke all on function public.push_week_note(text, date) from public, anon, authenticated;
revoke all on function public.amir_push_words(text, text) from public, anon, authenticated;
revoke all on function public.amir_push_fold(timestamp with time zone) from public, anon, authenticated;
revoke all on function public.amir_push_due(timestamp with time zone, boolean) from public, anon, authenticated;
revoke all on function public.amir_push_done(text, boolean) from public, anon, authenticated;
grant execute on function public.push_week_note(text, date) to service_role;
grant execute on function public.amir_push_words(text, text) to service_role;
grant execute on function public.amir_push_fold(timestamp with time zone) to service_role;
grant execute on function public.amir_push_due(timestamp with time zone, boolean) to service_role;
grant execute on function public.amir_push_done(text, boolean) to service_role;

do $stage155_check$
begin
  if to_regclass('public.push_amir_seen') is null then raise exception 'stage155: push_amir_seen is missing'; end if;
  if position('''push_amir_seen''' in pg_get_functiondef('public.coach_erase_person(text,text,text,uuid[],boolean)'::regprocedure)) = 0 then
    raise exception 'stage155: coach_erase_person() does not know push_amir_seen';
  end if;
  if not ('amir' = any (public.push_kind_list())) then raise exception 'stage155: push_kind_list() has no amir'; end if;
  raise notice 'stage155: applied';
end $stage155_check$;
