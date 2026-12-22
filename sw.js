// AA Performance — Service Worker
// Bump CACHE version any time you push a breaking change to the app shell.
// v3: program.html's app shell changed — it now links the real /manifest.json and
// carries the apple-mobile-web-app-* meta tags, so the pre-cached v2 shell would
// keep an installed athlete on a version that cannot be installed properly.
// v4: program.html's <head> changed — the font stylesheet no longer blocks paint,
// the Supabase SDK now loads ahead of analytics, and the login screen is painted
// from the body instead of from boot(). An installed athlete sitting on the
// pre-cached v3 shell would keep the slow first load offline-first opens are
// most likely to suffer from.
// v5: navigations and the exercise library are stale-while-revalidate rather
// than network-first, and the library joins the pre-cache. The shell keys also
// moved from the full URL to the pathname, so a v4 cache would miss every one.
// v6: the login screen is the Baseline design now — it loads court-sessions.jpg,
// which joins the pre-cache so the second open never waits for it.
// v7: the shell did not change. The worker now leaves /reach/ and /tennis/ alone (the
// Iran reachability probe, and the future paid course, which ships its own worker),
// and activate deletes only this app's own aap-* caches, so a bump here can never wipe
// another app's offline copy on the same origin.
// v8: the shell did not change. The worker also leaves /tennis-testing/ alone (the tennis
// testing app, which keeps its own offline copy of content and saves in localStorage).
// v9: shared.js changed. Its video pop-up (the small play button on circuit items) now embeds
// from www.youtube.com like the inline player does, because the nocookie player was getting
// YouTube's sign-in wall in Iran. shared.js is in the shell and served cache-first, so without
// a bump every installed phone would keep the old pop-up for ever.
// v10: program.html changed. It now draws a workout's "Before you start" card (its `before`
// field), resolves ?workout= links through the database, and reads two more per-side chip
// forms. An installed athlete on the pre-cached v9 shell keeps a renderer that IGNORES
// `before`, so this bump is what gets the new shell onto phones. It is also why the sessions'
// safety wording is only moved into `before` AFTER this version has been live for a while.
// v14: program.html changed (The Card Remembers, 2026-09-24): sets log reps, every card shows
// last time, and the History sheet reads get_my_history(). The session record now carries `log`,
// so the sooner phones leave the v13 shell the sooner their sessions are saved as data.
// v17: program.html changed (The Spine, 2026-09-24): the ⓘ About sheet with Rungs, and cues filled
// from the exercise's entry on cards that carry none of their own. (v16 was the RPE colours.)
// v18: program.html changed (Library → Exercises, the third door, 2026-09-24).
// v20: program.html changed (2026-09-24): exercises inside a circuit show their Spine entry's cues
// when they carry none of their own, the same as a standalone card.
// v26: program.html changed (2026-09-26): the first and last week of a cycle show the
// coach's note for that week (cycles[n].weekNotes) under This Week and at the top of a session.
// Also: Personal Records' "Add your body weight" now opens this app's own weight screen (its
// "Open AA Proof" button led to a Proof that has had no weight screen since 2026-09-12).
// v27: program.html changed (2026-09-26): a day's reset clears every circuit round's RPE on
// programmes written with rx.rounds (it cleared round 1 only), and the Quality mix counts a legacy
// "×3 Rounds" circuit as three rounds, not one. coach.html's Quality check reads rounds the same way.
// v28: program.html changed (2026-09-26): exercise videos come from the Spine entries; the app
// no longer fetches exercise_library.json (retired with its Notion sync), so the shell stops
// pre-caching it.
// v29: program.html changed (2026-09-26): a legacy circuit ("×3 Rounds", no rx) draws all its rounds
// again. Since 2026-09-20 renderCircuit() read parseInt("×3 Rounds") as NaN and drew one round.
// v30: program.html changed (2026-09-26): the in-app chat is gone (the Coach tab opens WhatsApp
// instead), Home puts the training before the habits, and the last ochre and amber are clay/paper.
// v31: program.html changed (2026-09-26): WhatsApp doors at the end of a session and in each
// exercise's About sheet, pre-filled with the day or exercise; the session note stops inviting
// swap requests (Amir answers only on WhatsApp).
// v32: program.html changed (2026-09-26): the "My Plan" tab is now "Game Plan", with a route icon.
// v33: program.html changed (2026-09-26): weight boxes open empty with last time's weight as a hint
//      and a "Same as last" button; Personal Records fill themselves with each new best.
// v34: program.html changed (2026-09-26): the readiness check sets today's targets (REC-2),
//      and a running session's Guided button is visible again.
// v35: program.html and habits.html changed (2026-09-26): today's habits are ticked on Home,
//      in AA Proof's embedded strip (habits.html?embed=1).
// v36: program.html and habits.html changed (2026-09-26, REL-01): both open with no signal from
//      the last plan the phone loaded (localStorage `plancache`), stop waiting at once when the
//      Supabase library could not download, and say what really went wrong when they cannot open.
//      It also carries habits.html's rounded day gate (gatePasses(), b821468), which shipped without
//      a bump of its own.
// v37: shared.js and program.html changed (2026-09-26): the video pop-up reads the same YouTube
//      links as the app (a Short plays in a tall box; a non-YouTube link opens as a link), and
//      a weight typed as "2×20" reads back as a weight, not as 20 reps. habits.html: the six July
//      AA Proof bugs (ecb459a).
// v38: program.html changed (2026-09-26, stage42): the About sheet's "Body parts involved" pills
//      became the muscle map, a front-and-back body with the worked muscles lit.
// v39: habits.html changed (2026-09-26, PRIV-01): the tour, the Crew card and Settings tell a
//      coached athlete they go on the board after their first session, by name, and offer
//      "Keep me off the board" before it happens.
// v40: program.html changed (2026-09-26): ytVideoId() embeds only a YouTube address, the same
//      host check as the site modal; any other link opens as a link.
// v41: program.html changed (2026-09-26, CNT-01): the guide's finish, report and rest-timer cards
//      name the real buttons, and the Library promises a habit tick only when that habit is on.
// v42: program.html changed (2026-09-26, WK-01): opening Guided never pauses a running clock, it
//      resumes at the first unfinished set, and its last button (Finish Session ✓) really finishes.
// v43: program.html changed (2026-09-26, LOG-02): Reset Session, a weight reading and a Personal
//      Record take two taps (armedTap()), and Reset moved away from Send.
// v44: habits.html changed (2026-09-26, PRF-04): the nudge stops asking for the session Proof cannot
//      tick, its OPEN YOUR PROGRAMME button opens the programme, and "logged nothing" means nothing.
// v45: program.html, shared.js and habits.html changed (2026-09-26, HOME-03): the install ask waits
//      for a finished session, its words match the phone, and Proof stops asking coached athletes.
// v46: program.html changed (2026-09-26, WK-03): the session bar never clips the clock, and a Home day
//      card shows "In progress · Resume" for a session started today.
// v47: program.html changed (2026-09-26, A11Y-01): dark mode text reads (--green-ink/--clay-ink), the rest
//      timer is dark in dark mode, the tab bar and labels are 11 px, and the session rating is 44 px.
// v48: program.html and shared.js changed (2026-09-26, NAV-01): the phone's Back button closes the top
//      layer (a sheet, the rest timer, Guided, a screen, the day) instead of leaving the app.
// v49: habits.html changed (2026-09-26, NAV-01): the phone's Back button closes AA Proof's top layer (a
//      sheet, Settings a step at a time, a tab) instead of leaving the app; never in the embedded strip.
// v50: program.html changed (2026-09-26, HOME-01): This Week is built from the session history (Done pills
//      that last the week, the right day suggested, "2 of 3 sessions done this week").
// v51: program.html changed (2026-09-26, BW-01): the weigh-in box sits under the headline number, above
//      the chart and the list; the weight and Records trend lines read in dark mode.
// v52: program.html changed (2026-09-26, DATA-02): a session is filed under the local day it was finished
//      (one date for every save of it), and a session running past midnight keeps its clock and check-in.
// v53: program.html changed (2026-09-26, SHEET-01): the info sheet keeps a trail, with a ‹ Back and the
//      phone's Back stepping back a page before it closes.
// v54: program.html changed (2026-09-26, POL-01): the side rail only in a day view and under the overlays,
//      every screen lights its tab, the demo banner clears the dark toggle and Guided's ✕, dead code gone.
// v55: program.html changed (2026-09-26, PLAN-01): Game Plan folds past and future cycles (the current one
//      open), and the welcome's button opens Day 1.
// v56: program.html changed (2026-09-26, REC-01): the estimated max is off the working card (it stays in
//      Personal Records, which fill themselves and keep "+ Log a max").
// v57: program.html changed (2026-09-26, DATA-02): a day logged but never finished is asked about on a
//      later open ("Tuesday's Day 2 was never sent": Send it / Clear it).
// v58: program.html changed (2026-09-26, HOME-02): Home is led by the training: a small cycle line, done days
//      as small rows, the in-progress card with Resume, and habits / records / weight as one row each.
// v59: program.html changed (2026-09-27, WK-02): the rest timer keeps time in a pocket, and a tick offers Rest.
// v60: program.html changed (2026-09-27, CARD-01/02/03): the working card (one number line, the Last time box,
//      the how-to folded after the first time, small done rows).
// v61: program.html changed (2026-09-27, WK-01): Guided pins the current set, logs the kg on the rest screen,
//      and takes circuits round by round.
// v62: program.html changed (2026-09-27, WK-04): one finish (rate, then Done sends the report once, from an
//      outbox that waits for signal), and Reset in the session bar.
// v63: program.html changed (2026-09-27, WK-04): the session bar's three buttons fit one row on a narrow
//      phone (they ran 22 px past the bar at 360 px), and the armed Reset reads "Reset?".
// v64: program.html changed (2026-09-27, ONB-01): three one-time hints in a new athlete's first session
//      (Start or Guided, the set circle, How hard?), each gone once the athlete does the thing.
// v65: program.html changed (2026-09-27, WK-05): a warm-up circuit is a list (cues on a tap), and a
//      circuit's rest is never invented (it fell back to 60 s).
// v66: program.html and habits.html changed (2026-09-27, NAV-02): the initials button opens Theme,
//      Install, Help, Privacy and Sign out (which sends everything first); Proof's Settings signs out.
// v67: program.html changed (2026-09-27, WK-03): from Start until Done the session bar is one slim line
//      (← Home, clock, Pause, ⋯) and the tab bar hides (Amir's option C).
// v68: program.html changed (2026-09-27, COACH-02): the guide opens in the sheet (your initials, one row on
//      the Coach tab, "How hard?", "tempo", Guided's ?); a Guided mode card.
// v69: program.html changed (2026-09-27, PROG-01): the This cycle card at the top of Home (the week, sessions
//      done, and effort-matched wins), replacing the small cycle line.
// v70: program.html changed (2026-09-27): the working card's "Same as last" button is gone (the open
//      card's Last time box already shows last time); Guided's rest screen keeps its own.
// v71: program.html changed (2026-09-27, CONS-01): one RPE control everywhere (a set, a circuit's rounds,
//      Guided, the session rating and Log a max): 44 px, and a second tap clears it.
// v72: program.html changed (2026-09-27, DS-03): one type scale (seven sizes and a field size, nothing
//      under 11 px), buttons in the app's font, only weights that are loaded; the line of numbers is never cut.
// v73: program.html changed (2026-09-27, NAV-01): one close grammar: Guided's ✕ at the top right, sheets
//      slide down (a handle, a swipe), their Close is a 44 px target.
// v74: program.html changed (2026-09-27, POL-01): Back keeps your place (manual scroll restoration), the
//      Library returns to where it was, the rest screen is solid, a superset's rows fit 320 px, "Session habit".
// v75: program.html and habits.html changed (2026-09-27, A11Y-01): pinch-zoom is on in the training app (5x),
//      and both apps drop only the double-tap zoom (touch-action: manipulation).
// v76: habits.html changed (2026-09-27, PRF-01): the circle is the tick, + is 44 px in the habit's tint,
//      the programme's session is one slim line at the end of Today.
// v77: habits.html and program.html changed (2026-09-27, PRF-03): Today leads with the verdict ("2 to go",
//      On target, Perfect) instead of the day's percentage, and the training app's habits row says the same.
// v78: habits.html changed (2026-09-27, PRF-05): one week strip on Today's card, ticked when on target, is
//      also the day picker (the four day chips went); the card a size smaller; the rank's name is fitted.
// v79: habits.html changed (2026-09-27, PRF-02 part 1): only a level, a rank and a 7+ day streak take the
//      whole screen (a level's reward on it); medals, tiers, a perfect day, a comeback: the wins card on Today.
// v80: habits.html changed (2026-09-27, PRF-02 part 2): the tour is five steps (the row, the week, the level
//      and the Locker, the board, your initials).
// v81: habits.html changed (2026-09-27, PRF-02 part 3): Progress shows the next three milestones, quests only
//      while a run is on, the Locker's road to the next three rewards, Crew opens on the board.
// v82: habits.html changed (2026-09-27, POL-02): one word each (Milestones, Locker), the tab bar lights where
//      you are, Day N is your day, "Off", a grey lock notice, a toast above a sheet, dark buttons at 5:1.
// v83: habits.html changed (2026-09-27, A11Y-01): no label under 11 px anywhere in AA Proof (904 were).
// v84: program.html changed (2026-09-27, DS-01): clay means "look here"; every block is one green, the running
//      bar, Guided, labels and + Log a max green or grey.
// v85: program.html changed (2026-09-27, DS-03 part 2): one primary button (eleven looks were one green one).
// v86: program.html changed (2026-09-27, LIB-01): the Sessions shelves are a list (a photo band, three rows,
//      All N ›), and a session at the right moment: sore → the finished card, the week done → Home.
// v87: program.html changed (2026-09-27, POL-01): the Quality sheet shows no "How we measure it".
// v88: program.html changed (2026-09-27): a week note's rpeDrop never takes a lower day's target under RPE 6.
// v89: program.html and habits.html changed (2026-09-27, DOC-01): comments only, checked against the code.
// v90: program.html changed (2026-09-27, DOC-01 follow-ups): Log a max's form without clay, the guide's Rest
//      line, an article link opens the published row.
// v91: habits.html changed (2026-09-27): EXTRA MILESTONES in Settings, ON A STREAK on the share cards.
// v92: program.html changed (2026-09-27): dead code the DOC-01 pass found, removed (316 lines, no behaviour).
// v93: habits.html changed (2026-09-27): the same for AA Proof (105 lines, no behaviour).
// v94: program.html changed (2026-10-01, CHP-7): a Library session reads `block.rest` like the training day does,
//      so a section's shared rest sits once on its header ("Rest 45s") and every timer in it uses it.
// v95: program.html and shared.js changed (2026-10-05): every in-app video player (a card's How to do it, the
//      About sheet, the pop-up a circuit item's ▶ opens) has an "Open in YouTube" bar under it, a plain
//      youtube.com link the phone hands to the YouTube app or the browser, for athletes in Iran whose embed
//      will not play while those do. shared.js is in the shell and served cache-first, so this bump is what
//      puts the pop-up's bar on installed phones.
// v96: program.html changed (2026-10-10, PROG-02): the day after a cycle's end date Home says Cycle complete, shows
//      the next cycle under Up next and folds the day cards under Repeat a session.
// v97: program.html changed (2026-10-10, PROG-02): after a cycle Home only asks "Ready for Cycle N? Message Amir to
//      start it." (never "Amir is building it"), and Game Plan marks the finished cycle Done.
// v98: program.html and habits.html changed (2026-10-10, coach.html audit TWIN-5): sign-in reads Persian and
//      Arabic-Indic digits as 0-9 in the username, and retries once with them folded (and the ends trimmed)
//      when the password as typed fails. Every password is plain English and ends in digits, so a Farsi
//      keyboard used to fail every sign-in. (Made as v96 on a branch alongside PROG-02's v96/v97.)
// v99: program.html changed (2026-10-11): two texts in the in-app guide now match the app. "Getting around" lists
//      the tabs in the bar's order (Home · Coach · Library · Game Plan), and "How your program is structured"
//      sends the "Why This Cycle Matters" note to Game Plan, where it is, not Home. And first-timer fixes found by walking
//      the app (Content/CLIENT-APP-MAP.md): the Library counts retry after a failed first load instead of freezing at 0,
//      Game Plan's dates are the cycle's own local days (they showed a day early west of UTC), Reset clears a circuit's
//      round ratings, the sore-only line reads properly, sign-in's "Message Amir" is a WhatsApp link, the grey
//      "Begin session" counts the answers (3 of 5 answered), and after the last card closes the page scrolls to the finish card.
//      Then Amir's calls on the rest: a first-timer's circle on a closed card opens it, a set ticked with no weight nudges
//      (the rule that only typed weights count stands), the clock is offered once a day, the Welcome has a ✕ and Back closes
//      it, only Game Plan's Active banner goes Home, the rest pill is gone (the card's Rest ⏱ button and Guided remain), and the
//      notes appear in a box in the middle of the screen.
// v100: habits.html changed (2026-10-11, coach.html audit TODAY-1, stage55): a quest run the coach ENDS early keeps an `end` day, and
//      runEndKey() stops the run there (a quest completed by then keeps paying, one not completed never does), the same bound the
//      server's hab_bonus_xp() now reads. Without the bump an installed phone would keep scoring an ended run to its seventh day
//      while the board stopped at the end day.
// v101: program.html changed (2026-10-11): the sign-in screen works again. v99 made showSignIn() read COACH_WHATSAPP for the
//      "Message Amir" link, but that const was declared below boot(), so for anyone with no saved session showSignIn() threw before
//      it wired the form and every button on the login screen did nothing. The number is now declared above boot().
//      Without the bump a phone that cached the v99/v100 shell keeps the dead login screen.
// v102: program.html and habits.html changed (2026-10-11): sign-in no longer gives up when the Supabase library's first download
//      failed or is slow. _sbForSignIn() fetches it again and takes whichever copy arrives first, and says "The sign-in could not
//      load" (not "check your connection") when it truly cannot. Without the bump a phone keeps the sign-in that needs a force-close.
// v103: program.html changed (2026-10-11): before a cycle starts, This Week is the cycle's own first week, not Monday-Sunday, so the
//      old cycle's last session (same day number) no longer ticks the new cycle's day as done. Without the bump a phone keeps the old window.
// v104: program.html changed (2026-10-11): a week note (cycles[n].weekNotes) can sit on ANY week of a cycle and shows only in that week.
//      The keys are week numbers ("1", "3", "5"), `first` and `last` still work as week 1 and the final week, a numeric key wins over the
//      alias, and nothing shows before the start date (the week-1 note used to show the day before a cycle began) or after the end date.
//      A note's rpeCap / rpeDrop move today's target in its week only. Without the bump a phone keeps the old two-note reader.
// v105: program.html changed (2026-10-11, coach.html audit TWIN-1): a card that names its entry (exId) shows that entry or nothing. The phone is
//      served approved entries only, so a card on a DRAFT used to be looked up by name and could borrow another approved entry's cues and video
//      (the word "machine" and word order are ignored by the loose tiers); now it shows none until the draft is approved. Without the bump a
//      phone keeps the old lookup.
// v106: program.html changed (2026-10-11, coach.html audit TOOLS-11): the coach preview's bar no longer says the app is shown "exactly as they
//      see it": it shows the programme without their logged work. Only the coach sees the bar; the bump is so his browser does not keep the old text.
// v107: program.html changed (2026-10-11, pile C): a cycle's dates are read as calendar days in whole days. Before, an athlete west of Greenwich (the
//      Americas) was told "Cycle complete" a day early, the week's window and the retest window were a day off there, and across a clock change the week
//      could flip an hour wrong. Tehran, London and Madrid were already right. Without the bump a phone keeps the old reading.
// v108: program.html changed (2026-10-11, the Exercise Card Blueprint): How to do it holds the Spine entry's steps
//      ("You need", then the numbered steps, then the cues, the video first when there is one), its row reads
//      "How to do it · video · 5 steps · 3 cues" and shows the green ▶ only with a video, it opens by itself the first
//      time on a simple card too, the Spine's cues win over a card's own, a working circuit folds each item's steps
//      behind a How to do it line, and the About sheet from Library → Exercises puts How to do it above the body map.
// v109: program.html and habits.html changed (2026-10-12, SITE-AUDIT 25b): a phone whose clock runs behind no longer breaks sign-in. The Supabase client is
//      given a fetch (fetchRetryExpired) that, on a 401 "JWT expired", refreshes the session once and repeats the call; before, the athlete saw "Plan not
//      available" and the saved plan was thrown away. Without the bump a phone that cached the v108 shell keeps the old client.
// v110: program.html changed (2026-10-12): a finished session goes into the phone's queue BEFORE it is sent and leaves it only when the server
//      has it (10 sessions of 4 athletes were lost when the call never came back), a day left unfinished is filed by itself at the next open
//      (no more Send it / Clear it), and the phone keeps a synced list of the sessions it finished. Without the bump a phone keeps the old save.
// v111: program.html changed (2026-10-12, Front Page): a week's note is the This Week section on Home (the athlete's name, the first
//      sentence as the headline, Amir's signature and photo) and no longer sits at the top of a session. Without the bump a phone keeps the box.
// v112: program.html changed (2026-10-12): the session bar shows the week's limits on a thin last row (Max RPE 7 · 1 set fewer).
// v113: program.html changed (2026-10-12, Changeover): the ⓘ's About sheet is new (questions, green tiles, the body in green with
//      a line under it, Your history; no WhatsApp door, no impact), and the open exercise card has no Last time box.
// v114: program.html changed (2026-10-12): in a week whose note sets an RPE limit, every logged RPE is coloured against it on every day
//      (rpeTargetOn(), paintWeekTargets()); the bar drops "except the retest" on a lower day. Without the bump a phone keeps the old colours.
// v115: program.html changed (2026-10-12): a tennis or padel athlete's goal on Game Plan is a sport badge (ball or racket).
// v116: program.html changed (2026-10-12): Guided shows the week's limits row (under its top bar and on the rest screen).
// v117: habits.html changed (2026-10-12, UX audit batch A): a counted habit's circle opens the log sheet, which takes a typed number.
// v118: habits.html changed (2026-10-12, UX audit batch B): Today's card is one game line, the week and one nudge line; Progress has one week table.
// v119: habits.html changed (2026-10-12, UX audit batch C): a habit's page has ‹ and leads with today's control.
// v120: habits.html changed (2026-10-12, UX audit batch D): Crew is one list with your name in a sheet, the Locker says each count once, Settings has headings and no tab bar.
// v121: habits.html changed (2026-10-12, UX audit batch E): the manual folds, the tour is shorter with pill buttons, no em-dashes in athlete copy.
// v122: habits.html changed (2026-10-12, UX audit): Outfit is our own file (/assets/fonts/Outfit-Variable.woff2), the takeover's Continue is the app's primary.
// v123: habits.html changed (2026-10-12, UX audit type pass): six font sizes (12-40) and four corner radii across the app.
// v124: program.html changed (2026-10-12): Centre Court, the training day re-skinned (the cover, the session bar, the cards, the finish).
// v125: program.html changed (2026-10-12): Centre Court round 2 (the number is the tick, the chevrons, a working circuit's ▶ in How to do it, "4 / side").
// v126: program.html changed (2026-10-12): Game Plan became Progress (second tab; the This cycle card, Personal records and Body weight on it), Home in the Centre Court look (Next up, day rows, one door row), the account button scrolls with its screen.
// v127: program.html changed (2026-10-13): one shared colour set for the whole app (Centre Court's tokens on body, the older names aliases of them).
// v128: program.html changed (2026-10-13): the day's leftovers (WhatsApp under Done, the Your rating fold after Done, Finish early under the bar's dots).
// v129: program.html changed (2026-10-13): the Coach tab in the Centre Court look (the signed WhatsApp panel, notes as fold rows).
// v130: program.html changed (2026-10-13): Progress's road (one row per cycle) and the archive in the Centre Court look; the This cycle card is Progress's cover.
// v131: program.html changed (2026-10-13): Guided's top bar and the rest timer in the Centre Court look.
// v132: program.html changed (2026-10-13): Personal Records and Body weight in the Centre Court look.
// v133: program.html changed (2026-10-13): the Library in the Centre Court look, with no doors page.
// v134: program.html changed (2026-10-13): sign-in, the Welcome, Loading and the error screen in the Centre Court look.
// v135: program.html changed (2026-10-13): the sheets (one top row) and the notices in the Centre Court look.
// v136: program.html changed (2026-10-13): the copy sweep (no em dashes or semicolons in athlete text) and dead style rules removed.
// v137: program.html changed (2026-10-13): the primary button's green in dark mode, the article reader in green, the note box's labels.
// v138: program.html changed (2026-10-13): a session closes at Done (the day keeps its own copy, the next day starts clean; Line Call).
// v139: program.html changed (2026-10-13): Guided starts with the warm-up as one step (tick each, Done, or Skip), so a session done in Guided is not filed Partial.
// v140: program.html changed (2026-10-13): the finished card's line follows the session's record too, and Done on a full phone says so.
// v141: program.html changed (2026-10-13): a weight far above the lift's own numbers asks once before the tick keeps it.
// v142: program.html changed (2026-10-13): a Persian note reads right to left (dir=auto on the note boxes, <bdi> where a note is shown back).
// v143: program.html and habits.html changed (2026-10-13): supabase-js pinned to 2.117.3 (it was a floating @2).
// v144: program.html and habits.html load supabase-js from this site (/assets/js/supabase-2.117.3.js, precached in SHELL), not jsDelivr.
// v145: program.html changed (2026-10-13): it opens from the plan saved on the phone first and checks the server behind it; data/<id>.json is tried on local hosts only.
// v146: program.html changed (2026-10-13): Next up is the day after the last one trained (it rotates), not the first day not done this week.
// v147: program.html changed (2026-10-13): finishing early asks why (Out of time, Pain, Too tired, No kit), into the report.
// v148: program.html changed (2026-10-13): between cycles, the WhatsApp says the cycle is finished, and one row offers the day trained least.
// v149: program.html changed (2026-10-13): Ask Amir under ⋯ on the session bar, naming the exercise that is open.
// v150: program.html changed (2026-10-13): the guide promises only what the plan has; the Why door shows from one Because.
// v151: program.html changed (2026-10-13): the demo is dated to week 2 when it opens, ?pane= opens a Library pane, the demo's account line tells the truth.
// v152: program.html changed (2026-10-13): the ready finish card says "No RPE on N lifts. Add them ›" when lifts have none.
// v153: program.html changed (2026-10-13): a pill holding a duration ("3s eccentric") keeps its own case; the guide's tempo line covers 3 and 4 numbers.
// v154: program.html changed (2026-10-13): one vocabulary (Finish session, Reset session, programme, Once a week, the RPE hint).
// v155: program.html changed (2026-10-13): a rough day keeps the first lift of the Strength block that is not a jump.
// v156: program.html changed (2026-10-13): names a screen reader says well (session rating, rest RPE keys, the open tab) and Guided's tempo link at 44 px.
// v157: program.html changed (2026-10-13): 100dvh beside 100vh (iPhone's toolbar), and an installed app asks to keep its storage.
// v158: program.html changed (2026-10-13): its fonts come from this site (/assets/css/app-fonts.css, Space Mono added), not Google Fonts.
// v159: habits.html and app-fonts.css changed (2026-10-17): AA Proof's strip on Home takes its fonts from /assets/css/app-fonts.css (Barlow Condensed 800 added), not Google Fonts.
// v160: program.html changed and /assets/js/sharecard.js joins the shell (2026-10-17, Highlight Reel): share cards for a win, drawn on the phone, with no signal too.
// v161: program.html changed (2026-10-17, Career Mode): Hold Serve on Home, the training weeks held in a row, read from the server.
// v162: program.html changed and /assets/js/rally.js joins the shell (2026-10-17): Off the Glass, a game for the rest, with no signal too.
// v163: assets/js/rally.js changed (2026-10-18): a ball trapped between the rackets is served again after 3 s, and a trapped ball no longer buzzes or counts in the rally.
// v164: program.html and habits.html changed (2026-10-18, Career Mode phase 2): the Career row on Home, what a session earns, AA Proof's career level; inert until the XP switch is on.
// v165: program.html changed and /assets/js/splitstep.js joins the shell (2026-10-18): Split Step, a reaction game for the rest, and one door with a shelf for both rest games.
// v166: program.html changed and /assets/js/between-sets.js joins the shell (2026-10-18): Between Sets, a tennis game for the rest, the third game on the shelf.
// v167: assets/js/splitstep.js changed (2026-10-18): Split Step hands the screen back before Serve Clock does (handBack(done), handBackAt), and starts no round the hand-back would cut.
// v168: assets/js/between-sets.js changed (2026-10-18): Between Sets hands the screen back gracefully (handBack(done)): a point in play may finish, then it parks on Time to lift.
// v169: habits.html and program.html changed (2026-10-18): Career Mode phase 3, rewards with meanings, shipped dormant behind the catalogue switch (off): nothing an athlete sees moves until it is on.
// v170: program.html and assets/js/rally.js changed (2026-10-18): The Read (Amir defends like a person) and Serve Clock (with 25 s left the rest games stop and the timer shows the next set and one cue).
// v171: program.html and assets/js/rally.js changed (2026-10-18): Full Time (one match a session), Bajada (off the glass counts 2) and The Lob (a calm breathing door on the shelf).
// v172: program.html changed (2026-10-18): the guide says a bank shot off the glass counts 2 (a clip near the goal counts 1).
// v173: program.html changed (2026-10-18): the unit button over the weight boxes (kg, lb or plates), and a build-up of weights no longer asks "far above your numbers" at every heavier set.
// v174: program.html and assets/js/sharecard.js changed (2026-10-18): a Personal Record, a win and a share card are kept in their own measure (kg, lb or plates), isolation lifts file no record, circuits get the unit button, Log a max has one.
// v175: program.html changed (2026-10-18, Career Mode phase 3, the main-lifts fix): a plan day done again in its week moves no session count (Century) and adds nothing to Home's Sessions with Amir, shipped dormant behind the catalogue switch (off): nothing an athlete sees moves until it is on.
// v176: program.html changed (2026-10-18): Career Mode's rewards are on (the catalogue switch went on that day), so the in-app guide says it in the plain present.
// v177: program.html and habits.html changed (2026-10-19, Career Mode round 5 step 3, the light screens): the level with no rank, Your numbers and Your moments on Progress, New from Amir on Home, habits as chips; AA Proof's career screens off.
// v179: program.html changed (2026-10-19): the Coach's Note on an open circuit sits under its green head, a tap on a unit button (kg, lb or plates) opens a menu of the three and says what it changed, with Undo, instead of cycling, and the unit is a tag inside each superset weight box (Name Tag) and a plain header word over a set table's weights.
// v180: program.html changed (2026-10-19, Career Mode round 5 step 5): Crew and the Bell, a tab that appears only once the server answers get_bell() (stage81); Tell the crew on the finished card.
// v181: program.html changed (2026-10-19): Progress's open Now card is short (Doors): the tagline, the aims, Amir's first sentence signed, and the rest of his note and the outcomes behind two rows that open on a tap; the outcomes are dots, not ticks.
// v182: program.html changed (2026-10-19, Amir): Kudos is a Like, the question is Join the crew, and a Like tapped by someone not in the crew offers to join instead of doing nothing.
// v183: program.html changed (2026-10-19, Amir): the Like and four emoji (🔥 💪 👏 😍) all out on a Bell post, drawn only while the server offers the list (stage82).
// v184: program.html changed (2026-10-19, Amir): the chevron that opens an exercise card follows its name and the ⓘ has the right column to itself (it used to sit under the chevron, so a low thumb opened About); an open card is the same row turned green, with the body carried in and out on the card's own height.

