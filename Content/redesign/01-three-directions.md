# Redesign 01 — three directions for the athlete app's look

**Board:** <https://claude.ai/artifact/UStoVL1UTmuZKU486cCq1M> (private to Amir; Farsi, with English phone mockups and one
right-to-left Farsi mockup). **Made:** 2026-12-07. **Source:** `board/build.py` + `board/tokens.py` in this folder
(`python build.py` writes `out/index.html`; it expects the stand-in pictures in `out/img/`, copied from `assets/art/` and three
demo screenshots. `out/` is not committed: the artifact holds the published page).

**Status:** waiting for Amir's pick. Nothing is built. Building waits until the trust-fixes session's bug fixes are live.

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

*(to be recorded: direction letter, any parts from another direction, picture plan yes/no and the cast question.)*
