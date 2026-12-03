"""Kit showreel 13 (2026-12-03): three explainer blocks that live INSIDE an emphasis move, on HIS footage (SGUW4377, with its RVM cut-out).
Rows 71-73 of the BLOCKS.md table (the numbers continue after 70 K.zoomout, the last one recorded):
  71 K.bars   "how much more": two bars on one shared scale, the number counts with the bar, a change chip. Two modes: card (he is removed) and beside (studio swap, him smaller on the left)
  72 K.gloss  "what this word means": the term behind his head in the accent colour, a thin line draws to a one-line meaning. Two forms: at his size, and him smaller with a giant term
  73 K.share  "X of Y": a grid of dots fills from the top right, the first n turn the accent, then the label
  python build_showreel13.py
The words and numbers are PLACEHOLDERS (Amir has not said these lines). Silent on purpose: only the kit's sound effects play. Idea generation: not an edit.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel13"
PUB = os.path.join(W, "public")
SG = r"C:\Users\Amir\Videos\Reels\sguw4377"
TR = os.path.join(SG, "transcript.json")

os.makedirs(PUB, exist_ok=True)
kit.scaffold(PUB)


def link(src, dst):
    if os.path.exists(dst):
        os.remove(dst)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


link(os.path.join(SG, "v1", "public", "input-video.mp4"), os.path.join(PUB, "input-video.mp4"))
link(os.path.join(SG, "cutout", "full_cut_t.webm"), os.path.join(PUB, "full_cut_t.webm"))

# (key, source in, source out, plan options). The windows never overlap.
DEMOS = [
    ("bars_card", 70.5, 76.5, {}),
    ("bars_side", 82.0, 89.4, {"depth": True}),
    ("gloss", 44.0, 50.6, {"depth": True, "zoom": 1.15, "shift": 126}),
    ("gloss_small", 56.0, 62.6, {"depth": True}),
    ("share", 100.0, 107.2, {"depth": True}),
]
SEGS, START, IDX = [], {}, {}
t = 0.0
for i, (key, a, b, o) in enumerate(DEMOS):
    s = {"in": a, "out": b, "rate": 1.0, "zoom": o.get("zoom", 1.0)}
    if o.get("shift"):
        s["shift"] = o["shift"]
    if o.get("depth"):
        s["inner_html"] = kit.behind_video("full_cut_t.webm", a, id="cut_" + key)
    SEGS.append(s)
    START[key], IDX[key] = t, i
    t += b - a


def T(key, x):
    return round(START[key] + x, 3)


def dur(key):
    d = DEMOS[IDX[key]]
    return round(d[2] - d[1], 3)


JS, EV = [], []


def js(s):
    JS.append(s)


def ev(key, x, name):
    EV.append((DEMOS[IDX[key]][1] + x, name))


js('const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);')
Z = "\u200c"
J = lambda v: json.dumps(v, ensure_ascii=False)

# ---- 71 bars, card: he is removed, two bars on one shared scale, the number counts with the bar, a change chip
k = "bars_card"
js('L("71", "bars \u00b7 card: he is removed, one shared scale (placeholder numbers)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.bars([{ label: "الان", value: 60, unit: "گرم", at: %s }, { label: "لازم", value: 120, unit: "گرم", at: %s }], '
   '{ mode: "card", tone: "paper", accent: "clay", at: %s, out: %s, chip: "۲ برابر" });' % (T(k, 1.0), T(k, 2.1), T(k, 0.2), T(k, 5.2)))
ev(k, 0.2, "whoosh")
ev(k, 1.9, "thock")
ev(k, 3.0, "thock")
ev(k, 3.45, "pop")

# ---- 71 bars, beside: studio swap, he is smaller on the left, the bars on the free side
k = "bars_side"
js('L("71", "bars \u00b7 beside: studio swap, him smaller on the left", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.bars([{ label: "الان", value: 60, unit: "گرم", at: %s }, { label: "لازم", value: 120, unit: "گرم", at: %s }], '
   '{ mode: "beside", seg: %d, tone: "ink", accent: "green", at: %s, out: %s, chip: "۲ برابر" });' % (T(k, 1.9), T(k, 3.2), IDX[k], T(k, 0.2), T(k, 6.6)))
ev(k, 0.2, "whoosh")
ev(k, 2.8, "thock")
ev(k, 4.1, "thock")
ev(k, 4.55, "pop")

# ---- 72 gloss, at his size: the term behind his head, a line, one line of meaning
k = "gloss"
js('L("72", "gloss \u00b7 the word behind his head, a line to its meaning", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.gloss("اکسنتریک", "وقتی عضله زیر بار باز می%sشه", { seg: %d, tone: "paper", accent: "green", size: 165, top: 440, at: %s, out: %s, termAt: %s });' % (Z, IDX[k], T(k, 0.2), T(k, 5.9), T(k, 1.2)))
ev(k, 0.2, "whoosh")
ev(k, 1.4, "thock")
ev(k, 3.0, "pop")

# ---- 72 gloss, small: him smaller, a giant Latin term
k = "gloss_small"
js('L("72", "gloss \u00b7 small: him smaller, a giant term (RPE in one isolate)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.gloss("RPE", "چقدر سخت بود، از ۱ تا ۱۰", { seg: %d, tone: "ink", accent: "clay", small: true, at: %s, out: %s, termAt: %s });' % (IDX[k], T(k, 0.2), T(k, 5.8), T(k, 1.7)))
ev(k, 0.2, "whoosh")
ev(k, 1.9, "thock")
ev(k, 3.4, "pop")

# ---- 73 share: 7 of 10
k = "share"
js('L("73", "share \u00b7 7 of 10: a grid of dots, the first seven turn the accent", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.share(7, 10, { seg: %d, tone: "paper", accent: "clay", at: %s, out: %s, dotsAt: %s, fillAt: %s, caption: "بازیکن%sها گرم نمی%sکنن", captionSize: 44 });' % (IDX[k], T(k, 0.2), T(k, 6.5), T(k, 1.8), T(k, 2.6), Z, Z))
ev(k, 0.2, "whoosh")
ev(k, 1.8, "tick")
ev(k, 3.9, "ding")

kit.build(W, "showreel13", SEGS, "\n".join(JS), sfx=EV, transcript=TR, audio=None, css="", sfx_align=True)
json.dump({"start": START, "dur": {key: dur(key) for key in START}, "total": round(sum(dur(key) for key in START), 3)}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
print("total", round(sum(dur(key) for key in START), 3), START)