// v185: the shell did not change. This worker now leaves /pushtest/ alone too — the push reachability test (2026-10-19), which ships its own worker and must hold the test's push subscription itself.
// v186: program.html changed (2026-10-19, Amir's slow connection): Crew asks the server for nothing unless it is opened, a photo is downloaded once and kept on the phone, and a photo is made smaller (1080 px, under 200 KB).
// v187: program.html changed (2026-10-19, Amir): a door row's name is readable — it leads in Barlow sentence case, except on the five doors that carry a figure, where the figure leads and the name is a small green label. It was 11 px tracked mono capitals on all 51 doors.

// v188: program.html and habits.html changed (2026-10-19, Amir: "every time there is a change in the app, and its updated, i want everyone
// to be notified to close their app from background and re open it"). Both apps now watch for the next worker themselves: when a bump
// like this one takes the shell over, the app says "A new version of the app is ready" with a Reload, so nobody has to be told by hand.
// This worker is unchanged apart from the name. The two apps are the ones that had to learn to listen, which means this bump is the last
// one an athlete has to close and reopen for: from the next one on, their app tells them.
// v189: program.html changed (2026-10-19, Amir): two door rows are named after what they open — "Log a max" and "How the app works" — each with its prompt on the quiet line, where they used to say a question or the same thing twice over a louder second line.
// v190: program.html and habits.html changed (2026-10-19, Amir picked the look from three: "lets go with C but in ckay"). The
// new-version notice is the note box in the middle of the screen, in clay, with Reload and Not now, in place of v188's line on Home.
// aaToast() gained the tone and a note that stays until it is answered (ms: 0); AA Proof has the same box in its own look.
// v191: the shell changed (2026-10-19): assets/js/push.js joins it, and this worker now has push and
// notificationclick handlers, so a reminder can arrive when the app is shut. Both apps share one
// registration and one notification permission, so the handlers live here once, not twice.
// v192: program.html changed (2026-10-19, Career Mode round 5, the last step): the Monthly Open's card at the top of Crew (the challenge, the board ranked by the result, your own row, one door to WhatsApp), drawn only once the server answers with an open challenge (stage85).
// v193: habits.html and program.html changed (2026-10-19, URGENT). AA Proof would not open at all: pushReady() in habits.html
// called `athleteId()`, a name that exists in neither app, so the very first render() threw a ReferenceError inside boot and
// every signed-in athlete was left on "Loading proof" for ever. The embedded strip on the training app's Home went on working,
// which is what hid it (IS_EMBED is the first test in that function, so the throw was never reached there). Both apps also gained
// a net under boot: an uncaught error, a rejected promise or a 60s ceiling now shows words and a Try again instead of a spinner
// that never ends, and AA Proof's new-version notice no longer renders mid-boot.
// v194: habits.html changed (2026-10-19). The sweep after v193's ghost call: guard 25 (scripts/check_ghost_calls.js) reads every
// line of every page for a name that is called and declared nowhere, and found two more, both leftovers of the body-weight move
// to program.html. wtAvgSeries() called wtSeries() and wtNudge() called fmtKg(), neither of which exists here any more; nothing
// called either of them, so the four dead functions are deleted. The guard now runs on every commit that touches a page.
// v195: program.html and assets/js/sharecard.js changed (2026-10-19, the share cards' own design pass; Amir: "go with your picks").
//       The cards are redrawn in the app's own cover language (a picture graded into the green, the mint-dot eyebrow with the athlete's
//       name and the date, ONE huge number, a one-line foot with the mantra), four new kinds join them (a mark, the month's honour, the
//       Monthly Open, the athlete's own card) and three more (a new level, the month's goal, a session). Every achievement can be shared
//       from Your moments, whenever it was earned. Any card can take the athlete's own photo as its ground, moved and zoomed by hand; the
//       picture never leaves the phone. The badge, title and quest cards go: the cut took them off the server.
// v196: program.html and sw.js changed (2026-10-19, Amir: "Aa proof will die"). THE HABITS ARE THIS APP'S NOW. Home's Daily habits
// row and the iframe of AA Proof under it are one card, Today: the session and the habits as one list, because they are one day
// (direction B, picked from three). The engine is assets/js/habits-core.js, generated from habits.html so the two cannot drift;
// the keys are AA Proof's own, so no athlete's history moves. The first screen comes with it, for anyone who has never set the
// habits up. This app is now the writer of <id>_hab_cfg and <id>_hab_log: it pushes them, and merges a day by union.
// v197: assets/js/sharecard.js changed (2026-10-19). The month's honour and the Monthly Open belong to a calendar month, and
//       the app sends that month as an ISO day; the card read only a `month` the app never set, so both cards drew their eyebrow
//       with the month missing. They name the month themselves now, in the card's own language (a Farsi card writes the Gregorian
//       month in Farsi letters, its date still Shamsi), and the test carries the spec shape the app really sends.
// v198: program.html changed (2026-10-19, Amir: "i want the 7-day habit table ... cut the per habit door ... create the door to the
// list"). Progress carries the habit half now: days in a row, days this month, the last seven days as a table, and ONE door into the
// list of what you track. The list is the five with no off switch, whatever the athlete chose, and the ways to add another — AA Proof's
// three add-ons are suggestions among them, beside the ones athletes actually wrote for themselves. Three of their own is the cap,
// because the server pays for no more.
// v199: program.html changed (2026-10-19). The photo flow driven with a real file and real finger events for the first time
//      (scripts/headless/highlight-reel.js section 8, 15 checks) found two things. `hidden` is only a default and a rule that
//      sets `display` beats it, so the card's picture and the two layers were drawn SIDE BY SIDE and an empty green box sat
//      beside every card that had no photo. And with a photo on, the sheet grew tall enough that the preview scrolled off the
//      top while the zoom was in reach: the photo's controls now sit directly under the picture they change, and picking one
//      scrolls it back into view.
// v200: program.html and this worker changed (2026-10-19, Amir: "everything in the crew should ring for everyone: every post, photo,
// like and line"). The crew half of the phone notifications (stage86, written and rehearsed, not applied): a crew notification lands on
// the Bell rather than on Home — a cold open reads the #crew hash and clears it, and an app already running is FOCUSED and posted a
// message instead, because navigating a running app is a reload and a reload loses the set log in the page. The Reminders panel's crew
// line says what it now does.
// v201: program.html changed (2026-10-19, the Progress tab audit "The Long Rally", Amir: "first fix the bugs"). Four things the
// audit found on Progress: the Why door said "1 reasons", the road's current row said NOW twice (the mono line and the green pill:
// the line keeps the weeks, the pill keeps the word and is read out now), the Records row shouted "▲ 12 KG" with no period (it
// says "▲ 12 kg since you started", the Records page's own words), and Amir's Pick drew as a name over an empty card.

