"""Motion Menu update of 2026-10-03 (fifth run, the evidence rule). His words (Amir): "after you have found the transcript, do a research to find papers about the transcript. show them to me, or even
i will send you 2-3, and i want you to show them as evidence on my screen", then, after the sample (showreel 11): "add it to the motion menu and then to the rules".

  python add_2026-10-03_source.py        (run once; it keeps menu/archive/menu_before_source_2026-10-03.json and edits menu.json and the number ledger)

New group Evidence with one card, 277 Evidence Page (K.source), two forms: First time (the title and DOI show) and Next claim. Samples come from showreel 11 (kit/showreel/build_showreel11.py).
No marks are written: he has not judged the look yet.
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = r"C:\Users\Amir\OneDrive\Документы\GitHub\Website\Content\motion\numbers.json"
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_source_2026-10-03.json")
DEMOS = r"C:\Users\Amir\Videos\Reels\kit-showreel11\demo_times.json"

if os.path.exists(ARCH):
    sys.exit("already run (the archive exists): " + ARCH)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
dt = json.load(open(DEMOS, encoding="utf-8"))


def S(t0, t1, poster):
    return {"showreel": 11, "t0": round(t0, 2), "t1": round(t1, 2), "poster": round(poster, 2)}


first = S(dt["start"]["before"], dt["start"]["before"] + dt["dur"]["before"] - 0.4, dt["start"]["before"] + 3.3)  # the sheet rises, the marker runs, the page pushes in
nxt = S(dt["start"]["during"], dt["start"]["during"] + dt["dur"]["during"] - 0.4, dt["start"]["during"] + 3.2)

no = led["next"]
card = {
    "id": "cut-source", "group": "r-evidence", "kind": "visual", "name": "Evidence Page",
    "label": "A real page of a paper rises onto your chest and a clay marker runs over your numbers as you say them, then the page pushes in on them. A header names who wrote it, the journal and the page; the first time it also shows the title and the DOI.",
    "takes": ["which page and which words to mark", "when it rises, when the marker runs, when it goes", "the paper's name, journal, page and DOI", "first time (title and DOI) or next claim"],
    "farsi": "words", "used": "your own video", "pairs": ["whoosh", "boop"], "like": ["cut-phase", "cut-effect"], "cut": "K.source",
    "how": "python tools/paper_crop.py <paper.pdf> --page N --phrase \"the words to mark\" --out <reel>/public/evidence/name  (the pdf page, not the printed one; it writes the picture and its json), then "
           "K.source({img:\"evidence/name.jpg\", iw, ih, marks (the json's w, h and marks), at, markAt, out, org:\"ITF · WTA · ATP · 2025\", cite:\"Journal 35(6) · p. 570\", title, doi, intro:true|false, zoom:1.6, tag:\"منبع علمی\"}). "
           "The sheet sits at x 60-900, y 1150 and down: left of Instagram's buttons, above the profile row. Create it before the full cards and hide the phase list while it is up.",
    "said": "show them as evidence on my screen", "clip": {"w": 1080, "h": 1920}, "no": no, "sample": first,
    "when": "You quote a number or a finding that a paper supports. The paper does not have to use your words: it has to back what you say, and /cut shows you the papers and the pages first. The page is a real one, with the words that support you marked, so nobody has to take your word for it. "
            "Three or four per reel at most, at the beat where you say the claim. If a paper says something different from you, I ask you first.",
    "alts": [{"k": "cut-source", "l": "First time", "sample": first}, {"k": "cut-source-next", "l": "Next claim", "sample": nxt}],
}
led["numbers"]["cut-source"] = no
led["next"] = no + 1

gid = [g["id"] for g in m["groups"]]
m["groups"].insert(gid.index("yours"), {
    "id": "r-evidence", "tab": "reels", "name": "Evidence",
    "blurb": "Papers behind your claims. After the transcript I look for studies and statements that support what you say, show you the list, and put the real page on screen with your numbers marked. "
             "Or you send me two or three papers and I use those. Sample: the ITF / WTA / ATP nutrition statement (2025) on your match-day reel."})
ids = [i["id"] for i in m["items"]]
m["items"].insert(ids.index("cut-obj-massage-gun") + 1, card)

NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)
print("cards now:", len(m["items"]), "| ledger next:", led["next"], "| samples:", first, nxt)
