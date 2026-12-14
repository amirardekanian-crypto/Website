# Progress → Results redesign: release notes (2026-12-14)

The Results redesign, approved by Amir and Codex, is on branch `progress-results` in `.claude/worktrees/progress-results`. It is one commit,
`f74b309f`, on `origin/main` at `1d23bb91` (the records release, aap-v477, rulebook 18). The commits from before the rebase are kept on
`progress-results-pre-rebase`. What it changes is in `PROGRAM-APP` §51 and §62.

## Order of release
1. Wait until the backup fix and cycle goals have shipped.
2. Integrate the latest `main`.
3. Finalise the cache versions: `sw.js` CACHE (`aap-v480` on release, after the backup fix v478 and cycle goals v479), `i18n.js?v=23` and `i18n-fa.js?v=146`.
   Each goes one above the highest on `main`, in `program.html`'s `<script>`, in `sw.js`'s SHELL list and in the CACHE note.
4. Rebuild `i18n-fa.js` (`node scripts/build_i18n_fa.js`) and the line map (`python scripts/build_line_map.py`).
5. Keep both sides of `i18n.js`'s `CTX` table.
6. Run the focused checks once, one at a time, and commit with `[no news]`.
7. Push to `main` on Amir's go.

## Live check after release
- English and Farsi, light and dark: the order, the athlete card, Milestones, Training improvements, Your weeks (choose a past week, then Back to this week), the monthly goal and the tools.
- **The Personal records milestone and rulebook 18's performance records.** Check that the number on Milestones (`scoreCells()` → the career's
  `personal_bests` when `prProfileFresh()`, else `recordCount()`) counts the new performance records as the records release counts them. That
  includes records with no estimated 1RM: best set, rep record, less assistance, a retest beaten. Check it against the Personal records page and the
  server's profile for the same athlete. Results only displays the count. If it is wrong, the fix belongs to the record logic, not to Results.
  Change no record logic before this check is done.

## Known
- `cabinet.js` is unstable on `main` too: [`CABINET-TEST-FLAKE.md`](CABINET-TEST-FLAKE.md).
- love-all-layers B22 (Home has Your day) fails on `main` as before.
