# /cut quick sheet: calls and proven positions (read THIS while building; open kit.js only for a new block)

Written 2026-12-05 after QOET3902, so a build does not start by reading kit.js. Positions are measured on Amir's framing (his desk, 4K vertical, staged 1440x2560).
Every time is `E(sourceSeconds)`. Positions are 1080x1920 frame px.

## His framing
| Segment | Head | Chin | Free for graphics |
|---|---|---|---|
| wide `zoom 1.10` | y ~480-900 | ~950 | chest y 1130-1590, x 60-900 |
| punch-in `zoom 1.22, shift 40, punch` | y ~520-960 | ~1080 | chest y 1170-1590 |
| depth word `zoom 1.10, shift 60, depth` | top of hair ~600 | | word top 470, size 210 (letters above the hair, the head covers their foot) |
| cover `zoom 1.0` | y ~550-960 | | words from kit.cover_html |
Never: y 230-470 (his captions), x < 60 or > 1020 (phone crop), right of x 915 between y 1160-1780 (buttons), below y 1585 (name row).

## Segments (build.py)
```python
seg("name", in_s, out_s, zoom=1.10, drift=0.03)                 # wide
seg("name", in_s, out_s, zoom=1.22, shift=40, punch=True)       # cut-in (alternate with wide)
seg("name", in_s, out_s, shift=60, depth=True)                  # a word behind his head (inner_html = kit.behind_video(...))
SEGMENTS[i]["inner_html"] = kit.cover_html(in_s, look="green")  # the ending (zoom 1.0), then K.cover({ at: E(in_s) })
```
Keep the planner's pause AFTER a key word (extend the depth segment over it): the word gets 1.4 s instead of 0.6 s.
No colour grading (his rule 2026-12-06): `kit.build` uses `input-video.mp4`, his natural colours. Run the cut-out only when the plan has a depth word or the cover.

## Blocks, the calls that worked
```js
K.stamps(["ساعت بیشتر"], { at: [E(t)], y: 1110, tone: "paper"|"green"|"ink", size: "sm", variant: "pop", out: E(t) });  // rows at y 1110 / 1262 / 1414 (wide); sm rows 1200 / 1330
K.tag("مربی بدنسازی", { at: E(t), out: E(t) });                         // default now x 90, y 1170 (chest)
K.behind(SEG, [{ text: "EXERCISE", tone: "paper"|"clay", size: 210, top: 470 }], { at: [E(t)], out: [E(t)], dim: 0.45 }); // Latin text -> Barlow automatically; set el.style.color for light green #6DBE95
K.phase('<img class="k-phball" src="img/ball.webp">', "title", [{ label, amount, at, tickAt }], { at, out });   // create BEFORE other blocks; needs CSS .k-phball{width:58px;height:58px;display:block}
K.climb(["EXERCISE", "PRACTICE", "TRAINING"], { at, nodeAt: [t, t, t], out });   // staircase = "more"; Latin labels -> Barlow
K.diagram(["a", "b", "c", "d"], { at, nodeAt: [...], out, layout: "grid", y: 1215 });  // on his video; 4 short nodes
K.cover({ at: E(coverIn) });                                                       // with kit.cover_html in the last segment
K.captions(CAPS, { hide: [[t0, t1], ...].map((a) => [E(a[0]), E(a[1])]) });     // hide while a word is behind him and on the cover
```
Other blocks (versus, number, range, effect, zones, battery, zoomout, barrier, bars, gloss, source, bodymap, curve): signatures in `BLOCKS.md`; the IONN0410 build (`Reels/ionn0410/sources/build_v3.py`) and QOET3902 (`Reels/qoet3902/v1/build_v2.py`) are working examples to copy from.

## Sounds
`SFX = [(srcSeconds, "pop"|"thock"|"whoosh"|"chime"|"knock"|"swish"|"thump"), ...]`, about 9 for 90 s; none for ticks, rows, captions.

## Order of work (fast path)
1. `python tools/prep.py RAW <slug>`: stage, voice, transcript, pauses, retakes, script.txt, all at once (~3-4 min). Add `--cutout` only when a depth effect or the cover is certain; otherwise start `cutout.py` on his "go" if the plan needs it.
2. ONE plan message with every question (SKILL.md "Questions first"). Wait for his single answer.
3. captions: `captions/make_fixes.py` -> fixes.json; `python build.py` once (writes out/transcript.edited.json); `make_captions.py out/transcript.edited.json --fixes ../captions/fixes.json --out ../captions/captions.json`; build again.
4. `GATE=1 PHONE=1 GATE_ARGS="--bottom 1585 --rail" bash tools/shots.sh <v1> "<times>" build.py`: look at the sheets, fix, repeat only for what changed.
5. `bash tools/render.sh <v1> <slug>_raw.mp4` (checks are cached when the page has not changed since they passed), `loud.py`, `sync2.py`, `qa_reel.py --tour`.
