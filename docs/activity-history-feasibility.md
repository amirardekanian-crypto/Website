# Activity history by sport — feasibility and what was built

2026-12-17 · Amir and Codex's brief, worked in `Website-activity-history` (branch `activity-history`, from main `92e8f54c`). Written and tested locally; **released 2026-12-17** (stage173 applied, three read-only functions, no row written; pushed to main; `[no news]`). Synthetic data only; no live athlete data was read. Read the schema, `supabase/stage*.sql`,
`program.html` and `career/*.toml`.

## 1. Can we calculate it separately by activity? Yes, from the first day Court Log existed, with five honest limits

There is **one authoritative per-activity store**: `public.activity_log` (id, athlete, day, kind, minutes, effort, `steps_in`, `watch`). Its `minutes`
are what the athlete typed, so they are actual minutes, and its `kind` is one of the 13 in `activity_kinds()`. Everything else the app shows about
activities (`get_five_weeks().acts`, `FW.mvc.items`, the `activity_done` career facts) is derived from it or reads only a window of it, so the new
function reads the table directly and adds nothing to store.

| Source | Where | Minutes are | Earliest reliable | Verdict |
|---|---|---|---|---|
| **Self-logged activity** (tennis, padel, running, swimming, cycling, football, beach tennis, pickleball, squash, badminton, other) | `activity_log` | what the athlete typed, 5 to 600 per row | 2026-11-21 (stage116's build day; the exact live-apply day needs one read-only query, see §5) | **Reliable** per kind |
| **Match** | `activity_log`, kind `match` | typed | same | Reliable as *Match*; **never tennis or padel** (the row names no sport) |
| **Other** | `activity_log`, kind `other` | typed | same | Reliable as *Other* only; before stage121 (2026-11-22, one day) it also held swims and football, which cannot be told apart now |
| **Legacy gym** | `activity_log`, kind `gym` | typed | same | Reliable; off the picker since 2026-11-23; left out on a day with a plan session, as `move_items()` does |
| **Plan session** | `session_history` (not hidden) | the session timer, kept 1 to 720 | the athlete's first session | **Sessions: reliable. Minutes: partial** (no timer, no minutes) |
| **Library workout** | `library_sessions` | `minutes` = what they did, since stage156 (2026-12-08). Earlier rows only have `duration_min`, the workout's own length | first Library row | **Sessions: reliable. Minutes: only from 2026-12-08** |

### The five limits (all handled, none guessed)

1. **Retention is short for self-logged activity.** Court Log has existed since late November 2026, so any athlete has at most about four weeks of it. A week
   before an athlete's first record is "not tracked", never a zero, so averages and "last week" never count it, and the sheet says where its record starts.
   `get_five_weeks()` only carries the last 70 days and the stage169 items 12 weeks, which is why a new read-only function is needed (§4).
2. **A match has no sport.** A `match` row never counts as tennis or padel. If sport-specific totals matter, going forward the picker would need a sport on a
   match (§Phase 3). Nothing earlier can be reclassified without guessing.
3. **No minutes is not zero minutes.** A plan session with no timer and a pre-stage156 Library row are *sessions*. `move_items()` fills a missing plan
   duration with the athlete's median (right for Exercise minutes, wrong for "actual time"), so the history does not use it: it counts the session, leaves the
   minutes out, and says "N of M sessions have no minutes recorded".
4. **Edits and deletions rewrite history.** An edit keeps only the latest minutes (no audit row). A delete is a hard delete at any age (`delete_activity()`
   has no day limit; `edit_activity()` and `log_activity()` allow only today and 3 days back; a coach can change anything). So a lifetime can go down. The kind
   of a logged row can never be changed (delete and add again). A milestone already awarded keeps its XP (D20), so a delete after an award is not undone.
5. **Overlap cannot be detected, only duplicates.** There is no start time, so two sessions at the same hour cannot be told from two at different hours. A
   retried write is safe (`log_activity()` keys on the id; tested), a Library workout done twice in a day is one row (primary key athlete, workout, day), and
   a row can hold up to 600 minutes with 8 rows a day, so a day can exceed 24 hours when typed so. The history counts what was typed and does not clamp.

### Duplicates, overlap and double counting across sources

`activity_log`, `session_history` and `library_sessions` are separate stores, so a session is in one of them only: a Library run is a Library workout, a typed run is *Running*. History reads `activity_log` alone. The legacy gym rule above is the one place the app itself treats two sources as the same session, and the history follows it. Existing Career Mode `activity_done` facts are a mirror of `activity_log`, so they add no information.

## 2. What was built (Phase 2, revised after Codex's review, 2026-12-17)

**Scope: self-logged activities only.** Plan sessions and Library workouts are *not* in the History sheet or the function (rows 5 and 6 of the table above are findings about the data, kept for a later stage). The History link appears only on the rows of activities the athlete logged.

- **A small History link** in the row of each logged activity on the day's sheet (Your weeks → a day). Nothing new on Home or
  Progress; the Your weeks card, its tiles, Exercise and Total Movement are unchanged.
- **One sheet per activity** (`openActHistory()`), reusing the sheet frame, activity icons, kind colours, type scale and `mvs-*` rows: this week so far, last
  week to the same day, the average week of the last four completed weeks (shown only with four tracked weeks, else "After 4 full weeks (2 of 4)"), a 12-week
  chart (a week before tracking is a dotted line, a part-tracked week is hatched), the best completed week and calendar month with their exact dates, the
  total since tracking began and where it starts, and a folded *How this is counted*. **An entry from before Court Log (a coach's, an import) stays in its own kind's total and moves nobody's tracking start.** **A week or month that began before tracking started stays in the totals,
  this week and the chart with its real minutes, but is never an average, a best week or a best month.** A calendar month is shown as its first and last day,
  never a month name, because a Gregorian month is not one Shamsi month in Farsi. Presented as a record: no goal, no target, no up or down colour, no celebration, no XP.
- **‹ Back** returns to the day; the answer is kept for the visit and cleared when the day's items change; nothing loads until the tap.
- **English, casual تو Farsi, right to left, light and dark, 320 and 390 px.** Farsi is `scripts/i18n/fa/99-activity-history.json`, a draft for Codex.

## 3. Test results

| Check | Result |
|---|---|
| `scripts/activity-history/sql-check.mjs` (PGlite, the stage applies twice, 18 synthetic athletes, including realistic short histories since 21 Nov 2026 held to an independent brute-force model, a part-tracked first week and month, a heavy part-tracked week that must not be the best, an older exceptional entry that must not backdate any sport (a cross-sport test), an athlete whose only record is such an entry, a retried write, edit, delete, legacy gym, phone a day ahead, ties, empty, wrong athlete, plan and Library refused as series) | **64 / 64** |
| `scripts/headless/activity-history.js` (the link only on activities, the sheet from the SQL's own answers, Back, the visit's copy, coverage, exact record dates, part-tracked week, since-21-Nov and older-entry histories, match, empty, no stage173, no signal, 320 and 390 px, dark, Farsi with no English left) | **50 / 50** |
| `scripts/check_type_scale.py` | OK |
| Related core suites (`check.js progress sheets farsi look day home`): see the final report | |

## 4. Database requirements (nothing applied)

`supabase/stage173_activity_history.sql`, additive and safe to re-run, no md5 guard because it replaces no existing function:

- `activity_history_from()` (immutable, `2026-11-21`), `activity_history_rows(athlete, kind, today)` (internal, service role only) and
  `get_activity_history(athlete, kind, today, week_from)` (STABLE, security definer, athlete or coach only, `anon` refused).
- **No table, no trigger, no column, nothing for `BACKUP_TABLES`, the snapshot's tables or `coach_erase_person()`.** The schema snapshot needs the three
  functions added when it is applied. The stage number (173) is a placeholder: stage170 is the unmerged Within reach; renumber on merge if Steps or Exercise
  records take 171 or 172.
- Cost: three indexed reads of one athlete, on a tap, once a visit per activity. No AI call, no repeated query on a paint.
- A phone before the stage shows "History is not available yet." and a Try again; the link is the only thing that reaches it.

## 5. Read-only checks that would need Amir's go-ahead (not run)

Counts only, no athlete names: `select min(created_at), count(*) from activity_log` (the real first day and volume), `select kind, count(*) from activity_log
group by 1` (how much is `match` and `other`), `select count(*) filter (where duration_min is null), count(*) from session_history where hidden_at is null`
(how many plan sessions have no timer), `select count(*) filter (where minutes is null), count(*) from library_sessions` (Library rows without their own
minutes), and how many athletes have four full weeks of any activity (what the average would reach today).

## 6. Decisions to flag

1. **Plan and Library** are out of History for now (Codex). A later stage can add them as more series; their minutes are partial, see §1.
2. **A sport on a Match** (Tennis match, Padel match) would let sport totals include matches from then on. Not built; see the Phase 3 report.
3. **Week definition**: the weeks are 7 days from this week's first day on the card (the plan week), so the numbers match Your weeks; they are not calendar weeks.
