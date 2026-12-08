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
- **No colour is banned, yellow included, anywhere** (Amir, 2026-12-03: *"actually remove it from everywhere ... i just didnt like the color of sth
  being yellow, i said it shouldnt be, becuase it didnt look good, then it became a rule, i dont have a problem with the colors ... free everywhere"*).
  The old no-yellow, gold, ochre and amber rule grew out of one thing that looked wrong in yellow. It is gone from both apps, the website, the pictures
  and every piece of content: judge a colour by how it looks where it sits. A thing that is yellow (a tennis ball, a highlighter, the sun) is yellow.
- **The brand's palette is the redesign's, everywhere** (Amir, 2026-12-08: asked whether clay and green leave the athlete app only, he picked
  *"Everywhere"*). Page `#F4F4F7`, card white, ink `#17171C`, grey `#5F636E`, the main action black, and five kinds' colours: strength `#7C83FF`,
  power & speed `#FFA552`, conditioning `#FF7EB3`, recovery & mobility `#B08CFF`, habits `#5CC2FF` (their text, tint, dark and header shades:
  `Content/redesign/02-build-rules.md` §2). It replaces clay `#C7552F` and green piece by piece: the athlete app first (redesign stage 1), then the
  website and the content, site by site and format by format. A piece not yet redone keeps clay and green; new content moves to the new palette once
  `Content/DESIGN_SYSTEM.md` carries it. The coach dashboard may carry its own palette (Amir, 2026-11-28: *"the dashboard doesnt have to follow my
  colors"*; look A, `docs/rules/coach-dashboard.md`).
- **On his own footage green is a second accent beside clay**, until his content moves to the new palette (Amir, 2026-12-03: *"because of the warm
  color of my walls, i think you can use my green as well, sometimes its better than the clay"*): clay can sink into his warm walls, so pick clay or
  green by which one stands out from what is behind it.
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
