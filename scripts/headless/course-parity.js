// The course-move parity checks (course/PARITY.md, step 1 of docs/record/COURSE-MOVE-PLAN.md).
//
// course/parity.json names checks as `parity:<name>`; this file is where they live. It exports CHECKS, one entry for
// EVERY name the list uses: { name, step, implemented, run }. A check whose step has not come yet is implemented: false
// and counts as red ("not written yet") in scripts/course_parity.js. Requiring this file launches nothing.
//
// Written now (step 1): the look sweep. program.html in FARSI, signed in as the made-up fixture athlete, at 390, 375 and
// 320 px, over twelve screens (Home; a training day with its first card open; Guided on a set; Guided's rest; Progress;
// Library Sessions, Playbook, Exercises; an exercise's About sheet; the account sheet; the guide sheet; the Ceiling /
// Personal Records). The rules are the course app's (ported from course-centre-court.js): nothing sideways, no visible
// text under 12 px, no middle dot beside a Persian digit, no emoji, every control 44 px to hit, no
// page errors. Only VISIBLE elements are judged. Exercise names stay English (allowed). A screen that cannot be reached
// is recorded in the detail and the sweep goes on.
//
// Run (serve the repo first: python -m http.server 8765 --bind 127.0.0.1; BASE for another port; PLAYWRIGHT and CHROMIUM
// as in lib.js):  node scripts/headless/course-parity.js [--json <file>]
// It fetches nothing from the real server (the harness stub answers everything) and stores no athlete data.
'use strict';
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..', '..');

// Every distinct parity:<name> in the list, with the lowest step of the rows that use it.
function usedChecks() {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'course', 'parity.json'), 'utf8'));
  const m = new Map();
  (j.rows || []).forEach(r => (r.checks || []).forEach(c => {
    if (typeof c !== 'string' || !c.startsWith('parity:')) return;
    const n = c.slice(7), s = +r.step || 99;
    m.set(n, Math.min(m.has(n) ? m.get(n) : 99, s));
  }));
  return m;
}

// ── the look sweep ──
const WIDTHS = [[390, 844], [375, 812], [320, 640]];
const LOOK = ['look-no-dot', 'look-no-emoji', 'look-min-text', 'look-targets', 'look-no-sideways', 'look-digits', 'no-page-errors'];

// look-digits: a Farsi screen shows no Latin digit 0-9. What is let through is what assets/js/i18n.js leaves alone (its SKIP and
// NAME_KEEP selectors, copied here: exercise, day and cycle names stay as typed), what the person types (input, textarea,
// select, [dir="auto"]) and digits glued to a Latin letter (codes such as AMIR10, v2, 10kg). Keep these two lists the same as i18n.js's.
const DIGIT_SKIP = 'script,style,textarea,code,noscript,[translate="no"],.notranslate,.i18n-ltr,' +
  '.item-name,.nm-tail,.ex-name,.tl-name,.round-name,.circ-name,.ax-name,.ax-names,.lib-ex-name,.hist-ex,.rec-lift,.pr-lift,' +
  '.sg-name,.step-ex-name,.timer-exercise-name,.rm-name,.archive-ex-name,.pl-name,' +
  '[dir="auto"],input,select,option';

