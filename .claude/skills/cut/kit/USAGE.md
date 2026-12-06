# Kit usage log, rotation and vetoes

The kit exists to save time on plumbing, not to decide what a reel looks like. These rules keep reels from becoming alike.
Amir's taste is collected here, newest verdicts included. `HANDOFF.md` says where things stand.

## Rules
1. **Concept first.** Read the clip, find its idea, choose the spine and the look. Only then reach for the kit.
2. **A signature moment.** Every reel gets at least one thing designed from scratch for THAT clip (a bespoke element,
   or a kit block used in an unexpected way). A good one is promoted into the kit afterwards.
3. **Rotation.** Log every reel below. A block that appears in three reels in a row is swapped for another variant or
   rested for a reel. Do not use the same spine (the same main device) in two reels in a row.
4. **Variants before repeats.** If a block is right again, use a different variant (entrance, layout, look, wipe).
5. **Small and sharp.** Aim for 15-20 blocks in use. The kit holds about 50 after five showreels, so retire stale ones (see
   "Retire next") once he confirms, and start a real reel from his favourites below, not from the whole shelf.
6. **His veto wins.** If he says "I've seen that" or "I don't like it", the block goes on the bench until he says otherwise.
7. **You are his creative director** (Amir, 2026-10-01 evening). Think what the CONTENT needs the viewer to see, then look at the list: his **Motion Menu** first (his marks
   and the ideas he added, `MENU.md` section 1: Keep first, ask about Maybe, never Drop) and the cue table at the top of `BLOCKS.md`, and use what fits. Need something that is
   not there? Create it, test it on his footage, add it to the list (a `BLOCKS.md` row, a line in the cue table, a demo in a showreel, **and an ingredient in his Motion Menu**:
   `MENU.md` section 2) and say in the plan that it is new. `SKILL.md` step 6 is where this happens.
8. **Suggest by content, unasked.** If he talks about something that has a curve (force over time, fatigue, adaptation, readiness, "the same peak sooner"),
   put `K.curve` in the plan. If he talks about a place in the body (a muscle, a joint, hips, knees, ankles, the back), put `K.bodymap` in the plan.
9. **On his own video when the text fits.** A diagram, a chapter label or a list goes over his own picture (43, 47, 39) unless the words cannot fit at a readable size;
   then a full card. His face on screen is worth more than a bigger graphic.

## Bench (his veto; the code stays in the kit, do not use these until he says otherwise)
- `K.stamps` with `variant: "mask"`, `tone: "ink"`, `size: "sm"` (showreel 04): "does not like it" (2026-10-01).
- **21** `K.halo` (glow, ring, disc) and `K.sweep` on his own wall: "i dont like 21" (2026-10-01). The soft glow INSIDE a studio
  swap (22, 23) is part of those and stays.
- **33** `K.quote` (the page with the highlighter): "33 and 35 i dont like" (2026-10-01).
- **35** the whip WIPE (`wipeVariant: "whip"` on a full-screen card). The cut transition `K.whip` (37) is fine.
- **74** `K.linecall` (the ball behind his head, the court, the OUT/IN call): "i liked the sticky notes, not the ball things" (2026-12-06). Do not pitch ball-flight or line-call devices again.

## His banned moves and his exemplar (the "MOTION.md" idea from the research: a short list per brand that a new reel is held against, so the check is HIS taste, not a generic one)
1. **Light effects on the wall:** a glow, ring, disc or sweep behind his head (21: "i dont like 21"). The soft glow inside a studio swap stays.
2. **A template's own palette.** Several Hyperframes themes and registry blocks bring their own colours (`craft`, "Biennale Yellow", `ai-tracking-box`): recolour them to ours. Yellow itself is no longer banned in reels (Amir, 2026-12-03: the no-yellow rule is for his apps' layout and UI only): a thing that is yellow is yellow, marked `color-ok`.
3. **Letters one by one in Farsi** (typewriter, scramble, per-letter slam, tracking-in): cursive letters do not type, and the joins break. Words animate whole.
4. **The whip wipe on a full-screen card (35) and the quote page (33)**: benched by him.
5. **Anything that lives on his caption band y 230-470, or a bar that stays on screen at the bottom** (Instagram's own interface lives there).
**The exemplar every new reel is held against: 29**, the number behind him, a unit tag on his chest (on a real reel put it behind his head at his own size: he vetoed him sinking, 2026-10-02). If a new reel has nothing that feels as sure as that, it is not done.
The repos' own bans that do NOT apply to him: glow and bounce (his loved stamps overshoot: `back.out` 1.7-3 stays; for NEW blocks keep a stamp pop to 2-4% over 5-9 frames and a slam to `back.out` 1.7 or
less), "never restate the voiceover" (his rule is one load-bearing word or number per graphic), "no naked cuts" (his jump cuts are deliberate), "nothing static over 1 s" (a hold is right for reading).

