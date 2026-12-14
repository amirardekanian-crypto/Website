-- stage161_words_other_site.sql — a player's words on the other language's site too (2026-12-13)
--
-- Amir, 2026-12-13, about Morteza's Farsi words: "tuye versione english ham bayad bashe" (it should be on the English version too).
-- Until now a card showed only on the site of the language it was written in (stage152: lang decides). This adds the same card in the
-- other language, written by the coach with the player's OK, in three columns:
--   alt_name  the name as the other site shows it ("Morteza B." for "مرتضی ب.")
--   alt_text  the words in the other language, the same meaning, nothing added
--   alt_role  the line under the name in the other language
-- site_words(lang) now returns, for the other site, every live card whose alt_name and alt_text are set, under the same rules as
-- before (live, shared, 18+, newest first, 24 at most). Taking it back (words_withdraw) or Take down (coach_words) ends both, because
-- both read site_state. No call writes these columns: the coach sets them by SQL, after the player said yes.
-- A PERSON'S DATA in an existing table: no new table, so BACKUP_TABLES and coach_erase_person() need nothing; the snapshot is made again.
-- Safe to re-run.

do $stage161_guard$
begin
  if to_regclass('public.athlete_words') is null or to_regprocedure('public.site_words(text)') is null then
    raise exception 'stage161: athlete_words or site_words() is missing (stage152). Nothing was changed.';
  end if;
end $stage161_guard$;

alter table public.athlete_words add column if not exists alt_name text check (char_length(alt_name) <= 80);
alter table public.athlete_words add column if not exists alt_text text check (char_length(alt_text) <= 600);
alter table public.athlete_words add column if not exists alt_role text check (char_length(alt_role) <= 60);

create or replace function public.site_words(p_lang text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(jsonb_agg(c.card order by c.at desc), '[]'::jsonb) from (
    select jsonb_build_object(
             'name', case when w.lang = l.lang then w.shown_name else w.alt_name end,
             'role', case when w.lang = l.lang then w.site_role else w.alt_role end,
             'text', case when w.lang = l.lang then w.site_text else w.alt_text end,
             'photo', case when w.share = 'photo' then w.photo end,
             'cycles', (select case when (p.data ->> 'currentCycleIndex') ~ '^\d+$' then (p.data ->> 'currentCycleIndex')::int + 1 else 1 end
                          from public.programs p where p.athlete_id = w.athlete_id),
             'sessions', (select count(*) from public.session_history s where s.athlete_id = w.athlete_id and s.hidden_at is null)) as card,
           coalesce(w.ok_at, w.decided_at, w.created_at) as at
      from public.athlete_words w
      cross join (select case when p_lang = 'fa' then 'fa' else 'en' end as lang) l
     where w.site_state = 'live' and w.share <> 'none'
       and ((w.lang = l.lang and w.site_text is not null and w.shown_name is not null)
         or (w.lang <> l.lang and w.alt_text is not null and w.alt_name is not null))
       and public.words_can_share(w.athlete_id)
     order by coalesce(w.ok_at, w.decided_at, w.created_at) desc
     limit 24
  ) c
$$;

revoke all on function public.site_words(text) from public;
grant execute on function public.site_words(text) to anon, authenticated, service_role;