// In the page. Judges what is visible under `scope` (a selector; '.screen.active' by default).
const AUDIT = ([scope, DIGIT_SKIP]) => {
  const root = document.querySelector(scope) || document.body;
  const shown = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false;
    }
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const label = el => (el.id ? '#' + el.id : el.className && el.className.baseVal === undefined && String(el.className).trim()
    ? '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase()) + ' «' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '»';
  const all = [root, ...root.querySelectorAll('*')].filter(shown);
  const out = { over: document.documentElement.scrollWidth - innerWidth, small: [], dots: [], emoji: [], tiny: [], digits: [] };

  all.forEach(el => {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs > 0 && fs < 11.95) out.small.push(label(el) + ' ' + fs + 'px');   // 0: a glyph kept for the code and drawn by CSS
  });

  // Dots and emoji in the text the person reads (not a long prose paragraph for the dot rule).
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent, el = n.parentElement;
    if (!t.trim() || !el || !shown(el) || el.closest('script, style, noscript')) continue;
    const d = t.match(/[۰-۹][^\S\n]*·|·[^\S\n]*[۰-۹]/);
    if (d && !el.closest('.prose')) out.dots.push(label(el) + ' "' + t.trim().slice(0, 30) + '"');
    if (!el.closest(DIGIT_SKIP)) {
      const bare = t.replace(/[A-Za-z0-9]*(?:[A-Za-z]\d|\d[A-Za-z])[A-Za-z0-9]*/g, ' ');
      if (/[0-9]/.test(bare)) out.digits.push(label(el) + ' "' + t.trim().slice(0, 30) + '"');
    }
    const em = [...new Set((t.match(/\p{Extended_Pictographic}/gu) || []).filter(c => !'✓✕'.includes(c)))];
    if (em.length) out.emoji.push(label(el) + ' ' + em.join(''));
  }

  const TAP = 'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], .wchk';
  [...root.querySelectorAll(TAP)].filter(shown).forEach(el => {
    const b = el.getBoundingClientRect();
    if (b.bottom <= 0 || b.top >= innerHeight * 6) return;
    if (el.closest('p, li') && el.matches('a')) return;              // a link inside a sentence
    let w = b.width, h = b.height;
    const pe = getComputedStyle(el, '::after');
    if (pe && pe.content !== 'none' && pe.content !== 'normal' && pe.position === 'absolute') {   // a hit area drawn larger than the control
      w = Math.max(w, parseFloat(pe.width) || 0); h = Math.max(h, parseFloat(pe.height) || 0);
    }
    if (h < 43.5) out.tiny.push(label(el) + ' ' + Math.round(w) + 'x' + Math.round(h));
  });

  out.count = all.length;
  return out;
};

const wait = ms => new Promise(r => setTimeout(r, ms));

// [name, async (p) => scope selector]; each opens its screen and returns what to judge.
const SCREENS = [
  ['Home', async p => { await p.evaluate(() => goTo('home')); await wait(400); return '.screen.active'; }],
  ['Day, first card open', async p => {
    await p.evaluate(() => { openDayView('1'); });
    await wait(400);
    await p.evaluate(() => { const c = document.querySelector('#day-view .checklist-item'); if (c && c.classList.contains('collapsed')) toggleExpand(c); if (c) c.scrollIntoView({ block: 'start' }); });
    await wait(300);
    return '.screen.active';
  }],
  ['Guided, a set', async p => {
    await p.evaluate(() => { startTimerNow('1'); openGuided('1'); });
    await wait(500);
    return await p.evaluate(() => { const f = document.getElementById('step-footer'); return f && f.parentElement && f.parentElement.id ? '#' + f.parentElement.id : 'body'; });
  }],
  ['Guided, the rest', async p => {
    await p.evaluate(() => { stepPrimary(); });
    await wait(500);
    return await p.evaluate(() => { const f = document.getElementById('step-footer'); return f && f.parentElement && f.parentElement.id ? '#' + f.parentElement.id : 'body'; });
  }],
  ['Progress', async p => {
    await p.evaluate(() => { try { closeStepMode(); } catch (e) { /* already closed */ } goTo('plan'); });
    await wait(500); return '.screen.active';
  }],
  ['Library, Sessions', async p => { await p.evaluate(() => { goLibrary(); setLibPane('sessions'); }); await wait(700); return '.screen.active'; }],
  ['Library, Playbook', async p => { await p.evaluate(() => setLibPane('playbook')); await wait(700); return '.screen.active'; }],
  ['Library, Exercises', async p => { await p.evaluate(() => setLibPane('exercises')); await wait(700); return '.screen.active'; }],
  ['About sheet', async p => { await p.evaluate(() => openExerciseSheet('barbell-back-squat', null, true)); await wait(500); return '#hist-overlay'; }],
  ['Account sheet', async p => {
    await p.evaluate(() => { closeHistorySheet(); }); await wait(200);
    await p.evaluate(() => openAccount()); await wait(500); return '#hist-overlay';
  }],
  ['Guide sheet', async p => {
    await p.evaluate(() => { closeHistorySheet(); }); await wait(200);
    await p.evaluate(() => openHelp()); await wait(500); return '#hist-overlay';
  }],
  ['Ceiling', async p => {
    await p.evaluate(() => { closeHistorySheet(); goTo('ceiling'); }); await wait(500); return '.screen.active';
  }],
];

