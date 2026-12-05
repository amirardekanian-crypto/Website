## 🧪 The tests: the ready list, the test cards, the guide and the Yo-Yo player (course move, step 5a, 2026-12-04)

Rows PLAN-06, TEST-02, TEST-03 and TEST-06 of course/parity.json (the results page, Week 0 and the third day are part 5b, below). Amir picked direction A,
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
  every `<id>_` key. The coach's preview keeps it in memory. `testBaseline()` is the mean of the entries made in the baseline cycle (the two closest of three), else the first entry ever;
  `testBaselineGap()` says two of them are too far apart (part 5b draws the ask).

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

## 📒 The handbook, the tests page, My results, Week 0, height, the Ceiling's body-weight line and the card's guide link (course move, step 5b, 2026-12-04)

Rows TEST-01, TEST-03, TEST-04, TEST-05, TEST-08 and SESS-07. Amir picked direction A of "My results" (board claude.ai/artifact/9M6dULqLhtCQS7MUtmFD9R). **All of it is dormant**: the handbook
needs `start.safety` (`courseEdition()`), the pages need a `tests.list`, Week 0 needs `"baseline": true` on a cycle, Height needs the course edition and an under-18 account; a 1:1 programme's Coach tab,
Progress, Ceiling form and cards are byte for byte what they were. The code is one block above the Yo-Yo player, *THE HANDBOOK, THE TESTS PAGE ...*; its CSS follows `.tr-note`.

- **The handbook** (`courseHandbookHTML()`, `paintHandbook()`): a *Course handbook* section in the Coach tab, right under the WhatsApp panel, three door rows (`.hrow`): *Start page* (`openStartPage()`),
  *Tests* (`openTestsPage()`), *My results* (`openResultsPage()`, its second line *2 of 3 real changes from your start*, from `resultsTally()`). `goTo('notes')` repaints it.
- **The tests page** (`openTestsPage()`): *Why we test* (`tests.why`), the test day's rules as folds (the ready list and its note, *Order and rests* with `orderNote`, *The warm-up, the same every time*
  from `day.warmup`, *Two days* from `day.split`), the day's tests numbered in order, then the `optional: true` ones without a number. A row opens that test's guide (`openTestGuide()`, now wrapped by
  `sheetWrap()`, so ‹ Back returns to the page).
- **My results** (`openResultsPage()`, `testResultOf()`): one card a test: the start number (`testBaseVals()`: *average of 41 and 45, week 0*, *average of your two closest, 5.9 and 5.8, week 0*,
  *your first test, week N* when no week-0 day exists), a column for course week 4, 8, 12 and 16 (more when a day was done in another week; a dash until done), the latest verdict as *+9 · real*,
  *−0.4 · real*, *a real drop* or *a normal day*, and the summary *N of M real changes* (M = tests with a day after the start, N = those with a real change the right way). A card whose two start
  days are further apart than the test's `real` turns clay and asks for a third day within 7 days. The latest height sits under the cards. **Print this page** (`printResults()`) puts `rs-printing` on
  the body while the browser prints; `@media print` then hides every body child but `#hist-overlay`, the sheet's own bar and the buttons, and draws black on white (a printed line of first name and date shows only there).
  `testCourseWeek(e)` maps an entry to the course's week: 0 for a baseline entry, else the weeks of the earlier non-baseline cycles plus its own week.
- **Week 0** (TEST-04): a cycle may carry `"baseline": true`. `cycleWeekInfo()` (and its twin `cycleWeekOnC()` in coach.html) now also returns `base` and `n`: `n` is the number the PLAN gives the week
  (0 on a baseline cycle, else `wk`), while `wk` stays the position in the cycle (week windows, week notes and clamps count from it). `weekNowOf()` and the coach's `resolveWeekC()` callers read `n`, so
  `day.weeks: [0]` and `rx.weeks` key `"0"` work; `testWeekNow()` is 0 in that cycle, so a test day typed there is saved with `week: 0`; Home's door says *Week 0* (no *of M*); the road's tile, the week
  sheet's eyebrow, Progress's cycle card and the WhatsApp line read 0. The week notes of a baseline cycle stay keyed by position (`"1"`). `testIsBase(e)` (week 0, or its cycle is a baseline cycle) feeds
  `testBaseVals()`, `testBaseline()` and `testBaselineGap()`. **The third day**: `baselineAskTests()` lists tests whose two days are too far apart while the baseline cycle is the current one, and
  `paintBaselineAsk()` draws one quiet line under This Week on Home, *One more test day for <test>* (repainted by `goTo('home')`; gone once a third entry exists). A third test day is a third test-day
  slot in the baseline cycle's plan (its own day id: one entry is kept per day).
- **Height** (`heightOn()`, `heightRowHTML()`, `openHeightSheet()`): under 18 (`version: "u16"` or a known `athlete.age` under 18) in the course edition, a Height row follows Body weight on Progress
  (`paintWeightRow()`), monthly, in the morning; the sheet takes two or three measures (Persian digits and a decimal comma accepted), shows the average to one decimal and saves `<id>_height`
  (SCHEMA.md), one entry a day. It shows the last value and date, never a verdict, and a line from the `height` test's `guide.why` (else *It helps explain jumps and sprints.*). The sync merge
  (`mergeStoredValue()`) unions the days of both phones.
- **The Ceiling's body-weight line** (`ceilingBwHTML()`): the Log a max form (course edition only) has `#cf-bw`, *1.53 × body weight*: the estimate over the latest body weight (pounds are converted, plates
  and an unknown weight give nothing). The reps box folds Persian and Arabic digits as they are typed. The form is not changed for a 1:1 programme.
- **The guide link on a card** (`cardGuideLinkHTML()`): in the course edition an opened card with `guideTest: "<testId>"`, or the `"test": "5RM"` retest when the programme has a `strength-check` test, shows
  one link, *How this test works*. A card with a `testId` has its ⓘ and no link.
- Farsi: `scripts/i18n/fa/39-course-step5b.json`. Checks: `scripts/headless/course-parity-step5.js` (`handbook`, `tests-list`, `results-print`, `baseline-week0`, `height-record`, `ceiling-bw-ratio`, `card-test-link`).
- **Two phones**: `<id>_tests` merges entry by entry at a sync (`mergeStoredValue()`: per test, the union keyed by dayId + week, the newer `at` wins a clash, the local copy a tie), so a test day typed on one phone is never lost to the other's copy (check `tests-merge`); `<id>_height` has its own merge.
