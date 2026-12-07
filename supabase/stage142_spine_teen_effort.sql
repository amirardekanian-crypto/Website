-- stage142 — the under-16 condition says "Effort", like every card (2026-12-07, course move step 12, the block-week walk)
--
-- Why: stage140 wrote the English twin of the old course's under-16 lines as "RPE 7 at most, at least 6 reps". The athlete never
-- meets the word RPE: every card says "Effort 6/10", the effort sheet explains effort out of 10, and the Farsi line already says
-- «حداکثر فشار ۷ از ۱۰» (effort 7 out of 10). On the live About sheet of Trap Bar Deadlift (the test buyer, week 1 of Build) the
-- Under 16 · Limited row was the one place that said RPE (COM-3: plain words).
--
-- What: in the 36 English lines that start "RPE 7 at most", those words become "Effort 7 out of 10 at most". Nothing else in the
-- line changes; teen_fa, the tag and every other field are untouched. Every change is kept in spine_versions by exercises_version_trg.
--
-- Check after:
--   select count(*) from public.exercises where teen ~* '\mRPE\M';                          -- 0
--   select count(*) from public.exercises where teen like 'Effort 7 out of 10 at most%';    -- 36

update public.exercises
   set teen = 'Effort 7 out of 10 at most' || substr(teen, length('RPE 7 at most') + 1)
 where teen like 'RPE 7 at most%';
