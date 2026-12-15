# 🪜 The ladders come back, and the app finally explains itself (2026-10-20)

Amir: *"i used to have loads of achievements related to my habits in proof or habits.html / i want them back audited and
added to ones i have now in the right place"*, then *"if you look at the image, i liked the icons and how the bar under
was like that, apply the current design but bring these back, you can create new icons"*, and *"we used to have a what
all this means, and explanation of how habit system works, and how the xp works, what the prizes are. put it where you
think is a fit in new app"*.

Three things in one pass: the row, the ladders, and the manual.

## 1. The habit row wears its icon again, and the meter is back under the name

Direction B of three (the others kept: **A** the emoji restored exactly as AA Proof had it, **C** every icon in Centre
Court green with colour reserved for progress). Amir: *"B"*.

- **The circle is the tick, and it carries the habit's icon.** A 42 px circle, the habit's colour on the rim and its
  tint inside, with the icon drawn at 21 px from the app's own set (`window.__ICONS`) rather than an emoji. A tick fills
  the whole circle green. `habIconKey()` maps the eight built-in habits to icons; four of those icons are new (`steps`,
  `water`, `breathe`, `supps`) and the other four already existed, so a habit row and a door row are drawn by one pen.
  A habit of the athlete's own takes the icon its name's emoji resolves to, and `activity` when it has none.
- ⚠️ **The habit's colour labels a row. It is never an accent.** The app still paints with one accent and it is clay.
- ⚠️ **Dark mode drops the tint, never the rim.** `HABIT_HUES`' second value is a pale pastel built for paper; a pastel
  disc on near-black is the brightest thing on the card, and a habit row is not the loudest thing on Home. In dark the
  circle's background is transparent and the colour stays on the rim and the icon.
