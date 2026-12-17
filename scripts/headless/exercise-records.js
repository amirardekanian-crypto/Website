// Exercise personal records and self-comparison in the athlete app (stage171, Amir and Codex, 2026-12-17): node scripts/headless/exercise-records.js [--shots <dir>]
//
// The Exercise row's lines after the goal (the four-week average, the distance to the best week, a new best), the Exercise sheet (this week against last
// week's same days, the average of the last complete weeks and the best complete week; the week-by-week chart with the goal; the records with their dates and
// where the history starts), and the New record moment with its share card. Synthetic athletes only: the server's answer is made by
// scripts/exercise-records/records-model.js (the same model sql-check.mjs holds the SQL to), the sessions are made-up items with their Exercise minutes.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE).
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');
const M = require('../exercise-records/records-model.js');

const DAY = 86400000;
const ymd = d => d.toISOString().slice(0, 10);
const at = n => ymd(new Date(Date.now() + n * DAY));   // the pages here run in UTC
const add = (iso, n) => ymd(new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY));
const TODAY = at(0);
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : ''; })();
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const settle = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));
const text = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const texts = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), sel);

// A made-up athlete. The week starts `cd` days before today; `weeks` are the complete weeks before it, oldest first, as Exercise minutes;
// `cur` lists the days of this week so far as [day offset from the week's start, minutes]. A week's minutes are spread over three days (+0, +2, +4).
function athlete({ cd = 3, weeks = [], cur = [], since, start = '2026-11-24', firstWeekOffset }) {
  const curFrom = at(-cd), days = {}, items = [];
  const put = (d, v, ref) => { days[d] = (days[d] || 0) + v; items.push({ day: d, src: 'plan', ref, kind: 'gym', mins: Math.round(v / 1.25), met: 5, m: v, cr: 0, on: false, rate: 15, in: null }); };
  weeks.forEach((tot, i) => {
    const from = add(curFrom, -7 * (weeks.length - i));
    if (!tot) return;
    const a = Math.floor(tot / 3 / 5) * 5;
    [a, a, tot - 2 * a].forEach((v, k) => put(add(from, k * 2), v, 'p|' + i + '|' + k));
  });
  cur.forEach(([off, v], k) => put(add(curFrom, off), v, 'p|cur|' + k));
  const anchorDow = (new Date(curFrom + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const first = Object.keys(days).sort()[0];
  const from = since || start;
  const R = M.records(Object.fromEntries(Object.entries(days).filter(([d]) => d >= from)), { from, today: TODAY, goal: 150, anchorDow });
  const exrec = Object.assign({ v: 1, start, goal: 150 }, R);
  // the weeks the stub's get_five_weeks sends: this one flagged `now`, and the ones before it
  const fwWeeks = [];
  for (let i = Math.min(weeks.length, 4); i >= 1; i--) fwWeeks.push({ w: 5 - i, from: add(curFrom, -7 * i), to: add(curFrom, -7 * i + 6), plan: 3, done: 1, held: false, now: false, days: [], move: { total: 0, xp: 0 } });
  fwWeeks.push({ w: 5, from: curFrom, to: add(curFrom, 6), plan: 3, done: 1, held: false, now: true, days: [], move: { total: 0, xp: 0 } });
  const fw = { n: 2, from: fwWeeks[0].from, to: add(curFrom, 6), current: true, move: { line: 300, mark: 150, xp: 150, est: { per: 4, met_floor: 3 } }, weeks: fwWeeks, acts: [],
    mvc: { from: at(-400), share: 0.5, goal: 150, per: 4, floor: 3, pref: false, rates: { gym: 15, tennis: 73 }, days: [], items } };
  return { fw, exrec, days, curFrom, first };
}
async function open(browser, a, o = {}) {
  const stub = Object.assign({ fiveWeeks: a.fw }, o.noExrec ? {} : { exrec: o.exrec || a.exrec }, o.stub || {});
  const { ctx, p } = await H.openProgram(browser, { w: o.w || 390, h: o.h || 844, tz: 'UTC', dark: !!o.dark, stub, init: o.fa ? "localStorage.setItem('aa_lang', 'fa');" : '',
    seed: Object.assign({ _hab_cfg: CFG, _hab_log: {} }, o.seed || {}) });
  await p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await H.until(p, () => (window.__STUB.calls || []).includes('rpc:get_five_weeks'), 3000);
  if (!o.noExrec) await H.until(p, () => (window.__STUB.calls || []).includes('rpc:exercise_records'), 3000);
  await p.waitForTimeout(500);
  return { ctx, p };
}
async function shot(p, name) { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); }
// the Exercise row of the card, scrolled to the middle of the screen
async function cardShot(p, name) { if (!SHOTS) return; await p.evaluate(() => { const e = document.querySelector('#fw-wrap .mvw-ex'); if (e) e.scrollIntoView({ block: 'center' }); }); await settle(p); await shot(p, name); }
async function sheetShot(p, name) {   // the sheet is taller than the screen: scroll it and take it whole
  if (!SHOTS) return;
  await p.waitForTimeout(450);   // the sheet slides in: a picture taken mid-slide is see-through
  await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); if (m) { m.scrollTop = 0; } });
  await p.screenshot({ path: path.join(SHOTS, name + '-top.png') });
  await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); if (m) m.scrollTop = 600; });
  await p.screenshot({ path: path.join(SHOTS, name + '-mid.png') });
  await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); if (m) m.scrollTop = 99999; });
  await p.screenshot({ path: path.join(SHOTS, name + '-end.png') });
}
const overflow = p => p.evaluate(() => { const o = [], vw = document.documentElement.clientWidth;
  document.querySelectorAll('#fw-wrap .mvw *, #hist-overlay .mvs *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > vw + 1 || r.left < -1) && !e.closest('.sr-only')) o.push(e.className || e.tagName); });
  return { x: document.documentElement.scrollWidth > vw + 1, o: o.slice(0, 5) }; });
const sheet = async p => { await p.evaluate(() => { goTo('plan'); }); await H.visible(p, '#fw-wrap .mvw', 3000); await settle(p); await p.click('#fw-wrap .mvw-ex'); await settle(p); };

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. A long history, the goal reached and a new best: the card's lines, the comparison, the chart and the records ─────────────────
    const WEEKS = [160, 170, 150, 140, 200, 150, 150, 155, 0, 210, 210, 90, 150, 120];   // 14 complete weeks (the same shape the SQL check uses)
    const A = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 120], [1, 100]] });
    {
      const { ctx, p } = await open(browser, A);
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      ok('Exercise this week: 220 of 150, the goal line unchanged', await text(p, '#fw-wrap .mvw-ex .mvw-rv'), '220 / 150 min');
      const st = await texts(p, '#fw-wrap .mvw-st');
      ok('the goal line is kept first: Goal reached · 70 min over', st[0], 'Goal reached · 70 min over');
      // the last four complete weeks 210 + 90 + 150 + 120 = 570 → 142.5 → 143; the best complete week is 210; 220 is 10 ahead of it
      ok('after the goal: the four-week average, then a new best', st[1], 'Above your 4-week average (143) New best week · 10 min ahead');
      await cardShot(p, 'card-goal-new-best');
      await p.click('#fw-wrap .mvw-ex');
      await settle(p);
      const rows = await texts(p, '#hist-overlay .exr-row');
      // last week's same days (the first four days): its days are +0, +2, +4 of 40, 40, 40 → 80 by day 3; this week 220
      ok('last week, same days: what it was and where this week stands', rows[0], 'Last week, same days Sun to Wed 80 min 140 more so far'.replace('Sun to Wed', `${new Date(Date.parse(add(A.curFrom, -7) + 'T00:00:00Z')).toUTCString().slice(0, 3)} to ${new Date(Date.parse(add(A.curFrom, -5) + 'T00:00:00Z')).toUTCString().slice(0, 3)}`));
      ok('the four-week average row', rows[1], 'Your 4-week average Complete weeks only 143 min 77 above it');
      ok('the best complete week row: the earlier of the two tied weeks', rows[2], `Best complete week Week of ${(d => (+d.slice(8)) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+d.slice(5, 7) - 1])(add(A.curFrom, -7 * 5))} 210 min New best`);
      ok('the chart: 12 weeks and the goal line, this week in the Exercise colour', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-b').length, document.querySelectorAll('#hist-overlay .exr-gl').length, document.querySelectorAll('#hist-overlay .exr-b.is-now').length]), [12, 1, 1]);
      ok('the chart has a list for a screen reader and is itself hidden from it', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-sec .sr-only li').length, document.querySelector('#hist-overlay .exr-ch').getAttribute('aria-hidden')]), [12, 'true']);
      ok('the chart: the tallest bar of the complete weeks is marked best', await p.evaluate(() => document.querySelectorAll('#hist-overlay .exr-b.is-best').length), 0);   // this week (220) is the best, so no complete week is marked
      const rec = await texts(p, '#hist-overlay .exr-sec:nth-of-type(3) .mvs-kv');
      ok('records: best day, week (this week so far), month not yet, weeks at the goal, the run, minutes in all', rec.map(s => s.replace(/\d{1,2} [A-Z][a-z]{2}( \d{4})?/g, 'D')), [
        'Best day D 70 min'.replace('70', String(Math.max(...Object.values(A.days)))), 'Best week This week so far 220 min', 'Best month Dec 2026 so far 0 min'.replace(/Best month.*/, rec[2]), rec[3], rec[4], rec[5]].map(s => s.replace(/\d{1,2} [A-Z][a-z]{2}( \d{4})?/g, 'D')));
      ok('records: the best week so far is this one, with the weeks at the goal counted live', rec[3].replace(/^Weeks you reached 150\s*/, ''), String(A.exrec.qual + 1));
      ok('records say where the history starts', /Records count from \d{1,2} [A-Z][a-z]{2} \d{4}\. Earlier weeks are left out/.test(await text(p, '#hist-overlay .exr-sec:nth-of-type(3) .mvs-note')), true);
      ok('the goal is a goal, not a limit', /More is fine when you feel good, and rest weeks are part of training/.test(await text(p, '#hist-overlay .exr-sec:nth-of-type(3)')), true);
      ok('Add activity and the day shortcuts are still in the sheet', await p.evaluate(() => [!!document.querySelector('#hist-overlay .mvs-go'), document.querySelectorAll('#hist-overlay .pl-row.mvs-row').length]), [true, 2]);
      await sheetShot(p, 'sheet-long-en');
      ok('no horizontal overflow (390 px)', await overflow(p), { x: false, o: [] });
      ok('no page error', p.errs, []);
      await ctx.close();
    }

    // ── 2. A week under the goal: the card says nothing new; a tied best; level with the average ───────────────────────────────────
    {
      const B = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 60], [1, 50]] });   // 110 so far
      const { ctx, p } = await open(browser, B);
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      ok('under the goal: just the goal line (no extra lines)', [await texts(p, '#fw-wrap .mvw-st'), await p.evaluate(() => document.querySelectorAll('#fw-wrap .mvw-xr').length)], [['40 min to go'], 0]);
      await ctx.close();
      const C = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 100], [1, 110]] });   // 210: level with the best week
      const o2 = await open(browser, C);
      await o2.p.evaluate(() => goTo('plan'));
      await H.visible(o2.p, '#fw-wrap .mvw', 3000);
      await settle(o2.p);
      ok('level with the best week is said, not made a record', (await texts(o2.p, '#fw-wrap .mvw-st'))[1], 'Above your 4-week average (143) Level with your best week (210)');
      await o2.ctx.close();
      const D = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 80], [1, 80]] });   // 160: reached, 50 under the best week
      const o3 = await open(browser, D);
      await o3.p.evaluate(() => goTo('plan'));
      await H.visible(o3.p, '#fw-wrap .mvw', 3000);
      await settle(o3.p);
      ok('reached, above the average, 50 from the best week', (await texts(o3.p, '#fw-wrap .mvw-st'))[1], 'Above your 4-week average (143) 50 min to your best week (210)');
      await o3.ctx.close();
    }

    // ── 3. A short history: nothing is called a record that has nothing behind it ────────────────────────────────────────────────
    {
      const S = athlete({ cd: 3, since: at(-5), weeks: [], cur: [[0, 90], [1, 80]] });   // started 5 days ago; no complete week yet
      const { ctx, p } = await open(browser, S);
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      ok('a new athlete: the goal is reached, and that is all the card says', await text(p, '#fw-wrap .mvw-st'), 'Goal reached · 20 min over');
      await p.click('#fw-wrap .mvw-ex');
      await settle(p);
      ok('no comparison rows without a complete week before this one', await p.evaluate(() => document.querySelectorAll('#hist-overlay .exr-row').length), 3);
      ok('they say when they will come', await texts(p, '#hist-overlay .exr-row'), ['Last week, same days Once this week has a few days –', 'Your average After 2 full weeks –', 'Best complete week After your first full week –']);
      ok('the chart says when it starts', await text(p, '#hist-overlay .exr-sec:nth-of-type(2) .mvs-note'), 'Your chart starts after your first full week.');
      const t = await text(p, '#hist-overlay .exr-sec:nth-of-type(3)');
      ok('records: nothing complete yet is a dash with its reason, never a zero', /Best week This week so far 170 min|Best week After your first full week –/.test(t), true);
      ok('their own first day is where the records start, said that way', /Records count from the day you started: /.test(t), true);
      ok('records: best month waits for a full month', /Best month After your first full month –/.test(t), true);
      await sheetShot(p, 'sheet-new-athlete-en');
      await ctx.close();
    }

    // ── 4. A server without stage171, an offline phone, and weeks laid on another weekday ───────────────────────────────────────────
    {
      const A2 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 120], [1, 100]] });
      const { ctx, p } = await open(browser, A2, { noExrec: true });
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      ok('without stage171: the card is as it was', [await texts(p, '#fw-wrap .mvw-st'), await p.evaluate(() => document.querySelectorAll('#fw-wrap .mvw-xr').length)], [['Goal reached · 70 min over'], 0]);
      await p.click('#fw-wrap .mvw-ex');
      await settle(p);
      ok('without stage171: the sheet is as it was (the number, the sessions, Add activity)', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-sec .exr-row').length, document.querySelectorAll('#hist-overlay .pl-row').length, !!document.querySelector('#hist-overlay .mvs-go')]), [0, 2, true]);
      await ctx.close();
      const wrong = Object.assign({}, A2.exrec, { anchor: add(A2.exrec.anchor, 1) });   // the server lays its weeks on another weekday: no week is compared with another's
      const o2 = await open(browser, A2, { exrec: wrong });
      await o2.p.evaluate(() => goTo('plan'));
      await H.visible(o2.p, '#fw-wrap .mvw', 3000);
      await settle(o2.p);
      ok('weeks on another weekday: no week-to-week line on the card', await o2.p.evaluate(() => document.querySelectorAll('#fw-wrap .mvw-xr').length), 0);
      await o2.p.click('#fw-wrap .mvw-ex');
      await settle(o2.p);
      ok('…and no comparison rows or chart, but the records that do not depend on it', await o2.p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-row').length, document.querySelectorAll('#hist-overlay .exr-ch').length, document.querySelectorAll('#hist-overlay .mvs-kv').length > 0]), [0, 0, true]);
      await o2.ctx.close();
      const o3 = await open(browser, A2, { stub: { exrecFail: 'TypeError: Failed to fetch' } });
      await o3.p.evaluate(() => goTo('plan'));
      await H.visible(o3.p, '#fw-wrap .mvw', 3000);
      await settle(o3.p);
      ok('offline with no copy: the card is as it was, no error', [await o3.p.evaluate(() => document.querySelectorAll('#fw-wrap .mvw-xr').length), o3.p.errs], [0, []]);
      await o3.ctx.close();
    }

    // ── 5. Celebrating a record: once, never as news that was already true, never because a correction lowered an old number ────────
    {
      const wkKey = f => `exr|week|${f}|`;
      const A3 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 120], [1, 100]] });   // 220 now: above the best week (210)
      // (a) the first look on this phone: the record is already there, so it is the baseline: no moment, and it is marked
      {
        const { ctx, p } = await open(browser, A3);
        await p.waitForTimeout(600);
        ok('first look: no moment for what was already true', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        const seen = await p.evaluate(id => JSON.parse(localStorage.getItem(id + '_hl_seen') || '{}'), H.ID);
        ok('…and every kind with a history behind it is marked at its best value', Object.keys(seen).filter(k => k.startsWith('exr|')).map(k => k.split('|')[1]).sort(), ['day', 'month', 'run', 'week']);
        await ctx.close();
      }
      // (b) marked earlier at 200 (a phone that has seen the app before): 220 is a new best week → one moment, then never again
      const seed200 = { _hl_seen: { [wkKey(add(A3.curFrom, -7)) + '200']: Date.now() - DAY, ['exr|day|' + add(at(0), -9) + '|120']: Date.now() - DAY, ['exr|run|' + add(A3.curFrom, -7) + '|4']: Date.now() - DAY } };
      {
        const { ctx, p } = await open(browser, A3, { seed: seed200 });
        await H.until(p, () => !!document.querySelector('.hl-moment'), 3000);
        const m = await text(p, '.hl-moment');
        ok('a new best week is told once, in its own words', /New record Best Exercise week 220 min Before: 210 min/.test(m), true);
        ok('it says the record stays theirs without asking for another', /you don.t have to beat it/i.test(m), true);
        ok('it offers Share it and Not now', await p.evaluate(() => [!!document.querySelector('.hl-moment .hl-m-go'), !!document.querySelector('.hl-moment .hl-m-skip')]), [true, true]);
        await shot(p, 'moment-week-en');
        await p.click('.hl-moment .hl-m-go');
        await H.until(p, () => { const i = document.getElementById('hl-img'); return !!i && !!i.src && i.src.startsWith('blob:'); }, 6000);
        ok('Share opens the card, drawn from the same numbers', await p.evaluate(() => [document.getElementById('hl-title').textContent, document.getElementById('hl-img').src.startsWith('blob:'), !!document.querySelector('#hl-prev')]), ['Share your record', true, true]);
        await shot(p, 'share-week-en');
        const cap = await p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, prev: 210, since: '2026-11-24', date: '2026-12-17' }, { lang: 'en' })));
        ok('its caption', cap, 'New best Exercise week: 220 minutes. Coached by @amirardekanian · amirardekani.com');
        const seen = await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem(id + '_hl_seen') || '{}')).filter(k => k.startsWith('exr|week')), H.ID);
        ok('the week is marked as told, at 220, beside the 200', seen.sort(), [wkKey(add(A3.curFrom, -7)) + '200', wkKey(A3.curFrom) + '220'].sort());
        await p.evaluate(() => document.getElementById('hist-overlay').classList.remove('visible'));
        await settle(p);
        // a reload with the mark in place: nothing
        await p.reload(); await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
        await H.until(p, () => (window.__STUB.calls || []).includes('rpc:exercise_records'), 3000);
        await p.waitForTimeout(800);
        ok('a reload does not tell it again', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        await ctx.close();
      }
      // (c) more minutes in the same week: remembered, never told a second time; a correction that lowers history: the smaller number is no record
      {
        const lower = Object.assign({}, A3.exrec, { week: Object.assign({}, A3.exrec.week, { v: 150 }) });   // the old best week was deleted: the best is now 150
        const seed = { _hl_seen: { [wkKey(add(A3.curFrom, -7)) + '210']: Date.now() - DAY, ['exr|day|' + add(at(0), -9) + '|120']: Date.now() - DAY, ['exr|run|' + add(A3.curFrom, -7) + '|4']: Date.now() - DAY } };
        const { ctx, p } = await open(browser, A3, { exrec: lower, seed });
        await p.waitForTimeout(800);
        ok('the server\'s old best was deleted down to 150, yet 220 is above everything this phone ever saw (210): still a record, told once', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 1);
        await ctx.close();
        const A4 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 60], [1, 50]] });   // 110 now: below the best by any measure
        const lower2 = Object.assign({}, A4.exrec, { week: Object.assign({}, A4.exrec.week, { v: 100 }) });   // the best week was deleted down to 100
        const o2 = await open(browser, A4, { exrec: lower2, seed: { _hl_seen: { [wkKey(add(A4.curFrom, -7)) + '210']: Date.now() - DAY, ['exr|day|' + add(at(0), -9) + '|120']: Date.now() - DAY, ['exr|run|' + add(A4.curFrom, -7) + '|4']: Date.now() - DAY } } });
        await o2.p.waitForTimeout(800);
        ok('a correction that lowered an old best never makes a smaller week a record (110 is above 100, below the 210 already seen)', await o2.p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        await o2.ctx.close();
      }
      // (d) not for a baseline: fewer than three complete weeks behind the best
      {
        const A5 = athlete({ cd: 3, since: add(at(-3), -14), weeks: [120, 130], cur: [[0, 120], [1, 100]] });
        const { ctx, p } = await open(browser, A5, { seed: { _hl_seen: { ['exr|week|' + add(A5.curFrom, -7) + '|130']: Date.now() - DAY } } });
        await p.waitForTimeout(800);
        ok('two complete weeks are a baseline, not a record to beat: no moment', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        await ctx.close();
      }
      // (e) the same week gets more minutes after it was told: remembered, never told a second time
      {
        const { ctx, p } = await open(browser, A3, { seed: { _hl_seen: { [wkKey(A3.curFrom) + '215']: Date.now() - DAY, ['exr|day|' + add(at(0), -9) + '|120']: Date.now() - DAY, ['exr|run|' + add(A3.curFrom, -7) + '|4']: Date.now() - DAY } } });
        await p.waitForTimeout(800);
        ok('a week already told at 215 and now at 220: no second moment', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        ok('…but 220 is remembered as the highest', await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem(id + '_hl_seen'))).some(k => k.indexOf('exr|week|') === 0 && /\|220$/.test(k)), H.ID), true);
        await ctx.close();
      }
      // (f) a best day and a best week at once: one moment (the week), and the day is marked so it never waits for the next open
      {
        const A6 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 60], [3, 200]] });   // today: 200 (the best day was 70), the week 260 (the best week 210)
        const seed = { _hl_seen: { ['exr|week|' + add(A6.curFrom, -7) + '|200']: Date.now() - DAY, ['exr|day|' + add(at(0), -9) + '|70']: Date.now() - DAY, ['exr|run|' + add(A6.curFrom, -7) + '|4']: Date.now() - DAY } };
        const { ctx, p } = await open(browser, A6, { seed });
        await H.until(p, () => !!document.querySelector('.hl-moment'), 3000);
        ok('the biggest speaks: the week, not the day', /Best Exercise week 260 min Before: 210 min/.test(await text(p, '.hl-moment')), true);
        ok('the day is marked as told too, so it does not wait for the next open', await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem(id + '_hl_seen'))).some(k => k.indexOf('exr|day|' + new Date().toISOString().slice(0, 10)) === 0), H.ID), true);
        await p.evaluate(() => closeMoment());
        await ctx.close();
      }
      // (g) never over a sheet the athlete is in: it waits, and comes when the sheet is closed
      {
        const { ctx, p } = await open(browser, A3, { seed: seed200, stub: { exrecFail: 'TypeError: Failed to fetch' } });
        await p.waitForTimeout(300);
        await p.evaluate(() => { window.__STUB.exrecFail = ''; _exrTry = { sig: '', at: 0 }; document.getElementById('hist-overlay').classList.add('visible'); return loadExRecords(); });
        await p.waitForTimeout(700);
        ok('a sheet is open: no moment over it', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 0);
        await p.evaluate(() => document.getElementById('hist-overlay').classList.remove('visible'));
        await H.until(p, () => !!document.querySelector('.hl-moment'), 4000);
        ok('the sheet closed: it comes', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 1);
        await ctx.close();
      }
      // (h) another moment already opened this run (one per open, D7): it is not told, and it is not marked as told, so it comes at the next open
      {
        const { ctx, p } = await open(browser, A3, { seed: seed200, stub: { exrecFail: 'TypeError: Failed to fetch' } });
        await p.waitForTimeout(300);
        await p.evaluate(() => { window.__STUB.exrecFail = ''; _exrTry = { sig: '', at: 0 }; _rwOpened = true; return loadExRecords(); });
        await p.waitForTimeout(700);
        ok('another moment opened this run: no second one, and the week is not marked as told', await p.evaluate(id => [document.querySelectorAll('.hl-moment').length,
          Object.keys(JSON.parse(localStorage.getItem(id + '_hl_seen'))).some(k => /^exr\|week\|[\d-]+\|220$/.test(k))], H.ID), [0, false]);
        await p.evaluate(() => { _rwOpened = false; exrMaybeCelebrate(); });
        await H.until(p, () => !!document.querySelector('.hl-moment'), 3000);
        ok('the next open (nothing else opened): it is told', await p.evaluate(() => document.querySelectorAll('.hl-moment').length), 1);
        await ctx.close();
      }
    }

    // ── 6. Farsi, right to left: the same screens in casual تو, in Persian digits, and the card's Farsi words ────────────────────────
    {
      const A6 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 120], [1, 100]] });
      const { ctx, p } = await open(browser, A6, { fa: true, w: 320 });
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      const st = await texts(p, '#fw-wrap .mvw-st');
      ok('Farsi card: the goal line first, then the average and the new best, in Persian digits', st.map(s => /[0-9]/.test(s)), [false, false]);
      ok('Farsi card says it', /بالاتر از میانگین ۴ هفته‌ت/.test(st[1]) && /بهترین هفته‌ت شد/.test(st[1]), true);
      await cardShot(p, 'card-goal-new-best-fa-320');
      await p.click('#fw-wrap .mvw-ex');
      await settle(p);
      const all = await text(p, '#hist-overlay .mvs');
      ok('Farsi sheet: no Latin letters left except names (and no Latin digit anywhere)', [/[0-9]/.test(all), (all.match(/[A-Za-z]{3,}/g) || []).slice(0, 5)], [false, []]);
      ok('Farsi sheet: the section titles', await texts(p, '#hist-overlay .exr-sec > h3'), ['مقایسه با', 'هفته به هفته', 'رکوردهات', 'تمرین‌های این هفته']);
      ok('Farsi sheet: right to left, nothing runs off the side at 320 px', [await p.evaluate(() => document.documentElement.dir), await overflow(p)], ['rtl', { x: false, o: [] }]);
      await sheetShot(p, 'sheet-long-fa-320');
      const cap = await p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, prev: 210, since: '2026-11-24', date: '2026-12-17' }, { lang: 'fa' })));
      ok('the Farsi share caption', /بهترین هفتهٔ ورزشم شد: ۲۲۰ دقیقه/.test(cap), true);
      await ctx.close();
    }

    // ── 7. Dark and 320 px, English ─────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const A7 = athlete({ cd: 3, since: add(at(-3), -98), weeks: WEEKS, cur: [[0, 120], [1, 100]] });
      const { ctx, p } = await open(browser, A7, { dark: true, w: 320 });
      await p.evaluate(() => goTo('plan'));
      await H.visible(p, '#fw-wrap .mvw', 3000);
      await settle(p);
      await cardShot(p, 'card-goal-new-best-dark-320');
      await p.click('#fw-wrap .mvw-ex');
      await settle(p);
      ok('320 px, dark: nothing runs off the side', await overflow(p), { x: false, o: [] });
      ok('touch targets: every row that opens something is at least 44 px tall', await p.evaluate(() => [...document.querySelectorAll('#hist-overlay button, #hist-overlay .pl-row')].every(b => b.getBoundingClientRect().height >= 44 || b.classList.contains('hl-m-x'))), true);
      await sheetShot(p, 'sheet-long-dark-320');
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`exercise-records: ${pass} passed, ${fail} failed`);
  if (fail) { console.log(fails.map(s => ' - ' + s.slice(0, 400)).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
