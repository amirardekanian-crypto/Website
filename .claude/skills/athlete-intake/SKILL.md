---
name: athlete-intake
description: Onboard a NEW coaching client — gather everything program design needs before any exercise is chosen. Use when Amir adds a new athlete, says "new client", "intake", "onboard <name>", or pastes a new athlete's info. Pulls their Web3Forms intake form from Gmail, fills the gaps by asking Amir, and produces a clean Athlete Brief that /program-roadmap and /program-design consume. For RETURNING athletes skip this — /program-design pulls their history automatically.
---

# New-athlete intake

Produce a complete **ATHLETE BRIEF** for a brand-new client so the roadmap and first
program can be designed from a full picture. This stage assembles the input only — it
designs nothing.

## Step 1 — Pull what already exists
- Establish the `athlete_id` (lowercase `firstname_lastname`). If Amir pasted athlete
  info, use it.
- **If Amir pasted the form, that IS the form.** Don't search Gmail for it and don't send
  the subagent. Make the ONE lookup below (it checks for an intake row, a contact and a
  programme row under this id in a single call) and go to Step 2.
- **If he only gave a name**, make the same one lookup. A Farsi-form signup lands in
  `public.hab_intake` with the whole form in `payload`. Only if it finds nothing, invoke the
  **`athlete-brief`** subagent in MODE=`new` to pull the Web3Forms submission from Gmail, **in
  the foreground** (`run_in_background: false`), so any approval prompt it raises reaches Amir.
  ```sql
  -- ONE call. <name> = a distinctive part of the name (Latin or Persian), <digits> = the
  -- phone's last 8 digits. hab_intake columns: id, created_at, lang, name, email, contact,
  -- programme, status, handled_at, payload (there is no athlete_id column).
  select jsonb_build_object(
    'intake', (select jsonb_agg(jsonb_build_object('id', id, 'at', created_at::date, 'lang', lang, 'name', name,
                 'contact', contact, 'programme', programme, 'status', status, 'payload', payload) order by created_at desc)
               from public.hab_intake where name ilike '%<name>%' or contact like '%<digits>%'),
    'contact', (select jsonb_agg(jsonb_build_object('id', athlete_id, 'name', display_name, 'whatsapp', whatsapp,
                 'source', source, 'tier', tier)) from public.hab_contacts
                where athlete_id = '<id>' or whatsapp like '%<digits>%'),
    'programme_row', (select data->'athlete' from public.programs where athlete_id = '<id>')
  ) as found;
  ```
  No schema discovery: the tables and columns are named here and in Step 3. *(2026-09-25: the
  first intake done this way spent 5 calls finding tables, columns and a form Amir had pasted.)*

## Step 2 — Fill the gaps (ask Amir; never invent)
The **Web3Forms intake form already captures most of this** — age, sex, body weight, height (from 2026-12-12),
gym experience (training age), goals, current pain/injury + description (stage & severity),
**past injuries/surgeries**, movements-to-avoid, days/week, session length, **sleep quality
+ hours**, **stress**, **nutrition**, **weekly life-load**, **current best lifts** (optional),
equipment, environment. Step 1's brief should already hold those, so **don't re-ask them** —
confirm, then only resolve what's left to coach judgement or what the athlete left blank.
Grouped into one round of questions, the genuine gaps to close:
- **Confirm the frame (INT-11), always, even when the form is complete**: one question that quotes the form's days a
  week, session length and kit list and asks *"Still right? Anything he asked you for directly (conditioning, a
  lift, an event)?"* The roadmap waits for the answer. (2026-10-17: a roadmap locked on the form's 2 days met
  "3 gym days please" at the checkpoint and the conditioning after the build.)
- **Goal specificity + timeline** — turn the goal checkboxes into one concrete target
  (+ any competition / season date)
- **Athlete type**: general-fitness OR sport-performance (+ sport) — decides whether SFR or
  sport-transfer leads exercise selection in design
- **Dominant hand, and for padel the side they play** (racket sports only; the form does not ask it) — design
  uses it for the rotational and one-sided work and the serving shoulder. Once they are in the app they can
  set it themselves under Your game (`public.athlete_profile`, read by /program-design as `ctx.game`).