- **One pip per step, never a straight bar** (Amir's old note on water and protein: *"its not a straight bar"*).
  `habBarHtml()` is `segBar()` cut out of AA Proof: one pip per step of the habit, capped at 20, the leading part-pip
  dimmed. Eight glasses is eight pips and one tap fills one, which a 0–100% bar could never say. It is drawn only for a
  habit you count.
- **The line under the name says what is LEFT, never where you are** (*"3,500 steps to go"*). The − and + already say
  the number. A habit you tick rather than count says what it asks for instead, which is how the session's row stopped
  reading *Not yet* at someone who has not trained yet today.
- This reverses the 12 October decision that took the per-row bar out. That bar was a 54 px straight one that took the
  name's room and said nothing with it; this one counts glasses.

## 2. Rulebook version 10: AA Proof's ladders, as achievements

Amir: *"lets have 3 rungs, 5 core habits / but have some about days that count, perfect days, days in row / we dont want
duplicates ofcourse. but you can be creative"*, and Proof's names back, in caps.

AA Proof had 31 of these in **families**: one name earned again at a higher bar. The cut (stage78) removed them as
badges and nothing replaced them. Version 9, that morning, added ten plain ones. **Version 10 makes those ten the first
rung of the families they always belonged to** — a rename only, same ids, same XP, every award already minted untouched
— and builds twenty more on top.

| Family | Measure | I | II | III |
|---|---|---|---|---|
| HUMAN SPRINKLER | `streak:water` | 7 | 21 | 60 |
| BLACKOUT ARTIST | `streak:sleep` | 7 | 21 | 60 |
| FULLY FUELLED | `streak:fuel` | 7 | 21 | 60 |
| GROUND COVERED | `streak:steps` | 7 | 21 | 60 |
| HEAVY METAL | `streak:strength` | 3 | 5 | — |
| UNBROKEN | `dayStreak` | 7 | 30 | 100 |
| CLEAN SWEEP | `perfectDays` | 1 | 10 | 30 |
| DAWN PATROL | `daysWith3` | 1 | 10 | 50 |
| ON TARGET | `qualify` | 10 | 50 | 150 |
| BACK IN THE FIGHT | `comebackRun` | 7 | 21 | — |

Plus the two step totals, renamed out of a collision: QUARTER OF A MILLION and THE MILLION.

Three rules the ladder keeps, two of them AA Proof's own:

1. Inside a family, a higher mark always pays more than the one below it.
2. Whichever habit an athlete favours, there is always a next rung in something they actually do.
3. A week, three weeks, two months — one shape for all four daily habits, so the manual says it in a line.

⚠️ **The session stops at two rungs, on purpose.** Proof's HEAVY METAL went to 30 days running, which is an app paying
an athlete to skip every rest day their coach wrote. Three days and five days are a block. Past that the ladder is
Century's marks (25 · 50 · 100 · 200 · 500) and THE MACHINIST at 150, and a third rung here would pay twice for one
day's work.

⚠️ **No HARD TO KILL.** Proof's HARD TO KILL I and II (3 and 5 comebacks that stuck, 300 and 600 XP) already came back
as `badge.comebacks`: same name, same numbers, same XP, and a third tier at 10. BACK IN THE FIGHT stays, because
nothing else counts the days *after* a comeback.

⚠️ **Mobility, breathing and supplements have no ladder.** Amir chose the five core habits. ZEN MACHINE, RUBBER BAND and
IRON MONK stay out, so Proof's rule 2 above is kept only for the five. Every measure they would need already works.

⚠️ **Every entry is `origin = "new"`, including the ones wearing Proof's names.** `origin = "proof"` is not a label, it
is a claim `career_compare()` checks: it means AA Proof's own client pays this too. These rows AA Proof never knew.

Nothing needed new SQL except `supabase/stage94`: `career_entry_kinds()` had no case for `dayStreak`, so the two live
day-streak achievements never woke on the partial evaluate after a save and minted only at the next `get_profile()`.
`qualify` needed one word in `scripts/check_career.py`, which refused it in a `proof_measure` although
`career_proof_key()` has always named it.

## 3. "How it works": the manual, one page for the whole system

AA Proof had one, called *The manual*; this app had the guide, which says how to **use** it and never what anything is
**worth**. `#screen-system`, reached from a door on the habits page and a door on Achievements, its ← going back to
whichever opened it. Nine folding sections on the help sheet's own `.note-card` list, the first open on arrival: Start
here · What makes a day count · What your habits pay · What training pays · Your level · Achievements · Your four
numbers · Your moments · Who decides, and when.

⚠️ **Every number on that page is READ, never typed.** The habits' prices come from the engine's own `XP_RULES` (which
is the server's `hab_xp()`), the training prices from `get_profile()`'s own `rules.prices`, the counts from the same
achievements answer the cabinet reads, the marks from `careerMarks()`. A manual that quotes a figure is a second copy
of that figure, and the two drift the first time Amir changes one. A section whose numbers have not loaded does not
draw its price list rather than drawing zeros.

That last rule is why stage94 also widens `get_profile()`'s price whitelist: it was written before the day itself paid
anything (stage90, the same morning), so the page could say what a session is worth and not what a day is worth.

## Played as a client (2026-12-12)

Amir: *"as a client have a play with the habit tracker, and try adding and removing habits"*, then *"fix all, we used to be able to see
the past week of habits in a glance on habit screen btw"*. What changed, and why:

- **The week opens Daily habits** (`habFigsHtml()`): *Your last 7 days* first, then the two figures and the XP. The table was there all
  along, under the figures, in black and grey, and read as missing. Each row is now the habit's kind colour (`habKind()`, the same as its
  dot in the list), a done day carries a tick, a part day the tint, the head is each day's own letter (`habDayLetter()`, Persian's in
  Farsi; it was `dayShort().slice(0, 1)`, so TODAY read T beside a Tuesday), and a last row, **Day counted**, is `dayQualifies()`.
- **A habit's sheet** (`habSheetHtml()`) gains its own **Last 7 days** (`habSheetWeekHtml()`, a dot a day) and its own **How it works**
  (`habHowHtml()`), shut until tapped: four short lines about THAT habit (how to log it, what it pays from `habXpFull()`, the day and the
  run, the days back from `BACKFILL_DAYS`) and one link, *What everything is worth*, to `#screen-system` (`openSystemGuide('home')`, whose
  back comes home). It replaced *How this works*, which opened the app guide on Getting around (UX P2-8, 2026-12-10), where habits had two
  sentences. A habit that is not one of the five has *Stop it on Daily habits* (`habSheetToList()`).
- **One way to stop a habit**: its switch, which keeps every point. **Delete** (two taps, the second on the same button, now *Delete for
  good*) is offered only on one of their own that is off. The ✕ beside the switch is gone, and so is its "tap again" toast, which covered the ✕.
  One of their own switched off before today stays in Yours (it vanished from every list while still taking one of the three places).
- **No note box on the page**: what a tap did is a line under Add one (`habSay()`, `.hl-said`, red for the cap and a duplicate), and a new
  row flashes once (`_habFlash`). **What counts** is a `<details>` under each habit's line, so Add one is no longer four screens down.
  **Enter** in the box adds. Home's **Add your own** shows only while there is something to add.
