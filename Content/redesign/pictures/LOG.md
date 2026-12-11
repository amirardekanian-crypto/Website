# The redesign's pictures (2026-12-08)

Generated with Codex on 2026-12-08 (Amir: *"when you are done, start generating the images using codex"*; after D2, D3 and D7:
*"i like these 3. continue"*). **The files are in `assets/art/`** at the paths below (Amir, 2026-12-08: *"just put them
somewhere so we can use them in the app"*): on the live site, ready to use, and **wired to nothing yet**. The redesign's
code points at them (`../02-build-rules.md` §8, stage 9). What each picture shows, and why: the rows of
[`../03-pictures.md`](../03-pictures.md); how it was made and what it taught: its *Generated* section.

**On the phone they download once** (Amir: *"the images should download once and on next times reload from storage, because
clients are Iranian"*). That is already how `sw.js` treats every `/assets/art/` file: cache-first in `art-aap-v1`, a cache
that a `CACHE` bump never deletes; installed apps also ask the browser to keep their storage (`navigator.storage.persist()`).
So a picture never changes at its path: a new picture is a new `-vN` name. (The one exception came before any app loaded
them: the effort round of 2026-12-08, Amir's *"a bit more intensity, and more related to training and mood"*, replaced 8 files
at their paths while nothing pointed at them yet. From the first wiring on, a redo is always a new name.)
**Wired since 2026-12-08** (the redesign build): `days/*` (the training-day stage) and `cycles/*` (the Progress stage). A redo
of one of these is a new `-vN` file (`build-v3.webp`, never `build-v2.webp` again), and the redesign session is told the new
name so it points the map at it. `library/*`, `workouts/*` and `start/*` are not wired yet.

- **Strip:** where the 2:1 band sits in the 1536 × 1024 original (0 top, 1 bottom; the band's top is strip × 256 px).
- **Face:** the face box on THIS file for the circles (centre x, centre y, size of the height, as fractions). Days and cycles only.
- **Prompts:** [`prompts.json`](prompts.json), the exact text each picture was made from (the three samples were made in the
  board rounds; their prompts are in those rounds).
- **Originals** (PNGs, rejects, the tools that cut these files): `%USERPROFILE%\OneDrive\Pictures\AA redesign pictures 2026-12-08\`,
  outside the repo; most are also in `.codex/generated_images/<thread>/` (`codex-originals.json` there).

| ID | File (in `assets/art/`) | Strip | Face | KB | Note |
|---|---|---:|---|---:|---|
| D1 | `days/lower-a-v1.webp` | 0.15 | 0.67, 0.2, 0.42 | 39.0 | sample w3 (round 15), exported 2026-12-08 from its Codex original; head close to the top, as on the board |
| D2 | `days/lower-b-v1.webp` | 0.05 | 0.49, 0.36, 0.46 | 43.8 | garage gym, periwinkle tee, sweat patch; hands on hips cut at the wrists by the strip, the gesture still reads |
| D3 | `days/upper-a-v1.webp` | 0.25 | 0.5, 0.32, 0.44 | 53.0 | chalking hands, padel racket with holes in a plain bag, padel court through the window |
| D4 | `days/upper-b-v1.webp` | 0.1 | 0.48, 0.27, 0.42 | 47.8 | effort round 2026-12-08: P5 kneeling back on her heels after push-ups, band in hand, sweat through the tank; r1 had a startled face |
| D5 | `days/power-a-v1.webp` | 0 | 0.55, 0.3, 0.44 | 51.5 | effort round 2026-12-08: P1 bent forward by the glass after an explosive set, sweat through the shirt; the racket below the strip |
| D6 | `days/power-b-v1.webp` | 0 | 0.62, 0.22, 0.44 | 42.5 | sample s1 (one of his three favourites), exported 2026-12-08 from its Codex original |
| D7 | `days/conditioning-a-v1.webp` | 0.3 | 0.39, 0.42, 0.42 | 42.6 | pair walking back on a green court, pink tee on her; a tiny mark on his wristband sits below the strip |
| D8 | `days/conditioning-b-v1.webp` | 0.15 | 0.5, 0.3, 0.46 | 53.7 | effort round 2026-12-08: P2 leaning on a park railing after a run interval, eyes shut, breathing hard |
| D9 | `days/core-a-v1.webp` | 0.2 | 0.3, 0.35, 0.44 | 52.7 | effort round 2026-12-08: P3 flat on the mat after the last core set, forearm on his forehead, racket and balls by the wall |
| D10 | `days/core-b-v1.webp` | 0.2 | 0.33, 0.33, 0.4 | 49.0 | two friends on mats in a park, she hands him the bottle; plain shoes |
| D11 | `days/recovery-a-v1.webp` | 0.15 | 0.41, 0.29, 0.42 | 53.8 | padel player pulling a lilac sweater on at the courtside bench, padel courts behind, racket with holes |
| D12 | `days/recovery-b-v1.webp` | 0.25 | 0.43, 0.19, 0.36 | 47.7 | man in his sixties at the balcony door, lilac tee and lilac mat; book spines unreadable |
| D13 | `days/fullbody-a-v1.webp` | 0.2 | 0.44, 0.24, 0.4 | 52.0 | effort round 2026-12-08: P4 behind a loaded sled on the turf lane, hands on hips; the sled posts show at the bottom |
| D14 | `days/fullbody-b-v1.webp` | 0.15 | 0.26, 0.38, 0.4 | 48.5 | three adults of three ages talking between stations; periwinkle on the woman on the left |
| D15 | `days/default-a-v1.webp` | 0.5 | 0.46, 0.17, 0.36 | 48.6 | r2: tying a plain shoe on the courtside bench, the whole moment in the middle |
| D16 | `days/default-b-v1.webp` | 0.25 | 0.7, 0.27, 0.4 | 44.5 | r2: filling a bottle at a wall fountain; her bun touches the top, accepted as an editorial crop |
| D17 | `days/testday-v1.webp` | 0.35 | 0.3, 0.19, 0.32 | 51.0 | checks her watch (no numbers) by a cone line, partner at the far cone; sock marks painted out (D17-orig.png kept) |
| C1 | `cycles/bedrock-v2.webp` | 0.0 | 0.42, 0.17, 0.36 | 41.8 | r2: walks into a quiet gym, sky tee, bottle in hand, plain wall on the right |
| C2 | `cycles/iron-v2.webp` | 0.0 | 0.53, 0.17, 0.3 | 52.4 | r2: bald bearded man, both hands resting on the loaded bar in the rack; plates plain |
| C3 | `cycles/build-v2.webp` | 0.3 | 0.15, 0.21, 0.26 | 44.5 | effort round 2026-12-08: P6 tightening her belt by a loaded rack, chalked hands; r1 had the head at the very top; C2 next to it is also a barbell rack |
| C3 (redo) | `cycles/build-v3.webp` | 0.25 | 0.49, 0.145, 0.26 | 32.5 | redo 2026-12-08, Amir: C3 ro dobare besaz. P6 has just set two kettlebells down on a dark gym floor, wiping her forehead with her wrist, top dark with sweat; dark concrete wall, no barbell, no rack. build-v2 was a near-twin of C2; kept unwired. Originals C3-v3.png (winner) and C3-v3-r1.png (b: figure too small). Head close to the top of the strip, accepted |
| C4 | `cycles/armour-v2.webp` | 0.0 | 0.48, 0.19, 0.34 | 42.8 | man in his forties on a bench, lilac band in his hands; head close to the top, accepted |
| C5 | `cycles/voltage-v2.webp` | 0.0 | 0.36, 0.19, 0.32 | 54.6 | medicine ball at the hip by the court wall, about to throw; big plain wall on the right |
| C6 | `cycles/spring-v2.webp` | 0.0 | 0.345, 0.19, 0.3 | 54.9 | padel player ready at the back of the court, racket with holes |
| C7 | `cycles/brakes-v2.webp` | 0.15 | 0.66, 0.3, 0.36 | 53.6 | effort round 2026-12-08: P7 low on the clay after a hard stop, hand on the court, slide mark behind; a shoe mark painted out (C7-orig.png) |
| C8 | `cycles/engine-v2.webp` | 0.15 | 0.29, 0.2, 0.28 | 63.4 | r2: three walk it off on a park path; a chest mark and a shorts mark painted out; 63 KB (dense foliage, softened 0.6, over the 55 KB cap) |
| C9 | `cycles/reset-v2.webp` | 0.1 | 0.32, 0.17, 0.32 | 53.3 | sits on a low park wall after a walk, lilac tee, bottle; q62 for the hedge |
| C10 | `cycles/peak-v2.webp` | 0.25 | 0.5, 0.2, 0.26 | 51.6 | effort round 2026-12-08: P8 at the baseline about to serve, ball in hand; small in the frame, the court below for the words |
| S1 | `start/signin-v1.webp` | 0.15 | 0.35, 0.33, 0.38 | 54.6 | padel player (teardrop racket bag) and an everyday client in his fifties walk out of a gym talking |
| L1 | `library/cat-strength-v1.webp` | 0.35 |  | 33.2 | clean, no logos; judged at row 240 and wide 390 |
| L2 | `library/cat-on-court-v1.webp` | 0.5 |  | 33.8 | clean, no logos; judged at row 240 and wide 390 |
| L3 | `library/cat-conditioning-v1.webp` | 0.35 |  | 34.8 | clean, no logos; judged at row 240 and wide 390 |
| L4 | `library/cat-mobility-v1.webp` | 0.05 |  | 29.5 | second subject (rooftop, foam roller under her arm, he sits looking up); r1 was a near-twin of D10 |
| L5 | `library/cat-recovery-v1.webp` | 0.2 |  | 34.5 | clean, no logos; judged at row 240 and wide 390 |
| L6 | `library/cat-breath-v1.webp` | 0.4 |  | 28.9 | second run: r1 put a racket beside an everyday person |
| L7 | `library/cat-care-v1.webp` | 0.2 |  | 33.5 | clean, no logos; judged at row 240 and wide 390 |
| W9 | `workouts/reactive-agility-v1.webp` | 0.2 |  | 30.1 | clean, no logos; judged at row 240 and wide 390 |
| W10 | `workouts/landing-and-springs-v1.webp` | 0.45 |  | 32.4 | clean, no logos; judged at row 240 and wide 390 |
| W13 | `workouts/read-and-react-v1.webp` | 0.3 |  | 30.0 | clean, no logos; judged at row 240 and wide 390 |
| W14 | `workouts/engine-builder-v1.webp` | 0.1 |  | 31.8 | pink bike; W18 is also a pink bike in the Conditioning list (both bike workouts by content): flag to Amir |
| W15 | `workouts/run-warm-up-v1.webp` | 0.25 |  | 33.9 | clean, no logos; judged at row 240 and wide 390 |
| W16 | `workouts/bodyweight-intervals-v1.webp` | 0.1 |  | 25.4 | clean, no logos; judged at row 240 and wide 390 |
| W18 | `workouts/threshold-intervals-v1.webp` | 0.4 |  | 26.0 | pink bike, head down between intervals; shares the bike with W14 in Conditioning: flag to Amir |
| W21 | `workouts/daily-flow-v1.webp` | 0.4 |  | 33.9 | clean, no logos; judged at row 240 and wide 390 |
| W22 | `workouts/hips-and-groin-v1.webp` | 0.4 |  | 33.8 | seated man in lilac; Mobility also has W25 (= C4) and W26 seated: flag to Amir |
| W24 | `workouts/wide-stance-hips-v1.webp` | 0.25 |  | 34.4 | clean, no logos; judged at row 240 and wide 390 |
| W26 | `workouts/ankles-and-calves-v1.webp` | 0.4 |  | 34.0 | second run: r1 put a racket beside an everyday man; third seated man in Mobility |
| W27 | `workouts/reset-roll-v1.webp` | 0.3 |  | 29.3 | clean, no logos; judged at row 240 and wide 390 |
| W28 | `workouts/static-stretch-v1.webp` | 0.25 |  | 30.8 | clean, no logos; judged at row 240 and wide 390 |
| W30 | `workouts/travel-holds-v1.webp` | 0.3 |  | 32.8 | clean, no logos; judged at row 240 and wide 390 |
| W31 | `workouts/day-after-v1.webp` | 0.05 |  | 33.1 | clean, no logos; judged at row 240 and wide 390 |
| W32 | `workouts/evening-release-v1.webp` | 0.15 |  | 30.7 | clean, no logos; judged at row 240 and wide 390 |
| W34 | `workouts/post-competition-v1.webp` | 0.2 |  | 30.8 | sample w1 (until now bedrock’s), Final Whistle; exported 2026-12-08 from its Codex original |
| W35 | `workouts/stress-reset-v1.webp` | 0.25 |  | 33.2 | clean, no logos; judged at row 240 and wide 390 |
| W36 | `workouts/pre-sleep-v1.webp` | 0.3 |  | 31.6 | clean, no logos; judged at row 240 and wide 390 |
| W37 | `workouts/lower-back-v1.webp` | 0.25 |  | 33.1 | clean, no logos; judged at row 240 and wide 390 |
| W38 | `workouts/morning-back-v1.webp` | 0.15 |  | 29.1 | clean, no logos; judged at row 240 and wide 390 |
| W39 | `workouts/racket-arm-v1.webp` | 0.3 |  | 31.5 | clean, no logos; judged at row 240 and wide 390 |
| W40 | `workouts/back-under-load-v1.webp` | 0.4 |  | 29.6 | clean, no logos; judged at row 240 and wide 390 |
| W41 | `workouts/shoulder-endurance-v1.webp` | 0.2 |  | 33.5 | second run: r1 held the band taut and read as mid-repetition |
| W42 | `workouts/forearm-loading-v1.webp` | 0.1 |  | 34.5 | second subject (standing, dumbbell hanging loose, looking at his forearm); r1 was a near-twin of W39 in Care |
| W43 | `workouts/knee-and-achilles-loading-v1.webp` | 0.2 |  | 35.0 | clean, no logos; judged at row 240 and wide 390 |

**Rejected** (kept in the originals folder as `<ID>-r1.png`; the calm versions the effort round replaced are in `calm/` there):

- D15-r1: face high, the hands tying the shoe at the very bottom: the strip cuts the moment; faint mark on the shoe tongue; looks into the camera
- D16-r1: face at the very top, bottle at the very bottom: no strip holds both
- D13-r1: walking into the gym with a bag by a glass wall: a near-twin of C1 (same moment); D13 re-subjected to a kettlebell and box before a full-body session
- C1-r1: bun at the very top of the strip, bottle cut off
- C2-r1: a man chalking his hands, periwinkle tee, dark curls: a near-twin of D3 (the plan gave both chalk); C2 re-subjected to a bald bearded man with both hands resting on the bar
- C7-r1: head at the very top and the slide mark at the very bottom: no strip holds both
- C8-r1: the 'plain bottom third' line made Codex fade their legs into haze
- L4-r1: near-twin of D10 (two friends on mats outdoors)
- L6-r1: a racket beside an everyday person
- W26-r1: a racket beside an everyday man
- W41-r1: band held taut: reads as mid-repetition
- W42-r1: near-twin of W39 (bench, rubbing the forearm) in the same Care list
- D4-r1: effort round 2026-12-08: a startled, wide-eyed face
- C3-r1: effort round 2026-12-08: the head at the very top of the frame

## The move round (2026-12-08): pictures that show the move

Amir: *"the same thing applies to my day cards, because it should kind of shows what we are gonna train"*, then, looking at all of
them, *"im ok with them / prepare for app"*. Each picture shows its own move mid-repetition with its kit (the rules and lessons:
[`../03-pictures.md`](../03-pictures.md) → *The move round*). **New files beside the old ones, nothing overwritten and nothing
re-pointed yet**: the app shows them once its map names them (days and cycles: `APP_ART` in `program.html`; workouts: stage 6).
Cut: a fraction is where the full-width 2:1 band sits (0 top, 1 bottom); `[x, y, w]` is a window in the 1536 × 1024 original.
Originals, briefs and `cuts.json`: `%USERPROFILE%\OneDrive\Pictures\AA redesign pictures 2026-12-08\move-round\`.

| ID | File (in `assets/art/`) | Cut | Face | KB | Note |
|---|---|---|---|---:|---|
| W12 | `workouts/braking-and-cuts-v1.webp` | 0.5 |  | 33.9 |  |
| W1 | `workouts/full-body-power-v1.webp` | 0.5 |  | 30.5 |  |
| W3 | `workouts/bodyweight-band-strength-v1.webp` | 0.5 |  | 34.4 |  |
| W4 | `workouts/bodyweight-strength-v1.webp` | 0.5 |  | 33.3 | busy background, softened 0.6 |
| W5 | `workouts/trunk-and-rotation-v1.webp` | 0.4 |  | 34.7 |  |
| W14 | `workouts/engine-builder-v2.webp` | 0.35 |  | 32.8 |  |
| W16 | `workouts/bodyweight-intervals-v2.webp` | 0.5 |  | 33.0 |  |
| W19 | `workouts/long-rally-intervals-v1.webp` | 0.4 |  | 29.0 |  |
| W20 | `workouts/repeat-effort-v1.webp` | 0.5 |  | 32.8 |  |
| W10 | `workouts/landing-and-springs-v2.webp` | 0.5 |  | 34.8 | busy background, softened 0.6 |
| W21 | `workouts/daily-flow-v2.webp` | 0.5 |  | 33.7 |  |
| W23 | `workouts/everyday-mobility-v1.webp` | 0.3 |  | 33.5 |  |
| W25 | `workouts/thoracic-and-shoulder-v1.webp` | 0.5 |  | 28.7 |  |
| W26 | `workouts/ankles-and-calves-v2.webp` | [120,190,1340] |  | 47.7 | window cut, the person smaller than the rest; 47.7 KB (dense foliage, softened, over the 35 KB cap) |
| W27 | `workouts/reset-roll-v2.webp` | 0.5 |  | 33.6 |  |
| W28 | `workouts/static-stretch-v2.webp` | 0.05 |  | 34.6 |  |
| W29 | `workouts/between-matches-v1.webp` | 0.3 |  | 33.3 |  |
| W30 | `workouts/travel-holds-v2.webp` | 0.3 |  | 29.1 |  |
| W32 | `workouts/evening-release-v2.webp` | 0.5 |  | 34.5 |  |
| W33 | `workouts/day-after-match-v1.webp` | 0.1 |  | 34.2 | busy background, softened 0.6 |
| W34 | `workouts/post-competition-v2.webp` | 0.3 |  | 33.2 |  |
| W36 | `workouts/pre-sleep-v2.webp` | 0.5 |  | 33.6 | second try: child's pose (the first was legs up the wall, a twin of Final Whistle) |
| W37 | `workouts/lower-back-v2.webp` | 0.5 |  | 28.1 |  |
| W38 | `workouts/morning-back-v2.webp` | 0.5 |  | 28.6 |  |
| W39 | `workouts/racket-arm-v2.webp` | 0.2 |  | 30.9 |  |
| W40 | `workouts/back-under-load-v2.webp` | 0.0 |  | 34.2 | second try: the dowel along the spine, touching head, upper back and tailbone |
| W41 | `workouts/shoulder-endurance-v2.webp` | 0.0 |  | 32.6 |  |
| W42 | `workouts/forearm-loading-v2.webp` | 0.5 |  | 33.5 |  |
| W43 | `workouts/knee-and-achilles-loading-v2.webp` | [90,180,1340] |  | 29.6 | window cut, the person smaller than the rest; softened 0.6 |
| W2 | `workouts/push-pull-pump-v1.webp` | 0.15 |  | 31.7 | the first move test |
| W22 | `workouts/hips-and-groin-v2.webp` | 0.4 |  | 34.5 | the second move test; softened 0.6 |
| D7 | `days/conditioning-a-v2.webp` | 0.5 | 0.55, 0.22, 0.3 | 47.5 |  |
| D9 | `days/core-a-v2.webp` | 0.2 | 0.79, 0.52, 0.26 | 47.9 |  |
| D1 | `days/lower-a-v2.webp` | 0.5 | 0.49, 0.18, 0.3 | 49.8 |  |
| D5 | `days/power-a-v2.webp` | 0.05 | 0.51, 0.14, 0.26 | 53.9 |  |
| D3 | `days/upper-a-v2.webp` | 0.0 | 0.475, 0.15, 0.26 | 52.1 | busy background, softened 0.6 |
| D10 | `days/core-b-v2.webp` | 0.5 | 0.725, 0.24, 0.3 | 58.2 | busy background, softened 0.6 |
| D2 | `days/lower-b-v2.webp` | 0.5 | 0.53, 0.26, 0.26 | 53.1 | busy background, softened 0.6 |
| D11 | `days/recovery-a-v2.webp` | 0.5 | 0.76, 0.32, 0.28 | 52.2 |  |
| D12 | `days/recovery-b-v2.webp` | 0.5 | 0.475, 0.19, 0.26 | 52.5 |  |
| D14 | `days/fullbody-b-v2.webp` | 0.0 | 0.41, 0.13, 0.26 | 48.6 |  |
| D4 | `days/upper-b-v2.webp` | 0.0 | 0.44, 0.36, 0.26 | 37.9 |  |
| C1 | `cycles/bedrock-v3.webp` | 0.45 | 0.475, 0.21, 0.26 | 45.5 |  |
| C4 | `cycles/armour-v3.webp` | 0.1 | 0.46, 0.12, 0.24 | 53.4 |  |
| C8 | `cycles/engine-v3.webp` | 0.0 | 0.49, 0.12, 0.24 | 52.8 |  |
| C6 | `cycles/spring-v3.webp` | 0.25 | 0.54, 0.13, 0.26 | 49.5 | second try: first step out of the split step (the first was a lateral bound, a twin of Hard Stop) |
| W7 | `workouts/first-step-speed-v1.webp` | 0.25 |  | 34.9 | reuses C6 (cycles/spring-v3): a first step out of the split step |
| W11 | `workouts/first-two-steps-v1.webp` | 0.3 |  | 32.4 | drop-step and drive chasing a lob; first try was a forward sprint start, too close to W7 |
| W8 | `workouts/change-of-direction-v1.webp` | 0.5 |  | 29.4 | reuses D7 (days/conditioning-a-v2): cone shuttle, hand at the line |
| W17 | `workouts/steady-run-v1.webp` | 0.0 |  | 33.2 | reuses C8 (cycles/engine-v3): an easy run in the park; softened 0.6 |
| W6 | `workouts/tennis-warm-up-routine-v1.webp` | 0.3 |  | 34.5 | reverse lunge with knee drive, at the top, by the net |
| W44 | `workouts/squash-warm-up-v1.webp` | 0.55 |  | 23.0 | added 2026-12-11 for Back to the T: ghosting into a front corner, P4 in a white T-shirt and orange shorts; candidate d of four (a and b, a woman in an orange tank and black shorts, were twins of Hard Stop). Originals: `AA redesign pictures 2026-12-11\squash\` |

## Women's versions (2026-12-11)

Amir, looking at Gisoo's road (a woman in her forties, training at home): the iron and voltage pictures were men, *"make new iron and
voltage pictures with a woman"*, then *"keep both, because there may be men who have it"* and *"by gender, automatic"*. So each is a
second picture for its family, not a replacement: `APP_ART.cyclesF` and `faceF` in `program.html`, shown to an athlete whose programme
says `athlete.sex: "female"` (SCHEMA.md); men and anyone not marked keep `iron-v2` and `voltage-v2`. Made with Codex (the npm CLI,
reinstalled that day), two candidates each. Originals, briefs and `cuts.json`: `%USERPROFILE%\OneDrive\Pictures\AA redesign pictures 2026-12-11\`.

| ID | File (in `assets/art/`) | Cut | Face | KB | Note |
|---|---|---|---|---:|---|
| C2F | `cycles/iron-v3.webp` | 0.3 | 0.61, 0.16, 0.26 | 31.5 | trap bar deadlift halfway up, P13; candidate a (b looked like the start of the pull) |
| C5F | `cycles/voltage-v3.webp` | 0.25 | 0.325, 0.205, 0.26 | 50.6 | medicine ball thrown hard at a tennis practice wall, P14; candidate b, the T-shirt, because a's orange tank and black shorts matched spring-v3 two stops later on the road. She faces the wall more than the side-on turn the brief asked for |

## A second everyday lower-body picture (2026-12-11)

Amir, after Dela's home cycle (two lower days a week, `sport.plays: "none"`): her second lower day fell back to `default-b` (a gym water
fountain), because each kind had one everyday picture; *"make the new home lower body image"*. `APP_ART.dayC` in `program.html` names the
kinds with a C picture; `dayArtPick()` shows B, then C, before borrowing another kind's. Codex, two candidates from one brief.

| ID | File (in `assets/art/`) | Cut | Face | KB | Note |
|---|---|---|---|---:|---|
| D18 | `days/lower-c-v1.webp` | 0.25 | 0.73, 0.37, 0.22 | 53.2 | dumbbell hip thrust at the top, upper back on a flat bench against the sofa, living room, P13; candidate b (face on the right, clear of the caption) |
