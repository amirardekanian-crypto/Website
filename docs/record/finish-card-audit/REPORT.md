# Training Day Finish Card audit (2026-12-14, read-only, nothing changed)

Branch `worktree-records-phase0` at 482c8f70. Screens: this folder, English, 390 × 844, made-up athlete (`scripts/headless/lib.js` fixture,
stubbed Supabase), catalogue on. Script: `finish-audit.js` here (`node finish-audit.js <repo> <out>`, `BASE` = a served worktree).
Untracked and uncommitted.

## 1. What happens today, in order

**Before Done: the finish card** (`refreshConfirmCard()` → `paintFinishTop()`, `paintConfirmEarn()`), once every set is ticked or Stop here is taken:
the day's picture, a tick, **Day N done** (or **Stopped at 10 of 18 sets**), tiles (min · sets · kg lifted), **This session earns +450 XP**
with its parts (Session 400 · Every set logged 50 · Check-in 20), mark moves (*25 of 25 sessions with Amir · a new mark*, *… when the week counts*),
one nudge (`achNudgeHTML()`), the early card's *What stopped you?*, the rating (required), the note, *N things still to log*, WhatsApp, **Done · send to coach**.

**At Done** (`finishDayNow()`), synchronously: `careerEarnAtDone()` snapshots XP/awards → finish stamp → the finished card swaps in and scrolls →
`paintCareerEarn()` (*+450 XP · Level 11 · adding it up*) → `recordSessionToCloud()` (queue first; `fillRecords(…, celebrate)` files records and
`noteNewBest()` collects bests) → `collectWins()` draws **New best** / **Retest beaten** bands (burst + vibrate) and phone-decided **Counting** mark
bands → report outbox → habit tick line → The Last Word (tonight/tomorrow, a Library row) → send status.

