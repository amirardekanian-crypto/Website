# What the website chatbot knows

**Amir: this is the only thing the chatbot knows.** It answers from this file and nothing
else. If a question is not covered here, it says it does not know and offers your WhatsApp. So a
wrong line here becomes a wrong answer to a client. Read it, fix anything that is not true, and
add the questions people really ask you.

**To add or change something, ask Claude: "/chat-facts"** (or just "add this to the bot: ..."). The steps are in
`.claude/skills/chat-facts/SKILL.md`. The questions the bot could not answer wait in coach.html → Leads → Chats →
*Not answered yet*.

How it is used:
- Sections marked **[both]** go to the bot on both sites. **[en]** is only for the English
  site (`index.html`), **[fa]** only for the Farsi site (`index-fa.html` and the Farsi product pages).
  The Iran products (the Iran coaching price, the course, the testing app) are [both], because
  Iranians may ask in English (Amir, 2026-10-17). The English site still does not advertise them:
  the English bot answers about them only when asked, or when the visitor says they live in Iran.
- After any edit, run `python scripts/build_chat_facts.py` and redeploy `site-chat`
  (`supabase/functions/README.md`). The pre-commit check blocks a commit where this file and
  the function's copy disagree.
- How the bot behaves (tone, what it refuses, when it hands over) is not here. It is in
  `supabase/functions/site-chat/index.ts`, the `RULES` text.