- A habit of their own said **"Custom"** (its `source`) in its sheet; it says *Tap here when it is done*. Mobility's short name is **Stretch**
  (the habit is *Stretch 10 minutes*; the Home tile said Mobility), in the engine, so coach.html's grid says it too; `habits-core.js?v=5`.
  The guide's Getting around said *Tap the + on a habit to add one*; + logs it, and Add your own adds one.
- In Farsi the switch's knob slid out of its track when on (it moved right in a right-to-left row) and covered the XP: it slides left now.
- The manual's day card says it plainly (*Miss one thing and it still counts*, the 80% in brackets), and the line *a record you can
  rewrite whenever you like is a diary, not evidence* is gone.
- ⚠️ New top-level state here is `var` or a function (`habKind()`), never `let`/`const`: Home and the sheet can be drawn before the
  script reaches those lines, and a `const` there threw in the temporal dead zone, so Home's card sometimes never drew (seen in the checks).

Checks: `habits-list.js` sections 3 and 3b.

**The week on Home, and a habit's week as bars** (later the same day). Amir: *"when i was talking about 7 days, you could see the 7 days on
the first screen, and you could click on it, and it would open the day to see, but you could only change the past 3 days"*. It was AA Proof's
week strip (`weekStrip()`, PRF-05), lost on 2026-10-19 when the habits moved here (Home kept four day chips, then from 2026-12-08 only *A day
slipped? Fill in <day>*). He picked: at the top of Your day, a tick when the day counted, an old day opened to look at. Then, from a picture
he sent, the look: a tall pill a day, its short name over its date in a circle (Persian's in Farsi, one letter for the day), the day on the
card filled, a small badge on a day that counted, a dashed ring on a day started and not counted (`habWeekStripHtml()`, `habDayShort()`,
`habDayNum()`). Today and the 3 days behind it fill in (`habSetDay()`); an older day opens to look at (`habPeekDay()`, `_habPeek`): "<day>,
closed", its own numbers, tiles with no + that open nothing, a grey edge, Back to today. *A day slipped?* is gone (`habSlipHtml()` keeps only
the way back).
A habit's sheet draws its last 7 days as bars, from a second picture (*"something similar to this ... but in our own color and design"*):
a striped slot a day at the target's height, the bar to the day's number in the habit's dark colour when met and its own colour part way,
the number inside (above a short bar; real steps against an own target, as the tile), today's number in an ink bubble over a dot. A tick
habit is a full bar with a tick or an empty slot. Checks: home-progress (the strip on the card), habits-list 3b (the strip, a closed day,
the bars).