**After the server answers** (save → `careerSessionSaved()` → `get_profile()` 400 ms later): the XP line becomes the server's number and
*N to next level*; Counting bands confirmed or removed; reward bands added; 0.7 s later one full-screen moment (a new decade's medal first,
else the session's biggest achievement). A level between decades gets only a small share icon on the XP line.

**Finished card contents, top to bottom:** completion title + duration + Amir's completion message · XP/level + signature + photo + share
icon · bands (≤3, `+N more in your Achievements`) · The Last Word · Library suggestion · habit tick · send status · WhatsApp / Tell the crew ·
Your rating (folded).

## 2. Scenarios (screenshots in this folder)

| Scenario | Files | What it shows |
|---|---|---|
| Ordinary | `a-ordinary-1-before-done.png`, `a-ordinary-3-finished-card.png` | +450 before, +470 after (the server's diff); no band; nothing said about records |
| One record | `b-one-record-*` | Band *New best Barbell Back Squat 80 kg × 6*; XP jumps +450 → +620 with no explanation |
| Multiple records | `c-multiple-records-*` | Two bands (squat, split squat) |
| Achievement | `d-achievement-2-viewport-after-done.png` (the moment), `d-…-3` | Full-screen *The Foundry*, then the card |
| Level-up (decade) | `e-level-up-decade-*` | *Level up · a new medal, Level 20* full screen; an achievement the same session would wait for the next open (D7) |
| Partial | `f-partial-*` | *Stopped at 10 of 18 sets*, +200; the finished card then says **Day 1 Done**, *Good session* |
| Offline | `g-offline-*` | *+450 XP · adding it up*, a phone New best band, *A new mark · Adding it up* |

Not covered: a Library workout's finish (`wsFinishHTML()`, its own card); Farsi; dark mode. The send status reads *Saved on your phone* in every
run because the harness cannot reach Web3Forms: an artefact, not a finding.

## 3. Findings

**A live layout defect (on `main` too).** `.complete-by` (XP, signature, photo) and `.hl-band-slot` are both `grid-row: 5`
(program.html 4396 and 6571), so every band is drawn on top of the XP line. The band is styled for the old green card (white text on 7% white),
so on today's light card it is almost unreadable (`b-`, `c-`, `g-…-3-finished-card.png`). Every athlete who sets a record sees this now.
`highlight-reel.js` still expects "the card's green (grid row 5)".

**XP on the finished card.**
- Before Done the phone's XP leaves out records (it cannot price them), so a record session shows +450 then +620 with no breakdown after Done.
- After the answer the number is `profile.xp now − profile.xp at Done`, kept at the first answer (C-1). It can include unrelated XP when the
  first answer comes late: a session finished offline or saved slowly, while the session-habit tick at Done (`habit_done`, maybe `day_on_target` 40
  and `perfect_day` 20) or other habits reach the server first through the snapshot (1.5 s debounce). `before` can also be a days-old cached
  profile (offline boot). On a normal online finish the session's answer usually wins the race.
- It misses anything the server pays after that first answer (the number is frozen by design).
- No weekly completion on the finished card: the week appears only as *when the week counts* before Done.

**Records.**
- The band follows the phone's old rule (`noteNewBest()` / `hlBestSpec()`, estimate only), not the engine. Seen here: an 8-rep set at RPE 7 has
  no estimate, so 20 × 8 → 24 × 8 earned nothing on the phone (the engine would count it as a performance record). The other gaps are in
  RECORDS-PHASES.md → *The finish card against the count* (rename, retest double pay, cap of 3, typed-in max, later edits).
- A session with no record says nothing. A band shows the set but not the gain (*was 75 kg × 6*).
- Cycle Bests (engine `counts = false`), effort wins (`cycleWins()`), `lift_gain`, the session's tonnage against last time: computed, not shown here.

**Partial sessions.** Before Done the card is honest (*Stopped at 10 of 18*, the why). After Done the finished card is identical to a full one:
*Day 1 Done*, Amir's completion message, *Good session*.

**Moments.** Good: the achievement moment is big and shareable. One per open, so a decade's medal postpones an achievement earned in the same
session until the next open.

## 4. Using `get_profile().records`

Today each entry is `{ day, plan_day, lift, exId, kinds, xp, retest }` (stage164, local). Match the session just finished by
`day = sessionDateFor(day)` and `plan_day = day`, in the existing *Counting until the server answers* pattern:

- **Online:** the bands come from `records` (one per exercise, ordered as the server ranks them; `retest` → *Retest beaten*), each with its
  `xp`. They replace `_hlCollect` / `noteNewBest()` / `hlBestSpec()` as the source of the finish card's band.
- **To draw "80 kg × 6 (was 75)"** the entry needs `w`, `n`, `u` and `prev`, which `career_facts.value` already holds but `get_profile()`
  does not return. A small addition to stage164 before it is applied.
- **XP:** the phone's sure parts plus `sum(records.xp)` for the session would explain the jump. The cleanest fix for the leak is a server
  number for *this session's* paid facts (for example `get_profile().last_session` or the save's own reply) instead of a difference of totals.

**Retire (online):** `noteNewBest()`'s collection for the finish card, `collectWins()`'s best and retest specs, `hlBestSpec()` for the band,
the phone's `recordEvents()` count when a fresh profile exists (already the case).
**Keep:** `fillRecords()` writing to `<id>_1rm` (the Personal Records page, estimates, the coach's `oneRmLifts()`, the offline count), Log a max,
the share-card painter, the Counting-band pattern, the queue, the moment rules.

## 5. Decisions for Amir and Codex

1. **Offline records:** show the phone's guess as *Possible best · checking* (it can be wrong both ways), or show nothing until the server answers.
2. **XP shown:** a server per-session number (new field), or the phone's parts plus `records.xp` (still blind to habits that land first).
3. **Should `records` carry `w`, `n`, `u`, `prev`?** (Change stage164 before it ships.)
4. **No-record sessions:** say something (closest lift, tonnage against last time, *Cycle Best*), or stay quiet.
5. **Cycle Bests on the finish card:** the engine has them at no XP. Show them, or keep them for Progress?
6. **Partial finishes:** their own title and line instead of the full-day completion message?
7. **The overlap defect:** fix now on `main` as its own small change, or inside the finish card redesign.
8. **The level moment and an achievement on the same finish:** keep D7 (one per open), or chain the two.
