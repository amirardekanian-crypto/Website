"""Motion Menu update of 2026-10-02 (third run, background plates). His words (Amir): "lets start with generating images that you think will be used the most, we can replace those old courts
if you have new ideas." and, answering the plan: "yes go ahead".

  python add_2026-10-02_plates.py        (run once; it keeps menu/archive/menu_before_plates_2026-10-02.json and edits menu.json and the number ledger)

New cards (numbers 245-254 from the ledger) in a new group, Backgrounds: the ten generated photo plates (kit/assets/img/plate-*.jpg, made 2026-10-02 with gpt_image_2_5: empty courts, a gym,
a stadium, paper; no people, no text, no yellow). Every card block that is a full-screen card takes plate:"name" (K.plate). Samples come from showreel 9 (kit/showreel/build_showreel9.py):
one demo per plate on his SGUW4377 footage. No marks are written: these are new, he has not seen them on the page yet.
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = r"C:\Users\Amir\OneDrive\Документы\GitHub\Website\Content\motion\numbers.json"
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_plates_2026-10-02.json")
DEMOS = os.path.join(r"C:\Users\Amir\Videos\Reels\kit-showreel9", "demo_times.json")

if os.path.exists(ARCH):
    sys.exit("already run (the archive exists): " + ARCH)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
dt = json.load(open(DEMOS, encoding="utf-8"))
by = {i["id"]: i for i in m["items"]}


def S(key):
    t0, d = dt["start"][key], dt["dur"][key]
    return {"showreel": 9, "t0": round(t0, 2), "t1": round(t0 + d, 2), "poster": round(t0 + d * 0.62, 2)}


SAID = "lets start with generating images that you think will be used the most, we can replace those old courts if you have new ideas"
USE = "Every full-screen card takes it: K.question, K.number, K.list (card) and K.chapter (card), and the 3D courts behind the court. "
TAKES = ["which card it sits under", "how dark it is under the type", "how far it pushes in"]


def card(id_, name, label, when, how, sample, like=None):
    c = {"id": id_, "group": "r-plates", "kind": "visual", "name": name, "label": label, "takes": TAKES, "farsi": "none", "used": "a full-screen card", "pairs": [], "like": like or [],
         "cut": "K.plate", "how": how, "clip": {"w": 1080, "h": 1920}, "no": led["next"], "sample": sample, "when": when}
    if not by:  # the first card carries his words
        pass
    led["numbers"][id_] = led["next"]
    led["next"] += 1
    return c


def how(name, example):
    return example + ". Options: scrim 0 to 1 (how much it is darkened), push 0.07 (the slow zoom), origin. Photo in kit/assets/img/plate-" + name + ".jpg, 1080 x 1920."


plates = [
    ("clay-low", "Clay Court Low", "clay_low",
     "The clay court from ground level: a white line running away across warm red clay, soft focus, no sky.",
     "Under a question card or a number when the reel is about the court, speed or distance, or any time you want the brand clay with a real texture instead of a flat colour. Replaces the old clay photo (the question card's court look now uses it). Keep type in the top two thirds.",
     how("clay-low", "K.question(lines, {look:\"clay\", plate:\"clay-low\"}); K.number(\"4\", {look:\"clay\", plate:\"clay-low\"})")),
    ("clay-corner", "Clay Court Corner", "clay_corner",
     "Looking down on a corner where two white lines meet on clay. The calmest of the clay plates: lots of empty surface.",
     "Long or heavy type: a number with a unit, a question with a stamped line. The empty clay keeps the type clean. Good for a banana, a gram, an amount.",
     how("clay-corner", "K.number(\"25\", {look:\"clay\", unit:\"...\", plate:\"clay-corner\"})")),
    ("green-low", "Green Court Low", "green_low",
     "A dark green hard court from ground level, a white line running away. Serious and quiet.",
     "A question or a statement that should feel calm and serious, in the brand green. Replaces the old green photo.",
     how("green-low", "K.question(lines, {look:\"clay\", plate:\"green-low\"})")),
    ("green-corner", "Green Court Corner", "green_corner",
     "Looking down on a corner of white lines on a green court. Flat, clean, plenty of empty surface.",
     "A number card in green, or any card where you want the green of your brand without a flat colour.",
     how("green-corner", "K.number(\"4\", {look:\"clay\", plate:\"green-corner\"})")),
    ("ball-on-line", "Ball on the Line", "ball_line",
     "A worn tennis ball landing on a white clay line, a puff of red dust. A frozen moment in macro.",
     "The hinge image for speed, reaction or a close call (in or out). A chapter card or a short statement about a moment. The ball sits low right: keep the type above it and the stamp off the ball. The ball is felt yellow-green, which is its own colour, not a graphic colour.",
     how("ball-on-line", "K.chapter(2, \"...\", {variant:\"card\", look:\"clay\", plate:\"ball-on-line\"})")),
    ("net-dark", "Net in a Dark Hall", "net_dark",
     "The net and its white tape in a dark indoor hall, cool light, deep charcoal. Moody.",
     "An ink card for a statement, a closer or the claim of a reel: the match, the pressure. White type reads well; stamps in clay show up.",
     how("net-dark", "K.question(lines, {look:\"ink\", plate:\"net-dark\"})")),
    ("stadium-dusk", "Stadium at Dusk", "stadium",
     "An empty stadium at dusk, blue-grey, floodlights on, the court in front. The one blue plate.",
     "A chapter card for competition parts: before, during and after a match, a tournament day. Blue is not in your palette: use it as an occasional change of colour, with the ink look.",
     how("stadium-dusk", "K.chapter(3, \"...\", {variant:\"card\", look:\"ink\", plate:\"stadium-dusk\"})")),
    ("gym-dark", "Gym, Dark", "gym_dark",
     "A dark empty gym: rubber floor, a rack and plates in soft focus, cool light.",
     "Strength and body topics: body weight, loads, training. An ink card with a number (the digits turn clay-2). It is a training plate: do not put it under food or court words.",
     how("gym-dark", "K.number(\"70\", {look:\"ink\", unit:\"...\", plate:\"gym-dark\"})")),
    ("gym-chalk", "Gym, Chalk", "gym_chalk",
     "Chalk dust drifting in the dark over a rubber floor, a barbell in soft focus.",
     "Effort, recovery, protein, heavy work. Best with a number or a stamp: thin white type gets lost in the dust, so use big digits (clay-2) or stamps.",
     how("gym-chalk", "K.number(\"40\", {look:\"ink\", unit:\"...\", plate:\"gym-chalk\"})")),
    ("paper", "Paper", "paper",
     "A warm off-white paper with a faint chalk grain. No picture, only texture.",
     "Chapter cards, lists and checklists in the paper look, when you want dark type on a quiet page. The drum list with no numbers sits well on it.",
     how("paper", "K.list(items, {look:\"paper\", numbers:false, plate:\"paper\"})")),
]
m["groups"].insert([g["id"] for g in m["groups"]].index("yours"), {
    "id": "r-plates", "tab": "reels", "name": "Backgrounds",
    "blurb": "Photo backgrounds that go under a full-screen card: empty courts, a gym, a stadium, paper. Generated for you on 2026-10-02, no people, no text, nothing yellow. Any card takes one (plate:\"name\"), with a slow push-in so it never reads as a still. Mark each one: Keep, Maybe or Drop."})
after = "cut-font-amiri"
first = True
for pid, name, key, label, when, hw in plates:
    c = card("cut-plate-" + pid, name, label, when, hw, S(key), like=["cut-question-card", "cut-number-slam"])
    if first:
        c["said"] = SAID
        first = False
    idx = [i["id"] for i in m["items"]].index(after)
    m["items"].insert(idx + 1, c)
    by[c["id"]] = c
    after = c["id"]

# the question card knows its new look
q = by["cut-question-card"]
q["how"] = "K.question(lines, {look:\"clay\", wipeVariant:\"iris\", lineAt, emSize:214, plate:\"clay-low\"}). plate puts a photo under the card (menu 245 to 254); emSize shrinks the stamped line when it is long."
q["takes"] = ["the lines", "the one that is stamped", "iris, push or clay wipe", "a photo background"]
n = by["cut-number-slam"]
n["how"] = n["how"].rstrip(".") + ". plate:\"name\" puts a photo under the card (menu 245 to 254)."
n["takes"] = n["takes"] + ["a photo background"]

NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)
print("cards now:", len(m["items"]), "| ledger next:", led["next"])
for i in m["items"]:
    if i["id"].startswith("cut-plate"):
        print(i["no"], i["id"], "|", i["name"], "|", i["sample"])
