# Rules — the athlete app: screens, cards, colour, navigation

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

How the data and a session behave: [`program-app.md`](program-app.md).
Reference, section by section: [`PROGRAM-APP.md`](../../PROGRAM-APP.md).
**The look is one system: read [`ui-system.md`](ui-system.md) first.** It and the redesign's [`02-build-rules.md`](../../Content/redesign/02-build-rules.md) win over old green and clay wording below (clay reads as orange, green as ink).

## What must never break

- **Seven pieces, seven jobs** (CUE-7; the Exercise Card Blueprint, Amir 2026-10-11: *"all recommended, go ahead"*; CUE-6, CUE-7,
  `Content/exercise-card/`): the entry's **steps** (`exercises.steps`, stage64: How to do it, for anyone, enough with no
  video) and its **three cues** (key point, feel or check, the one fault written fault-then-fix), the card's **pill**
  (`intent`, a closed list: SCHEMA.md → *`intent`: the pill list*, three copies kept equal by `check_parity.py`) and the
  card's **Coach's Note** (this athlete only, COM-14); in the ⓘ, the entry's purpose and On court line and the card's Because, each its own job. **An entry's steps and cues, once written, are never rewritten**. **The Spine's cues win on every card**: a legacy card's own cues
  show only when no approved entry with cues resolves. Claude never writes steps, cues or purpose on an APPROVED entry:
  they wait in `exercise_coach.suggested_changes`, coach.html pre-fills the editor and **Amir's Save is the approval**.
- **A delete is a tombstone** (Personal Records `{del: true}`, body weight `kg: null` with a fresh `t`), and every
  records write rebuilds from `loadCeilingRaw()`, or a device that missed the delete brings it back.
- **No estimate on the working card** (Fresh Eyes, Amir 2026-09-26: "Off the card, keep in Records"): nothing on
  the card suggests a weight mid-set. Records → "+ Log a max" (`paintCeilingForm()`) is the one hand-entry door.
- **The working card** (Fresh Eyes, Amir 2026-09-27; `PROGRAM-APP.md` → *The working card*): a closed card shows
  **no history** (*"no history on the exercise card when not opened"*); its numbers are one line and a pill that says
  something stays a pill (the `intent` pill, the check-in's pills); the ⓘ follows the name, after its chevron,
  clay for a Because, a clay dot after the name is a Coach's Note, and the exercise's number is the tick (Centre Court,
  Amir 2026-10-12: the day's look is ONE CSS block, `PROGRAM-APP.md` → *Centre Court*). **One circle, everywhere** (Amir,
  2026-10-25): warm-ups and circuit rounds carry a set's circle too (`PROGRAM-APP.md` → *The working card*).
  **The chevron that opens a card follows the NAME** (Amir, 2026-10-19:
  *"everytime i want to click, i click on the i button instead"* and *"i feel like everything moves"*; the directions he
  picked are *Name carries it* and *Stay put*). Nothing in the head moves or changes size when a card opens — the
  scoreboard, the *● 06* eyebrow and the 28 px capitals name are gone, the line of numbers is the scoreboard — and the
  body is carried in and out on the card's own height (`foldCard()`, the one door for every open and close;
  `scripts/headless/fold.js`). The row's colours are ONE switch, the `--head-*` tokens on `.checklist-item`: a new
  colour in the row reads them, or it will not fade with the rest. **No Last time box on the open card either** (Amir,
  2026-10-12: *"their last time, is actually already in the reps, weight box"*): last time's weight is each empty kg
  box's LAST, a set that ran over keeps its faint line, the whole history is the **Your history** door under How to do it
  (Amir, 2026-11-23: *"Build B"*), and only a circuit keeps its strip. The kg box follows the Spine's equipment (`kgWanted()`): hidden, never removed.
