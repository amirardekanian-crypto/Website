-- stage148 — three course lines from the new-customer walk (2026-12-07, course move step 12; Amir: "Yes, all nine")
--
-- Why (the walk: the test buyer on the live site, a new customer from the start button to a logged day 1):
--   11. The start page's how-to says to pick a weight at "RPE 7", while every card says "Effort". It now says Effort, out of 10, and that each
--       week's card gives its own (week 1 is Effort 6).
--   15. The safety list asks "Is any of these true for you?", but its last line ("Ask your doctor: …") is an instruction, not something that is
--       true or not. It leaves the list and becomes a line under it (start.safety.ask / ask_fa).
--   18. The warm-up says "(10 min)" and holds 13 moves: a 2-min run, 1 min of shuffle and carioca, 8 more drills one round each side, 5 × 5 s foot
--       holds a side, 2 × 15 m skips and 2 × 10 pogos, about 12 minutes of work and 2 of moving between them. It now says "(15 min)".
--
-- What:
--   * Two twins get a new English and a fa_app (stage143's mechanism), made with replace() from the course's own text, so no course text enters
--     this public repository beyond the changed words. tps_content and the old course app change in nothing.
--   * The doctor line's twin is marked body.safety_for = 'ask'. public.course_master_split_safety(m) moves a marked line out of start.safety.items /
--     items_fa into start.safety.ask / ask_fa. course_master_build() runs it after stage146's split. program.html shows `ask` as a line under the
--     list (the safety question, the start page's Safety fold); an older app copy shows the list as before, less that line.
--   * course_master_publish(), which syncs every buyer's copy.
--
-- Check after:
--   select data::jsonb #>> '{start,safety,ask}', jsonb_array_length(data::jsonb #> '{start,safety,items}') from public.programs where athlete_id = 'tps-master';
--   select data::jsonb #>> '{start,howToUse,2,text}' from public.programs where athlete_id = 'tps-master';   -- ends "its own Effort."

update public.course_en
   set body = body || jsonb_build_object(
         'en', replace(body ->> 'en', 'That is RPE 7.', 'That is Effort 7 out of 10. Each week''s card gives its own Effort.'),
         'fa_app', replace(body ->> 'fa', 'این یعنی RPE ۷.', 'این یعنی شدت ۷ از ۱۰. کارت هر هفته شدت خودش را می‌گوید.')),
       updated_at = now()
 where kind = 'twin' and body ->> 'en' like 'There is no weight number on the card.%That is RPE 7.';

update public.course_en
   set body = body || jsonb_build_object('en', 'Warm-up (15 min)', 'fa_app', replace(body ->> 'fa', '۱۰', '۱۵')), updated_at = now()
 where kind = 'twin' and body ->> 'en' = 'Warm-up (10 min)';

update public.course_en set body = body || '{"safety_for": "ask"}'::jsonb, updated_at = now()
 where kind = 'twin' and body ->> 'path' = '.start.safety.items_fa[5]' and body ->> 'en' like 'Ask your doctor:%';

create or replace function public.course_master_split_safety(m jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare s jsonb := m #> '{start,safety}'; en jsonb; fa jsonb; i int; tag text;
  keep jsonb := '[]'; keep_fa jsonb := '[]'; ask text; ask_fa text;
begin
  if s is null or jsonb_typeof(s -> 'items_fa') is distinct from 'array' then return m; end if;
  en := coalesce(s -> 'items', '[]'); fa := s -> 'items_fa';
  for i in 0 .. jsonb_array_length(fa) - 1 loop
    tag := (select c.body ->> 'safety_for' from public.course_en c
             where c.kind = 'twin' and c.body ->> 'safety_for' is not null
               and (c.body ->> 'en' = en ->> i or coalesce(nullif(c.body ->> 'fa_app', ''), c.body ->> 'fa') = fa ->> i) limit 1);
    if tag = 'ask' and ask_fa is null then ask := en ->> i; ask_fa := fa ->> i;
    else keep := keep || jsonb_build_array(en -> i); keep_fa := keep_fa || jsonb_build_array(fa -> i);
    end if;
  end loop;
  if ask_fa is null then return m; end if;
  s := s || jsonb_build_object('items_fa', keep_fa, 'ask_fa', ask_fa)
         || case when s ? 'items' then jsonb_build_object('items', keep) else '{}' end
         || case when ask is not null then jsonb_build_object('ask', ask) else '{}' end;
  return jsonb_set(m, '{start,safety}', s);
end
$$;

create or replace function public.course_master_build() returns jsonb
  language sql stable set search_path = public
as $$ select public.course_master_split_safety(public.course_master_split_ready(public.course_master_build_core())) $$;

revoke all on function public.course_master_build() from public, anon, authenticated;
revoke all on function public.course_master_split_safety(jsonb) from public, anon, authenticated;
grant execute on function public.course_master_build() to service_role;
grant execute on function public.course_master_split_safety(jsonb) to service_role;

select public.course_master_publish();
