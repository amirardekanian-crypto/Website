-- stage140 — the course's under-16 lines come to the Spine (2026-12-07, course move step 12; Amir: "Yes, carry them")
--
-- Why: stage134 gave the Spine `teen` / `teen_fa` (the under-16 line, shown on the About sheet only to an under-16 account), but
-- nothing filled them: 0 of 460 entries had one. The old course app (tps_content, exercises-1..5) had an under-16 line on every
-- exercise; the walk of the under-16 version (2026-12-07) found 73 that say something real ("Limited: RPE 7 at most, at least 6
-- reps, never a max test", "a 1 to 2 kg ball", "short lever only"). An under-16 buyer moving to program.html would have lost them.
--
-- What: for those 73 entries, `teen_fa` is the old course's own Farsi, copied from tps_content here (never retyped), and `teen` is
-- its English twin, written for this stage (plain words, COM-3). The 41 that only say «مجاز.» ("Allowed.") are left out: they say
-- nothing. An entry that already has a teen line keeps it (none did). Every change is kept in spine_versions by
-- exercises_version_trg, so a line can be put back from coach.html's history.
--
-- Check after:
--   select count(*) from public.exercises where teen is not null and teen_fa is not null;   -- 73
--   select count(*) from jsonb_array_elements(public.get_exercises_fa()) x where x ? 'teen' and x->>'teen' is not null;   -- 73

with en(id, teen) as (values
  ('45-degree-cut', 'Limited: the fast approach starts one week later than for adults.'),
  ('barbell-back-squat', 'Limited: RPE 7 at most, at least 6 reps, never a max test. Always inside a rack with the safety bars set.'),
  ('box-drop', 'Instead: Step-Off Landing from 20 cm. Box Drop is only for 16 and over, from week 9.'),
  ('box-jump', 'Limited: a box of 30 cm at most, and always step down. Counts toward the session''s jumps.'),
  ('broad-jump', 'Allowed: land every jump firmly. Counts toward the session''s jumps.'),
  ('cable-external-rotation', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('cable-reverse-wood-chop', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('cable-wood-chop', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('called-court-pattern', 'Not under 16: every cue comes at the split step (Two-Cue Court Reaction).'),
  ('chest-supported-dumbbell-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('chin-up', 'Limited: RPE 7 at most, at least 6 reps, with an assistance band.'),
  ('continuous-broad-jump', 'Limited: 4 jumps in a row at most, and land the last one firmly.'),
  ('copenhagen-plank', 'Limited: short lever only (knee on the bench).'),
  ('crossover-recovery-sprint', 'Allowed. Never timed as a max test.'),
  ('crossover-start', 'Allowed. Never timed as a max test.'),
  ('drop-step-and-drive', 'Allowed. Never timed as a max test.'),
  ('dumbbell-b-stance-romanian-deadlift', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-bulgarian-split-squat', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-lateral-lunge', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-reverse-lunge', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-single-leg-romanian-deadlift', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-split-squat', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('dumbbell-wrist-extension', 'Limited: RPE 7 at most.'),
  ('falling-start', 'Allowed. Never timed as a max test.'),
  ('front-rack-carry', 'Limited: RPE 7 at most.'),
  ('half-kneeling-bottoms-up-kettlebell-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('half-kneeling-medicine-ball-side-throw', 'Limited: a 1 to 2 kg ball.'),
  ('half-kneeling-single-arm-cable-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('half-kneeling-single-arm-dumbbell-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('half-kneeling-single-arm-landmine-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('hurdle-hop', 'Limited: a hurdle of 15 cm at most, 4 hops in a row at most.'),
  ('inverted-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('lateral-bound', 'Limited: short bounds, 3 in a row at most.'),
  ('lateral-hurdle-hop', 'Limited: a hurdle of 15 cm at most, 4 hops in a row at most.'),
  ('meadows-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('medicine-ball-overhead-throw', 'Limited: a 1 to 2 kg ball.'),
  ('medicine-ball-rotational-throw', 'Limited: a 1 to 2 kg ball.'),
  ('medicine-ball-side-throw', 'Limited: a 1 to 2 kg ball.'),
  ('neutral-grip-pull-up', 'Limited: RPE 7 at most, at least 6 reps, with an assistance band.'),
  ('nordic-hamstring-curl', 'Limited: always with an assistance band.'),
  ('overhead-carry', 'Limited: RPE 7 at most.'),
  ('repeated-sprint', 'Allowed. Rest is never under 30 seconds, and it is never timed as a max test.'),
  ('rotational-jump', 'Allowed: land every jump firmly.'),
  ('rotational-wall-slam', 'Limited: a 1 to 2 kg ball.'),
  ('seated-dumbbell-calf-raise', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('seated-dumbbell-overhead-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('seated-single-arm-cable-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('shadow-court-pattern', 'Limited: the fast approach starts one week later than for adults.'),
  ('shuffle-to-sprint', 'Limited: the fast approach starts one week later than for adults.'),
  ('single-arm-dumbbell-overhead-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('single-arm-dumbbell-push-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('single-arm-dumbbell-row', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('single-arm-eccentric-wrist-extension', 'Limited: RPE 7 at most.'),
  ('single-arm-landmine-push-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('single-leg-box-jump', 'Limited: a box of 30 cm at most, and always step down.'),
  ('single-leg-dumbbell-hip-thrust', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('single-leg-hop-and-stick', 'Allowed. Counts toward the session''s jumps.'),
  ('single-leg-lateral-hop', 'Limited: 3 hops in a row at most on one leg.'),
  ('snap-down', 'Allowed. It is landing practice and does not count as a jump.'),
  ('split-step-lateral-bound', 'Limited: land every bound firmly.'),
  ('split-step-to-net-sprint', 'Allowed. Never timed as a max test.'),
  ('split-step-to-sprint', 'Allowed. Never timed as a max test.'),
  ('sprint-to-two-step-stop', 'Limited: the fast approach starts one week later than for adults.'),
  ('standing-dumbbell-single-leg-calf-raise', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('standing-machine-calf-raise', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('step-off-landing', 'Allowed: 20 cm at most. It is landing practice and does not count as a jump.'),
  ('suitcase-carry', 'Limited: RPE 7 at most.'),
  ('tall-kneeling-cable-pallof-press', 'Limited: RPE 7 at most, at least 6 reps.'),
  ('trap-bar-deadlift', 'Limited: RPE 7 at most, at least 6 reps, never a max test.'),
  ('trap-bar-jump', 'Not under 16: loaded jumps are not for under-16s in this programme.'),
  ('turn-and-go', 'Allowed: at a walk and an easy run in block 2, at speed from block 3.'),
  ('wide-ball-brake-and-recover', 'Limited: the fast approach starts one week later than for adults.'),
  ('wide-ball-repeated-sprint', 'Allowed. Rest is never under 30 seconds, and it is never timed as a max test.')
),
fa as (
  select e.value ->> 'spine' as id, btrim(e.value ->> 'u16') as teen_fa
    from public.tps_content t, jsonb_each(t.body -> 'exercises') e
   where t.key like 'exercises-%' and btrim(coalesce(e.value ->> 'u16', '')) <> '' and btrim(e.value ->> 'u16') !~ '^مجاز\.?$'
)
update public.exercises x
   set teen = en.teen, teen_fa = fa.teen_fa
  from en join fa using (id)
 where x.id = en.id
   and coalesce(btrim(x.teen), '') = '' and coalesce(btrim(x.teen_fa), '') = '';
