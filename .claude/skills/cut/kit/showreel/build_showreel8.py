"""Kit showreel 8 (2026-10-02, after SGUW4377): the caption looks and the caption fonts, all on the SAME four seconds of HIS footage (SGUW4377, 41.0-45.8 s: "دقت کنید که یه چیزی
بخورید که باهاش راحت هستید، مهمه که هیدراته وارد بازی بشید"), so the only thing that changes from one demo to the next is the look or the font. Numbers continue the BLOCKS.md rows:
53b pill, 53c stamp, 53d strip, 53e glass, 53f editorial (53 is karaoke, his pick, built in showreel 7), 59 caption fonts (eight, all SIL OFL).

  python build_showreel8.py
Silent on purpose. The words are his transcript with his hand corrections (captions/fixes.json), made by `python tools/make_captions.py ... --clock src` -> captions/karaoke_src.json.
"""
import json
import os
import shutil
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel8"
PUB = os.path.join(W, "public")
SG = r"C:\Users\Amir\Videos\Reels\sguw4377"
TR = os.path.join(SG, "transcript.json")
CAPS_SRC = os.path.join(SG, "captions", "karaoke_src.json")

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

A, B = 41.0, 45.8  # the same stretch of his speech in every demo
A2, B2 = 61.0, 63.4  # the fonts also get a stretch with Persian digits ("میتونه ۳۰ تا ۶۰ / گرم کربوهیدرات")
LOOKS = [  # key, row, label, look
    ("pill", "53b", "captions · pill: clay pill, two or three words, a dark marker on the word", "pill"),
    ("stamp", "53c", "captions · stamp: one big word at a time, a tilted clay box", "stamp"),
    ("strip", "53d", "captions · paper strip: ink on paper, a clay marker on the word", "strip"),
    ("glass", "53e", "captions · glass: a dark glass plate, thin and quiet", "glass"),
    ("editorial", "53f", "captions · editorial: big Naskh type, no plate", "editorial"),
]
FONTS = [  # key, font id in K.captions, name, what it feels like
    ("f_vazirmatn", "vazirmatn", "Vazirmatn", "clean and neutral, the one in use"),
    ("f_estedad", "estedad", "Estedad", "modern, a little geometric, friendly"),
    ("f_mikhak", "mikhak", "Mikhak", "soft monoline, half handwritten"),
    ("f_lalezar", "lalezar", "Lalezar", "chunky vintage poster type"),
    ("f_kufi", "kufi", "Noto Kufi Arabic", "wide geometric Kufi, strong"),
    ("f_notosans", "notosans", "Noto Sans Arabic", "neutral, very readable"),
    ("f_playpen", "playpen", "Playpen Sans Arabic", "friendly and rounded"),
    ("f_amiri", "amiri", "Amiri", "classic Naskh, editorial"),
]
DEMOS = [(k, [(A, B)]) for k, *_ in LOOKS] + [(k, [(A, B), (A2, B2)]) for k, *_ in FONTS]
SEGS, START, WIN = [], {}, {}  # WIN[key] = [(source in, source out, start on the edited clock)]
t = 0.0
for key, wins in DEMOS:
    START[key], WIN[key] = t, []
    for a, b in wins:
        SEGS.append({"in": a, "out": b, "rate": 1.0, "zoom": 1.10})
        WIN[key].append((a, b, round(t, 3)))
        t += b - a


def T(key, x):
    return round(START[key] + x, 3)


def dur(key):
    return sum(b - a for a, b, _ in WIN[key])


def caps_for(key):
    out = []
    chunks = json.load(open(CAPS_SRC, encoding="utf-8"))
    for a, b, st in WIN[key]:
        m = lambda x: round(st + min(x, b) - a, 3)
        for c in chunks:
            if c["t0"] >= a - 0.05 and c["t1"] <= b + 0.1:
                out.append({"t0": m(c["t0"]), "t1": m(c["t1"]), "text": c["text"], "words": [{"t0": m(w["t0"]), "t1": m(w["t1"]), "text": w["text"]} for w in c["words"]]})
    return out


JS = ['const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);']
for key, row, label, look in LOOKS:
    JS.append('L("%s", "%s", %s, %s);' % (row, label, T(key, 0.1), T(key, dur(key) - 0.1)))
    JS.append('K.captions(%s, { look: "%s" });' % (json.dumps(caps_for(key), ensure_ascii=False), look))
for key, fid, name, feel in FONTS:
    JS.append('L("59", "caption font · %s: %s", %s, %s);' % (name, feel, T(key, 0.1), T(key, dur(key) - 0.1)))
    opt = "{}" if fid == "vazirmatn" else '{ font: "%s" }' % fid
    JS.append("K.captions(%s, %s);" % (json.dumps(caps_for(key), ensure_ascii=False), opt))

tm = kit.build(W, "showreel8", SEGS, "\n".join(JS), sfx=[], transcript=TR, audio=None, css="", sfx_align=True)
json.dump({"start": START, "dur": {k: dur(k) for k in START}, "win": WIN, "total": tm["total"]}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
