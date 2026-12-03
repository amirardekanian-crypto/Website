"""Motion Menu update of 2026-10-02 (second run, captions and fonts). His words (Amir): "for the captions, add all of the captions that you created, but we are using karaoke for now, and add other fonts,
have a research and give me like 5-10 different fonts to choose. my pick is this one already, but lets look for some trend farsi fonts".

  python add_2026-10-02_captions.py        (run once; it keeps menu/archive/menu_before_captions_2026-10-02.json and edits menu.json and the number ledger)

New cards (numbers 232-244 from the ledger): the five other caption looks (Pill, Stamp, Paper Strip, Glass, Editorial) in the group Captions, and eight caption fonts in a new group, Caption fonts.
Karaoke Captions (230) stays the one in use. Every sample is cut from showreel 8 (kit/showreel/build_showreel8.py): the same four seconds of his SGUW4377 footage in every demo, so only the look or the font changes.
The fonts he has heard are trendy (Yekan Bakh, Morabba, Kalameh, Peyda, Dana, Rokh, Dibaj ...) are paid for business use, so they are not here: the group's blurb says so.
"""
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
KIT = r"C:\Users\Amir\.claude\skills\cut\kit"
MAN = os.path.join(KIT, "menu", "menu.json")
LEDGER = r"C:\Users\Amir\OneDrive\Документы\GitHub\Website\Content\motion\numbers.json"
ARCH = os.path.join(KIT, "menu", "archive", "menu_before_captions_2026-10-02.json")

if os.path.exists(ARCH):
    sys.exit("already run (the archive exists): " + ARCH)
shutil.copy2(MAN, ARCH)
m = json.load(open(MAN, encoding="utf-8"))
led = json.load(open(LEDGER, encoding="utf-8"))
by = {i["id"]: i for i in m["items"]}


def S(t0, t1, poster):
    return {"showreel": 8, "t0": t0, "t1": t1, "poster": poster}


# sample windows on showreel 8's clock (kit-showreel8/demo_times.json); the poster is the moment with the word lit
LOOK_S = {"pill": S(0.0, 4.8, 1.6), "stamp": S(4.8, 9.6, 6.4), "strip": S(9.6, 14.4, 11.2), "glass": S(14.4, 19.2, 16.0), "editorial": S(19.2, 24.0, 20.8)}
FONT_S = {k: S(t, t + 7.2, t + 1.6) for k, t in (("vazirmatn", 24.0), ("estedad", 31.2), ("mikhak", 38.4), ("lalezar", 45.6), ("kufi", 52.8), ("notosans", 60.0), ("playpen", 67.2), ("amiri", 74.4))}

SAID_LOOKS = "for the captions, add all of the captions that you created, but we are using karaoke for now"
SAID_FONTS = "add other fonts, have a research and give me like 5-10 different fonts to choose"


def card(id_, group, name, label, when, how, takes, said, sample, like):
    c = {"id": id_, "group": group, "kind": "visual", "name": name, "label": label, "takes": takes, "farsi": "words", "used": "your own video", "pairs": [], "like": like,
         "cut": "K.captions", "how": how, "said": said, "clip": {"w": 1080, "h": 1920}, "no": led["next"], "sample": sample, "when": when}
    led["numbers"][id_] = led["next"]
    led["next"] += 1
    return c


def insert_after(after_id, item):
    idx = [i["id"] for i in m["items"]].index(after_id)
    m["items"].insert(idx + 1, item)
    by[item["id"]] = item


