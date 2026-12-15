// Love All round 2, the paint group (2026-10-24): node scripts/headless/love-all-paint.js
//   AVATAR  Amir's white initials on clay clear 3:1.
//   EARLY   the theme is on before the first paint: the loading screen itself draws dark on a dark phone, or with a stored 1; a stored 0 stays light.
//   DOOR    "How the app works" is the first row on the Coach tab, above Amir's notes, and still opens the help sheet.
// Serve the repo first (python -m http.server <port>; BASE=http://127.0.0.1:<port>; PLAYWRIGHT and CHROMIUM, see lib.js).
'use strict';
const H = require('./lib');
const t = H.checker();

const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

async function avatar() {
  t.check('AVATAR: white initials on clay #C7552F are over 3:1 (large text)', ratio([255, 255, 255], [199, 85, 47]) >= 3, ratio([255, 255, 255], [199, 85, 47]).toFixed(2));
}

// What the page looked like the moment the loading screen first existed: the theme, the loader's own colour, the page's.
const RECORD = `(() => {
  const rec = () => { const l = document.getElementById('loading'); if (!l || window.__early) return;
    window.__early = { dark: document.body.hasAttribute('data-dark'), loader: getComputedStyle(l).backgroundColor, body: getComputedStyle(document.body).backgroundColor, scheme: document.documentElement.style.colorScheme }; };
  new MutationObserver(rec).observe(document, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', rec);
})();`;
async function early(browser) {
  const DARK = 'rgb(15, 16, 21)', LIGHT = 'rgb(244, 244, 247)';
  const cases = [
    ['dark phone, no pick', 'dark', null, true],
    ['light phone, stored 1', 'light', '1', true],
    ['dark phone, stored 0', 'dark', '0', false],
    ['light phone, no pick', 'light', null, false],
  ];
  for (const [name, scheme, pick, want] of cases) {
    const { ctx, p } = await H.openProgram(browser, { scheme });
    await p.evaluate(v => { v === null ? localStorage.removeItem('dark_mode') : localStorage.setItem('dark_mode', v); }, pick);
    await p.addInitScript({ content: RECORD });
    await p.reload({ waitUntil: 'domcontentloaded' });
    const e = await p.evaluate(() => window.__early);
    t.check(`EARLY: ${name}: when the loading screen first exists the app is already ${want ? 'dark' : 'light'}`, !!e && e.dark === want, JSON.stringify(e));
    t.check(`EARLY: ${name}: the loading screen draws ${want ? 'dark' : 'light'}, not the other`, !!e && e.loader === (want ? DARK : LIGHT), JSON.stringify(e));
    t.check(`EARLY: ${name}: color-scheme is ${want ? 'dark' : 'unset'} on the page`, !!e && e.scheme === (want ? 'dark' : ''), JSON.stringify(e));
    await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await p.waitForTimeout(200);
    t.check(`EARLY: ${name}: after boot it is still ${want ? 'dark' : 'light'}`, (await p.evaluate(() => document.body.hasAttribute('data-dark'))) === want);
    t.check(`EARLY: ${name}: no page errors`, !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // Picking Light in the account sheet after a dark start clears the dark colour-scheme too.
  const { ctx, p } = await H.openProgram(browser, { scheme: 'dark' });
  await p.click('#global-account');
  await p.waitForSelector('#hist-overlay .acct-seg button');
  await p.click('#hist-overlay .acct-seg button[data-theme="light"]');
  await p.waitForTimeout(150);
  t.check('EARLY: picking Light on a dark phone turns the app and its colour-scheme light', await p.evaluate(() => !document.body.hasAttribute('data-dark') && document.documentElement.style.colorScheme === ''));
  await ctx.close();
}

async function door(browser) {
  const P = H.fixture(); P.notes = { greeting: 'For You', cards: [1, 2, 3].map(i => ({ icon: '🛌', title: 'Note ' + i, body: '<p>Body ' + i + '</p>' })) };
  const { ctx, p } = await H.openProgram(browser, { prog: P });
  await p.evaluate(() => { window.scrollTo(0, 0); goTo('notes'); }); await p.waitForTimeout(500);
  const o = await p.evaluate(() => {
    const s = document.getElementById('screen-notes'), d = s.querySelector('.ck-help .ck-row'), sec = s.querySelector('#coach-notes-h');
    return { label: d.querySelector('.ck-rt b').textContent.trim(), below: !!(sec.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING), top: Math.round(d.getBoundingClientRect().top), secTop: Math.round(sec.getBoundingClientRect().top),
      rowsAbove: [...s.querySelectorAll('.ck-pb')].every(r => d.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_PRECEDING), n: s.querySelectorAll('.ck-pb').length, onclick: d.getAttribute('onclick') };
  });
  // Stage 5 (2026-12-08): the playbook comes first and the two white rows (How the app works, Ask for the crew) sit under it, above the one Reply on WhatsApp.
  t.check('DOOR: "How the app works" is under "Your coaching notes" and every note, and opens the help', o.label === 'How the app works' && o.below && o.rowsAbove && o.n === 3 && o.top > o.secTop && o.onclick === 'openHelp()', JSON.stringify(o));
  await p.click('#screen-notes .ck-help .ck-row');
  await p.waitForTimeout(300);
  t.check('DOOR: a tap on it opens the help sheet', await p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible') && /How the app works/.test(document.getElementById('hist-overlay').textContent)));
  t.check('DOOR: no page errors', !p.errs.length, p.errs.join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await H.launch();
  await avatar();
  await early(browser);
  await door(browser);
  await browser.close();
  const failed = t.report();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
