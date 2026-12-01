#!/usr/bin/env python3
"""Pre-commit guard 26: nothing internal goes live on amirardekani.com by accident.

Why (SEO and AI-search audit, 2026-12-01): GitHub Pages serves every tracked file that
_config.yml does not exclude, and the exclude list is explicit, not a glob. RESULTS-PRODUCTS.md,
SYSTEM-MAP.md and course/ were found live and indexable (a business plan among them). The two
games under darkhold/ and rustblood/ are rebuilt from the Games repo, and each rebuild drops the
noindex that keeps them out of search results for a coaching site.

Fails when:
  1. a tracked doc, script or data-log file (.md .py .toml .sql .log .yml .sh .ps1, and .txt other
     than robots.txt and font licences) would be served, i.e. is not under an excluded path;
  2. a game's index.html has no <meta name="robots" content="noindex...">.

Fix 1 by adding the file or its folder to `exclude:` in _config.yml. Fix 2 by putting the meta
line back (better: add it to the game's own index.html in the Games repo).
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INTERNAL = re.compile(r'\.(md|py|toml|sql|log|ya?ml|sh|ps1|txt)$', re.I)
ALLOWED = [re.compile(p) for p in (r'^robots\.txt$', r'^[0-9a-f]{32}\.txt$', r'(^|/)OFL\.txt$', r'-OFL\.txt$', r'(^|/)LICENSES\.txt$')]
GAMES = ['darkhold/index.html', 'rustblood/index.html']


def excludes():
    out = []
    for line in (ROOT / '_config.yml').read_text(encoding='utf-8').splitlines():
        line = line.split('#', 1)[0].strip()
        if line.startswith('- '):
            out.append(line[2:].strip().rstrip('/'))
    return out


def is_excluded(path, ex):
    # Jekyll skips anything whose name starts with "." or "_" unless it is included on purpose.
    if any(part.startswith(('.', '_')) for part in path.split('/')):
        return True
    return any(path == e or path.startswith(e + '/') for e in ex)


def main():
    files = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True,
                           check=True).stdout.splitlines()
    ex = excludes()
    problems = []
    for f in files:
        if INTERNAL.search(f) and not is_excluded(f, ex) and not any(a.search(f) for a in ALLOWED):
            problems.append(f'{f} would be served on the live site: add it (or its folder) to exclude: in _config.yml')
    for g in GAMES:
        p = ROOT / g
        if p.exists() and not re.search(r'<meta\s+name=["\']robots["\']\s+content=["\'][^"\']*noindex',
                                        p.read_text(encoding='utf-8', errors='replace'), re.I):
            problems.append(f'{g} has no noindex: add <meta name="robots" content="noindex, nofollow" /> to its <head>')
    if problems:
        print('Public exposure check failed:', file=sys.stderr)
        for p in problems:
            print('  - ' + p, file=sys.stderr)
        return 1
    print('public exposure: nothing internal is served')
    return 0


if __name__ == '__main__':
    sys.exit(main())
