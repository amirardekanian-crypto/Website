// Exercise personal records and self-comparison in the athlete app (stage171, Amir and Codex, 2026-12-17): node scripts/headless/exercise-records.js [--shots <dir>]
//
// The Exercise row's ONE line after the goal (a new best, else how close the best is, else the four-week average), the Exercise sheet as it was with one
// door, "Records and progress" (this week against last week's same days, the average and the best complete week; the week-by-week chart with the goal;
// the records with their dates and where the history starts), and sharing a record on a tap. Nothing is celebrated by itself. Synthetic athletes only: the server's answer is made by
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
function athlete({ cd = 3, weeks = [], cur = [], since, start = '2026-11-24', cycles, days: extra, est = [] }) {
  const curFrom = at(-cd), days = {}, items = [];
  const put = (d, v, ref) => { days[d] = (days[d] || 0) + v; items.push({ day: d, src: 'plan', ref, kind: 'gym', mins: Math.round(v / 1.25), met: 5, m: v, cr: 0, on: false, rate: 15, in: null }); };
  weeks.forEach((tot, i) => {
    const from = add(curFrom, -7 * (weeks.length - i));
    if (!tot) return;
    const a = Math.floor(tot / 3 / 5) * 5;
    [a, a, tot - 2 * a].forEach((v, k) => put(add(from, k * 2), v, 'p|' + i + '|' + k));
  });
  Object.entries(extra || {}).forEach(([d, v], k) => put(d, v, 'p|x|' + k));
  cur.forEach(([off, v], k) => put(add(curFrom, off), v, 'p|cur|' + k));
  // the athlete's one cycle, laid so that its weeks start on the card's week start (cycles: given for a change of weekday)
  const cyc = cycles || [{ start: add(curFrom, -7 * (weeks.length + 6)), end: add(curFrom, 7 * 12 - 1) }];
  const from = since || start;
  const R = M.records(Object.fromEntries(Object.entries(days).filter(([d]) => d >= from)), { from, today: TODAY, goal: 150, cycles: cyc });
  const exrec = Object.assign({ v: 2, start, goal: 150, est }, R);   // est: the days that hold a programme session with no minutes of its own (the server's flag)
  const cf = R.cur.from, fwWeeks = [];
  for (let i = 4; i >= 1; i--) fwWeeks.push({ w: 5 - i, from: add(cf, -7 * i), to: add(cf, -7 * i + 6), plan: 3, done: 1, held: false, now: false, days: [], move: { total: 0, xp: 0 } });
  fwWeeks.push({ w: 5, from: cf, to: add(cf, 6), plan: 3, done: 1, held: false, now: true, days: [], move: { total: 0, xp: 0 } });
  const fw = { n: 2, from: fwWeeks[0].from, to: add(cf, 6), current: true, move: { line: 300, mark: 150, xp: 150, est: { per: 4, met_floor: 3 } }, weeks: fwWeeks, acts: [],
    mvc: { from: at(-400), share: 0.5, goal: 150, per: 4, floor: 3, pref: false, rates: { gym: 15, tennis: 73 }, days: [], items } };
  return { fw, exrec, days, curFrom: cf };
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

const dn = iso => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(iso + 'T00:00:00Z').getUTCDay()];
const dm = iso => (+iso.slice(8)) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+iso.slice(5, 7) - 1];
const WEEKS = [160, 170, 150, 140, 200, 150, 150, 155, 0, 210, 210, 90, 150, 120];   // 14 complete weeks (the same shape the SQL check uses)
const LONG = o => athlete(Object.assign({ cd: 3, since: add(at(-3), -98), weeks: WEEKS }, o));
const goPlan = async p => { await p.evaluate(() => goTo('plan')); await H.visible(p, '#fw-wrap .mvw', 3000); await settle(p); };
const openSheet = async p => { await p.click('#fw-wrap .mvw-ex'); await settle(p); };
const openRecords = async p => { await openSheet(p); await p.click('#hist-overlay .mvs-door'); await settle(p); };
const cardLines = p => p.evaluate(() => [...document.querySelectorAll('#fw-wrap .mvw-xr > *')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. A long history, the goal reached and a new best ───────────────────────────────────────────────────────────────────────
    const A = LONG({ cur: [[0, 120], [1, 100]] });   // 220 this week; the best complete week is 210
    {
      const { ctx, p } = await open(browser, A);
      await goPlan(p);
      ok('Exercise this week: 220 of 150, the goal line unchanged', await text(p, '#fw-wrap .mvw-ex .mvw-rv'), '220 / 150 min');
      ok('the goal line is first and kept', (await texts(p, '#fw-wrap .mvw-st'))[0], 'Goal reached · 70 min over');
      ok('after the goal: ONE line, the new best', await cardLines(p), ['You beat your best week by 10 min']);
      await cardShot(p, 'card-goal-new-best');
      await openSheet(p);
      ok('the Exercise sheet is as it was: the number, the status, what counted, Add activity', await p.evaluate(() => [!!document.querySelector('#hist-overlay .mvs-big'), !!document.querySelector('#hist-overlay .mvs-st'),
        document.querySelectorAll('#hist-overlay .pl-row.mvs-row').length, !!document.querySelector('#hist-overlay .mvs-go.b-main')]), [true, true, 2, true]);
      ok('…with none of the new sections in it, and one door to them', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-sec').length, [...document.querySelectorAll('#hist-overlay .mvs-door')].map(e => e.innerText.replace(/\s+/g, ' ').trim())]), [0, ['Records and progress ›']]);
      await sheetShot(p, 'sheet-exercise-en');
      ok('the day shortcuts still open the day', await p.evaluate(() => /openFiveWeeksDay/.test(document.querySelector('#hist-overlay .pl-row.mvs-row').getAttribute('onclick'))), true);
      await p.click('#hist-overlay .mvs-door');
      await settle(p);
      ok('Records and progress opens', await text(p, '#hist-overlay .readiness-title'), 'Records and progress');
      const rows = await texts(p, '#hist-overlay .exr-row');
      ok('last week, same days: what it was and where this week stands', rows[0], `Last week, same days ${dn(add(A.curFrom, -7))} to ${dn(add(A.curFrom, -5))} 80 min 140 min more than last week`);
      ok('the four-week average row', rows[1], 'Your 4-week average Complete weeks only 143 min 77 min above your average');
      ok('the best complete week row: the earlier of the two tied weeks', rows[2], `Best complete week Week of ${dm(add(A.curFrom, -35))} 210 min This week: 10 min more`);
      ok('the chart: 12 weeks and the goal line, this week in the Exercise colour', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-b').length, document.querySelectorAll('#hist-overlay .exr-gl').length, document.querySelectorAll('#hist-overlay .exr-b.is-now').length]), [12, 1, 1]);
      ok('the chart is hidden from a screen reader and has a list instead', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-sec .sr-only li').length, document.querySelector('#hist-overlay .exr-ch').getAttribute('aria-hidden')]), [12, 'true']);
      const rec = await texts(p, '#hist-overlay .exr-sec:nth-of-type(3) .mvs-kv');
      ok('records: six rows in this order', rec.map(r => r.replace(/\s.*$/, '').length > 0 ? r.split(/ \d| –/)[0].replace(/ \d{1,2} [A-Z][a-z]{2}.*$/, '') : r).map(r => r.replace(/ (This|Week|Oct|Nov|Dec|Sep|Since|After|Once).*$/, '')),
        ['Best day', 'Best week', 'Best month', 'Weeks you reached', 'Most weeks in a row at your goal', 'Exercise minutes in all']);
      const mo = A.exrec.month.d, mRange = `${dm(mo)} to ${dm(ymd(new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5, 7), 0))))}`;
      ok('a month is its exact dates, never named: the best month, and the month so far', [rec[2].replace(/\s+/g, ' ')], [`Best month ${mRange} ${Math.round(A.exrec.month.v).toLocaleString('en-US')} min`]);
      ok('the best week is this one, so far; the weeks at the goal count it', [rec[1].replace(/\s+/g, ' '), rec[3].replace(/^Weeks you reached 150\s*/, '')], ['Best week This week so far 220 min', String(A.exrec.qual + 1)]);
      ok('records say where the history starts', /Records count from \d{1,2} [A-Z][a-z]{2} \d{4}\. Earlier weeks are left out/.test(await text(p, '#hist-overlay .exr-sec:nth-of-type(3) .mvs-note')), true);
      ok('the goal is a goal, not a limit', /More is fine when you feel good, and rest weeks are part of training/.test(await text(p, '#hist-overlay .exr-sec:nth-of-type(3)')), true);
      ok('sharing offers a week, a day, a month and a run: each has its minimum history behind it', await p.evaluate(() => exrSpecs(exrView()).map(x => x.what)), ['week', 'day', 'month', 'run']);
      await sheetShot(p, 'records-en');
      ok('no horizontal overflow (390 px)', await overflow(p), { x: false, o: [] });
      // Back returns to the Exercise sheet with Add activity
      await p.click('#hist-overlay .mvs-go.b-second');
      await settle(p);
      ok('Back returns to the Exercise sheet', await text(p, '#hist-overlay .readiness-title'), 'Exercise minutes');
      // Sharing, on a tap
      await p.click('#hist-overlay .mvs-door'); await settle(p);
      await p.click('#hist-overlay .mvs-go.b-main'); 
      await H.until(p, () => { const i = document.getElementById('hl-img'); return !!i && !!i.src && i.src.startsWith('blob:'); }, 6000);
      ok('Share a record opens the card, drawn from the same numbers', await p.evaluate(() => [document.getElementById('hl-title').textContent, document.getElementById('hl-img').src.startsWith('blob:'), document.querySelectorAll('.hl-pick [role=radio]').length >= 3]), ['Share your record', true, true]);
      await shot(p, 'share-record-en');
      ok('its caption', await p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, since: '2026-11-24', date: '2026-12-17' }, { lang: 'en' }))), 'My best Exercise week: 220 minutes. Coached by @amirardekanian · amirardekani.com');
      ok('nothing was told by itself, and nothing was marked', await p.evaluate(id => [document.querySelectorAll('.hl-moment').length, typeof exrMaybeCelebrate, Object.keys(JSON.parse(localStorage.getItem(id + '_hl_seen') || '{}')).filter(k => k.indexOf('exr|') === 0).length], H.ID), [0, 'undefined', 0]);
      ok('no page error', p.errs, []);
      await ctx.close();
    }

    // ── 2. After the goal: ONE line, in order: a new best, how close the best is, the average ───────────────────────────────────────
    {
      const one = async (cur, weeks, want, label, wk) => {
        const B = wk ? athlete({ cd: 3, since: add(at(-3), -7 * weeks.length), weeks, cur }) : LONG({ cur });
        const o = await open(browser, B); await goPlan(o.p);
        ok(label, await cardLines(o.p), want);
        await o.ctx.close();
      };
      await one([[0, 60], [1, 50]], null, [], 'under the goal: nothing after the goal line', false);
      await one([[0, 100], [1, 110]], null, ['You matched your best week'], 'level with the best week (210)', false);
      await one([[0, 90], [1, 100]], null, ['Just 20 min to your best week'], '20 under the best week: how close', false);
      await one([[0, 80], [1, 80]], null, ['Above your 4-week average'], '50 under the best week is not close: the average, beaten (160 > 143)', false);
      await one([[0, 80], [1, 70]], [300, 310, 320, 330], [], 'reached, but far from the best week and under the average: no line at all', true);
    }

    // ── 3. A new athlete: nothing is called a record that has nothing behind it ─────────────────────────────────────────────────────
    {
      const S = athlete({ cd: 3, since: at(-5), weeks: [], cur: [[0, 90], [1, 80]] });
      const { ctx, p } = await open(browser, S);
      await goPlan(p);
      ok('the goal is reached, and that is all the card says', [await text(p, '#fw-wrap .mvw-st'), await cardLines(p)], ['Goal reached · 20 min over', []]);
      await openRecords(p);
      ok('they say when each comes', await texts(p, '#hist-overlay .exr-row'), ['Last week, same days Once this week has a few days –', 'Your average After 2 full weeks –', 'Best complete week After your first full week –']);
      ok('the chart says when it starts', await text(p, '#hist-overlay .exr-sec:nth-of-type(2) .mvs-note'), 'Your chart starts after your first full week.');
      const t = await text(p, '#hist-overlay .exr-sec:nth-of-type(3)');
      ok('their own first day is where the records start, said that way', /Records count from the day you started: /.test(t), true);
      ok('best month waits for a full month', /Best month After your first full month –/.test(t), true);
      ok('a first baseline is not something to share: no Share a record', [await p.evaluate(() => exrSpecs(exrView()).length), await p.evaluate(() => document.querySelectorAll('#hist-overlay .mvs-go.b-main').length)], [0, 0]);
      await sheetShot(p, 'records-new-athlete-en');
      await ctx.close();
    }

    // 3b. Two complete weeks and three weeks of days: a day can be a record, a week cannot yet
    {
      const S2 = athlete({ cd: 3, since: add(at(-3), -14), weeks: [120, 130], cur: [[0, 120], [1, 100]] });
      const { ctx, p } = await open(browser, S2);
      await goPlan(p);
      ok('two complete weeks: nothing is called a best week on the card', await cardLines(p), ['Above your 2-week average']);
      await openRecords(p);
      ok('…and only the day is offered for sharing (14 days of history), not the week, the month or a run', await p.evaluate(() => exrSpecs(exrView()).map(x => x.what)), ['day']);
      await ctx.close();
    }

    // ── 4. No stage171, another week, offline ────────────────────────────────────────────────────────────────────────────────────────
    {
      const A2 = LONG({ cur: [[0, 120], [1, 100]] });
      const { ctx, p } = await open(browser, A2, { noExrec: true });
      await goPlan(p);
      ok('without stage171: the card is as it was', [await texts(p, '#fw-wrap .mvw-st'), await cardLines(p)], [['Goal reached · 70 min over'], []]);
      await openSheet(p);
      ok('without stage171: the sheet is as it was, no door', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .mvs-door').length, document.querySelectorAll('#hist-overlay .pl-row').length, !!document.querySelector('#hist-overlay .mvs-go')]), [0, 2, true]);
      await ctx.close();
      const wrong = Object.assign({}, A2.exrec, { cur: { from: add(A2.exrec.cur.from, 1), to: add(A2.exrec.cur.to, 1) } });   // the server's week is not the card's week: no week is compared with another
      const o2 = await open(browser, A2, { exrec: wrong });
      await goPlan(o2.p);
      ok('another week: no line on the card', await cardLines(o2.p), []);
      await openRecords(o2.p);
      ok('…and no comparison rows or chart, but the records that do not depend on it', await o2.p.evaluate(() => [document.querySelectorAll('#hist-overlay .exr-row').length, document.querySelectorAll('#hist-overlay .exr-ch').length, document.querySelectorAll('#hist-overlay .mvs-kv').length > 0]), [0, 0, true]);
      await o2.ctx.close();
      const o3 = await open(browser, A2, { stub: { exrecFail: 'TypeError: Failed to fetch' } });
      await goPlan(o3.p);
      ok('offline with no copy: the card is as it was, no error', [await cardLines(o3.p), o3.p.errs], [[], []]);
      await o3.ctx.close();
    }

    // ── 4b. Records that rest on a session with no minutes say "Estimated"; nothing else does ─────────────────────────────────────────
    {
      const EST = LONG({ cur: [[0, 120], [1, 100]], est: [] });
      const estDays = [add(EST.curFrom, -35 + 2), add(EST.curFrom, -7 + 2), add(EST.curFrom, 1)];   // inside the best complete week, last week's first days, and this week
      const E = LONG({ cur: [[0, 120], [1, 100]], est: estDays });
      const lab = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#hist-overlay .exr-row, #hist-overlay .exr-sec:nth-of-type(3) .mvs-kv')].map(r => [r.querySelector('span').childNodes[0].textContent.trim(), !!r.querySelector('.exr-est')])));
      const { ctx, p } = await open(browser, E);
      await goPlan(p); await openRecords(p);
      const l = await lab(p);
      ok('estimated: the comparison rows that include those days say so', [l['Last week, same days'], l['Your 4-week average'], l['Best complete week']], [true, true, true]);
      ok('estimated: the best week (this one, with an estimated day), the minutes in all and the weeks at the goal say so; the best day (no estimated day) does not', [l['Best week'], l['Exercise minutes in all'], l['Best day']], [true, true, false]);
      ok('estimated: sharing carries it, per record (the run of weeks 5 to 8 holds no estimated day)', await p.evaluate(() => exrSpecs(exrView()).map(x => [x.what, x.est])), [['week', true], ['day', false], ['month', false], ['run', false]]);
      ok('estimated: the caption says it', await p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, since: '2026-11-24', date: '2026-12-17', est: true }, { lang: 'en' }))), 'My best Exercise week: 220 minutes (estimated). Coached by @amirardekanian · amirardekani.com');
      await sheetShot(p, 'records-estimated-en');
      await ctx.close();
      const o = await open(browser, LONG({ cur: [[0, 120], [1, 100]] }));
      await goPlan(o.p); await openRecords(o.p);
      ok('no estimated session: no label anywhere', await o.p.evaluate(() => document.querySelectorAll('#hist-overlay .exr-est').length), 0);
      await o.ctx.close();
      const f = await open(browser, E, { fa: true, w: 320 });
      await goPlan(f.p); await openRecords(f.p);
      ok('Farsi: the label is «تقریبی»', await f.p.evaluate(() => [...new Set([...document.querySelectorAll('#hist-overlay .exr-est')].map(e => e.textContent.trim()))]), ['تقریبی']);
      ok('Farsi: the share caption', await f.p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, since: '2026-11-24', date: '2026-12-17', est: true }, { lang: 'fa' }))), 'بهترین هفتهٔ ورزشم: ۲۲۰ دقیقه (تقریبی). مربی: @amirardekanian · amirardekani.com');
      await sheetShot(f.p, 'records-estimated-fa-320');
      if (SHOTS) {
        const b64 = await f.p.evaluate(() => hlLib().then(SC => SC.toBlob(exrSpecs(exrView())[0], { size: 'story', lang: 'fa', weights: true }).then(b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }))));
        fs.writeFileSync(path.join(SHOTS, 'share-card-fa-estimated-full.png'), Buffer.from(b64, 'base64'));
      }
      await f.ctx.close();
    }

    // ── 4c. Estimate labels at the boundaries (Codex, 2026-12-17) ───────────────────────────────────────────────────────────────────────
    {
      const labels = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#hist-overlay .exr-row, #hist-overlay .exr-sec:nth-of-type(3) .mvs-kv')].map(r => [r.querySelector('span').childNodes[0].textContent.trim(), !!r.querySelector('.exr-est')])));
      const records = async (a, o) => { const x = await open(browser, a, o); await goPlan(x.p); await openRecords(x.p); const l = await labels(x.p); await x.ctx.close(); return l; };
      const lineOf = async (a, o) => { const x = await open(browser, a, o); await goPlan(x.p); const l = await cardLines(x.p); await x.ctx.close(); return l; };
      // (1) a month is its own days to its real last day: 30-day November and February, never "start + 30"
      for (const [m, last, next] of [['2026-11-01', '2026-11-30', '2026-12-01'], ['2027-02-01', '2027-02-28', '2027-03-01'], ['2026-10-01', '2026-10-31', '2026-11-01']]) {
        const base = LONG({ cur: [[0, 120], [1, 100]] });
        const mk = est => Object.assign({}, base, { exrec: Object.assign({}, base.exrec, { month: { v: 99999, d: m, n: 3 }, est }) });
        ok(`month ${m}: an estimated day on its last day (${last}) is in it`, (await records(mk([last])))['Best month'], true);
        ok(`month ${m}: an estimated day on the next month's 1st (${next}) is not`, (await records(mk([next])))['Best month'], false);
        ok(`month ${m}: the day before it is not`, (await records(mk([add(m, -1)])))['Best month'], false);
      }
      // (2) the average counts only the weeks that contribute: a gap between two cycles is no week
      {
        const T2 = at(-9), M0 = add(T2, -45), C1 = { start: M0, end: add(M0, 41) }, C2 = { start: T2, end: add(T2, 41) };
        const d = {};
        [100, 160, 150, 170, 90, 200].forEach((tot, w) => { d[add(M0, w * 7)] = tot / 2; d[add(M0, w * 7 + 3)] = tot / 2; });
        [add(T2, -3), add(T2, -2), add(T2, -1)].forEach(x => { d[x] = 30; });
        d[add(T2, 1)] = 80; d[add(T2, 5)] = 70;
        const X = est => athlete({ cd: 2, since: M0, weeks: [], cur: [[0, 80]], cycles: [C1, C2], days: d, est });
        const gap = await records(X([add(T2, -2)]));
        ok('gap: an estimated day in the 3 days between cycles marks no comparison (no week holds it)', [gap['Your 4-week average'], gap['Best complete week'], gap['Last week, same days']], [false, false, false]);
        ok('gap: …but the minutes in all hold it', gap['Exercise minutes in all'], true);
        const inW = await records(X([add(T2, 1)]));
        ok('contributing week: a day in cycle 2\'s first week marks the average and last week\'s same days, not the best week (cycle 1\'s)', [inW['Your 4-week average'], inW['Last week, same days'], inW['Best complete week']], [true, true, false]);
        const oldW = await records(X([add(M0, 0)]));   // cycle 1's first week: older than the four weeks the average uses
        ok('an older week outside the four: marks neither the average nor the same days', [oldW['Your 4-week average'], oldW['Last week, same days']], [false, false]);
      }
      // (3) both sides: this week is the other side of every comparison with a past week
      {
        const A = LONG({ cur: [[0, 120], [1, 100]] });
        const thisWk = await records(LONG({ cur: [[0, 120], [1, 100]], est: [add(A.curFrom, 1)] }));
        ok('only this week is estimated: the same-days, average and best rows all say so (and nothing else in the past does)', [thisWk['Last week, same days'], thisWk['Your 4-week average'], thisWk['Best complete week'], thisWk['Best day']], [true, true, true, false]);
      }
      // (4) weeks at the goal: the server's whole-history flag, not the 16 weeks the phone holds
      {
        const base = LONG({ cur: [[0, 120], [1, 100]] });
        const withFlag = f => Object.assign({}, base, { exrec: Object.assign({}, base.exrec, { qual_est: f, est: [] }) });
        ok('weeks at the goal: the server says an old qualifying week was estimated: labelled, though no recent week is', (await records(withFlag(true)))['Weeks you reached 150'], true);
        ok('…and not when it says no', (await records(withFlag(false)))['Weeks you reached 150'], false);
      }
      // (5) the compact line: no definitive claim when either result is estimated
      {
        const inCur = [add(LONG({}).curFrom, 1)], inBest = [add(LONG({}).curFrom, -35 + 2)], inAvg = [add(LONG({}).curFrom, -7 + 2)];
        ok('a new best, this week estimated: "About", never "You beat"', await lineOf(LONG({ cur: [[0, 120], [1, 100]], est: inCur })), ['About 10 min more than your best week']);
        ok('a new best, the best week estimated: the same', await lineOf(LONG({ cur: [[0, 120], [1, 100]], est: inBest })), ['About 10 min more than your best week']);
        ok('level with the best, estimated', await lineOf(LONG({ cur: [[0, 100], [1, 110]], est: inCur })), ['About level with your best week']);
        ok('close to the best, estimated', await lineOf(LONG({ cur: [[0, 90], [1, 100]], est: inCur })), ['About 20 min from your best week']);
        ok('the average beaten, this week estimated', await lineOf(LONG({ cur: [[0, 80], [1, 80]], est: inCur })), ['Likely above your 4-week average']);
        ok('the average beaten, a week of the average estimated', await lineOf(LONG({ cur: [[0, 80], [1, 80]], est: inAvg })), ['Likely above your 4-week average']);
        ok('nothing estimated that either side holds (a day in an older, unrelated week): the claims stand', await lineOf(LONG({ cur: [[0, 120], [1, 100]], est: [add(LONG({}).curFrom, -7 * 12 + 1)] })), ['You beat your best week by 10 min']);
        const fa = await open(browser, LONG({ cur: [[0, 120], [1, 100]], est: inCur }), { fa: true, w: 320 });
        await goPlan(fa.p);
        ok('Farsi: حدود ۱۰ دقیقه بیشتر از رکورد هفتگی‌ت', await cardLines(fa.p), ['حدود ۱۰ دقیقه بیشتر از رکورد هفتگی‌ت']);
        await cardShot(fa.p, 'card-estimated-new-best-fa-320');
        await fa.ctx.close();
        const f2 = await open(browser, LONG({ cur: [[0, 90], [1, 100]], est: inCur }), { fa: true, w: 320 }); await goPlan(f2.p);
        ok('Farsi: close to the best, estimated', await cardLines(f2.p), ['حدود ۲۰ دقیقه تا رکورد هفتگی‌ت مونده']); await f2.ctx.close();
        const f3 = await open(browser, LONG({ cur: [[0, 100], [1, 110]], est: inCur }), { fa: true, w: 320 }); await goPlan(f3.p);
        ok('Farsi: level, estimated', await cardLines(f3.p), ['تقریباً هم‌اندازهٔ رکورد هفتگی‌ته']); await f3.ctx.close();
        const f4 = await open(browser, LONG({ cur: [[0, 80], [1, 80]], est: inCur }), { fa: true, w: 320 }); await goPlan(f4.p);
        ok('Farsi: the average, estimated', await cardLines(f4.p), ['احتمالاً بالاتر از میانگین ۴ هفته‌ت']); await f4.ctx.close();
      }
    }

    // ── 5. A later cycle starts on another weekday: the weeks before it keep their own ───────────────────────────────────────────────
    {
      const T2 = at(-2), M0 = add(T2, -45), C1 = { start: M0, end: add(M0, 41) }, C2 = { start: T2, end: add(T2, 41) };
      const d = {};
      [100, 160, 150, 170, 90, 200].forEach((tot, w) => { d[add(M0, w * 7)] = tot / 2; d[add(M0, w * 7 + 3)] = tot / 2; });
      [add(T2, -3), add(T2, -2), add(T2, -1)].forEach(x => { d[x] = 30; });   // the three days between the cycles
      const X = athlete({ cd: 2, since: M0, weeks: [], cur: [[0, 80], [1, 70]], cycles: [C1, C2], days: d });
      const { ctx, p } = await open(browser, X);
      await goPlan(p);
      ok('the card\'s week is the new cycle\'s (it starts on its own weekday)', X.exrec.cur.from, T2);
      ok('goal reached; the average (153) is not beaten and the best week (200) is far: no line', await cardLines(p), []);
      await openRecords(p);
      const rows = await texts(p, '#hist-overlay .exr-row');
      ok('the week before is a short block between the cycles, so it is not "last week": no same-days row', rows[0], 'Last week, same days Once this week has a few days –');
      ok('the average is cycle 1\'s last four weeks', rows[1], 'Your 4-week average Complete weeks only 153 min 3 min to your average');
      ok('the best complete week is cycle 1\'s sixth, from its own Monday', rows[2], `Best complete week Week of ${dm(add(M0, 35))} 200 min 50 min to your best`);
      ok('the chart: cycle 1\'s six weeks, then this week; the gap is not a bar', await p.evaluate(() => document.querySelectorAll('#hist-overlay .exr-b').length), 7);
      ok('the chart starts on cycle 1\'s first Monday', await text(p, '#hist-overlay .exr-ax span'), dm(M0));
      await ctx.close();
    }

    // ── 6. Farsi, right to left, 320 px ──────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser, A, { fa: true, w: 320 });
      await goPlan(p);
      ok('Farsi card: Codex\'s line', await cardLines(p), ['رکورد هفتگی‌ت رو ۱۰ دقیقه بهتر کردی']);
      await cardShot(p, 'card-goal-new-best-fa-320');
      await openSheet(p);
      ok('Farsi Exercise sheet: the door', await p.evaluate(() => document.querySelector('#hist-overlay .mvs-door').innerText.replace(/[›‹\s]+$/, '').trim()), 'رکوردها و پیشرفت');
      await sheetShot(p, 'sheet-exercise-fa-320');
      await p.click('#hist-overlay .mvs-door'); await settle(p);
      ok('Farsi records: the title, and Codex\'s most-weeks-in-a-row label', [await text(p, '#hist-overlay .readiness-title'), (await text(p, '#hist-overlay .exr-sec:nth-of-type(3)')).indexOf('بیشترین هفته‌های متوالی با رسیدن به هدف') >= 0], ['رکوردها و پیشرفت', true]);
      const all = await text(p, '#hist-overlay .mvs');
      ok('Farsi records: no Latin letters left and no Latin digit anywhere', [/[0-9]/.test(all), (all.match(/[A-Za-z]{3,}/g) || []).slice(0, 5)], [false, []]);
      const fr = (await texts(p, '#hist-overlay .exr-row')).concat(await texts(p, '#hist-overlay .exr-sec:nth-of-type(3) .mvs-kv'));
      ok('Farsi: Codex\'s comparison words', [fr[0], fr[1]].map(x => x.replace(/^.*?دقیقه /, '')), ['۱۴۰ دقیقه بیشتر از هفتهٔ پیش', '۷۷ دقیقه بیشتر از میانگین']);
      ok('Farsi: Codex\'s two record labels', [fr.find(x => /^هفته‌هایی که/.test(x)).replace(/\s+\S+$/, ''), /^بیشترین هفته‌های متوالی با رسیدن به هدف/.test(fr.find(x => /^بیشترین/.test(x)))], ['هفته‌هایی که به هدف ۱۵۰ دقیقه‌ای رسیدی', true]);
      ok('Farsi: the best-week row says how far ahead this week is', /این هفته ۱۰ دقیقه بیشتر$/.test(fr[2]), true);
      const fm = fr.find(x => /^بهترین ماه/.test(x));
      ok('Farsi: the best month is dated by its exact days (two Shamsi months), never named with a year', [/ تا /.test(fm), /[۰-۹]{4}/.test(fm)], [true, false]);
      ok('Farsi records: grouped numbers use the Persian separator, never a Latin comma', /,/.test(all), false);
      ok('Farsi records: the section titles', await texts(p, '#hist-overlay .exr-sec > h3'), ['مقایسه با', 'هفته به هفته', 'رکوردهات']);
      ok('Farsi records: right to left, nothing runs off the side at 320 px', [await p.evaluate(() => document.documentElement.dir), await overflow(p)], ['rtl', { x: false, o: [] }]);
      await sheetShot(p, 'records-fa-320');
      if (SHOTS) {   // the whole of the sheet in one picture, and the card itself at full size (1080 × 1920), as it is shared
        await p.setViewportSize({ width: 320, height: 2300 }); await p.waitForTimeout(400);
        await p.screenshot({ path: path.join(SHOTS, 'records-fa-320-full.png') });
        await p.setViewportSize({ width: 320, height: 844 }); await p.waitForTimeout(300);
      }
      await p.click('#hist-overlay .mvs-go.b-main');
      await H.until(p, () => { const i = document.getElementById('hl-img'); return !!i && !!i.src && i.src.startsWith('blob:'); }, 6000);
      await shot(p, 'share-record-fa-320');
      if (SHOTS) {
        const b64 = await p.evaluate(() => hlLib().then(SC => SC.toBlob(exrSpecs(exrView())[0], { size: 'story', lang: 'fa', weights: true }).then(b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(b); }))));
        fs.writeFileSync(path.join(SHOTS, 'share-card-fa-full.png'), Buffer.from(b64, 'base64'));
        const b64r = await p.evaluate(() => hlLib().then(SC => SC.toBlob(exrSpecs(exrView()).find(x => x.what === 'run'), { size: 'story', lang: 'fa', weights: true }).then(b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(b); }))));
        fs.writeFileSync(path.join(SHOTS, 'share-card-fa-run-full.png'), Buffer.from(b64r, 'base64'));
      }
      ok('the Farsi share caption', /بهترین هفتهٔ ورزشم: ۲۲۰ دقیقه/.test(await p.evaluate(() => hlLib().then(SC => SC.caption({ kind: 'exrec', what: 'week', value: 220, since: '2026-11-24', date: '2026-12-17' }, { lang: 'fa' })))), true);
      await ctx.close();
      const B = LONG({ cur: [[0, 90], [1, 100]] });
      const o = await open(browser, B, { fa: true, w: 320 });
      await goPlan(o.p);
      ok('Farsi card: Codex\'s closeness line', await cardLines(o.p), ['فقط ۲۰ دقیقه تا رکورد هفتگی‌ت مونده']);
      await cardShot(o.p, 'card-goal-close-fa-320');
      await o.ctx.close();
      const C = LONG({ cur: [[0, 80], [1, 80]] });
      const o2 = await open(browser, C, { fa: true, w: 320 });
      await goPlan(o2.p);
      ok('Farsi card: the average line', await cardLines(o2.p), ['بالاتر از میانگین ۴ هفته‌ت']);
      await o2.ctx.close();
    }

    // ── 7. Dark and 320 px, English ──────────────────────────────────────────────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser, A, { dark: true, w: 320 });
      await goPlan(p);
      await cardShot(p, 'card-goal-new-best-dark-320');
      await openSheet(p);
      await sheetShot(p, 'sheet-exercise-dark-320');
      await p.click('#hist-overlay .mvs-door'); await settle(p);
      ok('320 px, dark: nothing runs off the side', await overflow(p), { x: false, o: [] });
      ok('touch targets: every button is at least 44 px tall', await p.evaluate(() => [...document.querySelectorAll('#hist-overlay button, #hist-overlay .pl-row')].every(b => b.getBoundingClientRect().height >= 44)), true);
      await sheetShot(p, 'records-dark-320');
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`exercise-records: ${pass} passed, ${fail} failed`);
  if (fail) { console.log(fails.map(s => ' - ' + s.slice(0, 400)).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
