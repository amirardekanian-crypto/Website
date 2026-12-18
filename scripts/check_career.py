#!/usr/bin/env python3
"""Check Career Mode's catalogue: python scripts/check_career.py [folder]

Career Mode (career/CAREER_MODE.md) keeps every number, badge, achievement, title, mission and quest in plain .toml
files so a detail can change without code (GAME-10). Nothing reads those files yet, which makes them easy to break by
accident: a meaning that is not one of the four, a title that was renamed, a mission given an XP of its own. This reads
the seven files (rulebook, badges, achievements, titles, missions, quests, recognition) and refuses what breaks a rule.
The folder defaults to career/ at the repo root.

ERRORS (exit 1)
   1  a file that does not parse (or is missing)
   2  the rulebook: the four meanings, the level curve, the shares, the habit weights, cycle_finished.min_share
   3  every [fact.<id>]: a meaning, exactly one of xp / xp_from, a source, pays_for, when. A social fact (meaning
      "none") pays nothing (GAME-6); pays_for "progress" needs meaning "progress"
   4  every [badge.<id>]: the required fields, a meaning (or "chosen" for the commendation badge only), a kind
      (best_value reads the largest value its fact has reached, e.g. a percent), what it counts (a fact) or reads
      (proof_codes), and tiers that rise (at), never go down a metal, and carry xp (mult for per_habit_best_run); a
      tier title must exist; a habit, when given, is one of the rulebook's habits. A best_value lift_gain entry (a badge, or an
      achievement with test "best_value") may narrow the lifts it counts (GAME-10): patterns (Spine patterns), and only with
      patterns, qualities (the Spine's ten, read from coach.html's QM_IDS) and exclude (Spine ids that never count)
   5  every [achievement.<id>]: the required fields, reads a fact or "proof" (then proof_code), a title that exists
   6  every [title.<id>] and [skin.<id>] (a title's meaning is one of the four, "chosen", "season", "level", or "all"
      for the Grand Slam)
   7  every [mission.<id>]: the required fields, counts a fact, a target, and NO xp of its own (GAME-7)
   8  every [quest.<id>]: the required fields, 2 to 12 weeks, 2 to 5 steps, each step closing on a fact or Amir's tick
   9  recognition.toml: the five sizes and what each means, Courtside, the Bell, Amir's three tools, the WhatsApp lines
  10  (retired 2026-12-03: no colour is banned)
  13  the fields that carry Proof's counting (proof_measure, proof_need, proof_kind, proof_xp): a known measure or kind,
      a habit that exists, a need above 0, one Proof code per tier
  14  until the catalogue switch ([switch] catalogue = "off"): every habit number and every Proof milestone, tier and
      quest equals Proof's own, read from supabase/xp_rules_snapshot.json (in shadow Career Mode must match Proof to the
      point, PROCEDURES.md → P14; after the XP switch AA Proof's phone previews a tick with these numbers, P13).
      retire_at, starts_at and superseded_by say when an entry stops or starts, not what it pays: never compared
  15  the catalogue switch's gates (phase 3): retire_at and starts_at are "catalogue"; superseded_by (an id or a list)
      names entries that exist (a badge for a badge; an achievement or a badge for an achievement; a title; a mission),
      never itself
  16  the two switches (rulebook.toml → [switch]; Amir, 2026-10-17): xp (phase 2) and catalogue (phase 3) are each "off" or
      the day it was turned on (YYYY-MM-DD); the catalogue switch needs the XP switch, on the same day or after it. A fact
      paid from its own value (xp_from = "value": the level kept at the XP switch) has meaning "carried" and
      career_only = true, so a stored number never reaches a season's points; "carried" is for such a fact only
  17  best_run badges (phase 3): run is plan_weeks (counts week_held), days (counts habit_done, with a habit) or iso_weeks
  18  achievements (phase 3): test is one of seventeen, with exactly that test's own keys (goals, habits, run, at, groups, bests,
      retests, away_weeks, weeks, proof_measure + proof_need); total (at) reads a rulebook fact (stage99: or a list of them),
      best_run (at) and month_held (weeks) read week_held (stage79); on_dates (windows of month-days, none overlapping),
      slam_year (of: two or more on_dates entries whose windows do not overlap) and clock (exactly one of finish_before,
      finish_from, as "HH:MM") read session_finished (stage99)
  19  a title's size only on the Grand Slam (meaning "all"), one of the sizes; recognition.toml [moments] has its keys
  21  tiers are APPEND-ONLY once career/tiers.lock.json exists: an entry in the lock keeps its first tiers' metals and is never
      removed (a tier's place in the list is its award's id)
  22  D21 (stage99): paid_from is a real day; added_in is a version that exists; an achievement added in the version being checked
      says paid_from, and not before the rulebook's starts_on; repeats is a rulebook fact
WARNINGS (exit 0)
   6  a title with origin "new" that nothing awards (unless it is a template, or its meaning is "all": the engine
      mints the Grand Slam)
  11  coverage: each meaning has a badge, an achievement, a title and a mission (missions skip progress, on purpose); each slot has a mission; each habit
      except strength and custom has a recovery mission. An entry with retire_at does not count: it stops at the switch
  12  an unknown key inside an entry (a typo would otherwise be silently ignored); also an id that is not snake_case
      and an unknown top-level key (a mistyped [table] would silently drop its entries from every check above)
  14  the Proof snapshot is missing or unreadable, so the parity check could not run
  20  the gates agree: every starts_at entry is named by a retired entry's superseded_by (or is a listed new one), a pair
      shares a meaning (heavy_metal -> held_weeks excepted), history_twin_counts sits on a starts_at entry that counts that kind
  21  a badge that is not in tiers.lock.json yet (run python scripts/career_seed.py --write-lock)

Standard library only. Python 3.11+ (tomllib).

  python scripts/check_career.py            # the career/ folder in this repo
  python scripts/check_career.py some/dir   # another folder (scripts/test_check_career.py checks copies of it)
"""
import argparse
import datetime
import json
import math
import pathlib
import re
import sys
import tomllib

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_FOLDER = ROOT / "career"

FILES = ["rulebook", "badges", "achievements", "titles", "missions", "quests", "recognition"]
LOCK_FILE = "tiers.lock.json"   # rule 21: {badge id: [the metal of tier 1, tier 2, ...]}, written by career_seed.py --write-lock
LOCK_REMOVED = "_removed"   # rule 21: the badge ids a cut took off the server (stage78, round 5): never in badges.toml again

# The words the files may use.
MEANINGS = ["consistency", "commitment", "progress", "resilience"]
SIZES = ["tick", "win", "highlight", "milestone", "legend"]
METALS = ["bronze", "silver", "emerald", "amethyst", "prismatic"]      # low to high
SLOTS = ["plan", "recovery", "stretch", "crew"]
DOORS = ["coach", "cycle", "athlete"]
ORIGINS = ["new", "proof"]
RUNS = ["plan_weeks", "days", "iso_weeks"]    # rule 17: what a best_run badge's "run" is
ACHIEVEMENT_TESTS = ["first", "proof", "goals", "cycle_all_held", "cycle_by_the_book", "cycle_with_broken", "runs_together",
                      "best_value", "patterns_in_cycle", "cycle_proving", "run_regained", "total", "best_run", "month_held",
                      "on_dates", "slam_year", "clock",
                      # stage130 (rulebook version 15, round 15 'Over the Line'): the court family, the run and the month shapes
                      "sum", "kind_first", "kinds_in_cycle", "weeks_running", "days_running", "month_sum", "month_days",
                      # stage131 (#159 phases 2 and 3): Full Moving Month, counts in a month, checked-in weeks in a row, cycles in a row
                      "month_count", "month_all", "weeks_checked_in", "cycles_running",
                      "week_parts",   # stage132 (#147 Whole Week)
                      "kind_sum", "week_best"]   # stage174: hours per sport, the best week
# Rule 18: the keys each test carries, and no others (a stray one is an error).
TEST_PARAMS = {"first": set(), "proof": {"proof_measure", "proof_need"}, "goals": {"goals"}, "cycle_all_held": set(),
               "cycle_by_the_book": set(), "cycle_with_broken": set(), "runs_together": {"habits", "run"},
               "best_value": {"at"}, "patterns_in_cycle": {"groups"}, "cycle_proving": {"bests", "retests"},
               "run_regained": {"away_weeks"}, "total": {"at"}, "best_run": {"at"}, "month_held": {"weeks"},
               "on_dates": {"windows"}, "slam_year": {"of"}, "clock": set(),
               "sum": {"at"}, "kind_first": {"at", "kinds"}, "kinds_in_cycle": {"at"}, "weeks_running": {"at"}, "days_running": {"at"},
               "month_sum": {"at"}, "month_days": {"at"},
               "month_count": {"at"}, "month_all": {"at"}, "weeks_checked_in": {"at"}, "cycles_running": {"at"},
               "week_parts": {"at", "each"},
               "kind_sum": {"at", "kinds"}, "week_best": {"at"}}   # stage174 (week_best also names field, as sum does: check_more_test())
MORE_TESTS = ["sum", "kind_first", "kinds_in_cycle", "weeks_running", "days_running", "month_sum", "month_days",
              "month_count", "month_all", "weeks_checked_in", "cycles_running", "week_parts",   # stage130 / 131 / 132: career_more_key()
              "kind_sum", "week_best"]   # stage174
# stage99: a test that takes ONE of several keys (clock: finish_before or finish_from, exactly one)
TEST_ONE_OF = {"clock": {"finish_before", "finish_from"}}
FACT_TESTS = ["on_dates", "slam_year", "clock"]   # stage99: these three read the finished-session fact (reads = "session_finished")
PARAM_KEYS = set().union(*TEST_PARAMS.values(), *TEST_ONE_OF.values())
GOAL_KINDS = ["daysHit:<habit>", "total:<habit>", "qualify", "perfect", "comebacksStuck", "comebackRun"]
MOMENT_KEYS = ["per_open", "keep_days", "max", "full_screen"]
NO_TWIN_OK = {"habit_custom", "comebacks"}   # rule 20: a starts_at entry with no Proof twin to retire (comebacks: its twin, hard_to_kill, left with the cut, stage78)
SAME_MEANING_EXCEPTIONS = {("heavy_metal", "held_weeks")}   # rule 20: a pair whose meanings differ on purpose
SOURCES = ["training", "proof", "coach", "server"]
PAYS_FOR = ["act", "progress", "nothing"]
XP_FROM = ["habits", "mission", "quest", "share.mission_sweep", "value"]   # "value": the fact's own value.xp
FACT_MEANINGS = MEANINGS + ["chosen", "quest", "none", "carried"]   # "carried": the level kept at the XP switch
TITLE_MEANINGS = MEANINGS + ["chosen", "season", "level", "all"]       # "all": the Grand Slam, a title in each of the four
BADGE_KINDS = ["best_run", "total", "per_habit_best_run", "best_value", "proof"]
MEASURES = ["count", "units", "days"]
CLOSERS = ["fact", "coach_tick"]
TOOLS = ["reaction", "commendation", "amirs_pick"]
SIZE_AUDIENCES = ["athlete", "coach", "crew", "beyond"]
LIMIT_PER = ["plan_day_week", "week", "cycle", "plan_week"]   # stage174: plan_week, the athlete's training week
# How Proof counts a milestone (hab_bonus_xp()'s measures) and a quest inside a run (its kinds). <habit> is a habit id.
# "qualify" joined on 2026-10-20 with the ladders (version 10): career_proof_key() has always named it, and the ON TARGET
# ladder is the first entry to ask for a day on target by itself rather than inside a goals list.
# "total:<habit>" and "dayStreak" joined on 2026-10-20 with the plain achievements: career_measures() has always kept
# sum:<habit> and daystreak, and career_proof_key() now names them (supabase/stage93).
# "streak:custom" (version 16, HOUSE RULES): the best run of any habit the athlete added (career_measures() run:custom, since stage70).
PROOF_MEASURES = ["streak:<habit>", "streak:custom", "daysHit:<habit>", "total:<habit>", "daysWith3", "perfectDays", "dayStreak",
                  "qualify", "comebackRun", "comebacksStuck"]
