"""The colour check: list every colour in a reel's public/ folder that is not in the reel palette.

  python color_check.py <reel>/public [--strict] [--json] [--threshold 8] [--palette kit/palette.json] [--all]

Why: nothing off-brand should slip into a reel by accident, and anything chosen on purpose should pass.
  * The palette is kit/palette.json (clay, clay-2, the greens, paper, ink, dark, brick, white, black and the kit's own tints).
  * Yellow is NOT banned and NOT special-cased (Amir, 2026-12-03: a tennis ball, a highlighter or a sun may be yellow).
    A yellow that is not in the palette is listed like any other off-palette colour, so it is a WARN until you mark it.
  * A colour passes when it is close to a palette colour (CIEDE2000, alpha ignored; default threshold 8, see below) or when it is a neutral grey
    (Lab chroma <= 10: whites, creams, greys, near-blacks).
  * A line that carries `color-ok` passes and is listed as "allowed on purpose" with its reason:
        color: #F4E04D; /* color-ok: tennis ball */
        el.style.background = "#ffe14d"; // color-ok: highlighter
        <div style="background:#f5d90a" data-color-ok="sun">
  * Scans .html .css .js .mjs in public/ (skips gsap*, *.min.*, vendor/, fonts/, media folders, snapshots). Finds #rgb #rrggbb #rrggbbaa,
    rgb()/rgba() and hsl()/hsla() with plain numbers (a call built from variables, like rgba("+r+",...), cannot be read and is skipped).
  * Source: "kit" when the line is one of the kit's own lines (kit.css, kit.js, kit.py, template.html) or sits in the reel's kit.css / kit.js copy, else "bespoke".

Threshold (ΔE2000 8.0), measured on the kit's own blocks and the shipped reels: two shades that people read as "the same brand colour" sit under about 6
(clay-3 #D4623B is 3.3 from clay-2, clay to clay-2 is 7.9), a different hue family or a clearly different lightness starts above 10 (clay #C7552F to brick #C0392B is 8.2,
so brick has its own entry). 8 keeps near-misses (a hand-picked shade a few steps off) quiet and still flags a new colour.

Exit code: 0 always, except with --strict when there are warnings (then 1). Standard library only.
"""
import argparse
import colorsys
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.normpath(os.path.join(HERE, "..", "kit"))

SKIP_DIRS = {"vendor", "fonts", "img", "obj", "sfx", "snapshots", "node_modules", ".git", "audio", "video", "media", "captions", "evidence", "renders"}
EXTS = (".html", ".htm", ".css", ".js", ".mjs")

HEX_RE = re.compile(r'(?<![\w&#])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])')
FUNC_RE = re.compile(r'(?<![\w-])(rgba?|hsla?)\(([^()]*)\)', re.I)
OK_RE = re.compile(r'color-ok\s*[:=]?\s*["\']?\s*([^"\'*>]*?)\s*(?:\*/|["\']|-->|$)', re.I)
ID_CTX = re.compile(r'(querySelector(All)?|getElementById|closest|matches|\$|jQuery|url|href|xlink:href|location\.hash)\s*\(?\s*=?\s*["\']?\s*$', re.I)


# ---------- colour maths ----------
def srgb_to_lab(r, g, b):
    def lin(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    R, G, B = lin(r), lin(g), lin(b)
    X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047
    Y = (0.2126729 * R + 0.7151522 * G + 0.0721750 * B)
    Z = (0.0193339 * R + 0.1191920 * G + 0.9503041 * B) / 1.08883

    def f(t):
        return t ** (1 / 3.0) if t > 216 / 24389.0 else (24389 / 27.0 * t + 16) / 116.0
    fx, fy, fz = f(X), f(Y), f(Z)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


def de2000(l1, l2):
    L1, a1, b1 = l1
    L2, a2, b2 = l2
    C1, C2 = math.hypot(a1, b1), math.hypot(a2, b2)
    Cm = (C1 + C2) / 2
    G = 0.5 * (1 - math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)))
    a1p, a2p = (1 + G) * a1, (1 + G) * a2
    C1p, C2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1p = math.degrees(math.atan2(b1, a1p)) % 360 if C1p else 0
    h2p = math.degrees(math.atan2(b2, a2p)) % 360 if C2p else 0
    dLp, dCp = L2 - L1, C2p - C1p
    if C1p * C2p == 0:
        dhp = 0
    else:
        dhp = h2p - h1p
        if dhp > 180:
            dhp -= 360
        elif dhp < -180:
            dhp += 360
    dHp = 2 * math.sqrt(C1p * C2p) * math.sin(math.radians(dhp / 2))
    Lpm, Cpm = (L1 + L2) / 2, (C1p + C2p) / 2
    if C1p * C2p == 0:
        hpm = h1p + h2p
    elif abs(h1p - h2p) <= 180:
        hpm = (h1p + h2p) / 2
    else:
        hpm = (h1p + h2p + 360) / 2 if h1p + h2p < 360 else (h1p + h2p - 360) / 2
    T = (1 - 0.17 * math.cos(math.radians(hpm - 30)) + 0.24 * math.cos(math.radians(2 * hpm))
         + 0.32 * math.cos(math.radians(3 * hpm + 6)) - 0.20 * math.cos(math.radians(4 * hpm - 63)))
    dth = 30 * math.exp(-(((hpm - 275) / 25) ** 2))
    Rc = 2 * math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7))
    Sl = 1 + 0.015 * (Lpm - 50) ** 2 / math.sqrt(20 + (Lpm - 50) ** 2)
    Sc = 1 + 0.045 * Cpm
    Sh = 1 + 0.015 * Cpm * T
    Rt = -math.sin(math.radians(2 * dth)) * Rc
    return math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh))


