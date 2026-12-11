# Redesign 03: the pictures the app needs

**Status (2026-12-08):** settled: Amir has said yes to all of it (the count, the one shape, the cut, the reuse, the profile rule).
**All 61 files are made and in `assets/art/`** under their final names, wired to nothing yet (58 generated with Codex on
2026-12-08, 8 of them made again with effort the same day; 3 samples exported from their originals; *Generated*, below). He asked on 2026-12-08: *"start designing the
pictures the app needs, with their sizes"*. The pictures go into the app only after the redesign's code is built
(`02-build-rules.md` §8, stage 9: code first, then the pictures one by one, each put in its place).
**Board:** <https://claude.ai/artifact/QPaEyv1K4zeTPHqspCJizu> (private to Amir, Farsi; source
[`board/pictures03.html`](board/pictures03.html), its stand-in pictures are the round-2 to round-15 samples, carried by the
published board and not in the repo): v4 (2026-12-08): the 13 old box shapes beside the one 2:1 shape in its four sizes, the
three masters with the strip and the face box each file gets, eleven phones at their real width and height (360 × 800 ·
390 × 844 · 430 × 932, so the fold shows) with every picture in place, and the Library list marking the 17 shared pictures.

Sources: the rounds and answers in [`01-three-directions.md`](01-three-directions.md) (picture rule: answers 15-18; the road:
answers 20-21), the build rules in [`02-build-rules.md`](02-build-rules.md) (rule 4, §3, §9 D), the board frames in
[`board/`](board/) (`fix22.py`, `miss23.py`, `med24.py`, `road19.py`, `lib6.py`, `mom8.py`, `flow4.py`, `msg10.py`), today's
wiring in `program.html` (`APP_ART`, `dayArtSrc()`, `PLACE_ART`, `TPS_ART`) and [`IMAGES.md`](../../IMAGES.md) §0.

## The count

| Phase | What | Files | New | Already there | Other |
|---|---|---:|---:|---:|---|
| 1 | Training-day pictures: 8 kinds of day × 2 versions, plus test day | 17 | 15 | 2 | who sees A comes from the profile |
| 1 | Cycle pictures (the road, the cycle-done moment, the Coach thread) | 10 | 10 | | the course's 4 block covers point at these |
| 1 | Sign-in | 1 | 1 | | |
| 1 | Amir's photo (S56) | 1 | | 1 | `assets/img/coach.jpg` as it is (his answer) |
| **1** | **What athletes see every week** | **29** | **26** | **3** | |
| 2 | Library categories (one per row, the main size) | 7 | 7 | | |
| 2 | Library workouts, one each (his round-6 ask) | 43 | 25 | 1 (w1) | 17 share a phase-1 picture |
| **2** | **The Library** | **50** | **32** | **1** | **17 shared** |
| | **Total: 79 places, 62 files** | **79** | **58** | **4** | **17 shared** |

Expect about one retry in five, so about 67 generations in all, through Codex on his ChatGPT plan (no Higgsfield credits).

