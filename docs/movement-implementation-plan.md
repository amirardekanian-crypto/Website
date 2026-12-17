# Steps, Exercise and Total Movement — implementation plan (Add Activity release)

2026-12-16. Planning only. The design is Codex's approved `activity-log.html`; the rules are Option C, revision 4, in
`scripts/movement-c/` (498 checks). Decision log: `docs/movement-section1-plan.md`.

## 1. Database: one stage (`stage169_movement.sql`), applied only after a checked backup

- `activity_log.steps_in integer null`: the athlete's correction. Null means the automatic estimate. `watch` stays the device answer.
  No new table: `activity_log` is already in `BACKUP_TABLES`, the snapshot and `coach_erase_person()` (the snapshot's column list
  needs the new column).
- `overlap_rate(kind)`: the research trial rates (padel 60, tennis 73, match 73, run 165, football 85, pickleball 50, beach tennis 50,
  squash 75, badminton 70, cycling and swim 0, other none), between markers in the same way as `activity_met()`.
  `movement_c_from()` is the switch-over date (D20).
- `movement_day(athlete, from, to)`, built on `move_items()`, one row per day: recorded, captured, outside, credit, progress, Exercise,
  Total and status. The estimate is worked out **when the day is read**: min(recorded steps left, rate × minutes) unless `steps_in` is
  set. So steps typed after the activity re-score it without a second save.
- `hab_log_credited()` reads `movement_day()`'s progress from `movement_c_from()`, scaled to 10,000 as now. Before that date it stays
  exactly as it is, so the streaks, the day gate, the Steps XP and `career_observe_proof()` need no change.
- `log_activity()` / `edit_activity()` get a new optional `p_steps_in` as a new overload. The old signatures stay for cached app copies.
  The existing trigger re-scores edits by their refs, so nothing is paid twice.
- `get_five_weeks()` additions: each day's recorded, captured, outside, credit and estimated flag, and the week's Exercise, Total and
  goal (150, read through `move_meta()`). Additive only.
- Not touched: `move_steps_credit()` (history), `move_week()` and the 300 award (D4), `steps_auto_pick()` (Section 3), the step
  achievements (Section 5, a separate rulebook version).

## 2. Calculations: one engine, its twins held to the reference

- The server port of `option-c.js` is the authority. The phone twin replaces `stepsScored()` / `moveCreditOf()` for days from the
  switch-over. `MOVE_RATE` sits next to `MOVE_MET`, and coach.html's `habValC()` follows them.
- `scripts/check_twins.js` runs the `scripts/movement-c` fixtures through all three copies, so the 498 checks become the twin test.
  `current.js` stays as the history calculator, re-pinned to the new stage.
- A rehearsal in the style of `scripts/career/rehearse_activity_edit.mjs`, run against the backup copy: every day before the switch-over
  must score exactly as it does today.

## 3. UI: the existing compact sheet, extended (`openActivitySheet` / `paintActivitySheet` / `saveActivity` / `saveActEdit`)

- Keep the kind row and its icons, the day, the minute presets, how hard, the remembered Yes/No (`actWatchOf()`, per kind; never asked
  for cycling or swimming; Other defaults to No), Played today?, Edit from the day sheet, and the 320 px layout.
- Add, as in the design: *Estimated in session · N steps* with **Adjust** / **Use estimate**; the zero question (*No steps recorded during
  training? Choose No above.*); 5–600 minutes; at most the day's recorded steps. Before saving: *Steps after saving ≈ N / target*, the
  outside-and-credit bar and its one line, plus Exercise and Total. The saved receipt: *This week*, Exercise against 150 and Total.
- The design draws 10,000 and 5,000. The app uses the athlete's own target (`stepsTargetOn()`) and half of it.
- The Steps row and the day sheet show recorded, outside and credit separately (in place of `mvAll`'s typed-plus-credit).
- Farsi through `scripts/i18n/fa/*.json` → `build_i18n_fa.js`, approved by Codex before release. `sw.js` CACHE bump, `[no news]`.
- Tests: extend `watch-steps.js`, `move-credit.js`, `activity-day.js`, `five-weeks.js`, `week-line.js`, `best-week.js`,
  `activity-options-320.js` and `act-hint.js`, plus one new headless file for the sheet's estimate, Adjust, zero and receipt.

## Order

Backup and snapshot → stage (SQL and twins pass locally) → rehearsal on the backup → apply the stage → app commit (hooks, twins, headless)
→ push → verify live. Each database or release step needs Amir's go-ahead.

## Decisions needed

1. **The switch-over date** (`movement_c_from()`): every day before it keeps today's scoring.
2. **Programme and Library sessions.** The design covers Add activity only, and those sessions have no device question. Proposal: no
   new question. A programme or strength-Library session uses the athlete's last device answer, at 15 steps a minute, and a Library run
   at 165. The athlete can correct it from the day sheet.
3. **Estimates count in full.** The design has no pending state: an estimate (shown with ≈) scores like a typed number for progress,
   completion, XP and streaks. That retires the reference's D2 "protective view". Confirm.
4. **Move minutes during the switch.** The receipt shows Exercise and Total, while Your weeks' Week Line and Best week yet still draw
   Move minutes, so the athlete would see two weekly numbers. Keep the Week Line until the Progress redesign, or replace it in this release?
