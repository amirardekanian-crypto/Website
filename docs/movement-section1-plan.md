# Steps, Exercise and Total Movement — Section 1: prove the numbers

Planning only (2026-12-15). Brief: Codex's `movement-plan.md` (Option C), Section 1. No production code, live data, database,
deploy or Inbox news. Every number below is from synthetic days. The "today" figures come from a local copy of the live formulas
(`move_steps_credit` stage154, `hab_log_credited` stage127, `move_items` stage168, `hab_xp`).

## 1. How it works today (the paths Option C has to reuse)

| Step | Server (it pays) | Phone / coach copy | Notes |
|---|---|---|---|
| Entry | `athlete_progress` hab log `steps` (typed); `activity_log` (kind, minutes, effort, `watch`) via `log_activity` / `edit_activity` | `habSetVal()`, Add / Edit activity | `watch` is a yes/no. Nobody records how many steps the session held. |
| Sport → steps credit | `move_steps_credit()`: `round(min × MET ÷ 3.5) × 100` per activity, skips `watch` rows | `moveCreditOf()` · `moveCreditOfC()` | **Activity Log only.** Plan sessions and Library sessions never give steps credit. |
| Credit cap | `move_cap_on()`: 100% of that day's target (70% before 2026-11-24) | `moveCapOn()` | Today one hour of tennis can complete Steps by itself. |
| Steps as scored | `hab_log_credited()` writes `(typed + capped credit) × 10,000 ÷ own target` into the log that `career_observe_proof` → `hab_xp`, the day gate, streaks and step totals read | `stepsScored()` (HAB_VIEW) · `habValC()` | **This is the one point where Option C's Steps rule goes in.** Three copies, held equal by `check_twins.js`. |
| Steps shown | — | `mvAll`: typed + **all** uncapped credit | Swim day shows 19,700 from 6,000 typed. |
| Steps XP | `hab_xp`: 60 × fraction, or 72 when met | `XP_RULES.weights.steps` | |
| Move minutes | `move_items()` → `move_parts()` → `move_week()` → `get_five_weeks()` | No copy (read only) | min × MET ÷ 4 when MET ≥ 3, plus walking: `(typed − 100/min of runs and watch rows − 5,000) ÷ 100`, at most 60 a day. |
| Legacy award | `move_week` fact: 300 Move minutes in a plan week = 150 XP once | Week Line, Best week yet (`fwMoveHtml`) | |
| Own target | `steps_auto_pick()`: median of 14 days of **typed** steps (7+ days), +10%, rounded to 500, 6,000–12,000. Goes up 500 when **credited** Steps were met on 5 of 7. | coach.html `stepsUsualC()` / `stepsSuggestC()` | That 5-of-7 check reads credited steps, so it moves with any change to the Steps rule. |
| Step totals | 250K / 1M achievements, monthly 100K–300K, the Crew million read **scored** steps (credit included) | | |

What can be reused unchanged: `activity_met()` / `MOVE_MET`, `move_lib_met()`, the plan-session MET by RPE, `move_items()`'s
item list (it already counts every workout once, and drops a gym activity on a plan day), `steps_target_on()`, the
scaling to 10,000 in `hab_log_credited()`, `edit_activity()`'s re-scoring trigger and the effective-date pattern of
`move_full_from()` (D20).

## 2. Before and after (target 10,000; one normal 60-minute session)

"Today" = live rules. "Option C" = the brief. Exercise = min × MET ÷ 4. Total = Exercise + outside steps ÷ 100.

