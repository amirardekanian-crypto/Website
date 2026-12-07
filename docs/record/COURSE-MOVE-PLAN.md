# Moving the TPS course into `program.html`: the plan

> **Under way (Amir, 2026-12-01): "if this is the plan, lets start with first step."** Briefly parked the same
> day, then started. Step 1, the no-function-lost checklist, lives in [`course/`](../../course/PARITY.md).

**Started 2026-12-01.** Amir's decisions are marked *Decided*; everything else is *Proposed* until
he says so. What the course has that `program.html` lacks is in
[`COURSE-GAP-AUDIT.md`](COURSE-GAP-AUDIT.md); the product decisions are in
[`RESULTS-PRODUCTS.md`](../../RESULTS-PRODUCTS.md) → *The first product*.

**The first rule (Decided, Amir, 2026-12-01): buyers lose no function they had.** The move happens
only when every course function has its home in `program.html` and a test proves it.

---

## 1. Amir's decisions (2026-12-01)

- **`program.html` gets different weeks.** A cycle can prescribe different sets, reps and effort
  week by week, for the course and for everyone else.
- **17 weeks:** week 0, then 16 weeks in 4 blocks of 4. Testing at the start, in the middle and at
  the end. **Every test day has the same warm-up and the same instructions.**
- **One course, the same for everyone.** A buyer gets a username that opens the app's features; the
  programme is the same copy for all.
- **A very good tour, or a rebuilt one**, for the first open and the first session, for every
  athlete: the app is much bigger now and people struggle to find things.
- **The guarantee needs 85% of the main sessions inside the 17 weeks plus pauses.** Doing them late
  or slowing down breaks it. Amir asked how 85% can work in a self-paced course (answered in 5).
- **After step 1 (2026-12-01):** every number on a Farsi screen is in Persian digits, `program.html`
  included (*"even in my program.html, if its in farsi mode, the numnbers should be in farsi"*); the
  impact pill goes (*"remove the impact, we will not need it anymore"*; the Spine keeps the field
  hidden, because the recovery rules use it); the version (16+ or under 16) is chosen before the
  journey starts and changes only in Settings, which explains what happens first (*"no to changing
  their age before the next block"*); and the four bugs step 1 found get fixed.
- **Step 2's look (Amir, 2026-12-03: "A, weeks on the road"**, from the board
  claude.ai/artifact/68iRtxz43EEkcd8a67qcrS): each block's row on Progress's road opens into its week
  tiles (the current week ringed in clay, the test week captioned); a tap opens the week as a sheet
  (its title, Amir's note signed, the days and their doses, what changed from last week in green);
  Home's This Week says "Week N of 16" and opens the same sheet; the course's start page, tests and
  results sit in the Coach tab as the handbook, the lessons in the Library. B and C stay on the board.
- **Step 3's looks (Amir, 2026-12-03: "go with your picks"**, from the board
  claude.ai/artifact/XcZi1ponGH7WPk8Ni6qHwJ, direction A of each): the version is a page in Settings
  (two choices, what changes if you switch, one button that takes two taps, never mid-session); the
  add-on days sit after the plan days under *Extras, if you want* with the week's guide; a choice of
  lift is *or X* on the card and a switch inside it; the warm-up's clock sits above Guided's list. The
  warm-up's clock shows **only when the minutes are written** (his pick). B and C stay on the board.
- Also from the same day: tests don't change the next block for now; the course saves the log and
  habits; day names are English; the course is theirs forever and can be repeated; week 0 comes
  before week 1.

## 2. What the course's own data shows (checked on the server, 2026-12-01)

- **Inside a block, every session keeps the same exercises for all four weeks**; only the doses
  change. In Gym A of block 1, the trap-bar deadlift is 3×8 @6, then 3×8 @7, 3×6 @8, then an RM
  test in week 4. This holds for A, C and all three add-ons, in both versions.
- **Court B is the one exception:** in the block's last week (4, 8, 12, 16) the test day takes its
  place, and in blocks 1, 2 and 4 one of its three weeks has a different list.
- **The course already tests 6 times:** two baseline days in week 0, then one test day at the end of
  every block (weeks 4, 8, 12 and 16), plus the strength check inside Gym A of those weeks. One
  warm-up (9 moves) and one set of rules (`tests.day`) serve every test day already.

