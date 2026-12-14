// Personal Records and Body weight in the Centre Court look (Amir, 2026-10-13: "continue until everything has a consistent design"): the
// cover (← as the day cover's glass button, an eyebrow with a mint dot, the title, a scoreboard in equal tracks and one line), the rows on the
// paper, the door row, the retest as the day's banner, How this works as one closed fold row, + Log a max (picker, the form's boxes and keys,
// Save), a lift's page (chart in green, entries, ✕ two taps, the New best band), Body weight (the box and Weigh in, the range chips with their
// own class, the readings, Delete all). Behaviour, keys and writes are checked field by field: the screens may change, what they write may not.
// Serve the repo first (python -m http.server 8765 --bind 127.0.0.1, see lib.js), then: node scripts/headless/records-weight.js [--out <dir>]
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');
// settle(p): two frames, then until no animation or transition runs (1.5 s at most). lib.js's H.settle hands waitForFunction a page function
// that returns a Promise, which Playwright counts as truthy, so it came back at once (2026-12-09: the RPE key read mid-fade). This one waits.
const settle = async (p, max = 1500) => {
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await H.until(p, () => !document.getAnimations || document.getAnimations().every(a => a.playState !== 'running' || (a.effect && a.effect.getTiming().iterations === Infinity)), max);
};

const DAY = 86400000;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');   // the LOCAL calendar day
const day = n => ymd(new Date(Date.now() - n * DAY));

const GREEN = 'rgb(23, 23, 28)', GREEN_DARK = 'rgb(241, 242, 245)', RING = 'rgb(139, 143, 154)', FIELD = 'rgb(154, 158, 169)';
const CLAYS = ['rgb(255, 165, 82)', 'rgb(255, 184, 112)', 'rgb(180, 70, 12)', 'rgb(255, 165, 82)'];
const STR = 'rgb(124, 131, 255)', DELETE_ARMED = 'rgb(196, 42, 30)', CLAY_INK = 'rgb(180, 70, 12)', MINT = 'rgb(241, 242, 245)';

// The seeds. Three squat estimates and one split squat, four body weights (the last 79.8): the best lift is 104, the ratio 1.30.
const SQUAT = [
  { lift: 'Barbell Back Squat', kg: 92, w: '75', r: '6', rpe: 7, d: day(24), t: Date.now() - 24 * DAY },
  { lift: 'Barbell Back Squat', kg: 98, w: '80', r: '6', rpe: 7, d: day(10), t: Date.now() - 10 * DAY, auto: true },
  { lift: 'Barbell Back Squat', kg: 104, w: '85', r: '6', rpe: 7, d: day(2), t: Date.now() - 2 * DAY },
];
const LIFTS = SQUAT.concat([{ lift: 'Dumbbell Bulgarian Split Squat', kg: 40, w: '30', r: '6', rpe: 8, d: day(12), t: Date.now() - 12 * DAY }]);
const WEIGHT4 = { [day(33)]: { kg: 81.4, t: 1 }, [day(18)]: { kg: 80.6, t: 2 }, [day(7)]: { kg: 80.1, t: 3 }, [day(1)]: { kg: 79.8, t: 4 } };
const WEIGHT5 = { [day(33)]: { kg: 81.4, t: 1 }, [day(18)]: { kg: 80.6, t: 2 }, [day(5)]: { kg: 80.2, t: 3 }, [day(3)]: { kg: 80.0, t: 4 }, [day(1)]: { kg: 79.6, t: 5 } };
const NUM = { _1rm: LIFTS, _hab_wt: WEIGHT4 };
// What the body weight model must say about a fixture, worked out here with the same rules (7-day average on each reading day over the whole history,
// two readings or more to be an average, one active period = readings no more than 14 days apart) and not by calling the app's own functions.
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], lab = iso => +iso.slice(8) + ' ' + MON[+iso.slice(5, 7) - 1];
const dn = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8)) / DAY;
const wtExpect = seed => {
  const e = Object.entries(seed).filter(([, v]) => v.kg > 0).map(([d, v]) => ({ d, n: dn(d), kg: v.kg })).sort((a, b) => a.n - b.n), td = dn(ymd(new Date()));
  const avg = e.map((x, i) => { const w = e.slice(0, i + 1).filter(q => x.n - q.n < 7); return { d: x.d, kg: w.reduce((a, q) => a + q.kg, 0) / w.length, n: w.length }; });
  const seg = []; e.forEach((x, i) => seg.push(i && x.n - e[i - 1].n > 14 ? seg[i - 1] + 1 : (i ? seg[i - 1] : 0)));
  const wk = e.filter(x => td - x.n < 7), c = e.map((x, i) => i).filter(i => td - e[i].n < 90 && seg[i] === seg[e.length - 1] && avg[i].n >= 2);
  const r1 = v => String(Math.round(v * 10) / 10), delta = c.length >= 2 ? Math.round((avg[c[c.length - 1]].kg - avg[c[0]].kg) * 10) / 10 : null;
  return { a7: wk.length >= 2 ? r1(wk.reduce((a, x) => a + x.kg, 0) / wk.length) : null, n7: wk.length,
    chg: delta == null ? null : `7-day average ${r1(avg[c[c.length - 1]].kg)} kg on ${lab(avg[c[c.length - 1]].d)}, ${delta === 0 ? 'the same as' : r1(Math.abs(delta)) + ' kg ' + (delta < 0 ? 'lower than' : 'higher than')} on ${lab(avg[c[0]].d)}`.replace('same as on', 'same as on') };
};

// A programme whose Back Squat the coach flagged for a 5RM retest. Undated, so the closing-week window is open (inRetestWindow()).
function retestProg() {
  const P = H.fixture({ dated: false });
  P.workouts.days[0].blocks[1].exercises.find(e => e.name === 'Barbell Back Squat').test = '5RM';
  return P;
}

// Every text node the active screen draws, as a client rect, against the account button's (the initials sit at the top right of the cover).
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

// Every control the active screen draws that is under 44 px either way.
const SMALL_CONTROLS = `(() => [...document.querySelectorAll('.screen.active button, .screen.active input:not([type=hidden]), .screen.active summary, .screen.active a, .screen.active select')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })
  .map(e => { const r = e.getBoundingClientRect(); return { n: (e.className || e.id || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 14), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; })
  .filter(c => c.w < 43.5 || c.h < 43.5))()`;

const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const active = p => p.evaluate(() => document.querySelector('.screen.active').id);
const read = (p, key) => p.evaluate(k => JSON.parse(localStorage.getItem(ATHLETE_ID + k)), key);

// What the cover shows: eyebrow, title, board cells as [value, caption], the line.
const COVER = `(() => {
  const h = document.querySelector('.screen.active .ceil-head'), q = s => h.querySelector(s);
  const board = q('.ceil-board'), line = q('.ceil-line');
  return { kick: q('.ceil-kick').textContent, title: q('.ceil-title').textContent,
    cells: board.hidden ? [] : [...board.children].map(c => [[...c.querySelector('b').childNodes].map(n => n.textContent).join(' ').replace(/\\s+/g, ' ').trim(), c.querySelector('i').innerText.replace(/\\s+/g, ' ').trim().toUpperCase()]),
    boardHidden: board.hidden || getComputedStyle(board).display === 'none', line: line.hidden ? null : line.textContent.replace(/\\s+/g, ' ').trim(),
    widths: board.hidden ? [] : [...board.children].map(c => Math.round(c.getBoundingClientRect().width)) };
})()`;

// The tool page's card (the tool pages, 2026-12-11): each tool's page opens as its card on Results, full size. Its h1 and count, whether the
// old cover is hidden, and the window's parts.
const CARD = `(() => {
  const s = document.querySelector('.screen.active'), c = s && s.querySelector('.tw.tp'), h = s && s.querySelector('.ceil-head');
  if (!c) return null;
  const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0;
  const tx = e => e ? e.textContent.replace(/\\s+/g, ' ').trim() : null;
  return { on: s.classList.contains('tp-on'), title: tx(c.querySelector('h1.tp-t')), visH1: [...s.querySelectorAll('h1')].filter(vis).length, sum: tx(c.querySelector('.tw-h .tw-s')),
    kind: [...c.classList].find(k => /^hk-/.test(k)), oldCover: ['.ceil-kick', '.ceil-title', '.ceil-board', '.ceil-line'].filter(q => vis(h.querySelector(q))),
    tint: getComputedStyle(c.querySelector('.tp-w')).backgroundColor, cardBg: getComputedStyle(c).backgroundColor,
    hero: tx(c.querySelector('.tp-hero')), heroName: tx(c.querySelector('.tp-hero-n')), pill: tx(c.querySelector('.tp-pill')), heroTag: (c.querySelector('.tp-hero') || {}).tagName,
    wall: [...c.querySelectorAll('.tp-md')].map(m => ({ n: tx(m.querySelector('.tw-mn')), u: tx(m.querySelector('.tw-sh small')), name: tx(m.querySelector('.tw-ml')), g: tx(m.querySelector('.tp-gain')), isNew: !!m.querySelector('.tw-new'), tag: m.tagName, click: m.getAttribute('onclick') })),
    since: tx(c.querySelector('.tp-since')), sub: tx(c.querySelector('.tp-sub')), trend: tx(c.querySelector('.tp-tr')), num: tx(c.querySelector('.tw-num')), cap: tx(c.querySelector('.tp-cap')) };
})()`;