| Day | Today: steps shown / scored | Today: Steps met? (XP) | Today: Move min | Option C: progress | C: met? (XP) | C: Exercise | C: Total |
|---|---|---|---:|---:|---|---:|---:|
| Walk only, 12,000 | 12,000 / 120% | yes (72) | 60 (walking only) | 120% | yes (72) | 0 | 120 |
| Tennis, watch on, 12,000 | 12,000 / 120% | yes (72) | 112 | 120% | yes (72) | 102 | 172 |
| Swim, 6,000 | **19,700 / 160%** | yes (72) | 130 | 110% | yes (72) | **120 ⚠** | **180 ⚠** |
| Plan gym, watch off, 2,000 | 2,000 / 20% | **no (12)** | 75 | 70% | no (42) | 75 | 95 |
| Tennis, nearly all on court, 12,500 | 12,500 / 125% | **yes (72)** | 117 | **55%** | **no (33)** | 102 | 107 |
| Tennis, no watch, 7,000 outside | **18,700 / 170%** | yes (72) | **122** | 120% | yes (72) | 102 | **172** |
| Tennis, watch on but tapped *Add* | 23,700 / 220% | yes (72) | 162 | 170% | yes (72) | 102 | 222 |

Shared cap at other targets (the court day, 12,000 of 12,500 on court): 6,000 target → 58%, 8,000 → 56%, 12,000 → 54%.

### What the table shows

1. **Swim does not match the brief.** The MET table gives normal swimming 8.0 (Compendium 18290), so Exercise is 120 and
   Total 180. The brief's 110 / 170 would need MET 7.33. Decision: correct the brief, or change the swim MET (that changes
   live Move minutes too, so forward only).
2. **The court day is the streak risk.** Today it is a met Steps day (72 XP, full weight in the Day score). Option C makes it
   55%, 33 XP and not met. This happens only when we know about the 12,000 court steps. Today we don't: `watch` is only
   yes or no. So Option C needs a new input (steps in the session) or an estimate, and a fallback rule (decision D2).
3. **Changing how it was recorded changes the result today.** Tennis with the watch on gives 112 Move minutes; the same
   tennis with no watch gives 122, and scored steps 120% against 170%. Option C gives 172 both ways. The brief's test
   passes under C and fails today.
4. **Plan gym gets steps credit for the first time** (20% → 70%, 12 → 42 XP). Library sessions too. That raises Steps XP
   on training days. The brief asks for it, but it is a new payment, so forward only.
5. **Today, sport alone completes Steps; under C it cannot.** The 50% cap means a training day with few outside steps is
   never a full Steps day. More athletes will miss Steps on heavy court days. That's intended, but it affects Steps streaks,
   the Day score and the 5-of-7 auto-target check.
6. **Walking pays the legacy 300 award today.** A week of 12,000 steps a day and no training is 420 Move minutes, so
   it pays 150 XP in a plan week. Under C, Exercise is 0 and Total is 840. Neither new number can drop into the 300 line:
   Exercise is stricter, and Total would pay almost everyone (10,000 steps a day is already 700). So **the legacy award stays
   on the old formula until the replacement is decided** (decision D4).

## 3. Edge cases (the expected answers, for the test fixtures)

| Case | Today | Option C (proposed) |
|---|---|---|
| Tennis (no watch) + 30 min normal run (no phone), 4,000 typed | credit capped at 10,000 → 140%, met | virtual 11,700 + 8,000, shared cap 5,000 → 90%, not met; Exercise 171.75 |
| Overlap bigger than the count: 4,000 typed, 6,000 "in session" | not possible to enter | flag it; included cut to 4,000 → outside 0, progress 40% (D5) |
| No steps typed, tennis without a watch | log gets 10,000 from credit alone → **Steps met with nothing typed** | steps stay unknown; progress 50% from the credit, shown as "steps not entered"; Total = Exercise only (D6) |
| Plan gym + an old `gym` activity on the same day | Move counts once (`move_items`); credit counts **both** (`move_steps_credit` has no plan check) | once in both |
| Plan session and the same workout from the Library | counted twice | no rule exists yet (D7) |
| Recovery day: mobility (2.3 MET) | 0 Move, no credit | 0 Exercise, no credit (under the 3 MET floor) |
| Edit (60 → 90 min) / delete | `edit_activity` trigger re-scores the day by ref | same trigger; Steps, Exercise, Total and records re-scored, nothing paid twice |
| Backdated day / target changed mid-week | `steps_target_on(day)` | same: cap = 50% of **that day's** target |
| Week boundary | Move week = plan week (Your weeks) | D8: plan week or calendar week |

