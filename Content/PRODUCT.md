# 🏷️ AA Performance — Product Brief

The "what the product actually is" context doc. Pair it with **`DESIGN_SYSTEM.md`** (the look, feel & motion spec): together they're everything needed to brief a reel, carousel, ad, or any asset.

**Rewritten 2026-12-01** against [`SYSTEM-MAP.md`](../SYSTEM-MAP.md), which lists every live function (§4) and checks every public claim (§5). When the two disagree, SYSTEM-MAP wins, and this file is fixed. How a feature works is in [`PROGRAM-APP.md`](../PROGRAM-APP.md); the customer-facing story is [`HOW-IT-WORKS.md`](HOW-IT-WORKS.md); prices and policies the chatbot says are [`CHATBOT-FACTS.md`](CHATBOT-FACTS.md).

> **Three rules for anything made from this file**
> 1. **Nothing planned goes out as live.** The results products, the money-back guarantee, the quiz, the adaptive course, video timing, pause and match week are all in [`RESULTS-PRODUCTS.md`](../RESULTS-PRODUCTS.md), and none of them is built. Not in an ad, a page or a reel until it is in the app.
> 2. **Videos: every exercise has a demo video** (Amir, 2026-12-01: "change it to all the exercises have videos, im uploading everyday, its finished in a week"). On 2026-11-30, 233 of the 453 published exercises still had none: recheck on the server after about 2026-12-08: count the published exercises with no video (`SYSTEM-MAP.md` §5.1).
> 3. **Amir's practice claims are 1:1 only.** The weekly check-in and "adjusted every week" are confirmed for the personal programme only (Amir, 2026-12-01): never where a course buyer reads them. His other answers (2026-12-01, the table at the end of `HOW-IT-WORKS.md`): he messages an athlete when he sees on the dashboard something that may get them hurt (no automatic warning yet); the talk before writing is a call or chat, however they prefer; replies usually within 6 hours, applications within 24 hours, the programme in the app within 48 hours of paying (the course: everything within 6 hours). **No movement screen**, and **no working with the player's tennis coach** (that was for academies).

---

## The business in one breath

**Amir Ardekani**, online **strength & conditioning coach**. MSc Strength & Conditioning · MSc Applied Exercise Physiology (Farsi: **«ارشد»**, never "MSc") · a coach for **12 years** · **1000+ tennis & padel players coached** (coached, never "used the app"). He sells **individualised programmes** delivered through a private web app. The promise: ***not just a programme*, a full coaching experience**: a programme written for you, plus a coach who watches your data.

| | What it is | Price | Status |
|---|---|---|---|
| **1:1 coaching**, outside Iran | Game **$70 / 1 cycle** · Set **$180 / 3 cycles** ($60 a cycle) · Match **$300 / 6 cycles** ($50 a cycle). A cycle is 5 weeks. PayPal | USD | live |
| **1:1 coaching**, living in Iran | the same personal programme, **the equivalent of $25 a cycle (5 weeks)** in toman at the day's rate, about 7,500,000 toman now; **one cycle at a time**, card-to-card | toman | live |
| **Tennis Performance System** (TPS), the Farsi course | self-guided, 16 weeks, 4 blocks, 7 tests, 30 lessons, 114 exercises; Level 2 on sale | the equivalent of $25, once (Amir, 2026-12-01; it was $17) | live (its own app, `tennis/app/`) |
| **Tennis Fitness Testing app** | for coaches and academies: 12 tests, one account per academy | the equivalent of $17, once | live |
| **Results products** (Built to Last, Fresh in the Third Set, …) | one programme per result, with a guarantee | — | **planned only** (`RESULTS-PRODUCTS.md`) |

10% loyalty discount on renewal (both sites). **Bring a partner**: a friend's code gives them 10% off and the athlete 10% off their next cycle. Any sport and any level are welcome; tennis and padel are the specialty. Nutrition and supplement advice, never a nutrition plan. The exact wording of every price and policy: `CHATBOT-FACTS.md`.

**The apply flow (price before the form, 2026-11-23).** Both forms (`form.html`, `form-fa.html`) first ask where you live, then show that price (toman card-to-card, or the three USD plans by PayPal), then the four steps and «با این شرایط شروع کنیم؟». *Yes* opens the questions (about 3 minutes). *Not now* offers the free articles or a WhatsApp question (English adds the demo, Farsi adds the course).

> **Farsi word choices** (the canonical list is `DESIGN_SYSTEM.md` §10): title on the Farsi **website** «مربیِ بدنسازیِ تنیس و پدل» (in social content «مربیِ بدنسازیِ حرفه‌ای») · «ارشد» not "MSc" · «یه برنامه» not «فایل/PDF» · «شدت» not «سختی» · «شروع کن» not «درخواست» · «تجربه» not «پشتوانه».

