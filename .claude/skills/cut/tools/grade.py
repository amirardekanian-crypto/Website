"""His grade (Amir, 2026-12-03): HIM warm and soft, the ROOM behind him neutral and calmer (look C2), plus close
variants for clips shot in other light or clothes. tools/grade_samples.py shows him 3 of them on a frame of the clip
first, and he picks one on the spot.

  python grade.py <staged.mp4> <full_cut_t.webm | -> <graded.mp4> [--look C2] [--start S --dur D]

Looks (him / room):
  C2       warm and soft / neutral, calmer            (his standard)
  C2-cool  gently warm, less orange / neutral         (tungsten or orange light, skin already warm)
  C2-lift  warm and soft, brighter face / neutral     (dark or underexposed clip)
  C2-dark  warm and soft / neutral and clearly darker (busy or bright room, he must stand out more)
  C1       warm and soft / warm room kept, darker     (when a neutral room looks cold, e.g. strong colour clothes)
  C        warm and soft on the whole frame, no matte (no cut-out available)
The matte is the cut-out's alpha (tools/cutout.py, from the SAME staged file), softened 1.5 px. Audio is copied.
Video: libx264 crf 16, keyframe every 30 frames (the renderer needs dense keyframes), yuv420p, bt709.
"""
import argparse, subprocess, sys, time

WARM = "colorbalance=rs=0.03:gs=0.0:bs=-0.03:rm=0.04:bm=-0.03:rh=0.02:bh=-0.02"
SOFT = "eq=contrast=0.96:saturation=0.95,curves=all='0/0.06 0.5/0.52 1/0.97'"
LOOKS = {
    "C2":      (WARM + "," + SOFT,
                "colortemperature=temperature=6800:mix=0.6,eq=saturation=0.6:brightness=-0.05:contrast=0.95,gblur=sigma=2"),
    "C2-cool": ("colorbalance=rs=0.01:bs=-0.01:rm=0.015:bm=-0.01,colortemperature=temperature=6300:mix=0.3," + SOFT,
                "colortemperature=temperature=7000:mix=0.7,eq=saturation=0.6:brightness=-0.05:contrast=0.95,gblur=sigma=2"),
    "C2-lift": (WARM + ",eq=contrast=0.96:saturation=0.97:brightness=0.04:gamma=1.08,curves=all='0/0.07 0.5/0.56 1/0.98'",
                "colortemperature=temperature=6800:mix=0.6,eq=saturation=0.6:brightness=-0.03:contrast=0.95,gblur=sigma=2"),
    "C2-dark": (WARM + "," + SOFT,
                "colortemperature=temperature=6800:mix=0.6,eq=saturation=0.5:brightness=-0.11:contrast=0.92,gblur=sigma=3"),
    "C1":      (WARM + "," + SOFT,
                WARM + "," + SOFT + ",eq=brightness=-0.08:saturation=0.8,gblur=sigma=2"),
    "C":       (WARM + "," + SOFT, None),
}

def filter_complex(look, src_label="0:v", matte_label="1:v", out="v", size=None):
    # size=(w,h): scale the matte to the footage (the cut-out is 1080x1920 when the staged clip is 1440x2560)
    him, room = LOOKS[look]
    if room is None:
        return f"[{src_label}]{him},format=yuv420p[{out}]"
    return (f"[{src_label}]split=2[a][b];[a]{him}[him];[b]{room}[room];"
            f"[{matte_label}]alphaextract," + (f"scale={size[0]}:{size[1]}:flags=bicubic," if size else "") + "gblur=sigma=1.5[m];"
            f"[him][m]alphamerge[hima];[room][hima]overlay=format=auto,format=yuv420p[{out}]")

def _size(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0:s=x", path], capture_output=True, text=True).stdout.strip()
    return tuple(int(x) for x in out.split("x")[:2])

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("cut", help="full_cut_t.webm, or - with --look C"); ap.add_argument("out")
    ap.add_argument("--start", type=float); ap.add_argument("--dur", type=float)
    ap.add_argument("--look", default="C2", choices=sorted(LOOKS))
    a = ap.parse_args()
    seek = (["-ss", str(a.start)] if a.start is not None else []) + (["-t", str(a.dur)] if a.dur is not None else [])
    enc = ["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-g", "30", "-keyint_min", "30", "-pix_fmt", "yuv420p",
           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart"]
    inputs = seek + ["-i", a.src]
    if LOOKS[a.look][1] is not None:
        if a.cut in ("-", ""):
            sys.exit("%s needs the cut-out (full_cut_t.webm): run tools/cutout.py first, or use --look C" % a.look)
        inputs += seek + ["-c:v", "libvpx-vp9", "-i", a.cut]
    cmd = (["ffmpeg", "-y", "-v", "error"] + inputs + ["-filter_complex", filter_complex(a.look, size=_size(a.src)), "-map", "[v]", "-map", "0:a?"]
           + enc + [a.out])
    t = time.time()
    subprocess.run(cmd, check=True)
    print("graded %s (%s) in %.1f s" % (a.out, a.look, time.time() - t))
