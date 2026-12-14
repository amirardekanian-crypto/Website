# The records release: the runbook (prepared 2026-12-14, Amir and Codex; nothing in it has run)

Record: the order and the exact statements for releasing records Phases 0 to 5 (`docs/record/RECORDS-PHASES.md`). Every numbered step waits
for Amir's go. Done so far: the band fix shipped alone (84cd6df5, aap-v476); the records branch merged into `release-records` locally, not
pushed.

**Released 2026-12-14 (Amir's approval; as run):**
- Step 1, the complete backup `aa-backup-2026-12-14-release.json` (66 tables, 688 programme versions, verified by Codex, kept off the repo).
- Step 2, stages 161 to 164 applied one at a time and verified (schema snapshot 9f2d4cf2, restore rehearsal 49/49).
- Step 3, the app shipped: 7b9720fe on main, `aap-v477`, `i18n.js?v=22`, `i18n-fa.js?v=144`; the live files read back.
- Step 4, rulebook 18 seeded at 15:12 UTC with `starts_on = 2026-12-14` (the cutoff): the seed generated and validated in the scratchpad, a live
  dry run first (all undone), then the real seed in one transaction under `set local crew.quiet = 'on'` with a 10-minute statement timeout,
  guarded by the rules' md5 and the date. The catalogue was passed from the live table (the release changes only rulebook.toml; all 224 rows
  matched the files by checksum). The seed re-derived 56 athletes. Then the procedure's silent pass, `career_rewards_batch(o, 5, 'silent')`
  from 0 to n = 0, also quiet. Every athlete's XP, level and season points were kept first in `backup.v18_before_20261214` (50 athletes; drop it
  after 2026-12-28).
- Verified: rulebook 18 in force, cutoff 2026-12-14; no crew push queued (crew_push_q max id 1229 throughout); 49 of 50 athletes' XP, level and
  season points identical; the 50th trained today: +150 for the engine's record (a rep record) and +100 for the achievement First Best it
  earned; no exercise has two records in one session; no fact voided; no cycle best yet; that session's session_xp reads 620 (400 + 150 + 50 + 20). career_compare(): 41 of 43 rows ok; the two others differ in habit figures only (a habit probe
  and habit totals), and both athletes' XP is identical before and after, so neither comes from this release.
- Decided by Amir (2026-12-14, the release accepted): the silently minted First Best stays as it is (no manual award change); the XP copy
  `backup.v18_before_20261214` stays until after 2026-12-28, then is dropped.