**Two audiences, one product:**

| | English website | Farsi website and Instagram |
|---|---|---|
| **Who** | competitive **tennis & padel** players | **tennis & padel** players in Iran (the website since 2026-09-13, social content since 2026-09-21; general fitness is the wrong fit) |
| **Line** | *Move Better. Hit Harder. Last Longer.* | «یه مربی، تو جیبت» / «هیچی بی‌دلیل نیست» |
| **Goal** | get qualified players to apply | justify the premium price and keep clients by showing the depth behind the work |
| **Voice** | sharp, athletic, evidence-based | warm, direct, colloquial Tehrani, no-BS |

---

## The website (public)

Static site on GitHub Pages → **amirardekani.com**, backed by Supabase.

- **`index.html` / `index-fa.html`:** the pitch, credentials, FAQ, prices, apply buttons. A chat bubble answers from `CHATBOT-FACTS.md` only.
- **`form.html` / `form-fa.html`:** where you live, the price, then a 7-section application. It reaches Amir's coach dashboard (Leads) and rings his phone.
- **`tennis/`** (the course) and **`tennis-testing/`** (the testing app): the Farsi product pages.
- **Articles** in English and Farsi. Every article is also a course lesson.
- **`privacy.html` / `terms.html`:** legal.
- **`program.html?client=demo`:** a live demo of the app with a real sample programme, no sign-up.

---

## The app (`program.html`): "a coach in your pocket"

Each athlete signs in with a **username and password** Amir creates for them in `coach.html`, and adds the app to their Home Screen (a PWA, "AA Performance"). It opens offline, asks for a reload when there is a new version, and runs in **English or Farsi** (Settings → Language; right to left; exercise, day and cycle names stay English). This *is* the product the reels sell. Private links were retired on 2026-09-07.

**The system: "هیچی بی‌دلیل نیست / nothing without a reason":**

```
Plan (a road of cycles, mapped up front; the athlete buys 1, 3 or 6 cycles, or one at a time in Iran)
└── Cycle  (5 weeks, a "mission": a focus, the WHY, a target)
    └── Day  (one session, with a focus and a quality chip: Strength, Brakes, Spring…)
        └── Block  (warm-up · strength · power…)
            └── Exercise  (sets×reps · target RPE · tempo · rest · why it's here · cues · demo video)
```

Cycle names look like *Foundation Forge → Strength Engine → Structural Build → Durability Build → Armour Build*. Banner images live in `../assets/cycles/` and `../assets/days/`.

**The tabs:** **Home** · **Progress** · **Library** · **Crew** · **Coach**. The Crew tab appears once the athlete is in a crew. The look of all of it is Centre Court: [`APP-UI-KIT.md`](APP-UI-KIT.md).

