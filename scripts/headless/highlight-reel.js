// Highlight Reel in the real app (2026-10-17): the share cards' doors and moments in program.html, run against the made-up fixture with a
// stubbed Supabase (lib.js). The cards themselves (every template, both sizes, both languages, text in its box) are scripts/headless/sharecard.js.
// Checks: the finish card's New best band after Done (and a reload keeps it, quietly) · a Retest beaten band for a test-flagged lift in the closing
// week · the This cycle card's "Share a win ›" row and its sheet (the preview is the picture; Story|Post, English|فارسی, the two switches; Share hands
// the phone's share sheet ONE png with the caption; Save image; Copy caption; the tip; Back closes it; the choices are remembered) · Cycle complete:
// the one-time moment (the card, Share your cycle, Back closes it, never twice), the card's Share your cycle, Roadmap complete's The Distance first ·
// Personal Records: Share on a lift's New best band and on a record's row, never on a first record · reduced motion stops the bursts · 320 px.
// Career Mode round 5 (the light screens): on the finished card only a mark's tier (one of the four numbers' marks) is a band with Share, a mark's
// band says "A new mark" and shares as an achievement-style card (no metal; any other badge and a title are no band); a mark's moment's button opens the SAME
// sheet ("Share it"), Story and Post, English and فارسی, 320 px. Since 2026-10-20 (d38333c) an ACHIEVEMENT is no band: a fresh one opens as a full-screen
// moment once the finished card is up, and its Share is that moment's button.
// Serve the repo first (python3 -m http.server 8765 --bind 127.0.0.1, see lib.js), then: node scripts/headless/highlight-reel.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const DAY = 86400000;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');   // a LOCAL calendar day
const dayAgo = n => ymd(new Date(Date.now() - n * DAY));
// The fixture with the current cycle (idx) ending `endedAgo` days ago (negative: still running), five weeks a cycle.
function prog(endedAgo, idx = 1, edit) {
  const P = H.fixture();
  P.currentCycleIndex = idx;
  const start = Date.now() - (34 + endedAgo) * DAY;
  P.cycles.forEach((c, i) => { const s = start + (i - idx) * 35 * DAY; c.startDate = ymd(new Date(s)); c.endDate = ymd(new Date(s + 34 * DAY)); });
  if (edit) edit(P);
  return P;
}
// One squat session in the cycle's first week and one in its last, 5 kg heavier at the same reps and RPE: a Same effort win.
function hist(endedAgo) {
  const start = Date.now() - (34 + endedAgo) * DAY;
  const sq = (w, on) => ({ completed_on: ymd(new Date(start + on * DAY)), day: '1', readiness: 4, log: [
    { ex: 'Barbell Back Squat', block: 'Strength', reps: 6, note: '', sets: [1, 2, 3].map(() => ({ w: String(w), n: 6, r: '7', d: true })) }] });
  return [sq(75, Math.max(2, 29 - Math.max(0, -endedAgo))), sq(70, 1)];
}
// The Spine, with the squat a strength pattern so a finished session files its own records (recordsItself()).
const SPINE = H.SPINE.map(e => e.id === 'barbell-back-squat' ? Object.assign({}, e, { pattern: 'squat', impact: 'none' }) : e);
// navigator.share and canShare, recorded: a headless browser has no share sheet.
const SHARE_STUB = `window.__shared = []; Object.defineProperty(navigator, 'canShare', { value: d => !!(d && d.files && d.files.length), configurable: true });
  Object.defineProperty(navigator, 'share', { value: d => { window.__shared.push({ n: (d.files || []).length, name: d.files && d.files[0] && d.files[0].name, type: d.files && d.files[0] && d.files[0].type,
    size: d.files && d.files[0] && d.files[0].size, text: d.text }); return Promise.resolve(); }, configurable: true });`;
async function open(browser, opts) {
  const r = await H.openProgram(browser, Object.assign({ spine: SPINE }, opts, { stub: Object.assign({}, opts.stub || {}) }));
  await r.p.addInitScript({ content: SHARE_STUB });
  await r.p.evaluate(SHARE_STUB);
  return r;
}
const sheet = p => p.evaluate(() => {
  const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal');
  const img = document.getElementById('hl-img');
  const q = s => m.querySelector(s);
  return { open: ov.classList.contains('visible'), title: (q('#hl-title') || {}).textContent || null, eyebrow: (q('.readiness-eyebrow') || {}).textContent || null,
    src: img ? img.getAttribute('src') || '' : '', w: img ? img.naturalWidth : 0, h: img ? img.naturalHeight : 0, alt: img ? img.alt : '',
    picks: [...m.querySelectorAll('.hl-pick [role=radio]')].map(b => b.textContent), segs: [...m.querySelectorAll('.hl-seg button')].map(b => b.textContent + ':' + b.getAttribute('aria-pressed')),
    tgs: [...m.querySelectorAll('.hl-tg')].map(b => (b.hidden ? '(hidden)' : '') + b.textContent.trim() + ':' + b.getAttribute('aria-checked')),
    share: q('#hl-share') ? !q('#hl-share').disabled : false, save: q('#hl-save') ? !q('#hl-save').disabled : false, copy: !!q('#hl-copy'),
    tip: (q('.hl-tip') || {}).textContent || null, msg: (q('#hl-msg') || {}).textContent || '', close: !!q('.sheet-bar .sheet-close'),
    sideways: document.documentElement.scrollWidth - window.innerWidth };
});
const ready = p => p.waitForFunction(() => { const i = document.getElementById('hl-img'), s = document.getElementById('hl-share');
  return i && /^blob:/.test(i.getAttribute('src') || '') && i.complete && i.naturalWidth > 0 && s && !s.disabled; }, null, { timeout: 20000 });

// The athlete's own picture, handed to the file input the way the phone's picker does: a real JPEG made in the page (a camera's
// megapixels, not a thumbnail), then the change event the app listens for.
const putPhoto = (p, w, h) => p.evaluate(async ([W, H]) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#8FA6B2'); g.addColorStop(0.5, '#C98E6A'); g.addColorStop(1, '#2A2F2B');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 60; i++) x.fillRect((i * 211) % W, (i * 97) % H, W / 12, H / 90);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  const file = new File([blob], 'camera.jpg', { type: 'image/jpeg' });
  const dt = new DataTransfer(); dt.items.add(file);
  const input = document.getElementById('hl-ph-file');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}, [w, h]);
