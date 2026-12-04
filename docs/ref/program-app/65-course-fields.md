## 🎒 The course's fields (course move, step 3, 2026-12-03): versions, place and minutes, extras, a choice of lift, named rounds, the warm-up's clock

Eight things the Farsi course does that program.html did not (course/parity.json rows START-08, PLAN-04, PLAN-05, SESS-01, SESS-05, SESS-08, SESS-09,
STEP-03). Every one is a field a programme may carry (SCHEMA.md has each), and **every one is dormant for a programme without it**: no field, no new path,
the old line byte for byte. Amir picked direction A of every look ("go with your picks", board claude.ai/artifact/XcZi1ponGH7WPk8Ni6qHwJ), and the warm-up's
clock only when its minutes are written.

### Versions (START-08)

- `versions: ["adult", "u16"]` on the programme, `athlete.version` the athlete's own, `versions` on a day or a block exercise. `planVersionOf()` gives the
  athlete's version or null; `resolveWeek()` keeps only what holds it (and `adoptPlan()` resolves when the programme has versions even if it is not weekly).
  Twins: `resolveWeekC()` / `planVersionOfC()` in coach.html (`check_twins.js` §13), `resolve_version()` in `scripts/check_program.py`, which checks every
  version as its own plan (`[version u16]` on its lines).
- Settings → **Your version** (`versionDoorHTML()`, `openVersionSheet()`): the two choices, *If you switch* with three lines (sessions change from the next one;
  logs and records stay; the week and the tests stay), and ONE button that takes two taps (`armedTap()`). Never mid-session (`sessionUnderway()` /
  `activeDayId()`): a line says so instead of the button. The coach's preview changes nothing. `setMyVersion()` calls `set_my_version()` (stage133: only a
  version the programme names), updates the phone's copy, then the app opens again on the new plan. The demo keeps `aa_demo_version` on the phone.
- The choice before the journey is the start page (step 4).

### Place, minutes and the cover (PLAN-04, SESS-01)

- `day.place` (`gym`, `court`, `home`) and `day.minutes`: `dayMetaHTML()` writes the day's line in parts (*Court · 60 min · 6 exercises*) inside `.d-meta`;
  CSS draws the separator, the Persian comma in Farsi. `dayArtSrc()` picks `assets/tps/<place>-room.webp` ahead of `art`. No field: `''`, the old line.

### Extras, if you want (PLAN-05)

- `homeDaysHTML()`: when the week's optional days say who they are for (`forWhom`) or the cycle has an `addonGuide`, they go after the plan days under
  *Extras, if you want*, the guide under it, each numeral a `+` (`extrasOn()`, `addonGuideOf()`). Otherwise the optional days stay among the rows, as before.

### Each leg, each arm (SESS-05)

- `rx.side` may be `"leg"` or `"arm"`. `rxOf()` (program.html and `assets/js/chips.js`, twins) keeps `dose.side` a boolean and adds `dose.per`; `doseText()`
  says *each leg* / *each arm*. Farsi in `scripts/i18n/fa/36-course-step3.json`. `scripts/check_rx.js` holds the shape.

### A choice of lift (SESS-08)

- `ex.alt = { name, exId }`. `applyAltPicks()` (in `adoptPlan()`) gives each such card a non-enumerable `_altKey` (`"<day id>|<written name>"`) and, where the
  athlete picked the other (`<id>_altpick`, synced), swaps name and exId and puts the written lift in `alt`. So the set log, last time, records and the Spine
  follow the lift done, with no other change anywhere.
- The card: `altLineHTML()` (*or X*, closed only), `altSegHTML()` (the switch, the written lift first) at the top of `.ex-detail`. `pickAlt()` saves, leaves a
  `sessionStorage` note and reloads; `altReopen()` (after boot) opens the day and the card again. A logged set (`loadSetLog()`) replaces the switch with
  *Logged as X*.
- coach.html `compareDay()`: a written row with nothing logged under its name takes the log of its `alt`, named *Alt (for Written)*.

### Named rounds (SESS-09)

- `rx.roundName` on a circuit: `game`, `rally`, `point`, `lap` (`ROUND_NAMES`, twin in the checker). `roundNameOf()`, `roundWord()`, `cardRoundName()`
  (`data-round-name` on the card) replace *round* in the numbers, the rest line, the ticks, the effort rows, Guided's pill and Next line, and the week sheet.

### The warm-up's clock (STEP-03)

- `block.minutes` (or minutes in the title, `warmMinOf()`): `buildStepSeq()` keeps it on the warm-up's group step, and `renderGroupStep()` draws `.wc` above
  the list: a ring, m:ss, *N minutes, in order*, one button (`warmClockTap()`: Start N min, Pause, Resume, Again). It counts from an end time
  (`warmClockLeft()`), repaints every 250 ms and on coming back to the screen, and calls `restAlert()` at 0. Moving to a set or closing Guided stops it
  (`warmClockStop()`). It ticks nothing.

### Checks

`scripts/headless/course-parity-step3.js` (the 8 rows, one browser, a made-up course programme; merged into `course-parity.js`), `scripts/test_check_program.py`,
`scripts/check_twins.js` §13, `scripts/check_rx.js`.
