# TPS course app: inventory of every user-facing function

Read-only extraction, 2026-12-01. Sources: `tennis/app/app.js` (2102 lines, read in full), `index.html`, `sw.js`, `app.webmanifest`, `tennis/level-test.js`, the two headless checks, `FARSI-PRODUCTS.md`, `supabase/tps_01/02/03`, `supabase/functions/tps-login/index.ts`.

Shorthand used in the tables:
- All `Where` line numbers are in `tennis/app/app.js` unless a file is named.
- `CC` = `scripts/headless/course-centre-court.js`. `YT` = `scripts/headless/youtube-course.js`.
- `CC-screen` = the seven per-screen checks CC runs on every screen of its SCREENS list at 390, 375 and 320 px, labelled `<w> <screen>: nothing runs sideways` · `no text under 12 px` · `no "·" next to a Persian digit, no emoji in what the shell draws` · `every control 44 px to hit` · `no yellow, gold or amber on screen` · `opens on the green cover` (or `paper header`) · `at most one green button`, plus `the tour's target <sel> is there` where the screen has tour targets. CC SCREENS are: start, setup, guide, programme, week (#/programme/week/1), session (…/A), session-open, session-warm, addon (…/COND), testday (…/C, made-up test day), locked-week (…/week/2), exercises, exercise (trap-bar-deadlift), learn, lesson (tennis-demands), lesson-locked (growth), tests, test (broad-jump), test-1rm (strength-check, unlocked in memory), test-yoyo (yo-yo-ir1, unlocked in memory).
- `CC-step` = `<w> step, <label>: no small text, no "·"/emoji, controls 44 px, nothing sideways` for labels warm-up, a set, rest, the finish, plus `<w> step, <label>: <selector> is there`.
- CC and YT run ONLY in demo mode against the public `tps_demo()` (CC) or a made-up stub (YT). Nothing in either touches sign-in, IndexedDB, offline, the service worker (both block it: `serviceWorkers: 'block'`), the Spine call result, or the buyer (non-demo) content. Where a row says `—` nothing checks it.
- Content field names are the JSON keys the code reads, written as `file.path`: `start.*` (content file `start`), `programme.*` (blocks, weeks, addonGuide), `exercises.<id>.*` (the map), `learn.lessons[].*`, `tests.tests[].*`, `tests.day.*`, `library` (name to video URL). `item.*` = a session item (`it`) inside `programme.weeks[].plans[age].core|addons[].groups[].items[]`.

---

## 1. Start & setup (ST)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| ST-01 | Start screen opens on a tall green cover: the walk-on picture, an eyebrow «۱۶ هفته، سطح ۲» (level taken from the part of the title after " · "; fallback «کتاب راهنمای آمادگی جسمانی تنیس»), the course name as title, the subtitle | `viewStart` 736 | `start.title` (split on ' · '), `start.subtitle`; `ART.start` | CC-screen `start` (green cover, tour targets `#tabs`, `[data-tour="version"]`, `#safety`, `.bhelp`) |
| ST-02 | One green button in the cover: «شروع هفتهٔ ۱» on a first open, «ادامه: هفتهٔ N» (linking to that week) once a week was opened on this phone | `viewStart` 743-744, `lastWeek` 60 | `tps.lastweek`; `programme.weeks` (week must exist) | CC: `Start: the button says «شروع هفتهٔ ۱» before any week was opened`; `Start: after week 1, it says «ادامه: هفتهٔ ۱», links to week 1, and tps.lastweek is {"week":1}` |
| ST-03 | A locked week (demo) is never remembered | `rememberWeek` 61, called at 846 and 915 after the locked checks | `tps.lastweek` | CC: `Start: a locked week is not remembered` |
| ST-04 | Cover has a gear (to #/setup, aria «تنظیم نسخه») and a «؟» (to #/guide, aria «راهنما»); the same pair is on Programme; Exercises, Learn and Tests carry only the «؟» | `banner` 556-570 (`o.gear`, `o.help`) | — | CC-screen (44 px targets for `.gear`, `.bhelp`) |
| ST-05 | First intro paragraph under the cover; the rest of the intro paragraphs sit at the bottom as grey lead lines | `viewStart` 747, 768-769 | `start.intro[]` | — |
| ST-06 | Version area: on a first open (no version chosen) a card «اول نسخهٔ خودت را انتخاب کن» holds the two-way picker; once chosen it becomes a door row «نسخهٔ تو» with the chosen label that opens Setup | `viewStart` 749-751 | `tps.prefs` (age) | CC: `first open: the version picker is the [data-tour="version"] card, with its two choices` (card form only; the door form is covered by CC-screen `start` with prefs set) |
| ST-07 | The first tap on the picker saves the version AND redraws Start at once (door replaces card) | click handler 2018-2027 | `tps.prefs` | — |
| ST-08 | Version picker: question «چند سالته؟», two buttons «۱۶ سال و بالاتر» / «زیر ۱۶ سال», line «هر هفته ۳ جلسهٔ اصلی داری…» | `setupControls` 698-703 | `AGE_LABEL` | — |
| ST-09 | Demo door row on Start (demo only): «نسخهٔ نمایشی، هفتهٔ N، X آزمون و Y درس باز است», links to the WhatsApp buy message | `demoIntro` 445-450 | `programme.weeks[].week`, `tests.tests[].locked`, `learn.lessons[].locked` | CC-screen `start` (demo) |
| ST-10 | Safety fold «قبل از شروع» (clay dot): intro, items, then a label «فوراً دست نگه دار و به پزشک مراجعه کن اگر…» and the red-flag list | `viewStart` 755-760 | `start.safety.title`, `start.safety.intro`, `start.safety.items`, `start.safety.redFlags` | CC tour target `#safety` only (its text is not checked) |
| ST-11 | "Who is this for" fold | `viewStart` 761 | `start.whoFor.title`, `start.whoFor.items` | — |
| ST-12 | Under-16 fold (turns clay when the chosen version is under 16) | `viewStart` 762 | `start.u16.title`, `start.u16.items`, `tps.prefs` | — |
| ST-13 | «این کتاب چطور کار می‌کند»: numbered rows (not links), each a title and a sentence | `viewStart` 765-767 | `start.howToUse[].title/.text` | — |
| ST-14 | Deep links `#/start/safety`, `#/start/whofor`, `#/start/u16` scroll to the fold and open it; `#/start/howto` scrolls to the heading (it is a heading, not a fold) | `viewStart(anchor)` 736, 759-762, 772; `route` 1992 | `start.*` | — |
| ST-15 | `?age=adult` or `?age=u16` in the address presets the version (saved at once; for sharing a link to one version) | 54-55 | `tps.prefs` | — |
| ST-16 | Setup screen (#/setup): paper header «نسخهٔ تو» with a back arrow to Start, the picker, a privacy line («فقط روی همین گوشی ذخیره می‌شود…»), button «رفتن به برنامه» | `viewSetup` 776, `viewSetupBase` 781-786 | `tps.prefs` | CC-screen `setup` |
| ST-17 | Setup also shows the account block (signed-in buyer) or the demo buy block; nothing in the local modes | `viewSetup` 778-779, `accountBlock` 354-362 | `ACC.username`, `window.LOCAL`, `DEMO` | CC-screen `setup` (demo block only) |
| ST-18 | Picking a version changes everything: Week, Session, test-day and the exercise page's «در برنامهٔ تو» all read `plans[age]`; with nothing chosen the adult version is shown | `cur` 62, `sessionsFor` 718-723, `viewExercise` 962-968 | `programme.weeks[].plans.adult|u16` | — |
| ST-19 | On Programme and Week with no version chosen: a clay card «هنوز نسخه‌ات را انتخاب نکرده‌ای» + «انتخاب نسخه» link; with a version chosen: a green pill «نسخهٔ …» linking to Setup | `versionLine` 705-707 | `tps.prefs` | — |
| ST-20 | The five-tab bar at the bottom (شروع، برنامه، تمرین‌ها، آموزش، آزمون), the active tab highlighted; #/setup and #/guide light «شروع» | `index.html` nav; `setTab` 1970-1973 | — | CC tour target `#tabs`; CC-screen (tab links 44 px) |
| ST-21 | Accordion folds: tap the header to open or close, chevron turns, `aria-expanded` kept | `acc` 728-732; click 2001-2002 | — | — |
| ST-22 | A banner strip «نسخهٔ نمونه · در حال ساخت» exists in the page (`.sample-bar`); whether it is visible depends on app.css (not read) | `index.html` body | — | — |
| ST-23 | Placeholder «در حال بارگذاری…» in `#view` until content paints; `aria-live="polite"` on the view | `index.html` | — | — |
| ST-24 | Any route not in the list falls to Start (`default: viewStart(a)`); empty hash is Start | `route` 1974-1993 | — | — |
| ST-25 | Every screen change scrolls to top | `route` 1979 | — | — |
| ST-26 | Back button (→) on inner screens: history.back() if there is history, else goes to its fallback hash | click 2031-2032; `BACK` 537 | — | — |

## 2. Programme & weeks (PW)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| PW-01 | Programme screen: paper header «برنامه» with eyebrow «۱۶ هفته، ۴ بلوک», gear and «؟», the version pill/card, a lead «هر هفته ۳ جلسهٔ اصلی: دو جلسه در باشگاه و یک جلسه روی زمین تنیس…» | `viewProgramme` 791-795 | `tps.prefs` | CC-screen `programme` (paper header; tour target `.block-card .weeks`) |
| PW-02 | Four block cards: a picture band (block cover by block number), eyebrow «بلوک N، هفته‌های a تا b», block name, grey goal line | `viewProgramme` 796-810 | `programme.blocks[].name/.goal/.weeks`; `ART.block` | CC-screen `programme` |
| PW-03 | Four week tiles per block: open (white, solid numeral) links to the week; in the demo a locked week is an outlined tile that still links (to the locked page); a week not written yet is a faded non-link (title «به‌زودی»); the last week of every block is captioned «آزمون» instead of «هفته» | `viewProgramme` 799-805 | `programme.weeks[].week` | CC-screen `programme` |
| PW-04 | Footer line: demo «در نسخهٔ نمایشی فقط هفتهٔ N باز است. همهٔ ۱۶ هفته در نسخهٔ کامل است.»; a sample build with fewer than 16 weeks lists which are ready | `viewProgramme` 811-813 | `programme.weeks[].week` | — |
| PW-05 | Week screen: green cover with the block's picture, eyebrow «بلوک N، <name>», title «هفتهٔ N», subtitle = the week's title with its own «هفتهٔ N ·» prefix stripped (regex), meta = chosen version label | `viewWeek` 838-849 | `programme.weeks[].title`, `programme.blocks[].name`; `ART.block` | CC-screen `week` (green cover; tour target `.session-card`) |
| PW-06 | The week's note (Amir's line) in a sand note box | `viewWeek` 851 | `programme.weeks[].note` | — |
| PW-07 | «جلسه‌های اصلی»: three core session cards | `viewWeek` 852-853, `sessionCard` 819-835 | `plans[age].core[]` | CC-screen `week` |
| PW-08 | Core session card: outlined code letter as numeral, title, grey line «محل، N دقیقه، گرم کردن و N تمرین» (count excludes warm-up), go chevron | `sessionCard` 832-834 | `session.code/.title/.place/.minutes/.groups[].items` | CC-screen `week` |
| PW-09 | Add-on session card (no numeral): title without its leading «+», minutes, «for whom» line | `sessionCard` 828-831, `addonTitle` 711 | `session.title/.minutes/.forWhom/.kind==='addon'` | CC-screen `addon` |
| PW-10 | Test-day session card: stopwatch icon, «روز آزمون», its title and «N آزمون» | `sessionCard` 823-827 | `session.type==='test'`, `.title`, `.tests[]` | CC-screen `testday` (a made-up test day) |
| PW-11 | «جلسه‌های انتخابی، بر اساس نیازت» heading, then an add-on guide fold «کدام جلسهٔ انتخابی؟» (intro, rule bullets, closing note), then the add-on cards | `viewWeek` 854-860 | `programme.addonGuide.title/.intro/.rules/.note`, `plans[age].addons[]` | CC-screen `week` |
| PW-12 | A locked week (demo) opens the locked page (week number, block name, «در نسخهٔ نمایشی فقط هفتهٔ N باز است…») with buy buttons | `viewWeek` 840-844, `viewLocked` 434 | `programme.blocks[].name` | CC-screen `locked-week` (green cover) |
| PW-13 | A week that does not exist and is not demo-locked: «این هفته هنوز آماده نیست» with a back arrow | `viewWeek` 845 | — | — |
| PW-14 | Opening a week (or a session) remembers it for Start's «ادامه» button | `viewWeek` 846, `viewSession` 915 | `tps.lastweek` | CC (see ST-02) |
| PW-15 | Test-day page: cover with the test-day picture, eyebrow «هفتهٔ N، <version>», title «روز آزمون», subtitle = session title, meta = place + minutes | `viewTestDay` 893-896 | `session.title/.place/.minutes`; `ART.testday` | CC-screen `testday` |
| PW-16 | Test-day page: the session's note, «آزمون‌های این روز», each test a numbered row linking to the test page and showing its «record» line; a test that does not exist yet is a faded row «راهنمای این آزمون به‌زودی»; closing line «نتیجه‌ها را روی برگهٔ نتایج بنویس. اینجا چیزی ذخیره نمی‌شود.» | `viewTestDay` 897-904 | `session.note`, `session.tests[]`, `session.testTitles{}`, `tests.tests[].title/.record` | CC-screen `testday` |
| PW-17 | Test days replace the last core session of weeks 4, 8, 12, 16 (content; the tour and the Tests lead say so) | `viewSession` 916, tour step text 1591 | `session.type==='test'` | — |
| PW-18 | Session not found: «این جلسه پیدا نشد» with back to the week; in the demo a session of a locked week goes to the locked-week page | `viewSession` 912-913 | — | — |
| PW-19 | Session code in the address is URL-encoded/decoded (e.g. `COND`) | `sessionCard` 820, `route` 1976 | — | CC-screen `addon` |

## 3. Session (SE)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| SE-01 | Session screen: green cover with the room's picture (gym, court, home by place), eyebrow «هفتهٔ N، جلسهٔ X» (or «جلسهٔ انتخابی»), title, meta = minutes + place + version label | `viewSession` 917-922 | `session.title/.place/.minutes/.code/.kind`; `ART.place` | CC-screen `session` |
| SE-02 | The cover's one green button «شروع جلسه، قدم‌به‌قدم» (opens step-by-step, unlocks audio on the tap) | `viewSession` 922, click 2036-2037 | — | CC-screen `session` (tour target `.cta-bar .btn.primary`); CC `<w> step, warm-up` opens it |
| SE-03 | The warm-up is ONE paper row «N حرکت، به ترتیب» with the line «تیک زدن فقط برای راحتی خودت است»; it opens into a tick list | `warmCard` 875-884 | `group(slot W).items[]`, `group.title` (heading above it) | CC-screen `session-warm` |
| SE-04 | Warm-up tick list: numbered round tick buttons (aria «تیک: N»), each movement a link to its exercise page with its dose; ticks are never saved | `warmRows` 866-872; click 2003-2008 | `items[].ex`, dose fields | CC-screen `session-warm` (clicks the first tick) |
| SE-05 | Group headings: group title, with the slot code (e.g. P1, L2) quiet at the end in a left-to-right box | `viewSession` 926 | `group.title`, `group.slot` | CC-screen `session` |
| SE-06 | Each exercise is a paper row: outlined numeral (small when above 9), English name, an optional «یا <alt name>» line, the dose line, chevron; tap opens it in place | `exRow` 678-695 | `item.ex`, `item.alt`, `exercises.<id>.nameEn/.name`; dose fields | CC-screen `session`, `session-open` (tour target `.ex:not(.warm)`); YT: `the demo session opens in a right-to-left page` |
| SE-07 | Dose line: «۳ × ۸ هر طرف | RPE ۶ | استراحت ۲:۳۰» (bold first part; separators drawn bars); rounds form «N <roundName> × sets × reps»; time-only form; «بین <roundName>‌ها …» | `doseLine` 584-595 | `item.sets/.reps/.per/.time/.rpe/.rest/.rounds/.roundRest/.roundName` | CC-screen `session` |
| SE-08 | Dose units folded to Farsi («2 min» to «۲ دقیقه», «20 s» ثانیه, «10 m» متر, «kg» کیلوگرم) and digits to Persian; «each side/leg/arm» to «هر طرف/پا/دست» | `faU` 26-30, `faPer` 32 | `item.reps/.time/.per` | — |
| SE-09 | Rest shown as «N دقیقه», «m:ss» or «N ثانیه» | `fmtRest` 572-577 | `item.rest/.roundRest` | — |
| SE-10 | Opened row (in a session) shows: stats grid (sets or rounds×sets, reps or time, RPE, rest), «هر طرف» line, the coach's note box, the video, then the exercise facts | `exFacts` 648-671, `statsGrid` 635-644 | `item.*`, `item.note`, below | CC-screen `session-open` |
| SE-11 | Exercise facts, in order: «چرا این تمرین؟», «در تنیس», «روش انجام» (numbered), «نکته‌های اجرا» (cues, plus the red «avoid» cue), «اشتباه‌های رایج», «ساده‌تر یا سخت‌تر», «زیر ۱۶ سال» | `exFacts` 653-669 | `exercises.<id>.purpose/.tennis/.steps/.cues/.avoid/.mistakes/.easier/.harder/.u16` | — |
| SE-12 | Below an opened row: link «صفحهٔ کامل این تمرین» (the full page of this exercise) | `exRow` 691 | `item.ex` | — |
| SE-13 | Below an opened row: link to the alternative lift (English name) when the item has `alt` and that exercise exists | `exRow` 692, `altEx` 673 | `item.alt`, `exercises.<alt>` | — |
| SE-14 | Below an opened row: link «راهنمای آزمون» to the test page when the item names a test | `exRow` 693 | `item.test` | — |
| SE-15 | Row open state toggles with `aria-expanded` | click 2009-2010 | — | CC `session-open` (opens the 4th row) |
| SE-16 | Stats grid label changes by case: «ست» vs «<roundName> × تکرار»; «زمان» when time-only; «تکرار» otherwise; a line «بین <roundName>‌ها: … آرام راه بروید» | `statsGrid` 639-643 | `item.rounds/.roundRest/.time/.reps` | — |
| SE-17 | Deep link to step mode at an item: `#/programme/week/1/A/step/9` opens the session then step mode at item 9 (YT uses `/step/0`) | `route` 1987 | — | YT: `step mode: the player has the bar` (uses `#/programme/week/1/A/step/0`) |
| SE-18 | A test-day session never opens step mode (`openStep` returns) and shows the test-day page | `openStep` 1317, `viewSession` 916 | `session.type` | — |
| SE-19 | Clay/no-clay: the session's alt-lift line under a name: «یا <bdi>name</bdi>» | `altLine` 675 | `item.alt` | — |

## 4. Step-by-step (SB)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| SB-01 | Opening step mode: full-screen layer; page scroll locked; the screen kept awake; audio unlocked; starts at item 0 (or the deep-link item); warm-up counts as ONE item | `openStep` 1316-1329 | `session.groups` | CC `<w> step, warm-up` |
| SB-02 | Slim green top bar: «هفتهٔ N، <session>، تمرین i از n» (or «تمام شد»), ✕ close at the end, a progress line (percent = item/total, 100 on the finish) | `renderStep` 1431-1434 | — | CC-step (`.step-top` is there) |
| SB-03 | Warm-up step: eyebrow «N حرکت، به ترتیب», the group title, a countdown ring with the time, a timer button, the numbered movement list with ticks, a green «✓ گرم کردن تمام شد، بعدی» | `renderWarmStep` 1415-1427 | `group.title`, `group.items[]` | CC-step `warm-up` (`.step-body .rest`, `.step-top`, `.step-foot .btn.primary`) |
| SB-04 | Warm-up timer length = the number of minutes found in the warm-up group's TITLE (Persian or English digits followed by «دقیقه» or «min»), 10 min if none | `warmSeconds` 1385-1389 | `group.title` | — |
| SB-05 | Warm-up timer button labels: «شروع N دقیقه» (not started), «مکث» (running), «ادامه» (paused with time left), «دوباره» (finished) | `renderWarmStep` 1418 | — | — |
| SB-06 | Warm-up timer: tap starts; tap again pauses and keeps the time left; tap again resumes; at zero it beeps and shows «دوباره» (a tap restarts the full time) | `toggleWarm` 1394-1401, `tickWarm` 1402-1409, `warmLeft` 1390 | — | — |
| SB-07 | The warm-up timer ticks from an end timestamp (every 250 ms), so it stays right when the screen was off; the ring and the time redraw on return | `tickWarm`, `visibilitychange` 1340 | — | — |
| SB-08 | Warm-up ticks inside step mode stay when the row is toggled and reset when moving to another item | `warmRows` 870, click 2003-2008, `nextExercise/prevExercise` 1371-1372 | — | — |
| SB-09 | Exercise step: eyebrow = group title, English name, the alt line, stats grid, set dots, set label, the note, «نکته‌ها» (first 3 cues + the red avoid cue), the video block | `renderStep` 1445-1476 | `group.title`, `exercises.<id>.cues/.avoid`, `item.note`, `item.alt` | CC-step `a set` |
| SB-10 | Set dots: numbered; done solid green, now a green disc, to come outlined; label «ست i از n» or «<roundName> r از R، تکرار k از m» | `renderStep` 1446-1463 | `item.sets/.rounds/.roundName` | — |
| SB-11 | Main button label: «✓ ست انجام شد» (several sets), «✓ تکرار انجام شد» (rounds), «✓ انجام شد، بعدی» (one set) | `renderStep` 1465 | — | — |
| SB-12 | Tapping the main button: if sets remain and the item has rest, starts the rest; no rest means next set at once; last set goes to the next item; in the warm-up it goes to the next item | `setDone` 1373-1383 | `item.rest/.roundRest/.rounds/.sets` | CC `<w> step, a set` then rest |
| SB-13 | Rounds logic: the end of a round uses the longer `roundRest` (fallback `rest`) | `setDone` 1379-1380 | `item.roundRest/.rest` | — |
| SB-14 | Rest screen: «استراحت» (or «استراحت بین <roundName>‌ها، آرام راه بروید»), a ring counting down, «بعدی: <set label> <name>» | `renderStep` 1450-1458 | — | CC-step `rest` (`[data-step="skip"]`) |
| SB-15 | «+۱۵ ثانیه» chip on the rest screen adds 15 s to the running rest and its ring total | click 2046 | — | — |
| SB-16 | «رد کردن استراحت» skips the rest and goes to the next set | click 2045 | — | CC (loops "skip") |
| SB-17 | When rest reaches zero: three 880 Hz beeps (0, 0.28, 0.56 s) plus phone vibration [200,100,200], then the next set appears by itself | `tickRest` 1363-1369, `beep` 1342-1355 | — | — |
| SB-18 | «→ قبلی» and «بعدی ←» buttons under the main button; back is disabled on the first item; both reset the set to 1 and stop timers | `stepNav` 1411, `prevExercise` 1372, `nextExercise` 1371 | — | CC (clicks `[data-step="next"]`) |
| SB-19 | After the last item: green «جلسه تمام شد» cover (last-ball picture), «آفرین. چیزی ذخیره نمی‌شود…» and a «بستن» button | `renderStep` 1435-1443 | `ART.done` | CC-step `the finish` (`.done-cover`) |
| SB-20 | ✕ (or «بستن») closes step mode, stops timers, releases the screen, returns the page scroll | `closeStep` 1330-1333, click 2041 | — | CC (clicks `[data-step="close"]`) |
| SB-21 | Screen kept awake (Wake Lock) while step mode is open; re-requested when the page comes back to the foreground | `keepAwake` 1334-1339, 1340 | — | — |
| SB-22 | Leaving by any hash change closes step mode | `route` 1975 | — | — |
| SB-23 | Nothing is saved in step mode (finish line says so; the tour repeats it) | 1440, tour 1629 | — | — |
| SB-24 | The exercise's video (inline player + YouTube bar) shows inside the step | `renderStep` 1474 | `exercises.<id>.spineVideo/.video`, `library` | YT: `step mode: the player has the bar` |
| SB-25 | Round naming: a content `roundName` (e.g. «گیم») replaces the default «دور» everywhere (dose, set label, stats, rest text) | `roundName` 580 | `item.roundName` | — |

## 5. Exercises (EX)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| EX-01 | Exercises tab: paper header «تمرین‌ها», eyebrow «کتابخانهٔ حرکت‌ها», «؟», subtitle «N تمرین» + hint (demo: «N تمرین هفتهٔ … باز است») | `viewExercises` 948-955 | `exercises` (count, `locked`) | CC-screen `exercises` (tour target `.search`) |
| EX-02 | Search box «جست‌وجو: زانو، پرش، اسکوات…»; every typed word must match; Arabic ي ك and the half-space are folded | `exMatches` 934-939, `norm` 33, input 2050 | `exercises.<id>.name/.nameEn/.slotTitle/.purpose/.tags` (tags shown as Farsi region names) | CC `exercises` (target present only) |
| EX-03 | Ten category chips (همه، گرم کردن، پرش و توان، سرعت و ترمز، چابکی، قدرت پا، بالاتنه، مقاوم‌سازی، مرکز بدن، آمادگی) filter by the first letter of the slot code | `GROUPS` 40-44, click 2033-2034 | `exercises.<id>.slot` | — |
| EX-04 | The search text and chosen chip are remembered while the app stays open (not stored) | `exFilter`, `exQuery` 933 | — | — |
| EX-05 | Rows: English name + slot title + go chevron; demo locked rows show a lock icon and are listed after the open ones; sorted by slot code | `exListHtml` 940-947 | `exercises.<id>.nameEn/.slotTitle/.slot/.locked` | CC-screen `exercises` |
| EX-06 | Empty result: «تمرینی پیدا نشد.» | `exListHtml` 943 | — | — |
| EX-07 | Exercise page: paper header (slot title, English name), then the full facts: video first, why, on court, how to do it, cues, mistakes, easier/harder, equipment («وسایل»), «بدون وسیله:» alternative, body parts as pills («بخش‌هایی از بدن که درگیر است»; Farsi region names) and the impact pill (پرشی، فرود (تکنیک)، دویدن، بدون ضربه), under-16 note | `viewExercise` 957-976, `exFacts` 648-671 with `full:true` | `exercises.<id>.nameEn/.slotTitle/.purpose/.tennis/.steps/.cues/.avoid/.mistakes/.easier/.harder/.equipment/.noEquipment/.tags/.impact/.u16`; `REGION_FA`, `IMPACT_FA` | CC-screen `exercise` (trap-bar-deadlift); YT: `the exercise page's player has the bar`, `the exercise page does not run sideways` |
| EX-08 | «در برنامهٔ تو»: every week/session of the chosen version that uses this exercise (as main lift or as alt), each a link «هفتهٔ N، جلسهٔ X» | `viewExercise` 962-974 | `programme.weeks[].plans[age]…items[].ex/.alt` | — |
| EX-09 | Locked exercise (demo): locked page with the name and «نکته‌های اجرا و اشتباه‌های رایج این تمرین در نسخهٔ کامل است.» | `viewExercise` 960-961 | `exercises.<id>.locked/.nameEn/.slotTitle` | — |
| EX-10 | Exercise not found: «این تمرین پیدا نشد» | `viewExercise` 959 | — | — |
| EX-11 | Names are English only (`nameEn`, falling back to `name`), each in a left-to-right box so the line stays right-aligned | `exName` 530, `<bdi>` uses | `exercises.<id>.nameEn/.name` | — |
| EX-12 | Video player: a ▶ button on a 16:9 box with the note «ویدیو از یوتیوب، در ایران ممکن است فیلترشکن لازم باشد»; tap loads the YouTube embed (autoplay, no related, playsinline) inside the app | `videoBlock` 626-633, click 2011-2017 | video URL (see EX-14) | YT: `once the embed has loaded, the bar is still under it…` |
| EX-13 | «باز کردن در یوتیوب» bar under every player (red YouTube mark at the start edge, arrow at the end), plain `youtube.com/watch?v=` link (a Short keeps `/shorts/`), new tab, noopener noreferrer; absent for a non-YouTube link; bar stays reachable after the embed loads | `videoBlock` 629-632, `ytWatch` 619-623, `ytId` 615 | video URL | YT: `the squat's player has a bar outside the box the iframe fills`; `it links to the plain watch address, in a new tab, no referrer`; `Farsi words, YouTube's red mark at the start edge, the arrow at the end, 44 px+ tall, as wide as the player`; `the ▶ is still there and the bar is the thing under the finger`; `a Short keeps its /shorts/ address, a tall player and a bar as wide as it`; `a link that is not a YouTube address gets no YouTube bar`; `a tap on the bar opens the watch address in a new tab`; `and the app stays where it was (the row is still open, the route did not change)` |
| EX-14 | Which video plays: the Spine's video first, then the library (name matched loosely: case, accents, punctuation ignored), then the exercise's own `video`; none means no player at all | `videoFor` 534, `libKey` 532 | `exercises.<id>.spineVideo`, `library{}`, `exercises.<id>.video` | YT (uses `video`) |
| EX-15 | Every YouTube link shape plays (watch?v=, youtu.be/, shorts/, embed/, live/, v/); embed from `www.youtube.com` (never nocookie) | `ytId` 615, click 2015 | — | YT (watch and shorts shapes) |
| EX-16 | Spine overlay: on every open the app asks the server for the Farsi Spine (steps, cues, purpose, on-court line, video) and these replace the course's own copies; the Spine's single fault replaces the old mistakes list; with no Spine entry the course's text stays | `applySpine` 2063-2080, `refreshSpine` 2081-2095 | server RPC `get_exercises_fa`; `exercises.<id>.spine`; key `tps.spinefa` | CC allows the call through (`r.continue()`) but checks nothing about its result |
| EX-17 | The last Spine answer is kept on the phone and used first at the next open, so the course shows it offline; if unchanged nothing is rewritten; if changed the current screen repaints (unless step mode is open) | `startApp` 2097, `refreshSpine` 2090-2093 | `tps.spinefa` | — |
| EX-18 | Local modes (`?local`, `?content`) never call the Spine | `refreshSpine` 2082, `startApp` 2097 | — | — |

## 6. Learn (LE)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| LE-01 | Learn tab: paper header «آموزش», eyebrow «N درس کوتاه», «؟», subtitle «هر چیزی که برای تمرین درست باید بدانی…» | `viewLearn` 986-999 | `learn.lessons` (count) | CC-screen `learn` (tour target `.section .list-row`) |
| LE-02 | Lessons grouped in shelves: a picture band per group («بخش N» + group name; the picture of the group's first lesson), then numbered rows (the lesson's place in reading order); bands only when there is more than one group | `viewLearn` 989-999 | `learn.lessons[].group/.order/.id`; `ART.lesson` | CC-screen `learn` |
| LE-03 | Lesson row: outlined numeral (small from 10), title, up to two lines of summary, «برای: <audience>» only for a lesson whose audience differs from the most common one (e.g. the parents' guide) | `viewLearn` 991-995 | `learn.lessons[].title/.summary/.audience` | CC-screen `learn` |
| LE-04 | Locked lesson row (demo): grey numeral, lock icon | `viewLearn` 995 | `learn.lessons[].locked` | CC-screen `learn` |
| LE-05 | Lesson page: green cover with the lesson's picture, eyebrow «درس N، <group>», title, summary; then the prose | `viewLesson` 1003-1019 | `learn.lessons[].title/.summary/.id/.group`; `ART.lesson` | CC-screen `lesson` (tennis-demands) |
| LE-06 | Lesson sections render: heading (`h`), paragraphs (`p[]`), bullet list (`list`), numbered list (`ol`), highlighted callout (`callout`), warning card (`warn`) | `viewLesson` 1010-1017 | `learn.lessons[].sections[].h/.p/.list/.ol/.callout/.warn` | — |
| LE-07 | A « · » inside lesson or test text is drawn as the short bar (never a dot beside a Persian digit); all text escaped | `tx` 982, `dots` 545 | — | CC: no-dot rule on shell text only (content paragraphs are excluded) |
| LE-08 | Locked lesson page (demo): «این بخش در نسخهٔ کامل باز می‌شود», summary, line «این درس و N درس دیگر در نسخهٔ کامل است.» | `viewLesson` 1007-1008, `viewLocked` 434 | `learn.lessons[].locked`, `.summary` | CC-screen `lesson-locked` (growth) |
| LE-09 | Lesson not found: «این درس پیدا نشد» | `viewLesson` 1005 | — | — |
| LE-10 | Lessons sorted by `order` (missing order goes last); a content file per lesson batch is merged | `lessonsOrdered` 979, `ingest` 79 | `learn.lessons[].order` | — |
| LE-11 | The lesson's/test's `icon` field is never drawn (emoji stripped) | `noEmoji` 431 (locked page), design rule | `learn.lessons[].icon` | CC: `no emoji in what the shell draws` |
| LE-12 | Lesson cover pictures by lesson id (33 ids mapped in `ART.lesson`; a lesson not listed gets the plain green banner) | `ART.lesson` 480-511 | `ART.lesson[id]` | — |

## 7. Tests (TE), including test day, 1RM calculator, Yo-Yo player, results sheet, print

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| TE-01 | Tests tab: green cover (test-day picture), eyebrow «آزمون‌های ساده», title «آزمون», «؟», subtitle «با متر، کرنومتر و یک همراه…» | `viewTests` 1264-1269 | `ART.testday` | CC-screen `tests` (green cover; targets `.section .list-row`, `.bhelp`) |
| TE-02 | Green card «چرا آزمون می‌دهیم؟» (explains weeks 4, 8, 12, 16 and that tests are optional) | `viewTests` 1270 | — | CC-screen `tests` |
| TE-03 | Test-day fold (title from content): intro, «فقط اگر همهٔ این‌ها درست است، امروز آزمون بده» list, ready note, «ترتیب و استراحت» numbered list, order note, «گرم کردن روز آزمون، هر بار همین، به همین ترتیب» list, split paragraph | `viewTests` 1271, `testDayBody` 1249-1259 | `tests.day.title/.intro/.ready/.readyNote/.order/.orderNote/.warmup/.split` | — |
| TE-04 | «روز آزمون، به همین ترتیب»: the non-optional tests as numbered rows; «بیرون از روز آزمون»: the optional ones without numerals | `viewTests` 1268, 1272-1273 | `tests.tests[].optional` | CC-screen `tests` |
| TE-05 | Test row: title, a bold badge + the «why» line (2 lines), go chevron; a locked test shows grey numeral and lock | `viewTests` 1266-1267 | `tests.tests[].title/.badge/.why/.locked` | CC-screen `tests` |
| TE-06 | Test page: green cover with the test's picture, eyebrow «آزمون، <badge>», title; prose on paper | `viewTest` 1288 | `tests.tests[].title/.badge/.id`; `ART.test` | CC-screen `test` (broad-jump) |
| TE-07 | Test page sections in order: «چرا این آزمون؟» (why), warning card (caution, with `cautionTitle`), the RM-guide table (columns «شما، آزمون، برچسب»; title `rmTitle`), RM explanations (`rmWhy`, optional bold lead), «وسایل», «آماده‌سازی», green helper card (`helperTitle`), «انجام آزمون», «چند بار؟», callout «چه عددی یادداشت کنی:», (calculator or Yo-Yo card), «اشتباه‌هایی که نتیجه را خراب می‌کند», «هر بار یکسان», «تغییر واقعی چقدر است؟» (`clearTitle`), «کِی آزمون بدهی؟», results sheet | `viewTest` 1289-1308 | `tests.tests[].why/.caution/.cautionTitle/.rmGuide/.rmTitle/.rmWhy/.equipment/.setup/.helper/.helperTitle/.steps/.tries/.record/.mistakes/.standard/.clearChange/.clearTitle/.when` | CC-screen `test` (broad-jump only; the unlocked ones carry made-up text) |
| TE-08 | RM-guide and results tables scroll sideways inside their own box (the page does not) | `viewTest` 1291, 1306 (`.table-wrap`) | — | CC: `<w> test…: nothing runs sideways` |
| TE-09 | Results sheet: «برگهٔ نتایج», a blank table to draw on paper — columns default «تلاش ۱، تلاش ۲، تلاش ۳، عدد نهایی», rows default «هفتهٔ ۰ روز اول/دوم، هفتهٔ ۴، ۸، ۱۲، ۱۶», first column header default «روز»; a test can override all three; «اینجا چیزی ذخیره نمی‌شود» | `viewTest` 1285-1307 | `tests.tests[].sheet.cols/.rows/.first` | CC-screen `test` |
| TE-10 | Print button «چاپ این صفحه» calls the browser's print | `viewTest` 1308, click 2035 | — | — |
| TE-11 | Locked test page (demo): reason, green pills «صدای آزمون داخل اپ» (if `player`) and «ماشین‌حساب سقف داخل اپ» (if `calc`), line «این آزمون و N آزمون دیگر، با راهنمای کامل و برگهٔ نتایج، در نسخهٔ کامل است.» | `viewTest` 1282-1284, `viewLocked` 434 | `tests.tests[].locked/.why/.player/.calc` | — |
| TE-12 | Test not found: «این آزمون پیدا نشد» | `viewTest` 1281 | — | — |
| TE-13 | Test with `calc: 'one-rep-max'` shows the «سقف» calculator card; with `player: 'yo-yo-ir1'` shows the Yo-Yo sound card | `viewTest` 1299-1300 | `tests.tests[].calc/.player` | CC-screen `test-1rm`, `test-yoyo` (both unlocked in memory) |
| TE-14 | 1RM calculator card: title (`calcTitle`, default «سقف»), intro (`calcIntro`), three boxes «کیلوگرم» (decimal keypad), «تکرار» (numeric), «RPE» (decimal), a big result «≈ N» with «کیلوگرم برای یک تکرار», a trust grade line, a «from» explanation, optional body-weight box «وزن بدن (اختیاری)» and a ratio line, note «اینجا چیزی ذخیره نمی‌شود…» | `ormCalc` 1050-1064, `paintOrm` 1067-1087 | `tests.tests[].calcTitle/.calcIntro/.calcHelp/.calcHelpTitle` | CC-screen `test-1rm` (types 100, 5, 8) |
| TE-15 | Calculator maths: reps in reserve = 10 − RPE; effective reps = reps + reserve; Epley on effective reps; a true single at RPE 10 equals itself; result rounded to 2.5 kg | `estimateOneRM` 1037-1044, `ORM_ROUND_KG` 1026 | — | — |
| TE-16 | Over 10 effective reps: no number, text «N تکرار با N تکرار باقی یعنی … تکرار تا ناتوانی. بیشتر از ۱۰، حساب فقط یک حدس است…» | `paintOrm` 1074-1077, `ORM_MAX_EFFECTIVE` 1025 | — | — |
| TE-17 | Trust grade by effective reps: ≤3 «دقیق» (green 1), ≤6 «خوب» (2), above «تقریبی» (3), each with a hint line; «چقدر به آن اعتماد کنی» | `ormQuality` 1045-1049, 1083-1085 | — | — |
| TE-18 | «from» line: «هیچ تکراری در تو نمانده بود» or «N تکرار دیگر در تو مانده بود» + the grade hint; empty state «وزنه، تکرار و RPE را وارد کن.» | `paintOrm` 1081, 1085 | — | — |
| TE-19 | Body-weight ratio: «یعنی N برابر وزن بدنت…» (two decimals, Persian decimal mark) when a body weight is typed | `paintOrm` 1086 | — | — |
| TE-20 | The calculator accepts Persian and Arabic-Indic digits and «٫» or «,» as a decimal point; results live as you type | `toNum` 1027-1035, input listener 1088 | — | — |
| TE-21 | Help fold under the calculator (title `calcHelpTitle`, default «این چطور کار می‌کند؟»; paragraphs with optional bold lead) | `ormCalc` 1051, 1063 | `tests.tests[].calcHelp[].b/.t`, `.calcHelpTitle` | — |
| TE-22 | Yo-Yo card on the test page: «صدای آزمون», explanation, button «باز کردن صفحهٔ آزمون» | `yoyoCard` 1226 | — | CC-screen `test-yoyo` |
| TE-23 | Yo-Yo full-screen page: title «آزمون یو-یو (Yo-Yo IR1)», «پشت خط شروع بایست», hint (turn volume up, test the sound, screen stays on, do not leave, the helper counts warnings and presses «پایان آزمون» twice after the second late arrival), buttons «امتحان صدا» and «شروع آزمون», a ✕ close | `yyOpen` 1203-1209, `yyShell` 1197-1202 | — | CC: `<w> yo-yo player: open, no small text, no "·"/emoji, controls 44 px, nothing sideways`; `<w> yo-yo player: its primary button is not green on green` |
| TE-24 | «امتحان صدا»: three 880 Hz beeps | `yyTestSound` 1141-1145 | — | — |
| TE-25 | Start: runs the published Yo-Yo IR1 timetable (15 speed levels 10 to 19 km/h: runs per level 1,1,2,3,4,8…; one run = 2×20 m then 10 s active recovery; 5 s countdown) | `YOYO_LEVELS` 1092-1095, `yoyoPlan` 1098-1109 | — | — |
| TE-26 | Beep pattern: three short 520 Hz «get ready» beeps (3, 2, 1 s before the go), a double high 1175 Hz beep at the start of a new level, a single 880 Hz at go, at the turn and at home; scheduled ahead on the audio clock | `yoyoEvents` 1110-1120, `yyLoop` 1168-1177, `yyTone` 1121-1129 | — | — |
| TE-27 | Running screen: level text «سطح N، رفت‌وبرگشت i از n» (prefixed «بعدی:» in recovery), speed «N کیلومتر بر ساعت», a big seconds-left clock (one decimal), phase text (آماده پشت خط شروع / بدو تا خط ۲۰ متر / برگرد به خط شروع / ریکاوری: آرام تا خط ۵ متر و برگرد), finished distance «N متر» | `yyRenderRunning` 1210-1215, `yyPaint` 1157-1167, `yyState` 1146-1155, `yyLevelText` 1156 | — | — |
| TE-28 | Screen kept awake during the test; re-requested and the audio resumed when the page returns to view | `yyKeepAwake` 1130-1135, visibility listener 1241-1244 | — | — |
| TE-29 | Stop is a two-tap: first tap changes the red button to «برای پایان، دوباره بزن» for 3 s, second tap within 3 s ends the test (a brush on the screen cannot end it); the ✕ close is hidden while running | click 1233-1237, `yyShell` 1201 | — | — |
| TE-30 | Stopping by a miss counts one run fewer (the last run whose end beep has passed was the missed one); finishing all levels counts all | `yyStop` 1186-1196 | — | — |
| TE-31 | The test ends by itself one second after the last run | `yyLoop` 1176 | — | — |
| TE-32 | Result screen: «آزمون تمام شد» (or «همهٔ سطح‌ها تمام شد!»), a distance with ± buttons («− ۴۰» / «+ ۴۰», aria «۴۰ متر کمتر/بیشتر») to correct the count by one run (40 m) within 0 to the last run, last level «آخرین سطح: ۱۳٫۲» or «هنوز هیچ رفت‌وبرگشتی تمام نشده» | `yyRenderResult` 1216-1225, click 1238 | — | — |
| TE-33 | VO2max estimate «VO2max تخمینی ≈ N» = distance × 0.0084 + 36.4, with unit line «میلی‌لیتر اکسیژن برای هر کیلوگرم در دقیقه» and a Bangsbo caveat; shown only when a run was completed | `yyRenderResult` 1222-1223 | — | — |
| TE-34 | Close («بستن» or ✕) closes the Yo-Yo page (not while running) and returns page scroll; nothing is saved | click 1239 | — | — |
| TE-35 | Tests list in the guide and tour link straight to a test only if it is open (demo never sent into a lock) | `testHref` 1916-1919 | `tests.tests[].locked` | — |

## 8. Tour & guide (TG)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| TG-01 | The tour runs once on a first open, for buyer and demo visitor alike, 700 ms after Start paints; not when the person arrived on a deep link (any hash not starting with `#/start`); `?tour=1` always plays it | `maybeTour` 1962-1967 | `tps.toured`; `?tour` | CC: tour block (page with `toured:false`) |
| TG-02 | Replay from the guide's «پخش راهنما» button | `viewGuide` 1929, click 2029 | — | — |
| TG-03 | Tour mechanics: four dimmer panes with a real hole, a clay ring on the real control, a card with title, `n/total` (Persian digits), body, «→» back (not on step 1), the next button (default «بعدی ←»; last «تمام» etc.), «رد کردن راهنما» (not on the last step) | `buildTour` 1794-1825, `placeTour` 1827-1903 | — | CC: `tour: it walks all its steps (15 in the demo)`; `tour: every step after the first two rings a real control`; `tour: no text under 12 px on its card` |
| TG-04 | Card placed below the ring, or above, or pinned to the better edge on short phones; an arrow tip points at the ring; centred when the target is off screen | `placeTour` 1858-1881 | — | — |
| TG-05 | Taps on the dimmed area are swallowed; on a step marked `act` the target stays tappable and a real tap moves on after 420 ms | `buildTour` 1804, 1823; `tourTap` 1768-1775 | — | — |
| TG-06 | The ring follows scroll, resize and rotation; smooth scroll to the target unless reduced motion is on | `tourSettle` 1735-1759, `tourReflow` 1761-1764, `reduced` 1512 | — | — |
| TG-07 | Steps that change screen wait for the router (hash change), then run their `before` hook | `tourShow` 1717-1728, `tourAfterRoute` 1731, hashchange 2053 | — | — |
| TG-08 | The tour opens step mode for real: tour session = the first real (non-test) session of the first loaded week, warm-up index aware | `tourSession` 1518-1536, `openAt` 1543 | `programme.weeks[].plans[age]` | CC (15 steps run in the demo) |
| TG-09 | Finishing returns to Start; skipping or finishing closes step mode if open; tour tears down | `endTour` 1694-1706 | `tps.toured` set on start (`markToured` 1683) | — |
| TG-10 | Step 1 «این راهنما یک دقیقه است» (button «شروع کن») | `tourSteps` 1547-1552 | — | CC (counted in 15) |
| TG-11 | Step 2 «کل اپ، همین پنج بخش» rings the tab bar | 1554-1559 | — | CC `start` target `#tabs` |
| TG-12 | Step 3 «اول نسخه‌ات را انتخاب کن» rings `[data-tour="version"]` | 1561-1567 | — | CC `start` target |
| TG-13 | Step 4 «قبل از اولین جلسه، این را بخوان» rings `#safety`; dropped when the content has no safety block (checked against content, not the DOM) | 1569-1579 | `start.safety` | CC `start` target `#safety` (step count 15 includes it) |
| TG-14 | Step 5 «۱۶ هفته، ۴ بلوک» rings `.block-card .weeks` (demo adds the open-week sentence) | 1581-1586 | `programme.weeks` | CC `programme` target |
| TG-15 | Step 6 «هر هفته، سه جلسهٔ اصلی» rings `.session-card` | 1588-1594 | — | CC `week` target |
| TG-16 | Step 7 «هر ردیف یک تمرین است» rings the first non-warm `.ex` | 1596-1601 | — | CC `session` target |
| TG-17 | Step 8 «جلسه را قدم‌به‌قدم ببر» rings `.cta-bar .btn.primary` (an `act` step: a tap or «بعدی» opens the session) | 1603-1609 | — | CC `session` target |
| TG-18 | Step 9 «اول گرم کردن» opens step mode at item 0, rings `.step-body .rest` (only when the session starts with a warm-up) | 1611-1616 | — | CC `warm-up` step check |
| TG-19 | Step 10 «فقط همین یک دکمه» opens step mode at the first exercise, rings `.step-foot .btn.primary` | 1618-1624 | — | CC step checks |
| TG-20 | Step 11 «کجای جلسه‌ای» rings `.step-top` | 1626-1631 | — | CC step checks |
| TG-21 | Step 12 «دنبال یک حرکت می‌گردی؟» closes step mode, rings `.search` | 1633-1640 | — | CC `exercises` target |
| TG-22 | Step 13 «درس‌ها» rings the first lesson row (demo: «N درس در نسخهٔ نمایشی باز است») | 1642-1648 | `learn.lessons` | CC `learn` target |
| TG-23 | Step 14 «ببین تمرین جواب داده یا نه» rings the first test row (demo: «N آزمون از M») | 1650-1656 | `tests.tests` | CC `tests` target |
| TG-24 | Step 15, buyer: «همین بود» rings «؟», says the app opens offline after the first sign-in, button «برویم سراغ برنامه» | 1667-1673 | — | CC `tests` target `.bhelp` |
| TG-25 | Step 15, demo: «تا اینجا نسخهٔ نمایشی بود» with the counts and a green «خرید نسخهٔ کامل از واتساپ» button (`data-buy="tour"`), button «تمام» | 1660-1666 | `programme.weeks`, `tests`, `learn` | CC (demo run; the buy button is not clicked) |
| TG-26 | The step list is filtered by each step's `when` (step 4) | 1675 | — | — |
| TG-27 | Guide screen (#/guide): paper header «نقشهٔ اپ» (eyebrow «راهنما»), back to Start | `viewGuide` 1921-1925 | — | CC-screen `guide` |
| TG-28 | Guide card «راهنمای تصویری، یک دقیقه» with «پخش راهنما» | 1927-1929 | — | CC-screen `guide` |
| TG-29 | Guide «پنج بخش»: five link rows with the tab icons taken from the tab bar; lesson and test counts from the content | 1931-1936 | `learn.lessons`, `tests.tests` (counts) | CC-screen `guide` |
| TG-30 | Guide «چیزهایی که دیر پیدا می‌شوند»: version change (to #/setup), step mode, warm-up timer, exercise search, 1RM calculator (to the strength test or the list), Yo-Yo sound (to that test or the list), print the results sheet | 1938-1945 | `tests.tests[].locked` | CC-screen `guide` |
| TG-31 | Guide closing card: demo «این نسخهٔ نمایشی است» with counts and buy actions; buyer «بدون اینترنت هم باز می‌شود» (what is stored) | 1947-1954 | `learn`, `tests` | CC-screen `guide` (demo) |
| TG-32 | Plausible: `Tour opened`, `Tour finished`, `Tour skipped` (demo mode only) | `startTour` 1684, `endTour` 1702 | — | — |

## 9. Account, sign-in & offline (AC)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| AC-01 | Sign-in screen (nobody signed in): hero picture, logo, «امیر اردکانی», title «سیستم آمادگی جسمانی تنیس», line «۱۶ هفته تمرین، آموزش و آزمون؛ روی گوشی شما، حتی بدون اینترنت.», username and password fields, «ورود» button, two help lines, «amirardekani.com» | `index.html` 82-120 | — | CC: `sign in: no small text, no "·"/emoji, controls 44 px, no yellow, nothing sideways`; `sign in: the button is green, not clay`; `sign in: no page errors` |
| AC-02 | Sign-in shows without waiting for the library: decided synchronously from localStorage (any `tps-auth` or `tps-auth.N` key means signed in); storage blocked takes the slow path | `index.html` inline script 45-58 | `tps-auth*` | CC (no session case only) |
| AC-03 | Username field prefilled with the last user who signed in on this phone | `index.html` 59-60, `showSignIn` 222 | `tps_last_user` | — |
| AC-04 | Username/password fields carry the right autocomplete names so the phone's password manager offers to save and fill | `index.html` 100-110 | — | — |
| AC-05 | Password reveal: an eye button toggles password/text, icon and aria label («نمایش رمز» / «پنهان کردن رمز») change, focus returns to the field | `showSignIn` 223-229 | — | — |
| AC-06 | The password field is hidden again on submit (so the phone's save-password prompt appears) | `showSignIn` 232 | — | — |
| AC-07 | Auto-submit: when the phone fills both fields, the form submits by itself once (button says «در حال ورود…»); never after a refusal, after any typing or paste, after the eye, or after 6 s | `showSignIn` 212-221, 229 | — | — |
| AC-08 | Username lower-cased, trimmed, Persian/Arabic digits folded to 0-9; password tried as typed first, then with digits folded and ends trimmed | `foldDigits` 115-118, `showSignIn` 233-243 | — | — |
| AC-09 | Sign-in goes to the server as `tps.<username>@amirardekani.com` (the buyer never sees an email) | `showSignIn` 239, `LOGIN_PREFIX/LOGIN_DOMAIN` 110 | auth `signInWithPassword` | — |
| AC-10 | On success: username remembered, password saved to the phone's credential store (1.2 s cap), button «وارد شدید», the page reloads after 0.4 s | `showSignIn` 244-250 | `tps_last_user`; `PasswordCredential` | — |
| AC-11 | Errors: banned account «این حساب به سیستم آمادگی جسمانی تنیس دسترسی ندارد…» (and its copy is wiped); wrong login «نام کاربری یا رمز درست نیست…»; anything else «الان ورود ممکن نشد. اینترنت را بررسی کنید…» | `showSignIn` 251-257, `NO_ACCESS/NO_NET` 119-120 | — | — |
| AC-12 | A signed-in open: session read (8 s cap); account row read (`username`, `revoked_at`) | `bootCloud` 318-345 | server `tps_accounts`; `tps-auth` | — |
| AC-13 | Revoked or missing account: the phone's copy is deleted, login record removed, signed out, sign-in shown with the no-access message | `revokeHere` 270-276, `bootCloud` 339 | IndexedDB `tps`; `tps.last` | — |
| AC-14 | Banned token on an open also triggers revoke | `bootCloud` 327 | — | — |
| AC-15 | Content sync: lists the server's content rows (key, version, 15 s cap), downloads only changed files one by one with progress «در حال دریافت کتاب… i از n» (60 s cap each), keeps every finished file even if the connection drops, the manifest row last | `syncContent` 280-316 | server `tps_content` (key, version, body); IndexedDB | — |
| AC-16 | Offline copy: IndexedDB `tps`, store `docs`, key `<user id>/<content key>` → `{version, body}`; about 2.3 MB | `DOCS` 141-162 | IndexedDB | — |
| AC-17 | Opens with no connection from the copy, with no time limit (buy once, keep it); a real sign-out removes the session so offline then asks for sign-in | `bootCloud` 328-333, `storedUserId` 135-138 | `tps-auth`, `tps.last` | — |
| AC-18 | No connection and no copy yet: «کتاب هنوز روی این گوشی نیست» + «بار اول، اپ باید به اینترنت وصل باشد…» | `bootCloud` 346-349, `showMessage` 128 | — | — |
| AC-19 | No connection at sign-in screen shows the «ورود ممکن نشد» message (not "wrong password") | `bootCloud` 330-332 | — | — |
| AC-20 | After a download the app asks the browser not to clear the copy when space runs low | `syncContent` 313-314 | `navigator.storage.persist` | — |
| AC-21 | Account block in Setup: «حساب» heading, «وارد شده با <username>» (left-to-right), «خروج» button, install instructions (iPhone: Safari, Share, Add to Home Screen; Android: ⋮ menu, Install app / Add to Home screen), line that the book stays and opens offline | `accountBlock` 354-362 | `ACC.username` | CC-screen `setup` (demo block only) |
| AC-22 | Sign out: confirm dialog «از حساب خارج می‌شوید؟ کتاب روی همین گوشی می‌ماند…», signs out on this phone only (4 s cap), clears `tps-auth*`, reloads; the copy stays | `signOut` 262-267, click 2030 | `tps-auth*` | — |
| AC-23 | Clock fix: a 401 «JWT expired» (phone clock behind) triggers ONE session refresh and one repeat of the call; a refresh that gets no answer is not a refusal (saved copy kept) | `fetchRetryExpired` 173-197 | auth refresh | — (its own test: `scripts/test_fetch_retry.js`, not one of the two read) |
| AC-24 | Supabase library is local (`lib/supabase.js`), loaded deferred; the app waits up to ~3 s for it; its own storage key `tps-auth` keeps this app apart from the other apps on the site | `sbReady` 198-204, 164-165 | `tps-auth` | — |
| AC-25 | Server access rules: buyer reads content only with an active account row (`tps_member()`); public sign-up is on so authenticated alone proves nothing; coach reads/writes; nothing about the buyer stored beyond the login | `supabase/tps_01_accounts_content.sql` | tables `tps_accounts`, `tps_content`, `tps_publish_keys`; functions `tps_member`, `tps_publish` (closed by tps_03) | — |
| AC-26 | Logins are made, reset, revoked (ban + `revoked_at`, stored password cleared) and restored by the `tps-login` function, coach only; username `[a-z0-9_]{3,32}`; typed passwords 8-72 printable English characters; generated password is three words + two digits; `create` never touches an existing username | `supabase/functions/tps-login/index.ts` | `tps_accounts` | — |
| AC-27 | Local test modes: `?local=1` / `?content=<folder>` read JSON files next to the app (no sign-in, no Spine, no account block); `?stub=1` a fake backend | `loadLocalContent` 88-98; `index.html` 42-49 | `content/manifest.json` | — |
| AC-28 | Load failure card «محتوا بارگذاری نشد» with the error text | 2099-2101 | — | — |
| AC-29 | Content loading rules: files ingested by name prefix (start, programme*, exercises*, learn*, tests, library); programme files merged (blocks, extra keys such as `addonGuide`, weeks sorted); the library name-to-video map indexed loosely | `ingest` 70-82, `finishContent` 83-86 | manifest `files` order | — |

## 10. Demo & selling (DM)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| DM-01 | `?demo=1`: no sign-in; content from the public server function `tps_demo()` (20 s cap); not combined with local modes | `index.html` 38-44; `bootDemo` 384-397 | server RPC `tps_demo` | CC and YT (answered from the real call / a stub) |
| DM-02 | Demo contents: week 1 whole (both ages, core and add-on), every exercise week 1 uses (and its alt) open; the four block names/goals and add-on guide whole; the broad-jump test; test-day rules; three lessons (read-your-card, rpe-weights, tennis-demands); the start page; the video library | `supabase/tps_02_demo.sql` cfg | `weeks [1]`, `tests ['broad-jump']`, `lessons [...]` | CC (checks screens, not the picks) |
| DM-03 | Everything else arrives as a card only (name, icon, a line) marked `locked: true`; a lock is real, nothing sits behind it | `tps_demo()` | `locked`, stripped fields | — |
| DM-04 | Demo bar at the top «نسخهٔ نمایشی، بخشی از دوره باز است» + «خرید نسخهٔ کامل» (opens WhatsApp; `/tennis/` fallback) | `index.html` 66; `app.js` 2098 | — | CC-screen includes `.demo-bar` text in the no-dot/emoji check |
| DM-05 | The buy button opens WhatsApp (+44 7435 363461) with «سلام امیر، نسخه‌ی نمایشی رو دیدم و می‌خوام «سیستم آمادگی جسمانی تنیس · سطح ۲» رو بخرم.» already typed | `BUY_URL` 374 | — | — |
| DM-06 | Buy block on locked pages, Setup, demo-failed, guide and the last tour step: green «خرید نسخهٔ کامل از واتساپ» (outlined on failed/guide), «دربارهٔ دوره و قیمت» to `/tennis/`, «قبلاً خریده‌اید؟ ورود» to `./` | `buyActions` 409-412 | — | CC-screen on `setup`, `guide`, `lesson-locked`, `locked-week` |
| DM-07 | Locked page: cover with the under-covers picture, eyebrow «<kind>، قفل», title, summary, card «این بخش در نسخهٔ کامل باز می‌شود», optional pills/why/line, buy block; emoji stripped from everything passed in | `viewLocked` 434-442, `noEmoji` 431 | locked item's card fields | CC-screen `locked-week`, `lesson-locked` |
| DM-08 | Locked lists: lock icon on rows (Exercises, Learn, Tests), outlined/grey week tiles | `LOCK` 375 | `locked` | CC-screen |
| DM-09 | Demo-only counts in text: open weeks, open exercises, open lessons/tests (Start door, Programme footer, Exercises subtitle, guide, tour) | `openWeeksText` 378, `lockedCount` 377 | — | — |
| DM-10 | Demo failed: «الان باز نشد», «اتصال برقرار نشد», «اینترنت را بررسی کنید… با فیلترشکن امتحان کنید», «دوباره امتحان کنید» (reloads), buy block | `demoFailed` 399-405, click 2000 | — | — |
| DM-11 | Plausible loads in demo mode only (`amirardekani.com`); events `Demo opened`, `Demo failed`, `Demo locked {kind,item}`, `Demo buy {from}` (from = start, bar, setup, failed, guide, tour or the locked kind), plus the tour events | `index.html` 38-44; `track` 379-382; click 1999 | — | — |
| DM-12 | The demo uses no service worker and no offline copy (needs the connection) | `bootCloud` 319 vs `bootDemo` 384 | — | CC/YT block service workers |
| DM-13 | Demo tour and guide carry the demo wording and the buy button; links never send a demo visitor into a lock | 1584, 1660-1666, 1947-1951, 1916 | — | CC (15 steps in the demo) |
| DM-14 | Page `<meta name="robots" content="noindex,nofollow">` | `index.html` 7 | — | — |

## 11. Look & Farsi details (LF)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| LF-01 | Every number is drawn in Persian digits (`fa()`), including «۳ × ۸», times, counts | `fa` 22 | — | — |
| LF-02 | Never a middle dot next to a digit: separators are a short drawn bar (`SEP`, `sepJoin`), `dots()` and `tx()` convert « · » inside content; eyebrows use «،» | `SEP` 543-545, `tx` 982 | — | CC: `<w> <screen>: no "·" next to a Persian digit…` and header «no "·" next to a Persian digit» |
| LF-03 | No emoji anywhere in the shell (they paint yellow); lock, stopwatch, gear are drawn icons; content `icon` fields are never shown; ✓ and ✕ are allowed | `noEmoji` 431, `IC` 415-424 | — | CC: same labels as LF-02 (allows ✓ ✕) |
| LF-04 | No yellow, gold or amber colour on any screen | CSS | — | CC: `<w> <screen>: no yellow, gold or amber on screen`; `app.css: no gold or ochre (#A8741C, #F3D9A6, --ochre as a colour)` |
| LF-05 | No capitals-style text and no letter-spacing in the stylesheet | CSS | — | CC: `app.css: no text-transform: uppercase and no letter-spacing` |
| LF-06 | No text under 12 px (every screen; and the sheet itself) | CSS | — | CC: `<w> <screen>: no text under 12 px`; `app.css: no font size under 12 px` |
| LF-07 | Every tap target at least 44 px (round controls too) | CSS | — | CC: `<w> <screen>: every control 44 px to hit` |
| LF-08 | Nothing scrolls sideways at 390, 375 and 320 px | CSS | — | CC: `<w> <screen>: nothing runs sideways`; YT: `the session does not run sideways` |
| LF-09 | At most one green button per screen; buy buttons are green; the demo bar is the one clay band | CSS | — | CC: `<w> <screen>: at most one green button` |
| LF-10 | A screen with a picture opens on the green cover; one without on the paper header (which screens are which is fixed) | `banner` 556 | — | CC: `<w> <screen>: opens on the green cover / paper header` |
| LF-11 | Right to left: back arrow (→) at the right, go chevron (drawn, pointing left) at the left, ⌄ opens folds, video ▶ still points right; «→ قبلی» and «بعدی ←» in step mode and the tour | `BACK` 537, `GO` 549, `stepNav` 1411, tour 1811-1812 | — | YT: `the demo session opens in a right-to-left page` |
| LF-12 | Number line keeps the course's order: sets first read from the right («۳ × ۸»); rounds «N دور × sets × reps» | `doseLine` 584-595 | — | — |
| LF-13 | Persian decimal mark «٫» in calculator results and Yo-Yo speeds/times | `faN` 1066, `faD` 1096 | — | — |
| LF-14 | English words inside Farsi lines (exercise names, Safari / Share / Add to Home Screen) sit in left-to-right boxes so the line stays right-aligned | `<bdi>` uses 675, 685, 358-361 | — | — |
| LF-15 | Lesson/test paragraphs are escaped; `<b>` only in the shell's own tour and calculator help bold leads | `esc` 23 | — | — |
| LF-16 | Pictures: 43 WebP files in `assets/tps/`; block covers (4), session rooms (gym, court, home), 33 lesson covers, 7 test covers, test-day, session-complete, Start/sign-in walk-on, locked page; subject on the left; a picture that fails takes its own layer away and leaves the green banner | `ART` 468-525, `artLayer` 527 | `ART.*` | — |
| LF-17 | Picture URLs carry `?v=2` (`ART_V`), raised when a file is regraded | `ART_V` 467 | — | — |
| LF-18 | Font: self-hosted Vazirmatn variable, preloaded | `index.html` 124 | — | — |
| LF-19 | Theme colour `#0E4A36` (green), background `#FAF7F2`; no dark mode | `index.html` 6; `app.webmanifest` | — | — |
| LF-20 | Lessons and tests drawn on paper (`.prose`), warnings as a card, callouts, tables inside scroll boxes | `viewLesson`, `viewTest` | — | — |
| LF-21 | Pill labels: places «باشگاه / زمین تنیس / خانه»; regions (مچ پا و پا, ساق و آشیل, زانو, لگن و کشاله ران, همسترینگ, پایین کمر, تنه, شانه, آرنج ساعد و مچ دست); impact (پرشی, فرود (تکنیک), دویدن, بدون ضربه); plans «۲/۳ جلسه در هفته» (defined, not drawn) | `PLACE` 709, `REGION_FA` 37, `IMPACT_FA` 39, `PLAN_LABEL` 35 | `session.place`, `exercises.<id>.tags/.impact` | — |
| LF-22 | Reduced motion respected by the tour's scrolling | `reduced` 1512 | — | — |
| LF-23 | No page errors on any screen (the checks watch for them) | — | — | CC: `<w>: no page errors on any screen`; `tour: no page errors`; `sign in: no page errors`; YT: `<w>: no page errors`, `no page errors on the behaviour run` |

## 12. Level test (LT) — `tennis/level-test.js` on the product page `/tennis/`

| # | What the user sees or does | Where (level-test.js) | Reads | Checked by |
|---|---|---|---|---|
| LT-01 | Intro card: «۲ دقیقه، و سطحت معلوم میشه.», «حدودِ ۱۰ سؤال · بدونِ ثبت‌نام · هیچ‌چی ذخیره نمیشه», «شروع کن» | `intro` 144-148 | — | — |
| LT-02 | 13 questions, asked one at a time with a progress bar; options as buttons; a question is skipped when it can no longer change the result (after a Level 1 decision; the Level 3 markers only while Level 3 is possible) | `QUESTIONS` 20-60, `wanted` 131-136, `remaining` 137, `ask` 150-163 | answers (in memory) | — |
| LT-03 | Questions: age (4 options), tennis years (3), tennis days (3), competition level (5), regular gym time (5, with hint), push-ups 10 (6 for girls/women), side plank 30 s, single-leg calf raise 20, plyometrics, squat over body weight, 5 km run, 4 weeks without pain, and a doctor-flag list with «نه، هیچ‌کدوم» / «آره، دست‌کم یکی» | `QUESTIONS` | — | — |
| LT-04 | «→ قبلی» back link (not on the first question) and, on the result, «دوباره از اول ↺» | `ask` 160, `showResult` 245-246 | — | — |
| LT-05 | A tap is answered then the next question appears after 160 ms; taps within 400 ms of another are ignored (a double-tap cannot skip a question); an already-answered question ignores taps | click 166-190 | — | — |
| LT-06 | After the first start, each new question scrolls into view and takes focus | `keepInView` 138-141, `ask` 162 | — | — |
| LT-07 | Placement rules: Level 1 if under 13, or tennis under 1 year, or gym under 6 months AND at least 2 of the 3 checks not passed (not sure counts as not passed); Level 3 if 1+ year gym AND all 3 checks AND all 4 markers; else Level 2 | `level1Reason` 117-122, `l3Possible` 124-128, `place` 130-135 | — | — (`window.LevelTest.place` is exposed for a console check) |
| LT-08 | Result header: badge number, «نتیجهٔ تو», «سطح N، پایه / پیشرفته / حرفه‌ای» | `showResult` 207-209 | — | — |
| LT-09 | Doctor warning on top of any level (never hides the result): «قبل از تمرینِ سخت، اول پزشک…» | `showResult` 211-214 | `A.doctor` | — |
| LT-10 | Level 1 result: reason line (age / under a year of tennis / new to gym with the named checks missed), extra note for the gym case (practise 2-3 times a week, retest in 4-6 weeks), «سطح ۱ … به‌زودی میاد», buttons «برنامه‌ی اختصاصی ←» (`/form-fa.html`) and «قیمت و جزئیات» (`/index-fa.html#pricing`) | `showResult` 216-229 | — | — |
| LT-11 | Level 3 result: praise line, «سطح ۳ … به‌زودی میاد», same two buttons | `showResult` 230-236 | — | — |
| LT-12 | Level 2 result: «سطحِ پیشرفته دقیقاً برای توست…», conditional notes (new gym: lighter weights; age 13-15: teen version + adult present; tennis days advice: up to 3 / 2 / 1 extra sessions; serious competition: the tournament-week lesson), buttons «خرید از واتساپ 💬» (message already typed) and «داخلش چیه؟» (`#inside`), price line «یه‌بار پرداخت · معادلِ ۲۵ دلار، به تومان» | `showResult` 237-251, `DAYS_NOTE` 195-199 | — | — |
| LT-13 | Every `.js-buy` button on the page opens WhatsApp with «سلام امیر، می‌خوام «…» رو بخرم.» | 255-257 | `.js-buy` | — |
| LT-14 | Nothing stored; only anonymous Plausible events: `Level test start`, `Level test 1`, `Level test 2`, `Level test 3` | click 177, `showResult` 253 | — | — |
| LT-15 | Footer year in Persian digits; scroll-reveal of page sections unless reduced motion | 259-270 | `#yr` | — |

## 13. Service worker & install (SW)

| # | What the user sees or does | Where | Reads | Checked by |
|---|---|---|---|---|
| SW-01 | Worker registered at every signed-in open (not in the demo, not in local modes: `bootCloud` only) | `bootCloud` 319 | `sw.js` | — (CC/YT block workers) |
| SW-02 | Shell cached on install (`./`, app.js, app.css, manifest, `lib/supabase.js`, the font, the icon) under `tps-shell-<hash>`; the old shell cache is deleted on activate; new worker takes over at once | `sw.js` 14-28 | `VERSION` (hash stamped by `scripts/stamp_tps_app.py`) | — |
| SW-03 | Every page load in the folder answers the cached shell first (opens offline); other same-folder files from the cache ignoring the query string, else the network | `sw.js` 41-50 | — | — |
| SW-04 | Other origins (Supabase, YouTube) and non-GET always go to the network | `sw.js` 33 | — | — |
| SW-05 | Pictures (`/assets/tps/`) are cached in their own `tps-art` cache on first view, cache-first, kept across code updates; offline and never seen: the plain green banner shows | `sw.js` 34-40 | `tps-art` | — |
| SW-06 | VERSION `'dev'` caches nothing (local edits show) | `sw.js` 15, 30 | — | — |
| SW-07 | The handbook content is NOT in the worker's cache (it is in IndexedDB per account) | `sw.js` header | — | — |
| SW-08 | Install to home screen: web manifest «سیستم آمادگی جسمانی تنیس» / short «آمادگی تنیس», standalone, start `./`, scope `./`, RTL Farsi, 192 and 512 icons; iOS meta tags (capable, title «آمادگی تنیس», status bar default); apple-touch-icon | `app.webmanifest`; `index.html` 9-16 | — | — |
| SW-09 | The in-app install instructions (Setup) for iPhone and Android | `accountBlock` 361 | — | — |
| SW-10 | Page `<title>` «سیستم آمادگی جسمانی تنیس», `lang="fa" dir="rtl"`, viewport with safe-area | `index.html` 2-6 | — | — |

---

## Row counts

ST 26 · PW 19 · SE 19 · SB 25 · EX 18 · LE 12 (LE-01 to LE-12; a stray placeholder line `EX-L02` sits in that table and counts for nothing) · TE 35 · TG 32 · AC 29 · DM 14 · LF 23 · LT 15 · SW 10.

---

## List 1. Every stored key

localStorage (this phone only, never sent):
- `tps.prefs` — `{age: "adult"|"u16"}`, the chosen version.
- `tps.toured` — `"1"` once the tour has started or run.
- `tps.lastweek` — `{week: N}`, last open week, for Start's «ادامه» button (never a locked week).
- `tps.last` — `{uid, username}`, the buyer's offline sign-in record (not the same as `tps.lastweek`).
- `tps-auth` (and any `tps-auth-…` or `tps-auth.N`) — supabase-js's session for this app, kept apart from the other apps on the site; removed by sign-out and revoke.
- `tps_last_user` — username of the last successful sign-in (prefills the field).
- `tps.spinefa` — the last Farsi Spine answer (JSON list) for offline use.
- (`?stub=1` only) `tps-auth` set to `{"stub":true}`.
- Not storage but remembered in memory while open: exercise search text and chip, the Yo-Yo result, calculator inputs (none saved).

IndexedDB:
- database `tps` (version 1), object store `docs`, keys `<user id>/<content key>` (content keys: `manifest` plus each content file such as start, programme*, exercises*, learn*, tests, library) holding `{version, body}`. Wiped per user on revoke or on a banned sign-in.

Cache Storage (service worker): `tps-shell-<hash>` (the app shell), `tps-art` (pictures).

Server calls: auth `signInWithPassword`, `getSession`, `signOut({scope:'local'})`, `refreshSession` (clock fix); tables `tps_accounts` (select username, revoked_at), `tps_content` (select key, version; select key, body, version); RPC `tps_demo` (demo, anonymous); RPC `get_exercises_fa` (Spine, anonymous); Edge Function `tps-login` (coach only, from coach.html).

## List 2. Every Plausible event name

All course-app events fire in demo mode only (`?demo=1`); the level test's fire on the product page.
- `Demo opened`
- `Demo failed`
- `Demo locked` (props `kind`: week | exercise | lesson | test; `item`: id)
- `Demo buy` (prop `from`: start | bar | setup | failed | guide | tour | week | exercise | lesson | test)
- `Tour opened`
- `Tour finished`
- `Tour skipped`
- `Level test start`
- `Level test 1`
- `Level test 2`
- `Level test 3`

## Not read or not verifiable

- `tennis/app/app.css` was not in the brief and was not read: visibility of `.sample-bar`, exact colours, and which rules carry the look are taken from `FARSI-PRODUCTS.md` and the CC checks.
- The real content rows (`tps_content`, `course_en`) were not read, so field names are those the code reads; whether every field is present in the live content is unknown.
- The level test's own headless check (if any) is not among the two scripts read; its rows show `—`.
- `scripts/test_fetch_retry.js` (the clock-fix test) was not read.
