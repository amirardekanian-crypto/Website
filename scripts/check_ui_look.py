#!/usr/bin/env python3
"""Guard program.html's dark mode against raw old greys (UI audit 2026-12-09, UI-P3-2).

WHY THIS EXISTS
---------------
The redesign's dark mode is a set of blue-greys (page #0F1015, card #1A1B22, the
neutrals --sand --hair --box --field --ghost, grey text #A9ADB8: 02-build-rules.md
section 2). The UI audit found 50 of 153 dark rules still drawing with the old warm
greys (#2a2a2a, #1e1e1e, #ddd...), so the 6-10 keys sat warm on a cool band, 1.06:1
apart. UI-P3-2 (2026-12-10) moved every one of them onto the tokens. Nothing stopped
the next dark rule from typing a grey again, so this does.

THE RULE
--------
A line that styles body[data-dark] may not use a pure grey hex colour (#333, #2a2a2a:
red = green = blue), black and white excepted. Use the tokens: var(--row) var(--sand)
var(--hair) var(--box) var(--ink) var(--grey) var(--ph). Comments do not count.
A line may say why it is the exception with /* look-ok: <why> */. The body map's own
drawing palette (.bmap) is exempt: it paints skin and muscle, not the interface.

Its runtime twin is scripts/headless/look-rules.js (Barlow for words, drawn arrows,
the 12 px floor, one black block per screen).

    python scripts/check_ui_look.py [path/to/program.html]
"""
import re
import sys

PATH = sys.argv[1] if len(sys.argv) > 1 else 'program.html'
HEX = re.compile(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')


def is_grey(h):
    h = h.lower()
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    r, g, b = h[0:2], h[2:4], h[4:6]
    return r == g == b and h not in ('000000', 'ffffff')


def main():
    src = open(PATH, encoding='utf-8').read()
    # blank out comments, keeping line numbers
    code = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group()), src, flags=re.S)
    raw_lines, lines = src.split('\n'), code.split('\n')
    bad = []
    for i, line in enumerate(lines):
        if 'body[data-dark]' not in line or '.bmap' in line or 'look-ok:' in raw_lines[i]:
            continue
        greys = sorted({'#' + h for h in HEX.findall(line) if is_grey(h)})
        if greys:
            bad.append((i + 1, ', '.join(greys), raw_lines[i].strip()[:110]))
    if bad:
        for n, g, l in bad:
            print(f'check_ui_look: line {n}: raw grey {g} in a dark rule: {l}')
        print(f'check_ui_look: {len(bad)} dark rule(s) use a raw grey. Use the tokens (02-build-rules.md section 2), '
              'or say why with /* look-ok: ... */.')
        return 1
    print('check_ui_look: OK (no raw greys in the dark rules)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
