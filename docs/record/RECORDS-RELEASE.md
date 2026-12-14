# The records release: the runbook (prepared 2026-12-14, Amir and Codex; nothing in it has run)

Record: the order and the exact statements for releasing records Phases 0 to 5 (`docs/record/RECORDS-PHASES.md`). Every numbered step waits
for Amir's go. Done so far: the band fix shipped alone (84cd6df5, aap-v476); the records branch merged into `release-records` locally, not
pushed.

## 1. Before anything

- A data backup and the schema snapshot (`scripts/restore/README.md`): there are no automatic backups, and 161 to 164 replace live functions.
- No new table in 161 to 164: `BACKUP_TABLES` and `coach_erase_person()` need no change.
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
   -- the switch day's own re-derivation, while still quiet: an old-rule personal best already made today is replaced by the engine's
   -- (a new row, so an AFTER INSERT crew push). career_seed() derives nobody; without this the replacement happens later, at each
   -- athlete's next get_profile() or save, outside the quiet setting, and rings the crew a second time.
   select public.career_derive(a.id) from (
     select distinct athlete_id as id from public.career_facts where kind = 'personal_best' and day >= current_date and void_at is null
     union select distinct athlete_id from public.session_history where completed_on >= current_date and hidden_at is null) a;
   commit;
   ```

   `set local` lasts until the commit and only for this transaction; the crew triggers read `current_setting('crew.quiet', true)`.
3. `select count(*) from public.crew_push_q where created_at > now() - interval '10 minutes'` is 0 for that transaction.

## 5. Checks on the live project, read only

- get_profile() for three athletes: `career.xp` and `numbers` unchanged from before the seed for history; `records` and `session_xp` present.
- The cost of a save, with nothing written: `begin; explain analyze select public.career_derive('<the longest history>'); rollback;`
  (career_derive() is what save_session() adds to a save). Never `save_session` with a made-up session on a real account. The local
  rehearsal measured 1.3 s to 2.1 s on PGlite.
- A real session finished after the switch: its card shows the server's records and XP.

## 6. Rollback

- **The app:** revert the merge on main and ship again. The old finished card returns; nothing the phone stores is lost.
- **Prices only:** a version 19 with version 17's prices makes records pay 150 again and effort wins 200, from its starts_on. It does NOT
  stop the record engine: stage164's cutoff is the EARLIEST version that prices personal_best by value, and version 18 stays in the table,
  so the engine keeps deciding what a record is (one per exercise per session, performance records included) and keeps writing cycle bests.
- **Stopping the engine** needs the cutoff gone. Two ways, both on Amir's word, both in one quiet transaction with the affected athletes
  re-derived inside it (as in step 4: the old rule then rebuilds personal_best for every day since the cutoff and voids the engine's):
  1. remove version 18 itself (`delete from public.career_rules where version = 18`; career_rules_now() is the highest version, so 17
     governs again) and re-derive every athlete with a personal_best or a session since the cutoff. This changes the XP of the days since
     the cutoff back to version 17's prices: a break of D20 (forward only), so it is the exception Amir names;
  2. or re-run career_derive() and get_profile() as they are in the schema snapshot taken before stage164 (its header's rollback), and
     re-derive the same athletes quietly. Version 18 stays, but the old functions never read its cutoff.
  In both, the engine's personal_best and cycle_best facts are voided by the re-derivation (no row is deleted); awards already minted stay.
- **stage163:** drop the six functions it made (`career_record_events`, `career_rec_scan`, `career_rec_add`, `career_rec_nums`,
  `career_recs_list`, `career_set_est`); nothing else calls them once stage164 is rolled back. Its header's ROLLBACK line names only three:
  corrected 2026-12-14. **stage161/162:** restore `save_session()` and `save_progress()` from the same snapshot.
- **Data:** the backup of step 1.