## 4. Proposed implementation (after Amir approves; each part needs its own go-ahead)

**Step A — local proof (no production change).** Put the cases above into
`scripts/headless/movement-c.js` with one synthetic fixture file. It checks today's live formulas (the current numbers, run through the
same functions as `move-credit.js` / `watch-steps.js`) and an Option C reference function. Amir looks at the differences before
anything else changes. *A first version of the model is already in the scratchpad (`movement-model.js`); it produced the tables above.*

**Step B — data (database stage, needs authorisation and a backup).** Add nullable columns, no new table:
`activity_log.steps_in` (int) and `steps_in_src` (`'typed' | 'est'`). Plan sessions (`session_history`) and `library_sessions` get the
same watch choice and `steps_in`. All three tables are already in `BACKUP_TABLES`, the snapshot and `coach_erase_person()`. Check the
snapshot columns. Add `movement_c_from()`, the forward effective date, the same way as `move_full_from()`.

**Step C — one server engine.** `movement_day(athlete, from, to)` is built on `move_items()`. It returns recorded, included,
outside, virtual, progress, Exercise and Total for each day, so no new arithmetic copy is made. From `movement_c_from()`,
`hab_log_credited()` reads its progress (before that date the old rule stands, D20). `get_five_weeks()` gets the new fields as
additions. `move_week` / the legacy award stay unchanged.

**Step D — the twins.** `stepsScored()` and `habValC()` change with `hab_log_credited()`; `check_twins.js` runs the fixture through
all three. `scripts/check_xp_rules.py` stays green (no weight changes).

**Step E — the UI** follows Section 4's mockups (not in this milestone).

## 5. Dependencies

- Section 2's logging change: the step count inside a session is the input that makes the court-day row possible.
- Section 3's auto target: `steps_auto_pick()`'s 5-of-7 check reads credited Steps, so it has to move to the new progress
  (or to outside steps) on the same day the Steps rule changes. Otherwise targets stop rising on court-heavy weeks.
- Section 5: the legacy award, step totals and records need a decision before `movement_c_from()` is set.
- Codex reviews the Farsi; `check_twins`, `move-credit.js`, `watch-steps.js`, `five-weeks.js`, `week-line.js` and
  `best-week.js` all have to be re-run.

## 6. Risks

- **Streaks.** The court day goes from met to 55%. If the session steps are estimated and the estimate is too high,
  someone loses a streak over a guess.
- **XP mix.** Plan and Library sessions now pay Steps XP up to half the target, while court-heavy days lose some.
  Before choosing the date, compare the net change per athlete on a synthetic week (no live data).
- **Mixed formulas in one week.** A week that crosses `movement_c_from()` must not show one total built from both rules.
- **Step totals.** The achievements count credit today. If they move to outside steps, progress toward a million slows
  down. If they don't, credit keeps counting as "steps".
- **Three copies of the Steps rule** (server, phone, coach). If one is missed, the coach and the athlete see different numbers
  with no error.

## 7. Decisions for Amir

- **D1 Swim:** the brief says 110 / 170, the current table gives 120 / 180. Correct the brief, or change the MET?
- **D2 The estimate's fallback:** when the steps inside a session are estimated and not confirmed, does the estimate count for
  the streak? Proposal: an estimate counts toward progress, but a day it alone pushes below the target keeps "met" until the
  athlete confirms or corrects it (within the 3-day edit window); after that the estimate stands.
- **D3 The estimate itself:** steps per minute for each sport and effort (the brief uses 5,000 for an hour of tennis). Needs a
  source table like `move-credit.md`.
- **D4 The legacy 300 award:** freeze it on the old formula until its replacement is chosen. Is that confirmed?
- **D5 Overlap bigger than the count:** cut it down to the recorded steps and flag it?
- **D6 Credit with no steps entered:** show 50% progress with "steps not entered", or keep progress unknown?
- **D7 Plan and Library together:** the same workout logged in both places. Which one wins?
- **D8 Week:** is the Exercise and Total week the plan week (as Move minutes uses) or the calendar week?
- **D9 Rounding:** round each day to a whole number and add the days for the week (proposal), or round the week total?
- **D10 Step totals and the auto target:** read recorded steps, outside steps or the new progress?

