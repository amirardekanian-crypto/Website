// A new version of the app says so itself (Amir, 2026-10-19): node scripts/headless/new-version.js
//
// "every time there is a change in the app, and its updated, i want everyone to be notified to close their app
// from background and re open it. i dont know how to make this a rule or a memory." There is no rule to remember:
// sw.js takes the shell over on every CACHE bump, the app now watches for that, and the app asks for the reload.
// The look is the note box in the middle of the screen, in clay, picked from three ("lets go with C but in ckay").
// This suite holds the five things that make it safe, in the app:
//   · a FIRST install says nothing (controllerchange fires there too, with nothing stale behind it);
//   · a new worker over an old one shows ONE box, in that app's own look, with a Reload that reloads;
//   · it does not hide itself, and Not now puts it away for the run;
//   · program.html never shows it over a session, and it lands as soon as the session is over;
// Playwright blocks service workers (lib.js), so the lifecycle itself is not exercised here: the suite calls the
// handler the lifecycle calls, and checks the source wires it.
// Serve the repo first (python -m http.server 8765 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE).
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const ROOT = path.join(__dirname, '..', '..');
const WORDS = 'A new version of the app is ready';

// program.html: the clay note box as it stands right now.
const readBox = `(() => {
  const el = document.getElementById('aaToast');
  if (!el || el.hidden) return { on: false };
  const go = el.querySelector('.aa-toast-go'), x = el.querySelector('.aa-toast-x');
  const r = (go || x).getBoundingClientRect(), b = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { on: true, tone: el.getAttribute('data-tone'), k: (el.querySelector('.aa-toast-k') || {}).textContent,
    txt: el.querySelector('.aa-toast-t').textContent, go: go ? go.textContent.trim() : '', x: x.textContent.trim(),
    h: Math.round(r.height), bg: cs.backgroundImage, bgc: cs.backgroundColor, ink: getComputedStyle(go || x).color,
    mid: Math.round(b.top + b.height / 2), half: Math.round(window.innerHeight / 2) }; })()`;

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // ── program.html ──────────────────────────────────────────────────────────
  {
    const { ctx, p } = await H.openProgram(browser);
    // Every reload this suite provokes is caught rather than run: a real one would throw the page away.
    // location.reload itself cannot be replaced in Chrome, so the app's own one-line door is (see the
    // source check at the end, which holds that door to location.reload()).
    await p.evaluate(() => { window.__reloads = 0; window.reloadNewVersion = () => { window.__reloads++; }; });

    C.check('program: nothing is said until a new worker takes over',
      !(await p.evaluate(readBox)).on && await p.evaluate(() => NEW_VERSION === false), '');

    // A first install claims this page too (clients.claim), with nothing stale behind it.
    await p.evaluate(() => { _hadWorker = false; swTookOver(); });
    C.check('program: a FIRST install says nothing — there is no old version behind it',
      !(await p.evaluate(readBox)).on && await p.evaluate(() => NEW_VERSION === false), '');

    // A new worker over an old one: the real path, through the handler controllerchange calls.
    // Playwright's clock from here on (the page's own timers are fake; the checks below only read the page), so the 6 s an ordinary
    // box lives can be run through in no time for "it does NOT hide itself".
    await p.clock.install();
    await p.evaluate(() => { _hadWorker = true; swTookOver(); });
    // the box slides in (a CSS animation, real time): measure where it lands, not on the way
    await H.until(p, () => { const el = document.getElementById('aaToast'), b = el && el.getBoundingClientRect();
      return b && !el.hidden && Math.abs(b.top + b.height / 2 - innerHeight / 2) <= 2; }, 1500);
    const box = await p.evaluate(readBox);
    C.check('program: a new worker over an old one shows ONE box, in Amir\'s words, with both buttons',
      box.on && box.txt === WORDS && box.k === 'New version' && box.go === 'Reload' && box.x === 'Not now',
      JSON.stringify(box));
    // Redesign (2026-12-08, 02-build-rules: the main action is black): the box that was clay is the black box now, its tone still
    // 'clay' (the token --clay-hero is #17171C), with Reload in white on it.
    C.check('program: the box is the black one (tone clay, --clay-hero), not the ordinary box, and in the middle of the screen',
      box.tone === 'clay' && /^rgb\(23, 23, 28\)$/.test(box.bgc) && Math.abs(box.mid - box.half) <= 2,
      JSON.stringify({ tone: box.tone, bgc: box.bgc, mid: box.mid, half: box.half }));
    C.check('program: the Reload button is white on the black box, and a 44 px tap target',
      /^rgb\(255, 255, 255\)$/.test(box.ink) && box.h >= 44, JSON.stringify({ ink: box.ink, h: box.h }));
    // The two new tokens joined THE APP'S ONE COLOUR SET on body, never :root (a var() declared there resolves
    // light and dark mode would never reach it).
    const tok = await p.evaluate(() => ({
      body: getComputedStyle(document.body).getPropertyValue('--clay-hero').trim(),
      deep: getComputedStyle(document.body).getPropertyValue('--clay-deep').trim(),
      root: getComputedStyle(document.documentElement).getPropertyValue('--clay-hero').trim() }));
    C.check('program: the box tokens are on body, not on :root',
      tok.body === '#17171C' && tok.deep === '#17171C' && tok.root === '', JSON.stringify(tok));

    // It does not hide itself: this is a note that has to still be there when they look up.
    await p.clock.runFor(7000);             // past the 6 s an ordinary box lives (fake clock: instant)
    C.check('program: it does NOT hide itself after a few seconds', (await p.evaluate(readBox)).on, '');

    // The box never dims or blocks the page under it.
    const through = await p.evaluate(() => {
      const el = document.getElementById('aaToast'), b = el.getBoundingClientRect();
      const at = document.elementFromPoint(8, Math.round(b.top + b.height / 2));
      return { blocked: !!(at && el.contains(at)), dim: getComputedStyle(el).position };
    });
    C.check('program: it does not dim or block the page beside it', !through.blocked && through.dim === 'fixed',
      JSON.stringify(through));

    // Reload goes through the app's one door, once.
    await p.evaluate(() => document.querySelector('#aaToast .aa-toast-go').click());
    C.check('program: Reload goes through the one door once, and takes the box away',
      await p.evaluate(() => window.__reloads) === 1 && !(await p.evaluate(readBox)).on,
      String(await p.evaluate(() => window.__reloads)));
    C.check('program: tapping Reload is not a "Not now" — it did not end the run',
      await p.evaluate(() => _newVerDone === false), '');

    // Mid-session the box is never on the screen: a reload would take the sets with it.
    await p.evaluate(() => { document.body.classList.add('session-on'); paintNewVersion(); });
    C.check('program: NEVER over a session — it is held while a session is under way',
      !(await p.evaluate(readBox)).on && await p.evaluate(() => NEW_VERSION === true), '');
    // ...and it comes back by itself the moment the session is over.
    await p.evaluate(() => { document.body.classList.remove('session-on'); paintNewVersion(); });
    C.check('program: once the session is over the box lands by itself', (await p.evaluate(readBox)).on, '');
    // A box already up when a session starts is taken down, not left over the workout.
    await p.evaluate(() => { document.body.classList.add('session-on'); paintNewVersion(); });
    C.check('program: a box already up is taken down when a session starts', !(await p.evaluate(readBox)).on, '');
    await p.evaluate(() => { document.body.classList.remove('session-on'); paintNewVersion(); });

    // Not now ends it for this run. The next open is the new version anyway.
    await p.evaluate(() => document.querySelector('#aaToast .aa-toast-x').click());
    await p.evaluate(() => { goTo('plan'); goTo('home'); paintNewVersion(); });
    C.check('program: Not now puts it away for the run, and nothing brings it back',
      await p.evaluate(() => _newVerDone === true) && !(await p.evaluate(readBox)).on, '');

    // The guide names the control (CNT-01).
    const guide = await p.evaluate(() => APP_GUIDE.map(c => c.body).join(' '));
    C.check('program: the in-app guide names the note and both buttons (CNT-01)',
      guide.includes(WORDS) && /<strong>Reload<\/strong>/.test(guide) && /<strong>Not now<\/strong>/.test(guide), '');

    await ctx.close();
  }

  // An ordinary toast still behaves as it always did: green, and gone by itself.
  {
    const { ctx, p } = await H.openProgram(browser);
    await p.evaluate(() => aaToast('Just so you know', { kicker: 'Note' }));
    const t = await p.evaluate(readBox);
    await H.until(p, () => { const el = document.getElementById('aaToast'); return !el || el.hidden; }, 7000);   // its own 6 s timer
    C.check('program: an ordinary note box is unchanged — no tone, and gone by itself',
      t.on && !t.tone && t.x === 'Got it' && !(await p.evaluate(readBox)).on, JSON.stringify({ tone: t.tone, x: t.x }));
    await ctx.close();
  }

  // Neither the demo nor the coach's preview is an installed app anyone trains in.
  for (const [what, query] of [['demo', '?client=demo'], ['the coach preview', '?preview=1']]) {
    const { ctx, p } = await H.openProgram(browser, { query });
    await p.evaluate(() => { _hadWorker = true; swTookOver(); });
    C.check(`program: ${what} stands down`,
      await p.evaluate(() => versionWatchOff() === true && NEW_VERSION === false) && !(await p.evaluate(readBox)).on, '');
    await ctx.close();
  }

  await browser.close();

  // ── The source: one door in each app, and sw.js bumped ────────────────────
  const prog = fs.readFileSync(path.join(ROOT, 'program.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const [name, src] of [['program.html', prog]]) {
    C.check(`${name}: the worker is registered through initVersionWatch() and nowhere else`,
      (src.match(/serviceWorker\.register\(/g) || []).length === 1 && /initVersionWatch\(\);/.test(src) &&
      /addEventListener\('controllerchange', swTookOver\)/.test(src), '');
    C.check(`${name}: Reload's one door really reloads`,
      /function reloadNewVersion\(\) \{ location\.reload\(\); \}/.test(src), '');
  }
  // The CACHE line itself (a comment above it names art-aap-v1, the picture cache, since 2026-12-08).
  const cacheLine = sw.match(/^const CACHE = 'aap-v(\d+)';$/m);
  C.check('sw.js still names its cache, and the bump that ships this is in it',
    !!cacheLine && Number(cacheLine[1]) >= 188, cacheLine ? cacheLine[0] : 'no CACHE line');

  process.exit(C.report());
})();
