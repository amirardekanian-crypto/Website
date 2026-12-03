# Lessons from real reels (read this before planning a reel)

Written 2026-10-02 after SGUW4377 ("match-day nutrition", 141 s, three versions). HCTV3230 taught the kit; this clip taught the PROCESS. Newest lessons first.

## 1. Content first, shelf second (Amir said it twice)
His rule: **first work out what the viewer has to SEE for each beat, then look at what we have, use it if it truly fits, and if it does not, create something new.** In v1 and v2 I did the opposite: I reached for blocks we already had
and bent the content to them. Two misses he caught:
- **The diagram on his video picked a 2x2 grid for "hot weather, more sweat, more need".** A grid with arrows reads as a LOOP. The content was an *escalation* (each step is more than the one before). Built `K.climb` (a staircase).
- **The drum numbered the foods (۱ برنج ۲ سیب‌زمینی ...).** Numerals say "in this order". Rice, potato, pasta, bread have no order. Added `numbers:false` to `K.list` (the drum turns the same, no numerals; narrower so it clears the buttons).
**The check to run on every beat before using a block:** "what does this block SAY by its shape?" A loop says repeat. A numbered list says order. A staircase says more. A versus says two options. A range says from-to. If the shape says something the content does not, do not use it.
Write the beat table in this order: (1) what he says, (2) what the viewer must see, (3) the shape that says it, (4) is it on the shelf (menu/cue table)? yes, use / no, build it and say NEW. Do not fill column 4 first.

## 2. What the content needed that the shelf did not have (all built on this clip, all in the kit now)
| He said | The shape it needs | Built |
|---|---|---|
| "what you eat and drink on match day affects performance" | cause on one side, an arrow, the effect as a meter that rises | `K.effect` (bowl, bottle, pulse, needle sweep). Never just the word "performance". |
| "8 to 12", "140 to 210 g", "400 to 800 ml" | two numbers and "تا" between them | `K.range` (behind him on a studio swap, or a card with a unit) |
| a reel in phases (before, during, after) with amounts | one list per phase kept on screen, filling as he speaks | `K.phase` (header, rows, sub-line, tick, hide windows) |
| "more heat, so more sweat, so more need" | an escalation | `K.climb` |
| (his caption choice) | karaoke | `K.captions` + `tools/make_captions.py` |
| make room above or below his head | reframe | planner `shift` per segment |
Whenever the content has a shape not in this table, build it, test it on his footage, add the BLOCKS row, the cue-table line and a menu card.

## 3. Framing facts for his room (2026-10-02, measured on the real frames)
- At zoom 1.0 his head is y 550-960 (HCTV3230: 610-900): he is already close, the wall above him is free only from y 470 to 550. **There is no free headroom above him, and he vetoed making it with a studio swap that sinks him** (section 4b): put words BEHIND his head, or reframe with zoom and `shift`.
- Run the whole reel at about 1.10 and tight cut-ins at 1.22. `shift` (px, + down) 40-50 takes the face out of his caption band. Max shift down = 864 x (zoom - 1), up = 1056 x (zoom - 1).
- Chin sits at y 1000-1150 depending on zoom and shift. The chest-zone area for graphics is **y 1130-1590, x 60-900** (clear of the right-hand buttons and the profile row). A 4-row phase list is 466 px tall and just fits.
- Captions: top band y 285-420, face below it. Full cards have empty bands at the top, so captions work everywhere.

## 4. Captions
- **Whisper mishears Farsi, a lot** (60 corrections on 443 words): مرز for موز, کارید for کنید, سخت for سوخت, دسته for بسته, اعضای for ازای, ریز for لیتر, فعاله for فالو, سودیوم/سدیم (ask). Write `fixes.json`, run `tools/make_captions.py`, give him `captions.txt`.
- Whisper can hallucinate a repeated run (33 words with the same start time at 99.2 s): `make_captions.py` drops a run of 4 or more words with one start time.
- Karaoke: 3-4 words, 26 characters at most, Vazirmatn 900 at 76 px. Lit word: clay-2 on footage, green and ink cards; **mint on clay and charcoal** (clay on clay vanishes). Check every background (clay question card, clay studio, versus, ink card, green studio).
- He chose the pill first, then karaoke. Show a six-way sheet on a real frame (it worked: `captions/options.html` + headless Chrome `--screenshot`), then build only the one he picks. Fonts on this PC without a download: Vazirmatn, Dubai, Segoe UI Variable, Sakkal Majalla.

