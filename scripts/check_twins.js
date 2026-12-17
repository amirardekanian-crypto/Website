/* ═══════════════════════════════════════════════════════════════════════════
   check_twins.js — logic that exists in BOTH coach.html and program.html.

   The dashboard re-implements some of the athlete app's rules (program.html is the offline PWA and stays
   self-contained, so a shared file was never an option). When one copy changes and the other does not, the
   coach and the athlete see different numbers and NOTHING ERRORS: the worst class of bug in this repo. The
   audit of 2026-10-10 (Content/COACH-AUDIT.md, TWIN-10) found that only rxOf(), the set-log grammar and the
   word lists were guarded. This guards the rest of the pairs it can run.

   How: each side's function is cut out of its HTML file by name (so an edit above it cannot make the check
   test the wrong region), compiled in its own sandbox, and driven with the SAME vectors. Any difference
   fails, and prints the input and both answers. A function that cannot be found fails too: a rename
   must come here, not be swallowed.

   Pairs (app / dashboard):
     exNameVariants, EX_ABBREV   / exNameVariantsC, EX_ABBREV_C   the four name tiers every exercise lookup uses. scripts/name_cases.json stores
                                                                  them for a few hundred names; the checker's Python norm_name() and its SQL
                                                                  (NORM_SQL, LOOSE_SQL) are held to the same file by test_check_program.py (TWIN-8)
     ceilAliasMap (matchRenamed) / ceilAliasMapC                  a renamed lift is one lift
     setSpine + spineFor         / spineIndexC + spineForC        a card finds its Spine entry (an exId is the entry or nothing), in the phone's
                                                                  view (approved entries) and the coach's (all), spineLensC()
     rpeTargetOn (+ dayRpe)      / rpeTarget + dayTargetC         the RPE target a logged set is judged against (REC-2): the week note's cap on
                                                                  every day of its week (2026-10-12), a lower day one off each end, the lower
                                                                  wins; dayRpe() (the app's lower-day pill) is that target on a lower day only
     cycleWeekInfo, weekNoteNow  / cycleWeekOnC, weekNoteOnC      the week a day falls in and the cycle's note for it (the app asks about today,
                                                                  the dashboard about the day a session was trained)
     inRetestWindow              / retestWindowOnC                the cycle's closing week, where a flagged retest keeps its own target (TST-4)
     sessionIsStale              / sessionIsStaleC                is a started session over (the live app snapshot's "in progress", TWIN-6)
     exTestSpec                  / exTestSpecC                    which values of a lift's `test` are a retest flag (TWIN-7)
     readinessS, readinessBase   / readinessSC, usualC            the check-in score and the athlete's usual (TWIN-3, TODAY-11)
     qmSets, isPrepBlockTitle    / qmSetsC, QM_PREP               what the Quality check counts
     qualityMix                  / qualityLensC + qualityDayC     one day card's chips, the 70% gate and the 12% cut included, in the phone's view
                                                                  (approved entries and qualities) and in the coach's (TWIN-9)
     the report writer in buildSessionData() + readinessPlanLine, readinessPlan
                                 / parseCheckinPlan, parseSessionEmail
                                 the WRITER of the check-in line and its READER (the email import). The writer is the
                                 app's real code, run as it stands, and its wording is pinned by golden strings below.
     assets/js/chips.js          coach.html's ?v= must change when the file does (TWIN-4)
     holdCount                   / get_profile() in SQL          Career Mode's weeks held in a row, Home's Hold Serve row: held to the cases
                                                                  in scripts/career/hold_cases.json here, and to the server's own loop by
                                                                  scripts/career/rehearse.mjs (PGlite)
     program.html careerLevelOf, careerFullLog, careerCheckin, careerEarly
                                 / career_level(), hab_xp() with career_paid_rules(), career_session_want() in SQL
                                 Career Mode phase 2 (the XP switch): the career's curve, the WORKOUT habit at 0 a day, a session's
                                 facts. Held to scripts/career/xp_cases.json, the server's answers (scripts/career/rehearse_switch.mjs)
     program.html careerMoves, careerRecPaid, awardId
                                 / career_measures(), career_evaluate(), career_award_xp(), career_award_id() in SQL, and career/achievements.toml
                                 Career Mode phase 3 (the catalogue switch), section 10: held to scripts/career/reward_cases.json (the server's answers,
                                 scripts/career/rehearse_catalogue.mjs) AND, for what those cases never cross, to a measure grown by hand, one a day, for every
                                 entry the phone decides and every tier. In index mode the toml, its seed script, the checker, the snapshot and coach.html come from the index too.
                                 careerRecPaid, careerRecPending, careerPaidAtDone (Home's Sessions with Amir): every finish adds 1, a plan day done again in its week included, as
                                 career_measures() counts every session since stage106, and keeps the +1 of a session of the same day still waiting for an answer.
     CAREER_SESSION_LIMIT, CAREER_SPARE_FROM, careerEarn (the cap and the spare)
                                 / career/rulebook.toml [fact.session_finished] and [fact.session_finished_early] limit, career_derive() in supabase/schema_snapshot.sql
                                 A plan day pays its session twice a training week (rulebook version 12), and one done twice covers it the next week (stage106).
     weightOf, setsMeasure, histBestSet, cycleBestSet, winText, cycleWins, estimateOneRM
                                 / career_w(), career_entry_sets(), career_win_gain(), career_derive() in SQL (supabase/stage72_weight_measures.sql)
                                 Career Mode's lift maths in a lift's OWN measure (kg, lb or plates, never compared), section 11: held to the cases written in this
                                 file (MEASURE_CASES), which scripts/career/rehearse_measures.mjs reads and holds the database to as well, on PGlite.

     unitWord                    / recUnitC (+ REC_UNIT_C)        a measure printed as a word ("plate", "plates", "lb", "kg"). They differed on a measure
                                                                  that is none of the three: the app printed it as stored, the dashboard said kg;
                                                                  the app says kg too since 2026-10-20.
     footprintOf                 / footprintOfC                   Footprint (#139, 2026-11-24): what a finished session left behind (big, normal or easy, its
                                                                  body areas, jumps, hard sets, new exercises, court around it), from recovery/footprint.toml
                                                                  as assets/js/recovery.js; the app's words at Done and the dashboard's "big day" pill. Section 12
     resolveWeek                 / resolveWeekC                   Weekly doses (course move step 2): a programme with `rx.weeks` / `day.weeks` as the plan of one week, and the
                                                                  same object back when it has none; planDaysC() counts days that share an id once. Section 13
     courseWeeksCore, courseCountOf (+ coursePausesOf, courseMainIds)
                                 / courseWeeksC, courseCountC (+ coursePausesC, courseMainIdsC)
                                                                  The course's 85% (course move step 9): the weeks of a run (pauses skipped), their main sessions, the count and
                                                                  its state; Home's row in the app, a buyer's row on the roster. Section 14

   Same name, NOT twins (they answer different questions, so do not make one the other's copy): daysSince (the app's returns null
   for a bad date, the dashboard's 9999, and they feed different screens), loadHistory, markNoteRead, histKey. And estimateOneRM in the
   two Farsi apps is held to the training app's by scripts/test_one_rm_copies.js, not here.

   Already guarded elsewhere (not repeated): rxOf/repCount/tempoDisplay (check_rx.js), the set-log grammar
   (check_setlog.js), the shared word lists (check_parity.py), the XP rules (check_xp_rules.py).

   Known, deliberate differences: none. (The dashboard's catalogue views count DRAFT entries on purpose, because a draft's cards are "waiting for
   you"; anything that predicts what an athlete sees reads the phone's view, spineLensC(): a video, a day card's qualities, and the Exercises tab's
   list of cards that show something else on a phone. A card that names its entry is that entry or nothing, on both sides: TWIN-1.)

   Wired into .githooks/pre-commit (guard 15), which sets CHECK_TWINS_INDEX=1 so it reads the STAGED files, the
   ones that will be committed, not whatever else is in the working tree. Run by hand:   node scripts/check_twins.js
   After editing assets/js/chips.js: bump ?v= in coach.html, then:   node scripts/check_twins.js --stamp
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';
// Everything below is compared in UTC, except the week of a day (section 4b): that one runs in several time zones, because the app used to read a
// cycle's date as a UTC midnight and the clock in local time, a day off west of Greenwich and an hour off on a clock-change day (fixed in pile C,
// 2026-10-11: both copies now count calendar days). Section 4b sets process.env.TZ for each zone and puts it back.
process.env.TZ = 'UTC';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), crypto = require('crypto'), cp = require('child_process');

// CHECK_TWINS_ROOT points the guard at another copy of the files (scripts/test_check_twins.js breaks one on purpose).
const ROOT = process.env.CHECK_TWINS_ROOT || path.join(__dirname, '..');
// CHECK_TWINS_INDEX=1 reads each file from git's index (what is staged), falling back to the working tree for a file
// that is not in it. The pre-commit hook sets it: a bumped ?v= left unstaged must not pass.
const FROM_INDEX = process.env.CHECK_TWINS_INDEX === '1';
function read(f) {
  if (FROM_INDEX) {
    try { return cp.execFileSync('git', ['show', ':' + f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 128 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n'); }
    catch (e) { /* not in the index: the working-tree copy */ }
  }
  return fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
}
// The career catalogue that scripts/career_seed.py builds from career/*.toml. Until 2026-12-01 section 10 held AA Proof (habits.html) to it; catalogueSeed() is kept for the next twin. In index mode BOTH sides must be what is staged:
// habits.html is read from the index above, so the seed script, the checker it imports, the snapshot the checker compares, coach.html (the checker reads its
// SPINE_PATTERNS and QM_IDS to hold a `patterns` key on The Upgrade and Double Up to the Spine's pattern list and their `qualities` key to its ten qualities, GAME-10) and every career/ file are cut out of the
// index too and the script is run on that copy. (Until 2026-10-18 it ran on the working tree, so a toml edited and not staged was held against a staged habits.html,
// or a staged toml against a stale working one, and the hook said the wrong thing either way.) A file that is not in the index is read from the working tree, as read().
// When the seed script refuses, SEED_WHY holds its own words (stderr): it refuses while scripts/check_career.py finds an error, and the checker also reads coach.html's SPINE_PATTERNS,
// so a pattern dropped from that list in coach.html is stopped here (guard 15 runs on a coach.html change; guard 20 does not) and the bail below must say that, not "could not run".
let SEED_WHY = '';
function catalogueSeed() {
  let root = ROOT, tmp = null;
  if (FROM_INDEX) {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-seed-'));
    const gitOut = (...a) => cp.execFileSync('git', a, { cwd: ROOT, maxBuffer: 128 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
    let names = [];
    try { names = gitOut('ls-files', 'career').toString('utf8').split('\n').map(s => s.trim()).filter(Boolean); } catch (e) { /* none: the seed script fails below, loudly */ }
    names.concat(['scripts/career_seed.py', 'scripts/check_career.py', 'supabase/xp_rules_snapshot.json', 'coach.html']).forEach(f => {
      let buf = null;
      try { buf = gitOut('show', ':' + f); } catch (e) { try { buf = fs.readFileSync(path.join(ROOT, f)); } catch (e2) { /* not there either */ } }
      if (!buf) return;
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
      fs.writeFileSync(path.join(tmp, f), buf);
    });
    root = tmp;
  }
  try {
    for (const py of ['python', 'python3']) {
      try { return JSON.parse(cp.execFileSync(py, ['-X', 'utf8', path.join(root, 'scripts', 'career_seed.py'), '--json'], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] })); }
      catch (e) { if (!SEED_WHY) SEED_WHY = String((e && e.stderr) || '').trim() || (e && e.code === 'ENOENT' ? py + ' was not found' : String((e && e.message) || e).split('\n')[0]); /* then the next name */ }
    }
    return null;
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
}
const A_SRC = read('program.html'), D_SRC = read('coach.html');
const STAMP_FILE = path.join(ROOT, 'scripts', 'twins_stamp.json');

let checks = 0;
const failures = [], chipsFailures = [];
function bail(msg) { console.error('check_twins: ' + msg); process.exit(2); }

/* ── cutting code out of an HTML file ─────────────────────────────────────── */
// A top-level function in these files closes with "}" in column 0 (or, for a one-liner, on its own line).
// A "}" in column 0 can also sit inside a template literal, so the first candidate that compiles is the end.
function fnSrc(src, name, file) {
  const m = new RegExp('^function ' + name + '\\(', 'm').exec(src);
  if (!m) bail(`${file}: could not find function ${name}(). Was it renamed or moved? Update scripts/check_twins.js with it.`);
  // A one-line function (`function pad2(n) { return … }`) is complete on its own line; searching on for a "}" in
  // column 0 would swallow the next function as well.
  const eol = src.indexOf('\n', m.index);
  const first = src.slice(m.index, eol < 0 ? src.length : eol);
  try { new vm.Script(first); return first; } catch (e) { /* a multi-line function */ }
  let end = m.index;
  for (;;) {
    end = src.indexOf('\n}', end + 1);
    if (end < 0) bail(`${file}: function ${name}() never closes`);
    const code = src.slice(m.index, end + 2);
    try { new vm.Script(code); return code; } catch (e) { /* keep looking */ }
  }
}
// A one-line statement, found by how it starts ("const READY_FOUR = ...").
function lineSrc(src, start, file) {
  const i = src.indexOf('\n' + start);
  if (i < 0) bail(`${file}: could not find the line starting "${start}". Update scripts/check_twins.js.`);
  const j = src.indexOf('\n', i + 1);
  return src.slice(i + 1, j);
}
// A multi-line `const NAME = [ … ];` at the left margin: the first ";" at a line end after which the text compiles.
function constSrc(src, name, file) {
  const i = src.indexOf('\nconst ' + name + ' = ');
  if (i < 0) bail(`${file}: could not find const ${name}. Update scripts/check_twins.js.`);
  let end = i + 1;
  for (;;) {
    end = src.indexOf(';\n', end + 1);
    if (end < 0) bail(`${file}: const ${name} never ends`);
    const code = src.slice(i + 1, end + 1);
    try { new vm.Script(code); return code; } catch (e) { /* keep looking */ }
  }
}
const fromA = (...names) => names.map(n => fnSrc(A_SRC, n, 'program.html'));
const fromD = (...names) => names.map(n => fnSrc(D_SRC, n, 'coach.html'));
function sandbox(pre, parts, exports) {
  const ctx = vm.createContext({ console });
  vm.runInContext([pre || ''].concat(parts).join('\n'), ctx, { filename: 'twins' });
  const out = {};
  exports.forEach(n => { out[n] = vm.runInContext(n, ctx); });
  out.ctx = ctx;
  return out;
}

/* ── comparing ────────────────────────────────────────────────────────────── */
const J = v => JSON.stringify(v === undefined ? '«undefined»' : v);
function same(label, input, a, d) {
  checks++;
  if (J(a) !== J(d)) failures.push(`${label}\n    input         ${J(input)}\n    program.html  ${J(a)}\n    coach.html    ${J(d)}`);
}
function expect(label, input, got, want) {
  checks++;
  if (J(got) !== J(want)) failures.push(`${label}\n    input    ${J(input)}\n    got      ${J(got)}\n    want     ${J(want)}`);
}
function run(name, fn) {
  const n0 = checks, f0 = failures.length + chipsFailures.length;
  fn();
  console.log(`  ${failures.length + chipsFailures.length === f0 ? 'ok  ' : 'FAIL'} ${name}  (${checks - n0} checks)`);
}

/* ── 1. the four name tiers ───────────────────────────────────────────────── */
const NAMES = ['Goblet Squat', 'goblet squat', 'DB Bench Press', 'Dumbbell Bench Press', 'Machine Leg Press', 'Leg Press Machine',
  'Leg Press (Machine)', 'Cossack Squat (Bodyweight)', 'Cossack Squat', "Farmer's Carry", 'Farmer’s Carry', 'Farmers Carry',
  'Pallof Press – Half Kneeling', 'Single-Leg RDL', 'Single Leg RDL', 'KB Swing', 'BB Back Squat', 'Barbell Back Squat', 'Café Squat',
  '  extra   spaces  ', '', null, undefined, 'تمرین اسکوات', 'A1: Squat', '3/4 Squat',
  'Bulgarian Split Squat (DB)', 'Bulgarian Split Squat (Dumbbell)', 'DB/KB Complex', 'Landmine Press (Half-Kneeling)', 'Hip Thrust - Banded',
  'Nordic Hamstring Curl', 'SKI ERG', 'Push-Up', 'Push Up', 'Pushup', 'Türkish Get-Up', 'Copenhagen Plank (Long Lever)',
  // every abbreviation a coach might plausibly add to one side only
  'EZ Bar Curl', 'EZ-Bar Skull Crusher', 'Ez Bar Curl', 'TRX Row', 'Trx Row', 'BW Squat', 'Bodyweight Squat', 'SL RDL', 'Single Leg RDL', 'DB RDL', 'KB Goblet Squat',
  'Kettlebell Goblet Squat', 'Smith Machine Squat', 'Cable Row', 'Cables Row', 'Band Pull-Apart', 'Barbell Bench Press', 'BB Bench Press', 'Trap Bar Deadlift', 'TB Deadlift'];
const A_NAMES = sandbox(null, [lineSrc(A_SRC, 'const EX_ABBREV =', 'program.html')].concat(fromA('normExName', 'exNameVariants', 'indexExNames', 'matchRenamed')),
  ['exNameVariants', 'matchRenamed', 'EX_ABBREV']);
const D_NAMES = sandbox(null, [lineSrc(D_SRC, 'const EX_ABBREV_C =', 'coach.html')].concat(fromD('normExNameC', 'exNameVariantsC', 'ceilAliasMapC')),
  ['exNameVariantsC', 'ceilAliasMapC', 'EX_ABBREV_C']);
run('exercise name tiers', () => {
  same('EX_ABBREV vs EX_ABBREV_C (the abbreviation table itself)', null, A_NAMES.EX_ABBREV, D_NAMES.EX_ABBREV_C);
  NAMES.forEach(n => same('exNameVariants vs exNameVariantsC', n, A_NAMES.exNameVariants(n), D_NAMES.exNameVariantsC(n)));
});

/* ── 1a. an assisted lift (trust fix 1, 2026-12-07) ─────────────────────────────── */
// Its weight is help: the app files no estimate for it and the dashboard draws no lift card for it. Both read the name alone.
const A_ASSIST = sandbox(null, fromA('assistedLift'), ['assistedLift']);
const D_ASSIST = sandbox(null, fromD('assistedLiftC'), ['assistedLiftC']);
run('assisted lift', () => {
  ['Machine Assisted Pull-Up', 'Band-Assisted Pull-Up', 'Assisted Dip', 'assisted chin-up', 'Pull-Up', 'Lat Pulldown', 'Self-Assisted Pistol', '', null, 'Assistance Row']
    .concat(NAMES.slice(0, 40)).forEach(n => same('assistedLift vs assistedLiftC', n, A_ASSIST.assistedLift(n), D_ASSIST.assistedLiftC(n)));
});

/* ── 1b. the shared name cases (TWIN-8) ──────────────────────────────────────── */
// scripts/name_cases.json stores each name and the four tiers the athlete app gives it. This proves the dashboard gives the same four and
// that the file is the app's CURRENT answer, so it cannot go stale. scripts/test_check_program.py then holds the programme checker's Python
// norm_name() and the recorded answers of its SQL (NORM_SQL, LOOSE_SQL) to the same file. After a deliberate change to the app's name rule:
//   node scripts/check_twins.js --write-names     (rewrites the names and tiers, keeps the SQL record)
//   python scripts/name_cases_sql.py              (then redo the SQL record, as it says)
const CASES_FILE = 'scripts/name_cases.json';
const CASES_ABOUT = 'Shared cases for the exercise-name rule (audit TWIN-8). `variants` = the four tiers program.html exNameVariants() gives each name '
  + '(written by: node scripts/check_twins.js --write-names). `sql` = what check_program.py NORM_SQL and LOOSE_SQL gave on the live database, recorded by '
  + 'scripts/name_cases_sql.py with a hash of the two strings. Held by scripts/check_twins.js (app, dashboard) and scripts/test_check_program.py (the checker).';
// Names that have tripped a rule before or would: curly apostrophes and dashes, accents, a degree sign, brackets, abbreviations, nothing but spaces, Persian.
const HARD_NAMES = ['Farmer’s Carry', 'Farmer‘s Carry', 'Farmerʼs Carry', 'Farmer´s Carry', 'Café Squat', 'Cafe Squat', 'Zürich Lunge', 'Ångström Press', 'Naïve Press',
  'Brøndby Row', 'Straße Squat', 'ÀÉÎ Squat', 'Pallof Press – Half Kneeling', 'Pallof Press - Half Kneeling', 'Half–Kneeling Press', 'Half-Kneeling Press', 'Push—Up',
  '45° Cut', '45 Cut', '45°Cut', '½ Squat', 'ﬁnger Walk', 'Squat™', 'Ｓｑｕａｔ', 'Squat (Bodyweight)', 'Squat (Bodyweight) ', 'Cossack Squat (Bodyweight) (Light)',
  'Leg Press (Machine) (Wide)', 'Hip Thrust – Banded (Light)', '(Bodyweight)', 'Squat (', 'Squat )', 'A (B) C (D)', '()', 'Machine', 'machine machine',
  'Machine Leg Press Machine', 'db', 'DB', 'Db Bb Kb', 'DB KB BB Complex', 'ez bar curl', ' ', '  ', '-', 'x', '10 Reps', '3/4 Squat', '1.5 Rep Squat',
  'تمرین اسکوات', 'Squat تمرین', 'تمرین Squat', 'Squat 💪', 'İ Squat', 'ǅ Squat', 'Back Squat\ttab', 'Back Squat\nnewline', "O'Brien Press", 'O’Brien Press'];
const WANT_NAMES = Array.from(new Set(NAMES.concat(HARD_NAMES).filter(n => typeof n === 'string')));
// The file's one format (scripts/name_cases_sql.py dump_cases() writes the same bytes): one name per line.
function dumpCases(c) {
  const one = (o, pad) => '{\n' + Object.keys(o).map(k => pad + JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(',\n') + '\n' + pad.slice(2) + '}';
  const s = c.sql;
  const sql = !s ? 'null' : '{\n    "recorded": ' + JSON.stringify(s.recorded) + ',\n    "sha": ' + JSON.stringify(s.sha) + ',\n    "rows": ' + one(s.rows, '      ') + '\n  }';
  return '{\n  "about": ' + JSON.stringify(c.about) + ',\n  "variants": ' + one(c.variants, '    ') + ',\n  "sql": ' + sql + '\n}\n';
}
run('shared name cases (scripts/name_cases.json)', () => {
  WANT_NAMES.forEach(n => same('exNameVariants vs exNameVariantsC (shared cases)', n, A_NAMES.exNameVariants(n), D_NAMES.exNameVariantsC(n)));
  let file = null;
  try { file = JSON.parse(read(CASES_FILE)); } catch (e) { /* reported below */ }
  checks++;
  if (!file || !file.variants) { failures.push(`${CASES_FILE} is missing or unreadable: run   node scripts/check_twins.js --write-names`); return; }
  checks++;
  if (J(Object.keys(file.variants)) !== J(WANT_NAMES)) failures.push(`${CASES_FILE} holds ${Object.keys(file.variants).length} names and this script lists ${WANT_NAMES.length}: run   node scripts/check_twins.js --write-names, then redo the SQL record (python scripts/name_cases_sql.py)`);
  WANT_NAMES.forEach(n => { if (n in file.variants) expect(`the tiers stored for a name are what the app gives (${CASES_FILE}); if the rule changed on purpose, run --write-names and redo the SQL record`, n, file.variants[n], A_NAMES.exNameVariants(n)); });
});

/* ── 2. a renamed lift is one lift ────────────────────────────────────────── */
// The app's ceilAliasMap() reads two helpers that touch the page; they are handed in here.
const A_ALIAS = sandbox('var __cur = [], __entries = [];\nfunction currentCycleNames() { return __cur; }\nfunction loadCeiling() { return __entries; }',
  [lineSrc(A_SRC, 'const EX_ABBREV =', 'program.html')].concat(fromA('normExName', 'exNameVariants', 'indexExNames', 'matchRenamed', 'ceilAliasMap')), ['ceilAliasMap']);
const ALIAS_CASES = [
  { current: ['Back Squat', 'Bench Press'], lifts: ['Barbell Back Squat', 'Back Squat', 'Bench Press'] },
  { current: ['Back Squat', 'Bench Press'], lifts: ['Back Squat', 'Bench Press'] },
  { current: ['Dumbbell Bench Press'], lifts: ['DB Bench Press'] },
  { current: ['Machine Leg Press'], lifts: ['Leg Press'] },
  { current: ['Leg Press', 'Machine Leg Press'], lifts: ['Leg Press Machine'] },                       // ambiguous target: hands off
  { current: ['Cossack Squat'], lifts: ['Cossack Squat (Bodyweight)', 'Cossack Squat (Light)'] },      // two orphans, one target: hands off
  { current: ['Trap Bar Deadlift'], lifts: ['Hex Bar Deadlift'] },                                    // no match
  { current: [], lifts: ['Anything'] },
  { current: ['Goblet Squat'], lifts: [] },
  { current: ['Farmer’s Carry', 'Single-Leg RDL'], lifts: ["Farmer's Carry", 'Single Leg RDL', 'Farmers Carry'] },
  { current: ['EZ Bar Curl'], lifts: ['EZ-Bar Curl'] },
];
run('renamed lifts (ceilAliasMap)', () => ALIAS_CASES.forEach(c => {
  vm.runInContext('__cur = ' + J(c.current) + '; __entries = ' + J(c.lifts.map(l => ({ lift: l }))) + ';', A_ALIAS.ctx);
  same('ceilAliasMap vs ceilAliasMapC', c, A_ALIAS.ceilAliasMap(), D_NAMES.ceilAliasMapC(c.lifts.map(l => ({ lift: l })), c.current));
}));

/* ── 3. a card finds its Spine entry ──────────────────────────────────────── */
const A_SPINE = sandbox('var SPINE = null, SPINE_BY_ID = {}, SPINE_IDX = [{}, {}, {}, {}];',
  [lineSrc(A_SRC, 'const EX_ABBREV =', 'program.html')].concat(fromA('normExName', 'exNameVariants', 'setSpine', 'spineFor')), ['setSpine', 'spineFor']);
const D_SPINE = sandbox(null, [lineSrc(D_SRC, 'const EX_ABBREV_C =', 'coach.html')].concat(fromD('normExNameC', 'exNameVariantsC', 'spineIndexC', 'spineForC', 'spineLensC')),
  ['spineIndexC', 'spineForC', 'spineLensC']);
// 'machine-leg-press' and 'cossack-bw' are DRAFTS: a phone is not served them, and 'leg-press' / 'cossack' are their approved loose twins.
const SPINE = [
  { id: 'goblet-squat', name: 'Goblet Squat', aliases: ['Dumbbell Goblet Squat'], status: 'approved' },
  { id: 'machine-leg-press', name: 'Machine Leg Press', aliases: [], status: 'draft' },
  { id: 'leg-press', name: 'Leg Press', aliases: [], status: 'approved' },
  { id: 'db-bench', name: 'Dumbbell Bench Press', aliases: ['DB Bench'], status: 'approved' },
  { id: 'cossack', name: 'Cossack Squat', aliases: [], status: 'approved' },
  { id: 'cossack-bw', name: 'Cossack Squat (Bodyweight)', aliases: [], status: 'draft' },
  { id: 'farmers-carry', name: "Farmer's Carry", aliases: [], status: 'approved' },
  { id: 'push-up', name: 'Push-Up', aliases: ['Pushup'], status: 'approved' },
];
const LOOKUPS = [['Goblet Squat', ''], ['goblet squat', ''], ['Dumbbell Goblet Squat', ''], ['DB Goblet Squat', ''], ['Machine Leg Press', ''],
  ['Leg Press Machine', ''], ['Leg Press', ''], ['Leg Press (Machine)', ''], ['Cossack Squat (Bodyweight)', ''], ['Cossack Squat', ''],
  ['Cossack Squat (Light)', ''], ['Farmers Carry', ''], ['DB Bench Press', ''], ['Dumbbell Bench', ''], ['Push Up', ''], ['Pushup', ''], ['Unknown Lift', ''],
  ['', ''], [null, null], [undefined, undefined], ['Goblet Squat', 'machine-leg-press'], ['Goblet Squat', 'nonexistent'], ['xxx', 'db-bench'], ['', 'cossack'],
  ['Machine Leg Press', 'machine-leg-press'], ['Leg Press (Machine)', 'machine-leg-press'], ['Machine Leg Press', ''], ['Machine Leg Press', 'leg-press'],
  ['Cossack Squat (Bodyweight)', 'cossack-bw'], ['Cossack Squat (Bodyweight)', ''], ['Cossack Squat', 'cossack-bw'], ['Leg Press', 'machine-leg-press']];
run('Spine lookup (spineFor)', () => {
  const found = {};
  ['phone', 'coach'].forEach(view => {
    const phone = view === 'phone';
    // The phone is served approved entries only; the coach's view counts the drafts too.
    A_SPINE.setSpine(SPINE.filter(e => !phone || e.status === 'approved'));
    const lens = D_SPINE.spineLensC(SPINE, phone);
    LOOKUPS.forEach(([name, exId]) => {
      const a = A_SPINE.spineFor(name, exId), d = D_SPINE.spineForC(lens.idx, name, exId, lens.byId);
      same('spineFor vs spineForC (' + view + ' view)', { name, exId }, a ? a.id : null, d);
      found[view + '|' + name + '|' + exId] = d;
    });
  });
  // The rule, pinned by hand (TWIN-1): a card that names its entry is that entry, or nothing.
  expect('a card on a DRAFT shows nothing on the phone, not its approved loose twin', 'Machine Leg Press / machine-leg-press (draft)', found['phone|Machine Leg Press|machine-leg-press'], null);
  expect('and the coach\'s view finds the draft', 'Machine Leg Press / machine-leg-press', found['coach|Machine Leg Press|machine-leg-press'], 'machine-leg-press');
  expect('an exId the Spine does not have is no entry, whatever the name says', 'Goblet Squat / nonexistent', [found['phone|Goblet Squat|nonexistent'], found['coach|Goblet Squat|nonexistent']], [null, null]);
  expect('an exId wins over a name that belongs to another entry', 'Goblet Squat / machine-leg-press', [found['phone|Goblet Squat|machine-leg-press'], found['coach|Goblet Squat|machine-leg-press']], [null, 'machine-leg-press']);
  expect('with no exId a name is still found by its tiers', 'Machine Leg Press', [found['phone|Machine Leg Press|'], found['coach|Machine Leg Press|']], ['leg-press', 'machine-leg-press']);
  // The phone has no Spine until it loads: it answers null, never throws.
  expect('spineFor before the Spine loads', 'SPINE = null', vm.runInContext('SPINE = null; spineFor("Goblet Squat", "")', A_SPINE.ctx), null);
});

/* ── 4. the RPE target a logged set is judged against (REC-2): the week note, a lower day ─────── */
// The app's rpeTargetOn() colours the sets (paintWeekTargets(), rpeTargetOf()); its dayRpe() is the same target drawn as the "RPE 8 → 7 today" pill,
// on a lower day only. The dashboard's dayTargetC() judges a session's sets (compareExercise()); '' on the app's side is "nothing moved it".
const A_RPE = sandbox(null, [lineSrc(A_SRC, 'const READY_BASE_N', 'program.html')].concat(fromA('rpeTargetOn', 'dayRpe')), ['rpeTargetOn', 'dayRpe']);
const D_RPE = sandbox(null, fromD('rpeTarget', 'dayTargetC'), ['rpeTarget', 'dayTargetC']);
const WRITTEN = ['8', 8, '7-8', '7–8', '7 - 8', '6', 6, '6-7', '5', '5-6', '9', '10', '8.5', '7.5-8', '@8', '9-10', '', null, undefined, 'easy', '7-9', '6.5', '10-10'];
// The week note's rpeCap (else its rpeDrop) lowers the target on EVERY day of its week (Amir, 2026-10-12: "colour against the cap in those weeks");
// a lower day takes one off each end; the lower of the two wins, never under 6 and never above what was written. A drop of 0, null or none is a normal day.
const NOTES = [null, { text: 'n' }, { text: 'n', rpeCap: 7 }, { text: 'n', rpeCap: 6 }, { text: 'n', rpeCap: 5 }, { text: 'n', rpeCap: 9 }, { text: 'n', rpeDrop: 1 },
  { text: 'n', rpeDrop: 2 }, { text: 'n', rpeDrop: 0 }, { text: 'n', rpeCap: 7, rpeDrop: 1 }, { text: 'n', setsDrop: 1 }, { text: 'n', rpeCap: '7' }, { text: 'n', rpeCap: 'x' },
  { text: 'n', rpeDrop: '1' }, { text: 'n', rpeCap: 8.5 }, { text: 'n', rpeCap: 10 }];
const DROPS = [0, 1, 2, undefined, null];
const dLabel = (w, drop, note) => { const r = D_RPE.dayTargetC(D_RPE.rpeTarget(w), drop, note); return r && r.written !== undefined ? r.label : ''; };
run('the RPE target (rpeTargetOn, dayRpe), on a normal and a lower day, with and without a week note', () => WRITTEN.forEach(w => DROPS.forEach(drop => NOTES.forEach(note => {
  const input = { written: w, drop, note };
  same('rpeTargetOn vs dayTargetC', input, A_RPE.rpeTargetOn(w, drop, note), dLabel(w, drop, note));
  if (drop) same('dayRpe vs dayTargetC (a lower day: the pill is the target)', input, A_RPE.dayRpe(w, drop, note), dLabel(w, drop, note));
  else expect('dayRpe is empty on a normal day (no pill; the note moves only the colours)', input, A_RPE.dayRpe(w, drop, note), '');
}))));
// Pinned answers on both sides: same() only sees drift, and the two copies going back to the old rule together would pass it.
run('the RPE target, pinned', () => {
  const cap7 = { text: 'n', rpeCap: 7 }, drop1 = { text: 'n', rpeDrop: 1 }, sets1 = { text: 'n', setsDrop: 1 };
  [['8', 0, cap7, '7', 'a normal day in a week capped at 7: an 8 is judged against 7'],
   ['9', 0, drop1, '8', 'a normal day in a week one RPE lower: a 9 is judged against 8'],
   ['8', 0, sets1, '', 'a week that only drops a set leaves the RPE alone'],
   ['8', undefined, null, '', 'no drop and no note: the card as written'],
   ['9', 1, cap7, '7', 'a lower day in a capped week: the lower of 8 and 7'],
   ['8', 1, null, '7', 'a lower day alone: one off'],
   ['6', 0, { text: 'n', rpeCap: 5 }, '', 'a cap under 6 stops at 6'],
  ].forEach(([w, drop, note, want, label]) => {
    expect('rpeTargetOn: ' + label, { written: w, drop, note }, A_RPE.rpeTargetOn(w, drop, note), want);
    expect('dayTargetC: ' + label, { written: w, drop, note }, dLabel(w, drop, note), want);
    expect('dayRpe: ' + label, { written: w, drop, note }, A_RPE.dayRpe(w, drop, note), drop ? want : '');
  });
  const t = D_RPE.rpeTarget('8');
  expect('dayTargetC hands back the written target itself when nothing moves it', { written: '8', drop: undefined, note: null }, D_RPE.dayTargetC(t, undefined, null) === t, true);
});

/* ── 4b. the week a day falls in, and the note for it (WORK-11) ────────────── */
// The app reads the clock (cycleWeekInfo / weekNoteNow ask about TODAY); the dashboard is told the day (cycleWeekOnC / weekNoteOnC: the day a
// session was trained). So the app's functions run in a sandbox whose clock is set to LOCAL NOON of each day in turn, in the time zone being tested.
// The closing week (inRetestWindow / retestWindowOnC, TST-4) rides along: the app reads it from the cycle in DATA, so each cycle is put there in turn.
const D_WEEK = sandbox(null, [lineSrc(D_SRC, 'const RETEST_WINDOW_DAYS_C =', 'coach.html')].concat(fromD('dayNumC', 'cycleWeekOnC', 'weekNoteOnC', 'retestWindowOnC')),
  ['cycleWeekOnC', 'weekNoteOnC', 'retestWindowOnC']);
function appWeekAt(dayIso) {
  const [y, m, d] = dayIso.split('-').map(Number);
  const noon = new Date(y, m - 1, d, 12, 0, 0).getTime();      // local noon of that calendar day, in the zone under test (process.env.TZ)
  const Fixed = class extends Date { constructor(...a) { if (a.length) super(...a); else super(noon); } static now() { return noon; } };
  const ctx = vm.createContext({ console, Date: Fixed });
  vm.runInContext(['var DATA = null;', lineSrc(A_SRC, 'const RETEST_WINDOW_DAYS =', 'program.html')]
    .concat(fromA('cycleDayNo', 'todayDayNo', 'cycleWeekInfo', 'weekNoteNow', 'currentCycle', 'inRetestWindow')).join('\n'), ctx);
  const inWindow = vm.runInContext('inRetestWindow', ctx);
  return { info: vm.runInContext('cycleWeekInfo', ctx), note: vm.runInContext('weekNoteNow', ctx),
    retest: c => { ctx.DATA = { cycles: [c], currentCycleIndex: 0 }; return inWindow(); } };
}
// The athletes' clocks: UTC, the Americas (west of Greenwich, where the app was a day early), Europe, Iran, and the two southern zones that change their
// clocks inside the days below (Sydney on 4 Oct, Auckland on 27 Sep). New York and Europe change theirs inside the spring and autumn ranges.
const WEEK_ZONES = ['UTC', 'America/Los_Angeles', 'America/New_York', 'America/Sao_Paulo', 'Europe/London', 'Asia/Tehran', 'Australia/Sydney', 'Pacific/Auckland'];
const WEEK_CYCLES = [
  { startDate: '2026-09-01', endDate: '2026-10-06', weekNotes: { '1': { text: 'w1', rpeCap: 7 }, '3': { text: 'w3', rpeDrop: 1 }, '5': { text: 'w5', rpeCap: 6 } } },
  { startDate: '2026-09-01', endDate: '2026-09-29', weekNotes: { first: { text: 'first', rpeDrop: 1 }, last: { text: 'last', rpeCap: 6 } } },
  { startDate: '2026-09-01', endDate: '2026-09-29', weekNotes: { first: { text: 'first' }, '1': { text: 'a numeric key wins', rpeCap: 8 }, last: { text: 'last' } } },
  { startDate: '2026-09-01', endDate: '2026-09-08', weekNotes: { first: { text: 'one week', rpeCap: 7 }, last: { text: 'also last' } } },
  { startDate: '2026-09-01', endDate: '2026-09-08', weekNotes: { last: { text: 'only a last note, in a one-week cycle', rpeCap: 7 } } },
  { startDate: '2026-09-01', weekNotes: { first: { text: 'no end date' } } },
  { weekNotes: { first: { text: 'no dates' } } },
  { startDate: '2026-09-01', endDate: '2026-10-06' },
  { startDate: 'not a date', endDate: '2026-10-06', weekNotes: { first: { text: 'x' } } },
  { startDate: '2026-10-06', endDate: '2026-09-01', weekNotes: { first: { text: 'end before start' } } },
  { startDate: '2026-09-01', endDate: '2026-10-06', weekNotes: { '2': { title: 'no text' }, '4': { text: '' } } },
  { startDate: '2026-02-23', endDate: '2026-03-30', weekNotes: { '1': { text: 'across a month' }, last: { text: 'z' } } },
  { startDate: '2026-09-01', endDate: '2026-10-13', weekNotes: { '6': { text: 'six weeks', rpeCap: 7 } } },
  { startDate: '2026-03-01', endDate: '2026-04-05', weekNotes: { '1': { text: 'across the spring clock changes', rpeCap: 7 }, '4': { text: 'w4' }, last: { text: 'last' } } },
  { startDate: '2026-10-05', endDate: '2026-11-09', weekNotes: { first: { text: 'across the autumn clock changes' }, '4': { text: 'w4', rpeDrop: 1 } } },
  { startDate: '2026-09-01', endDate: 'soon', weekNotes: { first: { text: 'an end date that cannot be read' } } },
  null, undefined, {}];
const WEEK_DAYS = []; for (let n = -4; n <= 46; n++) WEEK_DAYS.push(new Date(Date.UTC(2026, 7, 29 + n)).toISOString().slice(0, 10));
// the spring clock changes (20 Feb to 12 Apr) and the autumn ones (20 Oct to 12 Nov)
for (let n = 0; n < 52; n++) WEEK_DAYS.push(new Date(Date.UTC(2026, 1, 20 + n)).toISOString().slice(0, 10));
for (let n = 0; n < 24; n++) WEEK_DAYS.push(new Date(Date.UTC(2026, 9, 20 + n)).toISOString().slice(0, 10));
// The dashboard returns { wk } on a note; the app also returns its `key` ('first' | 'last' | 'week'), which the dashboard does not need.
const noteView = n => n && { text: n.text, title: n.title, setsDrop: n.setsDrop, rpeDrop: n.rpeDrop, rpeCap: n.rpeCap, wk: n.wk };
WEEK_ZONES.forEach(zone => run(`week of a day, its note and the retest window (cycleWeekInfo / weekNoteNow / inRetestWindow), the athlete's clock in ${zone}`, () => {
  process.env.TZ = zone;
  try {
    WEEK_DAYS.forEach(day => {
      const app = appWeekAt(day);
      WEEK_CYCLES.forEach(c => {
        same(`cycleWeekInfo vs cycleWeekOnC (${zone})`, { cycle: c, day, zone }, app.info(c), D_WEEK.cycleWeekOnC(c, day));
        same(`weekNoteNow vs weekNoteOnC (${zone})`, { cycle: c, day, zone }, noteView(app.note(c)), noteView(D_WEEK.weekNoteOnC(c, day)));
        same(`inRetestWindow vs retestWindowOnC (${zone})`, { cycle: c, day, zone }, app.retest(c), D_WEEK.retestWindowOnC(c, day));
      });
    });
  } finally { process.env.TZ = 'UTC'; }
}));

/* ── 4c. is a started session over? (TWIN-6) ───────────────────────────────── */
// "On another calendar day AND more than six hours old". Run on two clocks: mid-afternoon, and just after midnight, where a session
// started at 23:30 is only 2.5 hours old and must still be live.
function appStaleAt(nowIso) {
  const now = new Date(nowIso).getTime();
  const Fixed = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  const ctx = vm.createContext({ console, Date: Fixed });
  vm.runInContext([lineSrc(A_SRC, 'const SESSION_GRACE_MS =', 'program.html')].concat(fromA('sessionIsStale')).join('\n'), ctx);
  const dctx = vm.createContext({ console, Date: Fixed });
  vm.runInContext([lineSrc(D_SRC, 'const SESSION_GRACE_MS_C =', 'coach.html')].concat(fromD('sessionIsStaleC')).join('\n'), dctx);
  return { app: vm.runInContext('sessionIsStale', ctx), dash: vm.runInContext('sessionIsStaleC', dctx), now };
}
run('is a started session over (sessionIsStale)', () => ['2026-10-11T14:00:00Z', '2026-10-11T02:00:00Z', '2026-10-11T00:05:00Z', '2026-10-11T23:50:00Z'].forEach(nowIso => {
  const c = appStaleAt(nowIso);
  const OFFSETS_MIN = [0, -1, -30, -120, -300, -359, -360, -361, -420, -600, -900, -1500, -1799, -1801, -3000, -10000, 60, 600, -100000];
  const stamps = OFFSETS_MIN.map(m => new Date(c.now + m * 60000).toISOString()).concat([null, undefined, '', 'junk', '2026-10-11', '2026-10-10', '2026-10-10T23:30:00Z', '2026-10-11T00:30:00Z', 0, false]);
  stamps.forEach(s => same('sessionIsStale vs sessionIsStaleC', { now: nowIso, stamp: s }, c.app(s), c.dash(s)));
}));

/* ── 4d. which values of `test` are a retest flag (TWIN-7) ──────────────────── */
const A_TEST = sandbox(null, [lineSrc(A_SRC, 'const ONE_RM_MAX_EFFECTIVE =', 'program.html'), lineSrc(A_SRC, 'const DEFAULT_TEST_REPS =', 'program.html')].concat(fromA('exTestSpec')), ['exTestSpec']);
const D_TEST = sandbox(null, [lineSrc(D_SRC, 'const DEFAULT_TEST_REPS_C =', 'coach.html')].concat(fromD('exTestSpecC')), ['exTestSpecC']);
const TEST_VALUES = [true, false, 'true', '5RM', '5rm', '5 RM', '3RM', '1RM', '10RM', '11RM', '0RM', '00RM', '05RM', '5RM ', ' 5RM', '5RMx', 5, 0, 10, 11, null, undefined, '', ' ', {}, [], ['5RM'],
  'heavy', 'test', 'AMRAP', '8-10RM', '5RM\n', '١٠RM', '2.5RM', '-3RM', '5 rm', '5\trm'];
run('retest flag (exTestSpec)', () => TEST_VALUES.forEach(v => same('exTestSpec vs exTestSpecC', v, A_TEST.exTestSpec({ test: v }), D_TEST.exTestSpecC({ test: v }))));
same('exTestSpec vs exTestSpecC on no exercise', null, A_TEST.exTestSpec(null), D_TEST.exTestSpecC(null));

/* ── 4e. the check-in score and the athlete's usual (TWIN-3, TODAY-11) ───────── */
const A_USUAL = sandbox('var HIST = null;', [lineSrc(A_SRC, 'const READY_FOUR =', 'program.html'), lineSrc(A_SRC, 'const READY_BASE_N =', 'program.html')].concat(fromA('readinessS', 'readinessBase')), ['readinessS', 'readinessBase']);
const D_USUAL = sandbox(null, [lineSrc(D_SRC, 'const READY_FOUR_C =', 'coach.html'), lineSrc(D_SRC, 'const READY_BASE_N_C =', 'coach.html')].concat(fromD('readinessSC', 'usualC')), ['readinessSC', 'usualC']);
const ANSWERS = [{ sleep: 4, energy: 4, stress: 4, overall: 4, soreness: 3 }, { sleep: 1, energy: 5, stress: 3, overall: 2, soreness: 5 }, { sleep: 5, energy: 5, stress: 5, overall: 5 },
  { sleep: 3, energy: 3, stress: 3, overall: 3, soreness: 1 }, { sleep: 0, energy: 3, stress: 3, overall: 3 }, { sleep: 6, energy: 3, stress: 3, overall: 3 }, { sleep: 3, energy: 3, stress: 3 },
  { sleep: '4', energy: '4', stress: '3', overall: '2' }, { sleep: 2.5, energy: 3, stress: 3.5, overall: 4 }, { skipped: true, sleep: 4, energy: 4, stress: 4, overall: 4 }, {}, null, undefined,
  { sleep: null, energy: 4, stress: 4, overall: 4 }, { sleep: 'x', energy: 4, stress: 4, overall: 4 }, { sleep: 4, energy: 4, stress: 4, overall: 4, composite: 1 }];
run('check-in score (readinessS)', () => ANSWERS.forEach(r => same('readinessS vs readinessSC', r, A_USUAL.readinessS(r), D_USUAL.readinessSC(r))));
// REC-2 (2026-12-08): S is sleep and energy only; red at sleep or energy 1 (not stress or overall); amber 1.0 under the athlete's usual.
// A new check-in has three answers; an old one still carries stress and overall, which now change nothing.
run('check-in verdict (readinessPlan), REC-2 sleep + energy', () => {
  const A_PLAN = sandbox('var HIST = null;', ['READY_AMBER_S', 'READY_FOUR', 'READY_BASE_N'].map(k => lineSrc(A_SRC, 'const ' + k, 'program.html')).concat(fromA('readinessS', 'readinessPlan')), ['readinessS', 'readinessPlan']);
  const CASES = [
    ['a new 3-answer check-in', { sleep: 4, energy: 4, soreness: 3 }, null, 'green', 4],
    ['an old 5-answer check-in, same S', { sleep: 4, energy: 4, soreness: 3, stress: 1, overall: 1 }, null, 'green', 4],
    ['red by sleep 1', { sleep: 1, energy: 5, soreness: 5 }, null, 'red', 3],
    ['red by energy 1', { sleep: 5, energy: 1, soreness: 5 }, null, 'red', 3],
    ['not red when only stress is 1 (old row)', { sleep: 4, energy: 4, soreness: 4, stress: 1, overall: 4 }, null, 'green', 4],
    ['not red when only overall is 1 (old row)', { sleep: 4, energy: 4, soreness: 4, stress: 4, overall: 1 }, null, 'green', 4],
    ['amber by the 1.0 gap (S 3 against a usual of 4)', { sleep: 3, energy: 3, soreness: 4 }, 4, 'amber', 3],
    ['not amber at 0.75 under the usual (S 3.25 against 4)', { sleep: 3, energy: 3.5, soreness: 4 }, 4, 'green', 3.25],
    ['amber at S 2.5', { sleep: 2, energy: 3, soreness: 4 }, null, 'amber', 2.5],
    ['red at S 2.0', { sleep: 2, energy: 2, soreness: 4 }, null, 'red', 2],
  ];
  CASES.forEach(([label, r, base, level, score]) => {
    const got = A_PLAN.readinessPlan(r, base);
    expect('readinessPlan: ' + label, { r, base }, { level: got.level, score: got.score }, { level, score });
    same('readinessS vs readinessSC: ' + label, r, A_USUAL.readinessS(r), D_USUAL.readinessSC(r));
  });
});
// The usual: the app reads the phone's history (newest first, each row's `ready`); the dashboard is handed the scores newest first.
const HISTORIES = [[], [4], [4, 4, 4, 4], [4, 4, 4, 4, 4], [3, 4, 5, 3, 4, 5], [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 5, 5, 5, 5], [5, 5, 5, 5, 5, 1, 1, 1, 1, 1, 1, 1],
  [2.5, 3.25, 4, 4.75, 3], [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 1], [3, 3, 3, 3, 3.5]];
run('the athlete\'s usual (readinessBase)', () => HISTORIES.forEach(h => {
  vm.runInContext('HIST = ' + J(h.map(s => ({ ready: { sleep: s, energy: s, stress: s, overall: s } }))), A_USUAL.ctx);
  same('readinessBase vs usualC', h, A_USUAL.readinessBase(), D_USUAL.usualC(h));
  // answered and unanswered check-ins mixed: the app skips a row it cannot score
  vm.runInContext('HIST = ' + J([{ ready: null }, { ready: { skipped: true } }].concat(h.map(s => ({ ready: { sleep: s, energy: s, stress: s, overall: s } })))), A_USUAL.ctx);
  same('readinessBase (with unanswered rows) vs usualC', h, A_USUAL.readinessBase(), D_USUAL.usualC(h));
}));

/* ── 5. what the Quality check counts ─────────────────────────────────────── */
const A_QM = sandbox(null, fromA('qmSets', 'isPrepBlockTitle'), ['qmSets', 'isPrepBlockTitle']);
const D_QM = sandbox(null, [lineSrc(D_SRC, 'const QM_PREP =', 'coach.html')].concat(fromD('qmSetsC')), ['qmSetsC', 'QM_PREP']);
const RXS = [{ sets: 3 }, { sets: '4' }, {}, { time: '30:00' }, { time: '30 min' }, { time: '90 s' }, { time: '10' }, { time: '5' }, { time: '0' },
  { dose: { kind: 'time', value: '20 min' } }, { dose: { kind: 'reps', value: '8' } }, { time: 'abc' }, null, undefined, { sets: 'x', time: '12 min' },
  { time: '1:30' }, { time: '2.5 min' }, { sets: 0, time: '45 min' }, { time: '60 sec' }, { time: '2 minutes' }];
// Each prep word alone (so dropping one from a single side shows), and the words a coach might add to one side only.
const TITLES = ['Warm-Up', 'Warmup', 'WARM UP', 'Warm', 'Cool', 'Cooldown', 'Cool-down', 'Prime', 'Prep', 'Mobility', 'Activation', 'Activation & Prep',
  'Dynamic Mobility', 'Primary', 'Strength', 'Power', 'Core', 'Plyometrics', 'Accessory', 'Conditioning Circuit', 'Shoulder Prep', 'PREPARATION', '',
  null, undefined, 'Speed & Agility', 'Finisher', 'Stretch', 'Stretching', 'Recovery', 'Rehab', 'Prehab', 'Release', 'Foam Rolling', 'Breathing',
  'Flow', 'Primer', 'Activate', 'Mobilise', 'Mobilize', 'Flexibility', 'Reset', 'Priming'];
run('Quality check (sets, prep blocks)', () => {
  RXS.forEach(rx => same('qmSets vs qmSetsC', rx, A_QM.qmSets(rx), D_QM.qmSetsC(rx)));
  TITLES.forEach(t => same('isPrepBlockTitle vs QM_PREP', t, A_QM.isPrepBlockTitle(t), D_QM.QM_PREP.test(t || '')));
});

/* ── 5a. a block that names its family (block.family, 2026-12-13) ──────────── */
// The app notes each block's family against its title as the data loads (noteBlockFamilies()), and isPrepBlockTitle() answers from that note;
// the dashboard reads the block itself (qmPrepBlock()). The same block must be a warm-up, or not, in both: a family wins over the title's words.
const A_FAM = sandbox(null, ['var BLOCK_FAMILIES', 'var PREP_FAMILIES', 'var FAMILY_TITLES'].map(k => lineSrc(A_SRC, k + ' =', 'program.html')).concat(
  fromA('familyOf', 'noteBlockFamilies', 'isPrepBlockTitle')), ['noteBlockFamilies', 'isPrepBlockTitle', 'FAMILY_TITLES']);
const D_FAM = sandbox(null, [lineSrc(D_SRC, 'const QM_PREP =', 'coach.html')].concat(fromD('qmPrepBlock')), ['qmPrepBlock']);
const FAM_BLOCKS = [{ title: 'Raise', family: 'warm-up' }, { title: 'Raise' }, { title: 'Mobility', family: 'recovery' }, { title: 'Mobility' },
  { title: 'Cool-Down', family: 'cool-down' }, { title: 'Prime', family: 'power' }, { title: 'Core', family: 'core' }, { title: 'Activation & Prep', family: 'warm-up' },
  { title: 'Get Moving', family: 'Warm-Up' }, { title: 'Activation & Prep', family: 'nonsense' }, { title: 'Load It', family: 'care' }, { title: 'Settle', family: 'recovery' }];
run('a block that names its family (noteBlockFamilies + isPrepBlockTitle vs qmPrepBlock)', () => FAM_BLOCKS.forEach(b => {
  A_FAM.FAMILY_TITLES.clear(); A_FAM.noteBlockFamilies([b]);
  same('isPrepBlockTitle after noteBlockFamilies vs qmPrepBlock', b, A_FAM.isPrepBlockTitle(b.title), D_FAM.qmPrepBlock(b));
}));

/* ── 5b. one day card's quality chips: the 70% gate, the 12% cut, the phone's view (TWIN-9) ───────────── */
// qualityMix() is the athlete's Home card. The dashboard's qualityDayC() must give the same chips for the same day, and qualityLensC()
// must build what the phone is served: approved entries and approved qualities only (get_exercises() and get_qualities()). The days
// are generated (a fixed seed) so that every branch is reached; rxOf() is the same stub on both sides because check_rx.js guards it.
const A_QMIX = sandbox('var SPINE = null, SPINE_BY_ID = {}, SPINE_IDX = [{}, {}, {}, {}], QUALS = null, QUALS_BY_ID = {};\nfunction rxOf(ex) { return (ex && ex.rx) || {}; }',
  [lineSrc(A_SRC, 'const EX_ABBREV =', 'program.html'), lineSrc(A_SRC, 'const QM_COVERAGE =', 'program.html')].concat(
    fromA('normExName', 'exNameVariants', 'setSpine', 'spineFor', 'setQualities', 'qmSets', 'isPrepBlockTitle', 'parseRoundCount', 'qualityMix')), ['setSpine', 'setQualities', 'qualityMix']);
const D_QMIX = sandbox('var Chips = { rxOf: function (ex) { return (ex && ex.rx) || {}; } };',
  [lineSrc(D_SRC, 'const EX_ABBREV_C =', 'coach.html'), lineSrc(D_SRC, 'const QM_PREP =', 'coach.html'), lineSrc(D_SRC, 'const QM_COVERAGE_C =', 'coach.html')].concat(
    fromD('normExNameC', 'exNameVariantsC', 'spineIndexC', 'spineForC', 'spineLensC', 'qmSetsC', 'qmPrepBlock', 'roundCountC', 'qualityLensC', 'qualityDayC')), ['qualityLensC', 'qualityDayC']);
const QM_ENTRIES = [
  { id: 'a-squat', name: 'Alpha Squat', aliases: ['Alpha Sq'], status: 'approved', qualities: ['strength', 'muscle'] },
  { id: 'a-press', name: 'Beta Press', aliases: [], status: 'approved', qualities: ['strength'] },
  { id: 'a-jump', name: 'Gamma Jump', aliases: [], status: 'approved', qualities: ['power', 'spring', 'speed'] },
  { id: 'a-row', name: 'Delta Row', aliases: [], status: 'approved', qualities: ['muscle', 'strength'] },
  { id: 'a-carry', name: 'Epsilon Carry', aliases: [], status: 'approved', qualities: [] },
  { id: 'a-ride', name: 'Zeta Ride', aliases: [], status: 'approved', qualities: ['engine'] },
  { id: 'a-brace', name: 'Eta Brace', aliases: [], status: 'approved', qualities: ['armour', 'brakes'] },
  { id: 'a-twist', name: 'Theta Twist', aliases: [], status: 'approved', qualities: ['rotation', 'notaquality'] },
  { id: 'a-plank', name: 'Mu Plank', aliases: [], status: 'approved', qualities: ['armour'] },
  { id: 'a-plankw', name: 'Mu Plank (Weighted)', aliases: [], status: 'approved', qualities: ['armour', 'strength'] },
  { id: 'a-walk', name: 'Nu Walk', aliases: [], status: 'approved' },
  { id: 'd-lunge', name: 'Iota Lunge', aliases: [], status: 'draft', qualities: ['strength', 'brakes'] },
  { id: 'd-bound', name: 'Kappa Bound', aliases: ['Gamma Jump'], status: 'draft', qualities: ['spring'] },   // a draft that shares a name with an approved entry
  { id: 'd-hang', name: 'Lambda Hang', aliases: [], status: 'draft', qualities: ['movement'] },
  { id: 'd-sprint', name: 'Xi Sprint', aliases: [], status: 'draft', qualities: ['speed', 'engine'] },
];
const QM_QUALITY_IDS = ['strength', 'muscle', 'power', 'spring', 'speed', 'brakes', 'rotation', 'engine', 'armour', 'movement'];
const QM_STATUS = { speed: 'draft', rotation: 'draft', movement: 'draft' };
// two orders, so a tie between two qualities breaks one way in the first and the other way in the second
const QM_QUALS = [1, -1].map(dir => QM_QUALITY_IDS.map((id, i) => ({ id, name: id, status: QM_STATUS[id] || 'approved', sort: dir * (i + 1) })));
function mulberry32(a) { return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const QM_NAMES = ['Alpha Squat', 'Alpha Sq', 'alpha squat', 'Beta Press', 'Gamma Jump', 'Delta Row', 'Epsilon Carry', 'Zeta Ride', 'Eta Brace', 'Theta Twist', 'Mu Plank', 'Mu Plank (Weighted)',
  'Nu Walk', 'Iota Lunge', 'Kappa Bound', 'Lambda Hang', 'Xi Sprint', 'Unknown Lift', 'Omicron Thing', ''];
const QM_IDS = ['', '', '', 'a-squat', 'a-jump', 'a-brace', 'd-lunge', 'd-bound', 'd-sprint', 'zzz-missing'];
const QM_RX = [{ sets: 1 }, { sets: 2 }, { sets: 3 }, { sets: 3 }, { sets: 4 }, { sets: 5 }, { sets: 6 }, { sets: '4' }, { time: '30 min' }, { time: '45:00' }, { time: '90 s' }, {}, { sets: 0, time: '20 min' }, undefined];
const QM_TITLES = ['Warm-Up', 'Primary', 'Primary', 'Accessory', 'Conditioning Circuit', 'Cool-Down', 'Activation & Prep', 'Core', 'Mobility', 'Power', '', undefined];
const QM_ROUNDS = [2, 3, '4', '×3 Rounds', 0, '0', undefined, 'x', 1];
function qmDays(seed, n) {
  const rnd = mulberry32(seed), pick = a => a[Math.floor(rnd() * a.length)], days = [];
  for (let i = 0; i < n; i++) {
    const blocks = [];
    for (let b = 0, nb = 1 + Math.floor(rnd() * 4); b < nb; b++) {
      const exercises = [];
      for (let e = 0, ne = 1 + Math.floor(rnd() * 4); e < ne; e++) {
        if (rnd() < 0.25) {
          const items = [];
          for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) items.push({ name: pick(QM_NAMES), exId: pick(QM_IDS) });
          const r = pick(QM_ROUNDS), ex = { type: 'circuit', name: 'Circuit', items };
          if (rnd() < 0.5) ex.rx = { rounds: r }; else ex.rounds = typeof r === 'number' ? '×' + r + ' Rounds' : r;
          exercises.push(ex);
        } else exercises.push({ type: 'standard', name: pick(QM_NAMES), exId: pick(QM_IDS), rx: pick(QM_RX) });
      }
      blocks.push({ title: pick(QM_TITLES), exercises });
    }
    days.push({ id: i + 1, blocks });
  }
  return days;
}
// Hand-built edges: exactly 70% tagged, just under, the 12% share exactly met and just missed, and the 1.5 floor.
const sq = n => ({ name: 'Alpha Squat', type: 'standard', rx: { sets: n } }), walk = n => ({ name: 'Nu Walk', type: 'standard', rx: { sets: n } });
const press = n => ({ name: 'Beta Press', type: 'standard', rx: { sets: n } }), ride = n => ({ name: 'Zeta Ride', type: 'standard', rx: { sets: n } });
const dayOf = (...exercises) => ({ id: 1, blocks: [{ title: 'Primary', exercises }] });
const QM_EDGES = [dayOf(sq(7), walk(3)), dayOf(sq(6), walk(4)), dayOf(sq(14), walk(5)), dayOf(sq(1)), dayOf(sq(2)), dayOf(press(22), ride(3)), dayOf(press(22), ride(2)),
  dayOf(press(22), ride(2.5)), dayOf(), { id: 2, blocks: [] }, { id: 3 }, null, undefined, dayOf(sq(7), walk(3), { title: 'x' }), { id: 4, blocks: [{ title: 'Warm-Up', exercises: [sq(9)] }] }];
const tally = { shown: 0, lowCover: 0, floor: 0, none: 0 };
run('one day card\'s quality chips (qualityMix)', () => {
  QM_QUALS.forEach(quals => ['phone', 'coach'].forEach(view => {
    const phone = view === 'phone';
    vm.runInContext('setSpine(' + J(QM_ENTRIES.filter(e => !phone || e.status === 'approved')) + '); setQualities(' + J(quals.filter(q => !phone || q.status === 'approved')) + ');', A_QMIX.ctx);
    const lens = D_QMIX.qualityLensC(QM_ENTRIES, quals, phone);
    qmDays(20261011, 450).concat(QM_EDGES).forEach(day => {
      const a = A_QMIX.qualityMix(day), m = D_QMIX.qualityDayC(day, lens);
      same('qualityMix vs qualityDayC (' + view + ' view)', day, a, m.chips);
      if (m.chips.length) tally.shown++; else if (m.total && m.coverage < 0.7) tally.lowCover++; else if (m.total) tally.floor++; else tally.none++;
    });
  }));
  // the generated corpus must reach every branch, or agreeing on it would prove little
  expect('the days reach a shown card, a blank one for low coverage, one for too few sets, and one with nothing to count', 'corpus',
    [tally.shown > 200, tally.lowCover > 200, tally.floor > 5, tally.none > 5], [true, true, true, true]);
  // the phone is served approved entries and qualities only: the lens must drop the rest, and keep the order and the status of what it keeps
  const lens = D_QMIX.qualityLensC(QM_ENTRIES, QM_QUALS[0], true);
  expect('the phone lens holds approved entries and qualities only', 'lens', [Object.keys(lens.byId).sort(), Object.keys(lens.qById).sort()],
    [QM_ENTRIES.filter(e => e.status === 'approved').map(e => e.id).sort(), QM_QUALITY_IDS.filter(q => !QM_STATUS[q]).sort()]);
  const all = D_QMIX.qualityLensC(QM_ENTRIES, QM_QUALS[0], false);
  expect('the coach lens holds everything', 'lens', [Object.keys(all.byId).length, Object.keys(all.qById).length], [QM_ENTRIES.length, QM_QUALITY_IDS.length]);
});

/* ── 6. the check-in line: the writer and its reader ──────────────────────── */
// program.html writes "Today: lower day (...) · sore: ..." onto the emailed report (the Readiness field and the full
// summary: the block in buildSessionData(), run here exactly as it stands) and coach.html's email import reads it
// back (parseCheckinPlan). Reword one and the other silently stops matching.
const A_RD = sandbox(null, [constSrc(A_SRC, 'READINESS_QUESTIONS', 'program.html')].concat(['READY_AMBER_S', 'READY_FOUR', 'READY_BASE_N'].map(s => lineSrc(A_SRC, 'const ' + s, 'program.html')),
  fromA('readinessS', 'readinessPlan', 'readinessPlanLine')), ['readinessS', 'readinessPlan', 'readinessPlanLine']);
const WRITER = (() => {
  const i = A_SRC.indexOf("let readinessSummary = '', readinessField = '';"), j = A_SRC.indexOf('if (dayNote) summary +=', i);
  if (i < 0 || j <= i) bail("program.html: could not find the report's readiness block in buildSessionData() (from \"let readinessSummary\" to \"if (dayNote) summary +=\"). Update scripts/check_twins.js.");
  return A_SRC.slice(i, j);
})();
// The app's own code for one check-in: { summary, field } exactly as the report carries them.
const writeReport = vm.runInContext('(function (readiness) { var summary = ""; ' + WRITER + '\n return { summary: summary, field: readinessField }; })', A_RD.ctx);
const D_RD = sandbox(null, fromD('planLabelC', 'parseCheckinPlan', 'parseSessionEmail'), ['planLabelC', 'parseCheckinPlan', 'parseSessionEmail']);
const emailFrom = (rep, note) => ['Athlete', 'Ava Example', '', 'Day', 'Day 1 — Test', '', 'Status', 'Complete', '', 'Session RPE', '7/10', '', 'Readiness', rep.field, '',
  'Notes from athlete', note || '(none)', '', 'Full summary', 'Day 1 — Test\nStatus: Complete\nSession RPE: 7/10\n' + rep.summary + (note ? '\nNotes from athlete:\n' + note + '\n' : '') + '\nExercise log:\n'].join('\n');
const IMITATIONS = ['Today: short day (only 40 min), cut the accessories', 'Overall 8 - lower day (poor sleep)', 'Today: sore: jumps and landings halved, knee'];
run('check-in line round trip', () => {
  // 1. the wording itself, pinned. If the app rewords or extends the line, update parseCheckinPlan() AND these strings.
  const GOLD = [
    [{ level: 'amber', sore: '', asWritten: false }, 'Today: lower day (every RPE 1 lower, never below 6)'],
    [{ level: 'red', sore: '', asWritten: false }, 'Today: short day (warm-up, first power move and first primary lift; the rest optional)'],
    [{ level: 'green', sore: 'half', asWritten: false }, 'Today: sore: jumps and landings halved'],
    [{ level: 'green', sore: 'skip', asWritten: false }, 'Today: sore: jumps and landings skipped'],
    [{ level: 'amber', sore: 'half', asWritten: true }, 'Today: lower day (every RPE 1 lower, never below 6) · sore: jumps and landings halved — trained as written by choice'],
    [{ level: 'red', sore: 'skip', asWritten: false }, 'Today: short day (warm-up, first power move and first primary lift; the rest optional) · sore: jumps and landings skipped'],
    [{ level: 'green', sore: '', asWritten: false }, ''],
  ];
  GOLD.forEach(([r, line]) => expect("readinessPlanLine's wording (program.html changed it: update parseCheckinPlan() in coach.html and this table)", r, A_RD.readinessPlanLine(r), line));

  // 2. every combination, through the app's real report writer and the dashboard's reader.
  ['red', 'amber', 'green'].forEach(level => ['', 'half', 'skip'].forEach(sore => [false, true].forEach(asWritten => {
    const r = { timestamp: '2026-10-10T08:00:00.000Z', sleep: 3, energy: 4, soreness: 2, stress: 4, overall: 3, composite: 3.25, skipped: false, level, sore, drop: level === 'green' ? 0 : 1, score: 3.5, base: null, asWritten };
    const rep = writeReport(r), line = A_RD.readinessPlanLine(r);
    const want = line ? { level, sore, drop: level === 'green' ? 0 : 1, asWritten } : null;
    expect('the report writer -> parseCheckinPlan (the Readiness field alone)', r, D_RD.parseCheckinPlan(rep.field), want);
    expect('the report writer -> parseCheckinPlan (the full summary alone)', r, D_RD.parseCheckinPlan(rep.summary), want);
    expect('...the field wrapped by a mail client', r, D_RD.parseCheckinPlan(rep.field.replace(/ · /g, ' ·\n').replace(/ (RPE|jumps|landings|as) /g, ' $1\n')), want);
    expect('...the summary wrapped by a mail client', r, D_RD.parseCheckinPlan(rep.summary.replace(/ · /g, ' ·\n').replace(/ (RPE|jumps|landings|as) /g, ' $1\n')), want);
    const got = D_RD.parseSessionEmail(emailFrom(rep, '')).readiness;
    expect('the whole email -> the verdict as the app stored it', r, { level: got.level, sore: got.sore, drop: got.drop, asWritten: got.asWritten },
      line ? { level, sore, drop: level === 'green' ? 0 : 1, asWritten } : { level: undefined, sore: undefined, drop: undefined, asWritten: undefined });
    // The athlete's own words never set a verdict, whatever the check-in said, and never remove a real one.
    IMITATIONS.forEach(note => {
      const g = D_RD.parseSessionEmail(emailFrom(rep, note)).readiness;
      expect('a note that imitates the line changes nothing', { note, r }, { level: g.level, sore: g.sore, drop: g.drop, asWritten: g.asWritten },
        line ? { level, sore, drop: level === 'green' ? 0 : 1, asWritten } : { level: undefined, sore: undefined, drop: undefined, asWritten: undefined });
    });
  })));

  // 2b. the pain question (redesign stage 3, 2026-12-08): the report adds "Pain: yes (where)" ONLY when pain is true, AFTER the answers, so the verdict
  // still reads, the first "sore…: n" is still the soreness answer, and a check-in from before it (no pain field) writes what it always wrote.
  [undefined, false, true].forEach(pain => [[], ['knee'], ['knee', 'low back']].forEach(where => ['red', 'amber', 'green'].forEach(level => ['', 'half', 'skip'].forEach(sore => {
    const r = { timestamp: '2026-10-10T08:00:00.000Z', sleep: 3, energy: 4, soreness: 2, composite: 3, skipped: false, level, sore, drop: level === 'green' ? 0 : 1, score: 3.5, base: null, asWritten: false };
    if (pain !== undefined) Object.assign(r, { pain, painWhere: pain ? where : [], soreWhere: ['hamstring'] });
    const rep = writeReport(r), line = A_RD.readinessPlanLine(r);
    const want = line ? { level, sore, drop: level === 'green' ? 0 : 1, asWritten: false } : null;
    // (a three-answer Readiness field is read inside the whole email, never alone: that is how it always was)
    expect('pain: the full summary still reads the verdict', r, D_RD.parseCheckinPlan(rep.summary), want);
    expect('pain: ...the summary wrapped by a mail client', r, D_RD.parseCheckinPlan(rep.summary.replace(/ · /g, ' ·\n').replace(/ (RPE|jumps|landings|as) /g, ' $1\n')), want);
    const got = D_RD.parseSessionEmail(emailFrom(rep, '')).readiness;
    expect('pain: the soreness answer stays the first "sore" number', r, [got.sleep, got.energy, got.soreness, got.level], [3, 4, 2, line ? level : undefined]);
    expect('pain: a pain line only when pain is true, in both places', r, [/Pain: yes/.test(rep.summary), /Pain: yes/.test(rep.field)], [pain === true, pain === true]);
    if (pain === true && where.length) expect('pain: the line names where', r, rep.summary.indexOf('(' + where.join(', ') + ')') > 0, true);
  }))));

  // 3. the score and the verdict over a grid of answers, written by the app's own code from its own plan.
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return 1 + (seed % n); };
  for (let i = 0; i < 300; i++) {
    const ans = { sleep: rnd(5), energy: rnd(5), soreness: rnd(5), stress: rnd(5), overall: rnd(5) };
    if (i % 2) { delete ans.stress; delete ans.overall; }   // a check-in since 2026-12-08 has three answers; the odd rounds are those, the even ones an old five-answer row
    const base = i % 3 === 0 ? null : 2 + (rnd(30) / 10);
    const plan = A_RD.readinessPlan(ans, base);
    const r = Object.assign({ timestamp: '2026-10-10T08:00:00.000Z', composite: 3, skipped: false }, ans, plan, { asWritten: i % 7 === 0 });
    const line = A_RD.readinessPlanLine(r), got = D_RD.parseSessionEmail(emailFrom(writeReport(r), '')).readiness;
    if (line) {
      expect('email import: the verdict as the app stored it', { ans, base }, { level: got.level, sore: got.sore, drop: got.drop, asWritten: got.asWritten }, { level: plan.level, sore: plan.sore, drop: plan.drop, asWritten: i % 7 === 0 });
      same('email import: the score', { ans, base }, plan.score, got.score);
    } else {
      // A normal day writes no line, so the import stores no verdict and no score (it cannot know the athlete's usual).
      expect('email import: no line, nothing stored', { ans, base }, [got.level, got.score], [undefined, undefined]);
    }
  }
});

/* ── 7. chips.js is loaded behind a hand-typed ?v= ────────────────────────── */
// coach.html loads assets/js/chips.js?v=<token>, and the service worker answers /assets/ from cache first: an edit to
// chips.js under an unchanged token never reaches a browser that already has the file (TWIN-4).
function chipsStamp() {
  const sha = crypto.createHash('sha256').update(read('assets/js/chips.js')).digest('hex').slice(0, 16);
  const m = D_SRC.match(/<script src="\/assets\/js\/chips\.js\?v=([^"]+)"/);
  return { v: m ? m[1] : null, sha };
}
function stampOnDisk() {
  try { return JSON.parse(read('scripts/twins_stamp.json'))['assets/js/chips.js']; } catch (e) { return null; }
}
if (process.argv.includes('--write-names')) {
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(path.join(ROOT, CASES_FILE), 'utf8')); } catch (e) { /* a new file */ }
  const variants = {};
  WANT_NAMES.forEach(n => { variants[n] = A_NAMES.exNameVariants(n); });
  fs.writeFileSync(path.join(ROOT, CASES_FILE), dumpCases({ about: CASES_ABOUT, variants, sql: prev.sql || null }));
  console.log('wrote ' + WANT_NAMES.length + ' names to ' + CASES_FILE + (prev.sql ? ' (the SQL record was kept: redo it with   python scripts/name_cases_sql.py)' : ''));
  process.exit(0);
}
if (process.argv.includes('--stamp')) {
  const now = chipsStamp(), prev = stampOnDisk();
  if (!now.v) bail('coach.html does not load assets/js/chips.js with a ?v= token');
  // A stamp is a promise that the token was bumped with the file. Refuse to make it for a file that changed under the same token.
  if (prev && prev.sha !== now.sha && prev.v === now.v) bail(`assets/js/chips.js changed but coach.html still loads ?v=${now.v}. Bump the ?v= token first (the service worker serves /assets/ cache-first, so browsers keep the old file under the same token), then run --stamp.`);
  fs.writeFileSync(STAMP_FILE, JSON.stringify({ 'assets/js/chips.js': now }, null, 2) + '\n');
  console.log('stamped chips.js: ?v=' + now.v + ' ' + now.sha);
  process.exit(0);
}
run('chips.js cache token', () => {
  const now = chipsStamp(), prev = stampOnDisk();
  checks++;
  if (!now.v) chipsFailures.push('coach.html no longer loads assets/js/chips.js with a ?v= token (the service worker serves /assets/ cache-first)');
  else if (!prev) chipsFailures.push('scripts/twins_stamp.json is missing: run   node scripts/check_twins.js --stamp');
  else if (prev.sha !== now.sha && prev.v === now.v) chipsFailures.push(`assets/js/chips.js changed but coach.html still loads ?v=${now.v}.\n    The service worker answers /assets/ from cache first, so browsers keep the old file. Bump the ?v= token in coach.html, then run   node scripts/check_twins.js --stamp`);
  else if (prev.sha !== now.sha || prev.v !== now.v) chipsFailures.push(`the chips.js stamp is out of date (stamped ?v=${prev.v}, now ?v=${now.v}). Run   node scripts/check_twins.js --stamp   and stage scripts/twins_stamp.json`);
});

