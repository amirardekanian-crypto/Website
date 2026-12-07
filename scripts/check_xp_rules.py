#!/usr/bin/env python3
"""The XP rules, scored twice: habits-core.js's constants against the leaderboard's row.

Why this exists (2026-09-26, the pipeline audit): the board scores on the server from
public.xp_rules (id 1) and each phone scores a day from the habit engine's constants. When the two
drift, the board and the athlete's own screen disagree and nothing errors. Until 2026-12-01 the phone
side was AA Proof (habits.html); AA Proof was deleted that day (Amir: "remove everything related to
proof") and the phone side is now assets/js/habits-core.js, the one copy program.html reads.

The server row cannot be read from a commit hook, so a copy of it is committed as
supabase/xp_rules_snapshot.json, and this script holds habits-core.js to that copy, key by key:
base, growth, completionBonus, customXp, weights, streakQualifyPct (XP_RULES), targets and
unearnable (HABITS), gateV2 (the two-door rule in dayQualifies()) and maxCustom. The row's other
keys (lapseDays, comebackXp, comebackStick, tiers, milestones, quests, passTrack) were AA Proof's
game layer: they have no phone copy any more, so the server is their only copy and there is no twin
to hold. questRuns is server-only and not in the snapshot.

  FAIL  a number or id that scores differently

Refreshing the snapshot (--live): after changing the row, or when the check says the row may be
newer than the snapshot, read it with the Supabase MCP (read only):

    select rules - 'questRuns' as rules, updated_at from public.xp_rules where id = 1;

save the JSON result to a file and run
    python scripts/check_xp_rules.py --live <that file>
which rewrites supabase/xp_rules_snapshot.json from it and then runs the check. Commit the two
together. Never edit the snapshot by hand to make this pass: it is a copy of the server, and a
hand edit hides exactly the drift it is here to catch.

Needs node (the engine is JavaScript; node evaluates it). Standard library only.
Runs from .githooks/pre-commit when habits-core.js or the snapshot is staged.

  python scripts/check_xp_rules.py            # exit 1 on any FAIL
"""
import json, os, re, subprocess, sys, datetime

for _s in (sys.stdout, sys.stderr):
    _s.reconfigure(encoding='utf-8')

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORE = os.path.join(REPO, 'assets', 'js', 'habits-core.js')
SNAP = os.path.join(REPO, 'supabase', 'xp_rules_snapshot.json')
# AA Proof's game layer: on the row, no phone copy since 2026-12-01, so nothing to compare.
SERVER_ONLY = {'lapseDays', 'comebackXp', 'comebackStick', 'tiers', 'milestones', 'quests', 'passTrack'}
KNOWN = {'base', 'growth', 'completionBonus', 'customXp', 'weights', 'targets', 'streakQualifyPct', 'unearnable',
         'gateV2', 'maxCustom'}

fails, notes = [], []
def fail(m): fails.append(m)
def note(m): notes.append(m)

def app_values():
    src = open(CORE, encoding='utf-8').read().replace('\r\n', '\n')
    js = ("globalThis.window = undefined;\n" + src +
          "\nconst H = globalThis.AAHabits; process.stdout.write(JSON.stringify("
          "{XP_RULES: H.XP_RULES, HABITS: H.HABITS, MAX_CUSTOM: H.MAX_CUSTOM, PERFECT_FROM: H.PERFECT_SKIPS_SESSION_FROM}));")
    try:
        r = subprocess.run(['node', '-e', js], capture_output=True, text=True, encoding='utf-8', cwd=REPO, timeout=60)
    except FileNotFoundError:
        print('check_xp_rules: node was not found, and the habit engine is JavaScript. Install node.')
        sys.exit(1)
    if r.returncode != 0:
        print('check_xp_rules: node could not evaluate assets/js/habits-core.js:\n' + r.stderr[:800])
        sys.exit(1)
    v = json.loads(r.stdout)
    m = re.search(r'function dayQualifies\([^)]*\)\s*\{([\s\S]*?)\n  \}', src)
    v['_gateV2'] = bool(m and re.search(r'missing\s*<=\s*1', m.group(1)))
    return v

def same(a, b):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool): return float(a) == float(b)
    return a == b

