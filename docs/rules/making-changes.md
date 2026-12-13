# Rules — making a change to the apps, fast

Amir changes the app every day. On 2026-12-09 he said every change took so long it was hurting him. This file is how a
change ships now. **Read it before any app change.** The *Lessons* at the end grow: whenever a session learns something
that would have saved time, it adds one line there in the same commit.

## Where the time went (measured 2026-12-09)

- The app opens in a check in **0.5 s**. The app was never the slow part.
- The checks waited **by the clock**: 2650 fixed sleeps across 130 files, about 24 minutes of waiting, plus 76 waits
  that ran out silently (up to 12 more minutes). `inbox.js` alone took 239 s, `library.js` 141 s.
- **130 check files**, most written once to prove one change (the course move steps, the Love All rounds). Sessions ran
  10 to 20 of them per change, and a subagent's runs were run again by the parent.
- **The pre-commit hook took 35-80 s** on every program.html commit: the article-page builder (40 s) ran though
  program.html feeds no article page, and the token-retry test (20 s) waited out supabase-js's real 10 s back-off twice.
- **The session's own process**: a separate review workflow, screenshot sweeps nobody asked for, a commit blocked
  twice (the sw.js version note), suites run one after another instead of together.

## How a change ships now

1. **Find the code** with [`../ref/line-map/`](../ref/line-map/program-app.md), never a full read of program.html (2.8 MB).
2. **Make the change.** Look at it yourself in the Browser pane (one screenshot round, and say what looks wrong).
3. **Check it with ONE command:** `node scripts/headless/check.js <area>` (areas: home, day, save, progress, library,
   coach, crew, career, farsi, free, entry, sheets, look; `--list` shows them). It serves the repo itself, needs no env on
   Amir's PC, runs smoke plus that area's core suites **at the same time**, and prints one summary. Run it once.
   A check that fails on something the change did not touch is noted, not chased.
4. **Ship with ONE command:** `node scripts/ship.js "What changed. News: ... or [no news]" [--add new files]` (from your own
   worktree). It bumps `sw.js` (CACHE and its `// vNNN:` note), rebuilds and bumps the Farsi words if they changed, rebuilds the
   line map, stops if program.html changed without a news line or `[no news]`, commits, pushes to main and waits until the site
   is live. `--dry` shows what it would do.

- **Core and archive.** [`scripts/headless/suites.json`](../../scripts/headless/suites.json) names the ~28 core
  suites by area. Every other file in `scripts/headless/` is archive: kept, runnable by name, never run by default.
  A new feature adds its checks **to the core suite of its area**, not a new file.
- **Long suites** (`crew`, `lounge`) only when the Crew changed. `--core` (all core) only after a big merge, in the
  background.
- **Never wait by the clock in a check.** Use `H.until(p, () => condition)` and `H.settle(p)` from
  `scripts/headless/lib.js`. A fixed sleep is allowed only where the app itself is timed (a 3 s bar), commented why.
- **Agents are welcome** (Amir, 2026-12-09: many agents help him go faster), but each owns its own files, runs its own
  check once, and the parent never re-runs what an agent reported.
- **A screen rebuilt (a redesign stage, a new layout) starts with the old screen's inventory** (2026-12-10, after stage 4 folded
  Your weeks away for two days and nobody saw): `node scripts/headless/inventory.js <the commit before>` lists what each screen shows
  without a tap, old against new. Every item in "now behind a tap" or "now not on the page" gets a line in the plan: **kept**,
  **moved** (where, and how many taps), or **dropped** on Amir's word, quoted. A part the spec does not name is asked about, never
  placed by the builder. A part that moves behind a tap or goes is named in the commit message and told in the news, never `[no news]`.
  Every audit runs the same script against the version before the last redesign.
- **No review pass on top** for a small change; a review workflow only for a big or risky one (saving, sync, sw.js,
  money, sign-in).

## Lessons (one line each, newest last)

