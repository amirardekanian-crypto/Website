# Exercise personal records — how far back can they be trusted? (Phase 1)

2026-12-17 · Amir and Codex's brief · local only: no live data was read, nothing was applied, deployed or pushed. Everything below comes from the code, the
migrations, the headless fixtures and a local PostgreSQL (PGlite) holding made-up athletes. The one number it cannot give is how many real athletes are
affected by the two small risks (a plan session with no minutes, and double counting): `scripts/exercise-records/coverage-report.sql` counts them, read-only, and waits for Amir's go-ahead.

## The answer in one paragraph

**Exercise can be counted reliably from 2026-11-24, for every athlete, and not before.** That is 24 days ago today, so all reliable history already fits
inside the 12 weeks the app draws; the full-history function matters from late February 2027 (when the first athlete passes 12 weeks), and building it now is what
keeps a record from silently shrinking when the window rolls on. Records are therefore always "since 24 Nov", never "all time". An athlete who started after
that date starts on their own first recorded day. Nothing before 2026-11-24 is counted, rebuilt or compared. The per-athlete detail of what each part can and
cannot promise is below.

## What "Exercise" is, and the one place it is worked out

Exercise = Σ minutes × MET ÷ 4 over a day's sessions at 3 MET or more (`move_items()` → `movement_items()` → `movement_day().exercise`; the phone's twin is
`mvcOn().exercise`, fed the server's own items). It is Move minutes without the walking, and it does not depend on steps, the device answer, the Steps
switch-over (2026-12-17) or any overlap estimate. It is kept apart from the minutes actually trained (the `mins` column) and from Total Movement. The records
function `exercise_records()` reads `movement_day().exercise`, day by day, and only adds. There is no second calculation.

## Where each number comes from, and when it started

| Source | Table | Holds | Exercise starts to be complete |
|---|---|---|---|
| Programme sessions | `career_facts` (`session_finished`, `session_finished_early`), minutes from `session_history.duration_min`, MET from the session RPE | every logged programme session, back to the athlete's first (Career Mode back-filled the facts from `session_history`) | long before (2026-10-17, stage66) |
| Library workouts | `library_sessions` + `library.data.met` | each finished workout, its minutes and its MET | MET values 2026-11-24 (stage129) |
| Logged activities (tennis, padel, a run, …) | `activity_log` | what the athlete adds | **2026-11-21** (stage116, Court Log) — before it, a court hour was never recorded anywhere |
| Walking | derived from typed steps | not in Exercise | n/a |

So before 2026-11-21 a tennis or padel player's week held only the gym part of their training; between 21 and 24 Nov the Library's own MET values were not in
force. `move_full_from()` (2026-11-24) is the first day all three held together, which is why `exercise_records_from()` is that date. Exercise before it could
be worked out from the sessions we do have, but it would be a part-week set beside complete weeks, and the brief forbids exactly that.

## Each concern in the brief

| Concern | What the code does | Consequence for records |
|---|---|---|
| **Overlapping entries** | `move_items()` counts a plan session once and drops a `gym` activity on a plan day. A plan session and the *same* workout logged from the Library, or a tennis match logged twice, are both counted (D7 in `movement-section1-plan.md` was never decided). | A day can be over-counted. It is the card's number today, so a record has the same flaw as the card. Not fixed here (a rule change); listed in the report. |
| **Corrections and deletions** | Every figure is derived live from the rows. An edit (last 3 days) or a delete (any time) just changes the days. A hidden programme session voids its fact (`void_at`) and drops out. | Records are always the truth as corrected: a deleted big week stops being the record. Celebrations are protected from that by a mark on the phone (below). |
| **Historical formula changes** | Exercise reads `activity_met()` (immutable table, last changed 2026-11-22), Library MET from the library row *as it is now*, and `move_rule('per')`, `move_rule('met_floor')` from the *current* rulebook. Records re-rate every past day with the formula in force now. | One formula across all history, so nothing incompatible is compared. But the past is not frozen: a changed `per`, `met_floor`, Library MET or a re-published workout would move old records. Any such change must follow D20 (forward only) with its own transition for records. A check in `sql-check.mjs` pins the goal and the start date. |
| **Missing data** | A day with nothing recorded is 0. A day the athlete trained and did not log is also 0. The system cannot tell them apart. | Records are what was logged; a week the athlete skipped logging cannot be a record. A first week that starts mid-week is not a week to beat (see below). |
| **A plan session with no minutes** | `move_items()` fills it with the athlete's median of the last 120 days *before the end of the window asked for*. Every call here ends today, so it is the same median the card uses. | Stable within a day, drifts slowly as the median moves. Expected to be rare, but not proven: the coverage query counts them. |
| **Week boundaries** | Weeks are the athlete's plan weeks cycle by cycle (`career_weeks()`), the same function the card's weeks come from. | A week is the card's week. A later cycle on another weekday never moves an earlier one (tested). |
| **Time zones** | The server's `current_date` is UTC; the athlete's day is local. | `exercise_records(athlete, today)` takes the phone's date (accepted only within a day of the server's) and the history ends the day before it. |
| **Goal changes** | One goal, 150, everywhere (`movement_goal()` now; `movement_json()` reads it). | "Weeks that reached 150" is counted against today's goal. A per-athlete goal will need effective dates (movement-plan §3) before qualifying weeks can be counted across a change. |

