# Nothing lost: the course's functions and their homes in `program.html`

**Step 1 of the course move** ([`docs/record/COURSE-MOVE-PLAN.md`](../docs/record/COURSE-MOVE-PLAN.md)).
Amir, 2026-12-01: *the first thing is for them not to lose any function they had.*

This folder is the definition of "done" for the move. Every function a course buyer or demo
visitor has today in `tennis/app/` is listed in [`inventory.md`](inventory.md) (277 of them, read line by
line from the code on 2026-12-01), and every one of those is covered by a row of [`parity.json`](parity.json)
(81 rows), with the place it will live in `program.html` and the checks that prove it works there. **The course moves only when
every row is green.** Each later step of the plan turns its rows green; none of them is finished
until its rows are.

## How to read a row

| Field | What it holds |
|---|---|
| `id` | A stable name, by area: `START-03`, `TEST-12`. Never renumbered; a removed function keeps its row as `drop`. |
| `covers` | The inventory ids this row answers for (`ST-10`, `TE-22`…). Every inventory id is covered; the script fails if one isn't. |
| `what` | What the buyer has today, in plain words. |
| `course` | Where it lives in the course app (`tennis/app/app.js` function, or the server function). |
| `home` | Where it will live in `program.html`: an existing function or section (`PA nn` = a section of `PROGRAM-APP.md`), or what gets built. |
| `status` | `exists` (`program.html` already does it), `upgrade` (it does part of it), `build` (it doesn't), `decide` (the two apps disagree and Amir chooses), `stays` (it stays where it is, outside the app: the level test on `/tennis/`), `dev` (not a buyer function: a developer mode or a leftover), `drop` (it goes, and only with Amir's word in `decided`). |
| `step` | The plan step (1 to 12) that delivers it. |
| `checks` | How it is proven, one or more. `test:<file>` is an existing test that already proves it in `program.html`. `parity:<name>` is a check in `scripts/headless/course-parity.js`, written in the row's step. `manual:<what to do>` is a person on a real phone, for things a headless browser can't hear or feel (a beep, the screen staying awake, installing). `file:<path>` is a file that must still exist (for `stays`). |
| `note` | Claude's remark, for example a proposal the row depends on. |
| `decided` | Amir's words, when a decision shaped the row (a `drop` always has one). |
| `verified` | For a `manual` row only: the date and who checked it. |

## When a row is green

A row is green when **every one of its checks is green**:
- `test:` — the test file exists, and passed on the last `--run`.
- `parity:` — the check is written and passed on the last `--run`.
- `manual:` — the row's `verified` holds a date and a name.
- `file:` — the file exists.

And by status: `drop` is green only with `decided`; `decide` is never green (it waits for Amir);
`dev` is green with no checks (it is listed so nothing is forgotten, not because a buyer uses it).

Anything else is red. Red is expected today: most rows wait for their step.

## How to run it

```
node scripts/course_parity.js           # checks the list itself and writes PARITY-STATUS.md
node scripts/course_parity.js --run     # also runs every check that can run (serve the repo first, see scripts/headless/lib.js)
```

The script refuses a list with a missing field, a duplicate id, an unknown status, a step outside
1–12, a `drop` with no `decided`, a check that names no test file or no known check, or an
inventory id that no row covers. It writes
[`PARITY-STATUS.md`](PARITY-STATUS.md): every row with its colour, then the count per step, so
anyone can see how far the move is. The last run's results are kept in
[`parity-results.json`](parity-results.json), so the status page can be rebuilt without a browser.

## Changing the list

- A function found later gets a new row, never a reuse of an old id.
- A row's `home` can change as the design changes; its `what` never shrinks to make a row easier.
- Turning a row to `drop` needs Amir's word, quoted in `decided`, with the date.
- The look rules the course app kept on every screen (Farsi digits, no emoji, no yellow, readable
  text, big enough targets, nothing sideways) are rows too (`LOOK-…`): a buyer would notice losing
  them.