- Shell heredocs halve backslashes on this PC: write regex edits with the Edit tool or a script file.
- A static server must send `.txt` as text, not a download, or Chrome aborts `page.goto` with no clear error.
- The commit hook blocks a sw.js CACHE bump without its `// vNNN:` note line: write both together.
- `--no-verify` is refused, and so is skipping a safety check by narrowing when it runs (tried on the token test): make
  the check itself faster instead (that test went 20 s to 0.2 s by fast-forwarding supabase-js's back-off timers).
- The article-page check no longer runs for program.html or coach.html (noindex apps, they feed no article page): -40 s a commit.
- **Writing a check (learned speeding up the core suites, 2026-12-09):**
  - Profile before rewriting: a `-r` preload that wraps `H.openProgram`, `H.until` and `H.settle` and logs anything over 300 ms or
    any wait that runs out finds the real cost in one run. A wait that runs out returns false silently: it is a sleep in disguise.
  - The app's own boot timers cost more than sleeps: the Crew asks for the Bell 2.5 s after opening (`setTimeout(crewFirstLook, 2500)`).
    A check calls `crewFirstLook()` itself instead of waiting it out (inbox 258 s to 38 s, crew 507 s to 104 s).
  - `let`/`const` globals in program.html (`STEP`, `DATA`, `BELL`) are not on `window`: write `STEP`, never `window.STEP`, in a wait.
  - Never give `H.until` a function that returns a Promise (it counts as true at once). `await p.evaluate(() => asyncAppFn())`
    already waits; `goTo()`, `goLibrary()`, `.click()` and `goBack()` do not, so wait for the screen after them.
  - Smooth scrolls are not in `document.getAnimations()`: wait for `scrollY` to hold still. The app's real clocks (700 ms fold,
    1.5 s progress push debounce, 450 ms double-tap guard, 6 s toast) need a short real wait, commented.
  - A "this never happened" check first waits for a positive sign (the stub saw the call: `window.__STUB.calls`), then settles.
  - Close the browser in a `finally`: a throw otherwise hangs the suite silently (career.js hung 24 minutes that way).
  - Prefer structural selectors (`.ac-grp:has(#acct-page)`) to class names a restyle renames; after a redesign, `git log -S "<text>"`
    finds the commit that changed a string on purpose.
  - Suites whose sections each open their own pages can run the sections in parallel and replay the checks in order (cabinet 36 s to 15 s).
  - The test files are CRLF: a scripted multi-line replace must go to LF and back. Parallel agents share the scratchpad: own subfolder.
- **Two top-level functions with one name: the later wins silently.** Matched Pair's `fpPick(fp)` shadowed the photo picker's
  `fpPick(file)`, so from 2026-11-24 to 2026-12-09 no athlete could add a face photo, and nothing threw. `check_ghost_calls.js`
  (pre-commit) now fails on a name declared twice.
- Re-check ONE failing section, not the suite: `node scripts/headless/check.js lounge.js -- --only=13` (lounge and crew take
  `--only=`); a whole-lounge rerun for one check cost 170 s on 2026-12-09.
- Farsi words: a later part file wins an EXACT word, but the FIRST part wins a PATTERN (`build_i18n_fa.js` skips a repeated source), so
  an existing pattern is changed in the file where it lives; a new part only adds new patterns.
- In Git Bash, `sed -i` on program.html rewrites every CRLF as LF (a 37,000-line diff): edit it with the Edit tool or a node script,
  and check `git diff --stat program.html` is small before committing. A bare `1.30×` or `× 6` text node keeps Latin digits in Farsi
  (i18n.js returns early on a `×` with no letters): put the number and the `×` in separate nodes.
- In Farsi, Chrome mirrors a ‹ › inside Farsi words ("‹ برگشت" is right) but NOT a chevron alone in its own span (.hrow-a, .ck-go): turn the lone one with scaleX(-1) and leave the text one; check with a zoomed screenshot before "fixing" either. A bare "Back" is the body part in the word lists (only "‹ Back" means go back).
- Farsi words: a later part file wins an EXACT line, but the FIRST part wins a repeated pattern (the build skips it silently): to change an old pattern, edit it in its own file. A text › is not mirrored in the Farsi app (checked 2026-12-09): turn it with scaleX(-1).
- A colour token swap that only shows mid-session (the RPE keys, the pinned set) is proved faster by `getComputedStyle` in
  `p.evaluate` than by a screenshot: the set rows are not on screen until Start, and a card is `folding` for a moment after `toggleExpand`.
- **A check that something is on the page uses `H.visible(p, sel)`** (lib.js), never the element's own `hidden` flag or a JS `.click()`:
  from 2026-12-08 to 12-10 five-weeks passed 45/0 while Your weeks sat inside a closed road card mid-cycle and was not drawn at all
  between cycles. A section that shows in more than one state (mid-cycle, between cycles, before the first) is checked in each.
