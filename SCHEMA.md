# S&C Program Platform — JSON Schema Guide

> **This file is not split, and is not read whole.** A pre-commit guard (`scripts/check_parity.py`) parses two of its tables, so the sections stay in one file.
> Jump to the one you need; the rules that must never break are in [`docs/rules/`](docs/README.md).

| Section | Line |
|---|---|
| [AI Generation Guide (for producing a new client JSON)](#ai-generation-guide-for-producing-a-new-client-json) | 3 |
| [Architecture Overview](#architecture-overview) | 187 |
| [High-Level Shape](#high-level-shape) | 200 |
| [How `currentCycleIndex` Drives the Home Screen](#how-currentcycleindex-drives-the-home-screen) | 223 |
| [Field Reference](#field-reference) | 247 |
| [Common Workflows](#common-workflows) | 1091 |
| [Flexible Day Structure Examples](#flexible-day-structure-examples) | 1135 |
| [Library tab — Train section (on-demand workouts)](#library-tab--train-section-on-demand-workouts) | 1169 |
| [Library tab — Read section (articles / blog)](#library-tab--read-section-articles--blog) | 1367 |
| [Migration Notes (from the old schema)](#migration-notes-from-the-old-schema) | 1489 |


## AI Generation Guide (for producing a new client JSON)

**Role:** You are generating a client JSON file for a fitness coaching web app.
**Output:** A single valid JSON file matching the template below. No comments, no prose, no trailing commas — just strict JSON.

### Hard Rules (do not break)

- Required keys: `athlete.id`, `athlete.firstName`, `athlete.lastName`, `currentCycleIndex`, `cycles`, `workouts`, `workouts.days`.
- `athlete.id` must be lowercase `firstname_lastname` (appears in the URL and localStorage).
- ⚠️ **`athlete.key` is RETIRED — do not generate one.** Athletes are authorised by a signed-in session now, not a secret in the file. See "How an athlete is authorised" below.
- `athlete.tier` is `"free"` for a free Proof user and absent (or `"coached"`) for a coaching client. It is the **only** switch — `isFree()` in `habits.html` reads exactly this field *(2026-12-01: AA Proof and `habits.html` are deleted; free sign-ups no longer exist, and the server keeps the field)*.
- `currentCycleIndex` is 0-based. `0` means the athlete is on the first cycle in `cycles`.
- Every `days[]` entry must have a **unique numeric** `id` (1, 2, 3…).
- Every day must contain at least one `block`; every block must contain at least one `exercise`.
- `type` on every exercise must be exactly one of: `"simple"`, `"standard"`, `"circuit"`.
- **A superset/complex (2+ exercises done back-to-back sharing one rest) is ALWAYS
  `type: "circuit"`, with every paired exercise as its own entry in `items[]`.** It is
  **never** two separate `"standard"` exercises each carrying a `"superset"` chip — that
  anti-pattern breaks the whole point of a superset (each exercise gets its own independent
  rest timer instead of alternating into one shared rest) and leaves no visual grouping to
  show which exercises are paired. It shipped once (SES-12 in COACHING-PRINCIPLES.md,
  2026-07-18) — see "Common mistake" under `type: "circuit"` below.
- The prescription is **`rx`** (see "`rx` — the prescription"). **Never write `chips[]`**: it is
  legacy, still read by the app, never written (CHP-5). No `cues` either: every card shows its
  exercise's Spine entry's steps and cues, found by `exId` (CUE-2, CUE-7).
- The `type` field decides what tools an exercise gets — no separate flags needed:
  - `"simple"` → just the row. No rest, no weight, no RPE, no note.
  - `"standard"` → always has rest timer + weight log + RPE selector + personal note.
  - `"circuit"` → rest timer at the end (when a rest is written, or for a working circuit) + personal note, and **the block decides whether it logs**: a circuit in a **prep/activation block logs nothing**; a circuit in any **working block** gets an inline **weight field per item** plus **one RPE per round** (supersets, complexes, conditioning). Override either way with `logWeight` / `logRPE`. See "Circuit logging" below.
- Rest is **`rx.rest`** (seconds), written on **every `standard` exercise and every `circuit`**, a prep
  circuit included, 30 s at the least (CHP-7, 2026-10-11). `block.rest` (one rest for a whole section) is
  still read on programmes written before that and is no longer written. **The app invents nothing**
  (WK-05, 2026-09-27: circuits used to fall back to 60 s): a card with no rest draws none in its line.
  A `standard` exercise's timer opens at 2 minutes and says "Rest timer" when none is written; a working
  circuit's opens at 1 minute, the same way; a warm-up circuit with none has no rest button. `restSec`
  is the old spelling, still read. Writing one on every card is the pipeline's job, checked by
  `scripts/check_program.py`.
- A `"circuit"` carries `items[]` and its rounds as **`rx.rounds`, a number**. The old
  `"rounds": "×3 Rounds"` string is still read, never written.
- The legacy `"hasRest"` field is no longer used and can be removed. Old files that still contain it will keep working — the field is simply ignored.
- Output strict, valid JSON. No comments. No trailing commas.

### Template to fill

Replace each placeholder value. Keep an optional section only if it applies; otherwise remove that section entirely.

```json
{
  "athlete": {
    "id": "firstname_lastname",
    "firstName": "First",
    "lastName": "Last",
    "avatar": "https://example.com/photo.jpg"
  },
  "sport": {
    "badge": "🏋️ Goal or purpose pill"
  },
  "currentCycleIndex": 0,
  "cycles": [
    {
      "num": 1,
      "name": "Cycle Name",
      "tagline": "Short italic line (optional)",
      "art": "bedrock",
      "weeks": "Weeks 1–5",
      "startDate": "2024-04-28",
      "endDate": "2024-06-01",
      "focuses": [
        "Focus statement one.",
        "Focus statement two."
      ],
      "message": {
        "paragraphs": [
          "Paragraph explaining why this cycle matters.",
          "Another paragraph."
        ],
        "outcomes": [
          "Expected outcome one",
          "Expected outcome two"
        ]
      },
      "weekNotes": {
        "1": { "rpeCap": 7, "text": "What week 1 does differently, with the number." },
        "5": { "setsDrop": 1, "rpeCap": 6, "text": "What the taper week does before the competition, never below RPE 6." }
      }
    },
    {
      "num": 2,
      "name": "Next Cycle Name",
      "weeks": "Weeks 6–10",
      "startDate": "2024-06-02",
      "endDate": "2024-07-06",
      "focuses": [
        "Focus statement for the next cycle."
      ],
      "teaser": {
        "paragraphs": [
          "Paragraph teasing the next cycle.",
          "Punchy one-line hook — auto-italicised as the final paragraph."
        ]
      }
    }
  ],
  "workouts": {
    "label": "Program 01 · Month One",
    "days": [
      {
        "id": 1,
        "focusTag": "Built From The Legs Up",
        "art": "lower",
        "completionTitle": "Great Work",
        "completionMessage": "Day complete. Recover well.",
        "blocks": [
          {
            "title": "Activation & Prep",
            "family": "warm-up",
            "icon": "🔥",
            "exercises": [
              {
                "type": "simple",
                "name": "Bike",
                "exId": "bike",
                "rx": { "time": "5 min" }
              },
              {
                "type": "circuit",
                "name": "Hip Prep",
                "rx": { "rounds": 2 },
                "items": [
                  { "name": "90/90 Hip Switch", "exId": "90-90-hip-switch", "rx": { "reps": 6, "side": true } }
                ]
              }
            ]
          },
          {
            "title": "Primary",
            "icon": "🎯",
            "rest": 180,
            "exercises": [
              {
                "type": "standard",
                "name": "Barbell Back Squat",
                "exId": "barbell-back-squat",
                "rx": { "sets": 4, "reps": 6, "rpe": 7, "tempo": "3-1-1-0" },
                "note": "One to three short sentences about this athlete, the point first: the Coach's Note.",
                "why": { "src": "goal", "text": "Why THIS athlete has this exercise, in one plain sentence." }
              }
            ]
          }
        ]
      }
    ]
  },
  "notes": {
    "greeting": "For You, First",
    "cards": [
      {
        "icon": "🔋",
        "title": "Rough Days",
        "body": "<p>A low day (mostly Poor, Tired, Stressed or Bit off): take 1 off every RPE, but never go below 6. Same sets, same order.</p><p>A rough day (any Very poor, Exhausted, Very stressed or Not ready): the warm-up, the first power move and the first main lift are the session. The rest is optional.</p><p>Sore: half the jump and landing sets. Very sore: skip them.</p>",
        "tags": ["low-readiness"]
      }
    ]
  }
}
```

### Placeholder guidance

- `athlete.id` → lowercase, underscore-separated (e.g. `alex_rivera`).
- `athlete.boardName` → the name they chose. AA Proof puts them on the shared leaderboard under it once they have finished a workout (`autoJoinBoard()`, since 2026-09-12); they can rename it or leave in Crew.
- `athlete.tier` → `"free"` for a free Proof user; omit for a coaching client.
- `sport.badge` → short line shown above the name, e.g. `"🎾 Tennis Performance"`. Omit the whole `sport` object if not relevant.
- `focuses[]` → one-line training focus statements. Any number allowed.
- `message.paragraphs[]` → 1–3 short paragraphs on why the current cycle matters.
- `message.outcomes[]` → 3–6 concrete, measurable expected outcomes.
- `teaser` → hype section for the NEXT cycle only. Omit the whole `teaser` object if there is no next cycle planned.
- `art` (cycle and day) → the picture word; see `cycles[n]` and "How a day finds its picture".
- `weekNotes` → week 1 when it differs (always for a new athlete), the final week only as a taper before a competition Amir named or a Testing week for its retests (REC-4), any other week that differs (see below).
- `rx` → the prescription as data: `sets` · one of `reps`/`time`/`distance`/`work` · `side` · `rpe` · `tempo` · `rest` · `rounds` (circuits). **Write what you prescribed and omit the rest** — an absent field draws no cell. Full table under "`rx` — the prescription". Beside it: `exId` (the exercise's Spine id), `intent` (the one green pill: one or two values from the pill list, CHP-2), `note` (the Coach's Note, COM-14) and `why` (Because). **No `cues`** (they come from the Spine entry), no `setup` (no floating text), never `chips[]`.
- `videoUrl` → normally leave it out: the app plays the exercise's Spine entry's video (by `exId`, then name). A URL here overrides that.
- `notes` → optional. Each card's `body` is HTML (`<p>`, `<ul><li>`), and `tags` names the obligation keys it carries. Remove the whole object if there are no notes.

---

## Architecture Overview

One HTML file, `program.html`, serves every athlete and is never edited per athlete. Each
athlete's programme is a **row in `public.programs`**, whose `data` column holds the JSON this
guide describes. The athlete signs in with a username and password, and the app reads their
row through `get_program()`, which checks who is asking (see "How an athlete is authorised").

`data/<id>.json` is only a local, gitignored working copy on Amir's PC: it is 404 on the live
site and the app never reads it. A built file reaches the row through `/program-assemble`'s
publish step (`publish_cycle()`); the dashboard has no upload button since 2026-10-11.

---

## High-Level Shape

```
{
  athlete             → identity
  sport               → goal/purpose pill above the name
  currentCycleIndex   → which cycle the athlete is on right now (0-based)
  cycles[]            → all training cycles (any number)
    └─ message{}        only meaningful on the current cycle
    └─ teaser{}         only meaningful on the next cycle
  workouts            → the actual training days for the current cycle
    └─ days[]
        └─ blocks[]     FLEXIBLE: any order, any type
            └─ exercises[]  simple | circuit | standard
  programHistory[]    → archived completed programs (optional)
  notes               → expandable coaching notes (optional)
}
```

The current cycle, next cycle, and remaining phases are all **derived from `currentCycleIndex`** — there is no need to manually mark "active" / "next" / "locked" anywhere.

---

## How `currentCycleIndex` Drives the Home Screen

`currentCycleIndex` is a 0-based pointer into `cycles[]`.

Every cycle on the home screen is drawn with the **same card design** (one shared
template). What differs is whether a card appears and whether it carries a pill /
is tappable:

| Position | What the home screen shows |
|---|---|
| `i === currentCycleIndex - 1` | The **past program card** — same card design, with a "Done" pill, tappable to open the archive. **Only shown if `programHistory` is also present** (see below). |
| `i === currentCycleIndex` | The current cycle card (name + weeks + tagline + focuses + `message`). |
| `i > currentCycleIndex` | The "What's next" cards (one per future cycle), each with its `teaser` if present. |

Only the single cycle immediately before the current one is surfaced as a past
card; earlier cycles are not shown on the home screen (they remain reachable via
the Archive tab).

To advance the athlete to the next cycle, just **bump `currentCycleIndex` by 1**
— and move the finished cycle's `workouts` into `programHistory` so the new past
card has something to open (see "Advancing to the Next Cycle").

---

## Field Reference

### Top Level

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `athlete.id` | string | ✅ | Unique ID, used for localStorage. Format: `firstname_lastname` |
| `athlete.key` | string | ⚠️ **retired** | Dead field. Authorises nothing (`athlete_keys` is empty and every keyed path fails closed). Don't add it; drop it from old files. |
| `athlete.tier` | string | optional | `"free"` = free Proof user (locks WORKOUT, swaps programme links for coaching CTAs). Absent or anything else = coached. |
| `athlete.boardName` | string | optional | The name AA Proof puts them on the shared leaderboard under, once they have finished a workout (since 2026-09-12). They can rename it or leave in Crew. |
| `athlete.lang` | string | optional | `"fa"` or `"en"`: the language their **notifications** go out in, set at intake from their form (stage88, 2026-10-20). Absent = English. Since 2026-11-20 it is **the athlete's language**: the app's starting language, their notifications and the WhatsApp handoff message (COM-2). It does NOT decide the programme's words: every text is written in both languages for every athlete (COM-1, *Programme texts in two languages* below). The athlete changes it in the app (Settings → Language, `set_my_lang()`, stage110), so the pipeline never writes it. A phone's reminders follow it within the hour (`push_lang_sync()`). |
| `athlete.sex` | string | optional | `"female"` or `"male"`, from the intake form, set at onboarding (Amir, 2026-12-11). The app uses it for ONE thing: a cycle family with a woman's version of its picture (`APP_ART.cyclesF` in program.html: iron, voltage) shows it to an athlete marked `"female"`; absent or `"male"` shows the family's usual picture. Coaching never reads it here (the coaching log's profile has its own `sex:` line). `publish_cycle()` keeps the athlete block as it is, so a new cycle never drops it. |
| `athlete.formBody` | object | optional | `{ "kg": 78, "cm": 180, "on": "YYYY-MM-DD" }`: the intake form's Body Weight (kg) and Height (cm) and the day the form was sent, written by `/athlete-intake` (Amir, 2026-12-12; either number may be absent). The app reads it in ONE place, Getting started's *Add your weight and height* sheet (`openBodySheet()` in program.html), which opens with these filled in. On the athlete's Save, a number left as the form gave it is stored on the form's date (the weight as a reading in `<id>_hab_wt`, the height in `<id>_height`), a number they change on today's. The app never writes those keys from this field without that tap, and never writes this field. |
| `athlete.version` | string | optional | `"adult"` (16 and over) or `"u16"` (under 16): which version of a programme that names its `versions` this athlete trains (course move step 3, 2026-12-03). Chosen before the journey starts (the start page, step 4); changed only by the athlete in Settings → Your version, which explains first what changes (`set_my_version()`, stage133: refused unless the programme's `versions` holds it). Absent on a versioned programme = the first of `versions`. Means nothing on a programme with no `versions`. |
| `versions` | string[] | optional | The versions this programme is written for, from `["adult", "u16"]` (course move step 3). Absent = one programme for everyone, as every 1:1 programme is. With it, a day or a block exercise may carry its own `versions`, and the athlete sees only what holds `athlete.version` (`resolveWeek()` in program.html, `resolveWeekC()` in coach.html, `resolve_version()` in scripts/check_program.py, which checks every version as its own plan). Two days of different versions may share an `id` (one slot, two variants). |
| `start` | object | optional | The course's start page and its safety gate (course move step 4, START-01 to START-07): `{ title, subtitle, kicker?, intro: [..], safety: { title, intro, items: [..], redFlags: [..] }, whoFor: { title, items: [..] }, u16: { title, items: [..] }, howToUse: [ { title, text } ] }`, every text with its `_fa` twin (a string twins a string, a list a list of equal length, COM-1). A programme with `start.safety` is the **course edition**: the athlete answers *Is any of these true for you?* once before the first session (saved as their own `<id>_safety`, `{ answer, at, clearedAt?, parent?: { name, at } }`), a *yes* holds the plan until they say their doctor cleared them, the under-16 version asks a parent's name once, and the start page is reachable from Settings, the guide, every session's cover and `#start…` links. Without `start.safety` none of it exists. |
| `tests` | object | optional | The course's tests (course move step 5a, PLAN-06, TEST-02, TEST-03, TEST-06): `{ day: { title, intro, ready: [..], readyNote, order: [..], orderNote, split }, list: [ { id, name, unit: "cm"\|"s"\|"m", rule: "best"\|"avg"\|"one", better: "up"\|"down", tries: 3, extra?: [ { key, label, unit } ], real: { n, n18? }, guide: { why, caution?, equipment, setup, helper?, steps: [..], tries, record, mistakes: [..], standard, clearChange, when, tables?: [ { title, cols, rows } ] }, player?: "yoyo-ir1" } ] }`, every text with its `_fa` twin. `real` is how far a number must move to be more than a normal day (`n18` from 18 years old). A day marked `"testDay": true` opens on the ready list (since 2026-12-06 such a day may also say `"practice": true`, its numbers never count, or `"baseline": true`, its entries are the start numbers: the course's weeks 1 and 2); each test on it is an exercise with `"testId": "<id>"` (NOT `test`, the rep-max retest flag): a standard card of as many sets as the test has tries, its body try boxes with the unit word. The athlete's numbers are their own `<id>_tests` = `{ "<testId>": [ { at, week, dayId, cycle, tries, extra, value, unit } ] }`, one entry per test day. A test number never reaches records, the Ceiling, last time, the kg box, the set-line grammar or Footprint. Without `tests` none of it exists. **Step 5b adds** `why` (a text or a list, with `why_fa`: *Why we test* on the tests page), `day.warmup` (a list, with `warmup_fa`: the one warm-up every test day shares) and `optional: true` on a list entry (a test outside test day, e.g. `strength-check` and `height`, listed last without a number). The ids `strength-check` and `height` have a meaning: the RM retest card links to the first, and the height row on an under-18 account takes its line from the second's `guide.why`. |
| `learn` | object | optional | The course's lessons, a track at the top of the Library's Playbook (course move step 6, LEARN-01, LEARN-02): `{ groups: [ { title, title_fa, banner?, lessons: [ <lesson> ] } ] }`. A `<lesson>` is a **string** (a library article's key exactly as the app keys it: its `slug`, else `category/id`), or an **object**: `{ slug, summary?, audience? }` (that library article plus the lesson's own words), or `{ id, title, readMins?, summary?, audience?, blocks: [..], blocks_fa: [..] }` (an article only the course has, kept in the programme and opened like any article under the key `course/<id>`; its `blocks` are the article block types below, `blocks_fa` the same list in Farsi). `summary`, `audience`, `title` and the group `title` each have a `_fa` twin (a library article is already Farsi from its `fa` copy). Lessons are numbered 1 to N across the groups in reading order; a key the published library does not hold is skipped and not numbered. The group's `banner` is the next-lesson cover's picture, else the article's category banner, else none. The athlete's reads are their own `<id>_lessons` = `{ "<key>": "<ISO at>" }` (set when the reader reaches the end of a lesson or taps *Next lesson*; synced like every `<id>_` key, merged as a union with the EARLIER `at` winning a key, so no phone loses a tick). Without `learn` the Playbook is what it was. |
| `locked`, `demo` | boolean, object | optional | **Only in the public course demo's payload** (`course_demo()`, stage135, course move step 8a; `program.html?course=demo`): `locked: true` marks a STUB, a day, a test or a lesson that carries only its card and nothing behind it. A stub day keeps `id title focusTag subtitle art optional forWhom place minutes versions weeks testDay` (+ `_fa`), a stub test `id name optional` (+ `name_fa`), a stub lesson `slug id title summary audience readMins` (+ `_fa`), and never `blocks`, `exercises`, `rx`, `notes`, `cues`, `steps`, `guide` or `blocks_fa` (the app gives a locked day `blocks: []` itself). `demo` = `{ weeks, tests, lessons, missing, open: { weeks, lessons, tests }, total: { weeks, lessons, tests }, cycleWeeks: [n per cycle], openCycle, openWeek }`: the picks, the counts the bar and the lock sheet say, and the free week's place. A real athlete's programme carries neither, and the app reads `locked` only when `IS_COURSE_DEMO`. |
| `athlete.course` | boolean | optional | `true` on a course buyer's programme (course move step 9, stage136/137): their athlete id is `tps-<username>`, `lastName` is `''`, and they sign in as `tps.<username>@amirardekani.com`. coach.html puts them in the Course group. Absent on every 1:1 programme. |
| `run` | object | optional | A course buyer's run (step 9): `{ startedOn: "YYYY-MM-DD"\|null, pauses: [ { from: "YYYY-MM-DD", days } ], repeat: number, syncedOn, masterAt }`. `startedOn` null = not started (Home says so, the start page offers *Start week 0 today*). `pauses` holds at most 2 entries and 14 days in all; the server moves every cycle's dates later by the paused days, and the app counts a paused week as 7 non-paused days. `repeat` above 0 = a repeat run (no guarantee). Written only by `course_start_run()` and `course_pause()`. Without `run` none of the guarantee exists (`courseRun()` in program.html). |
| `athlete.firstName` | string | ✅ | First name (white in hero) |
| `athlete.lastName` | string | ✅ | Last name (yellow accent in hero) |
| `athlete.avatar` | string | optional | URL or path to athlete's photo. Falls back to initials when missing. |
| `sport.badge` | string | optional | Goal/purpose text under the name on the athlete card, e.g. `"🏋️ Tennis Performance"` |
| `sport.plays` | string | optional | Whether the athlete plays tennis or padel: `"tennis"`, `"padel"`, `"both"` or `"none"` (redesign stage 3, 2026-12-08; the profile block's `sport:` line, which is not the `aim:` line). It picks which of the two day pictures an athlete sees (`dayArtSrc()`, `Content/redesign/03-pictures.md` → *Which day gets which*): a player sees the club version (A), except on a day whose `place` is `home`, which takes the everyday one (B); `"none"` sees only the everyday pictures; the same file never shows on two days of one week. **Absent = a player's** (today's mix) until the programme's next assemble. `/program-design` writes it, `/program-assemble` carries it. |
| `currentCycleIndex` | number | ✅ | 0-based index into `cycles[]` |
| `cycles` | array | ✅ | All training cycles (can be 1, 5, 12 — any number) |
| `workouts` | object | ✅ | The training days for the current cycle |
| `programHistory` | array | optional | Archived past programs |
| `notes` | object | optional | Coaching notes (Notes tab) |

> **Note:** The coach line was removed from the home screen — Amir is always the coach.

#### How an athlete is authorised

⚠️ **The secret-key mechanism is retired (2026-09-07).** `public.athlete_keys` is empty,
every `?client=<id>&key=<key>` link is refused, and a key written today authorises nothing.
`athlete.key` in an old file is dead weight — drop it.

**Athletes sign in with a username and password.** The account is created from
coach.html → Athletes → the athlete → **Create login**, which calls the `athlete-login`
Edge Function (it needs the service-role key, so it cannot be done in SQL) and writes
`public.athlete_identities`. The username is the `athlete_id`; the account sits on an
internal address `athlete.<id>@amirardekani.com` that never receives mail.

Every server-side check now asks the same question — *is this the signed-in athlete?*

| Function | Allows |
|---|---|
| `get_program(id, key)` | `id = 'demo'` (the public showcase), `is_coach()`, or `id = current_athlete_id()`. Falls through to the key check, which always fails. |
| `save_progress(...)` | `is_coach()`, or `athlete_id = current_athlete_id()`. Same dead key fallback. |
| `save_session(...)`, `send_athlete_message(...)`, `mark_athlete_read(...)` | Same: `is_coach()`, or `athlete_id = current_athlete_id()`, then the dead key fallback. The client can pass `p_key: null`. (Checked against the live definitions 2026-09-13 — the migrations `athlete_functions_accept_session` / `_accept_coach` are on the server but not in `supabase/*.sql`.) |
| `current_athlete_id()` | `select athlete_id from athlete_identities where user_id = auth.uid()` |

So an athlete with **no login has no way in at all** — there is no link to fall back on,
and `data/<id>.json` is 404 on the live site. Creating the login is part of onboarding,
not an optional extra.

---

### `cycles[n]`

Each cycle describes one training phase.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `num` | number | ✅ | Cycle number (shown as the big faded number on the phase row) |
| `name` | string | ✅ | Phase name, e.g. `"Foundation Forge"` |
| `tagline` | string | optional | Short italic line under the name |
| `art` | string | recommended | Which picture the cycle card shows. One of: `bedrock` (foundation, first numbers) · `iron` (heavy strength) · `build` (muscle, volume) · `armour` (durability, tendons, rehab) · `voltage` (power, rotation) · `spring` (elastic, change of direction) · `brakes` (deceleration) · `engine` (conditioning, fat loss, running, repeat effort) · `reset` (deload, maintenance) · `peak` (taper, finish, physique). **Omitting it is safe** — the app guesses from the cycle name — but write it: the guess cannot know that one athlete's "Uncoil" is a mobility block and another's is a speed block. Ten pictures cover every cycle; see `IMAGES.md` section 0. |
| `weeks` | string | optional | e.g. `"Weeks 1–5"`: the programme-wide count, **coach-facing** since 2026-12-11 (the athlete app never shows it; Your plan reads only its length from it, "Weeks 11–16" is 6, when the cycle has no `lengthWeeks`) |
| `lengthWeeks` | integer 1–52 | optional | How many weeks the cycle runs (2026-12-11, forward only: no programme written before carries it). Progress → Your plan dates a cycle with no `startDate` from the day after the cycle before it ends, for this many weeks, and the finish line from the last one; without it the length comes from `weeks`, and without either the rest of the road stays undated. A cycle's own `startDate` / `endDate` win. |
| `startDate` | string | recommended | Cycle start date, ISO format `"YYYY-MM-DD"`. Shown on the athlete card for the current cycle. Omitting it hides the date range from the athlete card. |
| `endDate` | string | recommended | Cycle end date, ISO format `"YYYY-MM-DD"`. Drives the subscription/renewal banner (appears when ≤14 days remain). **Omitting this disables the renewal reminder entirely** — the client will see no expiry warning. |
| `focuses` | string[] | optional | Unlimited list of focus statements |
| `addonGuide` | object | optional | `{ "text": "…", "text_fa": "…" }`: how many of the week's optional days to do, in Amir's words (course move step 3, PLAN-05). With it, or with an optional day's `forWhom`, Home draws the optional days after the plan days under *Extras, if you want*, this line under the heading and a `+` for each day's numeral. Both languages (COM-1). |
| `baseline` | boolean | optional | `true` marks the course's **Week 0** (the course has none since 2026-12-06; a programme may still have one) (course move step 5b, TEST-04): the cycle of the two baseline test days. Its week reads **0** wherever the app shows a week (Home's *Week 0*, the road's tile, the week sheet, the WhatsApp line), so `day.weeks: [0]` and `rx.weeks` are keyed 0 for it, and a test entry made in it is saved with `week: 0`. Its week notes stay keyed by position (`"1"` is Week 0's). The start number of every test is the mean of the entries made in it; two days further apart than the test's `real.n` ask for a third. Without it a cycle counts from week 1, as always. |
| `message` | object | optional | Only used when this is the current cycle (see below) |
| `teaser` | object | optional | Only used when this is the next cycle (see below) |
| `weekNotes` | object | **required when a week differs from the card** | A note per week number, each shown by the app only while its own week is on: week 1 when it differs (always for a new athlete), the final week only as a taper before a competition Amir named or a Testing week for its retests (REC-4, since 2026-10-19), and any other week that differs from the card (see below). ⚠️ Not `weeks`, which is the "Weeks 1–5" label. |

#### `weekNotes` — a note for one week of the cycle (2026-09-26, any week since 2026-10-11)

Amir, 2026-09-26: *"update the app in a way that it can show first week or last week."* Every cycle was
then four loading weeks plus a back-off week (until 2026-10-19, REC-4), and the exercise cards never change mid-cycle, so until then the
back-off existed only if a notes card said so (16 of 34 live programmes had no such card). On 2026-10-11 he
widened it: *"we can have week notes ... and only make it appear on the assigned week. for example when some
one has a testing week, or reduced load."* A note is now assigned to a week by its number and the app shows
it in that week only: not before the cycle starts, not after it ends.

```json
"weekNotes": {
  "1": { "rpeCap": 7,
         "text": "Start lighter than you think and keep every set at RPE 7 or under. From week 2 the card is your target." },
  "3": { "title": "Testing week", "setsDrop": 1,
         "text": "Bench, leg press and hip thrust get one test set instead: as many good reps as you can, 3 to 5, and stop at the first rep that slows." },
  "5": { "setsDrop": 1, "rpeCap": 6,
         "text": "One set fewer on every exercise and every RPE at 6. You get stronger in the easy week, not only in the hard ones." }
}
```

| Key / field | Type | Meaning |
|-------------|------|---------|
| `"1"` … `"N"` | object | The note for that week of the cycle (N is the cycle's length: its dates, else its `weeks` label, else 5). Shown in that week only. **The final week trains as written** (REC-4, 2026-10-19: until then its back-off note was required on every cycle). Its note is required only when the cycle tapers into a competition Amir named (the spec's `taper:` line, checked with `--taper`), and a final-week note that is not a taper needs a title: a *Testing week* when it holds the retests, its cut on some lifts in words with no number. **Week 1's is required for a new athlete's first cycle**, and for a returning athlete when week 1 really differs (new exercises, a layoff, a return from injury). Any other week that differs from the card (a testing week, a reduced-load week) gets a note too. |
| `first`, `last` | object | The older names for week 1 and the final week, still read on every programme written before 2026-10-11. A numeric key wins over them for the same week. New programmes write the number. |
| `.text` | string | What the athlete reads, in Amir's voice: plain, short, under ~260 characters, the numbers in words. Starts with the instruction, never with its own label. An RPE going down names the floor in the same sentence ("never below 6"). |
| `.title` | string | The label above the text. Defaults to **Week N** (and **Back-off week** for the older `last`). Give a week other than 1 a title: *Testing week*, *Lighter week*. |
| `.setsDrop` | number | Optional, 1–3: how many sets fewer on every exercise. |
| `.rpeDrop` | number | Optional, 1–3: how many points off every RPE on every lift that week, never below 6. Ignored when there is a cap. |
| `.rpeCap` | number | Optional, 6–9: no set above this RPE this week, on every lift. A limit on only some lifts goes in `text` with neither number (PRC-15). |

A taper's note on the final week must carry at least one of the three numbers, so the dose is a decision and not only a
feeling. The numbers never change a card: the app shows the note on Home only, as the This Week section that week
(`weekNoteHTML()` in `program.html`, Front Page since 2026-10-12: the athlete's first name, the text's first
sentence as the headline with `rpeCap` / `setsDrop` coloured where the words say them, the rest, Amir's signature;
a number the words do not say gets its own small line). So `text` opens with the rule in one sentence under 100
characters and carries no greeting, name or sign-off (COM-16). Its words are not shown in a session; its numbers are, on the session bar's last row (*Max RPE 7 · 1 set fewer*), so an
exception the numbers do not hold means no number (words only). The app knows one by itself: a test-flagged lift in the
closing week (the retest window), where the bar reads *Max RPE 7 except the retest*, except on a lower check-in day. An untitled note on the cycle's final week shows as the
*Back-off week*, so a taper needs no title and any other final-week note does. `rpeCap` (else `rpeDrop`)
is that week's RPE target, on every lift and every day of it, and only that week's (2026-10-12): every logged RPE is
coloured against it in the app and judged against it on the dashboard, a lower day takes the lower of the two, and a
test-flagged lift in the closing week keeps its own card on a normal day (`paintWeekTargets()`, `compareDay()`, TST-4). The card's printed RPE never
changes. Nor does `setsDrop`: the card prints the written sets, and only the day's count, Guided's walk and the rest screen's next set leave the dropped sets out (`setsAskedOf()`, 2026-10-21), so a session done as the note says is a full one, never Partial. `scripts/check_program.py` reads all three. A cycle without
`weekNotes` (every programme written before 2026-09-26) shows nothing: the app never invents a
back-off. `/program-design` decides which weeks get a note and the dose, `/program-engage` writes the text,
`/program-assemble` writes the object on `cycles[currentCycleIndex]`.

#### `message` (only rendered on the current cycle)

| Field | Type | Description |
|-------|------|-------------|
| `paragraphs` | string[] | Amir's note on Progress's Now card: the first sentence of `paragraphs[0]` is shown on the card (so it should stand alone), the rest is behind the "Why this cycle matters" row |
| `outcomes` | string[] | The "Expected outcomes" row on the Now card, a dotted list ("6 things to hit") . Whether each was reached is NOT stored here: Amir judges it in coach.html and it lives in `public.outcome_hits`, keyed by the cycle's place and the outcome's place in this list, with its words (stage153, 2026-12-08). Change an outcome's words and its old tick stops counting; the athlete reads the answer with `get_my_outcomes()` |
| `outcome_goals` | (null \| object)[] | Optional (2026-12-14, docs/progress-goals-brief.md): beside `outcomes`, the same length and order, language-neutral (no `_fa` twin). `null` keeps that goal a plain line Amir judges. An object says which evidence the app and coach.html show for it (`assets/js/goals-core.js`, the one copy): **`type`** `plan` (every plan day, every week; optional days never count, a day done twice is one) · `lift` (more weight on each of **`exIds`**, 1 to 4 of this programme's cards, at the same or more reps, no higher effort, the same unit; **`base`** the week the starting result may come from, **`from`** the week the comparison opens, both 1 to the cycle's weeks, default 1, base ≤ from) · `coach` (Amir judges it; optional `exIds` show the last logged set). **`key`** (lowercase letters, digits, hyphens; unique in the cycle) names the success criterion: the verdict is kept for the words AND the key (stage165), so a changed criterion gets a NEW key even when the words stay. **`note`** (optional) is a tag carried by exactly one `notes.cards[]` card: the goal's *Amir's note* row opens it. Only a logged entry's own `exId` is evidence; a name-only entry is never matched. Nothing measured here decides a verdict: coach.html may suggest Reached, never Not reached. `scripts/check_program.py` checks it (check_outcome_goals()). |

#### `teaser` (only rendered on the next cycle)

| Field | Type | Description |
|-------|------|-------------|
| `paragraphs` | string[] | Body text on the "Up next!" card. The last paragraph is auto-italicised when there are 2+ — put the punchy one-line hook there. |
| `subtitle` | string | ⚠️ **Not currently rendered** by `program.html` (the future-card builder only passes `teaser.paragraphs`). For a one-liner under the cycle name use the cycle's `tagline`; for the closing hook use the final `paragraphs` entry. |

#### Example cycle

```json
{
  "num": 1,
  "name": "Foundation Forge",
  "tagline": "Build the Platform",
  "art": "bedrock",
  "weeks": "Weeks 1–5",
  "focuses": [
    "Build foundational movement quality across all major patterns.",
    "Establish aerobic base and running consistency."
  ],
  "message": {
    "paragraphs": [
      "This is where everything starts.",
      "Your nervous system is learning to recruit muscle efficiently."
    ],
    "outcomes": [
      "Noticeably improved strength in squat and hinge",
      "Ability to run 30+ minutes without stopping"
    ]
  },
  "teaser": {
    "paragraphs": [
      "Cycle 2 is where the body begins to genuinely change.",
      "Earn it in these five weeks."
    ]
  },
  "weekNotes": {
    "1": { "rpeCap": 7, "text": "Everything is new, so keep every set at RPE 7 or under. From week 2 the card is your target." },
    "5": { "setsDrop": 1, "rpeCap": 6, "text": "One set fewer on every exercise and every RPE at 6. You get stronger in the easy week too." }
  }
}
```

---

### `workouts`

The actual training content for the current cycle.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `label` | string | optional | Header text on the program screen, e.g. `"Program 01 · Month One"` |
| `days` | array | ✅ | Training days (any count: 2, 3, 4, 5, 6...) |

### `workouts.days[n]`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | number | ✅ | Day number (1, 2, 3...) — used for tab labels |
| `focusTag` | string | optional | Day name + yellow badge. Also the fallback for picking the banner image — see below |
| `art` | string | recommended | Which of the eight day pictures this day shows: `lower` · `upper` · `power` · `conditioning` · `core` · `recovery` · `fullbody` · `default`. Write it and the guessing stops. Omitting it is safe (the app reads the title), but a day called *"Hinge Slow, Pull Hard"* is a hinge day and no keyword list knows that for certain. |
| `optional` | boolean | optional | `true` = an **optional day** (2026-11-18, stage109): the athlete sees it, opens it and logs it like any other day, and its session counts as a session (XP, records, the report), but it is **never one of the week's plan days**. A week is held when every plan day is done, whether or not the optional day was; Home counts *2 of 2 done* on the plan days, never suggests it as Next up, and labels it *Optional*; coach.html leaves it out of *Planned = N/week* and shows its sessions as a bonus. The checker leaves it out of every weekly number (no volume floor, no day load, no contacts) and fails a programme whose every day is optional. Write `true` or leave the key out; anything else fails the checker. The rule lives three times: `career_weeks()` on the server, `planDayIds()` in program.html, `planDaysC()` in coach.html. Use it for work the athlete may skip (an easy zone 2 day), never to hide a day you need done. |
| `place` | string | optional | `gym` · `court` · `home`: where the day is trained (course move step 3, PLAN-04 and SESS-01). Its word leads the day's line (*Court · 60 min · 6 exercises*) and it picks the day's cover (`assets/tps/gym-room.webp`, `court-room.webp`, `home-room.webp`) ahead of `art`. Anything else fails the checker. |
| `minutes` | number | optional | How long the day takes, whole minutes, 5 to 240: *60 min* on the day's line. |
| `forWhom` | string | optional | Who an optional day is for, one line (*For a free afternoon*), with its `forWhom_fa`. Only on an `optional` day; it is the row's second line under *Extras, if you want*. |
| `versions` | string[] | optional | The programme `versions` this day belongs to (`["u16"]`); absent = every version. Only on a programme that names `versions`. |
| `weeks` | number[] | optional | The weeks of the cycle this day exists in, e.g. `[1, 2, 3]`; absent = every week. Days with the same `id` must have `weeks` that do not overlap (a variant of one slot). See `rx.weeks` below |
| `completionTitle` | string | optional | Heading shown when day is finished |
| `completionMessage` | string | optional | Body text on completion |
| `blocks` | array | ✅ | List of training sections — any order, any count |

#### How a day finds its picture

Eight pictures cover every day of every athlete (`assets/art/days/`, see `IMAGES.md` §0).
The day's own **`art`** word wins. When it is missing, the app scans the day's `title` +
`focusTag` + `subtitle` and takes the keyword that appears **EARLIEST IN THE TEXT** —
not the highest-priority rule. The order below only breaks a tie:

| Tie-break | Image category | Trigger keywords (case-insensitive) |
|---|---|---|
| 1 | `recovery` | recover, mobility, regen, deload, **rest** (whole word), stretch, flexib |
| 2 | `power` | power, plyo, explos, speed, jump, sprint, rotational, med ball, throw |
| 3 | `conditioning` | condition, cardio, engine, aerobic, hiit, metcon, interval, endur |
| 4 | `core` | core, **abs** (whole word), trunk, anti-rot, plank, brace |
| 5 | `upper` | upper, push, pull, press, shoulder, chest, back, **arm** / **row** (word start) |
| 6 | `lower` | lower, leg, squat, hinge, glute, deadlift, hamstring, quad, calf, lunge, knee |
| 7 | `fullbody` | full body, total body, whole body |
| — | `default` | (no keyword matched → green gradient) |

**Naming consequences (get these right):**
- **Whatever the name leads with is what the day is.** `"Hinge Slow, Pull Hard"` → **lower**
  (hinge comes first), `"Throw Hard, Hinge Harder"` → **power**. Under the old
  priority-order rule both of those went to the wrong picture.
- A name with **no** keyword falls to `default`. `"Nothing To Prove Today"` matches nothing,
  which is correct: there is a picture for exactly that.
- For a true full-body day use the literal phrase **`Full-Body`** / `Total Body`.
- ⚠️ The word boundaries on `rest`, `abs`, `arm` and `row` are load-bearing: without them
  *Restored*, *Absorb*, *Warm-up* and *Throw* match, and with earliest-wins a stray hit
  inside a longer word outranks the real keyword. `"The Hinge Restored"` was filing as
  a recovery day because of exactly this.

(Source of truth: `DAY_IMAGE_RULES` + `dayImageCategory()` in `program.html`. Keep this table in sync if those change.)

### `blocks[n]` — Training Section

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | ✅ | Section label — see standard names below |
| `family` | string | write it on every block | What the block is: `warm-up`, `cool-down`, `primary`, `power`, `accessory`, `core`, `care` (prehab: shoulder, forearm and wrist, calf and Achilles, groin and hamstring), `conditioning`, `recovery` (mobility, stretching, breathing) or `tests` (Amir, 2026-12-13). It decides the block's tray colour and whether it is a warm-up (`warm-up` and `cool-down` are: unnumbered rows, its circuits log nothing, its rows are not counted as sets). Without it the app guesses from the title, which misses free-named blocks (the Library's *Raise* was a warm-up it read as work). `scripts/check_program.py` fails an unknown value and warns when blocks carry none. The same value goes on the block's Farsi copy (a Library workout's `fa`). Nobody types it: `spec_to_workouts.py` writes it on every programme block it builds (a free-named section says `| family: <family>` on its SECTION line), `scripts/set_families.py <file>` fills a Library workout or an older programme, and pre-commit guard 14c (`check_library_family.py`) blocks a Library block without one. |
| `icon` | string | optional | Emoji icon |
| `exercises` | array | ✅ | Exercises within this block |
| `minutes` | number | optional | How long the block takes as a whole, 1 to 60 (course move step 3, STEP-03). On a warm-up block (its items log nothing) Guided draws ONE countdown above the list: a ring, the time left, *N minutes, in order*, one button (Start, Pause, Resume, Again). A title that says it (*Warm-up · 8 min*, *۸ دقیقه*) counts the same. No minutes written: no clock (Amir, 2026-12-03: "only when written"). |

**Standard section names (use these, in this order):**

| Order | Section | Holds | Icon |
|---|---|---|---|
| 1 | **Prime** *or* **Activation & Prep** | the whole warm-up (interchangeable, general) | 🔥 |
| 2 | *(free-named)* — **Power** / **Plyometrics** / **Speed** / **Med Ball** … | explosive / CNS work, while fresh — name by content, icon optional | ⚡ |
| 3 | **Primary** | the main lifts (the progression drivers) | 🎯 |
| 4 | **Accessory** | assistance / hypertrophy support | 💪 |
| 5 | **Core** | any core work — **including bracing / anti-movement & carries** | 🧱 |
| 6 | *(free-named)* — **Conditioning** / **Finisher** … | energy-systems work — name by content, **always last** | 🫀 |

Each section also carries its `family` (the table above): Prime and Activation & Prep `warm-up`, a power section `power`, Primary `primary`, Accessory `accessory`, Core `core`, a conditioning section `conditioning`.

Only the sections a given day needs appear. Power and conditioning sections are free-named by their content (no fixed name/icon required); the others use the fixed names so the app's section headers read consistently across athletes.

---

### Exercise Types

#### `type: "simple"` — Plain row, no extras
Best for: warm-ups, cool-downs, single-item entries that don't need rest, weight, RPE, or notes.

```json
{
  "type": "simple",
  "name": "Bike",
  "exId": "bike",
  "rx": { "time": "5 min" }
}
```

No `cues` and no `videoUrl` on a card: the cues come from the exercise's Spine entry (found by
`exId`, see "`exId` and the Spine"), and so does the video.

#### `type: "circuit"` — Multiple sub-exercises as one checklist item
Best for: mobility circuits, activation circuits, conditioning circuits, combination drills.

```json
{
  "type": "circuit",
  "name": "Engine Room",
  "rx": { "rounds": 3, "rest": 90 },
  "items": [
    { "name": "Kettlebell Swing", "exId": "kettlebell-swing", "rx": { "reps": 12, "rpe": 7 } },
    { "name": "Battle Rope Waves", "exId": "battle-rope-waves", "rx": { "time": "30s", "rpe": 8 } }
  ]
}
```

Every circuit gets, automatically:
- A **Rest** button at the bottom (rests once, after the whole round of sub-items is done — `rx.rest`, else the block's `rest`). None written: a working circuit's button says **Rest timer** and opens at 1 minute; a warm-up circuit has no rest button (WK-05).
- In a working block, a weight field on each item and **one RPE per round**. A circuit in a prep block logs nothing (see "Circuit logging") and shows as a **list**: one line per item (letter, name, dose, ▶), its cues folded under a chevron (WK-05).
- A free-form **Note** row where the client can log weights, equipment, and how it felt (e.g. *"KB 16, slam 6, box 50, third round felt heavy"*).

**A lifting day's prep is a circuit** (SES-6, 2026-10-11): the `Activation & Prep` block holds the machine raise as a
`simple` line and ONE prep circuit of two rounds, with its own rest (CHP-7, 30 s is enough). The movements are the
circuit's `items`, never separate `simple` cards with `sets`:

```json
{ "title": "Activation & Prep", "exercises": [
  { "type": "simple", "name": "Stationary Bike", "exId": "stationary-bike", "rx": { "time": "5 min" } },
  { "type": "circuit", "name": "Lower Primer", "rx": { "rounds": 2, "rest": 30 },
    "items": [ { "name": "Banded Glute Bridge", "exId": "banded-glute-bridge", "rx": { "reps": 15 } },
               { "name": "Squat", "exId": "squat", "rx": { "reps": 10 } } ] } ] }
```

##### Circuit logging (`warmup`, and optional `logWeight` / `logRPE`)

**THE BLOCK DECIDES THE DEFAULT** (changed 2026-09-15).

- A circuit inside a **prep / activation block** logs **nothing** — no weight, no RPE. The pre-session readiness check already captures how the athlete feels.
- A circuit inside any **working block** (Primary, Accessory, Core, Power, Conditioning…) logs a small inline **weight field on each exercise** (one per item, folded into the round row) **plus one RPE per round**. This covers supersets, complexes *and* conditioning circuits.

A block counts as prep when its **title** contains `warm`, `mobility`, `activation`, `cool`, `prime` or `prep` — so `Prime`, `Activation & Prep`, `Warm-Up`, `Dynamic Mobility` and `Shoulder Prep` are all prep. Note `Primary` does **not** contain `prime`. This is `isPrepBlockTitle()` in `program.html`; it reads the **title only, with no positional fallback** — an unrecognised title is not prep, which fails safe toward logging.

| Flag | Default | Effect |
|---|---|---|
| `warmup` | `false` | `true` → logs **nothing**, from any block. Kept for back-compat; in a prep block it is now redundant. |
| `logWeight` | block-dependent | Override in **both** directions — `true` shows the weight field even in a prep block (a genuinely loaded primer), `false` hides it in a working block. |
| `logRPE` | block-dependent | Same, for the per-round RPE rows. |

- **Superset / conditioning / complex in a working block** → no flags needed. Syncs to the coach as two lines — `Incline Dumbbell Press 30 · Chest-Supported Dumbbell Row 25` then `RPE: R1 8 · R2 8 · R3 9`.
- **Warm-up / prep** → no flags needed either; the block already silences it.
- **A loaded primer in a prep block** (e.g. `Loaded Leg Primer` = Leg Press + Cable Pull Through at RPE 6) → `"logWeight": true`, so the athlete's working weight is remembered without asking for an RPE the prescription already fixes.

> ⚠️ **Why the default flipped.** It used to be "everything logs unless the JSON says `warmup: true`", so a prep circuit that simply forgot the flag asked athletes for kilograms and an RPE on a mobility drill — live on 13 circuits across 4 athletes, the demo file included. Opting out had to be remembered every single time; opting in only has to be remembered for the rare loaded primer, which is the case someone notices.
>
> ⚠️ **Do not implement prep-ness with `blockCategory()`.** That function falls back to cycling classes by block *index* for titles it doesn't know, so `Core` at index 3 returns `block-warmup` by arithmetic coincidence and every Core circuit silently stops logging. `scripts/check_circuit_logging.py` guards this and runs from `.githooks/pre-commit`.

##### Common mistake — a superset is NOT a chip

**Do not** author a superset as two `"standard"` exercises each carrying a `{"label":
"superset", "style": "dark"}` chip. That looks plausible (it *does* mark them as related)
but it's wrong: each `"standard"` exercise still gets its **own independent rest timer**, so
instead of alternating A→B→shared rest, the athlete does all of A's sets (resting between
each), THEN starts B — the opposite of a superset, and there's no card grouping to show the
pairing at all. The correct shape is ONE `"circuit"` entry per pair:

```json
{
  "type": "circuit",
  "name": "Push-Pull Superset",
  "rx": { "rounds": 4, "rest": 90 },
  "items": [
    { "name": "Dumbbell Bench Press", "exId": "dumbbell-bench-press", "rx": { "reps": 10, "rpe": 8 } },
    { "name": "Chest-Supported Dumbbell Row", "exId": "chest-supported-dumbbell-row", "rx": { "reps": 12, "rpe": 8 } }
  ]
}
```

Name the circuit descriptively so the name itself communicates the pairing (`"Push-Pull
Superset"`, `"Arm Superset"`, `"Delt Superset"`) — never a generic `"Superset A/B"`. A circuit
item draws its dose and its RPE only (`itemDose()` in `program.html`): a tempo on an item is not
shown.

#### `type: "standard"` — Loaded exercise with rest, weight, RPE
Best for: all loaded exercises (strength, plyos, accessories) — and any single-exercise row that should be logged.

```json
{
  "type": "standard",
  "name": "Barbell Back Squat",
  "exId": "barbell-back-squat",
  "rx": { "sets": 4, "reps": 6, "rpe": 7, "tempo": "3-1-1-0", "rest": 180 }
}
```

Every `standard` exercise gets, automatically: rest timer + weight log + RPE selector + personal note.

⚠ **`rest` is no longer defaulted.** It used to fall back to 120s whenever it was
missing, which meant every card in the demo claimed "REST 2m" while every rest in it was
actually unset — a calf raise and a back squat shown as identical, and a Pallof press told
to sit for two minutes. Omit `rest` and the card shows no rest cell; the timer button is
still there, labelled *Rest timer*, opening at a neutral 2 minutes. Common values when you
do prescribe it: `60`, `90`, `120`, `180`, `240`.

(`restSec` at the top level of an exercise is the old spelling and is still read. New
programmes write `rx.rest`; saving from coach.html moves it across.)

### `test` — Mark a lift for a periodic rep-max retest (optional, `standard` only)

Flags an exercise as one of the athlete's **key lifts**: the Personal Records screen then
tracks how long it has been since a number was put on the record, and nudges for a retest in
the closing week of the cycle.

```json
{
  "type": "standard",
  "name": "Barbell Back Squat",
  "test": "5RM",
  "rx": { ... }
}
```

Accepted values: `"5RM"` (or any `"<n>RM"` up to 10 reps), or `true` for the 5RM default.
Anything else is ignored entirely and the lift is simply not flagged — this field decides
what nags an athlete, so an unrecognised value must stay silent rather than guess a protocol
nobody asked for.

**Flag only the two or three lifts a cycle is actually about.** The nudge earns attention by
being rare: an athlete asked to retest six things at the end of a block retests none of them.
A flagged lift appears in the retest strip only when all three of these hold — the cycle is
in its closing week (or past its `endDate`), the lift has gone **28 days or more** without an
entry, and the exercise is in the current cycle. A cycle with no `endDate` cannot place the
window, so the 28-day floor decides on its own.

The flag changes nothing about how the lift is programmed or scored — it is purely which
lifts the Records screen chases. Athletes can log a max for **any** `standard` exercise with
a rep count, flagged or not, from Personal Records → **+ Log a max**.

### `videoUrl` — Optional Exercise Video

Any exercise can carry a `videoUrl`, and it wins. **Normally leave it out:** the app plays the
exercise's Spine entry's `video` (`getVideoUrl()` → `spineFor()`: the `exId`, then the name through
four matching tiers). A play button shows only when one of the two gives a URL. Videos are added
on the entry in coach.html → Exercises; `exercise_library.json` and its Notion sync were retired on
2026-09-26.

### `note` — Exercise coach's note (optional, any exercise type)

What only THIS athlete needs about this exercise, attached to it:

```json
{
  "type": "standard",
  "name": "Machine Hack Squat",
  "note": "Last cycle 35 kg for 12 at RPE 8. Start at 37.5 kg and let the first set's RPE decide.",
  "rx": { ... }
}
```

Renders as a clay dot after the name on the closed card, and as a clay callout at the top of the open
card, cut to two lines with More › (works on `standard`, `simple`, and `circuit`). **Plain text, no HTML**:
`program.html` renders it escaped, not as innerHTML, so any markup would show as literal characters.

**What it holds (COM-14, 2026-10-11): one to three short sentences about this athlete, the point first**,
because only about 75 characters show before More ›. Most useful first: their starting weight from their own
logs, framed by the RPE (or how to find it when there are no logs); their limit (a range, a pain stop, a side;
a limit that changes one of the entry's steps says so: *"Stop at the box, not the floor."*); their kit or
place; their checked fallback (SEL-20); an ask (*"Film set 2 and send it"*) or a fault seen on their own film.
A few words of reason only when the exercise has no Because. **Never** when to add weight (PRG-3), general
how-to (that is the entry's steps), a general cue, the tempo, sets or reps, or the grip (that is the pill).
`check_program.py` warns past three sentences or 300 characters, and on a note that repeats its own pill or its entry's steps or cues (CUE-7). A Because (`why`) never retells the entry's purpose or On court line, which the ⓘ shows right under it (the check warns).

**Placement rule (COM-6):** anything about ONE exercise for this athlete belongs here, so they see it exactly
where it applies. Program-wide guidance belongs in the `notes` cards instead. This is also the only
athlete-facing place a weight number may appear (as a suggestion based on their logs: `rx` never carries a
weight, PRG-2).

**Authorship split (pipeline convention):** /program-design only flags *which* exercise needs one and *why*, in one short coaching-domain line (a `note_flag`, not athlete-facing prose) — it doesn't draft the sentence. /program-engage writes the actual copy from that flag plus the full athlete picture. /program-assemble places the finished text on the exercise. This keeps wording/formatting decisions out of the programming pass, same as `intent` and `focusTag` (PRC-22).

### `rx` — the prescription (2026-09-20)

**A prescription is DATA, not display strings.** Before this, sets/reps/RPE/tempo/rest
were free-text labels in `chips[]` that `program.html` pattern-matched back into numbers
at render time. That is why the notation drifted (277 distinct chip labels across 34
programmes for six real fields), why every exercise was forced into the same five-cell
grid, and why a 5-minute row on the bike showed its minutes in a cell labelled **REPS**.

```json
{ "type": "standard", "name": "Barbell Back Squat",
  "rx": { "sets": 4, "reps": 6, "rpe": 7, "tempo": "3-1-1-0", "rest": 120 } }
```

**The only rule: write what you prescribed, omit what you did not.** An absent field is
not a blank to fill — it is the statement *this was not prescribed*, and the app draws no
cell for it. There is no placeholder, no default, and nothing to remember about formatting.

| Key | Type | Notes |
|---|---|---|
| `sets` | number | Omit on a single-effort or prep item. Drives how many rows the set log renders. |
| `reps` | number | **One number, never a range** (Amir, 2026-09-24: *"I don't prescribe rep ranges"*). The set log pre-fills this number and a tick means "done as written", so a range would leave the app guessing what was done. A design that thinks in a zone ships the one number meant. `auditRx()` flags a range as `rep-range`. |
| `time` | `"30s"` · `"5 min"` · `"1:30"` | Holds, carries, bike/row/run durations. |
| `distance` | `"20m"` · `"400m"` | Sprints, carries, shuttles. |
| `work` | `"40s on / 20s off"` | Intervals, where the dose is a pattern rather than a count. |
| `side` | `true` · `"leg"` · `"arm"` | The dose is **per side**. The cell's label becomes `REPS / SIDE`; `"leg"` and `"arm"` say *each leg* / *each arm* (هر پا / هر دست) instead of *each side* (course move step 3, SESS-05). The parsed dose keeps `side: true` and adds `per` (`side`, `leg` or `arm`). |
| `rpe` | number or `"6-7"` | **Omit on warm-up and prep** — an RPE on a mobility drill is noise. Floor is 6 (the selector runs 6–10). |
| `tempo` | `"3-1-1-0"` or `"iso"` | Eccentric–Pause–Concentric–Reset. Omit on ballistic work and carries. **The athlete never sees this notation** — see below. |
| `rest` | seconds | **Written on every `standard` exercise and every `circuit`, chosen for that exercise, 30 s at the least** (CHP-7). The app never invents one: a card with none draws no rest, and its timer button just opens at a neutral default. A `simple` line (bike, walk) has none, nor has a card that is one continuous effort with no sets. |
| `rounds` | number | Circuits only. |
| `roundName` | `"game"` · `"rally"` · `"point"` · `"lap"` | Circuits only (course move step 3, SESS-09). The name replaces *round* everywhere the circuit says it: *4 games · rest 90 s between games*, the ticks (*Game 1*), the effort rows, Guided's pill. In Farsi گیم, رالی, امتیاز, دور. Anything else fails the checker. |
| `label` | one word | Rare override for the dose cell, e.g. `"Hold"` instead of `TIME`. |

**Exactly one of `reps` / `time` / `distance` / `work`.** Setting a second is a lint error
(`two-doses`), and only the first in that order would render.

#### `alt` — a choice of lift (2026-12-03, course move step 3, SESS-08; optional, `standard` only)

`"alt": { "name": "Goblet Squat", "exId": "goblet-squat" }` on an exercise: the lift the athlete may do instead, same sets and dose. The closed card
says *or Goblet Squat* under its numbers; the open card starts with a two-way switch (the written lift first). The pick is the athlete's, per card
(`<id>_altpick`, synced), and a picked card IS the other lift from the first draw: its name, `exId`, set log, last time, records and the Spine's steps.
Once a set is logged the switch is gone (*Logged as X*). coach.html matches a session logged under the `alt` to the written row (*Goblet Squat (for
Barbell Back Squat)*). The `alt`'s name must be a Spine entry's exact name like any card's, with its `exId` (NAM-9, CUE-7); the checker fails an `alt`
with no name or on a circuit.

#### `guideTest` — the test's guide from a card (2026-12-04, course move step 5b, SESS-07; optional, `standard` only, course edition only)

`"guideTest": "<testId>"` on an exercise: an opened card shows one quiet link, *How this test works*, that opens that test's guide (`tests.list[].id`). A card flagged `"test": "5RM"` (the rep-max retest)
with no `guideTest` links to the test with the id `strength-check` when the programme has one. A card with a `testId` already opens its guide from the ⓘ and shows no link. A programme without a `start.safety`
(not the course edition) draws no link.

#### `<id>_height` — the athlete's height (2026-12-04, course move step 5b, TEST-08; course edition, under 18)

The athlete's own synced key: `[ { "at": "YYYY-MM-DD", "cm": 172.3, "measures": [172.3, 172.5, 172.1], "t": 1764806400000 } ]`, one entry a day (a second save the same day replaces it), `cm` the mean of two or
three measures to one decimal. Only an under-18 account in the course edition has the row (`version: "u16"`, or `athlete.age` under 18): beside Body weight on Progress, monthly, in the morning, never scored.
Since 2026-12-12 Getting started's *Add your weight and height* writes it for any new athlete too: one entry whose `measures` is the one number typed (or the form's, on the form's date; `athlete.formBody`). coach.html shows the newest as a chip by Body weight.
The sync merge unions the days of both phones and the newer `t` wins a clash. My results shows the latest.

#### `rx.weeks` — what changes from week to week (2026-12-03, course move step 2; optional)

A prescription may say how it changes through the cycle. `weeks` sits inside `rx`, keyed by week number (a string, `"1"` is the cycle's
first week), each value holding **only the rx fields that change** that week. **Week N = the base `rx` + `weeks[N]` if there is one, else the
base `rx`.** Weeks are not cumulative: each one states its whole change against the base. It works on an exercise, on a circuit item and on a
circuit's own `rx` (its `rounds` and `rest`).

```json
{ "type": "standard", "name": "Barbell Back Squat", "exId": "barbell-back-squat",
  "rx": { "sets": 4, "reps": 8, "rpe": 6, "tempo": "3-1-1-0", "rest": 150,
          "weeks": { "2": { "rpe": 7 }, "3": { "reps": 6, "rpe": 8 }, "4": { "sets": 1, "reps": "RM", "rpe": 10 } } } }
```

Allowed in a week: `sets reps time distance work side rpe tempo rest rounds label`, nothing else (not `weeks`, not `name`). The checker holds every
week's merged rx to every rule a base rx passes (one dose, no range, RPE 6 and up, four sets at most, and so on), and `scripts/check_rx.js`
audits each week of a library card too. A programme with no `rx.weeks` anywhere is read exactly as before: nothing below applies to it.

##### `day.weeks` — a day that exists only in some weeks, and shared ids

`workouts.days[n].weeks` = `[1, 2, 3]` (a list of distinct week numbers, 1 to the cycle's week count) means **this day exists only in those weeks**;
without it a day is in every week. **Days may share one `id` when their `weeks` do not overlap**: a variant of the same slot (Court B in weeks 1 to 3,
the test day under the same id in week 4). In any one week each id is there once, and the set of ids stays the same in every week, so the session
history `(athlete_id, day, completed_on)`, the career facts, the phone's finish stamps, the outbox and the server's `planDayIds()` /
`career_weeks()` plan all keep working. The checker fails: a shared id where any copy has no `weeks`; two copies in one week; copies that
disagree on `optional`; a week with no copy of a plan day; a week with no plan day at all.

##### `cycles[n].days` — a cycle's own days (read only by the week sheet)

A cycle may carry its own `days` (the Farsi course keeps every block this way). **The CURRENT cycle's days stay in `workouts.days`**, which is what the
server reads; `cycles[n].days` is read only by the week sheet, to show past and future blocks (`weekPlanOf(cycleIndex, wk)` in program.html returns the
resolved days of any cycle and week). The checker holds it to the same day rules and the same rx rules, per week.

##### How the apps read it

program.html makes `DATA` the plan of THIS week before anything reads it (`resolveWeek()`, called from `adoptPlan()`, the one door every loaded programme goes
through: the server, the phone's copy, the demo and the coach's preview); `DATA_SRC` keeps the programme whole. A programme with none of these fields is the
same object, not a copy. When the week turns while the app is open and no session is under way, it opens again on the new week. coach.html
(`resolveWeekC()`, `planDayOnC()`) judges a session against the plan of the week it was trained in; its programme editor keeps editing the base `rx` and never drops
`weeks`. The three copies (`resolveWeek` / `resolveWeekC` / the checker's `resolve_week`) are held together by `scripts/check_twins.js` section 13.

#### The other four fields — four meanings, four looks

The green pill used to stand for 121 different kinds of thing: a tempo said in words, a
piece of equipment, an intent cue, and occasionally a real dose. Each now has its own home.

| Field | What it is | How it draws |
|---|---|---|
| `rx` | the numbers | one line of numbers under the name, `4 × 6 · RPE 7 · 3-1-1 · 2:30` (the stats grid until 2026-09-27, Fresh Eyes CARD-02) |
| `setup` | equipment / position / conditions — `"45° bench"`, `"In 4 · out 8"`. **Not used any more** (no floating text, Amir 2026-09-25: the detail goes in the `note`). Programmes, the library files and the coach editor carry none; the app still draws one if an old file has it | quiet grey line under the name |
| `intent` | **the ONE pill:** one or two values from **the closed list below** (CHP-2), never two from one group, joined in the one string with ` · `: `"neutral grip · max intent"`. The one thing this athlete changes or adds, every rep | the green pill (the only pill), the same pill Amir's older cards draw for a grip chip |
| `note` | **the Coach's Note:** one to three short sentences about this athlete only, the point first (COM-14; see `note` above). Anything about THIS athlete that used to be a custom cue goes here (2026-09-24) | a clay dot after the name on the closed card; open, a clay callout cut to two lines with More › |
| `cues` | **Do not write (2026-09-24).** Every card, circuit items included, shows its approved Spine entry's cues. Since 2026-10-11 the entry's cues win on every card (CUE-7): a legacy card's own `cues` stay in the programme and show only when no approved entry with cues resolves | the cues list |
| `exId` | the exercise's id in the Spine (`public.exercises`), e.g. `"trap-bar-deadlift"` | nothing directly: it ties the card to its entry |
| `why` | **Because:** why THIS athlete has this exercise — `{ "src", "part"?, "text" }` | a clay ⓘ (a dot on its corner until 2026-09-27); the reason opens the About sheet, and the cycle's Why page lists them all |

**A grip is a chip, never free text** (Amir, 2026-09-25: *"grips should be a chip on the card not a
free text"*). The rx redesign of 2026-09-20 had moved `neutral grip` into the grey `setup` line,
against his 2026-06-15 rule that a grip is a chip; the first programme written that way came back
with *"you changed how my file look like"*. `intent` draws the same deep-green pill his older cards
draw for a grip chip, so the grip goes there. The pill is the athlete's: a grip never goes on a
library entry as a pill. The entry's steps may name the default grip in plain words (*"palms facing
you"*), so an athlete with no video and no pill still knows how to hold the weight, and a grip pill on
the card overrides it (NAM-5, 2026-10-11). And there is **no floating text** on a programme card
(*"i dont like floating text"*): anything else for this athlete goes in the `note`.
`scripts/check_program.py` fails any `setup`.
`toRx()` (the coach editor's first save of an old card) keeps every leftover chip in the pill; until
2026-09-25 it moved them to `setup`, and the editor's empty Setup box then deleted them.

#### `intent`: the pill list (CHP-2, 2026-10-11)

**This is the list's one home**; `scripts/check_program.py` (`PILLS`) and `assets/js/chips.js` (between
`// PILLS:BEGIN` and `// PILLS:END`) hold copies, and `scripts/check_parity.py` fails when any of the three
differ. The pill is the only words on the closed card, so it carries the one thing this athlete does
differently from the entry's normal way, every rep. Before this list it had no fixed words: 116 labels on
280 uses, *stick the landing* spelled six ways, and 44% of pills saying the tempo in words (Amir,
2026-10-11: *"all recommended, go ahead"*).

- **At most two values, never two from the same group**, lower case, joined with ` · ` in the one `intent`
  string, so the app needs no change.
- **A new value joins only on Amir's word**, like a new quality (CUE-3).
- **Never a pill:** the tempo or seconds (`3s eccentric` belongs in `rx.tempo`, CHP-6), a number or dose
  (`8 Rounds`), a muscle or category (`glute focus`, `court transfer`), a cue (`ribs down`), a pairing
  (`superset`: a pair is one circuit, SES-12), or the grip the entry's steps already state. A pill that only
  repeats the steps adds nothing (the Broad Jump's steps hold the landing, so `stick the landing` on it says
  it twice).

| Group | Values | When |
|---|---|---|
| hands | `neutral grip` · `wide grip` · `overhand grip` · `underhand grip` · `straps` | how this athlete holds it, when it differs from the grip the steps state |
| lead | `left side first` · `right side first` · `alternate sides` | which side starts, or swapping every rep |
| intent | `max intent` · `max speed` · `90% speed` · `drive up fast` · `stick the landing` · `fast contact` | the effort of every rep |
| hold | `hold at the top` · `mid-range hold` · `hold at 90°` | only with `rx.tempo: "iso"`: where the hold is (NAM-7) |
| brakes | `stop in two steps` · `stick the outside leg` | how a braking drill stops |
| pace | `easy pace` | only on an item with no `rx.rpe` (a warm-up ride or jog) |

**Old spellings** (matched in any case, spaces trimmed) and the value each one became. The checker fails an
old spelling and names its value. A live card keeps its old spelling until someone next edits it, and
that edit writes the list value.

| Old spelling | Write |
|---|---|
| `right leg first` · `right hand first` | `right side first` |
| `left leads` · `left leg first` · `left hand first` | `left side first` |
| `fast turnover` · `minimal ground time` | `fast contact` |
| `max power` · `all out` | `max intent` |
| `double overhand grip` · `double overhand` | `overhand grip` |
| `stick landing` · `stick landing 2s` · `stick 2s` · `stick 2 seconds` | `stick the landing` |
| `fast off the floor` | `drive up fast` |
| `talk test` · `conversational pace` · `conversational the whole way` · `easy, keep moving` | `easy pace` |
| `stop on the outside leg` | `stick the outside leg` |
| `build to 90%` | `90% speed` |
| `hold at top` | `hold at the top` |

#### `why` — Because (2026-09-24)

```json
"why": { "src": "body", "part": "knee", "text": "Stepping back is kinder to your knee than a forward lunge." }
```

- **`src`** is where the decision came from: `goal` (intake, roadmap) · `body` (injury history,
  needs `part`: knee, back, shoulder…) · `test` (an assessment, a film, a Personal Record) ·
  `cycle` (kept, harder or replaced, with what moved) · `you` (their own feedback: a dislike, the
  gym's kit, a time limit) · `court` (their own game: a lefty, a serve-volleyer, padel at the net).
  The tags read *Your goal · Your knee · Your test · Last cycle · You said · Your game*.
- **`text`**: one sentence of up to 140 characters in Amir's voice. Name the body part, never the
  diagnosis. Say what happens next, never the failure. It is **personal or absent**: a reason
  that would be true for anyone is the Spine's `purpose`, not a `why`.
- **5–10 per cycle**, written fresh each cycle by `/program-design` (`why_flag`) →
  `/program-engage` (PART 3b) → `/program-assemble`. Never carried over from the last cycle.
  `Chips.auditWhy()` / `auditWhyProgram()` in `assets/js/chips.js` check all of this.
- Absent means no personal reason, and nothing shows. The ⓘ appears for a `why` even before
  the exercise's Spine entry is approved. The **Why your plan looks like this** button under
  the current cycle card appears when the programme has three or more.
- The coach-only Exercise Ledger in `coaching_logs` stays coach-only; `why` is written fresh
  for the athlete and is never a copy of a ledger row.

#### `exId` and the Spine (2026-09-24)

The Spine is one record per exercise Amir programmes (`supabase/stage31_spine.sql`): purpose,
pattern, the steps (How to do it), the cues, its regressions/progressions/alternatives (`easier`/`harder`/`alts`: an entry id, or the plain name of an exercise with no entry yet), the body parts it involves (`loads`, the course app's region ids) and its `impact` (none, running, plyometric, landing), the video, and since stage134 (2026-12-05, course move step 7) two course lines: **`noEquip`** (an array of Spine entry ids to do instead with no equipment, like `alts`; `get_exercises()` returns it, the About sheet's *No equipment? Do this instead* rows show the ones the Spine holds, and Library → Exercises counts an entry with a swap as *No equipment*) and **`teen`** (the under-16 line, English; `get_exercises_fa()` returns its Farsi, from the column `teen_fa`; shown on the About sheet only on an under-16 account). A
card resolves to its entry by **`exId` first, then its name** (the entry's `name`, through the same four
matching tiers Personal Records uses). `exId` is added beside the name by `/program-assemble` from
2026-09-24 on. **One name** (Amir, 2026-10-09): a card is named exactly as its entry and `aliases` is empty
on every entry. The column and coach.html's field stay for Amir's own use (*"for now, lets have a field for another
name"*); Claude never adds one. A different version is its own entry, and a name with no equipment word is the
bodyweight version (Box Step-Up vs Dumbbell Box Step-Up, NAM-2).

- **`steps` — How to do it** (`public.exercises.steps text[]`, stage64, 2026-10-11; CUE-6). The plain
  steps, written once for anyone, that let someone who has never seen the exercise do it safely with no
  video: 3 to 5 lines of one phase each (2 to 3 for a `mobility` or `conditioning` entry, up to 6 for a lift
  that comes off a rack or is kicked into place, so the bail fits), from the setup to a safe finish, in the
  "you" voice. The database holds 0 to 6, none empty, none over 140 characters (`spine_steps_ok()`); aim
  under about 90. They may name the default grip in plain words (a grip pill on the card overrides it,
  NAM-5), and never carry a dose, a side for one athlete, a time, a tempo, why the exercise is good, what to
  feel or another exercise's name. `get_exercises()` sends `steps` (`[]` when none) for approved entries
  only; `coach_save_spine()` writes it from coach.html's entry editor; a phone with an older `spinecache`
  reads a missing `steps` as `[]`. **Four layers, four jobs (CUE-7):** the steps say how, the cues the focus
  and the one fault, the card's pill what this athlete changes, the Coach's Note what only this athlete
  needs; `purpose` stays the one sentence of what it does for anyone, never an instruction.
  **Claude's draft for an approved entry** (steps, a cue or the purpose) is never written on the entry: it
  waits in `exercise_coach.suggested_changes` as `{field, old, new, why, from, at}` (stage43's shape, field
  `steps`, `cues` or `purpose`). coach.html pre-fills the editor's box with it when its `old` still equals
  the live value (otherwise it is stale and ignored), marked *Claude's draft · saved when you press Save*
  with a way to discard it; Amir's Save is the approval, and the save removes the items it applied or
  discarded in the same guarded call.
- **Cues are written once, on the entry, for everyone** (Amir, 2026-09-24). A programme writes no
  `cues`; each card and each circuit item shows its entry's. A card that still carries `cues`
  (every programme written before that date) keeps them in the programme, but since 2026-10-11 the
  approved entry's cues win and its own show only when no approved entry with cues resolves (Q9 A).
  The old lines that were about one athlete were moved into that exercise's `note` the same day (on a
  circuit item, the circuit's note). So the entry must be **approved** before a programme that uses it
  goes live, or the card shows no cues.
- The card gains one small **ⓘ** after the name when the entry is **approved**. It opens the
  About sheet (Changeover, 2026-10-12; `PROGRAM-APP.md` → *The About sheet is Changeover*): the Because, purpose and
  qualities, on court (tennis/padel only), the muscles (or body parts) lit and named, Regressions · Progressions ·
  Alternatives, where it sits in the programme, Your history. `impact` is not shown (it stays for the app's rules).
- Drafts are invisible to athletes: `get_exercises()` serves approved entries only, and never
  the coach half (`exercise_coach`: SFR rank, restriction flags, the muscle credits and cost tier).
- **Every change is kept** (stage49, 2026-10-10): `spine_versions` holds the row as it was before each change
  to `exercises`, `exercise_coach` or `qualities` (`tbl`, `row_id`, `op` update|delete, `data` = the whole row
  before, `changed` = `{ column: the value it became }` for an update, `saved_at`, `saved_by` = the signed-in
  email or `sql`, `was_updated_at`). A trigger writes it, from any writer; only the coach can read it; nothing
  is pruned. coach.html's History panel reads it. A SQL writer needs to do nothing: set `updated_at` and
  `updated_by` as before, and the trigger records the rest.
- **The editor's save is `coach_save_spine(id, entry, entry_snap, coach, coach_snap)`** (stage48): coach only,
  one transaction over `exercises` and `exercise_coach`, writing only the columns it is sent and refusing (and
  writing nothing) when a column it changes has moved since the page read it. Claude's SQL is not affected.

#### The TEMPO cell, and the digit that carries the instruction

The tempo keeps the notation coaches write — one cell, `TEMPO 3-1-1-0` — but the digits
that are actually the point are drawn in **clay**, bold, while the rest stay dark:

```
SETS 4  |  REPS 6  |  RPE 7/10  |  TEMPO 3-1-1-0
                                         ^ ^
                                         clay
```

`tempoDisplay()` decides which: **the slowest phase when it is 2s or more, plus any
non-zero pause** (a pause is never accidental — nobody writes one by default). So
`3-0-1-0` colours the 3, `2-1-1-0` colours the 2 and the 1, `2-0-2-0` colours both 2s, and
`1-0-1-0` — a tempo asking for nothing in particular — colours nothing. `"iso"` renders as
`Hold`. A tempo that will not parse prints escaped and uncoloured.

Four shapes were tried before this one, so **do not re-litigate it**: a plain cell (the
notation went undecoded, which is why 153 cards carried a hand-written `3s eccentric` pill
beside it), a grey line under the grid spelling it out (read as a footnote — Amir: *"it
doesnt capture the eye and it doesnt look professional"*), phase cells on a second row
(*"i dont like the new tempo"*), and now the notation back with its point coloured.

**The rule that survived all four: say it ONCE. Never restate the tempo in `intent`,
`setup` or a CUE.**
`"3s eccentric"` as a pill was the old duplicate on 153 cards; "three seconds down, one
second pause, drive up" as a cue is the same instruction again and costs one of only three
cues (39 of 506 live exercises with a tempo still do this). Spend the cue on what the
numbers cannot say.

### `block.rest` — one rest for a whole section (read, no longer written for athletes)

Since 2026-10-11 every card in a programme carries its own `rx.rest` (CHP-7: *"some main exercise and some
accessory exercises have rest time, some dont, it must be consistent"*), so the pipeline does not write
`block.rest`; `scripts/check_program.py` warns when it finds one beside the cards' own. The app still reads it,
and a Library session still uses it. A block can prescribe rest once for everything in it:

```json
{ "title": "Primary", "rest": 120, "exercises": [ ... ] }
```

It renders on the section header (`PRIMARY ——— Rest 2m`) and feeds every rest timer in the
block. An exercise's own `rx.rest` **overrides** it and draws its own REST cell; the block
rest deliberately draws **no** per-card cell, because eight cards each repeating "REST 2m"
is the same fact eight times. Use it whenever a section shares one rest, and put `rx.rest`
only on the exercises that genuinely differ.

A Library session reads it too (since 2026-10-01: `openWorkout()` in `program.html`, the same header and
the same timers as the training day). Write it only when every `standard` exercise and circuit in the
section has a rest of its own and one value is shared by most of them: a card with no rest would
inherit the block's, and a rest nobody prescribed is the thing `rx.rest` never invents.

### Circuits carry `rx` too

```json
{ "type": "circuit", "name": "Line Drill", "rx": { "rounds": 3, "rest": 60 },
  "items": [ { "name": "Lateral Line Hops", "rx": { "time": "15s" } },
             { "name": "Split Squat", "detail": "15 sec, switch legs each round" } ] }
```

`rx.rounds` is a **number** — it used to be the display string `"×2 Rounds"`, which is why the
cell read *Rounds: ×2 Rounds*. An item takes its own `rx` when the dose is a plain one, and
keeps free-text `detail` when the coach's wording carries more than a number (*"15 sec,
switch legs each round"*). Both render; `detail` is never rewritten into a tidier shape it
does not mean.

#### What the card does with it

Only prescribed facts get a cell, so the grid is 2–5 cells wide, never padded with dashes.
A **dose-only item** — no sets, no RPE, no tempo, no rest — skips the grid entirely and
renders as a name and a dose on one line. That is what a warm-up should look like.

```json
{ "type": "simple", "name": "Rowing", "rx": { "time": "5 min" } }
{ "type": "simple", "name": "Bird Dog", "rx": { "reps": 6, "side": true } }
{ "type": "standard", "name": "Suitcase Carry",
  "rx": { "sets": 3, "distance": "20m", "side": true, "rest": 90 } }
{ "type": "standard", "name": "Box Jump", "intent": "max intent",
  "rx": { "sets": 4, "reps": 4, "rest": 120 } }
{ "type": "standard", "name": "Copenhagen Plank",
  "rx": { "sets": 3, "time": "20s", "side": true, "label": "Hold" } }
```

An exercise with **no countable dose at all** ("Start the Run", "Empty Bar Warm-Up Sets")
carries **no `rx` key**; what to do goes in its Coach's Note (`note`), since a programme card has
no `setup` line and its cues come from the Spine. An empty `rx: {}` is a lint error.

#### Legacy `chips[]` — still read, never written

Every programme written before 2026-09-20 still carries `chips[]`. `rxOf()` parses those
on the fly and recovers what each number really was, so an unmigrated exercise renders
correctly and *better* than it used to (a duration finally reads as TIME, not REPS).
Nothing needs migrating by hand:

- the Train library (`workouts/*.json`) was converted in bulk by `scripts/migrate_rx.js`
- a live programme converts itself the next time it is saved from **coach.html → ✎** or
  written by `/program-assemble`

**Never author `chips[]` again, and never leave `chips` beside `rx`** (lint error
`chips-and-rx`) — two sources of truth is the bug this replaced.

#### Where the code lives

`rxOf()` / `repCount()` / `tempoDisplay()` exist **twice**: inline in `program.html` (the
offline PWA, deliberately self-contained) and in `assets/js/chips.js` (loaded by
`coach.html`). ⚠ **Change both.** `scripts/check_rx.js` runs fixtures through both copies
and fails on any difference; it is in `.githooks/pre-commit`. `assets/js/chips.js` also
owns the write side — `applyRx()`, `toRx()`, `auditRx()`.

### Coaching Cues

> **Since 2026-09-24 a programme writes no cues.** They come from the exercise's Spine entry (see
> "`exId` and the Spine"), and anything about one athlete goes in `note`. This section describes
> the shape, which the Spine entry, library workouts and legacy cards all use.

Every exercise (including circuit sub-items) can have optional cues:

```json
"cues": {
  "good": ["What to do (shown with ✅)"],
  "bad":  ["What to avoid (shown with ❌)"]
}
```

Both arrays are optional. If omitted or empty, no cues section appears.

**The three cues on a Spine entry, each with its own job (CUE-1, reworded 2026-10-11).** They finish the
entry's steps and never repeat them (CUE-7), so `good` has 2 and `bad` has 1:

- `good[0]`, **the key point**: one thing to hold in mind during the set, about ten words. The effect outside
  the body or an analogy, never setup and never a chain of orders joined by commas.
- `good[1]`, **a feel or a position check**, decided by the entry's FIRST quality so two writers agree: a feel
  in plain place words, starting "Feel", when it is `muscle`, `armour` or `movement`; a quick position check
  when it is `power`, `spring`, `speed`, `brakes`, `rotation`, `strength` or `engine`.
- `bad[0]`, **the avoid**: ONE fault, written fault first, then the fix. A stop rule is fine.

```json
"cues": {
  "good": ["Push the floor away with your whole foot", "Chest and hips rise together as you stand"],
  "bad":  ["Knees moving in toward each other. Keep them pointing where your toes point."]
}
```

No side, kit, tempo or dose in any of them, and no em-dash, semicolon or curly apostrophe.

---

### `programHistory` — Archived Programs

```json
"programHistory": [
  {
    "id": "prog1",
    "label": "Program 1",
    "subtitle": "Month One",
    "days": [
      {
        "label": "Day 1",
        "focus": "Lower Body Power",
        "exercises": [
          { "name": "Back Squat", "detail": "3×10" }
        ]
      }
    ]
  }
]
```

Archives are read-only summaries. Add a new object for each completed program block.

**Newest FIRST, and every entry has an `id`** (`"prog<N>"`, N = that cycle's number).
The past card opens `programHistory[0].id` and `renderArchive()` finds the entry by `id`, so an
entry added at the END opens the athlete's first cycle, and an entry without an `id` opens
nothing. Both shipped: on 2026-09-24 five athletes' "Done" cards were wrong (three stored
newest-last, two with no `id`) and were repaired in place.

#### How `programHistory` powers the home "past program" card

The home screen shows a tappable **past program card** for the cycle immediately
before the current one. Two independent pieces of the file feed it — both must be
present for the card to appear:

1. **The card's visible content** (badge, name, weeks, tagline, focuses) comes
   from **`cycles[currentCycleIndex - 1]`** — the previous cycle's summary. So the
   athlete must be past cycle 1 (`currentCycleIndex ≥ 1`).
2. **What opens when tapped** comes from **`programHistory[0]`** — the day-by-day
   exercise archive. So `programHistory` must have at least one entry.

If `currentCycleIndex ≥ 1` but `programHistory` is empty (or vice-versa), the past
card silently does **not** render. No fields beyond the normal `cycles[]` entry are
needed — the past card reuses the same fields every cycle card uses.

> **Keep them in sync:** the card's label comes from `cycles[idx-1].name` while the
> opened archive's title comes from `programHistory[0].subtitle`. These are separate
> values in the file — name them consistently (e.g. both "Foundation Forge") so the
> card and the archive it opens describe the same program.

---

### `notes` — Coaching Notes

Each card is `{ icon, title, body }`, plus an optional **`tags`** array (2026-09-26) that the app
never shows as words: (since 2026-12-14 also a cycle goal's `note` tag, `message.outcome_goals[k].note`, which must be on exactly one card) the obligation keys the card carries (`pain-ladder`, `film`, `weigh-in`,
`low-readiness`, …), so `scripts/check_program.py` can confirm every note the spec's `obligations:`
list requires is really there. coach.html doesn't edit notes cards, so the tags stay put.
**Two tags the app reads** (2026-12-07, trust fix 3): a card tagged `pain-ladder` or `modification-menu`
is the athlete's pain card. The day cover's *If something feels wrong* opens it (with the WhatsApp row
under it), and so does a door under the finish card's Pain chip (`painCards()`, `openPainCard()`). With
no such card, the cover row writes to Amir on WhatsApp as before.

Two more optional keys (2026-12-08, for the redesign; **`when`** is read since stage 3: the day's page brings a `first-day:<exercise>` card on the first day that holds that exercise, a `low-readiness` card on a lower day and a `pain` card when the check-in says pain, once each, as one small bubble under Start; the other moments are Home's and the finish screen's, built in their own stages): **`summary`** (+
`summary_fa`), one line of at most 12 words that the Coach tab's playbook shows under the title, and **`when`**, the
moment the app brings the card to the athlete on Home or the day, once: `start` · `first-day:tempo` ·
`first-day:<exId>` · `month-start` · `after-session` · `low-readiness` · `pain`. No `when` means the card lives only
in the playbook. A week's instruction is a `weekNotes` entry, never a card with a week. `/program-engage` writes both;
`scripts/check_program.py` warns on a `when` outside the list.

`card.body` renders as **HTML, not escaped plain text** — write it as 2–4 short `<p>`
paragraphs, and use a `<ul><li>` list for anything enumerable (rules, steps, a keep/cut/skip
breakdown). Use `<strong>` to bold the one phrase per paragraph that matters most; `<em>` for
light emphasis. This matches the "How the app works" guide cards' convention — don't write a
single unbroken paragraph, it renders as one dense block with no visual structure.

```json
"notes": {
  "greeting": "For You, John",
  "cards": [
    {
      "icon": "⏱",
      "title": "Understanding Tempo",
      "summary": "3-1-1 means three seconds down, one hold, one up.",
      "when": "first-day:tempo",
      "body": "<p>The numbers next to exercises...</p><p><strong>Example:</strong> 3-1-1-0 means 3s down, 1s pause, 1s up, 0s pause.</p>"
    }
  ]
}
```

---

### The check-in (`<athlete>_readiness_<day>` in the athlete's progress, and `session_history.readiness`)

Not part of a programme file: what the athlete says on the day's page before Start (`paintReadiness()`, redesign stage 3), stored as JSON.
`timestamp`, `sleep`, `energy`, `soreness` (1 to 5 each), `composite`, `skipped`, then what the check-in decided (`level`, `sore`, `drop`,
`score`, `base`, `asWritten`, REC-2) and `yday` (what the Court Log holds for the day before). Since stage 3 it also carries, once the
pain question is answered: **`pain`** (`true` | `false`: pain, not soreness), **`soreWhere`** (body areas, only when soreness is 1 or 2) and
**`painWhere`** (body areas, only when pain is true), each from `ankle & calf`, `knee`, `hip & groin`, `quad`, `hamstring`, `low back`,
`shoulder`, `elbow & wrist`. A row from before has none of the three and reads as it always did; Start without answering stores
`{ skipped: true }`. The emailed report adds one line, `Pain: yes (knee)`, after the answers and only when `pain` is true;
coach.html shows `pain` and the two lists as chips on the session, and still reads the report (`scripts/check_twins.js` §6).

## Common Workflows

### Adding a New Athlete

1. Copy any existing JSON file (e.g. `alex_rivera.json`)
2. Rename to `new_athlete.json`
3. Update `athlete`, `sport`, `cycles`, and `workouts`
4. Publish it into `public.programs` — `/program-assemble`'s publish step (`publish_cycle()` with `p_new_cycle => false`).
   `data/*.json` is gitignored and 404 on the live site; the row is what the app serves.
5. Give them a login — coach.html → Athletes → the athlete → **Create login**, then send the
   username and password. ⚠️ **Not** a `?client=` link: those are retired and refused.

No HTML editing required.

### Advancing to the Next Cycle

The coaching pipeline never does this by hand: `public.publish_cycle()` does steps 1 to 3 on the
server, building the archive entry from the live row (/program-assemble Step 7). What it does:

1. **Put the previous `workouts` content FIRST in `programHistory`, with an `id`** (`"prog<N>"`; the simplified `{id, label, subtitle, days:[{label, focus, exercises[{name, detail}]}]}` shape). This is what the new past program card opens — don't skip it, or the card won't appear. Newest first and an `id` on every entry: see *How `programHistory` powers the home "past program" card*.
2. **Replace `workouts.days`** with the new cycle's training days.
3. **Increment `currentCycleIndex` by 1.**
4. (Optional) Update `workouts.label`.

The home screen automatically re-derives the past / current / next cards from
`currentCycleIndex` and `programHistory`. Steps 1 and 3 together are exactly what
makes the past program card show up (see "How `programHistory` powers the home
'past program' card").

### Adding More Focuses to a Cycle

`focuses` is an array — add as many as you want:

```json
"focuses": [
  "Build foundational movement quality.",
  "Establish aerobic base.",
  "Improve sleep and recovery quality.",
  "Reinforce nutrition habits."
]
```

---

## Flexible Day Structure Examples

**Lifting-only day:**
```json
"blocks": [
  { "title": "Activation & Prep", "exercises": [...] },
  { "title": "Primary",   "exercises": [...] },
  { "title": "Accessory",  "exercises": [...] }
]
```

**Speed & conditioning day:**
```json
"blocks": [
  { "title": "Dynamic Warm-Up", "exercises": [...] },
  { "title": "Sprint Drills", "exercises": [...] },
  { "title": "Conditioning", "exercises": [...] },
  { "title": "Cool-Down", "exercises": [...] }
]
```

**Recovery session:**
```json
"blocks": [
  { "title": "Foam Rolling", "exercises": [...] },
  { "title": "Mobility Flow", "exercises": [...] },
  { "title": "Breathing", "exercises": [...] }
]
```

The system adapts to your programming — not the other way around.

---

## Phone copies kept for the course edition (course move step 8b)

Not programme fields and never synced: caches. **IndexedDB `aap-course`**, store `docs`, written only when the programme carries `start` (the course edition): `<athlete id>/lib/<key>` = `{ key, hash, item, cat: { id, title, banner, icon }, at }` (one Library article a `learn` lesson names, as `get_library()` sent it, with its `fa` copy; `hash` is a stamp of that text made on the phone) and `<athlete id>/meta` = `{ at, keys: [lesson keys kept], done: bool, persisted: bool }`. Deleted with the plan copy (`plancache`) on sign out or a refusal. The plan and the test guides are the plan copy; the pictures are sw.js's `art-aap-v1` cache. See `docs/ref/program-app/71-course-offline.md`.

## Programme texts in two languages

**`<key>_fa`** (2026-11-20, Amir: *"people with current cycle should have both languages"*). A text the athlete reads may
carry its Farsi beside its English: `note_fa`, `why.text_fa`, a week note's `text_fa` / `title_fa`, the cycle message's
`paragraphs_fa` / `outcomes_fa`, the teaser's `paragraphs_fa` / `subtitle_fa`, a cycle's `tagline_fa` / `focuses_fa` /
`weeks_fa`, a day's `completionTitle_fa` / `completionMessage_fa`, `notes.greeting_fa` and each card's
`title_fa` / `body_fa`. **A day's name (`focusTag`) and a cycle's `name` never have a twin** (Amir, 2026-11-22: they stay
English like exercise names); a `focusTag_fa` written before that day is never shown. A string twins a string, a list twins a list of the same length. On a Farsi phone program.html's
`faTwins()` puts each twin in its key's place before anything is drawn; an English phone reads `<key>`. Names, `exId`,
`rx`, ids and numbers never have a twin.
**Every cycle from 2026-11-20 on, for every athlete** (Amir: *"Yes, both always"*; COM-1): /program-engage writes both,
/program-assemble places both (`place_words.py`), `check_program.py` warns on a missing or odd twin, and coach.html's
exercise editor edits a note and its `note_fa` side by side. Already written before that day: the current cycles of the 13
Farsi athletes and the demo, converted by hand; nothing older.

## Library tab — Train section (on-demand workouts)

Separate from athlete programmes (`data/*.json`), the **Library tab → Train** section shows a
shared library of extra, on-demand sessions available to **every** user. These
live in their own `workouts/` folder so they never mix with athlete data.

**`fa` — the item in Farsi** (2026-11-20, Amir: *"the libraries and playbook should be available in farsi and everything
should be written in both languages"*). Every Library item, workout and article, carries its Farsi as `fa`: a FULL copy of
the item in which only the words an athlete reads differ (a workout's `intro`, `before`, `focusTag`, exercise `note`, circuit
item `note` / `detail`, `why.text`; an article's `title` and its blocks' words). Ids, titles of workouts, block titles,
exercise names, `exId` and `rx` stay exactly the English. program.html shows `fa` on a Farsi phone (`_loadLibManifests()`).
Checked by `scripts/i18n/check_library_fa.js` (pre-commit guard 30 for workout files); an article's comes from its
`.fa.json` when `scripts/publish_article_sql.py` publishes it.

### Folder layout

```
workouts/
  index.json                          ← the manifest (drives the Workouts tab)
  strength/full-body-power.json
  conditioning/engine-builder.json
  mobility/daily-flow.json
  …one JSON per workout, in its category folder
```

### `workouts/index.json` — the manifest

Lists the categories (with their banner image) and, per category, the workouts
to show as cards. (Since 2026-09 the live source of truth is the database — see *Adding a workout* below — and this
manifest is the offline fallback.) The manifest was the source of truth for the **card** (name,
duration, equipment) so the Train list renders instantly without opening every file.

```jsonc
{
  "categories": [
    {
      "id": "strength",
      "title": "Strength",                              // banner heading
      "banner": "assets/art/library/sessions-strength-v1.webp",   // 2:1 image (1600x800), IMAGES.md §0
      "workouts": [
        { "id": "full-body-power", "title": "Full-Body Power",
          "duration": "45 min", "equipment": "Barbell",
          "file": "workouts/strength/full-body-power.json" }
      ]
    }
  ]
}
```

- **Every category always renders** its banner (with a workout count). A category
  whose `workouts` array is **empty** shows a "your coach is adding…" note instead
  of cards — it is not hidden.
- Banner images are 2:1 (the banner box uses `aspect-ratio: 2/1`, so the whole
  photo shows on phones). Keep filenames lowercase (GitHub Pages is case-sensitive).

### A workout file

Same shape as an athlete training **day** (so the app can render it with the
existing exercise cards): `focusTag` + `blocks[].exercises[]`. Each file also
repeats its own `id` / `title` / `duration` / `equipment` (used when the workout
is opened). Supported per exercise: `rx` (the prescription — see "`rx` — the
prescription"), `exId`, `note`, and `videoUrl` (leave it out and the exercise's Spine entry's
video plays). **A Library card carries no cues of its own** (CUE-7): like a programme card, each
exercise shows its Spine entry's steps and cues (2026-09-24; steps 2026-10-11). The 42 older sessions'
own cues were dropped on 2026-10-11, in the files and in `public.library` (Amir: Q9 A); only the 12 cards
with no entry (breathing drills, warm-up sets, which stay out of the Spine) keep theirs.
RPE and tempo are usually omitted in the library, which costs nothing: the card
simply draws fewer cells. All 42 sessions were converted from `chips[]` to `rx` on
2026-09-20 by `scripts/migrate_rx.js`.

```jsonc
{
  "id": "full-body-power", "title": "Full-Body Power",
  "category": "strength", "duration": "45 min", "equipment": "Barbell",
  // Which habit "Mark as done" ticks in the app. REQUIRED — see below.
  "countsAs": "strength",
  // Its MET, from a named 2024 Adult Compendium entry: what its Move minutes are worked out from. REQUIRED — see below.
  "met": { "value": 5.0, "code": "02052", "entry": "Resistance (weight) training, squats, deadlift, slow or explosive effort", "source": "2024 Adult Compendium" },
  // 1-2 short paragraphs, about 100-150 words in all: why this session exists,
  // how it runs, what kit and timing it needs. Renders in the green header under
  // the duration line. REQUIRED — see "Where the coaching goes" below.
  "intro": ["…", "…"],
  // What to STOP for, as rows of { label, text }. Renders as an always-visible white
  // "Before you start" card above the intro. All 42 library sessions have one
  // (2026-09-20), so a new session should too. Absent or empty, the card stays hidden.
  "before": [ { "label": "Not today", "text": "…" }, { "label": "Stop now", "text": "…" } ],
  "focusTag": "Full-Body Strength",
  "blocks": [
    { "title": "Strength", "icon": "🎯", "exercises": [
      { "type": "standard", "name": "Barbell Back Squat", "exId": "barbell-back-squat",
        "rx": { "sets": 5, "reps": 5, "rest": 150 } }
    ] }
  ],
  // Stage 6 (Amir, 2026-12-08), what the redesigned Library draws:
  "level": "Hard",                       // Easy | Medium | Hard: the workout page's first icon row ("50 min · Hard"). Set once by Claude, for Amir to check.
  "format": "Straight sets",             // Straight sets | Circuit | Intervals | Flow | Steady: the fourth icon row
  "kit": ["Barbell", "Rack", "Dumbbells"], // every piece of kit the workout needs, in plain words: the third icon row (`equipment` stays the card's one short word)
  "reads": ["strength-for-tennis", "rpe-explained"], // article ids (the `id` of an article in articles/index.json), in the order they are shown
  "hidden": true                          // optional: kept out of the shelves, the counts and the search; a link that was shared still opens it (Front-Rack Rescue)
}
```

**`reads` goes both ways, and is stored once.** On a workout page it is "Read with it" (black rows, in this order) and on its
category page it feeds "Read about it" (the reads of every workout in it, once each). The reverse, an article's **"Train it"** (the
workout cards at its end), is looked up when the article is drawn: every workout whose `reads` names the article. An article file
carries no list of workouts, so the two can never disagree. Course lessons that twin an article use the article's link. An id the
library does not hold is skipped, never an error.

**`intro`**: the workout page shows `intro[0]` only, as ONE short paragraph in Amir's voice; later paragraphs are kept in the file and
are not drawn. `reads`, `hidden`, `level`, `format` and `kit` ride in `public.library` with the rest of the file; until the live rows carry them
(a data patch, not applied by the stage 6 build) the app draws nothing for a missing field.

### Opening a workout (the session view)

Tapping a card opens the workout in its own session screen, which reuses the
same exercise cards as the training screen (video, sets/reps, coaching cues,
rest timer). Per-exercise check-off is **local-only and resets daily**: ticks are
stored in the browser under `wkout_<id>` with the date they were made, survive a
same-day reload, and clear automatically on a new calendar day. A library workout
never writes set-logs, RPE or a cloud backup of its exercise ticks.

**The one thing that does reach the server is `Mark as done`** at the foot of the
screen. It writes a single row to `public.library_sessions` — athlete, workout,
date, and nothing else — which feeds the athlete's habits and the coach's report.
The button is hidden for a signed-out visitor, in demo mode, and in coach preview.
Its own done-state is stored under `wkdone_<id>` and resets daily the same way.

**The header, top to bottom:** shelf picture, title, `duration · equipment`, the **Before you start** card
(`renderBefore()`, hidden when `before` is absent or empty), then the collapsible **Why this session**
(`renderWhy()`). The toggle is remembered once for every workout in `localStorage.ws_why_off`, in three
states: `'1'` closed, `'0'` open, nothing stored = the default. The default is *open* when the intro is
100 words or fewer (`WS_WHY_LONG`) and *closed* when it is longer, **but only on a workout that has a `before`
card**: on an older session the red flags may still be written into the intro, so it keeps opening as it always did.

**A shared link (`?workout=<id>`) resolves through the database first**, exactly like the shelf's own
card (`openWorkoutDeepLink()`): `<id>`, `<category>/<id>` and the old `workouts/<category>/<id>.json` all
work, the header gets its shelf picture, and an edit made in the database shows on a link shared earlier.
The `workouts/*.json` files are read only if the database could not be reached at all, and an id the
database does not have does **not** fall back to a file, so unpublishing a session really unpublishes it.

#### Where the coaching goes — five places, five jobs

Amir's rule, 2026-09-12, after every AI-written session in the library broke it.
They carry different weight and **must not repeat each other** — the failure
he named was "you are coaching in the Coach's Note *and* in the cues, that's too
much." Since 2026-10-11 the Spine entry's steps carry the how-to (CUE-6, CUE-7).

| | What it is | Length |
|---|---|---|
| **`before`** | What to stop for: who should not do it today, red flags, spacing, first-time dose | rows of `{label, text}`, **about 50–210 words** in all |
| **`intro`** | Why this session exists, how it runs, what kit and timing | **1–2 paragraphs, about 100–150 words** |
| **`note`** | What this session changes about the exercise, for anyone doing it: a caveat, a regression, a timing rule. Never how-to (the steps) or a cue | **one sentence, for anyone**, and only where it earns its place |
| **`steps`** | How to do it, setup to a safe finish. **On the exercise's Spine entry, not written here** | **3–5 steps** (CUE-6) |
| **`cues`** | The key point, a feel or check, the one fault. **On the Spine entry, not written here** | **exactly 3** (CUE-1) — see below |

**`before` is the safety card, and it is why `intro` can stay short.** It is drawn as a white card
above the intro and **is never behind a toggle**. Measured 2026-09-20: the intro's *Why this session*
toggle is one preference shared by every workout, so an athlete who closed it once had every session's
"stop if…" wording hidden for good, and a 300-word intro put the first exercise about 1,200 px down a
phone. So anything that keeps someone safe goes in `before` (labels in use across the library:
*Not today · Stop and get it checked/looked at · Stop now · A day or two later · Past injury · Keep clear ·
First time · Who it's for · Check the space/setup/kit · While you train · Never roll · Lightheaded · Heat*),
and `intro` carries only the why and the how. Never put the same warning in both. The wording of the rows
every session shares is in the `/workout` skill, **Standard rows**: copy it, so one warning reads the same everywhere.

**The steps and the three cues live on the exercise's Spine entry** (CUE-6, CUE-1: the key point, a
feel or a position check, and the one fault, fault first; see *Coaching Cues*). Since 2026-09-24 they
are written once, for programmes and the library alike; a Library card writes none of its own.

**Most exercises need no `note` at all.** Neither workout Amir wrote himself uses
one. A Library note is **one sentence, for anyone doing this session**: only what the session
changes about the exercise — a regression ("start on your knees"), a timing rule ("leave this one
for an hour after you wake up"), a safety line. Never how-to (that is the entry's steps), never a
cue, and never *why the session is built this way*. That is what `intro` is for now.

#### `countsAs` — which habit a library workout ticks

| Value | Ticks in the app | For |
|---|---|---|
| `"strength"` | the **WORKOUT** habit | a real session: strength, conditioning, on-court speed (~25 min and up) |
| `"mobility"` | the **MOBILITY** habit | a mobility flow or a physical recovery session (~10–20 min) |
| `"breathe"` | the **BREATHE** habit | anything in the **Breath** category — breath work with easy movement |
| `"none"` | nothing | a **warm-up** — part of a session, not a session |

Every value here must exist in three places at once: this table, the whitelist in
`log_library_session()`, and `LIB_TICKABLE` in `habits.html` (deleted 2026-12-01; the habits now live in `program.html` / `assets/js/habits-core.js`). Add one to fewer than
all three and the server records a habit the client silently drops.

**Required.** The server whitelists the value and falls through to "counts for
nothing" on anything it does not recognise, so omitting it is safe but silent.
**Do not derive it from the category** — `on-court` holds both a speed session and
a warm-up, and `conditioning` holds both an engine session and a run warm-up.
When torn between `strength` and `mobility`, pick `mobility`: WORKOUT is 28.6% of
the day score. Full reasoning: `supabase/stage28_library_sessions.sql` (the old `HABITS.md` is deleted, 2026-12-01).

#### `met` — the session's MET, for Move minutes (stage129, 2026-11-24)

Amir: *"every session in the library needs to calculate this when uploading and add it"*. `{ value, code, entry, source }`: the
MET of the 2024 Adult Compendium entry closest to what the session **is**, averaged over its rests, with the entry's 5-digit code
and its words verbatim, and `source` = `"2024 Adult Compendium"`. The server reads `value` from the session's `public.library` row
(`move_lib_met()`); Move minutes = minutes x MET / 4 for minutes at 3 MET or more, so a value under 3 counts nothing (care,
mobility, recovery, breathing). **Required:** pre-commit guard 14b (`scripts/check_library_met.py`) blocks a file without it, and a
row published without it falls back to its shelf's default. **Do not derive it from the shelf**: `conditioning` holds a steady run
(12020, 7.5) and a run warm-up (12025, 4.8). The table of entries in use and how to choose: `docs/ref/move-credit.md`.

### Adding a workout

1. Create the workout JSON in `workouts/<category>/<id>.json` (with `title`,
   `duration`, `equipment`, `countsAs`, `met`, `focusTag`, `blocks`).
2. Add an entry to that category's `workouts` array in `index.json` with the
   **same** `title` / `duration` / `equipment` and the `file` path.
3. Commit + push. **That alone does not put it in the app.** The Library is served from Supabase
   (`public.library`, read through `get_library()`), and the JSON files and `index.json` are only the
   offline fallback plus what `?workout=<id>` deep links resolve through.
4. Publish it: **coach.html → Library → + Publish workout** (multi-select, upserts on `slug`), or an
   `insert … on conflict (slug)` into `public.library`. The row's slug is
   `workouts/<category>/<id>`, so a category move is a database write too.
5. Set `sort_order` if the shelf position matters — the picker leaves it NULL, which sorts last, then
   alphabetically by slug.
6. **Moving safety wording out of an intro and into `before` on a live session is a three-step rollout**, because an
   installed phone keeps the app shell it already has (`sw.js` is stale-while-revalidate, so every athlete's *first*
   open after a deploy still runs the old shell, and `CACHE` v10 is the first one that draws the card):
   (1) ship the app change; (2) **add** `before` to the rows and leave the intro alone: an old shell ignores
   `before` and shows the long intro exactly as it did, so this step is safe at once; (3) about a day later, **trim**
   the intro. Trim it early and a phone on the old shell shows neither the card nor the stop rules.

> **Keep them matching:** the name/duration/equipment exist in *both* the manifest
> (for the card) and the file (for the opened view). If you rename a workout, change
> it in both places or the card and the opened session will disagree.

---

---

## Library tab — Read section (articles / blog)

The Library's **Playbook** pane (a door until 2026-10-13; it was *Library → Read*) is a coach-published article library. Each article is a JSON file in `articles/<category>/`, published to the server's `library` table by the `/article` skill itself (`scripts/publish_article_sql.py`, run with `execute_sql`; Amir, 2026-11-19) or by hand from coach.html → Library → **+ Publish article**; the app reads the published rows through `get_library()`, and the files with `articles/index.json` are its offline fallback. Each article gets its own shareable URL: `program.html?article=<id>`.

**Website copies (2026-09-13):** every article is also a public page — `/en/articles/<id>.html`, and, from a reviewed translation `articles/<category>/<id>.fa.json`, `/fa/articles/<id>.html` — generated by `scripts/build_article_pages.py`. A `.fa.json` has `translationOf`, `lang`, `sourceHash`, `title`, `seoTitle`, `description` and block-for-block `blocks`, and **never** `id` or `category` (coach.html would publish it over the English). `date` in the English file must stay `"<Month> <YYYY>"`. Workflow: `.claude/skills/article/SKILL.md`.

### Folder layout

```
articles/
  index.json                               ← the manifest (the offline fallback, and ?article= links)
  for-coaches/pre-session-warm-up.json
  pre-competition/tennis-warm-up.json
  recovery/<slug>.json
  mental/<slug>.json
  …one JSON per article, in its category folder
```

### `articles/index.json` — the manifest

Lists the categories (with their icon and banner image) and, per category, the articles to show as cards. Since the Library moved to the database, the live Playbook's cards come from `get_library()`; this manifest is what the app falls back to without signal.

```jsonc
{
  "categories": [
    {
      "id": "for-coaches",
      "title": "For Coaches",
      "icon": "book",                              // key from window.__ICONS
      "banner": "assets/art/library/read-for-coaches-v1.webp",
      "articles": [
        {
          "id": "pre-session-warm-up",
          "title": "The Pre-Session Warm-Up",
          "category": "For Coaches",
          "readMins": 7,
          "file": "articles/for-coaches/pre-session-warm-up.json"
        }
      ]
    }
  ]
}
```

**Icon keys** (from `window.__ICONS` in `program.html`): `book`, `mindset`, `sleep`, `nutrition`, `bodycomp`, `tennis`, `strength`, `clipboard`, `note`, `schedule`, `progress`, `cardio`, `mobility`, `running` — and every other key in `__ICONS`. A category whose `articles` array is **empty** shows a "coach is adding…" note instead of cards.

**Current categories and their icons:**

| id | Title | Icon |
|---|---|---|
| `for-coaches` | For Coaches | `book` |
| `pre-competition` | Pre-Competition | `tennis` |
| `recovery` | Recovery | `sleep` |
| `mental` | Mental | `mindset` |
| `nutrition` | Nutrition | `nutrition` |
| `supplements` | Supplements | `bodycomp` |

### An article file

```jsonc
{
  "id": "pre-session-warm-up",
  "title": "The Pre-Session Warm-Up",
  "category": "For Coaches",
  "readMins": 7,
  "date": "June 2026",
  "added": "2026-06-12T09:30:00Z",
  "blocks": [
    { "type": "p", "text": "Opening paragraph..." },
    { "type": "h", "text": "Section heading" },
    { "type": "list", "items": ["Point one", "Point two"] },
    { "type": "ol", "items": ["Step one", "Step two"] },
    { "type": "warn", "label": "Careful", "text": "Stop if a joint hurts." },
    { "type": "callout", "label": "Rule", "text": "Callout body text." },
    { "type": "img", "src": "assets/img/example.webp", "caption": "Optional caption." },
    { "type": "workout", "file": "workouts/on-court/tennis-warm-up-routine.json",
      "label": "Tennis Warm-Up Routine", "meta": "12–15 min · Bodyweight · On-Court" }
  ]
}
```

`added` is the ISO UTC time the article was first published (`2026-11-24T11:55:09Z`). It is stamped **once**, when the article is created, and an edit never changes it (2026-11-24, Amir: the Playbook's "last blog added" showed the same article every time). The Playbook's cover is the article with the newest `added`, so an article without one can never be the cover; the articles written before this carry none on purpose, except the six of November 2026. The published copy (`public.library`) holds it in `data` and again in `data.fa`, like every other field. `date` stays the month label the web pages show.

### Article block types

| Type | Required fields | What it renders |
|---|---|---|
| `p` | `text` | Paragraph. The **first** `p` block in an article gets a large clay drop-cap on its first letter. |
| `h` | `text` | Section heading. Auto-numbered §01, §02… with a clay leading dash. |
| `list` | `items[]` | Bullet list with clay tennis-ball bullets. |
| `ol` | `items[]` | Numbered list (`<ol class="ar-ol">`): a ring and a number where `list` has a ball. Every item is escaped text (course move step 6, LEARN-02). |
| `warn` | `text` | A warning card (`.ar-warn`): a clay edge and a quiet clay tint, the label in clay ink and the words in ink. Optional `label` (default *Careful*). Escaped text, never markup (LEARN-02, LOOK-13). |
| `callout` | `label`, `text` | Tinted box with a small label badge at the top. Use for rules, key points, or step labels ("Step 1 — Raise"). |
| `img` | `src` | Full-width image. Optional `caption` (string) adds a captionline below. |
| `workout` | `file`, `label` | Tappable card that opens a workout from the Train library. Optional `meta` (string) shows duration/equipment under the label. |

### Article hero design

The first block never appears in the hero — the hero is built from the article's top-level fields:
- **Kicker** — `category` value (e.g. "For Coaches"), shown above the title in clay
- **Title** — `title` value; the **last word** is automatically wrapped in a clay highlight
- **Meta line** — `readMins` + `date`

### Adding an article

Use the `/article` skill (`.claude/skills/article/SKILL.md`), which does the whole chain:
1. The article JSON in `articles/<category-id>/<slug>.json` (with `id`, `title`, `category`, `readMins`, `date`, `added`, `blocks`) and its entry in that category's `articles` array in `articles/index.json` (with `id`, `title`, `category`, `readMins`, `file`).
2. The Farsi translation, read and approved by Amir, then `scripts/build_article_pages.py` for the web pages.
3. Commit + push, then coach.html → Library → **+ Publish article**. The Playbook shows it once it is published.

**Deep-link:** `program.html?article=pre-session-warm-up` opens the article directly — usable as a shareable public URL. It opens the published row (`get_library()`), so an unpublished article's link opens nothing; the file is read only when the server cannot answer.

### Embedding a workout inside an article

Use a `workout` block with the path to the workout JSON:

```json
{
  "type": "workout",
  "file": "workouts/on-court/tennis-warm-up-routine.json",
  "label": "Tennis Warm-Up Routine",
  "meta": "12–15 min · Bodyweight · On-Court"
}
```

Tapping the card opens the full workout in the Train session view. The workout must already exist in `workouts/` and be registered in `workouts/index.json` (see the Train section above).

---

## Migration Notes (from the old schema)

The old `currentProgram` + `journey` structure has been replaced. The migration is automatic if you used the migration script; otherwise, the mapping is:

| Old field | New location |
|---|---|
| `coach.name` | Removed — coach is hardcoded in HTML |
| `currentProgram.cycleNumber` / `cycleName` / `cycleTagline` / `cycleWeeks` | `cycles[currentCycleIndex].num` / `name` / `tagline` / `weeks` |
| `currentProgram.primaryFocus` + `secondaryFocus` | `cycles[currentCycleIndex].focuses[]` |
| `currentProgram.whyThisMatters` + `whyThisMattersPart2` | `cycles[currentCycleIndex].message.paragraphs[]` |
| `currentProgram.outcomes` | `cycles[currentCycleIndex].message.outcomes[]` |
| `currentProgram.mentalCue` | Removed (no longer rendered) |
| `currentProgram.month` / `focus` | Removed (no longer rendered) |
| `currentProgram.nextCycleTeaser` | `cycles[currentCycleIndex + 1].teaser` |
| `currentProgram.eyebrow` | `workouts.label` |
| `currentProgram.days` | `workouts.days` |
| `journey.cycles[]` | `cycles[]` (statuses are now derived from `currentCycleIndex`) |
| `journey.totalCycles` | Removed (use `cycles.length`) |