## 8. Where it stands (2026-12-16) — paused for the conversion and estimate review

**The principle for everything that follows** (Amir): encourage movement and consistent logging over perfect accuracy. A coaching tool,
not an anti-cheating system. Logging takes under 10 seconds: automatic estimates, remembered preferences, optional corrections. No
unnecessary confirmations, mandatory inputs, complicated pending states or validation systems. The calculations stay fair and consistent.

**Decided**
- D1 swim stays 8.0 MET (120 Exercise / 180 Total). D4 the legacy 300 award stays until its replacement is agreed. D5 captured steps
  are cut to the day's recorded steps. D6 credit with no steps entered: up to 50%, steps unknown, Total incomplete. D8 plan weeks for
  goals, rolling seven days for comparisons. D9 full precision, rounded on display. D10 recorded steps for totals, records and
  achievements; confirmed outside steps for target adaptation; no credit or target scaling in either. Historical XP and awards kept.
- **Watch parity (approved at reference level):** every eligible session (3 MET or more) earns the same credit, watch on or off. The
  watch only decides what is subtracted: outside = recorded − captured; progress = outside + min(50% of the target, total credit).
  Captured steps are never added back. Sessions under 3 MET get no credit, and their steps are never subtracted.
- **Duplicates:** today's handling before the switch-over date; after it, a confirmed match is dropped (the programme wins), and an
  unclear match is kept and flagged for the UX review.

**Direction for the UX review (not built)**
- When steps were recorded during exercise, an automatic estimate is the default; correcting it is optional.
- A blank must not give a scoring advantage. An explicit zero asks a question once, and is never quietly read as "all sport steps were
  outside".
- D2 is being reconsidered: an accepted estimate gives consistent progress, completion and XP. An unresolved estimate needs a pending
  state, and its streak handling is still to be designed. The reference still uses the earlier "protective view" until then.

**Open:** how generous the exercise-to-steps conversion is (round(min × MET ÷ 3.5) × 100: 20 minutes of tennis earns 3,900); the
steps-per-minute estimate for each sport (D3).

**Reference and tests:** `scripts/movement-c/` (current.js, option-c.js, test.js), 432 checks passing, including 9,180 watch-on/off
pairs. Local only, not committed.

**Update 2026-12-16 — duration-based credit approved (Amir).** Every eligible minute (3 MET or more) earns 100 Steps credits, whatever
the sport, effort or watch; the day's credits are capped at 50% of the personal target. Exercise and Total stay weighted by intensity.
The under-3-MET recovery rule is kept. Reference revision 3: 485 checks. Found: logging a session the device counted lowers the Steps
figure whenever the captured steps are more than the credit that counts, min(50% of the target, 100 × minutes). That happens above
100 steps a minute, or on any long session once the cap is reached. Open for the UX review.

**Decision 2026-12-16 (Amir): watch parity wins.** The 50% cap stays: at least half of the daily Steps target comes from movement outside
exercise. Logging an activity may correct the Steps progress shown earlier, and that is accepted. The scoring is not weakened to
prevent it; the UX and the automatic estimate handle how it feels. The credit stays 100 per eligible minute. Implementation is paused
while the estimation method is reviewed.

**Decision 2026-12-16, after the review with Codex (Amir): back to the MET credit. This replaces the 100-a-minute rule.**
- Exercise credit for each eligible session = round(minutes × MET ÷ 3.5) × 100, the same with the watch on or off. The day's credits are
  capped at 50% of the personal Steps target. Outside steps = recorded − captured. Habit progress = outside + capped credits. The
  under-3-MET recovery rule stays. A correction to the Steps progress shown earlier, after logging, is accepted.
- Unchanged: a separate weekly Exercise target of 150 weighted minutes; Total Movement uncapped, with no virtual credits; watch parity;
  historical XP and records; logging kept simple.
