// The Farsi bar on the English article pages, and the language the pages' links into the app carry (2026-12-03, Amir: "when someone opens
// any of the link to my program, either workouts or blogs or demo, the standard is english and they may not be able to find the change language button").
//   - An English page that has a Farsi twin shows a bar at the foot of the screen, in Farsi, ONLY on a phone whose first language is Farsi or whose time
//     zone is Asia/Tehran; it links to the twin, never redirects, and ✕ closes it for good (localStorage aa_fa_bar).
//   - Every link from a page into the app carries the page's language: &lang=en on an English page, &lang=fa on a Farsi one.
// Serve the repo first (python3 -m http.server 8765 --bind 127.0.0.1), then:   node scripts/headless/fa-bar.js [--out <dir>]
'use strict';
const H = require('./lib');
const t = H.checker();
const out = H.outDir();

const phone = langs => "try { Object.defineProperty(navigator, 'languages', { get: () => " + JSON.stringify(langs) + " }); Object.defineProperty(navigator, 'language', { get: () => " + JSON.stringify(langs[0]) + " }); } catch (e) {}";
const FA_PHONE = phone(['fa-IR', 'fa']), EN_PHONE = phone(['en-GB', 'en']);

// A static page, the way a visitor gets it: only the local server answers (Plausible and Google Fonts fail fast, as they would with no signal).
async function visit(browser, url, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 800 }, isMobile: true, serviceWorkers: 'block', timezoneId: o.tz || 'Europe/London' });
  await ctx.route('**/*', r => r.request().url().startsWith(H.BASE + '/') ? r.continue() : r.abort());
  await ctx.addInitScript({ content: o.init || EN_PHONE });
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e.message || e)));
  await p.goto(H.BASE + url, { waitUntil: 'load' });
  await p.waitForTimeout(250);
  return { ctx, p };
}

// What the bar looks like to the visitor, read in the page.
const bar = p => p.evaluate(() => {
  const b = document.getElementById('fabar');
  if (!b) return { exists: false, over: document.documentElement.scrollWidth > innerWidth };
  const go = b.querySelector('.fabar-go'), x = b.querySelector('.fabar-x'), r = e => { const q = e.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height) }; };
  const foot = document.querySelector('.foot');
  return {
    exists: true, shown: !b.hidden && getComputedStyle(b).display !== 'none', padded: document.body.classList.contains('has-fabar'),
    text: go.querySelector('span').textContent, goLabel: go.querySelector('b').textContent, href: go.getAttribute('href'), closeLabel: x.getAttribute('aria-label'),
    box: b.hidden ? null : r(b), go: b.hidden ? null : r(go), x: b.hidden ? null : r(x), vh: innerHeight,
    over: document.documentElement.scrollWidth > innerWidth, stored: (() => { try { return localStorage.getItem('aa_fa_bar'); } catch (e) { return 'ERR'; } })(),
    footBottom: foot ? Math.round(foot.getBoundingClientRect().bottom + scrollY) : null, docH: document.documentElement.scrollHeight,
    font: getComputedStyle(b).fontFamily.slice(0, 30), dir: b.dir, lang: b.lang,
  };
});

const SLUG = 'agility-and-reaction';
const ART = '/en/articles/' + SLUG + '.html';
const TWIN = '/fa/articles/' + SLUG + '.html';

