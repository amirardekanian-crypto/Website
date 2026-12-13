// Sign in, Welcome, Loading and Error, REDESIGN STAGE 8 (Amir, 2026-12-08; this file was rewritten to the new look, the behaviour checks kept): the four
// screens a person sees before or around their first plan.
//   Sign in (signed out): the picture on top and alone, "A coach in your pocket." and "A path to your target.", two white pill boxes with their words inside,
//     one black Sign in, the help line; a wrong password shows its sentence under the boxes; every control 44 px, no sideways scroll at 320 / 375 / 390, dark.
//   Welcome (a fresh athlete, aa_fresh_signin set before boot): a half sheet signed by Amir; Open Day N (black), Look around first, a tap on the dim page and
//     the phone's Back; once only; never in the demo; the buttons on screen at 320 x 568.
//   Loading: Amir's mark, the ring, "Loading your plan"; reduced motion slows the ring and never stops it.
//   Error: both showError() callers (a refused sign-in with its two actions, no signal and no saved plan) all one shape: the object, the title, one line, one black action.
// Behaviour is checked as much as the look: the sign-in form's names and autocomplete, the eye, the WhatsApp links, the buttons' handlers.
// Serve the repo first (python -m http.server 8765 --bind 127.0.0.1, see lib.js), then: node scripts/headless/entry-screens.js [--out <dir>]
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'program.html'), 'utf8').replace(/\r\n/g, '\n');
const WIDTHS = [320, 375, 390];

// Helpers run in the page: a token's colour as the browser computes it, the contrast of two colours, the colour behind an element.
const HELP = `(() => {
  const T = window.__T = {
    tok(name) { const e = document.createElement('i'); e.style.color = 'var(' + name + ')'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; },
    btn() { const e = document.createElement('i'); e.style.backgroundImage = 'var(--btn)'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundImage; e.remove(); return c; },
    parse(c) { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; },
    over(fg, bg) { return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 }; },
    lum(c) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); },
    ratio(a, b) { const x = T.lum(a), y = T.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
    bgOf(el) { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = T.parse(s.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = layers.length - 1; i >= 0; i--) base = T.over(layers[i], base); return base; },
    contrast(el) { const bg = T.bgOf(el); if (!bg) return null; const fg = T.parse(getComputedStyle(el).color); return T.ratio(T.over(fg, bg), bg); },
  };
})()`;

// What a refused sign-in answers, as supabase's does; the stub's default ("stub") reads as the generic failure.
const REFUSE_LOGIN = `(() => { if (!window.supabase) return; const cc = window.supabase.createClient;
  window.supabase.createClient = function () { const c = cc.apply(this, arguments); c.auth.signInWithPassword = function () { window.__STUB.calls.push('auth:signIn'); return Promise.resolve({ error: { message: 'Invalid login credentials' } }); }; return c; }; })()`;

// The sign-in screen, signed out. opts: w, h, dark, fonts (Google Fonts through, for screenshots), reduce (reduced motion).
async function openSignedOut(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...(opts.reduce ? { reducedMotion: 'reduce' } : {}) });
  await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(H.BASE + '/') || (opts.fonts && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(cfg => { try { localStorage.setItem('__stubcfg', JSON.stringify(cfg)); } catch (e) {} }, { mode: 'online', session: null });
  await ctx.addInitScript(H.STUB);
  await ctx.addInitScript(REFUSE_LOGIN);
  await ctx.addInitScript(HELP);
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e.message || e)));
  await p.goto(H.BASE + '/program.html', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#signin-screen.visible', { timeout: 15000 });
  if (opts.dark) await p.evaluate(() => document.body.setAttribute('data-dark', ''));
  // the form is wired (showSignIn() writes the help link first), the fonts are in for a screenshot, the court photo has faded up
  await H.until(p, () => /^https:\/\/wa\.me\//.test(document.getElementById('si-help-wa').getAttribute('href') || ''), 5000);
  if (opts.fonts) await p.evaluate(() => document.fonts.ready.then(() => 1));
  await H.settle(p);
  return { ctx, p };
}

// The fixture athlete, signed in, then the page loaded again with the welcome flag set. opts as lib.openProgram, plus welcome: true (the flag set, no
// "welcomed" mark) and the query for the demo.
async function openFresh(browser, opts = {}) {
  const { ctx, p } = await H.openProgram(browser, Object.assign({ fresh: true }, opts));
  await p.evaluate(() => { localStorage.setItem('aa_fresh_signin', '1'); localStorage.removeItem(ATHLETE_ID + '_welcomed'); localStorage.setItem('a2hs_dismissed_v1', '1'); });
  // Nothing left to set up (a weight and a height already on the phone), so the Welcome's button is Open Day as it always was; opts.setup leaves them off,
  // and the Welcome's button is Next into the setup (2026-12-12)
  if (!opts.setup) await p.evaluate(() => { localStorage.setItem(ATHLETE_ID + '_hab_wt', JSON.stringify({ '2026-12-01': { kg: 70, t: 1 } })); localStorage.setItem(ATHLETE_ID + '_height', JSON.stringify([{ at: '2026-12-01', cm: 175, measures: [175], t: 1 }])); });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
  if (opts.fonts) await p.evaluate(() => document.fonts.ready.then(() => 1));
  await H.settle(p);   // the Welcome sheet slides up
  await p.evaluate(HELP);
  return { ctx, p };
}

// The loading screen kept on screen: get_program never answers (the 6 s timeout is far away). Returns the page with the loading screen showing.
async function openLoading(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(H.BASE + '/') || (opts.fonts && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(H.STUB);
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e.message || e)));
  await p.goto(H.BASE + '/robots.txt');   // any page on the origin, to write its localStorage first
  await p.evaluate(([prog, id]) => {
    localStorage.clear();
    localStorage.setItem('__stubcfg', JSON.stringify({ mode: 'online', program: prog, session: { user: { id: 'u' } }, identity: id, stall: { get_program: true } }));
    localStorage.setItem('sb-bvipfipbdcyqnbczjmaq-auth-token', '{}');
    localStorage.setItem('aa_athlete_id', id);
  }, [H.fixture(), H.ID]);
  if (opts.reduce) await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(H.BASE + '/program.html', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#loading', { timeout: 10000 });
  await H.until(p, () => { const m = document.querySelector('#loading .loading-mark'); return !m || (m.complete && m.naturalWidth > 0); }, 3000);   // the mark has loaded
  if (opts.fonts) await p.evaluate(() => document.fonts.ready.then(() => 1));
  await H.settle(p);
  await p.evaluate(HELP);
  return { ctx, p };
}

const sideways = p => p.evaluate(() => Math.max(document.documentElement.scrollWidth - window.innerWidth, (document.getElementById('signin-screen') || { scrollWidth: 0, clientWidth: 0 }).scrollWidth - (document.getElementById('signin-screen') || { scrollWidth: 0, clientWidth: 0 }).clientWidth));
const rect = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, sel);

