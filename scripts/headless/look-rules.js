// The look rules, held on every main screen (UI audit 2026-12-09, after its fixes shipped 2026-12-10).
// The UI audit fixed four things that any new screen can quietly bring back. This suite opens the main screens, light and
// dark, and reads what is actually drawn, so a rule only fails for something an athlete can see:
//   1. Words are Barlow. Barlow Condensed is only for narrow numbers (02-build-rules.md §2, Type; UI-P2-3).
//   2. No typed › ‹ ← → ✕ × standing alone as an arrow or a close: the app draws them (the --chev mask, the svg back; UI-P3-1).
//   3. Nothing smaller than 12 px (build rule 2).
//   4. One black block on the first screen: the main action (build rule 1; UI-P1-2). A button or link filled with --act counts;
//      the account circle (.hm-av on Home, #global-account elsewhere) does not: it is the athlete's initials or face, not an action.
// A screen that needs an exception names it in ALLOW with its reason. Its static twin, scripts/check_ui_look.py, keeps raw old
// greys out of the dark rules (UI-P3-2).
'use strict';
const H = require('./lib');

const SCREENS = ['home', 'plan', 'achievements', 'habits', 'ceiling', 'weight', 'inbox', 'crew', 'workouts', 'notes', 'system'];
const ALLOW = {
  // 'screen:rule': 'why',
};

const read = () => {
  const vis = el => { const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; if (el.closest('[hidden]')) return false;
    for (let o = el; o && o !== document.body; o = o.parentElement) { const c = getComputedStyle(o); if (c.visibility === 'hidden' || c.display === 'none' || c.opacity === '0') return false; } return true; };
  const probe = document.createElement('i'); probe.style.background = 'var(--act)'; document.body.appendChild(probe);
  const ACT = getComputedStyle(probe).backgroundColor; probe.remove();
  const cond = [], glyph = [], small = [], black = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('#loading, script, style, svg')) continue;
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
    if ((el.tagName === 'BUTTON' || el.tagName === 'A') && cs.backgroundColor === ACT && !el.matches('.hm-av, #global-account') && !el.querySelector('.hm-av') && vis(el)) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) black.push((el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label') || el.className) + ` (${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    if (!own || !(fs > 0) || !vis(el)) continue;
    const tag = `"${own.slice(0, 24)}" .${String(el.className).split(' ')[0]}`;
    if (/[A-Za-z؀-ۿ]{3}/.test(own) && /^"?Barlow Condensed/.test(cs.fontFamily)) cond.push(tag);
    if (/^[›‹←→✕×]$/.test(own)) glyph.push(tag);
    if (fs < 12) small.push(tag + ' ' + cs.fontSize);
  }
  return { cond, glyph, small, black };
};

(async () => {
  const t = H.checker();
  const browser = await H.launch();
  for (const dark of [false, true]) {
    const theme = dark ? 'dark' : 'light';
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, dark });
    await H.until(p, () => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).opacity === '0' || l.hidden; }, 5000);
    const views = SCREENS.map(s => [s, () => p.evaluate(x => { goTo(x); scrollTo(0, 0); }, s)]);
    views.push(['day', () => p.evaluate(() => { goTo('home'); openDayView('1'); scrollTo(0, 0); })]);
    views.push(['day, a card open', () => p.evaluate(() => { const c = document.querySelector('#day-view .checklist-item'); (c.querySelector('.item-name') || c).click(); })]);
    for (const [name, open] of views) {
      try { await open(); } catch (e) { t.check(`${theme} ${name}: opens`, false, e.message.slice(0, 120)); continue; }
      await H.settle(p);
      const r = await p.evaluate(read);
      const rule = (key, label, list, max = 0) => { if (ALLOW[`${name}:${key}`]) return; t.check(`${theme} ${name}: ${label}`, list.length <= max, list.join(' | ')); };
      rule('cond', 'every word is Barlow (Condensed is for narrow numbers)', r.cond);
      rule('glyph', 'no typed arrow or close stands alone', r.glyph);
      rule('small', 'nothing smaller than 12 px', r.small);
      if (name !== 'day, a card open') rule('black', 'at most one black button on the first screen', r.black, 1);
    }
    t.check(`${theme}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
