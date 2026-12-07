-- stage145 — "How to read your session" names the days in English too (2026-12-07, course move step 12; Amir: "Yes, all of them")
--
-- Why: stage144 gave every twinned course text the days' English names. The course-only lesson "How to read your session" is not twinned: its two
-- languages are stage138's own words in public.course_read_card_sections() (written for program.html only; the old course app keeps
-- tps_content's own). Its Farsi still said «باشگاه A، زمین B و باشگاه C» and «جای زمین B را می‌گیرد».
--
-- What: the function's live definition with those three names in English (Gym A, Court B, Gym C), re-created from pg_get_functiondef so nothing
-- else in it can drift; then course_master_publish(), which syncs every buyer's copy.
--
-- Check after (0):
--   select count(*) from jsonb_path_query((select data::jsonb from public.programs where athlete_id = 'tps-master'), 'strict $.**') v
--    where jsonb_typeof(v) = 'string' and v #>> '{}' ~ '(باشگاه|زمین) [ABC]';

do $$
declare d text := pg_get_functiondef('public.course_read_card_sections()'::regprocedure);
begin
  execute replace(replace(replace(d, 'باشگاه A', 'Gym A'), 'زمین B', 'Court B'), 'باشگاه C', 'Gym C');
end
$$;

select public.course_master_publish();
