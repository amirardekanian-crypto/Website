## 🧭 Guided Mode's layout (WK-01, second part, 2026-09-27)

**Since 2026-10-13 its top bar is the slim bar's green with the card's ⓘ, and ‹ Prev is not drawn on step 1** (*Every other screen in
the Centre Court look*, above). The pinned row and the round-by-round circuits below are unchanged.

- **The current row is pinned** (CSS `position: sticky` on `.step-current` inside `.step-scroll`, whose
  `.ex-log` lets it out with `overflow: visible`): in place when it is on screen, held just above the footer
  (or under the top bar) otherwise, with a solid tint because it passes over the rows above. Sticky cannot
  lift a row above its own table, so `renderStep()` also scrolls just far enough when the whole table starts
  below the fold (a first-time lift, its video and cues open). Measured before: the row was under the
  footer on 4 of 14 steps at 375×667 and 8 of 14 at 320×568; after: on screen on every step at all three sizes.
- **Kg on the rest screen**, beside reps and RPE (`paintTimerLog()`, above).
- **The warm-up is a step** (Line Call, 2026-10-13, Second Serve G1; Amir: *"yes to all recommended"*). Guided
  used to leave out everything with nothing to log, so it ended on "Every set logged" and the finish card then
  said *In progress · 18 of 19 · Finish early*: a full session filed Partial. Now `buildStepSeq()` keeps every
  run of such items (the warm-up, a prep circuit, a cool-down) as ONE step in its place, `{ group: true, cards,
  name }` named by its block; `renderGroupStep()` lists them, a row ticks one (the card's own `toggleCheckOnly()`),
  **Done ✓** ticks the rest and moves on with no rest, **Skip** moves on and leaves them unticked (the report says
  so). Its eyebrow says where it sits (*Before exercise 1*, *After the last exercise*); exercises are still counted
  without it (*Exercise 1 of 6*). The end says *Everything logged.* only when the whole day is ticked, else names
  what was skipped. A day with no set or round to log still has no Guided.
- **Circuits join Guided, one step per round** (`buildStepSeq()`): a circuit that logs something (a superset,
  a complex, conditioning); a prep circuit logs nothing and is part of a warm-up step (above). A round has
  no tick of its own, so `stepDone()` reads its RPE (the same `<id>_rpe_<Name>[_rN]` key the list writes),
  this Guided session's finished rounds, or the circuit's tick; the last round ticks the circuit
  (`finishRound()` → `toggleCheckOnly()`), the one unit the day counts it as. The round's rest screen asks
  its RPE through the row's own buttons (`paintRoundLog()`). The pill reads *Round 2 of 3*.
- **The rest screen scrolls** on a short phone instead of cutting the panel off (`.timer-overlay.has-log`),
  and its ring shrinks under 720 px tall.
- **The screen stays on for the whole of Guided** (2026-12-01, found by the course move's step 1; `guidedWake()`):
  a wake lock from `openStepMode()` to `closeStepMode()`, asked again when the page comes back to the front. It is
  Guided's own lock, so a rest's (`restWake()`) or a hold's (`holdWake()`) ending lets go of nothing. Before this the
  phone could sleep between sets. `node scripts/headless/guided-rest.js`, section 10.

**Train mode** (Amir, 2026-12-11, the workout board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8, 3a-3d: "the guided needs real rework";
"lets put the default on train, but letting them change it, and the app needs to remember their choice"). Guided is called Train mode and is the
**default**: `guidedPref()` is true unless the phone holds `aa_guided` "0" (the day's **Train mode | List** pick, `modeHTML()`/`setGuidedPref()`,
before Start; ⋯'s **Train mode** row after). The head: a strip with one piece per exercise and one per run of unlogged items (`paintStepProg()`),
**List** where ✕ was (`closeStepMode()`, the pick stays), the session's clock with **Pause** (`stepPause()`, the bar's own toggle; orange when
paused), and ? beside the name. **The warm-up one move at a time** (`renderGroupStep()`): the move to do now is a card (*Now · 1 of 4*, its time a
timer pill that opens the hold screen for that row), Done ticks it (*Done · next move*) and the last one moves on; the rows still tick one, and a
MutationObserver on the cards redraws the step when a tick lands. **Rest** is on unless the phone holds `aa_trainrest` "0": the rest screen has
**Train without the rest timer** (`restOffNow()`); with it off, Done goes straight on (sets only; a circuit round keeps its rest, which asks its
effort), How hard? sits on the set screen with *Rest timer is off · turn it on*. With rest on, How hard? is asked on the rest screen only. The
set screen shows the sets as dots and last time's weight as the box's hint (Done keeps it). On the list mid-session **Back to Train mode**
(`paintTrainBack()`) takes the athlete back to the set they are on. The checks pin the list (`lib.js` sets `aa_guided` "0" unless `opts.train`).
`scripts/headless/day-finish.js` step 4.

**Hurts, or can't do it? in Train mode** (Amir, 2026-12-12: *"there used to be a text on each card, that asked whats wrong? ... why the hell its not
there any more"*). The line (stage157, 2026-12-10) lives in the card's `.ex-detail`, which Train mode moves into `#step-scroll`, but its styles and
`rpPaintAll()` were scoped to `#day-view` and `rpOpen()` looked for the card around the button: from 2026-12-11, when Train mode became the default,
no athlete in a session saw it. Now it shows under the exercise in Train mode too (`:is(#day-view, #step-scroll)`), and `rpCardOf()` finds the card
there through `STEP.homeCard`. The same day Train mode's copy of the intent pill got its fill (`--sand`): the card's `--head-pill` tokens never
reached it. `day-finish.js` step 4f.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
