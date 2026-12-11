## 🕘 The Card Remembers — last time on every exercise (2026-09-24)

Idea #5 of `/ideas` round 1, built from the brief Amir approved ("go with your suggestions"). Every
standard exercise card shows what the athlete did **the last time they did that exercise** (any
day, across cycles via `matchRenamed()`), and **History ›** opens the History sheet. Four rules:
- **History, never a prescription.** It never suggests a load — Amir's rule is RPE, never load.
- **Reps are an override.** The reps box shows the prescribed number as a placeholder; `n` is
  stored only when the athlete did something else. Amir prescribes **one number, never a range**.
- **The log-line grammar exists three times** — `buildSessionData()` writes `Set 1: 80 ×5 @8 ✓`,
  `parseSetLine()` (coach.html) and `parseSetText()` (program.html) read it. Change all three;
  `scripts/check_setlog.js` (pre-commit) runs the real writer through both readers.
  **The reps are the last word and stand alone** (`×8` after a space, at the end once the RPE and the
  tick are off), so a weight typed with a times sign survives: `Set 2: 2×20 ×8 @7 ✓` reads back as
  weight `2×20`, 8 reps. Until 2026-09-26 both readers took the first `×` and read it as 20 reps.
  The weight text is always kept exactly as typed.
- **A pair of implements as a number** (2026-09-26): where a load has to be a number,
  `parseLoggedKg()` (records, estimates, History) reads `2×20`, `2x20`, `2 x 20kg` as **20**, one
  implement, so a dumbbell lift logged as `20` one day and `2×20` the next is the same lift. Only a
  count of 1 to 4 before the sign counts as a pair (`20x2` stays 20). coach.html's `loadSummary()`
  does no maths on any weight that is not a plain number (`24` or `24kg`): it prints `2×20` as typed.
- **The sport badge** (Amir, 2026-10-12: *"design nice sport badges for tennis and padel"*): on Game Plan's header a
  tennis or padel goal (`sport.badge`) is a green badge with a drawn ball, racket or both, the sport bold and the rest of
  the goal under it (`sportBadgeHtml()`, `SPORT_ICON`); any other goal keeps its mono line. `isRacketSport()` reads the
  same badge, so a tennis or padel player's badge must name the sport, or On court never shows.
- **No Last time box** (2026-10-12, *The working card*): the open card has none (it was under the Coach's Note from
  2026-09-27; the closed card's clay *Last* pill went before that). Each empty kg box shows last time's weight as LAST,
  and a circuit keeps its Last time strip. The ⓘ is there for any lift with history, entry or not (`paintAbout()`), and
  its **Your history** row opens the History sheet too, which is how the Library reaches it.
- **The Your history door, on the card** (Amir, 2026-11-23: *"Build B"*, direction B *History Door* of the board
  *History on the Card*, after *"people cannot see it"*). On an open card that logs sets and has history, a white row
  under How to do it, its twin (`.lt-door`, in `.lt-slot`, drawn by `paintLastTime()`): **YOUR HISTORY** over one line,
  *6 sessions · up from 65 to 75 kg* (*· best set up from 5 to 8 reps* for a lift never weighed, *· holding 70 kg*; with
  fewer than two sessions to compare, the About row's own *1 session. Last time 70 kg × 6.*), a small line of the
  sessions (hidden under 360 px) and a ›. It opens the History sheet and leaves the card open. The closed card still
  shows no history.
- **The History tab: one page for a lift** (Amir, 2026-12-11: *"آره، بسازش"*, on the board *History and records*, page
  *Strength + what you lifted*; it replaced the one-sentence summary and the two lanes of 2026-11-23). Amir's reason: not every
  athlete adds reps (some add weight, some make the same set easier), and Personal Records exists to estimate a max with no max
  test. `histBodyHtml()` draws, top to bottom:
  - **Your strength** (`histStrength()`, `histStrengthHtml()`): the lift's Personal Records (`ceilingLifts()`: the estimate
    `estimateOneRM()` works out from the sets, a test, a max they added), the record as it stands now in big type, a chip *New
    record · D Mon* (14 days) or *Record · D Mon*, *Up from X on D Mon*, where it came from, the Sharp/Good/Rough tag on an
    automatic one, and a staircase of the record after each entry that never goes down (`histStairs()`; a diamond where a test or
    a max they added set it). The estimate rises whichever way they progress. A lift with no entry shows **Your best set**
    instead (the heaviest, then the most reps), and a record there is a set no earlier session beat on both weight and reps; its
    line says why there is no estimate (sets past 10 effective reps, no effort rated, or a lift that files none). An assisted lift
    shows no card (help, not load).
  - **What you lifted** (`histLiftedHtml()`): the top weight of each session as a line (a number only where it changed, the first
    and the newest; a grey mark where a session has no weight in this measure, dotted across it), then every set as a bar from
    zero, as tall as its reps, coloured by its effort against the target (on target `--k-str-t`, under its light tint, over
    `--look`, unrated grey), a star over a session that set a record, the dates under (*D Mon*, two characters apart, the newest
    and the first first). Opened by name from Personal Records, the target is the plan's (`histTargetOf()`).
  - **All sessions**: each row the date (a *low day*, a star and *Record* when it set one), the sets, *How hard* and the
    efforts as separate nodes so the Farsi is written whole (COM-18), the note. Their own maxes are rows too (*Your max* or
    *Tested*, `histOwnMaxes()`).
  - **Log a max** (`#hs-add`, the Records form for this lift) and **Open in Personal Records** (`#hs-rec`, the lift's entries,
    where one is deleted or shared). Personal Records' list opens a lift with sessions here (`renderCeilingLiftAt()`); a lift
    with only typed-in maxes still opens its entries. Its *Your other lifts* rows (every logged lift with no estimate) open here too.
- **`<id>_histcache` is a cache and never syncs** (`_snapshot()` skips it; written with
  `_lsRawSet` so it never stamps `lastEditAt`). The source is `get_my_history()`, stage30; since stage60 it leaves out a session the coach hid, so the next
  online open drops it from Last time and the Records.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