- Node's `https.get` does not follow redirects, and amirardekani.com answers 301 to www: a live check asks `https://www.amirardekani.com`.
  ship.js asked the bare domain, so every ship waited 5 minutes and said "not live" while the site was live (fixed 2026-12-10).
- A look fix needs a guard or it comes back: the UI audit's rules are held by `check.js look` (Barlow for words, drawn arrows, 12 px,
  one black block on the first screen, light and dark) and pre-commit guard 35 (no raw grey in a dark rule). Its first run found 5 dark greys
  that the UI-P3-2 sweep had missed, because that sweep searched a list of greys instead of the rule (2026-12-10).
- From the redesign until 2026-12-12 the day page's warm-up list opened folded (`.dv-warm`), and a check that tapped a warm-up row timed out
  on "element is not visible" until it opened it (timed-rows and love-all-cards, until 2026-12-11). Since 2026-12-12 every block is a tray
  (`.dv-grp`, the warm-up `.dv-grp.is-warm`) and nothing is folded: a card is no longer a child of `#dayN` itself, so select by descent.
- In a Farsi pattern's template the digit is the capture's number: the third capture translated is `{t3}`, not `{t1}`. Test a new
  pattern in the page with `AAI18N.t('the English')` before shipping (2026-12-11).
- A cloud session cannot reach amirardekani.com (its network denies the host), so ship.js says "not live" after 5 minutes. Then the
  deployments list is the signal (`gh api repos/<owner>/Website/deployments?environment=github-pages`), as working-with-amir.md says.
- On the PC whose user folder is `amirf`, Playwright lives in `%TEMP%\pw` and `lib.js` looked only under `C:/Users/Amir`: every suite failed
  MODULE_NOT_FOUND in 1 s and check.js still exited 0. lib.js now also looks in `%TEMP%/pw` (2026-12-11); read the "N/M suites passed" line, not the exit code.
- `inventory.js` fails in Git Bash (`tar: Cannot open`: GNU tar reads `C:\\` as a remote host): run it from PowerShell, where Windows tar takes the path.
  To move a worktree's uncommitted change onto a newer main without a half commit through the hooks: `git diff HEAD --binary > p`, `git checkout --detach origin/main`,
  `git apply --3way p`; a generated file in conflict (`i18n-fa.js`) takes main's copy and is rebuilt (2026-12-11).
- The habit engine is `defer` and arrives with the page's `load` event (`paintTodayCard()`), which can come after the loading screen lifts: under
  parallel load home-progress and habits-list crashed calling `openHabSheet()` / `habToggleOn()` too early, on main too. `H.openProgram()` now waits for
  `document.readyState === 'complete'` and `window.AAHabits`; a new check page opened another way waits for the same before any habit call (2026-12-12).
- **A change that rewrites a screen, a sentence or a template greps `scripts/headless/` for the old text, selector or markup and fixes the checks in
  the same commit** (2026-12-13). Four suites failed on main for days because each read what a deliberate change had replaced, and every later session
  noted them as "fails on main too": love-all-cards read Guided's set circle (hidden since the one-set view, 2026-12-08; a hold's timer is `.gs-hold`)
  and `.ax-name` (the exercise page's name is `.ex-name`, 2026-12-10); free-week matched the free help's old Results sentence (`FREE_HELP`, 2026-12-11);
  course-parity-step6 rebuilt the Playbook from a copy of `renderPlaybook()`'s template without the row pictures (`pbThumb()`, 2026-12-11).
  A failure on main is diagnosed with `git log -S "<the old text>"` before it is noted: if a commit changed it on purpose, the check is what is wrong.
- `?client=demo` is the free version (`IS_FREE`, 2026-12-09): its Inbox tray is ON (news and Amir's notes, read on the phone), it never asks `get_inbox`.
  A check that opens the demo passes `stub: { demo: H.fixture({ dated: false }) }` and waits for `DATA` first: without `stub.demo` the app falls back to
  the gitignored `data/demo.json`, so inbox.js booted the demo only on a PC that had the file and its "no tray" check passed in a fresh worktree by accident.
- A colour that comes in over a CSS transition is read after the transition ends (`H.until(p, () => !el.getAnimations().length)`), never one frame after
  the class lands: sign-in's pink edge (`.signin-f`, 0.2 s) still reads `--hair` one frame later, so entry-screens failed under parallel load (2026-12-13).
