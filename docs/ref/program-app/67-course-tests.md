## 🧪 The tests: the ready list, the test cards, the guide and the Yo-Yo player (course move, step 5a, 2026-12-04)

Rows PLAN-06, TEST-02, TEST-03 and TEST-06 of course/parity.json (what the results page and the baseline's third-day ask do is part 5b). Amir picked direction A,
"Test cards". **Dormant for a programme with no `tests` and no `testId`**: no ready list, no test body, no key, no new word; a `testDay` or a `testId` with no
`tests.list` is an ordinary day and an ordinary card (`testOf()` is the one guard).

- **Content**: `tests` on the programme and `testDay` on a day, `testId` on an exercise (SCHEMA.md), every text with its `_fa` twin. A test day is an ordinary
  day, so it can be a week variant (`weeks: [4]`, step 2). `adoptPlan()` runs `applyTestSets()`: a test card is a standard card of as many sets as the test has tries,
  whatever the programme wrote, so the day's count, Guided, the rest screen and Done treat it like any card.
- **The ready list** (`testGate()`, `openTestReady()`): `openDayView()` asks after `startGate()`. A `.cs-*` sheet with the conditions as tick rows, the note, the order in a
  fold, *All true, start* (on only when every row is ticked) and a quiet *Not today*. In memory only (`testGate.ok`): a second visit asks again. A day under way or finished is
  never stopped. The under-16 line shows on it.
- **The card** (`attachTestLog()`): the frame, head, chevron, ⓘ and fold are the card's own; the body is N try boxes with the unit word (*cm*, *seconds*, *metres*), the `extra`
  boxes above them, Persian digits and a decimal comma accepted (`testFold()`), then the big number by the rule (`testValueOf()`: best, avg or one) and one verdict line
  (`testVerdict()`: *+6 cm from your start (43): a real change*, *inside a normal day, keep going*, *Your start number*, and a real drop the wrong way is not praised).
  A try is done while it holds a number; a tick on an empty try asks for the number.
- **The guide** (`openTestGuide()`, behind the card's ⓘ, `paintTestAbout()`): why, caution, equipment, setup, the helper's job, the steps, tries, what to write down, mistakes, keep it
  the same, what is a real change, when, tables. Long text and tables scroll in their own box (`.tg-box`, `.tg-tw`), never off the sheet.
- **The Yo-Yo player** (`yyOpen()` from the card's *Play the beeps*; the card has `player: "yoyo-ir1"`): ported from the course app (`tennis/app/app.js`), the published Bangsbo timetable,
  full screen over everything (`#yoyoOverlay`, z 214), the big clock, level and shuttle, speed, the phase in words, a two-tap stop (`yyStopTap()`), ± one shuttle, distance and VO2max.
  Time comes from `Date.now()` against a start stamp, never a counter; only the beeps ride the audio clock (the app's own `restAudioPrime()` / `_restAC`), scheduled 1.5 s ahead. The
  screen is kept on by its own lock. Back and ✕ go through `topLayer()` (`yyBack()`): a running test asks two taps. The distance fills the card's one try the moment the test ends
  and at every ± one shuttle (`card._testSet()`).
- **What is saved**: the athlete's own `<id>_tests` = `{ "<testId>": [ { at, week, dayId, cycle, tries, extra, value, unit } ] }`, one entry per test day (typing again replaces it), synced like
  every `<id>_` key. The coach's preview keeps it in memory. `testBaseline()` is the mean of the week-0 entries (the two closest of three), else the first entry ever;
  `testBaselineGap()` says two week-0 days are too far apart (part 5b draws the ask).

### The walls: a test number never reaches anything that reads weights or reps

A try's number lives only in the set log's own `t` (and `x` for an extra box) and in `<id>_tests`. The set `w`, `n` and `r` stay empty, so every reader of them sees nothing. Every reader, checked:

| Reader | How it is kept clean |
|---|---|
| The kg box, the unit button, last time, the ghost line | a test card draws none (`paintKgCol`, `paintLastTime` return early for a `data-test-id` card) |
| Personal Records, the Ceiling and its estimates | `recordsItself()` is false for a test name; `fillRecordsFrom()` is given the log without `test` entries; the sets carry no weight anyway |
| History, `HIST`, `lastWeightOf()`, `fillRecords` from history | `histFromRows()` drops a marked entry and any entry named like a test card |
| Footprint, quality minutes | `footprintOfDay()` and `footprintOf()` skip `e.test`; the twin `footprintOfC()` in coach.html skips it too (`check_twins.js`) |
| The set-line grammar (`buildSessionData`, `parseSetLine`, `parseSetText`, coach.html's parsers) | the saved log entry is `{ test: true, reps: null, sets: [{ w: '', n: null, r: '', d }] }` and the set line carries no weight; `check_setlog.js` passes |
| Share cards, Highlight Reel | they read the records and the history above, which hold no test |
| The server's `career_kg()`, the coach's own volume readers | not changed here: a test card's sets carry no weight, so the volume is 0 |
| The session report | **no `Tests:` block**: coach.html's `parseSetLine` gives a trailing unrecognised line to the last card's gear. The numbers live in `<id>_tests` |

- Look: the CSS block *THE TESTS* (`.tl-*`, `.tg-*`, `.yy-*`); sizes are the `--fs-*` tokens, raw only at 32 px and up. Farsi: `scripts/i18n/fa/38-course-step5a.json`.
- Checks: `scripts/headless/course-parity-step5.js` (`test-day-week`, `test-guide`, `results-entry`, `yoyo-player`, `test-walls`, `test-dormant`).
