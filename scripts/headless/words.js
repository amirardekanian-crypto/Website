// Players' words, the athlete app (2026-12-08): node scripts/headless/words.js [--out <dir for screenshots>]
//
// The end-of-cycle ask: three steps (How was Cycle N? / a line for a friend / may I put it on my website?), a preview card that redraws with every
// option, one Send, the thanks page, then Your words (the account's door) with its state lines, OK or no to Amir's shorter version, and Take it back
// on a second tap. Checked in the public demo (#words; it saves in the visitor's browser, nothing reaches the server), for an athlete under 18
// (can_share false: step 1 sends, nothing is offered to the site), signed in with words_mine / words_send / words_answer / words_withdraw answered
// by a stand-in for the server (stage152 is not applied yet: the stub knows none of them), the Inbox rows and their doors, the sheet that opens by
// itself once and only when Home is quiet, and the Farsi run (no English left in the sheet).
// Made-up people only. Serve the repo first (see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');
const path = require('path');
const OUT = H.outDir();
const C = H.checker();

const dayStr = n => { const d = new Date(Date.now() + n * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// The fixture with the current cycle ending in 3 days (its last week), started 31 days ago.
function dueProg() {
  const P = H.fixture();
  const c = P.cycles[P.currentCycleIndex];
  c.startDate = dayStr(-31); c.endDate = dayStr(3);
  return P;
}
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const sheet = p => txt(p, '#hist-overlay .readiness-modal');
const open = p => p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible'));
// English text left in the sheet outside translate="no" and the textareas (the Farsi run)
const latin = p => p.evaluate(() => {
  const m = document.querySelector('#hist-overlay .readiness-modal'), out = [];
  const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (n.parentElement.closest('[translate="no"],textarea,script,style')) continue;
    const t = n.nodeValue.trim();
    if (/[A-Za-z]{2,}/.test(t) && !/^(AA|OK)$/.test(t)) out.push(t);
  }
  return out;
});
async function pause(p) { await p.waitForTimeout(250); }

(async () => {
  const browser = await H.launch();

  // ── 1. The demo ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: H.fixture(), query: '?client=demo#words', stub: { demo: H.fixture(), library: H.library() } });
    await p.waitForTimeout(1500);
    C.check('demo: #words opens the sheet and clears the hash', (await open(p)) && !(await p.evaluate(() => location.hash)), '');
    let s = await sheet(p);
    C.check('step 1: "How was Cycle 2?" with Amir asking and the cycle line', /Amir asks · 1 minute/.test(s) && /How was Cycle 2\?/.test(s) && /Load & Build · \d+ sessions/.test(s), s.slice(0, 160));
    const chips = await p.evaluate(() => [...document.querySelectorAll('#wd-root .wd-chip')].map(b => b.textContent));
    C.check('five score chips, in order', JSON.stringify(chips) === JSON.stringify(['Not for me', 'Okay', 'Good', 'Great', 'Best yet']), JSON.stringify(chips));
    C.check('Next is disabled until a score is picked', await p.evaluate(() => document.getElementById('wd-next').disabled), '');
    await p.screenshot({ path: path.join(OUT, 'words-1.png') });
    await p.click('#wd-root .wd-chip:nth-child(4)');
    const ck = await p.evaluate(() => ({ on: [...document.querySelectorAll('#wd-root .wd-chip')].map(b => b.getAttribute('aria-checked')), dis: document.getElementById('wd-next').disabled }));
    C.check('picking Great checks that chip and enables Next', ck.on.join() === 'false,false,false,true,false' && !ck.dis, JSON.stringify(ck));
    await p.fill('#wd-change', 'More leg work in week 3');
    const dr = await p.evaluate(() => JSON.parse(localStorage.getItem(wordsDraftKey(_wIdx))));
    C.check('the draft is kept as it is typed', dr && dr.score === 4 && dr.change === 'More leg work in week 3', JSON.stringify(dr));
    await p.click('#wd-next'); await pause(p);
    s = await sheet(p);
    C.check('step 2: the friend question, a hint, Back', /What would you tell a friend who plays\?/.test(s) && /Skip it if you like\./.test(s) && /‹ Back/.test(s), s.slice(0, 200));
    const lab = () => p.evaluate(() => [...document.querySelectorAll('#wd-next span')].filter(x => !x.hidden).map(x => x.textContent).join('|'));
    C.check('with no text the button reads "Skip and send"', (await lab()) === 'Skip and send', await lab());
    await p.fill('#wd-friend', 'Best coach I have had. Worth it.');
    C.check('with text it reads "Next"', (await lab()) === 'Next', await lab());
    await p.click('#wd-root .wd-prev'); await pause(p);
    C.check('Back returns to step 1 with the score and note kept', await p.evaluate(() => document.querySelector('#wd-root .wd-chip[aria-checked="true"]').textContent === 'Great' && document.getElementById('wd-change').value === 'More leg work in week 3'), '');
    await p.click('#wd-next'); await pause(p);
    C.check('the friend text is kept too', await p.evaluate(() => document.getElementById('wd-friend').value) === 'Best coach I have had. Worth it.', '');
    await p.click('#wd-next'); await pause(p);
    s = await sheet(p);
    C.check('step 3: the question, the card, four-less-one options (no photo yet)', /Can I put this on my website\?/.test(s) && await p.evaluate(() => document.querySelectorAll('#wd-root .wd-opt').length) === 3, s.slice(0, 120));
    const card = () => txt(p, '#wd-card');
    let c = await card();
    C.check('level No (default): the words in quotes and "Only Amir sees this."', /“Best coach I have had\. Worth it\.”/.test(c) && /Only Amir sees this\./.test(c) && !/Alex/.test(c), c);
    C.check('the pill says With Amir: 2 cycles · n sessions', /With Amir: 2 cycles · \d+ sessions/.test(c), c);
    await p.click('#wd-root .wd-opt[data-share="first"]'); c = await card();
    C.check('first name only shows "Alex"', /\bAlex\b/.test(c) && !/Rivera/.test(c) && !/Only Amir/.test(c), c);
    await p.click('#wd-root .wd-opt[data-share="full"]'); c = await card();
    C.check('full name shows "Alex Rivera"', /Alex Rivera/.test(c), c);
    await p.fill('#wd-role', 'Club padel player'); c = await card();
    C.check('the line under the name appears on the card', /Club padel player/.test(c), c);
    C.check('no face on the card below the photo level', !(await p.evaluate(() => !!document.querySelector('#wd-card .cr-fl'))), '');
    await p.screenshot({ path: path.join(OUT, 'words-3.png') });
    C.check('every control is at least 44 px tall', await p.evaluate(() => [...document.querySelectorAll('#wd-root button')].every(b => b.getBoundingClientRect().height >= 43.5)), '');
    C.check('nothing under 12 px in the sheet', await p.evaluate(() => [...document.querySelectorAll('#wd-root *')].every(e => !e.childNodes.length || parseFloat(getComputedStyle(e).fontSize) >= 12)), '');
    await p.click('#wd-next'); await pause(p);
    const row = await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.demo')).rows[0]);
    C.check('Send saves the row in aa.words.demo (waiting, full, with the line)', row && row.score === 4 && row.share === 'full' && row.site_state === 'waiting' && row.shown_name === 'Alex Rivera' && row.role_line === 'Club padel player' && row.friend_text === 'Best coach I have had. Worth it.' && row.change_text === 'More leg work in week 3' && row.cycle_index === 1, JSON.stringify(row));
    s = await sheet(p);
    C.check('the thanks page: title, signature, the two-yeses line, Done', /Thanks\. I read every word\./.test(s) && /If I put it on the site, I read it first/.test(s) && /Done/.test(s) && !!(await p.evaluate(() => document.querySelector('#wd-root .wn-sig'))), s.slice(0, 200));
    C.check('the draft is gone', await p.evaluate(() => localStorage.getItem(wordsDraftKey(1))) === null, '');
    await p.screenshot({ path: path.join(OUT, 'words-thanks.png') });
    await p.click('#wd-root .wd-main'); await pause(p);
    C.check('Done closes the sheet', !(await open(p)), '');
    // Your words
    await p.evaluate(() => openWordsList()); await pause(p);
    s = await sheet(p);
    C.check('Your words lists the cycle, its words and "Waiting for Amir."', /Your words/.test(s) && /Cycle 2/.test(s) && /“Best coach I have had\. Worth it\.”/.test(s) && /Waiting for Amir\./.test(s), s.slice(0, 220));
    await p.screenshot({ path: path.join(OUT, 'words-list.png') });
    await p.click('#wd-list .wd-back');
    C.check('Take it back: the first tap arms it and says what happens', /Tap again: it comes off the site/.test(await txt(p, '#wd-list .wd-back')) && await p.evaluate(() => document.querySelector('#wd-list .wd-back').classList.contains('armed')), '');
    await p.click('#wd-list .wd-back'); await pause(p);
    s = await sheet(p);
    C.check('the second tap withdraws it: "Taken back. Only Amir has it."', /Taken back\. Only Amir has it\./.test(s) && !/Take it back/.test(s), s.slice(0, 200));
    const wr = await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.demo')).rows[0]);
    C.check('...and the saved row says withdrawn', wr.site_state === 'withdrawn' && wr.share === 'none', JSON.stringify(wr));
    // the account's door, and its Back
    await p.evaluate(() => { closeHistorySheet(); openAccount(); }); await pause(p);
    C.check('the account has the Your words door (a row exists)', await p.evaluate(() => !!document.getElementById('acct-words')), '');
    await p.click('#acct-words'); await pause(p);
    C.check('the door opens Your words', /Your words/.test(await sheet(p)) && !!(await p.evaluate(() => document.getElementById('wd-list'))), '');
    await p.evaluate(() => sheetBack()); await pause(p);
    C.check('‹ Back returns to the account', await p.evaluate(() => !!document.getElementById('acct-words')), '');
    // a row there already: #words opens Your words
    await p.evaluate(() => { closeHistorySheet(); goToWordsSoon(); }); await p.waitForTimeout(800);
    C.check('#words with a row for this cycle opens Your words, not the ask', !!(await p.evaluate(() => document.getElementById('wd-list'))), '');
    // an empty Your words
    await p.evaluate(() => { WORDS.rows = []; closeHistorySheet(); openWordsList(); }); await pause(p);
    C.check('empty: "Nothing of yours is on the site."', /Nothing of yours is on the site\./.test(await sheet(p)), '');
    C.check('no Your words door with nothing offered', await p.evaluate(() => { closeHistorySheet(); openAccount(); return !document.getElementById('acct-words'); }), '');
    C.check('no page errors (demo)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // ── 2. Under 18: nothing goes on the site ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: H.fixture(), query: '?client=demo#words', stub: { demo: H.fixture(), library: H.library() } });
    await p.evaluate(() => { WORDS = wordsDemoDefault(); WORDS.can_share = false; openWords(true); }); await pause(p);
    C.check('under 18: step 1 ends in "Send to Amir"', /Send to Amir/.test(await txt(p, '#wd-next')) && !/Next/.test(await txt(p, '#wd-next')), await txt(p, '#wd-next'));
    await p.click('#wd-root .wd-chip:nth-child(2)'); await p.fill('#wd-change', 'Fewer jumps'); await p.click('#wd-next'); await pause(p);
    const row = await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.demo')).rows[0]);
    C.check('under 18: the row is private (share none, state none)', row && row.share === 'none' && row.site_state === 'none' && row.friend_text === null && row.change_text === 'Fewer jumps', JSON.stringify(row));
    C.check('under 18: the thanks page has no word about the site', !/If I put it on the site/.test(await sheet(p)) && /Thanks\./.test(await sheet(p)), '');
    C.check('a private row is not "shared": no door', await p.evaluate(() => wordsShared().length === 0), '');
    await ctx.close();
  }

  // ── 3. Skip and send, and the photo level ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: H.fixture(), query: '?client=demo#words', stub: { demo: H.fixture(), library: H.library() } });
    await p.evaluate(() => { WORDS = wordsDemoDefault(); WORDS.has_face = true; openWords(true); }); await pause(p);
    await p.click('#wd-root .wd-chip:nth-child(1)'); await p.click('#wd-next'); await pause(p);
    await p.click('#wd-next'); await pause(p);
    const row = await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.demo')).rows[0]);
    C.check('Skip and send saves a private row with the score', row && row.score === 1 && row.share === 'none' && row.friend_text === null, JSON.stringify(row));
    await p.evaluate(() => { WORDS = wordsDemoDefault(); WORDS.has_face = true; closeHistorySheet(); openWords(true); }); await pause(p);
    await p.click('#wd-root .wd-chip:nth-child(5)'); await p.click('#wd-next'); await pause(p);
    await p.fill('#wd-friend', 'Strong programme'); await p.click('#wd-next'); await pause(p);
    C.check('with a crew photo there are four options', await p.evaluate(() => document.querySelectorAll('#wd-root .wd-opt').length) === 4, '');
    await p.click('#wd-root .wd-opt[data-share="photo"]');
    C.check('the photo level puts a face on the card', await p.evaluate(() => !!document.querySelector('#wd-card .cr-fl')), '');
    await ctx.close();
  }

  // ── 4. Signed in: the server's calls, the Inbox rows, the one auto-open ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: dueProg() });
    let s;
    await p.waitForTimeout(500);
    // a stand-in for stage152 (the stub answers none of it)
    await p.evaluate(() => {
      window.__W = { calls: [], rows: [], mode: 'ok', needs: null };
      window.__fake = () => ({ rpc: (name, args) => {
        __W.calls.push([name, args || null]);
        const ans = o => Promise.resolve(o);
        if (name === 'words_mine') return ans({ data: { rows: __W.rows, names: { en_first: 'Alex', en_full: 'Alex Rivera', fa_first: 'الکس', fa_full: 'الکس ریورا' }, can_share: true, has_face: false, cycle_index: 1 }, error: null, status: 200 });
        if (__W.mode === 'offline') return ans({ data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 });
        if (__W.mode === 'sent' && name === 'words_send') return ans({ data: null, error: { message: 'words:sent' }, status: 400 });
        if (__W.mode === 'bad') return ans({ data: null, error: { message: 'words:long' }, status: 400 });
        if (name === 'words_send') return ans({ data: { id: 'row-1', cycle_index: args.p_cycle_index, cycle_name: args.p_cycle_name, score: args.p_score, change_text: args.p_change, friend_text: args.p_friend, lang: args.p_lang, share: args.p_share, shown_name: args.p_share === 'none' ? null : 'Alex Rivera', role_line: args.p_role, has_photo: false, proposed_text: null, proposed_role: null, site_text: null, site_role: null, site_state: args.p_share === 'none' ? 'none' : 'waiting', created_at: new Date().toISOString(), decided_at: null, ok_at: null, withdrawn_at: null }, error: null, status: 200 });
        const r = __W.rows.find(x => x.id === args.p_id);
        if (name === 'words_answer') { const n = Object.assign({}, r, args.p_ok ? { site_state: 'live', site_text: r.proposed_text, proposed_text: null } : { site_state: 'withdrawn', share: 'none', proposed_text: null }); __W.rows = __W.rows.map(x => x.id === n.id ? n : x); return ans({ data: n, error: null, status: 200 }); }
        if (name === 'words_withdraw') { const n = Object.assign({}, r, { site_state: 'withdrawn', share: 'none', site_text: null }); __W.rows = __W.rows.map(x => x.id === n.id ? n : x); return ans({ data: n, error: null, status: 200 }); }
        return ans({ data: null, error: null, status: 200 });
      } });
      window._sbReady = async () => __fake();
      WORDS = null; _wordsAt = 0; _wordsMissing = false; _wordsBusy = false;
    });
    await p.evaluate(() => wordsRefresh()); await pause(p);
    const due = await p.evaluate(() => wordsDue());
    C.check('due: cycle 2 ends in 3 days, a session is done, no answer yet', due && due.idx === 1 && due.sessions >= 1 && due.name === 'Load & Build', JSON.stringify(due));
    const wa = await p.evaluate(() => inboxRows().filter(r => r.k === 'wa'));
    C.check('the Inbox has one "wa" row, dated now (so the badge counts it)', wa.length === 1 && Date.now() - Date.parse(wa[0].at) < 60000, JSON.stringify(wa));
    C.check('the tray badge counts it', await p.evaluate(() => { paintInboxTray(); return inboxCount() >= 1; }), '');
    await p.evaluate(() => openInbox()); await p.waitForTimeout(500);
    const ib = await txt(p, '#inbox-body');
    C.check('the Inbox row reads "Amir asks: how was Cycle 2?" with its quiet line', /Amir asks: how was Cycle 2\?/.test(ib) && /One minute\. Three questions\./.test(ib), ib.slice(0, 160));
    await p.screenshot({ path: path.join(OUT, 'words-inbox.png') });
    await p.click('#inbox-body .ib-row[data-k="wa"] .ib-go'); await pause(p);
    C.check('tapping it opens the sheet at step 1', (await open(p)) && /How was Cycle 2\?/.test(await sheet(p)), '');
    // no signal: nothing is lost
    await p.evaluate(() => { __W.mode = 'offline'; });
    await p.click('#wd-root .wd-chip:nth-child(3)'); await p.fill('#wd-change', 'x'); await p.click('#wd-next'); await pause(p);
    await p.fill('#wd-friend', 'Great coach'); await p.click('#wd-next'); await pause(p);
    await p.click('#wd-root .wd-opt[data-share="full"]'); await p.fill('#wd-role', 'Padel player');
    await p.click('#wd-next'); await p.waitForTimeout(500);
    s = await sheet(p);
    C.check('no signal: the message says the answers are saved on this phone and the button stays', /No signal\. Your answers are saved on this phone\./.test(s) && /Send to Amir/.test(s) && !(await p.evaluate(() => document.getElementById('wd-next').disabled)), s.slice(-220));
    C.check('...and the draft is still there', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem(wordsDraftKey(1))); return d && d.score === 3 && d.friend === 'Great coach' && d.share === 'full' && d.role === 'Padel player'; }), '');
    await p.evaluate(() => { __W.mode = 'bad'; });
    await p.click('#wd-next'); await p.waitForTimeout(400);
    C.check('another error: "That didn\'t send. Try again in a minute."', /That didn't send\. Try again in a minute\./.test(await sheet(p)), '');
    await p.evaluate(() => { __W.mode = 'ok'; });
    await p.click('#wd-next'); await p.waitForTimeout(500);
    const send = await p.evaluate(() => __W.calls.filter(c => c[0] === 'words_send').pop()[1]);
    C.check('words_send gets the cycle, name, score, texts, lang, level, line and the consent sentence', send.p_cycle_index === 1 && send.p_cycle_name === 'Load & Build' && send.p_score === 3 && send.p_change === 'x' && send.p_friend === 'Great coach' && send.p_lang === 'en' && send.p_share === 'full' && send.p_role === 'Padel player'
      && send.p_consent_words === 'Yes, full name · my words, this name and this line on amirardekani.com. I can take it back any time. (v1)', JSON.stringify(send));
    s = await sheet(p);
    C.check('success: the thanks page', /Thanks\. I read every word\./.test(s), s.slice(0, 120));
    C.check('WORDS and its copy hold the row; the ask leaves the Inbox', await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('aa.words.' + ATHLETE_ID)); return c.d.rows.length === 1 && !inboxRows().some(r => r.k === 'wa'); }), '');
    await p.evaluate(() => closeHistorySheet());
    // "already sent" from the server
    await p.evaluate(() => { __W.mode = 'sent'; WORDS.rows = []; _wordsAt = 0; localStorage.removeItem(wordsDraftKey(1)); openWords(true); });
    await p.click('#wd-root .wd-chip:nth-child(2)'); await p.click('#wd-next'); await pause(p); await p.click('#wd-next'); await p.waitForTimeout(500);
    C.check('words:sent says "Already sent for this cycle. Thanks."', /Already sent for this cycle\. Thanks\./.test(await sheet(p)), (await sheet(p)).slice(-120));
    await p.evaluate(() => { __W.mode = 'ok'; closeHistorySheet(); });
    // Amir shortened it: the wo row, then OK
    await p.evaluate(() => {
      __W.rows = [{ id: 'row-1', cycle_index: 1, cycle_name: 'Load & Build', score: 3, change_text: 'x', friend_text: 'Great coach, worth every cent of it', lang: 'en', share: 'full', shown_name: 'Alex Rivera', role_line: 'Padel player',
        has_photo: false, proposed_text: 'Great coach.', proposed_role: 'Padel player', site_text: null, site_role: null, site_state: 'needs_ok', created_at: new Date().toISOString(), decided_at: new Date(Date.now() - 3600e3).toISOString(), ok_at: null, withdrawn_at: null }];
      return wordsRefresh();
    });
    await p.evaluate(() => { openInbox(); renderInbox(); }); await pause(p);
    const ib2 = await txt(p, '#inbox-body');
    C.check('the "wo" row reads "Amir shortened your words for the site" / "Read it and say OK."', /Amir shortened your words for the site/.test(ib2) && /Read it and say OK\./.test(ib2), ib2.slice(0, 200));
    await p.click('#inbox-body .ib-row[data-k="wo"] .ib-go'); await pause(p);
    s = await sheet(p);
    C.check('it opens Your words with the short text and the two answers', /Amir shortened it for the site\. OK\?/.test(s) && /“Great coach\.”/.test(s) && /OK, put it up/.test(s) && /No, keep it off/.test(s), s.slice(0, 260));
    await p.screenshot({ path: path.join(OUT, 'words-needs-ok.png') });
    await p.click('#wd-list .wd-main'); await p.waitForTimeout(500);
    s = await sheet(p);
    C.check('OK puts it live: "On amirardekani.com." and the wo row is gone', /On amirardekani\.com\./.test(s) && await p.evaluate(() => !inboxRows().some(r => r.k === 'wo')) && (await p.evaluate(() => __W.calls.some(c => c[0] === 'words_answer' && c[1].p_ok === true))), s.slice(0, 200));
    await p.click('#wd-list .wd-back'); await p.click('#wd-list .wd-back'); await p.waitForTimeout(500);
    C.check('Take it back (two taps) calls words_withdraw', await p.evaluate(() => __W.calls.some(c => c[0] === 'words_withdraw')) && /Taken back/.test(await sheet(p)), '');
    // the sheet opens by itself, once, and only when Home is quiet
    await p.evaluate(() => { closeHistorySheet(); __W.rows = []; WORDS.rows = []; localStorage.removeItem('aa.words.asked'); goTo('home'); });
    await p.evaluate(() => { const t = document.createElement('div'); t.className = 'hl-moment'; t.id = 'fake-moment'; document.body.appendChild(t); wordsMaybeOpen(0); });
    C.check('a big moment open: it waits, and does not mark itself asked', !(await open(p)) && await p.evaluate(() => localStorage.getItem('aa.words.asked')) === null, '');
    await p.evaluate(() => { document.getElementById('fake-moment').remove(); wordsMaybeOpen(0); }); await pause(p);
    C.check('Home quiet: it opens, and marks the cycle asked', (await open(p)) && /How was Cycle 2\?/.test(await sheet(p)) && await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.asked'))[ATHLETE_ID].join() === '1'), '');
    await p.evaluate(() => closeHistorySheet()); await p.click('#hist-overlay', { position: { x: 5, y: 5 }, force: true }).catch(() => {});
    await p.evaluate(() => { wordsMaybeOpen(0); }); await pause(p);
    C.check('"Not now" closed it: it does not open a second time for the cycle, and the Inbox row stays', !(await open(p)) && await p.evaluate(() => inboxRows().some(r => r.k === 'wa')), '');
    // not due: outside the window, a course login
    C.check('not due 8 days before the end', await p.evaluate(() => { DATA.cycles[1].endDate = ymdLocal(new Date(Date.now() + 8 * 86400000)); return wordsDue() === null; }), '');
    C.check('due again on day 7 before... (the window starts 6 days out)', await p.evaluate(() => { DATA.cycles[1].endDate = ymdLocal(new Date(Date.now() + 6 * 86400000)); return !!wordsDue(); }), '');
    C.check('still due 21 days after the end, not 22', await p.evaluate(() => { DATA.cycles[1].endDate = ymdLocal(new Date(Date.now() - 21 * 86400000)); const a = !!wordsDue(); DATA.cycles[1].endDate = ymdLocal(new Date(Date.now() - 22 * 86400000)); return a && wordsDue() === null; }), '');
    C.check('never for a course buyer', await p.evaluate(() => { DATA.cycles[1].endDate = ymdLocal(new Date(Date.now() + 3 * 86400000)); localStorage.setItem('aa_login_course', '1'); const r = wordsDue(); localStorage.removeItem('aa_login_course'); return r === null; }), '');
    C.check('no page errors (signed in)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  // ── 5. Farsi: no English left in the sheet ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: H.fixture(), query: '?client=demo#words', init: "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');", stub: { demo: H.fixture(), library: H.library() } });
    await p.waitForTimeout(1500);
    C.check('Farsi: the app is in Farsi and the sheet is open', (await p.evaluate(() => !!(window.AAI18N && AAI18N.fa))) && (await open(p)), '');
    let l = await latin(p);
    C.check('step 1 has no English left', !l.length, JSON.stringify(l));
    C.check('step 1 reads in Farsi', /امیر می‌پرسه/.test(await sheet(p)) && /دورهٔ ۲ چطور بود/.test(await sheet(p)) && /به دردم نخورد/.test(await sheet(p)), (await sheet(p)).slice(0, 200));
    await p.screenshot({ path: path.join(OUT, 'words-fa-1.png') });
    await p.click('#wd-root .wd-chip:nth-child(4)'); await p.click('#wd-next'); await pause(p);
    l = await latin(p); C.check('step 2 has no English left', !l.length, JSON.stringify(l));
    await p.fill('#wd-friend', 'عالی بود'); await p.click('#wd-next'); await pause(p);
    l = await latin(p); C.check('step 3 has no English left', !l.length, JSON.stringify(l));
    await p.click('#wd-root .wd-opt[data-share="full"]');
    const c = await txt(p, '#wd-card');
    C.check('step 3: the card shows the Farsi full name and the Farsi pill', /الکس ریورا/.test(c) && /با امیر: ۲ دوره[ ·،‏]+[۰-۹]+ جلسه/.test(c), c);
    await p.screenshot({ path: path.join(OUT, 'words-fa-3.png') });
    await p.click('#wd-next'); await pause(p);
    const row = await p.evaluate(() => JSON.parse(localStorage.getItem('aa.words.demo')).rows[0]);
    C.check('Farsi: the row is written as lang fa', row && row.lang === 'fa' && row.shown_name === 'الکس ریورا', JSON.stringify(row));
    l = await latin(p); C.check('the thanks page has no English left', !l.length, JSON.stringify(l));
    await p.evaluate(() => openWordsList()); await pause(p);
    l = await latin(p); C.check('Your words has no English left', !l.length, JSON.stringify(l));
    await p.screenshot({ path: path.join(OUT, 'words-fa-list.png') });
    C.check('no page errors (Farsi)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }

  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
