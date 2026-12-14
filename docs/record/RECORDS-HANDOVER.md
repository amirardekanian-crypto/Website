# Handover: personal records and progression (for a fresh chat, 2026-12-14)

Read `docs/record/RECORDS-PHASES.md` first (the whole story, the final status and the deployment steps). The brief is
`docs/progress-records-brief.md` (untracked in the main checkout).

- **Worktree:** `C:\Users\amirf\Documents\GitHub\Website\.claude\worktrees\records-phase0`
- **Branch:** `worktree-records-phase0` (from main at a8171cbf). Not merged, not pushed, not deployed.
- **Commits:** 73ba4619 Phase 0 · a3363a6a Phase 1A · c493a2b2 Phase 2A · Phase 2C (the commit that adds this file).
- **App:** `program.html` (Phase 0 count, words, pills; Phase 1A `logExId()`, `exIdField()`, `circuitIdField()`), `assets/js/i18n.js`
  (CTX `#screen-ceiling`), `scripts/i18n/fa/99-records-words.json` (Codex-approved Farsi), `scripts/check_setlog.js`.
- **Database (local only):** `supabase/stage161_keep_log_ids.sql`, `stage162_keep_record_ids.sql`, `stage163_record_engine.sql`,
  `stage164_records_switch.sql`; rulebook v18 in `career/rulebook.toml`; `scripts/check_career.py` (personal_best may be priced by value).
- **Rehearsals (PGlite):** `scripts/career/rehearse_records.mjs` (23), `rehearse_identity.mjs` (27), `rehearse_record_ids.mjs` (32),
  `rehearse_record_engine.mjs` (58), `rehearse_records_switch.mjs` (69). Install PGlite in a scratch folder and set `PGLITE`
  (`scripts/restore/lib.mjs`). Headless: `node scripts/headless/check.js <area>`; records: records-weight, records-trust.
- **Remaining:** the deployment steps in RECORDS-PHASES.md → "Outstanding deployment steps", each on Amir's approval. Before v18 is
  seeded, the phone's old record calculation and celebrations must be reconciled with the server's `get_profile().records` (the
  Training Day Finish Card audit, next). Seed v18 with `crew.quiet` set (the switch-day double notification).
- **Standing rules from this work:** Codex approves athlete-facing Farsi; no Inbox announcements unless Amir asks (`[no news]`);
  cheapest capable model per task; no live database reads or writes without Amir's approval.