Nothing else on the new screens takes a generated picture: the habit tiles, the big moments other than a finished cycle
(achievements, marks, levels, the month's goal), the new-best band, the roadmap-complete card, the week-done card use the glossy objects (round 3)
(the Library's read rows did too, until Amir, 2026-12-11: *"Pictures on the rows"*: each row now shows its article's own still
life, a 4:3 copy in `assets/tps/thumb/` made by `scripts/build_tps_thumbs.py`); the finish screen uses the day's own picture; the Crew and the Inbox show
people's own photos; articles and tests keep the course's still lifes (round 2 plan: "keep today's still lifes").

## The picture rule (Amir, 2026-12-07/08)

- Daytime; sun is fine; true-to-life colour (no sunset orange, nothing oversaturated).
- The mood normal and real, focused or relaxed. Never posed grins or advertising-cheerful.
- Sometimes one player large in the frame, sometimes two or a group. Tennis and padel players AND ordinary clients. Everyday
  training clothes in any colour, with one garment in the card's app colour (answer 18): strength periwinkle `#7C83FF`, power
  orange `#FFA552`, conditioning pink `#FF7EB3`, recovery lilac `#B08CFF`, habits sky `#5CC2FF`.
- Every picture belongs to one card, and its subject comes from that card (answer 18). Only how it is shot is left to the model.
- Moments around the work, never mid-lift or exercise technique.
- Made-up adults: no look-alikes of real or famous people, no generated children. Women without head coverings.
- No real logos (shoes included: no stripes, swooshes or wave lines). No words or numbers in a picture (S57). Every object
  belongs where it stands (S59). Plain shoes (S60).
- No fixed cast (answer 18): each picture is its own made-up person.
- **The `/image` skill disagrees, and the redesign wins:** its program.html look (no people, a green-black grade, the subject on
  the right) was IMAGES.md §0's rule; Amir's redesign answers replaced it. These pictures get no grade, only a resize.

## One shape everywhere (Amir, 2026-12-08)

Plan v1 had 13 box shapes, from almost square (the Library tile) to a 2.6:1 strip (the workout card), and every box had a fixed
height, so one picture was cut five ways and cut again differently on every phone width. Amir, 2026-12-08: *"as far as
possible one picture should have the same size in different places; it gives the app a more consistent structure"*, and on my
proposal: *"yes, fix it"*. So:

- **Every picture in the app is 2:1.** In CSS a picture box is `aspect-ratio: 2 / 1` with a width, never a fixed height, so the
  box keeps its shape on every phone and shows exactly the same part of the picture on a 360, 390 or 430 px phone.
- **The file is 2:1 itself.** Codex makes a 3:2 landscape (1536×1024); the export cuts the 2:1 strip once (the full width and
  75% of the height, moved up or down to show the picture best, *The cut* below) and saves that. The box then shows the whole file: nothing is
  cropped in the app, and what is judged before it ships is exactly what players see.
- **One download per picture.** `sw.js` caches `/assets/` by URL, so Next up, the day's top, the finish screen, Home's row
  and the share card all come from the same file.

Four sizes of the one shape, plus circles (the wide size added on his second answer: *"if somewhere the same picture can grow
edge to edge, do it"*):

| Size | At 390 (360 · 430) | Where |
|---|---|---|
| **Wide** (edge to edge) | the phone's width × half: **390 × 195** (360 × 180 · 430 × 215), square corners, under the status bar | the top of every page opened from a card: the training day, the finish screen, a category page, a workout page; and the two big screens: the cycle-done moment and sign-in |
| **Main** (a card) | the content width × half: **358 × 179** (328 × 164 · 398 × 199), corners 22 | every picture in a list or feed: Home's Next up · Progress's road card · the road, one stop per screen · between cycles (the finished cycle, Up next) · the Library's category cards, one per row · the workout cards (and "Train it" at an article's end) |
| **Row** | **240 × 120**, fixed | Home's other days, the sliding row (one and a half cards show; the swipe shows the rest) |
| **Thread** | 84% of the column: **300 × 150** | the Coach tab's "new cycle" bubble, the cycle's name under the picture |
| **Circle** | 26 to 72 px | Amir's photo as it is (26, 30, 40, 56, 72); the road's small map (36 for the stop in view, 26 for the others), cut to the picture's face box (*The cut*, below) |
| **Share card** | a **1080 × 540** band | the picture on the share card (story and post), the card's words below it |

The rule between the two big sizes: **a card in a list is Main; the top of the page it opens is Wide.** Same shape, so the same
part of the picture shows, and tapping Next up can grow the card to the edges as the day page opens (round 11: what you touched
answers). A picture never sits under the status bar: the page's colour strip holds the clock, and the picture starts below it.

What changed from plan v1, and its cost:
- No fade: the page tops are edge to edge but stop square at their bottom edge, and the words start below on the page.
- The Library's 7 categories are **one per row** at the main size instead of two columns (two columns at 2:1 would be 173 × 86).
  Each picture is bigger than the old tile; the list is longer (about 230 px a category).
- The workout cards are 179 tall instead of 140.
- The road card shows no peek of the next stop; the small map above it shows where you are and that it swipes.

Exports:

| Set | File | Covers | Budget |
|---|---|---|---|
| Phase 1 (days, cycles, sign-in) | **1200 × 600** WebP, quality about 72, no metadata | 3x of the main size and 2.8x of the wide size on a 430 phone, and the 1080 share band | ≤ 55 KB (a busy group scene ≤ 70 KB) |
| Phase 2 (Library) | **900 × 450** WebP, same settings | 2.5x of the main size, 2.3x of the wide (3x adds about 40% more bytes on Iran's internet for little) | ≤ 35 KB (a group ≤ 45 KB) |
| Amir's photo | `assets/img/coach.jpg` as it is (800 × 800), the file every circle of his already uses | | no change |

A player who trains four days a week downloads about 250 KB of pictures once (four day pictures, one cycle picture, his photo).
The whole set is about 3 MB, most of it Library pictures that load only when their category is opened.

**The cut (Amir, 2026-12-08: *"cut so the picture's content shows at its best; in the circles especially, if there is a person,
their face shows, or the subject is clearer"*):**
- The strip is chosen by eye for each picture, never left at the middle: the whole head with a little room above it, the hands
  and the object that tell the story (racket, bar, band), and as little empty floor as the picture allows. Its position is
  written down with the picture (`strip`, the top edge as a % of the master's height) so a re-export gives the same file.
- Every picture also gets a **face box** (`face: [x, y, size]`, the centre and the side of a square, in % of the file): the head
  and shoulders, with the face always inside it, in its upper half (Amir: *"you can cut a bigger circle; not only the face, the
  face should be in it"*). With two or more people, the face nearest the middle; with no
  person, the subject itself (the ball, the cone, the bar). Circles show that square, not the middle of the picture: in CSS
  `background-size` and `background-position` from the box, the same file and no extra download.
- Both are judged at the smallest size they take: the strip at the row size (240 × 120) or on the road card under its words,
  the face box at 26 px.
- Circles are in two places only: the road's small map (on Progress and on the road page, one circle per cycle, 36 px for the
  stop in view and 26 px for the others) and Amir's own photo (as it is).

**What follows for every picture (the safe zone):**
- The whole width shows, so the rule is about height: the face and shoulders inside the strip with room above the head, and
  nothing important at the very top or bottom of the 3:2 master (the strip drops 25% of the height).
- Both top corners stay calm: the back button (or ✕) sits on the picture top-left in English, top-right in Farsi; on the road
  card the "Now" tag and the athlete's face sit there.
- Nothing important at the bottom centre: the finish tick (58 px) and the cycle moment's emblem (76 px) sit half on it.
- Pictures are **never mirrored**.
- **Cycle pictures only:** the face in the upper half of the strip and its bottom third plain (floor, court, wall, grass), for
  the road card's white words and scrim (rule 4's one exception).

## Phase 1: what athletes see every week (29)

### Training-day pictures (17)

Every row: made 3:2 (1536×1024), file 2:1 1200×600 WebP ≤ 55 KB, shown in the main size (Next up, the day's top, the finish
screen), the row and the share card. Route: Codex (`codex.cmd exec`, see *How each picture is made*). Focus: the face, in the middle half.

**Which day gets which.** The day's kind is today's `dayImageCategory()` (lower, upper, power, conditioning, core, recovery,
fullbody, default); a day's `art` word still wins, and a test day takes `testday`. Each kind has two versions: **A** at a club
(a tennis or padel player, a club gym or a court) and **B** everyday (an ordinary client, at home, in a park or a neighbourhood
gym, little kit). **Who sees which comes from the athlete's profile** (Amir, 2026-12-08: *"a tennis or padel player can see a
normal person, but a normal person who doesn't play tennis may not like to see them … let it be connected to the athlete
profile"*): the `sport:` line of the profile block (`program-design/PROFILE.md`), which he sets when the programme is written
and which is not the `aim:` line, since a tennis player can train for muscle with no tennis goal.
- **Plays tennis or padel** (`sport:` tennis, padel or both): a day whose `place` is `home` takes B; any other day takes A; and if
  the same file already showed on an earlier day of the same week, the day takes the other version, so Home's row never shows
  one picture twice (a three-day full-body week shows A, B, A).
- **Plays neither** (any other `sport:`, or none): every day takes B. A repeat in the same week takes the next everyday picture
  not shown that week: default-b, then full-body-b, then any B. A tennis or padel player is never shown to them on a day.
- A programme without the field yet behaves as a player's (today's mix) until its next assemble. The colour is the kind the build gives the day: lower, upper, core, full body and
default are strength (periwinkle), power is power & speed (orange), conditioning pink, recovery lilac. `PLACE_ART` (the
course's gym, court and home still lifes) leaves the day cover: the A/B rule takes its job.

| # | File (`assets/art/days/`) | Shows | Who | Colour | Mood | Reuse (Step 0) |
|---|---|---|---|---|---|---|
| D1 | `lower-a-v1.webp` | A tennis player resting on a gym bench between sets, dumbbells at her feet, her racket leaning on the bench | one woman, tennis | periwinkle | quiet | **sample w3** (round 15, board 19), original `.codex/generated_images/01a2531f-6779-…` |
| D2 | `lower-b-v1.webp` | A man in his forties in a small garage gym after a set, hands on hips, getting his breath back | one man, everyday | periwinkle | real, breathing | generate |
| D3 | `upper-a-v1.webp` | A padel player chalking his hands at a club gym before a pulling set, racket bag on the bench behind | one man, padel | periwinkle | focused | generate |
| D4 | `upper-b-v1.webp` | A woman in her thirties on her living-room floor right after a set of push-ups, sitting back on her heels, a resistance band loose in one hand, flushed and breathing hard (effort round, 2026-12-08; was "sitting on her floor by a window, a band over her shoulder") | one woman, everyday (P5) | periwinkle | flushed, proud | generate |
| D5 | `power-a-v1.webp` | A padel player straight after an explosive set by the court glass, chest heaving, sweat through his shirt, gripping his racket (effort round, 2026-12-08; was sample w2, standing calm by the glass) | one man, padel (P1) | orange | fired up | generate (sample w2 kept with the originals) |
| D6 | `power-b-v1.webp` | A woman in a quick lateral shuffle in a white-brick loft, window light | one woman, everyday | orange (rust: a shade deeper than ours) | energetic | **sample s1** (round 13, board 5, one of his three favourites), original `01a2530f-dc16-…` |
| D7 | `conditioning-a-v1.webp` | Two tennis players walking back to the baseline together between sprints, talking | pair, tennis | pink | spent, real | generate |
| D8 | `conditioning-b-v1.webp` | A woman in her fifties right after a hard run interval, leaning on a park railing, eyes shut, breathing hard, her shirt dark with sweat (effort round, 2026-12-08; was sample w4, sitting by a padel court) | one woman, everyday (P2) | pink | spent, real | generate (sample w4 kept with the originals) |
| D9 | `core-a-v1.webp` | A tennis player flat on his back on a gym mat after his last core set, a forearm across his forehead, sweat through his shirt, his racket and balls by the wall (effort round, 2026-12-08; was "sitting on a mat between core sets") | one man, tennis (P3) | periwinkle | spent | generate |
| D10 | `core-b-v1.webp` | Two friends sitting on mats in a park, sharing a water bottle after a core circuit | pair, everyday | periwinkle | relaxed | generate |
| D11 | `recovery-a-v1.webp` | A padel player on the courtside bench pulling on a warm top after the session | one woman, padel | lilac | relaxed | generate |
| D12 | `recovery-b-v1.webp` | A man in his sixties at his open balcony door, a rolled-up mat under his arm, morning | one man, everyday | lilac | calm | generate |
| D13 | `fullbody-a-v1.webp` | A tennis player behind a loaded sled on the gym's turf lane, hands on hips, breathing hard, sweat through his shirt, his racket bag on the bench (effort round, 2026-12-08; before that "rolling his shoulders between a kettlebell and a box", itself the fix for a near-twin of C1) | one man, tennis (P4) | periwinkle | breathing hard, determined | generate |
| D14 | `fullbody-b-v1.webp` | Three adults of different ages at a neighbourhood gym between stations, talking | group, everyday | periwinkle (one of them) | relaxed | generate |
| D15 | `default-a-v1.webp` | A tennis player tying her plain shoes on the courtside bench before the session | one woman, tennis | periwinkle | ready | generate |
| D16 | `default-b-v1.webp` | A woman in her forties filling her bottle at a gym water fountain | one woman, everyday | periwinkle | real | generate |
| D18 | `lower-c-v1.webp` | A second everyday lower-body picture (2026-12-11): a woman's dumbbell hip thrust at the top, upper back on a flat bench against her sofa, in her living room. A week with two everyday lower days shows B, then C (`APP_ART.dayC`); a home day that still repeats tries full-body-b (a garage) before default-b (a gym) | one woman, everyday (P13) | periwinkle | effort | generated (pictures/LOG.md) |
| D17 | `testday-v1.webp` | A tennis player by a row of cones on a hard court, about to start a test, a partner waiting at the far cone | pair, tennis | orange | concentrating | generate (no tape measure: it carries numbers) |

### Cycle pictures (10)

Every row: made 3:2, file 2:1 1200×600 WebP ≤ 55 KB, shown in the main size (the road card, the road, between cycles, the
cycle-done moment), the thread, the road's small map and the share card. File names go to `-v2` because `-v1` is shipped
(`sw.js` caches by URL). The kind and colour per family: bedrock is the foundation (habits sky, as the board's Forge stop),
iron and build strength, armour and reset recovery, voltage, spring and brakes power, engine and peak conditioning. The course's
four block covers (`APP_ART.covers`) point at families instead of their own still lifes: first-light → bedrock, morning-load →
build, full-acceleration → voltage, under-lights → peak (0 new pictures). **Everyone sees the road, so the cycles follow the
profile rule too:** the gym families (bedrock, iron, build, armour) and engine and reset show people with no racket and no court,
who fit any athlete; the four court families (voltage, spring, brakes, peak) are sport-performance cycles that a player who
plays neither rarely gets, and if one ever does, that cycle gets an everyday version then. Composition: the face in the upper half, the bottom
third plain.

**Women's versions (2026-12-11, Amir: "keep both", "by gender, automatic"):** a family can have a second picture with a woman, shown to an
athlete whose programme says `athlete.sex: "female"` (`APP_ART.cyclesF` and `faceF` in `program.html`); everyone else keeps the family's
picture. So far iron (`iron-v3`, P13, a trap bar deadlift) and voltage (`voltage-v3`, P14, a medicine ball thrown at a tennis practice wall).
A new one is made only where a family's picture is a man, and goes in [`pictures/LOG.md`](pictures/LOG.md) → *Women's versions*.

| # | File (`assets/art/cycles/`) | Shows | Who | Colour | Mood | Reuse |
|---|---|---|---|---|---|---|
| C1 | `bedrock-v2.webp` | A woman in her thirties walking into a quiet gym in the morning for one of her first sessions, a bottle in her hand | one woman, everyday | sky | calm, ready | generate (sample w1, its picture until now, moves to W34) |
| C2 | `iron-v2.webp` | A bald man in his late thirties with a short beard at a loaded barbell in a rack, both hands resting on the bar, looking down at it before a heavy set; no racket in the picture (was "chalk on his hands": a near-twin of D3, 2026-12-08) | one man, everyday | periwinkle | serious | generate |
| C3 | `build-v3.webp` | A strong woman who has just set two heavy kettlebells down on a dark gym floor after a long carry, wiping the sweat off her forehead with the back of her wrist, her top dark with sweat; no barbell, no rack (effort round, 2026-12-08; was "stepping away from a cable machine"; redo, 2026-12-08, Amir: C3 ro dobare besaz; build-v2, a woman belting up beside a squat rack, was a near-twin of C2's barbell in a rack, kept unwired) | one woman, everyday (P6) | periwinkle | spent, proud | generate |
| C4 | `armour-v2.webp` | A man in his forties at a gym, sitting on a bench with a resistance band looped in his hand | one man, everyday | lilac | determined | generate |
| C5 | `voltage-v2.webp` | A tennis player beside a court wall holding a medicine ball at his hip, about to throw | one man, tennis | orange | energetic | generate |
| C6 | `spring-v2.webp` | A padel player light on her toes at the back of the court, ready | one woman, padel | orange | ready | generate |
| C7 | `brakes-v2.webp` | A tennis player just pulled up from a hard sprint on a clay court, low on bent knees, one hand on the clay, a long slide mark behind him (effort round, 2026-12-08; was "standing at the corner, looking back") | one man, tennis (P7) | orange | fierce, breathing hard | generate |
| C8 | `engine-v2.webp` | Three adults finishing a run on a park path, walking it off | group, everyday | pink (one of them) | spent, real | generate |
| C9 | `reset-v2.webp` | A woman in her thirties sitting on a low park wall after an easy walk | one woman, everyday | lilac | relaxed | generate |
| C10 | `peak-v2.webp` | A tennis player at the baseline about to serve, the ball in her hand, sweat on her face, eyes on the far court (effort round, 2026-12-08; was "walking on to a match court") | one woman, tennis (P8) | pink | fierce focus | generate |

### Sign-in and Amir (2)

| # | File | Shows | Who | Box | Reuse |
|---|---|---|---|---|---|
| S1 | `assets/art/start/signin-v1.webp` (1200×600, ≤ 55 KB) | Two people walking out of a gym together after a session, talking: a padel player with her racket bag on her shoulder and an everyday client in his fifties (the first screen everyone sees, so both kinds of athlete are in it) | pair, mixed | main | generate (one garment orange) |
| S2 | `assets/img/coach.jpg` (800×800, as it is) | Amir's own photo, in natural colour (S56); every circle of his already uses this file | Amir | circles | **as it is** (his answer, 2026-12-08: no crop) |

## Phase 2: the Library (50)

Every row: made 3:2 (1536×1024), file 2:1 900×450 WebP ≤ 35 KB. Categories and workouts both show in the main size: a category
on its card (one per row) and its page's top, a workout on its card (and "Train it") and its page's top. The colour is the category's (`lib6.py`): Strength
periwinkle, On court orange, Conditioning pink, Mobility and Recovery lilac, Breath sky, Care pink. The banner's path lives in
the database (`public.library_categories.banner`) with `workouts/index.json` as the offline fallback; change both. Workouts get
a new `image` field the same way. Today's 13 `sessions-*` and `read-*` banners retire with it.

**17 workouts share a phase-1 picture (Amir, 2026-12-08: *"we make the pictures for the days, the cycles and the entrance, and
these can be reused once for the Library workouts, if it's suitable"*).** Each day, cycle or sign-in picture serves at most one
workout, and only where it fits: the garment is already the category's colour, and the picture shows the same kind of moment
(the padel player chalking up before an upper-body set is Serve Armour's picture; the three runners walking it off are Open
Road's). The workout's `image` points at the phase-1 file (`assets/art/days/…` or `cycles/…`, 1200 × 600), which a player has
often cached already. The rows below say **Shares Dn/Cn**. Left unshared, because no workout fits them in colour and moment: D2,
D13, D14, D15, D16, C1, C2, C3, C5, C10 and sign-in. The 7 category pictures stay their own, and W34 takes sample w1. The
Library is the same for everyone: a workout made for the court shows the court.

### Categories (7, `assets/art/library/cat-<id>-v1.webp`)

| # | Category | Shows | Who |
|---|---|---|---|
| L1 | Strength | Two people sharing a rack at a bright club gym, a tennis player and an everyday client, talking between sets | pair |
| L2 | On court | Three players walking on to a padel court with their rackets at the start of a session | group |
| L3 | Conditioning | Two runners on a park path catching their breath after hill sprints | pair |
| L4 | Mobility | Two friends on a rooftop in daylight between mobility moves: she stands with a foam roller under her arm, he sits on a mat looking up at her, talking (was "two friends on mats, chatting": a near-twin of D10, 2026-12-08) | pair |
| L5 | Recovery | A tennis player lying on the grass beside the court, eyes closed, racket on his chest | one man, tennis |
| L6 | Breath | A woman sitting on a low wall by the sea in the morning, eyes closed, one slow breath | one woman, everyday |
| L7 | Care | A man in his fifties on a park bench, a hand on his knee, a walking path behind him | one man, everyday |

### Workouts (43, `assets/art/workouts/<workout-id>-v1.webp`)

| # | Workout (id) | Shows | Who |
|---|---|---|---|
| W1 | Full-Body Power (`full-body-power`) | **Shares D1** (`days/lower-a-v1.webp`): A tennis player resting on a gym bench between sets, dumbbells at her feet, her racket leaning on the bench | one woman, tennis |
| W2 | Serve Armour (`push-pull-pump`) | **Shares D3** (`days/upper-a-v1.webp`): A padel player chalking his hands at a club gym before a pulling set, racket bag on the bench behind | one man, padel |
| W3 | Banded Lower Burner (`bodyweight-band-strength`) | **Shares D4** (`days/upper-b-v1.webp`): A woman in her thirties on her living-room floor right after a set of push-ups, sitting back on her heels, a resistance band loose in one hand, flushed and breathing hard | one woman, everyday |
| W4 | Ground Work (`bodyweight-strength`) | **Shares D10** (`days/core-b-v1.webp`): Two friends sitting on mats in a park, sharing a water bottle after a core circuit | pair, everyday |
| W5 | Torque (`trunk-and-rotation`) | **Shares D9** (`days/core-a-v1.webp`): A tennis player flat on his back on a gym mat after his last core set, a forearm across his forehead, sweat through his shirt, his racket and balls by the wall | one man, tennis |
| W6 | Tennis Warm-Up Routine (`tennis-warm-up-routine`) | **Shares D17** (`days/testday-v1.webp`): A tennis player by a row of cones on a hard court, about to start a test, a partner waiting at the far cone | pair, tennis |
| W7 | First-Step Speed (`first-step-speed`) | **Shares C6** (`cycles/spring-v2.webp`): A padel player light on her toes at the back of the court, ready | one woman, padel |
| W8 | Cut & Recover (`change-of-direction`) | **Shares C7** (`cycles/brakes-v2.webp`): A tennis player just pulled up from a hard sprint on a clay court, low on bent knees, one hand on the clay, a long slide mark behind him | one man, tennis |
| W9 | Split Second (`reactive-agility`) | One player holding a tennis ball out at arm's length, another watching it, ready to react | pair, tennis |
| W10 | Landing Gear (`landing-and-springs`) | A padel player light on his toes on the grass beside the court after a set of jumps | one man, padel |
| W11 | Off the Mark (`first-two-steps`) | **Shares D6** (`days/power-b-v1.webp`): A woman in a quick lateral shuffle in a white-brick loft, window light | one woman, everyday |
| W12 | Hard Stop (`braking-and-cuts`) | **Shares D5** (`days/power-a-v1.webp`): A padel player straight after an explosive set by the court glass, chest heaving, sweat through his shirt, gripping his racket | one man, padel |
| W13 | Eyes First (`read-and-react`) | A padel player watching a ball come off the back glass, racket ready | one man, padel |
| W14 | Engine Builder (`engine-builder`) | A man in his fifties sitting up on a stationary bike at a neighbourhood gym, towel on the bars, easy | one man, everyday |
| W15 | Rolling Start (`run-warm-up`) | A woman in her thirties on a running track, loosening her arms before an easy run | one woman, everyday |
| W16 | Floor Engine (`bodyweight-intervals`) | A tennis player sitting on a studio floor against the wall after short hard intervals | one man, tennis |
| W17 | Open Road (`steady-run`) | **Shares C8** (`cycles/engine-v2.webp`): Three adults finishing a run on a park path, walking it off | group, everyday |
| W18 | Hold the Line (`threshold-intervals`) | A tennis player on an exercise bike between intervals, head down, hands on the bars | one woman, tennis |
| W19 | Deep Water (`long-rally-intervals`) | **Shares D8** (`days/conditioning-b-v1.webp`): A woman in her fifties right after a hard run interval, leaning on a park railing, eyes shut, breathing hard, her shirt dark with sweat | one woman, everyday |
| W20 | Deuce Point (`repeat-effort`) | **Shares D7** (`days/conditioning-a-v1.webp`): Two tennis players walking back to the baseline together between sprints, talking | pair, tennis |
| W21 | Daily Mobility Flow (`daily-flow`) | A tennis player sitting relaxed on a mat by a window before her flow | one woman, tennis |
| W22 | Low and Wide (`hips-and-groin`) | A padel player sitting on the grass beside the court, knees out, chatting to someone off frame | one man, padel |
| W23 | Green Light (`everyday-mobility`) | **Shares D12** (`days/recovery-b-v1.webp`): A man in his sixties at his open balcony door, a rolled-up mat under his arm, morning | one man, everyday |
| W24 | Wide Ball (`wide-stance-hips`) | A tennis player at the wide edge of a court, low, just after reaching a wide ball | one woman, tennis |
| W25 | Open The Cage (`thoracic-and-shoulder`) | **Shares C4** (`cycles/armour-v2.webp`): A man in his forties at a club, sitting on a bench with a resistance band looped in his hand | one man, padel |
| W26 | Brake Pads (`ankles-and-calves`) | A man in his forties sitting on a park step, rubbing his calf | one man, everyday |
| W27 | Reset & Roll (`reset-roll`) | A tennis player sitting on a foam roller on the gym floor, towel round his neck | one man, tennis |
| W28 | Long Holds (`static-stretch`) | A woman in her fifties sitting cross-legged on a mat at home, eyes closed, unhurried | one woman, everyday |
| W29 | Turnaround (`between-matches`) | **Shares D11** (`days/recovery-a-v1.webp`): A padel player on the courtside bench pulling on a warm top after the session | one woman, padel |
| W30 | Hotel Floor (`travel-holds`) | A tennis player on a towel on a hotel-room floor, her suitcase open by the bed | one woman, tennis |
| W31 | The Morning After (`day-after`) | A man in his thirties walking slowly down his street in the morning, stiff but moving | one man, everyday |
| W32 | Night Shift (`evening-release`) | A padel player on his living-room floor in late-afternoon light, a roller and a massage ball by the sofa | one man, padel |
| W33 | Talking Pace (`day-after-match`) | **Shares C9** (`cycles/reset-v2.webp`): A woman in her thirties sitting on a low park wall after an easy walk | one woman, everyday |
| W34 | Final Whistle (`post-competition`) | **Sample w1** (made, board 17; until now bedrock's): A tennis player by a clay court's wall after rain, racket at her side, calm | one woman, tennis |
| W35 | Switch Off (`stress-reset`) | A man in his thirties sitting on his balcony, eyes closed, a hand on his chest | one man, everyday |
| W36 | Lights Out (`pre-sleep`) | A woman sitting on her bed in a dim room, curtains half drawn, winding down | one woman, everyday |
| W37 | Steady Spine (`lower-back`) | A man in his fifties walking in a park, a hand on his lower back, unhurried | one man, everyday |
| W38 | First Light (`morning-back`) | A woman in her forties on the edge of her bed in morning light, about to stand | one woman, everyday |
| W39 | Racket Arm (`racket-arm`) | A tennis player on the courtside bench rubbing his forearm, racket across his knees | one man, tennis |
| W40 | Iron Back (`back-under-load`) | A padel player standing tall at the gym with one kettlebell by her side, about to walk | one woman, padel |
| W41 | Shoulder Brake (`shoulder-endurance`) | A tennis player in her forties by a fence with a light band tied to it, a hand on her shoulder | one woman, tennis |
| W42 | Forearm Forge (`forearm-loading`) | A padel player standing in a small gym between sets, a light dumbbell hanging loose in one hand, looking at his forearm (was "on a bench with a light dumbbell on his knee": a near-twin of W39 in the same Care list, 2026-12-08) | one man, padel |
| W43 | Quiet Knee (`knee-and-achilles-loading`) | A woman in her sixties at the foot of a flight of outdoor steps, a hand on the rail, ready | one woman, everyday |
| W44 | Four Walls (`squash-warm-up`, added 2026-12-11) | **Move round:** ghosting, the deep lunge into a front corner of a squash court, a shadow drop shot, the red line on the front wall behind | one man, squash (P4) |

The mix, counted from the tables over the 61 different pictures of people (plus Amir's photo): 25 of one woman, 25 of one man
and 11 of a pair or group; 21 tennis, 11 padel, 28 everyday, 1 mixed; ages from the twenties to the sixties. Many of his players are Iranian, so many of the made-up faces may look it; the set is mixed. Mood words vary (quiet,
ready, energetic, spent, relaxed) so the set does not come out all quiet and after rain (answer 18's warning).

## How each picture is made

**The prompt:** the brief Amir settled in answer 18, verbatim, with the picture's own subject, mood and colour, plus the
family's one composition line. "One person" becomes "two people" or "a small group" where the row says so; the closing hard
rules add daytime, plain shoes and objects in their place (his 2026-12-08 rule).

```
A striking photo for a coaching app for tennis and padel players and everyday people who train. Direction: one person large
in the frame, focused and real, a clean simple background. One piece of their clothing is in the app colour named below,
clearly that colour; the rest of the outfit is ordinary. Be creative: choose the setting, the light, the moment and the camera
yourself, and surprise me. The only hard rules: daytime, natural true-to-life colour, not golden-hour orange, not
oversaturated; no logos, brand marks or brand-like stripes, swooshes or wave lines anywhere, shoes included; no text and no
numbers; a made-up adult who does not resemble any real or famous person; women without head coverings; no posed grins or
advertising cheerfulness; do not show an exercise mid-repetition, show the moments around the work instead; every object
belongs where it stands. Landscape 3:2.
Subject: <the row's "Shows">. Who: <the row's "Who">. Mood: <the row's mood>. App colour: <name> <hex>.
<composition line>
```

Composition lines: **day and workout pictures** "Keep the face and shoulders in the middle of the frame, away from every edge;
the picture is cut to a wide 2:1 strip, so leave room above the head." **Cycle pictures** "Keep the face in the upper half of the frame; the bottom third is
plain and calm, where white words will sit." **Categories and sign-in** as the day pictures.

**Effort and the cast** (Amir, 2026-12-08, after the first set: *"lets generate images that need a bit more intensity, and is
more related to training and mood"*, agreeing to the four changes below):

1. **The mood follows the kind of day.** Strength, power, conditioning, core, full-body and test pictures, and their cycles,
   show **effort**: the second just after (breathing hard, sweat through the shirt, flushed, hands on hips or knees, flat on
   the mat) or the second just before (belt tightened, chalked, eyes on the bar or the far court). Recovery, mobility, breath
   and care stay calm, with the brief above. Effort pictures use this brief instead (the hard rules are the same, the
   no-mid-repetition rule is said as "just ended or about to begin"):
   ```
   A striking photo for a coaching app for tennis and padel players and everyday people who train hard. Direction: one person
   large in the frame, in the middle of a hard session: intense, physical and real, the setting simple. Real effort shows:
   sweat on the face and soaking through the shirt, flushed skin, breathing hard, a set jaw, eyes locked on something. The
   effort has just ended or is about to begin: nobody is mid-repetition. One piece of their clothing is in the app colour
   named below, clearly that colour; the rest of the outfit is ordinary. Crisp daylight with real shadows and a little more
   contrast. Be creative with the camera. The only hard rules: <as above>; nobody looks into the camera. Landscape 3:2.
   Subject: … Who: <kind>: <the cast member>. Mood: … App colour: … <composition line, with the Generated lessons>
   ```
2. **A cast, not "a made-up adult".** Codex left alone makes the same two people (a dark-haired man with short curls and
   stubble, a dark-haired woman with her hair up), and the first set shows it. Every new picture names one of these twelve
   made-up people in its Who line, and one person appears at most three times in the whole set:

   | | Who | Plays |
   |---|---|---|
   | P1 | a lean man in his late twenties, short buzz cut, light stubble, olive skin | padel |
   | P2 | a wiry, tanned woman in her fifties, short grey pixie cut | neither |
   | P3 | a broad-shouldered man in his early thirties, straight black hair short at the sides, trimmed black beard | tennis |
   | P4 | a fair-skinned man in his early twenties, short reddish-brown hair, freckles | tennis |
   | P5 | a woman in her thirties, shoulder-length straight chestnut hair worn loose, light freckles | neither |
   | P6 | a strong woman in her forties, black hair in a single long braid | neither |
   | P7 | a man in his late thirties, closely cropped greying hair, short grey-black beard | tennis |
   | P8 | a woman in her mid-twenties, dark brown skin, short natural curls | tennis |
   | P9 | a lean man in his late fifties, white hair, white moustache | neither |
   | P10 | a woman in her early sixties, silver hair in a short bob | neither |
   | P11 | a heavier-built man in his late thirties, short black hair, full black beard | neither |
   | P12 | a woman in her late thirties, black hair in a sharp chin-length bob | padel |
   | P13 | a strong woman in her early forties, olive skin, dark wavy hair in a low ponytail (added 2026-12-11: every woman above was used three to five times) | neither |
   | P14 | a woman in her early thirties, light brown skin, long dark hair in a high ponytail (added 2026-12-11) | tennis |
3. **A place at most three times.** The white gym wall with a window and a dumbbell rack is in about fifteen of the first set;
   from now on a setting (that wall, a park path, a court bench, a living-room floor) appears at most three times in the set.
4. **Batches of eight at most,** then the whole-set sheet before the next batch: every near-twin of the first set was seen
   there, and four subjects were made twice because the sheet came late.

**The route: Codex on his ChatGPT plan** (the `reference-codex-image-generation` memory), one picture per call, one by one:

```
cmd /c "codex.cmd exec -s workspace-write --skip-git-repo-check -C <scratchpad>\gen "Use your image generation tool to make ONE landscape 1536x1024 image from the brief below, save it as <file>.png in the current directory, and change nothing else. <brief>""
```

About 1-2 minutes each, so the whole set is two to three hours of generation spread over several sittings; if the plan's
image limit stops a run, it waits for the limit to reset. Higgsfield (1 credit a picture) is the fallback only with his yes.

**Judging, before a picture goes in:** look at it whole and zoomed (shoes, rackets, hands, faces, logos, numbers, an object out
of place); judge it as its 2:1 strip, at the main size and at the smallest size it takes (the row, 240 × 120, for a day picture; the
road card with its words for a cycle picture);
put it on the whole-set sheet in app order to catch near-twins (the `/image` skill's step 4); then set its strip and face box (*The cut*), export
it with one shared script (`scripts/export_app_art.py`, written on the first day of generation: resize, WebP, strip metadata;
no grade, a saturation cap only for a picture that comes out loud), and put it in its place. Every winner and its prompt go in
the `/image` skill's `LEDGER.md`, and IMAGES.md §0 is rewritten for the new set when the first phase ships.

**Order:** the redesign's code first (stage 1-8). Then, one by one: three day pictures as a first look for Amir (D2, D3, D7),
the rest of the day pictures, the cycle pictures, sign-in and his photo; then the Library, category by category (Strength, On
court, Conditioning, Mobility, Recovery, Breath, Care: each category's tile, then its new workouts; the 18 shared ones are
already made by then).

## Generated (2026-12-08)

Amir: *"when you are done, start generating the images using codex"*; after the first look at D2, D3 and D7: *"i like these 3.
continue"*. All 56 new pictures were made with Codex (`codex exec`, his ChatGPT plan), each judged on its own (the original
with the strip marked, the wide and row sizes at 2x, the circles at 72, 36 and 26 px, zooms for marks and hands) and then on
whole-set sheets in app order. With the 5 samples cut from their Codex originals, **the 61 files are in `assets/art/`**
(`days/`, `cycles/`, `start/`, `library/`, `workouts/`; Amir, 2026-12-08: *"just put them somewhere so we can use them in the
app"*). They are on the live site and **wired to nothing yet**: the redesign's code points at them (stage 9). Each file's path,
strip, face box and note: [`pictures/LOG.md`](pictures/LOG.md); the exact prompts:
[`pictures/prompts.json`](pictures/prompts.json).

- **The files are final:** phase 1 at 1200 × 600, the Library at 900 × 450, WebP, no metadata, no grade, cut on the 2:1 strip
  chosen by eye. Wiring them needs no export step, so `scripts/export_app_art.py` is only needed to redo one; the script that
  cut them (`export.py`, with `retouch.py` and the sheet tools) is with the originals.
- **Downloaded once per phone** (Amir: *"the images should download once and on next times reload from storage, because
  clients are Iranian"*): already how `sw.js` serves every `/assets/art/` file, cache-first in `art-aap-v1`, which no `CACHE`
  bump deletes, and installed apps ask the browser to keep their storage. A picture is fetched the first time it is shown,
  then always from the phone. So a picture never changes at its path: a redo is a new `-vN` file.
- **The originals** (1536 × 1024 PNGs, the 12 rejects, the before-retouch copies, `judged.json`, the judging sheets):
  `%USERPROFILE%\OneDrive\Pictures\AA redesign pictures 2026-12-08\`, outside the repo; most are also in
  `.codex/generated_images/` (`codex-originals.json` there).
- **Sizes:** every phase-1 file under 55 KB but C8 (three people on a leafy park path), 63 KB at quality 50 and softened a
  little: inside the busy group-scene ceiling (70 KB). Every Library file under 35 KB.
- **Painted out** (small logo-like marks; the original kept as `<ID>-orig.png`): D9 (wristband), D17 (both socks), C8 (a chest
  and a shorts mark).
- **Four subjects changed** when the whole-set sheet showed a near-twin (each row above says what it was): D13 (twin of C1),
  C2 (twin of D3), L4 (twin of D10), W42 (twin of W39 in the same Care list). Re-runs on the same subject: D15, D16, C1, C7
  (the head at the very top or the moment at the very bottom, so no strip held it), C8 (legs fogged), L6 and W26 (a racket
  beside an everyday person), W41 (a taut band read as mid-repetition).
- **For Amir to look at** (kept; his call): W14 and W18 are both a pink bike in Conditioning (both are bike workouts); Mobility
  has three seated men in lilac (W22, W25 = C4, W26); D1, D16 and C4 have the head close to the top (an editorial crop).
- **The effort round** (the same day, his *"a bit more intensity, and more related to training and mood"*; the rules in *How
  each picture is made* → *Effort and the cast*): 8 calm pictures where the day is hard work were made again, each with its own
  cast member: D4 (P5), D5 (P1), D8 (P2), D9 (P3), D13 (P4), C3 (P6), C7 (P7), C10 (P8). D5 and D8 were samples w2 and w4,
  so the set now has 58 new files and 3 samples. The five Library workouts that share them (W3, W5, W8, W12, W19) follow. D4
  and C3 were made twice (a startled face; the head at the very top). C7's shoe had a small mark painted out. The files
  replace the calm ones at the same paths, which no app has ever loaded; the calm versions stay with the originals (`calm/`).

**What Codex taught** (add these lines to every prompt in this route; the `/image` skill's `LEDGER.md` gets them at placement):

1. The face **and the hands** sit in the middle band; the top and bottom eighths of the frame are cut. The top of the head
   about a fifth of the way down. Codex otherwise puts heads at the very top and the moment at the very bottom.
2. "Nobody looks into the camera."
3. An everyday person: "No racket, no racket bag and no sports kit for any sport anywhere in the picture: this person does not
   play tennis or padel." Without it Codex adds a racket, because the brief's first line names tennis and padel.
4. A cycle picture: "the bottom third of the frame shows ordinary plain ground (the floor, the path or the court surface),
   nothing faded or blurred". "Plain" alone fogged the legs.
5. When the whole body must show: "shot from further back: whole figure about half the height".
6. Never a band or a weight held under tension: it reads as mid-repetition. A weight hangs loose or rests.
7. Every near-twin was caught on the whole-set sheet, none on a single picture.

## The move round (2026-12-08)

Amir, after the Nike Training Club look: Library pictures show the workout's own move and kit, cropped tight, with faces,
warmth and effort; then *"the same thing applies to my day cards, because it should kind of shows what we are gonna train …
as well as cycles"* and *"keep generating and learn from them untill you are done"*. This round lifts the old rule against
showing the move mid-repetition, for Library, day and cycle pictures: **the picture shows the move**, mid-rep, good technique,
the kit in full view.

**Made, and in `assets/art/` since Amir's *"im ok with them / prepare for app"* (the same day):** 29 Library pictures (one per workout in the order the stage 6 Library needs), 11
day pictures (lower, upper, core, power, conditioning, full body, recovery, two of a kind where the app rotates) and 4 cycle
pictures (bedrock, armour, engine, spring), plus two tests (serve-armour, low-and-wide). Originals, briefs, each picture's cut
(`cuts.json`) and the sheet tool: `%USERPROFILE%\OneDrive\Pictures\AA redesign pictures 2026-12-08\move-round\`. They are new files beside the old ones (31 `workouts/`, including the two tests, 11 `days/*-v2`, 4 `cycles/*-v3`;
every path, cut, face box and size in [`pictures/LOG.md`](pictures/LOG.md) → *The move round*, the briefs in `prompts.json`
as `<ID>-move`), and the app shows none of them until its map names them. **To wire:** days and cycles, point `APP_ART` in
`program.html` at the new names and faces (`dayArtPick()` builds `<kind>-<a|b>-v1`, so the day files need a per-file version:
`power-b`, `conditioning-b`, `fullbody-a` and `default-*` stay `-v1`); workouts, stage 6 reads `workouts/<id>-vN`.

**Remade when close or unsure** (Amir: *"if you are unsure or if the images are too close, generate another and see if you
like it"*): lights-out became child's pose (it was legs up the wall, final-whistle's twin), spring became a first step out of
the split step (it was a lateral bound, hard-stop's twin), iron-back got the dowel truly along the spine. Brake-pads and
quiet-knee were tried again and the old ones won; they stay on a window cut, the person a little smaller than the rest.

**What the move round taught** (on top of *What Codex taught* above):

1. **Name the camera distance and the person's size.** "Three or four metres away; the person fills about two thirds of the
   height, the head well clear of the top edge." Without it Codex puts a tiny person in a big room.
2. **The cut is chosen per picture and recorded,** never assumed to be the middle: `cuts.json` holds a fraction (0 = top of
   the picture, 0.5 = middle) or, for a picture where the person came out small, a 2:1 window `[x, y, w]` in the original's
   pixels (w at least the file's width, so nothing is upscaled). Every sheet shows the recorded cut, never a default.
3. **A 2:1 strip keeps only the middle two thirds of a 3:2 picture.** A standing move whose story is in the feet (calf raise,
   tibialis raise) cannot also have the head near the top: "fill the frame" put the head at the very top; "the whole person
   inside the middle sixty percent" made them tiny. The middle road is the window cut.
4. **Lying moves say exactly what touches the ground** and nothing else: "head, shoulders and back flat on the towel, hips
   close to the wall, both legs straight up the wall". Plus "the camera low, side-on, the whole body across the frame's width".
5. **Equipment moves say how the kit sits on the body:** a dowel hinge came out with the dowel across the back until the brief
   said "lying flat along her back, following the line of her spine, touching the back of the head, between the shoulder blades
   and the tailbone; one hand behind the neck, the other behind the lower back". A small weight needs the camera close.
6. **A pose already made is named as one to avoid,** or Codex copies it (spring came out as hard stop's twin the first time).
7. **Batches of eight to fourteen, four at a time,** then a sheet; about a third of each batch was remade once, none twice
   after the brief said distance, contacts and kit.

## What retires, what stays

- Retire from `APP_ART` when the new pictures are placed: the 8 day pictures, 10 cycle pictures, the 7 moment pictures (finish
  1-3, new best 1-3, welcome: the finish screen now uses the day's picture, the new-best band a trophy, the Welcome sheet his
  photo) and the 13 Library banners; `PLACE_ART`'s three rooms and the test-day still life leave the day cover. The files stay
  in the repo until a check shows nothing else loads them (the homepages load `assets/days/lower.webp`, not these).
- Stay as they are: the course's lesson and test covers on articles, lessons and test guides (`TPS_ART`), and the start and
  locked pages for a buyer.

## Notes for the build (the redesign session)

- One picture shape: `aspect-ratio: 2 / 1`, never a fixed height; the main size is the content width, the row 240 px, the thread
  84% of the column (*One shape everywhere*). One shared class for all of them.
- The files are 2:1 already, so a box needs no `object-position`. Circles use the picture's face box (`face: [x, y, size]` per
  art entry): `background-size` and `background-position` from it, so the face fills the circle.
- Wide at the top of a page opened from a card (day, finish, category, workout) and on the cycle-done moment and sign-in;
  Main for cards in lists. No picture under the status bar, no fade. The board's v1 frames drew other covers; v3 is the one
  to build.
- The Library's categories one per row at the main size.
- The thread's "new cycle" bubble puts the cycle's name under the picture, not on it (rule 4).
- The A/B rule for day pictures, above; `PLACE_ART` leaves the day cover.
- Library: a new `image` field per workout, in the database and in the offline fallback, as the banners are.
- Who sees the club pictures: the profile block lives in the coach-only coaching log, which the athlete app cannot read, so
  `/program-assemble` copies its `sport:` line into the programme it publishes as one new field the app reads (for example
  `plays: "tennis" | "padel" | "both" | "none"`, written into `SCHEMA.md` with the build), and the day-picture rule reads it
  (*Which day gets which*). A programme without it behaves as a player's.

## Questions for Amir (answers recorded here)

1. The count: 79 pictures (29 weekly, 50 Library), 73 of them new. Yes, or what to change?
2. The everyday clients: with the A/B rule, a client who trains in a gym sees mostly the A pictures (tennis and padel players).
   Should an everyday client see the everyday version first (it needs one line in their programme saying they are not a
   tennis or padel player), or is the mix fine as it is?
3. Your photo: crop it from today's `coach.jpg` (black top, dark grey background, face only), or will you send a newer photo
   in natural colour?

**Answers:**
- *(asked by Amir, not one of the three, 2026-12-08)* "As far as possible one picture should have the same size in different
  places, so the app's structure is more consistent. You cut one picture five ways now; what do you think?" I agreed and
  proposed one 2:1 shape with a main size of 358 × 179, a 240 × 120 row and a 300 × 150 thread bubble, the file itself 2:1, and
  asked whether the Library's categories go one per row (my pick) or stay two columns with a second 3:2 shape. His answer:
  "yes fix it here so i can see". Applied: *One shape everywhere*, the categories one per row (my pick, as he did not choose),
  and board v2.
- *(2026-12-08, his next message)* The cut: "cut so the content shows at its best; in the circles especially, the person's face,
  or the subject clearer". Applied: *The cut* (a strip chosen by eye per picture, a face box for the circles); the board's
  samples now show it.
- Edge to edge: "if somewhere the same picture can grow edge to edge, do it; what do you think?" My view: yes, at the top of
  every page opened from a card and on the two big screens, cards in lists. Applied as the **Wide** size (390 × 195).
- Question 1: **"yes, the count is good"**: 79.
- Question 2: he did not understand it. Asked again in plain words: an everyday client who trains in a gym (no tennis, no
  padel) sees mostly pictures of tennis and padel players under the A/B rule. Should they see the everyday pictures first? The
  app could tell from the line above the programme's name (`sport.badge`, e.g. "🎾 Tennis Performance"): no tennis and no padel
  in it means the everyday pictures. His answer: **"a tennis or padel player can see a normal person, but a normal person who
  doesn't play tennis may not like to see them. When we write programmes I can say whether they play tennis or padel, because
  someone can be a tennis player but not working on tennis performance. Let it be connected to the athlete profile."**
  Applied: the profile's `sport:` line decides (*Which day gets which*); a player who plays neither sees only everyday day
  pictures; the gym cycles show no racket and bedrock gets a new everyday picture (w1 moves to Final Whistle); sign-in shows
  both kinds of athlete. 79 places, 62 files, 56 new, 17 shared.
- *(2026-12-08, his next message)* **"ok good, keep all three changes"** (the gym cycles without a racket and bedrock's new
  everyday picture, w1 on Final Whistle, sign-in with both kinds of athlete). And for later: **"if we create a cycle that needs
  a picture, I'll generate an image, same as a workout"**: a new cycle family, a court cycle that reaches a client who plays
  neither, or a new Library workout gets its own picture when it is created, through the same route (*How each picture is
  made*), one picture at a time with his yes. When the pictures go in, `/workout` and the cycle skills get that step.
- **All questions answered. The plan is settled:** 79 places, 62 files, 56 new. Next: the redesign's code (stages 1-8), then
  the pictures one by one, starting with D2, D3 and D7 as his first look.
- Question 3: **"no need to crop my photo"**: `coach.jpg` stays as it is, the file the app already uses in every circle of his.
  The plan's count stays 79: 73 new, 6 already there (5 samples and his photo).
- *(2026-12-08, his next message)* Reuse: "we make the pictures for the days, the cycles and the entrance, and these can be
  reused once for the Library workouts, if it's suitable". Applied: 18 workouts share a phase-1 picture (same colour, same kind
  of moment), so the app's 79 places take 61 files, 55 of them new (23 in phase 1, 32 in the Library); about 66 generations.
- Circles: "you can cut a bigger circle; not only the face, the face should be in it. Where do we need these circles?" Applied:
  the face box is the head and shoulders with the face inside. Answered: the road's small map and his own photo, nowhere else.
