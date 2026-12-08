# Redesign 03: the pictures the app needs

**Status (2026-12-08):** a plan. Nothing is generated. Amir asked on 2026-12-08: *"start designing the pictures the app needs,
with their sizes"*. Generation starts only after his yes to the counts below, and the pictures go into the app only after the
redesign's code is built (`02-build-rules.md` §8, stage 9: code first, then the pictures one by one, each put in its place).
**Board:** <https://claude.ai/artifact/QPaEyv1K4zeTPHqspCJizu> (private to Amir, Farsi; source
[`board/pictures03.html`](board/pictures03.html), its stand-in pictures are the round-2 to round-15 samples, carried by the published board and not in the repo): every box drawn at
its real size inside the new frames, with the sample pictures standing in, a phone-width switch (360 · 390 · 430) that shows
what each crop keeps, and the three masters with every crop window drawn on them.

Sources: the rounds and answers in [`01-three-directions.md`](01-three-directions.md) (picture rule: answers 15-18; the road:
answers 20-21), the build rules in [`02-build-rules.md`](02-build-rules.md) (rule 4, §3, §9 D), the board frames in
[`board/`](board/) (`fix22.py`, `miss23.py`, `med24.py`, `road19.py`, `lib6.py`, `mom8.py`, `flow4.py`, `msg10.py`), today's
wiring in `program.html` (`APP_ART`, `dayArtSrc()`, `PLACE_ART`, `TPS_ART`) and [`IMAGES.md`](../../IMAGES.md) §0.

## The count

| Phase | What | Files | New | Reused samples | Other |
|---|---|---:|---:|---:|---|
| 1 | Training-day pictures: 8 kinds of day × 2 versions, plus test day | 17 | 13 | 4 | |
| 1 | Cycle pictures (the road, the cycle-done moment, the Coach thread) | 10 | 9 | 1 | the course's 4 block covers point at these |
| 1 | Sign-in | 1 | 1 | | |
| 1 | Amir's photo (S56) | 1 | | | a crop of `assets/img/coach.jpg` |
| **1** | **What athletes see every week** | **29** | **23** | **5** | **1 crop** |
| 2 | Library categories (the very big tiles) | 7 | 7 | | |
| 2 | Library workouts, one each (his round-6 ask) | 43 | 43 | | |
| **2** | **The Library** | **50** | **50** | | |
| | **Total** | **79** | **73** | **5** | **1** |

Expect about one retry in five, so about 90 generations in all, through Codex on his ChatGPT plan (no Higgsfield credits).

