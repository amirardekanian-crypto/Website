"""paper_crop.py: one real page of a paper, cropped around a phrase, with the highlight boxes for K.source (the evidence block).

  python paper_crop.py <paper.pdf> --page 14 --phrase "CHO intake of 1-4 g/kg is recommended within the 1-4 hr prematch" --out <reel>/public/evidence/itf-p570
  python paper_crop.py <paper.pdf> --page 14 --find "g/kg"          (lists where a word sits, to pick a phrase)

Writes <out>.jpg (the crop, 1700 px wide: twice the width it is shown at, so a punch-in stays sharp) and <out>.json:
  { "w": 1700, "h": ..., "marks": [[x, y, w, h], ...] (in the picture's own pixels, one box per highlighted line), "page": <printed page label or the pdf page>, "src": the pdf's file name }

The crop is the COLUMN the phrase sits in (journals set two columns), `--above` / `--below` lines of context around the phrase (default 1 and 2).
It never draws on the picture: K.source draws the highlight itself, so it can animate. The picture is an excerpt of the paper: say whose paper it is on screen (K.source does).
The footer line some repositories stamp on a page ("Brought to you by ... Downloaded ...") is cropped away: the crop never reaches the page's bottom 6 percent.
Needs PyMuPDF (`import fitz`, already installed on his PC).
"""
import argparse
import json
import os
import re
import sys

import fitz  # PyMuPDF

LIG = {"ﬁ": "fi", "ﬂ": "fl", "ﬀ": "ff", "ﬃ": "ffi", "ﬄ": "ffl", "–": "-", "—": "-", "−": "-", "‐": "-", "‑": "-", "’": "'", "‘": "'"}


def norm(s):
    for a, b in LIG.items():
        s = s.replace(a, b)
    return re.sub(r"[\s ]+", "", s).lower()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--page", type=int, required=True, help="pdf page, 1-based")
    ap.add_argument("--phrase", help="the words to highlight (en dash or hyphen, spaces do not matter)")
    ap.add_argument("--find", help="list the words that contain this text, with their boxes")
    ap.add_argument("--out", help="output path without extension")
    ap.add_argument("--above", type=int, default=1, help="lines of context above the phrase")
    ap.add_argument("--below", type=int, default=2, help="lines of context below the phrase")
    ap.add_argument("--width", type=int, default=1700, help="width of the crop in pixels")
    a = ap.parse_args()

    doc = fitz.open(a.pdf)
    page = doc[a.page - 1]
    words = page.get_text("words")  # x0, y0, x1, y1, text, block, line, wordno
    if a.find:
        for w in words:
            if a.find.lower() in norm(w[4]):
                print(round(w[0]), round(w[1]), round(w[2]), round(w[3]), repr(w[4]), "block", w[5], "line", w[6])
        return
    if not a.phrase or not a.out:
        sys.exit("--phrase and --out are needed")

    # one string of the page without spaces, each character mapped to its word
    chars, owner = [], []
    for i, w in enumerate(words):
        n = norm(w[4])
        chars.append(n)
        owner += [i] * len(n)
    flat = "".join(chars)
    want = norm(a.phrase)
    k = flat.find(want)
    if k < 0:
        sys.exit("phrase not found on page %d (try --find with a short piece of it)" % a.page)
    if flat.find(want, k + 1) >= 0:
        print("note: the phrase occurs more than once, the first one is used")
    hit = sorted(set(owner[k:k + len(want)]))
    hw = [words[i] for i in hit]

    # the column: the words whose x-range overlaps the phrase's first word and sit in the same text column
    pr = page.rect
    x0 = min(w[0] for w in hw)
    x1 = max(w[2] for w in hw)
    mid = pr.width / 2
    two_col = (x1 < mid + 20) or (x0 > mid - 20)
    if two_col:
        cx0, cx1 = (pr.x0 + 36, mid - 4) if x1 < mid + 20 else (mid + 4, pr.x1 - 36)
    else:
        cx0, cx1 = pr.x0 + 36, pr.x1 - 36
    col = [w for w in words if w[0] >= cx0 - 6 and w[2] <= cx1 + 6 and w[3] < pr.height * 0.94]

    # lines of the column, top to bottom
    rows = {}
    for w in col:
        rows.setdefault(round(((w[1] + w[3]) / 2) / 3), []).append(w)
    keys = sorted(rows)
    lines = [(min(w[1] for w in rows[k2]), max(w[3] for w in rows[k2])) for k2 in keys]
    ph0 = min(w[1] for w in hw)
    ph1 = max(w[3] for w in hw)
    first = max(0, min(i for i, (t, b) in enumerate(lines) if b >= ph0 - 1) - a.above)
    last = min(len(lines) - 1, max(i for i, (t, b) in enumerate(lines) if t <= ph1 + 1) + a.below)
    ty, by = lines[first][0] - 3, lines[last][1] + 3
    rect = fitz.Rect(cx0 - 4, ty, cx1 + 4, by)

    sc = a.width / rect.width
    pix = page.get_pixmap(matrix=fitz.Matrix(sc, sc), clip=rect, alpha=False)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    pix.save(a.out + ".jpg", jpg_quality=92)

    # one box per line of the phrase
    byline = {}
    for w in hw:
        byline.setdefault(round(((w[1] + w[3]) / 2) / 3), []).append(w)
    marks = []
    for k2 in sorted(byline):
        g = byline[k2]
        mx0, mx1 = min(w[0] for w in g), max(w[2] for w in g)
        my0, my1 = min(w[1] for w in g), max(w[3] for w in g)
        marks.append([round((mx0 - rect.x0) * sc, 1), round((my0 - rect.y0) * sc - 2, 1), round((mx1 - mx0) * sc, 1), round((my1 - my0) * sc + 4, 1)])
    json.dump({"w": pix.width, "h": pix.height, "marks": marks, "pdfpage": a.page, "src": os.path.basename(a.pdf)}, open(a.out + ".json", "w"), indent=1)
    print("wrote %s.jpg %dx%d, %d mark box(es)" % (a.out, pix.width, pix.height, len(marks)))


if __name__ == "__main__":
    main()