- **Home:** the week note (Amir's rule for the week, with his name and photo), the next session, **Today** (the session and the day's habits as one list, in a ring with the athlete's level in the middle), This Week's day cards, and after a session the recovery lines.
- **Progress** (the Scoreboard): This cycle and its wins, the month's goal, *Your numbers* (weeks held, sessions, personal bests, comebacks, then the level and Achievements), the best lift's trend, *Your body* (personal records, body weight, daily habits), *Your weeks* (the cycle as a grid of days), and the **Game Plan** road: every cycle done, now, up next or locked.
- **Library:** **Sessions** (ready-made workouts, warm-ups and recovery; *Mark as done* tells Amir) · **Playbook** (Amir's articles for players and coaches) · **Exercises** (the whole Spine, searchable).
- **Crew** (1:1 only today): the Bell (the feed, the week band, the season board), posts and photos for 7 days, hearts, replies, a cheer a day, Player Pages, the weekly Toss, the Mailbag (a question to Amir), the Monthly Open, Bring a partner.
- **Coach:** a *Message me on WhatsApp* button, Amir's personal notes and the in-app guide. **There is no chat in the app** (removed 2026-09-26).

**What the athlete does in a session:**
- **Readiness check** (sleep · energy · soreness · stress · overall, 1–5). A low day eases today's RPE targets; the programme never changes (REC-2). Amir sees the scores.
- **The exercise card:** Amir's note, the prescription, why this exercise, three cues, a demo video, plain steps as they are approved, and ⓘ for easier and harder versions and the athlete's own history. Last time's weight is in every empty box.
- **Log each set:** weight (kg, lb or plates), reps, RPE. Session clock (survives closing the app and midnight), rest timer with alerts, guided mode (one set at a time), four rest-time games.
- **Finish:** rate, note, send. The report waits on the phone until the server has it: **no finished session is ever lost.** Amir's phone gets a push.
- **After:** how big the day was (in words, never a score), tonight's lines, the matching recovery session, and the next morning's suggestion after a hard day.

**Around the training:** daily habits (five fixed, the ones they chose, up to three of their own), court time counted toward steps, *Played today?* after 5 pm, two daily reminders once the phone allows, Hold Serve (weeks held in a row), personal records graded, a body-weight chart (never scored), Career Mode (level, achievements as emblems, a big moment for every win, Instagram share cards).

**Between cycles:** *Cycle complete*, a teaser of the next cycle and a push when it's ready. A finished cycle's card opens a read-only archive.

> A visual catalogue of the app's cards is `card-preview.html` (this folder); it may predate the latest screens, so check the live demo too.

---

## The Coach's Box (`coach.html`)

Amir signs in with Google (locked to his email). Seven places in one bar: **Today** (who needs him, Courtside, today's habits) · **Athletes** (the roster and each athlete's file: prescribed against done, readiness, training load (ACWR), adherence, records, weight, habits and court time, and the programme editor with version history) · **Exercises** (write and approve Spine entries) · **Crew** (moderation, the weekly Toss, the Open) · **Leads** (applications, referral codes, website chats) · **Library** (who marked a Library session done) · **Buyers** (course and testing-app buyers). ⚙ Tools holds the coaching logs, the weekly backup and the doorbell (a push per finished workout or application).

This is the proof behind "the coach actually watches you". Nothing in it sends a warning by itself: it shows Amir, and he acts.

---

## The coaching loop (the human half)

- **Intake:** Amir runs `/athlete-intake` on the application, then a locked roadmap (`/program-roadmap`). The talk before writing: a call or chat messages, however the athlete prefers.
- **During the cycle:** Amir reads the logs, readiness and load in `coach.html` and edits live programmes when needed (`/program-edit`). A weekly check-in and weekly updates, for the personal programme only (Amir, 2026-12-01). Before a competition, training stops 3 days and a week is added, like a pause. `call-log.html` is the private tool for logging check-ins.
- **End of cycle:** `/cycle-report` writes the athlete's WhatsApp report and Amir's coach-only debrief, which `/program-design` reads before the next cycle.

---

## Backend & plumbing (no server to run)

- **Supabase** (hosted Postgres, free plan, **no automatic backups**): every programme (`public.programs`; programmes live only on the server), every session log, the Spine (the exercise catalogue), habits, the crew, Career Mode, sign-in (username + password, one account per athlete), the chatbot and the push senders.
- The weekly backup in coach.html → Tools is the only copy outside Supabase.

---

## Content angles that work (for reels / carousels)

- **The depth behind a programme:** cycles have a reason; show the structure and the science. *(Justifies the price.)*
- **"A coach in your pocket":** the app IS the product → the cinematic phone reel.
- **The coach actually watches:** readiness, load and the live dashboard: "if I see something that could get you hurt, I message you" (Amir, 2026-12-01). Never claim the app warns by itself; that is not built.
- **Nothing without a reason:** the *why* line on every exercise card.
- **Cues and a demo video for every move, steps as they are approved.** This is not a PDF.
- **It fits the day:** the readiness check eases a low day; the plan stays the plan.
- **Your whole day:** the habit ring, court time counting, *Played today?*.
- **Proof you can see:** Your weeks, personal records, the level, share cards.
- **The crew** (1:1 only): you train alone but not by yourself.
- **Free content as a funnel:** Playbook articles (`?article=<id>`) and Library sessions (`?workout=<id>`) each have their own URL; the demo (`?client=demo`) is one tap away.

---

## What's in this `Content/` folder

| File | What it is |
|---|---|
| `PRODUCT.md` | this file: what the product is |
| `HOW-IT-WORKS.md` | **customer-facing** explainer of 1:1 coaching end to end; the source for a "How it works" page, sales replies, onboarding and the video script |
| `video-my-system-script.md` | Amir's to-camera "How I Coach" script; every claim comes from `HOW-IT-WORKS.md` |
| `CHATBOT-FACTS.md` | the only thing the website chatbot knows (prices, products, policies) |
| `DESIGN_SYSTEM.md` | brand + motion spec (colours, type, reel/phone patterns) |
| `APP-UI-KIT.md` | the app's Centre Court look |
| `DESIGN-ATLAS.md` | the map of every design kit |
| `card-preview.html` | visual catalogue of the app's card components |
| `tps-ads/` | five ad drafts for the tennis course (nothing generated) |
| `reel-*.html`, carousels, `instagram-cards/` | finished reels and carousels (built with `/reel` and `/carousel`) |

*Images the content pulls from live one level up in `../assets/`.*
