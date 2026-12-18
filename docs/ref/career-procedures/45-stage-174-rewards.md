# Stage 174: the approved rewards and the legacy transition (2026-12-18, released the same day, rulebook version 19)

Amir and Codex, the combined achievements handoff of 2026-12-17 (option A: one-off milestones only). Files: `supabase/stage174_rewards.sql`, its way back
`scripts/career/rollback_stage174.sql`, `career/rulebook.toml` (version 19), `career/achievements.toml` (the version 19 block), the app (`assets/js/emblems.js`,
`program.html`, `scripts/i18n/fa/99-zz-rewards.json`). Checks: `node scripts/career/rehearse_rewards.mjs` (PGlite, 71) and `node scripts/headless/rewards.js` (28).

## What it pays, and when

| Reward | Reads | XP |
|---|---|---|
| Steady Steps (20 goal days in a calendar month) | `habit_done` steps, `month_days` | 150 |
| 100 and 365 Days of Steps (goal days in all) | `daysHit:steps` | 300, 750 |
| 2.5, 5 and 10 Million Steps | `total:steps` (recorded steps from the switch-over, stage169) | 1,250, 1,500, 2,000 |
| First 150; 4, 12 and 26 Weeks at 150 | `exercise_week` (first, total) | 100; 200, 400, 750 |
| Twice the Target (a 300 week), 500 Club | `exercise_week`, `week_best` | 200, 300 |
| First Balanced Week; 4 and 12 Balanced Weeks | `balanced_week` (first, total) | 50; 150, 300 |
| Hours of each sport (10 sports), 5 to 1,000 h | `activity_done`, `kind_sum` | 50, 150, 250, 400, 600, 1,000, 2,000 |
| A day with 30 actual minutes in Court Log | the fact `activity_day` | 25, five per training week (`limit_per = "plan_week"`) |

**Retired forward only, from the boundary day B:** the 300 Move-minute week pays 0 (`[fact.move_week] xp = 0` in version 19; a week is priced by its first day, so the
first week that starts on or after B is the first without it, and a week that started before B keeps its 150 even when it reaches 300 after B). The eight Full Week
badges (Full Week, 4 · 12 · 26 Full Weeks, 2 · 4 · 8 in a Row, Full Moving Month) and the combined 10, 25 and 100 Hours carry `closes_on = B`: never won for anything
reached on or after B, every one already won stays (and says `closed` in `get_achievements()`). Whole Week, Ten-Hour Month, Match Day, Cross-Court and the weeks on
court are unchanged. **The crew's Over the line moment retires with the reward**: `get_bell()` draws a `move_week` fact only when the rulebook in force on its
day priced it, so every moment before B stays and none comes after.

