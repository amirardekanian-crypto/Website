## 💡 First-session hints, now the tour (ONB-01, 2026-09-27; the tour 2026-12-06)

**2026-12-06, course move step 11 (Amir picked B, "Amir walks you through"; board claude.ai/artifact/HXokbyL3TFCpAdZmbDo3jg):** the
three first-session hints became the middle of one short tour. Same names (`ONB_TEXT`, `paintHints()`, `onbSeen()`, `onbVeteran()`, the
synced `<id>_onb`), same look, more steps. Check: `scripts/headless/tour.js` (walks it by doing it; fails when a step's control is missing).

**No dimmer, nothing over the work.** On a step a clay ring (`.tour-ring`, an outline, never moves anything) sits on the REAL control and
Amir's green tile (his photo `.wn-av`, his words with the controls bold, dots for where you are, **Skip tour** in mint) goes right under it
in the page. A step is finished by doing it; there is no Got it on a step.

| Step | Where | Ring on | Done when |
|---|---|---|---|
| `c-safe` (course buyers) | the safety gate | **None** | answered |
| `c-run` (a buyer with a run) | the start page | **Start week 0 today** | the run started |
| `open` | Home's Next up | **Open Day N** (a test day gets its own words) | a day view opens |
| `bar` | the session bar, not started | **Guided** | the clock starts |
| `set` | the live set, in the list or in Guided | the circle / Guided's **Done · Start Rest ✓** | a working set ticked |
| `rpe` | How hard?, in the list, Guided or the rest screen's log | the 6–10 keys | an RPE picked |
| `rest` | the rest screen | **Skip →** (Guided) or **✕** (the list's timer) | the rest ends |
| `home` | the slim bar, after a set | **← Home** | tapped, or the session finished |

- **Which one shows** (`onbTarget()`): the earliest unseen step of this athlete's list (`onbTourList()`) whose control is on the screen
  on top (rest, the course's sheet, Guided, a day, Home). Doing a step marks it seen, shown or not, and so does every step of the day's
  walk before it (`ONB_CHAIN`, `onbDone()`): a tick with no Start has passed the bar.
- **Never** in the coach's preview; **never** for someone who has trained (a later cycle, a finished session, last time's weights);
  **always** in the demos. **Skip tour** marks every step seen. A tap on the tile never folds the card under it.
- **Each other tab explains itself once** (`paintTabTile()`, keys `tab_plan`, `tab_library`, `tab_coach`, `tab_crew`): one tile at the top
  of Progress, Library, Coach or Crew, the only tiles with **Got it**; seen on Got it or on leaving the tab.
- **Replay**: How the app works → **Show me the tour again** (`onbReplay()`), and `?tour=1`: every key cleared, a `replay` flag so a
  veteran sees it too, then Home.
- The words name real controls (CNT-01): rename Start, Guided, the circle, Skip or ← Home and change `ONB_TEXT` in the same PR.
  Farsi: `scripts/i18n/fa/45-course-tour.json` (drafts until Amir reads them).
- The look is the hint's (Centre Court, A's P66, 2026-10-12): a green tile, white words, mint foot, a notch at the control (none where
  the control is at the screen's edge: Guided's footer button, the list timer's ✕).

---
*One section of the reference. The index is [`PROGRAM-APP.md`](../../../PROGRAM-APP.md); the rules are in [`docs/rules/`](../../../docs/README.md).*
