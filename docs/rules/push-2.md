# Rules — reminders on a phone, part 2

<!-- Rules for one area, continued from push.md (which reached its 20 KB ceiling). The door is CLAUDE.md; the atlas is MAP.md. One rule per line, wording unchanged. -->

Read [`push.md`](push.md) first: one permission per website, the senders, quiet hours and the verify_jwt trap are there.
The rehearsals and the live checks are told in each stage file's header, not here.

## Notifications that say what, and two a day in all (stage154, LIVE 2026-12-08)

S53 of the redesign review. Amir, 2026-12-08, in Farsi: *«همه، تیم هم»* for the cap (two a day in all, the crew included) and
*«خوبه، همینا»* for the words. The full narration is the header of `supabase/stage154_push_say_what.sql`.

- **At most two a day in all, and the crew one of them at most.** Not counted: the rest alert, the "still open" reminder and the
  coach's doorbell (they answer something being done right now). `push_cap_take()` is the one door: push-send asks it before each
  group, and it locks the athlete's rows, so the hourly run and the crew's tick, which meet at :00, cannot both take the last place.
  `push_cap_back()` gives the place back when every phone failed; `push_cap_left()` is the same question for the deciders, so a dry
  run tells the truth. The count is `push_subs.cap_day` / `cap_n` / `cap_crew`, the same on all of an athlete's phones.
- **When places are short: From Amir, then a cycle, the workout, habits, the crew** (`PRIORITY` in push-send). A crew or a cycle that
  is refused stays owed till the next day; a reminder that is refused is not sent that day (it belongs to its hour).
- **The crew sends ONE notification a day, carrying everything new** (supersedes stage86's every-15-minutes sending; the tick still
  runs and the queue still fills). The aimed kinds (a cheer, a reply, a mention) are in it, no longer one notification each.
- **The words name the thing.** Train: *"Day 2 is waiting"* / *«روز ۲ منتظرته»* over the day's name; *"Time to train"* / *«وقتِ تمرینه»*
  only when Home suggests no day (between cycles, every plan day done). Crew: one event named (an aimed one first, then a cheer on
  their own moment, then the newest) over *"and 4 more things"* / *«و ۴ تا چیز دیگه»*; one thing alone keeps *"Have a look."* (supersedes
  *"The crew has been busy · 6 new things to see"*). *"and 1 more thing"* / *«و یه چیز دیگه»* is a draft for Amir. Amir's own posts say
  *«امیر»* on a Farsi phone.
- **TWIN: `push_next_day()` is the server's copy of `suggestedDayId()`** (with `lastTrainedDayId()`, `weekWindow()`, the spare of
  `careerWeekOf()`, `resolveWeek()`'s week and version filters). Change both.
- **sw.js knew a folded crew notification by its title, which is gone.** The server now says where a tap lands
  (`crew_push_due()` returns `url`: several things open the Inbox, one opens the Crew tab), and sw.js reads `d.url` first. Its title
  test is dead code now; the redesign may drop it.

## From Amir (stage155, LIVE 2026-12-08)

S54 of the redesign review. Amir, 2026-12-08: the switch starts **on** (*«روشن»*), and the words as he read them. The narration is
the header of `supabase/stage155_from_amir_push.sql`.

- **A fifth kind, `amir`, on unless switched off.** It carries his **week note** (from 09:00 on its week's first day, owed through that
  week; `push_week_note()`, the server's twin of `weekNoteNow()`: change both), his **answer** to a Mailbag question (when
  `crew_questions.answered_at` passes the mark; a tap opens the Crew tab for a crew member) and **a new cycle**: stage87's cycle
  notification now needs both switches, `cycle` and `amir`, and its body is the cycle's name (supersedes stage87's "no cycle name",
  on Amir's word).
- **The sender exists before the switch row**: the row is the redesign's job. It reads `push_me().kinds.amir` (absent = on) and
  writes `push_set({amir: false})`; `push_kind_list()` names `amir`.
- **One From Amir per run, the answer first**, and every one under the two-a-day cap.
- **The asker is not told twice**: while `amir` is on, the crew does not ring the asker with Amir's answer post.
- **The first sight of a phone is never a notification** (stage87's rule). The marks are `push_amir_seen`, short-lived like
  `push_cycle_seen`: out of `BACKUP_TABLES`, in the restore scripts' `SHORT_LIVED`, in `coach_erase_person()`'s list. Primed by hand
  on apply: 16 phones written down, nothing sent.
