#!/usr/bin/env python3
"""Tests for scripts/check_program.py and scripts/check_rule_index.py, on a made-up athlete.

Why this exists (2026-09-26, the pipeline audit, item 16): the checker is what holds every
programme to the house rules before engage writes a word, and its tests lived in one session's
scratchpad, so the next change to it would have had nothing to prove it still works. They run
from .githooks/pre-commit whenever the checker, the rule index guard, assets/js/chips.js or the
principles change. Nothing here touches the database or any real athlete's data.

  python scripts/test_check_program.py        # exit 1 on any failure
"""
import contextlib, copy, importlib.util, io, json, os, shutil, subprocess, sys, tempfile

for _s in (sys.stdout, sys.stderr):
    _s.reconfigure(encoding='utf-8')

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = os.path.join(REPO, 'scripts', 'check_program.py')
TMP = tempfile.mkdtemp(prefix='check_program_tests_')
HAVE_NODE = shutil.which('node') is not None

def run(data, *flags, spec=None, ctx=None):
    """Run the checker on `data`; spec is text, ctx a --spine-sql result. stdout + stderr."""
    p = os.path.join(TMP, 'prog.json'); json.dump(data, open(p, 'w', encoding='utf-8'))
    args = [sys.executable, CHECK, p]
    if spec is not None:
        f = os.path.join(TMP, 'spec.md'); open(f, 'w', encoding='utf-8').write(spec); args += ['--spec', f]
    if ctx is not None:
        f = os.path.join(TMP, 'ctx.json'); json.dump(ctx, open(f, 'w', encoding='utf-8')); args += ['--spine', f]
    r = subprocess.run(args + list(flags), capture_output=True, text=True, encoding='utf-8', cwd=REPO)
    return r.stdout + r.stderr

def has(out, level, frag): return any(l.startswith(level) and frag in l for l in out.splitlines())

results = []
def expect(name, cond, out=''):
    results.append((name, bool(cond)))
    if not cond: print('--- FAILED:', name, '\n', out)

# ── the made-up athlete ───────────────────────────────────────────────────────
# A lifting day's prep (SES-6): the movements are the items of ONE circuit, two rounds, with its own rest (CHP-7).
PREP_CIRCUIT = {"type": "circuit", "name": "Lower Primer", "rx": {"rounds": 2, "rest": 30},
                "items": [{"name": "Glute Bridge", "exId": "glute-bridge", "rx": {"reps": 12}},
                          {"name": "Dead Bug", "exId": "dead-bug", "rx": {"reps": 8}}]}
BASE = {
  "athlete": {"id": "test_athlete", "firstName": "Test", "lastName": "Athlete"},
  "currentCycleIndex": 1,
  "cycles": [
    {"num": 1, "name": "One", "art": "bedrock"},
    {"num": 2, "name": "Two", "art": "iron", "weeks": "Weeks 6-10",
     "weekNotes": {
       "first": {"rpeCap": 7, "text": "Start lighter than you think and keep every set at RPE 7 or under."},
       "last": {"setsDrop": 1, "rpeDrop": 1, "text": "One set fewer on every exercise, and take 1 off every RPE, never below 6."}}}
  ],
  "workouts": {"days": [
    {"id": 1, "blocks": [
      {"title": "Activation & Prep", "exercises": [{"type": "simple", "name": "Stationary Bike", "exId": "stationary-bike", "rx": {"time": "5 min"}}, PREP_CIRCUIT]},
      {"title": "Primary", "exercises": [{"type": "standard", "name": "Barbell Back Squat", "exId": "barbell-back-squat", "rx": {"sets": 4, "reps": 6, "rpe": 8, "tempo": "3-0-1-0", "rest": 150}}]},
      {"title": "Accessory", "exercises": [{"type": "standard", "name": "Machine Seated Leg Curl", "exId": "machine-seated-leg-curl", "rx": {"sets": 3, "reps": 10, "rpe": 8, "tempo": "3-0-1-0", "rest": 60}}]}]},
    {"id": 2, "blocks": [
      {"title": "Activation & Prep", "exercises": [PREP_CIRCUIT]},
      {"title": "Primary", "exercises": [{"type": "standard", "name": "Lat Pulldown", "exId": "lat-pulldown", "rx": {"sets": 4, "reps": 8, "rpe": 8, "tempo": "3-0-1-0", "rest": 90}}]}]}
  ]},
  "notes": {"cards": [{"title": "Hi", "body": "<p>Hello.</p>"}]}
}
# The made-up Spine the checker reads (the --spine-sql shape): id|status|cues|qualities|pattern|
# impact|equipment|name|aliases|credits|cost, and since 2026-10-11 |has-steps (section 11 adds it).
# The volume count comes from credits and cost.
SB = "\n".join([
  "stationary-bike|approved|true|engine|conditioning|none|bike|Stationary Bike||none|moderate",
  "barbell-back-squat|approved|true|strength,muscle|squat|none|barbell;rack|Barbell Back Squat|Back Squat|glutes:0.5,quads:1|heavy",
  "machine-seated-leg-curl|approved|true|muscle|isolation|none|leg curl machine|Machine Seated Leg Curl||hamstrings:1|isolation",
  "lat-pulldown|approved|true|muscle,strength|pull-vertical|none|cable;lat bar|Lat Pulldown||back:1,biceps:0.5|moderate",
  "kettlebell-swing|approved|true|power|hinge|none|kettlebell|Kettlebell Swing||glutes:1,hamstrings:0.5|moderate",
  "dead-bug|approved|true|armour|anti-extension|none|floor|Dead Bug||core:1|isolation",
  "glute-bridge|approved|true|muscle|hinge|none|floor|Glute Bridge||glutes:1,hamstrings:0.5|isolation",
  "goblet-squat|approved|true|muscle|squat|none|dumbbell|Goblet Squat||glutes:0.5,quads:1|moderate",
  "machine-leg-extension|approved|true|muscle|isolation|none|leg extension machine|Machine Leg Extension||quads:1|isolation",
  "chest-supported-dumbbell-row|approved|true|muscle|pull-horizontal|none|dumbbells|Chest-Supported Dumbbell Row||back:1,biceps:0.5|moderate",
  "dumbbell-bench-press|approved|true|muscle|push-horizontal|none|dumbbells;bench|Dumbbell Bench Press||chest:1,shoulder:0.5,triceps:0.5|moderate"])
CTX = [{"spine": SB, "prev": None, "ledger": None}]

# ── 1. weekNotes, the set cap, the floors, the headline ──────────────────────
out = run(BASE, ctx=CTX)
expect('valid weekNotes pass', not has(out, 'FAIL', 'weekNotes'), out)
d = copy.deepcopy(BASE); del d['cycles'][1]['weekNotes']
out = run(d, ctx=CTX)
# The final week trains as written unless it tapers into a competition Amir named (REC-4, 2026-10-19).
expect('no final-week note and no competition: fine', not has(out, 'FAIL', 'final week') and not has(out, 'WARN', '[REC-4]'), out)
out = run(d, '--taper', 'County Open, 22 Nov', ctx=CTX)
expect('a taper with no final-week note fails', has(out, 'FAIL', 'no week note on the final week') and has(out, 'FAIL', 'County Open'), out)
out = run(d, ctx=CTX, spec="taper: County Open, 22 Nov\n")
expect("the spec's taper: line works the same", has(out, 'FAIL', 'no week note on the final week'), out)
out = run(d, ctx=CTX, spec="taper: -\n")
expect('taper: - names no competition', not has(out, 'FAIL', 'final week'), out)
out = run(d, '--no-backoff', ctx=CTX)
expect('--no-backoff is retired, not an error', has(out, 'INFO', '--no-backoff is retired') and not has(out, 'FAIL', 'final week'), out)
out = run(BASE, ctx=CTX)
expect('a back-off on the final week with no competition warns', has(out, 'WARN', '[REC-4] cycle 2 weekNotes.last: a lower dose on the final week'), out)
expect('...an untitled one also warns (the app calls it the Back-off week)', has(out, 'WARN', "give the final week's note a title"), out)
expect('...and nothing fails', not has(out, 'FAIL', 'final week') and not has(out, 'FAIL', 'back-off'), out)
out = run(BASE, '--taper', 'County Open, 22 Nov', ctx=CTX)
expect('with a taper the same back-off is right: no REC-4 warning', not has(out, 'WARN', '[REC-4]'), out)
# Retests (Amir, the same day): a final week that holds them may cut volume on some lifts, in words.
d = copy.deepcopy(BASE); d['cycles'][1]['weekNotes']['last'] = {"title": "Testing week", "text": "Squat gets one test set: as many good reps as you can. Leg curl drops to two sets."}
d['workouts']['days'][0]['blocks'][1]['exercises'][0]['test'] = True
expect('a titled Testing week, the cut in words, a lift flagged: no REC-4 warning', not has(run(d, ctx=CTX), 'WARN', '[REC-4]'))
d['workouts']['days'][0]['blocks'][1]['exercises'][0]['test'] = 'heavy'
expect('...a flag the app ignores is no retest', has(run(d, ctx=CTX), 'WARN', 'no lift flagged for a retest'))
del d['workouts']['days'][0]['blocks'][1]['exercises'][0]['test']
expect('a final-week note with no competition and no retest flagged warns', has(run(d, ctx=CTX), 'WARN', '[REC-4] cycle 2 weekNotes.last: a note on the final week'))
d['workouts']['days'][0]['blocks'][1]['exercises'][0]['test'] = True; d['cycles'][1]['weekNotes']['last']['setsDrop'] = 1
expect('a number on a retest week still warns (it covers every lift)', has(run(d, ctx=CTX), 'WARN', 'a lower dose on the final week'))
d = copy.deepcopy(BASE); d['cycles'][1]['weekNotes']['last'] = {"text": "An easier week."}
expect('back-off needs numbers', has(run(d, '--taper', 'County Open', ctx=CTX), 'FAIL', 'name the back-off dose'))
expect('backoff on the obligations list with no competition warns',
       has(run(BASE, ctx=CTX, spec="obligations:\n- backoff\n- low-readiness\n"), 'WARN', 'obligations list backoff, but no competition'))
d = copy.deepcopy(BASE); d['cycles'][1]['weekNotes']['last'] = {"rpeCap": 5, "rpeDrop": 1, "text": "Take 1 off every RPE this week."}
out = run(d, ctx=CTX)
expect('rpeCap under 6 fails', has(out, 'FAIL', 'rpeCap must be 6 to 9'), out)
expect('an RPE drop must name the floor', has(out, 'FAIL', 'lowers the RPE without naming the floor'), out)
d = copy.deepcopy(BASE); d['cycles'][1]['weekNotes']['last']['text'] = "Back-off week. One set fewer, never below 6."
expect('a text repeating its label warns', has(run(d, ctx=CTX), 'WARN', 'repeating its label'))
d = copy.deepcopy(BASE); d['currentCycleIndex'] = 0; d['cycles'][0]['weekNotes'] = {"last": {"setsDrop": 1, "text": "One set fewer on everything."}}
out = run(d, ctx=CTX)
expect('cci 0 turns on the new-athlete rules', has(out, 'INFO', 'new-athlete rules apply'), out)
expect('a new athlete needs the first week', has(out, 'FAIL', 'needs a week 1 note'), out)
expect('cci 0: a 6-rep weighted squat fails the 8-rep rule', has(out, 'FAIL', 'no weighted exercise under 8 reps'), out)
# A week note belongs to one week (2026-10-11): numeric keys, first / last as the older names.
def with_notes(notes, **cyc):
    d = copy.deepcopy(BASE); d['cycles'][1]['weekNotes'] = notes; d['cycles'][1].update(cyc); return d
W1 = {"rpeCap": 7, "text": "Keep every set at RPE 7 or under while you find your weights."}
BACKOFF = {"setsDrop": 1, "rpeCap": 6, "text": "One set fewer on everything and every RPE at 6."}
TEST = {"title": "Testing week", "setsDrop": 1, "text": "Bench, leg press and hip thrust get one test set: as many good reps as you can."}
out = run(with_notes({"1": W1, "5": BACKOFF}), ctx=CTX)
expect('week-number keys pass', not has(out, 'FAIL', 'weekNotes') and not has(out, 'FAIL', 'week note'), out)
out = run(with_notes({"1": W1, "3": TEST, "5": BACKOFF}), ctx=CTX)
expect('a testing week on week 3 passes', not has(out, 'FAIL', 'week note') and not has(out, 'WARN', 'give week 3'), out)
untitled = {k: v for k, v in TEST.items() if k != 'title'}
expect('a note on a middle week without a title warns', has(run(with_notes({"3": untitled, "5": BACKOFF}), ctx=CTX), 'WARN', "give week 3's note a title"))
expect('a taper needs no title (the app calls it the Back-off week)', not any(l.startswith('WARN') and 'title' in l and '[COM-1]' not in l for l in run(with_notes({"5": BACKOFF}), '--taper', 'County Open', ctx=CTX).splitlines()))   # COM-1's twin list names card titles
out = run(with_notes({"3": TEST}), '--taper', 'County Open', ctx=CTX)
expect('a taper with only a middle week: the back-off is still missing', has(out, 'FAIL', 'no week note on the final week'), out)
out = run(with_notes({"3": TEST}), ctx=CTX)
expect('no competition, only a middle week: fine', not has(out, 'FAIL', 'final week'), out)
out = run(with_notes({"5": BACKOFF}), '--taper', 'County Open', ctx=CTX)
expect('the back-off can be written as "5" instead of last', not has(out, 'FAIL', 'week note'), out)
expect('...and a numeric final week with no competition warns too', has(run(with_notes({"5": BACKOFF}), ctx=CTX), 'WARN', '[REC-4] cycle 2 weekNotes.5'))
out = run(with_notes({"first": W1, "5": BACKOFF}), ctx=CTX)
expect('first plus "5" is fine (different weeks)', not has(out, 'FAIL', 'week note') and not has(out, 'FAIL', 'two notes'), out)
out = run(with_notes({"last": BACKOFF, "5": BACKOFF}), ctx=CTX)
expect('last and "5" are the same week: keep one', has(out, 'FAIL', 'week 5 has two notes'), out)
out = run(with_notes({"7": TEST, "5": BACKOFF}), ctx=CTX)
expect('a note past the cycle fails', has(out, 'FAIL', 'the cycle runs 5 weeks'), out)
out = run(with_notes({"second": TEST, "5": BACKOFF}), ctx=CTX)
expect('a key that is not a week fails', has(out, 'FAIL', "a week note's key is its week number"), out)
out = run(with_notes({"6": BACKOFF}, startDate="2026-10-12", endDate="2026-11-22"), '--taper', 'County Open', ctx=CTX)
expect('a six-week cycle (from its dates) ends on week 6', not has(out, 'FAIL', 'week note'), out)
out = run(with_notes({"5": BACKOFF}, startDate="2026-10-12", endDate="2026-11-22"), '--taper', 'County Open', ctx=CTX)
expect('...so a note on week 5 is not its back-off', has(out, 'FAIL', 'no week note on the final week (week 6)'), out)
d = with_notes({"3": dict(TEST, text="Take 1 off every RPE this week."), "5": BACKOFF})
expect('a middle week\'s words are read too (RPE drop without the floor)', has(run(d, ctx=CTX), 'FAIL', 'lowers the RPE without naming the floor'))
# Home sets the first sentence as the headline and adds the name and the signature itself (Front Page, 2026-10-12).
out = run(with_notes({"1": W1, "5": BACKOFF}), ctx=CTX)
expect('short first sentences, no greeting, no sign-off: no headline warning', not has(out, 'WARN', 'first sentence is') and not has(out, 'WARN', 'greeting') and not has(out, 'WARN', 'sign-off'), out)
long_first = dict(BACKOFF, text="One set fewer on every exercise and nothing above RPE 6, except the test sets on bench and leg press today. Easy.")
expect('a first sentence over 100 characters warns', has(run(with_notes({"5": long_first}), ctx=CTX), 'WARN', 'the first sentence is'))
expect('a note that opens with the name warns', has(run(with_notes({"5": dict(BACKOFF, text="Test, one set fewer on everything and every RPE at 6.")}), ctx=CTX), 'WARN', 'opens with a greeting or the name'))
expect('a note that opens with Hi warns', has(run(with_notes({"5": dict(BACKOFF, text="Hi! One set fewer on everything and every RPE at 6.")}), ctx=CTX), 'WARN', 'opens with a greeting'))
expect('a note signed off warns', has(run(with_notes({"5": dict(BACKOFF, text="One set fewer on everything and every RPE at 6. Amir")}), ctx=CTX), 'WARN', 'sign-off'))
scoped = {"rpeCap": 7, "text": "New exercises and the pulldown stay at RPE 7 or under this week. The lifts you already know go straight to the card."}
expect('a number on a limit meant for some lifts warns (it covers every lift)', has(run(with_notes({"1": scoped, "5": BACKOFF}), ctx=CTX), 'WARN', 'limits only some lifts'))
expect('the same words with no number do not warn', not has(run(with_notes({"1": {k: v for k, v in scoped.items() if k != 'rpeCap'}, "5": BACKOFF}), ctx=CTX), 'WARN', 'limits only some lifts'))
expect('new exercises named, but the limit is on every set: no warning', not has(run(with_notes({"1": dict(W1, text="Start lighter on the new exercises and keep every set at RPE 7 or under."), "5": BACKOFF}), ctx=CTX), 'WARN', 'limits only some lifts'))
expect('a note about new exercises in general does not warn', not has(run(with_notes({"1": dict(W1, text="Keep every set at RPE 7 or under this week. Most of these exercises are new."), "5": BACKOFF}), ctx=CTX), 'WARN', 'limits only some lifts'))
expect('a word that only starts like the name does not warn', not has(run(with_notes({"5": dict(BACKOFF, text="Testing aside, one set fewer on everything and every RPE at 6.")}), ctx=CTX), 'WARN', 'opens with a greeting'))

