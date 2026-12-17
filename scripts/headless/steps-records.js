// Steps records, comparisons and progress since starting coaching (Amir and Codex, 2026-12-17; local): node scripts/headless/steps-records.js [--out <dir for screenshots>]
//
// The arithmetic is held to synthetic athletes by scripts/steps-records/test.js and the server's side by scripts/steps-records/sql-check.mjs; this is the
// SCREEN: the Steps sheet's comparison card and its one message after the goal, the best-day moment (once a day, never retroactive, never from a correction,
// no XP), the records sheet and its coverage, progress since starting coaching, the trends, a server without stage172 (the goal-day records left out, never
// zero), Farsi (right to left, Persian digits, no English left over), and 320 and 390 px in both themes with no sideways scroll.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE; never port 8765 on this PC).
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const DAY = 86400000;
const at = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);   // the pages here run in UTC
const TODAY = at(0);
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };

// A made-up athlete with 120 days: a weekly rhythm, a missing day every 11th, a typed 0, one big day 30 days ago (21,000).
const longLog = () => {
  const l = {};
  for (let i = 120; i >= 1; i--) {
    if (i % 11 === 0) continue;                       // never typed: missing, not a zero
    l[at(-i)] = { steps: i === 30 ? 21000 : i === 45 ? 0 : 8500 + (i % 7) * 450 };
  }
  return l;
};
// What get_steps_history() would answer for it: each day scored as typed against 10,000 (no credit, no personal number), training weeks of 7 days, coaching from 119 days ago.
const histFor = (log, coachAgo) => {
  const days = Object.keys(log).sort().map(d => [d, log[d].steps, log[d].steps, 10000]);
  const weeks = [];
  for (let s = coachAgo; s >= 8; s -= 7) if (s - 6 >= 1) weeks.push([at(-s), at(-s + 6)]);
  return { v: 1, g: 10000, gfrom: at(-200), from: at(1), coach: at(-coachAgo), weeks, days };
};
const shortLog = () => ({ [at(-5)]: { steps: 9000 }, [at(-4)]: { steps: 11000 }, [at(-3)]: { steps: 8000 }, [at(-2)]: { steps: 10200 }, [at(-1)]: { steps: 7600 } });

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const yes = (label, v, detail) => { if (v) pass++; else { fail++; fails.push(`${label}${detail !== undefined ? ' [' + String(detail).slice(0, 240) + ']' : ''}`); } };
const settle = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))));
const OUT = process.argv.indexOf('--out') > 0 ? process.argv[process.argv.indexOf('--out') + 1] : null;
if (OUT) fs.mkdirSync(OUT, { recursive: true });

