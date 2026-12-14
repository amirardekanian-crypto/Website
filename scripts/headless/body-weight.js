// Body weight, one model for the card on Results and its page (Amir, 2026-12-14): the 7-day average is worked out over the whole history and shown only
// where it holds two readings or more, a range never falls back to older readings, a gap of more than 14 days breaks the line, an outdated newest
// reading (over 14 days) shows "Last weighed" and the last active period instead of any trend, the change is said in a neutral colour, today's reading
// is "Logged today" with Edit, and the history is a list or a calendar. Made-up data, dates relative to today except Amir's own case (a).
// Serve the repo first (see lib.js), then: node scripts/headless/body-weight.js [--out <dir>]    (or: node scripts/headless/check.js body-weight)
'use strict';
const H = require('./lib');
const DAY = 86400000;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = n => ymd(new Date(Date.now() - n * DAY));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], lab = iso => +iso.slice(8) + ' ' + MON[+iso.slice(5, 7) - 1];
const settle = async (p, max = 1500) => {
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await H.until(p, () => !document.getAnimations || document.getAnimations().every(a => a.playState !== 'running' || (a.effect && a.effect.getTiming().iterations === Infinity)), max);
};
const wt = days => Object.fromEntries(Object.entries(days).map(([n, kg], i) => [day(+n), { kg, t: i + 1 }]));   // { daysAgo: kg } -> the _hab_wt seed
const run = (from, to, f) => Object.fromEntries(Array.from({ length: from - to + 1 }, (_, i) => [from - i, f(i)]));   // one reading a day, from `from` days ago to `to`
const txt = (p, sel = '#wt-body') => p.evaluate(s => document.querySelector(s).innerText.replace(/\s+/g, ' ').trim(), sel);
const has = (p, sel) => p.evaluate(s => document.querySelectorAll(s).length, sel);

