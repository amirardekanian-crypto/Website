# Honest comparisons and one meaning for records: release notes (2026-12-14)

Branch `progress-honest-compare` (worktree `../Website-honest-compare`), from `origin/main` `f1b774a2` (the Results redesign included).
Amir's brief and decisions: 2026-12-14 (assessment approved with seven decisions). Nothing here is live: no database change, no deploy.

## What it changes
- **Results → Training improvements**: the "about 104% stronger" claim is gone. A like-for-like win is two horizontal bars (earlier and improved
  set: weight × reps, effort, date; *From session notes* for a session read from its emailed summary); no comparable win is one Best set card with
  its earlier sessions folded. The session graph stays for one lift with three sessions or more. `docs/ref/program-app/51-the-scoreboard.md`.
- **No percentage anywhere an athlete reads**: `winText()` lost its `pct*` shapes; the share cards (`sharecard.js`) lost theirs, a trade-off
  is never shared, the effort card's bars are what was lifted; the month's Most improved names its lift only (Achievements, its share card, the
  coach's draft line in `coach.html` and `career/recognition.toml`; the honour's stored `pct` is untouched).
- **Baseline · Best set · Personal record**, one meaning each: a personal record is only the server's (`get_profile().records`, the career's
  count). `prCountNow()` and Milestones use the career's count whenever a profile is on the phone, cached too (the Phase 0 `prProfileFresh()` gate
  is retired: since rulebook 18 every older record is settled, so it only ever hid confirmed records with no estimated max). Personal records lists
  the confirmed records; a lift's History stars only confirmed days and shows its Baseline. `docs/ref/program-app/15-…md`.
- **Sessions with no set log** (458 of 841 on 2026-12-14, all before 2026-10-11): training history and best sets on the phone, never a record
  (the server's engine reads only the set log). No history rebuilt.

## Codex's review of cc2d5a3f (fixed the same day)
- An old-rule record as stage166 hands it over (`kinds: []`, `kg`, no set) read "Rep record · NaN reps": `prIsOld()` now names it Estimated 1RM.
- A confirmed record stars only its own session: the day, and the plan day and exId whenever both sides carry one (`prHits()`, `prRecordsOf()`).
- With no profile on the phone, a number worked out since the cutoff (`REC_ENGINE_FROM` = rulebook 18's starts_on) is never called a record; the
  old rule's settled records before it still count. `scripts/headless/records-identity.js` (in the progress area) holds all three.

## Order of release (each on Amir's go)
1. A complete backup (coach.html → Back up now, saved and confirmed).
2. `supabase/stage166_records_kept.sql` in one call (its own verify block runs inside it); then the schema snapshot and the restore rehearsal
   (`scripts/restore/README.md`). Rehearsed on PGlite: `scripts/career/rehearse_records_kept.mjs`, 14/14. Before it, the app shows records of
   the last 14 days only in the lists (the count is right either way).
3. Integrate the latest `main`; `sw.js` CACHE, `i18n-fa.js?v=` one above `main`'s (released as aap-v482, ?v=147; the backup fix took aap-v481 first); rebuild the word bundle and the line map.
4. `node scripts/ship.js "… [no news]"`.
5. The next `career_seed` carries `recognition.toml`'s new Most improved line (the catalogue's checksum differs from live until then; no XP effect).

## Farsi
`scripts/i18n/fa/99-honest-compare.json`, reviewed by Codex on 2026-12-14 (5 approved as drafted, 6 replaced with its wording, used verbatim).
The share cards reuse already approved lines.
