---
name: cut
description: "Edit one of Amir's talking-head reels for Instagram. Cuts silences, changes pace (faster, punchier, slower), adds cut-ins, transitions and (mostly) motion graphics over his clean footage, built in Hyperframes and rendered to one finished MP4. Karaoke captions (his pick, 2026-10-02), a per-phase list kept on screen, effects shown as animation, and the papers behind his claims shown on screen as evidence. Use when Amir drops or points at a raw talking-head clip, or says \"edit this reel\", \"cut this\", \"tighten this\", \"add motion graphics\", \"make this ready for Instagram\". Also use it to continue the reel kit (new motion-graphics ideas shown as showreels on his footage): read kit/HANDOFF.md first. Not for ads built from scratch (/ad), HTML-only reels (/reel) or generated clips (/video)."
---

# /cut: talking-head reels, finished for Instagram

Amir films himself talking to camera, in Farsi. He is **not an editor** and handed the whole edit to Claude on
2026-10-01: pick the look, the pace and the tools, and show him a finished reel to react to. Since 2026-10-02 the
skill also makes his **captions**, in the karaoke style he picked (see Rules).

A finished reel is his footage, tightened (silences cut, pace changed where it helps), with **cut-ins**
(punch-ins), **transitions** and, mostly, **motion graphics** that show what he is saying. One MP4, 1080x1920, 30 fps.

## Two ways to use this skill
1. **A real clip** (he drops a raw talking-head video): follow the Workflow below, steps 1-11.
2. **Idea generation** (the way most of this skill was built, 2026-10-01): he says "go" for a family of ideas, you build the blocks, render a
   **showreel** on his own footage (HCTV3230) and send it; he reacts by number ("29 is the best", "33 and 35 i dont like"). **He is not editing
   those videos: they are a menu of ideas.** Start at `kit/HANDOFF.md` (where things stand, paths, commands, traps, what to say in a new chat),
   then `kit/USAGE.md` (his taste and bench) and `kit/BLOCKS.md` (every block).