(async () => {
  const t = H.checker(), browser = await H.launch();
  const open = async (seed, fa) => {
    const r = await H.openProgram(browser, { seed: { _hab_wt: seed } });
    if (fa) { await r.p.evaluate(() => localStorage.setItem('aa_lang', 'fa')); await r.p.reload(); await H.until(r.p, () => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), 15000); }
    await r.p.evaluate("goTo('weight')"); await settle(r.p); return r;
  };

  // (a) Amir's case: four readings in September, a deleted one, and nothing since
  const AMIR = { '2026-09-15': { kg: 92.4, t: 1 }, '2026-09-16': { kg: 92.4, t: 2 }, '2026-09-26': { kg: 91.6, t: 3 }, '2026-09-29': { kg: 92.4, t: 4 }, '2026-09-05': { kg: null, t: 5 } };
  for (const fa of [false, true]) {
    const { ctx, p } = await open(AMIR, fa);
    if (!fa) {
      const x = await p.evaluate(() => ({ sub: (document.querySelector('#wt-body .tp-sub') || {}).textContent, a7: !!document.querySelector('#wt-body .wt-a7'), chg: !!document.querySelector('#wt-body .wt-chg'), chips: !!document.querySelector('#wt-body .wt-chips'), per: (document.querySelector('#wt-body .wt-per') || {}).textContent }));
      const per = (x.per || '').replace(/\s+/g, ' ').trim(), all = await txt(p);
      t.check('(a) Amir\'s case: outdated, so "Last weighed 29 Sep · … ago", no 7-day average, no change, no range chips, and the last active period (15 Sep – 29 Sep · 4 weigh-ins), never "Average down"',
        /^Last weighed 29 Sep · .+ ago$/.test((x.sub || '').replace(/\s+/g, ' ').trim()) && !x.a7 && !x.chg && !x.chips && /^Last active period 15 Sep – 29 Sep · 4 weigh-ins$/.test(per) && !/Average (down|up)/.test(all), JSON.stringify([x, all.slice(0, 200)]));
      await p.evaluate("goTo('plan'); pgView('results')"); await H.until(p, () => !!document.querySelector('#weight-row-wrap small.tw-w'), 5000); await settle(p);
      const c = await p.evaluate(() => ({ w: document.querySelector('#weight-row-wrap small.tw-w').textContent.replace(/\s+/g, ' ').trim(), ta: !!document.querySelector('#weight-row-wrap .wt-ta'), all: document.getElementById('weight-row-wrap').innerText }));
      t.check('(a) the Results card says the same: "Last weighed 29 Sep · … ago", no 7-day average line, no "Average down"', /^Last weighed 29 Sep · .+ ago$/.test(c.w) && !c.ta && !/Average (down|up)/.test(c.all), JSON.stringify(c));
    } else {
      const all = await txt(p), per = await txt(p, '#wt-body .wt-per'), sub = await txt(p, '#wt-body .tp-sub');
      t.check('(i) Farsi: «آخرین وزن‌کشی» on the top and «آخرین دورهٔ وزن‌کشی» on the period, and no English "weigh" left on the page', sub.includes('آخرین وزن‌کشی') && per.includes('آخرین دورهٔ وزن‌کشی') && !/weigh/i.test(all), JSON.stringify([sub, per, all.slice(0, 300)]));
    }
    t.check('no page errors (' + (fa ? 'Farsi' : 'English') + ')', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // (b) a range never falls back to older readings
  {
    const { ctx, p } = await open(wt({ 25: 81.0, 20: 80.6, 3: 80.2 }));
    const few = await p.evaluate(() => ({ few: (document.querySelector('#wt-body .wt-few') || {}).textContent, ch: document.querySelectorAll('#wt-body .wt-ch').length }));
    await p.click('.wt-chips button:has-text("7 days")'); await settle(p);
    const w7 = await p.evaluate(() => ({ few: (document.querySelector('#wt-body .wt-few') || {}).textContent, ch: document.querySelectorAll('#wt-body .wt-ch').length, dots: document.querySelectorAll('#wt-body .wt-pt').length }));
    await p.click('.wt-chips button:has-text("1 month")'); await settle(p);
    const m1 = await p.evaluate(() => ({ few: !!document.querySelector('#wt-body .wt-few'), ch: document.querySelectorAll('#wt-body .wt-ch').length, dots: document.querySelectorAll('#wt-body .wt-pt').length }));
    t.check('(b) 7 days with one weigh-in says "Only 1 weigh-in in the last 7 days." and draws no chart and no older reading; 1 month draws the chart with 3 dots',
      w7.few === 'Only 1 weigh-in in the last 7 days.' && w7.ch === 0 && w7.dots === 0 && !m1.few && m1.ch === 1 && m1.dots === 3 && few.ch === 1, JSON.stringify([few, w7, m1]));
    await ctx.close();
  }

  // (c) a day's average does not depend on the range; the change's latest average is the 7-day average shown
  {
    const { ctx, p } = await open(wt(run(39, 0, i => Math.round((80 + Math.sin(i) * 1.5) * 10) / 10)));
    const series = [];
    for (const r of [7, 30, 90]) { await p.evaluate(r => setWtRange(r), r); await settle(p); series.push(await p.evaluate(() => JSON.stringify(wtAvgSeries(bodyWeightSeries())))); }
    const on = await p.evaluate(() => ({ chg: (document.querySelector('#wt-body .wt-chg') || {}).textContent || '', a7: (document.querySelector('#wt-body .wt-a7 b') || {}).textContent || '' }));
    const m = on.chg.match(/^7-day average ([\d.]+) kg on /);
    t.check('(c) wtAvgSeries gives the same averages whichever range is set (7, 30, 90), and the change\'s latest average equals the 7-day average shown',
      series[0] === series[1] && series[1] === series[2] && JSON.parse(series[0]).length === 40 && !!m && m[1] + 'kg' === on.a7, JSON.stringify([on, series[0].slice(0, 90)]));
    await ctx.close();
  }

  // (d) one reading in seven days is no average
  {
    const { ctx, p } = await open(wt({ 2: 80.4, 11: 80.9, 20: 81.0, 29: 81.5, 38: 81.2, 47: 81.9 }));
    const x = await p.evaluate(() => ({ a7: (document.querySelector('#wt-body .wt-a7') || {}).textContent || '', none: !!document.querySelector('#wt-body .wt-a7.is-none'), av: document.querySelectorAll('#wt-body path.wt-av').length, chg: !!document.querySelector('#wt-body .wt-chg'), dots: document.querySelectorAll('#wt-body .wt-pt').length }));
    t.check('(d) readings 9 days apart: "Needs 2 weigh-ins in 7 days", no average line drawn, no change sentence, the six dots still there',
      x.none && /Needs 2 weigh-ins in 7 days/.test(x.a7) && x.av === 0 && !x.chg && x.dots === 6, JSON.stringify(x));
    await ctx.close();
  }

  // (e) the line does not cross a gap
  {
    const { ctx, p } = await open(wt(Object.assign(run(60, 50, i => 82 - i * 0.1), run(10, 0, i => 80 - i * 0.1))));
    const x = await p.evaluate(() => ({ av: document.querySelectorAll('#wt-body path.wt-av').length, ar: document.querySelectorAll('#wt-body path.wt-ar').length, dots: document.querySelectorAll('#wt-body .wt-pt').length }));
    t.check('(e) two clusters of daily readings with a 40-day gap: two separate average lines (and fills), 22 dots', x.av === 2 && x.ar === 2 && x.dots === 22, JSON.stringify(x));
    await ctx.close();
  }

  // (f) today logged: the done state, Edit, Save
  {
    const T = day(0), seed = { [day(3)]: { kg: 80.0, t: 1 }, [T]: { kg: 79.4, t: Date.now() - 60000 } };
    const { ctx, p } = await open(seed), old = seed[T].t;
    const d = await p.evaluate(() => { const e = document.querySelector('#wt-body .wt-entry.is-done'); return e && { text: e.textContent.replace(/\s+/g, ' ').trim(), edit: !!e.querySelector('.wt-edit'), input: !!document.getElementById('wt-input') }; });
    t.check('(f) today logged: the box is "79.4 kg · Logged today" with an Edit button and no input', !!d && /79\.4 kg/.test(d.text) && /Logged today/.test(d.text) && d.edit && !d.input, JSON.stringify(d));
    await p.click('.wt-edit'); await settle(p);
    const e = await p.evaluate(() => ({ v: (document.getElementById('wt-input') || {}).value, b: (document.querySelector('.wt-save') || {}).textContent }));
    t.check('(f) Edit shows the input with today\'s 79.4 and a Save button', e.v === '79.4' && e.b === 'Save', JSON.stringify(e));
    await p.fill('#wt-input', '78.8'); await p.click('.wt-save'); await settle(p);
    const s = await p.evaluate(() => ({ done: (document.querySelector('#wt-body .wt-entry.is-done') || {}).textContent || '', raw: JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_wt')) }));
    t.check('(f) Save returns to the done state with 78.8 kg, and writes <id>_hab_wt[today] = {kg: 78.8, t} with a newer t',
      /78\.8 kg/.test(s.done) && /Logged today/.test(s.done) && s.raw[T].kg === 78.8 && s.raw[T].t > old && Math.abs(s.raw[T].t - Date.now()) < 20000 && s.raw[day(3)].kg === 80, JSON.stringify(s.raw[T]));
    await ctx.close();
  }

  // (g) the calendar
  {
    const { ctx, p } = await open(wt({ 0: 79.4, 3: 80.0, 9: 80.5, 30: 81.2 }));
    await p.click('.wt-vw button:has-text("Calendar")'); await settle(p);
    const x = await p.evaluate(() => ({ rows: document.querySelectorAll('.wt-cal .wt-cr:not(.is-hd)').length, hd: document.querySelectorAll('.wt-cal .wt-cr.is-hd').length, on: document.querySelectorAll('.wt-cal button.wt-c.is-on').length, list: document.querySelectorAll('#wt-body .wt-row').length,
      mons: [...document.querySelectorAll('.wt-cal .wt-cr:not(.is-hd)')].map(r => r.querySelector('.wt-wl').textContent.trim()), cells: [...document.querySelectorAll('.wt-cal .wt-cr:not(.is-hd)')].map(r => r.querySelectorAll('.wt-c').length) }));
    const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); const last = lab(ymd(mon));
    t.check('(g) Calendar: 13 week rows of 7 days plus the weekday header, the last row named by this week\'s Monday, a lilac button for each of the 4 weighed days, the list gone',
      x.rows === 13 && x.hd === 1 && x.on === 4 && x.list === 0 && x.mons[12] === last && x.cells.every(n => n === 7), JSON.stringify(x));
    await p.click(`.wt-cal button.wt-c[onclick="wtPickDay('${day(3)}')"]`); await settle(p);
    const pick = await txt(p, '.wt-pick');
    t.check('(g) tapping a weighed day shows "<date> · <kg> kg" under the calendar', pick === `${lab(day(3))} · 80 kg`, pick);
    await ctx.close();
  }

  // (h) the change is neutral: the same grey for a loss and for a gain, never red or green
  {
    const out = [];
    for (const [name, f, word] of [['loss', i => 82 - i * 0.2, 'lower'], ['gain', i => 80 + i * 0.2, 'higher']]) {
      const { ctx, p } = await open(wt(run(11, 0, f)));
      out.push(await p.evaluate(word => { const c = document.querySelector('#wt-body .wt-chg'), probe = document.createElement('i'); probe.style.color = 'var(--grey)'; document.body.appendChild(probe); const grey = getComputedStyle(probe).color; probe.remove();
        return { word, text: c && c.textContent, color: c && getComputedStyle(c).color, grey }; }, word));
      await ctx.close();
    }
    t.check('(h) the change sentence is the page\'s grey (--grey) for a loss ("lower") and for a gain ("higher"): no red, no green',
      out.every(o => o.text && o.text.includes(o.word + ' than on') && o.color === o.grey) && out[0].color === out[1].color, JSON.stringify(out));
  }

  await browser.close();
  const failed = t.report();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
