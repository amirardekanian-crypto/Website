## 🩹 Hurts, or can't do it? (2026-12-10): a problem mid-session goes to Amir

Amir, 2026-12-10: pain or "I can't do this one" mid-session is REPORTED to him, *"they should report to me and i change the movements"*.
Direction A on the board (https://claude.ai/artifact/THWzgmqD91aiqzqxfEhLJ4). The server is `supabase/stage157_athlete_reports.sql`;
the coach side is coach.html's Came in and Needs you. The app's check is `scripts/headless/day-finish.js` §7.

**The rules it keeps.**
- **The app never swaps the exercise, never offers an easier version or a lighter load.** Amir changes it in the plan (`/program-edit`).
- The line **Hurts, or can't do it?** sits at the foot of a working card's sets (`.rp-slot`, drawn by `renderExercise()` through
  `rpSlotHtml()`), shown only while a session runs (`body.session-on`) and only on a coach programme's day: never a Library session
  (`ws`), the course edition, a course login (`tps-`) or the coach's preview (`rpOn()`).
- The sheet **Tell Amir** (`rpOpen()`, in the one frame, `sheetWrap`): the exercise and the set they are on (the first set not ticked,
  `rpSetOf()`), *What is it?* (It hurts / No kit for it / Too hard today / Something else), *Where?* only when it hurts: the check-in's
  own body list `RDY_AREAS` plus *other*, the same words and order. An optional line (140 characters). One black **Send to Amir**
  (`.b-main`), and under it *Skip it for today. I'll change it in your plan.*
- **Sent at once, never lost**: `rpSend()` puts the report in its own queue, `<id>_rpq` (one entry per report, a random `p_cid`), and
  `_replayReportQueue()` sends it through `report_send()`; `_replayQueue()` drains it with the session queue at every open and when the
  signal comes back. The server turns a resent `p_cid` into the same row. A refusal that can never succeed (`report:who|cid|kind|exercise|too_many`)
  leaves the queue.
- After Send the card says *Told Amir: knee, set 2. Skip it today.* (*Told Amir: no kit. Skip it today.* and so on, `rpToldHtml()`), for that
  session only: `<id>_told_d<N>` is tied to the timer's `sessionStart`. Each part is its own span, for its Farsi (`71-report-problem.json`).
- **The demo** (`IS_DEMO`) shows the line and the sheet with *The demo keeps your taps on this phone only. Nothing reaches me.*, sends
  nothing, and the card says *Demo: nothing was sent.*
- One way, no reply in the app (Amir answers on WhatsApp, as always): the report rings coach.html like a finished session.