let _sweep = null;   // one sweep serves all seven checks in a run
async function sweep() {
  if (_sweep) return _sweep;
  _sweep = (async () => {
    const H = require('./lib');
    const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
    const found = {}, notes = [], reached = [];
    LOOK.forEach(k => { found[k] = []; });
    const browser = await H.launch();
    try {
      for (const [w, h] of WIDTHS) {
        const prog = H.fixture(); prog.athlete.lang = 'fa';
        const { ctx, p } = await H.openProgram(browser, { w, h, prog, init: FARSI, stub: { library: H.library() } });
        const fa = await p.evaluate(() => !!(window.AAI18N && AAI18N.fa));
        if (!fa) notes.push(`${w}: the app did not open in Farsi`);
        for (const [name, go] of SCREENS) {
          const errsBefore = p.errs.length;
          let scope;
          try { scope = await go(p); } catch (e) { notes.push(`${w} ${name}: not reached (${String(e.message || e).split('\n')[0].slice(0, 90)})`); continue; }
          let a;
          try { a = await p.evaluate(AUDIT, [scope, DIGIT_SKIP]); } catch (e) { notes.push(`${w} ${name}: not judged (${String(e.message || e).split('\n')[0].slice(0, 90)})`); continue; }
          reached.push(`${w} ${name}`);
          const tag = `${w} ${name}`;
          if (a.over > 0) found['look-no-sideways'].push(`${tag}: page ${a.over}px wider than the screen`);
          a.small.forEach(x => found['look-min-text'].push(`${tag}: ${x}`));
          a.dots.forEach(x => found['look-no-dot'].push(`${tag}: ${x}`));
          a.emoji.forEach(x => found['look-no-emoji'].push(`${tag}: ${x}`));
          a.digits.forEach(x => found['look-digits'].push(`${tag}: ${x}`));
          a.tiny.forEach(x => found['look-targets'].push(`${tag}: ${x}`));
          p.errs.slice(errsBefore).forEach(x => found['no-page-errors'].push(`${tag}: ${String(x).slice(0, 100)}`));
        }
        await ctx.close();
      }
    } finally { await browser.close(); }
    return { found, notes, reached: reached.length, total: WIDTHS.length * SCREENS.length };
  })();
  return _sweep;
}

function lookCheck(key) {
  return async () => {
    const s = await sweep();
    const f = s.found[key];
    const tail = `${s.reached} of ${s.total} screens judged` + (s.notes.length ? '; ' + s.notes.slice(0, 4).join('; ') : '');
    if (!s.reached) return { pass: false, detail: 'no screen could be judged; ' + tail };
    const pass = f.length === 0;
    return { pass, detail: pass ? 'ok, ' + tail : `${f.length} failure(s): ${f.slice(0, 10).join(' | ')}; ${tail}` };
  };
}

