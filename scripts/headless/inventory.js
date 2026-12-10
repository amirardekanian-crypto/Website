#!/usr/bin/env node
// Screen inventory: what an OLD version of each athlete-app screen shows WITHOUT a tap, compared with a NEW version. Born from the
// stage 4 redesign (f42d3118), which put "Your weeks" behind a fold and, between cycles, off the page, and nobody noticed for days.
// Usage: node scripts/headless/inventory.js <old-ref> [<new-ref>] [--screens home,day,progress,progress-over,coach,library,habits,records] [--out file.json] [--strict]
// <new-ref> defaults to the working tree (uncommitted edits included). Each ref runs from its own copy (its own assets, sw.js, lib.js).
// Run it before a redesign stage starts (old ref = today, to list the old screen), and in every audit (old ref = the version before the last redesign).
// Every item in "behind a tap" and "not on the page" needs an owner's decision: kept / moved where / dropped on Amir's word.
// Exit 0 always (it is a report); with --strict, exit 1 if any screen has something in those two lists.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
// An older tree's lib.js may not know where Amir's PC keeps Playwright and Chrome, so say so for it (env wins if already set).
const AMIR_PW = 'C:/Users/Amir/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright', AMIR_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!process.env.PLAYWRIGHT && fs.existsSync(AMIR_PW)) process.env.PLAYWRIGHT = AMIR_PW;
if (!process.env.CHROMIUM && fs.existsSync(AMIR_CHROME)) process.env.CHROMIUM = AMIR_CHROME;
const argv = process.argv.slice(2), flags = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--strict') flags.strict = true;
  else if (argv[i] === '--screens' || argv[i] === '--out') flags[argv[i].slice(2)] = argv[++i];
  else pos.push(argv[i]);
}
if (!pos.length) { console.error('usage: node scripts/headless/inventory.js <old-ref> [<new-ref>] [--screens a,b] [--out file.json] [--strict]'); process.exit(2); }
const ALL = ['home', 'day', 'progress', 'progress-over', 'coach', 'library', 'habits', 'records'];
const SCREENS = flags.screens ? flags.screens.split(',').map(s => s.trim()) : ALL;
const bad = SCREENS.filter(s => !ALL.includes(s)); if (bad.length) { console.error('unknown screen: ' + bad.join(', ')); process.exit(2); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.txt': 'text/plain' };
function serve(dir) {
  return new Promise(res => {
    const s = http.createServer((req, rs) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(dir, p);
      if (!f.startsWith(dir)) { rs.writeHead(403); return rs.end(); }
      fs.readFile(f, (e, b) => {
        if (e) { rs.writeHead(404); return rs.end('not found'); }
        rs.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); rs.end(b);
      });
    });
    s.listen(0, '127.0.0.1', () => res({ server: s, base: 'http://127.0.0.1:' + s.address().port }));
  });
}
const temps = [];
function extract(ref) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-'));
  temps.push(dir);
  execSync(`git archive --format=tar ${JSON.stringify(ref)} | tar -x -C ${JSON.stringify(dir)}`, { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 28, shell: true });
  return dir;
}

const DAY = 86400000, ymd = d => d.toISOString().slice(0, 10), at = n => ymd(new Date(Date.now() + n * DAY));
const FW = { n: 2, from: at(-9), to: at(11), current: true, weeks: [
  { w: 1, from: at(-9), to: at(-3), plan: 3, done: 3, held: true, now: false, days: [{ day: at(-9), k: 'plan', title: 'Legs', mins: 62 }, { day: at(-4), k: 'library', title: 'First Light', mins: 14, shelf: 'care' }] },
  { w: 2, from: at(-2), to: at(4), plan: 3, done: 1, held: false, now: true, days: [{ day: at(-2), k: 'plan', title: 'Sit Back', mins: 60 }] }] };

// Runs in the page: the texts that name things on the screen, split into visible and on-the-page-but-hidden.
const GRAB = () => {
  const shown = e => {
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden') return false;
    }
    const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  };
  const dv = document.getElementById('day-view');
  const R = (dv && getComputedStyle(dv).display !== 'none' && !dv.hidden && dv.children.length) ? dv : document.querySelector('.screen.active') || document.body;
  const sel = 'h1,h2,h3,h4,summary,button,a[href],[class*="-title"],[class*="pg-h"],[class*="rd-sec"],[class*="hrow-l"],[class*="readiness-eyebrow"]';
  const vis = new Set(), hid = new Set();
  for (const e of R.querySelectorAll(sel)) {
    const own = e.textContent.replace(/\s+/g, ' ').trim();
    let t = (!own && e.matches('button,a') && e.getAttribute('aria-label')) ? e.getAttribute('aria-label') : own;
    t = (t || '').replace(/\s+/g, ' ').trim().replace(/\d+/g, '#');
    if (!t || t.length > 48) continue;
    (shown(e) ? vis : hid).add(t);
  }
  for (const t of vis) hid.delete(t);
  return { vis: [...vis], hid: [...hid] };
};

