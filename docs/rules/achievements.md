# Rules — Achievements, the Trophy Room

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

Continues *Achievements is a cabinet of emblems* in [`program-app-look.md`](program-app-look.md), which still holds: emblems drawn in code, won is colour,
not won a flat ghost, what has been seen is this phone's own list. Reference: [`PROGRAM-APP.md`](../../PROGRAM-APP.md) → *The cabinet*.

## What must never break

- **Achievements is the Trophy Room** (Amir and Codex, 2026-12-15: the approved B + C design): the level with the XP to the next level, the newest badges on a
  shelf, **Within reach** (the nearest, then two more, each with what is left, its bar and its XP), then **Your collection** under All · Earned · To win, one
  folding row per family. Every number on it is read from the cabinet (`cabItems()`, `cabProg()`, `careerLevelOf()`, the catalogue's XP): it never shows
  progress or a reward the server did not send, and a mark tier carries no XP tag because it pays none. With every badge won it says *You've earned every badge*, never "everything", because level medals can remain (Codex, 2026-12-15).
- Tests: `scripts/headless/trophy-room.js` (an empty, a partial and a complete athlete; 320 and 390 px; English and Farsi), `cabinet.js`, `career.js`.
  Farsi: `99-trophy-room.json`.