def hex_of(rgb):
    return "#%02X%02X%02X" % rgb


def parse_hex(h):
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def num(tok):
    tok = tok.strip().lower()
    if tok.endswith("%"):
        return float(tok[:-1]), True
    if tok.endswith("deg"):
        return float(tok[:-3]), False
    return float(tok), False


def parse_func(kind, body):
    """rgb()/hsl() with plain numbers -> (r,g,b) or None."""
    if re.search(r'[^0-9a-zA-Z.,%/\s+-]', body) or "+" in body:
        return None
    toks = [t for t in re.split(r'[,\s/]+', body.strip()) if t]
    if len(toks) < 3:
        return None
    try:
        vals = [num(t) for t in toks[:3]]
    except ValueError:
        return None
    if kind.lower().startswith("rgb"):
        rgb = []
        for v, pct in vals:
            rgb.append(round(v * 2.55) if pct else round(v))
        return tuple(max(0, min(255, c)) for c in rgb)
    h, s, l = vals[0][0] % 360, vals[1][0], vals[2][0]
    r, g, b = colorsys.hls_to_rgb(h / 360.0, max(0, min(100, l)) / 100.0, max(0, min(100, s)) / 100.0)
    return (round(r * 255), round(g * 255), round(b * 255))


# ---------- scanning ----------
def is_id_context(line, start):
    before = line[:start]
    return bool(ID_CTX.search(before))


def is_css_selector(line, start, end):
    """#abc { ... } or #abc, #def { : an element id, not a colour."""
    seg_before = re.split(r'[;{}]', line[:start])[-1]
    if ":" in seg_before or "(" in seg_before:
        return False
    after = line[end:]
    seg_after = re.split(r"[;{}]", after, maxsplit=1)[0]
    return after[len(seg_after):len(seg_after) + 1] == "{" and ":" not in seg_after.split(",")[0].replace("::", "").replace(":hover", "")


def find_colours(line):
    out = []
    for m in HEX_RE.finditer(line):
        if is_id_context(line, m.start()) or is_css_selector(line, m.start(), m.end()):
            continue
        h = m.group(1)
        out.append((m.group(0), parse_hex(h[:6] if len(h) != 3 else h), m.start()))
    for m in FUNC_RE.finditer(line):
        rgb = parse_func(m.group(1), m.group(2))
        if rgb is not None:
            out.append((m.group(0), rgb, m.start()))
    return out


def list_files(public):
    for root, dirs, files in os.walk(public):
        dirs[:] = sorted(d for d in dirs if d.lower() not in SKIP_DIRS)
        for f in sorted(files):
            fl = f.lower()
            if not fl.endswith(EXTS) or fl.startswith("gsap") or ".min." in fl:
                continue
            yield os.path.join(root, f)


