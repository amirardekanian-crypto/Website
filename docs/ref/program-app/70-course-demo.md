## 🔓 The public course demo: locked in place (course move, step 8a, 2026-12-05)

Rows DEMO-01 to DEMO-03 of course/parity.json. Amir picked direction A, "Locked in place" (board claude.ai/artifact/N6uoNtnV6jBKFQTXkXcSgP). `program.html?course=demo` (optional `&v=u16`)
is the REAL course edition with no sign-in. What the old demo (`tennis/app/?demo=1`, `supabase/tps_02_demo.sql`) opened stays open: week 1, the broad jump test (`broad-jump`), three lessons
(`read-your-card`, `rpe-weights`, `tennis-demands`), the start page, the block names and goals, the add-on guide. Everything else sits where it would be, as a card with a lock and one line.
**Dormant everywhere else**: `window.IS_COURSE_DEMO` is the one guard; a normal athlete and `?client=demo` never meet any of it (`demo-dormant`).

### The server (stage135, `supabase/stage135_course_demo.sql`, written, NOT applied)

- `course_demo_from(prog, version)`: pure, no table read. A master programme in, the demo payload out. A WHITELIST: a field added to the master is not in the demo until added there.
- `course_demo(p_version default 'adult')`: STABLE SECURITY DEFINER, reads the one `programs` row `athlete_id = 'tps-master'` (made at step 9, both versions in `versions`) and answers
  `course_demo_from(...) || {ready: true}`, or `{"ready": false}` while the row does not exist. Granted to anon and authenticated. No new table (nothing for BACKUP_TABLES or `coach_erase_person()`).
- The picks are ONE place, the `declare` block of `course_demo_from` (`pick_week`, `pick_tests`, `pick_lessons`). A pick that is gone is named in `demo.missing`.
- A day in the cycle holding course week 1 that exists in that week stays WHOLE with `rx.weeks` cut to week 1's entry; every other day (and every day of every other cycle, the baseline week 0 too) is
  a STUB. **Stub keys**: day `id title focusTag subtitle art optional forWhom place minutes versions weeks testDay` (+ `_fa`) and `locked: true`; test `id name optional` (+ `name_fa`) and `locked`;
  lesson `slug id title summary audience readMins` (+ `_fa`) and `locked` (a library lesson picked by key alone is `{slug, locked}`). Never blocks, exercises, rx, notes, cues, steps, guide, `blocks_fa`.
  Cycles keep name, tagline, goals (`focuses`), art, label, `baseline`, `addonGuide`; no dates, message or teaser; week notes only week 1's.
- `demo` in the payload: `open` and `total` for weeks, lessons, tests, `cycleWeeks` (the app dates the demo from it), `openCycle`, `openWeek`, `missing`. `currentCycleIndex` is the free week's cycle.
- Honest about one thing: the Playbook articles behind the course's library lessons are public through `get_library()` anyway; a locked library lesson is locked in the demo's track only.
- Proof: `scripts/headless/course-demo-sql.mjs` (PGlite, a made-up master in two shapes, 79 assertions, walks the whole JSON for forbidden keys under every lock): the check `demo-locks`.

### The app (`program.html`, the block *THE COURSE DEMO* above THE TESTS)

- **Boot**: `courseDemoLoad()` (`rpc('course_demo', { p_version })`, the version from `aa_course_demo_version`, else `&v=`, else adult); `{ready:false}` or a failure → `courseDemoFailed()`: *Couldn't open the demo. Check your
  connection and try again.*, Try again, Buy on WhatsApp, The course page. The athlete is the local `course-demo`; it is a demo too (`IS_DEMO`), so no sync, no write, no sign-in. `courseDemoPrep()` gives a stub day `blocks: []` and
  dates the cycles (`dateCourseDemo()`: the free cycle starts today, so today is week 1). `setMyVersion()` keeps the version choice in `aa_course_demo_version` and the page opens again on it.
- **The bar** (`courseDemoBar()` in `#demo-banner`): *Course demo · Week 1 open*, the language pill, **Buy** (`wa.me/447435363461` with the typed message, Farsi on a Farsi phone), Exit. Counts: *1 of 8 weeks open*
  (Progress's road, `cdCountHTML()`), *2 of 4 lessons open* (the track), *1 of 3 tests open* (the tests page).
- **Locks**: `.cd-lock` (`cdLockIc()`) on a locked day card, week tile (dashed, never "done"), lesson row and test row. **One sheet, `openLockedSheet(kind, item)`** (`day`, `week`, `lesson`, `test`): *This opens in the full
  course*, the item's one line (a week lists its day cards), what the full course holds (counts), Buy on WhatsApp, The course page (`/tennis/`), *Already bought? Sign in* (`program.html`). Every way in goes there:
  `openDayView()` (a locked day), `openWeekSheet()` (any week but the free one), `openLesson()` and `lessonNext()` (the Next row), `openTestGuide()`. A `#start` link opens the free start page.
- **Plausible** (`cdTrack()`, this mode only): `Demo opened`, `Demo failed`, `Demo locked {kind, item}`, `Demo buy {from}` (a `data-buy` on every Buy link: `bar`, `sheet`, `failed`). The tour goals come at step 11.
- Words: `scripts/i18n/fa/42-course-step8a.json` (drafts, formal شما). Look: `.cd-*` in the CSS block after `.wk-tile`. Checks: `scripts/headless/course-parity-step8.js` (`demo-buy`, `demo-events`, `demo-dormant`).