const IMPLEMENTED = {};
LOOK.forEach(k => { IMPLEMENTED[k] = lookCheck(k); });
// Step 3 (course move): eight checks of their own file, one browser for all of them.
Object.assign(IMPLEMENTED, require('./course-parity-step3.js').CHECKS3);
// Step 4 (course move): the start page, the safety gate and the hold, the parent card, the deep links (course-parity-step4.js).
Object.assign(IMPLEMENTED, require('./course-parity-step4.js').CHECKS4);
// Step 5a (course move): the test day, the test cards, the guide, the Yo-Yo player and the walls (course-parity-step5.js).
Object.assign(IMPLEMENTED, require('./course-parity-step5.js').CHECKS5);
// Step 6 (course move): Your course in the Playbook, a lesson's page, its blocks, the sync merge (course-parity-step6.js).
Object.assign(IMPLEMENTED, require('./course-parity-step6.js').CHECKS6);
// Step 7 (course move): the exercise library's chips, pills and Farsi search, the About sheet's course rows, the VPN line, the pills' Farsi words (course-parity-step7.js).
Object.assign(IMPLEMENTED, require('./course-parity-step7.js').CHECKS7);
// Step 8a (course move): the public course demo, program.html?course=demo (course-parity-step8.js: demo-buy, demo-events, demo-dormant) and step 8b, the course on the phone (offline-course, course-art-offline).
Object.assign(IMPLEMENTED, require('./course-parity-step8.js').CHECKS8);
// Step 9, the app half (course move): a buyer's username sign-in, Start week 0 today, the 85% line and its sheet, Pause, a revoked account, and none of it for a 1:1 athlete or a demo (course-parity-step9.js).
Object.assign(IMPLEMENTED, require('./course-parity-step9.js').CHECKS9);
// demo-locks: the demo's server side keeps its promise (supabase/stage135_course_demo.sql, proven on a throwaway PostgreSQL in PGlite with a made-up master by
// course-demo-sql.mjs). No browser. PGlite is not a dependency of the repo: the script finds it in $TEMP/pglite (or PGLITE); without it the check fails and says how to install it.
IMPLEMENTED['demo-locks'] = async () => {
  const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'headless', 'course-demo-sql.mjs')], { cwd: ROOT, encoding: 'utf8', timeout: 5 * 60 * 1000, maxBuffer: 16 << 20 });
  const out = String(r.stdout || '') + String(r.stderr || '');
  const res = out.match(/RESULT (\d+) passed, (\d+) failed/);
  if (!res) return { pass: false, detail: 'the PGlite script gave no result (npm install @electric-sql/pglite --prefix "$TEMP/pglite"): ' + out.trim().slice(-300) };
  const fails = out.split('\n').filter(l => /^\s+FAIL/.test(l)).map(l => l.trim()).slice(0, 4);
  const ok = r.status === 0 && res[2] === '0';
  return { pass: ok, detail: ok ? `ok, ${res[1]} assertions on the stage file (a made-up master, two shapes)` : `${res[2]} failed: ` + fails.join(' | ') };
};
// Step 9 (course move): the buyers' server side (supabase/stage136 + stage137), proven on a throwaway PostgreSQL in PGlite with a made-up master and made-up buyers by
// course-buyers-sql.mjs, which prints one `CHECK <name> pass|fail` line per check below. No browser. The script runs once for the three checks.
let buyersRun = null;
function runBuyersSql() {
  if (!buyersRun) {
    const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'headless', 'course-buyers-sql.mjs')], { cwd: ROOT, encoding: 'utf8', timeout: 5 * 60 * 1000, maxBuffer: 16 << 20 });
    buyersRun = { status: r.status, out: String(r.stdout || '') + String(r.stderr || '') };
  }
  return buyersRun;
}
for (const name of ['buyer-logins-kept', 'revoke-wipes', 'course-access-rule']) {
  IMPLEMENTED[name] = async () => {
    const { status, out } = runBuyersSql();
    const res = out.match(/RESULT (\d+) passed, (\d+) failed/);
    if (!res) return { pass: false, detail: 'the PGlite script gave no result (npm install @electric-sql/pglite --prefix "$TEMP/pglite"): ' + out.trim().slice(-300) };
    const mine = out.match(new RegExp('CHECK ' + name + ' (pass|fail) \\((\\d+) assertions\\)'));
    const fails = out.split('\n').filter(l => /^\s+FAIL/.test(l)).map(l => l.trim()).slice(0, 4);
    const ok = !!mine && mine[1] === 'pass' && status === 0 && res[2] === '0';
    return { pass: ok, detail: ok ? `ok, ${mine[2]} assertions on the stage files (whole script: ${res[1]} passed)` : (mine ? mine[1] : 'no result line') + (fails.length ? ': ' + fails.join(' | ') : '') };
  };
}
// look-font: the Farsi font is there offline. The exact font URL assets/js/i18n.js asks for must be in sw.js's SHELL
// (cache-first by full URL), or a phone that never opened Farsi online has no Farsi letters offline. No browser needed.
IMPLEMENTED['look-font'] = async () => {
  const i18n = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'i18n.js'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const url = (i18n.match(/url\('([^']*Vazirmatn[^']*\.woff2)'\)/) || [])[1];
  const shell = (sw.match(/const SHELL\s*=\s*\[([\s\S]*?)\];/) || [])[1] || '';
  if (!url) return { pass: false, detail: 'i18n.js names no Vazirmatn .woff2 URL' };
  const ok = shell.includes(`'${url}'`);
  return { pass: ok, detail: ok ? `ok, ${url} is in sw.js SHELL` : `${url} is not in sw.js SHELL` };
};

const CHECKS = [...usedChecks()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, step]) => ({
  name, step, implemented: !!IMPLEMENTED[name], run: IMPLEMENTED[name] || null,
}));

module.exports = { CHECKS };

if (require.main === module) {
  (async () => {
    const i = process.argv.indexOf('--json');
    const file = i > 0 ? process.argv[i + 1] : null;
    const results = {};
    for (const c of CHECKS.filter(x => x.implemented)) {
      try { results[c.name] = await c.run(); }
      catch (e) { results[c.name] = { pass: false, detail: 'check crashed: ' + String(e.message || e).slice(0, 200) }; }
    }
    if (file) fs.writeFileSync(file, JSON.stringify(results, null, 1));
    Object.entries(results).forEach(([k, v]) => console.log((v.pass ? 'PASS ' : 'FAIL ') + k + '  [' + v.detail.slice(0, 600) + ']'));
    process.exit(0);
  })().catch(e => { console.error(e); process.exit(1); });
}
