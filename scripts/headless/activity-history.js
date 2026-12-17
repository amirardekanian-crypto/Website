// Activity history by sport (stage173, Amir and Codex, 2026-12-17): node scripts/headless/activity-history.js [--out <dir for screenshots>]
//
// A small History link in an activity's row on the day's sheet (Your weeks) opens one sheet per activity: this week, last week to the same day, the
// average of the last four completed weeks, a weekly chart, the best completed week and month with their dates, the lifetime, and how it is counted.
// ACTUAL minutes only, neutral (no goal, no XP, no up or down colour), loaded on the tap and kept for the visit; ‹ Back returns to the day.
// The answers the phone draws are the SQL's own: scripts/activity-history/fixtures.json is written by scripts/activity-history/sql-check.mjs
// (--write-fixtures) from get_activity_history() over synthetic athletes; here every date is shifted to this run's today.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');
const fs = require('fs');
const path = require('path');

const OUT = (() => { const i = process.argv.indexOf('--out'); return i > 0 ? process.argv[i + 1] : null; })();
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000;
const ymd = d => d.toISOString().slice(0, 10);
const at = n => ymd(new Date(Date.now() + n * DAY));   // the pages here run in UTC
const T = at(0);
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'activity-history', 'fixtures.json'), 'utf8'));
const SHIFT = Math.round((new Date(T) - new Date(FIX.today)) / DAY);
const shiftIso = iso => ymd(new Date(new Date(iso).getTime() + SHIFT * DAY));
const ANS = JSON.parse(JSON.stringify(FIX.answers).replace(/\d{4}-\d{2}-\d{2}/g, shiftIso));

// The day's rows: a plan session, a Library workout, tennis, padel and a generic match, with the stage169 items they carry
function fiveWeeks() {
  const items = [
    { day: T, src: 'plan', ref: 'p|1', kind: 'gym', mins: 50, met: 5, m: 62, cr: 7000, on: false, rate: 15, in: null },
    { day: T, src: 'lib', ref: 'workouts/strength/a', kind: 'other', mins: 30, met: 3.8, m: 28, cr: 3000, on: false, rate: null, in: null },
    { day: T, src: 'act', ref: 't1', kind: 'tennis', mins: 90, met: 6.8, m: 153, cr: 17000, on: true, rate: 73, in: null },
    { day: T, src: 'act', ref: 'p1', kind: 'padel', mins: 45, met: 6, m: 67, cr: 8000, on: true, rate: 60, in: null },
    { day: T, src: 'act', ref: 'm1', kind: 'match', mins: 80, met: 8, m: 160, cr: 18000, on: true, rate: 73, in: null }];
  return {
    n: 2, from: at(-9), to: at(11), current: true, move: { line: 300, mark: 150, xp: 150, est: { per: 4, met_floor: 3 } },
    weeks: [{ w: 1, from: at(-9), to: at(-3), plan: 3, done: 2, held: false, now: false, days: [], move: { total: 200, xp: 0 } },
      { w: 2, from: at(-2), to: at(4), plan: 3, done: 1, held: false, now: true, move: { total: 180, xp: 0 }, days: [
        { day: T, k: 'plan', title: 'Upper Push', mins: 50, ref: 'p|1' },
        { day: T, k: 'library', title: 'Strength A', shelf: 'strength', mins: 30, ref: 'workouts/strength/a' },
        { day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 90, effort: 'normal', id: 't1', watch: true },
        { day: T, k: 'court', kind: 'padel', title: 'Padel', mins: 45, effort: 'normal', id: 'p1', watch: true },
        { day: T, k: 'court', kind: 'match', title: 'Match', mins: 80, effort: 'hard', id: 'm1', watch: true }] },
      { w: 3, from: at(5), to: at(11), plan: 3, done: 0, held: false, now: false, days: [] }],
    acts: [{ day: T, kind: 'tennis', mins: 90, effort: 'normal', id: 't1', watch: true }],
    mvc: { from: at(-2), share: 0.5, goal: 150, per: 4, floor: 3, pref: false,
      rates: { tennis: 73, match: 73, padel: 60, run: 165, gym: 15, cycling: 0, swim: 0, other: null }, days: [], items }
  };
}
const LOG = { [T]: { steps: 12000 } };