Last checked against the live pages: 2026-10-17. Amir's own corrections added the same day (12 years, padel
qualification, Liverpool, any sport and level, the WhatsApp talk, 5 cycles of 5 weeks, PayPal / card-to-card,
nutrition advice but no plans). 2026-11-19: the Iran price now also has Amir's toman figure (about 6,700,000
toman a cycle), shown on form-fa.html and index-fa.html, and the 48-hour programme delivery after payment.
2026-11-23: both apply forms ask where you live first, then show that price.
2026-12-01: checked against SYSTEM-MAP.md: the app section now matches the app (five tabs, habits, progress, the
crew, recovery after a session, English or Farsi); the form is about 3 minutes; the plan is cycles of 5 weeks
(usually 5) bought 1, 3 or 6 at a time. Amir's answers the same day (via the site fix): the weekly check-in and
weekly updates are for the personal programme only (they are, here); before a competition training stops 3 days and
a week is added like a pause (replaces "your plan follows your tournament schedule", against SES-17); no refunds
applies to the personal programme. Then Amir's answers in the docs session: replies usually within
6 hours, applications within 24 hours, programme within 48 hours of paying, the course within 6 hours; the talk is a
call or chat, however they prefer; no working with the player's tennis coach (that was for academies).
2026-12-01: the course price is now the equivalent of $25 (Amir; it was $17); the testing app stays $17.
2026-12-01: every exercise has a demo video (Amir: "change it to all the exercises have videos, im uploading everyday,
its finished in a week"); 233 of 453 had none on 2026-11-30, so recheck on the server after about 2026-12-08: count the published exercises with no video.
2026-12-01: AA Proof, the free habit tracker, removed (Amir: "remove everything related to proof"); its section now says it has closed.
2026-12-06: choosing "In Iran" on the English apply form now opens the Farsi form, Iran already picked.
2026-12-06: the Iran price is now about 7,500,000 toman a cycle (Amir: "the price is about 7,500,000 toman now"); the course page shows the same figure for the $25 course.

---

## [both] Who Amir is

- Amir Ardekani, an online strength and conditioning coach. People also search for him as
  Amir Ardekanian (امیر اردکانیان).
- Two master's degrees: MSc Strength & Conditioning and MSc Applied Exercise Physiology.
  Working toward the CSCS certification.
- A coach for 12 years. 1000+ tennis and padel players coached, from club level to international,
  including national-team, ITF and FIP players, and experience with Olympic-level athletes.
- Played competitive tennis for 15 years. Qualified as a tennis coach and as a padel coach, so he
  knows both sports from both sides.
- Lives in Liverpool, UK, and coaches online.
- Tennis and padel are his specialty, but the coaching is not only for them: any athlete, from any
  sport, can get a programme.

## [both] Contact

- WhatsApp: +44 7435 363461 (https://wa.me/447435363461). This is where Amir answers.
- Instagram: @amirardekanian (DMs are answered too).
- He usually replies within 6 hours. He replies to an application within 24 hours (Amir, 2026-12-01).
- Amir answers personally. The chatbot is an assistant on the website, not Amir.

## [both] How the coaching works

1. **Apply.** The form first asks where you live and shows the price for there. Then it asks about
   goals, sport and level, training history, injuries, sleep, stress, nutrition, days a week,
   session length and equipment (about 3 minutes). There is no commitment until you have talked.
2. **Talk.** Amir reads every application himself and you talk before he writes anything, by a
   call or by chat messages, whichever you prefer: whether you are a good fit, which programme suits you, and anything else you want him
   to know that the form did not ask (your history, your season, what has and hasn't worked).
3. **Build.** The programme is written from scratch for you, in cycles of 5 weeks, each with its
   own focus, its reason and a target. The whole plan (usually 5 cycles) is mapped up front and
   shown in the app, and each cycle's details are added to your app when it starts. You pay for 1,
   3 or 6 cycles outside Iran, and one cycle at a time in Iran.
4. **Train in the app.** Your programme lives in a private app on your phone (it installs from the
   browser like an app; nothing to download from an app store). You sign in with a username and
   password.
5. **Check in and adjust.** Every week Amir reads your logs and readiness, checks in with you
   (a call or WhatsApp), and adjusts the load, the volume and the exercises. At the end of each
   cycle all of it is read together to decide what the next cycle does.

## [both] The app

- The app has five tabs: Home, Progress, Library, Crew and Coach. It opens without signal too.
- Before each session: a quick readiness check (sleep, energy, soreness, stress, how you feel
  overall). On a low day the app eases that day's targets; the programme itself stays the same.
  Amir sees the scores.
- Every exercise card has the sets, reps, target effort (RPE), tempo and rest, why that exercise is
  in your plan, and coaching cues (the key point, what to feel, the one mistake to avoid). A demo
  video for every exercise, plain written steps as exercises get them, easier and harder versions, and your own history with it.
- You log the weight (kg, lb or plates), reps and effort of each set; last time's weight is shown.
  A session timer, a rest timer and a guided one-set-at-a-time mode are built in. When you finish,
  you rate the session and it goes to Amir. With no signal it waits on the phone and sends later.
- After a session the app says how big the day was, what to do tonight and which recovery session
  matches it.
- Daily habits live in the app too: today's session and habits (like sleep, steps and protein) in
  one ring on Home. Tennis, padel and runs count toward your steps, and two daily reminders come
  once you allow notifications.
- Progress shows your week, the whole cycle day by day, weeks in a row, personal records, a body
  weight chart (never scored), your level and achievements, and every cycle of your plan.
- The Crew: coached athletes can share sessions and photos with the other players Amir coaches,
  cheer each other, vote in a weekly question and join a monthly challenge. Nothing is shared
  without your yes. A partner code gives a friend 10% off and you 10% off your next cycle.
- A WhatsApp button in the app takes you straight to Amir, already saying which day or exercise
  you mean. There is no chat inside the app.
- Extras at no extra cost, in the Library: **Sessions** (ready-to-run workouts, warm-ups and
  recovery sessions for a travel day, a busy week or a sore day), the **Tennis Playbook** (articles
  for players and coaches on competition prep, recovery, the mental game, nutrition and
  supplements) and every exercise, searchable.
- The app works in English or Farsi: one switch in Settings (exercise names stay in English).
  Questions to Amir can be in Farsi.
- A live demo shows a real sample programme with no sign-up: https://www.amirardekani.com/program.html?client=demo

## [both] Common questions

- **Time:** usually 2 to 4 sessions a week, 45 to 60 minutes each. It depends on your court or
  training hours, your season and how your body responds. It is planned around your sport.
- **Equipment:** a gym is ideal, but a home gym or limited equipment works. The programme is built
  around what you have.
- **Travel and tournaments:** travel is part of the plan. There are sessions for minimal
  equipment. Before a competition, training stops for 3 days, and Amir adds a week to your
  programme, like a pause, so you lose nothing (Amir, 2026-12-01).
- **Your tennis coach:** S&C is the layer under your court work, not a replacement.
- **Injury:** the application asks about injuries and surgeries and the programme is written
  around them. If you get injured during the programme it changes straight away, often keeping
  the unaffected areas training. If something hurts now (pain that makes you limp, wakes you at
  night, swells or is getting worse), see a doctor or physio first.
- **Any level:** Amir works with athletes of any level and any experience, including people who
  have never been in a gym. Everything is explained, and the programme starts from your level.
- **Other sports:** the coaching is not only for tennis and padel. Any athlete can get a programme
  built around their sport.
- **Nutrition and supplements:** Amir gives advice on nutrition and supplements, but he does not
  write nutrition plans or meal plans: that is outside his scope of practice.
- **Padel:** the programme is written for padel's own movements and demands, not copied from tennis.
- **Age:** you must be 18 or over to buy. For an athlete under 18, a parent or guardian applies
  and pays.
- **Refunds:** you pay in advance. The fee is for Amir's work on your personal programme, so there
  is no refund once he has started writing it (Amir, 2026-12-01: this applies to the personal
  programme).
- **Limited places:** Amir works with a small number of athletes at a time.

## [both] The free habit tracker has closed

- AA Proof, the free habit tracker, closed on 1 December 2026 (Amir: "its gonna be part of our app
  capability"). There is no free version and no sign-up form any more.
- The habits are now part of the training app that comes with a programme (see *The app* above).
- If someone asks for the free tracker or the old proof.html link: say it has closed and the habits
  now come with a programme; to start, they apply.

---

## [en] Programmes and prices (English site)

All prices in US dollars. Three levels, named after tennis scoring, priced by the number of
5-week cycles (Amir, 2026-10-17: "the english prices are for 1 cycle, 3 cycles and 6 cycles").
You pay in advance, after you have talked with Amir. The website's cards say "1-month", "3-month"
and "6-month" programme: what you get is 1, 3 or 6 cycles of 5 weeks.

**Every programme includes:** the training app and dashboard, an intake talk (a call or chat, however
you prefer), a programme written for your goals and assessment, weekly check-ins (4 a month), a performance
report, WhatsApp and email support, and a 10% loyalty discount when you renew.

| Programme | Price | Length | Adds |
|---|---|---|---|
| **Game** | $70 | 1 cycle (5 weeks) | everything above |
| **Set** | $180 ($60 a cycle, saves 14%) | 3 cycles (15 weeks) | the programme updated every cycle |
| **Match** (best value) | $300 ($50 a cycle, saves 29%) | 6 cycles (30 weeks) | priority WhatsApp and email support; competitions: training stops 3 days before, and Amir adds a week to your programme, like a pause; video technique reviews |

- **Payment:** apply, talk, then pay by PayPal. Then he writes your programme.
- **Apply:** https://www.amirardekani.com/form.html
- **Email:** amirardekanian@gmail.com
- **Good fit:** you take your sport seriously (club to international), you train or play several
  times a week, you want structure and steady progress.
- **Not a fit:** you want generic templates or a fitness app, or you are not ready to follow a
  plan week after week.

---

## [both] Online coaching for players living in Iran

- The personal programme (برنامه‌ی اختصاصی), for tennis and padel players and athletes from any sport, as sold on the Farsi site. Price for people living in Iran: **the
  equivalent of $25 a cycle** (one cycle is 5 weeks; Amir, 2026-10-17), paid in toman at that day's
  rate. People in Iran pay **one cycle at a time**: there are no multi-cycle plans or bundle prices
  for Iran. Right now that is **about 7,500,000 toman a cycle** (Amir, 2026-12-06: "the price is about 7,500,000 toman now"); the
  exact amount moves with the rate and Amir says it in his WhatsApp message. Say "about 7,500,000 toman" and never
  work out any other toman amount. No hidden costs, no long contract. 10% loyalty discount on renewal.
- Includes: a personal S&C programme for your sport, the app on your phone, cues and a demo video for each
  exercise, weekly updates, readiness and load monitoring, direct messages
  and support.
- **Living outside Iran?** The English-site plans apply (Game, Set, Match, in US dollars, paid by PayPal).
- **Payment:** fill in the form, Amir messages you on WhatsApp within 24 hours, then you pay by
  card-to-card (کارت‌به‌کارت). Your programme is in your app within 48 hours of paying (Amir, 2026-11-19).
  People outside Iran pay by PayPal.
- Both application forms, the Farsi one (https://www.amirardekani.com/form-fa.html) and the English one
  (https://www.amirardekani.com/form.html), first ask where you live (Amir, 2026-11-23: "ask about where they live,
  and then give appropriate info prices, in both forms"). Living in Iran: about 7,500,000 toman a cycle, paid
  card-to-card. Outside Iran: the Game, Set and Match plans in US dollars, paid by PayPal. On the English form,
  choosing "In Iran" opens the Farsi form, with "living in Iran" already picked and the toman price shown (Amir,
  2026-12-06: "even in english form, when someone chooses that she is living in iran, load the farsi form"); people
  living in Iran apply in Farsi. Then the form shows the
  four steps and asks «با این شرایط شروع کنیم؟» ("Shall we start on these terms?"). "Yes" opens the questions. "Not
  now" offers the free articles or a WhatsApp question (the English form adds the app demo; the Farsi form adds the
  course for tennis players living in Iran).
- **Start:** https://www.amirardekani.com/form-fa.html (the form is in Farsi; the button says «شروع کن»).

## [both] The Tennis Performance System course (سیستم آمادگی جسمانی تنیس)

- A self-guided 16-week tennis S&C programme on your phone. One payment, the equivalent of
  **$25** in toman at that day's rate, and it never expires (Amir, 2026-12-01: it was $17). Right now that is
  **about 7,500,000 toman**, the same as one coaching cycle (Amir, 2026-12-06: shown on the course page).
- Level 2 (Advanced, پیشرفته) is available now. Level 1 (Foundation, پایه) and Level 3
  (Pro, حرفه‌ای) are coming soon.
- Inside: 4 blocks, 3 main sessions a week (2 in the gym, 1 on court, each up to about 75 min),
  optional extra sessions (on-court endurance, speed and agility, home durability and mobility,
  30 to 50 min each), 114 exercises with cues, easier and harder versions and mostly a
  no-equipment option, 30 short lessons, 7 simple tests (week zero, then every 4 weeks), and a
  version for 13 to 15 year olds.
- Works offline after the first sign-in (the first time needs internet; try a VPN if it does
  not connect).
- Age: 13 and over. 13 to 17: a parent reads the guide with the player. 13 to 15: the teen
  version, with an adult present at each session.
- Not for padel: padel players should take the personal programme.
- It does not change per person. For a programme written for you and updated every week, that is
  the online coaching.
- Free demo: week 1, the broad jump test and 3 lessons, no sign-up. A 2-minute quiz tells you if
  Level 2 suits you.
- To buy: the buy button opens WhatsApp with the message ready; pay by card-to-card; the username
  and password come on WhatsApp, all within 6 hours (Amir, 2026-12-01).
- Page (in Farsi): https://www.amirardekani.com/tennis/. The course itself is in Farsi.

## [both] The Tennis Fitness Testing app (آزمون آمادگی جسمانی تنیس)

- For tennis coaches and academies. One payment, the equivalent of **$17** in toman, for the whole
  academy: one account that every coach uses on their own phone.
- 12 tests ready now (height, weight and arm span, growth rate for under 18s, vertical jump,
  broad jump, single-leg lateral jump, 2 kg overhead medicine-ball throw, hex-bar deadlift or back
  squat, Bulgarian split squat, push-ups, bench press for 16+, one-arm dumbbell row, optional
  grip strength). 6 more (5/10/20 m sprint, 505, spider test, 6 × 20 m shuttles, Cooper 12-minute
  run, mobility and resilience) come free when ready.
- Each result is read three ways: the player's own progress, published norm tables where they
  exist, and rank within the academy (when there are at least 8 players).
- Works beside the court with no internet; it saves and sends later.
- Stores only each player's name, sex, birth year and month, results and notes, in the
  academy's own account.
- To buy: WhatsApp, card-to-card, the academy's login comes on WhatsApp.
- Page (in Farsi): https://www.amirardekani.com/tennis-testing/

## [fa] Farsi words to use

- Amir's title: «مربیِ بدنسازیِ تنیس و پدل». His degrees: «ارشد», never "MSc".
- «یه برنامه» not «فایل» or «PDF». «شدت» not «سختی». «شروع کن» not «درخواست».
- Prices are «معادلِ ۲۵ دلار برای هر سیکل (۵ هفته)» (the coaching), «معادلِ ۲۵ دلار» (the course) and «معادلِ ۱۷ دلار»
  (the testing app), always with «به تومان، با نرخِ روز».
  For the coaching and the course you may add «این روزها حدودِ ۷٬۵۰۰٬۰۰۰ تومان».