- Overlap estimates: Codex's research is in `docs/ref/movement-overlap-research.md`. Its trial rates are used in the tests as synthetic
  inputs only. The estimation table is not implemented.

Reference revision 4: 498 checks, 9,180 parity pairs agree. The 100-a-minute rule is kept in `option-c.js` only to compare against.
Logging a session the device counted (sweep, research trial rates, 7,350 rows):

| | MET credit | 100 a minute |
|---|---:|---:|
| Steps progress goes down | 2,856 (39%) | 3,066 (42%) |
| A met day is lost | 405 (5.5%) | 417 (5.7%) |
| Steps XP goes down | 789 (11%) | 918 (12%) |

At 100 steps a minute or less the two rules give the same counts: every drop there comes from the 50% cap, not from the rate. Running
(165 a minute) is the only trial sport where they differ. A 30-minute run with 4,800 captured and 6,000 outside goes from 108% to 110%
under the MET credit, and down to 90% under 100 a minute.

## 9. Local implementation (2026-12-16) — not applied, not deployed, not pushed

Amir's decisions for this build: the switch-over is the first full day after release (`movement_from()`, set when the stage is applied);
programme and Library sessions use the remembered device answer with no new question, correctable from the day's details and stored
without an activity row (`movement_overlap`, `set_overlap()`); estimates count like typed numbers for progress, completion, streaks and XP
(the D2 protective view is retired, no pending state); the Move minutes card is replaced by the approved Your weeks card. The legacy 300
award, historical XP and records stay as they are.

Built on the `movement` branch (worktree `.claude/worktrees/movement`):
- `supabase/stage169_movement.sql`: the engine (`movement_items()`, `movement_day()`, `movement_json()`), `hab_log_credited()` from the
  switch-over, `log_activity(8)` / `edit_activity(6)` / `set_overlap()`, `get_five_weeks()` + `mvc`, `coach_movement_days()`, the new table
  in `coach_erase_person()`. Rehearsed on PGlite: `scripts/movement-c/sql-check.mjs` (SQL = reference = phone twin, every case).
- program.html: `mvcDayOf()` (the twin), Home's Steps, Your weeks' card, History, Compare, Exercise minutes, How it works, the day's
  details and corrections, Add activity's estimate, preview and receipt. coach.html: the backup list and the habit grid from the server's days.
- Words: `scripts/i18n/fa/99-movement.json` (draft for Codex). Tests: `scripts/headless/movement.js`, `check_twins.js` (rates).

**After Codex's review (2026-12-16, movement-review-16.md).** Daily steps (the 7-full-day recorded average, days with a number, the personal goal
and the 7 days before) moved to Home → Steps; a recorded 0 counts, a missing day does not. How it works keeps its four parts, now with a chevron
each and Codex's sentences. A programme or Library session keeps the device answer that stood when it was recorded (`movement_pref_at()`); a
correction still overrides. The dial is a neutral track until a target or a best week exists; "estimated" and "some days incomplete" are said
apart. From the switch-over the step totals (250K, 1M, the month's sums) add RECORDED steps (`raw` on the Steps fact; earlier facts and awards
unchanged) and Your Number adapts to reliable outside-exercise steps (`steps_auto_pick()`, and coach.html's suggestion). Court time on the card
is "Racket sports". Farsi: Codex's wording, ٬ for grouped numbers in the new screens.

**Final corrections (2026-12-16, Codex).** Your Number adapts only on reliable days (the athlete's own overlap numbers: no estimate, no unknown
overlap), in steps_auto_pick() and coach.html's stepsUsualC(); a day is "met" when its outside-exercise steps alone reach the target, so the
credit never raises a target by itself. A programme or Library session's device answer is WRITTEN on its own row when it is recorded
(movement_keep(), two triggers; every earlier session at the apply), so later answers, edits and deletions never reach it; a correction
overrides it and "back" restores the kept original. The stage is one transaction (begin; … commit;): a late mismatch rolls everything back
(sql-check.mjs proves it on a fresh database). Screens and Farsi approved by Codex.