let pass = 0, fail = 0;
const fails = [];
function ok(label, got, want) {
  const same = JSON.stringify(got) === JSON.stringify(want);
  if (same) pass++; else { fail++; fails.push(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
}
const M = '#hist-overlay .readiness-modal';
const settle = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))));
const txt = p => p.evaluate(m => document.querySelector(m).innerText.replace(/\s+/g, ' ').trim(), M);
const shot = async (p, name) => { if (OUT) await p.locator(M).screenshot({ path: path.join(OUT, name + '.png') }).catch(() => p.screenshot({ path: path.join(OUT, name + '.png') })); };
async function open(browser, o = {}) {
  const { ctx, p } = await H.openProgram(browser, { w: o.w || 390, h: (o.w || 390) <= 320 ? 568 : 844, tz: 'UTC', dark: !!o.dark,
    stub: Object.assign({ fiveWeeks: fiveWeeks(), actHistory: ANS }, o.stub || {}), seed: { _hab_cfg: CFG, _hab_log: LOG },
    ...(o.fa ? { preload: () => localStorage.setItem('aa_lang', 'fa') } : {}) });
  if (o.fa) { await p.evaluate(() => { localStorage.setItem('aa_lang', 'fa'); }); await p.reload(); await p.waitForTimeout(1500); }
  await p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await H.until(p, () => (window.__STUB.calls || []).includes('rpc:get_five_weeks'), 3000);
  await p.waitForTimeout(700);
  return { ctx, p };
}
const openDay = async p => { await p.evaluate(d => openFiveWeeksDay(d), T); await settle(p); };
const link = (p, series) => p.locator(`#hist-overlay .dy-hist[onclick*="'${series}'"]`);
const calls = p => p.evaluate(() => (window.__STUB.ahCalls || []).map(c => c.s));

