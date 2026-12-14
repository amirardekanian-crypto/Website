# The cabinet check is unstable (found 2026-12-14)

`node scripts/headless/cabinet.js` does not finish reliably on this PC. It was found while integrating the Results redesign on the records release.
It is a separate problem from that release.

## What was seen
- **On `origin/main` at `1d23bb91`** (the records release live, aap-v477), with nothing else changed, it crashed twice in a row:
  - `page.evaluate: TypeError: Cannot read properties of null (reading 'click')`
  - an unnamed `Error` during a lane's open
- **On the Results branch after the rebase**, three runs each stopped at a different place:
  - `null.textContent`
  - `undefined.querySelector` in `fold()` (cabinet.js:167, called from `today()`)
  - `net::ERR_CONNECTION_REFUSED` on the local `python -m http.server`, which had stopped answering mid-run
- **On the same branch before the rebase,** it passed 105/105 once. The other runs that day failed on:
  - the moment hero (`.hl-m-em` svg missing, the card drawn instead)
  - the Habits-shelf filter check
  - a refused connection
- **Running two headless suites at once** makes several of them, cabinet included, crash on missing elements.

## What it suggests (not proven)
- Lanes that click before the page is ready: no `H.until` before a `.click()` or `.textContent`, and one fixed wait.
- The single-threaded test server dropping connections under the suite's many page opens.

Neither looks like an app fault: career (211), day-finish (179), home-progress (136) and records-trust (37) pass on the same build.

## To pick it up
1. Reproduce on plain `main`.
2. Make every lane wait for its element (`H.until`) before reading or clicking it.
3. Consider a sturdier static server for the long suites.
4. Run it alone, never beside another suite.

Don't change app code for this.