(async () => {
  const browser = await H.launch();

  // 1. An English phone in London sees no bar.
  {
    const { ctx, p } = await visit(browser, ART);
    const s = await bar(p);
    t.check('English phone in London: the bar is there but not shown, the page is not padded', s.exists && !s.shown && !s.padded, JSON.stringify(s));
    t.check('no page errors (English phone)', !p.errs.length, JSON.stringify(p.errs));
    await p.screenshot({ path: out + '/1-english-phone-390.png' });
    await ctx.close();
  }

  // 2. A Farsi phone sees it: Farsi, right to left, linking to the twin, fixed at the foot, nothing running off the side.
  {
    const { ctx, p } = await visit(browser, ART, { init: FA_PHONE });
    const s = await bar(p);
    t.check('Farsi phone: the bar shows, in Farsi, right to left, linking to the Farsi twin', s.shown && s.padded && s.dir === 'rtl' && s.lang === 'fa' && s.href === TWIN && /فارسی/.test(s.text) && /بخونش/.test(s.goLabel), JSON.stringify(s));
    t.check('Farsi phone: the bar sits at the foot of the screen, the full width', s.box.b === s.vh && s.box.l === 0 && s.box.r === 390, JSON.stringify(s.box));
    t.check('Farsi phone: Close is 44 px square, the link at least 44 px tall, both inside the bar', s.x.w >= 44 && s.x.h >= 44 && s.go.h >= 44 && s.x.l >= 0 && s.x.r <= 390 && s.go.l >= 0 && s.go.r <= 390, JSON.stringify({ x: s.x, go: s.go }));
    t.check('Farsi phone: Close has a Farsi name', s.closeLabel === 'بستن', s.closeLabel);
    t.check('Farsi phone: the bar is set in Vazirmatn, the site\'s own file', /Vazirmatn/.test(s.font), s.font);
    t.check('Farsi phone: nothing runs off the side of the page', !s.over, String(s.over));
    await p.screenshot({ path: out + '/2-farsi-phone-390.png' });
    // The page's foot is not hidden under the bar: scrolled to the bottom, the footer ends above the bar.
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(150);
    const f = await p.evaluate(() => ({ footB: Math.round(document.querySelector('.foot').getBoundingClientRect().bottom), barT: Math.round(document.getElementById('fabar').getBoundingClientRect().top) }));
    t.check('Farsi phone: scrolled to the bottom, the footer is not under the bar', f.footB <= f.barT + 1, JSON.stringify(f));
    await p.screenshot({ path: out + '/2b-farsi-phone-bottom-390.png' });
    // Close: gone, remembered, and still gone after a reload.
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('.fabar-x');
    const c = await bar(p);
    t.check('Close hides the bar, takes the padding off the page and remembers it', !c.shown && !c.padded && c.stored === 'x', JSON.stringify(c));
    await p.reload({ waitUntil: 'load' });
    await p.waitForTimeout(200);
    const r = await bar(p);
    t.check('after a reload the closed bar stays closed', !r.shown && r.stored === 'x', JSON.stringify(r));
    t.check('no page errors (Farsi phone)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // 3. The Iran time zone is enough, on an English phone; a Farsi SECOND language outside Iran is not.
  {
    const a = await visit(browser, ART, { init: EN_PHONE, tz: 'Asia/Tehran' });
    t.check('English phone in the Iran time zone: the bar shows', (await bar(a.p)).shown);
    await a.ctx.close();
    const b = await visit(browser, ART, { init: phone(['en-US', 'fa']), tz: 'Europe/London' });
    t.check('English first, Farsi second, outside Iran: no bar', !(await bar(b.p)).shown);
    await b.ctx.close();
  }

  // 4. The articles index offers its twin too, in its own words.
  {
    const { ctx, p } = await visit(browser, '/en/articles/', { init: FA_PHONE });
    const s = await bar(p);
    t.check('articles index, Farsi phone: the bar links to /fa/articles/ with the index wording', s.shown && s.href === '/fa/articles/' && /مقاله‌ها/.test(s.text), JSON.stringify(s));
    await ctx.close();
  }

  // 5. A Farsi page never gets one.
  {
    const { ctx, p } = await visit(browser, TWIN, { init: FA_PHONE });
    const s = await bar(p);
    t.check('a Farsi page has no bar', !s.exists, JSON.stringify(s));
    await ctx.close();
  }

  // 6. The links into the app carry the page's language.
  {
    const links = p => p.evaluate(() => [...document.querySelectorAll('a[href*="program.html"]')].map(a => a.getAttribute('href')));
    const en = await visit(browser, ART);
    t.check('English article: its "also in the app" link ends &lang=en', (await links(en.p)).every(h => /[?&]lang=en$/.test(h)) && (await links(en.p)).length === 1, JSON.stringify(await links(en.p)));
    await en.ctx.close();
    const fa = await visit(browser, TWIN, { init: FA_PHONE });
    t.check('Farsi article: its link ends &lang=fa', (await links(fa.p)).every(h => /[?&]lang=fa$/.test(h)) && (await links(fa.p)).length === 1, JSON.stringify(await links(fa.p)));
    await fa.ctx.close();
    for (const [lang, url] of [['en', '/en/articles/tennis-warm-up.html'], ['fa', '/fa/articles/tennis-warm-up.html']]) {
      const w = await visit(browser, url, { init: lang === 'fa' ? FA_PHONE : EN_PHONE });
      const hs = await links(w.p);
      t.check(lang + ' article with a workout card: every app link (article and workout) ends &lang=' + lang, hs.length >= 2 && hs.every(h => h.endsWith('&lang=' + lang)) && hs.some(h => h.includes('?workout=')) && hs.some(h => h.includes('?article=')), JSON.stringify(hs));
      await w.ctx.close();
    }
  }

  // 7. A narrow phone: the bar fits at 320 px, in both of its wordings.
  for (const [url, name] of [[ART, 'article'], ['/en/articles/', 'index']]) {
    const { ctx, p } = await visit(browser, url, { w: 320, h: 640, init: FA_PHONE });
    const s = await bar(p);
    t.check('320 px, ' + name + ': the bar fits (link and Close inside it, no sideways scroll, one or two lines)', s.shown && s.go.l >= 0 && s.x.r <= 320 && !s.over && s.box.h <= 80, JSON.stringify(s));
    await p.screenshot({ path: out + '/7-' + name + '-320.png', clip: { x: 0, y: 640 - 120, width: 320, height: 120 } });
    await ctx.close();
  }

  await browser.close();
  console.log('screenshots in ' + out);
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
