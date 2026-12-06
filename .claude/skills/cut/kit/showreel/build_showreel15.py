"""Kit showreel 15 (2026-12-06): his two picks from the idea round, on HIS footage (SGUW4377, with its RVM cut-out).
Rows 74-75 of the BLOCKS.md table:
  74 K.linecall  a tennis line call for a myth or a claim: the ball flies behind his head, lands on a court, the replay zooms to the mark, OUT or IN
  75 K.notes     sticky notes slapped on his own wall behind his head; pick one, or they all peel off and fall
  python build_showreel15.py
Both blocks were first built and previewed in a cloud session on a STAND-IN (his website photo), so this is their first run on real footage:
look at the notes' slots against his head (pass `slots` if his framing differs from the default head at x 330-800, top y 590) and at the ball's
path behind his head. The words are PLACEHOLDERS (Amir has not said these lines). Idea generation: not an edit.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel15"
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
    ("lc_out", 14.0, 19.0, {"depth": True}),
    ("lc_in", 24.0, 29.0, {"depth": True}),
    ("notes_pick", 32.0, 37.6, {"depth": True}),
    ("notes_fall", 112.0, 117.8, {"depth": True}),
]
SEGS, START, IDX = [], {}, {}
t = 0.0
for i, (key, a, b, o) in enumerate(DEMOS):
    s = {"in": a, "out": b, "rate": 1.0, "zoom": o.get("zoom", 1.0)}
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

# ---- 74 line call, OUT on clay: a myth struck through
k = "lc_out"
js('L("74", "line call \u00b7 OUT: the myth (placeholder claim)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.linecall({ seg: %d, flyAt: %s, at: %s, call: "out", claim: "کشش%sِ ایستا قبل%sِ بازی = سرعت%sِ بیشتر", label: "افسانه", out: %s });'
   % (IDX[k], T(k, 0.6), T(k, 1.55), Z, Z, Z, T(k, 4.2)))
ev(k, 0.6, "ball-hit")
ev(k, 1.55, "ball-bounce")
ev(k, 2.78, "thump")

# ---- 74 line call, IN by a hair on a green court: the claim backed
k = "lc_in"
js('L("74", "line call \u00b7 IN by a hair, green court", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.linecall({ seg: %d, flyAt: %s, at: %s, call: "in", close: true, surface: "green", claim: "تمرین%sِ قدرتی = سرعت%sِ بیشتر", label: "درسته", out: %s, wipe: "iris" });'
   % (IDX[k], T(k, 0.6), T(k, 1.55), Z, Z, T(k, 4.2)))
ev(k, 0.6, "ball-hit")
ev(k, 1.55, "ball-bounce")
ev(k, 2.78, "thump")

# ---- 75 notes: four, then the one that matters stays
k = "notes_pick"
js('L("75", "sticky notes \u00b7 four, pick the one", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
items = [("خواب", 0.7, "yellow"), ("آب", 1.2, "blue"), ("غذا", 1.7, "clay"), ("استراحت", 2.2, "paper")]
js('K.notes(%d, %s, { pick: 0, pickAt: %s, out: %s });' % (IDX[k], json.dumps([{"t": w, "at": T(k, x), "tone": c} for w, x, c in items], ensure_ascii=False), T(k, 3.4), T(k, 5.0)))
for w, x, c in items:
    ev(k, x, "knock")

# ---- 75 notes: six, then they all fall
k = "notes_fall"
js('L("75", "sticky notes \u00b7 six, then they fall", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
words = ["اسکوات", "ددلیفت", "پرش", "اسپرینت", "لانج", "پلانک"]
tones = ["yellow", "clay", "paper", "green", "blue", "pink"]
items = [{"t": w, "at": T(k, 0.6 + i * 0.38), "tone": tones[i]} for i, w in enumerate(words)]
js('K.notes(%d, %s, { out: %s });' % (IDX[k], json.dumps(items, ensure_ascii=False), T(k, 4.2)))
for i in range(6):
    ev(k, 0.6 + i * 0.38, "knock")

kit.build(W, "showreel15", SEGS, "\n".join(JS), sfx=EV, transcript=TR, audio=None, css="", sfx_align=True)
json.dump({"start": START, "dur": {key: dur(key) for key in START}, "total": round(sum(dur(key) for key in START), 3)}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
print("total", round(sum(dur(key) for key in START), 3), START)
