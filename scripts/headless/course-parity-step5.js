// The course move's step-5a parity checks (docs/record/COURSE-MOVE-PLAN.md, step 5, part a; course/parity.json rows PLAN-06, TEST-02, TEST-03, TEST-06).
// course-parity.js merges CHECKS5 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// One made-up course programme (tprog(), from the step-3 fixture: nothing here is real athlete data or real course words): a week-4 variant of a day
// (`weeks: [4]`, `testDay: true`) with a warm-up and five test cards (a jump in cm, a throw with an extra box, a shuttle in seconds where less is better,
// a plank that counts the average, and the Yo-Yo with its player), the test list with every part of every guide and a Farsi twin of the day's words.
// Every check is a fact the athlete would see or a key the app writes. One browser serves all six; requiring this file launches nothing. The walls are
// the point of `test-walls`: a test number must never reach a record, the Ceiling, last time, the kg box, the set-line grammar or Footprint.
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step5.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const { course } = require('./course-parity-step3.js');
const loc = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return loc(d); };

const LONG = 'Do the test on a flat, dry floor in the shoes you always wear. Warm up the same way every time. Keep the same time of day, the same surface and the same helper. '
  + 'Eat and sleep as you normally do the day before. Do not test after a hard leg session. Write down the number the moment you finish. '
  + 'If something hurts, stop and tell Amir. A test is a measurement, not a competition, so a good day and a bad day both count. '
  + 'Repeat this in four weeks under the same conditions so the two numbers can be compared with each other.';
