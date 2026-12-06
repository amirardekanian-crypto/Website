# Reel ideas bank (Amir, 2026-10-01, after v1 of HCTV3230)

**Standing instruction (Amir, 2026-10-01):** these were only suggestions, not a to-do list. For every new clip: read it,
get the script, decide what makes THAT reel most interesting, give him the plan with a few suggestions (my pick
marked), and build it after his "go" ("you always choose whatever you think is best"). Use this file as a menu of options. Vary the devices from reel to reel (a feed of identical reels goes stale)
while keeping the look consistent.

He loved v1 ("this was amazing, i loved it") and pasted a list of ideas for later. My verdicts, in build order. Each
item becomes a reusable block in the reel template, so every later reel is faster to make.

**Status (2026-10-01):** kit stage 1 is built (`kit/BLOCKS.md`): stamps, chips, ghost, tag, question, checklist, court
steps and measure, behind, cta, wipes, flash. Stage 2 so far (his "go for 1 and 2", showreel 2): the depth family (stack,
outline, drift, halo, sweep, backdrop swap, focus) and the broadcast court (`courtSteps3d`, `courtMeasure3d`), awaiting his verdict.
Showreel 3 (statement cards: number slam, number behind him, versus, drum, quote, wipes) and showreel 4 (the drum on his video,
a clay-studio number) followed; his verdicts are in `kit/USAGE.md`. Showreel 5 (the three families he named himself after showreel 4: the
diagram builder and force-time curve, chapter labels, the body map; blocks 41-49) was built the same day (his verdict: good, 47 and the on-video diagram preferred, the body map amazing); showreel 6 then made the diagram fit his own video. The items below are the rest: build ONE at a time (or in a
showreel round he says "go" to), so each is tested on real footage.

## My picks for the next round (after showreel 5; he had loved 39 and found 40 good)
1. **A versus poster:** the skewed split (30-31) as the STUDIO behind him, two colours, one word in each half beside his head, him
   sunk and in front. Joins his two favourites (29 and 30-31): the words sit exactly in the free wall beside the head.
2. **The drum as a footage roll between jump cuts** (the other reading of "32 ... on the video itself"; he loved the overlay reading, so only if he asks): the outgoing and incoming
   pictures turn on a cylinder. It needs the clips to overlap for about 0.4 s, so `plan_to_clips.py` needs a `tail` (extra visual seconds
   on the outgoing clip, on an alternate track).
3. **A poster convenience block** (`K.poster`): studio colour + him sunk + ONE hero (a number, a word echo, a versus pair) in one call,
   since that composition is his favourite.
4. **Count-up variant of the number slam** (numbers counting while he runs), and a number slam with a unit that flips.
5. Then the rest of the list below (his own movement with force arrows, a side panel, B-roll). The diagram builder, force-time curve, chapter
   labels and body map are BUILT (showreel 5, awaiting his verdict). Ideas that came up while building them, only if he likes the families:
   the curve with a shaded area between the curves; the diagram's nodes as a force-time chain on the court; the body map's muscles lit while the
   drum or the checklist names the same words; chapter labels that reuse the checklist's rule numbers.

## Build order
1. **Distance court:** BUILT as `K.courtMeasure3d` (numbers stand up at each tick as the runner passes, a big answer at
   the end). A count-up variant (numbers counting while he runs) can still be added. Numbers come only from him. Run them
   through `/sc-research` first and keep the source in the reel's folder.
2. **Step-by-step diagram builder** (A, B, C, D: four nodes at most, each appearing as he says it) and the
   **force-time / RFD curve** (draw the curve, mark the slope). Flat vector, quick to make. **BUILT 2026-10-01 as `K.diagram` (41-43) and `K.curve`
   (44-45), showreel 5, awaiting his verdict.**
3. **Chapter labels at the clay wipes** (۰۱ · ۰۲ · ۰۳). Not a persistent bar: the bottom of a Reel is Instagram's own UI
   (and its progress line) and the top band is his captions. **BUILT as `K.chapter` (46 card, 47 band), awaiting.**
4. **Body map highlighter:** **BUILT as `K.bodymap` (48 muscles and the turn, 49 a joints chain), awaiting.** Reuse the app's traced drawing (`.claude/skills/image/bodymap/bodymap.json`: front and
   back, 15 muscles plus lowback, hip, ankle, silhouette, line art). Light the muscles in the order he says them
   (hips, knees, ankles for triple extension). Highlight what he says only: no "this only trains X" claims. It also
   makes the reel and the app one visual system.
