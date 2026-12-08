-- stage154_push_say_what.sql — notifications that say what, and two a day in all (2026-12-08)
--
-- S53 of the redesign review (Content/redesign/02-build-rules.md §9, group C: "notifications that say what (the session's name, the
-- first cheerer's name)"). Amir's answers, 2026-12-08, in Farsi:
--   the cap: «همه، تیم هم» — at most two a day in all, the crew included, and the crew at most one of them, carrying everything new.
--     Not counted: the rest alert ("10 seconds left"), the "still open" reminder and the coach's doorbell. They answer something the
--     athlete (or Amir) is doing right now, and they have their own road (push-send ?only=rest, ?only=coach).
--   the words: «خوبه، همینا», as he read them:
--     train  "Day 2 is waiting" / the day's name (its focusTag, English in both languages, as the app shows a day's name)
--            «روز ۲ منتظرته» / the same name
--     crew   "Mina cheered you" / "and 4 more things"     «مینا برات دست زد» / «و ۴ تا چیز دیگه»
--     "Time to train" / «وقتِ تمرینه» stays only when there is no next day (between cycles, every plan day of the week done).
--     "and 1 more thing" / «و یه چیز دیگه» is the same line for one more: a draft, flagged to Amir.
--
-- What this does:
--   1. push_subs.cap_day, cap_n, cap_crew: how many counted notifications the athlete was sent on their local day cap_day, and how
--      many of those were the crew's. The same values on every phone row of the athlete: the count is the athlete's, not a phone's.
--   2. push_cap_take(athlete, kind, day): the one door. push-send asks it before it sends a group, and sends nothing when it says no.
--      It locks the athlete's rows first, so the hourly run and the crew's 15-minute run, which meet at :00, can never both take the
--      last place. push_cap_back() gives the place back when every phone failed. push_cap_left() asks the same without taking, for
--      the deciders, so a dry run tells the truth and the crew's watermark is not moved for a notification that cannot go.
--   3. push_next_day(athlete, day): the server's copy of program.html's suggestedDayId() (TWIN: change both). The day after the last
--      one trained in this cycle, the first from there not done (or covered by a spare) this training week; plan days only, this
--      week's and this version's days only. Nothing when the cycle is over. push_workout_lines() turns it into the words.
--   4. push_due(): the workout reminder names that day, and the cap is in.
--   5. crew_push_fold(): one crew notification for everything new (the aimed kinds stage96 sent one by one are in it now), naming one
--      event: an aimed one (a cheer, a reply, a mention) first, then a cheer on the athlete's own moment, then the newest.
--      crew_push_words(): the named event as the title and the count of the rest as the body.
--      crew_push_due(): says where a tap lands (`url`), because sw.js told a folded crew notification by its old title ("The crew has
--      been busy"), which is gone: several things open the Inbox, one opens the Crew tab, exactly as before. sw.js reads d.url first.
-- The lock-screen rule (docs/rules/push.md) stands: never a weight, reps, RPE, a check-in answer, pain, body weight or which habits
-- were missed. A day's name and a first name are not among them, and the crew still names a KIND, never what anyone wrote.
-- Safe to re-run.

do $stage154_guard$
begin
  if to_regclass('public.push_subs') is null or to_regprocedure('public.push_due(timestamp with time zone)') is null
     or to_regprocedure('public.crew_push_due(timestamp with time zone,boolean)') is null
     or to_regprocedure('public.crew_push_fold(timestamp with time zone)') is null
     or to_regprocedure('public.career_day(text)') is null or to_regclass('public.session_history') is null then
    raise exception 'stage154: stages 84, 86 and 66 are not all on this database. Nothing was changed.';
  end if;
end $stage154_guard$;

-- ── 1. The count ───────────────────────────────────────────────────────────────────────────────
alter table public.push_subs add column if not exists cap_day date;
alter table public.push_subs add column if not exists cap_n smallint not null default 0;
alter table public.push_subs add column if not exists cap_crew smallint not null default 0;

-- ── 2. The one door, and the same question without taking ──────────────────────────────────────
-- The kinds that count. 'amir' is stage155's From Amir; until it exists nothing asks for it.
create or replace function public.push_cap_left(p_athlete_id text, p_kind text, p_day date)
returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_kind is null or p_kind not in ('habits', 'workout', 'crew', 'cycle', 'amir') then true
    else coalesce((
      select case when max(s.cap_day) is null or max(s.cap_day) < p_day then true
                  else max(s.cap_n) < 2 and (p_kind <> 'crew' or max(s.cap_crew) < 1) end
        from public.push_subs s
       where s.athlete_id = p_athlete_id), true)
  end
$$;

create or replace function public.push_cap_take(p_athlete_id text, p_kind text, p_day date)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_day date; v_n int; v_c int;
begin
  if p_kind is null or p_kind not in ('habits', 'workout', 'crew', 'cycle', 'amir') then return true; end if;
  -- Every phone row of the athlete, locked: a second sender waits here and then reads the first one's count.
  perform 1 from public.push_subs where athlete_id = p_athlete_id for update;
  select max(cap_day), max(cap_n), max(cap_crew) into v_day, v_n, v_c from public.push_subs where athlete_id = p_athlete_id;
  if v_day is null or v_day < p_day then v_day := p_day; v_n := 0; v_c := 0; end if;
  if coalesce(v_n, 0) >= 2 or (p_kind = 'crew' and coalesce(v_c, 0) >= 1) then return false; end if;
  update public.push_subs
     set cap_day = v_day, cap_n = coalesce(v_n, 0) + 1, cap_crew = coalesce(v_c, 0) + case when p_kind = 'crew' then 1 else 0 end
   where athlete_id = p_athlete_id;
  return true;
end $$;

-- Every phone failed: the place is given back, and the kind is owed again (its own mark was never moved).
create or replace function public.push_cap_back(p_athlete_id text, p_kind text, p_day date)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind is null or p_kind not in ('habits', 'workout', 'crew', 'cycle', 'amir') then return; end if;
  update public.push_subs
     set cap_n = greatest(0, cap_n - 1),
         cap_crew = case when p_kind = 'crew' then greatest(0, cap_crew - 1) else cap_crew end
   where athlete_id = p_athlete_id and cap_day >= p_day;
end $$;

-- ── 3. The next day (TWIN of program.html's suggestedDayId(), lastTrainedDayId(), weekWindow(), careerWeekOf().spare) ─────
-- p_day is the athlete's own local day. One row (day_id, day_name) or none: none between cycles (the cycle is over), with no
-- programme, a free athlete, or every plan day of this training week done or covered by a spare.
create or replace function public.push_next_day(p_athlete text, p_day date)
returns table(day_id text, day_name text)
language plpgsql stable security definer set search_path = public as $$
declare
  d jsonb; cci int; cyc jsonb; sd date; ed date; total int; wk int; n int := 1;
  wfrom date; wto date; vl text[]; ver text; ids text[]; names text[];
  last_id text; last_i int; done text[]; len int; k int; j int;
begin
  select pr.data into d from public.programs pr where pr.athlete_id = p_athlete;
  if d is null or coalesce(d -> 'athlete' ->> 'tier', 'coached') = 'free' then return; end if;
  cci := case when jsonb_typeof(d -> 'currentCycleIndex') = 'number' and (d ->> 'currentCycleIndex') ~ '^\d{1,3}$'
              then (d ->> 'currentCycleIndex')::int else 0 end;
  cyc := case when jsonb_typeof(d -> 'cycles') = 'array' then d -> 'cycles' -> cci end;
  sd := public.career_day(cyc ->> 'startDate');
  ed := public.career_day(cyc ->> 'endDate');

  -- The training week (weekWindow()): the cycle's own weeks while it is dated and not over, else Monday to Sunday.
  if sd is not null and ed is not null then
    if p_day > ed then return; end if;                                   -- cycleOver(): Home suggests nothing
    total := greatest(1, round((ed - sd)::numeric / 7)::int);            -- cycleWeekInfo()
    wk := least(greatest(floor((p_day - sd)::numeric / 7)::int + 1, 1), total);
    wfrom := sd + (wk - 1) * 7;
    n := case when cyc -> 'baseline' = 'true'::jsonb then wk - 1 else wk end;   -- the plan's number: Week 0 on a baseline cycle
  else
    wfrom := p_day - (extract(isodow from p_day)::int - 1);
  end if;
  wto := wfrom + 6;

  -- The athlete's version (planVersionOf()): theirs when it is on the programme's list, else the list's first.
  select array_agg(x.v order by x.o) into vl
    from jsonb_array_elements_text(case when jsonb_typeof(d -> 'versions') = 'array' then d -> 'versions' else '[]'::jsonb end)
         with ordinality x(v, o)
   where x.v in ('adult', 'u16');
  if vl is not null then
    ver := case when (d -> 'athlete' ->> 'version') = any (vl) then d -> 'athlete' ->> 'version' else vl[1] end;
  end if;

  -- This week's plan days, in day order (resolveWeek() then the rotation's list): never an optional day.
  select array_agg(coalesce(x.dd ->> 'id', x.o::text) order by x.o),
         array_agg(left(nullif(btrim(x.dd ->> 'focusTag'), ''), 120) order by x.o)
    into ids, names
    from jsonb_array_elements(case when jsonb_typeof(d -> 'workouts' -> 'days') = 'array' then d -> 'workouts' -> 'days' else '[]'::jsonb end)
         with ordinality x(dd, o)
   where jsonb_typeof(x.dd) = 'object'
     and (x.dd -> 'optional') is distinct from 'true'::jsonb
     and (coalesce(jsonb_typeof(x.dd -> 'weeks'), '') <> 'array'
          or exists (select 1 from jsonb_array_elements_text(x.dd -> 'weeks') w(v)
                      where w.v ~ '^\s*-?\d+(\.\d+)?\s*$' and w.v::numeric = n))
     and (ver is null or coalesce(jsonb_typeof(x.dd -> 'versions'), '') <> 'array' or (x.dd -> 'versions') ? ver);
  len := coalesce(array_length(ids, 1), 0);
  if len = 0 then return; end if;

  -- The last plan day trained in this cycle (lastTrainedDayId(), from the history: newest first, as get_my_history() orders it).
  select h.day::text into last_id
    from public.session_history h
   where h.athlete_id = p_athlete and h.hidden_at is null
     and h.day::text = any (ids)
     and (sd is null or h.completed_on >= sd)
   order by h.completed_on desc, h.day desc
   limit 1;

  -- Done this training week (weekDoneDays()), and the spare (careerWeekOf(), stage106): a plan day finished twice or more in the
  -- week before, in the same cycle, from Season 1's first week, covers it this week.
  select coalesce(array_agg(distinct h.day::text), '{}') into done
    from public.session_history h
   where h.athlete_id = p_athlete and h.hidden_at is null and h.completed_on between wfrom and wto;
  if wk is not null and wk > 1 and p_day >= sd and wfrom >= date '2026-10-18' then
    done := done || coalesce((select array_agg(z.pd)
                                from (select h.day::text as pd from public.session_history h
                                       where h.athlete_id = p_athlete and h.hidden_at is null
                                         and h.completed_on between wfrom - 7 and wto - 7
                                       group by h.day having count(*) >= 2) z), '{}');
  end if;

  -- From the day after the last one, round the list, the first not done (none trained yet: from the first day).
  last_i := coalesce(array_position(ids, last_id), 0);
  for k in 0 .. len - 1 loop
    j := ((last_i + k) % len) + 1;
    if not (ids[j] = any (done)) then
      day_id := ids[j]; day_name := names[j];
      return next;
      return;
    end if;
  end loop;
  return;
end $$;

-- The workout reminder's words. A day: "Day 2 is waiting" over its name (else stage84's body). No day: stage84's lines as they were.
create or replace function public.push_workout_lines(p_day_id text, p_name text, p_lang text)
returns table(title text, body text)
language sql immutable set search_path = public as $$
  select case when p_lang = 'fa' then 'روز ' || translate(btrim(p_day_id), '0123456789', '۰۱۲۳۴۵۶۷۸۹') || ' منتظرته'
              else 'Day ' || btrim(p_day_id) || ' is waiting' end,
         coalesce(left(nullif(btrim(p_name), ''), 120),
                  case when p_lang = 'fa' then 'دو روزی می‌شه خبری نیست.' else 'It has been a couple of days.' end)
   where nullif(btrim(coalesce(p_day_id, '')), '') is not null
  union all
  select l.title, l.body from public.push_lines('workout', p_lang) l
   where nullif(btrim(coalesce(p_day_id, '')), '') is null