# Prep is a circuit and every working exercise and circuit has its own rest (2026-10-11).
def set_prep(d, day, exercises): d['workouts']['days'][day]['blocks'][0]['exercises'] = exercises; return d
out = run(BASE, ctx=CTX)
expect('the made-up athlete passes the prep and rest rules', not has(out, 'FAIL', '[SES-6]') and not has(out, 'FAIL', '[CHP-7]') and not has(out, 'WARN', '[CHP-7]') and not has(out, 'WARN', '[SES-6]'), out)
d = set_prep(copy.deepcopy(BASE), 0, [{"type": "simple", "name": "Stationary Bike", "exId": "stationary-bike", "rx": {"time": "5 min"}}])
expect('a lifting day with no prep circuit fails', has(run(d, ctx=CTX), 'FAIL', '[SES-6] Day 1: a lifting day'))
d = set_prep(copy.deepcopy(BASE), 0, [{"type": "simple", "name": "Stationary Bike", "exId": "stationary-bike", "rx": {"time": "5 min"}}, PREP_CIRCUIT,
    {"type": "simple", "name": "Glute Bridge", "exId": "glute-bridge", "rx": {"reps": 15, "sets": 2}}])
expect('a prep movement written as a card with sets fails', has(run(d, ctx=CTX), 'FAIL', 'a prep movement written as a card with sets'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][0]['exercises'][1] = dict(PREP_CIRCUIT, rx={"rounds": 2})
out = run(d, ctx=CTX)
expect('a prep circuit with no rest fails', has(out, 'FAIL', '[CHP-7] Day 1 · Activation & Prep · Lower Primer: no rest'), out)
d['workouts']['days'][0]['blocks'][0]['exercises'][1] = dict(PREP_CIRCUIT, rx={"rounds": 2, "rest": 20})
expect('a rest under 30 s fails', has(run(d, ctx=CTX), 'FAIL', 'under 30 s'))
d['workouts']['days'][0]['blocks'][0]['exercises'][1] = dict(PREP_CIRCUIT, rx={"rounds": 3, "rest": 30})
expect('three rounds of prep warns', has(run(d, ctx=CTX), 'WARN', '3 rounds. A lifting day'))
d = copy.deepcopy(BASE); del d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['rest']
out = run(d, ctx=CTX)
expect('a main lift with no rest fails', has(out, 'FAIL', '[CHP-7] Day 1 · Primary · Barbell Back Squat: no rest'), out)
# Every working card of a day resting the same is a section's number copied down (2026-10-11).
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][2]['exercises'] += [dict(copy.deepcopy(d['workouts']['days'][0]['blocks'][2]['exercises'][0]), name=n, exId=i) for n, i in
    (('Machine Leg Extension', 'machine-leg-extension'), ('Goblet Squat', 'goblet-squat'))]
for b in d['workouts']['days'][0]['blocks'][1:]:
    for e in b['exercises']: e['rx']['rest'] = 90
