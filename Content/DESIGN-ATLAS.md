# 🎨 Design Atlas — the designer's working file

Open this before designing **anything** for Amir — carousel, reel, post, result card,
web or app redesign, animation. It answers three questions in a second: **where is every
asset**, **what's the current rule** (vs retired), and **how each format is built**.
The brand *why* lives in [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) — read the two together.
**Designing anything that looks like the athlete app** (a screen, a mock-up, a reel's phone, the Farsi course app) starts at
[`APP-UI-KIT.md`](APP-UI-KIT.md): *Centre Court*, the app's tokens, parts and rules, with a section on adapting it to Farsi/RTL.

**Precedence when docs clash:** Amir-confirmed values in `.claude/skills/*/SKILL.md`
→ then [`Carousel-Kit.html`](Carousel-Kit.html) CSS → then `DESIGN_SYSTEM.md` prose.
(Known clashes are listed in [Open flags](#open-flags--for-amir) below.)

**Newest-taste references** (imitate these, not older files):
[`carousel-period-training.html`](carousel-period-training.html) for carousel chrome (its copy is English;
new decks are Farsi) · [`reel-8-course.html`](reel-8-course.html) + [`reel-7-course.html`](reel-7-course.html)
(Farsi ads) and [`reel-6-system.html`](reel-6-system.html) (scene-swap motion) for reels ·
[`reel-4-app.html`](reel-4-app.html) (App-as-Product phone) · [`../index-fa.html`](../index-fa.html) for web.

---

## Non-negotiables

| Rule | Value |
|---|---|
| Palette | green `#0E4A36` · green-2 `#156A4D` · **clay `#C7552F` = THE one accent** in the apps and on the website (on his own footage green may take its place, 2026-12-03) · clay-2 `#E06B43` (accent text on dark) · paper `#FAF7F2` · paper-2 `#F1ECE3` · ink `#1A1A1A` · ink-2 `#5C5C5C` · hairline `#E7E2D9` · good `#1F7A4D` / bad `#C0392B` (✅/❌ semantic only) · stage/room `#0c0f0b→#16161A` radial |
| Colours | **No colour is banned anywhere** (Amir, 2026-12-03), yellow, gold, ochre and amber included. Judge a colour by how it looks where it sits. A yellow thing is yellow. Clay and green are the brand's colours: in the apps clay is the "look here" accent, and on his own footage green may be the accent instead of clay, because his walls are warm (`docs/rules/design.md`). |
| Language | **Farsi for all new social content** (Amir, 2026-09-21; `.claude/skills/ad/BRAND.md` §6): Vazirmatn, RTL, no uppercase or letter-spacing, Persian numerals. English only when he asks. Barlow stays for app screens and Latin numerals. |
| Fonts | Farsi = **Vazirmatn** 400–900 · Latin display & numerals = **Barlow Condensed** 700–900 (*italic* only for the wordmark) · app/phone UI = **Barlow** · EN-site body = DM Sans · app mono = Space Mono · EN-site labels = JetBrains Mono. All Google Fonts (needs internet; base64-embed woff2 for true offline). |
| Farsi hard rules | never `letter-spacing` (breaks cursive joining) · no UPPERCASE · Persian numerals «۰۱۲» · `direction:ltr` on counters, KPIs, handles, phone mock-ups |
| Motion | house ease `cubic-bezier(.16,1,.3,1)` in reels, carousels and the sites. The app itself uses plain `ease` and short durations ([`APP-UI-KIT.md`](APP-UI-KIT.md) §2.5) |
| Canvases | carousel **1080×1350** (edge pad 64px) · reel **1080×1920** (pad 88px) · result card 1080×1080 |
| Contrast | solid clay block → always `#fff` text · accent text on dark → clay-2 `#E06B43` |
| Assets | real product art & real photos, never stock — the cycle/day banners *are* the product |
| Names | cool, not literal ("Banded Lower Burner", never "Bodyweight & Band Strength") — offer 3–4 options; the literal description goes in a tag/subtitle |
| Sign-offs | mantra «یه نقشه تا هدفت» → «یه مربی تو جیبت» (**no «کامل», no comma**) · «هیچی بی‌دلیل نیست» · EN: *Move Better. Hit Harder. Last Longer.* |
| **EN mantra (2026-07-06)** | **"A path to your target." → "A coach in your pocket."** — the English setup→payoff pair, same shape as the Farsi mantra ("coach" in clay = «مربی» in clay). A CTA needing just one line uses "A coach in your pocket." alone. **One-line canonical form (Amir, 2026-07-08): "A coach in your pocket, a path to your target."** — use this order when the mantra appears as a single statement (it closes the EN homepage's Platform section as a pull-quote; second half in clay). Setup→payoff order still fine for reel/CTA outros. |
| Canonical reel/CTA outro | `یه نقشه تا هدفت.` → `یه مربی تو جیبت.` (big, **مربی** in clay) → `Ⓐ امیر اردکانی · دایرکت بده 📩` · CTA verb «شروع کن», never «درخواست» |
| Farsi word choices (client-decided) | «مربیِ بدنسازیِ حرفه‌ای» (title) · «ارشد» never "MSc" · «یه برنامه» never «فایل/PDF» · «شدت» not «سختی» · «تجربه» not «پشتوانه» |
| Handles | Instagram **@amirardekanian** (confirmed by Amir) · site **AMIRARDEKANI.COM** — use in all NEW work; never retro-edit shipped designs that carry the old @amirardekani |

---

## Current vs retired

Never reuse anything in the right column, even though old files still contain it.

| ✅ Current | ❌ Retired |
|---|---|
| Tennis-ball pagination (grey balls, clay/orange active + glow, row always LTR) | Thin segmented progress bar · page counter «۰۱ / ۰۵» |
| Header = clay dot + handle only | Any header page number |
| Real court photos under brand scrims (`court-sessions.jpg` green / `court-playbook.jpg` clay) | Drawn SVG court-lines (`.court` is `display:none` in the kit) |
| Frame border **.30** opacity dark / .18 light (`margin:28px; radius:14px`) | `.16` opacity (still in kit CSS — override it; the bible now says .30) |
| Flat green/paper canvases + film grain ~.05 (no blend-mode) | Clay "stadium-lamp" glow background (tried, rejected; dead `--lx/--ly` tokens remain in kit) |
| Logo only via Bio-slide photo + AA PERFORMANCE card | AA monogram/seal chips in slide chrome ("messy") |
| Clay-2 `#E06B43` accents on dark | Gold `#E9B949` as the accent in clay-2's place (reels 1–3). The colour itself is free again (no colour is banned since 2026-12-03). |
| Farsi social content (2026-09-21) | English-only social (the 2026-07-02 directive); shipped English work stays as built |
| Mantra without «کامل»/comma | «یه نقشه‌ی کامل…», «یه مربی، تو جیبت» (still in kit line ~1612 + reels 2–4) |
| **Library = one screen with a three-way switch** Sessions · Playbook · Exercises (2026-10-13, Amir: "Remove the doors"); the last pane used opens next | Library "Two Doors" / the doors page (Sessions green, Playbook clay) · Read\|Train segmented control |
| **Centre Court** (2026-10-12/13): calm paper, rows with hairlines, one green cover per screen, `--hero` / `--btn` gradients, the P24 outlined numeral ([`APP-UI-KIT.md`](APP-UI-KIT.md)) | **Night Court** and the boxed look before it: white cards with shadows, 3 px block stripes (warm-up/power clay, strength green), a tick ring, a clay Playbook door |
| The tab is **Progress** (Home · Progress · Library · Coach, 2026-10-12). The road of cycles on it is still titled "Game Plan" | "Game Plan" / "My Plan" as a tab name · tab order Home · Coach · Library · Game Plan |
| One colour set on `body` / `body[data-dark]`; text tokens `--green-ink` / `--clay-ink`; clay only for "look here" | `--yellow` (it is green) and `--ice` (it is clay) as names in new work · clay as a block title, stripe, done tint or button |
| The Home **This cycle** card; Progress's cover (`--hero`) with the cycle's art and the road | The Active-cycle photo card with its banner and the C1–Cn meter |
| Coach tab = a WhatsApp panel (Amir answers only there) | An in-app chat, typing-then-reply beats in a product reel |
| Cycle-name system ("Cycle 2 of 5 · Strength Engine") | "Program 02 · Month Two" |
| Kit's `.avatars` real photos or none | Gradient avatar placeholders (off-palette) |
| **Huge translucent background page-number per slide** (`ghost-num`, ~460–640px, one per slide, low-opacity) — the number itself signals position | Tennis-ball pagination dots (row of grey/orange balls) — retired once the ghost number does that job. Header/footer chrome otherwise unchanged (clay dot + handle; swipe hint stays, slide 1 only). |
| **Plain tennis-ball marker**, no path — one real ball image placed once per slide in clear negative space | The dashed clay rally-arc (curved path + ball) |
| **Eyebrow = solid "stamp-tag" box** (hard corners; white/paper bg + black text by default on dark/photo canvases; dark-green bg + paper text on light/paper canvases) | Thin chip-B dash-line eyebrow |
| **Darker, black-blend court-photo overlay** (`rgba(10,10,10,.30→.88)` over the photo) on every slide that would otherwise be a flat green/clay canvas — green or clay canvases now **always** show the real court photo underneath, never a flat color | Flat solid green/clay canvases with no photo; the earlier green-tinted (`rgba(14,74,54,…)`) wash |
| **Highlight/`.hl` key-word boxes default to clay** (occasionally green) | All-black highlight boxes as the default — tried once during a redesign pass, corrected same day: black is an occasional accent (e.g. one slide in a deck), not the new default |

---

## Asset shelf — grab & go

| I need… | Grab | Notes |
|---|---|---|
| **App art — the current set** (2026-09-19) | [`../assets/art/cycles/`](../assets/art/cycles/) — 10 WebP, 1200×675 · [`../assets/art/moments/`](../assets/art/moments/) — 7 WebP | The whole athlete app, one look: **no people, no logos, no text**; green-black shadows, cream highlights, clay the only saturated colour. Cycle art is keyed by FAMILY (bedrock·iron·build·armour·voltage·spring·brakes·engine·reset·peak), not by cycle name. Moments = session complete ×3, new best ×3, welcome. Made in Higgsfield (GPT Image 2.5 Flare) from the shot list, graded through one pass, gated on text-zone luminance and file size (and on yellow % until 2026-12-03; no colour is banned now). Specs + prompts: [`../IMAGES.md`](../IMAGES.md) §0. ⚠️ Replacements ship as `-v2`, never over the same path (`sw.js` is cache-first). |
| **App icon / logo mark** | [`../assets/img/icon-192.png`](../assets/img/icon-192.png) (+ `icon-512`, `apple-touch-icon`, `favicon-32/.svg`) | On a paper surface: round corners ≈ **24% of size** + soft shadow so it reads as a tile. Masters: [`../assets/img/source/aa-mark.png`](../assets/img/source/aa-mark.png) (1254², monogram) · [`aa-logo.png`](../assets/img/source/aa-logo.png) (monogram + PERFORMANCE). Regenerate via [`generate_icons.py`](../assets/img/generate_icons.py). |
| **Wordmark / share banner** | [`../assets/img/og-image.jpg`](../assets/img/og-image.jpg) (1200×630, JPEG q85 ~52KB) | Master: [`og-source.png`](../assets/img/source/og-source.png) (1731×909); regenerated by `generate_icons.py`. (The old 548KB PNG is retired.) |
| **Court textures** (the signature backgrounds) | [`../court-sessions.jpg`](../court-sessions.jpg) (green, 1536×1024) · [`../court-playbook.jpg`](../court-playbook.jpg) (clay) | Used across the app + dark carousel slides. Standard photo scrim: `linear-gradient(to top, rgba(8,38,27,.94), rgba(8,38,27,.18) 56%, rgba(8,38,27,.58))`. |
| **App screenshot** | [`../app-warmup-preview.jpg`](../app-warmup-preview.jpg) (729×1280, workout-session screen; ⚠ pre-Centre Court, re-capture before new work) · live app at `program.html?client=demo` | Screenshot gotchas in [App look](#the-apps-look--for-mockups--reels). |
| **Cycle banners** (16:9) | [`../assets/cycles/`](../assets/cycles/) — 9 JPGs, 1200×675 | ⚠ 29 of 38 slugs in use have **no banner** (see [`README`](../assets/cycles/README.md)); missing → green-gradient fallback. Gen prompt in [`IMAGES.md`](../IMAGES.md). |
| **Day banners** (5:2) | [`../assets/days/`](../assets/days/) — 8 WebPs, 1600×640: lower/upper/power/conditioning/core/recovery/fullbody/default | Picked by keyword (`DAY_IMAGE_RULES` in program.html). Keep bottom 40% + left 55% dark for white text. |
| **Workout-category banners** (2:1) | [`../assets/img/workouts/`](../assets/img/workouts/) — 5 WebPs, 1600×800: strength/conditioning/on-court/mobility/recovery | Dark moody gym series — the grade to match. |
| **Coach photo** | [`../assets/img/coach.jpg`](../assets/img/coach.jpg) (800², studio headshot) | Used on the Coach tab + Bio slides. |
| **Athlete headshots** | [`../assets/img/athletes/`](../assets/img/athletes/) — Mehraneh, Mahdi (landscape ⚠), Sarina, Hamed, mehdi-rahmani, Helen, Shahin | Testimonials on both sites (FA uses only 5 — no Helen/Shahin). |
| **Recovery-run photo set** | [`recovery-run/`](recovery-run/) — couch/shoes/watch/dock/liver-building/log per its [`README.txt`](recovery-run/README.txt) | Only slide 1 has a graded export (`1-couch-graded.jpg`); grade recipe = `_grade-preview-couch.jpg`. |
| **Finished result cards** | [`instagram-cards/`](instagram-cards/) — 7 PNGs 1080² | ⚠ legacy black/neon-yellow style — **off-palette**; redesign against the current system before making more. |
| **Ball photo** | [`../assets/img/tennis-ball-clay.png`](../assets/img/tennis-ball-clay.png) (1024², 1.8MB) | Unwired master; glow baked in. Kit pagination/arc use their own embedded ball PNGs — don't swap in this file raw. |
| **Court pair, dawn + night (vertical)** (2026-09-20) | [`reel-7-course/assets/bg-day.webp`](reel-7-course/assets/bg-day.webp) · [`bg-night.webp`](reel-7-course/assets/bg-night.webp) (1080×1920, graded) · masters in [`reel-7-course/masters/`](reel-7-course/masters/) · [`ball.webp`](reel-7-course/assets/ball.webp) (clean ball cutout, alpha) | One clay court, same camera, first light then floodlit night with the clay marked by work. No people, ball, text or yellow. Made in Higgsfield for reel-7 and reusable as the background of any tennis ad; the white baseline is `y = 0.268x + 1260.5` in canvas coordinates. |
| **Marketing/library screenshots** | root `library-*.jpg` | Orphaned archive of an older Library UI — reference only, stale vs live app. |

---

## Recipe: carousel (IG 4:5, 1080×1350)

- **Layouts are free (Amir, 2026-11-19, a rule):** design each slide's layout for its message (split screen, court quadrants, meters, charts, a notebook page...). The templates are a toolbox, not a menu; only the brand chrome is fixed. See the `/carousel` skill → *THE LAYOUT RULE*.
- **Build with** the [`/carousel` skill](../.claude/skills/carousel/SKILL.md); templates + chrome = [`Carousel-Kit.html`](Carousel-Kit.html) (23 `tpl-*` classes: cover, myth, big, heatmap, rules, stat, quote, compare, list, cta, feature, journey, result, checklist, index, step, split, define, qa, diagram, formula, schedule, bio). **Current best output / newest chrome reference: [`carousel-period-training.html`](carousel-period-training.html)** (EN, base64) — supersedes `carousel-warmup-tennis.html` (deleted 2026-07-31; `build_warmup_en.py` rebuilds it) for chrome mechanics (see the pagination/ball/eyebrow bullet below); warmup-tennis is still fine as a template-variety reference (list, stat, rules-with-player-photo).
- **Chrome (current, 2026-07-06):** header = clay dot + handle (unchanged) · **footer pagination is gone — a huge translucent background page-number (`ghost-num`, one per slide, ~460–640px) tells you which slide you're on instead** · swipe hint «Swipe →» slide 1 only, no dots · inset frame `.30`/dark · grain `.06` dark / `.045` light · **eyebrow is a solid hard-corner "stamp-tag" box** (white/paper bg + black text on dark/photo slides; dark-green bg + paper text on light/paper slides) — replaces the old thin chip-B dash-line eyebrow.
- **Backgrounds:** dark slide = **black-blend** gradient (`rgba(10,10,10,.30→.88)`, moodier than the old green-tinted wash) over base64 court photo; light slide = flat paper. **Every green- or clay-toned slide keeps the real court photo behind it — never a flat color.** One **plain tennis-ball image** (no path/arc) per slide, placed once in clear negative space — the dashed rally-arc is retired.
- **Ball placement is deliberately scattered, not formulaic (2026-07-06, Amir: "completely random... maybe even funny places").** Don't default to "float it beside the highlighted word" on every slide — that reads as a template. Vary corner/edge per slide across the deck: peeking half-cropped off the top edge or a corner (the canvas's own `overflow:hidden` crops it — a nice "flying in" effect), resting on a rule/border line, tucked top-left on one slide and bottom-right on another, etc. A few degrees of rotation (`transform:rotate(Ndeg)` on the plain `<img>`, confirmed html2canvas-safe when it's not standing in for position/centering) adds a tumbled, un-arranged feel. The one hard constraint: never over text.
- **Slide 1** = `tpl-cover` (stamp-tag eyebrow, h1 with ONE `.hl` word, sub). **Last slide** = `tpl-cta` with the canonical outro. `.hl` highlight boxes default to **clay** (occasionally green) — black is an occasional accent for one deliberate slide (e.g. a manifesto/protocol layout), never the default across a whole deck.
- **Manifesto/protocol layout** (a `tpl-manifesto`-style slide, first built for the period-training deck): no rounded cards — a stacked list on paper, huge numerals bleeding off the left margin behind each row, thick horizontal rules, one row visually de-emphasised (muted/smaller, no bleed color) if it's an exclusion rather than an instruction, optionally with a small rotated stamp badge (e.g. "Skip"). Use this instead of rule-cards when a protocol has 2–4 steps that deserve to look like a manifesto, not a checklist.
- **Export:** html2canvas 1.4.1, per-slide PNG buttons. **Pitfalls (silent failures) — full table + how to actually test the real export in this sandbox: [`/carousel` skill § html2canvas known pitfalls](../.claude/skills/carousel/SKILL.md).** Headline: SVG `<use>` renders nothing → inline `<image href="data:...">`; CSS transforms ignored → hard px positions; `.hl` needs `line-height ≥ 1.0`; **a `.hl` highlight must wrap only a single word** — a two-word phrase that line-wraps renders correctly in the browser but scrambles in the actual PNG (confirmed 2026-07-06). Everything base64 so the file opens/export anywhere; EN builds via a `build_<slug>_en.py` script that transplants blobs by regex.
- Farsi type sizes run ~25% smaller than Latin equivalents (Vazirmatn sits large); headlines lh 1.22–1.32.
- **Legibility floor for supporting copy (2026-07-06, Amir: "very hard to read on Instagram").**
  Sub-copy under a cover/statement headline (`.tpl-cover .sub`, `.tpl-big .footnote`) needs a real
  size + contrast floor, not eyebrow-caption treatment — **~44–56px, ~.75–.80 opacity**, not the
  kit's default 34–46px / .55–.60. On a **compare** slide the `col-tag` labels ("— Backs off" /
  "→ Stays full") function as **column headers** — size them like one (~34px, bold, .9+ opacity /
  full white on the clay card), not a small eyebrow tag. On a **rules** card stack, the `.sub` line
  is the actual coaching cue an athlete has to act on (not a caption) — give it real weight
  (~27–32px, ~.9+ opacity/bold) even when the card itself is deliberately de-emphasised (muted
  "avoid" cards can stay smaller/quieter than "do" cards, but never illegible). Whenever a template's
  default text size is bumped like this, re-screenshot — taller cards/footnotes can collide with
  the headline above them (bottom-anchored `.cards`/`.footnote` blocks eat into the header's last
  line first).
- **Coaching-cue / instruction lines get clay, not muted grey (2026-07-06, Amir on the manifesto
  slide's cue text).** When a line of copy is the literal instruction an athlete has to follow
  (e.g. `.m-cue` under a manifesto row's title: "Full sets — don't cut it short"), it's not a
  caption — treat it like a second, smaller headline: **~32–34px, weight 800, `color:var(--clay)`**,
  not the muted `rgba(ink,.4–.6)` a caption/eyebrow would use. This applies even on a
  de-emphasised/muted row (the row's *title* can still recede; the actionable cue line itself
  should still pop clay so it's never missed at a glance).

## Recipe: reel (9:16, 1080×1920)

**Build with the [`/reel` skill](../.claude/skills/reel/SKILL.md)** — the full how-to (motion
techniques, the three URL modes, known gotchas, the MP4 export pipeline) lives there now; this
is just the quick-reference.

- **Newest reel + the polished-ad recipe = [`reel-9-mehraneh.html`](reel-9-mehraneh.html)** (Farsi, 2026-10-02, **a client's website ad in Mehraneh Zohourian's brand, not Amir's**;
  about 30 s with every beat kept; a silent MP4 and a version with synthesized sound; Amir: "this was amazing"). Built on the **timeline kit**
  ([`.claude/skills/reel/timeline/`](../.claude/skills/reel/timeline/README.md), `/reel` Step 2d): the page is a pure function of time; **one ball carries the whole reel** (arcs solved from
  apex height + arrival time, squash, dust, a seam that turns, a medal swing, a button press); transitions are events (gate doors, a wipe line with speed streaks, a medal on ribbons),
  never fades; the phones show real captures of her live site; **20 sub-frame motion blur + grain**; the sound plan comes from the same time table as the picture. Three audits gate it:
  safe zones, **readability** (`0.8 s + 0.25 s per word`, because Amir said of the first 17 s cut *"the changes are too fast, there is no time to be able to read"*; it is now about 30 s with every beat kept and 0 blocks too fast) and copy-to-source.
  Folder and scene map: [`reel-9-mehraneh/`](reel-9-mehraneh/README.md). **Use the same recipe for Amir's own ad in HIS tokens** (green `#0E4A36` / `#156A4D` and clay, paper `#FAF7F2`, Vazirmatn, @amirardekanian).
- **Previous reel = [`reel-8-course.html`](reel-8-course.html)** (Farsi, 2026-09-20, silent, 20 s, the same course on
  **four generated video clips** that wipe in from the right with a clay line; a **rail of 16 week-dashes** at the top fills in
  the hook and lights one block of four per cut; the real demo in a phone; the same free-week button). Two hooks in one file:
  A «۱۶ هفته تا بدنِ تنیسی.» by default, B «تو زمین: سریع‌تر. قوی‌تر. انفجاری‌تر.» with `?hook=b`. The video plates are driven by
  `window.__videoAt` so the MP4 renderer stays frame-accurate (see `.claude/skills/reel/tools/README.md`). Sources, clips and
  rebuild steps in [`reel-8-course/`](reel-8-course/README.md). The footage is AI-generated: label the post if Instagram asks.
- **Earlier ad reference = [`reel-7-course.html`](reel-7-course.html)** (Farsi, 2026-09-20 — Amir's explicit choice,
  because it sells the Farsi-only TPS course; silent, ~30 s, ends on «هفته‌ی ۱ رو رایگان امتحان کن» = the
  free demo). Techniques worth copying: **two full-bleed pictures of one court (dawn, night) crossfade
  under everything** while the four block pictures play as 16:9 windows; the white baseline was measured
  from the picture, and **the 16 week-ticks, the dashed arcs and the ball are registered on it** (they sit
  in a second `.cam` layer that shares one Web Animations camera with the photos, so nothing drifts apart);
  the ball is a circular cutout of `assets/img/tennis-ball-clay.png`; the phone shows **real screenshots of
  the live demo** (Playwright with `channel:'msedge'`, `tps.prefs` pre-set) with tap ripples, and
  `?beat=5&sub=0..4` freezes each screen. State lives in `st-N` classes on the reel (transitions on the state
  rule, never the base); the two hop animations alternate `hopA`/`hopB` because a state change that keeps the
  same animation name does not restart it. Vazirmatn is embedded (base64), so the file needs no font network.
- **Earlier reference = [`reel-6-system.html`](reel-6-system.html)** (English, current rules,
  **continuously animated** — not a slideshow): drifting ambient orb + a drawn/marching dashed
  clay arc behind every scene, pulsing live topbar dot, Ken Burns on photos, bouncing directional
  cues, staggered card-row reveals, typing dots before a message lands, blinking timer colon,
  breathing headline, bouncing CTA arrow. Amir's direction: **"fully animational, lots of moving
  things, being cool"** — every scene needs 2–3+ concurrent motion techniques, not just an
  entrance fade. Ships with three URL modes: default (autoplay+loop), `?beat=N` (frozen still),
  `?capture=1` (chrome-free, exact-viewport — what the MP4 pipeline records).
- **Signature pattern = "App-as-Product"** ([`reel-4-app.html`](reel-4-app.html)): one persistent phone in a dark radial room, screens swap inside it, burned-in Farsi captions below, endcard takeover. Use this pattern when the whole reel is a tour of the app; use reel-6's scene-swap pattern for a numbered-steps narrative.
- **Phone spec:** device 556×1136, radius 62, pad 14, dark gradient body, shadow + **clay halo** `0 0 140px rgba(199,85,47,.16)`, 6.5s idle float. Screen radius 48, paper bg, **`dir=ltr` + Barlow** (the real English app), dynamic island 128×34, status bar 58px. Screen transition: `opacity 0 / translateY(22px) scale(.985)` → on.
- **Rhythm:** hook in first 2s · 2–6s per beat · ~30–40s total · text cascades `.rise` (translateY ~44px, delays in .12s steps) · count-ups ease-out.
- **Canonical app beats:** lock screen → splash → today's program → exercise video → log weight+RPE → readiness check → the Coach tab's WhatsApp panel (there is no in-app chat since 2026-09-26) → coach dashboard → canonical outro endcard.
- **Delivery — the deliverable is the HTML file itself**, sent directly so Amir can open/preview/screen-record it himself. **No MP4 unless explicitly asked**; no per-beat screenshot walls; no audit workflow for a routine draft. The `/reel` skill's Step 9 covers the export for when an MP4 *is* requested: a **frame-accurate renderer** (`.claude/skills/reel/tools/render_mp4.js`, 30 s of reel in about 35 s, 26 MB at crf 15), not a screen recording. A reel that will really be posted (an ad) gets the full check in Step 7 first, and is saved with its sources in `Content/<reel>/` (Step 10).
- ⚠ Reels 1–3 (and reel-5, Farsi) predate the current rules or the language directive — copy mechanics only, not styling/language, from those files. Never retro-edit shipped reels; start a new numbered file.

## Recipe: result cards & app mockups

- [`card-preview.html`](card-preview.html) = the **app-card library**: every program.html/coach.html card rebuilt with real class names (cycle card, day card, cycle meter, exercise checklist, readiness, session complete, chat, coach triage, charts). Use it when a design must mirror the product. ⚠ It was built before Centre Court (2026-10-12): its cards are the old boxed look. Mirror [`APP-UI-KIT.md`](APP-UI-KIT.md) instead and re-capture from the live app.
- The 7 shipped cards in [`instagram-cards/`](instagram-cards/) are pre-brand (black/neon-yellow) — treat as content reference only.

---

## The app's look — for mockups & reels

**Full spec: [`APP-UI-KIT.md`](APP-UI-KIT.md)** (Centre Court, `program.html`, cache `aap-v124`–`v137`). What a mock-up or a reel's phone needs in a minute:

- **Default is light warm-paper** (`#FAF7F2`); dark is opt-in, the athlete's choice, `body[data-dark]` (paper `#181818`, rows `#242424`). There is **no `theme-light` class**.
- **Token names lie, and now they are only aliases:** `--yellow` = the **green** `#0E4A36` fill, `--ice` = **clay** `#C7552F`. Use the new names (`--fill`, `--green-ink`, `--clay`, `--clay-ink`, `--paper`, `--sand`, `--row`, `--hair`, `--ink`, `--grey`). The ochre/amber of the coach pages is a muted plum `#7A4E6E` (coach.html `--ochre`, call-log `--amber`: legacy names, re-pointed values). AA Proof's metals run bronze → silver → **emerald** → amethyst → prismatic.
- **Fonts:** Barlow (body, row names) · Barlow Condensed (every button and link, titles, numerals) · Space Mono (every eyebrow, caption and clock). The old "all display uppercase" line is only true of titles and buttons.
- **Chrome:** no top nav; the bottom tab bar is **Home · Progress · Library · Coach**; mid-session the bar hides and a slim green session bar replaces it.
- **Signature elements:** the **cover** (a photo graded into green: luminosity blend, left mask, a scrim into `--hero-end`, the mint-dot eyebrow, the condensed title in capitals, a 44 px glass ←) is the screen's one green thing · **paper rows with hairlines** (no cards, no shadows) · the **outlined P24 numeral** that fills solid green when the exercise is done · the **scoreboard** (value over caption in four tracks: 4 × 6, RPE, tempo, rest) · **door rows** (white, rounded 12, a green line icon, a mono label) · **banners** (a white row with a 4 px stripe: clay asks, steel is sore, grey is offline) · the **Coach's note** as a pull quote with a clay “ · his **signature and photo** under his words · the primary button is a **green gradient**, never clay · RPE squares fill green, over target clay, under target steel blue · rest timer = a green band with a mint ring and 96 px white digits · the article reader ("Center Court") has a green heading bar and drop cap, ball bullets.
- **Login screen = "Baseline"** (Amir picked it 2026-09-12 from [`login-directions.html`](login-directions.html)): `court-sessions.jpg` over a `--hero` green with the photo fading over it, the eyebrow *● AA PERFORMANCE*, `A COACH IN YOUR POCKET.` in Barlow Condensed 900 with **coach** in `--clay-on-green`, then the form rising over the photo as a paper sheet (16 px top corners, −30 px overlap), fields in the set table's box look, the primary green button. Re-skinned into Centre Court's tokens 2026-10-13.
- **Screenshots:** serve over HTTP (`python3 -m http.server`) — file:// fails; wait out `#loading` (~1s) and entrance anims (or inject `*{animation-duration:0s!important}`); Chromium at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`; demo data = `?client=demo` (athlete "Alex Rivera"). ⚠ Files made before 2026-10-12 (`app-warmup-preview.jpg`, `card-preview.html`, `reel-4-app.html`'s phone screens, the `client-app-map/` shots) show the **old boxed look**: re-capture from the live app before using them in new work.

## The websites' look

| | EN (`/index.html`) | FA (`/index-fa.html`) — **Amir's favourite aesthetic** |
|---|---|---|
| Type | Barlow Condensed display + DM Sans body + JetBrains Mono labels, uppercase-heavy | Vazirmatn everywhere (body 17–21px), Barlow Condensed for numerals only |
| Shape | sharp: 3–6px radii, rectangular buttons | soft: 20–28px cards, **pill buttons** |
| CTA colour | green buttons (clay only in hero) | **clay buttons throughout** + clay glow shadow |
| Nav | fixed translucent paper; green only on homepage (`body.is-home`) | sticky solid green always, white links |
| Footer | light paper | dark green `#0a3527` |
| Shared DNA | same green/clay/paper hexes · same hero radial `#155b43 → #0E4A36 55% → #0a3527` · banding `#FAF7F2` ↔ `#F1ECE3` · same ease · same 40–44px white rounded logo mark (`icon-192.png`) · day-caption accent `#E6B493` | |

Site CSS: [`tokens.css`](../assets/css/tokens.css) → [`base.css`](../assets/css/base.css) → [`components.css`](../assets/css/components.css); page styles inline. FA page is fully self-contained (loads none of them). Scroll-reveal hides below-fold content in headless shots — inject `.reveal{opacity:1!important;transform:none!important}`; shrink `.hero{min-height:520px!important}` to reach lower sections.

---

## Amir's taste — how to design *for him*

- **Premium, clinical-but-warm, breathing room.** Content must justify a premium price — never cheap lead-gen energy.
- **Real over synthetic**, every time it's come up: real court photos beat drawn lines, real screenshots beat fake UI, real cycle art beats stock.
- **Cool names, never literal.** When naming anything, bring 3–4 evocative options and let him pick.
- **Cinematic photo grade:** moody, green-leaning shadows, warm cream highlights, muted saturation — except in-frame clay/terracotta accents, which may pop. Grade all frames off one base.
- **Accuracy gate:** he holds two MSc's and fact-checks physiology. Simple round figures, no on-slide math, no invented numbers/results/names. Zone 2 ≠ fixed %HRmax.
- **Farsi for all social, confirmed 2026-09-21** (reversing the 2026-07-02 English-only directive):
  warm Tehrani, **tennis & padel** — not general fitness. Vazirmatn, no uppercase, no letter-spacing,
  Persian numerals, RTL. English site voice stays sharp/athletic for the EN site only. Match facts
  across languages, never wording.
- **Ads have their own skill and their own brief:** `.claude/skills/ad/` — `BRAND.md` (who the
  audience is and the four hard refusals), `STRATEGY.md` (ten angles, thirteen hooks, three CTAs).
  Read those before designing anything that sells. **Amir is on camera now** (2026-09-21), so
  talking-head plus b-roll is the default ad shape, not fully-generated animation.
- He gives **blunt feedback** — normal, not a problem. Push back when something's off; fix at the source.
- **Ship it live:** commit → push → PR → merge; verify with headless renders before merging.

## Open flags — for Amir

1. **29 cycle slugs have no banner art** (green fallback shows); existing 9 banners are bright-studio style vs the documented moody grade.
2. **Reels 1–3 + kit outro wording** still carry gold accents / old mantra («کامل», comma). Amir's ruling: **don't retro-edit shipped designs** — apply current rules to new work only.
3. **instagram-cards** are pre-brand neon-yellow — next results card should be redesigned on the current system.
4. **Pre-Centre Court app pictures** (`app-warmup-preview.jpg`, `card-preview.html`, `reel-4-app.html`'s screens, `Content/client-app-map/*.jpg`) show the retired boxed look. Re-capture when a piece next needs the app on screen.
5. **Claude Design system "AA Performance Design System"** (claude.ai/design, project 6039220c-5fe8-40f5-a4b0-0ec862ffd0ee, published, org default). Brought up to Centre Court and the Farsi-first rule on 2026-10-13 through its own design chat (tokens/app.css, components/app/, the Farsi carousel scaffold, the Farsi/RTL card; AthleteCard now lives in ui_kits/coach). It cannot read this repo: when `APP-UI-KIT.md` changes, paste the changed facts into that chat and ask for a plan first. `DesignSync` and `/design-login` do not work from the desktop app. Claude Design itself is moving to Artifacts (usable until 14 Dec 2026). Amir still has to read its Farsi demo copy.

**Resolved rulings** (2026-07-02, by Amir): Instagram handle = **@amirardekanian** (shipped designs stay as built) · og-image recompressed to JPEG q85 ~52KB · DESIGN_SYSTEM frame fixed to `.30` at source.
