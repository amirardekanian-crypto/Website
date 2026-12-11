## 🌡️ Today's targets — the check-in changes the DAY, never the programme (2026-09-26)

Fork 2A. Amir asked which readiness should change what; the answer is REC-2 (the rule index), and
the app applies it. The readiness sheet used to say *"This doesn't change your plan"* while the
sales pages promised a session that adapts, and 12 of 36 programmes already told athletes to ease
off in their notes.
- **Asked after Start** (Amir, 2026-12-11, the workout board 1b). The day opens on its exercises; Start stores the skip at once (as it always
  did with nothing answered), runs the clock and opens the questions in the shared sheet (`openCheckinSheet()`). Each complete answer is stored
  as it is tapped (`rdyAfter()` → `rdyCommit()`, which works out the level), so the targets change while the sheet is open; the sheet closing
  any way (Let's go, Close, a swipe, Back) runs `rdyFinish()`, which keeps three answers with no pain answer the old way. Afterwards the day
  shows the check-in folded. No Change after Start, as before. `scripts/headless/day-finish.js` step 3.
- **The level is worked out ONCE, at the check-in** (`beginSession()` → `readinessPlan()`), and
  stored in the same `<id>_readiness_<day>` object: `{ level: green|amber|red, sore: ''|half|skip,
  drop, score, base, asWritten }`. The session record carries it to the server, so coach.html, the
  email and a reload all read what the athlete was shown; nothing recomputes it later.
  `score` (S) is the mean of sleep and energy (see the 2026-12-08 note below); `base` (B) is the athlete's own mean
  S over their last 10 answered check-ins, once there are 5, from `get_my_history()`'s `ready`
  (**`supabase/stage40_history_readiness.sql`**). The old `composite` is untouched.
  The emailed report carries the verdict as a `Today: …` line (`readinessPlanLine()`), and coach.html's
  email import and Claude's Gmail import read it back into `{ level, sore, drop, asWritten, score }`
  (`parseCheckinPlan()`); `scripts/check_twins.js` fails a commit that rewords one side only.
- **`paintToday(day)` paints it; nothing is written but the check-in.** A banner under the timer
  says what changed and offers **Train as written** (`setAsWritten()`, kept as `asWritten` and sent
  with the session). On a lower day every card with an RPE shows `Effort 8 → 7 today` (one clay pill: `rdTarget()`
  takes the RPE out of the line of numbers); `data-target-today` makes the set-log and Guided
  colours compare against today's number. The pill still means a lower day only: a week note's limit
  colours the sets with no pill (`paintWeekTargets()`, below).
  Red: `redDayCore()` keeps the warm-up (`isPrepBlockTitle()`), the first exercise of the first
  power block and of the first Primary/Strength block; the rest is tagged *Optional today*. A day
  with no Primary block keeps the warm-up and the whole first working block. Sore: exercises whose
  Spine entry has `impact` plyometric or landing (a name match when there is no entry) show
  *2 of 4 sets today* with the extra rows dimmed, or *Skip today · sore* at soreness 1; circuit items get
  *Every other round* / *Skip today*.
- **`rpeTargetOn(written, drop, note)`** is the one place a target moves (2026-10-12; until then it was
  `dayRpe()`, and the week note moved it only on a lower day). Two things move it: the week note's `rpeCap`
  (else its `rpeDrop`) on every day of its week (`weekNoteNow()`), and a lower day, 1 off each end. Never below
  6, never above the written number, and the two do not stack: the lower target wins. `drop` may be 0, null or
  missing, and then only the note moves it. The week note's own number is floored at 6 too (CHP-4; until
  2026-09-27 a written 6 in a week with `rpeDrop: 1` read *6 → 5 today* on a lower day, a target no RPE button
  can log). **`dayRpe()`** is now its lower-day wrapper: it returns a target only when the check-in dropped the
  day, and it alone draws the pill and `data-target-today` (`rdTarget()`).
  ⚠️ **coach.html's `dayTargetC()` is its twin** (week note included, drop optional, `check_twins.js` §4 runs
  `rpeTargetOn` against it): change both.