// v202: program.html changed (2026-10-19, THE SCOREBOARD — Amir: "we want to go with scoreboard", direction A of the audit The
// Long Rally). Progress is one screen now: the cover carries Amir's first sentence and Read it, Your numbers is the four figures
// with the level as its quiet foot (no XP figure, no next-mark bars), and Your moments, Achievements and the habits are door rows
// to three pages — two of them new screens, #screen-moments (grouped by month) and #screen-achievements. 3,408 px → 2,176.
// v203: program.html changed (2026-10-20, Amir: "can you make it in a way that the person who installs the app, ask for notifications to be
// turned on?" and "if some one joins the crew, again it should ask for permission for their notification"). The app now asks for the phone at
// those two moments, and only those: installed and opened from the Home Screen, and joining the crew. The ask is one line with a button; the
// phone's own box opens only inside that tap, which is why our line can be shown twice at no cost while a "Don't allow" is permanent and takes
// AA Proof with it. Nothing is asked when the answer is already in — on, blocked, or waiting for the Home Screen.
// v204: program.html changed (2026-10-20, Amir: "build all of them" — the five the audit left open). The cover's verdict over
// the wins, the month's goal as its own card in clay (his job for the month, not the cycle's outcome), Getting stronger (the
// best lift's trend, the only thing on the tab that shows a change over time), Your body as one card of three rows, one Share
// door on Your moments instead of a button a row, and day one: before the first session the tab is not a screen of zeros.
// v205: program.html changed (2026-10-20, THE RING — Amir picked direction A of three for Home's habit card: "make it very
// nice. maybe we can show the level there in a ring"). The card's head is the ring of the day's habits with the career level
// in the middle, the state at display size, the run, the backfill days and a › to the habits page. Home's Career row and Hold
// Serve's row are gone with it ("i think the career row is redundant"): the run sits beside This Week's count.
// v206: program.html changed (2026-10-20, Amir: "The suggestion was like in a computer games when you have got an achievement.
// Something big on screen would come up … And at the same time i want a line in the crew so everyone else can see", and "I want
// the habits to give xp as well. Like before. It doesnt show xp so the people dont fill like their progressing"). Every
// achievement now opens the full-screen moment, whatever its size, and carries one line the athlete can put on the Bell with a
// tap. The habits page says what the habits have earned, every habit says what it pays a day, and a tick makes a +36 XP rise
// off the row.
// v207: program.html changed (2026-10-20, Amir: "use the language from their intake form: put it on the programme and have the app
// pass it"). A notification now goes out in the athlete's own language. Both subscribe call sites passed a hardcoded 'en' until now, so
// every Farsi line in all three senders was unreachable — written, read and chosen, and able to reach nobody. The programme decides
// (athlete.lang), the app passes it at the athlete's tap, and stage88's hourly sync brings a phone already subscribed, or one whose
// language is corrected later, into line.
// v208: program.html changed (2026-10-20, Amir: "i need to have proper buttons to add to sleep and reduce it. better function").
// Every counted habit on Today's card has a − and a +, with its number between them. Each steps by the habit's own step, the −
// stops at 0 and the + at the daily cap, and holding either repeats, faster the longer it is held. The XP pop adds a whole hold
// up instead of flashing every step, and says what a number taken back cost.
// v209: program.html changed TWICE since v208, and this one bump carries both (2026-10-20).
// Amir: "when the cycle is finished, it doesnt mean that my record logs should be emptied ... because 6 month later i may want to
// have a look, add my own records and check them", "even if the window is small, the person should still get all those, the first
// time they enter the app", then "Go live now" for the crew half.
// Records: Log a max offers ANY lift, not only this cycle's (This cycle, Lifts you've done before, and a search over the Spine, all
// one indexed array), and records fill from a lift's own logged history after it has left the programme, silently.
// The Cycle complete moment no longer expires after 14 days, and a cycle the programme has moved past is still celebrated from its
// archived copy -- CAPPED to the newest finished cycle, so a missed celebration waits but a backlog never queues.
// The crew (8ca41e4): the crew's week comes first, and a finished session rings.
// v210: program.html changed (2026-10-20, Amir: "i asked if i can see what achievements i can get through habits, or what ones i do
// own now"). The From your habits row now OPENS those nine, owned first with the day they were won and the rest with how far along
// they are, each saying which court it counts toward. It used to jump to the whole cabinet, where they are scattered across the four
// kinds and nothing says which came from the habits.
// v211: program.html changed (2026-10-20, Amir: "replies and likes like instagram", then "dont need the likes on replies").
// The crew can answer each other now: one level of replies under a post, 140 characters, gone with the post after 7 days, your
// own deleted with two taps and any of them removable by Amir. No likes on a reply -- the Like stays on the post. A post also
// carries a key made on the phone now, so a slow photo that outlasts the composer's wait is never written twice. And Home
// offers the crew once, under This Week, for the sixteen athletes who have never seen the question.
// v212: program.html changed (2026-10-20, Amir: "why cant i see the history of an exercise in the exercise library?").
// Your history now shows on the exercise sheet opened from the Library's Exercises pane, not only from a card in a session.
// The sheet took the name off the programme card it was opened from, so from the library it asked about '' and axHistRow()
// drew nothing; the entry's own name stands in, which is all historyFor() ever needed.
// v213: program.html changed (2026-10-20, Amir: "what the fuck is bedrock 2of 3 goals done? what are my goals?"). Every
// achievement row now says what to DO first and how far along second: the rule, then "6 of 7". The row used to drop the rule
// the moment anything was done and show the score of a game whose instructions it had just taken away. Ten plain
// achievements came with it (rulebook version 9): one thing, one number, the number in the name.
// v214: the habit rows wear their icons again and the meter is back under each name (2026-10-20, Amir: "i liked the icons
// and how the bar under was like that ... you can create new icons"). Rulebook version 10 brings AA Proof's ladders back as
// achievements, 20 of them, and renames version 9's ten into the families they belong to. And "How it works" is a page of
// its own, reached from the habits page and from Achievements: what a day counts for, what everything pays, what there is
// to win. program.html changed, so the worker has to hand out the new copy.
// v215: program.html changed (2026-10-20). The crew's reaction row, twice. First, the fix Amir asked for on three screenshots of
// his own crew ("why do i have those under my posts then?", "If i chose like under a post, why are there more emotes to choose?")
// had been shipped as v214 and then written over by the habits commit that also called itself v214, from an older copy of
// program.html, so phones were still being handed the old row; it is back, with its seven audit fixes (a former athlete is not
// offered a Like the server refuses, a refusal no longer promises to send later, the keyboard stays on the chip it pressed).
// Second, his next two answers: your own post carries no reactions at all, and once you have chosen the row is your pick and a
// plus to change it, not the whole menu (a plus that was opened has a cross to put it away again). Also the photo viewer: his
// pick was a faint ring with an unreadable count in light mode.
// v216: program.html and this worker changed (2026-10-20, a quality pass: bugs found by reading and reproducing, no new looks).
// The phone keeps what the coach should get: an exercise note reaches a session saved after midnight or filed the next morning,
// a weight fixed after Done is sent again, a day filed with its clock still running goes with no duration, opening the app no
// longer counts as an edit (so a newer change from another phone wins), a delete made with no signal is not undone by the pull,
// and a Reset leaves alone a second session under way with the same lift. Guided skips what the check-in struck out, a crew
// notification no longer pulls an athlete out of a session, Reminders has its Back, and quotes are escaped in every attribute.
// This worker: a fetched file is cloned before the page reads it (cloned later it threw, so nothing beyond the shell was ever
// kept), push.js and habits-core.js are precached under the URLs the pages ask for, and a notification tap never takes over
// a window that is not one of the two athlete apps.
// v217: program.html changed (2026-10-20, Amir: "the crew doesnt update automatically, it needs to be closed from the background and
// reopened, its not live"). Crew is asked again every 30 seconds while it is on the screen, straight away when the app comes back from
// the background or back online, and the screen is redrawn only when the crew really changed. The server side of the same day: the
// season board counts what was done in the season (stage95), so back-paid achievements no longer show as season points.
// v218: program.html, this worker and push.js changed (2026-10-20, the quality pass, round 2). Marking a Library session done ticks
// the habit it counts as on the Today card, and offers Mobility or Breathe to an athlete who does not track it, as AA Proof did. A Reset
// leaves alone another day ticked today even when its clock was never started. A sign-in refresh that gets no answer is no signal,
// not a refusal, so the saved plan is kept. The coach's dashboard always comes from the network, a habit reminder opens this app,
// and a phone whose reminder subscription was made with an old key subscribes again by itself, its settings kept.
// v219: program.html changed (2026-10-21, the Love All audit). The session rating and note stay on the phone until Done, so a
// session is filed once and New best shows at Done. A week of one set fewer, done as told, is a full session. Reminders opens
// without looping. A warm-up row ticks on its first tap, and one box names a warm-up row left unticked once every set is done. Achievements and Moments draw their door icons at their real size.
// v220: program.html changed (2026-10-24, Love All round 2, the small bugs). A weight check waits for an answer. An award
// shows above an open sheet. Videos stop when their card folds. Last night's session counts once after midnight. History,
// Ask Amir, the clock offer, rest Reset, Back from Home's pages and from a lift, the Reminders bell, a typed crew reply,
// the plurals, the finish card's set count, article headings, the demo link, the tempo button and the guide's facts.
// v221: program.html changed (2026-10-24, Love All round 3, Amir's answers and direction A). Every small control has a 44 px
// tap area and the faint greys pass 4.5:1. The app follows the phone's dark mode until a theme is picked. The ring on Home opens
// Your numbers. Guided and the lower-day banner follow today's targets. LAST reads the server's history. Body weight shows one
// change. Dates are day first. A note with a button stays until tapped, the weight check says Keep it or Fix it, and the
// install card is a layer that never sits over a day.
// v222: program.html changed (2026-10-24, Love All round 4). No light flash on a dark phone. How the app works leads the Coach
// tab. The demo offers Day 1 first. The last cycle names no cycle after it, lift names are not cut mid-word, a card's Day is
// the day's own number, Welcome opens the Next up day, the chip row shows its last chip. A timed hold counts in its circle,
// a step count can be typed, dumbbell lifts say kg / hand, circuit movements have their i, Before you start is one row, and
// no text is under 12 px.
// v223: program.html changed (2026-10-24, the Players' Lounge: Amir: "i want all of this to be built first, when we are all done, then
// we go live"). A person in the crew has a page now: their face (kept on the phone under crew-faces-v1, which this worker leaves alone),
// four tiles, the cheers they have had, the cycle's weeks as bars, "Your game" (club, hand, sports), the names that signed an achievement
// (Signed Ball), and on your own page a partner code. A Cheer button, @names in replies, First Serve on Home for a new athlete's first
// two weeks, the stamp on a session photo with Share on your own photo, Share my card, and the Open wall as tiles. It needs stage96
// (and stage97 for the partner code) on the server and falls back to the old rows without it. No new file to pre-cache: the page, the
// board's photo of Amir (assets/img/coach.jpg, kept as first used) and the share painter are the files they already were.
// v224: program.html changed (2026-10-25, Amir's answers to round 4). Ticking a set in the list starts its rest by itself and the
// cross skips it. Before you start is open the first time a session is seen, one row after that. A note box never takes a tap
// meant for the control under it: only its own buttons are live, and a tap outside it closes it.
// v225: program.html changed (2026-10-25, Amir from his iPhone, three fixes to the Player Page). The cover is a real banner,
// 200 px at 390 wide, with the cycle's picture clear under a light shade. The cheers number counts only the Cheers people sent
// with the clap button, and the guide says so. Your initials open an account sheet that starts with Profile: Your photo, Your
// game, Your page and What the crew sees of you.
// v226: program.html and assets/js/sharecard.js changed (2026-10-25, Plain Words, Amir: "Go with your picks. Change RPE to
// effort everywhere."). Every word an athlete reads says effort, not RPE. The card line says Down 3 s, Rest 2 min, Last time
// 7 reps · 8/10, Twice · rest 30 s between, each side. Stop here, Start this day again, 9 exercises, One set at a time,
// For everyone, Articles from me, Cycle 2 of 5, Your best lifts, Adding it up, and a plain line under the game names.
// v227: assets/js/sharecard.js changed (2026-10-25). The Farsi share card says effort as شدت, never RPE.
// v228: program.html, sharecard.js and the new emblems.js changed (2026-10-25, Amir: direction A of the Emblem Cabinet, "go with your picks"). Achievements
// is a cabinet now: every achievement and mark tier is an emblem drawn in code, grouped in sections with Latest on top, a filter and a sheet for each
// one, and a medal for every ten levels. A clay dot sits on Progress while something won has not been seen. Someone else's page shows Trophies.
// An achievement's share card and its moment carry the emblem, and a finished session says the time it was finished (for Early Bird and Night Owl).
// emblems.js is new in the shell, and the Barlow Condensed 800 face its numbers use.
// v229: program.html changed (2026-10-25, Amir: "every achievement that any one gets in crew should be clickable ... we dont need the medal of it on the
// crew screen", and "we dont need to see who cheered for their trophy"). A Crew line carries no emblem; the achievement in it opens what it is. A trophy on
// someone's page shows no faces of who cheered, and a tap opens what it is.
// v230: program.html changed (2026-10-25, Amir: "in the middle of a session i can do another session which doesnt make sense"). One session at a
// time: Home Resumes the one day under way and another unfinished day waits; a shared lift no longer makes a day look started. A tick no longer
// opens the rest by itself ("go back i dont like it").
// v231: program.html and coach.html changed (2026-10-25, Home Crowd, round 7 step 1; Amir: "79 A", "77 is good", "82 good", and on the Pick card
// "make the card a bit smaller, and it should only stay for a week"). Crew's reactions are line icons in the app's colours, never yellow; "In the
// crew" sits beside the numbers; the settings are one sheet, What the crew sees; Pinned is a label and a face on a line opens its page; a member
// without notifications is offered them under their cheers, a non-member's finished card offers the crew; Amir's Pick is a card for a week with his
// reason; a crew notification opens the reply or cheer it was about. coach.html: the reason box and Someone else in Courtside's honours.
// v233: program.html changed (2026-10-25, Amir: "go with A" on the warm-up tick board, and "it should tell them what is missing"). A warm-up
// row and a warm-up circuit have a set's circle on the right, a circuit one circle per round, the ⓘ follows the name, and the finish card lists
// what is still to log (sets, weights, efforts, rounds), each line gone once it is logged. (v232 is the Your numbers card's, in its own commit.)
// v234: program.html changed (2026-10-25, Amir: direction A of "Your numbers, one card", "wow A is gorgeous"). Achievements is the last row of Your
// numbers (its three newest emblems, N of M, N new), Share your card is a small "Share ↗" beside the title, Your moments has no door (his short lines
// are on the Coach tab under Notes from Amir, the trophies in the cabinet), and From your habits opens the cabinet on its Habits shelf. Also emblems.js ?v=2 (AAEmblem.honour, the honour trophies, not yet shown).
// v235: program.html and coach.html changed (2026-10-25, Home Crowd steps 2-4; Amir: "90A", "85 amazing", "add 87 as well", "add 88 like 85",
// "go live with all the build"). A tray beside the initials opens the Inbox (stage101), with Cheer back and Say hello; a folded crew notification
// opens it. Crew gets the weekly Toss card with the week's photo (stage102); the Coach tab gets Ask for the crew; an answer shows its question on the
// Bell; the Library gets Asked by the crew; every post has a reply line; a member who never posted gets a hello draft. coach.html: Proof is Crew.
// v236: program.html changed (2026-10-26, Amir: honours are legendary trophies, "A, go with your picks"). The cabinet opens on an Honours shelf: one
// Grand Cup per honour Amir confirmed (stage104), the month on its banner, and a sheet with the month, what was done and Share it.
// v237: program.html changed (2026-10-26, Amir: "all of them should be the same, and should be shown, fix the other thing as well"). A mark's step (50 sessions,
// 4 weeks in a row, 5 personal bests) is a trophy on someone else's Player Page like on their own cabinet (stage105), and the comebacks number counts the
// comebacks that held a week, what HARD TO KILL counts, with its line saying so.
// v238: program.html changed (2026-11-02, Amir: "for each side, i dont want the clock to start again immediately" and "add a minimise funtion to
// rest timer"). A hold's circle gives 3-2-1 before each side and waits for Start side 2 after side 1; the rest timer minimises to a bar.
// v239: program.html changed (2026-11-02, stage107): leaving the app mid-rest arms the phone's "10 seconds left" from the server; back in the app takes it back.
// v240: program.html changed (2026-11-02, Amir: "The times was a very small circle and that 3 second wasnt enough"). A timed set opens the
// hold screen: a big ring and the seconds readable from the floor, Start side 2 as a big button, ✕ / Stop / Back to stop it.
// v241: program.html and sw.js changed (2026-11-02, Amir: "Some people forget to hit finish", "Lets remind them 10 min", "Make the rescue
// as well", "Imagine someone is training without internet"). "Your session is still open" 10 minutes after the last set (stage108), its tap
// opens the finish card (#finish); Android sets the rest alert and the reminder itself too, and a push after it replaces it quietly; the
// next open asks a forgotten session's effort and files its real time.
// v242: program.html changed (2026-11-03, Amir: "Why does it say 17of16 sets for ehsan training"). The phone keeps a day's ticks over its
// exercise cards only, so reopening the app mid-session no longer moves a circuit's tick onto the session clock; the count never runs past the total.
// v243: program.html changed (2026-11-03, the spare, stage106 with rulebook version 12): a plan day's second session in a week pays again on the finish card and
// covers the day next week; a third pays only its log; every session moves Century and Sessions with Amir, as the server counts them since 2026-10-26.
// v244: program.html changed (2026-11-18, an optional day, stage109): a day with "optional": true says Optional on Home and its cover, is never Next up,
// and the week is counted, held and closed on the plan days alone, so skipping it is never a miss.
// v245: program.html changed and /assets/js/i18n.js and /assets/js/i18n-fa.js join the shell (2026-11-20, Amir: "i want to make a farsi
// version of my app"). The app in Farsi: Settings → Language, right to left, Shamsi dates, the words from i18n-fa.js; hidden until ?fa=1.
// v246: program.html and i18n-fa.js changed (2026-11-20, Amir: "let the client pick their language, and tell them that by choosing, their next
// cycle will be in their chosen language"). Settings → Language saves to the athlete's programme (stage110 set_my_lang()) and says so.
// v247: program.html and /assets/js/i18n-fa.js changed (i18n-fa ?v=3) (2026-11-20, round 10 the feed pass, Amir: "go with your picks"). Crew: the heart on posts
// and moment rows (the four reactions behind a long-press), Instagram-shaped posts, folded replies, Trained today faces to cheer (stage111), Add Yours.
// v248: program.html and i18n.js changed (2026-11-20, Amir: "Yes, show it"). Settings → Language is for every athlete, and a phone with no
// choice of its own opens in the programme's athlete.lang (39 athletes Farsi, Lemuel, Juan and Dennis English).
// v249: program.html and /assets/js/i18n-fa.js changed (i18n-fa ?v=4) (2026-11-20, the moment cards, Amir: "go with your picks"). Every Bell moment
// is a card: its emblem, one big fact with a clay change, the heart; a new best shows its gain as a percent (stage112), never a weight.
// v250: program.html and /assets/js/i18n-fa.js changed (i18n-fa ?v=5) (2026-11-20): Farsi for the join text that now says a new best shows its weight.
// v251: program.html, i18n-fa.js (?v=6), rally.js and between-sets.js changed (2026-11-20, Amir: "the libraries and playbook should be
// available in farsi and everything should be written in both languages"). A Library item's Farsi copy (data.fa) on a Farsi phone; the
// Career Mode names, Library shelves, pills and block titles in Farsi; the rest games' words, canvas included, through the translator.
// v252: program.html changed (2026-11-20, Amir: "fix heart overlap how you think is best"): the Love it reaction is a face with heart eyes; the heart is the Like alone.
// v253: i18n.js (?v=3) and i18n-fa.js (?v=7) changed (2026-11-20): an article's date ("October 2026") in Shamsi, and the last English
// patterns found walking every screen in Farsi (Weeks 1–5, 3×15/side, Month One).
// v254: program.html changed (2026-11-20, Amir: "people with current cycle should have both languages"). A programme text can hold its
// Farsi beside its English (<key>_fa); a Farsi phone shows the Farsi (faTwins()), an English phone the English.
// v255: program.html and i18n-fa.js (?v=8) changed (2026-11-20): Settings → Language no longer says the next cycle comes in the chosen
// language; every cycle is written in both now (COM-1), so the choice is what the app and the coach's notes show.
// v256: i18n-fa.js (?v=9) changed (2026-11-20): the green pill in the guide was a medicine pill (قرص); now برچسب.
// v257: program.html changed (2026-11-20, the Crew tests run for the first time): Delete keeps its 44 px target in the icon row, Share and Delete
// 8 px apart, and a player page opened before the emblems load draws no trophies instead of throwing.
// v258: program.html and i18n-fa.js (?v=10) changed (2026-11-20, Amir: "build 116, 117 and 119"): the Toss hides its answers until you vote and shows
// last week's (stage114), what is new since your last visit has a dot and "You're all caught up", and a first cheer asks for your face.
// v259: i18n.js (?v=4) and i18n-fa.js (?v=11) changed (2026-11-21, the Farsi app walked screen by screen): chevrons and arrows point the way
// the page reads, Latin doses stay left to right, a Persian comma for the dot beside a digit, Space Mono's wide space, the rest pill's clock,
// the rest games' centred cards, and the words that were left in English.
// v260: i18n-fa.js (?v=12) changed (2026-11-21): Farsi for First Light's block titles and focus tag (workouts/care/morning-back.json).
// v261: i18n.js (?v=5) changed (2026-11-21): the check-in's Farsi answers no longer touch the edges of their boxes.
// v262: i18n.js (?v=6) changed (2026-11-21): a short English run in a Farsi line stays whole and in order (Step-Off Landing), and the
// check-in's last question answers 3 with معمولی (Amir).
// v263: i18n.js (?v=7) and i18n-fa.js (?v=13) changed (2026-11-21, Amir): sets and reps in Persian digits, read from the right (sets first);
// month names in Shamsi; the Crew's Bell is زنگ inside sentences too.
// v264: i18n.js (?v=8) changed (2026-11-21): a tempo (3-1-1-0) never breaks across lines in Farsi.
// v265: i18n.js (?v=9) changed (2026-11-21, Amir): in a Farsi line the effort score is شدت, also where effortWord() turned a twin's RPE into Effort.
// v266: i18n.js (?v=10) changed (2026-11-21, Amir: "put check in words in farsi"): a Farsi note naming the check-in's answers in English says the buttons' Farsi.
// v267: program.html, coach.html and i18n-fa.js (?v=14) changed (2026-11-21, round 11 Five Weeks, Amir: "go with your picks"): Progress
// gains Your weeks, the cycle's weeks as a grid of days (get_five_weeks(), stage115); Farsi words for it.
// v268: program.html, i18n.js (?v=11) and sharecard.js changed (2026-11-21, Amir: "in farsi version, people name should be in farsi as
// well"). People's names in Farsi on a Farsi phone (stage114 get_names_fa(), loadNamesFa(), AAI18N.addNames()), a Farsi share card too.
// v269: i18n-fa.js (?v=15) changed (2026-11-21): the weekly Toss and photo themes in Farsi, through 8 February.
// v270: program.html, coach.html and i18n-fa.js (?v=16) changed (2026-11-21, round 11 Court Log, Amir: "Build Court Log", "A, the tick"):
// Your weeks gains Add activity (log_activity(), stage116), court time in its grid and a tick on a held week; Farsi words for it.
// v271: program.html and i18n-fa.js (?v=17) changed (2026-11-21, Amir: "does everything works in farsi version?"): Your weeks in Farsi: hours
// and minutes in Farsi, Running for a run (Run is the order بدو), a plan day's Farsi title when it has one (get_five_weeks(), stage117).
// v272: program.html and i18n-fa.js (?v=18) changed (2026-11-21): What's new from Amir in every Inbox (assets/news.json), Pass It On (118),
// and How the app works: the Crew card rewritten, new cards Your weeks and Language.
// v273: program.html and i18n-fa.js (?v=19) changed (2026-11-21): Your activity, a switch in What the crew sees (off until turned on, stage118);
// the Inbox counts new notes, and a new cycle or a changed plan opens the Game Plan.
// v274: program.html, i18n.js (?v=12) and i18n-fa.js (?v=20) changed (2026-11-21): Team in Farsi, each piece of a moment card translated alone, Farsi counts and day names.
// v275: program.html and i18n.js (?v=13) changed (2026-11-22, Amir: "see why tara doesnt have farsi name in crew"): a name that reaches the
// phone after Crew is drawn (someone who joined the crew after this phone saved its names) is put in Farsi inside sentences too, not only
// where it stands alone. And the bump today's monthly-goal commits (Achievements → Goals, the late tick) went out without.
// v276: program.html changed (2026-11-22): your own achievement card on Team shows its one-line caption; someone else's says a new achievement.
// v277: program.html and i18n-fa.js (?v=21) changed (2026-11-22, Amir: "lets do option 1"): Court Log counts toward Steps (stage121), the
// Steps row says what an activity added, and eight new activity kinds on Add activity.
// v278: program.html and i18n-fa.js (?v=22) changed (2026-11-22, Amir: "A, the race card"): the Race on Crew (stage120), the board under the
// week with 7 days, Month and Season, seven dots of active days, the line of who to catch, arrows since the last day the phone saw it.
// v279: program.html and i18n-fa.js (?v=23) changed (2026-11-22, Amir: "change it to active days"): the line under each name on the Race
// says "N active days" ("N روز فعال"), not a bare "N days" that read like the window.
// v280: program.html and i18n-fa.js (?v=24) changed (2026-11-22, Amir: "Build 126 first"): Played today? on Home's Today card (the last
// activity again in one tap, after 5 pm), and Add activity opens on the last activity.
// v281: i18n.js (?v=14) and i18n-fa.js (?v=25) changed (2026-11-22): the Farsi sweep of every screen: Farsi numbers in Your weeks and Progress, week rows numbered without ه, distance and minute doses, an English sentence keeps its full stop.
// v282: program.html changed (2026-11-22, Amir: "yes and even after"): Steps counts Court Log outside a cycle, from get_five_weeks()'s
// acts (stage122), and Your weeks shows the last 5 weeks before a programme starts and after it ends.
// v283: program.html and i18n-fa.js (?v=26) changed (2026-11-22, Amir: "build 127 and 128"): the check-in says what you logged yesterday
// (readiness.yday, shown on coach.html's session card), and a hard hour or more offers The Morning After when it is saved.
// v284: program.html and i18n.js (?v=15) changed (2026-11-22, Amir: "the name of the training Days and the name of the Cycles should be only in english"): day and cycle names stay English on a Farsi phone.
// v285: program.html changed (2026-11-23, Amir: "can you fix this for ever?"): the same name twice in a day (Saeed's warm-up bike and finisher bike) keeps
// two set logs, so one tick no longer ticks both, and the report holds only as many sets as the card has (no "skipped" rows from another day's bike).
// v286: program.html and i18n-fa.js (?v=27) changed (2026-11-23, Amir: "Build B"): the open exercise card carries a Your history door under
// How to do it (the count, where the lift started and where it is now, a small line), and the History sheet says it in one sentence and
// draws two lanes: the heaviest set of each session, then each set's effort against the target.
// v287: program.html and i18n-fa.js (?v=28) changed (2026-11-23, Amir: "Yes, add them"): a max the athlete logs in Personal Records
// shows on the History sheet, a diamond in its date's place with "your max" under it and a row in the list; the graph's dates,
// numbers and small words show only where they fit.
// v288: sw.js changed (2026-11-23, Amir: "A: instant"): a tap on the coach's doorbell (stage123, /coach.html#…) opens coach.html and never turns an
// open athlete app into the dashboard.
// v289: program.html and i18n-fa.js (?v=29) changed (2026-11-23, Amir: "build 130 and 131 ... an icon for people who played padel / tennis",
// "build 133"): Tell the crew from an activity (stage124), the racket icon for court time, and Your weeks' usual line.
// v290: program.html and i18n-fa.js (?v=30) changed (2026-11-23, Amir picked "A Total first"): on a day with Court Log activity the Steps
// row's big number is the scored total (typed + the activity's credit), and the line under it says "2,000 walked + 7,000 from Tennis".
// v291: i18n-fa.js (?v=31) changed (2026-11-23, Amir: "fix those 2"): in Farsi what is left on Steps, Sleep, Protein and Water says its unit in
// Farsi (قدم, ساعت, وعده, لیوان); it read "steps ۱,۰۰۰ مونده" with the English word.
// v292: i18n.js (?v=16) changed (2026-11-23, Amir: "make the big number farsi digits too"): in Farsi a habit row's big number
// (.hb-now) is in Persian digits.
// v293: program.html and i18n-fa.js (?v=32) changed (2026-11-23, Amir: "every activity needs to be sent to crew"): each activity is posted
// to the crew as it is saved (stage126), Add a photo puts words and a photo on it, icons for running, cycling and swimming, Gym off the list.
// v294: program.html and i18n-fa.js (?v=33) changed (2026-11-23, Amir: "build 130", "App suggests, you approve", "Full XP at their number"):
// Your Number, the personal Steps target Amir sets in coach.html (stage125), read and scored on the phone the server's way.
// v295: program.html, coach.html and the new recovery.js (?v=1), i18n-fa.js (?v=34) (2026-11-24, round 14 'The Changeover', Amir: "go with
// your picks and build all"): Footprint, The Last Word on the finished card, Matched Pair, Day Two on Home, Back-to-Back in Court Log.
// v296: program.html and i18n-fa.js (?v=35) changed (2026-11-24, Amir: "movement should give people xp", "Yes, build it"): the Week Line
// on Your weeks (Move minutes, stage127), the Court Log credit filling the whole Steps day from today, a full moving week in How the XP works.
// v297: program.html and i18n-fa.js (?v=36) changed (2026-11-24, Amir: "every session in the library needs to calculate this"): the Move minutes
// sheet says a Library session counts by what it is (its own MET, stage129) and that care counts 0.
// v298: program.html and i18n-fa.js (?v=37) changed (2026-11-24, Amir: "it should go up, doesnt need to give xp", "just a one time reminder"):
// Steps shows all of a long court day (only up to the target counts), and a one-time box under Steps to add other activity too.
// v299: program.html changed (2026-11-24, Amir: "in the app, where it says last blog or lesson added isn't functioning well"): the Playbook's
// cover is the article added last (each article carries an `added` stamp), not the first read of the first shelf.
// v300: program.html changed (2026-11-24, Amir: "this shoule be notified once every day, untill they log in their first time"): the box
// under Steps comes back once a day until the athlete logs their first activity.
// v301: program.html and i18n-fa.js (?v=38) changed (2026-11-24, round 15 'Over the Line', Amir: "go with your picks"): The Count-Up, a
// Court Log save says what it added to the week's Move minutes, with the bar, and "That's your line" on the save that reaches 300.
// v302: program.html changed (2026-11-24, Amir: "everytime i open the app i see it. doesnt it have to go away"): the Cycle complete moment's
// seen list (<id>_hl_seen) merges as a union, so a server copy without this cycle's mark can no longer take the phone's mark away at the next pull.
// v303: program.html and i18n-fa.js (?v=39) changed (2026-11-24, Amir: "Build the fan (A)"): a Crew card whose day holds two or more achievements
// or marks wears them all as a fan of emblems, "3 achievements", and its badge opens the list, each row its own door.
// v304: program.html, emblems.js (?v=3) and i18n-fa.js (?v=40) changed (2026-11-24, round 15 'Over the Line', #159 phase 1, rulebook version 14): sixteen
// new achievements in the cabinet (the first day of each habit, 3 in a row, mobility 7 and 21, breathing 7), two new rung glyphs, their Farsi.
// v305: program.html and i18n-fa.js (?v=41) changed (2026-11-24, Amir: "all the similar activities should be in the same message like when people
// did workout" and "the design looks really off"): Crew draws a day's plain activity posts of one kind as ONE card of faces with their minutes, and the
// line under a name stops wearing the Like button's pill.
// v306: program.html, habits.html, emblems.js (?v=4) and i18n-fa.js (?v=42) changed (2026-11-24, round 15 'Over the Line', stage130, rulebook
// version 15): the week and the court in the cabinet (Full Week, Court Hours, Match Day, Cross-Court, weeks on court), their ring and roundel, Over
// the Line on Crew; AA Proof prices a phone-decided win before its paid_from at 0, as the server does (D21).
// v307: program.html, emblems.js (?v=5) and i18n-fa.js (?v=43) changed (2026-11-24, #159 Three Shapes phases 2 and 3, stage131, rulebook version 16):
// the month shape for the habits, perfect days in a row, HOUSE RULES, Full Moving Month, the Library, check-ins and bests in the cabinet.
// v308: program.html and i18n-fa.js (?v=44) changed (2026-11-24, round 15 'Over the Line', step 6): Best Week Yet on Your weeks (#152) and
// Long Day on a crew activity of two hours or more (#155).
// v309: program.html, emblems.js (?v=6) and i18n-fa.js (?v=45) changed (2026-11-24, round 15 step 6, stage132, rulebook version 17): Whole Week
// in the cabinet (#147), The Line's ring with 3 KINDS.
// v310: program.html and i18n-fa.js (?v=46) changed: Home counts a spare. A plan day a spare from last week covers is in the week's count and
// Hold Serve's, is not Next up, reads Counts from last week on its row, and the week-done extra comes when it completes the week.
// v311: program.html and i18n-fa.js (?v=47) changed: every timed exercise has its timer. A timed warm-up row's circle opens the hold screen and
// ticks the row at 0; a clock of a minute or more reads 4:00.
// v313: the hold screen has a Finish button (done early: ticks the row or set). v312: program.html and i18n-fa.js (?v=48) changed: the hold screen has a shorter / longer button, so an athlete sets the time of a timed exercise.
// v318: program.html and i18n-fa.js (?v=51) changed (2026-12-03, course move step 2): weekly doses (resolveWeek: the plan of this week,
// from rx.weeks and day.weeks) and direction A, weeks on the road (week tiles, the week sheet, Home's Week N of M). Dormant: only a programme
// with weekly fields draws any of it, so every live 1:1 athlete sees no change.
// v315: program.html, i18n.js (?v=17) and i18n-fa.js (?v=50) changed (2026-12-01): every number on a Farsi screen in Persian digits (Amir: "even in my
// program.html, if its in farsi mode, the numnbers should be in farsi"); Guided holds the screen on until it closes; Persian digits work in every number
// box (Log a max, habits, activity minutes, reps); the play mark is drawn, not typed; Vazirmatn joins the shell so Farsi has its font offline.
// v314: AA Proof deleted (2026-12-01, Amir: "remove everything related to proof"): a notification tap no longer looks for a habits.html window.
// v316: program.html changed (2026-12-03): the coach preview bar no longer sits on top of the page. The page starts under it, and the account button,
//      inbox button, Guided and the rest timer move down by the bar's real height. Only the coach sees the bar; the bump is so his browser does not keep the old file.
// v317: program.html and i18n.js (?v=18) changed (2026-12-03, Amir: "when someone opens any of the link to my program, either workouts or blogs or demo, the standard
//      is english and they may not be able to find the change language button"): a link can say ?lang=fa or ?lang=en, the demo opens in Farsi on a Farsi or Iran-time phone,
//      and the yellow demo bar carries a pill for the other language.
// v319: program.html and i18n-fa.js (?v=52) changed: the timer is a choice. A timed exercise has a Timer button; its circle only ticks.
// v320: program.html, coach.html and i18n-fa.js (?v=53) changed (2026-12-03, course move step 3, Amir: "go with your picks"): versions (Settings → Your version),
//      place and minutes on a day, extras after the plan days, each leg / each arm, a choice of lift on the card, named rounds, the warm-up's clock in Guided.
//      All of it only for a programme that carries the new fields.
// v321: program.html and i18n-fa.js (?v=54) changed (2026-12-04, course move step 4, Amir: direction A, "One question"): the course's start page, the safety gate
//      and the hold, the parent card (under 16), red flags one tap from every session, Your course in Settings and the guide, #start links.
//      All of it only for a programme that carries `start.safety`.
// v322: program.html, coach.html and i18n-fa.js (?v=55) changed (2026-12-04, course move step 5a, Amir: direction A, "Test cards"): the test day's ready list, the test cards
//      (try boxes, the number, what it means), the test guide behind the card's i, the Yo-Yo player, and the athlete's own tests record. All of it only for a programme
//      that carries `tests` or a `testDay`; a test number never reaches records, the Ceiling, last time or Footprint.
// v323: program.html, coach.html and i18n-fa.js (?v=56) changed (2026-12-04, course move step 5b, Amir: direction A, "My results"): the Coach tab's course handbook (start page,
//      tests, my results), the tests page, My results with Print, Week 0 (a cycle may be "baseline": its week reads 0, the start number is the mean of its test days, a third day
//      when they are too far apart), Height for under-18s beside body weight, the Ceiling's "× body weight" and a test guide link on the retest card. All of it only for a course
//      programme (`start`, `tests`, `baseline`).
// v324: program.html and i18n-fa.js (?v=57) changed (2026-12-05, course move step 6, Amir: direction A, "Your course, in the Playbook"): a programme with `learn` opens the Library's Playbook with
//      a Your course track (progress, the next lesson as the cover, the groups, a tick on each lesson read, kept in the synced `<id>_lessons`), a lesson opens in lesson mode (Lesson N of T,
//      Lesson read, a Next lesson door), and the article reader learns two blocks, a numbered list (`ol`) and a warning card (`warn`). A programme without `learn` draws the Playbook as before.
// v325: program.html and i18n-fa.js (?v=58) changed (2026-12-05, course move step 7, Amir: direction A, "More chips, more lines"): Library → Exercises gets No equipment and Body part chips (a Body part sheet),
//      small pills under each name (where it is done, what it loads, In your plan), and a search that folds Farsi letters and also finds the Farsi of the pattern, body parts and equipment. The About sheet shows its
//      equipment in Farsi, a "No equipment? Do this instead" row per Spine swap (stage134 noEquip) and, on an under-16 account only, the entry's Under 16 line (teen). A Farsi phone's player says Iran may need a VPN.
// v326: program.html and i18n-fa.js (?v=59) changed (2026-12-05, course move step 8a, Amir: direction A, "Locked in place"): program.html?course=demo opens the real course edition with no
//      sign-in, from the server's course_demo() (stage135): week 1, the broad jump test, three lessons, the start page, the block names and the add-on guide are open, everything else is a locked
//      card in place (week tiles, lessons, tests), and a tap on one, or a link into one, opens one sheet (Buy on WhatsApp, the course page, Sign in). A demo bar replaces the banner there.
//      Nothing changes for an athlete's own app or ?client=demo.
// v327: program.html and i18n-fa.js (?v=60) changed (2026-12-05, course move step 8b, Amir: direction A; offline is the same in every direction): a course edition keeps its whole course on the
//      phone (the lessons from the Library in IndexedDB `aap-course`, beside the plan copy that already holds the test guides), asks the browser once to keep it, and says so in Settings
//      (Saved for offline); with no signal and no copy it says the course is not on this phone yet. And the pictures: /assets/art/ (and cycles, days, tps) are kept as first seen in their own
//      cache, `art-aap-v1`, which a CACHE bump never deletes (its name does not start with aap-). Nothing changes for an athlete's own app except that its pictures also outlast a bump.
// v328: program.html and i18n-fa.js (?v=61) changed (2026-12-06, course move step 9, the app half; Amir: direction A, "One line on This Week"): a course buyer signs in with a username (the field says Email or username; a username is tried as an athlete's, then as a
//      course account), starts the run with Start week 0 today on the start page (course_start_run; Start again after the last week), sees one line on Home's This Week with the 85% count (done of the target, missed, on track / at risk / guarantee missed),
//      opens its sheet (the weeks, the four rule lines, Pause by course_pause) and is shut out cleanly when Amir revokes the account (the plan copy and the course's offline copy go; the sign-in screen says there is no access). All of it only in the
//      course edition with a run: a 1:1 athlete and both demos see no change except the sign-in field's label.
// v329: program.html and i18n-fa.js (?v=62) changed (2026-12-06, course move step 11; Amir: "Build B", Amir walks you through): the first-session hints grow into one short tour (a clay ring on the real control and his tile under it), each other tab explains itself once, and How the app works offers Show me the tour again.
// v330: program.html and i18n-fa.js (?v=63) changed (2026-12-06, course move step 12): an exercise's In my plan? lists every week it is in, each a link; How the app works has seven new cards (version, warm-up timer, search, Log a max, Yo-Yo sound, printing, offline).
// v331: program.html and i18n-fa.js (?v=64) changed (2026-12-06, course move step 12): the 43 course pictures join the app's art for everyone (block covers as cycle pictures, a cover per test, Playbook articles get their lesson's cover, not mirrored in Farsi); Home's habits button is a quiet outline; Your tests + My results, the height row under 18, 1RM x body weight, offline lessons and If something feels wrong open to every athlete with tests.
// v332: program.html changed (2026-12-06, course move step 12): a course buyer's sign-in finds their programme (athleteFromSession() asks stage139 my_athlete_id() when there is no identity row).
// v333: program.html and i18n-fa.js (?v=65) changed (2026-12-06, course move step 12; Amir: "A: tests replace Court B"): no Week 0, the course trains from week 1 and its test day takes Court B's place in weeks 1 (a practice day, `practice: true`, whose numbers never count) and 2 (`baseline: true`, the start numbers); Start week 1 today; the jump-and-reach card takes the standing reach off a chalk mark.
// v334: program.html changed (2026-12-06, course move step 12, the side by side's bug E): a test card counts tries ("1 try", not "1 sets"), a course sheet is named by its own title for screen readers, and a new account sees no news from before it was made.
// v335: program.html changed (2026-12-06, course move step 12, Amir's "Build A"): before the start Home is block 1's cover with Start week 1 today on it; i18n-fa.js ?v=66 (49-course-home-cover.json)
// v336: program.html changed (2026-12-06, course move step 12, the walk in Farsi): the test day's sheet shows the warm-up its first line points to, headed Before you test; i18n-fa.js ?v=67 (50-course-fa-walk.json)
// v337: program.html changed (2026-12-07, course move step 12): a test's name stays English everywhere (Amir), Height too
// v338: program.html changed (2026-12-07): the Under 16 chip in Library → Exercises and the tag's row on the About sheet (stage141, Amir's direction A); i18n-fa.js ?v=68 (51-u16-tag.json)
// v339: program.html changed (2026-12-07): a warm-up whose Farsi title took its place is still a warm-up (FA_PREP_TITLES, the block-week walk); 
// v340: program.html changed (2026-12-07): the test day's ready list keeps the under-16 ticks for under-16s and shows the junior lines as notes (readyU16, readyJunior, stage146); a time or distance dose reads "30 s", "15 m"; i18n-fa ?v=69.
// v341: program.html changed (2026-12-07): a day's total counts warm-up sets the way the cards count them (no more "22 of 17 sets"); the send line repaints once a record is saved; the install offer waits for an achievement moment; the weeks grid reloads after a save; the safety tour bubble points at the Yes tile; the partial-stop line and the week note header wrap on a phone.
// v342: program.html changed (2026-12-07): Amir's nine picks after the new-customer walk: a course buyer is promised no coach reading their efforts (Done · save, "25 sessions"); the orange tip sits under its row; the note dot is explained once; notifications read Off after a no; the session habit shows the day's real time; the doctor's question sits under the safety list (stage148); i18n-fa ?v=70.
// v343: program.html changed (2026-12-07): the course move. A course programme with no athlete.lang opens in Farsi (planLangOf(), i18n.js ?v=19), so a buyer who came from the Farsi-only old app never lands in English; /tennis/app/ only redirects here.
// v344: program.html changed (2026-12-07, trust fixes 1-2): an assisted lift's weight is help, so it files no estimate and gets its own Assisted lifts list (least help); a session whose RPE is a rep count files no record; an automatic record says Sharp, Good or Rough; a lift's page opens its History; i18n-fa ?v=71 (53-trust-fixes.json).
// v345: program.html, coach.html and habits-core.js (?v=2) changed (2026-12-07, trust fix 4, stage151): from 2026-12-08 a perfect day is every habit but the session, so a rest day can be perfect (isPerfect(), the server's career_habit_days()); the System page says so; i18n-fa ?v=72.
// v346: program.html changed (2026-12-07, trust fixes 3 and 5): the athlete's own pain card (notes tagged pain-ladder / modification-menu) opens from the day cover's If something feels wrong and from the Pain chip (openPainCard()); under 18 no supplements suggestion, under 16 the sleep line says 9 hours; i18n-fa ?v=73.
// v347: program.html changed (2026-12-07, trust fix 6): What's new is one Inbox row a week and never counts on the badge (newsRows(), newsWeek(), inboxCount()); i18n-fa ?v=74.
// v348: i18n-fa ?v=75 (2026-12-07): the History sheet's best-set row reads in Farsi ("85 kg × 3" now has its Farsi words); coach.html leaves assisted lifts out of the strength estimates, the same rule as program.html.
// v349: i18n-fa ?v=76 (2026-12-07): the four perfect-day achievements (CLEAN SWEEP I-III, THE CENTURION) say "every habit on your list but the session", in Farsi too.
// v350: i18n-fa ?v=77 (2026-12-07): the four perfect-day achievement lines in Farsi use تو, like the rest of the list (Amir).
// v351: program.html, emblems.js (?v=7) and i18n-fa ?v=78 changed (2026-12-08, batch 1 of the found-on-the-way fixes): the rest timer says −15 s, +15 s, I'm ready (no Pause, no Reset there); "Anything for Amir?"; no Reset on the finished card; Stop here and Reset sit last and apart under ⋯; the weeks streak is one number named "weeks in a row"; the 8, 12, 24 and 52 week marks wear their weeks, not months.
// v352: program.html and i18n-fa ?v=79 changed (2026-12-08, batch 2 of the found-on-the-way fixes, the Library): the tab is Workouts, not Sessions; "11 articles" not "11 reads"; the latest article shows once, at the top; a plain line under each English article title; Exercises rows show the movement type and the kit, not the joints; a workout page opens on Why, with Before you start folded and the general stop rows on one When to stop sheet.
// v353: program.html, coach.html, habits-core.js (?v=3) and i18n-fa ?v=80 changed (2026-12-08, habits "what counts", Amir: "im ok with your picks"): every habit says what counts and what does not (habits-core.js COUNTS), on Daily habits and the start screen; Breathe and Supplements have new lines; two under-16 Farsi lines in تو.
// v354: program.html and i18n-fa ?v=81 changed (2026-12-08, REC-2): the check-in before a session asks sleep, energy and soreness (stress and "how ready do you feel" are gone); S is sleep and energy, amber at 1.0 under the athlete's usual, red at sleep or energy 1.
// v355: program.html and i18n-fa ?v=82 changed (2026-12-08, Players' words, Amir: "im ok with your picks"): the end-of-cycle ask (Inbox rows wa and wo, a sheet that opens once per cycle, the #words link) and Your words in the account.
// v356: program.html, coach.html, habits-core.js (?v=4) and i18n-fa ?v=83 changed (2026-12-08, stage154, Amir: "fix the watch double count too"): Add activity asks Add to my steps / Already in my steps; an activity the watch already counted adds no steps (move_steps_credit(), moveCreditOf(), moveCreditOfC()).
// v357: program.html changed (2026-12-08, redesign stage 1, "the ground"): the whole app changes colour, nothing moves. A cool page and white cards, ink as the main action, a colour for each tab's header, the floating tab bar, the five kinds' colours and the orange look-here accent. No words or places change.
// v358: program.html and i18n-fa ?v=84 changed (2026-12-08, redesign stage 2, Home): Next up first as a picture card with one play button; the week as one line with its bar and weeks in a row; Amir's week note as a small bubble with Got it (one line once read); the other days as picture cards; habits as tiles three to a row; between cycles the finished cycle, the next stop and one Message Amir.
// v359: program.html, coach.html and i18n-fa ?v=85 changed (2026-12-08, redesign stage 3, the training day): the day's picture with its name under it on white; the check-in card on the page (sleep, energy, soreness, Anything hurting? with Where?, the court line), saved as answered and folded to two lines, instead of the window on Start; one black Start; the One set at a time switch and Something wrong?; Amir's moment note; the warm-up as one card; each exercise a card whose number ring fills set by set. The coach's report shows Pain: yes (where).
// v361: program.html and i18n-fa ?v=87 changed (2026-12-08, stage156): a Library workout's Done asks the minutes and how hard, and waits in its own queue until the server has it; a Library row on Your weeks says how hard.
// v360: program.html and i18n-fa ?v=86 changed (2026-12-08, redesign stage 5, the Coach tab and the Inbox): the Coach tab is Amir's one thread (a new cycle, the week note, his answers, one What's new line) with his playbook under it and one Reply on WhatsApp; the WhatsApp card with Copy number behind his name; a dot on the Coach tab for something new; the Inbox counts people only; a fifth reminder switch, From Amir.
// v362: program.html, coach.html and i18n-fa ?v=88 changed (2026-12-08, redesign stage 4, Progress): the month's goal card with a ring counting the weeks that met the goal (coach.html shows the same, goalCountC), three tiles; Your road as faces then one picture card per stop, Open with outcomes, what it trains, its weeks and Amir's note; Your numbers as three tiles and a Level line; Personal records, Body weight, More and Achievements in the new look; every Share a small send icon; the cycle pictures at -v2 (build at -v3).
// v363: program.html and i18n-fa ?v=89 changed (2026-12-08, redesign stage 3b, the session flow): a black session bar with the clock, sets done and a menu (Pause, One set at a time, Ask Amir, Stop here, Reset, both two-tap); rest as a half sheet that folds into the bar; the finish card with the picture, tick, three tiles, effort keys and one black Done; the after-Done screen with its status line; One set at a time as one card with one black button.
// v364: program.html and i18n-fa ?v=90 changed (2026-12-08, redesign stage 6, the Library): a search box over the tab; Workouts, Reads and Exercises tabs; one category tile per row; a save mark on every workout and a Saved row; the category page; the workout page (By Amir, four icon rows, one paragraph, Read with it, Before you start folded, When to stop); Reads as rows with the latest once; an article ends with Train it.
// v365: program.html changed (2026-12-08, redesign stage 9, the move pictures): eleven day pictures at -v2 (dayArtFile() picks each file's version), bedrock, armour, engine and spring at -v3 with their new face boxes, and 38 Library workouts show their own picture (LIB_ART, assets/art/workouts/<id>-vN.webp; the other six keep the shelf's object).
// v366: program.html changed (2026-12-08): the last five Library workouts show their picture (change-of-direction, first-step-speed, first-two-steps, steady-run, tennis-warm-up-routine).
// v367: program.html, emblems.js (?v=8), sharecard.js, rally.js, splitstep.js, between-sets.js and i18n-fa ?v=91 changed (2026-12-09, redesign stage 8, everything else): sign in, the welcome half sheet, First Serve, install offer, no connection and loading in the new look; the account sheet in three groups with Sign out on a second tap; reminders as switches; daily habits, the share sheet, the unit menu, emblems and the rest games recoloured; Your moments leaves Progress.
// v368: program.html and i18n-fa ?v=92 changed (2026-12-09, redesign stage 7, the Crew tab): Today as a row of faces ringed in the kind trained (tap for the Player Page, double tap to cheer); one swipeable strip with dots (the race, Amir's question, the photo, the pick, the Open, invite); the Bell as the body of the tab; the Player Page with four tiles, the last seven days and one big Cheer; every Share a small send icon; the honours off the tab.
// v369: program.html and i18n-fa ?v=93 changed (2026-12-09, Library Start): a Library workout starts like a training day (the black bar, sets logged on the cards, the rest sheet, the menu, the finish card) and its Done sends the sets as log with the minutes and effort through its own queue.
// v370: program.html and i18n-fa ?v=94 changed (2026-12-09, redesign polish): the guide follows the new screens and the new Crew; Farsi for the sentences built in pieces; sentence case everywhere (187 all-caps rules and 194 wide letter-spacings gone); Share the session is a small send icon by Amir's signature; the Crew strip's cards fit their content; reminders get four time chips (08, 12, 16, 19) and Another time; the crew's week line says weeks in a row.
// v371: program.html and i18n-fa ?v=95 changed (2026-12-09, the free version): ?client=demo is the free version, its own manifest (manifest-free.json) so a home-screen launch reopens it; a clean nameless start saved on the phone, nothing sent; Day N of 7 then Week N; one week summary with Continue with your own programme; never locked; Crew locked with no people; Inbox with the news.
// v372: program.html changed (2026-12-09): the free version opens on the habit card itself (ring and tiles, the five on), not the set-up screen, and a finished session ticks its habit on the phone.
// v373: rally.js, splitstep.js, between-sets.js changed (2026-12-09): the rest games take the redesign palette, Amir's side pink, the low clock and misses deep pink, the bright accent orange; no clay. The courts keep their own colours.
// v374: program.html and i18n-fa ?v=96 changed (2026-12-09): the demo bar's Exit and language pill take the bar's own ink (white on white in dark before); Farsi Fill in reads پر کنید (it said پرش کنید, jump), Add your own خودتان اضافه کنید.
// v375: program.html and i18n-fa ?v=97 changed (2026-12-09): big moments in three sizes (a bar, a half sheet, the full screen), Library category pictures, sleep chips, the handwritten signature on What's new, small fixes.
// v376: program.html changed (2026-12-09): Home's header fade is periwinkle (was power orange); the big moment's label is Barlow (was Space Mono).
// v377: program.html changed (2026-12-09): every label, pill and figure is Barlow; Space Mono is gone from the app's screens (the rest games and share cards keep it).
// v378: program.html changed (2026-12-09): Your photo loads again (Matched Pair's fpPick renamed mpPick, it had shadowed the photo picker since 2026-11-24); one crewCanTell(); Your weeks inside a Progress stop drops its inner box (day squares 24 px+ at 320).
// v379: app files changed (2026-12-09): Redesign finished: the 68 problems from the last sweep fixed (Home, Progress, Library, Coach, Crew, Farsi), the last old greens gone, old moment art removed, sock marks painted out of power-a.
// v380: app files changed (2026-12-10): Dark mode: the live set number, the made tick (set, warm-up row, circuit round) and the effort tag are drawn in ink on their light fills again (UI-P1-1).
// v381: app files changed (2026-12-10): Getting stronger no longer shows reps next to the estimated best; it says estimate.
// v382: app files changed (2026-12-10): Darker text colours on the Strength, Recovery, Conditioning and Habits tints, and on Sign out, so they pass contrast AA.
// v383: app files changed (2026-12-10): The face card's Not now is a plain text button again, not a black one.
// v384: app files changed (2026-12-10): Icons drawn at one stroke by size (1.75 at 19-26 px, 2 at 14-18 px) and every lone typed › drawn as the app's chevron (UI-P3-1).
// v385: app files changed (2026-12-10): Mid-session, an exercise opens on its sets and How to do it folds to one line, open on tap; the help card says so (UX P1-4).
// v386: app files changed (2026-12-10): A How this works line in the session bar menu, on the rest sheet and on the habit sheet opens its help card (UX P2-8); the checks follow the darker red (P2-3).
// v387: app files changed (2026-12-10): Every door row has one radius, 20, and the open exercise card's detail ends at 16 (UI-P3-3); the records and sheets checks expect 20.
// v388: app files changed (2026-12-10): Small fixes: the session bar count fits at 360 px, the two Where?
// v389: app files changed (2026-12-10): Names in the Crew now have a full 44 px tap area under a line of words; the lounge check measures it (UX P3-3).
// v390: app files changed (2026-12-10): List-view logging folds as you go: ticking a set folds the earlier unrated effort rows into a How hard?
// v391: app files changed (2026-12-10): Weeks are counted inside the cycle everywhere: the welcome says how long the cycle is (5 weeks), Home says week 2 of 5, the road and the archive cover say 5 weeks instead of Weeks 6-10 (UX P3-5).
// v392: app files changed (2026-12-10): Daily habits now lights Home, where it is opened from, instead of Progress (Amir, 2026-12-10).
// v393: app files changed (2026-12-10): One back button and three button roles (UI-P2-2a): the sub-pages' backs carry the day page's drawn chevron, a sheet's Back is a drawn chevron plus Back (i18n.js CTX keeps it برگشت, v20), .b-main/.b-second/.b-quiet, Open 
// v394: app files changed (2026-12-10): Your weeks is back on Progress, open, between Your road and Your numbers, in every state (Amir, 2026-12-10: "We used to have these, the activity of a month all in one place.
// v395: app files changed (2026-12-10): Fewer black blocks: the week note is a white bubble, Got it, Rest, the finish card Stop here and Cheer back are grey pills, the active tab is grey; only the next thing to press stays black (UX P2-1b, UI-P1-2, UI-P2-2b).
// v396: app files changed (2026-12-10): Every tab shows its name: 12 px labels under every icon, equal-width tabs, Crew's icon is two people instead of a bell (UX P1-2).
// v397: app files changed (2026-12-10): One scrim token and no raw old greys in dark mode (UI-P3-2): sheets, the rest timer and the welcome share --scrim; 29 dark rules use the tokens; the neutrals and the scrim are in the build rules' §2.
// v398: app files changed (2026-12-10): Start is held at the foot of your training day, where the session bar sits, with the tab bar out of the way; the check-in says optional · 10 s; the tour's Start tile rides above it (UX P1-1).
// v399: app files changed (2026-12-10): In dark mode the ticks on held weeks (Your weeks) and on earned achievements show again: both drew a white tick on --fill, which is light in dark mode; they now use --act-on, the colour made for text on it (light: white 
// v400: app files changed (2026-12-10): The finish card: Day done and the tiles, the rating, a one-line note, the gaps folded into one line, and Done held at the foot while the card is on screen, the session bar steps aside (UX P2-6).
// v401: app files changed (2026-12-10): One effort scale and Barlow for words (UI-P2-1 B, UI-P2-3 A, Amir 2026-12-10): every effort key (set, One set at a time, rest timer log, finish card, Log a max) is one shade of Strength's blue by its number, ink digits, 
// v402: app files changed (2026-12-10): Progress opens on what you've gained this cycle: a This cycle so far heading over the tiles, a tile whose number is 0 hides, the repeated session count under Your numbers is gone (UX P2-7).
// v403: app files changed (2026-12-10): Habits with big numbers: a Hit 10,000 (sleep: Hit 7.5 h) chip in the habit sheet sets the target in one tap, and What counts?
// v404: app files changed (2026-12-10): Colour meanings, in between: the habit tiles on Home's Today card and the habit sheet take one habit-blue wash, each habit keeps its own icon colour (UX P3-1).
// v405: app files changed (2026-12-10): Calmer colours, the UI report's leftovers: Something wrong?
// v406: app files changed (2026-12-10): Everything about an exercise on one page: the black i opens one page with three tabs, How (the video and steps), Why (Amir's reason, where you feel it, swaps) and History (your numbers) (UX P2-2, step 1 of 2).
// v407: app files changed (2026-12-10): The exercise page, step 2 of 2: the Your history door and the Library open the same page (History and How tabs); the old History sheet and the old combined Library sheet are gone, and the old About sheet's markup and sty
// v408: app files changed (2026-12-10): Sessions with Amir is back on Your numbers (Amir, 2026-12-10): it counts every session, not this cycle's.
// v409: app files changed (2026-12-10): A guard for the UI audit's look rules: check.js look (look-rules.js) opens 13 screens light and dark and fails on a word in Barlow Condensed, a typed arrow standing alone, text under 12 px or a second black button on the
// v410: app files changed (2026-12-10): Achievements are shorter (UX P3-2, Amir's pick B, 2026-12-10): each group folds to one row, its badges won (up to 5, then +N) and a chevron; tap to open the grid, tap again to fold; a chip other than All opens what it sh
// v411: app files changed (2026-12-10): Library numbering is 1, 2, 3 like the training day (UX P3-2, Amir's pick A, 2026-12-10): the exercise number no longer pads to 01 in a Library session.
// v412: app files changed (2026-12-10): A Library session keeps How to do it open on an exercise you have done before; history arriving there no longer folds it (as simple cards already did).
// v413: app files changed (2026-12-10): x
// v414: app files changed (2026-12-10): Past cycles (structure audit IA-P1-1; Amir 2026-12-10: "your recommendation", direction A): every past cycle has a door.
// v415: app files changed (2026-12-10): Look-over of today's changes (2026-12-10): the Farsi Home line says هفتهٔ ۲ از ۵ (it read week 2 of 5 in English); the exercise page's In my plan row keeps its kind and arrow on the right and loses the stray ?
// v416: app files changed (2026-12-10): Hurts, or can't do it?
// v417: app files changed (2026-12-10): Hurts, or can't do it?
// v418: app files changed (2026-12-10): Hurts, or can't do it?
// v419: app files changed (2026-12-10): Progress in two views, Results and Your plan (logic audit SYS-4; Amir 2026-12-10: "i like the C, the plan can live on the other page / but the results should be like the score board / but dont remove achievements and per
// v420: app files changed (2026-12-10): Logic audit, the Now items (Amir 2026-12-10: yes to B-1, N-1, L-1, S-3 and B-2).
// v421: app files changed (2026-12-10): Personal records, one name on the server too (Amir: "fix the achievement name as well", IA-P2-3): 3 · 15 · 75 Personal Records and every caption, rule and Courtside line in career/*.toml and coach.html say personal recor
// v422: app files changed (2026-12-10): Logic audit Batch A, the phone side (Amir 2026-12-10: "yes continue and fix everything").
// v423: app files changed (2026-12-10): Logic audit C-2, C-3 and the free version's help and news (SYS-10, second half).
// v424: app files changed (2026-12-11): Women's versions of the iron and voltage cycle pictures (Amir, 2026-12-11: "make new iron and voltage pictures with a woman", "keep both, because there may be men who have it", "by gender, automatic").
// v425: app files changed (2026-12-11): New Library session: Back to the T (On-Court), a 15-minute bodyweight warm-up before squash (Amir, 2026-12-11: "write a 15min workout to warm-up properly before a squash session, using only bodyweight").
// v426: app files changed (2026-12-11): A second everyday lower-body picture (Amir, 2026-12-11: "make the new home lower body image"): days/lower-c-v1.webp, a woman (P13) at the top of a dumbbell hip thrust, upper back on a flat bench against her sofa, in her 
// v427: app files changed (2026-12-11): dry
// v428: app files changed (2026-12-11): Two fixes found while reviewing the roadmap screen (Amir, 2026-12-11: "remove the problems you found on the way").
// v429: app files changed (2026-12-11): The time is the button: a timed exercise starts its timer from its own time, a grey pill with a play mark, on every set row, warm-up row, Guided's one-set view and now on a timed movement in a superset or circuit, which 
// v430: app files changed (2026-12-11): A superset's kg boxes follow the work (Amir, 2026-12-11: "Yes", to the Timer board's "a bodyweight move in a superset loses its kg box").
// v431: app files changed (2026-12-11): History and Personal Records on one page for a lift (Amir, 2026-12-11: "آره، بسازش", to the board page Strength + what you lifted; his reason: not every athlete adds reps, some add weight or make the same set easier, and
// v432: app files changed (2026-12-11): Fixes found while building the one-page History (Amir, 2026-12-11: "fix those other things you found along the way").
// v433: app files changed (2026-12-11): Personal records lists every lift you have done (Amir, 2026-12-11: "yes, build it thats what i meant by mixing records and history").
// v434: app files changed (2026-12-11): Progress → Your plan, redrawn (Amir, 2026-12-11: "go live with these", the board "Your plan: roadmap redesign mockup").
// v435: app files changed (2026-12-11): Results: no more "Aim:" line (Amir, 2026-12-11: "fix the ...
// v436: app files changed (2026-12-11): Workout screen, step 1: the small fixes (Amir, 2026-12-11, the workout review and its board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8).
// v437: app files changed (2026-12-11): Workout screen, step 2: the exercise card, sets first (Amir, 2026-12-11, board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8, 2a and 2b: "i agree with exercise cards changes"; "if the person doesnt write the weight, 
// v438: app files changed (2026-12-11): Progress → Results is a scoreboard (Amir, 2026-12-11: "i like your proposal start building", on the board "Results: scoreboard and tools mockup" https://claude.ai/artifact/DAtr7ueDHDgh836VmTEntg).
// v439: app files changed (2026-12-11): Results says the weeks in a row once, on Since day one (Amir, 2026-12-11: "Drop the heading one", asked whether the number should stay on both Since day one and Your weeks' heading).
// v440: app files changed (2026-12-11): Workout screen, step 3: the check-in after Start (Amir, 2026-12-11, board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8, 1a and 1b: "i think the checkin needs to show up after they pressed start button"; "ship it whe
// v441: app files changed (2026-12-11): The best lift's medal counts up again (Amir, 2026-12-11: "yes it was nice", on the count-up that went with the old Personal records row this afternoon).
// v442: app files changed (2026-12-11): Workout screen, step 4: Train mode (Amir, 2026-12-11, board https://claude.ai/artifact/46k2FAx1xdGv3YH1T18pS8, 3a-3d: "the guided needs real rework"; "lets put the default on train, but letting them change it, and the ap
// v443: app files changed (2026-12-11): Train mode: no stray tempo line under the note (found in the picture mockups, 2026-12-11).
// v444: app files changed (2026-12-11): Library workouts get the workout screen's changes (Amir, 2026-12-11: "can we apply this to the workout sessions in library as well?").
// v445: program.html changed (2026-12-11): Pictures on the Reads rows (Amir, 2026-12-11, from the Reads review): each row starts with its article's cover, small, from assets/tps/thumb/ (kept by ART_CACHE like every tps picture).
// v446: app files changed (2026-12-12): The tool pages (Amir, 2026-12-11: "start building with your own recommendation", on the board https://claude.ai/artifact/F1iDESsZaGHM3Qt8Hp7EoZ, and "fix the Farsi 'on your average' wording too").
// v447: program.html changed (2026-12-12): three articles get their own cover (the-roller, one-down, high-chair in assets/tps/), so no two reads share a picture.
// v448: app files changed (2026-12-12): Tempo, rest and the intent pill back on the closed exercise card (Amir, 2026-12-12: "first i had tempo on the card and intent on it", then "yes i want both back").
// v449: app files changed (2026-12-12): How to do it shut until tapped and opened as one panel, and no line of numbers starts with a dot (Amir, 2026-12-12: "is the how to do it panel open by default or close?
// v450: app files changed (2026-12-12): Hurts, or can't do it?
// v451: app files changed (2026-12-12): List is the default again, ⋯ in Train mode, the Back to Train mode pill off the ⋯ menu, and Amir's photo on his notes (Amir, 2026-12-12: "check what else train mode lost from the old cards", "what ever note is from me in
// v452: app files changed (2026-12-12): Farsi Start tip reads as Farsi after the bold «شروع» (رو وقتی شروع می‌کنی بزن، ...), as the old tip did; c44c5877 had it start with وقتی شروع کردی بزن.
// v453: app files changed (2026-12-12): First Serve is Getting started, the crew and the photo come second and third, and Your photo opens straight after joining the crew (Amir, 2026-12-12: "when a new member logs in for the first time, we want them to upload 
// v454: app files changed (2026-12-12): The walk-through fixes: the warm-up circuit walked round by round in Train mode, the list's warm-up open at Start, Round N next, a superset's How hard? one round at a time, Train mode's last screen.
// v455: app files changed (2026-12-12): Amir's note on an exercise is a comment from him (Amir, 2026-12-12: "when my picture is there on the training page, you dont have to show coach's note, remove the text and make it look like a comment from me", "in farsi 
// v456: app files changed (2026-12-12): Getting started asks for weight and height, filled in from the intake form (Amir, 2026-12-12: "can we ask for their weight and height so we can use it for later?
// v457: app files changed (2026-12-12): A language pick at the top of the Welcome (Amir, 2026-12-12: "when they come in, can they choose their language as well?", then "add a language pick to the welcome screen").
// v458: app files changed (2026-12-12): The habits, played as a client and fixed (Amir, 2026-12-12: "as a client have a play with the habit tracker, and try adding and removing habits ...
// v459: app files changed (2026-12-12): A short setup after the Welcome, and Getting started lasts a week (Amir, 2026-12-12: "why dont you add all of these plus notification on the welcome screeen?
// v460: app files changed (2026-12-12): The habit checks stop crashing under parallel load (home-progress and habits-list failed now and then, on main too: 2 of 2 runs of check.js home sheets farsi look library failed there on 2026-12-12).
// v461: app files changed (2026-12-12): The Library workout page, redrawn (Amir, 2026-12-12: "for the library workout i think there are too much texts and options on the first page, which other apps dont have it"; on the before/after board: "when to stop shoul
// v462: app files changed (2026-12-12): UI-22 everywhere: the Library finish and the unfinished-session card rate in the one how-hard control (Amir, 2026-12-12: "we have ui rules, in there all the rpe options have the same color").
// v463: app files changed (2026-12-12): The week of habits is back on Home, and a habit's week is bars (Amir, 2026-12-12: "when i was talking about 7 days, you could see the 7 days on the first screen, and you could click on it, and it would open the day to se
// v464: app files changed (2026-12-12): Streaks, seen and celebrated (Amir, 2026-12-12: "are we showing streaks on habit tracker?", then "Yes, add both": a run per habit and the day's run kept on Home after today counts, and "it should be celebrated in a way t
// v465: app files changed (2026-12-12): Your day has a Day score, direction A's bar and its rings, and the streak lines Amir did not want are gone (Amir, 2026-12-12, in Farsi: no need for "do it today and it becomes 4" on Home, "everyone knows"; no streak on t
// v466: app files changed (2026-12-12): Every block of a session is a tray, the warm-up too (Amir, 2026-12-12: the exercises of a block did not read as one group, "it says Strength above and then gives 3 exercises but it isn't clear", and the warm-up mixed its
// v467: app files changed (2026-12-12): A warm-up circuit is a shut card like any other (Amir, 2026-12-12: "why the movement prep card is open by default?
// v468: app files changed (2026-12-12): The Habit tracker, tidied (Amir, 2026-12-12: "you can remove the level and rings around it, or you may show the level somewhere else.
// v469: app files changed (2026-12-13): Every block family has its own colour (Amir, 2026-12-12: "what kind of categories do we have?
// v470: app files changed (2026-12-13): A habit deleted on one phone stays deleted on the other (Amir, 2026-12-13: "can you check it yourself?").
// v471: app files changed (2026-12-13): Small phones checked, and a perfect day celebrated (Amir, 2026-12-13: "yes do the rest one by one").
// v472: app files changed (2026-12-13): The Day score and the runs on the coach dashboard, read from the same engine as the athlete's phone (Amir, 2026-12-13: "yes do the rest one by one").
// v473: app files changed (2026-12-13): Farsi: How it works' day line reads «روزهایی که پشت‌سرهم حساب بشن، می‌شن روزهای پشت‌سرهمِ تو.» (Amir, 2026-12-13: "mishan ruz haye poshte sare ham to"; it said «می‌شن روزهای پشت‌سرهمت»).
// v474: app files changed (2026-12-13): A block's family is written in its data, and the app reads it before the title (Amir, 2026-12-13: "Yes, do it" to marking each block's family in the data so the app stops guessing from titles; five Library workouts opene
// v475: app files changed (2026-12-14): A full-screen achievement counts as seen only when the athlete taps Share, Not now or ✕ (Amir, 2026-12-14: "Yes, change that", after ON TARGET II was told on the server and he never saw it).
// v476: app files changed (2026-12-14): The finished card's record bands get their own row and the app's colours (Amir and Codex, 2026-12-14, from the Training Day Finish Card audit: fix only the layout defect).
// v477: app files changed (2026-12-14): The records release: the Training Day Finish Card and the record engine's app side (Amir and Codex, 2026-12-14; records Phases 0, 1A, 2A, 2C and 5, merged in 69d84ed4).
// v478: app files changed (2026-12-14): The coach dashboard's Back up now makes a complete backup again, and counts only one that is saved (Amir and Codex, 2026-12-14).
// v479: app files changed (2026-12-14): Cycle goals with evidence in Your plan (docs/progress-goals-brief.md), merged after the records release: goals-core.js ?v=1 (new, precached), i18n-fa ?v=145 (both releases' words).
// v480: app files changed (2026-12-14): Progress → Results redesigned (Amir and Codex, 2026-12-14): the athlete card, Milestones two by two, Training improvements, Your weeks' calendar and Move minutes per week; i18n.js ?v=23 (Results' scoped Farsi words) and i18n-fa.js ?v=146.
// v481: app files changed (2026-12-14): The coach dashboard's Back up now reads program_versions 5 rows a page and asks a page that times out again at half its size, down to one row, so a backup comes back complete (Amir, 2026-12-14: "it doesnt download a comp
// v482: app files changed (2026-12-14): Results' comparison bars and Best set card replace the strength percentages; Baseline, Best set and Personal record mean one thing everywhere, Personal records lists the server's confirmed records (stage166, applied), share cards and the Most improved honour carry no percentage (Amir, 2026-12-14). i18n-fa ?v=147, sharecard.js changed.
// v483: app files changed (2026-12-14): Body weight on Results and its page: the 7-day average only with two weigh-ins or more, worked out on the whole history; outdated after 14 days (the last weigh-in, how long ago and the last active period with its dates, no trend); ranges that never fall back to older readings; the line broken at gaps; a neutral change between two dated averages; Logged today with Edit; a calendar; the weigh-in each strength-for-size ratio uses (Amir, 2026-12-14). i18n-fa ?v=148.
// v484: app files changed (2026-12-15): Activities and Move minutes, Phase 1: compact Add activity, the day's sheet with each item's Move minutes, walking explained, Manage with Edit (stage168), a shorter How it works (Amir and Codex, 2026-12-15). i18n-fa ?v=149, habits-core ?v=7.
// v485: app files changed (2026-12-15): the Habit tracker redesign (Home's card with the Day score ring, the seven-day circles and the new tiles; a habit's sheet with logging first, the goal line and the XP words; Daily habits' matrix), its Farsi, i18n-fa ?v=150.
// v486: app files changed (2026-12-15): Your plan's past cycle page, Bedrock (Amir and Codex): Logged this cycle (the road's own sessions and jump, only for a cycle the entry names itself) apart from Original plan, each day folding on its own, its prescription words in Farsi; Alternatives' headings over full-width rows and "Not in the app yet" in Farsi; the note sheet's signature in ink; the road's date chips at the foot of the picture; Progress and the sheet come back where they were. i18n-fa ?v=151.
// v487: app files changed (2026-12-15): Achievements as the Trophy Room (Amir and Codex, the approved B + C design): the shelf with the XP to the next level and the newest badges, Within reach, Your collection under All · Earned · To win, a medal's ladder in its sheet. i18n-fa ?v=152.
// v491: app files changed (2026-12-15): Codex's Coach corrections: the weights and rest-period icon matches, the Farsi wording of the Coach words and drafts. i18n-fa ?v=155.
// v490: app files changed (2026-12-15): the 32 Premium 3D Coach note icons (assets/img/coach-icons/, 52 px) in the Your coaching notes rows, chosen by the note's meaning, the object kept as the fallback.
// v489: app files changed (2026-12-15): the Coach tab as Direction B, Conversation (Amir and Codex): the cycle flag, this week's training focus, Get in touch (four private WhatsApp drafts), Your coaching notes, Crew Q&A (shared), App updates under How the app works, Message Amir on WhatsApp. i18n-fa ?v=154.
// v488: app files changed (2026-12-15): Progress → Results visual polish (Amir and Codex): Milestones' numbers and bars line up across both columns, XP kept with its number (no-break space), the athlete card's picture drawn whole at 2:1.
// v493: program.html and the 14 activity pictures (assets/img/activity-icons/) changed (2026-12-15): the approved 3D activity icons in Add and Edit activity, Day details, and the Crew's activity posts; the line icon stays as the fallback.
// v492: program.html and i18n-fa.js changed (2026-12-15): the Crew redesign (Amir and Codex): Today says how many are active, Race / Poll / Photo are tabs on one box, the race is a podium, Share sits in the Bell's heading, achievements show as medals. Codex's final corrections: the Farsi of Today, the points line, the poll line and the reaction line, the hello draft in Farsi. i18n-fa ?v=156.
// v494: app files changed (2026-12-16): Steps, Exercise and Total Movement (stage169, Amir and Codex, 2026-12-16; approved screens and Farsi): Steps counts outside steps + the exercise credit capped at 50% from the switch-over, Your weeks as one card (Exercise
// v495: program.html, i18n.js and i18n-fa.js changed (2026-12-17): Why your plan looks like this as a Quick scan (Amir and Codex): the cycle's or the day's picture with the title and count under it, sticky All and day filters, the reason cut to two lines, Back to the same filter and scroll; the drawn chevron, casual Farsi body labels. i18n.js ?v=25, i18n-fa ?v=158.
// v496: app files changed (2026-12-17): Within reach and the achievement details (Amir and Codex, the approved within-reach mockup): a streak or a month shows its figure now and its best apart, a run one day short with today open leads, the sheet's days, Best, what counts and Open Steps; needs stage170 (not applied). program.html, i18n-fa ?v=158. [no news]
// v497: app files changed (2026-12-17): Within reach, Codex's second round: every monthly target says its unit (steps, days, minutes, sessions, records, weeks) and every month rides in one translation pattern per Gregorian month (no Shamsi month beside a Gregorian one); Full Month in plain words; weekly and cycle streaks restart in their own words; yesterday is a calendar day; a run last counted before yesterday is over and no fallback or older list brings it back; Farsi lines as Codex wrote them. program.html, i18n.js ?v=26 ({g1}, the Persian thousands separator), i18n-fa ?v=160. [no news]
// v498: program.html and i18n-fa.js changed (2026-12-17): Activity history by sport (stage173, Amir and Codex): a small History link in an activity's row on the day's sheet opens one sheet per activity (this week, last week to the same day, the average of four completed weeks, a weekly chart, the best completed week and month, the lifetime), neutral, actual minutes, read on the tap. i18n-fa ?v=159.
// v499: program.html, sharecard.js, steps-records.js (new, ?v=1) and i18n-fa.js changed (2026-12-17): Steps records, comparisons and progress since the first recorded session (stage172, Amir and Codex): the Steps sheet keeps its own card and gains one quiet line after the goal and the door Records and progress; the records sheet holds the comparisons, the records with dates, coverage and Share, and progress since the first recorded session; no popup, no XP. [no news]
// v500: program.html, assets/js/sharecard.js and i18n-fa ?v=163 changed (2026-12-17, Amir and Codex): Exercise records and the finish card's optional 'How long did your workout take?' when there is no trustworthy clock, and Exercise personal records and self-comparison (stage171, Amir and Codex): the Exercise row's lines after the goal, the Exercise sheet's comparison, week-by-week chart and records, the New record moment and its share card. Display only: no XP, no scoring change.
// v501: app files changed (2026-12-17): A day the app files by itself now ticks the session habit on the day it was trained.
// v502: app files changed (2026-12-18): The session tick survives a sync with a phone edited more recently, and the OK on the filed-day card; the saved-day news entry is dropped ([no news]).
// v503: program.html, assets/js/emblems.js ?v=10 and i18n-fa ?v=164 changed (2026-12-18, stage174 / rulebook version 19, released the same day): the approved Steps, Exercise and Balanced Week rewards, the hours of each sport (a Your sports section), the activity day in What training pays, and the cabinet's units and notes for them.
// v504: program.html and i18n-fa ?v=165 changed (2026-12-18, stage175, released the same day): what deleting one of your own habits does to its points, said truly (only the last few days' points may change; earlier ones stay).
// v505: app files changed (2026-12-22): A weight unit picked on an exercise is kept, and a lift new to the athlete opens in their own unit (2026-12-22, Amir: fix it).
// v506: app files changed (2026-12-22): The Farsi of the session's Stop here button reads as an action, «تموم کردن جلسه», not as advice (2026-12-22, Amir: rename it; Codex approved the Farsi).
// v507: app files changed (2026-12-22): How hard?
// v508: app files changed (2026-12-22): A superset's weight box goes under the movement's name on a 320 px phone, so the name has room (2026-12-22, Amir: fix the kg tag at 320 px too).
const CACHE = 'aap-v508';

