# Redesign 01: the rules the build follows

Every decision and Amir's own words are in [`01-three-directions.md`](01-three-directions.md) (his answers 1 to 23). The
drawings are the board (<https://claude.ai/artifact/UStoVL1UTmuZKU486cCq1M>, sources in [`board/`](board/)). This file is
the short form the build works from, screen by screen. Where this file and an answer disagree, the answer wins. Fix this file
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
4. **No text on a picture** (round 10, pick 2). The one exception is the road card, which he picked as drawn (c).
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

Kinds of training: each has a fill colour, a text colour for white backgrounds, a pastel tint, a text colour for dark
backgrounds, and a header colour.

| Kind | Fill | Text on white | Tint | Text on dark | Header |
|---|---|---|---|---|---|
| Strength | `#7C83FF` | `#5B5BFF` | `#ECEDFF` | `#A9AEFF` | `#9EA4FF` |
| Power & speed | `#FFA552` | `#B4460C` | `#FFF0E2` | `#FFB870` | `#FFB37A` |
| Conditioning | `#FF7EB3` | `#D92476` | `#FFE8F2` | `#FF8FC0` | `#FF9EC4` |
| Recovery & mobility | `#B08CFF` | `#8A4DFF` | `#F2ECFF` | `#C9A8FF` | `#C3A8FF` |
| Habits | `#5CC2FF` | `#0B6FD0` | `#E6F5FF` | `#7CC4FF` | `#9ED8FF` |

- **Headers:** one colour per screen, fading straight down into the page (round 13, b). Home is orange (power's header
  colour), Progress lilac (recovery's), the Library sky (habits'), the Coach tab periwinkle (strength's), the Crew pink
  (conditioning's). A training day takes its own kind's colour.
- **Type:** Barlow, with Vazirmatn for Farsi. Big numbers are light weight.
- **Icons:** the glossy objects in the big places, line icons for the small controls (round 3, c).

## 3. Screen by screen

Board figures: section 3 holds the fixes and the missing screens; the earlier sections hold each round's pick.

- **Home:**
  1. The greeting.
  2. Next up: the picture on top, one kind chip, the play button.
  3. The week in one line: "2 of 4 this week", "4 weeks in a row", and the four-piece bar.
  4. Amir's week note as a small black bubble with "Got it"; one line once read.
  5. Other days: the open day first, done days faded.
  6. Habit tiles, three to a row.
  7. The tab bar.

  Added only when they apply:
  - First serve, one row in the first two weeks.
  - Week done: a tick card replaces Next up, and one Library extra.
  - Between cycles: the finished cycle, the next stop, and "Message Amir" as the black button.
  - Banners under the greeting: Offline, Heads up, Update.
- **A training day:**
  1. A shorter picture (about 170 px).
  2. The name below it, on white, with one kind chip.
  3. The readiness card: Sleep, Energy, Sore muscles, Anything hurting?, and the court line. "Where?" opens only on high
     soreness or a yes to pain. Once answered it folds to two lines.
  4. Start.
  5. The "One set at a time" switch and "Something wrong?".
  6. A moment's note from Amir, as one small black bubble.
  7. The warm-up.
  8. The blocks.

  Exercise cards have no chevron and no grey i. The black i appears only where Amir wrote a reason.
- **During, rest and finish:**
  - A black bar at the bottom.
  - Rest as a half sheet with −15 s · +15 s · I'm ready.
  - The finish screen.
  - The ⋯ menu: Pause, One set at a time, Ask Amir about the exercise, then apart at the bottom Stop here and Reset.
  - After Done: no Reset, and a status line with five states.
- **One set at a time:**
  - Only the current set is big: weight, reps, and How hard? from 6 to 10.
  - The weight box starts empty, with "Last time" beside it, and never suggests a load (PRG-2).
  - "‹ Prev", and one black "Done · start rest".
- **Progress:**
  1. The month's goal card. Its third tile is sessions.
  2. The road: the small map, then a compact card (picture, name, week, "2 of 4 outcomes", "Open ›").
  3. Your numbers.
  4. Getting stronger.
  5. Three quiet rows: personal records, body weight, achievements.

  The cycle and the week are shown only on the road card.
- **The Library:**
  1. A search box.
  2. Three tabs: Workouts, Reads, Exercises.
  3. Very big category tiles, two columns.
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

- The readiness card's pain and where. Stress and Overall are no longer asked (Amir, 2026-12-08). The coach dashboard copy
  changes too (twins), and old rows with stress and overall stay readable.
- The court line read from the Court Log.
- Note cards with `summary` and `when`, already written by /program-engage.
- An outcome "hit" tick in Coach's Box.
- Workout ↔ read links (a `reads` field).
- The Inbox counting people only.
- The "From Amir" reminder switch.

## 6. Decided after the review (Amir, 2026-12-08)

- **No rest-day card, and nothing tells a player to rest.** Players choose which day they train (SES-17); Home never names a
  rest day.
- **The readiness check drops Stress and Overall.**
- **"Your moments" goes.** Amir asked for it on 2026-10-25; its door went then, the screen stayed in the code with no way in.
  Remove `#screen-moments`, `renderMoments()` and `momentsDoorHTML()`. Keep `momentsList()`: the cabinet's Goals read it.
  Everything it showed is elsewhere: his short lines in the Coach tab, marks and achievements on the cabinet's shelves, the
  month's honours and done goals under Honours and goals.

## 7. Still open (For later on the board)

- "From Amir" reminders start on? (My reading of his "let them be turned off".)

## 8. Build order

Each stage ships live on its own (one push, its entry in `assets/news.json`, English and Farsi), so a player sees the app change
in steps and nothing waits for everything. Each stage follows sections 1-6 and the twins rule.

1. **The ground:** the tokens (page, card, ink, grey, the five kinds), the type scale with the 12 px floor, the spacing scale,
   one colour per tab header, the bottom bar. Nothing moves yet; the whole app changes colour.
2. **Home:** Next up first, the week as one line, Amir's note as a small bubble, the other days, habit tiles three per row.
3. **The training day:** the shorter picture with the name on white, the readiness card (sleep, energy, soreness, pain and
   where; Stress and Overall gone), Start, the exercise cards, one set at a time, the more menu.
4. **Progress:** the goal card and its three tiles, the road (one stop per screen, the small map on top), the quiet rows;
   Personal records, body weight, the cabinet.
5. **The Coach tab and the Inbox:** Amir's words in one thread, notes as tiles at their moment, Reply on WhatsApp, the Inbox
   counting people only, the "From Amir" reminder switch.
6. **The Library:** three tabs, the big category tiles, reads and workouts linked both ways.
7. **The Crew:** people first.
8. **Everything else:** sign-in and the first open, the account sheet, the offline lines, the empty and between-cycles
   screens, the share sheet; "Your moments" removed; Farsi and dark checked on every screen.
9. **Pictures,** one by one, each put in its place.
