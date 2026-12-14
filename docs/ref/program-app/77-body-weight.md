## ⚖️ Body weight (2026-12-14): one model for the Results card and the page

Amir, 2026-12-14, from his own account (four weigh-ins, 15–29 September, read on 14 December): the app said *"Average down 0.4 kg in 3
months"*, 7 days showed September, and the card drew raw readings while the page drew averages. Approved rules, then refined: *"14 days for
outdated readings and breaking the graph across gaps"*, *"both comparison averages must independently contain at least two readings"*,
*"Calculate rolling averages using the available history before applying the display filter"*. Data unchanged: `<id>_hab_wt`, one reading a
day, a delete a tombstone, synced as before, never scored. No server change. Checks: `scripts/headless/body-weight.js`, `records-weight.js` §7.

- **One model**, `wtModel(all, range)`, read by the page (`renderWeightScreen()`) and the card on Results (`weightCardHtml()`, three months).
  `wtAvgSeries()` is the 7-day rolling average on each day that has a reading, over the whole history, with how many readings it holds (`n`).
- **An average holds at least two readings** (`WT_MIN_AVG`): the 7-day average beside the newest reading (the 7 days ending today) is shown only
  then, else *Needs 2 weigh-ins in 7 days*; the line is drawn only through averages of two or more.
- **Outdated** after `WT_STALE_DAYS` = 14: *Last weighed 29 Sep · 11 weeks ago*, no 7-day average, no change, no range chips; the **last
  active period** (`wtPeriodHtml()`) with its own dates and count, and its chart. The card says the same.
- **Gaps**: readings more than `WT_GAP_DAYS` = 14 apart are two active periods; no line or fill crosses between them.
- **Ranges** (7 days, 1 month, 3 months) are the days ending today; fewer than two readings in one says so (*No weigh-ins in the last 7
  days.*, *Only 1 weigh-in in the last month.*) and never draws older readings.
- **The change** (`wtChangeText()`): two dated 7-day averages, each of two readings or more, in one active period: *7-day average 77.6 kg on
  14 Dec, 0.8 kg lower than on 22 Sep*. Grey, never red or green: goals differ.
- **The chart** (`wtChartHtml()`): time across the whole range (a missing week is space), dots the weigh-ins (the newest ringed), the line and
  its light fill the average, all in the recovery lilac; three weight labels and three dates on the page, two dates on the card. Positions are
  inline and the dots centred by transform: i18n.js mirrors left and right in style sheets, and a chart is drawn left to right in both languages.
- **Logging**: *Today's weight*; once logged, the reading, *Logged today* and *Edit* (the box with today's number, *Save* writes it again).
- **History**: *Every reading* as a List (delete two taps, Delete all) or a Calendar (`wtHistoryHtml()`): 13 weeks Monday to Sunday ending at the
  newest reading's week, each row named by its Monday's date, weighed days lilac, a tap shows that day's reading.
- **Strength for your size** keeps its calculation and says the weigh-in it divides by (`wtUsingHtml()`: *Using 92.4 kg from 29 Sep*, and how
  long ago when outdated) on the Body weight page, the Personal records hero and the course's *× body weight*.
- Farsi: `scripts/i18n/fa/99-body-weight.json`, reviewed by Codex on 2026-12-14.