(async () => {
  const shots = H.outDir();
  const t = H.checker();
  const browser = await H.launch();
  const shot = (p, name) => p.screenshot({ path: path.join(shots, name + '.png'), fullPage: true });
  const pageText = (p, sel) => p.evaluate(s => document.querySelector(s).innerText.replace(/\s+/g, ' ').trim(), sel);

  // ── 1. the Records cover, with a body weight ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: NUM });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const c = await p.evaluate(CARD);
    t.check('Records (the tool pages): the card on Results opened, its h1 "Personal records" with "2 lifts tracked", the strength kind; the old cover (eyebrow, title, scoreboard, line) is not shown, one h1 is',
      !!c && c.on && c.title === 'Personal records' && c.sum === '2 lifts tracked' && c.kind === 'hk-str' && c.oldCover.length === 0 && c.visH1 === 1 && c.cardBg === 'rgb(255, 255, 255)', JSON.stringify(c));
    t.check('Records: the best lift is the big medal and a button (104 kg, Your best lift, Barbell Back Squat), the ratio a pill "1.30 × your body weight", then its one line',
      c.heroTag === 'BUTTON' && c.heroName === 'Barbell Back Squat' && c.pill === '1.30 × your body weight' && /^104 ?kg/.test(c.hero) && /Your best lift/.test(c.hero) && /On court, strong for your size beats raw kilos\.$/.test(c.hero), c.hero);
    t.check('Records: the wall is one medal per lift, newest first, each a button to its lift: 104 kg +12 kg (typed in 2 days ago: a benchmark, so not New), 40 kg Baseline',
      JSON.stringify(c.wall.map(m => [m.n, m.u, m.name, m.g, m.isNew, m.tag, m.click])) === JSON.stringify([['104', 'kg', 'Barbell Back Squat', '+12 kg', false, 'BUTTON', 'renderCeilingLiftAt(0)'], ['40', 'kg', 'Dumbbell Bulgarian Split Squat', 'Baseline', false, 'BUTTON', 'renderCeilingLiftAt(1)']]), JSON.stringify(c.wall));
    t.check('Records: the caption under the wall carries the old intro\'s words', c.cap === 'Each medal is the most you could lift once, worked out from your sets, a strength test or a result you entered yourself.', c.cap);
    const look = await p.evaluate(() => {
      const pic = document.querySelector('#ceil-body > .tp-pic'), img = pic && pic.querySelector('img'), back = document.querySelector('#screen-ceiling .nav-back'), br = back.getBoundingClientRect(), pr = pic && pic.getBoundingClientRect();
      return { first: document.querySelector('#ceil-body').firstElementChild === pic, src: img && img.getAttribute('src'), ratio: pr && Math.round(pr.width / pr.height * 10) / 10, full: pr && Math.round(pr.width) === innerWidth, top: pr && Math.round(pr.top), text: pic ? pic.textContent.trim() : null,
        back: { w: Math.round(br.width), h: Math.round(br.height), radius: getComputedStyle(back).borderRadius, bg: getComputedStyle(back).backgroundColor, onclick: back.getAttribute('onclick'), onPic: !!pr && br.top >= pr.top && br.bottom <= pr.bottom },
        old: ['.ceil-hero', '.ceil-card', '.ceil-gain', '.ceil-big', '.ceil-lift:not(.ceil-other)', '.ceil-spark', '.cab-card'].filter(s => document.querySelector('#screen-ceiling ' + s)) };
    });
    t.check('Records: the plates picture comes first, full width at 2:1 from the top, nothing written on it', look.first && look.src === 'assets/art/moments/pr-1-v1.webp' && look.ratio === 2 && look.full && look.top === 0 && look.text === '', JSON.stringify(look));
    t.check('Records: ← is a 44 px white round button on the picture, and still calls ceilingBack()',
      look.back.w === 44 && look.back.h === 44 && look.back.radius === '50%' && look.back.bg === 'rgb(255, 255, 255)' && look.back.onclick === 'ceilingBack()' && look.back.onPic, JSON.stringify(look.back));
    t.check('Records: the rows, their sparklines and the old cards are gone', look.old.length === 0, look.old.join());
    const ov = await p.evaluate(OVERLAP);
    t.check('Records: the initials button overlaps no text', !ov.hidden && ov.hits.length === 0, JSON.stringify(ov));
    // the door row, and what a tap does
    const door = await p.evaluate(() => { const d = document.querySelector('#ceil-body .hrow.ceil-door'), c = d && getComputedStyle(d); return d && { label: d.querySelector('.hrow-l').textContent, line: d.querySelector('.hrow-q').textContent, quiet: !d.querySelector('.hrow-v'), onclick: d.getAttribute('onclick'),
      look: [c.backgroundColor, c.borderTopWidth, c.borderTopLeftRadius, c.minHeight, c.display].join('|'), icon: !!d.querySelector('.hrow-ic svg'), arrow: d.querySelector('.hrow-a').textContent }; });
    // Named after the form it opens, with the prompt on the QUIET line (Amir, 2026-10-19). It was "Tested a lift?" over a louder
    // "+ Log a max" — a question titling the action — because the prose sat in the figure's slot (.hrow-v, 18 px bold), not .hrow-q.
    t.check('the hand-entry door: "Log a max" over the quiet prompt, never in the figure\'s slot, an icon and a ›, white, a 1 px edge, 20 px corners (UI-P3-3), 64 px', !!door && door.label === 'Log a max' && door.line === 'Trained without the app, or did a strength test? Add your result here.' && door.quiet && door.onclick === 'openCeilingAdd()' && door.icon && door.arrow === '›'
      && /^rgb\(255, 255, 255\)\|\dpx\|20px\|64px\|flex$/.test(door.look), JSON.stringify(door));
    const doorLook = await p.evaluate(() => { const h = document.querySelector('#ceil-body .hrow'), c = getComputedStyle(h); return [c.backgroundColor, c.borderTopLeftRadius].join('|'); });
    await p.evaluate("goTo('plan')"); await settle(p);
    // On Progress the Records tool is its own white card since 2026-12-11 (Results as a scoreboard: a card with a window on its page).
    const progLook = await p.evaluate(() => { const card = document.querySelector('#ceiling-row-wrap .tw'), c = getComputedStyle(card);
      return [c.backgroundColor, c.borderTopLeftRadius].join('|'); });
    // UI-P3-3 (2026-12-10): every door is 20 px; the card keeps its own corners, so only the white is shared.
    t.check('the door row here is white as the Records tool\'s card on Progress, with the one door radius, 20', doorLook.split('|')[0] === progLook.split('|')[0] && doorLook.split('|')[1] === '20px', doorLook + ' vs ' + progLook);
    await p.evaluate("goTo('ceiling')"); await settle(p);
    // How this works: ONE fold row, closed, opens and closes, the same text
    const hw = await p.evaluate(() => ({ n: document.querySelectorAll('#ceil-body details.ceil-help').length, open: document.querySelector('.ceil-help').open, label: document.querySelector('.ceil-help summary').textContent.trim(),
      sh: Math.round(document.querySelector('.ceil-help summary').getBoundingClientRect().height), bodyShown: Math.round(document.querySelector('.ceil-help').getBoundingClientRect().height) > Math.round(document.querySelector('.ceil-help summary').getBoundingClientRect().height) + 3 }));
    t.check('How this works: one fold row, closed by default (its text is not shown)', hw.n === 1 && hw.open === false && hw.label === 'How a record is found' && hw.bodyShown === false && hw.sh >= 64, JSON.stringify(hw));
    await p.click('.ceil-help summary'); await settle(p);
    const hw2 = await p.evaluate(() => { const probe = document.createElement('div'); probe.innerHTML = CEILING_HELP; document.body.appendChild(probe); const want = probe.textContent.replace(/\s+/g, ' ').trim(); probe.remove();
      return { open: document.querySelector('.ceil-help').open, same: document.querySelector('.ceil-help-b').textContent.replace(/\s+/g, ' ').trim() === want, shown: Math.round(document.querySelector('.ceil-help').getBoundingClientRect().height) > 200 }; });
    t.check('How this works: a tap opens it, with the same text as the guide\'s Personal Records card', hw2.open && hw2.same && hw2.shown, JSON.stringify(hw2));
    await shot(p, 'records-help-open');
    await p.click('.ceil-help summary'); await settle(p);
    t.check('How this works: a second tap closes it', await p.evaluate(() => !document.querySelector('.ceil-help').open));
    await shot(p, 'records-lifts');
    t.check('no page errors (Records cover and rows)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. the Records cover with lifts and no body weight: no ratio track, a door asks for the weight ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: { _1rm: LIFTS } });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const c = await p.evaluate(CARD);
    t.check('Records without a body weight: the big medal and no ratio pill', !!c && c.heroName === 'Barbell Back Squat' && c.pill === null && !/On court/.test(c.hero), JSON.stringify(c));
    const ask = await p.evaluate(() => { const d = document.querySelector('#ceil-body .hrow.ceil-ask'); return d && { label: d.querySelector('.hrow-l').textContent, q: d.querySelector('.hrow-q').textContent.replace(/\s+/g, ' ').trim(), onclick: d.getAttribute('onclick'), icon: !!d.querySelector('.hrow-ic svg') }; });
    t.check('Records without a body weight: "Add your body weight" is a door row with the same sentence, and it goes to Body weight',
      !!ask && ask.label === 'Add your body weight' && /^Lifting 104 kg means one thing at 65 kg and something else at 95 kg\. What counts on court is how strong you are for your size\. Add your weight and it shows up here\.$/.test(ask.q) && ask.onclick === 'goWeight()' && ask.icon, JSON.stringify(ask));
    const order = await p.evaluate(() => [...document.querySelectorAll('#ceil-body > *')].map(e => e.className.split(' ').slice(0, 2).join('.')));
    t.check('Records without a body weight: the order is the picture, the card, the Add-your-weight door, Log a max, then Best sets (the lifts in the history with no estimate) and How a record is found', order.join(' ') === 'tp-pic tw.tp hrow.ceil-ask hrow.ceil-door prog-sec ceil-list ceil-note ceil-help', order.join(' '));
    await shot(p, 'records-no-weight');
    await p.click('#ceil-body .ceil-ask'); await settle(p);
    t.check('...and a tap opens Body weight', (await active(p)) === 'screen-weight', await active(p));
    await ctx.close();
  }

  // ── 3b. no record yet but lifts logged (Amir, 2026-12-11: "mixing records and history"): every lift in the history with no estimate
  //       is listed under Your other lifts with its best set, a hold and a lift on the record are not, and a tap opens its History ──
  {
    const HIST3 = [1, 8].map(ago => ({ completed_on: H.past(ago), day: '1', readiness: 4, log: [
      { ex: 'Barbell Back Squat', block: 'Strength', reps: 15, sets: [{ w: '60', n: ago === 1 ? 18 : 15, r: '8', d: true }, { w: '60', n: 15, r: '8', d: true }] },
      { ex: 'Box Jump', block: 'Power', reps: 4, sets: [{ w: '', n: 4, r: '7', d: true }, { w: '', n: ago === 1 ? 5 : 4, r: '7', d: true }] },
      { ex: 'Side Plank', block: 'Core', reps: '30s', sets: [{ w: '', n: 30, r: '6', d: true }] }] }));
    const { ctx, p } = await H.openProgram(browser, { seed: {}, hist: HIST3 });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const o = await p.evaluate(() => ({ head: (document.querySelector('#ceil-body .ceil-empty strong') || {}).textContent,
      sec: [...document.querySelectorAll('#ceil-body .prog-sec')].map(e => e.textContent),
      rows: [...document.querySelectorAll('#ceil-body .ceil-other')].map(r => [r.querySelector('.ceil-lift-n').textContent, r.querySelector('.ceil-lift-d').textContent.replace(/\s+/g, ' ').trim(), r.querySelector('.ceil-lift-v').textContent + ' ' + r.querySelector('.ceil-lift-u').textContent]) }));
    t.check('Records with no record but lifts logged: the heading says there is no estimated max yet, and Best sets lists them', o.head === 'No estimated max yet.' && o.sec.includes('Best sets'), JSON.stringify(o));
    t.check('...each with its best set (sets of 15 to 18 reps give no estimate; a jump counts its reps), newest first; never the hold',
      JSON.stringify(o.rows.map(r => r[0]).sort()) === JSON.stringify(['Barbell Back Squat', 'Box Jump']) && o.rows.some(r => /^Best set 60 kg × 18 · Logged yesterday$/.test(r[1]) && r[2] === '60 kg') && o.rows.some(r => /^Best set 5 reps · /.test(r[1]) && r[2] === '5 reps'), JSON.stringify(o.rows));
    await p.locator('#ceil-body .ceil-other', { hasText: 'Barbell Back Squat' }).click(); await settle(p);
    const hs = await p.evaluate(() => ({ open: document.getElementById('hist-overlay').classList.contains('visible'), k: (document.querySelector('.hs-str-k') || {}).textContent, big: (document.querySelector('.hs-big') || {}).textContent, screen: document.querySelector('.screen.active').id }));
    t.check('...and a tap opens its History over the list, led by Your best set', hs.open && hs.k === 'Your best set' && hs.big === '60 kg × 18' && hs.screen === 'screen-ceiling', JSON.stringify(hs));
    t.check('no page errors (Best sets)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. nothing recorded yet: the numbered steps, the sentence, the door, How this works closed ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: {}, hist: [] });   // no sessions either: with sessions, Best sets shows (section 3b)
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const e = await p.evaluate(() => ({ cover: (() => { const h = document.querySelector('#screen-ceiling .ceil-head'); return { board: h.querySelector('.ceil-board').hidden, line: h.querySelector('.ceil-line').hidden, kick: h.querySelector('.ceil-kick').textContent }; })(),
      steps: [...document.querySelectorAll('#ceil-body .ceil-steps li')].map(li => [li.textContent.replace(/\s+/g, ' ').trim(), getComputedStyle(li, '::before').content, getComputedStyle(li, '::before').color, getComputedStyle(li, '::before').fontFamily.slice(0, 10)]),
      head: document.querySelector('#ceil-body .ceil-empty strong').textContent, order: [...document.querySelectorAll('#ceil-body > *')].map(e => e.className.split(' ').slice(0, 2).join('.')),
      after: document.querySelector('#ceil-body .ceil-after-steps').textContent.replace(/\s+/g, ' ').trim(), help: { open: document.querySelector('.ceil-help').open, n: document.querySelectorAll('.ceil-help').length },
      door: !!document.querySelector('#ceil-body .hrow.ceil-door') }));
    t.check('Records empty: the cover has no scoreboard and no line', e.cover.board && e.cover.line && e.cover.kick === 'Your best lifts', JSON.stringify(e.cover));
    t.check('Records empty: the four steps are a numbered list on the paper (01 to 04, Barlow since the one-font move 02dd5b1b, green), with the same words',
      e.steps.length === 4 && e.steps.every(s => s[1] === 'counter(ceilstep, decimal-leading-zero)') && e.steps.every(s => s[2] === GREEN && /Barlow/.test(s[3])) && /Open any exercise in today's session\./.test(e.steps[0][0]) && /Finish the session\. Your best set lands here by itself/.test(e.steps[3][0]) && e.head === 'Nothing here yet.', JSON.stringify(e));
    t.check('Records empty: then the one sentence about putting one in, then the + Log a max door, then How this works (closed)',
      /^Or put one in from here\. It's useful when you have just tested a lift, or lifted somewhere the app was not open\.$/.test(e.after) && e.door && e.order.join(' ') === 'ceil-intro ceil-empty hrow.ceil-door ceil-help' && e.help.n === 1 && e.help.open === false, JSON.stringify([e.after, e.door, e.order, e.help]));
    await shot(p, 'records-empty');
    t.check('no page errors (Records empty)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. the retest: the day's banner, the same words, the action as a green condensed link; the test form opens ──
  {
    const { ctx, p } = await H.openProgram(browser, { prog: retestProg(), seed: { _1rm: [Object.assign({}, SQUAT[0], { d: day(40), t: Date.now() - 40 * DAY })], _hab_wt: WEIGHT4 } });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const r = await p.evaluate(() => {
      const b = document.querySelector('#ceil-body .ceil-due'); if (!b) return null;
      const c = getComputedStyle(b), lab = b.querySelector('.ceil-due-t'), txt = b.querySelector('.ceil-due-d'), a = b.querySelector('.ceil-due-a'), ac = getComputedStyle(a), af = getComputedStyle(a, '::after'), row = b.querySelector('.ceil-due-r');
      const rr = b.getBoundingClientRect(), vw = innerWidth;
      return { label: lab.textContent, labelColor: getComputedStyle(lab).color, labelFont: getComputedStyle(lab).fontFamily.slice(0, 10), sentence: txt.textContent.replace(/\s+/g, ' ').trim(), sentenceColor: getComputedStyle(txt).color,
        bg: c.backgroundColor, shadow: c.boxShadow, radius: c.borderTopLeftRadius, full: Math.round(rr.left) === 0 && Math.round(rr.right) === vw,
        name: b.querySelector('.ceil-due-n').textContent, meta: b.querySelector('.ceil-pick-s').textContent, action: a.textContent, actionColor: ac.color, actionFont: ac.fontFamily.split(',')[0], actionWeight: ac.fontWeight, actionCaps: ac.textTransform,
        chevron: af.content + '|' + (af.webkitMaskImage || af.maskImage || '').slice(0, 8), onclick: row.getAttribute('onclick'), rowH: Math.round(row.getBoundingClientRect().height), n: document.querySelectorAll('#ceil-body .ceil-due').length, wait: !!b.querySelector('.ceil-due-wait') };
    });
    t.check('Retest: one banner, the label "Due for a retest" in clay on the paper, the sentence in ink, the words unchanged',
      !!r && r.n === 1 && r.label === 'Due for a retest' && r.labelColor === CLAY_INK && /Barlow/.test(r.labelFont) && /^You are at the end of a block\. Retest this lift and the next one starts from a real number\. Warm up properly, then one hard set — stop when the last rep is a true grind\.$/.test(r.sentence) && r.sentenceColor === 'rgb(23, 23, 28)', JSON.stringify(r));
    t.check('Retest (stage 4): a white card with 24 px corners and the soft shadow, no stripe', !!r && r.bg === 'rgb(255, 255, 255)' && r.radius === '24px' && !/inset/.test(r.shadow), JSON.stringify([r && r.bg, r && r.shadow, r && r.radius, r && r.full]));
    t.check('Retest (stage 4): the lift, its record, and the action "Test 5RM" as the one black pill with white text, 44 px or more',
      !!r && r.name === 'Barbell Back Squat' && /^92 kg · logged 6 weeks ago$/.test(r.meta) && r.action === 'Test 5RM' && r.actionColor === 'rgb(255, 255, 255)' && !/Condensed/.test(r.actionFont) && r.actionWeight === '700' && r.actionCaps === 'none' && r.rowH >= 44, JSON.stringify(r));
    await shot(p, 'records-retest');
    await p.click('#ceil-body .ceil-due-r'); await settle(p);
    const f = await p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, title: document.getElementById('ceil-title').textContent, kick: document.querySelector('#screen-ceiling .ceil-kick').textContent, reps: document.getElementById('cf-rp').value,
      intro: document.querySelector('#ceil-body .ceil-intro').textContent.replace(/\s+/g, ' ').trim(), board: document.querySelector('#screen-ceiling .ceil-board').hidden }));
    t.check('Retest: the action opens the lift\'s form as a 5RM test (reps 5, the test words, no scoreboard on the cover)', f.screen === 'screen-ceiling' && f.title === 'Barbell Back Squat' && f.kick === 'Log a max' && f.reps === '5' && /^A 5RM test: warm up in steps, then one hard set of 5\./.test(f.intro) && f.board, JSON.stringify(f));
    // a test saved as a test: test: true on the entry, and on the same day it replaces the old entry only for that day
    await p.fill('#cf-kg', '90'); await p.click('.cf-rpe .rpe-btn[data-rpe="9"]'); await settle(p);
    const est = await p.evaluate(() => estimateOneRM(90, 5, 9));
    await p.click('#cf-save'); await settle(p);
    const saved = (await read(p, '_1rm')).filter(e => e.d === ymd(new Date()));
    t.check('Retest saved: the entry is {lift, exId (records Phase 1A, 2026-12-13), kg: the estimate, w, r, rpe, d: today, t, test: true}, nothing else',
      saved.length === 1 && JSON.stringify(Object.keys(saved[0]).sort()) === JSON.stringify(['d', 'exId', 'kg', 'lift', 'r', 'rpe', 't', 'test', 'w']) && saved[0].exId === 'barbell-back-squat' && saved[0].lift === 'Barbell Back Squat' && saved[0].kg === est && saved[0].w === 90 && saved[0].r === 5 && saved[0].rpe === 9 && saved[0].test === true && typeof saved[0].t === 'number', JSON.stringify(saved));
    await ctx.close();
  }
  {
    // no flag, no banner
    const { ctx, p } = await H.openProgram(browser, { prog: H.fixture({ dated: false }), seed: { _1rm: LIFTS, _hab_wt: WEIGHT4 } });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    t.check('Retest: no flagged lift, no banner', await p.evaluate(() => !document.querySelector('.ceil-due')));
    await ctx.close();
  }

  // ── 5. + Log a max: picker → form → Save writes the same entry as before, field by field ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: NUM });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const before = await read(p, '_1rm');
    await p.click('#ceil-body .ceil-door'); await settle(p);
    const pk = await p.evaluate(() => ({ title: document.getElementById('ceil-title').textContent, kick: document.querySelector('#screen-ceiling .ceil-kick').textContent, board: document.querySelector('#screen-ceiling .ceil-board').hidden,
      rows: [...document.querySelectorAll('#ceil-body .ceil-lift')].map(r => [r.querySelector('.ceil-lift-n').textContent, r.querySelector('.ceil-pick-s').textContent, r.querySelector('.ceil-go').textContent, Math.round(r.getBoundingClientRect().height), getComputedStyle(r).backgroundColor]),
      cands: ceilingCandidates().map(c => c.name), sec: document.querySelector('#ceil-body .prog-sec').textContent, intro: document.querySelector('#ceil-body .ceil-intro').textContent.replace(/\s+/g, ' ').trim() }));
    t.check('Log a max, the picker: the title "Log a max", the eyebrow "Personal records", no scoreboard, a green section title "This cycle"', pk.title === 'Log a max' && pk.kick === 'Personal records' && pk.board && pk.sec === 'This cycle', JSON.stringify([pk.title, pk.kick, pk.board, pk.sec]));
    t.check('Log a max, the picker: every lift of the cycle is a paper row with a ›, in the programme\'s order, with how it stands (104 kg · logged 2 days ago; nothing on the record yet)',
      pk.rows.map(r => r[0]).join() === pk.cands.join() && pk.rows.every(r => r[2] === '›' && r[3] >= 64 && r[4] === 'rgba(0, 0, 0, 0)') && pk.rows.find(r => r[0] === 'Barbell Back Squat')[1] === '104 kg · logged 2 days ago' && pk.rows.find(r => r[0] === 'Box Jump')[1] === 'nothing on the record yet'
        && /^Pick the lift, then put in what you actually did\./.test(pk.intro), JSON.stringify(pk.rows));
    await shot(p, 'picker');
    // ← from the picker goes back to the list, then to Progress (the one step at a time it always did)
    await p.click('#screen-ceiling .nav-back'); await settle(p);
    t.check('the picker\'s ← goes to the list, not out of Records', (await active(p)) === 'screen-ceiling' && (await p.evaluate(() => document.getElementById('ceil-title').textContent)) === 'Personal records');
    await p.click('#ceil-body .ceil-door'); await settle(p);
    await p.locator('#ceil-body .ceil-lift', { hasText: 'Barbell Back Squat' }).click(); await settle(p);
    const fm = await p.evaluate(() => {
      const kg = document.getElementById('cf-kg'), rp = document.getElementById('cf-rp'); kg.blur(); const c = getComputedStyle(kg), keys = [...document.querySelectorAll('#ceil-body .cf-rpe .rpe-btn')], k0 = getComputedStyle(keys[0]), save = document.getElementById('cf-save'), sc = getComputedStyle(save);
      const when = document.getElementById('cf-day'), wc = getComputedStyle(when);
      return { title: document.getElementById('ceil-title').textContent, kick: document.querySelector('#screen-ceiling .ceil-kick').textContent, saveHidden: save.hidden, out: document.getElementById('cf-out').textContent, from: document.getElementById('cf-from').textContent,
        box: [c.height, c.borderTopWidth, c.borderTopColor, c.borderTopLeftRadius, c.backgroundColor, c.fontSize, c.textAlign, c.fontFamily.slice(0, 6), c.fontWeight].join('|'), reps: rp.value, repsBox: [getComputedStyle(rp).height, getComputedStyle(rp).borderTopColor].join('|'),
        keys: keys.map(k => k.textContent).join(), key: [k0.height, k0.borderTopLeftRadius, k0.backgroundColor, k0.boxShadow.slice(0, 40), k0.fontSize, k0.fontFamily.split(',')[0]].join('|'), q: document.querySelector('.cf-rpe .rpe-label').textContent,
        save: [(c => { if (c.backgroundImage === 'none') return c.backgroundColor; const e = document.createElement('i'); e.style.backgroundImage = 'var(--btn)'; document.body.appendChild(e); const v = getComputedStyle(e).backgroundImage; e.remove(); return c.backgroundImage === v ? 'BTN' : c.backgroundImage; })(sc), sc.color, sc.borderTopLeftRadius, sc.minHeight, sc.fontFamily.split(',')[0], sc.fontWeight, sc.textTransform, sc.display].join('|'), saveText: save.textContent,
        when: [wc.height, wc.borderTopColor, wc.borderTopLeftRadius, wc.backgroundColor].join('|'), whenLabel: document.querySelector('.ceil-when label').textContent, whenValue: when.value, ceilCard: !!document.querySelector('#ceil-body .ceil-card'), sec: document.querySelector('#ceil-body .prog-sec').textContent };
    });
    t.check('Log a max, the form: the title is the lift, the eyebrow "Log a max", Save is hidden until there is a number', fm.title === 'Barbell Back Squat' && fm.kick === 'Log a max' && fm.saveHidden && fm.out === '—', JSON.stringify([fm.title, fm.kick, fm.saveHidden, fm.out]));
    t.check('Log a max, the form: kg and reps are the set table\'s boxes (white, 1 px edged --field, 10 px corners, 48 px, Barlow 500 at 16 px, centred)',
      fm.box === `48px|1px|${FIELD}|10px|rgb(255, 255, 255)|16px|center|Barlow|500` && fm.repsBox === `48px|${FIELD}` && !fm.ceilCard, fm.box + ' / ' + fm.repsBox);
    t.check('Log a max, the form: the RPE keys are the day\'s 48 px keys 6 to 10 with "How hard?" (one blue scale, no ring, Barlow Condensed 22 px: UI-P2-1)', fm.keys === '6,7,8,9,10' && /^48px\|10px\|color\(srgb [^|]+\|none\|/.test(fm.key) && /22px\|"Barlow Condensed"/.test(fm.key) && fm.q === 'How hard?', fm.key);
    t.check('Log a max, the form: Save is the one primary button (ink fill, white Barlow Condensed in sentence case since v370, a pill, 44 px or more), the words unchanged, and the date row is the set table\'s box',
      fm.save.startsWith('rgb(23, 23, 28)|rgb(255, 255, 255)|999px|') && parseFloat(fm.save.split('|')[3]) >= 44 && /Barlow Condensed/.test(fm.save) && /\|700\|none\|none$/.test(fm.save) && fm.saveText === 'Save to Personal Records'
        && fm.when === `48px|${FIELD}|10px|rgb(255, 255, 255)` && fm.whenLabel === 'When' && fm.whenValue === ymd(new Date()), JSON.stringify([fm.save, fm.when]));
    await p.fill('#cf-kg', '100'); await p.fill('#cf-rp', '5'); await p.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await settle(p);
    const est = await p.evaluate(() => estimateOneRM(100, 5, 8));
    const lv = await p.evaluate(() => {
      const out = document.getElementById('cf-out'), gr = document.getElementById('cf-grade'), from = document.getElementById('cf-from'), b = out.querySelector('b'), i = out.querySelector('i'), board = document.querySelector('.cf-board');
      const cols = getComputedStyle(board).gridTemplateColumns.split(' ').length;
      return { out: b.textContent, unit: i.textContent, grade: gr.firstChild.textContent.trim(), cap: gr.querySelector('em').textContent, gradeClass: gr.className, outFont: getComputedStyle(b).fontFamily.split(',')[0], outWeight: getComputedStyle(b).fontWeight, outColor: getComputedStyle(b).color,
        gradeFont: getComputedStyle(gr).fontFamily.split(',')[0], from: from.innerText.replace(/\s+/g, ' ').trim(), cols, hair: getComputedStyle(board).borderTopWidth, saveHidden: document.getElementById('cf-save').hidden, saveDisplay: getComputedStyle(document.getElementById('cf-save')).display, pressed: document.querySelector('.cf-rpe .rpe-btn.selected').getAttribute('aria-pressed'),
        sel: getComputedStyle(document.querySelector('.cf-rpe .rpe-btn.selected')).backgroundColor, rpe: document.getElementById('cf-rpe').value };
    });
    t.check('Log a max, the form: the estimate and its grade are a small scoreboard under a hairline (value over caption, the unit lower case "kg" as everywhere now), the words unchanged',
      lv.out === String(est) && lv.unit === 'kg' && /^(Sharp|Good|Rough)$/.test(lv.grade) && lv.cap === 'how much to trust it' && /Barlow Condensed/.test(lv.outFont) && lv.outWeight === '900' && lv.outColor === GREEN && /Barlow Condensed/.test(lv.gradeFont) && lv.cols === 2 && lv.hair === '1px' && /^Your numbers · 2 reps left in you/.test(lv.from), JSON.stringify(lv));
    t.check('Log a max, the form: a number turns Save on, and the chosen RPE key is green and pressed', lv.saveHidden === false && lv.saveDisplay === 'block' && lv.pressed === 'true' && lv.sel === GREEN && lv.rpe === '8', JSON.stringify([lv.saveHidden, lv.pressed, lv.sel, lv.rpe]));
    // Persian digits typed in the boxes (۱۰۰ kg, ۵ reps) give the same estimate as Latin ones; so does «٫» as the decimal mark
    await p.fill('#cf-kg', '۱۰۰'); await p.fill('#cf-rp', '۵'); await settle(p);
    const pd = await p.evaluate(() => ({ out: document.getElementById('cf-out').textContent, hidden: document.getElementById('cf-save').hidden }));
    t.check('Log a max: Persian digits in the kg and reps boxes (۱۰۰, ۵) give the same estimate as Latin ones, and Save turns on', parseFloat(pd.out) === parseFloat(lv.out) && pd.hidden === false, JSON.stringify([pd, lv.out]));
    await p.fill('#cf-kg', '۱۰۰٫۵'); await settle(p);
    const pd2 = await p.evaluate(() => document.getElementById('cf-out').textContent);
    await p.fill('#cf-kg', '100.5'); await settle(p);
    t.check('Log a max: a «٫» decimal in Persian digits reads like a point (۱۰۰٫۵ = 100.5)', pd2 === await p.evaluate(() => document.getElementById('cf-out').textContent), pd2);
    await p.fill('#cf-kg', '100'); await p.fill('#cf-rp', '5'); await settle(p);
    await shot(p, 'form');
    // ← from the form goes back to the picker
    await p.click('#screen-ceiling .nav-back'); await settle(p);
    t.check('the form\'s ← goes back to the picker', (await p.evaluate(() => document.getElementById('ceil-title').textContent)) === 'Log a max');
    await p.locator('#ceil-body .ceil-lift', { hasText: 'Barbell Back Squat' }).click(); await settle(p);
    await p.fill('#cf-kg', '100'); await p.fill('#cf-rp', '5'); await p.click('.cf-rpe .rpe-btn[data-rpe="8"]'); await settle(p);
    await p.click('#cf-save'); await settle(p);
    const after = await read(p, '_1rm'), today = ymd(new Date());
    const added = after.filter(e => !before.some(b => JSON.stringify(b) === JSON.stringify(e)));
    t.check('Save writes ONE entry, {lift, exId, kg: the estimate, w: 100, r: 5, rpe: 8, d: today, t} with no test key, field by field, and touches no other entry',
      added.length === 1 && after.length === before.length + 1 && JSON.stringify(Object.keys(added[0]).sort()) === JSON.stringify(['d', 'exId', 'kg', 'lift', 'r', 'rpe', 't', 'w']) && added[0].exId === 'barbell-back-squat' && added[0].lift === 'Barbell Back Squat' && added[0].kg === est && added[0].w === 100 && added[0].r === 5 && added[0].rpe === 8 && added[0].d === today && Math.abs(added[0].t - Date.now()) < 20000, JSON.stringify(added));
    const nb = await read(p, '_ceil_best');
    t.check('Save beating the best writes the New best marker ({lift, kg, prev, d, t}; the picture index i went with the old moment art, 2026-12-09)', !!nb && JSON.stringify(Object.keys(nb).sort()) === JSON.stringify(['d', 'kg', 'lift', 'prev', 't']) && nb.lift === 'Barbell Back Squat' && nb.kg === est && nb.prev === 104 && nb.d === today, JSON.stringify(nb));
    const lp = await p.evaluate(() => ({ title: document.getElementById('ceil-title').textContent, kick: document.querySelector('#screen-ceiling .ceil-kick').textContent, band: ((document.querySelector('.ceil-pr') || {}).innerText || '').toUpperCase(),
      share: !!document.querySelector('.ceil-pr .ceil-pr-share') }));
    // Since Highlight Reel (2026-10-17) the band ends on Share when its record makes a card (100 × 5 beat the best before it); since 2026-12-08
    // Share is the small send icon (no word), so the band's text ends on BEST and lp.share proves the icon.
    t.check('...and lands on that lift\'s page with the New best band, and its Share it', lp.title === 'Barbell Back Squat' && /^NEW BEST\s+\d+(\.\d)? KG OVER YOUR LAST BEST\s+SHARE IT$/.test((lp.band || '').trim().replace(/\s+/g, ' ')) && (lp.band || '').replace(/\s+/g, ' ').includes(`${Math.round((est - 104) * 10) / 10} KG OVER`) && lp.share, JSON.stringify(lp));
    t.check('no page errors (Log a max)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 6. a lift's page: the cover, the chart in green, the entries, ✕ takes two taps and writes the same tombstone ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: { _1rm: SQUAT, _hab_wt: WEIGHT4 } });
    await p.evaluate("goTo('ceiling')"); await settle(p);
    // One page for a lift (2026-12-11): a lift with sessions opens its exercise page at History, led by its record; the lift's
    // entries are one tap on (Open in Personal Records), the page this section checks.
    await p.click('#ceil-body .tp-md'); await settle(p);
    const hs = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'), st = ov && ov.querySelector('.hs-str');
      return { open: !!ov && ov.classList.contains('visible'), k: st && st.querySelector('.hs-str-k').textContent, big: st && st.querySelector('.hs-big').textContent, rec: !!(ov && ov.querySelector('#hs-rec')) }; });
    t.check('Records → a lift with sessions opens its History, led by "Your strength: estimated max" and the record (104 kg), with Open in Personal Records', hs.open && hs.k === 'Your strength: estimated max' && hs.big === '104 kg' && hs.rec, JSON.stringify(hs));
    await p.click('#hs-rec'); await settle(p);
    const c = await p.evaluate(CARD);
    t.check('Lift page (the tool pages): the medal opened, the lift\'s name is the h1, "3 estimates", the big medal 104 kg, "+12 kg since your baseline", where it came from (Entered by you)',
      !!c && c.on && c.title === 'Barbell Back Squat' && c.sum === '3 estimates' && c.oldCover.length === 0 && c.since === '+12 kg since your baseline' && /^Entered by you on \d+ [A-Z][a-z]{2}$/.test(c.sub || ''), JSON.stringify(c));
    const ch = await p.evaluate(() => {
      const svg = document.querySelector('#ceil-body .tp-w .ceil-chart'), comp = e => getComputedStyle(e), probe = document.createElement('i');
      probe.style.color = 'var(--k-str-t)'; svg.closest('.tp').appendChild(probe); const kt = comp(probe).color; probe.remove();
      const dots = [...svg.querySelectorAll('circle')];
      return { kt, poly: svg.querySelectorAll('polyline').length, area: svg.querySelectorAll('.ceil-area').length, polyStroke: comp(svg.querySelector('polyline')).stroke, polyFill: comp(svg.querySelector('polyline')).fill,
        dots: dots.map(e => comp(e).fill), now: dots.filter(e => e.classList.contains('is-now')).map(e => [comp(e).fill, comp(e).stroke]), axes: svg.querySelectorAll('.ceil-axis').length, all: [...svg.children].map(e => [comp(e).fill, comp(e).stroke]),
        dates: [...document.querySelectorAll('#ceil-body .tp-w .tw-dates span')].map(s => s.textContent) };
    });
    t.check('Lift page chart: in the card\'s window, the line and the fill under it in the strength colour, a dot per estimate, the newest ringed, no axes, the first and last day under it',
      ch.poly === 1 && ch.area === 1 && ch.polyStroke === ch.kt && ch.polyFill === 'none' && ch.dots.length === 3 && ch.dots.slice(0, 2).every(d => d === ch.kt) && ch.now.length === 1 && ch.now[0][0] === 'rgb(255, 255, 255)' && ch.now[0][1] === ch.kt && ch.axes === 0 && ch.dates.length === 2, JSON.stringify(ch));
    t.check('Lift page chart: no clay anywhere on it (clay is "look here")', !ch.all.some(([f, s]) => CLAYS.includes(f) || CLAYS.includes(s)), JSON.stringify(ch.all));
    const rows = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-row')].map(r => ({ s: [...r.querySelectorAll('.ceil-row-set > span')].map(x => x.textContent.replace(/\u00a0/g, ' ')).join(' · '), k: [...r.querySelectorAll('.ceil-row-k > *')].map(e => e.textContent.trim()).join(' · '), kind: (r.querySelector('.ceil-kind') || {}).className || '', kg: r.querySelector('b').textContent, x: r.querySelector('.wt-del').getAttribute('aria-label'),
      h: Math.round(r.getBoundingClientRect().height), xs: [Math.round(r.querySelector('.wt-del').getBoundingClientRect().width), Math.round(r.querySelector('.wt-del').getBoundingClientRect().height)], border: getComputedStyle(r).borderTopWidth, bg: getComputedStyle(r).backgroundColor })));
    const fmt = iso => { const d = new Date(iso + 'T00:00:00'); return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; };
    t.check('Lift page: every entry is a paper row, newest first: the set, then what it is and where it came from (Phase 0): the newest typed in (a benchmark: Entered by you), the automatic one that beat it a Personal record from your sets (Rough estimate), the first the Baseline', rows.length === 3 && rows[0].s === `${fmt(SQUAT[2].d)} · 85 kg × 6 reps · Effort: 7 of 10` && rows[0].k === 'Entered by you' && rows[1].s === `${fmt(SQUAT[1].d)} · 80 kg × 6 reps · Effort: 7 of 10` && rows[1].k === 'Personal record · Estimated from your sets · Rough estimate' && /is-rec/.test(rows[1].kind) && rows[2].k === 'Baseline · Entered by you' && /is-base/.test(rows[2].kind) && rows.map(r => r.kg).join() === '104 kg,98 kg,92 kg'
      && rows.every(r => r.x === 'Delete this entry' && r.h >= 64 && r.bg === 'rgba(0, 0, 0, 0)') && rows[0].border === '0px' && rows[1].border === '1px', JSON.stringify(rows));
    t.check('Lift page: each ✕ is a 44 px target', rows.every(r => r.xs[0] >= 44 && r.xs[1] >= 44), JSON.stringify(rows.map(r => r.xs)));
    t.check('Lift page: no New best band on a lift with no recent best, and the cover has no is-pr class', await p.evaluate(() => !document.querySelector('.ceil-pr') && !document.querySelector('#screen-ceiling .ceil-head.is-pr') && !document.querySelector('.ceil-gain')));
    await shot(p, 'lift');
    // ✕: the first tap arms (the label says what the next does, clay text), the entry is still there; the second tap writes the tombstone
    const raw0 = await read(p, '_1rm');
    await p.click('#ceil-body .ceil-row .wt-del'); await settle(p);
    const armed = await p.evaluate(() => { const b = document.querySelector('#ceil-body .ceil-row .wt-del'); return { text: b.textContent, armed: b.classList.contains('armed'), color: getComputedStyle(b).color, w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height), n: document.querySelectorAll('#ceil-body .ceil-row').length }; });
    t.check('✕, first tap: it arms ("Delete?", clay text, still a 44 px target) and nothing is written', armed.text === 'Delete?' && armed.armed && armed.color === DELETE_ARMED && armed.w >= 44 && armed.h >= 44 && armed.n === 3 && JSON.stringify(await read(p, '_1rm')) === JSON.stringify(raw0), JSON.stringify(armed));
    await shot(p, 'lift-armed');
    await H.until(p, () => { const b = document.querySelector('#ceil-body .ceil-row .wt-del'); return b.textContent === '✕' && !b.classList.contains('armed'); }, 4600);   // the app's own 4 s disarm timer
    t.check('✕: left alone it disarms by itself after 4 s', await p.evaluate(() => { const b = document.querySelector('#ceil-body .ceil-row .wt-del'); return b.textContent === '✕' && !b.classList.contains('armed'); }));
    await p.click('#ceil-body .ceil-row .wt-del'); await p.click('#ceil-body .ceil-row .wt-del'); await settle(p);
    const raw1 = await read(p, '_1rm'), gone = SQUAT[2];
    const tomb = raw1.filter(e => e.del);
    t.check('✕, second tap: writes a tombstone {lift, d, del: true, t} for that day and keeps every other entry as it was',
      tomb.length === 1 && JSON.stringify(Object.keys(tomb[0]).sort()) === JSON.stringify(['d', 'del', 'lift', 't']) && tomb[0].lift === gone.lift && tomb[0].d === gone.d && tomb[0].del === true && typeof tomb[0].t === 'number'
        && raw1.length === raw0.length && raw1.filter(e => !e.del).every(e => raw0.some(o => JSON.stringify(o) === JSON.stringify(e))) && !raw1.some(e => e.lift === gone.lift && e.d === gone.d && !e.del), JSON.stringify(raw1));
    const c2 = await p.evaluate(CARD);
    t.check('...and the page redraws with two estimates (+6 kg since your baseline), the lift still open', !!c2 && c2.sum === '2 estimates' && c2.since === '+6 kg since your baseline' && c2.title === 'Barbell Back Squat', JSON.stringify(c2));
    await ctx.close();
  }
  // the New best band: only on the lift that earned it, only for a week, as the cover's green foot
  for (const [label, best, want] of [
    ['a fresh best', { lift: 'Barbell Back Squat', kg: 104, prev: 98, d: day(2), t: Date.now() - 2 * DAY, i: 0 }, true],
    ['a best older than a week', { lift: 'Barbell Back Squat', kg: 104, prev: 98, d: day(9), t: Date.now() - 8 * DAY, i: 0 }, false],
    ['a best on another lift', { lift: 'Dumbbell Bulgarian Split Squat', kg: 40, prev: 30, d: day(2), t: Date.now() - 2 * DAY, i: 0 }, false],
  ]) {
    const { ctx, p } = await H.openProgram(browser, { seed: { _1rm: LIFTS, _hab_wt: WEIGHT4, _ceil_best: best } });
    await p.evaluate("renderCeilingLift('Barbell Back Squat')"); await settle(p);
    const b = await p.evaluate(() => {
      const band = document.querySelector('#ceil-body .ceil-pr'); if (!band) return null;
      const k = band.querySelector('.ceil-pr-k'), tx = band.querySelector('.ceil-pr-t'), kc = getComputedStyle(k), sh = band.querySelector('.ceil-pr-share');
      return { eyebrow: k.textContent, eyeBg: kc.backgroundColor, eyeFont: kc.fontFamily.slice(0, 10), text: tx.textContent, textFont: getComputedStyle(tx).fontFamily.split(',')[0], textWeight: getComputedStyle(tx).fontWeight,
        bg: getComputedStyle(band).backgroundColor, color: getComputedStyle(tx).color, inWin: !!band.closest('.tp .tp-w'), share: sh && [sh.textContent, getComputedStyle(sh).backgroundColor, Math.round(sh.getBoundingClientRect().height)] };
    });
    if (want) {
      t.check(`New best band (${label}, the tool pages): in the card's window under the line, "New best" an orange pill, "6 kg over your last best" in Barlow 800, white`,
        !!b && b.inWin && b.eyebrow === 'New best' && b.eyeBg === 'rgb(255, 165, 82)' && /Barlow/.test(b.eyeFont) && b.text === '6 kg over your last best' && !/Condensed/.test(b.textFont) && b.textWeight === '800'
          && b.bg === 'rgb(255, 255, 255)' && b.color === 'rgb(23, 23, 28)', JSON.stringify(b));
      await shot(p, 'lift-newbest');
    } else t.check(`New best band (${label}): none`, b === null, JSON.stringify(b));
    await ctx.close();
  }

  // ── 7. Body weight: the cover, today's box and Weigh in, the chips, the chart, the readings ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_wt: WEIGHT5 } });
    await p.evaluate("goTo('weight')"); await settle(p);
    const c = await p.evaluate(CARD);
    t.check('Body weight (the tool pages): the card on Results opened, its h1 "Body weight" with "5 readings", the recovery kind; the old cover is not shown, one h1 is',
      !!c && c.on && c.title === 'Body weight' && c.sum === '5 readings' && c.kind === 'hk-rec' && c.oldCover.length === 0 && c.visH1 === 1, JSON.stringify(c));
    // the model, from the fixture: three readings in the 7 days (79.9 kg), 3 months first, the change between the last two averages of two or more (one active period)
    const E = wtExpect(WEIGHT5), top = await p.evaluate(() => ({ a7: (document.querySelector('#wt-body .wt-a7 b') || {}).textContent, n: (document.querySelector('#wt-body .wt-a7 > small:last-child') || {}).textContent,
      chg: (document.querySelector('#wt-body .wt-chg') || {}).textContent, range: _wtRange, ceil: document.querySelectorAll('#wt-body .ceil-chart').length, lastWeighed: /Last weighed/.test(document.getElementById('wt-body').innerText) }));
    t.check('Body weight: the window is the last weight (79.6 kg) with its date (current, so no "Last weighed"), the 7-day average of the three readings in 7 days, 3 months first, and no trend sentence on the card',
      c.num === '79.6kg' && /^\d+ [A-Z][a-z]{2}$/.test(c.sub || '') && !top.lastWeighed && c.trend === null && top.range === 90 && E.a7 === '79.9' && top.a7 === E.a7 + 'kg' && top.n === '3 weigh-ins' && top.ceil === 0, JSON.stringify([c, top, E]));
    t.check('Body weight: the change compares two 7-day averages that each hold two readings, in one active period (the 81.4 and 80.6 readings are 15 days apart: another period), in neutral words',
      !!E.chg && top.chg === E.chg && !/(Average|down|up)\b.*\bin 3 months/.test(top.chg), JSON.stringify([top.chg, E.chg]));
    const hero = await p.evaluate(() => ['.ceil-hero', '.ceil-hero-v', '.wt-entry-card'].filter(s => document.querySelector('#screen-weight ' + s)));
    t.check('Body weight: the green hero card is gone', hero.length === 0, hero.join());
    const wt = await p.evaluate(() => {
      const e = document.querySelector('#wt-body .wt-entry'), i = document.getElementById('wt-input'), ic = getComputedStyle(i), b = document.querySelector('#wt-body .wt-save'), bc = getComputedStyle(b), ec = getComputedStyle(e);
      const sibs = [...document.querySelectorAll('#wt-body > *')].map(x => x.className.split(' ')[0]);
      return { card: [ec.backgroundColor, ec.borderTopWidth, ec.boxShadow].join('|'), label: e.querySelector('.wt-entry-l').textContent, input: [ic.height, ic.borderTopWidth, ic.borderTopColor, ic.borderTopLeftRadius, ic.backgroundColor, ic.fontSize, ic.textAlign, ic.fontFamily.slice(0, 6), ic.fontWeight].join('|'),
        ph: i.placeholder, btn: [(c => { if (c.backgroundImage === 'none') return c.backgroundColor; const e = document.createElement('i'); e.style.backgroundImage = 'var(--btn)'; document.body.appendChild(e); const v = getComputedStyle(e).backgroundImage; e.remove(); return c.backgroundImage === v ? 'BTN' : c.backgroundImage; })(bc), bc.color, bc.borderTopLeftRadius, bc.fontFamily.split(',')[0], bc.fontWeight, bc.textTransform].join('|'), btnH: Math.round(b.getBoundingClientRect().height), btnText: b.textContent, sibs };
    });
    t.check('Body weight (stage 4): today\'s weight sits in one white card with the box and Weigh in', wt.card.startsWith('rgb(255, 255, 255)|0px|') && wt.label === "Today's weight", wt.card);
    t.check('Body weight: the box is the set table\'s (white, edged --field, 10 px corners, 48 px, Barlow 500 at 16 px, centred) and Weigh in is the one black pill, 48 px',
      wt.input === `48px|1px|${FIELD}|10px|rgb(255, 255, 255)|16px|center|Barlow|500` && wt.ph === 'kg' && /^rgb\(23, 23, 28\)\|rgb\(255, 255, 255\)\|999px\|/.test(wt.btn) && wt.btnH >= 44 && wt.btnText === 'Weigh in', JSON.stringify(wt));
    t.check('Body weight: the order is the card (the range and the chart inside it), today\'s weight, "Every reading", the readings, the note, Delete all', wt.sibs.join(' ') === 'tw wt-entry prog-sec ceil-rows ceil-note wt-clear'
      && await p.evaluate(() => !!document.querySelector('#wt-body .tp-w .wt-chips') && !!document.querySelector('#wt-body .tp-w .wt-ch')), wt.sibs.join(' '));
    const chart = await p.evaluate(() => { const ch = document.querySelector('#wt-body .wt-ch'), comp = e => getComputedStyle(e), tok = v => { const probe = document.createElement('i'); probe.style.color = v; ch.appendChild(probe); const c = comp(probe).color; probe.remove(); return c; };
      const pts = [...ch.querySelectorAll('.wt-pt')], av = [...ch.querySelectorAll('path.wt-av')], ar = [...ch.querySelectorAll('path.wt-ar')];
      return { f: tok('var(--k-rec-f)'), tint: tok('var(--k-rec-tint)'), dots: pts.filter(e => !e.classList.contains('is-now')).map(e => comp(e).backgroundColor), now: pts.filter(e => e.classList.contains('is-now')).length,
        line: av.map(e => comp(e).stroke), area: ar.map(e => comp(e).fill), old: document.querySelectorAll('#wt-body svg circle, #wt-body svg polyline, #wt-body .ceil-chart').length, yl: ch.querySelectorAll('.wt-yl span').length, xl: ch.querySelectorAll('.wt-xl span').length,
        clay: [...ch.querySelectorAll('*')].some(e => ['rgb(255, 165, 82)', 'rgb(255, 184, 112)'].includes(comp(e).backgroundColor) || ['rgb(255, 165, 82)', 'rgb(255, 184, 112)'].includes(comp(e).stroke)),
        cap: (document.querySelector('#wt-body .tp-cap') || {}).textContent }; });
    t.check('Body weight chart: in the card\'s window, a dot per reading in the recovery colour (5, the newest ringed), the 7-day average as one line and its fill in the recovery colour (only where the average holds two readings), weight and date labels, no old svg circles, no clay, and its caption',
      chart.dots.length === 4 && chart.dots.every(d => d === chart.f) && chart.now === 1 && chart.line.length === 1 && chart.line[0] === chart.f && chart.area.length === 1 && chart.area[0] === chart.tint && chart.old === 0 && chart.yl === 3 && chart.xl === 3 && !chart.clay
        && chart.cap === 'Each dot is a weigh-in. The line is your 7-day average, where it holds at least 2.', JSON.stringify(chart));
    const rows = await p.evaluate(() => [...document.querySelectorAll('#wt-body .wt-row')].map(r => [r.querySelector('.wt-row-d').textContent, r.querySelector('b').textContent, Math.round(r.getBoundingClientRect().height), getComputedStyle(r).borderTopWidth, r.querySelector('.wt-del').getAttribute('aria-label')]));
    t.check('Body weight: "Every reading" is a green section title and the readings are paper rows, newest first, each with a ✕', (await p.evaluate(() => document.querySelector('#wt-body .prog-sec > span').textContent)) === 'Every reading' && rows.length === 5 && rows.map(r => r[1]).join() === '79.6 kg,80 kg,80.2 kg,80.6 kg,81.4 kg' && rows.every(r => r[2] >= 64 && r[4] === 'Delete this reading') && rows[0][3] === '0px' && rows[1][3] === '1px', JSON.stringify(rows));
    const del = await p.evaluate(() => { const d = document.querySelector('#wt-body .wt-clear'), c = getComputedStyle(d); return { text: d.textContent, color: c.color, bg: c.backgroundColor, border: c.borderTopWidth, h: Math.round(d.getBoundingClientRect().height), last: document.querySelector('#wt-body').lastElementChild === d, onclick: d.getAttribute('onclick') }; });
    t.check('Body weight: "Delete all my weight history" is quiet grey text at the end (no box, no dashes; clay retired 2026-12-09)', del.text === 'Delete all my weight history' && del.color === 'rgb(95, 99, 110)' && del.bg === 'rgba(0, 0, 0, 0)' && del.border === '0px' && del.h >= 44 && del.last && del.onclick === 'confirmClearWeight(this)', JSON.stringify(del));
    await shot(p, 'weight-data');

    // the range chips: ONE pill style, their own class, the selected one green filled
    const chips = () => p.evaluate(() => [...document.querySelectorAll('#wt-body .wt-chips button')].map(b => { const c = getComputedStyle(b), r = b.getBoundingClientRect(); return { text: b.textContent, cls: b.className, pressed: b.getAttribute('aria-pressed'), bg: c.backgroundColor, color: c.color, radius: c.borderTopLeftRadius, pad: c.padding, h: Math.round(r.height), w: Math.round(r.width) }; }));
    let ch = await chips();
    t.check('Range chips: 7 days · 1 month · 3 months as one white pill in the window, the selected one (3 months, the tool pages) black with white text, the others clear; their own class, none called chip',
      ch.map(c => c.text).join() === '7 days,1 month,3 months' && ch.map(c => c.pressed).join() === 'false,false,true' && ch[2].bg === GREEN && ch[2].color === 'rgb(255, 255, 255)' && ch[0].bg === 'rgba(0, 0, 0, 0)' && ch[1].bg === 'rgba(0, 0, 0, 0)' && ch.every(c => c.radius === '999px' && c.h >= 44 && /(^| )wt-chip( |$)/.test(c.cls) && !/(^| )chip( |$)/.test(c.cls)), JSON.stringify(ch));
    t.check('Range chips: three equal pills', Math.max(...ch.map(c => c.w)) - Math.min(...ch.map(c => c.w)) <= 1, JSON.stringify(ch.map(c => c.w)));
    // D6: another global .chip rule must not touch them (the app has two, and the second used to restyle these by accident)
    const before = ch.map(c => [c.pad, c.radius, c.bg, c.h].join('|'));
    await p.addStyleTag({ content: '.chip, body[data-dark] .chip, .chip-on, .chip.yellow { padding: 31px 7px !important; border-radius: 0 !important; background: rgb(255, 0, 0) !important; }' });
    const hostile = (await chips()).map(c => [c.pad, c.radius, c.bg, c.h].join('|'));
    t.check('Range chips (D6): a .chip rule anywhere changes none of their padding, corners, fill or height', JSON.stringify(hostile) === JSON.stringify(before), JSON.stringify([before, hostile]));
    await p.click('.wt-chips button:has-text("7 days")'); await settle(p);
    ch = await chips();
    const c7 = await p.evaluate(CARD);
    const dots = () => p.evaluate(() => document.querySelectorAll('#wt-body .wt-ch .wt-pt').length);
    t.check('Range chips: 7 days switches the selection (aria-pressed and the black fill), the range becomes 7 and the chart draws the three readings of those days, the change unchanged (an average never depends on the range)',
      ch.map(c => c.pressed).join() === 'true,false,false' && ch[0].bg === GREEN && ch[1].bg === 'rgba(0, 0, 0, 0)' && (await p.evaluate(() => _wtRange)) === 7 && (await dots()) === 3
        && (await p.evaluate(() => (document.querySelector('#wt-body .wt-chg') || {}).textContent)) === E.chg, JSON.stringify([ch.map(c => c.pressed), await dots()]));
    await p.click('.wt-chips button:has-text("3 months")'); await settle(p);
    ch = await chips();
    t.check('Range chips: 3 months takes every reading (five dots, the same change as before)', ch.map(c => c.pressed).join() === 'false,false,true' && (await dots()) === 5 && (await p.evaluate(() => document.querySelector('#wt-body .wt-chg').textContent)) === E.chg && (await p.evaluate(CARD)).sum === '5 readings', JSON.stringify([ch.map(c => c.pressed), await dots()]));
    await p.click('.wt-chips button:has-text("1 month")'); await settle(p);

    // Weigh in: the same write as before, one reading a day, and Progress's row follows
    const w0 = await read(p, '_hab_wt'), today = ymd(new Date());
    await p.click('.wt-save'); await settle(p);
    t.check('Weigh in with an empty box writes nothing and puts the cursor in the box', JSON.stringify(await read(p, '_hab_wt')) === JSON.stringify(w0) && (await p.evaluate(() => document.activeElement.id)) === 'wt-input');
    await p.fill('#wt-input', '78.5'); await p.click('.wt-save'); await settle(p);
    const w1 = await read(p, '_hab_wt');
    t.check('Weigh in writes <id>_hab_wt[today] = {kg: 78.5, t} and leaves every other day exactly as it was',
      JSON.stringify(Object.keys(w1[today]).sort()) === JSON.stringify(['kg', 't']) && w1[today].kg === 78.5 && typeof w1[today].t === 'number' && Math.abs(w1[today].t - Date.now()) < 20000 && Object.keys(w0).every(k => JSON.stringify(w0[k]) === JSON.stringify(w1[k])) && Object.keys(w1).length === Object.keys(w0).length + 1, JSON.stringify(w1[today]));
    t.check('...the screen shows it first, and the card\'s last weight is 78.5 kg', (await p.evaluate(CARD)).num === '78.5kg' && (await pageText(p, '#wt-body .wt-row')).startsWith((await p.evaluate(() => fmtCeilDate(ceilingToday())))));
    t.check('...and the box turns into "78.5 kg · Logged today" with Edit', await p.evaluate(() => { const e = document.querySelector('#wt-body .wt-entry.is-done'); return !!e && /78\.5 kg/.test(e.textContent) && /Logged today/.test(e.textContent) && !!e.querySelector('.wt-edit') && !document.getElementById('wt-input'); }));
    await p.click('.wt-edit'); await p.fill('#wt-input', '78.9'); await p.click('.wt-save'); await settle(p);
    const w2 = await read(p, '_hab_wt');
    t.check('One reading a day: weighing in again the same day replaces it (78.9), it does not add a second', w2[today].kg === 78.9 && Object.keys(w2).length === Object.keys(w1).length && (await p.evaluate(() => document.querySelectorAll('#wt-body .wt-row').length)) === 6, JSON.stringify(w2[today]));
    await p.evaluate("goTo('plan')"); await settle(p);
    t.check('Progress\'s Body weight row shows the new weight', await p.evaluate(() => /78\.9\s*kg/.test(document.querySelector('#weight-row-wrap').innerText)));
    await p.evaluate("goTo('weight')"); await settle(p);

    // ✕: two taps, a tombstone
    await p.click('#wt-body .wt-row .wt-del'); await settle(p);
    const wa = await p.evaluate(() => { const b = document.querySelector('#wt-body .wt-row .wt-del'); return { text: b.textContent, armed: b.classList.contains('armed'), color: getComputedStyle(b).color }; });
    t.check('A reading\'s ✕, first tap: it arms ("Delete?" in clay text) and nothing is written', wa.text === 'Delete?' && wa.armed && wa.color === DELETE_ARMED && JSON.stringify(await read(p, '_hab_wt')) === JSON.stringify(w2), JSON.stringify(wa));
    await p.click('#wt-body .wt-row .wt-del'); await settle(p);
    const w3 = await read(p, '_hab_wt');
    t.check('...the second tap writes a tombstone {kg: null, t} for that day (never a removed key) and the other days stay', w3[today] && w3[today].kg === null && typeof w3[today].t === 'number' && w3[today].t >= w2[today].t && Object.keys(w3).length === Object.keys(w2).length && Object.keys(w0).every(k => JSON.stringify(w0[k]) === JSON.stringify(w3[k])), JSON.stringify(w3[today]));

    // Delete all: two taps
    await p.click('#wt-body .wt-clear'); await settle(p);
    const da = await p.evaluate(() => ({ text: document.querySelector('#wt-body .wt-clear').textContent, rows: document.querySelectorAll('#wt-body .wt-row').length }));
    t.check('Delete all, first tap: it asks again ("Tap again to delete every reading") and nothing is deleted', da.text === 'Tap again to delete every reading' && da.rows === 5 && JSON.stringify(await read(p, '_hab_wt')) === JSON.stringify(w3), JSON.stringify(da));
    await p.click('#wt-body .wt-clear'); await settle(p);
    const w4 = await read(p, '_hab_wt');
    t.check('Delete all, second tap: every day is tombstoned ({kg: null, t}), no key is removed, and the screen is the empty one', Object.keys(w4).length === Object.keys(w3).length && Object.values(w4).every(v => v.kg === null && typeof v.t === 'number')
      && (await p.evaluate(() => document.querySelectorAll('#wt-body .wt-row').length)) === 0 && /Nothing logged yet\./.test(await pageText(p, '#wt-body')) && (await p.evaluate(COVER)).boardHidden, JSON.stringify(Object.values(w4).slice(0, 2)));
    t.check('no page errors (Body weight)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  {
    // Delete all disarms by itself
    const { ctx, p } = await H.openProgram(browser, { seed: { _hab_wt: WEIGHT4 } });
    await p.evaluate("goTo('weight')"); await settle(p);
    await p.click('#wt-body .wt-clear'); await H.until(p, () => document.querySelector('#wt-body .wt-clear').textContent === 'Delete all my weight history', 4600);   // the app's own 4 s disarm timer
    t.check('Delete all: left alone it goes back to its own words after 4 s', (await p.evaluate(() => document.querySelector('#wt-body .wt-clear').textContent)) === 'Delete all my weight history' && Object.values(await read(p, '_hab_wt')).every(v => v.kg > 0));
    await ctx.close();
  }
  {
    // Body weight empty: the cover has no scoreboard, the sentence, the box and Weigh in, then "Nothing logged yet."
    const { ctx, p } = await H.openProgram(browser, { seed: {} });
    await p.evaluate("goTo('weight')"); await settle(p);
    const e = await p.evaluate(() => ({ cover: [document.querySelector('#screen-weight .ceil-board').hidden, document.querySelector('#screen-weight .ceil-line').hidden], order: [...document.querySelectorAll('#wt-body > *')].map(x => x.className.split(' ')[0]),
      intro: document.querySelector('#wt-body .ceil-note').textContent.replace(/\s+/g, ' ').trim(), nothing: document.querySelector('#wt-body .tw-empty strong').textContent, input: !!document.getElementById('wt-input'), save: document.querySelector('.wt-save').textContent,
      note: document.querySelector('#wt-body .tw-empty > span').textContent.replace(/\s+/g, ' ').trim(), chips: document.querySelectorAll('#wt-body .wt-chip').length, title: (document.querySelector('#wt-body h1.tp-t') || {}).textContent }));
    t.check('Body weight empty: the card with "Nothing logged yet." and its line in the window, then the box and Weigh in, then the sentence; no scoreboard, no chips',
      e.cover[0] && e.cover[1] && e.title === 'Body weight' && e.order.join(' ') === 'tw wt-entry ceil-note' && /^Your weight over time\. Weigh yourself at the same time of day, ideally first thing, and the line means something\.$/.test(e.intro) && e.nothing === 'Nothing logged yet.' && e.input && e.save === 'Weigh in'
        && /^One reading is just a number\. A few over a few weeks is the trend, and the trend is the part worth having\.$/.test(e.note) && e.chips === 0, JSON.stringify(e));
    await shot(p, 'weight-empty');
    // the first weigh-in from the empty screen
    await p.fill('#wt-input', '82.3'); await p.click('.wt-save'); await settle(p);
    const w = await read(p, '_hab_wt');
    t.check('The first weigh-in from the empty screen writes {kg: 82.3, t} for today and shows the card with a single reading (no average, no change: "Only 1 weigh-in in the last 3 months.")', JSON.stringify(Object.keys(w)) === JSON.stringify([ymd(new Date())]) && w[ymd(new Date())].kg === 82.3 && (await p.evaluate(CARD)).num === '82.3kg' && (await p.evaluate(CARD)).sum === '1 reading' && (await p.evaluate(() => (document.querySelector('#wt-body .wt-few') || {}).textContent)) === 'Only 1 weigh-in in the last 3 months.', JSON.stringify(await p.evaluate(CARD)));
    await ctx.close();
  }

  // ── 8. ← and Back, one step at a time (home-progress.js checks the landing on Progress; this checks the steps inside) ──
  {
    const { ctx, p } = await H.openProgram(browser, { seed: NUM });
    await p.evaluate("goTo('plan')"); await settle(p);
    await p.click('#ceiling-row-wrap .tw'); await settle(p);
    await p.click('#ceil-body .tp-md'); await settle(p);
    t.check('Records → a lift: its History opens over the list', await p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible') && (document.querySelector('.screen.active') || {}).id === 'screen-ceiling'));
    await p.click('#hs-rec'); await settle(p);
    t.check('...and Open in Personal Records: the lift\'s page', (await p.evaluate(() => document.getElementById('ceil-title').textContent)) === 'Barbell Back Squat');
    await p.click('#screen-ceiling .nav-back'); await settle(p);
    t.check('← from a lift goes to the list (and the list\'s card is back, with its wall)', (await p.evaluate(CARD)).title === 'Personal records' && (await p.evaluate(CARD)).wall.length === 2 && (await active(p)) === 'screen-ceiling');
    await p.click('#screen-ceiling .nav-back'); await settle(p);
    t.check('← from the list goes to Progress', (await active(p)) === 'screen-plan');
    await p.evaluate("goTo('ceiling')"); await settle(p);
    await p.evaluate("renderCeilingLift(ceilingLifts()[0].lift)"); await settle(p);
    await p.goBack(); await H.until(p, () => document.getElementById('ceil-title').textContent === 'Personal records', 2000); await settle(p);
    t.check('the phone\'s Back from a lift goes to the list, one step', (await active(p)) === 'screen-ceiling' && (await p.evaluate(() => document.getElementById('ceil-title').textContent)) === 'Personal records');
    t.check('no page errors (Records navigation)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 9. every state at 320, 375 and 390, light and dark: no sideways scroll, every control 44 px or more, the initials button over no text ──
  const STATES = [
    ['Records, lifts', NUM, null, "goTo('ceiling')"],
    ['Records, How this works open', NUM, null, "goTo('ceiling'); document.querySelector('.ceil-help').open = true"],
    ['Records, no body weight', { _1rm: LIFTS }, null, "goTo('ceiling')"],
    ['Records, empty', {}, null, "goTo('ceiling')"],
    ['Records, retest', { _1rm: [Object.assign({}, SQUAT[0], { d: day(40), t: Date.now() - 40 * DAY })], _hab_wt: WEIGHT4 }, retestProg, "goTo('ceiling')"],
    ['a lift', NUM, null, "renderCeilingLift('Barbell Back Squat')"],
    ['a lift, New best', Object.assign({ _ceil_best: { lift: 'Barbell Back Squat', kg: 104, prev: 98, d: day(2), t: Date.now() - 2 * DAY, i: 0 } }, NUM), null, "renderCeilingLift('Barbell Back Squat')"],
    ['a lift, ✕ armed', NUM, null, "renderCeilingLift('Barbell Back Squat'); document.querySelector('.ceil-row .wt-del').click()"],
    ['Log a max, the picker', NUM, null, 'openCeilingAdd()'],
    ['Log a max, the form', NUM, null, `openCeilingForm(ceilingCandidates().findIndex(c => c.name === 'Barbell Back Squat')); document.getElementById('cf-kg').value = '100'; document.getElementById('cf-rp').value = '5'; document.querySelector('.cf-rpe .rpe-btn[data-rpe="8"]').click()`],
    ['Log a max, the form, empty', NUM, null, `openCeilingForm(ceilingCandidates().findIndex(c => c.name === 'Barbell Back Squat'))`],
    ['Body weight, with readings', { _hab_wt: WEIGHT5 }, null, "goTo('weight')"],
    ['Body weight, a reading ✕ armed', { _hab_wt: WEIGHT5 }, null, "goTo('weight'); document.querySelector('.wt-row .wt-del').click()"],
    ['Body weight, empty', {}, null, "goTo('weight')"],
  ];
  for (const [w, h, dark] of [[320, 568, false], [375, 667, false], [390, 844, false], [320, 568, true], [375, 667, true], [390, 844, true]]) {
    const bad = { sideways: [], small: [], overlap: [], errs: [] };
    for (const [name, seed, prog, go] of STATES) {
      const { ctx, p } = await H.openProgram(browser, { w, h, dark, seed, prog: prog ? prog() : undefined });
      await p.evaluate(go); await settle(p);
      if ((await sideways(p)) > 0) bad.sideways.push(name);
      const small = await p.evaluate(SMALL_CONTROLS); if (small.length) bad.small.push(name + ' ' + JSON.stringify(small));
      const ov = await p.evaluate(OVERLAP); if (ov.hidden || ov.hits.length) bad.overlap.push(name + ' ' + JSON.stringify(ov));
      if (p.errs.length) bad.errs.push(name + ' ' + p.errs.join(' | '));
      await ctx.close();
    }
    const tag = `${w} px${dark ? ' dark' : ''}`;
    t.check(`${tag}: no sideways scroll on any Records or Body weight state`, bad.sideways.length === 0, bad.sideways.join(' | '));
    t.check(`${tag}: every control is 44 px or more in both directions`, bad.small.length === 0, bad.small.join(' | '));
    t.check(`${tag}: the initials button overlaps no text`, bad.overlap.length === 0, bad.overlap.join(' | '));
    t.check(`${tag}: no page errors`, bad.errs.length === 0, bad.errs.join(' | '));
  }

  // ── 10. dark mode wears the same tokens: green text and the cover read in dark ──
  {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, dark: true, seed: Object.assign({ _ceil_best: { lift: 'Barbell Back Squat', kg: 104, prev: 98, d: day(2), t: Date.now() - 2 * DAY, i: 0 } }, NUM) });
    await p.evaluate("renderCeilingLift('Barbell Back Squat')"); await settle(p);
    const d = await p.evaluate(() => { const svg = document.querySelector('#ceil-body .ceil-chart'), cs = e => getComputedStyle(e), probe = document.createElement('i');
      probe.style.color = 'var(--k-str-t)'; svg.closest('.tp').appendChild(probe); const kt = cs(probe).color; probe.remove();
      return { kt, dots: [...svg.querySelectorAll('circle:not(.is-now)')].map(e => cs(e).fill), sec: cs(document.querySelector('#ceil-body .prog-sec')).color, bg: cs(document.body).backgroundColor }; });
    t.check('dark: the chart dots keep the strength text colour (its dark shade), the section title is the dark grey, on the dark paper', d.dots.length === 2 && d.dots.every(x => x === d.kt) && d.kt !== 'rgb(75, 75, 235)' && d.sec === 'rgb(169, 173, 184)' && d.bg === 'rgb(15, 16, 21)', JSON.stringify(d));
    await p.evaluate("goTo('weight')"); await settle(p);
    const chips = await p.evaluate(() => [...document.querySelectorAll('#wt-body .wt-chip')].map(b => [b.getAttribute('aria-pressed'), getComputedStyle(b).backgroundColor]));
    t.check('dark: the selected range chip (3 months) is the dark mode\'s main action (light on dark), the others clear on the dark row', chips[2][0] === 'true' && chips[2][1] === 'rgb(241, 242, 245)' && chips[0][1] === 'rgba(0, 0, 0, 0)', JSON.stringify(chips));
    await ctx.close();
  }

  // ── 11. the CSS: one block before CENTRE COURT, headed as the brief says, declaring no colour or any other custom property, only --fs sizes ──
  {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'program.html'), 'utf8').replace(/\r\n/g, '\n');
    const head = '/* ══ RECORDS AND BODY WEIGHT IN THE CENTRE COURT LOOK (2026-10-13) ';
    const i = src.indexOf(head), k = src.indexOf('/* ══ THE COACH TAB, REDESIGN STAGE 5');   // the Coach block's header since redesign stage 5 (was COACH IN THE CENTRE COURT LOOK)
    const j = src.indexOf('/* ══ ', i + head.length);   // the next block's header (SHEETS AND NOTICES, then CENTRE COURT)
    const block = i > 0 ? src.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, '') : '';
    t.check('CSS: ONE block headed "RECORDS AND BODY WEIGHT IN THE CENTRE COURT LOOK (2026-10-13)", after the COACH block and immediately before the next block (SHEETS AND NOTICES, then CENTRE COURT)', i > 0 && k > 0 && k < i && j > i && src.split(head).length === 2 && /^\s*$/.test(src.slice(j - 3, j)), [k, i, j].join());
    const decl = block.match(/(^|[;{\s])--[a-z0-9-]+\s*:/g) || [];
    t.check('CSS: the block declares no custom property (no colour token of its own), and no hex colour but white', decl.length === 0 && !(block.match(/#[0-9a-fA-F]{3,8}\b/g) || []).some(h => !/^#fff$/i.test(h)), JSON.stringify(decl.concat(block.match(/#[0-9a-fA-F]{3,8}\b/g) || []).slice(0, 8)));
    t.check('CSS: the old rules are gone (no .ceil-hero, .ceil-card, .ceil-add, .chip-on, .is-pr in the sheet or the script)', !/\.ceil-hero|\.ceil-card|\.ceil-add\b|\.chip-on|\bis-pr\b|ceil-gain/.test(src), (src.match(/\.ceil-hero|\.ceil-card|\.ceil-add\b|\.chip-on|\bis-pr\b|ceil-gain/g) || []).join());
  }

  // ── 12. Records Phase 0 (Amir and Codex, 2026-12-13; docs/progress-records-brief.md): lifts tracked, baselines, personal records, estimated and
  // tested maxes, each one meaning, and the count the phone says without the career equal to the server's (recordEvents(), RECORD_CASES in
  // scripts/check_twins.js, scripts/career/rehearse.mjs section 12). Made-up numbers only.
  {
    const P = [
      { lift: 'Barbell Back Squat', kg: 100, w: '85', r: '5', rpe: 8, d: day(30), t: 0, auto: true },                     // the baseline
      { lift: 'Barbell Back Squat', kg: 105, w: '90', r: '5', rpe: 8, d: day(20), t: 0, auto: true },                     // a personal record
      { lift: 'Barbell Back Squat', kg: 110, w: '100', r: '3', rpe: 9, d: day(15), t: Date.now() - 15 * DAY, test: true }, // a tested max: a benchmark
      { lift: 'Barbell Back Squat', kg: 112.5, w: '95', r: '5', rpe: 8, d: day(3), t: 0, auto: true },                    // a personal record, New
      { lift: 'Dumbbell Bulgarian Split Squat', kg: 40, w: '30', r: '6', rpe: 8, d: day(10), t: 0, auto: true },          // a baseline only
      { lift: 'Dumbbell Bulgarian Split Squat', d: day(8), del: true, t: Date.now() - 7 * DAY },                          // ...its next one deleted (the merge keeps the marker only)
      { lift: 'Barbell Bench Press', kg: 90, w: '75', r: '6', rpe: 8, d: day(25), t: 0, auto: true },                     // kg: a baseline
      { lift: 'Barbell Bench Press', kg: 200, w: '170', r: '5', rpe: 8, u: 'lb', d: day(12), t: 0, auto: true },          // lb: its own baseline
      { lift: 'Barbell Bench Press', kg: 210, w: '180', r: '5', rpe: 8, u: 'lb', d: day(5), t: 0, auto: true },           // lb: a personal record
    ];
    const { ctx, p } = await H.openProgram(browser, { seed: { _1rm: P } });
    const n = await p.evaluate(() => ({ rec: recordCount(), events: recordEvents(loadCeilingRaw()).map(e => e.lift + '|' + e.d + (e.u ? '|' + e.u : '')), lifts: ceilingLifts().length,
      old: ceilingLifts().reduce((s, l) => s + l.entries.length, 0), shown: prCountNow(), sb: (scoreCells().find(c => c.key === 'personal_bests') || {}).value }));
    t.check('Phase 0: the count without the career is the server\'s rule: 3 personal records (squat 105 and 112.5, bench 210 lb), never a baseline, a tested max or a deleted one (it said ' + n.old + ' before)',
      n.rec === 3 && n.events.join() === [`Barbell Back Squat|${day(20)}`, `Barbell Bench Press|${day(5)}|lb`, `Barbell Back Squat|${day(3)}`].join() && n.shown === 3 && n.sb === 3 && n.old === 7, JSON.stringify(n));
    await p.evaluate("goTo('ceiling')"); await settle(p);
    const c = await p.evaluate(CARD);
    const cnt = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .tp-cnt')].map(e => [...e.children].map(x => x.textContent.trim()).join(' ')));
    const caps = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .tp-cap')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    t.check('Phase 0, the page: "3 lifts tracked" at the head, two counts side by side (3 lifts tracked, 3 personal records)', c.sum === '3 lifts tracked' && cnt.join('|') === '3 lifts tracked|3 personal records', JSON.stringify({ sum: c.sum, cnt }));
    const w = c.wall.map(m => [m.name, m.n, m.u, m.g, m.isNew]);
    t.check('Phase 0, the wall: the squat +12.5 kg and New (a record 3 days ago), the bench in pounds +10 lb and New, the split squat a Baseline and never New',
      JSON.stringify(w) === JSON.stringify([['Barbell Back Squat', '112.5', 'kg', '+12.5 kg', true], ['Barbell Bench Press', '210', 'lb', '+10 lb', true], ['Dumbbell Bulgarian Split Squat', '40', 'kg', 'Baseline', false]]), JSON.stringify(w));
    t.check('Phase 0, the caption says what a baseline and a personal record are', caps[1] === 'Your first result sets the baseline. Beat your previous best in training to earn a personal record.', JSON.stringify(caps));
    await p.evaluate("renderCeilingLift('Barbell Back Squat')"); await settle(p);
    const rows = await p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-row-k')].map(k => [...k.children].map(e => e.textContent.trim()).join(' · ')));
    const lc = await p.evaluate(CARD);
    t.check('Phase 0, a lift\'s entries, newest first: Personal record (estimated), the tested max (neither a record nor a baseline), Personal record, Baseline',
      JSON.stringify(rows) === JSON.stringify(['Personal record · Estimated from your sets · Rough estimate', 'Tested max', 'Personal record · Estimated from your sets · Rough estimate', 'Baseline · Estimated from your sets · Rough estimate'])
        && lc.since === '+12.5 kg since your baseline' && /^Estimated from your sets on /.test(lc.sub || ''), JSON.stringify({ rows, since: lc.since, sub: lc.sub }));
    await p.evaluate("goTo('plan')"); await settle(p);
    const card = await p.evaluate(() => { const c = document.querySelector('#ceiling-row-wrap .tw'); return c ? { sum: c.querySelector('.tw-s').textContent.trim(), lab: c.querySelector('.tw-lab').textContent.trim() } : null; });
    t.check('Phase 0, the card on Results: "3 lifts tracked", "Your newest numbers" (a baseline is a number, not a record)', !!card && card.sum === '3 lifts tracked' && card.lab === 'Your newest numbers', JSON.stringify(card));
    // The career's count against the phone's (2026-12-14, the Phase 0 gate retired): whenever a profile is on the phone, fresh or cached, its
    // count is the one every screen says; only with no profile is it the phone's own. The page, Since day one and the entry pills say one thing.
    const cc = await p.evaluate(async () => {
      window.careerOnT = () => true; window.catalogueOnT = () => true;
      let career = 5; window.careerMarkCells = () => [{ key: 'personal_bests', value: career, id: 'bests', next: 10, pct: 50 }];
      const sb = () => (scoreCells().find(c => c.key === 'personal_bests') || {}).value;
      const out = {};
      // a. yesterday's profile from the cache, no push yet on this phone: the career's count
      window.CAREER_T = { p: {}, at: Date.now() - 864e5 };
      out.cached = [prCountNow(), sb()];
      // b. a real push of the snapshot (the stub answers): the phone notes the list it carried; the watermark is never in the snapshot
      await _pushSnapshot(true);
      const mark = JSON.parse(localStorage.getItem(ATHLETE_ID + '_1rm_synced') || 'null');
      out.mark = !!mark && mark.sig === recSig(localStorage.getItem(ATHLETE_ID + '_1rm')) && mark.at > 0;
      out.inSnap = Object.keys(_snapshot()).some(k => /1rm_synced/.test(k));
      // c. a profile asked BEFORE that push came back: the career's all the same
      window.CAREER_T = { p: {}, at: mark.at - 1 };
      out.before = [prCountNow(), sb()];
      // d. a profile asked after it: the career's (5 here, to show whose number it is)
      window.CAREER_T = { p: {}, at: mark.at + 1 };
      out.after = [prCountNow(), sb()];
      // e. a record deleted after the sync: the profile on the phone still says 5 (the phone's own count went down, and is not shown)
      deleteCeilingEntry('Barbell Back Squat', ceilingSeries().find(x => x.lift === 'Barbell Back Squat' && !x.u).latest.d, '');   // the newest squat record (112.5)
      out.deleted = [prCountNow(), sb(), recordCount()];
      // f. that deletion pushed, the profile asked again and now saying 2: the career's 2, the same as the phone's
      await _pushSnapshot(true); career = 2;
      window.CAREER_T = { p: {}, at: Date.now() + 1 };
      out.resynced = [prCountNow(), sb()];
      return out;
    });
    t.check('Phase 0, cached profile: yesterday\'s profile with no push since says the career\'s count (5), on the page and Since day one', JSON.stringify(cc.cached) === '[5,5]', JSON.stringify(cc));
    t.check('Phase 0, a push notes the list it carried (its fingerprint and when it came back), and the note is never in the synced snapshot', cc.mark && !cc.inSnap, JSON.stringify(cc));
    t.check('Phase 0, a profile asked before the push came back and one asked after both say the career\'s count (5)', JSON.stringify(cc.before) === '[5,5]' && JSON.stringify(cc.after) === '[5,5]', JSON.stringify(cc));
    t.check('Phase 0, a record deleted after the sync: the profile on the phone still says 5 on the page and Since day one (the phone\'s own count is 2 and not shown)', JSON.stringify(cc.deleted) === '[5,5,2]', JSON.stringify(cc));
    t.check('Phase 0, that deletion pushed and the profile asked again: the career\'s number (2), the same as the phone\'s', JSON.stringify(cc.resynced) === '[2,2]', JSON.stringify(cc));
    await ctx.close();
    // Codex's case, on the new rule (2026-12-14): a record trained offline counts only when the server's profile has it. A cached profile
    // saying 0 shows 0 (page, Since day one and the pill agree, the phone's own 1 is not shown); the profile that has the record shows 1.
    const cx = await H.openProgram(browser, { seed: { _1rm: [{ lift: 'Barbell Back Squat', kg: 100, w: '85', r: '5', rpe: 8, d: day(9), t: 0, auto: true },
      { lift: 'Barbell Back Squat', kg: 105, w: '90', r: '5', rpe: 8, d: day(1), t: 0, auto: true }] } });
    const cxRun = (count, records) => cx.p.evaluate(({ count, records }) => { window.careerOnT = () => true; window.catalogueOnT = () => true;
      window.careerMarkCells = () => [{ key: 'personal_bests', value: count, id: 'bests', next: 5, pct: 0 }];
      window.CAREER_T = { p: { records }, at: Date.now() - 3600e3 };
      renderCeiling();
      const cnt = [...document.querySelectorAll('#ceil-body .tp-cnt')].map(e => [...e.children].map(x => x.textContent.trim()).join(' '));
      renderCeilingLift('Barbell Back Squat');
      const pills = [...document.querySelectorAll('#ceil-body .ceil-kind')].map(e => e.textContent.trim());
      return { shown: prCountNow(), rec: recordCount(), sb: (scoreCells().find(c => c.key === 'personal_bests') || {}).value, cnt, pills }; }, { count, records });
    const cx0 = await cxRun(0, []);
    t.check('Phase 0, Codex\'s case: a cached profile saying 0 and a record trained offline: the page, Since day one and the pill say 0 (the phone\'s own 1 is not shown)',
      cx0.shown === 0 && cx0.rec === 1 && cx0.sb === 0 && /^0 /.test(cx0.cnt[1] || '') && !cx0.pills.includes('Personal record'), JSON.stringify(cx0));
    const cx1 = await cxRun(1, [{ day: day(1), lift: 'Barbell Back Squat', kinds: ['strength'], w: 90, n: 5, plan_day: '1' }]);
    t.check('Phase 0, Codex\'s case: the profile that has the record says 1 on the page, Since day one and the pill',
      cx1.shown === 1 && cx1.sb === 1 && cx1.cnt[1] === '1 personal record' && cx1.pills.join() === 'Personal record,Baseline', JSON.stringify(cx1));
    await cx.ctx.close();
    // the Farsi words, written whole (COM-18): Settings → Language as the athlete would, then the same page
    const f = await H.openProgram(browser, { seed: { _1rm: P } });
    await f.p.evaluate(() => localStorage.setItem('aa_lang', 'fa'));
    await f.p.reload({ waitUntil: 'domcontentloaded' });
    await H.until(f.p, () => document.getElementById('loading').classList.contains('hidden') && !!window.AAI18N, 20000);
    const fa = await f.p.evaluate(() => ['3 lifts tracked', 'lifts tracked', 'personal records', 'Baseline', 'Personal record', 'Tested max', 'Estimated from your sets', 'Entered by you', 'Your newest numbers', 'Your baseline',
      '+12.5 kg since your baseline', '−2.5 lb since your baseline', 'The same as your baseline', 'Tested max on 3 Dec', 'Estimated from your sets on 3 Dec', 'Entered by you on 3 Dec',
      'Your first result sets the baseline. Beat your previous best in training to earn a personal record.'].map(s => [s, AAI18N.t(s)]));
    const miss = fa.filter(([en, t2]) => !t2 || t2 === en || /[A-Za-z]{3}/.test(t2.replace(/kg|lb/g, '')));
    t.check('Phase 0, Farsi: every new line has its Farsi, written whole', miss.length === 0, JSON.stringify(miss.length ? miss : fa));
    await f.p.evaluate("goTo('ceiling')"); await settle(f.p);
    const left = await f.p.evaluate(() => [...document.querySelectorAll('#ceil-body .tp-cnt, #ceil-body .tp-cap, #ceil-body .tp-gain, .tw.tp .tw-h .tw-s')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(s => /[A-Za-z]{3}/.test(s)));
    t.check('Phase 0, Farsi page: no English left in the counts, the captions, the medals\' lines or the head', left.length === 0, JSON.stringify(left));
    await shot(f.p, 'phase0-fa');
    // Codex's approved Farsi, word for word (2026-12-13), the per-screen ones (i18n.js CTX '#screen-ceiling') and the set rows on three lines
    const want = { door: 'ثبت دستی نتیجه', doorQ: 'بیرون از اپ تمرین کردی یا تست قدرت دادی؟ نتیجه‌ات رو اینجا ثبت کن.', wall: 'تخمین حداکثر قدرت برای هر حرکت، از جدید به قدیم',
      cap: 'عدد روی هر مدال نشون می‌ده حداکثر چه وزنه‌ای رو می‌تونی برای یک تکرار جابه‌جا کنی. این عدد می‌تونه بر اساس ست‌های تمرینت، نتیجهٔ تست قدرتت یا اطلاعاتی که خودت وارد کردی محاسبه بشه.',
      pr: 'اولین نتیجه‌ای که برای هر حرکت ثبت می‌کنی، نقطهٔ شروعته. هر وقت تو تمرین از بهترین نتیجهٔ قبلیت بهتر عمل کنی، یه رکورد شخصی جدید ثبت می‌کنی.' };
    const fp = await f.p.evaluate(() => { const tx = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const caps = [...document.querySelectorAll('#ceil-body .tp-cap')].map(e => e.textContent.replace(/\s+/g, ' ').trim());
      return { door: tx('#ceil-body .ceil-door .hrow-l'), doorQ: tx('#ceil-body .ceil-door .hrow-q'), labs: [...document.querySelectorAll('#ceil-body .tw-lab')].map(e => e.textContent.trim()),
        cap: caps[0], pr: caps[1], ask: tx('#ceil-body .ceil-ask .hrow-q'), askL: tx('#ceil-body .ceil-ask .hrow-l') }; });
    t.check('Phase 0, Farsi: Codex\'s approved words on the page (Log a max as ثبت دستی نتیجه, its line, the wall\'s label, both explanations)',
      fp.door === want.door && fp.doorQ === want.doorQ && fp.labs.includes(want.wall) && fp.cap === want.cap && fp.pr === want.pr, JSON.stringify(fp));
    t.check('Phase 0, Farsi: the body weight line keeps the lifted number and its unit (112.5 kg on the best lift), with Persian digits and the Persian decimal point',
      fp.askL === 'وزنت رو ثبت کن' && fp.ask === 'وزنت رو ثبت کن تا ببینی نسبت به وزن بدنت چقدر قوی هستی. مثلاً بلند کردن ۱۱۲٫۵ کیلو برای دو ورزشکار ۶۵ و ۹۵ کیلویی، نشون‌دهندهٔ قدرت نسبی متفاوتیه.', JSON.stringify(fp));
    await f.p.evaluate("renderCeilingLift('Barbell Back Squat')"); await settle(f.p);
    const fl = await f.p.evaluate(() => ({ hist: (document.querySelector('#ceil-body .hs-link .hrow-l') || {}).textContent, histQ: (document.querySelector('#ceil-body .hs-link .hrow-q') || {}).textContent,
      sec: [...document.querySelectorAll('#ceil-body .prog-sec')].map(e => e.textContent.trim()),
      rows: [...document.querySelectorAll('#ceil-body .ceil-row')].map(r => ({ set: [...r.querySelectorAll('.ceil-row-set > span')].map(x => [x.textContent.trim(), getComputedStyle(x).display]), k: [...r.querySelectorAll('.ceil-row-k > *')].map(x => x.textContent.trim()) })),
      since: (document.querySelector('#ceil-body .tp-since') || {}).textContent, sub: (document.querySelector('#ceil-body .tp-sub') || {}).textContent }));
    t.check('Phase 0, Farsi lift page: سابقهٔ این حرکت and its line, the entries headed نتایج ثبت‌شده', fl.hist === 'سابقهٔ این حرکت' && fl.histQ === 'همهٔ جلسه‌هایی که این حرکت رو انجام دادی' && fl.sec.includes('نتایج ثبت‌شده'), JSON.stringify(fl));
    const r0 = fl.rows[0] || { set: [], k: [] };
    t.check('Phase 0, Farsi set rows: three lines, no @ (the date, ۹۵ کیلو × ۵ تکرار, میزان سختی: ۸ از ۱۰), then the pill and the source in Codex\'s words',
      r0.set.length === 3 && r0.set.every(x => x[1] === 'block') && /آذر|دی|آبان/.test(r0.set[0][0]) && r0.set[1][0] === '۹۵ کیلو × ۵ تکرار' && r0.set[2][0] === 'میزان سختی: ۸ از ۱۰'
        && !fl.rows.some(r => r.set.some(x => /@/.test(x[0]))) && r0.k.join('|') === 'رکورد شخصی|تخمین بر اساس ست‌هات|دقت تخمین: پایین' && fl.rows[1].k.join('|') === 'نتیجهٔ تست قدرت', JSON.stringify(fl.rows.slice(0, 2)));
    // The word list says «تخمین بر اساس ست‌هات · {d1}» (Codex); i18n.js turns a · in a Farsi line into a Persian comma (a dot beside a Persian digit
    // reads as a zero), so the screen shows «،». Flagged for Codex, not overridden.
    t.check('Phase 0, Farsi: the change and the source under the medal (۱۲٫۵ کیلو بیشتر از اولین نتیجه‌ات, تخمین بر اساس ست‌هات، date)', fl.since === '۱۲٫۵ کیلو بیشتر از اولین نتیجه‌ات' && /^تخمین بر اساس ست‌هات،\u200f? /.test(fl.sub || ''), JSON.stringify({ since: fl.since, sub: fl.sub }));
    await shot(f.p, 'phase0-fa-lift');
    await f.ctx.close();
    // a renamed lift (the investigation of Phase 0): the page draws the old name's number in the new name's series (ceilAliasMap()), but the
    // server keys a record on the name as stored, so the first number under the new name is no record there. The pill and New say what the count says.
    const RN = [{ lift: 'BB Back Squat', kg: 100, w: '85', r: '5', rpe: 8, d: day(20), t: 0, auto: true },
      { lift: 'Barbell Back Squat', kg: 105, w: '90', r: '5', rpe: 8, d: day(4), t: 0, auto: true }];
    const r = await H.openProgram(browser, { seed: { _1rm: RN } });
    const rn = await r.p.evaluate(() => ({ alias: ceilAliasMap()['BB Back Squat'] || null, count: recordCount(),
      lift: (ceilingLifts().find(l => l.lift === 'Barbell Back Squat') || {}).entries }));
    if (rn.alias === 'Barbell Back Squat') {
      await r.p.evaluate("renderCeilingLift('Barbell Back Squat')"); await settle(r.p);
      const k = await r.p.evaluate(() => [...document.querySelectorAll('#ceil-body .ceil-row-k')].map(x => [...x.children].map(e => e.textContent.trim()).join(' · ')));
      const fresh = await r.p.evaluate(() => ceilFresh(ceilingLifts().find(l => l.lift === 'Barbell Back Squat')));
      t.check('Phase 0, a renamed lift: the page joins the old name\'s 100 kg to the new name\'s 105 kg, but the count says 0 and the 105 wears no Personal record pill and no New (the server starts a new series under the new name; Phase 1 settles identity)',
        rn.count === 0 && (rn.lift || []).length === 2 && k.length === 2 && k[0] === 'Estimated from your sets · Rough estimate' && /^Baseline/.test(k[1]) && fresh === false, JSON.stringify({ rn, k, fresh }));
    } else t.check('Phase 0, a renamed lift: the alias map joins "BB Back Squat" to "Barbell Back Squat" (the case this check needs)', false, JSON.stringify(rn));
    await r.ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
