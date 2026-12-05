## 📖 Your course in the Playbook: the lessons track, a lesson's page and the two new blocks (course move, step 6, 2026-12-05)

Rows LEARN-01, LEARN-02 and LOOK-13 of course/parity.json. Amir picked direction A, "Your course, in the Playbook". **Dormant for a programme with no `learn`**: no track host, no label,
no lesson markup, no key, and the Playbook's HTML is what the old template made (`learnOf()` is the one guard; `lessons-dormant` rebuilds the old template to prove it).

- **Content**: `learn` on the programme (SCHEMA.md): groups of lessons. A lesson is a library article's key (a string, or `{ slug, summary?, audience? }`) or a course-only article
  (`{ id, title, blocks, blocks_fa, ... }`, registered in `_libItems` as `course/<id>` by `lessonsPlan()`, so `openArticle()` opens it like any article). `lessonsPlan()` numbers them
  1..N across the groups and skips a key the published library does not hold. Farsi: `_lz(o, key)` reads the `_fa` twin on a Farsi phone (faTwins() has usually put it there already);
  a course-only lesson's `blocks_fa` is a whole list, which faTwins() cannot swap, so `lessonsPlan()` picks it itself; a library article is already Farsi from `get_library()`'s `fa` copy.
- **The track** (`paintLessonTrack()`, host `#pb-course`): *Your course* header (`.lib-sec`) with *N of T read* and a thin bar (`.lz-bar`); a cover (`.pb-cover.lz-cover`) for the first unread
  lesson (*Next · Lesson N · group*, the title, minutes; the group's `banner`, else its category's banner, else no picture; all read, it says so and opens Lesson 1 again); then the groups
  (`.lz-grp`, one line: *n · title · x of y*, `aria-expanded`): the one holding the next lesson is open, the rest open in place (`lessonGroupToggle()`). A lesson is a `.pb-row`
  (*N.* title, minutes, the summary in `.sr-for`, *For: audience* only when it has one), a tick on a read one (an inline stroke SVG, `role="img"`), a *Next* tag on the next one.
  `renderPlaybook()` writes the host above a small *All Playbook articles* label and the whole Playbook, and **repaints the track at every visit** (its own `_playbookRendered` cache would freeze
  the ticks); `lessonMarkRead()` repaints it too.
- **A lesson's page** (`openLesson()` then `openArticle(key, { lesson: { n, total, group } })`; a plain `openArticle(key)` is unchanged): the eyebrow reads *Your course · Lesson N of T*, the
  group sits beside the minutes, and after the blocks `lessonFoot()` adds a sentinel, the quiet *Lesson read* line (hidden until read) and, except on the last lesson, the *Next lesson* door
  (`.hrow.lz-nextrow`, `lessonNext()`). Back is the article's own (`arBack()` to the Library, which repaints).
- **Read state**: the athlete's own `<id>_lessons` = `{ "<key>": "<ISO at>" }` (`lessonsLoad()`, `lessonsSave()`, `lessonMarkRead()`), synced like every `<id>_` key; the coach's preview keeps it in
  memory (`lessonsLoad.mem`). A lesson is read when an `IntersectionObserver` sees the sentinel (`lessonWatchEnd()`; so a lesson shorter than the screen is read the moment it opens) or when
  *Next lesson* is tapped. `mergeStoredValue()` has a `_lessons` branch: the union of keys, the EARLIER `at` winning one both phones have. No tombstones: a read lesson is never un-read.
- **Two new article blocks** (`renderArticleBlocks()`, SCHEMA.md → *Article block types*): `ol` (`<ol class="ar-ol">`, a ring and a number from a CSS counter, Persian digits on a Farsi page) and
  `warn` (`.ar-warn`: a clay edge and tint from the colour set, the label in `--clay-ink`, default *Careful*). Everything goes through `esc()`: a `<img onerror>` in a text is shown as text.
- **Words**: the app's own words are in `scripts/i18n/fa/40-course-step6.json` (formal شما, drafts until Amir reads them). *Lesson read* (not *Read*, whose Farsi is a command) is the read line's
  and the tick's label.
- **Checks**: `scripts/headless/course-parity-step6.js` (`lessons-track`, `lesson-sections`, `lessons-dormant`, `lessons-merge`), merged into `course-parity.js`.
