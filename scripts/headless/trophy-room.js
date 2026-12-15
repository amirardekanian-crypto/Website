// The Trophy Room (Amir and Codex, 2026-12-15: the approved B + C design): node scripts/headless/trophy-room.js [--out <dir>] [--shots] [--only=en,fa]
//
// Progress → Achievements as the approved design draws it: the head (Achievements, N of M down to the collection, Share), the shelf on the dark ground (the level,
// the XP to the next level and its bar, the newest badges with the newest in the middle), Within reach (the nearest, large, with what is left, its bar and its
// XP; two more in a ring), and Your collection (All · Earned · To win, one folding row per family, the first open). Every number on it is the cabinet's own
// (cabItems(), cabProg(), careerLevelOf()): the checks hold the page to the fixtures' numbers. Three athletes, all made up (the repo is public): EMPTY (level 1,
// nothing won, nothing started), PARTIAL (cabinet.js's level-24 athlete, the server of rulebook 11) and COMPLETE (everything won, level 64).
// --shots saves full-page screenshots of each state at 320 and 390 px, English and Farsi, light and dark, and the sheet, to --out.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; BASE=http://127.0.0.1:<port>), then run this.
'use strict';
const path = require('path');
const H = require('./lib');
const R = require('./career');
const CB = require('./cabinet');
const { at, lvl, rwProfile, rwShelf, catRows, myMomentsFx } = R;
const RULES = [{ version: 11, switch: { xp: at(-60), catalogue: 'off' } }];
const SHOTS = process.argv.includes('--shots');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