// A colour pulled from the page's own tokens, in both themes: { paper, row, hair, ink, grey, field, green, mint, clayOnGreen, clayFill, clayBig, ... }
const TOKENS = ['--paper', '--row', '--hair', '--ink', '--grey', '--field', '--green-ink', '--fill', '--mint', '--clay-on-green', '--clay-fill', '--clay-big', '--clay', '--clay-ink', '--on-accent', '--act', '--focus'];
const tokens = p => p.evaluate(names => { const o = {}; names.forEach(n => { o[n] = window.__T.tok(n); }); o['--btn'] = window.__T.btn(); return o; }, TOKENS);
const isClay = c => { const m = String(c).match(/rgba?\((\d+), (\d+), (\d+)/); if (!m) return false; const [r, g, b] = [+m[1], +m[2], +m[3]]; return r > 150 && g < 130 && b < 90 && r - g > 80; };   // any clay shade

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();

  // ── 0. the stylesheet: ONE block, the older rules gone, no yellow and no hard-coded palette in these rules ──
  {
    const i = SRC.indexOf('/* ══ FIRST OPEN, REDESIGN STAGE 8');
    const iEnd = SRC.indexOf('/* ══', i + 10);
    const block = i >= 0 ? SRC.slice(i, iEnd > 0 ? iEnd : SRC.indexOf('</style>', i)) : '';
    t.check('the stylesheet has the FIRST OPEN, REDESIGN STAGE 8 block (loading, sign in, welcome, error)', i > 0 && /\.signin-go \{/.test(block) && /\.wel-sheet \{/.test(block) && /\.error-btn \{/.test(block), block.slice(0, 60));
    const before = SRC.slice(0, i);
    const dead = ['.loading-screen {', '.loading-spinner {', '.loading-text {', '.error-screen {', '.error-icon {', '.error-title {', '.error-msg {', '.error-btn {', '.signin-screen {', '.si-hero {', '.si-sheet {', '.signin-f {', '.signin-go {', '.signin-err {', '.signin-foot {', '.wel {', '.wel-hero {', '.wel-sheet {', '.wel-go {', '.wel-skip {', '.wel-x {']
      .filter(s => before.split('\n').some(l => l.trim().startsWith(s)));
    t.check('the older .loading-*, .error-*, .signin-*, .si-* and .wel* rules are gone from higher up the sheet', dead.length === 0, dead.join(' | '));
    t.check('the new block uses no --yellow', !/--yellow/.test(block), (block.match(/--yellow[a-z-]*/g) || []).join());
    const hex = (block.match(/#[0-9a-fA-F]{3,8}\b/g) || []).filter(h => h !== '#000');
    t.check('the new block hard-codes no hex colour (only a mask\'s #000)', hex.length === 0, hex.join());
    t.check('the new block declares no colour token', !/(^|[;{\s])--[a-z-]+\s*:\s*(#|rgb|radial|linear|var)/.test(block.replace(/\/\*[\s\S]*?\*\//g, '')), '');
    t.check('the new block has no all-caps and nothing under 12 px', !/text-transform:\s*uppercase/.test(block) && !/font(-size)?:[^;]*\b(9|10|11)px/.test(block), '');
    t.check('the Welcome has no hero picture and no ✕ any more (a half sheet)', !/wel-hero|wel-x/.test(block), '');
  }

  // ── 1. Sign in, light, 390 x 844 ──
  {
    const { ctx, p } = await openSignedOut(browser, { fonts: true });
    const tk = await tokens(p);
    const L = await p.evaluate(() => {
      const q = s => document.querySelector(s), cs = e => getComputedStyle(e);
      const title = q('.signin-title'), mantra = q('.si-mantra'), eye = q('.si-eyebrow'), hero = q('.si-hero'), img = q('.si-hero-img'), card = q('.signin-card'), screen = q('#signin-screen');
      const inp = q('#si-user'), pw = q('#si-pass'), lab = q('.signin-f > span'), box = q('.signin-f'), go = q('#si-go'), help = q('.signin-help'), link = q('#si-help-wa'), foot = q('.signin-foot'), ey = q('#si-eye');
      return {
        eyebrow: { text: eye.innerText, caps: cs(eye).textTransform, size: cs(eye).fontSize },
        title: { text: title.innerText.replace(/\s+/g, ' '), em: !!title.querySelector('em'), weight: cs(title).fontWeight, color: cs(title).color, caps: cs(title).textTransform },
        mantra: mantra.innerText,
        hero: { src: img.getAttribute('src'), tag: img.tagName, textInHero: hero.innerText.trim(), mask: (cs(hero).maskImage || cs(hero).webkitMaskImage || '').slice(0, 24) },
        screenBg: cs(screen).backgroundColor, cardBg: cs(card).backgroundColor,
        label: { text: lab.innerText, caps: cs(lab).textTransform, color: cs(lab).color, size: parseFloat(cs(lab).fontSize) },
        box: { radius: cs(box).borderTopLeftRadius, bg: cs(box).backgroundColor, h: box.getBoundingClientRect().height },
        input: { size: cs(inp).fontSize, color: cs(inp).color, h: inp.getBoundingClientRect().height, names: [inp.name, inp.autocomplete, pw.name, pw.autocomplete, pw.type, inp.required, pw.required].join('|') },
        eyeBtn: { w: ey.getBoundingClientRect().width, h: ey.getBoundingClientRect().height, color: cs(ey).color },
        go: { text: go.innerText, bg: cs(go).backgroundImage !== 'none' ? cs(go).backgroundImage : cs(go).backgroundColor, color: cs(go).color, h: go.getBoundingClientRect().height, caps: cs(go).textTransform, radius: cs(go).borderTopLeftRadius },
        help: { color: cs(help).color, linkColor: cs(link).color, href: link.getAttribute('href'), text: help.innerText, linkH: link.getBoundingClientRect().height },
        foot: { text: foot.innerText, caps: cs(foot).textTransform, color: cs(foot).color },
        err: { hidden: q('#si-err').hidden },
        order: [...document.querySelectorAll('.si-sheet > *')].map(e => e.id || e.className || e.tagName).join(' > '),
        under12: [...document.querySelectorAll('#signin-screen *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs(e).fontSize) < 12).map(e => e.className || e.tagName),
      };
    });
    t.check('Sign in: the picture is on top, on its own (no words over it), fading into the page', /assets\/art\/start\/signin-v1\.webp$/.test(L.hero.src) && L.hero.tag === 'IMG' && L.hero.textInHero === '' && /linear-gradient/.test(L.hero.mask), JSON.stringify(L.hero));
    t.check('Sign in: under it "A coach in your pocket." then "A path to your target.", sentence case, one colour, no <em>', L.title.text === 'A coach in your pocket.' && !L.title.em && L.title.caps === 'none' && L.title.color === tk['--ink'] && L.mantra === 'A path to your target.', JSON.stringify([L.title, L.mantra]));
    t.check('Sign in: the small line above reads AA Performance in sentence case', L.eyebrow.text === 'AA Performance' && L.eyebrow.caps === 'none' && parseFloat(L.eyebrow.size) >= 12, JSON.stringify(L.eyebrow));
    t.check('Sign in: the page behind it is the paper', L.screenBg === tk['--paper'] && L.cardBg === tk['--paper'], JSON.stringify([L.screenBg, L.cardBg]));
    t.check('Sign in: the labels read Username and Password in sentence case, grey, 12 px or more', L.label.text === 'Username' && L.label.caps === 'none' && L.label.color === tk['--grey'] && L.label.size >= 12, JSON.stringify(L.label));
    t.check('Sign in: each box is a white pill (--row), at least 48 px, its text 16 px in --ink', L.box.bg === tk['--row'] && parseFloat(L.box.radius) >= 24 && L.box.h >= 48 && L.input.size === '16px' && L.input.color === tk['--ink'] && L.input.h >= 44, JSON.stringify([L.box, L.input]));
    t.check('Sign in: the form keeps its names and autocomplete (a password manager finds them)', L.input.names === 'username|username|password|current-password|password|true|true', L.input.names);
    t.check('Sign in: the eye is a 44 px target, grey', L.eyeBtn.w >= 44 && L.eyeBtn.h >= 44 && L.eyeBtn.color === tk['--grey'], JSON.stringify(L.eyeBtn));
    t.check('Sign in: Sign in is the one black pill (--btn on --on-accent), at least 48 px, sentence case', L.go.text === 'Sign in' && L.go.bg === tk['--act'] && L.go.color === tk['--on-accent'] && L.go.h >= 48 && L.go.caps === 'none' && parseFloat(L.go.radius) >= 24, JSON.stringify(L.go));
    t.check('Sign in: the help line is --grey, its link --ink and a 44 px target, the WhatsApp link unchanged', L.help.color === tk['--grey'] && L.help.linkColor === tk['--ink'] && L.help.linkH >= 44 && /^https:\/\/wa\.me\/\d{8,}\?text=/.test(L.help.href) && /Lost your details\? Message Amir and he'll send new ones\./.test(L.help.text), JSON.stringify(L.help));
    t.check('Sign in: the footer reads amirardekani.com, not in capitals', L.foot.text.toLowerCase() === 'amirardekani.com' && L.foot.caps === 'none' && L.foot.color === tk['--grey'], JSON.stringify(L.foot));
    t.check('Sign in: the order is the words, Username, Password, the error line, Sign in, the help, the footer', L.order === 'si-hero-copy > signin-f > signin-f > si-err > si-go > signin-help > signin-foot', L.order);
    t.check('Sign in: the error line is hidden until it is needed, and nothing is under 12 px', L.err.hidden === true && L.under12.length === 0, JSON.stringify([L.err, L.under12]));

    // focus ring
    await p.focus('#si-user'); await H.until(p, fc => getComputedStyle(document.querySelector('.signin-f')).borderTopColor === fc, 1500, tk['--focus']);   // the edge colour transitions in
    const foc = await p.evaluate(() => { const b = document.querySelector('.signin-f'), s = getComputedStyle(b); return { border: s.borderTopColor, within: b.matches(':focus-within') }; });
    t.check('Sign in: focus gives the box the app\'s focus colour', foc.within && foc.border === tk['--focus'], JSON.stringify([foc, tk['--focus']]));

    // the eye still shows and hides
    await p.fill('#si-pass', 'abc12345');
    await p.click('#si-eye');
    const shown = await p.evaluate(() => [document.getElementById('si-pass').type, document.getElementById('si-eye').getAttribute('aria-pressed'), document.getElementById('si-eye').getAttribute('aria-label')]);
    await p.click('#si-eye');
    const hid = await p.evaluate(() => [document.getElementById('si-pass').type, document.getElementById('si-eye').getAttribute('aria-pressed'), document.getElementById('si-eye').getAttribute('aria-label')]);
    t.check('Sign in: the eye shows then hides the password (aria-pressed and the label follow)', shown[0] === 'text' && shown[1] === 'true' && shown[2] === 'Hide password' && hid[0] === 'password' && hid[1] === 'false' && hid[2] === 'Show password', JSON.stringify([shown, hid]));

    // every control, 44 px
    const small = await p.evaluate(() => [...document.querySelectorAll('#signin-screen button, #signin-screen a')].map(e => { const r = e.getBoundingClientRect(); return { n: e.id || e.className || e.tagName, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }).filter(c => c.w < 43.5 || c.h < 43.5));
    t.check('Sign in: every button and link is at least 44 px either way', small.length === 0, JSON.stringify(small));

    // a wrong password: the sentence under the boxes
    await p.fill('#si-user', 'someone_one'); await p.fill('#si-pass', 'abc12345');
    await p.click('#si-go');
    await p.waitForFunction(() => !document.getElementById('si-err').hidden, null, { timeout: 8000 }).catch(() => {});
    // the pink edge comes in over .signin-f's 0.2 s border transition: read at its first frame the edge is still --hair (failed under parallel load,
    // 2026-12-12), so wait for the boxes' transitions to end
    await H.until(p, () => [...document.querySelectorAll('.signin-f')].every(f => !f.getAnimations().length), 1500);
    const E = await p.evaluate(() => { const e = document.getElementById('si-err'), s = getComputedStyle(e), f = document.querySelector('.signin-f'), b = f.getBoundingClientRect(), pw = document.querySelectorAll('.signin-f')[1].getBoundingClientRect(), g = document.getElementById('si-go').getBoundingClientRect(), r = e.getBoundingClientRect();
      return { hidden: e.hidden, text: e.textContent, color: s.color, size: s.fontSize, btn: document.getElementById('si-go').textContent, sent: (window.__STUB.calls || []).indexOf('auth:signIn') >= 0, bad: document.getElementById('signin-form').classList.contains('is-bad'), edge: getComputedStyle(f).borderTopColor, under: r.top >= pw.bottom - 1 && r.bottom <= g.top + 1 }; });
    t.check('Sign in: a refused sign-in shows the sentence and gives the button back', !E.hidden && E.sent && E.btn === 'Sign in' && E.text === 'That username or password is not right. Check the message Amir sent you.', JSON.stringify(E));
    t.check('Sign in: the sentence sits under the boxes (above the button), in ink at body size, and the boxes are edged pink', E.under && E.color === tk['--ink'] && E.size === '15px' && E.bad && E.edge !== tk['--hair'], JSON.stringify(E));
    const c1 = await p.evaluate(() => ['.signin-f > span', '.signin-help', '#si-help-wa', '.signin-foot', '#si-err', '#si-user'].map(s => [s, window.__T.contrast(document.querySelector(s))]));
    t.check('Sign in (light): text is at least 4.5:1 on its box', c1.every(([, r]) => r && r >= 4.5), JSON.stringify(c1.map(([s, r]) => [s, r && Math.round(r * 100) / 100])));
    t.check('Sign in (light): no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. Sign in, dark ──
  {
    const { ctx, p } = await openSignedOut(browser, { dark: true, h: 844 });
    const tk = await tokens(p);
    t.check('Sign in (dark): the tokens are the dark set', tk['--paper'] === 'rgb(24, 24, 24)' || /^rgb\(\d+, \d+, \d+\)$/.test(tk['--paper']) && tk['--paper'] !== 'rgb(245, 245, 248)', JSON.stringify([tk['--paper']]));
    const D = await p.evaluate(() => { const cs = e => getComputedStyle(document.querySelector(e)); return { card: cs('.signin-card').backgroundColor, box: cs('.signin-f').backgroundColor, label: cs('.signin-f > span').color, help: cs('.signin-help').color, link: cs('#si-help-wa').color, foot: cs('.signin-foot').color, go: cs('#si-go').backgroundColor + ' ' + cs('#si-go').backgroundImage }; });
    t.check('Sign in (dark): the page and the boxes are the dark paper and row; the labels, help and footer --grey, the link --ink', D.card === tk['--paper'] && D.box === tk['--row'] && D.label === tk['--grey'] && D.help === tk['--grey'] && D.foot === tk['--grey'] && D.link === tk['--ink'], JSON.stringify(D));
    await p.fill('#si-user', 'someone_one'); await p.fill('#si-pass', 'abc12345'); await p.click('#si-go');
    await p.waitForFunction(() => !document.getElementById('si-err').hidden, null, { timeout: 8000 }).catch(() => {});
    const c2 = await p.evaluate(() => ['.signin-f > span', '.signin-help', '#si-help-wa', '.signin-foot', '#si-err', '#si-user'].map(s => [s, window.__T.contrast(document.querySelector(s))]));
    t.check('Sign in (dark): text is at least 4.5:1 on its box', c2.every(([, r]) => r && r >= 4.5), JSON.stringify(c2.map(([s, r]) => [s, r && Math.round(r * 100) / 100])));
    t.check('Sign in (dark): no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. Sign in: no sideways scroll, the button on screen, at 320 / 375 / 390 ──
  for (const w of WIDTHS) {
    const h = w === 320 ? 568 : w === 375 ? 667 : 844;
    for (const dark of [false, true]) {
      const { ctx, p } = await openSignedOut(browser, { w, h, dark });
      const s = await sideways(p);
      const go = await rect(p, '#si-go');
      t.check(`Sign in at ${w} x ${h}${dark ? ' dark' : ''}: no sideways scroll`, s <= 0, s);
      t.check(`Sign in at ${w} x ${h}${dark ? ' dark' : ''}: Sign in is on screen without scrolling`, go && go.b <= h, JSON.stringify(go));
      if (!dark) {
        await p.fill('#si-user', 'someone_one'); await p.fill('#si-pass', 'abc12345'); await p.click('#si-go');
        await p.waitForFunction(() => !document.getElementById('si-err').hidden, null, { timeout: 8000 }).catch(() => {});
        t.check(`Sign in at ${w} x ${h}: still no sideways scroll with the sentence shown`, (await sideways(p)) <= 0, await sideways(p));
      }
      await ctx.close();
    }
  }

  // ── 4. Welcome: a half sheet signed by Amir ──
  {
    const { ctx, p } = await openFresh(browser, { fonts: true });
    const tk = await tokens(p);
    t.check('Welcome: it opens for a fresh athlete, once Home is painted', await p.evaluate(() => !!document.querySelector('.wel')));
    const W = await p.evaluate(() => {
      const q = s => document.querySelector(s), cs = e => getComputedStyle(e), r = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, b: b.bottom, r: b.right }; };
      const root = q('.wel'), sheet = q('.wel-sheet'), eye = q('.wel-eyebrow'), title = q('.wel-title'), go = q('.wel-go'), skip = q('.wel-skip'), sign = q('.wel-sheet .wn-sign'), av = q('.wel-av');
      const ps = [...sheet.querySelectorAll('p')].map(e => e.innerText);
      return {
        root: { bg: cs(root).backgroundColor, bottomHalf: r(sheet).y > innerHeight * 0.25 },
        sheet: { bg: cs(sheet).backgroundColor, tl: cs(sheet).borderTopLeftRadius, tr: cs(sheet).borderTopRightRadius, bl: cs(sheet).borderBottomLeftRadius, bottom: r(sheet).b, vh: innerHeight, h: r(sheet).h },
        eyebrow: { text: eye.innerText, caps: cs(eye).textTransform }, title: { text: title.innerText.replace(/\s+/g, ' '), caps: cs(title).textTransform, color: cs(title).color },
        av: { img: av.querySelector('img') && av.querySelector('img').getAttribute('src'), w: r(av).w },
        ps, pColors: [...sheet.querySelectorAll('p')].map(e => cs(e).color),
        sign: sign ? { sig: !!sign.querySelector('svg.wn-sig'), sigLabel: sign.querySelector('svg.wn-sig') && sign.querySelector('svg.wn-sig').getAttribute('aria-label') } : null,
        order: [...sheet.children].map(e => e.className || e.tagName).join(' > '),
        go: { text: go.innerText.trim(), bg: cs(go).backgroundImage !== 'none' ? cs(go).backgroundImage : cs(go).backgroundColor, color: cs(go).color, h: r(go).h, radius: cs(go).borderTopLeftRadius, caps: cs(go).textTransform, bottom: r(go).b },
        skip: { text: skip.innerText, color: cs(skip).color, h: r(skip).h, bg: cs(skip).backgroundColor, bottom: r(skip).b },
        x: !!q('.wel-x'), hero: !!q('.wel-hero'),
      };
    });
    t.check('Welcome: a half sheet over a dim Home: the sheet sits at the foot, rounded on top, square at the bottom, on --row', W.sheet.bg === tk['--row'] && parseFloat(W.sheet.tl) >= 24 && W.sheet.tl === W.sheet.tr && W.sheet.bl === '0px' && W.sheet.bottom >= W.sheet.vh - 1 && W.root.bottomHalf && /rgba/.test(W.root.bg), JSON.stringify(W));
    t.check('Welcome: no cover picture and no ✕ (the dim page and Look around first close it)', !W.x && !W.hero, JSON.stringify([W.x, W.hero]));
    t.check('Welcome: Amir\'s face and signature sign it; the line above the title is You\'re in, not in capitals', /assets\/img\/coach\.jpg$/.test(W.av.img || '') && !!W.sign && W.sign.sig && W.sign.sigLabel === 'Amir' && W.eyebrow.text === 'You\'re in' && W.eyebrow.caps === 'none', JSON.stringify([W.av, W.sign, W.eyebrow]));
    t.check('Welcome: the title reads Welcome, Alex. in sentence case', W.title.text === 'Welcome, Alex.' && W.title.caps === 'none' && W.title.color === tk['--ink'], JSON.stringify(W.title));
    t.check('Welcome: the two lines are unchanged (ink and grey order kept)', W.ps.length === 2 && /^Your plan is ready\. First up is .+\.$/.test(W.ps[0]) && W.ps[1] === 'Any questions, message me on WhatsApp. The button is in the Coach tab.', JSON.stringify(W.ps));
    t.check('Welcome: the order is the face, the line, the title, the two words, the signature, Open Day, Look around first', /wel-av.*wel-eyebrow.*wel-title.*P > .*wn-sign > wel-go( b-main)? > wel-skip$/.test(W.order.replace(/(sheet|grab)[^>]*> /g, '')), W.order);
    t.check('Welcome: Open Day N is the one black pill, sentence case, at least 48 px', /^Open Day \d+$/.test(W.go.text) && W.go.bg === tk['--act'] && W.go.color === tk['--on-accent'] && W.go.h >= 48 && W.go.caps === 'none' && parseFloat(W.go.radius) >= 24, JSON.stringify(W.go));
    t.check('Welcome: Look around first is quiet grey text, at least 44 px tall, no box', W.skip.text === 'Look around first' && W.skip.color === tk['--grey'] && W.skip.h >= 44 && W.skip.bg === 'rgba(0, 0, 0, 0)', JSON.stringify(W.skip));
    t.check('Welcome (390 x 844): both buttons are on screen', W.go.bottom <= W.sheet.vh && W.skip.bottom <= W.sheet.vh, JSON.stringify([W.go.bottom, W.skip.bottom]));
    const ov = await sideways(p);
    t.check('Welcome: no sideways scroll', ov <= 0, ov);
    const small = await p.evaluate(() => [...document.querySelectorAll('.wel button')].map(e => { const r = e.getBoundingClientRect(); return { n: e.className, w: r.width, h: r.height }; }).filter(c => c.w < 43.5 || c.h < 43.5));
    t.check('Welcome: every button is at least 44 px', small.length === 0, JSON.stringify(small));
    t.check('Welcome: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // Welcome, short and narrow: the buttons on screen at 320 x 568 and 375 x 667
  for (const [w, h] of [[320, 568], [375, 667]]) {
    const { ctx, p } = await openFresh(browser, { w, h });
    const r = await p.evaluate(() => { const b = e => document.querySelector(e).getBoundingClientRect(); return { go: b('.wel-go').bottom, skip: b('.wel-skip').bottom, top: b('.wel-sheet').top, vh: innerHeight, side: document.documentElement.scrollWidth - innerWidth }; });
    t.check(`Welcome at ${w} x ${h}: Open Day is on screen`, r.go <= r.vh, JSON.stringify(r));
    t.check(`Welcome at ${w} x ${h}: Look around first is on screen too, and the sheet's top is on screen`, r.skip <= r.vh && r.top >= 0, JSON.stringify(r));
    t.check(`Welcome at ${w} x ${h}: nothing runs sideways`, r.side <= 0, JSON.stringify(r));
    await ctx.close();
  }

  // Welcome: the language first (Amir, 2026-12-12: "add a language pick to the welcome screen"): English · فارسی at the top, the phone's language pressed;
  // a tap saves it on the programme (set_my_lang) and the app opens again in it, with the Welcome again, now in that language
  {
    const { ctx, p } = await openFresh(browser, {});
    const L = await p.evaluate(() => { const g = document.querySelector('.wel-sheet > .wel-lang'); return g ? { first: g === document.querySelector('.wel-sheet').firstElementChild, btns: [...g.querySelectorAll('button')].map(b => ({ l: b.dataset.lang, on: b.getAttribute('aria-pressed'), t: b.textContent, h: Math.round(b.getBoundingClientRect().height) })) } : null; });
    t.check('Welcome: the language pick is the first thing on the sheet: English (pressed) and فارسی, 44 px tall', !!L && L.first && L.btns.length === 2 && L.btns[0].l === 'en' && L.btns[0].on === 'true' && L.btns[1].t === 'فارسی' && L.btns[1].on === 'false' && L.btns.every(b => b.h >= 44), JSON.stringify(L));
    await p.click('.wel-lang button[data-lang="en"]'); await H.settle(p);
    t.check('…a tap on the language already on does nothing (the Welcome stays, nothing saved)', await p.evaluate(() => !!document.querySelector('.wel') && !(window.__STUB.calls || []).some(c => /set_my_lang/.test(c))));
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }), p.click('.wel-lang button[data-lang="fa"]')]);
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await H.until(p, () => !!document.querySelector('.wel'), 5000); await H.settle(p);
    const F = await p.evaluate(() => ({ fa: !!(window.AAI18N && AAI18N.fa), lang: localStorage.getItem('aa_lang'), wel: !!document.querySelector('.wel'), pressed: (document.querySelector('.wel-lang button[aria-pressed="true"]') || {}).dataset, title: (document.querySelector('.wel-title') || {}).textContent, pending: localStorage.getItem('aa_lang_pending'), flag: localStorage.getItem('aa_fresh_signin') }));
    t.check('فارسی: the app opens again in Farsi and the Welcome greets them again, فارسی pressed, the flag spent', F.fa && F.lang === 'fa' && F.wel && F.pressed && F.pressed.lang === 'fa' && !/^Welcome/.test(F.title || '') && F.flag === null, JSON.stringify(F));
    t.check('…the choice reached the programme: setMyLang() writes aa_lang_pending first and takes it off only when set_my_lang answers, so nothing is left waiting', F.pending === null, JSON.stringify(F));
    await p.click('.wel-skip'); await H.until(p, () => !document.querySelector('.wel'), 1000);
    t.check('…and Look around first closes it as before; no page errors', await p.evaluate(() => !document.querySelector('.wel')) && p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // Welcome, then the setup (Amir, 2026-12-12: "it can be 3-4 steps after welcome, what ever skipped can live for a week in the app to do"): with something to set
  // up the Welcome's button is Next; each step is a screen of the same sheet with Skip; the weight and height save on today's date; the last screen has Open Day N
  {
    const { ctx, p } = await openFresh(browser, { setup: true });
    const steps = await p.evaluate(() => setupSteps());
    const W0 = await p.evaluate(() => ({ go: document.querySelector('.wel-go').textContent.trim(), next: document.querySelector('.wel-go').classList.contains('wel-next'), skip: document.querySelector('.wel-skip').textContent.trim() }));
    t.check('Welcome with something to set up: its black button is Next, Look around first under it', W0.go === 'Next' && W0.next && W0.skip === 'Look around first' && steps[0] === 'body', JSON.stringify([W0, steps]));
    await p.click('.wel-go'); await H.settle(p);
    const S1 = await p.evaluate(() => ({ eb: document.querySelector('.wel-eyebrow').textContent, t: document.querySelector('.wel-title').textContent, kg: !!document.getElementById('bd-kg'), go: document.querySelector('.wel-go').textContent.trim(), skip: document.querySelector('.wel-later').textContent.trim(), note: (document.querySelector('.wel-note') || {}).textContent }));
    t.check('step 1: "Step 1 of N", Your weight and height, the two boxes, Save, Skip, who sees them', /^Step 1 of \d+$/.test(S1.eb) && S1.t === 'Your weight and height' && S1.kg && S1.go === 'Save' && S1.skip === 'Skip' && /Only you and Amir/.test(S1.note || ''), JSON.stringify(S1));
    await p.evaluate(() => { const k = document.getElementById('bd-kg'), c = document.getElementById('bd-cm'); k.value = '700'; document.querySelector('.wel-go').click(); });
    t.check('…a weight that cannot be right says so and stays on the step', await p.evaluate(() => /Check the numbers/.test(document.getElementById('bd-err').textContent) && document.querySelector('.wel-title').textContent === 'Your weight and height'));
    await p.evaluate(() => { document.getElementById('bd-kg').value = '75.5'; document.getElementById('bd-cm').value = '178'; document.querySelector('.wel-go').click(); }); await H.settle(p);
    const saved = await p.evaluate(() => { const w = JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_wt') || '{}'), h = JSON.parse(localStorage.getItem(ATHLETE_ID + '_height') || '[]'), d = ymdLocal(new Date()); return { kg: w[d] && w[d].kg, cm: h.length && h[0].cm, at: h.length && h[0].at === d, title: document.querySelector('.wel-title').textContent }; });
    t.check('Save: 75.5 kg and 178 cm on today\'s date, and the next screen comes', saved.kg === 75.5 && saved.cm === 178 && saved.at && saved.title !== 'Your weight and height', JSON.stringify(saved));
    let guard = 0;
    while (guard++ < 6 && await p.evaluate(() => !!document.querySelector('.wel-later'))) { await p.click('.wel-later'); await H.settle(p); }
    const E = await p.evaluate(() => ({ eb: document.querySelector('.wel-eyebrow').textContent, t: document.querySelector('.wel-title').textContent, ps: [...document.querySelectorAll('.wel-sheet p')].map(x => x.textContent), go: document.querySelector('.wel-go').textContent.trim(), skip: document.querySelector('.wel-skip').textContent.trim() }));
    t.check('the last screen: All set, You\'re ready., Open Day N and Look around first', E.eb === 'All set' && E.t === 'You’re ready.' && /^Open Day \d+$/.test(E.go) && E.skip === 'Look around first', JSON.stringify(E));
    await p.evaluate(() => { const orig = window.openDayView; window.__opened = []; window.openDayView = function (id) { window.__opened.push(String(id)); return orig.apply(this, arguments); }; });
    await p.click('.wel-go'); await H.until(p, () => !document.getElementById('day-view').hidden, 3000);
    t.check('…Open Day closes it and opens the day; no page errors', await p.evaluate(() => !document.querySelector('.wel') && window.__opened.length === 1) && p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await openFresh(browser, { setup: true });
    await p.click('.wel-go'); await H.settle(p);
    let guard = 0;
    while (guard++ < 6 && await p.evaluate(() => !!document.querySelector('.wel-later'))) { await p.click('.wel-later'); await H.settle(p); }
    const E = await p.evaluate(() => ({ t: document.querySelector('.wel-title').textContent, ps: [...document.querySelectorAll('.wel-sheet p')].map(x => x.textContent), left: setupSteps(), wanted: firstServeWanted() }));
    t.check('everything skipped: none comes back; the last screen says where they wait (Getting started for a new athlete, else any time in the app: this fixture is in its second cycle)', E.t === 'You’re ready.' && E.left.indexOf('body') >= 0 && (E.wanted ? E.ps.some(x => /waits on Home, under Getting started, for a week/.test(x)) : E.ps.some(x => /any time in the app/.test(x))), JSON.stringify(E));
    await p.click('.wel-skip'); await H.until(p, () => !document.querySelector('.wel'), 1000);
    t.check('…Look around first closes it', await p.evaluate(() => !document.querySelector('.wel')));
    await ctx.close();
  }

  // Welcome: the ways out, and the phone's Back
  {
    const { ctx, p } = await openFresh(browser, {});
    await p.evaluate(() => { const orig = window.openDayView; window.__opened = []; window.openDayView = function (id) { window.__opened.push(String(id)); return orig.apply(this, arguments); }; });
    await p.click('.wel-go'); await H.until(p, () => !document.getElementById('day-view').hidden && document.querySelectorAll('#day-view .checklist-item').length > 0, 3000);
    const od = await p.evaluate(() => ({ wel: !!document.querySelector('.wel'), dayView: !document.getElementById('day-view').hidden, cards: document.querySelectorAll('#day-view .checklist-item').length, opened: window.__opened, first: String(suggestedDayId() || DATA.workouts.days[0].id) }));
    t.check('Welcome: Open Day closes it and opens the Next up day (the first day when none is suggested)', !od.wel && od.dayView && od.cards > 0 && od.opened.length === 1 && od.opened[0] === od.first, JSON.stringify(od));
    t.check('Welcome: no page errors after Open Day', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await openFresh(browser, {});
    await p.click('.wel-skip'); await H.until(p, () => !document.querySelector('.wel'), 1000);
    t.check('Welcome: Look around first closes it and stays on Home', await p.evaluate(() => !document.querySelector('.wel') && document.querySelector('.screen.active').id === 'screen-home'));
    await p.evaluate(() => { localStorage.setItem('aa_fresh_signin', '1'); });
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await H.settle(p);
    t.check('Welcome: it never shows twice (a second sign-in on this phone)', await p.evaluate(() => !document.querySelector('.wel')));
    t.check('Welcome: the flag is spent whether it showed or not', await p.evaluate(() => localStorage.getItem('aa_fresh_signin') === null));
    await ctx.close();
  }
  {
    // a tap on the dim page above the sheet closes it; a tap on the sheet does not
    const { ctx, p } = await openFresh(browser, {});
    await p.click('.wel-sheet .wel-title');   // the click handler is synchronous: an open sheet now is an open sheet
    t.check('Welcome: a tap on the sheet itself leaves it open', await p.evaluate(() => !!document.querySelector('.wel')));
    await p.mouse.click(200, 30); await H.until(p, () => !document.querySelector('.wel'), 1000);
    t.check('Welcome: a tap on the dim page above it closes it', await p.evaluate(() => !document.querySelector('.wel')));
    await ctx.close();
  }
  {
    const { ctx, p } = await openFresh(browser, {});
    await p.goBack().catch(() => {}); await H.until(p, () => !document.querySelector('.wel'), 2000);
    const after = await p.evaluate(() => ({ wel: !!document.querySelector('.wel'), path: location.pathname }));
    t.check('Welcome: the phone\'s Back closes it and stays on the app', !after.wel && /program\.html$/.test(after.path), JSON.stringify(after));
    await ctx.close();
  }
  {
    const { ctx, p } = await H.openProgram(browser, { fresh: true, query: '?client=demo', stub: { demo: H.fixture() } });
    await p.evaluate(() => { localStorage.setItem('aa_fresh_signin', '1'); });
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await H.settle(p);
    t.check('Welcome: never in the demo', await p.evaluate(() => window.IS_DEMO === true && !document.querySelector('.wel')));
    await ctx.close();
  }

  // A wide window: the Welcome sits in the app's 520 px column; Sign in's card keeps its 460 px
  {
    const { ctx, p } = await openFresh(browser, { w: 1100, h: 800 });
    const r = await p.evaluate(() => { const b = document.querySelector('.wel').getBoundingClientRect(); return { x: b.x, w: b.width, iw: innerWidth }; });
    t.check('Welcome in a wide window: it sits in the 520 px column, centred', Math.abs(r.w - 520) <= 1 && Math.abs(r.x - (r.iw - 520) / 2) <= 1, JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await openSignedOut(browser, { w: 1100, h: 800 });
    const r = await p.evaluate(() => { const b = document.querySelector('.signin-card').getBoundingClientRect(); return { x: b.x, w: b.width, iw: innerWidth, side: document.documentElement.scrollWidth - innerWidth }; });
    t.check('Sign in in a wide window: the card keeps its 460 px column, centred, nothing sideways', Math.abs(r.w - 460) <= 1 && Math.abs(r.x - (r.iw - 460) / 2) <= 1 && r.side <= 0, JSON.stringify(r));
    await ctx.close();
  }

  // ── 5. Loading ──
  {
    const { ctx, p } = await openLoading(browser, { fonts: true });
    const tk = await tokens(p);
    const Lo = await p.evaluate(() => {
      const q = s => document.querySelector(s), cs = e => getComputedStyle(e), r = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, b: b.bottom }; };
      const root = q('#loading'), mark = q('#loading .loading-mark'), ring = q('#loading .loading-spinner'), label = q('#loading .loading-text');
      return {
        visible: !root.classList.contains('hidden'), bg: cs(root).backgroundColor, pos: cs(root).position, align: [cs(root).alignItems, cs(root).justifyContent, cs(root).flexDirection],
        mark: mark ? { src: mark.getAttribute('src'), w: r(mark).w, radius: cs(mark).borderRadius, loaded: mark.complete && mark.naturalWidth > 0, b: r(mark).b } : null,
        ring: { w: ring.offsetWidth, ringColor: cs(ring).borderLeftColor, arc: cs(ring).borderTopColor, radius: cs(ring).borderTopLeftRadius, anim: cs(ring).animationName, dur: cs(ring).animationDuration, y: r(ring).y, b: r(ring).b },
        label: { text: label.innerText, raw: label.textContent, caps: cs(label).textTransform, color: cs(label).color, y: r(label).y, size: parseFloat(cs(label).fontSize) },
        centre: [r(mark).x + r(mark).w / 2, ring.getBoundingClientRect().x + ring.getBoundingClientRect().width / 2, r(label).x + r(label).w / 2, innerWidth / 2],
      };
    });
    t.check('Loading: the paper, covering the screen, everything centred', Lo.visible && Lo.bg === tk['--paper'] && Lo.pos === 'fixed' && Lo.align[0] === 'center' && Lo.align[1] === 'center' && Lo.align[2] === 'column', JSON.stringify([Lo.visible, Lo.bg, Lo.pos, Lo.align]));
    t.check('Loading: Amir\'s mark (icon-192.png), a round mark, and it loaded', !!Lo.mark && /assets\/img\/icon-192\.png$/.test(Lo.mark.src) && Lo.mark.radius === '50%' && Lo.mark.loaded, JSON.stringify(Lo.mark));
    t.check('Loading: under the mark a small ring: a --hair ring and an --ink arc, round', Lo.ring.radius === '50%' && Lo.ring.ringColor === tk['--hair'] && Lo.ring.arc === tk['--ink'] && !!Lo.mark && Lo.ring.y >= Lo.mark.b, JSON.stringify(Lo.ring));
    t.check('Loading: the ring turns (spin, 0.8 s)', Lo.ring.anim === 'spin' && Lo.ring.dur === '0.8s', JSON.stringify([Lo.ring.anim, Lo.ring.dur]));
    t.check('Loading: under the ring a grey line reads "Loading your plan" in sentence case', Lo.label.raw === 'Loading your plan' && Lo.label.text === 'Loading your plan' && Lo.label.caps === 'none' && Lo.label.color === tk['--grey'] && Lo.label.y >= Lo.ring.b && Lo.label.size >= 12, JSON.stringify(Lo.label));
    t.check('Loading: the mark, the ring and the line share one centre line', Lo.centre.every(c => Math.abs(c - Lo.centre[3]) <= 1), JSON.stringify(Lo.centre));
    await p.evaluate(() => document.getElementById('loading').classList.add('hidden'));
    await H.until(p, () => getComputedStyle(document.getElementById('loading')).opacity === '0', 1500);   // the 0.4 s fade
    const gone = await p.evaluate(() => { const s = getComputedStyle(document.getElementById('loading')); return { op: s.opacity, pe: s.pointerEvents, tr: s.transitionDuration, prop: s.transitionProperty }; });
    t.check('Loading: .hidden fades it out in 0.4 s and lets taps through', gone.op === '0' && gone.pe === 'none' && gone.tr === '0.4s' && gone.prop === 'opacity', JSON.stringify(gone));
    t.check('Loading: no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await openLoading(browser, { reduce: true });
    const m = await p.evaluate(() => ({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, dur: getComputedStyle(document.querySelector('#loading .loading-spinner')).animationDuration, name: getComputedStyle(document.querySelector('#loading .loading-spinner')).animationName, state: getComputedStyle(document.querySelector('#loading .loading-spinner')).animationPlayState }));
    t.check('Loading, reduced motion: the ring turns slowly (3 s), it does not stop', m.reduce && m.dur === '3s' && m.name === 'spin' && m.state === 'running', JSON.stringify(m));
    await ctx.close();
  }
  {
    const { ctx, p } = await openLoading(browser, { w: 320, h: 568 });
    const r = await p.evaluate(() => { const b = e => document.querySelector(e).getBoundingClientRect(); return { top: b('#loading .loading-mark').top, bottom: b('#loading .loading-text').bottom, vh: innerHeight, side: document.documentElement.scrollWidth - innerWidth }; });
    t.check('Loading at 320 x 568: all three pieces on screen, nothing sideways', r.top >= 0 && r.bottom <= r.vh && r.side <= 0, JSON.stringify(r));
    await ctx.close();
  }

  // ── 6. Error: all one shape. A refused sign-in (Plan not available, two actions) and no signal with no saved plan (No connection, one) ──
  const ERR = `(() => {
    const q = s => document.querySelector(s), cs = e => getComputedStyle(e), r = e => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, b: b.bottom, x: b.x }; };
    const root = q('#error-screen'), icon = q('#error-icon'), svg = icon.querySelector('svg'), title = q('#error-title'), msg = q('#error-msg'), acts = q('#error-actions');
    const btns = [...acts.querySelectorAll('.error-btn')].map(b => ({ tag: b.tagName, text: b.innerText, cls: b.className, bg: cs(b).backgroundImage !== 'none' ? cs(b).backgroundImage : cs(b).backgroundColor, color: cs(b).color, h: r(b).h, w: r(b).w, radius: cs(b).borderTopLeftRadius, caps: cs(b).textTransform, href: b.getAttribute('href'), onclick: b.getAttribute('onclick') }));
    return { visible: root.classList.contains('visible'), bg: cs(root).backgroundColor, display: cs(root).display, pos: cs(root).position,
      icon: { bg: cs(icon).backgroundColor, w: r(icon).w, radius: cs(icon).borderRadius, kind: svg.innerHTML.indexOf('M1 1l22 22') >= 0 ? 'offline' : svg.innerHTML.indexOf('rect') >= 0 ? 'locked' : '?' },
      title: { text: title.textContent, caps: cs(title).textTransform, color: cs(title).color, size: cs(title).fontSize, align: cs(title).textAlign },
      msg: { text: msg.textContent, color: cs(msg).color, size: cs(msg).fontSize, align: cs(msg).textAlign, max: cs(msg).maxWidth, w: r(msg).w },
      btns, side: document.documentElement.scrollWidth - innerWidth, hiddenLoading: q('#loading').classList.contains('hidden') };
  })()`;

  {
    const { ctx, p } = await H.openProgram(browser, { stub: { mode: 'refuse' }, fonts: true });
    await p.evaluate(HELP);
    const tk = await tokens(p);
    const E = await p.evaluate(ERR);
    t.check('Error (refused): the screen shows over a hidden loading screen, on the paper', E.visible && E.hiddenLoading && E.bg === tk['--paper'] && E.display === 'flex' && E.pos === 'fixed', JSON.stringify([E.visible, E.bg, E.display]));
    t.check('Error (refused): the title is "Plan not available", sentence case, in --ink, centred', E.title.text === 'Plan not available' && E.title.caps === 'none' && E.title.color === tk['--ink'] && E.title.align === 'center' && E.title.size === '28px', JSON.stringify(E.title));
    t.check('Error (refused): one grey line, the same words, centred, at most 340 px', E.msg.text === 'This sign-in or link isn\'t accepted any more. Sign in again, or message Amir on WhatsApp if it keeps happening.' && E.msg.color === tk['--grey'] && E.msg.size === '15px' && E.msg.align === 'center' && E.msg.max === '340px' && E.msg.w <= 340, JSON.stringify(E.msg));
    t.check('Error (refused): the object is the lock in a white round (--row), 84 px', E.icon.kind === 'locked' && E.icon.bg === tk['--row'] && E.icon.w === 84 && E.icon.radius === '50%', JSON.stringify(E.icon));
    const [a, b] = E.btns;
    t.check('Error (refused): two actions, Sign in again then Message Amir on WhatsApp', E.btns.length === 2 && a.text === 'Sign in again' && b.text === 'Message Amir on WhatsApp' && a.tag === 'BUTTON' && b.tag === 'A', JSON.stringify(E.btns.map(x => [x.tag, x.text])));
    t.check('Error (refused): Sign in again is the one black pill, at least 48 px, sentence case', a.bg === tk['--act'] && a.color === tk['--on-accent'] && a.h >= 48 && parseFloat(a.radius) >= 24 && a.caps === 'none', JSON.stringify(a));
    t.check('Error (refused): the WhatsApp action is quiet text: no fill, grey, at least 44 px', b.bg === 'rgba(0, 0, 0, 0)' && b.color === tk['--grey'] && b.h >= 44, JSON.stringify(b));
    t.check('Error (refused): the WhatsApp link is the same (the number and the message)', b.href === 'https://wa.me/447435363461?text=' + encodeURIComponent("Hi Amir, the app won't open my plan. "), b.href);
    t.check('Error (refused): both actions are the same width and nothing runs sideways', Math.abs(a.w - b.w) <= 1 && E.side <= 0, JSON.stringify([a.w, b.w, E.side]));
    await p.evaluate(() => { window.__out = 0; window.signOutAthlete = function () { window.__out++; }; });
    await p.click('#error-actions button.error-btn');
    t.check('Error (refused): Sign in again calls signOutAthlete()', (await p.evaluate(() => window.__out)) === 1 && a.onclick === 'signOutAthlete()', a.onclick);
    t.check('Error (refused): no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await H.openProgram(browser, { stub: { mode: 'offline' }, fonts: true });
    await p.evaluate(HELP);
    const tk = await tokens(p);
    const E = await p.evaluate(ERR);
    t.check('Error (no signal): "No connection" on the paper with the offline object in a white round', E.visible && E.title.text === 'No connection' && E.bg === tk['--paper'] && E.icon.kind === 'offline' && E.icon.bg === tk['--row'], JSON.stringify([E.title.text, E.icon]));
    t.check('Error (no signal): the same words, in --grey', E.msg.text === 'The app couldn\'t reach the server, and this phone hasn\'t saved your plan yet. Try again when you have signal. Once it has opened with a connection, it opens without one too.' && E.msg.color === tk['--grey'] && E.msg.size === '15px', JSON.stringify(E.msg));
    t.check('Error (no signal): one action, Try again, the black pill, reloads', E.btns.length === 1 && E.btns[0].text === 'Try again' && E.btns[0].onclick === 'location.reload()' && E.btns[0].bg === tk['--act'] && E.btns[0].color === tk['--on-accent'] && E.btns[0].h >= 48, JSON.stringify(E.btns));
    t.check('Error (no signal): no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  for (const w of WIDTHS) {
    const h = w === 320 ? 568 : w === 375 ? 667 : 844;
    const { ctx, p } = await H.openProgram(browser, { stub: { mode: 'refuse' }, w, h });
    const E = await p.evaluate(ERR);
    t.check(`Error at ${w} x ${h}: both actions on screen, nothing sideways`, E.btns.every(b => b.w > 0) && E.btns.length === 2 && E.side <= 0 && (await p.evaluate(() => document.querySelector('#error-actions').getBoundingClientRect().bottom)) <= h, JSON.stringify([E.side, h]));
    await ctx.close();
  }
  {
    const { ctx, p } = await H.openProgram(browser, { stub: { mode: 'refuse' }, dark: true });
    await p.evaluate(HELP);
    await p.evaluate(() => document.body.setAttribute('data-dark', ''));
    const tk = await tokens(p);
    const E = await p.evaluate(ERR);
    const c = await p.evaluate(() => ['#error-title', '#error-msg', '#error-actions .ghost'].map(s => [s, window.__T.contrast(document.querySelector(s))]));
    t.check('Error (dark): the dark paper, ink title, grey line, the ghost in grey', E.bg === tk['--paper'] && E.title.color === tk['--ink'] && E.msg.color === tk['--grey'] && E.btns[1].color === tk['--grey'], JSON.stringify([E.bg, E.title.color, E.btns[1].color]));
    t.check('Error (dark): title, message and the ghost are at least 4.5:1', c.every(([, r]) => r && r >= 4.5), JSON.stringify(c));
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
