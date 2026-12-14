// The Library, redesign stage 6 (Amir, 2026-12-08, from the Nike Training Club screens): a header with a search box over the current tab, the tabs
// "Workouts N · Reads N · Exercises N", one category tile per row at 2:1, a save mark on every workout and a Saved row, a category page (picture, name,
// one plain sentence, workout cards, "Read about it"), a workout page (picture with its name and one line of facts, Amir's comment with Before you start, Read next at the end; was: By Amir, four icon rows, ONE paragraph, Read with it, Before you start
// as one folded row, When to stop, Start), Reads as rows with a plain line, an article's "Train it", the Exercises list. This checks the behaviour
// (the tabs and their memory, the search, Saved, Back, the deep links, Done's record) and the look at 320, 375 and 390 px, light and dark.
// Starting a workout "like a training day" is section 11c.
// The harness answers get_library from workouts/ and articles/ (lib.js library(); the counts are read from it, never typed here).
// Serve the repo first (python -m http.server 8781 --bind 127.0.0.1, see lib.js), then:
//   node scripts/headless/library.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const t = H.checker();
const LIB = H.library();
const WHITE = 'rgb(255, 255, 255)';
const sessions = [].concat(...LIB.workout.map(c => c.items.filter(it => !it.hidden).map(it => ({ cat: c.id, shelf: c.title, key: c.id + '/' + it.id, it }))));
const reads = [].concat(...LIB.article.map(c => c.items.map(it => ({ cat: c.id, title: c.title, key: c.id + '/' + it.id, it }))));
const CATS = LIB.workout.filter(c => c.items.some(it => !it.hidden));
const FULL = 'strength/full-body-power';   // reads linked, countsAs strength, an intro of two paragraphs, cautions to split
const OTHER = 'mobility/everyday-mobility';
const fullIt = sessions.find(s => s.key === FULL).it;

async function open(browser, o = {}) {
  const opts = { w: o.w || 390, h: o.h || 844, dark: !!o.dark, stub: Object.assign({ library: LIB }, o.stub || {}) };
  ['seed', 'query', 'prog', 'spine', 'train'].forEach(k => { if (o[k]) opts[k] = o[k]; });
  const r = await H.openProgram(browser, opts);
  r.p.setDefaultTimeout(8000);
  return r;
}
// Wait for the page, never the clock (2026-12-09: these checks slept a fixed 70 s). shown(p, id): that screen is up and done loading;
// left(p, id): it is no longer up (the check then says where ← went); libReady / onPane: the Library's pane is up with its content drawn.
const PANE_READY = { sessions: '#wl-scroll-train > *', playbook: '#lib-playbook .pb-row, #lib-playbook .pb-empty', exercises: '#xl-list > *' };
const shown = async (p, id, max = 5000) => { await H.until(p, s => { const a = document.querySelector('.screen.active'); if (!a || a.id !== 'screen-' + s) return false;
  if (s === 'workout') return document.getElementById('ws-title').textContent !== 'Loading…';
  if (s === 'article') return !/Loading…/.test(document.getElementById('ar-body').textContent);
  if (s === 'libcat') return !!document.querySelector('#lc-list .lw-card');
  return true; }, max, id); await H.settle(p); };
const left = async (p, id) => { await H.until(p, s => document.querySelector('.screen.active').id !== 'screen-' + s, 5000, id); await H.settle(p); };
const libReady = async p => { await H.until(p, R => { const a = document.querySelector('.screen.active'); if (!a || a.id !== 'screen-workouts') return false;
  const x = ['sessions', 'playbook', 'exercises'].find(x => !document.getElementById('lib-' + x).hidden); return !!x && !!document.querySelector(R[x]); }, 5000, PANE_READY); await H.settle(p); };
const onPane = async (p, x) => { await H.until(p, ([x, R]) => !document.getElementById('lib-' + x).hidden && !!document.querySelector(R[x]), 5000, [x, PANE_READY]); await H.settle(p); };
const goLib = async p => { await p.evaluate(() => goLibrary()); await libReady(p); };
const where = p => p.evaluate(() => ({
  screen: document.querySelector('.screen.active').id,
  pane: ['sessions', 'playbook', 'exercises'].find(x => !document.getElementById('lib-' + x).hidden) || null,
  y: Math.round(scrollY),
}));
const reload = async p => { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await H.settle(p); };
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

