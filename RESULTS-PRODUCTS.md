# Results products: selling a result

This is a living plan. Amir started it on 2026-11-30 and will be working on it for about two years.
Every new product that sells a result starts here, and every decision about the guarantee, the
tests or the shared engine is written here. Update it whenever something is decided or changes,
and add a line to the change log at the bottom.

**Decided** means Amir said it. **Proposed** means Claude recommended it and Amir has not said
yes yet. Never move a line from Proposed to Decided without Amir's word.

## The idea

**Decided (Amir, 2026-11-30):** sell results, not programmes. Every product promises one result
an athlete can feel on court ("get to every ball", "have the legs for a third set"). If they do
the work and the result doesn't come, Amir pays them back or gives them their next programme
free.

Why it works:
- The buyer takes no risk. That matters most in the Farsi market, where people have been burned
  by online coaches before.
- It brings in better clients. People who don't plan to train tend to stay away from a deal
  that only pays out if they train.
- It costs little. Someone who really does 85–90% of a well-built programme almost always
  improves. The people who would claim are mostly the ones who didn't do the work, and the
  condition already leaves them out.
- It turns logging into insurance. "Log every session, it's your guarantee" gets more logging
  than any streak.

## The product family

**Decided (Amir, 2026-11-30):** many apps, each with one purpose, all built on one shared
engine. This list is the plan as Amir described it. Names and order are not final.

| Product | The result it promises | Who for | Status |
|---|---|---|---|
| General athleticism (the TPS course) | better across the board: jump, speed, change of direction, fitness, strength | tennis & padel players | **exists**: 16 weeks, 4 blocks, tests built in. First product the guarantee goes on |
| Get to every ball | faster first step, faster change of direction, better court coverage | tennis & padel players | idea |
| Energy for a third set | they can still move and hit hard late in a long match | tennis & padel players | idea |
| Move freely on court | more mobile, lower and longer on court | tennis & padel players | idea |
| General athleticism for kids | an athletic base | children | idea |
| Body literacy and coordination for kids | control of their own body: balance, rhythm, catching, landing | young children | idea |
| 1:1 coaching (`program.html`) | the athlete's own goal | paying clients | exists. The guarantee could go here too |

## The shared engine

**Decided (Amir, 2026-11-30):** every product reuses what is already built. A new product is
mostly a new combination of these parts, not a new build.

| Part | What it is today | Where |
|---|---|---|
| **The Spine** | one record per exercise: steps, cues, regressions, progressions, alternatives | `public.exercises`, `/spine` skill |
| **The test library** | each test with setup, steps, how to record it, and its **real-change number** | the TPS course's `tests` row in `tps_content` |
| **The education** | lessons, Farsi + English | `tps_content` `learn*` rows, `course_en` |
| **The app shells** | the course app (`/tennis/app/`), the athlete app (`program.html`), the testing app | [`FARSI-PRODUCTS.md`](FARSI-PRODUCTS.md), [`PROGRAM-APP.md`](PROGRAM-APP.md) |
| **The session log** | every finished session with its log, saved to the server and never lost on the way | `program.html` → `session_history`. The course app doesn't have it yet |
| **Accountability** | the month-by-month activity view and the adherence number. **Not built yet** | see *The accountability view* below |
| **The guarantee machinery** | baseline, final test, adherence, verdict. **Not built yet** | see *The guarantee* below |

**Proposed:** each part exists once and every product reads it. Never copy the test library or
the Spine into a new app. A copy drifts, and two apps end up telling an athlete different things
(the twins rule in [`docs/rules/program-app.md`](docs/rules/program-app.md) exists because of
exactly that).

## The guarantee

**Decided (Amir, 2026-11-30):**
- The condition is doing **about 85–90%** of what is prescribed.
- If they did and didn't improve at what the product is built for, Amir **pays them back or
  gives them their next programme free**.
- **The offer is money back** (Amir, 2026-11-30). The free next programme is not the promise.
- **The refund is in the athlete's own currency** (Amir, 2026-11-30): toman back for toman,
  dollars back for dollars.
- **The athlete may choose a free next programme instead of the refund** (Amir, 2026-11-30).
  It is their choice, never pushed on them.
- **Sickness or a trip pauses the programme, for at most 14 days at a time** (Amir,
  2026-11-30). How many times is still open: see *Pauses* below.

**Proposed (Claude, 2026-11-30). None of this is decided yet:**

