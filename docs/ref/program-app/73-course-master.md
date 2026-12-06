## The course master: `tps_content` → `tps-master` (course move, step 10, 2026-12-06)

No app code changed in this step. The course's content became one programme on the server, in the shape program.html already reads. Everything below is in `supabase/stage138_course_master.sql`; its check is `scripts/headless/course-master-sql.mjs` (PGlite, made-up course, 40 assertions).

**Where it lives.** `public.programs` row `tps-master`. The stage137 trigger copies it into every buyer's row (`tps-<username>`), and `course_demo()` (stage135) cuts week 1 and its lessons out of it. The paid content never enters this public repository: the conversion is PL/pgSQL on the server and git holds only the code.

**How to change the course.** Edit `tps_content` (or a twin, below), then `select public.course_master_publish();` (coach, or the database owner). It refuses while any Farsi text has no English twin and lists them: `select * from public.course_master_gaps(public.course_master_build());`. Publishing the same master again changes nothing, so buyers get no empty new version.

**English twins.** `course_en` has a fourth kind, `twin`: id `'tw-' || md5(farsi)`, body `{ fa, en, src }`, one row per distinct Farsi text (729 on 2026-12-06). `src` says where the English came from: `course_en:test|testday|lesson` (seeded from the English that already existed), `stage138` (this stage's own words), `step10` (translated in this step). To fix a translation, update that row's `body.en` and publish. A changed Farsi text is a new id, so it shows up as a gap until its English is written.

**The shape** (SCHEMA.md holds every field):
- `versions: ["adult","u16"]`. Days identical for both are one day; otherwise each carries `versions`. In practice every block day is split (the under-16 notes differ), which is why the master is ~711 KB.
- `cycles[0]` is Week 0 (`baseline: true`): Test day 1, Test day 2, and an optional Test day 3 with `forWhom` "Only if the app asks for a third test day." Then Build, Develop, Express, Transfer (`weeks` "Weeks 1–4" …, `weeks_fa`, `tagline` from the block's goal, `art` the course's own block covers first-light/morning-load/full-acceleration/under-lights (assets/tps/, since 2026-12-06; Week 0 keeps bedrock), `addonGuide`, `weekNotes` keyed 1–4 by the block's own week).
- Day ids per block: 1 Gym A, 2 Court B (week 4's test day shares id 2 with `weeks: [4]`), 3 Gym C, 4 Conditioning, 5 Speed & Agility, 6 Robustness & Mobility (4–6 `optional` with `forWhom`). Day and cycle names are English only.
- A session whose exercises, notes and section titles stay the same across weeks is ONE day; the doses change in `rx.weeks`. A week whose list or a note differs is a variant: the same id with its own `weeks`. Day `minutes` = the longest of its weeks.
- Cards: warm-up and mobility lines are `simple` + `warmup: true` (logs nothing whatever the section title says); work done in games is a `circuit` with `roundName: "game"`; everything else `standard` with the Spine's exact name and `exId` (the course's own `spine` map), `alt`, and `guideTest: "strength-check"` on RM weeks.
- Test days: a "Test-day warm-up" block (one line per move) and a "Tests" block (a card per test with `testId`; height and strength-check are not cards). The course's test-day note sits on the first test card.
- `tests.list` carries the numbers the app needs (unit, rule, better, tries, real change) written in the stage, the course's guide words twinned. `learn.groups`: 27 lessons by their Playbook key, 3 course-only lessons whole (`blocks`/`blocks_fa`). `start`: the course's start page twinned, icons dropped.

**Left out, on purpose:** the test sheets, the strength-check calculator fields, icons. **Decided here, for Amir to read:** the Week 0 tagline and Test day 3 line (drafts), the art words, the course's 20 s rests kept as written.
