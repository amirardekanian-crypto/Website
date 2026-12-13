#!/usr/bin/env python3
"""Every block of every Library workout carries its family, the same in its English and its Farsi copy (SCHEMA.md → blocks[n]; Amir, 2026-12-13).

The family decides a block's colour and whether it is a warm-up; a Library title is free-named ("Raise", "Load It"), so the app cannot read it from the
words. Run by .githooks/pre-commit whenever a workout file changes. A file that fails: python scripts/set_families.py <file> fills what the titles say
and names the rest.
"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_program import FAMILIES
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
bad = []
files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, 'workouts', '*', '*.json')))
n = 0
for f in files:
    if os.path.basename(f) == 'index.json': continue
    try: w = json.load(open(f, encoding='utf8'))
    except Exception as e: bad.append(f"{f}: not JSON ({e})"); continue
    if not isinstance(w.get('blocks'), list): continue
    n += 1
    en = [b.get('family') for b in w['blocks'] if isinstance(b, dict)]
    for i, b in enumerate(w['blocks']):
        if isinstance(b, dict) and b.get('family') not in FAMILIES:
            bad.append(f"{os.path.relpath(f, ROOT)}: block {i} '{b.get('title')}' has no family ({b.get('family')!r})")
    fa = w.get('fa')
    if isinstance(fa, dict) and isinstance(fa.get('blocks'), list):
        if [b.get('family') for b in fa['blocks'] if isinstance(b, dict)] != en:
            bad.append(f"{os.path.relpath(f, ROOT)}: the Farsi copy's families are not the English ones")
if bad:
    print('check_library_family:'); [print('  ' + x) for x in bad]
    print('  fix: python scripts/set_families.py <file> [--set "<title>=<family>"]  (families: ' + ', '.join(FAMILIES) + ')')
    sys.exit(1)
print(f'check_library_family: all {n} Library sessions carry a family on every block.')
