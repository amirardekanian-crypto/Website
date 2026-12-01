# The TPS course moving into `program.html`: what the course has that the app doesn't

**Written 2026-12-01 by Claude, for Amir. Everything here is Proposed. The decisions are Amir's.**

Amir asked (2026-12-01): *"extract what idea or system was unique to tps course that wasnt there on
the program.html so when we move, we have to create something to fill in for that in program.html,
if you came up with new ideas or better ways, let me know"*.

The decisions this audit serves are in [`RESULTS-PRODUCTS.md`](../../RESULTS-PRODUCTS.md) → *The first
product*: the course moves into `program.html`, becomes self-guided and adaptive (the plan never
changes, only the dose does), saves every session and test on the server, and carries the money-back
guarantee.

**Read for this (read-only, nothing changed):** `FARSI-PRODUCTS.md`; `tennis/app/app.js` (every view,
step-by-step mode, the tour, the guide, the Yo-Yo player, the 1RM calculator, sign-in and the offline
copy); `tennis/level-test.js`; every `tps_content` row on Supabase (start, programme 1–4, tests,
learn 1–5, exercises 1–5, library, manifest) and `course_en`; `SYSTEM-MAP.md` section 4; the
`program.html` line map, `SCHEMA.md`, `docs/rules/farsi-app.md` and the program.html code where a
claim needed checking.

**Size:** S = under a day · M = 1 to 3 days · L = more than 3 days. Days are Claude build days,
with the checks, not counting Amir's review.

---

## 1. Settle these first: where the course and the new plan disagree

These are not gaps to fill. They are places where the course's own text, or a `program.html` rule,
contradicts what Amir decided on 2026-11-30. Each needs Amir's word before the build.

| # | The clash | Why it matters | Proposed |
|---|---|---|---|
| C1 | **Every test page says "a weaker result changes nothing in the programme"** (`clearChange` on all 5 court tests). The smart programme's rule 6 says the week 4, 8 and 12 results shift the next block's emphasis. | The course promises the opposite of the new rule. | **Decided (Amir, 2026-12-01): tests don't change the next block for now**; the roadmap can't change mid-programme. The line stays true and stays. Rule 6 waits for a way to make the app smarter. |
| C2 | **The course says "nothing is recorded or saved"** in five places: the Start intro, the test day, every results sheet, the end of step by step, the Yo-Yo card. | The decided course saves every session and test. | **Decided (Amir, 2026-12-01): the course saves the training log, habits and everything, for accountability.** Every one of those lines goes. The new line says what is saved and who sees it. |
| C3 | **Day names in Farsi vs English.** The course's sessions are Farsi («باشگاه A · قدرت و توان»). `program.html`'s rule (Amir, 2026-11-22) keeps every day and cycle name in English. | A Farsi-only buyer meets English day names for the first time. | **Decided (Amir, 2026-12-01): English in the course too.** The Farsi meaning rides on the quality chips and the place (gym, court, home). |
| C4 | **Voice.** The course's text is written to the buyer mostly as شما already, but the shell and many older lessons use تو. `program.html`'s rule since 2026-11-21: new Farsi is شما, old text is never rewritten. | Two voices on one screen. | Content moved as it is counts as old text (not rewritten). Only the new shell words follow شما. |
| C5 | **"Buy once, keep it" vs a programme that ends.** The course opens offline forever and never expires. `program.html` is built around cycles that finish and a next cycle. | What happens on day 1 after week 16: does the buyer keep the 16 weeks to repeat? | **Decided (Amir, 2026-12-01): they can repeat it; it is self-paced and theirs forever.** Proposed: a repeat starts a new run with a new baseline, and the guarantee counts only the first run. |
| C6 | **The course has no week 0 in the plan.** The baseline (two test days, 2–5 days apart) lives only in the test pages. | The guarantee rests on the baseline, and today nothing walks the buyer into it. | **Decided (Amir, 2026-12-01): week 0 comes before week 1**, with only the two test days, unlocked with the taster's week 1. The 16 weeks stay as written (item T1). |
| C7 | **The test week replaces session B; the strength check sits inside session A.** Test day takes the court session's slot in weeks 4, 8, 12 and 16; the RM test is a set in session A, not on test day. | Adherence (85%) must count a test day as a session done, and the RM inside A as part of A. | Say so in the adherence rule: a test day is a session; a test day done counts. |