def check(rules, app):
    X = app['XP_RULES']
    for k in sorted(set(rules) - KNOWN - SERVER_ONLY): fail(f"the row has a key '{k}' this check does not know: add its habits-core.js mirror here")
    for k in sorted(KNOWN - set(rules)): fail(f"the row has no '{k}': the server falls back to a default the app may not share")
    for k in ('base', 'growth', 'completionBonus', 'customXp', 'streakQualifyPct'):
        if k in rules and not same(rules[k], X.get(k)): fail(f"{k}: {rules[k]!r} on the server, XP_RULES.{k} = {X.get(k)!r}")
    if 'weights' in rules:
        w = X.get('weights') or {}
        for h in sorted(set(rules['weights']) | set(w)):
            if not same(rules['weights'].get(h), w.get(h)): fail(f"weights.{h}: {rules['weights'].get(h)!r} on the server, {w.get(h)!r} in XP_RULES.weights")
    habits = app['HABITS']
    targets = {h['id']: h.get('target') for h in habits}
    if 'targets' in rules:
        for h in sorted(set(rules['targets']) | set(targets)):
            if not same(rules['targets'].get(h), targets.get(h)): fail(f"targets.{h}: {rules['targets'].get(h)!r} on the server, HABITS target {targets.get(h)!r}")
    locked = sorted(h['id'] for h in habits if h.get('locked'))
    if 'unearnable' in rules and sorted(rules['unearnable']) != locked:
        fail(f"unearnable: {sorted(rules['unearnable'])} on the server, HABITS locked {locked}")
    if 'gateV2' in rules and bool(rules['gateV2']) != app['_gateV2']:
        fail(f"gateV2: {rules['gateV2']!r} on the server, but dayQualifies() {'has' if app['_gateV2'] else 'has no'} second door (missing <= 1)")
    if 'maxCustom' in rules and not same(rules['maxCustom'], app['MAX_CUSTOM']):
        fail(f"maxCustom: {rules['maxCustom']!r} on the server, MAX_CUSTOM = {app['MAX_CUSTOM']!r}")

SCHEMA = os.path.join(REPO, 'supabase', 'schema_snapshot.sql')
def check_perfect_day(app):
    """A perfect day is every habit but the session from one day on (stage151, 2026-12-07; D20, forward only). The phone's day is
    habits-core.js PERFECT_SKIPS_SESSION_FROM, the server's is career_perfect_skip_from(), read from the schema snapshot (the live
    structure). Two different days and a day between them is perfect on one side and not on the other."""
    want = app.get('PERFECT_FROM')
    if not want:
        fail("habits-core.js exports no PERFECT_SKIPS_SESSION_FROM: isPerfect() has lost the day the session left the perfect day"); return
    if not os.path.exists(SCHEMA):
        note("no supabase/schema_snapshot.sql here: the perfect day's server half was not compared"); return
    sql = open(SCHEMA, encoding='utf-8').read()
    i = sql.find('FUNCTION public.career_perfect_skip_from()')
    if i < 0:
        note('the schema snapshot has no career_perfect_skip_from() yet (stage151 not applied, or the snapshot not remade): '
             'the server still calls a day perfect only with the session done')
        return
    m = re.search(r"date '(\d{4}-\d{2}-\d{2})'", sql[i:i + 600])
    got = m.group(1) if m else None
    if got != want:
        fail(f"the perfect day leaves the session out from {got!r} on the server (career_perfect_skip_from()) "
             f"but from {want!r} on the phone (habits-core.js PERFECT_SKIPS_SESSION_FROM)")
    j = sql.find('FUNCTION public.career_habit_days(p_athlete text)')
    body = sql[j:sql.find('$function$;', j)] if j >= 0 else ''
    if "dv.hid <> 'strength'" not in body or 'career_perfect_skip_from()' not in body:
        fail("career_habit_days() in the schema snapshot does not leave the session ('strength') out from career_perfect_skip_from() on")

def refresh(path):
    raw = json.load(open(path, encoding='utf-8'))
    row = raw[0] if isinstance(raw, list) else raw
    rules = row.get('rules', row)
    if isinstance(rules, str): rules = json.loads(rules)
    rules.pop('questRuns', None)
    old = json.load(open(SNAP, encoding='utf-8')) if os.path.exists(SNAP) else {}
    snap = {'_about': old.get('_about', 'A copy of public.xp_rules (id 1).rules, minus questRuns. See scripts/check_xp_rules.py.'),
            'read_at': datetime.date.today().isoformat(),
            'row_updated_at': row.get('updated_at', old.get('row_updated_at')),
            'keys_on_row': len(rules) + 1,
            'rules': {k: rules[k] for k in sorted(rules)}}
    with open(SNAP, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(snap, f, ensure_ascii=False, indent=1); f.write('\n')
    print(f"snapshot refreshed from {path}: {len(rules)} keys (questRuns left out)")

def main():
    if len(sys.argv) >= 3 and sys.argv[1] == '--live': refresh(sys.argv[2])
    elif len(sys.argv) > 1:
        print(__doc__); return 2
    snap = json.load(open(SNAP, encoding='utf-8'))
    app = app_values()
    check(snap['rules'], app)
    check_perfect_day(app)
    for m in fails: print('FAIL  ' + m)
    for m in notes: print('NOTE  ' + m)
    print(f"\nxp_rules (snapshot read {snap.get('read_at')}) vs habits-core.js: {len(fails)} FAIL · {len(notes)} NOTE"
          + ('' if not fails else '\nChange BOTH sides (merge into the row, never rewrite it), then refresh the snapshot with --live.'))
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main())
