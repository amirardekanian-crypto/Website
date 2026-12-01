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

**Proposed (Claude, 2026-11-30): the selling line comes from Amir's own words**, *being coached
versus buying a predesigned programme*. A predesigned programme can't see you. This one adjusts
to you the way a coach does. And if you do the work and don't improve, you get your money back.

## The product family

**Decided (Amir, 2026-11-30):** many apps, each with one purpose, all built on one shared
engine. This list is the plan as Amir described it. Names and order are not final.

| Product | The result it promises | Who for | Status |
|---|---|---|---|
| General athleticism (the TPS course) | better across the board: jump, speed, change of direction, fitness, strength | tennis & padel players | **exists**: 16 weeks, 4 blocks, tests built in. First product the guarantee goes on. Moving into `program.html` |
| Get to every ball | faster first step, faster change of direction, better court coverage | tennis & padel players | idea |
| Energy for a third set | they can still move and hit hard late in a long match | tennis & padel players | idea |
| Move freely on court | more mobile, lower and longer on court | tennis & padel players | idea |
| General athleticism for kids | an athletic base | children | idea |
| Body literacy and coordination for kids | control of their own body: balance, rhythm, catching, landing | young children | idea |
| 1:1 coaching (`program.html`) | the athlete's own goal | paying clients | exists. The guarantee could go here too |

**Not decided yet (Amir, 2026-11-30):** which products to sell. Amir's candidates for the top 5
problems:
- injury-free tennis for players over 30;
- more power on court;
- faster on court;
- more endurance on court;
- a better general athlete;
- more coordinated, physically literate kids.

**Proposed (Claude, 2026-11-30): the top 5, in the words a player would use**

| # | The problem | Who buys | How it's proven | Why |
|---|---|---|---|---|
| 1 | "I want to keep playing without pain" (30+) | adult club players, the biggest group with money to spend | capacity tests: calf raises, side plank, single-leg balance, dead hang, knee-to-wall (new to the test library) | 6 of the 9 current athletes in Claude's notes came with pain or a medical question. Court mobility goes here too. Never promise "injury-free" |
| 2 | "I run out of legs in the third set" | every level, padel players most | the yo-yo | the easiest result to prove: training usually moves the yo-yo well past its 160 m threshold |
| 3 | "I can't get to the ball" | competitive players and juniors | 20 m sprint and the spider drill, timed from video | the most tennis- and padel-specific, but a stopwatch can't prove it (see *How a result is measured*) |
| 4 | "I want to be a better athlete" (the TPS course) | juniors and players new to the gym | any 2 of the 6 scored tests | already built, and the base the others grow from |
| 5 | "My child is clumsy" | parents, and academies | coordination tests with age norms, so growth doesn't count | a different buyer on the same engine. `program.html` already treats under-13s differently |

**Amir (2026-11-30): sell the result, not the problem.** Each product is named after the
result it delivers, and the proof line under it is what the tests measure.

**Proposed (Claude, 2026-11-30): the five as results.** The Farsi lines are drafts for Amir to
read.

| # | The result (headline) | Farsi draft | The proof line (what we promise) |
|---|---|---|---|
| 1 | **Built to Last** | «بدنی که دووم میاره» | Stronger calves, hips, core and shoulders in 16 weeks, measured: play more, hurt less |
| 2 | **Fresh in the Third Set** | «ست سوم، هنوز سرحال» | Your legs last longer, measured on the yo-yo |
| 3 | **Every Ball Is Yours** | «به هر توپی می‌رسی» | A faster first step and quicker changes of direction, timed on video |
| 4 | **An Athlete in 16 Weeks** | «۱۶ هفته تا یک ورزشکار کامل» | Measurably better on at least 2 of 6 athletic tests |
| 5 | **Confident Movers** (kids) | «بچه‌ای که با بدنش راحته» | Better balance, jumping, throwing and catching, measured against children their age |

Every headline ends the same way: *or your money back.* Later: **A Bigger Serve**.

**Decided (Amir, 2026-11-30):** the five English result names are good. The Farsi drafts
still wait for his read.

