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
- **Steps records and comparisons use two kinds of number and never mix them** (Amir and Codex, 2026-12-17; local until released, findings in
  [`../steps-records-findings.md`](../steps-records-findings.md)). **Volume** (averages, trends, best day / training week / month / 7 days, the
  lifetime total, the first 28 days of coaching against the latest 28) is the steps the athlete TYPED: never a credit, never scaled to a goal. **Goal
  days** (the longest run, the most in a month, the total) are the server's verdict per day, `get_steps_history()` (stage172, read only: it reads
  `hab_log_credited()`, `steps_target_on()` and `career_weeks()`, it repeats none of them), and are LEFT OUT, never zero and never worked out from
  the typed number, on a server without it. A day with no number is MISSING, never a 0; a typed 0 is a 0. Every record carries its own start day and
  coverage and is said only with enough days (14 numbers for a record or an average, a finished month, a training week with 5 of 7); a first result is
  a baseline. A tie keeps the earlier day. The arithmetic is `assets/js/steps-records.js` (one copy, `scripts/steps-records/test.js`).
- **A record moment is quiet and happens once**: a new best day only, once a calendar day, never for what was already true when the feature first ran,
  never again from a correction, **no XP and no award**. Its marks are `steps:*` keys in `<id>_hl_seen` (a union across phones). Nothing in it may write
  to a table or change a scorer.
- Checks: `scripts/steps-records/test.js` (the arithmetic), `scripts/steps-records/sql-check.mjs` (stage172, PGlite), `scripts/headless/steps-records.js` (the screens).
- Checks: `scripts/headless/movement.js` (the progress area), `scripts/movement-c/sql-check.mjs` (PGlite), `scripts/movement-c/test.js`.