/* ── 8. Career Mode: the weeks held in a row (program.html / the server) ─────── */
// Home's Hold Serve row (2026-10-17) counts the athlete's week_held and week_broken facts with holdCount(), the phone's copy of
// get_profile()'s loop (supabase/stage66_career_mode.sql). Its twin is SQL, so the rule's cases live in scripts/career/hold_cases.json:
// this holds the app to them, and scripts/career/rehearse.mjs holds get_profile() to holdCount() on every athlete it builds.
const HOLD_CASES = JSON.parse(read('scripts/career/hold_cases.json')).cases;
const A_HOLD = sandbox(null, fromA('holdCount'), ['holdCount']);
run('Career Mode: weeks held in a row (holdCount / get_profile)', () => {
  HOLD_CASES.forEach(c => {
    const r = A_HOLD.holdCount(c.facts);
    expect('holdCount: ' + c.name, c.facts.map(f => f.kind + ' ' + f.ref), { now: r.now, best: r.best }, c.want);
  });
});

/* ── 9. Career Mode phase 2: what the phone copies from the server (program.html / the SQL) ─────── */
// The training app shows the level on Home and what a session earns (P13, P17; supabase/stage69_career_xp_switch.sql). AA Proof's half (levelInfo, paidXp) went with it, 2026-12-01.
// session earns (P13, P17; supabase/stage69_career_xp_switch.sql). Each copies a server rule, so the cases live in scripts/career/xp_cases.json,
// the server's own answers (written, and checked every run, by scripts/career/rehearse_switch.mjs on PGlite). This holds both apps to them.
const XP_CASES = JSON.parse(read('scripts/career/xp_cases.json'));
const A_CAREER = sandbox(null, fromA('careerLevelOf', 'careerTruthy', 'careerFullLog', 'careerCheckin', 'careerEarly'),
  ['careerLevelOf', 'careerFullLog', 'careerCheckin', 'careerEarly']);