- **The ⓘ's About sheet is Changeover** (Amir, 2026-10-12: *"lets go with A"*; `PROGRAM-APP.md` → *The About sheet*): a
  top with Amir's reason signed as the week note signs (`WN_SIG` and his photo), then one question per band. Its look
  is `.ax-sheet`, which `sheetWrap()` takes off before any other page draws into the shared frame. **No WhatsApp door and
  no impact on it**: impact is drawn nowhere in the athlete app (the entry keeps it for the app's rules and the coach).
- **Home leads with the week** (Amir 2026-10-12, Quiet Frame #6; HOME-02 before it; `PROGRAM-APP.md` → *Home and Progress
  in the Centre Court look*): the greeting, This Week (the week note in its week), **Next up** (the suggested day,
  `suggestedDayId()`: since 2026-10-13 the day AFTER the last one trained, so short weeks rotate through every day; as the day's
  cover with one black button: Open Day N, or Resume and its clock), the other days as
  paper rows (`.dc-row`, `data-dl`, P24 numeral), then **New from Amir** while his newest line is unread,
  then **today's habits as one card** (`PROGRAM-APP.md` → *The Ring*).
  **HOME CARRIES NO DOOR ROW OF ITS OWN** (2026-10-20, Amir: *"i think the career row is redundant, it just shows level when we can
  see level 10 times"*): the **Career row and Hold Serve's row are gone**, and what they said is where it can be acted on — the
  **level is the number inside the habit card's ring** (`habRingHtml()`, from `get_profile()` kept in `<id>_careercache`), the
  **weeks held in a row sit beside This Week's own count** (`holdRunText()` — the RUN only, because what is left this week is what
  the count beside it already says; still the athlete's own `career_facts`, never `get_profile()`; `holdCount()` is a twin of
  `get_profile()`'s loop and says nothing when it cannot be sure), and the **nearest mark is on Progress**, where the Achievements
  door names it. Without the career the ring's middle is the day's own count instead. The finish card still says what a session
  earns and the marks it moves, the finished card what it earned (`PROGRAM-APP.md` → *Career, the lightest version*). Only Next up
  carries `data-dc`. **The This cycle card, Personal records and Body weight live on Progress**, not Home. **Home never names a rest
  day**: athletes move their days. **The day after the cycle's end date Home is between cycles** (PROG-02, Amir 2026-10-10,
  option B): a **Cycle N complete** door row first (it opens Progress, where the card says Cycle complete), Up next shows
  the next cycle, the one ask is **"Ready for Cycle N? Message Amir to start it."** in all situations (never "Amir is
  building it"; its WhatsApp says *(finished <cycle> on Oct 3)*, never the week, since 2026-10-13), one row offers the day trained
  least this cycle (`btPickHTML()`, refilled by `paintWeek()` when the history arrives), the day rows fold under Repeat a session, and the Game Plan marks the cycle Done (`cycleOver()`,
  `PROGRAM-APP.md` → *When the cycle is over*).
  Under the habits row, **today's habits, ticked in place**: *(2026-12-01: AA Proof is deleted; the card is drawn from `habits-core.js`.)*
  program.html still holds no habit state and writes no `<id>_hab_*` key but body weight; Proof does every write.
- **Back closes the top layer** (NAV-01, 2026-09-26): one guard history entry while anything is open over
  Home's overview, and `topLayer()` decides what Back closes by reading the page, top of the z-order first.
  A new overlay, sheet or screen goes into `topLayer()` (and `initBackNav()`'s observer if a class shows it),
  or Back closes whatever sits under it. **One close grammar** (2026-09-27): ← top left for a screen, ✕ top right
  for a full-screen overlay, a sheet slides down (`initSheetSwipe()`, its handle, a tap above it) and has ONE sticky top row
  (‹ Back left when a page is behind, Close right: `paintSheetBack()`, 2026-10-13); `aaToast()`'s box sits above the sheets (z 215).
  `history.scrollRestoration` is `manual`: the layer's own button places the page, never the browser.
- **The app has ONE colour set, declared once, on `body` and `body[data-dark]`, never on `:root`** (Amir, 2026-10-12). Since redesign stage 1 (2026-12-08, Amir's palette): a cool page, white cards; **ink is the main action** (`--act` / `--act-on`; `--fill`, `--mark`, `--btn`, `--tile` follow it); **orange is the one "look here" accent** (`--look` for a dot, border or fill carrying INK text, `--on-look`; `--look-ink` its text; `--clay*`, `--ice` read it); a second tap that clears is red (`--danger` / `--on-danger`); focus rings `--focus`; the five kinds `--k-str|pow|cond|rec|hab-f|t|tint|dk|h` (`02-build-rules.md` §2). Old names stayed: `--green-ink` is ink, `--mint` light text on dark, `--hero`, `--bar`, `--foot` charcoal that carries white. A `var()` token resolves where it is declared and dark mode is an attribute on `body`: a token on `:root` never turns dark. White text goes only on a dark surface or `--danger`, never on `--look`.
- **Accent TEXT reads `--green-ink` / `--clay-ink`, never the fill tokens** (A11Y-01, 2026-09-26): small text `--clay-ink` (5.1:1 on white), 18.66 px bold or larger `--clay-big`, on a dark bar `--clay-on-green`.
- **A week tile's clay ring is THIS week** (Amir, 2026-12-03, "A, weeks on the road"; weekly programmes only). It is the one clay thing on the road; a tile that says *test* writes its caption in `--wk-clay-ink`, and what changed from the week before is ink on the week sheet. (`docs/ref/program-app/64-weekly-doses.md`)
- **Anything that deletes takes two taps** (LOG-02, 2026-09-26): `armedTap(btn, label, run)` arms on the first
  tap (the label says what the next tap does) and acts on a second within 4 s. Reset session, the session bar's Reset,
  Finish early, a weight reading and a Personal Record go through it. A new delete button uses it.
- **Mid-session the tab bar hides** (WK-03, Amir 2026-09-27, option C; `PROGRAM-APP.md` → *The session bar*): from
  Start until Done the session bar is one slim line (← Home · clock · Pause · ⋯; under ⋯ Pause, Guided, Reset and, once a
  set is logged and the day is not ready, **Finish early**, two taps, `finishEarlyStep()` shared with the finish card's
  button, laid out 2 × 2 so nothing moves while a label is armed; 2026-10-13; under them one full-width **Ask Amir** row,
  `.session-timer-ask`) and
  `body.session-on` hides the tabs; ← Home or Back is the way out and the clock keeps running. A new session-bar
  control goes on that line or under ⋯, measured at 320–390 px: the clock is never cut. The week's limits are the bar's one
  extra row, under it.
- **The in-app guide (`APP_GUIDE`, *How the app works* in the sheet: `openHelp()` from your initials, the Coach tab's row,
  "How hard?", "tempo" and Guided's ?; COACH-02) and the first-session hints (`ONB_TEXT`,
  ONB-01) name real controls.** Rename a button, move a control or change when a card appears, and change its guide
  card and hint in the same PR (CNT-01, 2026-09-26: it had said "Send Data to Coach" and "tap the timer icon" for
  weeks). The Library's "ticks your habit" line reads AA Proof's config through `_wsHabitOn()`, read only.
- **Crew and the Bell** (stage81; `PROGRAM-APP.md` → *Crew and the Bell*): the tab is ADDED to the bar only once `get_bell()` answers (never in the demo or the
  coach's preview, so the static bar keeps four tabs); nothing of an athlete reaches the crew before their yes, a best names the lift and never a weight,
  posts, photos and kudos live 7 days and are left out of `BACKUP_TABLES` on purpose (`SHORT_LIVED` in `restore_backup.py`), a photo is a JPEG made on the
  phone (1080 px, about 200 KB: Amir, 2026-10-19, *"irans internet is very slow"*) and stored as a row (never Storage: a Storage file cannot be deleted from SQL), Tell the crew posts a session only with a photo,
  and an athlete Amir ticks under 13 reads only. A new crew table goes into `coach_erase_person()` and the snapshot the same day.
  **Kudos is a Like** (Amir, 2026-10-19), with four reactions beside it, drawn as line icons **Fire, Strong, Well done, Love it** (Amir, 2026-10-25: the stored values are still **🔥 💪 👏 😍**, and never the clap, which is the Cheer's) (stage82, live 2026-10-19) (`crew_emoji_list()`; the app draws them only
  while `get_bell()` hands over the list, so it degrades to the Like alone). One reaction per person.
  **THE REACTION ROW IS A ROW YOU CAN USE, OR NO ROW** (2026-10-20, Amir from his live phone: *"why do i have those under my posts then?"*,
  *"If i chose like under a post, why are there more emotes to choose?"*, *"When i choose emote, why others are still there?"*, and then, again:
  *"remove the reactions under your own post"* and *"just show the fire and a + so i can change"*). The row belongs to the viewer's STATE, never the
  item's type: **your own item carries no reactions at all** (not a dimmed chip, not a tally; the names line under it still says who reacted); **an
  account with reactions off** sees a plain-text receipt of what people gave; **once you have chosen**, only YOUR pick, marked, and a **＋** that
  opens the whole menu with yours marked and a **✕** at its end (the next tap, a swap or yours again to take it back, closes it; the ✕ puts it away without touching your reaction; it never outlasts a visit to Crew); **before you choose**, the menu, all five
  out on a post and the Like with whatever has been used and the rest behind a **＋** on a moment line. Nothing on this row is ever a disabled
  button, the keyboard stays on the chip it pressed, and what the app lets an athlete tap is the server's own gate (`can_post`), so a former
  athlete is never offered a reaction that will be refused.
  *Replaced, round 10, 2026-11-20 (Amir: go with your picks): that row and the Reply… line are now one heart and a reply bubble. See [`crew-feed.md`](crew-feed.md).*
  **Amir's Pick is a card on Crew for 7 days** from the pick (stage100, 2026-10-25), with his reason in his words, drawn only for a crew member; the one clay thing on it is Cheer (`PROGRAM-APP.md` → *Home Crowd*).
  **The week comes first, and nothing on Crew is ranked by two ladders** (stage91, 2026-10-20, direction B of the audit *The Empty Room*): the top of
  the tab is the crew's own week (sessions and weeks held over the Bell's same 7 days) and it is never empty; **a finished session rings as ONE line a
  day for the whole crew**, naming only members whose switch is on, on by default and **with no notification** (Amir: *"unless if 20 ppl train, we wil
  have 20 bells"*); that line is folded on the session's **day**, never the row's write time, or a back-pay announces 39 sessions in an afternoon; the
  **board on Crew is `crew_board()`, crew members only** — `leaderboard_top()` is the whole board and is what coach.html means by it, so
  it is never changed for this — and it shows **one** number per tab (7 days · Month · Season, stage120), with no lifetime LV chip.
  **Nobody is moved off a screen they are reading, and the phone's copy is never deleted to save it** (2026-10-20): a missing-function answer hides the
  tab on the SECOND in a row, keeps `<id>_crewcache`, and leaves whoever is on Crew where they are until they move.
  **A post can be replied to; a moment cannot** (stage92, 2026-10-20, Amir: *"replies and likes like instagram"* and *"dont need the likes on
  replies"*): one level, text, 140 characters, dies with its post at 7 days, your own takes two taps to delete and Amir can remove any. There are no
  likes on a reply. **A crew post is written once however slow the line**: the phone makes one key per draft and sends it with every attempt, and the
  server hands back the post it already wrote rather than writing a second.
  **Home's one crew invitation is a PICKED LINE, not a door row** (2026-10-20): it uses the Library suggestion's slot and grammar, the week's own
  suggestion wins that slot when both want it, **except that First Serve comes first during an athlete's first two weeks** (Amir, 2026-10-24: its one line
  at a time sits in the same slot until the five steps are done), and it goes for good the first time Crew is opened (`<id>_crewinv`). Home still carries no door row of
  its own.
- **Achievements is a cabinet of emblems** (Amir, 2026-10-25, direction A of the Emblem Cabinet: *"go with your picks"*; `PROGRAM-APP.md` → *The cabinet*). Every achievement and every tier of the four
  marks is an emblem drawn in code (`assets/js/emblems.js`, never redrawn in program.html: a drawing that looks wrong is reported). **Won is colour, not won is a flat ghost** (`--ghost`, `--ghost-dk`, in the
  one colour set), and the five steps are Ink, Grass, Clay, Night and Champion: **never a metal**. The four kinds are the filter, not tiles. **What has been seen is this phone's own list**
  (`<id>_cabseen`, `<id>_lvseen`, `aa_cab_filter`, never synced). Progress says *N of M* and *3 new* on its row and carries one clay dot on its tab, and **no number on the tab**. **Only every tenth level
  opens the full screen with its medal** (`maybeLevelMoment()`); the levels between stay on the finished card. **Someone else's page shows Trophies: only what they have WON, no ghosts**, and only while their own
  switches (`plMark()` / `plKindOff()`) say so. Anything new from the server (`done_on`, `xp_won`, `times`, the 33 new ids) is optional: the page works before and after stage99.
- **Dark mode is the athlete's choice** (Amir, 2026-09-27: *"Let the client choose dark mode"*): the app follows the phone until the athlete picks Light or Dark (B32, 2026-10-24); coach.html starts light.
- **Clay means "look here"** (DS-01, Amir 2026-09-27; `PROGRAM-APP.md` → *Clay means look here*): the Coach's note,
  a Because, an RPE over target, the tempo digit, a banner that asks for something, the one number on a dark Home card, the numbers in a week note's headline and on the session bar's limits row, the fault cue's bar in How to do it.
- **The Library's moments (LIB-01) and the recovery lines after a session** are in [`recovery.md`](recovery.md) (moved 2026-11-24, wording unchanged).
- **No colour is banned in either app** (Amir, 2026-12-03; the rule is in [`design.md`](design.md)).
  Clay still means "look here", as above.
- **The exercise card is not frozen** (Amir, 2026-09-27: *"dont freeze anything"*, lifting Five Forks fork 4 B).
  Athletes still change to the new card format at their next cycle; the demo is already on it. The tab that holds the whole plan is **Progress**, second in the bar (Amir, 2026-10-12: Home · Progress · Library · Coach; it was Game Plan, and My Plan before that; `data-tab="plan"` and `goTo('plan')` are unchanged). On it, since **THE SCOREBOARD** (Amir, 2026-10-19: *"we want to go with scoreboard"*, direction A of the audit *The Long Rally*, and its last five parts on 2026-10-20: *"build all of them"*; `PROGRAM-APP.md` → *The Scoreboard*): the This cycle card, carrying the verdict over the wins (*N lifts up this cycle*), Amir's first sentence and **Read it**; **the month's goal** on its own card, in clay, because it is a job he set and not the cycle's outcome (Amir, 2026-10-20: *"a goal they have to do"*); **Your numbers** (one card — the four numbers, then *Level N* and its bar as its quiet foot, no XP figure); **Getting stronger**, the best lift's trend, which is the only thing on this tab that shows a change over time; **Your body**, one card of three rows (Personal records · Body weight · Daily habits); every one of those rows a page whose ← comes back here. **Since 2026-10-25 Achievements is the last row of Your numbers, Share is a small link and Your moments has no door** (`PROGRAM-APP.md` → *The Scoreboard*); then the road of cycles, still titled **Game Plan** (since 2026-10-13 one paper row per cycle, Done / Now / Up next / Locked, under the This cycle cover; nothing on Progress jumps Home). **The tab carries no list**: anything that grows with the athlete — the moments, the four kinds of achievement, the habit week — is a page, not a block on the tab, and each of its five section titles names a different subject. **Before the first finished session it is day one** (`paintDayOne()`): the cover, one line, what can be filled in today and the plan, never a screen of zeros. Only the current cycle opens expanded;
  past and future cycles are folded (Amir, 2026-09-26, PLAN-01), and the welcome's button opens Day 1.
