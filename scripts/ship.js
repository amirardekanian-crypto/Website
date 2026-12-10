#!/usr/bin/env node
// Ship a change live in ONE step (Amir, 2026-12-09: the release was done by hand five times in a day, a step forgotten each time).
//
//   node scripts/ship.js "What changed, in plain words. News: ... or [no news]"            commit every changed TRACKED file
//   node scripts/ship.js "..." --add scripts/headless/new.js assets/art/x.webp              plus these new files
//   node scripts/ship.js "..." --dry                                                        do the bumps, show the list, commit nothing
//
// What it does, in order:
//   1. Refuses if this branch is missing commits from origin/main (rebase or merge first).
//   2. Farsi words changed (scripts/i18n/fa/*.json)?  rebuilds assets/js/i18n-fa.js and bumps its ?v= in program.html and sw.js.
//   3. An app file changed (program.html, coach.html, assets/ except news.json, a manifest)?  bumps sw.js's CACHE by one AND writes
//      its // vNNN: note line (the message's first sentence), so the hook never blocks on it.
//   4. Rebuilds the line map (the hook blocks a stale one).
//   5. program.html changed with neither assets/news.json nor [no news] in the message?  stops: every change athletes notice is told.
//   6. Commits (adds the Co-Authored-By line), the hooks run as always, then git push origin HEAD:main.
//   7. Waits until amirardekani.com serves the new sw.js version (up to 5 minutes) and says LIVE.
// It never uses --no-verify, git add -A, stash or reset. Run it from the checkout you changed (a worktree is best: other sessions
// share the main checkout, and this commits every changed tracked file there).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const sh = c => execSync(c, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const say = m => console.log('ship: ' + m);
const die = m => { console.error('ship: STOPPED: ' + m); process.exit(1); };

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const ai = argv.indexOf('--add');
const ADD = ai < 0 ? [] : argv.slice(ai + 1).filter(a => !a.startsWith('--'));
const msg = argv.find((a, i) => !a.startsWith('--') && (ai < 0 || i < ai));
if (!msg) die('give the commit message first: node scripts/ship.js "What changed. News: ... or [no news]"');

// 1. up to date with main
sh('git fetch -q origin main');
if (sh('git rev-list --count HEAD..origin/main') !== '0') die('origin/main has commits this branch lacks: git rebase origin/main (or merge) first');

const changed = () => [...new Set(sh('git diff --name-only HEAD').split('\n').concat(ADD).filter(Boolean).map(f => f.replace(/\\/g, '/')))];
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
if (!changed().length) die('nothing changed');

// 2. Farsi
if (changed().some(f => /^scripts\/i18n\/fa\/.+\.json$/.test(f))) {
  sh('node scripts/build_i18n_fa.js');
  const cur = Number((read('program.html').match(/i18n-fa\.js\?v=(\d+)/) || [])[1]);
  if (!cur) die('could not find i18n-fa.js?v= in program.html');
  if (sh('git show HEAD:program.html').includes('i18n-fa.js?v=' + cur + '"')) {   // not bumped yet in this change
    for (const f of ['program.html', 'sw.js']) write(f, read(f).split('i18n-fa.js?v=' + cur).join('i18n-fa.js?v=' + (cur + 1)));
    say('Farsi changed: i18n-fa.js rebuilt, ?v=' + cur + ' -> ' + (cur + 1));
  }
}

// 3. sw.js version and its note
const APP = f => /^(program\.html|coach\.html|manifest[^/]*\.json|assets\/)/.test(f) && f !== 'assets/news.json';
if (changed().some(APP)) {
  const sw = read('sw.js'), m = sw.match(/\r?\nconst CACHE = 'aap-v(\d+)';/);
  if (!m) die("sw.js has no const CACHE = 'aap-vNNN' line");
  const cur = Number(m[1]), headV = Number((sh('git show HEAD:sw.js').match(/const CACHE = 'aap-v(\d+)'/) || [])[1]);
  if (cur === headV) {
    const note = msg.replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0].slice(0, 220);
    const nl = m[0].startsWith('\r') ? '\r\n' : '\n';
    write('sw.js', sw.replace(m[0], `${nl}// v${cur + 1}: app files changed (${new Date().toISOString().slice(0, 10)}): ${note}${nl}const CACHE = 'aap-v${cur + 1}';`));
    say('sw.js CACHE aap-v' + cur + ' -> aap-v' + (cur + 1) + ', with its note line');
  } else say('sw.js already bumped in this change (aap-v' + cur + ')');
}

// 4. line map
sh('python scripts/build_line_map.py');

// 5. news
let files = changed();
if (files.includes('program.html') && !files.includes('assets/news.json') && !/\[no news\]/i.test(msg))
  die("program.html changed: add the athletes' line to assets/news.json (English + Farsi), or put [no news] in the message");
say('files: ' + files.join(', '));
if (DRY) { say('--dry: nothing committed'); process.exit(0); }

// 6. commit and push
const body = /Co-Authored-By:/.test(msg) ? msg : msg + '\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n';
const tmp = path.join(os.tmpdir(), 'ship-msg-' + process.pid + '.txt');
fs.writeFileSync(tmp, body);
execSync('git add -- ' + files.map(f => JSON.stringify(f)).join(' '), { cwd: ROOT, stdio: 'inherit' });
try { execSync('git commit -q -F ' + JSON.stringify(tmp), { cwd: ROOT, stdio: 'inherit' }); }
catch (e) { die('the commit hook refused (see above): fix it, then run ship again'); }
finally { fs.unlinkSync(tmp); }
execSync('git push origin HEAD:main', { cwd: ROOT, stdio: 'inherit' });
say('pushed ' + sh('git log --oneline -1').slice(0, 90));

// 7. wait for live
const want = (read('sw.js').match(/const CACHE = 'aap-v(\d+)'/) || [])[1];
if (!files.some(APP) || !want) process.exit(0);
const https = require('https');
// www: the bare domain answers 301 to www and https.get does not follow it, so until 2026-12-10 every ship waited the whole 5 minutes
// and said "not live" while the site already served the new version.
const get = () => new Promise(r => https.get('https://www.amirardekani.com/sw.js?nc=' + Date.now(), res => {
  let d = ''; res.on('data', c => { d += c; }); res.on('end', () => r(d));
}).on('error', () => r('')));
(async () => {
  for (let i = 0; i < 30; i++) {
    const live = +(((await get()).match(/const CACHE = 'aap-v(\d+)'/) || [])[1] || 0);
    if (live >= +want) return say('LIVE: aap-v' + live + (live > +want ? ' (a later push on top of aap-v' + want + ')' : ''));   // another session may push meanwhile
    await new Promise(r => setTimeout(r, 10000));
  }
  say('pushed, but the site does not serve aap-v' + want + ' after 5 minutes: check GitHub Pages');
})();