TK = ["the lines", "the spans where they hide", "the font"]
looks = [
    ("pill", "Pill Captions",
     "Two or three words in a clay pill. The word you are saying gets a dark marker. This was the first style, in version 2 of the match-day reel.",
     "A loud caption that reads on any picture, like a label stuck on the video. Louder than the karaoke line, so it suits short, punchy reels. For the long talking reels you picked karaoke.",
     "K.captions(chunks, {look:\"pill\", hide:[[t0,t1]]}). The lines are cut to 3 words or 20 letters. On a clay picture the pill turns charcoal."),
    ("stamp", "Stamp Captions",
     "One big word at a time in a tilted clay box, slammed on like a stamp. Little words (and, to, from) join the next word.",
     "A hook, or a short reel with few words. Too tiring on a long talking reel, because nobody can read a sentence one word at a time. Keep it for 20 to 30 seconds.",
     "K.captions(chunks, {look:\"stamp\", hide:[[t0,t1]]}). The box tilts one way, then the other."),
    ("strip", "Paper Strip Captions",
     "Dark ink on a paper strip. The word you are saying gets a clay marker, like a highlighter.",
     "Calm, explaining parts. The paper keeps the line readable on any wall. Heavier than the glass look, lighter than the pill.",
     "K.captions(chunks, {look:\"strip\", hide:[[t0,t1]]}). Estedad 700 on paper; the marker is clay on any picture."),
    ("glass", "Glass Captions",
     "Thin light type on a dark frosted plate. Quiet. The word you are saying turns clay.",
     "Serious or technical parts, when the captions should not shout. The plate covers a little of the wall behind it.",
     "K.captions(chunks, {look:\"glass\", hide:[[t0,t1]]}). Noto Sans Arabic 500; the plate blurs what is behind it."),
    ("editorial", "Editorial Captions",
     "Big, thin Naskh type with no plate, two or three words at a time, like a magazine.",
     "A story, an emotional line, a quote. Needs a calm wall behind it: with no plate, a busy picture eats the thin letters.",
     "K.captions(chunks, {look:\"editorial\", hide:[[t0,t1]]}). Amiri 400 at about 130 px, cut to 3 words or 16 letters; clay-2 on the word, a soft shadow behind."),
]
after = "cut-captions"
for key, name, label, when, how in looks:
    c = card("cut-captions-" + key, "r-captions", name, label, when, how, TK, SAID_LOOKS, LOOK_S[key], ["cut-captions"])
    insert_after(after, c)
    after = c["id"]

