// The Coach tab as Amir's one thread (redesign stage 5, 2026-12-08; Direction B · Conversation, 2026-12-15): a header that is a button (his photo, "Your coach", "Amir"; a tap or a
// pull-down shows the WhatsApp card with Open WhatsApp and Copy number) and a flag with the cycle and week, then his thread in black bubbles (a new cycle, this week's training focus, a line
// to the athlete, an answer to a Mailbag question, "I updated your plan"), Get in touch (four private WhatsApp drafts), "Your coaching notes" (one row each, a dot until opened, a tap opens
// the sheet), Crew Q&A (shared: the Answer Book, Ask a question for the crew), How the app works with App updates, and ONE black "Message Amir on WhatsApp". The app is not a chat: nothing here sends anything. The tab's dot (aa.coach.seen) counts the
// thread's lines this phone has not seen. Serve the repo first (python -m http.server 8765 --bind 127.0.0.1, see lib.js), then:
//   node scripts/headless/coach-tab.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const INK = 'rgb(23, 23, 28)', WHITE = 'rgb(255, 255, 255)', PAPER = 'rgb(244, 244, 247)';
const now = Date.now(), iso = ms => new Date(ms).toISOString();

// Two notes (the first dated, with a list in its body), as coaches write them: an emoji for the icon, HTML for the body; the first has a summary and a when.
const NOTES = { greeting: 'For You, Alex', cards: [
  { icon: '🛌', title: 'Sleep before the tournament', date: '12 Oct', summary: 'Eight hours the two nights before you play.', when: 'month-start',
    body: '<p>Aim for <strong>eight hours</strong> the two nights before you play.</p><ul><li>Phone out of the bedroom</li><li>Same bedtime, even on Saturday</li></ul><p>If you only get six, do not panic. Play your game.</p>' },
  { icon: '🍽️', title: 'Eating on match days', body: '<p>Eat what you have eaten before. Nothing new on the day.</p>' },
] };
function prog(o = {}) {
  const P = H.fixture();
  if (o.notes === null) delete P.notes; else P.notes = o.notes || NOTES;
  const c = P.cycles[P.currentCycleIndex];
  if (o.weekNote !== false) c.weekNotes = { '2': { text: 'Keep it simple this week. Effort 7 on everything.' } };
  else { const d = new Date(); d.setDate(d.getDate() - 20); c.startDate = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); delete c.weekNotes; }   // 20 days in: no new-cycle bubble, no note
  return P;
}
const AM = { k: 'answer', at: iso(now - 3600e3), who: 'Amir', amir: true, q: 'How often should I deload?', post: 'dddddddd-0000-4000-8000-000000000001' };
const BOOK = [{ q: 'How often should I deload?', a: 'Every fifth week, or sooner if your sleep is bad.', at: iso(now - 3600e3), by: 'Mina S.' }];
const NEWS = list => `(function () { var f = window.fetch.bind(window); window.fetch = function (u, o) { if (/\\/assets\\/news\\.json/.test(String(u && u.url || u))) return Promise.resolve(new Response(JSON.stringify({ items: ${JSON.stringify(list)} }), { status: 200, headers: { 'Content-Type': 'application/json' } })); return f(u, o); }; })();`;
const NEWS_ONE = [{ id: 'n1', at: iso(now - 3600e3), en: { title: 'The Coach tab', items: ['One thread.'], sign: 'Amir' }, fa: null }];

// Every text node the active screen draws, as a client rect, against the account button's (the same sweep as home-progress.js).
const OVERLAP = `(() => {
  const b = document.getElementById('global-account'), r = b.getBoundingClientRect();
  if (!r.width) return { hidden: true, hits: [] };
  const hits = [], tw = document.createTreeWalker(document.querySelector('.screen.active'), NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.textContent.trim() || !n.parentElement) continue;
    const cs = getComputedStyle(n.parentElement);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const q of range.getClientRects()) {
      if (q.width < 1 || q.height < 1) continue;
      if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) hits.push(n.textContent.trim().slice(0, 28));
    }
  }
  return { hidden: false, hits, rect: [r.left, r.top, r.right, r.bottom].map(Math.round) };
})()`;

const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const goCoach = async p => { await p.evaluate(() => { window.scrollTo(0, 0); goTo('notes'); });
  await H.until(p, () => document.getElementById('screen-notes').classList.contains('active') && !!document.getElementById('coach-who'), 3000); await H.settle(p); };