out = run(d, ctx=CTX)
expect('a day with every working card at one rest warns', has(out, 'WARN', 'all 4 working cards rest 90 s'), out)
d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['rest'] = 150
expect('...and stops warning once the rests differ', not has(run(d, ctx=CTX), 'WARN', 'working cards rest'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][2]['rest'] = 90
expect('a block rest next to card rests warns', has(run(d, ctx=CTX), 'WARN', 'the block carries a rest'))
d = copy.deepcopy(BASE); d['workouts']['days'].append({"id": 3, "blocks": [
    {"title": "Conditioning", "exercises": [{"type": "simple", "name": "Incline Treadmill Walk", "exId": "incline-treadmill-walk", "rx": {"time": "20 min"}}]}]})
out = run(d, ctx=CTX)
expect('a day with no Primary block needs no prep circuit, and a simple walk needs no rest', not has(out, 'FAIL', 'Day 3: a lifting day') and not has(out, 'FAIL', 'Incline Treadmill Walk: no rest'), out)
d['workouts']['days'][2]['blocks'][0]['exercises'][0]['type'] = 'standard'
expect('a continuous effort typed standard, with no sets, needs no rest either', not has(run(d, ctx=CTX), 'FAIL', 'Incline Treadmill Walk: no rest'))
d['workouts']['days'][2]['blocks'][0]['exercises'][0]['rx'] = {"sets": 4, "time": "5 min"}
expect('...but the same card in four sets does', has(run(d, ctx=CTX), 'FAIL', 'Incline Treadmill Walk: no rest'))

d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['sets'] = 5
expect('5 sets fail without --proven', has(run(d, ctx=CTX), 'FAIL', 'never more than 4'))
out = run(d, '--proven', ctx=CTX)
expect('5 sets pass with --proven', not has(out, 'FAIL', 'never more than 4') and has(out, 'INFO', 'proven'), out)
expect('no floor without --floor', not has(run(BASE, ctx=CTX), 'FAIL', 'under the floor'))
out = run(BASE, '--floor', ctx=CTX)
expect('--floor fails quads under 10', has(out, 'FAIL', 'quads 4 sets/week: under the floor'), out)
expect('--floor fails a missing chest', has(out, 'FAIL', 'chest: 0 sets/week'), out)
out = run(BASE, '--floor', ctx=CTX, spec='floor-except: chest (posture), shoulder\n')
expect('floor-except from the spec', not has(out, 'FAIL', 'chest: 0') and not has(out, 'FAIL', 'shoulder: 0'), out)
out = run(BASE, '--female', ctx=CTX)
expect('--female warns and floors nothing', has(out, 'WARN', '--female is retired') and not has(out, 'FAIL', 'under the floor'), out)
out = run(BASE, ctx=[{"spine": "\n".join([
    'stationary-bike|approved|true|engine', 'barbell-back-squat|approved|true|muscle,strength',
    'machine-seated-leg-curl|approved|true|armour', 'lat-pulldown|approved|true|engine']), "prev": None, "ledger": None}])
expect('a headline miss is a WARN', has(out, 'WARN', 'not in the week') and not has(out, 'FAIL', 'headline'), out)
expect('every FAIL and WARN names its rule', all(l.startswith(('FAIL  [', 'WARN  [')) or 'no --' in l or '--female' in l
       for l in run(d, ctx=CTX).splitlines() if l.startswith(('FAIL', 'WARN'))))

# ── 2. the athlete profile ────────────────────────────────────────────────────
PROFILE = """```profile
aim: strength-muscle          # sport | strength-muscle | general
sex: female
proven: -
bans: lat pulldown
floor-except: chest (posture), shoulder (posture)
cap: 75
injuries: elbow → no hanging, managed
```"""
def prof_ctx(profile): return [{"spine": SB, "prev": None, "ledger": None, "profile": profile}]
out = run(BASE, ctx=CTX, spec=PROFILE + "\n\nbans: goblet\n")
expect('profile: no traceback', 'Traceback' not in out, out)
expect('profile read from the spec', has(out, 'INFO', 'athlete profile from the spec'), out)
expect('aim strength-muscle turns on the floor', has(out, 'FAIL', 'quads 4 sets/week: under the floor'), out)
expect('floor-except from the profile', not has(out, 'FAIL', 'chest: 0') and not has(out, 'FAIL', 'shoulder: 0'), out)
expect('a profile ban is enforced', has(out, 'FAIL', "Lat Pulldown: banned for this athlete ('lat pulldown'"), out)
expect('cap 75 from the profile', has(out, 'INFO', '--cap 75') and not has(out, 'WARN', 'past the 60-min cap'), out)
expect('an arrow inside the profile is not a fallback', not has(out, 'FAIL', 'a fallback or swap gives a banned'), out)
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'][1]['exercises'][0]['name'] = 'Goblet Squat'
expect("the spec's bans line merges with the profile's", has(run(d, ctx=CTX, spec=PROFILE + "\n\nbans: goblet\n"), 'FAIL', "Goblet Squat: banned for this athlete ('goblet'"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['sets'] = 5
out = run(d, ctx=CTX, spec=PROFILE.replace('proven: -', 'proven: C2 logged 5x6 at RPE 8, every rep made'))
expect('proven in the profile allows 5 sets', not has(out, 'FAIL', 'never more than 4') and has(out, 'INFO', '--proven'), out)
expect("proven '-' keeps the cap", has(run(d, ctx=CTX, spec=PROFILE), 'FAIL', 'never more than 4'))
expect('aim sport: no floor', not has(run(BASE, ctx=CTX, spec=PROFILE.replace('aim: strength-muscle', 'aim: sport')), 'FAIL', 'under the floor'))
expect('the coaching log profile when the spec has none', has(run(BASE, spec="bans: goblet\n", ctx=prof_ctx(PROFILE)), 'INFO', 'athlete profile from the coaching log'))
expect('no profile anywhere warns', has(run(BASE, ctx=CTX, spec="bans: goblet\n"), 'WARN', 'no athlete profile'))
expect('a command-line --cap wins', not has(run(BASE, '--cap', '50', ctx=CTX, spec=PROFILE), 'INFO', '--cap 75'))
expect("bans '-' bans nothing", not has(run(BASE, ctx=CTX, spec=PROFILE.replace('bans: lat pulldown', 'bans: -')), 'FAIL', 'banned for this athlete'))
out = run(BASE, ctx=CTX, spec=PROFILE.replace('chest (posture)', 'chest (posture, a desk job)'))
expect('floor-except: a comma inside the reason is not a split', not has(out, 'FAIL', 'chest: 0') and not has(out, 'FAIL', 'shoulder: 0'), out)
# A build or iron cycle on aim: general runs with the 10-set floor off, and the run must say so (2026-10-17).
GENERAL = PROFILE.replace('aim: strength-muscle', 'aim: general')
out = run(BASE, ctx=CTX, spec=GENERAL)
expect('art iron on aim general warns', has(out, 'WARN', "art is iron (strength) but the profile's aim is general"), out)
d = copy.deepcopy(BASE); d['cycles'][1]['art'] = 'voltage'
expect('art voltage on aim general: no warning', not has(run(d, ctx=CTX, spec=GENERAL), 'WARN', 'aim is general'))
expect('art build from --art on aim general warns', has(run(d, '--art', 'build', ctx=CTX, spec=GENERAL), 'WARN', 'art is build (muscle)'))
expect('art iron on aim sport: no warning', not has(run(BASE, ctx=CTX, spec=PROFILE.replace('aim: strength-muscle', 'aim: sport')), 'WARN', 'aim is general'))
expect('--floor typed: no warning', not has(run(BASE, '--floor', ctx=CTX, spec=GENERAL), 'WARN', 'aim is general'))
# A sport athlete in a build or iron cycle gets the floor as a WARN, never a FAIL (Amir, 2026-10-17: "fix 1").
SPORT = PROFILE.replace('aim: strength-muscle', 'aim: sport')
out = run(BASE, ctx=CTX, spec=SPORT)
expect('art iron on aim sport: quads under 10 warns', has(out, 'WARN', 'quads 4 sets/week: under 10 in this iron cycle'), out)
expect('art iron on aim sport: never a floor FAIL', not has(out, 'FAIL', 'under the floor') and not has(out, 'FAIL', '0 sets/week'), out)
expect('art iron on aim sport: floor-except still excuses', not has(out, 'WARN', 'chest: 0 sets/week'), out)
expect('art iron on aim sport: a missing muscle warns', has(run(BASE, ctx=CTX, spec=SPORT.replace('floor-except: chest (posture), shoulder (posture)', 'floor-except: -')), 'WARN', 'chest: 0 sets/week in this iron cycle'))
d = copy.deepcopy(BASE); d['cycles'][1]['art'] = 'voltage'
expect('art voltage on aim sport: no floor warning', not has(run(d, ctx=CTX, spec=SPORT), 'WARN', 'sets/week: under 10 in this'))
expect('art iron on aim general: no per-muscle floor warning', not has(run(BASE, ctx=CTX, spec=GENERAL), 'WARN', 'sets/week: under 10 in this'))

# ── 3. the notes obligations list ─────────────────────────────────────────────
OB = copy.deepcopy(BASE)
OB['notes'] = {"cards": [
  {"title": "Your knee", "body": "<p>Stop rules.</p>", "tags": ["pain-ladder"]},
  {"title": "Film week one", "body": "<p>Film your last set. No video, and that lift stays at 8 reps next cycle.</p>", "tags": ["film"]},
  {"title": "Rough days", "body": "<p>Take 1 off every RPE, never below 6.</p>", "tags": ["low-readiness"]}]}
OBSPEC = """obligations:
- backoff → the week note on the final week
- week1 → the week note on week 1
- pain-ladder: knee → card
- film: squat and RDL, week 1 → card
- low-readiness → card
"""
out = run(OB, spec=OBSPEC)
expect('obligations: no traceback', 'Traceback' not in out, out)
expect('every obligation met: no FAIL', not has(out, 'FAIL', 'obligation'), out)
d = copy.deepcopy(OB); d['notes']['cards'] = d['notes']['cards'][:2]
expect('a missing tagged card fails', has(run(d, spec=OBSPEC), 'FAIL', "obligation 'low-readiness' is not met"))
d = copy.deepcopy(OB); del d['cycles'][1]['weekNotes']['first']
expect('week1 needs a week 1 note', has(run(d, spec=OBSPEC), 'FAIL', "obligation 'week1' is not met: a week note on week 1"))
expect('an unknown key warns', has(run(OB, spec=OBSPEC + "- teleport → card\n"), 'WARN', "obligation 'teleport'"))
expect('no obligations block warns', has(run(OB, spec="bans: goblet\n"), 'WARN', 'no obligations: block'))
out = run(OB, '--stage', 'build', spec=OBSPEC)
expect('--stage build skips obligations', not has(out, 'FAIL', 'obligation') and not has(out, 'WARN', 'no obligations'), out)
expect('an unmet obligation names its rule', has(run(d, spec=OBSPEC), 'FAIL', '[PRG-5 · COM-9]'))
# PRC-8's last part (2026-10-17): the film card says what stops without the video.
d = copy.deepcopy(OB); d['notes']['cards'][1]['body'] = '<p>Film your last set in week 2 and send it on WhatsApp.</p>'
expect('a film card with no consequence fails', has(run(d, spec=OBSPEC), 'FAIL', "the film card never says what the video unlocks"))
d['notes']['cards'][1]['body'] = '<p>Film your last set in week 2. It unlocks the heavy sets in Cycle 3.</p>'
expect('a film card that names its unlock passes', not has(run(d, spec=OBSPEC), 'FAIL', 'film card never says'))

# ── 3b. what the cycle promises against what it builds (2026-10-17) ──────────
d = copy.deepcopy(BASE); d['cycles'][1]['focuses'] = ['Build the base: squat and pull patterns at 8 reps.']
out = run(d, ctx=CTX)
expect('a focus pattern the build has: no PRC-28', not has(out, 'WARN', 'PRC-28'), out)
d['cycles'][1]['focuses'] = ['Build the base: squat, hinge, single-leg and push patterns at 8 reps.']
out = run(d, ctx=CTX)
expect('a focus naming single-leg with no single-leg exercise warns', has(out, 'WARN', 'focus names a single-leg pattern'), out)
expect('...and push', has(out, 'WARN', 'focus names a push pattern'), out)
expect('...but not the squat it has', not has(out, 'WARN', 'focus names a squat pattern'), out)
d['cycles'][1]['focuses'] = ['A fast push-off and a strong single-leg finish.']
expect('words outside a list of patterns are not read as patterns', not has(run(d, ctx=CTX), 'WARN', 'PRC-28'))
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'][1]['title'] = 'Land & Launch'
expect('a jump-named block with no jump or landing warns', has(run(d, ctx=CTX), 'WARN', 'promises a jump or a landing'))
SBJ = SB + "\nsnap-down|approved|true|brakes|jump-land|landing|floor|Snap Down||none|none"
d['workouts']['days'][1]['blocks'][1]['exercises'].append({"type": "standard", "name": "Snap Down", "exId": "snap-down", "rx": {"sets": 3, "reps": 5, "rpe": 6, "rest": 60}})
expect('...and passes with a landing in it', not has(run(d, ctx=[{"spine": SBJ, "prev": None, "ledger": None}]), 'WARN', 'promises a jump'))
KIT = PROFILE.replace('aim: strength-muscle', 'aim: sport') + "\n"
KITP = lambda kit: KIT.replace('```profile', '```profile\nequipment: ' + kit, 1)
out = run(BASE, ctx=CTX, spec=KITP('home gym: dumbbells, bench, bands'))
expect('kit: a barbell and a leg curl machine missing from a home list warn', has(out, 'WARN', 'barbell (Day 1 Barbell Back Squat)') and has(out, 'WARN', 'leg curl machine'), out)
expect('kit: dumbbells on the list do not warn', not has(out, 'WARN', 'kit not on the athlete\'s equipment list: dumbbell'), out)
out = run(BASE, ctx=CTX, spec=KITP('full commercial gym: barbell and rack, dumbbells, cables, machines'))
expect('kit: a full gym covers its machines, benches and cables', not has(out, 'WARN', 'kit not on the athlete'), out)
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0].update(name='Trap Bar Deadlift', exId='trap-bar-deadlift')
SBT = SB + "\ntrap-bar-deadlift|approved|true|strength|hinge|none|trap bar|Trap Bar Deadlift||glutes:1,quads:1|heavy"
out = run(d, ctx=[{"spine": SBT, "prev": None, "ledger": None}], spec=KITP('full commercial gym: barbell and rack, dumbbells, cables, machines'))
expect('kit: a trap bar is never assumed, even in a full gym', has(out, 'WARN', 'kit not on the athlete\'s equipment list: trap bar'), out)
# Ghazal's cycle 3 (2026-10-18): a Spine entry's kit written as alternatives was one item, and 'handles' lost its 'es'
SBK = SB + "\n" + "\n".join([
  "farmers-carry|approved|true|strength,armour|carry|none|dumbbells or kettlebells|Farmer's Carry||core:1,back:0.5|moderate",
  "reverse-sled-drag|approved|true|engine,strength|conditioning|none|sled;strap or handles|Reverse Sled Drag||quads:1|moderate",
  "leg-swings|approved|true|armour|isolation|none|wall or rail|Leg Swings||hips:1|isolation"])
def kit_day(d, *items):
    d['workouts']['days'][0]['blocks'][1]['exercises'] = [
        {"type": "standard", "name": n, "exId": e, "rx": {"sets": 3, "reps": 8, "rpe": 7, "rest": 90}} for n, e in items]
    return d
KITDAY = kit_day(copy.deepcopy(BASE), ("Farmer's Carry", 'farmers-carry'), ('Reverse Sled Drag', 'reverse-sled-drag'), ('Leg Swings', 'leg-swings'))
CTXK = [{"spine": SBK, "prev": None, "ledger": None}]
out = run(KITDAY, ctx=CTXK, spec=KITP('full gym'))
expect('kit: a full gym covers dumbbells or kettlebells, a sled with strap or handles, and a wall or rail', not has(out, 'WARN', 'kit not on the athlete'), out)
out = run(KITDAY, ctx=CTXK, spec=KITP('home gym: kettlebell, wall'))
expect('kit: one alternative on the list covers the item (kettlebell for dumbbells or kettlebells, a wall for wall or rail)',
       not has(out, 'WARN', 'dumbbells or kettlebells') and not has(out, 'WARN', 'wall or rail'), out)
expect('kit: ...but a strap or handles is still asked for when neither is on a home list', has(out, 'WARN', 'strap or handles') and has(out, 'WARN', 'sled'), out)
out = run(KITDAY, ctx=CTXK, spec=KITP('home gym: dumbbells, sled, handles'))
expect('kit: a plural on the list matches the singular alternative (handles for strap or handles)', not has(out, 'WARN', 'strap or handles'), out)
out = run(KITDAY, ctx=CTXK, spec=KITP('home gym: bench, bands'))
expect('kit: no alternative on the list still warns, naming the whole item', has(out, 'WARN', 'dumbbells or kettlebells (Day 1 Farmer'), out)

# ── 3c. a roadmap on its own (2026-10-17) ─────────────────────────────────────
RM = [{"num": 1, "name": "Cornerstone", "tagline": "Everything stands on this.", "art": "bedrock",
       "focuses": ["Build the base: squat, hinge and pull patterns at 8 reps or more."]},
      {"num": 2, "name": "Cast Iron", "tagline": "Strength the speed runs on.", "art": "iron",
       "focuses": ["Heavy strength on the main lifts; the first 5RM retests on the main lifts.",
                   "Braking drills and lateral shuffles for the split step."]}]
p_rm = os.path.join(TMP, 'cycles.json'); json.dump(RM, open(p_rm, 'w', encoding='utf-8'))
r = subprocess.run([sys.executable, CHECK, p_rm], capture_output=True, text=True, encoding='utf-8', cwd=REPO); out = r.stdout + r.stderr
expect('roadmap mode: no traceback', 'Traceback' not in out and 'roadmap:' in out, out)
expect('roadmap: a semicolon in a focus warns', has(out, 'WARN', '[COM-3] cycle 2 focus: a semicolon'), out)
expect('roadmap: a retest in a focus warns', has(out, 'WARN', 'focus names a retest'), out)
expect('roadmap: court drills in a focus warn', has(out, 'WARN', 'focus names court drills'), out)
expect('roadmap: a clean cycle prints nothing about itself', not has(out, 'WARN', 'cycle 1 '), out)
json.dump({"cycles": RM[:1]}, open(p_rm, 'w', encoding='utf-8'))
r = subprocess.run([sys.executable, CHECK, p_rm], capture_output=True, text=True, encoding='utf-8', cwd=REPO)
expect('roadmap mode reads {"cycles": [...]} too', 'roadmap: 0 FAIL · 0 WARN' in r.stdout, r.stdout + r.stderr)

# ── 4. continuity against the cycle just trained ─────────────────────────────
def ex(name, exid, **rx): return {"type": "standard", "name": name, "exId": exid, "rx": rx}
NEW = {
  "athlete": {"id": "test_athlete"}, "currentCycleIndex": 1,
  "cycles": [{"num": 1, "name": "One", "art": "bedrock"},
             {"num": 2, "name": "Two", "art": "build",
              "weekNotes": {"last": {"setsDrop": 1, "rpeCap": 6, "text": "One set fewer on every exercise and every RPE at 6."}}}],
  "workouts": {"days": [
    {"id": 1, "blocks": [
      {"title": "Primary", "exercises": [ex("Barbell Back Squat", "barbell-back-squat", sets=4, reps=6, rpe=7, tempo="3-0-1-0")]},
      {"title": "Accessory", "exercises": [
        ex("Chest-Supported Dumbbell Row", "chest-supported-dumbbell-row", sets=3, reps=12, rpe=7, tempo="2-0-1-0"),
        ex("Cable Face Pull", "cable-face-pull", sets=3, reps=15, rpe=7, tempo="2-1-1-0"),
        ex("Dead Bug", "dead-bug", sets=3, reps=8, side=True, rpe=7, tempo="2-0-2-0")]}]},
    {"id": 2, "blocks": [
      {"title": "Accessory", "exercises": [ex("Lat Pulldown", "lat-pulldown", sets=3, reps=10, rpe=8, tempo="3-0-1-0")]},
      {"title": "Finisher", "exercises": [{"type": "circuit", "name": "Engine", "rx": {"rounds": 3, "rest": 60},
          "items": [{"name": "Kettlebell Swing", "exId": "kettlebell-swing", "rx": {"reps": 15}},
                    {"name": "Medicine Ball Rotational Throw", "exId": "medicine-ball-rotational-throw", "rx": {"reps": 5, "side": True}}]}]}]}
  ]},
  "notes": {"cards": [{"title": "Hi", "body": "<p>Hello.</p>"}]}
}
PREV = {"cci": 0, "days": [
  {"id": 1, "blocks": [
    {"t": "Primary", "x": [{"n": "Barbell Back Squat", "type": "standard", "chips": [{"label": "4 Sets"}, {"label": "×6"}, {"label": "RPE 7"}, {"label": "Tempo 3-0-1-0"}]}]},
    {"t": "Accessory", "x": [
      {"n": "Chest-Supported Dumbbell Row", "type": "standard", "chips": [{"label": "3 Sets"}, {"label": "×12"}, {"label": "RPE 7"}, {"label": "Tempo 2-0-1-0"}]},
      {"n": "Cable Face Pull", "type": "standard", "rx": {"sets": 3, "reps": 12, "rpe": 7}},
      {"n": "Dead Bug", "type": "standard", "chips": [{"label": "3 Sets"}, {"label": "×8 Each Side"}, {"label": "RPE 7"}, {"label": "Tempo 2-0-2-0"}]}]}]},
  {"id": 2, "blocks": [
    {"t": "Accessory", "x": [{"n": "Lat Pulldown", "type": "standard", "rx": {"sets": 3, "reps": 10, "rpe": 8, "tempo": "3-0-1-0"}}]},
    {"t": "Finisher", "x": [{"n": "Engine", "type": "circuit", "rx": {"rounds": 3, "rest": 60},
        "items": [{"n": "Kettlebell Swing", "rx": {"reps": 15}}, {"n": "Farmer's Carry", "rx": {"distance": "20m"}}]}]}]}]}
LEDGER = ("| Exercise | Status | Last cycle | Note |\n|---|---|---|---|\n"
          "| Lat Pulldown | Pain-flagged | C1 | shoulder pinch at the top |\n"
          "| Cable Face Pull | Available | C1 | Do not reintroduce without checking the rope attachment |\n")
SPINE = "\n".join([
  "barbell-back-squat|approved|true|strength,muscle|squat|none|barbell;rack|Barbell Back Squat|Back Squat|glutes:0.5,quads:1|heavy",
  "chest-supported-dumbbell-row|approved|true|muscle|pull-horizontal|none|dumbbells;incline bench|Chest-Supported Dumbbell Row||back:1,biceps:0.5|moderate",
  "cable-face-pull|approved|true|armour|pull-horizontal|none|cable;rope|Cable Face Pull|Face Pull|back:1,shoulder:0.5|isolation",
  "dead-bug|approved|true|armour|anti-extension|none|floor|Dead Bug||core:1|isolation",
  "lat-pulldown|approved|true|muscle|pull-vertical|none|cable;lat bar|Lat Pulldown||back:1,biceps:0.5|moderate",
  "kettlebell-swing|approved|true|power|hinge|none|kettlebell|Kettlebell Swing||glutes:1,hamstrings:0.5|moderate",
  "medicine-ball-rotational-throw|approved|true|rotation|throw|none|medicine ball;wall|Medicine Ball Rotational Throw||core:0.5|moderate"])
def cont(data, *flags, spec=None, prev=PREV, ledger=LEDGER):
    return run(data, *flags, spec=spec, ctx=[{"spine": SPINE, "prev": prev, "ledger": ledger}])
out = cont(NEW)
expect('continuity: no traceback', 'Traceback' not in out, out)
expect('70%+ kept fails', has(out, 'FAIL', 'carried over unchanged from last cycle'), out)
expect('each kept one warns without keep:', has(out, 'WARN', 'Cable Face Pull: kept from last cycle'), out)
if HAVE_NODE:
    expect('legacy chips vs rx: an identical dose fails', has(out, 'FAIL', 'Chest-Supported Dumbbell Row: kept with the same dose'), out)
    expect('a moved dose passes', not has(out, 'FAIL', 'Cable Face Pull: kept with the same dose'), out)
    expect('a primary on the same dose only warns', has(out, 'WARN', 'Barbell Back Squat: the same sets, reps and RPE'), out)
    expect('the same circuit item and rounds fails', has(out, 'FAIL', 'Kettlebell Swing (in Engine): kept with the same dose'), out)
expect('pain-flagged in the ledger fails', has(out, 'FAIL', 'Lat Pulldown: the Exercise Ledger says pain-flagged'), out)
expect('a "do not reintroduce" note warns', has(out, 'WARN', 'Cable Face Pull: its ledger note says not to reintroduce'), out)
out = cont(NEW, spec="keep: Chest-Supported Dumbbell Row (only row the gym has), Dead Bug (rehab)\nreintroduce: Lat Pulldown (pain gone for 6 weeks), Cable Face Pull (rope checked)\n")
expect('keep: silences the warning', not has(out, 'WARN', 'Dead Bug: kept from last cycle'), out)
expect('reintroduce: excuses the ledger', not has(out, 'FAIL', 'Exercise Ledger says pain-flagged') and not has(out, 'WARN', 'ledger note says'), out)
# A reason in brackets may hold commas: the split is on the commas outside brackets only (2026-10-17).
out = cont(NEW, spec="keep: Chest-Supported Dumbbell Row (the only row the gym has, 12 to 10 reps), Dead Bug (rehab, 2 to 3 sets), "
                     "Cable Face Pull (rope (new), checked)\n")
expect('keep: a comma inside a reason is not a split', not any(has(out, 'WARN', f'{n}: kept from last cycle')
       for n in ('Chest-Supported Dumbbell Row', 'Dead Bug', 'Cable Face Pull')), out)
out = cont(NEW, spec="reintroduce: Lat Pulldown (pain gone, six weeks clear), Cable Face Pull (rope checked)\n")
expect('reintroduce: a comma inside a reason is not a split', not has(out, 'FAIL', 'Exercise Ledger says pain-flagged'), out)
d = copy.deepcopy(NEW); d['currentCycleIndex'] = 0
expect('same cci: not compared', has(cont(d), 'INFO', 'the live cycle, not a new one'))
expect('no prev: skipped', has(cont(NEW, prev={"cci": 0, "days": []}), 'INFO', 'continuity checks skipped'))
d = copy.deepcopy(NEW); d['currentCycleIndex'] = 0; d['cycles'] = [d['cycles'][1]]
d['cycles'][0]['weekNotes']['first'] = {"rpeCap": 7, "text": "Start lighter than you think and keep every set at RPE 7 or under."}
d['workouts']['days'][0]['blocks'][0]['exercises'][0]['rx'].pop('tempo')
d['workouts']['days'][1]['blocks'][1]['exercises'] = [ex("Medicine Ball Rotational Throw", "medicine-ball-rotational-throw", sets=3, reps=5, side=True)]
out = cont(d, prev={"cci": 0, "days": []})
expect('"weighted" from the Spine with no tempo still fails', has(out, 'FAIL', 'Barbell Back Squat: 6 reps') and 'from its Spine entry' in out, out)
expect('a throw is exempt from the 8-rep rule', has(out, 'INFO', 'Medicine Ball Rotational Throw: 5 reps, not a weighted lift'), out)
d = copy.deepcopy(NEW)
d['workouts']['days'][0]['blocks'].append({"title": "Finisher", "exercises": [{"type": "circuit", "name": "Engine 2", "rx": {"rounds": 2},
    "items": [{"name": "Kettlebell Swing", "exId": "kettlebell-swing", "rx": {"reps": 12}}]}]})
d['workouts']['days'][0]['blocks'][1]['exercises'] += [ex("Leg Curl", "leg-curl", sets=3, reps=10, rpe=8, tempo="3-0-1-0"),
    ex("Leg Extension", "leg-extension", sets=3, reps=10, rpe=8, tempo="3-0-1-0"), ex("Calf Raise", "calf-raise", sets=3, reps=12, rpe=8, tempo="2-1-1-0")]
out = cont(d)
expect('a circuit item on two days fails', has(out, 'FAIL', 'kettlebell-swing: in 2 working blocks'), out)
expect('a grind day warns', has(out, 'WARN', 'Day 1: 8 working exercises'), out)
d = copy.deepcopy(NEW); d['cycles'][1]['weekNotes']['last'] = {"setsDrop": 1, "rpeCap": 6}; d['notes'] = {"cards": [{"title": "x", "body": "plain text"}]}
out = cont(d, '--stage', 'build')
expect('build: week-note numbers need no words yet', not has(out, 'FAIL', 'needs a text'), out)
expect('build: no card HTML check', not has(out, 'FAIL', 'not HTML'), out)
expect('final: week-note words are needed', has(cont(d), 'FAIL', 'needs a text'))

# ── 5. added 2026-09-26: Because via the app's own audit, empty rx, week:, roadmap_amend: ──
def with_why(why):
    d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['why'] = why; return d
expect('a clean Because passes', not has(run(with_why({"src": "goal", "text": "Your legs drive every serve, so this is your main lift."})), 'FAIL', 'why'))
expect('a Because over 140 characters fails', has(run(with_why({"src": "goal", "text": "x" * 141})), 'FAIL', 'why'))
expect('a Because with a semicolon fails', has(run(with_why({"src": "goal", "text": "Strong legs; better serve."})), 'FAIL', 'why'))
expect('src body needs a part', has(run(with_why({"src": "body", "text": "Kinder to your knee."})), 'FAIL', 'why'))
if HAVE_NODE:
    expect('a diagnosis word fails (the app audit)', has(run(with_why({"src": "body", "part": "knee", "text": "Your meniscus tear needs this."})), 'FAIL', 'Coach-log wording'))
    d = with_why({"src": "body", "part": "knee", "text": "Start shallow and let the knee settle."})
    d['workouts']['days'][0]['blocks'][1]['exercises'][0]['note'] = "Start shallow and let the knee settle. Go deeper from week 2."
    expect("a Because the Coach's Note repeats fails", has(run(d), 'FAIL', "Coach's Note says the same thing"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx'] = {}
expect('an empty rx fails', has(run(d), 'FAIL', 'an empty rx'))
expect("the spec's week: line runs the back-to-back check", has(run(BASE, ctx=CTX, spec="week: Mon:1, Tue:1\n"), 'WARN', 'two hard lower-body days back to back'))
expect('no week: line, no back-to-back check', not has(run(BASE, ctx=CTX, spec="bans: -\n"), 'WARN', 'back to back'))
# A week: line the check cannot read is a WARN, never a silent skip (2026-10-17).
out = run(BASE, ctx=CTX, spec="week: Day 1, a rest day, Day 2 (never two days in a row)\n")
expect('an unreadable week: line warns', has(out, 'WARN', 'has no weekday:day pairs'), out)
out = run(BASE, ctx=CTX, spec="week: Mon: Day 1, Tuesday - 1, someday\n")
expect('week: "Mon: Day 1" and "Tuesday - 1" are read', has(out, 'WARN', 'two hard lower-body days back to back'), out)
expect('week: a part it cannot read warns', has(out, 'WARN', "could not read 'someday'"), out)
expect('week: a day the programme does not have warns', has(run(BASE, ctx=CTX, spec="week: Mon:1, Wed:4\n"), 'WARN', 'names Day 4'))
out = run(BASE, ctx=CTX, spec="week: -\n")
expect("week: '-' says there is none", has(out, 'INFO', 'no example week') and not has(out, 'WARN', 'example week'), out)
expect('week: a rest day is not a day', not has(run(BASE, ctx=CTX, spec="week: Mon:1, Tue: rest, Wed:2\n"), 'WARN', 'example week'))
out = run(BASE, spec="bans: box jump\nroadmap_amend: cycle 3: art → voltage (box jump returns once the knee settles)\n")
expect('a roadmap_amend: line is not a fallback', not has(out, 'FAIL', 'a fallback or swap gives a banned'), out)
expect('a real fallback to a banned word still fails', has(run(BASE, spec="bans: box jump\nFallback: step-up → box jump\n"), 'FAIL', 'a fallback or swap gives a banned'))

d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['note'] = "Start shallow and let the first set tell you."
SPEC2 = ("Barbell Back Squat | role: primary\nnote_flag: staged knee return, shallow first\n"
         "Lat Pulldown | role: primary\nnote_flag: neutral grip only, elbow history\n")
expect("a flagged Coach's Note that never landed warns", has(run(d, spec=SPEC2), 'WARN', "flags 2 Coach's Notes and the programme carries 1"))
d['workouts']['days'][1]['blocks'][1]['exercises'][0]['note'] = "Neutral grip only."
expect('every flagged note placed: no warning', not has(run(d, spec=SPEC2), 'WARN', "Coach's Notes and the programme"))
expect('template placeholders are not flags', not has(run(BASE, spec="note_flag: [optional]\nnote_flag: -\n"), 'WARN', "Coach's Notes and the programme"))
# Ghazal's cycle 3 (2026-10-18): `note_flag: none (...)` was counted as a flag (19 flagged against 11 placed)
SPEC_NONE = SPEC2 + ("Dead Bug | role: prep\nnote_flag: none (the steps and cues cover it)\n"
                     "Glute Bridge | role: prep\nnote_flag: None. Nothing this athlete needs beyond the steps\n"
                     "Goblet Squat | role: secondary\nnote_flag: none — standard\n"
                     "Lat Pulldown | role: secondary | note_flag: none (no change) | rest: 90s\n"
                     "why_flag: none (the main lift needs no reason)\n")
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['note'] = "Start shallow and let the first set tell you."
d['workouts']['days'][1]['blocks'][1]['exercises'][0]['note'] = "Neutral grip only."
out = run(d, spec=SPEC_NONE)
expect('note_flag: none (...) is not a flag: 2 real flags, 2 notes placed, no warning', not has(out, 'WARN', "Coach's Notes and the programme"), out)
expect('why_flag: none (...) is not a flag either', not has(out, 'WARN', 'Becauses and the programme'), out)
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['note'] = "Start shallow and let the first set tell you."
expect('...and a real flag next to the none lines is still counted (2 flagged, 1 placed)', has(run(d, spec=SPEC_NONE), 'WARN', "flags 2 Coach's Notes and the programme carries 1"), run(d, spec=SPEC_NONE))
expect('a flag that only starts with the letters of none is a flag (none-grip, nonexistent)',
       has(run(BASE, spec="note_flag: none-grip pulldowns, elbow history\nnote_flag: nonexistent range at the hip\n"), 'WARN', "flags 2 Coach's Notes and the programme carries 0"))
expect('a Because with no why_flag warns', has(run(with_why({"src": "goal", "text": "Your legs drive every serve."}), spec="bans: -\n"), 'WARN', 'flags 0 Becauses and the programme carries 1'))

d = copy.deepcopy(BASE); d['notes'] = {"cards": [{"title": f"Card {i}", "body": "<p>One idea.</p>"} for i in range(9)]}
expect('nine notes cards warn (soft cap 8)', has(run(d), 'WARN', 'over the soft cap of 8'))
d['notes']['cards'] = d['notes']['cards'][:8]
expect('eight notes cards pass', not has(run(d), 'WARN', 'soft cap'))
# ── 7. the volume count from the Spine's credits (stage39, 2026-09-26) ──────
TAB = os.path.join(TMP, 'volume.md'); EXT = os.path.join(TMP, 'exercises.md')
def tables(data, *flags, spec=None, ctx=CTX):
    for f in (TAB, EXT):
        if os.path.exists(f): os.remove(f)
    out = run(data, '--tables', TAB, '--exercises', EXT, *flags, spec=spec, ctx=ctx)
    read = lambda f: open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    return out, read(TAB), read(EXT)
out, tab, exs = tables(BASE)
expect('volume: no traceback', 'Traceback' not in out, out)
expect('volume: the squat row, fractions shown', '| D1 | Barbell Back Squat | 4 | Quads 4 · Glutes 2 (×0.5) |' in exs, exs)
expect('volume: the pulldown row', '| D2 | Lat Pulldown | 4 | Back 4 · Biceps 2 (×0.5) |' in exs, exs)
expect('volume: the log tables carry no per-exercise rows (VOL-10, 2026-11-20)', 'Barbell Back Squat' not in tab and '| Exercise |' not in tab and tab.startswith('| Muscle |'), tab)
expect('volume: a ride in the warm-up counts toward nothing', 'Stationary Bike' not in exs, exs)
expect('volume: the muscle total and its verdict', '| Quads | 4 | 10–20 | under 10 |' in tab, tab)
expect('volume: a major muscle with nothing on it is listed', '| Chest | 0 | 10–20 | under 10 |' in tab, tab)
expect('volume: day load = working sets x cost', '| D1 | 7 | 7.5 |' in tab and '| D2 | 4 | 4 |' in tab, tab)
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][0]['exercises'] += [ex("Dead Bug", "dead-bug", sets=2, reps=8, side=True),
                                                       ex("Glute Bridge", "glute-bridge", sets=2, reps=10)]
out, tab, exs = tables(d)
expect('volume: core in the warm-up counts', '| D1 prep | Dead Bug | 2 | Core 2 |' in exs, exs)
expect('volume: anything else in the warm-up does not', 'Glute Bridge' not in exs and '| D1 | 7 | 7.5 |' in tab, exs + tab)
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'].append({"title": "Conditioning", "exercises": [
    {"type": "circuit", "name": "Old Engine", "rounds": "×3 Rounds", "items": [{"name": "Kettlebell Swing", "exId": "kettlebell-swing", "detail": "×12"}]}]})
