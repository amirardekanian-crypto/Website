// Already in my steps (stage154, 2026-12-08, Amir: "fix the watch double count too"): node scripts/headless/watch-steps.js
//
// A watch worn on court already has the steps the athlete types, so an activity's credit (stage121) counted them twice. Add activity
// asks: Yes, counted / No, add credit (a group under "Did your phone or watch count these steps?"). What this holds: a watch row adds nothing to Steps (and names no sport on the row's line),
// a plain row beside it still adds; the sheet asks for every kind but cycling and swimming; picking Yes, counted says so and is saved as
// p_watch; the next sheet starts on the athlete's last choice for that kind; Played today? carries it; the day's sheet says it; Farsi.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000;
const at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);   // the pages here run in UTC
const T = at(0);

function weeks(days, extra) {
  return Object.assign({ n: 1, from: at(-3), to: at(31), current: true, weeks: [{ w: 1, from: at(-3), to: at(3), plan: 3, done: 0, held: false, now: true, days }] }, extra || {});
}
async function open(browser, o) {
  const { ctx, p } = await H.openProgram(browser, { tz: 'UTC', stub: { fiveWeeks: o.fw }, seed: { _hab_cfg: CFG, _hab_log: o.log || {} }, opts: {},
    ...(o.fa ? { preload: () => localStorage.setItem('aa_lang', 'fa') } : {}) });
  if (o.fa) { await p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); }); await p.reload(); await p.waitForTimeout(1500); }
  await p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await p.waitForTimeout(900);
  return { ctx, p };
}
const row = p => p.evaluate(() => {
  const w = (openHabSheet('steps'), document.querySelector('#hb-sheet .hb-wrap[data-h="steps"]'));
  return w && { mv: (w.querySelector('.hb-mv') || {}).textContent || '', now: (w.querySelector('.hb-now') || {}).textContent,
    val: window.AAHabits.valOf(window.AAHabits.TKEY(), 'steps') };
});
const sheet = p => p.evaluate(() => {
  const m = document.querySelector('#hist-overlay .readiness-modal');
  // the steps question is the group just above the hint (never the effort group); no such group = the kind never asks
  const g = (document.getElementById('act-hint') || {}).previousElementSibling;
  const grp = g && g.classList.contains('act-grp') && !g.classList.contains('act-eff') ? g : null;
  const chips = grp ? [...grp.querySelectorAll('button')].map(b => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')) : [];
  const hintEl = document.getElementById('act-hint');
  return { chips, hint: !!(hintEl && hintEl.textContent.trim()), text: m.textContent.replace(/\s+/g, ' ') };
});
const lastSaved = p => p.evaluate(() => { const l = (window.__STUB.actLog || []); return l[l.length - 1] || null; });

(async () => {
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. the credit: a watch row adds nothing, a plain one beside it still adds ──
  {
    const { ctx, p } = await open(browser, { fw: weeks([{ day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 'w1', watch: true }]), log: { [T]: { steps: 9000 } } });
    const r = await row(p);
    t.check('an hour of tennis already in the watch\'s steps adds nothing: the row is the typed 9,000, with no line', r && r.now === '9,000' && r.val === 9000 && !r.mv, JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, { fw: weeks([{ day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 'w1', watch: true },
      { day: T, k: 'other', kind: 'cycling', title: 'Cycling', mins: 30, effort: 'normal', id: 'c1' }]), log: { [T]: { steps: 3000 } } });
    const r = await row(p);
    // cycling 30 min normal: round(30 x 6.8 / 3.5) x 100 = 5,800
    t.check('beside it, a ride that adds still adds, and the line names only the ride', r && r.now === '8,800' && r.mv === '3,000 walked + 5,800 from Cycling', JSON.stringify(r));
    await ctx.close();
  }

  // ── 2. the sheet ──
  {
    const { ctx, p } = await open(browser, { fw: weeks([]), log: { [T]: { steps: 4000 } } });
    await p.evaluate(() => { openActivitySheet(); });
    let s = await sheet(p);
    t.check('a first activity: the sheet asks, starting on No, add credit', JSON.stringify(s.chips) === JSON.stringify(['Yes, counted', 'No, add credit*']) && !/already has these steps/.test(s.text), JSON.stringify(s));
    await p.evaluate(() => actPick('kind', 'swim'));
    s = await sheet(p);
    t.check('swimming never asks (no step counter counts it)', s.chips.length === 0, JSON.stringify(s));
    await p.evaluate(() => actPick('kind', 'cycling'));
    t.check('nor does cycling', (await sheet(p)).chips.length === 0);
    await p.evaluate(() => { actPick('kind', 'padel'); actPick('watch', true); });
    s = await sheet(p);
    t.check('Yes, counted is picked, and the sheet says why', JSON.stringify(s.chips) === JSON.stringify(['Yes, counted*', 'No, add credit']) && s.hint
      && /Nothing extra is added/.test(s.text), JSON.stringify(s));
    await p.evaluate(() => { actPick('kind', 'tennis'); });
    t.check('their own pick stays when the kind changes', JSON.stringify((await sheet(p)).chips) === JSON.stringify(['Yes, counted*', 'No, add credit']));
    await p.evaluate(() => { actPick('mins', 90); actPick('effort', 'hard'); return saveActivity(); });
    await p.waitForTimeout(1200);
    const sv = await lastSaved(p);
    t.check('it is saved as p_watch: the row says watch', sv && sv.kind === 'tennis' && sv.watch === true, JSON.stringify(sv));
    const r = await row(p);
    t.check('and Home\'s Steps stays the typed 4,000 after the server answered', r && r.now === '4,000' && r.val === 4000 && !r.mv, JSON.stringify(r));
    await p.evaluate(() => openFiveWeeksDay(window.AAHabits.TKEY()));
    const day = await p.evaluate(() => document.querySelector('#hist-overlay .readiness-modal').textContent.replace(/\s+/g, ' '));
    t.check('the day\'s sheet says it is already in their steps', /90 min · HardAlready in your steps/.test(day), day);
    await p.evaluate(() => { openActivitySheet(); });
    t.check('the next sheet starts on their last choice for that kind', JSON.stringify((await sheet(p)).chips) === JSON.stringify(['Yes, counted*', 'No, add credit']));
    await p.evaluate(() => { actPick('kind', 'swim'); actPick('mins', 30); return saveActivity(); });
    await p.waitForTimeout(1200);
    const sw = await lastSaved(p);
    t.check('a swim is always added, whatever was picked before', sw && sw.kind === 'swim' && sw.watch === false, JSON.stringify(sw));
    t.check('no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. Played today? carries the last activity's choice ──
  {
    const { ctx, p } = await open(browser, { fw: weeks([{ day: at(-1), k: 'court', kind: 'padel', title: 'Padel', mins: 90, effort: 'normal', id: 'p1', watch: true }]), log: { [T]: { steps: 7000 } } });
    await p.evaluate(() => playedYes());
    await p.waitForTimeout(1200);
    const sv = await lastSaved(p);
    t.check('Yes, add it saves today\'s padel as already in their steps', sv && sv.kind === 'padel' && sv.day === await p.evaluate(() => window.AAHabits.TKEY()) && sv.watch === true, JSON.stringify(sv));
    const r = await row(p);
    t.check('so Steps stays the typed 7,000', r && r.val === 7000 && r.now === '7,000', JSON.stringify(r));
    await ctx.close();
  }

  // ── 4. in Farsi ──
  {
    const { ctx, p } = await open(browser, { fa: true, fw: weeks([{ day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 'w1', watch: true }]), log: { [T]: { steps: 5000 } } });
    await p.evaluate(() => { openActivitySheet(); actPick('watch', true); });
    await p.waitForTimeout(300);
    const s = await sheet(p);
    t.check('in Farsi the choice and its line read in Farsi', s.chips.length === 2 && s.chips.every(c => !/[A-Za-z]/.test(c)) && /چیزی اضافه نمی‌شه/.test(s.text), JSON.stringify(s));
    await p.evaluate(() => openFiveWeeksDay(window.AAHabits.TKEY()));
    await p.waitForTimeout(300);
    const day = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .pl-row .q')].map(q => q.textContent).join(' | '));
    t.check('the day\'s line reads in Farsi', /از قبل توی قدم‌هاته/.test(day) && !/Already/.test(day), day);
    await ctx.close();
  }

  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