// Pre-cached on install — the minimum needed to open the app offline.
// The picture cache (step 8b). Its name must NOT start with aap-: activate deletes every aap-* cache that is not CACHE.
const ART_CACHE = 'art-aap-v1';
const ART_PATH = /^\/assets\/(art|cycles|days|tps)\/.+\.(webp|jpe?g|png|avif|gif|svg)$/i;

const SHELL = [
  '/program.html',
  // On the login screen since 2026-09-12 — the first image an athlete ever loads.
  '/court-sessions.jpg',
  '/manifest.json',
  '/manifest-free.json',
  '/assets/css/tokens.css',
  '/assets/css/base.css',
  '/assets/css/components.css',
  '/assets/js/shared.js',
  // supabase-js, our own copy since 2026-10-13 (program.html and habits.html): a repeat open reads it from here, not jsDelivr.
  '/assets/js/supabase-2.117.3.js',
  // The app's own font stylesheet since 2026-10-13 (its font files are kept as they are first used).
  '/assets/css/app-fonts.css',
  '/assets/img/icon-192.png',
  '/assets/img/icon-512.png',
  // The training day's focus title (Centre Court, v124): our own copy, so it is condensed with no signal too.
  '/assets/fonts/BarlowCondensed-900.woff2',
  // Highlight Reel's painter (v160): a win's share card is drawn on the phone, signal or not. Served cache-first by this plain URL,
  // so a change to it needs a CACHE bump. (Its fonts, photo, mark and covers are kept as they are first used.)
  '/assets/js/sharecard.js',
  // These two by the exact URL the pages ask for, ?v= and all: a cache match is by the whole URL, so the plain names were never
  // found with no signal, and offline the habit engine and the reminders' client did not load (2026-10-20; check_sw_cache.py holds it).
  '/assets/js/push.js?v=2',
  // The habit engine (v195): the training app owns the habits now, so this is shell, not an extra.
  '/assets/js/habits-core.js?v=8',
  // The cycle goals' evidence (v476): one copy for the app and coach.html, by the exact URL the page asks for.
  '/assets/js/goals-core.js?v=1',
  // Steps records and comparisons (v496): the arithmetic, by the exact URL the page asks for.
  '/assets/js/steps-records.js?v=1',
  // The emblem cabinet's art (v226): the achievements, the marks and the level medals, drawn in code. By the exact URL the page asks for.
  '/assets/js/emblems.js?v=10',
  // The face the emblems' numbers are drawn in (the training day's title uses the 900 one above).
  '/assets/fonts/BarlowCondensed-800.woff2',
  // The Farsi font, by the exact URL i18n.js asks for: a phone that never opened Farsi online has no Farsi letters offline without it.
  '/assets/fonts/Vazirmatn-Variable.woff2',
  // Off the Glass, the rest game (v162): loaded on the first tap on Play. Cache-first by this plain URL: a change needs a CACHE bump.
  '/assets/js/rally.js',
  // Split Step, the second rest game (v165): loaded on the first tap on its row in the shelf. Cache-first by this plain URL: a change needs a CACHE bump.
  '/assets/js/splitstep.js',
  // Between Sets, the third rest game (v166): same loading and the same rule.
  '/assets/js/between-sets.js',
  // The app in Farsi (v245): the engine, loaded in program.html's <head> for everyone (in English it only returns), and the words,
  // loaded only in Farsi. By the exact URLs the page asks for: a change to either is a ?v= bump there, here, and a CACHE bump.
  '/assets/js/i18n.js?v=26',
  '/assets/js/i18n-fa.js?v=166',
  // The recovery rules (v295, round 14): Footprint's thresholds and The Last Word's lines, generated from recovery/*.toml. The finished card
  // reads them at Done, signal or not. By the exact URL the page asks for: a change is a ?v= bump there, here, and a CACHE bump.
  '/assets/js/recovery.js?v=1',
// v296: program.html and i18n-fa.js (?v=35) changed (2026-11-24, Amir: "movement should give people xp", "Yes, build it"): the Week Line
// on Your weeks (Move minutes, stage127), the Court Log credit filling the whole Steps day from today, a full moving week in How the XP works.
];