**Decided (Amir, 2026-11-30): the system gets a story and a map**, written before the
website, the landing pages and the ads. It covers the athlete's whole journey: the quiz finds
their programme, a form collects their details, they get their login, and then the app. The app
holds:
- the whole course plan and why each part is there;
- habits;
- the activity view;
- education (nutrition, mindset, training and the reasons behind it);
- the crew;
- achievements;
- the extra workouts (warm-up, recovery);
- the data that shows their progress.

Every function and its reason goes in the map.

**Decided (Amir, 2026-12-01): AA Proof is gone, and habits are a capability of the app.** In his
words: "remove everything related to proof, and forget it, and delete the files, and remove the
landing page as well, its gonna be part of our app capability". There is no free habit product and
no free tier. Habits sell as part of every product that runs on `program.html`, for the job they
do: *keep them at 85%*, the days between sessions. They are never part of the guarantee's 85%,
which counts prescribed sessions, so no page says they are. On the site they are one card in the
app section of each home page (English: "The Other 23 Hours"; Farsi: «روزت، نه فقط تمرینت»),
not a page of their own.

**Proposed (Claude, 2026-11-30), for that map:**
- **A file of its own**, `SYSTEM-MAP.md`. The story comes first (one page, which becomes the
  backbone of the website copy), then the journey stage by stage.
- **Every function has four lines:**
  - what it is;
  - which job it does: *deliver the result*, *keep them at 85%*, *prove the result* or
    *bring the next sale*;
  - its status: exists, upgrade or build;
  - which editions have it.

  A function that does none of the four jobs is hidden in that edition, or cut.
- **The map holds the why and the links between parts. It never re-describes the how.** How a
  screen works stays in `PROGRAM-APP.md`, and the first-timer's walk-through stays in
  `docs/record/CLIENT-APP-MAP.md`. The map points at them, so the descriptions can't drift
  apart.
- **A layer above the four doc layers, not a reshuffle of them** (Claude, after looking
  across all 464 docs on 2026-11-30). The layers in `docs/README.md` are built for someone
  building one part, and pre-commit guards hold them together. What's missing is a top-down
  view for a person: products → journey → functions → evidence. That is the system map, and it
  links down into the existing layers.
- **A claims ledger inside the map.** The public claims live in at least five places:
  - `Content/PRODUCT.md` and `Content/HOW-IT-WORKS.md` (last changed 2026-10-17);
  - `Content/CHATBOT-FACTS.md`;
  - `Content/video-my-system-script.md`;
  - the site pages;
  - the ads.

  Each claim gets one row saying which function delivers it and whether that's true today:
  backed, partly, or not yet. `HOW-IT-WORKS.md` promises "a real weekly check-in" every week,
  for example. That can't be true for a self-guided course buyer, so the ledger has to say
  which product each claim is about. Later, a guard can keep the ledger and the pages in step,
  the way `scripts/check_twins.js` does for the app.
- **Four stages his list didn't name yet:**
  - week 0 (the first tests);
  - the finish (the final tests, the verdict, the refund or the next programme);
  - the path from one result to the next, which is what makes it a system;
  - what Amir sees on the coach side.

**Decided (Amir, 2026-11-30):** test demand on Instagram before building. One post per
result, and the saves and messages decide the order.

- **Later: "I want to hit harder."** On court it shows mostly through the serve, and technique
  decides most of that, so it's the result a player is least sure to feel. The course covers
  power in the meantime.
- **Name each product after the problem, not the quality.** Players don't say "I lack power".
  They say "my serve is slow". The products overlap in training, which is good for the engine,
  but each one is sold by the problem it solves.
- **A "which one is mine?" quiz** sends each buyer to the right product. The site's level test
  (`tennis/level-test.js`) is the place to start.
- **Check demand before building.** Three cheap checks:
  - the goals athletes wrote in their intake forms;
  - one Instagram post per problem, to see which gets the most saves and messages;
  - search demand in Farsi and English.

## The shared engine

**Decided (Amir, 2026-11-30):** every product reuses what is already built. A new product is
mostly a new combination of these parts, not a new build.

**Decided (Amir, 2026-11-30): `program.html` is the one app for every product.** If it has a
system, we use it. If the system needs an upgrade, we upgrade it. If it's missing, we build it.

