# Working notes — Amir Ardekani's site & coaching system

**This is the door.** It is the whole of what every session reads before its first message.
Everything else is opened on purpose: find your job in the READ-LIST below and open only
what it names. The layers are explained in [`docs/README.md`](docs/README.md); the atlas
across the repo is [`MAP.md`](MAP.md).

## Who / what this is
- **Amir Ardekani** — online **strength & conditioning coach** (MSc S&C + MSc Applied
  Exercise Physiology; 1000+ tennis & padel players). Sells premium individualised
  programmes (USD tiers: $70/1mo · $180/3mo · $300/6mo — see `Content/PRODUCT.md`)
  delivered through a private web app (`program.html`, a PWA), backed by Supabase.
- **Habits are part of the athlete app**, not a product of their own: the Today card and the
  ring in `program.html`. AA Proof, the free tracker, was deleted 2026-12-01; there is no free tier.
- **Two audiences, deliberately different** (don't force them identical — match *facts &
  features*, not wording):
  - **English** site = competitive **tennis/padel** players. Voice: sharp, athletic, evidence-based.
  - **Farsi** site = **tennis & padel** players in Iran (Amir, 2026-09-13 — it was general
    fitness until then). Voice: warm, colloquial. See [`docs/rules/seo.md`](docs/rules/seo.md).

## The non-negotiables

Each line is the short form. The file beside it holds the full wording, which is the rule.

- **Programmes live on the SERVER, not in files.** `data/*.json` is deleted, gitignored and
  404 on the live site; never commit one. → [`docs/rules/server-and-data.md`](docs/rules/server-and-data.md)
- **There are NO automatic backups.** The one copy of 378 session logs is the Supabase free
  plan. A new public table goes into `BACKUP_TABLES`, the snapshot and
  `coach_erase_person()` the same day. → [`docs/rules/server-and-data.md`](docs/rules/server-and-data.md)
- **Things that exist more than once: change every copy**, or the coach and the athlete see
  different numbers and nothing errors. → [`docs/rules/program-app.md`](docs/rules/program-app.md)
- **No finished session is ever lost on the way to the server.**
  → [`docs/rules/program-app.md`](docs/rules/program-app.md)
- **Never touch the app while writing, correcting or delivering a programme** (PRC-1), a
  newly prescribed exercise goes into the library in full (NAM-9, CUE-5), and a correction
  changes only what Amir named (PRC-2). → [`docs/rules/server-and-data.md`](docs/rules/server-and-data.md)
- **The index line is the rule** (PRC-23): where anything restates a coaching rule, the rule
  index in [`.claude/COACHING-PRINCIPLES.md`](.claude/COACHING-PRINCIPLES.md) wins, and new
  text cites the ID instead of restating it. → [`docs/rules/coaching.md`](docs/rules/coaching.md)
- **No colour is banned, yellow included** (Amir, 2026-12-03: the old no-yellow rule came from one
  thing that looked wrong, *"free everywhere"*). **The brand's palette is the redesign's, everywhere**
  (Amir, 2026-12-08): the main action black and five training-kind colours (`Content/redesign/02-build-rules.md` §2)
  replace clay `#C7552F` and green, the athlete app first, then the website and the content, piece by piece; a
  piece not yet redone keeps clay and green. The coach dashboard may keep its own palette (2026-11-28). → [`docs/rules/design.md`](docs/rules/design.md) ·
  [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md)
- **Everything an athlete reads sounds like Amir typed it** (COM-3): plain words, short
  sentences. Its Farsi is written, never translated (COM-18). → [`docs/rules/coaching.md`](docs/rules/coaching.md)
- **Ship it live, straight to `main`**, one push at a time, `git push origin main` by itself.
  → [`docs/rules/working-with-amir.md`](docs/rules/working-with-amir.md)
- **A change of Career Mode rules applies forward only** (D20). An award keeps the XP it was
  minted with. → [`docs/rules/career.md`](docs/rules/career.md)
- **One notification permission per website, and only one chance** — a "Don't allow" takes
  both apps with it. → [`docs/rules/push.md`](docs/rules/push.md)
- **A doc move never changes a rule's wording or its ID.** New narration goes in
  [`docs/record/`](docs/record/INDEX.md), never in a rules file. → [`docs/README.md`](docs/README.md)