- **Baseline lifts** — the form asks them but they're *optional*; if blank, plan to gauge
  strength by watching them train (trust the bar over the résumé)
- **Red-flag triage** on any reported pain — if the injury description reads sharp /
  persistent / worsening / radiating, or numbness / suspected real injury, flag for
  referral to a physio/doctor before loading it
- **Frequency vs goal** — if the form's days/week + session ceiling can't support the goal,
  note it to renegotiate (ask for a bit more time *if the limit isn't real*; otherwise
  design honestly reframes the goal as maintenance, not failure)

## Step 3 — Emit the brief + register the athlete
- Output the **ATHLETE BRIEF** (same structure the subagent uses), and under it the **first draft
  of the athlete profile** (2026-09-26): the `profile` block whose format is in
  `.claude/skills/program-design/PROFILE.md`. Fill what the form and Amir's answers settle (aim,
  tier, sport, sex and age, training age, goals in order, days, minutes, cap = form + 15, kit,
  injuries with status, bans, recovery, language) and leave `bottleneck` for the roadmap, which saves
  the draft to the coaching log when it locks. It is what every later check reads, so an `aim` of
  strength-muscle vs sport is a question for Amir, not a guess (PROFILE.md → *Choosing the aim*).
  **`tier: academy (Etminan)`** when the intake row's `programme` is the Etminan Tennis Academy's:
  that deal fixes 2 sessions of up to 60 minutes (a hard stop), home or court with minimum kit, and
  no mid-cycle changes, so write `days: 2`, `cap: 60` and `aim: sport`, and ask Amir for the 3
  priorities he takes from the player's match video (PROFILE.md). Every other athlete: `tier: -`.
