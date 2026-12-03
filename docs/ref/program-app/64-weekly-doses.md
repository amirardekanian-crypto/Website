## 🗓️ Weekly doses (course move, step 2, 2026-12-03): rx.weeks, day.weeks, cycles[n].days, and the plan of one week

The Farsi course is a weekly programme: a lift's dose changes every week, and a slot of the plan is one session in weeks 1 to 3 and another (a test) in
week 4. The athlete app and the dashboard read the plan in about 40 places, each as ONE set of days with ONE `rx` per exercise (`renderHome()` freezes it into
the DOM once, at boot). Nothing below those places was touched. The programme is turned into the plan of THIS week before anything reads it.

### The fields (SCHEMA.md → `rx.weeks`)

- **`rx.weeks`**: `{ "2": { "rpe": 7 }, "3": { "reps": 6, "rpe": 8 } }`, on an exercise, a circuit item or a circuit. Week N = the base `rx` + `weeks[N]`, else the
  base `rx`. Not cumulative.
- **`day.weeks`**: `[1, 2, 3]`, the weeks a day exists in; absent = every week. **Days may share one `id` when their weeks do not overlap**, so each id is there once in
  a week, the ids are the same in every week, and everything keyed by a day id (session history, career facts, the finish stamps, the outbox, `planDayIds()`) is unchanged.
- **`cycles[n].days`**: a cycle's own days, read only by the week sheet (step 2, part 2). The current cycle's stay in `workouts.days`, which is what the server reads.

### Where it runs

- `resolveWeek(prog, wk)` (program.html, next to `cycleWeekInfo()`) is pure: a deep copy whose `workouts.days` holds the days of week `wk`, every `rx` replaced by its
  week-`wk` rx with `weeks` removed. **A programme with none of these fields comes back as the SAME object**: every 1:1 athlete's app is exactly what it was
  (`scripts/headless/weekly-doses.js` compares Home byte for byte).
