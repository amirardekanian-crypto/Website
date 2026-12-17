# Sport-specific milestones for tennis and padel — feasibility report (Phase 3)

2026-12-17 · **A report only.** No achievement, XP rule, price, threshold or Career Mode file was changed. Kept apart from the 15 approved Steps, Exercise and
Balanced Week achievements. Read: `career/achievements.toml` (155 achievements), `career/CAREER_MODE.md` rules D20 and D21, the Court Log SQL (stage116, 121,
126, 130, 168, 169), `get_five_weeks()` and the new history function (`docs/activity-history-feasibility.md`).

## 1. What exists today

**Court Log awards** (all read `activity_done`, a server-side mirror of `activity_log`; `paid_from` 2026-11-25; added in rulebook version 15):

| Award | Rule | XP |
|---|---|---|
| 10 Hours / 25 Hours / 100 Hours | sum of `mins`, **every kind together** (running, swimming, gym, other included) | 150 / 400 / 1,000 |
| Match Day | the first `match` row | 50 |
| Cross-Court | 3 different kinds in one cycle | 100 |
| 4 / 8 / 12 Weeks on Court | any activity, weeks in a row | 200 / 400 / 600 |
| Ten-Hour Month | 10 hours in one calendar month, any kind | 250 |
| Whole Week | a plan week where plan, Court Log, and walking or the Library each add 30 Move minutes | 150 |

Three things in that list matter for what follows:

1. **"Court hours" are not court hours.** They count all 13 kinds, so a runner and a tennis player climb the same ladder. The name and the rule disagree.
2. **Library and programme are separate readers.** Library awards count sessions (first, 5, 4 in a month, 3 and 6 weeks running); programme awards count finished
   sessions and dates. None reads minutes. The Library fact carries `duration_min`, the *workout's own length*, not what the athlete did, so Library hours
   cannot be a fair award input without a change (real minutes exist only from 2026-12-08, stage156). Programme timer minutes are partial (no timer, no minutes).
3. **The minutes already pay many times.** One logged tennis hour feeds Move minutes (Full Week and the other Full Weeks awards), Whole Week, the Steps credit,
   Exercise minutes (and its approved one-off milestones), the combined hour ladder, weeks on court and the ten-hour month. A sport
   ladder would be the next reader of the same minutes.

## 2. What the data supports for "tennis hours" and "padel hours"

| Need | Supported? | Why |
|---|---|---|
| Tennis minutes, padel minutes, separately | **Yes** | `activity_log.kind` is explicit and the minutes are typed; this is what the History sheet already shows per sport |
| Beach tennis, pickleball, squash, badminton | Yes, each | explicit kinds |
| Matches | **No** | `match` names no sport. Counting it as tennis or padel would be a guess, which the brief rules out |
| Other independently logged activity (run, swim, cycling, football, other) | Yes, per kind | explicit kinds; `other` is a catch-all, and before 2026-11-22 it also held swims and football |
| History before today | **No** | Court Log began 2026-11-21. A player of ten years has four weeks on record, so "lifetime hours" means "since Court Log" |
| Library or programme hours as sport time | **No** | drills and strength are training, not play; minutes are partial or the workout's length |
| Plausibility | **Weak** | a row holds 5 to 600 minutes, 8 a day, so a day can hold 80 hours; only the athlete's own typing stands behind it (this is why Court Log pays no XP by itself) |

## 3. Overlaps and double rewards

| Case | Problem | Options |
|---|---|---|
| A tennis-only player reaches 100 tennis hours and 100 combined hours **in the same hour** | the same minutes pay 1,000 XP twice | **A.** sport badges carry no XP (recognition only). **B.** pay only the difference over what the combined ladder already paid at that point. **C.** raise the sport thresholds above the combined ones (25 / 100 / 250 against 10 / 25 / 100) so they rarely coincide. |
| Whole Week, Full Weeks, Exercise milestones, Steps credit all read the same activity | already stacked; a ninth reader makes tennis the best paid minute in the app | recommendation A keeps the economy where it is |
| Walkers versus court players (Amir's round-15 point: *"those who walk get more xp compared to those who play tennis"*) | the combined ladder was the answer; a sport ladder on top tips it the other way | A, or B with a cap |
| A hard delete after an award | the minutes vanish, the award stays (D20) | accept; never revoke |
| Editing the minutes up inside the 3-day window | easy to inflate | a per-day counting cap (for example 4 hours) in the milestone rule, never in the History sheet |
| Matches (no sport) | a match player's hours are invisible to a tennis ladder | see section 5 |

## 4. Historical and fairness limits

- **Forward only (D20) and silent when already complete (D21).** Anything a ladder would already have counted unlocks silently at 0 XP; nobody moves on the day.
- **Every athlete starts together.** Because Court Log is weeks old, thresholds set now are fair: nobody has years banked, so no backfill, no "starting hours" a
  person types in (that would be inflation with no evidence behind it).
- **Reachability** (hours a week against time to reach): 2 h/week: 25 h in 13 weeks, 100 h in 50, 250 h in 125. 4 h/week: 6, 25 and 63 weeks. A ladder of
  10 / 25 / 50 / 100 / 250 is reachable for a regular player inside a year and a half, and "250" is an aspiration, not a chore.
- **Fairness across sports:** an hour of padel, an hour of tennis and an hour of swimming are not the same load, and Exercise minutes already weight them. A
  milestone in *hours* is a milestone in time spent, so it must not be paid like a performance feat.

## 5. Options for review (nothing is approved)

**Recommended first step: recognition, not reward.**

1. **Tennis hours and Padel hours**, two ladders, **10 / 25 / 50 / 100 / 250 hours**, explicit kinds only, **0 XP** (a badge and a share caption), counted with a
   daily cap, forward only, silent when already complete. No double payment, no change to the combined ladder, nothing for a match yet.
2. **Beyond the court**: one ladder for every non-racket kind together (run, swim, cycling, football, other), same tiers, so independently logged activity has
   fair recognition without 11 more ladders. Optionally, a per-kind "first 10 hours" badge.
3. **Matches**: either a **Matches played** count ladder (1 is Match Day today; then 10 / 25 / 50), or, to let matches add to a sport, **a sport on a match going
   forward** (a nullable `sport` on `activity_log`, a picker change, the new column in the snapshot and the backup list). Never infer a sport from the athlete.
4. **Leave the combined 10 / 25 / 100 as they are** and only fix the wording in a later pass (it says court; it counts everything). Earned awards, dates and XP
   stay as they are.
5. **XP later, if Amir wants it**: option B (pay only the difference over the combined ladder) with a daily cap is the least generous way to pay a sport
   ladder without paying a minute twice.

## 6. What would be needed to build it

An achievement entry per ladder in `career/achievements.toml` (a new rulebook version, `paid_from` = the day after the seed, D21), a new test kind that reads
`activity_done` by `kind` with a daily cap (the existing `sum` test reads every kind and no cap), stage-style SQL for it with the md5 guards and rehearsal, share
captions in English and Farsi, and the cabinet's art. The History function from this task is **not** an input: awards read facts, as the rulebook requires, so a
sport ladder would read `activity_done` and never the history sheet. Nothing here is started.

## 7. Questions for Amir

1. Recognition only (0 XP) for the first sport ladders, or XP with the difference rule?
2. Are matches counted by a sport added to the match from now on, or kept as their own count?
3. Should the combined "Hours" awards be renamed (Activity hours) in a separate change?
4. A daily cap on what counts toward milestones, and if so how many hours?
