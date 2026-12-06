# The system map: how Amir's system works, end to end

This is the one place to see the whole system: what the athlete goes through from the first
Instagram post to the last test, every function of the app and **why it is there**, and every
claim the business makes in public, with whether it is true today. It is written for Amir, for
a business advisor he shows it to, and for any session about to change a part.

**It holds the why and the connections, never the how.** How a screen works stays in
[`PROGRAM-APP.md`](PROGRAM-APP.md). How a first-timer walks through the app stays in
[`docs/record/CLIENT-APP-MAP.md`](docs/record/CLIENT-APP-MAP.md). Where a file lives stays in
[`MAP.md`](MAP.md). The products, the guarantee and every decision about them are in
[`RESULTS-PRODUCTS.md`](RESULTS-PRODUCTS.md). Each row here points at the file that holds its
details, so nothing is described twice and nothing can drift.

**Keep it true.** Whenever a function ships, changes or is retired, or a public claim is
added, change its row here in the same commit. A function's status is one of:

| Status | Meaning |
|---|---|
| **live** | in the app today |
| **upgrade** | exists, but the results products need more from it |
| **build** | doesn't exist yet |
| **retiring** | being taken out |

## 1. The story

This is the journey in plain words, as the results products will work. It's the backbone the
website, the landing pages and the ads copy from. Where today's app doesn't do a step yet, the
journey in section 4 says so.

> You play tennis or padel, and one thing holds you back. You get tired in the third set, you
> can't reach the drop shot, or your body hurts more every year.
>
> You find Amir on Instagram, through an article or from a friend. A short quiz asks what you
> want most and sends you to the one programme built for that result. Then a form asks about
> you: your game, your body, any pain. That way the programme fits you, and within minutes you
> have your login.
>
> The app opens on your whole plan. You see every block of every week, what each block builds,
> why each exercise is there and how they connect, so you always know where you are and what
> comes next. In week 0 you test yourself. That's your starting line, and the promise starts
> there.
>
> Then you train. Every session tells you what to do, how heavy and why, and you log it in
> seconds. The app reads your logs and how you feel that day, and adjusts the dose the way a
> coach would. The plan never changes. Competing this week? You get the match version. Sick or
> away? You pause.
>
> Around the training, your habits (sleep, steps, protein) fill a ring every day. Your month
> shows every session you did and every one you missed, so you can't fool yourself. You learn
> as you go: nutrition, mindset, and why the training works. Your crew sees your work and
> cheers it, and you cheer theirs. The app congratulates you when you're consistent, beat a
> record or reach a new level. Warm-ups, recovery and extra sessions are always in your
> library.
>
> Every four weeks you test again and watch the numbers move. At the end come your final
> tests. If you did the work and didn't get the result, you get your money back. If you did,
> you have the proof, and the next result is waiting.

## 2. One app, one system, many products

Every product runs on the same app, `program.html`. A product is an **edition**: its name, its
art, its plan and the parts it switches on. The products, their promises and the guarantee are
in [`RESULTS-PRODUCTS.md`](RESULTS-PRODUCTS.md). The column names used in section 4 are:

| Column | Product | Status |
|---|---|---|
| **1:1** | individual coaching (Amir writes every cycle) | live |
| **Course** | An Athlete in 16 Weeks (TPS, self-guided) | live as a separate app, moving into `program.html` |
| **Results** | Built to Last, Fresh in the Third Set, Every Ball Is Yours, Confident Movers | planned |

## 3. The four jobs

Every function does at least one of four jobs. A function that does none of them is hidden in
that edition, or cut.