5. **His own movement:** he films 3-5 s from the side (split-step, first step, a cut), the clip is cut out with
   `hyperframes remove-background`, and force arrows and joint angles are drawn on him. An open pose model
   (Apache-2.0 ONNX, run through onnxruntime-node, already installed) can track the joints. Needs one test clip and a
   model download with his yes. Not YOLO-pose: AGPL.
6. **More sound:** clicks, risers, footsteps, ball hits, synthesised in ffmpeg (`examples/hctv3230/make_sfx.ps1`).
   Keep them well under the voice: he adds music in Instagram.
7. **Camera:** horizontal reposition (slide him aside to open a side panel) and B-roll. The archive clips in
   `Content/video-archive/clips/` are AI-generated (label if Instagram asks). Better: he films 20-30 s of footwork,
   sprints and gym once and it is reused.
8. **Text that follows him:** short moments only, from mask or pose tracking.

## Colour language (adopted, with one change: no neon yellow)
Clay = look here (the key concept). Green = the solution, or done. Brick red `#C0392B` = a mistake (rare). Paper or
white = information. Grey = support. v1 already follows it. The pasted list said neon yellow: dropped then, because the brand banned yellow
and it would fight the clay. Since 2026-12-03 yellow is allowed in reels when a thing needs it, and green may stand in for clay against his warm walls (SKILL.md Rules).

## Notes
- The pasted list was written for English caps. Farsi reels: Vazirmatn, no uppercase, Persian digits; Latin
  abbreviations (RFD, GRF) in Barlow Condensed uppercase. English reels can use caps.
- One spine plus one or two supporting devices per reel. Keep his face on screen about 60% of the time or more.
- Every number and every physics drawing is a claim: he approves it first.
- After he posts a reel, look at Instagram Insights (average watch time, where people drop) to learn which devices help.

