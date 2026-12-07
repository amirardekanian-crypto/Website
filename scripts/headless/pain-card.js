// The athlete's own pain card (trust fix 3, Amir 2026-12-07: "go with your picks"): node scripts/headless/pain-card.js
//
// A notes card tagged `pain-ladder` or `modification-menu` (INT-6, INT-10) is what to do when something hurts. The day cover's
// "If something feels wrong" opens it (with the WhatsApp row under it), and so does a door under the finish card's Pain chip.
// With no such card, nothing changes: the cover row writes to Amir on WhatsApp, and the Pain chip shows only its WhatsApp row.
// Serve the repo first (python -m http.server 8775 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const CARD = { icon: '🩹', title: 'Knee pain ladder', tags: ['pain-ladder'],
  body: '<p><strong>0-2 out of 10:</strong> keep going.</p><p><strong>3-4:</strong> lighter, or the swap.</p><p><strong>5 or more:</strong> stop and tell me.</p>' };

function prog(withCard) {
  const p = H.fixture();
  p.notes = p.notes || {};
  p.notes.cards = (p.notes.cards || []).filter(c => !(c && Array.isArray(c.tags) && c.tags.some(t => t === 'pain-ladder' || t === 'modification-menu')));
  p.notes.cards.push({ icon: '⏱', title: 'Understanding Tempo', body: '<p>Slow down.</p>' });
  if (withCard) p.notes.cards.push(CARD);
  return p;
}
const cover = p => p.evaluate(() => {
  openDayView('1');
  const r = document.querySelector('#day-view .cs-cover .cs-flag-row');
  return r ? { tag: r.tagName, text: r.textContent.replace(/\s+/g, ' ').trim(), href: r.getAttribute('href') || '' } : null;
});
const sheet = p => p.evaluate(() => {
  const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal'), wa = m.querySelector('.pc-wa a');
  return { open: ov.classList.contains('visible'), eyebrow: (m.querySelector('.readiness-eyebrow') || {}).textContent || '',
    title: (m.querySelector('.readiness-title') || {}).textContent || '', body: (m.querySelector('.pc-body') || {}).innerHTML || '',
    wa: wa ? decodeURIComponent(wa.href) : '', sideways: document.documentElement.scrollWidth - innerWidth };
});

(async () => {
  const C = H.checker();
  const browser = await H.launch();
  for (const w of [320, 390]) {
    // With a pain card
    let { ctx, p } = await H.openProgram(browser, { w, h: 800, prog: prog(true), stub: { library: H.library() } });
    const c1 = await cover(p);
    C.check(`${w}: with a pain card the cover row is a button that says "If something feels wrong"`, c1 && c1.tag === 'BUTTON' && /If something feels wrong/.test(c1.text), JSON.stringify(c1));
    await p.click('#day-view .cs-cover .cs-flag-row'); await p.waitForTimeout(300);
    const s1 = await sheet(p);
    C.check(`${w}: it opens their card: eyebrow, its title, its own words, no sideways scroll`, s1.open && /If something feels wrong/.test(s1.eyebrow) && s1.title === 'Knee pain ladder'
      && /5 or more:<\/strong> stop and tell me/.test(s1.body) && s1.sideways <= 0, JSON.stringify(s1).slice(0, 300));
    C.check(`${w}: the WhatsApp row under it names the day`, /Something feels wrong in Day 1: /.test(s1.wa), s1.wa.slice(0, 160));
    await p.evaluate(() => closeHistorySheet()); await p.waitForTimeout(150);
    // the Pain chip's door
    await p.evaluate(() => {
      const items = [...document.querySelectorAll('#day1 .checklist-item')].slice(0, 3);
      items.forEach(c => { if (!c.classList.contains('checked')) toggleCheckOnly(c, '1'); });
      try { hideAaToast(); } catch (e) {}
      finishEarlyStep('1');
    });
    await p.waitForTimeout(300);
    await p.click('#confirm-1 .ew-chip:nth-child(2)'); await p.waitForTimeout(200);
    const door = await p.evaluate(() => { const b = document.querySelector('#confirm-1 .ew-wa .cs-flag-row'); const wa = document.querySelector('#confirm-1 .ew-wa a.wa-inline');
      return { door: b ? b.textContent.replace(/\s+/g, ' ').trim() : '', h: b ? Math.round(b.getBoundingClientRect().height) : 0, wa: !!wa }; });
    C.check(`${w}: Pain brings "What to do about pain" (44 px or more) above the WhatsApp row`, /What to do about pain/.test(door.door) && door.h >= 44 && door.wa, JSON.stringify(door));
    await p.click('#confirm-1 .ew-wa .cs-flag-row'); await p.waitForTimeout(300);
    const s2 = await sheet(p);
    C.check(`${w}: the door opens the same card`, s2.open && s2.title === 'Knee pain ladder', JSON.stringify(s2).slice(0, 200));
    C.check(`${w}: no page errors (with a card)`, !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();

    // Without one: as before
    ({ ctx, p } = await H.openProgram(browser, { w, h: 800, prog: prog(false), stub: { library: H.library() } }));
    const c2 = await cover(p);
    C.check(`${w}: with no pain card the cover row is still the WhatsApp link`, c2 && c2.tag === 'A' && /If something feels wrong/.test(c2.text), JSON.stringify(c2));
    await p.evaluate(() => {
      const items = [...document.querySelectorAll('#day1 .checklist-item')].slice(0, 3);
      items.forEach(c => { if (!c.classList.contains('checked')) toggleCheckOnly(c, '1'); });
      try { hideAaToast(); } catch (e) {}
      finishEarlyStep('1');
    });
    await p.waitForTimeout(300);
    await p.click('#confirm-1 .ew-chip:nth-child(2)'); await p.waitForTimeout(200);
    const none = await p.evaluate(() => ({ door: !!document.querySelector('#confirm-1 .ew-wa .cs-flag-row'), wa: !!document.querySelector('#confirm-1 .ew-wa a.wa-inline') }));
    C.check(`${w}: with no pain card Pain shows only its WhatsApp row`, !none.door && none.wa, JSON.stringify(none));
    C.check(`${w}: no page errors (no card)`, !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
