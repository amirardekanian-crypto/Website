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
