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
- **Activity history by sport is a record, never a score** (Amir and Codex, 2026-12-17, stage173; local until applied): the small History link in a SELF-LOGGED activity's
  row on the day's sheet (never a plan session or a Library workout) opens one sheet per kind from `get_activity_history()`: ACTUAL minutes and sessions (never weighted
  Exercise minutes or points), this week and last week to the same day, the average of four completed weeks, the best COMPLETED week and calendar month, the lifetime.
  The server works every number out. A week or month that began before tracking started stays in the totals but is never an average or a record, and a week before
  tracking is never a zero. An entry from before Court Log (2026-11-21) stays in its kind's total and backdates nothing. A generic Match is never tennis or padel. A record month is its exact first and last day. It pays no XP, has no goal, shows no up or down
  colour and never pops up. Rules and limits: [`../ref/program-app/62-your-weeks.md`](../ref/program-app/62-your-weeks.md) → *Activity history*; checks:
  `scripts/activity-history/sql-check.mjs` (PGlite) and `scripts/headless/activity-history.js`.
- Checks: `scripts/headless/movement.js` (the progress area), `scripts/movement-c/sql-check.mjs` (PGlite), `scripts/movement-c/test.js`.