// Install: pre-cache the shell, then activate immediately (don't wait for old tabs to close).
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      // cache:'reload' — a bare addAll() can be answered from the browser's HTTP cache, which
      // files the OLD bytes under the NEW version name; the fetch handler is cache-first, so
      // they would then be pinned until the next bump. Seen testing the v9 bump: the fresh
      // cache held the previous shared.js.
      .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Activate: wipe THIS app's older caches, take control of all open tabs now.
// ⚠️ Cache Storage is shared by the whole origin. The old filter (`k !== CACHE`) deleted
// every other cache too, so each bump here would silently destroy the offline copy of any
// other app on amirardekani.com. Only ever delete the aap- prefix.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('aap-') && k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Serve the cached copy at once and refresh it in the background for next time.
//
// ⚠️ TWO THINGS HERE ARE LOAD-BEARING, and getting either wrong produces an app
// that is fast and then never updates again — which is worse than slow.
//   1. `refresh` must resolve only AFTER cache.put() finishes, because it is what
//      waitUntil() holds the worker open for. Resolving on the response alone
//      lets the browser kill the worker mid-write, and the new version is
//      silently dropped every single time. That is not theoretical: it is what
//      the first draft of this did, and a fourth consecutive load still served
//      the first build.
//   2. `cache: 'reload'` makes the background fetch skip the HTTP cache. Without
//      it the revalidation can be answered from Chrome's own cache with the
//      very bytes we are trying to replace, and the shell freezes one version
//      behind for as long as that entry stays fresh.
//   3. (logic audit B-10, 2026-12-10) The refresh asks the server whether the page changed: it sends the kept copy's ETag (or Last-Modified), and an
//      unchanged page answers 304 with no body, so the kept copy stays and nothing is downloaded. It downloaded all 2.9 MB of program.html on every
//      open before. 'no-store' keeps point 2: the browser's own cache is never asked, and the 304 comes back to this code untouched. A copy with
//      neither header, or none kept yet, is fetched whole as before.
function staleWhileRevalidate(e, request, key) {
  const refresh = caches.open(CACHE).then(c => c.match(key)).catch(() => null).then(old => {
    const h = {}, tag = old && old.headers.get('ETag'), mod = old && old.headers.get('Last-Modified');
    if (tag) h['If-None-Match'] = tag; else if (mod) h['If-Modified-Since'] = mod;
    const cond = !!(tag || mod);
    return fetch(new Request(request.url, { cache: cond ? 'no-store' : 'reload', credentials: 'same-origin', headers: h }))
      .then(res => {
        if (res.status === 304 && old) return old;   // unchanged: the kept copy is the newest
        if (!res.ok) return res;
        const copy = res.clone();
        return caches.open(CACHE).then(c => c.put(key, copy)).then(() => res);
      });
  });
  e.waitUntil(refresh.catch(() => {}));
  return caches.open(CACHE)
    .then(c => c.match(key))
    .then(cached => cached || refresh)
    .catch(() => refresh);
}

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);

  // Only intercept same-origin requests.
  if (url.origin !== location.origin) return;

  // Hands off /reach/ and /tennis/. This worker's scope is '/', so without this it would
  // answer those pages from its own cache: the reachability probe would then report
  // "opens without a VPN" from a cached copy on exactly the phones being tested, and the
  // paid course app (which has its own worker and caches) would get stale files pinned.
  // Returning without respondWith() sends the request to the network untouched.
  // /tennis-testing/ is the testing app: it must always get its newest script, never a pinned copy.
  // /pushtest/ is the push reachability test (2026-10-19). It ships its own worker at /pushtest/sw.js,
  // which must be the registration that holds the test subscription; answering it from this cache would
  // also serve a stale page, the same trap as /reach/.
  // /darkhold/ is Amir's browser game (2026-11-26): it is not part of either app, so its 1.6MB of files stay out of athletes' caches.
  // /rustblood/ is Amir's browser game RUSTBLOOD RALLY (2026-11-26): not part of either app, so its files stay out of athletes' caches.
  if (/^\/(reach|tennis|tennis-testing|pushtest|darkhold|rustblood)(\/|$)/.test(url.pathname)) return;
  // The coach's dashboard always comes from the network (Amir's pick of two, 2026-10-20). Served from this cache it was one
  // deploy behind on its first open after every push, and it is opened on a PC, where no signal is rare.
  if (url.pathname === '/coach.html') return;

  // HTML (navigate) — STALE-WHILE-REVALIDATE (Amir, 2026-09-12: opening the
  // home-screen icon was slow). This was network-first, which meant every tap on
  // the installed icon re-downloaded all 360KB of program.html before a single
  // pixel appeared; the cached shell was only ever used when the network FAILED,
  // so a merely slow connection held the whole app hostage. iOS kills a
  // backgrounded PWA aggressively, so almost every open paid it cold.
  //
  // ⚠️ What makes this safe is that the programme is NOT in this file any more.
  // Since 2026-09-07 every programme is a row in public.programs fetched live on
  // each boot, so a one-launch-old shell still shows today's training. The only
  // thing that lags a deploy is the app's own code, and it lands on the next
  // open — which is why the background refresh below is not optional.
  // (With no signal, the page itself opens the last plan it loaded from
  // localStorage `plancache` — REL-01. This worker never stores a plan.)
  //
  // Keyed on the PATHNAME, not the full URL: a legacy ?client=&key= link and a
  // plain /program.html are the same shell, and caching them separately would
  // mean the installed icon never hits the copy the other one warmed.
  if (request.mode === 'navigate') {
    e.respondWith(staleWhileRevalidate(e, request, url.origin + url.pathname));
    return;
  }

  // JSON (articles, workouts) — network-first so updates land immediately, but
  // keep the last good copy as an offline fallback.
  // ⚠️ This used to be how a PWA relaunched with no signal still found its
  // programme: data/<id>.json. Those files have been a 404 since 2026-09-07 (a
  // 404 is never cached here), so from then until REL-01 (2026-09-26) an offline
  // relaunch showed "Program Not Found". The programme now opens offline from
  // the page's own localStorage copy (`plancache`), not from this cache.
  if (url.pathname.endsWith('.json')) {
    e.respondWith(
      fetch(request)
        .then(res => {
          // Cloned HERE, before the page gets the response: a clone made later, inside caches.open()'s then, comes after the
          // page has started reading the body, throws "Response body is already used", and nothing was ever kept (2026-10-20).
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(request, copy)); }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // The pictures (course move, step 8b): the art the programme, the lessons and the test guides point at. Cache-first in a cache of their own, ART_CACHE, kept ACROSS a CACHE bump
  // (activate deletes only aap-* caches, and this name does not start with that), so a picture seen once is there with no signal for as long as the phone keeps it. The file names
  // carry a version (IMAGES.md §0), so a kept picture is never a stale one. Only a real answer is kept (a 404 never is). One that was kept in CACHE before this is still found there.
  if (ART_PATH.test(url.pathname)) {
    e.respondWith(
      caches.open(ART_CACHE).then(art => art.match(request).then(hit => hit || caches.match(request).then(old => {
        if (old) return old;
        return fetch(request).then(res => {
          if (res && res.ok) { const copy = res.clone(); art.put(request, copy); }
          return res;
        });
      })))
    );
    return;
  }

  // Static assets (CSS, JS, images, fonts) — cache-first, network fallback.
  e.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(res => {
        // ⚠️ Only cache a real answer. Cache.put stores ANY response, 404s
        // included, and this branch is cache-first — so a phone that asked for
        // an image before it existed would keep serving that 404 for ever, and
        // art uploaded later would never appear. Found 2026-09-19, when the app
        // had spent months probing four extensions for every missing cycle
        // banner. No CACHE bump: the art ships under new paths, and bumping
        // would throw away every athlete's offline copy of the app for nothing.
        // Cloned before the page reads it, as in the JSON branch above: cloned inside the then, it threw and nothing was kept.
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(request, copy)); }
        return res;
      });
    })
  );
});