PROOF_KINDS = ["daysHit:<habit>", "total:<habit>", "qualify", "perfect"]
PROOF_SNAPSHOT = ROOT / "supabase" / "xp_rules_snapshot.json"
SWITCH = "catalogue"   # the one value retire_at and starts_at may take: the catalogue switch, phase 3 ([switch] catalogue)
SWITCHES = ["xp", "catalogue"]   # rulebook.toml → [switch]: phase 2 (XP) and phase 3 (the catalogue); each "off" or a day

SNAKE_CASE = re.compile(r"^[a-z][a-z0-9_]*$")
SPINE_ID = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")   # a Spine exercise id: lower-case words joined by hyphens (used with fullmatch)

# Keys an entry may carry besides its own fields without a warning (rule 12).
EXTRA_KEYS = {"tier_name", "mult", "title", "template", "proof_id", "proof_code", "proof_codes", "proof_xp",
              "proof_measure", "proof_need", "proof_kind", "min_share", "cap", "habit", "within", "run", "line"}
# retire_at, starts_at and superseded_by are the switch gates (rule 15). A badge may also name the one habit it reads.
KNOWN_KEYS = {
    "fact": {"meaning", "xp", "xp_from", "source", "pays_for", "when", "cap", "min_share", "limit", "limit_per",
             "weeks_away", "window_days", "min_gain", "career_only",
             "line", "mark", "per", "met_floor", "walk_floor", "walk_steps_per_min", "walk_cap", "walk_met",   # stage127: move_week
             "goal_days"},   # stage174: balanced_week
    "badge": {"name", "meaning", "kind", "counts", "habit", "proof_codes", "caption", "free", "origin", "tiers",
              "retire_at", "starts_at", "superseded_by", "run", "history_twin_counts", "patterns", "qualities", "exclude",
              "paid_from"},   # century carries one on the live catalogue (2026-11-24)
    "tier": {"at", "metal", "xp", "size", "title", "mult", "tier_name"},
    "achievement": {"name", "meaning", "reads", "rule", "xp", "size", "caption", "free", "origin", "title", "proof_code",
                    "retire_at", "starts_at", "superseded_by", "test", "goals", "habits", "run", "at", "groups", "bests",
                    "retests", "away_weeks", "weeks", "proof_measure", "proof_need", "patterns", "qualities", "exclude",
                    "windows", "of", "finish_before", "finish_from", "added_in", "paid_from", "repeats",   # stage99
                    "kinds", "field", "habit", "each",   # stage130 / stage132
                    "closes_on"},   # stage174: the day an entry stops being won (forward only)
    "title": {"name", "meaning", "from", "metal", "origin", "template", "proof_id", "retire_at", "superseded_by", "size"},
    "skin": {"name", "from", "origin", "proof_id"},
    "mission": {"name", "slot", "meaning", "asks", "counts", "habit", "measure", "target", "picked_when", "free",
                "origin", "proof_id", "proof_xp", "retire_at", "superseded_by"},
    "quest": {"name", "meaning", "weeks", "doors", "free", "size", "caption", "reward_badge", "title", "origin", "steps"},
    "step": {"name", "closes_on", "counts", "target", "habit", "measure", "within", "run"},
    "message": {"en", "fa", "used_for"},
}
TOP_LEVEL_KEYS = {
    "rulebook": {"version", "starts_on", "meanings", "switch", "level", "season", "week", "share", "habits", "fact"},
    "badges": {"badge"},
    "achievements": {"achievement"},
    "titles": {"title", "skin"},
    "missions": {"mission"},
    "quests": {"quest"},
    "recognition": {"sizes", "size", "courtside", "bell", "tool", "message", "feedback", "moments"},
}


# ── Plumbing ──────────────────────────────────────────────────────────────────────────────────────────────────────

class Report:
    """Every problem found, in the order found: (level, file, id, message)."""

    def __init__(self):
        self.items = []

    def error(self, file, ident, msg):
        self.items.append(("ERROR", file, ident, msg))

    def warn(self, file, ident, msg):
        self.items.append(("WARN", file, ident, msg))

    def of(self, level):
        return [i for i in self.items if i[0] == level]


class Ctx:
    """Where a message belongs: the file, the entry and (for a tier or a step) a prefix."""

    def __init__(self, rep, file, ident, prefix=""):
        self.rep, self.file, self.ident, self.prefix = rep, file, ident, prefix

    def sub(self, prefix):
        return Ctx(self.rep, self.file, self.ident, self.prefix + prefix)

    def error(self, msg):
        self.rep.error(self.file, self.ident, self.prefix + msg)

    def warn(self, msg):
        self.rep.warn(self.file, self.ident, self.prefix + msg)


class World:
    """What the files refer to each other by: facts, habit weights, titles, and which titles something awards."""

    def __init__(self, data):
        rb, tl = data["rulebook"], data["titles"]
        self.facts = ids_of(rb, "fact") if rb is not None else None
        habits = rb.get("habits") if rb is not None else None
        weights = habits.get("weights") if isinstance(habits, dict) else None
        self.weights = list(weights) if isinstance(weights, dict) else None
        self.version = rb.get("version") if rb is not None else None          # stage99: rule 22 asks paid_from of what this version added
        self.starts_on = rb.get("starts_on") if rb is not None else None
        self.titles = ids_of(tl, "title") if tl is not None else None
        self.badge_ids = ids_of(data["badges"], "badge") if data["badges"] is not None else None
        self.title_entries = {}
        self.title_refs = set()


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def is_text(v):
    return isinstance(v, str) and v.strip() != ""


def ids_of(data, key):
    section = data.get(key) if data is not None else None
    return set(section) if isinstance(section, dict) else set()


def entries(data, key, file, rep):
    """The {id: table} under a top-level key. Anything that is not a table is reported and left out."""
    section = data.get(key, {})
    if not isinstance(section, dict):
        rep.error(file, key, f"[{key}] must hold tables such as [{key}.some_id]")
        return {}
    out = {}
    for ident, body in section.items():
        if not isinstance(body, dict):
            rep.error(file, f"{key}.{ident}", "must be a table of settings, not a single value")
            continue
        if not SNAKE_CASE.match(ident):
            rep.warn(file, f"{key}.{ident}", "the id should be snake_case (lower case letters, digits and _): "
                                             "an id never changes once history is filed under it")
        out[ident] = body
    return out


def get_text(c, e, key):
    if key not in e:
        c.error(f"{key} is missing")
        return None
    if not is_text(e[key]):
        c.error(f"{key} must be non-empty text, found {e[key]!r}")
        return None
    return e[key]


def get_bool(c, e, key):
    if key not in e:
        c.error(f"{key} is missing")
        return None
    if not isinstance(e[key], bool):
        c.error(f"{key} must be true or false, found {e[key]!r}")
        return None
    return e[key]


def get_choice(c, e, key, allowed, note=""):
    if key not in e:
        c.error(f"{key} is missing")
        return None
    v = e[key]
    if not (isinstance(v, str) and v in allowed):
        c.error(f"{key} {v!r} is not one of {', '.join(allowed)}{note}")
        return None
    return v


def get_number(c, e, key, gt=None, ge=None, le=None, integer=False):
    if key not in e:
        c.error(f"{key} is missing")
        return None
    v = e[key]
    if not (is_int(v) if integer else is_num(v)):
        c.error(f"{key} must be {'a whole number' if integer else 'a number'}, found {v!r}")
        return None
    for ok, want in ((gt is None or v > gt, f"above {gt}"), (ge is None or v >= ge, f"{ge} or more"),
                     (le is None or v <= le, f"{le} or less")):
        if not ok:
            c.error(f"{key} = {v} must be {want}")
            return None
    return v


def warn_unknown(c, entry, kind, skip=()):
    for key in entry:
        if key not in KNOWN_KEYS[kind] and key not in EXTRA_KEYS and key not in skip:
            c.warn(f"unknown key {key!r} (a typo? it is ignored)")


def check_title_ref(c, e, w, key="title"):
    """An optional `title = "<id>"`: it must be a title in titles.toml. Remember it, so an unused title can be flagged."""
    if key not in e:
        return
    t = e[key]
    if not is_text(t):
        c.error(f"{key} must be the id of a title in titles.toml, found {t!r}")
        return
    w.title_refs.add(t)
    if w.titles is not None and t not in w.titles:
        c.error(f"{key} {t!r} is not in titles.toml")


def check_fact_ref(c, e, key, w):
    """`<key> = "<fact id>"`: required, and the fact must be in the rulebook."""
    if key not in e:
        c.error(f"{key} is missing")
        return
    fid = e[key]
    if not is_text(fid):
        c.error(f"{key} must be a fact id from rulebook.toml, found {fid!r}")
    elif w.facts is not None and fid not in w.facts:
        c.error(f"{key} {fid!r} is not a fact in rulebook.toml")


def check_habit_ref(c, e, w):
    """An optional `habit = "<key>"`: it must be a key of [habits.weights]."""
    if "habit" not in e:
        return
    h = e["habit"]
    if not is_text(h):
        c.error(f"habit must be a habit from rulebook.toml [habits.weights], found {h!r}")
    elif w.weights is not None and h not in w.weights:
        c.error(f"habit {h!r} is not in rulebook.toml [habits.weights] ({', '.join(w.weights)})")


def retires(e):
    """An entry gated to stop at the catalogue switch (it has retire_at). It is earned as Proof earns it until phase 3, but
    coverage (rule 11) does not count it: the catalogue is built on what stays."""
    return isinstance(e, dict) and "retire_at" in e


def check_gates(c, e, ident, targets):
    """Rule 15. retire_at and starts_at, when present, are "catalogue": the catalogue switch (phase 3).
    superseded_by is the id of the entry that takes this one's place, or a list of ids, and each must exist.
    `targets` is a list of (ids, label): where a name may be found (ids is None for a file that did not parse: then
    there is nothing to check against, and that file's own error says why). An entry never supersedes itself."""
    for key in ("retire_at", "starts_at"):
        if key in e and e[key] != SWITCH:
            c.error(f'{key} must be "{SWITCH}" (the entry is gated on the catalogue switch, phase 3), found {e[key]!r}')
    if "superseded_by" not in e:
        return
    raw = e["superseded_by"]
    if is_text(raw):
        names = [raw]
    elif isinstance(raw, list) and raw and all(is_text(x) for x in raw):
        names = raw
    else:
        c.error(f"superseded_by must be the id of the entry that takes its place, or a list of ids, found {raw!r}")
        return
    for name in names:
        if name == ident:
            c.error("superseded_by names the entry itself")
        elif all(ids is not None for ids, _ in targets) and not any(name in ids for ids, _ in targets):
            c.error(f"superseded_by {name!r} is not " + " or ".join(label for _, label in targets))


# ── Loading ───────────────────────────────────────────────────────────────────────────────────────────────────────

