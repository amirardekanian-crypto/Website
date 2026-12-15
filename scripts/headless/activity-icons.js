// The 3D activity icons (2026-12-15; Amir and Codex, the approved activity-brief.md): node scripts/headless/activity-icons.js [--shots <dir>]
//
// One PNG per kind in assets/img/activity-icons/ through the one helper, actIconHtml(): the 12 ACT_KINDS keys, gym and walking (display only). Checked: all 14 files load at 128 x 128;
// the seven racket sports show seven different pictures; Add activity (the selected row and all 12 options, 30 to 32 px), Day details (a row per activity, gym for plan training, the
// walking row's own picture, a Library workout keeps the pulse "other"), the Move minutes totals draw NO picture (mixed categories never show a sport), the Crew (the activity card 44 px,
// the grouped card's head, a photo post's line and a session's gym tag at 26 px, 320 px without sideways scroll); a kind not on the list and a file that will not load keep the line icon;
// the dark theme's thin light edge; English and Farsi. Pictures for review go to .review/ (untracked). Fixture data only.
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1) and set BASE; never 8765.
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const shotDir = (() => { const i = process.argv.indexOf('--shots'); const d = i > 0 ? process.argv[i + 1] : path.join(__dirname, '..', '..', '.review'); fs.mkdirSync(d, { recursive: true }); return d; })();
const CFG = { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() };
const DAY = 86400000, now = Date.now(), iso = ms => new Date(ms).toISOString(), M = 60e3;
const at = n => new Date(now + n * DAY).toISOString().slice(0, 10);   // the pages here run in UTC
const T = at(0);
const KINDS = ['tennis', 'match', 'padel', 'beach_tennis', 'pickleball', 'squash', 'badminton', 'run', 'cycling', 'swim', 'football', 'other'];
const RACKET = KINDS.slice(0, 7);
const ALL14 = KINDS.concat(['gym', 'walking']);
const CK = { mina: 'aaaaaaaa-0000-4000-8000-000000000001', reza: 'bbbbbbbb-0000-4000-8000-000000000002', sara: 'cccccccc-0000-4000-8000-000000000003', me: 'dddddddd-0000-4000-8000-0000000000dd' };

function fw() {
  const days = [
    { day: T, k: 'plan', title: 'Strength A', mins: 40, mv: 50 },
    { day: T, k: 'court', kind: 'tennis', title: 'Tennis', mins: 60, effort: 'normal', id: 't1', mv: 102 },
    { day: T, k: 'court', kind: 'padel', title: 'Padel', mins: 45, effort: 'normal', id: 't2', mv: 70 },
    { day: T, k: 'other', kind: 'swim', title: 'Swimming', mins: 30, effort: 'easy', id: 't3', mv: 40 },
    { day: T, k: 'library', title: 'Mobility Flow', shelf: 'mobility', mins: 20, effort: 'easy', mv: 0 },
  ];
  return { n: 2, from: at(-6), to: at(28), current: true,
    move: { line: 300, mark: 150, xp: 150, from: '2026-11-24', number: 9000, global: 10000, walk: { floor: 5000, spm: 100, cap: 60 }, est: { per: 4, met_floor: 3 } },
    weeks: [{ w: 1, from: at(-6), to: at(0), plan: 3, done: 1, held: false, now: true, days,
      move: { plan: 50, lib: 0, court: 172, other: 40, walk: 60, total: 322, steps: 9800, xp: 0 }, walk: [{ day: T, steps: 26000, over: 0, mv: 60 }] },
    { w: 2, from: at(1), to: at(7), plan: 3, done: 0, held: false, now: false, days: [], move: { plan: 0, lib: 0, court: 0, other: 0, walk: 0, total: 0, xp: 0 } }],
    acts: days.filter(d => d.id).map(d => ({ day: d.day, kind: d.kind, mins: d.mins, effort: d.effort, id: d.id, watch: false, told: false })) };
}
const post = (id, who, ck, act, mins, ago, x) => Object.assign({ t: 'post', id, who, ck, fv: null, me: false, amir: false, kind: 'post', body: '', photo: false, at: iso(now - ago * M), pinned: false, left: 7,
  session: { act, mins }, kudos: { n: 0, mine: false, names: [] }, replies: [] }, x || {});
