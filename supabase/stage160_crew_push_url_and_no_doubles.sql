-- stage160_crew_push_url_and_no_doubles.sql — two crew fixes (logic audit X-2 and X-10, 2026-12-10)
--
-- 1. X-2: the crew notification's tap. stage154 sent every notification that carried more than one thing to the Inbox, but the Inbox
--    only lists what people did TO the athlete (cheers, replies, mentions, likes on their own moment, a new member). A notification
--    that named "Mina posted" and opened the Inbox showed nothing of the kind: the post is on the Crew tab. Now the Inbox is the
--    landing only when the named event is one the Inbox shows; everything else lands on Crew, as a single event always did.
--    crew_push_due() is otherwise stage154's, word for word.
-- 2. X-10: a reply or a question sent twice on a slow line. A post already carries a key from the phone (stage92); a reply and a
--    question did not, so a tap after a timeout wrote the same words again. Now the same words from the same athlete in the same
--    place within two minutes (a reply) or ten (a question) are the one already written: the second call returns what the first
--    did and writes nothing. (A deliberate repeat after the window is still allowed.) Both functions are patched from their live
--    definition (the stage92 way), one line each; each patch checks its anchor and does nothing if already in.
-- No table or column changes, nothing to back up. Safe to re-run.

begin;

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
           -- stage160 (logic audit X-2): the Inbox lists what people did TO the athlete (a cheer, a reply, a mention, a like on their own moment, a new
           -- member), never a post or a level. A notification that names one of those and carries more opens the Inbox, where the named thing is the
           -- first row; one that names anything else (a post, a level, a week) opens the Crew tab, where it is. One thing alone keeps the Crew landing.
           case when f.n > 1 and (f.one_kind in ('cheer', 'reply', 'mention', 'joined') or (f.one_kind = 'kudos' and coalesce(f.one_mine, false)))
                then '/program.html#inbox' else '/program.html#crew' end
      from public.crew_push_fold(p_now) f
      cross join lateral public.crew_push_words(f.n, f.one_kind, f.one_who, f.one_mine, f.lang) w;
end $function$;

revoke all on function public.crew_push_due(timestamp with time zone, boolean) from public, anon, authenticated;
grant execute on function public.crew_push_due(timestamp with time zone, boolean) to service_role;

-- ── X-10: crew_reply() ────────────────────────────────────────────────────────────────────────
do $stage160_reply$
declare d text; a text := '  if (select count(*) from public.crew_replies r where r.athlete_id = v_me and r.created_at >= date_trunc(''day'', now())) >= 30 then';
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname = 'crew_reply' and p.pronargs = 2;
  if d is null then raise exception 'stage160: crew_reply(uuid,text) not found. Nothing was changed.'; end if;
  if position('stage160' in d) > 0 then raise notice 'stage160: crew_reply already has it, left alone'; return; end if;
  if position(a in d) = 0 then
    raise exception 'stage160: crew_reply() does not look as expected (the daily cap was not found). Nothing was changed.';
  end if;
  -- After the athlete's lock, before the caps: two taps cannot both pass, and a repeat does not count toward the day's thirty.
  d := replace(d, a,
'  -- stage160 (X-10): the same words, same post, same athlete, in the last two minutes are the reply already written: a second tap on a slow line.
  if exists (select 1 from public.crew_replies r where r.post_id = p_post and r.athlete_id = v_me and r.body = v_body and r.created_at > now() - interval ''2 minutes'') then
    return jsonb_build_object(''post'', p_post, ''replies'', public.crew_reply_rows(p_post, v_me));
  end if;
' || a);
  execute d;
end
$stage160_reply$;

-- ── X-10: crew_ask() ──────────────────────────────────────────────────────────────────────────
do $stage160_ask$
declare d text; a text := '  if (select count(*) from public.crew_questions q where q.athlete_id = v_me and q.created_at > now() - interval ''1 day'') >= 3 then';
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname = 'crew_ask' and p.pronargs = 2;
  if d is null then raise exception 'stage160: crew_ask(text,boolean) not found. Nothing was changed.'; end if;
  if position('stage160' in d) > 0 then raise notice 'stage160: crew_ask already has it, left alone'; return; end if;
  if position(a in d) = 0 then
    raise exception 'stage160: crew_ask() does not look as expected (the daily cap was not found). Nothing was changed.';
  end if;
  d := replace(d, a,
'  -- stage160 (X-10): the same question from the same athlete in the last ten minutes is the one already asked (a second tap on a slow line); it does not count toward the three a day.
  select q.id into v_id from public.crew_questions q where q.athlete_id = v_me and q.body = v_body and q.created_at > now() - interval ''10 minutes'' limit 1;
  if v_id is not null then return jsonb_build_object(''ok'', true, ''id'', v_id); end if;
' || a);
  execute d;
end
$stage160_ask$;

commit;
