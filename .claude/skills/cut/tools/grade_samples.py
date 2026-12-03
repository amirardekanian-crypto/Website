"""Three grade candidates on one frame of THIS clip, for Amir to pick on the spot (his rule, 2026-12-03: light and
clothes change from clip to clip, so show 2-3 options for him and for the room, quickly, and he chooses).

  python grade_samples.py <staged.mp4> <full_cut_t.webm> <out dir> [--t SECONDS]

It reads the frame (face brightness and warmth, room brightness) and picks 3 looks from tools/grade.py:
always C2 (his standard), then the two that fit this clip best:
  face dark -> C2-lift   face very orange -> C2-cool   room bright or busy -> C2-dark   otherwise C1 / C2-dark
Writes <out dir>/grade_options.png (labelled, side by side) plus one PNG per look, and prints the reasons.
A frame is a still, so it may be shown to him in the app; the video itself never leaves his folder.
"""
import argparse, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageStat
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import LOOKS, filter_complex

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("cut"); ap.add_argument("out")
ap.add_argument("--t", type=float)
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)

if a.t is None:
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", a.src],
                               capture_output=True, text=True).stdout.strip() or 20)
    a.t = round(dur * 0.4, 2)
frame = os.path.join(a.out, "frame.png"); matte = os.path.join(a.out, "matte.png")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(a.t), "-i", a.src, "-frames:v", "1", frame], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-c:v", "libvpx-vp9", "-ss", str(a.t), "-i", a.cut, "-frames:v", "1",
                "-vf", "alphaextract", matte], check=True)

img = Image.open(frame).convert("RGB"); m = Image.open(matte).convert("L").resize(img.size)
W, H = img.size
# the face: the top part of the matte (his head), the room: everything outside the matte
bbox = m.point(lambda v: 255 if v > 128 else 0).getbbox() or (0, 0, W, H)
x0, y0, x1, y1 = bbox
face_box = (x0 + (x1 - x0) // 4, y0 + (y1 - y0) // 12, x1 - (x1 - x0) // 4, y0 + (y1 - y0) // 4)
face = ImageStat.Stat(img.crop(face_box), m.crop(face_box)).mean
room = ImageStat.Stat(img, m.point(lambda v: 255 - v)).mean
luma = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
face_l, room_l = luma(face), luma(room)
warmth = face[0] / max(1, face[2])
picks, why = ["C2"], ["C2: your standard"]
if face_l < 105:
    picks.append("C2-lift"); why.append("C2-lift: the face is dark here (%.0f/255)" % face_l)
if warmth > 1.75:
    picks.append("C2-cool"); why.append("C2-cool: the skin is already very warm (red/blue %.2f)" % warmth)
if room_l > face_l - 5:
    picks.append("C2-dark"); why.append("C2-dark: the room is as bright as your face, you need to stand out")
for extra, reason in (("C2-dark", "C2-dark: a calmer, darker room"), ("C1", "C1: keep the room's own warmth, just darker")):
    if len(picks) >= 3: break
    if extra not in picks:
        picks.append(extra); why.append(reason)
picks, why = picks[:3], why[:3]

outs = []
for look in picks:
    p = os.path.join(a.out, "look_%s.png" % look)
    # the matte as an RGBA picture, so alphaextract reads it the same way as the cut-out video
    rgba = os.path.join(a.out, "matte_rgba.png")
    if not os.path.exists(rgba):
        z = Image.new("RGBA", img.size, (0, 0, 0, 0)); z.putalpha(m); z.save(rgba)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", frame, "-i", rgba, "-filter_complex", filter_complex(look),
                    "-map", "[v]", "-frames:v", "1", p], check=True)
    outs.append((look, p))

w, h = 540, 960
sheet = Image.new("RGB", (w * 3 + 40, h + 80), (24, 24, 26)); dr = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("arial.ttf", 32)
except Exception: font = ImageFont.load_default()
for i, (look, p) in enumerate(outs):
    x = 10 + i * (w + 10)
    sheet.paste(Image.open(p).convert("RGB").resize((w, h), Image.LANCZOS), (x, 70))
    dr.text((x + 8, 18), "%d  %s" % (i + 1, look), fill=(240, 240, 240), font=font)
res = os.path.join(a.out, "grade_options.png"); sheet.save(res)
print(res)
print("face brightness %.0f, room brightness %.0f, skin red/blue %.2f, frame at %.2f s" % (face_l, room_l, warmth, a.t))
for r in why: print(" -", r)