## His editing rules in his own words (SGUW4377, 2026-10-02; newest last; they OVERRIDE older taste notes where they differ)
1. **You are the creative director of a raw file.** "you can zoom, you can move me up or down, so you create space for text or graphics under or over my head, if im too far away, you can edit the video and bring me closer, youre creative director and this is a raw file". And, answering a plan: "go, you choose whatever you think is best". Decide, then show.
2. **Taste choices he picks by looking.** Captions: show a sheet of designs and fonts on a real frame, he picks by letter (he first chose the pill, then: "i prefer karaoke for my captions, remember this and update this").
3. **Captions are made by /cut, karaoke style**, in his caption band, and **off while a big word is on screen**: "when we have big words on the screen like 15th second, remove the captions, we dont need that". "some times if you need more space, you can push captions higher. always make sure that the texts dont have any interfere" (run `tools/text_overlap.cjs`).
4. **Show an effect, never just the word.** "what you eat on a competition day affects performance, you need to show that ... with an animation. not just writing performance on the screen". He loved the result (`K.effect`): "i loved the animation in 11th second".
5. **A list per phase, kept on screen.** "on each phase, i want you to keep a list on the screen": before (drink 0.5 litre 0.5 hour before, "or even less words", carbs with the amount he gave), during (hydration, salt, carbs), after "with their amounts". Rows in the order he says them.
6. **Chapter notes at the intro, lists for the details.** "i liked your chapter notes, when i just started talking about chapters, i just asked to then use these ones that you added, when i start to talk about details".
7. **The shape must fit the content.** "you used the loop motion for something that wasnt a loop, so you can either choose another one, or create another motion". "it shouldnt be a numbered list, remove the numbers keep the animation, or you can use chips motion". "the first rule was to come up with what we need, then see if we have them, use, if not, create something new, but i think you tried to force your self into using what we already have."
8. **Learn from every clip.** "remember what youve learned in creating this clip, so next time you are more experienced" (`kit/LESSONS.md`, and his words above are also in memory).
9. **Words behind him keep his size.** "put the word behind me, but dont make me small and go down, because my face behind the texts, add the texts behind my head": no studio swap that sinks him, the word or number behind his head in his own room. (lifted 2026-12-03 when shrinking him with giant words helps the concept, his face kept clear: see Rules, Emphasis moments)
10. **One dramatic beat is welcome.** "add a plus in between and a big question mark on the screen to make it dramatic" (water + banana + a giant "؟", `K.mark`).
11. **Farsi and domain.** "we write سدیم in farsi". The first "after" is for **Adineh** (آدینه, Friday) tournaments in Iran with 5 rounds in a day, so it says "before next session"; the last one is for when there is no competition. Never "correct" a word that may be a name or an event: ask.
12. **How he reviews:** by seconds on the finished reel ("the 4th second") and by loved / liked / "i dont like". He has not confirmed the numbers and Farsi on screen: list them again with every delivery.
14. **Papers as evidence on screen (2026-10-03).** "after you have found the transcript, do a research to find papers about the transcript. show them to me, or even i will send you 2-3, and i want you to show them as evidence on my screen." Then: "when finding research papers, it doesnt have to be the exact words or sayings, if it support our claims and instructions, we are gonna find it and show it" (a paper only has to support him). First run: the ITF / WTA / ATP expert group statement on nutrition in high-performance tennis (2025) for SGUW4377, shown as `K.source` in showreel 11. `kit/LESSONS.md` section 10.
13. **v4 of SGUW4377 got "i love it"** (2026-10-02): the reference for how a finished reel should feel (karaoke captions, the effect animation, a chapter band then a list per phase, words behind his head, one dramatic hook beat).