## 4b. His review of v3 (what he wanted different), so the next reel starts there
- **Words behind him: he keeps his size and place.** No studio swap with `lower` (it made him small and low). The word or the numbers go behind his HEAD, in his own room, with a 0.45 dim: letters above the hair, the hair covering their bottom edge. At zoom 1.10 a 10-letter word fits at size about 178 (width ~950 px), top about 450 in the segment's coordinates.
- **Captions off while a big word is on screen** (question card, range cards, versus cards, words behind him). `K.captions({hide})`. Start the hide a little BEFORE the block (an odometer rolls 1.2 s before it lands). If a caption needs room instead, it can be pushed higher.
- **A chapter band when he INTRODUCES the parts, the list when he gets into the details.** Band at the intro, list header arrives with its first row (never a header alone for 8 s).
- **Check domain words before "correcting" them.** "آدینه" is the Friday tournaments in Iran (5 rounds a day): I changed it to "عادی" and was wrong. Whisper was right. Ask first. He writes سدیم.
- **A phase can have two cases** ("after" = between rounds, then the last match): two lists, each header names its case.
- **Drama is allowed on one beat**: water + banana + "؟". A giant symbol needs its own space: Vazirmatn's "؟" is small, so size 560 for a 350 px glyph, and keep it 20 px clear of any stamp row.
- **Always run `node tools/text_overlap.cjs <reel>/public`** before rendering (it samples every 0.25 s and lists every visible text that touches another, or leaves the frame). It caught the "؟" covering the stamps, numbers rolling behind the captions, and a list lingering into the next chapter band. It already ignores text under a full card and one-frame wipes.

## 5. Mistakes that cost time (do not repeat)
- **A new CSS class can silently clash with an old one**: `.k-cl` was already the court's hidden line, so the new staircase was invisible and no check complained. Before using a class name: `grep -n "\.k-name" kit.css`. Use a long unique prefix (`k-climb...`).
- **A reel keeps a FROZEN COPY of the kit** in `public/`. After a kit change the reel runs the old code (`K.range is not a function`). `build.py` now calls `kit.scaffold(PUB)` first.
- **Long inline scripts in a bash heredoc get cut off.** Write big code to a file with the Write tool, then run it.
- **The page runs 0.05 s past his last clip**: two black frames at the end. Trim the finished file to the edited length (`ffmpeg -t 135.2 -c copy`).
- **Loudness**: the old loudnorm left sound effects at -0.2 dBTP after AAC. `loud.py` now pre-limits the hits, sets the gain, limits again (-14.6 LUFS, -2.2 dBTP).
- **Sound cues**: 71 cues (32 a minute) was too busy; 53 (24 a minute) is still more than HCTV3230. A list row, a tick or a pop does not need its own sound: keep sounds for whooshes, landings and hits.
- **A graphic that duplicates the list is clutter**: once `K.phase` says "water, half a litre, half an hour before", the chips, tags and checklist that said the same thing came out. Persistent chest-zone lists get `hide` windows when a drum or staircase needs the same space.
- Check the finished frames, not only the gate: the gate passed a staircase that was invisible.
- `qa_reel.py` freeze warnings: a card needs a slow drift on its lines (done for the question card); the versus card holds still while it waits for the second side (accepted once).

## 6. Time costs on this machine (141 s clip)
Whisper large-v3 DTW 3 min; RVM cut-out 6.5 min (run detached at the start); render 3.5-4 min per version; the gate 2.7 min. Start the cut-out and the transcript before anything else, in parallel.