// EMPTY: a new athlete, level 1, every achievement open with a have of nought where the server counts one, no mark tier reached, no honours.
function emptyAch() {
  const a = CB.achFx({ stage: true });
  a.items.forEach(i => { delete i.day; delete i.done_on; delete i.xp_won; delete i.times; if ('have' in i) i.have = 0; });
  a.next = a.items.find(i => i.id === 'sessions_3') || a.items[0];
  return a;
}
// COMPLETE: every achievement won, every tier of the four marks reached, level 64 (the 60s medal; the next comes at 70).
function completeAch() {
  const a = CB.achFx({ stage: true });
  a.items.forEach((i, n) => { if (!i.day) { i.day = at(-(5 + n % 60)); i.done_on = i.day; i.xp_won = i.xp; } });
  a.next = null;
  return a;
}
const allDays = n => Array.from({ length: n }, (_, i) => at(-(200 - i * 20)));
function fullShelf() {
  return [
    { id: 'held_weeks', name: 'Hold Serve', meaning: 'consistency', tier: 5, day: at(-20), days: allDays(5) },
    { id: 'century', name: 'Century', meaning: 'commitment', tier: 5, day: at(-20), days: allDays(5) },
    { id: 'bests', name: 'Record Breaker', meaning: 'progress', tier: 5, day: at(-20), days: allDays(5) },
    { id: 'comebacks', name: 'HARD TO KILL', meaning: 'resilience', tier: 3, day: at(-20), days: allDays(3) },
  ];
}
function prof(L, o) {
  const p = rwProfile(L > 1 ? CB.xpForLevel(L) : 0, { sessions: o.sessions, badges: o.badges, achievements: [],
    four: { consistency: { key: 'weeks_held', value: o.run, best: o.run }, commitment: { key: 'sessions_with_amir', value: o.sessions },
            progress: { key: 'personal_bests', value: o.bests }, resilience: { key: 'comebacks', value: o.cb } } });
  return p;
}
const STATES = {
  empty: () => ({ profile: prof(1, { sessions: 0, run: 0, bests: 0, cb: 0, badges: [] }), achievements: emptyAch(), myMoments: myMomentsFx({ honours: [], goals: [] }) }),
  partial: () => ({ profile: CB.profileFx({ level: 24 }), achievements: CB.achFx({ stage: true }), myMoments: myMomentsFx() }),
  complete: () => ({ profile: prof(64, { sessions: 520, run: 60, bests: 110, cb: 12, badges: fullShelf() }), achievements: completeAch(), myMoments: myMomentsFx() }),
};
async function open(browser, state, o = {}) {
  const s = STATES[state]();
  const stub = { tables: { career_rules: RULES, career_facts: [], career_catalogue: catRows() }, profile: s.profile, awards: rwShelf(s.profile), myMoments: s.myMoments, achievements: s.achievements };
  const r = await H.openProgram(browser, { w: o.w || 390, h: 844, tz: 'UTC', hist: [], stub, dark: !!o.dark,
    init: o.fa ? "localStorage.setItem('aa_lang', 'fa');" : "localStorage.setItem('aa_lang', 'en');",
    seed: { _hab_cfg: { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() } } });
  r.s = s;
  return r;
}
const toCab = async p => {
  await p.evaluate(() => { goTo('plan'); goTo('achievements'); });
  await H.until(p, () => !!document.querySelector('#ach-body .tr-hero'), 8000);
  await H.until(p, () => !!document.querySelector('#ach-body .tr-lv') && !!document.querySelector('#tr-share button'), 8000);   // get_profile lands after the first paint; the page repaints
  await H.settle(p);
};
const back = async p => { await p.evaluate(() => new Promise(r => { const t = setTimeout(r, 1500); addEventListener('popstate', () => { clearTimeout(t); setTimeout(r, 0); }, { once: true }); history.back(); })); await H.settle(p); };
const screenNow = p => p.evaluate(() => (document.querySelector('.screen.active') || {}).id);
const sheetOpen = p => p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible'));
const sideways = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const page = p => p.evaluate(() => {
  const B = document.getElementById('ach-body'), q = s => B.querySelector(s), T = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return {
    h1: T(q('.tr-h1')), count: T(q('.tr-count')), share: !!q('#tr-share button'), oldShare: !!document.querySelector('#ach-share button'),
    lv: T(q('.tr-lv b')), xp: T(q('.tr-lv small')), bar: (q('.tr-lv .tr-bar i') || {}).style ? q('.tr-lv .tr-bar i').style.width : null, medal: !!q('.tr-lm svg'),
    shelf: [...B.querySelectorAll('.tr-bd')].map(b => ({ k: b.dataset.k, top: b.classList.contains('is-top'), nw: !!b.querySelector('.tr-new') })), empty: T(q('.tr-empty')),
    reach: T(q('.tr-sec')), feat: q('.tr-feat') ? { k: q('.tr-feat').dataset.k, big: T(q('.tr-big')), left: T(q('.tr-fl')), bar: q('.tr-feat .tr-bar i') ? q('.tr-feat .tr-bar i').style.width : '',
      small: T(q('.tr-feat .tr-row small')), tag: T(q('.tr-feat .tr-tag')), lock: !!q('.tr-feat .tr-lock') } : null,
    tiles: [...B.querySelectorAll('.tr-reach .tr-tile')].map(t => ({ k: t.dataset.k, done: t.querySelector('.tr-ring').style.getPropertyValue('--done'), n: T(t.querySelector('.tr-n')), tag: T(t.querySelector('.tr-tag')) })),
    done: T(q('.tr-done')),
    colh: T(q('.tr-colh small')), tabs: [...B.querySelectorAll('.tr-tabs button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'),
    groups: [...B.querySelectorAll('.tr-grp')].map(g => ({ k: g.dataset.sec, t: T(g.querySelector('.cab-t')), sub: T(g.querySelector('.tr-gt small')), open: g.querySelector('.cab-fold').getAttribute('aria-expanded'),
      hidden: g.querySelector('.cab-body').hidden, mini: g.querySelectorAll('.tr-stack .tr-art').length })),
    cells: B.querySelectorAll('.cab-cell').length, ghosts: B.querySelectorAll('.cab-cell.is-lk').length, sys: !!B.querySelector('.hrow'),
  };
});
const sheet = p => p.evaluate(() => {
  const ov = document.getElementById('hist-overlay'), T = s => { const e = ov.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  return { t: T('.readiness-title'), strip: !!ov.querySelector('.tr-strip'), meta: [...ov.querySelectorAll('.cab-meta')].map(e => e.textContent.trim()), left: T('.tr-left'), xp: T('.tr-xp'),
    rungs: [...ov.querySelectorAll('.tr-rung')].map(b => b.dataset.k + (b.classList.contains('is-cur') ? '*' : '')), bar: ov.querySelector('.tr-strip .cab-bar i') ? ov.querySelector('.tr-strip .cab-bar i').style.width : '' };
});

async function checks(browser, C) {
  // ── PARTIAL ──
  {
    const { ctx, p, s } = await open(browser, 'partial');
    await toCab(p);
    const g = await page(p), L = lvl(s.profile.career.xp), items = s.achievements.items;
    C.check('partial: the head is Achievements, N of M, and Share your card moved into it (the old cover has none)', g.h1 === 'Achievements' && /^\d+ of \d+$/.test(g.count) && g.share && !g.oldShare, JSON.stringify([g.h1, g.count, g.share, g.oldShare]));
    C.check('partial: the shelf: the level medal, "Level 24", the XP to level 25 from the curve, and its bar', g.medal && g.lv === 'Level 24' && g.xp === L.to_next.toLocaleString('en-US') + ' XP to level 25'
      && g.bar === Math.round(L.xp_in_level / L.level_cost * 100) + '%', JSON.stringify([g.lv, g.xp, g.bar, L]));
    const nb = await p.evaluate(() => { const c = cabItems().filter(x => x.won).sort((a, b) => String(b.day).localeCompare(String(a.day)) || a.order - b.order); return c.slice(0, 3).map(x => x.key); });
    C.check('partial: three newest badges, the newest in the middle (larger), New on the ones this phone has not seen', g.shelf.length === 3 && g.shelf[1].top && !g.shelf[0].top && g.shelf.every(b => typeof b.nw === 'boolean'), JSON.stringify([g.shelf, nb]));
    // the nearest: of the ones started and not won, the largest share done
    const near = await p.evaluate(() => { const l = cabItems().filter(c => !c.won && c.counted && c.need > 1 && c.have > 0 && c.have < c.need); const best = Math.max(...l.map(c => c.have / c.need)); return { best, keys: l.filter(c => c.have / c.need === best).map(c => c.key) }; });
    C.check('partial: Within reach leads with the nearest (the largest share done of everything started)', g.reach === 'Within reach' && !!g.feat && near.keys.indexOf(g.feat.k) >= 0, JSON.stringify([g.feat, near]));
    const f = await p.evaluate(k => { const c = cabItems().find(x => x.key === k); return { have: c.have, need: c.need, xp: c.xp, kind: c.kind, pct: cabProg(c) && cabProg(c).pct, text: cabProg(c) && cabProg(c).text, left: cabLeft(c) }; }, g.feat.k);
    C.check('partial: its bar, its count and what is left are the server\'s have and need; its XP is the catalogue\'s', g.feat.bar === f.pct + '%' && g.feat.small === f.text && g.feat.left === f.left
      && (f.kind !== 'ach' || g.feat.tag === '+' + f.xp.toLocaleString('en-US') + ' XP') && g.feat.lock, JSON.stringify([g.feat, f]));
    C.check('partial: then up to two more, each in a ring with have/need, none from the same ladder as another', g.tiles.length === 2 && g.tiles.every(t => /^\d+%$/.test(t.done) && /^[\d.,]+\/[\d.,]+$/.test(t.n)), JSON.stringify(g.tiles));
    const lads = await p.evaluate(ks => ks.map(k => cabLadderKey(cabItems().find(x => x.key === k))), [g.feat.k].concat(g.tiles.map(t => t.k)));
    C.check('partial: one per ladder', new Set(lads).size === lads.length, JSON.stringify(lads));
    const cnt = await p.evaluate(() => cabCounts());
    C.check('partial: Your collection says N earned · M to win (the cabinet\'s counts); All · Earned · To win, All on', g.colh === cnt.won + ' earned · ' + (cnt.all - cnt.won) + ' to win' && g.tabs === 'All*|Earned|To win', JSON.stringify([g.colh, g.tabs, cnt]));
    C.check('partial: one row per family, the first (Sessions) open and the rest folded, the level medals after the families, each with Next · and three small emblems', g.groups[0].k === 'sessions' && g.groups[0].open === 'true'
      && g.groups.findIndex(x => x.k === 'level') > g.groups.findIndex(x => x.k === 'trophies') && !g.groups[0].hidden
      && g.groups.slice(1).every(x => x.open === 'false' && x.hidden) && g.groups.filter(x => x.mini).every(x => x.mini <= 3) && g.groups.some(x => /^Next · /.test(x.sub || '')), JSON.stringify(g.groups));
    C.check('partial: "What a day counts for" is still under it', g.sys);
    // the head's count goes down to the collection
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('#ach-body .tr-count'); await H.settle(p); await p.waitForTimeout(500);
    const top = await p.evaluate(() => document.getElementById('tr-coll').getBoundingClientRect().top);
    C.check('partial: N of M › scrolls to Your collection', top >= -2 && top < 120, top);
    // a row folds and opens
    await p.click('#ach-body .tr-grp[data-sec="streaks"] .cab-fold'); await H.settle(p);
    const so = await p.evaluate(() => { const g = document.querySelector('#ach-body .tr-grp[data-sec="streaks"]'); return [g.querySelector('.cab-fold').getAttribute('aria-expanded'), g.querySelector('.cab-body').hidden, g.querySelectorAll('.cab-cell').length]; });
    C.check('partial: a tap on a row opens its grid of emblems', so[0] === 'true' && !so[1] && so[2] > 3, JSON.stringify(so));
    // the filters
    await p.click('#ach-body .tr-tabs button:nth-child(2)'); await H.settle(p);
    const e1 = await page(p);
    C.check('partial: Earned shows only what is won (no ghosts), says Latest ·, and the choice is kept on the phone', e1.tabs === 'All|Earned*|To win' && e1.ghosts === 0 && e1.cells > 0
      && e1.groups.every(x => !x.sub || /^Latest · |earned$/.test(x.sub)) && (await p.evaluate(() => localStorage.getItem('aa_cab_filter'))) === 'won', JSON.stringify([e1.tabs, e1.ghosts, e1.groups.map(x => x.sub)]));
    await p.evaluate(() => document.querySelectorAll('#ach-body .tr-grp .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p);
    const e1b = await page(p);
    C.check('partial: Earned, every row opened: still no ghost, and Honours and Goals are there', e1b.ghosts === 0 && e1b.cells === cnt.won && e1b.groups.some(x => x.k === 'honours'), JSON.stringify([e1b.cells, cnt.won, e1b.groups.map(x => x.k)]));
    await p.click('#ach-body .tr-tabs button:nth-child(3)'); await H.settle(p);
    await p.evaluate(() => document.querySelectorAll('#ach-body .tr-grp .cab-fold[aria-expanded="false"]').forEach(b => b.click())); await H.settle(p);
    const e2 = await page(p);
    C.check('partial: To win shows only what is left, every one a ghost, and no Honours', e2.tabs === 'All|Earned|To win*' && e2.cells === cnt.all - cnt.won && e2.ghosts === e2.cells && !e2.groups.some(x => x.k === 'honours'), JSON.stringify([e2.cells, e2.ghosts, cnt]));
    await p.click('#ach-body .tr-tabs button:nth-child(1)'); await H.settle(p);
    // the sheet from Within reach: the strip, the XP, the ladder; a rung opens its own; Back closes the sheet, Back again goes to Progress
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('#ach-body .tr-feat'); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p);
    const s1 = await sheet(p);
    C.check('sheet: the nearest opens its sheet: its bar and count on the tint, what is left, "+N XP when you win it", and its ladder with it marked', s1.strip && s1.bar === f.pct + '%' && s1.meta[0] === f.text
      && (f.kind !== 'ach' || s1.xp === '+' + f.xp.toLocaleString('en-US') + ' XP when you win it') && s1.rungs.some(r => r === g.feat.k + '*') && s1.rungs.length >= 2 && s1.rungs.length <= 5, JSON.stringify(s1));
    const other = s1.rungs.find(r => !/\*$/.test(r));
    await p.click(`#hist-overlay .tr-rung[data-k="${other}"]`); await H.settle(p);
    const s2 = await sheet(p);
    C.check('sheet: a rung opens that one in the same sheet', s2.rungs.some(r => r === other + '*'), JSON.stringify(s2));
    if (SHOTS) await p.screenshot({ path: path.join(OUT, 'sheet-partial-en-light-390.png') });
    C.check('sheet: the rung is a page in the sheet (SHEET-01): ‹ Back is offered', await p.evaluate(() => !!document.querySelector('#hist-overlay .sheet-back')));
    await back(p);
    const s1b = await sheet(p);
    C.check('sheet: Back goes to the medal it came from', (await sheetOpen(p)) && s1b.t === s1.t && s1b.rungs.some(r => r === g.feat.k + '*'), JSON.stringify([s1b.t, s1.t]));
    await back(p);
    C.check('sheet: Back again closes the sheet and the cabinet stays', !(await sheetOpen(p)) && (await screenNow(p)) === 'screen-achievements');
    await p.click('#ach-body .tr-lv'); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p);
    const s3 = await sheet(p);
    C.check('sheet: the level opens its medal with the XP to the next level', s3.t === 'Level 24' && s3.meta.some(m => /XP to level 25$/.test(m)), JSON.stringify(s3));
    await back(p); await back(p);
    C.check('Back from the cabinet goes to Progress', (await screenNow(p)) === 'screen-plan', await screenNow(p));
    C.check('partial: no page errors', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // ── EMPTY ──
  {
    const { ctx, p } = await open(browser, 'empty', { w: 320 });
    await toCab(p);
    const g = await page(p);
    C.check('empty: Level 1, no badges yet ("Your first badge comes with your first session.")', g.lv === 'Level 1' && g.shelf.length === 0 && g.empty === 'Your first badge comes with your first session.', JSON.stringify([g.lv, g.empty]));
    C.check('empty: nothing started: Within reach leads with the server\'s next, its rule and no bar (a bar at nought says nothing)', !!g.feat && g.feat.k === 'sessions_3' && g.feat.bar === '' && g.tiles.length === 0, JSON.stringify(g.feat));
    await p.click('#ach-body .tr-tabs button:nth-child(2)'); await H.settle(p);
    const ee = await page(p);
    C.check('empty: Earned holds only the level-1 medal (every athlete has it), nothing else', ee.groups.map(x => x.k).join() === 'level' && ee.ghosts === 0 && ee.groups[0].sub === 'Latest · Level 1', JSON.stringify(ee.groups));
    C.check('empty: 320 px, nothing runs sideways, no page errors', (await sideways(p)) <= 0 && !p.errs.length, JSON.stringify([await sideways(p), p.errs]));
    await ctx.close();
  }
  // ── COMPLETE ──
  {
    const { ctx, p } = await open(browser, 'complete', { w: 320 });
    await toCab(p);
    const g = await page(p);
    const nmd = await p.evaluate(() => { const b = document.querySelector('#ach-body .tr-done .tr-nextmd'); return b ? { k: b.dataset.k, t: b.querySelector('b').textContent, s: b.querySelector('small').textContent, head: document.querySelector('#ach-body .tr-done > b').textContent } : null; });
    C.check('complete: "You\'ve earned every badge", and the next level medal on its own row (level 70, a button to its sheet)', !g.feat && !!nmd && nmd.head === "You've earned every badge" && nmd.k === 'level:70'
      && nmd.t === 'Next level medal' && nmd.s === 'Your next medal comes at level 70.', JSON.stringify(nmd));
    const dk = await p.evaluate(() => { document.body.setAttribute('data-dark', ''); const e = document.querySelector('#ach-body .tr-nextmd .tr-art.is-lk'); const v = getComputedStyle(e).getPropertyValue('--ghost').trim(); document.body.removeAttribute('data-dark'); return v; });
    C.check('dark: a locked emblem takes the lighter ghost', dk.toUpperCase() === '#3A3D48', dk);
    C.check('complete: every row says All N earned', g.groups.filter(x => x.k !== 'level' && x.k !== 'honours' && x.k !== 'goals').every(x => /^All \d+ earned$/.test(x.sub)), JSON.stringify(g.groups.map(x => x.sub)));
    await p.click('#ach-body .tr-tabs button:nth-child(3)'); await H.settle(p);
    const nl = await p.evaluate(() => [...document.querySelectorAll('#ach-body .tr-grp')].map(g => g.dataset.sec));
    C.check('complete: To win holds only the level medals not reached', nl.join() === 'level', nl.join());
    C.check('complete: 320 px, nothing runs sideways, no page errors', (await sideways(p)) <= 0 && !p.errs.length, JSON.stringify([await sideways(p), p.errs]));
    await ctx.close();
  }
  // ── FARSI ──
  {
    const { ctx, p } = await open(browser, 'partial', { fa: true, w: 320 });
    await toCab(p);
    await p.click('#ach-body .tr-feat'); await H.settle(p);
    const shLatin = await p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.querySelector('#hist-overlay .cab-sh'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); if (/[A-Za-z]{3}/.test(t.replace(/\b[IVX]+\b/g, '')) && !n.parentElement.closest('[translate="no"], svg')) out.push(t); } return out; });
    C.check('farsi: the medal sheet (its strip, what is left, the XP, the ladder) has no English left', !shLatin.length, JSON.stringify(shLatin));
    await back(p);
    const miss = await p.evaluate(() => [...((window.AAI18N && AAI18N.missing) || [])].filter(s => /[A-Za-z]{3}/.test(s)));
    const latin = await p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.getElementById('ach-body'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); if (/[A-Za-z]{3}/.test(t.replace(/\b[IVX]+\b/g, '')) && !n.parentElement.closest('[translate="no"], svg')) out.push(t); } return out; });
    C.check('farsi: the page has no English left on it (a rung\'s roman numeral stays, as everywhere)', !latin.length, JSON.stringify(latin.slice(0, 20)));
    C.check('farsi: right to left, 320 px, nothing runs sideways, no page errors', (await p.evaluate(() => document.documentElement.dir)) === 'rtl' && (await sideways(p)) <= 0 && !p.errs.length, JSON.stringify([await sideways(p), p.errs]));
    await ctx.close();
  }
}