function guide(name) {
  return {
    why: 'It tells us how your legs make force.', why_fa: 'نشان می‌دهد پاهای شما چطور نیرو تولید می‌کنند.',
    caution: 'Stop if a joint hurts.',
    equipment: ['A tape measure', 'A wall'],
    setup: 'Mark the floor with tape.',
    helper: 'Read the number out loud.',
    steps: ['Stand tall.', 'Swing your arms.', 'Jump as high as you can.', 'Land softly.'],
    tries: 'Three tries, a minute apart.',
    record: 'The best of the three.',
    mistakes: ['A step before the jump.', 'Bending the knees on landing.'],
    standard: LONG + ' ' + LONG + ' (' + name + ')',
    clearChange: 'A change smaller than the number in the card is a normal day.',
    when: 'Week 0, week 4 and week 8.',
    tables: [{ title: 'Norms', cols: ['Level', 'Women (cm)', 'Men (cm)', 'A longer column to push the table wide'], rows: [['Low', '20-25', '25-30', 'Below the club average of a year ago'], ['Average', '26-33', '31-40', 'About the club average of a year ago'], ['High', '34+', '41+', 'Above the club average of a year ago']] }],
  };
}
function testsContent() {
  return {
    day: {
      title: 'Test day', title_fa: 'روز آزمون',
      intro: 'Five short tests.', intro_fa: 'پنج آزمون کوتاه.',
      ready: ['I slept well.', 'I feel no pain.', 'I have not trained hard for two days.'],
      ready_fa: ['خوب خوابیده‌ام.', 'هیچ دردی ندارم.', 'دو روز است تمرین سنگین نکرده‌ام.'],
      readyNote: 'If one is not true, test on the next good day.', readyNote_fa: 'اگر یکی درست نیست، روز خوب بعدی آزمون بدهید.',
      order: ['Jumps first.', 'Then the shuttle.', 'The Yo-Yo last.'], orderNote: 'Rest three minutes between tests.', split: 'You can split it over two days.',
      order_fa: ['اول پرش‌ها.', 'بعد شاتل.', 'آخر یو-یو.'], orderNote_fa: 'بین آزمون‌ها سه دقیقه استراحت کنید.', split_fa: 'می‌توانید آن را در دو روز انجام دهید.',
    },
    list: [
      { id: 'vj', name: 'Vertical Jump', unit: 'cm', rule: 'best', better: 'up', tries: 3, real: { n: 5, n18: 7 }, guide: guide('Vertical Jump') },
      { id: 'tw', name: 'Seated Throw', unit: 'm', rule: 'best', better: 'up', tries: 3, extra: [{ key: 'start', label: 'Start line', unit: 'cm' }], real: { n: 0.5 }, guide: guide('Seated Throw') },
      { id: 'sh', name: '5-10-5 Shuttle', unit: 's', rule: 'best', better: 'down', tries: 3, real: { n: 0.25 }, guide: guide('5-10-5 Shuttle') },
      { id: 'pl', name: 'Plank Hold', unit: 's', rule: 'avg', better: 'up', tries: 2, real: { n: 10 }, guide: guide('Plank Hold') },
      { id: 'yo-yo-ir1', name: 'Yo-Yo IR1', unit: 'm', rule: 'one', better: 'up', tries: 1, real: { n: 80 }, player: 'yoyo-ir1', guide: guide('Yo-Yo IR1') },
    ],
  };
}
// Cycle week 4 today (the cycle began 22 days ago), or week 2 (10 days ago).
function tprog(H, opts) {
  opts = opts || {};
  const P = course(H, opts.version || 'adult');
  const c = P.cycles[P.currentCycleIndex], back = opts.week === 2 ? 10 : 22;
  const s = new Date(); s.setDate(s.getDate() - back); const e = new Date(s); e.setDate(e.getDate() + 34);
  c.startDate = loc(s); c.endDate = loc(e);
  if (opts.lang) P.athlete.lang = opts.lang;
  if (opts.noTests) return P;
  const card = (name, testId) => ({ name, testId, type: 'standard', rx: { sets: testId === 'vj' ? 1 : 2, reps: 5 } });
  P.workouts.days.push({ id: 5, title: 'Test Day', weeks: [4], testDay: true, place: 'court', minutes: 60,
    blocks: [{ title: 'Warm-up', minutes: 5, exercises: [{ name: 'Leg Swings', type: 'simple', rx: { reps: 10, side: 'leg' } }] },
      { title: 'The tests', exercises: [card('Vertical Jump', 'vj'), card('Seated Throw', 'tw'), card('5-10-5 Shuttle', 'sh'), card('Plank Hold', 'pl'), card('Yo-Yo IR1', 'yo-yo-ir1')] }] });
  P.tests = testsContent();
  return P;
}

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const ready = p => p.waitForFunction(() => typeof _appUp !== 'undefined' && _appUp, null, { timeout: 15000 }).catch(() => null);
    const open = extra => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], stub: { library: H.library() } }, extra));
    const sheet = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!(o && o.classList.contains('visible')); });
    const dayOpen = p => p.evaluate(() => { const d = document.getElementById('day-view'); return !!(d && !d.hidden); });
    const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    const key = (p, k) => p.evaluate(x => JSON.parse(localStorage.getItem(ATHLETE_ID + x) || 'null'), k);
    const card = id => '#day-view .checklist-item[data-test-id="' + id + '"]';
    const unfold = async (p, id) => { await p.evaluate(i => { const c = document.querySelector('#day-view .checklist-item[data-test-id="' + i + '"]'); if (c.classList.contains('collapsed')) foldCard(c, true); }, id); await wait(350); };
    const pass = async p => { await p.evaluate(() => { testGate.ok['5'] = true; }); };
    try {
      // ── the week-4 test day: the ready list, the cards ──
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 2 }) });
        const ids = await p.evaluate(() => (DATA.workouts.days || []).map(d => String(d.id)));
        note('test-day-week', ids.indexOf('5') < 0, 'in week 2 the test day is not in the plan: ' + JSON.stringify(ids));
        await ctx.close();
      }
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4 }) });
        const ids = await p.evaluate(() => ({ ids: (DATA.workouts.days || []).map(d => String(d.id)), week: DATA_WEEK }));
        note('test-day-week', ids.week === 4 && ids.ids.indexOf('5') >= 0, 'in week 4 the test day is in the plan: ' + JSON.stringify(ids));
        await p.evaluate(() => goTo('home')); await wait(300);
        const rowTxt = await p.evaluate(() => Array.from(document.querySelectorAll('#home-overview .dc-row')).map(r => r.textContent.replace(/\s+/g, ' ')).find(t => /Test Day/.test(t)) || '');
        note('test-day-week', /5 tests/.test(rowTxt), 'its row says how many tests: ' + JSON.stringify(rowTxt));
        await p.evaluate(() => openDayView('5')); await wait(400);
        const g = await p.evaluate(() => ({ sheet: document.getElementById('hist-overlay').classList.contains('visible'), title: (document.querySelector('.cs-hero .cs-name') || {}).textContent,
          ticks: document.querySelectorAll('.tr-t').length, go: (document.getElementById('tr-go') || {}).textContent, off: !!(document.getElementById('tr-go') || {}).disabled,
          no: (document.getElementById('tr-no') || {}).textContent, note: (document.querySelector('.tr-note') || {}).textContent, day: !document.getElementById('day-view').hidden,
          tall: Array.from(document.querySelectorAll('#hist-overlay .cs-btn, #hist-overlay .cs-link, #hist-overlay .cs-tick')).every(b => b.getBoundingClientRect().height >= 44) }));
        note('test-day-week', g.sheet && g.title === 'Test day' && g.ticks === 3 && g.go === 'All true, start' && g.off && g.no === 'Not today', 'the ready sheet: ' + JSON.stringify(g));
        note('test-day-week', !g.day && /next good day/.test(g.note || '') && g.tall, 'the day stays shut under it, the note and every tap target 44 px: ' + JSON.stringify([g.day, g.note, g.tall]));
        await p.evaluate(() => { const t = document.querySelectorAll('.tr-t'); t[0].click(); t[1].click(); });
        note('test-day-week', await p.evaluate(() => document.getElementById('tr-go').disabled), 'two of three ticks keep Start off');
        await p.evaluate(() => document.querySelectorAll('.tr-t')[2].click());
        note('test-day-week', !(await p.evaluate(() => document.getElementById('tr-go').disabled)), 'all three ticks turn it on');
        await p.evaluate(() => document.getElementById('tr-no').click()); await wait(300);
        note('test-day-week', !(await sheet(p)) && !(await dayOpen(p)), 'Not today closes it and no day opens');
        await p.evaluate(() => openDayView('5')); await wait(400);
        note('test-day-week', await p.evaluate(() => document.querySelectorAll('.tr-t:checked').length === 0 && document.getElementById('tr-go').disabled), 'a second visit asks again (nothing was kept)');
        await p.evaluate(() => { document.querySelectorAll('.tr-t').forEach(t => t.click()); document.getElementById('tr-go').click(); }); await wait(600);
        const cards = await p.evaluate(() => Array.from(document.querySelectorAll('#day-view .checklist-item[data-test-id]')).map(c => [c.dataset.testId, c.dataset.sets]));
        note('test-day-week', (await dayOpen(p)) && !(await sheet(p)), 'Start opens the day');
        note('test-day-week', JSON.stringify(cards) === JSON.stringify([['vj', '3'], ['tw', '3'], ['sh', '3'], ['pl', '2'], ['yo-yo-ir1', '1']]), 'five test cards, each with as many sets as the test has tries (the programme wrote 1 and 2): ' + JSON.stringify(cards));
        const rows = await p.evaluate(() => ({ vj: document.querySelectorAll('#day-view .checklist-item[data-test-id="vj"] .tl-row').length, yo: document.querySelectorAll('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .tl-row').length, kg: document.querySelectorAll('#day-view .checklist-item[data-test-id] .ex-set-weight').length }));
        note('test-day-week', rows.vj === 3 && rows.yo === 1 && rows.kg === 0, 'try rows match the tries and no card has a kg box: ' + JSON.stringify(rows));
        // a day under way is never stopped
        await unfold(p, 'vj');
        await p.fill(card('vj') + ' .tl-row[data-set-idx="0"] .tl-in', '41'); await wait(200);
        await p.evaluate(() => { testGate.ok = {}; closeDayView(); }); await wait(300);
        await p.evaluate(() => openDayView('5')); await wait(400);
        note('test-day-week', (await dayOpen(p)) && !(await sheet(p)), 'a day under way (a try is in) opens with no ready list');
        note('test-day-week', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // the under-16 line
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4, version: 'u16' }) });
        await p.evaluate(() => openDayView('5')); await wait(400);
        const ad = await p.evaluate(() => (document.querySelector('#hist-overlay .cs-adult') || {}).textContent);
        note('test-day-week', ad === 'An adult is with you, start to finish.', 'the under-16 version keeps its adult line on the ready sheet: ' + JSON.stringify(ad));
        await ctx.close();
      }
      // Farsi
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4, lang: 'fa' }) });
        await p.evaluate(() => openDayView('5')); await wait(500);
        const f = await p.evaluate(() => ({ rtl: document.documentElement.dir, title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, go: (document.getElementById('tr-go') || {}).textContent,
          t0: (document.querySelector('.tr-t + span') || {}).textContent, no: (document.getElementById('tr-no') || {}).textContent, latin: /[A-Za-z]/.test(document.querySelector('#hist-overlay .readiness-modal').textContent.replace(/Yo-Yo|IR1/g, '')) }));
        note('test-day-week', f.rtl === 'rtl' && f.title === 'روز آزمون' && f.go === 'همه درست است، شروع کنیم' && f.t0 === 'خوب خوابیده‌ام.' && f.no === 'امروز نه' && !f.latin, 'the ready sheet in Farsi, right to left: ' + JSON.stringify(f));
        await p.evaluate(() => { document.querySelectorAll('.tr-t').forEach(t => t.click()); document.getElementById('tr-go').click(); }); await wait(600);
        await unfold(p, 'vj');
        await p.fill(card('vj') + ' .tl-row[data-set-idx="0"] .tl-in', '50'); await p.fill(card('vj') + ' .tl-row[data-set-idx="1"] .tl-in', '52'); await p.fill(card('vj') + ' .tl-row[data-set-idx="2"] .tl-in', '51'); await wait(300);
        const w = await p.evaluate(() => ({ unit: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-uw') || {}).textContent, res: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-verdict') || {}).textContent,
          n: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-n') || {}).textContent }));
        note('test-day-week', w.unit === 'سانتی‌متر' && w.res === 'عدد شروع شما', 'a test card in Farsi: the unit word and the first number: ' + JSON.stringify(w));
        note('test-day-week', p.errs.length === 0, 'no page errors in Farsi: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }

      // ── the guide behind the ⓘ ──
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4 }) });
        await p.evaluate(() => { testGate.ok['5'] = true; openDayView('5'); }); await wait(500);
        const btn = await p.evaluate(() => Array.from(document.querySelectorAll('#day-view .checklist-item[data-test-id]')).map(c => !!c.querySelector('.ex-about')));
        note('test-guide', btn.length === 5 && btn.every(Boolean), 'every test card has its ⓘ: ' + JSON.stringify(btn));
        await p.evaluate(() => document.querySelector('#day-view .checklist-item[data-test-id="vj"] .ex-about').click()); await wait(500);
        const g = await p.evaluate(() => {
          const m = document.querySelector('#hist-overlay .readiness-modal');
          const sec = k => !!m.querySelector('[data-sec="' + k + '"]');
          const box = m.querySelector('.tg-box'), tw = m.querySelector('.tg-tw');
          return { open: document.getElementById('hist-overlay').classList.contains('visible'), title: (m.querySelector('.cs-name') || {}).textContent,
            secs: ['why', 'caution', 'equipment', 'setup', 'helper', 'steps', 'tries', 'record', 'mistakes', 'standard', 'clearChange', 'when', 'tables'].filter(k => !sec(k)),
            steps: m.querySelectorAll('.tg-step').length, facts: (m.querySelector('.tg-facts') || {}).textContent, boxes: m.querySelectorAll('.tg-box').length,
            boxOver: box && getComputedStyle(box).overflowY, boxScrolls: box && box.scrollHeight > box.clientHeight + 4, twOver: tw && getComputedStyle(tw).overflowX,
            sideways: m.scrollWidth - m.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, table: !!m.querySelector('.tg-table th'), rows: m.querySelectorAll('.tg-table tbody tr').length,
            spine: !!document.querySelector('.ex-sheet, #ex-sheet.visible') };
        });
        note('test-guide', g.open && g.title === 'Vertical Jump' && g.secs.length === 0, 'the ⓘ opens the test guide with every part (missing: ' + JSON.stringify(g.secs) + '): ' + JSON.stringify([g.open, g.title]));
        note('test-guide', g.steps === 4 && /3 tries/.test(g.facts) && /cm/.test(g.facts) && /best counts/.test(g.facts), 'the steps and the fact line: ' + JSON.stringify([g.steps, g.facts]));
        note('test-guide', g.boxes === 3 && g.boxOver === 'auto' && g.boxScrolls, 'the long parts scroll in their own box: ' + JSON.stringify([g.boxes, g.boxOver, g.boxScrolls]));
        note('test-guide', g.table && g.rows === 3 && g.twOver === 'auto' && g.doc <= 1, 'a table is in a box that scrolls sideways, the page does not: ' + JSON.stringify([g.rows, g.twOver, g.doc]));
        note('test-guide', !g.spine, 'the exercise About sheet did not open instead');
        await p.evaluate(() => document.getElementById('tg-close').click()); await wait(300);
        note('test-guide', !(await sheet(p)), 'Close closes it');
        await p.evaluate(() => document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .ex-about').click()); await wait(400);
        note('test-guide', (await txt(p, '#hist-overlay .cs-name')) === 'Yo-Yo IR1', 'the Yo-Yo card has its own guide');
        note('test-guide', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }

      // ── typing the results ──
      {
        const P = tprog(H, { week: 4 });
        const cyc = P.currentCycleIndex;
        const seed = { _tests: {
          vj: [{ at: ago(21), week: 1, dayId: '5', cycle: cyc, tries: [42, 43, 41], extra: {}, value: 43, unit: 'cm' }],
          sh: [{ at: ago(28), week: 0, dayId: '5', cycle: cyc, tries: [5.9], extra: {}, value: 5.9, unit: 's' }, { at: ago(27), week: 0, dayId: '6', cycle: cyc, tries: [5.7], extra: {}, value: 5.7, unit: 's' }],
          pl: [{ at: ago(21), week: 1, dayId: '5', cycle: cyc, tries: [50, 56], extra: {}, value: 53, unit: 's' }],
        } };
        const { ctx, p } = await open({ prog: P, seed });
        await p.evaluate(() => { testGate.ok['5'] = true; openDayView('5'); }); await wait(500);
        await unfold(p, 'vj');
        // a tick with no number in it does nothing
        await p.evaluate(() => document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-row[data-set-idx="0"] .ex-set-check').click()); await wait(200);
        note('results-entry', !(await p.evaluate(() => document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-row').classList.contains('done'))), 'a tick on an empty try does nothing');
        // Persian digits, a decimal comma
        await p.fill(card('vj') + ' .tl-row[data-set-idx="0"] .tl-in', '۴۷'); await wait(150);
        const r0 = await p.evaluate(() => ({ v: document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-row .tl-in').value, done: document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-row').classList.contains('done'),
          big: !document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-result').hidden }));
        note('results-entry', r0.v === '۴۷' || r0.v === '47', 'Persian digits are accepted: ' + JSON.stringify(r0));
        note('results-entry', r0.done && !r0.big, 'a typed try is done, the number waits for every try: ' + JSON.stringify(r0));
        await p.fill(card('vj') + ' .tl-row[data-set-idx="1"] .tl-in', '49,5'); await p.fill(card('vj') + ' .tl-row[data-set-idx="2"] .tl-in', '48'); await wait(300);
        const r1 = await p.evaluate(() => { const c = document.querySelector('#day-view .checklist-item[data-test-id="vj"]'); return { second: c.querySelector('.tl-row[data-set-idx="1"] .tl-in').value, n: c.querySelector('.tl-n').textContent,
          u: c.querySelector('.tl-u').textContent, verdict: c.querySelector('.tl-verdict').textContent, real: c.querySelector('.tl-verdict').classList.contains('is-real'), checked: c.classList.contains('checked'),
          unitWords: Array.from(c.querySelectorAll('.tl-uw')).map(x => x.textContent).join('|'), line: c.querySelector('.done-line, .ex-done-line') ? c.querySelector('.done-line, .ex-done-line').textContent : null }; });
        note('results-entry', r1.second === '49.5', 'the comma becomes a point: ' + JSON.stringify(r1.second));
        note('results-entry', r1.n === '49.5' && r1.u === 'cm' && r1.checked, 'the number by the rule (best of 47, 49.5, 48) and the card counts as done: ' + JSON.stringify([r1.n, r1.u, r1.checked]));
        note('results-entry', r1.verdict === '+6.5 cm from your start (43): a real change' && r1.real, 'the verdict: ' + JSON.stringify(r1.verdict));
        note('results-entry', r1.unitWords === 'cm|cm|cm', 'every try box has its unit word: ' + JSON.stringify(r1.unitWords));
        const t1 = await key(p, '_tests');
        const vj = t1 && t1.vj;
        note('results-entry', vj && vj.length === 2 && vj[1].week === 4 && vj[1].dayId === '5' && vj[1].value === 49.5 && vj[1].unit === 'cm' && JSON.stringify(vj[1].tries) === '[47,49.5,48]', 'saved in <id>_tests, one entry for this test day beside the old one: ' + JSON.stringify(vj));
        await p.fill(card('vj') + ' .tl-row[data-set-idx="2"] .tl-in', '52'); await wait(300);
        const t2 = await key(p, '_tests');
        note('results-entry', t2.vj.length === 2 && t2.vj[1].value === 52 && t2.vj[1].tries[2] === 52, 'typing again replaces the entry, never adds one: ' + JSON.stringify(t2.vj[1]));
        // real change: age 18 or more needs the bigger number; "inside a normal day"; the start number; week 0
        const vd = await p.evaluate(() => { DATA.athlete.age = 20; const a = testVerdict('vj', 49, { week: 4 }); const b = testVerdict('vj', 51, { week: 4 }); delete DATA.athlete.age; const c = testVerdict('vj', 44, { week: 0 }); const d = testVerdict('bj', 44, { week: 4 }); const e = testVerdict('vj', 36, { week: 4 });
          return { a, b, c, d, e }; });
        note('results-entry', vd.a.text === '+6 cm: inside a normal day, keep going' && !vd.a.real && vd.b.real, 'from 18 the line is 7 cm: ' + JSON.stringify([vd.a.text, vd.b.text]));
        note('results-entry', vd.c.text === 'Your start number' && vd.d === null, 'week 0 says Your start number, an unknown test says nothing: ' + JSON.stringify([vd.c, vd.d]));
        note('results-entry', /real drop/.test(vd.e.text) && !vd.e.real, 'a real change the wrong way is not praised: ' + JSON.stringify(vd.e.text));
        // seconds, less is better; the baseline is the mean of the two week-0 days
        await unfold(p, 'sh');
        await p.fill(card('sh') + ' .tl-row[data-set-idx="0"] .tl-in', '5,6'); await p.fill(card('sh') + ' .tl-row[data-set-idx="1"] .tl-in', '5.5'); await p.fill(card('sh') + ' .tl-row[data-set-idx="2"] .tl-in', '5.7'); await wait(300);
        const sh = await p.evaluate(() => { const c = document.querySelector('#day-view .checklist-item[data-test-id="sh"]'); return { n: c.querySelector('.tl-n').textContent, u: c.querySelector('.tl-u').textContent, v: c.querySelector('.tl-verdict').textContent, base: testBaseline('sh'), gap: testBaselineGap('sh') }; });
        note('results-entry', sh.n === '5.5' && sh.u === 'seconds' && sh.base === 5.8 && !sh.gap, 'seconds: the lowest counts, the start is the mean of week 0: ' + JSON.stringify(sh));
        note('results-entry', sh.v === '−0.3 seconds from your start (5.8): a real change', 'less is better: ' + JSON.stringify(sh.v));
        // the average rule, the extra box
        await unfold(p, 'pl');
        await p.fill(card('pl') + ' .tl-row[data-set-idx="0"] .tl-in', '60'); await p.fill(card('pl') + ' .tl-row[data-set-idx="1"] .tl-in', '65'); await wait(250);
        note('results-entry', (await txt(p, card('pl') + ' .tl-n')) === '62.5', 'the average rule: ' + JSON.stringify(await txt(p, card('pl') + ' .tl-n')));
        await unfold(p, 'tw');
        await p.fill(card('tw') + ' .tl-x', '30'); await p.fill(card('tw') + ' .tl-row[data-set-idx="0"] .tl-in', '4.1'); await p.fill(card('tw') + ' .tl-row[data-set-idx="1"] .tl-in', '4.3'); await p.fill(card('tw') + ' .tl-row[data-set-idx="2"] .tl-in', '4.2'); await wait(300);
        const tw = await key(p, '_tests');
        note('results-entry', tw.tw && tw.tw[0].extra && tw.tw[0].extra.start === 30 && tw.tw[0].value === 4.3 && tw.tw[0].unit === 'm', 'the extra box is saved with the entry: ' + JSON.stringify(tw.tw));
        await p.evaluate(() => { const c = document.querySelector('#day-view .checklist-item[data-test-id="tw"]'); c.querySelector('.tl-x').scrollIntoView(); });
        note('results-entry', await p.evaluate(() => { const x = document.querySelector('#day-view .checklist-item[data-test-id="tw"] .tl-x'); return x.getBoundingClientRect().bottom <= document.querySelector('#day-view .checklist-item[data-test-id="tw"] .tl-row').getBoundingClientRect().top; }), 'the extra box sits above the try boxes');
        note('results-entry', await p.evaluate(() => Array.from(document.querySelectorAll('#day-view .checklist-item[data-test-id] .tl-in, #day-view .checklist-item[data-test-id] .ex-set-check')).filter(e => e.getBoundingClientRect().height > 0).every(e => e.getBoundingClientRect().height >= 44)), 'every box and tick is 44 px or more');
        // a week-0 gap: two days too far apart ask for a third (part 5b draws the ask)
        const gap = await p.evaluate(() => { const o = testsLoad(); o['yo-yo-ir1'] = [{ at: '2026-01-01', week: 0, dayId: '5', cycle: 0, tries: [1000], extra: {}, value: 1000, unit: 'm' }, { at: '2026-01-02', week: 0, dayId: '6', cycle: 0, tries: [1200], extra: {}, value: 1200, unit: 'm' }]; testsSave(o); return { gap: testBaselineGap('yo-yo-ir1'), base: testBaseline('yo-yo-ir1') }; });
        note('results-entry', gap.gap === true && gap.base === 1100, 'two week-0 days further apart than a real change are flagged: ' + JSON.stringify(gap));
        // the coach's preview writes nothing
        await p.evaluate(() => { window.IS_PREVIEW = true; testsLoad.mem = {}; localStorage.removeItem(ATHLETE_ID + '_tests'); testRecord(testOf('vj'), '5', [40, 41, 42], {}, 42); });
        note('results-entry', (await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_tests'))) === null && (await p.evaluate(() => testEntries('vj').length)) === 1, 'the coach preview keeps the entry in memory and writes no key');
        note('results-entry', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }

      // ── the Yo-Yo player ──
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4 }), init: 'window.__locks=0;Object.defineProperty(navigator,"wakeLock",{configurable:true,value:{request:async()=>{window.__locks++;return {release:async()=>{window.__locks--;},addEventListener(){}};}}});' });
        await p.evaluate(() => { testGate.ok['5'] = true; openDayView('5'); }); await wait(500);
        await unfold(p, 'yo-yo-ir1');
        const btn = await p.evaluate(() => ({ yo: !!document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .tl-play'), others: document.querySelectorAll('#day-view .checklist-item[data-test-id]:not([data-test-id="yo-yo-ir1"]) .tl-play').length,
          txt: (document.querySelector('.tl-play') || {}).textContent }));
        note('yoyo-player', btn.yo && btn.others === 0 && btn.txt === 'Play the beeps', 'only the Yo-Yo card has Play the beeps: ' + JSON.stringify(btn));
        const plan = await p.evaluate(() => { const r = yoyoPlan(); return { n: r.length, last: r[r.length - 1].dist, first: [r[0].lv, r[0].kmh, r[0].go], l9: r[1].lv, speeds: [r[0].kmh, r[90].kmh], leg: Math.round((r[0].turn - r[0].go) * 100) / 100, gap: Math.round((r[1].go - r[0].home) * 100) / 100 }; });
        note('yoyo-player', plan.n === 91 && plan.last === 3640 && plan.first.join() === '5,10,5' && plan.l9 === 9 && plan.speeds.join() === '10,19' && plan.leg === 7.2 && plan.gap === 10, 'the published timetable (91 shuttles, 3640 m, 10 s recovery): ' + JSON.stringify(plan));
        await p.click(card('yo-yo-ir1') + ' .tl-play'); await wait(400);
        const a = await p.evaluate(() => { const o = document.getElementById('yoyoOverlay'); const cs = getComputedStyle(o); return { vis: o.classList.contains('visible'), pos: cs.position, z: cs.zIndex, text: o.textContent.replace(/\s+/g, ' '), go: !!document.getElementById('yy-go'), snd: !!document.getElementById('yy-snd'),
          ctx: typeof _restAC !== 'undefined' && !!_restAC, w: o.getBoundingClientRect().width, h: o.getBoundingClientRect().height, iw: innerWidth, ih: innerHeight }; });
        note('yoyo-player', a.vis && a.pos === 'fixed' && Number(a.z) > 213 && a.w === a.iw && a.h === a.ih && a.go && a.snd && /Yo-Yo IR1 test/.test(a.text), 'the player opens full screen, over Guided and the sheets: ' + JSON.stringify([a.vis, a.pos, a.z, a.w, a.h]));
        note('yoyo-player', a.ctx, 'the tap primes the app\'s own audio context');
        await p.click('#yy-go'); await wait(500);
        const s0 = await p.evaluate(() => ({ phase: document.getElementById('yoyoOverlay').dataset.phase, running: YY.running, lock: window.__locks, lvl: document.querySelector('.yy-level').textContent, speed: document.querySelector('.yy-speed').textContent,
          left: document.querySelector('.yy-left').textContent, ph: document.querySelector('.yy-phase').textContent, dist: document.querySelector('.yy-dist').textContent, body: document.body.style.overflow }));
        note('yoyo-player', s0.running && s0.phase === 'count' && s0.lock === 1 && s0.body === 'hidden', 'it starts on the five-second countdown with the screen kept on: ' + JSON.stringify([s0.running, s0.phase, s0.lock]));
        note('yoyo-player', /Level 5, shuttle 1 of 1/.test(s0.lvl) && s0.speed === '10 km/h' && /^\d\.\d$/.test(s0.left) && /Get ready/.test(s0.ph) && s0.dist === '0 m', 'level, speed, a big clock and the phase in words: ' + JSON.stringify([s0.lvl, s0.speed, s0.left, s0.ph, s0.dist]));
        // jump the clock: time comes from timestamps, so moving the start back is the same as waiting
        const at = async (sec, want) => {
          await p.evaluate(s => { YY.t0 = Date.now() - s * 1000; }, sec); await wait(260);
          return p.evaluate(() => ({ phase: document.getElementById('yoyoOverlay').dataset.phase, ph: document.querySelector('.yy-phase').textContent, lvl: document.querySelector('.yy-level').textContent, dist: document.querySelector('.yy-dist').textContent, left: document.querySelector('.yy-left').textContent }));
        };
        const out = await at(6, 'out');
        note('yoyo-player', out.phase === 'out' && /20 m line/.test(out.ph), 'one second after the first beep: run out: ' + JSON.stringify(out));
        const back = await at(5 + 7.2 + 1, 'back');
        note('yoyo-player', back.phase === 'back' && /back to the start line/.test(back.ph), 'then back: ' + JSON.stringify(back));
        const rest = await at(5 + 14.4 + 3, 'rest');
        note('yoyo-player', rest.phase === 'rest' && /Recovery/.test(rest.ph) && /^Next: level 9, shuttle 1 of 1/.test(rest.lvl) && rest.dist === '40 m' && Number(rest.left) > 6 && Number(rest.left) < 8, 'then ten seconds of recovery, the next level named, the distance counted: ' + JSON.stringify(rest));
        const later = await at(5 + 14.4 + 10 + 2 * 6 + 10 + 7, 'later');
        note('yoyo-player', /Level 11/.test(later.lvl) || /level 11/.test(later.lvl), 'a later moment lands on the right level: ' + JSON.stringify(later));
        // Back on a running test asks two taps instead of closing
        await p.evaluate(() => { const b = topLayer(); if (b) b(); }); await wait(200);
        const armed = await p.evaluate(() => ({ vis: document.getElementById('yoyoOverlay').classList.contains('visible'), running: YY.running, stop: document.getElementById('yy-stop').textContent }));
        note('yoyo-player', armed.vis && armed.running && armed.stop === 'Tap again to end the test', 'Back on a running test arms the two-tap stop, it does not close: ' + JSON.stringify(armed));
        await p.evaluate(() => document.getElementById('yy-stop').click()); await wait(300);
        const res = await p.evaluate(() => ({ running: YY.running, lock: window.__locks, big: (document.querySelector('.yy-big') || {}).textContent, vo2: (document.querySelector('.yy-vo2') || {}).textContent, last: (document.querySelector('.yy-level') || {}).textContent,
          tries: document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .tl-in').value }));
        const dn = Math.floor(res.big ? parseInt(res.big, 10) : 0);
        note('yoyo-player', !res.running && res.lock === 0 && dn > 0 && dn % 40 === 0, 'the second tap ends it, the screen lock goes, the result shows (one shuttle off for the missed one): ' + JSON.stringify(res));
        const exp = (dn * 0.0084 + 36.4).toFixed(1);
        note('yoyo-player', res.vo2 === 'VO2max estimate ≈ ' + exp && res.tries === String(dn), 'VO2max by Bangsbo\'s formula, and the distance fills the card\'s one try: ' + JSON.stringify([res.vo2, exp, res.tries]));
        await p.evaluate(() => document.getElementById('yy-p').click()); await wait(200);
        const plus = await p.evaluate(() => ({ big: parseInt(document.querySelector('.yy-big').textContent, 10), tries: document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .tl-in').value }));
        note('yoyo-player', plus.big === dn + 40 && plus.tries === String(dn + 40), '+ 40 adds one shuttle and the card follows: ' + JSON.stringify(plus));
        await p.evaluate(() => document.getElementById('yy-m').click()); await p.evaluate(() => document.getElementById('yy-m').click()); await wait(200);
        const minus = await p.evaluate(() => parseInt(document.querySelector('.yy-big').textContent, 10));
        note('yoyo-player', minus === Math.max(0, dn - 40), '− 40 takes one off: ' + minus);
        await p.evaluate(() => { const b = topLayer(); if (b) b(); }); await wait(250);
        note('yoyo-player', !(await p.evaluate(() => document.getElementById('yoyoOverlay').classList.contains('visible'))), 'once it is over, Back closes the player');
        const saved = await key(p, '_tests');
        const yo = saved && saved['yo-yo-ir1'];
        note('yoyo-player', yo && yo.length === 1 && yo[0].unit === 'm' && yo[0].value === Math.max(0, dn - 40) && yo[0].week === 4, 'the distance is saved as the test\'s entry (metres): ' + JSON.stringify(yo));
        note('yoyo-player', await p.evaluate(() => document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"]').classList.contains('checked')) === true, 'the card counts as done once a distance is in (even 0 m: the test was taken)');
        // a full run to the end
        await p.evaluate(() => { document.querySelector('#day-view .checklist-item[data-test-id="yo-yo-ir1"] .tl-play').click(); }); await wait(300);
        await p.click('#yy-go'); await wait(300);
        await p.evaluate(() => { YY.t0 = Date.now() - (YY.runs[YY.runs.length - 1].home + 2) * 1000; }); await wait(400);
        const full = await p.evaluate(() => ({ running: YY.running, phase: document.querySelector('#yoyoOverlay .yy-phase').textContent, big: parseInt(document.querySelector('.yy-big').textContent, 10) }));
        note('yoyo-player', !full.running && full.big === 3640 && /All levels done/.test(full.phase), 'run to the end: all levels done, 3640 m: ' + JSON.stringify(full));
        note('yoyo-player', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }

      // ── the walls: a test number reaches nothing that reads weights or reps ──
      {
        const P = tprog(H, { week: 4 });
        const seed = { _1rm: [{ lift: 'Barbell Back Squat', kg: 100, w: '80', r: '6', rpe: 7, d: ago(5), t: Date.now() - 5 * 86400000 }] };
        const { ctx, p } = await open({ prog: P, seed });
        const before = await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_1rm'));
        await p.evaluate(() => { testGate.ok['5'] = true; openDayView('5'); }); await wait(500);
        for (const [id, vals] of [['vj', ['47', '49', '48']], ['tw', ['4.1', '4.3', '4.2']], ['sh', ['5.6', '5.5', '5.7']], ['pl', ['60', '65']], ['yo-yo-ir1', ['1240']]]) {
          await unfold(p, id);
          for (let i = 0; i < vals.length; i++) await p.fill(card(id) + ' .tl-row[data-set-idx="' + i + '"] .tl-in', vals[i]);
        }
        await wait(300);
        // the set logs: ticks and the typed number only
        const logs = await p.evaluate(() => ['Vertical Jump', 'Seated Throw', '5-10-5 Shuttle', 'Plank Hold', 'Yo-Yo IR1'].map(n => ({ n, log: JSON.parse(localStorage.getItem(ATHLETE_ID + '_setlog_' + n.replace(/\s+/g, '_')) || '[]') })));
        const clean = logs.every(l => l.log.length > 0 && l.log.every(s => (s.w === '' || s.w == null) && (s.n === '' || s.n == null) && (s.r === '' || s.r == null) && s.d === true && s.t));
        note('test-walls', clean, 'the set logs hold the typed number as `t` and a tick, never w, n or r: ' + JSON.stringify(logs.map(l => l.log[0])));
        note('test-walls', await p.evaluate(() => document.querySelectorAll('#day-view .checklist-item[data-test-id] .ex-set-weight, #day-view .checklist-item[data-test-id] .ex-set-reps, #day-view .checklist-item[data-test-id] .ex-set-unit').length === 0), 'no card draws a kg, reps or unit box');
        // last time, the ghost line and the kg paint
        const lt = await p.evaluate(() => ({ strips: document.querySelectorAll('#day-view .checklist-item[data-test-id] .lt-strip, #day-view .checklist-item[data-test-id] .ex-last').length, hist: historyFor('Vertical Jump').length, rec: recordsItself('Vertical Jump', ''), tn: testNameOf('Vertical Jump'), other: testNameOf('Barbell Back Squat') }));
        note('test-walls', lt.strips === 0 && lt.hist === 0 && lt.rec === false && lt.tn === true && lt.other === false, 'no last-time strip, no history, no record for a test name: ' + JSON.stringify(lt));
        // history built from a server row that has a test card in it
        const hf = await p.evaluate(() => { const rows = [{ completed_on: '2026-11-01', day: 5, log: [{ ex: 'Vertical Jump', test: true, sets: [{ w: '', n: null, r: '', d: true }] }, { ex: 'Barbell Back Squat', sets: [{ w: '80', n: 5, r: '7', d: true }] }] },
          { completed_on: '2026-11-02', day: 5, log: [{ ex: 'Vertical Jump', sets: [{ w: '45', n: 3, r: '', d: true }] }] }];
          return histFromRows(rows).map(s => s.entries.map(e => e.ex)); });
        note('test-walls', JSON.stringify(hf) === '[["Barbell Back Squat"],[]]', 'a server row\'s test card (marked, or by a test\'s name) never enters the history: ' + JSON.stringify(hf));
        // Footprint, both twins' app half
        const fp = await p.evaluate(() => { const ctx = typeof fpCtx === 'function' ? fpCtx(null) : null; const e = (ex, test) => Object.assign({ ex, block: 'Main', sets: [{ w: '80', n: 5, r: '7', d: true }, { w: '80', n: 5, r: '7', d: true }, { w: '80', n: 5, r: '7', d: true }] }, test ? { test: true } : {});
          const a = footprintOf({ date: '2026-12-01', rpe: 7, mins: 40, log: [e('Barbell Back Squat')] }, ctx), b = footprintOf({ date: '2026-12-01', rpe: 7, mins: 40, log: [e('Barbell Back Squat'), e('Vertical Jump', true)] }, ctx);
          return { same: JSON.stringify(a) === JSON.stringify(b), a: a && Object.keys(a).length }; });
        note('test-walls', fp.same && fp.a > 0, 'Footprint is the same with or without a marked test card in the log: ' + JSON.stringify(fp));
        // finish the day (rate it first), then read what left the phone
        await p.evaluate(() => { localStorage.setItem(ATHLETE_ID + '_srpe_5', '7'); finishDay('5'); }); await wait(1500);
        const done = await p.evaluate(() => ({ stamp: localStorage.getItem(ATHLETE_ID + '_completed_d5') != null, rec: localStorage.getItem(ATHLETE_ID + '_1rm'),
          saved: (window.__STUB.params || []).filter(x => x[0] === 'save_session').map(x => x[1]) }));
        note('test-walls', done.stamp && done.rec === before, 'Done files no record: the Personal Records key is untouched: ' + JSON.stringify([done.rec === before]));
        const log = done.saved.length ? done.saved[done.saved.length - 1].p_session.log : [];
        const tl = log.filter(e => ['Vertical Jump', 'Seated Throw', '5-10-5 Shuttle', 'Plank Hold', 'Yo-Yo IR1'].indexOf(e.ex) >= 0);
        note('test-walls', tl.length === 5 && tl.every(e => e.test === true && e.reps == null && e.sets.every(s => s.w === '' && s.n == null && s.r === '' && s.d === true)), 'the session sent to the server marks every test card and carries no weight or reps: ' + JSON.stringify(tl[0]));
        const summary = done.saved.length ? done.saved[done.saved.length - 1].p_session.summary : '';
        const lines = String(summary).split('\n').filter(l => /Vertical Jump|Seated Throw|Shuttle|Plank Hold|Yo-Yo/.test(l));
        note('test-walls', lines.length > 0 && lines.every(l => !/\bkg\b|\d\s*x\s*\d|×/.test(l) && !/(49|4\.3|5\.5|62\.5|1240)/.test(l)), 'the summary lines of the report carry no kg, no reps and no test number: ' + JSON.stringify(lines));
        note('test-walls', !/Tests:/.test(summary), 'no "Tests:" block in the report (the coach parser would read it as the last card\'s gear): ' + JSON.stringify(summary.slice(-80)));
        // after Done the finished day's copy keeps the number
        const after = await p.evaluate(() => ({ v: document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-n').textContent, t: JSON.parse(localStorage.getItem(ATHLETE_ID + '_tests') || '{}').vj }));
        note('test-walls', after.v === '49' && after.t && after.t.length === 1 && after.t[0].value === 49, 'the finished day still shows the number, and <id>_tests keeps it: ' + JSON.stringify([after.v, after.t && after.t[0].value]));
        note('test-walls', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }

      // ── dormant: a programme with no tests is what it was ──
      {
        const A = tprog(H, { week: 4, noTests: true });   // the same course, no tests, no test day
        const { ctx, p } = await open({ prog: A });
        await p.evaluate(() => openDayView('1')); await wait(500);
        const base = await p.evaluate(() => ({ html: document.getElementById('day-view').innerHTML.replace(/\s+/g, ' ').replace(/id="[^"]*\d{6,}[^"]*"/g, ''), cards: document.querySelectorAll('#day-view .checklist-item').length,
          tl: document.querySelectorAll('#day-view .tl-wrap, #day-view [data-test-id], #day-view .tl-play').length, tests: typeof testsOf === 'function' ? testsOf() : null, gate: testGate('1'), key: localStorage.getItem(ATHLETE_ID + '_tests') }));
        note('test-dormant', base.cards > 3 && base.tl === 0 && base.tests === null && base.gate === false && base.key === null, 'no tests: no test body, no gate, no key: ' + JSON.stringify([base.cards, base.tl, base.tests, base.gate, base.key]));
        // a card with a testId but no list is an ordinary card, and a testDay day with no list opens with no ready sheet
        await ctx.close();
        const B = tprog(H, { week: 4, noTests: true });
        B.workouts.days[0].testDay = true;
        B.workouts.days[0].blocks[1].exercises[0].testId = 'ghost';
        const { ctx: c2, p: p2 } = await open({ prog: B });
        await p2.evaluate(() => openDayView('1')); await wait(500);
        const g = await p2.evaluate(() => ({ open: !document.getElementById('day-view').hidden, sheet: document.getElementById('hist-overlay').classList.contains('visible'), tl: document.querySelectorAll('#day-view .tl-wrap').length,
          weights: document.querySelectorAll('#day-view .checklist-item .ex-set-weight').length, sub: Array.from(document.querySelectorAll('#home-overview .dc-row')).map(r => r.textContent.replace(/\s+/g, ' ')).join('|') }));
        note('test-dormant', g.open && !g.sheet && g.tl === 0 && g.weights > 0 && !/ tests?\b/.test(g.sub), 'a testDay or a testId with no `tests` list changes nothing: ' + JSON.stringify([g.open, g.sheet, g.tl, g.weights]));
        // the same programme plus a `tests` list but a day with no test cards: day 1 is byte for byte the same card list
        await c2.close();
        const C = tprog(H, { week: 4, noTests: true }); C.tests = testsContent();
        const { ctx: c3, p: p3 } = await open({ prog: C });
        await p3.evaluate(() => openDayView('1')); await wait(500);
        const withList = await p3.evaluate(() => document.getElementById('day-view').innerHTML.replace(/\s+/g, ' ').replace(/id="[^"]*\d{6,}[^"]*"/g, ''));
        note('test-dormant', withList === base.html, 'a `tests` list does not change a day with no test card (the day\'s HTML is identical): ' + (withList === base.html ? 'same' : 'different, ' + withList.length + ' vs ' + base.html.length));
        const dq = await p3.evaluate(() => { const c = Array.from(document.querySelectorAll('#day-view .checklist-item')).find(x => x.querySelector('.ex-set-weight')) || document.querySelector('#day-view .checklist-item'); return { ex: typeof c.dataset.testId, set: !!c.querySelector('.ex-set-weight') }; });
        note('test-dormant', dq.ex === 'undefined' && dq.set, 'an ordinary card keeps its kg box: ' + JSON.stringify(dq));
        note('test-dormant', p.errs.length === 0 && p2.errs.length === 0 && p3.errs.length === 0, 'no page errors: ' + [p, p2, p3].map(x => x.errs.slice(0, 2).join(' | ')).join(' / '));
        await c3.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}

function check(name) {
  return async () => {
    const R = await suite();
    const rows = R[name] || [];
    const bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}

const NAMES = ['test-day-week', 'test-guide', 'results-entry', 'yoyo-player', 'test-walls', 'test-dormant'];
const CHECKS5 = {};
NAMES.forEach(n => { CHECKS5[n] = check(n); });
module.exports = { CHECKS5, tprog, testsContent };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS5[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 1800) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