| Part | What it is today | Where |
|---|---|---|
| **The Spine** | one record per exercise: steps, cues, regressions, progressions, alternatives | `public.exercises`, `/spine` skill |
| **The test library** | each test with setup, steps, how to record it, and its **real-change number** | the TPS course's `tests` row in `tps_content` |
| **The education** | lessons, Farsi + English | `tps_content` `learn*` rows, `course_en` |
| **The app** | `program.html` runs every product. The course app (`/tennis/app/`) moves into it. The testing app stays the coaches' tool | [`PROGRAM-APP.md`](PROGRAM-APP.md), [`FARSI-PRODUCTS.md`](FARSI-PRODUCTS.md) |
| **The session log** | every finished session with its log, saved to the server and never lost on the way | `program.html` → `session_history`. The course gets it by moving in |
| **Readiness** | the day's check-in. It changes the day, never the programme (REC-2) | `program.html` |
| **Test results** | a results table on the server, built for the testing app and still empty | `assess_results` (whether to reuse it is open) |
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
8. **Self-reported tests can be gamed.** In a self-guided product the athlete types in both the
   starting and the final number, and a refund pays them to do worse at the end. So a claim
   needs the final test day on video, and Amir checks it against the logs. Someone whose logged
   squat went up 15 kg didn't stay the same athlete.

**Kids (Proposed).** Children improve on jump and sprint tests just by growing, so a growth-only
gain would pass the guarantee without proving anything. That is easy to pass but not honest.
The kids products should promise skills and coordination checks that growth doesn't hand them,
and should keep showing height next to the results (the course already does this for under-18s).

### Pauses

**Decided (Amir, 2026-11-30):**
- Sickness or a trip pauses the programme, for at most 14 days at a time.
- **2 pauses on the course.**
- **Competing is a match week, not a pause.** A competitive player may play a tournament most
  weeks, and a real coach changes the week rather than stopping the programme. The athlete taps
  "I'm competing this week" and gets that week's match version, which counts toward the 85%.
  A pause is only for when they can't train at all, like a long tournament trip. The app never
  asks for their match calendar or ties a session to a weekday (SES-17).

**Today's practice, not the match week (Amir, 2026-12-01).** What happens now, on both
programmes (the personal programme and the course): training stops for 3 days before a
competition, and Amir adds a week to the programme, like a pause. This is what the public site
says since 2026-12-01. The match week above is the decided plan for the results products and
isn't built. **Amir: the competition approach still needs work, on both programmes.** Today's
practice also sits uneasily with SES-17, which the match week was written to keep.

**Proposed (Claude, 2026-11-30):**
- **How many on everything else: one pause for every two months of programme, rounded up.**
  That matches the course's 2, and gives 2 on the 3-month tier and 3 on the 6-month tier. At
  14 days each, the course can stretch by 4 weeks at most.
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
- **The match version keeps what drives the result.** If a match week were only lighter,
  someone who taps it every week would do the light version all course, stay the same, and
  still qualify for a refund. So the match version keeps the short, heavy work (few sets, full
  intensity) and drops the volume and the extra conditioning. A player who competes most weeks
  still improves, the guarantee holds, and match weeks need no limit. What exactly goes in it
  is Amir's call.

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

**Proposed (Claude, 2026-11-30): pick tests whose noise is smaller than the gain.** Rough
estimates, to check with `/sc-research`:

| Test | Typical 16-week gain | Real-change threshold |
|---|---|---|
| a jump | about 5–9% | jump-and-reach: about 11% (5 cm on a 45 cm jump) |
| the 20 m sprint | about 2–4% | hand-timed: about 6% (0.2 s on 3.5 s) |
| the yo-yo | often 20% or more | about 15% (160 m on 1,000 m) |

So the yo-yo and the strength check usually prove a real gain. The jump-and-reach, the sprint
and the spider drill often can't, even when the athlete really improved, and a money-back
promise on them would pay out on programmes that worked. Two fixes:
- **Promise on the tests that can prove it.**
- **Measure what a stopwatch can't.** Timing from phone slow-motion video, frame by frame, is a
  method research has validated for jumps and sprints, precise to about a hundredth of a
  second. Built into the app once, it makes speed and power provable for every product.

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

**Decided (Amir, 2026-12-01): the course costs $25**, one payment, in toman at the day's rate
for players in Iran (it was $17). The testing app's price didn't change.

**Decided (Amir, 2026-11-30):** the course is the first product the guarantee goes on. It has
many tests, and we have to pick the ones related to the promise.