let OUT;
async function shots(browser) {
  const langs = ONLY.length ? ONLY : ['en', 'fa'];
  for (const st of ['empty', 'partial', 'complete'])
    for (const lang of langs)
      for (const dark of [false, true])
        for (const w of [320, 390]) {
          const { ctx, p } = await open(browser, st, { w, dark, fa: lang === 'fa' });
          await toCab(p);
          await p.evaluate(() => window.scrollTo(0, 0)); await H.settle(p);
          await p.screenshot({ path: path.join(OUT, `${st}-${lang}-${dark ? 'dark' : 'light'}-${w}.png`), fullPage: true });
          if (st === 'partial' && w === 390) {
            await p.click('#ach-body .tr-feat'); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p); await p.waitForTimeout(700);
            await p.screenshot({ path: path.join(OUT, `sheet-${st}-${lang}-${dark ? 'dark' : 'light'}-${w}.png`) });
            await back(p);
            await p.evaluate(() => { const b = document.querySelector('#ach-body .tr-tabs button:nth-child(2)'); b.click(); }); await H.settle(p);
            await p.evaluate(() => document.querySelectorAll('#ach-body .tr-grp .cab-fold[aria-expanded="false"]').forEach((b, i) => { if (i < 2) b.click(); })); await H.settle(p);
            const y = await p.evaluate(() => document.getElementById('tr-coll').getBoundingClientRect().top + scrollY - 60);
            await p.evaluate(y => window.scrollTo(0, y), y); await H.settle(p);
            await p.screenshot({ path: path.join(OUT, `earned-${st}-${lang}-${dark ? 'dark' : 'light'}-${w}.png`) });
          }
          if (p.errs.length) console.log('ERRORS', st, lang, dark, w, p.errs);
          await ctx.close();
        }
}

module.exports = { open, toCab, back, page, sheet, STATES };
if (require.main === module) (async () => {
  OUT = H.outDir();
  const browser = await H.launch();
  const C = H.checker();
  try {
    if (!process.argv.includes('--shots-only')) { try { await checks(browser, C); } catch (e) { C.check('the run finished', false, String(e.message || e).split('\n')[0]); } }
    if (SHOTS || process.argv.includes('--shots-only')) await shots(browser);
  } finally { await browser.close(); }
  process.exitCode = C.report() ? 1 : 0;
})();
