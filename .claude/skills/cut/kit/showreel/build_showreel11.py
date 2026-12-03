"""Kit showreel 11 (2026-10-03): the evidence rule. Row 64 on the BLOCKS.md table: K.source (a real page of a paper, his numbers marked), on HIS footage (SGUW4377), with his voice and the karaoke captions.

  python build_showreel11.py
Three beats from his match-day reel, each one a claim he makes and the page of the ITF / WTA / ATP expert group statement (2025, Int J Sport Nutr Exerc Metab 35(6)) that says it:
  before   "1 to 4 g of carbohydrate per kg", p. 570     (the first time the paper is on screen: the title line shows)
  during   "30 to 60 g of carbohydrate per hour", p. 571
  after    "20 to 40 g of protein", p. 571
The page crops come from tools/paper_crop.py (the PDF is in C:\\Users\\Amir\\Videos\\Reels\\papers\\). Idea generation, not an edit.
"""
import json
import os
import shutil
import subprocess
import sys

sys.path.insert(0, r"C:\Users\Amir\.claude\skills\cut\kit")
import kit  # noqa: E402

W = r"C:\Users\Amir\Videos\Reels\kit-showreel11"
PUB = os.path.join(W, "public")
SG = r"C:\Users\Amir\Videos\Reels\sguw4377"
TR = os.path.join(SG, "transcript.json")
CAPS_SRC = os.path.join(SG, "captions", "karaoke_src.json")
PDF = r"C:\Users\Amir\Videos\Reels\papers\itf-wta-atp-nutrition-2025.pdf"
CROP = r"C:\Users\Amir\.claude\skills\cut\tools\paper_crop.py"

os.makedirs(PUB, exist_ok=True)
kit.scaffold(PUB)
EV = os.path.join(PUB, "evidence")
os.makedirs(EV, exist_ok=True)


def link(src, dst):
    if os.path.exists(dst):
        os.remove(dst)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


link(os.path.join(SG, "v1", "public", "input-video.mp4"), os.path.join(PUB, "input-video.mp4"))
link(os.path.join(SG, "v1", "public", "voice.m4a"), os.path.join(PUB, "voice.m4a"))

# (key, pdf page, printed page, the words to mark, source window, sheet at, marker at, out), all in SOURCE seconds
CLAIMS = [
    ("before", 14, 570, "CHO intake of 1\u20134 g/kg", (21.8, 28.4), 22.3, 22.9, 27.8, True),
    ("during", 15, 571, "intake of 30\u201360 g/hr", (57.6, 63.4), 58.0, 58.6, 62.9, False),
    ("after", 15, 571, "Protein intakes of 20\u201340 g", (107.4, 113.0), 107.9, 109.0, 112.4, False),
]
for key, pg, pp, phrase, *_ in CLAIMS:
    subprocess.run([sys.executable, "-W", "ignore", CROP, PDF, "--page", str(pg), "--phrase", phrase, "--out", os.path.join(EV, "itf-p%d-%s" % (pp, key))], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, PYTHONIOENCODING="utf-8"))

SEGS, START = [], {}
t = 0.0
for key, pg, pp, phrase, win, *_ in CLAIMS:
    SEGS.append({"in": win[0], "out": win[1], "rate": 1.0, "zoom": 1.10})
    START[key] = t
    t += win[1] - win[0]

WIN = {c[0]: c[4] for c in CLAIMS}


def S(key, src):
    """Seconds on the edited clock for the SOURCE second `src` inside claim `key`."""
    return round(START[key] + src - WIN[key][0], 3)


def dur(key):
    return WIN[key][1] - WIN[key][0]


def caps():
    out = []
    chunks = json.load(open(CAPS_SRC, encoding="utf-8"))
    for key, *_ in CLAIMS:
        a, b = WIN[key]
        m = lambda x: round(START[key] + min(x, b) - a, 3)
        for c in chunks:
            if c["t0"] >= a - 0.05 and c["t1"] <= b + 0.1:
                out.append({"t0": m(c["t0"]), "t1": m(c["t1"]), "text": c["text"], "words": [{"t0": m(w["t0"]), "t1": m(w["t1"]), "text": w["text"]} for w in c["words"]]})
    return out


JS = ['const L = (n, name, t0, t1) => K.label(n + "  " + name, t0, t1);', "K.captions(%s);" % json.dumps(caps(), ensure_ascii=False)]
SFX = []
LABELS = {"before": "source \u00b7 the paper he is quoting, a real page, his numbers marked (the first time: the title shows)",
          "during": "source \u00b7 the next claim, the same paper, the next page",
          "after": "source \u00b7 a third claim: the marker lands on his numbers"}
for key, pg, pp, phrase, win, at, mk, out, intro in CLAIMS:
    d = json.load(open(os.path.join(EV, "itf-p%d-%s.json" % (pp, key))))
    opts = {"img": "evidence/itf-p%d-%s.jpg" % (pp, key), "iw": d["w"], "ih": d["h"], "marks": d["marks"], "at": S(key, at), "markAt": S(key, mk), "out": S(key, out),
            "org": "ITF \u00b7 WTA \u00b7 ATP \u00b7 expert group statement \u00b7 2025", "cite": "Int J Sport Nutr Exerc Metab 35(6) \u00b7 p. %d" % pp, "doi": "doi 10.1123/ijsnem.2025-0001", "intro": intro}
    if intro:
        opts["title"] = "Nutrition in high-performance tennis"
    JS.append('L("64", "%s", %s, %s);' % (LABELS[key], S(key, win[0] + 0.1), S(key, win[1] - 0.1)))
    JS.append("K.source(%s);" % json.dumps(opts, ensure_ascii=False))
    SFX += [(at, "whoosh"), (at + 0.4, "pop")]

CSS = ""
tm = kit.build(W, "showreel11", SEGS, "\n".join(JS), sfx=SFX, transcript=TR, audio="voice.m4a", css=CSS, sfx_align=True)
json.dump({"start": START, "dur": {k: dur(k) for k in START}, "total": tm["total"], "claims": {c[0]: {"page": c[2], "phrase": c[3]} for c in CLAIMS}}, open(os.path.join(W, "demo_times.json"), "w"), indent=1)
print("total", tm["total"])