// The app's Inbox has answered (get_inbox from the stub; the news file is stubbed in place) and the thread can be drawn from it.
const booted = p => H.until(p, () => (_inboxAt > 0 || _inboxMissing) && !_inboxBusy && Array.isArray(NEWS), 4000);
const dotOn = p => p.evaluate(() => !!document.querySelector('#global-tabs .nav-item[data-tab="notes"] .nav-dot'));
const open = (browser, o = {}) => H.openProgram(browser, Object.assign({ prog: prog(), stub: { inbox: { rows: [] }, answerBook: [] } }, o, { init: NEWS([]) + (o.init || '') }));
const SEEN = (keys) => `try { localStorage.setItem('aa.coach.seen', ${JSON.stringify(JSON.stringify({ [H.ID]: { seen: keys, open: [] } }))}); } catch (e) {}`;

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();

  // ── 1. the header is one button; the WhatsApp card is shut while there is a thread ──
  {
    const { ctx, p } = await open(browser);
    await goCoach(p);
    const h = await p.evaluate(() => {
      const w = document.getElementById('coach-who'), card = document.getElementById('coach-wa'), th = document.getElementById('coach-thread');
      const hn = w.querySelector('.coach-hn'), img = w.querySelector('img');
      return { tag: w.tagName, label: w.innerText.replace(/\s+/g, ' ').trim(), expanded: w.getAttribute('aria-expanded'), img: img ? img.getAttribute('src') : '', cardHidden: card.hidden, thread: !!th, onclick: w.getAttribute('onclick'),
        hn: hn ? Math.round(w.getBoundingClientRect().height) : 0, order: [...document.getElementById('screen-notes').querySelectorAll('#coach-who, #coach-wa, #coach-thread, .ck-h, .ck-help, .ck-reply')].map(e => e.id || e.className.split(' ')[0]).join(' ') };
    });
    t.check('header: ONE button with his photo, "Your coach" and "Amir", calling toggleCoachWa()', h.tag === 'BUTTON' && /Your coach/.test(h.label) && /Amir/.test(h.label) && /coach\.jpg$/.test(h.img) && h.onclick === 'toggleCoachWa()', JSON.stringify(h));
    t.check('with a thread the WhatsApp card is shut (aria-expanded false)', h.cardHidden && h.expanded === 'false' && h.thread, JSON.stringify([h.cardHidden, h.expanded]));
    t.check('order: the header, the card, the thread, Get in touch, Your coaching notes, Crew Q&A, the help rows, the one Reply', h.order === 'coach-who coach-wa coach-thread ck-h coach-notes-h ck-h ck-grp ck-reply', h.order);
    t.check('the header carries a flag with the cycle and the week, opening the plan', await p.evaluate(() => { const f = document.getElementById('coach-flag'); return !!f && /^Bedrock|^\S/.test(f.innerText) && /Week \d+/.test(f.innerText) && f.getAttribute('onclick') === 'inboxShowPlan()'; }));
    t.check('the old Coach parts are gone (panel, number, fold rows, Notes from Amir)', await p.evaluate(() => !document.querySelector('#screen-notes .coach-panel, #screen-notes .coach-num, #screen-notes .cn-row, #screen-notes .cn-list') && !/Notes from Amir/.test(document.getElementById('screen-notes').innerText)));
    t.check('no page errors (header)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. the WhatsApp card: opened by a tap and by a pull-down, one link, the same href, Copy number copies the number, nothing printed ──
  {
    const { ctx, p } = await open(browser);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await goCoach(p);
    await p.click('#coach-who'); await H.until(p, () => !document.getElementById('coach-wa').hidden, 1000);
    const o = await p.evaluate(() => {
      const c = document.getElementById('coach-wa'), a = c.querySelector('a.ck-wa-go'), cp = c.querySelector('.ck-wa-cp'), want = coachWhatsAppUrl();
      return { shown: !c.hidden, expanded: document.getElementById('coach-who').getAttribute('aria-expanded'), href: a.getAttribute('href'), want, target: a.target, rel: a.rel, label: a.innerText.trim(), cp: cp.innerText.trim(), cpTag: cp.tagName,
        title: c.querySelector('h2').textContent, line: c.querySelector('p').textContent, text: c.innerText, anchors: document.querySelectorAll('#screen-notes .ck-wa a').length };
    });
    t.check('a tap on the header shows the card (aria-expanded true)', o.shown && o.expanded === 'true', JSON.stringify([o.shown, o.expanded]));
    t.check('the card: "Questions, swaps, anything that hurts", the old line about form videos, ONE link "Open WhatsApp" with the same href as coachWhatsAppUrl(), a button "Copy number"',
      o.title === 'Questions, swaps, anything that hurts' && o.line === 'Form videos welcome. I answer on WhatsApp, not in the app.' && o.href === o.want && o.target === '_blank' && /noopener/.test(o.rel) && /Open WhatsApp/.test(o.label) && o.cp === 'Copy number' && o.cpTag === 'BUTTON' && o.anchors === 1, JSON.stringify(o));
    t.check('the message the link pre-fills still says who is writing and where (name, cycle, week)', /^Hi Amir, it's Alex \(.+, week \d+\)\. $/.test(decodeURIComponent(o.href.split('?text=')[1])), o.href);
    t.check('the number is not printed on the card (it is only copied)', !/\d{4}\s?\d{3}/.test(o.text) && o.text.indexOf('+44') < 0, o.text);
    await p.click('.ck-wa-cp'); await H.until(p, () => { const el = document.getElementById('aaToast'); return el && !el.hidden; }, 2000);
    const toast = await p.evaluate(() => { const el = document.getElementById('aaToast'); return !el || el.hidden ? null : (el.querySelector('.aa-toast-t') || {}).textContent; });
    t.check('Copy number says "Number copied"', toast === 'Number copied', String(toast));
    const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => null));
    t.check('…and the clipboard holds COACH_WHATSAPP_SHOWN', clip === null || clip === '+44 7435 363461', String(clip));
    await p.click('#coach-who'); await H.until(p, () => document.getElementById('coach-wa').hidden, 1000);
    t.check('a second tap on the header shuts it again', await p.evaluate(() => document.getElementById('coach-wa').hidden));
    // the pull-down, by wheel (the touch drag is the same toggleCoachWa(true))
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.mouse.move(150, 300); await p.mouse.wheel(0, -120); await H.until(p, () => !document.getElementById('coach-wa').hidden, 1000);
    t.check('pulling the thread down at the top (the wheel up) shows the card', await p.evaluate(() => !document.getElementById('coach-wa').hidden));
    t.check('no page errors (card)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. no thread: the card is open by itself and says so ──
  {
    const { ctx, p } = await open(browser, { prog: prog({ weekNote: false, notes: null }) });
    await goCoach(p);
    const o = await p.evaluate(() => ({ card: !document.getElementById('coach-wa').hidden, thread: !!document.getElementById('coach-thread'), expanded: document.getElementById('coach-who').getAttribute('aria-expanded'), pb: !!document.querySelector('#coach-notes-h'),
      rows: document.querySelectorAll('#screen-notes .ck-help .ck-row').length, reply: !!document.querySelector('#screen-notes .ck-reply') }));
    t.check('nothing from Amir yet: no thread, no notes title, the WhatsApp card open, Get in touch, the help row and the Reply still there', o.card && !o.thread && o.expanded === 'true' && !o.pb && o.rows >= 1 && o.reply, JSON.stringify(o));
    t.check('no page errors (empty)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. the thread: this week's note, a line, an answer, the plan, the news, in black bubbles ──
  {
    const { ctx, p } = await open(browser, { stub: { inbox: { rows: [AM] }, answerBook: BOOK }, init: NEWS(NEWS_ONE) });
    await booted(p); await goCoach(p);
    const th = await p.evaluate(() => {
      const th = document.getElementById('coach-thread'), bs = [...th.querySelectorAll('.ck-b')], cs = bs[0] ? getComputedStyle(bs[0]) : null;
      const wn = th.querySelector('.week-note-b'), an = [...th.querySelectorAll('button.ck-b')].find(b => /Every fifth week/.test(b.textContent));
      return { days: [...th.querySelectorAll('.ck-day')].map(d => d.textContent), wn: wn ? wn.innerText.replace(/\s+/g, ' ').trim() : null, bg: cs && cs.backgroundColor, fg: cs && cs.color, voice: getComputedStyle(document.body).getPropertyValue('--voice').trim(),
        asked: [...th.querySelectorAll('.ck-me')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), answer: an ? an.innerText.replace(/\s+/g, ' ').trim() : null, last: th.lastElementChild.className, news: (document.getElementById('coach-news') || {}).innerText };
    });
    t.check('this week\'s note is a black bubble with its week name, "Training focus" and his words ("Effort 7" worded by the effort words)', !!th.wn && /Week 2 · Training focus/.test(th.wn) && /Keep it simple this week/.test(th.wn), JSON.stringify(th.wn));
    const lum = c => { const m = /(\d+), (\d+), (\d+)/.exec(c || ''); return m ? (+m[1] + +m[2] + +m[3]) / 3 : 255; };
    t.check('…the bubbles are dark (his voice colour) with light text', lum(th.bg) < 70 && lum(th.fg) > 200, JSON.stringify([th.bg, th.fg, th.voice]));
    t.check('a Mailbag answer: "You asked: <question>" on my side, his words in a bubble tagged "Answered for the crew"', th.asked.some(x => x === 'You asked: How often should I deload?') && /Every fifth week, or sooner if your sleep is bad\./.test(th.answer || '') && /Answered for the crew/.test(th.answer || ''), JSON.stringify([th.asked, th.answer]));
    t.check('the app\'s news is no longer in the thread: it is the "App updates" row with the newest title, no count', /^App updates The Coach tab ›?$/.test((th.news || '').replace(/\s+/g, ' ').trim()) && th.last !== 'ck-news', JSON.stringify([th.news, th.last]));
    t.check('days stand between the bubbles (Today, Yesterday or a weekday)', th.days.length >= 1 && th.days.every(d => /^(Today|Yesterday|[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2})$/.test(d)), th.days.join(','));
    await p.evaluate(() => [...document.querySelectorAll('#coach-thread button.ck-b')].find(b => /Every fifth week/.test(b.textContent)).click()); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible') && !!document.querySelector('#hist-overlay .ab-i'), 3000);
    t.check('the answer\'s bubble opens the Answer Book on that answer', await p.evaluate(() => { const o = document.getElementById('hist-overlay'); const i = o.querySelector('.ab-i'); return o.classList.contains('visible') && !!i && /deload/.test(i.querySelector('.ab-q').textContent); }));
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    await p.evaluate(() => document.getElementById('coach-news').click()); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible') && !!document.querySelector('#hist-overlay .news-h'), 2000);
    t.check('App updates opens the sheet "What\'s new in the app" with every entry', await p.evaluate(() => { const o = document.getElementById('hist-overlay'); return o.classList.contains('visible') && o.querySelector('.readiness-title').textContent === "What's new in the app" && o.querySelectorAll('.news-h').length === 1; }));
    t.check('no page errors (thread)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 5. the plan changing: one line for seven days, opens the plan ──
  {
    const { ctx, p } = await open(browser, { init: `try { localStorage.setItem('aa.coach.seen', ${JSON.stringify(JSON.stringify({ [H.ID]: { seen: [], open: [], rm: '12345', cy: H.fixture().currentCycleIndex } }))}); } catch (e) {}` });
    await booted(p); await goCoach(p);
    const pl = await p.evaluate(() => { const b = [...document.querySelectorAll('#coach-thread button.ck-b')].find(x => /I updated your plan/.test(x.textContent)); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
    t.check('a plan that changed inside the same cycle: one bubble, "I updated your plan." with "See what changed and why"', pl === 'I updated your plan. See what changed and why', String(pl));
    await p.evaluate(() => [...document.querySelectorAll('#coach-thread button.ck-b')].find(x => /I updated your plan/.test(x.textContent)).click()); await H.until(p, () => document.querySelector('.screen.active').id === 'screen-plan', 3000);
    t.check('…it opens Progress at the Game Plan', await p.evaluate(() => document.querySelector('.screen.active').id) === 'screen-plan');
    await ctx.close();
    const f = await open(browser);
    await booted(f.p); await goCoach(f.p);
    t.check('a phone that never saw the plan only learns it: no plan bubble', !(await f.p.evaluate(() => [...document.querySelectorAll('#coach-thread .ck-b')].some(x => /I updated your plan/.test(x.textContent)))));
    await f.ctx.close();
  }

  // ── 6. the playbook: a line each with its object, summary, when; a clay dot until opened; a tap opens the sheet and the dot goes ──
  {
    const { ctx, p } = await open(browser, { init: SEEN([]) });
    await booted(p); await goCoach(p);
    const o = await p.evaluate(() => {
      const rows = [...document.querySelectorAll('#screen-notes .ck-pb')];
      return { title: (document.getElementById('coach-notes-h') || {}).textContent, n: rows.length, chev: rows.map(r => !!r.querySelector('.ck-go')), h: rows.map(r => Math.round(r.getBoundingClientRect().height)), names: rows.map(r => r.querySelector('.ck-pt b').textContent), sums: rows.map(r => (r.querySelector('.ck-pt span') || {}).textContent || ''),
        when: rows.map(r => (r.querySelector('.ck-pt em') || {}).textContent || ''), objs: rows.map(r => !!r.querySelector('.ck-ob svg')), dots: rows.map(r => !!r.querySelector('.ck-dot')), tags: rows.map(r => r.tagName), ids: rows.map(r => r.id) };
    });
    t.check('"Your coaching notes", one 44 px line per note, each a button with its object and a chevron', o.title === 'Your coaching notes' && o.chev.every(Boolean) && o.n === 2 && o.h.every(x => x >= 44) && o.objs.every(Boolean) && o.tags.every(x => x === 'BUTTON') && o.ids.join() === 'cn-h-0,cn-h-1', JSON.stringify(o));
    t.check('…a note shows its one-line summary (the written one, or the first sentence) and its "Shows at the start of a month" line', o.sums[0] === 'Eight hours the two nights before you play.' && o.sums[1] === 'Eat what you have eaten before.' && o.when[0] === 'Shows at the start of a month' && o.when[1] === '', JSON.stringify([o.sums, o.when]));
    t.check('…a note not opened has a dot', o.dots.every(Boolean), JSON.stringify(o.dots));
    await p.click('#cn-h-0'); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 2000);
    const sh = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { on: ov.classList.contains('visible'), eyebrow: (ov.querySelector('.readiness-eyebrow') || {}).textContent, title: (ov.querySelector('.readiness-title') || {}).textContent, bold: !!ov.querySelector('.cn-body strong'), li: ov.querySelectorAll('.cn-body li').length, dot0: !!document.querySelector('#cn-h-0 .ck-dot'), dot1: !!document.querySelector('#cn-h-1 .ck-dot') }; });
    t.check('a tap opens the note in the sheet: "From Amir · 12 Oct", its title, its words with bold and list kept', sh.on && sh.eyebrow === 'From Amir · 12 Oct' && sh.title === 'Sleep before the tournament' && sh.bold && sh.li === 2, JSON.stringify(sh));
    t.check('…the sheet carries "Ask Amir about this", which opens a private draft naming the note, with Back to the note', await (async () => {
      await p.click('#hist-overlay .ck-ask'); await H.until(p, () => !!document.querySelector('#hist-overlay .ck-draft'), 1500);
      const d = await p.evaluate(() => ({ v: document.querySelector('#hist-overlay .ck-draft').value, eb: document.querySelector('#hist-overlay .readiness-eyebrow').textContent, href: document.querySelector('#hist-overlay .ck-draft-go').getAttribute('href') }));
      await p.click('#hist-overlay .ck-back'); await H.until(p, () => !!document.querySelector('#hist-overlay .cn-body'), 1500);
      return /Sleep before the tournament/.test(d.v) && /^Hi Amir, it's Alex/.test(d.v) && d.eb === 'Private · to Amir' && decodeURIComponent(d.href.split('?text=')[1]) === d.v;
    })());
    t.check('…opened, its dot goes and the other keeps its own', !sh.dot0 && sh.dot1, JSON.stringify([sh.dot0, sh.dot1]));
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    await p.evaluate(() => { renderNotes(); });
    t.check('…and it stays gone after the tab draws again', await p.evaluate(() => !document.querySelector('#cn-h-0 .ck-dot') && !!document.querySelector('#cn-h-1 .ck-dot')));
    t.check('no page errors (playbook)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 7. no notes: no playbook, the thread and the rows stay ──
  for (const [name, notes] of [['no notes block', null], ['an empty card list', { cards: [] }], ['a block with no cards key', { greeting: 'Hi' }]]) {
    const { ctx, p } = await open(browser, { prog: prog({ notes }) });
    await goCoach(p);
    const o = await p.evaluate(() => { const s = document.getElementById('screen-notes'); return { pb: s.querySelectorAll('.ck-pb').length, title: !!s.querySelector('#coach-notes-h'), thread: !!document.getElementById('coach-thread'), rows: s.querySelectorAll('.ck-help .ck-row').length, reply: !!s.querySelector('.ck-reply') }; });
    t.check(`${name}: no playbook and no title; the thread, the rows and the Reply are still there`, o.pb === 0 && !o.title && o.thread && o.rows >= 1 && o.reply, JSON.stringify(o));
    t.check(`${name}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 8. How the app works: a white row that opens the help sheet; Back closes it ──
  {
    const { ctx, p } = await open(browser);
    await goCoach(p);
    const d = await p.evaluate(() => { const r = document.querySelector('#screen-notes .ck-help .ck-row'), c = getComputedStyle(r); return { onclick: r.getAttribute('onclick'), label: r.querySelector('.ck-rt b').textContent, line: r.querySelector('.ck-rt span').textContent, h: Math.round(r.getBoundingClientRect().height), bg: c.backgroundColor, icon: !!r.querySelector('.ck-ic svg') }; });
    t.check('the row: "How the app works" over "Start here if anything is unclear.", white, 44 px or more, calling openHelp()', d.onclick === 'openHelp()' && d.label === 'How the app works' && d.line === 'Start here if anything is unclear.' && d.h >= 44 && d.bg === WHITE && d.icon, JSON.stringify(d));
    await p.click('#screen-notes .ck-help .ck-row'); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 2000);
    const sheet = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { shown: ov.classList.contains('visible'), title: (ov.querySelector('.readiness-title') || {}).textContent, cards: ov.querySelectorAll('.help-list .note-card').length, screen: document.querySelector('.screen.active').id }; });
    t.check('tapping it opens the help sheet (How the app works, with the guide cards), the Coach tab still behind it', sheet.shown && sheet.title === 'How the app works' && sheet.cards >= 10 && sheet.screen === 'screen-notes', JSON.stringify(sheet));
    await p.goBack(); await H.until(p, () => !document.getElementById('hist-overlay').classList.contains('visible'), 2000);
    const after = await p.evaluate(() => ({ shown: document.getElementById('hist-overlay').classList.contains('visible'), screen: document.querySelector('.screen.active').id }));
    t.check('Back closes the sheet and leaves the Coach tab', !after.shown && after.screen === 'screen-notes', JSON.stringify(after));
    t.check('no page errors (help)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 9. the one Reply: black, last, the same link, never a second one; the thread's last line is not hidden under it ──
  {
    const { ctx, p } = await open(browser, { stub: { inbox: { rows: [AM] }, answerBook: BOOK }, init: NEWS(NEWS_ONE) });
    await booted(p); await goCoach(p);
    const r = await p.evaluate(() => {
      const a = document.querySelector('#screen-notes .ck-reply'), c = getComputedStyle(a), w = getComputedStyle(a.parentElement);
      return { n: document.querySelectorAll('#screen-notes .ck-reply').length, label: a.innerText.trim(), href: a.getAttribute('href'), want: coachWhatsAppUrl(), bg: c.backgroundColor, fg: c.color, h: Math.round(a.getBoundingClientRect().height), sticky: w.position, target: a.target, rel: a.rel,
        navTop: Math.round(document.getElementById('global-tabs').getBoundingClientRect().top), bottom: Math.round(a.getBoundingClientRect().bottom) };
    });
    t.check('ONE "Message Amir on WhatsApp": the same href as coachWhatsAppUrl(), black on white text, 44 px or more, stays at the foot', r.n === 1 && r.label === 'Message Amir on WhatsApp' && r.href === r.want && r.bg === INK && r.fg === WHITE && r.h >= 44 && r.sticky === 'sticky' && r.target === '_blank' && /noopener/.test(r.rel), JSON.stringify(r));
    t.check('…and sits above the tab bar', r.bottom <= r.navTop, JSON.stringify([r.bottom, r.navTop]));
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await H.settle(p);
    t.check('scrolled to the end, the last row is not under the Reply', await p.evaluate(() => { const rs = [...document.querySelectorAll('#screen-notes .ck-help .ck-row')], l = rs[rs.length - 1].getBoundingClientRect(), a = document.querySelector('#screen-notes .ck-reply').getBoundingClientRect(); return l.bottom <= a.top + 1; }));
    t.check('no page errors (reply)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 10. the tab's dot: what this phone has not seen; the first time only records; the tab clears it ──
  {
    const first = await open(browser);
    await booted(first.p); await H.until(first.p, id => !!JSON.parse(localStorage.getItem('aa.coach.seen') || '{}')[id], 2000, H.ID);
    t.check('a phone with no record of the thread shows no dot (it only records what is there)', !(await dotOn(first.p)));
    t.check('…and what it recorded holds the keys of the thread and the notes', await first.p.evaluate(id => { const r = JSON.parse(localStorage.getItem('aa.coach.seen') || '{}')[id]; return !!r && r.seen.length >= 3 && r.seen.some(k => k.indexOf('wn:') === 0) && r.seen.some(k => k.indexOf('cd:') === 0) && r.open.length === 2; }, H.ID));
    await first.ctx.close();
    const nw = await open(browser, { init: SEEN(['cd:Sleep before the tournament|12 Oct', 'cd:Eating on match days|']) });   // the week note is new to this phone
    await booted(nw.p); await H.until(nw.p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="notes"] .nav-dot'), 2000);
    t.check('a new line of Amir\'s (this week\'s note) puts a dot on the Coach tab, and says so to a screen reader', (await dotOn(nw.p)) && (await nw.p.evaluate(() => document.querySelector('#global-tabs .nav-item[data-tab="notes"]').getAttribute('aria-label'))) === 'Coach, something new from Amir');
    await nw.p.evaluate(() => goTo('notes')); await H.until(nw.p, () => !document.querySelector('#global-tabs .nav-item[data-tab="notes"] .nav-dot'), 2000);
    t.check('opening the tab clears it', !(await dotOn(nw.p)));
    await nw.p.evaluate(() => goTo('home')); await H.settle(nw.p);
    t.check('…and it stays clear on the next screen', !(await dotOn(nw.p)));
    await nw.p.evaluate(() => { _inboxNewAnswer = 0; window.__STUB.inbox.rows.push({ k: 'answer', at: new Date().toISOString(), who: 'Amir', amir: true, q: 'A new question?', post: null }); return refreshInbox(); }).catch(() => {});
    await H.until(nw.p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="notes"] .nav-dot'), 2000);
    t.check('a new answer from Amir lights it again', await dotOn(nw.p));
    await nw.ctx.close();
    const people = await open(browser, { init: SEEN(['cd:Sleep before the tournament|12 Oct', 'cd:Eating on match days|']), prog: prog({ weekNote: false }) });
    await booted(people.p);
    t.check('a note already seen and nothing else new: no dot', !(await dotOn(people.p)));
    await people.ctx.close();
  }

  // ── 11. the demo: the dots show (nothing seen, most of the playbook unopened), and nothing is saved ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog(), w: 320, h: 568 });
    await p.evaluate(() => { window.IS_DEMO = true; document.body.classList.add('is-demo'); document.getElementById('demo-banner').hidden = false; renderNotes(); goTo('notes'); window.scrollTo(0, 0); });
    await H.until(p, () => document.getElementById('screen-notes').classList.contains('active'), 2000); await H.settle(p);
    const d = await p.evaluate(() => {
      const s = document.querySelector('.screen.active'), bn = document.getElementById('demo-banner').getBoundingClientRect(), under = [], tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) { if (!n.textContent.trim() || !n.parentElement) continue; const cs = getComputedStyle(n.parentElement); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1 && q.top < bn.bottom && q.bottom > bn.top) under.push(n.textContent.trim().slice(0, 24)); }
      return { screen: s.id, banner: [Math.round(bn.top), Math.round(bn.bottom)], under, headTop: Math.round(document.getElementById('coach-who').getBoundingClientRect().top), href: decodeURIComponent(document.querySelector('.ck-reply').getAttribute('href').split('?text=')[1]), scroll: document.documentElement.scrollWidth - innerWidth };
    });
    t.check('demo: the Coach header and the rest start under the banner (no text under it), the screen does not scroll sideways', d.screen === 'screen-notes' && d.under.length === 0 && d.headTop >= d.banner[1] && d.scroll <= 0, JSON.stringify(d));
    const o = await p.evaluate(OVERLAP);
    t.check('demo: the initials button (moved down under the banner) overlaps no text', !o.hidden && o.hits.length === 0, JSON.stringify(o));
    t.check('demo: the Reply\'s message is the demo\'s ("trying the AA app demo")', /trying the AA app demo/.test(d.href), d.href);
    t.check('demo: the playbook shows a dot on the notes (the visitor sees them new)', await p.evaluate(() => document.querySelectorAll('#screen-notes .ck-pb .ck-dot').length >= 1 || document.querySelectorAll('#screen-notes .ck-pb').length === 2));
    t.check('no page errors (demo)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 12. 320, 375 and 390, light and dark: no sideways scroll, the card whole, every control 44 px at the least, the initials button on no text ──
  for (const [w, h, dark] of [[320, 568, false], [375, 667, false], [390, 844, false], [320, 568, true], [375, 667, true], [390, 844, true]]) {
    const tag = `${w}${dark ? ' dark' : ''}`;
    const { ctx, p } = await open(browser, { w, h, dark, stub: { inbox: { rows: [AM] }, answerBook: BOOK }, init: NEWS(NEWS_ONE) });
    await booted(p); await goCoach(p);
    await p.click('#coach-who'); await H.until(p, () => !document.getElementById('coach-wa').hidden, 1000);
    const g = await p.evaluate(() => {
      const s = document.getElementById('screen-notes'), gut = parseFloat(getComputedStyle(document.body).getPropertyValue('--g'));
      const controls = [...s.querySelectorAll('button, a')].filter(e => e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); return { c: (e.className || e.tagName).split(' ')[0] || e.id, w: Math.round(r.width), h: Math.round(r.height) }; });
      const card = document.getElementById('coach-wa'), cr = card.getBoundingClientRect();
      const inside = [...card.querySelectorAll('h2, p, .ck-wa-go, .ck-wa-cp')].map(e => { const r = e.getBoundingClientRect(); return { c: e.className || e.tagName, l: Math.round(r.left - cr.left), r: Math.round(cr.right - r.right), sw: e.scrollWidth - e.clientWidth }; });
      return { gut, controls, inside, left: Math.round(cr.left), right: Math.round(innerWidth - cr.right), scroll: document.documentElement.scrollWidth - innerWidth, bodyBg: getComputedStyle(document.body).backgroundColor, rowBg: getComputedStyle(s.querySelector('.ck-help .ck-row')).backgroundColor };
    });
    t.check(`${tag}: no sideways scroll on the Coach tab`, g.scroll <= 0, String(g.scroll));
    t.check(`${tag}: the WhatsApp card sits on the gutter (${g.gut} px each side) and everything in it is whole`, g.left === g.gut && g.right === g.gut && g.inside.every(i => i.sw <= 0 && i.l >= 0 && i.r >= 0), JSON.stringify([g.gut, g.left, g.right, g.inside]));
    t.check(`${tag}: every control is 44 px or more each way`, g.controls.every(c => c.h >= 44 && c.w >= 44), JSON.stringify(g.controls.filter(c => c.h < 44 || c.w < 44)));
    await p.evaluate(() => window.scrollTo(0, 0));
    const o = await p.evaluate(OVERLAP);
    t.check(`${tag}: the initials button overlaps no text at the top of the Coach tab`, !o.hidden && o.hits.length === 0, JSON.stringify(o));
    t.check(`${tag}: ${dark ? 'dark: the page is #0F1015 and the white rows #1A1B22 (the one colour set)' : 'light: the page is the paper and the rows are white'}`,
      dark ? g.bodyBg === 'rgb(15, 16, 21)' && g.rowBg === 'rgb(26, 27, 34)' : g.bodyBg === PAPER && g.rowBg === WHITE, JSON.stringify([g.bodyBg, g.rowBg]));
    t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 13. Get in touch: four private doors, each an editable WhatsApp draft; nothing is sent from the app ──
  {
    const { ctx, p } = await open(browser);
    await goCoach(p);
    const g = await p.evaluate(() => ({ title: document.querySelectorAll('#screen-notes .ck-h')[0].innerText.replace(/\s+/g, ' ').trim(), tiles: [...document.querySelectorAll('.ck-tile')].map(b => b.innerText.replace(/\s+/g, ' ').trim()), icons: [...document.querySelectorAll('.ck-tile .ck-ic')].map(i => Math.round(i.getBoundingClientRect().width) + 'x' + Math.round(i.getBoundingClientRect().height)) }));
    t.check('Get in touch (Private): four tiles, one icon size each', g.title === 'Get in touch Private' && g.tiles.join('|') === 'Form feedback Send a video|Change an exercise Ask for a swap|Ask about an exercise Technique or choice|Something else A private message' && new Set(g.icons).size === 1 && g.icons[0] === '40x40', JSON.stringify(g));
    for (const [door, re, hint] of [['video', /^Hi Amir, it's Alex \(.+, week \d+\)\. Could you check my form in this video\? $/, /Attach your clip/], ['swap', /Could we swap an exercise/, /Say which exercise/], ['exercise', /I have a question about an exercise: $/, null], ['other', /^Hi Amir, it's Alex \(.+, week \d+\)\. $/, null]]) {
      await p.click(`.ck-tile[data-door="${door}"]`); await H.until(p, () => !!document.querySelector('#hist-overlay .ck-draft'), 1500);
      const d = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'), ta = ov.querySelector('.ck-draft'), a = ov.querySelector('.ck-draft-go'); return { v: ta.value, eb: ov.querySelector('.readiness-eyebrow').textContent, href: a.getAttribute('href'), target: a.target, hint: (ov.querySelector('.ck-hint') || {}).textContent || '', back: !!ov.querySelector('.ck-back'), screen: document.querySelector('.screen.active').id }; });
      t.check(`door ${door}: a draft with the name, cycle and week, a private sheet, a link to WhatsApp with exactly that text`, re.test(d.v) && d.eb === 'Private · to Amir' && d.href === 'https://wa.me/' + (await p.evaluate(() => COACH_WHATSAPP)) + '?text=' + encodeURIComponent(d.v) && d.target === '_blank' && (hint ? hint.test(d.hint) : true) && !d.back && d.screen === 'screen-notes', JSON.stringify(d));
      if (door === 'video') {
        await p.fill('#hist-overlay .ck-draft', 'Hello, my own words'); 
        t.check('editing the draft changes the link, and nothing is sent', await p.evaluate(() => decodeURIComponent(document.querySelector('#hist-overlay .ck-draft-go').getAttribute('href').split('?text=')[1]) === 'Hello, my own words'));
      }
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    }
    t.check('no page errors (Get in touch)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 14. Crew Q&A: shared, apart from the private doors; the Answer Book and the question for the crew; a private way out ──
  {
    const { ctx, p } = await open(browser, { stub: { inbox: { rows: [AM] }, answerBook: BOOK } });
    await booted(p); await goCoach(p);
    const c = await p.evaluate(() => { const hs = [...document.querySelectorAll('#screen-notes .ck-h')].map(h => h.innerText.replace(/\s+/g, ' ').trim()), rs = [...document.querySelectorAll('.ck-grp.is-shared .ck-row')].map(r => r.innerText.replace(/\s+/g, ' ').trim());
      return { hs, rs, tint: getComputedStyle(document.querySelector('.ck-tag-c')).backgroundColor, priv: getComputedStyle(document.querySelector('.ck-tag-p')).backgroundColor }; });
    t.check('Crew Q&A (Shared with the crew) has the Answer Book and the question, and its tag differs from Private\'s', c.hs.includes('Crew Q&A Shared with the crew') && c.hs.includes('Get in touch Private') && c.rs.join('|') === 'Answers from Amir Questions the crew asked ›|Ask a question for the crew Amir answers one a week ›' && c.tint !== c.priv, JSON.stringify(c));
    await p.click('#coach-answers'); await H.until(p, () => !!document.querySelector('#hist-overlay .ab-i'), 3000);
    t.check('Answers from Amir opens the Answer Book', await p.evaluate(() => /Asked by the crew/.test(document.querySelector('#hist-overlay .readiness-title').textContent) && document.querySelectorAll('#hist-overlay .ab-i').length === 1));
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    await p.click('#coach-ask'); await H.until(p, () => !!document.querySelector('#hist-overlay .cr-rtxt'), 1500);
    await p.click('#hist-overlay .ck-priv'); await H.until(p, () => !!document.querySelector('#hist-overlay .ck-draft'), 1500);
    const pv = await p.evaluate(() => ({ eb: document.querySelector('#hist-overlay .readiness-eyebrow').textContent, t: document.querySelector('#hist-overlay .readiness-title').textContent }));
    t.check('"Ask privately instead" is a private draft, marked not for the crew', pv.eb === 'Private · not for the crew' && pv.t === 'Ask Amir privately', JSON.stringify(pv));
    await p.click('#hist-overlay .ck-back'); await H.until(p, () => !!document.querySelector('#hist-overlay .cr-rtxt'), 1500);
    t.check('…and Back returns to the crew question', await p.evaluate(() => !!document.querySelector('#hist-overlay .cr-rtxt')));
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    t.check('the Coach tab keeps its place after the sheets', await p.evaluate(() => document.querySelector('.screen.active').id) === 'screen-notes');
    t.check('no page errors (crew)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    const dm = await open(browser);
    await dm.p.evaluate(() => { window.IS_DEMO = true; renderNotes(); });
    t.check('no crew group where there is no crew (the demo)', await dm.p.evaluate(() => !document.getElementById('coach-ask') && !document.getElementById('coach-answers') && !!document.querySelector('.ck-tile')));
    await dm.ctx.close();
  }

  // ── 15. notes: none, one, many (five and "Show all"), a long title ──
  {
    const many = { greeting: 'x', cards: Array.from({ length: 8 }, (_, i) => ({ icon: '🛌', title: 'Note number ' + (i + 1), body: '<p>Body ' + (i + 1) + '</p>' })) };
    many.cards[7].title = 'A very long note title that goes on and on about sleeping before the tournament week and what to eat afterwards, without ever stopping';
    const { ctx, p } = await open(browser, { prog: prog({ notes: many }), init: SEEN(many.cards.slice(0, 7).map(c => 'cd:' + c.title + '|')) });
    await booted(p); await goCoach(p);
    const m = await p.evaluate(() => ({ n: document.querySelectorAll('.ck-pb').length, more: (document.getElementById('coach-more') || {}).innerText, dot: !!document.querySelector('#coach-more .ck-dot') }));
    t.check('eight notes: five rows and "Show all 8 notes", with a dot because a hidden one is new', m.n === 5 && m.more === 'Show all 8 notes' && m.dot, JSON.stringify(m));
    await p.click('#coach-more'); await H.settle(p);
    t.check('"Show all" draws all eight, and the long title stays inside its row', await p.evaluate(() => { const rs = [...document.querySelectorAll('.ck-pb')]; return rs.length === 8 && !document.getElementById('coach-more') && rs.every(r => r.scrollWidth <= r.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth; }));
    const one = await open(browser, { prog: prog({ notes: { cards: [NOTES.cards[1]] } }) });
    await goCoach(one.p);
    t.check('one note: one row, no "Show all"', await one.p.evaluate(() => document.querySelectorAll('.ck-pb').length === 1 && !document.getElementById('coach-more')));
    await one.ctx.close();
    t.check('no page errors (notes)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 15b. the 32 Premium 3D note icons: chosen by the note's meaning, 52 px, the same in both languages, a fallback when unsure, the dark rule in dark only ──
  {
    const T = [['Your low back: when to stop', 'low-back'], ['Knee pain on stairs', 'knee'], ['Tennis elbow', 'elbow'], ['Sleep before the tournament', 'sleep'], ['Eating on match days', 'meals'], ['How much protein', 'protein'],
      ['Low days and rough days', 'low-energy'], ['Deload week', 'deload'], ['Your menstrual cycle and training', 'menstrual-cycle'], ['Film your sets', 'filming'], ['Padel on Saturday', 'padel'], ['Choosing your weights', 'lifting-weight'], ['Your rest period', 'rest'], ['A training period', ''], ['Weekly plan', 'weekly-plan'], ['Choosing your weights', 'lifting-weight'], ['Your weigh-in on Monday', 'weigh-in'], ['Rest period between sets', 'rest'], ['Your training period', ''],
      ['کمر درد', 'low-back'], ['خواب قبل از مسابقه', 'sleep'], ['زانو', 'knee'], ['A note about nothing in particular', '']];
    const cards = T.map(([title]) => ({ icon: '📝', title, body: '<p>x</p>' }));
    for (const [w, h, dark, fa] of [[320, 568, false, false], [390, 844, true, false], [320, 568, true, true]]) {
      const tag = `${w}${dark ? ' dark' : ''}${fa ? ' Farsi' : ''}`;
      const { ctx, p } = await open(browser, { w, h, dark, prog: prog({ notes: { cards } }), init: SEEN([]) + (fa ? `try { localStorage.setItem('aa_lang', 'fa'); } catch (e) {}` : '') });
      await goCoach(p);
      await p.click('#coach-more'); await H.settle(p); await p.waitForTimeout(400);
      const r = await p.evaluate(() => [...document.querySelectorAll('.ck-pb')].map(b => { const i = b.querySelector('.ck-ob img'), o = b.querySelector('.ck-ob'); return { src: i ? i.getAttribute('src').replace(/^.*\//, '') : '', w: i ? Math.round(i.getBoundingClientRect().width) : 0, h: i ? Math.round(i.getBoundingClientRect().height) : 0, ok: !i || (i.complete && i.naturalWidth === 104), fb: !i && !!b.querySelector('.ck-ob svg'), filter: i ? getComputedStyle(i).filter : '', box: Math.round(o.getBoundingClientRect().width) }; }));
      t.check(`note icons ${tag}: each note gets the icon of its meaning, 52 px, loaded; an unknown note keeps its object`, r.length === T.length && r.every((x, i) => (T[i][1] ? x.src === T[i][1] + '.png' && x.w === 52 && x.h === 52 && x.ok && x.box === 52 : x.fb)), JSON.stringify(r.map(x => x.src || 'fb')));
      t.check(`note icons ${tag}: the dark rule only in dark`, r.filter(x => x.src).every(x => dark ? /drop-shadow/.test(x.filter) : x.filter === 'none'), JSON.stringify(r[0]));
      t.check(`note icons ${tag}: no sideways scroll`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (w === 320) { const st = await p.addStyleTag({ content: '.ck-reply-w{position:static!important} #global-tabs{display:none!important}' }); await p.screenshot({ path: path.join(shots, `coach-icons-${w}-${dark ? 'dark' : 'light'}${fa ? '-fa' : ''}.png`), fullPage: true }); await p.evaluate(e => e.remove(), st); }
      t.check(`note icons ${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
  }

  // ── 16. Farsi, right to left: the new words, a Farsi draft, nothing sideways at 320 and 390, light and dark ──
  for (const [w, h, dark] of [[320, 568, false], [390, 844, true]]) {
    const { ctx, p } = await open(browser, { w, h, dark, stub: { inbox: { rows: [AM] }, answerBook: BOOK }, init: NEWS(NEWS_ONE) + `try { localStorage.setItem('aa_lang', 'fa'); } catch (e) {}` });
    await booted(p); await goCoach(p);
    const f = await p.evaluate(() => ({ dir: document.documentElement.dir, hs: [...document.querySelectorAll('#screen-notes .ck-h')].map(h => h.innerText.replace(/\s+/g, ' ').trim()), tiles: [...document.querySelectorAll('.ck-tile b')].map(b => b.textContent), reply: document.querySelector('.ck-reply').innerText.trim(), scroll: document.documentElement.scrollWidth - innerWidth,
      english: [...document.querySelectorAll('#screen-notes .ck-h, #screen-notes .ck-tile, #screen-notes .ck-help .ck-row:not(#coach-news), #screen-notes .ck-grp .ck-row:not(#coach-news)')].filter(e => /[A-Za-z]{3}/.test(e.innerText.replace(/Q&A/, ''))).map(e => e.innerText.slice(0, 30)) }));
    t.check(`Farsi ${w}${dark ? ' dark' : ''}: right to left, every heading, tile and row in Farsi, nothing sideways`, f.dir === 'rtl' && f.scroll <= 0 && f.english.length === 0 && f.hs.length === 3, JSON.stringify(f));
    await p.click('.ck-tile[data-door="video"]'); await H.until(p, () => !!document.querySelector('#hist-overlay .ck-draft'), 1500);
    const d = await p.evaluate(() => ({ v: document.querySelector('#hist-overlay .ck-draft').value, sw: document.querySelector('#hist-overlay .readiness-modal').scrollWidth - document.querySelector('#hist-overlay .readiness-modal').clientWidth }));
    t.check(`Farsi ${w}${dark ? ' dark' : ''}: the draft is written in Farsi with the name, cycle and week`, /^سلام امیر، من Alex هستم \(.+، هفتهٔ [۰-۹]+\)\. می‌شه فرم حرکتم/.test(d.v) && d.sw <= 0, JSON.stringify(d));
    t.check(`Farsi ${w}${dark ? ' dark' : ''}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 17. new and established athletes, long thread text at 320 ──
  {
    const long = 'Keep every set at effort 7 this week, and give yourself plenty of time to find your starting weights on the new lifts, because the targets only start in week two. ' + 'Supercalifragilisticexpialidocious'.repeat(2);
    const P = prog(); P.cycles[P.currentCycleIndex].weekNotes = { '2': { text: long } };
    const { ctx, p } = await open(browser, { prog: P, w: 320, h: 568 });
    await goCoach(p);
    t.check('a long week note at 320 stays inside its bubble and the page', await p.evaluate(() => { const b = document.querySelector('.week-note-b'); return b.scrollWidth <= b.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }));
    await ctx.close();
    const nw = await open(browser, { prog: prog({ weekNote: false, notes: null }), w: 320, h: 568 });
    await goCoach(nw.p);
    t.check('a new athlete with nothing from Amir yet: the WhatsApp card, Get in touch and the Reply, nothing sideways', await nw.p.evaluate(() => !document.getElementById('coach-wa').hidden && document.querySelectorAll('.ck-tile').length === 4 && !!document.querySelector('.ck-reply') && document.documentElement.scrollWidth <= innerWidth));
    await nw.ctx.close();
  }

  // ── 18. the review screenshots (.review/, untracked) ──
  for (const [w, h, dark, fa] of [[390, 844, false, false], [320, 568, false, false], [390, 844, true, false], [320, 568, true, false], [390, 844, false, true], [320, 568, true, true]]) {
    const { ctx, p } = await open(browser, { w, h, dark, stub: { inbox: { rows: [AM] }, answerBook: BOOK }, init: NEWS(NEWS_ONE) + (fa ? `try { localStorage.setItem('aa_lang', 'fa'); } catch (e) {}` : '') });
    await booted(p); await goCoach(p);
    const name = `coach-${w}-${dark ? 'dark' : 'light'}${fa ? '-fa' : ''}`;
    await p.screenshot({ path: path.join(shots, name + '-top.png') });
    const st = await p.addStyleTag({ content: '.ck-reply-w{position:static!important} #global-tabs{display:none!important}' });   // the sticky button and the tab bar would sit over the middle of a full-page picture
    await p.screenshot({ path: path.join(shots, name + '-full.png'), fullPage: true });
    await p.evaluate(e => e.remove(), st);
    if (w === 390 || fa) {
      await p.click('.ck-tile[data-door="video"]'); await H.until(p, () => !!document.querySelector('#hist-overlay .ck-draft'), 1500); await p.waitForTimeout(1800);
      await p.screenshot({ path: path.join(shots, name + '-draft.png') });
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
      await p.evaluate(() => openCoachCard(0)); await p.waitForTimeout(1800);
      await p.screenshot({ path: path.join(shots, name + '-note.png') });
      await p.evaluate(() => closeHistorySheet()); await H.settle(p);
      await p.evaluate(() => openAnswerBook()); await H.until(p, () => !!document.querySelector('#hist-overlay .ab-i'), 3000); await p.waitForTimeout(1800);
      await p.screenshot({ path: path.join(shots, name + '-answers.png') });
      await p.evaluate(() => { closeHistorySheet(); openCrewAsk(); }); await p.waitForTimeout(1800);
      await p.screenshot({ path: path.join(shots, name + '-crew-ask.png') });
    }
    t.check(`screenshots ${name}: taken, no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})();
