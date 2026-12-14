## 18. Players' words (2026-12-08)

The coach side of `docs/ref/program-app/75-players-words.md` (the ask in the app, the rules, the table). The server is
`supabase/stage152_athlete_words.sql`: the coach reads `athlete_words` directly (RLS: the coach only) and writes only through
`coach_words(id, action, text, role)` with `read`, `approve`, `decline` or `take_down`.

**Load.** `loadAll()` reads `selectAll('athlete_words', '*')` into `S.words` (the photo, a data URL, included). A server without stage152 is
"no words", not a failed read; any other failure is named in the banner (`LOAD_ERR.words`). `athlete_words` is in `BACKUP_TABLES`.

**Today.**
- **Came in**: kind `w`, one row per answer from the last 7 days: *Cycle N: Great* (· *for the site* when they offered it), the change line
  under it in quotes. It opens the athlete's page at *Their words*.
- **Needs you**: the reason `words`, *said how Cycle N went: Okay*, from the newest row with no `coach_read_at`. Tone warn and weight 90 when the
  score is 1-2 (Not for me, Okay), otherwise tone note and weight 40; the dot stays grey either way (clay is for pain, a note and sync). Its button is
  **Read their words** (opens The work). It sits right after `note`, so a paused athlete keeps it. It clears with **Mark read** on the card
  (`coach_words(id, 'read')`); opening the card alone does not mark it read. Approve, Shorten and Not now mark it read too.
- **Also waiting**: *N quotes waiting for the site* with **Open Words** (`#leads/words`). Not a reason: the people count does not change.

**The athlete page → Their words** (The work, right after The read). One row per cycle, newest first: *Cycle N · name*, the score as a pill (1-2 warn, 3 neutral, 4-5 good),
*Change:* and *To a friend:*, and the site state in words (Only for you · Waiting for you · Waiting for their OK on your shorter version ·
On the site · Not on the site · Taken back). A line of the scores across cycles at the top. **Mark read** while unread.

**Leads → Words** (`#leads/words`, its badge = rows waiting):
- **Waiting for you**: who, cycle, the level in words (First name · Full name · Full name and photo), which site (EN → English, FA → Farsi),
  the photo at the photo level, and the card exactly as the site would show it. **Approve for the site** puts it live as they wrote it.
  **Shorten** opens the words and the line under the name, prefilled: **Send to them for OK** sends any change back to their Inbox
  (`needs_ok`); unchanged, it simply goes live. **Not now** declines (it can be approved later).
- **Waiting for their OK**: Amir's shorter version, read-only, with **Not now**.
- **On the site**: the card and **Take down** (second tap).
- **On the site** also shows a card's other-language copy under it, *Also on the English site:* (stage161: `alt_name`, `alt_text`, `alt_role`, set by SQL).
- **Not now**: **Approve for the site** again.
- **Only for you** (2026-12-13, Amir: *"i want those words be in the words as well"*): every answer kept private (`none`) or taken back (`withdrawn`),
  newest first: who, cycle, the score as a pill, *Change:* and *To a friend:*, **Mark read** while unread and **Their page**. Read only: no Approve or
  Shorten, so nothing private can reach the site from here (the server refuses it anyway, `words:private`). The tab badge still counts only the quotes waiting.
- A *How this works* fold in plain words.

`coach_words()` answers without the photo, so `wordsAct()` merges its answer into the row in `S.words`. The harness scenario is `words` (`buildSeed({ words: true })`, the stub's `coach_words` and its `wordsYoung` knob). Errors in words: `words:state` → *It changed on their phone. Reload.*; `words:young` → *Under 18: it can't go on the site.*

**Twins.** `WORDS_SCORE` (Not for me · Okay · Good · Great · Best yet) is the same array in program.html; `scripts/check_twins.js` holds it.