So the block is the natural cycle, and "different weeks" only has to change **doses**, plus show a
day only in some weeks.

## 3. How different weeks work (Proposed)

- **A block is a cycle.** The course becomes 5 cycles: *Week 0* (1 week, the two baseline test
  days), then Build, Develop, Express and Transfer (4 weeks each).
- **Weekly doses on the card.** An exercise's `rx` stays the week-1 dose and may carry the later
  weeks: `"rx": { "sets": 3, "reps": 8, "rpe": 6, "weeks": { "2": { "rpe": 7 }, "3": { "reps": 6, "rpe": 8 }, "4": { "sets": 1, "reps": "RM", "rpe": 10 } } }`.
  A week names only what changes. The card shows the dose of the week the athlete is in. *Last time
  on the card*, records and the set log keep working, because the exercise is the same.
- **A day can belong to some weeks only:** `"weeks": [1, 2, 3]` on Court B, `"weeks": [4]` on the
  test day. A day with no `weeks` is in every week.
- **The week is resolved once, at the source (2026-12-03, after a survey of every reader).** About
  40 places in `program.html` read the plan as one set of days frozen into the page at load, and
  the server counts weeks against one list of day ids. So nothing downstream learns about weeks:
  `resolveWeek()` turns the programme into this week's plan (this week's days, this week's doses)
  before anything reads it, and the rest of the app sees an ordinary plan. **A variant shares its
  slot's day id** (Court B `weeks: [1,2,3]`, the test day the same id with `weeks: [4]`), so every
  week has the same ids and session history, Career Mode and the server's week counts need no
  change. The coach copy (`resolveWeekC()`) resolves a session by the week it was trained in.
- **Every cycle carries its own days** in a course programme (`cycles[n].days`), so the whole road
  can be opened from day one. One accessor replaces the ~55 reads of `workouts.days` in
  `program.html` and the 12 in `coach.html` (the twins rule: both copies change together, then
  `scripts/check_twins.js`).
- **The week note does more of the work it does now.** In 1:1 a "week 1 is calibration" or a
  back-off week is written today as a week note with `rpeDrop` / `setsDrop`; with weekly doses it can
  be written into the card itself. Existing programmes keep working unchanged.