## His requests of 2026-12-03 (wanted, not built yet): phone, magazine cover, follow
He asked for these three and said they would be very useful later. Build them as showreel 14 on his footage, 2-3 ways each, after his "go".
1. **Phone on screen** (when he talks about the app): a phone slides in and shows a REAL screen of program.html: a screenshot with one circle or arrow and a one-line note, or a short screen recording (a scroll, a tap) captured from the real app with a DEMO athlete, never a real athlete's data. Ways: (a) slide up, still screenshot with a callout; (b) a recorded scroll or tap inside the phone; (c) the phone zooms into one part of the screen. The reel timeline kit already did real UI captures (reel 9, `.claude/skills/reel/timeline/`): reuse that method.
2. **Magazine cover** (for "follow me" or "who I am"): he is cut out and stands on a sports-magazine cover. The masthead is OUR OWN name, never a real magazine's (no impersonation), behind his head for depth. The cover lines are his real credentials (MSc S&C, MSc Applied Exercise Physiology, 1000+ tennis and padel players), which he confirms. Ways: (a) a full cover with the masthead behind his head; (b) him on a magazine spread page with a pull quote; (c) the cover flips in, then the call to action.
3. **Follow moment**: a phone shows his OWN Instagram profile (a screenshot he sends from his phone), a tap ring lands on Follow, and the button turns to Following. It can follow the magazine cover.
Rule check: these serve understanding or credibility. Use one per reel at most, usually at the end (the call to action) or when he names an app feature.
Received 2026-12-03: his Instagram profile screenshot, OWNER view (`kit/assets/img/ref/instagram-profile-own-view-2026-12-03.png`): @amirardekanian, verified, «امیر اردکانی | مربی بدنسازی», 201 posts, 7,304 followers, 944 following, bio «مربی بدنسازیِ تنیس و پدل · دو تا ارشد تو علوم ورزشی · تجربه‌ی +۱۰۰۰ بازیکن · مربی آنلاین؛ مسیرِ ۶ ماهه تو اپ خودم». It has no Follow button (it shows Edit profile and his private dashboard), so do NOT show it as is. My proposal: redraw the profile header as our own clean graphic from these facts (his own account, so no impersonation), with a Follow button that turns to Following, and no dashboard, notification badge or status bar. The counts change: ask him for current numbers before a reel ships.
Decided 2026-12-03 (Amir): the magazine is called **AA Performance** and is ALWAYS in English (masthead and cover lines), even on Farsi reels. He allows his own brand assets on it: the app icon (`assets/img/icon-512.png`, `assets/img/source/aa-logo.png` in the website repo), plus the other brand material in the repo. Candidates: the athletes' result cards in `Content/instagram-cards/` (7 PNGs, pre-brand black and neon style; he called them "cc card", probably meaning these client cards), and real app screens in `Content/client-app-map/` (cards closed, open, finished). Cover lines in English, from his bio: "MSc Strength & Conditioning", "MSc Applied Exercise Physiology", "1,000+ tennis & padel players", "Online coaching, 6-month path in his own app"; he confirms them before a reel ships. NO client material at all (Amir, 2026-12-03: "i dont want anything from my clients"): no client cards, names, faces or results on the magazine or in these effects.
Designed 2026-12-03 (stills, three directions: A charcoal, B green studio, C paper): `C:\Users\Amir\Videos\Reels\magazine\cover.html` (open with #A, #B or #C; rendered `cover_A.png`, `cover_B.png`, `cover_C.png` and `covers_ABC.png`). Layout: the AA letters and the issue line at the top, a big oblique "PERFORMANCE" masthead, him cut out on the right (graded C2), credentials in a left column, "Coached in the app" with the app icon, the name in white and clay above y 1587, and nothing important below it (Instagram's profile row). Next: his pick, then animate it as a /cut block (the cover drops in, the masthead lands, then the lines one by one, then the Follow phone).
Final cover decisions (Amir, 2026-12-03): direction **B, green studio**; NO app icon on the cover; the name reads "AMIR ARDEKANI.COM" (his website, amirardekani.com), with ".com" lighter after the clay "ARDEKANI". The approved still is `C:\Users\Amir\Videos\Reels\magazine\cover_B.png`, from `cover.html#B`. Next: animate it as a /cut block (K.magazine or similar) and pair it with the Follow phone.
How he wants it used (Amir, 2026-12-03, "I love it"): in the LAST 3 to 5 seconds of a reel, his LIVE video (cut out with the matte, still talking) moves onto the AA Performance cover (green B), with the masthead, the credentials and "AMIR ARDEKANI.COM" around him. This is the reel's ending and call to action. Build it as a kit block that takes the cut-out segment, not a still photo.

## The opener (proposed 2026-12-03: REJECTED by him the same day)
**His verdict:** he did not like the giant-headline opener (A) or the strip (B): "I prefer what we did in my last reel", i.e. IONN0410's opening statement «تمرین تنیس بیشتر ≠ بدن بهتر» (more tennis is not a better body), a bold claim as an equation. Openers follow THAT pattern; do not pitch A/B/C again.
The first second belongs to the content, not the brand: a brand opener reads as an ad and loses the viewer. My pick, A + B:
A. **A giant headline from his first sentence**, behind his head, landing on the word he says (example on SGUW4377: «فقط آب؟», "just water?", at 3.0 s on «فقط», the hair over the bottom of «آب»; frames in `C:\Users\Amir\Videos\Reels\opener-demo\opener_A.png`, page `opener-demo\a\opener.html`). Under 2 seconds; captions off while it shows.
B. A thin English strip for one second, "AA PERFORMANCE · ISSUE 03 · MATCH-DAY FUEL", which pairs with the ending cover (issue, then cover) and numbers the series. In the example it sits on his shirt and needs a small dark plate to read.
C. "True or false?" with a myth headline, only for myth reels.
Context: IONN0410, made with the new method, got 20,000 views in 24 hours (he told me on 2026-12-03).

## Idea round of 2026-12-06 (12 new ideas; none repeat the menu or the retired list)
Pitched: 1 Line Call, 2 Scoreboard, 3 Court Heat Map, 4 Plate Loading, 5 Prescription Slip, 6 Season Calendar, 7 In Your Hand (graphics on his palm and fingers, pose tracking),
8 Sticky Notes on Your Wall, 9 Rip (the myth on paper torn to show the truth), 10 Freeze + Telestrator, 11 Match Point (letterbox for the one sentence), 12 Test Yourself (a reaction test viewers rewatch).
My picks were 1, 4, 7. **He picked 1 and 8: BUILT 2026-12-06 as `K.linecall` (74) and `K.notes` (75), showreel 15, **His verdict: liked the sticky notes (75), not the ball things (74 benched).** The rest stay here as options: do not pitch them as new again.
