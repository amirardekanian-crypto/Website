// Confirmed records, three regressions from Codex's review of cc2d5a3f (2026-12-14): node scripts/headless/records-identity.js
//
// 1. An old-rule record as stage166 really hands it over ({ day, lift, kg, kinds: [], retest: false }, no set) reads "Estimated 1RM · 70 kg" on
//    the Personal records page, never "Rep record · NaN reps" (finRecWords(), prIsOld()).
// 2. Identity: a confirmed record stars only the session it belongs to: the same lift twice on one day (plan days 1 and 2) stars the record's own
//    plan day, and a record with another exId stars nothing (prHits(), prRecordsOf()).
// 3. No profile on the phone: a number the phone worked out since the cutoff (REC_ENGINE_FROM, rulebook 18) is never called a personal record (no
//    count, no pill, no chip, no star); the old rule's records from before it, which the server settled, still count.
// Made-up data only. Serve the repo first (lib.js: PLAYWRIGHT, CHROMIUM, BASE), or run it through check.js.
'use strict';
const H = require('./lib');
const C = require('./cabinet');

const calDay = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const entry = (ex, w, n, r, exId) => Object.assign({ ex, block: 'Strength', reps: n, note: '', sets: [{ w: String(w), n, r: String(r), d: true }, { w: String(w), n, r: String(r), d: true }] }, exId ? { exId } : {});
const S = (d, day, lifts) => ({ completed_on: calDay(d), day: String(day), readiness: 4, log: lifts });
function profile(records) {
  const p = C.profileFx({ level: 18 });
  p.records = records;
  if (p.numbers && p.numbers.four && p.numbers.four.progress) p.numbers.four.progress.value = records.filter(r => !r.cycle_best).length;
  return p;
}
const T = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()), sel);
async function profileIn(p) { await H.until(p, () => typeof CAREER_T !== 'undefined' && !!CAREER_T && !!CAREER_T.p && Array.isArray(CAREER_T.p.records), 8000); }
async function history(p, name) {
  await p.evaluate(n => openHistorySheet(n), name);
  await H.until(p, () => { const x = document.getElementById('hist-overlay'); return !!x && x.classList.contains('visible') && !!x.querySelector('.hs-str'); }, 8000);
  await H.settle(p);
  return p.evaluate(() => {
    const o = document.getElementById('hist-overlay');
    return { stars: o.querySelectorAll('.hs-starp').length, rows: [...o.querySelectorAll('.hs-row')].map(r => ({ t: r.querySelector('.hs-d').textContent.replace(/\s+/g, ' ').trim(), rec: !!r.querySelector('.hs-rec') })),
      chip: (o.querySelector('.hs-str .hs-chip:not(.is-base)') || {}).textContent || '', sub: (o.querySelector('.hs-str-sub') || {}).textContent || '' };
  });
}

