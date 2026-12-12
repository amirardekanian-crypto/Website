# Rules — the athlete app in Farsi

<!-- Rules for one area. The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

The engine: [`assets/js/i18n.js`](../../assets/js/i18n.js) (its header is the full account). The words:
[`scripts/i18n/fa/*.json`](../../scripts/i18n/fa/), built into `assets/js/i18n-fa.js`. The brief the word lists were
written from: [`scripts/i18n/BRIEF.md`](../../scripts/i18n/BRIEF.md).

## What must never break

- **The same app, in Farsi** (Amir, 2026-11-20: *"its the same exact app, but in farsi"*). Settings → Language
  (English / فارسی) on the account sheet, stored on the phone as `aa_lang` (no athlete prefix: never synced). A change
  is a reload. **Exercise names stay English** (Amir: *"the name of the exercises will be in english"*): the engine
  skips the elements that hold a name (`AAI18N.skip`); a new place that draws a name gets one of those classes or
  `translate="no"`.
- **A training day's name and a cycle's name stay English too, like exercise names** (Amir, 2026-11-22: *"the name of the
  training Days and the name of the Cycles should be only in english like exercise names"*). `faTwins()` never puts a
  `focusTag_fa` or a cycle `name_fa` in place, `fwTitle()` reads no `title_fa`, and `faKeepNames()` hands every day and cycle
  name in the programme to `AAI18N.keepNames()`, so no word list turns one into Farsi ("Rebound", "Bedrock" are words in the
  lists). /program-engage writes no Farsi for them, `place_words.py` stops on a `focustags_fa`, `check_program.py` warns on one.
- **A test's name stays English everywhere in the app** (Amir, 2026-12-07: *"در همه جای اپ اسم تست ها باید انگلیسی بماند"*),
  Height too: the tests list, My results and the guide's title carry `translate="no"`, and a test card's name is an
  `.item-name`. A test's `name_fa` in the course's `tests` is never shown.
- **program.html stays written in English, and nothing in it is wrapped.** In Farsi `i18n.js` swaps each text node and
  each `placeholder` / `aria-label` / `title` / `alt` it has words for, as the app draws it, and mirrors every left/right
  rule of the page's style sheets in place (rtlcss's way). In English it sets nothing and returns. A new screen in
  English needs no code for Farsi, only its words in a part file and a rebuild.
- **Never compare displayed text in code** (`el.textContent === 'Dismiss'`): in Farsi it is not English any more.
  Compare a class, a `data-*` or the state. The word lists' `readback` items are the known cases.
- **Amir's picks, 2026-11-20 ("use your picks"):** Shamsi dates (the engine converts the app's English dates);
  Persian digits in sentences, a training number standing alone stays Latin. A habit row's big number is Persian (Amir,
  2026-11-23: *"make the big number farsi digits too"*, `.hb-now` in i18n.js's `COUNT`); the box that opens to type it is not.
- **Every number on a Farsi screen is in Persian digits** (Amir, 2026-12-01: *"even in my program.html, if its in farsi mode,
  the numnbers should be in farsi"*). This replaces "a training number standing alone stays Latin" above. `faDigitsAll()`
  in i18n.js turns every Latin digit left in a text node Persian, last of all. It leaves names (exercise, day, cycle), what
  someone types (inputs, `dir="auto"`) and a number glued to a Latin letter (a code like `AMIR10`). Every box a number is
  typed into accepts Persian and Arabic-Indic digits and «٫» (`normDigits()`). `node scripts/headless/course-parity.js`
  (`look-digits`) sweeps the Farsi screens for a Latin digit.
- **The athlete picks their language, and it is the programme's** (Amir, 2026-11-20: *"let the client pick their
  language, and tell them that by choosing, their next cycle will be in their chosen language, for new clients, put it in
  their form"*; *"i want to write their notes once in the language they have choosen, not in 2 different language.
  exercises and their plan is the same"*). Settings → Language saves `athlete.lang` through `set_my_lang()` (stage110,
  which also turns their reminders) and says the next cycle comes in it (`setMyLang()`; with no signal it waits as
  `aa_lang_pending`). New clients answer *App Language* on the intake form. The pipeline writes every cycle's words in BOTH
  languages for every athlete since the same day (*"Yes, both always"*; COM-1); exercise names and the prescription are
  the same in both. On 2026-11-20 every programme was set
  `fa` except Lemuel, Juan and Dennis (`en`), on Amir's word.
- **The Welcome offers the language first** (Amir, 2026-12-12: *"add a language pick to the welcome screen"*). A new athlete's Welcome
  opens with Settings' English · فارسی switch at the top (`maybeWelcome()`): the same `setMyLang()`, then the app opens again in that
  language and the Welcome greets them again in it (its seen mark and the sign-in flag are put back before the reload). `entry-screens.js`.
- **The switch is for every athlete** since 2026-11-20 (`REVEALED = true` in `i18n.js`; Amir: *"Yes, show it"*). A phone
  with no choice of its own opens in the programme's `athlete.lang` (read from the saved plan in the `<head>`, or adopted
  at the first open, `AAI18N.adopt()`). `?fa=0` clears one phone's choice.
