## 🧾 The working card (CARD-01/02/03, 2026-09-27)

Built from Amir's notes on two mockups (claude.ai/artifact/EzD59Z2yYA2pXWyqFxQ8rz). Opened, the card was
1,306 px and the first set sat 953 px down; now about 700 px with the first set about 400 px down.
**Closed** (`renderExercise()`):
- **One line of numbers** (`renderNumLine()`, `.ex-numline`): `4 × 6 · Effort 7/10 · Down 3 s · Rest 2 min 30 s`, only what was
  prescribed, the exercise's own rest only. The tempo is how long the lowering takes (`tempoPlain()`: *Down 3 s*,
  *Down 3 s · pause 1 s*; an X or 0 for the lowering leaves it out), and the whole tempo lives in its help sheet. It replaced the stats grid AND the grey number pills. The words
  *tempo* (`.nl-lab`) shows once the card is open; the rest says its own word, *Rest 2 min*. `numLineText()` reads it as text. Where it cannot
  fit (a narrow phone, an open card) a part starts the next line rather than running off the card (DS-03).
- **A pill that says something stays a pill** (Amir: *"we need to find a way for them"*): the green `intent`
  pill and a legacy card's chips (`renderExSummary()`), and the check-in's pills. On a lower day `rdTarget()`
  takes `Effort 7/10` out of the line and adds the clay **Effort 7 → 6 today** pill, so the number is said once;
  `paintToday()`'s undo puts it back.
- **What orange means, said once** (Plain Words, 2026-10-25): the first time an effort above the target, or more reps than asked,
  shows orange for an athlete, `orangeNote()` says *Orange means above my target. That's fine. I see it.* (a note that fades; the
  key `<id>_orange_told` keeps it from coming back).
  The first time a one-sided card is opened, `sideNote()` says *Log one side.* (`<id>_side_told`). A one-sided dose reads *20 s each side* or
  *6 each side* (`doseText()`).
- **The Coach's Note is a clay dot after the name** (`NOTE_DOT`, an empty span inside `.item-name`, so the
  name's text is unchanged); open, the note is cut to three lines with **More** (its chevron drawn by CSS since
  Centre Court; `fitNotes()` measures it when the card opens: `toggleExpand()`, Guided's `renderStep()`).
- **The ⓘ sits at the right end** (`.ex-side`, `paintSpine()`): a 22 px grey ring, 44 to hit, and a Because is the 28 px clay disc (Centre Court).
- **No history on a closed card** (Amir: *"no history on the exercise card when not opened"*): the *Last*
  pill is gone.