## His taste, all verdicts (the house style first)
**House style, in one paragraph:** big confident type; depth (type BEHIND him on a cut-out); type behind his head at his own size (2026-10-02: "dont make me small and go down"; his older "i liked the text and how i was smalled" from showreels 18 and 22 no longer applies to real reels); things ON his own video rather than a full card whenever the text fits (39, 43, 47: he
prefers them); his own room kept when possible ("the background was my own background"),
a studio colour as the occasional hinge; full-screen statement cards with strong, creative animation (3D, stroboscopic ghosts, an
odometer, a drum); very few elements at once; strong easing; clean wipes. He wants ideas, not a finished edit: "this is just idea
generation, i like it" (he is not editing these videos).

**Loved / "amazing" (start from these):**
- 07 ghost numeral + tag; 08-10 question cards (09 clay + iris over 08; 10 court + push); 12 the word behind him ("amazing").
- 19 hollow giant word and 20 drifting rows ("amazing", and the room was his own).
- 25 and 26 the broadcast court ("really creative").
- **29 the number behind him on a dark studio, he sinks: "the best" of showreel 3** (on a real reel: behind his head at his own size, no sinking).
- **47 the chapter band on his own video (preferred over the full card 46), 48-49 the body map ("amazing": the app's own body, muscles lit as he says them, it turns round, a joints chain).**
- 30 and 31 versus ("amazing"). 32 the drum list ("amazing"): he wanted it ON his video too, built as 39 (`mode:"video"`) and **"i loved 39"**
  (2026-10-01). So the overlay reading of "on the video itself" was right; the drum rolling the footage itself between cuts is optional.

**Good:** 75 the sticky notes on his wall behind his head (liked, 2026-12-06, seen on a stand-in: test on his footage first); 50-52 the diagram on his own video that picks a layout that fits (a stack for his long phrases, a 2 x 2 grid with a loop) and the chapter band with long titles ("i like 50-51-52, very nice");
41-42 the diagram (chain, cycle) and 43 the same on his own video, which he prefers when the spacing and the size of the text allow it; 44-45 the force-time curves;
46 the chapter card ("very good"); 40 a clay-studio number behind him (two digits); 05-06 chips; 11 checklist paper (over 13 dark); 17 cta bubble (over 16 stamp); 22 clay studio; 18 poster (green studio,
type stacked, him smaller); 27 and 28 number slam; 34 slice wipe; 36 zoom wipe; 37 and 38 cut transitions (whip, zoom).
01 pop and 02 slide stamps are good if we ever do captions (he adds those himself); 03 drop suits a statement that is not a caption.

**Asked for by him (2026-10-01, after showreel 4):** the diagram builder and the force-time curve, chapter labels at the wipes, the body-map
highlighter. Built as 41-49 (showreel 5). His verdict: 41-42-43 good (prefers 43, on his own video, if the text fits), the curves good, chapter labels very
good (prefers 47), 48-49 amazing.

**Not liked:** see the Bench. 14 and 15 (photo courts) were "good but the animation was not creative": redone as 25 and 26.

The kit's defaults follow this: question = clay + iris, checklist = paper, cta = bubble, backdrop swap sinks him (`lower`) in the OLD showreels only: on a real reel pass `lower:false` or use no swap (his veto, 2026-10-02).

## The showreels (idea generation on his footage HCTV3230; the build scripts are in `showreel/`)
| # | Blocks | Delivered file | Verdict |
|---|---|---|---|
| 1 | 01-17 stamps, chips, ghost, tag, question cards, checklist, behind-him word, cta, wipes | `kit-showreel\kit-showreel.mp4` (75 s) | see taste |
| 2 | 18-26 the depth family, the broadcast court | `kit-showreel2\kit-showreel2.mp4` (52 s) | see taste |
| 3 | 27-38 number slam, number behind him, versus, drum list, quote, wipes, cut whip | `kit-showreel3\kit-showreel3.mp4` (71 s) | see taste |
| 4 | 39-40 the drum on his own video, a clay-studio number behind him | `kit-showreel4\kit-showreel4.mp4` (16 s) | **loved 39; 40 good** |
| 5 | 41-49 the diagram builder (chain, cycle, on his video), the force-time curve (slope, time saved), chapter labels (card, band), the body map (turns round, joints chain) | `kit-showreel5\kit-showreel5.mp4` (88 s) | **41-45 good (prefers 43 on his video), 46 very good, 47 preferred, 48-49 amazing** |
| 6 | 50-52 the fit check: the diagram on his own video picks a layout that fits (a stack for his long phrases, a 2 x 2 grid with a loop) and shrinks the text; the chapter band is now the default, long titles shrink | `kit-showreel6\kit-showreel6.mp4` (24 s) | **liked 50, 51, 52: "very nice"** |
| 9 | 60 the background plates (`K.plate`): ten generated photos, each under a card on his SGUW4377 footage (question, number, chapter, drum list) | `kit-showreel9\out\kit-showreel9.mp4` (49 s, push and slice wipes: his Keep wipes) | **sent 2026-10-02, no verdict yet** |
| 10 | 61-62 the object cut-outs (`K.object` four ways in, `K.things`, the Effect with any object) and one demo per object (20) | `kit-showreel10\out\kit-showreel10.mp4` (88 s) | **sent 2026-10-02, no verdict yet** |
| 15 | 74 `K.linecall` (OUT on clay, IN by a hair on a green court) and 75 `K.notes` (four then pick one, six then they fall): his two picks from the idea round of 2026-12-06 | built in a cloud session on a STAND-IN (his website photo cut out): `kit-showreel15-preview.mp4` (22.6 s); `showreel/build_showreel15.py` makes the same on SGUW4377 on his PC | **75 liked, 74 benched** ("i liked the sticky notes, not the ball things", 2026-12-06) |
All under `C:\Users\Amir\Videos\Reels\`. Contact sheets: `showreel/showreelN-sheet-*.png`.

## Retire next (propose once he confirms: the kit is too big)
**Done in the menu (2026-10-01):** the Motion Menu was tidied (224 items to 78 cards) and the blocks he dropped (the mask stamp, `K.halo`, `K.sweep`, `K.quote`, the whip wipe) left it; his Drop marks
and the cards that did the same job as another were removed or merged (`menu/menu.json` -> `retired`, and `MENU.md` section 3 for the next tidy).
**Still in the code:** the photo courts `K.courtSteps` / `K.courtMeasure` (superseded by 25-26, kept only so showreel 1 still builds), `K.halo` and `K.sweep` on the wall, `K.quote`, the whip wipe,
the benched stamp variant. They are not on the menu any more and must not be used. Cut the code only with his word (the old showreels would stop rebuilding).

## Log (one line per real reel: what the spine was, which blocks and variants, what was bespoke)
- **HCTV3230 v1** (2026-10-01, "the three checks"): spine = checklist (paper) ticked on the proof; stamps pop (hook tag),
  chips grid, ghost numeral, question card ink with clay wipe, court steps, court measure, word behind him (clay then
  paper), tag with ring, closing stamp (slide), call to action stamp, flash once; sounds: pop, whoosh, ding, thock, hit,
  stamp. Bespoke: none (all of it became the kit).
- **SGUW4377 v1** (2026-10-02, "match-day nutrition: before, during, after", 141 s raw to 135.2 s): spine = three chapters (band, `K.chapter` 1-3) and ranges (`K.range`, NEW). Reframed: he runs 1.10x closer all through, 1.22x tight cut-ins that
  also move him 40-50 px DOWN (planner `shift`, new) so the face leaves the caption band; two studio swaps (clay, then green) with the carbs word and the ranges behind him; stamps (hook, bananas), tag (x3), question card (clay + iris), versus x2
  (hydrated against catching up; healthy or diet against performance), drum on video x2, diagram on video x2 (stack: 70 kg, 3 h, 140-210 g; row: heat, sweat, need), chips x3, checklist, range card x2 (ink, clay), cta bubble. Wipes: iris and clay only.
  53 sound cues (24 a minute: more than HCTV3230). Bespoke: none (K.range became the kit). Open: the chest-zone blocks still sit under the right-hand buttons; two pinholes in the dark shirt print in the RVM cut-out.
- **SGUW4377 v3** (2026-10-02): v2 + karaoke captions (his pick), `K.effect` for "food affects performance", one `K.phase` list per phase (before, during, after) with the amounts he gave, `K.climb` for heat, sweat, need (he caught
  the loop used for a non-loop), the foods and sources drums with `numbers:false` (he caught the numbers on an unordered list). Chapter bands, the chips, tags, stamps and the final checklist were dropped: the lists say the same things. See `LESSONS.md`.
- **SGUW4377 v4** (2026-10-02, his review of v3): hook = stamps "water + banana" with a "+" between and a giant "؟" (`K.mark`); `K.effect` KEPT (he loved it); the studio swaps are gone: the carbs word and the ranges sit BEHIND his head at his own size (zoom 1.10, his room, a 0.45 dim);
  captions OFF while a big word is on screen (question card, range cards, versus cards, words behind him); chapter bands (`K.chapter`) come back at the intro of each phase and the `K.phase` list takes over with its first row; the "after" phase is two lists
  (Adineh rounds: "قبل از جلسهٔ بعد", then the last match: "دیگه مسابقه ندارید"); سدیم everywhere; "آدینه" restored in the captions. New: `K.mark`, `K.range` `pre`/`dim`, `K.captions` `hide`, `tools/text_overlap.cjs`.

## Showreel 7 and his marks (2026-10-02)
| # | Blocks | Source | Verdict |
|---|---|---|---|
| 7 | 53 karaoke captions, 54 phase list, 55 effect, 56 climb, 57 big mark, 58 reframe, 29b range (behind him, card), 29c drum without numbers | `kit/showreel/build_showreel7.py`, on his SGUW4377 footage (its folder `kit-showreel7\`, samples in `menu-samples\s7`) | on his Motion Menu as cards 226-231 and updates to 145 and 184; he loved 55, picked 53 |
**His Motion Menu marks changed on 2026-10-02:** Iris (218), Clay Wipe (217) and Flash (7) are now **Maybe** (Iris was Keep). Read the marks at the start of every reel (`tools/menu_read.py`) and ask before using a Maybe; vary the wipes (Push, Slice, Zoom Through are Keep).

## Showreel 8: the caption looks and the caption fonts (2026-10-02)
| # | Blocks | Source | Verdict |
|---|---|---|---|
| 8 | 53b pill, 53c stamp, 53d paper strip, 53e glass, 53f editorial; 59 caption fonts (eight) | `kit/showreel/build_showreel8.py`: the same four seconds of SGUW4377 in every demo, so only the look or the font changes (the fonts also get a stretch with Persian digits); folder `kit-showreel8\`, samples `menu-samples\s8`; the sheet `kit-showreel8\font_sheet.png` | on his Motion Menu as cards 232-244; he has not picked a font yet |
His words: "for the captions, add all of the captions that you created, but we are using karaoke for now, and add other fonts, have a research and give me like 5-10 different fonts to choose. my pick is this one already, but lets look for some trend farsi fonts".
**What the research found.** Iranian blogs name the same trendy Instagram fonts (Yekan Bakh, Morabba, Kalameh, Peyda, Dana, Anjoman, Rokh, Dibaj, Gramophone, Maneli, Lalezar, Vazirmatn ...) but contradict each other on licences. Fontiran's own pages say: Yekan Bakh, Morabba, Kalameh and Peyda are free for personal use and need a paid licence for business, web, app or video use; Dana and IRANSansX are Fontiran trademarks that need a licence; Rokh, Dibaj, Gramophone and Maneli are sold only by Fontiran (desktop, web and app licences, one-time payment). None of them is in the kit and none may be taken from a mirror site. The free ones that are good for captions are the eight in `kit/assets/fonts/` (all SIL OFL: free for business, nothing to credit).
If he wants a paid one: he buys the licence from the foundry, gives me the file, I add it (`@font-face` in `kit.css`, a `CAPF` entry in `kit.js`, a card). Anjoman's licence I could not confirm.
**Seen on the sheet:** Vazirmatn, Estedad, Mikhak and Lalezar have a clear round zero; in Noto Kufi, Noto Sans, Playpen and Amiri the Persian zero is a small dot (۳۰ can read as ۳.): check amounts before using them. Noto Kufi is very wide (the kit sets it at about 80 percent of the Vazirmatn size) and Amiri is the thinnest (use it with the editorial look).