async function collect(label, dir, base) {
  process.env.BASE = base;
  const libPath = path.join(dir, 'scripts', 'headless', 'lib.js');
  delete require.cache[require.resolve(libPath)];
  const L = require(libPath);
  const hasUntil = typeof L.until === 'function', hasSettle = typeof L.settle === 'function';
  const wait = async (p, ms) => hasSettle ? L.settle(p, ms) : p.waitForTimeout(Math.min(ms, 700));
  const browser = await L.launch(), out = {};
  const STATES = {
    home: async () => {},
    day: async p => {
      await p.evaluate(() => { const b = document.querySelector('.hm-go, .next-up, [onclick*="openDay"]'); if (b) b.click(); });
      if (hasUntil) await L.until(p, () => { const d = document.getElementById('day-view'); return d && d.children.length && getComputedStyle(d).display !== 'none'; }, 4000); else await p.waitForTimeout(1200);
    },
    progress: async p => { await p.evaluate(() => goTo('plan')); },
    'progress-over': async p => { await p.evaluate(() => goTo('plan')); },
    coach: async p => { await p.evaluate(() => goTo('notes')); },
    library: async p => { await p.evaluate(() => { const t = document.querySelector('#global-tabs [data-tab="workouts"]'); t ? t.click() : goTo('workouts'); }); },
    habits: async p => { await p.evaluate(() => goTo('habits')); },
    records: async p => { await p.evaluate(() => goTo('ceiling')); },
  };
  for (const s of SCREENS) {
    let ctx;
    try {
      const prog = L.fixture();
      if (s === 'progress-over') { const c = prog.cycles[prog.currentCycleIndex || 0]; c.startDate = at(-40); c.endDate = at(-5); }
      const r = await L.openProgram(browser, { prog, seed: {}, stub: { fiveWeeks: FW } });
      ctx = r.ctx;
      await STATES[s](r.p);
      await wait(r.p, 1200);
      if (!hasSettle) await r.p.waitForTimeout(700);
      out[s] = await r.p.evaluate(GRAB);
    } catch (e) { out[s] = { failed: String(e.message || e).split('\n')[0].slice(0, 160) }; }
    finally { if (ctx) await ctx.close().catch(() => {}); }
  }
  await browser.close();
  return out;
}

const norm = t => t.toLowerCase().replace(/[^\p{L}\p{N}#\s]/gu, '').replace(/\s+/g, ' ').trim();
function compare(o, n) {
  if (o.failed || n.failed) return { failed: (o.failed ? 'old: ' + o.failed + ' ' : '') + (n.failed ? 'new: ' + n.failed : '') };
  const nv = new Set(n.vis.map(norm)), nh = new Set(n.hid.map(norm)), ov = new Set(o.vis.map(norm));
  return {
    behindTap: o.vis.filter(t => !nv.has(norm(t)) && nh.has(norm(t))),
    gone: o.vis.filter(t => !nv.has(norm(t)) && !nh.has(norm(t))),
    added: n.vis.filter(t => !ov.has(norm(t))),
  };
}

(async () => {
  const oldRef = pos[0], newRef = pos[1];
  const servers = [];
  try {
    const oldDir = extract(oldRef), newDir = newRef ? extract(newRef) : ROOT;
    const so = await serve(oldDir), sn = await serve(newDir); servers.push(so.server, sn.server);
    const oldR = await collect('old', oldDir, so.base);
    const newR = await collect('new', newDir, sn.base);
    const report = {}; let flagged = false;
    console.log(`Inventory: OLD ${oldRef}  vs  NEW ${newRef || 'working tree'}\n`);
    for (const s of SCREENS) {
      const c = report[s] = compare(oldR[s], newR[s]);
      console.log('== ' + s);
      if (c.failed) { console.log('  FAILED, not compared: ' + c.failed + '\n'); continue; }
      const show = (title, l) => { console.log('  ' + title + (l.length ? '' : ' none')); l.forEach(t => console.log('    - ' + t)); };
      show('was visible, now behind a tap (on the page but hidden):', c.behindTap);
      show('was visible, now not on the page:', c.gone);
      show('new:', c.added);
      if (c.behindTap.length || c.gone.length) flagged = true;
      console.log('');
    }
    if (flags.out) fs.writeFileSync(flags.out, JSON.stringify({ old: oldRef, new: newRef || 'working tree', screens: report, raw: { old: oldR, new: newR } }, null, 1));
    if (flagged) console.log('Each item in the first two lists needs an owner decision: kept / moved where / dropped on Amir\'s word.');
    process.exitCode = flags.strict && flagged ? 1 : 0;
  } catch (e) { console.error('inventory failed: ' + (e.message || e)); process.exitCode = 2; }
  finally {
    servers.forEach(s => s.close());
    temps.forEach(d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) {} });
    setTimeout(() => process.exit(process.exitCode), 50);
  }
})();
