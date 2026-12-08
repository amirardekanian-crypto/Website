# ✓ What counts: every habit says what one of it is (2026-12-08)

Piece 5 of the UI/UX roadmap (2026-12-07). Athletes could not tell what counts as a glass of water, a protein meal or a
night's sleep: the only words a habit had were its `goal`, one line ("8 glasses", "3 meals, protein in each"). Amir, after
the board (<https://claude.ai/artifact/SR32Jtq6mAkNiJT9K1F7bY>, source `Content/habits-what-counts/board.html`): *"im ok
with your picks and fix what you see in your way"*.

## The words, once

`COUNTS` in `assets/js/habits-core.js`, attached to each habit as `hb.counts` and exported as `AAHabits.COUNTS`:

- `line`: one sentence, what one of it is ("A glass is 250 ml. 8 glasses is 2 litres.").
- `yes` / `no`: what counts, what does not.
- `u18` / `u16`: fields that replace the adult ones for a younger athlete. program.html's `habCounts(hb)` applies u18, then
  u16, by `athleteUnder()` (the programme's `athlete.age` or `birthYear`). Under 18 no protein shake is an example and the
  supplement line is the doctor's; under 16 water leaves coffee out and sleep adds "aim for 9 hours".

**The targets did not change.** XP, the perfect day and every achievement read the target (D20), so only the meaning was
written. The evidence for each definition is on the board (PubMed abstracts: Moore 2009, Jäger 2017, Maughan 2016,
Killer 2014, Ruxton 2011, NSF 2015, Mesas 2023, Schwartz 2015, Thomas 2018, Konrad 2024, Laborde 2022, Balban 2023,
Kreider 2017, IOC 2018, SDA 2014).

## Where it is drawn

- **Daily habits** (`#screen-habits`, `renderHabitList()`): each of the five, and each add-on that is on, shows its `line`
  under the name, then ✓ and ✗ lines (`habCountsHtml()`, `.hl-cnt`, `.hl-yes`, `.hl-no`; the marks are CSS, so each line
  is one text node and the Farsi engine swaps it whole). A habit the athlete wrote has none.
- **The start screen** ("The other 23 hours", `habStartHtml()`): the `line` beside each of the five.
- **Home's rows are unchanged** (Amir's pick, direction b of three: the full card lands in the redesign's habit sheet, where a
  tile opens to be logged, and reads the same `hb.counts`). a (a line on every tile) and c (one page) stay on the board.

## Changed on the way

- Breathe's line is "Slow, about 6 breaths a minute" (it said nasal and before bed; no evidence was found for either).
- Supplements' line is "What Amir or your doctor said" (it listed vitamin D, creatine and omega-3, which read as advice to
  everyone).
- The two under-16 Farsi lines of the trust fixes are in تو, like the rest of the habit list.
- `scripts/headless/home-progress.js`: its four-of-five state left the session out, which is Perfect from 2026-12-08
  (stage151); it leaves water short now.

Farsi: `scripts/i18n/fa/54-what-counts.json` (تو, the habit list's voice). Tests: `scripts/headless/young-habits.js`
(25 checks, the age rules and that each of the five carries ✓ and ✗).

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*

**Steps and a watch** (stage154, the same day, Amir: *"fix the watch double count too"*): Steps' third ✓ line says to pick *Already in my
steps* on Add activity when a watch was on, and the credit then leaves that activity out. The whole of it: [`../move-credit.md`](../move-credit.md).
