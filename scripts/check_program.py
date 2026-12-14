#!/usr/bin/env python3
"""Check a built programme (data/<id>.json) against the house rules, BEFORE any review.

Why this exists (Amir, 2026-09-25, "yes, do all five"): a new athlete's first programme took
~2 h 40 min of work, and most of it was a three-agent review panel re-finding things a script can
find: a muscle under the 10-set floor, a banned hold hiding in a setup, a 6-set exercise, a note
that took RPE below 6. The panel caught 14 must-fixes; about a third were mechanical. So the
mechanical rules live here, the review keeps only the judgment, and a returning athlete's cycle
needs no reviewer at all unless Amir asks.

Plain Python 3, standard library only, so it runs wherever the pipeline does. Nothing here touches
the database: the one lookup it needs is printed by --spine-sql for you to run and save.

  python3 scripts/check_program.py data/<id>.json [options]

  --tables FILE   write the per-muscle volume table and the per-day load (markdown) to FILE: they are
                  the coaching log's Volume & Dose section, pasted as written.
  --exercises FILE  write the per-exercise table (day, exercise, sets, what it counts toward) to FILE,
                  for chat when a count is in question; never pasted into the log (VOL-10, 2026-11-20). Counted from each
                  exercise's Spine credits and cost (stage39), so it needs --spine. The volume
                  checks themselves (floors, over 20, per-session, flat week, back-to-back) run
                  whenever --spine is given. (--log, the hand-typed table this replaced, is retired.)
                  The day table also carries each day's modelled minutes, and the expected real
                  minutes once last cycle's logs give a real-to-model ratio, so the log keeps them
                  for the next cycle's time check (2026-09-27). A last cycle still in the old chips[]
                  format is read through chips.js's own converter first (2026-10-17).
  --floor         the programme's aim is to get strong and build muscle (Amir, 2026-09-26:
                  "that rule is based on science of hypertrophy, for athletes, do what is best
                  for them"): every major muscle (quads, hamstrings, glutes, back, chest,
                  shoulder) >= 10 sets/week. Not for a sport-performance athlete. Replaces
                  --female, which only floored women's lower body.
  --floor-except  comma list of major muscles excused from the floor, each for a reason the
                  spec states (chest, posture). Without it, the spec's "floor-except: ..." line
                  is used
  --proven        the athlete has PROVEN the volume in our own logs, so an exercise may carry
                  more than 4 sets (Amir, 2026-09-26: a self-described "pro" is not proof)
  --taper TEXT    the competition (and its date) this cycle's final week tapers into, ONLY one Amir named
                  (REC-4, 2026-10-19): the final week's back-off is then required. Without it, the spec's
                  "taper: ..." line is used ("-" = none), and with none the final week trains as written:
                  a number there warns, and so does a note when no lift is flagged for a retest (a
                  Testing week cuts volume on some lifts, in words). (--no-backoff, its opposite, is retired.)
  --new           a new athlete's first cycle: no weighted exercise under 8 reps, no working
                  circuits (supersets) at all, and a first-week note. Also switched on by
                  itself when currentCycleIndex is 0
  --reentry       a returning athlete's first cycle after 3+ weeks off (VOL-11, 2026-10-18): only
                  the 8-rep floor, none of --new's other checks, and a retest flag must be 8RM or
                  more. Without it, the spec's "reentry: <reason>" line switches it on ("-" = no)
  --cap MIN       the session cap in minutes (default 60). SOFT: a day past it is a WARN, never a
                  FAIL (Amir, 2026-09-26: the form's session length is a guess). Pass the
                  athlete's real logged minutes when you have them.
  --ban WORDS     comma list of words this athlete must not be given (goblet,hanging,...);
                  without it, the spec's "bans: ..." line is used
  --spec FILE     the design spec: its fallback lines are scanned for banned words too
  --week DAYS     the example week, e.g. "Sat:1,Sun:2,Mon:3,Wed:4" (back-to-back check); without it,
                  the spec's "week: ..." line is used. A week it cannot read is a WARN; "week: -" says
                  there is none
  --spine FILE    the saved result of --spine-sql: the Spine gate, the volume count, the Quality
                  Map, "weighted" for the 8-rep rule, and (from last cycle and the Exercise Ledger in the same
                  result) the continuity checks: kept accessories, a kept dose that didn't move,
                  a Disliked / Pain-flagged / Banned exercise back. The spec's "keep:" and
                  "reintroduce:" lines name the ones kept or brought back on purpose, with reasons
                  in brackets (a comma inside the brackets is fine)
                  It also says how every card's NAME resolves in the Spine (the name scan that was
                  a separate node step in /program-assemble until 2026-09-27), and it carries
                  checksums: a saved copy that differs from what the server sent stops the run.
                  Since 2026-10-11 each line also says whether the entry has steps (How to do it,
                  CUE-6), and the result carries each entry's purpose for the Because audit.
                  With it, one INFO line counts the week's plyometric contacts and throws (2026-10-17):
                  quote that number, never a sum made by hand
  --spine-sql     print the one query whose result is the --spine file, then stop
  --art WORD      the cycle's art word for the headline check, when the built file has none
  --stage S       build = straight after design, before engage writes any text: every
                  programming check, none of the text ones. final (default) = everything
  --fingerprint   print the content fingerprint and the SQL that computes the server's, then stop

In the full run it also reads the spec's "obligations:" block (the notes this cycle must carry)
and fails any key that no notes card's `tags` (or, for backoff/week1, the week note on that week) carries.
`backoff` belongs on that list only with a taper (REC-4), and listing it without one warns.

The athlete profile (a ```profile block at the top of the spec, else the one stored at the top of
the coaching log, which --spine-sql returns) sets --floor (aim: strength-muscle), --proven, the
bans, floor-except and --cap, so no run has to remember them. A flag typed here overrides it.

Exit code 1 if anything FAILs. FAIL = a house rule is broken. WARN = look at it.
"""
import argparse, copy, datetime, decimal, hashlib, json, os, re, subprocess, sys, unicodedata

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Windows prints through cp1252, which has no ≈ or → (both in this script's report) and
# crashed the run on Amir's PC; the report is UTF-8 everywhere (2026-09-26).
for _stream in (sys.stdout, sys.stderr):
    _stream.reconfigure(encoding='utf-8')

# The ten qualities, in the app's sort order (tie-break), and each cycle art word's headline.
QUALITIES = ['strength', 'muscle', 'power', 'spring', 'speed', 'brakes', 'rotation', 'engine', 'armour', 'movement']
ART_HEADLINE = {'iron': 'strength', 'build': 'muscle', 'voltage': 'power', 'spring': 'spring',
                'brakes': 'brakes', 'engine': 'engine', 'armour': 'armour'}  # bedrock/peak/reset: none
PREP = re.compile(r'warm|mobility|activation|cool|prime|prep', re.I)  # = isPrepBlockTitle()
# block.family (SCHEMA.md, 2026-12-13): when a block names one, it decides; a block with none is judged by its title (PREP).
FAMILIES = ('warm-up', 'cool-down', 'primary', 'power', 'accessory', 'core', 'care', 'conditioning', 'recovery', 'tests')
def is_prep(b):
    f = b.get('family').strip().lower() if isinstance(b.get('family'), str) else ''
    return f in ('warm-up', 'cool-down') if f in FAMILIES else bool(PREP.search(b.get('title') or ''))
def family_of_title(title):
    """The family a block's TITLE says, or None when it says none (a free name: "Raise", "Load It"). The same rules as program.html's
    blockKindOf() for a block with no family, so a family filled from the title draws what the title drew. spec_to_workouts.py writes it on
    every block it builds; set_families.py fills a Library workout or a programme file with it."""
    t = (title or '').lower()
    if re.search(r'^tests?\b|^testing\b', t): return 'tests'
    if 'cool' in t: return 'cool-down'
    if PREP.search(t): return 'warm-up'
    if re.search(r'recover|stretch|flexib|regen|breath', t): return 'recovery'
    if re.search(r'\bcore\b|trunk|anti.?rot|brace|\bcarr(y|ies)\b', t): return 'core'
    if re.search(r'prehab|shoulder|forearm|wrist|elbow|calf|achilles|groin|hamstring|tendon|\bhealth\b|\bcare\b', t): return 'care'
    if re.search(r'repeat.?sprint', t): return 'conditioning'
    if re.search(r'plyo|power|jump|med.?ball|rotational|explos|speed|sprint|agility|throw|reaction|first step|braking|footwork|landing', t): return 'power'
    if re.search(r'condition|cardio|engine|aerobic|hiit|metcon|interval|endur|finisher', t): return 'conditioning'
    if re.search(r'accessor|single.?leg|upper.?body|\bpull\b|\bpress\b|\barms?\b', t): return 'accessory'
    if re.search(r'primary|main|strength|lift|hypertroph', t): return 'primary'
    return None
QM_COVERAGE = 0.7
WEEKDAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri']
MUSCLE_ALIAS = {'quad': 'quads', 'quadriceps': 'quads', 'hams': 'hamstrings', 'hamstring': 'hamstrings',
                'glute': 'glutes', 'shoulders': 'shoulder', 'calf': 'calves', 'adductor': 'adductors',
                'forearms': 'forearm', 'bicep': 'biceps', 'tricep': 'triceps', 'lats': 'back'}
LOWER = ('quads', 'hamstrings', 'glutes')
# The major muscles a strength-and-muscle programme floors at 10 sets a week (--floor).
MAJOR = ('quads', 'hamstrings', 'glutes', 'back', 'chest', 'shoulder')
NEGATION = re.compile(r"\b(no|not|never|nothing|without|avoid|avoids|banned|ban|instead of|skip|don't|do not|"
                      r"are out|is out|ruled out|off the table)\b", re.I)
# The pill (`intent`) comes from this closed list: at most two values, never two from one group, joined
# by " · " (CHP-2; Amir, 2026-10-11, "all recommended, go ahead"). Its home in words is SCHEMA.md →
# *`intent`: the pill list*. assets/js/chips.js holds the same object between its PILLS markers, and
# scripts/check_parity.py fails when the copies disagree. A new value joins only on Amir's word.
# `synonyms` maps an old spelling to the value it became (matched lower case, spaces trimmed).
PILLS = {
    "hands": ["neutral grip", "wide grip", "overhand grip", "underhand grip", "straps"],
    "lead": ["left side first", "right side first", "alternate sides"],
    "intent": ["max intent", "max speed", "90% speed", "drive up fast", "stick the landing", "fast contact"],
    "hold": ["hold at the top", "mid-range hold", "hold at 90°"],
    "brakes": ["stop in two steps", "stick the outside leg"],
    "pace": ["easy pace"],
    "synonyms": {
        "right leg first": "right side first", "right hand first": "right side first",
        "left leads": "left side first", "left leg first": "left side first", "left hand first": "left side first",
        "fast turnover": "fast contact", "minimal ground time": "fast contact",
        "max power": "max intent", "all out": "max intent",
        "double overhand grip": "overhand grip", "double overhand": "overhand grip",
        "stick landing": "stick the landing", "stick landing 2s": "stick the landing",
        "stick 2s": "stick the landing", "stick 2 seconds": "stick the landing",
        "fast off the floor": "drive up fast",
        "talk test": "easy pace", "conversational pace": "easy pace",
        "conversational the whole way": "easy pace", "easy, keep moving": "easy pace",
        "stop on the outside leg": "stick the outside leg",
        "build to 90%": "90% speed",
        "hold at top": "hold at the top"}}
PILL_GROUP = {v.lower(): g for g, vs in PILLS.items() if g != 'synonyms' for v in vs}
PILL_OLD = {k.lower(): v for k, v in PILLS['synonyms'].items()}
PAIRING = re.compile(r'super-?set|paired with|pair with|complex with', re.I)
TEMPO_WORDS = re.compile(r'\d\s*s\b|\bsec|second|eccentric|concentric|pause|tempo|\bslow', re.I)

def pill_values(s):
    """The values in one `intent` string: split on the middle dot, spaces trimmed."""
    return [p.strip() for p in str(s or '').split('·') if p.strip()]

out = {'FAIL': [], 'WARN': [], 'INFO': []}
# Every FAIL and WARN names the rule it enforces, from the rule index at the top of
# .claude/COACHING-PRINCIPLES.md (2026-09-26: one owner per rule; skills and this script cite it).
# scripts/check_rule_index.py holds the index's Check column to the ids cited here.
def tagged(m, rules): return (f"[{' · '.join(rules)}] " if rules else '') + m
def fail(m, *rules): out['FAIL'].append(tagged(m, rules))
def warn(m, *rules): out['WARN'].append(tagged(m, rules))
def info(m): out['INFO'].append(m)

def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None

def secs(v):
    """'30s' -> 30, '5 min' -> 300, '1:30' -> 90, 20 -> 20."""
    if v is None: return None
    if isinstance(v, (int, float)): return float(v)
    s = str(v).strip().lower()
    m = re.match(r'^(\d+):(\d{2})$', s)
    if m: return int(m.group(1)) * 60 + int(m.group(2))
    m = re.match(r'^(\d+(?:\.\d+)?)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes)?$', s)
    if not m: return None
    n = float(m.group(1))
    return n * 60 if (m.group(2) or 's').startswith('m') else n

def metres(v):
    m = re.match(r'^\s*(\d+(?:\.\d+)?)\s*m\b', str(v or ''))
    return float(m.group(1)) if m else None

# ── walking the programme ──────────────────────────────────────────────────────
def exercises(data):
    """(day, block, exercise, item-or-None) for every exercise and circuit item."""
    for d in (data.get('workouts') or {}).get('days') or []:
        for b in d.get('blocks') or []:
            for ex in b.get('exercises') or []:
                yield d, b, ex, None
                for it in ex.get('items') or []:
                    yield d, b, ex, it

# ── an optional day (2026-11-18; SCHEMA.md → workouts.days[n], "optional": true) ──
# Amir wanted an easy zone 2 day an athlete may do or skip. It is shown and logged like any day, but it is never one of the week's plan
# days: the app and the server (career_weeks(), stage109) hold the week on the plan days alone. So the weekly numbers here leave it out too:
# no set on it counts toward a muscle's floor (VOL-4), the week's day loads (VOL-2) or the week's contacts, because the athlete may skip it.
def optional_day(d): return isinstance(d, dict) and d.get('optional') is True

def plan_exercises(data):
    """exercises(), but only on the plan days: an optional day's work never counts toward the week."""
    for d, b, ex, it in exercises(data):
        if not optional_day(d): yield d, b, ex, it

def check_optional(data):
    days = [d for d in (data.get('workouts') or {}).get('days') or [] if isinstance(d, dict)]
    for d in days:
        if 'optional' in d and not isinstance(d['optional'], bool):
            fail(f"Day {d.get('id')}: optional is {d['optional']!r}: write true (an optional day) or leave the key out (SCHEMA.md → workouts.days[n])")
    opt = [d for d in days if optional_day(d)]
    if not opt: return
    if len(opt) == len(days):
        fail("every day is optional: a programme needs at least one plan day, or no week can ever be held (SCHEMA.md → workouts.days[n])")
    info(f"optional: Day {', Day '.join(str(d.get('id')) for d in opt)} (shown and logged, never needed for a held week; "
         "left out of the weekly volume, load and contacts)")

# ── WEEKLY DOSES (course move, step 2; SCHEMA.md → rx.weeks, day.weeks, cycles[n].days) ──
# A programme may say what changes from week to week: `rx.weeks` = {"3": {"reps": 6, "rpe": 8}} on an exercise, a circuit item or a circuit
# (week N = the base rx + weeks[N], else the base rx), and `day.weeks` = [1, 2, 3] on a day that exists only in those weeks, where days that
# share an id never share a week. The app turns it into the plan of ONE week before anything reads it (program.html resolveWeek(), twin of
# coach.html resolveWeekC() and of resolve_week() here), so a week's doses and a week's numbers are checked on that week's plan: every
# rule a base programme passes, once per week, with what differs between weeks tagged [week N]. A programme with none of these fields is
# checked exactly as it always was.
WEEK_RX_KEYS = ('sets', 'reps', 'time', 'distance', 'work', 'side', 'rpe', 'tempo', 'rest', 'rounds', 'label')

def rx_holders(day):
    """Every exercise, circuit and circuit item of a day, as (object, where-label)."""
    for b in day.get('blocks') or []:
        for ex in b.get('exercises') or []:
            if not isinstance(ex, dict): continue
            yield ex, f"Day {day.get('id')} · {b.get('title')} · {ex.get('name')}"
            for it in ex.get('items') or []:
                if isinstance(it, dict): yield it, f"Day {day.get('id')} · {b.get('title')} · {ex.get('name')} · {it.get('name')}"

def weekly_keys(days):
    """True when any day or rx names `weeks` at all, even badly (so a malformed one is told, not skipped)."""
    for d in days or []:
        if not isinstance(d, dict): continue
        if 'weeks' in d: return True
        for o, _w in rx_holders(d):
            if isinstance(o.get('rx'), dict) and 'weeks' in o['rx']: return True
    return False

def is_week_int(x): return isinstance(x, int) and not isinstance(x, bool)

def resolve_week(data, wk):
    """The plan of week `wk`: the days that exist in it, each rx replaced by its week-`wk` rx with `weeks` removed. A programme with
    no weekly fields comes back as the SAME object. TWIN of resolveWeek() in program.html and resolveWeekC() in coach.html
    (scripts/check_twins.js §13 runs the two JS copies on the same cases; scripts/test_check_program.py holds this one to the same answers)."""
    days = (data.get('workouts') or {}).get('days')
    if not isinstance(days, list): return data
    has_rx = lambda rx: isinstance(rx, dict) and isinstance(rx.get('weeks'), dict)
    if not any(isinstance(d, dict) and (isinstance(d.get('weeks'), list) or any(has_rx(o.get('rx')) for o, _w in rx_holders(d))) for d in days):
        return data
    out = copy.deepcopy(data)
    def of_week(rx):
        r = {k: v for k, v in rx.items() if k != 'weeks'}
        w = rx['weeks'].get(str(wk))
        if isinstance(w, dict): r.update(w)
        return r
    out['workouts']['days'] = [d for d in out['workouts']['days']
                               if not isinstance(d, dict) or not isinstance(d.get('weeks'), list) or wk in [x for x in d['weeks'] if is_week_int(x)]]
    for d in out['workouts']['days']:
        if not isinstance(d, dict): continue
        d.pop('weeks', None)
        for o, _w in rx_holders(d):
            if has_rx(o.get('rx')): o['rx'] = of_week(o['rx'])
    return out

# ── THE COURSE'S FIELDS (course move, step 3; SCHEMA.md → versions, workouts.days[n], rx.side, rx.roundName, exercises[n].alt) ──
# A programme written for more than one version names them, `versions` = ["adult", "u16"]; a day or a block's exercise for some only says
# `versions: [...]`, and days of different versions may share an id. The app keeps the athlete's version at the same door as the week
# (program.html resolveWeek(), coach.html resolveWeekC()); here every check runs once per version on that version's programme
# (resolve_version()), a line true of only some versions wearing [version u16]. A programme with no `versions` is checked as it always was.
PLAN_VERSIONS = ('adult', 'u16')
PLACES = ('gym', 'court', 'home')
ROUND_NAMES = ('game', 'rally', 'point', 'lap')   # = the Farsi words in scripts/i18n/fa/36-course-step3.json

def plan_versions(data):
    v = data.get('versions') if isinstance(data, dict) else None
    return [x for x in v if x in PLAN_VERSIONS] if isinstance(v, list) else []

def resolve_version(data, ver):
    """The programme as an athlete of version `ver` reads it: the days and block exercises of other versions dropped, `versions` gone,
    athlete.version set. TWIN of the version half of resolveWeek() / resolveWeekC()."""
    if not plan_versions(data): return data
    out = copy.deepcopy(data)
    keep = lambda o: not isinstance(o, dict) or not isinstance(o.get('versions'), list) or ver in o['versions']
    def on_days(days):
        days[:] = [d for d in days if keep(d)]
        for d in days:
            if not isinstance(d, dict): continue
            d.pop('versions', None)
            for b in d.get('blocks') or []:
                if isinstance(b, dict) and isinstance(b.get('exercises'), list):
                    b['exercises'] = [e for e in b['exercises'] if keep(e)]
                    for e in b['exercises']:
                        if isinstance(e, dict): e.pop('versions', None)
    if isinstance((out.get('workouts') or {}).get('days'), list): on_days(out['workouts']['days'])
    for c in out.get('cycles') or []:
        if isinstance(c, dict) and isinstance(c.get('days'), list): on_days(c['days'])
    if isinstance(out.get('athlete'), dict): out['athlete']['version'] = ver
    out.pop('versions', None)
    return out

def check_versions(data):
    """The version fields themselves. Returns the versions to check one by one, or [] (no versions, or too broken to split)."""
    v = data.get('versions')
    ath = data.get('athlete') if isinstance(data.get('athlete'), dict) else {}
    def all_lists():
        for d in ((data.get('workouts') or {}).get('days') or []) + [x for c in data.get('cycles') or [] if isinstance(c, dict) for x in (c.get('days') or []) if isinstance(c.get('days'), list)]:
            if not isinstance(d, dict): continue
            if 'versions' in d: yield f"Day {d.get('id')}", d['versions']
            for b in d.get('blocks') or []:
                for e in (b or {}).get('exercises') or []:
                    if isinstance(e, dict) and 'versions' in e: yield f"Day {d.get('id')} · {e.get('name')}", e['versions']
                    for it in (e or {}).get('items') or [] if isinstance(e, dict) else []:
                        if isinstance(it, dict) and 'versions' in it: fail(f"Day {d.get('id')} · {e.get('name')} · {it.get('name')}: versions on a circuit item is not read: put the circuit itself in its versions (SCHEMA.md → versions)")
    if v is None:
        for where, _x in all_lists(): fail(f"{where}: says its versions, but the programme names none (`versions`: [\"adult\", \"u16\"]) (SCHEMA.md → versions)")
        if 'version' in ath: warn(f"athlete.version is {ath['version']!r} but the programme has no `versions`: it changes nothing")
        return []
    if not isinstance(v, list) or len(v) < 2 or len(set(map(str, v))) != len(v) or any(x not in PLAN_VERSIONS for x in v):
        fail(f"versions is {v!r}: two or more of {', '.join(PLAN_VERSIONS)}, each once (SCHEMA.md → versions)"); return []
    if 'version' in ath and ath['version'] not in v:
        fail(f"athlete.version is {ath['version']!r}: one of {v} (the app would quietly show {v[0]})")
    ok = True
    for where, x in all_lists():
        if not isinstance(x, list) or not x or len(set(map(str, x))) != len(x) or any(y not in v for y in x):
            fail(f"{where}: versions is {x!r}: a list of the programme's versions ({', '.join(v)}), each once"); ok = False
    if not ok: return []
    for ver in v:
        days = ((resolve_version(data, ver).get('workouts') or {}).get('days')) or []
        if not any(isinstance(d, dict) and not optional_day(d) for d in days):
            fail(f"version {ver}: no plan day is left for it (SCHEMA.md → versions)"); ok = False
    return v if ok else []

def run_versions(versions, body):
    """Run `body(version)` once per version and put what the runs said into `out` once, as run_weekly() does for weeks: a line every version
    says is shown as it is, a line only some say wears them ([version u16] ...)."""
    pre = {k: list(v) for k, v in out.items()}
    seen = {k: {} for k in out}
    for ver in versions:
        for k in out: out[k] = []
        body(ver)
        for k in out:
            for m in out[k]:
                vs = seen[k].setdefault(m, [])
                if ver not in vs: vs.append(ver)
    for k in out:
        out[k] = pre[k] + [(m if len(vs) == len(versions) else f"[version {', '.join(vs)}] {m}") for m, vs in seen[k].items()]

def check_course_fields(data):
    """Place, minutes, who an optional day is for, the week's guide to them, each side / leg / arm, named rounds, a choice of lift, a
    warm-up's minutes (course move, step 3). Every one of them optional: a programme with none passes untouched."""
    days = [d for d in (data.get('workouts') or {}).get('days') or [] if isinstance(d, dict)]
    no_family = []
    for d in days:
        D = f"Day {d.get('id')}"
        if 'place' in d and d['place'] not in PLACES:
            fail(f"{D}: place is {d['place']!r}: one of {', '.join(PLACES)} (SCHEMA.md → workouts.days[n])")
        if 'minutes' in d and not (is_week_int(d['minutes']) and 5 <= d['minutes'] <= 240):
            fail(f"{D}: minutes is {d['minutes']!r}: a whole number of minutes, 5 to 240")
        if 'forWhom' in d:
            if not isinstance(d['forWhom'], str) or not d['forWhom'].strip(): fail(f"{D}: forWhom must be a line of text")
            elif not optional_day(d): warn(f"{D}: forWhom on a plan day: the app shows it only on an optional day, where it says who the extra is for")
        for b in d.get('blocks') or []:
            if not isinstance(b, dict): continue
            if 'minutes' in b:
                if not (is_week_int(b['minutes']) and 1 <= b['minutes'] <= 60):
                    fail(f"{D} · {b.get('title')}: block minutes is {b['minutes']!r}: a whole number, 1 to 60 (the warm-up's clock in Guided)")
                elif not is_prep(b):
                    warn(f"{D} · {b.get('title')}: minutes on a block that is not a warm-up: only a warm-up's clock reads it")
            if 'family' in b and b['family'] not in FAMILIES:
                fail(f"{D} · {b.get('title')}: family is {b['family']!r}: one of {', '.join(FAMILIES)}", 'SES-9')
            elif 'family' not in b: no_family.append(b.get('title') or '?')
            for ex in b.get('exercises') or []:
                if not isinstance(ex, dict): continue
                circuit = ex.get('type') == 'circuit' or isinstance(ex.get('items'), list)
                for o, where in [(ex, f"{D} · {ex.get('name')}")] + [(it, f"{D} · {ex.get('name')} · {it.get('name')}") for it in ex.get('items') or [] if isinstance(it, dict)]:
                    rx = o.get('rx') if isinstance(o.get('rx'), dict) else {}
                    if 'side' in rx and rx['side'] not in (True, False, 'leg', 'arm'):
                        fail(f"{where}: rx.side is {rx['side']!r}: true (each side), \"leg\" or \"arm\" (SCHEMA.md → rx)")
                    if 'roundName' in rx and o is not ex:
                        fail(f"{where}: rx.roundName on a circuit item: it names the circuit's rounds, so it goes on the circuit")
                    if 'alt' in o and o is not ex:
                        fail(f"{where}: alt on a circuit item: a choice of lift is for a card of its own")
                rx = ex.get('rx') if isinstance(ex.get('rx'), dict) else {}
                if 'roundName' in rx:
                    if rx['roundName'] not in ROUND_NAMES: fail(f"{D} · {ex.get('name')}: rx.roundName is {rx['roundName']!r}: one of {', '.join(ROUND_NAMES)} (singular; the app makes the plural and the Farsi)")
                    elif not circuit: fail(f"{D} · {ex.get('name')}: rx.roundName on a card that is not a circuit: only a circuit has rounds")
                if 'alt' in ex:
                    a = ex['alt']
                    if not isinstance(a, dict) or not isinstance(a.get('name'), str) or not a['name'].strip() or ('exId' in a and not isinstance(a['exId'], str)):
                        fail(f"{D} · {ex.get('name')}: alt must be {{\"name\": \"…\", \"exId\": \"…\"}} (SCHEMA.md → exercises[n].alt)")
                    elif norm_name(a['name']) == norm_name(ex.get('name') or ''):
                        fail(f"{D} · {ex.get('name')}: alt names the same lift")
                    elif circuit or not rx.get('sets'):
                        fail(f"{D} · {ex.get('name')}: alt on a card with no sets: a choice of main lift is for a logged lift")
                    elif not a.get('exId'):
                        warn(f"{D} · {ex.get('name')}: alt {a['name']!r} has no exId: its card would show no steps, cues or video (CUE-7)")
    if no_family:
        info(f"{len(no_family)} block(s) carry no family ({', '.join(dict.fromkeys(no_family))}): the app guesses its colour and its warm-up "
             f"from the name. python scripts/set_families.py <file> fills it (SCHEMA.md → blocks[n]); spec_to_workouts.py writes it on every "
             f"block it builds")
    i = data.get('currentCycleIndex') or 0
    cyc = (data.get('cycles') or [])[i] if i < len(data.get('cycles') or []) else {}
    g = (cyc or {}).get('addonGuide') if isinstance(cyc, dict) else None
    if g is not None:
        if not isinstance(g, dict) or not isinstance(g.get('text'), str) or not g['text'].strip():
            fail(f"cycle {cyc.get('num')}: addonGuide must be {{\"text\": \"…\", \"text_fa\": \"…\"}} (SCHEMA.md → cycles[n].addonGuide)")
        elif not any(optional_day(d) for d in days):
            warn(f"cycle {cyc.get('num')}: an addonGuide with no optional day: the app shows it only above the optional days")

def check_weekly_days(days, total, label=''):
    """The weekly fields of one list of days against a cycle of `total` weeks. True when sound enough to resolve each week."""
    pre = f"{label}: " if label else ''
    ok = [True]
    def bad(m, *rules): ok[0] = False; fail(pre + m, *rules)
    days = [d for d in days if isinstance(d, dict)]
    by_id = {}
    for d in days: by_id.setdefault(str(d.get('id')), []).append(d)
    for d in days:
        if 'weeks' not in d: continue
        w = d['weeks']
        if not isinstance(w, list) or not w or not all(is_week_int(x) for x in w):
            bad(f"Day {d.get('id')}: weeks is {w!r}: a list of week numbers, like [1, 2, 3] (SCHEMA.md → workouts.days[n])")
        elif len(set(w)) != len(w):
            bad(f"Day {d.get('id')}: weeks {w} names a week twice")
        elif any(x < 1 or x > total for x in w):
            bad(f"Day {d.get('id')}: weeks {w}: the cycle runs {total} weeks (1 to {total})")
    for id_, copies in by_id.items():
        if len(copies) < 2: continue
        if any('weeks' not in c for c in copies):
            bad(f"Day {id_}: {len(copies)} days share this id and not every one says its weeks: a shared id is a variant of one slot, and each copy names the weeks it exists in")
        else:
            taken = {}
            for c in copies:
                if not isinstance(c['weeks'], list): continue
                for x in c['weeks']:
                    if x in taken: bad(f"Day {id_}: two days share this id and both run in week {x}: variants of one slot never share a week"); break
                    taken[x] = 1
        if len({bool(c.get('optional') is True) for c in copies}) > 1:
            bad(f"Day {id_}: its variants disagree on `optional`: a slot is a plan day, or it is optional, in every week it exists")
    for d in days:
        for o, where in rx_holders(d):
            rx = o.get('rx')
            if not isinstance(rx, dict) or 'weeks' not in rx: continue
            w = rx['weeks']
            if not isinstance(w, dict) or not w:
                bad(f"{where}: rx.weeks is {w!r}: an object keyed by week number, like {{\"3\": {{\"reps\": 6}}}} (SCHEMA.md → rx.weeks)"); continue
            for k, v in w.items():
                if not (re.fullmatch(r'[1-9]\d*', str(k)) and 1 <= int(k) <= total):
                    bad(f"{where}: rx.weeks key {k!r}: a week number from 1 to {total}"); continue
                if not isinstance(v, dict):
                    bad(f"{where}: rx.weeks[{k}] must be an object of the rx fields that change that week"); continue
                extra = [x for x in v if x not in WEEK_RX_KEYS]
                if extra:
                    bad(f"{where}: rx.weeks[{k}] has {', '.join(extra)}: only rx fields ({', '.join(WEEK_RX_KEYS)}) may change from week to week")
    if ok[0]:
        plan_ids = {str(d.get('id')) for d in days if d.get('optional') is not True}
        for wk in range(1, total + 1):
            here = [d for d in days if not isinstance(d.get('weeks'), list) or wk in d['weeks']]
            have = {str(d.get('id')) for d in here if d.get('optional') is not True}
            if not have: bad(f"week {wk} has no plan day: every week needs at least one day that is not optional")
            gone = sorted(plan_ids - have, key=day_order)
            if gone:
                bad(f"week {wk} has no Day {', Day '.join(gone)}: a plan day's id exists in every week (a variant covers the weeks its other copies do not), or the "
                    "server's plan and the athlete's weeks stop agreeing")
    return ok[0]

def week_tag(ws, total):
    if len(ws) == total: return ''
    runs, start, prev = [], ws[0], ws[0]
    for x in ws[1:] + [None]:
        if x is not None and x == prev + 1: prev = x; continue
        runs.append(str(start) if start == prev else f"{start}-{prev}")
        start = prev = x
    return f"[week{'s' if len(ws) > 1 else ''} {', '.join(runs)}] "

def run_weekly(total, view_of, runner, args, label=''):
    """Run `runner(plan, args)` on each week's plan (1..total) and put what the runs said into `out` once: a line every week
    says is shown as it is, a line only some weeks say wears the weeks it is true of ([weeks 3-4] ...). What the output files
    (--tables, --exercises) hold is week 1's."""
    pre = {k: list(v) for k, v in out.items()}
    seen = {k: {} for k in out}
    for wk in range(1, total + 1):
        for k in out: out[k] = []
        a = copy.copy(args)
        if wk > 1: a.tables = a.exercises = None
        runner(view_of(wk), a)
        for k in out:
            for m in out[k]:
                ws = seen[k].setdefault(m, [])
                if wk not in ws: ws.append(wk)
    for k in out:
        out[k] = pre[k] + [(f"{label}: " if label else '') + week_tag(ws, total) + m for m, ws in seen[k].items()]

def text_fields(data):
    """Every athlete-facing string, labelled."""
    for c in data.get('cycles') or []:
        for k in ('name', 'tagline'):
            if c.get(k): yield f"cycle {c.get('num')} {k}", c[k]
        for f in c.get('focuses') or []: yield f"cycle {c.get('num')} focus", f
        for part in ('message', 'teaser'):
            for p in (c.get(part) or {}).get('paragraphs') or []: yield f"cycle {c.get('num')} {part}", p
            for o in (c.get(part) or {}).get('outcomes') or []: yield f"cycle {c.get('num')} outcome", o
        for _wk, (k, n) in week_notes(c)[0].items():
            for f in ('title', 'text'):
                if n.get(f): yield f"cycle {c.get('num')} weekNotes.{k} {f}", n[f]
    for d in (data.get('workouts') or {}).get('days') or []:
        for k in ('focusTag', 'completionTitle', 'completionMessage'):
            if d.get(k): yield f"Day {d.get('id')} {k}", d[k]
    for d, b, ex, it in exercises(data):
        o = it or ex
        for k in ('setup', 'intent', 'note', 'detail'):
            if o.get(k): yield f"Day {d.get('id')} {o.get('name')} {k}", o[k]
        if not it and isinstance(ex.get('why'), dict) and ex['why'].get('text'):
            yield f"Day {d.get('id')} {ex.get('name')} why", ex['why']['text']
    for c in (data.get('notes') or {}).get('cards') or []:
        yield f"card '{c.get('title')}'", c.get('title', '')
        yield f"card '{c.get('title')}'", re.sub(r'<[^>]+>', ' ', c.get('body', ''))

# ── cycle goals (2026-12-14, docs/progress-goals-brief.md; SCHEMA.md → message.outcome_goals) ──
# Beside the words (`outcomes`), an optional language-neutral list of the same length: null, or what the app may measure for that goal.
# The words are what the athlete reads and what Amir judges; the entry only says which evidence to show (assets/js/goals-core.js).
GOAL_TYPES = {'plan': set(), 'lift': {'exIds', 'from', 'base'}, 'coach': {'exIds'}}
GOAL_KEY = re.compile(r'[a-z0-9][a-z0-9-]{0,39}')

def check_outcome_goals(data):
    cycles = data.get('cycles') or []
    cci = data.get('currentCycleIndex') or 0
    cards = (data.get('notes') or {}).get('cards') or []
    in_plan = {str(o.get('exId')) for _, _, ex, it in exercises(data) for o in [it or ex] if isinstance(o, dict) and o.get('exId')}
    for ci, c in enumerate(cycles):
        msg = (c or {}).get('message') if isinstance(c, dict) else None
        if not isinstance(msg, dict) or 'outcome_goals' not in msg: continue
        W, goals, outs = f"cycle {c.get('num') or ci + 1} outcome_goals", msg.get('outcome_goals'), msg.get('outcomes') or []
        if not isinstance(goals, list): fail(f"{W}: must be a list beside outcomes"); continue
        if len(goals) != len(outs):
            fail(f"{W}: {len(goals)} entries for {len(outs)} outcomes; one per outcome, in the same order (null where nothing is measured)")
        weeks, keys = cycle_weeks(c), set()
        for k, g in enumerate(goals):
            if g is None: continue
            w = f"{W}[{k}] ({outs[k] if k < len(outs) else '?'})"
            if not isinstance(g, dict): fail(f"{w}: null or an object"); continue
            t = g.get('type')
            if t not in GOAL_TYPES: fail(f"{w}: type {t!r} is not plan, lift or coach"); continue
            key = g.get('key')
            if not isinstance(key, str) or not GOAL_KEY.fullmatch(key):
                fail(f"{w}: key {key!r} must be lowercase letters, digits and hyphens (a NEW key whenever the success criterion changes)")
            elif key in keys: fail(f"{w}: key {key!r} is used twice in this cycle")
            else: keys.add(key)
            extra = set(g) - GOAL_TYPES[t] - {'type', 'key', 'note'}
            if extra: fail(f"{w}: {', '.join(sorted(extra))} is not part of a {t} goal")
            ids = g.get('exIds')
            if t == 'lift' or 'exIds' in g:
                if not isinstance(ids, list) or not ids or len(ids) > 4 or not all(isinstance(x, str) and x for x in ids) or len(set(ids)) != len(ids):
                    fail(f"{w}: exIds must list 1 to 4 different exercise ids")
                elif ci == cci:
                    for x in ids:
                        if x not in in_plan: fail(f"{w}: {x} is not an exercise of this programme (its card's exId)", 'NAM-9')
            for f in ('from', 'base'):
                if f in g and not (isinstance(g[f], int) and not isinstance(g[f], bool) and 1 <= g[f] <= weeks):
                    fail(f"{w}: {f} must be a week from 1 to {weeks}")
            if isinstance(g.get('from'), int) and isinstance(g.get('base'), int) and g['base'] > g['from']:
                fail(f"{w}: base (week {g['base']}) comes after from (week {g['from']}); the starting result is never later than the window")
            if 'note' in g:
                n = g['note']
                hits = [cd for cd in cards if isinstance(cd, dict) and n in (cd.get('tags') or [])] if isinstance(n, str) else []
                if ci == cci and len(hits) != 1:
                    fail(f"{w}: note {n!r} must be the tag of exactly one notes card (found {len(hits)})")

def twin_pairs(data):
    """(label, English, its Farsi twin) for each text the pipeline writes this cycle, in both languages (COM-1, 2026-11-20;
    SCHEMA.md → Programme texts in two languages): the current cycle (message, week notes, tagline, aims), the next one
    (teaser, tagline, aims), each day's completion text (never its focusTag: names stay English, Amir 2026-11-22), each card's Coach's Note and Because, the notes cards."""
    cycles = data.get('cycles') or []
    i = data.get('currentCycleIndex') or 0
    cur = cycles[i] if i < len(cycles) and isinstance(cycles[i], dict) else {}
    nxt = cycles[i + 1] if i + 1 < len(cycles) and isinstance(cycles[i + 1], dict) else {}
    def keys(o, ks, label):
        for k in ks:
            if isinstance(o, dict) and (o.get(k) or o.get(k + '_fa')): yield f"{label}.{k}", o.get(k), o.get(k + '_fa')
    yield from keys(cur, ('tagline', 'focuses'), f"cycle {cur.get('num')}")
    yield from keys(cur.get('message'), ('paragraphs', 'outcomes'), f"cycle {cur.get('num')} message")
    yield from keys(cur.get('addonGuide'), ('text',), f"cycle {cur.get('num')} addonGuide")
    for _wk, (k, n) in week_notes(cur)[0].items():
        yield from keys(n, ('text', 'title'), f"cycle {cur.get('num')} weekNotes.{k}")
    if nxt:
        yield from keys(nxt, ('tagline', 'focuses'), f"cycle {nxt.get('num')}")
        yield from keys(nxt.get('teaser'), ('paragraphs', 'subtitle'), f"cycle {nxt.get('num')} teaser")
    # The roadmap's later cycles too (Amir, 2026-11-21: "the aims of the cycles should be in farsi as well … for later, write
    # in both language"): /program-roadmap writes every cycle's tagline and aims in both languages.
    for c in cycles[i + 2:]:
        if isinstance(c, dict): yield from keys(c, ('tagline', 'focuses'), f"cycle {c.get('num')}")
    for d in (data.get('workouts') or {}).get('days') or []:
        yield from keys(d, ('completionTitle', 'completionMessage', 'forWhom'), f"Day {d.get('id')}")   # never focusTag: a day's name stays English (2026-11-22)
    for d, b, ex, it in exercises(data):
        o = it or ex
        yield from keys(o, ('note',), f"Day {d.get('id')} {o.get('name')}")
        if not it: yield from keys(ex.get('why'), ('text',), f"Day {d.get('id')} {ex.get('name')} why")
    notes = data.get('notes') or {}
    yield from keys(notes, ('greeting',), 'notes')
    for c in notes.get('cards') or []:
        yield from keys(c, ('title', 'body', 'summary'), f"card '{c.get('title')}'")

FA_LETTER = re.compile(r'[\u0600-\u06FF]')

PERSIAN_DIGITS = str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789')

def check_twins(data):
    """Every text in both languages (COM-1, Amir 2026-11-20: "Yes, both always"): English in the field, Farsi in <key>_fa,
    for every athlete. athlete.lang only picks the app's first language, the reminders and the WhatsApp message (COM-2)."""
    has = lambda v: bool(v) and (any(str(x).strip() for x in v) if isinstance(v, list) else bool(str(v).strip()))
    flat = lambda v: ' '.join(map(str, v)) if isinstance(v, list) else str(v or '')
    missing = []
    # A day's and a cycle's name stay English on every phone, like an exercise's (Amir, 2026-11-22): a twin for one is never shown.
    for d in (data.get('workouts') or {}).get('days') or []:
        if isinstance(d, dict) and has(d.get('focusTag_fa')):
            warn(f"Day {d.get('id')}.focusTag_fa: a day's name stays English (Amir, 2026-11-22); drop the twin", 'COM-1')
    for c in data.get('cycles') or []:
        if isinstance(c, dict) and has(c.get('name_fa')):
            warn(f"cycle {c.get('num')}.name_fa: a cycle's name stays English (Amir, 2026-11-22); drop the twin", 'COM-1')
    for w, en, tw in twin_pairs(data):
        if has(en) and not has(tw): missing.append(w); continue
        if has(tw) and not has(en):
            warn(f"{w}_fa: a Farsi twin with no English beside it (an English phone, coach.html and the checks read the English)", 'COM-1'); continue
        if has(en) and FA_LETTER.search(re.sub(r'<[^>]+>', ' ', flat(en))):
            warn(f"{w}: Farsi in the English field; the Farsi goes in {w.rsplit('.', 1)[-1] if '.' in w else w}_fa", 'COM-1')
        if isinstance(en, list) != isinstance(tw, list) or (isinstance(en, list) and len(en) != len(tw)):
            warn(f"{w}_fa: not the English's shape ({len(en) if isinstance(en, list) else 'a string'} vs "
                 f"{len(tw) if isinstance(tw, list) else 'a string'}): a list twins a list of the same length", 'COM-1')
        if not FA_LETTER.search(flat(tw)): warn(f"{w}_fa: has no Farsi letters (an English copy?)", 'COM-1')
        if '—' in flat(tw): warn(f"{w}_fa: an em-dash (not how Amir writes)", 'COM-3')
    if missing:
        warn(f"{len(missing)} text(s) have no Farsi twin, so a Farsi phone shows the English: " + '; '.join(missing[:8])
             + (' …' if len(missing) > 8 else '') + " (SCHEMA.md → Programme texts in two languages)", 'COM-1')

def sentences(s):
    return [x.strip() for x in re.split(r'(?<=[.!?؟])\s+|\n', s) if x.strip()]   # ؟ ends a Farsi sentence (COM-1)

# What makes an exercise "weighted" for the new-athlete 8-rep rule, read off its Spine entry.
LOAD_KIT = re.compile(r'barbell|dumbbell|kettlebell|cable|machine|trap bar|landmine|ez bar|'
                      r'leg press|hack squat|sled|plate|weighted', re.I)
UNLOADED_PATTERNS = {'jump-land', 'throw', 'sprint-cod', 'conditioning', 'mobility', 'carry'}

def is_weighted(o, spine):
    """True/False from the Spine entry, or None when the Spine doesn't know the exercise."""
    e = (spine or {}).get(o.get('exId') or '')
    if not e or e.get('pattern') is None: return None
    if e['pattern'] in UNLOADED_PATTERNS or (e.get('impact') or 'none') != 'none': return False
    kit = ' '.join(k for k in e.get('equipment') or [] if not k.lower().startswith('optional'))
    return bool(LOAD_KIT.search(kit))

def norm_name(s):
    """An exercise name the way the athlete's app reads it: program.html normExName() (coach.html's normExNameC() is its twin). Lower case,
    NFKD, anything that is not ASCII dropped (an accent folds into its letter, a curly apostrophe or a dash simply vanishes), straight
    apostrophes dropped, every other run of punctuation one space. It used to turn "Farmer\u2019s Carry" into "farmer s carry" and "Caf\u00e9"
    into "caf", so the checker and the phone disagreed about which card is which (audit TWIN-8, 2026-10-11).
    scripts/name_cases.json holds the shared cases; scripts/test_check_program.py holds this function to them."""
    t = unicodedata.normalize('NFKD', str(s or '').lower()).encode('ascii', 'ignore').decode('ascii')
    return re.sub(r'\s+', ' ', re.sub(r"[^a-z0-9]+", ' ', t.replace("'", ''))).strip()

# ── the rule checks ───────────────────────────────────────────────────────────
def name_hint(name, names):
    """What the Spine knows about a card name with no exId, from --spine-sql's `names` (2026-09-27)."""
    r = (names or {}).get(name or '')
    if r is None: return ''
    if r['hit']: return f": the Spine has it as {r['hit']}, so stamp that exId"
    if r['near']: return f": no entry by that name or alias, and the nearest is {r['near_name']} [{r['near']}]: use its name (NAM-8), or draft a new entry with /spine if it is a different movement"
    return (": not in the Spine by that name. If it is a movement the Spine already has under another name "
            "(Back Squat for Barbell Back Squat), stamp that id and rename the card to that entry's name, one name and no alias (NAM-8); if it is new, "
            "draft it with /spine, in full (NAM-9)")

def check_pill(o, where, paired=False):
    """CHP-2: every value from the list (any case, spaces trimmed), at most two, never two from one
    group; a hold value only beside rx.tempo "iso" (CHP-3), a pace value only on an item with no RPE.
    Before 2026-10-11 the pill had no fixed words: 116 labels on 280 uses, 83 of them used once."""
    rx = o.get('rx') if isinstance(o.get('rx'), dict) else {}
    vals, groups = pill_values(o.get('intent')), {}
    for v in vals:
        if paired and PAIRING.search(v): continue  # the pairing FAIL in check_structure names it
        g = PILL_GROUP.get(v.lower())
        if not g:
            new = PILL_OLD.get(v.lower())
            hint = (f"write '{new}'" if new else
                    "the tempo is said once, in rx.tempo" if TEMPO_WORDS.search(v) else
                    "anything else for this athlete is the Coach's Note")
            fail(f"{where}: the pill '{v}' is not on the list ({hint}). The list is SCHEMA.md → `intent`; "
                 "a new value joins only on Amir's word", 'CHP-2')
            continue
        groups.setdefault(g, []).append(v)
        if g == 'hold' and str(rx.get('tempo') or '').strip().lower() != 'iso':
            fail(f"{where}: the hold pill '{v}' needs rx.tempo \"iso\" (a hold is the tempo cell's Hold, CHP-3)", 'CHP-2')
        if g == 'pace' and rx.get('rpe') not in (None, ''):
            fail(f"{where}: the pace pill '{v}' goes only on an item with no RPE: drop one of them", 'CHP-2')
    for g, vs in groups.items():
        if len(vs) > 1: fail(f"{where}: two pills from the {g} group ({' and '.join(vs)}): keep one", 'CHP-2')
    if len(vals) > 2: fail(f"{where}: {len(vals)} pills ('{o.get('intent')}'): two at most", 'CHP-2')

def check_structure(data, args, spine=None, names=None):
    seen = {}
    for d, b, ex, it in exercises(data):
        o = it or ex
        where = f"Day {d.get('id')} · {b.get('title')} · {o.get('name')}"
        prep = is_prep(b)
        if not it and ex.get('type') not in ('standard', 'simple', 'circuit'):
            fail(f"{where}: type must be standard, simple or circuit (got {ex.get('type')!r})", 'CHP-5')
        if o.get('chips'): fail(f"{where}: carries chips[] (write rx, never chips)", 'CHP-5')
        if o.get('cues'): fail(f"{where}: carries cues (cues come from the Spine entry only)", 'CUE-2')
        # The pill from the closed list (CHP-2, 2026-10-11). A legacy chips[] card already fails CHP-5
        # above, so its old pill is not reported twice. A pairing on a standard card has its own FAIL below.
        if o.get('intent') and not o.get('chips'):
            check_pill(o, where, paired=not it and ex.get('type') != 'circuit')
        if not it and ex.get('type') == 'circuit':
            if not prep and args.new:
                fail(f"{where}: a working circuit (superset) in a new athlete's first cycle: straight sets only", 'SES-11')
            continue
        if not o.get('exId'): fail(f"{where}: no exId{name_hint(o.get('name'), names)}", 'CUE-4')
        # No floating text on a card (Amir, 2026-09-25: "i dont like floating text and remember this").
        # A grip is the athlete's CHIP ("grips should be a chip on the card not a free text"): the only
        # chip an rx card draws is `intent`, the pill his older cards use for "neutral grip". Any other
        # detail for this athlete (a hand position, a bench) is the Coach's Note.
        if re.search(r'\bgrip|\bpalms?\b|pronat|supinat|\boverhand\b|\bunderhand\b', o.get('setup') or '', re.I):
            fail(f"{where}: a grip written as free text ('{o['setup']}'): make it the chip, the exercise's intent (e.g. \"neutral grip\")", 'NAM-5')
        elif o.get('setup'):
            fail(f"{where}: floating text on the card ('{o['setup']}'): put it in the Coach's Note", 'CHP-1')
        # A superset is a circuit, never a pill on two standard cards (it shipped once: each card got
        # its own rest timer and nothing showed they were paired). Was a manual grep in assemble.
        if not it and PAIRING.search(o.get('intent') or ''):
            fail(f"{where}: a pairing written as a pill ('{o['intent']}'): make the pair ONE circuit (SCHEMA → circuit)", 'SES-12', 'CHP-2')
        if isinstance(o.get('rx'), dict) and not o['rx']:
            fail(f"{where}: an empty rx (leave rx out when nothing is prescribed)", 'CHP-5')
        rx = o.get('rx') or {}
        doses = [k for k in ('reps', 'time', 'distance', 'work') if rx.get(k) not in (None, '')]
        if len(doses) > 1: fail(f"{where}: two doses ({' + '.join(doses)})", 'CHP-5')
        if isinstance(rx.get('reps'), str) and re.search(r'\d\s*[-–]\s*\d', rx['reps']):
            fail(f"{where}: a rep range ({rx['reps']}): one number, never a range", 'PRG-6')
        sets = num(rx.get('sets'))
        # 4 is the cap for everyone who hasn't proven more in OUR logs (Amir, 2026-09-26: people
        # who call themselves pro can be very weak in practice, "but if we have an athlete who
        # proved himself, in the logs, and in our cycles, why not go over").
        if sets and sets > 4:
            if args.proven: info(f"{where}: {int(sets)} sets, over the usual 4, allowed because the athlete has proven the volume in our logs (--proven)")
            else: fail(f"{where}: {int(sets)} sets (never more than 4 on one exercise until the athlete has proven more in our logs: add an exercise, or pass --proven and name the evidence)", 'VOL-8')
        rpe = num(str(rx.get('rpe', '')).split('-')[0]) if rx.get('rpe') not in (None, '') else None
        if rpe is not None and rpe < 6: fail(f"{where}: RPE {rx.get('rpe')} is under the floor of 6", 'CHP-4')
        if prep and rx.get('rpe') not in (None, ''): warn(f"{where}: RPE on a warm-up item", 'SES-5')
        if rx.get('tempo') and not re.match(r'^(iso|\d+(\.\d+)?([-–]\d+(\.\d+)?){2,3})$', str(rx['tempo']).strip(), re.I):
            fail(f"{where}: tempo {rx['tempo']!r} should be iso or 3-4 numbers", 'CHP-3')
        if not prep and not it and ex.get('type') == 'standard':
            reps = num(rx.get('reps'))
            if (args.new or args.reentry) and reps is not None and reps < 8:
                # "Weighted" comes from the Spine entry when there is one (2026-09-26): a loaded
                # implement, no impact, and not a jump, throw, sprint, carry or conditioning
                # pattern. Only an exercise the Spine doesn't know falls back to the old proxy
                # (a tempo = a grinding lift), which a spec without a tempo used to slip past.
                w = is_weighted(o, spine)
                if w is None: w, why = bool(rx.get('tempo')), 'no Spine entry, so read from the tempo'
                else: why = 'from its Spine entry'
                if w:
                    whose = ("A new athlete's first cycle" if args.new else
                             f"A first cycle back after 3+ weeks off (re-entry: {args.reentry_why})")
                    fail(f"{where}: {int(reps)} reps. {whose} has no weighted exercise under 8 reps ({why})", 'VOL-11')
                else:
                    info(f"{where}: {int(reps)} reps, not a weighted lift ({why}), so exempt from the 8-rep rule")
        # Each working exercise once per cycle, circuit items included (a conditioning finisher
        # repeated across days reads as the programme repeating itself). Prep may repeat.
        if not prep and (it or ex.get('type') == 'standard'):
            key = (o.get('exId') or o.get('name', '')).lower()
            seen.setdefault(key, []).append(f"Day {d.get('id')}")
    for key, days in seen.items():
        if len(days) > 1: fail(f"{key}: in {len(days)} working blocks ({', '.join(days)}): each working exercise once per cycle", 'SEL-15')
    # A grind: a day with 7 or more working exercises spikes fatigue even at low RPE
    # (COACHING-PRINCIPLES → Volume & dosing → manage load per DAY).
    for d in (data.get('workouts') or {}).get('days') or []:
        n = 0
        for b in d.get('blocks') or []:
            if is_prep(b): continue
            for ex in b.get('exercises') or []:
                n += len(ex.get('items') or []) if ex.get('type') == 'circuit' else 1
        if n >= 7: warn(f"Day {d.get('id')}: {n} working exercises, a grind (7 or more): check the day's load identity", 'SES-15', 'VOL-2')

# ── names, retest flags and block order (2026-09-27, the second audit) ────────
# The name hygiene below was a node snippet in /program-assemble Step 4 that read the whole Spine
# catalogue, re-typed into a scratch file (39,000 characters) every cycle. The checker's one query
# now resolves each card's name on the server, so the catalogue never has to be copied.
def check_names(data, ctx):
    spine, names = ctx.get('spine') or {}, ctx.get('names') or {}
    for d, b, ex, it in exercises(data):
        if not it and ex.get('type') == 'circuit': continue  # a circuit's name is its pairing, not an exercise
        o = it or ex
        nm, where = o.get('name') or '', f"Day {d.get('id')} · {o.get('name')}"
        if re.match(r'\s*bodyweight\s+', nm, re.I):
            fail(f"{where}: drop the 'Bodyweight' prefix: a bodyweight move takes the bare name", 'NAM-2')
        if re.search(r'[(),:]', nm):
            fail(f"{where}: brackets, colons or commas in a name. A grip goes to the intent pill, a variant that "
                 "changes the exercise is its own entry, anything else is the Coach's Note", 'NAM-4')
        e = spine.get(o.get('exId') or '')
        if not e or not e.get('name'): continue
        known = {norm_name(e['name'])} | {norm_name(a) for a in e.get('aliases') or []}
        if norm_name(nm) in known: continue
        hit = (names.get(nm) or {}).get('hit')
        if hit and hit != o.get('exId'):
            warn(f"{where}: its name is the Spine entry {hit}, but its exId is {o.get('exId')}: check which one is right, "
                 "since the card shows the exId's cues and video", 'NAM-8')
        else:
            warn(f"{where}: the card is not named as its Spine entry {o.get('exId')} ({e['name']}): rename the card to the "
                 "entry's name, one name and no alias (Amir, 2026-10-09). A different version is its own entry", 'NAM-8')

def test_flag_ok(v):
    """program.html exTestSpec(): a retest flag is true (the 5RM default) or "<n>RM" with n from 1 to 10, any case, spaces allowed before
    RM. The app ignores anything else (and coach.html's exTestSpecC() agrees: scripts/check_twins.js runs both), so a flag like "heavy"
    would look live in the file and nag nobody."""
    if v is True: return True
    m = re.fullmatch(r'([0-9]+)\s*rm', str(v if v is not None else ''), re.I)
    return bool(m) and 0 < int(m.group(1)) <= 10

def check_tests(data, args):
    """TST-5: two or three retest flags a cycle, on grinding standard lifts, and none in a first cycle
    (TST-3, Amir 2026-09-27: a new athlete's first cycle gets no max-effort set; the logs are its baseline)."""
    flagged = []
    for d, b, ex, it in exercises(data):
        o = it or ex
        if not o.get('test'): continue
        where = f"Day {d.get('id')} · {o.get('name')}"
        if not test_flag_ok(o.get('test')):
            fail(f"{where}: test {o.get('test')!r} is not true or \"<n>RM\" (1 to 10): the app ignores it, so the lift is not flagged and the nudge never comes", 'TST-5')
        flagged.append(where)
        rx = o.get('rx') or {}
        if it or ex.get('type') != 'standard' or is_prep(b) or rx.get('time') or rx.get('distance'):
            warn(f"{where}: a retest flag belongs on a grinding standard lift, never a circuit item, a warm-up, "
                 "or anything timed or measured in metres", 'TST-5')
    # A re-entry cycle (VOL-11, 2026-10-18) may carry a retest, but as a rep max of 8 or more: a bare flag is the 5RM default.
    if args.reentry and not args.new:
        for d, b, ex, it in exercises(data):
            o = it or ex
            if not o.get('test') or not test_flag_ok(o.get('test')): continue
            n = 5 if o['test'] is True else int(re.match(r'[0-9]+', str(o['test'])).group(0))
            if n < 8:
                fail(f"Day {d.get('id')} · {o.get('name')}: a {n}RM retest in a first cycle back after 3+ weeks off "
                     f"(re-entry: {args.reentry_why}): make it 8RM, nothing weighted under 8 reps", 'VOL-11')
    if flagged and args.new:
        fail(f"{len(flagged)} retest flag{'s' if len(flagged) > 1 else ''} in a first cycle ({'; '.join(flagged)}): "
             "a first cycle has no max-effort set and no test flag", 'TST-5')
    elif len(flagged) > 3:
        fail(f"{len(flagged)} retest flags ({'; '.join(flagged)}): two or three a cycle at most, or the nudge stops working", 'TST-5')

WARMUP_TITLE = re.compile(r'warm|activation|prep|prime', re.I)  # the opening blocks; mobility and a cool-down may sit anywhere
BLOCK_ORDER = ((2, re.compile(r'\bprimary\b', re.I)), (3, re.compile(r'\baccessor(?:y|ies)\b', re.I)), (4, re.compile(r'\bcore\b', re.I)))

def block_rank(title):
    if WARMUP_TITLE.search(title or ''): return 0
    for rank, rx in BLOCK_ORDER:
        if rx.search(title or ''): return rank
    return None  # power and conditioning blocks are free-named, so their place isn't checked

def check_blocks(data):
    """SES-9: never one "Strength" block for Primary and Accessory, and the standard order
    Activation & Prep, [power], Primary, Accessory, Core, [conditioning] (SCHEMA → Standard section names)."""
    for d in (data.get('workouts') or {}).get('days') or []:
        seen = []
        for b in d.get('blocks') or []:
            t = b.get('title') or ''
            if re.sub(r'[^a-z]', '', t.lower()) == 'strength':
                fail(f"Day {d.get('id')}: a block called '{t}'. Primary and Accessory are two blocks, never one Strength block", 'SES-9')
            r = block_rank(t)
            if r is None: continue
            after = next((pt for pr, pt in seen if pr > r), None)
            if after:
                warn(f"Day {d.get('id')}: '{t}' comes after '{after}'. The order is Activation & Prep, [power], "
                     "Primary, Accessory, Core, [conditioning]", 'SES-9')
            seen.append((r, t))
    check_circuit_names(data)

def check_circuit_names(data):
    """Two circuits of one name on one day (logic audit S-4, 2026-12-10). program.html keeps a circuit's round ticks under the
    circuit's name and the day (roundTicks(), saveRoundTicks()), and a circuit keeps one name on purpose (exOccurrence() skips
    circuits), so the two would tick together and report each other's rounds. None of 191 live circuits did it on 2026-12-10:
    this keeps it that way. Give the second its own name ("Finisher 2", or what it trains)."""
    for d in (data.get('workouts') or {}).get('days') or []:
        names = {}
        for b in d.get('blocks') or []:
            for ex in b.get('exercises') or []:
                if isinstance(ex, dict) and ex.get('type') == 'circuit' and ex.get('name'):
                    names[ex['name']] = names.get(ex['name'], 0) + 1
        for nm, n in names.items():
            if n > 1:
                fail(f"Day {d.get('id')}: {n} circuits called '{nm}'. A circuit's round ticks are kept by its name, so they would "
                     "tick together: give each its own name")

# ── prep is a circuit, and every working exercise and circuit has its own rest (2026-10-11) ──────
# Amir: "i want my lifting day preps to be a circuit, because we dont need much rest" and "when you are
# writing the program, you must write a rest time for circuits. can be short as 30 seconds" and "some main
# exercise and some accessory exercises have rest time, some dont, it must be consistent". Pooya's Cycle 5
# shipped with the prep as separate cards with sets, no rest on his prep and a REST cell on some cards only.
MIN_REST = 30

def own_rest(ex):
    """Seconds, from rx.rest (or the legacy restSec); None when the card writes none."""
    return secs((ex.get('rx') or {}).get('rest')) or secs(ex.get('restSec'))

def check_prep_rest(data, args):
    for d in (data.get('workouts') or {}).get('days') or []:
        day = f"Day {d.get('id')}"
        blocks = d.get('blocks') or []
        lifting = any(re.search(r'\bprimary\b', b.get('title') or '', re.I) for b in blocks)
        prep_circuits = 0
        for b in blocks:
            prep = is_prep(b)
            if b.get('rest') not in (None, '', 0):
                warn(f"{day} · {b.get('title')}: the block carries a rest ({b['rest']}), and every card carries its own; drop the block's", 'CHP-7')
            for ex in b.get('exercises') or []:
                where = f"{day} · {b.get('title')} · {ex.get('name')}"
                kind = ex.get('type')
                if kind not in ('standard', 'circuit'): continue
                if kind == 'circuit' and prep: prep_circuits += 1
                # One continuous effort (a 35-minute walk typed standard, no sets) has nothing to rest between.
                if kind == 'standard' and (num((ex.get('rx') or {}).get('sets')) or 0) <= 1: continue
                r = own_rest(ex)
                if r is None:
                    fail(f"{where}: no rest. Every working exercise and every circuit, a prep circuit included, writes rx.rest ({MIN_REST} s at the least)", 'CHP-7')
                elif r < MIN_REST:
                    fail(f"{where}: rest {int(r)} s is under {MIN_REST} s, the shortest rest a card can have", 'CHP-7')
                if kind == 'circuit' and prep and lifting:
                    rounds = num((ex.get('rx') or {}).get('rounds'))
                    if rounds is not None and rounds != 2:
                        warn(f"{where}: {int(rounds)} rounds. A lifting day's prep circuit runs two rounds", 'SES-6')
            if prep and lifting:
                for ex in b.get('exercises') or []:
                    if ex.get('type') == 'simple' and num((ex.get('rx') or {}).get('sets')):
                        fail(f"{day} · {b.get('title')} · {ex.get('name')}: a prep movement written as a card with sets. "
                             "On a lifting day the movements are the items of ONE prep circuit, two rounds (the bike stays a simple line)", 'SES-6')
        if lifting and not prep_circuits:
            fail(f"{day}: a lifting day (it has a Primary block) with no prep circuit. Its prep is a machine raise plus one two-round circuit", 'SES-6')
        # A section's number copied onto its cards looks like this: every working card of the day rests the same.
        rests = [own_rest(ex) for b in blocks if not is_prep(b)
                 for ex in b.get('exercises') or [] if ex.get('type') == 'standard' and own_rest(ex)]
        if len(rests) >= 4 and len(set(rests)) == 1:
            warn(f"{day}: all {len(rests)} working cards rest {int(rests[0])} s. Choose each rest for its exercise "
                 "(a heavy lift longer than a curl), not one number for the day", 'CHP-7')

# COM-13: weighing in happens on Progress → Your body → Body weight in program.html (Home → Body Weight until 2026-10-12). AA Proof has had no weight
# screen since 2026-09-12, yet eleven live lines in six programmes still sent athletes there (the
# 2026-09-26 pipeline audit). A sentence that names Proof AND weighing in fails; a sleep or protein
# line about Proof is fine, and so is "bodyweight squat" (bodyweight as the load, not a reading).
PROOF = re.compile(r'\bproof\b', re.I)
PROOF_NEGATED = re.compile(r"\b(?:not|never|no longer|isn't|is not|no)\b[^.!?]{0,25}\bproof\b", re.I)
BW_AS_LOAD = (r'(?![\s-]+(?:only|squats?|lunges?|split|exercises?|work|movements?|circuits?|drills?|versions?|'
              r'reps?|sets?|strength|training|holds?|rows?|push|pull|dips?|jumps?|bridges?|planks?|step|calf|'
              r'glute|hip|box|single|flow|options?|variations?|progressions?|conditioning|skills?)\b)')
WEIGH_IN = re.compile(r'\bweigh(?:s|ed|ing)?\b|\bweigh-?ins?\b'
                      r'|\b(?:log|logs|logged|logging|track|tracks|tracked|tracking|record|records|recording|enter|entering)'
                      r'\s+(?:your\s+|the\s+|a\s+|today\'?s\s+)?(?:body[\s-]?)?weight\b'
                      r'|\bweight\s+(?:card|screen|chart|trend|readings?|log|tab|tile|entry|entries)\b'
                      r'|\bweight\s+(?:is\s+|gets\s+|was\s+)?(?:logged|tracked|recorded|entered)\b'
                      r'|\bbody[\s-]?weight\b' + BW_AS_LOAD, re.I)
# The right door, named in the sentence: Progress / Your body / the Body weight row (as on screen).
# Home and Body Weight are still accepted, the old names (live programmes still contain them).
RIGHT_DOOR = re.compile(r'\bHome\b|\bBody Weight\b|\bProgress\b|\bYour body\b|\bBody weight\b')
CLAUSE = re.compile(r'[,;:]|\s+(?:and|but|then|while)\s+|\s+[–-]\s+')

def weigh_in_proof(sentence):
    """True when a sentence sends the athlete INTO Proof to weigh in (COM-13), judged by clause:
    'Weekly weigh-in on the Body Weight card, habits logged in Proof' passes (the weighing is on the
    right door, Proof only holds the habits), 'Open AA Proof, go to Today, find the weight card and
    tap Weigh in' fails (a walk through Proof that ends in weighing in, with no right door named)."""
    if not (PROOF.search(sentence) and WEIGH_IN.search(sentence)): return False
    clauses = [c for c in CLAUSE.split(sentence) if c and c.strip()]
    for c in clauses:
        if PROOF.search(c) and WEIGH_IN.search(c) and not PROOF_NEGATED.search(c): return True
    return not (RIGHT_DOOR.search(sentence) or PROOF_NEGATED.search(sentence))

# A sentence that lowers the RPE must name the floor of 6 (CHP-4). Until 2026-09-27 any "6" passed,
# "Day 6" included; now the 6 has to sit next to a floor word, or be written as "RPE 6".
FLOOR6 = re.compile(r"(?:floor|below|under|beneath|lower than|less than|lowest|minimum|at least|no lower|stays?(?:\s+at)?|never)"
                    r"[^.!?]{0,30}?\b6\b|\b6\b[^.!?]{0,20}?(?:floor|minimum|lowest|stays?)|\bRPE\s*(?:of\s*)?6\b", re.I)

def check_text(data):
    for where, s in text_fields(data):
        for sen in sentences(s):
            if weigh_in_proof(sen):
                fail(f"{where}: sends the athlete to Proof to weigh in, and Proof has had no weight screen since "
                     f"12 Sept. Point them at Progress → Your body → Body weight in this app: \"{sen[:100]}\"", 'COM-13')
        for m in re.finditer(r'RPE\s*(?:of\s*)?(\d+(?:\.\d+)?)', s.translate(PERSIAN_DIGITS)):   # a Farsi text's ۵ too
            if float(m.group(1)) < 6: fail(f"{where}: says RPE {m.group(1)}, under the floor of 6", 'CHP-4')
        for sen in sentences(s):
            if re.search(r'\b(take|drop|minus|subtract|lower|knock)\b.{0,40}\bRPE', sen, re.I) and not FLOOR6.search(sen):
                fail(f"{where}: lowers the RPE without naming the floor of 6 in the same sentence: \"{sen[:90]}\"", 'CHP-4')
        if '—' in s: warn(f"{where}: an em-dash (not how Amir writes)", 'COM-3')
        m = re.search(r'\b(\d+)\s*[-–]\s*(\d+)\s*reps?\b', s, re.I)
        if m: warn(f"{where}: a rep range in the text ({m.group(0)})", 'PRG-6')

def check_cards(data):
    cards = (data.get('notes') or {}).get('cards') or []
    # Soft cap (Amir, 2026-09-26): past 8 the required cards get buried among the rest.
    if len(cards) > 8: warn(f"{len(cards)} notes cards: over the soft cap of 8. Merge or cut, or say in the handoff why this cycle needs more", 'COM-10')
    for c in cards:
        body, t = c.get('body', ''), c.get('title')
        w = c.get('when')   # the moment the redesign brings the card to the athlete (2026-12-08; SCHEMA.md -> notes)
        if w and not re.fullmatch(r'start|month-start|after-session|low-readiness|pain|first-day:[A-Za-z0-9_.-]+', str(w)):
            warn(f"card '{t}': when '{w}' is not one of start, first-day:tempo, first-day:<exId>, month-start, after-session, low-readiness, pain", 'COM-8')
        if not re.search(r'<(p|ul)\b', body): fail(f"card '{t}': the body is not HTML (<p>, <ul><li>)", 'COM-8')
        stack = []
        for m in re.finditer(r'<(/?)([a-z]+)[^>]*?(/?)>', body):
            close, tag, selfclose = m.group(1), m.group(2), m.group(3)
            if tag in ('br', 'hr', 'img') or selfclose: continue
            if close:
                if not stack or stack.pop() != tag: fail(f"card '{t}': unbalanced </{tag}>", 'COM-8'); break
            else: stack.append(tag)
        else:
            if stack: fail(f"card '{t}': unclosed <{'>, <'.join(stack)}>", 'COM-8')
        if '<ol' in body: warn(f"card '{t}': <ol> has no styling in .note-body, use <ul>", 'COM-8')

def run_chips(expr, payload):
    """Evaluate `expr` in node, with C = the app's Chips module (assets/js/chips.js) and a = the
    payload, so the checker uses the app's own copy of a rule instead of keeping a third one.
    None when node can't run (it is installed on Amir's PC; a WARN says what was skipped)."""
    js = ("require('./assets/js/chips.js');const C=globalThis.Chips;let s='';"
          "process.stdin.on('data',d=>s+=d).on('end',()=>{const a=JSON.parse(s);"
          "process.stdout.write(JSON.stringify(" + expr + "))})")
    try:
        r = subprocess.run(['node', '-e', js], input=json.dumps(payload), capture_output=True, text=True,
                           encoding='utf-8', cwd=REPO, timeout=60)
        return json.loads(r.stdout) if r.returncode == 0 else None
    except Exception:
        return None

def _words(t):
    return re.sub(r'[^a-z0-9 ]', ' ', str(t or '').lower()).split()

def repeats(text, line, run=5):
    """True when `line` (a step or a cue) is said again in `text`: the whole line (three words or more) sits
    inside it, or the two share a run of `run` words. Wording is compared, not meaning, so a paraphrase
    passes: the writer's and the reviewer's job (CUE-7)."""
    wt, wl = _words(text), _words(line)
    if len(wl) >= 3 and (' ' + ' '.join(wl) + ' ') in (' ' + ' '.join(wt) + ' '): return True
    grams = {tuple(wl[i:i + run]) for i in range(len(wl) - run + 1)}
    return any(tuple(wt[i:i + run]) in grams for i in range(len(wt) - run + 1))

def layer_lines(texts, o):
    """The entry's steps and cues for one card (by its exId), each labelled as the app shows it."""
    t = (texts or {}).get(o.get('exId') or '') or {}
    return [(f'step {n}', x) for n, x in enumerate(t.get('steps') or [], 1)] + [('cue', x) for x in t.get('cues') or []]

def check_pill_layers(data, ctx=None):
    """CUE-7 at build time: a pill whose words the entry's steps or cues already say adds nothing (CHP-2's
    test: does it change what the entry already says?). Runs before engage, so design changes the pill, not
    the words around it. Needs the steps and cues text from --spine-sql (2026-10-11)."""
    texts = (ctx or {}).get('texts')
    if texts is None: return
    for d, b, ex, it in exercises(data):
        o = it or ex
        if not o.get('intent'): continue
        lines = layer_lines(texts, o)
        for v in pill_values(o.get('intent')):
            v = PILL_OLD.get(v.lower(), v)
            if len(_words(v)) < 2: continue
            hit = next((w for w, x in lines if (' ' + ' '.join(_words(v)) + ' ') in (' ' + ' '.join(_words(x)) + ' ')), None)
            if hit:
                warn(f"Day {d.get('id')} · {o.get('name')}: the pill '{v}' is already in the entry's {hit}. A pill changes or adds "
                     "to what the entry says; drop it, or pick what this athlete does differently", 'CUE-7', 'CHP-2')

def check_notes(data, ctx=None):
    """The Coach's Note (2026-10-11). COM-14: one to three short sentences, the point first (about 75
    characters show before More ›); before this rule 89 live notes ran past three sentences and the
    longest was 774 characters. CUE-7: say each thing once, so a note never repeats its own card's pill,
    its entry's steps or its entry's cues (about a third of live notes carried general how-to that belongs
    on the entry), and a grip is the pill, never words in the note (NAM-5)."""
    texts = (ctx or {}).get('texts')
    if ctx and ctx.get('spine') and texts is None:
        info("the Spine file has no steps and cues text (saved before this check): run --spine-sql again so a note "
             "that repeats its entry's steps or cues is flagged (CUE-7)")
    for d, b, ex, it in exercises(data):
        o = it or ex
        note = str(o.get('note') or '').strip()
        if not note: continue
        where = f"Day {d.get('id')} · {o.get('name')}"
        n = len(sentences(note))
        if n > 3 or len(note) > 300:
            warn(f"{where}: the Coach's Note is {n} sentence{'s' if n != 1 else ''} and {len(note)} characters. "
                 "One to three short sentences about this athlete, the point first", 'COM-14')
        low = re.sub(r'\s+', ' ', note.lower())
        said = lambda v: re.search(r'(?<![a-z0-9])' + re.escape(v) + r'(?![a-z0-9])', low)
        pills = [v.lower() for v in pill_values(o.get('intent'))]
        for v in pills:
            if said(v):
                warn(f"{where}: the Coach's Note repeats its pill ('{v}'). The pill says it; the note says what "
                     "only this athlete needs", 'CUE-7')
        if not any(PILL_GROUP.get(v) == 'hands' for v in pills):
            for g in PILLS['hands']:
                if g != 'straps' and said(g):
                    warn(f"{where}: the Coach's Note names a grip ('{g}'). A grip is the card's pill, never words in the note",
                         'NAM-5', 'COM-14')
        # CUE-7: the entry's steps and cues are read by everyone; the note says only what changes for this athlete.
        for what, line in layer_lines(texts, o):
            if repeats(note, line):
                warn(f"{where}: the Coach's Note repeats the entry's {what} (\"{line[:70]}\"). Everyone reads that on the "
                     "Spine; the note says only what changes for this athlete (a limit that changes a step says what changes)",
                     'CUE-7', 'COM-14')

def check_whys(data, ctx=None):
    # program.html reads a Because only on a card of its own, never on a circuit item (2026-10-17: six of one cycle's
    # twelve were lost there), so one on an item is counted nowhere and shown nowhere.
    for d, b, ex, it in exercises(data):
        if it and it.get('why') is not None:
            warn(f"Day {d.get('id')} {it.get('name')} why: it sits on an item of {ex.get('name')}, and the app draws no "
                 "Because on a circuit item: put it on a standalone exercise or drop it", 'COM-4')
    whys = [(d, ex) for d, b, ex, it in exercises(data) if not it and ex.get('why') is not None]
    n = len(whys)
    if n > 10: fail(f"{n} Becauses: keep the 5-10 real personal decisions", 'COM-4')
    elif n < 5: warn(f"{n} Becauses: a cycle carries 5-10 (fewer than 3 hides the Why-your-plan button)", 'COM-4')
    if not whys: return
    # The app's own audit, Chips.auditWhy(): shape, source, part, length, the voice, diagnosis
    # words and a reason the Coach's Note repeats. It was a separate node snippet in
    # /program-assemble until 2026-09-26, beside a partial Python copy of it here. Since 2026-10-11 it
    # also gets the entry's purpose (from --spine-sql), so a Because that only repeats it fails (why-generic).
    purposes = (ctx or {}).get('purposes') or {}
    # CUE-7 (2026-10-11): Why you sits in the ⓘ above What it does and On court, and the card shows the entry's steps
    # and cues. A Because that retells any of them is not about this athlete (2 of the 81 live Becauses retold the
    # On court line). Wording only, as for the notes: a paraphrase is the writer's and the reviewer's call.
    texts = (ctx or {}).get('texts') or {}
    for d, ex in whys:
        txt = str(ex['why'].get('text') or '') if isinstance(ex.get('why'), dict) else ''
        if not txt: continue
        i, where = ex.get('exId') or '', f"Day {d.get('id')} {ex.get('name')} why"
        for label, other in (('On court line', (texts.get(i) or {}).get('tennis')), ('What it does line', purposes.get(i))):
            if other and (repeats(txt, other) or repeats(other, txt)):
                warn(f"{where}: the Because retells the entry's {label} (\"{other[:70]}\"). The ⓘ already shows it; "
                     "Why you says why THIS athlete has the exercise", 'CUE-7', 'COM-4')
        hit = next((w for w, x in layer_lines(texts, ex) if repeats(txt, x)), None)
        if hit:
            warn(f"{where}: the Because repeats the entry's {hit}. Why you is the reason, never how to do it", 'CUE-7', 'COM-4')
    probs = run_chips("a.map(p=>{try{return C.auditWhy(p.ex,p.purpose)}catch(x){return null}})",
                      [{'ex': ex, 'purpose': purposes.get(ex.get('exId') or '')} for _, ex in whys])
    if probs is None:
        warn("node could not run assets/js/chips.js, so only the basic Because checks ran "
             "(not the diagnosis words or a repeat of the Coach's Note)", 'COM-4')
        for d, ex in whys: why_basics(d, ex)
        return
    for (d, ex), ps in zip(whys, probs):
        where = f"Day {d.get('id')} {ex.get('name')} why"
        if ps is None: why_basics(d, ex); continue
        for p in ps:
            fail(f"{where}: {p.get('msg')}" + (f" ({p['label']})" if p.get('label') else ''), 'COM-4')

def why_basics(d, ex):
    """The fallback when node is missing: the shape, source, part, length and voice checks."""
    w, where = ex['why'], f"Day {d.get('id')} {ex.get('name')} why"
    if not isinstance(w, dict): fail(f"{where}: must be {{src, text}}", 'COM-4'); return
    if w.get('src') not in ('goal', 'body', 'test', 'cycle', 'you', 'court'): fail(f"{where}: src {w.get('src')!r}", 'COM-4')
    if w.get('src') == 'body' and not w.get('part'): fail(f"{where}: src body needs a part", 'COM-4')
    if w.get('part') and w.get('src') != 'body': fail(f"{where}: part only goes with src body", 'COM-4')
    text = (w.get('text') or '').strip()
    if len(text) > 140: fail(f"{where}: {len(text)} characters (140 max)", 'COM-15')
    if re.search(r'[—;]', text): fail(f"{where}: an em-dash or semicolon", 'COM-4')

def check_spec_whys(args):
    """Part A: a why_flag the spec puts on a circuit item, read with the build's own spec reader, so the build check
    says it before engage writes a Because nobody will see (2026-10-17)."""
    if not args.spec: return
    try:
        import spec_to_workouts as stw   # it imports this file for its shared helpers; the spec grammar lives there
        days = stw.parse(open(args.spec, encoding='utf-8').read())[2]
    except Exception as e:
        info(f"the spec's days could not be read with spec_to_workouts.py ({e}), so no why_flag on a circuit item was looked for")
        return
    for n, where in stw.item_whys(days): warn(f"spec line {n}: {where}: {stw.ITEM_WHY}", 'COM-4')

def check_placed(data, args):
    """Every note_flag and why_flag in the spec should land on the programme (2026-09-26): engage
    writes the words and Part B places them by exId. A count that differs means one was dropped on
    the way (a name that changed between the spec and the card) or invented without a flag."""
    if not args.spec: return
    text = open(args.spec, encoding='utf-8').read()
    # `note_flag: none (the steps cover it)` says there is no flag: only a bare none was blank before (2026-10-18)
    real = lambda key: sum(1 for v in re.findall(rf'{key}\s*:\s*([^|\n]*)', text)
                           if v.strip() and not v.strip().startswith('[') and not blank(v)
                           and not re.match(r'none(?![\w-])', v.strip(), re.I))
    flags, wflags = real('note_flag'), real('why_flag')
    notes = sum(1 for d, b, ex, it in exercises(data) if (it or ex).get('note'))
    whys = sum(1 for d, b, ex, it in exercises(data) if not it and ex.get('why') is not None)
    if flags != notes:
        warn(f"the spec flags {flags} Coach's Notes and the programme carries {notes}: one was dropped or "
             "invented on the way (engage tags each by exId, Part B places it by exId)", 'COM-6')
    if wflags != whys:
        warn(f"the spec flags {wflags} Becauses and the programme carries {whys}: one was dropped or "
             "invented on the way", 'COM-4')

def cycle_weeks(cyc):
    """How many weeks the cycle runs: from its dates (the app's own sum, program.html cycleWeekInfo()),
    else its 'Weeks 6-10' label, else the house five."""
    try:
        s = datetime.date.fromisoformat(str(cyc.get('startDate'))[:10])
        e = datetime.date.fromisoformat(str(cyc.get('endDate'))[:10])
        return max(1, round((e - s).days / 7))
    except (TypeError, ValueError):
        pass
    m = re.search(r'(\d+)\s*[\u2013-]\s*(\d+)', str(cyc.get('weeks') or ''))
    return int(m.group(2)) - int(m.group(1)) + 1 if m else 5

def week_notes(cyc):
    """({week number: (key as written, note)}, [problems], weeks in the cycle).
    A week note belongs to ONE week and the app shows it only then (2026-10-11): the keys are week
    numbers ("1", "4", "5"), and `first` / `last` are the older names for week 1 and the final week,
    which programmes written before that still use. A numeric key wins over the old name."""
    wn, total = cyc.get('weekNotes'), cycle_weeks(cyc)
    found, problems = {}, []
    if not isinstance(wn, dict): return found, problems, total
    entries = {}
    for key, n in wn.items():
        if key == 'first': wk = 1
        elif key == 'last': wk = total
        elif re.fullmatch(r'[1-9]\d*', str(key)): wk = int(key)
        else:
            problems.append(f"weekNotes.{key}: a week note's key is its week number (\"1\" to \"{total}\"), or the older first / last")
            continue
        if not isinstance(n, dict):
            problems.append(f"weekNotes.{key}: must be an object {{text, title?, setsDrop?, rpeDrop?, rpeCap?}}")
            continue
        if wk > total:
            problems.append(f"weekNotes.{key}: that is week {wk}, and the cycle runs {total} weeks")
            continue
        entries.setdefault(wk, []).append((key, n))
    for wk, es in entries.items():
        if len(es) > 1:
            problems.append(f"week {wk} has two notes ({' and '.join('weekNotes.' + k for k, _ in es)}): keep one")
        found[wk] = sorted(es, key=lambda e: e[0] in ('first', 'last'))[0]  # a numeric key wins
    return found, problems, total

def check_week_notes(data, args):
    """The week notes of the cycle being built (cycles[currentCycleIndex].weekNotes).
    The card never changes mid-cycle, so a week that differs from it only happens if something tells
    the athlete. Before 2026-09-26 that was a notes card nobody was required to write: 16 of 34 live
    programmes had none. The app shows a note in its own week and nowhere else (program.html
    weekNoteHTML), so each is data. Week 1's note is required for a new athlete, and design may
    assign a note to any other week that differs from the card (a testing week, a lighter week).
    The final week trains as written (REC-4, Amir 2026-10-19: "it would be 2 slow week for no
    reason", the next cycle's week 1 being the slow one): its back-off is required only when the
    cycle tapers into a competition Amir named (--taper / the spec's taper: line), and a lower dose
    there without one warns. A week that holds the retests may cut volume on some lifts, in words
    (a titled Testing week); a final-week note with neither warns. Until that day every cycle
    failed here without a back-off."""
    cycles = data.get('cycles') or []
    i = data.get('currentCycleIndex') or 0
    cyc = cycles[i] if 0 <= i < len(cycles) else {}
    cn = cyc.get('num')
    wn = cyc.get('weekNotes')
    if wn is not None and not isinstance(wn, dict):
        fail(f"cycle {cn}: weekNotes must be an object keyed by week number ({{\"1\": {{...}}, \"5\": {{...}}}})", 'PRC-15'); return
    found, problems, total = week_notes(cyc)
    for p in problems: fail(f"cycle {cn} {p}", 'PRC-15')
    for wk, (key, n) in sorted(found.items()):
        where = f"cycle {cn} weekNotes.{key}"
        text = str(n.get('text') or '').strip()
        # At --stage build only design's numbers exist; engage writes the words after the checks.
        if not text and args.stage == 'final':
            fail(f"{where}: needs a text, the words the athlete reads", 'PRC-15')
        for f in ('setsDrop', 'rpeDrop'):
            if f in n and not (isinstance(n[f], int) and 1 <= n[f] <= 3):
                fail(f"{where}: {f} is how many fewer (a whole number, 1 to 3), got {n[f]!r}", 'PRC-15')
        if 'rpeCap' in n and not (isinstance(n['rpeCap'], (int, float)) and 6 <= n['rpeCap'] <= 9):
            fail(f"{where}: rpeCap must be 6 to 9 (the app's floor is 6), got {n['rpeCap']!r}", 'PRC-15', 'CHP-4')
        if len(text) > 260: warn(f"{where}: {len(text)} characters; it's a note, keep it under ~260", 'COM-16')
        label = (n.get('title') or ('Back-off week' if key == 'last' else f'Week {wk}')).lower()
        if text and text.lower().startswith(label):
            warn(f"{where}: the text starts by repeating its label ('{label}'); start with the instruction", 'COM-16')
        # Home sets the note as a cover (Front Page, 2026-10-12): the athlete's first name, the FIRST sentence as the
        # headline (only up to 100 characters, its numbers in clay), the rest under it, Amir's signature and photo.
        # The same sentence split as program.html weekNoteHTML().
        if text:
            m = re.match(r'^(.+?[.!?؟])\s+(?=[A-Z0-9"\'(“\u0600-\u06FF])', text)   # a Farsi note's too (COM-1)
            head = m.group(1) if m else text
            if len(head) > 100:
                warn(f"{where}: the first sentence is {len(head)} characters; Home sets it as the week's headline only up to 100, "
                     "so lead with the rule in one short sentence (\"Keep every set at RPE 7 or under this week.\")", 'COM-16')
            fn = str((data.get('athlete') or {}).get('firstName') or '').strip()
            if re.match(r"(hi|hey|hello|dear|salam)\b", text, re.I) or (fn and re.match(re.escape(fn) + r'\b', text, re.I)):
                warn(f"{where}: the text opens with a greeting or the name; Home already opens the note with \"{fn or 'their name'},\"", 'COM-16')
            if re.search(r"(^|[\s,.!\-–—])(amir|coach amir|your coach)\.?\s*$", text, re.I):
                warn(f"{where}: the text ends with a sign-off; Home signs every note with Amir's signature and photo", 'COM-16')
            # A number covers EVERY lift that week: the session bar shows it and the set colours judge against it (Amir,
            # 2026-10-12, asked about a week-1 cap meant for the new lifts only). A limit on some lifts is words, no number.
            # Words that put the limit on every lift ("keep every set at RPE 7") make the mention of new lifts harmless.
            if (n.get('rpeCap') or n.get('rpeDrop')) and re.search(
                    r"\bnew (exercises?|lifts?|moves?)\b|\b(lifts?|exercises?|moves?) you (already )?know\b|\bwhat'?s new\b", text, re.I) \
                    and not re.search(r"\bevery (set|lift|exercise|weighted set|rpe)\b|\beverything\b", text, re.I):
                warn(f"{where}: the text limits only some lifts, but a number (rpeCap / rpeDrop) covers every lift that week: the "
                     "session bar shows it and the set colours judge against it. For some lifts, keep the words and drop the number", 'PRC-15')
        # The final week's title is judged below: the app calls an untitled one the Back-off week (weekNoteLast()).
        if key not in ('first', 'last') and 1 < wk < total and not n.get('title'):
            warn(f"{where}: give week {wk}'s note a title (Testing week, Lighter week) so the athlete sees what kind of week it is", 'PRC-15')
    key, last = found.get(total, (None, None))
    if args.taper:
        info(f"cycle {cn}: the final week tapers into a competition ({args.taper}), so it is the back-off (REC-4)")
        if not isinstance(last, dict):
            fail(f"cycle {cn}: no week note on the final week (week {total}). This cycle tapers into {args.taper}: "
                 "design sets the back-off dose (setsDrop / rpeDrop / rpeCap) and engage writes the text", 'REC-4', 'PRC-15')
        elif not any(k in last for k in ('setsDrop', 'rpeDrop', 'rpeCap')):
            fail(f"cycle {cn} weekNotes.{key}: name the back-off dose as numbers (setsDrop, rpeDrop or rpeCap), not only words", 'PRC-15')
    elif isinstance(last, dict):
        # The second exception (Amir, the same day): "if there are tests that needs to be done, then yes we can reduce
        # volume on some". A Testing week, the cut in words, since a number covers every lift (PRC-15).
        retests = any(test_flag_ok((it or ex).get('test')) for _d, _b, ex, it in exercises(data))
        where = f"cycle {cn} weekNotes.{key}"
        if any(k in last for k in ('setsDrop', 'rpeDrop', 'rpeCap')):
            warn(f"{where}: a lower dose on the final week, with no competition named. The next cycle's week 1 is already "
                 "the slow week, so the final week trains as written: take the numbers off (a Testing week cuts volume on "
                 "some lifts in words, since a number covers every lift), or put the competition Amir named on the spec's "
                 "taper: line", 'REC-4')
        elif not retests:
            warn(f"{where}: a note on the final week, with no competition named and no lift flagged for a retest. The final "
                 "week trains as written: drop the note, or say at the checkpoint why this week differs", 'REC-4')
        if not last.get('title'):
            warn(f"{where}: give the final week's note a title (Testing week): untitled, the app calls it the Back-off week", 'REC-4', 'PRC-15')
    if 'backoff' in spec_obligations(args) and not args.taper:
        warn("obligations list backoff, but no competition is named: the final week trains as written. Drop the key, "
             "or name the competition on the spec's taper: line", 'REC-4', 'COM-9')
    if args.new and not isinstance(found.get(1, (None, None))[1], dict):
        fail(f"cycle {cn}: a new athlete's first cycle needs a week 1 note (weekNotes \"1\": how week 1 finds their weights, with the number)", 'PRG-5', 'PRC-15')
    elif 1 not in found:
        info(f"cycle {cn}: no week 1 note (fine when nothing in week 1 is different)")

# ── the notes obligations list (2026-09-26) ───────────────────────────────────
# Rules that exist only as "engage should write a card about X" were missed: engage's own list
# of required notes left out the back-off, "start lower with the number", the film gate and the
# weigh-in. Now design names every required note in the spec's "obligations:" block, engage tags
# the card that carries each one (notes.cards[].tags, which the app never shows), and this
# checks that each is there. backoff and week1 are carried by the cycle's weekNotes.
OBLIG_RULES = {'backoff': 'PRC-15', 'week1': 'PRG-5', 'explainer': 'PRG-8', 'pain-ladder': 'INT-6',
               'modification-menu': 'INT-10', 'film': 'PRC-8', 'weigh-in': 'COM-13', 'double-day': 'REC-5',
               'low-readiness': 'REC-2', 'period': 'PRC-21', 'start-lower': 'PRG-5', 'close-loop': 'INT-8',
               'win': 'COM-11'}  # key -> the rule in the index that requires the note
OBLIGATIONS = tuple(OBLIG_RULES)

def spec_obligations(args):
    if not args.spec: return []
    text = open(args.spec, encoding='utf-8').read()
    m = re.search(r'^\s*obligations\s*:[^\n]*\n((?:[ \t]*-[^\n]*\n?)+)', text, re.I | re.M)
    keys = []
    for line in (m.group(1).splitlines() if m else []):
        k = re.match(r'\s*-\s*([a-z0-9-]+)', line.strip().lower())
        if k: keys.append(k.group(1))
    return keys

def check_obligations(data, args):
    keys = spec_obligations(args)
    if not keys:
        if args.spec: warn("no obligations: block in the spec, so the required notes were not checked", 'COM-9')
        return
    cycles = data.get('cycles') or []
    i = data.get('currentCycleIndex') or 0
    found, _problems, total = week_notes(cycles[i] if 0 <= i < len(cycles) else {})
    tags = {str(t).lower() for c in (data.get('notes') or {}).get('cards') or [] for t in (c.get('tags') or [])}
    for k in keys:
        if k not in OBLIGATIONS:
            warn(f"obligation '{k}' is not one of the known ones ({', '.join(OBLIGATIONS)})", 'COM-9'); continue
        if k in ('backoff', 'week1'):
            wk = total if k == 'backoff' else 1
            n = found.get(wk, (None, None))[1]
            ok = isinstance(n, dict) and str(n.get('text') or '').strip()
            where = f"a week note on week {wk}"
        else:
            ok, where = k in tags, f"a notes card tagged '{k}'"
        if not ok: fail(f"obligation '{k}' is not met: {where} must carry it", OBLIG_RULES[k], 'COM-9')
        elif k == 'film':
            # PRC-8's last part, "what stops without it" (2026-10-17: a spec's film line once said what, when and
            # where, and engage would have had to invent the gate).
            body = ' '.join(re.sub(r'<[^>]+>', ' ', str(c.get('body') or '')) for c in (data.get('notes') or {}).get('cards') or []
                            if 'film' in [str(t).lower() for t in (c.get('tags') or [])])
            if not re.search(r'\bunlock|\bno (?:video|film|clip)|\bwithout (?:it|them|the (?:video|film|clip)s?|a (?:video|film|clip))|\bstays? at\b|\bcleared?\b', body, re.I):
                fail("obligation 'film' is not met: the film card never says what the video unlocks or what stops without it", 'PRC-8', 'COM-9')
    extra = sorted(tags - set(keys))
    if extra: info(f"cards tagged {', '.join(extra)} though the spec didn't list them (fine if they're real)")

def ban_hit(word, s):
    return re.search(r'(?<![a-z])' + re.escape(word.lower()) + r'(e?s)?(?![a-z])', s.lower())

def spec_lines(args, key):
    """Every 'key: value' line in the spec (the profile block's and the spec's own), comments off."""
    if not args.spec: return []
    found = re.findall(rf'^\s*{key}\s*:\s*(.+)$', open(args.spec, encoding='utf-8').read(), re.I | re.M)
    return [re.sub(r'\s+#.*$', '', f).strip() for f in found]

def split_top(s, sep=','):
    """Split a spec list on the commas OUTSIDE brackets, so a reason in brackets may hold a comma (2026-10-17: a
    keep: line whose reasons had commas cut four exercise names in half, and SEL-4 warned on all four).
    scripts/spec_to_workouts.py splits a spec line's '|' fields with it too."""
    parts, cur, depth = [], '', 0
    for ch in s:
        if ch in '([': depth += 1
        elif ch in ')]': depth = max(0, depth - 1)
        if ch == sep and depth == 0: parts.append(cur); cur = ''
        else: cur += ch
    return parts + [cur]

def outside_brackets(s):
    """The text outside every bracket, nested ones too: 'Face Pull (rope, cable)' → 'Face Pull '."""
    out, depth = '', 0
    for ch in s:
        if ch in '([': depth += 1
        elif ch in ')]': depth = max(0, depth - 1)
        elif depth == 0: out += ch
    return out

def check_bans(data, args):
    # --ban, the profile's standing bans and the spec's "bans:" line(s) for this cycle, together.
    ban = ', '.join([x for x in [args.ban] if x] + spec_lines(args, r'bans?'))
    words = sorted({w.strip() for w in ban.split(',') if w.strip() and not blank(w)})
    if not words: return
    for d, b, ex, it in exercises(data):
        o = it or ex
        for k in ('name', 'setup', 'intent'):
            for w in words:
                if ban_hit(w, o.get(k) or ''):
                    fail(f"Day {d.get('id')} {o.get('name')}: banned for this athlete ('{w}' in {k})", 'SEL-11')
    for where, s in text_fields(data):
        if ' setup' in where or ' intent' in where: continue
        for sen in sentences(s):
            for w in words:
                if ban_hit(w, sen) and not NEGATION.search(sen):  # a ban sentence names what it bans
                    warn(f"{where}: mentions '{w}' outside a ban: \"{sen[:100]}\"", 'SEL-11')
    if args.spec:
        fence = False
        for i, line in enumerate(open(args.spec, encoding='utf-8'), 1):
            if line.lstrip().startswith('```'): fence = line.strip().startswith('```profile'); continue
            if fence: continue  # the profile block describes the athlete; it prescribes nothing
            # A roadmap amendment ("cycle 3: art → iron") changes a later cycle, not this one's kit.
            if re.match(r'\s*roadmap_amend\s*:', line, re.I): continue
            if not re.search(r'fallback|->|→|instead|swap', line, re.I): continue
            for w in words:
                m = ban_hit(w, line)
                if m and not NEGATION.search(line[:m.start()]):
                    fail(f"spec line {i}: a fallback or swap gives a banned '{w}': {line.strip()[:110]}", 'SEL-12')

# ── session length ────────────────────────────────────────────────────────────
def work_secs(rx, simple=False):
    """Seconds of work in ONE set/round of an exercise (both sides included)."""
    side = 2 if rx.get('side') else 1
    t = secs(rx.get('time'))
    if t is not None: return t * side
    d = metres(rx.get('distance'))
    if d is not None: return (d / 2 + 10 if simple else d / 5 + 3) * side  # drill pace vs sprint + stop
    reps = num(rx.get('reps'))
    if reps is not None:
        tempo = str(rx.get('tempo') or '')
        per = sum(float(x) for x in re.findall(r'\d+(?:\.\d+)?', tempo)) if re.match(r'^\d', tempo) else (4 if simple else 2)
        return reps * per * side
    w = rx.get('work')
    if w:
        parts = [secs(x) for x in re.findall(r'\d+\s*(?:s|sec|min)', str(w))]
        return sum(p for p in parts if p) or 60
    return 30

def day_minutes(day):
    total, assumed = 0.0, False
    for b in day.get('blocks') or []:
        brest = secs(b.get('rest'))
        primary = b.get('title', '').lower().startswith('primary')
        for ex in b.get('exercises') or []:
            rx = ex.get('rx') or {}
            if ex.get('type') == 'circuit':
                rounds = round_count(ex)  # a legacy "×3 Rounds" is 3, not 1 (2026-09-26)
                per = sum(work_secs(it.get('rx') or {}, simple=True) + 10 for it in ex.get('items') or [])
                rest = secs(rx.get('rest')) or 30
                total += rounds * per + (rounds - 1) * rest
            elif ex.get('type') == 'simple' and not rx.get('sets'):
                total += work_secs(rx, simple=True) + 10
            elif ex.get('type') == 'simple':  # a warm-up drill done in sets: walk back, go again
                total += int(num(rx.get('sets')) or 1) * (work_secs(rx, simple=True) + 15) + 10
            else:
                sets = int(num(rx.get('sets')) or 1)
                rest = secs(rx.get('rest')) or brest
                if rest is None: rest, assumed = 60, True
                reps_each = 2 if (rx.get('side') and metres(rx.get('distance')) is not None) else 1
                one = work_secs(dict(rx, side=False) if reps_each == 2 else rx)
                total += sets * reps_each * (one + rest) + 60
                if primary and rx.get('tempo'): total += 120  # ramp-up sets before a main lift
    return total / 60, assumed

def legacy_rx(days):
    """Turn last cycle's legacy cards into rx in place, so day_minutes() can time them. A cycle written before rx
    (chips[], restSec, "×3 Rounds", an item's `detail`) has no rx, so every card read as one 30-s set: one athlete's
    days modelled 18-23 min against 53-90 logged, the ratio (×3.47) was thrown away and the real lengths told to Amir
    were guessed (2026-10-17). chips.js's toRx() and circuitToRx(), the converter the coach editor runs on an old card,
    do the reading, so the chips grammar keeps one copy. How many cards it converted; None when node could not run."""
    todo = [ex for d in days for b in d.get('blocks') or [] for ex in b.get('exercises') or []
            if (ex.get('type') == 'circuit' and (not ex.get('rx') or any(not it.get('rx') and it.get('detail') for it in ex.get('items') or [])))
            or (ex.get('type') != 'circuit' and not ex.get('rx') and (ex.get('chips') or ex.get('restSec')))]
    if not todo: return 0
    done = run_chips("a.map(e=>{try{return e.type==='circuit'?C.circuitToRx(e):C.toRx(e)}catch(x){return null}})", todo)
    if done is None: return None
    for ex, new in zip(todo, done):
        if new: ex.clear(); ex.update(new)
    return sum(1 for new in done if new)

def time_ratio(ctx):
    """Real minutes ÷ modelled minutes for the cycle just trained (2026-09-27): `prev` from --spine-sql
    (the live programme before this build) through day_minutes(), against the logged average per day
    over the last six weeks. The model runs short (one athlete's 48 modelled minutes took 69), so the
    ratio turns this cycle's model into an expected real length. None when either side is missing or
    the ratio is implausible (a timer left running). A legacy chips cycle is read through legacy_rx() first."""
    prev, logged = (ctx or {}).get('prev'), (ctx or {}).get('minutes') or {}
    if not prev or not logged: return None, ''
    days = prev_programme(prev)['workouts']['days']
    old = legacy_rx(days)
    if old is None:
        warn("last cycle is written in the old chips format and node could not run assets/js/chips.js to read it, so there "
             "is no real-to-model ratio: give Amir the modelled minutes and say they run short", 'SES-7')
        return None, ''
    model = {str(d.get('id')): day_minutes(d)[0] for d in days}
    both = sorted((k for k in logged if k in model and model[k] > 0 and num(logged[k])), key=day_order)
    if not both: return None, ''
    ratio = sum(num(logged[k]) for k in both) / sum(model[k] for k in both)
    detail = ' · '.join(f"D{k} {model[k]:.0f}→{num(logged[k]):.0f}" for k in both)
    detail += f" ({old} old chips card{'s' if old != 1 else ''} read through chips.js)" if old else ''
    if not 0.6 <= ratio <= 2.5:
        return None, f"last cycle, modelled → logged minutes: {detail}: ×{ratio:.2f} is too far off to use"
    return ratio, f"last cycle, modelled → logged minutes: {detail} (real ≈ ×{ratio:.2f} the model)"

def check_time(data, args, ctx=None):
    ratio, said = time_ratio(ctx)
    if said: info(said)
    timing = {}
    for d in (data.get('workouts') or {}).get('days') or []:
        mins, assumed = day_minutes(d)
        real = mins * ratio if ratio else None
        timing[str(d.get('id'))] = (mins, real)
        note = ' (some rests not prescribed, 60 s assumed)' if assumed else ''
        line = f"Day {d.get('id')} ≈ {mins:.0f} min{note}" + (f", about {real:.0f} real at last cycle's ×{ratio:.2f}" if real else '')
        # The cap is SOFT (Amir, 2026-09-26: athletes who write "60 minutes" train 75 and never
        # complain, "so days time cap, is usually not very important"). Never a FAIL: the design
        # says the expected real length at the checkpoint instead of cutting work to fit. The cap is
        # in real minutes, so it is held against the expected real length when there is a ratio.
        cap = args.cap if args.cap is not None else 60
        if (real or mins) > cap: warn(f"{line}: past the {cap:g}-min cap (soft: tell Amir the expected real length)", 'SES-7')
        else: info(line)
    return timing

# ── the week's ground contacts and throws (2026-10-17) ────────────────────────
def contact_counts(data, spine):
    """One INFO line with the week's plyometric contacts and throws, so the number told to Amir is counted, never
    summed by hand (2026-10-17: a run told him 100 contacts for a programme with 94). A contact is a rep of any card
    or circuit item, prep included, whose Spine impact is plyometric or landing; a throw, one whose pattern is throw.
    Sets (an item: its circuit's rounds) × reps, ×2 when side, each day once. The week as written: week 1's and the
    back-off's limits are not taken off. A dose in time or distance has no count, so it is named instead."""
    tot, unc = {'contacts': {}, 'throws': {}}, []
    for d, b, ex, it in plan_exercises(data):   # the plan days: an optional day may be skipped (check_optional())
        if not it and ex.get('type') == 'circuit': continue
        o, day = it or ex, str(d.get('id'))
        e = spine.get(o.get('exId') or '') or {}
        kind = 'throws' if e.get('pattern') == 'throw' else 'contacts' if e.get('impact') in ('plyometric', 'landing') else None
        if not kind: continue
        rx = o.get('rx') or {}
        reps = num(rx.get('reps'))
        if reps is None: unc.append(f"{o.get('name')} (D{day})"); continue
        times = round_count(ex) if it else int(num(rx.get('sets')) or 1)
        tot[kind][day] = tot[kind].get(day, 0) + times * reps * (2 if rx.get('side') else 1)
    if not (tot['contacts'] or tot['throws'] or unc): return
    def part(label, per):
        days = ' · '.join(f"D{k} {per[k]:.0f}" for k in sorted(per, key=day_order))
        return f"{label} {sum(per.values()):.0f}" + (f" ({days})" if per else '')
    info("the week as written: " + part('plyometric contacts', tot['contacts']) + ' · ' + part('throws', tot['throws'])
         + " (Spine impact plyometric/landing and pattern throw: sets × reps, ×2 a side; say these, never a hand sum)"
         + (f" · not counted, dosed in time or distance: {', '.join(unc)}" if unc else ''))

# ── volume, counted from each exercise's Spine credits (2026-09-26) ───────────
# VOL-10's count (1 prime mover, 0.5 synergist) and VOL-2's cost live ONCE, on the exercise's Spine
# entry (exercise_coach.credits and .cost, stage39), and this script does the arithmetic. Until then
# every cycle's two tables were typed by hand in the coaching log and only checked here, and the same
# exercise was counted differently in different logs (an RDL's glutes at 1 in one, 0.5 in another).
# The muscle list must match public.spine_credits_ok(), SPINE_MUSCLES in coach.html and MUSCLES in
# .claude/skills/spine/draft_sql.py.
MUSCLES = ('quads', 'hamstrings', 'glutes', 'adductors', 'calves', 'shins', 'peroneals', 'back', 'chest',
           'shoulder', 'biceps', 'triceps', 'forearm', 'core', 'neck')
COST = {'heavy': 1.5, 'moderate': 1.0, 'isolation': 0.5, 'none': 0.0}  # per working set (VOL-2)

def norm_muscle(m):
    m = m.lower().strip()
    return MUSCLE_ALIAS.get(m, m)

def compute_volume(data, spine):
    """The per-exercise rows, the weekly total per muscle, each day's sets per muscle (and direct sets,
    weight 1 only), each day's working sets and cost-weighted load, and the entries missing a count."""
    v = {'rows': [], 'total': {}, 'day': {}, 'direct': {}, 'load': {}, 'sets': {}, 'nocredit': set(), 'nocost': set()}
    for d, b, ex, it in plan_exercises(data):   # an optional day counts toward no weekly number (check_optional())
        if not it and ex.get('type') == 'circuit': continue
        o, day = it or ex, str(d.get('id'))
        e = spine.get(o.get('exId') or '')
        if not e: continue  # no entry: the Spine gate already fails it (NAM-9)
        prep = is_prep(b)
        rx = o.get('rx') or {}
        v['load'].setdefault(day, 0.0); v['sets'].setdefault(day, 0.0)
        sets = round_count(ex) if it else (num(rx.get('sets')) or 1)
        if e.get('credits') is None: v['nocredit'].add(o.get('exId'))
        else:
            # Warm-up and activation work counts toward nothing but core (VOL-10).
            parts = {m: w for m, w in e['credits'].items() if m == 'core' or not prep}
            if parts: v['rows'].append((day, prep, o.get('name'), sets, parts))
            for m, w in parts.items():
                v['total'][m] = v['total'].get(m, 0) + sets * w
                dd = v['day'].setdefault(day, {}); dd[m] = dd.get(m, 0) + sets * w
                if w == 1: dr = v['direct'].setdefault(day, {}); dr[m] = dr.get(m, 0) + sets
        if prep: continue
        c = COST.get(e.get('cost') or '')
        if c is None: v['nocost'].add(o.get('exId')); continue
        n = round_count(ex) if it else qm_sets(rx)  # a 30-min ride is 3 sets, as in the Quality Map
        v['load'][day] += n * c; v['sets'][day] += n
    return v

def check_volume(data, args, spine, timing=None):
    v = compute_volume(data, spine)
    if v['nocredit']:
        fail(f"no muscle credits on the Spine entr{'y' if len(v['nocredit']) == 1 else 'ies'} {', '.join(sorted(v['nocredit']))}, "
             "so the volume count leaves them out: add them with /spine (Upkeep). A --spine file saved before "
             "2026-09-26 has no credits at all: run --spine-sql again", 'VOL-10')
    if v['nocost']:
        warn(f"no cost tier on {', '.join(sorted(v['nocost']))}, so the day's load leaves them out: add it with /spine", 'VOL-2')
    # The 10-set floor is hypertrophy science, so it binds a programme whose aim is strength and
    # muscle, man or woman; a sport-performance athlete gets what is best for them (Amir,
    # 2026-09-26). --floor switches it on; floor-except names a muscle excused for a stated reason.
    # A sport athlete in a build or iron cycle gets the same floor as a WARN (check_aim_art sets soft_floor).
    total, excused = v['total'], floor_excused(args)
    soft = getattr(args, 'soft_floor', None)
    for mm in sorted(total, key=lambda k: -total[k]):
        n = total[mm]
        if (args.floor or soft) and mm in MAJOR and n < 10:
            if mm in excused: info(f"{mm} {n:g} sets/week: under 10, excused (floor-except)")
            elif args.floor: fail(f"{mm} {n:g} sets/week: under the floor of 10 for a strength-and-muscle programme (or floor-except it, with the reason in the spec)", 'VOL-4')
            else: warn(f"{mm} {n:g} sets/week: under 10 in this {soft} cycle ({ART_HEADLINE[soft]}). A sport athlete's floor is a warning: "
                       "add the sets, or floor-except it with the reason in the spec", 'VOL-4')
        elif n > 20: warn(f"{mm} {n:g} sets/week: over 20", 'VOL-3')
        elif mm == 'shoulder' and n < 10: warn(f"shoulder {n:g} sets/week: under the usual 10-20", 'VOL-7')
        else: info(f"{mm} {n:g} sets/week")
    for mm in MAJOR:
        if args.floor and mm not in total and mm not in excused:
            fail(f"{mm}: 0 sets/week (nothing on the programme counts toward it)", 'VOL-4')
        elif soft and mm not in total and mm not in excused:
            warn(f"{mm}: 0 sets/week in this {soft} cycle (nothing on the programme counts toward it): add the sets, "
                 "or floor-except it with the reason in the spec", 'VOL-4')
    # About 10 direct sets on one muscle in a session is the most that pays; spread the rest (VOL-3).
    for day, dr in sorted(v['direct'].items(), key=lambda kv: day_order(kv[0])):
        for m, n in sorted(dr.items()):
            if n > 10: warn(f"Day {day}: {n:g} direct sets on {m} in one session, past about 10: spread them over the week", 'VOL-3')
    # Undulate the week: one peak, one or two moderate, one low day, never flat (VOL-2).
    loads = {d: x for d, x in v['load'].items() if x > 0}
    if len(loads) >= 3 and max(loads.values()) < 1.2 * min(loads.values()):
        warn(f"a flat week: every day's load is {min(loads.values()):g} to {max(loads.values()):g}. Give each day a load "
             "identity (one peak, one or two moderate, one low)", 'VOL-2')
    if v['load']:
        info('day load (working sets x cost: heavy 1.5, moderate 1, isolation 0.5): ' + ' · '.join(
            f"Day {d} {round(v['load'][d], 1):g} from {round(v['sets'][d], 1):g} sets" for d in sorted(v['load'], key=day_order)))
    if args.tables:
        open(args.tables, 'w', encoding='utf-8').write(volume_tables(v, excused, timing))
        info(f"volume tables written to {args.tables}: paste them into the log's Volume & Dose section as they are")
    if args.exercises:
        open(args.exercises, 'w', encoding='utf-8').write(exercise_table(v))
        info(f"per-exercise table written to {args.exercises}: for chat, never the log (VOL-10)")
    return v['day']

def day_order(d): return (0, int(d)) if str(d).isdigit() else (1, str(d))

def exercise_table(v):
    """VOL-10's per-exercise table (the working behind each muscle's total), as markdown for chat.
    It left the coaching log on 2026-11-20 (Amir: "i never read them"); --exercises writes it."""
    def cells(sets, parts):
        return ' · '.join(f"{m.title()} {sets * w:g}" + ('' if w == 1 else f" (×{w:g})")
                          for m, w in sorted(parts.items(), key=lambda kv: (-kv[1], MUSCLES.index(kv[0]) if kv[0] in MUSCLES else 99)))
    L = ['| Day | Exercise | Sets | Counts toward |', '|---|---|---|---|']
    for day, prep, name, sets, parts in v['rows']:
        L.append(f"| D{day}{' prep' if prep else ''} | {name} | {sets:g} | {cells(sets, parts)} |")
    return '\n'.join(L) + '\n'

def volume_tables(v, excused, timing=None):
    """VOL-10's per-muscle table and VOL-2's day loads (with each day's minutes), as markdown for the coaching log."""
    L = ['| Muscle | Sets/week | Range | Verdict |', '|---|---|---|---|']
    order = lambda k: (-v['total'].get(k, 0), MUSCLES.index(k) if k in MUSCLES else 99)
    for m in sorted(set(v['total']) | set(MAJOR), key=order):
        n = v['total'].get(m, 0)
        if m in MAJOR:
            verdict = 'over 20' if n > 20 else 'in range' if n >= 10 else 'under 10, excused (floor-except)' if m in excused else 'under 10'
            L.append(f"| {m.title()} | {n:g} | 10–20 | {verdict} |")
        else: L.append(f"| {m.title()} | {n:g} | | |")
    L += ['', '| Day | Working sets | Load (sets × cost) | Minutes (model) |', '|---|---|---|---|']
    for day in sorted(v['load'], key=day_order):
        m = (timing or {}).get(day)
        mins = '' if not m else f"{m[0]:.0f}" + (f" (≈ {m[1]:.0f} real)" if m[1] else '')
        L.append(f"| D{day} | {round(v['sets'][day], 1):g} | {round(v['load'][day], 1):g} | {mins} |")
    return '\n'.join(L) + '\n'

def floor_excused(args):
    """Major muscles excused from --floor: --floor-except plus every 'floor-except:' line."""
    s = ', '.join([x for x in [args.floor_except] if x] + spec_lines(args, r'floor[- ]except'))
    return {norm_muscle(outside_brackets(w)) for w in split_top(s) if w.strip() and not blank(w)}

# One part of the example week: 'Sat:1', 'Sat: Day 1', 'Saturday - 1', 'mon=2'.
WEEK_PART = re.compile(r'(sat|sun|mon|tue|wed|thu|fri)[a-z]*\.?\s*[:=–—-]?\s*(?:day\s*)?(\w+)', re.I)

def check_week(data, args, per_day):
    if not args.week: return
    if blank(args.week):
        info('the week: line says there is no example week, so back-to-back days were not checked'); return
    # A line the check cannot read used to skip it without a word (2026-10-17: 'week: Day 1, a rest day, Day 2, ...').
    how = ("write it as weekday:day, e.g. 'week: Sat:1, Mon:2, Wed:3' (an example only: the athlete still places "
           "their days), or 'week: -' when there is none")
    plan, unread = {}, []
    for part in re.split(r'[,;·]', outside_brackets(args.week)):
        m = WEEK_PART.fullmatch(part.strip())
        if m and m.group(2).lower() in ('rest', 'off'): continue
        if m: plan[WEEKDAYS.index(m.group(1).lower()[:3])] = m.group(2)
        elif part.strip(): unread.append(part.strip())
    if not plan:
        warn(f"the example week '{args.week[:70]}' has no weekday:day pairs, so back-to-back hard days were not checked: {how}", 'VOL-2')
        return
    if unread:
        warn(f"the example week: could not read {', '.join(repr(u) for u in unread)}, so the back-to-back check left it out: {how}", 'VOL-2')
    days = {str(d.get('id')): d for d in (data.get('workouts') or {}).get('days') or []}
    gone = [plan[i] for i in sorted(plan) if plan[i] not in days]
    if gone: warn(f"the example week names Day {', Day '.join(gone)}, which the programme does not have", 'VOL-2')
    def kind(did):
        d = days.get(did)
        if not d: return None
        lower = sum(v for k, v in (per_day.get(did) or {}).items() if k in LOWER)
        sprints = sum(1 for b in d.get('blocks') or [] if not is_prep(b)
                      for ex in b.get('exercises') or [] if metres((ex.get('rx') or {}).get('distance')) is not None)
        if lower >= 6: return 'legs'
        if sprints >= 3: return 'speed'
        return None
    for i in range(7):
        a, b = plan.get(i), plan.get((i + 1) % 7)
        if a and b and kind(a) and kind(b):
            warn(f"example week: Day {a} ({kind(a)}) on {WEEKDAYS[i].title()} is right before Day {b} ({kind(b)}): two hard lower-body days back to back", 'VOL-2')
    info('example week: ' + ', '.join(f"{WEEKDAYS[i].title()} Day {plan[i]}" for i in sorted(plan)))

# ── what the cycle promises against what it builds (2026-10-17) ───────────────
# Three things the first new-athlete review after the stage41 rules had to catch by eye: a focus that promised a
# squat the build did not have (PRC-28), a block called "Land & Spring" whose one exercise never left the floor
# (SES-18), and a programme on a trap bar, a landmine and a stability ball that were not on the athlete's form;
# the gym turned out to have no ball (SEL-21). They are checks now, so the reviewer's time goes on judgement.
FOCUS_PATTERNS = (('squat', r'(?<!split )\bsquats?\b', {'squat'}), ('hinge', r'\bhinges?\b', {'hinge'}),
                  ('single-leg', r'\bsingle[- ]leg\b', {'single-leg'}),
                  ('push', r'\bpush(?:es|ing)?\b(?![- ]off)', {'push-horizontal', 'push-vertical'}),
                  ('pull', r'\bpull(?:s|ing)?\b', {'pull-horizontal', 'pull-vertical'}),
                  ('carry', r'\bcarr(?:y|ies)\b', {'carry'}))

def check_focus_promises(data, spine):
    cycles = data.get('cycles') or []
    i = data.get('currentCycleIndex') or 0
    if not (0 <= i < len(cycles)) or not spine: return
    built = {(spine.get((ex or {}).get('exId') or '') or {}).get('pattern') for ex, *_ in working(data)}
    for f in cycles[i].get('focuses') or []:
        for sen in sentences(f):
            if not re.search(r'\bpatterns?\b', sen, re.I): continue   # a list of patterns, not "a fast push-off"
            for word, rx, pats in FOCUS_PATTERNS:
                if re.search(rx, sen, re.I) and not (built & pats):
                    warn(f"cycle {cycles[i].get('num')} focus names a {word} pattern, and no working exercise is one: "
                         f"add one, or drop the word with a roadmap_amend: line (\"{sen[:80]}\")", 'PRC-28', 'PRC-17')

JUMPY_TITLE = re.compile(r'\b(?:land(?:ing)?s?|jumps?|spring|plyos?|bounds?|hops?|launch)\b', re.I)

def check_block_promises(data, spine):
    for d in (data.get('workouts') or {}).get('days') or []:
        for b in d.get('blocks') or []:
            t = b.get('title') or ''
            if is_prep(b) or not JUMPY_TITLE.search(t): continue
            known = [(spine.get(o.get('exId') or '') or {}).get('impact') for ex in b.get('exercises') or []
                     for o in ([ex] + list(ex.get('items') or [])) if (o.get('exId') or '') in spine]
            if known and not any(x in ('plyometric', 'landing') for x in known):
                warn(f"Day {d.get('id')} block \"{t}\" promises a jump or a landing, and none of its exercises has one "
                     f"(Spine impact): rename the block or change the exercise", 'SES-18')

KIT_FREE = {'floor', 'wall', 'mat', 'none', 'bodyweight', 'towel', 'timer', 'cone', 'cones', 'step', 'box'}
KIT_SAME = {'medicine ball': 'med ball', 'dumbbells': 'dumbbell', 'kettlebells': 'kettlebell'}
# What a full commercial gym has, by the item's last word (2026-10-18: dumbbells, kettlebells, sleds, rails added)
KIT_FULL_GYM = ('bench', 'rack', 'plate', 'bar', 'machine', 'cable', 'band', 'rope', 'handle', 'strap',
                'dumbbell', 'kettlebell', 'sled', 'rail', 'wall')

def kit_singular(w):
    """handles -> handle, plates -> plate, benches -> bench, batteries -> battery; press and glass keep their s.
    (The old strip took 'es' off every word, so 'handles' became 'handl' and a full gym never matched it.)"""
    if len(w) > 4 and w.endswith('ies'): return w[:-3] + 'y'
    if re.search(r'(?:ss|sh|ch|x|z)es$', w): return w[:-2]
    if w.endswith('s') and not w.endswith(('ss', 'us', 'is')): return w[:-1]
    return w

def kit_word_rx(w):
    """One word of an item as a pattern that also finds its plural on the list (battery -> batteries)."""
    if len(w) > 2 and w.endswith('y') and w[-2] not in 'aeiou': return re.escape(w[:-1]) + r'(?:y|ie)\w*'
    return re.escape(w) + r'\w*'

def kit_has(kit, item):
    """Is this Spine equipment item on the athlete's list? Plurals match, an item written as alternatives
    ('dumbbells or kettlebells', 'strap or handles') is covered when any one of them is, and a 'full gym' covers
    benches, racks, plates, dumbbells, kettlebells, sleds, walls, rails and any '<something> machine' or cardio
    machine except an air bike, which many gyms lack."""
    alts = [a.strip() for a in re.split(r'\s+or\s+', item) if a.strip()]
    if len(alts) > 1: return any(kit_has(kit, a) for a in alts)
    t = KIT_SAME.get(item, item)
    words = [kit_singular(w) for w in re.findall(r'[a-z]+', t)]
    if not words or t in KIT_FREE: return True
    if re.search(r'\b' + r'[\s-]+'.join(kit_word_rx(w) for w in words), kit): return True
    full = re.search(r'\bfull\b.*\bgym\b|\bcommercial gym\b', kit)
    generic = words[-1] in KIT_FULL_GYM or t in ('rower', 'bike', 'treadmill', 'pulley')
    return bool(full and generic and 'trap' not in words and 'ez' not in words)

def check_kit(data, prof, spine):
    kit = ((prof or {}).get('equipment') or (prof or {}).get('kit') or '').lower()
    if blank(kit) or not spine: return
    missing = {}
    for d, b, ex, it in exercises(data):
        o = it or ex
        for item in (spine.get(o.get('exId') or '') or {}).get('equipment') or []:
            item = item.strip().lower()
            if item.startswith('optional') or kit_has(kit, item): continue
            missing.setdefault(item, []).append(f"Day {d.get('id')} {o.get('name')}")
    for item, where in sorted(missing.items()):
        warn(f"kit not on the athlete's equipment list: {item} ({', '.join(dict.fromkeys(where))}). "
             f"Confirm it with Amir at the checkpoint, or the card meets a gym without it", 'SEL-21')

# ── a roadmap on its own (2026-10-17): the cycles[] array, checked when it is drafted ──────
# The roadmap reviewer's must-fixes were mostly words a script can read: semicolons in focus lines, a retest named
# as a focus, court drills in a gym cycle. Run `check_program.py <cycles.json>` (the array, or {"cycles": [...]})
# right after drafting, before the reviewer, and fix what it prints.
COURT_DRILLS = re.compile(r'\b(?:shuffles?|cone drills?|ladder drills?|agility drills?|(?:change[- ]of[- ]direction|deceleration|braking) drills?)\b', re.I)

def check_roadmap(cycles):
    for c in cycles:
        n = c.get('num')
        for k in ('name', 'tagline'):
            if ';' in str(c.get(k) or ''): warn(f"cycle {n} {k}: a semicolon (not how Amir writes)", 'COM-3')
        for f in c.get('focuses') or []:
            if ';' in f: warn(f"cycle {n} focus: a semicolon (not how Amir writes): \"{f[:70]}\"", 'COM-3')
            if re.search(r'\bre-?tests?\b|\b\d\s*RM\b', f, re.I):
                warn(f"cycle {n} focus names a retest: it runs on two or three flagged lifts in the closing week, "
                     f"not as a focus (\"{f[:70]}\")", 'TST-5')
            m = COURT_DRILLS.search(f)
            if m: warn(f"cycle {n} focus names court drills ({m.group(0)}): those belong on court, not in a gym cycle", 'SES-4')
    check_text({'cycles': cycles})

# ── the saved --spine-sql result: the Spine, last cycle, the ledger ───────────
def load_context(path):
    """The saved result of --spine-sql. Since 2026-09-26 the one query returns three things: the
    Spine lines for this programme's exercises (with pattern, impact, equipment, name, aliases),
    the athlete's live programme BEFORE this build (`prev`: the cycle just trained), and the
    Exercise Ledger table from their coaching log. So continuity costs no extra lookup."""
    raw = open(path, encoding='utf-8').read().strip()
    lines, prev, ledger, profile, names, minutes, purposes, texts = [], None, None, None, {}, {}, {}, None
    if raw[:1] in '[{':
        rows = json.loads(raw)
        for o in (rows if isinstance(rows, list) else [rows]):
            if not isinstance(o, dict): continue
            verify_copy(o, path)
            if 'spine' in o: lines += str(o['spine'] or '').splitlines()
            elif 'id' in o:
                lines.append('|'.join([o['id'], o.get('status', ''), str(o.get('has_cues', '')).lower(),
                                       ','.join(o.get('qualities') or [])]))
            if o.get('prev') is not None: prev = o['prev'] if isinstance(o['prev'], dict) else json.loads(o['prev'])
            if o.get('ledger'): ledger = str(o['ledger'])
            if o.get('profile'): profile = str(o['profile'])
            # card name|hit id|near id|the Spine name of hit or near (2026-09-27)
            for l in str(o.get('names') or '').splitlines():
                p = l.split('|')
                if len(p) >= 4: names[p[0]] = {'hit': p[1] or None, 'near': p[2] or None, 'near_name': p[3]}
            if o.get('minutes'):
                m = o['minutes'] if isinstance(o['minutes'], dict) else json.loads(o['minutes'])
                minutes = {str(k): v for k, v in m.items()}
            # id|purpose, one per entry this programme uses (2026-10-11): the Because audit's why-generic
            for l in str(o.get('purposes') or '').splitlines():
                i, _, t = l.partition('|')
                if i and t: purposes[i] = t
            # id|steps|cues|on court, ' ¶ ' between lines (2026-10-11): what the Coach's Note, the pill and the
            # Because must not repeat (CUE-7). A file saved before the On court field reads as no court line.
            if 'texts' in o:
                texts = texts or {}
                for l in str(o.get('texts') or '').splitlines():
                    i, st, cu, tn = (l.split('|', 3) + ['', '', ''])[:4]
                    if i: texts[i] = {'steps': [x.strip() for x in st.split('¶') if x.strip()],
                                      'cues': [x.strip() for x in cu.split('¶') if x.strip()], 'tennis': tn.strip()}
    else:
        lines = raw.splitlines()
    spine = {}
    for l in lines:
        p = l.strip().split('|')
        if len(p) < 3: continue
        e = {'status': p[1], 'cues': p[2].lower() in ('true', 't'), 'q': [x for x in (p[3] if len(p) > 3 else '').split(',') if x]}
        if len(p) >= 9:
            e.update(pattern=p[4] or None, impact=p[5] or None, equipment=[x for x in p[6].split(';') if x],
                     name=p[7], aliases=[x for x in p[8].split(';') if x])
        # Muscle credits and cost (stage39): '' = never set, 'none' = counts toward nothing.
        e['credits'], e['cost'] = None, None
        if len(p) >= 11:
            if p[9] == 'none': e['credits'] = {}
            elif p[9]:
                e['credits'] = {norm_muscle(k): float(w) for k, w in (x.split(':') for x in p[9].split(',') if ':' in x)}
            e['cost'] = p[10] or None
        # Whether the entry has steps, How to do it (CUE-6, stage64, 2026-10-11). None = a file saved before.
        e['steps'] = (p[11].lower() in ('true', 't')) if len(p) >= 12 else None
        spine[p[0]] = e
    return {'spine': spine, 'prev': prev, 'ledger': ledger, 'profile': profile, 'names': names, 'minutes': minutes,
            'purposes': purposes, 'texts': texts}

def verify_copy(o, path):
    """The --spine file reaches disk only by being copied from the database's answer, so a slip in
    the copy would quietly change a volume table or a ledger check. --spine-sql returns an md5 of each
    text it sends, and of how many exercises `prev` holds; a mismatch stops the run (2026-09-27)."""
    for key in ('spine', 'names', 'ledger', 'purposes', 'texts'):
        want = o.get(key + '_md5')
        if want and hashlib.md5(str(o.get(key) or '').encode('utf-8')).hexdigest() != want:
            sys.exit(f"STOP  {path}: the saved '{key}' is not what the server sent (its checksum differs). "
                     "Save the query's result again, exactly as it came back, and re-run.")
    if o.get('prev_n') is not None and o.get('prev') is not None:
        prev = o['prev'] if isinstance(o['prev'], dict) else json.loads(o['prev'])
        n = sum(len(b.get('x') or []) for d in (prev or {}).get('days') or [] for b in d.get('blocks') or [])
        if n != int(o['prev_n']):
            sys.exit(f"STOP  {path}: the saved 'prev' holds {n} exercises and the server sent {o['prev_n']}. "
                     "Save the query's result again, exactly as it came back, and re-run.")

def load_spine(path):
    return load_context(path)['spine']

# ── the athlete profile (2026-09-26) ──────────────────────────────────────────
# The checker used to be told what to check by the model it was checking: --floor, --proven,
# the bans and the minutes all came from the run's own memory, and a forgotten flag skipped a
# rule without a word. The athlete profile is a small ```profile block at the top of the
# coaching log, kept current like the Exercise Ledger; design copies the current one into the
# spec. Its keys set the flags; a flag typed on the command line still wins.
def parse_profile(text):
    m = re.search(r'```profile[^\n]*\n(.*?)\n\s*```', text or '', re.S)
    if not m: return None
    prof = {}
    for line in m.group(1).splitlines():
        line = re.sub(r'\s+#.*$', '', line).strip()
        if ':' in line:
            k, v = line.split(':', 1)
            prof[k.strip().lower()] = v.strip()
    return prof

def blank(v): return not v or v.strip().lower() in ('-', 'none', 'no', 'n/a')

def apply_profile(args, prof, source):
    if not prof:
        warn("no athlete profile (```profile block) in the spec or the coaching log: the flags come from the command line only", 'PRC-16')
        return
    did = []
    aim = (prof.get('aim') or '').lower()
    if ('strength' in aim or 'muscle' in aim) and not args.floor:
        args.floor = True; did.append('--floor (aim is strength and muscle)')
    if not blank(prof.get('proven')) and not args.proven:
        args.proven = True; did.append('--proven (' + prof['proven'][:60] + ')')
    for key, attr in (('bans', 'ban'), ('floor-except', 'floor_except')):
        if not blank(prof.get(key)):
            setattr(args, attr, ', '.join(x for x in [getattr(args, attr), prof[key]] if x)); did.append(key)
    m = re.search(r'\d+', prof.get('cap') or '')
    if m and args.cap is None:
        args.cap = float(m.group()); did.append(f'--cap {m.group()}')
    info(f"athlete profile from the {source}: " + (', '.join(did) or 'no flags to set'))

def check_aim_art(data, args, prof):
    """A muscle or strength cycle on a general profile runs with the 10-set floor off, and nothing said so
    (2026-10-17: a `build` cycle on `aim: general`). The aim may be right; the run has to say which."""
    cycles = data.get('cycles') or []
    cci = data.get('currentCycleIndex') or 0
    art = (args.art or (cycles[cci].get('art') if cci < len(cycles) else '') or '').lower()
    aim = ((prof or {}).get('aim') or '').lower()
    if art in ('build', 'iron') and 'general' in aim and not args.floor:
        warn(f"the cycle's art is {art} ({ART_HEADLINE[art]}) but the profile's aim is general, so the 10-set floor is off. "
             "If this cycle builds muscle and strength, set aim: strength-muscle in the profile; if not, check the art word", 'VOL-4')
    # A tennis or padel player in a build or iron cycle gets the floor as a warning, not a fail (Amir, 2026-10-17:
    # "fix 1"): a muscle cycle under 10 sets is not a muscle cycle, but a match month or a sore joint can be a
    # real reason, written on the floor-except: line like any other.
    args.soft_floor = art if art in ('build', 'iron') and 'sport' in aim and not args.floor else None

# ── continuity: this cycle against the one just trained (2026-09-26) ──────────
# A returning athlete gets no reviewer, and every rotation and re-ship failure on record was a
# returning cycle (the 2026-09-26 audit). The previous cycle is `prev` from --spine-sql, so these
# checks are deterministic: kept accessories, a kept dose that didn't move, the Exercise Ledger.
BLOCKED = ('disliked', 'pain-flagged', 'banned')
RETIRED = ('retired-equipment', 'retired-space')

def prev_programme(prev):
    """--spine-sql's compact `prev` back into days → blocks → exercises (+ circuit items)."""
    days = []
    for d in (prev or {}).get('days') or []:
        blocks = []
        for b in d.get('blocks') or []:
            exs = []
            for x in b.get('x') or []:
                e = {'name': x.get('n'), 'exId': x.get('id'), 'type': x.get('type'), 'rx': x.get('rx'),
                     'chips': x.get('chips'), 'rounds': x.get('rounds'), 'restSec': x.get('rs'),
                     'items': [{k: v for k, v in {'name': i.get('n'), 'exId': i.get('id'), 'rx': i.get('rx'),
                                                  'detail': i.get('detail')}.items() if v is not None}
                               for i in (x.get('items') or [])]}
                exs.append({k: v for k, v in e.items() if v not in (None, [])})
            blocks.append({'title': b.get('t') or '', 'rest': b.get('r'), 'exercises': exs})
        days.append({'id': d.get('id'), 'blocks': blocks})
    return {'workouts': {'days': days}}

def working(data):
    """(exercise-or-item, is_primary, is_item, parent) for every working exercise; prep skipped."""
    for d, b, ex, it in exercises(data):
        t = b.get('title') or ''
        if is_prep(b) or (not it and ex.get('type') == 'circuit'): continue
        yield (it or ex), t.lower().startswith('primary'), bool(it), ex

def rx_views(exs):
    """rxOf() views from assets/js/chips.js, the ONE parser of rx and legacy chips, so a legacy
    chips cycle compares with an rx one without a third copy of the parsing rules."""
    return run_chips("a.map(e=>{try{return C.rxOf(e)}catch(x){return null}})", exs)

def dose_sig(v):
    if not v: return None
    d = v.get('dose') or {}
    rounds = re.sub(r'\D', '', str(v.get('rounds') or ''))
    return '|'.join(str(x) for x in (v.get('sets'), d.get('kind'), d.get('value'), d.get('side'), v.get('rpe'),
                                      v.get('tempo'), rounds))

def spec_list(args, key):
    """Names on a spec line like 'keep: Face Pull (the only cable row, rope checked), Dead Bug (...)': split on
    the commas outside brackets only (2026-10-17), every such line in the spec."""
    names = {norm_name(outside_brackets(w)) for line in spec_lines(args, key) for w in split_top(line)}
    return {n for n in names if n and not blank(n)}

def names_of(o, spine):
    e = (spine or {}).get(o.get('exId') or '') or {}
    return {n for n in [norm_name(o.get('name')), norm_name(e.get('name'))] + [norm_name(a) for a in e.get('aliases') or []] if n}

def check_continuity(data, args, ctx):
    spine, prev = ctx.get('spine') or {}, ctx.get('prev')
    old = prev_programme(prev) if prev and (prev.get('days') or []) else None
    if old and (data.get('currentCycleIndex') or 0) > (prev.get('cci') or 0):
        before = {}
        for o, prim, is_item, parent in working(old):
            for n in [norm_name(o.get('name'))] + ([o['exId']] if o.get('exId') else []):
                before.setdefault(n, (o, parent if is_item else None))
        keep = spec_list(args, 'keep')
        kept, total, pairs = [], 0, []
        for o, prim, is_item, parent in working(data):
            hit = next((before[k] for k in [o.get('exId')] + sorted(names_of(o, spine)) if k and k in before), None)
            if not prim: total += 1
            if not hit: continue
            if not prim: kept.append(o)
            pairs.append((o, prim, parent if is_item else None, hit))
        if total:
            share = len(kept) / total
            names = ', '.join(o.get('name', '') for o in kept)
            msg = f"{len(kept)} of {total} non-primary working exercises carried over unchanged from last cycle ({share:.0%})"
            if share >= 0.7: fail(f"{msg}: rotate by variant; 70% or more is the old 83% failure ({names})", 'SEL-4', 'SEL-5')
            else: info(msg + (f": {names}" if kept else ''))
        for o in kept:
            if not (names_of(o, spine) & keep):
                warn(f"{o.get('name')}: kept from last cycle. Rotate it by variant, or name it on the spec's keep: line with the reason", 'SEL-4')
        # A kept exercise must still move: sets, reps or time, RPE, tempo, rounds, or a harder variant.
        # Compared only where BOTH sides' doses can be read (a legacy circuit item's free text often
        # can't), so an unreadable dose is never called identical.
        flat = []
        for o, prim, parent, (po, pparent) in pairs: flat += [o, po]
        views = rx_views(flat) if flat else []
        rounds_of = lambda c: re.sub(r'\D', '', str(((c or {}).get('rx') or {}).get('rounds') or (c or {}).get('rounds') or ''))
        if views is None:
            warn('node could not run assets/js/chips.js, so kept doses were not compared with last cycle', 'SEL-7')
        else:
            for k, (o, prim, parent, (po, pparent)) in enumerate(pairs):
                va, vb = views[2 * k], views[2 * k + 1]
                if not va or not vb or not (va.get('dose') and vb.get('dose')): continue
                a, b = dose_sig(va), dose_sig(vb)
                if parent: a, b = a + '|r' + rounds_of(parent), b + '|r' + rounds_of(pparent)
                if a != b: continue
                what = f"{o.get('name')}" + (f" (in {parent.get('name')})" if parent else '')
                if prim: warn(f"{what}: the same sets, reps and RPE as last cycle. Say how it progresses (load at the same RPE counts)", 'SEL-7')
                else: fail(f"{what}: kept with the same dose as last cycle. Move it (sets, reps, RPE, tempo, rounds or a harder variant) or rotate it by variant", 'SEL-7')
    elif old:
        info("currentCycleIndex is the live programme's own, so this is the live cycle, not a new one: continuity not compared "
             "(a new cycle's build must advance currentCycleIndex)")
    else:
        info('no previous cycle on the server: continuity checks skipped (a new athlete)')
    # The Exercise Ledger: an exercise marked Disliked, Pain-flagged or Banned never comes back
    # without a stated reason (spec line 'reintroduce: X (reason)').
    rows = []
    for line in (ctx.get('ledger') or '').splitlines():
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 2 or cells[0].lower() in ('exercise', '') or set(cells[0]) <= set('-: '): continue
        rows.append((norm_name(re.sub(r'\*', '', cells[0])), cells[1].lower(), cells[3] if len(cells) > 3 else ''))
    back = spec_list(args, 'reintroduce')
    if rows:
        for d, b, ex, it in exercises(data):
            o = it or ex
            if not it and ex.get('type') == 'circuit': continue
            mine = names_of(o, spine)
            for name, status, note in rows:
                if name not in mine: continue
                where = f"Day {d.get('id')} {o.get('name')}"
                if any(s in status for s in BLOCKED) and name not in back:
                    fail(f"{where}: the Exercise Ledger says {status}. It comes back only with a reason on the spec's reintroduce: line", 'SEL-17')
                elif any(s in status for s in RETIRED):
                    warn(f"{where}: the Exercise Ledger says {status}: check the kit or space is there now", 'SEL-17')
                elif re.search(r"(do not|don't|never) re-?introduce", note, re.I) and name not in back:
                    warn(f"{where}: its ledger note says not to reintroduce it without a check: \"{note[:90]}\"", 'SEL-17')

def qm_sets(rx):
    """How many sets one working exercise counts for in the Quality Map. An exercise dosed by
    TIME with no sets is one continuous effort (a 30-min ride): one set per 10 minutes, never
    less than 1. Same rule as program.html qmSets() and coach.html qmSetsC() (2026-09-26)."""
    n = num(rx.get('sets'))
    if n: return int(n)
    t = secs(rx.get('time'))
    return max(1.0, t / 600) if t else 1

def round_count(ex):
    """A circuit's rounds: rx.rounds (a number) or a legacy "×3 Rounds" string, min 1. The same
    reading as program.html's parseRoundCount() and coach.html's Quality check (2026-09-26)."""
    m = re.search(r'\d+', str(((ex.get('rx') or {}).get('rounds')) or ex.get('rounds') or ''))
    return int(m.group()) if m and int(m.group()) > 0 else 1

def mix(day, spine, drafts):
    score, total, covered = {}, 0.0, 0.0
    def add(exid, sets):
        nonlocal total, covered
        total += sets
        e = spine.get(exid)
        if not e or (e['status'] != 'approved' and not drafts) or not e['q']: return
        covered += sets
        for i, q in enumerate(e['q']): score[q] = score.get(q, 0) + sets * (1 if i == 0 else 0.5)
    for b in day.get('blocks') or []:
        if is_prep(b): continue
        for ex in b.get('exercises') or []:
            rx = ex.get('rx') or {}
            if ex.get('type') == 'circuit':
                for it in ex.get('items') or []: add(it.get('exId'), round_count(ex))
            else: add(ex.get('exId'), qm_sets(rx))
    return score, (covered / total if total else 0)

def top3(score, coverage):
    if coverage < QM_COVERAGE: return []
    s = sum(score.values())
    keep = [q for q in score if score[q] >= max(1.5, s * 0.12)]
    return sorted(keep, key=lambda q: (-score[q], QUALITIES.index(q) if q in QUALITIES else 99))[:3]

def check_spine(data, args, spine):
    ids = {(it or ex).get('exId') for d, b, ex, it in exercises(data)
           if not (not it and ex.get('type') == 'circuit') and (it or ex).get('exId')}
    drafts = sorted(i for i in ids if i in spine and spine[i]['status'] != 'approved')
    # Any movement may be prescribed, but a new one goes INTO the library, in full, like the entries
    # already there (Amir, 2026-09-25: "if there is any exercise that is outside of the exercise
    # library, after its prescribed for any athlete, it should be added to our library, with all the
    # cues and other details like the ones already there"). A card shows cues only from an APPROVED
    # entry, so a draft is listed for Amir's yes before the login is made.
    for i in sorted(ids):
        if i not in spine:
            fail(f"{i}: not in the library yet. Add it with /spine (cues and every detail, linked like the others)", 'NAM-9')
            continue
        if not spine[i]['cues']: fail(f"{i}: the library entry has no cues, so the card shows none", 'NAM-9')
        # Only Amir's ten quality pills (2026-09-25: "just use the 10 pills i have, this is a rule").
        bad = [q for q in spine[i]['q'] if q not in QUALITIES]
        if bad: fail(f"{i}: tagged {', '.join(bad)}, not one of the ten qualities ({', '.join(QUALITIES)})", 'CUE-3')
    if drafts: warn(f"{len(drafts)} library entries are drafts, so their cards show no cues until Amir approves them. Ask him in the handoff: {', '.join(drafts)}", 'CUE-5')
    # How to do it (CUE-6, 2026-10-11): 141 of 320 approved entries had no video, and an athlete with none
    # got three short cues and nothing else. A WARN while the steps are written; a FAIL once the entries
    # with no video are done. Never filled on an approved entry: /spine proposes them on the pending list.
    nosteps = sorted(i for i in ids if i in spine and spine[i]['status'] == 'approved' and spine[i].get('steps') is False)
    if nosteps:
        warn(f"{len(nosteps)} approved entr{'y' if len(nosteps) == 1 else 'ies'} on this programme ha{'s' if len(nosteps) == 1 else 've'} "
             f"no steps (How to do it), so a card with no video shows only the three cues: {', '.join(nosteps)}. "
             "/spine Upkeep proposes them on the pending list for Amir's Save", 'CUE-6')
    if any(i in spine and spine[i].get('steps') is None for i in ids):
        info('the Spine file has no steps field (saved before 2026-10-11): run --spine-sql again for the steps check (CUE-6)')
    days = (data.get('workouts') or {}).get('days') or []
    now, later = [], []
    week = {}
    for d in days:
        s1, c1 = mix(d, spine, drafts=False); s2, c2 = mix(d, spine, drafts=True)
        a, b = top3(s1, c1), top3(s2, c2)
        now.append(f"Day {d.get('id')} " + (' · '.join(x.title() for x in a) or f'blank ({c1:.0%} tagged)'))
        later.append(f"Day {d.get('id')} " + (' · '.join(x.title() for x in b) or f'blank ({c2:.0%} tagged)'))
        for q, v in s2.items(): week[q] = week.get(q, 0) + v
    info('QUALITY on phones now: ' + ' | '.join(now))
    if later != now: info('QUALITY once the drafts are approved: ' + ' | '.join(later))
    cyc = (data.get('cycles') or [{}])[data.get('currentCycleIndex') or 0] if data.get('cycles') else {}
    art = (args.art or cyc.get('art') or '').lower()
    head = ART_HEADLINE.get(art)
    ranked = sorted(week, key=lambda q: -week[q])
    top = ', '.join(f"{q} {week[q]:g}" for q in ranked[:3])
    if not art: warn('no cycle art word, so no headline check', 'PRC-24')
    elif not head: info(f"headline: '{art}' is a phase (bedrock, peak or reset), no headline check. Week: {top}")
    elif head in ranked[:2]: info(f"headline {art} → {head}: in the week's top two ✓ ({top})")
    else:
        # Reported, never failed (Amir, 2026-09-26: "report it, but recommend what you think should
        # happen"). Counting sets under-weights qualities trained in few sets, so a real power block
        # can put Power third; adding volume only to move this line would bend the programme to a label.
        hint = ("normal for a quality trained in few, fast sets: keep the week if that work comes first "
                "in the day, otherwise add one exercise for it or change the art word"
                if head in ('power', 'speed', 'spring') else
                "add work for it, or change the art word if the block really trains something else")
        warn(f"headline {art} → {head} is not in the week's top two ({top}). Tell Amir in the handoff with "
             f"your recommendation (suggested: {hint}). Never add volume only to satisfy this line", 'PRC-24')

# ── the two printouts ─────────────────────────────────────────────────────────
def sql_text(s): return "'" + str(s).replace("'", "''") + "'"

# How a name is matched, on the server: exact after the app's own normalising (norm_name() above, tier 0 of exNameVariants()), else "loose"
# (db/bb/kb spelled out, "machine" dropped, words sorted: tier 2). There is no bracket tier (tier 3): NAM-4 fails a card whose name has brackets.
# Nothing here can run SQL, so scripts/name_cases_sql.py RECORDS the answers these two strings give for scripts/name_cases.json from the live
# database, with a hash of the strings; scripts/test_check_program.py holds the record to the app's tiers. Change either string and that test
# fails until the record is redone (audit TWIN-8, 2026-10-11).
NORM_SQL = ("trim(regexp_replace(regexp_replace(regexp_replace(normalize(lower({x}), nfkd), '[^\\x01-\\x7f]', '', 'g'), '''', '', 'g'), "
            "'[^a-z0-9]+', ' ', 'g'))")
LOOSE_SQL = ("(select coalesce(string_agg(t, ' ' order by t), '') from (select case w when 'db' then 'dumbbell' "
             "when 'bb' then 'barbell' when 'kb' then 'kettlebell' else w end t from unnest(string_to_array({n}, ' ')) w) z "
             "where t not in ('machine', ''))")

def spine_sql(data, pad=False):
    ids = sorted({(it or ex).get('exId') for d, b, ex, it in exercises(data) if (it or ex).get('exId')})
    names = sorted({(it or ex).get('name') for d, b, ex, it in exercises(data)
                    if (it or ex).get('name') and not (not it and ex.get('type') == 'circuit')})
    aid = re.sub(r"[^A-Za-z0-9_.-]", '', (data.get('athlete') or {}).get('id') or '')
    idlist = ', '.join(sql_text(i) for i in ids) or "''"
    namelist = ', '.join(sql_text(n) for n in names)
    print(f"""-- Run once, save the raw result to the scratchpad EXACTLY as returned, pass it as --spine.
-- Read-only, one call. It returns the Spine lines for this programme's exercises (by exId, or found by a
-- card's name), how each card name resolves (the old node name scan, 2026-09-27), the athlete's live
-- programme BEFORE this build (prev: the cycle just trained), their Exercise Ledger, their stored athlete
-- profile, the real minutes per day, each entry's purpose (the Because audit), each entry's steps, cues and On
-- court line (so a Coach's Note, a pill or a Because that repeats them is flagged, CUE-7), and checksums: the checker
-- stops if the saved copy differs. Each Spine line ends with the entry's muscle credits and cost, which the
-- volume count reads, and whether it has steps (How to do it, CUE-6).
with cards(n) as (select unnest(array[{namelist}]::text[])),
cat as (select e.id, e.name, k, {NORM_SQL.format(x='k')} nk
        from public.exercises e, unnest(array[e.name] || e.aliases) k),
catl as (select cat.*, {LOOSE_SQL.format(n='cat.nk')} lk from cat),
cardl as (select n, nk, {LOOSE_SQL.format(n='nk')} lk from (select n, {NORM_SQL.format(x='n')} nk from cards) c),
res as (select c.n,
          (select l.id from catl l where l.nk = c.nk order by (l.k = l.name) desc, l.id limit 1) hit,
          (select l.id from catl l where l.lk = c.lk and c.lk <> '' order by l.id limit 1) near
        from cardl c),
s as (select
 (select string_agg(e.id || '|' || e.status || '|'
     || (coalesce(jsonb_array_length(case when jsonb_typeof(e.cues->'good') = 'array' then e.cues->'good' end), 0) > 0)::text
     || '|' || array_to_string(e.qualities, ',')
     || '|' || coalesce(e.pattern, '') || '|' || coalesce(e.impact, '') || '|' || array_to_string(e.equipment, ';')
     || '|' || e.name || '|' || array_to_string(e.aliases, ';')
     || '|' || coalesce(case when c.credits = '{{}}'::jsonb then 'none' else
          (select string_agg(k || ':' || w, ',' order by k) from jsonb_each_text(c.credits) t(k, w)) end, '')
     || '|' || coalesce(c.cost, '')
     || '|' || (coalesce(jsonb_array_length(case when jsonb_typeof(to_jsonb(e)->'steps') = 'array'
                                                 then to_jsonb(e)->'steps' end), 0) > 0)::text, E'\\n' order by e.id)
  from public.exercises e left join public.exercise_coach c using (id)
  where e.id in ({idlist}) or e.id in (select hit from res) or e.id in (select near from res)) as spine,
 (select string_agg(r.n || '|' || coalesce(r.hit, '') || '|' || coalesce(case when r.hit is null then r.near end, '')
     || '|' || coalesce((select x.name from public.exercises x where x.id = coalesce(r.hit, r.near)), ''), E'\\n' order by r.n)
  from res r) as names,
 (select jsonb_build_object('cci', coalesce((p.data->>'currentCycleIndex')::int, 0), 'days',
    (select jsonb_agg(jsonb_build_object('id', d->'id', 'blocks',
       (select jsonb_agg(jsonb_build_object('t', b->>'title', 'r', b->'rest', 'x',
          (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', e->>'name', 'id', e->>'exId', 'type', e->>'type',
               'rx', e->'rx', 'chips', e->'chips', 'rounds', e->'rounds', 'rs', e->'restSec',
               'items', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', i->>'name', 'id', i->>'exId',
                                                                               'rx', i->'rx', 'detail', i->'detail')))
                         from jsonb_array_elements(case when jsonb_typeof(e->'items') = 'array' then e->'items' else '[]'::jsonb end) i))))
           from jsonb_array_elements(case when jsonb_typeof(b->'exercises') = 'array' then b->'exercises' else '[]'::jsonb end) e)))
        from jsonb_array_elements(case when jsonb_typeof(d->'blocks') = 'array' then d->'blocks' else '[]'::jsonb end) b)))
     from jsonb_array_elements(case when jsonb_typeof(p.data->'workouts'->'days') = 'array'
                                    then p.data->'workouts'->'days' else '[]'::jsonb end) d))
  from public.programs p where p.athlete_id = '{aid}') as prev,
 (select substring(body from '(\\| *Exercise *\\| *Status[^\\n]*\\n(?:\\|[^\\n]*\\n?)*)')
  from public.coaching_logs where athlete_id = '{aid}') as ledger,
 (select substring(body from '(```profile.*?\\n *```)')
  from public.coaching_logs where athlete_id = '{aid}') as profile,
 (select jsonb_object_agg(dd, m) from (select day::text dd, round(avg(duration_min)) m from public.session_history
     where athlete_id = '{aid}' and day is not null and duration_min > 10 and hidden_at is null and completed_on >= current_date - 42
     group by day) x) as minutes,
 (select string_agg(e.id || '|' || regexp_replace(e.purpose, '\\s+', ' ', 'g'), E'\\n' order by e.id)
  from public.exercises e where e.id in ({idlist}) and coalesce(e.purpose, '') <> '') as purposes,
 (select string_agg(e.id
     || '|' || coalesce((select string_agg(regexp_replace(u.t, '\\s+', ' ', 'g'), ' ¶ ' order by u.o)
          from jsonb_array_elements_text(case when jsonb_typeof(to_jsonb(e)->'steps') = 'array' then to_jsonb(e)->'steps'
                                              else '[]'::jsonb end) with ordinality u(t, o)), '')
     || '|' || coalesce((select string_agg(regexp_replace(c.t, '\\s+', ' ', 'g'), ' ¶ ' order by c.o)
          from jsonb_array_elements_text(case when jsonb_typeof(e.cues->'good') = 'array' then e.cues->'good' else '[]'::jsonb end
                                         || case when jsonb_typeof(e.cues->'bad') = 'array' then e.cues->'bad' else '[]'::jsonb end)
               with ordinality c(t, o)), '')
     || '|' || coalesce(regexp_replace(e.tennis, '\\s+', ' ', 'g'), ''), E'\\n' order by e.id)
  from public.exercises e where e.id in ({idlist})) as texts)
select spine, md5(coalesce(spine, '')) spine_md5, names, md5(coalesce(names, '')) names_md5,
       prev, (select count(*) from jsonb_array_elements(case when jsonb_typeof(prev->'days') = 'array' then prev->'days' else '[]'::jsonb end) d,
                jsonb_array_elements(case when jsonb_typeof(d->'blocks') = 'array' then d->'blocks' else '[]'::jsonb end) b,
                jsonb_array_elements(case when jsonb_typeof(b->'x') = 'array' then b->'x' else '[]'::jsonb end) x) prev_n,
       ledger, md5(coalesce(ledger, '')) ledger_md5, profile, minutes, purposes, md5(coalesce(purposes, '')) purposes_md5,
       texts, md5(coalesce(texts, '')) texts_md5{PAD if pad else ''}
from s;""")

# --pad (2026-10-17): the answer is ~30 KB, which comes back inline, and the --spine file must be a byte-exact copy of
# it. 90,000 dots make the connector save the whole answer to a file instead, and scripts/save_spine_result.py turns
# that file into the --spine file, checksums verified, without anyone retyping it.
PAD = ", repeat('.', 90000) as _pad"

KEYS = ['athlete', 'sport', 'currentCycleIndex', 'cycles', 'workouts', 'notes']
def fingerprint(data, athlete_id):
    leaves = []
    def walk(path, v):
        if isinstance(v, dict):
            for k, x in v.items(): walk(path + '/' + k, x)
        elif isinstance(v, list):
            for i, x in enumerate(v): walk(path + '/' + str(i), x)
        elif v is not None:
            # Numbers keep the text they were written with ("7.0", "7.50"), exactly as the server's
            # `#>> '{}'` does: main() re-reads the file with parse_float=Decimal for this. Printing
            # 7.0 as "7" made a false mismatch on any x.0 literal (2026-09-26).
            leaves.append((path, ('true' if v else 'false') if isinstance(v, bool) else str(v)))
    for k in KEYS:
        if k in data: walk(k, data[k])
    leaves.sort(key=lambda p: p[0].encode('utf-8'))
    s = '\n'.join(p + '=' + t for p, t in leaves)
    print(f"local: {hashlib.md5(s.encode('utf-8')).hexdigest()}  {len(leaves)} leaves  {sum(len(t) for _, t in leaves)} chars")
    # The server computes the same walk (JSON nulls skipped, as here) in public.programme_fingerprint(),
    # stage38; publish_cycle() returns it too. The two lines must match exactly.
    print(f"-- The server's, the same walk:\nselect public.programme_fingerprint('{athlete_id}');")

def run_checks(data, args, ctx, prof):
    """Every check on one plan: the programme as it is, or (a weekly programme) one week of it."""
    check_structure(data, args, ctx['spine'], ctx.get('names')); check_pill_layers(data, ctx); check_optional(data); check_course_fields(data)
    check_names(data, ctx); check_tests(data, args); check_blocks(data); check_prep_rest(data, args)
    # --stage build runs straight after design, BEFORE engage writes a word (2026-09-26): a FAIL
    # there changes the programme while no note, Because or message has been written around it.
    if args.stage == 'final':
        check_text(data); check_cards(data); check_outcome_goals(data); check_notes(data, ctx); check_whys(data, ctx)
        check_obligations(data, args); check_placed(data, args); check_twins(data)
    else:
        info('--stage build: the text checks (notes, Becauses, week-note words, RPE in text) run in the final pass')
        check_spec_whys(args)
    check_week_notes(data, args)
    check_bans(data, args); timing = check_time(data, args, ctx)
    per_day = check_volume(data, args, ctx['spine'], timing) if args.spine else {}
    check_week(data, args, per_day)
    if args.spine:
        check_spine(data, args, ctx['spine']); check_continuity(data, args, ctx); contact_counts(data, ctx['spine'])
        check_focus_promises(data, ctx['spine']); check_block_promises(data, ctx['spine'])
        check_kit(data, prof if prof else parse_profile(ctx.get('profile')), ctx['spine'])
    else: warn('no --spine: the Spine gate, the volume count (floors, tables, day loads, back-to-back days), '
               'the Quality Map and the continuity checks were not run (run --spine-sql)')

def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('program')
    ap.add_argument('--tables'); ap.add_argument('--exercises'); ap.add_argument('--new', action='store_true'); ap.add_argument('--reentry', action='store_true')
    ap.add_argument('--log', help=argparse.SUPPRESS)  # retired 2026-09-26: the tables are counted, not typed
    ap.add_argument('--floor', action='store_true'); ap.add_argument('--floor-except')
    ap.add_argument('--proven', action='store_true'); ap.add_argument('--taper')
    ap.add_argument('--no-backoff', action='store_true', help=argparse.SUPPRESS)  # retired 2026-10-19: no back-off is the default (REC-4)
    ap.add_argument('--female', action='store_true', help=argparse.SUPPRESS)  # retired 2026-09-26
    ap.add_argument('--cap', type=float, default=None); ap.add_argument('--ban'); ap.add_argument('--spec')
    ap.add_argument('--week'); ap.add_argument('--spine'); ap.add_argument('--art')
    ap.add_argument('--spine-sql', action='store_true'); ap.add_argument('--pad', action='store_true'); ap.add_argument('--fingerprint', action='store_true')
    ap.add_argument('--stage', choices=['build', 'final'], default='final')
    args = ap.parse_args()
    data = json.load(open(args.program, encoding='utf-8'))
    athlete_id = (data.get('athlete') or {}).get('id', '<id>') if isinstance(data, dict) else '<id>'
    if args.spine_sql and isinstance(data, dict): spine_sql(data, args.pad); return 0
    if args.fingerprint:
        fingerprint(json.load(open(args.program, encoding='utf-8'), parse_float=decimal.Decimal), athlete_id); return 0
    if isinstance(data, list) or ('cycles' in data and 'workouts' not in data):
        check_roadmap(data if isinstance(data, list) else data['cycles'])
        for level in ('FAIL', 'WARN', 'INFO'):
            for m in out[level]: print(f"{level:4}  {m}")
        print(f"\nroadmap: {len(out['FAIL'])} FAIL · {len(out['WARN'])} WARN")
        return 1 if out['FAIL'] else 0
    if args.female:
        warn('--female is retired and did nothing: pass --floor only when the aim is strength and muscle (any athlete, any sex)')
    if args.log:
        warn('--log is retired and was not read: the volume tables are counted from the Spine credits now '
             '(pass --spine, and --tables FILE to get them for the log)')
    # A first cycle is a new athlete's, whatever the command line remembered (2026-09-26: a
    # forgotten flag used to skip the new-athlete rules without a word).
    if not args.new and (data.get('currentCycleIndex') or 0) == 0:
        args.new = True
        info('currentCycleIndex is 0, so the new-athlete rules apply (no weighted lift under 8 reps, no working circuits, a first-week note)')
    ctx = load_context(args.spine) if args.spine else {'spine': {}, 'prev': None, 'ledger': None, 'profile': None}
    # The athlete profile sets the flags: this cycle's copy in the spec first, else the stored one.
    prof = parse_profile(open(args.spec, encoding='utf-8').read()) if args.spec else None
    if prof: apply_profile(args, prof, 'spec')
    else: apply_profile(args, parse_profile(ctx.get('profile')), 'coaching log')
    check_aim_art(data, args, prof if prof else parse_profile(ctx.get('profile')))
    # A returning athlete's first cycle after 3+ weeks off keeps VOL-11's 8-rep floor (Amir, 2026-10-18), and only that.
    args.reentry_why = '--reentry' if args.reentry else ''
    if not args.reentry:
        why = next((r for r in spec_lines(args, r're-?entry') if r and r != '-'), '')
        if why: args.reentry, args.reentry_why = True, why
    if args.reentry and not args.new:
        info(f"re-entry cycle ({args.reentry_why}): VOL-11's 8-rep floor applies, and a retest is 8RM or more")
    # The final week is a back-off only when the cycle tapers into a competition Amir named (REC-4, 2026-10-19).
    if args.no_backoff:
        info('--no-backoff is retired and did nothing: the final week trains as written unless --taper or a taper: line names a competition (REC-4)')
    if not args.taper:
        args.taper = next((t for t in spec_lines(args, 'taper') if t and t != '-'), '')
    if not args.week and spec_lines(args, 'week'):
        args.week = spec_lines(args, 'week')[0]  # the spec's example week (2026-09-26)
    # Versions (course move step 3): their own rules first, then everything below runs once per version on that version's programme.
    versions = check_versions(data)
    if versions:
        info(f"versions: every check below ran once for each of {', '.join(versions)} (a line marked [version …] is true of those only)")
        run_versions(versions, lambda v: check_plan(resolve_version(data, v), args, ctx, prof))
    else: check_plan(data, args, ctx, prof)
    for level in ('FAIL', 'WARN', 'INFO'):
        for m in out[level]: print(f"{level:4}  {m}")
    print(f"\n{athlete_id}: {len(out['FAIL'])} FAIL · {len(out['WARN'])} WARN")
    return 1 if out['FAIL'] else 0

def check_plan(data, args, ctx, prof):
    """Every check on the programme (one version's, when it has versions): weekly or not, then each cycle's own days."""
    # Weekly doses (rx.weeks, day.weeks, cycles[n].days): their own rules first, then every check below runs on EACH week's plan.
    # A programme with none of them takes the first branch and is checked exactly as it always was.
    cur = (data.get('cycles') or [{}])[data.get('currentCycleIndex') or 0] if (data.get('cycles') or []) else {}
    weekly_total = None
    if weekly_keys((data.get('workouts') or {}).get('days')):
        total = cycle_weeks(cur if isinstance(cur, dict) else {})
        if check_weekly_days((data.get('workouts') or {}).get('days') or [], total): weekly_total = total
        info(f"weekly doses: the cycle runs {total} weeks, and every check below ran on each week's plan (a line marked [week N] is true of those weeks only)")
    if weekly_total: run_weekly(weekly_total, lambda wk: resolve_week(data, wk), lambda v, a: run_checks(v, a, ctx, prof), args)
    else: run_checks(data, args, ctx, prof)
    for i, c in enumerate(data.get('cycles') or []):
        if not isinstance(c, dict) or 'days' not in c: continue
        label, total = f"cycle {c.get('num', i + 1)} days", cycle_weeks(c)
        if not isinstance(c['days'], list) or not c['days']:
            fail(f"{label}: must be a list of days like workouts.days (SCHEMA.md → cycles[n].days)"); continue
        if not check_weekly_days(c['days'], total, label): continue
        pseudo = {'athlete': data.get('athlete'), 'cycles': data.get('cycles'), 'currentCycleIndex': i, 'workouts': {'days': c['days']}}
        def rx_rules(v, a):
            a.new = a.reentry = False   # the first-cycle rules are the current cycle's, not a past or future block's
            check_structure(v, a, ctx['spine'], ctx.get('names'))
        run_weekly(total, lambda wk, p=pseudo: resolve_week(p, wk), rx_rules, args, label)

if __name__ == '__main__':
    sys.exit(main())
