// The language rides in the link (2026-12-03, Amir: "when someone opens any of the link to my program, either workouts or blogs or demo,
// the standard is english and they may not be able to find the change language button").
//   1. ?lang=fa or ?lang=en is the language of that visit: it beats a stored choice and the guess, is never saved as the phone's choice,
//      and leaves the address bar.
//   2. With no link, no choice and no saved plan, the DEMO (and so a shared workout or article link) opens in Farsi on a Farsi phone or an Iran
//      time zone; never saved; a phone with a saved plan, and a signed-in athlete, are untouched.
//   3. The yellow demo bar carries a pill for the OTHER language; a tap saves it and reloads, and a tap beats the link's language.
// Serve the repo first (python3 -m http.server 8765 --bind 127.0.0.1), then:   node scripts/headless/lang-link.js [--out <dir>]
'use strict';
const H = require('./lib');
const t = H.checker();
const out = H.outDir();

const WORKOUT = '?workout=shoulder-endurance';
const phone = langs => "try { Object.defineProperty(navigator, 'languages', { get: () => " + JSON.stringify(langs) + " }); Object.defineProperty(navigator, 'language', { get: () => " + JSON.stringify(langs[0]) + " }); } catch (e) {}";
const FA_PHONE = phone(['fa-IR', 'fa']), EN_PHONE = phone(['en-GB', 'en']);

// What a visitor sees, read in the page.
const state = p => p.evaluate(() => {
  const b = document.getElementById('demo-banner'), l = document.getElementById('demo-lang');
  const r = e => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: Math.round(x.left), r: Math.round(x.right), t: Math.round(x.top), b: Math.round(x.bottom) }; };
  // The tap area of a control is the invisible ::before box round it (its insets are negative): the drawn box grown by them.
  const tap = e => { if (!e) return null; const x = e.getBoundingClientRect(), c = getComputedStyle(e, '::before'), n = v => parseFloat(v) || 0;
    return { l: x.left + n(c.left), r: x.right - n(c.right), t: x.top + n(c.top), b: x.bottom - n(c.bottom) }; };
  const cta = b && b.querySelector('.demo-banner-cta'), exit = b && b.querySelector('.demo-banner-exit');
  return {
    over: document.documentElement.scrollWidth > innerWidth,
    pillTap: tap(l), applyTap: tap(cta), exitTap: tap(exit),
    fa: !!AAI18N.fa, dir: document.documentElement.dir, htmlLang: document.documentElement.lang,
    banner: !!b && !b.hidden, bannerH: b ? Math.round(b.getBoundingClientRect().height) : 0,
    pill: l ? l.textContent : null, pillLang: l ? l.lang : null, pillBox: r(l), applyBox: r(b && b.querySelector('.demo-banner-cta')), exitBox: r(b && b.querySelector('.demo-banner-exit')),
    search: location.search, ls: localStorage.getItem('aa_lang'), link: sessionStorage.getItem('aa_lang_link'),
  };
});
const open = async (browser, query, o = {}) => {
  const P = H.fixture();
  return H.openProgram(browser, Object.assign({ w: 390, h: 844, prog: P, query, tz: 'Europe/London', stub: { demo: P, library: H.library() } }, o));
};
const reload = async p => {
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#demo-lang')]);
  await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
  await p.waitForTimeout(300);
};

