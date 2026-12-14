# Personal records and strength progression — the phases

The brief: `docs/progress-records-brief.md` (Amir and Codex, 2026-12-13, ten product decisions). The audit and the phased plan were agreed
the same day; this file keeps what each phase did, what it found and what is still to decide. It is record: no session reads it on the way to
a change. The rules are where they always were (`career/rulebook.toml`, `docs/rules/career.md`, `docs/rules/program-app.md`).

## Phase 0 — count parity and the words (2026-12-13, built, not shipped)

Amir: *"Please proceed with PHASE 0 ONLY … Do not change XP, achievement eligibility, database scoring rules or historical athlete records."*
Nothing on the server, in the rulebook or in any athlete's data changed.

- **The count.** Without the career profile (offline, before it arrives) the phone said `recordCount()` = every stored entry of every lift's
  shown series, so a first number read as 1 record offline and 0 online. It is now `recordEvents()`, the server's `personal_best` rule to the
  letter (career_derive(), the Personal Records CTE): one entry per lift (name as stored), day and measure, the newest write, ties to the first in
  the list; deletion markers and zeros out; an automatic entry counts when that lift and measure has a kept entry on an earlier day. With the
  profile in, every screen says the career's number (`prCountNow()`, as Since day one did).
- **The words, one meaning each, English and Farsi** (`scripts/i18n/fa/99-records-words.json`, drafts until Amir reads them):
  - the page's sentence (Amir and Codex's words, 2026-12-13): *Your first result sets the baseline. Beat your previous best in training to
    earn a personal record.*
  - *lifts tracked*: lifts with a number on the record (the card on Results and the Personal records page head; a count box on the page);
  - *Baseline*: a lift's first number in a measure (it was *First estimate* / *Your first estimate*; *since your baseline* was *since your first*);
  - *Personal record*: a number the count counts; a pill on that entry's row, and *New* on a medal only for one in the last 7 days;
  - *Estimated from your sets* (with its grade), *Tested max*, *Entered by you*: where a number came from (it was *from your sets*, *tested*,
    nothing; *From your sets on*, *Tested on*, *Logged on*).
  - The Farsi is Codex's, approved 2026-12-13 (Codex approves athlete-facing Farsi before it ships). Per-screen words where the English is
    shared with another meaning: `assets/js/i18n.js` CTX `#screen-ceiling` (Your history, Every session of this lift, Every entry, Log a max →
    ثبت دستی نتیجه, because it saves a result typed in by hand and a test only when a retest opens it, and its line). A set row is three pieces
    (the date, `95 kg × 5 reps`, `Effort: 8 of 10`), one line with separators in English and three short lines in Farsi, no @.
  - *New best* (the finish band, the crew, share cards) is unchanged: it is the moment a personal record is set. Renaming it is a later call.