| Job | The question it answers |
|---|---|
| **Result** | does it help the athlete get the result they paid for? |
| **85%** | does it keep them doing the work (the guarantee's condition)? |
| **Proof** | does it show, to them and to Amir, that the result came? |
| **Next** | does it bring the next sale (renewal, the next product, a referral)? |

## 4. The journey, stage by stage

Each table lists the functions at that stage:
- **For the athlete:** what it does for them.
- **Job:** which of the four jobs it does.
- **Status:** live, upgrade, build or retiring.
- **Products:** where it belongs. *all* means every edition. *open* means the edition switch
  isn't decided.
- **Details:** the file that explains how it works.

`PA nn` means section nn of [`PROGRAM-APP.md`](PROGRAM-APP.md). `CD nn` means section nn of
[`COACH_DASHBOARD.md`](COACH_DASHBOARD.md). The inventory was taken from the docs on
2026-11-30, not checked line by line in the code.

### 4.1 Find

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Instagram (carousels, reels, ads) | meets Amir and the problem he solves | Next | live | all | `Content/DESIGN-ATLAS.md` |
| Articles, English and Farsi | answers a real question; each is also a course lesson | Next, Result | live | all | `docs/rules/seo.md`, `Content/CONTENT-PARITY.md` |
| Website chatbot | answers questions from one facts file | Next | live | all | `Content/CHATBOT-FACTS.md` |
| "Which one is mine?" quiz | sends them to the one programme for their result | Next | build (start from `tennis/level-test.js`) | Results, Course | [`RESULTS-PRODUCTS.md`](RESULTS-PRODUCTS.md) |
| Instagram demand test | one post per result; saves and messages pick the order | Next | build (decided) | Results | `RESULTS-PRODUCTS.md` |

### 4.2 Choose and tell us

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Apply forms (price before the form) | where you live, then the price in toman or dollars, then two doors | Next | live | 1:1 | `docs/rules/site.md` |
| Intake | their game, body and pain become the brief the programme is built from | Result | live (Amir runs `/athlete-intake`) | 1:1 | `.claude/skills/athlete-intake/` |
| Course purchase and account | buys the course and gets an account | Next | live in the course app (`tps_accounts`) | Course | `FARSI-PRODUCTS.md` |
| Details form for self-guided products | the facts the smart rules need (age, pain, experience) | Result | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Leads in the coach dashboard | Amir sees applications, free sign-ups, referral codes, chats | Next | live | coach | CD 02 |

### 4.3 Get in

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Login | Amir creates username and password in `coach.html` | — | live, but **upgrade** for products sold at scale: payment must create the login by itself | all | `docs/rules/server-and-data.md` |
| Sign in, Welcome, First Serve | the first 14 days: first session, Home Screen, notifications, crew, photo | 85% | live | all | PA 55 |
| Install ask, offline open, new-version note | the app works like an installed app, even with no signal | 85% | live | all | PA 11, PA 12, PA 43 |
| Language switch | the same app in English or Farsi, right to left | Result | live | all | `docs/rules/farsi-app.md` |

### 4.4 Week 0: the starting line

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Baseline tests | two test days averaged, typed into the app, saved to the server | Proof | build (course tests are on paper today; `assess_results` exists, empty) | Course, Results | `RESULTS-PRODUCTS.md` |
| Strength baseline | estimated 1RM from logged sets, "Test 5RM" prompts | Proof | live | all | PA 47 |

### 4.5 Understand the plan

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Game Plan road | every cycle: done, active, up next, locked | Result | live; **upgrade** for the course: every week and progression of 16 weeks visible from day one | all | PA 18, PA 51 |
| Week note (front page) | Amir's rule for the week, with his name and photo | Result | live | 1:1 | PA 03 |
| Quality chips | each day says what it builds (Strength, Brakes, Spring) | Result | live | all | PA 07 |
| "Why your plan looks like this" and "Why am I doing this?" | the reason for each exercise | Result, 85% | live | all | PA 08 |
| About sheet (ⓘ) | purpose, steps, cues, easier and harder versions, your history | Result | live | all | PA 06, PA 15 |
| Between cycles | "Cycle complete" and a teaser of what comes next | Next | live | 1:1 | PA 18 |

### 4.6 Train

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Day view and session bar | Start, Pause, a clock that survives closing the app and midnight | Result | live | all | PA 31, PA 13 |
| Exercise card | coach note, video, cues, sets, rest | Result | live | all | PA 36, PA 30, PA 02 |
| Log a set | kg (or lb or plates), reps, RPE | Proof | live | all | PA 09, PA 47 |
| Last time on the card | last session's weight in each empty box | Result | live | all | PA 05 |
| Guided mode and rest timer | one set at a time, timed rest, alerts when the app is hidden | 85% | live | all | PA 37, PA 32 |
| Finish card and outbox | rate, note, send; the report waits on the phone until the server has it | Proof | live (no finished session is ever lost) | all | PA 38, PA 11 |
| Rest games | four games for the rest between sets | 85% | live | all | PA 33–35 |
| First-session hints, two-tap deletes | nothing confusing, nothing lost by accident | 85% | live | all | PA 39, PA 44 |

### 4.7 Adjust like a coach

The plan never changes; only the dose does (Amir, 2026-11-30). In 1:1 Amir makes these calls
himself, through the programme editor in `coach.html`. In the self-guided products the app
makes them, by Amir's rules.

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Readiness check and today's targets | five questions; a low day eases the RPEs, not the programme (REC-2) | Result, 85% | live | all | PA 04 |
| Week-note limits | an RPE cap or one set fewer in a note week | Result | live | 1:1 | PA 03 |
| Load rule | logged reps and RPE move the next weight up, keep it, or bring it down | Result | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Coming back | lighter first sessions after a pause or a week off | Result | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Pain swap | the exercise swaps to its easier Spine version or stops; red flags go to a professional | Result | build (the Spine already holds the easier versions) | Course, Results | `RESULTS-PRODUCTS.md` |
| Match week | "I'm competing this week" gives the match version; it counts toward 85% | Result, 85% | build (decided) | Course, Results | `RESULTS-PRODUCTS.md` |
| Pause | up to 14 days, 2 on the course; stops the clock, deletes nothing | 85% | build (decided) | Course, Results | `RESULTS-PRODUCTS.md` |
| Test-led emphasis | week 4, 8 and 12 results shift the next block's emphasis inside the plan | Result | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Every change says why | one line in Amir's voice | 85% | build | Course, Results | `RESULTS-PRODUCTS.md` |

### 4.8 Live it: habits

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Today card and the ring | the session and the day's habits as one list; level in the ring | 85% | live | all | `docs/rules/habits-in-app.md`, PA 52 |
| Habits page | 5 fixed, the ones they chose, up to 3 of their own | 85%, Result | live | all | `docs/rules/habits-in-app.md` |
| Steps with Court Log credit | tennis, padel and runs count toward their personal Steps number | 85% | live | all | `docs/rules/habits-in-app.md`, PA 62 |
| "Played today?" | after 5 pm, saves the day's match in one tap | Proof | live | all | `docs/rules/habits-in-app.md` |
| Reminders | two daily reminders once the phone allows | 85% | live | all | `docs/rules/push.md` |
| AA Proof (`habits.html`, `proof.html`) | the old free habit app | — | **deleted 2026-12-01** (Amir); the habits are a feature of the app, above | — | `docs/rules/habits-in-app.md` |

### 4.9 See it: accountability

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| This Week day cards | every day of the week: not done, in progress, done | 85% | live | all | PA 16, PA 25 |
| Your weeks | the cycle as a grid of days; tap a day for its detail | 85%, Proof | live | all | PA 62 |
| Hold Serve | weeks held in a row | 85% | live | all | PA 20 |
| Month-by-month activity view | every month, every session done or missed, against the 85% line | 85%, Proof | build (decided). *Your weeks* covers one cycle only | all | `RESULTS-PRODUCTS.md` |
| Guarantee tracker | where they stand on 85% and on the promise tests, pauses left | 85%, Proof | build | Course, Results | `RESULTS-PRODUCTS.md` |

### 4.10 Learn

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Playbook | articles by category inside the app | Result | live | all | PA 46 |
| Course lessons | the TPS lessons: training, nutrition, recovery, mindset | Result | live in the course app; **upgrade**: move into `program.html` | Course, Results | `FARSI-PRODUCTS.md` |
| Exercise library | the whole Spine, searchable | Result | live | all | PA 06 |

### 4.11 Belong: the crew

The crew is a switch already (`crewOn()`). Whether course and results buyers get it, and
whose crew, is open.

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Crew tab and the Bell | the feed, the week band, the season board | 85% | live | 1:1; open | PA 24 |
| Posts, hearts, replies | share a session or a photo for 7 days; react; reply | 85% | live | 1:1; open | PA 24, PA 59 |
| Player Page, faces, cheers, Inbox | each member's page; a cheer once a day | 85% | live | 1:1; open | PA 54, PA 58 |
| Weekly Toss, Mailbag, Monthly Open | a vote, a question to Amir, a monthly challenge | 85% | live | 1:1; open | PA 58, CD 07 |
| Bring a partner | a code: 10% off for the friend and 10% off their next cycle | Next | live | 1:1; open | PA 55 |

### 4.12 Celebrate

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Level and the four numbers | weeks held, sessions, personal bests, comebacks | 85% | live | all | `docs/rules/career.md`, PA 23 |
| Achievements cabinet | every achievement as an emblem | 85% | live | all | PA 56 |
| Moments and share cards | a big moment for every win, plus an Instagram card | 85%, Next | live | all | PA 19, PA 50 |
| Personal records | a new best, graded | Proof, 85% | live | all | PA 47 |

### 4.13 Extras: warm up, recover, add more

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Library sessions | ready-made workouts; Mark as done tells Amir | Result | live | all | PA 46 |
| Week-done extra | a short Library session once the week is done | 85% | live | all | `docs/record/CLIENT-APP-MAP.md` |
| Recovery: Footprint, The Last Word, Matched Pair, Day Two, Back-to-Back | how big the day was, tonight's lines, the matching recovery session | Result | live | all | `docs/rules/recovery.md` |

### 4.14 Prove it

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Progress cover and wins | sessions done and effort-matched wins this cycle | Proof | live | all | PA 17, PA 51 |
| Personal records and body weight | estimated maxes; a weight chart (never scored) | Proof | live | all | PA 47, PA 48 |
| Test weeks 4, 8, 12, 16 | the promise tests again, against the baseline | Proof | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Video timing | sprints and jumps timed from slow-motion video | Proof | build (proposed) | Results | `RESULTS-PRODUCTS.md` |
| Pooled results for ads | "players who did the work improved by…" | Next | build (decided) | all | `RESULTS-PRODUCTS.md` |

### 4.15 The finish

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Cycle report | a WhatsApp report of the cycle, and Amir's coach-only debrief | Proof, Next | live (Amir runs `/cycle-report`) | 1:1 | `.claude/skills/cycle-report/` |
| Final tests and the verdict | 85% and the promise tests decide it | Proof | build | Course, Results | `RESULTS-PRODUCTS.md` |
| Money back, or a free next programme | in their own currency; their choice | Next | build (decided) | Course, Results | `RESULTS-PRODUCTS.md` |

### 4.16 The next result

| Function | For the athlete | Job | Status | Products | Details |
|---|---|---|---|---|---|
| Next-cycle teaser and notice | what the next cycle brings; a push when it's ready | Next | live | 1:1 | PA 18, `docs/rules/push.md` |
| The path between products | Built to Last leads to Fresh in the Third Set, and so on | Next | build | Results | `RESULTS-PRODUCTS.md` |

### 4.17 The coach side (`coach.html`)

| Function | For Amir | Job | Status | Details |
|---|---|---|---|---|
| Today | who needs him, Courtside, today's habits | 85% | live | CD 03 |
| Athletes and The work | prescribed against done, readiness, load (ACWR), records, weight | Proof | live | CD 04–06, CD 12 |
| Programme editor | edit a live programme, with version history and restore | Result | live | CD 05 |
| Exercises (the Spine) | write and approve exercises | Result | live | CD 02 |
| Crew, Leads, Library, Buyers | moderation and the Open; applications; Library done; course buyers | Next, 85% | live | CD 02, CD 07 |
| Tools | coaching logs, a manual weekly Backup, the doorbell (a push per workout or application) | — | live | `coach.html` |
| Erase a person | a full erasure with a receipt | — | live | CD 07 |
| On track for 85% | who's on track, who's slipping, who may claim | 85% | build | `RESULTS-PRODUCTS.md` |
| Every change the app made | the smart rules' log, to check and improve them | Result | build | `RESULTS-PRODUCTS.md` |

## 5. The claims ledger

Every concrete public claim, and whether the system backs it today. The claims were collected
on 2026-11-30 from these sources:
- the English and Farsi sites and their apply forms;
- the course and testing-app pages;
- `proof.html`;
- the terms;
- the 58 article footers;
- `Content/PRODUCT.md`, `Content/HOW-IT-WORKS.md` and `Content/CHATBOT-FACTS.md`;
- the "How I Coach" video script;
- the five course ad drafts.

Line numbers are as they were that day.

| Verdict | Meaning |
|---|---|
| **backed** | the app or the server shows it |
| **partly** | true in part, or only for some products |
| **not true** | the system doesn't do it |
| **stale** | it describes something retired or changed |
| **ask Amir** | it's about his practice, which only he can confirm |
| **rule conflict** | it contradicts one of his own coaching rules |

### 5.1 Fix first: not true, stale or in conflict

| Claim | Where | Verdict | Why |
|---|---|---|---|
| "Every exercise has a video" «هر حرکت یه ویدیو هست» | `index-fa.html` 49, 648, 786, 806 | **not true** | 233 of the 453 published exercises have no video (server, 2026-11-30). The English site and the chatbot say "where there is one", which is right. **Amir, 2026-12-01: keep "every exercise has a video".** He is uploading every day and expects every exercise to have one by about 2026-12-08, so the Farsi site keeps its wording. Until then the claim runs ahead of the app; recheck the count after 2026-12-08 |
| "You get a demo video" for every exercise | `Content/video-my-system-script.md` 139 | **decided 2026-12-01; recheck after about 2026-12-08** | Amir: "change it to all the exercises have videos, im uploading everyday, its finished in a week". The script, `Content/HOW-IT-WORKS.md`, `Content/PRODUCT.md` and the chatbot facts now say every exercise has a demo video. Recheck on the server after about 2026-12-08: count the published exercises with no video (233 of 453 on 2026-11-30) |
| "Used by 1000+ competitive players" | `index.html` 1043 | **not true as worded** | Amir has coached 1000+ players, but the app hasn't been used by 1000+. Elsewhere it says "coached", which is right. **Fixed on the site 2026-12-01:** "has coached 1000+" |
| "A private link" to the app | `Content/HOW-IT-WORKS.md` 104, video script 130 | **fixed 2026-12-01** | both now say username and password (private links were retired on 2026-09-07) |
| "Your coach is one message away inside the app" | video script 174 | **fixed 2026-12-01** | the script now says one WhatsApp message away, with the button in the app |
| AA Proof as a live, free habit app with a hand-made login | `proof.html`, `Content/CHATBOT-FACTS.md` 115–125 | **fixed 2026-12-01** | Amir: "remove everything related to proof … its gonna be part of our app capability". `habits.html`, `proof.html`, `/proof-signup` and their docs are deleted; old links land on `program.html` and the home page (`404.html`). The chatbot says the free tracker has closed; `CLAUDE.md` no longer calls it the funnel. The site shows habits as one card of the app on both home pages ("The Other 23 Hours" / «روزت، نه فقط تمرینت»). No server table was deleted: none held a free user |
| The product brief and "How It Works": four tabs, no crew, habits or career | `Content/PRODUCT.md`, `Content/HOW-IT-WORKS.md` (2026-10-17) | **fixed 2026-12-01** | both rewritten from section 4: five tabs, the Crew, habits on Home, Career, Recovery, the language switch, price before the form. The chatbot's app section too (`Content/CHATBOT-FACTS.md`; **not yet deployed**: `site-chat` still runs the old facts until it is redeployed) |
| Match tier: "the plan follows your tournament schedule" | `index.html` 1399–1401, `form.html` 711 | **rule conflict** | SES-17: the gym week is never built around the sport schedule. The match week (section 4.7) is the version that keeps to the rule. **Fixed on the site 2026-12-01:** replaced, in `index.html` (tier, FAQ, JSON-LD), `form.html` and `form-fa.html`, by today's practice (Amir): 3 days off before a competition, then a week added, like a pause. Amir: it still needs work on both programmes |
| "No refunds once I've started your programme" | `index.html` 1673, `index-fa.html` 807, `terms.html` 141 | **true today; must change** | the results products promise money back. The terms and these lines change on the day the guarantee goes live. **Fixed on the site 2026-12-01:** Amir: no refunds applies only to the personal programme; `terms.html`, `terms-fa.html` and both home pages say so |
| The course is "the same for everyone, it doesn't change per person" | `tennis/index.html` 201, 207 | **true today; will change** | the course becomes adaptive inside `program.html` |

### 5.2 Practice claims only Amir can confirm

These are about what Amir does, not what the app does. Each needs his yes. The ones marked
**1:1 only** must never appear where a course or results buyer reads them.

**All answered 2026-12-01** (the table at the end of `Content/HOW-IT-WORKS.md`). The content docs,
the video script and the chatbot facts follow them. What the public pages still need is listed in the
rows below.

| Claim | Where | Verdict | Note |
|---|---|---|---|
| "Adjusted every week" / "updated every week" | `index.html` 1327, `index-fa.html` 507/611/629/813, every article footer (58 pages), the chatbot, `Content/HOW-IT-WORKS.md` | **ask Amir; 1:1 only** | the app changes the *day* from readiness on its own (REC-2). A cycle is written for 5 weeks, so "every week" has to mean Amir's weekly review. The article footers say it on 58 pages to every reader, including future course buyers. **Fixed on the site 2026-12-01:** Amir: weekly is for the personal programme only. The footers now say "on the personal programme"; the home pages sell only that programme |
| A real weekly check-in, 4 a month, by call or WhatsApp | `index.html` 1357, `Content/HOW-IT-WORKS.md` 140, the chatbot | **ask Amir; 1:1 only** | Amir (2026-12-01): only for people who pay for the personal programme. Kept where the text is about it |
| "Before you get hurt, you get a message from me" | `Content/HOW-IT-WORKS.md` 134, `index-fa.html` 612 | **backed as Amir's practice; 1:1 only** | Amir (2026-12-01): yes, when he watches the dashboard and sees something that may get them injured, he messages them. Nothing sends an alert by itself. **Build later:** the app gives the athlete a note when a number goes past a limit (Amir: "we make the app smart") |
| "I also run a movement screen" | `index.html` 1305 | **not true** | Amir (2026-12-01): "i dont run a movement screen". `index.html` 1305 must drop it |
| Intake call of up to 30 minutes, or a WhatsApp talk | `index.html` 1305/1355, the chatbot | **answered; 1:1 only** | Amir (2026-12-01): a call or chat messages, however the athlete prefers. The chatbot and docs say so; `index.html` 1305/1355 should too |
| Reply within 48 hours; programme in the app within 48 hours of paying; usually replies within 24 hours | `index.html` 1719/1722, `form.html` 700, `form-fa.html` 317 | **answered** | Amir (2026-12-01): messages usually within 6 hours, applications within 24 hours, the programme in the app within 48 hours of paying (personal programme); the course: everything within 6 hours. The chatbot facts say so; the pages, the forms and the chatbot's fallback line in `site-chat/index.ts` ("usually within 24 hours") need the new times |
| Works with your tennis coach and shares the load | `index.html` 1689 | **not true for clients** | Amir (2026-12-01): "that was only for academies, not our clients". Dropped from the chatbot; `index.html` 1689 must drop it |
| Injury: the programme changes straight away | `index.html` 1693, `index-fa.html` 812 | **partly** | Amir edits live programmes (`/program-edit`). There's no automatic change today; the pain swap is planned (section 4.7) |
| Performance report | `index.html` 1358 | **backed** if it means the cycle report (`/cycle-report`) | |

### 5.3 Backed by the app

| Claim | Where | Evidence |
|---|---|---|
| A private app on the phone, installed from the browser | `index.html` 1444, `index-fa.html` 645 | PA 43; sign-in |
| What you log reaches your coach straight away | `index.html` 1444/1467, `index-fa.html` 649–652 | `session_history`, coach.html The work, the doorbell |
| A readiness check before each session; the session adapts; the coach sees it | `index.html` 1459, `index-fa.html` 650 | PA 04 |
| Weight and RPE per set; session timer and rest timer; rate and send | `index.html` 1467 | PA 09, PA 31–32, PA 38 |
| Sets, reps, RPE, tempo, rest, cues; last time and history one tap away | `index.html` 1477 | PA 36, PA 05, PA 06 |
| "Nothing without a reason": every exercise's reason | `index.html` 1327, `index-fa.html` 504 | PA 08, the About sheet |
| Free Sessions and the Playbook at no extra cost | `index.html` 1559–1581, `index-fa.html` 669–674 | PA 46 |
| A live demo with no sign-up | `index.html` 1448 | `program.html?client=demo` |
| Whole plan mapped up front, each cycle's details as it starts | `index.html` 1316 | the Game Plan road (PA 18) |
| Course: 16 weeks, 4 blocks, 7 tests in week 0 then every 4 weeks, offline | `tennis/index.html` 100, 135–140 | `tps_content` (`tests`, `programme`); `FARSI-PRODUCTS.md` |
| Credentials, 1000+ players coached, testimonials | `index.html` 1043–1279, `index-fa.html` 505–766 | Amir's own record (not something the system can show) |

### 5.4 Where the sources disagree with each other

1. **Programme length:**
   - "5 cycles of 5 weeks" (`index.html` 1316, `index-fa.html` 813, the chatbot);
   - "six months" (`Content/HOW-IT-WORKS.md` 70, the video script);
   - the tiers sell 1, 3 or 6 cycles.

   *2026-12-01: the content docs, the script and the chatbot now say one thing: cycles of 5
   weeks, the whole road mapped up front (the chatbot: "usually 5 cycles"), bought 1, 3 or 6 at a
   time, one at a time in Iran. "Six months" is gone. The site lines are unchanged.*
2. **Years coaching:** 12 on the main sites, "7+" on `tennis/index.html` 191 and
   `tennis-testing/index.html` 210. **Fixed 2026-12-01:** 12 everywhere (Amir).
3. **Iran price unit:** "per cycle (5 weeks)" on the site, but the ad drafts say "$25 a month"
   and "about $100 for 16 weeks". By the site's own unit, 16 weeks is about $80. **Amir (2026-12-01):** per cycle. The site already says so; the ads are `product-docs-refresh`'s. *Fixed 2026-12-01 in `Content/tps-ads/` (ad 05, its board, the
   README): 3 cycles = 15 weeks = $75 against the course, now $25 (Amir, 2026-12-01; it was $17, and the
   content docs and chatbot facts say $25 too). The new Farsi lines are drafts for Amir's read.*
4. **Course lessons:** 30 on the course page, 22 in the ad drafts. *Fixed 2026-12-01: the server
   has 30 (`tps_content`, learn to learn-5: 3 + 5 + 7 + 11 + 4); ad 05 now says 30.*
5. **Application length:** 3 minutes on the site and forms, five minutes in "How It Works" and
   the script. *Fixed 2026-12-01: about 3 minutes in the content docs and the chatbot.*
6. **Language:** the Farsi home says "the app is English for now" (`index-fa.html` 815). The app
   has been in Farsi since stage110, and the apply form offers it. **Fixed 2026-12-01:** both home
   pages say the app is in English and Farsi.
7. **Toman figure:** `Content/CHATBOT-FACTS.md` 161 says never print a toman amount (it moves
   with the rate), but `index-fa.html` 782/806 and `form-fa.html` 316 print about 7,500,000 (Amir, 2026-12-06; 6,700,000 before).
   *Checked 2026-12-01: not a conflict any more. Since 2026-11-19 the facts file gives the bot
   that one figure (Amir: "hodude 6.700.000 toman") and forbids working out any other, which
   matches the pages.*
8. **What the Iran price includes:**
   - the Farsi price card lists weekly updates and monitoring, but no check-in, report or
     intake call;
   - the English tiers list all of those;
   - `form.html` 706 says weekly check-ins.
9. **The Farsi job title:** «مربیِ بدنسازیِ حرفه‌ای» in the brief and the Farsi form;
   «مربیِ بدنسازیِ تنیس و پدل» on the live pages. *2026-12-01: the brief now follows
   `Content/DESIGN_SYSTEM.md` §10: «تنیس و پدل» on the website, «حرفه‌ای» in social content. The
   Farsi form is unchanged.*

**Every claim of the results products is "not yet"**: money back, the adaptive course, the
quiz, the video timing and the activity view. None of it goes on the site, in an ad or in the
chatbot before it's live in the app. That's the rule that stops the site claiming more than
the app does.

## 6. What the map shows is missing

What the journey and the ledger say has to happen, grouped. The order is for Amir to decide.

- **Fix the claims (no building):**
  - the Farsi video promise;
  - "used by 1000+";
  - ~~the stale product brief, "How It Works" and the video script~~ (done 2026-12-01; the
    practice claims in them wait on Amir, 5.2);
  - the years;
  - ~~the Iran price unit in the ads~~ (done 2026-12-01);
  - the Farsi app-language line (`index-fa.html`; the chatbot facts are done);
  - ~~the toman figure~~ (not a conflict, 5.4);
  - redeploy `site-chat` so the bot says the new facts;
  - the article footers' "updated every week" for non-1:1 readers;
  - the Match tier's tournament line (SES-17).
- **Decide:** ~~AA Proof's free door~~ (closed 2026-12-01); the practice claims in 5.2.
- **Build for the course:** the move into `program.html`, the 16-week path view, baseline and
  test weeks, the smart rules, pause and match week, the month view, the guarantee tracker,
  the lessons, and the verdict at the finish.
- **Build for selling at scale:** a login made automatically by payment (today Amir creates
  each one by hand), the quiz, the details form, and the editions.
- **A business risk:** there are no automatic backups (the free Supabase plan). Once money back
  depends on the session logs, those logs are the evidence in any claim, and there is one copy.
  A paid plan with backups belongs in the budget before the guarantee goes live.

## 7. Docs that disagree with each other

Found while building this map. Each is a doc to correct, not a fact about the app:
- `docs/record/CLIENT-APP-MAP.md` (2026-10-11) predates the Centre Court redesign. Its tab
  names and the "Game Plan" tab are old. It's a record, so it stays as it was, but nothing
  should take today's app from it.
- `COACH_DASHBOARD.md` section 16 (the Players' Lounge) says "not live". PA 54 says it went
  live (stage96 and 97).
- `career/CAREER_MODE.md` section 01 says round 5 is "NOT BUILT". PA 23 and PA 56 describe it
  as built.
- ~~`CLAUDE.md` calls AA Proof the top of the funnel, while its own read-list says AA Proof is
  being retired (see 5.1).~~ Fixed 2026-12-01: AA Proof is deleted and `CLAUDE.md` says habits are part of the app.
- ~~`Content/PRODUCT.md` table row 17 still says the Farsi audience is general fitness.~~ Fixed
  2026-12-01: the brief says tennis and padel for the Farsi site and Instagram.

## 8. Where everything else lives

| You want | Open |
|---|---|
| the products, the guarantee, every decision about them | [`RESULTS-PRODUCTS.md`](RESULTS-PRODUCTS.md) |
| where any file is | [`MAP.md`](MAP.md) |
| how an app feature works | [`PROGRAM-APP.md`](PROGRAM-APP.md), [`COACH_DASHBOARD.md`](COACH_DASHBOARD.md) |
| the rules nothing may break | [`CLAUDE.md`](CLAUDE.md), then `docs/rules/` ([`docs/README.md`](docs/README.md)) |
| the coaching rules | [`.claude/COACHING-PRINCIPLES.md`](.claude/COACHING-PRINCIPLES.md) |
| the data's shape | [`SCHEMA.md`](SCHEMA.md) |
| the chatbot's facts | [`Content/CHATBOT-FACTS.md`](Content/CHATBOT-FACTS.md) |
