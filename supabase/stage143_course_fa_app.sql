-- stage143 — a twin can hold the Farsi program.html shows (2026-12-07, course move step 12, the block-week walk; Amir: "Yes, fix both")
--
-- Why: the course master (stage138) takes every Farsi text from tps_content, which the OLD course app still reads until the move. Two of those
-- texts are wrong in program.html only, so tps_content must not change:
--   1. The test day's ready list says: no pain that the «درد و علامت‌های خطر» ("Pain and warning signs") section tells you to stop for. program.html
--      has no section by that name. The list it means is on the start page, in the Safety fold, headed "Stop at once and see a doctor if…" (the
--      same place every day's "If something feels wrong" opens).
--   2. The add-on guide ("Extras, if you want") names the days in Farsi (باشگاه A, زمین B, «+ استقامت در زمین» …) while program.html shows every
--      day's name in English (Amir, 2026-11-22), so the paragraph named days the athlete could not find on the rows under it.
--
-- What:
--   * public.course_fa_of(p_fa): the Farsi program.html shows for a source Farsi text: the twin row's body.fa_app when it has one, else the
--     source text itself. course_t() and course_tw() write it into every `_fa` key. A twin is still found by the md5 of the SOURCE Farsi
--     (course_twin_id), so every other twin is untouched; course_master_gaps also accepts a `_fa` text that is a twin's fa_app.
--   * The two twins get their fa_app (the add-on guide's is the course's own text with the day names in English, made here with replace(), so no
--     course text enters this public repository) and the ready line a new English, in the same words.
--   * course_master_publish() again: the master changes, and the stage137 trigger syncs every buyer's copy.
-- The old course app (tps_content) changes in nothing. To undo one fix: remove that twin's fa_app (and put back its en) and publish.
--
-- Check after:
--   select data::jsonb #> '{tests,day,ready}' ->> 1, data::jsonb #> '{tests,day,ready_fa}' ->> 1 from public.programs where athlete_id = 'tps-master';
--   select data::jsonb #> '{cycles,0,addonGuide}' ->> 'text_fa' ~ 'Gym A' from public.programs where athlete_id = 'tps-master';   -- true

create or replace function public.course_fa_of(p_fa text) returns text
  language sql stable set search_path = public
as $$ select coalesce((select nullif(btrim(c.body ->> 'fa_app'), '') from public.course_en c where c.kind = 'twin' and c.id = public.course_twin_id(p_fa)), p_fa) $$;

-- {key: english, key_fa: farsi}; a text with no Farsi stays as it is; no English yet = only the _fa key (course_master_gaps finds it)
create or replace function public.course_t(p_key text, p_fa text) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare en text;
begin
  if p_fa is null or btrim(p_fa) = '' then return '{}'::jsonb; end if;
  if not public.course_has_fa(p_fa) then return jsonb_build_object(p_key, p_fa); end if;
  en := public.course_en_of(p_fa);
  return case when en is null then jsonb_build_object(p_key || '_fa', public.course_fa_of(p_fa))
              else jsonb_build_object(p_key, en, p_key || '_fa', public.course_fa_of(p_fa)) end;
end
$$;

-- a whole Farsi tree twinned: a string gets its English and a _fa twin, a list of strings a list of each, objects and lists of objects recurse
create or replace function public.course_tw(p jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare o jsonb := '{}'::jsonb; k text; v jsonb; x jsonb; en text; arr jsonb; fa jsonb; ok boolean;
begin
  if jsonb_typeof(p) = 'array' then
    return coalesce((select jsonb_agg(public.course_tw(e) order by n) from jsonb_array_elements(p) with ordinality t(e, n)), '[]'::jsonb);
  elsif jsonb_typeof(p) is distinct from 'object' then
    return p;
  end if;
  for k, v in select * from jsonb_each(p) loop
    continue when k in ('_notes', 'icon');
    if jsonb_typeof(v) = 'string' then
      o := o || public.course_t(k, v #>> '{}');
    elsif jsonb_typeof(v) = 'array' and exists (select 1 from jsonb_array_elements(v) e where jsonb_typeof(e) = 'string' and public.course_has_fa(e #>> '{}')) then
      arr := '[]'::jsonb; fa := '[]'::jsonb; ok := true;
      for x in select e from jsonb_array_elements(v) e loop
        if jsonb_typeof(x) = 'string' and public.course_has_fa(x #>> '{}') then
          en := public.course_en_of(x #>> '{}');
          if en is null then ok := false; end if;
          arr := arr || to_jsonb(coalesce(en, ''));
          fa := fa || to_jsonb(public.course_fa_of(x #>> '{}'));
        else
          arr := arr || jsonb_build_array(x);
          fa := fa || jsonb_build_array(x);
        end if;
      end loop;
      if ok then o := o || jsonb_build_object(k, arr); end if;
      o := o || jsonb_build_object(k || '_fa', fa);
    else
      o := o || jsonb_build_object(k, public.course_tw(v));
    end if;
  end loop;
  return o;
end
$$;

-- the gap check: a `_fa` text that is a twin's fa_app has its English in that twin (stage138's own definition, one condition added)
create or replace function public.course_master_gaps(p jsonb) returns table (fa text, path text)
  language sql stable set search_path = public
as $$
  with recursive w(path, v, under_fa) as (
    select ''::text, p, false
    union all
    select w.path || c.step, c.v, w.under_fa or c.isfa
      from w, lateral (
        select '.' || e.k step, e.v, (e.k like '%\_fa') isfa
          from jsonb_each(case when jsonb_typeof(w.v) = 'object' then w.v else '{}'::jsonb end) e(k, v) where e.k <> 'blocks_fa'
        union all
        select '[' || (a.n - 1) || ']', a.v, false
          from jsonb_array_elements(case when jsonb_typeof(w.v) = 'array' then w.v else '[]'::jsonb end) with ordinality a(v, n)
      ) c
  )
  select v #>> '{}', min(path)
    from w
   where jsonb_typeof(v) = 'string' and public.course_has_fa(v #>> '{}')
     and (not under_fa or (public.course_en_of(v #>> '{}') is null
          and not exists (select 1 from public.course_en c where c.kind = 'twin' and c.body ->> 'fa_app' = v #>> '{}' and nullif(btrim(c.body ->> 'en'), '') is not null)))
   group by 1
$$;

-- 1. the ready line points at the list that exists
update public.course_en
   set body = body || jsonb_build_object(
         'en', 'You have none of the signs under "Stop at once and see a doctor if…" (start page, Safety).',
         'fa_app', 'هیچ‌کدام از نشانه‌های بخش «همان لحظه بایستید و پیش پزشک بروید، اگر…» (صفحهٔ شروع، ایمنی) را ندارید.',
         'src_app', 'stage143'),
       updated_at = now()
 where kind = 'twin' and body ->> 'fa' like '%«درد و علامت‌های خطر»%' and body ->> 'en' like '%"Pain and warning signs"%';

-- 2. the add-on guide names the days as the rows do, in English
update public.course_en
   set body = body || jsonb_build_object(
         'fa_app', replace(replace(replace(replace(replace(replace(body ->> 'fa',
                     '«+ استقامت در زمین»', '«+ Conditioning»'),
                     '«+ سرعت و چابکی»', '«+ Speed & Agility»'),
                     '«+ مقاوم‌سازی و تحرک‌پذیری»', '«+ Robustness & Mobility»'),
                     'باشگاه A', 'Gym A'),
                     'زمین B', 'Court B'),
                     'باشگاه C', 'Gym C'),
         'src_app', 'stage143'),
       updated_at = now()
 where kind = 'twin' and body ->> 'fa' like '%«+ استقامت در زمین»%' and body ->> 'en' like 'Every week has three main sessions for everyone: Gym A, Court B and Gym C.%';

select public.course_master_publish();
