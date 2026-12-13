#!/usr/bin/env python3
"""Write `family` on every block of a Library workout or a programme file that has none (SCHEMA.md → blocks[n]; Amir, 2026-12-13).

The family decides a block's tray colour and whether it is a warm-up (warm-up and cool-down are: unnumbered rows, circuits that log
nothing). A block's title alone cannot always say it: the Library's "Raise" was a warm-up, its "Load It" care. This fills what the
title does say (check_program.family_of_title(), the same rules as the app's blockKindOf()) and stops on the rest, naming each one:

  python scripts/set_families.py workouts/care/new-session.json
  python scripts/set_families.py workouts/care/new-session.json --set "Raise=warm-up" --set "Load It=care"
  python scripts/set_families.py <programme.json> --check        # say what is missing, write nothing

A Library workout keeps its hand formatting: the line `"family": "…",` goes in under each block's title, in the English blocks and in
the Farsi copy (`fa`), the same value in both. A programme file (workouts.days[].blocks[]) is written back as JSON. A block that
already carries a family keeps it. Exit 0 when every block has one, 1 when any is left (the list says which), 2 on a bad --set.
"""
import argparse, io, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_program as cp


def blocks_of(data):
    """Every block list in the file, as (label, list): a Library workout's blocks and fa.blocks, or a programme's days."""
    if isinstance(data.get('blocks'), list):
        out = [('', data['blocks'])]
        if isinstance(data.get('fa'), dict) and isinstance(data['fa'].get('blocks'), list):
            out.append(('fa', data['fa']['blocks']))
        return out
    days = ((data.get('workouts') or {}).get('days')) or []
    return [(f"Day {d.get('id')}", d.get('blocks') or []) for d in days if isinstance(d, dict)]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('file')
    ap.add_argument('--set', action='append', default=[], metavar='TITLE=FAMILY', help="a block's family by its English title")
    ap.add_argument('--check', action='store_true', help='write nothing, only say what is missing')
    a = ap.parse_args()
    given = {}
    for s in a.set:
        t, _, f = s.partition('=')
        if f.strip() not in cp.FAMILIES:
            print(f"--set {s!r}: the family must be one of {', '.join(cp.FAMILIES)}"); sys.exit(2)
        given[t.strip().lower()] = f.strip()
    raw = io.open(a.file, encoding='utf8', newline='').read()
    data = json.loads(raw)
    lists = blocks_of(data)
    library = isinstance(data.get('blocks'), list)
    # The English blocks decide; a Farsi copy takes its English block's family by position.
    english = lists[0][1] if library else [b for _, bl in lists for b in bl]
    want, left = [], []
    for i, b in enumerate(english):
        if not isinstance(b, dict): want.append(None); continue
        t = b.get('title') or ''
        f = b.get('family') if b.get('family') in cp.FAMILIES else given.get(t.strip().lower()) or cp.family_of_title(t)
        want.append(f)
        if not f: left.append(t)
    if left:
        print(f"{a.file}: no family for {len(left)} block(s); give each with --set \"<title>=<family>\" "
              f"({', '.join(cp.FAMILIES)}):")
        for t in dict.fromkeys(left): print(f"  - {t!r}")
    if a.check or left:
        missing = sum(1 for _, bl in lists for b in bl if isinstance(b, dict) and b.get('family') not in cp.FAMILIES)
        if a.check and not left: print(f"{a.file}: {missing} block(s) without a family, every one can be filled" if missing else f"{a.file}: every block has its family")
        sys.exit(1 if (left or missing) else 0)
    if library:
        nl = '\r\n' if '\r\n' in raw else '\n'
        fams = [None if not isinstance(b, dict) or b.get('family') in cp.FAMILIES else f for b, f in zip(english, want)]
        out, seen = [], {'      ': 0, '        ': 0}
        for ln in raw.split(nl):
            out.append(ln)
            for ind in ('      ', '        '):
                if ln.startswith(ind + '"title": ') and not ln.startswith(ind + ' ') and ln.rstrip().endswith(','):
                    i = seen[ind]; seen[ind] += 1
                    if i < len(fams) and fams[i]: out.append(f'{ind}"family": "{fams[i]}",')
        text = nl.join(out)
        check = json.loads(text)   # the hand-formatted file must still be JSON, every block with its family
        for _, bl in blocks_of(check):
            bad = [b.get('title') for b in bl if isinstance(b, dict) and b.get('family') not in cp.FAMILIES]
            if bad: print(f"{a.file}: could not place the family beside {bad}: add it by hand under the title"); sys.exit(1)
        io.open(a.file, 'w', encoding='utf8', newline='').write(text)
    else:
        k = 0
        for _, bl in lists:
            for b in bl:
                if isinstance(b, dict) and b.get('family') not in cp.FAMILIES: b['family'] = want[k]
                k += 1
        io.open(a.file, 'w', encoding='utf8').write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    print(f"{a.file}: every block has its family")


if __name__ == '__main__':
    main()
