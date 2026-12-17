## 🎯 Because — why THIS athlete has this exercise (2026-09-24)

Idea #4 of `/ideas` round 1 (brief: claude.ai/artifact/WtZ4xfq38dV7zZwRu926jw; Amir: *"go"*, on the
recommended picks). `ex.why = { src, part?, text }`, spec in `SCHEMA.md` → *`why` — Because*.
- **The card gains only a clay ⓘ** (`.ex-about.has-why`; a clay dot on its corner until 2026-09-27, when the clay dot after the name became the Coach's Note). The sentence opens the About
  sheet under **Why am I doing this?**, signed (`axHero()`; *Why you* until 2026-10-12), and **Why your plan looks like this**, a button under the
  current cycle card (from one reason since 2026-10-13, Line Call: it needed three, and the guide sent athletes to a door
  that was not there; the guide now promises it only "when your plan has reasons like that"), groups them by source (`openWhyPlan()`). A card with a
  `why` gets the ⓘ even before its Spine entry is approved.
- **Personal or nothing, 5–10 per cycle, written fresh each cycle**:
  `why_flag` (/program-design) → PART 3b (/program-engage) → /program-assemble, audited by
  `Chips.auditWhy()`/`auditWhyProgram()` (bad source, over 140 characters, diagnosis words, a
  failure quoted back, em-dashes, repeating the Coach's Note, more than 10).
- **The coaching log's Exercise Ledger stays coach-only.** `why` is rewritten for the athlete:
  the body part, never the diagnosis, and what we do next, never the failure.
- **No backfill** (Amir's pick): live programmes gain reasons with each athlete's next cycle.
  coach.html's ✎ editor keeps `why` through a save (`toRx`/`applyRx` copy the whole exercise);
  editing it there is the next step, not built yet.
- **The Why page is a Quick scan since 2026-12-17** (Amir and Codex; `scripts/headless/why-quick-scan.js`): the cycle's picture (the day's, once a day is picked) with the title and count under it,
  a sticky filter row (All and one chip per training day that has a reason; none when only one day has), All grouped by the reason's kind, a day in its own order with the kind beside each name,
  each reason cut to two lines (the text is the existing `why.text`, nothing generated). The page's state is the `{}` the door passes in, so ‹ Back from an exercise sheet brings the filter and the scroll back.

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
