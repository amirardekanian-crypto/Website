## 🧩 Every other screen in the Centre Court look (2026-10-13, continuing)

Amir: *"continue until everything has a consistent design"*. One screen at a time, each its own block in the sheet named
`… IN THE CENTRE COURT LOOK (2026-10-13)`, each with its own headless suite, and the parts are always Centre Court's (a tab
screen's header as Progress's; ONE green thing per screen; paper rows with hairlines; the door row; the P24 numeral; his
signature for his voice). The plan and its order are in the audit artifact *Quiet Frame* (v2/v3).

- **Coach** (`renderNotes()`, `coachContactHtml()`; `scripts/headless/coach-tab.js`, 102 checks): the header `● YOUR COACH` ·
  **Coach Amir** · *Strength & conditioning coach*; the WhatsApp panel is the screen's one green thing (`a.coach-panel`, ONE link,
  the same `coachWhatsAppUrl()` and pre-filled message, his photo graded into the green, the eyebrow *Questions, swaps, anything
  that hurts*, **Message me on WhatsApp**, *Form videos welcome. I answer there, not in the app.*, the light-ring **Open WhatsApp**
  as a span inside the link, his signature at the foot; his photo shows once, so no small avatar by the signature); the number
  as selectable mono text (`COACH_WHATSAPP_SHOWN`); **Notes from Amir** as fold rows (`button.cn-row`, `toggleCoachNote()`, one
  open at a time, `aria-expanded`); **How the app works** as one door row. The hero, the coloured icon tiles, *Tap to read* and
  the section labels are gone.