# ------------------------------------------------------------------ the fonts (all SIL OFL: free for business use; Persian letters, digits, ZWNJ checked)
OFL = "Free for business (SIL Open Font License)."
fonts = [
    ("vazirmatn", "Vazirmatn",
     "Clean and neutral: the font in use now. Black weight, a bold round zero. By Saber Rastikerdar. " + OFL,
     "The safe default: every digit and mark is right and nothing in it asks for attention. Every size in the kit was made for it.",
     "K.captions(chunks, {}) uses it. font:\"vazirmatn\". In the kit as fonts/Vazirmatn-Variable.woff2.", None),
    ("estedad", "Estedad",
     "Modern and a little geometric, friendly, with a bold round zero. By Amin Abedi, version 8.5 (March 2026), still updated. " + OFL,
     "A fresher look than Vazirmatn with the same readability. The first one to try if you want a change.",
     "K.captions(chunks, {font:\"estedad\"}). Weight 800; the kit sizes it to the same line width as Vazirmatn.", None),
    ("mikhak", "Mikhak",
     "Soft, round and half handwritten, with a bold round zero. By Amin Abedi. " + OFL + " The download also has two dot styles, not used yet.",
     "Casual, personal reels: a story, lifestyle, a warm voice. Less formal than Vazirmatn.",
     "K.captions(chunks, {font:\"mikhak\"}). Black weight (900); Bold (700) is in the kit too.", None),
    ("lalezar", "Lalezar",
     "Chunky vintage poster type, round and heavy, one weight only. By Borna Izadpanah (Google Fonts). " + OFL,
     "Hooks, titles and short punchy reels. As a long caption line it is loud. Persian letters and digits only: a Latin word falls back to Vazirmatn.",
     "K.captions(chunks, {font:\"lalezar\"}). One weight (400).", None),
    ("kufi", "Noto Kufi Arabic",
     "Wide, geometric Kufi, very strong. The kit sets it smaller so the line still fits. Google Noto project. " + OFL + " Its zero is a small dot, so check your numbers.",
     "Serious, powerful statements and sports energy.",
     "K.captions(chunks, {font:\"kufi\"}). Black (900) at about 80 percent of the Vazirmatn size.", None),
    ("notosans", "Noto Sans Arabic",
     "Neutral and very readable, the most standard of the eight. Google Noto project. " + OFL + " Its zero is a small dot.",
     "When you want captions nobody notices. It looks like the default Arabic type of most apps.",
     "K.captions(chunks, {font:\"notosans\"}). Weight 800.", None),
    ("playpen", "Playpen Sans Arabic",
     "Friendly and rounded with a hand-drawn feel. By TypeTogether (Google Fonts). " + OFL + " Its zero is a tiny dot, so a number like ۳۰ is easy to misread.",
     "A light-hearted reel. Not where amounts matter: the zero is easy to miss.",
     "K.captions(chunks, {font:\"playpen\"}). Weight 700.", None),
    ("amiri", "Amiri",
     "A classic Naskh serif, thin and elegant: the lightest of the eight at karaoke size. By Khaled Hosny and the Amiri project. " + OFL,
     "Best with the Editorial look at a big size. A quote or a story; avoid it on a busy picture.",
     "K.captions(chunks, {font:\"amiri\"}) or {look:\"editorial\"} (its own font). Regular and Bold are in the kit.", None),
]
m["groups"].insert([g["id"] for g in m["groups"]].index("yours"), {
    "id": "r-fonts", "tab": "reels", "name": "Caption fonts",
    "blurb": "Eight fonts for your captions, all free for business use (SIL Open Font License). Same words, same karaoke look, so only the font changes. Vazirmatn is the one in use. "
             "The fonts people call trendy on Instagram (Yekan Bakh, Morabba, Kalameh, Peyda, Dana, Rokh, Dibaj) are paid for business use, so none is here: if you buy one, tell me and I add it."})
first = True
for key, name, label, when, how, _ in fonts:
    c = card("cut-font-" + key, "r-fonts", name, label, when, how, ["the font", "the weight"], SAID_FONTS if first else "lets look for some trend farsi fonts", FONT_S[key], ["cut-captions"])
    first = False
    if key == "vazirmatn":
        # the group's first card goes after the last card of the caption looks, so the groups stay together in the file
        insert_after("cut-captions-editorial", c)
        prev = c["id"]
    else:
        insert_after(prev, c)
        prev = c["id"]

k = by["cut-captions"]
k["how"] = "K.captions(chunks, {look:\"karaoke\", font:\"vazirmatn\", hide:[[t0,t1], ...]}) (both are the defaults). Chunks come from tools/make_captions.py, with a fixes.json for the mistakes Whisper makes in Farsi."
k["takes"] = ["the lines", "the spans where they hide", "the colour of the lit word", "the font"]
k["like"] = ["cut-captions-pill", "cut-captions-strip", "cut-captions-glass"]
for g in m["groups"]:
    if g["id"] == "r-captions":
        g["blurb"] = "The words you say, on screen, in your caption band. Six looks: karaoke is the one you picked and /cut uses it. The other five are here to choose from. The fonts have their own group."

NL = chr(10)
open(MAN, "w", encoding="utf-8").write(json.dumps(m, ensure_ascii=False, indent=1) + NL)
open(LEDGER, "w", encoding="utf-8", newline=NL).write(json.dumps(led, ensure_ascii=False, indent=1) + NL)  # same format as the repo file (indent 1, LF, final newline)
print("cards now:", len(m["items"]), "| ledger next:", led["next"])
for i in m["items"]:
    if i["id"].startswith(("cut-captions", "cut-font")):
        print(i["no"], i["id"], "|", i["name"], "|", i["group"])