function bell() {
  const items = [
    post('p-mina', 'Mina S.', CK.mina, 'tennis', 60, 10), post('p-reza', 'Reza K.', CK.reza, 'tennis', 90, 30),
    post('p-sara-padel', 'Sara T.', CK.sara, 'padel', 60, 60),                                          // one alone: the activity card
    post('p-reza-photo', 'Reza K.', CK.reza, 'squash', 90, 130, { photo: true, w: 1080, h: 1350 }),      // a photo: the kind in the line under the name
    { t: 'post', id: 'p-session', who: 'Mina S.', ck: CK.mina, fv: null, me: false, amir: false, kind: 'session', body: 'Leg day done', photo: false, at: iso(now - 200 * M), pinned: false, left: 7,
      session: { day: 2, n: 3 }, kudos: { n: 0, mine: false, names: [] }, replies: [] },                 // a session: the gym tag
    post('p-run', 'Sara T.', CK.sara, 'run', 40, 300),
  ];
  return { athlete_id: H.ID, at: iso(now), days: 7, lounge: 1, kinds: ['level', 'week'], week: { members: 6, sessions: 14, held: 3 },
    crew: [{ ck: CK.mina, who: 'Mina S.', fv: null }, { ck: CK.reza, who: 'Reza K.', fv: null }, { ck: CK.sara, who: 'Sara T.', fv: null }],
    me: { answer: 'yes', name: 'Alex R.', ck: CK.me, fv: null, on_board: true, under13: false, can_post: true, photos_left: 3, posts_left: 10, kinds: { level: true, week: true } }, items };
}
async function open(browser, o) {
  const r = await H.openProgram(browser, { tz: 'UTC', w: o.w || 390, h: (o.w || 390) <= 320 ? 640 : 844, dark: !!o.dark, stub: { fiveWeeks: fw(), bell: bell() }, seed: { _hab_cfg: CFG, _hab_log: { [T]: { steps: 26000 } } } });
  if (o.block) await r.ctx.route('**/assets/img/activity-icons/' + o.block + '.png', rt => rt.abort());
  if (o.fa) { await r.p.evaluate(() => localStorage.setItem('aa_lang', 'fa')); await r.p.reload({ waitUntil: 'domcontentloaded' }); await H.until(r.p, () => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), 20000); await H.until(r.p, () => document.readyState === 'complete'); }
  await r.p.evaluate(() => { if (typeof loadFiveWeeks === 'function') loadFiveWeeks(); });
  await H.until(r.p, () => typeof FW !== 'undefined' && FW && FW.weeks, 8000);
  await r.p.evaluate(async () => { if (typeof refreshBell === 'function') { try { await refreshBell(); } catch (e) {} } });
  return r;
}
const shot = async (p, name) => { await H.settle(p); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shotDir, name + '.png') }); };
const loaded = p => H.until(p, () => [...document.querySelectorAll('.has-png > img')].every(i => i.complete), 6000);
const goCrew = async p => { await p.evaluate(() => goTo('crew')); await H.until(p, () => !!document.querySelector('#crew-body .cr-post, #crew-body .cr-ag'), 8000); await H.settle(p); await loaded(p); };

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // 1. the files: all 14 load at 128 x 128, the racket sports are seven different pictures
  {
    const { ctx, p } = await open(browser, {});
    const f = await p.evaluate(async list => {
      const out = {};
      await Promise.all(list.map(k => new Promise(res => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 16, 16);
        out[k] = { w: i.naturalWidth, h: i.naturalHeight, d: Array.from(g.getImageData(0, 0, 16, 16).data).join(',').length + ':' + Array.from(g.getImageData(0, 0, 16, 16).data).reduce((a, b, n) => (a + b * (n % 97 + 1)) % 1000003, 0) }; res(); };
        i.onerror = () => { out[k] = null; res(); }; i.src = 'assets/img/activity-icons/' + k + '.png'; })));
      return out;
    }, ALL14);
    C.check('all 14 pictures load, each 128 x 128', ALL14.every(k => f[k] && f[k].w === 128 && f[k].h === 128), JSON.stringify(Object.keys(f).filter(k => !f[k] || f[k].w !== 128)));
    C.check('the seven racket sports are seven different pictures (and all 14 differ)', new Set(RACKET.map(k => f[k].d)).size === 7 && new Set(ALL14.map(k => f[k].d)).size === 14, JSON.stringify(ALL14.map(k => k + ':' + f[k].d)));
    const al = await p.evaluate(() => ({ list: ACT_PNG.join(), kinds: ACT_KINDS.map(k => k[0]).join(), unknown: actIconHtml('hockey').indexOf('<img') < 0 && actIconHtml('hockey').indexOf('<svg') > 0, walking: actIconHtml('walking').indexOf('walking.png') > 0 }));
    C.check('the allowlist is the 12 kinds, gym and walking; a kind not on it keeps the line icon', al.list === ALL14.join() && al.kinds === KINDS.join() && al.unknown && al.walking, JSON.stringify(al));
    await ctx.close();
  }

  for (const w of [320, 390]) for (const fa of [false, true]) for (const dark of [false, true]) {
    const tag = (fa ? 'fa' : 'en') + '-' + w + '-' + (dark ? 'dark' : 'light'), shots = !fa || !dark || w === 390;
    const { ctx, p } = await open(browser, { w, fa, dark });
    // 2. Add activity
    await p.evaluate(() => openActivitySheet()); await H.settle(p); await loaded(p);
    const a = await p.evaluate(() => { const k = document.querySelector('#hist-overlay .act-kind .act-ic'); const r = k.getBoundingClientRect(); return { src: (k.querySelector('img') || {}).src || '', w: Math.round(r.width), alt: k.querySelector('img') && k.querySelector('img').getAttribute('alt'), hidden: getComputedStyle(k.querySelector('svg')).display, aria: k.getAttribute('aria-hidden'), fit: getComputedStyle(k.querySelector('img')).objectFit }; });
    C.check(tag + ': the selected activity (the last one logged, swimming) shows its own picture, 30 to 32 px, decorative, contained', /\/swim\.png$/.test(a.src) && a.w >= 30 && a.w <= 32 && a.alt === '' && a.aria === 'true' && a.hidden === 'none' && a.fit === 'contain', JSON.stringify(a));
    await p.evaluate(() => actToggleKinds()); await H.settle(p); await loaded(p);
    const o = await p.evaluate(() => [...document.querySelectorAll('#act-opts .act-opt')].map(b => { const i = b.querySelector('.act-ic'); const r = i.getBoundingClientRect(); return { k: ((i.querySelector('img') || {}).src || '').split('/').pop(), w: Math.round(r.width), labelKept: !!b.querySelector('span:not(.act-ic)').textContent.trim(), h: Math.round(b.getBoundingClientRect().height) }; }));
    C.check(tag + ': all 12 options show their own picture (30 px), their label, a 44 px row', o.length === 12 && o.every((x, i) => x.k === KINDS[i] + '.png' && x.w >= 28 && x.w <= 32 && x.labelKept && x.h >= 44), JSON.stringify(o.map(x => x.k + ':' + x.w + ':' + x.h)));
    if (shots) await shot(p, 'activity-add-' + tag);
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    // 3. Day details and the Move minutes breakdown
    await p.evaluate(d => openFiveWeeksDay(d), T); await H.settle(p); await loaded(p);
    const d = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .dy-row')].map(r => { const i = r.querySelector('.act-ic'); return { t: (r.querySelector('.t') || {}).textContent, img: ((i && i.querySelector('img')) || {}).src ? i.querySelector('img').src.split('/').pop() : null, w: i ? Math.round(i.getBoundingClientRect().width) : 0, mv: !!r.querySelector('.dy-mv') }; }));
    C.check(tag + ': Day details: plan training wears the gym, each activity its own, the Library workout the pulse "other", the walking row its own picture, every row still has its Move minutes',
      d.length === 6 && d.map(x => x.img).join() === 'gym.png,tennis.png,padel.png,swim.png,other.png,walking.png' && d.every(x => x.w >= 30 && x.w <= 32 && x.mv), JSON.stringify(d));
    if (shots) await shot(p, 'activity-day-' + tag);
    await p.evaluate(() => closeHistorySheet()); await H.settle(p);
    // the five totals are aggregates: no picture, no sport
    await p.evaluate(() => goTo('plan')); await H.settle(p);
    const mv = await p.evaluate(() => { const c = document.querySelector('.fw-mv'); return c ? { imgs: c.querySelectorAll('img').length, png: c.querySelectorAll('.has-png').length, keys: c.querySelectorAll('.fw-mv-k .fw-k').length } : null; });
    C.check(tag + ': the Move minutes totals (mixed categories) show no sport picture and keep their colour keys', mv && mv.imgs === 0 && mv.png === 0 && mv.keys >= 3, JSON.stringify(mv));
    // 4. Crew
    await goCrew(p);
    const c = await p.evaluate(() => {
      const sz = e => { const r = e.getBoundingClientRect(); return Math.round(r.width); }, src = e => ((e && e.querySelector('img')) || {}).src ? e.querySelector('img').src.split('/').pop() : null;
      const post = id => document.querySelector('#crew-body .cr-post[data-id="' + id + '"]');
      return { card: (() => { const e = post('p-sara-padel').querySelector('.cr-acti'); return { k: src(e), w: sz(e) }; })(),
        group: (() => { const e = document.querySelector('#crew-body .cr-ag .cr-agh .cr-kic'); return { k: src(e), w: sz(e), label: document.querySelector('#crew-body .cr-ag .cr-agh span:last-child').textContent.trim() }; })(),
        photo: (() => { const e = post('p-reza-photo').querySelector('.cr-kind .cr-kic'); return { k: src(e), w: sz(e), line: post('p-reza-photo').querySelector('.cr-kind').textContent.replace(/\s+/g, ' ').trim() }; })(),
        gym: (() => { const e = post('p-session').querySelector('.cr-kind .cr-kic'); return { k: src(e), w: sz(e) }; })(),
        run: (() => { const e = post('p-run').querySelector('.cr-acti'); return { k: src(e) }; })(),
        sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
    C.check(tag + ': Crew: the activity card (44 px), the grouped card\'s head (26 px, its label and count kept), a photo post\'s line (26 px, kind and minutes kept), the session\'s gym tag (26 px)',
      c.card.k === 'padel.png' && c.card.w === 44 && c.group.k === 'tennis.png' && c.group.w === 26 && c.photo.k === 'squash.png' && c.photo.w === 26 && /90 min|۹۰ دقیقه/.test(c.photo.line) && /Squash|اسکواش/.test(c.photo.line) && c.gym.k === 'gym.png' && c.gym.w === 26 && c.run.k === 'run.png', JSON.stringify(c));
    C.check(tag + ': Crew at ' + w + ' px: no sideways scroll', c.sw <= c.iw + 1, c.sw + '/' + c.iw);
    if (shots) { await p.evaluate(() => window.scrollTo(0, 0)); await p.evaluate(() => document.querySelector('#crew-body .cr-ag').scrollIntoView({ block: 'start' })); await shot(p, 'activity-crew-' + tag); }
    C.check(tag + ': no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // 5. dark: the thin light edge on the pictures only
  {
    const { ctx, p } = await open(browser, { dark: true });
    await goCrew(p);
    const f = await p.evaluate(() => ({ img: getComputedStyle(document.querySelector('#crew-body .has-png img')).filter, box: getComputedStyle(document.querySelector('#crew-body .has-png')).filter }));
    C.check('dark: the images carry the 1 px light edge, the slot around them does not', /drop-shadow/.test(f.img) && f.box === 'none', JSON.stringify(f));
    await ctx.close();
  }

  // 6. a picture that will not load: the line icon takes its place and the slot keeps its size
  {
    const { ctx, p } = await open(browser, { block: 'padel' });
    await goCrew(p); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const e = document.querySelector('#crew-body .cr-post[data-id="p-sara-padel"] .cr-acti'); const s = e.querySelector('svg'); return { png: e.classList.contains('has-png'), img: !!e.querySelector('img'), svg: !!s && getComputedStyle(s).display !== 'none', w: Math.round(e.getBoundingClientRect().width), tennis: !!document.querySelector('#crew-body .cr-ag .has-png img') }; });
    C.check('a file that will not load: the line icon shows in the same 44 px slot, the other kinds keep their pictures', !f.png && !f.img && f.svg && f.w === 44 && f.tennis, JSON.stringify(f));
    await ctx.close();
  }

  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
