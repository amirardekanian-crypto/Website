// Add activity at 320 px (Codex's last check, 2026-12-15): all 12 kinds can be scrolled fully above the sticky footer and selected, on a 568 and a 640 px tall phone.
// node scripts/headless/activity-options-320.js (BASE, as the others)
'use strict';
const H = require('./lib');
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000, at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
(async () => {
  const b = await H.launch(), C = H.checker();
  for (const h of [568, 640]) {
    const { ctx, p } = await H.openProgram(b, { tz: 'UTC', w: 320, h, stub: { fiveWeeks: { n: 1, from: at(-6), to: at(28), current: true, weeks: [{ w: 1, from: at(-6), to: at(0), plan: 3, done: 0, held: false, now: true, days: [] }], acts: [] } }, seed: { _hab_cfg: CFG, _hab_log: {} } });
    await p.evaluate(() => { loadFiveWeeks(); }); await p.waitForTimeout(700);
    await p.evaluate(() => openActivitySheet()); await H.settle(p);
    await p.evaluate(() => actToggleKinds()); await H.settle(p);
    const kinds = ['tennis', 'match', 'padel', 'beach_tennis', 'pickleball', 'squash', 'badminton', 'run', 'cycling', 'swim', 'football', 'other'];
    const out = [];
    for (const k of kinds) {
      const r = await p.evaluate(async k => {
        const m = document.querySelector('#hist-overlay .readiness-modal');
        if (document.getElementById('act-opts').hidden) { actToggleKinds(); await new Promise(r => setTimeout(r, 400)); }
        const btn = [...document.querySelectorAll('#act-opts .act-opt')].find(x => x.getAttribute('onclick').indexOf("'" + k + "'") > 0);
        const mm = document.querySelector('#hist-overlay .readiness-modal');
        const stk = () => { const a = [...mm.querySelectorAll('*')].filter(e => getComputedStyle(e).position === 'sticky' && e.getBoundingClientRect().height > 40 && e.getBoundingClientRect().top > 200); return a.length ? Math.min(...a.map(e => e.getBoundingClientRect().top)) : innerHeight; };
        let r0 = btn.getBoundingClientRect(); if (r0.bottom > stk() - 8) mm.scrollTop += r0.bottom - (stk() - 8); r0 = btn.getBoundingClientRect(); if (r0.top < 8) mm.scrollTop += r0.top - 8;
        await new Promise(r => setTimeout(r, 120));
        const foot = document.querySelector('#hist-overlay .act-foot, #hist-overlay .act-tot'), fr = foot ? foot.getBoundingClientRect() : null;
        const sticky = [...document.querySelectorAll('#hist-overlay .readiness-modal *')].filter(e => getComputedStyle(e).position === 'sticky' && e.getBoundingClientRect().height > 40 && e.getBoundingClientRect().top > 200);
        const br = btn.getBoundingClientRect(), top = sticky.length ? Math.min(...sticky.map(e => e.getBoundingClientRect().top)) : innerHeight;
        const visible = br.bottom <= top + 1 && br.top >= 0;
        // a tap at its centre must land on it
        const hit = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
        const ok = visible && !!hit && (hit === btn || btn.contains(hit));
        return { k, visible, hit: ok, bottom: Math.round(br.bottom), footTop: Math.round(top), sticky: sticky.length };
      }, k);
      if (r.hit) await p.evaluate(k => actPick('kind', k), k);
      const sel = await p.evaluate(() => ACT_LABEL[(window._act || {}).kind] || document.querySelector('#hist-overlay .act-kind b').textContent);
      out.push(Object.assign(r, { sel }));
    }
    C.check('320 x ' + h + ': all 12 options scroll fully above the sticky footer and a tap lands on each; the last pick is Other', out.length === 12 && out.every(o => o.visible && o.hit) && out[11].sel === 'Other', JSON.stringify(out.filter(o => !o.visible || !o.hit)));
    await ctx.close();
  }
  await b.close();
  process.exit(C.report() ? 1 : 0);
})();
