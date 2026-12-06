#!/bin/bash
# Render a reel ONLY if the gate passes (2026-12-03, Amir: "make sure when you are making a motion graphic, there is a test that prevents that",
# after IONN0410 went out with graphics under Instagram's buttons). Use this instead of calling `hyperframes render` by hand.
#   bash render.sh <reel dir> <out.mp4>
# It runs tools/check_gate.py (caption band, overlaps, Instagram's side crops, profile row and right-hand buttons: all blocking) and
# tools/text_overlap.cjs (no text touches another).
# Cache (2026-12-06): after both pass, public/.checks_ok holds a sha1 of the page files; the same hash skips the checks. `--recheck` forces them. Either one failing stops the render: fix the finding, never skip the check.
export PATH="/c/Users/Amir/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.0.2-full_build/bin:$PATH"
TOOLS="$(cd "$(dirname "$0")" && pwd)"
cd "$1" || exit 1
OUT="${2:-out.mp4}"
RECHECK=0
for arg in "$@"; do [ "$arg" = "--recheck" ] && RECHECK=1; done
[ "$OUT" = "--recheck" ] && OUT="out.mp4"
# Gate cache: a hash of every .html/.js/.css directly in public/. When the exact same page already passed, skip both checks.
HASH="$(cat $(ls public/*.html public/*.js public/*.css 2>/dev/null | LC_ALL=C sort) 2>/dev/null | sha1sum | cut -d' ' -f1)"
if [ "$RECHECK" = "0" ] && [ -f public/.checks_ok ] && [ "$(cat public/.checks_ok)" = "$HASH" ]; then
  echo "checks: cached PASS for this exact page (hash $HASH)"
else
echo "--- gate (blocking)"
PYTHONIOENCODING=utf-8 python "$TOOLS/check_gate.py" public || { echo "RENDER STOPPED: the gate failed. Fix every FAIL line above, then run this again."; exit 1; }
echo "--- text overlap (blocking)"
TO="$(node "$TOOLS/text_overlap.cjs" public)"
echo "$TO" | tail -12
echo "$TO" | grep -q "RESULT: PASS" || { echo "RENDER STOPPED: texts touch. Fix them, then run this again."; exit 1; }
echo "$HASH" > public/.checks_ok
fi
echo "--- render"
hyperframes render public -o "$OUT" --fps 30