async function open(browser, o = {}) {
  const seed = { _hab_cfg: CFG, _hab_log: o.log || longLog() };
  const { ctx, p } = await H.openProgram(browser, { w: o.w || 390, h: o.h || 844, tz: 'UTC', dark: !!o.dark,
    init: o.fa ? "localStorage.setItem('aa_lang','fa');" : undefined,
    stub: Object.assign(o.hist === null ? {} : { stepsHist: o.hist }, o.stub || {}), seed });
  return { ctx, p };
}
const sheetText = p => p.evaluate(() => { const e = document.querySelector('#hist-overlay.visible .readiness-modal'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
const q = (p, sel) => p.evaluate(s => document.querySelectorAll(s).length, sel);
async function openSteps(p) { await p.evaluate(() => openHabSheet('steps')); await H.until(p, () => !!document.querySelector('#hb-sheet .sr-card'), 4000); await H.until(p, () => (window.__STUB.calls || []).some(c => /get_steps_history/.test(c)), 3000); await settle(p); }
async function openRecords(p) { await p.evaluate(() => openStepsRecords()); await H.until(p, () => !!document.querySelector('.sr-sheet'), 3000); await settle(p); }
const noSideways = p => p.evaluate(() => { const m = document.querySelector('#hist-overlay.visible .readiness-modal'); return !m || m.scrollWidth <= m.clientWidth + 1; });

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. a long history, with the server's answer ───────────────────────────────────────────────────────────────────────────
    {
      const log = longLog(), hist = histFor(log, 119);
      const { ctx, p } = await open(browser, { log, hist });
      await openSteps(p);
      const t = await sheetText(p);
      ok('the main sheet carries no comparison card (Codex, 2026-12-17)', [await q(p, '#hb-sheet .sr-card'), /Today so far|Yesterday|28 full days|This week so far/.test(t)], [0, false]);
      ok('the original sheet is whole: the logging well, the 7-day chart, the run, the shortcuts, plus the door to the records', [await q(p, '#hb-sheet .hbs-well'), await q(p, '#hb-sheet .hbs-week .hbc'), await q(p, '#hb-sheet .hbs-run'), await q(p, '#hb-sheet .hbs-all2'), await q(p, '#hb-sheet .sr-door')], [1, 1, 1, 1, 1]);
      yes('the door says Records and progress', /Records and progress/.test(t), t);
      ok('no message before the goal is reached', await q(p, '#hb-sheet .sr-msg'), 0);

      // reaching the goal: ONE quiet line, the usual
      await p.evaluate(() => habSetVal('steps', 12000));
      await settle(p);
      const m1 = await p.evaluate(() => [...document.querySelectorAll('#hb-sheet .sr-msg')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));
      ok('at most one line', m1.length, 1);
      ok('12,000 against a usual of about 10,000: the average, short, never the record', m1[0], '2,133 more than your 28-day average');
      ok('the line is quiet: plain text, no box, no heading', await p.evaluate(() => { const e = document.querySelector('#hb-sheet .sr-msg'); return e.children.length + '|' + getComputedStyle(e).backgroundColor; }), '0|rgba(0, 0, 0, 0)');
      // 20,500: close to the best day (21,000)
      await p.evaluate(() => habSetVal('steps', 20500));
      await settle(p);
      const m2 = await p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
      yes('20,500: close to the best day, said without pressure', /Your best day is 21,000 steps\. Today is 500 short\./.test(m2 || ''), m2);

      // a NEW best day: the line says so; nothing pops, nothing is marked, nothing is paid
      await p.evaluate(() => habSetVal('steps', 22000));
      await settle(p);
      const m3 = await p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
      yes('22,000: a new best day, with the last best beside it', m3 === 'New best day: 22,000 steps. Your last best was 21,000.', m3);
      await p.evaluate(() => habSetVal('steps', 23000));
      await p.evaluate(() => habSetVal('steps', 15000));
      await p.evaluate(() => habSetVal('steps', 22500));
      await settle(p);
      ok('no record popup, however often it is passed', await q(p, '.hb-runpop'), 0);
      const seen = await p.evaluate(() => JSON.parse(localStorage.getItem(ATHLETE_ID + '_hl_seen') || '{}'));
      ok('nothing is remembered about a record (no marks)', Object.keys(seen).filter(k => /^steps:/.test(k)), []);
      ok('no XP and no award row was made by a record', await p.evaluate(() => ({ k: Object.keys(localStorage).filter(k => /earn_d|rw_seen/.test(k)).length })), { k: 0 });
      ok('no console error', p.errs.length, 0);
      await ctx.close();
    }

    // ── 3. the records sheet, with the server's answer ───────────────────────────────────────────────────────────────────────────
    {
      const log = longLog(), hist = histFor(log, 119);
      const { ctx, p } = await open(browser, { log, hist });
      await openSteps(p);
      await p.evaluate(() => document.querySelector('#hb-sheet .sr-door').click());
      await H.until(p, () => !!document.querySelector('.sr-sheet'), 3000);
      await settle(p);
      const t = await sheetText(p);
      yes('coverage: where the records start and how many days hold a number, and that a missing day is not a zero', /Steps recorded since/.test(t) && /Days with steps/.test(t) && /never counted as a zero/.test(t), t.slice(0, 300));
      yes('the comparisons are in the records, not on the main sheet', /Compared with before/.test(t) && /Today so far/.test(t) && /Daily average · last 28 full days/.test(t) && /on the 28 days before|About the same/.test(t), t.slice(0, 900));
      for (const k of ['Best day', 'Best daily average over 7 days in a row', 'Best daily average in a training week', 'Best daily average in a month', 'Longest run of days you reached your goal', 'Most days you reached your goal in a month', 'Days you reached your goal', 'Total steps recorded']) yes('the record is there: ' + k, t.includes(k));
      yes('a weekly record says all 7 days are recorded, and a month says how many', /7 of 7 days recorded/.test(t) && /\d+ of \d+ days recorded/.test(t));
      yes('a month record gives its exact dates (first to last day, a year on each)', /Best daily average in a month 1 Nov 2026 – 30 Nov 2026/.test(t), t.slice(500, 1500));
      yes('recorded days are said through yesterday', /Days with steps, through yesterday 110 of 120/.test(t) && /totals include today so far/.test(t), t.slice(0, 500));
      yes('goal days say where they are counted from', /Counted from \d{1,2} [A-Z][a-z]{2} \d{4}/.test(t), t);
      yes('the best day is 21,000 and it has a date', /Best day \d{1,2} [A-Z][a-z]{2} \d{4} 21,000 steps/.test(t), t.slice(300, 600));
      yes('no NaN, undefined or null on the sheet', !/NaN|undefined|null/.test(t), t);
      yes('progress since the first recorded session shows both periods, the dates and the days recorded', /Since your first recorded session/.test(t) && /First 28 days from that session/.test(t) && /Latest 28 full days/.test(t) && /of 28 days recorded/.test(t), t);
      yes('the trends are there, one period at a time', /Trends/.test(t) && await q(p, '.sr-seg button') === 3);
      await p.evaluate(() => srTrendPick('m3'));
      yes('three months: three blocks', await q(p, '.sr-sheet .mvs-wk') === 3);
      await p.evaluate(() => srTrendPick('d7'));
      yes('seven days: two blocks', await q(p, '.sr-sheet .mvs-wk') === 2);
      // share: the existing Highlight Reel sheet, with a Steps card
      await p.evaluate(() => srShare('day'));
      await H.until(p, () => !!document.getElementById('hl-title'), 3000);
      ok('Share opens the Highlight Reel, titled for a record', await p.evaluate(() => document.getElementById('hl-title') && document.getElementById('hl-title').textContent), 'Share your record');
      await H.until(p, () => !!window.ShareCard, 6000);
      const cap = await p.evaluate(() => window.ShareCard.caption({ kind: 'steps', what: 'day', n: 22000, date: '2026-12-01' }, { lang: 'en' }));
      yes('the caption says the number and what it is', /22,000 steps in one day, my best yet\./.test(cap) || /22000 steps in one day, my best yet\./.test(cap), cap);
      const caps = await p.evaluate(() => ['roll7', 'week', 'month', 'streak', 'goalmonth'].map(w => window.ShareCard.caption({ kind: 'steps', what: w, n: 11500 }, { lang: 'en' })));
      yes('an average is called an average, a count says what it counts', /daily average of 11,?500 steps over 7 days/.test(caps[0]) && /daily average of 11,?500 steps in my best training week/.test(caps[1]) && /daily average of 11,?500 steps in my best month/.test(caps[2]) && /11,?500 days in a row at my steps goal/.test(caps[3]) && /11,?500 days at my steps goal in one month/.test(caps[4]), caps.join(' | '));
      const fa = await p.evaluate(() => ['day', 'roll7', 'week', 'month', 'streak', 'goalmonth'].map(w => window.ShareCard.caption({ kind: 'steps', what: w, n: 11500 }, { lang: 'fa' })));
      yes('the Farsi captions are written as a person would say them', /بهترین روزم تا حالا/.test(fa[0]) && /میانگین/.test(fa[1]) && /هفتهٔ تمرینیم/.test(fa[2]) && /بهترین ماهم/.test(fa[3]) && /به هدف قدم‌هام رسیدم/.test(fa[4]) && /به هدف قدم‌هام رسیدم/.test(fa[5]), fa.join(' | '));
      ok('and the card can be drawn', await p.evaluate(() => window.ShareCard.can({ kind: 'steps', what: 'day', n: 22000, date: '2026-12-01' })), true);
      ok('but not from nothing', await p.evaluate(() => window.ShareCard.can({ kind: 'steps', what: 'nope', n: 5 })), false);
      ok('no console error', p.errs.length, 0);
      await ctx.close();
    }

    // ── 4. a short history: never a record from so few days, never a zero ────────────────────────────────────────────────────────
    {
      const log = shortLog();
      const { ctx, p } = await open(browser, { log, hist: histFor(log, 5) });
      await openRecords(p);
      const t = await sheetText(p);
      yes('five days: no best day (14 days first), no best month, no best 7 days in a row, and nothing to share', /Best day Needs 14 days with steps/.test(t) && /Needs a finished month/.test(t) && /Needs 7 days in a row/.test(t) && !/Best day[^A-Z]*Share/.test(t), t.slice(0, 700));
      ok('and no Share button for the best day', await p.evaluate(() => { srShare('day'); return !!document.getElementById('hl-title'); }), false);
      yes('progress since starting says it opens later; it never invents a comparison', /cannot overlap/.test(t) && !/Latest 28 full days \d/.test(t), t);
      await p.evaluate(() => habSetVal('steps', 12000));
      await openSteps(p);
      const m = await p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
      yes('with five days: no "record" and no "usual" said (a baseline, not a record); at most a streak line', !m || /in a row/.test(m), m);
      await ctx.close();
    }

    // ── 4b. nothing is dropped for being high; an unverified goal counts no goal day; a week record needs all 7 days ──────────
    {
      const log = longLog(); log[at(-60)] = { steps: 45000 };
      const hist = histFor(log, 119); hist.gfrom = null;
      const { ctx, p } = await open(browser, { log, hist });
      await openRecords(p);
      const t = await sheetText(p);
      yes('a 45,000 day is kept as the best day and flagged to check, not dropped', /Best day \d{1,2} [A-Z][a-z]{2} \d{4} This is above the 30,000 steps one day can hold now\. Worth checking\./.test(t) && /45,000 steps/.test(t), t.slice(200, 900));
      yes('no goal day is counted when the goal is not verified for any day, and it says so', /Records for days you reached your goal Not available yet: your goal cannot be checked/.test(t) && !/Days you reached your goal \d/.test(t), t);
      await ctx.close();
      const sixLog = longLog(); for (let i = 0; i < 7; i++) sixLog[at(-70 + i)] = { steps: 15000 };
      delete sixLog[at(-67)];
      const h6 = histFor(sixLog, 119);
      const six = await open(browser, { log: sixLog, hist: h6 });
      await openRecords(six.p);
      const t6 = await sheetText(six.p);
      const bw = (t6.match(/Best daily average in a training week[^A-Z]*?(\d{1,2},\d{3})/) || [])[1];
      yes('a week with one day missing is not the best week (7 of 7 only), even at 15,000 a day', bw !== '15,000', bw);
      await six.ctx.close();
    }

    // ── 5. a server without stage172: the volume records stand, goal-day records are left out (never 0) ───────────────────────
    {
      const log = longLog();
      const { ctx, p } = await open(browser, { log, hist: undefined });
      await openRecords(p);
      const t = await sheetText(p);
      yes('best day and best month still work from the typed steps', /Best day \d{1,2} [A-Z][a-z]{2} \d{4} 21,000 steps/.test(t) && /Best daily average in a month 1 Nov 2026 – 30 Nov 2026/.test(t), t.slice(0, 500));
      yes('goal-day records are not available, and say so', /Records for days you reached your goal Not available yet/.test(t) && !/Longest run of days/.test(t), t.slice(300, 800));
      yes('the training week is not available, and says so', /Best daily average in a training week Not available yet/.test(t), t);
      yes('progress since starting coaching names an earliest reliable baseline, never the coaching start', /Your first 28 days with steps/.test(t) && /could not read your first recorded session/.test(t), t);
      ok('no console error', p.errs.length, 0);
      await ctx.close();
    }

    // ── 6. Farsi: right to left, Persian digits, no English left over, no sideways scroll ────────────────────────────────────────
    {
      const log = longLog(), hist = histFor(log, 119);
      const { ctx, p } = await open(browser, { log, hist, fa: true, w: 320 });
      await openSteps(p);
      await p.evaluate(() => habSetVal('steps', 22000));
      await settle(p);
      const t1 = await sheetText(p);
      ok('the page is right to left', await p.evaluate(() => document.documentElement.dir), 'rtl');
      yes('the Steps sheet speaks Farsi in the door and the message', /رکوردها و پیشرفت/.test(t1) && /بهترین روزِ جدیدت|بهترین روز جدیدت/.test(t1), t1.slice(0, 700));
      const left1 = t1.match(/[A-Za-z]{3,}/g);
      yes('no English word left on the Steps sheet', !left1 || left1.every(w => /^(Barlow|ltr|rtl)$/.test(w)), left1 && left1.join(','));
      ok('no sideways scroll at 320 px', await noSideways(p), true);
      await p.evaluate(() => openStepsRecords());
      await H.until(p, () => !!document.querySelector('.sr-sheet'), 3000);
      await settle(p);
      const t2 = await sheetText(p);
      yes('the records sheet is Farsi, in the words Codex chose', /رکوردها/.test(t2) && /بهترین میانگین روزانه در ۷ روز پشت‌سرهم/.test(t2) && /از اولین جلسهٔ ثبت‌شده/.test(t2) && /روزهایی که به هدفت رسیدی/.test(t2) && /تقریباً بدون تغییر/.test(t2), t2.slice(0, 700));
      await p.evaluate(() => srTrendPick('w4'));
      await settle(p);
      const chg = await p.evaluate(() => { const all = document.querySelectorAll('.sr-sheet .sr-chg'), e = all[all.length - 1]; return e ? e.innerHTML : ''; });
      yes('a change in Farsi: each sign and number is isolated left to right, Persian digits, the percent is ٪, in brackets', /\u2066[+−][۰-۹٬]+\u2069/.test(chg) && /\u2066\([+−][۰-۹٬]+٪\)\u2069/.test(chg), chg);
      const left2 = t2.match(/[A-Za-z]{3,}/g);
      yes('no English word left on the records sheet', !left2 || left2.every(w => /^(Barlow)$/.test(w)), left2 && left2.join(','));
      yes('Farsi: a month record shows its exact Shamsi days', /بهترین میانگین روزانه در یک ماه ۱۰ آبان ۱۴۰۵ – ۹ آذر ۱۴۰۵/.test(t2), t2.slice(600, 1400));
      yes('digits are Persian', !/[0-9]/.test(t2), (t2.match(/[0-9]+/g) || []).join(','));
      ok('no sideways scroll at 320 px (records)', await noSideways(p), true);
      ok('no console error', p.errs.length, 0);
      await ctx.close();
    }

    // ── 6b. every message and every trend, in Farsi: no English left, Persian digits ─────────────────────────────────────────────
    {
      const english = t => { const m = t.match(/[A-Za-z]{3,}/g); return m && m.filter(w => !/^(Barlow)$/.test(w)); };
      const log = longLog(), hist = histFor(log, 119);
      const { ctx, p } = await open(browser, { log, hist, fa: true });
      await openSteps(p);
      for (const [label, v] of [['the usual', 12000], ['close to the best', 20500], ['level with the best', 21000], ['a new best', 22000]]) {
        await p.evaluate(n => habSetVal('steps', n), v);
        await settle(p);
        const msg = await p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
        yes(`Farsi message, ${label}: said in Farsi, no English, no Latin digit`, !!msg && !english(msg) && !/[0-9]/.test(msg), msg);
      }
      await p.evaluate(() => openStepsRecords());
      await H.until(p, () => !!document.querySelector('.sr-sheet'), 3000);
      for (const k of ['d7', 'w4', 'm3']) {
        await p.evaluate(x => srTrendPick(x), k);
        await settle(p);
        const t = await sheetText(p);
        yes(`Farsi trend ${k}: no English, Persian digits`, !english(t) && !/[0-9]/.test(t), (english(t) || []).join(',') + ' ' + (t.match(/[0-9]+/g) || []).join(','));
      }
      await ctx.close();
      // a streak milestone and a big day, with the athlete's own goal of 8,000 from long ago
      const run12 = {};
      for (let i = 60; i >= 1; i--) run12[at(-i)] = { steps: i === 40 ? 15000 : i <= 12 ? 10100 : 9900 };
      const m1 = await open(browser, { log: run12, hist: histFor(run12, 59), fa: true });
      await openSteps(m1.p);
      await m1.p.evaluate(() => habSetVal('steps', 10100));
      await settle(m1.p);
      const ms = await m1.p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
      yes('Farsi message, a streak milestone (13 days in a row, 14 next)', !!ms && !english(ms) && !/[0-9]/.test(ms) && /پشت‌سرهم/.test(ms), ms);
      await m1.ctx.close();
      const big = {};
      for (let i = 60; i >= 1; i--) big[at(-i)] = { steps: i === 20 ? 30000 : 6000 };
      const b1 = await H.openProgram(browser, { w: 390, h: 844, tz: 'UTC', init: "localStorage.setItem('aa_lang','fa');", stub: { stepsHist: histFor(big, 59) },
        seed: { _hab_cfg: CFG, _hab_log: big, _steps_tgt: { global: 10000, rows: [{ from: at(-200), steps: 8000 }] } } });
      await b1.p.evaluate(() => openHabSheet('steps'));
      await H.until(b1.p, () => !!document.querySelector('#hb-sheet .sr-card'), 4000);
      await b1.p.evaluate(() => habSetVal('steps', 11000));
      await settle(b1.p);
      const bm = await b1.p.evaluate(() => document.querySelector('#hb-sheet .sr-msg') && document.querySelector('#hb-sheet .sr-msg').innerText.replace(/\s+/g, ' ').trim());
      yes('Farsi message, a big day', !!bm && !english(bm) && /پرقدم/.test(bm), bm);
      await b1.ctx.close();
    }

    // ── 6c. five-digit figures at 320 px: nothing is wider than the sheet, in English and in Farsi (Persian digits are wider) ────
    for (const fa of [false, true]) {
      const big = {};
      for (let i = 120; i >= 1; i--) if (i % 11) big[at(-i)] = { steps: i <= 28 ? 29800 - (i % 5) * 100 : 12500 + (i % 7) * 150 };
      const { ctx, p } = await open(browser, { log: big, hist: histFor(big, 119), w: 320, fa });
      await p.evaluate(() => habSetVal('steps', 29999));
      await openRecords(p);
      const wide = await p.evaluate(() => {
        const m = document.querySelector('#hist-overlay.visible .readiness-modal'), mr = m.getBoundingClientRect(), bad = [];
        m.querySelectorAll('.sr-sheet *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > mr.right + 1 || r.left < mr.left - 1)) bad.push(e.className + ':' + Math.round(r.left) + '-' + Math.round(r.right)); });
        const clip = [...m.querySelectorAll('.sr-t b, .sr-v b, .sr-col > b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
        return { bad: bad.slice(0, 6), clip };
      });
      ok(`five-digit figures fit at 320 px (${fa ? 'Farsi' : 'English'}): nothing past the sheet's edge, nothing clipped`, wide, { bad: [], clip: [] });
      const t = await sheetText(p);
      yes(`the five-digit figures are really on the sheet (${fa ? 'fa' : 'en'})`, fa ? /۲۹٬۹۹۹/.test(t) : /29,999/.test(t), t.slice(0, 400));
      if (OUT) { const el = await p.$('#hist-overlay .readiness-modal'); if (el) await el.screenshot({ path: path.join(OUT, `steps-records-320-fivedigit-${fa ? 'fa' : 'en'}.png`) }); }
      await ctx.close();
    }

    // ── 7. 320 and 390 px, light and dark: nothing runs off the side; screenshots for review ─────────────────────────────────────
    for (const w of [320, 390]) for (const dark of [false, true]) for (const fa of [false, true]) {
      const log = longLog(), hist = histFor(log, 119);
      const { ctx, p } = await open(browser, { log, hist, w, h: 2400, dark, fa });
      await p.evaluate(() => habSetVal('steps', 12000));
      await openSteps(p);
      const tag = `${w}-${dark ? 'dark' : 'light'}-${fa ? 'fa' : 'en'}`;
      ok(`${tag}: the Steps sheet does not scroll sideways`, await noSideways(p), true);
      if (OUT) { const el = await p.$('#hist-overlay .readiness-modal'); if (el) await el.screenshot({ path: path.join(OUT, `steps-sheet-${tag}.png`) }); }
      await p.evaluate(() => openStepsRecords());
      await H.until(p, () => !!document.querySelector('.sr-sheet'), 3000);
      await settle(p);
      ok(`${tag}: the records sheet does not scroll sideways`, await noSideways(p), true);
      yes(`${tag}: totals say they include today so far`, /Includes today so far|امروز تا الان هم حساب شده/.test(await sheetText(p)));
      const tiny = await p.evaluate(() => [...document.querySelectorAll('.sr-sheet button, #hb-sheet .hbs-all2')].filter(b => b.getBoundingClientRect().height < 40).map(b => b.className + ':' + Math.round(b.getBoundingClientRect().height)));
      ok(`${tag}: every button is at least 40 px tall`, tiny, []);
      if (OUT) { const el = await p.$('#hist-overlay .readiness-modal'); if (el) await el.screenshot({ path: path.join(OUT, `steps-records-${tag}.png`) }); }
      ok(`${tag}: no console error`, p.errs.length, 0);
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`steps-records: ${pass}/${pass + fail}`);
  if (fail) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