- **The language rides in the link, and the demo bar offers the other one** (Amir, 2026-12-03: *"when someone opens any of the link to my
  program, either workouts or blogs or demo, the standard is english and they may not be able to find the change language button"*).
  `&lang=fa` or `&lang=en` on a link is that visit's language: it beats a stored choice and the guess, lives only in that tab
  (`sessionStorage aa_lang_link`, never `aa_lang`) and leaves the address bar; Settings → Language clears it. Every link from the
  site into the app carries its page's language (the Farsi home, link-in-bio and article pages `fa`, the English ones `en`;
  `scripts/build_article_pages.py` writes the article pages' links). A link with none, on a phone with no choice of its own and no
  saved plan, opens the DEMO (so every shared workout and article link) in Farsi when the phone's first language is Farsi or its
  time zone is `Asia/Tehran`, never saved (`guessLang()`); a signed-in athlete's programme never guesses. The demo bar carries a
  pill for the OTHER language (`#demo-lang`): a tap is Settings → Language and beats the link. The bar stays 43 px tall on every
  phone width, because the fixed `top:` values under it are measured from 44 px (the sentence ends in "…" rather than take a
  third line). An English article page that has a Farsi twin carries the same guess as a bar at the foot of the screen (`FA_BAR`,
  closed for good with ✕, never a redirect). `node scripts/headless/lang-link.js`, `node scripts/headless/fa-bar.js`.
- **The Library and the Playbook are in both languages** (Amir, 2026-11-20: *"the libraries and playbook should be
  available in farsi and everything should be written in both languages"*). Each item carries its Farsi as `fa`, a full
  copy where only the words differ (SCHEMA.md → *Library tab*); the app shows it on a Farsi phone. `/workout` writes it in
  the file (guard 30), `/article` publishes it from the `.fa.json`, and coach.html's Publish keeps a live item's Farsi when
  a file has none. The current cycle of every Farsi athlete with a cycle running on 2026-11-20, and the demo, carry both
  languages: English in `<key>`, Farsi in `<key>_fa`, the phone's language shown (`faTwins()`; SCHEMA.md → *Programme
  texts in two languages*; COM-1). Every cycle written from then on carries both.
- **The exercise texts come from the Spine's Farsi columns** (`get_exercises_fa()`, stage65): steps, cues, purpose and
  On court, where the entry has them (`spineFaOverlay()`); the rest stays English. `spinecache_fa` is a cache, never synced.
- **Words are generated**: change a part in `scripts/i18n/fa/`, run `node scripts/build_i18n_fa.js`, bump `?v=` on the
  `data-fa` URL in program.html and the same URL in sw.js's SHELL, and the CACHE. Pre-commit guard 29 fails a stale build.
  An engine change is the same with `i18n.js?v=`.
- **New English in program.html gets its Farsi in the same run.** Pre-commit guard 31 (`scripts/i18n/check_new_words.js`)
  lists added texts with no Farsi words; it warns and never blocks, so read its list and add the words.
- **New Farsi text is casual, spoken, تو** (Amir, 2026-12-11: *"the language i use is never formal"*; shown both, he
  picked «لطفاً همین الان برو پیش فیزیوتراپ», «شونه‌هات» over «برید», «شانه‌هاتون»). Every Farsi an athlete reads that
  is written from 2026-12-11 on (the app's words, programme twins, Library items, the Spine) talks to them as تو
  (`می‌کنی`, `بزن`, `ست‌هات`), plain, short and warm. This replaces the formal شما rule of 2026-11-21. Text written
  before stays as it is: nothing is rewritten for the voice (so 2026-11-21 to 2026-12-10 text is in شما).
- **The app's Farsi is written, never translated** (COM-18; Amir, 2026-12-11, after an athlete sent him the History sheet).
  A word list entry says in Amir's Farsi what the English line means, never its words one by one. The engine swaps whole
  text nodes, so a sentence the code cuts in pieces (two spans, a tag mid-sentence, a ternary half) cannot be written whole:
  join it in program.html into one node or one pattern first, then write its Farsi. A piece-by-piece entry, or one listed
  under `"split"`, is a debt to fix, not an answer. Rewriting a screen's old literal Farsi is part of any change to that screen.
- **People's names are in Farsi on a Farsi phone** (Amir, 2026-11-21: *"in farsi version, people name should be in farsi as
  well"*). Never in the public word file: each athlete's Farsi name is `athlete.name_fa` {first, last} in their programme,
  and `get_names_fa()` (stage114) gives a signed-in athlete their own and their crew's, as each is drawn. The engine swaps
  them on the screen only (`AAI18N.addNames()`, `nameOf()` for share cards and the games); DATA and everything sent keep
  the English. A new athlete's `name_fa` is written at intake (`/athlete-intake`); an English speaker has none, so their
  name stays English for everyone (Lemuel, Juan and Dennis).
- **Every Farsi word an athlete reads is a draft until Amir has read it** (COM-3 in his Farsi voice: spoken, warm,
  informal تو). The engine's `AAI18N.missing` lists every English string a Farsi screen met with no words: read it in
  the browser to find what is left.