- **Progress → Results, a scoreboard** (Amir, 2026-12-11: *"i like your proposal start building"*, on the board *Results: scoreboard and tools
  mockup*, https://claude.ai/artifact/DAtr7ueDHDgh836VmTEntg; the CSS blocks `SINCE DAY ONE`, `This cycle`, `Getting stronger` and `YOUR TOOLS`).
  Every section has a title in the Your road style (`.pg-h`, 22 px, 800, ink). Top to bottom, under the switch:
  - **Day one's line** before the first finished session, as before (`paintDayOne()`).
  - **Since day one** (`scoreboardHTML()`, `#sb-wrap`): the four all-time numbers that left Progress on 2026-12-10, in one card two to a row:
    *weeks in a row*, *sessions with Amir* (from day one, never the cycle's; *sessions* in the course edition), *personal records*, *comebacks*.
    Without the career profile, or with one older than this phone's records list (`prProfileFresh()`), *personal records* is the phone's own count, `recordCount()` (`recordEvents()`, the server's personal_best rule
    to the letter since records Phase 0, 2026-12-13; it counted every stored entry before, so a first number read 1 offline and 0 online).
    Each has a bar in a kind's colour (habits, power, strength, conditioning) and a line to its next mark from `careerMarks()`'s ladders
    (*8 more to 50 sessions*; *Every mark reached* at the top), and that mark's emblem as a ghost in the corner (`AAEmblem.mark(…, {won: false})`,
    in colour once the top mark is won). The numbers are the career's (`careerMarkCells()`); with no profile the phone's (`holdState()`,
    `progSessionTotal()`, `recordCount()`) and no comebacks, so three numbers, the last across the row. A number opens the cabinet when there is one.
    Nothing before the first finished session.
    *Since 2026-12-14* it is the career's count with any profile on the phone (`prCountNow()`, `docs/record/HONEST-COMPARE-RELEASE.md`).
  - **Last cycle's line** (`cycLastHTML()`, `#cylast-wrap`): in a new cycle's first days, until it has a finished session, one card with the last
    cycle's picture, *Last cycle* and *21 sessions · Leg press 100 → 140 lb* (`roadDoneStats()`, the numbers its card on Your plan shows); a tap
    opens Your plan. Not in the first cycle, nor with nothing to count.
  - **This cycle** (`goalCardHTML()`, `cycSessionsHTML()`): *9 of 24 sessions* big over its bar and *15 to go* (nothing left past the end date), then
    the month's goal with its chip, his face, *from Amir* and its ring, under a hairline. No cycle name, no week and no goals: those are Your plan's.
    No month's goal, no line (the *Aim:* fallback went the same day). The outcome tile, the *lifts up* tile and the *new achievements* tile are gone:
    the outcomes are Your plan's checklist, the lifts are Getting stronger, the new badges are on Achievements. The Share icon keeps its corner.
  - **Getting stronger** (`liftsMovedHTML()`, `liftRowHTML()`): the three lifts that moved most this cycle (`cycleWins()`, biggest first), one row
    each: a staircase of the lift's best set session by session that never steps down (`liftSteps()`, `liftStairSvg()`), the name (English in
    Farsi), *135 → 185 lb* as one text node (its Farsi is whole: *از ۱۳۵ به ۱۸۵ پوند*), the gain as a pill, a chevron; a rep win says reps, a win
    of another shape its own words with no pill. A tap opens that lift's History (`openHistorySheet(name)`). It replaced the one-lift estimate line.
  - **Your weeks**, unchanged but for its heading, which says only *Your weeks*: the weeks in a row are said once, on Since day one (Amir,
    2026-12-11: *"Drop the heading one"*; `paintWeeksRun()` and `#fw-run` are gone).
  - **Your tools** (`toolHTML()`, `#body-card.tw-list`): Amir's *shop window*. Each tool is one button: a head (the kind's icon in its tint, the
    name, one count, a chevron) over a window in the kind's tint that previews the page. **Body weight** (recovery): the newest reading big, *Average
    down 1.8 kg in 3 months* (`wtTrendText()`, the page's own sentence, its range named; *on your average* until 2026-12-12), the last 12 readings as a line with the newest ringed, the first and the newest
    day under it. **Personal records** (strength): the three lifts put on the record last as medals, the bests' shield with the number and its
    measure, the name and the day, *New* (orange, `--look`) on a personal record in the last 7 days (`ceilFresh()`: a number filed from a session that beat the lift's
    earlier ones and that the count counts; never a baseline or a max typed in); the head says *N lifts tracked*, the label *Your newest numbers*. **Achievements** (power): the level's medal (`cabMedal()`), *Level N*, its bar and *Next: level 13* (no XP figure on Results, as since 2026-10-19), then the three emblems won last
    as the cabinet draws them, *New* on one not seen; the head says *N of M* and *N new*. **Height** (habits, under 18) beside Body weight. A new tool
    is one more `toolHTML()` call. The best lift's medal counts up from the number last shown to a new best, as the old Records row did
    (Amir, 2026-12-11: *"yes it was nice"*; `ceilingSeen()`, `ceilingCountUp()`, only while Progress is on show).

- **Progress → Your plan, redrawn** (Amir, 2026-12-11: *"go live with these"*, on the board *Your plan: roadmap redesign mockup*; it replaces
  stage 4's road of 2026-12-08, the small map of faces over one card per stop in a sideways deck with Open, which had replaced the 2026-10-13 paper
  rows; `paintRoad()`, `planNowHTML()`, `planNoteHTML()`, `roadDoorHTML()`, `roadItemHTML()`, `roadDates()`, `roadDoneStats()`, `roadArchives()`,
  `planBuildsHTML()`; the CSS block `PROGRESS → YOUR PLAN`; `scripts/headless/progress-road.js`, 70 checks). Top to bottom, under the switch:
  - **The current cycle's card** (`#yp-now`): its picture, 176 px, the face kept in view (`cycleFacePos()`), a bottom scrim, and on it the chip
    *Now · cycle 2 of 5* in the strength fill (*Done · cycle 2 of 5* past the end date), the name (Barlow 800, white) and the tagline. Under it
    *Week 3* big with *of 5* beside it (a baseline cycle has no *of*), at the end side *20 days left* (*1 day left*, *Last day*) and *ends 31 Dec*,
    then the segmented week bar (`roadBar()`; a weekly programme's week tiles in its place, each a door to its week sheet). Before the start date
    the big line is *Starts Mon 15 Dec* with its weeks and end date and an empty bar; past the end it is *Cycle complete* (*Roadmap complete* on the
    last) with *ended 21 Jan* and a full bar, and the Share icon in the picture's corner when there is something to share. With no dates, only its
    length when the plan says one. Then **By the end of this cycle**: the first three of `message.outcomes`, one a row. A circle is ticked (strength
    fill) only when Amir marked it reached, muted with no words when he marked it not reached, and empty while unjudged: no *Not yet* (a screen reader
    hears *Reached* / *Not reached*). More than three: **N more goals** opens the rest in place (*Show fewer*; the choice holds for the visit).
    **A goal with evidence** (2026-12-14, docs/progress-goals-brief.md; `ypGoalHTML()`): when the current cycle's `message.outcome_goals[k]`
    (SCHEMA.md) is set, its row has no circle and shows what `assets/js/goals-core.js` measures, the copy coach.html reads too: a **plan** goal its
    week segments (done with a tick, this week tinted, to come grey; a past short week plain, never red) and *N of M this week* or *N of 5 weeks*; a
    **lift** goal each named exercise's starting weight (*Starting weights*, or *Not logged yet*) and, once there is a comparable set, *60 → 65 kg*
    *+5 kg* with a small bar (the start light, the gain in strength ink; only for a fair comparison that went up) and **See sets**; the goal's week segments are `.yp-gw`, never the header's `.yp-wk`; a **coach** goal *Amir will review this one*. Only a logged set's own exId counts; a lift with only name-only sets reads *Amir will review this one*, not *Not logged yet*. Amir's tick alone shows
    **Confirmed by Amir**. A goal's `note` (a card's tag) is one *Amir's note* row under it that opens the Coach note sheet (`openCoachCard()`); a tag
    on no card or on two draws no row. Without the field, or without the helper, the row is the plain line above. `scripts/headless/cycle-goals.js`. Then
    **Builds**: the cycle's top qualities as chips with their marks (`QUAL_ICON`), from the Quality Map's own rule run over every plan day at once
    (`qualityMix()` on the days' blocks together: the same 70% tagging gate and cut), each opening its quality's page; no row when under the gate.
    The roadmap's `focuses` (*What it trains*) are no longer shown on Your plan.
  - **Amir's note card** (`.yp-note`, `--voice`): his face, *Amir* and *Why this cycle*, the first two sentences of `message.paragraphs[0]`
    (`firstSentence()` twice) in quotes (« » in Farsi), and **Read all of it**, which opens the whole note in its sheet (`openStopNote()`). No
    message, no card.
  - **Why your plan looks like this** · *N reasons, one per exercise* (`roadDoorHTML()`, `.yp-why`): the Why page, only when a reason exists.
  - **Your road** (`.yp-road`): one item per cycle in `cycles` order, joined by one line on the start side (the right in Farsi): solid in the
    strength colour up to the current node, dashed after it (`top-on` / `bot-on` on each item). A **done** cycle is a big picture card (160 px,
    full colour, a ticked node): *Done · cycle 1*, its name, *5 weeks · 21 sessions* from the history the phone holds (its dates, else the day after
    the cycle before it to the day before the next began; the first cycle starts with the first session; what cannot be counted is left out), a
    **Biggest jump** box when `cycleWins()` names one honestly (a weight in one measure, *Back Squat 60 → 80 kg*, or reps, *8 → 12 reps*),
    *3 of 4 reached* only once Amir judged every outcome, and two buttons: **Amir's note** (when it has one) and **What you trained** (its archive,
    from `programHistory` by the cycle it names, `pastCycle()`). The **current** cycle is a compact dark bar: a face thumbnail, *You are here*,
    *Load & Build · week 3 of 5* (*starts 15 Dec* before it, *complete* past it). The **next** cycle is a big picture in colour, *Next · from 22 Jan*
    (*Next · waiting for Amir* when its own start date has passed), its name, its teaser's one line (`teaser.subtitle`; in Farsi only its
    `subtitle_fa`, no line without one) and **Amir's note** when the teaser has paragraphs. **Later** cycles are the picture in greyscale (never
    blurred), a lock chip *From 5 Mar*, the name. Then the **finish line** and the last cycle's end date. A cycle with no `startDate` is dated from the
    day after the cycle before it ends, for its `lengthWeeks` (SCHEMA.md), else the length its `weeks` text gives ("Weeks 11–16" is 6); a gap leaves
    the rest undated, and a cycle still to come is never dated in the past. The `weeks` text itself is never shown. Two pictures of one family in a
    row: the second is mirrored. Words sit on these pictures (the chip, the name) on Amir's word for this board.
  - **Past cycles** no longer has a row at the top: each done cycle opens its own archive. A past cycle that names no finished cycle of this road (an
    earlier roadmap's) keeps a row under it, **Earlier cycles** (`paintCyclesRow()`, `#cycles-row`), which opens the sheet of every past cycle.
  - Gone with stage 4's road: the sideways deck and its dots, the small map, Open/Close, the *Built on … → next …* line, the tagline repeated under
    a teaser, the blurred pictures, *Not yet* and *Not judged yet*, the outcome proof lines (*Back Squat +7.5 kg*). The Inbox's *see your plan*
    (`inboxShowPlan()`) lights the current cycle's card.
  - **Home between cycles** draws the next cycle as the same Up next row (`.bt-next`, its body ids `bt-road-body-N`).
  - **The archive** (`#screen-archive`): a cover with the archived cycle's art (`archiveCycleOf()`), ← as the 44 px glass button
    (Back to Progress), *● COMPLETED · CYCLE 1*, the name and its weeks; each day as a green section title and its exercises as
    read-only paper rows (outlined numeral, name, the line of numbers); the empty state as one sentence.

- **Guided and the rest timer** (`renderStep()`, `paintStepAbout()`, `paintTimerNext()`, the timer overlay; `scripts/headless/guided-rest.js`,
  156 checks):
  - **Guided's top bar is the slim bar's green**, safe-area aware: one eyebrow line *● EXERCISE 3 OF 7 · SET 2 OF 4*
    (`#step-eyebrow` and `#step-pill` keep their elements; under 390 px the set goes on a second line), the exercise's name in capitals,
    **the card's own ⓘ** at the right end of the name row (`#step-about` clicks the card's `.ex-about`, so it opens the same About sheet
    over Guided; a Because is the clay disc), and ? and ✕ as the cover's 44 px glass buttons. The week's limits row (`#step-week`) sits
    under it on a darker green, its numbers clay-on-green. The body's own name is hidden inside Guided only.
  - **The footer** is one row on the paper under a hairline: ‹ Prev (outlined, NOT drawn on step 1), the primary green Done · Start Rest ✓
    (Finish session ✓ on the last set), Next → outlined. Labels unchanged; `--fs-body` under 400 px.
  - **The rest timer is a green band, then the paper**: the sound as an icon toggle top left (`aria-pressed`, the same
    `toggleRestSound()` and `rest_sound`), ✕ top right (`closeTimer()`: it closes in the list and skips in Guided, as the old bottom button
    did; that button is gone, and Skip → stays on the band in Guided), *● REST · BARBELL BACK SQUAT*, the ring (mint progress, white
    digits), Pause/Start the biggest button, +15s and Reset outlined. In Guided the log of the set just done sits on the paper under the
    band in the day's set-table look (48 px RPE keys, over clay, under steel), the limits line under the keys, and **Next: Barbell Back
    Squat · set 3 of 4** under it (`paintTimerNext()` from `STEP.seq`; *last set* / *last round* on the final step). The ring shrinks at the
    same 720 / 620 px heights and the screen scrolls rather than squash. Timing, sound, the wake lock, the keys and Back are unchanged.
  - **The demo banner never covers a full-screen layer** (D9): `--demo-h` is the banner's measured height (a ResizeObserver), and the timer
    and Guided offset by it (the banner is 54 px at 320 px with fallback fonts, so a fixed 44 px covered the band).
  - program.html's fonts are this site's files since 2026-10-13 and AA Proof's strip's since 2026-10-17, so every check draws the
    real faces; `scripts/headless/lib.js`'s `context()` still takes `{ fonts: true }` (Google Fonts let through), which no app needs now.

