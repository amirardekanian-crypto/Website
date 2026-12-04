## 🚪 The course's start page, the safety gate and the hold (course move, step 4, 2026-12-04)

Rows START-01 to START-07 of course/parity.json. Amir picked direction A, "One question". **Dormant for a programme without `start.safety`**: no gate,
no Settings door, no cover row, no label change, a `#start` link opens nothing (`courseEdition()` is the one guard).

- **Content**: `start` on the programme (SCHEMA.md), every text with its `_fa` twin; `DATA.start` is what `faTwins()` has already turned to Farsi on a Farsi phone.
- **The answer** is the athlete's own key `<id>_safety` = `{ answer: 'none'|'yes', at, clearedAt?, parent?: { name, at } }`, synced like every `<id>_` key. The coach's
  preview keeps it in memory (`safetyLoad.mem`) and writes nothing; the demo keeps it on the phone. `safetyState()` is `open`, `hold` (yes, not cleared) or `ok`.
- **The gate** (`openSafetyGate()`): green top, items as a white card, *Is any of these true for you?*, None / Yes. `openDayView()` asks `startGate()` first, so a day
  row, Next up, Guided and a deep link all meet it; a day already under way (`activeDayId()`) is never stopped. Back closes it; sessions stay shut until answered.
  Home's Next up reads *Read safety first* / *See a doctor first* (`courseGoWord()`), the old words otherwise.
- **The hold** (`openHoldSheet()`): clay top, the items, the doctor question, *My doctor said: no limits* (two taps, `armedTap()`) sets `clearedAt`, *Change my answer*
  goes back to the gate. Library and lessons stay open.
- **The parent card** (`openParentCard()`): under-16 version only (`planVersionOf()`), after None and again after a later switch to u16 while `parent` is missing; a name
  and a tick enable *Confirm and save*. `courseCoverHTML()` puts *An adult is with you, start to finish.* and the red-flags row on every course session's cover.
- **The start page** (`openStartPage(part)`): cover, first intro paragraph, *Before you start* (Safety with its *Answered · date* pill, Who it's for, Under 16 in clay
  when it is yours), *How it works* (numbered), the rest of the intro, one button to Next up's day (`startGoHTML()`: *Start week N* / *Carry on: week N* on a weekly course).
  Doors: Settings → Your course (`courseDoorHTML()`), the in-app guide's *Your course* card, the day cover's row (*If something feels wrong*, part `flags`), `#start`,
  `#start/safety`, `#start/whofor`, `#start/u16`, `#start/howto` (`goToStartSoon()`, `initCrewDeepLink()`).
- Look: the CSS block *COURSE START PAGE*; the hero title is `.cs-name`, not `.ax-name` (the Farsi layer leaves `.ax-name` as typed). Farsi: `scripts/i18n/fa/37-course-step4.json`.
- Checks: `scripts/headless/course-parity-step4.js` (`start-cover`, `start-page`, `start-safety`, `start-whofor`, `start-u16`, `start-howto`, `start-deeplinks`, `start-fa`, `start-dormant`).
