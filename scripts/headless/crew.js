// Crew and the Bell (Career Mode round 5, step 5; stage81, 2026-10-19): node scripts/headless/crew.js
//
// The tab is added to the bar only once get_bell() answers (no answer, a server without stage81, the demo: no tab, the guide names no
// Crew); the question asked once (Join the crew / Keep it to me); the feed (Amir's pinned post with the tab's clay dot until Crew is opened,
// a Bell line in words with no weight, a photo post that asks crew_photo() for its photo); a Like on and off, and the join offer a
// non-member gets when they tap it; the heart (round 10, 2026-11-20: one heart per post and line, the four reactions behind a long-press) once
// the server offers the emoji (stage82) and the heart alone without it; Trained Today's faces, replies that fold, "Liked by", Add Yours (section 20);
// the composer (a message, a
// photo made smaller on the phone to 1280 px JPEG, the limits); Tell the crew (a session only with a photo, Day N drafted); the switches
// and the no; an athlete ticked under 13 reads only; the account sheet's door; the guide; Back closes the photo; never synced; 320 px and
// dark mode. The Monthly Open's card (stage85): the challenge, the board and its order, your own row, the WhatsApp door, an empty board,
// a long one, no card without the stage. Moment cards (section 21, 2026-11-20): a card per kind, the lead by rank, the slim fallback. Section 22 (2026-11-20, ideas 116, 117, 119): Vote to See, Caught Up, Show Your Face on your page. Made-up people only. The stub answers the crew_* calls by name (stub.js).
// Serve the repo first (python -m http.server 8775 --bind 127.0.0.1; see lib.js: PLAYWRIGHT, CHROMIUM, BASE), then run this.
'use strict';
const H = require('./lib');

const now = Date.now(), iso = ms => new Date(ms).toISOString();
const KEY = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee:' + iso(now).slice(0, 10);
const AMIR = '11111111-2222-3333-4444-555555555555', PHOTO = '66666666-7777-8888-9999-000000000000';
function bell(me = {}) {
  return {
    athlete_id: H.ID, at: iso(now), days: 7, kinds: ['level', 'week', 'mark', 'achievement', 'best', 'cycle', 'honour', 'open'],
    me: Object.assign({ answer: null, name: 'Alex R.', on_board: true, under13: false, can_post: false, photos_left: 3, posts_left: 10,
      kinds: { level: true, week: true, mark: true, achievement: true, best: true, cycle: true, honour: true, open: true } }, me),
    honours: { month: '2026-09-01', rows: [{ honour: 'sessions', who: 'Reza K.', me: false, value: { n: 14 } }, { honour: 'improved', who: 'Leila M.', me: false, value: { lift: 'Back Squat', pct: 27.1 } }] },
    items: [
      { t: 'post', id: AMIR, who: 'Amir', me: false, amir: true, kind: 'post', body: '11 of you held your week. Keep it boring.', photo: false, at: iso(now - 3600e3), pinned: true, left: 7, kudos: { n: 2, mine: false, names: ['Mina S.', 'Sara T.'] } },
      { t: 'line', key: KEY, who: 'Mina S.', me: false, at: iso(now - 7200e3), kudos: { n: 0, mine: false, names: [] },
        parts: [{ k: 'level', n: 14 }, { k: 'best', lifts: ['Barbell Back Squat'], more: 0 }, { k: 'week', run: 5 }] },
      { t: 'post', id: PHOTO, who: 'Ali B.', me: false, amir: false, kind: 'post', body: '6 am session done before school.', photo: true, w: 1280, h: 1600, at: iso(now - 10800e3), pinned: false, left: 7,
        kudos: { n: 3, mine: false, names: ['Mina S.', 'Sara T.'] } },
    ],
  };
}
const BOARD = [{ pos: 1, display_name: 'Reza K.', xp: 6240, level: 22, is_me: false, joined: true }, { pos: 2, display_name: 'Alex R.', xp: 5910, level: 19, is_me: true, joined: true }];