- **Register them: two server-side rows, written in ONE call** (both inserts in the same
  `execute_sql`). **No file, no key.**
  ⚠️ The old `athlete_keys` + `?client=&key=` mechanism is **retired** (2026-09-07). The
  table is empty, the keyed RPCs fail closed, and a key written now is dead weight that
  makes the next reader think links still work. See `CLAUDE.md` → *THE BIG ONE*.

  **1. The roster row — `public.programs`.** `loadPrograms()` in `coach.html` states
  *"The programs table IS the roster now"*, so this row is the thing that puts them on
  the Athletes list. The minimum viable row, as first created on 2026-09-12:
  ```sql
  insert into public.programs (athlete_id, data, updated_by) values (
    '<id>',
    jsonb_build_object(
      'athlete', jsonb_build_object(
        'id','<id>', 'firstName','<First>', 'lastName','<Last>', 'boardName','<First Last>',
        'lang','<en|fa>',
        'sex','<female|male>',
        'formBody', jsonb_build_object('kg',<78>, 'cm',<180>, 'on','<YYYY-MM-DD of the form>'),
        'name_fa', jsonb_build_object('first','<نام>', 'last','<نام خانوادگی>')),
      'sport',   jsonb_build_object('badge','🎾 Tennis Performance')   -- optional
    ),
    'intake')
  on conflict (athlete_id) do nothing;
  ```
  **`name_fa` is their name in Farsi letters** (Amir, 2026-11-21: *"in farsi version, people name should be in farsi as
  well"*), for a Farsi-speaking athlete only: the Farsi app shows it (stage114 `get_names_fa()`). An English speaker's name
  stays in English everywhere, so they get no `name_fa` (Amir, 2026-11-21: *"lemuel and kurniawan and juan are english speakers"*). A Farsi
  form's name is often already in Farsi; otherwise write the usual Persian spelling (Alireza → علیرضا) and show it to Amir in
  the brief. Never put a name in `scripts/i18n/` (that file is public).
  **`sex` is `female` or `male`, from the form** (Amir, 2026-12-11): the app shows a woman's version of a cycle picture to
  an athlete marked `female` (SCHEMA.md → `athlete.sex`). Leave it out only when the form does not say.
  **`formBody` is the form's Body Weight and Height, as numbers, with the form's date** (Amir, 2026-12-12: *"if we have it there,
  its filled, if not, it can be filled"*). `kg` in kilograms (pounds × 0.4536, one decimal), `cm` in centimetres (ft/in → cm, whole
  number), `on` the day the form was sent (the intake row's `created_at`, or the email's date). The app's Getting started step
  *Add your weight and height* opens with these filled in; the athlete taps Save and the weight becomes their first reading on
  that date (SCHEMA.md → `athlete.formBody`). Leave out a number the form does not give, and leave out `formBody` when it gives
  neither. Never guess one, and never write `<id>_hab_wt` or `<id>_height` yourself: the app owns those keys and writes them only on
  the athlete's tap.
  **`lang` is the athlete's language** (Amir, 2026-11-20: *"let the client pick their language"*): the
  app's language, the language their notifications go out in, and the language of the WhatsApp handoff
  message (COM-2); the programme's own words are written in both languages for everyone (COM-1). The intake form now asks it as **"App Language"** (`English` or `Farsi`, required,
  on both forms). Map it: **`Farsi` → `fa`, `English` → `en`**. An older form with no answer: `fa` if it
  came from form-fa.html (the intake row's own `lang` is `fa`), else `en`. Set it here, at onboarding, so
  it is never a backfill again, and carry it into the brief's IDENTITY line and the profile's `language`.
  The athlete can change it later in the app (Settings → Language), which rewrites `athlete.lang`, so
  read it again from the programme before each cycle (exercise names and the plan are the same in both). The phone follows the programme within the hour
  (`push_lang_sync()`, stage88). **Leave it out and they get English.** (Every programme had its language set
  on 2026-11-20, on Amir's word: `en` for Lemuel, Juan and Dennis, `fa` for the rest.)

  No `tier` key = a coaching client (free Proof signups, retired 2026-12-01, carried `athlete.tier = "free"`). `boardName` only pre-fills the join box
  in Proof — it never joins anyone to the leaderboard. `/program-assemble` later fills
  this same row with the real programme, so **`do nothing`**: never clobber a programme.

  **2. The contact row — `public.hab_contacts`** (coach-only behind RLS). The only place
  email/WhatsApp may live — ⚠️ never in the programme record.
  ```sql
  insert into public.hab_contacts
    (athlete_id, display_name, email, whatsapp, source, tier, note)
  values ('<id>', '<First Last>', '<email>', '<whatsapp>',
          'intake', 'coached', '<one line: where they came from, the deal, paid or not>')
  on conflict (athlete_id) do nothing;
  ```
  ⚠️ **Do not call the `add_contact()` RPC to do this.** It is guarded by `is_coach()`,
  which reads the caller's JWT email, so from a plain SQL connection it only raises
  `coach only`. Insert directly. (It stopped minting a dead `athlete_keys` row in stage41.)

- **Add the id to `.claude/athlete-ids.local`** (one per line, gitignored), so the pre-commit
  guard keeps it out of the public skill files: `printf '%s\n' '<id>' >> .claude/athlete-ids.local`.
- **Do NOT create the login here.** Amir issues it from **coach.html → Athletes → the
  athlete → Create login** when he is ready to let them in (normally after payment). That
  calls the `athlete-login` Edge Function — it needs the service-role key, so it cannot be
  done in SQL — which creates the account on `athlete.<id>@amirardekani.com` and writes
  `public.athlete_identities`. The password then waits under *Logins to send* on the
  Athletes tab for him to send on WhatsApp. Never hand out a URL with a key in it.
- Keep the brief **in the conversation** — do not write athlete chat/health detail
  into the repo (public GitHub Pages).
- Hand off: run **/program-roadmap**, then **/program-design**.

## Don'ts
- Don't choose exercises, days, or splits here — that's /program-design.
- Don't invent missing intake answers — ask.
- Don't commit the brief or raw intake to git.
- Don't generate an athlete key, touch `athlete_keys`, or hand anyone a
  `?client=&key=` link — that whole mechanism is dead. The login is a username and
  password, created from coach.html when Amir says so.
- Don't create the login yourself, and don't promise the athlete access before it
  exists — a programme row is not a way in.