(async () => {
  const browser = await H.launch();

  // 1. A plain shared workout link on an English phone in London: English, with the pill offering Farsi.
  {
    const { ctx, p } = await open(browser, WORKOUT, { init: EN_PHONE });
    const s = await state(p);
    t.check('plain link, English phone: English, left to right', !s.fa && s.dir !== 'rtl' && s.htmlLang === 'en', JSON.stringify(s));
    t.check('plain link: the demo bar shows, and its pill says فارسی in Farsi', s.banner && s.pill === 'فارسی' && s.pillLang === 'fa', JSON.stringify(s));
    t.check('plain link: the workout link is still in the address', s.search === WORKOUT, s.search);
    await p.screenshot({ path: out + '/1-english-workout-390.png' });
    t.check('no page errors (plain link)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // 2. &lang=fa: Farsi, right to left, the pill offers English, the link's language is not saved and has left the address.
  {
    const { ctx, p } = await open(browser, WORKOUT + '&lang=fa', { init: EN_PHONE });
    const s = await state(p);
    t.check('&lang=fa: Farsi, right to left', s.fa && s.dir === 'rtl' && s.htmlLang === 'fa', JSON.stringify(s));
    t.check('&lang=fa: the pill offers English, in English', s.banner && s.pill === 'English' && s.pillLang === 'en', JSON.stringify(s));
    t.check('&lang=fa: lang= left the address, workout= stayed', s.search === WORKOUT, s.search);
    t.check('&lang=fa: not saved as the phone\'s choice (aa_lang), kept for the tab (aa_lang_link)', s.ls === null && s.link === 'fa', JSON.stringify({ ls: s.ls, link: s.link }));
    await p.screenshot({ path: out + '/2-farsi-workout-390.png' });
    // A reload keeps the visit's language, though the address no longer says it.
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    const s2 = await state(p);
    t.check('&lang=fa: a reload of the cleaned address stays Farsi', s2.fa, JSON.stringify(s2));
    // The pill beats the link: English now, saved, and the link's language is gone.
    await reload(p);
    const s3 = await state(p);
    t.check('the pill beats the link: English, saved as the choice, link language cleared', !s3.fa && s3.ls === 'en' && s3.link === null && s3.pill === 'فارسی', JSON.stringify(s3));
    t.check('no page errors (&lang=fa)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // 3. The link beats the guess: an English link on a Farsi phone in Iran stays English.
  {
    const { ctx, p } = await open(browser, WORKOUT + '&lang=en', { init: FA_PHONE, tz: 'Asia/Tehran' });
    const s = await state(p);
    t.check('&lang=en on a Farsi phone in Iran: English', !s.fa && s.ls === null, JSON.stringify(s));
    await ctx.close();
  }

  // 4. The guess (no link, no choice, no saved plan): the Iran time zone, a Farsi first language, and neither.
  {
    const a = await open(browser, WORKOUT, { init: EN_PHONE, tz: 'Asia/Tehran' });
    const sa = await state(a.p);
    t.check('guess: English phone in the Iran time zone opens in Farsi, not saved', sa.fa && sa.ls === null && sa.pill === 'English', JSON.stringify(sa));
    await a.ctx.close();
    const b = await open(browser, '?client=demo', { init: FA_PHONE, tz: 'Europe/London' });
    const sb = await state(b.p);
    t.check('guess: a Farsi first language opens the demo in Farsi, not saved', sb.fa && sb.ls === null, JSON.stringify(sb));
    await b.ctx.close();
    const c = await open(browser, '?client=demo', { init: phone(['en-US', 'fa']), tz: 'Europe/London' });
    const sc = await state(c.p);
    t.check('guess: English first, Farsi second, outside Iran: English', !sc.fa, JSON.stringify(sc));
    await c.ctx.close();
  }

  // 5. A stored choice beats the guess, and a saved plan keeps the athlete's own language.
  {
    const a = await open(browser, WORKOUT, { init: "try{localStorage.setItem('aa_lang','en')}catch(e){}", tz: 'Asia/Tehran' });
    t.check('a stored English choice beats the Iran guess', !(await state(a.p)).fa);
    await a.ctx.close();
    const plan = JSON.stringify({ id: 'x', at: new Date().toISOString(), data: { athlete: { lang: 'en' } } });
    const b = await open(browser, WORKOUT, { init: "try{localStorage.setItem('plancache'," + JSON.stringify(plan) + ")}catch(e){}", tz: 'Asia/Tehran' });
    t.check('a saved English plan beats the Iran guess', !(await state(b.p)).fa);
    await b.ctx.close();
  }

  // 6. A signed-in athlete (not the demo) in the Iran time zone is untouched: English, no bar, no pill showing.
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, tz: 'Asia/Tehran' });
    const s = await state(p);
    t.check('signed-in athlete in the Iran time zone: English, no demo bar', !s.fa && !s.banner, JSON.stringify(s));
    t.check('no page errors (athlete)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // 7. The bar keeps its height: with the pill it is no taller than the 44 px the page's fixed tops under it are measured from, on every phone width
  //    in both languages; the pill sits inside it, clear of Apply and Exit AND of their tap areas, and its own tap area is 44 px; nothing runs off the side.
  for (const w of [320, 340, 360, 375, 390, 412]) {
    for (const [q, tag] of [[WORKOUT, 'en'], [WORKOUT + '&lang=fa', 'fa']]) {
      const name = tag + '-' + w;
      const { ctx, p } = await open(browser, q, { w, h: 740, init: EN_PHONE });
      const s = await state(p);
      const apart = (x, y) => x.r <= y.l || y.r <= x.l;
      t.check(name + ': the bar is no taller than 44 px (' + s.bannerH + ' px)', s.bannerH <= 44, String(s.bannerH));
      t.check(name + ': the pill is inside the bar and clear of Apply and Exit', !!s.pillBox && s.pillBox.l >= 0 && s.pillBox.r <= w && s.pillBox.t >= 0 && s.pillBox.b <= s.bannerH && apart(s.pillBox, s.applyBox) && apart(s.pillBox, s.exitBox), JSON.stringify(s));
      t.check(name + ': the pill\'s tap area is 44 px tall and meets neither Apply\'s nor Exit\'s', !!s.pillTap && s.pillTap.b - s.pillTap.t >= 44 && apart(s.pillTap, s.applyTap) && apart(s.pillTap, s.exitTap) && apart(s.applyTap, s.exitTap), JSON.stringify({ pill: s.pillTap, apply: s.applyTap, exit: s.exitTap }));
      t.check(name + ': nothing runs off the side of the page', !s.over, String(s.over));
      if (w === 390 || w === 360 || w === 320) await p.screenshot({ path: out + '/7-' + name + '.png', clip: { x: 0, y: 0, width: w, height: 260 } });
      await ctx.close();
    }
  }

  // 8. On a wide screen the pill costs the bar nothing: the same height with it as without.
  {
    const { ctx, p } = await open(browser, WORKOUT, { w: 1024, h: 768, init: EN_PHONE });
    const h = await p.evaluate(() => { const b = document.getElementById('demo-banner'), l = document.getElementById('demo-lang'), a = Math.round(b.getBoundingClientRect().height); l.style.display = 'none'; return { withPill: a, without: Math.round(b.getBoundingClientRect().height) }; });
    t.check('1024 px: the pill adds nothing to the bar\'s height', h.withPill === h.without, JSON.stringify(h));
    await ctx.close();
  }

  await browser.close();
  console.log('screenshots in ' + out);
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
