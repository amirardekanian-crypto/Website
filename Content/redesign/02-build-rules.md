# Redesign 01: the rules the build follows

Every decision and Amir's own words are in [`01-three-directions.md`](01-three-directions.md) (his answers 1 to 23). The
drawings are the board (<https://claude.ai/artifact/UStoVL1UTmuZKU486cCq1M>, sources in [`board/`](board/)). This file is
the short form the build works from, screen by screen. The standing look rules, one line each with what holds them, are [`docs/rules/ui-system.md`](../../docs/rules/ui-system.md) (2026-12-10). Where this file and an answer disagree, the answer wins. Fix this file
in the same commit.

Order of work, Amir 2026-12-08: build the app in code first; the pictures are generated after that, one by one, each
put straight in its place. Until then the sample pictures stand in.

## 1. On every screen

1. **One big black block per screen: the main action.** The Next up play button, Start, Done, Share, Sign in, Message Amir.
   Amir's voice is black too, but small: a bubble or one line. The Coach tab is the one screen where his voice is the main thing.
2. **Nothing a player has to read is smaller than 12 px.** 11 px only for a label beside a number ("2 of 4 weeks" under
   the ring, "1 = very easy · 10 = maximum effort").
3. **One spacing scale: 4 · 8 · 12 · 16 · 24.** 8 between cards in one list, 12 between separate cards, 12 to 16 inside a
   card, 24 between sections.
4. **No text on a picture** (round 10, pick 2), the road card and the full-size cycle moment included since 2026-12-09 (the redesign finish):
   the stop's chip, name, line and week bar sit under its picture on white, as Home's Next up does. Only icons (share, a lock, ✕) sit on a picture.
5. **One name for each thing, everywhere.** "4 weeks in a row" (never "weeks held"), "2 of 4", "Workouts", "articles".
6. **Sentence case.** No all-caps labels or eyebrows, in English and in Farsi.
7. **Confirm with a second tap, never a dialog.** The button turns red for four seconds and says what it will clear. This
   is how the app works today. Keep it.
8. **Only what was touched moves** (motion b, 200 to 300 ms). Reduce Motion gets fades only. Screens change with a short
   fade, not a sideways slide.
9. **The main action comes first** on every screen. Information that only describes it sits under it.
10. **The demo works like the app.** Everything works there too, saved in the visitor's own browser. Nothing reaches Amir
   or the server.

## 2. Tokens

| | Light | Dark |
|---|---|---|
| Page | `#F4F4F7` | `#0F1015` |
| Card | `#FFFFFF` | `#1A1B22` |
| Ink | `#17171C` | `#F1F2F5` |
| Grey text | `#5F636E` | `#A9ADB8` |
| Main action | `#17171C` with white text | `#F1F2F5` with black text |
| Amir's voice | `#17171C` | `#2A2C35` |
| Neutrals (2026-12-10, UI-P3-2: in the code since stage 1, now in the rules) | `--sand` `#ECEEF2` (a band, the grey pill) · `--hair` `#E6E6EC` (a hairline edge) · `--box` `#D4D6DE` (a key's or a field's edge) · `--field` `#9A9EA9` (a set box's edge) · `--ghost` `#E7E7EE` (what is not won yet) | `--sand` `#22262D` · `--hair` `#2A2C35` · `--box` `#4A4D58` · `--field` `#5A5D68` · `--ghost` `#2A2C35` |
| Scrim | `--scrim` 50% `#0F1015`, behind every sheet, the rest timer and the welcome | the same |

A dark-mode rule uses these tokens, never a raw grey (`#2A2A2A`, `#DDD` and the like were replaced on 2026-12-10).

Kinds of training: each has a fill colour, a text colour for white backgrounds, a pastel tint, a text colour for dark
backgrounds, and a header colour. The text colours were darkened on 2026-12-10 (UX-AUDIT P2-3) so each passes 4.5:1 on its own tint; the danger red is `#C42A1E`.

| Kind | Fill | Text on white | Tint | Text on dark | Header |
|---|---|---|---|---|---|
| Strength | `#7C83FF` | `#4B4BEB` | `#ECEDFF` | `#A9AEFF` | `#9EA4FF` |
| Power & speed | `#FFA552` | `#B4460C` | `#FFF0E2` | `#FFB870` | `#FFB37A` |
| Conditioning | `#FF7EB3` | `#BD1D66` | `#FFE8F2` | `#FF8FC0` | `#FF9EC4` |
| Recovery & mobility | `#B08CFF` | `#7A3CEB` | `#F2ECFF` | `#C9A8FF` | `#C3A8FF` |
| Habits | `#5CC2FF` | `#0A64BC` | `#E6F5FF` | `#7CC4FF` | `#9ED8FF` |

Four block families have colours of their own (Amir, 2026-12-12: *"each should have their own color"*, then *"good"* on the board). They
colour a block's tray and its cards on the day page and in a Library workout only; a day, a habit and a header keep the five kinds above.
Primary is Strength's blue, the warm-up the grey `--sand`. Tokens `--k-acc|core|care|test-*`, dark tints at 16% (Tests 22%).

| Family | Fill | Text on white | Tint | Text on dark | Header |
|---|---|---|---|---|---|
| Accessory | `#2EC4A6` | `#0A7462` | `#E2F7F1` | `#5FD9BE` | `#7ADCC6` |
| Core | `#F5C142` | `#7F5300` | `#FFF5D6` | `#FFD66B` | `#FFD878` |
| Care (prehab) | `#6CCB5F` | `#2B7020` | `#E9F7E5` | `#8EDB83` | `#9BDD90` |
| Tests | `#6B7A90` | `#3F4B5C` | `#E3E8EF` | `#A9B6C8` | `#B3BECC` |

- **Headers:** one colour per screen, fading straight down into the page (round 13, b). Home is orange (power's header
  colour), Progress lilac (recovery's), the Library sky (habits'), the Coach tab periwinkle (strength's), the Crew pink
  (conditioning's). A training day takes its own kind's colour.
- **Type:** Barlow for every word, with Vazirmatn for Farsi. Barlow Condensed only for numbers that must fit narrow (a clock, a set's numbers, the effort keys). Big numbers are bold (Amir, 2026-12-10, UI audit questions 1 and 2: the app had used bold numbers everywhere since stage 1, so the rule follows the app; it said "light weight" before).
- **Icons:** the glossy objects in the big places, line icons for the small controls (round 3, c).

## 3. Screen by screen

Board figures: section 3 holds the fixes and the missing screens; the earlier sections hold each round's pick.
Every picture is one shape, 2:1 (wide 390 × 195 at a page top, main 358 × 179 as a card, row 240 × 120, thread 300 × 150): [`03-pictures.md`](03-pictures.md) →
*One shape everywhere*; build those boxes now, so the pictures drop in later without a layout change.

- **Home:**
  1. The greeting.
  2. Next up: the picture on top, one kind chip, the play button.
  3. The week in one line: "2 of 4 this week", "4 weeks in a row", and the four-piece bar.
  4. Amir's week note as a small black bubble with "Got it"; one line once read.
  5. Other days: the open day first, done days faded.
  6. Habit tiles, three to a row. The + on a tile still adds one in one tap without opening the sheet. The tile's logging
     sheet opens on a "What counts?" panel (Amir's pick b, 2026-12-08, live as aa829b59): the habit's line, small picture
     chips where they help (water: a 250 ml glass, a 500 ml bottle = 2, two tea glasses = 1), then the ✓ lines and the ✗
     lines. It reads `habCounts(hb)` in program.html, which applies the under-18 and under-16 swaps to `hb.counts`
     (`COUNTS` in `assets/js/habits-core.js`). Custom habits have none. Farsi: `scripts/i18n/fa/54-what-counts.json`. A
     rebuilt Daily habits page and start screen keep reading `hb.counts`, as `.hl-cnt` / `.hl-yes` / `.hl-no` do today.
     Drawing: board https://claude.ai/artifact/SR32Jtq6mAkNiJT9K1F7bY (`Content/habits-what-counts/board.html`, phone b).
  7. The tab bar.

  Added only when they apply:
  - First serve, one row in the first two weeks.
  - In a cycle's last week, one row "Amir asks: how was Cycle N?" that calls `openWords()`, shown only when `wordsDue()`
    returns an object ({ idx, name, sessions }; null hides it) (Players' words, live 5c8588ed, 2026-12-08). Its sheet also
    opens itself once a cycle through `wordsMaybeOpen()`, which waits for a quiet Home: `#screen-home.active`, no overlay or
    `.hl-moment`, no session. A rebuilt Home keeps those ids and classes, or updates that check with it.
  - Week done: a tick card replaces Next up, and one Library extra.
  - Between cycles: the finished cycle, the next stop, and "Message Amir" as the black button.
  - Banners under the greeting: Offline, Heads up, Update.
- **A training day:**
  1. A shorter picture (about 170 px).
  2. The name below it, on white, with one kind chip.
  3. The readiness card, asked AFTER Start in a half sheet with Let's go (Amir, 2026-12-11: "i think the checkin needs to show up after they
     pressed start button"; the day opens on its exercises; afterwards the day shows it folded): Sleep, Energy, Sore muscles, Anything hurting?, and the court line. "Where?" opens only on high
     soreness or a yes to pain. Once answered it folds to two lines.
  4. Start.
  5. Train mode | List (the two-way pick that replaced the "One set at a time" switch, 2026-12-11; Train mode is the default and the phone keeps the pick) and "Something wrong?".
  6. A moment's note from Amir, as one small black bubble.
  7. The warm-up.
  8. The blocks.

  Exercise cards have no chevron and no grey i. The black i appears only where Amir wrote a reason.
- **During, rest and finish:**
  - A black bar at the bottom.
  - Rest as a half sheet with −15 s · +15 s · I'm ready.
  - The finish screen.
  - The ⋯ menu: Pause, Rest timer, Train mode, Ask Amir about the exercise, then apart at the bottom Stop here and Reset.
  - After Done: no Reset, and a status line with five states.
- **Train mode** (was One set at a time; Amir, 2026-12-11, the workout board 3a-3d: on by default, the warm-up one move at a time, a head with
  List, the session's clock and Pause and a strip per exercise, rest on by default and "Train without the rest timer" to turn it off, How hard?
  asked while resting or, with rest off, on the set screen, and "Back to Train mode" on the list). Its set screen:
  - Only the current set is big: weight and reps; How hard? from 6 to 10 is asked while resting (on the set screen when rest is off).
  - The weight box shows last time's weight as its hint and Done keeps it (2026-12-11; it started empty); never a suggested load (PRG-2).
  - "‹ Prev", and one black "Done · start rest".
- **Progress:**
  1. The month's goal card. Its third tile is sessions.
  2. The road: the small map, then a compact card (picture, name, week, "2 of 4 outcomes", "Open ›"). *Since 2026-12-11 (Amir: "go live with these") it is Progress → Your plan:
     the current cycle's card, Amir's note, the Why row and the road as one vertical line of picture cards (PROGRAM-APP.md → Every other screen, Progress → Your plan).*
  3. Your weeks: the month's squares, the minutes and + Add activity, open on the page in every state, before, during and after a
     cycle (Amir, 2026-12-10: "We used to have these, the activity of a month all in one place. Why is it gone?"). This list had left
     it out, and stage 4 folded it into the road card, so it was hidden mid-cycle and gone between cycles.
  4. Your numbers.
  5. Getting stronger.
  6. Three quiet rows: personal records, body weight, achievements.

  *Since 2026-12-11 (Amir: "i like your proposal start building", the board "Results: scoreboard and tools mockup") Results is a scoreboard: Since day
  one (the four all-time numbers, each with its next mark), This cycle (sessions done of planned, the month's goal), Getting stronger (the three lifts
  that moved most), Your weeks, then Your tools, each a card with a window on its page (body weight, personal records, achievements). In a new cycle's
  first days, last cycle's line stands in. PROGRAM-APP.md → Every other screen, Progress → Results.*

  *Since 2026-12-11 (Amir: "start building with your own recommendation", the board "Results tools: their own pages, mockup") each tool's page opens as
  its card at full size: the card's head is the page's title, its window the cover (Body weight: the reading, the trend named with its range, 3 months
  first, the line; Personal records: the plates picture, the best lift as the big medal, a wall of medals; a lift: its medal, its line, Share it;
  Achievements: the level and Your newest badges). PROGRAM-APP.md → Every other screen, The tool pages.*

  The cycle and the week are shown only on the road card. Your weeks is not "the week": it is the athlete's own record and stays open.
- **The Library:**
  1. A search box.
  2. Three tabs: Workouts, Reads, Exercises.
  3. Very big category tiles, one per row (Amir, 2026-12-08: "one per row is correct"), the main 2:1 size.
  4. Reads: every row starts with its article's own cover, small (96 × 72, 4:3, from `assets/tps/thumb/`; Amir, 2026-12-11: *"Pictures on the rows"*,
     from the Reads review). A read with no cover shows the tint and a small object, as its page does.
- **The Coach tab:**
  1. Amir's thread.
  2. The playbook tiles, with a dot when new.
  3. A black "Reply on WhatsApp" at the bottom.
- **The Crew:**
  1. People first.
  2. Today's faces.
  3. The swipeable strip.
  4. The Bell.
- **The big moments:** b, in three sizes (round 8).
- **The account sheet:**
  1. The app: language, theme, reminders, install.
  2. You and the crew.
  3. Help.
  4. Sign out, apart, by second tap.

  "Your words" (Players' words, live 5c8588ed, 2026-12-08) is a door in it after Reminders, shown only when `wordsShared()`
  has any; it opens `openWordsList()`, whose ‹ Back returns to the account (`sheetWrap`). `docs/ref/program-app/75-players-words.md`.

  Units are not in this sheet; they live on each weight box.
- **First open:**
  - Sign-in: picture, then the words, one black Sign in.
  - The Welcome half sheet, once, signed by Amir.
  - The error screens, all one shape.

## 4. Unchanged behaviour (from round 4 and the review)

- The outbox, and no finished session ever lost.
- Done needs the effort rating.
- One session at a time.
- The two-tap Stop here and Reset.
- The rest timer's timestamp clock, the wake lock, the sound and the 10-second push.
- A tick never opens the rest.
- No load suggestion on the card.
- Guided never finishes a session by itself.
- Talking to Amir happens on WhatsApp.
- One notification permission per site.

## 5. New data the build needs

- The readiness card's pain and where. The coach dashboard copy changes too (twins), and old rows stay readable.
- The court line read from the Court Log.
- Note cards with `summary` and `when`, already written by /program-engage.
- An outcome "hit" tick in Coach's Box. LIVE 2026-12-08 (stage153): the app reads `get_my_outcomes()`; say "3 of 4 reached"
  only when `judged === total`. Shape and rules: `docs/ref/coach-dashboard/19-outcome-ticks.md` and the hand-over note
  `server-c-items.md` in the redesign sessions' shared notes.
- Workout ↔ read links (a `reads` field).
- The Inbox counting people only. Two of its row kinds are Amir asking, not people, and stay (Players' words, 2026-12-08):
  `wa` (his ask, opens `openWords()`) and `wo` (his shorter version waiting for the player's OK, opens `openWordsList()`),
  both exempt from the 7-day cut in `inboxRows()`.
- The "From Amir" reminder switch. Server LIVE 2026-12-08 (stage155): `push_me().kinds.amir`, absent = ON (Amir: on);
  write `push_set({ p_kinds: { amir: false } })`; add `amir` to the app's own `PUSH_KINDS`. Rules: `docs/rules/push-2.md`.
  If the build changes which day Home suggests, change `push_next_day()` on the server too (twin of `suggestedDayId()`).

## 6. Decided after the review (Amir, 2026-12-08)

- **No rest-day card, and nothing tells a player to rest.** Players choose which day they train (SES-17); Home never names a
  rest day.
- **Stress and Overall: dropped, as a REC-2 change of its own** (Amir approved 2026-12-08; rule text 3965288f, code live
  f12d0e3a, sw aap-v354): the check-in asks sleep, energy and soreness; S is sleep and energy, amber at 2.5 or 1.0 under
  the usual, red at 2.0 or sleep or energy at 1. The compact readiness card draws those three, plus the pain question of §5.
- **"Your moments" goes.** Amir asked for it on 2026-10-25; its door went then, the screen stayed in the code with no way in.
  Remove `#screen-moments`, `renderMoments()`, `momentsHTML()`, `openShareMoments()`, `momentsDoorHTML()`, the `goTo`
  branches for 'moments', its entry in the screen whitelist and the CSS only that screen uses. Keep `momentsList()` (the
  cabinet's Honours and Goals read it), `momName()`, `hlMomentSpec()` (share cards) and the `MOM_T` cache with its
  `get_my_moments` refresh. Tests that call `goTo('moments')` change with it (love-all.js, love-all-layers.js,
  love-all-reach.js, career.js, home-progress.js; love-all-layers.js B22 already fails on main because it still expects
  "New from Amir opens Your moments"). The docs that say the screen stays in the code get a dated note, not a
  rewrite.
  Everything it showed is elsewhere: his short lines in the Coach tab, marks and achievements on the cabinet's shelves, the
  month's honours and done goals under Honours and goals.

## 7. Still open (For later on the board)

- ~~"From Amir" reminders start on?~~ Answered 2026-12-08: on, and anyone can turn them off (stage155).

## 8. Build order

Each stage ships live on its own (one push, its entry in `assets/news.json`, English and Farsi), so a player sees the app change
in steps and nothing waits for everything. Each stage follows sections 1-6 and the twins rule.

1. **The ground:** the tokens (page, card, ink, grey, the five kinds), the type scale with the 12 px floor, the spacing scale,
   one colour per tab header, the bottom bar. Nothing moves yet; the whole app changes colour.
2. **Home:** Next up first, the week as one line, Amir's note as a small bubble, the other days, habit tiles three per row.
3. **The training day:** the shorter picture with the name on white, the readiness card (compact; its questions as section 6
   says), Start, the exercise cards, one set at a time, the more menu.
4. **Progress:** the goal card and its three tiles, the road (one stop per screen, the small map on top), the quiet rows;
   Personal records, body weight, the cabinet.
5. **The Coach tab and the Inbox:** Amir's words in one thread, notes as tiles at their moment, Reply on WhatsApp, the Inbox
   counting people only, the "From Amir" reminder switch.
6. **The Library:** three tabs, the big category tiles, reads and workouts linked both ways. Added 2026-12-08 (Amir, from the
   Nike Training Club screens: "i like your other takes"):
   - **A save mark** (an outline bookmark, filled when saved) on every workout card and on the workout page, and a **Saved**
     row at the top of Workouts when anything is saved. No count and no filters (6 workouts a category does not need them).
   - **The workout page:** the picture edge to edge with a round back button; the big name; "By Amir" with his small face;
     four icon rows (minutes and level · focus · kit · format); ONE short paragraph in his voice (`intro[0]`); then Before you
     start and When to stop as today.
   - **Category page:** its picture edge to edge, the name and one plain sentence in his voice.
   - **Starting a workout works like a training day** (Amir, 2026-12-08: "i agree"): one black Start, the day's white cards
     whose ring fills set by set, Train mode | List over Start (2026-12-11, the training day's pick and phone setting, with Back to Train mode and the warm-up-only finish), the rest timer; no check-in. Three new fields on every workout, filled
     for all 43 and checked by Amir once: `level` (Easy / Medium / Hard), `format` (straight sets / circuit / intervals) and
     the full kit list.
   - **It is recorded** — **the server part is LIVE (stage156, 652e15b7, aap-v361)**: the columns, the queue (`<id>_lsq`), Minutes and
     How hard above Done, the weeks and coach.html; the sets wait for the Start. (Amir: "record it as an activity in their activity and training logs"). This IS a server change,
     its own stage, built before the Library's look: `library_sessions` gains the sets (`log` jsonb, the same shape as a
     training day's), `session_rpe`, `effort` and `summary`; `log_library_session()` takes them; the row is saved through the
     session queue like a training day (no finished session lost). One row, read in three places: the athlete's Court Log
     list (as an activity, with its minutes and effort), each exercise's history on its card (every card carries an `exId`),
     and coach.html's athlete page next to the programme sessions. No new table; the stage first checks `library_sessions` is in `BACKUP_TABLES` and the snapshot, and adds it if not.
   - **Pictures:** every workout's picture shows its signature move mid-rep with its kit in frame, cropped tight, the face
     working (NTC's lesson). About 20 of today's 26 are remade, and the 17 shared day or cycle pictures are judged by the
     same test. The 7 category pictures stay.
7. **The Crew:** people first.
8. **Everything else:** sign-in and the first open, the account sheet, the offline lines, the empty and between-cycles
   screens, the share sheet; "Your moments" removed; Farsi and dark checked on every screen.
9. **Pictures,** one by one, each put in its place. The plan (79 pictures in two phases, the boxes, the prompts, the route):
   [`03-pictures.md`](03-pictures.md). The 61 files are made (2026-12-08) and already in `assets/art/`, wired to nothing:
   each one's path and face box are in [`pictures/LOG.md`](pictures/LOG.md). Point the art map at them; no export step.

## 9. Everything found on the way, and where each is fixed

Item numbers are the board's: S1-S60 "What I saw on the way" (`board/seen.py`), I1-I6 the final review's issue groups and
M1-M16 its missing screens (`board/review21.py`). Amir, 2026-12-08: *"before applying these to live sites, let's fix
everything you found on the way."*

**A. Fixed in the design; the redesign build carries it.** S1, S2, S7, S8, S10-S21, S33-S35, S37-S43; I1, I2, I4 (the order,
the repeats, the quiet rows), I6 (the three rules); M1-M12 (drawn in steps 2 and 3). S3 (Amir's voice #2A2C35 in dark) and S6
(a first-time guide is a small line under the card, never a box above it) and S9 (last month's late goal is a small line
under the goal card for a week) are rules of the look.

**B. Fixable in today's app, whatever the look (words, content, behaviour).**
- The session: S22 the rest timer's buttons become −15 s · +15 s · I'm ready (no Reset there); S23 "Notes for Coach
  (optional)" becomes "Anything for Amir?"; I3 Reset session leaves the after-Done screen (only in the ⋯ menu); S21 Reset and
  Stop here sit apart at the bottom of the menu, red, by second tap.
- One number, one name: I4's "4 weeks in a row" (Home) against "3 weeks held" (Progress); S36 the trophy's "2" under
  "8 weeks".
- The Library: S24 Front-Rack Rescue out of the athletes' Library (hidden, not deleted); S25 Full-Body Power's subtitle;
  S27 a plain line under each English article title (already in its file); S28 the latest article once; S29 "11 READS"
  becomes "11 articles"; S30 the tab "Sessions" becomes "Workouts"; S31 joint tags out of the exercise list (type and
  equipment only); S26 Why first, the session's own three cautions in a fold, the five general ones on one "When to stop"
  page; I5 a search box over the exercises.
- Messages: S44 a news row is one line ("4 new things") with each item its own row inside; S45 its title is the first item;
  S46 Amir's photo in the Inbox, not "AA"; S51 one signature, the handwritten one.
- The Coach tab: S47 photo, name, one line (not "coach" three times); S48 one WhatsApp card, not two; S49 Copy number in it.
- Reminders: S52 four time chips (morning, noon, afternoon, evening) for the hour.
- Cleanup: "Your moments" removed (section 6).

**C. Needs the server or another step first.** S50 notes as tiles with a new dot (the `summary` and `when` fields exist).

*Live since (moved out of C):* S4 the outcome "hit" tick in Coach's Box (stage153), S53 notifications that say what
(stage154) and S54 the "From Amir" switch (stage155), all three in 06127194; S55 the demo's Inbox and Crew, saved on the
visitor's phone (the free version, 8c6cf9bb: the Inbox works, the Crew is locked by design); stress and overall left the
check-in (REC-2, f12d0e3a).

**D. Pictures, after the build.** S56 his photo in natural colour; S57 no word printed in a picture; S58 a Next up picture
that shows something; S59 every object belongs where it stands; S60 plain shoes, no brand-like marks.

**E. Not drawn, only recoloured in the build. All done.** M13 the rest games (66f6a23e), M14 the crew's full board and
what the crew sees (stage 7), M15 the manual and what's new (stage 8), M16 the old cycles' archive (stage 8). The last old
greens and blues on athlete screens (the cues' good tick, the pinned round's tint, the RPE under key, the habit line in
dark, the round's weight placeholder) are tokens since 2026-12-09, and the old moment pictures (`assets/art/moments/`) are
no longer drawn or loaded.