---

## 2. The gap list

Status in `program.html`: **exists** · **partly** · **missing**. Pointers are `PA nn` (a section of
[`PROGRAM-APP.md`](../../PROGRAM-APP.md)), a function in `program.html`, or a `SCHEMA.md` field.

### 2.1 The plan's shape

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **16 weeks, 4 blocks of 4** | Build, Develop, Express, Transfer (weeks 1–4 … 13–16). Each block has a name, a goal line and a picture; its last week is a light test week. The buyer sees the whole road on one screen. | **partly.** The Game Plan road shows cycles (PA 18, PA 51) and *Your weeks* shows one cycle's weeks (PA 62). No screen shows all weeks of all blocks, each one tappable, from day one. | A block maps onto a cycle (`cycles[]`: name, weeks, focuses). Upgrade the road so a self-guided edition shows every week as a tile under its block (the course's four-shelf screen is the model), with the test weeks marked, and every week opens before it is reached (read-only). This is already on the list as "every week visible from day one". | M |
| **Week title and week note** | Each week has a short title («هفتهٔ ۳ · اوج بلوک ۱») and Amir's line for the week («هفتهٔ ۱ برای یادگیری حرکت‌ها…»). | **exists.** `cycles[n].weekNotes` (PA 03). | Move the 16 notes into `weekNotes`. A week *title* has no field: add `weekNotes[n].title`, or put it in the note's first line. | S |
| **Two versions of the whole plan: 16+ and under 16 (13–15)** | Every week has `plans.adult` and `plans.u16`: the same sessions, with teen limits (RPE ≤ 7, never under 6 reps, 1–2 kg med ball, box ≤ 30 cm and step down, no depth jumps, no max test). The buyer picks once on the phone; a player who turns 16 switches at the next block, never mid-block. | **missing.** One programme per athlete. `under13` exists only to hide the crew photo and pages (`crewMe().under13`). | Write the u16 plan as its own programme (the course already has both versions written), and choose it at sign-up from the age the buyer gives (no switch on the phone: the server holds the version). The "switch at the next block" rule becomes a coach.html action or an automatic switch on the block's first day. | M |
| **Session letters and places** | Three core sessions every week: Gym A, Court B, Gym C, each with a place (gym, court, home) and minutes (up to ~75). | **partly.** Days have names, a quality chip (PA 07) and `optional`. No place and no planned minutes on a day; the Library has `duration`. | Add `place` and `minutes` to a day (`SCHEMA.md` → days), drawn on the day card and in the week view. The course's three session-room pictures become the day banners. | S |
| **Add-on sessions with a guide** | Three optional add-ons each week (+ Court endurance, + Speed and agility, + Robustness and mobility, 22–50 min), each saying who it is for. A guide picks how many by tennis days a week: 1–2 days → up to 3, 3 days → up to 2, 4+ days → 1 (robustness first). Never two gym sessions a day; speed at least 48 h from Court B. | **partly.** `optional: true` days exist (stage109) and count as bonus, never as plan days. Nothing says which or how many, and no "who it is for" line. | Mark the add-ons `optional`, add a `forWhom` line, and give the week a guide card. Better: see idea N3 (the app asks how many tennis days and offers that many). | S (as is) · M (N3) |
| **A choice of main lift** | Some items carry `alt`: «Goblet Squat یا Barbell Back Squat». The buyer picks what their gym has. | **missing.** `rx` has no "or". | Add `alt` (a second `exId`) to an exercise; the card shows "or …" and logs under whichever name was done, so records stay per exercise. Needs the twins check (the coach copy draws it too). | M |
| **Point-game rounds** | `rounds` with `roundName` («گیم», games) and `roundRest`: "3 games × 4 reps", walk between games. | **partly.** Circuits have `rx.rounds` and a round rest. No name for a round. | Add `rx.roundName` (default "round"), Farsi word in the i18n lists. | S |
| **The weight is chosen by RPE, never written** | The card never shows a kg number: pick a weight that leaves about 3 good reps (RPE 7). Lessons 1 and 2 teach it. | **exists**, and better: RPE targets, *last time on the card* (PA 05), the Ceiling. | Nothing to build. The load rule (smart rule 1) needs logged weights, which the course never had. | — |