**A week belongs to its first day**, for all three: a week that starts before B and reaches 300 after it pays its 150, wins the Full Week badge it completes
(paid), and is an Over the line moment; a week that starts on or after B pays 0, completes no closed badge and is no moment. Proved in the rehearsal
(`zz_cross`, `zz_cross2`, `zz_move`). The Move minutes are still worked out and shown (Your weeks, the Bell's Over the line).

**B is the seed day.** `career_seed()` takes a new version only with `starts_on` = today (D20), and every `paid_from` and `closes_on` of version 19 is the same day,
so the new rewards, the retirement and the closed badges all turn at once and nothing pays twice for the same week: a week that started before B pays its 150 and
its Exercise and Balanced Week milestones come silently (0 XP), a week that starts on or after B pays the new ones and not the 150. The release (Amir: go live today) made B 2026-12-18.

## The facts (stage174)

- `exercise_week`: a plan week (`five_week_windows()`, from `exercise_records_from()`, 2026-11-24) whose Exercise minutes (`movement_day().exercise`) reach
  `movement_goal()` (150). `xw|<first day>`, dated the first day, `{ mins }`.
- `balanced_week`: the same week with the Steps goal on `goal_days` (5) days: a `habit_done` steps value at the global target (the day's own goal scaled to it,
  exercise credit included). `bw|<first day>`, `{ mins, days }`.
- `activity_day`: 30 actual minutes of Court Log in a day, every kind at 3 MET or more except gym; programme and Library sessions never count (they pay for
  themselves). `ad|<day>`, `{ mins }`. Capped at five per TRAINING week: `career_facts_paid()` learns `limit_per = "plan_week"`, the athlete's plan week
  (`career_weeks()`), a day between cycles in a 7-day block on the weekday of the cycle before, the ISO week only with no cycle at all.
- **Every Court Log row counts.** A double submission is stopped where it starts: `log_activity()` takes a row's id once, and the app keeps a failed save's
  id on the phone (`actPendSet()`) so an identical retry reuses it; a save that worked forgets it. Two genuinely separate sessions, identical or not, logged
  however close together, are two rows and both count. (An earlier draft dropped identical rows within two minutes; Codex, 2026-12-18: no.)
- Written by `career_reward_sync()`, which `career_move_safe()` calls after the Move minutes, in its own exception block: a save never fails because of it. An open
  week follows its minutes; a week over for `career_settled_before()` (4 days) is settled and never rewritten. `career_reward_backfill()` writes the complete plan
  weeks of the history (`career_weeks()`, from 2026-11-24) once, at release.
- New tests: `kind_sum` (minutes of the kinds named, a duplicate row left out; key `ksum:`) and `week_best` (the best `value.<field>` of a week fact; key `wbest:`).
  `closes_on` is read in `career_achievement_eval()`. `get_achievements()` leaves out an unwon closed entry and an unwon sport never played. `get_profile()`'s
  `rules.prices` carries `activity_day`.

## To apply (on Amir's word only)

0. A **fresh, verified full backup** (the dashboard backup, contents checked: every table, its row count). No backup, no stage (`docs/rules/server-and-data.md`).
1. Replace `"2026-12-21"` with the seed day in both toml files; `python scripts/check_career.py`; `node scripts/career/rehearse_rewards.mjs` once more.
2. Apply `supabase/stage174_rewards.sql` (one transaction; it raises and changes nothing if a function is not the text it expects).
3. Seed version 19: `python scripts/career_seed.py --dry-run` first (read the answer), then the real statement.
4. `select public.career_reward_backfill(null);` (writes the history's weeks and days).
5. `career_rewards_batch(o, 5, 'silent')` from 0 until it answers `n = 0`: every reward already reached is won at 0 XP (D21).
6. Check: `career_compare()` ok; every athlete's career XP before step 2 equals after step 5; the award count only grew; `get_achievements()` for one athlete as the
   coach; regenerate `supabase/schema_snapshot.sql`; the restore rehearsal.
7. The app: merge, CACHE and `i18n-fa ?v=`, push.

The way back: `scripts/career/rollback_stage174.sql` gives every patched function its text from before; seed a version without `[fact.exercise_week]` and
`[fact.activity_day]` first if the facts must stop. Facts and awards already written stay (GAME-1).

## Progress → Results (Amir, 2026-12-18, the same local work)

The Level card keeps its photo and medal and says the XP still to go under its bar; the medal's details add how levels work (Amir's Farsi). Milestones is
**Next badges** («نشان‌های بعدی») with four indicators for everyone: Consecutive completed weeks, Sessions with Amir, Personal records, and **Active Weeks**
(the 150 Exercise-minute weeks, read from First 150 and 4, 12 and 26 Weeks at 150 in `get_achievements()`), in Comebacks' place. Comebacks and the Balanced
Week stay in Achievements. Each indicator opens its own badge's sheet (`scoreDoor()`). Nothing is counted a new way. Check: `scripts/headless/rewards.js`.

## The release as run (2026-12-18; Amir: "go live today")

1. Backup `aa-backup-2026-12-18.json` (14:55 UTC, Amir's, from the dashboard): `complete: true`, nothing unread, its own row counts equal its rows, and all 67
   tables equal the live counts (18,393 rows). Before: rulebook 18, 934 awards (md5 `6d6953ca…`), every athlete's XP recorded; `career_compare()` was already
   `false` before anything changed.
2. The eleven functions stage174 patches were byte-identical to the snapshot the rehearsal and its rollback were proven on (md5 `95ae4f3f…` both sides).
3. stage174 applied in one transaction. Rulebook 19 seeded at 15:05 UTC, built on the server from the live version 18 rows plus the diff and seeded only after
   its rules and catalogue hashes equalled the local payload (`92edf7b8…`, `d0386a35…`); the one catalogue row live had differently was `message.honour_improved`,
   whose newer wording (cc2d5a3f) had never been seeded. `career_reward_backfill(null)`: 56 athletes, 29 Exercise weeks, 1 Balanced Week, 47 activity days.
   The silent batch: 47 athletes, every line ok.
4. After: the 934 earlier award rows byte-identical; 30 new-reward unlocks, all 0 XP. Three athletes' XP moved, none by the release: an activity day on the
   boundary day itself (+25, the new rule), and two older achievements earned on 15 and 17 December that the batch minted (+300, +100 and a Library session).
5. Schema snapshot regenerated from the live catalogue (86 tables, 491 functions; only stage174's functions differ).