- **The number sits in the tick-all ring** since Centre Court (CSS only; `.ex-num` is still the name's sibling), so a
  long name wraps on its own.

**Open**, in this order: the green head with the scoreboard (Centre Court), the note, **How to do it**, **Your history**
(since 2026-11-23, on a lift with history), the sets, then Note and Rest on one row. There is no *Log Sets* label.
- **No Last time box** (Amir, 2026-10-12: *"the history ... should be removed from exercise cards. because their last
  time, is actually already in the reps, weight box"*). It was a box under the note (CARD-01, 2026-09-27: the last set,
  tapped open to every set and History ›). Now last time's weight is each empty kg box's LAST, a set that ran over its
  target keeps its faint ghost line, and the history is the **Your history** door under How to do it (Amir, 2026-11-23:
  *"Build B"*; *The Card Remembers*), which opens the History sheet. The ⓘ's Your history row stays, for the Library.
  `paintLastTime()` still draws a first meeting's **First time** line and a circuit's strip (always open: a circuit's kg
  boxes show nothing of last time). The phone's old `lt_open` setting is read by nothing.
- **How to do it** (`renderHowTo()`, a `<details class="ex-how">`; the steps since 2026-10-11): one folded row that
  holds, in this order, the video when there is one, **You need:**, the entry's numbered steps, then the cues (with
  steps above them the cues take back their *Coaching Cues* label). The row reads **How to do it** with a quiet count
  after it, *· video · 5 steps · 3 cues*, only the parts there (`paintHowTo()`, which also hides it while it holds
  nothing, since the Spine can arrive late). The green ▶ shows **only with a video**: it used to show on every row,
  so a card with no video read *▶ 3 cues* and promised one that was not there. It opens by itself the first time the
  athlete meets the exercise (`openHowFirstTime()`): a logged lift when it has **no history** (`paintLastTime()`),
  and since 2026-10-11 **a simple card too** (a warm-up ride, a stretch), which logs no sets and so never opened by
  itself (39 Stationary Bike cards): `openHowSimple()` opens it until any earlier session carries the exercise
  (`seenBefore()`; `buildSessionData()` records every exercise, sets or none, and the demo's history does the same).
  Nothing else about a simple card changes: no Last time, no set log. On a Library session it is always open; once
  tapped it stays as left. The closed card is the same height as before: everything here is inside the open part.
- **Open in YouTube** (Amir, 2026-10-05: *"C and red"*): under every player, one 44 px bar, a red YouTube mark and
  *Open in YouTube ↗*, attached to the video as one rounded unit (`renderVideoBlock()`: `.ex-vunit` holds `.ex-video` and
  `a.ex-yt`). Athletes in Iran can have the YouTube app or browser working while the embedded player in the app does not
  (a VPN that covers those and not the app's window), so the bar hands the clip to the phone: a plain
  `https://www.youtube.com/watch?v=` link from `ytWatchUrl()` (a Short keeps `/shorts/`), `target="_blank"`,
  `rel="noopener noreferrer"`, so the phone picks the YouTube app or the browser. It is a sibling of `.ex-video`, never
  inside it: the iframe fills that box (z-index 3) and would cover a bar there the moment the embed loads, which is when it
  fails. Only a YouTube address gets one. `renderVideoBlock()` draws every in-app player (the card's How to do it, the
  About sheet, Library → Exercises, Guided), so one function covers them; the pop-up a circuit item's ▶ opens has the same
  bar (`.video-modal-yt`, built in `shared.js`). **No mark on the circuit rows themselves**: beside the ▶ it pushed a
  superset's row 6 px past its card at 390 px and 36 px at 360 px, and squeezed a warm-up's names to two or three lines.
  Guide cards that name it: *Logging your sets* (the card, and the warm-up line) and *Built-in tools* (*How to do it*, which was *Exercise videos* until 2026-10-11) in
  `APP_GUIDE`. Check: `scripts/headless/youtube.js`.

**Done**: a finished exercise's closed row is small and says what was done, *72.5 kg × 6 · 6 · 6 · 6 ·
RPE 7 7 7 8* (a bodyweight move *4 · 4 · 4 · 4 · RPE 7 7 7 7*) (`paintDoneLines()` from `updateProgress()`, one line with an ellipsis; `.is-done`). After
the last set's RPE (or a tick-all on an open card) the card folds and the **next unfinished card opens in
view** (`foldWhenDone()`, 700 ms): a set still waiting for its RPE keeps it open, Guided never folds,
a tick-all on a closed card opens nothing. Library cards never become done rows.

**The kg box follows the work** (CARD-03, Amir: *"By the work"*; `kgWanted()` / `paintKgCol()`): shown
when the Spine entry's `equipment` is loaded (`KG_LOADED`: barbell, dumbbell, kettlebell, cable, a
machine that is not cardio, landmine, sled, medicine ball…), and kept when that is unknown (no approved
entry, no equipment) or when the athlete has **ever logged a weight** on it (this session or history),
so a weighted plank keeps its box. Hidden (`.ex-set-log.no-kg`), never removed, so Guided and the
carry-down never meet a missing node. A row with no box at all says its dose, `30 s each side`
(`.ex-set-dose`, from `data-dose`). **No box for the seconds a hold lasted** (Amir, 2026-09-27: *"Leave
the tick"*): the tick means the time as written, and a shorter hold goes in the Note. (It would have
needed a new field in the log line, which only writes `×n` for a reps dose.)

**The circle counts a hold** (Love All round 4, 2026-10-24; changed 2026-11-02, Amir: *"for each side, i dont want the clock to start
again immediately, i want it to add a button for them to hit themselves to start the other side"*; `holdGate()`). A set whose dose is a time
(`data-hold`) is timed by its own circle: a tap gives **3-2-1** (a short beep each, the ring empty), then the seconds count down in a ring
that empties, then two tones and a buzz at 0 (the rest timer's sound and its switch, `holdBeep()` / `restBeep()`). A **"/ side"** hold stops
after side 1: the circle becomes a play mark (`.waiting`) and the note box says *Side 1 done* with **Start side 2** and **Stop**; either the
note's button or the circle starts side 2's 3-2-1, and nothing starts it by itself. At the end the set ticks itself and **no rest opens**
(Amir, 2026-11-02: *"Tick set only"*). A tap while it counts stops it and ticks nothing; Guided's Done still ticks at once.
`scripts/headless/love-all-cards.js` H1.
**The hold screen** (the same day, Amir, from his phone: *"The times was a very small circle and that 3 second wasnt enough"*): the tap
also opens `#holdOverlay`, the rest timer's green band with a 280 px ring and the seconds at 132 px (220 / 104 on a short phone), the
side over it (*Get ready · side 1*, *Side 1 of 2*, *Side 1 done*) and the set under it. After side 1 it waits on a 72 px **Start side 2**
beside **Stop** (the note box is no longer used for it); ✕, Stop and the phone's Back (`topLayer()`) stop it and tick nothing; it closes
when the set ticks. The screen is kept awake while it runs (`holdWake()`). Guided's Done while a hold counts stops the hold first, which
until then went on and unticked the set at its own 0.
**Every timed exercise has its timer** (2026-11-29, Amir: *"can we add that timer for every exercise that is timed? for example in ehsan
ardakani program he asked for the same timer for his march in place exercise"*). A warm-up row (`type: "simple"`) with a time dose carries
`data-hold` too, and its circle (`.row-tick`) opens the same hold screen through `holdGate()` with no set row (`row` null): 3-2-1, the
count, the row ticks itself at 0. The screen says **Go**, not Hold, and the dose under the ring; a set's hold keeps *Hold* and its set line.
The row's number still ticks at once and stops a running clock (`toggleCheckOnly()`). A clock of a minute or more reads **4:00**
(`holdClock()`; never *240*), ten minutes or more at 104 px (84 on a short phone, `.long`) so *30:00* fits the ring, and the small circle
shows the same in a smaller size (`.mins`). A range (*30–45 s*) still gets no timer. At the time 89 timed warm-up rows of 24 athletes
had none. `scripts/headless/timed-rows.js`.
**The time is the button** (2026-12-11, Amir, direction A of the Timer board https://claude.ai/artifact/XpQEy6ZUTpNUFjNzEfX3TZ: *"A ... از نظر
ظاهری از همش بهتره"*, on the condition that it stays optional and times both sides). Since 2026-12-04 the circle only ticks and a Timer button
beside Rest started the clock; that button is gone. Wherever a time is written, the time itself is a grey pill with a play mark
(`holdPillHTML()`, `holdPillTap()`): each set row's dose (that set's timer; a done set's is plain words), a warm-up row's line of numbers,
Guided's one-set view (`.gs-hold`) and **a timed movement in a superset or circuit** (`holdItemTap()`), which had no timer at all. A movement's
timer counts that movement only and **ticks nothing at 0**: the round's circle stays the athlete's. Its screen says the round
(*Round 2 of 3 · 30 s each side*) and, under the ring, what comes next (`#holdNext`: *Then side 2*, *Then <next movement>*, *Then rest 1 min*).
A timed card with a kg box (no Spine entry, a weighted plank) puts the pill in the reps column in short words (*30 s*, `.has-hold`).
**The hold screen is in the rest timer's look** (same board, row 2, A): the card's white (dark at night), the name as the title, a 14 px
ring in the exercise's kind colour (`--rk`), ink numbers, round pills, Finish black and Stop quiet. At 0 the ring shows a drawn tick for
0.7 s before it closes (`holdDone()`), and a hold of ten seconds or more beeps 3-2-1 before its end. `scripts/headless/timed-rows.js`.
**A superset's kg boxes follow the work** (the same day, Amir: *"Yes"*, to the board's *a bodyweight move in a superset loses its kg box*):
a movement's box in a working superset or circuit hides as a single card's does (`kgWantedItem()`, `paintCircuitKg()`): its approved
Spine entry lists equipment and none of it is loaded, and no weight is typed for it today or was ever logged for it, in a circuit or on its
own card; kept with no entry or no equipment. Hidden, never removed (`.round-row.no-kg`), so the stored weights keep their places.
`scripts/headless/weight-units.js` part 9.

Guided copies the line of numbers and the pills under its name (`renderStep()`), because they live in the
header now. Circuits got the same header (line of numbers, note dot) and lost their Rounds/Rest grid. A circuit's line says its
rounds in words, *Twice · rest 30 s between* (3 rounds: *3 times · rest 30 s between*; no rest: *Twice*).

**One circle, everywhere** (Amir, 2026-10-25, direction A of the *Warm-up tick* board, round 2: *"some people are used to ticking
the circle for the movement to be done, so they are missing the warm-up and they are missing the circuit styles"*). A warm-up row
and a warm-up circuit carry a set's circle in the right column (`.row-tick`, the same toggle as the number, which still ticks);
a circuit has one circle per round under its movements (`.round-tick` in `.rt-list`, *Tick each round*), each round's *How hard?*
under its circle once ticked. A round's tick is kept in the circuit's own set log (`setLogKey(name)`, `roundTicks()`), so the
finished day's copy, the carry, a Reset and the cloud treat it as a set's; the day still counts a circuit as one unit, done when
every round is ticked. Guided ticks the round it finishes (`finishRound()`). **The ⓘ follows the name** (Amir, same day: *"move
the i close to the movement so the hit box doesnt collide"*): `paintAbout()` puts it in `.item-name-row`, after the chevron, and
the right column is the circle's. `scripts/headless/one-circle.js`.

**Sets first** (Amir, 2026-12-11, the workout board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8, 2a: *"i agree with exercise cards changes"*). The head's
line shows the dose and the effort only (*4 × 6 · Effort 7/10*): its tempo and rest are hidden by CSS in the day view and the Library, never removed,
so Guided's copy of the line, `numLineText()` and the lower day's pill read it as before, and the head still does not change size when it opens.
Open, the order is the note (one line and More), a quiet **Tempo** line (`.ex-paceline`, a tap opens the tempo help), the sets, then the slot
(Your history, First time) and **How to do it** (`order: 0` over the old -1). The rest is said on Rest's own button. The guide card *Logging
your sets* says so. `scripts/headless/day-finish.js` step 2.

**Tempo, rest and the pill back on the closed card** (Amir, 2026-12-12: *"first i had tempo on the card and intent on it"*, then *"yes i want
both back"*). The head's line says the whole dose again, *4 × 6 · Effort 7/10 · Down 3 s · Rest 2 min 30 s*: the CSS that hid `.nl-tempo` and
`.nl-rest` in the day view and the Library is gone, and so is the open card's own **Tempo** line (`.ex-paceline`), since the head says it; on an
open card the tempo digits are the door to the tempo help again, as before 2026-12-11. The `intent` pill is a pill again in the day view and
the Library (redesign stage 6, 2026-12-08, had drawn it as grey words, against *a pill that says something stays a pill*). The rest of *Sets
first* stays: the note as one line, the sets before Your history and How to do it, one tap logs the set as written. `day-finish.js` step 2a/2b.

**How to do it is shut until tapped, and opens as one panel** (Amir, 2026-12-12: *"is the how to do it panel open by default or close? can it be closed
everytime and then be opened by click? and when clicked open it doesnt look like that panel is opened, it looks like a new page is opened just
under"*). It no longer opens by itself anywhere: not on a first meeting before Start, not on a simple card met for the first time, not on a Library
session (`openHowFirstTime()`, `openHowSimple()`, `seenBefore()` and `foldAutoHows()` are gone, and `renderHowTo()` has no `open`). Opened, the
row's box grows round what it holds (`.ex-how[open]`: the border and the white move from the row to the whole `<details>`, a hairline under the
row, the body fades in), the arrow is drawn (a mask, so it does not flip in Farsi) and points down shut and up open (it was a `›`, which read as
a door to another page), and **Close** sits at the foot (`closeHowPanel()`: it shuts the panel, stops its video and, when the row has scrolled off
the top, brings it back into view). The guide card *Logging your sets* says so. `howto-steps.js` 7, 8 and 8b.

**No line of numbers starts with a dot** (the same day: *"tidy the wrapped line"*). Every part carries its `·` in front, in a fixed slot
(`--nl-dot`: 15 px in the day and the Library, 17 px elsewhere), and `.ex-numline` reaches that far past its own start, where `clip-path` cuts it,
so the dot of whichever part begins a line, the first or a wrapped one, is never seen. Only the start side is clipped (the tempo help's reach and
a hold pill stay whole), and the side flips for Farsi.

**Amir's note is a comment from him** (Amir, 2026-12-12: *"when my picture is there on the training page, you dont have to show coach's note, remove the
text and make it look like a comment from me"*, *"in farsi i think my immage should be on right side"*). `renderCoachNote()` draws his photo and a speech
bubble (`.ex-note-bub`, `--sand`, the corner by his photo as the tail) with More inside it, and no *Coach's note.* label (the note says *Amir's note* to a
screen reader). In Farsi the photo and the tail are on the right with no rule of our own: i18n.js mirrors left/right, padding and border-radius for the
whole sheet, and the first Farsi rules written for it flipped the photo back to the left.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
