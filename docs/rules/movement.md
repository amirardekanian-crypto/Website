# Rules — Steps, Exercise and Total Movement (stage169)

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

The decisions behind every line: [`../movement-section1-plan.md`](../movement-section1-plan.md). The reference calculator and its cases:
[`../../scripts/movement-c/`](../../scripts/movement-c/). The habits around it: [`habits-in-app.md`](habits-in-app.md).

## What must never break

- **From the switch-over the Steps habit counts the steps outside exercise** (stage169, Amir and Codex, 2026-12-16). `movement_from()` is the
  first full day after the stage was applied (2026-12-17); every day before keeps the rules in `habits-in-app.md` (Court Log credit, the watch
  answer, Your Number), D20. Steps = recorded − the steps counted during exercise (the athlete's own number, else minutes × `overlap_rate()`,
  never more than the day's count) + the exercise credit, round(min × MET ÷ 3.5) × 100 per eligible session, the same with the watch on or off,
  capped at 50% of that day's own target. An estimate counts like a typed number. The device count is never changed and its line says why.
- **One engine, on the server**: `movement_day()` (built on `move_items()`). The phone's `mvcDayOf()` is its twin, fed the server's items, held to
  the SQL and the reference case by case by `scripts/movement-c/sql-check.mjs`; `MOVE_RATE` / `overlap_rate()` by `scripts/check_twins.js`;
  coach.html reads the server's days (`coach_movement_days()`) and keeps no copy of the arithmetic.
- **Exercise minutes and Total Movement**: Exercise = Move minutes (min × MET ÷ 4, 3 MET or more), against 150 a week; Total = Exercise +
  outside steps ÷ 100, no credit, no cap. Your weeks draws them in one card in place of the Week Line; Move minutes and the 300 award are still
  worked out and paid by the server, unchanged (D4). Daily steps (the recorded steps only; a missing day is never a 0) live on Home → Steps.
- **A programme or Library session keeps the device answer that stood when it was recorded**: written on its own `movement_overlap` row
  (`movement_keep()`, two triggers), so later answers, edits and deletions never reach it. `set_overlap()` corrects it; back restores it.
  `movement_overlap` is in `BACKUP_TABLES`, the snapshot and `coach_erase_person()`.
- **Step totals add RECORDED steps from the switch-over** (`raw` on the Steps fact; the month sums and the 250K / 1M read it); every fact and
  award before it stays as it was. **Your Number adapts on reliable days only** (no estimate, no unknown overlap): the usual is the median of
  outside-exercise steps, and a day is met when those alone reach the target, so the credit never raises a target by itself.
- **Activity history by sport is a record, never a score** (Amir and Codex, 2026-12-17, stage173, live 2026-12-17): the small History link in a SELF-LOGGED activity's
  row on the day's sheet (never a plan session or a Library workout) opens one sheet per kind from `get_activity_history()`: ACTUAL minutes and sessions (never weighted
  Exercise minutes or points), this week and last week to the same day, the average of four completed weeks, the best COMPLETED week and calendar month, the lifetime.
  The server works every number out. A week or month that began before tracking started stays in the totals but is never an average or a record, and a week before
  tracking is never a zero. An entry from before Court Log (2026-11-21) stays in its kind's total and backdates nothing. A generic Match is never tennis or padel. A record month is its exact first and last day. It pays no XP, has no goal, shows no up or down
  colour and never pops up. Rules and limits: [`../ref/program-app/62-your-weeks.md`](../ref/program-app/62-your-weeks.md) → *Activity history*; checks:
  `scripts/activity-history/sql-check.mjs` (PGlite) and `scripts/headless/activity-history.js`.
- **The 300 Move-minute week stops paying at the boundary of rulebook version 19** (stage174, LOCAL until released; `career.md` → the approved rewards). Move minutes
  are still worked out and shown; a week that started before the boundary keeps its 150. Exercise minutes then pay through one-off milestones only (150 in 1, 4, 12
  and 26 weeks, a 300 and a 500 week) and the Balanced Week (the Steps goal on 5 days and 150 Exercise minutes in one week).