$$;

-- ── 4. push_due(): the day named, the cap in ───────────────────────────────────────────────────
create or replace function public.push_due(p_now timestamp with time zone default now())
returns table(endpoint text, p256dh text, auth text, athlete_id text, kind text, title text, body text, tag text, ttl integer, day date)
language sql stable security definer set search_path = public as $function$
  with phone as (
    select s.*,
           public.push_local(p_now, s.tz_offset) as local_at,
           public.push_local(p_now, s.tz_offset)::date as local_day,
           extract(hour from public.push_local(p_now, s.tz_offset))::int as local_hour
      from public.push_subs s
     where s.fails < 5
  ),
  ripe as (
    select p.* from phone p where p.local_hour = p.hour
  ),
  coached as (
    select r.*, (select coalesce(pr.data->'athlete'->>'tier', 'coached') <> 'free'
                   from public.programs pr where pr.athlete_id = r.athlete_id) as is_coached
      from ripe r
  ),
  judged as (
    select c.*,
      (c.is_coached and public.push_on(c.kinds, 'workout')
        and not exists (select 1 from public.career_facts f
                         where f.athlete_id = c.athlete_id and f.kind = 'session_finished'
                           and f.void_at is null and f.day > c.local_day - c.quiet_days)
        and not exists (select 1 from public.push_sent t
                         where t.athlete_id = c.athlete_id and t.day = c.local_day and t.kind = 'workout')
      ) as want_workout,
      (public.push_on(c.kinds, 'habits')
        and not exists (select 1 from public.career_facts f
                         where f.athlete_id = c.athlete_id and f.kind = 'habit_day'
                           and f.void_at is null and f.day = c.local_day)
        and not exists (select 1 from public.push_sent t
                         where t.athlete_id = c.athlete_id and t.day = c.local_day and t.kind = 'habits')
      ) as want_habits
      from coached c
  ),
  picked as (
    select j.*, case when j.want_workout then 'workout'
                     when j.want_habits then 'habits' end as kind
      from judged j
     where j.want_workout or j.want_habits
  )
  select p.endpoint, p.p256dh, p.auth, p.athlete_id, p.kind,
         l.title, l.body, p.kind as tag, 7200 as ttl, p.local_day
    from picked p
    -- stage154: the workout reminder names the next day (push_next_day(), the app's Next up); habits keep stage84's lines
    left join lateral (select nd.day_id, nd.day_name from public.push_next_day(p.athlete_id, p.local_day) nd
                        where p.kind = 'workout') nx on true
    cross join lateral (
      select w.title, w.body from public.push_workout_lines(nx.day_id, nx.day_name, p.lang) w where p.kind = 'workout'
      union all
      select h.title, h.body from public.push_lines(p.kind, p.lang) h where p.kind <> 'workout'
    ) l
   where public.push_cap_left(p.athlete_id, p.kind, p.local_day)   -- stage154: two a day in all
$function$;

-- ── 5. The crew: one notification for everything new, one event named ──────────────────────────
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

create or replace function public.crew_push_words(p_n integer, p_kind text, p_who text, p_mine boolean, p_lang text)
returns table(title text, body text)
language sql immutable set search_path = public as $function$
  with l as (select case when p_lang = 'fa' then 'fa' else 'en' end as lang),
  -- stage154: the title is always the one event named (who, and which kind of thing); the body counts the rest.
  -- Before: more than one thing was "The crew has been busy" / "6 new things to see", which named nobody.
  t as (
    select l.lang,
           case when l.lang = 'fa' then coalesce(w.fa, 'یه خبر تو تیم') else coalesce(w.en, 'Something in the crew') end as title
      from l
      left join (values
        ('post',        p_who || ' posted',                 p_who || ' پست گذاشت'),
        ('kudos_you',   p_who || ' cheered you',            p_who || ' برات دست زد'),
        ('kudos',       p_who || ' gave a cheer',           p_who || ' یه دست زد'),
        ('level',       p_who || ' reached a new level',    p_who || ' سطحش رفت بالا'),
        ('week',        p_who || ' held their week',        p_who || ' هفته‌شو کامل کرد'),
        ('mark',        p_who || ' hit a new mark',         p_who || ' یه دستاورد گرفت'),
        ('achievement', p_who || ' earned an achievement',  p_who || ' یه دستاورد گرفت'),
        ('best',        p_who || ' set a personal best',    p_who || ' رکورد زد'),
        ('cycle',       p_who || ' finished a cycle',       p_who || ' یه دوره تموم کرد'),
        ('honour',      p_who || ' took an honour',         p_who || ' یه افتخار برد'),
        ('open',        p_who || ' played the Monthly Open', p_who || ' تو مسابقهٔ ماه بازی کرد'),
        ('joined',      p_who || ' joined the crew',        p_who || ' اومد تو تیم'),
        -- stage96: the aimed kinds. A name and a kind, never what was written.
        ('cheer',       p_who || ' sent you a cheer',       p_who || ' برات یه تشویق فرستاد'),   -- FA DRAFT for Amir
        ('reply',       p_who || ' replied to your post',   p_who || ' به پستت جواب داد'),        -- FA DRAFT for Amir
        ('mention',     p_who || ' mentioned you',          p_who || ' تو رو منشن کرد')           -- FA DRAFT for Amir
      ) as w(k, en, fa)
        on w.k = case when p_kind = 'kudos' and coalesce(p_mine, false) then 'kudos_you' else p_kind end
  )
  select t.title,
         case when coalesce(p_n, 1) <= 1 then case when t.lang = 'fa' then 'یه سر بزن.' else 'Have a look.' end
              when p_n = 2 then case when t.lang = 'fa' then 'و یه چیز دیگه' else 'and 1 more thing' end   -- FA DRAFT for Amir
              else case when t.lang = 'fa' then 'و ' || translate((p_n - 1)::text, '0123456789', '۰۱۲۳۴۵۶۷۸۹') || ' تا چیز دیگه'
                        else 'and ' || (p_n - 1)::text || ' more things' end
         end
    from t
$function$;

-- crew_push_due() gains `url`, where a tap lands, so its shape changes: dropped and made again with the same grants.
drop function if exists public.crew_push_due(timestamp with time zone, boolean);
create function public.crew_push_due(p_now timestamp with time zone default now(), p_mark boolean default true)
returns table(endpoint text, p256dh text, auth text, athlete_id text, kind text, title text, body text, tag text, ttl integer, day date, url text)
language plpgsql security definer set search_path = public as $function$
-- ⚠️ This function RETURNS a column called athlete_id, so inside it a bare `athlete_id` is both an
-- output parameter and a column of crew_push_seen, and the insert below (its column list and its
-- `on conflict`) is refused as ambiguous. The column is what is meant everywhere here. (stage86's rehearsal found this.)
#variable_conflict use_column
begin
  perform public.crew_push_sweep();

  -- The cutoff this send is covering. Written before a single push leaves, so an event that arrives
  -- while the sender is working is kept for the next tick rather than stepped over.
  if coalesce(p_mark, true) then
    insert into public.crew_push_seen (athlete_id, pending, at)
    -- stage96: DISTINCT. An athlete with two subscribed phones is two rows of the fold, and one INSERT cannot touch the same watermark twice.
    select distinct f.athlete_id, p_now, now() from public.crew_push_fold(p_now) f
    on conflict (athlete_id) do update set pending = p_now, at = now();
  end if;

  -- stage154: `url`. Several things open the Inbox, one opens the Crew tab (Home Crowd steps 1 and 2d). sw.js used to tell the two
  -- apart by the folded title, which is gone; it reads d.url before anything else.
  return query
    select f.endpoint, f.p256dh, f.auth, f.athlete_id, 'crew'::text,
           w.title, w.body, 'crew'::text, 3600, f.day,
           case when f.n > 1 then '/program.html#inbox' else '/program.html#crew' end
      from public.crew_push_fold(p_now) f
      cross join lateral public.crew_push_words(f.n, f.one_kind, f.one_who, f.one_mine, f.lang) w;
end $function$;

-- ── Grants: the sender's service role only, as every push function before them ────────────────
revoke all on function public.push_cap_left(text, text, date) from public, anon, authenticated;
revoke all on function public.push_cap_take(text, text, date) from public, anon, authenticated;
revoke all on function public.push_cap_back(text, text, date) from public, anon, authenticated;
revoke all on function public.push_next_day(text, date) from public, anon, authenticated;
revoke all on function public.push_workout_lines(text, text, text) from public, anon, authenticated;
revoke all on function public.crew_push_due(timestamp with time zone, boolean) from public, anon, authenticated;
grant execute on function public.push_cap_left(text, text, date) to service_role;
grant execute on function public.push_cap_take(text, text, date) to service_role;
grant execute on function public.push_cap_back(text, text, date) to service_role;
grant execute on function public.push_next_day(text, date) to service_role;
grant execute on function public.push_workout_lines(text, text, text) to service_role;
grant execute on function public.crew_push_due(timestamp with time zone, boolean) to service_role;
