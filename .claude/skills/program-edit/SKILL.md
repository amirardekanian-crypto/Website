---
name: program-edit
description: Review and edit an athlete's live programme — apply Amir's coaching principles before touching any sets/reps. Use when Amir asks to review, change, or fix a programme that is already on the server, including a mid-cycle adjustment. A new cycle is /program-design and /program-assemble, not this.
---

> Programmes and coaching logs live on the server (`public.programs`, `public.coaching_logs`;
> CLAUDE.md → *THE BIG ONE*). **Once Amir approves an edit, write it to `public.programs` yourself
> through the Supabase MCP and report it live** (Amir, 2026-09-07: *"go live, we dont use json files
> anymore, upload to the servers"*): never hand him a publish step. His inline dashboard editor may
> have changed the row since you read it, which is why Step 0b.3 checks it first. A **new cycle**
> ships via /program-assemble Step 7; a change **inside the live cycle** ships via **Step 0b**.


# Program Edit — AA Performance

Review a program JSON against Amir's coaching principles, flag issues, then apply agreed changes.

## Step 0 — Read principles, then the file

1. Read the **rule index** at the top of **`.claude/COACHING-PRINCIPLES.md`** first: it is the single source of truth for naming, exercise selection, structure, dosing, etc. (the line is the rule). Open a rule's story, by searching its ID, only when its line is not enough for the edit in hand; the rest of the file (about 90 KB of stories) and `COACHING-PRINCIPLES-HISTORY.md` are not needed for an edit. The rules below are the *editing audit checklist* (the lens for reviewing an existing program); where a rule here overlaps the index, **the index wins**, and a finding cites the rule's ID. A correction still changes only what Amir named (PRC-2). The Court Log (an athlete's logged tennis, padel and runs: `activity_log`, cycle-report's Q5) is information for him, never a reason of yours to change a load or a day (REC-7).
2. Read the programme from the server (`select data from programs where athlete_id = '<athlete_id>';`). Identify which cycle is active (`currentCycleIndex`) and focus on that cycle's workouts. Also read this cycle's part of the coaching log for its rationale, so edits respect *why* each piece was chosen: **Q2 in `.claude/skills/program-design/queries.sql`** (the head plus everything from the latest `## Cycle` on) returns just that.

## Step 0b — Mid-cycle adjustment: the process

Use this whenever the change lands **inside the cycle the athlete is currently training** — a
session report, an injury, a scan result, a stall. It is a different operation from a cycle
build, and the differences are the part that bites. *(Written 2026-09-19 from a live mid-cycle edit driven by a new clinical finding. The athlete's
reasoning stays in her log on the server; only the transferable process is here.)*

1. **Pull the evidence before proposing anything.** `select ... from session_history where
   athlete_id = '<id>' and hidden_at is null and completed_on >= '<date of the last edit>'` (`hidden_at is null`: a session Amir hid is not a session, stage60). Mid-cycle changes are
   report-driven (PRG-1), and the sessions since the
   last edit routinely change the recommendation. They tell you whether the last edit actually
   worked, and they surface what nobody reported: an exercise quietly skipped twice, a capped
   RPE being overshot, a rep count they reduced themselves. **Never design the adjustment off the
   conversation alone** — Amir is reporting what he has been told, not what the log holds.

2. **Check where you are in the cycle.** `cycles[currentCycleIndex].endDate` against today. If
   only a session or two remain, the value is in the NEXT design, not a live rewrite — keep the
   live edit surgical and put the reasoning into the log, where the next build reads it.

3. **Verify the live row against the local scratch BEFORE editing.** `data/<id>.json` is
   gitignored scratch and can drift from `public.programs` the moment Amir edits in the
   dashboard. Compare `select public.programme_fingerprint('<id>')` with
   `python scripts/check_program.py data/<id>.json --fingerprint` (the same walk, the one publishing
   uses) and only then treat the local file as a safe base. Skip this and a later write built from
   the file silently reverts his dashboard edit.

4. **Patch PATHS, never the whole object.** Chain
   `jsonb_set(data, '{workouts,days,N,blocks,N,exercises,N,note}', $tag$…$tag$::jsonb)` — one
   path per thing you actually changed, so anything you did not author survives. **Do NOT derive
   `programHistory` and do NOT bump `currentCycleIndex`**: those belong to the new-cycle path in
   /program-assemble Step 7 and are wrong here, because the cycle is not advancing. Dollar-quote
   every payload — athlete-facing copy is full of apostrophes.

5. **Sweep the whole cycle for EXPIRED language.** This is the failure mode unique to mid-cycle
   work, and nothing else catches it. Any relative-time or dated phrase written into an exercise
   `note` or a notes card goes stale silently, because nobody ever re-reads it — *"no jump this
   week or next"*, *"book it by <a date that has now passed>"*, *"for the next two sessions"*. Both of
   those examples were live and wrong in a real athlete's file by the time the next edit came
   round, and the first had quietly turned into permission to add load. So: grep the active cycle for dates and
   relative-time phrases on **every** mid-cycle pass, not just the exercises you came to change.
   And prefer wording that expires into a coach decision (*"this holds until we build the next
   block"*) over wording that expires into silence.

6. **Verify with the content fingerprint**, not a row count: `select public.programme_fingerprint('<id>')`
   against `--fingerprint` on your edited local copy (as /program-assemble Step 7 does), and assert
   the `athlete` block is unchanged after every write. The version trigger snapshots the prior state into
   `program_versions` on its own; do not hand-roll a backup.

7. **Log it, and take out a recommendation that is now WRONG.** Since 2026-11-20 the log is
   trimmed after every write (Amir: *"trim it so its updated"*; `program-design/LOG.md`). When an
   existing entry carries a forward plan the new information invalidates (it has happened: one
   athlete's C4 entry recommended a specific exercise for the C5 build in two places, and a later
   finding inverted it), set that exercise's **ledger status and Note** so the next design cannot
   pick it up, then take the plan out of the entry. The old text stays in `coaching_log_versions`.
   A ban that lives only in prose gets missed; the ledger Note keeps the why.

## Step 1 — Apply the structural checklist

Go through every day's blocks in order and flag any violation of the rules below. Present a summary to Amir before changing anything.

*Rules 1–1c are SES-4 (moved into the principles 2026-09-26 so the design pass applies them too).
If the two ever differ, the index wins.*

### Rule 1 — No movement drills in gym sessions

Athletic movement patterns do **not** belong in a gym-based fitness or strength session. Remove them entirely:

**Always remove from gym sessions:**
- Skips (forward skip, high-knee skip, A-skip, B-skip)
- Shuffles (lateral shuffle, defensive shuffle)
- Agility patterns (cone drills, T-drill, 5-10-5)
- Acceleration / sprint runs
- Step-touch drills, ladder drills
- Box step-ups used as a *drill* (a cue like "Movement Prep" or "movement drill" context)

These belong in **on-court sessions** (speed, acceleration, footwork) only — not in gym training.

**Fine to keep in gym sessions:**
- Bodyweight squats, lunges, glute bridges in a prep circuit — these serve as mobilisation + activation + micro-dosing of the main patterns
- Box step-ups as a loaded, logged lift in the **Primary** (or **Accessory**) block

### Rule 1b — No FRC-style isolation drills; use movements

Joint-isolation mobility drills do **not** belong in the prep circuit. Replace them with actual movements that mobilise + activate + micro-dose the day's pattern:

**Remove:**
- CARs (shoulder CARs, hip CARs — any "controlled articular rotation")
- Standing hip circles, leg circles, joint circles
- Any drill cued as "isolate the joint" / "biggest circle you can"

**Replace with a movement that fits the day:**
- Hip mobility → Reverse Lunge, Lateral Lunge, Cossack Squat, World's Greatest Stretch
- Shoulder mobility → Band Shoulder Pass-Through, Band Pull-Apart, Cat-Cow (Cat-Cow only where the back allows flexion: SEL-11)

The replacement should prime the patterns trained later that session. (Name it per NAM-1 to NAM-4; don't restate the rules here.)

### Rule 1c — Warm-ups use gym equipment when the client has gym access

If the athlete trains in a gym, the Warm-Up block uses a cardio machine — Bike, Treadmill, or Rower (easy pace). **Never** "Walk", "March in Place", "Arm Swings", or other equipment-free filler for a gym-based client. Equipment-free warm-ups are only for home/bodyweight programs.

### Rule 1d — No corrective/postural drills without an indication (SEL-14)

Postural or scap-control correctives (scapular wall slides, postural-specific work) only belong in when the athlete has a **noted** posture issue or restriction. For a general client with none, remove them — prep is mobilisation + activation of the day's patterns, not corrective theatre. General shoulder mobility/activation before pressing (band pull-apart, pass-through, cat-cow) is fine; it preps the lift, it doesn't "fix posture."

### Rule 2 — Core exercises go at the end

Core work that costs something (plank variations for time, Pallof press, hollow body, ab work) belongs in the **Core block, after Primary/Accessory** (before any conditioning), never in the warm-up or prep circuit.

A low-load drill that primes the brace (a dead bug or bird dog before a heavy hinge) may stay in prep (SES-16). It still counts toward core volume wherever it sits (VOL-10), so leave it where it is and count it.

### Rule 3 — Gym session block order

Correct structure for a gym-based session — standard section names + order per SCHEMA "Standard section names" (the single source):

1. **Activation & Prep** — Warm-Up + prep, must total **10–15 minutes** (cardio raise + mobilisation/activation circuit). Never a token 5-min bookend — this is programmed dose that primes the session's patterns. Block `title` is "Activation & Prep" (or "Prime", SCHEMA's standard names); the circuit `name` inside can be descriptive ("Glute Activation", etc.). It logs nothing and carries no RPE (SES-5).
2. **[Power]** — if present (explosive/CNS work); free-named by content
3. **Primary** — the main lifts (progression drivers), compound first
4. **Accessory** — assistance / isolation work
5. **Core** — if prescribed, after Primary/Accessory
6. **[Conditioning]** — if present, always last; free-named by content

Never collapse Primary + Accessory into one "Strength" block (SES-9).

### Rule 4 — Set / muscle review AND per-day load before changing load

**Only when the edit changes a set count, an exercise or a day's load** (a note or a pill needs none
of this): both before touching any numbers, and both shown to Amir for sign-off. **The checker
counts them; never tally by hand** (2026-09-26): save the live row to `<scratch>/<id>.json`, run
`python scripts/check_program.py <scratch>/<id>.json --spine-sql`, run the query it prints and save
the result exactly as returned, then `python scripts/check_program.py <scratch>/<id>.json --stage build
--spine <result> --tables <scratch>/volume_<id>.md --exercises <scratch>/exercises_<id>.md`
(`python` on Amir's PC; `python3` in a cloud session). The two files are the audit's VOLUME section:
the per-exercise table (each exercise counted from its Spine entry's credits, VOL-10), the weekly
total per muscle against 10–20, and each day's cost-weighted load and minutes (VOL-2). Run it again on the edited programme so Amir sees before and
after. **A FAIL or WARN on a part you are not changing is reported to Amir, never fixed on the side**
(PRC-2): a live programme from before a rule can break it.

**4a. Weekly sets per muscle.** Flag anything very low (chest at 3 sets) **or over the ceiling**
(VOL-3); shoulder is one group (VOL-7). Small muscles (biceps, triceps): 6–12 sets/week in a
foundation cycle, higher later (VOL-12). A missing machine is never a reason to bend the programme:
clear the 10-set floor with what the gym has (VOL-13; the floor is VOL-4, when the aim is strength and muscle).

**4b. Per-day load distribution** (VOL-2). Read the day loads:
- Does each day have a deliberate **load identity**, and does the week **undulate** (one peak / one–two moderate / one low day) — or is it four flat "RPE 6, everything matters" days? The checker warns on a flat week.
- Do two high-load days for the **same pattern** sit back-to-back (e.g. heavy hinge on consecutive days)?
- Is any day a **grind** (7 or more working exercises, SES-15)? The checker warns on it.

For low-sleep / high-stress athletes, **distribution is the primary lever — not total volume.** Present the day loads and a recommended undulation before proposing changes.

## Step 2 — Present the audit

Before editing anything, show:

1. Structural violations found (Rule 1–3)
2. Weekly set tally per muscle (Rule 4a)
3. Per-day cost-weighted load + recommended undulation (Rule 4b)
4. Proposed changes — list each one and ask for confirmation

Format:

```
STRUCTURAL
- Day 1 Movement Drills block: remove (forward skip, lateral step-touch — gym session)
- Day 3 plank and Pallof press in the prep circuit: move to the Core block (a dead bug that
  primes the brace may stay in prep, Rule 2)

VOLUME — the checker's --tables file, as written (per exercise, per muscle, per-day load)
→ Glutes 22: over 20. Chest 3: under by design (posture, VOL-9)
→ Recommend: 4 = peak, 1 = mod-high, 2 = moderate (trim), 3 = low day

PROPOSED CHANGES
1. Trim Day 2 from 7 → 5–6 exercises (cut the grind)
2. Lighten Day 3 (drop one heavy lower compound → genuine low day)
3. ...
```

Wait for Amir's go-ahead before touching the file.

## Step 3 — Apply edits

**Change exactly what Amir named, and nothing else** (2026-09-25). Asked to turn grips into chips,
a correction once also rebuilt a day, rewrote the notes and dropped seven exercises; Amir: *"why did
you changed her program and removed some of the exercises?"* It was restored from
`program_versions`. Anything else you would change is a question in Step 4, not an edit. And no app
file is touched during an edit (*"dont touch the html file … share it with me"*): the one change
outside the programme is adding a newly prescribed exercise to the library, in full.

**Cues and steps are not edited on a card** (2026-09-24; steps 2026-10-11). Each exercise's steps and
three cues are its Spine entry's and every athlete sees the same ones (CUE-7). A change that would help
anyone is a proposal for the entry (`/spine` → the pending list; Amir saves it in coach.html →
Exercises). A point about this athlete only is the exercise's `note` (Coach's Note), written to COM-14,
and what this athlete changes every rep is the pill, from the list (CHP-2). Never add or change `cues`
on a programme card. A note or pill the edit writes follows those rules; an old note or pill the edit
does not touch is left alone, even when the check flags it, unless Amir names it (PRC-2): report it.
**Before writing a note or a pill, read that exercise's entry** (one query for every exercise the edit
touches: `select id, name, steps, cues, purpose, tennis from public.exercises where id in (…)`, PRC-6), so the note never
repeats a step or a cue, a limit that changes a step says what changes (*"Stop at the box, not the
floor."*), and the pill is never something the entry already says, and a Because never retells the purpose or the On court line (CUE-7). The check warns on all three. The entry's steps and cues themselves are never rewritten here.

Edit the programme JSON using precise string matches, block by block — never rewrite the whole thing. Then write it yourself, path by path (Step 0b: one `jsonb_set` per path you changed, never a whole-object `update`), and list every path you wrote in the report, so it can be read against what Amir asked for (PRC-2).

**Outcomes carry goals** (2026-12-14). Editing, reordering or removing an outcome keeps `message.outcome_goals` (and `outcomes_fa`) the same order and length as `outcomes`. A changed success criterion gets a NEW `key` (the server drops the old verdict, stage165) even when the words stay; an exercise removed or swapped that a goal's `exIds` names is updated in the goal too, and a goal's `note` tag stays on exactly one card. Then re-run `python scripts/check_program.py data/<id>.json`.

After editing, re-tally the set counts to confirm the numbers match what was agreed.

## Step 4 — Confirm

Report what changed, the updated set tally, and flag anything left for a future session.

**Then run `/spine` → Upkeep** on this athlete's programme (Amir, 2026-09-24: every programme
write leaves the Spine more complete). An exercise the edit brought in that has no entry gets
drafted; empty fields get filled; missing steps or a better general cue that came up are applied to a
draft or proposed for an approved entry (written to `/spine`'s pending list, not only printed); qualities and body parts (`loads` + `impact`) filled; `exId` stamped on the new card. One-line
**SPINE** report at the end.

**And keep the edit honest to the rest of the system** (2026-09-24):
- **Because.** If the exercise you removed carried a `why`, the reason goes with it. If the swap
  was made *for this athlete* (pain, equipment, a dislike), give the new exercise a `why`
  (`src: body/you…`, one sentence, the /program-engage PART 3b rules) and run `Chips.auditWhy()`.
- **Quality Map.** Re-read the day's top three after the edit. If the swap changed what the day
  card says it builds (a power day now reading Armour first), say so in the Step 4 report.
- **Rest and prep (2026-10-11).** A card you add or swap carries its own `rx.rest` like every other card
  (CHP-7, 30 s at the least). A lifting day's prep is a circuit (SES-6): if the day you touch has its
  movements as separate cards with sets, say so in the report, and rebuild the prep only when Amir says so
  (PRC-2: a correction changes only what he named).

**If the edit changes who the athlete is** (a new injury or ban, one resolved, new kit, a new
schedule), update the `## Athlete profile` block at the top of their coaching log in place (format
in `.claude/skills/program-design/PROFILE.md`) and say why in the in-cycle note below, or the next
cycle's checks run on the old facts.

**Then log the change, folded into the current cycle's entry** (no new section): the entry says
what is true now, plus one dated line, what changed and why (e.g. *Changed 2026-06-28: Bulgarian
Split Squat → Split Squat, R-knee pain on BSS*), so a swap-for-pain isn't silently reversed next
cycle. An exercise you added or removed gets its **Exercise Ledger** row updated (status, last
cycle and *why*), or the next design reads a roster that no longer exists. Write the whole log in
one update by [`../program-design/LOG.md`](../program-design/LOG.md) → *How*, which trims it in
the same pass and proves the old text was saved.

⚠️ **The log is `public.coaching_logs`, not a file** — see the banner at the top of this skill.
The row is the only live copy (`coaching_log_versions` keeps the earlier texts): there is no local
log file to keep in step, and the old `.claude/coaching-log/` folder is gone for good.

**⚖️ If the edit changed ANY set count, the new per-muscle table replaces the entry's old one**
(VOL-10: the per-exercise table is shown in chat, never the log, since 2026-11-20). A tally that
only ever appears in chat is gone by the next session, and the next /program-design then
re-derives it from scratch — which is exactly how a wrong counting convention survived three
cycles.