- **Steps records and comparisons use two kinds of number and never mix them** (Amir and Codex, 2026-12-17; local until released, findings in
  [`../steps-records-findings.md`](../steps-records-findings.md)). **Volume** (averages, trends, best day / training week / month / 7 days, the
  total, the first 28 days from the first recorded session against the latest 28) is the steps the athlete TYPED: never a credit, never scaled to a goal,
  and no typed number is dropped for being high (above 30,000 it is flagged "Worth checking"). **Days you reached your goal** (the longest run, the most in a
  month, the total) are the server's verdict per day, `get_steps_history()` (stage172, read only: it reads `hab_log_credited()`, `steps_target_on()` and
  `career_weeks()`, it repeats none of them), and count ONLY from `gfrom`, the first day the goal is verified (never assumed); without the answer or a
  verified day they are LEFT OUT, never zero and never worked out from the typed number. A day with no number is MISSING, never a 0; a typed 0 is a 0.
  Weekly records need 7 of 7 days recorded; partial coverage is for trends and comparisons only and each says "N of M days recorded". Every record carries
  its own start day; 14 numbers before a record or an average is said; the two 28-day periods never overlap; a percentage only on a base of 1,000 or more.
  A tie keeps the earlier day. The arithmetic is `assets/js/steps-records.js` (one copy).
- **A record is a quiet line and a Share button, never a popup**: at most one plain line on the Steps sheet after the goal, every other comparison behind
  Records and progress. **No XP, no award, no mark, no write to any table**, and nothing that can pay for a correction.
- Checks: `scripts/steps-records/test.js` (the arithmetic), `scripts/steps-records/sql-check.mjs` (stage172, PGlite), `scripts/headless/steps-records.js` (the screens).
- Checks: `scripts/headless/movement.js` (the progress area), `scripts/movement-c/sql-check.mjs` (PGlite), `scripts/movement-c/test.js`.

## Exercise records and self-comparison (stage171, Amir and Codex, 2026-12-17; applied and live 2026-12-17)

The reasoning and what was proved: [`../exercise-records-feasibility.md`](../exercise-records-feasibility.md). Checks: `scripts/exercise-records/sql-check.mjs` (PGlite) and `scripts/headless/exercise-records.js`.

- **A record is derived, never stored, and it is the card's own Exercise.** `exercise_records()` only adds `movement_day().exercise`; nothing is worked out a second way, and Exercise stays apart from the minutes trained and from Total Movement. No table, XP, fact or award.
- **Records start on 2026-11-24 (`exercise_records_from()`), or the athlete's own first recorded day if later, and say "since", never "ever".** Before 2026-11-21 a court hour was not recorded at all, and the Library's MET values began 2026-11-24. Nothing before it is counted, rebuilt or compared.
- **A week or month is in the history only when it lies wholly inside it; the one in progress is the phone's, compared live.** A first result is a baseline: no "new best" without 3 complete weeks, 14 days, 2 complete months or an earlier run of 2.
- **The week is the athlete's plan week, cycle by cycle, from `career_weeks()`** (Codex, 2026-12-17): a later cycle that starts on another weekday never moves an earlier week. A day outside every cycle week falls in a 7-day block on the weekday of the nearest cycle start before it (as `five_week_windows()` does), cut short where the next cycle starts; a week of fewer than 7 days is no week to compare and breaks a run. The phone compares weeks only when the server's current week is the card's. Qualifying weeks are counted against the one goal, `movement_goal()` (150), which `movement_json()` also reads.
- **Nothing is celebrated by itself** (Codex, 2026-12-17). After the goal the Exercise row adds ONE short line, the first that is true: a new best week, how close the best is, the four-week average beaten. The comparison, the week-by-week chart and the records sit behind one optional door, "Records and progress", in the Exercise sheet; a record can be shared (Highlight Reel card `exrec`) on the athlete's tap, and only once it has its minimum history behind it (3 complete weeks, 14 days, 2 complete months, a run of 2): a first baseline is never offered as an achievement. A calendar month is shown as its exact dates (a Gregorian month is parts of two Shamsi months), never named. No XP, no mark, no moment.
- **Words about records never push volume**: 150 is a goal, rest weeks are part of training. Farsi: casual تو, Codex reviews it.
- **A programme session with no trustworthy clock asks, optionally, how long it took** (Amir, 2026-12-17): one inline line on the existing finish card, never a popup or a required step, never filled in for the athlete, never inferred from a timer alone, and stored only by Done (`commitDurAsk()`; a tap, Keep going, a reset or an abandoned session store nothing). A valid timed session (10 minutes to 12 hours) is untouched. The minutes use the existing `duration_min` and scoring path. A number that rests on a session whose minutes were never entered is labelled «تقریبی» (`exercise_records()` flags the days, `est`, and `qual_est` for any weekly goal reached over the whole history; it computes nothing): a month by its real last day, an average by the weeks that contribute to it (a gap between cycles is no week), a comparison by BOTH sides (this week too), and the compact card line says "About" or "Likely", never "You beat", when either side is estimated. History is not backfilled.