async function open(browser, o = {}) {
  return H.openProgram(browser, Object.assign({ w: 390, h: 844, stub: Object.assign({ board: BOARD }, o.bell === null ? {} : { bell: o.bell || bell(o.me) }, o.stub || {}), seed: o.seed || {} }, o.opts || {}));
}
const tabs = p => p.evaluate(() => [...document.querySelectorAll('#global-tabs .nav-item')].map(n => n.dataset.tab).join());
const calls = (p, name) => p.evaluate(n => (window.__STUB.params || []).filter(x => x[0] === n).map(x => x[1]), name);
// Wait for the page, never the clock (Amir, 2026-12-09: the checks had minutes of fixed sleeps). After an action H.settle() waits for the frames and any
// fade, H.until() for a named condition. clock() is the one real sleep, kept ONLY where the app itself is timed by the clock (the boot's first look at
// 2.5 s, the toast's 6 s fade, a face's 250 ms single-tap wait, the 300 ms poll in crewLandAimed()): each use says which.
const clock = (p, ms) => p.waitForTimeout(ms);
const asked = (p, name) => H.until(p, n => (window.__STUB.params || []).some(x => x[0] === n), 5000, name);
// a #crew arrival has finished deciding where to land: the Bell's ask is back, crewLandAimed()'s own 300 ms poll has passed, and any page it fetched is in
const landed = async p => { await H.until(p, () => typeof _bellBusy !== 'undefined' && !_bellBusy && _bellTried); await clock(p, 350); await H.until(p, () => !Object.keys(_pgBusy).length); await H.settle(p); };
// The tab comes with get_bell()'s answer, which a phone with no copy first asks for 2.5 s after boot (crewFirstLook()). Every section below is about
// what comes AFTER that answer, so it runs the app's own first look now instead of sitting out the 2.5 s (it does nothing when a copy is already there;
// the timer's own call is then a no-op, BELL being set). Sections 1, 2, 2b, 3 and 10 are about the boot itself and never call this before their check.
const firstLookNow = p => p.evaluate(() => { if (typeof crewFirstLook === 'function' && !BELL) crewFirstLook(); });
const waitTab = async p => { await firstLookNow(p); return !!(await H.until(p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="crew"]'), 8000)); };

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // 1. no answer from get_bell: the tab is there from the first frame (IA-P2-2, 2026-12-10: Coach never jumps a slot), Crew says it is loading
  //    or has no signal; the guide and the account sheet still wait for an answer before they talk about Crew
  {
    const { ctx, p } = await open(browser, { bell: null });
    await asked(p, 'get_bell_if_new'); await H.settle(p);   // the first look (2.5 s after boot) has asked and had its no-answer
    C.check('no get_bell answer: Crew is in the bar anyway, before Coach (IA-P2-2)', (await tabs(p)) === 'home,plan,workouts,crew,notes', await tabs(p));
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('…and Crew says it is loading, or that there is no signal, instead of a blank', await p.evaluate(() => /Loading the crew|No signal/.test((document.querySelector('#crew-body .cr-quiet') || {}).textContent || '')));
    await p.evaluate(() => goTo('home')); await H.settle(p);
    const g = await p.evaluate(() => buildAppGuideCards());
    C.check('…the guide has no Crew card and no Crew tab', !/Crew and the Bell/.test(g) && !/<strong>Crew<\/strong> is the crew/.test(g) && !/<!--crew-->/.test(g));
    await p.evaluate(() => openAccount()); await H.settle(p);
    C.check('…the account sheet has no Crew door', !(await p.$('#acct-crew')));
    C.check('…no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // 2. a server without stage81 (it was rolled back): the tab stands on the copy until Crew is opened, then both go.
  //    Since 2026-10-19 the app asks for nothing at boot when it holds a copy (Amir's slow connection), so this is where it learns.
  {
    const { ctx, p } = await open(browser, { bell: null, stub: { bellMissing: true }, seed: { _crewcache: bell({ answer: 'yes', can_post: true }) } });
    await clock(p, 2700);   // the clock: past the first look (setTimeout 2.5 s after boot), which must ask nothing with a copy on the phone
    C.check('with a copy, a boot asks nothing and the tab stands', (await tabs(p)).includes('crew') && !(await calls(p, 'get_bell')).length && !(await calls(p, 'get_bell_if_new')).length);
    // TWO bad answers, not one, and the copy is never deleted (2026-10-20, the audit *The Empty Room*). PostgREST answers
    // "could not find the function" for a few seconds after any stage is applied, and one of those used to take the tab away,
    // delete the feed and throw the athlete back to Home mid-read.
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const left1 = await p.evaluate(id => localStorage.getItem(id + '_crewcache'), H.ID);
    C.check('…one bad answer changes nothing: the tab stands and the copy is kept',
      (await tabs(p)).includes('crew') && left1 !== null, (await tabs(p)) + ' ' + String(left1).slice(0, 30));
    C.check('…and nobody is moved off the screen they were reading', await p.evaluate(() => !!document.querySelector('#screen-crew.active')));
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const left2 = await p.evaluate(id => localStorage.getItem(id + '_crewcache'), H.ID);
    C.check('…a second one hides the tab, still without deleting the copy or moving them',
      left2 !== null && await p.evaluate(() => !!document.querySelector('#screen-crew.active')), String(left2).slice(0, 30));
    await p.evaluate(() => goTo('home')); await H.settle(p);
    C.check('…and once they leave, the tab still stands: it never goes mid-visit (IA-P2-2)', (await tabs(p)).includes('crew'), await tabs(p));
    C.check('…the phone keeps a note that this server has no Crew', await p.evaluate(id => localStorage.getItem(id + '_crewgone') === '1', H.ID));
    await p.reload(); await H.until(p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="home"]'), 10000); await H.settle(p);
    C.check('…and the next launch opens with four tabs, from the first frame', (await tabs(p)) === 'home,plan,workouts,notes', await tabs(p));
    await ctx.close();
  }
  // 2b. a phone that has never had an answer asks once at boot, so a new athlete gets the tab without opening anything
  {
    const { ctx, p } = await open(browser);
    await asked(p, 'get_bell_if_new'); await waitTab(p); await H.settle(p);
    C.check('with no copy at all, the app asks once at boot and the tab appears', (await calls(p, 'get_bell_if_new')).length === 1 && (await tabs(p)).includes('crew'));
    await ctx.close();
  }
  // 3. the demo never asks
  {
    const { ctx, p } = await open(browser, { opts: { query: '?client=demo' } });
    await clock(p, 2700);   // the clock: past the first look (2.5 s after boot), so "never asks" covers it
    C.check('the demo: no Crew tab and no get_bell call', !(await tabs(p)).includes('crew') && !(await calls(p, 'get_bell')).length);
    await ctx.close();
  }
  // 4. the first visit: the tab, its dot, the question, the feed, the Like, the photo, Back
  {
    const { ctx, p } = await open(browser);
    C.check('get_bell answers: the Crew tab appears before Coach', await waitTab(p) && (await tabs(p)) === 'home,plan,workouts,crew,notes', await tabs(p));
    C.check('…with a clay dot for Amir\'s new pinned post, before Crew is opened', !!(await p.$('#global-tabs [data-tab="crew"] .nav-dot')));
    C.check('…asked with the athlete\'s own id', (await calls(p, 'get_bell')).every(x => x && x.p_athlete_id === H.ID));
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const s = await p.evaluate(() => ({
      lit: (document.querySelector('#global-tabs .nav-item.active') || {}).dataset.tab, dot: !!document.querySelector('#global-tabs [data-tab="crew"] .nav-dot'),
      ask: !!document.querySelector('#crew-ask'), askBtns: [...document.querySelectorAll('#crew-ask button')].map(b => b.textContent.trim()).join('|'),
      askH: (document.querySelector('#crew-ask h2') || {}).textContent || '',
      comp: !!document.querySelector('.cr-comp'), pin: (document.querySelector('.cr-post.amir .cr-pin') || {}).className || '',
      pinCss: (() => { const e = document.querySelector('.cr-post.amir .cr-pin'); if (!e) return null; const c = getComputedStyle(e);
        return { tag: e.tagName, bg: c.backgroundColor, bw: c.borderTopWidth, bs: c.borderTopStyle, bc: c.borderTopColor, color: c.color, cursor: c.cursor }; })(),
      first: (document.querySelector('#crew-body .cr-post, #crew-body .cr-line') || {}).className || '',
      line: (() => { const w = document.querySelector('.cr-line .cr-lw'); if (!w) return ''; const c = w.cloneNode(true); c.querySelectorAll('small, .cr-sayhi').forEach(x => x.remove()); return c.textContent; })(),   // each part is its own span since 2026-11-21 (the Farsi phone translates each alone)
      board: [...document.querySelectorAll('#crew-race .cr-rr')].map(d => d.textContent.replace(/\s+/g, ' ').trim()).join('|'),
      text: document.getElementById('screen-crew').innerText,
    }));
    C.check('Crew opened: the tab is lit and its dot gone', s.lit === 'crew' && !s.dot, JSON.stringify([s.lit, s.dot]));
    C.check('…Amir\'s post counts as seen on this phone', (await p.evaluate(id => localStorage.getItem(id + '_crewseen'), H.ID)) === AMIR);
    C.check('…the question, once: Join the crew / Keep it to me, and no composer before the answer', s.ask && s.askBtns === 'Join the crew|Keep it to me' && !s.comp, s.askBtns);
    C.check('…it asks "Join the crew?", never "Ring the bell"', /Join the crew\?/.test(s.askH) && !/Ring (it|the bell)/i.test(s.text), s.askH);
    C.check('…Amir\'s post pinned first, and its pin is a LABEL: a green outline with no fill, never clay, even on the visit that first shows it (round 7, 2026-10-25)',
      /cr-post amir/.test(s.first) && /cr-pin is-new/.test(s.pin) && !!s.pinCss && s.pinCss.tag === 'SPAN' && s.pinCss.bw === '1px' && s.pinCss.bs === 'solid' && s.pinCss.bg === 'rgba(0, 0, 0, 0)'
      && s.pinCss.bc === s.pinCss.color && s.pinCss.color !== 'rgb(255, 165, 82)' && s.pinCss.cursor !== 'pointer', s.first + ' / ' + s.pin + ' / ' + JSON.stringify(s.pinCss));
    C.check('…the Bell line in words: level, the lift (never a weight), the run', s.line === 'Mina S. reached level 14 · set a new best on Barbell Back Squat · held a week, 5 in a row', s.line);
    C.check('…no weight, no kg anywhere on Crew', !/\bkg\b|\d+\s*kg/i.test(s.text));
    C.check('…last month\'s honours are not on the tab any more (redesign stage 7: they live on the Player Pages and in the month-end moment)', !/Most sessions|Most improved/.test(s.text) && !(await p.$('.cr-hon')), s.text.slice(0, 60));
    // ONE ladder (2026-10-20): the LV chip is gone, because the level is lifetime and the number that sorts is this season's.
    C.check('…the race card: the places, the names, your row as You, plain numbers and no LV beside them', s.board === '1RKReza K.6,240|2ARYou5,910', s.board);
    C.check('…likes with names: "Mina S., Sara T. and 1 other"', /Mina S\., Sara T\. and 1 other/.test(s.text));
    // Quiet Lines and Post Reshaped (round 10, 2026-11-20): the Like is a heart with no word on it; the words under a post are "Liked by", and the label says the rest
    C.check('…the Like is a heart, never the word Kudos, and the words under a post are "Liked by"', /Liked by/.test(s.text) && !/kudos/i.test(s.text)
      && await p.evaluate(() => [...document.querySelectorAll('#crew-body .cr-react .cr-ht')].every(b => /^Join the crew to like this/.test(b.getAttribute('aria-label') || ''))), s.text.slice(0, 80));
    // Before joining the button is NOT dead: it offers to join (Amir, 2026-10-19)
    C.check('…before joining, the heart is still tappable', await p.evaluate(() => { const h = [...document.querySelectorAll('#crew-body .cr-react .cr-ht')]; return h.length >= 3 && h.every(b => !b.disabled && /crewLikeAsk/.test(b.getAttribute('onclick') || '')); }));
    await p.evaluate(() => document.querySelector('#crew-body .cr-react .cr-ht').click());
    await H.settle(p);
    const ask0 = await p.evaluate(() => { const t = document.getElementById('aaToast'); return { on: !t.hidden, txt: t.innerText.replace(/\s+/g, ' ').trim() }; });
    C.check('…tapping it says to join first, with a Join the crew button', ask0.on && /Join the crew to like a post/.test(ask0.txt) && /Join the crew/.test(ask0.txt) && !(await calls(p, 'crew_kudos')).length, JSON.stringify(ask0));
    C.check('…and the toast\'s button answers yes', await p.evaluate(async () => { [...document.querySelectorAll('#aaToast button')].find(b => /Join the crew/.test(b.textContent)).click(); return true; }) && (await H.settle(p), (await calls(p, 'crew_answer')).some(x => x.p_answer === 'yes')));
    await p.evaluate(() => crewAnswer('no'));
    await H.settle(p);
    // the photo: asked when its card comes near the screen
    await p.evaluate(() => document.querySelector('.cr-ph').scrollIntoView()); await H.until(p, () => { const b = document.querySelector('.cr-ph'); return b.classList.contains('is-in') && /^blob:/.test(b.querySelector('img').getAttribute('src') || ''); });
    const ph = await p.evaluate(() => { const b = document.querySelector('.cr-ph'); const im = b.querySelector('img'); return { in: b.classList.contains('is-in'), src: (im.getAttribute('src') || '').slice(0, 5), ratio: Math.round(b.getBoundingClientRect().height / b.getBoundingClientRect().width * 100) }; });
    C.check('…the photo card asks crew_photo() for its post and shows it, at 4:5', ph.in && ph.src === 'blob:' && ph.ratio === 125 && (await calls(p, 'crew_photo')).some(x => x.p_post === PHOTO), JSON.stringify(ph));
    await p.evaluate(id => openCrewPhoto(id), PHOTO); await H.settle(p);
    C.check('the photo opens full screen, with its words and a ✕', await p.evaluate(() => { const v = document.getElementById('crew-viewer'); return v.classList.contains('visible') && /6 am session/.test(v.textContent) && !!v.querySelector('.cr-x'); }));
    await p.goBack(); await H.settle(p);
    C.check('…the phone\'s Back closes it and stays on Crew', await p.evaluate(() => !document.getElementById('crew-viewer').classList.contains('visible') && document.getElementById('screen-crew').classList.contains('active')));
    // the yes, from the question itself
    await p.evaluate(() => { if (document.querySelector('#crew-ask .cr-go')) document.querySelector('#crew-ask .cr-go').click(); else crewAnswer('yes'); });
    await H.settle(p);
    const ans = await calls(p, 'crew_answer');
    C.check('Join the crew: crew_answer("yes") with the board name', ans.some(x => x.p_answer === 'yes' && x.p_name === 'Alex R.'), JSON.stringify(ans));
    C.check('…the question goes and the composer comes', await p.evaluate(() => !document.querySelector('#crew-ask') && !!document.querySelector('.cr-comp')));
    // a Like on a line, then off
    await p.evaluate(() => document.querySelector('.cr-line .cr-ht').click()); await H.settle(p);
    const k1 = await p.evaluate(() => { const b = document.querySelector('.cr-line .cr-ht'); return { pressed: b.getAttribute('aria-pressed'), txt: b.textContent.trim(), on: b.classList.contains('is-on'), w: document.querySelector('.cr-line small').textContent }; });
    C.check('a Like on a Bell line: the heart is on and pressed, the count 1 at its right end, "You" in the words', k1.pressed === 'true' && k1.on && k1.txt === '1' && /^You · /.test(k1.w), JSON.stringify(k1));
    C.check('…crew_kudos(the line\'s key, on) is the call behind it', (await calls(p, 'crew_kudos')).some(x => x.p_target === KEY && x.p_on === true));
    await p.evaluate(() => document.querySelector('.cr-line .cr-ht').click()); await H.settle(p);
    C.check('…and off again', await p.evaluate(() => document.querySelector('.cr-line .cr-ht').getAttribute('aria-pressed') === 'false') && (await calls(p, 'crew_kudos')).some(x => x.p_target === KEY && x.p_on === false));
    // the composer: a message with a photo, made smaller here
    await p.evaluate(() => document.querySelector('.cr-comp').click()); await H.settle(p);
    // (Home Crowd step 4b, 2026-10-25: a member who has never posted opens it to a hello draft; clearing it is what leaves Post waiting for words)
    C.check('the composer opens in the sheet; Post waits for words or a photo', await p.evaluate(() => { const t = document.querySelector('#hist-overlay .cr-txt'); if (t) { t.value = ''; t.dispatchEvent(new Event('input')); } return document.getElementById('hist-overlay').classList.contains('visible') && !!t && document.querySelector('#hist-overlay .cr-go').disabled; }));
    await p.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 3000; c.height = 2250;
      const x = c.getContext('2d'); for (let i = 0; i < 400; i++) { x.fillStyle = `hsl(${i * 7},60%,${30 + i % 40}%)`; x.fillRect((i * 97) % 3000, (i * 53) % 2250, 300, 200); }
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      const dt = new DataTransfer(); dt.items.add(new File([blob], 'court.png', { type: 'image/png' }));
      const inp = document.querySelector('#hist-overlay .cr-add input'); inp.files = dt.files; inp.dispatchEvent(new Event('change'));
    });
    await H.until(p, () => !document.querySelector('#hist-overlay .cr-prev').hidden, 8000);
    const d = await p.evaluate(() => _crewDraft && _crewDraft.photo ? { w: _crewDraft.photo.w, h: _crewDraft.photo.h, kb: Math.round(_crewDraft.photo.bytes / 1024), jpg: _crewDraft.photo.b64.slice(0, 4) } : null);
    C.check('…a 3000 × 2250 photo becomes a 1080 × 810 JPEG under 200 KB', d && d.w === 1080 && d.h === 810 && d.kb <= 200 && d.jpg === '/9j/', JSON.stringify(d));
    await p.fill('#hist-overlay .cr-txt', 'First time on clay this year.');
    await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').click()); await H.settle(p);
    const post = (await calls(p, 'crew_post'))[0] || {};
    C.check('…Post sends the words, the photo and its size, as a post', post.p_body === 'First time on clay this year.' && /^\/9j\//.test(post.p_photo || '') && post.p_w === 1080 && post.p_h === 810 && post.p_kind === 'post', JSON.stringify(Object.assign({}, post, { p_photo: String(post.p_photo).slice(0, 8) })));
    C.check('…the sheet closes and the post is first after Amir\'s, with Delete', await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible')
      && /First time on clay/.test((document.querySelectorAll('#crew-body .cr-post')[1] || {}).textContent || '') && !!document.querySelectorAll('#crew-body .cr-post')[1].querySelector('.cr-del')));
    C.check('…and your own post offers no reaction at all, not a dead one', await p.evaluate(() => {
      const own = document.querySelectorAll('#crew-body .cr-post')[1];
      return !own.querySelector('.cr-react button') && !own.querySelector('.cr-react [disabled]');
    }));
    // Tell the crew: a session only with a photo
    C.check('Tell the crew sits on every finished card once the athlete can post', await p.evaluate(() => { const e = [...document.querySelectorAll('.complete-crew[data-day]')]; return e.length > 0 && e.every(x => !x.hidden && /Tell the crew/.test(x.textContent)); }));
    await p.evaluate(() => openCrewPost('session', '2')); await H.settle(p);
    const t = await p.evaluate(() => ({ txt: document.querySelector('#hist-overlay .cr-txt').value, dis: document.querySelector('#hist-overlay .cr-go').disabled, eb: document.querySelector('#hist-overlay .readiness-eyebrow').textContent }));
    C.check('…it drafts "Day 2 done." and Post waits for a photo', /^Day 2 done\./.test(t.txt) && t.dis && t.eb === 'Tell the crew', JSON.stringify(t));
    await p.evaluate(() => closeHistorySheet());
    // the switches and the no
    await p.evaluate(() => openCrewSettings()); await H.settle(p);
    // nine since stage91: a finished session is a kind, with its own switch, on by default (Amir, 2026-10-20)
    C.check('the settings: Yes pressed and a switch per kind (10, with Your activity)', await p.evaluate(() => document.querySelector('#hist-overlay .acct-seg [data-ans="yes"]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#hist-overlay .cr-sw input').length === 10));
    // stage126 (2026-11-23, Amir: "every activity needs to be sent to crew, unless they turn it off"): Your activity is ON like the rest (stage118 had it off; CREW_KINDS_OFF is empty)
    C.check('…every switch starts ON, Your activity too (stage126, 2026-11-23)', await p.evaluate(() => { const a = document.querySelector('#hist-overlay .cr-sw input[data-kind="activity"]'); return !!a && [...document.querySelectorAll('#hist-overlay .cr-sw input')].every(i => i.checked); }));
    await p.evaluate(() => { const i = document.querySelector('#hist-overlay .cr-sw input[data-kind="best"]'); i.checked = false; i.dispatchEvent(new Event('change')); }); await H.settle(p);
    C.check('…a switch off: crew_kinds({ best: false })', (await calls(p, 'crew_kinds')).some(x => x.p_kinds && x.p_kinds.best === false));
    await p.evaluate(() => document.querySelector('#hist-overlay .acct-seg [data-ans="no"]').click()); await H.settle(p);
    C.check('…No: crew_answer("no"), the switches hide, the composer goes', (await calls(p, 'crew_answer')).some(x => x.p_answer === 'no')
      && await p.evaluate(() => document.querySelector('#hist-overlay .cr-sws').hidden && !document.querySelector('.cr-comp')));
    await p.evaluate(() => closeHistorySheet());
    // the account sheet's door, and the guide
    await p.evaluate(() => openAccount()); await H.settle(p);
    // ONE row, named What the crew sees (round 7, 2026-10-25, "78"): this bell has no Lounge, so the row sits in the main list; with the Lounge it is the Profile group's (lounge.js).
    const rows78 = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .hrow .hrow-v')].map(x => x.textContent.trim()));
    C.check('the account sheet has ONE crew row, "What the crew sees", and nothing is called Crew and the Bell', !!(await p.$('#acct-crew')) && rows78.filter(x => /crew/i.test(x)).join('|') === 'What the crew sees' && !/Crew and the Bell/.test(rows78.join('|')), JSON.stringify(rows78));
    await p.evaluate(() => document.getElementById('acct-crew').click()); await H.settle(p);
    C.check('…it opens the settings, titled What the crew sees, with ‹ Back to the account', await p.evaluate(() => document.querySelector('#hist-overlay .readiness-title').textContent === 'What the crew sees' && !!document.querySelector('#hist-overlay .sheet-back')));
    C.check('…its switches say "What the crew sees about you. Turn any of them off." (it is what the crew sees, never what rings the phone)', await p.evaluate(() => {
      const n = document.querySelector('#hist-overlay .cr-sws .cr-note'); return !!n && n.textContent === 'What the crew sees about you. Turn any of them off.' && !/Crew and the Bell|What rings/.test(document.querySelector('#hist-overlay').textContent);
    }));
    await p.evaluate(() => closeHistorySheet());
    const g = await p.evaluate(() => buildAppGuideCards());
    C.check('the guide: a Crew card naming its controls, and Crew among the tabs', /<strong>Crew<\/strong> is the crew/.test(g) && /Share something with the crew/.test(g) && /Tell the crew/.test(g) && /a Join the crew button waits for you under the Bell/.test(g));
    C.check('…and it names the real controls: What the crew sees (not Crew and the Bell, not "of you"), In the crew › beside the numbers, and no word of a foot row', /tap your initials, then <strong>What the crew sees<\/strong>/.test(g) && !/Crew and the Bell/.test(g) && !/sees of you/.test(g)
      && /In the crew, at the top right, lists everyone who is in it/.test(g) && !/just below/.test(g));
    C.check('…and it says like (the heart under a post, to like it), not Kudos, and never Ring it', /Tap the heart under a post or a win to like it/.test(g) && !/kudos/i.test(g) && !/Ring it/.test(g));
    // never synced
    const synced = await p.evaluate(() => Object.keys(_snapshot()).filter(k => /crewcache|crewseen/.test(k)));
    C.check('the Bell\'s copy and the seen post never sync', synced.length === 0 && !!(await p.evaluate(id => localStorage.getItem(id + '_crewcache'), H.ID)), JSON.stringify(synced));
    C.check('no page errors (the first visit)', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // 5. an athlete Amir ticked under 13: reads only
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', under13: true, can_post: false } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const u = await p.evaluate(() => ({ ask: !!document.querySelector('#crew-ask'), comp: !!document.querySelector('.cr-comp'), quiet: document.getElementById('crew-body').innerText,
      kd: !document.querySelector('#crew-body .cr-react button'), tell: [...document.querySelectorAll('.complete-crew[data-day]')].every(x => x.hidden) }));
    C.check('under 13: no question, no composer, "Posting is off", no Like, no Tell the crew', !u.ask && !u.comp && /Posting is off for your account/.test(u.quiet) && u.kd && u.tell, JSON.stringify(Object.assign({}, u, { quiet: '' })));
    C.check('…and the join offer stays shut for them (they cannot join)', await p.evaluate(() => { crewLikeAsk(); return document.getElementById('aaToast').hidden; }));
    await ctx.close();
  }
  // 6. a narrow phone and dark mode: five tabs fit, nothing scrolls sideways
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true }, opts: { w: 320, h: 640, dark: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const n = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth,
      // redesign stage 1 (2026-12-08): the bar is a pill; the ACTIVE tab shows its label, the others their icon only, their label kept as clipped text for a screen reader
      tabs: [...document.querySelectorAll('#global-tabs .nav-item')].map(b => { const r = b.getBoundingClientRect(), l = b.querySelector('.nav-label'); const named = !!l && l.textContent.trim().length > 0;
        return named && r.left >= -1 && r.right <= innerWidth + 1 && r.width >= 44 && r.height >= 44 && (!b.classList.contains('active') || l.scrollWidth <= l.clientWidth + 1); }),
      active: (document.querySelector('#global-tabs .nav-item.active') || {}).dataset ? document.querySelector('#global-tabs .nav-item.active').dataset.tab : null }));
    C.check('320 px, dark: five tabs inside the screen, each at least 44 px and named, the active (Crew) label whole, no sideways scroll', n.tabs.length === 5 && n.tabs.every(Boolean) && n.active === 'crew' && n.sw <= n.w, JSON.stringify(n));
    C.check('…no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // 7. the emoji beside the Like (stage82): drawn only while the server hands over the list
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true }, bell: Object.assign(bell({ answer: 'yes', can_post: true }), { emoji: ['🔥', '💪', '👏', '😍'] }) });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    // Round 10 (2026-11-20, "go with your picks", ideas 112 and 113): a post carries ONE heart where the Like and its four reactions sat. The four wait behind
    // a long-press or the phone's context menu, so each check below opens them the way a person would: a contextmenu event on the heart.
    const R6 = `[data-id="${PHOTO}"] .cr-react`;
    const ctxMenu = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) : null; }, sel);
    const quiet = await p.evaluate(s => { const r = document.querySelector(s), h = r.querySelector('.cr-ht'); return { mode: r.dataset.mode, kinds: [...r.children].map(b => b.className), em: r.querySelectorAll('.cr-em').length, kd: r.querySelectorAll('.cr-kd').length,
      aria: h.getAttribute('aria-label'), pressed: h.getAttribute('aria-pressed'), menu: r.classList.contains('is-menu'), door: !!h.getAttribute('oncontextmenu') }; }, R6);
    C.check('with the list, a post carries ONE empty heart, not five chips, with a long-press / right-click door behind it', quiet.mode === 'heart' && quiet.kinds.length === 1 && quiet.kinds[0] === 'cr-ht' && quiet.em === 0 && quiet.kd === 0
      && /^Like this/.test(quiet.aria) && quiet.pressed === 'false' && !quiet.menu && quiet.door, JSON.stringify(quiet));
    await ctxMenu(R6 + ' .cr-ht'); await H.settle(p);
    const row = await p.evaluate(s => {
      const r = document.querySelector(s);
      return { kinds: [...r.children].map(b => b.className), chips: [...r.querySelectorAll('.cr-em[data-em]')].map(b => b.dataset.em).join(''), menu: r.classList.contains('is-menu'),
               icons: [...r.querySelectorAll('.cr-em i svg')].length, noChar: !/[\u{1F525}\u{1F4AA}\u{1F44F}\u{1F60D}]/u.test(r.textContent),
               labels: [...r.querySelectorAll('.cr-em[data-em]')].map(b => b.getAttribute('aria-label')).join('|'),
               iconPx: [...r.querySelectorAll('.cr-em i svg')].map(x => Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)).join(','),
               like: r.querySelector('.cr-kd').textContent.trim(), wide: r.scrollWidth <= r.clientWidth + 1 };
    }, R6);
    C.check('a long-press (the context menu) opens the Like and the four reactions, in order, with a ✕ at the end', row.menu && row.chips === '🔥💪👏😍' && row.kinds[0] === 'cr-kd' && row.kinds.length === 6 && row.kinds[5] === 'cr-fold', JSON.stringify(row));
    // 79 A, Line Icons (round 7, 2026-10-25): the server still sends and stores the characters; the app DRAWS each as a line icon and SAYS it as a word
    C.check('…each is a line icon of about 20 px, and none of the phone\'s own emoji is on the row', row.icons === 4 && row.noChar && row.iconPx === '20x20,20x20,20x20,20x20', JSON.stringify([row.icons, row.noChar, row.iconPx]));
    C.check('…and every label says the WORD: Send Fire, Send Strong, Send Well done, Send Love it', row.labels === 'Send Fire|Send Strong|Send Well done|Send Love it', row.labels);
    C.check('…the 👏 is confetti, never the clapping hands the Cheer owns', await p.evaluate(() => {
      const clap = (document.createRange().createContextualFragment(CLAP_SVG).querySelector('path') || {}).getAttribute('d');
      const svgs = [...document.querySelectorAll('#crew-body .cr-post .cr-em[data-em] svg path')].map(x => x.getAttribute('d'));
      return svgs.length >= 4 && !svgs.includes(clap) && new Set(svgs).size >= 4;
    }));
    C.check('…and the menu does not scroll sideways at 390 px', row.wide, JSON.stringify(row));
    await p.evaluate(s => [...document.querySelectorAll(s + ' .cr-em')].find(b => b.dataset.em === '🔥').click(), R6);
    await H.settle(p);
    // what is on the 6 am post's row, as the athlete sees it: the buttons in order ('like' for the heart, each emoji, '+' for the ✕), which are pressed, and whether the menu is open
    const rowOf = () => p.evaluate(s => {
      const r = document.querySelector(s);
      return { btns: [...r.querySelectorAll('button')].map(b => b.dataset.em || 'like').join(','), pressed: [...r.querySelectorAll('[aria-pressed="true"]')].map(b => b.dataset.em || 'like').join(','), menu: r.classList.contains('is-menu') };
    }, R6);
    const clickOn = em => p.evaluate(([s, e]) => [...document.querySelectorAll(s + ' button')].find(b => (b.dataset.em || 'like') === e).click(), [R6, em]);
    const after = await rowOf();
    const sent = await calls(p, 'crew_kudos');
    C.check('choosing 🔥 in the menu sends it and marks it', after.pressed === '🔥' && sent.some(x => x.p_emoji === '🔥' && x.p_on === true), JSON.stringify([after, sent]));
    // Amir, 2026-10-20, on the live app: "if under another post i have chose to send a fire emote or like, why is all my other
    // emotes opened? just show the fire and a + so i can change". Since round 10 the answer is one heart that wears the 🔥 itself.
    C.check('…and the menu closes: the row is just the one heart, wearing the 🔥', after.btns === '🔥' && !after.menu, JSON.stringify(after));
    C.check('…that heart keeps its label "Fire sent. Tap to take it back", draws the icon in the green (never the clay of a Like), and is not a ＋ or a Like chip', await p.evaluate(s => {
      const r = document.querySelector(s), pick = r.querySelector('.cr-ht.is-on.is-em');
      if (!pick || r.querySelector('.cr-plus') || r.querySelector('.cr-kd')) return false;
      const c = getComputedStyle(pick), sv = pick.querySelector('i svg');
      return !!sv && c.color !== 'rgb(255, 165, 82)' && getComputedStyle(sv).color === c.color && pick.getAttribute('aria-label').indexOf('Fire sent. Tap to take it back') === 0;
    }, R6));
    // the long-press opens the whole menu, his pick marked
    await ctxMenu(R6 + ' .cr-ht'); await H.settle(p);
    const menu = await rowOf();
    C.check('…a long-press opens the whole menu with his 🔥 marked, and a ✕ at the end', menu.btns === 'like,🔥,💪,👏,😍,+' && menu.pressed === '🔥' && menu.menu, JSON.stringify(menu));
    // the ✕ puts the menu away again and does not touch what he chose (no write to the server)
    const writesBefore = (await calls(p, 'crew_kudos')).length;
    await p.evaluate(s => [...document.querySelectorAll(s + ' button')].find(b => b.classList.contains('cr-fold')).click(), R6);
    await H.settle(p);
    const folded = await rowOf();
    C.check('…the ✕ closes it again: the one heart, still the 🔥, nothing written', folded.btns === '🔥' && folded.pressed === '🔥' && !folded.menu && (await calls(p, 'crew_kudos')).length === writesBefore, JSON.stringify(folded));
    // a menu the long-press opened lasts for this visit: leave Crew and come back and it is closed
    await ctxMenu(R6 + ' .cr-ht'); await H.settle(p);
    await p.evaluate(() => goTo('home')); await H.settle(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('…and leaving Crew closes it too', (await rowOf()).btns === '🔥', JSON.stringify(await rowOf()));
    await ctxMenu(R6 + ' .cr-ht'); await H.settle(p);
    // choosing another swaps it, and the row closes again on the new pick
    await clickOn('💪'); await H.settle(p);
    const swapped = await rowOf();
    C.check('…choosing another swaps it and closes again: the one heart now wears the 💪', swapped.btns === '💪' && swapped.pressed === '💪' && !swapped.menu
      && (await calls(p, 'crew_kudos')).some(x => x.p_emoji === '💪' && x.p_on === true), JSON.stringify(swapped));
    // the photo, opened: the viewer keeps the whole row (Like, four, and the ＋ after a choice): the chip he chose is the bright one on the dark ground, with its count readable, and the ＋ does not outshine it
    await p.evaluate(id => openCrewPhoto(id), PHOTO); await H.settle(p);
    const viewer = await p.evaluate(() => {
      const v = document.getElementById('crew-viewer'), pick = v.querySelector('.cr-em[aria-pressed="true"]'), plus = v.querySelector('.cr-plus');
      if (!pick || !plus) return null;
      const cs = el => getComputedStyle(el);
      return { pickBg: cs(pick).backgroundColor, pickCount: cs(pick.querySelector('b')).color, plusBg: cs(plus).backgroundColor };
    });
    C.check('…and in the dark photo viewer (it keeps its own row) his pick is the bright chip, its count in dark ink on it (redesign stage 1: ink, not the old green), the ＋ quiet',
      viewer && viewer.pickBg === 'rgb(255, 255, 255)' && viewer.pickCount === 'rgb(23, 23, 28)' && viewer.plusBg !== 'rgb(255, 255, 255)', JSON.stringify(viewer));
    await p.evaluate(() => closeCrewPhoto());
    // taking it back (open the menu, tap the marked one) leaves the empty heart
    await ctxMenu(R6 + ' .cr-ht'); await H.settle(p);
    await clickOn('💪'); await H.settle(p);
    const back = await rowOf();
    C.check('…taking it back leaves the one empty heart again', back.btns === 'like' && back.pressed === '' && !back.menu && (await calls(p, 'crew_kudos')).some(x => x.p_on === false), JSON.stringify(back));
    // 79: in the dark photo viewer the icons are white, like the words beside them
    await p.evaluate(id => openCrewPhoto(id), PHOTO); await H.settle(p);
    C.check('…and in the photo viewer the four icons are white like the text, on the dark ground', await p.evaluate(() => {
      const chips = [...document.querySelectorAll('#crew-viewer .cr-em[data-em]')];
      return chips.length === 4 && chips.every(b => { const s = b.querySelector('svg'); return !!s && getComputedStyle(s).color === 'rgb(255, 255, 255)' && getComputedStyle(b).color === 'rgb(255, 255, 255)'; });
    }));
    await p.evaluate(() => closeCrewPhoto());
    // a moment line carries ONE heart at its right end with the count beside it, and the four behind a long-press (Quiet Lines, 112). Before round 10 this was the Like and a ＋.
    C.check('a moment line: one slim row, one heart at its right end, no chips and no ＋', await p.evaluate(() => {
      const l = document.querySelector('#crew-body .cr-line'), r = l && l.querySelector('.cr-react');
      return !!l && l.classList.contains('cr-slim') && !!r && r.dataset.mode === 'heart' && r.dataset.count === '1' && !!r.querySelector('.cr-ht') && !r.querySelector('.cr-em') && !r.querySelector('.cr-plus') && !r.querySelector('.cr-kd')
        && l.parentElement.classList.contains('cr-lines');
    }));
    // a post is the same: one heart, and every reaction waits behind the long-press
    C.check('…and a post is the same: one heart, no chips, no ＋', await p.evaluate(() => {
      const r = document.querySelector('#crew-body .cr-post .cr-react');
      return !!r && !!r.querySelector('.cr-ht') && !r.querySelector('.cr-em') && !r.querySelector('.cr-plus');
    }));
    await ctxMenu('#crew-body .cr-line .cr-react .cr-ht');
    await H.settle(p);
    C.check('…a long-press on the line\'s heart opens the four in place, under the row, with the ✕ and no ＋', await p.evaluate(() => {
      const r = document.querySelector('#crew-body .cr-line .cr-react');
      return !!r && r.classList.contains('is-menu') && r.querySelectorAll('.cr-em').length === 4 && !r.querySelector('.cr-plus') && !!r.querySelector('.cr-fold');
    }));
    await p.evaluate(() => document.querySelector('#crew-body .cr-line .cr-react .cr-em').click());
    await H.settle(p);
    C.check('a Bell line takes one too: its heart wears the reaction', await p.evaluate(() => !!document.querySelector('#crew-body .cr-line .cr-react .cr-ht.is-on.is-em[aria-pressed="true"]')));
    // Amir, 2026-10-20: "it should close after you choosed", then "just show the fire and a + so i can change". Now: the heart, with the count.
    C.check('…and the menu CLOSES on the choice: just his heart, the count 1 beside it, no ＋ and no Like chip', await p.evaluate(() => {
      const r = document.querySelector('#crew-body .cr-line .cr-react');
      const b = [...r.querySelectorAll('button')];
      return b.length === 1 && b[0].getAttribute('aria-pressed') === 'true' && b[0].textContent.trim() === '1' && !r.classList.contains('is-menu') && !r.querySelector('.cr-kd') && !r.querySelector('.cr-plus');
    }), await p.evaluate(() => document.querySelector('#crew-body .cr-line .cr-react').textContent.replace(/\s+/g, ' ')));
    await p.evaluate(() => document.querySelector('#crew-body .cr-line .cr-react .cr-ht.is-on').click());
    await H.settle(p);
    C.check('…and a tap on it takes it back: the empty heart, no count', await p.evaluate(() => {
      const r = document.querySelector('#crew-body .cr-line .cr-react'), b = [...r.querySelectorAll('button')];
      return b.length === 1 && b[0].getAttribute('aria-pressed') === 'false' && !b[0].classList.contains('is-on') && b[0].textContent.trim() === '' && !r.querySelector('.cr-em');
    }), await p.evaluate(() => document.querySelector('#crew-body .cr-line .cr-react').textContent.replace(/\s+/g, ' ')));
    C.check('no page errors (the emoji row)', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // 8. a server without stage82: no list, so the Like alone
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('without the list (no stage82) the row is the heart alone: nothing to open, so no long-press door', await p.evaluate(() => !document.querySelector('#crew-body .cr-em') && !!document.querySelector('#crew-body .cr-react .cr-ht')
      && [...document.querySelectorAll('#crew-body .cr-react .cr-ht')].every(b => !b.getAttribute('oncontextmenu'))));
    await ctx.close();
  }
  // 9. not joined: every chip offers to join, and under 13 none of them does anything
  {
    const { ctx, p } = await open(browser, { me: { answer: null, can_post: false }, bell: Object.assign(bell({ answer: null, can_post: false }), { emoji: ['🔥', '💪', '👏', '😍'] }) });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('not joined: every heart on a post and a line is tappable and offers to join', await p.evaluate(() => {
      const h = [...document.querySelectorAll('#crew-body .cr-post .cr-react .cr-ht, #crew-body .cr-line .cr-react .cr-ht')];
      return h.length >= 3 && h.every(b => !b.disabled && /crewLikeAsk/.test(b.getAttribute('onclick') || ''));
    }));
    // there is nothing for them to long-press: the four reactions never open, so a context menu on the line's heart changes nothing
    C.check('…and there is no menu for them: a long-press (context menu) on a heart opens no four chips', await p.evaluate(() => {
      const h = document.querySelector('#crew-body .cr-line .cr-react .cr-ht');
      h.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      return !document.querySelector('#crew-body .cr-em') && !document.querySelector('#crew-body .cr-react.is-menu');
    }));
    await p.evaluate(() => document.querySelector('#crew-body .cr-post .cr-react .cr-ht').click());
    await H.settle(p);
    C.check('…tapping one says to join first', await p.evaluate(() => !document.getElementById('aaToast').hidden) && !(await calls(p, 'crew_kudos')).length);
    await ctx.close();
  }
  {
    const b13 = Object.assign(bell({ answer: 'yes', under13: true, can_post: false }), { emoji: ['🔥', '💪', '👏', '😍'] });
    b13.items[2].kudos = { n: 3, like: 1, mine: false, emoji: null, names: ['Mina S.', 'Sara T.'], by: { '🔥': 2 } };
    const { ctx, p } = await open(browser, { me: { answer: 'yes', under13: true, can_post: false }, bell: b13 });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    // A RECEIPT, never a dead button (2026-10-20): an account with reactions off sees what people gave and nothing to press.
    C.check('under 13: no buttons on the row at all, only what people gave', await p.evaluate(() =>
      !document.querySelector('#crew-body .cr-react button')
      && [...document.querySelectorAll('#crew-body .cr-react .is-tally')].length > 0));
    C.check('…and nothing on it is in the tab order or says "0 people"', await p.evaluate(() =>
      !document.querySelector('#crew-body .cr-react [disabled]')
      && !/0 people/.test(document.querySelector('#crew-body').innerHTML)));
    // round 10 (2026-11-20): the receipt is one heart tally, never a button, that says the number to a screen reader. (Before, it listed each reaction as an icon with "Fire, 2".)
    const rc = await p.evaluate(id => { const s = document.querySelector('[data-id="' + id + '"] .cr-react span.cr-ht.is-tally'); return s ? { tag: s.tagName, role: s.getAttribute('role'), label: s.getAttribute('aria-label'), svg: !!s.querySelector('svg'), noChar: !/[\u{1F525}\u{1F4AA}\u{1F44F}\u{1F60D}]/u.test(s.textContent), em: !!document.querySelector('#crew-body .cr-react .cr-em') } : null; }, PHOTO);
    C.check('…and the receipt is one heart tally (a span, role img) saying "3 liked", with no reaction chips and no emoji character', !!rc && rc.tag === 'SPAN' && rc.role === 'img' && rc.label === '3 liked' && rc.svg && rc.noChar && !rc.em, JSON.stringify(rc));
    await ctx.close();
  }

  // 10. a slow connection: nothing is asked for unless Crew is opened, and a photo is downloaded once (Amir, 2026-10-19)
  {
    const b = Object.assign(bell({ answer: 'yes', can_post: true }), { emoji: ['🔥', '💪', '👏', '😍'], etag: 'tag-A' });
    const { ctx, p } = await open(browser, { bell: b, seed: { _crewcache: Object.assign({}, b, { at: new Date().toISOString() }) } });
    await waitTab(p);
    await clock(p, 2700);   // the clock: past the first look (2.5 s after boot): with a copy on the phone it must ask for nothing
    C.check('with a copy on the phone, opening the app asks the server for nothing', (await calls(p, 'get_bell_if_new')).length === 0 && (await calls(p, 'get_bell')).length === 0,
      JSON.stringify(await p.evaluate(() => (window.__STUB.calls || []).filter(c => /get_bell/.test(c)))));
    C.check('…and the Crew tab is still there, from that copy', (await tabs(p)).includes('crew'));
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const asked = await calls(p, 'get_bell_if_new');
    C.check('opening Crew asks once, with the hash of the copy', asked.length === 1 && asked[0].p_etag === 'tag-A', JSON.stringify(asked));
    C.check('…and an unchanged feed sends nothing back: the copy stands', await p.evaluate(() => BELL && BELL.etag === 'tag-A' && !!document.querySelector('#crew-body .cr-post')));
    await p.evaluate(() => { goTo('home'); goTo('crew'); }); await H.settle(p);
    C.check('…going back in within 20 seconds asks nothing again', (await calls(p, 'get_bell_if_new')).length === 1);
    // the photo: downloaded once, then kept on the phone
    await p.evaluate(() => document.querySelector('.cr-ph').scrollIntoView()); await H.until(p, () => { const b = document.querySelector('.cr-ph'); return b.classList.contains('is-in') && /^blob:/.test(b.querySelector('img').getAttribute('src') || ''); });
    await H.until(p, async () => (await (await caches.open('crew-photos-v1')).keys()).length > 0);   // the copy is written after the photo shows
    C.check('the photo is downloaded on the first look', (await calls(p, 'crew_photo')).length === 1);
    const kept = await p.evaluate(async () => { const c = await caches.open('crew-photos-v1'); return (await c.keys()).length; });
    C.check('…and kept on the phone (Cache Storage, not memory)', kept === 1, String(kept));
    await ctx.close();
  }
  {
    // the same phone, opened again (a reload keeps Cache Storage, as closing and opening the app does)
    const b = Object.assign(bell({ answer: 'yes', can_post: true }), { emoji: ['🔥'], etag: 'tag-A' });
    const { ctx, p } = await open(browser, { bell: b, seed: { _crewcache: Object.assign({}, b, { at: new Date().toISOString() }) } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    await p.evaluate(() => document.querySelector('.cr-ph').scrollIntoView()); await H.until(p, () => { const b = document.querySelector('.cr-ph'); return b.classList.contains('is-in') && /^blob:/.test(b.querySelector('img').getAttribute('src') || ''); });
    await H.until(p, async () => (await (await caches.open('crew-photos-v1')).keys()).length > 0);   // kept on the phone before the reload
    C.check('the first look downloads the photo', (await calls(p, 'crew_photo')).length === 1);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    await p.evaluate(() => document.querySelector('.cr-ph').scrollIntoView()); await H.until(p, () => { const b = document.querySelector('.cr-ph'); return b.classList.contains('is-in') && /^blob:/.test(b.querySelector('img').getAttribute('src') || ''); });
    const shown = await p.evaluate(() => { const b2 = document.querySelector('.cr-ph'); return b2.classList.contains('is-in') && (b2.querySelector('img').getAttribute('src') || '').slice(0, 5); });
    C.check('after closing and opening the app the photo comes off the phone, nothing is downloaded', shown === 'blob:' && (await calls(p, 'crew_photo')).length === 0,
      JSON.stringify([shown, (await calls(p, 'crew_photo')).length]));
    await ctx.close();
  }
  {
    // a server without stage83: the app learns once and asks the plain feed from then on
    const { ctx, p } = await open(browser, { bell: bell({ answer: 'yes', can_post: true }), stub: { ifNewMissing: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('without stage83 the app falls back to get_bell and still draws the feed', (await calls(p, 'get_bell')).length >= 1 && await p.evaluate(() => !!document.querySelector('#crew-body .cr-post')));
    await ctx.close();
  }
  {
    // Crew is LIVE while it is on the screen (Amir, 2026-10-20: "the crew doesnt update automatically, it needs to be closed from the
    // background and reopened"). A tick asks again, coming back from the background asks at once, a hidden app asks nothing, and only
    // a feed that really changed is redrawn.
    const b = Object.assign(bell({ answer: 'yes', can_post: true }), { emoji: ['🔥'] });
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const asked = async () => (await calls(p, 'get_bell_if_new')).length + (await calls(p, 'get_bell')).length;
    const n0 = await asked();
    await p.evaluate(() => { crewLive(); }); await H.settle(p);
    C.check('live: asked a moment ago, so the tick asks nothing', (await asked()) === n0, String(n0));
    // 25 seconds later: an unchanged crew answers "same" and the screen is NOT rebuilt (a marker on the feed survives)
    await p.evaluate(() => { document.querySelector('#crew-body').setAttribute('data-mark', 'kept'); _bellAt = Date.now() - 25000; crewLive(); }); await H.settle(p);
    C.check('live: 25 seconds on, the tick asks again', (await asked()) === n0 + 1, String(await asked()));
    C.check('…and a crew that did not change is not redrawn under a thumb', await p.evaluate(() => document.querySelector('#crew-body').getAttribute('data-mark') === 'kept' && !!document.querySelector('#crew-body .cr-post')));
    // someone posts: the next tick brings it to the screen with no tap
    await p.evaluate(() => {
      window.__STUB.bell.items.splice(1, 0, { t: 'post', id: '99999999-0000-4000-8000-000000000001', who: 'Mina S.', me: false, amir: false, kind: 'post', body: 'Fresh from the gym.', photo: false, at: new Date().toISOString(), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] } });
      _bellAt = Date.now() - 25000; crewLive();
    }); await H.settle(p);
    C.check('live: a new post appears on the open screen, with no tap and no reopening', await p.evaluate(() => /Fresh from the gym/.test(document.querySelector('#crew-body').textContent)));
    // the app is in the background: nothing is asked; in front again: it asks at once
    const n1 = await asked();
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); _bellAt = Date.now() - 60000; crewLive(); }); await H.settle(p);
    C.check('live: an app in the background asks nothing', (await asked()) === n1, String(await asked()));
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); await H.settle(p);
    C.check('live: coming back to the app asks at once', (await asked()) === n1 + 1, String(await asked()));
    // the board moves too, and only a changed board is redrawn
    const bd = await p.evaluate(() => { _boardAt = 0; return (CREW_BOARD || []).length; });
    await p.evaluate(() => { window.__STUB.crewBoard = [{ pos: 1, who: 'Mina S.', points: 900, level: 5, is_me: false }, { pos: 2, who: 'Alex R.', points: 400, level: 19, is_me: true }]; _boardAt = Date.now() - 60000; crewLive(); });
    await H.settle(p);
    C.check('live: the board follows (it is asked every minute at most)', await p.evaluate(() => /900/.test(document.querySelector('#crew-race').textContent)), String(bd));
    C.check('…and the tick on the Crew screen of a hidden tab or another screen asks nothing', await p.evaluate(() => { goTo('home'); const n = (window.__STUB.params || []).length; _bellAt = 0; _boardAt = 0; crewLive(); return (window.__STUB.params || []).length === n; }));
    C.check('…no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // ── The Monthly Open (stage85): one card above the Bell, a board Amir fills, one door to WhatsApp ──────────────────────
  const OPEN = (o = {}) => Object.assign({
    id: 'aaaaaaaa-0000-4000-8000-000000000084', title: 'Wall Sit', how: 'Back to the wall, knees at 90. Send me the clip.',
    unit: 'seconds', better: 'high',
    board: [{ who: 'Reza K.', value: 120, place: 1, me: false }, { who: 'Alex R.', value: 95, place: 2, me: true }],
    mine: { value: 95, day: iso(now).slice(0, 10) } }, o);
  const openCrew = async (p) => { await waitTab(p); await p.evaluate(() => goTo('crew')); await H.settle(p); };
  {
    const b = bell({ answer: 'yes', can_post: true });
    b.open = OPEN();
    const { ctx, p } = await open(browser, { bell: b });
    await openCrew(p);
    const o = await p.evaluate(() => {
      const c = document.querySelector('#screen-crew .cr-open');
      if (!c) return null;
      const y = sel => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
      return { title: c.querySelector('h3').textContent, how: (c.querySelector('.cr-o-how') || {}).textContent || '',
        rows: [...c.querySelectorAll('.cr-ot')].map(r => [r.querySelector('.n').textContent, r.querySelector('.v').textContent, r.classList.contains('me')]),
        mine: (c.querySelector('.cr-o-mine') || {}).textContent || '', go: c.querySelector('.cr-o-go').textContent,
        href: c.querySelector('.cr-o-go').getAttribute('href'), more: !!c.querySelector('.cr-sc-more'), inStrip: !!c.closest('#crew-strip'),
        above: [y('.cr-open'), y('#screen-crew .cr-comp')], text: c.innerText };
    });
    C.check('the Open: one card of the strip, headed The Open · Wall Sit, with Amir\'s words', !!o && o.inStrip && o.title === 'The Open · Wall Sit' && /knees at 90/.test(o.how), JSON.stringify(o && [o.title, o.inStrip]));
    C.check('…the best results as tiles ranked by the result, with the unit and your own as You', !!o && JSON.stringify(o.rows) === JSON.stringify([['Reza K.', '120 seconds', false], ['You', '95 seconds', true]]), JSON.stringify(o && o.rows));
    C.check('…your own result is named under it', !!o && /Your result: 95 seconds/.test(o.mine), o && o.mine);
    C.check('…and the one door is WhatsApp, drafting the challenge', !!o && o.go === 'Send a better one' && /wa\.me|whatsapp/.test(o.href) && /Wall%20Sit|Wall\+Sit|Wall Sit/.test(decodeURI(o.href)), o && [o.go, o.href].join(' '));
    C.check('…it sits above the composer (in the strip, under Today\'s faces)', !!o && o.above[0] < o.above[1], JSON.stringify(o && o.above));
    C.check('…no weight and no kg on the card', !!o && !/\bkg\b/i.test(o.text));
    C.check('…no page errors', !p.errs.length, p.errs.join(' | '));
    await p.screenshot({ path: require('path').join(H.outDir(), 'crew-open-390.png') }).catch(() => {});
    await ctx.close();
  }
  {
    // nobody has a result yet, and the athlete has none of their own
    const b = bell({ answer: 'yes', can_post: true });
    b.open = OPEN({ board: [], mine: null });
    const { ctx, p } = await open(browser, { bell: b });
    await openCrew(p);
    const o = await p.evaluate(() => { const c = document.querySelector('#screen-crew .cr-open'); return c ? { none: !!c.querySelector('.cr-o-none'), txt: c.innerText, go: c.querySelector('.cr-o-go').textContent } : null; });
    C.check('the Open with no results: it says so and asks for the first', !!o && o.none && /Be first/.test(o.txt) && o.go === 'Send Amir your result', JSON.stringify(o && [o.none, o.go]));
    await ctx.close();
  }
  {
    // they have not joined, so they are not on the board: their own result still shows, from `mine`
    const b = bell({ answer: 'no' });
    b.open = OPEN({ board: [{ who: 'Reza K.', value: 120, place: 1, me: false }], mine: { value: 80, day: iso(now).slice(0, 10) } });
    const { ctx, p } = await open(browser, { bell: b });
    await openCrew(p);
    const o = await p.evaluate(() => { const c = document.querySelector('#screen-crew .cr-open'); return c ? { mine: (c.querySelector('.cr-o-mine') || {}).textContent || '', rows: c.querySelectorAll('.cr-ot').length } : null; });
    C.check('not in the crew: the board is the members’, and your own result still shows under it', !!o && o.rows === 1 && /Your result: 80 seconds/.test(o.mine), JSON.stringify(o));
    await ctx.close();
  }
  {
    // a long board: the four best as tiles, All 9 (a sheet with every row), and your own result named even when it is outside them
    const board = [];
    for (let i = 1; i <= 9; i++) board.push({ who: 'Athlete ' + i, value: 200 - i * 10, place: i, me: i === 8 });
    const b = bell({ answer: 'yes', can_post: true });
    b.open = OPEN({ board, mine: { value: 130, day: iso(now).slice(0, 10) } });
    const { ctx, p } = await open(browser, { bell: b });
    await openCrew(p);
    const first = await p.evaluate(() => ({ n: document.querySelectorAll('#screen-crew .cr-ot').length,
      mine: (document.querySelector('#screen-crew .cr-o-mine') || {}).textContent || '', more: (document.querySelector('.cr-open .cr-sc-more') || {}).textContent || '' }));
    C.check('a long board: four tiles, your own result named under them, and All 9', first.n === 4 && /Your result: 120 seconds/.test(first.mine) && /All 9/.test(first.more), JSON.stringify(first));
    await p.evaluate(() => crewOpenAll()); await H.settle(p);
    const all = await p.evaluate(() => ({ n: document.querySelectorAll('#hist-overlay .ol-r').length, me: !!document.querySelector('#hist-overlay .ol-r.me'), on: document.getElementById('hist-overlay').classList.contains('visible') }));
    C.check('…All 9 opens a sheet with every row, yours marked', all.on && all.n === 9 && all.me, JSON.stringify(all));
    const fit = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth + 1 }));
    C.check('…no sideways scroll', !fit.wide);
    await ctx.close();
  }
  {
    // a server without stage85 (or no challenge set): no card at all, and the rest of Crew is untouched
    for (const [what, open_] of [['a server without stage85', undefined], ['no challenge set', null]]) {
      const b = bell({ answer: 'yes', can_post: true });
      if (open_ !== undefined) b.open = open_;
      const { ctx, p } = await open(browser, { bell: b });
      await openCrew(p);
      const o = await p.evaluate(() => ({ card: !!document.querySelector('.cr-open'), feed: !!document.querySelector('#crew-body .cr-post'), board: !!document.querySelector('#crew-race') }));
      C.check(`${what}: no Open card, and the feed and the board are as they were`, !o.card && o.feed && o.board, JSON.stringify(o));
      C.check(`${what}: no page errors`, !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
  }
  {
    // 320 px and dark mode
    const b = bell({ answer: 'yes', can_post: true });
    b.open = OPEN();
    const { ctx, p } = await open(browser, { bell: b, opts: { w: 320 } });
    await openCrew(p);
    await p.evaluate(() => document.querySelector('.cr-open').scrollIntoView({ inline: 'center', block: 'nearest' })); await H.settle(p);
    const fit = await p.evaluate(() => ({ right: Math.max(...[...document.querySelectorAll('.cr-open, .cr-o-go')].map(e => e.getBoundingClientRect().right)), vw: innerWidth, wide: document.documentElement.scrollWidth > innerWidth + 1 }));
    C.check('320 px: the Open card and its button fit', fit.right <= fit.vw && !fit.wide, JSON.stringify(fit));
    await p.evaluate(() => document.body.setAttribute('data-dark', '1')); await H.settle(p);
    const dark = await p.evaluate(() => { const c = document.querySelector('.cr-open'); const bg = getComputedStyle(c).backgroundColor; const ink = getComputedStyle(c.querySelector('h3')).color; return { bg, ink }; });
    C.check('dark mode: the card takes the dark paper and its title the dark ink', dark.bg !== 'rgb(255, 255, 255)' && dark.ink !== 'rgb(23, 23, 28)', JSON.stringify(dark));
    await ctx.close();
  }
  {
    // Asking for the phone (Amir, 2026-10-20): "the person who installs the app, ask for notifications
    // to be turned on", and "if some one joins the crew, again it should ask".
    //
    // ⚠️ What matters here is not that the line appears but that the PHONE'S BOX is never opened by us:
    // the ask is a toast with a button, and the box opens only inside that button's click. A real grant
    // cannot be driven headlessly (that is the point of the feature), so AAPush is stubbed and what is
    // checked is every decision around the tap.
    const b = bell({ answer: 'no', can_post: false });
    const { ctx, p } = await open(browser, { bell: b });
    await H.settle(p);
    // 'off' is "they have not answered the box yet" — the only state worth asking in.
    const stub = (state) => p.evaluate(s => {
      window.__ASKS = [];
      window.AAPush = Object.assign({}, window.AAPush, {
        state: () => s,
        markAsked: () => {},
        enable: () => { window.__ASKS.push('enable'); return Promise.resolve({ ok: true, me: { on: true } }); },
      });
      try { Object.keys(localStorage).filter(k => k.indexOf('aa_push_ask_') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
      const t = document.getElementById('aaToast'); if (t) t.hidden = true;
    }, state);
    const toast = () => p.evaluate(() => {
      const el = document.getElementById('aaToast');
      if (!el || el.hidden) return null;
      const go = el.querySelector('.aa-toast-go'), x = el.querySelector('.aa-toast-x');
      return { text: (el.querySelector('.aa-toast-t') || {}).textContent, action: go && go.textContent, dismiss: x && x.textContent };
    });

    await stub('off');
    const shown = await p.evaluate(() => pushAsk('zz', 'a line about what arrives'));
    let t = await toast();
    C.check('push off: the ask is a toast with a Turn them on button', shown === true && !!t && t.action === 'Turn them on', JSON.stringify(t));
    C.check('…and it waits for them instead of fading (ms: 0)', await p.evaluate(() => new Promise(r => setTimeout(() => r(!document.getElementById('aaToast').hidden), 6300))   /* the clock: aaToast() fades a note after 6 s */));
    C.check('…nothing was sent to the phone until the button is tapped', (await p.evaluate(() => window.__ASKS)).length === 0);
    await p.evaluate(() => document.querySelector('#aaToast .aa-toast-go').click());
    await H.settle(p);
    C.check('…the tap is what calls enable(), so the box opens inside their own gesture',
      (await p.evaluate(() => window.__ASKS)).join() === 'enable');

    // One ask per reason: the same reason again says nothing, a different one may.
    await p.evaluate(() => { document.getElementById('aaToast').hidden = true; });
    C.check('the same reason is never asked twice', (await p.evaluate(() => pushAsk('zz', 'again'))) === false && !(await toast()));
    C.check('a different reason may still ask once', (await p.evaluate(() => pushAsk('zz2', 'another'))) === true);

    // The states where asking is wrong: already on, refused for good, or waiting for the Home Screen.
    for (const s of ['on', 'blocked', 'needs-install', 'unsupported']) {
      await stub(s);
      C.check(`push ${s}: nothing is asked`, (await p.evaluate(() => pushAsk('zz3', 'x'))) === false && !(await toast()));
    }

    // The FOURTH moment (round 7, 2026-10-25, Amir "82 good"): the line under Cheers this week on YOUR OWN page. It is a row, not an ask: it draws only while the phone can take
    // notifications and they are not on, on your own page only, and its tap is pushAsk('cheers') with its button. The phone's box opens inside that button's click and nowhere else.
    const row = (own) => p.evaluate(o => { const h = playerCheersHTML({ cheers: { recent: [] } }, o); return h; }, own);
    for (const s of ['on', 'blocked', 'needs-install', 'unsupported']) {
      await stub(s);
      C.check(`cheers line, push ${s}: nothing is drawn`, (await row(true)) === '');
    }
    await stub('off');
    const mine = await row(true), theirs = await row(false);
    C.check('cheers line, push off: one plain row on YOUR page, "Turn on notifications so the next cheer reaches you"', /Turn on notifications so the next cheer reaches you/.test(mine) && /playerCheersAsk\(\)/.test(mine) && /<h2 class="prog-sec"[^>]*>Cheers this week<\/h2>/.test(mine), mine.slice(0, 140));
    C.check('…and nothing on someone else\'s page', theirs === '');
    C.check('…drawing it asks nothing: no toast, the box shut', !(await toast()) && (await p.evaluate(() => window.__ASKS)).length === 0);
    await p.evaluate(() => playerCheersAsk());
    t = await toast();
    C.check('…its tap puts up the one line with a Turn them on button (reason "cheers"), and still nothing reaches the phone', !!t && t.action === 'Turn them on' && /next cheer reaches you/.test(t.text) && (await p.evaluate(() => window.__ASKS)).length === 0, JSON.stringify(t));
    C.check('…as often as they tap it (their own tap, like First Serve\'s step)', await p.evaluate(() => { document.getElementById('aaToast').hidden = true; playerCheersAsk(); return !document.getElementById('aaToast').hidden; }));
    // logic audit X-9: the button is dead for its first second, so a stray tap meant for what is under it cannot open the one box
    await p.evaluate(() => document.querySelector('#aaToast .aa-toast-go').click());
    await H.settle(p);
    C.check('…a tap in the first second (meant for something else) opens nothing', (await p.evaluate(() => window.__ASKS)).length === 0);
    await p.waitForTimeout(1100);
    await p.evaluate(() => document.querySelector('#aaToast .aa-toast-go').click());
    await H.settle(p);
    C.check('…only the button\'s click calls enable(), once, so the box opens inside their own gesture', (await p.evaluate(() => window.__ASKS)).join() === 'enable');
    const srcP = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'program.html'), 'utf8');
    const cheersSrc = srcP.slice(srcP.indexOf('function playerCheersAskHTML'), srcP.indexOf('function openCheer'));
    C.check('…and the cheers line\'s code never opens the box itself: no requestPermission, no enable(), only pushAsk(\'cheers\')', !/requestPermission|AAPush\.enable|pushTurnOnHere\(/.test(cheersSrc) && /pushAsk\('cheers'/.test(cheersSrc));
    await stub('off');

    // Joining the crew IS the second moment, and the ask replaces the join toast rather than stacking
    // a second one behind it.
    await stub('off');
    await p.evaluate(() => { window.BELL = window.BELL || {}; });
    const joined = await p.evaluate(async () => { await crewAnswer('yes'); return true; });
    t = await toast();
    C.check('joining the crew with the phone off: one toast, and it is the ask',
      joined && !!t && t.action === 'Turn them on' && /crew/i.test(t.text), JSON.stringify(t));

    // With the phone already on, joining says the plain thing and offers nothing.
    await stub('on');
    await p.evaluate(async () => { await crewAnswer('yes'); });
    t = await toast();
    C.check('…and with the phone already on, the plain join toast, no button',
      !!t && !t.action && /crew/i.test(t.text), JSON.stringify(t));
    C.check('no page errors through any of it', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // The install ask is gated on the Home Screen, which on an iPhone is the only place a push works.
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'program.html'), 'utf8');
    const fn = src.slice(src.indexOf('function pushAskOnInstall'), src.indexOf('function pushAskOnInstall') + 600);
    C.check('the install ask asks only when the app is on the Home Screen', /_isStandalone\(\)/.test(fn), fn.slice(0, 120));
    C.check('…and only once per phone', /pushAsked\('install'\)/.test(fn));
    C.check('…and it is wired into boot', /pushAskOnInstall\(\);/.test(src.slice(src.indexOf('initCrewDeepLink();'))));
  }

  // ── 16. THE WEEK FIRST (stage91, 2026-10-20: the audit *The Empty Room*, direction B) ──────────────────────────────────
  // The band at the top, the day's attendance folded to one line, day headings down the feed, the board behind a door, and
  // the room itself on a page. The fixture is its own, so every check above stands on exactly the ground it did before.
  {
    const today = iso(now).slice(0, 10), yday = iso(now - 86400e3).slice(0, 10);
    const b = bell({ answer: 'yes', can_post: true });
    b.week = { members: 6, sessions: 14, held: 3 };
    b.lounge = 1; // the "In the crew" door needs stage96 (redesign stage 7: the old band was a door without it)
    b.crew = [{ who: 'Alex R.', me: true, since: '2026-10-19' }, { who: 'Mina S.', me: false, since: '2026-10-19' },
      { who: 'Reza K.', me: false, since: '2026-10-19' }];
    b.items = b.items.concat([
      { t: 'sess', key: 'sess:' + today, day: today, n: 3, me: true, names: ['Mina S.', 'Reza K.'] },
      { t: 'sess', key: 'sess:' + yday, day: yday, n: 1, me: false, names: ['Mina S.'] },
    ]);
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const s = await p.evaluate(() => ({
      band: (document.querySelector('#crew-body .cr-today') || {}).textContent || '',
      days: [...document.querySelectorAll('#crew-body .cr-day')].map(d => d.textContent).join('|'),
      sess: [...document.querySelectorAll('#crew-body .cr-sess .cr-lw')].map(l => l.textContent.replace(/\s+/g, ' ').trim()),
      sessReact: !!document.querySelector('#crew-body .cr-sess .cr-react'),
      secs: [...document.querySelectorAll('#crew-body .prog-sec')].map(x => x.textContent),
      bandTop: (document.querySelector('#crew-body .cr-today') || {}).offsetTop,
      bellTop: (document.querySelector('#crew-body .cr-comp') || {}).offsetTop,
    }));
    C.check('Today (redesign stage 7): headed Today, with the door to the whole crew and today\'s attendance line', /^Today/.test(s.band) && /In the crew/.test(s.band) && /trained today/.test(s.band), s.band.replace(/\s+/g, ' '));
    C.check('…it is the FIRST thing on the screen, above the Bell', s.bandTop >= 0 && s.bandTop < s.bellTop, s.bandTop + ' < ' + s.bellTop);
    C.check('the day\'s attendance: ONE line a day, the athlete first as You', s.sess[0] === 'You, Mina S. and Reza K. trained today3 sessions', JSON.stringify(s.sess));
    C.check('…yesterday\'s says yesterday, and names only those who trained', s.sess[1] === 'Mina S. trained yesterday1 session', JSON.stringify(s.sess));
    C.check('…and it carries no Like: there is nothing here anyone earned', !s.sessReact);
    C.check('the feed runs under day headings (Today only over the posts and lines of today, which this fixture has; Yesterday under it)', /^Today\|Yesterday/.test(s.days), s.days);
    C.check('the board is the race card (stage120), not Season board', await p.evaluate(() => /The race/.test((document.querySelector('#crew-race h3') || {}).textContent || '')) && !s.secs.join(' ').includes('Season board'), s.secs.join(' | '));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    // 320 px, where the band's numbers and the faces have the least room
    await p.setViewportSize({ width: 320, height: 720 }); await H.settle(p);
    C.check('320 px: nothing on the band runs off the side', await p.evaluate(() => {
      const e = document.querySelector('#crew-body .cr-today');
      return !!e && e.getBoundingClientRect().right <= 320 && document.documentElement.scrollWidth <= 320;
    }));
    await p.setViewportSize({ width: 390, height: 844 }); await H.settle(p);
    // the room, on its own page
    await p.evaluate(() => document.querySelector('#crew-body .cr-th-go').click());
    await H.settle(p);
    const w = await p.evaluate(() => ({
      on: !!document.querySelector('#screen-crewwho.active'),
      title: (document.querySelector('#screen-crewwho .ceil-title') || {}).textContent,
      rows: [...document.querySelectorAll('#crewwho-body .cr-br')].map(r => r.textContent.replace(/\s+/g, ' ').trim()),
      back: !!document.querySelector('#screen-crewwho .nav-back'),
    }));
    C.check('the "In the crew" button opens the list: every member, the athlete as You', w.on && w.title === 'In the crew' && w.rows.length === 3 && /^ARYou/.test(w.rows[0]), JSON.stringify(w.rows));
    C.check('…with the level beside a name, from the board already on this phone', /LV 19/.test(w.rows.join(' ')), w.rows.join(' | '));
    C.check('…and a ← back to Crew', w.back && await p.evaluate(() => { document.querySelector('#screen-crewwho .nav-back').click(); return true; }));
    await H.settle(p);
    C.check('…which lands back on Crew', await p.evaluate(() => !!document.querySelector('#screen-crew.active')));
    await ctx.close();
  }
  // the board behind a door, and the board kept on the phone so it works with no signal
  {
    const b = bell({ answer: 'yes', can_post: true });
    b.week = { members: 6, sessions: 14, held: 3 };
    const long = [];
    for (let i = 1; i <= 8; i++) long.push({ pos: i, who: 'Athlete ' + i, points: 900 - i * 10, level: 5, is_me: i === 7 });
    const { ctx, p } = await open(browser, { bell: b, stub: { crewBoard: long } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const s = await p.evaluate(ID => ({
      rows: [...document.querySelectorAll('#crew-body .cr-rr')].length,
      me: !!document.querySelector('#crew-body .cr-rr.me'),
      door: [...document.querySelectorAll('#crew-body .cr-sc-more')].map(x => x.textContent.replace(/›/, '').trim()),
      asked: (window.__STUB.params || []).filter(x => x[0] === 'crew_board').length,
      kept: localStorage.getItem(ID + '_crewboard'),
    }), H.ID);
    C.check('the race card on the tab (stage120): three rows, the athlete\'s own carried in beneath them', s.rows === 4 && s.me, s.rows + ' rows');
    C.check('…and the rest behind a door', s.door.includes('The whole board'), s.door.join(' | '));
    C.check('…it asks crew_board, the crew only, never leaderboard_top', s.asked >= 1 && s.asked <= 2 && !(await calls(p, 'leaderboard_top')).length, s.asked + ' asks');   // the Race's 7 days, then the season once (stage120)
    C.check('…and keeps it on the phone, so the bottom of Crew needs no signal', !!s.kept && /Athlete 1/.test(s.kept));
    await p.evaluate(() => goTo('crewboard')); await H.settle(p);
    const bd = await p.evaluate(() => ({
      title: (document.querySelector('#screen-crewboard .ceil-title') || {}).textContent,
      rows: [...document.querySelectorAll('#crewboard-body .cr-br')].length,
      lv: /LV/.test((document.getElementById('crewboard-body') || {}).textContent || ''),
    }));
    C.check('the whole board is a page titled by its period (Last 7 days first), with every row and no LV chip', bd.title === 'Last 7 days' && bd.rows === 8 && !bd.lv, JSON.stringify(bd));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // a server without stage91: no band, no attendance, and the board falls back to leaderboard_top
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true }, stub: { noCrewBoard: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('without stage91: no attendance line (Today says nobody yet), and the feed is as it was', await p.evaluate(() =>
      !document.querySelector('#crew-body .cr-sess') && !!document.querySelector('#crew-body .cr-today .cr-quiet') && !!document.querySelector('#crew-body .cr-post')));
    C.check('…and the board falls back to leaderboard_top', (await calls(p, 'leaderboard_top')).length === 1
      && await p.evaluate(() => !!document.querySelector('#crew-body .cr-rr')));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  // what was typed and not sent comes back (2026-10-20)
  {
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    await p.evaluate(() => openCrewPost()); await H.settle(p);
    await p.evaluate(() => { const t = document.querySelector('#hist-overlay .cr-txt'); t.value = 'Legs are gone'; t.dispatchEvent(new Event('input')); });
    await H.settle(p);
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    await p.evaluate(() => openCrewPost()); await H.settle(p);
    C.check('the composer gives back what was typed and not sent', await p.evaluate(() => document.querySelector('#hist-overlay .cr-txt').value === 'Legs are gone'));
    await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').click());
    await H.settle(p);
    await p.evaluate(() => openCrewPost()); await H.settle(p);
    C.check('…and forgets it once it has gone to the crew', await p.evaluate(() => document.querySelector('#hist-overlay .cr-txt').value === ''));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 17. REPLIES (stage92, 2026-10-20) ───────────────────────────────────────────────────────────────────────────────
  // Amir: "replies and likes like instagram", then "dont need the likes on replies". One level, text, 140 characters,
  // gone with the post at 7 days, your own taken back with two taps, and a non-member is offered the join instead.
  {
    const b = bell({ answer: 'yes', can_post: true });
    b.items[0].replies = [{ id: 'r1', who: 'Mina S.', me: false, amir: false, body: 'What does Kudos mean?', at: iso(now - 600e3) }];
    b.items[1] = b.items[1];   // the Bell line keeps no replies: a moment is not a post
    b.items[2].replies = [];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const s = await p.evaluate(() => ({
      shown: [...document.querySelectorAll('#crew-body .cr-post .cr-rep .cr-rb')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
      adds: [...document.querySelectorAll('#crew-body .cr-rep-add')].map(x => x.textContent),
      bubbles: [...document.querySelectorAll('#crew-body .cr-post .cr-icons .cr-rp')].map(x => x.getAttribute('aria-label')),
      oldLine: !!document.querySelector('#crew-body .cr-rep-line'),
      onLine: !!document.querySelector('#crew-body .cr-line .cr-rep-add, #crew-body .cr-line .cr-rp'),
    }));
    C.check('a reply shows under its post, the name in front of it', s.shown[0] === 'Mina S. What does Kudos mean?', JSON.stringify(s.shown));
    // round 10 (2026-11-20, 113): the slim "Reply…" line is gone; every post has a reply bubble in its icon row instead, and a member sees no "Join to reply" line
    C.check('…every post has a reply bubble in its icon row, whether it has replies or none, and the old "Reply…" line is gone', s.bubbles.length >= 2 && s.bubbles.every(a => /^Reply to /.test(a)) && !s.oldLine && s.adds.length === 0, JSON.stringify([s.bubbles, s.oldLine, s.adds]));
    C.check('…and a moment line has no Reply: a moment is not a post', !s.onLine);
    // writing one
    await p.evaluate(() => document.querySelector('#crew-body .cr-post .cr-icons .cr-rp').click());
    await H.settle(p);
    C.check('the sheet quotes the post and counts to 140', await p.evaluate(() =>
      !!document.querySelector('#hist-overlay .cr-quote') && /\/ 140/.test(document.querySelector('#hist-overlay .cr-cnt').textContent)));
    C.check('…and Reply is dead until something is typed', await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').disabled));
    await p.evaluate(() => { const t = document.querySelector('#hist-overlay .cr-rtxt'); t.value = 'It means well done'; t.dispatchEvent(new Event('input')); });
    await H.settle(p);
    await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').click());
    await H.settle(p);
    C.check('…it posts, the sheet closes and the reply is on the card', await p.evaluate(() =>
      !document.getElementById('hist-overlay').classList.contains('visible')
      && /It means well done/.test(document.querySelector('#crew-body .cr-reps').textContent)));
    C.check('…and it was sent as crew_reply with the post and the words', (await calls(p, 'crew_reply')).some(x => x.p_body === 'It means well done' && !!x.p_post));
    // that post now has two replies, so the thread folds to the newest (yours) and says how many there are
    C.check('…the post now has two replies, so it shows the newest (yours) and "View all 2 replies"', await p.evaluate(() => { const r = document.querySelector('#crew-body .cr-reps'); return !!r.querySelector('.cr-rep-more') && /View all 2 replies/.test(r.querySelector('.cr-rep-more').textContent) && r.querySelectorAll('.cr-rep').length === 1; }));
    // taking your own back: two taps
    const del = await p.evaluate(() => {
      const b2 = [...document.querySelectorAll('#crew-body .cr-reps .cr-del')];
      return b2.length;
    });
    C.check('…your own reply has a Delete, and only your own', del === 1, String(del));
    await p.evaluate(() => document.querySelector('#crew-body .cr-reps .cr-del').click());
    await H.settle(p);
    C.check('…which arms first and acts on the second tap', await p.evaluate(() => /again/i.test(document.querySelector('#crew-body .cr-reps .cr-del').textContent)));
    await p.evaluate(() => document.querySelector('#crew-body .cr-reps .cr-del').click());
    await H.settle(p);
    C.check('…and then it is gone', await p.evaluate(() => !/It means well done/.test(document.querySelector('#crew-body .cr-reps').textContent))
      && (await calls(p, 'crew_reply_delete')).length === 1);
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // not in the crew: the Reply offers to join, exactly as the Like does
    const b = bell({ answer: null, can_post: false });
    b.items[0].replies = [{ id: 'r1', who: 'Mina S.', me: false, amir: false, body: 'What does Kudos mean?', at: iso(now - 600e3) }];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('not joined: the replies are readable and Reply offers to join', await p.evaluate(() =>
      /What does Kudos mean/.test(document.querySelector('#crew-body .cr-reps').textContent)
      && /Join the crew to reply/.test(document.querySelector('#crew-body .cr-rep-add').textContent)));
    await ctx.close();
  }
  {
    // under 13 reads them and is offered nothing
    const b = bell({ answer: 'yes', under13: true, can_post: false });
    b.items[0].replies = [{ id: 'r1', who: 'Mina S.', me: false, amir: false, body: 'What does Kudos mean?', at: iso(now - 600e3) }];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('under 13: the replies are readable and there is no Reply at all', await p.evaluate(() =>
      /What does Kudos mean/.test(document.querySelector('#crew-body .cr-reps').textContent)
      && !document.querySelector('#crew-body .cr-rep-add')));
    await ctx.close();
  }
  {
    // a server without stage92: no replies anywhere, and the rest of the card is as it was
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true }, stub: { noReplies: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('without stage92: no Reply door and no replies block, and the post is otherwise whole', await p.evaluate(() =>
      !document.querySelector('#crew-body .cr-rep-add') && !document.querySelector('#crew-body .cr-post .cr-rp') && !!document.querySelector('#crew-body .cr-post .cr-react .cr-ht')));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // the post is written once, however slow the line: the same key on every attempt
    const { ctx, p } = await open(browser, { me: { answer: 'yes', can_post: true } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    await p.evaluate(() => openCrewPost()); await H.settle(p);
    await p.evaluate(() => { const t = document.querySelector('#hist-overlay .cr-txt'); t.value = 'Legs are gone'; t.dispatchEvent(new Event('input')); });
    await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').click());
    await H.settle(p);
    const keys = (await calls(p, 'crew_post')).map(x => x.p_key);
    C.check('a post carries a key made on the phone', keys.length === 1 && /^[0-9a-f-]{36}$/.test(String(keys[0])), JSON.stringify(keys));
    await ctx.close();
  }
  // ── 18. The crew's one invitation on Home (2026-10-20) ──────────────────────────────────────────────────────────────
  {
    const b = bell({ answer: null, can_post: false });
    b.week = { members: 6, sessions: 14, held: 3 };
    b.crew = [{ who: 'Mina S.', me: false, since: '2026-10-19' }, { who: 'Reza K.', me: false, since: '2026-10-19' }];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await H.settle(p);
    C.check('Home offers the crew once, as a picked line and not a door row', await p.evaluate(() => {
      const e = document.querySelector('#home-sugg-wrap .lib-sugg[data-sugg="crew"]');
      return !!e && /The crew is open/.test(e.textContent) && /2 are in/.test(e.textContent);
    }), await p.evaluate(() => (document.getElementById('home-sugg-wrap') || {}).textContent || ''));
    await p.evaluate(() => document.querySelector('#home-sugg-wrap .lib-sugg').click());
    await H.settle(p);
    C.check('…it opens Crew', await p.evaluate(() => !!document.querySelector('#screen-crew.active')));
    await p.evaluate(() => goTo('home')); await H.settle(p);
    C.check('…and never comes back on this phone', await p.evaluate(() => !document.querySelector('#home-sugg-wrap .lib-sugg[data-sugg="crew"]'))
      && await p.evaluate(id => localStorage.getItem(id + '_crewinv') === '1', H.ID));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // no crew at all (a server without stage91): no invitation
    const { ctx, p } = await open(browser, { me: { answer: null, can_post: false } });
    await waitTab(p);
    await H.settle(p);
    C.check('without the crew list, Home offers nothing', await p.evaluate(() => !document.querySelector('#home-sugg-wrap .lib-sugg[data-sugg="crew"]')));
    await ctx.close();
  }

  // ── 19. A ROW YOU CAN USE, OR NO ROW (2026-10-20) ──────────────────────────────────────────────────
  // Amir, from his live phone: "First i cant like my photos, which is ok, why do i have those under my posts then?",
  // "If i chose like under a post, why are there more emotes to choose?", "When i choose emote, why others are still
  // there?". The fold had been wired to the item TYPE (moment lines only) when it belongs to the viewer's STATE. Then, on the
  // live app, once more: "it still shows reactions to my own post which i cant choose. then remove the reactions under your own
  // post" and "if under another post i have chose to send a fire emote or like, why is all my other emotes opened? just show
  // the fire and a + so i can change". (That second round was also a regression: a later commit had written program.html over
  // the first fix from an older copy, so the live app was still showing the old row.)
  {
    const EM = ['🔥', '💪', '👏', '😍'];
    const b = bell({ answer: 'yes', can_post: true });
    b.emoji = EM;
    // [0] Amir's pinned post, nobody has reacted; [1] a moment line; [2] a post with one 🔥 from somebody else
    b.items[0].kudos = { n: 0, like: 0, mine: false, emoji: null, names: [], by: {} };
    b.items[2].kudos = { n: 1, like: 0, mine: false, emoji: null, names: ['Mina S.'], by: { '🔥': 1 } };
    // [3] the viewer's OWN post, with two reactions on it
    b.items.push({ t: 'post', id: 'own-1', who: 'You', me: true, amir: false, kind: 'post', body: 'Day 2 done.',
      photo: false, at: iso(now - 5000e3), pinned: false, left: 7,
      kudos: { n: 3, like: 2, mine: false, emoji: null, names: ['Mina S.', 'Sara T.'], by: { '🔥': 1 } } });
    // [5] the viewer's OWN moment line, with two Likes on it
    b.items.push({ t: 'line', key: 'own-line-key', who: 'You', me: true, at: iso(now - 6500e3),
      kudos: { n: 2, like: 2, mine: false, emoji: null, names: ['Mina S.', 'Sara T.'], by: {} }, parts: [{ k: 'level', n: 15 }] });
    // [4] the viewer's own post with nothing on it at all
    b.items.push({ t: 'post', id: 'own-2', who: 'You', me: true, amir: false, kind: 'post', body: 'Quiet one.',
      photo: false, at: iso(now - 6000e3), pinned: false, left: 7,
      kudos: { n: 0, like: 0, mine: false, emoji: null, names: [], by: {} } });
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const row = sel => p.evaluate(s => {
      const r = document.querySelector(s);
      if (!r) return null;
      return { btns: [...r.querySelectorAll('button')].map(x => (x.dataset.em || 'like')),
               tally: [...r.querySelectorAll('.is-tally')].map(x => x.textContent.replace(/\s+/g, '')),
               text: r.textContent.trim(), shown: getComputedStyle(r).display !== 'none',
               pressed: [...r.querySelectorAll('[aria-pressed="true"]')].map(x => x.dataset.em || 'like') };
    }, sel);
    // HIS COMPLAINT A: his own post
    const own1 = await row('[data-id="own-1"] .cr-react');
    C.check('your own post: no reactions under it at all, not even a tally', own1 && own1.btns.length === 0 && own1.tally.length === 0 && !own1.text && !own1.shown, JSON.stringify(own1));
    C.check('…the names line under it still says who reacted', await p.evaluate(() => /Mina S\./.test(document.querySelector('[data-id="own-1"] .cr-names').textContent)));
    const ownLine = await row('.cr-line[data-key="own-line-key"] .cr-react');
    C.check('…and the same under your own moment line', ownLine && ownLine.btns.length === 0 && !ownLine.text && !ownLine.shown, JSON.stringify(ownLine));
    const own2 = await row('[data-id="own-2"] .cr-react');
    C.check('…and the same when nobody has reacted', own2 && own2.btns.length === 0 && own2.tally.length === 0 && !own2.text, JSON.stringify(own2));
    C.check('…so no dead button is left anywhere on the feed', await p.evaluate(() => !document.querySelector('#crew-body .cr-react [disabled]')));
    // the post's Delete is out of the reply thread's path (round 10, 113: the foot row is the icon row now, and Delete is at its end)
    C.check('…and its Delete sits at the end of the icon row, not above the replies and not in them', await p.evaluate(() => {
      const art = document.querySelector('[data-id="own-1"]');
      const d = art.querySelector('.cr-icons .cr-icons-end .cr-del');
      return !!d && art.querySelectorAll('.cr-del').length === 1 && !art.querySelector('.cr-reps .cr-del') && !art.querySelector('.cr-foot');
    }));
    // a long-press (the phone's context menu) is how the four reactions come out of the heart
    const ctxm = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) : null; }, sel);
    // BEFORE a choice, a post still carries all five out (his pick of 2026-10-19)
    const fresh = await row('[data-id="' + AMIR + '"] .cr-react');
    // round 10 (2026-11-20): all five came out under every post until Amir picked the Instagram order. Now one empty heart, and the five wait behind a long-press.
    C.check('a post nobody has reacted to: one empty heart, not five chips', fresh && fresh.btns.join('') === 'like' && fresh.pressed.length === 0, JSON.stringify(fresh));
    await ctxm('[data-id="' + AMIR + '"] .cr-react .cr-ht'); await H.settle(p);
    const five = await row('[data-id="' + AMIR + '"] .cr-react');
    C.check('…a long-press brings all five out, as he picked on 2026-10-19, with a ✕ to put them away', five && five.btns.join('') === 'like🔥💪👏😍+' && five.pressed.length === 0, JSON.stringify(five));
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react .cr-fold').click(), AMIR);
    await H.settle(p);
    // HIS COMPLAINT C: he taps the heart (the Like), and the four must go
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react .cr-ht').click(), AMIR);
    await H.settle(p);
    const afterLike = await row('[data-id="' + AMIR + '"] .cr-react');
    C.check('he taps the heart: it fills (a Like, pressed); nothing else is offered',
      afterLike && afterLike.btns.join(',') === 'like' && afterLike.pressed.join('') === 'like', JSON.stringify(afterLike));
    // a long-press opens the whole menu, the Like marked; an emoji swaps to it and the row closes on the new pick
    await ctxm('[data-id="' + AMIR + '"] .cr-react .cr-ht'); await H.settle(p);
    const opened = await row('[data-id="' + AMIR + '"] .cr-react');
    C.check('…the long-press opens all five with the Like marked, and a ✕ to put it away again', opened && opened.btns.join('') === 'like🔥💪👏😍+' && opened.pressed.join('') === 'like', JSON.stringify(opened));
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react [data-em="😍"]').click(), AMIR);
    await H.settle(p);
    const swappedTo = await row('[data-id="' + AMIR + '"] .cr-react');
    C.check('…choosing the 😍 swaps the Like for it, and the row closes on one heart wearing the 😍',
      swappedTo && swappedTo.btns.join(',') === '😍' && swappedTo.pressed.join('') === '😍', JSON.stringify(swappedTo));
    // take the 😍 back (long-press, tap it), then put the Like on again so the take-back step below has something to take back
    await ctxm('[data-id="' + AMIR + '"] .cr-react .cr-ht'); await H.settle(p);
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react [data-em="😍"]').click(), AMIR);
    await H.settle(p);
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react .cr-ht').click(), AMIR);
    await H.settle(p);
    // taking it back (a tap on the filled heart) leaves the empty heart
    await p.evaluate(id => document.querySelector('[data-id="' + id + '"] .cr-react .cr-ht').click(), AMIR);
    await H.settle(p);
    const emptied = await row('[data-id="' + AMIR + '"] .cr-react');
    C.check('…and taking it back leaves the one empty heart', emptied.btns.join('') === 'like' && emptied.pressed.length === 0, JSON.stringify(emptied));
    // HIS COMPLAINT B: he picks an emoji on a post that already has one (from the long-press menu)
    await ctxm('[data-id="66666666-7777-8888-9999-000000000000"] .cr-react .cr-ht'); await H.settle(p);
    await p.evaluate(() => document.querySelector('[data-id="66666666-7777-8888-9999-000000000000"] .cr-react [data-em="💪"]').click());
    await H.settle(p);
    const afterEm = await row('[data-id="66666666-7777-8888-9999-000000000000"] .cr-react');
    C.check('he picks an emoji: just one heart wearing his 💪, though somebody else sent a 🔥',
      afterEm && afterEm.btns.join(',') === '💪' && afterEm.pressed.join('') === '💪', JSON.stringify(afterEm));
    C.check('…and no Like chip and no ＋ beside it', await p.evaluate(() =>
      !document.querySelector('[data-id="66666666-7777-8888-9999-000000000000"] .cr-react .cr-kd') && !document.querySelector('[data-id="66666666-7777-8888-9999-000000000000"] .cr-react .cr-plus')));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // the keyboard stays on the chip it pressed
    const b = bell({ answer: 'yes', can_post: true });
    b.emoji = ['🔥', '💪', '👏', '😍'];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    await p.evaluate(id => { const x = document.querySelector('[data-id="' + id + '"] .cr-react .cr-ht'); x.focus(); x.click(); }, AMIR);
    await H.settle(p);
    C.check('a tap leaves the keyboard on the heart it pressed, not at the top of the page', await p.evaluate(() => {
      const a = document.activeElement;
      return !!a && a.classList.contains('cr-ht') && a.classList.contains('is-on') && (a.dataset.em || '') === '';
    }), await p.evaluate(() => (document.activeElement || {}).className || 'none'));
    await ctx.close();
  }
  {
    // a former athlete: the server would refuse, so the app must not offer
    const b = bell({ answer: 'yes', can_post: false });
    b.emoji = ['🔥', '💪', '👏', '😍'];
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('a yes the server will not accept (a former athlete): the row offers to join, never a tap that fails', await p.evaluate(() =>
      [...document.querySelectorAll('#crew-body .cr-post .cr-react button')].every(x => /crewLikeAsk/.test(x.getAttribute('onclick') || ''))));
    await ctx.close();
  }

  // ── round 7 · P1 (2026-10-25): 78 One door, one name · 82 (a) Tell the crew for someone who has not answered · the hit areas ───────────────────────────────
  {
    // a member: the tab's foot row "What the crew sees of you ›" is gone, the composer says Crew / Share with the crew, the session mode is as it was
    const b = bell({ answer: 'yes', can_post: true });
    b.items[2].replies = [];
    b.items.push({ t: 'post', id: 'own-9', who: 'You', me: true, amir: false, kind: 'post', body: 'Day 3 done.', photo: false, at: iso(now - 5000e3), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] }, replies: [] });
    const { ctx, p } = await open(browser, { bell: b });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('a member: the tab has no foot row to What the crew sees (the one door is in the initials)', await p.evaluate(() => ![...document.querySelectorAll('#crew-body button')].some(x => /crew sees/i.test(x.textContent))));
    C.check('…and no word of "just below" or of Crew and the Bell anywhere on the tab', await p.evaluate(() => !/just below|Crew and the Bell|sees of you/.test(document.getElementById('crew-body').innerText)));
    await p.evaluate(() => openCrewPost()); await H.settle(p);
    C.check('the composer: eyebrow "Crew", title "Share with the crew"', await p.evaluate(() => document.querySelector('#hist-overlay .readiness-eyebrow').textContent === 'Crew' && document.querySelector('#hist-overlay .readiness-title').textContent === 'Share with the crew'));
    await p.evaluate(() => { closeHistorySheet(); openCrewPost('session', '2'); }); await H.settle(p);
    C.check('…and the session mode is unchanged: "Tell the crew" / "Day 2 done"', await p.evaluate(() => document.querySelector('#hist-overlay .readiness-eyebrow').textContent === 'Tell the crew' && document.querySelector('#hist-overlay .readiness-title').textContent === 'Day 2 done'));
    await p.evaluate(() => closeHistorySheet());
    // the hit areas: the heart, the reply bubble and "Delete" on your own post are at least 44 x 44 by padding (the font is the same)
    const hit = await p.evaluate(() => {
      const r = n => { const e = document.querySelector(n); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), fs: getComputedStyle(e).fontSize }; };
      return { reply: r('#crew-body .cr-post .cr-icons .cr-rp'), del: r('#crew-body .cr-post .cr-icons .cr-del'), heart: r('#crew-body .cr-post .cr-react .cr-ht') };
    });
    // (round 10, 113: the "Reply…" line is gone, and the reply bubble and the heart are 44 px buttons in the icon row; Delete is still padding on a small word)
    C.check('the heart and the reply bubble are at least 44 x 44, and "Delete" on your own post is at least 44 x 44 (padding, not a bigger font)',
      !!hit.heart && hit.heart.w >= 44 && hit.heart.h >= 44 && !!hit.reply && !!hit.del && hit.reply.w >= 44 && hit.reply.h >= 44 && hit.del.w >= 44 && hit.del.h >= 44, JSON.stringify(hit));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // someone who said no: the line, and the join card's button right there (it calls the same crewAnswer('yes'))
    const { ctx, p } = await open(browser, { me: { answer: 'no', can_post: false } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    const no = await p.evaluate(() => { const q = [...document.querySelectorAll('#crew-body .cr-quiet')].find(x => /You keep your moments/.test(x.textContent)), btn = q && q.nextElementSibling; return { q: q ? q.textContent : null, btn: btn ? btn.textContent : null, cls: btn ? btn.className : '', h: btn ? Math.round(btn.getBoundingClientRect().height) : 0, bg: btn ? getComputedStyle(btn).backgroundColor : '' }; });
    C.check('said no: "You keep your moments to yourself, so the crew does not see you here." and a "Join the crew" button right after it, no "just below"', no.q === 'You keep your moments to yourself, so the crew does not see you here.' && no.btn === 'Join the crew' && /cr-go/.test(no.cls) && no.h >= 44, JSON.stringify(no));
    await p.evaluate(() => document.querySelector('#crew-body .cr-join').click()); await H.settle(p);
    C.check('…and its tap is crewAnswer("yes"): crew_answer("yes") and the composer comes', (await calls(p, 'crew_answer')).some(x => x.p_answer === 'yes') && await p.evaluate(() => !!document.querySelector('.cr-comp')));
    await ctx.close();
  }
  {
    // not answered yet: the join card's small print, and the finished card's Tell the crew row that goes to Crew (never a one-tap join)
    const { ctx, p } = await open(browser, { me: { answer: null, can_post: false } });
    await waitTab(p);
    await p.evaluate(() => goTo('crew')); await H.settle(p);
    C.check('the join card\'s small print: "You can leave any time from your initials, under What the crew sees."', await p.evaluate(() => [...document.querySelectorAll('#crew-ask .sm')].some(x => x.textContent === 'You can leave any time from your initials, under What the crew sees.')));
    await p.evaluate(() => goTo('home')); await H.settle(p);
    const rows = await p.evaluate(() => [...document.querySelectorAll('.complete-crew[data-day]')].map(e => ({ hidden: e.hidden, l: (e.querySelector('.hrow-l') || {}).textContent, q: (e.querySelector('.hrow-q') || {}).textContent })));
    C.check('not answered: every finished card shows "Tell the crew" with "Join the crew first. You see what they would see."', rows.length > 0 && rows.every(r => !r.hidden && r.l === 'Tell the crew' && r.q === 'Join the crew first. You see what they would see.'), JSON.stringify(rows));
    await p.evaluate(() => { window.scrollTo(0, 400); document.querySelector('.complete-crew[data-day] button').click(); }); await H.settle(p);
    C.check('…its tap goes to the Crew tab at the top, where the join card is, and joins nobody', await p.evaluate(() => !!document.querySelector('#screen-crew.active') && !!document.querySelector('#crew-ask') && window.scrollY < 40) && !(await calls(p, 'crew_answer')).length);
    C.check('…and never opens the composer', await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible')));
    await ctx.close();
    for (const [who, me, want] of [['said no', { answer: 'no', can_post: false }, 'hidden'], ['a member', { answer: 'yes', can_post: true }, 'today']]) {
      const o = await open(browser, { me });
      await waitTab(o.p);
      await o.p.evaluate(() => goTo('crew')); await H.settle(o.p);
      const r = await o.p.evaluate(() => [...document.querySelectorAll('.complete-crew[data-day]')].map(e => ({ hidden: e.hidden, q: (e.querySelector('.hrow-q') || {}).textContent || '' })));
      C.check(`${who}: the finished card's Tell the crew row is ${want === 'hidden' ? 'not shown' : 'today\'s: "A photo from today, on the Bell for 7 days."'}`, r.length > 0 && r.every(x => want === 'hidden' ? x.hidden : (!x.hidden && x.q === 'A photo from today, on the Bell for 7 days.')), JSON.stringify(r));
      await o.ctx.close();
    }
  }

  // ── round 7 · P3a (2026-10-25): idea 92 the Pick card (stage100's `pick`) and idea 77 Land on It ───────────────────────────────────────────────────
  {
    const CKM = 'aaaaaaaa-0000-4000-8000-0000000000aa', CKP = 'cccccccc-0000-4000-8000-000000000001', CKR = 'dddddddd-0000-4000-8000-000000000002';
    const WHY = '38 sessions in 11 weeks, every day of her plan in order. That is what I want.';   // two lines at 390 px
    const pickOf = o => Object.assign({ month: '2026-10-01', who: 'Mina S.', ck: CKP, fv: null, me: false, why: WHY, at: iso(now - 3600e3), until: iso(now + 6 * 86400e3) }, o || {});
    const bellP = (meO, pk, o) => {
      const b = bell(Object.assign({ answer: 'yes', can_post: true, ck: CKM, fv: null }, meO || {}));
      b.lounge = 1; b.week = { sessions: 17, held: 4, members: 9 };
      b.crew = [{ ck: CKP, who: 'Mina S.', fv: null, held: true }, { ck: CKR, who: 'Reza K.', fv: null }];
      b.pick = pk === undefined ? pickOf() : pk;
      return Object.assign(b, o || {});
    };
    const openCrewTab = async (b, extra) => {
      const o = await open(browser, Object.assign({ bell: b }, extra || {}));
      await waitTab(o.p);
      await o.p.evaluate(() => goTo('crew')); await H.settle(o.p);
      return o;
    };
    const filler = n => Array.from({ length: n }, (_, i) => ({ t: 'post', id: 'fill-' + i, who: 'Ali B.', me: false, amir: false, kind: 'post', body: 'Filler post ' + i + '. ' + 'Long words to take some room. '.repeat(4),
      photo: false, at: iso(now - (4 + i) * 3600e3), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] }, replies: [] }));
    const view = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, y: Math.round(scrollY), lit: e.classList.contains('cr-lit'), anim: getComputedStyle(e).animationName }; }, sel);
    const inView = v => !!v && v.top >= 0 && v.bottom <= v.vh;

    // 92 · a member sees the card (redesign stage 7: a card of the strip, Amir's pick, the face and the name as a door, his words, one pink Cheer)
    {
      const { ctx, p } = await openCrewTab(bellP());
      const d = await p.evaluate(() => {
        const q = s => document.querySelector('#crew-body ' + s), after = (x, y) => !!x && !!y && !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
        const pk = q('.cr-pick'), bellH = [...document.querySelectorAll('#crew-body .prog-sec')].find(h => /^The Bell/.test(h.textContent)), ch = q('.cr-pick .pl-cheer'), lk = q('.cr-pick .cr-pk-who');
        const rc = e => { const r = e.getBoundingClientRect(); return { cy: r.top + r.height / 2, h: r.height, w: r.width }; };
        return pk && {
          order: after(q('.cr-today'), pk) && after(pk, bellH), count: document.querySelectorAll('#crew-body .cr-pick').length, inStrip: !!pk.closest('#crew-strip'),
          label: pk.getAttribute('aria-label'), head: pk.querySelector('h3').textContent, name: q('.cr-pk-who b').innerText, nameFs: getComputedStyle(q('.cr-pk-who b')).fontSize,
          why: q('.cr-pk-why').textContent, whyFs: getComputedStyle(q('.cr-pk-why')).fontSize, whyInk: getComputedStyle(q('.cr-pk-why')).color,
          face: (() => { const f = q('.cr-fk'), r = f.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), ring: getComputedStyle(f).boxShadow }; })(),
          ch: ch && { t: ch.textContent.trim(), bg: getComputedStyle(ch).backgroundColor, ink: getComputedStyle(ch).color, on: ch.getAttribute('onclick'), svg: !!ch.querySelector('svg'), h: rc(ch).h },
          lk: lk && { t: lk.textContent.replace(/\s+/g, ' ').trim(), on: lk.getAttribute('onclick'), h: rc(lk).h, label: lk.getAttribute('aria-label') },
        };
      });
      C.check('the Pick card: ONE card of the strip, under Today\'s faces and above the Bell heading', !!d && d.order && d.count === 1 && d.inStrip, JSON.stringify(d && [d.order, d.count, d.inStrip]));
      C.check('…the section says "Amir\'s pick for October: Mina S."', !!d && d.label === 'Amir\'s pick for October: Mina S.', d && d.label);
      C.check('…headed Amir\u2019s pick, the name in ink at 18 px (no capitals)', !!d && d.head === 'Amir\u2019s pick' && d.name === 'Mina S.' && d.nameFs === '18px', JSON.stringify(d && [d.head, d.name, d.nameFs]));
      C.check('…her face is 44 px with a ring in the crew\'s pink', !!d && d.face.w === 44 && d.face.h === 44 && /255, 126, 179/.test(d.face.ring), JSON.stringify(d && d.face));
      C.check('…the reason in ink at 15 px, Amir\'s own words with no quote marks', !!d && d.why === WHY && d.whyFs === '15px' && d.whyInk === 'rgb(23, 23, 28)', JSON.stringify(d && [d.why, d.whyFs, d.whyInk]));
      C.check('…her face and name are ONE door to her page (openPlayer, 48 px tall) with a ›, and below it the pink [clap] Cheer Mina (openCheer, ink on pink, 52 px)',
        !!d && !!d.ch && !!d.lk && d.ch.t === 'Cheer Mina' && d.ch.svg && d.ch.bg === 'rgb(255, 126, 179)' && d.ch.ink === 'rgb(23, 23, 28)' && d.ch.on === `openCheer('${CKP}')`
        && /›$/.test(d.lk.t) && d.lk.on === `openPlayer('${CKP}')` && d.lk.h >= 44 && d.ch.h >= 44, JSON.stringify(d && [d.ch, d.lk]));
      // the Cheer opens the Player Page's own sheet with no copy of her page on this phone, sends crew_cheer, and the card says it is done
      const had = await p.evaluate(ck => !!crewPageGet(ck), CKP);
      await p.evaluate(() => document.querySelector('#crew-body .cr-pick .pl-cheer').click()); await H.settle(p);
      const sh = await p.evaluate(() => ({ on: document.getElementById('hist-overlay').classList.contains('visible'), title: (document.querySelector('#hist-overlay .readiness-title') || {}).textContent }));
      C.check('Cheer on the card opens "Cheer Mina" (the sheet the page\'s button opens), with no page of hers fetched first', !had && sh.on && sh.title === 'Cheer Mina', JSON.stringify([had, sh]));
      await p.evaluate(() => document.querySelector('#hist-overlay .ch-go').click()); await H.settle(p);
      const af = await p.evaluate(() => ({ on: document.getElementById('hist-overlay').classList.contains('visible'), btn: !!document.querySelector('#crew-body .cr-pick .pl-cheer'), done: (document.querySelector('#crew-body .cr-pick .pl-cheered') || {}).textContent, n: document.querySelectorAll('#crew-body .cr-pick').length }));
      C.check('…Send calls crew_cheer for her, the sheet closes and the card\'s button turns to "Cheered today"', (await calls(p, 'crew_cheer')).length === 1 && (await calls(p, 'crew_cheer'))[0].p_subject === CKP && !af.on && !af.btn && af.done === 'Cheered today' && af.n === 1, JSON.stringify(af));
      await p.evaluate(() => document.querySelector('#crew-body .cr-pick .cr-pk-who').click()); await H.settle(p);
      C.check('her face and name open her page', await p.evaluate(ck => !!document.querySelector('#screen-crewplayer.active') && _playerCk === ck, CKP));
      C.check('no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    // 92 · the card as the pick sees it: no Cheer, the door says "Your page", the card still says Amir's pick
    {
      const { ctx, p } = await openCrewTab(bellP({ name: 'Alex R.' }, pickOf({ who: 'Alex R.', ck: CKM, me: true })));
      const d = await p.evaluate(() => { const pk = document.querySelector('#crew-body .cr-pick'); return pk && { ch: !!pk.querySelector('.pl-cheer, .pl-cheered'), on: (pk.querySelector('.cr-pk-who') || {}).getAttribute('onclick'), label: (pk.querySelector('.cr-pk-who') || {}).getAttribute('aria-label'), head: pk.querySelector('h3').textContent, nm: pk.querySelector('.cr-pk-who b').innerText, why: !!pk.querySelector('.cr-pk-why') }; });
      C.check('you are the pick: no Cheer, the door reads "Opens your page", the card still says Amir\u2019s pick', !!d && !d.ch && d.on === "openPlayer('me')" && /Opens your page/.test(d.label) && d.head === 'Amir\u2019s pick' && d.nm === 'Alex R.' && d.why, JSON.stringify(d));
      await p.evaluate(() => document.querySelector('#crew-body .cr-pick .cr-pk-who').click()); await H.settle(p);
      C.check('…and the door opens your own page', await p.evaluate(() => !!document.querySelector('#screen-crewplayer.active') && _playerCk === 'me'));
      await ctx.close();
    }
    // 92 · the guide says it once, in Amir's voice, and only while the app has the Crew tab
    {
      const { ctx, p } = await openCrewTab(bellP());
      const g = await p.evaluate(() => buildAppGuideCards().replace(/<[^>]+>/g, ''));
      C.check("the guide says it: 'Amir's pick is the person I choose for the month, with my reason. Tap Cheer to tell them well done.'",
        g.split("Amir's pick is the person I choose for the month, with my reason. Tap Cheer to tell them well done.").length === 2);
      await ctx.close();
    }
    // 92 · nothing to draw: a pick past its `until`, `pick: null`, and a server with no `pick` key at all
    {
      const noKey = bellP({}, null); delete noKey.pick;
      for (const [what, b] of [['past its until (the phone\'s copy is old)', bellP({}, pickOf({ until: iso(now - 1000) }))], ['pick: null', bellP({}, null)], ['no pick key (a server without stage100)', noKey]]) {
        const { ctx, p } = await openCrewTab(b);
        C.check('the Pick card is not drawn: ' + what, await p.evaluate(() => !document.querySelector('#crew-body .cr-pick') && !!document.querySelector('#crew-body .cr-today')));
        await ctx.close();
      }
    }
    // 92 · no reason: the line says it, no quote marks, nothing else changes
    {
      for (const why of [null, '   ']) {
        const { ctx, p } = await openCrewTab(bellP({}, pickOf({ why })));
        const d = await p.evaluate(() => { const pk = document.querySelector('#crew-body .cr-pick'); return pk && { w: (pk.querySelector('.cr-pk-why') || {}).textContent, qm: pk.querySelectorAll('.qm').length, ch: !!pk.querySelector('.pl-cheer'), lk: !!pk.querySelector('.cr-pk-pg') }; });
        C.check(`no reason (${JSON.stringify(why)}): "Amir's pick for October", no quote marks, the Cheer and the door stay`, !!d && d.w === 'Amir\'s pick for October' && d.qm === 0 && d.ch && d.lk, JSON.stringify(d));
        await ctx.close();
      }
    }
    // 92 · a viewer who cannot cheer: a non-member is offered the join (as a Like does), under 13 has no Cheer and no link
    {
      const { ctx, p } = await openCrewTab(bellP({ answer: null, can_post: false }));
      C.check('not in the crew: the Cheer is there', await p.evaluate(() => !!document.querySelector('#crew-body .cr-pick .pl-cheer')));
      await p.evaluate(() => document.querySelector('#crew-body .cr-pick .pl-cheer').click()); await H.settle(p);
      const t = await p.evaluate(() => { const e = document.getElementById('aaToast'); return { on: !e.hidden, txt: e.innerText.replace(/\s+/g, ' ').trim(), sheet: document.getElementById('hist-overlay').classList.contains('visible') }; });
      C.check('…its tap offers to join ("Join the crew to cheer"), never a sheet and never a crew_cheer', t.on && /Join the crew to cheer/.test(t.txt) && /Join the crew/.test(t.txt) && !t.sheet && !(await calls(p, 'crew_cheer')).length, JSON.stringify(t));
      await ctx.close();
      const u = await openCrewTab(bellP({ under13: true, can_post: false, answer: 'yes' }));
      const d = await u.p.evaluate(() => { const pk = document.querySelector('#crew-body .cr-pick'); return pk && { ch: !!pk.querySelector('.pl-cheer, .pl-cheered'), lk: !!pk.querySelector('.cr-pk-pg'), why: pk.querySelector('.cr-pk-why').textContent }; });
      C.check('under 13: the card is drawn and read, with no Cheer and no page link', !!d && !d.ch && !d.lk && d.why.indexOf(WHY) >= 0, JSON.stringify(d));
      await u.ctx.close();
      // a pick whose person is not in the crew list this phone holds is still named on the sheet (the pick carries the name)
      const g = await openCrewTab(bellP({}, undefined, { crew: [] }));
      await g.p.evaluate(() => document.querySelector('#crew-body .cr-pick .pl-cheer').click()); await H.settle(g.p);
      C.check('a pick not in the crew list: the sheet still says "Cheer Mina"', await g.p.evaluate(() => (document.querySelector('#hist-overlay .readiness-title') || {}).textContent === 'Cheer Mina'));
      await g.ctx.close();
    }
    // 92 · dark mode through the tokens only
    {
      const { ctx, p } = await openCrewTab(bellP(), { opts: { dark: true } });
      const d = await p.evaluate(() => { const pk = document.querySelector('#crew-body .cr-pick'); return pk && { bg: getComputedStyle(pk).backgroundColor, why: getComputedStyle(pk.querySelector('.cr-pk-why')).color, head: getComputedStyle(pk.querySelector('h3')).color }; });
      C.check('dark mode: the card\'s ground and its ink come from the tokens', !!d && d.bg !== 'rgb(255, 255, 255)' && d.why === 'rgb(241, 242, 245)' && d.head === 'rgb(241, 242, 245)', JSON.stringify(d));
      await ctx.close();
    }
    // 92 · her page: the reason under the honour row (14 px asked, the type scale's 15 px given), "Amir" small; a row with no reason is as it was
    {
      const pages = { [CKP]: { honours: [{ month: '2026-10-01', honour: 'pick', value: { why: WHY } }, { month: '2026-09-01', honour: 'sessions', value: { n: 14 } }, { month: '2026-08-01', honour: 'pick', value: {} }] } };
      const { ctx, p } = await openCrewTab(bellP(), { stub: { crewPages: pages } });
      await p.evaluate(ck => openPlayer(ck), CKP); await H.settle(p);
      const d = await p.evaluate(() => {
        const rows = [...document.querySelectorAll('#crewplayer-body .pl-row')].filter(r => /Amir's Pick|Most sessions/.test(r.textContent));
        return rows.map(r => ({ t: (r.querySelector('.t') || {}).textContent, q: (r.querySelector('.q') || {}).textContent, why: (r.querySelector('.pl-why') || {}).textContent || null, fs: r.querySelector('.pl-why') ? getComputedStyle(r.querySelector('.pl-why')).fontSize : null,
          by: (r.querySelector('.pl-by') || {}).textContent || null, qm: r.querySelector('.qm') ? getComputedStyle(r.querySelector('.qm')).color : null }));
      });
      const w = d.find(r => r.why) || {};
      C.check('her page: the pick row shows Amir\'s reason in quotes under its line, then "Amir"', d.length === 3 && w.t === 'Amir\'s Pick' && /October 2026/.test(w.q) && w.why === '“' + WHY + '”' && w.by === 'Amir' && w.qm === 'rgb(23, 23, 28)' && w.fs === '15px', JSON.stringify(d));
      C.check('...a pick with no reason and another honour are as they were (no quote, no name)', d.length === 3 && d.filter(r => r.why).length === 1 && d.filter(r => !r.why).every(r => r.by === null && r.qm === null) && d.some(r => /14 plan sessions/.test(r.q)), JSON.stringify(d));
      await ctx.close();
    }
    // Your activity on a page (stage118, 2026-11-21): shown only when the person turned it on; what, which day, how long; never how hard
    {
      const today = new Date().toISOString().slice(0, 10);
      const pages = { [CKP]: { activity: [{ day: today, kind: 'tennis', minutes: 60, effort: 'hard' }, { day: today, kind: 'run', minutes: 30 }] } };
      const { ctx, p } = await openCrewTab(bellP(), { stub: { crewPages: pages } });
      await p.evaluate(ck => openPlayer(ck), CKP); await H.settle(p);
      const d = await p.evaluate(() => { const h = [...document.querySelectorAll('#crewplayer-body h2.prog-sec')].find(x => /activity/i.test(x.textContent)); const l = h && h.nextElementSibling;
        return h ? { head: h.textContent, rows: [...l.querySelectorAll('.pl-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim()) } : null; });
      C.check('a shared activity: "<name>\'s activity · Last 7 days", one row each: Tennis 60 min, Running 30 min, and never how hard', !!d && /activity/.test(d.head) && /Last 7 days/.test(d.head)
        && d.rows.length === 2 && /^Tennis/.test(d.rows[0]) && /60 min/.test(d.rows[0]) && /^Running/.test(d.rows[1]) && !/hard/i.test(d.rows.join(' ')), JSON.stringify(d));
      await ctx.close();
      const n = await openCrewTab(bellP(), { stub: { crewPages: { [CKP]: {} } } });
      await n.p.evaluate(ck => openPlayer(ck), CKP); await H.settle(n.p);
      C.check('…and no activity section when they have not shared it', !(await n.p.evaluate(() => [...document.querySelectorAll('#crewplayer-body h2.prog-sec')].some(x => /activity/i.test(x.textContent)))));
      await n.ctx.close();
    }
    // 77 · after Post the new post comes into view and lights for about 2 seconds
    for (const reduced of [false, true]) {
      const b = bellP({}, null); b.items = filler(14);
      const { ctx, p } = await openCrewTab(b, { opts: { reduced } });
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await H.settle(p);
      const y0 = await p.evaluate(() => Math.round(scrollY));
      await p.evaluate(() => openCrewPost()); await H.settle(p);
      await p.fill('#hist-overlay .cr-txt', 'Landing test post.');
      await p.evaluate(() => document.querySelector('#hist-overlay .cr-go').click());
      // lit, and the smooth scroll has brought it fully into view
      await H.until(p, () => { const e = document.querySelector('#crew-body .cr-post.cr-lit'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
      await H.settle(p);
      const id = await p.evaluate(() => { const e = [...document.querySelectorAll('#crew-body .cr-post')].find(x => /Landing test post/.test(x.textContent)); return e ? e.dataset.id : null; });
      const v = id ? await view(p, `#crew-body .cr-post[data-id="${id}"]`) : null;
      C.check(`after Post${reduced ? ' (reduced motion)' : ''}: the new post is scrolled into view (from ${y0} px down) and lit`, y0 > 800 && !!id && inView(v) && v.lit, JSON.stringify([y0, id, v]));
      if (reduced) C.check('…reduced motion: the tint stays without the fade (no animation)', !!v && v.anim === 'none', v && v.anim); else C.check('…the tint fades (an animation)', !!v && v.anim === 'crLit', v && v.anim);
      await H.until(p, i => { const e = document.querySelector('#crew-body .cr-post[data-id="' + i + '"]'); return !!e && !e.classList.contains('cr-lit'); }, 3000, id);   // crewLight() takes it off at 2.1 s
      C.check('…and the light is off again after about 2 seconds', id && !(await view(p, `#crew-body .cr-post[data-id="${id}"]`)).lit);
      C.check('no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    // 77 · arriving from a crew notification (#crew) lands on what is new for me since my last visit; a normal tap on the Crew tab never moves anyone
    {
      const rep = (id, who, ck, ms, o) => Object.assign({ id, who, me: false, amir: false, body: 'Strong week.', at: iso(now - ms), ck, fv: null }, o || {});
      const mk = (replies, extra) => {
        const b = bellP({}, null);
        b.items = filler(10).concat([{ t: 'post', id: 'own-1', who: 'Alex R.', me: true, amir: false, kind: 'post', body: 'Day 4 done.', photo: false, at: iso(now - 6 * 3600e3), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] }, replies }]);
        return Object.assign(b, extra || {});
      };
      const arrive = async (b, since, stub, query) => {
        const o = await open(browser, { bell: b, seed: since ? { _crewseen_at: String(since) } : {}, stub: stub || {}, opts: { query: query === undefined ? '#crew' : query } });
        await firstLookNow(o.p);   // goToCrewSoon() waits for the tab, which waits for the first look (see waitTab)
        if (query === '') await waitTab(o.p);   // no #crew: the app stays on Home, nothing to wait for but the tab
        else await H.until(o.p, () => document.querySelector('#screen-crew.active, #screen-crewplayer.active'), 12000);
        return o;
      };
      const calm = landed;
      // a newer reply on my post: the NEWEST one is scrolled to and lit (the old one, from before my last visit, is not)
      {
        const o = await arrive(mk([rep('rep-old', 'Reza K.', CKR, 5 * 3600e3), rep('rep-a', 'Mina S.', CKP, 20 * 60e3), rep('rep-b', 'Reza K.', CKR, 5 * 60e3), rep('rep-me', 'Alex R.', CKM, 1 * 60e3, { me: true })]), now - 3 * 3600e3);
        await H.until(o.p, () => { const e = document.querySelector('.cr-rep.cr-lit'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, 6000); await H.settle(o.p);
        const v = await view(o.p, '.cr-rep[data-rid="rep-b"]'), lit = await o.p.evaluate(() => [...document.querySelectorAll('.cr-lit')].map(e => e.dataset.rid));
        C.check('#crew with a newer reply on my post: Crew opens and the newest reply is scrolled into view and lit (not the older ones, not my own)', !!v && inView(v) && v.y > 600 && lit.length === 1 && lit[0] === 'rep-b', JSON.stringify([v, lit]));
        C.check('…the time of this visit is written on the phone and is never synced', Number(await o.p.evaluate(id => localStorage.getItem(id + '_crewseen_at'), H.ID)) > now - 5000 && await o.p.evaluate(() => !Object.keys(_snapshot()).some(k => /crewseen_at/.test(k))));
        await H.until(o.p, () => !document.querySelector('.cr-lit'), 3000);   // crewLight() takes it off at 2.1 s
        C.check('…the light goes off after about 2 seconds', await o.p.evaluate(() => !document.querySelector('.cr-lit')));
        C.check('no page errors', !o.p.errs.length, o.p.errs.join(' | '));
        await o.ctx.close();
      }
      // a reply that names me with @, on someone else's post
      {
        const b = mk([]);
        b.items[3].replies = [rep('rep-at', 'Mina S.', CKP, 10 * 60e3, { body: '@[' + CKM + '|Alex R.] look at this', mentions: [{ ck: CKM, who: 'Alex R.', fv: null }] })];
        const o = await arrive(b, now - 3 * 3600e3);
        await H.until(o.p, () => { const e = document.querySelector('.cr-rep.cr-lit'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, 6000); await H.settle(o.p);
        const v = await view(o.p, '.cr-rep[data-rid="rep-at"]');
        C.check('#crew with a reply that names me with @ on someone else\'s post: that reply is scrolled to and lit', !!v && inView(v) && v.lit, JSON.stringify(v));
        await o.ctx.close();
      }
      // nothing newer than my last visit: the top of Crew, as today
      {
        const o = await arrive(mk([rep('rep-old', 'Reza K.', CKR, 5 * 3600e3)]), now - 3 * 3600e3);
        await calm(o.p);
        const s = await o.p.evaluate(() => ({ crew: !!document.querySelector('#screen-crew.active'), y: Math.round(scrollY), lit: !!document.querySelector('.cr-lit') }));
        C.check('#crew with nothing newer than my last visit: the top of Crew, nothing lit', s.crew && s.y < 40 && !s.lit, JSON.stringify(s));
        await o.ctx.close();
      }
      // a phone with no time of a last visit counts the last day: a reply from 20 minutes ago lands, one from three days ago does not
      {
        const o = await arrive(mk([rep('rep-3d', 'Reza K.', CKR, 3 * 86400e3)]), 0);
        await calm(o.p);
        const s = await o.p.evaluate(() => ({ crew: !!document.querySelector('#screen-crew.active'), y: Math.round(scrollY), lit: !!document.querySelector('.cr-lit') }));
        C.check('#crew on a phone with no last-visit time: a reply from three days ago does not move me', s.crew && s.y < 40 && !s.lit, JSON.stringify(s));
        await o.ctx.close();
        const o2 = await arrive(mk([rep('rep-new', 'Mina S.', CKP, 20 * 60e3)]), 0);
        await H.until(o2.p, () => { const e = document.querySelector('.cr-rep.cr-lit'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, 6000); await H.settle(o2.p);
        const v = await view(o2.p, '.cr-rep[data-rid="rep-new"]');
        C.check('…and one from 20 minutes ago lands', !!v && inView(v) && v.lit, JSON.stringify(v));
        await o2.ctx.close();
      }
      // a normal tap on the Crew tab, with the same newer reply waiting: nobody is moved
      {
        const o = await arrive(mk([rep('rep-a', 'Mina S.', CKP, 20 * 60e3)]), now - 3 * 3600e3, {}, '');
        await o.p.evaluate(() => goTo('crew')); await calm(o.p);
        const s = await o.p.evaluate(() => ({ crew: !!document.querySelector('#screen-crew.active'), y: Math.round(scrollY), lit: !!document.querySelector('.cr-lit') }));
        C.check('a normal tap on the Crew tab with a newer reply waiting: the top of Crew, nothing lit (only a notification lands)', s.crew && s.y < 40 && !s.lit, JSON.stringify(s));
        await o.ctx.close();
      }
      // no reply, but a cheer on my page dated on or after the day of my last visit: my page opens at Cheers this week
      {
        const today = iso(now).slice(0, 10), yday = iso(now - 86400e3).slice(0, 10);
        const pg = day => ({ me: { cheers: { total: 1, season: 1, recent: [{ ck: CKP, who: 'Mina S.', fv: null, coach: false, word: null, day }] } } });
        const o = await arrive(mk([]), now - 2 * 3600e3, { crewPages: pg(today) });
        await H.until(o.p, () => { const h = [...document.querySelectorAll('#crewplayer-body h2.prog-sec')].find(x => /^Cheers this week/.test(x.textContent)); return !!document.querySelector('#screen-crewplayer.active') && !!h && scrollY > 300; }, 6000); await H.settle(o.p);
        const s = await o.p.evaluate(() => { const h = [...document.querySelectorAll('#crewplayer-body h2.prog-sec')].find(x => /^Cheers this week/.test(x.textContent)); const r = h && h.getBoundingClientRect(); return { page: !!document.querySelector('#screen-crewplayer.active') && _playerCk === 'me', top: r ? Math.round(r.top) : null, y: Math.round(scrollY) }; });
        C.check('#crew with a cheer from someone else on my page since my last visit: my page opens and is scrolled so Cheers this week is in view (it sits below the fold at the top)', s.page && s.top !== null && s.y > 300 && s.top >= 0 && s.top < 700, JSON.stringify(s));
        await o.p.evaluate(() => playerBack()); await H.settle(o.p);
        C.check('…and ← goes back to Crew', await o.p.evaluate(() => !!document.querySelector('#screen-crew.active')));
        await o.ctx.close();
        const o2 = await arrive(mk([]), now - 60e3, { crewPages: pg(yday) });
        await landed(o2.p);
        const s2 = await o2.p.evaluate(() => ({ crew: !!document.querySelector('#screen-crew.active'), y: Math.round(scrollY) }));
        C.check('…a cheer from a day before my last visit does not move me: the top of Crew', s2.crew && s2.y < 40, JSON.stringify(s2));
        await o2.ctx.close();
      }
    }
  }

  // ── 20. THE FEED PASS (round 10, 2026-11-20, Amir: "go with your picks", direction B) ───────────────────────────────────────────────
  // 112 Quiet Lines and 113 Post Reshaped are checked above (the heart, its menu, "Liked by", the reply bubble); this block is what is left: the double-tap,
  // "Liked by" hiding when nobody has, replies that fold, 114 Trained Today (faces, the words without `people`, the double-tap cheer) and 120 Add Yours.
  // Made-up people only. A face is drawn from get_bell's `people` (stage111), and only with stage96 (`lounge: 1`), so the fixture carries both.
  {
    const CKM = 'aaaaaaaa-0000-4000-8000-0000000000aa', CKP = 'cccccccc-0000-4000-8000-000000000001', CKR = 'dddddddd-0000-4000-8000-000000000002';
    const todayK = iso(now).slice(0, 10);
    const mkBell = (o = {}) => {
      const b = bell(Object.assign({ answer: 'yes', can_post: true, ck: CKM, fv: null }, o.me || {}));
      b.lounge = o.noLounge ? undefined : 1;
      b.week = { members: 6, sessions: 14, held: 3 };
      b.crew = [{ ck: CKP, who: 'Mina S.', fv: null }, { ck: CKR, who: 'Reza K.', fv: null }];
      const sess = { t: 'sess', key: 'sess:' + todayK, day: todayK, n: 3, me: !!o.mine, names: ['Mina S.', 'Reza K.'] };
      if (o.people !== null) sess.people = o.people || [{ ck: CKP, fv: null, who: 'Mina S.', cheered: false }, { ck: CKR, fv: null, who: 'Reza K.', cheered: !!o.cheered }];
      b.items = b.items.concat([sess]);
      if (o.items) b.items = o.items(b.items);
      return b;
    };
    const openFeed = async (b, extra) => {
      const o = await open(browser, Object.assign({ bell: b }, extra || {}));
      await waitTab(o.p);
      await o.p.evaluate(() => goTo('crew')); await H.settle(o.p);
      return o;
    };
    const dbl = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); e.click(); return true; }, sel);
    const toastOf = p => p.evaluate(() => { const t = document.getElementById('aaToast'); return !t || t.hidden ? null : t.innerText.replace(/\s+/g, ' ').trim(); });

    // 118 · Pass It On: from today's Trained Today people, up to two with no cheer from you, one tap each (the Inbox and Cheers this week on your own page)
    {
      const CKD = 'eeeeeeee-0000-4000-8000-000000000005', CKS = 'ffffffff-0000-4000-8000-000000000006';
      const mkP = o => { const b = mkBell(o); b.crew = b.crew.concat([{ ck: CKS, who: 'Sara T.', fv: null }]); return b; };   // the stub only cheers someone in the crew
      const cheerRow = [{ k: 'cheer', at: iso(now - 5 * 60e3), who: 'Dara N.', amir: false, ck: CKD, fv: null, word: 'Strong', back: true }];
      const people = [{ ck: CKP, fv: null, who: 'Mina S.', cheered: false }, { ck: CKR, fv: null, who: 'Reza K.', cheered: false }, { ck: CKS, fv: null, who: 'Sara T.', cheered: false }];
      const po = p => p.evaluate(() => ({ n: document.querySelectorAll('.cr-passon').length, t: ((document.querySelector('.cr-passon .po-t') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
        b: [...document.querySelectorAll('.cr-passon .po-go')].map(x => x.getAttribute('aria-label')) }));
      const inboxOf = async (b, extra) => {
        const o = await open(browser, Object.assign({ bell: b, seed: { _faceask: 'done' }, stub: { inbox: { rows: cheerRow } } }, extra || {}));
        await waitTab(o.p); await H.settle(o.p);
        await o.p.evaluate(() => goTo('inbox')); await H.settle(o.p);
        return o;
      };
      {
        const x = await inboxOf(mkP({ people }));
        let s = await po(x.p);
        C.check('Pass it on: in the Inbox with a cheer on it, today\'s people give a card naming two (not three) of them: "Pass it on. Mina and Reza trained today."', s.n === 1 && s.t === 'Pass it on. Mina and Reza trained today.' && s.b.join() === 'Cheer Mina,Cheer Reza', JSON.stringify(s));
        await x.p.evaluate(() => document.querySelector('.cr-passon .po-go').click()); await H.settle(x.p);
        const sent = await calls(x.p, 'crew_cheer');
        s = await po(x.p);
        C.check('…a tap sends crew_cheer for her (no word) and the card moves on to whoever is left: "Reza and Sara"', sent.length === 1 && sent[0].p_subject === CKP && s.n === 1 && s.t === 'Pass it on. Reza and Sara trained today.' && s.b.join() === 'Cheer Reza,Cheer Sara', JSON.stringify([sent, s]));
        await x.p.evaluate(() => document.querySelectorAll('.cr-passon .po-go')[0].click()); await H.settle(x.p);
        await x.p.evaluate(() => document.querySelectorAll('.cr-passon .po-go')[0].click()); await H.settle(x.p);
        s = await po(x.p);
        C.check('…after the last of them is cheered the card is gone (three crew_cheer calls in all)', s.n === 0 && (await calls(x.p, 'crew_cheer')).length === 3, JSON.stringify([s, (await calls(x.p, 'crew_cheer')).length]));
        C.check('…and no page errors', !x.p.errs.length, x.p.errs.join(' | '));
        await x.ctx.close();
      }
      {
        const x = await inboxOf(mkP({ people: [{ ck: CKP, fv: null, who: 'Mina S.', cheered: true }, { ck: CKR, fv: null, who: 'Reza K.', cheered: false }, { ck: CKS, fv: null, who: 'Sara T.', cheered: false }] }));
        const s = await po(x.p);
        C.check('Pass it on: a person the server says you cheered today (cheered: true) is skipped: "Reza and Sara"', s.t === 'Pass it on. Reza and Sara trained today.' && s.b.join() === 'Cheer Reza,Cheer Sara', JSON.stringify(s));
        await x.ctx.close();
      }
      {
        const x = await inboxOf(mkP({ people: [{ ck: CKP, fv: null, who: 'Mina S.', cheered: true }, { ck: CKR, fv: null, who: 'Reza K.', cheered: true }] }));
        C.check('Pass it on: everybody already cheered: no card', (await po(x.p)).n === 0);
        await x.ctx.close();
      }
      {
        const x = await inboxOf(mkP({ people: null }));
        C.check('Pass it on: a Bell whose "trained" line has no `people`: no card', (await po(x.p)).n === 0);
        await x.ctx.close();
      }
      {
        const x = await inboxOf(mkP({ people }), { stub: { inbox: { rows: [] } } });
        C.check('Pass it on: an Inbox with no cheer on it: no card', (await po(x.p)).n === 0);
        await x.ctx.close();
      }
      {
        const b = mkP({ people }); b.items = b.items.filter(i => i.t !== 'sess');
        const x = await inboxOf(b);
        C.check('Pass it on: no "trained today" line on the Bell: no card', (await po(x.p)).n === 0);
        await x.ctx.close();
      }
      for (const [what, me] of [['a non-member', { answer: 'no', can_post: false }], ['an athlete under 13', { under13: true, can_post: false }]]) {
        const x = await open(browser, { bell: mkP({ people, me }) });
        await waitTab(x.p); await H.settle(x.p);
        C.check('Pass it on: ' + what + ' never gets the card (crewPassOnHTML is empty)', await x.p.evaluate(() => crewPassOnHTML() === '' && crewPassOnPeople().length === 0));
        await x.ctx.close();
      }
      {
        const pg = { me: { cheers: { total: 1, season: 1, recent: [{ ck: CKD, who: 'Dara N.', fv: null, coach: false, word: 'Go', day: todayK }] } } };
        const x = await open(browser, { bell: mkP({ people }), seed: { _faceask: 'done' }, stub: { crewPages: pg } });
        await waitTab(x.p); await x.p.evaluate(() => openPlayer('me')); await H.settle(x.p);
        const s = await x.p.evaluate(() => { const c = document.querySelector('#crewplayer-body .cr-passon'), h = document.querySelector('#crewplayer-body h2[data-sec="cheers"]'); return { n: document.querySelectorAll('#crewplayer-body .cr-passon').length, under: !!(c && h && h.nextElementSibling === c), t: c ? c.querySelector('.po-t').textContent.replace(/\s+/g, ' ').trim() : '' }; });
        C.check('Pass it on: on your own page, under "Cheers this week", when someone cheered you: "Pass it on. Mina and Reza trained today."', s.n === 1 && s.under && s.t === 'Pass it on. Mina and Reza trained today.', JSON.stringify(s));
        await x.ctx.close();
        const e = await open(browser, { bell: mkP({ people }), seed: { _faceask: 'done' }, stub: { crewPages: { me: { cheers: { total: 0, season: 0, recent: [] } } } } });
        await waitTab(e.p); await e.p.evaluate(() => openPlayer('me')); await H.settle(e.p);
        C.check('…and not on your own page with no cheers on it', !(await e.p.$('#crewplayer-body .cr-passon')));
        await e.ctx.close();
      }
    }

    // 114 · the day's people as faces, under a heading that says the day and the count; the words line is not drawn beside them
    {
      const { ctx, p } = await openFeed(mkBell());
      const s = await p.evaluate(() => {
        const tt = document.querySelector('#crew-body .cr-tt');
        return !tt ? null : { head: tt.querySelector('.cr-th h2').textContent, ck: [...tt.querySelectorAll('.cr-ttp[data-ck]')].map(x => x.dataset.ck),
          names: [...tt.querySelectorAll('.cr-ttn')].map(x => x.textContent).join('|'), doors: [...tt.querySelectorAll('.cr-ttp .cr-ttb')].length, words: !!document.querySelector('#crew-body .cr-sess'),
          hint: (tt.querySelector('.cr-tth.cr-hint') || {}).textContent || null, cheered: tt.querySelectorAll('.is-cheered').length, mine: !!tt.querySelector('.is-me') };
      });
      C.check('Today (redesign stage 7): with `people` the row is headed Today, with a ringed face and a first name each', !!s && s.head === 'Today'
        && s.ck.join() === CKP + ',' + CKR && s.names === 'Mina|Reza' && s.doors === 2, JSON.stringify(s));
      C.check('…it replaces the words line (no "trained today" sentence beside the faces), shows no cheer yet and none of your own face when you did not train', !!s && !s.words && s.cheered === 0 && !s.mine, JSON.stringify(s));
      C.check('…today\'s card carries the hint, "Double-tap a face to cheer. Tap for their page."', !!s && s.hint === 'Double-tap a face to cheer. Tap for their page.', JSON.stringify(s));
      C.check('…and no page errors', !p.errs.length, p.errs.join(' | '));
      // one tap: the page, after a beat; it cheers nobody
      await p.evaluate(ck => document.querySelector('#crew-body .cr-ttp[data-ck="' + ck + '"] .cr-ttb').click(), CKP);
      await clock(p, 120);   // the clock: a single tap waits 250 ms for a second one (crewFaceTap); this looks before that
      const early = await p.evaluate(() => (document.querySelector('.screen.active') || {}).id);
      await H.until(p, () => (document.querySelector('.screen.active') || {}).id === 'screen-crewplayer', 1500); await H.settle(p);
      C.check('one tap on a face waits about 250 ms, then opens that person\'s page, and cheers nobody', early === 'screen-crew' && await p.evaluate(() => (document.querySelector('.screen.active') || {}).id === 'screen-crewplayer' && _playerCk)
        === CKP && !(await calls(p, 'crew_cheer')).length, early);
      await p.evaluate(() => document.querySelector('#screen-crewplayer .nav-back').click()); await H.settle(p);
      // a double tap: ONE crew_cheer, the face turns cheered, and it never also opens the page
      await dbl(p, '#crew-body .cr-ttp[data-ck="' + CKR + '"] .cr-ttb');
      await clock(p, 300);   // the clock: past the 250 ms single-tap wait, so a page that wrongly opened would show
      await H.until(p, () => !!document.querySelector('#crew-body .cr-ttp.is-cheered')); await H.settle(p);
      const ch = await calls(p, 'crew_cheer');
      const after = await p.evaluate(ck => { const f = document.querySelector('#crew-body .cr-ttp[data-ck="' + ck + '"]'); return { cls: f.className, clap: !!f.querySelector('.cr-ttc svg'), label: f.querySelector('.cr-ttb').getAttribute('aria-label'),
        screen: (document.querySelector('.screen.active') || {}).id, other: document.querySelectorAll('#crew-body .cr-ttp.is-cheered').length }; }, CKR);
      C.check('a double tap on a face cheers ONCE (crew_cheer with her key, no word), and never also opens the page', ch.length === 1 && ch[0].p_subject === CKR && ch[0].p_word === undefined && after.screen === 'screen-crew', JSON.stringify([ch, after.screen]));
      C.check('…that face is marked is-cheered with a small clap, and its label says "You cheered them today"; the other face is untouched', /is-cheered/.test(after.cls) && after.clap && /You cheered them today/.test(after.label) && after.other === 1, JSON.stringify(after));
      C.check('…and the toast says "Cheer sent to Reza"', /Cheer sent to Reza/.test(await toastOf(p) || ''));
      // the same face again: told politely, not sent
      await clock(p, 200);   // the clock: a tap within 450 ms of a double tap is ignored on purpose (_tapQuiet in crewBandTap)
      await dbl(p, '#crew-body .cr-ttp[data-ck="' + CKR + '"] .cr-ttb'); await H.settle(p);
      C.check('…the second double tap the same day says "Come back tomorrow" and is not even sent', (await calls(p, 'crew_cheer')).length === 1 && /Come back tomorrow/.test(await toastOf(p) || ''), String(await toastOf(p)));
      await ctx.close();
    }
    // 114 · the server already says she was cheered today: the face starts cheered, on every phone
    {
      const { ctx, p } = await openFeed(mkBell({ cheered: true }));
      const s = await p.evaluate(ck => { const f = document.querySelector('#crew-body .cr-ttp[data-ck="' + ck + '"]'); return f ? { cls: f.className, clap: !!f.querySelector('.cr-ttc') } : null; }, CKR);
      C.check('a face the server says you cheered today draws cheered from the start (class and clap), with no call made', !!s && /is-cheered/.test(s.cls) && s.clap && !(await calls(p, 'crew_cheer')).length, JSON.stringify(s));
      await dbl(p, '#crew-body .cr-ttp[data-ck="' + CKR + '"] .cr-ttb'); await H.settle(p);
      C.check('…and a double tap on it says "Come back tomorrow" and cheers nothing', /Come back tomorrow/.test(await toastOf(p) || '') && !(await calls(p, 'crew_cheer')).length, String(await toastOf(p)));
      await ctx.close();
    }
    // 114 · an old server (no `people`), and a server without stage96: the words line, exactly as it was
    for (const [what, b] of [['no `people` from the server', mkBell({ people: null })], ['`people` but no stage96', mkBell({ noLounge: true })]]) {
      const { ctx, p } = await openFeed(b);
      const s = await p.evaluate(() => ({ tt: !!document.querySelector('#crew-body .cr-tt'), faces: document.querySelectorAll('#crew-body .cr-ttp').length,
        words: [...document.querySelectorAll('#crew-body .cr-line.cr-sess .cr-lw')].map(l => l.textContent.replace(/\s+/g, ' ').trim()), react: !!document.querySelector('#crew-body .cr-sess .cr-react') }));
      C.check('Trained Today with ' + what + ': the old words line, "Mina S. and Reza K. trained today3 sessions", no faces and no reactions', !s.tt && s.faces === 0 && s.words[0] === 'Mina S. and Reza K. trained today3 sessions' && !s.react, JSON.stringify(s));
      await ctx.close();
    }
    // 120 · Add Yours: the viewer trained today, so their face is first; with a programme day finished today and not on the Bell, it carries a + that opens Tell the crew
    {
      const fin = p => p.evaluate(() => { localStorage.setItem(ATHLETE_ID + '_completed_d2', new Date().toDateString() + '|' + progToken()); renderCrew(); });
      const plus = p => p.evaluate(() => { const f = document.querySelector('#crew-body .cr-ttf-row > .cr-ttp'); return { first: !!f && f.classList.contains('is-me'), plus: !!document.querySelector('#crew-body .cr-ttp.is-me .cr-ttplus'),
        txt: (document.querySelector('#crew-body .cr-ttp.is-me .cr-ttplus') || {}).textContent || '', label: ((document.querySelector('#crew-body .cr-ttp.is-me .cr-ttb') || {}).getAttribute('aria-label')) || '', onclick: ((document.querySelector('#crew-body .cr-ttp.is-me .cr-ttb') || {}).getAttribute('onclick')) || '' }; });
      const a = await openFeed(mkBell({ mine: true }));
      let s = await plus(a.p);
      C.check('Add Yours: you trained today but finished no session here: your face is first, with no +, and it opens your page', s.first && !s.plus && /openPlayer\('me'\)/.test(s.onclick), JSON.stringify(s));
      await fin(a.p); await H.settle(a.p);
      s = await plus(a.p);
      C.check('…a programme day finished today and not yet posted: your face is first and carries the green +, labelled "Add a photo from today\'s session"', s.first && s.plus && s.txt === '+' && /Add a photo from today's session/.test(s.label) && /openCrewPost\('session', '2'\)/.test(s.onclick), JSON.stringify(s));
      await a.p.evaluate(() => document.querySelector('#crew-body .cr-ttp.is-me .cr-ttb').click()); await H.settle(a.p);
      C.check('…its tap opens Tell the crew for that day: "Day 2 done"', await a.p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible') && document.querySelector('#hist-overlay .readiness-eyebrow').textContent === 'Tell the crew' && document.querySelector('#hist-overlay .readiness-title').textContent === 'Day 2 done'));
      C.check('…and no page errors', !a.p.errs.length, a.p.errs.join(' | '));
      await a.ctx.close();
      // the same day, already told as a session post today: no +
      const told = mkBell({ mine: true, items: its => its.concat([{ t: 'post', id: 'own-sess', who: 'Alex R.', me: true, amir: false, kind: 'session', body: 'Day 2 done.', photo: false, session: { day: 2 }, at: iso(now - 600e3), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] }, replies: [] }]) });
      const t = await openFeed(told);
      await fin(t.p); await H.settle(t.p);
      s = await plus(t.p);
      C.check('…after that day is posted as a session today, the + is gone and your face opens your page', s.first && !s.plus && /openPlayer\('me'\)/.test(s.onclick), JSON.stringify(s));
      await t.ctx.close();
      // someone who did not train today has no face of their own on the card
      const n = await openFeed(mkBell({ mine: false }));
      await fin(n.p); await H.settle(n.p);
      C.check('…and when you did not train today there is no face of yours on the card, and so no +', await n.p.evaluate(() => !document.querySelector('#crew-body .cr-ttp.is-me') && !document.querySelector('#crew-body .cr-ttplus')));
      await n.ctx.close();
    }
    // 113 · replies fold: the newest shows, "View all N replies" opens the rest; one reply never folds
    {
      const rp = (id, who, ms) => ({ id, who, me: false, amir: false, body: 'Reply ' + id + '.', at: iso(now - ms) });
      const b = mkBell({ people: null, items: its => { its[0].replies = [rp('q0', 'Mina S.', 900e3)]; const ph = its.find(i => i.id === PHOTO); ph.replies = [rp('q1', 'Mina S.', 700e3), rp('q2', 'Reza K.', 500e3), rp('q3', 'Mina S.', 300e3)]; return its; } });
      const { ctx, p } = await openFeed(b);
      const f = await p.evaluate(id => { const x = document.querySelector('.cr-post[data-id="' + id + '"]'), m = x.querySelector('.cr-rep-more');
        return { shown: [...x.querySelectorAll('.cr-rep')].map(r => r.dataset.rid).join(), more: m ? m.textContent : null, first: !!m && !!(m.compareDocumentPosition(x.querySelector('.cr-rep')) & Node.DOCUMENT_POSITION_FOLLOWING),
          single: document.querySelector('.cr-post.amir .cr-rep-more') ? 'folded' : 'whole', singleN: document.querySelectorAll('.cr-post.amir .cr-rep').length }; }, PHOTO);
      C.check('three replies fold: only the newest shows, under a "View all 3 replies" line', f.shown === 'q3' && f.more === 'View all 3 replies' && f.first, JSON.stringify(f));
      C.check('…and one reply never folds: it just shows, with no "View all" line', f.single === 'whole' && f.singleN === 1, JSON.stringify(f));
      await p.evaluate(id => document.querySelector('.cr-post[data-id="' + id + '"] .cr-rep-more').click(), PHOTO); await H.settle(p);
      const o = await p.evaluate(id => { const x = document.querySelector('.cr-post[data-id="' + id + '"]'); return { shown: [...x.querySelectorAll('.cr-rep')].map(r => r.dataset.rid).join(), more: !!x.querySelector('.cr-rep-more') }; }, PHOTO);
      C.check('…"View all 3 replies" opens all three, oldest first, and the line goes', o.shown === 'q1,q2,q3' && !o.more, JSON.stringify(o));
      C.check('…and there is no "Reply…" line anywhere (the bubble in the icon row replaced it)', await p.evaluate(() => !document.querySelector('#crew-body .cr-rep-line') && [...document.querySelectorAll('#crew-body .cr-post .cr-icons .cr-rp')].length >= 2));
      await ctx.close();
    }
    // 113 · "Liked by" hides when nobody has liked, and comes back with the first like
    {
      const b = mkBell({ people: null, items: its => { its.find(i => i.id === PHOTO).kudos = { n: 0, mine: false, names: [] }; return its; } });
      const { ctx, p } = await openFeed(b);
      const lb = id => p.evaluate(i => { const x = document.querySelector('.cr-post[data-id="' + i + '"] .cr-lb'); return x ? { hidden: x.hidden, shown: getComputedStyle(x).display !== 'none', text: x.textContent.replace(/\s+/g, ' ').trim() } : null; }, id);
      const z = await lb(PHOTO), w = await lb(AMIR);
      C.check('"Liked by" is hidden when nobody has liked the post, and shown with the names when someone has', !!z && z.hidden && !z.shown && !!w && !w.hidden && w.shown && /^Liked by Mina S\./.test(w.text), JSON.stringify([z, w]));
      await p.evaluate(id => document.querySelector('.cr-post[data-id="' + id + '"] .cr-react .cr-ht').click(), PHOTO); await H.settle(p);
      const z2 = await lb(PHOTO);
      C.check('…the first like brings "Liked by" back, with "You" in it', !!z2 && !z2.hidden && z2.shown && /^Liked by .*You/.test(z2.text), JSON.stringify(z2));
      await p.evaluate(id => document.querySelector('.cr-post[data-id="' + id + '"] .cr-react .cr-ht').click(), PHOTO); await H.settle(p);
      C.check('…and taking it back hides it again', !!(await lb(PHOTO)) && (await lb(PHOTO)).hidden);
      await ctx.close();
    }
    // 112 · two taps on a line's words, a post's words or a post's photo like it, and never take a like back; a single tap on the photo still opens the viewer
    {
      // the SLIM row: it is only drawn with emblems absent (since 2026-11-20 stage96 + emblems.js make a card, section 21), so emblems.js is kept from loading
      const { ctx, p } = await openFeed(mkBell({ people: null }), { opts: { init: H.NO_EMBLEMS } });
      const kd = async t => (await calls(p, 'crew_kudos')).filter(x => x.p_target === t);
      await dbl(p, '#crew-body .cr-line:not(.cr-sess) .cr-lw'); await H.settle(p);
      C.check('two taps on a line\'s words like it (crew_kudos on, once), and the heart fills', (await kd(KEY)).length === 1 && (await kd(KEY))[0].p_on === true && await p.evaluate(() => !!document.querySelector('#crew-body .cr-line:not(.cr-sess) .cr-ht.is-on')));
      await dbl(p, '#crew-body .cr-line:not(.cr-sess) .cr-lw'); await H.settle(p);
      C.check('…two taps again never take it back: no second write, the heart stays filled', (await kd(KEY)).length === 1 && await p.evaluate(() => !!document.querySelector('#crew-body .cr-line:not(.cr-sess) .cr-ht.is-on')));
      await dbl(p, '.cr-post[data-id="' + AMIR + '"] .cr-body'); await H.settle(p);
      C.check('two taps on a post\'s words like the post', (await kd(AMIR)).length === 1 && (await kd(AMIR))[0].p_on === true);
      await dbl(p, '.cr-post[data-id="' + PHOTO + '"] .cr-ph'); await H.settle(p);
      C.check('two taps on a post\'s photo like it and do NOT open the viewer', (await kd(PHOTO)).length === 1 && await p.evaluate(() => !document.getElementById('crew-viewer').classList.contains('visible')));
      await p.evaluate(() => document.querySelector('#crew-body .cr-post:not(.amir) .cr-ph').click()); await H.until(p, () => document.getElementById('crew-viewer').classList.contains('visible'), 1500);
      C.check('…while one tap on the photo still opens it, after a short wait', await p.evaluate(() => document.getElementById('crew-viewer').classList.contains('visible')));
      await p.evaluate(() => closeCrewPhoto());
      // a phone zooms on a double-tap unless the target says it does not want to
      C.check('touch-action is manipulation on a post, a line, its photo and the row of faces (a double-tap likes, it never zooms the page)', await p.evaluate(() => ['#crew-body .cr-post', '#crew-body .cr-line.cr-slim', '#crew-body .cr-post .cr-ph']
        .every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).touchAction === 'manipulation'; })));
      C.check('…and no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
      // not joined: a double-tap offers the join instead of liking
      const n = await openFeed(mkBell({ people: null, me: { answer: null, can_post: false } }));
      await dbl(n.p, '.cr-post[data-id="' + AMIR + '"] .cr-body'); await H.settle(n.p);
      C.check('not joined: two taps on a post\'s words offer to join, and write nothing', /Join the crew to like a post/.test(await toastOf(n.p) || '') && !(await calls(n.p, 'crew_kudos')).length, String(await toastOf(n.p)));
      await n.ctx.close();
    }
  }

  // ── 21. MOMENT CARDS (2026-11-20, Amir: "go with your picks", direction A "Trophy Rows"; "i liked it") ───────────────────────────────────────────────
  // With stage96 (`lounge: 1`) AND emblems.js loaded, a Bell moment (t:'line') is ONE card, not a slim row: a badge, one big fact, who and the day's other moments in words,
  // the heart (Say hello instead on someone else's join, for a member). The slim row (round 10, Quiet Lines) is what is drawn without either. The checks above that look at
  // a slim row run on a fixture with no `lounge` (this file's bell()) or with emblems.js kept out (H.NO_EMBLEMS: section 20's double-tap, lounge.js's open()). Made-up people only.
  {
    const CKM = 'aaaaaaaa-0000-4000-8000-0000000000aa', CKP = 'cccccccc-0000-4000-8000-000000000001', CKR = 'dddddddd-0000-4000-8000-000000000002';
    const CKS = 'eeeeeeee-0000-4000-8000-000000000003', CKO = 'ffffffff-0000-4000-8000-000000000004', CKL = 'bbbbbbbb-0000-4000-8000-000000000005';
    const who = { [CKP]: 'Mina S.', [CKR]: 'Reza K.', [CKS]: 'Sara T.', [CKO]: 'Omid P.', [CKL]: 'Leila M.', [CKM]: 'Alex R.' };
    const K = n => 'mc-line-' + n;
    const ln = (n, ck, parts, o = {}) => Object.assign({ t: 'line', key: K(n), who: who[ck], me: false, ck, fv: null, at: iso(now - (n + 1) * 600e3), kudos: { n: 0, mine: false, names: [] }, parts }, o);
    const LINES = [
      ln(1, CKP, [{ k: 'level', n: 14 }]),
      ln(2, CKR, [{ k: 'best', lifts: ['Trap Bar Deadlift'], more: 0, bests: { 'Trap Bar Deadlift': { kg: 125, up: 5 } } }]),
      ln(3, CKS, [{ k: 'best', lifts: ['Goblet Squat', 'Overhead Press'], more: 0, bests: { 'Goblet Squat': { kg: 40, up: 2 }, 'Overhead Press': { kg: 60, up: 5 } } }]),
      ln(4, CKO, [{ k: 'best', lifts: ['Weighted Pull-Up'], more: 0, bests: { 'Weighted Pull-Up': { kg: 80, up: null } } }]),
      ln(5, CKL, [{ k: 'week', run: 5 }]),
      ln(6, CKP, [{ k: 'achievement', id: 'big_apple', name: 'Big Apple' }]),
      ln(7, CKR, [{ k: 'mark', item: 'century', at: 100 }]),
      ln(8, CKS, [{ k: 'cycle', n: 3 }]),
      ln(9, CKO, [{ k: 'joined' }]),
      ln(10, CKM, [{ k: 'joined' }], { me: true }),
      ln(11, CKL, [{ k: 'level', n: 14 }, { k: 'best', lifts: ['Barbell Back Squat'], more: 0, bests: { 'Barbell Back Squat': { kg: 140, up: 3 } } }, { k: 'week', run: 5 }]),
      ln(12, CKO, [{ k: 'open', text: 'entered the Monthly Open' }]),
    ];
    const mkCards = (o = {}) => {
      const b = bell(Object.assign({ answer: 'yes', can_post: true, ck: CKM, fv: null }, o.me || {}));
      b.lounge = 1;
      b.week = { members: 6, sessions: 14, held: 3 };
      b.crew = Object.keys(who).map(ck => ({ ck, who: who[ck], fv: null }));
      b.items = LINES.map(l => JSON.parse(JSON.stringify(l)));
      return b;
    };
    const openCards = async (o = {}, extra) => {
      const x = await open(browser, Object.assign({ bell: mkCards(o) }, extra || {}));
      await waitTab(x.p);
      await x.p.evaluate(() => goTo('crew')); await H.settle(x.p);
      return x;
    };
    const cardOf = (p, n) => p.evaluate(k => {
      const c = document.querySelector('#crew-body .cr-line[data-key="' + k + '"]');
      if (!c) return null;
      const q = s => c.querySelector(s), t = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
      return { mc: c.classList.contains('cr-mc'), slim: c.classList.contains('cr-slim'), cls: c.className, big: t('.cr-mcbig'), sub: t('.cr-mcsub'), clay: [...c.querySelectorAll('.cr-mcbig .c')].map(x => x.textContent.trim()),
        lift: q('.lift') ? q('.lift').getAttribute('translate') : null, btn: !!q('button.cr-mcb'), spanBadge: !!q('span.cr-mcb'), svg: !!q('.cr-mcb svg.aae'), disc: t('.cr-mcd'), face: !!q('.cr-mcf'), nw: t('.cr-mcf .cr-mcnew'),
        kw: !!q('small[data-kw]'), heart: !!q('.cr-react[data-mode="heart"][data-count="1"] .cr-ht'), hi: t('button.cr-sayhi.cr-mchi'), hiLabel: q('button.cr-sayhi') ? q('button.cr-sayhi').getAttribute('aria-label') : null,
        inLines: !!c.closest('.cr-lines'), kg: /kg/i.test(c.textContent) };
    }, K(n));

    {
      const { ctx, p } = await openCards();
      const c = {}; for (let n = 1; n <= 12; n++) c[n] = await cardOf(p, n);
      const J = n => JSON.stringify(c[n]);
      C.check('cards: with `lounge: 1` and emblems loaded, a moment is a card (div.cr-line.cr-mc.cr-mc-<kind>), never a slim row', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].every(n => c[n] && c[n].mc && !c[n].slim)
        && c[1].cls.includes('cr-mc-level') && c[2].cls.includes('cr-mc-best') && c[5].cls.includes('cr-mc-week') && c[6].cls.includes('cr-mc-achievement') && c[7].cls.includes('cr-mc-mark')
        && c[8].cls.includes('cr-mc-cycle') && c[9].cls.includes('cr-mc-joined'), [1, 2, 5, 6].map(J).join(' '));
      C.check('card, level: "Level 14" with the number in clay, a picture badge (the emblem, no button), the heart and the "liked by / when" line', !!c[1] && c[1].big === 'Level 14' && c[1].clay.join() === '14' && c[1].spanBadge && c[1].svg && !c[1].btn
        && c[1].heart && c[1].kw && /^Mina S\. · a new level/.test(c[1].sub), J(1));
      C.check('card, best with a weight and a gain (`bests`): "125 kg +5" with the "+5" in clay, the lift in the small line (translate=no)', !!c[2] && /^125\s*kg \+5$/.test(c[2].big) && c[2].clay.join() === '+5' && /Trap Bar Deadlift/.test(c[2].sub) && c[2].lift === 'no' && c[2].heart, J(2));
      C.check('card, best on several lifts: the lift with the biggest gain leads ("60 kg +5")', !!c[3] && /^60\s*kg \+5$/.test(c[3].big) && /Overhead Press/.test(c[3].sub), J(3));
      C.check('card, a first best (`up: null`): the weight alone, "80 kg", no "+"', !!c[4] && /^80\s*kg$/.test(c[4].big) && !/\+/.test(c[4].big) && !c[4].clay.length && /Weighted Pull-Up/.test(c[4].sub), J(4));
      C.check('card, week: "5 weeks in a row" with "in a row" in clay and an emblem badge', !!c[5] && c[5].big === '5 weeks in a row' && c[5].clay.join() === 'in a row' && c[5].svg && !c[5].btn, J(5));
      C.check('card, achievement: its name big, its emblem as a BUTTON badge, "a new achievement" when the rule is not known', !!c[6] && c[6].big === 'Big Apple' && c[6].btn && c[6].svg && /· a new achievement$/.test(c[6].sub), J(6));
      C.check('card, mark (century 100): "100 sessions with Amir", the tier\'s emblem as a button', !!c[7] && c[7].big === '100 sessions with Amir' && c[7].btn && c[7].svg && c[7].clay.join() === 'sessions with Amir', J(7));
      C.check('card, cycle: "Cycle 3 done" with a CYCLE 3 disc', !!c[8] && c[8].big === 'Cycle 3 done' && /^CYCLE\s*3$/.test(c[8].disc) && !c[8].svg, J(8));
      C.check('card, someone else\'s join (you are a member): a face with NEW, "Welcome, Omid", and Say hello in place of the heart', !!c[9] && c[9].cls.includes('cr-mc-joined') && c[9].face && c[9].nw === 'NEW' && c[9].big === 'Welcome, Omid'
        && c[9].hi === 'Say hello' && c[9].hiLabel === 'Say hello to Omid' && !c[9].heart, J(9));
      C.check('card, your own join: "Welcome to the crew", no heart (your own item never carries one, 2026-10-20) and no Say hello', !!c[10] && c[10].big === 'Welcome to the crew' && c[10].face && !c[10].heart && !c[10].hi, J(10));
      C.check('lead by rank: a line with a level, a best and a held week leads with the best and the others are words in the small line', !!c[11] && c[11].cls.includes('cr-mc-best') && /140\s*kg \+3/.test(c[11].big)
        && /reached level 14/.test(c[11].sub) && /held a week, 5 in a row/.test(c[11].sub), J(11));
      C.check('a line with only an `open` part stays a slim row, inside .cr-lines', !!c[12] && c[12].slim && !c[12].mc && c[12].inLines && c[12].heart, J(12));
      const grp = await p.evaluate(() => ({ cardsInLines: document.querySelectorAll('.cr-lines .cr-mc').length, cards: document.querySelectorAll('#crew-body .cr-mc').length,
        slimOutside: document.querySelectorAll('#crew-body .cr-slim').length - document.querySelectorAll('.cr-lines .cr-slim').length, lineKids: [...document.querySelectorAll('.cr-lines > *')].every(x => x.classList.contains('cr-slim')) }));
      C.check('cards never sit inside .cr-lines (eleven cards outside it, the one slim row alone inside)', grp.cardsInLines === 0 && grp.cards === 11 && grp.slimOutside === 0 && grp.lineKids, JSON.stringify(grp));
      // the achievement badge is a button: it opens the sheet of what it is
      await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] button.cr-mcb').click(), K(6)); await H.settle(p);
      const sh = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), em: !!m.querySelector('.cab-sh-em svg'), t: (m.querySelector('.readiness-title') || {}).textContent || '', meta: (m.querySelector('.cab-meta') || {}).textContent || '' }; });
      C.check('the achievement badge button opens the sheet: its emblem, "Big Apple", "Won by Mina S."', sh.open && sh.em && sh.t === 'Big Apple' && /^Won by Mina S\./.test(sh.meta), JSON.stringify(sh));
      await p.evaluate(() => history.back()); await H.settle(p);
      // the heart on a card is the same heart: it writes crew_kudos
      await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] .cr-react .cr-ht').click(), K(1)); await H.settle(p);
      const kd = (await calls(p, 'crew_kudos')).filter(x => x.p_target === K(1));
      C.check('the heart on a card writes crew_kudos (on) and fills', kd.length === 1 && kd[0].p_on === true && await p.evaluate(k => !!document.querySelector('#crew-body .cr-line[data-key="' + k + '"] .cr-ht.is-on'), K(1)), JSON.stringify(kd));
      // two taps on the card's big words like it, as on a slim row
      await p.evaluate(k => { const e = document.querySelector('#crew-body .cr-line[data-key="' + k + '"] .cr-mcbig'); e.click(); e.click(); }, K(5)); await H.settle(p);
      const kd5 = (await calls(p, 'crew_kudos')).filter(x => x.p_target === K(5));
      C.check('two taps on a card\'s big words like it (crew_kudos on, once)', kd5.length === 1 && kd5[0].p_on === true, JSON.stringify(kd5));
      C.check('cards: no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    // you cannot post (not a member): no Say hello on a join card, the heart stands there
    {
      const { ctx, p } = await openCards({ me: { can_post: false } });
      const j = await cardOf(p, 9);
      C.check('card, someone\'s join when you cannot post: the heart, no Say hello', !!j && j.mc && j.heart && !j.hi, JSON.stringify(j));
      await ctx.close();
    }
    // an emblem that throws: that moment falls back to the slim row, the rest stay cards, nothing errors
    {
      const { ctx, p } = await openCards();
      await p.evaluate(() => { window.AAEmblem.level = () => { throw new Error('no drawing'); }; renderCrew(); }); await H.settle(p);
      const a = await cardOf(p, 1), b = await cardOf(p, 2);
      C.check('an emblem that throws: the level moment is a slim row again, the best is still a card, and nothing errors', !!a && a.slim && !a.mc && !!b && b.mc && !p.errs.length, JSON.stringify([a && a.cls, b && b.cls, p.errs.join(' | ')]));
      await ctx.close();
    }
    // no AAEmblem (emblems.js never loaded): every line is a slim row, in .cr-lines, with the heart; a join keeps its (slim) Say hello
    {
      const { ctx, p } = await openCards({}, { opts: { init: H.NO_EMBLEMS } });
      const s = await p.evaluate(() => ({ em: typeof window.AAEmblem, on: crewMcOn(), cards: document.querySelectorAll('#crew-body .cr-mc').length, slim: document.querySelectorAll('#crew-body .cr-line.cr-slim').length,
        lines: document.querySelectorAll('#crew-body .cr-lines > .cr-slim').length, hearts: document.querySelectorAll('#crew-body .cr-slim .cr-react[data-mode="heart"] .cr-ht').length,
        hi: [...document.querySelectorAll('#crew-body .cr-slim .cr-sayhi')].map(b => b.getAttribute('aria-label')), mchi: document.querySelectorAll('.cr-mchi').length }));
      C.check('without AAEmblem the slim rows (Quiet Lines) are drawn as before: no card, twelve slim rows in .cr-lines, a heart on each but your own, Say hello on the join', s.em === 'undefined' && !s.on && s.cards === 0 && s.slim === 12 && s.lines === 12 && s.hearts === 11
        && s.hi.join() === 'Say hello to Omid' && s.mchi === 0, JSON.stringify(s));
      C.check('…no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    // without stage96 (no `lounge`) the slim rows too, even with emblems loaded
    {
      const b = mkCards(); delete b.lounge;
      const { ctx, p } = await openCards({}, { bell: b });
      const s = await p.evaluate(() => ({ em: typeof window.AAEmblem, cards: document.querySelectorAll('#crew-body .cr-mc').length, slim: document.querySelectorAll('#crew-body .cr-line.cr-slim').length }));
      C.check('without stage96 (no `lounge`) the slim rows are drawn even with emblems loaded', s.em === 'object' && s.cards === 0 && s.slim === 12, JSON.stringify(s));
      await ctx.close();
    }

    // THE FAN (2026-11-24, Amir, asked how three achievements on one day should show: "Build the fan (A)"). Three won together were one emblem with a door and two names that could not be
    // tapped. A line with two or more achievements or marks that can be opened is one card whose badge is a fan of their emblems (three at most, the lead on top), "3 achievements" (or "trophies"
    // when a mark is in it), every name in the small line; the badge opens a list and each row is its own door, ‹ Back to the list. An honour still leads; a line with one is the old card.
    {
      const A = (id, name) => ({ k: 'achievement', id, name });
      const FL = [
        ln(21, CKP, [A('big_apple', 'Big Apple'), A('first_blood', 'First Blood'), A('back_to_back', 'Back To Back')]),
        ln(22, CKR, [{ k: 'level', n: 9 }, A('big_apple', 'Big Apple'), { k: 'mark', item: 'century', at: 100 }]),
        ln(23, CKS, [A('double_up', 'Double Up'), A('big_apple', 'Big Apple'), A('first_blood', 'First Blood'), A('back_to_back', 'Back To Back')]),
        ln(24, CKO, [{ k: 'honour', honour: 'sessions', month: '2026-10-01' }, A('big_apple', 'Big Apple'), A('first_blood', 'First Blood')]),
        ln(25, CKM, [A('big_apple', 'Big Apple'), A('first_blood', 'First Blood')], { me: true }),
        ln(26, CKL, [A('big_apple', 'Big Apple')]),
      ];
      const fanBell = () => { const b = mkCards(); b.items = FL.map(l => JSON.parse(JSON.stringify(l))); return b; };
      const fanOf = (p, n) => p.evaluate(k => {
        const c = document.querySelector('#crew-body .cr-line[data-key="' + k + '"]');
        if (!c) return null;
        const it = BELL.items.find(x => x.key === k); let md = []; try { md = crewMcMedals(it, crewMomentLead(it)); } catch (e) { md = []; }   // an emblem that throws has no medals to name
        return { cls: c.className, slim: c.classList.contains('cr-slim'), big: (c.querySelector('.cr-mcbig') || {}).textContent, clay: [...c.querySelectorAll('.cr-mcbig .c')].map(x => x.textContent).join(),
          svgs: c.querySelectorAll('.cr-fan svg').length, fanCls: (c.querySelector('.cr-fan') || {}).className || '', btns: c.querySelectorAll('button.cr-mcb').length, fanBtn: c.querySelectorAll('button.cr-mcfan').length,
          aria: c.querySelector('button.cr-mcfan') ? c.querySelector('button.cr-mcfan').getAttribute('aria-label') : null, spans: [...c.querySelectorAll('.cr-mcsub > span:not(.cr-nb)')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
          names: md.map(m => m.d.name), sub: (c.querySelector('.cr-mcsub') || c).textContent.replace(/\s+/g, ' ').trim(), h: c.getBoundingClientRect().height, w: c.getBoundingClientRect().width, heart: !!c.querySelector('.cr-ht') };
      }, K(n));
      const sheetOf = p => p.evaluate(() => {
        const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal'), q = s => (m.querySelector(s) || {}).textContent || '';
        return { open: ov.classList.contains('visible'), eyebrow: q('.readiness-eyebrow'), title: q('.readiness-title'), sub: q('.readiness-sub').replace(/\s+/g, ' ').trim(), meta: q('.cab-meta'),
          rows: [...m.querySelectorAll('.cr-mrow')].map(r => ({ t: r.querySelector('.t').textContent, q: (r.querySelector('.q') || {}).textContent || '', svg: !!r.querySelector('.cr-mre svg'), c: r.querySelector('.c').textContent })),
          back: !!m.querySelector('.sheet-back'), em: !!m.querySelector('.cab-sh-em svg') };
      });
      {
        const { ctx, p } = await openCards({}, { bell: fanBell() });
        const f = {}; for (let n = 21; n <= 26; n++) f[n] = await fanOf(p, n);
        const J = n => JSON.stringify(f[n]);
        C.check('fan: three achievements on one line are ONE card, `cr-mc-fan`, "3 achievements" as one text (no clay part), a fan of three emblems in a single button', !!f[21] && f[21].cls.includes('cr-mc-fan') && !f[21].slim && f[21].big === '3 achievements' && f[21].clay === ''
          && f[21].svgs === 3 && f[21].fanCls.includes('n3') && f[21].btns === 1 && f[21].fanBtn === 1 && f[21].aria === 'What these are', J(21));
        C.check('fan: every name is in the small line, each in its own span, the lead first, none said twice or as "earned …"', !!f[21] && f[21].names.length === 3
          && f[21].spans.join('|') === f[21].names.join('|') && !/earned/.test(f[21].sub) && f[21].names[0] === 'Big Apple', J(21));
        C.check('fan: the card keeps its heart and its width (the same card, not a new kind of row), and is not much taller than a one-medal card', !!f[21] && !!f[26] && f[26].cls.includes('cr-mc-achievement') && !f[26].cls.includes('cr-mc-fan')
          && f[21].h <= f[26].h + 48 && f[21].heart && f[21].w === f[26].w, [f[21] && f[21].h, f[26] && f[26].h, f[21] && f[21].w, f[26] && f[26].w].join(' vs '));
        C.check('fan: one achievement stays the card it was (no fan, its own badge button, "a new achievement")', !!f[26] && f[26].svgs === 0 && f[26].btns === 1 && f[26].fanBtn === 0 && f[26].big === 'Big Apple' && /a new achievement$/.test(f[26].sub), J(26));
        C.check('fan: a mark and an achievement together are "2 trophies", two emblems, the lead (the mark) first, and the level is still said in words', !!f[22] && f[22].cls.includes('cr-mc-fan') && f[22].cls.includes('cr-mc-mark')
          && f[22].big === '2 trophies' && f[22].svgs === 2 && f[22].fanCls.includes('n2') && f[22].names[0] === '100 sessions with Amir' && f[22].names[1] === 'Big Apple' && /reached level 9/.test(f[22].sub) && !/earned/.test(f[22].sub), J(22));
        C.check('fan: four medals show three emblems and "4 achievements", the three names and "+1 more"', !!f[23] && f[23].big === '4 achievements' && f[23].svgs === 3 && f[23].spans[f[23].spans.length - 1] === '+1 more' && f[23].names.length === 4
          && f[23].spans.slice(0, 3).join('|') === f[23].names.slice(0, 3).join('|'), J(23));
        C.check('fan: an honour still leads (no fan), the achievements stay as words under it', !!f[24] && f[24].cls.includes('cr-mc-honour') && f[24].svgs === 0 && /earned Big Apple/.test(f[24].sub), J(24));
        C.check('fan: your own line is a fan too, with no heart (your own item never carries one)', !!f[25] && f[25].cls.includes('cr-mc-fan') && f[25].big === '2 achievements' && f[25].svgs === 2 && !f[25].heart, J(25));
        // the badge opens the list: one row per medal, its emblem, its name, its kind, a ›
        await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] button.cr-mcfan').click(), K(21)); await H.settle(p);
        const sh = await sheetOf(p);
        C.check('fan: the badge opens the list: "Achievements", "3 achievements", "Won by Mina S. · <day>", three rows each with its emblem, its name and a ›, no ‹ Back (nothing is behind it)', sh.open && sh.eyebrow === 'Achievements' && sh.title === '3 achievements'
          && /^Won by Mina S\. · \S/.test(sh.sub) && sh.rows.length === 3 && sh.rows.every(r => r.svg && r.t && r.c === '›') && sh.rows.map(r => r.t).join('|') === f[21].names.join('|') && !sh.back, JSON.stringify(sh));
        // a row is a door to that one; ‹ Back comes back to the list
        await p.evaluate(() => document.querySelectorAll('#hist-overlay .cr-mrow')[1].click()); await H.settle(p);
        const d1 = await sheetOf(p);
        C.check('fan: the second row opens that one\'s own sheet (its emblem, its name, "Won by Mina S.") with a ‹ Back', d1.open && d1.em && d1.title === f[21].names[1] && /^Won by Mina S\./.test(d1.meta) && d1.back, JSON.stringify(d1));
        await p.evaluate(() => document.querySelector('#hist-overlay .sheet-back').click()); await H.settle(p);
        const d2 = await sheetOf(p);
        C.check('fan: ‹ Back puts the list back, three rows, and nothing is behind it any more', d2.open && d2.rows.length === 3 && d2.title === '3 achievements' && !d2.back, JSON.stringify(d2));
        await p.evaluate(() => history.back()); await H.settle(p);
        const closed = await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible'));
        C.check('fan: the phone\'s Back closes the list', closed, String(closed));
        // the mixed line says "Trophies"; the four-medal line lists all four, not three
        await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] button.cr-mcfan').click(), K(22)); await H.settle(p);
        const m2 = await sheetOf(p);
        C.check('fan: the list of a mark and an achievement says "Trophies", "2 trophies", two rows', m2.eyebrow === 'Trophies' && m2.title === '2 trophies' && m2.rows.length === 2 && m2.rows[0].t === '100 sessions with Amir', JSON.stringify(m2));
        await p.evaluate(() => history.back()); await H.settle(p);
        await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] button.cr-mcfan').click(), K(23)); await H.settle(p);
        const m4 = await sheetOf(p);
        C.check('fan: the list holds all four medals (the card shows three emblems, the list is never cut)', m4.title === '4 achievements' && m4.rows.length === 4, JSON.stringify(m4));
        await p.evaluate(() => history.back()); await H.settle(p);
        await p.evaluate(k => document.querySelector('#crew-body .cr-line[data-key="' + k + '"] button.cr-mcfan').click(), K(25)); await H.settle(p);
        const mm = await sheetOf(p);
        C.check('fan: your own list reads "Won <day>", not "Won by You"', mm.open && mm.rows.length === 2 && /^Won \S/.test(mm.sub) && !/Won by/.test(mm.sub), JSON.stringify(mm));
        C.check('fan: no page errors', !p.errs.length, p.errs.join(' | '));
        await ctx.close();
      }
      // an emblem that will not draw: the fan line is a slim row again, and the rest stay cards
      {
        const { ctx, p } = await openCards({}, { bell: fanBell() });
        await p.evaluate(() => { window.AAEmblem.ach = () => { throw new Error('no drawing'); }; renderCrew(); }); await H.settle(p);
        const a = await fanOf(p, 21), b = await fanOf(p, 22);
        C.check('fan: an emblem that throws turns that line into the slim row, no fan, and nothing errors', !!a && a.slim && a.svgs === 0 && !!b && !p.errs.length, JSON.stringify([a && a.cls, b && b.cls, p.errs.join(' | ')]));
        await ctx.close();
      }
      // 320 px, in dark mode: the three emblems and the words fit, nothing runs off the card
      {
        const { ctx, p } = await openCards({}, { bell: fanBell(), opts: { w: 320, h: 700 } });
        await p.evaluate(() => document.body.setAttribute('data-dark', '1')); await H.settle(p);
        const g = await p.evaluate(k => {
          const c = document.querySelector('#crew-body .cr-line[data-key="' + k + '"]'), r = c.getBoundingClientRect(), t = c.querySelector('.cr-mct').getBoundingClientRect(), b = c.querySelector('button.cr-mcfan').getBoundingClientRect();
          const fan = [...c.querySelectorAll('.cr-fan svg')].map(s => s.getBoundingClientRect()), last = fan[fan.length - 1];
          return { card: Math.round(r.width), text: Math.round(t.width), badge: [Math.round(b.width), Math.round(b.height)], inside: fan.every(s => s.left >= b.left - 1 && s.right <= b.right + 1), overflowX: document.documentElement.scrollWidth > innerWidth + 1, lastLeft: Math.round(last.left - fan[0].left) };
        }, K(21));
        C.check('fan: at 320 px in dark mode the badge is still 56 × 56 (a target you can hit), the three emblems sit inside it, the words keep some width and the page does not scroll sideways', g.badge[0] >= 44 && g.badge[1] >= 44 && g.inside && g.text >= 100 && !g.overflowX, JSON.stringify(g));
        await ctx.close();
      }
      // in Farsi the count, the word and the badge's label are Farsi (the names are the catalogue's, in its own word list)
      {
        const { ctx, p } = await openCards({}, { bell: fanBell(), opts: { init: "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');" } });
        await H.settle(p);
        const s = await p.evaluate(k => { const c = document.querySelector('#crew-body .cr-line[data-key="' + k + '"]'); return { big: c.querySelector('.cr-mcbig').textContent.replace(/\s+/g, ' ').trim(), aria: c.querySelector('button.cr-mcfan').getAttribute('aria-label') }; }, K(21));
        const s4 = await p.evaluate(k => [...document.querySelectorAll('#crew-body .cr-line[data-key="' + k + '"] .cr-mcsub > span')].map(x => x.textContent.trim()).pop(), K(23));
        C.check('fan, in Farsi: "۳ دستاورد", the badge\'s label "این‌ها چه هستند", and the "+1 more" is Farsi', /^۳\s*دستاورد$/.test(s.big) && s.aria === 'این‌ها چه هستند' && /^۱\s*مورد دیگر$/.test(s4), JSON.stringify([s, s4]));
        await ctx.close();
      }
    }
  }

  // ── 22. VOTE TO SEE, CAUGHT UP, SHOW YOUR FACE (ideas 116, 117, 119; Amir 2026-11-20 "build 116, 117 and 119") ───────────────────────────────────────
  // 116: while the week is open and you have not voted, the Toss halves show only their words (no faces, no number, `is-hidden`); a vote, a closed week or an age under 13 shows
  // the bars, up to three faces and the percent (`is-shown`). Last week's answer is one line under it (stage114, `weekly.last`).
  // 117: what reached the Bell since this visit began (`<id>_crewseen_at`, read in openCrew() before the render writes it) wears `is-new`, the day heading counts them and one
  // "You're all caught up" line marks the end of the new part. 119: the face ask on your own page (the Inbox half is in inbox.js section 13). Made-up people only.
  {
    const nextSun = () => { const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const T1 = 'a1111111-0000-4000-8000-000000000001', T2 = 'a1111111-0000-4000-8000-000000000002', T3 = 'a1111111-0000-4000-8000-000000000003', T4 = 'a1111111-0000-4000-8000-000000000004';
    const fk = n => ({ ck: 'b1111111-0000-4000-8000-00000000000' + n, fv: null, who: ['Mina S.', 'Reza K.', 'Sara T.', 'Omid P.', 'Leila M.'][n - 1] });
    const WK = (o = {}) => Object.assign({ week: '2026-W47', q: 'Pull-ups or chin-ups?', a: 'Pull-ups', b: 'Chin-ups', open: true, closes: nextSun(), mine: null,
      votes: { a: 3, b: 1, fa: [fk(1), fk(2), fk(3), fk(4)], fb: [fk(5)] } }, o);
    const tossBell = (w, me) => { const b = bell(Object.assign({ answer: 'yes', can_post: true }, me || {})); if (w !== undefined) b.weekly = w; return b; };
    const openToss = async (w, me, extra) => {
      const x = await open(browser, Object.assign({ bell: tossBell(w, me) }, extra || {}));
      await waitTab(x.p); await x.p.evaluate(() => goTo('crew')); await H.settle(x.p);
      return x;
    };
    const toss = p => p.evaluate(() => {
      const t = document.querySelector('#crew-body .cr-toss');
      if (!t) return null;
      const h = [...t.querySelectorAll('.cr-half')];
      return { tags: h.map(x => x.tagName).join(), cls: h.map(x => x.classList.contains('is-hidden') ? 'hidden' : x.classList.contains('is-shown') ? 'shown' : '?').join(), labels: h.map(x => x.querySelector('.l').textContent).join('|'),
        n: h.map(x => (x.querySelector('.n') || {}).textContent || '').join('|'), p: h.map(x => { const b = x.querySelector('.bar'); return b ? b.getAttribute('style') : ''; }).join('|'),
        faces: h.map(x => x.querySelectorAll('.cr-fl').length).join(), bars: h.map(x => x.querySelectorAll('.bar').length).join(), aria: h.map(x => x.getAttribute('aria-label')).join(' // '),
        ft: t.querySelector('.ft').textContent, last: t.querySelector('.cr-tosslast') ? t.querySelector('.cr-tosslast').textContent.replace(/\s+/g, ' ').trim() : null };
    });
    const toastOf = p => p.evaluate(() => { const t = document.getElementById('aaToast'); return !t || t.hidden ? null : t.innerText.replace(/\s+/g, ' ').trim(); });
    // 116, before a vote: words only
    {
      const { ctx, p } = await openToss(WK());
      const s = await toss(p);
      C.check('vote to see: before a vote the halves show their words only (is-hidden: no number, no face, no bar)', !!s && s.cls === 'hidden,hidden' && s.labels === 'Pull-ups|Chin-ups' && s.n === '|' && s.faces === '0,0' && s.bars === '0,0' && s.tags === 'BUTTON,BUTTON', JSON.stringify(s));
        C.check('…the foot says "Vote to see the answers. Closes Sunday."', !!s && s.ft === 'Vote to see the answers. Closes Sunday.', s && s.ft);
      C.check('…and a half\'s label names only the words and "Tap to vote and see the answers", never a number', !!s && /Pull-ups\. Tap to vote and see the answers/.test(s.aria) && !/\d+ votes?|%/.test(s.aria), s && s.aria);
      // a vote reveals
      await p.evaluate(() => document.querySelector('.cr-half[data-side="b"]').click()); await H.settle(p);
      const v = await toss(p);
      const votes = await calls(p, 'crew_vote');
      C.check('a vote reveals the bars: Pull-ups 60% and Chin-ups 40% (3 and 2 of 5), the numbers and faces back', !!v && v.cls === 'shown,shown' && v.n === '60%|40%' && /--p:\s*60%/.test(v.p.split('|')[0]) && /--p:\s*40%/.test(v.p.split('|')[1]) && v.bars === '1,1' && v.faces === '3,2', JSON.stringify(v));
      C.check('…the foot reads "5 votes. Closes Sunday." and the half you chose says so', !!v && v.ft === '5 votes. Closes Sunday.' && /Chin-ups\. 2 votes, 40%\. Your vote/.test(v.aria) && /Pull-ups\. 3 votes, 60%/.test(v.aria), v && (v.ft + ' ' + v.aria));
      C.check('…crew_vote went once with side b', votes.length === 1 && votes[0].p_side === 'b', JSON.stringify(votes));
      C.check('…it stays shown on the next render (the vote is on the phone\'s copy)', await p.evaluate(() => { renderCrew(); return document.querySelectorAll('.cr-half.is-shown').length === 2 && !document.querySelector('.cr-half.is-hidden'); }));
      C.check('vote to see: no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    // already voted when the page opens: percents are rounded shares
    {
      const { ctx, p } = await openToss(WK({ mine: 'b', votes: { a: 1, b: 2, fa: [fk(1)], fb: [fk(2), fk(3)] } }));
      const s = await toss(p);
      C.check('voted before the page opened: shown at once, shares rounded (1 of 3 is 33%, 2 of 3 is 67%), foot "3 votes. Closes Sunday."', !!s && s.cls === 'shown,shown' && s.n === '33%|67%' && s.ft === '3 votes. Closes Sunday.', JSON.stringify(s));
      await ctx.close();
    }
    // a closed week
    {
      const { ctx, p } = await openToss(WK({ open: false }));
      const s = await toss(p);
      C.check('a closed week shows the numbers without a vote (75% and 25%, three faces in the big half), nothing to tap, the foot "Closed"', !!s && s.cls === 'shown,shown' && s.n === '75%|25%' && s.faces === '3,1' && s.tags === 'DIV,DIV' && s.ft === 'Closed', JSON.stringify(s));
      await ctx.close();
    }
    // under 13
    {
      const { ctx, p } = await openToss(WK(), { under13: true, can_post: false, answer: null });
      const s = await toss(p);
      await p.evaluate(() => { const h = document.querySelector('.cr-half'); h.click(); });
      await H.settle(p);
      C.check('under 13: the numbers show (75% and 25%), no faces, nothing to tap, and a tap sends no vote', !!s && s.cls === 'shown,shown' && s.n === '75%|25%' && s.faces === '0,0' && s.tags === 'DIV,DIV' && !(await calls(p, 'crew_vote')).length, JSON.stringify(s));
      await ctx.close();
    }
    // a non-member
    {
      const { ctx, p } = await openToss(WK(), { answer: null, can_post: false });
      const s = await toss(p);
      C.check('a non-member sees hidden halves too (the number waits for a vote that needs a join)', !!s && s.cls === 'hidden,hidden' && s.n === '|' && s.faces === '0,0' && s.tags === 'BUTTON,BUTTON', JSON.stringify(s));
      await p.evaluate(() => document.querySelector('.cr-half[data-side="a"]').click()); await H.settle(p);
      const t = await toastOf(p), act = await p.evaluate(() => (document.querySelector('#aaToast .aa-toast-go') || {}).textContent || '');
      C.check('…a tap offers to join ("Join the crew to vote." with the Join the crew button) and sends no vote', /Join the crew to vote\./.test(t || '') && act === 'Join the crew' && !(await calls(p, 'crew_vote')).length, JSON.stringify([t, act]));
      await ctx.close();
    }
    // last week's answer (stage114)
    {
      const last = { q: 'Squat or deadlift?', a: 'Squat', b: 'Deadlift', na: 7, nb: 4, mine: null };
      const { ctx, p } = await openToss(WK({ last }));
      const s = await toss(p);
      C.check('last week: one line under the card, "Last week Squat or deadlift? Squat 7 · Deadlift 4"', !!s && s.last === 'Last week Squat or deadlift? Squat 7 · Deadlift 4', s && s.last);
      C.check('…it shows before a vote too, and the halves above it are still hidden', !!s && s.cls === 'hidden,hidden');
      await ctx.close();
      const n = await openToss(WK());
      C.check('no `last` in the answer: no last-week line', (await toss(n.p)).last === null);
      await n.ctx.close();
      const e = await openToss(WK({ last: {} }));
      C.check('…and an empty `last` draws none', (await toss(e.p)).last === null);
      await e.ctx.close();
    }

    // 117 Caught Up
    const hrs = h => iso(now - h * 3600e3);
    const cuBell = () => {
      const b = bell({ answer: 'yes', can_post: true });
      b.items = [
        { t: 'post', id: AMIR, who: 'Amir', me: false, amir: true, kind: 'post', body: 'A pinned word.', photo: false, at: hrs(1), pinned: true, left: 7, kudos: { n: 0, mine: false, names: [] } },
        { t: 'post', id: T1, who: 'Ali B.', me: false, amir: false, kind: 'post', body: 'Back at it.', photo: false, at: hrs(1), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] } },
        { t: 'line', key: 'b1111111-0000-4000-8000-000000000003:' + iso(now).slice(0, 10), who: 'Sara T.', me: false, at: hrs(2), kudos: { n: 0, mine: false, names: [] }, parts: [{ k: 'week', run: 5 }] },
        { t: 'post', id: T2, who: 'Alex R.', me: true, amir: false, kind: 'post', body: 'My own post.', photo: false, at: hrs(2.5), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] } },
        { t: 'post', id: T3, who: 'Reza K.', me: false, amir: false, kind: 'post', body: 'Older than your last visit.', photo: false, at: hrs(6), pinned: false, left: 7, kudos: { n: 0, mine: false, names: [] } },
      ];
      return b;
    };
    const feed = p => p.evaluate(() => ({
      news: [...document.querySelectorAll('#crew-body .cr-post.is-new, #crew-body .cr-line.is-new')].map(e => e.dataset.id || e.dataset.key || e.className),
      newPost: !!document.querySelector('#crew-body .cr-post.is-new'), newLine: !!document.querySelector('#crew-body .cr-line.is-new'),
      caught: [...document.querySelectorAll('#crew-body .cr-caught')].map(e => e.textContent), caughtN: document.querySelectorAll('#crew-body .cr-caught').length,
      nextOfCaught: (() => { const c = document.querySelector('#crew-body .cr-caught'); return c && c.nextElementSibling ? (c.nextElementSibling.dataset.id || c.nextElementSibling.className) : null; })(),
      prevOfCaught: (() => { const c = document.querySelector('#crew-body .cr-caught'); const q = c && c.previousElementSibling; return q ? (q.dataset.id || q.className) : null; })(),
      dayn: [...document.querySelectorAll('#crew-body .cr-dayn')].map(e => e.textContent.trim()), dots: document.querySelectorAll('#crew-body .cr-day .cr-newdot').length,
      ownNew: !!document.querySelector('#crew-body .cr-post[data-id="a2222222-0000-4000-8000-000000000002"].is-new'), pinNew: !!document.querySelector('#crew-body .cr-post.amir.is-new'),
      dotCss: (() => { const e = document.querySelector('#crew-body .cr-post.is-new'); return e ? getComputedStyle(e, '::before').content : null; })() }));
    {
      const { ctx, p } = await open(browser, { bell: cuBell(), seed: { _crewseen_at: String(now - 4 * 3600e3) } });
      await waitTab(p); await p.evaluate(() => goTo('crew')); await H.settle(p);
      const f = await feed(p);
      const days = new Set([now - 1 * 3600e3, now - 2 * 3600e3].map(m => new Date(m).toDateString())).size;
      C.check('caught up: with a visit 4 hours ago, the two items from someone else since then are is-new (a post and a moment)', f.newPost && f.newLine && f.news.length === 2, JSON.stringify(f.news));
      C.check('…your own post, an older post and Amir\'s pinned post are not new', !f.ownNew && !f.pinNew && !f.news.includes(T2) && !f.news.includes(T3));
      C.check('…the day heading says how many: "N new" counts add up to 2, with a clay dot on the heading', f.dayn.length === days && f.dayn.every(x => /^· \d+ new$/.test(x)) && f.dayn.reduce((a, x) => a + Number(/\d+/.exec(x)[0]), 0) === 2 && f.dots === days, JSON.stringify([f.dayn, f.dots, days]));
      C.check('…exactly one "You\'re all caught up" line, right before the first post that is not new (your own), after both new ones', f.caughtN === 1 && f.caught[0] === "You're all caught up" && f.nextOfCaught === T2, JSON.stringify([f.caught, f.nextOfCaught, f.prevOfCaught]));
      C.check('…the clay dot is drawn on a new item (::before)', f.dotCss !== null && f.dotCss !== 'none' && f.dotCss !== 'normal', String(f.dotCss));
      const w1 = await p.evaluate(id => Number(localStorage.getItem(id + '_crewseen_at')), H.ID);
      C.check('…and this visit wrote the new seen time (just now)', w1 > now - 60e3 && w1 >= now, String(w1 - now));
      // the same visit renders again: the same baseline, the same marks
      await p.evaluate(() => renderCrew()); await H.settle(p);
      const f2 = await feed(p);
      C.check('a second render in the same visit marks the same two items and keeps the one line (the baseline is the visit\'s start)', f2.news.length === 2 && f2.caughtN === 1 && f2.nextOfCaught === T2, JSON.stringify(f2.news));
      // a later visit: seen time is now, nothing is new
      await p.evaluate(() => goTo('home')); await H.settle(p);
      await p.evaluate(() => goTo('crew')); await H.settle(p);
      const f3 = await feed(p);
      C.check('the next visit starts from the time this one wrote: nothing is new and there is no line', f3.news.length === 0 && f3.caughtN === 0 && f3.dayn.length === 0 && f3.dots === 0, JSON.stringify(f3));
      C.check('caught up: no page errors', !p.errs.length, p.errs.join(' | '));
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { bell: cuBell() });
      await waitTab(p); await p.evaluate(() => goTo('crew')); await H.settle(p);
      const f = await feed(p);
      C.check('a first visit (no seen time, 0): nothing is new, no heading count, no caught-up line', f.news.length === 0 && f.caughtN === 0 && f.dayn.length === 0 && f.dots === 0, JSON.stringify(f));
      await ctx.close();
    }
    {
      // nothing newer than the visit: no line (the line only follows at least one new item)
      const { ctx, p } = await open(browser, { bell: cuBell(), seed: { _crewseen_at: String(now - 30 * 60e3) } });
      await waitTab(p); await p.evaluate(() => goTo('crew')); await H.settle(p);
      const f = await feed(p);
      C.check('everything older than the last visit: nothing is new and no caught-up line', f.news.length === 0 && f.caughtN === 0 && f.dayn.length === 0, JSON.stringify(f));
      await ctx.close();
    }

    // 119 on your own page (the Inbox half is inbox.js section 13)
    {
      const CKP = 'cccccccc-0000-4000-8000-000000000001';
      const pg = (fv) => ({ me: { cheers: { total: 2, season: 2, recent: [{ ck: CKP, who: 'Mina S.', fv: null, coach: false, word: 'Strong', day: iso(now).slice(0, 10) }] } } });
      const b = tossBell(undefined); b.lounge = 1;
      const { ctx, p } = await open(browser, { bell: b, stub: { crewPages: pg() } });
      await waitTab(p); await p.evaluate(() => openPlayer('me')); await H.settle(p);
      const a = await p.evaluate(() => ({ n: document.querySelectorAll('#crewplayer-body .cr-faceask').length, t: (document.querySelector('#crewplayer-body .cr-faceask .fa-t') || {}).textContent || '', b: [...document.querySelectorAll('#crewplayer-body .cr-faceask button')].map(x => x.textContent.trim()).join('|') }));
      C.check('show your face: on your own page, under Cheers this week, with a recent cheer and no face of yours: the card with her name and both buttons', a.n === 1 && a.t === 'Mina cheered you. Add your face so the crew sees who they are cheering.' && a.b === 'Add your face|Not now', JSON.stringify(a));
      await p.evaluate(() => document.querySelector('#crewplayer-body .cr-faceask .is-quiet').click()); await H.settle(p);
      C.check('…Not now removes it, writes <id>_faceask = done, and it is not drawn again', await p.evaluate(id => !document.querySelector('.cr-faceask') && localStorage.getItem(id + '_faceask') === 'done' && (renderPlayerPage(), !document.querySelector('.cr-faceask')), H.ID));
      await ctx.close();
      // another person's page with a cheer on it: never
      const o = await open(browser, { bell: b, stub: { crewPages: { me: pg().me, [CKP]: { cheers: { total: 1, season: 1, recent: [{ ck: 'dddddddd-0000-4000-8000-000000000002', who: 'Reza K.', fv: null, coach: false, word: null, day: iso(now).slice(0, 10) }] } } } } });
      await waitTab(o.p); await o.p.evaluate(k => openPlayer(k), CKP); await H.settle(o.p);
      C.check('…and none on someone else\'s page', !(await o.p.$('#crewplayer-body .cr-faceask')));
      await o.ctx.close();
    }
  }

  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