**Streaks, seen and celebrated** (the same evening). Amir: *"are we showing streaks on habit tracker?"*, *"Yes, add both"* (a run per habit,
and the day's run kept on Home after today counts), then *"it should be celebrated in a way that the person knows he is on a streak"*.
A habit's run (`habRunNow()`) is the days in a row it was DONE, the engine's `isDone()` on a day it was on the list, back from today when today
is done, else from yesterday; the best (`habRunBest()`) scans from the first logged day. The session has none (done on training days only; its
run is the weeks held). Shown: a flame and the run on every Home tile at 2 or more (`.hm-streak`); the day's run as a pill under the headline
(`.yd-run`), all day, with *Keep it going: today makes it N.* before today counts; a habit's sheet opens on its run, big, with its best or *Your
best yet*, and *Do it today to make it N*. Celebrated, never in a box: a tick that makes a run longer (today only, on the way up) sends the
flame and *N days in a row* up off that habit (`habRunPop()`, from `habSetVal()`); at 3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365 it is
bigger (*A week in a row!*) and the tile glows once; the day's pill lights up the moment today starts counting (`habDayRunPop()`). The flame is
the app's own drawn one (`habFlameSvg()`). Reduced motion: the words, no movement. Farsi in `99-habit-streaks.json`. Checks: habits-list 3c.

**The Day score, A's bar and A's rings** (the same evening). Amir sent three pictures (a striped bar with arcs round each card, a dial, a
score out of 100); a design canvas offered A Corner Arcs, B Day Dial and C Habit Track
(https://claude.ai/artifact/9BdWU7THShVUmCweB1rGHg). He picked A, the score *in place of 2 of 5*, the arc *round the tile, from the corner*,
his own drawn icons kept and the week strip kept. Home's Your day: **Day score N/100** (`dayParts(k, 'gate')`: the share of the day's habit
weight done, a session not done not held against it, part of a counter part of the job; the same gate as the run, so 80 is where the day
counts, or everything but one, and every habit but the session is 100); under it A's striped bar in the five kinds' colours
(`habDayBarHtml()`), a line at 80 with *Counts* ending at it and *Perfect day* at the end, sparkling past the line once the day counts; each
tile an arc in its habit's colour round its top corner as it fills, the whole outline when done (`.hm-arc`, mirrored in Farsi). Taken off on his
word: the flame badge on the tiles (*"not needed"*), *Keep it going: today makes it N.* and the sheet's *Do it today to make it N* (*"everyone
knows that"*); kept: the day's run pill, each habit's run and its best in the sheet. *Started* is not drawn: its Farsi word in the lists means
"start from". Farsi in `99-day-score.json`. Checks: home-progress (the score), habits-list 3c (the bar, the rings).

**The head, tidied** (the same evening). Amir: *"you can remove the level and rings around it, or you may show the level somewhere else.
maybe next to bar?"*, *"the day score text should be close to the bar"*, *"there should be a title like habit tracker"*, and *"if i have had 2
out of 3 protein meals the ring around it should be filled 66%, and it should happen for others as well"*. The card is titled **Habit tracker**
(its › still opens Daily habits); the level ring (`habRingHtml()`) is gone and the level is a chip (`.yd-lv`, *Level 12*) on the Day score's row,
the bar right under the score, then the day's line and the run pill (`.yd-st`). Each tile's ring now runs round the WHOLE tile in proportion,
from the top, clockwise (mirrored in Farsi): 2 of 3 is two thirds of the way, done the whole outline. Checks: career reads the chip
(`.yd-lv`) where it read the ring, and two career checks my earlier ships had left stale (the Day score's `N/100`, the list's `.hl-pay`) are
fixed: career 202/202.

**A delete across phones** (2026-12-13, Amir: *"can you check it yourself?"*). Reproduced: phone A deletes its own habit and pushes; phone B,
which still held the habit's days, pulled, and the log's union merge (larger number per habit) put all of them back, hidden because the
config (newest wins) had taken the habit off its list; B's next push sent them to the server, whose `hab_xp()` pays any log key at the custom
weight. One phone alone was safe (its newer edit wins the merge). Fix: `habRemoveOwn()` writes `HAB_CFG.gone[id]`; the config merge unions
`gone`; `habLoad()` (boot and every pull that merged) deletes a gone id's days from the log and saves. Deletes made before this left no record
and are not covered. Check: habits-list 3d.

**Small phones and the perfect day** (2026-12-13, Amir: *"yes do the rest one by one"*). At 320, 360 and 375 px the card fits with nothing cut or sideways, but *Counts* ran into *Perfect day* under the bar (English) and wrapped to two lines (Farsi): the end is a star now (`.ydb-p`), the labels one line. A day that becomes perfect has its moment (`habPerfectPop()` from `habSetVal()`, today on the way up): the bar shines, 18 pieces in the kinds' colours burst over it and *Perfect day!* rises, gone in about two seconds. Seen, not fixed: Farsi's whole steps number (۷٬۴۲۷/۱۰٬۰۰۰) is cut on its tile at 320 px, as before. Check: habits-list 3c.

**The Habit Tracker** (2026-12-15, the approved combined design, Amir and Codex; Phase 2 of the progress queue). Replaces A's striped bar,
the tile rings and the Add your own tile. Home (`todayCardHtml()`): the Day score is a ring (`.yd-ring`) with the points still to go to
`XP_RULES.streakQualifyPct`, *Day counted* / *Perfect day* by the gate's verdict and the level chip beside it; the week strip is date circles;
each tile (`habTileHtml()`, `habFacts()`) has its icon, a round quick-log button (+, a tick circle, a drawn › when it cannot log, ✓ when done),
its number against the day's own target and a 6 px bar in its colour; *+ Add your own* is a text button under the grid (`.yd-add`); the run and
*X of Y done* under it, and *From your habits +N XP today* under the card. The sheet (`habSheetHtml()`): head, the logging well (the old row's
− / + and typing, *Hit N*, the steps line *walked + from Tennis*, water's ml), the last 7 days with real numbers (compact from 1,000, Persian
digits in Farsi) and a dashed goal line, the habit's run and best, *What counts?* and *How you earn XP* as closed `<details>`, *See all habits*.
A closed day's tile opens the sheet read-only (`habSheetDay()`). Daily habits (`habWeekTableHtml()`, `habFigsHtml()`): the matrix (each cell
fills to the day's share, ✓ when met, the compact number otherwise, each row opens its sheet), the Score row, *N days counted*, then the run,
this month, *XP from habits* and *How a day counts*. Farsi in `99-habit-tracker.json` (Codex). Check: `habit-tracker.js`.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
