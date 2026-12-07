-- stage144 — the course's Farsi names the days in English, as program.html's rows do (2026-12-07, course move step 12; Amir: "Yes, all of them")
--
-- Why: every day's name is English on every phone (Amir, 2026-11-22), so a Farsi phone's rows read "GYM A · STRENGTH & POWER", "Court B …",
-- "+ Conditioning". The course's Farsi texts (week notes, coach's notes, the start page, lessons: about 40 distinct texts) still named them
-- «باشگاه A», «زمین B», «باشگاه C» and, in the start page's how-to line, (استقامت در زمین، سرعت و چابکی، مقاوم‌سازی و تحرک‌پذیری), days the athlete
-- could not find under those names. stage143 fixed the add-on guide alone; this does the rest the same way.
--
-- What: every twin whose Farsi names one of those days gets a `fa_app` (stage143: the Farsi program.html shows; the old course app keeps reading
-- tps_content, which changes in nothing) = its Farsi with the day names in English, made here with replace() so no course text enters this public
-- repository. A twin that already has a fa_app is changed on top of it. "استقامت در زمین" alone or with a colon is a SECTION title ("Court
-- conditioning"), not the day, and is left as it is. Then course_master_publish(), which syncs every buyer's copy.
--
-- Check after (both 0):
--   select count(*) from public.course_en where kind = 'twin' and coalesce(nullif(body ->> 'fa_app', ''), body ->> 'fa') ~ '(باشگاه|زمین) [ABC]';
--   select count(*) from jsonb_path_query((select data::jsonb from public.programs where athlete_id = 'tps-master'), 'strict $.**') v
--    where jsonb_typeof(v) = 'string' and v #>> '{}' ~ '(باشگاه|زمین) [ABC]';

update public.course_en
   set body = body || jsonb_build_object(
         'fa_app', replace(replace(replace(replace(coalesce(nullif(body ->> 'fa_app', ''), body ->> 'fa'),
                     '(استقامت در زمین، سرعت و چابکی، مقاوم‌سازی و تحرک‌پذیری)', '(+ Conditioning، + Speed & Agility، + Robustness & Mobility)'),
                     'باشگاه A', 'Gym A'),
                     'زمین B', 'Court B'),
                     'باشگاه C', 'Gym C'),
         'src_app', coalesce(body ->> 'src_app', 'stage144')),
       updated_at = now()
 where kind = 'twin'
   and nullif(btrim(body ->> 'en'), '') is not null
   and coalesce(nullif(body ->> 'fa_app', ''), body ->> 'fa') ~ '((باشگاه|زمین) [ABC]|\(استقامت در زمین، سرعت و چابکی، مقاوم‌سازی و تحرک‌پذیری\))';

select public.course_master_publish();