- **The week's target colours every day of a capped week** (Amir, 2026-10-12: *"colour against the cap in those
  weeks"*). `paintWeekTargets(day)` puts the week note's target on each card as `data-target-week`, with or
  without a check-in: a normal day, *Skip for today*, and **Train as written**, which undoes the check-in, never
  the week's limit. It skips circuits, and a test-flagged lift in the closing week (`exTestSpec()` and
  `inRetestWindow()`) keeps its own card's target, as the bar's *except the retest* says (TST-4); on a lower day
  `rdTarget()` caps it like every lift and the bar drops the exception (`paintToday()` redraws the bar). `paintToday()`
  calls it, and so does opening a day, so an app left open across a week boundary follows the week. Nothing is
  stored. **`rpeTargetOf(card)`** is the target the live set rows and Guided's rest screen colour against: the
  lower day's (`data-target-today`), else the week's (`data-target-week`), else the card's (`data-target`). A set
  under it is steel blue, the same rule as a lower day. Last time, the History rows and the ghost line keep judging
  a past set against the card's written RPE (`data-target`), or last week's on-target 8s would turn clay. The
  History sheet's caption, *today's target RPE N*, shows `rpeTargetOf()`.
- **Completion follows the day.** `getDayCompletion()` does not count optional or skipped work as
  missing, and a halved exercise asks for its halved sets, so a red day with its core done is
  *Complete*, not *Partial*. The report tags that work `(optional today)` / `(skipped today: sore)`
  instead of `(✓)`, and adds a `Today:` line after the check-in answers (after them on purpose:
  coach.html's email import reads the first "sore…: n" it meets).
- A flagged retest waits for a green day: the Records screen's retest strip says *Not today* while
  today's check-in came back lower (and the athlete did not choose to train as written).
- **coach.html** shows *lower day* / *short day* / *sore* on the session, prints the prescribed RPE as
  `RPE 7 → 6 that day`, judges the sets against that, leaves excused work out of *not done*, and
  lists **a run of low days** under Needs you: 3 of the last 5 check-ins (within 3 weeks) on a
  lower or short day (the stress clause went on 2026-12-08). That run is Amir's call, never the app's.
- **2026-12-08 (REC-2): the check-in asks sleep, energy and soreness.** S is sleep and energy; the amber gap is 1.0 (was 0.75); red is S 2.0 or lower, or sleep or energy at 1. Stress and overall are no longer asked (`READINESS_QUESTIONS` holds three, `READINESS_CORE` is sleep, energy, soreness; the composite is the mean of those three). Old check-ins keep their stress/overall answers and stay readable everywhere; their S is now sleep and energy too, and a stored `score` stays as it was stored. The emailed Readiness field ends at Soreness for a new check-in; coach.html's email import reads it with or without the two.
- Found while testing: a running session's **Guided** button was clay text on a clay fill, a blank
  block, for the whole session. Fixed in the same change.
- **The check-in is a card on the day's page, not a modal (redesign stage 3, 2026-12-08)** (Amir's drawings z22-3 to z22-6; `Content/redesign/02-build-rules.md` §3).
  "How are you walking in?": sleep, energy and sore muscles as five circles each, then **Anything hurting?** (pain, not soreness) No / Yes, then the court line
  from the Court Log (`ydayActs()`, never a second court question) with Change. Soreness 1 or 2, or pain Yes, opens **Where?** (eight body areas,
  `soreWhere` / `painWhere`); pain Yes also shows the pain door (`painCards()` / `openPainCard()`, else the WhatsApp row). It is SAVED as soon as the
  three answers and the pain answer are given (`rdyCommit()`, the same REC-2 object plus `pain`, `soreWhere`, `painWhere`), so today's targets are on the cards
  before Start (`paintToday()`); answered, it folds to two lines (what they said as pills, and the bold **Today:** sentence from `readinessBannerHtml()`, in plain
  words, with Train as written); Change re-opens it until the session starts. **Start with nothing answered is "Skip for today"** (`{ skipped: true }`): the card
  has no Skip button. `readinessPlanLine()` (the report's words) and `parseCheckinPlan()` are untouched; the report adds `Pain: yes (where)` after the answers,
  only when pain is true (`scripts/check_twins.js` §6). `beginSession(day)` replaces `openReadiness()`'s Begin; `#readiness-overlay` and its CSS are gone.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
