// The free version (Amir, 2026-12-09): node scripts/headless/free-week.js
//
// The demo (program.html?client=demo) is the free version: installed on a phone and used. A real working app that keeps every finished session on
// the phone and sends nothing. This checks: the day line counts from the first open · a finished session is saved locally and no write reaches the
// server (the stub records every call) · the day-7 summary shows once, also on finishing the week's days · after day 7 nothing is locked and the
// week repeats · Crew is locked and shows no people · the Inbox shows the news and Amir's notes, read state kept · the installed app reopens as the
// demo (manifest) · the language guess still works · a real athlete's app is untouched.
// Serve the repo first (python -m http.server 18816 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const ID = H.ID;
const SQUAT_DONE = [{ w: '70', n: '5', r: '7', d: true }, { w: '70', n: '5', r: '7', d: true }, { w: '', n: '', r: '', d: false }, { w: '', n: '', r: '', d: false }];
const WRITE = /save_|log_|crew_|mark_|set_my|my_|insert|upsert|delete|send|post|cheer|vote|ask|answer|push|subscribe|erase|feedback|words|track/i;

function demoProg() { return H.fixture({ dated: false }); }
const open = (browser, extra) => H.openProgram(browser, Object.assign({ w: 390, h: 844, prog: demoProg(), query: '?client=demo', stub: { demo: demoProg(), library: H.library() } }, extra || {}));
const calls = p => p.evaluate(() => (window.__STUB && window.__STUB.calls) || []);
async function reopen(p) { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await H.settle(p); }
const kick = p => p.evaluate(() => { const k = document.querySelector('#home-greeting-wrap .hm-kick'); return k ? k.textContent.replace(/\s+/g, ' ').trim() : null; });
async function finishDay1(p) {
  await p.evaluate(([id, sets]) => { localStorage.setItem(id + '_setlog_Barbell_Back_Squat', JSON.stringify(sets)); localStorage.setItem(id + '_srpe_1', '7'); finishDay('1'); }, [ID, SQUAT_DONE]);
  await H.until(p, today => JSON.parse(localStorage.getItem('aa.free.sessions') || '[]').some(x => x.day === 1 && x.completed_on === today), 5000, ymd(new Date()));
}
const ownRows = p => p.evaluate(() => JSON.parse(localStorage.getItem('aa.free.sessions') || '[]'));
const row = (day, on) => ({ completed_on: on, day, readiness: 4, ready: null, session_rpe: '7', duration_min: '40', fin: '18:00', status: 'Complete',
  log: [{ ex: 'Barbell Back Squat', block: 'Main', reps: 5, note: '', sets: [{ w: '70', n: '5', r: '7', d: true }, { w: '70', n: '5', r: '7', d: true }] }], summary: '' });

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // 1. Day line, from the first open
  {
    const { ctx, p } = await open(browser);
    C.check('the link makes it the free version', await p.evaluate(() => window.IS_FREE === true && window.IS_DEMO === true));
    C.check('the first open is stored on the phone (today)', await p.evaluate(() => localStorage.getItem('aa.free.first')) === ymd(new Date()));
    let k = await kick(p);
    C.check('Home says Day 1 of 7 on the first day', !!k && /Day 1 of 7/.test(k) && !/Load|week 2/i.test(k), String(k));
    await p.evaluate(d => localStorage.setItem('aa.free.first', d), ago(2)); await reopen(p);
    k = await kick(p);
    C.check('two days later it says Day 3 of 7', /Day 3 of 7/.test(String(k)), String(k));
    C.check('the demo bar says Free version, with Apply', await p.evaluate(() => { const b = document.getElementById('demo-banner'); return !b.hidden && /free version/i.test(b.innerText) && !!b.querySelector('a.demo-banner-cta[href="/form.html"]'); }));
    C.check('a clean start: no sample history, no Day 1 tick, nothing done this week (a new visitor)', await p.evaluate(() => (HIST || []).length === 0 && weekDoneDays().size === 0 && !document.querySelector('.day-ov-card .done-tick')));
    C.check('nameless: no Alex or Rivera on Home, the avatar is a glyph', await p.evaluate(() => !/Alex|Rivera/.test(document.getElementById('screen-home').innerText) && !!document.getElementById('global-account').querySelector('svg') && !/^AR$/.test(document.getElementById('global-account').textContent.trim())));
    await p.setViewportSize({ width: 320, height: 700 }); await H.settle(p);
    C.check('the bar is short and whole at 320 px', await p.evaluate(() => { const t = document.querySelector('#demo-banner .demo-banner-text'); return t.scrollWidth <= t.clientWidth + 1 && /free version/i.test(t.innerText); }));
    await p.setViewportSize({ width: 390, height: 844 });
    // 2. A session Done is saved on the phone, and nothing is written to the server
    await p.evaluate(d => localStorage.setItem('aa.free.first', d), ago(1)); await reopen(p);
    await finishDay1(p);
    const r = await ownRows(p);
    C.check('a finished session is saved on the phone (own record, day 1, today)', r.length === 1 && r[0].day === 1 && r[0].completed_on === ymd(new Date()) && Array.isArray(r[0].log) && r[0].log.length > 0, JSON.stringify(r.map(x => [x.day, x.completed_on])));
    C.check('…with its sets (the squat, 70 kg)', JSON.stringify(r[0] && r[0].log).indexOf('"w":"70"') > 0);
    C.check('the week counts it (Day 1 is done this week)', await p.evaluate(() => weekDoneDays().has('1')));
    C.check('the history holds it', await p.evaluate(() => (HIST || []).some(s => s.date === ymdLocal(new Date()) && String(s.day) === '1')));
    const cs = await calls(p), bad = cs.filter(c => WRITE.test(c));
    C.check('no write reaches the server (every call is a read)', bad.length === 0, JSON.stringify(bad) + ' of ' + JSON.stringify(cs));
    C.check('the session queue is empty (no cloud queue in the free version)', await p.evaluate(id => (localStorage.getItem(id + '_csq') || '[]') === '[]', ID));
    // the record outlives the reopen and the day: a row from earlier this week still counts
    await p.evaluate(([id, rw]) => { const a = JSON.parse(localStorage.getItem('aa.free.sessions') || '[]'); a.push(rw); localStorage.setItem('aa.free.sessions', JSON.stringify(a)); }, [ID, row(2, ago(1))]);
    await reopen(p);
    C.check('after a reopen the sessions are still there and the week counts both days', await p.evaluate(() => { const d = weekDoneDays(); return d.has('1') && d.has('2'); }));
    C.check('no page errors (day line, session)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // 3. Day 7: one summary, once
  {
    const { ctx, p } = await open(browser);
    await p.evaluate(([f, rw, rw2]) => { localStorage.setItem('aa.free.first', f); localStorage.setItem('aa.free.sessions', JSON.stringify([rw, rw2])); }, [ago(6), row(1, ago(4)), row(2, ago(2))]);
    await reopen(p); await H.until(p, () => !!document.querySelector('.fw-sum'), 4000);   // the app shows it 1.5 s after the reveal (its own timer)
    let k = await kick(p);
    C.check('day 7 reads Day 7 of 7', /Day 7 of 7/.test(String(k)), String(k));
    const sum = await p.evaluate(() => { const e = document.querySelector('.fw-sum'); return e ? { t: e.innerText.replace(/\s+/g, ' '), href: (e.querySelector('a.wel-go') || {}).getAttribute && e.querySelector('a.wel-go').getAttribute('href'), tiles: e.querySelectorAll('.fw-tile').length } : null; });
    C.check('on day 7 the summary shows, with the sessions, sets and kg', !!sum && /Continue with your own programme/.test(sum.t) && /\b2\b/.test(sum.t) && /kg lifted/.test(sum.t) && sum.tiles === 3, JSON.stringify(sum));
    C.check('its one black button opens the application form', !!sum && sum.href === '/form.html');
    await p.evaluate(() => document.querySelector('.fw-sum .wel-skip').click()); await H.until(p, () => !document.querySelector('.fw-sum'), 1000);
    C.check('it can be closed, and the app is whole behind it', await p.evaluate(() => !document.querySelector('.fw-sum') && document.getElementById('screen-home').classList.contains('active')));
    // The app's two timers (1.5 s after the reveal, 0.7 s after goTo('home')) only call freeSummaryMaybe(): call that gate directly
    // instead of sitting out the clock, so a gate that let it through would show it right here.
    await reopen(p);
    await p.evaluate(() => { goTo('home'); freeSummaryMaybe(); });
    C.check('it never shows again (reopen, Home again)', await p.evaluate(() => !document.querySelector('.fw-sum')));
    C.check('no page errors (day 7)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // 3b. Finishing the week's days (before day 7) brings it too
  {
    const { ctx, p } = await open(browser);
    await p.evaluate(([f, a, b]) => { localStorage.setItem('aa.free.first', f); localStorage.setItem('aa.free.sessions', JSON.stringify([a, b])); }, [ago(3), row(1, ago(2)), row(2, ago(1))]);
    await reopen(p); await H.until(p, () => !!document.querySelector('.fw-sum'), 4000);   // its own 1.5 s timer
    C.check('every plan day done in the week: the summary comes before day 7', await p.evaluate(() => !!document.querySelector('.fw-sum') && freeDayNo() === 4), String(await kick(p)));
    await ctx.close();
  }

  // 4. After day 7 nothing is locked
  {
    const { ctx, p } = await open(browser);
    await p.evaluate(([f, a]) => { localStorage.setItem('aa.free.first', f); localStorage.setItem('aa.free.summary', JSON.stringify({ at: 'x' })); localStorage.setItem('aa.free.sessions', JSON.stringify([a])); }, [ago(20), row(1, ago(15))]);
    await reopen(p); await p.evaluate(() => freeSummaryMaybe());   // the gate the app's 1.5 s timer calls, called now
    const k = await kick(p);
    C.check('after day 7 the line reads the week number (Week 3)', /Week 3/.test(String(k)) && !/of 7/.test(String(k)), String(k));
    C.check('no summary again, no pop-up, no "ended" wording', await p.evaluate(() => !document.querySelector('.wel, .fw-sum') && !/trial|ended|expired|locked/i.test(document.getElementById('screen-home').innerText)));
    C.check('this week starts clean: Day 1 is Next up again (the week repeats)', await p.evaluate(() => suggestedDayId() === '1' && !weekDoneDays().size));
    await finishDay1(p);
    C.check('a session can still be finished and is saved (week 3)', (await ownRows(p)).some(x => x.day === 1 && x.completed_on === ymd(new Date())) && await p.evaluate(() => weekDoneDays().has('1')));
    C.check('after day 7 the demo bar keeps Apply (quiet, one place)', await p.evaluate(() => !!document.querySelector('#demo-banner a.demo-banner-cta')));
    C.check('no write reaches the server after day 7', (await calls(p)).filter(c => WRITE.test(c)).length === 0);
    await ctx.close();
  }

  // 5. Crew locked, no people
  {
    const { ctx, p } = await open(browser);
    C.check('the Crew tab is in the bar', await p.evaluate(() => !!document.querySelector('#global-tabs .nav-item[data-tab="crew"]')));
    await p.evaluate(() => goTo('crew')); await H.until(p, () => !!document.querySelector('#crew-body .fw-lock'), 3000);
    const c = await p.evaluate(() => { const b = document.getElementById('crew-body'); return { t: b.innerText.replace(/\s+/g, ' ').trim(), locked: !!b.querySelector('.fw-lock .fw-ghost'), apply: (b.querySelector('a.wel-go') || {}).textContent, href: b.querySelector('a.wel-go') && b.querySelector('a.wel-go').getAttribute('href'),
      imgs: b.querySelectorAll('img, .cr-face, .cr-line, .cr-post').length, blur: getComputedStyle(b.querySelector('.fw-ghost')).filter }; });
    C.check('Crew is locked: a blurred preview, one line, one Apply to the form', c.locked && /blur/.test(c.blur) && c.apply === 'Apply' && c.href === '/form.html' && /When you join, you train with the crew here/.test(c.t), JSON.stringify(c));
    C.check('it shows no people: no names, faces, photos or numbers', c.imgs === 0 && !/\d/.test(c.t) && !/Alex|Rivera|Mina|Reza/.test(c.t), c.t);
    C.check('the Crew tab asked the server for nothing', (await calls(p)).filter(x => /bell|crew|board/i.test(x)).length === 0, JSON.stringify(await calls(p)));
    await ctx.close();
  }

  // 6. Inbox: the app's news and Amir's notes, read state saved locally
  {
    const { ctx, p } = await open(browser);
    const news = { items: [{ id: 'fw-test-1', at: new Date().toISOString(), en: { title: 'The Crew is new', items: ['One line.'], sign: 'Amir' }, fa: { title: 'صفحهٔ تیم تازه شد', items: ['یک خط.'], sign: 'امیر' } },
      // SYS-10: an entry marked free: false, and one from before the first open, never show in the free version
      { id: 'fw-test-paid', at: new Date(Date.now() - 3600000).toISOString(), free: false, en: { title: 'Your level is new', items: ['A paid line.'], sign: 'Amir' }, fa: { title: 'سطح', items: ['یک خط.'], sign: 'امیر' } },
      { id: 'fw-test-old', at: new Date(Date.now() - 4 * 86400000).toISOString(), en: { title: 'Before you came', items: ['An old line.'], sign: 'Amir' }, fa: { title: 'قبل', items: ['یک خط.'], sign: 'امیر' } }] };
    await p.route('**/assets/news.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(news) }));
    await reopen(p); await H.until(p, () => { const c = document.querySelector('#global-inbox .gi-n'); return c && !c.hidden; }, 3000);
    const n0 = await p.evaluate(() => { const b = document.getElementById('global-inbox'); const c = b.querySelector('.gi-n'); return { off: b.classList.contains('is-off'), n: c && !c.hidden ? c.textContent : '' }; });
    C.check('the Inbox button is on, with a count for the news', !n0.off && Number(n0.n) >= 1, JSON.stringify(n0));
    await p.evaluate(() => openInbox()); await H.until(p, () => !!document.querySelector('#inbox-body .ib-row[data-k="news"]'), 3000);
    const rows = await p.evaluate(() => [...document.querySelectorAll('#inbox-body .ib-row')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    C.check('the Inbox lists the news', rows.some(t => /What's new in the app/.test(t) && /The Crew is new/.test(t)), JSON.stringify(rows));
    C.check('it lists Amir\'s notes too (the week note or the new cycle)', rows.some(t => /^Amir/.test(t)), JSON.stringify(rows));
    await p.evaluate(() => document.querySelector('#inbox-body .ib-row[data-k="news"] .ib-go').click()); await H.until(p, () => /The Crew is new/.test(document.getElementById('hist-overlay').innerText), 3000);
    const sheet = await p.evaluate(() => document.getElementById('hist-overlay').innerText);
    C.check('a tap opens the news to read it', /The Crew is new/.test(sheet) && /One line/.test(sheet));
    C.check('an entry marked free: false is not in the free version (SYS-10)', !/Your level is new|A paid line/.test(sheet), sheet.slice(0, 300));
    C.check('an entry from before the first open is not in it either', !/Before you came|An old line/.test(sheet), sheet.slice(0, 300));
    C.check('the read state is saved on the phone', await p.evaluate(() => JSON.parse(localStorage.getItem('aa.free.inbox') || '[]').indexOf('news:fw-test-1') >= 0));
    await p.evaluate(() => { closeHistorySheet(); inboxBack(); }); await H.settle(p);
    await reopen(p);
    C.check('after a reopen it is still read (the count drops)', await p.evaluate(() => freeInboxRows().filter(r => r.news).every(r => freeInboxRead().indexOf(r.id) >= 0)));
    C.check('the Inbox asked the server for nothing', (await calls(p)).filter(x => /inbox|words/i.test(x)).length === 0);
    // SYS-10: the help names nothing the free version has not got (Career, achievements, XP, a level of yours, the crew)
    const help = await p.evaluate(() => { openHelp(); const o = document.getElementById('hist-overlay'); const t = [...o.querySelectorAll('.help-list .note-card')].map(c => c.querySelector('.note-card-title').innerText + ': ' + c.querySelector('.note-body').textContent).join(' || '); closeHistorySheet(); return t; });
    const hits = [...help.matchAll(/.{0,60}(achievement|your level|crew|career|\bXP\b).{0,30}/gi)].map(m => m[0]);   // XP as a word: "explains" and "expected" hold the letters
    C.check('the free help names no achievement, XP, level of yours or crew', hits.length === 0, JSON.stringify(hits.slice(0, 4)));
    C.check('C-3: no door to the page that prices XP (the free version earns none)', await p.evaluate(() => sysDoorHtml('habits') === '' && sysDoorHtml('achievements') === ''));
    // the free Results sentence is FREE_HELP's own (the scoreboard, a4a53651, 2026-12-11): numbers since day one, this cycle's sessions, the lifts, its two tools
    C.check('…and keeps the rest: Progress has its two pages, Share the session is there', /It has two pages\. Results opens first: your numbers since day one, this cycle's sessions, the lifts that moved most, your weeks, then your tools: body weight and personal records\./.test(help) && /Your plan is this cycle/.test(help) && /Share the session/.test(help), help.slice(0, 300));
    await ctx.close();
  }

  // 7. Installing: the manifest, the language, and a real athlete untouched
  {
    const { ctx, p } = await open(browser);
    const m = await p.evaluate(async () => { const l = document.querySelector('link[rel="manifest"]'); const j = await (await fetch(l.href)).json(); return { href: l.getAttribute('href'), start: j.start_url, id: j.id, scope: j.scope, display: j.display }; });
    C.check('the free version has its own manifest, starting at the demo', m.href === '/manifest-free.json' && /client=demo/.test(m.start) && m.display === 'standalone', JSON.stringify(m));
    await ctx.close();
  }
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844 });
    C.check('a real athlete keeps the real manifest', await p.evaluate(() => document.querySelector('link[rel="manifest"]').getAttribute('href') === '/manifest.json' && !window.IS_FREE));
    C.check('a real athlete has no free-version day line', !/Day \d+ of 7/.test(String(await kick(p))), String(await kick(p)));
    C.check('a real athlete\'s help still has Career and the crew lines (SYS-10 cuts only the free version)', await p.evaluate(() => { openHelp(); const t = document.getElementById('hist-overlay').textContent; closeHistorySheet(); return /Career: your level/.test(t) && /achievements/.test(t); }));
    await ctx.close();
  }
  {
    const init = "Object.defineProperty(navigator, 'languages', { get: function () { return ['fa-IR', 'fa']; } }); Object.defineProperty(navigator, 'language', { get: function () { return 'fa-IR'; } });";
    const { ctx, p } = await open(browser, { init });
    const fa = await p.evaluate(() => ({ fa: !!(window.AAI18N && AAI18N.fa), dir: document.documentElement.dir, k: (document.querySelector('#home-greeting-wrap .hm-kick') || {}).textContent }));
    C.check('a phone in Farsi opens the free version in Farsi', fa.fa && fa.dir === 'rtl', JSON.stringify(fa));
    C.check('the day line is in Farsi, in Persian digits', /روز/.test(String(fa.k)) && /[۰-۹]/.test(String(fa.k)) && !/Day/.test(String(fa.k)), String(fa.k));
    await p.evaluate(() => goTo('crew')); await H.until(p, () => !!document.querySelector('#crew-body a.wel-go'), 3000);
    C.check('the locked Crew is in Farsi', await p.evaluate(() => /عضو شوید/.test(document.getElementById('crew-body').innerText) && /ثبت/.test(document.querySelector('#crew-body a.wel-go').textContent)), await p.evaluate(() => document.getElementById('crew-body').innerText));
    C.check('no page errors (Farsi)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