1. **"Improved" is a number agreed before they start.** Each product names 1–3 *promise tests*
   from the test library. The baseline is set in week 0. "Improved" means the final test beats
   the baseline by at least that test's real-change number. Anything smaller could be an
   ordinary good or bad day, so it doesn't count either way.
2. **Adherence is one number the app works out: 85% of prescribed sessions logged as finished,
   with their weights and RPE filled in.** A session that isn't logged doesn't count. Asking for
   the numbers stops people just ticking boxes. The athlete and Amir see the same number.
3. **Only programmes long enough to show change.** That means the 16-week course and the 3- and
   6-month coaching tiers. The one-month tier is too short for trained players, since a 4-week
   gain can be smaller than the test's noise. Leaving it out also nudges buyers to the longer
   tiers.
4. **Pay within 14 days of a valid claim.** For toman paid by card, that means a card-to-card
   transfer back.
5. **Written exceptions:**
   - A pause (see *Pauses* below) moves the end date. It doesn't cancel the guarantee.
   - The final tests are done the protocol's way (video or in the app).
   - They claim within 7 days of the end.
   - One guarantee per athlete.

   All of this goes on one short terms page, in both languages.
6. **The tests check the goal; they never become the goal.** The programme is built for the
   tennis result, and the tests only confirm it.
7. **Price the risk before advertising it.** Pull every athlete's real adherence from
   `session_history` to see what share would hit 85% and whether they improved. That gives the
   real cost and shows whether 85% is the right line.

**Kids (Proposed).** Children improve on jump and sprint tests just by growing, so a growth-only
gain would pass the guarantee without proving anything. That is easy to pass but not honest.
The kids products should promise skills and coordination checks that growth doesn't hand them,
and should keep showing height next to the results (the course already does this for under-18s).

### Pauses

**Decided (Amir, 2026-11-30):** sickness or a trip pauses the programme, for at most 14 days at
a time.

**Proposed (Claude, 2026-11-30):**
- **How many: one pause for every two months of programme, rounded up.** That gives 2 on the
  course (16 weeks) and on the 3-month tier, and 3 on the 6-month tier. At 14 days each, the
  course can stretch by 4 weeks at most. The same rule works for any future product, whatever
  its length.
- **Why there's a limit at all.** After a few weeks without training, fitness starts to fade
  (the yo-yo first), so the final test stops being a fair test of the programme. And a
  money-back promise can't stay open forever.
- **A pause stops the clock. It doesn't delete sessions.** The programme picks up where it
  stopped, and the end date moves back by the same number of days. So a pause can't hide
  skipped sessions; it only moves them later.
- **No reason or proof asked.** Sick, a trip, exams, a family thing: all count. Asking for
  proof makes honest people feel accused, and the limit already stops abuse. (This widens
  Amir's "sickness or a trip".)
- **Start it the day it happens, or up to 3 days after.** Nobody plans a fever.
- **Pauses can't be joined end to end.** One stretch off longer than 14 days (a real injury,
  surgery, a long illness) sets the guarantee aside for that programme. The rest of the
  programme waits for them, free, until they're back.

## How a result is measured

The TPS course already does this the right way, and every product should copy its method:

- **Baseline:** two test days in week 0, 2–5 days apart. The baseline is the average of the two.
  If the two days are further apart than the real-change number, they test once more within 7
  days and keep the two closer days.
- **Tests again** in weeks 4, 8, 12 and 16, on the test day that replaces that week's B (court)
  session. The strength check is done in session A.
- **Trust a change** once two tests in a row show it.

The course's tests and their real-change numbers, as they were on the server on 2026-11-30 (the
server copy wins if they ever differ):

| Test (`id`) | What it measures | Real change |
|---|---|---|
| `jump-and-reach` | vertical jump | 5 cm (from 18: 7 cm) |
| `broad-jump` | horizontal power | 10 cm |
| `sprint-20m` | linear speed (average of 3 runs, hand timed) | 0.2 s |
| `spider-drill` | court change of direction | 1 s |
| `yo-yo-ir1` | repeat-effort fitness | 160 m (4 shuttles) |
| `strength-check` | estimated max (same RM each time) | 5 kg |
| `height` | under-18s only, monthly; context, not a score | — |

## Using the results in ads

**Decided (Amir, 2026-11-30):** the test results are saved on the server, and the pooled
results are used to advertise the products.