def load_all(folder, rep):
    """Rule 1. A file that fails is reported and left as None, and every check that needs it steps aside."""
    data = {}
    for stem in FILES:
        fname = f"{stem}.toml"
        try:
            with open(folder / fname, "rb") as fh:
                data[stem] = tomllib.load(fh)
        except FileNotFoundError:
            rep.error(fname, None, "file not found")
            data[stem] = None
        except tomllib.TOMLDecodeError as exc:
            rep.error(fname, None, f"does not parse: {exc}")
            data[stem] = None
        except (OSError, UnicodeDecodeError) as exc:
            rep.error(fname, None, f"cannot be read: {exc}")
            data[stem] = None
        else:
            for key in data[stem]:
                if key not in TOP_LEVEL_KEYS[stem]:
                    rep.warn(fname, key, f"unknown top-level key {key!r} (a mistyped [table]? its entries are not "
                                         f"checked). Expected: {', '.join(sorted(TOP_LEVEL_KEYS[stem]))}")
    return data


# ── Rule 2 and 3: the rulebook ────────────────────────────────────────────────────────────────────────────────────

def switch_day(v):
    """A switch's value as a date, None for "off", or False when it is neither."""
    if v == "off":
        return None
    if isinstance(v, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
        try:
            return datetime.date.fromisoformat(v)
        except ValueError:
            return False
    return False


def check_switches(rb, rep, f):
    """Rule 16. [switch] holds xp (phase 2) and catalogue (phase 3), each "off" or the day it was turned on. The catalogue
    switch needs the XP switch, on the same day or after it. (The seed refuses a day still to come and a switch turned
    back off: the checker cannot know today's date or what is on the server.)"""
    c = Ctx(rep, f, "switch")
    sw = rb.get("switch")
    if not isinstance(sw, dict):
        c.error('the [switch] table is missing (xp = "off" and catalogue = "off" until each is turned on)')
        return
    days = {}
    for key in SWITCHES:
        if key not in sw:
            c.error(f'{key} is missing: "off", or the day the switch was turned on (YYYY-MM-DD)')
            continue
        d = switch_day(sw[key])
        if d is False:
            c.error(f'{key} must be "off" or a day written YYYY-MM-DD, found {sw[key]!r}')
        else:
            days[key] = d
    for key in sw:
        if key not in SWITCHES:
            c.warn(f"unknown key {key!r} (the switches are {', '.join(SWITCHES)}): a typo would be ignored")
    if "xp" in days and "catalogue" in days and days["catalogue"] is not None:
        if days["xp"] is None:
            c.error("the catalogue switch (phase 3) needs the XP switch (phase 2) on first")
        elif days["catalogue"] < days["xp"]:
            c.error(f"the catalogue switch ({days['catalogue']}) cannot come before the XP switch ({days['xp']})")


def catalogue_off(rb):
    """True until the catalogue switch: rule 14 holds Proof's numbers until then."""
    sw = rb.get("switch") if isinstance(rb, dict) else None
    return isinstance(sw, dict) and sw.get("catalogue") == "off"


def check_rulebook(rb, rep):
    f = "rulebook.toml"
    if "starts_on" in rb:   # D20 (stage76): the day a new version starts, the day it is seeded; the server refuses any other day
        c = Ctx(rep, f, "starts_on")
        so = rb.get("starts_on")
        if not (isinstance(so, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", so)):
            c.error(f"starts_on must be a day, \"YYYY-MM-DD\" (the day this version is seeded), found {so!r} (D20)")
    c = Ctx(rep, f, "meanings")
    if rb.get("meanings") != MEANINGS:
        c.error(f"must be exactly {MEANINGS}, found {rb.get('meanings')!r}")

    c = Ctx(rep, f, "level")
    level = rb.get("level")
    if not isinstance(level, dict):
        c.error("the [level] table is missing")
    else:
        get_number(c, level, "base", gt=0)
        get_number(c, level, "growth", gt=0)
        ranks = level.get("ranks")
        if not (isinstance(ranks, list) and ranks and all(is_text(x) for x in ranks)):
            c.error("ranks must be a non-empty list of rank names")
        get_number(c, level, "levels_per_rank", gt=0, integer=True)
        get_number(c, level, "prestige_after", gt=0, integer=True)

    c = Ctx(rep, f, "share")
    share = rb.get("share")
    if not isinstance(share, dict):
        c.error("the [share] table is missing")
    else:
        get_number(c, share, "mission", gt=0, le=1)
        get_number(c, share, "quest", gt=0, le=1)
        get_number(c, share, "mission_sweep", ge=0, integer=True)

    c = Ctx(rep, f, "habits.weights")
    habits = rb.get("habits")
    weights = habits.get("weights") if isinstance(habits, dict) else None
    if not isinstance(weights, dict) or not weights:
        c.error("the [habits.weights] table is missing or empty")
    else:
        for habit, value in weights.items():
            if not is_num(value) or value < 0:
                c.error(f"the weight of {habit!r} must be a number >= 0, found {value!r}")

    # What the server scores habits by (phase 1): Proof's own numbers, so nothing is typed into the SQL (GAME-10).
    c = Ctx(rep, f, "habits")
    if isinstance(habits, dict):
        get_number(c, habits, "completion_bonus", gt=0)
        get_number(c, habits, "max_custom", ge=0, integer=True)
        get_number(c, habits, "lapse_days", gt=0, integer=True)
        get_number(c, habits, "comeback_stick", gt=0, integer=True)
        get_number(c, habits, "qualify_pct", gt=0, le=100)
        get_bool(c, habits, "one_miss_door")
        get_number(c, habits, "backfill_days", ge=0, integer=True)
        locked = habits.get("locked")
        if not (isinstance(locked, list) and all(is_text(x) for x in locked)):
            c.error(f"locked must be a list of habit ids (it may be empty), found {locked!r}")
        elif isinstance(weights, dict):
            for h in locked:
                if h not in weights or h == "custom":
                    c.error(f"locked names {h!r}, which is not a habit in [habits.weights]")
    else:
        c.error("the [habits] table is missing")
    c = Ctx(rep, f, "habits.targets")
    targets = habits.get("targets") if isinstance(habits, dict) else None
    if not isinstance(targets, dict) or not targets:
        c.error("the [habits.targets] table is missing or empty (what \"done\" means for each habit)")
    elif isinstance(weights, dict):
        for habit, value in targets.items():
            if habit not in weights or habit == "custom":
                c.error(f"{habit!r} has a target but no weight in [habits.weights]")
            if not is_num(value) or value <= 0:
                c.error(f"the target of {habit!r} must be a number above 0, found {value!r}")
        for habit in weights:
            if habit != "custom" and habit not in targets:
                c.error(f"{habit!r} has a weight but no target (a custom habit's target is 1: it needs none)")
    c = Ctx(rep, f, "week")
    week = rb.get("week")
    if isinstance(week, dict):
        get_number(c, week, "close_after_days", ge=0, integer=True)
    else:
        c.error("the [week] table is missing")
    check_switches(rb, rep, f)

    facts = entries(rb, "fact", f, rep)
    for fid, fact in facts.items():
        c = Ctx(rep, f, f"fact.{fid}")
        get_choice(c, fact, "meaning", FACT_MEANINGS)
        has_xp, has_from = "xp" in fact, "xp_from" in fact
        if has_xp == has_from:
            c.error("needs exactly one of xp or xp_from" + (" (it has both)" if has_xp else " (it has neither)"))
        if has_xp:
            get_number(c, fact, "xp", ge=0)
        if has_from:
            get_choice(c, fact, "xp_from", XP_FROM)
        get_choice(c, fact, "source", SOURCES)
        pays_for = get_choice(c, fact, "pays_for", PAYS_FOR)
        get_text(c, fact, "when")
        if "min_share" in fact:
            get_number(c, fact, "min_share", gt=0, le=1)
        if "limit" in fact or "limit_per" in fact:
            get_number(c, fact, "limit", ge=1, integer=True)
            get_choice(c, fact, "limit_per", LIMIT_PER)
        if "weeks_away" in fact:
            get_number(c, fact, "weeks_away", ge=1, integer=True)
        if "window_days" in fact:
            get_number(c, fact, "window_days", ge=0, integer=True)
        if "min_gain" in fact:
            get_number(c, fact, "min_gain", ge=0)
        if "career_only" in fact:
            get_bool(c, fact, "career_only")
        if fact.get("xp_from") == "value" and fid == "personal_best":
            # records 2C (version 18): the one fact paid from its own value that DOES reach a season's points: the record engine prices a personal best
            # in the fact (150 .. 50), and it stays "progress", as the flat 150 was
            if fact.get("meaning") != "progress" or fact.get("career_only") is True:
                c.error('personal_best paid from its own value (xp_from = "value") keeps meaning "progress" and is not career_only (records 2C)')
        elif fact.get("xp_from") == "value":
            if fact.get("career_only") is not True:
                c.error('a fact paid from its own value (xp_from = "value") needs career_only = true: a number '
                        "worked out once must never reach a season's points (rule 16)")
            if fact.get("meaning") != "carried":
                c.error(f'a fact paid from its own value (xp_from = "value") has meaning "carried", found '
                        f'{fact.get("meaning")!r} (rule 16)')
        elif fact.get("meaning") == "carried":
            c.error('meaning "carried" is for a fact paid from its own value (xp_from = "value") only (rule 16)')
        if fact.get("meaning") == "none":
            xp = fact.get("xp")
            if not (is_num(xp) and xp == 0):
                found = f"xp = {xp!r}" if "xp" in fact else "no xp"
                c.error(f'a social fact (meaning "none") must have xp = 0, found {found} '
                        f'(GAME-6: social actions pay nothing)')
            if pays_for is not None and pays_for != "nothing":
                c.error(f'a social fact (meaning "none") must have pays_for = "nothing", found {pays_for!r} (GAME-6)')
        if pays_for == "progress" and fact.get("meaning") != "progress":
            c.error(f'pays_for "progress" needs meaning "progress", found {fact.get("meaning")!r}')
        warn_unknown(c, fact, "fact")

    cf = facts.get("cycle_finished")
    if cf is None:
        rep.error(f, "fact.cycle_finished", "the fact cycle_finished is missing")
    elif "min_share" not in cf:
        rep.error(f, "fact.cycle_finished", "min_share is missing (the share of a cycle's planned sessions that "
                                            "must be finished, above 0 and at most 1)")


# ── Rule 4: badges ────────────────────────────────────────────────────────────────────────────────────────────────

def spine_patterns():
    """coach.html's SPINE_PATTERNS, read from the file (never hand-copied here); None if it cannot be found."""
    try:
        text = (ROOT / "coach.html").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"const SPINE_PATTERNS\s*=\s*\[(.*?)\]", text, re.S)
    return re.findall(r"'([a-z-]+)'", m.group(1)) if m else None


def spine_qualities():
    """coach.html's QM_IDS, the Spine's ten qualities, read from the file (never hand-copied here); None if it cannot be found."""
    try:
        text = (ROOT / "coach.html").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"const QM_IDS\s*=\s*\[(.*?)\]", text, re.S)
    return re.findall(r"'([a-z-]+)'", m.group(1)) if m else None


def check_lift_filters(c, e):
    """GAME-10 (Amir, 2026-10-18: accessories are out of The Upgrade and Double Up): `qualities = [...]` and `exclude = [...]`
    narrow the lifts `patterns` lists, so each needs `patterns` on the same entry (and so a best_value lift_gain one, which
    check_patterns() holds `patterns` to). qualities: some of the Spine's ten (coach.html's QM_IDS), a lift counts when its
    Spine entry carries one. exclude: Spine ids that never count, whatever their tags (kebab-case, each once)."""
    for key in ("qualities", "exclude"):
        if key in e and "patterns" not in e:
            c.error(f"{key} narrows the lifts that patterns lists, so it needs patterns on the same entry (GAME-10)")
    if "qualities" in e:
        v = e["qualities"]
        if not (isinstance(v, list) and v and all(is_text(x) for x in v)):
            c.error(f"qualities must be a non-empty list of the Spine's qualities, found {v!r} (GAME-10)")
        else:
            known = spine_qualities()
            if not known:
                c.error("qualities cannot be checked: QM_IDS was not found in coach.html (GAME-10)")
            else:
                for x in v:
                    if x not in known:
                        c.error(f"qualities {x!r} is not one of the Spine's qualities in coach.html's QM_IDS (GAME-10)")
    if "exclude" in e:
        v = e["exclude"]
        if not (isinstance(v, list) and v and all(is_text(x) for x in v)):
            c.error(f"exclude must be a non-empty list of Spine ids, found {v!r} (GAME-10)")
        else:
            seen = set()
            for x in v:
                if not SPINE_ID.fullmatch(x):
                    c.error(f"exclude {x!r} is not a Spine id (lower-case words joined by hyphens, such as 'cable-face-pull') (GAME-10)")
                elif x in seen:
                    c.error(f"exclude lists {x!r} twice (GAME-10)")
                seen.add(x)


def check_patterns(c, e, reads_lift_gain):
    """GAME-10: an optional `patterns = [...]` narrows a best_value lift-gain entry to lifts whose Spine pattern is listed.
    The server reads it only there (career_maxpct_key() is reached from the best_value branches alone), so anywhere else it
    would be silently ignored: refused instead. Its two companions, `qualities` and `exclude`, are held to it first."""
    check_lift_filters(c, e)
    if "patterns" not in e:
        return
    if not reads_lift_gain:
        c.error("patterns is only for an entry that reads the fact lift_gain as its best value (kind or test best_value; "
                "the server reads it nowhere else, GAME-10)")
        return
    v = e["patterns"]
    if not (isinstance(v, list) and v and all(is_text(x) for x in v)):
        c.error(f"patterns must be a non-empty list of Spine patterns, found {v!r} (GAME-10)")
        return
    known = spine_patterns()
    if known is None:
        c.error("patterns cannot be checked: SPINE_PATTERNS was not found in coach.html (GAME-10)")
        return
    for x in v:
        if x not in known:
            c.error(f"patterns {x!r} is not a Spine pattern in coach.html's SPINE_PATTERNS (GAME-10)")


def counts_of(c, b):
    """A badge's counts as a list of fact ids; None when absent or malformed."""
    if "counts" not in b:
        return None
    raw = b["counts"]
    if is_text(raw):
        return [raw]
    if isinstance(raw, list) and raw and all(is_text(x) for x in raw):
        return list(raw)
    c.error("counts must be a fact id or a list of fact ids")
    return None


def check_tiers(c, b, kind, w):
    tiers = b.get("tiers")
    if not isinstance(tiers, list) or not tiers:
        c.error("tiers must be a non-empty list of { at, metal, xp, size } tables")
        return
    prev_at, prev_metal = None, None
    for i, t in enumerate(tiers, 1):
        if not isinstance(t, dict):
            c.error(f"tier {i} must be a table like {{ at = 5, metal = \"bronze\", xp = 100, size = \"win\" }}")
            continue
        tc = c.sub(f"tier {i}: ")
        at = get_number(tc, t, "at")
        if at is not None:
            if prev_at is not None and not at > prev_at:
                tc.error(f"at = {at} does not rise above the tier before it ({prev_at}): tiers must be strictly rising")
            prev_at = at
        metal = get_choice(tc, t, "metal", METALS)
        if metal is not None:
            idx = METALS.index(metal)
            if prev_metal is not None and idx < prev_metal[0]:
                tc.error(f"metal {metal!r} goes down from {prev_metal[1]!r}; metals only go up ({' < '.join(METALS)})")
            prev_metal = (idx, metal)
        get_choice(tc, t, "size", SIZES)
        if kind == "per_habit_best_run":
            get_number(tc, t, "mult", gt=0)
            if "xp" in t:
                tc.error("a per_habit_best_run tier carries mult, not xp")
        else:
            get_number(tc, t, "xp", ge=0)
        check_title_ref(tc, t, w)
        warn_unknown(tc, t, "tier")


def check_run(c, b, kind, counts):
    """Rule 17. A best_run badge says what a run is: plan_weeks (the plan's own weeks held in a row: counts week_held), days
    (days in a row a habit is done: counts habit_done, with a habit) or iso_weeks (calendar weeks in a row holding the fact).
    Other kinds carry no run."""
    if kind != "best_run":
        if "run" in b:
            c.error(f'run is for kind "best_run" only (rule 17), found it on kind {kind!r}')
        return
    run = b.get("run")
    if run not in RUNS:
        c.error(f"a best_run badge needs run = one of {', '.join(RUNS)}, found {run!r} (rule 17)")
    elif run == "days":
        if counts != ["habit_done"]:
            c.error('run "days" needs counts = "habit_done" (rule 17)')
        if not is_text(b.get("habit")):
            c.error('run "days" needs habit: the habit whose days in a row it counts (rule 17)')
    elif run == "plan_weeks" and counts != ["week_held"]:
        c.error('run "plan_weeks" needs counts = "week_held" (rule 17)')


def check_badges(data, w, rep):
    f = "badges.toml"
    badges = entries(data, "badge", f, rep)
    for bid, b in badges.items():
        c = Ctx(rep, f, f"badge.{bid}")
        get_text(c, b, "name")
        kind = get_choice(c, b, "kind", BADGE_KINDS)
        counts = counts_of(c, b)
        if b.get("meaning") == "chosen":
            if counts != ["commendation"]:
                c.error('meaning "chosen" is only for the commendation badge (counts = "commendation")')
        else:
            get_choice(c, b, "meaning", MEANINGS, note=' (or "chosen", for the commendation badge only)')
        get_text(c, b, "caption")
        get_bool(c, b, "free")
        get_choice(c, b, "origin", ORIGINS)
        if kind == "proof":
            codes = b.get("proof_codes")
            if not (isinstance(codes, list) and codes and all(is_text(x) for x in codes)):
                c.error('kind "proof" needs proof_codes: a non-empty list of Proof\'s own codes')
            if "counts" in b:
                c.error('kind "proof" must not have counts (it reads proof_codes)')
        elif kind is not None:
            if "counts" not in b:
                c.error(f'kind "{kind}" needs counts: the fact (or list of facts) it reads')
            elif counts is not None and w.facts is not None:
                for fid in counts:
                    if fid not in w.facts:
                        c.error(f"counts {fid!r} is not a fact in rulebook.toml")
        check_patterns(c, b, kind == "best_value" and isinstance(counts, list) and "lift_gain" in counts)
        check_tiers(c, b, kind, w)
        check_habit_ref(c, b, w)
        check_run(c, b, kind, counts)
        check_gates(c, b, bid, [(set(badges), "a badge in badges.toml")])
        warn_unknown(c, b, "badge")


# ── Rule 5: achievements ──────────────────────────────────────────────────────────────────────────────────────────

def check_goals(c, goals, w):
    if not (isinstance(goals, list) and goals and all(isinstance(g, dict) for g in goals)):
        c.error('test "goals" needs goals = a non-empty list of { kind, need } tables (rule 18)')
        return
    habits = [h for h in (w.weights or []) if h != "custom"]
    for i, g in enumerate(goals, 1):
        gc = c.sub(f"goal {i}: ")
        if not proof_rule_ok(g.get("kind"), GOAL_KINDS, habits):
            gc.error(f"kind {g.get('kind')!r} is not one of {', '.join(GOAL_KINDS)} (<habit> is a habit in [habits.weights])")
        get_number(gc, g, "need", gt=0)
        for key in g:
            if key not in ("kind", "need"):
                gc.warn(f"unknown key {key!r} (a typo? it is ignored)")


def month_day(v):
    """(month, day) of "MM-DD" when it is a real day of a leap year (so 02-29 stands), else None. A window is month-days, every year."""
    m = re.fullmatch(r"(\d{2})-(\d{2})", v) if isinstance(v, str) else None
    if not m:
        return None
    try:
        datetime.date(2024, int(m.group(1)), int(m.group(2)))
    except ValueError:
        return None
    return (int(m.group(1)), int(m.group(2)))


def clock_time(v):
    """(hour, minute) of "HH:MM" on a 24-hour clock, else None."""
    m = re.fullmatch(r"([01]\d|2[0-3]):([0-5]\d)", v) if isinstance(v, str) else None
    return (int(m.group(1)), int(m.group(2))) if m else None


def window_list(windows):
    """[(from, to), ...] of month-days from a `windows` value, or None when it is not a valid list (check_windows says why)."""
    if not (isinstance(windows, list) and windows):
        return None
    out = []
    for win in windows:
        if not (isinstance(win, dict) and set(win) == {"from", "to"}):
            return None
        a, b = month_day(win["from"]), month_day(win["to"])
        if a is None or b is None or a > b:
            return None
        out.append((a, b))
    return out


def check_windows(c, windows):
    """Rule 18, test on_dates: windows = [{ from = "MM-DD", to = "MM-DD" }, ...], inclusive, every year, none running over New Year, none
    overlapping another (a session in two windows would count twice)."""
    if not (isinstance(windows, list) and windows):
        c.error('test "on_dates" needs windows = a non-empty list of { from = "MM-DD", to = "MM-DD" } tables (rule 18)')
        return
    for i, win in enumerate(windows, 1):
        wc = c.sub(f"window {i}: ")
        if not (isinstance(win, dict) and set(win) == {"from", "to"}):
            wc.error('must be a table with exactly from and to, such as { from = "01-12", to = "02-01" }')
            continue
        a, b = month_day(win["from"]), month_day(win["to"])
        for key, v in (("from", a), ("to", b)):
            if v is None:
                wc.error(f'{key} must be a real day written "MM-DD", found {win[key]!r}')
        if a is not None and b is not None and a > b:
            wc.error(f"from {win['from']} is after to {win['to']}: a window cannot run over New Year (split it in two entries)")
    ok = window_list(windows)
    if ok:
        ordered = sorted(ok)
        for (a1, b1), (a2, b2) in zip(ordered, ordered[1:]):
            if a2 <= b1:
                c.error("two windows of one entry overlap")
                break


def check_slam_of(c, of, w):
    """Rule 18, test slam_year: `of` names at least two on_dates achievements (each once); their windows together must not overlap, so
    a session counts for one window only."""
    ents = getattr(w, "ach_entries", {}) or {}
    if not (isinstance(of, list) and len(of) >= 2 and all(is_text(x) for x in of)):
        c.error('test "slam_year" needs of = a list of two or more ids of on_dates achievements (rule 18)')
        return
    if len(set(of)) != len(of):
        c.error("of names one achievement twice (rule 18)")
    wins = []
    for ident in dict.fromkeys(of):
        e = ents.get(ident)
        if e is None:
            c.error(f'of names {ident!r}, which is not an achievement in achievements.toml (rule 18)')
        elif e.get("test") != "on_dates":
            c.error(f'of names {ident!r}, which is not an on_dates achievement (rule 18)')
        else:
            wins.extend(window_list(e.get("windows")) or [])
    ordered = sorted(wins)
    for (a1, b1), (a2, b2) in zip(ordered, ordered[1:]):
        if a2 <= b1:
            c.error("the windows of the achievements in of overlap: a session in both would count for two (rule 18)")
            break


def real_day(v):
    """A "YYYY-MM-DD" that is a real day, as a date; else None."""
    if not (isinstance(v, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", v)):
        return None
    try:
        return datetime.date.fromisoformat(v)
    except ValueError:
        return None


def check_d21(c, a, w):
    """Rule 22 (D21, stage99). `paid_from` is the day an achievement started paying: a win done before it is won at 0 XP. `added_in` is the
    rulebook version that brought the entry. An entry added in the version being checked MUST say paid_from, and not before the version's
    starts_on (the seed would otherwise pay the back-fill). `repeats` is a rulebook fact whose count get_achievements() shows (\"Won 11 times\")."""
    version = w.version if is_int(w.version) else None
    if "added_in" in a:
        n = get_number(c, a, "added_in", ge=1, integer=True)
        if n is not None and version is not None and n > version:
            c.error(f"added_in = {n} is a version that does not exist yet (the rulebook is at version {version}) (rule 22)")
    if "paid_from" in a and real_day(a["paid_from"]) is None:
        c.error(f'paid_from must be a real day, "YYYY-MM-DD" (the day this achievement started to pay), found {a["paid_from"]!r} (rule 22)')
    if "repeats" in a:
        if not is_text(a["repeats"]):
            c.error(f"repeats must be a fact id, found {a['repeats']!r} (rule 22)")
        elif w.facts is not None and a["repeats"] not in w.facts:
            c.error(f"repeats {a['repeats']!r} is not a fact in rulebook.toml (rule 22)")
    if is_int(a.get("added_in")) and version is not None and a["added_in"] == version:
        pf, so = real_day(a.get("paid_from")), real_day(w.starts_on)
        if "paid_from" not in a:
            c.error("paid_from is missing: an achievement added in this version pays only for wins from the day it is seeded (D21, rule 22)")
        elif pf is not None and so is not None and pf < so:
            c.error(f"paid_from {a['paid_from']} is before the rulebook's starts_on {w.starts_on}: the seed's back-fill would pay it (D21, rule 22)")
    # stage174: closes_on, the day an entry stops being won (forward only, D20): a real day, never before the rulebook's starts_on (a close reaches
    # back into nobody's past), on an entry that already exists in an earlier version (a new entry that closes is an entry nobody should add)
    if "closes_on" in a:
        cd, so = real_day(a["closes_on"]), real_day(w.starts_on)
        if cd is None:
            c.error(f'closes_on must be a real day, "YYYY-MM-DD" (the first day it is no longer won), found {a["closes_on"]!r} (rule 22)')
        elif so is not None and cd < so:
            c.error(f"closes_on {a['closes_on']} is before the rulebook's starts_on {w.starts_on}: it would take back a win already open (D20, rule 22)")
        if is_int(a.get("added_in")) and version is not None and a["added_in"] == version:
            c.error("closes_on on an entry added in this version: it would never be won (rule 22)")


def check_test(c, a, w):
    """Rule 18. Every achievement says how the server decides it: test is one of seventeen, and it carries exactly that test's
    keys (the params of another test, or a missing one, is an error)."""
    test = a.get("test")
    if test not in ACHIEVEMENT_TESTS:
        c.error(f"test {test!r} is not one of {', '.join(ACHIEVEMENT_TESTS)} (rule 18)" if "test" in a
                else f"test is missing: one of {', '.join(ACHIEVEMENT_TESTS)} (rule 18)")
        return
    want = TEST_PARAMS[test]
    one_of = TEST_ONE_OF.get(test, set())
    for key in sorted(want - set(a)):
        c.error(f'test "{test}" needs {key} (rule 18)')
    for key in sorted((PARAM_KEYS & set(a)) - want - one_of):
        c.error(f'{key} belongs to another test, not to test "{test}" (rule 18)')
    if one_of and len(one_of & set(a)) != 1:   # stage99: clock takes exactly one of its two times
        c.error(f'test "{test}" needs exactly one of {", ".join(sorted(one_of))} (rule 18)')
    reads = a.get("reads")
    if test == "first" and (reads == "proof" or (w.facts is not None and not (isinstance(reads, str) and reads in w.facts))):
        c.error('test "first" reads a fact from rulebook.toml (reads is the fact whose first one counts) (rule 18)')
    if test == "proof" and reads != "proof":
        c.error('test "proof" needs reads = "proof" (rule 18)')
    if test == "best_value" and reads != "lift_gain":
        c.error('test "best_value" reads the fact lift_gain (rule 18)')
    # stage79: total counts a fact as a badge of kind total counts it (career_measures()' count:<kind>); best_run and month_held walk
    # the training weeks, so they read week_held and nothing else. stage99: total may read a LIST of facts (counted together, as
    # Century counts a finished and an early session); check_achievements() has checked the list itself.
    if test == "total" and not isinstance(reads, list) and (reads == "proof" or (w.facts is not None and not (isinstance(reads, str) and reads in w.facts))):
        c.error('test "total" reads a fact from rulebook.toml (reads is the fact it counts) (rule 18)')
    if test in ("best_run", "month_held") and reads != "week_held":
        c.error(f'test "{test}" reads the fact week_held (rule 18)')
    if test in FACT_TESTS and reads != "session_finished":   # stage99: a finished session (the early kind counts with it)
        c.error(f'test "{test}" reads the fact session_finished (the early finish counts with it) (rule 18)')
    if test in MORE_TESTS:
        check_more_test(c, a, w, test)
    if test == "goals":
        if "goals" in a:
            check_goals(c, a["goals"], w)
    elif test == "proof":
        pass   # proof_measure and proof_need are held to Proof's list by rule 13
    elif test == "runs_together":
        hs = a.get("habits")
        known = [h for h in (w.weights or []) if h != "custom"]
        if "habits" in a and not (isinstance(hs, list) and hs and all(is_text(h) for h in hs)):
            c.error(f"habits must be a non-empty list of habits, found {hs!r} (rule 18)")
        elif isinstance(hs, list):
            for h in hs:
                if w.weights is not None and h not in known:
                    c.error(f"habits names {h!r}, which is not a habit in [habits.weights] (rule 18)")
        if "run" in a:
            get_number(c, a, "run", gt=0, integer=True)
    elif test == "best_value":
        if "at" in a:
            get_number(c, a, "at", gt=0)
    elif test == "patterns_in_cycle":
        g = a.get("groups")
        if "groups" in a and not (isinstance(g, dict) and g and all(
                isinstance(v, list) and v and all(is_text(x) for x in v) for v in g.values())):
            c.error("groups must be a table of non-empty lists of Spine patterns, such as "
                    '{ squat = ["squat"], push = ["push-horizontal", "push-vertical"] } (rule 18)')
    elif test == "cycle_proving":
        if "bests" in a:
            get_number(c, a, "bests", ge=1, integer=True)
        if "retests" in a:
            get_number(c, a, "retests", ge=0, integer=True)
    elif test == "run_regained":
        if "away_weeks" in a:
            get_number(c, a, "away_weeks", ge=1, integer=True)
    elif test == "total":
        if "at" in a:
            get_number(c, a, "at", ge=1, integer=True)   # stage99: at 1 is allowed (Month One, the contract's wording); "first" is the plain way
    elif test == "best_run":
        if "at" in a:
            get_number(c, a, "at", ge=2, integer=True)   # at 1 is test "first"
    elif test == "month_held":
        if "weeks" in a:
            get_number(c, a, "weeks", ge=1, integer=True)
    elif test == "on_dates":
        if "windows" in a:
            check_windows(c, a["windows"])
    elif test == "slam_year":
        if "of" in a:
            check_slam_of(c, a["of"], w)
    elif test == "clock":
        for key in sorted(one_of & set(a)):
            if clock_time(a[key]) is None:
                c.error(f'{key} must be a time of day, "HH:MM" on a 24-hour clock, found {a[key]!r} (rule 18)')
            elif key == "finish_before" and a[key] == "00:00":
                c.error('finish_before = "00:00" leaves no time before it (rule 18)')


def check_more_test(c, a, w, test):
    """Rule 18, stage130. The seven tests career_more_key() reads: each reads a rulebook fact and `at` (a whole number, 1 or more; a run 2 or
    more). sum and month_sum add value.<field> (a word, default mins). kind_first counts the facts whose value.kind is one of `kinds`.
    month_sum and month_days may name a habit instead (reads = "habit_done"): its logged numbers added, or the days it was done."""
    reads = a.get("reads")
    if reads == "proof" or isinstance(reads, list) or (w.facts is not None and not (isinstance(reads, str) and reads in w.facts)):
        c.error(f'test "{test}" reads one fact from rulebook.toml (rule 18)')
    if "at" in a:
        get_number(c, a, "at", ge=2 if test in ("weeks_running", "days_running", "weeks_checked_in", "cycles_running") else 1, integer=True)
    if test == "weeks_checked_in" and reads != "checkin_done":
        c.error('test "weeks_checked_in" reads the fact checkin_done (rule 18)')
    if test == "week_parts" and "each" in a:
        get_number(c, a, "each", gt=0, integer=True)   # Move minutes each part adds (plan; Court Log; walking or the Library)
    if test == "month_all" and reads != "move_week":
        c.error('test "month_all" reads the fact move_week (each plan week of the month, dated its first day) (rule 18)')
    if "field" in a and (test not in ("sum", "month_sum", "week_best") or "habit" in a or not (is_text(a["field"]) and SNAKE_CASE.match(a["field"]))):
        c.error(f'field is a word naming a number in the fact (sum and month_sum, without habit), found {a["field"]!r} (rule 18)')
    if "habit" in a:
        known = list(w.weights or []) + ["custom"]
        if test not in ("month_sum", "month_days"):
            c.error(f'habit belongs to month_sum and month_days, not to test "{test}" (rule 18)')
        elif reads != "habit_done":
            c.error('a month test with a habit reads "habit_done" (rule 18)')
        elif w.weights is not None and a["habit"] not in known:
            c.error(f"habit {a['habit']!r} is not a habit in [habits.weights] (rule 18)")
    elif test in ("month_sum", "month_days") and reads == "habit_done":
        c.error('reads "habit_done" needs habit: the habit whose month it counts (rule 18)')
    if test == "kind_sum" and reads != "activity_done":
        c.error('test "kind_sum" reads the fact activity_done (Court Log, one fact per row) (rule 18)')
    if test == "week_best" and reads not in ("exercise_week",):
        c.error('test "week_best" reads a week fact with a number in it: exercise_week (rule 18)')
    if test in ("kind_first", "kind_sum"):
        k = a.get("kinds")
        if "kinds" in a and not (isinstance(k, list) and k and all(is_text(x) for x in k)):
            c.error(f"kinds must be a non-empty list of activity kinds, found {k!r} (rule 18)")


def check_achievements(data, w, rep):
    f = "achievements.toml"
    achievements = entries(data, "achievement", f, rep)
    w.ach_entries = achievements   # stage99: slam_year names other entries by id
    for aid, a in achievements.items():
        c = Ctx(rep, f, f"achievement.{aid}")
        get_text(c, a, "name")
        get_choice(c, a, "meaning", MEANINGS)
        if "reads" not in a:
            c.error("reads is missing (a fact id, or \"proof\")")
        elif a.get("test") == "total" and isinstance(a["reads"], list):
            # stage99: a list of facts counted together (Century's finished and early session): at least two, each a rulebook fact, each once
            rl = a["reads"]
            if len(rl) < 2 or not all(is_text(x) for x in rl):
                c.error(f"reads must be a fact id, or a list of two or more fact ids, found {rl!r}")
            else:
                if len(set(rl)) != len(rl):
                    c.error("reads names a fact twice")
                for x in rl:
                    if x == "proof" or (w.facts is not None and x not in w.facts):
                        c.error(f"reads {x!r} is not a fact in rulebook.toml")
        elif not is_text(a["reads"]):
            c.error(f"reads must be a fact id or \"proof\", found {a['reads']!r}")
        elif a["reads"] == "proof":
            if not is_text(a.get("proof_code")):
                c.error('reads "proof" needs proof_code: Proof\'s own code for it')
        elif w.facts is not None and a["reads"] not in w.facts:
            c.error(f"reads {a['reads']!r} is not a fact in rulebook.toml (or \"proof\")")
        get_text(c, a, "rule")
        get_number(c, a, "xp", ge=0)
        get_choice(c, a, "size", SIZES)
        get_text(c, a, "caption")
        get_bool(c, a, "free")
        get_choice(c, a, "origin", ORIGINS)
        check_title_ref(c, a, w)
        check_patterns(c, a, a.get("test") == "best_value" and a.get("reads") == "lift_gain")
        check_test(c, a, w)
        check_d21(c, a, w)
        check_gates(c, a, aid, [(set(achievements), "an achievement in achievements.toml"),
                                (w.badge_ids, "a badge in badges.toml")])
        warn_unknown(c, a, "achievement")


# ── Rule 6: titles and skins ──────────────────────────────────────────────────────────────────────────────────────

def check_titles(data, w, rep):
    f = "titles.toml"
    w.title_entries = entries(data, "title", f, rep)
    for tid, t in w.title_entries.items():
        c = Ctx(rep, f, f"title.{tid}")
        get_text(c, t, "name")
        get_choice(c, t, "meaning", TITLE_MEANINGS)
        get_text(c, t, "from")
        get_choice(c, t, "metal", METALS)
        get_choice(c, t, "origin", ORIGINS)
        check_gates(c, t, tid, [(set(w.title_entries), "a title in titles.toml")])
        if "size" in t:
            if t.get("meaning") != "all":
                c.error('size is for the Grand Slam (meaning "all") only: every other title is as big as the award that '
                        "mints it (rule 19)")
            elif t["size"] not in SIZES:
                c.error(f"size {t['size']!r} is not one of {', '.join(SIZES)} (rule 19)")
        warn_unknown(c, t, "title")
    for sid, s in entries(data, "skin", f, rep).items():
        c = Ctx(rep, f, f"skin.{sid}")
        get_text(c, s, "name")
        get_text(c, s, "from")
        get_choice(c, s, "origin", ORIGINS)
        warn_unknown(c, s, "skin")


def check_title_use(w, rep):
    """A title Career Mode creates (origin "new") that nothing awards is dead weight. A template is filled in later, and
    the Grand Slam (meaning "all") is minted by the engine when an athlete holds a title in each meaning, not by an entry."""
    for tid, t in w.title_entries.items():
        if (t.get("origin") == "new" and t.get("template") is not True and t.get("meaning") != "all"
                and tid not in w.title_refs):
            rep.warn("titles.toml", f"title.{tid}", "nothing awards this title: no badge tier, achievement or quest "
                                                    "names it, and it is not a template")


# ── Rule 7: missions ──────────────────────────────────────────────────────────────────────────────────────────────

def check_missions(data, w, rep):
    f = "missions.toml"
    missions = entries(data, "mission", f, rep)
    for mid, m in missions.items():
        c = Ctx(rep, f, f"mission.{mid}")
        get_text(c, m, "name")
        get_choice(c, m, "slot", SLOTS)
        get_choice(c, m, "meaning", MEANINGS)
        get_text(c, m, "asks")
        check_fact_ref(c, m, "counts", w)
        get_choice(c, m, "measure", MEASURES)
        if "target" not in m:
            c.error("target is missing")
        elif m["target"] != "plan_days" and not (is_int(m["target"]) and m["target"] > 0):
            c.error(f'target must be a whole number above 0, or "plan_days", found {m["target"]!r}')
        get_text(c, m, "picked_when")
        get_bool(c, m, "free")
        get_choice(c, m, "origin", ORIGINS)
        if "xp" in m:
            c.error("a mission never has its own xp: it pays share.mission of the work inside it (GAME-7). "
                    "Proof's old figure goes in proof_xp")
        check_habit_ref(c, m, w)
        check_gates(c, m, mid, [(set(missions), "a mission in missions.toml")])
        warn_unknown(c, m, "mission", skip=("xp",))


# ── Rule 8: quests ────────────────────────────────────────────────────────────────────────────────────────────────

def check_quests(data, w, rep):
    f = "quests.toml"
    for qid, q in entries(data, "quest", f, rep).items():
        c = Ctx(rep, f, f"quest.{qid}")
        get_text(c, q, "name")
        get_choice(c, q, "meaning", MEANINGS)
        get_number(c, q, "weeks", ge=2, le=12, integer=True)
        doors = q.get("doors")
        if not (isinstance(doors, list) and doors and all(isinstance(d, str) and d in DOORS for d in doors)):
            c.error(f"doors must be a non-empty list drawn from {', '.join(DOORS)}, found {doors!r}")
        get_bool(c, q, "free")
        get_choice(c, q, "size", SIZES)
        get_text(c, q, "caption")
        get_text(c, q, "reward_badge")
        get_choice(c, q, "origin", ORIGINS)
        check_title_ref(c, q, w)
        steps = q.get("steps")
        if not isinstance(steps, list) or not 2 <= len(steps) <= 5:
            if isinstance(steps, list):
                given = f"{len(steps)} step{'s' if len(steps) != 1 else ''} given"
            else:
                given = f"steps is {steps!r}"
            c.error(f"a quest needs 2 to 5 steps: {given}")
        for i, s in enumerate(steps if isinstance(steps, list) else [], 1):
            sc = c.sub(f"step {i}: ")
            if not isinstance(s, dict):
                sc.error("must be a table like { name = \"...\", closes_on = \"coach_tick\" }")
                continue
            get_text(sc, s, "name")
            if get_choice(sc, s, "closes_on", CLOSERS) == "fact":
                check_fact_ref(sc, s, "counts", w)
                get_number(sc, s, "target", gt=0, integer=True)
            check_habit_ref(sc, s, w)
            warn_unknown(sc, s, "step")
        warn_unknown(c, q, "quest")


# ── Rule 9: recognition ───────────────────────────────────────────────────────────────────────────────────────────

def check_recognition(rec, w, rep):
    f = "recognition.toml"
    if rec.get("sizes") != SIZES:
        rep.error(f, "sizes", f"must be exactly {SIZES}, found {rec.get('sizes')!r}")
    size_tables = rec.get("size") if isinstance(rec.get("size"), dict) else {}
    for s in SIZES:
        c = Ctx(rep, f, f"size.{s}")
        body = size_tables.get(s)
        if not isinstance(body, dict):
            c.error(f"the [size.{s}] table is missing")
            continue
        for who in SIZE_AUDIENCES:
            get_text(c, body, who)

    c = Ctx(rep, f, "moments")
    moments = rec.get("moments")
    if isinstance(moments, dict):
        get_number(c, moments, "per_open", ge=1, integer=True)
        get_number(c, moments, "keep_days", ge=1, integer=True)
        get_number(c, moments, "max", ge=1, integer=True)
        fs = moments.get("full_screen")
        if not (isinstance(fs, list) and fs and all(isinstance(x, str) and x in SIZES for x in fs)):
            c.error(f"full_screen must be a non-empty list drawn from {', '.join(SIZES)}, found {fs!r} (rule 19)")
        for key in moments:
            if key not in MOMENT_KEYS:
                c.warn(f"unknown key {key!r} (a typo? it is ignored)")
    else:
        c.error("the [moments] table is missing (per_open, keep_days, max, full_screen) (rule 19)")
    c = Ctx(rep, f, "courtside")
    courtside = rec.get("courtside")
    if isinstance(courtside, dict):
        get_number(c, courtside, "max_rows_per_week", ge=1, integer=True)
    else:
        c.error("the [courtside] table is missing")
    c = Ctx(rep, f, "bell")
    bell = rec.get("bell")
    if isinstance(bell, dict):
        get_number(c, bell, "keep_days", ge=1, integer=True)
    else:
        c.error("the [bell] table is missing")

    tools = rec.get("tool") if isinstance(rec.get("tool"), dict) else {}
    for name in TOOLS:
        c = Ctx(rep, f, f"tool.{name}")
        body = tools.get(name)
        if not isinstance(body, dict):
            c.error(f"the [tool.{name}] table is missing")
        elif name == "amirs_pick":
            # Amir's Pick is one of the month's honours since round 5 (Courtside, stage75) and gives no title: titles left with the cut
            # (stage78). A title it still names must exist.
            check_title_ref(c, body, w)

    for mid, m in entries(rec, "message", f, rep).items():
        c = Ctx(rep, f, f"message.{mid}")
        get_text(c, m, "en")
        if "fa" not in m:
            c.error("fa is missing (it may be empty: the Farsi is Amir's to write)")
        elif not isinstance(m["fa"], str):
            c.error(f"fa must be text, found {m['fa']!r}")
        warn_unknown(c, m, "message")


# ── Rule 11: coverage ─────────────────────────────────────────────────────────────────────────────────────────────

def check_coverage(data, w, rep):
    # Missions are actions for one week, and none asks for progress on purpose: a personal best can't be ordered for a
    # week without pushing past the RPE the plan sets (CAREER_MODE.md → Weekly missions). Progress lives in badges,
    # achievements and quests, so the missions shelf is only asked to cover the other three meanings.
    # Titles left with the cut (stage78, round 5: "Just remove names and titles and badges"): an empty titles.toml asks for no coverage.
    shelves = [("badges", "badge", MEANINGS), ("achievements", "achievement", MEANINGS), ("titles", "title", MEANINGS),
               ("missions", "mission", [m for m in MEANINGS if m != "progress"])]
    for stem, key, wanted in shelves:
        if data[stem] is None:
            continue
        section = data[stem].get(key)
        if key == "title" and not section:
            continue
        have = {e["meaning"] for e in (section.values() if isinstance(section, dict) else [])
                if isinstance(e, dict) and not retires(e) and isinstance(e.get("meaning"), str)}
        for meaning in wanted:
            if meaning not in have:
                rep.warn(f"{stem}.toml", "coverage", f"no {key} has the meaning {meaning!r}")
    if data["missions"] is None:
        return
    section = data["missions"].get("mission")
    missions = ([m for m in section.values() if isinstance(m, dict) and not retires(m)]
                if isinstance(section, dict) else [])
    for slot in SLOTS:
        if not any(m.get("slot") == slot for m in missions):
            rep.warn("missions.toml", "coverage", f"no mission in the {slot!r} slot")
    for habit in (w.weights or []):
        if habit in ("strength", "custom"):
            continue
        if not any(m.get("slot") == "recovery" and m.get("habit") == habit for m in missions):
            rep.warn("missions.toml", "coverage", f"no recovery mission for the habit {habit!r}")


# ── Rule 13: the fields that carry Proof's counting ───────────────────────────────────────────────────────────────

def proof_rule_ok(value, allowed, habits):
    """`value` is one of `allowed`, where "x:<habit>" stands for x: followed by a habit id (never custom)."""
    if not isinstance(value, str):
        return False
    for a in allowed:
        if a.endswith(":<habit>"):
            head = a[: -len("<habit>")]
            if value.startswith(head) and value[len(head):] in habits:
                return True
        elif value == a:
            return True
    return False


def check_proof_fields(data, w, rep):
    habits = [h for h in (w.weights or []) if h != "custom"]
    for stem, key in (("badges", "badge"), ("achievements", "achievement"), ("missions", "mission")):
        if data[stem] is None:
            continue
        section = data[stem].get(key)
        for ident, e in (section.items() if isinstance(section, dict) else []):
            if not isinstance(e, dict):
                continue
            c = Ctx(rep, f"{stem}.toml", f"{key}.{ident}")
            if "proof_measure" in e:
                if not proof_rule_ok(e["proof_measure"], PROOF_MEASURES, habits):
                    c.error(f"proof_measure {e['proof_measure']!r} is not one of {', '.join(PROOF_MEASURES)} "
                            f"(<habit> is a habit in [habits.weights])")
                if key == "badge":
                    codes, tiers = e.get("proof_codes"), e.get("tiers")
                    if isinstance(codes, list) and isinstance(tiers, list) and len(codes) != len(tiers):
                        c.error(f"proof_codes has {len(codes)} code(s) for {len(tiers)} tier(s): one Proof code per "
                                f"tier, in order")
                if key == "achievement":
                    get_number(c, e, "proof_need", gt=0, integer=True)
                    if not is_text(e.get("proof_code")):
                        c.error("proof_measure needs proof_code: the code Proof pays it under")
            if "proof_kind" in e:
                if not proof_rule_ok(e["proof_kind"], PROOF_KINDS, habits):
                    c.error(f"proof_kind {e['proof_kind']!r} is not one of {', '.join(PROOF_KINDS)} "
                            f"(<habit> is a habit in [habits.weights])")
                get_number(c, e, "proof_need", gt=0)
                get_number(c, e, "proof_xp", gt=0, integer=True)
                if not is_text(e.get("proof_id")):
                    c.error("proof_kind needs proof_id: the id of Proof's quest")


# ── Rule 14: until the catalogue switch, every habit number equals Proof's ────────────────────────────────────────

def proof_numbers(data):
    """What the catalogue says Proof pays, in the shape of Proof's xp_rules row. Only numbers and codes are read: an
    origin = "proof" entry may also carry retire_at, starts_at and superseded_by (they say when it stops, not what it
    pays), and a retiring entry is still compared, because it is earned exactly as Proof earns it until the catalogue
    switch."""
    rb = data["rulebook"] or {}
    habits = rb.get("habits") if isinstance(rb.get("habits"), dict) else {}
    weights = habits.get("weights") if isinstance(habits.get("weights"), dict) else {}
    fact = rb.get("fact") if isinstance(rb.get("fact"), dict) else {}
    comeback = fact.get("comeback") if isinstance(fact.get("comeback"), dict) else {}
    out = {
        "completionBonus": habits.get("completion_bonus"), "customXp": weights.get("custom"),
        "maxCustom": habits.get("max_custom"), "streakQualifyPct": habits.get("qualify_pct"),
        "gateV2": habits.get("one_miss_door"), "lapseDays": habits.get("lapse_days"),
        "comebackStick": habits.get("comeback_stick"), "comebackXp": comeback.get("xp"),
        "weights": {k: v for k, v in weights.items() if k != "custom"},
        "targets": habits.get("targets") if isinstance(habits.get("targets"), dict) else {},
        "unearnable": sorted(x for x in (habits.get("locked") or []) if isinstance(x, str)),
        "tiers": [], "milestones": [], "quests": [],
    }
    section = (data["badges"] or {}).get("badge")
    for b in (section.values() if isinstance(section, dict) else []):
        if not isinstance(b, dict) or b.get("origin") != "proof":
            continue
        tiers = [t for t in (b.get("tiers") or []) if isinstance(t, dict)] if isinstance(b.get("tiers"), list) else []
        if b.get("kind") == "per_habit_best_run":
            out["tiers"] = [{"days": t.get("at"), "mult": t.get("mult")} for t in tiers]
        elif "proof_measure" in b and isinstance(b.get("proof_codes"), list):
            for code, t in zip(b["proof_codes"], tiers):
                out["milestones"].append((code, t.get("at"), t.get("xp"), b.get("proof_measure")))
    section = (data["achievements"] or {}).get("achievement")
    for a in (section.values() if isinstance(section, dict) else []):
        if isinstance(a, dict) and a.get("origin") == "proof" and "proof_measure" in a:
            out["milestones"].append((a.get("proof_code"), a.get("proof_need"), a.get("xp"), a.get("proof_measure")))
    section = (data["missions"] or {}).get("mission")
    for m in (section.values() if isinstance(section, dict) else []):
        if isinstance(m, dict) and m.get("origin") == "proof" and "proof_kind" in m:
            out["quests"].append((m.get("proof_id"), m.get("proof_kind"), m.get("proof_need"), m.get("proof_xp")))
    return out


def same_number(a, b):
    return is_num(a) and is_num(b) and math.isclose(a, b, rel_tol=0, abs_tol=1e-9)


def _row(code, need, xp, how):
    """A milestone or quest as a comparable tuple: numbers as floats, so 1 and 1.0 are the same."""
    num = lambda v: float(v) if is_num(v) else repr(v)  # noqa: E731
    return (str(code), num(need), num(xp), str(how))


def check_proof_parity(data, rep, snapshot=None):
    rb = data["rulebook"]
    if not catalogue_off(rb):
        return
    f = "rulebook.toml"
    snapshot = pathlib.Path(snapshot or PROOF_SNAPSHOT)
    try:
        proof = json.loads(snapshot.read_text(encoding="utf-8"))["rules"]
        if not isinstance(proof, dict):
            raise ValueError("its rules are not an object")
    except Exception as exc:  # noqa: BLE001 - any failure to read means the check could not run
        rep.warn(f, "shadow", f"could not read Proof's rules from {snapshot} ({exc}): the parity check did not run")
        return
    mine = proof_numbers(data)
    where = {"completionBonus": "[habits] completion_bonus", "customXp": "[habits.weights] custom",
             "maxCustom": "[habits] max_custom", "streakQualifyPct": "[habits] qualify_pct",
             "gateV2": "[habits] one_miss_door", "lapseDays": "[habits] lapse_days",
             "comebackStick": "[habits] comeback_stick", "comebackXp": "[fact.comeback] xp"}
    for key, label in where.items():
        a, b = mine[key], proof.get(key)
        ok = (a is b) if isinstance(a, bool) or isinstance(b, bool) else same_number(a, b)
        if not ok:
            rep.error(f, "shadow", f"{label} is {a!r} but Proof's {key} is {b!r}: until the catalogue switch they must be equal")
    for key, label in (("weights", "[habits.weights]"), ("targets", "[habits.targets]")):
        a = mine[key]
        b = proof.get(key) if isinstance(proof.get(key), dict) else {}
        for h in sorted(set(a) | set(b)):
            if not same_number(a.get(h), b.get(h)):
                rep.error(f, "shadow", f"{label} {h} is {a.get(h)!r} but Proof's is {b.get(h)!r}: until the catalogue "
                                       f"switch they must be equal")
    theirs = sorted(x for x in (proof.get("unearnable") or []) if isinstance(x, str))
    if mine["unearnable"] != theirs:
        rep.error(f, "shadow", f"[habits] locked is {mine['unearnable']!r} but Proof's unearnable is {theirs!r}: until "
                               f"the catalogue switch they must be equal")
    ptiers = [{"days": t.get("days"), "mult": t.get("mult")} for t in (proof.get("tiers") or []) if isinstance(t, dict)]
    if len(mine["tiers"]) != len(ptiers) or not all(
            same_number(x["days"], y["days"]) and same_number(x["mult"], y["mult"])
            for x, y in zip(mine["tiers"], ptiers)):
        rep.error("badges.toml", "badge.habit_tiers", f"the tiers {mine['tiers']!r} are not Proof's {ptiers!r}")
    pm = {_row(m.get("code"), m.get("need"), m.get("xp"), m.get("measure"))
          for m in (proof.get("milestones") or []) if isinstance(m, dict)}
    mm = {_row(*m) for m in mine["milestones"]}
    for row in sorted(pm - mm):
        rep.error("badges.toml", "proof milestones", f"Proof pays the milestone {row[0]} (need {row[1]:g}, {row[2]:g} "
                                                     f"XP, {row[3]}) and no proof badge tier or achievement matches it")
    for row in sorted(mm - pm):
        rep.error("badges.toml", "proof milestones", f"{row[0]} (need {row[1]}, {row[2]} XP, {row[3]}) is not a "
                                                     f"milestone Proof pays: code, need, xp and measure must all match")
    pq = {_row(q.get("id"), q.get("need"), q.get("xp"), q.get("kind"))
          for q in (proof.get("quests") or []) if isinstance(q, dict)}
    mq = {_row(q[0], q[2], q[3], q[1]) for q in mine["quests"]}
    for row in sorted(pq - mq):
        rep.error("missions.toml", "proof quests", f"Proof's quest {row[0]} ({row[3]}, need {row[1]:g}, {row[2]:g} XP) "
                                                   f"has no mission with that proof_id, proof_kind, proof_need and "
                                                   f"proof_xp")
    for row in sorted(mq - pq):
        rep.error("missions.toml", "proof quests", f"{row[0]} ({row[3]}, need {row[1]}, {row[2]} XP) is not a quest "
                                                   f"Proof has: proof_id, proof_kind, proof_need and proof_xp must "
                                                   f"all match")


# ── Rule 20: the gates agree ──────────────────────────────────────────────────────────────────────────────────────────

def check_gate_agreement(data, rep):
    """Rule 20 (warnings). Every starts_at entry is named in some retired entry's superseded_by (it takes its place), or is a
    new entry with no Proof twin (NO_TWIN_OK). A superseding pair shares a meaning (SAME_MEANING_EXCEPTIONS lists the one
    that does not). history_twin_counts sits only on a starts_at entry whose counts include the kind it names."""
    shelves = [("badges.toml", "badge", (data["badges"] or {}).get("badge")),
               ("achievements.toml", "achievement", (data["achievements"] or {}).get("achievement")),
               ("titles.toml", "title", (data["titles"] or {}).get("title")),
               ("missions.toml", "mission", (data["missions"] or {}).get("mission"))]
    shelves = [(f, k, s) for f, k, s in shelves if isinstance(s, dict)]
    meaning_of = {}
    named = set()
    for f, k, s in shelves:
        for ident, e in s.items():
            if isinstance(e, dict):
                meaning_of.setdefault(ident, e.get("meaning"))
    for f, k, s in shelves:
        for ident, e in s.items():
            if not isinstance(e, dict) or "retire_at" not in e:
                continue
            raw = e.get("superseded_by")
            for name in ([raw] if is_text(raw) else raw if isinstance(raw, list) else []):
                if not is_text(name):
                    continue
                named.add(name)
                if ((ident, name) not in SAME_MEANING_EXCEPTIONS and name in meaning_of
                        and meaning_of[name] != e.get("meaning") and is_text(e.get("meaning"))):
                    rep.warn(f, f"{k}.{ident}", f"{ident} ({e.get('meaning')}) is superseded by {name} "
                                                f"({meaning_of[name]}): a pair shares a meaning (rule 20)")
    for f, k, s in shelves:
        for ident, e in s.items():
            if not isinstance(e, dict):
                continue
            if "starts_at" in e and ident not in named and ident not in NO_TWIN_OK:
                rep.warn(f, f"{k}.{ident}", "starts_at at the catalogue switch, but no retired entry names it in "
                                           "superseded_by: name it there, or it is new with no Proof twin (rule 20)")
            if "history_twin_counts" in e:
                twin = e["history_twin_counts"]
                counts = e.get("counts")
                counts = [counts] if is_text(counts) else counts if isinstance(counts, list) else []
                if "starts_at" not in e:
                    rep.warn(f, f"{k}.{ident}", "history_twin_counts is for a starts_at entry only (rule 20)")
                elif not is_text(twin) or twin not in counts:
                    rep.warn(f, f"{k}.{ident}", f"history_twin_counts {twin!r} must be a fact its counts include "
                                               f"({', '.join(counts) or 'no counts'}) (rule 20)")


# ── Rule 21: tiers are append-only ────────────────────────────────────────────────────────────────────────────────────

def tier_metals(badge):
    tiers = badge.get("tiers") if isinstance(badge, dict) else None
    return [t.get("metal") for t in tiers if isinstance(t, dict)] if isinstance(tiers, list) else []


def check_tier_lock(folder, data, rep):
    """Rule 21. career/tiers.lock.json is {badge id: [metal of tier 1, tier 2, ...]}. An award's id holds its tier's place in
    the list (badge:<item>:<tier>), so once the lock exists a tier is never inserted, reordered or removed, and an id is never
    removed. at and xp may change. No lock: nothing to hold (the lock is written by career_seed.py --write-lock).
    The one way an id leaves: a cut on Amir's word (stage78, round 5, L5) moves it from the lock to its "_removed" list, and an id there never
    comes back to badges.toml (its awards became nameless XP facts on the server; a new badge takes a new id)."""
    path = pathlib.Path(folder) / LOCK_FILE
    if not path.exists():
        return
    f = LOCK_FILE
    try:
        lock = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        rep.error(f, None, f"cannot be read: {exc}")
        return
    if not (isinstance(lock, dict) and all(isinstance(v, list) and all(isinstance(m, str) for m in v)
                                          for v in lock.values())):
        rep.error(f, None, 'must be an object of lists of metals, such as {"held_weeks": ["bronze", "silver"]}')
        return
    if data["badges"] is None:
        return
    badges = data["badges"].get("badge")
    badges = badges if isinstance(badges, dict) else {}
    why = "a tier's place is its award's id: insert a tier at the end, never in the middle"
    removed = lock.get(LOCK_REMOVED, [])
    for ident in removed:
        if ident in badges:
            rep.error(f, f"badge.{ident}", "was taken off the server by the cut (stage78) and never comes back: give a new badge a new id (rule 21)")
        if ident in lock and ident != LOCK_REMOVED:
            rep.error(f, f"badge.{ident}", "is both in the lock and in its \"_removed\" list: it is one or the other (rule 21)")
    for ident, metals in lock.items():
        if ident == LOCK_REMOVED:
            continue
        c = Ctx(rep, f, f"badge.{ident}")
        if ident not in badges:
            c.error(f"is in the lock but not in badges.toml: an id is never removed ({why})")
            continue
        now = tier_metals(badges[ident])
        if len(now) < len(metals):
            c.error(f"has {len(now)} tier(s), the lock holds {len(metals)}: a tier is never removed ({why})")
            continue
        for i, (a, b) in enumerate(zip(metals, now), 1):
            if a != b:
                c.error(f"tier {i} is {b!r} but the lock holds {a!r}: {why}")
                break
    for ident in badges:
        if ident not in lock and ident not in removed:
            rep.warn(f, f"badge.{ident}", "is not in the tiers lock yet: run python scripts/career_seed.py --write-lock "
                                         "(rule 21)")


# ── Rule 22: coach.html's Courtside lines are recognition.toml's ─────────────────────────────────────────────────────

def courtside_lines():
    """coach.html's COURT_LINES (stage75: the WhatsApp lines Courtside drafts), read from the file; None when the page has none."""
    try:
        text = (ROOT / "coach.html").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"const COURT_LINES\s*=\s*\{(.*?)\n\};", text, re.S)
    if not m:
        return None
    out = {}
    for line in m.group(1).splitlines():
        t = re.match(r"""^\s*(\w+):\s*(['"])(.*)\2,?\s*$""", line)
        if t:
            out[t.group(1)] = t.group(3).replace("\\'", "'").replace('\\"', '"')
    return out


def check_courtside_lines(rec, rep):
    """Rule 22. Every line coach.html's Courtside drafts (COURT_LINES) is the en of the [message.<same id>] in recognition.toml, word for
    word: Amir changes a line in the file, and the page must say the same. A page without COURT_LINES (an older commit) is not checked."""
    lines = courtside_lines()
    if lines is None:
        return
    f = "recognition.toml"
    msgs = rec.get("message") if isinstance(rec.get("message"), dict) else {}
    for mid, en in lines.items():
        m = msgs.get(mid)
        if not isinstance(m, dict):
            rep.error(f, f"message.{mid}", "coach.html's COURT_LINES uses this message, but recognition.toml has no [message." + mid + "] (rule 22)")
        elif m.get("en") != en:
            rep.error(f, f"message.{mid}", f"coach.html's COURT_LINES says {en!r}, the file says {m.get('en')!r}: change both (rule 22)")


# ── Rule 23: program.html's four marks are badges.toml's tiers ──────────────────────────────────────────────────────

def program_marks():
    """program.html's careerMarks() (Career Mode round 5: the four numbers' marks the light screens show), read from the file:
    {badge id: (number key, [at, ...])}; None when the page has none."""
    try:
        text = (ROOT / "program.html").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(r"function careerMarks\(\)\s*\{\s*return\s*\{(.*?)\};", text, re.S)
    if not m:
        return None
    out = {}
    for t in re.finditer(r"(\w+):\s*\{\s*key:\s*'(\w+)',\s*at:\s*\[([\d,\s]*)\]\s*\}", m.group(1)):
        out[t.group(1)] = (t.group(2), [int(x) for x in t.group(3).replace(" ", "").split(",") if x])
    return out


def check_program_marks(badges, rep):
    """Rule 23. Each mark program.html's careerMarks() lists is a badge in badges.toml, and its marks are that badge's tiers (`at`), in order:
    the app's Your numbers card, its moments and its finish-card lines name those numbers, so a tier changed in the file only would show a mark
    the server never gives. A page without careerMarks() (an older commit) is not checked."""
    marks = program_marks()
    if marks is None:
        return
    f = "badges.toml"
    bs = badges.get("badge") if isinstance(badges.get("badge"), dict) else {}
    if not any(ident in bs for ident in marks):
        return   # a catalogue with none of the four (a test's small one): nothing to compare
    for ident, (_key, ats) in marks.items():
        b = bs.get(ident)
        if not isinstance(b, dict):
            rep.error(f, f"badge.{ident}", "program.html's careerMarks() names this badge, but badges.toml has no [badge." + ident + "] (rule 23)")
            continue
        tiers = [t.get("at") for t in (b.get("tiers") or []) if isinstance(t, dict)]
        if len(tiers) > len(ats) and tiers[:len(ats)] == ats:
            # a tier appended (tiers are append-only): the app simply does not name the new mark yet
            rep.warn(f, f"badge.{ident}", f"has marks program.html's careerMarks() does not list yet: {tiers[len(ats):]}; add them there (rule 23)")
        elif tiers != ats:
            rep.error(f, f"badge.{ident}", f"program.html's careerMarks() says the marks are {ats}, the file's tiers are {tiers}: change both (rule 23)")


# ── The run, and the summary ──────────────────────────────────────────────────────────────────────────────────────

def check_folder(folder):
    rep = Report()
    data = load_all(folder, rep)
    w = World(data)
    if data["rulebook"] is not None:
        check_rulebook(data["rulebook"], rep)
    if data["titles"] is not None:
        check_titles(data["titles"], w, rep)
    if data["badges"] is not None:
        check_badges(data["badges"], w, rep)
    if data["achievements"] is not None:
        check_achievements(data["achievements"], w, rep)
    if data["missions"] is not None:
        check_missions(data["missions"], w, rep)
    if data["quests"] is not None:
        check_quests(data["quests"], w, rep)
    if data["recognition"] is not None:
        check_recognition(data["recognition"], w, rep)
        check_courtside_lines(data["recognition"], rep)
    if data["titles"] is not None:
        check_title_use(w, rep)
    check_coverage(data, w, rep)
    check_proof_fields(data, w, rep)
    check_gate_agreement(data, rep)
    check_tier_lock(folder, data, rep)
    if data["badges"] is not None:
        check_program_marks(data["badges"], rep)
    if all(data[stem] is not None for stem in ("rulebook", "badges", "achievements", "missions")):
        check_proof_parity(data, rep)
    return rep, data


def count_of(data, stem, key):
    section = data[stem].get(key) if data[stem] is not None else None
    return len(section) if isinstance(section, dict) else 0


def print_summary(folder, data):
    print(f"Career Mode catalogue: {folder}\n")
    print("Entries per file")
    rows = [("rulebook.toml", [("facts", "rulebook", "fact")]),
            ("badges.toml", [("badges", "badges", "badge")]),
            ("achievements.toml", [("achievements", "achievements", "achievement")]),
            ("titles.toml", [("titles", "titles", "title"), ("skins", "titles", "skin")]),
            ("missions.toml", [("missions", "missions", "mission")]),
            ("quests.toml", [("quests", "quests", "quest")]),
            ("recognition.toml", [("messages", "recognition", "message")])]
    for fname, parts in rows:
        stem = fname[:-5]
        if data[stem] is None:
            print(f"  {fname:<18} not read")
        else:
            print(f"  {fname:<18} " + ", ".join(f"{count_of(data, s, k)} {label}" for label, s, k in parts))

    columns = [("badges", "badge"), ("achievements", "achievement"), ("titles", "title"), ("missions", "mission"),
               ("quests", "quest")]
    table = {m: [0] * len(columns) for m in MEANINGS}
    other = [0] * len(columns)
    for col, (stem, key) in enumerate(columns):
        section = data[stem].get(key) if data[stem] is not None else None
        for e in (section.values() if isinstance(section, dict) else []):
            meaning = e.get("meaning") if isinstance(e, dict) else None
            (table[meaning] if isinstance(meaning, str) and meaning in table else other)[col] += 1
    print("\nBy meaning")
    print(f"  {'':<13}" + "".join(f"{stem:>14}" for stem, _ in columns))
    for m in MEANINGS:
        print(f"  {m:<13}" + "".join(f"{n:>14}" for n in table[m]))
    print(f"  {'other':<13}" + "".join(f"{n:>14}" for n in other) + "   (chosen, season, level, all)")


def print_problems(rep):
    for level, label in (("ERROR", "Errors"), ("WARN", "Warnings")):
        items = rep.of(level)
        print(f"\n{label} ({len(items)})")
        for _, file, ident, msg in items:
            print(f"  {level:<5} {file}" + (f" [{ident}]" if ident else "") + f"  {msg}")
        if not items:
            print("  none")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Check Career Mode's catalogue (career/*.toml).")
    ap.add_argument("folder", nargs="?", default=str(DEFAULT_FOLDER), help="the folder to check (default: career/)")
    args = ap.parse_args(argv)
    folder = pathlib.Path(args.folder)
    if not folder.is_dir():
        print(f"{folder} is not a folder", file=sys.stderr)
        return 2
    rep, data = check_folder(folder)
    print_summary(folder, data)
    print_problems(rep)
    errors, warnings = len(rep.of("ERROR")), len(rep.of("WARN"))
    print(f"\n{'FAIL' if errors else 'OK'}: {errors} error{'s' if errors != 1 else ''}, "
          f"{warnings} warning{'s' if warnings != 1 else ''}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
