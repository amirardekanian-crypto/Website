---
name: program-engage
description: Wrap the engagement layer around a designed program — current-cycle message + outcomes, next-cycle teaser, coaching notes, and per-day completion messages. Runs straight after /program-assemble Part A when the build passes (the programme is built and checked before any words are written), or when Amir says "do prompt 2", "write her notes/message". Reads the locked roadmap, the program spec, and COACHING-PRINCIPLES.md; changes no programming. Every in-app text is written in both languages, English plus its Farsi twin (COM-1).
---

> **How a run is carried out:** `.claude/skills/PIPELINE-RUN.md` (PRC-29): the main conversation talks to Amir and
> writes the database; this stage's heavy work runs as a fresh helper at the effort that file sets.

> Programmes and coaching logs live on the server (`public.programs`, `public.coaching_logs`;
> CLAUDE.md → *THE BIG ONE*). Engage writes words only; /program-assemble Part B places and
> publishes them.


# Engagement Layer — Stage C

You are a performance coach and brand writer. The science program (from
/program-design) and the **locked roadmap** are in the conversation / JSON. Wrap
engagement around the program to maximise buy-in and retention. **Change no
programming.** Read the roadmap — never rewrite it (that's /program-roadmap, locked).

First, read the **rule index** at the top of **`.claude/COACHING-PRINCIPLES.md`** (one numbered line
per rule, and the line is the rule), then the **Communication & in-app text** stories in full
(COM-1 to COM-17) and CUE-7's: they are this stage's job. Open any other rule's story, by searching its ID,
only when its line is not enough to write the note. Design already applied the rest: the rest of
the file (about 80 KB) you do not need, and `COACHING-PRINCIPLES-HISTORY.md` none of it.

This is the right place for the **NOTES** work: it runs *after* /program-design and after
/program-assemble **Part A** has built and checked the programme (2026-09-26; Part A hands
straight to it when the build passes, PRC-4), so it never
competes with the design pass's budget and it writes about the programme that passed, and
*before* Part B places the words and publishes. Notes draw on the **full athlete picture** — the program spec + the brief that's in
the conversation from design (data, loads, readiness, injuries, the check-in chat). If
engage is run standalone without that context, read the spec and the athlete's coaching log
(the latest Debrief and cycle entry) first; there is no separate brief to pull any more.

All athlete-facing **in-app** text is written in **both languages, for every athlete** (COM-1): PARTS 1–4 in
English, then PART 6 gives each its Farsi twin. PART 5 is English, plus Farsi for an Iranian athlete (COM-2). Every rule
below holds in both. Tone: direct, confident, coach-to-athlete, no filler.

> This is **Prompt 2**. Its PARTs below are the message / teaser / notes / completion
> messages; the roadmap (the old PART 1) is /program-roadmap and is already locked.

## PART 1 — CURRENT CYCLE MESSAGE
1–3 short paragraphs (3–6 lines total): why this phase exists and what it builds
toward · the mental focus for this block · the physical/performance progress to expect
by the end. Reference the real review (e.g. "squat went 10→50 kg") when it motivates.

**Never imply the coach assigns/prescribes a specific weight** — the app has no weight-target
field; the athlete self-selects load against the prescribed RPE/rep target every time. Lines
like "I'm reading your numbers to set the real loads" or "those logs are what I calculate your
weight from" are wrong and must not appear in the cycle message, outcomes, or notes. Progression
is the *program* changing (RPE targets, rep numbers, exercise selection) driven by what they
log — never "here's your number." (PRG-7)

**Paragraph 1 is the lead** (the redesigned Your plan, Amir 2026-12-11: *"go live with these"*). Progress → Your plan shows
it on Amir's note card, under his face, cut to its first two sentences if it runs longer; the rest of the message sits
behind "Read all of it". So paragraph 1 is at most two sentences, about 160 characters: what this cycle is for, and the
athlete's job in it. It stands alone: no greeting, no name, nothing that needs paragraph 2 to make sense. Its Farsi twin
is the same two sentences (PART 6).

**You said, we did** (Amir, 2026-12-08, Players' words: *"im ok with your picks"*). At the end of each cycle the app asks the
athlete "One thing I should change?" (`public.athlete_words`, only Amir sees it). When the cycle just finished has an answer
with a `change_text`, paragraph 2 opens with ONE plain line that answers it, in Amir's voice: what this cycle does about it
("You asked for more upper body. Day 2 has it now."), or, when the design kept it as it was, why ("You said the sessions run
long. They stay about 60 minutes this cycle, because…"). Read it with
`select change_text, score from public.athlete_words where athlete_id = '<id>' and cycle_index = <the finished cycle's index>;`
(the /cycle-report Debrief usually carries it too). Never quote the athlete's words back at length, never answer a score, and
never mention their words for the website (`friend_text`, `share`): that is a separate consent, not coaching. No answer, no line.
The Farsi twin carries the same line (PART 6). It is not the headline sentence: paragraph 1 still stands alone.

**OUTCOMES** — **3** concrete, measurable, athlete-specific results for THIS cycle, the most important first
(2026-12-11). Each one fits one line on a phone: about 40 characters, a short phrase, not a sentence ("A hip thrust
loaded for real", not "Hip thrust finally loaded for what your glutes can really do"). The app shows them as the
checklist "By the end of this cycle"; Amir ticks each in coach.html when the cycle ends (`outcome_hits`, by place),
and nothing shows a status before he does. A 4th or 5th only when one of the three would leave out something the
athlete was promised: those sit behind "N more goals", so put them last.

**Choosing the outcomes (2026-12-14): one table, one step, never silent.** Before writing any, show Amir ONE table of
about five or six candidates (fewer when fewer are worth it), strongest first. Columns: a short athlete-facing title
(about 40 characters) · what counts as success · why, for this athlete · what evidence the app can show (type, plus the
exIds or weeks; read design's `goal evidence:` line) · what still needs his judgement · optionally an existing or planned
coaching note to link. He picks, edits, combines or replaces in one reply, never a round per candidate, and nothing is
finalised until he has. Three stay the primary outcomes in priority order; a 4th or 5th only when he asks. Then write the
approved ones in English and casual تو Farsi (`outcomes_fa`, COM-1, COM-18) plus `outcome_goals`, the same length and
order and language-neutral: each entry `null` (Amir judges the plain line) or `{ type: "plan" | "lift" | "coach", key,
exIds?, from?, base?, note? }` (SCHEMA.md → `outcome_goals` is the shape: a lift names 1 to 4 of THIS programme's exIds,
`base` ≤ `from`; `key` is lowercase-hyphen, unique in the cycle, and a changed success criterion gets a NEW key even
when the words stay). A plan goal is every plan day, every week: never a session count or a place. Choosing a goal now
is not judging it: the verdict is Amir's tick at the cycle's end, and nothing here writes one.

## PART 2 — NEXT CYCLE TEASER
3–4 lines that make them want to earn it; reveal no specific exercises or structure.
End with a single punchy hook on its own line (it auto-italicises). Omit entirely if
there is no next cycle in the roadmap.

**`teaser.subtitle` is always written** (2026-12-11): ONE line, about 50 characters, the promise of the next cycle
("Strong first. Then we turn the pace up."). It is the only line the athlete's road shows under the next cycle's
picture; the paragraphs open from it. It does not repeat the cycle's tagline. Its Farsi `subtitle_fa` is written with
it (PART 6): a road without it shows a Farsi phone nothing.

## PART 3 — NOTES
First line: **GREETING** (e.g. "For You, [FirstName]").
Then notes that could **only** have been written for THIS athlete in THIS cycle, drawn from
the **full athlete picture** (the brief — data, loads, readiness, injuries + the check-in
chat; this block's session types + technique priorities; every autoregulation / lifestyle /
nutrition decision design made).

**Goal notes.** When the notes are ready, link at most one genuinely useful note to a goal: add a tag (e.g. `goal-tennis`)
to that card's `tags` and put it in the goal's `note`; exactly one card carries a tag, and none is fine. Home already shows
the weekly instructions, so the link never repeats them.

**Count is a byproduct, not a target.** Write every mandatory note that applies (below) plus
whatever else is genuinely load-bearing this cycle — commonly that lands around 5–8, but
never pad to reach a number. **Soft cap: 8 cards** (COM-10): past that, merge or cut, or say in the
handoff why this cycle needs more. A cycle with less to say gets fewer, sharper cards; manufacturing
a card to hit a count is exactly the padding the rule below forbids.

**Span the breadth.** These are everything the athlete must think about or address to get
closer to the goal — *not* just lifting. Across the set, cover the levers that matter for
THIS athlete: this-cycle **training/technique** · **recovery & sleep** · **stress / life
load** · **nutrition / fueling** · **consistency / adherence / logging** ·
**injury / movement** · **conditioning / concurrent training** · **mindset / expectations** ·
**wins already earned**. Don't force all of them — pick the rest that move *this* athlete,
and lead with the biggest lever.

**Look for a genuine win, every cycle — celebrate it on its own card.** If the data supports
one (a lift that moved, a habit that stuck, a hard week survived, an adherence streak), give
it a card of its own — don't bury it as a caveat inside a corrective note ("nutrition needs
work, but hey your bench moved"). Athletes stay because the coach notices what's working, not
only what isn't. **Never manufacture one that isn't real** — an invented win reads as hollow
and undercuts the genuinely earned ones around it. Some cycles won't have a big one; that's
fine, don't force it.

**Progression/regression explainer — mandatory for a NEW athlete, conditional after that.** It
teaches the mechanism; week 1's actual number (the RPE cap or drop) is the week note in PART 3c,
not a line in this card. It teaches how the weight-selection
system actually works, because the app never assigns a weight — the athlete finds it every
time against the RPE target (PRG-2, PRG-8). When it fires, cover:
(1) calibrating a **new movement** — pick conservative, let the first set's RPE say go up or
down; (2) **week-to-week progression** on the same exercise — hit the prescribed reps at or
under target RPE → small jump next week; RPE at the ceiling or reps missed → hold and repeat;
(3) **regression is not failure** — a rough-readiness day or a set grinding harder than the
target RPE says it should is a signal to drop the weight, not push through. For a **RETURNING**
athlete, only include it again when design's read flags an actual reason — RPE consistently
off target, reps missed unexpectedly, or confusion surfaced in the logs/chat. No signal, no
card: repeating an already-learned mechanism every cycle regardless dilutes "written for THIS
cycle." When it does fire, write it in that cycle's own voice/specifics — never a template.

**Female athletes: the period-week protocol runs only when design flags it confirmed this
cycle** (Amir checks with her per cycle, PRC-21; it is never
auto-included from a prior cycle or a stored preference). When confirmed, write the standing
fallback (an adherence tool, not performance phasing) restated in that cycle's actual
exercises (which lifts cut to 2 sets, which get skipped for direct ab-bracing) — never
copy-pasted from a prior cycle.

**Any athlete with an active injury or a rehab/managed history: always include an in-gym
pain-management note.** Check the brief for an injury flag, rehab stage, or a standing
restriction confirmed still live by design's Step 1 read (not just intake's fresh-red-flag
triage — an old, managed history counts too, but a stale/ambiguous log entry design flagged
for confirmation should already be resolved one way or the other by the time you write this —
don't re-litigate it here). If present, one note must cover, specific to *their* actual
diagnosis/restriction:
- **What's OK** — normal fatigue/burn/next-day stiffness; keep training through it.
- **What's not OK** — sharp pain, anything radiating, numbness/tingling, or pain building
  through a set instead of staying flat.
- **The stop-rule ladder**: mild + fading → finish the set, note it in your log · building or
  changing how you move → stop that exercise, use the card's fallback, message the coach ·
  sharp/radiating/numb/unfamiliar → stop the session, message before the next one.
Never generic — anchor it to their real restriction (e.g. "your L4-L5 history" not "your back").
This is INT-6 (and INT-10 for an athlete who hides pain).

**When design flags a standing issue confirmed resolved this cycle, close the loop.** One
line, in whichever card fits naturally (or its own short card if nothing else fits) —
a genuine acknowledgment ("the knee's been clean for three weeks — that regression worked"),
not silence. An athlete who was told to watch something and then hears nothing may wonder if
it was dropped by mistake rather than resolved. This pairs naturally with a wins card when the
resolution itself *is* the win.

Rules: athlete-specific only — cite real numbers/situation; no padding, no generic fitness
advice that could fit anyone. **Never invent data** — if a domain has no intake data (e.g.
diet), prescribe an elite baseline framed as setup to refine via check-ins, never fabricated
macros/numbers.
**Every item on design's `obligations:` list gets written, and TAGGED** (2026-09-26): the card that
carries an obligation lists its key under `TAGS:` (`pain-ladder`, `film`, `weigh-in`,
`low-readiness`, …; one card can carry two). `backoff` and `week1` are the week notes (PART 3c), not
cards. The checker fails an obligation no card is tagged with, and the app never shows the tags.
The mandatory notes described below are exactly those obligations, written well.
**The `low-readiness` card** gives REC-2's three kinds of day in the athlete's words, using the
check-in's own labels (Poor · Tired for a low day; Very poor · Exhausted, or Poor and Tired together, for a
rough one, because sleep and energy both at 2 make S 2.0; Sore · Very sore; the check-in asks sleep, energy and
soreness only since 2026-12-08), with the RPE 6 floor in the same sentence as the RPE drop (CHP-4). The Farsi twin
uses the labels the app shows in Farsi, never the English ones: ضعیف · خسته, خیلی بد · داغون (not خیلی ضعیف),
کوفته · خیلی کوفته. REC-6's flexible order goes on the same card when design lists it.
Per note: `ICON:` (emoji) · `TITLE:` (≤6 words) · `SUMMARY:` (one line, ≤12 words: the card's point in Amir's voice) ·
`WHEN:` (the moment it comes to the athlete, or none; see below) · `TAGS:` (obligation keys, if any) · `BODY:` (prescriptive; format per the HTML
rule below).

**WHEN: the moment a card comes to the athlete (Amir, 2026-12-08).** The redesign brings a notes card to the athlete on
Home or the day at the moment it matters, once, then keeps it in the Coach tab's playbook with a "New" dot until it is
read, with the `SUMMARY` line under its title. Give each card one moment from this list, or none for a card that only
lives in the playbook:
- `start`: the first time they open the cycle.
- `first-day:tempo`: the first day with a tempo prescription.
- `first-day:<exId>`: the first day with that exercise (the med ball card takes the first med ball exercise's `exId`).
- `month-start`: the first day of each month (a priority-area card).
- `after-session`: after they finish a session (recovery between sessions).
- `low-readiness`: when the check-in says sleep or energy is low. The `low-readiness` card always takes it.
- `pain`: when the check-in says something hurts. The `pain-ladder` card always takes it.
A week's instruction is still a week note (PART 3c), never a card with a week. Until the redesign is built the app
ignores `when` and `summary`; write them anyway, so every programme is ready the day it ships. `summary` has its Farsi
twin in `summary_fa` (COM-1); `when` is a code and has none.

**Format the body as real HTML, not one paragraph.** `card.body` renders as HTML in the app
(see SCHEMA.md → "notes") — write **2–4 short `<p>` paragraphs** (one idea per paragraph, not
a wall of sentences run together), and reach for a **`<ul><li>` list** the moment content is
naturally enumerable (a set of rules, a sequence of steps, a keep/cut/skip breakdown — the
period-week note is almost always a list). Bold the single most important phrase per paragraph
with `<strong>`. A note that reads as one dense paragraph when opened is a formatting bug, not
just a style nit — rewrite it before shipping.

**Exercise-scoped Coach's Notes (from design's `note_flag`s).** For every exercise design
flagged with a `note_flag`, write the athlete-facing note to COM-14 (what a note holds, in order of
value, and what it never holds), **plain text, no HTML** (it renders as a short callout on the
exercise card, not a notes card). How this stage applies it:
- **Point first.** Only about 75 characters show before More ›, so the first sentence is the thing
  they act on. One to three short sentences.
- **Read the entry's steps and cues first**, in one query for every flagged card
  (`select id, name, steps, cues, purpose, tennis from public.exercises where id in (<the flagged and why cards' exIds>)`,
  PRC-6), so the note never repeats them and a limit that changes a step says what changes:
  *"Stop at the box, not the floor."* (CUE-7) The note is never general how-to: a step that is
  missing or wrong for anyone is a `spine_cue:` for the entry, not a sentence on one card. Part B's
  check warns on a note that repeats one of its entry's steps or cues, so a repeat comes back to you.
- **A starting weight** comes from the athlete's own logs, framed by the RPE (PRG-2), never invented;
  with no logs, say how to find it. **Never when to add weight** (PRG-3).
- **A fallback** goes in only when it is the one design checked against this athlete's restrictions
  (SEL-20); an unchecked "machine busy" swap is the About sheet's Alternatives.
- **A reason** goes in as a few words only when the exercise has no Because; with one, the
  reason is the Because (PART 3b), never said twice.
- Never the grip or the side that goes first (that is the pill), a cue, the tempo, sets or reps.
**If the same issue also has a notes card** (e.g. a standing injury protocol), the card is where the
full protocol/stop-rule ladder lives — the exercise note gives only the point-of-action
specifics for that exercise (starting depth, load, a fault seen on their film) and does not
re-explain the ladder (COM-12).
List these separately from the cycle notes cards — tag each with the card's **`exId`** from the
built programme (Part A stamped one on every card) and its name, so assemble places it by id: a
name can differ between the spec and the built card, an id cannot. Skip an exercise with no flag; don't invent notes design didn't ask for.

**PART 3b — Because (from design's `why_flag`s, 2026-09-24).** For every exercise design
flagged with a `why_flag`, write `{ src, part?, text }`: why THIS athlete has THIS exercise. It
opens the About sheet under **Why you**, and the cycle's Why page groups them by `src`. A Because
goes on a card of its own only: the app draws none on a circuit item, so a `why_flag` that design left
on an item goes back to design (move it or drop it), never into a `why` nobody sees.
- **One sentence, 140 characters at most, plain text** (COM-15), in Amir's voice (short words, no
  em-dashes or semicolons). *"Stepping back is kinder to your knee than a forward lunge."*
- **Name the body part, never the diagnosis**, and say what we do next, never the failure. The
  ledger's "torn lateral retinaculum" becomes `src: body, part: knee`. "RPE drifted to 9–10" or
  "you stalled" becomes "we build from 15 kg". Build, don't scare: *"so your knee can take more
  later"*, never *"to protect your damaged knee"*.
- **Personal or nothing.** If the sentence would be true for anyone, drop the flag. That is the
  Spine's purpose, or its On court line: the ⓘ shows both right under Why you, so a Because that retells
  either says it twice (CUE-7; the check warns).
- **Split it out of the Coach's Note.** When a `note_flag` and a `why_flag` sit on the same
  exercise, the reason goes in `why` and the note keeps only what this athlete does (COM-14). Never
  say it twice.
- `part` only with `src: body` (knee, back, shoulder, hip, elbow, ankle, wrist, groin), so the
  tag reads "Your knee". `cycle` names what moved when it did (*"your hip thrust went 60 to 75
  kg, so it stays and gets heavier"*); the numbers come from the athlete's own logs.
- List them with the card's `exId` and name, like the Coach's Notes. Amir reviews them with the rest.

**PART 3c — Week notes (2026-09-26; any week since 2026-10-11).** From design's `weeknotes:` lines,
write the words the app shows the athlete during that week and only then (`cycles[n].weekNotes`,
SCHEMA.md), on Home only, where the note IS the This Week section (PRC-15; never at the top of a session).
Amir: *"update the app in a way that it can show first week or last week"*, then *"only make it appear on the
assigned week, for example when some one has a testing week, or reduced load"*.
**How Home sets it (Front Page, 2026-10-12):** the athlete's first name (*"Alex,"*), then your **first sentence
as the week's headline** with its numbers in clay, then the rest of the text, then Amir's signature and photo.
- **One or two short sentences, under ~260 characters, in Amir's voice** (COM-16). Start with the
  instruction, never with the label: the app already names the week above it.
  A testing or lighter week has a title, which design names on its line.
- **The first sentence is the rule, under 100 characters**, with its number in the words the app colours:
  *"RPE 7"* (or *"RPE at 7"*) for an `rpeCap`, *"one set fewer"* for a `setsDrop`, *"one point lower"* for an `rpeDrop`. Good: *"Keep every set at RPE 7 or under this
  week."* · *"One set fewer on every exercise and nothing above RPE 7."* The why and any exception go in the second
  sentence. A first sentence over 100 characters loses the headline (the app falls back to the week's name).
- **The numbers also show in every session that week**, on the session bar (*Max RPE 7 · 1 set fewer*), without your
  words, and every RPE logged that week is coloured against them, on every lift (PRC-15). So write a number as a
  rule for every lift. A limit on only some lifts (*"new exercises stay at RPE 7, known lifts go to the card"*) is
  words only, and design's line for it carries no `rpeCap` or `rpeDrop` (PRC-15; the checker warns on a scoped
  number). The app honours ONE exception by itself: a test-flagged lift in the closing week (the bar says *except the
  retest* and its sets keep their card, TST-4). Any other exception to a limit means no number, words only, like a
  scoped limit: a testing week whose tests go past a cap carries no `rpeCap`. Never on a card, which would show it all
  cycle (PRG-4).
- **No greeting, no name, no sign-off.** The app opens with their name and closes with Amir's signature; written
  in the text they would show twice. The checker warns on all three.
- **The numbers exactly as design decided, in words:** "one set fewer on every exercise",
  "every RPE at 6". An RPE going down names the floor in the same sentence ("never below 6").
- A few words of why, when it helps: *"Fresh legs for Saturday's tournament."*
- **Say it once.** No notes card repeats it. A longer protocol (a staged return) can still have a
  card, and the week note can point to it.
- The final week: only a taper or a Testing week design wrote (REC-4). Week 1: whenever
  design wrote one (always for a new athlete). Any other week: only the ones design gave a line.
List them as `WEEK <n>:` (n is the week number; `TITLE:` after it for a testing or lighter week), each with
design's numbers, so assemble can store them under that week's number.

## PART 4 — DAY COMPLETION MESSAGES
For each training day in the program spec (Day 1…N), tied to that day's focus and how
it serves the goal. Triumphant, not cheesy; one breath of recovery guidance is fine.
Per day: `DAY [n] — [focus]` · `Title:` (2–4 words) · `Message:` (1–2 sentences).

## PART 5 — THE WHATSAPP HANDOFF MESSAGE (always produced: English, plus Farsi for every Iranian athlete)
*(Amir, 2026-08-08: "this actually should be part of our program writing pipeline.")* The in-app
text is in both languages (PART 1–4 and PART 6, COM-1). This one message is what Amir pastes into WhatsApp to hand the
programme over, so it is written in **English, and every Iranian athlete also gets the same message in Farsi**,
whatever their app language and wherever they live (COM-2, Amir 2026-11-22). In the Farsi version, screen and card
names follow the athlete's app language, so they match what they see. It lives in chat + a scratch file, **never** in
`data/<id>.json`.

**It points into the app; it never rewrites it (COM-17, Amir 2026-10-11).** The cards, the Coach's Notes
and the week notes hold everything in full. A line about something the app holds is a short gist in the
athlete's language (what to do) plus where it is, by the app's own names **as the athlete's app shows them**:
the app opens in `athlete.lang` (COM-1, `docs/rules/farsi-app.md`), so a Farsi message names Farsi labels, the words
the app draws in Farsi (`scripts/i18n/fa/*.json`; the table below gives the English), and an English one the English.
Exercise names stay in English letters in both. Only what the app does not hold is written out: why, a date,
a question. If a line starts explaining HOW, it belongs in the app.

**Where things are:**

| what | where the athlete finds it |
|---|---|
| a notes card | **Coach** tab → the card's title, exactly as the app shows it |
| a Coach's Note (how to start an exercise, how to film it) | the **clay dot** after the exercise's name; open the card |
| why they have an exercise (a Because) | the **ⓘ** on the exercise |
| a week note (week 1, a testing week, the back-off) | **Home → This Week**, shown on its own that week |
| body weight | **Progress → Body Weight → Weigh in** |
| a bad day | the **check-in** before every session; the app lowers that day's targets |
| how the app works (RPE, tempo, Guided) | **Coach** tab → *How the app works* (or their initials, top right) |
| the whole plan, this cycle and the next, their records and weight | **Progress** tab (the plan is its *Game Plan*; the tab was called Game Plan until 2026-10-12) |

**Length:** about 12 to 15 lines for a returning athlete; about 20 to 25 for a new one. A new athlete's
extra lines are the sign-in and the tour, never card content.

**The message, in this order:**
1. **Opening.** **A new athlete:** welcome · sign in with **their username and password** — ⚠️ **NEVER
   a `?client=`/`&key=` link. Every secret link was retired 2026-09-07 and `athlete_keys` is empty, so any
   such URL is refused whatever key it carries.** If they have no login yet, say so in the handoff: Amir
   creates it in coach.html → Athletes → Create login (Claude can't) · add the app to the home screen ·
   then a short tour, one line each: **Home** (This Week, the next session, the daily habits), the
   **check-in** before every session, **Progress** (this cycle, their records and body weight, and the Game
   Plan), the **Coach** tab (Amir's notes for them, and WhatsApp), the **clay dot** and the **ⓘ** on an
   exercise, and *How the app works* on the Coach tab for RPE and tempo. **A returning athlete:** the new cycle's name, its dates (COM-2's calendar rule) and what changed
   from the last one.
2. **Why** the programme looks the way it does: two or three plain sentences they recognise from their own
   body.
3. **The week:** its shape in a line or two, and the day that matters most.
4. **What to do this cycle**, from design's `obligations:` list, in its order (COM-9). **A new athlete:** a
   line for every key. **A returning athlete:** only the keys that are new or changed this cycle (no card
   carried that tag last cycle, `ctx.row.notes`, or the content differs), plus `win` and `close-loop`, then
   one line: *everything else is where it always is, on the Coach tab*.
5. **By the end:** what they'll have, in a line.
6. **Dates and questions:** only what no card holds. A doctor or physio is advised in one line, with its
   date when there is one. Then any open question (the kit at their gym, a missing history), so the answer
   comes back without a separate ask.

| key | the line: the gist · where |
|---|---|
| `explainer` | read it before Day 1 · *Coach* tab → the card's title |
| `pain-ladder: <part>` | the stop rule in half a line (stop, message Amir the same day) · *Coach* tab → the card |
| `modification-menu` | tell Amir and he changes it, nothing gets banned (INT-10; for a pain-hiding athlete this is the line that matters most, so give it two sentences) · *Coach* tab → the card |
| `film: <what, weeks>` | film what, in which weeks, sent on WhatsApp, and what it unlocks (PRC-8) · how to film it: the clay dot on that exercise |
| `weigh-in` | how often · *Progress → Your body → Body weight → Weigh in* |
| `double-day` | the order on a day with both sport and gym · *Coach* tab → the card |
| `low-readiness` | answer the check-in honestly, the app lowers the day · *Coach* tab → the card for the rest |
| `period` | that week, use the menu · *Coach* tab → the card |
| `start-lower: <what, number>` | start easier for these weeks · *Coach* tab → the card |
| `close-loop`, `win` | the good news, one line, with its number |
| `week1`, `backoff` | no line: Home shows each in its own week |

**A doctor is advised, never chased** (Amir, 2026-10-11: *"we just advise people to go to the doctor, but
if they went to doctor, and reported, we may adjust the program. if they didnt, we dont care"*). One line in
the message, no reminder written for later, and nothing in the programme waits on it. A report back goes
through /program-edit.
**Self-check, one line, coach-only, under the message (never pasted to the athlete):**
`MSG CHECK — obligations N · lines M (new athlete: all; returning: the new or changed keys, named) ·
week1/backoff left to Home ✓ · nothing a card says is repeated ✓`. Assemble copies it into its
OBLIGATIONS CHECK (Step 6a).

Voice: COM-3, for the whole message and every line built from the list: the tables above say
what a line covers and where it points, never how to word it. Warm, direct, simple words, short sentences. When writing Farsi, use natural colloquial Farsi with **Persian
numerals**, and give any date in the **Persian calendar first** with the Gregorian in brackets —
that's the calendar the athlete actually lives by.

## PART 6 — THE FARSI TWINS (every athlete, COM-1)
After the English of PARTS 1–4 is final, write the Farsi of **every** text, for every athlete whatever their
`athlete.lang`: the message paragraphs and outcomes, the teaser (its paragraphs and its subtitle), each week
note's text and title, each Coach's Note, each Because, each day's completion title and message, each notes card's
title and body (HTML, the same tags as the English) and the greeting, plus the Farsi of the current and next cycle's
tagline and aims (the roadmap's English stays as locked; only its Farsi is added). **Never the Farsi of a day's name
(`focusTag`) or a cycle's name**: they stay English on every phone, like exercise names (Amir, 2026-11-22: *"the name of
the training Days and the name of the Cycles should be only in english like exercise names"*).
SCHEMA.md → *Programme texts in two languages* has the keys.
- **The same text, not more.** One twin per English text, item for item (three paragraphs, three twins). When the
  English changes, the twin changes with it.
- **Amir's Farsi** (COM-3, COM-1): casual spoken تو (Amir, 2026-12-11: *"the language i use is never formal"*), warm, short
  sentences, everyday words, no em-dash or semicolon.
  Persian digits in sentences (۷). Exercise names stay in English letters, as the app shows them. "effort" is شدت.
- **A week note's numbers never change** (`rpeCap`, `setsDrop`, `rpeDrop`): the twin says the same number, and its
  first sentence is the rule, under 100 characters (COM-16), as in English.
- Hand each twin over straight under its English line, marked `FA:`, so Amir reads both in one pass, and in the
  words file under the `_fa` keys `place_words.py`'s docstring lists.

Hand off to **/program-assemble Part B**, which places the words, runs the full check and publishes.

## Plain words (Amir, 2026-10-25)

Amir approved these for everything an athlete reads in a new cycle. They change the words only, never the programming.

- Write "easy week", never "Deload".
- No lines in the style of "Earn the adaptation". Say it plainly: "Do the work. Your body changes."
- Keep each cycle's name, and give it one plain line that says what the cycle is for.
- Write "effort", never "RPE", in anything the athlete reads. (Field names and keys in the JSON stay as they are.)
- Live programmes are not edited for this (PRC-1). It applies to the words of the next cycle you write.

## Don'ts
- Don't alter exercises, sets, reps, tempo, or RPE.
- Don't regenerate the roadmap.
- Don't put Farsi in an English field, and don't leave a text without its Farsi twin (COM-1). Don't translate an earlier cycle's words.
- Don't invent results or numbers — use the real review.
- Don't write any line implying the coach assigns/calculates a specific weight for the
  athlete — they self-select load via RPE; see PART 1.
- Don't skip the progression/regression note for a NEW athlete, or the pain-management note
  for a confirmed-live injury/restriction (PART 3) — both required when their trigger applies.
- Don't include the period-week note without design having confirmed it applies this cycle,
  and don't carry it forward from a prior cycle on autopilot.
- Don't pad the notes cards to hit a count — fewer, sharper cards beat filler.
- Don't manufacture a "win" that isn't backed by real data.
- Don't write an exercise Coach's Note as HTML — it's a short plain-text callout, not a
  notes card. Don't invent one for an exercise design didn't flag, and don't have it
  re-explain a protocol its matching notes card already covers.
- Don't put general how-to, a cue, the grip or when to add weight in a Coach's Note (COM-14):
  the Spine's steps and cues and the card's pill already say them.
- Don't put a week's instruction (week 1, a testing week, the back-off) in a notes card. It is a week note
  (PART 3c), which the app shows in that week; a card would say it twice.