**Proposed (Claude, 2026-11-30):**
- **Say exactly who the number is about.** For example: "Players who did 85% of the work ran
  20 m 0.24 s faster on average (82 players)." That's the same condition as the guarantee,
  the real number of players, and nobody left out because their result was poor. A
  performance claim in an ad has to be backed by evidence, and this is the evidence.
- **Consent.** The terms and the privacy notice say that anonymous, pooled results are used to
  show what the products do. Anything with a name, a face or a video needs the athlete's own
  yes, every time.
- **Idea, not built:** a results page on the site that updates itself from the server.

## The first product: TPS General Athleticism (16 weeks)

**Decided (Amir, 2026-11-30):** the course is the first product the guarantee goes on. It has
many tests, and we have to pick the ones related to the promise.

**Proposed: the promise tests.** "General athleticism" is broad, so the promise is broad too:
*a real change on at least 2 of the 4 court tests (`jump-and-reach`, `sprint-20m`,
`spider-drill`, `yo-yo-ir1`) by week 16*. The strength check and the broad jump are still shown
but don't decide the guarantee. Over 16 weeks of 85% adherence, missing on all of those would be
rare, so the risk is small and the promise is still real.

**Decided (Amir, 2026-11-30):** the course records each finished session with its log, the
way `program.html` does, and the test results are saved on the server.

**Not built yet** (checked 2026-11-30). The course app only loads its content and checks the
login (`tps_content`, `tps_accounts`). It saves nothing about training to the server: the
warm-up ticks are never saved, and tests are written down on paper. So the first builds are:
1. Save each finished session with its log to the server, never lost on the way (the same
   rule as `program.html`).
2. Type the test results into the app and save them to the server.
3. Work out the baseline, the adherence number and the verdict from those two.

**Proposed, and the first decision to make:** build this into the course app, or run the
course inside `program.html`, which already does all of it? With six products planned, one app
that runs every product costs far less over two years than six apps that each need their own
logging, saving, offline mode, reminders and activity view. Decide this before building
anything.

## The accountability view

**Decided (Amir, 2026-11-30):** athletes see their own activity month by month, and are held
accountable by it. Something like this already exists in the habit side (AA Proof, now inside
`program.html`).

**Proposed:**
- One month per screen: a calendar of every prescribed session (done, partly done, missed), the
  month's adherence percentage against the 85% line, and the months before it.
- The same view in the coach dashboard for each athlete.
- Built once in the shared engine, so every product gets it.
- Paused days show as paused, not missed, with the number of pauses left.

The design follows the usual round: three visual directions, with one marked as the pick.

## Making a new product: the checklist

1. **The result**, in the athlete's words ("I get to the drop shot").
2. **Who for**, and what rules them out (age, injury).
3. **The promise tests:** 1–3 from the test library. If the right test doesn't exist, add it to
   the library with its real-change number (from research, `/sc-research`), never as a one-off
   inside the app.
4. **Length:** long enough for the change to beat the noise.
5. **The programme**, built from Spine exercises only.
6. **The lessons:** reuse first, write new ones only for what is missing.
7. **Adherence:** what counts as a session done.
8. **The guarantee terms**, copied from the shared terms and changed only where this product
   needs it.
9. **Price** and which market (English, Farsi or both).
10. Add the product to the family table above and write the change log line.

## Open questions for Amir

- Money back on every product and tier that carries the guarantee, or only some?
- 85% or 90%? (Proposed: 85%, measured by the app.)
- Which coaching tiers carry the guarantee? (Proposed: 3 and 6 months.)
- The course's promise tests. (Proposed: 2 of the 4 court tests above.)
- Which product after the course?
- How many pauses? (Proposed: one for every two months of programme, rounded up.)
- One app that runs every product, or one app each? (Proposed: one. Decide before building the
  course's session log.)

## Change log

- **2026-11-30**: started. The idea, the product family and the shared engine decided by Amir.
  The guarantee rules, promise tests and accountability view proposed, not decided. The course's
  tests copied from the server.
- **2026-11-30**: Amir decided the offer is money back, not a free next programme.
- **2026-11-30**: Amir decided:
  - the refund is in the athlete's own currency;
  - the athlete may choose a free next programme instead;
  - sickness or a trip pauses the programme for up to 14 days at a time;
  - the course records sessions and test results on the server, and the pooled results
    advertise the products.

  Found that the course app saves no sessions or tests yet. Proposed the pause count, the
  rules for using results in ads, and the one-app question.
