"""One command for all the per-clip prep, run in parallel, so it is ready before planning.

  python tools/prep.py <RAW clip path> <slug>

Steps: new_reel -> ffprobe (stops on HDR) -> stage footage + clean voice (parallel) and the transcription (parallel, starts at once)
-> cut-out only with --cutout (after staging; no colour grading, his rule 2026-12-06) -> propose pauses + retakes + script.txt (after the transcript).
Logs go in the slug folder (<name>.log). Exit code is non-zero if any step failed.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import threading
import time

TOOLS = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/")
FFBIN = r"C:\Users\Amir\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin"
ENV = dict(os.environ, PYTHONIOENCODING="utf-8")
ENV["PATH"] = FFBIN + os.pathsep + ENV.get("PATH", "")
REELS = "C:/Users/Amir/Videos/Reels"

FAILED = []  # (step, log)
LOCK = threading.Lock()


CUTOUT = False  # set by --cutout

def say(msg):
    with LOCK:
        print(msg, flush=True)


def run(step, cmd, log, cwd=None):
    """Run a command, write its output to log, return (ok, text)."""
    t0 = time.time()
    say("[start] %s" % step)
    try:
        with open(log, "w", encoding="utf-8", errors="replace") as lf:
            p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=ENV, cwd=cwd)
            chunks = []
            for raw in iter(lambda: p.stdout.readline(), b""):
                line = raw.decode("utf-8", errors="replace")
                chunks.append(line)
                lf.write(line)
                lf.flush()
            p.wait()
    except Exception as e:  # noqa: BLE001
        with LOCK:
            FAILED.append((step, log))
        say("[FAIL ] %s: %s (log %s)" % (step, e, log))
        return False, ""
    ok = p.returncode == 0
    if not ok:
        with LOCK:
            FAILED.append((step, log))
    say("[%s] %s in %.0f s%s" % ("done " if ok else "FAIL ", step, time.time() - t0, "" if ok else " (log %s)" % log))
    return ok, "".join(chunks)


def probe(raw):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height,r_frame_rate,codec_name,color_transfer:format=duration", "-of", "json", raw],
        capture_output=True, env=ENV)
    j = json.loads(out.stdout.decode("utf-8", errors="replace"))
    s = j["streams"][0]
    n, d = (s.get("r_frame_rate") or "0/1").split("/")
    fps = float(n) / float(d) if float(d) else 0.0
    return {"width": int(s["width"]), "height": int(s["height"]), "fps": round(fps, 2), "codec": s.get("codec_name"),
            "color_transfer": s.get("color_transfer", "unknown"), "duration": float(j["format"]["duration"])}


def script_lines(transcript, path):
    with open(transcript, encoding="utf-8") as f:
        words = json.load(f)
    if isinstance(words, dict):
        words = words.get("words") or words.get("segments") or []
    lines, cur, start = [], [], None
    for w in words:
        t = (w.get("text") or "").strip()
        if not t:
            continue
        if start is None:
            start = float(w.get("start", 0))
        cur.append(t)
        if len(cur) >= 10:
            lines.append("[%6.1f] %s" % (start, " ".join(cur)))
            cur, start = [], None
    if cur:
        lines.append("[%6.1f] %s" % (start, " ".join(cur)))
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return len(lines)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("raw", help="the RAW clip")
    ap.add_argument("slug")
    ap.add_argument("--cutout", action="store_true", help="also cut him out (only when the plan uses a depth effect or the cover)")
    a = ap.parse_args()
    global CUTOUT
    CUTOUT = a.cutout
    t_start = time.time()
    raw = os.path.abspath(a.raw).replace("\\", "/")
    slug = a.slug
    work = "%s/%s" % (REELS, slug)
    v1 = work + "/v1"
    pub = v1 + "/public"
    if not os.path.isfile(raw):
        sys.exit("no such clip: %s" % raw)

    # 1. new reel
    if os.path.isdir(pub):
        say("new_reel: %s already exists, skipped" % pub)
    else:
        ok, _ = run("new_reel", [sys.executable, TOOLS + "/new_reel.py", slug], os.path.join(REELS, slug + "_new_reel.log"))
        if not ok:
            sys.exit("step new_reel failed (log %s)" % (REELS + "/" + slug + "_new_reel.log"))
    os.makedirs(work, exist_ok=True)

    # 2. probe
    info = probe(raw)
    say("clip: %(width)dx%(height)d  %(fps)s fps  %(codec)s  color_transfer=%(color_transfer)s  %(duration).1f s" % info)
    if info["color_transfer"] in ("arib-std-b67", "smpte2084"):
        sys.exit("STOP: this clip is HDR (%s). Tone-map it to SDR BT.709 first, then run prep again." % info["color_transfer"])
    W, H = (1440, 2560) if info["height"] >= 2560 else (1080, 1920)

    results = {}
    threads = []

    def spawn(fn):
        th = threading.Thread(target=fn)
        th.start()
        threads.append(th)
        return th

    # 3. staging: footage + voice in parallel
    video_cmd = ["ffmpeg", "-y", "-i", raw, "-vf", "scale=%d:%d:flags=lanczos,fps=30,format=yuv420p" % (W, H),
                 "-c:v", "libx264", "-crf", "16", "-g", "30", "-keyint_min", "30", "-movflags", "+faststart",
                 "-c:a", "aac", "-b:a", "192k", pub + "/input-video.mp4"]
    voice_cmd = ["ffmpeg", "-y", "-i", raw, "-vn", "-af",
                 "highpass=f=80,afftdn=nr=10,acompressor=threshold=-20dB:ratio=3:attack=10:release=150:makeup=2,deesser,"
                 "loudnorm=I=-16:TP=-2:LRA=7", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", pub + "/voice.m4a"]

    def chain_voice():
        run("stage voice", voice_cmd, work + "/stage_voice.log")

    # propose needs the staged video (it reads silence from it); the transcript chain waits for it
    stage_done = threading.Event()

    # staging runs in its own thread, then the cut-out and grade samples follow; the transcript chain waits on the staged file
    def staged_then_rest():
        ok, _ = run("stage footage", video_cmd, work + "/stage_video.log")
        results["staged"] = ok
        stage_done.set()
        if not ok:
            return
        # No colour grading (Amir, 2026-12-06: "i like my natural video colors a lot better"). The cut-out runs only when an effect needs it
        # (his words: "just cut me when you need to cut me out for effect"): pass --cutout once the plan uses a depth block or the cover.
        if not CUTOUT:
            return
        ok, _ = run("cut-out", [sys.executable, TOOLS + "/cutout.py", pub + "/input-video.mp4", v1 + "/cutout"], work + "/cutout.log")
        if not ok:
            return
        try:
            import shutil
            shutil.copyfile(v1 + "/cutout/full_cut_t.webm", pub + "/full_cut_t.webm")
        except Exception as e:  # noqa: BLE001
            with LOCK:
                FAILED.append(("copy full_cut_t.webm: %s" % e, work + "/cutout.log"))

    def transcript_after_stage():
        # transcription itself starts at once; only the propose step needs the staged video
        tlog = work + "/transcribe.log"
        ok, _ = run("transcribe", [sys.executable, TOOLS + "/word_times.py", "transcribe", raw, "--out-dir", work, "--noise", "auto"], tlog)
        if not ok:
            return
        tr = work + "/transcript.json"
        if not os.path.isfile(tr):
            with LOCK:
                FAILED.append(("transcribe (no transcript.json)", tlog))
            return
        try:
            results["script_lines"] = script_lines(tr, work + "/script.txt")
        except Exception as e:  # noqa: BLE001
            with LOCK:
                FAILED.append(("script.txt: %s" % e, tr))
        stage_done.wait()
        if not results.get("staged"):
            return
        ok, out = run("propose pauses", [sys.executable, TOOLS + "/plan_to_clips.py", "propose", pub + "/input-video.mp4", tr,
                                        "--out", work + "/plan.json", "--noise", "auto"], work + "/propose.log")
        results["propose"] = out
        ok, out = run("retakes", [sys.executable, TOOLS + "/plan_to_clips.py", "retakes", tr], work + "/retakes.log")
        results["retakes"] = out

    spawn(staged_then_rest)
    spawn(chain_voice)
    spawn(transcript_after_stage)
    for th in threads:
        th.join()

    # 8. summary
    print("\n===== prep summary: %s =====" % slug)
    print("clip: %dx%d, %s fps, %s, %s, %.1f s (staged at %dx%d)" % (
        info["width"], info["height"], info["fps"], info["codec"], info["color_transfer"], info["duration"], W, H))
    prop = results.get("propose", "")
    m = re.search(r"source [\d.]+ s \| \d+ pauses cut \([\d.]+ s\).*", prop)
    print("pauses: %s" % (m.group(0) if m else "(see %s/propose.log)" % work))
    ret = (results.get("retakes") or "").strip()
    print("retakes: %s" % (ret if ret else "(see %s/retakes.log)" % work))
    print("cut-out: %s" % ((v1 + "/cutout/full_cut_t.webm (copied to public/)") if CUTOUT else "not run (pass --cutout when the plan has a depth effect or the cover)"))
    print("script: %s/script.txt (%s lines)" % (work, results.get("script_lines", "?")))
    print("total wall time: %.0f s" % (time.time() - t_start))
    if FAILED:
        for step, log in FAILED:
            print("FAILED step: %s (log %s)" % (step, log))
        sys.exit(1)
    print("all steps passed")


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    main()
