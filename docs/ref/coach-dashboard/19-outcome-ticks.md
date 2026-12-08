## 19. The cycle's outcomes, judged (stage153, 2026-12-08)

S4 of the redesign review (`Content/redesign/02-build-rules.md` §9, group C): a cycle's outcomes had no tick, so a finished cycle could not
say "3 of 4 reached". Amir approved the review's items as proposed on 2026-12-08.

**Where.** The athlete page, The work, the **Outcomes** card under *The cycle, day by day* (`outcomesCardC()`). The current cycle's outcomes
are listed in the programme's order, each with **Reached** and **Not reached**; the picked one is filled (green reached, red not reached),
and a second tap on it takes the tick back. The verdict above the list says "N of M reached", or "Not judged yet" before the first tick.
Every earlier cycle that has outcomes is one fold under it, newest first ("Cycle 4: Steel Pillars · 2 of 5 reached"); the one just before
opens by itself while any of its outcomes is unjudged, because a cycle is judged at its end, often after the next one is published. A
future cycle is never shown. A programme whose current cycle has no outcomes draws no card.

**What is stored.** One row per athlete, cycle and outcome in `public.outcome_hits` (cycle = its place in `cycles`, the index
`currentCycleIndex` counts; outcome = its place in that cycle's `message.outcomes`), with `hit` true or false and the outcome's English words
as they were when it was judged. No row is "not judged yet". **A tick never touches the programme** (PRC-1, PRC-2): the words stay where
/program-engage wrote them. If the words at that place change later (a correction, a new roadmap), the old tick no longer counts and the
outcome reads as not judged, so a tick is never drawn against words it was not given.

**The calls.** `coach_outcomes(id)` reads, `coach_outcome_hit(id, cycle, idx, hit)` writes (`hit` null takes the tick back; the server
refuses an athlete with no programme, a future cycle and an outcome the programme does not have, and keeps the programme's words, never the
page's). Both answer through `outcomes_of(id)`, the one reader the athlete's own `get_my_outcomes()` uses too, so the coach and the athlete
can never count differently. Read once per athlete per store (`outcomesC()`, `S.stamp`), like the steps target. A server without stage153,
and the demo, draw no card and raise nothing.

**Backup and erasure.** `outcome_hits` is in `BACKUP_TABLES`, the snapshot and `coach_erase_person()`'s list (stage153, the same day).

Scenario: `outcome-ticks` in `scripts/headless/coach/run.js` (the stub emulates the three calls from `supabase/stage153_outcome_hits.sql`).
The athlete app's half (the road card's "3 of 4 reached") is redesign stage 4.