// The two layers are up and the picture that gets shared has been drawn.
// The zoom, moved through the control the athlete has, never by reaching into the app.
const setZoom = (p, z) => p.evaluate(async v => {
  const el = document.getElementById('hl-ph-z');
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise(r => setTimeout(r, 450));
}, z);
const liveReady = p => p.waitForFunction(() => {
  const bg = document.getElementById('hl-bg'), s = document.getElementById('hl-share');
  return bg && bg.width === 1080 && document.getElementById('hl-fg') && s && !s.disabled;
}, null, { timeout: 20000 });

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const shot = (p, name) => p.screenshot({ path: path.join(shots, 'hl-' + name + '.png'), fullPage: false });

  // ── 1. This cycle: "Share a win ›" under the wins, and the share sheet ──
  {
    const { ctx, p } = await open(browser, { prog: prog(-4), hist: hist(-4) });
    await p.evaluate(() => goTo('plan'));
    const row = await p.evaluate(() => { const b = document.querySelector('#screen-plan .gl-card .sh-ic[aria-label="Share a win"]'); return b ? { txt: b.getAttribute('aria-label'), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width, svg: !!b.querySelector('svg'), words: b.textContent.trim(), wins: Number((document.querySelector('#screen-plan .gl-tile.hk-str b') || {}).textContent) || 0, verdict: (document.querySelector('#screen-plan .gl-tile.hk-str span') || {}).textContent || null } : null; });
    t.check('This cycle: one small paper-plane icon, no word, 44 px, "Share a win" in its label, in the corner of the goal card (a Same effort win)', !!row && row.txt === 'Share a win' && row.h === 44 && row.w === 44 && row.svg && row.words === '' && (await p.evaluate(() => cycleProgress().wins.filter(w => w.share).length)) === 1, JSON.stringify(row));
    // The verdict (2026-10-20): the heading over the wins answers "is this working?" instead of labelling the list.
    // (The goal card's wins tile and its verdict "1 lift up" left with the Results scoreboard, a4a53651, 2026-12-11: the wins are Getting stronger's now.)
    t.check('This cycle: no Share your cycle while the cycle runs', await p.evaluate(() => !document.querySelector('#screen-plan .yp-now .sh-ic')));
    await p.click('#screen-plan .sh-ic[aria-label="Share a win"]');
    await ready(p);
    let s = await sheet(p);
    t.check('the sheet opens on the one sheet, "Highlight Reel" over "Share a win", with Close in its top row', s.open && s.eyebrow === 'Highlight Reel' && s.title === 'Share a win' && s.close, JSON.stringify(s));
    t.check('the preview IS the picture: a 1080 × 1920 Story, drawn on the phone (a blob)', /^blob:/.test(s.src) && s.w === 1080 && s.h === 1920, JSON.stringify([s.src.slice(0, 12), s.w, s.h]));
    t.check('the picture says what the card says (its caption as the alt text): the win, +5 kg at the same reps and effort, and @amirardekanian',
      /Barbell Back Squat: \+5 kg, same reps, same effort\./.test(s.alt) && /@amirardekanian/.test(s.alt), s.alt);
    t.check('one card, so no picker; Story and English chosen, both switches on', s.picks.length === 0 && s.segs.join() === 'Story:true,Post:false,English:true,فارسی:false'
      && s.tgs.join() === 'Show the weights:true,Show my name:true', JSON.stringify([s.picks, s.segs, s.tgs]));
    t.check('Share and Save image are ready once the picture is, Copy caption is there, and the tip names @amirardekanian', s.share && s.save && s.copy
      && s.tip === 'Mention @amirardekanian in your Story so Amir can share it too.', JSON.stringify([s.share, s.save, s.tip]));
    await shot(p, 'sheet-story');
    // Share: the phone's share sheet, with ONE png and the caption.
    await p.click('#hl-share'); await p.waitForTimeout(300);
    const sh = await p.evaluate(() => window.__shared);
    t.check('Share hands the phone\'s share sheet ONE png (the card) and the caption', sh.length === 1 && sh[0].n === 1 && sh[0].type === 'image/png' && sh[0].size > 20000
      && /^aa-highlight-effort-story\.png$/.test(sh[0].name) && /@amirardekanian/.test(sh[0].text || ''), JSON.stringify(sh));
    // Post, Farsi, the weights off, the name off: each redraws, and is remembered.
    await p.click('.hl-seg button[data-v="post"]'); await ready(p);
    s = await sheet(p);
    t.check('Post: the picture is 1080 × 1350', s.w === 1080 && s.h === 1350, JSON.stringify([s.w, s.h]));
    await p.click('.hl-seg button[data-v="fa"]'); await ready(p);
    await p.click('.hl-tg[data-k="weights"]'); await ready(p);
    await p.click('.hl-tg[data-k="name"]'); await ready(p);
    s = await sheet(p);
    const prefs = await p.evaluate(() => JSON.parse(localStorage.getItem('aa_hl_prefs')));
    t.check('فارسی, the weights off and the name off: chosen, redrawn, and remembered on this phone (aa_hl_prefs, no athlete prefix)',
      s.segs.join() === 'Story:false,Post:true,English:false,فارسی:true' && s.tgs.join() === 'Show the weights:false,Show my name:false'
      && prefs.size === 'post' && prefs.lang === 'fa' && prefs.weights === false && prefs.name === false, JSON.stringify([s.segs, s.tgs, prefs]));
    await shot(p, 'sheet-post-fa');
    await p.evaluate(() => { window.__shared = []; });
    await p.click('#hl-share'); await p.waitForTimeout(300);
    const sh2 = await p.evaluate(() => window.__shared);
    t.check('the Farsi caption, with the weights off: the change only, and the handle', sh2.length === 1 && /^aa-highlight-effort-post-fa\.png$/.test(sh2[0].name)
      && /۵ کیلو/.test(sh2[0].text || '') && !/۷۵/.test(sh2[0].text || '') && /@amirardekanian/.test(sh2[0].text || ''), JSON.stringify(sh2));
    // Save image: a download of the same picture.
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#hl-save')]);
    t.check('Save image downloads the picture (aa-highlight-…png) and says Saved.', !!dl && /^aa-highlight-effort-post-fa\.png$/.test(dl.suggestedFilename()) && (await sheet(p)).msg === 'Saved.', dl ? dl.suggestedFilename() : 'no download');
    await p.click('#hl-copy'); await p.waitForTimeout(300);
    s = await sheet(p);
    t.check('Copy caption says it was copied (or shows the words when the phone will not copy)', s.msg === 'Caption copied.' || /@amirardekanian/.test(s.msg), s.msg);
    // The phone's Back closes the sheet.
    await p.evaluate(() => history.back()); await p.waitForTimeout(400);
    t.check('the phone\'s Back closes the sheet', !(await sheet(p)).open);
    // Reopened: the remembered choices come back.
    await p.click('#screen-plan .sh-ic[aria-label="Share a win"]'); await ready(p);
    s = await sheet(p);
    t.check('opened again: Post, فارسی and both switches off, as left', s.segs.join() === 'Story:false,Post:true,English:false,فارسی:true' && s.tgs.join() === 'Show the weights:false,Show my name:false', JSON.stringify([s.segs, s.tgs]));
    t.check('no page errors (This cycle and the sheet)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. Cycle complete: the moment, once; Share your cycle; the sheet offers the cycle, then the win ──
  {
    const { ctx, p } = await open(browser, { prog: prog(3), hist: hist(3) });
    await p.waitForFunction(() => { const i = document.querySelector('.hl-moment .hl-m-card img'); return i && /^blob:/.test(i.getAttribute('src') || '') && i.complete; }, null, { timeout: 20000 }).catch(() => {});
    const m = await p.evaluate(() => { const el = document.querySelector('.hl-moment'); if (!el) return null;
      const q = s => el.querySelector(s); const im = q('.hl-m-card img');
      return { eye: q('.hl-m-eyebrow').textContent, title: q('.hl-m-title').textContent, sub: (q('.hl-m-sub') || {}).textContent, go: q('.hl-m-go').textContent, skip: q('.hl-m-skip').textContent,
        x: q('.hl-m-x').getAttribute('aria-label'), card: im && /^blob:/.test(im.getAttribute('src') || '') ? im.naturalWidth + 'x' + im.naturalHeight : null, sig: !!q('.wn-sign .wn-sig'),
        words: q('.hl-m-sheet p').textContent, rays: el.querySelectorAll('.hl-m-burst i').length, seen: localStorage.getItem('rel01_athlete_hl_seen') };
    });
    t.check('3 days past the end: the Cycle complete moment, full screen: the cycle\'s name, its sessions and weeks, his signature, Share your cycle and Not now',
      !!m && m.eye === 'Cycle complete' && m.title === 'Load & Build' && /^2 of \d+ sessions · 5 weeks$/.test(m.sub || '') && m.go === 'Share your cycle' && m.skip === 'Not now' && m.x === 'Close' && m.sig, JSON.stringify(m));
    t.check('the moment shows the card itself (a 1080 × 1920 Story) and says it in his words', !!m && m.card === '1080x1920' && m.words === 'Cycle 2 is done, and I’ve signed it off. Here’s your card if you want to share it.', JSON.stringify(m && [m.card, m.words]));
    t.check('the moment is marked seen (synced: another phone does not show it again)', !!m && /"cycle2\|\d{4}-\d{2}-\d{2}":\d+/.test(m.seen || ''), m && m.seen);
    await shot(p, 'moment-cycle');
    await p.evaluate(() => history.back()); await p.waitForTimeout(400);
    t.check('the phone\'s Back closes the moment', await p.evaluate(() => !document.querySelector('.hl-moment')));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await p.waitForTimeout(500);
    t.check('the next open: no moment again', await p.evaluate(() => !document.querySelector('.hl-moment')));
    // the share moved to the current cycle's card on Your plan (the roadmap redesign, e3aaf1ff, 2026-12-11): its corner, once the cycle is over
    await p.evaluate(() => { goTo('plan'); pgView('plan'); });
    await H.until(p, () => !!document.querySelector('#screen-plan .yp-now .sh-ic'), 5000);
    const go = await p.evaluate(() => { const b = document.querySelector('#screen-plan .yp-now .sh-ic'); return b ? b.getAttribute('aria-label') + '|' + b.getBoundingClientRect().height + '|' + b.textContent.trim() : null; });
    t.check('Progress → Your plan: the cycle card has a small "Share your cycle" icon in its corner, no word (and no "Share a win" icon, the sheet carries the wins)', go === 'Share your cycle|44|' && await p.evaluate(() => !document.querySelector('#screen-plan .sh-ic[aria-label="Share a win"]')), go);
    await p.click('#screen-plan .yp-now .sh-ic'); await ready(p);
    const s = await sheet(p);
    t.check('its sheet: "Share your cycle", the cycle first and then the win to pick from', s.title === 'Share your cycle' && s.picks.join() === 'Load & Build,Barbell Back Squat', JSON.stringify(s.picks));
    t.check('the Signed Off picture is a Story with the cycle\'s numbers in its caption', s.w === 1080 && s.h === 1920 && /Load & Build, signed off: 2 of \d+ sessions\./.test(s.alt), s.alt);
    await p.click('.hl-pick [data-j="1"]'); await ready(p);
    t.check('picking the win redraws it as Same effort ("Share a win")', (await sheet(p)).title === 'Share a win');
    await shot(p, 'sheet-cycle');
    t.check('no page errors (Cycle complete)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // The roadmap's last cycle: Roadmap complete, The Distance first. 40 days past: the moment still waits for them
    // (2026-10-20, Amir: "even if the window is small, the person should still get all those, the first time they enter the app").
    const { ctx, p } = await open(browser, { prog: prog(3, 2), hist: hist(3) });
    await p.waitForTimeout(600);
    const m = await p.evaluate(() => { const el = document.querySelector('.hl-moment'); return el ? { eye: el.querySelector('.hl-m-eyebrow').textContent, title: el.querySelector('.hl-m-title').textContent, go: el.querySelector('.hl-m-go').textContent } : null; });
    t.check('the last cycle: Roadmap complete, The distance, Share the whole road', !!m && m.eye === 'Roadmap complete' && m.title === 'The distance' && m.go === 'Share the whole road', JSON.stringify(m));
    await p.click('.hl-moment .hl-m-go'); await ready(p);
    const s = await sheet(p);
    t.check('Share the whole road: the moment closes and the sheet offers The whole road first, then the cycle', await p.evaluate(() => !document.querySelector('.hl-moment')) && s.title === 'Share the whole road' && s.picks[0] === 'The whole road' && s.picks[1] === 'Power Translation', JSON.stringify(s.picks));
    t.check('The Distance has no kilos, so no weights switch', s.tgs.join() === '(hidden)Show the weights:true,Show my name:true', JSON.stringify(s.tgs));
    t.check('no page errors (Roadmap complete)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    const r2 = await open(browser, { prog: prog(40), hist: hist(40) });
    await r2.p.waitForTimeout(500);
    t.check('40 days past: the moment still waits for them (no 14-day window since 2026-10-20)', await r2.p.evaluate(() => {
      const el = document.querySelector('.hl-moment');
      return !!el && el.querySelector('.hl-m-eyebrow').textContent === 'Cycle complete';
    }));
    await r2.ctx.close();
  }

  // ── 2b. "It comes back every time I open the app" (2026-11-24): the moment is marked seen in <id>_hl_seen, and that key
  // is synced. mergeStoredValue() had no branch for it, so it fell to the scalar rule (the cloud copy wins whole), and a server
  // copy that lacked this cycle's mark took the phone's mark away at the next pull: the moment came back at every open.
  // <id>_rw_seen already had the union; this key now has the same one. ──
  {
    const P = prog(1);
    const mark = 'cycle2|' + P.cycles[1].endDate;
    const old = { 'cycle1|2026-10-19': 1792479159279 };
    const cloud = { [H.ID + '_hl_seen']: JSON.stringify(old), [H.ID + '_snapAt']: new Date(Date.now() - 3600e3).toISOString() };
    // The phone has already shown it (mark held), and the server's copy is older and lacks it: the pull must not hand the moment back.
    const { ctx, p } = await open(browser, { prog: P, hist: hist(1), seed: { _hl_seen: Object.assign({ [mark]: 1 }, old) }, stub: { progress: cloud } });
    await p.waitForTimeout(800);
    t.check('a server copy that lacks this cycle\'s mark does not bring the moment back', await p.evaluate(() => !document.querySelector('.hl-moment')));
    t.check('…and the phone keeps the mark it holds (the union of both lists)', await p.evaluate(([id, m]) => {
      const o = JSON.parse(localStorage.getItem(id + '_hl_seen') || '{}'); return !!o[m] && !!o['cycle1|2026-10-19'];
    }, [H.ID, mark]));
    // The merge itself, both ways round, whichever side wins the scalar rule: a mark seen anywhere stays seen everywhere.
    const mg = await p.evaluate(id => {
      const k = id + '_hl_seen', a = JSON.stringify({ a: 5, both: 9 }), b = JSON.stringify({ b: 7, both: 4 }), f = x => Object.keys(JSON.parse(x)).sort().join();
      const r = [mergeStoredValue(k, a, b, false), mergeStoredValue(k, a, b, true), mergeStoredValue(k, null, b, false), mergeStoredValue(k, a, '', true)];
      return { keys: r.map(f), both: JSON.parse(r[0]).both };
    }, H.ID);
    t.check('mergeStoredValue(_hl_seen): a union whoever wins, the earlier time kept, a missing side is no loss', mg.keys.join('|') === 'a,b,both|a,b,both|b,both|a,both' && mg.both === 4, JSON.stringify(mg));
    t.check('no page errors (the seen list)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // Two phones: the first has shown the moment and pushed; the second (never opened since) must not push its older list over it.
    const P = prog(1), mark = 'cycle2|' + P.cycles[1].endDate;
    const cloud = { [H.ID + '_hl_seen']: JSON.stringify({ [mark]: 1795536000000 }), [H.ID + '_snapAt']: new Date(Date.now() - 3600e3).toISOString() };
    const { ctx, p } = await open(browser, { prog: P, hist: hist(1), seed: { _hl_seen: { 'cycle1|2026-10-19': 1 } }, stub: { progress: cloud } });
    await p.waitForTimeout(800);
    t.check('another phone already showed it: this one does not show it again', await p.evaluate(() => !document.querySelector('.hl-moment')));
    await ctx.close();
  }

  // ── 3. The finish card: a New best band after Done, and it stays (quietly) after a reload ──
  {
    const sets = w => [1, 2, 3, 4].map(() => ({ w: String(w), n: '', r: '8', d: true }));
    const { ctx, p } = await open(browser, { prog: prog(-4), hist: hist(-4), seed: { _setlog_Barbell_Back_Squat: sets(80), _srpe_1: '7' } });
    await p.evaluate(() => { openDayView('1'); finishDay('1'); });
    await p.waitForTimeout(400);
    const b = await p.evaluate(() => { const el = document.querySelector('#hlwin-1 .hl-band'); return el ? { txt: el.innerText.replace(/\s+/g, ' ').trim(), isNew: el.classList.contains('is-new'),
      inGreen: getComputedStyle(el.parentElement).gridRowStart, clear: el.parentElement.getBoundingClientRect().top >= document.querySelector('#complete-1 .complete-by').getBoundingClientRect().bottom - 0.5, label: el.getAttribute('aria-label'), raw: localStorage.getItem('rel01_athlete_hlwin_d1'), snap: Object.keys(_snapshot()).some(k => /hlwin/.test(k)) } : null; });
    t.check('Done with a new best: the finished card says New best, the lift and the set as lifted (80 kg × 6), and Share', !!b && /^New best Barbell Back Squat 80 kg × 6$/i.test(b.txt) && /Share it$/.test(b.label || '')   /* Share is in the band's label since the bands lost their capitals */, JSON.stringify(b));
    t.check('…in its own row under the XP and the signature (grid row 6, never on top of them: 2026-12-14), with its burst the first time, and a name a screen reader says', !!b && b.inGreen === '6' && b.clear && b.isNew && b.label === 'New best: Barbell Back Squat, 80 kg × 6. Share it', JSON.stringify(b));
    t.check('…kept on this phone only (never in the synced snapshot)', !!b && !!b.raw && !b.snap, JSON.stringify(b && [b.raw && b.raw.slice(0, 60), b.snap]));
    await p.click('#hlwin-1 .hl-band'); await ready(p);
    const s = await sheet(p);
    t.check('its Share opens "Share your best": the set as lifted and the gain at the same reps', s.title === 'Share your best' && /New best on the Barbell Back Squat: 80 kg × 6\./.test(s.alt), s.alt);
    await shot(p, 'finish-band-sheet');
    await p.evaluate(() => closeHistorySheet());
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 });
    await p.waitForTimeout(400);
    const b2 = await p.evaluate(() => { openDayView('1'); const el = document.querySelector('#hlwin-1 .hl-band'); return el ? { isNew: el.classList.contains('is-new'), txt: el.innerText.replace(/\s+/g, ' ').trim() } : null; });
    t.check('a reload of the finished day shows the same band, quietly (no burst again)', !!b2 && !b2.isNew && /80 kg × 6/i.test(b2.txt), JSON.stringify(b2));
    t.check('no page errors (finish band)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. A retest beaten: the squat flagged for a 5RM, the closing week, a test 50 days ago at 70 × 5 ──
  {
    const P = prog(-3, 1, x => { x.workouts.days[0].blocks[1].exercises.find(e => e.name === 'Barbell Back Squat').test = '5RM'; });
    const seed = { _setlog_Barbell_Back_Squat: [1, 2, 3, 4].map(() => ({ w: '80', n: '5', r: '9', d: true })), _srpe_1: '8',
      _1rm: [{ lift: 'Barbell Back Squat', kg: 85, w: 70, r: 5, rpe: 9, d: dayAgo(50), t: 1, test: true }] };
    const { ctx, p } = await open(browser, { prog: P, hist: [], seed });
    await p.evaluate(() => { openDayView('1'); finishDay('1'); });
    await p.waitForTimeout(400);
    const b = await p.evaluate(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].map(el => el.innerText.replace(/\s+/g, ' ').trim()));
    t.check('a test-flagged lift in the closing week that beat its last test: one band, Retest beaten, 70 → 80 kg (not also a New best)', b.length === 1 && /^Retest beaten Barbell Back Squat 70 → 80 kg$/i.test(b[0]), JSON.stringify(b));
    await p.click('#hlwin-1 .hl-band'); await ready(p);
    const s = await sheet(p);
    t.check('its sheet: "Share your retest", both numbers in the caption', s.title === 'Share your retest' && /Barbell Back Squat retest, beaten: 70 kg → 80 kg\./.test(s.alt), s.alt);
    t.check('no page errors (retest)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 5. Personal Records: Share on a lift's New best band and on a record's row; never on a first record ──
  {
    const today = ymd(new Date());
    const seed = { _1rm: [{ lift: 'Barbell Back Squat', kg: 105, w: 90, r: 5, rpe: 9, d: dayAgo(30), t: 1 },
      { lift: 'Barbell Back Squat', kg: 117.5, w: 100, r: 5, rpe: 9, d: today, t: 0, auto: true }],
      _ceil_best: { lift: 'Barbell Back Squat', kg: 117.5, prev: 105, d: today, t: Date.now(), i: 0 } };
    const { ctx, p } = await open(browser, { prog: prog(-4), hist: [], seed });
    await p.evaluate(() => renderCeilingLift('Barbell Back Squat')); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ band: !!document.querySelector('.ceil-pr .ceil-pr-share'), bandTxt: (document.querySelector('.ceil-pr .ceil-pr-t') || {}).textContent,
      rows: [...document.querySelectorAll('.ceil-row')].map(x => !!x.querySelector('button.ceil-row-share'))   /* a row with no Share keeps an empty placeholder span */, h: (document.querySelector('.ceil-row-share') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height }));
    t.check('the lift\'s New best band has Share (its words unchanged)', r.band && /^12\.5 kg over your last best$/.test(r.bandTxt || ''), JSON.stringify(r));
    t.check('the record row (today, 100 × 5, beat 90 × 5) has Share, the first record has none; 44 px to hit', r.rows.join() === 'true,false' && r.h >= 44, JSON.stringify(r.rows) + ' ' + r.h);
    await p.click('.ceil-pr .ceil-pr-share'); await ready(p);
    const s = await sheet(p);
    t.check('the band\'s Share: "Share your best", the set as lifted', s.title === 'Share your best' && /New best on the Barbell Back Squat: 100 kg × 5\./.test(s.alt), s.alt);
    await p.evaluate(() => closeHistorySheet());
    await p.click('.ceil-row-share'); await ready(p);
    t.check('the row\'s Share opens the same card', /100 kg × 5/.test((await sheet(p)).alt));
    t.check('no page errors (Personal Records)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 6. A narrow phone and reduced motion ──
  {
    const { ctx, p } = await open(browser, { w: 320, h: 640, prog: prog(3), hist: hist(3) });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => { const el = document.querySelector('.hl-moment'); return el ? { burst: (b => b ? getComputedStyle(b).display : 'none')(el.querySelector('.hl-m-burst')),   /* a cycle's moment is its picture alone since 1acdbf4f: no rays at all */ sideways: document.documentElement.scrollWidth - window.innerWidth,
      go: el.querySelector('.hl-m-go').getBoundingClientRect().height } : null; });
    t.check('320 px with reduced motion: the moment has no burst, no sideways scroll, a 52 px button', !!m && m.burst === 'none' && m.sideways <= 0 && m.go >= 52, JSON.stringify(m));
    await p.click('.hl-moment .hl-m-go'); await ready(p);
    const s = await sheet(p);
    const sizes = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .hl-seg button, #hist-overlay .hl-tg, #hl-share, #hl-save, #hl-copy')].map(b => Math.round(b.getBoundingClientRect().height)));
    t.check('320 px: the sheet has no sideways scroll and every control is 44 px or more', s.sideways <= 0 && sizes.every(h => h >= 44), JSON.stringify([s.sideways, sizes]));
    await shot(p, 'sheet-320');
    t.check('no page errors (320 px)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 7. Career Mode round 5 (the light screens): only a mark's tier is a band with Share, an achievement is a full-screen moment (d38333c); a mark shares as an achievement-style card ──
  // The rewards come from get_profile()'s moments (scripts/headless/career.js builds the core and the shelf in their real shapes: stage70's split); the sheet and the cards are the Highlight Reel's.
  // A mark is a tier of one of the four numbers' badges (careerMarks(): weeks held, sessions with Amir, personal bests, comebacks). Its band says "A new mark" and shares as
  // kind 'achievement' (a seal, "12 weeks HELD", a line, the date), so no metal shows; every other badge and every title is neither a band nor a moment (L2).
  {
    const R = require('./career');
    const T0 = ymd(new Date());
    const tables = { career_rules: R.RW_RULES, career_facts: [], career_catalogue: R.catRows() };
    const rows = [
      R.mom('badge:held_weeks:3', 'win', false, 20, R.badgeSpec('Hold Serve', 'consistency', 'emerald', 3, 12, '12 weeks held in a row.', T0)),
      R.mom('achievement:the_foundry', 'highlight', false, 0, { kind: 'achievement', name: 'THE FOUNDRY', meaning: 'commitment', caption: 'Four weeks of putting the work in.', date: T0 }),
      R.mom('badge:century:2', 'highlight', false, 100, R.badgeSpec('Century', 'commitment', 'silver', 2, 50, '50 sessions with Amir.', T0)),
      // not told in this app any more: another badge, and a title
      R.mom('badge:habit_water:1', 'win', false, 20, R.badgeSpec('HUMAN SPRINKLER', 'consistency', 'bronze', 1, 5, '5 days in a row on full water.', T0)),
      R.mom('title:bedrock', 'highlight', false, 0, { kind: 'title', name: 'BEDROCK', meaning: 'consistency', metal: 'prismatic', from: 'BEDROCK: four weeks of the boring half', date: T0 })];
    const owned = {}; rows.forEach(m => { owned[m.award_id] = T0; });
    const first = R.rwProfile(10000);
    const { ctx, p } = await open(browser, { prog: prog(-4), hist: [], stub: { tables, profile: first, awards: R.rwShelf(first) } });
    await R.toReady(p);
    await p.evaluate(() => document.querySelector('#confirm-1 .complete-rpe-btn[data-rpe="7"]').click());
    await p.evaluate(s => { eval(s); }, R.stubSet(R.rwProfile(10470, { owned, moments: rows })));
    await p.evaluate(() => finishTap('1', document.querySelector('#confirm-1 .confirm-btn')));
    await p.waitForFunction(() => [...document.querySelectorAll('#hlwin-1 .hl-band')].filter(b => b.tagName === 'BUTTON').length >= 2, null, { timeout: 8000 }).catch(() => {});
    const bands = await p.evaluate(() => ({ b: [...document.querySelectorAll('#hlwin-1 .hl-band')].map(el => ({ txt: el.innerText.replace(/\s+/g, ' ').trim(), tag: el.tagName, label: el.getAttribute('aria-label') })),
      more: !!document.querySelector('#hlwin-1 .hl-band-more') }));
    const bs = bands.b;
    // An achievement is no band since d38333c (2026-10-20: every fresh achievement comes up full screen): rwIsFull() takes a fresh one, collectRewardBands() leaves it out and
    // maybeRewardMoment('done') opens it full screen once the finished card is up. So the two marks are the two bands, and THE FOUNDRY is the moment checked below.
    t.check('rewards on the finished card: the two marks are two bands, each with Share, in the Highlight Reel\'s slot; the achievement is not a band',
      bs.length === 2 && bs.every(b => b.tag === 'BUTTON' && /Share it$/.test(b.label || '')) && bs.some(b => /^A NEW MARK 12 WEEKS IN A ROW$/i.test(b.txt)) && bs.some(b => /^A NEW MARK 50 SESSIONS WITH AMIR$/i.test(b.txt))   /* the words since a4a53651 (weeks in a row); Share is in each band's label */
      && !bs.some(b => /FOUNDRY/i.test(b.txt + ' ' + b.label)), JSON.stringify(bands));
    t.check('…a mark\'s band names no badge and no metal; the other badge and the title are no band at all, and nothing says "more"',
      !bs.some(b => /SPRINKLER|BEDROCK|BADGE|TITLE|BRONZE|SILVER|EMERALD|PRISMATIC|AA PROOF/i.test(b.txt + ' ' + b.label)) && !bands.more, JSON.stringify(bands));
    // …and the achievement came up as the full-screen moment instead (after the finished card scrolled in), naming THE FOUNDRY.
    await p.waitForSelector('.hl-moment', { timeout: 8000 }).catch(() => {});
    // A small achievement is a bar at the top for 3 s since 5c9b4896 (Big moments in three sizes); a tap on it opens the half sheet. The bar is tapped
    // in the same evaluate that finds it, so its own 3 s timer cannot close it first.
    const bar = await p.evaluate(() => { const b = document.querySelector('.hl-moment .hl-m-bar'); if (!b) return null; const t = b.textContent.replace(/\s+/g, ' ').trim(); b.click(); return t; });
    await p.waitForSelector('.hl-moment .hl-m-half', { timeout: 4000 }).catch(() => {});
    const mo = await p.evaluate(() => { const el = document.querySelector('.hl-moment'); const q = s => (el && el.querySelector(s) || {}).textContent || null;
      return el ? { half: !!el.querySelector('.hl-m-half'), eyebrow: q('.hl-m-eyebrow'), title: (q('.hl-m-title') || '').replace(/\s+/g, ' ').trim(), sub: q('.hl-m-sub'), go: q('.hl-m-go') } : null; });
    t.check('…the achievement comes up as the bar at the top (Commitment, THE FOUNDRY), and a tap opens its half sheet: its line, Share it',
      /commitment/i.test(bar || '') && /the foundry/i.test(bar || '') && !!mo && mo.half && mo.eyebrow === 'Commitment' && /^the foundry$/i.test(mo.title) && mo.sub === 'Four weeks of putting the work in.' && mo.go === 'Share it', JSON.stringify({ bar, mo }));
    // Its Share is what the old third band's Share was: the same sheet, "Share it", a 1080 × 1920 Story of the achievement.
    // force: a real tap at the button's own point (it is on top: elementFromPoint says so); the finished card's animations behind the half sheet keep
    // Playwright's 'stable' wait from ever settling, which is not something a thumb waits for.
    await p.click('.hl-moment .hl-m-go', { force: true }); await ready(p);
    await H.until(p, () => !document.querySelector('.hl-moment'), 3000);   // the moment hands over to the sheet and leaves a beat later
    const sa = await sheet(p);
    t.check('its Share closes the moment and opens the sheet, "Share it": a 1080 × 1920 Story with THE FOUNDRY on it and the handle',
      !(await p.evaluate(() => !!document.querySelector('.hl-moment'))) && sa.open && sa.title === 'Share it' && sa.w === 1080 && sa.h === 1920 && /The Foundry/.test(sa.alt) && /@amirardekanian/.test(sa.alt) && !/undefined|NaN|bronze|silver|emerald/i.test(sa.alt), JSON.stringify([sa.title, sa.w, sa.h, sa.alt]));
    await p.evaluate(() => closeHistorySheet());
    await p.waitForTimeout(250);
    await shot(p, 'p3-bands');
    // every band shares through the SAME sheet as an achievement-style card ("Share it"); a mark's card carries its number and name, never a metal
    const want = [['12 WEEKS IN A ROW', /12 weeks (held )?in a row/]   /* the card says the badge's own caption (the fixture's) */, ['50 SESSIONS WITH AMIR', /50 sessions with Amir/]];
    for (const [needle, alt] of want) {
      const i = await p.evaluate(n => [...document.querySelectorAll('#hlwin-1 .hl-band')].findIndex(el => el.innerText.toUpperCase().includes(n)), needle);
      await p.evaluate(i => document.querySelectorAll('#hlwin-1 .hl-band')[i].click(), i);
      await ready(p);
      const s = await sheet(p);
      const wantT = 'Share your mark';   // a mark has its own card, and its own title, since the design pass
      t.check(`its Share opens the sheet, "${wantT}": a 1080 × 1920 Story with ${needle} on it and the handle`, s.open && s.title === wantT && s.w === 1080 && s.h === 1920 && alt.test(s.alt) && /@amirardekanian/.test(s.alt) && !/undefined|NaN|bronze|silver|emerald/i.test(s.alt), JSON.stringify([s.title, s.w, s.h, s.alt]));
      if (needle === '12 WEEKS IN A ROW') {
        await p.click('.hl-seg button[data-v="post"]'); await ready(p);
        t.check('…as a Post it is 1080 × 1350', (await sheet(p)).h === 1350);
        await p.click('.hl-seg button[data-v="fa"]'); await ready(p);
        const sf = await sheet(p);
        t.check('…in Farsi it still draws (the mark\'s name stays English until its design pass), nothing breaks', sf.w === 1080 && !/undefined|NaN/.test(sf.alt) && p.errs.length === 0, JSON.stringify([sf.w, sf.alt, p.errs]));
        await p.click('.hl-seg button[data-v="en"]'); await p.click('.hl-seg button[data-v="story"]'); await ready(p);
      }
      await shot(p, 'p3-sheet-' + needle.toLowerCase().replace(/\W/g, '-'));
      await p.evaluate(() => closeHistorySheet());
      await p.waitForTimeout(250);
    }
    t.check('no page errors (reward bands)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // A mark's moment: its button is the same sheet; the sheet's Close shuts it and the app stays.
    const R = require('./career');
    const T0 = ymd(new Date());
    const m = R.mom('badge:held_weeks:3', 'milestone', true, 600, R.badgeSpec('Hold Serve', 'consistency', 'emerald', 3, 12, '12 weeks held in a row. You keep showing up.', T0));
    const mp = R.rwProfile(10000, { moments: [m], owned: { 'badge:held_weeks:3': T0 } });
    const stub = { tables: { career_rules: R.RW_RULES, career_facts: [], career_catalogue: R.catRows() }, profile: mp, awards: R.rwShelf(mp) };
    const { ctx, p } = await open(browser, { prog: prog(-4), hist: hist(-4), stub });
    await p.waitForSelector('.hl-moment', { timeout: 8000 }).catch(() => {});
    // a mark's tier comes up as the bar at the top since 5c9b4896 (Big moments in three sizes); a tap opens its half sheet
    const mbar = await p.evaluate(() => { const b = document.querySelector('.hl-moment .hl-m-bar'); if (!b) return null; const t = b.textContent.replace(/\s+/g, ' ').trim(); b.click(); return t; });
    await p.waitForSelector('.hl-moment .hl-m-half', { timeout: 4000 }).catch(() => {});
    const mo = await p.evaluate(() => { const el = document.querySelector('.hl-moment'); const q = s => (el.querySelector(s) || {}).textContent || null;
      return el ? { eyebrow: q('.hl-m-eyebrow'), num: q('.hl-m-num'), em: !!el.querySelector('.hl-m-em svg'), title: q('.hl-m-title').replace(/\s+/g, ' ').trim(), next: q('.hl-m-next'), go: q('.hl-m-go') } : null; });
    t.check('a mark\'s moment: "A new mark", its emblem (the number is in it, since the Emblem Cabinet), what it counts, the next mark, Share the card', /A new mark/.test(mbar || '') && !!mo && mo.eyebrow === 'A new mark' && mo.num === null && mo.em && /weeks in a row$/.test(mo.title) && mo.next === 'Next mark · 24 weeks' && mo.go === 'Share the card', JSON.stringify(mo));
    await p.click('.hl-moment .hl-m-go', { force: true }); await ready(p);   // force: see the achievement's Share above
    const s = await sheet(p);
    t.check('its button closes the moment and opens "Share your mark" with the mark\'s card on it (no metal)', await p.evaluate(() => !document.querySelector('.hl-moment')) && s.title === 'Share your mark' && /12 weeks/.test(s.alt) && !/emerald/i.test(s.alt) && s.w === 1080 && s.h === 1920, JSON.stringify([s.title, s.alt, s.w, s.h]));
    // (The phone's Back from a sheet that a moment opened leaves the app, for the Cycle complete moment as much as for this one: the moment's guard entry is spent and the
    // sheet pushes none. Left as it was; it is in the L6 report. The sheet's own Close is checked here.)
    await p.evaluate(() => closeHistorySheet()); await p.waitForTimeout(400);
    t.check('the sheet\'s Close shuts it, the moment does not come back and the app stays', !(await p.evaluate(() => { const o = document.getElementById('hist-overlay'); return !!o && o.classList.contains('visible'); }))
      && !(await p.evaluate(() => !!document.querySelector('.hl-moment'))) && /\/program\.html/.test(p.url()), p.url());
    t.check('no page errors (reward moment)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    // 320 px: the mark's sheet fits
    const n = await open(browser, { w: 320, h: 640, prog: prog(-4), hist: hist(-4), stub });
    await n.p.waitForSelector('.hl-moment', { timeout: 8000 }).catch(() => {});
    await n.p.evaluate(() => { const b = document.querySelector('.hl-moment .hl-m-bar'); if (b) b.click(); });
    await n.p.waitForSelector('.hl-moment .hl-m-half', { timeout: 4000 }).catch(() => {});
    await n.p.click('.hl-moment .hl-m-go', { force: true }); await ready(n.p);
    const s3 = await sheet(n.p);
    const sizes = await n.p.evaluate(() => [...document.querySelectorAll('#hist-overlay .hl-seg button, #hist-overlay .hl-tg, #hl-share, #hl-save, #hl-copy')].filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().height)));
    t.check('320 px: the mark\'s sheet has no sideways scroll and every control is 44 px or more', s3.sideways <= 0 && sizes.every(h => h >= 44), JSON.stringify([s3.sideways, sizes]));
    t.check('no page errors (320 px mark sheet)', n.p.errs.length === 0, n.p.errs.join(' | '));
    await n.ctx.close();
  }


  // ── 8. The athlete's own photo behind the card: pick it, drag it, pinch it, share it (2026-10-19) ──
  // Everything a finger does to the picture, at phone size. The file is a real one, made in the page and handed to the input the
  // way the phone's picker does, so the whole path runs: FileReader, the downscale on the phone, the two layers, the fit.
  {
    const today = ymd(new Date());
    const seed = { _1rm: [{ lift: 'Barbell Back Squat', kg: 105, w: 90, r: 5, rpe: 9, d: dayAgo(30), t: 1 },
      { lift: 'Barbell Back Squat', kg: 117.5, w: 100, r: 5, rpe: 9, d: today, t: 0, auto: true }],
      _ceil_best: { lift: 'Barbell Back Squat', kg: 117.5, prev: 105, d: today, t: Date.now(), i: 0 } };
    const { ctx, p } = await open(browser, { w: 390, h: 844, prog: prog(-4), hist: [], seed });
    await p.evaluate(() => renderCeilingLift('Barbell Back Squat')); await p.waitForTimeout(300);
    await p.click('.ceil-pr .ceil-pr-share'); await ready(p);
    // ⚠️ `hidden` is a property, not proof: a rule that sets `display` beats it, which is how the picture and the two layers
    // once drew side by side. Ask what is really on the screen.
    const before = await p.evaluate(() => { const vis = id => { const e = document.getElementById(id); return !!(e && e.offsetParent && e.getBoundingClientRect().width > 0); };
      return {
      live: !vis('hl-live'), img: !vis('hl-img'),
      btn: (document.getElementById('hl-ph-btn') || {}).textContent, on: (document.getElementById('hl-ph-on') || {}).hidden,
    }; });
    t.check('before any picture: the card is one image, the photo row offers "Use your own photo" and nothing else',
      before.live === true && before.img === false && /Use your own photo/.test(before.btn || '') && before.on === true, JSON.stringify(before));

    // A 12 megapixel portrait, as a phone's camera makes it, handed to the input exactly as the picker does.
    await putPhoto(p, 3000, 4000);
    await liveReady(p);
    const on = await p.evaluate(() => {
      const vis = id => { const e = document.getElementById(id); return !!(e && e.offsetParent && e.getBoundingClientRect().width > 0); };
      const bg = document.getElementById('hl-bg'), fg = document.getElementById('hl-fg');
      // the ground at the middle of the card; the words' layer where no word is drawn (above the top strip, and under the address row)
      const bx = bg.getContext('2d').getImageData(540, 960, 1, 1).data;
      const fg1 = fg.getContext('2d').getImageData(540, 100, 1, 1).data[3], fg2 = fg.getContext('2d').getImageData(540, 1800, 1, 1).data[3];
      return { live: vis('hl-live'), img: !vis('hl-img'),
        btn: document.getElementById('hl-ph-btn').textContent, on: !document.getElementById('hl-ph-on').hidden,
        w: bg.width, h: bg.height, bgOpaque: bx[3] === 255, bgLit: bx[0] + bx[1] + bx[2] > 30, fgClear: fg1 === 0 && fg2 === 0,
        pw: hlPhotoState().pw, ph: hlPhotoState().ph, share: !document.getElementById('hl-share').disabled };
    });
    t.check('the picture goes behind the card: two layers at 1080 x 1920, the ground opaque and lit, the words on clear glass, the image gone',
      on.live && on.img === true && on.w === 1080 && on.h === 1920 && on.bgOpaque && on.bgLit && on.fgClear, JSON.stringify(on));
    t.check('a 12 MP photo is made smaller on the phone (1440 px on its long side) before anything is drawn',
      on.ph === 1440 && on.pw === 1080, JSON.stringify([on.pw, on.ph]));
    t.check('…and the row now offers the zoom, the tip and Remove, with Share ready', on.on && on.share, JSON.stringify([on.on, on.share]));

    // Dragging it: the fit follows the finger, Share waits for the picture to be drawn again, then comes back.
    await setZoom(p, 2);
    const drag = await p.evaluate(async () => {
      const live = document.getElementById('hl-live'), r = live.getBoundingClientRect();
      const was = hlPhotoState().fit;                              // zoomed in by the slider just now, so there is slack both ways
      const ev = (type, x, y, id) => live.dispatchEvent(new PointerEvent(type, { pointerId: id || 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ev('pointerdown', cx, cy);
      ev('pointermove', cx + 40, cy + 60);
      const mid = { fit: hlPhotoState().fit, share: !document.getElementById('hl-share').disabled };
      ev('pointerup', cx + 40, cy + 60);
      await new Promise(r2 => setTimeout(r2, 700));
      return { was, mid, after: hlPhotoState().fit, share: !document.getElementById('hl-share').disabled };
    });
    t.check('a finger drags the picture: the fit follows it, down and to the right', drag.mid.fit.dx > 0 && drag.mid.fit.dy > 0, JSON.stringify(drag.mid.fit));
    t.check('…and Share waits for the picture that is shared: off while the finger moves, on again once it is still',
      drag.mid.share === false && drag.share === true, JSON.stringify([drag.mid.share, drag.share]));

    // Pinching it, and the slider: both end at the same place, both clamped.
    await setZoom(p, 1);
    const pinch = await p.evaluate(async () => {
      const live = document.getElementById('hl-live'), r = live.getBoundingClientRect();
      const ev = (type, x, y, id) => live.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ev('pointerdown', cx - 40, cy, 1); ev('pointerdown', cx + 40, cy, 2);
      ev('pointermove', cx - 120, cy, 1); ev('pointermove', cx + 120, cy, 2);
      const out = hlPhotoState().fit;
      ev('pointerup', cx - 120, cy, 1); ev('pointerup', cx + 120, cy, 2);
      // and the far end of it: four fingers' worth, clamped at 4
      ev('pointerdown', cx - 10, cy, 3); ev('pointerdown', cx + 10, cy, 4);
      ev('pointermove', cx - 2000, cy, 3); ev('pointermove', cx + 2000, cy, 4);
      const far = hlPhotoState().fit.z;
      ev('pointerup', cx - 2000, cy, 3); ev('pointerup', cx + 2000, cy, 4);
      const z = document.getElementById('hl-ph-z');
      z.value = '1.5'; z.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r2 => setTimeout(r2, 500));
      return { out, far, slider: hlPhotoState().fit.z, zBox: z.value };
    });
    t.check('two fingers zoom it, and the slider says the same thing', pinch.out.z > 1.2 && pinch.slider === 1.5, JSON.stringify(pinch));
    t.check('zoom stops at 4, however far the fingers go', pinch.far === 4, String(pinch.far));

    // However hard it is dragged, the picture still covers the card: an edge can never show.
    await setZoom(p, 1.4);
    const edges = await p.evaluate(async () => {
      const live = document.getElementById('hl-live'), r = live.getBoundingClientRect();
      const ev = (type, x, y) => live.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ev('pointerdown', cx, cy);                                  // dragged far past where the picture can go
      ev('pointermove', cx + 4000, cy - 4000);
      ev('pointerup', cx + 4000, cy - 4000);
      await new Promise(r2 => setTimeout(r2, 500));
      const g = document.getElementById('hl-bg').getContext('2d');
      const px = [[2, 2], [1078, 2], [2, 1918], [1078, 1918], [540, 960]].map(([x, y]) => g.getImageData(x, y, 1, 1).data[3]);
      return { px, fit: hlPhotoState().fit };
    });
    t.check('dragged past its edge the picture still covers the card: no corner is see-through, and the fit stops at 1',
      edges.px.every(a => a === 255) && edges.fit.dx === 1 && edges.fit.dy === -1, JSON.stringify(edges));

    // What gets shared is the two layers drawn into one.
    await p.evaluate(() => { window.__shared = []; });
    await p.waitForFunction(() => !document.getElementById('hl-share').disabled, null, { timeout: 8000 });
    await p.click('#hl-share');
    await p.waitForTimeout(500);
    const sh = await p.evaluate(() => window.__shared);
    t.check('Share hands the phone ONE png of the card with its picture in it', sh.length === 1 && sh[0].n === 1 && sh[0].type === 'image/png' && sh[0].size > 20000, JSON.stringify(sh));

    // A landscape photo has its slack across, not down: at the size it fills the card, there is nothing to drag it up or down into.
    await p.evaluate(() => { const b = document.getElementById('hl-ph-off'); if (b) b.click(); });
    await p.waitForTimeout(300);
    const off = await p.evaluate(() => { const vis = id => { const e = document.getElementById(id); return !!(e && e.offsetParent && e.getBoundingClientRect().width > 0); };
      return { live: !vis('hl-live'), img: !vis('hl-img'), photo: hlPhotoState().on }; });
    t.check('Remove the photo puts the card back as it was', off.live === true && off.img === false && off.photo === false, JSON.stringify(off));
    await putPhoto(p, 4000, 3000);
    await liveReady(p);
    const land = await p.evaluate(() => {
      const live = document.getElementById('hl-live'), r = live.getBoundingClientRect();
      const ev = (type, x, y) => live.dispatchEvent(new PointerEvent(type, { pointerId: 9, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ev('pointerdown', cx, cy); ev('pointermove', cx + 50, cy + 50); ev('pointerup', cx + 50, cy + 50);
      return hlPhotoState().fit;
    });
    t.check('a landscape picture slides across but not up and down: at the size that fills a Story there is no room to', land.dx > 0 && land.dy === 0, JSON.stringify(land));
    t.check('no page errors (the photo)', p.errs.length === 0, p.errs.join(' | '));
    await shot(p, 'photo-390');
    await ctx.close();
  }

  // ── 9. The photo controls on the narrowest phone ──
  {
    const today2 = ymd(new Date());
    const seed2 = { _1rm: [{ lift: 'Barbell Back Squat', kg: 105, w: 90, r: 5, rpe: 9, d: dayAgo(30), t: 1 },
      { lift: 'Barbell Back Squat', kg: 117.5, w: 100, r: 5, rpe: 9, d: today2, t: 0, auto: true }],
      _ceil_best: { lift: 'Barbell Back Squat', kg: 117.5, prev: 105, d: today2, t: Date.now(), i: 0 } };
    const { ctx, p } = await open(browser, { w: 320, h: 640, prog: prog(-4), hist: [], seed: seed2 });
    await p.evaluate(() => renderCeilingLift('Barbell Back Squat')); await p.waitForTimeout(300);
    await p.click('.ceil-pr .ceil-pr-share'); await ready(p);
    await putPhoto(p, 3000, 4000);
    await liveReady(p);
    const n320 = await p.evaluate(() => { const vis = id => { const e = document.getElementById(id); return !!(e && e.offsetParent && e.getBoundingClientRect().width > 0); };
      return {
      one: vis('hl-live') && !vis('hl-img'),
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      sizes: [...document.querySelectorAll('#hl-ph-btn, #hl-ph-off, #hl-ph-z input')].filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().height)),
      live: Math.round(document.getElementById('hl-live').getBoundingClientRect().width),
      wide: document.getElementById('hl-live').getBoundingClientRect().width <= window.innerWidth,
    }; });
    t.check('320 px: ONE card on the screen (the picture, not the picture beside the plain card), it fits, nothing scrolls sideways, every photo control is 44 px or more',
      n320.one && n320.sideways <= 0 && n320.wide && n320.sizes.every(h => h >= 44), JSON.stringify(n320));
    t.check('no page errors (320 px, the photo)', p.errs.length === 0, p.errs.join(' | '));
    await shot(p, 'photo-320');
    await ctx.close();
  }

  await browser.close();
  console.log('screenshots: ' + shots);
  process.exitCode = t.report() ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
