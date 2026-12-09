#!/usr/bin/env node
// The ONE way to test the athlete app (Amir, 2026-12-09: "every change takes so long"). It serves the repo itself on a free port,
// runs smoke plus the core suites of the areas you name, ALL AT ONCE, and prints one summary.
//
//   node scripts/headless/check.js day            smoke + the day's core suites
//   node scripts/headless/check.js home library   two areas
//   node scripts/headless/check.js love-all-day   any suite by name (archive ones too)
//   node scripts/headless/check.js --core         every core suite (rare: a big merge)
//   node scripts/headless/check.js --list         the areas and their suites
//   node scripts/headless/check.js lounge.js -- --only=13   arguments after -- go to the suites (one section of lounge or crew)
//
// Areas and the core list live in suites.json. Playwright/Chrome are found by lib.js (Amir's PC paths built in). PAR=n caps how many
// run at once (default: a third of the CPUs, at least 2). Exit 0 = everything passed.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { spawn } = require('child_process');
const HERE = __dirname, ROOT = path.resolve(HERE, '..', '..');
const S = JSON.parse(fs.readFileSync(path.join(HERE, 'suites.json'), 'utf8'));
const all = process.argv.slice(2), dd = all.indexOf('--');
const args = dd < 0 ? all : all.slice(0, dd), PASS = dd < 0 ? [] : all.slice(dd + 1);   // after --: handed to every suite (e.g. -- --only=13)

if (args.includes('--list') || !args.length) {
  console.log('always: ' + S.always.join(', '));
  for (const [a, l] of Object.entries(S.areas)) console.log(a.padEnd(9) + l.join(', '));
  if (!args.length) console.log('\nusage: node scripts/headless/check.js <area|suite ...> | --core');
  process.exit(0);
}
const pick = new Set(S.always);
for (const a of args) {
  if (a === '--core') Object.values(S.areas).flat().forEach(s => pick.add(s));
  else if (S.areas[a]) S.areas[a].forEach(s => pick.add(s));
  else if (fs.existsSync(path.join(HERE, a.replace(/\.js$/, '') + '.js'))) pick.add(a.replace(/\.js$/, ''));
  else { console.error('no area or suite named "' + a + '" (try --list)'); process.exit(2); }
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, b) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'text/plain', 'Cache-Control': 'no-store' });
    res.end(b);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const BASE = 'http://127.0.0.1:' + server.address().port;
  const list = [...pick], PAR = Math.max(2, Number(process.env.PAR) || Math.floor(os.cpus().length / 3));
  console.log(`checking ${list.length} suite(s), ${PAR} at a time: ${list.join(', ')}\n`);
  const t0 = Date.now(), out = [];
  let next = 0;
  const one = () => new Promise(done => {
    const name = list[next++]; if (!name) return done();
    const t = Date.now(); let log = '';
    const c = spawn(process.execPath, [path.join(HERE, name + '.js')].concat(name === 'smoke' ? [] : PASS), { cwd: ROOT, env: Object.assign({}, process.env, { BASE }) });
    c.stdout.on('data', d => { log += d; }); c.stderr.on('data', d => { log += d; });
    c.on('close', code => {
      const m = log.match(/(\d+) passed, (\d+) failed/g), last = m ? m[m.length - 1].match(/(\d+) passed, (\d+) failed/) : null;
      const r = { name, code, secs: Math.round((Date.now() - t) / 1000), passed: last ? +last[1] : null, failed: last ? +last[2] : null,
        fails: (last ? log.split('\n').filter(l => /^FAIL\b|Error:|✗/.test(l)) : log.trim().split('\n').slice(-8)).slice(0, 12) };
      console.log(`${r.code === 0 && !r.failed ? 'ok  ' : 'FAIL'} ${name.padEnd(18)} ${String(r.secs).padStart(4)}s  ${last ? r.passed + ' passed, ' + r.failed + ' failed' : 'exit ' + code}`);
      out.push(r); one().then(done);
    });
  });
  await Promise.all(Array.from({ length: Math.min(PAR, list.length) }, one));
  server.close();
  const bad = out.filter(r => r.code !== 0 || r.failed);
  for (const r of bad) { console.log(`\n--- ${r.name}`); r.fails.forEach(l => console.log('  ' + l.trim().slice(0, 300))); }
  console.log(`\n${out.length - bad.length}/${out.length} suites passed in ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(bad.length ? 1 : 0);
});
