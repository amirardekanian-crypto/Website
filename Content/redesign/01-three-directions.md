# Redesign 01 — three directions for the athlete app's look

**Board:** <https://claude.ai/artifact/UStoVL1UTmuZKU486cCq1M> (private to Amir; Farsi, with English phone mockups and one
right-to-left Farsi mockup). **Made:** 2026-12-07. **Source:** `board/build.py` + `board/tokens.py` in this folder
(`python build.py` writes `out/index.html`; it expects the stand-in pictures in `out/img/`, copied from `assets/art/` and three
demo screenshots. `out/` is not committed: the artifact holds the published page).

**Status (2026-12-07, round 2):** the palette is picked (below). The same board link now shows round 2: Home, a training
day and Progress redrawn in that palette, three ways for the Next up card and three for the exercise card, and a picture plan
for every picture (135). Round 1's A/B/C with dark stand-in pictures is in the artifact's history and the parts list below.
Nothing is built. Building waits until the trust-fixes session's bug fixes are live.

## Why

Amir, 2026-12-07: the app is "very text-based" and "only green". He wants more pictures, real whitespace, every piece of
information in its own separate card, tappable things that look tappable, and cheerful colours (blue, purple, orange, red;
colours per tab allowed). He reopened DS-01's single clay accent, Centre Court's "one green thing per screen", the "no third
colour" note and IMAGES.md §0's "no people" for this. Still standing: no load suggestion on the working card (PRG-2, Fresh
Eyes), a closed card shows no history, the exercise card gets no busier, COM-3, Farsi RTL parity, Home never names a rest day,
no ranks/titles/ladders/collections, light and dark both readable (A11Y-01).

## What all three share

- Every piece in its own card, 12 px apart; hairline rows are gone.
- **Tappable** = white card with a shadow and a round arrow at its end. **Information only** = tinted, flat, no arrow.
- One visible line of text per card; the rest behind a tap.
- The exercise card keeps exactly its pieces (number, name, one line of numbers, ⓘ, chevron); only its colour and card change.
- Space Mono and tracked capitals leave the athlete's screens; Barlow Condensed stays for numbers and day names.
- Clay stays as Amir's voice (Coach's note, Because, anything that asks).

## The three directions (mockups: Home, a training day, Progress; light plus a dark peek)

| | Idea | Colours (fill, all text tokens ≥ 4.5:1 light and dark; numbers on the board) |
|---|---|---|
| **A · Training Colours** (recommended) | colour = kind of training, everywhere: day tiles, covers, blocks, the open card's head, Library shelves, rings | strength `#2B55F0`, power & speed `#FFC21A`, conditioning `#D92A63`, recovery & mobility `#08795A`, habits `#6B3EF0`, clay `#C2512C` |
| **B · Tab Colours** | each tab has its colour and a big colour band at the top | Home `#CC3D0A`, Progress `#2563EB`, Library `#7C3AED`, Coach `#0B8457`, Crew `#D61F69` |
| **C · Photo First** | big photos lead every screen (4:5 Next up card, photo tiles, tall day cover); one colour pair | court blue `#1F4FE0` = everything you tap; ball yellow `#D7F23C` = done and wins |

**Why A:** colour that means something replaces words (the athlete learns "blue = strength" and stops needing the label),
it is the same thing in every tab, it extends to Library and habits, and both brand colours keep a job (clay = Amir's voice,
green = recovery). B's colour says nothing about training and its orange swallows clay (visible on the board: the clay ⓘ
nearly disappears on the orange open card). C is the most alive but leans on the pictures far more than A or B (a Library session
without its photo looks broken) and is the heaviest on Iran's internet.

## Parts (kept on the board for picking across directions)

A1 colour per kind of training · A2 the open card takes its block's colour · A3 coloured week tiles on Home · A4 Library
shelves in their colour · A5 violet habit ring with the level inside · A6 colour wave at the bottom of a cover photo ·
B1 colour band at the top of each tab · B2 active tab in its colour · B3 the week on the colour band ·
C1 4:5 photo card for Next up · C2 other days as sideways photo tiles · C3 ball yellow for done and records · C4 tall day
cover with Start on the photo · C5 pill buttons · S1–S4 the shared rules above.

## Picture plan (nothing generated until Amir says yes)