- `scripts/check_program.py` learns the new fields (a week number outside the cycle, a dose that
  doesn't parse, a cycle where every day is week-limited out of some week).

## 4. Where a block's and a week's explanation live (Proposed)

`program.html` already has the places; the course's words move into them.

| Course | `program.html` | New work |
|---|---|---|
| Block name, goal line, picture | The cycle's `name`, `tagline`, `focuses`, `message`; the Game Plan road (PA 18, PA 51); the cycle's art | The 4 block covers become cycle art |
| Week title and Amir's line for the week | `cycles[n].weekNotes["N"]` = `{ title, text }` (PA 03), shown on Home in its week | — |
| Seeing a week ahead | Nothing yet: a week note shows only inside its week | **A week page from the road:** tap any week to read its title, note, days and doses, read-only. This is "every week visible from day one". |
| Session place, minutes, who an add-on is for | Nothing yet | `place`, `minutes`, `forWhom` on a day |
| Why an exercise | *Because* (PA 08) and the coach note | — |

English and Farsi: every course text gets its English twin (`<key>` and `<key>_fa`, COM-1).
`course_en` already has the lessons and tests; the week notes, block goals, add-on guide, item
notes and start page have Farsi only today.

## 5. 85% in a self-paced course (Proposed)

**Self-paced means:** they start when they like, choose their own days each week (never pinned to a
weekday, SES-17), and repeat the course as often as they like. **Once a run starts, its weeks move
with the calendar:** week N is the Nth 7 days from the start date, moved later by any pause. That
is how `program.html` already counts weeks (`cycleWeekInfo()`, from the cycle's dates), so the run
needs no new pacing code.

- **Main sessions:** the three core sessions of weeks 1–16, test days in weeks 4, 8, 12 and 16
  included: **48**. **85% = 41 of them, each done in its own week.** A session done after its week
  is over doesn't count, which is Amir's "late breaks it".
- **Required besides:** the week 0 baseline (both days) and the week 16 tests.
- **At most one main session a day** counts (the course's own rule: never two gym sessions a day),
  so a missed week can't be crammed into two days.
- **Pauses** (2 of up to 14 days) move every later week by the pause's length. Paused days show as
  paused, never missed.
- **Add-ons never count** toward the 85% and never hurt it.
- **Missing the window ends the guarantee, not the course.** The run carries on at the same pace,
  and any repeat run is a fresh start (new week 0, new baseline) with no guarantee.
- The app shows it in one line: *"12 of 41 done · 0 missed · on track"*, and the accountability view
  shows each week's three.

## 6. One course for everyone (Proposed)

- **One master per version on the server** (16+ and under 16), not a copy per buyer, so a correction
  reaches every buyer at once. A buyer's account holds only their username, version, run start date,
  pauses and their own logs.
- `get_program()` returns the master with the buyer's own header. A new server stage, with the
  backup rule the same day (`BACKUP_TABLES`, the snapshot, `coach_erase_person()`).
- **The 4 current buyers keep their username and password:** their logins are already server
  accounts (`tps_accounts.user_id`), so the same account is linked to the course.

## 7. The tour (Proposed; a design round first)

One tour for every athlete, built from the course's (a ring around a real control, steps finished
by doing them, opens Guided for real, runs once, replays from the guide), but **short**: about six
steps on the first open, from Home to a logged set, and each other tab explains itself the first
time it is opened. It replaces, rather than adds to, the first-session hints (PA 39), and works
beside First Serve (PA 55). A headless check fails the build when a step's target is missing, so the
tour can't lie after a control moves. Course buyers get three steps of their own: the safety gate,
week 0 and the first session. Three visual directions first, one marked as the pick.

## 8. The steps

| # | Step | Days |
|---|---|---|
| 1 | **The "nothing lost" checklist and test:** every course function, its new home, and an automatic check (from the course app's 515 checks). **Built 2026-12-01:** [`course/`](../../course/PARITY.md), 277 functions in 81 rows, 16 green; see its status page | 2–3 |
| 2 | **Weekly doses**, days in some weeks only, cycles carrying their days, the week page on the road | 5–6 |
| 3 | The under-16 master, add-ons with their guide, a choice of main lift, place, minutes, round names. **Built 2026-12-03:** `versions` + `athlete.version` (stage133 `set_my_version()`), `place`, `minutes`, `forWhom`, `addonGuide`, `rx.side` leg/arm, `rx.roundName`, `alt`, `block.minutes`, all dormant for 1:1; the 8 rows' checks in `scripts/headless/course-parity-step3.js` | 4–5 |
| 4 | The start page: safety (saved), who it's for, the under-16 rules, how it works. **Built 2026-12-04:** programme field `start` (with `_fa` twins); a one-time gate before the first session (one question, saved as the athlete's own synced `<id>_safety` with the date, no server stage); a yes holds the plan until "My doctor said: no limits"; the parent card on under 16 and an adult line on its sessions; the start page from Settings → Your course, the guide, the day cover's *If something feels wrong* row and `#start/…` links; all dormant for 1:1; checks in `scripts/headless/course-parity-step4.js` | 2 |
| 5 | Tests: **one shared test day** (warm-up, rules, order, ready list, two-day split) used in weeks 0, 4, 8, 12, 16; test guides; the Yo-Yo player; results typed in and saved. **Built 2026-12-05** (Amir: "Build A", test cards): 5a `5118a97e` the `tests` field, `testDay` days, `testId` cards whose tries are sets (walled off from records, the Ceiling, kg and Footprint), the ready list, guides, the Yo-Yo player, results in the synced `<id>_tests` (merged entry by entry across phones); 5b the Coach tab's *Course handbook* (start page, tests, My results with print), a cycle's `baseline` (Week 0, the start number averaged, a third day asked for), height for under 18s (`<id>_height`), the Ceiling's × body weight and the test guide from an RM card, all dormant for 1:1; checks in `scripts/headless/course-parity-step5.js` | 7–9 |
| 6 | Lessons merged into the Playbook as a course track. **Built 2026-12-05** (Amir: "Build A", Your course in the Playbook) `a8784832`: programme field `learn` (groups in reading order; a lesson is a library article key, the key plus lesson words, or a course-only article with its blocks), the track above the Playbook (progress, the next lesson as the cover, numbered lessons with a tick, the next group open), lesson mode (Lesson N of T, Lesson read, Next lesson), read lessons in the synced `<id>_lessons` (merged, the earlier time wins), the reader's `ol` and `warn` blocks, all dormant for 1:1; checks in `scripts/headless/course-parity-step6.js` | 3 |
| 7 | Exercise library: no-equipment and teen lines in the Spine, "in your plan", group filters. **Built 2026-12-05** (Amir: "Build A", more chips, more lines): stage134 `295ca227` puts `no_equip`, `teen`, `teen_fa` on the Spine (get_exercises, get_exercises_fa, the editor's save); `aec7365d` gives everyone No equipment and Body part chips, place and body-part pills, search that folds Farsi letters and finds Farsi body parts and equipment, equipment in Farsi, the About sheet's no-equipment swap and (under-16 accounts only) the under-16 line, a VPN line under videos on a Farsi phone, and the three fields in coach.html's Spine editor; Inbox entry `2026-12-05-exercise-library`; checks in `scripts/headless/course-parity-step7.js` | 2 |
| 8 | Offline lessons; the course demo with server-side locks and the buy button. **Built 2026-12-05** (Amir: "Build A", locked in place): stage135 `6eb856a9` gives the server `course_demo()` (reads the `tps-master` programme; week 1, the broad jump test and three lessons whole, everything else a stub marked locked; `{ready:false}` until step 9); the app half is 8a, `program.html?course=demo` with locked cards in place, one lock sheet with Buy on WhatsApp, the demo bar and the Plausible goals, and 8b, the course on the phone (Library lessons in IndexedDB `aap-course`, Saved for offline in Settings, `storage.persist()`, pictures in their own `art-aap-v1` cache that a CACHE bump keeps). sw aap-v327. | 4–5 |
| 9 | One master per version on the server; buyers' accounts; the 85% count. **Also, before any programme with shared day ids goes live:** a stage that dedupes the ids in `career_weeks()` (a shared id now lands twice in a week's plan, inflating the planned counts in the cycle-finished fact, `get_five_weeks`, `crew_page` and the hold card; found 2026-12-03 by step 2's engine). **Built 2026-12-06** (Amir: "Build A", one line on This Week): stage136 `f5443611` dedupes the ids in `career_weeks()` (`career_uniq`); stage137 (same commit) gives each buyer the athlete id `tps-<username>` and their own programme copy composed from `tps-master` with a `run` (startedOn, pauses, repeat), `course_start_run()`, `course_pause()` (2 pauses, 14 days in all), `get_program` syncing a stale buyer copy, and `coach_erase_person`'s course kind emptying every athlete table (the coach's own id is off its protected list, Amir 2026-12-06); the app half `92e6accb` signs a username in to `tps.<name>`, adds Start week 0 today, the 85% line on This Week with its sheet and Pause, the no-access line and phone wipe on revoke, and coach.html's Course group; sw aap-v328; checks in `scripts/headless/course-parity-step9.js` and `scripts/headless/course-buyers-sql.mjs`. The Farsi in `scripts/i18n/fa/44-course-step9.json` waits for Amir's read | 3–4 |
| 10 | Content conversion: `tps_content` → the two masters, English twins, English day names. **Built 2026-12-06**: stage138 converts the course on the server (the paid content never enters the repo) into ONE `tps-master` row holding both versions (`versions: ["adult","u16"]`, a day carries `versions` where they differ), Week 0 with two test days and an optional third, the four blocks with doses per week in `rx.weeks`, tests, start and learn (27 Playbook keys, 3 course-only lessons whole). 729 English twins in `course_en` kind `twin`; `course_master_publish()` refuses while a Farsi text has none. Published live: 113 days, 711 KB; `course_demo()` ready; the 4 buyer copies synced. Check `scripts/headless/course-master-sql.mjs`; reference `docs/ref/program-app/73-course-master.md`. No app code changed | 3–4 |
| 11 | The tour (design round, then build). **Built 2026-12-06** (Amir: "Build B", *Amir walks you through*; board claude.ai/artifact/HXokbyL3TFCpAdZmbDo3jg): the first-session hints grew into one tour, no dimmer, a clay ring on the real control and Amir's tile under it: Open Day, Guided, a set, How hard?, the rest, ← Home; a course buyer gets the safety question and Start week 0 first; each other tab explains itself once; replay from How the app works or `?tour=1`. `docs/ref/program-app/39-*.md`; check `scripts/headless/tour.js`. Farsi drafts in `scripts/i18n/fa/45-course-tour.json` | 4–6 |
| 12 | Side by side with a test account, then the move: redirects, the old app's last update, the 4 buyers. **In progress 2026-12-06** (Amir: buyers lose nothing, and the course's good features go to every athlete): the parity board's last checks written (`331bfd66`); In my plan lists every week + seven guide cards (`2db0a6bb`); then pictures direction B for everyone (block covers as cycle pictures, a cover per test, 27 Playbook articles with their lesson's cover, not mirrored in Farsi), Home's habits button quiet, and group 2 open to every athlete (Your tests + My results, height under 18, 1RM × body weight, offline lessons, If something feels wrong); stage138's block covers republished to the master and the 4 buyers. Board 77/81: left are the move (DEMO-04, SITE-01) and two phone checks (STEP-04, TEST-06). Waiting on Amir: the test buyer login, the side-by-side, the move's go-ahead | 3–4 |

About 45–55 build days. The course code stays switched off for 1:1 athletes until the move; weekly
doses are the one part 1:1 can use as soon as it ships.

## Change log

- **2026-12-07**: a move done in the warm-up is not repeated in the workout (Amir: "if its in warmup it shouldnt be in the workout"). stage147: Pogo Jump leaves Build's Gym A "Jumps and landing" block (weeks 1 to 4, adult and u16) and stays in its warm-up. A search of the whole master found no other move in both a warm-up and a work block. It changes tps_content, so the old course app changes too (`version` re-hashed). Applied (md5 matches the file), published, the 5 buyer copies synced. For Amir: Snap Down is now the block's one card, and its note says it does not count as a jump, so Build's Gym A has no counted jump. [no news]
- **2026-12-07**: the new-customer walk (the test buyer on the live site: sign in, tour, start, log day 1, save). Amir: "Fix bugs + layout". (1) A day's total counted every warm-up card as one unit while the cards count their sets, so the stop line read "22 of 17 sets, warm-up left": countTotalUnits() now counts as getDayCompletion() does (a circuit 1, a card its sets, a test its tries); new check `warmup-sets-count`. (3) The send line stayed on "when you have signal" after the record had saved: healRecordSoon() replays the queue and repaints, at most 3 times. (4) The install offer opened under an achievement moment: it waits until the moment closes. (6) The weeks grid kept the old week after a save: it reloads 1.5 s after the record is saved. (7) The safety tour bubble pointed at the whole gate: it points at the Yes tile. (8) The partial-stop line and (9) the week note header wrap on a phone in place of overflowing. Not reproduced: (2) the first tap on Start doing nothing. Not a bug: (5) the XP rising from +470 to +640 (the achievements and the day bonus, confirmed by the server). Points 10 to 18 wait on Amir. sw aap-v341 [no news]
- **2026-12-07**: the walk's nine points that needed Amir, his picks taken ("Yes, all nine"). In the app: a course buyer is promised no coach reading their efforts (the effort tip drops "I read every effort when I write your next cycle", the finish button reads Done · save, the sessions mark reads "25 sessions", not "with Amir"; WhatsApp and Notes for coach stay, his 12-06 call); the orange tip sits under the row that turned orange and the card folds after it; the note dot is explained once (noteDotTold()); Turn on notifications reads Off after the phone said no, not a green tick; the session habit shows the next day's real time (habGoalLine(); a 1:1 day with no minutes reads From your programme) and a habit line that repeats its name goes. On the server: stage148 (the start page says Effort 7 out of 10, not RPE 7; the doctor's question leaves the safety list for start.safety.ask, a line under it, course_master_split_safety(); the warm-up reads 15 min, its 13 moves timed) and stage149 (the landing notes read "Landing practice. It is not one of your jumps."; Snap Down's new steps, English and Farsi, wait as drafts in coach.html). Both applied, md5 match the files, published, the 5 buyer copies synced, snapshot remade. Farsi drafts: 53-nine-picks.json and the two stages' lines. sw aap-v342, i18n ?v=70 [no news]
- **2026-12-07**: THE MOVE (Amir: "start the main move"). `tennis/app/index.html` only redirects: `?demo=1` to `/program.html?course=demo&lang=fa` (`&v=u16` when the phone had picked the under-16 version), the bare address (a buyer's link, a Home Screen icon) to `/program.html?lang=fa`. A buyer signs in there with the same username and password (the 5 `tps_accounts` are the `tps.<username>` accounts program.html signs in, each with its synced copy). The old app kept nothing about the player, so only the last username is carried (it prefills the new sign-in); the page clears the old app's offline book (IndexedDB `tps`), sign-in keys, caches and worker. `tennis/app/sw.js` is the old app's last worker: it clears its own caches (never `aap-*` or `art-aap-v1`), takes itself off and reloads the window. The product page, `index-fa.html` and `links.html` link the demo in program.html; coach.html's Course message sends `/program.html?lang=fa`. A course programme with no `athlete.lang` (every buyer's copy) opens in Farsi (`planLangOf()`, i18n.js ?v=19). `stamp_tps_app.py` checks nothing while the page says MOVED. DEMO-04 built (check `old-links` in course-parity-step12). Also: Snap Down's new steps approved on Amir's word (stage150), and the emergency number 115 confirmed (Amir: "yes 115 is the emergency number in iran"). sw aap-v343 [no news]: buyers hear it from Amir on WhatsApp
- **2026-12-07**: the course points from the block-week walk (Amir: "fix all"). The test day's ready list is a tick for every adult again: stage146 moves "Under 16: an adult is there the whole time." to `tests.day.readyU16` (a tick for the under-16 version only) and the growth-spurt line to `tests.day.readyJunior` (a note under the list, for everyone), through a twin's new `ready_for` (`course_master_split_ready()`; stage138's build kept as `course_master_build_core()`). A time or distance dose reads "30 s", "15 m" (`doseText()`), and the Farsi word list reads "15 m" as metres (`52-block-walk.json`, drafts). Kettlebell Deadlift is a Spine draft (Trap Bar and Conventional Deadlift already name it, so it links once approved). Not changed: Pogo Jump in Gym A's warm-up and its Jumps block, a coaching choice for Amir. course-parity-step5 14/14, sw aap-v340, i18n ?v=69.
- **2026-12-07**: the course's Farsi names every day in English (Amir: "Yes, all of them"). stage144: 23 twinned texts (week notes, coach's notes, the start page's how-to line, lessons) get a fa_app with Gym A, Court B, Gym C and the extras' names in English; stage145: the lesson "How to read your session" (course_read_card_sections()) the same. The master holds no Farsi day name now (0), no gaps, the 5 buyer copies synced, tps_content (the old app) unchanged. [no news]
- **2026-12-07**: two of the walk's course points fixed (Amir: "Yes, fix both"), stage143. The test day's ready line points at the list that exists ("You have none of the signs under \"Stop at once and see a doctor if…\" (start page, Safety).", Farsi draft beside it); the Farsi add-on guide names the days in English, as their rows do. Both through a twin's new `fa_app`, so tps_content and the old course app change in nothing; published, the 5 buyer copies synced. Still open: the other ~56 Farsi texts that name the days in Farsi (week notes, coach's notes, block titles, lessons) wait on Amir.
- **2026-12-07**: step 12, the block-week walk (live site, the test buyer, week 1 of Build, English then Farsi; nothing logged). Fixed: on a Farsi phone a block's Farsi title took its English one's place, so the warm-up ("گرم کردن") was no longer known as a warm-up: the day's chips read Armour · Strength · Movement in place of Strength · Armour · Muscle, and every check keyed on the warm-up (whether a row logs weight and effort, the warm-up look) missed it. Only the course is affected (900 warm-up blocks with a Farsi title, none in a 1:1 plan). `FA_PREP_TITLES` in faTwins(); course-parity-step5 21 facts. stage142: the 36 under-16 lines say "Effort 7 out of 10 at most", not "RPE 7" (the cards say Effort). Found and left for Amir: see the walk's report (the ready sheet's "Pain and warning signs" points at a section that is called Safety; the Farsi extras paragraph names the extras in Farsi while their rows are English; Pogo Jump twice in Gym A; Kettlebell Deadlift not in the Spine). sw aap-v339 [no news].
- **2026-12-07**: the under-16 tag in the app (Amir: "A: one chip"). Library → Exercises: an Under 16 chip (Allowed and Limited stay, a Limited row gets the U16 · Limited pill); the About sheet shows the tag to everyone, the condition under Limited and No. For Amir to read: the Farsi drafts in `scripts/i18n/fa/51-u16-tag.json` ("No" is نه). News item 2026-12-07-under-16-tag. course-parity-step7 u16-tag 6 facts, library.js 148/0, sw aap-v338, i18n ?v=68.
- **2026-12-06**: step 12, Home before the start is block 1's cover (Amir: "Build A"; board claude.ai/artifact/VGtJxGZa3tA6Erj2uT231X). Start week 1 today is on Home itself (`courseBeforeHTML()`, `homeStartRun()`); the safety question and the parent card still come first, and after the answer the start page opens. "Read the start page first" is the one link under it. For Amir to read: the Farsi drafts in `scripts/i18n/fa/49-course-home-cover.json`.
- **2026-12-07**: step 12, the walk in Farsi (live site, the test buyer). Fixed: the test day's ready sheet shows the warm-up its first line points to ("Warm-up (below on this page)", wrong in both languages), and its eyebrow is Before you test ("Test day" is a day's name, kept English on a Farsi phone); a card's "30s" reads ۳۰ ثانیه. Amir, 2026-12-07: a test's name stays English everywhere in the app, Height too (it showed قد); `translate="no"` on the tests list, My results and the guide's title.
- **2026-12-07**: step 12, the walk of the under-16 version (on the server: the master's u16 days against the old course). The plan keeps its limits (main lifts RPE 7 at most, 6 reps at least) and every u16 exercise is in the Spine with Farsi steps, but no Spine entry had an under-16 line, so the old course's 73 real ones ("Limited: RPE 7 at most, at least 6 reps, never a max test", "a 1 to 2 kg ball") were lost. `supabase/stage140_spine_teen_lines.sql` (Amir: "Yes, carry them") copies their Farsi from tps_content into `teen_fa` and adds an English `teen`; the 41 that only say «مجاز.» are left out. Applied, md5 matches the file, 73 in get_exercises and get_exercises_fa. For Amir to read: the English lines in the stage file; some speak of this programme (Box Drop from week 9, block 2/3, a week later than adults), and they show to any under-16 account.
- **2026-12-07**: the under-16 tag (Amir: a tag rather than a line, "so it can be used for everyone and the exercises found by their tags"; three states, "go on with these"). `supabase/stage141_spine_u16_tag.sql`: `u16` allowed | limited | no on the Spine, in get_exercises() and the editor's save; the 114 course exercises tagged from the old course (51 / 60 / 3); `teen` / `teen_fa` now only the condition, for limited and no, and the course-only lines written for any athlete (Farsi drafts). coach.html's Spine editor has the *Under 16* select. The app's look: board claude.ai/artifact/TLuSTZMMU6e1cM5CS1ARou (A one chip, B always labelled, C a mark), waiting on Amir's pick. For Amir to read: `scripts/i18n/fa/50-course-fa-walk.json`.
- **2026-12-06**: step 12, the side by side's bugs C-E (Amir: "Fix bugs C–E"). C: the test day's English intro no longer asks for the numbers in the Coach tab (course_en testday + its twin). D: the course-only lesson "How to read your session" is rewritten for program.html, English and Farsi (stage138 `course_read_card_sections()`; the old app keeps its own until the move). E: a test card says tries, a course sheet has its own screen-reader name, a new account sees no news from before it. For Amir to read: the lesson's Farsi in `course_read_card_sections()`.
- **2026-12-06**: step 12, no Week 0 (Amir: "A: tests replace Court B", after "starting the program with the test is not the best way"). The course trains from week 1; in weeks 1 and 2 the test day takes Court B's place: week 1 a practice day (about 80%, `practice: true`, its numbers never count), week 2 the start numbers (`baseline: true`). Retests stay at weeks 4, 8, 12, 16. stage138 `course_court_b_tests()` + `course_court_b_words()` (the notes, the tests' when lines, the start page's test line, and the intro line that said nothing is saved, bug B), republished. The jump-and-reach card takes the standing reach off a chalk mark (bug A). For Amir to read: the Farsi drafts in `course_court_b_words()` and `scripts/i18n/fa/48-course-tests-court-b.json`; Week 3 now runs week 2's Court B, the easy-run braking intro (Amir: "Yes, shift it"), and its note says so; week 3's own Court B is out of the course.
- **2026-12-06**: step 12, pictures and group 2 (Amir: "Build B, quiet habits button", "yes, open group 2 for everyone"). For Amir to read: the Farsi drafts in `scripts/i18n/fa/46-course-step12.json` and `47-course-art-open.json`, and the news entry.
- **2026-12-06**: step 11 built (Amir: "Build B"). For Amir to read: the tour's words and their Farsi (drafts). The test-day tile says "the tests", not a count (the number is not in the data).
- **2026-12-06**: step 10 built (stage138). For Amir to read: the Week 0 Farsi drafts (tagline, Test day 3 line), the translations (729, in `course_en` kind `twin`), the start page's medical lines. Left: the course's `noEquipment` and `u16` lines into Spine drafts (step 7's note), the read-your-card lesson still describes the old apps.
- **2026-12-05**: step 5 built in two pushes (Amir: "Build A", test cards; board claude.ai/artifact/9M6dULqLhtCQS7MUtmFD9R). The Farsi words are drafts for Amir to read. A third baseline day needs its own test-day slot in the content (step 10).
- **2026-12-05**: step 6 built (Amir: "Build A"; board claude.ai/artifact/XHtjsS7UkBjC5p1Ej9eFUo). 27 of the 30 lessons are published Playbook articles, used as they are; read your card, the parents' guide and ready for level 3 come in as course-only lessons at step 10. The Farsi words are drafts for Amir to read.
- **2026-12-05**: step 7 built (Amir: "Build A"; board claude.ai/artifact/FrXGsqGh2j5hC6w8RbWzhw). No Spine entry has a swap or an under-16 line yet: the course's `noEquipment` and `u16` go in at step 10 (as drafts for Amir's Save). Left: the circuit pop-up player (assets/js/shared.js) has no VPN line. The Farsi words are drafts for Amir to read.
- **2026-12-05**: step 8 built (Amir: "Build A"; board claude.ai/artifact/N6uoNtnV6jBKFQTXkXcSgP). The demo opens only once step 9 writes the `tps-master` row. The three free lessons may be named by course id or library key (`rpe-weights|articles/training/rpe-explained`, `tennis-demands|articles/training/what-tennis-demands`): step 9 checks `select public.course_demo()->'demo'->'missing'` is `[]`. "Only what changed is fetched" is by text hash: `get_library()` has no per-row stamp. Offline, the Playbook shows the course's lessons, not the whole library. The art cache is for every athlete (their pictures now outlast a CACHE bump). The Farsi words (files 42, 43) are drafts for Amir.
- **2026-12-04**: step 4 built (Amir: "Build A", one question, board claude.ai/artifact/6wJxpnRAaDZf1AkdWUFc9i). The Farsi words are drafts for Amir to read; the emergency number 115 was confirmed by Amir on 2026-12-07.
- **2026-12-03**: step 3 built (Amir: "go with your picks", A for all four looks; the warm-up clock only when written). Stage133 applied live.

- **2026-12-01**: written from Amir's answers on the gap audit: his decisions in 1, the week
  structure checked on the server in 2, and the rest Proposed.
- **2026-12-01**: parked by Amir ("not today"); the pieces went into the idea bank as #160–#169.
- **2026-12-01**: started again the same day ("lets start with first step"); step 1 under way in `course/`.
- **2026-12-01**: step 1 built: `course/inventory.md` (277 functions, read from the code by a Sonnet agent), `course/parity.json` (81 rows, homes checked by a second agent), `scripts/course_parity.js` and the Farsi look sweep `scripts/headless/course-parity.js`. First full run: 16 of 81 green; two decisions for Amir (Persian digits on cards, the impact pill).