async function main() {
  const t = H.checker();
  const browser = await H.launch();
  try {
    // ── 1. the old rule's record, in stage166's own shape ──
    {
      const old = { day: '2026-11-20', lift: 'Overhead Press', kg: 70, kinds: [], retest: false };
      const { ctx, p } = await C.openMe(browser, { profile: profile([old]), opts: { hist: [S(-3, 1, [entry('Overhead Press', 50, 8, 8)])] } });
      await profileIn(p);
      const words = await p.evaluate(r => finRecWords(r), old);
      t.check('finRecWords(): an old record { kg: 70, kinds: [] } is Estimated 1RM · 70 kg', words.what === 'Estimated 1RM' && words.line === '70 kg' && !/NaN/.test(JSON.stringify(words)), JSON.stringify(words));
      await p.evaluate(() => { goTo('plan'); goTo('ceiling'); });
      await H.until(p, () => !!document.querySelector('#ceil-body .pr-rec'), 8000);
      const rows = await T(p, '#ceil-body .pr-rec');
      t.check('Personal records lists it as Overhead Press · Estimated 1RM · 70 kg, never Rep record or NaN',
        rows.length === 1 && /Overhead Press/.test(rows[0]) && /Estimated 1RM · 70 kg/.test(rows[0]) && !/NaN|Rep record/.test(rows[0]), JSON.stringify(rows));
      await ctx.close();
    }
    // ── 2. identity: the plan day and the exId ──
    {
      const recs = [{ day: calDay(-3), plan_day: 2, lift: 'Machine Leg Press', kinds: ['performance'], w: 120, n: 10, was: { w: 100, n: 10 } }];
      const hist = [S(-10, 1, [entry('Machine Leg Press', 100, 10, 8)]), S(-3, 1, [entry('Machine Leg Press', 100, 10, 8)]), S(-3, 2, [entry('Machine Leg Press', 120, 10, 8)])];
      const { ctx, p } = await C.openMe(browser, { profile: profile(recs), opts: { hist } });
      await profileIn(p);
      const h = await history(p, 'Machine Leg Press');
      const tagged = h.rows.filter(r => r.rec).length;
      t.check('the same lift twice on one day: the record (plan day 2) stars one session, not both', h.stars === 1 && tagged === 1, JSON.stringify(h));
      await ctx.close();
    }
    {
      const recs = [{ day: calDay(-3), plan_day: 1, lift: 'Machine Leg Press', exId: 'ex_other', kinds: ['performance'], w: 120, n: 10 }];
      const hist = [S(-10, 1, [entry('Machine Leg Press', 100, 10, 8, 'ex_mine')]), S(-3, 1, [entry('Machine Leg Press', 120, 10, 8, 'ex_mine')])];
      const { ctx, p } = await C.openMe(browser, { profile: profile(recs), opts: { hist } });
      await profileIn(p);
      const h = await history(p, 'Machine Leg Press');
      t.check('a record of another exercise with the same name (another exId) stars nothing and counts nothing here',
        h.stars === 0 && !h.rows.some(r => r.rec) && !h.chip && !/personal record/.test(h.sub), JSON.stringify(h));
      await ctx.close();
    }
    // ── 3. no profile on the phone ──
    {
      // Back Squat: a baseline 10 days ago and a higher estimate filed today (after the cutoff). Overhead Press: two estimates from before it.
      const today = calDay(0), now = Date.now();
      const list = [
        { lift: 'Barbell Back Squat', kg: 100, d: calDay(-10), auto: true, t: now - 10 * 864e5 },
        { lift: 'Barbell Back Squat', kg: 110, d: today, auto: true, t: now },
        { lift: 'Overhead Press', kg: 50, d: '2026-11-01', auto: true, t: now - 50 * 864e5 },
        { lift: 'Overhead Press', kg: 55, d: '2026-11-20', auto: true, t: now - 30 * 864e5 }
      ];
      const hist = [S(-10, 1, [entry('Barbell Back Squat', 85, 5, 8)])];
      const { ctx, p } = await H.openProgram(browser, { hist, seed: { _1rm: list } });
      const st = await p.evaluate(() => ({ career: careerOnT(), n: prCountNow(), cells: (scoreCells().find(c => c.key === 'personal_bests') || {}).value,
        sq: ceilFresh(ceilingLifts().find(l => l.lift === 'Barbell Back Squat')), sqKind: (l => ceilEntryKind(l, l.entries.length - 1))(ceilingLifts().find(l => l.lift === 'Barbell Back Squat')),
        ohKind: (l => ceilEntryKind(l, l.entries.length - 1))(ceilingLifts().find(l => l.lift === 'Overhead Press')) }));
      t.check('no profile: the squat\'s estimate filed since the cutoff is no personal record (count 1 = the settled press only, no pill, no New)',
        !st.career && st.n === 1 && st.cells === 1 && st.sq === false && st.sqKind === '' && st.ohKind === 'pr', JSON.stringify(st));
      const h = await history(p, 'Barbell Back Squat');
      t.check('no profile: the squat\'s History calls nothing a personal record (no chip, no star)', !h.chip && h.stars === 0 && !h.rows.some(r => r.rec), JSON.stringify(h));
      await ctx.close();
    }
  } finally { await browser.close(); }
  process.exit(t.report() ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