### 2.2 Before the first session

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **Safety screen** | "Read before your first session": a screening list (chest pain, heart or long illness, current injury, surgery in 12 months, a fracture in 6, a head knock in 3), a question to ask the doctor, then red flags (stop now) and the emergency number 115 (its `_notes` say Amir must confirm 115 before launch). | **missing.** 1:1 clients answer this in the intake form and Amir reads it. A self-guided buyer has no Amir in between. | A one-time gate before week 0: the list as yes/no, saved on the server with the date. Any "yes" holds the plan and says "see a doctor first", with a way to confirm clearance. It also protects the guarantee (a claim needs the gate answered). The red flags stay one tap away from every session (see 2.3, pain). | M |
| **Who it is for** | Players already training who want to be faster, stronger, more explosive; time for 3 sessions a week; 13+ (under 13: not written yet); 13–17 the parent reads with the player; about 6 months of training first (advice, not a rule). | **missing** in the app (the 1:1 intake decides it). | Lives before the purchase: the product page and the quiz (next row). Inside the app, one card on the first screen. | S |
| **The level test** (`tennis/level-test.js`) | 13 questions (age, tennis years, days, competition, gym history, 3 body checks, 4 Level 3 markers, the doctor list) that put a player in Level 1, 2 or 3, aiming at 70/15/15. Stores nothing. | **missing.** `SYSTEM-MAP.md` 4.1 already plans "Which one is mine?" from it. | Keep it on the site, and **save its answers** to the buyer's account at purchase: they are the "details form for self-guided products" (`SYSTEM-MAP.md` 4.2) the smart rules need (age, tennis days, gym history, pain). One form, not two. | M |
| **The parent rule for 13–15** | Every session, test day too, with an adult (18+, named by a parent) in the room, watching. No adult today: skip the session, the plan waits. | **missing.** | A one-time parent confirmation on a u16 account, and one line on every u16 session ("an adult is with you"). Nothing a phone can enforce; the line and the saved confirmation are what a coach would do. | S |
| **How it works** | Five numbered rows: read safety first; 3 core sessions plus add-ons; choose the weight by RPE; tap any exercise; test yourself in week 0, then 4, 8, 12, 16 against your own start only. | **partly.** The in-app guide (PA 42, PA 45, PA 53) explains `program.html`'s controls, not a self-guided plan. | A short "how your course works" page in the guide, for the course edition only. | S |
| **The tour** | 15 steps across all five tabs, a ring around a real control, steps you finish by doing them (it opens step-by-step mode for real), once on first open, `?tour=1` replays it; the demo version names what is locked. | **partly, by design.** `program.html` chose first-session hints over a tour (ONB-01, PA 39: "not a tour, nothing over the work") and First Serve for the first 14 days (PA 55). | Don't port the tour. A self-guided buyer gets First Serve plus three course steps: the safety gate, the baseline week, and the first session. Ask Amir if he wants the tour back for course buyers only. | S |
| **The guide (#/guide)** | A map of the five tabs and every hidden control, each row a real link, from the ؟ on every banner. | **exists**: the guide in the sheet (PA 42), whose rows name real controls (PA 45). | Add the course's own rows (the road, tests, the Yo-Yo player, lessons). | S |

### 2.3 Training

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **Step-by-step mode** | One exercise at a time: the warm-up as one timed list (one countdown for all of it, ticks as numbers), sets as numerals, a rest ring with +15 s, back and next, the screen kept awake. | **exists, and further on**: Guided (PA 37), the rest timer that survives the pocket (PA 32), alerts when hidden, logging inside. | Nothing to port. Check one detail: the course times the **whole warm-up** with one countdown; check Guided does the same for a warm-up list (PA 40) before dropping it. | S |
| **Warm-up ticks are not saved** | A convenience only. | **exists**: warm-ups log nothing (`warmup` blocks, PA 40). | — | — |
| **Remembering the last week** | Start's button says «ادامه: هفتهٔ N», kept on the phone only. | **exists, better**: Home's *Next up* comes from the session history on the server (PA 16, PA 25). | Nothing. | — |
| **Pain and red flags in a session** | Lessons `pain-red-flags` and `training-with-injury` teach the 0–10 pain scale and when to stop; the safety red flags. | **partly.** Readiness asks about soreness (PA 04). No "it hurts" button. | This is smart rule 4 (pain swap), already planned. The course's pain scale is the rule's input: at 4/10 or more, or a red-flag word, the exercise swaps or stops. | M (planned) |
| **Missed sessions and coming back** | Lesson `missed-sessions`: what to do after a missed session or a break. | **missing** in the app's behaviour. | This is smart rule 3 (coming back), already planned; the lesson is its explanation. | M (planned) |

### 2.4 Tests

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **T1 · The baseline: two test days, averaged** | Week 0: two test days 2–5 days apart, the start number is their average; if the two differ by more than the test's real-change number, test again within 7 days and keep the two closer days. | **missing.** | Week 0's two test days as sessions on the road. The app averages them and asks for the third day by itself when the gap is too big. This is the guarantee's foundation. | M |
| **T2 · The test day itself** | Ready list (10 conditions: not too tired, no pain, no tennis before, no match in 48 h, no hard legs in 24 h, not a match week or 3 days before one, no fever in 3 days, dry court and little wind, an adult for under 16s, teens in a growth spurt with knee or heel pain skip the spider and Yo-Yo). Fixed order with practice tries and rests (jump and reach → broad jump → 20 m sprint → spider → Yo-Yo, 3 min rests, Yo-Yo always last). The same 9-move warm-up every time. Or two days (jumps day, speed day) at most 3 days apart. ~75 min plus setup. | **missing.** Readiness (PA 04) is a daily check, not a test-day gate. | See idea N1: the test day as a guided session. At least: the ready list as a check before a test day ("one isn't true? test on the next good day"), the order and the warm-up as the session's blocks, the split as two sessions. | M |
| **T3 · Typing results in** | Today a printed sheet: 3 tries, the best (jumps) or the average (sprint, spider), who measured, the floor and shoes for the Yo-Yo. | **missing** for these tests. The Ceiling saves RM sets (PA 47); `assess_results` (`player_id, test, day, value, extra`) is empty. | Decided already. The results screen takes the 3 tries and works out the number by each test's own rule (best vs average), with the extras (reach height, measurer, surface). Decide `assess_results` vs a new table, and put it in `BACKUP_TABLES`, the snapshot and `coach_erase_person()` the same day. | L |
| **T4 · Real-change numbers** | Each test says how big a change is real: jump and reach 5 cm (7 cm from 18), broad jump 10 cm, 20 m sprint 0.2 s, spider 1 s, Yo-Yo 160 m, strength 5 kg on the same RM. Trust two tests in a row; teens grow, so part of the gain is growth. | **missing.** `program.html` grades records against the athlete's own effort (PA 47) but has no noise numbers. | These are the guarantee's "real change on any 2 of 6". Put them in one data file the verdict and the screens both read, and show the verdict on every result: "real change" or "inside a normal day". | S (data) · M (screens) |
| **T5 · The strength check** | Weeks 4/8/12/16 inside session A: an RM test by who you are (an RM guide table), the 1RM calculator («سقف») with its grade and "× body weight". Under 16s compare the same card set, no max. | **exists**: the Ceiling, "Test 5RM" flags (`"test": "5RM"`, PA 47), body weight (PA 48). The course's calculator was copied *from* `program.html`. | Write the RM test into session A of weeks 4/8/12/16 with the existing flag. Add the "× body weight" line to the Ceiling if it isn't there. The RM guide table becomes the flag's help text. | S |
| **T6 · The Yo-Yo IR1 player** | Beeps on the published timetable (Bangsbo 2008), the level and shuttle on screen, two taps to stop, ± to correct the last shuttle, distance and estimated VO2max at the end, screen kept awake. | **missing.** | Port `yo-yo` from `app.js` (about 140 lines) into `program.html` as a tool the test day opens, and save the distance as the result. Useful for 1:1 clients too. | S–M |
| **T7 · Height for under 18s** | Optional, once a month in the morning, 1 decimal, 2–3 measures. Not scored: it explains jumps and sprints (growth, and dips in a growth spurt). | **missing.** Body weight exists (PA 48); height doesn't. | A height row beside body weight for under-18 accounts, monthly, drawn next to the test results; the verdict mentions growth when height rose a lot. The ads rules already say height shows beside youth results. | S |
| **T8 · Each test's guide** | Why, caution, equipment, setup, what the partner does, steps, tries, what to write, mistakes that spoil it, keep it the same each time, when. | **missing.** | Content: each test's guide becomes the help sheet of its test session (like the About sheet of an exercise). English twins already exist in `course_en` (kind `test`, `testday`). | S |
| **T9 · Print the results sheet** | A print button on every test. | **missing**, and not needed once results are saved. | Drop it. An exportable "my results" card could replace it later (share cards, PA 50). | — |

### 2.5 Learn

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **30 lessons in 6 groups, in reading order** | Start (read your card, RPE), physical qualities (8), body and health (8), food, water and heat (3), tennis and competition (7), parents and next step (2). Each lesson: numbered by its place, a summary, a cover picture, sections with heading, paragraphs, lists, numbered steps, a callout and a warning box. English twins in `course_en`. | **partly.** The Playbook shows articles by category in both languages (PA 46). Every article since 2026-11-24 is also a course lesson, so many lessons already exist as Playbook articles. | **Merge, don't copy.** Map each of the 30 lessons to its Playbook article; move only the ones with no article (likely `read-your-card`, `rpe-weights`, `missed-sessions`, `growth`, `parents-guide`, `ready-level-3`). A course "track" shows them in the course's order and groups. Lesson structure needs `callout` and `warn` in the Playbook's renderer. Re-hash `tps_content.version` stops mattering once the lessons live in one place. | M |
| **Lessons with an audience** | `audience` (players and parents, or parents only); the row says "for: parents" only when it differs. | **missing.** | One field on a Playbook item, shown the same way. | S |
| **The parents' guide** | A lesson for parents of 13–17s. | **missing.** No parent role in the app. | Keep it a lesson. A parent account is a bigger idea (N5). | — |
| **"Ready for the next level?"** | Lesson `ready-level-3`: when to move up. | **missing.** | It is the course's "next result" (`SYSTEM-MAP.md` 4.16). Show it after week 16 with the verdict, pointing at the next product. | S |

### 2.6 Exercises

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **The library: 114 exercises, fed from the Spine** | Steps, cues, purpose, On court and video already come from the Spine (stage65); the course keeps its own `easier`, `harder`, `equipment`, `noEquipment`, `u16`, `tags` (body regions), `impact`, `slot`. | **exists** for the shared parts: the Spine, the About sheet (PA 06, PA 15), Library → Exercises. | The Spine (`public.exercises`) already has `equipment`, `loads`, `impact`, `easier`, `harder` and `alts` (checked 2026-12-01). What it lacks: a no-equipment line, a teen line, and Farsi for equipment. Add those three; the course's free-text easier/harder give way to the Spine's links. | M |
| **"Mostly no equipment"**: a no-equipment alternative | 79 of 114 exercises say what to do with no kit. | **missing** in the Spine. | Becomes a Spine field (Farsi and English), shown on the About sheet under Alternatives. The Spine's real links (regressions, progressions, alternatives) beat the course's free-text easier/harder; link them where an entry exists (BANK's quick win from 2026-09-23). | M |
| **A teen line on every exercise** | `u16` on all 114 («مجاز.», or the limit). | **missing.** | A Spine field, drawn only on a u16 account. | S (field) · content already written |
| **Body region and impact** | Tags (knee, ankle, shoulder…) and impact (plyometric, landing, running, none); the search finds "knee". | **partly.** The Spine has `loads` and `impact` columns. | Map the course's region tags onto `loads`; the search by body part is the input to the pain swap. | S |
| **Filter by group** | Chips: warm-up, power, speed, agility, legs, upper, robustness, core, conditioning. | **partly.** Library → Exercises lists and searches the Spine. | Chips by the Spine's own grouping, if Library → Exercises has none. | S |
| **"In your programme"** | An exercise page lists every week and session it appears in. | **partly.** The About sheet's *Your history* row shows sessions done, not where it is in the plan. | Add "in your plan: week 3, Gym A…" for the whole 16 weeks, because a self-guided buyer sees the whole plan (idea #1 of the BANK, inverted index). | S |

### 2.7 Access, offline and the demo

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **Logins from `tps_accounts`** | Separate accounts made in coach.html → Course, revoke-able (`revoked_at`); a revoked login wipes the phone's copy the next time it is online. | **partly.** Athletes are made in coach.html; the payment-made login is already on the list (`SYSTEM-MAP.md` 4.3). | Move the course buyers onto athlete accounts with a course edition. Keep the revoke (it deletes the phone's copy). Plan the move for the existing buyers (4 logins not revoked on 2026-12-01) so none loses access. | M |
| **Offline, with no time limit** | The whole handbook (~2.3 MB) in IndexedDB, downloaded file by file by version hash, opens offline forever (Amir: "buy once, keep it"); the phone is asked not to clear it. | **partly.** The plan is saved on the phone (PA 11) and the Spine is cached; lessons and long content are not. | Keep the plan offline as today; cache the course lessons and test guides the same way the course does (by version, in IndexedDB). Answer C5 first. | M |
| **Wrong-clock fix, Farsi digits in the password** | `fetchRetryExpired`, `foldDigits`. | **exists**: the same code is in `program.html` (guard 18; `foldDigits` at sign-in). | — | — |
| **The demo** | `?demo=1`: week 1, the broad jump test and three lessons open, the rest shown as locked cards with a WhatsApp buy button; **locked on the server** (`tps_demo()`), so nothing locked reaches the phone; Plausible goals (Demo opened, locked, buy; Tour opened, finished). Linked from `/tennis/`, `index-fa.html`, `links.html`. | **partly.** `program.html` has a demo client (`IS_DEMO`), not a sales demo with locks and a buy button. | A course demo edition: the server sends locked items as cards only (copy `tps_demo()`'s rule), one buy bar, the same goals. Keep `/tennis/app/?demo=1` working (redirect) because the site and Instagram link to it. | M |

### 2.8 Farsi-first details

| Item | What it is and why it exists | In program.html | What to build or upgrade | Size |
|---|---|---|---|---|
| **No «·» beside a Persian digit** | In Vazirmatn it reads as a Persian zero; the course uses «،» and a drawn bar. | **exists**: `i18n.js` turns " · " into «،» in a Farsi line. | Check the moved content: the course's own strings use " · " too (lesson and test text), and `i18n.js` only sees what is drawn, so it should cover them. Run a check on a moved lesson. | S |
| **No emoji drawn** (they paint yellow) | Icons in content are hidden; the lock and places are drawn. | **partly.** `program.html` still draws some emoji (for example `sport.badge`, block icons in `SCHEMA.md`). | The course content's `icon` fields stay hidden; check no emoji reaches a Farsi course screen. | S |
| **Sets × reps in the course's order** | «۳ × ۸» reads sets first from the right, as the lesson teaches. | **check.** Persian digits only in sentences; a training number standing alone stays Latin (Amir, 2026-11-20). | The lesson `read-your-card` must match how `program.html` draws a card in Farsi. Rewrite the lesson's pictures of the card, not the app. | S |
| **Pictures with the subject on the left** | The course's 43 covers are made for right to left. | **partly.** `program.html` mirrors its whole layout in Farsi. | Use the course art as the course edition's art; check each cover after the mirror. | S |

---

## 3. New ideas and better ways

Checked against the idea bank (`.claude/skills/ideas/BANK.md`) and Amir's taste notes. Two of these
grow from ideas already pitched there: *Test week is challenge week* and *The lesson arrives when it
matters*. They are named, not pitched again.

| # | What | Why | Days |
|---|---|---|---|
| N1 | **The test day as a Guided session.** The ready list first, then the set warm-up, each test in order with its practice tries, its timed rests (60 s, 3 min, 10 min walk) and three boxes for the tries; the Yo-Yo player opens in place. | Tests done the same way every time are the only way the real-change numbers mean anything, and the guarantee rests on them. Today it is a printed sheet and a stopwatch. | 4–5 |
| N2 | **A verdict on every result.** "+6 cm: a real change" or "+3 cm: inside a normal day, keep going", using T4's numbers, two tests in a row and growth for teens. The guarantee tracker reads the same verdicts. | One rule for the athlete's screen, the guarantee and the ads, so no number ever says two things. | 2 |
| N3 | **The add-ons offered by tennis days.** Each week asks once "how many days of tennis this week?" and offers that many add-ons (the course's 3 / 2 / 1 rule, robustness first, speed 48 h from Court B). | It is "the plan never changes, only the dose" in its simplest form, and it uses a rule Amir already wrote. | 2 |
| N4 | **Lessons as part of the plan.** `read-your-card` and `rpe-weights` before session 1, `missed-sessions` after a missed week, `growth` for a teen whose height jumps, `ready-level-3` with the week 16 verdict. Builds on *The lesson arrives when it matters* (pitched). | Self-guided buyers don't read a library of 30 lessons; a lesson that appears at its moment does the coaching Amir would do in person. | 3 |
| N5 | **A parent view for 13–15.** A parent signs the adult-present rule once, gets the parents' guide, and sees the adherence number and test verdicts, read-only. | The course already writes to parents in every age line; under-16 buyers are paid for by parents, and parents are who claims the guarantee. | 3–4 (after the editions) |
| N6 | **The safety gate saved on the server.** The screening list answered before week 0, kept with its date; a "yes" holds the plan until clearance. | The course only advises today. In a self-guided product with a refund, it is the one safety step a coach would never skip, and it protects a claim. | 1 |

**My order:** T3 (results on the server) and T4 first, since N1, N2 and the guarantee all need them;
then N6; then N1. N3 and N4 can come after the first buyers start.

---

## 4. What should not move

- **The tour** (ONB-01 chose hints over a tour; the guide replaces its job).
- **The results sheet and print button** (results are saved).
- **The version switch stored on the phone** (the version comes from the account).
- **The course's own copies of steps, cues and mistakes** (the Spine already replaced them; the
  course still carries an old `mistakes` list that the Spine's one fault replaced, CUE-7).
- **The `library` row** (name → YouTube link): the Spine holds the videos.
- **`tps.lastweek`, `tps.prefs`, `tps.toured`** and the separate `tps-auth` sign-in.
