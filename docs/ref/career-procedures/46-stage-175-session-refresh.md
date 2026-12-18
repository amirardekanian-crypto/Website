# Stage 175: a session save refreshes the day's Steps; career_compare() knows rest days (2026-12-18, released the same day)

Files: `supabase/stage175_session_refresh.sql`, its way back `scripts/career/rollback_stage175.sql`; the wording in `program.html` and
`scripts/i18n/fa/99-zz-habit-delete.json`. Checks: `node scripts/career/rehearse_session_refresh.mjs` (PGlite, 30) and `node scripts/headless/rewards.js` (50).

## Why (the read-only investigation of 2026-12-18)

`career_compare()` was `false` with every rule equal. Of 43 athletes, 40 matched; two differed only in the count of perfect days (stored 6 and 3, recalculated 3 and 2),
every extra one a rest day with every other habit done, which stage151 (2026-12-07) made perfect and AA Proof's formula never learnt; their habit XP was identical. The
43rd was settled: 12 closed days still hold two custom habits (tennis, padel) the athlete deleted later; Career Mode keeps the 510 XP already paid. Steps since the
switch-over (13 athlete-days, 5 with a session) all matched, because the rulebook 19 seed refreshed every open day and no session came after it. The gap was latent:
`career_observe_session()` and `career_observe_library()` never wrote the habit facts, though a session's exercise credit changes the day's Steps since stage169.

## What it does

1. Both observers end with `career_proof_safe()` (`career_observe_proof()` in its own exception block), so a programme or Library save, edit, hide or delete writes the
   day's Steps, the day on target and the perfect day, the Move minutes and the reward weeks again. Settled days are never rewritten, awards are unique, nothing is
   taken back. The case that was missed: 8,000 typed steps, a session whose credit takes the day past 10,000: before, the day stayed short (no perfect day); now the
   save itself makes it perfect and pays 40 + 20.
2. `career_on_library()` evaluates the kinds a save changed, as the session trigger does.
3. `career_compare()`'s AA Proof side counts a perfect day by the rule in force (`career_compare_perfect()`: AA Proof's formula before `career_perfect_skip_from()`,
   every habit but the session from it), from the raw log and AA Proof's settings, never from the facts. Run read-only on the live data (inline, nothing created):
   all 43 athletes equal.
4. The app says what deleting one of your own habits does: only the last few days' points may change, earlier days are final (Amir's Farsi).

## To apply (on Amir's word)

A fresh verified backup; the stage (one transaction, guarded); then `select public.career_backfill(null)` is NOT needed (nothing is recomputed retroactively), but a
`select public.career_proof_safe(id)` per athlete is harmless and refreshes open days. Then the app (CACHE aap-v504, i18n-fa ?v=165) and `career_compare()` should
answer `ok`.

## The release as run (2026-12-18; Amir and Codex: go live)

Codex added one safeguard first: `career_proof_safe()` calls `career_move_safe()` from its exception handler, so a failed habit refresh never stops the Movement
calculation (rehearsed: the session saved, the Exercise week written, the failed refresh undone, then repaired by the open-day refresh). Backup
`aa-backup-2026-12-18.json` taken again at 17:22 UTC: complete, 67 tables equal live (18,617 rows). The four live functions were byte-identical to the rehearsed
snapshot (`893783a7…`). stage175 applied in one transaction; `career_proof_safe()` run once for the 43 athletes with a habit log (open days only; no historical
backfill): 0 facts changed, every open day was already current. After: `career_compare()` **ok** (42 matched, 1 settled); the 969 awards, every fact before
2026-12-14, every record and every athlete's settled XP byte-identical to before. Snapshot regenerated (86 tables, 493 functions), restore rehearsal 49/49.