def kit_line_set():
    s = set()
    for name in ("kit.css", "kit.js", "kit.py", "template.html"):
        p = os.path.join(KIT, name)
        if os.path.exists(p):
            for ln in open(p, encoding="utf-8", errors="replace"):
                s.add(ln.strip())
    s.discard("")
    return s


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("public")
    ap.add_argument("--strict", action="store_true", help="exit 1 when there are warnings")
    ap.add_argument("--json", action="store_true", help="print the full report as JSON")
    ap.add_argument("--palette", default=os.path.join(KIT, "palette.json"))
    ap.add_argument("--threshold", type=float, help="CIEDE2000 limit (default: the palette file's, 8)")
    ap.add_argument("--all", action="store_true", help="also list the colours that pass")
    a = ap.parse_args()

    pal = json.load(open(a.palette, encoding="utf-8"))
    thr = a.threshold if a.threshold is not None else float(pal.get("threshold", 8.0))
    nchroma = float(pal.get("neutral_chroma", 10.0))
    plabs = [(n, hex_of(parse_hex(h.lstrip("#"))), srgb_to_lab(*parse_hex(h.lstrip("#")))) for n, h in pal["colors"].items()]
    kitlines = kit_line_set()
    public = os.path.abspath(a.public)
    if not os.path.isdir(public):
        sys.exit("not a folder: " + a.public)

    colours = {}  # HEX6 -> info
    total = 0
    for path in list_files(public):
        rel = os.path.relpath(path, public).replace("\\", "/")
        in_kit_file = os.path.basename(path).lower() in ("kit.css", "kit.js")
        try:
            lines = open(path, encoding="utf-8", errors="replace").read().split("\n")
        except OSError:
            continue
        for i, line in enumerate(lines, 1):
            if len(line) > 20000:  # a minified or data blob line: not ours to read
                continue
            found = find_colours(line)
            if not found:
                continue
            okm = OK_RE.search(line) if "color-ok" in line.lower() else None
            reason = None
            if "color-ok" in line.lower():
                reason = (okm.group(1).strip() if okm and okm.group(1).strip() else "no reason given")
            src = "kit" if (in_kit_file or line.strip() in kitlines) else "bespoke"
            for raw, rgb, pos in found:
                total += 1
                key = hex_of(rgb)
                c = colours.setdefault(key, {"hex": key, "uses": 0, "where": [], "ok": [], "src": {"kit": 0, "bespoke": 0}})
                c["uses"] += 1
                c["src"][src] += 1
                loc = "%s:%d" % (rel, i)
                if reason is not None:
                    c["ok"].append((loc, reason))
                else:
                    c["where"].append((loc, raw, src))

    report = {"public": public, "threshold": thr, "literals": total, "colours": len(colours), "warn": [], "allowed": [], "passed": []}
    for key, c in sorted(colours.items(), key=lambda kv: -kv[1]["uses"]):
        lab = srgb_to_lab(*parse_hex(key[1:]))
        chroma = math.hypot(lab[1], lab[2])
        best = min(((de2000(lab, pl), n, ph) for n, ph, pl in plabs), key=lambda t: t[0])
        c["nearest"], c["nearest_hex"], c["dE"], c["chroma"] = best[1], best[2], round(best[0], 1), round(chroma, 1)
        if chroma <= nchroma or best[0] <= thr:
            c["status"] = "pass" if chroma > nchroma else "neutral"
            report["passed"].append(c)
        elif c["ok"] and not c["where"]:
            c["status"] = "allowed"
            report["allowed"].append(c)
        elif c["where"]:
            c["status"] = "warn"
            report["warn"].append(c)
        else:
            c["status"] = "allowed"
            report["allowed"].append(c)
    # a colour that is off-palette, with some uses marked and some not: the unmarked uses warn; the marked ones are listed as allowed too
    for c in report["warn"]:
        if c["ok"]:
            report["allowed"].append(c)

    if a.json:
        print(json.dumps(report, indent=1, ensure_ascii=False))
    else:
        print("color_check: %s" % public)
        print("  %d colour literals, %d distinct colours, palette %d entries, threshold dE2000 %.1f, neutral chroma <= %.0f"
              % (total, len(colours), len(plabs), thr, nchroma))
        for c in report["warn"]:
            n = len(c["where"])
            first = ", ".join("%s (%s)" % (w[0], w[2]) for w in c["where"][:3])
            more = " +%d more" % (n - 3) if n > 3 else ""
            print("  WARN  %s  x%d  nearest %s %s dE %.1f  %s%s" % (c["hex"], n, c["nearest"], c["nearest_hex"], c["dE"], first, more))
        for c in report["allowed"]:
            for loc, why in c["ok"][:3]:
                print("  allowed on purpose  %s  %s  (%s)" % (c["hex"], loc, why))
        if a.all:
            for c in report["passed"]:
                print("  pass  %s  x%d  %s %s dE %.1f chroma %.1f" % (c["hex"], c["uses"], c["status"], c["nearest"], c["dE"], c["chroma"]))
        w = len(report["warn"])
        print("  %s: %d off-palette, %d allowed on purpose, %d on palette or neutral" % ("WARN" if w else "PASS", w, len(report["allowed"]), len(report["passed"])))
    sys.exit(1 if (a.strict and report["warn"]) else 0)


if __name__ == "__main__":
    main()