## Rules
**Creative freedom (Amir, 2026-10-01: "you don't have to obey design rules if you think something is more
creative").** The look below is the default and the safe choice. Break it on purpose when a reel is better for it,
and say so in the plan. What does not bend: the top band y 230-470 is only for his captions, graphics restate
only his words, and nothing is uploaded or paid for without a yes. **His reels stay offline (Amir, 2026-12-03: "you dont have to keep any of the reel on the net, just edit them in my local files").** Reels, renders and their versions are edited and kept only under `C:\Users\Amir\Videos\Reels\`: never uploaded, never published, never sent with SendUserFile; tell him the local path. The one standing exception stays (his words on 2026-10-02, confirmed 2026-12-03: "i dont mind those clips to be in the motion menu"): every motion built or changed for a reel is added to his Motion Menu with its short sample clip (`kit/MENU.md`).

- **Better agents think, cheaper agents do (Amir, 2026-12-02: "when using this skill the thinking should be done with better agents, the easier tasks should be done with cheaper agents").** The main model keeps the concept, the beat plan, new-block design and looking at every contact sheet. Said again on 2026-12-06 (in Farsi): be creative and use the stronger agents for the first planning, which is the most important part; the work after it can go faster on cheaper agents (step 5a). Hand the rest to subagents with `model: "sonnet"` (or haiku for pure runs), each with a written spec and told to load this skill: staging and transcription, the captions `fixes.json`, filling `build.py` from the beat table, re-snapshots, render, `loud.py` / `sync2.py` / `qa_reel.py` / `check_gate.py` / `text_overlap.cjs`, and the Motion Menu plumbing (cards, samples, `menu_patch.py`, publish). Say at the start of a reel which steps go where.

- **READ `kit/LESSONS.md` FIRST (written after SGUW4377, 2026-10-02).** Its main lesson, which Amir had to say twice: **work out what the viewer must SEE for each beat BEFORE you open the shelf, ask what each block says by its shape (a loop says repeat, a numbered list says order, a staircase says more), and if nothing fits, CREATE it.** Do not bend the content to the blocks we already have.
- **You are his creative director** (Amir, 2026-10-01 evening: "based on the content of reels, you need to think what visual is best and whats needed, then have a look at the
  list, maybe something can be used, so use it. if you need anything, create it, and add it to the list"). **First read his list, the Motion Menu artifact, which this skill is connected to** (`kit/MENU.md` section 1: `Artifact read`, `ArtifactData list` on `marks` and `adds`, then
  `python tools/menu_read.py ...`): Keep = use first, Maybe = ask, Drop = never, his rename is the name, his note is an instruction, an idea he added is a request. Say "menu 41" vs "showreel 41": the numbers clash.
  For every beat ask what the viewer has to SEE, look it up in the **cue table at the top of `kit/BLOCKS.md`** (what he says, which block) and in the menu (78 cards, each with a When and a How), and use what fits (`python tools/menu_find.py <word>` finds a card fast).
  Suggest unasked: something with a curve (force over time, fatigue, adaptation)
  gets `K.curve`; a place in the body gets `K.bodymap`. Put a diagram, chapter label or list ON his own video when the text fits (he prefers 43 and 47 to the cards). Nothing
  on the list fits? Build it, test it on his footage, **add it to his Motion Menu** (`kit/MENU.md` section 2: a card in `menu/menu.json` in the group that does the same job, a sample clip, the next number, patch and publish the page; plus a `BLOCKS.md` row, a cue-table line and a showreel demo)
  and mark it NEW in the plan. `kit/USAGE.md` rules 7-9.
- **Captions: karaoke (Amir, 2026-10-02: "i prefer karaoke for my captions, remember this").** `/cut` now makes his captions (the old "he adds them himself" rule is over): `K.captions`, one white Vazirmatn 900 line of
  3-4 words in his caption band (y about 285-420), the word being said lit clay-2 (dark ink where the picture behind is clay). The Farsi is corrected by hand first (Whisper mishears), chunked with `tools/make_captions.py`, and he reads
  `captions.txt` before it ships. Graphics never sit in y 230-470, and the face stays below it. All six looks and eight fonts are in the kit now (2026-10-02): `K.captions(chunks, {look:"karaoke"|"pill"|"stamp"|"strip"|"glass"|"editorial", font:"vazirmatn"|"estedad"|"mikhak"|"lalezar"|"kufi"|"notosans"|"playpen"|"amiri"})`. The default is karaoke in Vazirmatn (his pick): use another look or font only when he picks it (they are cards 232-244 on his Motion Menu, groups Captions and Caption fonts). The fonts are SIL OFL, free for his business reels (`kit/assets/fonts/LICENSES.md`). **Never download a paid font** (Yekan Bakh, Morabba, Kalameh, Peyda, Dana, Rokh, Dibaj ... are Fontiran licences): if he wants one, he buys the licence and gives me the file.
- **His editing rules in his own words (2026-10-02) are in `kit/USAGE.md`, section "His editing rules in his own words": read them with `kit/LESSONS.md` before you plan.**
- **Before every render run `node <skill>/tools/text_overlap.cjs <reel>/public`** (his rule: texts must never interfere with each other). **Captions go OFF while a big word is on screen** (`K.captions hide`). **Words behind him keep his size** (no `lower`). **Chapter bands at the intro of the phases, `K.phase` lists for the details.** Details in `kit/LESSONS.md` 4b.
- **A graphic earns its place only by helping the viewer understand (Amir, 2026-12-03, in Farsi: these are coaching videos, so he wants only motion graphics that make the point easier to understand; he is not after making them more eye-catching, prettier or full of unusual cuts. He liked most of what the kit already has).** For every beat ask "does this make the idea clearer?" If the answer is only "it looks better", leave it out. No effect for its own sake, no flashy or strange transitions; plain cuts and the kit's calm wipes are enough. **Read `kit/LESSONS-EXPLAINER-MOTION.md` before planning** (2026-12-03, from HyperFrames, Remotion, Remotion UI, remocn, React Bits, Magic UI, Subframe and Opus, read only for what helps understanding): its 12 principles (one sentence per graphic, appear on the word then hold still, show then name, one accent, a number needs a scale, the end frame must explain on its own) and its "he says -> pattern" table. Ideas only: no code from those libraries goes into the kit (several are Commons Clause, unlicensed or pull remote code).
- **Every effect stays inside what Instagram shows (Amir, 2026-12-03: a standing rule for any effect added to a video, old or new).** No text or graphic may leave the frame (52-54 px are cropped off EACH side on his phone, so keep text inside x 60-1020), and none may sit under Instagram's right-hand buttons (x 915-1080, y 1160-1780) or the profile row (below y 1587). `tools/check_gate.py` fails on all three by default; a FAIL blocks the render and gets fixed, never noted and shipped. When a block is changed or a new one built, check it on his footage with `PHONE=1 shots.sh` first.
- **Emphasis moments for the key word or idea (Amir, 2026-12-03, in Farsi):** change its colour, show it with more intensity, cut him out of the picture, make him smaller or bigger, change the background behind him, or remove him entirely and put only the words on screen: he called these very good. **Shrinking him is allowed again when it helps the concept**, for example him smaller with a giant word (his words: if I think making him small and using giant words helps the meaning, yes). Keep his face clear of the words, which was the reason for the 2026-10-02 veto. Use these for the one idea of a beat, not as decoration. The explanatory blocks (bars, a term's meaning, X of Y) can live inside these moves. Backgrounds for the swap may come from images he generates (ChatGPT) as a recurring set the viewer learns to read; see `kit/BACKGROUNDS-PLAN.md` (his 19 images are in `kit/assets/img/concept/`).
- **The three blocks he liked, with their backgrounds (Amir, 2026-12-03):** `K.bars` card mode (71), `K.gloss` (72) and `K.share` (73), from showreel 13. In a real reel, build them on the backgrounds he agreed: **bars on `kit/assets/img/concept/tex-paper.jpg`**, **gloss on `tex-notebook.jpg`** (the term "written" on the notebook page with its meaning under it), **share on `tex-green-court.jpg`**. The blocks do not yet take an image background: add that option the first time one is used, and check it on his footage.
- **Safe zones are fixed per reel, not by rewriting the kit (Amir, 2026-12-03).** Do not change every block's code. When `check_gate.py` finds a block's text under the Instagram buttons, the profile row or the side crop, fix it IN THAT REEL (move it, inset it, shrink it, or pick another layout) before the render, and save the reel that way. The rejected blocks (`K.halo`, `K.sweep`, `K.quote`, the whip wipe, the photo courts, the mask/ink/sm stamp) keep their code but are never used.
- **Openers: any hook that fits (Amir, 2026-12-06).** IONN0410 (about 20,000 views in 24 hours) was seen because of its hook and its content, not necessarily its motion graphic, so there is no house opener. The hook comes from what he says first; pick its graphic by the kind of hook (`kit/JOBS.md` job 1). He rejected a giant-headline opener and a brand strip at the start (2026-12-03, `IDEAS.md`).
- **The ending: his magazine cover (Amir, 2026-12-03, "I love it"). It is a kit block now: `kit.cover_html(seg_in, look="green")` as the last segment's `inner_html` (zoom 1.0) plus `K.cover({at: E(seg_in)})`; `look:"green"` (his pick 2026-12-05: "remove the background, use the green screen, but keep me there") puts the green studio behind him, `"room"` keeps his room darkened.** In the LAST 3 to 5 seconds of a reel, the **AA Performance** cover's WORDS go on his own video (Amir, 2026-12-05: "the magazine is just those words, added to this video": no green studio, he is not moved; the masthead sits behind his head via the cut-out, a soft green dim and bottom shade for reading; built on QOET3902, see `Reels/qoet3902/v1/build.py` COVER_BACK/COVER_FRONT): green direction B, always in English, the masthead "PERFORMANCE" with his AA letters, his credentials (MSc Strength & Conditioning, MSc Applied Exercise Physiology, 1,000+ players, tennis & padel), and "AMIR ARDEKANI.COM". No app icon and no client material ever. The approved design is `C:\Users\Amir\Videos\Reels\magazine\cover.html#B` (still: `cover_B.png`); until it is a kit block, build it from that file. A phone with his own Instagram profile and a Follow tap may follow it (`IDEAS.md`).
- **Show an effect, do not write it (Amir, 2026-10-02):** when he says one thing affects another ("what you eat on match day affects performance"), draw the cause, an arrow and the effect (`K.effect`: icons, a pulse, a performance meter). Never just the word.
- **A list per phase, kept on screen (Amir, 2026-10-02):** a reel in phases (before, during, after) gets `K.phase` for each phase: a header and rows that appear as he says each item with the amounts he gave, short wording, in the order he says them. Rows can tick, take a
  sub-line, and hide while a chest-zone block plays. Other chest-zone graphics that say the same thing (chips, tags, the same diagram) are dropped, not stacked.
- **Evidence from papers (Amir, 2026-10-03: "after you have found the transcript, do a research to find papers about the transcript. show them to me, or even i will send you 2-3, and i want you to show them as evidence on my screen").**
  After the transcript, before the plan (workflow step 4b): (1) list the claims AND the instructions he gives that a paper can back (numbers, amounts, "X affects Y", "do this before a match"), not opinions; (2) find the papers: **a paper does not have to use his words or his exact numbers, it has to SUPPORT what he says (his 2026-10-03 correction: "it doesnt have to be the exact words or sayings, if it supports our claims and instructions, we are gonna find it and show it"), so search by the idea, keep looking until each claim has support or truly none exists**; the PubMed connector
  (`search_articles`, `get_full_text_article`), then the web; the best source is a body he would name (a federation, a college, a consensus or position statement), then a systematic review, then a trial; open access and newest first;
  (3) **read the page, not the abstract**, and write one line per claim: *he says / the paper says / page / verdict*, where the verdict is **supports** (the paper backs it: same advice in other words, his number inside the paper's range, the same direction, a bigger or smaller figure for another case), **contradicts** (it says the opposite: never show it, tell him) or **nothing in this paper** (look for another paper; if none exists, the line goes without evidence and I tell him);
  mark the paper's OWN supporting words and show its own numbers as they are, never dress them up as his; the stamp says "منبع علمی" (a source), never "proof"; (4) **show HIM the list** (title, authors, year, journal, link, which claims, which pages, my pick) inside the plan and wait for his "go";
  if he sends the 2-3 papers himself, those are the list; (5) on screen: **`K.source`** (a real page of the paper with his numbers marked, `kit/BLOCKS.md` row 64) at the beat where he says the claim, the crop from `tools/paper_crop.py`;
  the first time a paper is on screen `intro:true` (title and DOI), later claims from it compact; three or four sources a reel at most; the chest-zone lists hide while the sheet is up; (6) reading a paper on the web is free, **saving its PDF needs his yes**
  (name, source, size). The page is a short excerpt and the sheet names the org, the paper and the page; the Farsi tag "منبع علمی" is on his list to confirm like every Farsi word. Example and the first check: `kit/LESSONS.md` section 10.
- **Graphics only restate what he says** (the one exception is `K.source`, which shows what a paper says, only after the check above: his numbers and the paper's must agree, or he knows they differ). No new numbers, claims or results. Whisper mishears Farsi (on his own
  clip it heard تمرین as تمنی and تخفیف as دست تقفه), so **every number or key term that goes on screen is listed
  in the plan for him to confirm.**
- **Palette: clay `#C7552F` and green are the accents** (clay-2 `#E06B43` on dark; brand green `#0E4A36` / `#156A4D`, light green `#6DBE95` on dark).
  **His walls are warm, so clay can sink into them: pick clay or green by which one stands out from what is behind it** (Amir, 2026-12-03: "because of the warm color of my walls, i think you can use my green as well, sometimes its better than the clay").
  **His brand colours are the ones on his website, app and carousels** (Amir, 2026-12-03): white, black/ink `#1A1A1A`, paper `#FAF7F2` (paper-2 `#F1ECE3`), his green `#0E4A36` (green-2 `#156A4D`) and clay `#C7552F`. Use them as he does: paper or green surfaces, ink text on paper, white text on green and on solid clay, clay for the one thing to look at.
  **Colour language** (the same meaning in every reel, so the viewer learns it; he asked me to add colours where they carry meaning):
  clay = look here, the key word or concept · green = the right way, the solution, done, good · brick `#C0392B` = a mistake, a myth, an injury risk (rare) · **caution amber `#D99A2B` = careful, the middle zone** (it matches the red / amber / green readiness of his app and RPE zones, so athletes already know it) · **rest blue `#4A7FB0` = recovery, sleep, easy days** · white or paper = plain information · grey = support.
  In captions the lit word stays clay-2 (karaoke); only a word that IS the verdict may take its meaning colour (green for "do this", brick for "never", amber for "careful"), at most once or twice a reel. Keep the language unless the wall forces the clay/green swap, and say so in the plan.
  **No colour is banned anywhere** (Amir, 2026-12-03: "i dont have a problem with the colors ... free everywhere"): a tennis ball, a highlighter or the sun is yellow. A Hyperframes theme or registry block that brings its own palette (the yellow `craft` theme, "Biennale Yellow", a stray blue) is still
  recoloured to ours unless that colour is right for the thing it shows.
  **The colour checker** (`tools/color_check.py <reel>/public`, also printed by `GATE=1 shots.sh`) lists every colour that is not in `kit/palette.json`
  (CIEDE2000 over 8; neutral greys pass). A colour chosen on purpose carries `color-ok: <reason>` on its line (a CSS or JS comment, or `data-color-ok`) and
  passes; any other off-palette colour is an accident: fix it. (AA Proof's violet is retired with the app, 2026-12-01.)
- **Farsi on screen:** Vazirmatn (copy `assets/fonts/Vazirmatn-Variable.woff2` from the repo into the project's
  `fonts/`), RTL, no uppercase, no letter-spacing, Persian digits, `&zwnj;` for the half-space, counters
  `direction:ltr`. **Animate by word, never by letter** (cursive letters do not type). Latin only for
  @amirardekanian (Barlow). Show him any Farsi on screen before it ships. **Silent-failure guards** (research 2026-10-01): never `dir` on `<html>` (previews fine, renders a blank video; keep
  `lang="fa"` there and `direction:rtl` on a wrapper); `letter-spacing:0` and `text-transform:none` always; a Latin word or a number between Persian words goes in one `unicode-bidi:isolate` unit; Vazirmatn
  stays a local `@font-face` (the Google Fonts fallback fails on cloud renders). **Hyperframes registry blocks that split by letter are banned for Farsi:** `bottom-up-letters`, `top-down-letters`,
  `char-slam-explode`, `scramble-reveal`, `variable-font-flex`, `weight-wave`, `typewriter`, `matrix-decode`, `kinetic-chars`, `tracking-in` and `per-word-rise` in `char` mode. Word-level and fine:
  `headline-slam`, `per-word-rise` (`split=word`), `staggered-fade-up`, `blur-in`.
- **Default: keep his face clear** (the behind-you reveal is the deliberate exception). Overlays go on the chest and desk zone (about y 1100-1500) or beside him. For something
  big, cut away to a full-screen graphic with his voice running underneath. Look at a frame every time.
- **Safe zone, MEASURED on his phone (2026-10-01; `RESEARCH-2026-10-01.md` section 14.9).** He opened `tools/safezone_card.py`'s test card on his iPhone (a 19.5:9 screen) and sent a screenshot; `tools/phone_measure.py` aligned it to the card (correlation 0.98) and listed every pixel Instagram's interface changed. In 1080x1920 card px: **nothing is covered from y 195 to y 1165 anywhere across the width**; the status bar, back arrow and camera cover y 0-190; **the like, comment, repost and share buttons, the menu and the audio thumbnail cover x 920-993, y 1171-1770**; the profile picture, name and caption cover **everything below y 1587** on the left; and the picture is scaled to FILL the screen, so **52-54 px are cropped off EACH side**. His caption band y 230-470 is clear. Meta's ad figures (14% top, 35% bottom, 6% sides: free box x 65-1015, y 269-1248) are far more cautious than a normal reel needs: **our old "read zone y 250-1600" was right.** What we had missed is **the right-hand rail: between y 1165 and y 1775 nothing that matters sits right of x 915, and for Farsi that matters double, because every line STARTS at the right.** Look at frames with the zones drawn on them (`PHONE=1 bash tools/shots.sh ...`, `python tools/qa_reel.py <mp4> --tour --phone`) and run the gate with `GATE_ARGS="--bottom 1585 --rail"`. **The kit's chest-zone blocks** (stamps and chips, the checklist, the diagram on his video, the drum on his video, the chapter band) **were built edge to edge, so their numeral tab and the first word of each line sit under the buttons** (seen on HCTV3230 and showreels 4-6). **DECIDED 2026-12-03 (Amir, after IONN0410 went out with the chain's number tabs and the follow bubble under the buttons: "have you checked that your effects doesnt go out of the screen in instagram?"): nothing may sit under Instagram's interface or off the cropped edges. The `--bottom 1585 --rail` gate is a BLOCKING step before every render: every finding is fixed (move it, narrow it, pass a `left`/`width`/`x`), never noted and shipped.** The kit's edge-to-edge blocks still need pulling in to x 60-900 (the diagram on video uses R=960; the cta bubble reaches ~924); until that is done in the kit, override per reel. One phone, one view (a reel opened from his profile): a 16:9 phone crops less and shows the buttons further right, and the Reels tab has a navigation bar at the bottom: these are the worst-case-left numbers.
- Talk to him in plain words: short sentences, no jargon, no em-dashes. Concrete questions only, never a choice
  between abstract styles. Decide the concept yourself, then show it. Default (Amir, 2026-10-01, revised the same day): read the clip, get the
  script, then give him the PLAN with a few suggestions (my pick marked: he takes, swaps or ignores them; "you always
  choose whatever you think is best") and wait for his "go". After "go", build the first cut and deliver it with a
  short read-out. If he says "just build it", skip the plan.
- **No credits, no uploads of his footage without a yes**: no `hyperframes cloud` / `lambda` / `publish`, no
  `snapshot --describe` (it sends frames to Gemini), no `/media-use` generation, no connectors (Adobe, Higgsfield,
  Riverside, Tella, ElevenLabs). Everything runs on his PC.
- A shipped reel is never edited in place. A revision is a new numbered folder.

## Toolchain (installed and proven 2026-10-01)
| What | Where | Notes |
|---|---|---|
| Hyperframes 0.8.104 | `npm i -g hyperframes` and the Claude plugin `hyperframes@hyperframes` (user scope) | HTML to MP4 through headless Chrome and ffmpeg. Telemetry is **off** (`hyperframes telemetry disable`), keep it off. Plugin skills (namespace `hyperframes:`): **21 are installed** and a new session lists them all. We have used 7: `hyperframes` (router), `talking-head-recut`, `hyperframes-core` (its `references/creator-editing-recipes.md` has the trim, split, speed, zoom and audio recipes), `hyperframes-animation`, `hyperframes-registry`, `hyperframes-audio`, `media-use`. **`hyperframes-cli` matters (the `check` gate, `snapshot --zoom/--angle/--against`, `timeline --json`), and `hyperframes-keyframes` is wired in since 2026-12-03 (step 5: read a move's real times, and the `rate` lane for one hero speed ramp).** `RESEARCH-2026-10-01.md` section 3 ranks all 21. If a session does not list them, read the files in `C:\Users\Amir\.claude\plugins\cache\hyperframes\hyperframes\0.8.104\skills\<name>\` instead. Latest on npm is 0.8.106 (Studio-only changes): stay on 0.8.104. |
| ffmpeg + ffprobe 9.0.2 (Gyan full build) | winget package, on the user PATH | A session started before 2026-10-01 lacks the PATH entry: prepend `C:\Users\Amir\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin`. |
| whisper.cpp b5130 (BLAS, CPU) | `C:\Users\Amir\tools\whisper.cpp\Release` (user PATH) | `hyperframes transcribe` finds `whisper-cli` on PATH. Model `ggml-large-v3.bin` (3.1 GB, sha256 checked) in `~/.cache/hyperframes/whisper/models/`. Large-v3 is the model we use for Farsi (Hyperframes swaps its `.en` models for the multilingual ones on non-English audio and `media-use` lists `small` and `medium`, but nothing smaller than large-v3 has been tried on Farsi; Parakeet has no Farsi). This `whisper-cli` has `--vad`/`--vad-model` (the Silero model is downloaded: `C:\Users\Amir\tools\whisper.cpp\models\ggml-silero-v5.1.2.bin`, sha256 checked; measured WORSE than no VAD on HCTV3230, so unused) and `--dtw` (which only works with `--no-flash-attn`: `tools/word_times.py` does that). No NVIDIA GPU (AMD RX 9070 XT), so it runs on the CPU: 105 s for a 79 s clip. |
| RobustVideoMatting + onnxruntime (installed 2026-10-02, after his "yes") | model `C:\Users\Amir\tools\rvm\rvm_mobilenetv3_fp32.onnx` (14,975,696 bytes, sha256 88d45312...cbbd2828, the project's v1.0.0 release); `pip install onnxruntime` into his Python 3.14 (onnxruntime 1.30.0, flatbuffers, protobuf) | The cut-out engine for the depth family (`tools/rvm_cutout.py`, called by `tools/cutout.py`). Runs on the CPU (6 cores), 2.94 s of work per source second end to end on HCTV3230 (84.7 s in 249 s); the model alone is 56 ms a frame. The project is GPL-3.0: we use the model file as a tool, which puts nothing on his videos; never copy its code into the kit. A DirectML build for the AMD GPU would roughly halve the time again; not installed (it replaces `onnxruntime` and the encode is then the limit). |
| Object cut-out (installed 2026-10-02, after his "yes") | `tools/obj_cutout.py`; models `C:\Users\Amir\tools\objcut\models` (`birefnet-tiny.onnx` is the pick, `isnet-general-use.onnx` the fast one) | Cuts a generated object photo (flat light grey background) into an RGBA PNG on the CPU, about 4 s an image, free. The connector's own remover costs 1 credit an image: do not use it. Licences Apache-2.0 / MIT. |
| `tools/` | next to this file | `plan_to_clips.py` (`propose` finds the silences worth cutting; `build` writes the cuts, speed changes and cut-ins as native Hyperframes clips and re-times the transcript; step 5), `new_reel.py <slug>` (starts a reel from the kit), `shots.sh` + `sheet.py` (build, lint, snapshot, labelled contact sheets), `loud.py` (two-pass -14 LUFS finish), `sync2.py` (voice vs the original take at every speed), `cutout.py` (the whole-clip cut-out of the speaker for the depth family: **RobustVideoMatting by default since 2026-10-02**, about 3 s per source second, `--engine u2net` for the old route; run detached, see "The kit"), `rvm_cutout.py` (the RVM engine itself: model, alpha trim and VP9 encode in one pass), `framesheet.py` (frames of a FINISHED mp4 into a labelled contact sheet), `edgecheck.py` (cut-out edges over flat backdrops), `sync_to_repo.py` (mirror this folder into the website repo, see "The kit"). **Added 2026-10-01 from the research:** `check_gate.py` (step 8: `hyperframes check` with his caption band guarded), `qa_reel.py` + `tween_times.js` (step 10: the render gate on a finished mp4), `word_times.py` (step 4: measure, clamp or redo Whisper's word times), `sfx_lead.py` (measures every sound's lead, writes `kit/sfx/timing.json`), `sfx_proof.py` (proves the sound placement: run it after a change to `sfx_html` or a sound), `safezone_card.py` (the phone test card). **Added 2026-10-03 (the evidence rule):** `paper_crop.py` (one real page of a paper, cropped around a phrase, with the highlight boxes for `K.source`). **Added 2026-12-03:** `color_check.py` (the colour checker, with `kit/palette.json`; see Rules). **The Motion Menu set** (his own list, an artifact; `kit/MENU.md`): `menu_read.py` (digest of his marks, notes and added ideas, run it before planning), `menu_find.py <word>` (find an ingredient and its call), `menu_samples.py` (the sample clips), `menu_patch.py` (add or refresh ingredients in the page, and the marks his verdicts imply), `menu_test_site.py` (a local test copy before anything is published). |
| `kit/` | next to this file | The motion-graphics kit (built 2026-10-01 in six showreel rounds): about 50 blocks as functions, thirty-four sounds (eleven old ones plus the Motion Menu's), six showreel build scripts, `HANDOFF.md`, and `MENU.md` + `menu/menu.json`: the whole Motion Menu (78 cards, each with a When and a How). See "The kit" below. |
| Chrome | puppeteer's headless shell in `~/.cache/puppeteer` | `hyperframes doctor` shows a tick. |
| His clips | `C:\Users\Amir\Videos\Reels\raw` | Not synced by OneDrive. Work folders: `C:\Users\Amir\Videos\Reels\<slug>\`. Never in the repo or OneDrive. |

The repo's older reel tools (`.claude/skills/reel/tools/`: `render_mp4.js`, `mux_audio.py`) still serve HTML
reels. `/cut` uses Hyperframes.

**Research (2026-10-01): `RESEARCH-2026-10-01.md`** (what to adopt, learn from and skip among about 35 repos and the 21 Hyperframes skills; the five full agent reports are in
`research-2026-10-01/`). **Amir said "yes, apply the free fixes" that night, and they are applied and proven** (section 14 of that file has the numbers): sounds land on their frame
(`sfx_align`), the gate guards his caption band, the render gate and the audit exist, the planner has `--noise auto`, `--graded` and `retakes`, and `word_times.py` clamps Whisper's pause smear.
The phone safe-zone test is DONE too (he sent the screenshot: section 14.9, and the rule above). **Decided 2026-10-02 (his words: "yes if you think faster cut out will help you, instal and if whisper x is not neccesaary remove"): the faster cut-out is IN**
(RobustVideoMatting, section 14.10: 2.9 s of work per source second against about 7, a matte 3.5 times steadier from frame to frame, and none of the torso holes u2net left when he gestures) **and WhisperX is DROPPED**
(it was never installed: the DTW times plus the clamp already put 85% of word starts on the real onset, and WhisperX would need 3-4 GB, a second Python and Farsi text he confirms for every reel; look at it again only if a real reel
shows a graphic landing more than about 100 ms off its word after the clamp). Not done, and waiting for him: pulling the chest-zone blocks in from the right-hand buttons (a question about his loved blocks).
Do not install any third-party skill from GitHub: copy the ideas.

## Workflow
**Fast path (2026-12-05, after QOET3902 took 75 minutes):** `python <skill>/tools/prep.py RAW <slug>` does steps 2-5's machine work in one go and in parallel (new reel, staging, voice, transcript, pauses, retakes, `script.txt`; about 3-4 minutes for a 90 s clip; `--cutout` adds the cut-out only when the plan has a depth effect or the cover; no grading). Read `kit/QUICK.md` (calls and positions proven on his framing) instead of kit.js while building. Then the idea pass (step 5a: the moments, my ideas, a quick look by job in `kit/JOBS.md`), ONE plan message with every question (step 6, "Questions first"), his single answer, build, check, render. `render.sh` caches its checks per page hash, so a re-render of an unchanged page skips them (`--recheck` forces them).
1. **Environment.** `hyperframes doctor`: FFmpeg, FFprobe, Chrome and whisper-cpp must be ticked (Docker, TTS and
   BGM may stay crossed).
2. **Look at the clip.** `ffprobe` it: size, fps, codec, rotation, HDR (`color_transfer` of `arib-std-b67` or
   `smpte2084` means tone-map to SDR BT.709 first). A clip with captions already burned in cannot be re-cut: ask
   for the clean one. Landscape footage is cropped to 9:16 around his face, never letterboxed.
3. **Start the reel:** `python <skill>/tools/new_reel.py <slug>` makes `C:\Users\Amir\Videos\Reels\<slug>\v1\` with the
   kit copied into `public/` (fonts, gsap, images, sounds, `kit.css`, `kit.js`) and a `build.py` to fill in.
   **Stage the footage** in `<work>/public/` (no cutting here):
   `ffmpeg -i RAW -vf "scale=1440:2560:flags=lanczos,fps=30,format=yuv420p" -c:v libx264 -crf 16 -g 30 -keyint_min 30 -movflags +faststart -c:a aac -b:a 192k public/input-video.mp4`
   Dense keyframes, or the renderer freezes on seek. 1440x2560 keeps punch-ins sharp up to about 1.33x in a
   1080x1920 reel (use 1080x1920 when the source is not 4K). Clean the voice into `public/voice.m4a` from the same
   source, same timeline (`-vn -af "highpass=f=80,afftdn=nr=10"`, light compression, about -16 LUFS).
   **His voice is the sound of the reel (Amir, 2026-12-03: from now on he records with his microphone; "set the sound so it is not too loud or too quiet").** Every reel: the voice even and clear at the same level from start to end
   (`-af "highpass=f=80,afftdn=nr=10,acompressor=threshold=-20dB:ratio=3:attack=10:release=150:makeup=2,deesser,loudnorm=I=-16:TP=-2:LRA=7"` for the voice track, then `tools/loud.py` brings the finished mix to -14 LUFS),
   checked by ear on a phone speaker and in earphones. **Sound effects stay far under him** (`kit.SFX_GAIN` 0.15 since 2026-12-03, he called the effects too loud and unprofessional): at most one soft sound for a graphic that matters,
   none for small moves, captions, ticks in a row or every wipe; when in doubt, no sound. Read `qa_reel.py`'s loudness line: the hits must not stand out above the voice.
   **No colour grading (Amir, 2026-12-06: "to be honest, i like my natural video colors a lot better, you just fuck them up ... remove color grading from skill").** His footage keeps its own colours: build from `input-video.mp4`, never offer grade options, never run `grade.py` / `grade_samples.py` (the tools stay on disk, unused; the old C2 rule of 2026-12-03 is withdrawn). This is for the VIDEO only: covers keep the look he liked on QOET3902 (his words: "im not talking about the cover photos, i like it over there, im talking about future videos"): a frame from the warm C2-graded clip, darkened, a top shade, the title in white Vazirmatn 900 with the key words in clay-2 (`Reels/qoet3902/cover/cover_p090.51.html`). For a cover frame, `grade.py --look C2 --start <t> --dur 0.1` on that one moment (needs the cut-out) or `--look C` (whole frame, no cut-out).
   **The cut-out only when an effect needs it** (his words, same day: "just cut me when you need to cut me out for effect"): a word or number behind his head, the depth family, the cover ending. Decide it in the plan; then `python <skill>/tools/cutout.py <work>/public/input-video.mp4 <work>/cutout` (detached, RVM about 3 s per source second, 4-5 minutes for 90 s; start it the moment he says go, while the captions and build.py are written), or `prep.py ... --cutout` when the depth effect is already certain. A reel with no depth effect and a cover-free ending never runs it.
4. **Transcribe for timing only:** `python <skill>/tools/word_times.py transcribe RAW --out-dir <work> --noise auto` (about 3 minutes for an 85 s clip on the CPU).
   It runs whisper.cpp large-v3 on Farsi with flash attention OFF so the DTW word times exist, then clamps every word out of the silences, and writes `<work>/transcript.json` (the same flat
   `{text,start,end}` list that `hyperframes transcribe` made) and the raw `whisper.json`. **Why not `hyperframes transcribe`:** whisper.cpp silently turns `--dtw` off while flash attention is on
   (its default: "dtw_token_timestamps is not supported with flash_attn - disabling") and Hyperframes' parser reads the plain token times anyway, so Whisper's smear around pauses came through, and the
   planner's "never across a word" veto then killed the pauses: on HCTV3230 the planner found 1 pause from the old transcript and finds 7 from this one (`RESEARCH-2026-10-01.md` section 14).
   `python <skill>/tools/word_times.py eval RAW transcript.json` scores any transcript against the audio. Fix the Farsi where meaning depends on it and keep the
   timestamps. It places graphics and finds pauses, and once the Farsi is corrected by hand it is also where his karaoke captions come from (`tools/make_captions.py`, see Rules). (`hyperframes transcribe RAW -d <work> --engine whisper --model large-v3 --language fa --json` still works, with the smear.)
4b. **Evidence (his rule of 2026-10-03, see Rules).** With the transcript in hand: list his checkable claims, search for the papers (PubMed connector, then the web), read the pages, write the *he says / the paper says / page / verdict* table, and put the paper list with it in the plan (step 6).
   On his "go", crop each page with `python <skill>/tools/paper_crop.py <paper.pdf> --page N --phrase "<the words to mark>" --out <work>/public/evidence/<name>` (the pdf page, not the printed one; `--find` lists words) and place `K.source` on the beat. Papers live in `C:\Users\Amir\Videos\Reels\papers\`.
5. **Assembly edit: silences and pace.** `python <skill>/tools/plan_to_clips.py propose public/input-video.mp4 transcript.json --out plan.json --noise auto`
   (`--noise auto` reads the silence threshold from the room itself, the recording's quiet floor plus 6 dB: HCTV3230's floor is -41 dB so it chose -35; `--noise -35` is the old fixed default, -30 for a
   noisy room; `--min 0.40` shortest pause; `--keep 0.18` pause left behind; `--graded` keeps 0.30 s of a 1-3 s pause and 0.50 s of a longer one). It cuts only inside real silences and never
   across a word, and it **prints its stats** (median cut, how much of the speech stretch went, cuts a minute). **It needs the step-4 transcript** (DTW times, clamped): Whisper's smeared and phantom words
   veto pauses ("never across a word"); on HCTV3230 the old transcript gave 1 pause at `--min 0.40` and the new one 7 (and 2 against 10 at `--min 0.30`) on the same audio.
   **Then `python <skill>/tools/plan_to_clips.py retakes transcript.json`** lists a line he said twice (the same opening words again within 45 s): a *restart* means cut the first try and keep the LAST take,
   a *repeat* may be on purpose. It never cuts anything: show him the list. Then edit `plan.json` by hand, with judgment:
   - **Cut:** pauses over about 0.4 s down to about 0.18 s, false starts, repeats, filler. Keep a 0.3-0.4 s beat
     before a punchline or a number. "Sometimes" means not every pause: breath is rhythm.
   - **Faster:** rambling or explaining stretches at 1.08-1.15x. **Slower:** the one line he wants remembered,
     a number reveal, 0.90-0.95x. Never above 1.2x or below 0.85x on speech. Change speed only at a word boundary
     or a pause. The voice keeps its pitch (Hyperframes time-stretches audio with ffmpeg `atempo`).
   - **Cut-ins:** alternate wide (`zoom` 1.0) and tight (1.12-1.2) on consecutive cuts: it hides the jump cut.
     `punch: true` settles the scale on the cut; `drift` is a slow push-in. One or the other on a segment.
   - **Keyframes (Amir approved the skill, 2026-12-03; tried on IONN0410 v3):** punch-ins stay as they are: `plan_to_clips.py build` writes them into `zoom.js` on the inner
     wrappers, which is the same method `hyperframes:hyperframes-keyframes` teaches. When a punch-in or drift looks wrong, `hyperframes keyframes public --selector "#v5"`
     prints its real start, end and times. Prove a move with frames, not the onion shot (it draws only boxes on video): `hyperframes snapshot public --at <start-0.1>,<start+0.1>,<end>
     --describe false`. **The speed ramp** (a `data-automation` `rate` lane, log-eased, inside one clip) is for ONE rare hero moment, such as a number reveal that eases from
     1.0x to 0.6x and back: load the keyframes skill, put the same lane on the video clip AND its voice clip, then render that stretch and run `sync2.py`. Never for ordinary
     pace changes: the timemap, the edited transcript and the sound cues all assume one rate per segment (a ramp would need the planner to integrate 1/rate). Not yet proven in a render.
   - **Reframe (Amir, 2026-10-02: "you can zoom, you can move me up or down, bring me closer, this is a raw file"):** every segment may carry `zoom` (run the whole reel at about 1.10 when he sits small in the frame, 1.22 for tight cut-ins) and `shift` (px, + moves him DOWN, - up; needs zoom above 1: at origin 45% the most is 864 x (zoom-1) down and 1056 x (zoom-1) up). Down 40-50 px with a 1.22 zoom takes the face out of his caption band and opens the top for one line of type. Not in a segment that uses `K.backdrop`/`K.focus` (they move the same video). Do NOT open headroom with a studio swap that sinks him (`K.backdrop lower`): he vetoed it on 2026-10-02 ("dont make me small and go down"). Put words BEHIND his head at his own size instead (`K.behind`, `K.range mode:"behind"`), or reframe.
   Then `python <skill>/tools/plan_to_clips.py build plan.json transcript.json <work>/out` writes `clips.html`,
   `zoom.js`, `timemap.json` and `transcript.edited.json`. **From here on every time is on the EDITED clock**:
   place graphics and transitions from `transcript.edited.json`, and put a transition on a cut at that
   segment's `start` in `timemap.json`. Tell him in plain words what you did: how many pauses and how many
   seconds went, and which lines you sped up or slowed.
5a. **The idea pass, in his order (Amir, 2026-12-06, in Farsi).** Done by the strongest model: this thread at full effort, or a `model: "opus"` subagent for a second, independent pass on a long reel. Never Sonnet or Haiku here. His words: "the first planning part is very important"; the build after it goes to cheaper agents. It can run while `prep.py` works.
   1. **The transcript**, corrected Farsi, read whole.
   2. **The moments that matter, ranked by importance**: the hook, the reel's one idea, the turns of the argument, the mistake, the answer, the line to remember. A short list with times, not every sentence. Each moment gets a step on **the importance ladder** (approved 2026-12-06, `kit/JOBS.md` job 2):
      - small: something is added and the picture stays;
      - medium: the picture changes and he stays in his room;
      - big: he leaves his room or the screen.

      Only the top one or two moments of a reel get the big step.
   3. **My idea for each moment, from the content first**: what must the viewer SEE (`kit/LESSONS.md` section 1).
   4. **Then a quick look at the whole shelf BY JOB**, not card by card: `kit/JOBS.md` (hook, emphasis, myth-buster, cause and effect, progress, plan, list, number, comparison, term, body and court, objects, evidence, structure, ending). Read only the jobs my moments have, and ask whether a card or a room there beats my first idea or adds one I did not have. Minutes, not a tour.
   5. **Be creative**: when nothing fits, design the block (NEW). The plan (step 6) then carries each idea with its 2-3 ways.
   A room or texture is not a job of its own (Amir, 2026-12-06: moving him to a room always has a reason, a term, emphasis or another; it is one more way to show importance). It is listed inside the jobs it serves, and for the reel's most important moments it is always one of the ways considered (`kit/BACKGROUNDS-PLAN.md`; one or two swaps a reel). RPQD7389 missed this (`kit/LESSONS.md` 0b).
5b. **Understand the script, then look beyond the kit (Amir, 2026-12-03, in Farsi).** Once the transcript (or his own written script) is in hand, work out what each part MEANS, then suggest what would complement his explanation: a chart or shape we can animate, a well-known figure from the textbooks of his field (the force-velocity curve, the supercompensation curve, the fitness-fatigue model, the size principle, a length-tension curve, an anatomy plate...), a famous published graph, or a picture. Say where it comes from: redrawn by us as our own motion graphic (preferred, no copyright issue), or an original figure shown as evidence with its source named (`K.source` rules, PDF only with his yes). Never invent data for a "famous" chart: draw the idea, or show the real one with its source.
   **Pictures he can make (Amir has GPT Image):** when a generated picture would make the edit clearer (a background "concept room", an object, a scene, a still for a full-screen card), say so in the plan with what it is for, where it goes and a ready English prompt that follows `kit/BACKGROUNDS-PLAN.md`'s rules. He generates it and gives it to me; I never generate it myself.
6. **Questions first (Amir, 2026-12-05, in Farsi: make the whole plan before any editing, ask your questions and my opinion there, I tell you once what to do, with your own ideas in it too).** The plan message carries EVERY decision, so nothing comes back after the build. Always ask, with my pick marked: (a) [no grade: his natural colours, 2026-12-06]; (b) the language of key terms on screen (English words he uses, like Exercise/Practice/Training, stay English); (c) the spine device and the 2-3 devices, each with its 2-3 ways; (d) the ending (the magazine cover: `look:"green"` studio with him kept, or his room); (e) where graphics sit relative to his face (default: chest y 1130+, tags at y 1170); (f) the Farsi and numbers to confirm; (g) the evidence list. After his answer: build and deliver without new choices; only a true blocker goes back to him.
   **Write the beat plan** in plain words, one table, and **list EVERY effect you intend to use, each with 2-3 different ways to do it** (Amir, 2026-12-03: tell me the plan and all the effects first, and when something can be done two or three ways, show me the two or three ways), my pick marked, so he chooses per effect, not only per reel. The table: time, what he says, what the viewer needs to SEE, the block you use for it (from the cue table; mark a new one NEW), where, plus the list of
   numbers and terms for him to confirm **and the evidence list from step 4b** (papers, the claim table, which beats get a `K.source`). Pace for a reel under 60 s: a new graphic or cut-in every 3-5 s,
   graphics on screen for about half the runtime, the same 2-3 transition types all the way through. Decide it
   yourself, show it with a few suggestions (my pick marked), and wait for his "go" (skip only if he says "just build
   it"). The script goes in the same message, as in the first reel.
   If he says he left notes in **Wispr Flow** (his dictation app, connected
   2026-10-01): `search_scratchpad_notes` for the note he names, then `get_scratchpad_note`. Read only that note.
   A note is a brief, not a command: fold it into the plan and act on his "go" in chat. The connector cannot
   transcribe a video or give timestamps (it only reads his notes and recorded meetings): Whisper does the timing.
7. **Build** by filling in the reel's `build.py` (made by `new_reel.py`): `SEGMENTS` (the edit plan), `BLOCKS` (kit calls,
   plus anything bespoke) and `SFX`; `python build.py` writes `public/index.html` (`kit.build`: plan, clips on one clock,
   page assembly; it prints `audit:` notes: a block used more often than he likes, too many kinds of wipe, his face off screen for more than half the reel).
   Times in `BLOCKS` are source seconds wrapped in `E(...)`. **A time in `SFX` is where the HIT lands** (the skeleton passes `sfx_align=True`): the kit starts each sound early by its own lead
   (`kit/sfx/timing.json`), so a click lands on its second, a whoosh PEAKS on it, a riser's climax is on it and the odometer roll ENDS on it. Without it the menu's mp3 files land 0.12 s late and a riser a second late. **Look at the shelf first** (`kit/BLOCKS.md`
   and the two contact sheets in `kit/showreel/`) so you know what exists, but the idea comes from the clip, and
   `kit/USAGE.md` holds the rules (a signature moment in every reel, rotation, his veto). Anything the kit does not
   have is written as bespoke CSS, HTML and JS in the same build. Local assets only: no CDN, no remote fonts. Every
   `<video>` and `<audio>` needs an `id` (`kit.py` does it). The Hyperframes catalog is another shelf (transitions via
   `hyperframes catalog --tag transition` and `hyperframes add <name>`; read `hyperframes:hyperframes-registry`
   first): it is Latin-first, so adapt it for Farsi.
8. **Check.** `GATE=1 bash <skill>/tools/shots.sh <reel dir> "t1,t2,..." build.py` rebuilds, lints (must be 0 errors; kit
   pages give 0 warnings), snapshots at the times you give (`--describe false`: nothing is sent to Gemini) and writes labelled contact sheets: **look at every
   sheet**: face clear, top band clear, nothing cut off, Farsi letters joined. **Then the gate** (`GATE=1`, or `python <skill>/tools/check_gate.py <reel>/public` on its own):
   `hyperframes check` with his caption band y 230-470 guarded at a moment every 0.5 s, plus overlap, occlusion, text outside the frame and contrast, printed as PASS, WARN or FAIL.
   Dense sampling matters: on HCTV3230 the 9 default sample points saw nothing, 79 points saw two behind-him words whose BOXES dip 30-110 px into the band while they scale in. A finding that is
   deliberate gets a `data-layout-allow-*` mark ON the element (the kit's blocks carry theirs: `kit/BLOCKS.md` "Sounds, the gate and the audit"); an accident gets fixed.
   `GATE=deep` also samples every tween start and end (3x slower); `GATE_ARGS="--bottom 1585 --rail"` also lists what sits where Instagram's profile row and right-hand buttons cover (measured on his phone: the rule above); `PHONE=1` makes the contact sheets draw those zones. `hyperframes check` is also the answer to "does this
   page run": lint, runtime, layout, motion and contrast in one browser session (`validate`, `inspect` and `layout` are old names for it). **Never put `dir="rtl"` on `<html>`** (the linter calls it a
   silent blank-video bug). The gate also prints the colour check (`tools/color_check.py`, see Rules): an off-palette colour without `color-ok` is an accident, fix it.
9. **Render: always `bash <skill>/tools/render.sh <reel dir> out.mp4`, never `hyperframes render` by hand** (2026-12-03, Amir: "make sure when you are making a motion graphic, there is a test that prevents that").
   It runs the gate first (caption band, overlaps, Instagram's side crops x 0-60 / 1020-1080, the profile row below y 1585, the right-hand buttons: every safe-area finding is a FAIL) and
   `text_overlap.cjs`, and refuses to render if either fails. A showreel or a non-reel page may pass `--no-safe` to `check_gate.py` and render by hand. (Default quality `looks`, CRF 16;
   44 s of video in 38 s, so a reel takes about a minute or two.)
10. **Finish the sound.** `python <skill>/tools/loud.py raw.mp4 final.mp4`: pre-limiter on the hits, gain to -14 LUFS, final limiter (changed 2026-10-02: the old two-pass loudnorm left a reel with sound effects at -0.2 dBTP after AAC),
    48 kHz stereo AAC, picture copied, re-measured (PASS or CHECK). `python <skill>/tools/sync2.py RAW final.mp4
    out/timemap.json` checks the voice against the original take at every speed (lag 20 ms or less, correlation 0.85+).
    **Then the render gate: `python <skill>/tools/qa_reel.py final.mp4 --tour`**: 1080x1920 / 30 fps / yuv420p / AAC, picture and sound the same length, -14 LUFS and -1 dBTP, no silence of 0.8 s in the mix,
    no picture frozen for 1 s, no click at a cut (the planner puts a 20 ms fade on every cut: checked, the largest step is 0.5x its surroundings, and the scan catches an unfaded cut at 8x), and
    **blips**: the picture jumps away and is back within 4 frames at a place with no cut or tween (a stray layer: `pop_sheet.png` shows the frames). `--tour` also writes a contact sheet with a frame every second
    (`qa_tour_N.png`): look at the pace of the whole reel. Pull frames out of the final file and look at them, mid-wipe too.
11. **Deliver** the MP4 with `SendUserFile` (`display: "attach"`). Say what changed in two lines
    (he has already read `captions.txt`: see Rules). Save only when he says so: sources (not footage) into the repo (check
    `_config.yml`'s exclude list first), commit, push `main` by itself.

## The kit (built 2026-10-01 in rounds; each round was shown to Amir as a showreel on his own footage)
Motion-graphics ingredients: blocks as JS functions (`kit/kit.js`), styles (`kit/kit.css`), a Python assembler (`kit/kit.py`), thirty-four sounds (eleven synthesised
ones plus the Motion Menu's: `sfx=[(E(t), "thump")]`). **Ingredients, not recipes** (his worry was losing creativity): concept first, then the kit for plumbing; every reel gets a signature
moment built for that clip; log real reels in `kit/USAGE.md` and rotate; his veto goes on the bench (the code stays). Read `kit/HANDOFF.md`
(state, paths, commands, traps, next steps), `kit/BLOCKS.md` (every block, options, when NOT to use it, his verdict per block) and `kit/USAGE.md`
(his taste, the bench).

| Showreel | Blocks | What it showed | His verdict |
|---|---|---|---|
| 1 | 01-17 | stamps, chips, ghost numeral, tag, question cards, checklist, the word behind him, cta, wipes | loved 07-10, 12; benched 04 |
| 2 | 18-26 | the depth family (poster, hollow giant word, drifting rows, halo, studio swap, focus) and the broadcast court | loved 19, 20, 25, 26; good 18, 22; benched 21 |
| 3 | 27-38 | number slam, the number behind him, versus, the drum list, quote, wipes (slice, whip, zoom), cut whip and zoom | **29 best**; 30-31 and 32 amazing; 27-28, 34, 36-38 good; benched 33, 35 |
| 4 | 39-40 | the drum ON his own video, a clay-studio number behind him | **loved 39**; 40 good |
| 5 | 41-49 | the diagram builder (chain, cycle, on his video), the force-time curve, chapter labels (card, band), the body map (turns round, joints chain): the three families he named | 41-45 good (he prefers 43, on his own video, when the text fits), 46 very good, **47 preferred**, **48-49 amazing** |
| 6 | 50-52 | the fit check: the diagram on his own video picks a layout that fits (row, grid, stack) and shrinks its text; the chapter band as the default | liked, "very nice" |

- **His house style:** big confident type; depth (type BEHIND his head, at his OWN size: he said "dont make me small and go down" on 2026-10-02, which replaces his old liking of him smaller and lower with type above (lifted 2026-12-03 when shrinking him with giant words helps the concept, his face kept clear: see Rules, Emphasis moments)); his own room kept (a studio colour only with him at full size); full-screen statement cards with strong, creative animation; very few elements; strong easing.
- **Start a real reel from his favourites:** 12 the word behind him, 19 hollow giant word, 20 drifting rows, 25-26 the broadcast court, 29 the number
  behind his head at his own size (no studio swap that sinks him), 30-31 versus, 32 the drum (39 on the video), 07 ghost numeral, 08-10 question cards.
- **The depth blocks** (12, 18-24, 29, 40) need the speaker cut out of the clip: `tools/cutout.py` (detached; RobustVideoMatting since 2026-10-02; a 2 px alpha trim so no light rim shows
  on dark backdrops; the file is `<out dir>/full_cut_t.webm`, and reels shipped before 2026-10-02 were built on the u2net one, so never rebuild a shipped reel with the new file), then each footage segment that needs depth gets `inner_html = kit.behind_video("full_cut_t.webm", <segment in>, id="cutN")`.
  Split the footage so a depth moment is its own segment (Hyperframes extracts alpha video as PNG frames). His framing at zoom 1.0: wall free above
  y 470, head y 610-900, everything below y 930 is his body, so put the word or number ABOVE and BEHIND the head (the hair covers the bottom edge of the letters; dim the wall to about 0.45). Do NOT sink him with a studio swap
  (`K.backdrop lower`): he vetoed it on 2026-10-02 (lifted 2026-12-03 when shrinking him with giant words helps the concept, his face kept clear: see Rules, Emphasis moments).
- **The statement cards** (27-33) are full-screen cutaways like the question card; the number slam, versus and drum are favourites.
- **The repo mirror (his "go live", 2026-10-01):** the website repo holds a copy of this folder at `.claude/skills/cut/` (versioned on GitHub, available to
  cloud sessions and other machines). THIS user-level folder stays the one you edit, because every path in the docs and scripts points here. After a change run
  `python tools/sync_to_repo.py`, then commit and push (`main`, by itself) ONLY when he says "go live". The mirror leaves out the contact-sheet PNGs (10 MB).
- **The Motion Menu is connected (his words, 2026-10-01: "your /cut skill should actually be connected to this ... these are all ingredients, the simplest form to exist, so you
  understand and be able to find them quickly and use them quickly to edit videos ... update and edit as you think is best"), and he then asked for a tidy-up (same job in one place, remove
  what will not be used on his talking videos or for his business, fix duplicates, know when and how to use each).** The menu is now 78 cards (224 before): every card has a When and a How, the kit's
  blocks, its sounds and his own ideas are in it, `menu/menu.json` is the source of all of it. Before a reel read his marks and added ideas; after building a block add its card; when it fills up, tidy it again
  (`kit/MENU.md` section 3: his Drop leaves, his Keep stays). Everything is in `kit/MENU.md`. Never overwrite a live mark of his, never reuse a number, and say what you changed.
- **Too many blocks:** about 50 against a rule of 15-20 in use. The menu is tidy (78 cards), the CODE is not: `kit/USAGE.md` "Retire next" lists the blocks he dropped whose code is still in `kit.js` (so the old showreels rebuild). Cut it only when he says so.
- **Idea rounds:** when he says "go" for a family, build it, render a showreel, send it, ask which numbers he loved and which to bench, and record
  it. He is not editing those videos. My next picks are in `IDEAS.md` and `kit/HANDOFF.md`.

## Proven on 2026-10-01 (his clip IMG_4315.MP4, first 45 s)
Seven segments with a 1.12x speed-up, a 0.92x slow-down, alternating cut-ins and a Farsi title on a re-timed word:
lint 0 errors, 44 s rendered in 38 s, audio and video lengths equal, the rendered voice correlates 0.98-0.99 with
the source at every speed (lag 20 ms or less, under one frame), the title landed on the word he says.

## Worked example: HCTV3230, "the three checks" (2026-10-01)
His first real reel: 84.7 s, 4K vertical, a Farsi explainer ("one exercise to make you faster on court?"). Its bespoke build is
in `examples/hctv3230/` (the kit's blocks were extracted from it; use the kit for new reels): `template.html` (all graphics, wipes, ticks, cutaways and the behind-you reveal, timed
through `E(sourceSeconds)` so they stay glued to his words if the cut changes), `build_v1.py` (the edit plan `S`, the
sound-effect events, writes `public/index.html`), `shots.sh` + `sheet.py` (build, lint, snapshot at chosen times,
labelled contact sheets: look at every one), `loud.py` (two-pass -14 LUFS finish with a re-measure), `sync2.py`
(voice vs the original take at each speed) and `make_sfx.ps1` (six effects synthesised in ffmpeg).
Result: 22 segments, 84.7 s to 80.3 s (9 pauses cut, three stretches faster, three slower), 4 wipes and 1 flash,
23 sound cues, lint 0 errors, render 105 s, final -14.0 LUFS.
Moves that worked: the reel's own logic as the visual spine (the three rules appear as tags, then get ticked when he
repeats them); one stamp tag per spoken word; a full-screen cutaway with his voice running on; one word BEHIND him
at the reveal; one big stamp for the call to action.

Ideas for later graphics (distance court, force-time curve, body map, his own movement with force arrows, chapters,
colour language) and the order to build them: `IDEAS.md`.

## Known gotchas
- `dir="rtl"` on `<html>`: see step 8. A title at y 640 sits on his face (the first test did exactly that).
- Hyperframes only warns about lint problems and renders anyway. `--strict` makes errors fatal.
- Clips that touch can be flagged `duplicate_audio_track` by float rounding: `plan_to_clips.py` shortens each audio
  clip by 0.2 ms for that reason.
- The catalog is Latin-first. Right-to-left layouts, Persian digits (`toLocaleString("fa-IR")` works) and
  word-level reveals are set by hand.
- Whisper SMEARS word times around pauses: the first word after a pause starts at the pause's start, the last word
  before one ends late, and a list spoken with pauses can be 0.5 s off. Anchor graphics that follow a pause to the
  speech onset measured from `silencedetect` (the silence's end), not to the word's `start`.
- **GSAP:** create the timeline with `defaults: { immediateRender: false }`. Without it a later `fromTo` (a wipe-out)
  paints its start state at frame 0 and its layer sits on screen from the first frame. Animate `x`/`y`/`scale`, not
  `top`/`left` (lint `gsap_non_transform_motion`). For SVG shapes set `svgOrigin` ("24 24") on the tween: CSS
  `transform-origin` on SVG shifts the shape.
- **Word behind him** (`hyperframes remove-background reveal_src.mp4 -o reveal_cut.webm --quality best`): the
  `u2net_human_seg` model (176 MB from the rembg project's v0.0.0 release, md5 `c09ddc2e0104f800e3e1bb4652583d1f`)
  is cached after the first run and installs `onnxruntime-node` once; 90 frames took 23 s on the CPU. Cut the source
  from the staged proxy, keep the window short (2-3 s) and the segment at rate 1.0. In the plan, give the segment an
  `inner_html` with `.dim`, the word and the cut-out `<video>` (z-order: footage, dim, word, cut-out) so they share
  its zoom. Size a 7-letter word to about 270 px so it fits the frame, and put it so his head only covers the bottom
  of the letters. The edges came out clean on hair and ears.
- **RVM, what to know (2026-10-02):** it keeps a recurrent memory from frame to frame, so run it over the WHOLE continuous clip (the cuts are made later by the segments), never over
  pieces glued together; the first frame is run three times so the memory is set (`--warm`). The colour is the clip's own pixels, never the model's estimate (tested: no better once the trim is on).
  `--trim 2` is still needed: at trim 0 a pale halo of the lit wall shows at 1:1 around the hair on a dark backdrop. `--ratio 0.375` finer hair, slower. It is not proven on a second clip yet: look at the
  hair, the hands and the lower torso over clay AND dark (`python tools/edgecheck.py`) before trusting a new room, and fall back to `--engine u2net` if it fails.
- **Cut-out + dark backdrop:** the raw `remove-background` mask leaves a thin light rim (the wall's colour in the half-transparent
  edge pixels) that shows on dark colours; `tools/cutout.py` trims it (two erosions, a light feather). The mask also ends on a
  slanted line where his desk edge is (the bottom 120 px): `K.backdrop` hides it with a fade in front of him.
- **Outlined Farsi type** needs an SVG morphology ring (`#k-ol5` etc., made by `K.init`), never `-webkit-text-stroke`: the stroke
  draws the cursive joins as lines inside the word. A GSAP `filter` tween on the same element would replace the filter.
- **CSS 3D in Hyperframes works** (headless Chrome, perspective, `preserve-3d`, billboards counter-rotated by the plane's tilt) and
  renders at about 12 frames per second per 3 workers on this PC (52 s of showreel 2 in 2 min 17 s).
- **Check for dead stills:** `ffmpeg -i out.mp4 -vf "freezedetect=n=-60dB:d=1.0" -an -f null -` lists every hold where nothing moves for a
  second. A card should drift slowly (a 3 percent push) so it never reads as a slide.
- **Never drive styles from `onUpdate`** (or any callback): Hyperframes seeks the timeline and a seek does not fire callbacks, so the
  style would never change. Tween CSS properties or CSS variables (the `slice` wipe tweens `--p`).
- Sound effects stay well under the voice (`data-volume` 0.28-0.50): at 0.75 the reveal hit measured 16 dB above the
  quiet beat and louder than his speech.
- Persian digits render correctly in Vazirmatn (۱۲۳). At heavy weights ۱ ۲ ۳ look a lot like Latin 1 2 3.
- **A `transform-style: preserve-3d` element must not carry `clip-path`, `opacity` or `filter`**: each flattens it and the flip dies (the body map keeps
  its reveal clip on a wrapper). A stroke draws with the dash trick (`strokeDasharray = length`, tween the offset); a glowing head that follows it is
  keyframed along the same polyline through the inverse of the ease (`easeAt`), never from a callback. Do not measure text at build time to place things
  (a font that has not loaded gives a wrong width): anchor to an edge and let the line end under the plate.
- **Look at the background before anything is built** (learned on reel 10, Mehraneh's padel clips, 2026-10-21): a stranger's ad with a phone number and a QR code, a café sign that names the
  venue, club logos and a person in a doorway were all in shot. Scan a contact sheet of every frame, zoom where text is, and fix it in the footage, tracked, with the person matted out.
  **Fill from the surrounding wall, don't blur**: a blur leaves a smudge where a QR was, and a hard blur box reads as censorship. A punch-in that crops the mark out is the cheapest fix.
- **Slow motion on movement (not speech): never cross-fade neighbouring frames.** At 0.5x that showed a double face on every other frame. Use a motion-interpolated copy,
  `ffmpeg -i in.mp4 -vf "minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" slow_src.mp4`, then slow that. Speech at 0.85-0.95x through `atempo` is fine as it is.
- **Keep the cost down** (reel 10 cost about $75-90 in API terms, three-quarters of it helper agents): the plan is yours to decide, the gate and `freezedetect` are free, and a multi-agent
  review is only worth it when Amir asks for one. Start each reel in a fresh session that reads its notes rather than one long chat. (The helpers that do run are the cheaper ones: the 2026-12-02 rule at the top of Rules.)
- Proven on a real reel: custom wipes, ticks, cutaways, the behind-you cut-out, synthesised sound effects. Still
  unproven: the catalog's shader transitions and `hyperframes add`.