(async () => {
  const browser = await H.launch();

  // ── 1. the header, the search box, the tabs and their counts ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    const a = await p.evaluate(() => {
      const tabs = [...document.querySelectorAll('#lib-switch [role=tab]')], q = document.getElementById('lib-q');
      return {
        doors: !!document.getElementById('lib-doors') || !!document.querySelector('.lib-door') || typeof enterWorld !== 'undefined' || typeof exitWorld !== 'undefined',
        arrows: document.querySelectorAll('#screen-workouts .nav-back').length, title: document.querySelector('#screen-workouts .lib-title').textContent.trim(),
        role: document.getElementById('lib-switch').getAttribute('role'),
        tabs: tabs.map(b => ({ w: b.querySelector('.lib-tab-w').textContent, n: b.querySelector('.lib-tab-n').textContent.trim(), sel: b.getAttribute('aria-selected'), h: Math.round(b.getBoundingClientRect().height), ctl: b.getAttribute('aria-controls') })),
        panels: ['sessions', 'playbook', 'exercises'].map(x => { const e = document.getElementById('lib-' + x); return e.getAttribute('role') + ':' + e.hidden; }),
        q: { ph: q.placeholder, h: Math.round(q.getBoundingClientRect().height), size: getComputedStyle(q).fontSize, label: q.getAttribute('aria-label') },
        stored: localStorage.getItem('lib_pane'),
      };
    });
    t.check('no doors page and no ← in the Library tab; the title is Library', !a.doors && a.arrows === 0 && a.title === 'Library', JSON.stringify([a.doors, a.arrows, a.title]));
    t.check('ONE tablist of three tabs, "Workouts N · Reads N · Exercises N", one selected, 44 px or more, each with aria-controls',
      a.role === 'tablist' && a.tabs.map(x => x.w).join(' · ') === 'Workouts · Reads · Exercises' && a.tabs.every(x => x.h >= 44 && x.ctl) && a.tabs.filter(x => x.sel === 'true').length === 1, JSON.stringify(a.tabs));
    t.check('the counts are the library\'s: workouts, reads (every article, the latest too) and exercises in the Spine',
      +a.tabs[0].n === sessions.length && +a.tabs[1].n === reads.length && +a.tabs[2].n === H.SPINE.length, JSON.stringify([a.tabs.map(x => x.n), sessions.length, reads.length, H.SPINE.length]));
    t.check('opens on Workouts the first time, the other panes hidden, each a tabpanel, nothing stored yet', a.tabs[0].sel === 'true' && a.panels.join() === 'tabpanel:false,tabpanel:true,tabpanel:true' && a.stored === null, JSON.stringify([a.panels, a.stored]));
    t.check('the search box is there, 16 px text, 44 px or more, and names the tab it searches ("Search workouts")', a.q.ph === 'Search workouts' && a.q.size === '16px' && a.q.h >= 44 && !!a.q.label, JSON.stringify(a.q));
    // the keyboard moves the tabs (arrows, Home, End)
    await p.focus('#lib-tab-sessions');
    await p.keyboard.press('ArrowRight'); await onPane(p, 'playbook');
    const k1 = await where(p);
    await p.keyboard.press('End'); await onPane(p, 'exercises');
    const k2 = await where(p);
    await p.keyboard.press('Home'); await onPane(p, 'sessions');
    const k3 = await where(p);
    t.check('the arrow keys, End and Home move through the tabs and show their panes', k1.pane === 'playbook' && k2.pane === 'exercises' && k3.pane === 'sessions', JSON.stringify([k1.pane, k2.pane, k3.pane]));
    // the pane is remembered
    await p.evaluate(() => setLibPane('playbook')); await H.settle(p);
    t.check('the chosen pane is kept (lib_pane) and the search box follows it ("Search reads")', await p.evaluate(() => localStorage.getItem('lib_pane') === 'playbook' && document.getElementById('lib-q').placeholder === 'Search reads'));
    await p.evaluate(() => goTo('plan')); await H.settle(p);
    await goLib(p);
    t.check('coming back to the Library opens the pane it was on', (await where(p)).pane === 'playbook');
    await reload(p);
    await goLib(p);
    t.check('and after a reload too', (await where(p)).pane === 'playbook');
    t.check('no page errors (header and tabs)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. Workouts: one tile per row at 2:1, a count on each, no Saved row until something is saved ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    const a = await p.evaluate(() => {
      const tiles = [...document.querySelectorAll('#wl-scroll-train .lc-tile')];
      return {
        tiles: tiles.map(e => ({ cat: e.dataset.cat, name: e.querySelector('.lc-name').textContent, n: e.querySelector('.lc-count').textContent, pic: (r => [Math.round(r.width), Math.round(r.height)])(e.querySelector('.hm-pic').getBoundingClientRect()), top: Math.round(e.getBoundingClientRect().top), left: Math.round(e.getBoundingClientRect().left), h: Math.round(e.getBoundingClientRect().height) })),
        saved: !!document.querySelector('#wl-scroll-train .lc-saved'), saves: document.querySelectorAll('#wl-scroll-train .lb-save').length,
        objs: document.querySelectorAll('#wl-scroll-train .lc-tile .lc-obj svg').length, imgs: document.querySelectorAll('#wl-scroll-train img').length,
      };
    });
    t.check('one tile per category with workouts, in the shelves\' order, each saying how many workouts it holds',
      a.tiles.map(x => x.cat).join() === CATS.map(c => c.id).join() && a.tiles.every((x, i) => x.n === CATS[i].items.filter(it => !it.hidden).length + (CATS[i].items.filter(it => !it.hidden).length === 1 ? ' workout' : ' workouts')), JSON.stringify(a.tiles.map(x => [x.cat, x.n])));
    t.check('the tiles are ONE PER ROW (the same left edge, each below the last) and their picture is 2:1', a.tiles.every(x => x.left === a.tiles[0].left) && a.tiles.every((x, i) => i === 0 || x.top > a.tiles[i - 1].top) && a.tiles.every(x => Math.abs(x.pic[0] - 2 * x.pic[1]) <= 1), JSON.stringify(a.tiles.map(x => x.pic)));
    t.check('the category pictures are wired: a tile shows its picture or, on a load error, the kind\'s glossy object; no text on the picture', a.objs + a.imgs >= a.tiles.length);
    t.check('no Saved row while nothing is saved, and no save mark on a tile', !a.saved && a.saves === 0);
    t.check('no page errors (Workouts)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. a category page: picture, name, one plain sentence, a card per workout, "Read about it"; ← comes back at the same scroll ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(() => window.scrollTo(0, 300)); await H.settle(p);
    const y0 = (await where(p)).y;
    await p.evaluate(() => document.querySelector('#wl-scroll-train .lc-tile[data-cat="strength"]').click()); await shown(p, 'libcat');
    const a = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#lc-list .lw-card')], pic = document.getElementById('lc-pic').getBoundingClientRect(), back = document.querySelector('#screen-libcat .nav-back').getBoundingClientRect();
      return {
        screen: document.querySelector('.screen.active').id, title: document.getElementById('lc-title').textContent, say: document.getElementById('lc-say').textContent, sub: document.getElementById('lc-sub').textContent,
        pic: [Math.round(pic.left), Math.round(pic.width), Math.round(innerWidth)], picRatio: Math.round(pic.width / pic.height * 10) / 10, back: [Math.round(back.width), Math.round(back.height)],
        cards: cards.map(c => ({ name: c.querySelector('.lw-name').textContent, sub: c.querySelector('.lw-sub').textContent, save: c.querySelector('.lb-save').getAttribute('aria-pressed') })),
        reads: [...document.querySelectorAll('#lc-reads .rd-row .rd-t')].map(e => e.textContent), readsH: (document.querySelector('#lc-reads .rd-h') || {}).textContent,
        readBg: (r => r && getComputedStyle(r).backgroundColor)(document.querySelector('#lc-reads .rd-row')),
      };
    });
    const str = CATS.find(c => c.id === 'strength').items.filter(it => !it.hidden);
    t.check('a tile opens its category page: the name, one plain sentence in Amir\'s voice and the count', a.screen === 'screen-libcat' && a.title === 'Strength' && a.say.length > 20 && a.say.length < 140 && a.sub === str.length + ' workouts', JSON.stringify([a.screen, a.title, a.say, a.sub]));
    t.check('its picture runs edge to edge (2:1) with a round back button of 44 px or more', a.pic[0] === 0 && a.pic[1] === a.pic[2] && a.picRatio === 2 && a.back[0] >= 44 && a.back[1] >= 44, JSON.stringify([a.pic, a.picRatio, a.back]));
    t.check('a picture card for every workout in it, each with its minutes · level · kit and an unsaved bookmark',
      a.cards.length === str.length && a.cards.every(c => /^\d+ min · (Easy|Medium|Hard) · \S/.test(c.sub) && c.save === 'false'), JSON.stringify(a.cards));
    // redesign finish (2026-12-09): quiet white rows, so Start stays the page's one black block
    t.check('"Read about it": the reads its workouts are linked to, as quiet white rows', a.readsH === 'Read about it' && a.reads.length > 0 && a.readBg === 'rgb(255, 255, 255)', JSON.stringify([a.readsH, a.reads, a.readBg]));
    await p.evaluate(() => document.querySelector('#screen-libcat .nav-back').click()); await left(p, 'libcat');
    const b = await where(p);
    t.check('← goes back to Workouts at the same scroll', b.screen === 'screen-workouts' && b.pane === 'sessions' && Math.abs(b.y - y0) <= 4, JSON.stringify([b, y0]));
    t.check('no page errors (a category)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. Saved: the bookmark on a card and on the workout page, the Saved row, kept on this phone only ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(() => openLibCat('strength')); await H.settle(p);
    const mark = await p.evaluate(() => { const b = document.querySelector('#lc-list .lb-save'), r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), svg: getComputedStyle(b, '::before').backgroundImage !== 'none' || !!b.querySelector('svg') || getComputedStyle(b, '::before').content !== 'none' }; });
    t.check('the save mark is a tap target of 44 px or more', mark.w >= 44 && mark.h >= 44, JSON.stringify(mark));
    const id0 = await p.evaluate(() => document.querySelector('#lc-list .lb-save').dataset.id);
    await p.evaluate(() => document.querySelector('#lc-list .lb-save').click()); await H.settle(p);
    const s1 = await p.evaluate(id => ({ pressed: document.querySelector('#lc-list .lb-save').getAttribute('aria-pressed'), stored: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^lib_saved_/.test(k)) || 'x') || 'null'), screen: document.querySelector('.screen.active').id }), id0);
    t.check('tapping the bookmark saves it (aria-pressed) without opening the workout; the id is kept on the phone', s1.pressed === 'true' && JSON.stringify(s1.stored) === JSON.stringify([id0]) && s1.screen === 'screen-libcat', JSON.stringify(s1));
    await p.evaluate(() => document.querySelector('#screen-libcat .nav-back').click()); await left(p, 'libcat');
    const row = await p.evaluate(() => { const r = document.querySelector('#wl-scroll-train > :first-child'); return { cls: r.className, text: r.textContent.replace(/\s+/g, ' ').trim(), h: Math.round(r.getBoundingClientRect().height), chips: document.querySelectorAll('#lib-sessions .xl-chip').length }; });
    t.check('a Saved row appears at the top of Workouts, with no count and no filters', /lc-saved/.test(row.cls) && row.text === 'Saved›' && row.h >= 44 && row.chips === 0, JSON.stringify(row));
    await p.evaluate(() => document.querySelector('#wl-scroll-train .lc-saved').click()); await shown(p, 'libcat');
    const sv = await p.evaluate(() => ({ title: document.getElementById('lc-title').textContent, cards: [...document.querySelectorAll('#lc-list .lw-card .lb-save')].map(b => b.dataset.id + ':' + b.getAttribute('aria-pressed')), reads: document.getElementById('lc-reads').children.length }));
    t.check('the Saved row opens a list of the saved workouts, each marked saved', sv.title === 'Saved' && sv.cards.join() === id0 + ':true' && sv.reads === 0, JSON.stringify(sv));
    await p.evaluate(() => document.querySelector('#lc-list .lb-save').click()); await H.settle(p);
    t.check('un-saving there unfills the mark and the card stays until you leave (so a slip can be undone)', await p.evaluate(() => document.querySelector('#lc-list .lb-save').getAttribute('aria-pressed') === 'false' && document.querySelectorAll('#lc-list .lw-card').length === 1));
    await p.evaluate(() => document.querySelector('#screen-libcat .nav-back').click()); await left(p, 'libcat');
    t.check('and the Saved row is gone again', await p.evaluate(() => !document.querySelector('#wl-scroll-train .lc-saved')));
    // the workout page has its own bookmark, which follows the same list
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    const w1 = await p.evaluate(() => { const b = document.getElementById('ws-save'), r = b.getBoundingClientRect(); return { id: b.dataset.id, w: Math.round(r.width), h: Math.round(r.height), on: b.getAttribute('aria-pressed') }; });
    await p.evaluate(() => document.getElementById('ws-save').click()); await H.settle(p);
    const w2 = await p.evaluate(() => ({ on: document.getElementById('ws-save').getAttribute('aria-pressed'), stored: localStorage.getItem(Object.keys(localStorage).find(k => /^lib_saved_/.test(k)) || 'x') }));
    t.check('the workout page has a bookmark (44 px or more) that saves the same way', w1.id === 'full-body-power' && w1.w >= 44 && w1.h >= 44 && w1.on === 'false' && w2.on === 'true' && w2.stored === '["full-body-power"]', JSON.stringify([w1, w2]));
    const sync = await p.evaluate(() => !JSON.stringify(_snapshot()).includes('lib_saved'));
    t.check('the saved list is this phone\'s own: it never syncs to another one', sync);
    t.check('no page errors (Saved)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 5. the search box: Workouts, Reads and Exercises each search their own tab; a new tab starts empty ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    const typed = async v => { await p.fill('#lib-q', v); await H.settle(p); };
    await typed('barbell');
    const w = await p.evaluate(() => [...document.querySelectorAll('#wl-scroll-train .lw-card .lw-name')].map(e => e.textContent));
    const want = sessions.filter(s => /barbell/i.test([s.it.title, s.it.equipment, (s.it.kit || []).join(' ')].join(' '))).map(s => s.it.title);
    t.check('typing on Workouts lists the matching workouts as cards (a word in the name, kit, level or shelf)', w.length > 0 && w.length >= want.length && want.every(n => w.includes(n)), JSON.stringify([w.length, want.length]));
    await typed('zzzz');
    t.check('no match says so in a plain line, with the word', await p.evaluate(() => /Nothing matches “zzzz”/.test(document.getElementById('wl-scroll-train').textContent) && !document.querySelector('#wl-scroll-train .lw-card')));
    await typed('');
    t.check('clearing the box brings the tiles back', await p.evaluate(() => document.querySelectorAll('#wl-scroll-train .lc-tile').length) === CATS.length);
    await p.evaluate(() => setLibPane('playbook')); await H.settle(p);
    await typed('strength');
    const r = await p.evaluate(() => [...document.querySelectorAll('#lib-playbook .pb-row .sr-name, #lib-playbook .pb-latest .lc-name')].map(e => e.textContent));
    t.check('typing on Reads lists the matching reads, and a new tab starts with an empty box', r.length > 0 && r.every(x => reads.some(a => a.it.title === x)), JSON.stringify(r));
    await p.evaluate(() => setLibPane('exercises')); await H.settle(p);
    t.check('switching tab empties the box and the placeholder follows', await p.evaluate(() => document.getElementById('lib-q').value === '' && document.getElementById('lib-q').placeholder === 'Search exercises'));
    t.check('no page errors (search)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 6. Reads: the latest article shows once, then rows with the title, the plain line and the minutes ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(() => setLibPane('playbook')); await H.settle(p);
    const a = await p.evaluate(() => {
      const names = [...document.querySelectorAll('#lib-playbook .pb-latest .lc-name, #lib-playbook .pb-row .sr-name')].map(e => e.textContent);
      const rows = [...document.querySelectorAll('#lib-playbook .pb-row')];
      return { names, latest: document.querySelectorAll('#lib-playbook .pb-latest').length, rows: rows.length, dups: names.length - new Set(names).size,
        oneRow: rows.slice(0, 3).map(r => ({ name: r.querySelector('.sr-name').textContent, dek: (r.querySelector('.pb-dek') || {}).textContent || '', meta: (r.querySelector('.sr-meta') || {}).textContent || '', h: Math.round(r.getBoundingClientRect().height) })) };
    });
    t.check('the latest read shows ONCE (its own picture card, not again in the list) and no article is listed twice', a.latest === 1 && a.dups === 0 && a.names.length === reads.length, JSON.stringify([a.latest, a.dups, a.names.length, reads.length]));
    t.check('each row has its title, its plain line and its minutes, 44 px or more tall', a.oneRow.length === 3 && a.oneRow.every(r => r.name && r.dek.length > 8 && /\d+ min/.test(r.meta) && r.h >= 44), JSON.stringify(a.oneRow));
    // Pictures on the rows (Amir, 2026-12-11): each read's own cover, the small copy in assets/tps/thumb/, at the row's start, 96 x 72, loaded lazily.
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await H.settle(p);
    await H.until(p, () => [...document.querySelectorAll('#lib-playbook .pb-thumb')].filter(i => { const b = i.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; })
      .every(i => i.complete && i.naturalWidth > 0), 5000).catch(() => {});   // the rows on screen have their pictures (the check below says which did not)
    const pic =await p.evaluate(() => {
      const rows = [...document.querySelectorAll('#lib-playbook .pb-row')];
      return rows.map(r => { const box = r.querySelector('.pb-pic'), img = box && box.querySelector('img.pb-thumb'), b = box && box.getBoundingClientRect(), nm = r.querySelector('.sr-b').getBoundingClientRect();
        const a = articleArt(r.dataset.file);
        return { file: r.dataset.file, want: a ? 'thumb/' + a.f + '.webp' : null, src: img ? img.getAttribute('src').split('/tps/')[1] : null, lazy: img ? img.loading : '',
          loaded: img ? img.complete && img.naturalWidth > 0 : false, seen: !!b && b.top < innerHeight && b.bottom > 0, w: b ? Math.round(b.width) : 0, h: b ? Math.round(b.height) : 0, first: !!b && b.right <= nm.left, obj: !!(box && box.querySelector('.pb-obj svg')) }; });
    });
    const bad = pic.filter(x => !x.w || x.first !== true || (x.want ? x.src !== x.want || x.lazy !== 'lazy' || (x.seen && !x.loaded) : !x.obj));
    t.check('every read row shows its own cover first, from the small copy, 96 x 72, lazily: the rows on screen have loaded (a read with no cover shows the object)',
      pic.length === a.rows && pic.some(x => x.seen && x.loaded) && !bad.length && pic.every(x => x.w === 96 && x.h === 72), JSON.stringify(bad.length ? bad.slice(0, 3) : pic.slice(0, 2)));
    t.check('a read with no cover gets the tint and the small object, no <img>', await p.evaluate(() => { const h = pbThumb('articles/mental/no-cover-yet'); return /pb-obj/.test(h) && !/<img/.test(h); }));
    const fs = require('fs'), ART = path.join(__dirname, '..', '..', 'assets', 'tps');
    const covers = fs.readdirSync(ART).filter(f => f.endsWith('.webp')), noThumb = covers.filter(f => !fs.existsSync(path.join(ART, 'thumb', f)));
    t.check('every course picture has its small copy (python scripts/build_tps_thumbs.py)', !noThumb.length, noThumb.join(', '));
    await p.evaluate(() => document.querySelector('#lib-playbook .pb-row').click()); await shown(p, 'article');
    const sc = (await where(p)).screen;
    await p.evaluate(() => document.querySelector('#screen-article .nav-back').click()); await left(p, 'article');
    const b = await where(p);
    t.check('a row opens the article and ← comes back to Reads', sc === 'screen-article' && b.screen === 'screen-workouts' && b.pane === 'playbook', JSON.stringify([sc, b]));
    t.check('no page errors (Reads)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 7. Exercises: the one search box and the chips filter, the rows (movement and kit only), the About sheet ──
  {
    const pattern = { 'barbell-back-squat': 'squat', 'box-jump': 'jump-land', 'dumbbell-bulgarian-split-squat': 'single-leg', 'half-kneeling-pallof-press': 'anti-rotation', 'side-plank': 'anti-lateral-flexion' };
    const spine = H.SPINE.map(e => Object.assign({}, e, { pattern: pattern[e.id] })).concat([{ id: 'goblet-squat', name: 'Goblet Squat', aliases: [], equipment: ['dumbbell'], cues: { good: ['Elbows inside the knees'], bad: [] }, pattern: 'squat' }]);
    const { ctx, p } = await open(browser, { spine });
    await goLib(p);
    await p.evaluate(() => setLibPane('exercises')); await H.settle(p);
    const rows = () => p.evaluate(() => [...document.querySelectorAll('#xl-list .xl-row')].map(r => r.querySelector('b').textContent));
    const base = await rows();
    const a = await p.evaluate(() => {
      const c = (e, ps) => getComputedStyle(e, ps), chips = [...document.querySelectorAll('#xl-chips .xl-chip')], row = document.querySelector('#xl-list .xl-row');
      return {
        ownBox: !!document.getElementById('xl-q'), ph: document.getElementById('lib-q').placeholder,
        chips: chips.map(b => ({ t: b.textContent, on: b.classList.contains('on'), h: Math.round(b.getBoundingClientRect().height), size: parseFloat(c(b).fontSize) })),
        row: row && { name: c(row.querySelector('b')).fontSize, small: [...row.querySelectorAll('*')].filter(e => e.getClientRects().length && e.textContent.trim() && parseFloat(c(e).fontSize) > 0 && parseFloat(c(e).fontSize) < 12).length, text: row.textContent.replace(/\s+/g, ' ').trim() },
        groups: [...document.querySelectorAll('#xl-list .xl-group')].map(g => g.textContent),
      };
    });
    t.check('the Exercises pane has no box of its own: the header\'s search box (placeholder "Search exercises") is its search', !a.ownBox && a.ph === 'Search exercises');
    t.check('the chips are ONE pill style, 44 px or more, nothing under 12 px, one selected (All)', a.chips.length === 4 + new Set(Object.values(pattern)).size && a.chips.every(c => c.h >= 44 && c.size >= 12) && a.chips.filter(c => c.on).length === 1 && a.chips[0].on, JSON.stringify(a.chips));
    t.check('a row is the movement and its kit only (no clay, nothing under 12 px)', a.row && a.row.small === 0, JSON.stringify(a.row));
    t.check('all six exercises are listed, this athlete\'s own first and grouped', base.length === 6 && base[5] === 'Goblet Squat' && /^In your plan/.test(a.groups[0]) && /^Everything else/.test(a.groups[1]), JSON.stringify([base, a.groups]));
    await p.fill('#lib-q', 'squat'); await H.settle(p);
    const sq = await rows();
    t.check('typing in the header\'s box filters the list (squat: the back squat, the split squat and the goblet squat)', sq.length === 3 && sq.every(n => /squat/i.test(n)), JSON.stringify(sq));
    await p.fill('#lib-q', 'zzzz'); await H.settle(p);
    t.check('a search with no match says so, in a plain line', await p.evaluate(() => /Nothing matches/.test(document.querySelector('#xl-list .xl-empty').textContent) && !document.querySelector('#xl-list .xl-row')));
    await p.fill('#lib-q', ''); await H.settle(p);
    await p.evaluate(() => [...document.querySelectorAll('#xl-chips .xl-chip')].find(b => b.textContent === 'Single leg').click()); await H.settle(p);
    const sl = await rows(), on = await p.evaluate(() => [...document.querySelectorAll('#xl-chips .xl-chip.on')].map(b => b.textContent));
    t.check('a pattern chip filters the list and becomes the selected one', sl.join() === 'Dumbbell Bulgarian Split Squat' && on.join() === 'Single leg', JSON.stringify([sl, on]));
    await p.evaluate(() => [...document.querySelectorAll('#xl-chips .xl-chip')].find(b => b.textContent === 'In your plan').click()); await H.settle(p);
    const mine = await rows();
    t.check('"In your plan" lists only the exercises in the current programme (not the goblet squat)', mine.length === 5 && mine.includes('Barbell Back Squat') && !mine.includes('Goblet Squat'), JSON.stringify(mine));
    await p.evaluate(() => [...document.querySelectorAll('#xl-chips .xl-chip')].find(b => b.textContent === 'All').click()); await H.settle(p);
    await p.evaluate(() => document.querySelector('#xl-list .xl-row[data-id="barbell-back-squat"]').click()); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible')); await H.settle(p);
    const sheet = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { shown: ov.classList.contains('visible'), text: ov.querySelector('.readiness-modal').textContent.replace(/\s+/g, ' ').slice(0, 200) }; });
    t.check('a row opens the About sheet for that exercise', sheet.shown && /Barbell Back Squat/.test(sheet.text), JSON.stringify(sheet));
    t.check('the sheet\'s Back closes it and the Exercises pane is still there', await (async () => { await p.goBack(); await H.until(p, () => !document.getElementById('hist-overlay').classList.contains('visible')); await H.settle(p); const w = await where(p); const o = await p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible')); return w.pane === 'exercises' && !o; })());
    t.check('no page errors (Exercises)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 8. a workout page, redrawn (Amir, 2026-12-12, the board's mockup: "build it"): the picture carrying the chip, the name and ONE line of facts; Amir's
  //    intro as his comment (photo, two lines, More) with Before you start as its last row (a sheet with every caution, When to stop gone); the cards;
  //    Read next at the end; Start pinned over the tab bar with Train mode as one link; no finish before Start, only "Did it already? Mark as done" ──
  {
    const wk = sessions.find(s => s.key === FULL), oth = sessions.find(s => s.key === OTHER);
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(() => openLibCat('strength')); await H.settle(p);
    await p.evaluate(() => document.querySelector('#lc-list .lw-open[data-file$="full-body-power"]').click()); await shown(p, 'workout');
    const info = () => p.evaluate(() => { const btn = document.getElementById('ws-before-btn'); return { row: !!btn && !btn.hidden && !!btn.getClientRects().length, n: document.getElementById('ws-before-n').textContent, rowH: btn ? Math.round(btn.getBoundingClientRect().height) : 0 }; });
    const a = await p.evaluate(() => {
      const c = (e, ps) => getComputedStyle(e, ps), pic = document.getElementById('ws-pic').getBoundingClientRect(), back = document.querySelector('#screen-workout .nav-back').getBoundingClientRect(), r = id => document.getElementById(id).getBoundingClientRect();
      const head = r('ws-head'), av = document.querySelector('#ws-why .ws-why-av img'), body = document.getElementById('ws-why-body'), st = document.getElementById('ws-start');
      return {
        pic: [Math.round(pic.left), Math.round(pic.width), Math.round(innerWidth), Math.round(pic.width / pic.height * 100) / 100], back: [Math.round(back.width), Math.round(back.height)],
        title: document.getElementById('ws-title').textContent, titleColor: c(document.getElementById('ws-title')).color, onPic: head.top >= pic.top && head.bottom <= pic.bottom + 1,
        line: document.getElementById('ws-line').textContent.replace(/\s+/g, ' ').trim(), oldGone: !document.getElementById('ws-by') && !document.getElementById('ws-facts') && !document.getElementById('ws-stop'),
        face: av && av.getAttribute('src'), faceW: av ? Math.round(av.getBoundingClientRect().width) : 0, clamp: c(body).webkitLineClamp, lines: Math.round((body.clientHeight - parseFloat(c(body).paddingTop)) / parseFloat(c(body).lineHeight)),
        more: !document.getElementById('ws-why-more').hidden, whyAll: [...body.querySelectorAll('p')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).join(' '),
        reads: [...document.querySelectorAll('#ws-reads .rd-row .rd-t')].map(e => e.textContent), thumbs: document.querySelectorAll('#ws-reads .pb-pic').length, nextH: document.querySelector('#ws-next .ws-next-h').textContent,
        top: { why: r('ws-why').top, body: r('ws-body').top, next: r('ws-next').top, mark: r('ws-markdone').top },
        start: { text: document.querySelector('.ws-start-b').textContent, h: Math.round(document.querySelector('.ws-start-b').getBoundingClientRect().height), bg: c(document.querySelector('.ws-start-b')).backgroundColor,
          fixed: c(st).position === 'fixed', bottom: Math.round(innerHeight - st.getBoundingClientRect().bottom), tabsTop: Math.round(document.getElementById('global-tabs').getBoundingClientRect().top), stBottom: Math.round(st.getBoundingClientRect().bottom),
          link: (document.querySelector('#ws-mode .ws-mode-l') || {}).textContent },
        finish: document.getElementById('ws-finish').hidden, markLink: !document.getElementById('ws-markdone').hidden && document.getElementById('ws-markdone').textContent.replace(/\s+/g, ' ').trim(),
        cards: document.querySelectorAll('#ws-body .checklist-item').length,
      };
    });
    t.check('the picture runs edge to edge (4:3) under a round back button of 44 px or more', a.pic[0] === 0 && a.pic[1] === a.pic[2] && Math.abs(a.pic[3] - 1.33) < .02 && a.back[0] >= 44 && a.back[1] >= 44, JSON.stringify([a.pic, a.back]));
    t.check('the chip, the name (white) and ONE line of facts sit on the picture; By Amir, the icon rows and When to stop are gone',
      a.onPic && a.title === wk.it.title && a.titleColor === 'rgb(255, 255, 255)' && a.line === [wk.it.duration, wk.it.level, wk.it.equipment].filter(Boolean).join(' · ') && a.oldGone, JSON.stringify([a.onPic, a.title, a.titleColor, a.line]));
    const intro = [].concat(fullIt.intro || []).map(x => x.replace(/\s+/g, ' ').trim());
    t.check('Amir\'s intro is his comment: his photo, two lines, More (every paragraph in it)', /coach\.jpg/.test(a.face || '') && a.faceW >= 32 && a.clamp === '2' && a.lines <= 2 && a.more && a.whyAll === intro.join(' '), JSON.stringify([a.face, a.faceW, a.clamp, a.lines, a.more]));
    await p.evaluate(() => document.getElementById('ws-why-more').click()); await H.settle(p);
    t.check('More opens the whole intro, and says Less', await p.evaluate(() => { const b = document.getElementById('ws-why-body'); return document.getElementById('ws-why').classList.contains('open') && b.scrollHeight <= b.clientHeight + 2 && document.getElementById('ws-why-more').textContent === 'Less'; }));
    t.check('Read next ends the page: the workout\'s reads, each with its picture, in the order of its `reads`', a.nextH === 'Read next' && a.reads.length === fullIt.reads.length && a.thumbs === a.reads.length && a.top.next > a.top.body, JSON.stringify([a.reads, fullIt.reads]));
    t.check('the page runs: Amir\'s comment, the cards, Read next, then Did it already? Mark as done', a.top.why < a.top.body && a.top.body < a.top.next && a.top.next < a.top.mark && a.cards > 0 && a.markLink === 'Did it already? Mark as done', JSON.stringify([a.top, a.markLink]));
    t.check('Start is the black button, 48 px or more, pinned over the tab bar, with Train mode as one link under it', a.start.text === 'Start' && a.start.h >= 48 && a.start.bg === 'rgb(23, 23, 28)' && a.start.fixed && a.start.stBottom <= a.start.tabsTop + 1
      && /On the list · Train mode instead|In Train mode · List instead/.test(a.start.link || ''), JSON.stringify(a.start));
    t.check('no finish before Start: no minutes, no how hard, no Done on the page', a.finish, JSON.stringify(a.finish));
    // Before you start: every caution, on one sheet, from the comment's last row
    const flat = r => (typeof r === 'string' ? r : (r.label ? r.label + ' ' : '') + r.text).replace(/\s+/g, ' ').trim();
    const STOP = /^(stop now|stop and get it (checked|looked at)|not today|a day or two later)$/i;
    const isStop = r => typeof r !== 'string' && STOP.test(String(r.label || '').trim());
    const want = wk.it.before.filter(r => !isStop(r)).concat(wk.it.before.filter(isStop)).map(flat);
    const f1 = await info();
    t.check('Before you start is the comment\'s last row, with its count, 44 px or more', f1.row && f1.n === want.length + (want.length === 1 ? ' thing' : ' things') && f1.rowH >= 44, JSON.stringify(f1));
    await p.evaluate(() => document.getElementById('ws-before-btn').click()); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible')); await H.settle(p);
    const sh = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'), m = ov.querySelector('.readiness-modal'); return { on: ov.classList.contains('visible'), title: (m.querySelector('.cs-name') || {}).textContent, lis: [...m.querySelectorAll('.cs-card li')].map(x => x.textContent.replace(/\s+/g, ' ').trim()) }; });
    t.check('it opens one sheet holding EVERY caution, the workout\'s own first, then the stop rows When to stop held', sh.on && sh.title === 'Before you start' && sh.lis.length === want.length && sh.lis.every((x, i) => x.replace('. ', ' ') === want[i] || x === want[i]), JSON.stringify(sh));
    await p.evaluate(() => closeHistorySheet()); await H.until(p, () => !document.getElementById('hist-overlay').classList.contains('visible')); await H.settle(p);
    // the other workout has its own count and its own stop row
    await p.evaluate(() => document.querySelector('#screen-workout .nav-back').click()); await left(p, 'workout');
    const back1 = await where(p);
    t.check('← goes back to the category page it came from', back1.screen === 'screen-libcat', JSON.stringify(back1));
    await p.evaluate(k => openWorkout(k), OTHER); await H.settle(p);
    const o1 = await info();
    const othOwn = oth.it.before.filter(r => !isStop(r)), othStop = oth.it.before.filter(isStop);
    const othN = othOwn.length + othStop.length;
    t.check('it is per workout: another one has its own count (every caution), or no row when it has none', o1.row === (othN > 0) && (!othN || o1.n === othN + (othN === 1 ? ' thing' : ' things')), JSON.stringify([o1, othN]));
    await p.evaluate(() => document.querySelector('#screen-workout .nav-back').click()); await left(p, 'workout');
    // a workout hidden from athletes is not in the Library, but the link still opens it
    const hid = await p.evaluate(() => ({ listed: libAllWorkouts().some(x => x.w.id === 'front-rack-rescue'), known: !!_libItems['workouts/strength/front-rack-rescue'] || Object.keys(_libItems || {}).some(k => /front-rack-rescue/.test(k)) }));
    t.check('Front-Rack Rescue is hidden from athletes (not in the shelves or the count)', !hid.listed, JSON.stringify(hid));
    t.check('no page errors (a workout page)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // storage that cannot be read or written (a private window): the pane is Workouts, nothing throws, the save mark just does not stay
  {
    const { ctx, p } = await open(browser);
    await p.evaluate(() => {
      const og = Storage.prototype.getItem, os = localStorage.setItem;
      const blocked = k => k === 'lib_pane' || /^lib_saved_/.test(k);
      localStorage.getItem = k => { if (blocked(k)) throw new Error('blocked'); return og.call(localStorage, k); };
      localStorage.setItem = (k, v) => { if (blocked(k)) throw new Error('blocked'); return os.call(localStorage, k, v); };
    });
    await goLib(p);
    await p.evaluate(() => document.getElementById('lib-tab-playbook').click()); await onPane(p, 'playbook');
    const w1 = await where(p);
    await p.evaluate(() => openLibCat('strength')); await H.settle(p);
    await p.evaluate(() => document.querySelector('#lc-list .lb-save').click()); await H.settle(p);
    t.check('storage blocked: the tabs still work and a tap on the bookmark breaks nothing', w1.pane === 'playbook' && p.errs.length === 0, JSON.stringify([w1, p.errs]));
    await ctx.close();
  }

  // ── 9. an article ends with "Train it" and the linked workout's card; the deep links ──
  {
    const art = reads.find(r => LIB.workout.some(c => c.items.some(it => (it.reads || []).includes(r.it.id)))) || reads[0];
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(() => setLibPane('playbook')); await H.settle(p);
    await p.evaluate(k => openArticle(k), art.key); await H.settle(p);
    const a = await p.evaluate(() => {
      const pic = document.getElementById('ar-pic').getBoundingClientRect(), back = document.querySelector('#screen-article .nav-back').getBoundingClientRect(), tr = document.getElementById('ar-train');
      return { screen: document.querySelector('.screen.active').id, title: document.getElementById('ar-title').textContent, plain: document.getElementById('ar-plain').textContent,
        pic: [Math.round(pic.left), Math.round(pic.width), Math.round(innerWidth)], back: [Math.round(back.width), Math.round(back.height)],
        trainH: (tr.querySelector('h2') || {}).textContent, cards: [...tr.querySelectorAll('.lw-card .lw-name')].map(e => e.textContent), after: tr.getBoundingClientRect().top > document.getElementById('ar-body').getBoundingClientRect().top };
    });
    const linked = [].concat(...LIB.workout.map(c => c.items.filter(it => !it.hidden && (it.reads || []).includes(art.it.id)).map(it => it.title)));
    t.check('an article opens on its picture (edge to edge, a round back button) with its title', a.screen === 'screen-article' && a.title === art.it.title && a.pic[0] === 0 && a.pic[1] === a.pic[2] && a.back[0] >= 44, JSON.stringify([a.screen, a.title, a.pic, a.back]));
    t.check('it ends with "Train it" and the card of every workout linked to it', a.trainH === 'Train it' && a.cards.length === linked.length && linked.every(n => a.cards.includes(n)) && a.after, JSON.stringify([a.trainH, a.cards, linked]));
    await p.evaluate(() => document.querySelector('#ar-train .lw-open').click()); await shown(p, 'workout');
    const w = await where(p);
    await p.evaluate(() => document.querySelector('#screen-workout .nav-back').click()); await left(p, 'workout');
    const b = await where(p);
    t.check('the card opens the workout and its ← comes back to the article', w.screen === 'screen-workout' && b.screen === 'screen-article', JSON.stringify([w, b]));
    await p.evaluate(() => document.querySelector('#screen-article .nav-back').click()); await left(p, 'article');
    t.check('and the article\'s ← comes back to Reads', (await where(p)).pane === 'playbook');
    // a workout's own Read next opens the article and comes back to the workout
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await p.evaluate(() => document.querySelector('#ws-reads .rd-row').click()); await shown(p, 'article');
    const r1 = await where(p);
    await p.evaluate(() => document.querySelector('#screen-article .nav-back').click()); await left(p, 'article');
    const r2 = await where(p);
    t.check('Read next opens the article and ← comes back to the workout', r1.screen === 'screen-article' && r2.screen === 'screen-workout', JSON.stringify([r1, r2]));
    t.check('no page errors (an article)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
    // the deep links
    const d = await open(browser, { query: '?article=' + art.key, stub: { demo: H.fixture() } });
    await shown(d.p, 'article', 10000);
    const da = await d.p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, title: document.getElementById('ar-title').textContent }));
    t.check('the ?article= deep link opens the article', da.screen === 'screen-article' && da.title === art.it.title, JSON.stringify(da));
    await d.p.evaluate(() => document.querySelector('#screen-article .nav-back').click()); await left(d.p, 'article');
    t.check('and its ← goes to the Library', (await where(d.p)).screen === 'screen-workouts');
    await d.ctx.close();
    const w2 = await open(browser, { query: '?workout=' + OTHER, stub: { demo: H.fixture() } });
    await shown(w2.p, 'workout', 10000);
    const dw = await w2.p.evaluate(() => ({ screen: document.querySelector('.screen.active').id, title: document.getElementById('ws-title').textContent }));
    t.check('the ?workout= deep link opens the workout', dw.screen === 'screen-workout' && dw.title === sessions.find(x => x.key === OTHER).it.title, JSON.stringify(dw));
    await w2.p.evaluate(() => document.querySelector('#screen-workout .nav-back').click()); await left(w2.p, 'workout');
    t.check('and its ← goes to the Library', (await where(w2.p)).screen === 'screen-workouts');
    await w2.ctx.close();
  }

  // ── 10. in the demo there is no server record to write: Done stays on the phone ──
  {
    const prog = H.fixture();
    const { ctx, p } = await open(browser, { query: '?client=demo', prog, stub: { demo: prog } });
    await goLib(p);
    const d = await p.evaluate(() => ({ demo: !!window.IS_DEMO, tiles: document.querySelectorAll('#wl-scroll-train .lc-tile').length }));
    t.check('in the demo the Library still lists every category', d.demo && d.tiles === CATS.length, JSON.stringify(d));
    await p.evaluate(() => openWorkout('strength/full-body-power')); await H.settle(p);
    t.check('in the demo a workout has its Mark as done too, as the link at the end (it is kept on the phone and sends nothing, section 11c)', await p.evaluate(() => document.getElementById('ws-markdone').hidden === false));
    await ctx.close();
  }
  // ── 11. Mark as done (2026-12-12): before Start the finish is not on the page; "Did it already? Mark as done" at its end opens it. The minutes are the
  //    workout's own length and cannot be changed; how hard is 1 to 10, as the training day asks, and Done waits for it ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    t.check('before Start the finish is hidden and the link at the end says Did it already? Mark as done',
      await p.evaluate(() => document.getElementById('ws-finish').hidden && !document.getElementById('ws-markdone').hidden && /Did it already\? Mark as done/.test(document.getElementById('ws-markdone').textContent.replace(/\s+/g, ' '))));
    await p.evaluate(() => document.getElementById('ws-markdone').click()); await H.settle(p);
    const m = await p.evaluate(() => {
      const c = (e, ps) => getComputedStyle(e, ps), b = document.getElementById('ws-done-btn'), n = document.getElementById('ws-done-note'), a = document.getElementById('ws-ask');
      return { shown: !document.getElementById('ws-finish').hidden, link: !document.getElementById('ws-markdone').hidden, text: b.textContent, note: n.textContent, h: Math.round(b.getBoundingClientRect().height), radius: c(b).borderTopLeftRadius,
        mins: (a.querySelector('.ws-mins') || {}).textContent, input: !!a.querySelector('input'), q: (a.querySelector('.complete-rpe-label') || {}).textContent, n: a.querySelectorAll('.complete-rpe-btn').length, picked: a.querySelectorAll('.complete-rpe-btn.selected').length };
    });
    t.check('it opens the finish: the workout\'s 50 min as text (no box to change it), How hard was that session? 1 to 10 with none picked, then Mark as done',
      m.shown && !m.link && /^50\s*min\s*The workout.s length$/.test((m.mins || '').replace(/\s+/g, ' ').replace(/(\d+) min/, '$1 min')) && !m.input && m.q === 'How hard was that session?' && m.n === 10 && m.picked === 0
      && m.text === 'Mark as done' && m.h >= 56 && m.radius === '999px' && /^Tap when you finish\. It ticks your Session habit\.$/.test(m.note), JSON.stringify(m));
    // UI-22 (Amir, 2026-12-12: "we have ui rules, in there all the rpe options have the same color"): one hue, Strength's blue, darker with the number
    const hues = await p.evaluate(() => [...document.querySelectorAll('#ws-ask .complete-rpe-btn')].map(b => {
      const m = getComputedStyle(b).backgroundColor.match(/[\d.]+/g).map(Number), [r, g, bl] = m.map(x => x / 255), mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn;
      const h = !d ? 0 : mx === r ? 60 * (((g - bl) / d) % 6) : mx === g ? 60 * ((bl - r) / d + 2) : 60 * ((r - g) / d + 4);
      return { h: Math.round((h + 360) % 360), l: Math.round((mx + mn) / 2 * 100) };
    }));
    t.check('UI-22: the ten keys are one hue (Strength\'s blue), each darker than the one before', hues.length === 10 && hues.every(x => Math.abs(x.h - hues[9].h) <= 12) && hues.every((x, i) => !i || x.l <= hues[i - 1].l), JSON.stringify(hues));
    await p.evaluate(() => document.getElementById('ws-done-btn').click()); await H.settle(p);
    const n0 = await p.evaluate(() => ({ note: document.getElementById('ws-done-note').textContent, calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').length }));
    t.check('Done with no rating sends nothing and asks how hard', n0.calls === 0 && n0.note === 'How hard was it? Tap a number, 1 to 10.', JSON.stringify(n0));
    await p.evaluate(() => document.querySelector('#ws-ask .complete-rpe-btn[data-rpe="8"]').click()); await H.settle(p);
    await p.evaluate(() => document.getElementById('ws-done-btn').click()); await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'log_library_session') && document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const d = await p.evaluate(() => {
      const c = (e, ps) => getComputedStyle(e, ps), b = document.getElementById('ws-done-btn');
      const calls = (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').map(x => x[1]);
      return { text: b.textContent, done: b.classList.contains('is-done'), note: document.getElementById('ws-done-note').textContent, calls, stored: !!localStorage.getItem('wkdone_full-body-power'), link: !document.getElementById('ws-markdone').hidden };
    });
    t.check('rated 8, it writes the row once with 50 min, RPE 8 and its band "hard", and the done state says "Done today ✓"',
      d.calls.length === 1 && d.calls[0].p_slug === 'workouts/strength/full-body-power' && d.calls[0].p_minutes === 50 && d.calls[0].p_rpe === 8 && d.calls[0].p_effort === 'hard'
      && d.text === 'Done today ✓' && d.done && d.note === "Done. I'll see it." && d.stored && !d.link, JSON.stringify(d));
    t.check('no page errors (Mark as done)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 11a. Stage156: Done records the minutes and how hard, and waits on the phone until the server has it (no finished session lost) ──
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await p.evaluate(() => { wsOpenMarkDone(); wsPickRpe(5); window.__STUB.mode = 'offline'; document.getElementById('ws-done-btn').click(); });
    await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length === 1); await H.until(p, () => document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const off = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]'), note: document.getElementById('ws-done-note').textContent, text: document.getElementById('ws-done-btn').textContent, askHidden: document.getElementById('ws-ask').hidden }));
    t.check('offline: the Done waits on the phone with 50 min and RPE 5 (normal), and says so', off.q.length === 1 && off.q[0].p_minutes === 50 && off.q[0].p_rpe === 5 && off.q[0].p_effort === 'normal' && off.q[0].p_slug === 'workouts/strength/full-body-power'
      && off.note === "Saved on your phone. It goes to Amir when you're back online." && off.text === 'Done today ✓' && off.askHidden, JSON.stringify(off));
    await p.evaluate(() => { window.__STUB.mode = 'online'; window.dispatchEvent(new Event('online')); });
    await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length === 0); await H.until(p, () => document.getElementById('ws-done-note').textContent === "Done. I'll see it."); await H.settle(p);
    const on = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]'),
      calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').map(x => x[1]), note: document.getElementById('ws-done-note').textContent }));
    const last = on.calls[on.calls.length - 1] || {};
    t.check('back online: it goes with its minutes, RPE and date, the queue is empty and the line says Amir sees it',
      on.q.length === 0 && last.p_minutes === 50 && last.p_rpe === 5 && /^\d{4}-\d{2}-\d{2}$/.test(last.p_on || '') && on.note === "Done. I'll see it.", JSON.stringify(on));
    const sync = await p.evaluate(() => !JSON.stringify(_snapshot()).includes('_lsq'));
    t.check('the Library queue never syncs to another phone', sync);
    t.check('no page errors (the Library queue)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 11c. Starting a workout works like a training day (stage 6, Amir 2026-12-08 "i agree"): one black Start, the slim bar, the cards' set logs, the rest sheet,
  //        ⋯ (Pause, One set at a time, Stop here, Reset), the finish card and ONE Done that sends the sets as `log` through the Library queue ──
  {
    const stepsOf = p => p.evaluate(() => {
      const cs = [...document.querySelectorAll('#ws-body .checklist-item[data-sets]:not(.round-group)')].filter(c => c.querySelector('.ex-set-check') && !c.closest('.dv-grp.is-warm'));
      return cs.map(c => c.querySelector('.item-name').textContent.trim());
    });
    const tickFirst = (p, n) => p.evaluate(k => {   // tick the first set of the k-th set card, with a weight
      const cs = [...document.querySelectorAll('#ws-body .checklist-item[data-sets]:not(.round-group)')].filter(c => c.querySelector('.ex-set-check') && !c.closest('.dv-grp.is-warm'));
      const c = cs[k]; if (c.classList.contains('collapsed')) toggleExpand(c);
      const row = c.querySelector('.ex-set-row'), w = row.querySelector('.ex-set-weight'); w.value = '40'; w.dispatchEvent(new Event('input'));
      row.querySelector('.ex-set-check').click();
      return c.querySelector('.item-name').textContent.trim();
    }, n);
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    const pre = await p.evaluate(() => ({ start: document.querySelector('.ws-start-b').textContent, bar: !document.getElementById('ws-barwrap').hidden, link: !document.getElementById('ws-markdone').hidden, fin: document.getElementById('ws-finish').hidden, cards: document.querySelectorAll('#ws-body .ex-set-log').length }));
    t.check('before Start: the black Start, no bar, the cards carry their set logs, no finish, and Mark as done is the link at the end', pre.start === 'Start' && !pre.bar && pre.link && pre.fin && pre.cards > 0, JSON.stringify(pre));
    await p.evaluate(() => document.querySelector('.ws-start-b').click()); await H.until(p, () => !document.getElementById('ws-barwrap').hidden); await H.settle(p);
    const b = await p.evaluate(() => {
      const bar = document.getElementById('timer-ws'), r = bar.getBoundingClientRect(), bg = getComputedStyle(bar).backgroundColor;
      return { slim: bar.classList.contains('slim'), running: bar.classList.contains('running'), sets: bar.querySelector('.stb-sets-t').textContent, bottom: Math.round(innerHeight - r.bottom), h: Math.round(r.height),
        startGone: document.getElementById('ws-start').hidden, tabs: getComputedStyle(document.getElementById('global-tabs')).display, bg, readiness: !!document.querySelector('#screen-workout .rdy, .readiness-modal.visible'),
        doneHidden: document.getElementById('ws-finish').hidden && document.getElementById('ws-markdone').hidden, total: document.querySelectorAll('#ws-body .ex-set-row').length,
        warm: (w => !!w && !!w.querySelector('.section-title') && [...w.querySelectorAll('.checklist-item')].every(c => c.getBoundingClientRect().height > 0))(document.querySelector('#ws-body .dv-grp.is-warm')),
        trays: [...document.querySelectorAll('#ws-body .dv-grp')].map(g => g.className.replace('dv-grp ', '') + ':' + g.querySelectorAll(':scope > .checklist-item').length).join(' ') };
    });
    t.check('Start opens the black bar at the foot (clock running, "0 of N sets"), hides Start and the tab bar, asks no check-in',
      b.slim && b.running && /^0 of \d+ sets$/.test(b.sets) && b.h >= 60 && b.bottom < 24 && b.startGone && b.tabs === 'none' && !b.readiness && b.doneHidden, JSON.stringify(b));
    t.check('The warm-up is a tray of its own, its title and every row showing (2026-12-12)', b.warm, JSON.stringify(b.warm));
    t.check('Every block is a tray in its family\'s colour: the warm-up grey, Power orange, Primary blue, Accessory teal, Core yellow, each with its own cards', b.trays === 'is-warm:5 k-pow:1 k-str:2 k-acc:2 k-core:1', b.trays);
    const names = await stepsOf(p);
    const first = await tickFirst(p, 0); await H.until(p, () => /^1 of/.test(document.querySelector('#timer-ws .stb-sets-t').textContent)); await H.settle(p);
    const s1 = await p.evaluate(nm => {
      const c = [...document.querySelectorAll('#ws-body .checklist-item')].find(x => x.querySelector('.item-name').textContent.trim() === nm);
      const log = JSON.parse(localStorage.getItem(ATHLETE_ID + '_wsset_full-body-power_' + nm.replace(/\s+/g, '_')) || '[]');
      return { bar: document.querySelector('#timer-ws .stb-sets-t').textContent, ring: c.style.getPropertyValue('--p'), log0: log[0], progKey: localStorage.getItem(ATHLETE_ID + '_setlog_' + nm.replace(/\s+/g, '_')), conf: document.getElementById('confirm-ws').classList.contains('visible'), confText: document.querySelector('#confirm-ws .confirm-text').textContent };
    }, first);
    t.check('a set logs: the bar counts it, the card\'s ring fills by its share, the weight and tick are saved under the workout\'s own key and the programme\'s log is untouched',
      /^1 of \d+ sets$/.test(s1.bar) && Number(s1.ring) > 0 && Number(s1.ring) < 100 && s1.log0 && s1.log0.d === true && s1.log0.w === '40' && s1.progKey === null && s1.conf && s1.confText === 'In progress', JSON.stringify(s1));
    // the ⋯ menu
    await p.evaluate(() => toggleBarMore('ws')); await H.until(p, () => document.getElementById('timer-ws').classList.contains('open')); await H.settle(p);
    const m = await p.evaluate(() => ({ items: [...document.querySelectorAll('#timer-ws .stb-menu .stbm-i')].filter(x => x.offsetParent).map(x => x.textContent.trim()), open: document.getElementById('timer-ws').classList.contains('open') }));
    t.check('⋯ holds Pause, Rest timer, Train mode, Stop here and Reset (2026-12-11)', m.open && m.items.join() === 'Pause,Rest timer,Train mode,Stop here,Reset', JSON.stringify(m));
    await p.evaluate(() => barPause('ws')); await H.settle(p);
    const pz = await p.evaluate(() => { const t0 = JSON.parse(localStorage.getItem(ATHLETE_ID + '_wstimer_full-body-power')); return { running: t0.running, label: document.querySelector('#timer-ws .stbm-pt').textContent, bar: document.getElementById('timer-ws').classList.contains('running') }; });
    t.check('Pause stops the clock (and ⋯ then offers Resume)', pz.running === false && pz.label === 'Resume' && !pz.bar, JSON.stringify(pz));
    await p.evaluate(() => barPause('ws')); await H.settle(p);
    // the rest sheet
    await p.evaluate(() => barRest('ws')); await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible')); await H.settle(p);
    const rs = await p.evaluate(() => ({ open: document.getElementById('timerOverlay').classList.contains('visible'), name: document.getElementById('timer-exercise-name').textContent }));
    t.check('the bar\'s Rest opens the rest sheet', rs.open, JSON.stringify(rs));
    await p.evaluate(() => closeTimer()); await H.settle(p);
    // a reload keeps the session
    await reload(p);
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.until(p, () => !document.getElementById('ws-barwrap').hidden); await H.settle(p);
    const rl = await p.evaluate(() => ({ bar: !document.getElementById('ws-barwrap').hidden, sets: document.querySelector('#timer-ws .stb-sets-t').textContent, row: document.querySelector('#ws-body .ex-set-row.done') ? 1 : 0, w: (document.querySelector('#ws-body .ex-set-row.done .ex-set-weight') || {}).value }));
    t.check('a reload mid-session brings the bar back with the logged set and its weight', rl.bar && /^1 of \d+ sets$/.test(rl.sets) && rl.row === 1 && rl.w === '40', JSON.stringify(rl));
    // Stop here: two taps, then the card is early
    await p.evaluate(() => toggleBarMore('ws')); await H.until(p, () => document.getElementById('timer-ws').classList.contains('open')); await H.settle(p);
    await p.evaluate(() => document.querySelector('#timer-ws .session-timer-finish').click()); await H.settle(p);
    const arm1 = await p.evaluate(() => ({ text: document.querySelector('#timer-ws .session-timer-finish').textContent, early: document.getElementById('confirm-ws').classList.contains('early') }));
    await p.evaluate(() => document.querySelector('#timer-ws .session-timer-finish').click()); await H.until(p, () => document.getElementById('confirm-ws').classList.contains('early')); await H.settle(p);
    const early = await p.evaluate(() => { const c = document.getElementById('confirm-ws'); return { early: c.classList.contains('early'), ready: c.classList.contains('ready'), h: c.querySelector('.fin-h').textContent, fin: !document.getElementById('ws-finish').hidden, back: !c.querySelector('.confirm-back').hidden }; });
    t.check('Stop here takes two taps, then the finish card says where you stopped and Minutes, How hard and Done show', arm1.text === 'Tap again to stop here' && !arm1.early && early.early && early.ready && /^Stopped at 1 of \d+ sets$/.test(early.h) && early.fin && early.back, JSON.stringify([arm1, early]));
    await p.evaluate(() => keepGoing('ws')); await H.settle(p);
    t.check('Keep going goes back to the session', await p.evaluate(() => document.getElementById('ws-finish').hidden && !document.getElementById('confirm-ws').classList.contains('early')));
    // Reset: two taps clear it
    await p.evaluate(() => toggleBarMore('ws')); await H.until(p, () => document.getElementById('timer-ws').classList.contains('open')); await H.settle(p);
    await p.evaluate(() => document.querySelector('#timer-ws .session-timer-reset').click()); await H.settle(p);
    const stillThere = await p.evaluate(() => !!localStorage.getItem(ATHLETE_ID + '_wstimer_full-body-power'));
    await p.evaluate(() => document.querySelector('#timer-ws .session-timer-reset').click()); await H.until(p, () => !document.getElementById('ws-start').hidden && document.getElementById('ws-barwrap').hidden); await H.settle(p);
    const rz = await p.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => /_ws(timer|set|sess|rpe)/.test(k)), bar: !document.getElementById('ws-barwrap').hidden, start: !document.getElementById('ws-start').hidden, done: document.querySelectorAll('#ws-body .ex-set-row.done').length, tabs: getComputedStyle(document.getElementById('global-tabs')).display }));
    t.check('Reset is two taps and puts the workout back as it was before Start (no clock, no sets, Start and the tab bar are back)', stillThere && rz.keys.length === 0 && !rz.bar && rz.start && rz.done === 0 && rz.tabs !== 'none', JSON.stringify(rz));
    // a whole session, offline Done
    await p.evaluate(() => document.querySelector('.ws-start-b').click()); await H.until(p, () => !document.getElementById('ws-barwrap').hidden); await H.settle(p);
    await p.evaluate(() => { document.querySelectorAll('#ws-body .checklist-item').forEach(c => { if (!c.classList.contains('checked')) toggleCheckOnly(c, 'ws'); }); });
    await H.until(p, () => document.getElementById('confirm-ws').classList.contains('ready')); await H.settle(p);
    const rd = await p.evaluate(() => { const c = document.getElementById('confirm-ws'), a = document.getElementById('ws-ask'); return { cls: c.className, h: c.querySelector('.fin-h').textContent, mins: (a.querySelector('.ws-mins') || {}).textContent, input: !!a.querySelector('input'), btn: document.getElementById('ws-done-btn').textContent, rpe: a.querySelectorAll('.complete-rpe-btn').length }; });
    t.check('every set ticked: the finish card says Workout done, with the minutes from the clock (not to be changed), How hard 1 to 10 and one Done',
      /ready/.test(rd.cls) && rd.h === 'Workout done' && /^\d+\s*min\s*From your clock$/.test((rd.mins || '').replace(/\s+/g, ' ')) && !rd.input && rd.btn === 'Done' && rd.rpe === 10, JSON.stringify(rd));
    const clockMin = await p.evaluate(() => Math.max(1, Math.round(timerElapsedMs('ws') / 60000)));
    await p.evaluate(() => { wsPickRpe(9); window.__STUB.mode = 'offline'; document.getElementById('ws-done-btn').click(); });
    await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length === 1); await H.until(p, () => document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const q = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]'), btn: document.getElementById('ws-done-btn').textContent, note: document.getElementById('ws-done-note').textContent,
      bar: !document.getElementById('ws-barwrap').hidden, tabs: getComputedStyle(document.getElementById('global-tabs')).display, sess: localStorage.getItem(ATHLETE_ID + '_wssess') }));
    const e0 = q.q[0] || {};
    t.check('offline Done: one row waits in <id>_lsq with the clock\'s minutes, RPE 9, the sets as `log` (the day\'s shape) and a summary line',
      q.q.length === 1 && e0.p_minutes === clockMin && e0.p_rpe === 9 && e0.p_effort === 'hard' && e0.p_slug === 'workouts/strength/full-body-power' && Array.isArray(e0.p_log) && e0.p_log.length >= 5
      && e0.p_log.every(x => x.ex && 'block' in x && (x.circuit ? Array.isArray(x.items) && Array.isArray(x.rounds) : Array.isArray(x.sets) && x.sets.every(s => 'w' in s && 'n' in s && 'r' in s && 'd' in s)))
      && /full-body power/i.test(e0.p_summary || '') && /\d+ of \d+ sets/.test(e0.p_summary || ''), JSON.stringify(e0).slice(0, 600));
    t.check('after Done: the bar is gone, the tab bar is back, the line says it is saved on the phone', q.btn === 'Done today ✓' && !q.bar && q.tabs !== 'none' && q.sess === null && q.note === "Saved on your phone. It goes to Amir when you're back online.", JSON.stringify(q));
    // records Phase 1A (2026-12-13): every Library card carries its Spine id (CUE-7), and the log written for it carries it as `exId`, in the queue and on the resend.
    const idsOf = l => (l || []).map(x => [x.ex, x.exId || null, (x.items || []).map(i => i.exId || null)]);
    const cards = await p.evaluate(() => { const o = []; wsDayData().blocks.forEach(b => (b.exercises || []).forEach(ex => { if (ex.type === 'standard' || ex.type === 'circuit') o.push([ex.name, ex.exId || null, (ex.items || []).map(i => i.exId || null)]); })); return o; });
    t.check('the Library Done row\'s entries carry the exId of the card done (circuit items too), ex and the other keys unchanged', e0.p_log.length > 0 && e0.p_log.every(x => 'ex' in x && 'block' in x) && JSON.stringify(idsOf(e0.p_log)) === JSON.stringify(cards.filter(c => e0.p_log.some(x => x.ex === c[0]))), JSON.stringify([idsOf(e0.p_log), cards]).slice(0, 700));
    t.check('…and at least one entry has an id (not an empty pass)', e0.p_log.some(x => x.exId));
    t.check('the sets in the row carry what was logged (every set done in the standard cards)', (e0.p_log || []).filter(x => !x.circuit).every(x => x.sets.every(s => s.d === true)), '');
    await p.evaluate(() => { window.__STUB.mode = 'online'; window.dispatchEvent(new Event('online')); });
    await H.until(p, () => JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length === 0); await H.until(p, () => document.getElementById('ws-done-note').textContent === "Done. I'll see it."); await H.settle(p);
    const on = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]'), calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').map(x => x[1]), note: document.getElementById('ws-done-note').textContent }));
    const last = on.calls[on.calls.length - 1] || {};
    t.check('back online: it is sent with its log and summary, the queue is empty and the line says Amir sees it',
      on.q.length === 0 && Array.isArray(last.p_log) && last.p_log.length === (e0.p_log || []).length && last.p_minutes === clockMin && last.p_rpe === 9 && typeof last.p_summary === 'string' && on.note === "Done. I'll see it.", JSON.stringify([on.q.length, last.p_minutes, on.note]));
    t.check('…and the resend carries the same ids', JSON.stringify(idsOf(last.p_log)) === JSON.stringify(idsOf(e0.p_log)));
    const sn = await p.evaluate(() => { const s = JSON.stringify(_snapshot()); return !/_ws(timer|set|sess|rpe|day)_/.test(s) && !s.includes('cwlog_ws~'); });
    t.check('a Library session never syncs to another phone', sn);
    t.check('no page errors (a Library session)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  // An old queued row, with no log (written by the version before Start), still goes as it was
  {
    const { ctx, p } = await open(browser, { seed: { _lsq: [{ p_slug: 'workouts/strength/full-body-power', p_on: H.past(0), p_minutes: 30, p_effort: 'normal', _q: '1.old' }] } });
    await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'log_library_session') && JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length === 0); await H.settle(p);
    const o = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length, calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').map(x => x[1]) }));
    t.check('an old queued row with no log is still sent, with no log', o.q === 0 && o.calls.length === 1 && o.calls[0].p_minutes === 30 && !('p_log' in o.calls[0]), JSON.stringify(o));
    await ctx.close();
  }
  // A session started two days ago and never finished is filed as it stands when the app opens (no logged set is lost), and its keys go
  {
    const stale = Date.now() - 2 * 86400000, on = H.past(2);
    const { ctx, p } = await open(browser, { seed: {
      _wssess: { id: 'full-body-power', file: 'strength/full-body-power', title: 'Full-Body Power', on },
      '_wstimer_full-body-power': { acc: 1500000, running: false, sessionStart: stale, finished: false },
      '_wsset_full-body-power_Countermovement_Jump': [{ w: '40', n: '', r: '', d: true }, { w: '40', n: '', r: '', d: true }, { w: '', n: '', r: '', d: false }, { w: '', n: '', r: '', d: false }],
      '_wsday_full-body-power': on } });
    await H.until(p, () => (window.__STUB.params || []).some(x => x[0] === 'log_library_session') && !Object.keys(localStorage).some(k => /_ws(timer|set|sess)_?/.test(k)), 8000); await H.settle(p);
    const o = await p.evaluate(() => ({ q: JSON.parse(localStorage.getItem(ATHLETE_ID + '_lsq') || '[]').length, calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').map(x => x[1]),
      keys: Object.keys(localStorage).filter(k => /_ws(timer|set|sess)_?/.test(k)) }));
    const c = o.calls[0] || {};
    const cmj = (c.p_log || []).find(x => x.ex === 'Countermovement Jump') || {};
    t.check('a session left on an earlier day is filed as it stands: its day, 25 minutes, the two sets, a "stopped early" line; then its keys go',
      o.calls.length === 1 && c.p_on === on && c.p_minutes === 25 && (cmj.sets || []).filter(s => s.d).length === 2 && /2 of \d+ sets \(stopped early\)/.test(c.p_summary || '') && o.q === 0 && o.keys.length === 0, JSON.stringify([o.calls.length, c.p_on, c.p_minutes, c.p_summary, o.keys]));
    t.check('no page errors (a stale session)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  // One session at a time; One set at a time (Guided) opens from ⋯; a session never starts under a day in progress
  {
    const { ctx, p } = await open(browser);
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await p.evaluate(() => document.querySelector('.ws-start-b').click()); await H.until(p, () => !document.getElementById('ws-barwrap').hidden); await H.settle(p);
    await p.evaluate(() => toggleBarMore('ws')); await H.until(p, () => document.getElementById('timer-ws').classList.contains('open')); await H.settle(p);
    await p.evaluate(() => barGuided('ws')); await H.until(p, () => document.getElementById('stepOverlay').classList.contains('visible')); await H.settle(p);
    const g = await p.evaluate(() => ({ open: document.getElementById('stepOverlay').classList.contains('visible'), day: STEP && STEP.day, steps: STEP && STEP.seq.length, txt: (document.getElementById('step-scroll') || {}).textContent.replace(/\s+/g, ' ').slice(0, 140) }));
    t.check('One set at a time opens Guided on the workout\'s sets', g.open && g.day === 'ws' && g.steps > 5, JSON.stringify(g));
    await p.evaluate(() => { closeStepMode(); localStorage.setItem('aa_guided', '0'); }); await H.settle(p);
    // another workout while this one is under way
    await p.evaluate(k => openWorkout(k), OTHER); await H.settle(p);
    await p.evaluate(() => document.querySelector('.ws-start-b').click()); await H.until(p, () => !!document.querySelector('.aa-toast') || !document.getElementById('ws-barwrap').hidden, 2000); await H.settle(p);
    const o = await p.evaluate(() => ({ bar: !document.getElementById('ws-barwrap').hidden, toast: (document.querySelector('.aa-toast') || {}).textContent || '', timer: localStorage.getItem(ATHLETE_ID + '_wstimer_everyday-mobility') }));
    t.check('with one workout under way, another will not start: the box says so and offers the way back', !o.bar && /in the middle of/.test(o.toast) && o.timer === null, JSON.stringify(o));
    t.check('no page errors (One set at a time)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  // The demo: the same, saved on this phone, nothing sent
  {
    const prog = H.fixture();
    const { ctx, p } = await open(browser, { query: '?client=demo', prog, stub: { demo: prog } });
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await p.evaluate(() => document.querySelector('.ws-start-b').click()); await H.until(p, () => !document.getElementById('ws-barwrap').hidden); await H.settle(p);
    const d0 = await p.evaluate(() => ({ demo: !!window.IS_DEMO, bar: !document.getElementById('ws-barwrap').hidden, sets: document.querySelector('#timer-ws .stb-sets-t').textContent }));
    await p.evaluate(() => { document.querySelectorAll('#ws-body .checklist-item').forEach(c => { if (!c.classList.contains('checked')) toggleCheckOnly(c, 'ws'); }); });
    await H.settle(p);   // the demo visitor is a first-timer: a circle on a closed card only opens it (toggleCheckOnly), so no finish card comes; Done below is the foot's Mark as done
    await p.evaluate(() => { if (!loadTimer('ws')) wsOpenMarkDone(); wsPickRpe(7); document.getElementById('ws-done-btn').click(); }); await H.until(p, () => document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const d1 = await p.evaluate(() => ({ btn: document.getElementById('ws-done-btn').textContent, stored: !!localStorage.getItem('wkdone_full-body-power'), calls: (window.__STUB.params || []).filter(x => x[0] === 'log_library_session').length,
      q: localStorage.getItem((typeof ATHLETE_ID === 'string' ? ATHLETE_ID : '') + '_lsq') }));
    t.check('in the demo Start opens the bar and the sets count', d0.demo && d0.bar && /^0 of \d+ sets$/.test(d0.sets), JSON.stringify(d0));
    t.check('in the demo Done is kept on the phone and sends nothing (no call, no queue)', d1.btn === 'Done today ✓' && d1.stored && d1.calls === 0 && (d1.q === null || d1.q === '[]'), JSON.stringify(d1));
    t.check('no page errors (the demo session)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  // ── 11b. Mark as done ticks the habit the session counts as, on Today's card (2026-10-20: AA Proof did it, and since it was retired
  //        nothing did), and offers an add-on habit the athlete does not track, as AA Proof's offer did ──
  {
    const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
    const { ctx, p } = await open(browser, { seed: { _hab_cfg: CFG } });
    await goLib(p);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await p.evaluate(() => { if (!loadTimer('ws')) wsOpenMarkDone(); wsPickRpe(7); document.getElementById('ws-done-btn').click(); }); await H.until(p, () => document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const st = await p.evaluate(() => ({ log: (HAB_LOG[AAHabits.TKEY()] || {}).strength, offer: !!document.querySelector('#ws-track:not([hidden])') }));
    t.check('a Strength session: Done ticks the Session habit on the Today card, and offers nothing', st.log === 1 && !st.offer, JSON.stringify(st));
    await p.evaluate(k => openWorkout(k), 'care/forearm-loading'); await H.settle(p);
    const before = await p.evaluate(() => (wsOpenMarkDone(), { note: document.getElementById('ws-done-note').textContent, offer: !!document.querySelector('#ws-track:not([hidden])'), counts: _wsCurrent && _wsCurrent.countsAs }));
    t.check('a Mobility session, Mobility not tracked: the note promises no tick, and nothing is offered before Done',
      before.counts === 'mobility' && before.note === 'Tap when you finish. Your coach can see you did it.' && !before.offer, JSON.stringify(before));
    await p.evaluate(() => { if (!loadTimer('ws')) wsOpenMarkDone(); wsPickRpe(7); document.getElementById('ws-done-btn').click(); }); await H.until(p, () => document.getElementById('ws-done-btn').textContent === 'Done today ✓'); await H.settle(p);
    const mid = await p.evaluate(() => { const o = document.querySelector('#ws-track:not([hidden])'); return { note: document.getElementById('ws-done-note').textContent, offer: o && o.textContent, log: (HAB_LOG[AAHabits.TKEY()] || {}).mobility }; });
    t.check('after Done: it says the coach sees it, ticks nothing, and offers "Track Stretch from today"',
      mid.note === "Done. I'll see it." && mid.offer === 'Track Stretch from today' && !mid.log, JSON.stringify(mid));
    await p.evaluate(() => document.getElementById('ws-track').click()); await H.until(p, () => !!(HAB_CFG.on || {}).mobility); await H.settle(p);
    const after = await p.evaluate(() => ({ on: !!(HAB_CFG.on || {}).mobility, stored: !!(JSON.parse(localStorage.getItem(ATHLETE_ID + '_hab_cfg')).on || {}).mobility, log: (HAB_LOG[AAHabits.TKEY()] || {}).mobility,
      note: document.getElementById('ws-done-note').textContent, offer: !!document.querySelector('#ws-track:not([hidden])'), toast: (document.querySelector('.aa-toast') || {}).textContent || '' }));
    t.check('one tap: Mobility is on from today, today is ticked, the offer goes and the note says the habit is ticked',
      after.on && after.stored && after.log === 1 && !after.offer && after.note === "Done. I'll see it.", JSON.stringify(after));
    t.check('no page errors (the Library tick)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }


  // ── 13. 320, 375 and 390 px, light and dark: no sideways scroll, every control 44 px, nothing under 12 px, nothing cut, the initials button on no text ──
  for (const [width, height, dark] of [[320, 568, false], [375, 667, false], [390, 844, false], [320, 568, true], [375, 667, true], [390, 844, true]]) {
    const tag = `${width}${dark ? ' dark' : ''}`;
    const { ctx, p } = await open(browser, { w: width, h: height, dark });
    const scan = (screenSel, ctlSel) => p.evaluate(([screenSel, ctlSel]) => {
      const root = document.querySelector(screenSel);
      const controls = [...root.querySelectorAll(ctlSel)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { c: (e.className || e.tagName).toString().split(' ')[0], w: Math.round(r.width), h: Math.round(r.height) }; });
      const small = [...root.querySelectorAll('*')].filter(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) > 0 && parseFloat(getComputedStyle(e).fontSize) < 12 && getComputedStyle(e).visibility !== 'hidden').map(e => (e.className || e.tagName).toString().split(' ')[0]).slice(0, 5);
      const cut = [...root.querySelectorAll('.lc-name, .lw-name, .ws-title, .lc-title, .ar-htitle, .lib-tab-w, .sr-name, .rd-t, .wb-k')].filter(e => e.getClientRects().length && e.scrollWidth - e.clientWidth > 1).map(e => e.className.toString().split(' ')[0]);
      return { controls, small, cut, sideways: document.documentElement.scrollWidth - innerWidth, bg: getComputedStyle(document.body).backgroundColor };
    }, [screenSel, ctlSel]);
    const checkScreen = async (name, screenSel, ctlSel, minControls) => {
      await p.evaluate(() => window.scrollTo(0, 0)); await H.settle(p);
      const s = await scan(screenSel, ctlSel);
      const o = await p.evaluate(OVERLAP);
      t.check(`${tag}, ${name}: no sideways scroll, ${s.controls.length} controls all 44 px or more, no text under 12 px, nothing cut off, the initials button on no text`,
        s.sideways <= 0 && s.controls.length >= minControls && s.controls.every(c => c.w >= 44 && c.h >= 44) && s.small.length === 0 && s.cut.length === 0 && !o.hits.length,
        JSON.stringify({ s: s.sideways, n: s.controls.length, small: s.controls.filter(c => c.w < 44 || c.h < 44).slice(0, 4), tiny: s.small, cut: s.cut, hits: o.hits }));
      return s;
    };
    await goLib(p);
    const s1 = await checkScreen('Workouts', '#screen-workouts', '#lib-switch button, #lib-q, #wl-scroll-train .lc-tile', 3 + 1 + CATS.length);
    t.check(`${tag}: the page is ${dark ? 'the dark paper' : 'the light paper'} (a token, not a picked colour)`, dark ? s1.bg !== 'rgb(244, 244, 247)' && s1.bg !== 'rgb(255, 255, 255)' : s1.bg !== 'rgb(15, 16, 21)', s1.bg);
    await p.evaluate(() => openLibCat('strength')); await H.settle(p);
    await checkScreen('a category', '#screen-libcat', '#screen-libcat .nav-back, #lc-list .lw-open, #lc-list .lb-save, #lc-reads .rd-row', 1 + 5 + 5);
    await p.evaluate(() => goLibrary()); await libReady(p);
    await p.evaluate(() => setLibPane('playbook')); await H.settle(p);
    await checkScreen('Reads', '#screen-workouts', '#lib-switch button, #lib-q, #lib-playbook .pb-row, #lib-playbook .pb-latest', 3 + 1 + 5);
    await p.evaluate(() => setLibPane('exercises')); await H.settle(p);
    await checkScreen('Exercises', '#screen-workouts', '#lib-switch button, #lib-q, #lib-exercises button', 3 + 1 + 2 + 5);
    await p.evaluate(k => openWorkout(k), FULL); await H.settle(p);
    await checkScreen('a workout page', '#screen-workout', '#screen-workout .nav-back, #ws-save, #ws-reads .rd-row, #ws-before-btn, .ws-start-b, #ws-markdone', 6);
    await p.evaluate(() => document.getElementById('ws-before-btn').click()); await H.settle(p);
    await checkScreen('a workout page, Before you start open', '#screen-workout', '#screen-workout .nav-back, #ws-save, #ws-before-btn, .ws-start-b', 4);
    await p.evaluate(() => goTo('workouts')); await libReady(p);
    await p.evaluate(k => openArticle(k), reads[0].key); await H.settle(p);
    await checkScreen('an article', '#screen-article', '#screen-article .nav-back', 1);
    t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ═══ The workout screen in the Library (2026-12-11: "can we apply this to the workout sessions in library as well?") ═══
  //   Train mode | List over Start (the training day's pick and phone setting), the pill back to Train mode on the workout page, and a workout with
  //   only its warm-up left is ready to finish (warmOnlyLeft(), as a training day since step 1)
  {
    const { ctx, p } = await open(browser, { train: true });
    await p.evaluate(k => openWorkout(k), FULL); await shown(p, 'workout');
    const lk = () => p.evaluate(() => (document.querySelector('#ws-mode .ws-mode-l') || {}).textContent || '');
    const m = await lk();
    t.check('Library: under the pinned Start one link names the mode and offers the other (Train mode picked on this phone)', /In Train mode · List instead/.test(m), m);
    await p.click('#ws-mode .ws-mode-l');
    t.check('Library: the link flips the phone\'s one setting (List "0") and says so', (await p.evaluate(() => localStorage.getItem('aa_guided'))) === '0' && /On the list · Train mode instead/.test(await lk()));
    await p.click('#ws-mode .ws-mode-l');
    await p.click('.ws-start-b'); await H.until(p, () => !!STEP, 3000); await H.settle(p);
    t.check('Library: Start opens Train mode', await p.evaluate(() => !!STEP && STEP.day === 'ws'));
    await p.click('#stepOverlay .step-exit'); await H.settle(p);
    const b = await p.evaluate(() => { const e = document.getElementById('trainBack'); return { pill: !!e && !e.hidden, day: e && e.dataset.day, step: !!STEP }; });
    t.check('Library: List leaves Train mode and the workout page shows Back to Train mode', b.pill && b.day === 'ws' && !b.step, JSON.stringify(b));
    await p.click('#trainBack'); await H.settle(p);
    t.check('Library: the pill takes the athlete back into Train mode', await p.evaluate(() => !!STEP && STEP.day === 'ws'));
    await p.evaluate(() => closeStepMode()); await H.settle(p);
    const w = await p.evaluate(() => {
      document.querySelectorAll('#ws-body .checklist-item').forEach(c => { if (c.classList.contains('is-prep') || c.classList.contains('checked')) return;
        if (c.classList.contains('round-group')) { setRoundsAll(c, true); c.classList.add('checked'); } else { setAllSetsDone(c, true); c.classList.add('checked'); } });
      updateProgress('ws'); refreshConfirmCard('ws');
      const c = document.getElementById('confirm-ws'), s = getDayCompletion('ws');
      return { ready: c.classList.contains('ready'), text: c.querySelector('.confirm-text').textContent, left: s.done < s.total, preps: document.querySelectorAll('#ws-body .is-prep').length };
    });
    t.check('Library: every set done and only the warm-up left, the workout is ready (All done)', w.preps > 0 && w.left && w.ready && w.text === 'All done', JSON.stringify(w));
    t.check('Library (Train mode): no page errors', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  process.exit(failed ? 1 : 0);
})().catch(e => { t.check('the run reached its end', false, String(e.stack || e).split('\n').slice(0, 4).join(' | ')); t.report(); process.exit(1); });