## 7. Open questions he has not answered (carry them into the next reel's plan)
- The numbers and Farsi on screen are Whisper's reading; he never confirmed them. List them again at every delivery.
- Pull the chest-zone blocks in from the right-hand buttons by about 165 px? (stamps, chips, checklist, diagrams, drum, chapter band, CTA bubble; the phase list and effect already sit at x 60-900.)

## 8. Every new motion goes on the Motion Menu in the same job (his words, 2026-10-02: "any animation that you added or created for this, needs to be added to our motion menu")
When a reel needs a new motion, the job is not finished at the render. Also: a BLOCKS.md row, a showreel demo on his own footage (`kit/showreel/build_showreel7.py` is the template), a card in `menu/menu.json` (ledger number, When, How, takes, Farsi tag, sounds from the MENU's sound ids, his own words in `said`), samples (`menu_samples.py prepare/render/cut`), `menu_patch.py` (with `--republish-samples` when a card already had a clip), the local test copy, the publish, and the marks his words imply (never his own marks). **Update the cards whose advice changed** too (here: studio swap, word behind, number behind, chapter, drift). Read his marks first and again right before publishing: he marks while you work (he set Iris, Clay Wipe and Flash to Maybe in the middle of this reel). The full procedure and the traps are in `kit/MENU.md`.

## 9. Caption looks and fonts (2026-10-02, when he asked for all the looks and 5-10 trendy Farsi fonts)
- **Trendy is not free.** The fonts Iranian reel makers call trendy (Yekan Bakh, Morabba, Kalameh, Peyda, Dana ...) are paid for business use. Blogs contradict each other on licences: read the foundry's own page (Fontiran), never a blog, and never take a copy from a mirror site. Offer the free ones that look good and say plainly which trendy ones need a licence.
- **Look before you offer a font.** A Google font can still fail Farsi: Readex Pro and Tajawal have no Persian letters, Zain draws the digits as Latin. Check the glyphs with fontTools (`brotli` is needed to open woff2: `pip install brotli`), then render a sheet and LOOK (letters پ چ ژ گ ک ی, digits, ZWNJ, the question mark, a real line).
- **Size every font to the same line width as the default** (measure the longest of his real lines at 100 px), or a wide font runs off the frame. `K.captions` does it with a factor per font and weight; `text_overlap.cjs` confirmed nothing leaves the frame in any of the 13 demos.
- **A look is not a font.** `K.captions` takes `look` and `font` separately; the weight never changes while a line is up (the line would jump); `font-synthesis: none` stops faux bold on one-weight fonts (Lalezar).
- **Compare on the same words.** Showreel 8 uses the same four seconds in every demo, plus a stretch with Persian digits for the fonts: the digits are where fonts differ most (the Persian zero is a dot, big in some fonts and tiny in others).
- Thin type needs a lighter accent: clay-2 on thin Naskh over a brown wall is too dark; the editorial look uses a light coral.
- `tools/html_shot.cjs` takes a screenshot of any local HTML page in the render Chrome (font sheets, design sheets).

## 10. Evidence from papers (his rule, 2026-10-03; first run on SGUW4377)
His words: "after you have found the transcript, do a research to find papers about the transcript. show them to me, or even i will send you 2-3, and i want you to show them as evidence on my screen." Procedure: `SKILL.md` Rules and step 4b; the block is `K.source` (`kit/BLOCKS.md` row 64), the crop tool is `tools/paper_crop.py`, showreel 11 shows it on his footage.
- **The paper for SGUW4377** (match-day nutrition): *International Tennis Federation (ITF), Women's Tennis Association (WTA) and Association of Tennis Professionals (ATP) expert group statement on nutrition in high-performance tennis*, Vicente-Salar, ... Burke, **Int J Sport Nutr Exerc Metab 2025; 35(6): 557-594**, doi 10.1123/ijsnem.2025-0001. Open copy: University of Pretoria repository (the PDF is in `C:\Users\Amir\Videos\Reels\papers\itf-wta-atp-nutrition-2025.pdf`). Its Topic 5 "Match-day nutrition" is pp. 569-571 (pdf pages 13-15). Older and not ITF: Ranchordas et al. 2013, J Sports Sci Med 12:211 (PMC3761836).
- **Correction of 2026-10-03 (his words: "it doesnt have to be the exact words or sayings, if it supports our claims and instructions, we are gonna find it and show it")**: the verdict is **supports / contradicts / nothing in this paper**, not "matches or not". A paper that backs the idea in other words or with a range around his number SUPPORTS it, and the sheet shows the paper's own words. Only a paper that says the opposite is held back. The table below was first written as matches / differs / not in this paper; read it with the new verdicts in the last column.
- **The claim check, as I read the pages** (his numbers are Whisper's reading, unconfirmed):
  | He says | The paper says | Page | Verdict |
  |---|---|---|---|
  | carbohydrate 1 to 4 g per kg, by the time to the match | "a CHO intake of 1-4 g/kg is recommended within the 1-4 hr prematch" | 570 | matches |
  | during: 30 to 60 g carbohydrate an hour | "30-60 g/hr as a suitable starting point" (60-90 g/hr in matches over 2-3 hr) | 571 | matches; longer matches need more |
  | after: 20 to 40 g protein | "protein intakes of 20-40 g (0.3-0.6 g/kg BM)" | 571 | matches |
  | after: 1 to 1.2 g carbohydrate per kg per hour | "1.0-1.5 g/kg BM/hr" in the first 4 hr | 571 | **supports** (his range sits inside the paper's): a sheet can mark "1.0-1.5 g/kg" |
  | sodium is lost with sweat, replace it | sodium in rehydration drinks (40-50 mmol/L) or salty foods | 571 | matches (supports) |
  | fluid 400 to 800 ml an hour | no fixed figure: sweat rates 1.0-3.5 L/hr, so "individualised" | 570-571 | nothing for the number in this paper (it supports "plan your drinking"): **search a hydration paper for the amount** |
  | half a litre of water, half an hour before | "5-7 ml/kg up to 4 hr prematch" (350-490 ml at 70 kg) | 570 | **supports** the advice (drink before the match); the amount and the timing are the paper's own: show its words |
  | a banana has 20-25 g carbohydrate | bananas are named as a food, no grams | 571 | **supports** "bananas are a carbohydrate source" (p. 571); the grams are food-table data: search a source for them |
  So a paper never gets stuck behind something it contradicts: under the new rule the first six lines can all get a sheet (each shows the paper's own words); the two with no paper for the amount (fluid per hour, banana grams) get a search for another paper, and only if none exists do they go without evidence.
- **What the viewer must SEE for a source**: that a real document says it, and where. So a real page (not a typeset quote), the words he is quoting marked, who wrote it (org, journal, page, DOI) and then a push-in on the numbers. A card with a logo says "brand", a page with a marker says "read it yourself".
- **Crop the column, mark only his words** (`paper_crop.py --phrase`): marking the whole sentence made the push-in cut the numbers off the sheet's edge; marking just "CHO intake of 1-4 g/kg" zooms cleanly. When the marked words wrap onto two lines the push-in is skipped (the marker alone is enough).
- **Traps found building it:** the printed page number is not the pdf page (pdf 14 = p. 570); the repository stamps "Brought to you by ... Downloaded ..." in the page foot, and the crop never reaches it; `WebFetch` on a PDF saves the file itself under the session's `tool-results` folder (copy it to `papers\` and tell him); header lines need `line-height` 1.4 or `text_overlap.cjs` sees their boxes touch; the gate's `frame_out_of_frame` on the zoomed page is set aside in `check_gate.py` like zoomed footage.
- **Rights:** a short excerpt of a page, named and credited, is how science is quoted on screen; for a paper behind a paywall use the open copy or a typeset line instead of the publisher's page. He has not been asked about this yet.
