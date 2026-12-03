"""Motion Menu update of 2026-12-02 (IONN0410). Amir: "i agree with your picks" (all six); "faster and stronger should be omitted, we should come up with something
that it shows those are not the only ones" (Zoom Out).

  python add_2026-12-02_ionn0410.py        (run once; keeps menu/archive/menu_before_ionn0410_2026-12-02.json, edits menu.json and the ledger)

148 Cross Out (strike-fix) is now built (K.strike). New cards 278-282: Falls Short, Barrier, Battery, Two-Zone Meter, Zoom Out.
Samples are cut straight from the finished reel (ionn0410_v2.mp4; Falls Short from v1). No marks are written.
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = os.path.join(KIT, "menu", "numbers.json")
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_ionn0410_2026-12-02.json")
if os.path.exists(ARCH):
    sys.exit("already run: " + ARCH)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
if led["next"] != 278:
    sys.exit("ledger next is %s, not 278" % led["next"])

CLIP = {"w": 1080, "h": 1920}


def S(r, t0, t1, p):
    return {"showreel": "IONN0410 " + r, "t0": t0, "t1": t1, "poster": p}


# --- 148 Cross Out: now built
c = next(i for i in m["items"] if i["id"] == "strike-fix")
c["label"] = "A clay line is drawn across a word or a row that is wrong, and the text under it dims. It can turn an = into a \u2260."
c["how"] = ("K.strike(el, t, {angle:-4, len:\"112%\", thick:13, color:\"clay\", dim:0.45, shake:10}). It strikes an element of another block: a stamp, a list row, a word of a versus. "
            "angle -62 turns an \"=\" into a \"\u2260\". The line draws from the right, the reading side. dim:false keeps the text bright, shake:0 stops the little shake.")
c["when"] = "One thing you say is wrong or not true: not this, that. Also for an = that is really a \u2260, and for a row in a list you cross off."
c["cut"] = "K.strike"
c["takes"] = ["which word or row", "when the line draws", "the angle and the length", "how much the text dims"]
c["used"] = "IONN0410 (the = becomes a \u2260, and a list row)"
c["said"] = "i agree with your picks"
c["clip"] = dict(CLIP)
c["sample"] = S("v2", 4.9, 7.0, 6.4)

no = led["next"]


def card(id_, group, name, label, when, how, takes, pairs, like, cut, said, sample):
    global no
    it = {"id": id_, "group": group, "kind": "visual", "name": name, "label": label, "takes": takes, "farsi": "words", "used": "IONN0410", "pairs": pairs, "like": like,
          "cut": cut, "how": how, "said": said, "clip": dict(CLIP), "no": no, "sample": sample, "when": when}
    led["numbers"][id_] = no
    no += 1
    return it


new = [
    card("cut-falls-short", "r-curves", "Falls Short",
         "The meter climbs and stops short of a line. A clay cross pops, and it tries again and falls short again.",
         "Something is not enough: the stimulus, the recovery, the food. It shows the gap to the line, not a number.",
         "K.effect({at, ..., short:0.5, lineAt:0.82, missAt, tries:[{text, at}]}). It is the Effect meter with short (where the needle stops, 0 to 1 of the arc), lineAt (the line it has to reach), "
         "missAt (the clay cross) and tries (the label under the meter changes and the needle tries again).",
         ["the line he says is not enough", "where the needle stops and where the line is", "when the cross pops", "each try and its word"],
         ["boop", "thump"], ["cut-effect", "cut-zones"], "K.effect",
         "i agree with your picks", S("v1", 21.4, 29.6, 27.0)),
    card("cut-barrier", "r-curves", "Barrier",
         "Something runs at a goal and a wall stops it. Then the wall sinks and it gets through.",
         "X must not get in the way of Y: fitness must not stop the technique, tiredness must not stop the tactics. The wall is the thing in the way.",
         "K.barrier({at, wall, wallAt, nameAt, run, runAt, hitAt, openAt, goal, goalAt, out, top:1180}). wall is the thing in the way, run is what is stopped, goal is where it has to get. "
         "hitAt is the bump, openAt is when the wall sinks, goalAt is the arrival.",
         ["the wall word", "the word that runs", "the goal word", "the times of the bump, the opening and the arrival"],
         ["thump", "boop"], ["cut-versus", "cut-effect"], "K.barrier",
         "from the reel line: \u0638\u0631\u0641\u06cc\u062a\u200c\u0647\u0627\u06cc \u0641\u06cc\u0632\u06cc\u06a9\u06cc \u0645\u0627\u0646\u0639 \u0627\u062c\u0631\u0627\u06cc \u062a\u06a9\u0646\u06cc\u06a9 \u0648 \u062a\u0627\u06a9\u062a\u06cc\u06a9 \u0646\u0634\u0646; i agree with your picks",
         S("v2", 61.6, 67.6, 65.5)),
    card("cut-battery", "r-curves", "Battery",
         "A battery drains one cell for every thing you name. The last cell leaves it empty and blinking.",
         "Playing uses the body up, it does not build it. Use it when something costs energy and each cost is named: a match, a long rally, a hot day.",
         "K.battery({at, label, labelAt, steps:[{text, at}], out, top:1180}). One cell drains per step, in the order he says them. label is the tag on the corner (what is being spent).",
         ["the tag", "each thing he names and when", "when it goes"],
         ["thump", "boop"], ["cut-effect", "cut-curve"], "K.battery",
         "i agree with your picks", S("v2", 14.6, 21.4, 19.5)),
    card("cut-zones", "r-curves", "Two-Zone Meter",
         "A half-circle meter in two zones. The needle rises to the edge of the first zone and never crosses into the second.",
         "You stay in one zone and never reach the other: playing is only using, it never gets into developing.",
         "K.zones({at, inAt, input, zonesAt, zoneA, zoneB, split:0.62, riseAt, missAt, result, resultAt, tries:[{text, at}], out, top:1150}). zoneA and zoneB are the two zone names, "
         "split is how much of the arc is the first zone, input is what pushes the needle.",
         ["the input", "the two zone names", "the result word", "the tries and when"],
         ["boop", "thump"], ["cut-falls-short", "cut-effect"], "K.zones",
         "i agree with your picks", S("v2", 21.4, 29.6, 27.0)),
    card("cut-zoomout", "r-words", "Zoom Out",
         "Two words land big. Then the picture pulls back: they are two small tiles that feed a bigger goal.",
         "Not only these two: they serve something bigger. Use it when you list the obvious things and then say what they are really for.",
         "K.zoomout({a, aAt, b, bAt, pullAt, big, sub, bigAt, out, top:1180}). a and b are the two small words, big is the bigger goal, sub is the line under it, pullAt is the pull back.",
         ["the two small words", "the big goal and its line", "when each lands and when it pulls back"],
         ["whoosh", "thump"], ["cut-versus", "cut-barrier"], "K.zoomout",
         "faster and stronger should be omitted, we should come up with something that it shows those are not the only ones; i agree with your picks",
         S("v2", 57.2, 61.9, 60.3)),
]
ids = [i["id"] for i in m["items"]]
after = {"r-curves": "cut-effect", "r-words": None}
# the curves cards go after Effect, Zoom Out ends the Words group
gi = [i for i, x in enumerate(m["items"]) if x["group"] == "r-words"][-1]
curves = [n for n in new if n["group"] == "r-curves"]
words = [n for n in new if n["group"] == "r-words"]
m["items"][gi + 1:gi + 1] = words
ei = [i["id"] for i in m["items"]].index("cut-effect")
m["items"][ei + 1:ei + 1] = curves
led["next"] = no
NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)
print("cards:", len(m["items"]), "| ledger next:", led["next"])