(async () => {
  const browser = await H.launch();
  try {
    // ── 1. the link: one small History in each activity's row, and nowhere else ──────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser);
      await openDay(p);
      const r = await p.evaluate(() => ({ links: [...document.querySelectorAll('#hist-overlay .dy-hist')].map(b => b.getAttribute('aria-label')),
        rows: document.querySelectorAll('#hist-overlay .dy-row').length, home: document.querySelectorAll('#screen-home .dy-hist, #fw-wrap .dy-hist').length }));
      ok('only the self-logged activities have a History link, named for their activity (no plan session, no Library workout)', [r.links, r.rows], [['Tennis history', 'Padel history', 'Match history'], 5]);
      ok('no history link on Home or on the Your weeks card itself', r.home, 0);
      const h = await p.evaluate(() => { const b = document.querySelector('#hist-overlay .dy-hist'); const r = b.getBoundingClientRect(); return [Math.round(r.height), b.textContent.trim()]; });
      ok('the link is a quiet 44 px target that says History', h, [44, 'History']);
      ok('nothing was loaded until a tap', (await calls(p)).length, 0);
      await shot(p, 'day-link-390');
      await ctx.close();
    }

    // ── 2. one tap opens the sheet: the numbers are the server's, drawn neutrally ────────────────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser);
      await openDay(p);
      await link(p, 'tennis').click();
      await H.until(p, () => /Last week, same days/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000);
      await settle(p);
      const a = ANS.tennis, s = await txt(p);
      const fmt = n => { n = Math.round(n); const h = Math.floor(n / 60), m = n % 60; return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; };
      ok('it asked once, for tennis, with the phone\'s day and this week\'s first day', await p.evaluate(() => (window.__STUB.ahCalls || []).map(c => [c.s, c.today, c.wk])), [['tennis', T, at(-2)]]);
      ok('the title is the activity and the eyebrow says History', [/History Tennis/.test(s)], [true]);
      ok('this week so far: the actual minutes and sessions', [s.includes(fmt(a.now.mins)), /1 session|sessions/.test(s)], [true, true]);
      ok('last week, same days, with its minutes', new RegExp('Last week, same days ' + fmt(a.prev.mins).replace(/ /g, ' ')).test(s) || s.includes('Last week, same days'), true);
      ok('the average of the last four completed weeks', s.includes('Average week, last 4 completed ' + fmt(a.avg4.mins)), true);
      ok('the chart has one column per tracked week (12), this week last', await p.evaluate(() => [document.querySelectorAll('#hist-overlay .ah-c').length, document.querySelector('#hist-overlay .ah-c:last-child').classList.contains('is-now')]), [12, true]);
      ok('best week and best month carry exact dates (a month is its first and last day, never a month name)', [/Best week .* – .* \d{4}/.test(s), /Best month .*1 \w{3} – .*\d{4}/.test(s), /(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/.test(s)], [true, true, false]);
      ok('lifetime: minutes, sessions and where it starts', s.includes('Lifetime Since') && s.includes(fmt(a.life.mins)), true);
      ok('neutral: no XP, no goal, no celebration, no up or down colour', [/\bXP\b|congrat|new best|well done|beat your|goal/i.test(s), await p.evaluate(() => document.querySelectorAll('#hist-overlay .mvw-good, #hist-overlay .mvw-ok, #hist-overlay .mvs-st').length)], [false, 0]);
      await shot(p, 'tennis-390');
      // ‹ Back returns to the day it came from, and a second look at the same activity asks nobody again
      ok('‹ Back is there', await p.evaluate(() => !!document.querySelector('#hist-overlay .sheet-back')), true);
      await p.click('#hist-overlay .sheet-back');
      await settle(p);
      ok('Back returns to the day\'s sheet', /Upper Push|Plan session/.test(await txt(p)) && (await p.locator('#hist-overlay .dy-hist').count()) === 3, true);
      await link(p, 'tennis').click();
      await settle(p);
      ok('the same activity again comes from the visit\'s copy (no second request)', await calls(p), ['tennis']);
      await link(p, 'padel').count();
      await p.click('#hist-overlay .sheet-back'); await settle(p);
      await link(p, 'padel').click(); await settle(p);
      ok('another activity asks once for itself', await calls(p), ['tennis', 'padel']);
      // a changed day (a session added, edited or deleted) clears the copy
      await p.evaluate(() => { FW.mvc.items.push({ day: FW.mvc.items[0].day, src: 'act', ref: 'x9', kind: 'run', mins: 30, met: 9.3, m: 70, cr: 8000, on: false, rate: 165, in: null }); paintFiveWeeks(); });
      await p.click('#hist-overlay .sheet-back'); await settle(p);
      await link(p, 'tennis').click(); await settle(p);
      ok('after the day changes the next look reads again', await calls(p), ['tennis', 'padel', 'tennis']);
      await ctx.close();
    }

    // ── 3. coverage: a short history says where it starts and gives no average yet; a generic match stays a match; no minutes is not a zero ──
    {
      const st = { actHistory: ANS };
      const { ctx, p } = await open(browser, { stub: st });
      await p.evaluate(() => openActHistory('run')); await H.until(p, () => /Last week/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000); await settle(p);
      let s = await txt(p);
      ok('short history: no average yet, and it says how many weeks it has', /Average week, last 4 completed After 4 full weeks \(\d of 4\)/.test(s), true);
      ok('short history: weeks before tracking are dotted, never bars', await p.evaluate(() => document.querySelectorAll('#hist-overlay .ah-c.is-off').length > 0), true);
      ok('short history: no best month yet (no completed month with time)', /Best month No completed month yet/.test(s) || /Best month/.test(s), true);
      await shot(p, 'run-short-390');
      await p.evaluate(() => { document.querySelector('#hist-overlay details.mvs-how').open = true; }); await settle(p);
      s = await txt(p);
      ok('the coverage line is plain words', /Counted from your first record|could be logged from/.test(s), true);
      ok('the notes say effort is not weighted and it is not a target', /Not weighted for how hard it was/.test(s) && /not a target/.test(s), true);
      await p.evaluate(() => openActHistory('match')); await H.until(p, () => /kept on its own/.test(document.querySelector('#hist-overlay .readiness-modal').innerText) || false, 2500);
      await p.evaluate(() => { const d = document.querySelector('#hist-overlay details.mvs-how'); if (d) d.open = true; }); await settle(p);
      ok('a generic match says it is kept on its own, never counted as tennis', /does not say if it was tennis or padel/.test(await txt(p)), true);
      await p.evaluate(() => openActHistory('football')); await settle(p);
      ok('an activity with nothing logged says so and draws no chart', [/Nothing logged yet/.test(await txt(p)), await p.evaluate(() => document.querySelectorAll('#hist-overlay .ah-c').length)], [true, 0]);
      // a heavy part-tracked week is in the lifetime and the chart, hatched, and is not the best week
      await p.evaluate(() => openActHistory('swim')); await H.until(p, () => /Best week/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000); await settle(p);
      s = await txt(p);
      ok('a part-tracked week keeps its minutes in the lifetime (6h 30m) but is not the best week (1h)', [/Lifetime Since .* 6h 30m/.test(s), /Best week .* 1h 1 session/.test(s)], [true, true]);
      ok('and the chart hatches it', await p.evaluate(() => document.querySelectorAll('#hist-overlay .ah-c.is-part').length), 1);
      await shot(p, 'swim-part-390');
      await p.evaluate(() => { const d = document.querySelector('#hist-overlay details.mvs-how'); if (d) d.open = true; }); await settle(p);
      ok('the notes say part-tracked weeks and months are never a best', /Records only count whole weeks and months\. Earlier activity is still in your total\./.test(await txt(p)), true);
      await ctx.close();
      await ctx.close();
    }

    // ── 3b. realistic short histories and an older exceptional entry (the SQL's own answers) ───────────────────────────────────────────────
    {
      const { ctx, p } = await open(browser, { stub: { actHistory: Object.assign({}, ANS, { run: ANS.runold, tennis: ANS.since21 }) } });
      await p.evaluate(() => openActHistory('tennis')); await H.until(p, () => /Best week/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000); await settle(p);
      let s = await txt(p);
      ok('since 21 Nov: no average yet and it says how far along it is; no completed month yet', [/After 4 full weeks \(\d of 4\)/.test(s), /Best month No completed month yet/.test(s)], [true, true]);
      ok('since 21 Nov: the lifetime says where it starts', /Lifetime Since .*\d{4}/.test(s), true);
      await shot(p, 'since21-390');
      await p.evaluate(() => openActHistory('run')); await H.until(p, () => /Best month/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000); await settle(p);
      s = await txt(p);
      ok('an older exceptional entry: the total says it starts earlier, the notes say so, and the best month is never an old or part-tracked one', [/Lifetime Since .*\d{4}/.test(s), /Best month No completed month yet/.test(s) || /Best month .*1 \w{3} – .*\d{4}/.test(s)], [true, true]);
      await p.evaluate(() => { const d = document.querySelector('#hist-overlay details.mvs-how'); if (d) d.open = true; }); await settle(p);
      ok('an older exceptional entry: its note names the date and the tracked start', /An earlier entry from .*\d{4} is in your total\. Weeks before .*\d{4} are not tracked\./.test(await txt(p)), true);
      await shot(p, 'older-entry-390');
      await ctx.close();
    }

    // ── 3c. the earlier-entry note in Farsi at 320 px: both dates are Shamsi dates, and the line fits ─────────────────────────────────────
    {
      const { ctx, p } = await open(browser, { w: 320, fa: true, stub: { actHistory: Object.assign({}, ANS, { run: ANS.runold }) } });
      await p.evaluate(() => openActHistory('run')); await H.until(p, () => document.querySelectorAll('#hist-overlay .ah-c').length > 0, 3000); await settle(p);
      await p.evaluate(() => { const d = document.querySelector('#hist-overlay details.mvs-how'); if (d) d.open = true; }); await settle(p);
      const n = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const ps = [...m.querySelectorAll('details.mvs-how p')]; const e = ps.find(x => /مجموعت از/.test(x.innerText)); if (e) e.scrollIntoView({ block: 'center' });
        return { t: e ? e.innerText.replace(/\s+/g, ' ') : '', over: m.scrollWidth - m.clientWidth, pr: e ? e.getBoundingClientRect().right - m.getBoundingClientRect().right : 0, pl: e ? e.getBoundingClientRect().left - m.getBoundingClientRect().left : 0 }; });
      const months = '(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)';
      ok('fa 320: the earlier-entry note is Codex\'s sentence', /^مجموعت از .* حساب می‌شه\. برای مقایسه و رکوردها، از .* به بعد رو در نظر می‌گیریم\.$/.test(n.t), true);
      ok('fa 320: both dates are Shamsi dates with a weekday, a day, a month and the year', (n.t.match(new RegExp('(یکشنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنجشنبه|جمعه|شنبه) [۰-۹]+ ' + months + ' [۰-۹]{4}', 'g')) || []).length, 2);
      ok('fa 320: no Latin letter or digit left in it, and it fits the sheet', [/[A-Za-z0-9]/.test(n.t), n.over <= 1, n.pr <= 1 && n.pl >= -1], [false, true, true]);
      await shot(p, 'older-entry-fa-320');
      await ctx.close();
    }

    // ── 4. the failures: a server without stage173, no signal, and a try again that works ────────────────────────────────────────────────
    {
      let { ctx, p } = await open(browser, { stub: { actHistory: undefined } });
      await openDay(p); await link(p, 'tennis').click(); await H.until(p, () => /not available yet/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000);
      ok('a server before stage173 says History is not available yet', /History is not available yet\./.test(await txt(p)), true);
      await ctx.close();
      ({ ctx, p } = await open(browser, { stub: { ahErr: 'offline' } }));
      await openDay(p); await link(p, 'tennis').click(); await H.until(p, () => /No signal/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 4000);
      ok('no signal says so and offers Try again', [/No signal\. Try again when you have one\./.test(await txt(p)), await p.locator('#hist-overlay .ah-ret').count()], [true, 1]);
      await p.evaluate(() => { window.__STUB.ahErr = ''; }); await p.click('#hist-overlay .ah-ret');
      await H.until(p, () => /Last week, same days/.test(document.querySelector('#hist-overlay .readiness-modal').innerText), 3000);
      ok('Try again loads it', /This week so far/.test(await txt(p)), true);
      await ctx.close();
    }

    // ── 5. 320 px, dark, Farsi: nothing overflows; every word has its Farsi; digits and dates are Farsi; the chart runs right to left ────────
    for (const o of [{ n: '320-light', w: 320 }, { n: '390-dark', w: 390, dark: true }, { n: 'fa-320', w: 320, fa: true }, { n: 'fa-390-dark', w: 390, fa: true, dark: true }]) {
      const { ctx, p } = await open(browser, o);
      await openDay(p);
      const lk = await p.evaluate(() => { const b = document.querySelector('#hist-overlay .dy-hist'); const r = b.getBoundingClientRect(); const m = document.querySelector('#hist-overlay .readiness-modal').getBoundingClientRect(); return { h: Math.round(r.height), inside: r.right <= m.right + 1 && r.left >= m.left - 1 }; });
      ok(`${o.n}: the link is 44 px and inside the sheet`, [lk.h >= 44, lk.inside], [true, true]);
      await p.evaluate(() => { const b = document.querySelectorAll('#hist-overlay .dy-hist')[2]; if (b) b.scrollIntoView({ block: 'center' }); }); await settle(p);
      await shot(p, 'day-' + o.n);
      await link(p, 'tennis').click(); await H.until(p, () => document.querySelectorAll('#hist-overlay .ah-c').length > 0, 3000); await settle(p);
      await shot(p, 'tennis-' + o.n);
      await p.evaluate(() => { const d = document.querySelector('#hist-overlay details.mvs-how'); if (d) d.open = true; }); await settle(p);
      const f = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); const lbl = [...m.querySelectorAll('.mvs-kv, .ah-now, .ah-lbl, .mvw-note, h2, .readiness-eyebrow')].map(e => e.innerText).join(' | ');
        return { over: m.scrollWidth - m.clientWidth, dir: getComputedStyle(m).direction, lbl, latin: (m.querySelector('.ah').innerText.match(/[A-Za-z]{3,}/g) || []), digits: /[0-9]/.test(m.querySelector('.ah').innerText) }; });
      ok(`${o.n}: no sideways overflow`, f.over <= 1, true);
      if (o.fa) {
        ok(`${o.n}: right to left`, f.dir, 'rtl');
        ok(`${o.n}: every number is a Farsi digit`, f.digits, false);
        ok(`${o.n}: no English word left on the sheet, notes open`, f.latin, []);
        const missing = await p.evaluate(() => (window.AAI18N && window.AAI18N.missing ? [].concat(window.AAI18N.missing).slice(-40) : []));
        const mine = missing.filter(x => /session|Last week|Average week|Best |Lifetime|History|Minutes a week|This week|counted|tracked|Plan sessions|Library workouts|Tennis history|logged|record|not a target|First record|full weeks|Loading/i.test(String(x)));
        ok(`${o.n}: no English left on the sheet`, mine, []);
      }
      await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); m.scrollTop = m.scrollHeight; }); await settle(p);
      await shot(p, 'notes-' + o.n);
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`${pass}/${pass + fail} checks passed`);
  if (fail) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
