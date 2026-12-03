"""Motion Menu update of 2026-10-02 (SGUW4377): every motion built or changed for the match-day nutrition reel goes on his menu, and the cards whose advice changed are corrected.
His words (Amir, 2026-10-02): "any animation that you added or created for this, needs to be added to our motion menu".

  python add_2026-10-02_sguw4377.py        (run once; it keeps menu/archive/menu_before_2026-10-02.json and edits menu.json and the number ledger)

New cards (numbers 226-231 from the ledger): Effect, Phase List, Climb, Big Mark, Karaoke Captions (new group Captions), Reframe.
Updated cards: Range (now built, two forms), Drum (a form without numbers), Studio Swap, Word Behind, Number Behind, Word Stack, Chapter, Drift (advice changed: he vetoed being made small and low).
Samples come from showreel 7 (kit/showreel/build_showreel7.py, on his SGUW4377 footage).
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = r"C:\Users\Amir\OneDrive\Документы\GitHub\Website\Content\motion\numbers.json"
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_2026-10-02.json")

if os.path.exists(ARCH):
    sys.exit("already run (the archive exists): " + ARCH)
os.makedirs(os.path.dirname(ARCH), exist_ok=True)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
by = {i["id"]: i for i in m["items"]}


def S(t0, t1, poster):
    return {"showreel": 7, "t0": t0, "t1": t1, "poster": poster}


# sample windows on showreel 7's clock (kit-showreel7/out/timemap.json)
SAMPLE = {
    "reframe": S(0.0, 8.0, 3.6),
    "mark": S(8.0, 13.6, 11.0),
    "effect": S(13.6, 20.6, 18.9),
    "range_behind": S(20.6, 29.2, 25.5),
    "phase": S(29.2, 39.4, 38.0),
    "captions": S(39.4, 48.4, 44.0),
    "drum_nonum": S(48.4, 55.2, 51.0),
    "climb": S(55.2, 63.2, 61.5),
    "range_card": S(63.2, 69.8, 67.5),
}


def card(id_, group, name, label, when, how, takes, farsi, used, pairs, like, cut, said, sample, mark=None, alts=None):
    c = {"id": id_, "group": group, "kind": "visual", "name": name, "label": label, "takes": takes, "farsi": farsi, "used": used, "pairs": pairs}
    if like:
        c["like"] = like
    c["cut"] = cut
    c["how"] = how
    if said:
        c["said"] = said
    c["clip"] = {"w": 1080, "h": 1920}
    c["no"] = led["next"]
    led["numbers"][id_] = led["next"]
    led["next"] += 1
    c["sample"] = sample
    if mark:
        c["mark"] = mark
    if alts:
        c["alts"] = alts
    c["when"] = when
    return c


def insert_after(after_id, item):
    idx = [i["id"] for i in m["items"]].index(after_id)
    m["items"].insert(idx + 1, item)
    by[item["id"]] = item


# ------------------------------------------------------------------ new cards
insert_after("cut-time-saved", card(
    "cut-effect", "r-curves", "Effect",
    "One thing acts on another, drawn: what you eat and drink runs down an arrow into a meter, and the needle sweeps up with an overshoot and a ring.",
    "You say that one thing affects another, like what you eat and drink on match day affecting performance. Show the cause, the arrow and the effect, never just write the word. The meter has no numbers: it is a drawn idea.",
    "K.effect({at, cookAt, drinkAt, arrowAt, gaugeAt, riseAt, out, labels:{cook, drink, result}, top:1150}). The icons are a bowl and a bottle: change them for another cause.",
    ["the cause words (what you eat, what you drink)", "the effect word (performance)", "when each one is said", "when the needle rises"],
    "yes", "your own video", ["boop", "whoosh", "riser", "thump"], ["cut-curve"], "K.effect",
    "i loved the animation in 11th second", SAMPLE["effect"], mark="keep"))

insert_after("cut-checklist", card(
    "cut-phase", "r-lists", "Phase List",
    "A list kept on screen for a whole part of the reel. A header names the phase and the rows fill as you say each item, with the amounts you gave.",
    "A reel in phases (before, during, after) with items and amounts. One list per phase, rows in the order you say them, short words. A chapter band introduces the phase and this list takes over for the details. A phase can have two lists (between rounds, then the last match).",
    "K.phase(n, title, rows, {at, out, hide:[[t0,t1]]}). A row is {label, amount, at, sub, subAt, tickAt}. Create it BEFORE the full cards so they sit above it.",
    ["the phase number and name", "the rows: a word and its amount", "a sub-line under a row", "a tick when it is done", "when each row is said", "when it slides away for another block"],
    "yes", "your own video", ["whoosh", "knock", "plink"], ["cut-checklist", "cut-chapter-band"], "K.phase",
    "on each phase, i want you to keep a list on the screen", SAMPLE["phase"], mark="keep"))

insert_after("cut-loop", card(
    "cut-climb", "r-lists", "Climb",
    "A staircase of 2 to 4 steps that rises toward the left. Each step grows when you say it and lights up, and an up-arrow says MORE.",
    "An escalation: more of this, so more of that (hot weather, more sweat, more need). It is not a loop (use Loop) and not a plain sequence (use Steps).",
    "K.climb(steps, {at, nodeAt:[t,t,t], out})",
    ["the steps (2 to 4)", "when each one is said"],
    "yes", "your own video", ["knock", "swish", "chime"], ["cut-steps", "cut-loop"], "K.climb",
    "you can either choose another one, or create another motion", SAMPLE["climb"]))

insert_after("cut-tag", card(
    "cut-mark", "r-words", "Big Mark",
    "One giant symbol slams onto the screen with a ring and a shake. A question mark after a surprising list.",
    "The one dramatic beat of a reel that is a question or a shock: a bottle of water + a banana + a big question mark. Once per reel, and keep it clear of your face and of any other text.",
    "K.mark(\"؟\", {at, out, y, size}). The question mark of the font is small: size 560 gives a glyph about 350 px tall.",
    ["the symbol", "when it lands", "how big"],
    "none", "your own video", ["boom", "thump"], ["cut-stamp", "cut-question-card"], "K.mark",
    "add a plus in between and a big question mark on the screen to make it dramatic", SAMPLE["mark"], mark="keep"))

m["groups"].insert([g["id"] for g in m["groups"]].index("yours"), {
    "id": "r-captions", "tab": "reels", "name": "Captions",
    "blurb": "The words you say, on screen, in your caption band. /cut makes them in the karaoke style you picked."})
insert_after("cut-cta", card(
    "cut-captions", "r-captions", "Karaoke Captions",
    "One white line of 3 or 4 words in your caption band. The word you are saying lights up.",
    "Every reel. They go off while a big word is on screen (a full card, a word behind your head) and come back after. They never touch another text, and the Farsi is corrected by hand and read by you before it ships.",
    "K.captions(chunks, {hide:[[t0,t1], ...]}). Chunks come from tools/make_captions.py, with a fixes.json for the mistakes Whisper makes in Farsi.",
    ["the lines", "the spans where they hide", "the colour of the lit word"],
    "words", "your own video", [], None, "K.captions",
    "i prefer karaoke for my captions", SAMPLE["captions"], mark="keep"))

insert_after("there-and-back", card(
    "reframe", "m-camera", "Reframe",
    "Zoom closer and move you down or up inside the frame: your face stays out of the caption band on a tight cut-in, or there is room for type above or below your head.",
    "Run the whole reel closer when you sit small (about 1.10x) and cut in tighter on a stressed line (1.22x), moved down 40 to 50 px. It does not make you smaller: for words behind your head, put them behind your head.",
    "Cut plan: {zoom:1.22, shift:40, punch:true}. shift is in px (+ moves you down, - up), at most 864 x (zoom-1) down and 1056 x (zoom-1) up.",
    ["how far in", "how far down or up", "which cut it starts on"],
    "none", "", ["whoosh"], ["push-in", "drift"], "plan",
    "you can zoom, you can move me up or down ... bring me closer", SAMPLE["reframe"]))

# ------------------------------------------------------------------ updated cards
r = by["span"]
r.update({
    "label": "A range as two odometers with the word between them, like 140 to 210 g. The first number you say is on the right and lands on its word, the second lands with a ring.",
    "when": "A range you say: 8 to 12 reps, 140 to 210 g, 400 to 800 ml, 1 to 1.2 g per kg. Behind your head at your own size, or a full card with a line above (before the next session) and a unit under.",
    "how": "K.range(a, b, {mode:\"behind\"|\"card\", seg, at, aLand, bLand, out, unit, pre, dim, look}). Behind needs the cut-out: put it behind your head, no studio swap.",
    "takes": ["the two numbers", "the unit", "a line above the numbers", "when each number lands"],
    "used": "behind you or a full card",
    "pairs": ["snare-roll", "boom", "thump", "whoosh"],
    "like": ["cut-number-behind", "cut-number-slam"],
    "cut": "K.range",
    "clip": {"w": 1080, "h": 1920},
    "sample": SAMPLE["range_behind"],
    "alts": [{"k": "span", "l": "Behind you", "sample": SAMPLE["range_behind"]}, {"k": "span-card", "l": "Full card", "sample": SAMPLE["range_card"]}],
})

d = by["cut-drum-video"]
d["alts"].append({"k": "cut-drum-nonum", "l": "No numbers", "sample": SAMPLE["drum_nonum"]})
d["how"] = "K.list(items, {mode:\"video\"|\"card\", numbers:false, at, itemAt, flatAt, out}). numbers:false takes the numerals off."
d["when"] = d["when"].rstrip() + " Turn the numbers off when the items have no order (foods, sources, options): numerals say \"in this order\"."

s = by["cut-studio-swap"]
s["label"] = "The room turns into a studio colour and only you stay, at your own size."
s["when"] = "A hinge of the reel when you want the room to become a colour. Pass lower:false: you said not to make you small and send you down, so never sink you to make room for type. Put words behind your head instead."
s["how"] = "K.backdrop(seg, {at, out, tone, variant, lower:false}). Needs the cut-out. lower:true sinks you: do not use it."

w = by["cut-word-behind"]
w["when"] = w["when"].rstrip() + " Behind your head at your own size, the hair covering the bottom edge of the letters and the wall dimmed. Captions go off while it is on screen."
w["how"] = "K.behind(seg, [{text, size, top}], {at, out, dim:0.45}). Needs the cut-out. No studio swap."

n = by["cut-number-behind"]
n["how"] = "K.slamBehind(seg, \"12\", {at, landAt, out, top}) + K.tag(unit). Needs the cut-out. Behind your head at your own size, no studio swap that sinks you."
n["when"] = "The number is the hinge of the reel. Your best one. Put it behind your head at your own size: the studio swap that sinks you is vetoed."

ws = by["cut-word-stack"]
assert "studio swap" in ws["when"], ws["when"]
ws["when"] = "A short echo above your head, behind it. No studio swap that sinks you."

ch = by["cut-chapter-band"]
ch["when"] = ch["when"].rstrip() + " Use it when you first introduce the parts; the Phase List takes over when you get into the details."

by["drift"]["how"] = "Not built as a slide. Reframe now moves you down or up per cut (shift); an animated sideways slide still needs a per-segment origin in plan_to_clips.py."

for g in m["groups"]:
    if g["id"] == "r-words":
        g["blurb"] = "One word or one short phrase you stress. Captions have their own group."
    if g["id"] == "m-camera":
        g["blurb"] = "Moves on your own footage. The first four come from the cut plan, not from a block."

NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)  # same format as the repo file (indent 1, LF, final newline)
print("cards now:", len(m["items"]), "| ledger next:", led["next"])
for i in m["items"]:
    if i["id"] in ("cut-effect", "cut-phase", "cut-climb", "cut-mark", "cut-captions", "reframe"):
        print(i["no"], i["id"], i["name"])