Nothing else on the new screens takes a generated picture: the habit tiles, the big moments other than a finished cycle
(achievements, marks, levels, the month's goal), the new-best band, the roadmap-complete card, the week-done card and the
Library's read rows use the glossy objects (round 3); the finish screen uses the day's own picture; the Crew and the Inbox show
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

## One picture, many boxes

Each picture is made once as a 3:2 landscape master (Codex returns 1536×1024) and exported as **one file**. Every box that
shows it crops that one file with `object-fit: cover`, so a phone downloads it once (`sw.js` caches `/assets/` by URL) and
Next up, the day's cover, the finish screen and the share card all come from the same download. Each file gets a **focus
point** (x% y%, written when the picture is placed), used as `object-position` in every box.

Exports:

| Set | File | Covers | Budget |
|---|---|---|---|
| Phase 1 (days, cycles, sign-in) | 1200×800 WebP, quality about 72, no metadata | 3x in every box, and the 1080-wide share card | ≤ 70 KB (a busy group scene ≤ 90 KB) |
| Phase 2 (Library) | 900×600 WebP, same settings | 2x in every box (3x adds little and costs about 40% more bytes on Iran's internet) | ≤ 45 KB (a group ≤ 60 KB) |
| Amir's photo | 240×240 WebP | 3x of the largest circle (72 px) | ≤ 15 KB |

A player who trains four days a week downloads about 300 KB of pictures once (four day pictures, one cycle picture, his photo).
The whole set is about 4 MB, most of it Library pictures that load only when their category is opened.

## The boxes (at a 390 px phone, 16 px side gutter, content 358 px)

Heights are fixed; widths follow the phone. "Kept" is how much of the 3:2 master stays visible: of its height when the box is
wider than 3:2, of its width when it is narrower. The three numbers are a 360, 390 and 430 px phone.

| Box | Screen · place | Picture | CSS box at 390 | 2x / 3x px | Kept (360 · 390 · 430) | What sits on or over it |
|---|---|---|---|---|---|---|
| B1 | Home · Next up, picture on top of the white card | day | 358 × 190, top corners 22 | 716×380 / 1074×570 | height 87% · 80% · 72% | nothing: the kind chip and the play button are on the white card |
| B2 | Home · Other days, sliding tiles | day | 168 × 120 (fixed width) | 336×240 / 504×360 | width 93% at every phone | a done tick top-left (top-right in Farsi); a done day at 55% opacity |
| B3 | The training day · cover | day | 390 × 170 full bleed; fades into the page from 70% down | 780×340 / 1170×510 | height 71% · 65% · 59% | the status bar; the back button (36 px) top-left, top-right in Farsi |
| B4 | Finish screen · top | day | 390 × 200 full bleed | 780×400 / 1170×600 | height 83% · 77% · 70% | the big tick (58 px) at the bottom centre, half on the picture |
| B5 | Share card (story and post) | day or cycle | a 1080 × 720 band on top of the card | 1080×720 | the whole width | the card's words, below the picture (share cards keep their words) |
| B6 | Progress · the road card, compact | cycle | 358 × 150; dark scrim from 30% down | 716×300 / 1074×450 | height 69% · 63% · 57% | **the one place words sit on a picture** (rule 4): name, line and week bar bottom-left (bottom-right in Farsi), "Now · stop 2 of 5" top-left, the athlete's face top-right |
| B7 | The road · one stop per screen | cycle | 314 × 190 (a 14 px peek and 8 px gap each side) | 628×380 / 942×570 | height 100% · 91% · 81% | the same words as B6, larger |
| B8 | The road · small map | cycle | a 36 px circle (the stop in view), 26 px for the others | 72 / 108 | a square at the focus point | a tick or a lock badge |
| B9 | The road · locked stop | cycle | as B7, grey and blurred | | as B7 | a lock; the teaser below |
| B10 | Cycle done · big moment | cycle | 390 × 230 full bleed | 780×460 / 1170×690 | height 96% · 88% · 80% | ✕ top-right; the white card covers the bottom 30 px and its emblem (76 px) the bottom centre |
| B11 | Coach tab · Amir's thread, "new cycle" bubble | cycle | 300 × 140 (84% of the column), words under the picture | 600×280 / 900×420 | height 76% · 70% · 63% | nothing. The board drew the name on it; rule 4 moves it under the picture |
| B12 | Home · between cycles, the finished cycle | cycle | 358 × 140, words under it on white | 716×280 / 1074×420 | height 64% · 59% · 53% | nothing |
| B13 | Home · between cycles, Up next | cycle | the B7 card | | | as B7 |
| B14 | Sign-in · top | sign-in | 390 × 220 full bleed; fades into the page from 70% down | 780×440 / 1170×660 | height 92% · 85% · 77% | the status bar |
| B15 | Library · category tiles, two columns | category | 173 × 180 (12 px between) | 346×360 / 519×540 | width 59% · 64% · 72% | nothing: name and count below on the white card |
| B16 | Library · a category's page, top | category | 390 × 190 full bleed | 780×380 / 1170×570 | height 79% · 73% · 66% | the back button top-left |
| B17 | Library · workout card (category page; "Train it" at an article's end) | workout | 358 × 140 | 716×280 / 1074×420 | height 64% · 59% · 53% | nothing: name, plain line, minutes and kit below |
| B18 | A workout's page · top (a workout page is a training day, round 6) | workout | 390 × 170 full bleed, as B3 | 780×340 / 1170×510 | height 71% · 65% · 59% | the back button |
| B19 | Amir's face: the week-note bubble, the thread, the Inbox, the Coach tab's head, the Welcome sheet | Amir | circles of 26, 30, 40, 56 and 72 px | 144 / 216 | his face only | none |

**What follows for every picture (the safe zone):**
- The face and shoulders sit in the **middle half of the height** (B17 at 430 px keeps only 53% of it) and the **middle 58% of
  the width** (B15 at 360 px), around the focus point.
- Both top corners stay calm: the back button is top-left in English and top-right in Farsi, and the status bar is above.
- Pictures are **never mirrored**: no words sit beside a subject except on the road card, and there the whole bottom third is
  kept calm, so the Farsi card (words bottom-right) works as well as the English one.
- **Cycle pictures only:** the face in the upper half, the bottom third plain (floor, court, wall, grass) for the road card's
  white words and scrim; nothing important in the bottom centre (the moment's emblem).

## Phase 1: what athletes see every week (29)

### Training-day pictures (17)

Every row: 3:2, master 1536×1024, file 1200×800 WebP ≤ 70 KB, shown in B1-B5 (and B18's twin for Library workouts uses its
own picture). Route: Codex (`codex.cmd exec`, see *How each picture is made*). Focus: the face, in the middle half.

**Which day gets which.** The day's kind is today's `dayImageCategory()` (lower, upper, power, conditioning, core, recovery,
fullbody, default); a day's `art` word still wins, and a test day takes `testday`. Each kind has two versions: **A** at a club
(a tennis or padel player, a club gym or a court) and **B** everyday (an ordinary client, at home, in a park or a neighbourhood
gym, little kit). A day whose `place` is `home` takes B; any other day takes A; and if the same file is already showing on an
earlier day of the same week, the day takes the other version, so Home's sliding row never shows the same picture twice in a
row (a three-day full-body week shows A, B, A). The colour is the kind the build gives the day: lower, upper, core, full body and
default are strength (periwinkle), power is power & speed (orange), conditioning pink, recovery lilac. `PLACE_ART` (the
course's gym, court and home still lifes) leaves the day cover: the A/B rule takes its job.

| # | File (`assets/art/days/`) | Shows | Who | Colour | Mood | Reuse (Step 0) |
|---|---|---|---|---|---|---|
| D1 | `lower-a-v1.webp` | A tennis player resting on a gym bench between sets, dumbbells at her feet, her racket leaning on the bench | one woman, tennis | periwinkle | quiet | **sample w3** (round 15, board 19), original `.codex/generated_images/01a2531f-6779-…` |
| D2 | `lower-b-v1.webp` | A man in his forties in a small garage gym after a set, hands on hips, getting his breath back | one man, everyday | periwinkle | real, breathing | generate |
| D3 | `upper-a-v1.webp` | A padel player chalking his hands at a club gym before a pulling set, racket bag on the bench behind | one man, padel | periwinkle | focused | generate |
| D4 | `upper-b-v1.webp` | A woman in her thirties sitting on her living-room floor by a window, a resistance band over her shoulder | one woman, everyday | periwinkle | quiet | generate |
| D5 | `power-a-v1.webp` | A padel player by the court glass, racket in hand, between explosive sets | one man, padel | orange | ready | **sample w2** (board 18), original `01a2531f-65f4-…` |
| D6 | `power-b-v1.webp` | A woman in a quick lateral shuffle in a white-brick loft, window light | one woman, everyday | orange (rust: a shade deeper than ours) | energetic | **sample s1** (round 13, board 5, one of his three favourites), original `01a2530f-dc16-…` |
| D7 | `conditioning-a-v1.webp` | Two tennis players walking back to the baseline together between sprints, talking | pair, tennis | pink | spent, real | generate |
| D8 | `conditioning-b-v1.webp` | A woman in her fifties sitting by a padel court after a hard session | one woman, everyday | pink | quiet | **sample w4** (board 20), original `01a2531f-6903-…` |
| D9 | `core-a-v1.webp` | A tennis player sitting on a mat at the club gym between core sets, forearms on his knees | one man, tennis | periwinkle | focused | generate |
| D10 | `core-b-v1.webp` | Two friends sitting on mats in a park, sharing a water bottle after a core circuit | pair, everyday | periwinkle | relaxed | generate |
| D11 | `recovery-a-v1.webp` | A padel player on the courtside bench pulling on a warm top after the session | one woman, padel | lilac | relaxed | generate |
| D12 | `recovery-b-v1.webp` | A man in his sixties at his open balcony door, a rolled-up mat under his arm, morning | one man, everyday | lilac | calm | generate |
| D13 | `fullbody-a-v1.webp` | A tennis player walking into the club gym with his bag in the morning | one man, tennis | periwinkle | ready | generate |
| D14 | `fullbody-b-v1.webp` | Three adults of different ages at a neighbourhood gym between stations, talking | group, everyday | periwinkle (one of them) | relaxed | generate |
| D15 | `default-a-v1.webp` | A tennis player tying her plain shoes on the courtside bench before the session | one woman, tennis | periwinkle | ready | generate |
| D16 | `default-b-v1.webp` | A woman in her forties filling her bottle at a gym water fountain | one woman, everyday | periwinkle | real | generate |
| D17 | `testday-v1.webp` | A tennis player by a row of cones on a hard court, about to start a test, a partner waiting at the far cone | pair, tennis | orange | concentrating | generate (no tape measure: it carries numbers) |

### Cycle pictures (10)

Every row: 3:2, file 1200×800 WebP ≤ 70 KB, shown in B5-B13. File names go to `-v2` because `-v1` is shipped
(`sw.js` caches by URL). The kind and colour per family: bedrock is the foundation (habits sky, as the board's Forge stop),
iron and build strength, armour and reset recovery, voltage, spring and brakes power, engine and peak conditioning. The course's
four block covers (`APP_ART.covers`) point at families instead of their own still lifes: first-light → bedrock, morning-load →
build, full-acceleration → voltage, under-lights → peak (0 new pictures). Composition: the face in the upper half, the bottom
third plain.

| # | File (`assets/art/cycles/`) | Shows | Who | Colour | Mood | Reuse |
|---|---|---|---|---|---|---|
| C1 | `bedrock-v2.webp` | A tennis player by a clay court's wall after rain, racket at her side | one woman, tennis | sky | calm | **sample w1** (board 17), original `01a2531f-658c-…` |
| C2 | `iron-v2.webp` | A padel player by a loaded rack at a club gym, chalk on his hands, before a heavy set | one man, padel | periwinkle | serious | generate |
| C3 | `build-v2.webp` | A tennis player stepping away from a cable machine, towel over her shoulder | one woman, tennis | periwinkle | steady | generate |
| C4 | `armour-v2.webp` | A man in his forties at a club, sitting on a bench with a resistance band looped in his hand | one man, padel | lilac | determined | generate |
| C5 | `voltage-v2.webp` | A tennis player beside a court wall holding a medicine ball at his hip, about to throw | one man, tennis | orange | energetic | generate |
| C6 | `spring-v2.webp` | A padel player light on her toes at the back of the court, ready | one woman, padel | orange | ready | generate |
| C7 | `brakes-v2.webp` | A tennis player standing at the corner of a clay court, a long slide mark at his feet, looking back | one man, tennis | orange | focused | generate |
| C8 | `engine-v2.webp` | Three adults finishing a run on a park path, walking it off | group, everyday | pink (one of them) | spent, real | generate |
| C9 | `reset-v2.webp` | A woman in her thirties sitting on a low park wall after an easy walk | one woman, everyday | lilac | relaxed | generate |
| C10 | `peak-v2.webp` | A tennis player walking on to a match court, bag over her shoulder | one woman, tennis | pink | focused | generate |

### Sign-in and Amir (2)

| # | File | Shows | Who | Box | Reuse |
|---|---|---|---|---|---|
| S1 | `assets/art/start/signin-v1.webp` (1200×800, ≤ 70 KB) | A man and a woman walking off a padel court together after a session, rackets in hand, talking | pair, padel | B14 | generate (one garment orange) |
| S2 | `assets/img/amir-face-v1.webp` (240×240, ≤ 15 KB) | Amir's face in natural colour, cropped above the chest so the printed word COACH is out (S56, S57) | Amir | B19 | **crop of `assets/img/coach.jpg`** (800×800, natural colour already; the green came from a CSS tint in today's Coach tab) |

## Phase 2: the Library (50)

Every row: 3:2, master 1536×1024, file 900×600 WebP ≤ 45 KB. Categories show in B15 and B16 (keep the subject central: the
tile keeps 59% of the width); workouts in B17 and B18 (and "Train it", B17). The colour is the category's (`lib6.py`): Strength
periwinkle, On court orange, Conditioning pink, Mobility and Recovery lilac, Breath sky, Care pink. The banner's path lives in
the database (`public.library_categories.banner`) with `workouts/index.json` as the offline fallback; change both. Workouts get
a new `image` field the same way. Today's 13 `sessions-*` and `read-*` banners retire with it.

### Categories (7, `assets/art/library/cat-<id>-v1.webp`)

| # | Category | Shows | Who |
|---|---|---|---|
| L1 | Strength | Two people sharing a rack at a bright club gym, a tennis player and an everyday client, talking between sets | pair |
| L2 | On court | Three players walking on to a padel court with their rackets at the start of a session | group |
| L3 | Conditioning | Two runners on a park path catching their breath after hill sprints | pair |
| L4 | Mobility | Two friends on mats on a rooftop in daylight, chatting between moves | pair |
| L5 | Recovery | A tennis player lying on the grass beside the court, eyes closed, racket on his chest | one man, tennis |
| L6 | Breath | A woman sitting on a low wall by the sea in the morning, eyes closed, one slow breath | one woman, everyday |
| L7 | Care | A man in his fifties on a park bench, a hand on his knee, a walking path behind him | one man, everyday |

### Workouts (43, `assets/art/workouts/<workout-id>-v1.webp`)

| # | Workout (id) | Shows | Who |
|---|---|---|---|
| W1 | Full-Body Power (`full-body-power`) | A tennis player at a squat rack in a club gym, setting the bar's height before her first set, chalk on her hands | one woman, tennis |
| W2 | Serve Armour (`push-pull-pump`) | A padel player taking a pair of dumbbells from the rack, his racket bag on the bench behind | one man, padel |
| W3 | Banded Lower Burner (`bodyweight-band-strength`) | A woman in her forties in her living room, a band looped on her wrist, a chair beside her, catching her breath | one woman, everyday |
| W4 | Ground Work (`bodyweight-strength`) | A man in his thirties sitting up on the grass of a city park between sets, nothing but the ground | one man, everyday |
| W5 | Torque (`trunk-and-rotation`) | A tennis player kneeling on a mat by the court fence between rotation drills | one man, tennis |
| W6 | Tennis Warm-Up Routine (`tennis-warm-up-routine`) | Two tennis players arriving on a hard court in the morning, dropping their bags | pair, tennis |
| W7 | First-Step Speed (`first-step-speed`) | A padel player low and ready at the back of the court before the first sprint | one woman, padel |
| W8 | Cut & Recover (`change-of-direction`) | A tennis player walking back to the baseline after a hard cut, a few cones behind him | one man, tennis |
| W9 | Split Second (`reactive-agility`) | One player holding a tennis ball out at arm's length, another watching it, ready to react | pair, tennis |
| W10 | Landing Gear (`landing-and-springs`) | A padel player light on his toes on the grass beside the court after a set of jumps | one man, padel |
| W11 | Off the Mark (`first-two-steps`) | A tennis player tying back her hair at the baseline, cones set out in four directions around her | one woman, tennis |
| W12 | Hard Stop (`braking-and-cuts`) | A padel player leaning on the side glass after a hard stop, looking across the court | one woman, padel |
| W13 | Eyes First (`read-and-react`) | A padel player watching a ball come off the back glass, racket ready | one man, padel |
| W14 | Engine Builder (`engine-builder`) | A man in his fifties sitting up on a stationary bike at a neighbourhood gym, towel on the bars, easy | one man, everyday |
| W15 | Rolling Start (`run-warm-up`) | A woman in her thirties on a running track, loosening her arms before an easy run | one woman, everyday |
| W16 | Floor Engine (`bodyweight-intervals`) | A tennis player sitting on a studio floor against the wall after short hard intervals | one man, tennis |
| W17 | Open Road (`steady-run`) | A woman in her forties on a quiet tree-lined road, slowing to a walk at the end of a long easy run | one woman, everyday |
| W18 | Hold the Line (`threshold-intervals`) | A tennis player on an exercise bike between intervals, head down, hands on the bars | one woman, tennis |
| W19 | Deep Water (`long-rally-intervals`) | A padel player bent forward, hands on his knees, at the side of the court, legs full | one man, padel |
| W20 | Deuce Point (`repeat-effort`) | A tennis player at the baseline bouncing a ball before the next effort, towel on the fence behind | one man, tennis |
| W21 | Daily Mobility Flow (`daily-flow`) | A tennis player sitting relaxed on a mat by a window before her flow | one woman, tennis |
| W22 | Low and Wide (`hips-and-groin`) | A padel player sitting on the grass beside the court, knees out, chatting to someone off frame | one man, padel |
| W23 | Green Light (`everyday-mobility`) | A man in his sixties standing barefoot on a mat in his living room, ready to start | one man, everyday |
| W24 | Wide Ball (`wide-stance-hips`) | A tennis player at the wide edge of a court, low, just after reaching a wide ball | one woman, tennis |
| W25 | Open The Cage (`thoracic-and-shoulder`) | A padel player rolling her shoulders by the court fence, a light dumbbell on the bench | one woman, padel |
| W26 | Brake Pads (`ankles-and-calves`) | A man in his forties sitting on a park step, rubbing his calf | one man, everyday |
| W27 | Reset & Roll (`reset-roll`) | A tennis player sitting on a foam roller on the gym floor, towel round his neck | one man, tennis |
| W28 | Long Holds (`static-stretch`) | A woman in her fifties sitting cross-legged on a mat at home, eyes closed, unhurried | one woman, everyday |
| W29 | Turnaround (`between-matches`) | A padel player between matches on a club bench, feet up on his bag, eating a banana | one man, padel |
| W30 | Hotel Floor (`travel-holds`) | A tennis player on a towel on a hotel-room floor, her suitcase open by the bed | one woman, tennis |
| W31 | The Morning After (`day-after`) | A man in his thirties walking slowly down his street in the morning, stiff but moving | one man, everyday |
| W32 | Night Shift (`evening-release`) | A padel player on his living-room floor in late-afternoon light, a roller and a massage ball by the sofa | one man, padel |
| W33 | Talking Pace (`day-after-match`) | Three adults walking and talking on a park path, an easy pace | group, everyday |
| W34 | Final Whistle (`post-competition`) | A tennis player on the courtside bench after a match, eyes closed, a slow breath, her bag beside her | one woman, tennis |
| W35 | Switch Off (`stress-reset`) | A man in his thirties sitting on his balcony, eyes closed, a hand on his chest | one man, everyday |
| W36 | Lights Out (`pre-sleep`) | A woman sitting on her bed in a dim room, curtains half drawn, winding down | one woman, everyday |
| W37 | Steady Spine (`lower-back`) | A man in his fifties walking in a park, a hand on his lower back, unhurried | one man, everyday |
| W38 | First Light (`morning-back`) | A woman in her forties on the edge of her bed in morning light, about to stand | one woman, everyday |
| W39 | Racket Arm (`racket-arm`) | A tennis player on the courtside bench rubbing his forearm, racket across his knees | one man, tennis |
| W40 | Iron Back (`back-under-load`) | A padel player standing tall at the gym with one kettlebell by her side, about to walk | one woman, padel |
| W41 | Shoulder Brake (`shoulder-endurance`) | A tennis player in her forties by a fence with a light band tied to it, a hand on her shoulder | one woman, tennis |
| W42 | Forearm Forge (`forearm-loading`) | A padel player on a bench with a light dumbbell resting on his knee, looking at his wrist | one man, padel |
| W43 | Quiet Knee (`knee-and-achilles-loading`) | A woman in her sixties at the foot of a flight of outdoor steps, a hand on the rail, ready | one woman, everyday |

The mix, counted from the tables: 78 pictures of people (plus Amir's photo), 32 of one woman, 33 of one man and 13 of a pair or
group; 28 tennis, 19 padel, 31 everyday; ages from the twenties to the sixties. Many of his players are Iranian, so many of the made-up faces may look it; the set is mixed. Mood words vary (quiet,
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
the picture is also cut to a wide strip." **Cycle pictures** "Keep the face in the upper half of the frame; the bottom third is
plain and calm, where white words will sit." **Categories** "Keep the people in the centre; the picture is also cut to a
square." **Sign-in** as the day pictures.

**The route: Codex on his ChatGPT plan** (the `reference-codex-image-generation` memory), one picture per call, one by one:

```
cmd /c "codex.cmd exec -s workspace-write --skip-git-repo-check -C <scratchpad>\gen "Use your image generation tool to make ONE landscape 1536x1024 image from the brief below, save it as <file>.png in the current directory, and change nothing else. <brief>""
```

About 1-2 minutes each, so the whole set is two to three hours of generation spread over several sittings; if the plan's
image limit stops a run, it waits for the limit to reset. Higgsfield (1 credit a picture) is the fallback only with his yes.

**Judging, before a picture goes in:** look at it whole and zoomed (shoes, rackets, hands, faces, logos, numbers, an object out
of place); judge it through its smallest crop (B17 at 430 px for workouts, B6 for cycles, B15 for categories, B3 for days);
put it on the whole-set sheet in app order to catch near-twins (the `/image` skill's step 4); then set its focus point, export
it with one shared script (`scripts/export_app_art.py`, written on the first day of generation: resize, WebP, strip metadata;
no grade, a saturation cap only for a picture that comes out loud), and put it in its place. Every winner and its prompt go in
the `/image` skill's `LEDGER.md`, and IMAGES.md §0 is rewritten for the new set when the first phase ships.

**Order:** the redesign's code first (stage 1-8). Then, one by one: three day pictures as a first look for Amir (D2, D3, D7),
the rest of the day pictures, the cycle pictures, sign-in and his photo; then the Library, category by category (Strength, On
court, Conditioning, Mobility, Recovery, Breath, Care: each category's tile, then its workouts).

## What retires, what stays

- Retire from `APP_ART` when the new pictures are placed: the 8 day pictures, 10 cycle pictures, the 7 moment pictures (finish
  1-3, new best 1-3, welcome: the finish screen now uses the day's picture, the new-best band a trophy, the Welcome sheet his
  photo) and the 13 Library banners; `PLACE_ART`'s three rooms and the test-day still life leave the day cover. The files stay
  in the repo until a check shows nothing else loads them (the homepages load `assets/days/lower.webp`, not these).
- Stay as they are: the course's lesson and test covers on articles, lessons and test guides (`TPS_ART`), and the start and
  locked pages for a buyer.

## Notes for the build (the redesign session)

- The box sizes above are the ones to build: fixed heights, widths from the phone, `object-fit: cover`, `object-position` from
  each picture's focus point (a `focus` per entry in the art map, as `APP_ART.pos` does today).
- The day cover (B3) and sign-in (B14) fade into the page from 70% down, not from 58% as the board drew it, so the picture reads.
- The thread's "new cycle" bubble (B11) puts the cycle's name under the picture, not on it (rule 4).
- The A/B rule for day pictures, above; `PLACE_ART` leaves the day cover.
- Library: a new `image` field per workout, in the database and in the offline fallback, as the banners are.

## Questions for Amir (answers recorded here)

1. The count: 79 pictures (29 weekly, 50 Library), 73 of them new. Yes, or what to change?
2. The everyday clients: with the A/B rule, a client who trains in a gym sees mostly the A pictures (tennis and padel players).
   Should an everyday client see the everyday version first (it needs one line in their programme saying they are not a
   tennis or padel player), or is the mix fine as it is?
3. Your photo: crop it from today's `coach.jpg` (black top, dark grey background, face only), or will you send a newer photo
   in natural colour?

*Answers: none yet.*
