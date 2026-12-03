#!/bin/bash
# Look at the work: (re)build, lint, snapshot at chosen times, labelled contact sheets, and (when asked) the gate.
#   bash shots.sh <reel dir> "<t1,t2,...>" [build script]     (times are on the EDITED clock)
#   (default) the gate runs after the sheets:  tools/check_gate.py once the sheets are made (his caption band, overlaps, text outside the frame: about a minute); it then prints the colour check (tools/color_check.py)
#   GATE=deep bash shots.sh ...    the thorough gate (a sample at every tween start and end: about 3x slower); the side crops, the profile row and the right-hand buttons are checked by default and FAIL
#   PHONE=1 bash shots.sh ...      the contact sheets draw the parts of the picture Instagram covers on his phone (tools/phone_zones.py)
# The contact sheets land in <reel dir>/sheet_1.png, sheet_2.png ... (5 across, 2 rows). Look at every one.
# The build prints `audit:` notes above its "built" line (a block used more than he likes, too many wipe kinds ...): read them.
export PATH="/c/Users/Amir/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.0.2-full_build/bin:$PATH"
TOOLS="$(cd "$(dirname "$0")" && pwd)"
cd "$1" || exit 1
[ -n "$3" ] && PYTHONIOENCODING=utf-8 python "$3" 2>&1 | tail -8
hyperframes lint public 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "✗|⚠|◇" | cut -c1-230
rm -rf public/snapshots sheet_*.png
# --describe false: snapshot would send frames to Gemini when GEMINI_API_KEY is set (it is not on this PC); never let it
hyperframes snapshot public --at "$2" --describe false 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "rror|saved" | head -3
python "$TOOLS/sheet.py" public/snapshots
if [ "$GATE" != "0" ]; then  # ON by default since 2026-12-03 (the safe-area passes are blocking); GATE=0 skips it for a quick look only
  echo "--- gate: hyperframes check with his caption band y 230-470 guarded"
  DEEP=""; [ "$GATE" = "deep" ] && DEEP="--deep"
  PYTHONIOENCODING=utf-8 python "$TOOLS/check_gate.py" public $DEEP $GATE_ARGS
  echo "--- colours: tools/color_check.py (off-palette colours; mark a deliberate one with color-ok)"
  PYTHONIOENCODING=utf-8 python "$TOOLS/color_check.py" public
fi
