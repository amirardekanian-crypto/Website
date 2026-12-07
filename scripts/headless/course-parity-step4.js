// The course move's step-4 parity checks (docs/record/COURSE-MOVE-PLAN.md, step 4; course/parity.json rows START-01 to START-07).
// course-parity.js merges CHECKS4 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// One made-up course programme (course(), from the step-3 fixture: nothing here is real athlete data or real course words) with a `start` page:
// a title, a kicker, a subtitle, three intro paragraphs, a safety gate (title, intro, items, red flags), who it is for, the under-16 rules and five
// "how to use" rows, each with its Farsi twin. Every check is a fact the athlete would see. One browser serves all of them; requiring this file
// launches nothing. Two more checks guard the edges: `start-fa` (the same pages in Farsi, right to left) and `start-dormant` (a programme WITHOUT
// `start` has no gate, no Settings door, no cover row, and a #start link does nothing).
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step4.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const { course } = require('./course-parity-step3.js');

function startContent() {
  return {
    title: 'Court Ready', title_fa: 'آمادهٔ زمین',
    kicker: '16 weeks, Level 2', kicker_fa: '۱۶ هفته، سطح ۲',
    subtitle: 'Move well, then move fast.', subtitle_fa: 'اول درست حرکت کنید، بعد سریع.',
    intro: ['This course is a plan, not a doctor.', 'You choose how hard to push.', 'Read the safety page before the first session.'],
    intro_fa: ['این دوره یک برنامه است، نه پزشک.', 'شما انتخاب می‌کنید چقدر فشار بیاورید.', 'قبل از اولین جلسه صفحهٔ ایمنی را بخوانید.'],
    safety: {
      title: 'Safety first', title_fa: 'اول ایمنی',
      intro: 'Five quick questions before you train.', intro_fa: 'پنج پرسش کوتاه قبل از تمرین.',
      items: ['A heart problem', 'Chest pain when you exercise', 'A recent injury', 'A doctor said to limit exercise', 'Pregnant or just gave birth'],
      items_fa: ['مشکل قلبی', 'درد قفسهٔ سینه هنگام ورزش', 'آسیب تازه', 'پزشک گفته ورزش را محدود کنید', 'بارداری یا زایمان تازه'],
      redFlags: ['Chest pain', 'Fainting', 'Sharp joint pain'], redFlags_fa: ['درد قفسهٔ سینه', 'غش کردن', 'درد تیز مفصل'],
    },
    whoFor: { title: 'Who it is for', title_fa: 'برای چه کسی است', items: ['Club and school players', 'Players who train 3 days a week'], items_fa: ['بازیکنان باشگاهی و مدرسه', 'بازیکنانی که هفته‌ای ۳ روز تمرین می‌کنند'] },
    u16: { title: 'Under 16', title_fa: 'زیر ۱۶ سال', items: ['A parent reads this page first.', 'An adult stays for every session.'], items_fa: ['یکی از والدین اول این صفحه را می‌خواند.', 'یک بزرگسال در هر جلسه می‌ماند.'] },
    howToUse: [
      { title: 'Open the day', title_fa: 'روز را باز کنید', text: 'Tap Next up.', text_fa: 'روی بعدی بزنید.' },
      { title: 'Warm up', title_fa: 'گرم کنید', text: 'Five minutes, in order.', text_fa: 'پنج دقیقه، به ترتیب.' },
      { title: 'Log your sets', title_fa: 'ست‌ها را ثبت کنید', text: 'Weight and effort.', text_fa: 'وزنه و فشار.' },
      { title: 'Rate the session', title_fa: 'جلسه را نمره بدهید', text: 'One to ten.', text_fa: 'از یک تا ده.' },
      { title: 'Rest', title_fa: 'استراحت', text: 'Sleep and eat well.', text_fa: 'خوب بخوابید و بخورید.' },
    ],
  };
}
function prog(H, version, lang) {
  const P = course(H, version || 'adult');
  P.start = startContent();
  // English unless asked: a course programme with no athlete.lang opens in Farsi since the move (2026-12-07, planLangOf()), and these checks read English.
  P.athlete.lang = lang || 'en';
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
    const open = (extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], stub: { library: H.library() } }, extra));
    const sheet = p => p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!(o && o.classList.contains('visible')); });
    const dayOpen = p => p.evaluate(() => { const d = document.getElementById('day-view'); return !!(d && !d.hidden); });
    const safety = p => p.evaluate(() => JSON.parse(localStorage.getItem(ATHLETE_ID + '_safety') || 'null'));
    const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    const today = new Date().toISOString().slice(0, 10);
    try {
      // ── English, the adult version: the gate, the hold, the clearance, the red flags ──
      {
        const { ctx, p } = await open({ prog: prog(H, 'adult') });
        await p.evaluate(() => goTo('home')); await wait(300);
        const hero = await txt(p, '#home-overview .dc-hero .dc-go');
        note('start-safety', hero === 'Read safety first', 'Next up reads: ' + JSON.stringify(hero));
        // a day row opens the gate, not the day
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(400);
        let g = await p.evaluate(() => ({ sheet: document.getElementById('hist-overlay').classList.contains('visible'), title: (document.querySelector('.cs-hero .cs-name') || {}).textContent,
          q: (document.querySelector('.cs-q') || {}).textContent, items: document.querySelectorAll('.cs-card li').length, none: (document.getElementById('cs-none') || {}).textContent,
          yes: (document.getElementById('cs-yes') || {}).textContent, note: (document.querySelector('.cs-note') || {}).textContent, day: !document.getElementById('day-view').hidden,
          tall: Array.from(document.querySelectorAll('.cs-btn')).every(b => b.getBoundingClientRect().height >= 44) }));
        note('start-safety', g.sheet && g.title === 'Safety first' && g.items === 5 && g.q === 'Is any of these true for you?', 'the gate opens: ' + JSON.stringify(g));
        note('start-safety', !g.day, 'the day does not open under the gate');
        note('start-safety', g.none === "None of these, let's start" && g.yes === 'Yes, one is' && /saved with today's date/.test(g.note) && g.tall, 'the two answers and the note: ' + JSON.stringify([g.none, g.yes, g.note]));
        // Back closes it (no trap), the days stay closed
        await p.evaluate(() => { const b = topLayer(); if (b) b(); }); await wait(300);
        note('start-safety', !(await sheet(p)) && !(await dayOpen(p)), 'Back closes the gate and no day opened');
        // Guided / Next up button also meet the gate
        await p.evaluate(() => document.querySelector('#home-overview .dc-hero .dc-go').click()); await wait(400);
        note('start-safety', (await sheet(p)) && !!(await p.evaluate(() => document.getElementById('cs-none'))) && !(await dayOpen(p)), 'the Next up button opens the gate as well');
        // None: saved with its date, then the day opens
        await p.evaluate(() => document.getElementById('cs-none').click()); await wait(600);
        const s1 = await safety(p);
        note('start-safety', s1 && s1.answer === 'none' && String(s1.at).slice(0, 10) === today, 'None saves <id>_safety: ' + JSON.stringify(s1));
        note('start-safety', (await dayOpen(p)) && !(await sheet(p)), 'then the day opens');
        // the red-flags row on the day cover opens the Safety fold at the red flags
        const row = await p.evaluate(() => { const r = document.querySelector('#day-view-card .cs-flag-row'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : null; });
        note('start-safety', /If something feels wrong/.test(row || ''), 'the cover carries the row: ' + JSON.stringify(row));
        await p.evaluate(() => document.querySelector('#day-view-card .cs-flag-row').click()); await wait(700);
        const fl = await p.evaluate(() => { const f = document.getElementById('cs-f-safety'), h = document.getElementById('cs-flags'), r = h && h.getBoundingClientRect();
          return { open: !!(f && f.open), flags: f ? Array.from(f.querySelectorAll('.cs-ul')).pop().textContent.replace(/\s+/g, ' ') : '', seen: !!(r && r.top >= 0 && r.bottom <= innerHeight) }; });
        note('start-safety', fl.open && /Chest pain/.test(fl.flags) && fl.seen, 'the row opens the Safety fold at the red flags: ' + JSON.stringify(fl));
        // the Yes path, from a fresh answer
        await p.evaluate(() => { closeHistorySheet(); closeDayView(); localStorage.removeItem(ATHLETE_ID + '_safety'); paintWeek(); }); await wait(300);
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(400);
        await p.evaluate(() => document.getElementById('cs-yes').click()); await wait(500);
        const h = await p.evaluate(() => ({ title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, eyebrow: (document.querySelector('.cs-hero .ax-eyebrow') || {}).textContent,
          clay: !!document.querySelector('.cs-hero.cs-clay'), ask: (document.querySelector('.cs-ask') || {}).textContent, day: !document.getElementById('day-view').hidden,
          clear: (document.getElementById('cs-clear') || {}).textContent, change: (document.getElementById('cs-change') || {}).textContent }));
        const s2 = await safety(p);
        note('start-safety', s2 && s2.answer === 'yes' && !s2.clearedAt && !h.day && h.clay && h.title === 'See a doctor or physio first' && /The plan waits/.test(h.eyebrow), 'Yes shows the hold and the day stays shut: ' + JSON.stringify([s2, h.title, h.eyebrow]));
        note('start-safety', /Ask your doctor: can I train fully, with no limits/.test(h.ask) && h.clear === 'My doctor said: no limits' && h.change === 'Change my answer', 'the hold asks the doctor question: ' + JSON.stringify(h));
        // the hold keeps days shut; Next up says so
        await p.evaluate(() => closeHistorySheet()); await wait(200);
        note('start-safety', (await txt(p, '#home-overview .dc-hero .dc-go')) === 'See a doctor first', 'Next up reads: ' + JSON.stringify(await txt(p, '#home-overview .dc-hero .dc-go')));
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(400);
        note('start-safety', !(await dayOpen(p)) && !!(await p.evaluate(() => document.getElementById('cs-clear'))), 'a day row meets the hold, not the day');
        // two taps on "My doctor said: no limits"
        await p.evaluate(() => document.getElementById('cs-clear').click()); await wait(150);
        const armed = await txt(p, '#cs-clear');
        note('start-safety', armed === 'Tap again: my doctor said no limits' && !(await safety(p)).clearedAt, 'the first tap only arms it: ' + JSON.stringify(armed));
        await p.evaluate(() => document.getElementById('cs-clear').click()); await wait(600);
        const s3 = await safety(p);
        note('start-safety', s3 && s3.answer === 'yes' && !!s3.clearedAt && (await dayOpen(p)), 'the second tap clears it and the day opens: ' + JSON.stringify(s3));
        note('start-safety', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── English, answered: the start page ──
      {
        const { ctx, p } = await open({ prog: prog(H, 'adult'), seed: { _safety: { answer: 'none', at: new Date().toISOString() } } });
        await p.evaluate(() => openAccount()); await wait(400);
        const door = await txt(p, '#acct-course');
        note('start-cover', /Your course/.test(door || '') && /Court Ready/.test(door || ''), 'Settings carries the door: ' + JSON.stringify(door));
        const dv = await p.evaluate(() => Array.from(document.querySelectorAll('.hrow-l')).map(e => e.textContent));
        note('start-cover', dv.indexOf('Your version') >= 0 && dv.indexOf('Your course') === dv.indexOf('Your version') + 1, 'next to Your version: ' + JSON.stringify(dv));
        await p.evaluate(() => document.getElementById('acct-course').click()); await wait(500);
        const c = await p.evaluate(() => ({ title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, kick: (document.querySelector('.cs-hero .ax-eyebrow') || {}).textContent,
          sub: (document.querySelector('.cs-sub') || {}).textContent, btns: document.querySelectorAll('.cs-btn').length, go: (document.getElementById('cs-go') || {}).textContent,
          day: (document.getElementById('cs-go') || { dataset: {} }).dataset.day, sid: suggestedDayId(), back: !!document.querySelector('.sheet-back') }));
        note('start-cover', c.title === 'Court Ready' && /16 weeks, Level 2/.test(c.kick) && c.sub === 'Move well, then move fast.', 'the cover: ' + JSON.stringify([c.title, c.kick, c.sub]));
        note('start-cover', c.btns === 1 && c.go === 'Open Day ' + c.sid && c.day === c.sid, 'one button, to the day now: ' + JSON.stringify([c.btns, c.go, c.day, c.sid]));
        note('start-cover', c.back, 'opened from Settings it comes with ‹ Back');
        await p.evaluate(() => document.getElementById('cs-go').click()); await wait(500);
        note('start-cover', (await dayOpen(p)) && !(await sheet(p)), 'the button opens the day');
        // the in-app guide has a row for it
        await p.evaluate(() => { closeDayView(); openHelp(); }); await wait(300);
        const gd = await p.evaluate(() => { const c = Array.from(document.querySelectorAll('.help-list .note-title, .help-list .note-card-title')).find(e => /Your course/.test(e.textContent)); return !!c; });
        note('start-cover', gd, 'the in-app guide names Your course');
        await p.evaluate(() => { const c = Array.from(document.querySelectorAll('.help-list .note-card')).find(e => /Your course/.test(e.textContent)); c.click(); }); await wait(300);
        await p.evaluate(() => document.querySelector('.help-list .note-card.open .cs-link').click()); await wait(500);
        note('start-cover', (await txt(p, '.cs-hero .cs-name')) === 'Court Ready', 'the guide opens the start page');
        await p.evaluate(() => closeHistorySheet());
        // the weekly programme: Start week N, Carry on: week N
        const W = prog(H, 'adult');
        W.workouts.days[0].blocks.forEach(b => b.exercises.forEach(e => { if (e.name === 'Box Jump') e.rx.weeks = { 2: { reps: 5 } }; }));
        const w = await open({ prog: W, seed: { _safety: { answer: 'none', at: new Date().toISOString() } } });
        await w.p.evaluate(() => openStartPage()); await wait(400);
        const g1 = await txt(w.p, '#cs-go');
        await w.p.evaluate(() => { closeHistorySheet(); localStorage.setItem(ATHLETE_ID + '_completed_d1', 'x'); openStartPage(); }); await wait(400);
        const g2 = await txt(w.p, '#cs-go');
        note('start-cover', /^Start week \d+$/.test(g1 || '') && /^Carry on: week \d+$/.test(g2 || ''), 'a weekly course says: ' + JSON.stringify([g1, g2]));
        await w.ctx.close();
        // page text
        await p.evaluate(() => openStartPage()); await wait(400);
        const pg = await p.evaluate(() => {
          const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
          const ps = Array.from(document.querySelectorAll('.cs-band > .cs-p')).map(t), all = t(document.querySelector('.cs-band'));
          return { ps, order: [all.indexOf('This course is a plan'), all.indexOf('Before you start'), all.indexOf('How it works'), all.indexOf('You choose how hard'), all.indexOf('Read the safety page')] };
        });
        note('start-page', pg.ps.length === 3 && pg.ps[0] === 'This course is a plan, not a doctor.' && pg.ps[1] === 'You choose how hard to push.' && pg.ps[2] === 'Read the safety page before the first session.', 'the three intro paragraphs: ' + JSON.stringify(pg.ps));
        note('start-page', pg.order.every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])), 'the first paragraph leads, the rest follow How it works: ' + JSON.stringify(pg.order));
        // Safety fold: the pill, the body
        const sf = await p.evaluate(() => { const f = document.getElementById('cs-f-safety'); return { open: f.open, pill: (f.querySelector('.cs-pill') || {}).textContent, head: (f.querySelector('summary') || {}).textContent.replace(/\s+/g, ' '),
          change: (f.querySelector('#cs-change') || {}).textContent, label: (f.querySelector('.cs-flags-h') || {}).textContent, lis: f.querySelectorAll('li').length, tall: f.querySelector('summary').getBoundingClientRect().height >= 44 }; });
        note('start-safety', /^Answered/.test(sf.pill || '') && /\d/.test(sf.pill) && !sf.open && sf.change === 'Change my answer' && sf.label === 'Stop at once and see a doctor if…' && sf.lis === 8 && sf.tall, 'the Safety fold: ' + JSON.stringify(sf));
        // Who it's for
        await p.evaluate(() => { document.getElementById('cs-f-whofor').open = true; });
        const wf = await p.evaluate(() => { const f = document.getElementById('cs-f-whofor'); return { head: f.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(), items: Array.from(f.querySelectorAll('li')).map(l => l.textContent) }; });
        note('start-whofor', wf.head === 'Who it is for' && JSON.stringify(wf.items) === '["Club and school players","Players who train 3 days a week"]', 'Who it is for: ' + JSON.stringify(wf));
        // How it works
        const hw = await p.evaluate(() => Array.from(document.querySelectorAll('.cs-how li')).map(l => [l.querySelector('.cs-n').textContent, l.querySelector('b').textContent, l.querySelector('.cs-t').textContent]));
        note('start-howto', hw.length === 5 && hw.every((r, i) => r[0] === String(i + 1)) && hw[0][1] === 'Open the day' && hw[0][2] === 'Tap Next up.' && hw[4][1] === 'Rest', 'five numbered rows: ' + JSON.stringify(hw));
        const bold = await p.evaluate(() => { const b = document.querySelector('.cs-how b'), t = document.querySelector('.cs-how .cs-t'); return [getComputedStyle(b).fontWeight, getComputedStyle(b).color !== getComputedStyle(t).color]; });
        note('start-howto', +bold[0] >= 600 && bold[1], 'the title is bold, the text grey: ' + JSON.stringify(bold));
        // Under 16 on an adult account: a plain fold, not highlighted
        const u = await p.evaluate(() => { const f = document.getElementById('cs-f-u16'); return { mine: f.classList.contains('is-mine'), dot: !!f.querySelector('.cs-dot') }; });
        note('start-u16', !u.mine && !u.dot, 'an adult account: the Under 16 fold is plain: ' + JSON.stringify(u));
        const cov = await p.evaluate(() => { closeHistorySheet(); openDayView(suggestedDayId()); return { adult: !!document.querySelector('#day-view-card .cs-adult'), row: !!document.querySelector('#day-view-card .cs-flag-row') }; });
        note('start-u16', !cov.adult && cov.row, 'an adult account has no adult line on the cover: ' + JSON.stringify(cov));
        note('start-page', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── English, the under-16 version: the parent card, the highlighted fold, the adult line ──
      {
        const { ctx, p } = await open({ prog: prog(H, 'u16') });
        const ids = await p.evaluate(() => DATA.workouts.days.map(d => String(d.id)));
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(400);
        await p.evaluate(() => document.getElementById('cs-none').click()); await wait(600);
        const pc = await p.evaluate(() => ({ title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, eyebrow: (document.querySelector('.cs-hero .ax-eyebrow') || {}).textContent,
          text: (document.querySelector('.cs-band > .cs-p') || {}).textContent, lbl: (document.querySelector('.cs-lbl') || {}).textContent, tick: (document.querySelector('.cs-tick span') || {}).textContent.replace('’', "'"),
          save: (document.getElementById('cs-psave') || {}).textContent, dis: (document.getElementById('cs-psave') || {}).disabled, day: !document.getElementById('day-view').hidden,
          saved: JSON.parse(localStorage.getItem(ATHLETE_ID + '_safety') || 'null') }));
        note('start-u16', pc.title === 'For a parent' && /Under 16/.test(pc.eyebrow) && pc.text === 'A parent reads this page first.' && pc.lbl === 'Your name (parent)' && pc.dis && !pc.day && pc.save === 'Confirm and save',
          'None on the under-16 version shows the parent card next: ' + JSON.stringify(pc));
        note('start-u16', /read the safety page and the under-16 rules/.test(pc.tick), 'the tick: ' + JSON.stringify(pc.tick));
        await p.evaluate(() => { const n = document.getElementById('cs-pname'); n.value = 'Sam Rivera'; n.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(100);
        const d1 = await p.evaluate(() => document.getElementById('cs-psave').disabled);
        await p.evaluate(() => { const t = document.getElementById('cs-ptick'); t.click(); }); await wait(100);
        const d2 = await p.evaluate(() => document.getElementById('cs-psave').disabled);
        note('start-u16', d1 === true && d2 === false, 'a name alone is not enough, name and tick enable it: ' + JSON.stringify([d1, d2]));
        await p.evaluate(() => document.getElementById('cs-psave').click()); await wait(600);
        const sv = await safety(p);
        note('start-u16', sv && sv.answer === 'none' && sv.parent && sv.parent.name === 'Sam Rivera' && String(sv.parent.at).slice(0, 10) === today && (await dayOpen(p)), 'the parent is saved and the day opens: ' + JSON.stringify(sv));
        const adult = await txt(p, '#day-view-card .cs-adult');
        note('start-u16', adult === 'An adult is with you, start to finish.', 'the session cover says: ' + JSON.stringify(adult));
        await p.evaluate(() => { closeDayView(); openStartPage('u16'); }); await wait(500);
        const f = await p.evaluate(() => { const e = document.getElementById('cs-f-u16'), cs = getComputedStyle(e), dot = e.querySelector('.cs-dot'); return { open: e.open, mine: e.classList.contains('is-mine'), dot: !!dot, border: cs.borderTopColor, items: e.querySelectorAll('li').length }; });
        note('start-u16', f.open && f.mine && f.dot && f.items === 2 && f.border !== 'rgb(228, 221, 209)', 'the Under 16 fold is highlighted (clay border, clay dot): ' + JSON.stringify(f));
        // a later switch to u16: an adult with an answer and no parent meets the parent card
        await ctx.close();
        const a = await open({ prog: prog(H, 'adult'), seed: { _safety: { answer: 'none', at: new Date().toISOString() } } });
        await a.p.evaluate(() => { DATA_SRC.athlete.version = 'u16'; DATA.athlete.version = 'u16'; openDayView(suggestedDayId()); }); await wait(500);
        note('start-u16', !!(await a.p.evaluate(() => document.getElementById('cs-pname'))) && !(await dayOpen(a.p)), 'after a later switch to under 16 the parent card comes before the day');
        await a.ctx.close();
      }
      // ── the deep links ──
      {
        const { ctx, p } = await open({ prog: prog(H, 'adult'), seed: { _safety: { answer: 'none', at: new Date().toISOString() } } });
        const link = async (hash) => {
          await p.evaluate(h => { history.replaceState(null, '', location.pathname + location.search + h); }, hash);
          await p.reload(); await ready(p);
          await p.waitForFunction(() => document.getElementById('hist-overlay').classList.contains('visible'), null, { timeout: 9000 }).catch(() => null); await wait(700);
          return p.evaluate(() => {
            const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 2; };
            const open = Array.from(document.querySelectorAll('.cs-fold')).filter(f => f.open).map(f => f.id);
            return { sheet: document.getElementById('hist-overlay').classList.contains('visible'), title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, open,
              howSeen: vis(document.getElementById('cs-howto')), hash: location.hash,
              fold: ['safety', 'whofor', 'u16'].map(k => [k, vis(document.getElementById('cs-f-' + k))]) };
          });
        };
        const top = await link('#start');
        note('start-deeplinks', top.sheet && top.title === 'Court Ready' && top.open.length === 0 && top.hash === '', '#start opens the page at the top, the hash is cleared: ' + JSON.stringify(top));
        const sa = await link('#start/safety');
        note('start-deeplinks', sa.sheet && JSON.stringify(sa.open) === '["cs-f-safety"]' && sa.fold[0][1], '#start/safety: ' + JSON.stringify(sa));
        const wf = await link('#start/whofor');
        note('start-deeplinks', wf.sheet && JSON.stringify(wf.open) === '["cs-f-whofor"]' && wf.fold[1][1], '#start/whofor: ' + JSON.stringify(wf));
        const u1 = await link('#start/u16');
        note('start-deeplinks', u1.sheet && JSON.stringify(u1.open) === '["cs-f-u16"]' && u1.fold[2][1], '#start/u16: ' + JSON.stringify(u1));
        const hw = await link('#start/howto');
        note('start-deeplinks', hw.sheet && hw.howSeen, '#start/howto scrolls to How it works: ' + JSON.stringify(hw));
        note('start-deeplinks', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── Farsi: right to left, the _fa content ──
      {
        const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
        const { ctx, p } = await open({ prog: prog(H, 'u16', 'fa'), init: FARSI });
        await p.evaluate(() => goTo('home')); await wait(400);
        const dir = await p.evaluate(() => document.documentElement.dir || document.body.dir || getComputedStyle(document.body).direction);
        const hero = await txt(p, '#home-overview .dc-hero .dc-go');
        note('start-fa', dir === 'rtl' && hero === 'اول ایمنی را بخوانید', 'right to left, Next up in Farsi: ' + JSON.stringify([dir, hero]));
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(500);
        const g = await p.evaluate(() => ({ title: (document.querySelector('.cs-hero .cs-name') || {}).textContent, items: Array.from(document.querySelectorAll('.cs-card li')).map(l => l.textContent),
          q: (document.querySelector('.cs-q') || {}).textContent, none: (document.getElementById('cs-none') || {}).textContent }));
        note('start-fa', g.title === 'اول ایمنی' && g.items[0] === 'مشکل قلبی' && g.items.length === 5 && /هیچ‌کدام/.test(g.none) && /آیا/.test(g.q), 'the gate in Farsi: ' + JSON.stringify(g));
        await p.evaluate(() => document.getElementById('cs-none').click()); await wait(500);
        const pc = await p.evaluate(() => ({ text: (document.querySelector('.cs-band > .cs-p') || {}).textContent, lbl: (document.querySelector('.cs-lbl') || {}).textContent, title: (document.querySelector('.cs-hero .cs-name') || {}).textContent }));
        note('start-fa', pc.title === 'برای والدین' && pc.text === 'یکی از والدین اول این صفحه را می‌خواند.' && /والد/.test(pc.lbl), 'the parent card in Farsi: ' + JSON.stringify(pc));
        await p.evaluate(() => { const n = document.getElementById('cs-pname'); n.value = 'سام'; n.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('cs-ptick').click(); document.getElementById('cs-psave').click(); }); await wait(600);
        note('start-fa', (await safety(p) || {}).parent && !!(await dayOpen(p)), 'the parent saved in Farsi and the day opened');
        const adult = await txt(p, '#day-view-card .cs-adult'), row = await txt(p, '#day-view-card .cs-flag-row');
        note('start-fa', adult === 'یک بزرگسال از اول تا آخر کنار شماست.' && /اگر چیزی درست/.test(row || ''), 'the session cover in Farsi: ' + JSON.stringify([adult, row]));
        await p.evaluate(() => { closeDayView(); openStartPage(); }); await wait(500);
        const sp = await p.evaluate(() => {
          const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
          return { title: t(document.querySelector('.cs-hero .cs-name')), kick: t(document.querySelector('.cs-hero .ax-eyebrow')), sub: t(document.querySelector('.cs-sub')), p0: t(document.querySelector('.cs-band > .cs-p')),
            pill: t(document.querySelector('.cs-pill')), how: Array.from(document.querySelectorAll('.cs-how li')).map(l => t(l)), go: t(document.getElementById('cs-go')), latin: /[A-Za-z]/.test(t(document.querySelector('.cs-band')) + t(document.querySelector('.cs-hero'))),
            digits: /[0-9]/.test(t(document.querySelector('.cs-band')) + t(document.querySelector('.cs-hero'))), u16: document.getElementById('cs-f-u16').classList.contains('is-mine') };
        });
        note('start-fa', sp.title === 'آمادهٔ زمین' && /۱۶ هفته/.test(sp.kick) && sp.sub === 'اول درست حرکت کنید، بعد سریع.' && sp.p0 === 'این دوره یک برنامه است، نه پزشک.', 'the start page content is the _fa twin: ' + JSON.stringify([sp.title, sp.kick, sp.sub, sp.p0]));
        note('start-fa', sp.how.length === 5 && /روز را باز کنید/.test(sp.how[0]) && /^[۱1]/.test(sp.how[0]) && /جواب داده‌اید/.test(sp.pill) && sp.u16, 'how it works, the pill and the Under 16 fold in Farsi: ' + JSON.stringify([sp.how[0], sp.pill, sp.u16]));
        note('start-fa', !sp.latin && !sp.digits && /هفتهٔ|روز/.test(sp.go), 'no Latin letter or digit on the page, the button in Farsi: ' + JSON.stringify([sp.go, sp.latin, sp.digits]));
        note('start-fa', p.errs.length === 0, 'no page errors in Farsi: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── a programme WITHOUT start: no gate, no door, no row, no link ──
      {
        const P = course(H, 'adult');
        const { ctx, p } = await open({ prog: P });
        const hero = await txt(p, '#home-overview .dc-hero .dc-go');
        await p.evaluate(() => openAccount()); await wait(300);
        const door = await p.evaluate(() => !!document.getElementById('acct-course'));
        await p.evaluate(() => closeHistorySheet());
        await p.evaluate(() => document.querySelector('#home-overview .dc-row').click()); await wait(400);
        const day = await dayOpen(p), gate = await p.evaluate(() => !!document.getElementById('cs-none') || document.getElementById('hist-overlay').classList.contains('visible'));
        const row = await p.evaluate(() => !!document.querySelector('#day-view-card .cs-flag-row, #day-view-card .cs-adult'));
        const key = await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_safety'));
        note('start-dormant', /^Open Day/.test(hero || ''), 'Next up keeps its words: ' + JSON.stringify(hero));
        note('start-dormant', !door && day && !gate && key === null, 'no Settings door, the day opens, no gate, nothing saved (the If something feels wrong row shows for every athlete since 2026-12-06, row=' + row + '): ' + JSON.stringify({ door, day, gate, row, key }));
        await p.evaluate(() => { closeDayView(); history.replaceState(null, '', location.pathname + location.search + '#start'); }); await p.reload(); await ready(p); await wait(2500);
        note('start-dormant', !(await sheet(p)), 'a #start link opens nothing');
        note('start-dormant', !(await p.evaluate(() => courseEdition())) && p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── the coach's preview writes nothing (the answer lives in memory) ──
      {
        const { ctx, p } = await open({ prog: prog(H, 'adult') });
        await p.evaluate(() => { window.IS_PREVIEW = true; localStorage.removeItem(ATHLETE_ID + '_safety'); safetyLoad.mem = null; openSafetyGate(); }); await wait(300);
        await p.evaluate(() => document.getElementById('cs-none').click()); await wait(500);
        const wrote = await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_safety'));
        note('start-safety', wrote === null && (await p.evaluate(() => safetyState())) === 'ok', 'the coach preview keeps the answer in memory and writes no key: ' + JSON.stringify(wrote));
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

const NAMES = ['start-cover', 'start-page', 'start-safety', 'start-whofor', 'start-u16', 'start-howto', 'start-deeplinks', 'start-fa', 'start-dormant'];
const CHECKS4 = {};
NAMES.forEach(n => { CHECKS4[n] = check(n); });
module.exports = { CHECKS4, prog, startContent };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS4[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 1400) + ']'); }
  })().catch(e => { console.error(e); process.exit(1); });
}