run('Career Mode: the career\'s curve (program.html careerLevelOf / career_level)', () => {
  const L = XP_CASES.rules.level;
  XP_CASES.levels.forEach(c => {
    const want = { level: c.level, rank: c.rank, xp_in_level: c.xp_in_level, level_cost: c.level_cost };
    const a = A_CAREER.careerLevelOf(c.xp, XP_CASES.rules);
    expect('program.html careerLevelOf', c.xp, { level: a.level, rank: a.rank, xp_in_level: a.xp_in_level, level_cost: a.level_cost }, want);
  });
});
run('Career Mode: what a session makes (program.html careerFullLog, careerCheckin, careerEarly / career_session_want)', () => {
  XP_CASES.sessions.forEach(c => {
    const early = A_CAREER.careerEarly(c.status);
    const kinds = [early ? 'session_finished_early' : 'session_finished']
      .concat(A_CAREER.careerFullLog(c.log, early) ? ['full_log'] : [])
      .concat(A_CAREER.careerCheckin(c.readiness) ? ['checkin_done'] : []).sort();
    expect('the facts of a session: ' + c.name, { status: c.status }, kinds, c.facts);
  });
});

/* ── 10. Career Mode phase 3: what the phone copies of the rewards (program.html / the SQL) ─────── */
// The training app's finish card says which ladders the session moves. AA Proof's half (awardMeasures, phoneAwardsFrom, its awardId and EVENTS) went with it, 2026-12-01.
// which ladders the session moves. Each copies a server rule (supabase/stage70_career_rewards.sql: career_measures(), career_badge_eval(),
// career_achievement_eval(), career_award_xp(), career_award_id()), so the cases are the server's own answers on made-up athletes: written, and checked
// every run, by scripts/career/rehearse_catalogue.mjs on PGlite (scripts/career/reward_cases.json). This holds both apps to them:
//   program.html awardId()                            the one key for a reward (career_award_id())
//   program.html careerMoves()                        the finish card's lines (the ladder the server answered, what the session moved)
// `owned` is what get_profile()'s CORE answers since stage70's split: a LIST of award ids, sorted byte by byte, with no days. The cases keep the server's own record of each
// athlete's owned awards as a map {id: day}; the phone is handed the ids in the core's shape (ownedAs()).
const RW = JSON.parse(read('scripts/career/reward_cases.json'));
const ownedAs = o => (Array.isArray(o) ? o.slice() : Object.keys(o || {})).sort();
const A_AW = sandbox(null, fromA('awardId', 'careerMoves'), ['awardId', 'careerMoves']);
// Key order is not part of an answer: compare as sorted JSON.
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)) ? Object.keys(x).sort().reduce((o, y) => { o[y] = x[y]; return o; }, {}) : x);
function expectCanon(label, input, got, want) {
  checks++;
  if (canon(got) !== canon(want)) failures.push(`${label}\n    input    ${J(input)}\n    got      ${canon(got)}\n    want     ${canon(want)}`);
}
run('Career Mode phase 3: the award id (program.html awardId / career_award_id)', () => {
  checks++;
  if (!Array.isArray(RW.ids) || RW.ids.length < 5) failures.push('scripts/career/reward_cases.json has no award id cases (rehearse_catalogue.mjs --write-cases)');
  (RW.ids || []).forEach(c => {
    expect('program.html awardId', c.args, A_AW.awardId.apply(null, c.args), c.id);
  });
});
run('Career Mode phase 3: the finish card\'s lines (program.html careerMoves / the ladder get_profile() answers)', () => {
  checks++;
  if (!Array.isArray(RW.moves) || RW.moves.length < 6) failures.push('scripts/career/reward_cases.json has no moves cases (rehearse_catalogue.mjs --write-cases)');
  (RW.moves || []).forEach((c, i) => expect('careerMoves #' + i, c.e, A_AW.careerMoves(c.e, c.ladder), c.expect));
  // Pinned by hand, what the cases cannot tell apart: a run badge (Hold Serve) counts from the run so far (`now`), not from its best (`have`); a week ladder moves only
  // when the session closes its week or cycle; Century counts a session finished early under its own fact.
  const LAD = {
    held_weeks: { name: 'Hold Serve', have: 7, now: 2, next: 8, phone: 'week', counts: ['week_held'] },
    love_hold: { name: 'Love Hold', have: 3, next: 5, phone: 'week', counts: ['week_by_the_book'] },
    finisher: { name: 'Closer', have: 0, next: 1, phone: 'week', counts: ['cycle_finished'] },
    century: { name: 'Century', have: 24, next: 25, phone: 'session', counts: ['session_finished', 'session_finished_early'] },
    early_only: { name: 'Early Bird', have: 4, next: 5, phone: 'session', counts: ['session_finished_early'] },
  };
  const none = { early: false, fullLog: false, checkin: false, weekCloses: false, cycleCloses: false };
  const brief = r => r.lines.map(l => [l.id, l.have, l.next, l.crossed, l.pending].join(' ')).concat(r.more ? ['more ' + r.more] : []);
  expect('careerMoves, pinned: a run badge counts from the run so far, not from its best (now 2, so 3 of 8, pending)', 'weekCloses', brief(A_AW.careerMoves(Object.assign({}, none, { weekCloses: true }), { held_weeks: LAD.held_weeks })), ['held_weeks 3 8 false true']);
  expect('careerMoves, pinned: a week ladder does not move while the week stays open', 'no weekCloses', brief(A_AW.careerMoves(none, { held_weeks: LAD.held_weeks, love_hold: LAD.love_hold, finisher: LAD.finisher })), []);
  expect('careerMoves, pinned: the last session of a cycle moves Closer (and a week closing alongside it)', 'cycleCloses', brief(A_AW.careerMoves(Object.assign({}, none, { weekCloses: true, cycleCloses: true }), { finisher: LAD.finisher })), ['finisher 1 1 true true']);
  expect('careerMoves, pinned: a session finished early moves its own ladder and not the finished one', 'early', brief(A_AW.careerMoves(Object.assign({}, none, { early: true }), { century: LAD.century, early_only: LAD.early_only })).sort(), ['century 25 25 true false', 'early_only 5 5 true false']);
  expect('careerMoves, pinned: a session finished in full moves the finished ladders only', 'not early', brief(A_AW.careerMoves(none, { century: LAD.century, early_only: LAD.early_only })), ['century 25 25 true false']);
  // stage106 (2026-10-26): career_measures() counts EVERY finished session for a count over session_finished / session_finished_early (Century, Early Bird), a plan day done
  // again in its training week included, so `repeat` stops nothing (D19 held until then). The full log and the check-in count as ever.
  const FULLS = { full_log_only: { name: 'Full Book', have: 9, next: 10, phone: 'session', counts: ['full_log'] }, checkin_only: { name: 'Check-in Habit', have: 3, next: 5, phone: 'session', counts: ['checkin_done'] } };
  expect('careerMoves, pinned: a plan day repeated in its week moves the session counts like any session (Century 25 of 25)', 'repeat', [
    brief(A_AW.careerMoves(Object.assign({}, none, { repeat: true }), { century: LAD.century })),
    brief(A_AW.careerMoves(Object.assign({}, none, { repeat: true, early: true }), { century: LAD.century, early_only: LAD.early_only })).sort(),
    brief(A_AW.careerMoves(Object.assign({}, none, { repeat: false }), { century: LAD.century }))],
    [['century 25 25 true false'], ['century 25 25 true false', 'early_only 5 5 true false'], ['century 25 25 true false']]);
  expect('careerMoves, pinned: a repeated plan day moves Century, the full log and the check-in', 'repeat + fullLog + checkin',
    brief(A_AW.careerMoves(Object.assign({}, none, { repeat: true, fullLog: true, checkin: true }), { century: LAD.century, full_log_only: FULLS.full_log_only, checkin_only: FULLS.checkin_only })).sort(),
    ['century 25 25 true false', 'checkin_only 4 5 false false', 'full_log_only 10 10 true false']);
  expect('careerMoves, pinned: Love Hold needs a session logged in full and checked in, or the byBook the caller knows', 'byBook', [
    brief(A_AW.careerMoves(Object.assign({}, none, { weekCloses: true, fullLog: true, checkin: true }), { love_hold: LAD.love_hold })),
    brief(A_AW.careerMoves(Object.assign({}, none, { weekCloses: true, fullLog: true, checkin: true, byBook: false }), { love_hold: LAD.love_hold })),
    brief(A_AW.careerMoves(Object.assign({}, none, { weekCloses: true, byBook: true }), { love_hold: LAD.love_hold }))],
    [['love_hold 4 5 false true'], [], ['love_hold 4 5 false true']]);
  // Something the cases cannot say: no ladder, no session, an entry on its top tier (next missing) all move nothing.
  expect('careerMoves: no ladder', null, A_AW.careerMoves({ early: false, fullLog: true, checkin: true }, null), { lines: [], more: 0 });
  expect('careerMoves: no session facts', null, A_AW.careerMoves(null, (RW.moves[0] || {}).ladder || {}), { lines: [], more: 0 });
});
// Sessions with Amir (numbers.four.commitment) is Century's count, and since stage106 (2026-10-26) that counts EVERY finished session, a plan day done again in its training
// week included (until then D19 counted only the sessions career_facts_paid() pays, and a repeat added nothing here). Home adds +1 for a session finished on the phone that no
// answer has counted yet (careerPendingSessions()). careerRecPaid() reads the waiting record: the `paid` count careerEarnAtDone() writes (careerPaidAtDone(): this finish's 1
// plus what the record it replaces still had waiting, so a second finish of a plan day before an answer has counted the first cannot take its +1 away), else 1.
// careerEarn() is held to the cap and the spare: CAREER_SESSION_LIMIT is the `limit` of session_finished and session_finished_early in career/rulebook.toml (career_facts_paid()
// pays that many per plan day per training week), CAREER_SPARE_FROM the first week career_derive() lets a spare hold (supabase/schema_snapshot.sql), and both need a plan day
// done twice the week before. careerPendingSessions() runs here on a fake localStorage (LS), the answer last asked at 1000 (CAREER_T.at), the catalogue switch ON (a var, so a
// case can turn it off); WK is what cycleWeekInfo() answers (a var: null is outside a cycle's weeks).
const A_LIMITS = (() => {
  const m = /\nvar CAREER_SESSION_LIMIT = (\d+), CAREER_SPARE_FROM = '(\d{4}-\d{2}-\d{2})';/.exec(A_SRC);
  if (!m) bail("program.html: could not find var CAREER_SESSION_LIMIT = <n>, CAREER_SPARE_FROM = '<day>'; Update scripts/check_twins.js.");
  return { limit: Number(m[1]), from: m[2] };
})();
const A_PAID = sandbox(`
  const CAREER_T = { at: 1000, p: { rules: { prices: { session_finished: 400, session_finished_early: 200, full_log: 50, checkin_done: 20, week_held: 400 } } } };
  const DATA = { workouts: { days: [{ id: '1' }, { id: '2' }] }, cycles: [{}], currentCycleIndex: 0 };
  const HOLD = null, ATHLETE_ID = 'a';
  var ON = true, WK = null, CAREER_SESSION_LIMIT = ${A_LIMITS.limit};
  const LS = {};
  const localStorage = { get length() { return Object.keys(LS).length; }, key(i) { return Object.keys(LS)[i]; }, getItem(k) { return k in LS ? LS[k] : null; } };
  function careerOnT() { return true; }
  function catalogueOnT() { return ON; }
  function cycleWeekInfo() { return WK; }`,
  fromA('careerEarn', 'dayIsOptional', 'planDayIds', 'dayIdIsOptional', 'careerTruthy', 'careerFullLog', 'careerCheckin', 'careerEarly', 'careerRecPaid', 'careerRecPending', 'careerPaidAtDone', 'careerPendingSessions'),
  ['careerEarn', 'careerRecPaid', 'careerRecPending', 'careerPaidAtDone', 'careerPendingSessions', 'LS']);
