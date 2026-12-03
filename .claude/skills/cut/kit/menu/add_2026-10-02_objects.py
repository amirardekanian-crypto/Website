"""Motion Menu update of 2026-10-02 (fourth run, the object cut-outs). His words (Amir): "i dont always talk about foods, think ahead, dont think back" (he is an S&C coach: gym training, strength,
acceleration, deceleration, recovery, injury, sport psychology, rest, effort, nutrition, time, force), "yes go ahead and generate 20, think of anything else you may need later", "download the app you need,
try 1 or 2, test and see if its worth doing", then "yes go ahead" (build the blocks).

  python add_2026-10-02_objects.py        (run once; it keeps menu/archive/menu_before_objects_2026-10-02.json and edits menu.json and the number ledger)

New group Objects (cards 255-276): Object (K.object, four ways in), Object Row (K.things), and the 20 generated objects, one card each. Effect (226) gets a form "Any object".
Samples come from showreel 10 (kit/showreel/build_showreel10.py). No marks are written.
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = r"C:\Users\Amir\OneDrive\Документы\GitHub\Website\Content\motion\numbers.json"
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_objects_2026-10-02.json")
DEMOS = r"C:\Users\Amir\Videos\Reels\kit-showreel10\demo_times.json"

if os.path.exists(ARCH):
    sys.exit("already run (the archive exists): " + ARCH)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
dt = json.load(open(DEMOS, encoding="utf-8"))
by = {i["id"]: i for i in m["items"]}


def S(t0, t1, poster=None):
    return {"showreel": 10, "t0": round(t0, 2), "t1": round(t1, 2), "poster": round(poster if poster is not None else t0 + (t1 - t0) * 0.62, 2)}


def demo(key):
    t0 = dt["start"][key]
    return S(t0, t0 + dt["dur"][key])


def obj(slug):
    a, b = dt["objects"][slug]
    return S(a, b, a + 1.5)


def card(id_, name, label, when, how, sample, takes, farsi="none", pairs=None, like=None, cut="K.object", used="your own video", said=None):
    c = {"id": id_, "group": "r-objects", "kind": "visual", "name": name, "label": label, "takes": takes, "farsi": farsi, "used": used, "pairs": pairs or ["boop", "thump"], "like": like or [],
         "cut": cut, "how": how, "clip": {"w": 1080, "h": 1920}, "no": led["next"], "sample": sample, "when": when}
    if said:
        c["said"] = said
    led["numbers"][id_] = led["next"]
    led["next"] += 1
    return c


SAID = "i dont always talk about foods, think ahead, dont think back. im a s&C coach, i talk about training in the gym, strength, acceleration, decelration, recovery, injury, sport psychology, rest, effort, nutrition, time, force"
cards = []

o = card("cut-object", "Object",
         "A real object, cut out of a photo, pops onto your chest while you say what it is. It comes in four ways: pops, drops and bounces, rises, or slides in from the side.",
         "You name a thing you can point at: a kettlebell, a stopwatch, a foam roller. One object at a time, beside your face or on your chest, never on your face. It is the picture of the word, so say the word first.",
         "K.object(\"stopwatch\", {at, out, x:330, y:1280, w:430, h:430, enter:\"pop\"|\"drop\"|\"rise\"|\"slide\", from:\"left\"|\"right\", rot, float:true, rim:false}). x and y are the centre, w and h the box it fits in. rim:true gives black objects a thin light edge on a dark picture. Stay out of y 230-470 and right of x 915 below y 1171.",
         demo("pop"), ["which object", "when it comes in and goes", "pop, drop, rise or slide", "where and how big"], like=["cut-things"], said=SAID)
o["alts"] = [{"k": "cut-object", "l": "Pop", "sample": demo("pop")}, {"k": "cut-object-drop", "l": "Drop", "sample": demo("drop")},
             {"k": "cut-object-rise", "l": "Rise", "sample": demo("rise")}, {"k": "cut-object-slide", "l": "Slide", "sample": demo("slide")}]
cards.append(o)

cards.append(card("cut-things", "Object Row",
                  "A row of two to four objects. Each one pops in as you say it, with one word under it. A plus sign can sit between them. The first one you say is on the right, as Farsi reads.",
                  "You list a few things you can show: water and half an hour, a kettlebell and a band, training and rest. One word under each, your word. Keep it on your chest, left of the buttons: the row stays inside x 60-915.",
                  "K.things([{obj:\"water-bottle\", label:\"...\", at}, {obj:\"stopwatch\", label:\"...\", at}], {y:1230, cell:300, h:300, plus:true, out, enter:\"pop\"|\"drop\"|\"rise\", rim:false, labelSize:60}). The cell shrinks by itself so 4 objects fit.",
                  demo("things"), ["the objects", "the word under each", "a plus between them", "when each one is said"], farsi="words", like=["cut-object", "cut-chips"], cut="K.things"))

# the 20 objects: slug, name, what it is, when (his topics)
OBJ = [
    ("stopwatch", "Stopwatch", "A classic stopwatch with a white dial and a clay-red second hand.",
     "Time: a sprint time, a reaction time, rest between sets, how long something takes. It sits next to the number you say.", ["time", "acceleration"]),
    ("barbell", "Barbell", "A barbell loaded with black plates.",
     "Strength and force: heavy lifts, squat, deadlift, load. Wide, so give it a wide box (w 560, h 300).", ["strength", "force"]),
    ("dumbbell", "Dumbbell", "A black hex dumbbell with a steel handle.",
     "Gym strength work: one-arm and accessory lifts, shoulder and arm injury prevention. Wide: w 560.", ["strength"]),
    ("kettlebell", "Kettlebell", "A matte black kettlebell.",
     "Power and the hips: swings, acceleration, hinge work. A strong, round shape that fills its box.", ["strength", "acceleration"]),
    ("band", "Resistance Band", "A clay-red resistance band in a loose coil.",
     "Activation, warm-up, shoulder and hip injury prevention, rehab. It is clay-coloured, so it sits well on a dark or paper card.", ["injury", "warm-up"]),
    ("cones", "Cones", "Three terracotta training cones in a row.",
     "Acceleration and deceleration, change of direction, distances to run. Pair it with the court motions.", ["acceleration", "deceleration"]),
    ("shoe", "Tennis Shoe", "A white tennis shoe with clay soles and laces.",
     "Footwork, deceleration, ankles, court movement. The one that ties the gym to the court.", ["deceleration", "tennis"]),
    ("racket", "Racket", "A black tennis racket.",
     "Tennis itself: the serve, power, the sport you train people for. Tall and thin: give it a tall box (w 380, h 560). Its strings are fine and only read on a light picture.", ["tennis"]),
    ("foam-roller", "Foam Roller", "A dark green foam roller.",
     "Recovery and soreness, mobility. Wide: w 560. Dark green, so on a dark card it needs a light plate.", ["recovery"]),
    ("ice-pack", "Ice Pack", "A blue gel ice pack with a black strap.",
     "Injury and swelling, cold recovery. The one blue object: use it where cold is the point.", ["injury", "recovery"]),
    ("hr-watch", "Heart-Rate Watch", "A black sports watch with a clay strap and a plain dark screen.",
     "Effort and intensity: heart rate, monitoring, how hard a session was. The screen is blank on purpose: no numbers that could be wrong.", ["effort"]),
    ("brain", "Brain", "A clean model of a human brain.",
     "Sport psychology: focus, decisions, mindset, pressure. The one object for the mind.", ["psychology"]),
    ("sled", "Sled", "A black push sled with plates.",
     "Acceleration and pushing force: the first steps, driving into the ground.", ["acceleration", "force"]),
    ("force-plate", "Force Plate", "A thin black force plate with a cable.",
     "Force and testing: jump tests, left and right differences, data. Flat and wide: w 560, h 300.", ["force"]),
    ("medicine-ball", "Medicine Ball", "A black medicine ball with a clay band.",
     "Rotational power, throws, core work, the power behind a serve or a forehand.", ["strength", "tennis"]),
    ("knee-brace", "Knee Brace", "A black knee sleeve with side supports.",
     "Injury and return to play: the knee, rehab. Tall: give it a tall box (w 380, h 520).", ["injury"]),
    ("water-bottle", "Water Bottle", "A clear water bottle with a dark green cap.",
     "Hydration and nutrition on match day and in training. Clear glass-like plastic: on a busy shirt it can get lost, so use a calm part of the picture.", ["nutrition"]),
    ("pillow", "Pillow", "A white pillow.",
     "Rest and sleep: recovery between sessions. White, so it needs a darker or coloured part of the picture behind it.", ["rest", "recovery"]),
    ("hurdle", "Hurdle", "A black plyometric hurdle.",
     "Jumps, plyometrics, deceleration, reactive strength.", ["deceleration", "force"]),
    ("massage-gun", "Massage Gun", "A black percussion massage gun.",
     "Recovery and soreness. Tall: give it a tall box (w 420, h 520).", ["recovery"]),
]
for slug, name, label, when, topics in OBJ:
    cards.append(card("cut-obj-" + slug, name, label + " Cut out of a generated photo, with a soft shadow.", when,
                      "K.object(\"%s\", {at, out, x, y, w, h}) or K.things([{obj:\"%s\", label:\"...\", at}], {...}). File kit/assets/obj/%s.webp (a cut-out with a baked shadow)." % (slug, slug, slug),
                      obj(slug), ["where it sits", "how big", "the word under it"], like=["cut-object", "cut-things"], cut="K.object"))

# the group goes just before "Yours"
m["groups"].insert([g["id"] for g in m["groups"]].index("yours"), {
    "id": "r-objects", "tab": "reels", "name": "Objects",
    "blurb": "Real objects, cut out of photos, that pop in as you say what they are: gym tools, tennis, recovery, time, effort, the mind. Generated for you on 2026-10-02 and cut out on your PC. "
             "The words under them in the samples are my placeholders: tell me the word you say and I use that."})
after = "cut-plate-paper"
for c in cards:
    idx = [i["id"] for i in m["items"]].index(after)
    m["items"].insert(idx + 1, c)
    by[c["id"]] = c
    after = c["id"]

# Effect: a form with any object in its two slots
e = by["cut-effect"]
e["alts"] = [{"k": "cut-effect", "l": "Bowl and bottle", "sample": e["sample"]}, {"k": "cut-effect-objects", "l": "Any object", "sample": demo("effect")}]
e["how"] = e["how"] + " For another cause pass cookObj and drinkObj (object names, menu 255 and up): K.effect({..., cookObj:\"kettlebell\", drinkObj:\"pillow\", labels:{cook:\"...\", drink:\"...\", result:\"...\"}})."
e["takes"] = e["takes"] + ["any object in the two slots"]

NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)
print("cards now:", len(m["items"]), "| ledger next:", led["next"])
for c in cards:
    print(c["no"], c["id"], "|", c["name"], "|", c["sample"])
