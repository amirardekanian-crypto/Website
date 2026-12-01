// The course-move checklist runner (course/PARITY.md). No npm packages.
//
//   node scripts/course_parity.js         validate course/parity.json against course/inventory.md, then write
//                                         course/PARITY-STATUS.md from the last results (course/parity-results.json)
//   (add --ignore-problems to carry on past a list problem)
//   node scripts/course_parity.js --run   also serve the repo on 127.0.0.1:<PARITY_PORT, default 8791>, run the parity
//                                         checks (scripts/headless/course-parity.js) and every distinct test: file once,
//                                         save course/parity-results.json, then write the status page
//
// Exit 1 only when the list itself is invalid. Red rows are expected; they are the work still to do.
// Needs PLAYWRIGHT and CHROMIUM in the environment for the browser checks (see scripts/headless/lib.js).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const COURSE = path.join(ROOT, 'course');
const STATUSES = ['exists', 'upgrade', 'build', 'decide', 'stays', 'dev', 'drop'];
const REQUIRED = ['id', 'area', 'what', 'covers', 'course', 'home', 'status', 'step', 'checks'];

const list = JSON.parse(fs.readFileSync(path.join(COURSE, 'parity.json'), 'utf8'));
const rows = list.rows || [];
const inventory = new Set(fs.readFileSync(path.join(COURSE, 'inventory.md'), 'utf8').split(/\r?\n/)
  .map(l => (l.match(/^\| ([A-Z]{2}-\d{2}) \|/) || [])[1]).filter(Boolean));

// The registry (never launches a browser on require).
let registry = new Map();
try { require('./headless/course-parity.js').CHECKS.forEach(c => registry.set(c.name, c)); }
catch (e) { console.error('Could not load scripts/headless/course-parity.js: ' + e.message); process.exit(1); }

// ── validation ──
function validate() {
  const bad = [], seen = new Set(), covered = new Set();
  rows.forEach((r, i) => {
    const id = r.id || `(row ${i + 1})`;
    REQUIRED.forEach(k => { if (r[k] === undefined || r[k] === null || r[k] === '' || (Array.isArray(r[k]) && k !== 'checks' && k !== 'covers' && !r[k].length)) bad.push(`${id}: missing ${k}`); });
    if (r.id) { if (seen.has(r.id)) bad.push(`${id}: duplicate id`); seen.add(r.id); }
    if (r.status !== undefined && !STATUSES.includes(r.status)) bad.push(`${id}: unknown status "${r.status}"`);
    if (!Number.isInteger(r.step) || r.step < 1 || r.step > 12) bad.push(`${id}: step must be an integer 1 to 12 (got ${JSON.stringify(r.step)})`);
    if (r.status === 'drop' && !r.decided) bad.push(`${id}: a drop needs "decided" (Amir's word)`);
    const checks = Array.isArray(r.checks) ? r.checks : [];
    if (r.checks !== undefined && !Array.isArray(r.checks)) bad.push(`${id}: checks must be a list`);
    if (!['dev', 'decide', 'drop'].includes(r.status) && !checks.length) bad.push(`${id}: no checks`);
    checks.forEach(c => {
      if (typeof c !== 'string' || !/^(test|parity|manual|file):./.test(c)) { bad.push(`${id}: odd check "${c}"`); return; }
      const [kind, ...rest] = c.split(':'), val = rest.join(':');
      if (kind === 'test' && !fs.existsSync(path.join(ROOT, val))) bad.push(`${id}: test file does not exist: ${val}`);
      if (kind === 'parity' && !registry.has(val)) bad.push(`${id}: parity check not in the registry: ${val}`);
    });
    (Array.isArray(r.covers) ? r.covers : []).forEach(c => { covered.add(c); if (!inventory.has(c)) bad.push(`${id}: covers ${c}, which is not in the inventory`); });
  });
  [...inventory].filter(i => !covered.has(i)).forEach(i => bad.push(`inventory ${i}: covered by no row`));
  return bad;
}

