"""Kit showreel 7 (2026-10-02, after SGUW4377): every motion built or changed for the match-day nutrition reel, shown on HIS footage (SGUW4377), so each can go on his Motion Menu
with a sample clip. Numbers continue the BLOCKS.md rows: 53 karaoke captions, 54 phase list, 55 effect, 56 climb, 57 big mark, 58 reframe, 29b range (behind him, card), 29c drum without numbers.

  python build_showreel7.py
Silent on purpose: only the kit's sound effects play. The words and numbers are HIS words from SGUW4377 (unconfirmed Whisper readings, like the reel). Idea generation: not an edit.
The captions demo needs C:\\Users\\Amir\\Videos\\Reels\\sguw4377\\captions\\karaoke_src.json (python tools/make_captions.py ... --clock src), the depth demo the cut-out of that clip.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel7"
PUB = os.path.join(W, "public")
SG = r"C:\Users\Amir\Videos\Reels\sguw4377"
TR = os.path.join(SG, "transcript.json")
CAPS_SRC = os.path.join(SG, "captions", "karaoke_src.json")

os.makedirs(PUB, exist_ok=True)
kit.scaffold(PUB)


def link(src, dst):
    """The big files are hard links, so a showreel costs almost no disk."""
    if os.path.exists(dst):
        os.remove(dst)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


link(os.path.join(SG, "v1", "public", "input-video.mp4"), os.path.join(PUB, "input-video.mp4"))
link(os.path.join(SG, "cutout", "full_cut_t.webm"), os.path.join(PUB, "full_cut_t.webm"))

# (key, source in, source out, plan options). Source windows never overlap, so a sound cue's source second maps to one demo only.
DEMOS = [
    ("reframe_a", 76.0, 78.4, {"zoom": 1.0}),
    ("reframe_b", 78.4, 81.2, {"zoom": 1.22, "shift": 45, "punch": True}),
    ("reframe_c", 81.2, 84.0, {"zoom": 1.10, "drift": 0.05}),
    ("mark", 2.6, 8.2, {"zoom": 1.22, "shift": 45, "punch": True}),
    ("effect", 8.4, 15.4, {"zoom": 1.22, "shift": 50, "punch": True}),
    ("range_behind", 18.6, 27.2, {"depth": True, "zoom": 1.10}),
    ("phase", 28.0, 38.2, {"zoom": 1.10}),
    ("captions", 40.0, 49.0, {"zoom": 1.10}),
    ("drum_nonum", 55.0, 61.8, {"zoom": 1.22, "shift": 40, "punch": True}),
    ("climb", 87.4, 95.4, {"zoom": 1.10, "drift": 0.04}),
    ("range_card", 99.0, 105.6, {"zoom": 1.10}),
]
SEGS, START, IDX = [], {}, {}
t = 0.0
for i, (key, a, b, o) in enumerate(DEMOS):
    s = {"in": a, "out": b, "rate": 1.0, "zoom": o.get("zoom", 1.0)}
    for k in ("shift", "drift", "punch"):
        if o.get(k):
            s[k] = o[k]
    if o.get("depth"):
        s["inner_html"] = kit.behind_video("full_cut_t.webm", a, id="cut_" + key)
    SEGS.append(s)
    START[key], IDX[key] = t, i
    t += b - a


def T(key, x):
    """Seconds on the edited clock, x seconds into the demo `key`."""
    return round(START[key] + x, 3)


def dur(key):
    d = DEMOS[IDX[key]]
    return d[2] - d[1]


JS, EV = [], []


def js(s):
    JS.append(s)


def ev(key, x, name):
    """A sound cue x seconds into the demo `key` (kit.build maps SOURCE seconds to the edited clock, so give it source time)."""
    EV.append((DEMOS[IDX[key]][1] + x, name))


js('const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);')
Z = "\u200c"

# ---- 58 reframe: the cut plan's zoom and shift (no block)
js('L("58", "reframe · zoom closer, he moves down (shift)", %s, %s);' % (T("reframe_a", 0.1), T("reframe_c", dur("reframe_c") - 0.1)))
ev("reframe_b", 0.0, "whoosh")

# ---- 57 big mark: water + banana + a giant question mark
k = "mark"
js('L("57", "big mark · one symbol slams on, once per reel", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.stamps(["بطری آب", "+", "موز"], { at: [%s, %s, %s], variant: "pop", y: 1025, out: %s });' % (T(k, 0.6), T(k, 1.3), T(k, 1.8), T(k, 5.0)))
js('K.mark("؟", { at: %s, out: %s, y: 1183, size: 560 });' % (T(k, 2.4), T(k, 5.0)))
for x in (0.6, 1.3, 1.8):
    ev(k, x, "pop")
ev(k, 2.4, "boom")

# ---- 55 effect: what he eats and drinks acts on performance
k = "effect"
js('L("55", "effect · one thing acts on another (he loved it)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.effect({ at: %s, cookAt: %s, drinkAt: %s, arrowAt: %s, gaugeAt: %s, riseAt: %s, out: %s, top: 1150 });' % (T(k, 0.3), T(k, 1.2), T(k, 1.8), T(k, 2.6), T(k, 2.9), T(k, 3.7), T(k, 6.6)))
ev(k, 1.2, "pop")
ev(k, 1.8, "pop")
ev(k, 2.6, "whoosh")
ev(k, 4.2, "rise")
ev(k, 4.65, "thump")

# ---- 29b range, behind his head at his own size (the word first, then the numbers)
k = "range_behind"
js('L("29b", "range · behind his head, at his own size (no studio swap)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.behind(%d, [{ text: "کربوهیدرات", tone: "paper", size: 178, top: 450 }], { at: [%s], out: [%s], dim: 0.45 });' % (IDX[k], T(k, 0.6), T(k, 3.1)))
js('K.range("۱", "۴", { mode: "behind", seg: %d, at: %s, aLand: %s, bLand: %s, out: %s, top: 340, size: 330, tone: "paper" });' % (IDX[k], T(k, 3.4), T(k, 3.9), T(k, 4.5), T(k, 7.8)))
ev(k, 0.7, "thump")
ev(k, 4.5, "roll")
ev(k, 4.55, "thump")

# ---- 54 phase list: a list kept on screen for a whole phase, rows fill as he says each item
k = "phase"
js('L("54", "phase list · rows fill as he says them, a sub-line, a tick", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.phase(1, "قبل از بازی", [{ label: "کربوهیدرات", amount: "۱ تا ۴ گرم / کیلو", at: %s, sub: "۷۰ کیلو · ۳ ساعت: ۱۴۰ تا ۲۱۰ گرم", subAt: %s }, '
   '{ label: "آب", amount: "نیم لیتر · نیم ساعت قبل", at: %s, tickAt: %s }], { at: %s, out: %s });' % (T(k, 1.4), T(k, 3.8), T(k, 5.6), T(k, 7.6), T(k, 0.6), T(k, 9.8)))
ev(k, 0.6, "whoosh")
ev(k, 1.4, "thock")
ev(k, 5.6, "thock")
ev(k, 7.6, "plink")

# ---- 53 karaoke captions: one white line, the word he says is lit (his words, from the transcript, spelled the way he writes them)
k = "captions"
a0, b0 = DEMOS[IDX[k]][1], DEMOS[IDX[k]][2]
caps = []
for c in json.load(open(CAPS_SRC, encoding="utf-8")):
    if c["t0"] >= a0 and c["t1"] <= b0 + 0.3:
        m = lambda x: round(START[k] + min(x, b0) - a0, 3)
        caps.append({"t0": m(c["t0"]), "t1": m(c["t1"]), "text": c["text"], "words": [{"t0": m(w["t0"]), "t1": m(w["t1"]), "text": w["text"]} for w in c["words"]]})
js('L("53", "karaoke captions · the word he says is lit", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js("K.captions(%s, {});" % json.dumps(caps, ensure_ascii=False))

# ---- 29c drum without numbers: items with no order (foods, sources)
k = "drum_nonum"
js('L("29c", "drum · no numbers, for items that have no order", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.list(["برنج", "سیب%sمینی", "پاستا", "نان"], { mode: "video", numbers: false, at: %s, itemAt: [%s, %s, %s, %s], flatAt: %s, out: %s });'
   % (Z, T(k, 0.4), T(k, 1.2), T(k, 2.3), T(k, 3.4), T(k, 4.5), T(k, 5.1), T(k, 6.5)))
ev(k, 0.4, "whoosh")
for x in (1.2, 2.3, 3.4, 4.5):
    ev(k, x, "tick")

# ---- 56 climb: an escalation, each step more than the one before
k = "climb"
js('L("56", "climb · more of this, so more of that (not a loop)", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.climb(["هوای گرم", "عرق بیشتر", "نیاز بیشتر"], { at: %s, nodeAt: [%s, %s, %s], out: %s });' % (T(k, 0.4), T(k, 1.3), T(k, 3.2), T(k, 5.4), T(k, 7.5)))
for x in (1.3, 3.2, 5.4):
    ev(k, x, "thock")

# ---- 29b range as a full card, with a line above and a unit under
k = "range_card"
js('L("29b", "range · full card, a line above, a unit under", %s, %s);' % (T(k, 0.1), T(k, dur(k) - 0.1)))
js('K.range("۱", "۱٫۲", { mode: "card", look: "clay", at: %s, aLand: %s, bLand: %s, pre: "قبل از جلسهٔ بعد", preAt: %s, unit: "گرم / کیلو / ساعت", unitAt: %s, out: %s });'
   % (T(k, 0.4), T(k, 1.7), T(k, 2.7), T(k, 0.7), T(k, 3.0), T(k, 6.1)))
ev(k, 0.4, "whoosh")
ev(k, 2.7, "roll")
ev(k, 2.75, "boom")

CSS = """
.k-nunit .k-stamp.k-huge { font-size: 84px; padding: 8px 40px; }   /* a unit under a range is a whole phrase, not one word */
"""
kit.build(W, "showreel7", SEGS, "\n".join(JS), sfx=EV, transcript=TR, audio=None, css=CSS, sfx_align=True)
