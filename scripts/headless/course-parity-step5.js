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
const { startContent } = require('./course-parity-step4.js');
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
      warmup: ['Easy jog · 2 minutes', 'Leg swings · 8 each leg'], warmup_fa: ['دویدن آرام · ۲ دقیقه', 'تاب دادن پا · ۸ تا با هر پا'],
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
        const wu = await p.evaluate(() => ({ eye: (document.querySelector('#hist-overlay .ax-eyebrow') || {}).textContent, warm: Array.from(document.querySelectorAll('#tr-warm li')).map(l => l.textContent), after: !!document.querySelector('#tr-rules ~ #tr-warm') }));
        note('test-day-week', wu.eye === 'Before you test' && wu.warm.length === 2 && wu.after, 'the sheet is headed Before you test and shows the warm-up under the order (its first line points below): ' + JSON.stringify(wu));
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
      // stage146 (the block-week walk): the under-16 tick only on the under-16 version, the junior line a note under the list for everyone
      for (const ver of ['adult', 'u16']) {
        const P = tprog(H, { week: 4, version: ver === 'u16' ? 'u16' : undefined });
        Object.assign(P.tests.day, { readyU16: ['An adult is there the whole time.'], readyU16_fa: ['یک بزرگسال تمام مدت آنجاست.'],
          readyJunior: ['A junior in a growth spurt: skip the sprint.'], readyJunior_fa: ['نوجوان در جهش رشد: دو را انجام ندهید.'] });
        const { ctx, p } = await open({ prog: P });
        await p.evaluate(() => openDayView('5')); await wait(400);
        const r = await p.evaluate(() => ({ ticks: Array.from(document.querySelectorAll('#hist-overlay .tr-t')).map(t => t.parentNode.textContent.trim()),
          junior: (document.querySelector('#hist-overlay .tr-junior') || {}).textContent || null, adult: !!document.querySelector('#hist-overlay .cs-adult') }));
        const ok = ver === 'u16' ? r.ticks.length === 4 && r.ticks[3] === 'An adult is there the whole time.' && !r.adult
                                 : r.ticks.length === 3 && !r.ticks.some(t => /adult/.test(t));
        if (ver === 'adult') { const dz = await p.evaluate(() => [doseText({ kind: 'time', value: '30s' }), doseText({ kind: 'distance', value: '15m' }), doseText({ kind: 'reps', value: '8' }), doseText({ kind: 'time', value: '20s', side: true })]);
          note('test-day-week', JSON.stringify(dz) === JSON.stringify(['30 s', '15 m', '8', '20 s each side']), 'a unit is written one way, 30 s and 15 m (the course wrote 30s and 15m): ' + JSON.stringify(dz)); }
        note('test-day-week', ok && r.junior === 'A junior in a growth spurt: skip the sprint.', ver + ': the under-16 tick only on the under-16 version (no second adult line), the junior line a note, not a tick: ' + JSON.stringify(r));
        await ctx.close();
      }
      // Farsi
      {
        const { ctx, p } = await open({ prog: tprog(H, { week: 4, lang: 'fa' }) });
        await p.evaluate(() => openDayView('5')); await wait(500);
        const f = await p.evaluate(() => ({ rtl: document.documentElement.dir, title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, go: (document.getElementById('tr-go') || {}).textContent,
          eye: (document.querySelector('#hist-overlay .ax-eyebrow') || {}).textContent, warm: (document.querySelector('#tr-warm li') || {}).textContent, s30: AAI18N.t('30s'),
          t0: (document.querySelector('.tr-t + span') || {}).textContent, no: (document.getElementById('tr-no') || {}).textContent, latin: /[A-Za-z]/.test(document.querySelector('#hist-overlay .readiness-modal').textContent.replace(/Yo-Yo|IR1/g, '')) }));
        note('test-day-week', f.rtl === 'rtl' && f.title === 'روز آزمون' && f.go === 'همه درست است، شروع کنیم' && f.t0 === 'خوب خوابیده‌ام.' && f.no === 'امروز نه' && !f.latin && f.eye === 'قبل از آزمون' && /^دویدن آرام.*۲ دقیقه$/.test(f.warm || '') && f.s30 === '۳۰ ثانیه', 'the ready sheet in Farsi, right to left: ' + JSON.stringify(f));
        await p.evaluate(() => { document.querySelectorAll('.tr-t').forEach(t => t.click()); document.getElementById('tr-go').click(); }); await wait(600);
        await unfold(p, 'vj');
        await p.fill(card('vj') + ' .tl-row[data-set-idx="0"] .tl-in', '50'); await p.fill(card('vj') + ' .tl-row[data-set-idx="1"] .tl-in', '52'); await p.fill(card('vj') + ' .tl-row[data-set-idx="2"] .tl-in', '51'); await wait(300);
        const w = await p.evaluate(() => ({ unit: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-uw') || {}).textContent, res: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-verdict') || {}).textContent,
          n: (document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-n') || {}).textContent }));
        note('test-day-week', w.unit === 'سانتی‌متر' && w.res === 'عدد شروع شما', 'a test card in Farsi: the unit word and the first number: ' + JSON.stringify(w));
        const nm = await p.evaluate(async () => {
          const W = () => new Promise(r => setTimeout(r, 300)), fa = x => /[؀-ۿ]/.test(x || '');
          closeHistorySheet(); openTestsPage(); await W();
          const list = Array.from(document.querySelectorAll('#hist-overlay .ts-row b')).map(b => b.textContent);
          openResultsPage(); await W();
          const res = Array.from(document.querySelectorAll('#hist-overlay .rs-name')).map(b => b.textContent);
          AAI18N.addFa({ [String(testListOf()[0].name)]: 'نام فارسی' }); openTestGuide(testListOf()[0].id); await W();
          const guide = (document.querySelector('#hist-overlay .cs-name') || {}).textContent; closeHistorySheet();
          return { list, res, guide, ok: list.length > 0 && res.length > 0 && !list.some(fa) && !res.some(fa) && !fa(guide) };
        });
        note('test-day-week', nm.ok, "a test's name stays English on a Farsi phone, in the list, My results and the guide, even when a word list has it (Amir, 2026-12-07): " + JSON.stringify(nm));
        // the block-week walk (2026-12-07): a warm-up whose Farsi title took its place is still a warm-up; a work block's Farsi title is not
        const pr = await p.evaluate(() => { const b = [{ title: 'Warm-Up (10 min)', title_fa: 'گرم کردن ویژه (۱۰ دقیقه)' }, { title: 'Main leg lift', title_fa: 'حرکت اصلی ویژه' }]; faTwins(b);
          return [b[0].title, isPrepBlockTitle(b[0].title), blockCategory(b[0].title, 0), isPrepBlockTitle(b[1].title)]; });
        note('test-day-week', pr[0] === 'گرم کردن ویژه (۱۰ دقیقه)' && pr[1] === true && pr[2] === 'block-warmup' && pr[3] === false, 'a Farsi warm-up title is still a warm-up (logging, the look, the day\'s chips), a Farsi work title is not: ' + JSON.stringify(pr));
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

      // ══ step 5b: the handbook, the tests page, My results, Week 0, height, the Ceiling's body-weight line, the guide link ══
      const SAFE = { _safety: { answer: 'none', at: new Date().toISOString() } };
      const tseed = () => { const cyc = 0; return ({
        vj: [{ at: ago(30), week: 0, dayId: '5', cycle: cyc, tries: [41], extra: {}, value: 41, unit: 'cm' }, { at: ago(27), week: 0, dayId: '6', cycle: cyc, tries: [45], extra: {}, value: 45, unit: 'cm' },
          { at: ago(1), week: 4, dayId: '5', cycle: cyc, tries: [52], extra: {}, value: 52, unit: 'cm' }],
        sh: [{ at: ago(30), week: 0, dayId: '5', cycle: cyc, tries: [5.9], extra: {}, value: 5.9, unit: 's' }, { at: ago(27), week: 0, dayId: '6', cycle: cyc, tries: [5.7], extra: {}, value: 5.7, unit: 's' },
          { at: ago(1), week: 4, dayId: '5', cycle: cyc, tries: [5.4], extra: {}, value: 5.4, unit: 's' }],
        pl: [{ at: ago(30), week: 0, dayId: '5', cycle: cyc, tries: [50, 50], extra: {}, value: 50, unit: 's' }, { at: ago(1), week: 4, dayId: '5', cycle: cyc, tries: [53, 53], extra: {}, value: 53, unit: 's' }],
      }); };
      const cprog = (H, opts) => {
        opts = opts || {};
        const P = tprog(H, Object.assign({ week: 4 }, opts));
        P.start = startContent();
        const T = P.tests;
        T.why = ['We test to see if the plan is working.', 'The same test, the same way, every time.'];
        T.why_fa = ['آزمون می‌دهیم تا ببینیم برنامه جواب می‌دهد.', 'همان آزمون، همان روش، هر بار.'];
        T.day.warmup = ['Five minutes easy jogging.', 'Leg swings, ten each leg.']; T.day.warmup_fa = ['پنج دقیقه دوی آرام.', 'تاب پا، ده بار برای هر پا.'];
        T.list.push({ id: 'strength-check', name: 'Strength check', unit: 'kg', rule: 'one', better: 'up', tries: 1, optional: true, real: { n: 5 }, guide: guide('Strength check') },
          { id: 'height', name: 'Height', unit: 'cm', rule: 'avg', better: 'up', tries: 2, optional: true, real: { n: 1 }, guide: Object.assign(guide('Height'), { why: ['It explains jumps and sprints.', 'And how fast you grow.'] }) });
        return P;
      };
      // ── the handbook in the Coach tab ──
      {
        const P = cprog(H);
        const { ctx, p } = await open({ prog: P, seed: Object.assign({ _tests: tseed() }, SAFE) });
        await p.evaluate(() => goTo('notes')); await wait(300);
        const h = await p.evaluate(() => {
          const w = document.getElementById('hb-wrap'), kids = document.querySelector('#notes-container').children;
          return { rows: w ? Array.from(w.querySelectorAll('.hrow')).map(r => [r.id, r.querySelector('.hrow-l').textContent, r.querySelector('.hrow-q').textContent, r.getBoundingClientRect().height]) : null,
            head: w && (w.querySelector('.prog-sec') || {}).textContent, index: Array.from(kids).findIndex(e => e.id === 'hb-wrap') };
        });
        note('handbook', h.head === 'Course handbook' && h.rows && h.rows.length === 3, 'a "Course handbook" section with three rows: ' + JSON.stringify(h));
        note('handbook', h.rows && h.rows.map(r => r[1]).join('|') === 'Start page|Tests|My results' && h.rows.every(r => r[3] >= 44), 'Start page, Tests, My results, each a 44 px door row: ' + JSON.stringify(h.rows));
        note('handbook', h.rows && h.rows[2][2] === '2 of 3 real changes from your start', 'My results says how many real changes: ' + JSON.stringify(h.rows && h.rows[2][2]));
        note('handbook', h.index >= 0 && h.index <= 2, 'it sits at the top of the Coach tab, under the WhatsApp panel (child ' + h.index + ')');
        await p.evaluate(() => document.getElementById('hb-start').click()); await wait(400);
        note('handbook', await p.evaluate(() => !!document.querySelector('#hist-overlay.visible .cs-hero') && /safety/i.test(document.querySelector('#hist-overlay .readiness-modal').textContent)), 'Start page opens the start page');
        await p.evaluate(() => closeHistorySheet());
        await p.evaluate(() => document.getElementById('hb-tests').click()); await wait(400);
        note('handbook', (await txt(p, '#hist-overlay .cs-name')) === 'Tests', 'Tests opens the tests page');
        await p.evaluate(() => closeHistorySheet());
        await p.evaluate(() => document.getElementById('hb-results').click()); await wait(400);
        note('handbook', (await txt(p, '#hist-overlay .cs-name')) === 'My results', 'My results opens the results page');
        note('handbook', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      {
        // none for a 1:1 programme (no start page), and none for a programme with tests but no start page
        const { ctx, p } = await open({ prog: tprog(H, { week: 4, noTests: true }) });
        await p.evaluate(() => goTo('notes')); await wait(300);
        const none = await p.evaluate(() => ({ wrap: !!document.getElementById('hb-wrap'), txt: /Course handbook/.test(document.getElementById('notes-container').textContent) }));
        note('handbook', !none.wrap && !none.txt, 'a 1:1 programme has no handbook: ' + JSON.stringify(none));
        const { ctx: c2, p: p2 } = await open({ prog: tprog(H, { week: 4 }) });
        await p2.evaluate(() => goTo('notes')); await wait(300);
        note('handbook', await p2.evaluate(() => !!document.getElementById('hb-wrap')), 'tests with no start page: the handbook shows (open to every athlete with tests since 2026-12-06)');
        await ctx.close(); await c2.close();
      }
      // ── the tests page ──
      {
        const P = cprog(H);
        const { ctx, p } = await open({ prog: P, seed: SAFE });
        await p.evaluate(() => openTestsPage()); await wait(400);
        const g = await p.evaluate(() => {
          const m = document.querySelector('#hist-overlay .readiness-modal'), rows = Array.from(m.querySelectorAll('.ts-row')), sec = k => !!m.querySelector('[data-sec="' + k + '"]');
          return { open: document.getElementById('hist-overlay').classList.contains('visible'), title: (m.querySelector('.cs-name') || {}).textContent, why: Array.from(m.querySelectorAll('[data-sec="why"] ~ .cs-p')).slice(0, 2).map(e => e.textContent),
            secs: ['why', 'rules', 'day', 'optional'].filter(k => !sec(k)), folds: Array.from(m.querySelectorAll('.cs-fold > summary')).map(e => e.textContent.trim()),
            names: rows.map(r => r.querySelector('b').textContent), nums: Array.from(m.querySelectorAll('.ts-row .cs-n')).map(e => e.textContent), dots: m.querySelectorAll('.ts-row .ts-dot').length,
            foldText: m.querySelector('#ts-f-order').textContent.replace(/\s+/g, ' '), ready: m.querySelector('#ts-f-ready').textContent.replace(/\s+/g, ' '), warm: m.querySelector('#ts-f-warm').textContent.replace(/\s+/g, ' '),
            split: m.querySelector('#ts-f-split').textContent.replace(/\s+/g, ' '), tall: rows.every(r => r.getBoundingClientRect().height >= 44), doc: document.documentElement.scrollWidth - innerWidth };
        });
        note('tests-list', g.open && g.title === 'Tests' && g.secs.length === 0, 'the page has why, rules, the day tests and the optional ones (missing ' + JSON.stringify(g.secs) + '): ' + JSON.stringify([g.open, g.title]));
        note('tests-list', g.why.length === 2 && /plan is working/.test(g.why[0]), 'why we test, from the content: ' + JSON.stringify(g.why));
        note('tests-list', g.folds.join('|') === 'Only test today if all of these are true|Order and rests|The warm-up, the same every time|Two days', 'the rules: ready list, order, warm-up, split: ' + JSON.stringify(g.folds));
        note('tests-list', /I slept well/.test(g.ready) && /next good day/.test(g.ready) && /Jumps first/.test(g.foldText) && /three minutes/.test(g.foldText) && /Five minutes easy/.test(g.warm) && /over two days/.test(g.split),
          'each fold holds its words (ready list and note, order and its note, warm-up, split)');
        note('tests-list', g.names.join('|') === 'Vertical Jump|Seated Throw|5-10-5 Shuttle|Plank Hold|Yo-Yo IR1|Strength check|Height' && g.nums.join('') === '12345' && g.dots === 2, 'the test-day tests in order, numbered, then the optional ones with no number: ' + JSON.stringify([g.names, g.nums, g.dots]));
        note('tests-list', g.tall && g.doc <= 1, 'every row 44 px, no sideways page');
        await p.evaluate(() => document.querySelector('.ts-row[data-test="strength-check"]').click()); await wait(400);
        note('tests-list', (await txt(p, '#hist-overlay .cs-name')) === 'Strength check', 'an optional row opens its guide');
        await p.evaluate(() => sheetBack()); await wait(300);
        note('tests-list', (await txt(p, '#hist-overlay .cs-name')) === 'Tests', '‹ Back from the guide returns to the tests page');
        await p.evaluate(() => document.querySelector('.ts-row[data-test="vj"]').click()); await wait(400);
        note('tests-list', (await txt(p, '#hist-overlay .cs-name')) === 'Vertical Jump', 'a test-day row opens its guide');
        note('tests-list', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // Farsi: the handbook and My results
      {
        const P = cprog(H, { lang: 'fa' });
        const { ctx, p } = await open({ prog: P, seed: Object.assign({ _tests: tseed() }, SAFE) });
        await p.evaluate(() => goTo('notes')); await wait(500);
        const h = await p.evaluate(() => ({ head: (document.querySelector('#hb-wrap .prog-sec') || {}).textContent, rows: Array.from(document.querySelectorAll('#hb-wrap .hrow')).map(r => r.textContent.replace(/\s+/g, ' ').trim()) }));
        note('handbook', h.head === 'راهنمای دوره' && /صفحهٔ شروع/.test(h.rows[0]) && /آزمون‌ها/.test(h.rows[1]) && /نتایج من/.test(h.rows[2]) && /۲ از ۳ تغییر واقعی/.test(h.rows[2]), 'the handbook in Farsi, numbers in Persian digits: ' + JSON.stringify(h));
        await p.evaluate(() => openResultsPage()); await wait(500);
        const r = await p.evaluate(() => ({ rtl: document.documentElement.dir, title: (document.querySelector('#hist-overlay .cs-name') || {}).textContent, sum: (document.getElementById('rs-sum') || {}).textContent,
          how: (document.querySelector('.rs-card[data-test="vj"] .rs-how') || {}).textContent, prt: (document.getElementById('rs-print') || {}).textContent, wk: (document.querySelector('.rs-card[data-test="vj"] .rs-ch') || {}).textContent }));
        note('handbook', r.rtl === 'rtl' && r.title === 'نتایج من' && /۲ از ۳/.test(r.sum) && /^میانگین ۴۱ و ۴۵، هفتهٔ ۰$/.test(r.how) && r.prt === 'چاپ این صفحه' && r.wk === 'هفتهٔ ۴', 'My results in Farsi: ' + JSON.stringify(r));
        await ctx.close();
      }
      // ── My results and Print ──
      {
        const P = cprog(H);
        const { ctx, p } = await open({ prog: P, seed: Object.assign({ _tests: tseed(), _height: [{ at: ago(10), cm: 171.2, measures: [171.1, 171.3], t: 1 }] }, SAFE) });
        await p.evaluate(() => openResultsPage()); await wait(400);
        const g = await p.evaluate(() => {
          const c = id => document.querySelector('.rs-card[data-test="' + id + '"]'), tx = (id, sel) => (c(id).querySelector(sel) || {}).textContent;
          return { sum: document.getElementById('rs-sum').textContent, cards: document.querySelectorAll('.rs-card').length,
            vj: { n: tx('vj', '.rs-sn'), u: tx('vj', '.rs-su'), how: tx('vj', '.rs-how'), heads: Array.from(c('vj').querySelectorAll('.rs-ch')).map(e => e.textContent), vals: Array.from(c('vj').querySelectorAll('.rs-v')).map(e => e.textContent),
              latest: c('vj').querySelector('.rs-latest').textContent.replace(/\s+/g, ' '), df: tx('vj', '.is-real .rs-df') },
            sh: { n: tx('sh', '.rs-sn'), u: tx('sh', '.rs-su'), how: tx('sh', '.rs-how'), vals: Array.from(c('sh').querySelectorAll('.rs-v')).map(e => e.textContent), latest: c('sh').querySelector('.rs-latest').textContent.replace(/\s+/g, ' ') },
            pl: { latest: c('pl').querySelector('.rs-latest').textContent.replace(/\s+/g, ' ') }, tw: { how: tx('tw', '.rs-how'), vals: Array.from(c('tw').querySelectorAll('.rs-v')).map(e => e.textContent), latest: !!c('tw').querySelector('.rs-latest') },
            height: (document.querySelector('.rs-height') || {}).textContent.replace(/\s+/g, ' '), doc: document.documentElement.scrollWidth - innerWidth, ask: document.querySelectorAll('.rs-card.is-ask').length,
            print: !!document.getElementById('rs-print'), tall: document.getElementById('rs-print').getBoundingClientRect().height };
        });
        note('results-entry', g.cards === 7 && g.sum === '2 of 3 real changes', 'My results: one card a test (7) and the summary line "2 of 3 real changes": ' + JSON.stringify([g.cards, g.sum]));
        note('results-entry', g.vj.n === '43' && g.vj.u === 'cm' && g.vj.how === 'average of 41 and 45, week 0', 'the start number and how it was made: ' + JSON.stringify(g.vj));
        note('results-entry', g.vj.heads.join() === 'Week 4,Week 8,Week 12,Week 16' && g.vj.vals.join() === '52,–,–,–', 'four week columns, a dash until done: ' + JSON.stringify([g.vj.heads, g.vj.vals]));
        note('results-entry', /Latest\s*\+9\s*·?\s*real/.test(g.vj.latest) && g.vj.df === '+9', 'the latest verdict, "+9 · real": ' + JSON.stringify([g.vj.latest, g.vj.df]));
        note('results-entry', g.sh.n === '5.8' && g.sh.u === 'seconds' && g.sh.how === 'average of 5.9 and 5.7, week 0' && g.sh.vals[0] === '5.4' && /−0\.4\s*·?\s*real/.test(g.sh.latest), 'seconds, less is better: ' + JSON.stringify(g.sh));
        note('results-entry', /Latest\s*a normal day/.test(g.pl.latest), 'a small move is "a normal day": ' + JSON.stringify(g.pl.latest));
        note('results-entry', g.tw.how === 'No number yet' && g.tw.vals.join() === '–,–,–,–' && !g.tw.latest, 'a test not done yet: no number, dashes: ' + JSON.stringify(g.tw));
        note('results-entry', /Height/.test(g.height) && /171\.2 cm/.test(g.height), 'the latest height sits under the tests: ' + JSON.stringify(g.height));
        note('results-entry', g.ask === 0 && g.doc <= 1 && g.tall >= 44, 'no card asks for a third day, the page does not scroll sideways, Print is 44 px: ' + JSON.stringify([g.ask, g.doc, g.tall]));
        const cw = await p.evaluate(() => [testCourseWeek({ week: 0, cycle: 1 }), testCourseWeek({ week: 4, cycle: 0 }), testCourseWeek({ week: 4, cycle: 2 }), testCourseWeek({ week: 3 })]);
        note('results-entry', JSON.stringify(cw) === '[0,4,14,3]', 'a test day week counts across cycles (the five-week cycles before it add their weeks): ' + JSON.stringify(cw));
        // Print
        note('results-print', g.print, 'the sheet has a Print button');
        await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
        await p.click('#rs-print'); await wait(200);
        note('results-print', await p.evaluate(() => window.__printed === 1 && document.body.classList.contains('rs-printing')), 'Print asks the browser to print');
        await p.emulateMedia({ media: 'print' }); await wait(200);
        const pr = await p.evaluate(() => {
          const vis = e => getComputedStyle(e).display !== 'none';
          const others = Array.from(document.body.children).filter(e => e.id !== 'hist-overlay' && !/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(e.tagName));
          const sheet = document.getElementById('rs-sheet'), card = document.querySelector('.rs-card'), hero = document.querySelector('#hist-overlay .cs-name');
          return { shown: others.filter(vis).map(e => e.id || e.tagName), overlay: getComputedStyle(document.getElementById('hist-overlay')).display, pos: getComputedStyle(document.getElementById('hist-overlay')).position,
            bar: Array.from(document.querySelectorAll('#hist-overlay .sheet-bar')).some(vis), btn: vis(document.getElementById('rs-print')), link: vis(document.getElementById('rs-tests')), meta: getComputedStyle(document.querySelector('.rs-pmeta')).display,
            h: sheet.getBoundingClientRect().height, ink: getComputedStyle(card.querySelector('.rs-name')).color, ink2: getComputedStyle(hero).color, bg: getComputedStyle(document.querySelector('#hist-overlay .readiness-modal')).backgroundColor,
            heroBg: getComputedStyle(document.querySelector('#hist-overlay .cs-hero')).backgroundColor };
        });
        note('results-print', pr.shown.length === 0 && pr.overlay === 'block' && pr.pos === 'static', 'under print media every other part of the page is hidden and the sheet shows: ' + JSON.stringify(pr));
        note('results-print', !pr.bar && !pr.btn && !pr.link && pr.meta === 'block' && pr.h > 100, 'the sheet\'s own Close/Back bar, the Print button and the link are hidden; the printed line (name, date) shows: ' + JSON.stringify([pr.bar, pr.btn, pr.link, pr.meta, pr.h]));
        note('results-print', pr.ink === 'rgb(0, 0, 0)' && pr.ink2 === 'rgb(0, 0, 0)' && pr.bg === 'rgb(255, 255, 255)' && pr.heroBg === 'rgba(0, 0, 0, 0)', 'black on white: ' + JSON.stringify([pr.ink, pr.ink2, pr.bg, pr.heroBg]));
        await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await p.emulateMedia({ media: 'screen' }); await wait(150);
        note('results-print', !(await p.evaluate(() => document.body.classList.contains('rs-printing'))), 'after printing the class goes');
        await p.emulateMedia({ media: 'print' }); await wait(100);
        note('results-print', await p.evaluate(() => getComputedStyle(document.getElementById('global-tabs')).display !== 'none'), 'print media without the class hides nothing (the rest of the app prints as before)');
        await p.emulateMedia({ media: 'screen' });
        note('results-print', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── Week 0: the baseline cycle ──
      const bprog = () => {
        const P = cprog(H);
        const c = P.cycles[P.currentCycleIndex], s = new Date(); s.setDate(s.getDate() - 3); const e = new Date(s); e.setDate(e.getDate() + 7);
        c.startDate = loc(s); c.endDate = loc(e); c.baseline = true; c.weekNotes = { 1: { text: 'This is the baseline week. Two test days.', title: 'The baseline' } };
        const cd = (name, testId) => ({ name, testId, type: 'standard', rx: { sets: 3, reps: 5 } });
        P.workouts.days.push({ id: 6, title: 'Baseline Day', weeks: [0], testDay: true, place: 'court', minutes: 60, blocks: [{ title: 'The tests', exercises: [cd('Vertical Jump', 'vj'), cd('5-10-5 Shuttle', 'sh')] }] });
        return P;
      };
      {
        const P = bprog(), cyc = P.currentCycleIndex;
        const seed = Object.assign({ _tests: {
          vj: [{ at: ago(2), week: 0, dayId: '6', cycle: cyc, tries: [41], extra: {}, value: 41, unit: 'cm' }, { at: ago(1), week: 0, dayId: '7', cycle: cyc, tries: [45], extra: {}, value: 45, unit: 'cm' }],
          sh: [{ at: ago(2), week: 0, dayId: '6', cycle: cyc, tries: [5.9], extra: {}, value: 5.9, unit: 's' }, { at: ago(1), week: 0, dayId: '7', cycle: cyc, tries: [5.2], extra: {}, value: 5.2, unit: 's' }] } }, SAFE);
        const { ctx, p } = await open({ prog: P, seed });
        const w = await p.evaluate(() => {
          const c = DATA_SRC.cycles[DATA_SRC.currentCycleIndex], i = cycleWeekInfo(c), tl = weekTilesHTML(c, DATA_SRC.currentCycleIndex, 'now');
          return { week: DATA_WEEK, tw: testWeekNow(), n: i.n, wk: i.wk, base: i.base, door: (document.getElementById('home-week-door') || {}).textContent, ids: DATA.workouts.days.map(d => String(d.id)),
            tiles: Array.from(tl.matchAll(/data-wk="(\d+)"/g)).map(m => m[1]), now: /is-now/.test(tl) };
        });
        note('baseline-week0', w.week === 0 && w.tw === 0 && w.n === 0 && w.wk === 1 && w.base, 'the baseline cycle is week 0 (plan number 0, position 1): ' + JSON.stringify([w.week, w.tw, w.n, w.wk, w.base]));
        note('baseline-week0', w.ids.indexOf('6') >= 0 && w.ids.indexOf('5') < 0, 'the plan of week 0 is the week-0 day, not the week-4 one: ' + JSON.stringify(w.ids));
        note('baseline-week0', /^Week 0\b/.test(w.door) && !/ of /.test(w.door), 'Home\'s This Week door reads "Week 0": ' + JSON.stringify(w.door));
        note('baseline-week0', w.tiles.join() === '0' && w.now, 'the road\'s tile reads 0 and is the one now: ' + JSON.stringify(w.tiles));
        await p.evaluate(() => openWeekSheet(DATA_SRC.currentCycleIndex, 0)); await wait(400);
        const sh = await p.evaluate(() => ({ eye: (document.querySelector('#hist-overlay .ax-eyebrow') || {}).textContent, title: (document.querySelector('#hist-overlay .ax-name') || {}).textContent, say: (document.querySelector('#hist-overlay .ax-say') || {}).textContent, days: Array.from(document.querySelectorAll('#hist-overlay .wk-dn')).map(e => e.textContent.replace(/Optional$/, '')) }));
        note('baseline-week0', /^Week 0/.test(sh.eye) && sh.title === 'The baseline' && /baseline week/.test(sh.say) && sh.days.indexOf('Baseline Day') >= 0 && sh.days.indexOf('Test Day') < 0, 'the week page reads Week 0, with the note keyed 1 and the week-0 day: ' + JSON.stringify(sh));
        await p.evaluate(() => closeHistorySheet());
        // the third-day ask on Home and on the card
        const ask = await p.evaluate(() => { goTo('home'); const e = document.getElementById('home-base-ask'); return { txt: e && e.textContent.replace(/\s+/g, ' ').trim(), after: e && e.previousElementSibling && e.previousElementSibling.id, gap: testBaselineGap('sh'), gapVj: testBaselineGap('vj'), base: testBaseline('sh'), baseVj: testBaseline('vj') }; });
        note('baseline-week0', ask.baseVj === 43 && !ask.gapVj, 'two week-0 days 4 cm apart (a real change is 5) average to 43 and need no third day: ' + JSON.stringify([ask.baseVj, ask.gapVj]));
        note('baseline-week0', ask.gap && ask.base === 5.55 && ask.txt === 'One more test day for 5-10-5 Shuttle' && ask.after === 'home-week-wrap', 'two days 0.7 s apart (0.25 is real): Home says one quiet line under This Week: ' + JSON.stringify(ask));
        await p.evaluate(() => openResultsPage()); await wait(400);
        const rc = await p.evaluate(() => ({ ask: Array.from(document.querySelectorAll('.rs-card.is-ask')).map(c => c.dataset.test), txt: (document.querySelector('.rs-card[data-test="sh"] .rs-ask') || {}).textContent,
          clay: getComputedStyle(document.querySelector('.rs-card[data-test="sh"]')).borderTopColor, vjHow: (document.querySelector('.rs-card[data-test="vj"] .rs-how') || {}).textContent, vjHasAsk: !!document.querySelector('.rs-card[data-test="vj"] .rs-ask') }));
        note('baseline-week0', rc.ask.join() === 'sh' && /third test day within 7 days/.test(rc.txt) && rc.clay !== 'rgba(0, 0, 0, 0)' && !rc.vjHasAsk && rc.vjHow === 'average of 41 and 45, week 0', 'My results: the far-apart card turns clay and asks for a third day, the other does not: ' + JSON.stringify(rc));
        await p.evaluate(() => closeHistorySheet());
        // the third day: the two closest are kept, the ask goes
        const third = await p.evaluate(() => {
          const o = testsLoad(); o.sh.push({ at: ymdLocal(new Date()), week: 0, dayId: '8', cycle: DATA_SRC.currentCycleIndex, tries: [5.8], extra: {}, value: 5.8, unit: 's' }); testsSave(o); goTo('home');
          return { base: testBaseline('sh'), gap: testBaselineGap('sh'), vals: testBaseVals('sh').vals, line: !!document.getElementById('home-base-ask') };
        });
        note('baseline-week0', third.base === 5.85 && JSON.stringify(third.vals) === '[5.9,5.8]' && !third.gap && !third.line, 'with a third entry the start number keeps the two closest (5.9 and 5.8 → 5.85) and the line is gone: ' + JSON.stringify(third));
        await p.evaluate(() => openResultsPage()); await wait(400);
        note('baseline-week0', await p.evaluate(() => document.querySelectorAll('.rs-card.is-ask').length === 0 && document.querySelector('.rs-card[data-test="sh"] .rs-how').textContent === 'average of your two closest, 5.9 and 5.8, week 0' && document.querySelector('.rs-card[data-test="sh"] .rs-sn').textContent === '5.85'), 'the card says it kept the two closest');
        await p.evaluate(() => closeHistorySheet());
        // a result typed in the baseline cycle is saved as week 0
        await p.evaluate(() => { testGate.ok['6'] = true; openDayView('6'); }); await wait(500);
        await unfold(p, 'vj');
        await p.fill(card('vj') + ' .tl-row[data-set-idx="0"] .tl-in', '40'); await p.fill(card('vj') + ' .tl-row[data-set-idx="1"] .tl-in', '42'); await p.fill(card('vj') + ' .tl-row[data-set-idx="2"] .tl-in', '41'); await wait(300);
        const typed = await p.evaluate(() => ({ e: testsLoad().vj.filter(x => x.dayId === '6'), verdict: document.querySelector('#day-view .checklist-item[data-test-id="vj"] .tl-verdict').textContent }));
        note('baseline-week0', typed.e.length === 1 && typed.e[0].week === 0 && typed.e[0].value === 42, 'a test typed in the baseline cycle is saved with week 0: ' + JSON.stringify(typed.e));
        note('baseline-week0', typed.verdict === 'Your start number', 'and it says "Your start number": ' + JSON.stringify(typed.verdict));
        note('baseline-week0', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      {
        // a cycle with no `baseline` counts from 1 as before, and draws no third-day line on Home (the gap is only asked in the baseline cycle)
        const P = cprog(H), cyc = P.currentCycleIndex;
        const { ctx, p } = await open({ prog: P, seed: Object.assign({ _tests: { sh: [{ at: ago(30), week: 0, dayId: '5', cycle: cyc, tries: [5.9], extra: {}, value: 5.9, unit: 's' }, { at: ago(27), week: 0, dayId: '6', cycle: cyc, tries: [5.2], extra: {}, value: 5.2, unit: 's' }] } }, SAFE) });
        const w = await p.evaluate(() => { const i = cycleWeekInfo(DATA_SRC.cycles[DATA_SRC.currentCycleIndex]); return { n: i.n, wk: i.wk, base: i.base, week: DATA_WEEK, door: (document.getElementById('home-week-door') || {}).textContent, ask: !!document.getElementById('home-base-ask'), ask2: baselineAskTests().length, gap: testBaselineGap('sh') }; });
        note('baseline-week0', w.n === 4 && w.wk === 4 && !w.base && w.week === 4 && /^Week 4 of 5/.test(w.door) && !w.ask && w.ask2 === 0 && w.gap, 'a cycle with no baseline counts as before (Week 4 of 5) and draws no third-day line on Home: ' + JSON.stringify(w));
        await ctx.close();
      }
      // ── height ──
      {
        const P = cprog(H, { version: 'u16' });
        const { ctx, p } = await open({ prog: P, seed: SAFE });
        await p.evaluate(() => goTo('plan')); await wait(400);
        const r0 = await p.evaluate(() => { const r = document.getElementById('height-row'), w = document.getElementById('weight-row-wrap'); return { in: !!r && w.contains(r), prev: r && r.previousElementSibling && r.previousElementSibling.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), cls: r && r.className, line: r && r.querySelector('small').textContent, h: r && r.getBoundingClientRect().height }; });
        note('height-record', r0.in && /Body weight/.test(r0.prev) && /It explains jumps and sprints\.$/.test(r0.line) && r0.h >= 44, 'an under-16 course account has a Height row beside Body weight, with the height test\'s line under it: ' + JSON.stringify(r0));
        await p.evaluate(() => document.getElementById('height-row').click()); await wait(400);
        await p.fill('#ht-1', '172.3'); await p.fill('#ht-2', '172,5');
        const s2 = await p.evaluate(() => ({ dis: document.getElementById('ht-save').disabled, avg: document.getElementById('ht-avg').hidden, txt: document.getElementById('ht-avgn').textContent }));
        note('height-record', !s2.dis && !s2.avg && s2.txt === '172.4 cm', 'two measures are enough; the average (to 1 decimal) shows: ' + JSON.stringify(s2));
        await p.fill('#ht-3', '۱۷۲٫۱'); await wait(100);
        note('height-record', (await txt(p, '#ht-avgn')) === '172.3 cm', 'a third in Persian digits, averaged: ' + JSON.stringify(await txt(p, '#ht-avgn')));
        await p.click('#ht-save'); await wait(400);
        const k = await key(p, '_height');
        note('height-record', Array.isArray(k) && k.length === 1 && k[0].cm === 172.3 && JSON.stringify(k[0].measures) === '[172.3,172.5,172.1]' && /^\d{4}-\d{2}-\d{2}$/.test(k[0].at) && k[0].t > 0, '<id>_height = [{ at, cm, measures }]: ' + JSON.stringify(k));
        const r1 = await p.evaluate(() => { const r = document.getElementById('height-row'), n = r.querySelector('.tw-num'); return { v: n.firstChild.textContent.trim() + ' ' + n.querySelector('small').textContent.trim(), d: r.querySelector('.tw-s').textContent.trim(), sheet: document.getElementById('hist-overlay').classList.contains('visible'), verdict: /real|normal|score/i.test(r.textContent) }; });
        note('height-record', r1.v === '172.3 cm' && /^\d+ [A-Z][a-z]{2}$/.test(r1.d) && !r1.sheet && !r1.verdict, 'the row shows the last value and date, never a verdict: ' + JSON.stringify(r1));
        // the same day replaces, never adds
        await p.evaluate(() => document.getElementById('height-row').click()); await wait(300);
        await p.fill('#ht-1', '173'); await p.fill('#ht-2', '173.4'); await p.click('#ht-save'); await wait(300);
        const k2 = await key(p, '_height');
        note('height-record', k2.length === 1 && k2[0].cm === 173.2, 'a second save on the same day replaces it: ' + JSON.stringify(k2));
        await p.evaluate(() => document.getElementById('height-row').click()); await wait(300);
        await p.fill('#ht-1', '170');
        note('height-record', await p.evaluate(() => document.getElementById('ht-save').disabled), 'one measure is not enough');
        await p.evaluate(() => closeHistorySheet());
        await p.evaluate(() => openResultsPage()); await wait(300);
        note('height-record', /173\.2 cm/.test(await txt(p, '.rs-height')), 'My results shows the latest height: ' + JSON.stringify(await txt(p, '.rs-height')));
        note('height-record', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
        // adults: none; an adult whose age is known to be under 18: yes; no course edition: none even for a 16-year-old
        const A = cprog(H); const { ctx: c1, p: p1 } = await open({ prog: A, seed: SAFE });
        await p1.evaluate(() => goTo('plan')); await wait(300);
        note('height-record', !(await p1.evaluate(() => !!document.getElementById('height-row'))), 'an adult account has no Height row');
        const B = cprog(H); B.athlete.age = 17; const { ctx: c2, p: p2 } = await open({ prog: B, seed: SAFE });
        await p2.evaluate(() => goTo('plan')); await wait(300);
        note('height-record', await p2.evaluate(() => !!document.getElementById('height-row')), 'a known age under 18 has one');
        const C = tprog(H, { week: 4, version: 'u16' }); const { ctx: c3, p: p3 } = await open({ prog: C });
        await p3.evaluate(() => goTo('plan')); await wait(300);
        note('height-record', await p3.evaluate(() => !!document.getElementById('height-row')), 'a u16 plan with no course edition has a Height row too (open to every athlete since 2026-12-06)');
        const mg2 = await p3.evaluate(() => {
          const L = JSON.stringify([{ at: '2026-01-01', cm: 170, t: 5 }, { at: '2026-02-01', cm: 171, t: 9 }]), Cl = JSON.stringify([{ at: '2026-01-01', cm: 170.5, t: 7 }, { at: '2026-03-01', cm: 172, t: 3 }]);
          try { return JSON.parse(mergeStoredValue(ATHLETE_ID + '_height', L, Cl, false)); } catch (e) { return String(e); }
        });
        note('height-record', Array.isArray(mg2) && mg2.map(e => e.at + ':' + e.cm).join() === '2026-01-01:170.5,2026-02-01:171,2026-03-01:172', 'the sync keeps every day either phone took, the newer write winning a clash: ' + JSON.stringify(mg2));
        const mg3 = await p3.evaluate(() => {
          const e = (id, d, w, at, v) => ({ at, week: w, dayId: d, cycle: 0, tries: [v], extra: {}, value: v, unit: 'cm' });
          const L = JSON.stringify({ vj: [e('vj', '5', 0, '2026-01-01', 40), e('vj', '6', 0, '2026-01-04', 44), e('vj', '5', 4, '2026-02-01', 50)], sh: [e('sh', '5', 0, '2026-01-01', 6)] });
          const Cl = JSON.stringify({ vj: [e('vj', '5', 0, '2026-01-02', 41), e('vj', '5', 8, '2026-03-01', 55)], bj: [e('bj', '5', 0, '2026-01-01', 200)] });
          try { return JSON.parse(mergeStoredValue(ATHLETE_ID + '_tests', L, Cl, false)); } catch (x) { return String(x); }
        });
        note('tests-merge', mg3 && typeof mg3 === 'object' && Object.keys(mg3).sort().join() === 'bj,sh,vj', 'a test only one phone has survives: ' + JSON.stringify(mg3 && Object.keys(mg3)));
        note('tests-merge', mg3.vj && mg3.vj.map(x => x.dayId + '/' + x.week + ':' + x.value).join() === '5/0:41,6/0:44,5/4:50,5/8:55', 'different test days from two phones both survive, the same day keeps the newer at: ' + JSON.stringify(mg3.vj && mg3.vj.map(x => x.dayId + '/' + x.week + ':' + x.value)));
        await c1.close(); await c2.close(); await c3.close();
      }
      // ── the Ceiling's body-weight line ──
      {
        const bw = { [loc(new Date())]: { kg: 80, t: Date.now() } };
        const openForm = async p => { await p.evaluate(() => { openCeilingAdd(); }); await wait(200); await p.evaluate(() => { openCeilingForm(0); }); await wait(300); };
        const { ctx, p } = await open({ prog: cprog(H), seed: Object.assign({ _hab_wt: bw }, SAFE) });
        await openForm(p);
        const f0 = await p.evaluate(() => ({ bw: !!document.getElementById('cf-bw'), txt: document.getElementById('cf-bw') && document.getElementById('cf-bw').textContent, vis: document.getElementById('cf-bw') && getComputedStyle(document.getElementById('cf-bw')).display }));
        note('ceiling-bw-ratio', f0.bw && f0.txt === '' && f0.vis === 'none', 'the course edition\'s form has the line, empty (and out of the way) until there is an estimate: ' + JSON.stringify(f0));
        await p.fill('#cf-kg', '100'); await p.fill('#cf-rp', '۵'); await p.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await wait(250);
        const f1 = await p.evaluate(() => ({ out: document.querySelector('#cf-out b').textContent, bw: document.getElementById('cf-bw').textContent.replace(/\s+/g, ' ').trim(), reps: document.getElementById('cf-rp').value, num: document.querySelector('#cf-bw b') && document.querySelector('#cf-bw b').textContent }));
        const want = (parseFloat(f1.out) / 80).toFixed(2);
        note('ceiling-bw-ratio', f1.num === want && f1.bw === want + ' × body weight', 'the estimate (' + f1.out + ' kg) over the latest body weight (80 kg), 2 decimals: ' + JSON.stringify(f1));
        note('ceiling-bw-ratio', f1.reps === '5' && parseFloat(f1.out) > 100, 'Persian digits typed in the reps box are folded (۵ → 5) and give the same estimate: ' + JSON.stringify([f1.reps, f1.out]));
        await p.fill('#cf-rp', '١٠'); await wait(150);
        note('ceiling-bw-ratio', (await p.evaluate(() => document.getElementById('cf-rp').value)) === '10', 'Arabic-Indic digits too');
        await p.fill('#cf-rp', '12'); await wait(200);
        note('ceiling-bw-ratio', (await txt(p, '#cf-bw')) === '' && /guess/.test(await txt(p, '#cf-from')), 'no estimate (past ten effective reps): no ratio, the explanation stays: ' + JSON.stringify(await txt(p, '#cf-bw')));
        note('ceiling-bw-ratio', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
        // no body weight known: no ratio; pounds are converted
        const { ctx: c2, p: p2 } = await open({ prog: cprog(H), seed: SAFE });
        await openForm(p2);
        await p2.fill('#cf-kg', '100'); await p2.fill('#cf-rp', '5'); await p2.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await wait(200);
        note('ceiling-bw-ratio', (await txt(p2, '#cf-bw')) === '', 'no body weight on the phone: no ratio line');
        await c2.close();
        const { ctx: c3, p: p3 } = await open({ prog: cprog(H), seed: Object.assign({ _hab_wt: bw }, SAFE) });
        await openForm(p3);
        await p3.evaluate(() => { _ceilAdd.u = 'lb'; }); await p3.fill('#cf-kg', '225'); await p3.fill('#cf-rp', '5'); await p3.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await wait(200);
        const lb = await p3.evaluate(() => ({ out: parseFloat(document.querySelector('#cf-out b').textContent), num: parseFloat(document.querySelector('#cf-bw b').textContent) }));
        note('ceiling-bw-ratio', Math.abs(lb.num - lb.out * 0.45359237 / 80) < 0.006, 'pounds are converted to kg before the ratio: ' + JSON.stringify(lb));
        await c3.close();
        // a 1:1 programme: the form is as it was
        const { ctx: c4, p: p4 } = await open({ prog: tprog(H, { week: 4, noTests: true }), seed: { _hab_wt: bw } });
        await openForm(p4);
        await p4.fill('#cf-kg', '100'); await p4.fill('#cf-rp', '۵'); await p4.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await wait(200);
        const one = await p4.evaluate(() => ({ bw: document.getElementById('cf-bw'), html: /body weight|cf-bw/.test(document.getElementById('ceil-body').innerHTML), reps: document.getElementById('cf-rp').value, out: document.querySelector('#cf-out b').textContent }));
        note('ceiling-bw-ratio', one.bw !== null && one.reps === '۵' && parseFloat(one.out) > 100, 'a 1:1 programme\'s form has the ratio line too (open to every athlete since 2026-12-06) and still reads the digits: ' + JSON.stringify({ bw: !!one.bw, reps: one.reps, out: one.out }));
        await c4.close();
      }
      // ── the test's guide from a card ──
      {
        const P = cprog(H);
        const blk = P.workouts.days[0].blocks[1];
        blk.exercises.push({ name: 'Trap Bar Deadlift', type: 'standard', rx: { sets: 3, reps: 5, rest: 120 }, test: '5RM' },
          { name: 'Leg Press', type: 'standard', rx: { sets: 3, reps: 8, rest: 90 }, guideTest: 'vj' },
          { name: 'Cable Row', type: 'standard', rx: { sets: 3, reps: 10, rest: 90 } },
          { name: 'Box Squat', type: 'standard', rx: { sets: 3, reps: 5, rest: 90 }, test: '5RM', guideTest: 'sh' });
        const { ctx, p } = await open({ prog: P, seed: SAFE });
        await p.evaluate(() => openDayView('1')); await wait(500);
        const links = await p.evaluate(() => Array.from(document.querySelectorAll('#day-view .checklist-item')).map(c => [c.querySelector('.item-name').textContent.trim(), c.querySelectorAll('.tg-link').length, c.querySelector('.tg-link') ? c.querySelector('.tg-link').dataset.test : '', c.querySelector('.tg-link') ? !!c.querySelector('.ex-detail .tg-link') : false]).filter(x => /Deadlift|Leg Press|Cable Row|Box Squat|Barbell Back Squat/.test(x[0])));
        const byName = n => links.find(x => x[0].indexOf(n) >= 0) || [];
        note('card-test-link', byName('Trap Bar')[1] === 1 && byName('Trap Bar')[2] === 'strength-check' && byName('Trap Bar')[3], 'the RM retest card links to the strength check\'s guide, inside the opened card: ' + JSON.stringify(links));
        note('card-test-link', byName('Leg Press')[1] === 1 && byName('Leg Press')[2] === 'vj', 'a card with guideTest links to that test');
        note('card-test-link', byName('Cable Row')[1] === 0 && byName('Barbell Back Squat')[1] === 0, 'an ordinary card has no link');
        note('card-test-link', byName('Box Squat')[1] === 1 && byName('Box Squat')[2] === 'sh', 'guideTest wins over the RM flag');
        await p.evaluate(() => { const c = Array.from(document.querySelectorAll('#day-view .checklist-item')).find(x => /Leg Press/.test(x.querySelector('.item-name').textContent)); if (c.classList.contains('collapsed')) foldCard(c, true); }); await wait(400);
        const lk = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#day-view .checklist-item')).find(x => /Leg Press/.test(x.querySelector('.item-name').textContent)).querySelector('.tg-link'); const r = b.getBoundingClientRect(); return { txt: b.textContent, h: r.height, w: r.width }; });
        note('card-test-link', lk.txt === 'How this test works' && lk.h >= 44, 'one quiet link, "How this test works", 44 px: ' + JSON.stringify(lk));
        await p.evaluate(() => Array.from(document.querySelectorAll('#day-view .checklist-item')).find(x => /Leg Press/.test(x.querySelector('.item-name').textContent)).querySelector('.tg-link').click()); await wait(400);
        const g = await p.evaluate(() => ({ open: document.getElementById('hist-overlay').classList.contains('visible'), title: (document.querySelector('#hist-overlay .cs-name') || {}).textContent, card: Array.from(document.querySelectorAll('#day-view .checklist-item:not(.collapsed)')).length }));
        note('card-test-link', g.open && g.title === 'Vertical Jump' && g.card >= 1, 'the link opens that test\'s guide and does not fold the card: ' + JSON.stringify(g));
        note('card-test-link', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
        // 1:1 (no course edition): the flag draws nothing new
        const Q = tprog(H, { week: 4, noTests: true });
        Q.workouts.days[0].blocks[1].exercises.push({ name: 'Trap Bar Deadlift', type: 'standard', rx: { sets: 3, reps: 5, rest: 120 }, test: '5RM', guideTest: 'vj' });
        const { ctx: c2, p: p2 } = await open({ prog: Q });
        await p2.evaluate(() => openDayView('1')); await wait(400);
        note('card-test-link', (await p2.evaluate(() => document.querySelectorAll('#day-view .tg-link, #day-view .tg-link-w').length)) === 0, 'a 1:1 programme draws no link');
        await c2.close();
      }
      // ── a warm-up line with sets counts the same in the day's total as in what is done (the new-customer walk, 2026-12-07: Gym A read
      //    "22 of 17 sets, warm-up left" and could never be all done, because countTotalUnits() counted a warm-up row as 1 and the cards by their sets) ──
      {
        const P = tprog(H, { week: 4, noTests: true });
        const d0 = P.workouts.days[0];
        d0.blocks.unshift({ title: 'Warm-up', exercises: [
          { name: 'Short Foot Hold', type: 'simple', warmup: true, rx: { sets: 5, reps: 5 } },
          { name: 'A-Skip', type: 'simple', warmup: true, rx: { sets: 2, reps: 10 } },
          { name: 'Leg Swings', type: 'simple', warmup: true, rx: { reps: 8 } }] });
        const { ctx, p } = await open({ prog: P });
        await ready(p);
        const r = await p.evaluate(id => {
          const cards = Array.from(document.querySelectorAll('.checklist-item[data-day="' + id + '"]'));
          const units = cards.reduce((t, c) => t + (c.classList.contains('round-group') || !c.dataset.sets ? 1 : (parseInt(c.dataset.sets, 10) || 1)), 0);
          return { total: dayTotals[id], units, cards: cards.length };
        }, String(d0.id));
        note('warmup-sets-count', r.cards > 3 && r.total === r.units, 'the day total equals what its cards count (5 + 2 + 1 for the warm-up): ' + JSON.stringify(r));
        await ctx.close();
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

const NAMES = ['test-day-week', 'test-guide', 'results-entry', 'yoyo-player', 'test-walls', 'test-dormant', 'handbook', 'tests-list', 'results-print', 'baseline-week0', 'height-record', 'ceiling-bw-ratio', 'card-test-link', 'tests-merge', 'warmup-sets-count'];
const CHECKS5 = {};
NAMES.forEach(n => { CHECKS5[n] = check(n); });
module.exports = { CHECKS5, tprog, testsContent };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS5[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 1800) + ']'); if (!r.pass) process.exitCode = 1; }
  })().catch(e => { console.error(e); process.exit(1); });
}