const problems = validate();
if (problems.length) {
  console.error(`course/parity.json is not valid (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  problems.forEach(p => console.error('  - ' + p));
  if (!process.argv.includes('--ignore-problems')) process.exit(1);   // --ignore-problems: still run and write the page, but say so
  console.error('(continuing because of --ignore-problems)');
}

// ── running ──
const sleep = ms => new Promise(r => setTimeout(r, ms));
function ping(port) {
  return new Promise(res => { const q = http.get({ host: '127.0.0.1', port, path: '/robots.txt', timeout: 1500 }, r => { r.resume(); res(r.statusCode > 0); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
}
function killTree(child) {
  if (!child || !child.pid) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else try { child.kill('SIGKILL'); } catch (e) { /* gone */ }
}
const tail = (s, n) => String(s || '').split(/\r?\n/).filter(l => l.trim()).slice(-n).join('\n');

async function runAll() {
  const port = +process.env.PARITY_PORT || 8791;
  const base = `http://127.0.0.1:${port}`;
  const server = spawn('python', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore', windowsHide: true });
  const results = {};
  try {
    let up = false;
    for (let i = 0; i < 40 && !up; i++) { up = await ping(port); if (!up) await sleep(250); }
    if (!up) throw new Error('the static server did not answer on port ' + port);
    const env = Object.assign({}, process.env, { BASE: base, PYTHONIOENCODING: 'utf-8' });

    // 1. the parity checks, one browser run
    const tmp = path.join(os.tmpdir(), `course-parity-${process.pid}.json`);
    console.log('running parity checks (browser sweep)...');
    const pr = spawnSync('node', [path.join('scripts', 'headless', 'course-parity.js'), '--json', tmp], { cwd: ROOT, env, encoding: 'utf8', timeout: 20 * 60 * 1000, maxBuffer: 64 << 20 });
    let got = {};
    try { got = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp); } catch (e) { /* reported below */ }
    registry.forEach(c => {
      if (!c.implemented) return;
      results['parity:' + c.name] = got[c.name] ? { pass: !!got[c.name].pass, detail: String(got[c.name].detail || '').slice(0, 1500) }
        : { pass: false, detail: 'the sweep gave no result: ' + tail((pr.stderr || '') + (pr.stdout || ''), 6).slice(0, 400) };
    });

    // 2. every distinct test file, once
    const files = [...new Set(rows.flatMap(r => r.checks).filter(c => c.startsWith('test:')).map(c => c.slice(5)))];
    for (const f of files) {
      const py = f.endsWith('.py');
      console.log(`running ${f} ...`);
      const t0 = Date.now();
      const r = spawnSync(py ? 'python' : 'node', [f], { cwd: ROOT, env, encoding: 'utf8', timeout: 4 * 60 * 1000, maxBuffer: 64 << 20 });
      const secs = Math.round((Date.now() - t0) / 1000);
      const pass = r.status === 0 && !r.error;
      let detail = pass ? `exit 0 in ${secs}s` : (r.error && r.error.code === 'ETIMEDOUT' ? 'timed out after 4 minutes. ' : `exit ${r.status} in ${secs}s. `) + tail((r.stdout || '') + '\n' + (r.stderr || ''), 30);
      results['test:' + f] = { pass, detail: detail.slice(0, 2500) };
      console.log('  ' + (pass ? 'pass' : 'FAIL') + ` (${secs}s)`);
    }
  } finally { killTree(server); }
  const out = { date: new Date().toISOString(), results };
  fs.writeFileSync(path.join(COURSE, 'parity-results.json'), JSON.stringify(out, null, 1) + '\n');
  return out;
}

// ── colours ──
function judge(r, saved) {
  const res = (saved && saved.results) || {};
  const checks = r.checks.map(c => {
    const [kind, ...rest] = c.split(':'), val = rest.join(':');
    let mark = '–', detail = '';
    if (kind === 'file') { const ok = fs.existsSync(path.join(ROOT, val)); mark = ok ? '✓' : '✗'; detail = ok ? '' : 'file is missing'; }
    else if (kind === 'manual') { mark = r.verified ? '✓' : '–'; detail = r.verified ? String(r.verified) : 'not verified by a person yet'; }
    else if (kind === 'parity' && !registry.get(val).implemented) { mark = '–'; detail = `not written yet (step ${r.step})`; }
    else { const x = res[c]; if (x) { mark = x.pass ? '✓' : '✗'; detail = x.detail || ''; } else detail = 'no result yet (run with --run)'; }
    return { text: c, mark, detail };
  });
  let green;
  if (r.status === 'decide') green = false;
  else if (r.status === 'drop') green = !!r.decided;
  else if (r.status === 'dev') green = checks.every(c => c.mark === '✓');   // no checks: green
  else green = checks.length > 0 && checks.every(c => c.mark === '✓');
  return { row: r, checks, green };
}

function writeStatus(saved) {
  const J = rows.map(r => judge(r, saved));
  const g = J.filter(x => x.green).length, N = J.length;
  const cnt = {}; rows.forEach(r => { cnt[r.status] = (cnt[r.status] || 0) + 1; });
  const date = saved && saved.date ? saved.date : null;
  const cell = s => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const L = [];
  L.push('# Course parity status', '');
  L.push('Generated by `node scripts/course_parity.js`. Do not edit it by hand. The list is [`parity.json`](parity.json), the rules are [`PARITY.md`](PARITY.md).', '');
  L.push(date ? `Results from the last run: ${date}.` : 'No run yet: browser and test checks show as not yet run (`node scripts/course_parity.js --run`).', '');
  L.push(`**${g} of ${N} rows green, ${N - g} red.**`, '');
  L.push('By status: ' + STATUSES.filter(s => cnt[s]).map(s => `${s} ${cnt[s]}`).join(', ') + '.', '');
  L.push('## By plan step', '', '| step | rows | green |', '|---|---|---|');
  for (let s = 1; s <= 12; s++) { const x = J.filter(j => j.row.step === s); if (x.length) L.push(`| ${s} | ${x.length} | ${x.filter(j => j.green).length} |`); }
  L.push('');
  L.push('## Waiting on Amir', '');
  const dec = J.filter(j => j.row.status === 'decide');
  if (!dec.length) L.push('Nothing.');
  dec.forEach(j => L.push(`- **${j.row.id}** (step ${j.row.step}): ${j.row.what}${j.row.note ? ' Note: ' + j.row.note : ''}`));
  L.push('');
  const areas = [...new Set(rows.map(r => r.area))];
  areas.forEach(a => {
    L.push(`## ${a}`, '', '| id | what | status | step | checks | |', '|---|---|---|---|---|---|');
    J.filter(j => j.row.area === a).forEach(j => {
      const what = j.row.what.length > 90 ? j.row.what.slice(0, 90).trimEnd() + '...' : j.row.what;
      const ch = j.checks.length ? j.checks.map(c => `${c.mark} ${c.text}`).join('<br>') : '–';
      L.push(`| ${j.row.id} | ${cell(what)} | ${j.row.status} | ${j.row.step} | ${cell(ch)} | ${j.green ? 'green' : 'red'} |`);
    });
    L.push('');
  });
  const fails = J.filter(j => j.checks.some(c => c.mark === '✗' && c.detail));
  if (fails.length) {
    L.push('## Why the failed checks failed', '');
    fails.forEach(j => j.checks.filter(c => c.mark === '✗' && c.detail).forEach(c => L.push(`- **${j.row.id}** \`${c.text}\`: ${cell(c.detail).slice(0, 400)}`)));
    L.push('');
  }
  fs.writeFileSync(path.join(COURSE, 'PARITY-STATUS.md'), L.join('\n'));
  const order = ['decide', 'build', 'upgrade', 'exists', 'stays', 'dev', 'drop'];
  const part = order.filter(s => cnt[s]).map(s => `${s}: ${cnt[s]}`).join(', ');
  console.log(`parity: ${g} of ${N} rows green (${part})`);
}

(async () => {
  let saved = null;
  if (process.argv.includes('--run')) saved = await runAll();
  else { try { saved = JSON.parse(fs.readFileSync(path.join(COURSE, 'parity-results.json'), 'utf8')); } catch (e) { /* none yet */ } }
  writeStatus(saved);
})().catch(e => { console.error(e); process.exit(1); });
