# Steps records, comparisons and progress since starting coaching — findings

2026-12-17 · Amir and Codex · branch `steps-records` (worktree `Website-steps-records`, cut from main at 92e8f54c) · **local only: nothing applied, merged, pushed or announced** · `[no news]`

Synthetic data throughout. No live athlete data was read. The one live-data check the work would still benefit from is listed under *Open items* and needs separate authorisation.

---

## Revision 3 (Codex's last corrections, 2026-12-17)

* The motivation line is short: «۲٬۱۳۳ قدم بیشتر از میانگین ۲۸ روزت» ("2,133 more than your 28-day average").
* **Best day (record and Share) needs 14 completed days with a number**; before that the row says "Needs 14 days with steps" and there is nothing to share.
* **Through yesterday vs including today** is said: "Days with steps, through yesterday", a note that averages and comparisons use full days up to yesterday while the best day and totals include today so far, and "Includes today so far" under the total when today has a number.
* **A month record gives its exact dates**, a year on each (English "1 Nov 2026 – 30 Nov 2026"; Farsi its exact Shamsi days, «۱۰ آبان ۱۴۰۵ – ۹ آذر ۱۴۰۵»), instead of a month name that in Shamsi only mostly fits.
* **Five-digit figures fit at 320 px** in English and Farsi (the since-card's big numbers step down to the title size under 360 px); a screen test measures every element against the sheet's edge.
* Engine 79/79, stage172 27/27, screens 116/116.

---

## Revision 2 (Codex's review, 2026-12-17) — what changed

* **The main Steps sheet is the original again**: logging, chart, run, 7-day summary and shortcuts, plus at most **one quiet line** after the goal (plain text, no box) and the door *Records and progress*. The comparison card is gone from it; today / yesterday, the 28 days and this week / month so far now sit at the top of the records sheet.
* **No automatic record popup, no marks, no first-run init.** The record line is only text. Sharing stays (the Share button on a record). `recordMoment`, the pop and the `steps:*` marks in `hl_seen` were removed.
* **Weekly records need 7 of 7 days recorded** (best training week and best 7 days in a row). Partial coverage (4 of 7, 14 of 28, 15 of 30, half a month-to-date) is for **trends and comparisons only**, and every such row now says "N of M days recorded". Explicit zeros, non-overlapping 28-day periods and the 14-day minimum are unchanged. Best month stays at 70% of its days and shows its count.
* **The 60,000 exclusion is gone.** Every typed number counts. A best day above 30,000 (what one day can hold in the app today) is kept and flagged "Worth checking".
* **Goal days no longer assume a historical goal.** `get_steps_history()` now returns `gfrom`, the first day the *global* goal is verified as today's number (the start of the earliest rulebook version after the last one with a different Steps target, `career_rules`). Goal days, runs and totals count only from `gfrom` and say "Counted from <date>"; without a verified day they are "Not available yet". Personal goals were already rows of the athlete's own. This replaces open item 7 below: the assumption is now proven by the server per athlete, with no live query by me.
* **Names say what a number is** (Codex's words): "Best daily average over 7 days in a row", "…in a training week", "…in a month", "Days you reached your goal", "Total steps recorded", "Since your first recorded session" (the coaching start is a proxy, so the card no longer calls it coaching).
* **Farsi** uses «از اولین جلسهٔ ثبت‌شده», «روزهایی که به هدفت رسیدی», «تقریباً بدون تغییر», «بهترین میانگین روزانه در ۷ روز پشت‌سرهم». Share captions are rewritten as separate natural sentences (an average says it is an average). Signs and percents: each change is two left-to-right isolates, `−۱۵۰` and `(−۲٪)`, checked by the screen test.

---

## 1. Phase 1 — what the history can and cannot say

### Where the numbers live

| Fact | Where | What that means |
|---|---|---|
| Recorded daily steps | `athlete_progress.data['<id>_hab_log']`, `day → { steps }` (one JSON blob per athlete) | The **typed device count**, never changed by a credit (credits are added on read by `hab_log_credited()` and by the phone's `habViewOf()`). Never pruned: no code in the app or SQL trims it. The phone holds the whole thing (merged from the cloud), so volume records need **no query**. |
| Daily goal | `steps_targets(athlete_id, from_day, steps, source)` (stage125) read by `steps_target_on()` | Append-only per day: a new number starts the day it is set and never rewrites an earlier day (D20). Before an athlete's first row the day uses the global target (10,000 in the rules snapshot). |
| "Was the goal reached that day" | `hab_log_credited(athlete, log)` → scored steps ≥ global target | The one place that already scores a day with every rule in force *on that day*: the athlete's own goal, the Court Log credit (from 2026-11-22; capped at 70% of the goal before 2026-11-24, 100% after) and, from the switch-over (2026-12-17), outside steps + the exercise credit capped at 50% of the goal. |
| Training weeks | `career_weeks(athlete)` (the weeks `week_held` is built on) | Every 7-day week of every cycle on the roadmap (`programs.data.cycles`). There are none before the first cycle or between cycles. |
| Coaching start | **no field** | Proxy: the first finished programme session (`career_facts`, `session_finished` / `session_finished_early`, not voided). `get_profile().since` is not used: it includes free habit days. |

### The traps that were found (and what the code does about each)

1. **Missing is not zero.** A day with no `steps` number is simply absent from the blob; the `−` button can write a real `0`, and nothing can delete a day. Missing days are never averaged in or counted as 0; a typed 0 is a number, as the existing 7-day average already treats it. A day with *only* an exercise credit has no recorded number and still has a goal-day verdict.
2. **The merge keeps the larger number.** `mergeStoredValue()` unions the log by day, larger value per habit, so a typo corrected *down* on one phone can come back from another. Entry is capped at 3× the target (30,000), but older entries are not. Nothing is dropped: a best day above 30,000 (the entry limit now) is kept and flagged "Worth checking".
3. **No history, no backups.** The blob is last-write; there is no per-entry timestamp or version table. A correction or deletion simply changes the record on the next read; a record can therefore go *down*.
4. **The phone cannot judge old credit days.** It reads the Court Log for five weeks only. A day's goal verdict over a long history therefore has to come from the server, which is why there is one new read function (§3). Without it, goal-day records are **left out** — never worked out from the typed number alone, never shown as 0.
5. **A later edit re-scores its day.** Editing or deleting an activity (stage168) re-scores the day, so a past *goal day* can change. Confirmed awards, XP and the facts behind them do not (D20/D21); the records sheet shows the verdict as the scorers read it today, which is what the achievements read too.
6. **Two different "lifetime steps".** The achievements' step totals add the *scored* value before the switch-over (credit and goal scaling included) and the recorded value after it. The records sheet adds **recorded** steps only, and says so ("Steps recorded in all"). They differ by design (§4, decision 4); nothing in the achievements was touched.
7. **Training weeks are not everywhere.** Best training week exists only for finished cycle weeks (all 7 days with steps).
8. **Coaching start is a proxy.** An athlete may have logged steps long before coaching (AA Proof keys continue) or long after it. The comparison names which baseline it used.

### Earliest reliable date, per metric

| Metric | Earliest reliable day | Needs | Built |
|---|---|---|---|
| Recorded steps per day, lifetime recorded steps | the first day with a typed number | nothing from the server | yes — the answer prints that day and "N of M days" |
| Best day | same | — | yes (a baseline, not a record, until 14 days have a number) |
| Best 7 days in a row, last 7 / 28 days, trends | same | 7 consecutive days for records; half a block (4 of 7, 14 of 28, 15 of 30) for trends only | yes |
| Best calendar month | same, finished months only | 70% of the month's days recorded | yes |
| Best training week | first finished cycle week | server (`career_weeks`) · 7 of 7 days | yes, with the server answer |
| Goal days, longest streak, most goal days in a month | `gfrom`: the first day the goal is verified | server (`get_steps_history`) | yes, with the server answer; otherwise left out |
| First 28 days of coaching vs latest 28 completed | coaching start (proxy), else the earliest 28 days that hold ≥14 numbers | ≥14 numbers each side, no overlap (≥56 days since the start) | yes, three honest states below |
| Month-to-date / week-to-date | the same elapsed days of the month / training week before | ≥2 days, half of them recorded each side, equal length | yes |

The since-coaching card says which case it is: **coaching start** (first 28 days of coaching), **earliest reliable** (with the reason: the start date could not be read, steps logging began after coaching began, or the first 28 days hold too few numbers), **not yet** (the two 28-day periods would overlap; it says the day it opens), or **not enough** (fewer than 14 numbers in a period). A percentage is shown only when the earlier average is at least 1,000; under 50 steps or 1% is "About the same".

---

## 2. What was built

| Area | What | Where |
|---|---|---|
| Arithmetic (pure, no screen) | `compute()`, `motivation()` | `assets/js/steps-records.js` (new; `window.AASteps`) |
| Steps sheet | **One message after the goal** (record · level with best · close to best · a big day · above your usual · streak milestone; none when nothing is worth saying); a **comparison card** (today so far, yesterday, 28-day average against the 28 before, this week / month so far against the same elapsed days, best day); the door **Records and progress**. The 7-day chart, streak run, logging well, activity-credit line, completion and all shortcuts are unchanged. | `program.html` (`stepsMotivationHtml`, `stepsCompareHtml`, `habSheetHtml`) |
| Records sheet | Coverage (first day, days with a number), eight records with dates, progress towards beating each (a bar), Share on each; progress since starting coaching; trends (7 days / 4 weeks / 3 months) | `program.html` (`openStepsRecords`, `stepsRecordsHtml`, `stepsSinceHtml`, `stepsTrendsHtml`) |
| Sharing | The existing Highlight Reel **Share** gets a Steps card (en + fa), from the Share button on a record. No popup, no marks, no XP, no award, no database write. | `program.html` (`srShare`), `assets/js/sharecard.js` (`TPL.steps`) |
| Server read | `get_steps_history(athlete)` — read only, reuses `hab_log_credited()`, `steps_target_on()`, `career_weeks()` | `supabase/stage172_steps_history.sql` (**not applied**) |
| Farsi | casual تو, **draft for Codex's review** | `scripts/i18n/fa/99-steps-records.json` → `i18n-fa.js ?v=159` |
| Shell | `sw.js` CACHE `aap-v496`, precache `steps-records.js?v=1` | `sw.js`, `program.html` |

Reused: `habFacts()`, `habRunNow()`, `weekWindow()`, `mvcSheet()`, the `.mvs-*` sheet styles, the `hbs-*` Steps sheet, `openShareSheet()` / `ShareCard`, `_hl_seen`, `stepsTargetOn()`, `fmtCeilDate()`. No AI call, no new table, no new key in the synced blob (the server answer is cached under `<id>_stepshist` and excluded from `_snapshot()`).

### Scoring integrity

* **Volume** (averages, trends, best day/week/month/7 days, lifetime, since-coaching) = typed steps. No virtual credit, no goal scaling.
* **Goal days and streaks** = the server's per-day verdict (that day's own goal, the credit as it counted that day). On the days the phone can still change (the last four), the phone's own engine (`isDone`) wins over the server's older answer.
* **No XP anywhere in this work.** Past awards, XP, streaks, records and confirmed totals are untouched (no write to any table, no change to any scorer).

---

## 3. Database requirements

One function, **no table, no column, no policy**: `public.get_steps_history(p_athlete_id text) → jsonb`, `security definer`, same access check as `get_steps_targets()` (the athlete themself or the coach), `grant execute … to authenticated, service_role`.

```
{ v:1, g:10000, from:"2026-12-17", coach:"2026-10-06"|null,
  weeks:[["2026-11-02","2026-11-08"],…],            finished full cycle weeks
  days:[["2026-12-01", recorded|null, scored|null, that day's goal],…] }
```

* **Cost.** One call when the Steps sheet or the records open, kept ten minutes, the phone's copy used meanwhile. About 34 bytes a day (a year ≈ 12 KB). It runs `hab_log_credited()` once, which the server already runs on every save.
* **Not in `BACKUP_TABLES`, the snapshot or `coach_erase_person()`**: it holds nothing of its own. The schema snapshot needs the function when the stage is applied.
* **Rollback**: `drop function public.get_steps_history(text);` — the app then shows volume records only and says goal-day records are "Not available yet". Nothing else changes.
* **Rehearsal**: `scripts/steps-records/sql-check.mjs` on PGlite over the schema snapshot + stage169: applies twice, adds no table, `gfrom` from a rulebook history (none → null; 8,000 then 10,000 → the day 10,000 began), 27/27.
* **Stage number 172 is provisional** (170 is Within reach; the exercise-records work may claim another).
* **Order when released**: checked backup (rule in `docs/rules/server-and-data.md`) → apply stage172 → app commit. The app works without the stage.

---

## 4. Decisions for Amir and Codex

1. **Best training week = the server's cycle weeks** (`career_weeks`), five of seven days recorded. Weeks outside the roadmap do not exist. *Recommend keep.* Alternative: Monday–Sunday weeks everywhere; easier to explain, but not "training".
2. **Coaching start = first finished programme session.** The roadmap's first `startDate` is not used (archived cycles can drop out of `cycles`). *Recommend keep;* the card already names the baseline when it falls back.
3. **A typed 0 counts as a 0** in averages (as the existing 7-day average does). It cannot be told from a mis-tap on `−`. *Recommend keep.*
4. **Two lifetime step totals** will exist (achievements: scored before the switch-over; here: recorded). *Recommend keep and label* (done: "Steps recorded in all"). Making the achievements recorded-only is a reward decision and is out of scope.
5. **Thresholds**: 14 numbers before a record or an average is said (baseline otherwise); 28-day windows need 14 numbers each and must not overlap; weekly records need 7 of 7 days; 4 / 14 / 15 numbers for 7-day / 28-day / 30-day trend blocks; no exclusion of high days (flag above 30,000). *Recommend keep.*
6. **No popups.** A new best day is one quiet line on the Steps sheet and a Share button in the records. *(Codex, done.)*
7. **Historical goals are not assumed.** `gfrom` is proven by the server from the rulebook history; before it no goal day is counted. *(Codex, done; no live query needed.)*

---

## 5. Tests (all local, synthetic)

| Check | Result |
|---|---|
| `node scripts/steps-records/test.js` (the arithmetic: short and long histories, missing vs 0, target changes, month/week boundaries and Feb, ties, edits and deletions, overlap and zero-base rules, coaching start known / unknown / late / thin, the message ladder, the record moment) | **77/77** |
| `scripts/steps-records/sql-check.mjs` (PGlite: stage applies twice, read only, recorded vs scored, own goal per day, credit-only day, weeks, coach, access) | **27/27** |
| `node scripts/headless/steps-records.js` (the screens, 320/390 × light/dark × English/Farsi, a server without stage172, no popup, no sideways scroll, button heights, no English left on the Farsi sheets, Persian digits, signs and percents in Farsi, share captions) | **100/100** |
| `scripts/check_twins.js` | all 74,025 agree |
| `check_sw_cache.py` | cache aap-v496 |
| Area suites `progress`, `home`, `farsi`, `sheets` (18 suites: smoke, progress-road, why-quick-scan, cycle-goals, five-weeks, body-weight, records-identity, cabinet, trophy-room, movement, steps-records, habits-list, week-notes, farsi-words, sheets-notices, history-door …) | all pass **except** `records-weight` (141 pass, 6 fail) and `home-progress` (135 pass, 1 fail), which fail **identically on untouched main** (both are about personal records; cause not investigated here, not touched by this work) |

Screenshots (16 + 3 montages): `docs/steps-records-shots/` — `steps-sheet-*` and `steps-records-*`, 320 and 390 px × light/dark × en/fa (not committed; `_montage-*.png` are the review sheets).

---

## 6. Not done, and what to watch

* **Merge**: `program.html`, `sw.js` (CACHE, precache), `i18n-fa.js`, `scripts/headless/suites.json` and `scripts/headless/stub.js` are also touched by the other worktrees (exercise records, Within reach, achievements). The change in `program.html` is two contiguous blocks plus five one-line hooks, so conflicts should be mechanical; rebuild `i18n-fa.js` after merging and bump `?v=` / CACHE once.
* **Exercise personal records** share nothing with this work (no code in common).
* **Not run live**: no athlete data, no live function, no deployment.

### Open items needing authorisation or a decision

* Codex: Farsi re-review of `99-steps-records.json` (now with your wording) and the rewritten share captions in `sharecard.js` (`stepsWords`, `stepsLine`, `capSteps`).
* Amir: decisions 1–5 above (6 and 7 are settled by Codex's review).