Natural athletes in a Nike Training Club spirit, never exaggerated; faces visible but a fictional cast of six (no look-alike
of a real or famous person); plain kit, no real brand logos (AA's mark only if he wants it later); bright natural light; no
text, numbers or logos; moments around the work, never exercise technique.

| Piece | Pictures | Credits (3 candidates each, medium = 1 credit) |
|---|---:|---:|
| Fixed cast of 6 | 6 | 18 |
| Training-day covers: 8 kinds × 2 versions | 16 | 48 |
| Library sessions, one each (shelf bands reuse the first) | 44 | 132 |
| Cycle families | 10 | 30 |
| Moments (finish 3, new best 3, welcome 1) | 7 | 21 |
| Reading shelves (keep today's still lifes) | 0 | 0 |
| **Total** | **83** | **249** (about 274 with a 10% reroll reserve) |

Phase 1 (what athletes see weekly: cast, days, cycles, moments) 39 pictures, 117 credits; phase 2 (Library) 44, 132 credits.
Higgsfield price per the `/image` skill (gpt_image_2_5 flare, medium, 1k). **Recommended route instead: Codex on Amir's
ChatGPT plan** (installed 2026-12-07, `reference-codex-image-generation` memory): no Higgsfield credits, about 1–2 minutes a
picture, so it runs in the background. Test it on the cast first: whether it keeps the cast's faces the same across pictures is
unproven (Higgsfield's `image_references` did keep one athlete consistent in October). Put colour in the kit, the court and the
sky, never in painted backdrops (Codex's first test looked staged).

## Amir's answers

**1. Palette first** (2026-12-07): *"first we pick an interesting colour palette together, then go to design."* He showed
five Dribbble-style app shots (sujon.co) and the Codex court test. A palette board
(<https://claude.ai/artifact/PvKNMGNQwKZYRctoRrb4mk>, source `board/palettes.html`) offered 1 Sun Court, 2 Glow, 3 Pop.

**2. The pick:** reference picture 2, the calorie tracker (*"I meant this one, picture 2"*, not palette 2), *"because it is
lighter"*, plus *"the light orange with the Sun Court theme."* What that means in the round-2 board (`board/round2.py`,
`board/round2.css`, built with `python round2.py` next to `build.py`):
- White cards on a light grey page (#F4F4F7), ink text #17171C, grey #5F636E (6.0:1 on white).
- A soft rainbow glow only at the top of each screen (light orange #FFB37A, pink #FF9EC4, lavender #A9A4FF, sky #9ED8FF),
  fading into the page; its strongest colour follows the screen (Home orange, a strength day periwinkle, Progress lavender).
- Colour as small pieces (rings, bars, chips, number discs), one per kind of training: strength #7C83FF (text #5B5BFF),
  power & speed light orange #FFA552 (text #B4460C), conditioning #FF7EB3 (#D92476), recovery #B08CFF (#8A4DFF),
  habits #5CC2FF (#0B6FD0). Every coloured text 4.5:1 or more on white and on the dark card.
- Black for the main action and his voice: Start, the Next up play button, his notes, the "i" (Because) disc, the note dot.
- So colour means the kind of training (round 1's direction A); B's tab bands and C's big photo cards stay as parts.

**Asked in round 2:** Next up card 1 (glow, round picture) / 2 (picture on top, white card; recommended) / 3 (picture melting
into the glow); exercise card a (coloured number disc) / b (ring around the number fills set by set; recommended) / c (open
card's head on the glow); and pictures: four Codex samples first? women in a sports hijab, without, or both?

**3. Round 2 answers** (2026-12-07): *"I agree with your suggestions so far."* So: Next up card **2** (picture on top, white
card below, text never on the picture), exercise card **b** (the ring around the number fills set by set, a tick when done),
and yes to four Codex sample pictures first (made with one woman in a sports hijab and one without, so he can answer the hijab
question by looking). He added: *"we can design different icons from the ones we have, we can even design pictures instead of
icons."* Icons are the next round.

**4. Later the same evening** (2026-12-07): *"no hijab btw"*: women in the pictures appear without one (the gym sample was
made again without it). *"Suggest other ways to show the sessions at the top of Home"* and *"other days of training should
have bigger cards, like picture first on the first file you created."* Then: *"we first do all the design work carefully and
in detail together, and then when it is needed we generate the pictures and icons"*, so nothing more is generated until the
design is finished and he says so; icons get drawn in code for now. On the four samples: *"very light and happy, you don't
have to change them now, but later we will talk about this as well"* (picture mood is a later round).

**Asked in round 2b** (same board): top of Home 1 (a four-piece bar, one piece per session in its kind's colour;
recommended) / 2 (a week calendar) / 3 (round session pictures, like stories); the half-circle gauge went to the parts bin.
Other days as big picture-first cards: a (a sliding row; recommended) / b (two columns) / c (full width, one under the
other). And the order for the rest, design only: icons, the session flow (logging, rest timer, finish card), the exercise
page, Library, big moments, habits, messages, motion, then the pictures' mood.

**5. Round 2b answers** (2026-12-07): *"1, a, order ok."* So the top of Home is the four-piece bar (one piece per session
in its kind's colour, the next one outlined, a streak pill beside the big 2/4), the other days are a sliding row of big
picture-first cards, and the remaining rounds go in the order above.

**Asked in round 3, icons** (same board; every icon drawn in code, nothing generated, sources in `board/icons3.py`): the
small controls (tab bar, arrows, play, check, timer, history, camera, note) are line in all three and were redrawn at one
weight; the three differ in the big places (kind of training, habits, numbers and honours): a soft line in the kind's text
colour / b a pastel tile with the glyph's body filled in the kind colour / c little glossy objects with their own light and
shadow (recommended; his own "pictures instead of icons" idea, drawn so it stays light and sharp). New shapes asked about:
recovery a lotus (not a leaf), protein a fried egg, mobility a foam roller, steps a sneaker.

**6. Round 3 answers** (2026-12-07): *"c, shapes ok."* Icons are the little glossy objects in the big places (kind of
training, habits, numbers and honours), line glyphs for the small controls, all drawn in code; recovery is a lotus, protein
a fried egg, mobility a foam roller, steps a sneaker. The board's Home, day and Progress now use them.

**Asked in round 4, the session flow** (same board, `board/flow4.py`; the live app's bar, rest timer, games and minimised
rest captured from the demo for comparison; the demo has no finished day, so no live finish card): during the session a (a
white bar on top) / b (a black bar at the bottom where the tab bar was: clock, sets done, Pause, Rest, ⋯; recommended) / c (a
big ring at the top); the rest timer a (full screen) / b (a half sheet from the bottom that swipes down into the bar, and is
also Guided's rest with the set log in it; recommended) / c (only inside the bottom bar); the finish a (the card at the end
of the day, as now) / b (a finish screen: the day's picture, a big tick, four numbers, then the ten effort keys, the note
and Done; recommended) / c (two steps). After Done is the same for all three. Nothing that works today changes: the outbox,
Done needing the effort, one session at a time, the two-tap Finish early and Reset, the rest's timestamp clock, wake lock,
sound and 10-second push, a tick never opening the rest, the readiness check on Start, no load suggestion on the card.

**7. Round 4 answers** (2026-12-07): *"b, b, b."* During the session a black bar at the bottom where the tab bar was
(clock, sets done with a line, Pause, Rest, ⋯); the rest timer a half sheet from the bottom that swipes down into that bar
(and is Guided's rest, with the set log in it); the finish a finish screen (the day's picture, a big tick, four numbers,
the ten effort keys from blue to orange, the note, Done), with the same after-Done screen as drawn.

**Asked in round 5, the exercise page** (same board, `board/expage5.py`; the body is the app's own muscle map, lit in the
kind's colours): a (today's bands redrawn, a card per question, Amir's reason black and signed on top) / b (one page with the
video on top and three tabs, How · Why · History, so the card's ⓘ, How to do it and Your history open the same page at their
own tab; recommended) / c (cards you swipe, one question each). Also: if b, is the video always on top or only on How?

**8. Round 5 answers** (2026-12-07): *"lets go with b for exercise cards and how ever you think is best."* The exercise
page is b: one page, three tabs (How · Why · History) that the card's three doors open at their own tab. The video was left
to me: it is big only on How; on Why and History it shrinks to a thumbnail beside the name (one tap plays it), because
someone who opened History wants the numbers and someone who opened Why wants Amir's words, and a 170 px video pushes both
below the fold between sets. It never plays by itself (no one's data spent without asking). The card on the board now says
the tempo in the live app's words ("3 s down slow", from "Down 3 s · pause 1 s"), not "3-0-1-0".

**Amir's new rule, same day:** while designing, tell him anything that does not belong where it is, a better design, a
design problem, information that is out of place, irrelevant or missing, a window that should not be there, anything that
would make a concept clearer ("I designed this app years ago and it may have many design problems"). The board now has a
section for it, **What I saw on the way** (`board/seen.py`), every item taken from the live demo's own screens, each marked
*my proposal* (done in the build unless he says no), *his call*, *the new design already fixes it* or *fixed on the board*.
First 19 items, by screen:

- **Training day.** The readiness check is five 1–5 questions in a full-screen window on every Start, and the fifth
  ("Overall") repeats the other four: proposed three (sleep, energy, soreness) on a card on the day page before Start,
  *his call* because the answers change today's targets and sit in his dashboard. A "00:00" clock before Start says
  nothing: show "10 exercises · about 55 min" and the clock only after Start. Start and Guided are two equal buttons though
  Guided is a mode: one black Start with "one set at a time" as a small switch. "If something feels wrong" is a full-width
  box between the day's name and Start: a small line under Start, and in the ⋯ menu. A warm-up row has four controls
  (arrow, i, timer button, circle): the whole row opens, the timer shows only when it is open.
- **Everywhere.** All-caps display type (DAY 1, READY WHEN YOU ARE, 6 MIN READ); Farsi has no capitals, so the two
  languages differ. The new design is sentence case (fixed).
- **Exercise card.** ⓘ and Your history both lead to history (fixed by the exercise page b).
- **Session.** The ⋯ menu puts Reset (wipes the session) beside Pause and Ask Amir: the two that cannot be undone (Reset,
  Finish early) go to the bottom, apart, red, with their confirm. The rest timer's "Pause · +15S · Reset" reuses the
  session's frightening word, and a rest rarely needs pausing: "−15 s · +15 s · I'm ready". "Notes for Coach (optional)" on
  the last card is cold (COM-3): "Anything for Amir?".
- **Library.** A "Front-Rack Rescue: Clean & Jerk Front-Rack Prep" mobility session sits in a tennis and padel library
  (*his call*: proposed to leave the athletes' Library). "Full-Body Power" carries the subtitle "Lower-Body Strength &
  Power": "Legs, jumps and back". Every session page opens with eight safety paragraphs (about a full screen) before Why
  this session and the exercises, five of them the same on every session: Why first, the three for this session (setup,
  48 hours, first time) one folded row, the five general ones one "When to stop" page a tap away; nothing removed. English
  article titles hide the topic ("Train By Feel" is training on your period, "Spurt Season" growth spurts, "The Clean
  Restart" coming back after missed sessions) though each article's plain title is already in its file (`seoTitle`): one
  plain line under each title (the Farsi titles are plain already). The latest read shows twice (cover and list). "11 READS"
  reads like "read 11 times": "11 articles". The "Sessions" tab shares its word with the athlete's own programme sessions:
  "Workouts". The exercise list's "Knee · Hip & groin · Low back" chips mean "loads these joints" but read like "for the
  knee" or a warning: the list shows the movement and the kit, and the body moves to the exercise page's "Where will I feel
  it?".

**Asked in round 6, the Library** (same board, `board/lib6.py`; the live Sessions, an opened session, the Playbook and the
exercise list captured from the demo): a (the three tabs redrawn, Workouts · Reads · Exercises, each shelf a sliding row of
picture cards like Home's other days) / b (by the moment, recommended: one search for all three, the existing "Sore today"
pick on top, then shelves named by the player's moment, "Before you play", "Between matches", "Something hurts", each
mixing its sessions and its reads; reads are black cards because they are Amir's voice; the 457 exercises behind the search
and one "Every exercise" row; every session and read gets one or two moments, a one-time pass I do) / c (search plus a grid
of colour tiles, one per shelf, reads as one black card on top; shortest, but nothing shown until a tap). Not a question,
because it follows from his picks: a session page is the training day he chose (picture, black Start, ring cards), with Why
first in his voice and the safety folded; article rows carry their plain line; exercise rows show the movement and kit.
Also asked: the readiness check (five / three / one tap), and which of the 19 he does not want.

**9. Round 6 answers** (2026-12-07): *"i like A. the categories should be like C with very big category image, and then
inside they can see different workouts with their own image. if any reading is connected, connect it in the workout or in
the lesson somehow. change the check up the way you like, add or remove questions, those are gonna change the training
later. if you think explanation helps to the lessons/blogs add it. fix everything else the way you suggest."*

- **Library:** the three tabs stay (Workouts · Reads · Exercises). Workouts opens on the seven categories as very big
  picture tiles (two columns drawn; full width offered as the other reading of "very big"); a category page has its big
  picture on top and every workout as its own picture card (picture, name, plain subtitle, minutes and kit), with "Read
  about it" at the bottom. Reads connect both ways: a workout with a related read shows a black "Read with it" row under
  Why (Amir's voice), and every article, and its twin lesson in the course, ends with "Train it" and that workout's
  picture card. I write the links for all 43 workouts and 27 reads in the build (needs a `reads` field on the workout and
  the reverse looked up, so one link serves both sides); Amir checks them once. The picture plan gains 7 category
  pictures; Library workouts become 43 (Front-Rack Rescue leaves the athletes' Library).
- **Readiness check, redesigned (his "the way you like"):** a card on the day page above Start, not a window in front of
  it; Start without answers brings the same card once as a half sheet with "Start without it". Questions: Sleep and
  Energy (1–5, as now), Sore muscles (1–5) plus "Where?" (the Spine's body regions: ankle & calf, knee, hip & groin,
  hamstring, low back, shoulder, elbow & wrist), new "Anything hurting?" (No / Yes, pain not soreness) plus where, new
  "Court, last 24 hours" (None / Light / Hard). Stress (the app did nothing with it) and Overall (it repeats the other four)
  are gone. Answered, the card folds to one line of tags plus what changed today and "Train as written". Today's rules stay
  (REC-2: low day every effort 1 lower, never below 6; rough day warm-up + first power + first main lift; sore halves
  jumps and landings). New: pain in a place gives the exercises that load it (Spine `loads`) "swap or skip" and tells
  Amir; court load is recorded and shown to Amir, its rule decided with him later. Build notes: the coach dashboard's copy
  changes with it (twins), and old rows with stress and overall stay readable.
- **Plain line under every article and lesson title:** yes (the English `seoTitle`, minus the name; the Farsi titles are
  plain already).
- **Everything else in "What I saw on the way":** approved as proposed; 22 items now (three new: the "01 · TRAIN" eyebrows,
  workouts without their own picture, workouts and reads with no way between them; all three solved by the new Library).

**Asked in round 7:** the category tiles two columns (recommended) or full width. Next round: the big moments.

**10. Round 7 answer** (2026-12-07): *"two columns."* The Library's categories are two columns of very big picture tiles;
full width stays in the parts bin.

**Asked in round 8, the big moments** (same board, `board/mom8.py`; the live cycle-complete and new-mark moments captured
from the demo by opening the app's own overlay with made-up values, nothing saved): today ONE full-screen component serves
a cycle or the roadmap done, an achievement (its emblem), a mark's new tier, a level and the month's goal: hero (cycle
picture with rays, or the emblem), eyebrow, title, numbers, then a sheet with the share card, Amir's words and signature,
Share it, Tell the crew, Not now; one full-screen moment per open (D7). Directions: a (a strong aurora in the moment's
colour, the glossy object big in the middle with rays, no picture needed) / b (picture, then the card: the finish screen's
shape, the cycle picture on top, a white card with the emblem on its edge, four numbers, Amir's note black, a black Share;
the share card waits behind Share so the button is always on screen; recommended) / c (the share card itself is the moment,
tilted, with confetti). Shown in b too: an achievement, a mark (with a bar to the next mark), a level, the month's goal.
Also asked: three sizes (a small one a bar at the top for 3 s and kept in the cabinet, a middle one a half sheet, full
screen only for a cycle, the roadmap and rare achievements) or everything full screen as today. Three new items in What I
saw on the way: the cycle moment's main button sits below the fold under the share card; the "8 weeks held" trophy says
"2" (months) above words that say 8 weeks; a small achievement opens the same full screen as a finished cycle.

**11. Round 8 answer** (2026-12-07): *"b, three sizes."* The big moments are b: the cycle picture on top, a white card
with the emblem on its edge, four numbers, Amir's note black, and a black Share always on screen (the share card waits
behind it). Three sizes: a bar at the top for 3 s, kept in the cabinet (a small achievement, a mark's next tier); a half
sheet (a level, the month's goal); full screen only for a finished cycle, the roadmap and rare achievements. a and c stay
in the parts bin. Two of round 8's "seen" items are solved by this pick (Share below the fold; a small achievement opening
the full screen); the "8 weeks held" trophy keeps one unit, 8, as proposed.

**A correction of mine to round 6's readiness check:** "Court, last 24 hours" asked again what the Court Log already holds
(the check-in shows yesterday's activity from it today, REC-7). The card now reads that line from the Court Log ("Padel ·
90 min · hard", Change); only when nothing is logged does it ask None / Light / Hard, and that answer is saved to the
Court Log, so one record serves both. Listed on the board under What I saw on the way.

**Asked in round 9, the habits on Home** (same board, `board/hab9.py`; today's habit card, the habits page and the start
of a fresh day captured from the demo, nothing saved): today it is the ring (one segment per habit, level in the middle),
"5 LEFT" big beside it, unfilled days, then a row per habit with an icon circle, name, a dotted bar and − / +. The five
core habits (session, steps, sleep, protein, water) are shown with the glossy objects (kettlebell, sneaker, moon, egg,
drop). Directions: a (ring and list, coloured: the ring in each habit's colour, the level in the middle, each row with its
object; still five written rows, the tallest card on Home) / b (tiles: one tile per habit in its colour, a big number and
a + that adds one glass or one serving in one tap, the small ring at the top, "Add your own" an empty tile; his own "less
text, more colour"; recommended) / c (a row of five small rings, tap one and only it opens beneath). Logging, the same in
all three: sleep becomes ready chips (6 · 6.5 · 7 · 7.5 · 8 · 9+, "Type it"); steps typed or big chips (+1,000 · +2,500 ·
+5,000) with sport counted apart beneath (the Court Log, which adds to steps itself, "2,000 walked + 5,200 from Padel").
What does not change: five for everyone plus up to three of their own; turning one off keeps its points; each tick's
"+36 XP" floats off and never opens a window; the session ticks itself when the session is done and is paid by the session,
not the habit; steps count to the target, above it only shown; up to four days back can be filled; the ring and the top
number count the same thing; in dark mode the pale backs behind the objects go and only the coloured ring stays. Five new
items in What I saw on the way: sleep takes 15 taps of + (steps 20); the session row ticks itself and says nothing; the
unfilled day chips carry no word ("Missed a day? Fill it in"); "5 LEFT" and "0/5" say one number twice; "FOR EVERYONE" sits
beside each of the five instead of once as the group's name. Next round: messages (Inbox, Amir's notes, notifications).

**12. Round 9 answer** (2026-12-08): *"B."* The habits on Home are tiles: one tile per habit in its colour, a big number and
a + that adds one glass or one serving in one tap, the small ring with the level at the top, "3 of 5" once, "Add your own"
an empty tile, and "Missed a day? Fill it in" over the day chips. Sleep logs by ready chips, steps typed or by big chips
with sport apart (the Court Log). a and c stay in the parts bin. Four of the five habit "seen" items are solved by it; "FOR
EVERYONE" five times on the habits page stays a proposal.

**Asked in round 10, messages** (same board, `board/msg10.py`; the Inbox, the Coach tab, an opened note, the week note and
the Reminders sheet captured from the demo, the week note drawn by the app's own renderHome() from a made-up note held in
memory, nothing saved): Amir's words live in four places today (Home's week note; the Coach tab's WhatsApp card and seven
closed notes; the Inbox beside the initials, where crew cheers and likes, his Mailbag answers, phone-made rows and the app's
news sit together; the news sheet). Directions: a (the same places redrawn: the Inbox with his photo, news as one line "What's
new · 4 things", the Coach tab's notes as tiles) / b (the Coach tab is Amir: everything he says in one thread in time order,
like a conversation, black bubbles: a new cycle with its picture, the week note, his answer to their question, the app's
news as one line; the notes that keep (effort, tempo, rough days, med ball...) as tiles at the top with a dot when new; a black
"Reply on WhatsApp" at the bottom because he answers there; the Inbox becomes people only, its number counts people;
recommended) / c (one bell on every screen, a sheet with Amir and Crew). Notifications, the same in all three: the lock screen
says what is waiting ("Day 2 is waiting · Upper Body & Shoulder Armour", "Mina cheered you · and 4 more things on the Bell",
"Amir wrote your week note · Big week..."); Reminders with the four switches as objects and colours, the time as four chips
(Morning 9, Midday 13, Evening 18, Night 21) instead of an hour per tap; the ask a half sheet with the notification's preview
at the same moments as today (install, joining the crew, their own tap), the phone's box only after "Turn them on". What does
not change: talking to Amir is WhatsApp, the app is not a chat; the week note stays on Home (in b it is also the newest
message); card notes and finish messages stay in context; one permission, one chance; nothing before 8am or after 10pm, two
a day at most, the crew folded; under 13 no faces or names (GAME-9); both languages (COM-1). Twelve new items in What I saw
on the way: news titles joined by dots (16 in one row); every news row titled "What's new in the app"; "AA" in the Inbox but
his photo elsewhere; "coach" three times at the Coach tab's top; the "This is me" card repeats the WhatsApp card; the number
printed under the WhatsApp button; seven closed notes with nothing marking the new one, and a week's note ("Week 4 - Deload")
that stays after its week; two kinds of signature; the reminder hour one tap per hour (up to 14); notifications that do not
say what ("Time to train", "The crew has been busy"); his call: a "From Amir" switch (week note, new cycle, his answer, under
the same two-a-day cap); his call: the demo has the Inbox and crew off, so a visitor never sees them. Next round: motion.

**13. Round 10 answers** (2026-12-08): *"B. let them be turned off. the demo should function like the app itself, just instead
of sending data to me, save it on their local storage. fix other things how you think best, if you want my opinion write them
later."*

- **Messages b:** the Coach tab is Amir. One thread of everything he says, in time order, black bubbles (a new cycle with its
  picture, the week note, his answer to their question, the app's news as one line); the notes that keep as tiles at the top
  with a dot when new; the WhatsApp card once with "Copy number"; a black "Reply on WhatsApp" at the bottom. The Inbox beside
  the initials is people only and its number counts people; the Coach tab's icon gets a dot when Amir writes. The week note
  stays on Home and is also the thread's newest message. a and c stay in the parts bin.
- **"From Amir" reminders:** a fifth switch (the week note, a new cycle, his answer), under the same two-a-day cap, and anyone
  can turn it off. My reading of "let them be turned off": it starts on, like the others. Written on the board under "For
  later" in case he meant off by default.
- **The demo works like the app itself (a build rule):** everything a real athlete can do, the demo does too, the Inbox and
  the crew included, with made-up people (no face like a real person). Nothing goes to Amir or the server; what a visitor does
  is kept in their own browser storage.
- **Everything else:** all of What I saw on the way is approved as proposed (the twelve message items, "FOR EVERYONE" once,
  the trophy's one unit); questions he may want to weigh in on go on a "For later" list on the board instead of the question
  box.

**Asked in round 11, motion** (same board, `board/mot11.py`; looping CSS demos, the motion itself, not pictures). Four
moments drawn three ways each: a + on a habit tile, a set ticked on the card, the rest sheet going into the bar, a finished
cycle's big moment. Directions: a (quiet: fades only, nothing moves, 150 ms) / b (answers the touch: only what was touched
moves; the button presses, the number rolls, the ring's segment draws, +XP rises and goes, the rest sheet folds into the bar,
the big moment in order: picture, card, numbers counting, Share last; 200-300 ms; recommended) / c (alive: springy tiles,
objects wobble, the aurora drifts, rays and confetti; 400-600 ms). His October rule is the base of all three: what you did not
touch does not move. What does not change: the exercise card opens as he picked (the row stays put, the card on its own
height); nothing on Home moves by itself; Reduce Motion gets a's fades in every direction; one full-screen moment per open;
screens change with a short fade, no sideways slide. Next round: the picture mood, then the last round, the whole app side by
side.

**14. Round 11 answer** (2026-12-08): *"b."* Motion answers the touch: only what was touched moves (the button presses, the
number rolls, the ring's segment draws, +XP rises and goes, the rest sheet folds into the bar), 200-300 ms; the big moment
plays in order (picture, card, numbers counting, Share last). Reduce Motion gets fades only; the exercise card keeps its
October fold (the row stays put). a and c stay in the parts bin.

**Asked in round 12, the picture mood** (same board, `board/pic12.py`; nothing generated: a is round 2's three Codex
samples as they are, b the same samples mapped to two colours of the training kind by an SVG filter on the board, c the icons'
glossy objects drawn big), each on the same Home (Next up, the cycle row, two Library category tiles) and on the "Cycle done"
moment: a (real and sunny: natural light, real courts and gyms, the made-up cast; the kind's colour comes from the glow around
the picture; recommended) / b (two colours of the kind: every picture in its kind's colour, text always readable, poster-like)
/ c (objects, no people: the icon language big, no face risk, the fewest to make, the coldest). In all three: women without
hijab, no real logos, no face like a real or famous person, no generated children, no words or numbers in a picture, never
teaching an exercise, generation last and only when Amir says, starting with a few. Note for the build: IMAGES.md §0 still
says no people in program.html's pictures; the redesign's cast replaces that rule once Amir picks. Three new items in What I
saw on the way, marked as mine to fix in the build: his photo tinted green on the Coach tab; the word COACH printed on his
photo; the Next up picture nearly black under its green wash. Next round: the last one, the whole app side by side.

**15. Round 12 answer and a new note** (2026-12-08): *"i like A but i dont want the pictures to be sunny, i want them natural.
wanna generate a few to see what i like?"* Then, on a screenshot of the Home header: *"this header at top of the pages, they
are 3-4 colors, i want them in single color, maybe different screens should have different headers. but its like rainbow, it
doesnt look professional."*

- **Pictures a, natural not sunny.** Four new Codex samples on his ChatGPT plan (originals in `C:\Users\Amir\.codex\generated_images\`,
  board copies `img/n1..n4-*.webp`), one kind of natural light each, made-up people, no logos: n1 an outdoor hard court on an
  overcast day; n2 a gym lit only by tall windows on a cloudy day; n3 an indoor padel club at night under its own white lights;
  n4 an athletics track on a grey morning (a tennis racket lies on the grass there, out of place: remade if he picks it). The
  prompt tail that worked: "natural true-to-life colour, soft even light, no golden hour, no sunshine, no sun flare, no orange
  glow, not glossy, not staged, like a candid documentary sports photo". Round 2's sunny samples are set aside. a's Home frame
  on the board now uses the natural ones; b and c stay in the parts bin.
- **One colour per header.** The four-blob glow (orange, pink, lilac, blue) is gone from the whole board. Each screen has one
  colour: Home orange, Progress lilac, Library sky blue, Coach indigo, a training day its kind's colour, a moment its own;
  dark mode the same colour, fainter. Asked how the one colour sits: a (one soft glow from the top corner) / b (a straight
  fade from the top into the page, no blobs; recommended, and the board's default meanwhile) / c (a rounded solid band).

**Asked in round 13:** the header a, b or c; and which of the four natural lights (or which together). Next: the last round,
the whole app side by side.

**16. Round 13 answer and the Nike references** (2026-12-08): *"b. i sent you some images from nike training, get inspired
from these"* (eleven Nike Training app and campaign images; not copied to the board or the repo, only their feel taken). Then:
*"what's your own opinion, given what you know about the app?"*

- **Headers b.** One colour per screen, a straight fade from the top into the page. a and c stay in the parts bin.
- **What I took from the references:** soft window light or one side light, a muted palette, black and grey kit with one bold
  colour, the athlete large in the frame, a low camera, real sweat; in the app, full-bleed photo tiles with a white title.
- **Four more Codex samples** in that feel (board copies `img/s1..s4-*.webp`), made-up people, no logos: s1 a white brick loft
  in window light, a woman in a lateral shuffle, burnt-orange top; s2 a window-shadow grid on a pale wall, a man between sets
  holding a hex dumbbell; s3 a charcoal studio with one side light, a woman in a ready stance with a padel racket, burgundy
  leggings; s4 a raw concrete room with hard side light, a man pushing a sled, deep red top. The prompt tail: "premium
  sports-brand training campaign: muted desaturated palette, black and grey training kit with one bold colour accent, natural
  soft directional light, not sunny, no golden hour, realistic skin with a little sweat, shallow depth of field, the athlete
  large in the frame in a dynamic moment, low camera angle", plus the no-logo and made-up-person lines. Two items in What I
  saw on the way, mine to fix in the build: a wavy line on s1's shoe that looks like a brand's mark; s4's dark red top is not
  a palette colour. The board numbers all eight samples (1-4 natural, 5-8 Nike feel) and shows Home with 5, 7, 8 and 6.
- **My view, on the board and to him:** natural window or overcast light for most pictures, the dark studio only for the big
  moments (a cycle done, a record), or the app turns heavy again; black and grey kit with ONE colour, the colour of that
  day's training kind (strength indigo, power orange, conditioning pink, recovery lilac), so a picture matches the app with no
  filter; tennis and padel players, court days on court and gym days in the gym, not bodybuilders; the moments around the
  work (ready stance, breath between sets, chalk), never mid-lift, because a generated picture usually gets some part of the
  form wrong and a coach's app cannot show bad form; the athlete large with one calm side for the words.

**Asked in round 14:** my picture view, yes or what to change; and which of the eight samples fit the app. Next: the last
round, the whole app side by side.

**17. Round 14 answer, a correction of my reading** (2026-12-08): *"you misunderstood me about the light. I don't mind sun
and pictures in the daytime with sunlight. The first pictures were too happy; if it's normal there's no problem. Sometimes
the player can be big, it can be several players or athletes, it can even be ordinary athletes, because I have ordinary
clients too. And the clothes don't have to be black and dark."*

- **The picture rule now:** daytime, sun is fine, true-to-life colour (no sunset orange, nothing oversaturated); the mood
  normal and real, focused or relaxed, never posed grins or advertising-cheerful (that, not the sun, was round 2's fault);
  sometimes one player large in the frame, sometimes two or a group; tennis and padel players AND ordinary clients;
  everyday training clothes in any colour. My "black and grey kit with the kind's colour" and "no sun" are dropped. Kept, not
  contested: the moments around the work, never mid-lift.
- **Four more Codex samples by that rule** (board `img/t1..t4-*.webp`, numbered 9-12), made-up adults, no logos (shoes
  checked): 9 a tennis player large in the frame, sunny hard court, split step; 10 padel doubles, a man and a woman ready at
  the net on a sunny afternoon; 11 an ordinary client in her forties resting by a kettlebell in a sunny neighbourhood gym;
  12 three adults of different ages jogging a warm-up in a park. Home is shown with 9, 10, 12 and 11. The prompt tail: "daytime,
  natural daylight, sunshine is fine, true-to-life colours, not golden-hour orange, not oversaturated; everyday training
  clothes in ordinary colours; natural expressions, focused or relaxed, no posed grins, not advertising-cheerful", plus the
  no-logo lines (now naming stripes, swooshes and wave lines on shoes) and made-up adults, women without head coverings.
  The "red top off the palette" item is gone from What I saw on the way (any colour is fine now).

**Asked in round 15:** do 9-12 feel right, and if not what to change; which of the twelve samples fit the app. Next: the last
round, the whole app side by side.

**18. Round 15 answers: the picture brief is settled** (2026-12-08). In order:
- *"I like the images. Can we improve them or are you happy?"* My critique: 9 centred with no room for the day's name and a
  postcard sky; 10 a pole through the man's leg and two identical demo poses; 11 the best, but the people behind it show
  exercise form; 12 the most stock-like (everyone grinning, shoes matching tops). Four improved versions (board 13-16:
  `img/u1..u4`): the same tennis player moved to one side, a real padel rally with no pole and an ordinary partner, the group
  at the end of a run with real bodies, the same client on a track (a test of keeping one made-up person via Codex's `-i`
  reference image, which works).
- *"No, a fixed cast isn't needed. Of the pictures you made, the woman holding the padel racket is very attractive, the
  woman doing the side lunge is very good, the tennis woman is very good."* His favourites: 7 (charcoal studio, padel
  racket), 5 (window-lit loft, lateral shuffle), 1 (overcast tennis). Marked "محبوب تو" on the board. What they share: one
  person, large in the frame, focused, a simple background, one strong colour in the clothes.
- *"I want ChatGPT to be creative. Don't restrict it much; just tell it its big faults and give it a direction."* The brief is
  now a direction and a few hard rules; setting, light, moment and camera are left to the model.
- *"Can one piece of their clothes always be from our palette?"* Yes: one garment in one of the five app colours, the rest
  ordinary.
- Four samples on that brief (board 17-20, `img/w1..w4`, top of the pictures section, Home shown in them): a tennis player in
  sky blue by a clay court wall after rain, a padel player in orange by the glass at blue dusk, a tennis player on a strength
  day in periwinkle resting on a bench, a client in her fifties in pink by a padel court. His word: *"great."* What I saw:
  left free, all four came out quiet and after the work, three after rain; for the real set each picture's brief names only
  its mood (energetic, quiet, ready) so they don't all look alike.
- **The brief for the real set** (one subject line and one colour per picture, the rest verbatim): "A striking photo for a
  coaching app for tennis and padel players and everyday people who train. Direction: one person large in the frame, focused
  and real, a clean simple background, and a calm side of the frame where a title could sit. One piece of their clothing is
  in the app colour named below, clearly that colour; the rest of the outfit is ordinary. Be creative: choose the setting,
  the light, the moment and the camera yourself, and surprise me. The only hard rules: no logos, brand marks or brand-like
  stripes anywhere, no text and no numbers; a made-up adult who does not resemble any real or famous person; women without
  head coverings; no posed grins or advertising cheerfulness; do not show an exercise mid-repetition, show the moments
  around the work instead. Landscape 3:2." Colours are named with their hex: sky blue 5CC2FF, soft orange FFA552,
  periwinkle 7C83FF, pink FF7EB3, lilac B08CFF.

- *"But the picture's subject has to match the training day's subject, the card's subject, right?"* Yes: every picture belongs
  to one card, and its subject line comes from that card (a training day's kind and focus, a cycle's name and feel, a Library
  category or session, a moment); the garment's colour is that card's kind colour (strength periwinkle, power orange,
  conditioning pink, recovery lilac, habits sky). Only how it is shot is left free. The fixed-cast row is gone from the
  picture plan (no fixed cast).

Next: round 16, his three new asks: the Crew page, the Coach tab's player notes, cycles, outcomes and how the cycles connect
("they go unnoticed"), and the big green monthly-goal and achievements card at the top of Progress.

**Asked in round 16** (2026-12-08, board `board/crew16.py`, `coach17.py`, `prog18.py`, built by three helpers from my spec;
today's screens captured read-only from the demo, the Crew with made-up people drawn by the app's own render functions):
- **The Crew tab** (header pink): a (the same blocks tidied: this week, the race, four "this month" tiles, the Bell; half
  today's 3,400 px) / b (people first: a row of today's faces like stories, ringed in the kind each trained; the weekly things
  as one swipeable card strip, race, Amir's question, Amir's pick, the Open, plus an empty-week invite; the Bell as the main
  body with moment tiles in kind tints; honours move to the month-end moment and Player Pages; about a third of today's
  height; my pick) / c (three tabs: Feed, Board, Challenges). Also a Player Page in b (number tiles in kind tints, the week's
  dots, trophies, a big Cheer button).
- **Notes, cycles, outcomes and the road** (his "they go unnoticed"): a (all in the Coach tab: a pinned cycle card with the
  road and outcomes, notes as tiles with "New") / b (each note comes to the athlete at its moment, on Home or the day: deload
  in week 4, tempo on the first tempo day, rough days when the check-in is low; the Coach tab keeps them as a playbook with
  a summary line and "New"; outcomes go to the Progress card; needs a "when" choice per note in Coach's Box; my pick) / c
  (the road as a vertical journey: each cycle a stop with how it links to the next, the current stop with its aims, outcome
  flags and its notes). Plus the table of when each note shows, and the five-cycle strip.
- **The card at the top of Progress** (today: the green cycle cover, a separate goal card, achievements 800 px lower,
  outcomes closed at the foot): a (one tall card, everything stacked) / b (the month's goal first, big, with its ring, then
  three tiles: lifts up, new badges, outcomes; my pick) / c (a 2x2 scoreboard of big numbers). b is also drawn for no goal
  set (the cycle's first aim takes the place), goal done, the last week, and the cycle done (an outcomes recap and Share).
  All three on Progress's lilac, not green.
- Seven new items in What I saw on the way (first-visit tip boxes push the cards down; no goal = a silent gap; cycle done
  drops Amir's sentence and recaps nothing; a late goal becomes a second card; notes are long prose with no "new"; the
  crew's "your page is here" card repeats; an empty week shows an empty race).

**19. Round 16 answer** (2026-12-08): *"b b b."* The Crew tab is people first (today's faces, the weekly things as one swipe
strip, the Bell as the main body, honours to the month-end moment and Player Pages). Notes come to the athlete at their
moment on Home or the day, the Coach tab keeps them as a playbook with a summary line and "New" (Coach's Box gains a "when"
choice per note), and the cycle's outcomes move to the Progress card. The card at the top of Progress leads with the month's
goal and three tiles (lifts up, new badges, outcomes), with the cycle's first aim in its place when no goal is set. a and c of
each stay in the parts bin. Next: the last round, the whole app side by side with every choice.

- *"Teach the programme-writing skill that a note can come at a special time."* Done (commit 56afda63): `/program-engage`
  gives every card a `summary` (+ `_fa`) and a `when` (start, first-day:tempo, first-day:<exId>, month-start, after-session,
  low-readiness, pain); SCHEMA.md documents both, `check_program.py` warns on a `when` outside the list. The app ignores
  both until the redesign is built.

**Asked in round 16b, the road drawn again** (2026-12-08, board `board/road19.py`, section 3): *"I didn't understand how you
designed the road map and how it gets more attractive."* Fair: in notes b the road was only the five-pill strip; the real
road was direction c, which was not picked. So c's road goes inside b, as Progress's road, right under the Progress card
(the card's "Outcomes 2 of 4" tile, and Home's "Up next" between cycles, open it at the current stop). Drawn beside today's
Game Plan (five rows at the foot of Progress, four of them grey):
- **a, the road with stops (my pick):** a winding path; each cycle a round stop with its picture and its kind colour; the
  travelled part a solid colour line, the road ahead dotted. Under each stop its tagline (what it gave you or gives you).
  The done stop carries "3 of 4 hit"; the current stop is big, with the athlete's face on it, a ring that fills week by week,
  "Week 2 of 5" and its outcome pips; the next stop shows its start date; locked stops are blurred with a lock. The road
  ends at a flag: the roadmap's one big goal ("A full spring season, pain-free and first to the ball", end date).
  Tapping the current stop opens its page: the cycle picture, Amir's one sentence and "Read my whole note", "How it
  connects" (Forge, you move well → Build, you make force → Power, into speed), four outcome flags that fill when hit with
  the proof beside them ("Squat +7.5 kg"), and Amir's notes for this stop as chips. A done stop opens its report (outcomes
  hit, sessions, lifts up, what it gave the next cycle, Share); a locked stop shows its blurred picture and the teaser; the
  flag shows the big goal, set by Amir on day one.
- b (picture cards stacked, one per cycle) and c (one stop at a time, swipe) for comparison.
- What it needs: an outcome "hit" tick in Coach's Box (or suggested by `/cycle-report`), since nothing records it today;
  one new roadmap line for the big goal (+ `_fa`), written by `/program-roadmap` (without it the flag shows the end date);
  a picture per stop from the brief; the taglines already exist. Two new items in What I saw on the way (the road has no
  end and no outcome is ever marked hit; in Farsi the road mirrors).

**20. Round 16b answer** (2026-12-08): *"I liked A, but I really loved C's big pictures."* So the road is a with c's big
pictures: the same winding road line (solid where travelled, dotted ahead), but every stop is a big picture tile instead of
a small round stop, the tiles stepping left and right along the line. The current stop is the biggest and full width (its
picture, "Stop 2 of 5 · Now", the athlete's face, name and tagline, week bar, then a strip with the outcome pips and Open);
the done stop carries "3 of 4 hit"; the next stop its start date; locked stops are blurred with a lock; the road ends at the
dark goal card. The stop page and the done, locked and goal cards stay as drawn, the done card now with a big picture too.
The small-circle road a, and b and c, stay in the parts bin.

**21. The road, final** (2026-12-08, after seeing the above): *"No, I think from the earlier ones let's go with that
direction C."* So the road is c: one stop per screen, a big picture card, swiped; it always opens on the current stop. c's
weak point (the whole road never seen at once) is answered three ways: a small map above the card (the five stops as small
pictures on a line, solid where travelled, dotted ahead, a flag at the end; tap one to jump to it), a line on every card
saying what it builds on and what comes next ("Built on Forge, you move well → next Power, into speed"), and a last card
listing the whole road with today's stop marked and the end date. The current card holds the picture, "Stop 2 of 5 · Now",
the athlete's face, the week bar, the four outcome flags with their proof, the stop's notes and "Amir's note for this stop";
a done card holds its report (outcomes hit, sessions, lifts up, its outcomes, Share); a locked card its blurred picture, the
teaser and what it will build. Everything comes from data the programmes already carry, except the outcome "hit" tick in
Coach's Box. I read his "no" as also covering the roadmap goal line, so the last card works without one and
`/program-roadmap` is unchanged. The winding road (small circles and big tiles) and the stacked cards stay in the parts bin.
In Farsi the map starts on the right and the swipe runs the other way.

**Asked in the last round, the whole app side by side** (2026-12-08, his *"go"*; board `board/whole20.py`, section 3, every
row sliding sideways). Home, the training day and Progress are drawn again with every pick together; every other screen is
the approved frame from its own round, brought in line with one story (Alex, Day 1 Acceleration & Squat Strength, the squat
4 × 6 at effort 7, the newer sample pictures, the rest sheet's −15 s · +15 s · I'm ready):
- A training day: Home (header orange; the four-piece bar; Amir's week card; Next up with its picture; other days sliding;
  the habit tiles), the day (picture, the answered readiness card, black Start with "One set at a time" as a switch and
  "Something feels wrong? Tell Amir", the tempo note at its moment, ring cards in Power and Strength blocks), in session (the
  black bar), rest (the half sheet), finish, after Done, the cycle's big moment.
- The tabs: Progress (the month's goal card, then the road with the current stop, Your numbers, Getting stronger), the
  Library (three tabs, two columns of big category pictures), the Coach tab (Amir's thread and the playbook), the Crew.
- One tap further: the exercise page (How), the readiness card still asking, a Library category, a done stop on the road,
  the Inbox (people only), a Player Page.
- Farsi (Home and the day, mirrored, exercise names in English as now) and dark (Home, the day, Progress).
- A table of all the picks, and three new items in What I saw on the way, all my proposals: the habit tiles take a third of
  Home (about 450 of 1,550 px), so three per row, smaller; four cards stand before the day's first exercise, so a moment's
  note on the day is one black line under Start (the full card stays on Home); in dark mode Amir's black cards become dark
  grey (#2A2C35) everywhere, so his voice stays apart.
Asked: anything to change, or is the design done (then the pictures, on his word, and the build after trust-fixes)?


### Answer 22: pictures after the build, then a final review (2026-12-08)
Amir: the pictures wait until the app is rebuilt in code; then they are generated one by one, each put straight in its
place. Before that, catch the problems: go through every page of the real app for anything not designed, then judge every
design against what the redesign was for (the order a person sees things, the spacing, simple, clear, information that
helps instead of fighting for attention), give a final opinion, then start.

The review is board section 3 (`review21.py`). Measured on the board's own frames:
- My verdict: the palette, mood and most pieces are right; the order of the three main screens is not yet. The main
  action is not always first, some facts are said two or three times, black means both "the main action" and "Amir's
  voice" so the two compete, some text is too small, the spacing is not one scale, and 16 screens or states are not
  designed, seven of them important.
- Order (now vs proposed, block heights measured, a line where a phone's first screen ends): Home's Next up sits 320 px
  down under the week bar and Amir's black card, so Next up goes first and his note folds to one line once read. On the day the
  first exercise is 870 px down (the picture 214, the name block 144, the asking readiness card 644), so the name goes on
  the picture, the readiness card is four rows with "Where?" opening only on soreness or pain, the court as one line, the
  answered card one line, the tempo note one line: the first exercise comes up to about 530. Progress says the cycle and week three times
  and the outcomes twice, and its road card is 439 px: the road card goes compact there, the goal card's third tile
  becomes sessions, and records, body weight and the cabinet come back as three quiet rows.
- Not designed, high: sign-in/loading/error; Guided's set screen; the ⋯ menu and its confirms; "Something feels wrong";
  offline and saved states; empty and between-cycle states; the account and settings sheet (the AR circle). Medium: records
  and body weight; the cabinet; the habits page; share cards; the unit menu. Low (a recolour): the rest games; the
  crew board and "what the crew sees"; the manual and what's new; the cycle archive.
- 22 issues with proposals, among them: Reset off the after-Done screen (only in ⋯, confirmed); "4 weeks in a row" on Home vs "3
  weeks held" on Progress (one number, one name); the Coach tab lost b's black "Reply on WhatsApp"; the Library needs search
  for 457 exercises; done days come before the open day in Other days; every card has a grey i plus a chevron.
- Rules proposed for the build: one big black block per screen, the main action; Amir's voice stays black but small (a line or a
  bubble) unless it is the screen's job (the Coach tab). No text a player must read under 12 px (11 only beside a number).
  One spacing scale, 4 · 8 · 12 · 16 · 24 (12 between cards, 16 inside, 24 between sections).
- Next, on his go: the three main screens drawn again with these fixes beside today's, then the missing screens high
  first, then the rules into the design doc, then the build after trust-fixes, then the pictures one by one.
Asked: start applying it as written, or change anything first?

### Answer 23: "start your fixes" (2026-12-08), step 1: the three main screens drawn again
Board section 3 (`fix22.py`, v 1796696061-bd1e). Each row shows the last round's frame (now) and then the fixed one, with the build rules
applied inside every new frame (one big black block per screen; nothing a player reads under 12 px; spacing 4 · 8 · 12 · 16 · 24):
- Home: Next up first, right under the greeting (from 387 px down to 142); the week as one line, "2 of 4 this week" with
  "4 weeks in a row" beside it, no big number; Amir's note a small black bubble with "Got it", one line once read; the open
  day first in Other days, done days faded; habit tiles three per row; one kind chip on Next up. Home 1,547 → 1,280 px.
- The day: a shorter picture (168 px) with the name below it on white. The review had said "the name on the picture",
  which broke his round-10 pick (text never on the picture), so that is corrected in the review too. The readiness card has four rows, and "Where?"
  opens only on high soreness or pain (drawn on its own). Answered, the card is two lines. Start while the card still asks
  ~1,000 → 612 px; after answering the first exercise 900 → 708 (not the ~530 I estimated). The tempo note is a small black
  bubble. Exercise cards lose the chevron and the grey i; the black i stays only where Amir wrote a reason.
- Progress: the cycle and week only on the road card; the goal card's third tile is sessions 6 of 20; the road card is compact
  (picture, name, week, 2 of 4 outcomes, Open ›, which opens the full stop); "4 weeks in a row" with Home's name; three
  quiet rows (records, body weight, achievements). The goal now says 4 sessions a week (it said 3 while the week has 4).
- Three small fixes: no Reset session after Done; Reply on WhatsApp back under the Coach tab; a search box in the Library.
- Farsi Home and day, dark Home, day and Progress. Next: the seven high missing screens.

### Step 2: the seven high missing screens (2026-12-08)
Board section 3 (`miss23.py`, v 1796696792-db5f). Every element and word is from today's program.html (origin/main,
inventoried by a read-only agent): nothing invented, only ordered and drawn in the picked look with the build rules. One
design per screen, because each applies the language he already chose; real forks go to For later.
- First open: sign-in (picture on top, the words below on white, one black Sign in, the help line); the wrong-password state
  with today's sentence under the boxes; the one-time Welcome as a half sheet signed by Amir (Open Day 1 / Look around first);
  First serve as one row on Home for the first two weeks, and its sheet of five steps; the install offer after the first
  session; No connection (one of the four error screens, same shape, other words); loading.
- One set at a time: only the current set is big (weight, reps, How hard? 6-10), the other sets one small line each, the
  weight box empty with only "Last time" (PRG-2), ‹ Prev and one black "Done · start rest"; the end screen ("Every set
  logged", Finish session / Exit). It never finishes a session by itself.
- The ⋯ menu: today's five items (Pause, One set at a time, Ask Amir about <exercise>, Stop here, Reset), the two that cannot
  be undone apart at the bottom; confirmation stays the app's second tap, never a dialog (Reset turns red for four seconds and
  says what it clears).
- Something feels wrong: today it opens Amir's pain card if his notes have one, else WhatsApp; drawn as a half sheet with
  his card (the words a sample) and one black "Tell me about it". Stop here with Pain shows the same two ways.
- Offline: the after-Done line in its five states (sending, saved on the phone, didn't reach, with your coach, send the
  update), Home's banners (Offline, Heads up, Update) and the new-version toast that never shows during a session.
- Empty and between cycles: week done (a tick card and one Library extra in Next up's place), between cycles (the finished
  cycle, the next road stop, "Message Amir" the only black), roadmap complete (Share the whole road), Progress before the
  first session (the empty card).
- The account sheet: three groups, the app first (language, theme, reminders, install), then you and the crew, then help;
  sign out apart, by second tap, with the waiting-report line. No units here (they live on each weight box).
For later: no rest-day screen exists (a quiet "rest day" card on Home?); today's readiness check also asks stress and overall,
which his round-7 card left out (keep them out?).

### Step 3 (2026-12-08): the medium screens

Board section 3, the same way as step 2: every element and word from today's program.html, ordered with the build rules.
- Personal records: one name (today's header says "Personal Records", its row "Personal records"); the cover (best lift, times
  body weight, how many lifts); a lift due for a retest gets the one black button (Test 5RM), otherwise Log a max is a quiet row
  at the bottom; each lift one line with a small trend line. One lift's page: the New best band with Share first, then the
  numbers, the chart and every entry (each names the set it came from, ✕ to remove). Log a max: weight, reps, How hard? 6-10,
  the live estimate with its grade (how much to trust it), the date, one black Save.
- Body weight: Today's weight with the black Weigh in comes first (today it sits under the numbers), then the chart (dots what
  you weighed, the line the 7-day average, 7 days / 1 month / 3 months), every reading, and Delete all my weight history last,
  red, by second tap.
- Achievements: New first (today Next up leads and the new ones are fourth; a player who came from "2 new" wants those), then
  Next up with its bar, honours and goals side by side, the level medal as one row, then everything with today's filters.
  Each emblem keeps today's five tiers (Ink, Grass, Clay, Night, Champion); one not won yet is grey with "26 of 50". The emblem
  sheet: Share it black, Tell the crew a link.
- The habits page: all of today's, recoloured (the figures, the week table with each habit in its own colour, the five for
  everyone, your own with a switch and ✕, Add one with its chips, at most 3 of your own).
- The share sheet: the preview and the black Share first, the options under it (today Share is last; most people send the
  default). The card is the picture that gets posted, so its words stay on it; the no-text-on-pictures rule is for the app's
  own screens.
- The unit menu: today's three (Kilograms, Pounds, Plates) and its toast with Undo; the numbers never convert, only their unit.
Found on the way: the "Your moments" screen exists in today's app with no door to it (his words live in the Coach tab, the
honours and goals in the cabinet). My proposal: remove it in the build.

### Answer 24 (2026-12-08): the three questions before the build

1. Stress and Overall: *"remove them."* The readiness check asks sleep, energy, soreness and pain (the court line comes from
   the Court Log, not a question); old rows keep their values for the coach.
2. A rest-day card: no. *"The athletes choose which day they do the training on; we don't tell them to rest"* (his words,
   translated). The same as SES-17: Home never names a rest day. My proposal broke it; it is withdrawn.
3. "Your moments": he asked where its contents would be seen. Answer: he removed it himself on 2026-10-25 ("remove your
   moments"); only the dead screen is left in the code. His short lines are in the Coach tab, marks and achievements on the
   cabinet's shelves, the month's honours and done goals under Honours and goals. The build removes the screen and keeps
   `momentsList()`, which the cabinet's Goals read. Recorded in `02-build-rules.md` §6.
Then the coordinating session checked the answers against the code: answer 1 is a coaching-rule change. REC-2's day score is
the mean of sleep, energy, stress and overall, its thresholds were simulated on those four, and the coach's run-of-low-days
flag reads stress; without them no day turns amber or red. So answer 1 is on hold and asked again: keep all five questions in a
compact card (my pick), or change REC-2 as its own step later. Answers 2 and 3 stand.