- **Every change athletes notice is told**: a `program.html` change ships with its entry in `assets/news.json`
  (their Inbox, English and Farsi), or `[no news]` in the message. → [`docs/rules/working-with-amir.md`](docs/rules/working-with-amir.md)
- **Every article is also a TPS lesson** (Amir, 2026-11-24): whenever a blog goes out, the course gets its lesson in the
  same sitting, Farsi in the course's register plus its `course_en` twin, and Amir reads the Farsi. → [`docs/rules/seo.md`](docs/rules/seo.md)
- **One check command, once:** `node scripts/headless/check.js <area>`, and log lessons there → [`docs/rules/making-changes.md`](docs/rules/making-changes.md)
- **Run the hooks.** `git config core.hooksPath .githooks`, once per clone; a program.html or
  sw.js commit that skips them has reached the live site before.
  → [`docs/rules/working-with-amir.md`](docs/rules/working-with-amir.md)

## THE READ-LIST — what to open for the job in front of you

Open the row's files and nothing else. Each rules file is 2–17 KB; each reference file is one
section. A reference `INDEX.md` is one line per section — read the index, open the section.

| The job | Open |
|---|---|
| **Find where anything lives in the app code** | [`docs/ref/line-map/`](docs/ref/line-map/program-app.md) — every top-level function with its line number, grouped by area, for `program.html`, `coach.html` and `sw.js`, plus the named style blocks and the screens. Generated from the files themselves: jump by line, never grep-and-guess. Open this BEFORE any app change. |
| **Change an exercise card** (the card, its ⓘ, cues, pill, note) | [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md) + [`docs/rules/program-app.md`](docs/rules/program-app.md) → the twins rule + rows 36 (*The working card*), 06 (*The Spine*) and 15 (*Every other screen in the Centre Court look*, which holds the About sheet) of [`PROGRAM-APP.md`](PROGRAM-APP.md) |
| **Change any other screen of the athlete app** | [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md) + that screen's section from [`PROGRAM-APP.md`](PROGRAM-APP.md) |
| **Change how a session is logged, saved or synced** | [`docs/rules/program-app.md`](docs/rules/program-app.md) + the set-log and session-queue sections from [`PROGRAM-APP.md`](PROGRAM-APP.md) |
| **Change the recovery suggestions** (Footprint, The Last Word, Day Two, Back-to-Back, Matched Pair) | [`docs/rules/recovery.md`](docs/rules/recovery.md) + [`recovery/RECOVERY.md`](recovery/RECOVERY.md); the numbers and words are `recovery/*.toml`, then `python scripts/build_recovery.py` and `scripts/check_recovery.py` |
| **Change the habits** (Today's card, the habit half of Progress, the list) | [`docs/rules/habits-in-app.md`](docs/rules/habits-in-app.md) + [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md); the engine is `assets/js/habits-core.js`, the one copy, edited by hand (`python scripts/check_xp_rules.py` holds its XP to the server) |
| **Change the coach dashboard** | [`docs/rules/coach-dashboard.md`](docs/rules/coach-dashboard.md) + the section from [`COACH_DASHBOARD.md`](COACH_DASHBOARD.md); then `node scripts/headless/coach/run.js` |
| **Change a rule both the coach and the athlete copy** | [`docs/rules/program-app.md`](docs/rules/program-app.md) → *Things that exist more than once*, then `scripts/check_twins.js` |
| **Write or edit a programme** | the skill (`/program-design`, `/program-assemble`, `/program-edit`) + the RULE INDEX in [`.claude/COACHING-PRINCIPLES.md`](.claude/COACHING-PRINCIPLES.md) + [`docs/rules/coaching.md`](docs/rules/coaching.md). Never touch app code in the same run (PRC-1). |
| **Onboard a new athlete** | `/athlete-intake` (it pulls their intake form from Gmail), then `/program-roadmap` — run ONCE, and the roadmap is **locked** after it: `/program-design` and `/program-engage` read it, never rewrite it |
| **The words of a cycle** (messages, notes, teasers) | `/program-engage`, straight after `/program-assemble` Part A — it changes no programming, and every text is written in both languages, English plus its Farsi in `<key>_fa` (COM-1) |
| **End of a cycle** | `/cycle-report` — the athlete's WhatsApp report plus the coach-only `## Debrief` in their coaching log, which `/program-design` reads before the next cycle |
| **Add or change an exercise in the Spine** | `/spine` + [`docs/rules/program-app.md`](docs/rules/program-app.md) → *The Spine*, *Seven pieces, seven jobs* in [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md) |
| **Add a Library session or workout** | `/workout` + [`SCHEMA.md`](SCHEMA.md) → *Library tab — Train section* and *`rx` — the prescription*. Every card carries its Spine entry's exact name and an `exId`, and never its own cues (CUE-7); pre-commit guard 14 fails a card without one |
| **Apply a database stage** | [`docs/rules/server-and-data.md`](docs/rules/server-and-data.md) + that stage's procedure from [`career/PROCEDURES.md`](career/PROCEDURES.md) (Career Mode) or the file's own header; then the snapshot rule in [`scripts/restore/README.md`](scripts/restore/README.md) |
| **Anything Career Mode** | [`docs/rules/career.md`](docs/rules/career.md), then [`career/CAREER_MODE.md`](career/CAREER_MODE.md) for the rule GAME-n and [`career/PROCEDURES.md`](career/PROCEDURES.md) for the function |
| **Reminders / push** | [`docs/rules/push.md`](docs/rules/push.md) |
| **The app in Farsi** (a Farsi word, the language switch, right to left) | [`docs/rules/farsi-app.md`](docs/rules/farsi-app.md); words go in `scripts/i18n/fa/*.json`, then `node scripts/build_i18n_fa.js` |
| **Change the Crew** (the Bell, Player Page, faces, cheers, partner codes) | [`docs/rules/program-app-look.md`](docs/rules/program-app-look.md) + sections 54 and 55 of [`PROGRAM-APP.md`](PROGRAM-APP.md) (the Players' Lounge) + the header of `supabase/stage96_players_lounge.sql`; then `node scripts/headless/lounge.js` and `crew.js` |
| **Change a public page's design or copy** | [`docs/rules/site.md`](docs/rules/site.md) (the style guard is in it) + the page review in [`Content/site-audit/`](Content/site-audit/) if there is one |
| **Write or change an article** | `/article` + [`docs/rules/seo.md`](docs/rules/seo.md) + [`.claude/SEO-SOP.md`](.claude/SEO-SOP.md) → *The SEO gate* + [`Content/CONTENT-PARITY.md`](Content/CONTENT-PARITY.md) |
| **The Farsi course or testing app** | [`docs/rules/site.md`](docs/rules/site.md) + [`FARSI-PRODUCTS.md`](FARSI-PRODUCTS.md) |
| **Teach the website chatbot a fact** | `/chat-facts` + [`docs/rules/site.md`](docs/rules/site.md) → the chatbot lines |
| **A carousel, reel, ad or image** | [`docs/rules/design.md`](docs/rules/design.md) + [`Content/DESIGN-ATLAS.md`](Content/DESIGN-ATLAS.md) + the skill (`/carousel`, `/reel`, `/ad`, `/image`, `/video`, `/cut`) |
| **A JSON field's shape** | [`SCHEMA.md`](SCHEMA.md) only |
| **Find a file, or what a file does** | [`MAP.md`](MAP.md), then [`CODEBASE.md`](CODEBASE.md) |
| **Commit, push, verify the live site** | [`docs/rules/working-with-amir.md`](docs/rules/working-with-amir.md) |
| **Pick up an audit item** (`REL-01`, `CARD-01`, a COACH-AUDIT §12 item) | the record: [`docs/record/INDEX.md`](docs/record/INDEX.md) |
| **Find the evidence behind a training decision** | `/sc-research` — not `/deep-research`, for anything in exercise science or a sport |
| **Product ideas for any app** | `/ideas` — it reads the idea bank and Amir's taste notes first, so nothing is pitched twice |
| **The system, a product, a claim** | [`SYSTEM-MAP.md`](SYSTEM-MAP.md) · [`RESULTS-PRODUCTS.md`](RESULTS-PRODUCTS.md) |
| **Restructure or add to the docs themselves** | [`docs/README.md`](docs/README.md) |

If your job is not in that table, the nearest row plus [`MAP.md`](MAP.md) will get you
there — and add the row once you know what it should have said.