**Proposed: the promise tests.** "General athleticism" is broad, so the promise is broad too:
*a real change on any 2 of the 6 scored tests by week 16*. Claude first proposed "2 of the 4
court tests", but that was too risky. Three of those four have thresholds about as big as a
typical gain, so athletes who really improved could still miss (see *How a result is
measured*). The yo-yo and the strength check usually clear their thresholds, so the risk is
small and the promise is still real. Once video timing is built, the jumps and the sprint can
carry more of the promise.

**Decided (Amir, 2026-11-30):** the course records each finished session with its log, the
way `program.html` does, and the test results are saved on the server.

**Not built yet** (checked 2026-11-30). The course app only loads its content and checks the
login (`tps_content`, `tps_accounts`). It saves nothing about training to the server: the
warm-up ticks are never saved, and tests are written down on paper.

**Decided (Amir, 2026-11-30): the course moves into `program.html`** (see *The shared engine*).
`program.html` already has:
- the session log that never loses a session;
- readiness check-ins;
- the Spine;
- Farsi, right to left;
- reminders;
- the Crew.

What the course needs on top of that:
1. The 16-week path as one programme, with every week and progression visible from day one.
2. The tests, typed into the app and saved to the server. The testing app already has an
   empty results table (`assess_results`) that may do the job.
3. The baseline, the adherence number and the verdict.
4. The smart rules (see *The smart programme* below).
5. The pause button and the activity view.
6. The course's lessons.

**Proposed (Claude, 2026-12-01): what the course has that `program.html` doesn't.** Amir asked for
every idea or system unique to the course, so each gets a home before the move. The full list is
[`docs/record/COURSE-GAP-AUDIT.md`](docs/record/COURSE-GAP-AUDIT.md): about 50 items, each with what
it is, what `program.html` has, and what to build. The headlines:
- **Seven clashes to settle first.** The biggest: every test page says "a weaker result changes
  nothing in the programme", which smart rule 6 contradicts; the course says "nothing is saved" in
  five places; course day names are Farsi, but `program.html` keeps day names English.
- **Missing in `program.html`:** the under-16 version of the whole plan with its teen limits; the
  safety screen; week 0 with two baseline test days, averaged; the test day (ready list, order,
  warm-up, two-day split); typing results in; the real-change numbers; the Yo-Yo player; height for
  under 18s; a choice of main lift; add-ons chosen by tennis days; place and minutes on a day; a
  no-equipment line and a teen line in the Spine; a course demo with server-side locks.
- **Already there, often better:** step by step (Guided), remembering the week (Next up), the 1RM
  calculator (the Ceiling), Farsi digits and the «·» fix, the wrong-clock fix, offline plan.
- **Lessons merge with the Playbook**, not copied: most already exist there as articles.
- **New ideas:** the test day as a Guided session; a verdict on every result from the real-change
  numbers; add-ons offered by tennis days; lessons that appear at their moment; a parent view for
  13–15; the safety gate saved on the server.

**Decided (Amir, 2026-12-01), on the audit's clashes:**
- **Tests don't change the next block**, for now. The programme is pre-written and the roadmap
  can't change mid-programme. *"we will think about it, its part of making the app smarter if
  we can."* The tests show progress; they don't steer the plan.
- **The course saves everything:** the training log, the habits and the rest, to make the
  athlete accountable. Every "nothing is saved" line in the course goes.
- **Day names are English in the course too**, the same rule as `program.html`.
- **Buyers can repeat the course.** It is self-paced and theirs forever.
- **Week 0 comes before week 1** (Amir, 2026-12-01, asked the same day): a short week on the road
  with only the two baseline test days (the five court tests, 2 to 5 days apart, averaged; a third
  day within 7 days if the two are too far apart). It is unlocked with the free taster's week 1.
  The 16 training weeks stay exactly as written.

**Decided (Amir, 2026-12-01), on the move:** buyers lose no function they had; `program.html`
gets different weeks (sets, reps and effort can change week by week, for everyone); 17 weeks in
blocks of 4 with testing at the start, middle and end, every test day with the same warm-up and
instructions; one course, the same copy for everyone, a buyer gets a username; a very good tour for
every athlete; the guarantee needs 85% of the main sessions inside the 17 weeks plus pauses, and
late or slow breaks it. **The plan:** [`docs/record/COURSE-MOVE-PLAN.md`](docs/record/COURSE-MOVE-PLAN.md)
(Proposed: weekly doses, a block as a cycle, the week page, 85% as 41 of 48 core sessions each in
its own week, one master per version, the tour, 12 steps).

