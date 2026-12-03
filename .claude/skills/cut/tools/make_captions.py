"""Karaoke caption chunks for K.captions: Whisper's words (DTW times, on the EDITED clock) + the spelling corrections you wrote for this clip, grouped into lines of 3-4 words.

  python make_captions.py <reel>/out/transcript.edited.json --fixes <work>/captions/fixes.json --out <work>/captions/captions.json [--max-words 4] [--max-chars 26]

fixes.json: [[source_seconds_of_the_word, "Whisper's word", "my reading"], ...]. "" merges the word into the one before it (a split half-space word). Western digits become Persian.
Whisper mishears Farsi (it wrote مرز for موز, کارید for کنید): read the transcript, write the fixes, and SHOW him captions.txt before the reel ships.
Writes captions.json ([{t0, t1, text, words:[{t0, t1, text}]}], the list K.captions takes) and captions.txt (the script for him to read).
A run of 4 or more words with the same start time is Whisper repeating itself (a hallucinated run): it is dropped.
"""
import argparse
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("words")
ap.add_argument("--fixes", default=None)
ap.add_argument("--out", default="captions.json")
ap.add_argument("--max-words", type=int, default=4)
ap.add_argument("--max-chars", type=int, default=26)
ap.add_argument("--clock", choices=["edited", "src"], default="edited", help="times on the edited clock (a reel) or in SOURCE seconds (a showreel demo that maps them itself)")
a = ap.parse_args()

PD = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
words = json.load(open(a.words, encoding="utf-8"))
# drop a hallucinated run: 4 or more words in a row with the same start
keep, i = [], 0
while i < len(words):
    j = i
    while j + 1 < len(words) and abs(words[j + 1]["src_start"] - words[i]["src_start"]) < 1e-6:
        j += 1
    if j - i + 1 >= 4:
        print("dropped a repeated run of %d words at source %.2f s" % (j - i + 1, words[i]["src_start"]))
    else:
        keep += words[i:j + 1]
    i = j + 1
fixes = {(round(t, 2), o): n for t, o, n in json.load(open(a.fixes, encoding="utf-8"))} if a.fixes else {}
used, ws = set(), []
for w in keep:
    txt = w["text"]
    for (t, o), n in fixes.items():
        if abs(w["src_start"] - t) < 0.035 and txt == o:
            txt = n
            used.add((t, o))
            break
    if txt == "":
        continue
    ws.append({"t0": w["src_start" if a.clock == "src" else "start"], "t1": w["src_end" if a.clock == "src" else "end"], "text": txt.translate(PD)})
for k in fixes:
    if k not in used:
        print("UNMATCHED FIX:", k)

STOPS = ".،؟?!"
strip = lambda s: s.rstrip(".،,!")
chunks, cur = [], []
for i, w in enumerate(ws):
    cur.append(w)
    gap = (ws[i + 1]["t0"] - w["t1"]) if i + 1 < len(ws) else 9
    chars = sum(len(x["text"]) for x in cur) + len(cur) - 1
    nxt = len(ws[i + 1]["text"]) + 1 if i + 1 < len(ws) else 99
    if w["text"][-1] in STOPS or gap > 0.35 or len(cur) >= a.max_words or chars + nxt > a.max_chars:
        chunks.append(cur)
        cur = []
if cur:
    chunks.append(cur)
out = []
for k, c in enumerate(chunks):
    t0 = max(0, c[0]["t0"] - 0.04)
    nxt = chunks[k + 1][0]["t0"] - 0.04 if k + 1 < len(chunks) else c[-1]["t1"] + 0.3
    t1 = min(nxt, c[-1]["t1"] + 0.3)
    wl = [{"t0": round(x["t0"], 3), "t1": round(x["t1"], 3), "text": strip(x["text"]) if j == len(c) - 1 else x["text"].rstrip("،,")} for j, x in enumerate(c)]
    out.append({"t0": round(t0, 3), "t1": round(max(t1, t0 + 0.25), 3), "text": " ".join(x["text"] for x in wl), "words": wl})
json.dump(out, open(a.out, "w", encoding="utf-8"), ensure_ascii=False)
open(a.out.rsplit(".", 1)[0] + ".txt", "w", encoding="utf-8").write("\n".join("%6.1f  %s" % (o["t0"], o["text"]) for o in out))
print("%d caption lines, %d words (%s)" % (len(out), sum(len(c) for c in chunks), a.out))