- `adoptPlan(src)` is the one door: boot calls it once, after every source of the programme (server, phone's copy, local file, demo, coach's preview) and the Farsi
  twins. It sets `DATA` (this week's plan), `DATA_SRC` (the programme whole, for the week sheet and anything that needs another week), `DATA_WEEK` and `DATA_WEEKLY`.
  `PLAN_OFFLINE.raw` and the saved plan copy are taken before it, so "Your plan was updated" still compares the server's own bytes.
- `weekNowOf(prog)` is the week of the current cycle today, clamped as `cycleWeekInfo()` clamps (week 1 with no dates, the last week after the end).
  `weekPlanOf(cycleIndex, wk)` returns the resolved days of any cycle and week (the current cycle's from `DATA_SRC.workouts.days`, another's from `cycles[n].days`, else `null`).

### The week turns while the app is open

`weekTurnCheck()` runs when the app comes back to the screen and once a minute. Only for a weekly programme (for any other nothing changes with the week), and only when no
session is under way (`sessionUnderway()`, `activeDayId()`): if the week now is not the week drawn, the app **opens again** (`location.reload()`), which reads the new week.
There was no way to repaint in place (`renderHome()` runs once, and a newer plan from the server is only ever offered as *Refresh*), so a quiet reload when idle is the whole
mechanism. A note in `sessionStorage` (`aa_week_reload`) makes a loop impossible.

### The dashboard

`resolveWeekC()` / `planDayOnC(prog, id, dayKey)` (coach.html, next to `weekNoteOnC()`) judge a session against the plan of the week it was TRAINED in: the "came in" row, the Work tab's
day card (`compareDay`, planned vs logged), the quality check (this week's plan). `planDaysC()` / `optionalDayIdsC()` count days that share an id once. The programme editor edits the
BASE `rx` and keeps `rx.weeks` and `day.weeks` (`applyRx()` copies the whole `rx`); with shared ids it picks the copy whose card at that place has that name (`dayAtC()`).

### The checker

`scripts/check_program.py`: the weekly fields have their own rules (`check_weekly_days()`), then every check runs on each week's plan (`run_weekly()`), a line true of only some weeks wearing
`[week N]`. So a week's merged rx passes every rule a base rx passes, and the weekly numbers (volume floor, day load, contacts, minutes) are counted on one week's plan, never on a
variant added to the day it replaces. `cycles[n].days` is held to the same day rules and the rx rules, per week. `scripts/check_rx.js` audits every week of a library card. A programme
with none of the fields takes the old path and its output is byte for byte what it was.

### Known edge (reported, not changed)

The server's `career_weeks()` builds a week's plan from every `workouts.days` id, so days that share an id put that id in the plan array twice. "Held" still works (every plan day
done), but every count from `cardinality(plan)` (`cycle_finished`'s planned, `get_five_weeks`' plan, `crew_page`'s per_week) is inflated. One line of SQL (distinct ids in
`career_weeks()`, a new stage file) fixes it; not done here.

### Weeks on the road, the week sheet, Home's "Week N of M" (step 2 part 2, 2026-12-03, direction A)

Amir picked "A, weeks on the road". All of it is for a weekly programme only: `DATA_WEEKLY` is the guard, so a 1:1 programme's road and Home are byte for byte what they were
(`scripts/headless/week-tiles.js` compares them with `git show HEAD:program.html`). The code is in program.html right after `weekTurnCheck()`; the CSS is the `WEEKS ON THE ROAD` block after the road's fold rules.

- **Tiles** (`weekTilesHTML(c, i, state)`, called from `roadRowHTML()`): a dated cycle's row opens on one tile per week (`cycleWeekInfo().total`; no dates, no tiles), before the aims. Done = green fill, white numeral, mint caption
  `done` (a Done cycle: every tile; the Now cycle: the weeks before this one); this week = a 2 px clay ring (clay means look here), caption `this week`; a week whose resolved days hold `"test": true` or an exercise
  (or circuit item) with a `test` flag (`exTestSpec()`) says `test` in clay (written out as `--wk-clay-ink`, because Progress remaps `--clay-ink` to green); the rest `week`. 52 px tall, 10.5 px caption, `minmax(52px, 1fr)` columns: five fit one
  row at 320 px, six at 390. A Done row used to be a plain row (no fold, a button to its archive); with tiles it folds, and its archive door (`.road-arch`, "Cycle archive") moves under the tiles.
  A week's resolved days are kept per programme (`weekDaysMemo()`, since `resolveWeek()` copies the whole programme).
- **The sheet** (`openWeekSheet(ci, wk)`, wrapped by `sheetWrap()` so Back and Close are the one grammar): the About sheet's frame (`.ax-sheet`, `.ax-hero`), eyebrow `● Week N · cycle`, the title = the week note's title else the cycle's name, Amir's
  note (`weekNoteOf()`: numeric key, then the first/last aliases; its `_fa` twin was put in place by `faTwins()`) with his signature and photo, none when the week has no note. Then a band per day of `weekPlanOf(ci, wk)` (name as written, `Optional`), a row per exercise
  (`translate="no"`), its dose line from `renderNumLine()` (`weekDoseHTML()`); a part that differs from the same exercise (same day id, same name) in week N-1 of the cycle is green (`.wk-up`, `--green-ink`, 700). Week 1 compares with nothing. Circuits list their items.
  Read-only. If `weekPlanOf()` returns null the sheet is the green top alone.
- **Home** (`paintWeekDoor()`, called by `renderHome()`): a 44 px button "Week N of M" (M = the current cycle's weeks) beside This Week's heading, or in the week note's kicker when there is a note. `#home-week-sum` is untouched.
- **Farsi**: `scripts/i18n/fa/35-weeks.json` (`week`, `test`, `Week N of M`, `N rounds`, `Cycle archive`, `What you logged`, `Play video`).