## The smart programme: it adjusts like a coach

**Decided (Amir, 2026-11-30):**
- The course is completely self-guided and easy to use.
- The whole 16-week path is clear from day one: every block, every progression, every test
  week, what comes next.
- It is as smart as we can make it. It uses the athlete's logs, readiness check-ins and test
  results to change the programme the way a real coach would.
- **The plan never changes; the doses do.** The cycle shape and the roadmap stay as they are:
  the blocks, the goals, the test weeks, what progresses to what. As much as it can, the app
  changes the volume, the sets, the exercises or the days (never pinned to a weekday, SES-17),
  but never the plan. In Amir's words, that's the difference between being coached and buying
  a predesigned programme. It's REC-2's idea ("Readiness changes the day in three ways, and
  never the programme") applied to everything, and it keeps the path the athlete saw on day
  one true.

**Proposed (Claude, 2026-11-30):**
- **Smart means Amir's own rules, written as code**, not an AI that decides. A rule gives the
  same answer every time, can be tested and explained, and Amir can change it. A guarantee
  needs that. The rules come from the rule index in `.claude/COACHING-PRINCIPLES.md`, and a new
  one goes into the index first.
- **Every change says why, in Amir's voice** (COM-3): "Last week's squat felt easy, so it's
  2.5 kg heavier today." That's what makes it feel like a coach, and it teaches the athlete.
- **The first rules, few on purpose:**
  1. **Load:** logged reps and RPE decide whether the next session's weight goes up, stays or
     comes down. I found no automatic load changes in `program.html` today, so this one is
     new.
  2. **Readiness:** the day's check-in changes the session the way REC-2 already describes.
  3. **Coming back:** after a pause or 7+ days off, the first sessions back are lighter, then
     the plan carries on.
  4. **Pain:** the athlete flags pain, and that exercise swaps to its easier version from the
     Spine or stops. Red flags send them to a professional. Never progress through pain.
  5. **Competing:** a match week gets that week's match version (see *Pauses*).
  6. **Tests:** the week 4, 8 and 12 results shift the next block's emphasis inside the map.
     **Not for now (Amir, 2026-12-01):** the programme is written in advance and the roadmap
     can't change, so a test doesn't change the next block. It's part of making the app smarter
     later, if a way is found.
     Little change on the yo-yo, for example, means more conditioning in the next block.
- **Ship the first rules, then learn.** Every change the app makes is logged where Amir can see
  it in the coach dashboard. Once the first players finish, the data shows which rules helped,
  and the next rules come from that rather than from guessing.
- **What counts toward the 85%** is whatever the app prescribed that day. If readiness turned a
  session into its short version, doing the short version counts as done.
- **Two things stay human in a self-guided product:** red flags (pain that needs a
  professional) and guarantee claims. Everything else is self-serve.

## One app, different shapes

**Asked by Amir (2026-11-30):** can the app look different for different users, for example
with or without the Crew? Whether course buyers join the Crew is not decided.

**Yes, and the app already does it in a small way.** The Crew tab, its card in the guide and
the "What the crew sees" door only appear when `crewOn()` allows it (it's off in the demo
today), and under-13s already get a different profile. A product setting is one more condition
in the same places.

**Proposed (Claude, 2026-11-30):**
- **Each product is an edition:** a small record on the server with the product's name, its
  cover art and which parts are on (Crew, Career Mode, habits, lessons, tests, the guarantee
  tracker, coach messages). Each account points at one edition, and the app reads it at
  sign-in. Same code, different shape.
- **The server decides too, not just the screen.** Hiding the Crew tab isn't enough. The server
  must also keep people out of crews they don't belong to: who sees whose name, face and
  sessions.
- **One look.** An edition changes the name, the art and which parts show. The brand rules
  stay (clay is the only accent, no yellow), so every product is still recognisably Amir's.
- **My lean on the Crew for course buyers:** a crew of their own, made of the people who
  started the same month. They're on the same week, so they cheer each other through the same
  sessions, and that accountability helps them reach 85%. They don't mix with the 1:1 clients.
  It's a switch, so it can wait.

## The accountability view

**Decided (Amir, 2026-11-30):** athletes see their own activity month by month, and are held
accountable by it. Something like this already exists in the habit side (the habits in `program.html`).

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
- How many pauses on the coaching tiers? (Proposed: 2 on 3 months, 3 on 6 months.)
- What goes in the match version? (Amir's call. Proposed: the short, heavy work stays, and the
  volume goes.)
- The Crew for course buyers: on, off, or a crew of their own? (Proposed: their own, by start
  month. It's a switch, so it can wait.)
- What happens to the current course app and the accounts on it?
- Do the course's test results go in the testing app's results table, or a new one?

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
- **2026-11-30**: Amir decided:
  - `program.html` is the one app (use, upgrade or build);
  - the course is self-guided with its whole path clear from day one;
  - the programme adapts like a coach;
  - 2 pauses on the course, and competing counts.

  Proposed: the fixed map with adjustable steps, the rules as code, the first six rules, the
  match week, the video check on claims, and editions (the Crew question answered: possible).
- **2026-11-30**: Amir decided competing is a match week, not a pause. This replaces "competing
  counts as a reason to pause". Proposed: the match version keeps the short, heavy work, so
  match weeks need no limit.
- **2026-11-30**: Amir decided the plan never changes, only the doses do (volume, sets,
  exercises, days): "the difference between being coached or buying a predesigned program".
  Proposed: that as the selling line. Amir: this is still the talking stage; the plan and the
  build come once the ideas are done.
- **2026-11-30**: Amir opened the question of which products to sell, with his candidates for
  the top 5 problems. Proposed:
  - Claude's top 5, and why;
  - choosing tests by their noise against a typical gain;
  - video timing;
  - the course's promise revised to any 2 of the 6 scored tests.
- **2026-11-30**: Amir decided:
  - products are sold as results;
  - demand is tested on Instagram before building.

  Proposed: five result headlines with Farsi drafts.
- **2026-11-30**: Amir said "build it". [`SYSTEM-MAP.md`](SYSTEM-MAP.md) is written: the story, the
  journey with every function's job and status, and the claims ledger (checked against the app
  and the server). This file stays the place for decisions; the map is the place for what exists.
- **2026-12-01**: Amir decided:
  - the course costs $25 (was $17);
  - today's competition practice is written down: 3 days off before a competition, then a week
    added to the programme, like a pause. It sits next to the decided match week, and Amir
    says the competition approach still needs work on both programmes.

  The public site now says these (with his other 2026-12-01 facts: 12 years coaching, $25 per
  cycle in Iran, the app in English and Farsi, no refunds only on the personal programme, the
  weekly update and check-in only on the personal programme). Rows marked in `SYSTEM-MAP.md` 5.
- **2026-12-01**: Amir decided to remove AA Proof completely ("remove everything related to
  proof"). `habits.html`, `proof.html`, `/proof-signup` and their docs and tests are deleted, the
  habit engine (`assets/js/habits-core.js`) is now the one copy, and the home pages show habits as
  a card of the app. Nothing on the server was deleted. See *The system map* above.
- **2026-12-01**: the course gap audit written, Proposed:
  [`docs/record/COURSE-GAP-AUDIT.md`](docs/record/COURSE-GAP-AUDIT.md), with a summary under
  *The first product*.
- **2026-12-01**: Amir decided on four of the audit's clashes: tests don't change the next block
  for now, the course saves the log and habits for accountability, day names stay English, and
  the course is self-paced and theirs forever (they can repeat it). Week 0 asked about.
- **2026-12-01**: Amir decided week 0 comes before week 1: the two baseline test days as their
  own week, unlocked with the taster; the 16 weeks unchanged.
- **2026-12-01**: Amir's decisions on the move (no function lost, different weeks, one copy,
  the tour, 85% inside the window); the move plan written, Proposed:
  [`docs/record/COURSE-MOVE-PLAN.md`](docs/record/COURSE-MOVE-PLAN.md).
- **2026-12-01**: Amir parked the move plan for later ("not today"); his decisions stand, the
  proposals wait as ideas #160–#169 in the idea bank.