## What is complete and what is not

A period is in the history only when the whole of it lies inside the reliable range:

- a **day**: any day from the start up to yesterday (today is the phone's, live);
- a **week**: a plan week of 7 days (from `career_weeks()`), entirely on or after the start (an athlete who begins on a Wednesday has no complete week until the next one starts); a shorter block between cycles is no week;
- a **month**: a calendar month entirely inside (the first is December 2026, complete on 1 January);
- a **run**: consecutive complete weeks that reached 150, so a week with nothing logged breaks it.

The week and month in progress are never in the history: the phone compares them live with it. A first result is a baseline. Nothing is called a *new best*
without at least 3 complete weeks (the same bar as "Best week yet" and Total Movement's best), 14 days, 2 complete months or an earlier run of 2.

## Decision (Codex, 2026-12-17): plan weeks, kept as they were

A week is the athlete's plan week (so it matches the card's 150), taken cycle by cycle from `career_weeks()`, the function the card's own weeks come from, so a later cycle that starts on another weekday never moves an earlier week.
Days outside every cycle week fall in 7-day blocks on the weekday of the nearest cycle start before them (what `five_week_windows()` does between cycles), cut short where the next cycle begins; a block shorter than 7 days is not a week to compare and breaks a run.
Limit: `career_weeks()` lists only cycles that have dates and a plan on file (the current one, and past ones whose programme was archived), so a past cycle with no archive has no weeks of its own and its days fall in the blocks of the nearest cycle start.
Tested (`sql-check.mjs`, "transition"): cycle 1 on Mondays, cycle 2 on a Thursday after a three-day gap; cycle 1's weeks are identical with or without cycle 2 on the programme.

## How the history grows, and why no table is needed

A record is *derived*: the function reads days, adds them, and is cheap (one pass over `movement_day()` from the start; an athlete with a year of history is
about 365 rows). Nothing is stored. The things that need to *remember* are:

- **Nothing about celebration** (Codex, 2026-12-17: no automatic celebrations). A record can be shared on the athlete's tap; nothing is marked or remembered.
- **Nothing else.** No table, column, trigger, XP, fact or award. `exercise_records()` is `stable`, read-only (a test counts every table's rows before and after).

## What was proved locally

- `scripts/exercise-records/sql-check.mjs` (PGlite on `schema_snapshot.sql` + `stage171`): the stage applies twice with no change; `exercise_records()` equals an independent
  JS model (`records-model.js`) for a 14-week history with a gap, a tie, a broken run and a 4-week run; a short history; a first week that starts mid-week; a non-Monday week; an athlete
  who starts after the first day; days before 2026-11-24, a warm-up under 3 MET, a hidden session, today and tomorrow (never counted); a deletion and an edit; the same Exercise as
  `movement_day()` day by day; no writes; another athlete refused.
- `scripts/headless/exercise-records.js`: the card line, the Exercise sheet and its one door, the records, the chart, sharing, a change of weekday between cycles, and that nothing is celebrated by itself, in English and Farsi, 390 and 320 px, light and dark.

## Live coverage, 2026-12-17 (read-only aggregate counts, no athlete ids, run with Amir's go-ahead; stage171 not applied, so the 2026-11-24 cutoff was written in)

| What | Count |
|---|---:|
| Plan sessions since 2026-11-24 | 131 |
| …with no usable minutes (the athlete's median is used) | 16 (12%); 3, 2, 6, 5 in the four weeks since, so it is ongoing |
| Athletes with at least one such session / more than half of theirs / one with all of theirs | 10 of 23 / 2 / 1 |
| Library sessions, with no duration | 11, 0 |
| Activity rows | 46 |
| Athletes with anything captured since the start | 23 (20 for 7+ days, 14 for 21+ days) |
| Athlete-days with a programme and a Library session / two identical activities | 4 / 1 |
| Captured athletes whose `career_weeks()` is empty | 0 |
| Captured athletes with more than one cycle / whose cycles start on more than one weekday | 15 / 13 |

- **Weekdays do change between cycles** (13 of the 15 athletes with two or more cycles), so cycle-by-cycle weeks were necessary, not a precaution.
- **Double counting is negligible** (5 athlete-days).
- **Missing minutes is the one material accuracy concern.** A programme session's minutes come only from the in-app session timer (`program.html`, `hasDur`); with no timer started, or a stale one, the session has no duration, and Exercise uses the athlete's median of the last 120 days (60 if none). For the athletes who rarely use the timer, their Exercise (and so their records) is an estimate, and because the median moves a past day's Exercise can drift slightly without anything being logged. The card has always worked this way; records inherit it.