- **The tool pages** (Amir, 2026-12-11: *"start building with your own recommendation"*, on the board *Results tools: their own pages, mockup*,
  https://claude.ai/artifact/F1iDESsZaGHM3Qt8Hp7EoZ, with its kept, moved and dropped list per page; the CSS block `THE TOOL PAGES`). Body weight,
  Personal records (its list and a lift) and Achievements open as their card on Results at full size: `tpCardHTML()` draws the card's head (the
  kind's icon, the name as the page's h1, one count) over its window in the kind's tint, grown, and `tpOn()` puts `.tp-on` on the screen, which
  hides the old cover (eyebrow, title, scoreboard, line). Log a max's picker and form (`ceilHeadPlain()`) take it off and keep that cover. Each
  screen's fade is its tool's kind (recovery, strength, power).
  - **Body weight**: the window is the newest reading at display size, *Last weighed 9 Dec*, the trend in one sentence (`wtTrendText()`, also the
    card's: *Average down 1.8 kg in 3 months*, *Same average as a month ago*, or *since 17 Sep* when fewer than two readings fall in the range), the
    range as one pill of three, and the line (`wtChartHtml()`: the 7-day average with the fill under it, a dot per reading, the newest ringed, the
    first and last day, no axes) with its one-line legend. **The range opens on 3 months** (`_wtRange = 90`, it was 30), so the page opens on the
    readings the card draws. Under the card: Today's weight and Weigh in, then **Strength for your size** (`wtSizeHtml()`: the best lift's estimate
    over this body weight, a door to Personal records; nothing without a kg or lb estimate), Every reading, the water note and Delete all.
  - **Personal records**: the plates picture (`tpPicHTML()`, `assets/art/moments/pr-1-v1.webp` cut to 2:1 by CSS, nothing on it, ← on it), the
    retest when one is due, then the card: the best lift as the big medal (`ceilShieldHTML()`) with *Your best lift*, its name, the ratio as a pill
    and one line, then the two counts side by side (`.tp-counts`: *N lifts tracked*, *N personal records*, the career's number when the profile
    is in and has this phone's list, `prCountNow()` / `prProfileFresh()`, else the phone's own), *Every lift, newest first*: a medal per lift (number and measure, the name, the day, the change as a pill, *Baseline* or
    *No change yet*), each a button to its page, the caption that was the intro and a second one: *Your first result sets the baseline. Beat your
    previous best in training to earn a personal record.* The words are records Phase 0's (2026-12-13, `docs/record/RECORDS-PHASES.md`). *New* on a medal is `ceilFresh()`, one rule with the card on Results.
    Under the card: Add your body weight (no body weight), Log a max, Your other lifts, Assisted lifts, How a record is found. The rows, their
    sparklines (`ceilSpark()`) and *Tap any lift…* are gone. The empty page is as before, with its own cover.
  - **A lift** (a medal opens it, not History: History cannot delete an entry or share a record): the lift's name as the h1 (English in Farsi),
    *3 estimates*, the window's big medal, *+20 kg since your baseline* (*Your baseline* alone), *Estimated from your sets on 8 Dec* (or *Tested max on*,
    *Entered by you on*), and under each entry's set (Every entry) a pill, *Baseline* or *Personal record* (`ceilEntryKind()`; a later max typed in
    or tested has none, and neither has a renamed lift's first automatic number, which the server does not count yet), then where it came from
    (*Tested max*, *Estimated from your sets* and its grade, *Entered by you*), the line of every
    estimate in the card's look, and the New best or Retest beaten band in the window with **Share it**, the page's one black button. Then **Your
    history** (moved up from the foot), Every entry, Log a max and the note.
  - **Achievements**: see *The cabinet* (`56-the-cabinet.md`): its cover is the card's window.
