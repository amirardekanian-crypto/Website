# Rules — design work

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

## Design work (Claude is Amir's visual designer)
Carousels, reels, posts, result cards, ads, web and app redesigns. **Start at
`Content/DESIGN-ATLAS.md`** (non-negotiables, current vs retired, the asset shelf, each format's
recipe) with `Content/DESIGN_SYSTEM.md` as the brand bible; build with `/carousel`, `/reel` or `/ad`,
pictures with `/image`, clips with `/video`, his own talking-head footage with `/cut` (start at `.claude/skills/cut/kit/HANDOFF.md`; it makes his karaoke captions since 2026-10-02), and read the skill before starting. The full notes that
sat here until 2026-09-26 live in those files and in `IMAGES.md` §0. What must never slip:
- **All new social content is Farsi** (Amir, 2026-09-21): Vazirmatn, RTL, no uppercase or
  letter-spacing, Persian numerals. English only when he asks. Barlow is for app screens and Latin numerals.
- **The apps' layout and UI: clay `#C7552F` is the only accent, and no yellow, gold, ochre or amber, ever** (`program.html`,
  `coach.html`, the course and testing apps and the website's pages, with the pictures shown inside the apps, whose look keeps clay the only saturated colour, `IMAGES.md` §0).
  The coach dashboard is the one exception to the clay half (Amir, 2026-11-28: *"the dashboard doesnt have to follow my colors"*):
  `coach.html` may carry its own palette (look A, `docs/rules/coach-dashboard.md`). No yellow, gold, ochre or amber there either.
- **Content is not under the yellow rule** (Amir, 2026-12-03: *"that is just for my apps in layout and ui, i dont have any problem with
  yellow, if something needds to be yellow, it should"*): in reels, carousels, ads, posts, stills and clips a thing that is yellow is shown
  yellow (a tennis ball, a banana, a highlighter, the sun) and yellow may be used where it is the right colour. Green and clay stay the brand's colours.
- **On his own footage green is a second accent beside clay** (Amir, 2026-12-03: *"because of the warm color of my walls, i think you can use my
  green as well, sometimes its better than the clay"*): clay can sink into his warm walls, so pick clay or green by which one stands out from what is behind it.
- **Never generate a picture or a clip before Amir says yes to a plan with the credit numbers in it**:
  the credits come from a pot shared with his own work. Reuse first (`/image` Step 0). Clips: `sound:
  "off"` (the default is ON), 3 seconds, the cheapest settings, and report the cost after (`/video`).
- **A replacement image ships as `-v2`** (or with `ART_V` raised in the course app), never over the
  same path: the root `sw.js` serves `/assets/` cache-first by URL.
- **Never retro-edit a shipped design**: start a new numbered file.
- **A reel draft is the HTML file** (an MP4 only when he asks); **an ad is one finished MP4**: Amir
  films himself and edits in Instagram, so Claude cuts the whole thing (`/ad`).
- **A polished animated ad with no footage of him is built on the timeline kit** (2026-10-02, reel 9, Mehraneh's website ad, which he called "amazing";
  `.claude/skills/reel/timeline/README.md`, `/reel` Step 2d, `/ad` Route C). **The reading rule** (Amir on its first 17 s cut: *"the changes are too fast, there is no time to be able to read"*):
  a block of text is fully visible for `0.8 s + 0.25 s per word` and not under the ball; `read_audit.js` must say 0 too fast before any render, and a long reel is fixed by
  making it longer, never by speeding up or cutting content (*"do not remove the content, just make it longer"*). A **client's** reel wears the client's brand, not Amir's.
- Handle in new work: **@amirardekanian** · site AMIRARDEKANI.COM.
