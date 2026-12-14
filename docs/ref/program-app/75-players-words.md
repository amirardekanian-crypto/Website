## 💬 Players' words (2026-12-08): the end-of-cycle ask, consent, Amir's approval and the site cards

Piece 7 of the UI/UX roadmap. Amir picked everything on the board (https://claude.ai/artifact/YM6WDuGfsG9eJ4Jc4ZLGhP): *"im ok with your picks"*.
The server is `supabase/stage152_athlete_words.sql`; the coach side is `COACH_DASHBOARD.md` → *18. Players' words*; the sites' side is
`assets/js/site-words.js`. The app's check is `scripts/headless/words.js`.

**The rules it keeps.**
- Ask once per cycle, in its last week. The score (1 Not for me · 2 Okay · 3 Good · 4 Great · 5 Best yet) and "one thing I should change" are
  for Amir only, always. "What would you tell a friend who plays?" stays his too unless the athlete offers it for the site.
- Nothing goes on the site without two yeses: the athlete's (one of four levels, with the exact words they agreed to stored) and Amir's
  (coach.html → Leads → Words). A shorter version Amir makes, or a changed line under the name, goes back to the athlete and waits for their OK.
- Taking it back is one tap in the app, and the card leaves the site at once (the site reads the server live). The photo copy is deleted;
  the words stay with Amir as feedback.
- Under 18 never goes on the site: the app does not offer the step, the server forces `share = 'none'` and `site_words()` filters again.
- No reward for words on the site. No invented or polished quotes: the site shows what the athlete wrote, or Amir's shorter version they OK'd.
- The English site shows words written in English, the Farsi site words written in Farsi (`lang` is the language the app was in).
- The card's name comes from the programme (`words_names()`: `athlete.firstName/lastName`, or `athlete.name_fa.first/last` for Farsi), never
  from the phone, so a card can only carry the athlete's own name. The photo is copied by the server from their Crew photo (`crew_faces`).

**Where the athlete meets it.** None of these touch the screens the redesign is rebuilding (Home, the day, the exercise page, the readiness check,
the big moments, the Progress card).
1. **The Inbox** (`wordsInboxRows()`, joined in `inboxRows()`): kind `wa`, *"Amir asks: how was Cycle N?"* / *"One minute. Three questions."*,
   from Amir's face, while the ask is due; kind `wo`, *"Amir shortened your words for the site"* / *"Read it and say OK."*, one per row in
   `needs_ok`. Both are exempt from the Inbox's 7-day cut and leave when answered.
2. **The sheet opens itself once** per athlete and cycle (`wordsMaybeOpen()`, `aa.words.asked`), 1.5 s after boot, only on Home with nothing
   else open and no session running. If something is open it tries again next boot. "Not now" closes it; the Inbox row stays.
3. **`program.html#words`**, the link in Amir's WhatsApp cycle report (`/cycle-report` adds it only when the athlete has not answered). It opens
   the sheet even outside the window, or Your words when this cycle is already answered.
4. **Account → Your words** (`acct-words`, shown once they ever offered words for the site): every offered row with its state, OK / No for
   Amir's shorter version, and **Take it back** (second tap, red for 4 s).

**Due** (`wordsDue()`): a 1:1 programme (not a course login), the current cycle has dates, today is between `endDate − 6` and `endDate + 21`,
at least one session since `startDate`, and no row for this cycle. The server accepts the current cycle or the one before it (a new cycle
published while the sheet was open).

**The sheet** (`openWords()`, three steps, a 3-part bar): 1. *How was Cycle N?* (five chips) + *One thing I should change?* (*"Anything. Only I
see this."*); under 18 the button is *Send to Amir* and steps 2-3 never show. 2. *What would you tell a friend who plays?*; empty → *Skip and send*.
3. *Can I put this on my website?*: a live preview of the site card (their words, the name at the chosen level, the face at the photo level,
the line under the name they type, the pill), four options (No, it's just for you · first name only · full name · full name and my photo, the
last only with a Crew photo). Send stores `consent_words` = the option's label + *"· my words, this name[, my photo] and this line on
amirardekani.com. I can take it back any time. (v1)"*. The draft is kept per athlete and cycle (`aa.words.draft.<id>.<idx>`), so no signal
or a closed sheet never loses what they typed. Thanks: *"Thanks. I read every word."*

**Storage.** `WORDS` = the last `words_mine()` answer, cached in `aa.words.<id>` (refetched when older than 10 minutes). The demo keeps its
own in `aa.words.demo` and opens the sheet only from `#words`; preview shows nothing.

**Twins.** The score words exist in program.html and coach.html (`WORDS_SCORE`), held by `scripts/check_twins.js`.

**What the server holds** (`public.athlete_words`, one row per athlete per cycle): the answers, `lang`, `share` (none · first · full · photo),
`shown_name`, `role_line`, `consent_words` + `consent_at`, `photo` (a data URL, only at the photo level), `proposed_text/role` (Amir's
shorter version), `site_text/role` (what the site shows), `site_state` (none · waiting · needs_ok · live · declined · withdrawn) and the
coach's `coach_read_at` / `decided_at`. In `BACKUP_TABLES`, the snapshot and `coach_erase_person()` since the day it was made.

**The other language's site** (stage161, 2026-12-13, Amir: *"tuye versione english ham bayad bashe"*, for Morteza's Farsi words): `alt_name`,
`alt_text` and `alt_role` hold the same card in the other language, set by the coach in SQL once the player said yes (no call writes them).
`site_words()` returns it on the other site under the same rules (live, shared, 18+); taking it back or Take down ends both. The first was
Morteza's (cycle 1, Gauntlet): consent given to Amir by phone, recorded in `consent_words`.

**What feeds back into the coaching.** `/program-engage` opens the next cycle's message with one line answering the finished cycle's
`change_text` (*You said, we did*), and `/cycle-report` reads every row (Q9), raises a score of 1-2 or a drop of two as a question for Amir,
and writes *"Asked: … → …"* into the Debrief.

**Left for Amir** (2026-12-08): the twelve hand-written cards on the two home pages have no recorded consent; asking those athletes once, and
moving their words into this system or taking them down, is his call. The Home row in the final week comes with the redesign's Home stage.