- **Personal Records and Body weight** (`paintCover()`, `ceilBoardHtml()`, `renderCeiling()`, `renderCeilingLift()`, `paintCeilingForm()`,
  `renderWeightScreen()`; `scripts/headless/records-weight.js`, 122 checks):
  - **A cover on every screen** (← as the 44 px glass button, a mint-dot eyebrow, the title in capitals) with a **scoreboard**: Records
    shows the best lift (*104 · KG BACK SQUAT*), the ratio (*1.30× · YOUR OWN BODY WEIGHT*, only with a body weight) and the lift count,
    with the old hero's sentence under it; a lift's page its latest estimate, the change since the first and the entries; Body weight
    the last reading, the change over the range (*−0.8 kg · DOWN OVER THE RANGE*) and the readings, with the average-to-average sentence.
    The green hero cards are gone. A **New best** is the cover's green foot (`--foot`), so the screen keeps one green thing.
  - **Paper rows** for lifts, entries, readings and Log a max's picker; **Log a max** (*Tested one in the gym? Add it here.*) and *Add your body weight* as
    door rows; **Due for a retest** as the day's banner (a 4 px clay stripe, *Test 5RM* as the green text link); **How this works** one
    fold, closed on every screen (it was open on the empty one); the empty state's four steps numbered 01–04.
  - **Log a max**: the picker is three sections of paper rows (2026-10-20, Amir: *"6 month later i may want to have a look, add my own
    records and check them"*) — **This cycle**, **Lifts you've done before** and **Any other lift**, the last a search over the Spine in the
    Exercises pane's own box (`.xl-search`), offering only approved entries that `recordsItself()` accepts. Every row carries its index
    into ONE array (`ceilingPicks()`), so a row can never open the wrong lift. Then the form: the set table's boxes (white, `--field`),
    the day's 48 px RPE keys, the estimate and its grade as a two-track scoreboard, Save as the primary green.
  - **Charts green**: the line and every dot (the dots were clay; clay is "look here" only), grey axes; a sparkline is clay only for a
    real fall. **The range chips** have their own class, `.wt-chip` with `aria-pressed` (defect D6: a second global `.chip` rule had
    restyled them). Every ✕ is a 44 px target (it was 26). *Delete all my weight history* is quiet clay text, two taps as before.
  - Every write is the same (`<id>_1rm`, the tombstones, `<id>_hab_wt`, one reading a day), checked field by field.

- **The Library** (`goLibrary()`, `setLibPane()`, `renderSessionsWorld()`, `renderBefore()` / `toggleBefore()`, `renderExerciseLibrary()`;
  `scripts/headless/library.js`, 140 checks; Amir, 2026-10-13: *"Remove the doors"*, *"Fold after first view"*):
  - **No doors page.** The tab opens straight to a pane under the header (*● TRAIN IT, LEARN IT, KNOW IT* · **LIBRARY**): one switch,
    Sessions · Playbook · Exercises (`#lib-switch`, `role=tablist`, each tab with its count in mono under the word; arrow keys, Home and
    End move along it). The counts are bare numbers, blank (never 0) after a failed load. **The last pane used opens next time**
    (`lib_pane` in localStorage: no athlete prefix, never synced, a value that is not a pane is ignored), else Sessions.
    `enterWorld()` / `exitWorld()` and the doors are gone: a pane is a tab root, so it has no ← and Back goes Home.
  - **A session or article returns to its pane at the same scroll** (`_libScrollY`) by its ← or the phone's Back. A suggested
    session's ← still goes back to where it was offered (LIB-01).
  - **Sessions**: each shelf band is a short cover (its picture graded into green, *● 01 · TRAIN*, the shelf in capitals, **All N ›** as
    the light-ring pill; the band is still the button). Sessions are paper rows with a mono line (*50 MIN · BARBELL · ✓ SESSION*).
  - **Playbook**: the latest read is the cover (*● LATEST · TRAINING*, *5 MIN READ*); each category with reads is a green section title
    with its count, then paper rows; an empty category is not drawn. No clay.
  - **Exercises**: the search box in the set table's input look, one pill style for the chips (the chosen one green), paper rows with a
    green mono *IN YOUR PLAN*.
  - **A Library session**: a cover with its shelf's picture and the 44 px glass ←, the focus tag as the eyebrow, the name, *50 MIN ·
    BARBELL*. **Before you start** is the day's banner (white row, 4 px clay stripe) in its own section, never inside the Why fold:
    **open the first time each session is opened, folded after that**, a tap opens it (`ws_before_seen` = `{"<id>": 1}`: no athlete
    prefix, never synced; with storage blocked it is open every time, the safe way round). The words are unchanged. **Why this session**
    is a fold row; **Mark as done** the one primary green button, behaviour unchanged.
  - **An article**: the same cover; a callout takes the Coach's-note pull-quote look; an embedded session is a door row. The reading
    layout's heading bar, drop cap, ball bullets and caption mark are green since 2026-10-13 (they were clay; clay is "look here").

- **Sign in, the Welcome, Loading and the error screen** (`showSignIn()`, `maybeWelcome()`, `#loading`, `showError()`;
  `scripts/headless/entry-screens.js`, 121 checks; one block at the very end of the sheet):
  - **Sign in** keeps Amir's "Baseline" (2026-09-12): the court photo over a hero that paints as `--hero` before the photo, the scrim a
    mask of `--hero-end`, the eyebrow *● AA PERFORMANCE* in the mint-dot recipe, *COACH* clay on green (`--clay-on-green`, the brand line).
    The sheet is `--paper` with the app sheet's 16 px top corners; the labels Space Mono in `--grey`; the fields the set table's boxes (white
    `--row`, `--field` edge, 16 px text, 48 px, 10 px corners, green focus); a failed sign-in is the day's banner (4 px clay stripe, ink text).
    Every colour is a token now (`--court`, which only this screen read, is gone).
  - **The Welcome** is a cover (the picture graded into `--hero` as the archive's is, *● YOU'RE IN*, *WELCOME, ALEX.*, ✕ as the 44 px glass
    button), its two lines on the paper **signed** (`WN_SIG` and his photo), **Open Day 1** the primary button and *Look around first* quiet
    green-ink text; both on screen at 320 × 568. On a wide window it sits in the app's 520 px column.
  - **Loading** is the mark (52 px), a 32 px ring and *LOADING YOUR PLAN* (it read "Loading Program"); with reduced motion the ring turns
    slowly and never stops.
  - **The error screen** keeps its clay icon (an error is "look here"), the title and message in ink, `.error-btn` in the one primary list and
    `.error-btn.ghost` outlined, both 48 px. No `--yellow` left in it.

- **The sheets and the notices** (`sheetWrap()`, `paintSheetBack()`, `openAccount()`, `openHelp()`, `openHistorySheet()`, `openWhyPlan()`,
  `openQualitySheet()`, `openReadiness()`, `paintPlanOffline()`, `aaToast()`, `showInstallOffer()`; `scripts/headless/sheets-notices.js`,
  508 checks; one block before CENTRE COURT):
  - **One sticky top row on every sheet** (`.sheet-bar`, 56 px): the handle, **‹ Back** on the left only when a page is behind, **Close** on
    the right (44 px, green ink; white on the About sheet's green, where the row turns solid green once the page scrolls under it). It is
    drawn once, by `paintSheetBack()` for the sheet and in the markup for the readiness check (whose Close cancels it). The six grey Close
    buttons at the foot are gone; *Skip for today* stays (it is an answer). A fresh open starts at the top. The dim covers the whole
    window at every width; from 560 px the sheet is a centred dialog with the same row and no handle.
  - **The pages in Centre Court's parts**: Account (the name as the title, Theme as the Library's switch, Install, How the app works and
    Privacy as door rows, Sign out quiet clay text, still two taps); Help (fold rows with a 22 px green line icon, the asked card open
    under the row); History (the eyebrow, the chart green on the paper, the sessions as paper rows, *Open in Personal Records* as a door
    row); Why and a Quality (green section titles, paper rows with ›); the readiness check (green section titles, the day's keys, *N of 5
    answered* in grey until Begin turns primary).
  - **The banner** is the day's lower-day recipe for every state that lasts on Home: the offline line (grey stripe, *OFFLINE*), *Your plan
    was updated* (clay stripe, *UPDATE*, Refresh as the link), the filed-day card (clay stripe, *SAVED FOR YOU*, OK as the link).
  - **The note box** (`aaToast()`) is a green cover box (`--hero`, white words, the light-ring button, 16 px corners) in the middle of the
    screen, **above the sheets** (z 215; it was 71, under them: D9), still under the video pop-up. `opts.kicker` adds a mint-dot eyebrow:
    *How to log*, *No weight*, *Session clock* on its three notes (2026-10-13). Its place, one-at-a-time rule and timings are unchanged.
  - **The install offer** is a white bottom card styled in program.html only (shared.js serves the public site): the app icon, the words as
    before, **Install** primary green, *Not now* quiet text (`showInstallOffer()` relabels shared.js's Dismiss).

- **The sweep** (2026-10-13, after every screen above): the athlete-facing copy in program.html is COM-3 clean (no em dash and no
  semicolon in the guide, Records, Body weight or the demo banner; Guided's button reads **Done · Start Rest ✓**, and its tests and the
  guide moved with it). An em dash is left only where the athlete never reads it as prose: the report email and `readinessPlanLine()`
  (coach.html parses that line), the coach preview bar, the page title, and `—` as an empty value in a scoreboard. 42 lines of style
  for classes nothing draws went (Night Court's card parts, the old Coach header, the old card's chips, rest and action rows, the timer
  presets, the old weight input, `--court`). After it (aap-v137): the one primary button wears `--btn` (lighter in dark mode), the
  article reader is green, the note box's three notes carry labels, and the Your numbers rows' sparkline ends on a green dot (it was clay).

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