- **Tests.** `scripts/check_twins.js` section 16, RECORD_CASES (21 cases: a first estimate, a max typed in then two automatic records, tests,
  mixed units, deletion, several on one day, ties, text numbers, bad dates, truthy flags, the stored name, an assisted lift), held to the phone;
  `scripts/career/rehearse_records.mjs` holds the live `career_derive()` (the snapshot's) to the same table on PGlite, through `save_progress()`
  as made-up athletes, twice each (idempotent). `records-weight` section 12: the count, the page, the rows, the card, online parity, the Farsi
  and the rename case. `highlight-reel` brought up to date with the redesign (its checks had been stopped at the first stale one since 2026-12-08).

### The career's count and the phone's (Codex's review, 2026-12-13)

Codex reproduced it: a cached profile saying 0 personal records, a baseline and a new automatic record on the phone. `prCountNow()` said 0,
`recordCount()` 1 and the entry's pill *Personal record*. Traced through the app:

- `fillRecords()` writes the record on the phone at Done, before anything is sent. The records list goes up with the progress snapshot
  (`_pushSnapshot()`, debounced 1.5 s, held until the boot's pull, dropped silently offline). `save_progress()` replaces the server's copy
  of the list with the phone's whole list (`data = old || new`, key by key) and works out the personal_best facts in the same call.
- The profile (`get_profile()`) is asked for 400 ms after the session saves (`careerSessionSaved()`), 3 s after a habit tick, and at boot
  after the cached copy is painted (`loadCareerCache()`). Nothing ties it to the records push: it can be asked before the list arrives, it
  stays as it was while offline, and the cached copy at boot can be days old.
- So the career's count is right for this phone only when (1) the list on the phone is the one it last pushed successfully and (2) the
  profile was asked for after that push came back. **The fix:** every successful push notes the fingerprint of the list it carried and when
  it came back (`recNoteSynced()`, `<id>_1rm_synced`, written raw and never in the snapshot); `prProfileFresh()` checks both; `prCountNow()`
  and Since day one (`scoreCells()`) use the career's number only then, and the phone's own count otherwise, lower as well as higher. Never
  the larger: a deletion or a correction lowers the count. The pills always follow the phone's list, so they agree with whichever count is
  shown (when the profile is fresh, the server's list is the phone's).
- `records-weight` section 12 holds it: Codex's case (cached 0, a record trained offline: 1 on the page, Since day one and the pill); a cached
  profile with no push since; a real push noting its list (and not in the snapshot); a profile asked before the push came back (the phone's)
  and after (the career's); a record deleted after the sync (2 at once, never the career's larger 5); that deletion pushed and the profile
  asked again (the two agree).
- Left as they are: the cabinet, the marks' emblems and the moments read the profile alone, as before (they are rewards, minted by the server).
- Accepted by Codex for the tested scenarios (2026-12-13). **For the synchronisation audit, cross-device after a successful save:** phone A
  pushes its list and its profile is fresh; phone B then pushes ITS list (after its own pull), which replaces the server's copy. Phone A's
  profile, asked again, now counts B's list; A's own list is unchanged and its fingerprint still matches what A pushed, so A shows the career's
  number (B's records included) while its pills cover only the entries A holds, until A's next pull merges B's records in. If B pushed without
  first pulling A's newest records (a pull that failed: uploads wait for one, but a 'rejected' pull lets them go), the server's list could
  briefly miss A's newest record and A would show a count one lower than its pills, until A pushes again. Both settle at the next pull and push;
  neither costs a record (the stored list unions on the phones' merge, newest write wins per lift, day and measure).

### The finish card against the count (for the Training Day Finish Card audit; nothing changed)

The finish card's New best band comes from `fillRecords()` → `noteNewBest()` → `_hlCollect` → `collectWins()` → `hlBestSpec()`; the count
and the server come from `recordEvents()` / `career_derive()`. Where they part:

1. **A renamed lift.** `noteNewBest()` (`ceilingPrevBest()`) and `hlBestSpec()` (`hlLiftEntries()`) read `ceilingSeries()`, which joins an
   old name's entries to the new name (`ceilAliasMap()`); `recordEvents()` and the server read the name as stored. The first automatic number
   under a new name gets a New best band and a share card, and no record, no count and no XP.
2. **A retest day.** `collectWins()` shows *Retest beaten* and leaves out that lift's New best; the same day's automatic entry is still a
   personal_best on the server, so the career counts and pays both (150 + 300) for one performance. The provisional decision below ends that.
3. **More than three.** The card keeps three bands (`specs: out.slice(0, 3)`); the count counts every record.
4. **A max typed in or tested.** At Done `noteNewBest()` runs for automatic entries only, so the finish card's band never fires for one; but
   Log a max's Save (`saveCeilingForm()`) calls `noteNewBest()` too, so a typed-in max above the earlier numbers raises the lift page's *New best*
   band for 7 days (`<id>_ceil_best`); and `hlBestSpec()` does not ask whether an entry is automatic, so that row gets *Share this record* and its
   card says *New best*. It is a benchmark, not a personal record, and the count leaves it out.
5. **A day changed after Done.** The band is kept on this phone (`<id>_hlwin_d<N>`) and the lift page's band for 7 days (`<id>_ceil_best`).
   If that day's automatic entry is then replaced (a max typed in for the same day is the newest write) or deleted, `recordEvents()` stops
   counting it and the bands stay.
6. **How each judges a best.** `noteNewBest()`: above the best of every other day in the joined series (typed-in and tested numbers
   included, deleted ones out). `hlBestSpec()`: above the best of the days strictly before it, and the entry needs a weight and reps.
   `recordEvents()` and the server: an automatic entry with any earlier kept day, its value not compared (the phone writes one only when it
   beats the bar). They agree on a list `fillRecords()` wrote; they part when a higher number is later typed in for an EARLIER day and
   `fillRecords()` does not run again for that lift: the automatic entry stays counted, and loses its Share.
7. **The same everywhere:** a lift's first number in a measure is no best (no band, no card, not counted); every measure is its own series;
   history read at boot or after a sync never makes a band (`celebrate` is Done's alone), and a reload shows the stored band quietly; a
   session whose RPE is a rep count files nothing; an assisted lift files nothing (an old automatic one counts on the server until a phone
   turns it into a deletion marker).

### The rename investigation (left for Phase 1, as asked)

- The phone joins a renamed lift's old entries to its new name **at read time** (`ceilAliasMap()` → `matchRenamed()`, the current cycle's names
  against the stored ones, by the four name tiers); `fillRecords()` reads the same map, so the bar for the new name includes the old name's numbers.
- The server keys `personal_best` on the name **as stored**, with no alias (not even `career_norm()`): a lift filed as *BB Back Squat* and then
  *Barbell Back Squat* is two series there. The first automatic number under the new name is a baseline on the server, so it pays nothing and
  counts nothing, while the phone celebrates it (`noteNewBest()` → `ceilingPrevBest()` reads the joined series) and, until Phase 0, would have
  drawn it as a personal record on the page. Phase 0 makes the page's pill and *New* follow the count (`isCountedRecord()`); the celebration on
  the finish card still follows the joined series.
- `effort_win`, `lift_gain` and `retest_*` compare `career_norm()` names (case and spacing, no aliases), so they are a third reading.
- The coach dashboard draws its own records from the same stored list (`oneRmLifts()`) and its counts from the career.
- **For Phase 1:** one identity per exercise (an `exId` written into each new log entry, a server resolver from name and Spine aliases for the
  old ones) read by all four places; until then a rename costs an athlete the record and its XP for one session.

### Found in passing, not changed

- `get_profile()`'s four numbers count comebacks as `comeback_stuck` + `training_return`; the profile's `numbers` count `comeback`. Two answers
  to one question (outside records; noted for its own fix).
- A coach-hidden session's automatic record stays in the stored list and keeps its `personal_best` (the phone keeps a number whose session it
  cannot see, for the 120-session window). Phase 1's recalculation decides it; Amir's provisional decision is below.

## Provisional decisions for later phases (Amir and Codex, 2026-12-13; to be reviewed before any is built)

- **Diminishing PR XP: 150 / 125 / 100 / 75 / 50, at most 500 a session**, subject to a historical simulation first.
- **Keep `lift_gain`** for achievement tracking.
- **Remove the overlapping `effort_win` XP**, keep the cycle-end recognition.
- **Keep `retest_beaten` at 300 XP**, with no PR XP as well for the same performance.
- **A hidden session reverses its PR rewards; restoring it restores them.**
- **Default increments: 0.5 kg, 1 lb, 0.5 plates.**
- **A lower RPE alone becomes feedback only.**
- **Unsupported measurements wait for reliable inputs** (holds, carries, jumps, throws, sprints).
- **A historical reconstruction never triggers** a retrospective achievement unlock, a milestone reward, a notification or XP, not even
  indirectly through zero-XP facts (`personal_best` is read by First Best, bests_3/15/75, Three-Best Month, best_cycles_3, cycle_proving,
  patterns_in_cycle, the Since day one marks and the crew push trigger `crew_push_fact`; XP is summed from live facts on every read, P3).

## Phases still to come (the agreed order)

1. Identity and recalculation: `exId` in the log, one resolver, hidden sessions out of records.
2. A server record engine in shadow (0 XP, from `session_history`), with a dry run against today's `personal_best` for every athlete.
3. The silent rebuild (no XP, no unlock, no push), run twice to prove it, with backups.
4. The XP switch as a new rulebook version (forward only, D20), achievements reading both kinds.
5. What the athlete sees: the indicator during training, the finish summary, the labels, the news.

## Phase 1A — exercise ids in newly written logs (2026-12-13, built, not committed)

- `logExId()` / `exIdField()` (program.html, after `spineFor()`): the card's own `exId`; else an id only when the logged name is, at tiers 0-1
  of `exNameVariants()`, exactly one approved Spine entry; else the field is left out. Written beside `ex` by `buildSessionData()` (standard
  entries, test cards, circuits and each circuit item), `wsBuildLog()` (Library workouts) and new Personal Records entries (`fillRecords()`:
  the session entry's OWN id only, never today's card or today's Spine (Codex's review: two cards named "Press" with different ids gave a 2025
  name-only record whichever id came first); none for an entry joined only through the rename alias; Log a max: the picker row's id, none
  when two of today's cards share the name with different ids, a past lift only by exact name). Names, merge keys, eligibility, counting, XP and every screen unchanged; old data untouched.
- Tests: session-queue section 7, library (offline and resend), records-trust sections 8 (incl. the alias case) and 9 (duplicate names,
  reversed order, historical name-only entries, a reused name, an explicit historical id), records-weight;
  `scripts/career/rehearse_identity.mjs` (ids change no career fact; risk A pinned: today's `save_session()` drops the ids when an older app
  resubmits the same session).
- Proposed separately (not built): a `save_session()` id carry-over for unambiguous resubmissions; a dated, evidence-based historical
  resolver; durable redirects in their own table. See the Phase 1A report.
- Risk A, built locally only (not on the live project): `supabase/stage161_keep_log_ids.sql`, `log_keep_ids(new, old)` called by
  `save_session()` outside coach replacement: an old entry's id is carried only onto the entry at the same position with no id of its own,
  the same ex, block, type and sets (circuits: rounds and every item's name; items carried the same way), and nothing at all when the two
  logs differ in length. `rehearse_identity.mjs`: 23/23 (the resubmission keeps every id; changed entries, a supplied id, coach replacement
  and null logs behave as specified; career facts identical).
- Found, not fixed: the Personal Records list can lose an id the same way. `mergeStoredValue()`'s `_1rm` branch keeps the local entry on a
  tie (automatic entries are all t: 0) and `save_progress()` replaces the list whole, so an older phone holding its own copy of the same
  automatic entry pushes it without the id. A field-level id merge (phone or server) is a separate decision.
- Codex's final corrections (2026-12-13), local only: stage161 now carries no child ids when the old and the incoming circuit both carry a
  parent id and the two differ (supplied child ids always kept; an item's weight alone never blocks identity). NEW stage162_keep_record_ids.sql:
  `recs_keep_ids()` in `save_progress()` carries a stored record's exId onto an incoming one only when exactly one non-deleted stored entry
  has the same lift, day, unit, source (auto, test), kg, w, r, rpe and t, and the incoming has no exId and is not a deletion marker; nothing
  added, removed or restored; an untouched list is stored byte for byte. Rehearsals: rehearse_identity 27/27, rehearse_record_ids 32/32,
  rehearse_records 23/23 (career facts and XP identical for equivalent records).

## Phase 2A — the shadow record engine (2026-12-13, built locally, not committed, not applied)

`supabase/stage163_record_engine.sql`: `career_record_events(athlete)`, a read-only function (service_role only) over finished sessions
(hidden ones out) with Personal Records benchmarks folded in by date. It writes nothing and changes no fact, XP, achievement, crew feed
or notification. Rules as agreed with Amir and Codex: baseline; performance (not matched or surpassed in weight AND reps, and a step better
than a comparable earlier result: 0.5 kg / 1 lb / 0.5 plates or one rep; assisted inverted; bodyweight by reps); strength (the estimate a
rounding step above the best, never from a lower RPE alone, which is feedback); one counted record per exercise per session; cycle best
(no reward); retest flagged from the career's retest_beaten. Identity: exId, or the exact stored name joined to one exId. Eligibility: the
phone's recordsItself() patterns, Spine by career_norm(); warm-ups as the phone's isPrepBlockTitle(). Single pass over the non-dominated
points: 400 sessions 1.3 s on PGlite (49 s before), linear. `scripts/career/rehearse_record_engine.mjs`: 33/33 (15 cases, three identical
recalculations, no writes in 85 tables, rewards identical with and without the stage).
- Codex's Phase 2A review, fixed (51/51): a blank weight is bodyweight only for an exercise whose Spine equipment holds no loaded word
  (the phone's kgWanted(): KG_LOADED / KG_NOT) and that was never weighed; performance compares only against the frontier (results not
  beaten in both weight and reps) and measures the step against the best comparable frontier point (100.1 after 100 is no record; a
  surpassed lighter set cannot qualify a trade-off); isolation (impact none, primary quality not `armour`) earns performance records only.
  Then, on Amir's approval: the step is measured from the last RECOGNISED comparable result (baseline, records, benchmarks), so
  100 → 100.25 → 100.5 earns; bodyweight is judged on pre-session evidence, so a later weighted session never removes earlier
  bodyweight records. Rehearsal 58/58 (40 athletes); 400 sessions 1.3 s on PGlite.

## Phase 2C — the switch, rehearsed locally (2026-12-14, not committed, not applied)

- Rulebook version 18 (career/rulebook.toml): `[fact.personal_best] xp_from = "value"`, `[fact.effort_win] xp = 0`, retest_beaten 300.
  check_career.py: its rule 16 allowed `xp_from = "value"` only for level_kept's shape; personal_best is exempted (it stays "progress").
- `supabase/stage164_records_switch.sql`: the cutoff is the starts_on of the earliest version pricing personal_best by value. From it,
  career_derive() takes personal_best from career_record_events() (one per exercise per session, ref exercise|day|plan day), prices
  150/125/100/75/50 then 0 within a session (a beaten retest's record 0; retest_beaten pays 300), and syncs with p_settled_before = cutoff,
  so every earlier fact stays as it is. get_profile() adds `records` (the last 14 days' records with xp, by day and plan day).
- `scripts/career/rehearse_records_switch.mjs` (current rulebook v17 with both switches, then v18 seeded through career_seed()): 69/69.
- At ship: seed v18 with `crew.quiet` set (an old-rule record dated on the cutoff day is replaced by the engine's and would queue a second
  crew push); the phone's offline count fallback and its own New best band still follow the old rule until the finish-card work.
- Approved and committed (2026-12-14). Not deployed.

## Phase 5 — the Training Day Finish Card (2026-12-14, local, not committed)

The audit (`docs/record/finish-card-audit/REPORT.md`), then Codex's mockup and Amir and Codex's decisions, then Codex's review. After Done only;
the pre-Done finish card (rating, Still to log, Done) is unchanged.

- **The card** (`paintFinishSummary()`, row 1 of the finished card; the old title, duration, message and earn line stay in the page, hidden): the
  day's picture with the tick under it (UI-16), *Day N complete*, or *Session ended early* and *10 of 18 sets completed* with no tick; minutes, sets
  and kg lifted (`finTilesHTML()`, the pre-Done screen's tiles: no zero tiles); the records (*A personal record* / *N personal records*, three rows
  then *Show N more*; Estimated 1RM, Best set, Rep record, Less assistance, Retest beaten; Share on a lifetime record), then the cycle bests,
  quieter; the level medal, *Level N*, the session's XP counting up, the bar, *N XP to level N+1*, *What you earned* folded; the achievements the
  server confirmed (the band slot, nothing the phone guessed); Home's week count and bar; Amir's message with his signature (an early finish has
  its own: *Every set counts…*); Share session (the screen's one black button). Under it: the save status, Recovery & next steps (closed: The
  Last Word and the Library row, every line kept: nothing tells the app what Amir's closing message covers), the habit row (*Session completed ·
  1 of 5 daily habits*, a tap opens Home), Your rating (closed). No WhatsApp row after Done (the pre-Done one and the Coach tab keep theirs).
- **The server is the only source** of records and XP: `get_profile().records` (w, n, u, est, `was` { w, n, est }, assisted, cycle_best, xp,
  retest) and `get_profile().session_xp` ({ day, plan_day, xp, parts }), matched by the session's date and plan day, read only from an answer
  asked after the session reached the server. Until then: *Your XP and records are added when this session reaches Amir.* (offline: *Your session
  is saved…*). The phone no longer subtracts career totals, draws no New best or Retest band of its own and no Counting band. `fillRecords()`
  still keeps the phone's list (Personal Records page, the offline count, the coach's estimates).
- **Server (local)**: stage163 returns the comparable earlier result as numbers (`prev_w`, `prev_n`, `prev_est`); stage164 stores `was` and
  `assisted` on personal_best, syncs `cycle_best` facts (0 XP, no rulebook entry, no achievement, no crew push) from the same engine pass, and
  adds `records` fields and `session_xp` to get_profile() (the paid facts worked out once per call).
- **Farsi**: Codex's wording for the labels, counts, partial message, offline line and *What you earned* (`scripts/i18n/fa/99-finish-card.json`);
  *Check-in* reads «بررسی آمادگی» in the XP list only (`assets/js/i18n.js` CTX `.fs-why`); *All N done this week* is Codex's sentence on Home too
  (55-home-stage2.json). Every recovery line, kicker and article line is casual تو in Codex's approved wording (`recovery/last-word.toml`,
  `recovery/matched-pair.toml`, built into 29-recovery.json; tonight-easy and tomorrow-week1 unchanged), and the save status's offline line too
  (15-lines). The engine writes the habit row's · as «،» (approved).
- **A cycle best and a record of the same exercise in one session cannot both appear**: stage163 emits a cycle_best row only where the session's
  series has no lifetime record (`not g.anyrec`). The first screenshots' fixture had one; the fixture was wrong, not the engine.
- **Checks**: rehearse_records_switch 76/76 (7 new: `was`, cycle bests at 0 XP and no push, session_xp equal to the session's own paid facts and
  no fact twice; it now reads rulebook 17 from c493a2b2, RULES_REV), rehearse_record_engine 58/58; career 205/205 (the XP line, records and cycle
  bests from the server, no Counting band), day-finish 179/179 (no WhatsApp row after Done), last-word (the fold, closed by default; tonight's
  every line kept with Amir's message: 54 passed; its two article checks, What Actually Helps now published, fail on main as before),
  farsi-words 14/14, highlight-reel sections 3 to 5 10/10 (no phone band; the suite still stops at the known #screen-plan .rd-card .sh-ic);
  check_twins 73997, check_recovery, check_docs.

## Final status (2026-12-14)

| Phase | State | Commit (branch `worktree-records-phase0`) |
|---|---|---|
| 0: the count is the server's, the words, the tests | done, approved | 73ba4619 |
| 1A: exercise ids in newly written logs (+ stage161, stage162 local) | done, approved | a3363a6a |
| 1B: historical identity recovery | dropped on Amir's word (2026-12-13): old logs and records stay as they are | — |
| 2A: the shadow engine (stage163 local) | done, approved | c493a2b2 |
| 2B: a second engine on the phone | skipped on Amir's word: Supabase, the profile and the session save deliver the records | — |
| 2C: the switch (rulebook v18, stage164 local) | done, approved, committed | this commit |
| 5: the finish card and labels | built locally (Phase 5 above), awaiting Amir and Codex's review | — |

Nothing of this is live. The branch is not merged into main.

### Outstanding deployment steps, in order (each needs Amir's approval)

> **Superseded by `docs/record/RECORDS-RELEASE.md` (2026-12-14, Codex's review of the plan)**, which has the exact statements. Two corrections to
> what follows: the seed runs in ONE transaction under `set local crew.quiet = 'on'`: career_seed() re-derives every athlete itself
> (career_backfill(null), checked on the live definitions 2026-12-14), so the switch day's replacements happen inside the quiet transaction; a
> version 19 with version 17's prices does not stop the record engine (stage164's cutoff is the earliest version pricing personal_best by
> value), and no re-derivation voids cycle_best facts: the runbook's rollback says how. The timing check is
> career_derive() for the longest history inside a rolled-back transaction, never a made-up session on a real account.

1. Merge the branch into main (from a temp worktree, as `shared-checkout` practice) and ship the app with `node scripts/ship.js`
   (`[no news]`): it bumps sw.js; also bump `?v=` of `assets/js/i18n.js` and `assets/js/i18n-fa.js` in program.html and in sw.js's
   SHELL (Phase 0 changed both; ship.js handles the word bundle, check the engine's).
2. Database, on the live project, one at a time, each after a schema snapshot (`scripts/restore/README.md`): `stage161_keep_log_ids.sql` (save_session keeps
   ids), `stage162_keep_record_ids.sql` (save_progress keeps record ids), `stage163_record_engine.sql` (the engine; read-only),
   `stage164_records_switch.sql` (the switch logic; inert until v18).
   None adds a table, so `BACKUP_TABLES` and `coach_erase_person()` need no change. Refresh `supabase/schema_snapshot.sql` after.
3. **Before activation: reconcile the phone with the server's records** (below). Do not seed v18 until that has shipped.
4. Seed rulebook version 18 (`python scripts/career_seed.py career`, `starts_on` = the seed day, today or yesterday; set it in
   career/rulebook.toml first) **with `set crew.quiet` in the same session** (`crew_push_add()` honours it): an old-rule record already
   made on the switch day is replaced by the engine's and would otherwise queue a second crew notification. The cutoff is that `starts_on`.
5. Check live: get_profile() for a few athletes (XP and four numbers unchanged for history; `records` present), and time one
   save_session for the athlete with the longest history (the local rehearsal measured 1.3 s → 2.1 s on PGlite; live is not measured).

### Must be reconciled before activation (step 3)

After the switch the server decides what a record is (the engine's rules), but the phone still has its own copy of the OLD rule:
`fillRecords()` files automatic entries into `<id>_1rm` (estimate-only, no performance records, isolation excluded); `noteNewBest()`,
`_hlCollect`, `collectWins()` and `hlBestSpec()` celebrate and make share cards from that list; `recordCount()` / `recordEvents()` (Phase 0)
count by the old rule when the profile is not fresh; the Personal records page labels entries by it; the finish card's New best band
comes from it. So, unreconciled, an athlete could see "New best" for a set the server does not count (or none for a performance record
the server pays). The finish card audit decides how the phone shows the server's `get_profile().records` for the session just finished
(the existing "counting until the server answers" pattern), what is shown offline, and what happens to the phone's own list (benchmarks
for Log a max stay). The finish-card discrepancies are listed above under "The finish card against the count".

### Dependencies

- stage164 needs stage163 (it calls career_record_events()); the engine reads `retest_beaten`, so career_derive() syncs it first.
- stage161/162 protect the ids Phase 1A writes; Phase 1A's app code works without them (older apps would strip ids until they ship).
- Rulebook v18 needs stage164 live first (else personal_best has no value.xp and pays 0 from the cutoff) and check_career.py's
  `personal_best` exemption (rule 16) committed.
