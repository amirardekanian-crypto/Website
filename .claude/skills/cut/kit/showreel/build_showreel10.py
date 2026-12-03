"""Kit showreel 10 (2026-10-02): the object cut-outs. Row 61 on the BLOCKS.md table: K.object (one object pops in: pop, drop, rise, slide), K.things (a row of objects, each appears as he says it, a word under it),
the Effect motion with objects in its two slots, and one demo per object (the 20 generated objects, cut out on his PC with tools/obj_cutout.py), all on HIS footage (SGUW4377).

  python build_showreel10.py
Silent on purpose: only the kit's sound effects play. Idea generation: not an edit. The water bottle and stopwatch demo uses HIS words ("نیم لیتر آب، نیم ساعت قبل"); the other words are PLACEHOLDERS
(the object's name in Farsi, written by me): he confirms them before a real reel uses one.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel10"
PUB = os.path.join(W, "public")
SG = r"C:\Users\Amir\Videos\Reels\sguw4377"
TR = os.path.join(SG, "transcript.json")

os.makedirs(PUB, exist_ok=True)
kit.scaffold(PUB)


def link(src, dst):
    """The big file is a hard link, so a showreel costs almost no disk."""
    if os.path.exists(dst):
        os.remove(dst)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


link(os.path.join(SG, "v1", "public", "input-video.mp4"), os.path.join(PUB, "input-video.mp4"))
Z = "\u200c"

# ---- the windows of his footage: the block demos first (fixed), then one 3.2 s window per object in the gaps
BLOCKS = [
    ("pop", 30.6, 34.0),  # "و سه ساعت تا مسابقه فاصله دارید": the stopwatch on "ساعت"
    ("drop", 34.4, 37.8),
    ("rise", 60.2, 63.6),
    ("slide", 64.0, 67.4),
    ("things", 50.4, 54.4),  # "نیم لیتر آب، تو نیم ساعت قبل از بازی"
    ("effect", 8.4, 15.4),
]
OBJECTS = [  # slug, Farsi name (a placeholder he confirms), is it black (a thin light edge on a dark picture)
    ("stopwatch", "کرنومتر", False), ("barbell", "هالتر", True), ("dumbbell", "دمبل", True), ("kettlebell", "کتل%sبل" % Z, True), ("band", "کش", False),
    ("cones", "مخروط", False), ("shoe", "کفش", False), ("racket", "راکت", True), ("foam-roller", "فوم رولر", False), ("ice-pack", "کیسه یخ", False),
    ("hr-watch", "ساعت ضربان", False), ("brain", "مغز", False), ("sled", "سورتمه", True), ("force-plate", "صفحه نیرو", True), ("medicine-ball", "توپ مدیسین", True),
    ("knee-brace", "زانو%sبند" % Z, True), ("water-bottle", "بطری آب", False), ("pillow", "بالش", False), ("hurdle", "مانع", True), ("massage-gun", "ماساژور", True),
]
# the 20 objects share ONE continuous stretch of his footage (3.2 s each): fewer segments (the lint warns at 25 heavy overlay elements, and every segment is one)
OBJ0 = 68.0
wins = [(slug, round(OBJ0 + 3.2 * i, 2), round(OBJ0 + 3.2 * (i + 1), 2)) for i, (slug, *_) in enumerate(OBJECTS)]
assert wins[-1][2] <= 141.0, wins[-1]

DEMOS = [(k, a, b) for k, a, b in BLOCKS] + [("objects", OBJ0, wins[-1][2])]
# the block demos first, then the 20 objects in a row (one label for all of them: the lint warns at 25 heavy overlay elements, and every label is one)
SEGS, START, IDX = [], {}, {}
t = 0.0
for i, (key, a, b) in enumerate(DEMOS):
    SEGS.append({"in": a, "out": b, "rate": 1.0, "zoom": 1.10})
    START[key], IDX[key] = t, i
    t += b - a


def S(key, src):
    """Seconds on the edited clock for the SOURCE second `src` inside demo `key`."""
    return round(START[key] + src - DEMOS[IDX[key]][1], 3)


def dur(key):
    d = DEMOS[IDX[key]]
    return d[2] - d[1]


JS, EV = [], []


def js(s):
    JS.append(s)


def ev(src, name):
    EV.append((src, name))


js('const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);')


def label(key, row, text):
    a, b = DEMOS[IDX[key]][1], DEMOS[IDX[key]][2]
    js('L("%s", "%s", %s, %s);' % (row, text, S(key, a + 0.1), S(key, b - 0.1)))


# ---- the four ways an object arrives
ENTER_DEMOS = [("pop", "stopwatch", 31.1, 33.5, 'x: 330, y: 1280, w: 430, h: 430'),
               ("drop", "kettlebell", 34.9, 37.3, 'x: 330, y: 1280, w: 400, h: 430'),
               ("rise", "foam-roller", 60.7, 63.1, 'x: 487, y: 1290, w: 620, h: 360'),
               ("slide", "shoe", 64.5, 66.9, 'x: 487, y: 1280, w: 560, h: 380, from: "right"')]
for key, obj, a, o, geom in ENTER_DEMOS:
    label(key, "61", "object · %s: one object %s in" % (obj, {"pop": "pops", "drop": "drops and bounces", "rise": "rises", "slide": "slides"}[key]))
    rim = ", rim: true" if obj in ("kettlebell",) else ""
    js('K.object("%s", { at: %s, out: %s, enter: "%s", %s%s });' % (obj, S(key, a), S(key, o), key, geom, rim))
    ev(a, "pop" if key in ("pop", "rise", "slide") else "thump")

# ---- things: his own words, a bottle of water and half an hour
k = "things"
label(k, "62", "things · a row of objects, each appears as he says it (his words)")
js('K.things([{ obj: "water-bottle", label: "آب", at: %s }, { obj: "stopwatch", label: "نیم ساعت", at: %s }], { y: 1230, cell: 340, h: 340, plus: true, out: %s });'
   % (S(k, 51.3), S(k, 52.5), S(k, 54.0)))
ev(51.3, "pop")
ev(52.5, "pop")

# ---- the Effect with objects in its slots (placeholders: his words in this clip are food and drink)
k = "effect"
label(k, "55b", "effect · any object in the two slots (placeholder words)")
js('K.effect({ at: %s, cookAt: %s, drinkAt: %s, arrowAt: %s, gaugeAt: %s, riseAt: %s, out: %s, top: 1150, cookObj: "barbell", drinkObj: "pillow", labels: { cook: "تمرین", drink: "استراحت", result: "عملکرد" } });'
   % (S(k, 8.7), S(k, 9.6), S(k, 10.2), S(k, 11.0), S(k, 11.3), S(k, 12.1), S(k, 15.0)))
ev(9.6, "pop")
ev(10.2, "pop")
ev(11.0, "whoosh")
ev(12.6, "rise")
ev(13.05, "thump")

# ---- one demo per object: it pops in with its name under it (the name is a placeholder he confirms)
first, last = OBJECTS[0][0], OBJECTS[-1][0]
js('L("63", "objects · the 20 cut-outs (each pops in with its name: the Farsi names are placeholders)", %s, %s);' % (S("objects", OBJ0 + 0.1), S("objects", wins[-1][2] - 0.1)))
for slug, name, black in OBJECTS:
    a = dict((s, a) for s, a, _ in wins)[slug]
    cell = 560 if slug in ("barbell", "cones", "foam-roller", "force-plate", "hurdle", "pillow", "band", "ice-pack", "shoe", "dumbbell") else 420
    js('K.things([{ obj: "%s", label: "%s", at: %s }], { y: 1260, cell: %d, h: %d, out: %s });' % (slug, name, S("objects", a + 0.5), cell, 420 if cell == 420 else 380, S("objects", a + 2.9)))
    ev(a + 0.5, "pop")

CSS = """
.k-nunit .k-stamp.k-huge { font-size: 84px; padding: 8px 40px; }
"""
tm = kit.build(W, "showreel10", SEGS, "\n".join(JS), sfx=EV, transcript=TR, audio=None, css=CSS, sfx_align=True)
json.dump({"start": START, "dur": {k: dur(k) for k in START}, "demos": DEMOS, "total": tm["total"], "objects": {sl: [S("objects", a), S("objects", b)] for sl, a, b in wins}}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
print("total", tm["total"])