// ── Reminders (stage84, 2026-10-19) ────────────────────────────────────────────────────────────────
// What makes a notification arrive when the app is shut. Both apps share this one registration, so
// these handlers serve AA Performance and AA Proof together and must never assume which one is open.
//
// The sender is the Edge Function push-send; what it puts in the payload is decided by
// public.push_due() in SQL. Here we only draw it and open the right screen.
//
// ⚠️ userVisibleOnly is true on the subscription, which is a promise to the browser that every push
// SHOWS something. A push handled without showNotification() makes the browser warn the athlete that
// the site is doing things in the background, and eventually stop delivering. So the catch below
// still shows a plain line rather than failing silently.

self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  const title = d.title || 'AA Performance';
  const kind = d.tag || 'reminder';
  // Where a tap should land. The habit one and the training ones in the training app,
  // and a crew one (stage86) on the Bell itself rather than on Home — program.html reads the #crew
  // hash on the way in and then clears it, so a reload does not jump back there.
  // Habits open the training app: they live on its Today card (AA Proof, habits.html, was deleted on 2026-12-01).
  // A crew notification that FOLDS several events (crew_push_words(), n > 1: "The crew has been busy" / "تو تیم خبر هست") opens the Inbox (Home Crowd step 2d, idea 90); one that names a single
  // event keeps landing on the Crew tab (step 1, idea 77). program.html reads the #inbox hash the same way it reads #crew.
  const folded = kind === 'crew' && (d.title === 'The crew has been busy' || d.title === 'تو تیم خبر هست');
  // "Your session is still open" (stage108) opens the day under way at its finish card (program.html reads #finish, goFinishSoon()).
  const url = d.url || (kind === 'crew' ? (folded ? '/program.html#inbox' : '/program.html#crew') : kind === 'finish' ? '/program.html#finish' : '/program.html');
  event.waitUntil((async () => {
    // The rest alert and the "still open" reminder are also set by the app itself on Android, for a gym with no internet
    // (localAlert()). When this phone already showed its own a moment ago, the push replaces it QUIETLY (renotify false): one
    // buzz, not two. A push must always show something, so it is never simply dropped.
    let quiet = false;
    if (kind === 'rest' || kind === 'finish') {
      try {
        const mine = await self.registration.getNotifications({ tag: kind });
        quiet = mine.some(n => n.data && n.data.local && Date.now() - n.data.local < 5 * 60000);
      } catch (e) {}
    }
    try {
      await self.registration.showNotification(title, {
        body: d.body || '',
        icon: '/assets/img/icon-192.png',
        badge: '/assets/img/icon-192.png',
        // One tag per kind: a second habit reminder REPLACES the first on the lock screen instead of
        // stacking, so nobody wakes up to four of them.
        tag: kind,
        renotify: !quiet,
        data: { url, kind, sent: d.sent || null }
      });
    } catch (e) { await self.registration.showNotification(title, { body: d.body || '', tag: kind }); }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/program.html';
  // The screen the hash asks for, matched WITHOUT it: an app that is already open must be focused and
  // told where to go, never navigated. A navigate is a reload, and a reload of the training app
  // mid-session throws away the set log, which lives in the page.
  const hash = url.indexOf('#') >= 0 ? url.slice(url.indexOf('#') + 1) : '';
  const page = (hash ? url.slice(0, url.indexOf('#')) : url).replace(/^\//, '');
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // An app already open is focused rather than opened again: a second copy of the training app
    // would be a second copy of a running session, and the set log lives in the page.
    for (const c of all) {
      if (c.url.includes(page) && 'focus' in c) {
        if (hash) { try { c.postMessage({ aa: 'go', screen: hash }); } catch (e) {} }
        return c.focus();
      }
    }
    // Otherwise another training-app window takes it (until 2026-12-01 that could be AA Proof's, which shared this registration). Never any other page of the site: it
    // navigated the first window of any kind, so a tap replaced the coach's dashboard with an unsaved draft, or the course app (2026-10-20).
    // Only for a notification meant for one of the athlete apps: the coach's doorbell (stage123, /coach.html#…) opens its own window and never
    // turns the athlete app (a session under way in it) into the dashboard.
    if (/^program\.html$/.test(page)) {
      for (const c of all) {
        let path = '';
        try { path = new URL(c.url).pathname; } catch (e) {}
        if (/^\/program\.html$/.test(path) && 'focus' in c) { try { await c.navigate(url); } catch (e) {} return c.focus(); }
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});