- For later investigation (not the release's): career_compare() reports two habit-only differences. One athlete's habit probe counts 3
  perfect days in the facts and 2 in Proof's copy (a day being logged today); another's habit totals differ between Proof and the career
  ('all' 5141 against 5651, season 2233 against 2623, the week settled). Both athletes' XP was identical before and after the release.

## 1. Before anything

- A data backup and the schema snapshot (`scripts/restore/README.md`): there are no automatic backups, and `stage161_keep_log_ids.sql` to `stage164_records_switch.sql` replace live functions
  (`stage161_words_other_site.sql`, the players' words, is a different stage, already live since 2026-12-13: never re-applied here).
- No new table in `stage161_keep_log_ids.sql` to `stage164_records_switch.sql`: `BACKUP_TABLES` and `coach_erase_person()` need no change.
- A quiet hour (late night in Iran), so few sessions straddle the switch.

## 2. The database, one stage at a time (the Supabase tool's execute_sql, as the service role)

`stage161_keep_log_ids.sql`, `stage162_keep_record_ids.sql`, `stage163_record_engine.sql`, `stage164_records_switch.sql`, in that order, each
whole file in one call. After each: `select public.get_profile('<one athlete>') -> 'career'` answers as before. stage164 is inert until a
rulebook version prices personal_best by value (its cutoff is null): every fact, XP and award stays as it is, and get_profile() gains
`records` and `session_xp` (old-rule records carry no plan_day, so the new card shows none until step 4). Then refresh
`supabase/schema_snapshot.sql` and commit it.

## 3. The app

From `.claude/worktrees/release-records`, with origin/main merged in again if it moved. The release's served files are `program.html`,
`assets/js/i18n.js` and `assets/js/i18n-fa.js` (`recovery.js` is unchanged: its Farsi is in the word bundle). All three are already committed,
and ship.js bumps only what is in its uncommitted diff, so make the bumps by hand IN THE SAME RUN, uncommitted, never ahead of it:
- `assets/js/i18n.js?v=21` to `?v=22` and `assets/js/i18n-fa.js?v=143` to `?v=144`, in `program.html` and in `sw.js`'s shell list;
- `node scripts/ship.js "<message> [no news]"`: program.html in its diff makes it bump `CACHE` (aap-v476 now) and write the note line; it
  pushes HEAD:main and waits for LIVE.
If origin/main moved and changed either bundle, take its number and add one.
Until step 4 a finished card shows the session's XP without an old-rule record's 150 and no record rows: seed version 18 right after.

## 4. Rulebook version 18: the seed and the switch-day re-derivation in ONE quiet transaction

1. In `career/rulebook.toml` set `starts_on = "<the seed day>"` (it says 2026-12-13 now); `python scripts/check_career.py`;
   `python scripts/career_seed.py --out seed18.sql` (one statement, `select public.career_seed(18, ...)`, no transaction of its own).
2. Run, as one execute_sql call:

   ```sql
   begin;
   set local crew.quiet = 'on';
   -- the contents of seed18.sql: select public.career_seed(18, ...);
   commit;
   ```

   **The seed re-derives every athlete itself** (checked on the live definitions, 2026-12-14): when the rules change (anything but a seed that
   only turns a switch), career_seed() calls career_backfill(null), which runs career_observe_*() and career_derive() for every athlete with
   progress, a session, a Library session, a programme or a fact, inside the same statement. So the switch day's replacements (an old-rule
   personal best already made today voided, the engine's inserted, which is an AFTER INSERT crew push) all happen inside this transaction,
   and `set local crew.quiet = 'on'` silences them; it lasts until the commit and only here (the crew triggers read
   `current_setting('crew.quiet', true)`). It also silences any other push those derivations would queue (a level reached, a week held):
   the quiet back-pay rule of stage81 and stage86. The whole backfill runs in one call: expect it to take a while (career_derive() for every
   athlete; the engine is about 1.3 s for 400 sessions on PGlite).
3. `select count(*) from public.crew_push_q where created_at > now() - interval '10 minutes'` is 0 for that transaction.

## 5. Checks on the live project, read only

- get_profile() for three athletes: `career.xp` and `numbers` unchanged from before the seed for history; `records` and `session_xp` present.
- The cost of a save, with nothing written: `begin; explain analyze select public.career_derive('<the longest history>'); rollback;`
  (career_derive() is what save_session() adds to a save). Never `save_session` with a made-up session on a real account. The local
  rehearsal measured 1.3 s to 2.1 s on PGlite.
- A real session finished after the switch: its card shows the server's records and XP.

## 6. Rollback

- **The app:** reverting the last commit alone would leave the merged implementation in place. Restore the files the app served before the
  release, from 84cd6df5 (aap-v476): `git checkout 84cd6df5 -- program.html assets/js/i18n.js assets/js/i18n-fa.js` (the release's only served
  files; recovery.js, coach.html and sw.js's shell list kept their content). Then bump the two `?v=` numbers ABOVE the live ones
  (`i18n.js?v=23`, `i18n-fa.js?v=145`, in program.html and sw.js), so no phone keeps the release's copy, and ship with `node scripts/ship.js
  "... [no news]"`, which bumps the CACHE (aap-v478 or the next) because program.html is in its diff. The old app runs against the new database
  (it ignores records and session_xp). Nothing the phone stores is lost.
- **Prices only:** a version 19 with version 17's prices makes records pay 150 again and effort wins 200, from its starts_on. It does NOT
  stop the record engine: stage164's cutoff is the EARLIEST version that prices personal_best by value, and version 18 stays in the table,
  so the engine keeps deciding what a record is (one per exercise per session, performance records included) and keeps writing cycle bests.
- **Stopping the engine** needs the cutoff gone. Two ways, both on Amir's word, each in ONE transaction with `set local crew.quiet = 'on'` and
  `select public.career_backfill(null);` after the change (the old rule then rebuilds personal_best for every day since the cutoff, voids
  the engine's personal_best facts and inserts its own, which would otherwise push):
  1. remove version 18 itself (`delete from public.career_rules where version = 18`; career_rules_now() is the highest version, so 17
     governs again; stage164's functions see no cutoff and run the old rule). This changes the XP of the days since the cutoff back to
     version 17's prices: a break of D20 (forward only), so it is the exception Amir names;
  2. or re-run career_derive() and get_profile() as they are in the schema snapshot taken before stage164 (its header's rollback). Version
     18 stays, but the old functions never read its cutoff.
- **Cycle bests are NOT voided by either re-derivation** (checked 2026-12-14): only stage164's cutoff branch syncs the kind; the old
  career_derive(), and stage164 with no cutoff, never name it, so its facts stay live. They pay 0, no achievement and no crew push read them
  (on the live project no function names cycle_best and the only trigger on career_facts is crew_push_fact, on INSERT), but stage164's
  get_profile() lists them in `records` for 14 days (way 1 keeps that get_profile()). So, in the same transaction, before the backfill:
  `update public.career_facts set void_at = now(), updated_at = now() where kind = 'cycle_best' and void_at is null;` (an UPDATE fires no
  push; no row is deleted). Awards already minted stay.
- **stage163:** drop the six functions it made (`career_record_events`, `career_rec_scan`, `career_rec_add`, `career_rec_nums`,
  `career_recs_list`, `career_set_est`); nothing else calls them once stage164 is rolled back. Its header's ROLLBACK line names only three:
  corrected 2026-12-14. **`stage161_keep_log_ids.sql` / `stage162_keep_record_ids.sql`:** restore `save_session()` and `save_progress()` from the same snapshot.
- **Data:** the backup of step 1.