run('Career Mode: the cap and the spare (program.html CAREER_SESSION_LIMIT, CAREER_SPARE_FROM, careerWeekOf, careerEarn / career/rulebook.toml, career_derive() in the snapshot)', () => {
  const rb = read('career/rulebook.toml');
  ['session_finished', 'session_finished_early'].forEach(k => {
    const sec = new RegExp('\\n\\[fact\\.' + k + '\\]\\n([\\s\\S]*?)(?=\\n\\[|$)').exec(rb);
    const lim = sec && /(?:^|\n)limit = (\d+)/.exec(sec[1]);
    expect(`CAREER_SESSION_LIMIT is the limit of [fact.${k}] in career/rulebook.toml`, k, A_LIMITS.limit, lim ? Number(lim[1]) : null);
  });
  const snap = read('supabase/schema_snapshot.sql');
  const from = /or \(wk\.wfrom >= date '(\d{4}-\d{2}-\d{2})'\s+\/\* stage106: the spare/.exec(snap);
  expect('CAREER_SPARE_FROM is the first week career_derive() lets a spare hold (supabase/schema_snapshot.sql)', 'stage106', A_LIMITS.from, from ? from[1] : null);
  const twiceS = /s\.pday = pd\) >= (\d+)\)\) from unnest\(wk\.plan\) pd\) as held/.exec(snap), twiceA = /\(prev\[id\] \|\| 0\) >= (\d+)\) spare\.add\(id\)/.exec(A_SRC);
  expect('a spare is a plan day done this many times the week before, in careerWeekOf() as in career_derive()', 'stage106', twiceA ? Number(twiceA[1]) : null, twiceS ? Number(twiceS[1]) : null);
  const full = { statusLabel: 'Complete', log: [{ ex: 'Squat', sets: [{ w: '60', n: 5, r: '7', d: true }] }], readiness: null };
  const early = { statusLabel: 'Partial (2 of 5 exercises)', log: [], readiness: null };
  const ks = e => e.parts.map(p => p.k + ' ' + p.xp);
  const E = (day, D, done, n, spare, wk) => { A_PAID.ctx.WK = wk === undefined ? { wk: 2, total: 5, before: false, after: false } : wk; return A_PAID.careerEarn(day, D, new Set(done), { n, spare: new Set(spare) }); };
  // the cap: the session itself pays the first CAREER_SESSION_LIMIT times a plan day is done in its week, the full log always
  const caps = [0, 1, 2, 3].map(n => E('1', full, n ? ['1'] : [], n, []));
  expect('careerEarn, pinned: Day 1 the first, second, third and fourth time in a week (the session pays twice, the full log every time)', null,
    caps.map(e => [ks(e), e.repeat, e.capped]),
    [[['session 400', 'log 50'], false, false], [['session 400', 'log 50'], true, false], [['log 50'], true, true], [['log 50'], true, true]]);
  expect('careerEarn, pinned: a session finished early the second time pays its own price', null, ks(E('1', early, ['1'], 1, [])), ['early 200']);
  expect('careerEarn, pinned: the second time says it covers the plan day next week, only when next week is in the same cycle', null,
    [E('1', full, ['1'], 1, []).spareNext, E('1', full, ['1'], 1, [], { wk: 5, total: 5, before: false, after: false }).spareNext, E('1', full, [], 0, []).spareNext, E('1', full, ['1'], 2, []).spareNext, E('1', full, ['1'], 1, [], null).spareNext],
    [true, false, false, false, false]);
  // the spare: a plan day covered by last week's second session counts as done this week
  const week = e => e.parts.some(p => p.k === 'week');
  expect('careerEarn, pinned: the week holds when the last plan day is done, or when the other one is covered by a spare', null,
    [week(E('1', full, ['2'], 0, [])), week(E('1', full, [], 0, ['2'])), week(E('1', full, [], 0, [])), E('1', full, [], 0, ['2']).weekLeft, E('1', full, [], 0, []).weekLeft],
    [true, true, false, 0, 1]);
  expect('careerEarn, pinned: a week a spare already held is not held again (Day 1 covered, Day 2 done, then Day 1 trained)', null,
    [week(E('1', full, ['2'], 0, ['1'])), week(E('1', full, ['1', '2'], 1, []))], [false, false]);
  expect('careerEarn, pinned: outside a cycle\'s weeks nothing holds and nothing is left', null,
    [week(E('1', full, ['2'], 0, [], null)), E('1', full, ['2'], 0, [], null).weekLeft], [false, null]);
  A_PAID.ctx.WK = null;
  expect('careerEarn, pinned: without careerWeekOf() a day `done` has is one earlier finish (it still pays)', null, (() => { const e = A_PAID.careerEarn('1', full, new Set(['1'])); return [ks(e), e.repeat, e.capped, e.again]; })(), [['session 400', 'log 50'], true, false, 1]);
});
run('Career Mode: every finished session adds 1 to Sessions with Amir (program.html careerRecPaid / careerPaidAtDone / careerPendingSessions, career_measures() since stage106)', () => {
  const S = k => ({ k }), rp = r => A_PAID.careerRecPaid(r);
  expect('careerRecPaid, pinned: nothing, or not a record, adds nothing', null, [rp(null), rp(undefined), rp('x'), rp(7)], [0, 0, 0, 0]);
  expect('careerRecPaid, pinned: a record without a paid count is one finish, a repeat and an older record with no session part included', null,
    [rp({ repeat: true }), rp({ repeat: false }), rp({}), rp({ parts: [S('log'), S('checkin')] }), rp({ parts: [S('session')] }), rp({ t: '2026-10-18T10:00:00Z', xp: 0 })], [1, 1, 1, 1, 1, 1]);
  expect('careerRecPaid, pinned: the paid count decides (a finish that keeps one waiting adds 2; a 0 written by the app before stage106 stays 0)', null,
    [rp({ paid: 1, repeat: true }), rp({ paid: 0, repeat: true }), rp({ paid: 2, repeat: false }), rp({ paid: 0, parts: [S('session')] })], [1, 0, 2, 0]);
  expect('careerRecPaid, pinned: a paid count that is not a usable number is ignored, a fraction is rounded down, below 0 is 0', null,
    [rp({ paid: 'x', repeat: true }), rp({ paid: NaN }), rp({ paid: Infinity }), rp({ paid: 1.9 }), rp({ paid: -3 })], [1, 1, 1, 1, 0]);
  const LS = A_PAID.LS, ago = h => new Date(Date.now() - h * 3600000).toISOString();
  const waiting = recs => { Object.keys(LS).forEach(k => delete LS[k]); recs.forEach((r, i) => { LS['a_earn_d' + (i + 1)] = JSON.stringify(r); }); LS.a_careercache = '{}'; return A_PAID.careerPendingSessions(); };
  const paidDay = (o) => Object.assign({ t: ago(2), xp: 450, parts: [{ k: 'session' }, { k: 'log' }], before: 0, saved: 0, repeat: false, paid: 1 }, o);
  const repeatDay = (o) => Object.assign({ t: ago(2), xp: 450, parts: [{ k: 'session' }, { k: 'log' }], before: 0, saved: 0, repeat: true, paid: 1 }, o);
  expect('careerPendingSessions, pinned: a new plan day adds 1, and so does a plan day done again in its week', null, [waiting([paidDay()]), waiting([repeatDay()]), waiting([paidDay(), repeatDay()])], [1, 1, 2]);
  expect('careerPendingSessions, pinned: a record with no paid count adds 1', null, [waiting([paidDay({ paid: undefined })]), waiting([{ t: ago(1), saved: 0 }])], [1, 1]);
  expect('careerPendingSessions, pinned: a session an answer asked after it was saved has counted adds nothing, one saved after the last answer still adds 1', null,
    [waiting([paidDay({ saved: 500 })]), waiting([paidDay({ saved: 2000 })])], [0, 1]);
  expect('careerPendingSessions, pinned: a record older than 3 days adds nothing', null, waiting([paidDay({ t: ago(80) })]), 0);
  expect('careerPendingSessions, pinned: nothing while the catalogue switch is off', null, (A_PAID.ctx.ON = false, waiting([paidDay()])), 0);
  A_PAID.ctx.ON = true;
  expect('careerPendingSessions, pinned: a record carrying a waiting session adds both', null, [waiting([repeatDay({ paid: 2 })]), waiting([repeatDay({ paid: 2 }), paidDay()])], [2, 3]);
  const pd = A_PAID.careerPaidAtDone, nowMs = Date.now();
  expect('careerPaidAtDone, pinned: nothing waiting for the plan day: 1', null, [pd(null, nowMs), pd(undefined, nowMs), pd('x', nowMs)], [1, 1, 1]);
  expect('careerPaidAtDone, pinned: a finish keeps what the record it replaces still had waiting', null,
    [pd(paidDay(), nowMs), pd(repeatDay({ paid: 2 }), nowMs), pd(paidDay({ paid: undefined }), nowMs), pd(repeatDay({ paid: 0 }), nowMs)], [2, 3, 2, 1]);
  expect('careerPaidAtDone, pinned: a session an answer has counted, or one older than 3 days, is not carried; one saved after the last answer still is', null,
    [pd(paidDay({ saved: 500 }), nowMs), pd(paidDay({ t: ago(80) }), nowMs), pd(paidDay({ saved: 2000 }), nowMs)], [1, 1, 2]);
});
/* ── 11. Career Mode: a lift's numbers in its own measure (program.html / supabase/stage72_weight_measures.sql) ─────── */
// A logged weight is in one of three measures, written in its text: a bare number or "60kg" is kilograms, "45 lb" is pounds, "6 plates" is the count on a machine's stack
// (Amir, 2026-10-18: "personal records can be in all measures, and it's only an achievement if you go higher than your previous record in the same measure"). A lift's
// record, win and best are each kept IN ITS OWN MEASURE and never compared with another; nothing is converted. Career Mode's server half copies the maths in SQL
// (career_w(), career_entry_sets(), career_win_gain(), career_derive()), so the cases are held to BOTH:
//   · here, program.html's weightOf(), setsMeasure(), histBestSet(), cycleBestSet() and cycleWins() are run on them and must give the answers below;
//   · scripts/career/rehearse_measures.mjs reads this same table (between the two MEASURE_CASES markers, as JSON) and holds the database to it on PGlite, and also
//     runs thousands of generated logs through both, number by number.
// `entries`: one logged exercise and its row (the measure, the best set's weight w, reps n, RPE r, effort index idx, and the best estimate est; null when no set is logged
// or it is a circuit). `wins`: sessions in date order and what cycleWins() makes of them: `shown` is everything the This cycle card says (key = the lift's key, name|lb
// and name|plates for the other measures, with the sentence), `pays` the subset the server pays (GAME-5: the weight or the reps went up, a hold never), with its gain.
// `weights`: weightOf() on a value ({ n, unit }). After a deliberate change of the app's maths, change the answers here and in the stage72 functions together.
// MEASURE_CASES:begin
const MEASURE_CASES = {
  "weights": [
    {"w":"45","n":45,"u":"kg"},
    {"w":"60kg","n":60,"u":"kg"},
    {"w":"62,5","n":62.5,"u":"kg"},
    {"w":"۲۵","n":25,"u":"kg"},
    {"w":"BW+10","n":10,"u":"kg"},
    {"w":"BW","n":null,"u":"kg"},
    {"w":"","n":null,"u":"kg"},
    {"w":"red band","n":null,"u":"kg"},
    {"w":"0","n":null,"u":"kg"},
    {"w":"2×20","n":20,"u":"kg"},
    {"w":"2x22.5 kg","n":22.5,"u":"kg"},
    {"w":"20x2","n":20,"u":"kg"},
    {"w":"45 lb","n":45,"u":"lb"},
    {"w":"45lb","n":45,"u":"lb"},
    {"w":"135 lbs","n":135,"u":"lb"},
    {"w":"۴۵ lb","n":45,"u":"lb"},
    {"w":"17.5 LB","n":17.5,"u":"lb"},
    {"w":"45 pounds","n":45,"u":"lb"},
    {"w":"1 pound","n":1,"u":"lb"},
    {"w":"2×20 lb","n":20,"u":"lb"},
    {"w":"0 lb","n":null,"u":"kg"},
    {"w":"lb 45","n":45,"u":"kg"},
    {"w":"45 lbx","n":45,"u":"kg"},
    {"w":"6 plates","n":6,"u":"plates"},
    {"w":"1 plate","n":1,"u":"plates"},
    {"w":"6plates","n":6,"u":"plates"},
    {"w":"5 Plates","n":5,"u":"plates"},
    {"w":"10 plateau","n":10,"u":"kg"},
    {"w":"8 plate1","n":8,"u":"plates"},
    {"w":"12,5 lb","n":12.5,"u":"lb"},
    {"w":62.5,"n":62.5,"u":"kg"},
    {"w":0,"n":null,"u":"kg"},
    {"w":null,"n":null,"u":"kg"}
  ],
  "entries": [
    {"name":"kg: 100 x 5 @8","entry":{"ex":"Back Squat","reps":"5","sets":[{"w":"100","n":5,"r":8,"d":true}]},"want":{"u":"kg","w":100,"n":5,"r":8,"idx":123.33333333333334,"est":122.5}},
    {"name":"kg: a bare number and \"60kg\" are kilograms","entry":{"ex":"Bench Press","reps":"5","sets":[{"w":"60kg","n":5,"r":8,"d":true},{"w":"62.5","n":5,"r":8,"d":true}]},"want":{"u":"kg","w":62.5,"n":5,"r":8,"idx":77.08333333333334,"est":77.5}},
    {"name":"lb: 135 lb x 5 @8","entry":{"ex":"Back Squat","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]},"want":{"u":"lb","w":135,"n":5,"r":8,"idx":166.5,"est":165}},
    {"name":"lb: Persian digits and \"lbs\"","entry":{"ex":"Back Squat","reps":"5","sets":[{"w":"۱۳۵ lbs","n":5,"r":8,"d":true}]},"want":{"u":"lb","w":135,"n":5,"r":8,"idx":166.5,"est":165}},
    {"name":"plates: 6 plates x 10 @8 (12 effective reps: no estimate)","entry":{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"6 plates","n":10,"r":8,"d":true}]},"want":{"u":"plates","w":6,"n":10,"r":8,"idx":8.399999999999999,"est":null}},
    {"name":"plates: 9 plates x 5 @9 (an estimate, to half a plate)","entry":{"ex":"Leg Press Machine","reps":"5","sets":[{"w":"9 plates","n":5,"r":9,"d":true}]},"want":{"u":"plates","w":9,"n":5,"r":9,"idx":10.799999999999999,"est":11}},
    {"name":"plates: one plate is \"plate\"","entry":{"ex":"Leg Press Machine","reps":"8","sets":[{"w":"1 plate","n":8,"r":8,"d":true}]},"want":{"u":"plates","w":1,"n":8,"r":8,"idx":1.3333333333333333,"est":1.5}},
    {"name":"mixed, kg first: the pound set is left out","entry":{"ex":"Row","reps":"8","sets":[{"w":"60","n":8,"r":8,"d":true},{"w":"300 lb","n":8,"r":9,"d":true}]},"want":{"u":"kg","w":60,"n":8,"r":8,"idx":80,"est":80}},
    {"name":"mixed, lb first: the kilogram set is left out","entry":{"ex":"Row","reps":"8","sets":[{"w":"135 lb","n":8,"r":8,"d":true},{"w":"200","n":8,"r":9,"d":true}]},"want":{"u":"lb","w":135,"n":8,"r":8,"idx":180,"est":180}},
    {"name":"mixed, plates first: the pound set is left out","entry":{"ex":"Row","reps":"8","sets":[{"w":"7 plates","n":8,"r":8,"d":true},{"w":"300 lb","n":8,"r":9,"d":true}]},"want":{"u":"plates","w":7,"n":8,"r":8,"idx":9.333333333333332,"est":9.5}},
    {"name":"the first logged set has no weight: the measure is the first weight","entry":{"ex":"Row","reps":"8","sets":[{"w":"","n":8,"r":7,"d":true},{"w":"45 lb","n":8,"r":8,"d":true}]},"want":{"u":"lb","w":45,"n":8,"r":8,"idx":60,"est":60}},
    {"name":"a tick alone is a logged set; a \"0 lb\" weight is no weight","entry":{"ex":"Row","reps":"8","sets":[{"w":"0 lb","n":8,"r":"","d":true},{"w":"80","n":8,"r":8,"d":true}]},"want":{"u":"kg","w":80,"n":8,"r":8,"idx":106.66666666666666,"est":107.5}},
    {"name":"bodyweight: no weight, kilograms by default","entry":{"ex":"Push-Up","reps":"10","sets":[{"w":"","n":10,"r":7,"d":true}]},"want":{"u":"kg","w":null,"n":10,"r":7,"idx":13,"est":null}},
    {"name":"\"BW+10\" is 10 kg; a pair \"2×20 lb\" is one 20 lb dumbbell","entry":{"ex":"Chin-Up","reps":"6","sets":[{"w":"BW+10","n":6,"r":8,"d":true}]},"want":{"u":"kg","w":10,"n":6,"r":8,"idx":12.666666666666666,"est":12.5}},
    {"name":"a pair in pounds","entry":{"ex":"DB Press","reps":"8","sets":[{"w":"2×20 lb","n":8,"r":8,"d":true}]},"want":{"u":"lb","w":20,"n":8,"r":8,"idx":26.666666666666664,"est":25}},
    {"name":"a hold: no reps, only the RPE","entry":{"ex":"Plank","sets":[{"w":"","n":null,"r":6,"d":true}]},"want":{"u":"kg","w":null,"n":null,"r":6,"idx":null,"est":null}},
    {"name":"no logged set: no row","entry":{"ex":"Row","reps":"8","sets":[{"w":"","n":8,"r":"","d":false}]},"want":null},
    {"name":"a circuit is not read","entry":{"ex":"Circuit A","circuit":true,"reps":"8","sets":[{"w":"20","n":8,"r":8,"d":true}]},"want":null},
    {"name":"the best set wins by the index: 3 heavy reps over 8 light ones, in pounds","entry":{"ex":"Deadlift","reps":"5","sets":[{"w":"225 lb","n":8,"r":8,"d":true},{"w":"315 lb","n":3,"r":9,"d":true}]},"want":{"u":"lb","w":315,"n":3,"r":9,"idx":357,"est":355}},
    {"name":"an estimate rounds to 5 lb: 95 lb x 5 @8","entry":{"ex":"Press","reps":"5","sets":[{"w":"95 lb","n":5,"r":8,"d":true}]},"want":{"u":"lb","w":95,"n":5,"r":8,"idx":117.16666666666667,"est":115}}
  ],
  "wins": [
    {"name":"lb: 135 to 145 lb at the same reps and RPE is a win in pounds","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true},{"w":"135 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"145 lb","n":5,"r":8,"d":true},{"w":"145 lb","n":5,"r":8,"d":true}]}]}],"shown":[{"key":"bench press|lb","txt":"+10 lb, same reps, same effort"}],"pays":[{"key":"bench press|lb","name":"Bench Press","gain":0.0741}]},
    {"name":"plates: 6 to 7 plates is a win in plates","sessions":[{"date":"2026-09-01","entries":[{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"6 plates","n":10,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"7 plates","n":10,"r":8,"d":true}]}]}],"shown":[{"key":"leg press machine|plates","txt":"+1 plate, same reps, same effort"}],"pays":[{"key":"leg press machine|plates","name":"Leg Press Machine","gain":0.1667}]},
    {"name":"kg history then pounds: only the pound series wins","sessions":[{"date":"2026-09-01","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"100","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"100","n":5,"r":8,"d":true}]}]},{"date":"2026-09-15","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-22","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"145 lb","n":5,"r":8,"d":true}]}]}],"shown":[{"key":"back squat|lb","txt":"+10 lb, same reps, same effort"}],"pays":[{"key":"back squat|lb","name":"Back Squat","gain":0.0741}]},
    {"name":"switching from 60 kg to 135 lb is no win (they are never compared)","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"60","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]}]}],"shown":[],"pays":[]},
    {"name":"switching from 135 lb back to 62 kg is no win either","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"62","n":5,"r":8,"d":true}]}]}],"shown":[],"pays":[]},
    {"name":"a pound set inside a kilogram exercise is left out of the win","sessions":[{"date":"2026-09-01","entries":[{"ex":"Row","reps":"8","sets":[{"w":"50","n":8,"r":8,"d":true},{"w":"300 lb","n":8,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Row","reps":"8","sets":[{"w":"55","n":8,"r":8,"d":true},{"w":"300 lb","n":8,"r":8,"d":true}]}]}],"shown":[{"key":"row","txt":"+5 kg, same reps, same effort"}],"pays":[{"key":"row","name":"Row","gain":0.1}]},
    {"name":"more reps at the same weight, in pounds","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":6,"r":8,"d":true}]}]}],"shown":[{"key":"bench press|lb","txt":"+1 rep at 135 lb, same effort"}],"pays":[{"key":"bench press|lb","name":"Bench Press","gain":0.027}]},
    {"name":"felt easier only (same weight, same reps, lower RPE): the app shows it, the server pays nothing","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":9,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":7,"d":true}]}]}],"shown":[{"key":"bench press|lb","txt":"135 lb × 5 felt easier: effort 9 → 7"}],"pays":[]},
    {"name":"felt easier only, in plates","sessions":[{"date":"2026-09-01","entries":[{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"7 plates","n":10,"r":9,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"7 plates","n":10,"r":7,"d":true}]}]}],"shown":[{"key":"leg press machine|plates","txt":"7 plates × 10 felt easier: effort 9 → 7"}],"pays":[]},
    {"name":"bodyweight reps (no weight at all): a win in the plain key","sessions":[{"date":"2026-09-01","entries":[{"ex":"Push-Up","reps":"8","sets":[{"w":"","n":8,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Push-Up","reps":"8","sets":[{"w":"","n":10,"r":8,"d":true}]}]}],"shown":[{"key":"push-up","txt":"+2 reps, same effort"}],"pays":[{"key":"push-up","name":"Push-Up","gain":0.2}]},
    {"name":"unloaded first, loaded later: two series, no win","sessions":[{"date":"2026-09-01","entries":[{"ex":"Split Squat","reps":"8","sets":[{"w":"","n":8,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Split Squat","reps":"8","sets":[{"w":"45 lb","n":8,"r":8,"d":true}]}]}],"shown":[],"pays":[]},
    {"name":"a hold: only its RPE moves, nothing to pay","sessions":[{"date":"2026-09-01","entries":[{"ex":"Plank","sets":[{"w":"","n":null,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Plank","sets":[{"w":"","n":null,"r":6,"d":true}]}]}],"shown":[{"key":"plank","txt":"felt easier: effort 8 → 6"}],"pays":[]},
    {"name":"a fifth of a pound is no gain in weight, but one more rep at it is a win (pounds)","sessions":[{"date":"2026-09-01","entries":[{"ex":"DB Curl","reps":"8","sets":[{"w":"20 lb","n":8,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"DB Curl","reps":"8","sets":[{"w":"20.2 lb","n":9,"r":8,"d":true}]}]}],"shown":[{"key":"db curl|lb","txt":"+1 rep at 20 lb, same effort"}],"pays":[{"key":"db curl|lb","name":"DB Curl","gain":0.0353}]},
    {"name":"best since the first, not the last: a back-off week does not take the win away (pounds)","sessions":[{"date":"2026-09-01","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"150 lb","n":5,"r":8,"d":true}]}]},{"date":"2026-09-15","entries":[{"ex":"Bench Press","reps":"5","sets":[{"w":"120 lb","n":5,"r":8,"d":true}]}]}],"shown":[{"key":"bench press|lb","txt":"+15 lb, same reps, same effort"}],"pays":[{"key":"bench press|lb","name":"Bench Press","gain":0.1111}]},
    {"name":"three lifts, three measures, three wins","sessions":[{"date":"2026-09-01","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"100","n":5,"r":8,"d":true}]},{"ex":"Bench Press","reps":"5","sets":[{"w":"135 lb","n":5,"r":8,"d":true}]},{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"6 plates","n":10,"r":8,"d":true}]}]},{"date":"2026-09-08","entries":[{"ex":"Back Squat","reps":"5","sets":[{"w":"105","n":5,"r":8,"d":true}]},{"ex":"Bench Press","reps":"5","sets":[{"w":"145 lb","n":5,"r":8,"d":true}]},{"ex":"Leg Press Machine","reps":"10","sets":[{"w":"7 plates","n":10,"r":8,"d":true}]}]}],"shown":[{"key":"leg press machine|plates","txt":"+1 plate, same reps, same effort"},{"key":"bench press|lb","txt":"+10 lb, same reps, same effort"},{"key":"back squat","txt":"+5 kg, same reps, same effort"}],"pays":[{"key":"leg press machine|plates","name":"Leg Press Machine","gain":0.1667},{"key":"bench press|lb","name":"Bench Press","gain":0.0741},{"key":"back squat","name":"Back Squat","gain":0.05}]}
  ]
};
// MEASURE_CASES:end
const A_MEAS = sandbox('var HIST_ALIAS = {};', [lineSrc(A_SRC, 'const ONE_RM_MAX_EFFECTIVE =', 'program.html'), lineSrc(A_SRC, 'const ONE_RM_ROUND_KG', 'program.html'), lineSrc(A_SRC, 'const ONE_RM_ROUND ', 'program.html')]
  .concat(fromA('normDigits', 'weightOf', 'unitWord', 'uKey', 'uStore', 'uWord', 'histNorm', 'histSetLogged', 'setsMeasure', 'estimateOneRM', 'histBestSet', 'cycleSetOf', 'cycleBestSet', 'winText', 'winComparable', 'assistedLift'))
  // cycleWins() shows three wins; the cases ask for all of them, so its limit is lifted in this copy (and the copy must differ from the app's, or the limit has moved)
  .concat([(() => { const s = fnSrc(A_SRC, 'cycleWins', 'program.html'); if (!s.includes('.slice(0, 3)')) bail('program.html: cycleWins() no longer ends in .slice(0, 3). Update scripts/check_twins.js (section 11).'); return s.replace('.slice(0, 3)', '.slice(0, 99)'); })()]),
  ['weightOf', 'setsMeasure', 'histBestSet', 'cycleBestSet', 'winText', 'cycleWins', 'estimateOneRM', 'histNorm']);
run('Career Mode: a lift in its own measure (program.html weightOf, setsMeasure, histBestSet, cycleBestSet, cycleWins / career_w, career_entry_sets, career_win_gain)', () => {
  const near = (a, b) => (a == null || b == null) ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));
  MEASURE_CASES.weights.forEach(c => expect('weightOf: ' + J(c.w), c.w, A_MEAS.weightOf(c.w), { n: c.n, unit: c.u }));
  MEASURE_CASES.entries.forEach(c => {
    const e = c.entry, cb = (!e.circuit && e.ex) ? A_MEAS.cycleBestSet(e) : null, hb = cb ? A_MEAS.histBestSet(e) : null;
    const got = cb ? { u: cb.u, w: cb.w, n: cb.n, r: cb.r, idx: cb.idx, est: hb ? hb.est : null } : null, w = c.want;
    checks++;
    if (!(got == null || w == null ? got === w : got.u === w.u && near(got.w, w.w) && near(got.n, w.n) && near(got.r, w.r) && near(got.idx, w.idx) && near(got.est, w.est)))
      failures.push(`the measure of an exercise: ${c.name}\n    input    ${J(e)}\n    got      ${J(got)}\n    want     ${J(w)}`);
    if (cb) {      // the measure is the same word everywhere: setsMeasure(), the best set's, the estimate's (uStore: kg is '')
      expect('setsMeasure: ' + c.name, e.sets, [A_MEAS.setsMeasure(e.sets), hb ? (hb.u || 'kg') : cb.u], [cb.u, cb.u]);
    }
  });
  const key = w => A_MEAS.histNorm(w.name) + (w.a.u === 'kg' ? '' : '|' + w.a.u);
  // what the server pays of a win (GAME-5, 2026-10-17): both sets counted, and the weight (to the half unit, winText()'s round) or the reps went up
  const pays = w => w.a.n != null && w.b.n != null && ((w.a.w != null && w.b.w != null && Math.round((w.b.w - w.a.w) * 2) / 2 > 0) || w.b.n > w.a.n);
  MEASURE_CASES.wins.forEach(c => {
    const all = A_MEAS.cycleWins(c.sessions);
    expect('what the This cycle card shows: ' + c.name, c.sessions.map(s => s.date), all.map(w => ({ key: key(w), txt: w.txt })), c.shown);
    expect('what the server pays: ' + c.name, c.sessions.map(s => s.date), all.filter(pays).map(w => ({ key: key(w), name: w.name, gain: Math.round(w.gain * 1e4) / 1e4 })), c.pays);
  });
  // Pinned by hand: the estimate rounds to the measure's own step (2.5 kg, 5 lb, half a plate), and two measures are never one win.
  expect('estimateOneRM: 100 x 5 @8 in kg, lb and plates', null, [A_MEAS.estimateOneRM(100, 5, 8), A_MEAS.estimateOneRM(100, 5, 8, 'kg'), A_MEAS.estimateOneRM(100, 5, 8, 'lb'), A_MEAS.estimateOneRM(100, 5, 8, 'plates')], [122.5, 122.5, 125, 123.5]);
  const a = { w: 100, n: 5, r: 8, idx: 123.3, u: 'kg' }, b = { w: 225, n: 5, r: 8, idx: 277.5, u: 'lb' };
  expect('winText: a kilogram set and a pound set are never a win, whatever their numbers', null, [A_MEAS.winText(a, b), A_MEAS.winText(b, a)], [null, null]);
  expect('winText: the same two pound sets are', null, A_MEAS.winText(Object.assign({}, b, { w: 205, idx: 252.8 }), b).txt, '+20 lb, same reps, same effort');
});

/* ── the unit word (unitWord / recUnitC), 2026-10-20 ─────────────────────────── */
const A_UNIT = sandbox(null, fromA('unitWord'), ['unitWord']);
const D_UNIT = sandbox(null, [lineSrc(D_SRC, 'const REC_UNIT_C =', 'coach.html')].concat(fromD('recUnitC')), ['recUnitC']);
run('the unit word (unitWord, recUnitC)', () => {
  [undefined, null, '', 'kg', 'lb', 'plates', 'kgs', 'LB', 'plate', '<b>x</b>'].forEach(u => [0, 1, 2, 2.5, undefined].forEach(n =>
    same('unitWord vs recUnitC', [u, n], A_UNIT.unitWord(u, n), D_UNIT.recUnitC(u, n))));
});

/* ── which days are the week's plan (an optional day is never one; stage109, 2026-11-18) ─────────────────────── */
// program.html planDayIds() holds the week, counts it and closes it on these; coach.html planDaysC() is Planned = N/week; the server's
// career_weeks() leaves the same days out of `plan`. Only the JSON value true makes a day optional.
const A_PLAN = sandbox('var DATA = null;', fromA('dayIsOptional', 'planDayIds', 'dayIdIsOptional'), ['planDayIds', 'dayIdIsOptional']);
const D_PLAN = sandbox(null, fromD('dayIsOptionalC', 'dayOnceC', 'planDaysC', 'optionalDayIdsC'), ['planDaysC', 'optionalDayIdsC']);
run('the week\'s plan days (planDayIds, planDaysC / career_weeks() since stage109)', () => {
  const progs = [null, {}, { workouts: {} }, { workouts: { days: [] } },
    { workouts: { days: [{ id: 1 }, { id: 2 }, { id: 3 }] } },
    { workouts: { days: [{ id: 1 }, { id: 2 }, { id: 3, optional: true }] } },
    { workouts: { days: [{ id: 1, optional: false }, { id: 2, optional: 'true' }, { id: 3, optional: 1 }, { id: 4, optional: true }] } },
    { workouts: { days: [{ id: 1, optional: true }, { id: 2, optional: true }] } },
    { workouts: { days: [{ id: 2 }, { id: 5, optional: true }, { id: 7 }] } }];
  progs.forEach(p => {
    A_PLAN.ctx.DATA = p;
    same('planDayIds vs planDaysC', p, A_PLAN.planDayIds(), D_PLAN.planDaysC(p).map(d => String(d.id)));
    const days = (p && p.workouts && p.workouts.days) || [];
    same('dayIdIsOptional vs optionalDayIdsC', p, days.filter(d => A_PLAN.dayIdIsOptional(d.id)).map(d => String(d.id)), D_PLAN.optionalDayIdsC(p));
  });
  A_PLAN.ctx.DATA = { workouts: { days: [{ id: 1 }, { id: 2 }, { id: 3, optional: true }] } };
  expect('Day 3 marked optional is out of the plan', null, A_PLAN.planDayIds(), ['1', '2']);
  const snap = read('supabase/schema_snapshot.sql');
  const cw = snap.slice(snap.indexOf('FUNCTION public.career_weeks(p_athlete text)'), snap.indexOf('$function$;', snap.indexOf('FUNCTION public.career_weeks(p_athlete text)')));
  expect('the snapshot\'s career_weeks() leaves an optional day out of the plan (stage109), in all four places it reads the days', null,
    (cw.match(/is distinct from 'true'::jsonb/g) || []).length, 4);
});

/* ── Steps, Exercise and Total Movement (stage169, 2026-12-16) ─────────────────────────────────────────────── */
// program.html MOVE_RATE is the phone's copy of overlap_rate(): the steps a phone or watch records in a minute of each kind (Codex's trial
// rates). The server sends its own table in FW.mvc.rates, which wins; the phone's copy is for an older copy of Your weeks, and they must agree.
// Until the stage is applied the stage file is the server's text; then the snapshot. The day's arithmetic (mvcDayOf() / movement_day()) is held
// to the SQL and to the reference case by case by scripts/movement-c/sql-check.mjs (PGlite), which this run checks is still there.
run('the device steps a minute of each kind (MOVE_RATE / overlap_rate(), stage169) and the movement twin', () => {
  const snap = read('supabase/schema_snapshot.sql'), stage = read('supabase/stage169_movement.sql');
  const sql = snap.indexOf('-- OVERLAP_RATE_BEGIN') >= 0 ? snap : stage;
  const body = sql.slice(sql.indexOf('-- OVERLAP_RATE_BEGIN'), sql.indexOf('-- OVERLAP_RATE_END'));
  const S = {};
  for (const m of body.matchAll(/when '([a-z_]+)' then ([\d.]+)/g)) S[m[1]] = Number(m[2]);
  const R = sandbox(null, [lineSrc(A_SRC, 'const MOVE_RATE', 'program.html')], ['MOVE_RATE']).MOVE_RATE;
  const phone = Object.keys(R).filter(k => R[k] != null).sort();
  expect('the same kinds with a rate, on the phone and the server', null, phone, Object.keys(S).sort());
  Object.keys(S).forEach(k => expect('the rate of ' + k, k, R[k], S[k]));
  expect('Other has no rate on either side (its number is typed)', null, [R.other, 'other' in S], [null, false]);
  const chk = read('scripts/movement-c/sql-check.mjs');
  expect('sql-check.mjs holds mvcDayOf() to movement_day()', null, /fnSrc\(A, 'mvcDayOf'\)/.test(chk) && /movement_day\(/.test(chk), true);
  expect('program.html has mvcDayOf()', null, /^function mvcDayOf\(/m.test(A_SRC), true);
});

/* ── Court Log counts toward Steps (stage121, 2026-11-22) ───────────────────────────────────────────────────── */
// program.html MOVE_MET / moveCreditOf() shows the credit; the server's activity_met() / move_steps_credit() pays it. The table must be
// the same cell for cell, and the arithmetic the same (minutes x MET / 3.5, each to the nearest 100, the day capped at 70% of the target,
// from the same first day).
const A_MOVE = sandbox(null, [constSrc(A_SRC, 'MOVE_MET', 'program.html'), lineSrc(A_SRC, 'const MOVE_FROM', 'program.html'),
  lineSrc(A_SRC, 'const MOVE_FULL_FROM', 'program.html')]
  .concat(fromA('moveMet', 'moveCapOn', 'moveCreditOf')), ['MOVE_MET', 'MOVE_FROM', 'MOVE_CAP', 'MOVE_FULL_FROM', 'moveCapOn', 'moveCreditOf']);
run('the Steps credit of an activity (MOVE_MET, moveCreditOf / activity_met(), move_steps_credit() in stage121)', () => {
  const sql = read('supabase/schema_snapshot.sql');   // the live functions (stage121 put them there)
  const body = sql.slice(sql.indexOf('-- MOVE_MET_BEGIN'), sql.indexOf('-- MOVE_MET_END'));
  const S = {};
  for (const m of body.matchAll(/\('([a-z_]+)', '(easy|normal|hard)', ([\d.]+)\)/g)) (S[m[1]] = S[m[1]] || [0, 0, 0])[['easy', 'normal', 'hard'].indexOf(m[2])] = Number(m[3]);
  expect('the same kinds, in the phone and the server', null, Object.keys(A_MOVE.MOVE_MET).sort(), Object.keys(S).sort());
  Object.keys(S).forEach(k => expect('MET of ' + k + ' (easy, normal, hard)', k, A_MOVE.MOVE_MET[k], S[k]));
  const kinds = /array\[([^\]]+)\]/.exec(sql.slice(sql.indexOf('FUNCTION public.activity_kinds()')))[1].match(/'([a-z_]+)'/g).map(x => x.slice(1, -1));
  expect('activity_kinds() is the table\'s kinds', null, kinds.slice().sort(), Object.keys(S).sort());
  expect('the first day', null, A_MOVE.MOVE_FROM, (/date '(\d{4}-\d{2}-\d{2})'/.exec(sql.slice(sql.indexOf('FUNCTION public.move_credit_from()'))) || [])[1]);
  expect('the server rounds each activity to 100 steps per 3.5 MET-minutes', null, /round\(a\.minutes \* coalesce\(public\.activity_met\(a\.kind, a\.effort\), 0\) \/ 3\.5\) \* 100/.test(sql), true);
  // stage127: the cap is the day's share, 70% before move_full_from() and all of it from then on (move_cap_on())
  expect('the server caps the day at move_cap_on(day) of the target', null, /least\(per\.raw, round\(tgt\.t \* public\.move_cap_on\(per\.day\)\)::integer\)/.test(sql), true);
  expect('move_cap_on(): 0.7 before move_full_from(), 1.0 from then on', null, /case when p_day >= public\.move_full_from\(\) then 1\.0 else 0\.7 end/.test(sql) && A_MOVE.MOVE_CAP === 0.7, true);
  expect('move_full_from() is MOVE_FULL_FROM', null, A_MOVE.MOVE_FULL_FROM, (/date '(\d{4}-\d{2}-\d{2})'/.exec(sql.slice(sql.indexOf('FUNCTION public.move_full_from()'))) || [])[1]);
  const capOn = day => day >= A_MOVE.MOVE_FULL_FROM ? 1.0 : 0.7;
  const sqlCredit = (acts, t, day) => { const raw = acts.reduce((n, a) => n + (a.watch ? 0 : Math.round(a.mins * S[a.kind][['easy', 'normal', 'hard'].indexOf(a.effort)] / 3.5) * 100), 0); return { steps: Math.min(raw, Math.round(t * capOn(day))), raw }; };
  // stage154: a row saved as Already in my steps (`watch`) adds nothing, on the server and on the phone
  const mscSql = sql.slice(sql.indexOf('FUNCTION public.move_steps_credit('), sql.indexOf('$function$;', sql.indexOf('FUNCTION public.move_steps_credit(')));
  expect('move_steps_credit() on the server leaves a watch row out (stage154)', null, /and not a\.watch/.test(mscSql), true);
  expect('get_five_weeks() sends `watch` on each activity (stage154)', null, (sql.slice(sql.indexOf('FUNCTION public.get_five_weeks(')).match(/'watch', a\.watch/g) || []).length >= 2, true);
  expect('the headless stub saves p_watch and sends it back (stage154)', null, /watch: !!params\.p_watch/.test(read('scripts/headless/stub.js')), true);
  [[], [{ kind: 'tennis', mins: 60, effort: 'normal' }], [{ kind: 'padel', mins: 30, effort: 'easy' }], [{ kind: 'cycling', mins: 45, effort: 'hard' }, { kind: 'gym', mins: 20, effort: 'easy' }],
   [{ kind: 'pickleball', mins: 5, effort: 'normal' }], [{ kind: 'beach_tennis', mins: 90, effort: 'hard' }],
   [{ kind: 'tennis', mins: 60, effort: 'normal', watch: true }], [{ kind: 'padel', mins: 90, effort: 'hard', watch: true }, { kind: 'run', mins: 30, effort: 'normal' }]].forEach(acts =>
    [10000, 8000].forEach(t => ['2026-11-23', '2026-11-24', '2026-12-30'].forEach(day => same('moveCreditOf vs the server\'s arithmetic', [acts, t, day], A_MOVE.moveCreditOf(acts, t, day), sqlCredit(acts, t, day)))));
  expect('an hour of normal tennis before stage127 is 11,700 steps, capped at 7,000', null, A_MOVE.moveCreditOf([{ kind: 'tennis', mins: 60, effort: 'normal' }], 10000, '2026-11-23'), { steps: 7000, raw: 11700 });
  expect('an hour of normal tennis from stage127 fills a 10,000 day', null, A_MOVE.moveCreditOf([{ kind: 'tennis', mins: 60, effort: 'normal' }], 10000, '2026-11-24'), { steps: 10000, raw: 11700 });
  // The third copy is the headless stub's get_five_weeks / log_activity (scripts/headless/stub.js). It answered without `acts` and with
  // three court kinds for a day after stage122 changed the server, so every Steps-credit check tested a server that no longer existed
  // (found 2026-11-23 over Tara's tennis). The court kinds and the first day of `acts` are held equal to the app's and the server's.
  const court = src => { const m = /\[([^\]]*)\]/.exec(src || ''); return m ? m[1].match(/'([a-z_]+)'/g).map(x => x.slice(1, -1)) : null; };
  const STUB_SRC = read('scripts/headless/stub.js');
  const aCourt = court(lineSrc(A_SRC, 'const ACT_COURT', 'program.html'));
  const fwSql = sql.slice(sql.indexOf('FUNCTION public.get_five_weeks('));
  expect('the court kinds: program.html ACT_COURT and get_five_weeks()', null, aCourt, court('[' + ((/a\.kind in \(([^)]*)\)/.exec(fwSql) || [])[1] || '') + ']'));
  expect('the court kinds: program.html ACT_COURT and the headless stub', null, aCourt, court((/var COURT = (\[[^\]]*\])/.exec(STUB_SRC) || [])[1]));
  expect('the first day of the stub\'s `acts` is MOVE_FROM (the server\'s move_credit_from())', null, (/d\.day >= '(\d{4}-\d{2}-\d{2})'/.exec(STUB_SRC) || [])[1], A_MOVE.MOVE_FROM);
  expect('get_five_weeks() still sends `acts` (the stub builds it when a test gives none)', null, /'acts', coalesce/.test(fwSql), /fwOut\.acts = \[\]/.test(STUB_SRC));
});

/* ── The coach's habit grid copies two things from the athlete app (2026-11-23) ───────────────────────────────── */
// 1. The Steps credit: coach.html MOVE_MET_C / moveCreditOfC() is held to program.html's MOVE_MET / moveCreditOf() (and so, through the block
//    below, to the server's activity_met() / move_steps_credit()). activity_log rows say `minutes`, the phone's copy `mins`: the vectors are mapped.
const D_MOVE = sandbox(null, [constSrc(D_SRC, 'MOVE_MET_C', 'coach.html'), lineSrc(D_SRC, 'const MOVE_FROM_C', 'coach.html'),
  lineSrc(D_SRC, 'const MOVE_FULL_FROM_C', 'coach.html')]
  .concat(fromD('moveMetC', 'moveCapOnC', 'moveCreditOfC')), ['MOVE_MET_C', 'MOVE_FROM_C', 'MOVE_CAP_C', 'MOVE_FULL_FROM_C', 'moveCreditOfC']);
run('the Steps credit, coach.html copy (MOVE_MET_C, MOVE_FROM_C, MOVE_CAP_C, moveCreditOfC / program.html moveCreditOf)', () => {
  same('the MET table', null, A_MOVE.MOVE_MET, D_MOVE.MOVE_MET_C);
  same('the first day', null, A_MOVE.MOVE_FROM, D_MOVE.MOVE_FROM_C);
  same('the cap', null, A_MOVE.MOVE_CAP, D_MOVE.MOVE_CAP_C);
  same('the day the cap becomes the whole target (stage127)', null, A_MOVE.MOVE_FULL_FROM, D_MOVE.MOVE_FULL_FROM_C);
  const kinds = Object.keys(A_MOVE.MOVE_MET).concat(['nothing_known']);
  const efforts = ['easy', 'normal', 'hard', 'brutal'];
  const vecs = [[]];
  kinds.forEach(k => efforts.forEach(e => [0, 5, 20, 45, 60, 90, 150].forEach(m => vecs.push([{ kind: k, mins: m, effort: e }]))));
  vecs.push([{ kind: 'tennis', mins: 60, effort: 'hard' }, { kind: 'gym', mins: 20, effort: 'easy' }, { kind: 'run', mins: 30, effort: 'normal' }], [{ kind: 'padel', effort: 'easy' }],
    [{ kind: 'tennis', mins: 60, effort: 'normal', watch: true }], [{ kind: 'padel', mins: 90, effort: 'hard', watch: true }, { kind: 'run', mins: 30, effort: 'normal' }]);   // stage154
  vecs.forEach(acts => [10000, 8000, 7500, 0, undefined].forEach(t => ['2026-11-23', '2026-11-24', undefined].forEach(day =>
    same('moveCreditOf vs moveCreditOfC', [acts, t, day], A_MOVE.moveCreditOf(acts, t, day), D_MOVE.moveCreditOfC(acts.map(a => ({ kind: a.kind, minutes: a.mins, effort: a.effort, watch: a.watch })), t, day)))));
});
// 2. The habit config the engine is handed: program.html habLoad() merges the saved config over defaultCfg() with `on` per key; coach.html habCfgOfC()
//    must do exactly that. habLoad() is run as it stands (localStorage stubbed) beside habCfgOfC(), both on the real engine (assets/js/habits-core.js).
const H_CORE_SRC = read('assets/js/habits-core.js');
function cfgViaApp(raw, log) {
  const ctx = vm.createContext({ console });
  ctx.window = ctx;
  vm.runInContext(H_CORE_SRC, ctx);
  const store = { 'x_test_hab_log': JSON.stringify(log) };
  if (raw !== undefined) store['x_test_hab_cfg'] = JSON.stringify(raw);
  ctx.localStorage = { getItem: k => (k in store ? store[k] : null) };
  vm.runInContext(['let HAB_CFG = null, HAB_LOG = {}, HAB_VIEW = {}, HAB_UI = { day: null };', "const ATHLETE_ID = 'x_test';", 'function habViewOf(l) { return l; }', 'function habTickFiled() {}',   // habLoad() ends by ticking days the app filed itself; this check is the config merge only
    lineSrc(A_SRC, 'const habKeyCfg', 'program.html'), lineSrc(A_SRC, 'const habKeyLog', 'program.html')].concat(fromA('habOn', 'habLoad')).join('\n') + '\nhabLoad();', ctx);
  return vm.runInContext('HAB_CFG', ctx);
}
function cfgViaCoach(raw, log) {
  const ctx = vm.createContext({ console });
  ctx.window = ctx;
  vm.runInContext(H_CORE_SRC, ctx);
  vm.runInContext(fromD('habCfgOfC').join('\n'), ctx);
  ctx.raw = raw === undefined ? null : JSON.parse(JSON.stringify(raw)); ctx.log = log;
  vm.runInContext('var H = window.AAHabits; var cfg = habCfgOfC(H, raw); H.bind(cfg, log, { day: null }); H.anchorRoster();', ctx);
  return vm.runInContext('cfg', ctx);
}
run('the habit config merge (program.html habLoad / coach.html habCfgOfC)', () => {
  const log = { '2026-11-10': { steps: 5000 } };
  [undefined, {}, { onboarded: true }, { on: { mobility: true } }, { on: { supps: false, breathe: true } },
   { on: { mobility: true, c1: true }, custom: [{ id: 'c1', name: '📖 Read' }], roster: [{ from: '2026-11-12', ids: ['steps', 'sleep', 'fuel', 'water', 'strength', 'mobility', 'c1'] }] },
   { roster: [{ from: '2026-11-20', ids: ['steps'] }] }, { dark: true, v: 3, on: {} }]
    .forEach(raw => same('the config handed to the engine', raw, cfgViaApp(raw, log), cfgViaCoach(raw, log)));
});

/* ── Your Number: Steps scored against the athlete's own target (stage125, 2026-11-23) ─────────────────────── */
// program.html stepsScored() (HAB_VIEW) and the server's hab_log_credited() must score a day the same way: the credit capped at 70% of
// that day's target, then (typed + credit) x global target / the day's target, rounded; unchanged when there is no credit and no target.
const A_NUM = sandbox('var MOVE_CAP = 0.7;', [lineSrc(A_SRC, 'const MOVE_FULL_FROM', 'program.html')].concat(fromA('moveCapOn', 'stepsScored')), ['stepsScored']);
run('a day\'s Steps against the athlete\'s own target (stepsScored / hab_log_credited() since stage125)', () => {
  const snap = read('supabase/schema_snapshot.sql');
  const i = snap.indexOf('FUNCTION public.hab_log_credited(p_athlete text, p_log jsonb)');
  const fn = i < 0 ? '' : snap.slice(i, snap.indexOf('$function$;', i));
  expect('the server caps the credit at move_cap_on(day) of the day\'s own target', null, fn.includes('least(coalesce(r.raw, 0), round(v_t * public.move_cap_on(r.day)))'), true);
  expect('the server scales (typed + credit) to the global target', null, fn.includes('round((v_typed + v_cr) * v_g / v_t)'), true);
  expect('the server leaves a day with no credit and the global target as it was', null, fn.includes('if v_cr = 0 and v_t = v_g then continue; end if;'), true);
  const sql = (typed, raw, t, g, day) => { const cr = Math.min(raw, Math.round(t * (day >= '2026-11-24' ? 1.0 : 0.7))); if (cr === 0 && t === g) return null; return Math.round((typed + cr) * g / t); };
  [[5000, 3000, 7000, 10000], [8500, 0, 8500, 10000], [2000, 11700, 10000, 10000], [0, 0, 10000, 10000], [6000, 0, 6000, 10000], [3000, 9000, 6500, 10000], [12000, 0, 12000, 10000]]
    .forEach(v => ['2026-11-23', '2026-11-24'].forEach(day => same('stepsScored vs hab_log_credited()', v.concat(day), A_NUM.stepsScored(...v, day), sql(...v, day))));
  expect('8,500 of an 8,500 target scores as a full 10,000', null, A_NUM.stepsScored(8500, 0, 8500, 10000, '2026-11-24'), 10000);
});

/* ── 12. Footprint: what a finished session left behind (#139, round 14 'The Changeover', 2026-11-24) ───────────────────── */
// program.html footprintOf() (The Last Word on the finished card, Day Two on Home) and coach.html footprintOfC() (the "big day" pill beside a
// session's RPE) are one function in two copies. Both read recovery/footprint.toml as window.AAREC (assets/js/recovery.js, built by
// scripts/build_recovery.py). Here both run on the SAME sessions, histories, Court Log rows and weeks, with the real rules and a stub Spine,
// and must give the same answer; a few answers are pinned too, so the two cannot drift together into nonsense.
const REC_RULES = (() => {
  const c = vm.createContext({});
  c.window = c;
  try { vm.runInContext(read('assets/js/recovery.js'), c); } catch (e) { bail('assets/js/recovery.js does not run: ' + e.message + ' (python scripts/build_recovery.py)'); }
  if (!c.AAREC || !c.AAREC.fp) bail('assets/js/recovery.js sets no window.AAREC.fp (python scripts/build_recovery.py)');
  return JSON.parse(JSON.stringify(c.AAREC));
})();
const A_FP = sandbox(null, fromA('footprintOf'), ['footprintOf']);
const D_FP = sandbox(null, fromD('footprintOfC'), ['footprintOfC']);
run('Footprint, a finished session\'s read (footprintOf / footprintOfC, recovery/footprint.toml)', () => {
  const SP = {
    'Barbell Back Squat': { loads: ['knee', 'hip-groin', 'low-back'], impact: 'none' }, 'Box Jump': { loads: ['knee', 'ankle-foot', 'calf-achilles'], impact: 'plyometric' },
    'Drop Landing': { loads: ['knee', 'ankle-foot'], impact: 'landing' }, 'Bench Press': { loads: ['shoulder', 'elbow-forearm-wrist'], impact: 'none' },
    'Wrist Curl': { loads: ['elbow-forearm-wrist'], impact: 'none' }, 'Sprint': { loads: ['hamstring', 'calf-achilles'], impact: 'running' },
    'Pallof Press': { loads: ['trunk'], impact: 'none' }, 'Rowing': { loads: [], impact: 'none' }
  };
  const spineOf = n => SP[n] || null;
  const NAMES = Object.keys(SP).concat(['Mystery Carry', 'barbell  back squat', 'BOX JUMP']);
  const rnd = mulberry32(139);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const set = () => ({ w: pick(['', '60', '2x20']), n: pick(['', 5, '8']), r: pick(['', '6', '8', '9', '10', 9, 10, 'x']), d: pick([true, false]) });
  const entry = () => rnd() < 0.15
    ? { ex: 'Engine', block: pick(['Finisher', 'Conditioning', 'Cool Down']), circuit: true, items: [{ name: pick(NAMES) }, { name: pick(NAMES) }],
        rounds: pick([[], [{ round: 1, r: '8' }], [{ round: 1, r: '7' }, { round: 2, r: '' }, { round: 3, r: '9' }]]) }
    : { ex: pick(NAMES), block: pick(['Strength', 'Power', 'Warm-Up', 'Activation', 'Plyometrics', '', undefined]), sets: Array.from({ length: Math.floor(rnd() * 5) }, set) };
  const log = () => rnd() < 0.85 ? Array.from({ length: 1 + Math.floor(rnd() * 6) }, entry) : pick([null, [], 'nope', undefined]);
  const DATES = ['2026-11-24', '2026-11-24', '2026-11-24', '', 'bad', '2026-11-01'];
  const ago = (d, n) => { const t = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - n * 86400000; return new Date(t).toISOString().slice(0, 10); };
  const vecs = [];
  for (let i = 0; i < 400; i++) {
    const date = pick(DATES), base = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '2026-11-24';
    const s = { date, rpe: pick(['', null, '8', 8, '7', '4', 3, 10, 'x']), mins: pick([null, '', 45, '60', 0, 90]), fin: pick(['', '20:00', '19:59', '21:30', '16:59', '17:00', 'bad']), log: log() };
    const earlier = pick([null, [], 'many']) === 'many' || rnd() < 0.5
      ? Array.from({ length: Math.floor(rnd() * 9) }, () => ({ date: pick([ago(base, Math.floor(rnd() * 40)), ago(base, 200), '', base]),
          rpe: pick(['7', 6, 8, null, '']), mins: pick([60, '45', null, 0]), log: log() }))
      : pick([null, []]);
    const acts = Array.from({ length: Math.floor(rnd() * 4) }, () => ({ day: pick([ago(base, 1), base, ago(base, 2), '']), kind: pick(['tennis', 'padel', 'match', 'run']),
      mins: pick([30, 59, 60, 90, '75']), effort: pick(['easy', 'normal', 'hard']) }));
    vecs.push([s, earlier, acts, pick([1, 2, null, 3])]);
  }
  vecs.forEach(([s, earlier, acts, week]) => {
    const ctx = { rules: REC_RULES, earlier, spineOf, week, acts };
    same('footprintOf vs footprintOfC', [s, earlier, acts, week], A_FP.footprintOf(s, ctx), D_FP.footprintOfC(s, ctx));
  });
  // Pinned: the rules as recovery/RECOVERY.md states them (with the toml's numbers as shipped on 2026-11-24).
  const B = REC_RULES.fp.big, D0 = '2026-11-24';
  const sq = (r, n) => ({ ex: 'Barbell Back Squat', block: 'Strength', sets: Array.from({ length: n }, () => ({ w: '80', n: '', r: String(r), d: true })) });
  const fp = (s, earlier, acts, week) => A_FP.footprintOf(Object.assign({ date: D0, fin: '' }, s), { rules: REC_RULES, earlier: earlier || [], spineOf, week: week || null, acts: acts || [] });
  expect('a session rated at big.session_rpe is big', null, fp({ rpe: B.session_rpe, mins: 50, log: [sq(6, 3)] }).level, 'big');
  expect('one point under it, with nothing else, is normal', null, fp({ rpe: B.session_rpe - 1, mins: 50, log: [sq(6, 3)] }).level, 'normal');
  expect('rated at easy.session_rpe is easy', null, fp({ rpe: REC_RULES.fp.easy.session_rpe, mins: 30, log: [sq(5, 2)] }).level, 'easy');
  expect('big.hard_sets sets at big.hard_set_rpe make a moderate session big', null, fp({ rpe: 6, mins: 50, log: [sq(B.hard_set_rpe, B.hard_sets)] }).why, ['hardsets']);
  expect('a warm-up block\'s sets never count', null, fp({ rpe: 6, mins: 50, log: [Object.assign(sq(10, 5), { block: 'Warm-Up' })] }).hard, 0);
  const jumps = { ex: 'Box Jump', block: 'Power', sets: Array.from({ length: B.impact_sets }, () => ({ w: '', n: 4, r: '7', d: true })) };
  expect('jumps on a lower-body day are big', null, fp({ rpe: 6, mins: 50, log: [jumps, sq(6, 3)] }).why, ['impact']);
  expect('the same jumps on a day mostly upper body are not', null, fp({ rpe: 6, mins: 50, log: [jumps, { ex: 'Bench Press', block: 'Strength', sets: Array.from({ length: 12 }, () => ({ w: '60', r: '7', d: true })) }] }).level, 'normal');
  const usual = Array.from({ length: B.usual_min }, (_, i) => ({ date: ago(D0, 2 + i * 3), rpe: 7, mins: 60, log: [] }));
  expect('a load a third above the usual is big', null, fp({ rpe: 7, mins: Math.ceil(60 * B.load_over_usual), log: [] }, usual).why, ['load']);
  expect('the load rule says nothing with fewer than big.usual_min sessions', null, fp({ rpe: 7, mins: 200, log: [] }, usual.slice(1)).why, []);
  expect('an exercise with no logged set before is new', null, fp({ rpe: 6, mins: 50, log: [sq(6, 3), jumps] }, [{ date: ago(D0, 3), rpe: 6, mins: 50, log: [sq(6, 3)] }]).newEx, 1);
  expect('court: hard and long enough the day before', null, fp({ rpe: 6, mins: 50, log: [] }, [], [{ day: ago(D0, 1), kind: 'padel', mins: REC_RULES.fp.court.hard_min, effort: 'hard' }]).courtBefore, true);
  expect('court: a minute short is not', null, fp({ rpe: 6, mins: 50, log: [] }, [], [{ day: ago(D0, 1), kind: 'padel', mins: REC_RULES.fp.court.hard_min - 1, effort: 'hard' }]).courtBefore, false);
  const before = t => { const m = +t.slice(0, 2) * 60 + +t.slice(3) - 1; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  expect('finished at late.from is late, a minute before is not', null, [fp({ rpe: 6, mins: 50, fin: REC_RULES.fp.late.from, log: [] }).late, fp({ rpe: 6, mins: 50, fin: before(REC_RULES.fp.late.from), log: [] }).late], [true, false]);
});

/* ── 13. Weekly doses: the plan of ONE week (course move, step 2; SCHEMA.md → rx.weeks, day.weeks) ─────────────────────── */
// program.html resolveWeek() (the athlete's app, for the week it is in today) and coach.html resolveWeekC() (for the week a session was trained in)
// turn a programme that carries `rx.weeks` and `day.weeks` into the plan of one week. One rule in two copies: run on the SAME programmes for every
// week, same output. A programme with none of the fields must come back as the very same object on both sides (every 1:1 athlete's app is untouched),
// and planDaysC() counts the variants that share an id once, as planDayIds() does on the resolved plan.
// The version list is a const in each file (course move step 3, START-08): read from the source, never retyped here.
const verConst = (src, name) => (src.match(new RegExp('const ' + name + '\\s*=\\s*(\\[[^\\]]*\\]);')) || [])[1] || '[]';
const A_WK = sandbox('const PLAN_VERSIONS = ' + verConst(A_SRC, 'PLAN_VERSIONS') + ';',
  fromA('_hasWeeklyRx', '_hasWeekly', '_rxOfWeek', '_hasVersions', 'planVersionOf', '_inVersion', 'resolveWeek'), ['resolveWeek', 'planVersionOf']);
const D_WK = sandbox('const PLAN_VERSIONS_C = ' + verConst(D_SRC, 'PLAN_VERSIONS_C') + ';',
  fromD('_hasWeeklyRxC', '_hasWeeklyC', '_rxOfWeekC', '_hasVersionsC', 'planVersionOfC', '_inVersionC', 'resolveWeekC', 'dayIsOptionalC', 'dayOnceC', 'planDaysC', 'optionalDayIdsC'),
  ['resolveWeekC', 'planVersionOfC', 'planDaysC', 'optionalDayIdsC']);
run('Weekly doses: resolveWeek / resolveWeekC', () => {
  const rnd = mulberry32(1301);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const wkRx = () => rnd() < 0.5 ? undefined : (() => { const w = {}; [2, 3, 4, 5].forEach(k => { if (rnd() < 0.6) w[k] = pick([{ rpe: 7 }, { reps: 6, rpe: 8 }, { sets: 1, reps: 'RM', rpe: 10 }, { sets: 2 }, { time: '30s' }, {}]); }); return w; })();
  const rx = () => { const r = { sets: pick([2, 3, 4]), reps: pick([5, 6, 8]), rpe: pick([6, 7]), rest: 90 }; const w = wkRx(); if (w) r.weeks = w; return r; };
  const ex = i => rnd() < 0.2
    ? { type: 'circuit', name: 'Circuit ' + i, rx: Object.assign({ rounds: pick([2, 3]), rest: 60 }, rnd() < 0.5 ? { weeks: { 3: { rounds: 4 } } } : {}), items: [{ name: 'A', rx: rx() }, { name: 'B', rx: { reps: 10 } }] }
    : { type: 'standard', name: 'Lift ' + i, rx: rnd() < 0.1 ? undefined : rx() };
  const progs = [];
  for (let n = 0; n < 150; n++) {
    const days = [];
    for (let d = 1; d <= 3; d++) {
      const variants = rnd() < 0.5 ? [undefined] : [[1, 2, 3], [4, 5]];
      variants.forEach(wk => { const day = { id: d, blocks: [{ title: 'Primary', exercises: [ex(1), ex(2)] }] }; if (wk) day.weeks = wk; if (rnd() < 0.15) day.optional = true; days.push(day); });
    }
    progs.push({ athlete: { id: 'x' }, currentCycleIndex: 0, cycles: [{ name: 'C' }], workouts: { label: 'L', days } });
  }
  // Versions (course move step 3): a third of the programmes name versions, their days and exercises some of them, the athlete one or none.
  progs.forEach((p, n) => {
    if (n % 3) return;
    p.versions = pick([['adult', 'u16'], ['u16', 'adult'], ['adult', 'u16', 'teen'], ['teen']]);
    const v = pick(['adult', 'u16', undefined, 'teen']); if (v) p.athlete.version = v;
    p.workouts.days.forEach(d => {
      if (rnd() < 0.4) d.versions = pick([['adult'], ['u16'], ['adult', 'u16']]);
      d.blocks.forEach(b => b.exercises.forEach(e => { if (rnd() < 0.3) e.versions = pick([['adult'], ['u16']]); }));
    });
  });
  progs.forEach(p => [0, 1, 2, 3, 4, 5, 6, '3', null, undefined].forEach(w => same('resolveWeek vs resolveWeekC', [p, w], A_WK.resolveWeek(p, w), D_WK.resolveWeekC(p, w))));
  progs.forEach(p => same('planVersionOf vs planVersionOfC', [p.versions, p.athlete.version], A_WK.planVersionOf(p), D_WK.planVersionOfC(p)));
  expect('the two version lists are the same', null, verConst(A_SRC, 'PLAN_VERSIONS'), verConst(D_SRC, 'PLAN_VERSIONS_C'));
  const vp = { versions: ['adult', 'u16'], athlete: { id: 'x', version: 'u16' }, workouts: { days: [
    { id: 1, versions: ['adult'], blocks: [{ exercises: [{ name: 'Trap Bar Deadlift' }] }] },
    { id: 1, versions: ['u16'], blocks: [{ exercises: [{ name: 'Goblet Squat' }, { name: 'Jump', versions: ['adult'] }, { name: 'Skip', versions: ['u16'] }] }] },
    { id: 2, blocks: [{ exercises: [{ name: 'Plank' }] }] }] } };
  const names = p => A_WK.resolveWeek(p, 1).workouts.days.map(d => d.id + ':' + d.blocks[0].exercises.map(e => e.name).join('+'));
  expect('a u16 athlete gets the u16 day and the u16 exercises, the shared day as it is', null, names(vp), ['1:Goblet Squat+Skip', '2:Plank']);
  expect('no version on the athlete: the first of the list', null, names(Object.assign({}, vp, { athlete: { id: 'x' } })), ['1:Trap Bar Deadlift', '2:Plank']);
  expect('a resolved versioned programme carries no `versions` on a day or an exercise', null, JSON.stringify(A_WK.resolveWeek(vp, 1).workouts).includes('"versions"'), false);
  const plain = { workouts: { days: [{ id: 1, blocks: [{ exercises: [{ name: 'A', rx: { sets: 3, reps: 5 } }] }] }, { id: 2, blocks: [] }] } };
  expect('a programme with no weekly fields comes back as the SAME object (app)', null, A_WK.resolveWeek(plain, 3) === plain, true);
  expect('a programme with no weekly fields comes back as the SAME object (dashboard)', null, D_WK.resolveWeekC(plain, 3) === plain, true);
  expect('nothing and a programme with no days come back as they are', null, [A_WK.resolveWeek(null, 1), D_WK.resolveWeekC(null, 1)], [null, null]);
  const w = { workouts: { days: [
    { id: 1, weeks: [1, 2, 3], blocks: [{ exercises: [{ name: 'Squat', rx: { sets: 3, reps: 8, rpe: 6, rest: 120, weeks: { 2: { rpe: 7 }, 3: { reps: 6, rpe: 8 }, 4: { sets: 1, reps: 'RM', rpe: 10 } } } }] }] },
    { id: 1, weeks: [4], blocks: [{ exercises: [{ name: 'Squat test', rx: { sets: 1, reps: 'RM' } }] }] },
    { id: 2, blocks: [{ exercises: [{ type: 'circuit', name: 'C', rx: { rounds: 2, rest: 30, weeks: { 3: { rounds: 3 } } }, items: [{ name: 'Jump', rx: { reps: 5, weeks: { 3: { reps: 6 } } } }] }] }] }] } };
  const at = (wk, k) => k(A_WK.resolveWeek(w, wk));
  expect('week 3 of a lift: the base rx plus weeks[3], weeks removed', null, at(3, r => r.workouts.days[0].blocks[0].exercises[0].rx), { sets: 3, reps: 6, rpe: 8, rest: 120 });
  expect('week 1 (no entry for it) is the base rx', null, at(1, r => r.workouts.days[0].blocks[0].exercises[0].rx), { sets: 3, reps: 8, rpe: 6, rest: 120 });
  expect('weeks are not cumulative: week 2 does not carry week 3', null, at(2, r => r.workouts.days[0].blocks[0].exercises[0].rx), { sets: 3, reps: 8, rpe: 7, rest: 120 });
  expect('the week-4 day replaces the weeks-1-3 day, same id', null, [3, 4].map(k => at(k, r => r.workouts.days.map(d => d.id + ':' + (d.blocks[0].exercises[0] || {}).name))),
    [['1:Squat', '2:C'], ['1:Squat test', '2:C']]);
  expect('a circuit and its item both take their week', null, at(3, r => { const c = r.workouts.days[1].blocks[0].exercises[0]; return [c.rx, c.items[0].rx]; }), [{ rounds: 3, rest: 30 }, { reps: 6 }]);
  expect('a resolved programme carries no `weeks` key', null, at(3, r => JSON.stringify(r).includes('"weeks"')), false);
  expect('the source programme is not touched', null, (() => { const before = JSON.stringify(w); A_WK.resolveWeek(w, 3); D_WK.resolveWeekC(w, 3); return JSON.stringify(w) === before; })(), true);
  expect('planDaysC counts days that share an id once; a day with no weeks is counted as it always was', null,
    [D_WK.planDaysC(w).length, D_WK.planDaysC({ workouts: { days: [{ id: 1 }, { id: 1 }, { id: 2, optional: true }] } }).length, D_WK.optionalDayIdsC({ workouts: { days: [{ id: 3, weeks: [1], optional: true }, { id: 3, weeks: [2], optional: true }] } })], [2, 2, ['3']]);
});

/* ── 14. The course's 85% (course move, step 9; program.html courseWeeksCore / courseCountOf, coach.html courseWeeksC / courseCountC) ─────────────────────── */
// The weeks of a course run (a week is 7 days that are not paused; the baseline cycle is week 0 and never counted), the main sessions of each (the non-optional days of
// the week, in the athlete's version), and the count (a session counts inside its own week, one main session a day, the target 85% of the main sessions, missed = the
// weeks that are over). The athlete's app draws it on Home, the dashboard on a buyer's roster row: the same programmes and sessions in, the same answer out.
const constNum = (src, name) => +((src.match(new RegExp('const ' + name + '\\s*=\\s*(\\d+)')) || [])[1] || NaN);
const A_GU = sandbox('const PLAN_VERSIONS = ' + verConst(A_SRC, 'PLAN_VERSIONS') + '; const GUAR_PCT = ' + constNum(A_SRC, 'GUAR_PCT') + '; const GUAR_RISK_SLACK = ' + constNum(A_SRC, 'GUAR_RISK_SLACK') + ';',
  fromA('cycleDayNo', '_hasVersions', 'planVersionOf', '_inVersion', 'dayIsOptional', 'coursePausesOf', 'courseMainIds', 'courseWeeksCore', 'courseCountOf'), ['courseWeeksCore', 'courseCountOf']);
const D_GU = sandbox('const PLAN_VERSIONS_C = ' + verConst(D_SRC, 'PLAN_VERSIONS_C') + '; const GUAR_PCT_C = ' + constNum(D_SRC, 'GUAR_PCT_C') + '; const GUAR_RISK_SLACK_C = ' + constNum(D_SRC, 'GUAR_RISK_SLACK_C') + ';',
  fromD('dayNumC', '_hasVersionsC', 'planVersionOfC', '_inVersionC', 'dayIsOptionalC', 'coursePausesC', 'courseMainIdsC', 'courseWeeksC', 'courseCountC'), ['courseWeeksC', 'courseCountC']);
run('The course\'s 85%: courseWeeksCore + courseCountOf / courseWeeksC + courseCountC', () => {
  expect('the guarantee\'s numbers are the same in both files', null, [constNum(A_SRC, 'GUAR_PCT'), constNum(A_SRC, 'GUAR_RISK_SLACK')], [constNum(D_SRC, 'GUAR_PCT_C'), constNum(D_SRC, 'GUAR_RISK_SLACK_C')]);
  const rnd = mulberry32(1409);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const ymd = n => { const d = new Date(Date.UTC(2026, 0, 1) + n * 86400000); return d.toISOString().slice(0, 10); };
  for (let n = 0; n < 120; n++) {
    const mk = (id, weeks, extra) => Object.assign({ id, weeks, blocks: [] }, extra || {});
    const dayList = () => { const out = [mk(1, [1, 2, 3, 4]), mk(2, [1, 2, 3, 4])]; if (rnd() < 0.6) out.push(mk(3, pick([[1], [3, 4], [2, 4]]))); if (rnd() < 0.5) out.push(mk(7, [1, 2, 3, 4], { optional: true })); if (rnd() < 0.3) out.push(mk(8, [1, 2, 3, 4], { versions: ['u16'] })); if (rnd() < 0.2) out.push(mk(0, [0])); return out; };
    const start = 40 + Math.floor(rnd() * 30);
    const pauses = [], k = Math.floor(rnd() * 3);
    for (let i = 0; i < k; i++) pauses.push({ from: start + 7 + 3 + i * 9 + Math.floor(rnd() * 5), days: 1 + Math.floor(rnd() * 5) });
    const pd = pauses.reduce((t, p) => t + p.days, 0);
    const bl = Math.floor(rnd() * 2) ? 4 : 5;
    const c1s = start + 7, c1e = c1s + bl * 7 - 1 + pd, c2s = c1e + 1, c2e = c2s + 28 - 1;
    const prog = { athlete: { id: 'tps-x', version: pick(['adult', 'u16', undefined]) }, versions: pick([['adult', 'u16'], undefined]), currentCycleIndex: pick([0, 1, 2]),
      cycles: [{ name: 'W0', baseline: true, startDate: ymd(start), endDate: ymd(start + 6) }, { name: 'B1', startDate: ymd(c1s), endDate: ymd(c1e), days: dayList() }, { name: 'B2', startDate: ymd(c2s), endDate: ymd(c2e), days: dayList() }],
      workouts: { days: dayList() } };
    if (rnd() < 0.15) prog.cycles[2].startDate = undefined;
    const run = { startedOn: ymd(start), pauses: pauses.map(p => ({ from: ymd(p.from), days: p.days })), repeat: pick([0, 0, 1]) };
    const wA = A_GU.courseWeeksCore(prog, run), wD = D_GU.courseWeeksC(prog, run);
    same('courseWeeksCore vs courseWeeksC', [prog, run], wA, wD);
    const sessions = [];
    for (let i = 0; i < 40; i++) sessions.push({ no: Math.floor(Date.UTC(2026, 0, 1) / 86400000) + start + Math.floor(rnd() * 80), day: String(pick([0, 1, 2, 3, 7, 8, 1, 2])) });
    const today = Math.floor(Date.UTC(2026, 0, 1) / 86400000) + start + Math.floor(rnd() * 90);
    same('courseCountOf vs courseCountC', [wA.length, sessions.length, today, run.repeat], A_GU.courseCountOf(wA, sessions, today, run.repeat > 0), D_GU.courseCountC(wD, sessions, today, run.repeat > 0));
  }
  // by hand: two main days a week for 4 weeks, one pause of 3 days inside week 2, 85% of 8 is 7 (6.8 up)
  const hp = { athlete: {}, currentCycleIndex: 1, cycles: [{ baseline: true, startDate: '2026-03-01', endDate: '2026-03-07' }, { startDate: '2026-03-08', endDate: '2026-04-07', days: [{ id: 1, weeks: [1, 2, 3, 4] }, { id: 2, weeks: [1, 2, 3, 4] }, { id: 3, optional: true }] }], workouts: { days: [{ id: 1, weeks: [1, 2, 3, 4] }, { id: 2, weeks: [1, 2, 3, 4] }, { id: 3, optional: true }] } };
  const hr = { startedOn: '2026-03-01', pauses: [{ from: '2026-03-17', days: 3 }] };
  const hw = A_GU.courseWeeksCore(hp, hr), dn = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) / 86400000;
  expect('4 weeks, the pause lengthens week 2 to 10 days and marks it paused', null, hw.map(w => [w.n, w.to - w.from + 1, w.paused, w.ids.join('/')]), [[1, 7, false, '1/2'], [2, 10, true, '1/2'], [3, 7, false, '1/2'], [4, 7, false, '1/2']]);
  const hc = A_GU.courseCountOf(hw, [{ no: dn('2026-03-09'), day: '1' }, { no: dn('2026-03-09'), day: '2' }, { no: dn('2026-03-16'), day: '1' }, { no: dn('2026-03-20'), day: '3' }], dn('2026-03-25'), false);
  expect('one a day counts once, an add-on never; week 2 is over: 1 of 2 done, the target is 7 of 8', null, [hc.done, hc.missed, hc.total, hc.target, hc.state], [2, 2, 8, 7, 'lost']);
});

// 14b. The monthly goal's count (redesign stage 4): program.html goalCount() on the Progress card, coach.html goalCountC() under the athlete's name.
const G_A = sandbox('', fromA('goalCount'), ['goalCount']), G_D = sandbox('', fromD('goalCountC'), ['goalCountC']);
run('Monthly goal count: goalCount / goalCountC', () => {
  const lines = ['3 sessions a week', 'Train 2 workouts per week, no excuses', '12 sessions this month', '8 finished sessions in the month', 'Sleep better', '', '0 sessions a week', 'Hit 4 full sessions each week'];
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-17', '2026-11-30', '2026-12-30', 'bad', null];
  [undefined, '2026-11-26', '2026-12-15', '2027-01-04T00:00:00Z'].forEach(st => lines.forEach(l => ['2026-12', '2026-11', '2027-02', 'x'].forEach(m => same('goalCount vs goalCountC', [l, m, st], G_A.goalCount(l, m, dates, st), G_D.goalCountC(l, m, dates, st)))));
  expect('3 a week in December 2026: weeks of 30 Nov, 7, 14, 21, 28 Dec; two held 3', null, G_A.goalCount('3 sessions a week', '2026-12', dates), { have: 2, of: 5, unit: 'weeks' });
  // C-4 (2026-12-10): weeks start on the cycle's start day. A Thursday start (26 Nov): 26 Nov, 3, 10, 17, 24, 31 Dec; two weeks hold 3.
  expect('3 a week, cycle from Thursday 26 Nov: six Thursday weeks, two held 3', null, G_A.goalCount('3 sessions a week', '2026-12', dates, '2026-11-26'), { have: 2, of: 6, unit: 'weeks' });
  expect('a Monday start counts as before', null, G_A.goalCount('3 sessions a week', '2026-12', dates, '2026-11-30'), { have: 2, of: 5, unit: 'weeks' });
  expect('a goal in words counts like digits', null, G_A.goalCount('Four sessions a week, no gaps.', '2026-12', dates), G_A.goalCount('4 sessions a week', '2026-12', dates));
  expect('another measure draws no ring', null, G_A.goalCount('Sleep better', '2026-12', dates), null);
});

// 15. Players' words (stage152, 2026-12-08): the five score words. The athlete taps one in program.html and Amir reads the same word in coach.html
// (Came in, Needs you, Their words), so the two WORDS_SCORE arrays must be one list in one order.
const scoreWordsOf = (src, file) => { const m = src.match(/const WORDS_SCORE\s*=\s*(\[[^\]]*\]);/); if (!m) bail(file + ': const WORDS_SCORE = [...] is missing'); return (new Function('return ' + m[1]))(); };
run("Players' words: WORDS_SCORE / WORDS_SCORE", () => {
  const a = scoreWordsOf(A_SRC, 'program.html'), d = scoreWordsOf(D_SRC, 'coach.html');
  expect('the five score words are the same in both files', null, a, d);
  expect('there are five of them (score 1 to 5)', null, a.length, 5);
});

/* ── 16. Personal records: the count (records Phase 0, 2026-12-13; docs/progress-records-brief.md) ───────────────────────────────────────── */
// The career counts and pays a personal_best fact (career_derive(), supabase/schema_snapshot.sql, the Personal Records CTE); a phone with no career
// profile (offline, before it arrives) counts the same thing itself: program.html recordEvents() / recordCount(). Both are held to this one table:
//   · here, recordEvents() is run on each case's stored list and must give the records named in `want` (lift as stored | day [| lb or plates]);
//   · scripts/career/rehearse.mjs (section 12) reads this same table (between the two RECORD_CASES markers, as JSON), saves each list through
//     save_progress() as a made-up athlete and holds career_derive()'s personal_best refs to the same answers, on PGlite.
// The cases are the brief's (a first estimate, a max typed in then two automatic ones, mixed units, deletion, several on one day) and the edges
// of the SQL (the newest write per day, ties, text numbers, bad dates, truthy flags, the name as stored). Change both copies together, or neither.
// RECORD_CASES:begin
const RECORD_CASES = [
 {
  "name": "a first automatic estimate is a baseline, never a record (the real account: Machine Shoulder Press 55 kg, and an assisted lift's deletion marker)",
  "recs": [
   {
    "lift": "Machine Shoulder Press",
    "kg": 55,
    "d": "2026-10-25",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Machine Assisted Pull-Up",
    "d": "2026-10-25",
    "del": true,
    "t": 1796691809352
   }
  ],
  "want": []
 },
 {
  "name": "a max typed in (100), then two automatic ones that beat it (105, 110) in separate sessions: two records",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 5
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 110,
    "d": "2026-10-15",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08",
   "Barbell Back Squat|2026-10-15"
  ]
 },
 {
  "name": "a max typed in or tested is a benchmark, never a record itself, even when it beats",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 120,
    "d": "2026-10-08",
    "t": 9
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 125,
    "d": "2026-10-15",
    "t": 9,
    "test": true
   }
  ],
  "want": []
 },
 {
  "name": "a test sets the bar: the automatic number after it counts",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 5,
    "test": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 102.5,
    "d": "2026-10-20",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-20"
  ]
 },
 {
  "name": "mixed units: each measure is its own series; the first number in pounds beats nothing, a later one does",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 225,
    "d": "2026-10-05",
    "t": 0,
    "auto": true,
    "u": "lb"
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 235,
    "d": "2026-10-12",
    "t": 0,
    "auto": true,
    "u": "lb"
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-19",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-12|lb",
   "Barbell Back Squat|2026-10-19"
  ]
 },
 {
  "name": "mixed units on one day: a kg and an lb record the same day are two records",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 225,
    "d": "2026-10-01",
    "t": 0,
    "auto": true,
    "u": "lb"
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 235,
    "d": "2026-10-08",
    "t": 0,
    "auto": true,
    "u": "lb"
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08",
   "Barbell Back Squat|2026-10-08|lb"
  ]
 },
 {
  "name": "plates are a measure too; an unknown unit word reads as kilograms",
  "recs": [
   {
    "lift": "Machine Leg Press",
    "kg": 8,
    "d": "2026-10-01",
    "t": 0,
    "auto": true,
    "u": "plates"
   },
   {
    "lift": "Machine Leg Press",
    "kg": 9,
    "d": "2026-10-08",
    "t": 0,
    "auto": true,
    "u": "plates"
   },
   {
    "lift": "Machine Leg Press",
    "kg": 150,
    "d": "2026-10-02",
    "t": 0,
    "auto": true,
    "u": "kgs"
   },
   {
    "lift": "Machine Leg Press",
    "kg": 160,
    "d": "2026-10-09",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Machine Leg Press|2026-10-08|plates",
   "Machine Leg Press|2026-10-09"
  ]
 },
 {
  "name": "a deleted record (its marker newer than it) is gone, and sets no bar",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "d": "2026-10-08",
    "del": true,
    "t": 9
   }
  ],
  "want": []
 },
 {
  "name": "a deleted baseline: the next number becomes the first and is no record; the one after is",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "d": "2026-10-01",
    "del": true,
    "t": 9
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 110,
    "d": "2026-10-15",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-15"
  ]
 },
 {
  "name": "a deletion marker in pounds leaves the kilogram record of that day alone",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "d": "2026-10-08",
    "del": true,
    "t": 9,
    "u": "lb"
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08"
  ]
 },
 {
  "name": "a marker older than the entry it shares the day with loses: the entry stands",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 20,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "d": "2026-10-08",
    "del": true,
    "t": 9
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08"
  ]
 },
 {
  "name": "same day, same lift: the newest write speaks for the day (a max typed in over the automatic one: no record)",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 107.5,
    "d": "2026-10-08",
    "t": 9
   }
  ],
  "want": []
 },
 {
  "name": "same day, a tie on the write time: the first in the list speaks",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 107.5,
    "d": "2026-10-08",
    "t": 0
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08"
  ]
 },
 {
  "name": "same day, two lifts: two records",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Bench Press",
    "kg": 70,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Bench Press",
    "kg": 72.5,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Bench Press|2026-10-08",
   "Barbell Back Squat|2026-10-08"
  ]
 },
 {
  "name": "the server takes the stored list on trust: an automatic number lower than the last still counts when an earlier day exists (the phone never writes one)",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 110,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08"
  ]
 },
 {
  "name": "a number of 0, none, or a word is no entry and no bar; a number as text counts",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 0,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": null,
    "d": "2026-10-02",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": "100kg",
    "d": "2026-10-03",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": "100",
    "d": "2026-10-04",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": " 105 ",
    "d": "2026-10-05",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-05"
  ]
 },
 {
  "name": "a bad date is no entry; a date with a time reads as its day",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-02-30",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01T08:00:00Z",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-02",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 110,
    "d": "yesterday",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-02"
  ]
 },
 {
  "name": "auto must be truthy: 1 or \"yes\" count, false, 0 or \"\" do not",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-02",
    "t": 0,
    "auto": 1
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 110,
    "d": "2026-10-03",
    "t": 0,
    "auto": "yes"
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 115,
    "d": "2026-10-04",
    "t": 0,
    "auto": false
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 120,
    "d": "2026-10-05",
    "t": 0,
    "auto": 0
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 125,
    "d": "2026-10-06",
    "t": 0,
    "auto": ""
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-02",
   "Barbell Back Squat|2026-10-03"
  ]
 },
 {
  "name": "the name AS STORED: a rename between cycles starts a new series on the server (records Phase 1 decides identity); case counts too",
  "recs": [
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   },
   {
    "lift": "barbell back squat",
    "kg": 110,
    "d": "2026-10-15",
    "t": 0,
    "auto": true
   }
  ],
  "want": []
 },
 {
  "name": "an assisted lift's automatic entries count until a phone turns them into markers (the server reads no name; the phone stops filing them)",
  "recs": [
   {
    "lift": "Machine Assisted Pull-Up",
    "kg": 60,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Machine Assisted Pull-Up",
    "kg": 65,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Machine Assisted Pull-Up|2026-10-08"
  ]
 },
 {
  "name": "an entry with no lift or no day, or not an object, is skipped",
  "recs": [
   {
    "lift": "",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "",
    "t": 0,
    "auto": true
   },
   "x",
   null,
   [
    1
   ],
   {
    "lift": "Barbell Back Squat",
    "kg": 100,
    "d": "2026-10-01",
    "t": 0,
    "auto": true
   },
   {
    "lift": "Barbell Back Squat",
    "kg": 105,
    "d": "2026-10-08",
    "t": 0,
    "auto": true
   }
  ],
  "want": [
   "Barbell Back Squat|2026-10-08"
  ]
 }
];
// RECORD_CASES:end
const A_REC = sandbox('', fromA('recTruthy', 'recDay', 'recNum', 'recordEvents'), ['recordEvents']);
run('Personal records, the count: recordEvents / career_derive() personal_best (RECORD_CASES)', () => {
  RECORD_CASES.forEach(c => expect('records: ' + c.name, c.recs, A_REC.recordEvents(JSON.parse(JSON.stringify(c.recs))).map(e => e.lift + '|' + e.d + (e.u ? '|' + e.u : '')).sort(), c.want.slice().sort()));
});

/* ── report ───────────────────────────────────────────────────────────────── */
if (failures.length || chipsFailures.length) {
  console.error('\ncheck_twins: ' + (failures.length + chipsFailures.length) + ' problem' + (failures.length + chipsFailures.length === 1 ? '' : 's') + ' (of ' + checks + ' checks):\n');
  failures.slice(0, 40).forEach(f => console.error('  ✗ ' + f + '\n'));
  if (failures.length > 40) console.error('  … and ' + (failures.length - 40) + ' more\n');
  chipsFailures.forEach(f => console.error('  ✗ ' + f + '\n'));
  if (failures.length) console.error('coach.html and program.html hold one rule in two copies. Change BOTH (or, if the difference is intended, say so in this script\'s header).');
  process.exit(1);
}
console.log('check_twins: all ' + checks + ' checks agree.');
