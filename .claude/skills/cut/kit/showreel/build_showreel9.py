"""Kit showreel 9 (2026-10-02, after SGUW4377): the ten generated background plates, each under a card on HIS footage (SGUW4377). Row 60 on the BLOCKS.md table (K.plate).
The plates were generated on 2026-10-02 (bg-plates/batch1: empty courts, a gym, a stadium, paper; no people, no text, no yellow), upscaled to 1080x1920 and are in kit/assets/img/plate-*.jpg.
Every card block (question, number, list, chapter card, the 3D courts) takes plate:"name"; the photo sits under the type with a slow push-in.

  python build_showreel9.py
Silent on purpose: only the kit's sound effects play. The words and numbers are HIS words from SGUW4377 (unconfirmed Whisper readings, like the reel). Idea generation: not an edit.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel9"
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

# key, source in, source out. Windows never overlap, so a sound cue's source second maps to one demo only.
DEMOS = [
    ("clay_low", 12.8, 17.0),
    ("green_corner", 21.6, 26.4),
    ("gym_dark", 27.6, 31.2),
    ("paper", 36.8, 42.8),
    ("clay_corner", 72.0, 76.4),
    ("green_low", 93.2, 99.2),
    ("stadium", 99.4, 104.8),
    ("gym_chalk", 113.4, 117.8),
    ("net_dark", 132.2, 137.0),
    ("ball_line", 52.2, 57.6),
]
DEMOS.sort(key=lambda d: d[1])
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
    """A sound cue at SOURCE second `src` (kit.build maps source seconds to the edited clock)."""
    EV.append((src, name))


js('const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);')
Z = "\u200c"


def label(key, text):
    a = DEMOS[IDX[key]][1]
    js('L("60", "%s", %s, %s);' % (text, S(key, a + 0.1), S(key, DEMOS[IDX[key]][2] - 0.1)))


# ---- clay-low under a question card (his "قبل، حین و بعد" hinge)
k = "clay_low"
label(k, "plate · clay-low, a question card")
js('K.question(["قبل، حین و بعد", { t: "چی بخوریم؟", em: true }], { at: %s, lineAt: [%s, %s], out: %s, look: "clay", wipeVariant: "push", plate: "clay-low", emSize: 190, tops: [600, 880] });'
   % (S(k, 13.0), S(k, 13.3), S(k, 15.2), S(k, 16.5)))
ev(13.0, "whoosh")
ev(15.2, "thump")

# ---- green-corner under a number
k = "green_corner"
label(k, "plate · green-corner, a number")
js('K.number("۴", { at: %s, landAt: %s, roll: 1.4, pre: "۱ تا", preAt: %s, unit: "گرم / کیلو", unitAt: %s, out: %s, look: "clay", wipeVariant: "slice", plate: "green-corner" });'
   % (S(k, 21.9), S(k, 23.9), S(k, 22.8), S(k, 24.3), S(k, 25.9)))
ev(21.9, "whoosh")
ev(23.9, "thump")

# ---- gym-dark under a number (his body weight)
k = "gym_dark"
label(k, "plate · gym-dark, a number (ink card)")
js('K.number("۷۰", { at: %s, landAt: %s, roll: 1.1, unit: "کیلو", unitAt: %s, out: %s, look: "ink", wipeVariant: "slice", plate: "gym-dark" });'
   % (S(k, 28.0), S(k, 29.3), S(k, 29.7), S(k, 30.8)))
ev(28.0, "whoosh")
ev(29.3, "thump")

# ---- paper under the drum, no numerals (foods have no order)
k = "paper"
label(k, "plate · paper, the drum list (paper card)")
js('K.list(["برنج", "سیب%sزمینی", "پاستا", "نان"], { at: %s, itemAt: [%s, %s, %s, %s], flatAt: %s, out: %s, look: "paper", numbers: false, wipeVariant: "push", plate: "paper" });'
   % (Z, S(k, 37.2), S(k, 37.8), S(k, 38.6), S(k, 39.7), S(k, 40.6), S(k, 41.3), S(k, 42.4)))
ev(37.2, "whoosh")
for x in (37.8, 38.6, 39.7, 40.6):
    ev(x, "tick")

# ---- clay-corner under a number (the banana)
k = "clay_corner"
label(k, "plate · clay-corner, a number")
js('K.number("۲۵", { at: %s, landAt: %s, roll: 1.2, pre: "۲۰ تا", preAt: %s, unit: "گرم کربوهیدرات", unitAt: %s, out: %s, look: "clay", wipeVariant: "slice", plate: "clay-corner" });'
   % (S(k, 72.2), S(k, 73.8), S(k, 73.1), S(k, 74.3), S(k, 75.8)))
ev(72.2, "whoosh")
ev(73.8, "thump")

# ---- green-low under a question card (sweat takes more than water)
k = "green_low"
label(k, "plate · green-low, a question card")
js('K.question(["با عرق کردن", { t: "سدیم هم", em: true }], { at: %s, lineAt: [%s, %s], out: %s, look: "clay", wipeVariant: "push", plate: "green-low", tops: [600, 880] });'
   % (S(k, 93.6), S(k, 94.0), S(k, 97.9), S(k, 98.9)))
ev(93.6, "whoosh")
ev(97.9, "thump")

# ---- stadium-dusk under a chapter card
k = "stadium"
label(k, "plate · stadium-dusk, a chapter card")
js('K.chapter(3, "بعد از بازی", { variant: "card", look: "ink", wipeVariant: "push", plate: "stadium-dusk", at: %s, landAt: %s, titleAt: %s, out: %s });'
   % (S(k, 99.7), S(k, 100.6), S(k, 100.7), S(k, 104.0)))
ev(99.7, "whoosh")
ev(100.7, "thump")

# ---- gym-chalk under a number (protein)
k = "gym_chalk"
label(k, "plate · gym-chalk, a number (ink card)")
js('K.number("۴۰", { at: %s, landAt: %s, roll: 1.2, pre: "۲۰ تا", preAt: %s, unit: "گرم پروتئین", unitAt: %s, out: %s, look: "ink", wipeVariant: "slice", plate: "gym-chalk" });'
   % (S(k, 113.7), S(k, 115.4), S(k, 114.5), S(k, 115.8), S(k, 117.1)))
ev(113.7, "whoosh")
ev(115.4, "thump")

# ---- net-dark under a closing statement
k = "net_dark"
label(k, "plate · net-dark, a closing statement")
js('K.question(["بهتون کمک کنه", { t: "حداکثر", em: true }, { t: "عملکرد", em: true }], { at: %s, lineAt: [%s, %s, %s], out: %s, look: "ink", wipeVariant: "push", plate: "net-dark", emSize: 180, tops: [510, 760, 1020] });'
   % (S(k, 132.4), S(k, 133.0), S(k, 134.5), S(k, 135.2), S(k, 136.5)))
ev(132.4, "whoosh")
ev(134.5, "thump")

# ---- ball-on-line under a chapter card
k = "ball_line"
label(k, "plate · ball-on-line, a chapter card")
js('K.chapter(2, "وسط بازی", { variant: "card", look: "clay", wipeVariant: "push", plate: "ball-on-line", at: %s, landAt: %s, titleAt: %s, out: %s, from: 1 });'
   % (S(k, 52.7), S(k, 53.5), S(k, 53.6), S(k, 56.8)))
ev(52.7, "whoosh")
ev(53.6, "thump")

CSS = """
.k-nunit .k-stamp.k-huge { font-size: 84px; padding: 8px 40px; }
"""
tm = kit.build(W, "showreel9", SEGS, "\n".join(JS), sfx=EV, transcript=TR, audio=None, css=CSS, sfx_align=True)
json.dump({"start": START, "dur": {k: dur(k) for k in START}, "demos": DEMOS, "total": tm["total"]}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
print("total", tm["total"])