out, tab, exs = tables(d)
expect('volume: a legacy "×3 Rounds" circuit counts three rounds', '| D2 | Kettlebell Swing | 3 | Glutes 3 · Hamstrings 1.5 (×0.5) |' in exs, exs)
nocred = [{"spine": SB.replace('|back:1,biceps:0.5|moderate', '||'), "prev": None, "ledger": None}]
out = run(BASE, ctx=nocred)
expect('volume: an entry with no credits fails', has(out, 'FAIL', '[VOL-10] no muscle credits on the Spine entry lat-pulldown'), out)
expect('volume: an entry with no cost warns', has(out, 'WARN', '[VOL-2] no cost tier on lat-pulldown'), out)
expect('volume: a Spine file from before credits fails too', has(run(BASE, ctx=[{"spine": "\n".join(
    l.rsplit('|', 2)[0] for l in SB.splitlines()), "prev": None, "ledger": None}]), 'FAIL', 'no muscle credits'))
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][2]['exercises'] = [ex("Goblet Squat", "goblet-squat", sets=4, reps=10, rpe=8),
                                                      ex("Machine Leg Extension", "machine-leg-extension", sets=3, reps=12, rpe=8)]
expect('volume: over 10 direct sets on one muscle in a session warns', has(run(d, ctx=CTX), 'WARN', 'Day 1: 11 direct sets on quads'))
FLAT = copy.deepcopy(BASE); FLAT['workouts']['days'] = [
    {"id": 1, "blocks": [{"title": "Primary", "exercises": [ex("Lat Pulldown", "lat-pulldown", sets=4, reps=8, rpe=8)]}]},
    {"id": 2, "blocks": [{"title": "Primary", "exercises": [ex("Chest-Supported Dumbbell Row", "chest-supported-dumbbell-row", sets=4, reps=8, rpe=8)]}]},
    {"id": 3, "blocks": [{"title": "Primary", "exercises": [ex("Dumbbell Bench Press", "dumbbell-bench-press", sets=4, reps=8, rpe=8)]}]}]
expect('volume: a flat week warns', has(run(FLAT, ctx=CTX), 'WARN', '[VOL-2] a flat week'))
FLAT['workouts']['days'][2]['blocks'][0]['exercises'][0]['rx']['sets'] = 2
expect('volume: an undulating week does not', not has(run(FLAT, ctx=CTX), 'WARN', 'a flat week'))
expect('volume: --log is retired, and says so', has(run(BASE, '--log', 'x.md', ctx=CTX), 'WARN', '--log is retired'))

# ── 8. added 2026-09-26: legacy rounds in the session length, the fingerprint's number text ──
def day2_minutes(circuit):
    d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'].append({"title": "Conditioning", "exercises": [circuit]})
    return next((l for l in run(d, ctx=CTX).splitlines() if 'Day 2 ≈' in l), '')
legacy = day2_minutes({"type": "circuit", "name": "E", "rounds": "×3 Rounds", "items": [{"name": "Kettlebell Swing", "exId": "kettlebell-swing", "rx": {"reps": 12}}]})
modern = day2_minutes({"type": "circuit", "name": "E", "rx": {"rounds": 3}, "items": [{"name": "Kettlebell Swing", "exId": "kettlebell-swing", "rx": {"reps": 12}}]})
expect('session length: a legacy "×3 Rounds" circuit times like rx.rounds 3', legacy and legacy.split('min')[0] == modern.split('min')[0], legacy + ' | ' + modern)
p = os.path.join(TMP, 'fp.json')
open(p, 'w', encoding='utf-8').write('{"athlete": {"id": "t"}, "currentCycleIndex": 1, "cycles": [{"rpe": 7.0, "load": 7.50}]}')
fp = subprocess.run([sys.executable, CHECK, p, '--fingerprint'], capture_output=True, text=True, encoding='utf-8', cwd=REPO).stdout
# leaves: "t", "1", "7.50", "7.0" = 9 characters (printed as "7.5" and "7" it was 6, a false mismatch)
expect('fingerprint keeps "7.0" and "7.50" as written, like the server', '4 leaves  9 chars' in fp, fp)
expect('volume: no --spine, no count', has(run(BASE), 'WARN', 'the volume count'))

# ── 9. COM-13: weighing in is Home → Body Weight, never Proof (2026-09-26) ──
def with_card(title, body, **extra):
    d = copy.deepcopy(BASE); d['notes'] = {"cards": [{"title": title, "body": body}]}
    for k, v in extra.items(): d['cycles'][1][k] = v
    return d
def weigh_fail(d): return has(run(d), 'FAIL', '[COM-13]')
expect('COM-13: the old walk-through to Proof fails',
       weigh_fail(with_card("Your weight", "<p>Open Proof → Today → the weight card → Weigh in, every Monday.</p>")))
expect('COM-13: a card title pairing the two fails', weigh_fail(with_card("Weigh in on AA Proof", "<p>Every Monday morning.</p>")))
expect('COM-13: a focus line fails', weigh_fail(with_card("Hi", "<p>Hello.</p>", focuses=["Log your body weight in Proof every week"])))
expect('COM-13: an outcome line fails', weigh_fail(with_card("Hi", "<p>Hello.</p>", message={"paragraphs": [], "outcomes": ["A weekly weigh-in tracked in Proof"]})))
expect('COM-13: sleep and protein in Proof pass',
       not weigh_fail(with_card("Recovery", "<p>Tick sleep and protein in Proof every day. It is how I see your week.</p>")))
expect('COM-13: a bodyweight squat beside Proof passes',
       not weigh_fail(with_card("Rest days", "<p>Do 20 bodyweight squats and tick Movement in Proof.</p>")))
expect('COM-13: the right place passes, with Proof in the next sentence',
       not weigh_fail(with_card("Your weight", "<p>Weigh in on Home → Body Weight every Monday. Keep ticking sleep in Proof.</p>")))
expect('COM-13: "not in Proof" passes',
       not weigh_fail(with_card("Your weight", "<p>Weigh in on Home → Body Weight, not in Proof.</p>")))
# Lines from the live programmes (2026-09-26): judged by clause, not by the two words sharing a text.
for line in ["Weekly weigh-in on the Body Weight card, habits logged in Proof",
             "Weigh yourself once a week, same day, same time, before breakfast. Log it on the Body Weight card on your Home screen, not in Proof.",
             "Log it in Proof every day so we can put your sleep next to your training and your weight",
             "Track the protein habit in AA Proof. Once I can see a few weeks of it next to your weight, we adjust."]:
    expect(f'COM-13 passes: {line[:50]}', not weigh_fail(with_card("Hi", "<p>Hello.</p>", focuses=[line])))
for line in ["Weigh In On Proof", "log your weight in AA Proof",
             "Open AA Proof, go to Today, find the weight card and tap Weigh in",
             "Weight logged in Proof every two weeks"]:
    expect(f'COM-13 fails: {line[:50]}', weigh_fail(with_card("Hi", "<p>Hello.</p>", focuses=[line])))
out = run(with_card("Weigh in on Proof", "<p>Monday.</p>"), '--stage', 'build')
expect('COM-13: --stage build skips it (no words yet)', not has(out, 'FAIL', '[COM-13]'), out)

# ── 10. added 2026-09-27 (the second audit): retest flags, block order, the RPE floor, names ──
def flag(d, day, block, i, test='5RM'): d['workouts']['days'][day]['blocks'][block]['exercises'][i]['test'] = test; return d
d = flag(copy.deepcopy(BASE), 0, 1, 0)
expect('TST-5: one retest flag in a returning cycle passes', not has(run(d, ctx=CTX), 'FAIL', '[TST-5]'))
d['currentCycleIndex'] = 0; d['cycles'][0]['weekNotes'] = {"first": {"rpeCap": 7, "text": "Start lighter and keep every set at RPE 7 or under."},
                                                           "last": {"setsDrop": 1, "text": "One set fewer on everything."}}
expect('TST-5: a retest flag in a first cycle fails', has(run(d, ctx=CTX), 'FAIL', 'retest flag in a first cycle'))
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][2]['exercises'] += [ex("Goblet Squat", "goblet-squat", sets=3, reps=10, rpe=8),
                                                       ex("Dumbbell Bench Press", "dumbbell-bench-press", sets=3, reps=10, rpe=8)]
