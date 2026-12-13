# Rules — the athlete app's look, as one system

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

Read this before drawing or restyling anything in `program.html`. One line per rule: **the rule** · what to use · what holds it.
Where another doc restates a look rule, this file wins; Amir's own words win over this file (fix it in the same commit).
Behaviour of each screen: [`program-app-look.md`](program-app-look.md). The redesign's screen-by-screen history:
[`02-build-rules.md`](../../Content/redesign/02-build-rules.md). Where a rule came from: [`UI-AUDIT-2026-12-09.md`](../record/UI-AUDIT-2026-12-09.md).

**Checks:** `node scripts/headless/check.js look` (every main screen, light and dark) · pre-commit guard 12 (type scale) and guard 35 (dark greys).
"Judged" means no check can see it: look at it, and put it through three directions when it changes the look.

## Colour

- **UI-1 · One colour set, declared once on `body` and `body[data-dark]`, never on `:root`.** Use the tokens; never type a colour a token already names. · Judged (dark rules: guard 35).
- **UI-2 · The surfaces.** Page `--paper`, card `--row`, ink `--ink`, grey text `--grey`, a band or grey pill `--sand`, a hairline `--hair`, a key's or field's edge `--box`, a set box's edge `--field`, not won yet `--ghost`, a placeholder `--ph`, behind any sheet `--scrim`. Values in `02-build-rules.md` §2. · guard 35
- **UI-3 · Black is the main action, once per screen** (`--act` / `--act-on`). Amir's voice is black but small: a bubble or one line; the Coach tab is where it leads. · `check.js look` (first screen)
- **UI-4 · A training kind's colour marks that kind only** (`--k-str|pow|cond|rec|hab-*`: fill, text, tint, dark, header). Four block families have their own too, for a block's tray and cards only (`--k-acc|core|care|test-*`, Amir 2026-12-12). Text on a tint uses the kind's text shade (4.5:1). Habits wear one habit-blue wash; each habit keeps its icon colour. · Judged
- **UI-5 · Orange (`--look`) means "look here", nothing else**, and carries ink text (`--on-look`), never white. A second tap that clears is red (`--danger`). · Judged
- **UI-6 · Each tab's header is one colour fading down into the page**: Home orange, Progress lilac, Library sky, Coach periwinkle, Crew pink, a training day its own kind. · Judged
- **UI-7 · Dark mode is the same system at night**: the dark values of the same tokens, Amir's voice `#2A2C35`, no raw grey. A mark on a light disc or on orange is ink. · guard 35, `check.js look`

## Type

- **UI-8 · Barlow for every word; Vazirmatn for Farsi. Barlow Condensed only for numbers that must fit narrow** (a clock, a set's numbers, the effort keys). · `check.js look`
- **UI-9 · Eight sizes, as tokens:** `--fs-label` 12 · `--fs-small` 13 · `--fs-body` 15 · `--fs-field` 16 · `--fs-lead` 18 · `--fs-title` 22 · `--fs-head` 28 · `--fs-display` 44. A display numeral of 32 px or more may set its own. · guard 12
- **UI-10 · Nothing smaller than 12 px** (11 px only for a label beside a number). · guard 12, `check.js look`
- **UI-11 · Big numbers are bold.** · Judged
- **UI-12 · Sentence case**, in English and Farsi: no all-caps labels, no eyebrows. Exercise names are names. · Judged

## Shape and space

- **UI-13 · One card: white (`--row`), 20 px round, the shared shadow `--sh`.** A door row (`.hrow`) is 20 too; rows nested in a card are 16. · Judged
- **UI-14 · Pills are fully round** (999px). Keys and boxes 10–12. · Judged
- **UI-15 · Spacing on the scale 4 · 8 · 12 · 16 · 24**: 8 between cards in one list, 12 between separate cards, 12–16 inside a card, 24 between sections. New CSS uses it; old off-grid nudges are not swept. · Judged
- **UI-16 · No text on a picture.** Name, chip and line sit under it on white; only an icon (share, a lock, ✕) may sit on a picture. · Judged

## The parts (use these; do not draw a new one)

- **UI-17 · Three button roles.** Main: `.b-main`, the black pill, 56 px full width or `.is-inline` 44 px. Second: `.b-second`, the grey pill (`--sand`, ink). Quiet: `.b-quiet`, ink text. A new button takes one of the three. · Judged
- **UI-18 · A link is ink**, never a kind's colour. · Judged
- **UI-19 · One back button.** A page: the round button with the drawn chevron (`.nav-back` svg, `M15 5l-7 7 7 7`). A sheet: `<i class="bk-chev"></i>Back`. Both turn round in Farsi. · Judged
- **UI-20 · Arrows and chevrons are drawn, never typed**: the `--chev` mask (`.rd-chev`, `.chv`). ✓ may stay inside words ("Done ✓"). · `check.js look`
- **UI-21 · Icons are line icons: stroke 1.75 at 20–24 px, 2 at 16 px**; glossy objects only in the big places. A tick on a filled disc is a mark and keeps its weight. · Judged
- **UI-22 · One "how hard" control everywhere**: keys keyed by `[data-rpe]`, a shade of Strength's blue that darkens with the number, ink digits, black when picked; over the cap orange, under it blue. Barlow Condensed 22. · Judged
- **UI-23 · Targets are 44 px or more** (an invisible `::before` may give a small look the size). Focus is a 2 px `--focus` ring. · Judged

## Behaviour that shows

- **UI-24 · Confirm with a second tap, never a dialog**: `armedTap()`, red for four seconds, saying what it clears. · Judged
- **UI-25 · Only what was touched moves**, 200–300 ms, press feedback faster; screens fade; Reduce Motion gets fades only. · Judged
- **UI-26 · The main action comes first**; what only describes it sits under it. · Judged
- **UI-27 · One name for each thing, everywhere.** · Judged
- **UI-28 · Farsi mirrors the screen**: right to left, Vazirmatn, chevrons and backs turned; the words follow [`farsi-app.md`](farsi-app.md). · `check.js farsi`