for i in range(3): flag(d, 0, 2, i)
flag(d, 0, 1, 0)
expect('TST-5: four retest flags fail', has(run(d, ctx=CTX), 'FAIL', '4 retest flags'))
for v, ok in [(True, True), ('3RM', True), ('10RM', True), ('5 rm', True), ('11RM', False), ('0RM', False), ('heavy', False), (5, False), ('5RMx', False), ('5RM\n', False)]:
    d = flag(copy.deepcopy(BASE), 0, 1, 0, v)
    expect(f'TST-5: test {v!r} is {"a flag the app reads" if ok else "refused (the app ignores it)"}', ok != has(run(d, ctx=CTX), 'FAIL', 'the app ignores it'))
d = copy.deepcopy(BASE); flag(d, 0, 0, 0)
expect('TST-5: a flag on a timed warm-up warns', has(run(d, ctx=CTX), 'WARN', 'a retest flag belongs on a grinding standard lift'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['title'] = 'Strength'
expect('SES-9: a block called Strength fails', has(run(d, ctx=CTX), 'FAIL', "a block called 'Strength'"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'].insert(1, {"title": "Core", "exercises": [ex("Dead Bug", "dead-bug", sets=2, reps=8, side=True)]})
expect('SES-9: Core before Primary warns', has(run(d, ctx=CTX), 'WARN', "'Primary' comes after 'Core'"))
expect('SES-9: the standard order is quiet', not has(run(BASE, ctx=CTX), 'WARN', '[SES-9]'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'].append({"title": "Mobility Flow", "exercises": [{"type": "simple", "name": "Couch Stretch", "exId": "couch-stretch", "rx": {"time": "60s"}}]})
expect('SES-9: a mobility block at the end is fine', not has(run(d), 'WARN', '[SES-9]'))
# S-4 (logic audit, 2026-12-10): two circuits of one name on one day would share their round ticks
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'].append({"title": "Conditioning", "exercises": [{"type": "circuit", "name": "Finisher", "items": []}, {"type": "circuit", "name": "Finisher", "items": []}]})
expect('S-4: two circuits called Finisher on one day fail', has(run(d), 'FAIL', "2 circuits called 'Finisher'"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'].append({"title": "Conditioning", "exercises": [{"type": "circuit", "name": "Finisher", "items": []}, {"type": "circuit", "name": "Finisher 2", "items": []}]})
expect('S-4: two circuits with their own names are quiet', not has(run(d), 'FAIL', 'circuits called'))
for text, ok in [("Drop 1 RPE on Day 6.", False), ("Knock 1 off every RPE: 6 is the floor.", True),
                 ("Anything already at 6 stays at 6 when you take 1 off every RPE.", True),
                 ("Take 1 off every RPE, never below 6.", True), ("Take 1 off every RPE and never go under your target.", False)]:
    out = run(with_card("Rough days", f"<p>{text}</p>"))
    expect(f"CHP-4 {'passes' if ok else 'fails'}: {text[:45]}", has(out, 'FAIL', 'without naming the floor') != ok, out)
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][2]['exercises'][0]['name'] = 'Bodyweight Reverse Lunge'
expect('NAM-2: a "Bodyweight" prefix fails', has(run(d, ctx=CTX), 'FAIL', "drop the 'Bodyweight' prefix"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][2]['exercises'][0]['name'] = 'Machine Seated Leg Curl (slow)'
expect('NAM-4: brackets in a name fail', has(run(d, ctx=CTX), 'FAIL', 'brackets, colons or commas'))
NAMES = "\n".join(["Back Squat|barbell-back-squat||Barbell Back Squat", "DB Goblet Squat||goblet-squat|Goblet Squat",
                   "Sled Push|||", "Lat Pulldown|lat-pulldown||Lat Pulldown"])
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][1]['exercises'][0].pop('exId'); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['name'] = 'Back Squat'
d['workouts']['days'][0]['blocks'][2]['exercises'].append({"type": "standard", "name": "DB Goblet Squat", "rx": {"sets": 3, "reps": 10, "rpe": 8}})
d['workouts']['days'][1]['blocks'][1]['exercises'].append({"type": "standard", "name": "Sled Push", "rx": {"sets": 3, "distance": "20m", "rpe": 8}})
out = run(d, ctx=[{"spine": SB, "prev": None, "ledger": None, "names": NAMES}])
expect('names: an alias hit says which exId to stamp', has(out, 'FAIL', 'no exId: the Spine has it as barbell-back-squat'), out)
expect('names: a near miss names the entry', has(out, 'FAIL', 'the nearest is Goblet Squat [goblet-squat]'), out)
expect('names: an unknown name says alias or draft', has(out, 'FAIL', 'not in the Spine by that name') and 'draft it with /spine' in out, out)
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'][1]['exercises'][0]['exId'] = 'chest-supported-dumbbell-row'
expect('NAM-8: a name that is another entry warns', has(run(d, ctx=[{"spine": SB, "prev": None, "ledger": None, "names": NAMES}]),
       'WARN', 'its name is the Spine entry lat-pulldown, but its exId is chest-supported-dumbbell-row'))
import hashlib
good = {"spine": SB, "spine_md5": hashlib.md5(SB.encode('utf-8')).hexdigest(), "prev": None, "ledger": None}
out = run(BASE, ctx=[good])
expect('checksum: a faithful copy runs', 'STOP' not in out and 'FAIL' not in out.split('\n')[0], out)
bad_copy = dict(good, spine=SB.replace('quads:1', 'quads:0.5'))
out = run(BASE, ctx=[bad_copy])
expect('checksum: a mistyped copy stops the run', 'STOP' in out and "the saved 'spine' is not what the server sent" in out, out)
PREV_T = {"cci": 0, "days": [{"id": 1, "blocks": [{"t": "Primary", "r": 120, "x": [{"n": "Barbell Back Squat", "type": "standard", "rx": {"sets": 4, "reps": 6, "rpe": 7}}]}]},
                             {"id": 2, "blocks": [{"t": "Primary", "r": 90, "x": [{"n": "Lat Pulldown", "type": "standard", "rx": {"sets": 4, "reps": 8, "rpe": 8}}]}]}]}
out, tab, exs = tables(BASE, ctx=[{"spine": SB, "prev": PREV_T, "ledger": None, "minutes": {"1": 15, "2": 12}, "prev_n": 2}])
expect('minutes: last cycle modelled vs logged gives a ratio', has(out, 'INFO', 'modelled → logged minutes') and 'real ≈ ×' in out, out)
expect('minutes: this cycle gets an expected real length', has(out, 'INFO', "real at last cycle's ×") or has(out, 'WARN', "real at last cycle's ×"), out)
expect('minutes: the day table carries them', '| Minutes (model) |' in tab and 'real)' in tab, tab)
out = run(BASE, ctx=[{"spine": SB, "prev": PREV_T, "ledger": None, "minutes": {"1": 90, "2": 80}, "prev_n": 2}])
expect('minutes: a ratio past 2.5 (a timer left running) is not used', has(out, 'INFO', 'too far off to use') and "real at last cycle's" not in out, out)
out = run(BASE, ctx=[{"spine": SB, "prev": PREV_T, "ledger": None, "prev_n": 5}])
expect('checksum: a prev with missing exercises stops the run', "the saved 'prev' holds 2 exercises" in out, out)
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'][1]['exercises'].append(
    {"type": "circuit", "name": "Carry Pair", "items": [{"name": "Farmer's Carry", "rx": {"distance": "20m"}}]})
p = os.path.join(TMP, 'sql.json'); json.dump(d, open(p, 'w', encoding='utf-8'))
sql = subprocess.run([sys.executable, CHECK, p, '--spine-sql'], capture_output=True, text=True, encoding='utf-8', cwd=REPO).stdout
expect("--spine-sql: a card name's apostrophe is doubled", "'Farmer''s Carry'" in sql and 'cards(n)' in sql, sql[:400])
expect("--spine-sql: a circuit's own name is not a card", "'Carry Pair'" not in sql, sql[:400])
expect('--spine-sql: checksums and minutes are asked for', 'spine_md5' in sql and 'prev_n' in sql and 'as minutes' in sql, sql[-600:])

# ── 11. added 2026-10-11 (the exercise card blueprint): the pill list, the Coach's Note, steps ──
def with_pill(intent, **rx):
    d = copy.deepcopy(BASE); e = d['workouts']['days'][0]['blocks'][1]['exercises'][0]
    e['intent'] = intent; e['rx'].update(rx); return d
def pill_fails(d): return [l for l in run(d, ctx=CTX).splitlines() if l.startswith('FAIL') and '[CHP-2]' in l]
expect('CHP-2: two values from two groups pass', not pill_fails(with_pill('neutral grip · max intent')))
expect('CHP-2: case and spaces do not matter', not pill_fails(with_pill('  Neutral Grip  ·Max Intent ')))
out = '\n'.join(pill_fails(with_pill('right leg first')))
expect('CHP-2: an old spelling fails and names its value', "the pill 'right leg first' is not on the list (write 'right side first')" in out, out)
out = '\n'.join(pill_fails(with_pill('3s eccentric')))
expect('CHP-2: tempo words in the pill point at rx.tempo', 'the tempo is said once, in rx.tempo' in out, out)
expect('CHP-2: a muscle or category fails', pill_fails(with_pill('glute focus')))
out = '\n'.join(pill_fails(with_pill('neutral grip · wide grip')))
expect('CHP-2: two from one group fail', 'two pills from the hands group' in out, out)
out = '\n'.join(pill_fails(with_pill('neutral grip · left side first · max intent')))
expect('CHP-2: three values fail', '3 pills' in out, out)
expect('CHP-2: a hold pill without iso fails', any('needs rx.tempo "iso"' in l for l in pill_fails(with_pill('mid-range hold'))))
expect('CHP-2: a hold pill with iso passes', not pill_fails(with_pill('mid-range hold', tempo='iso', time='30s', reps=None)))
expect('CHP-2: a pace pill beside an RPE fails', any('only on an item with no RPE' in l for l in pill_fails(with_pill('easy pace'))))
d = with_pill('easy pace'); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx'].pop('rpe')
expect('CHP-2: a pace pill with no RPE passes', not pill_fails(d))
out = run(with_pill('superset'), ctx=CTX)
expect('CHP-2: a pairing fails once, as a pairing', sum(1 for l in out.splitlines() if l.startswith('FAIL') and 'superset' in l) == 1
       and has(out, 'FAIL', 'a pairing written as a pill'), out)
d = copy.deepcopy(BASE); e = d['workouts']['days'][0]['blocks'][1]['exercises'][0]
e['intent'] = 'right leg first'; e['chips'] = [{'label': '4 Sets'}]
expect('CHP-2: a legacy chips card fails CHP-5, not the list', not pill_fails(d) and has(run(d, ctx=CTX), 'FAIL', 'carries chips[]'))
d = copy.deepcopy(BASE); d['workouts']['days'][1]['blocks'][0]['exercises'].append({"type": "circuit", "name": "Pair",
    "rx": {"rounds": 3}, "items": [{"name": "Dead Bug", "exId": "dead-bug", "intent": "slow", "rx": {"reps": 8}}]})
expect('CHP-2: a circuit item is checked too', any("'slow'" in l for l in pill_fails(d)))

def with_note(note, intent=None):
    d = copy.deepcopy(BASE); e = d['workouts']['days'][0]['blocks'][1]['exercises'][0]
    e['note'] = note
    if intent: e['intent'] = intent
    return d
expect('COM-14: a two-sentence note passes', not has(run(with_note("Last cycle 60 kg for 6 at RPE 8. Try 62.5 kg and let the first set decide.")), 'WARN', '[COM-14]'))
expect('COM-14: four sentences warn', has(run(with_note("One. Two. Three. Four.")), 'WARN', "[COM-14] Day 1 · Barbell Back Squat: the Coach's Note is 4 sentences"))
expect('COM-14: over 300 characters warns', has(run(with_note("Start light " + "and keep going " * 25 + "today.")), 'WARN', '[COM-14]'))
expect('COM-14: --stage build skips the note checks', not has(run(with_note("One. Two. Three. Four."), '--stage', 'build'), 'WARN', '[COM-14]'))
expect('CUE-7: a note repeating its pill warns', has(run(with_note("Left side first, then switch.", intent='left side first')), 'WARN', "[CUE-7]"))
expect('CUE-7: a note that only shares a word passes', not has(run(with_note("Stop at the box, not the floor.", intent='max intent')), 'WARN', '[CUE-7]'))
expect('NAM-5: a grip in the note with no grip pill warns', has(run(with_note("Use a neutral grip, it suits your wrists.")), 'WARN', '[NAM-5 · COM-14]'))
expect('NAM-5: a grip pill plus a grip in the note is CUE-7, not NAM-5',
       not has(run(with_note("Neutral grip only.", intent='neutral grip')), 'WARN', '[NAM-5'))

SB_STEPS = "\n".join(l + ('|false' if l.startswith(('barbell-back-squat', 'lat-pulldown')) else '|true') for l in SB.splitlines())
out = run(BASE, ctx=[{"spine": SB_STEPS, "prev": None, "ledger": None}])
expect('CUE-6: approved entries with no steps warn, in one line', has(out, 'WARN', '[CUE-6] 2 approved entries') and 'barbell-back-squat, lat-pulldown' in out, out)
out = run(BASE, ctx=[{"spine": SB_STEPS.replace('lat-pulldown|approved', 'lat-pulldown|draft'), "prev": None, "ledger": None}])
expect('CUE-6: a draft is CUE-5, not CUE-6', has(out, 'WARN', '[CUE-6] 1 approved entry') and has(out, 'WARN', '[CUE-5]'), out)
out = run(BASE, ctx=CTX)
expect('CUE-6: an 11-field Spine file says to run --spine-sql again', has(out, 'INFO', 'no steps field') and not has(out, 'WARN', '[CUE-6]'), out)
expect('CUE-6: every entry with steps is quiet', not has(run(BASE, ctx=[{"spine": SB_STEPS.replace('|false', '|true'), "prev": None, "ledger": None}]), 'WARN', '[CUE-6]'))
PURP = "barbell-back-squat|The heaviest whole-body leg lift we use, for building maximum strength."
good_p ={"spine": SB, "prev": None, "ledger": None, "purposes": PURP, "purposes_md5": hashlib.md5(PURP.encode('utf-8')).hexdigest()}
if HAVE_NODE:
    d = with_why({"src": "goal", "text": "The heaviest whole-body leg lift we use, for building maximum strength."})
    expect("Because: a why that repeats the entry's purpose fails (why-generic)", has(run(d, ctx=[good_p]), 'FAIL', 'repeats the Spine purpose'))
    expect('Because: a personal why beside the purpose passes', not has(run(with_why({"src": "goal", "text": "Your legs drive every serve, so this is your main lift."}), ctx=[good_p]), 'FAIL', 'why'))
out = run(BASE, ctx=[dict(good_p, purposes=PURP + " Extra.")])
expect("checksum: a mistyped purposes copy stops the run", "the saved 'purposes' is not what the server sent" in out, out)
p = os.path.join(TMP, 'sql2.json'); json.dump(BASE, open(p, 'w', encoding='utf-8'))
sql = subprocess.run([sys.executable, CHECK, p, '--spine-sql'], capture_output=True, text=True, encoding='utf-8', cwd=REPO).stdout
expect("--spine-sql: each line ends with has-steps, read safely before stage64", "to_jsonb(e)->'steps'" in sql, sql[-1600:])
expect('--spine-sql: the purposes and their checksum are asked for', 'as purposes' in sql and 'purposes_md5' in sql, sql[-600:])

# CUE-7 against the entry's own words (2026-10-11): --spine-sql returns each entry's steps and cues, and a Coach's
# Note or a pill that says them again is flagged. The squat's steps and cues are the pilot's.
TX = ("barbell-back-squat|Set the hooks at armpit height and the safety bars a little below your lowest squat. ¶ "
      "Hold a big breath and sit down until your thighs are level with the floor. ¶ If you get stuck, sit down and let "
      "the safety bars take the bar.|Push the floor away with your whole foot ¶ Chest and hips rise together as you stand ¶ "
      "Knees moving in toward each other. Keep them pointing where your toes point.")
ctx_t = [{"spine": SB, "prev": None, "ledger": None, "texts": TX, "texts_md5": hashlib.md5(TX.encode('utf-8')).hexdigest()}]
out = run(with_note("Push the floor away with your whole foot and keep your chest up."), ctx=ctx_t)
expect("CUE-7: a note that repeats its entry's cue warns", has(out, 'WARN', "[CUE-7 · COM-14] Day 1 · Barbell Back Squat: the Coach's Note repeats the entry's cue"), out)
out = run(with_note("Sit down until your thighs are level with the floor, no lower."), ctx=ctx_t)
expect("CUE-7: a note that repeats five words of a step warns, naming the step", has(out, 'WARN', "repeats the entry's step 2"), out)
out = run(with_note("Last cycle 60 kg for 6 at RPE 8. Try 62.5 kg and let the first set decide."), ctx=ctx_t)
expect("CUE-7: a personal note beside the entry's words passes", not has(out, 'WARN', "repeats the entry's"), out)
out = run(with_note("Push the floor away with your whole foot.", intent=None), '--stage', 'build', ctx=ctx_t)
expect("CUE-7: --stage build leaves the note to the final pass", not has(out, 'WARN', "repeats the entry's"), out)
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['intent'] = 'drive up fast'
TX2 = TX.replace("Chest and hips rise together as you stand", "Drive up fast, chest and hips together")
out = run(d, '--stage', 'build', ctx=[{"spine": SB, "prev": None, "ledger": None, "texts": TX2}])
expect("CUE-7: a pill the entry's cues already say warns at build time", has(out, 'WARN', "[CUE-7 · CHP-2] Day 1 · Barbell Back Squat: the pill 'drive up fast' is already in the entry's cue"), out)
d['workouts']['days'][0]['blocks'][1]['exercises'][0]['intent'] = 'max intent'
expect("CUE-7: a pill the entry does not say passes", not has(run(d, '--stage', 'build', ctx=ctx_t), 'WARN', '[CUE-7 · CHP-2]'))
out = run(with_note("Push the floor away with your whole foot."), ctx=[{"spine": SB, "prev": None, "ledger": None}])
expect("CUE-7: a Spine file with no texts says to run --spine-sql again, and does not guess", has(out, 'INFO', 'no steps and cues text') and not has(out, 'WARN', "repeats the entry's"), out)
out = run(BASE, ctx=[dict(ctx_t[0], texts=TX + " Extra.")])
expect("checksum: a mistyped steps-and-cues copy stops the run", "the saved 'texts' is not what the server sent" in out, out)
expect('--spine-sql: the steps and cues text and its checksum are asked for', 'as texts' in sql and 'texts_md5' in sql and "e.cues->'bad'" in sql, sql[-900:])

# CUE-7, the ⓘ (2026-10-11): a Because that retells the On court line, the purpose, a step or a cue warns.
TX3 = TX + "|The deep squat you sink into for a low ball."
ctx3 = [{"spine": SB, "prev": None, "ledger": None, "texts": TX3, "purposes": PURP}]
out = run(with_why({"src": "goal", "text": "The deep squat you sink into for a low ball, every match."}), ctx=ctx3)
expect("CUE-7: a Because that retells the On court line warns", has(out, 'WARN', "the Because retells the entry's On court line"), out)
out = run(with_why({"src": "goal", "text": "Your knees cave when you get tired, so this rebuilds the squat first."}), ctx=ctx3)
expect("CUE-7: a personal Because passes", not has(out, 'WARN', "the Because re"), out)
out = run(with_why({"src": "goal", "text": "Push the floor away with your whole foot, that is what you need."}), ctx=ctx3)
expect("CUE-7: a Because that repeats a cue warns", has(out, 'WARN', "the Because repeats the entry's cue"), out)
expect('--spine-sql: the On court line is in the texts', "e.tennis, '\\s+'" in sql, sql[-900:])

# ── 6. the rule index guard (scripts/check_rule_index.py) ────────────────────
spec_ri = importlib.util.spec_from_file_location('cri', os.path.join(REPO, 'scripts', 'check_rule_index.py'))
P = os.path.join(REPO, '.claude', 'COACHING-PRINCIPLES.md')
C = CHECK
def guard(mutate=None):
    mod = importlib.util.module_from_spec(spec_ri); spec_ri.loader.exec_module(mod)
    real = mod.read
    if mutate: mod.read = lambda p: mutate(p, real(p))
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf): code = mod.main()
    return code, buf.getvalue()
def on(path, old, new):
    def m(p, t):
        if os.path.normcase(os.path.abspath(p)) == os.path.normcase(os.path.abspath(path)):
            return t.replace(old, new, 1) if old in t else t + '\n<<MISSING ' + old[:30] + '>>'
        return t
    return m
def guard_fails(name, mutate, frag):
    code, out = guard(mutate)
    expect(name, code == 1 and frag in out, out)
code, out = guard()
expect('the rule index is clean', code == 0, out)
guard_fails('a ✓ rule the checker never cites', on(P, '| SEL-1 | General fitness: the highest stimulus-to-fatigue (SFR) option in each pattern leads. | design | |',
            '| SEL-1 | General fitness: the highest stimulus-to-fatigue (SFR) option in each pattern leads. | design | ✓ |'), 'SEL-1: Check says ✓')
guard_fails('a blank Check on a cited rule', on(P, 'on every exercise and circuit item. | design | ✓ (warn in text) |', 'on every exercise and circuit item. | design | |'),
            'PRG-6: the checker enforces it, but its Check column is blank')
guard_fails('the checker citing an unknown id', on(C, "'VOL-8')", "'VOL-99')"), 'cites VOL-99, which is not in the rule index')
guard_fails('a story with no tag', on(P, '- `TST-1` **Light testing only', '- **Light testing only'), 'story bullet with no rule tag')
guard_fails('a rule with no story', on(P, '- `TST-1` **Light testing only', '- `TST-2` **Light testing only'), 'TST-1: no story bullet')
guard_fails('an obligation mapped to the wrong rule', on(C, "'film': 'PRC-8'", "'film': 'PRC-7'"), 'obligation `film` maps to')
guard_fails('a duplicate id', on(P, '| NAM-2 | Equipment', '| NAM-1 | Equipment'), 'NAM-1: two rows')
guard_fails('a skill citing a rule that does not exist',
            on(os.path.join(REPO, '.claude', 'skills', 'program-engage', 'SKILL.md'), '**Change no', '**Change (VOL-42) no'), 'cites VOL-42')

# ── 7. the checker's name matching against the shared cases (audit TWIN-8, 2026-10-11) ────────────────────────────
# scripts/name_cases.json holds the four tiers the athlete app gives each name (check_twins.js keeps them current) and what the checker's SQL
# gave on the live database (scripts/name_cases_sql.py records it). norm_name() must give the app's tier 0; NORM_SQL tier 0 and LOOSE_SQL tier 2;
# and the record must be of THESE two strings. Before this the Python turned a curly apostrophe into a space ("farmer s carry") and dropped
# an accented letter ("caf"), so the checker and the phone disagreed about which card is which.
spec_cp = importlib.util.spec_from_file_location('check_program_mod', CHECK)
cp_mod = importlib.util.module_from_spec(spec_cp); spec_cp.loader.exec_module(cp_mod)
spec_ncs = importlib.util.spec_from_file_location('name_cases_sql_mod', os.path.join(REPO, 'scripts', 'name_cases_sql.py'))
ncs_mod = importlib.util.module_from_spec(spec_ncs); spec_ncs.loader.exec_module(ncs_mod)
cases = json.load(open(os.path.join(REPO, 'scripts', 'name_cases.json'), encoding='utf-8'))
def python_problems(norm, cases):
    return [f"norm_name({n!r}) = {norm(n)!r}, the app's tier 0 is {v[0]!r}" for n, v in cases['variants'].items() if norm(n) != v[0]]
def sql_problems(cases, sha):
    s = cases.get('sql')
    if not s: return ['no SQL record: run python scripts/name_cases_sql.py and record the answer']
    bad = []
    if s.get('sha') != sha:
        bad.append(f"NORM_SQL or LOOSE_SQL changed since the record was made (record {s.get('sha')}, strings {sha}): redo it with python scripts/name_cases_sql.py")
    for n, v in cases['variants'].items():
        row = (s.get('rows') or {}).get(n)
        if row != [v[0], v[2]]: bad.append(f"the SQL gave {row!r} for {n!r}; the app's tiers 0 and 2 are {[v[0], v[2]]!r}")
    return bad
sha_now = ncs_mod.sql_sha(cp_mod)
expect('the shared name cases are a real corpus (a hundred names, the curly apostrophe among them)',
       len(cases['variants']) >= 100 and cases['variants'].get('Farmer\u2019s Carry', [None])[0] == 'farmers carry', len(cases['variants']))
expect("norm_name() gives the app's tier 0 for every shared name", not python_problems(cp_mod.norm_name, cases), '\n'.join(python_problems(cp_mod.norm_name, cases)[:6]))
expect("the recorded SQL answers equal the app's tiers 0 and 2, and are of the current NORM_SQL and LOOSE_SQL", not sql_problems(cases, sha_now), '\n'.join(sql_problems(cases, sha_now)[:6]))
# and the test fails when they drift
import re as _re, unicodedata as _ud
def old_norm_name(s): return _re.sub(r'\s+', ' ', _re.sub(r"[^a-z0-9]+", ' ', str(s or '').lower().replace("'", ''))).strip()
expect('the old norm_name (no accent fold, a curly apostrophe becomes a space) is caught', any('Farmer' in p for p in python_problems(old_norm_name, cases)), '')
expect('a norm_name that keeps dashes as spaces is caught', any('Half' in p for p in python_problems(lambda s: _re.sub(r'\s+', ' ', _re.sub(r"[^a-z0-9]+", ' ', _ud.normalize('NFKD', str(s or '').lower()).encode('ascii', 'replace').decode('ascii').replace('?', ' ').replace("'", ''))).strip(), cases)), '')
expect('a changed NORM_SQL or LOOSE_SQL with the old record is caught', any('changed since the record' in p for p in sql_problems(cases, 'deadbeefdeadbeef')), '')
expect('a name added with no SQL row is caught', any('Brand New Name' in p for p in sql_problems({'variants': dict(cases['variants'], **{'Brand New Name': ['brand new name'] * 4}), 'sql': cases['sql']}, sha_now)), '')
bad_rows = dict(cases['sql']['rows']); bad_rows['Goblet Squat'] = ['goblet squats', 'goblet squat']
expect('a recorded answer that differs from the app is caught', any('Goblet Squat' in p for p in sql_problems({'variants': cases['variants'], 'sql': dict(cases['sql'], rows=bad_rows)}, sha_now)), '')

# ── 12. added 2026-10-17 (a cycle's review): last cycle in chips, the week's contacts, a Because on an item ──
# Last cycle in the old chips[] format had no rx, so every card timed as one 30-s set (one athlete's days modelled
# 18-23 min against 53-90 logged) and the ratio was thrown away. chips.js's converter reads those cards now.
PREV_CHIPS = {"cci": 0, "days": [
  {"id": 1, "blocks": [
    {"t": "Activation & Prep", "x": [
      {"n": "Rowing", "type": "simple", "chips": [{"label": "×5 min"}]},
      {"n": "Hip Prep", "type": "circuit", "rounds": "×2 Rounds",
       "items": [{"n": "Glute Bridge", "detail": "×12"}, {"n": "Bird Dog", "detail": "×8 Each Side"}]}]},
    {"t": "Primary", "x": [{"n": "Barbell Back Squat", "type": "standard", "rs": 150,
                            "chips": [{"label": "4 Sets"}, {"label": "×6"}, {"label": "RPE 7"}, {"label": "Tempo 3-0-1-0"}]}]},
    {"t": "Accessory", "x": [
      {"n": "Dead Bug", "type": "standard", "rs": 45,
       "chips": [{"label": "3 Sets"}, {"label": "×8 Each Side"}, {"label": "RPE 7"}, {"label": "Tempo 2-0-2-0"}]},
      {"n": "Side Plank", "type": "standard", "chips": [{"label": "3 Sets"}, {"label": "×30s Each Side"}, {"label": "Rest 45s"}]}]}]},
  {"id": 2, "blocks": [
    {"t": "Primary", "x": [{"n": "Lat Pulldown", "type": "standard", "rs": 90,
                            "chips": [{"label": "4 Sets"}, {"label": "×8"}, {"label": "RPE 8"}, {"label": "Tempo 3-0-1-0"}]}]},
    {"t": "Finisher", "x": [{"n": "Engine", "type": "circuit", "rounds": "×3 Rounds", "chips": [{"label": "Rest 60s"}],
                             "items": [{"n": "Kettlebell Swing", "detail": "×15"}, {"n": "Farmer's Carry", "detail": "20 m"}]}]}]}]}
out = run(BASE, ctx=[{"spine": SB, "prev": PREV_CHIPS, "ledger": None, "minutes": {"1": 38, "2": 24}}])
if HAVE_NODE:
    expect('chips: last cycle in chips is read, and its ratio is used', has(out, 'INFO', '7 old chips cards read through chips.js')
           and 'real ≈ ×' in out and 'too far off' not in out, out)
    expect('chips: the rests, sets, reps and rounds count (D1 is not one 30-s set a card)', 'D1 37→38' in out and 'D2 18→24' in out, out)
else:
    expect('chips: with no node, it says why there is no ratio', has(out, 'WARN', 'node could not run assets/js/chips.js to read it'), out)
out = run(BASE, ctx=[{"spine": SB, "prev": PREV_T, "ledger": None, "minutes": {"1": 15, "2": 12}}])
expect('chips: an rx cycle says nothing about chips', 'old chips card' not in out and 'real ≈ ×' in out, out)
expect("--spine-sql: last cycle's restSec is asked for (a legacy card's rest lives there)", "'rs', e->'restSec'" in sql, sql[-1500:])

# The week's contacts and throws, counted (a run told Amir 100 contacts for a programme with 94).
SBC = SB + "\n" + "\n".join([
  "box-jump|approved|true|power|jump|plyometric|box|Box Jump||quads:0.5,glutes:0.5|moderate",
  "pogo-hop|approved|true|power|jump|plyometric|floor|Pogo Hop||calves:0.5|isolation",
  "snap-down|approved|true|power|jump|landing|floor|Snap Down||quads:0.5|isolation",
  "jump-rope|approved|true|engine|conditioning|plyometric|rope|Jump Rope||calves:0.5|moderate",
  "medicine-ball-rotational-throw|approved|true|rotation|throw|none|medicine ball;wall|Medicine Ball Rotational Throw||core:0.5|moderate"])
d = copy.deepcopy(BASE)
d['workouts']['days'][0]['blocks'][0]['exercises'][1] = {"type": "circuit", "name": "Lower Primer", "rx": {"rounds": 2, "rest": 30},
    "items": [{"name": "Glute Bridge", "exId": "glute-bridge", "rx": {"reps": 12}}, {"name": "Pogo Hop", "exId": "pogo-hop", "rx": {"reps": 10}}]}
d['workouts']['days'][0]['blocks'].insert(1, {"title": "Power", "exercises": [
    {"type": "standard", "name": "Box Jump", "exId": "box-jump", "rx": {"sets": 3, "reps": 5, "rest": 90}},
    {"type": "standard", "name": "Snap Down", "exId": "snap-down", "rx": {"sets": 2, "reps": 4, "side": True, "rest": 60}}]})
d['workouts']['days'][1]['blocks'].insert(1, {"title": "Power", "exercises": [
    {"type": "standard", "name": "Medicine Ball Rotational Throw", "exId": "medicine-ball-rotational-throw", "rx": {"sets": 3, "reps": 5, "side": True, "rest": 60}},
    {"type": "circuit", "name": "Jump Pair", "rx": {"rounds": 3, "rest": 75, "rpe": 7},
     "items": [{"name": "Box Jump", "exId": "box-jump", "rx": {"reps": 4}}, {"name": "Jump Rope", "exId": "jump-rope", "rx": {"time": "60s"}}]}]})
out = run(d, ctx=[{"spine": SBC, "prev": None, "ledger": None}])
line = next((l for l in out.splitlines() if 'plyometric contacts' in l), '')
expect('contacts: sets × reps, ×2 a side, an item times its rounds, per day', 'plyometric contacts 63 (D1 51 · D2 12)' in line, out)
expect('contacts: throws come from the pattern', 'throws 30 (D2 30)' in line, line)
expect('contacts: a timed dose is named, not guessed', 'not counted, dosed in time or distance: Jump Rope (D2)' in line, line)
expect('contacts: a programme with none prints no line', 'plyometric contacts' not in run(BASE, ctx=CTX))

# A Because on a circuit item never shows: the app reads `why` only on a card of its own.
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][0]['exercises'][1]['items'][0]['why'] = {"src": "cycle", "text": "Your hips got stronger."}
expect('why: one on a circuit item warns', has(run(d, ctx=CTX), 'WARN', 'Glute Bridge why: it sits on an item of Lower Primer'))
SPEC_ITEM = """bans: -
---
DAY 1 — Lower
SECTION: Power
Jump Pair | role: circuit | rounds: 3 | rest: 75s | RPE: 7
  Box Jump — reps: 5 | why_flag: cycle — the next rung
  Pogo Hop — reps: 10
    why_flag: body/ankle — stiffer ankles first
  Snap Down — reps: 4 | why_flag: [none]
SECTION: Primary
Barbell Back Squat | role: primary
sets: 4 | reps: 6 | RPE: 8 | rest: 150s
why_flag: cycle — up from 6 reps
"""
out = run(BASE, '--stage', 'build', spec=SPEC_ITEM, ctx=CTX)
expect('why_flag: on an item, the build check warns with its spec line', has(out, 'WARN', 'spec line 6: Day 1 · Box Jump (in Jump Pair)')
       and has(out, 'WARN', 'spec line 8: Day 1 · Pogo Hop (in Jump Pair)'), out)
expect('why_flag: a placeholder on an item and one on a card do not warn', 'Snap Down (in' not in out and 'Barbell Back Squat (in' not in out, out)

# ── kit_has() on its own (2026-10-18): alternatives, plurals, what a full gym covers ──────────
FG = 'full gym'
expect('kit_singular: handles, plates, benches, batteries, press, glass',
       [cp_mod.kit_singular(w) for w in ('handles', 'plates', 'benches', 'batteries', 'press', 'glass', 'bands', 'boxes')]
       == ['handle', 'plate', 'bench', 'battery', 'press', 'glass', 'band', 'box'])
expect('kit_has: "strap or handles" is covered by a full gym, by "handles", by "strap", by "handle"',
       all(cp_mod.kit_has(k, 'strap or handles') for k in (FG, 'home: handles', 'home: a strap', 'home: handle')))
expect('kit_has: "strap or handles" is not covered by a list with neither', not cp_mod.kit_has('home gym: dumbbells, bench', 'strap or handles'))
expect('kit_has: "dumbbells or kettlebells" is covered by either alone and by a full gym',
       all(cp_mod.kit_has(k, 'dumbbells or kettlebells') for k in ('dumbbells', 'kettlebell', 'two kettlebells', FG)))
expect('kit_has: "wall or rail" is covered by a full gym, and a wall is free', cp_mod.kit_has(FG, 'wall or rail') and cp_mod.kit_has('bands only', 'wall or rail'))
expect('kit_has: three alternatives, any one will do', cp_mod.kit_has('rings', 'bar or rings or rope') and not cp_mod.kit_has('bands', 'bar or rings or rope'))
expect('kit_has: a full gym covers dumbbells, kettlebells, a sled and a rail on their own',
       all(cp_mod.kit_has(FG, i) for i in ('dumbbell', 'dumbbells', 'kettlebell', 'sled', 'rail', 'plates', 'handles')))
expect('kit_has: a full gym still assumes no trap bar, no EZ bar, no air bike',
       not any(cp_mod.kit_has(FG, i) for i in ('trap bar', 'ez bar', 'air bike')))
expect('kit_has: a trap bar is not saved by an alternative that is not on the list', not cp_mod.kit_has(FG, 'trap bar or ez bar'))
expect('kit_has: without a full gym a home list does not cover a sled', not cp_mod.kit_has('home gym: dumbbells, bench, bands', 'sled'))
expect('kit_has: an old match still works (a plural on the list, a multi-word item)',
       cp_mod.kit_has('dumbbells, leg curl machines', 'leg curl machine') and cp_mod.kit_has('medicine ball', 'medicine ball'))

# ── 13. added 2026-10-18: VOL-11 re-entry, a first cycle back after 3+ weeks off ──────────
RE = copy.deepcopy(BASE); RE['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['reps'] = 5  # a weighted 4 x 5 squat
RE['workouts']['days'][1]['blocks'].append({"title": "Core", "exercises": [ex("Dead Bug", "dead-bug", sets=3, reps=6, rpe=7, rest=60)]})
RESPEC = "bans: -\nreentry: 10 of 20 sessions, then 22 days off\n"
out = run(RE, ctx=CTX, spec=RESPEC)
expect('VOL-11 re-entry: a weighted 4 x 5 fails and names the re-entry', has(out, 'FAIL', 'Barbell Back Squat: 5 reps. A first cycle back after 3+ weeks off (re-entry: 10 of 20 sessions')
       and has(out, 'FAIL', '[VOL-11]'), out)
expect('VOL-11 re-entry: a bodyweight Dead Bug at 6 stays exempt', has(out, 'INFO', 'Dead Bug: 6 reps, not a weighted lift') and not has(out, 'FAIL', 'Dead Bug'), out)
expect("VOL-11 re-entry: none of --new's other checks (no first-week note asked)", not has(out, 'FAIL', 'needs a week 1 note') and not has(out, 'INFO', 'new-athlete rules apply'), out)
out = run(RE, ctx=CTX, spec="bans: -\n")
expect('VOL-11: no reentry line, a returning 4 x 5 passes', not has(out, 'FAIL', '[VOL-11]'), out)
expect("VOL-11: 'reentry: -' is no re-entry", not has(run(RE, ctx=CTX, spec="bans: -\nreentry: -\n"), 'FAIL', '[VOL-11]'))
expect('VOL-11: --reentry on the command line does the same', has(run(RE, '--reentry', ctx=CTX, spec="bans: -\n"), 'FAIL', 're-entry: --reentry'))
d = flag(copy.deepcopy(RE), 0, 1, 0); d['workouts']['days'][0]['blocks'][1]['exercises'][0]['rx']['reps'] = 8
out = run(d, ctx=CTX, spec=RESPEC)
expect('VOL-11 re-entry: a 5RM retest flag fails', has(out, 'FAIL', 'a 5RM retest in a first cycle back'), out)
expect('VOL-11 re-entry: a bare flag (the 5RM default) fails', has(run(flag(copy.deepcopy(d), 0, 1, 0, True), ctx=CTX, spec=RESPEC), 'FAIL', 'a 5RM retest in a first cycle back'))
expect('VOL-11 re-entry: an 8RM retest flag passes', not has(run(flag(copy.deepcopy(d), 0, 1, 0, '8RM'), ctx=CTX, spec=RESPEC), 'FAIL', '[VOL-11'))
expect('VOL-11: a 5RM flag outside re-entry is fine', not has(run(d, ctx=CTX, spec="bans: -\n"), 'FAIL', 'retest in a first cycle back'))
d = copy.deepcopy(RE); d['currentCycleIndex'] = 0
out = run(d, ctx=CTX)
expect('VOL-11 --new unchanged: the new-athlete message and the first-week note', has(out, 'FAIL', "A new athlete's first cycle has no weighted exercise under 8 reps")
       and has(out, 'FAIL', 'needs a week 1 note'), out)
expect('VOL-11 --new unchanged: a flag in a first cycle is still TST-5', has(run(flag(d, 0, 1, 0, '8RM'), ctx=CTX), 'FAIL', 'retest flag in a first cycle'))

# ── an optional day (2026-11-18): shown and logged, never one of the week's plan days, so never in a weekly number ──
def with_extra_day(optional):
    d = copy.deepcopy(BASE)
    day = {"id": 3, "title": "Zone 2", "blocks": [{"title": "Primary", "exercises": [
        {"type": "standard", "name": "Barbell Back Squat", "exId": "barbell-back-squat", "rx": {"sets": 8, "reps": 6, "rpe": 7, "tempo": "3-0-1-0", "rest": 150}}]}]}
    if optional is not None: day["optional"] = optional
    d['workouts']['days'].append(day)
    return d
out = run(with_extra_day(None), '--floor', ctx=CTX)
expect('a third plan day with 8 squat sets lifts quads over the floor', not has(out, 'FAIL', 'quads') , out)
out = run(with_extra_day(True), '--floor', ctx=CTX)
expect('the same day marked optional counts toward no floor: quads stays at 4', has(out, 'FAIL', 'quads 4 sets/week: under the floor'), out)
expect('an optional day is named in an INFO line', has(out, 'INFO', 'optional: Day 3'), out)
expect('an optional day passes the structure checks', not has(out, 'FAIL', 'Day 3: optional'), out)
expect('optional must be true or absent', has(run(with_extra_day("yes"), ctx=CTX), 'FAIL', 'Day 3: optional is'))
d = copy.deepcopy(BASE)
for x in d['workouts']['days']: x['optional'] = True
expect('every day optional fails: no week could ever be held', has(run(d, ctx=CTX), 'FAIL', 'every day is optional'))
expect('no optional day: no optional line', not has(run(BASE, ctx=CTX), 'INFO', 'optional: Day'))

# ── Every text in both languages (COM-1, 2026-11-20: English in the field, Farsi in <key>_fa, for every athlete) ──
def twin_case(note=None, note_fa=None, lang='en', outcomes=None, outcomes_fa=None):
    d = copy.deepcopy(BASE)
    d.setdefault('athlete', {})['lang'] = lang
    ex = next(e for day in d['workouts']['days'] for b in day['blocks'] for e in b.get('exercises') or [] if e.get('type') != 'circuit')
    for k, v in (('note', note), ('note_fa', note_fa)):
        if v is None: ex.pop(k, None)
        else: ex[k] = v
    if outcomes is not None:
        m = d['cycles'][d.get('currentCycleIndex') or 0].setdefault('message', {})
        m['outcomes'] = outcomes
        if outcomes_fa is not None: m['outcomes_fa'] = outcomes_fa
    return d, ex['name']
def twin_warn(out, frag):
    return any(l.startswith('WARN') and 'COM-1' in l and frag in l for l in out.splitlines())
EN, FA_ = 'Start at 40 kg and let set 1 decide.', 'با ۴۰ کیلو شروع کن و بذار ست اول تصمیم بگیره.'
d, nm = twin_case(EN)
expect('an English note with no twin warns, whatever athlete.lang (en)', twin_warn(run(d, ctx=CTX), f"{nm}.note"))
d, nm = twin_case(EN, lang='fa')
expect('and for a Farsi athlete too', twin_warn(run(d, ctx=CTX), f"{nm}.note"))
d, nm = twin_case(EN, FA_)
expect('a note with its Farsi twin: not named', not twin_warn(run(d, ctx=CTX), f"{nm}.note"))
d, nm = twin_case(EN, 'Start at 40 kg.')
expect('a twin with no Farsi letters warns', twin_warn(run(d, ctx=CTX), 'no Farsi letters'))
d, nm = twin_case(FA_, FA_)
expect('Farsi in the English field warns', twin_warn(run(d, ctx=CTX), 'Farsi in the English field'))
d, nm = twin_case(None, FA_)
expect('a twin with no English beside it warns', twin_warn(run(d, ctx=CTX), 'no English beside it'))
d, nm = twin_case(EN, FA_, outcomes=['A', 'B'], outcomes_fa=['الف'])
expect('a list twin of another length warns', twin_warn(run(d, ctx=CTX), 'a list twins a list of the same length'))

# ── Weekly doses (course move, step 2: rx.weeks, day.weeks, cycles[n].days; SCHEMA.md) ──
def weekly_case():
    """BASE (a five-week cycle) with a squat that changes from week to week and a day-2 slot with a week-4 variant."""
    d = copy.deepcopy(BASE)
    days = d['workouts']['days']
    days[0]['blocks'][1]['exercises'][0]['rx']['weeks'] = {"2": {"rpe": 7}, "3": {"reps": 5, "rpe": 8}, "4": {"sets": 2, "rpe": 7}}
    v1 = days[1]; v1['weeks'] = [1, 2, 3, 5]
    v2 = copy.deepcopy(v1); v2['weeks'] = [4]
    v2['blocks'][1]['exercises'][0]['rx'] = {"sets": 2, "reps": 8, "rpe": 7, "tempo": "3-0-1-0", "rest": 90}
    days.append(v2)
    return d
out = run(weekly_case(), ctx=CTX)
expect('a sound weekly programme: nothing fails', not any(l.startswith('FAIL') for l in out.splitlines()), out)
expect('...and says it ran every week', has(out, 'INFO', 'weekly doses: the cycle runs 5 weeks'), out)
expect('...a number that differs between weeks wears its weeks', has(out, 'INFO', '[week 4] quads') or has(out, 'INFO', '[weeks 1-3, 5] quads') or has(out, 'INFO', '[weeks 1-3') , out)
# A programme with none of the fields is checked as it always was: no weekly line, no week tags.
out = run(BASE, ctx=CTX)
expect('a programme with no weekly fields: no weekly line and no [week] tag', not has(out, 'INFO', 'weekly doses') and '[week' not in out, out)
# rx.weeks
def with_weeks(w, ex=(0, 1, 0)):
    d = weekly_case(); d['workouts']['days'][ex[0]]['blocks'][ex[1]]['exercises'][ex[2]]['rx']['weeks'] = w; return d
expect('rx.weeks: a week the cycle does not have', has(run(with_weeks({"6": {"rpe": 7}}), ctx=CTX), 'FAIL', 'rx.weeks key \'6\''))
expect('rx.weeks: a key that is not a number', has(run(with_weeks({"two": {"rpe": 7}}), ctx=CTX), 'FAIL', 'rx.weeks key \'two\''))
expect('rx.weeks: not an object', has(run(with_weeks([1, 2]), ctx=CTX), 'FAIL', 'rx.weeks is [1, 2]'))
expect('rx.weeks: a week that is not an object', has(run(with_weeks({"2": 7}), ctx=CTX), 'FAIL', 'rx.weeks[2] must be an object'))
expect('rx.weeks: a field that is not an rx field', has(run(with_weeks({"2": {"name": "Squat"}}), ctx=CTX), 'FAIL', 'rx.weeks[2] has name'))
expect('rx.weeks: weeks inside a week', has(run(with_weeks({"2": {"weeks": {}}}), ctx=CTX), 'FAIL', 'rx.weeks[2] has weeks'))
out = run(with_weeks({"4": {"rpe": 5}}), ctx=CTX)
expect("a week's merged rx passes every base rule: RPE under 6 in week 4 fails, tagged", has(out, 'FAIL', '[week 4] [CHP-4]') or has(out, 'FAIL', '[week 4]'), out)
out = run(with_weeks({"3": {"time": "30s"}}), ctx=CTX)
expect('...two doses once merged (reps + time in week 3) fail, tagged', has(out, 'FAIL', '[week 3] [CHP-5]') and has(out, 'FAIL', 'two doses'), out)
out = run(with_weeks({"4": {"sets": 5}}), ctx=CTX)
expect('...five sets in week 4 fail the 4-set cap (VOL-8), tagged', has(out, 'FAIL', '[week 4] [VOL-8]'), out)
out = run(with_weeks({"2": {"rpe": 7}}, (1, 0, 0)) if False else with_weeks({"2": {"rounds": 3}}, (0, 0, 1)), ctx=CTX)
expect('rx.weeks on a circuit is read (rounds)', not has(out, 'FAIL', 'rx.weeks'), out)
d = weekly_case(); d['workouts']['days'][0]['blocks'][0]['exercises'][1]['items'][0]['rx']['weeks'] = {"3": {"reps": 15}}
expect('rx.weeks on a circuit item is read', not has(run(d, ctx=CTX), 'FAIL', 'rx.weeks'))
d['workouts']['days'][0]['blocks'][0]['exercises'][1]['items'][0]['rx']['weeks'] = {"9": {"reps": 15}}
expect('...and checked there', has(run(d, ctx=CTX), 'FAIL', "Glute Bridge: rx.weeks key '9'"))
# day.weeks
def with_day_weeks(w, i=1):
    d = weekly_case(); d['workouts']['days'][i]['weeks'] = w; return d
expect('day.weeks: not a list', has(run(with_day_weeks('1-3'), ctx=CTX), 'FAIL', "weeks is '1-3'"))
expect('day.weeks: a week twice', has(run(with_day_weeks([1, 1, 2, 3, 5]), ctx=CTX), 'FAIL', 'names a week twice'))
expect('day.weeks: a week the cycle does not have', has(run(with_day_weeks([1, 2, 3, 5, 6]), ctx=CTX), 'FAIL', 'the cycle runs 5 weeks'))
expect('day.weeks: week 0', has(run(with_day_weeks([0, 1, 2, 3, 5]), ctx=CTX), 'FAIL', 'the cycle runs 5 weeks'))
expect('day.weeks: two variants of one id in the same week', has(run(with_day_weeks([1, 2, 3, 4, 5]), ctx=CTX), 'FAIL', 'both run in week 4'))
d = weekly_case(); del d['workouts']['days'][2]['weeks']
expect('day.weeks: a shared id with one copy that names no weeks', has(run(d, ctx=CTX), 'FAIL', 'share this id and not every one says its weeks'))
d = weekly_case(); d['workouts']['days'][1]['weeks'] = [1, 2, 3]
expect('day.weeks: a week with no copy of a plan day (week 5)', has(run(d, ctx=CTX), 'FAIL', 'week 5 has no Day 2'))
d = weekly_case(); d['workouts']['days'][2]['optional'] = True
expect('day.weeks: variants that disagree on optional', has(run(d, ctx=CTX), 'FAIL', 'variants disagree on `optional`'))
d = weekly_case(); d['workouts']['days'] = [x for x in d['workouts']['days'] if x['id'] == 2][:1]; d['workouts']['days'][0]['weeks'] = [1, 2, 3, 5]
expect('day.weeks: a week with no plan day at all', has(run(d, ctx=CTX), 'FAIL', 'week 4 has no plan day'))
# The weekly numbers are counted on each week's plan: a variant is never added to the day it replaces.
out = run(weekly_case(), ctx=CTX)
expect("each week's day load is counted on that week's plan (week 4 has the lighter day-2 variant)", has(out, 'INFO', '[week 4] day load') and has(out, 'INFO', '[weeks 1-3, 5] day load'), out)
d = weekly_case()
out = run(d, '--floor', ctx=CTX)
expect('the floor is held in every week, the week that falls under it named', has(out, 'FAIL', '[week') and has(out, 'FAIL', 'under the floor of 10'), out)
# cycles[n].days: the same day rules, per cycle
def cycle_days_case(days, i=0):
    d = copy.deepcopy(BASE); d['cycles'][i]['days'] = days; return d
good = [{"id": 1, "blocks": [{"title": "Primary", "exercises": [{"type": "standard", "name": "Goblet Squat", "exId": "goblet-squat", "rx": {"sets": 3, "reps": 8, "rpe": 7, "rest": 90, "weeks": {"3": {"reps": 10}}}}]}]}]
out = run(cycle_days_case(copy.deepcopy(good)), ctx=CTX)
expect('cycles[n].days: a sound block passes', not has(out, 'FAIL', 'cycle 1 days'), out)
bad = copy.deepcopy(good); bad[0]['blocks'][0]['exercises'][0]['rx']['time'] = '30s'
expect('cycles[n].days: its rx rules are held (two doses)', has(run(cycle_days_case(bad), ctx=CTX), 'FAIL', 'cycle 1 days: [CHP-5]'))
bad = copy.deepcopy(good); bad[0]['weeks'] = [1, 9]
expect('cycles[n].days: its day.weeks rules are held', has(run(cycle_days_case(bad), ctx=CTX), 'FAIL', 'cycle 1 days: Day 1: weeks [1, 9]'))
bad = copy.deepcopy(good); bad[0]['blocks'][0]['exercises'][0]['rx']['weeks'] = {"7": {"reps": 10}}
expect('cycles[n].days: its rx.weeks rules are held', has(run(cycle_days_case(bad), ctx=CTX), 'FAIL', "cycle 1 days: Day 1"))
expect('cycles[n].days: not a list', has(run(cycle_days_case('x'), ctx=CTX), 'FAIL', 'cycle 1 days: must be a list of days'))
# resolve_week(): the Python copy of the two JS ones (check_twins.js section 13 pins the same answers).
_spec = importlib.util.spec_from_file_location('check_program_mod', CHECK); _cp = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_cp)
_w = {"workouts": {"days": [
    {"id": 1, "weeks": [1, 2, 3], "blocks": [{"exercises": [{"name": "Squat", "rx": {"sets": 3, "reps": 8, "rpe": 6, "rest": 120, "weeks": {"2": {"rpe": 7}, "3": {"reps": 6, "rpe": 8}, "4": {"sets": 1, "reps": "RM", "rpe": 10}}}}]}]},
    {"id": 1, "weeks": [4], "blocks": [{"exercises": [{"name": "Squat test", "rx": {"sets": 1, "reps": "RM"}}]}]},
    {"id": 2, "blocks": [{"exercises": [{"type": "circuit", "name": "C", "rx": {"rounds": 2, "rest": 30, "weeks": {"3": {"rounds": 3}}}, "items": [{"name": "Jump", "rx": {"reps": 5, "weeks": {"3": {"reps": 6}}}}]}]}]}]}}
_at = lambda wk: _cp.resolve_week(_w, wk)['workouts']['days']
expect('resolve_week: week 3 is the base rx plus weeks[3], `weeks` gone', _at(3)[0]['blocks'][0]['exercises'][0]['rx'] == {"sets": 3, "reps": 6, "rpe": 8, "rest": 120})
expect('resolve_week: week 1 is the base rx; weeks are not cumulative (week 2 has no week-3 reps)', _at(1)[0]['blocks'][0]['exercises'][0]['rx'] == {"sets": 3, "reps": 8, "rpe": 6, "rest": 120} and _at(2)[0]['blocks'][0]['exercises'][0]['rx'] == {"sets": 3, "reps": 8, "rpe": 7, "rest": 120})
expect('resolve_week: the week-4 day replaces the weeks 1-3 day under the same id', [d['blocks'][0]['exercises'][0]['name'] for d in _at(4)] == ['Squat test', 'C'] and [d['blocks'][0]['exercises'][0]['name'] for d in _at(3)] == ['Squat', 'C'])
expect('resolve_week: a circuit and its item take their week', (_at(3)[1]['blocks'][0]['exercises'][0]['rx'], _at(3)[1]['blocks'][0]['exercises'][0]['items'][0]['rx']) == ({"rounds": 3, "rest": 30}, {"reps": 6}))
expect('resolve_week: the source is not touched, and a programme with no weekly fields comes back as the same object', 'weeks' in json.dumps(_w) and _cp.resolve_week(BASE, 3) is BASE)

# ── The course's fields (course move, step 3: versions, place, minutes, forWhom, addonGuide, rx.side, rx.roundName, alt, block minutes) ──
def versions_case():
    """BASE in two versions: Day 1 for 16 and over, its under-16 twin under the same id, Day 2 for both."""
    d = copy.deepcopy(BASE); d['versions'] = ['adult', 'u16']
    days = d['workouts']['days']; days[0]['versions'] = ['adult']
    u = copy.deepcopy(days[0]); u['versions'] = ['u16']
    u['blocks'][1]['exercises'][0] = {"type": "standard", "name": "Goblet Squat", "exId": "goblet-squat", "rx": {"sets": 3, "reps": 8, "rpe": 7, "tempo": "3-0-1-0", "rest": 90}}
    days.append(u)
    return d
out = run(versions_case(), ctx=CTX)
expect('a sound programme in two versions: nothing fails, and it says it ran each', not any(l.startswith('FAIL') for l in out.splitlines()) and has(out, 'INFO', 'versions: every check below ran once for each of adult, u16'), out)
expect('...a line true of one version wears it', '[version u16]' in out or '[version adult]' in out, out)
expect('a programme with no versions: no version line, no [version] tag', not has(run(BASE, ctx=CTX), 'INFO', 'versions:') and '[version' not in run(BASE, ctx=CTX))
d = versions_case(); d['versions'] = ['adult']
expect('versions: one alone fails', has(run(d, ctx=CTX), 'FAIL', 'versions is'))
d = versions_case(); d['versions'] = ['adult', 'teen']
expect('versions: an unknown version fails', has(run(d, ctx=CTX), 'FAIL', 'versions is'))
d = versions_case(); d['athlete']['version'] = 'teen'
expect('athlete.version not on the list fails', has(run(d, ctx=CTX), 'FAIL', "athlete.version is 'teen'"))
d = versions_case(); d['workouts']['days'][2]['versions'] = ['u15']
expect("a day's versions outside the programme's fails", has(run(d, ctx=CTX), 'FAIL', "Day 1: versions is ['u15']"))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['versions'] = ['u16']
expect('versions on a day of a programme that names none fails', has(run(d, ctx=CTX), 'FAIL', 'the programme names none'))
d = versions_case()
for x in d['workouts']['days']: x['versions'] = ['adult']
expect('a version left with no plan day fails', has(run(d, ctx=CTX), 'FAIL', 'version u16: no plan day'))
d = versions_case(); d['workouts']['days'][1]['blocks'][1]['exercises'].append({"type": "standard", "name": "Chest-Supported Dumbbell Row", "exId": "chest-supported-dumbbell-row", "versions": ["u16"], "rx": {"sets": 3, "reps": 10, "rpe": 7, "tempo": "3-0-1-0", "rest": 90}})
expect('an exercise for one version is checked in that version only', not any(l.startswith('FAIL') for l in run(d, ctx=CTX).splitlines()))
_v = _cp.resolve_version(versions_case(), 'u16')
expect('resolve_version: the u16 day replaces the adult one under the same id, `versions` gone, athlete.version set',
       [x['blocks'][1]['exercises'][0]['name'] for x in _v['workouts']['days']] == ['Lat Pulldown', 'Goblet Squat'] and 'versions' not in json.dumps(_v) and _v['athlete']['version'] == 'u16')
expect('resolve_version: no versions, the same object', _cp.resolve_version(BASE, 'u16') is BASE)
# place, minutes, forWhom, addonGuide, block minutes
def course_day(**kw):
    d = copy.deepcopy(BASE); d['workouts']['days'][0].update(kw); return d
expect('place and minutes on a day pass', not any(l.startswith('FAIL') for l in run(course_day(place='court', minutes=60), ctx=CTX).splitlines()))
expect('an unknown place fails', has(run(course_day(place='pool'), ctx=CTX), 'FAIL', "place is 'pool'"))
expect('minutes that are not a whole number fail', has(run(course_day(minutes='45 min'), ctx=CTX), 'FAIL', "minutes is '45 min'"))
expect('forWhom on a plan day warns', has(run(course_day(forWhom='For a sore shoulder', forWhom_fa='برای شانهٔ دردناک'), ctx=CTX), 'WARN', 'forWhom on a plan day'))
out = run(course_day(optional=True, forWhom='For a sore shoulder'), ctx=CTX)
expect('forWhom on an optional day passes, and its Farsi twin is asked for (COM-1)', not has(out, 'FAIL', 'forWhom') and has(out, 'WARN', 'forWhom'), out)
d = copy.deepcopy(BASE); d['cycles'][1]['addonGuide'] = {"text": "Tennis 3 days or more: 1 extra at most."}
expect('an addonGuide with no optional day warns', has(run(d, ctx=CTX), 'WARN', 'an addonGuide with no optional day'))
d['cycles'][1]['addonGuide'] = "Tennis 3 days: 1 extra."
expect('an addonGuide that is not {text} fails', has(run(d, ctx=CTX), 'FAIL', 'addonGuide must be'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][0]['minutes'] = 10
expect("a warm-up's minutes pass", not has(run(d, ctx=CTX), 'FAIL', 'block minutes') and not has(run(d, ctx=CTX), 'WARN', 'minutes on a block'))
d['workouts']['days'][0]['blocks'][1]['minutes'] = 20
expect('minutes on a block that is not a warm-up warn', has(run(d, ctx=CTX), 'WARN', 'minutes on a block that is not a warm-up'))
d['workouts']['days'][0]['blocks'][0]['minutes'] = 90
expect('a warm-up of 90 minutes fails', has(run(d, ctx=CTX), 'FAIL', 'block minutes is 90'))
# rx.side, rx.roundName, alt
def sq(**kw):
    d = copy.deepcopy(BASE); ex = d['workouts']['days'][0]['blocks'][1]['exercises'][0]
    for k, v in kw.items():
        if k == 'rx': ex['rx'].update(v)
        else: ex[k] = v
    return d
expect('rx.side "leg" and "arm" pass', not has(run(sq(rx={'side': 'leg'}), ctx=CTX), 'FAIL', 'rx.side') and not has(run(sq(rx={'side': 'arm'}), ctx=CTX), 'FAIL', 'rx.side'))
expect('rx.side "foot" fails', has(run(sq(rx={'side': 'foot'}), ctx=CTX), 'FAIL', "rx.side is 'foot'"))
expect('rx.roundName on a card that is not a circuit fails', has(run(sq(rx={'roundName': 'game'}), ctx=CTX), 'FAIL', 'not a circuit'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][0]['exercises'][1]['rx']['roundName'] = 'game'
expect('rx.roundName "game" on a circuit passes', not has(run(d, ctx=CTX), 'FAIL', 'roundName'))
d['workouts']['days'][0]['blocks'][0]['exercises'][1]['rx']['roundName'] = 'Games'
expect('rx.roundName off the list fails', has(run(d, ctx=CTX), 'FAIL', "rx.roundName is 'Games'"))
expect('alt with a name and an exId passes', not has(run(sq(alt={"name": "Goblet Squat", "exId": "goblet-squat"}), ctx=CTX), 'FAIL', 'alt'))
expect('alt with no exId warns (CUE-7)', has(run(sq(alt={"name": "Goblet Squat"}), ctx=CTX), 'WARN', 'has no exId'))
expect('alt naming the same lift fails', has(run(sq(alt={"name": "Barbell Back Squat", "exId": "barbell-back-squat"}), ctx=CTX), 'FAIL', 'alt names the same lift'))
expect('alt that is a string fails', has(run(sq(alt="Goblet Squat"), ctx=CTX), 'FAIL', 'alt must be'))
d = copy.deepcopy(BASE); d['workouts']['days'][0]['blocks'][0]['exercises'][0]['alt'] = {"name": "Goblet Squat", "exId": "goblet-squat"}
expect('alt on a card with no sets fails', has(run(d, ctx=CTX), 'FAIL', 'alt on a card with no sets'))

# cycle goals: message.outcome_goals (2026-12-14, docs/progress-goals-brief.md)
def goals_case(goals, outcomes=('Every plan day, every week', 'Squat heavier from week 2', 'Clean landings'), cards=None):
    d = copy.deepcopy(BASE)
    m = d['cycles'][d.get('currentCycleIndex') or 0].setdefault('message', {})
    m['outcomes'] = list(outcomes); m['outcome_goals'] = goals
    if cards is not None: d.setdefault('notes', {})['cards'] = cards
    return d
def goal_fail(d, frag): return has(run(d, ctx=CTX), 'FAIL', frag)
CARD = lambda t, tags: {"icon": "•", "title": t, "body": "<p>x</p>", "tags": tags}
good = goals_case([{"type": "plan", "key": "plan-days", "note": "goal-tennis"},
                   {"type": "lift", "key": "squat-w2", "exIds": ["barbell-back-squat"], "from": 2, "base": 1}, None],
                  cards=[CARD('Fitting training around tennis', ['goal-tennis'])])
expect('outcome_goals: a plan, a lift and a null pass', not has(run(good, ctx=CTX), 'FAIL', 'outcome_goals'), run(good, ctx=CTX))
expect('outcome_goals: no field at all passes (a legacy programme)', not has(run(copy.deepcopy(BASE), ctx=CTX), 'FAIL', 'outcome_goals'))
expect('outcome_goals: a length that differs from outcomes fails', goal_fail(goals_case([None, None]), '2 entries for 3 outcomes'))
expect('outcome_goals: an unknown type fails', goal_fail(goals_case([{"type": "speed", "key": "a"}, None, None]), "type 'speed'"))
expect('outcome_goals: a bad key fails', goal_fail(goals_case([{"type": "plan", "key": "Plan Days"}, None, None]), 'must be lowercase'))
expect('outcome_goals: a key used twice fails', goal_fail(goals_case([{"type": "plan", "key": "a"}, {"type": "coach", "key": "a"}, None]), 'used twice'))
expect('outcome_goals: an exercise not in the programme fails', goal_fail(goals_case([None, {"type": "lift", "key": "b", "exIds": ["nordic-curl"]}, None]), 'nordic-curl is not an exercise'))
expect('outcome_goals: a lift with no exIds fails', goal_fail(goals_case([None, {"type": "lift", "key": "b"}, None]), 'exIds must list'))
expect('outcome_goals: base after from fails', goal_fail(goals_case([None, {"type": "lift", "key": "b", "exIds": ["barbell-back-squat"], "from": 2, "base": 3}, None]), 'comes after from'))
expect('outcome_goals: a week past the cycle fails', goal_fail(goals_case([None, {"type": "lift", "key": "b", "exIds": ["barbell-back-squat"], "from": 9}, None]), 'from must be a week'))
expect('outcome_goals: a field of another type fails', goal_fail(goals_case([{"type": "plan", "key": "a", "exIds": ["barbell-back-squat"]}, None, None]), 'not part of a plan goal'))
expect('outcome_goals: a note no card carries fails', goal_fail(goals_case([{"type": "plan", "key": "a", "note": "goal-x"}, None, None], cards=[CARD('T', ['goal-y'])]), 'found 0'))
expect('outcome_goals: a note two cards carry fails', goal_fail(goals_case([{"type": "plan", "key": "a", "note": "goal-x"}, None, None], cards=[CARD('T', ['goal-x']), CARD('U', ['goal-x'])]), 'found 2'))

print(f"{sum(1 for _, ok in results if ok)}/{len(results)} passed" + ('' if HAVE_NODE else ' (node not found: the node-backed checks were skipped)'))
for n, ok in results:
    if not ok: print('  failed:', n)
shutil.rmtree(TMP, ignore_errors=True)
sys.exit(0 if all(ok for _, ok in results) else 1)
