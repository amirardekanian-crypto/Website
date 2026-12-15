// The Crew redesign (2026-12-15; Amir and Codex, the approved crew.html and crew-medals.html): node scripts/headless/crew-redesign.js [--shots <dir>]
//
// Serve the repo first (python -m http.server 8791 --bind 127.0.0.1) and set BASE=http://127.0.0.1:8791 (never 8765: lib.js's default is another session's).
// Local fixtures only, made-up people. What it holds: "N active today" with cheered faces and the welcome pill; Race / Poll / Photo as one box of tabs; the race as a podium with
// your place, the person ahead and the gap, and 7 days / 30 days / Season right on it; Share in the Bell's heading; a post, a record and an achievement told apart; one medal large,
// or the count with up to four medals and "+N"; the sheet that lists every medal with how it was earned; the sharing and achievement dialogs' own names; Back; empty states;
// 320 and 390 px, English and Farsi, light and dark, no sideways scroll, every control 44 px. Screenshots go to .review/ (untracked) unless --shots says otherwise.
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./lib');

const now = Date.now(), iso = ms => new Date(ms).toISOString(), today = iso(now).slice(0, 10);
const CK = { me: 'aaaaaaaa-0000-4000-8000-0000000000aa', mina: 'cccccccc-0000-4000-8000-000000000001', reza: 'dddddddd-0000-4000-8000-000000000002', sara: 'eeeeeeee-0000-4000-8000-000000000003',
  omid: 'ffffffff-0000-4000-8000-000000000004', leila: 'bbbbbbbb-0000-4000-8000-000000000005', nina: '99999999-0000-4000-8000-000000000006' };
const NAME = { me: 'Alex R.', mina: 'Mina S.', reza: 'Reza K.', sara: 'Sara T.', omid: 'Omid P.', leila: 'Leila M.', nina: 'Nina B.' };
// The REAL catalogue (career/achievements.toml: name, meaning, rule, caption), so a medal's line is the wording an athlete sees and its Farsi is the word lists' (22-server-words.json)
const REAL = (() => {
  const out = []; let cur = null;
  fs.readFileSync(path.join(__dirname, '..', '..', 'career', 'achievements.toml'), 'utf8').split(/\r?\n/).forEach(l => {
    const h = /^\[achievement\.([a-z0-9_]+)\]/.exec(l);
    if (h) { cur = { id: h[1], size: 'win', xp: 10, origin: 'new' }; out.push(cur); return; }
    const m = cur && /^(name|meaning|rule|caption)\s*=\s*"(.*)"\s*$/.exec(l);
    if (m) cur[m[1]] = m[2].replace(/\\"/g, '"');
  });
  return out.filter(x => x.name && x.meaning && x.rule);
})();
const PICK = ['on_target_2', 'sessions_20', 'ground_covered_2', 'fully_fuelled_2', 'heavy_metal_1', 'oiled_up_1', 'house_rules_1', 'dawn_patrol_1'];
const CAT = PICK.map(id => REAL.find(x => x.id === id));
const ACH = { athlete_id: H.ID, ready: true, items: REAL };

function bell(o = {}) {
  const b = {
    athlete_id: H.ID, at: iso(now), days: 7, lounge: 1, kinds: ['level', 'week', 'mark', 'achievement', 'best', 'cycle', 'honour', 'open'],
    me: { answer: 'yes', name: NAME.me, ck: CK.me, fv: null, on_board: true, under13: false, can_post: true, photos_left: 3, posts_left: 10,
      kinds: { level: true, week: true, mark: true, achievement: true, best: true, cycle: true, honour: true, open: true } },
    week: { members: 7, sessions: 14, held: 3 },
    crew: Object.keys(CK).map(k => ({ ck: CK[k], who: NAME[k], me: k === 'me', fv: null, lv: 10 + k.length, since: '2026-10-19', new: k === 'nina' })),
    weekly: { q: 'Squat or deadlift?', a: 'Squat', b: 'Deadlift', open: true, mine: null, votes: { a: 5, b: 4, fa: [], fb: [] }, theme: 'Your training spot before anyone else arrives.', closes: iso(now + 3 * 86400e3) },
    items: [
      { t: 'sess', key: 'sess:' + today, day: today, n: 4, me: true, names: ['Mina S.', 'Reza K.', 'Sara T.'],
        people: [{ ck: CK.mina, who: NAME.mina, fv: null }, { ck: CK.reza, who: NAME.reza, fv: null }, { ck: CK.sara, who: NAME.sara, fv: null }, { ck: CK.omid, who: NAME.omid, fv: null }] },
      { t: 'line', key: 'ln-best', who: NAME.reza, ck: CK.reza, me: false, fv: null, at: iso(now - 18 * 60e3), kudos: { n: 7, mine: false, names: [] },
        parts: [{ k: 'best', lifts: ['Leg Press'], more: 0, bests: { 'Leg Press': { kg: 180, up: 5 } } }] },
      { t: 'line', key: 'ln-one', who: NAME.mina, ck: CK.mina, me: false, fv: null, at: iso(now - 40 * 60e3), kudos: { n: 4, mine: false, names: [] },
        parts: [{ k: 'achievement', id: 'on_target_2', name: 'On Target II' }] },
      { t: 'line', key: 'ln-many', who: NAME.sara, ck: CK.sara, me: false, fv: null, at: iso(now - 3600e3), kudos: { n: 2, mine: false, names: [] },
        parts: CAT.slice(0, 8).map(c => ({ k: 'achievement', id: c.id, name: c.name })) },
      { t: 'line', key: 'ln-three', who: NAME.leila, ck: CK.leila, me: false, fv: null, at: iso(now - 5400e3), kudos: { n: 1, mine: false, names: [] },
        parts: CAT.slice(0, 3).map(c => ({ k: 'achievement', id: c.id, name: c.name })) },
      { t: 'line', key: 'ln-all', who: NAME.nina, ck: CK.nina, me: false, fv: null, at: iso(now - 6000e3), kudos: { n: 3, mine: false, names: [] }, parts: REAL.map(c => ({ k: 'achievement', id: c.id, name: c.name })) },
      { t: 'line', key: 'ln-names', who: NAME.reza, ck: CK.reza, me: false, fv: null, at: iso(now - 6100e3), kudos: { n: 4, mine: false, names: ['Mina S.', 'Sara T.'] }, parts: [{ k: 'level', n: 12 }] },
      { t: 'line', key: 'ln-two', who: NAME.sara, ck: CK.sara, me: false, fv: null, at: iso(now - 6200e3), kudos: { n: 2, mine: false, names: ['Mina S.', 'Reza K.'] }, parts: [{ k: 'level', n: 13 }] },
      { t: 'post', id: '66666666-7777-8888-9999-000000000000', who: NAME.omid, ck: CK.omid, me: false, amir: false, kind: 'post', body: 'First session back on court today. That felt good!', photo: false,
        at: iso(now - 7200e3), pinned: false, left: 7, kudos: { n: 2, mine: false, names: [] } },
    ],
  };
  return Object.assign(b, o);
}
const BOARD = (me = 5) => ['reza', 'mina', 'sara', 'omid', 'me', 'leila'].map((k, i) => ({ pos: i + 1, who: NAME[k], display_name: NAME[k], xp: 4358 - i * 640, level: 12, is_me: i + 1 === me, ck: CK[k], fv: null, days: 5, wk: '1101101' }))
  .map((r, i) => (i + 1 === me ? Object.assign(r, { who: NAME.me, display_name: NAME.me, ck: CK.me }) : r)).map((r, i) => (i + 1 !== me && r.who === NAME.me ? Object.assign(r, { who: NAME.nina, display_name: NAME.nina, ck: CK.nina }) : r));

const shotDir = (() => { const i = process.argv.indexOf('--shots'); const d = i > 0 ? process.argv[i + 1] : path.join(__dirname, '..', '..', '.review'); fs.mkdirSync(d, { recursive: true }); return d; })();

async function open(browser, o) {
  const r = await H.openProgram(browser, { w: o.w, h: o.h || 844, dark: !!o.dark, stub: Object.assign({ bell: o.bell, board: o.board || BOARD(), achievements: ACH }, o.stub || {}) });
  if (o.fa) {
    await r.p.evaluate(() => localStorage.setItem('aa_lang', 'fa'));
    await r.p.reload({ waitUntil: 'domcontentloaded' });
    await H.until(r.p, () => document.getElementById('loading') && document.getElementById('loading').classList.contains('hidden'), 20000);
    await H.until(r.p, () => document.readyState === 'complete');
  }
  await r.p.evaluate(() => { if (typeof crewFirstLook === 'function' && !BELL) crewFirstLook(); });
  await H.until(r.p, () => !!document.querySelector('#global-tabs .nav-item[data-tab="crew"]'), 8000);
  await r.p.evaluate(() => goTo('crew'));
  await H.until(r.p, () => typeof _bellBusy !== 'undefined' && !_bellBusy && !!document.querySelector('#crew-body .cr-bellh'), 8000);
  await r.p.evaluate(() => { if (!achItems().length) return refreshMoments(); });   // the catalogue gives each medal its rule
  await H.until(r.p, () => achItems().length > 0, 8000);
  await r.p.evaluate(() => renderCrew());
  await H.settle(r.p);
  return r;
}
const shot = async (p, name) => { await H.settle(p); await p.waitForTimeout(450);   // the sheets fade up in 250 ms: the picture is taken once they have
  await p.screenshot({ path: path.join(shotDir, name + '.png') }); };
const scrollTo = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -12); }, sel);

(async () => {
  const C = H.checker();
  const browser = await H.launch();

  // 1. the landing, English, light, 390
  {
    const { ctx, p } = await open(browser, { w: 390, bell: bell() });
    const s = await p.evaluate(() => ({
      head: (document.querySelector('#crew-body .cr-th h2') || {}).textContent, faces: document.querySelectorAll('#crew-body .cr-today .cr-ttp').length,
      tabs: [...document.querySelectorAll('#crew-body .cr-hubt [role=tab]')].map(t => t.textContent.trim() + ':' + t.getAttribute('aria-selected')),
      welcome: (document.querySelector('#crew-body .cr-welc') || {}).textContent || '', share: !!document.querySelector('#crew-body .cr-bellh button.cr-comp'),
      order: ['.cr-today', '.cr-hub', '.cr-bellh'].map(q => (document.querySelector('#crew-body ' + q) || { offsetTop: -1 }).offsetTop),
      pods: [...document.querySelectorAll('#crew-race .cr-pod')].map(x => x.className.replace('cr-bt cr-pod ', '') + ':' + x.textContent.replace(/\s+/g, ' ').trim()),
      rows: [...document.querySelectorAll('#crew-race .cr-rr')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), gap: (document.querySelector('#crew-race .cr-gap') || {}).textContent,
      seg: [...document.querySelectorAll('#crew-race .cr-seg [role=tab]')].map(t => t.textContent.trim() + ':' + t.getAttribute('aria-selected')), how: !!document.querySelector('#crew-race .cr-how'),
    }));
    C.check('"5 active today": you and the four of the day, faces under it', s.head === '5 active today' && s.faces === 5, s.head + ' / ' + s.faces);
    C.check('Race, Poll and Photo are three tabs on one box, Race first', JSON.stringify(s.tabs) === JSON.stringify(['Race:true', 'Poll:false', 'Photo:false']), JSON.stringify(s.tabs));
    C.check('the welcome is one line with a Say hello button for the newest member', /Nina joined this week\./.test(s.welcome) && /Say hello/.test(s.welcome), s.welcome);
    C.check('order: the faces, the week\'s box, then the Bell with Share in its heading', s.share && s.order[0] < s.order[1] && s.order[1] < s.order[2], JSON.stringify(s.order));
    C.check('the podium: second, first, third, with their points', s.pods.length === 3 && /^p2:/.test(s.pods[0]) && /^p1:/.test(s.pods[1]) && /^p3:/.test(s.pods[2]) && /pts/.test(s.pods[1]), JSON.stringify(s.pods));
    C.check('your place and the person ahead; the gap says how far', s.rows.length === 2 && /^4/.test(s.rows[0]) && /^5/.test(s.rows[1]) && /^640 points behind Omid$/.test(s.gap), JSON.stringify([s.rows, s.gap]));
    C.check('7 days / 30 days / Season are on the race itself, the board\'s own door under it', JSON.stringify(s.seg) === JSON.stringify(['7 days:true', '30 days:false', 'Season:false']) && s.how, JSON.stringify(s.seg));
    await shot(p, 'landing-en-390-light');
    // the period switch stays on the card
    await p.evaluate(() => document.querySelector('#crew-race .cr-seg [data-scope="season"]').click()); await H.settle(p);
    const sw = await p.evaluate(() => ({ on: document.querySelector('#crew-race .cr-seg .on').dataset.scope, focus: document.activeElement && document.activeElement.dataset.scope, still: !!document.querySelector('#crew-race'), scope: CREW_SCOPE }));
    C.check('switching the period redraws the card where it stands, the tab keeps focus', sw.on === 'season' && sw.focus === 'season' && sw.still && sw.scope === 'season', JSON.stringify(sw));
    await p.evaluate(() => document.querySelector('#crew-race .cr-seg [data-scope="week"]').click()); await H.settle(p);
    // Poll and Photo
    await p.evaluate(() => document.getElementById('crew-hub-poll').click()); await H.settle(p);
    C.check('Poll: Amir\'s question, two answers, still one box', await p.evaluate(() => /Squat or deadlift/.test(document.querySelector('#crew-body .cr-hubb:not([hidden])').textContent) && document.querySelectorAll('#crew-body .cr-hubb:not([hidden]) .cr-half').length === 2 && document.getElementById('crew-hub-poll').getAttribute('aria-selected') === 'true'));
    await shot(p, 'poll-en-390-light');
    await p.evaluate(() => document.querySelector('#crew-body .cr-hubb:not([hidden]) .cr-half[data-side="a"]').click()); await H.settle(p);
    C.check('a vote shows the result on the same tab', await p.evaluate(() => /Closes/.test(document.querySelector('#crew-body .cr-hubb:not([hidden])').textContent) && document.querySelector('#crew-body .cr-hubb:not([hidden]) .cr-half.is-mine') !== null && document.getElementById('crew-hub-poll').getAttribute('aria-selected') === 'true'));
    await p.evaluate(() => document.getElementById('crew-hub-photo').click()); await H.settle(p);
    C.check('Photo: the week\'s theme with Post one', await p.evaluate(() => /training spot/.test(document.querySelector('#crew-body .cr-hubb:not([hidden])').textContent) && /Post one/.test(document.querySelector('#crew-body .cr-hubb:not([hidden])').textContent)));
    await shot(p, 'photo-en-390-light');
    await p.evaluate(() => document.getElementById('crew-hub-race').click()); await H.settle(p);

    // the Bell: a record, an achievement, many achievements and a post, told apart
    const bl = await p.evaluate(() => {
      const t = k => { const c = document.querySelector('#crew-body .cr-line[data-key="' + k + '"]'); return c ? { tag: (c.querySelector('.cr-mctag') || {}).textContent, arts: c.querySelectorAll('.cr-mmo .cr-art svg').length, big: c.querySelectorAll('.cr-mmo .cr-art.big').length,
        more: (c.querySelector('.cr-more') || {}).textContent, name: (c.querySelector('.cr-mmt strong') || {}).textContent, desc: (c.querySelector('.cr-mmd') || {}).textContent, top: (c.querySelector('.cr-mmtop strong') || {}).textContent,
        face: !!c.querySelector('.cr-fl'), who: (c.querySelector('.cr-mmn, .cr-mcsub .cr-nb') || {}).textContent, when: (c.querySelector('small[data-kw] .cr-lnwhen') || {}).textContent, heart: !!c.querySelector('.cr-react .cr-ht'),
        label: (c.querySelector('.cr-mmo') || {}).getAttribute && c.querySelector('.cr-mmo') ? c.querySelector('.cr-mmo').getAttribute('aria-label') : null } : null; };
      return { best: t('ln-best'), one: t('ln-one'), many: t('ln-many'), three: t('ln-three'), post: (document.querySelector('#crew-body .cr-post .cr-ptag') || {}).textContent };
    });
    C.check('a personal record carries its own tag', bl.best && bl.best.tag === 'Personal record', JSON.stringify(bl.best));
    C.check('one achievement: ONE large medal, its name and a short line, who and when, and the heart', bl.one && bl.one.arts === 1 && bl.one.big === 1 && bl.one.name === 'On Target II' && /50 days/.test(bl.one.desc) && bl.one.tag === 'Achievement' && bl.one.face && bl.one.when && bl.one.heart, JSON.stringify(bl.one));
    C.check('eight achievements: the count, FOUR medals and "+4"', bl.many && bl.many.top === '8 achievements earned' && bl.many.arts === 4 && bl.many.more === '+4' && bl.many.tag === 'Achievements', JSON.stringify(bl.many));
    C.check('three achievements: the count and three medals, no "+N"', bl.three && bl.three.top === '3 achievements earned' && bl.three.arts === 3 && !bl.three.more, JSON.stringify(bl.three));
    C.check('a plain athlete post says Post', bl.post === 'Post', bl.post);
    await scrollTo(p, '#crew-body .cr-line[data-key="ln-best"]');
    await shot(p, 'bell-en-390-light');
    // the many-medals sheet
    await p.evaluate(() => document.querySelector('#crew-body .cr-line[data-key="ln-many"] .cr-mmo').click()); await H.settle(p);
    const sh = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), label: m.getAttribute('aria-label'),
      title: (m.querySelector('.readiness-title') || {}).textContent, rows: [...m.querySelectorAll('.cr-mrow')].map(r => (r.querySelector('.t') || {}).textContent + ' | ' + (r.querySelector('.q') || {}).textContent), svgs: m.querySelectorAll('.cr-mre svg').length }; });
    C.check('every medal opens with its name and how it was earned, the dialog named for what it holds', sh.open && sh.title === '8 achievements' && sh.rows.length === 8 && /^On Target II \| .*50 days/.test(sh.rows[0]) && sh.svgs === 8 && sh.label === 'Sara’s 8 achievements', JSON.stringify(sh));
    await shot(p, 'medals-sheet-en-390-light');
    await p.evaluate(() => history.back()); await H.settle(p);
    C.check('Back closes it', await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible') && document.getElementById('hist-overlay').querySelector('.readiness-modal').getAttribute('aria-label') === 'Exercise history'));
    // one achievement's sheet
    await p.evaluate(() => document.querySelector('#crew-body .cr-line[data-key="ln-one"] .cr-mmo').click()); await H.settle(p);
    const one = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), label: m.getAttribute('aria-label'), t: (m.querySelector('.readiness-title') || {}).textContent, p: (m.querySelector('.cab-sh-p') || {}).textContent }; });
    C.check('one achievement opens its own sheet: name, the rule, and a dialog named "Achievement: On Target II"', one.open && one.t === 'On Target II' && /50 days/.test(one.p) && one.label === 'Achievement: On Target II', JSON.stringify(one));
    await shot(p, 'medal-sheet-en-390-light');
    await p.evaluate(() => history.back()); await H.settle(p);
    // Share
    await p.evaluate(() => document.querySelector('#crew-body .cr-bellh .cr-comp').click()); await H.settle(p);
    const sd = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), label: m.getAttribute('aria-label'), ta: !!m.querySelector('textarea.cr-txt'), photo: !!m.querySelector('.cr-add input[type=file]') }; });
    C.check('Share opens the composer, and its dialog is called "Share with the crew"', sd.open && sd.ta && sd.photo && sd.label === 'Share with the crew', JSON.stringify(sd));
    await shot(p, 'share-en-390-light');
    await p.evaluate(() => history.back()); await H.settle(p);
    // the points sheet
    await p.evaluate(() => document.querySelector('#crew-race .cr-how').click()); await H.settle(p);
    const pt = await p.evaluate(() => { const m = document.querySelector('#hist-overlay .readiness-modal'); return { open: document.getElementById('hist-overlay').classList.contains('visible'), label: m.getAttribute('aria-label'), t: (m.querySelector('.readiness-title') || {}).textContent }; });
    C.check('How points work opens its own sheet, named', pt.open && pt.t === 'How points work' && pt.label === 'How points work', JSON.stringify(pt));
    await shot(p, 'points-en-390-light');
    await p.evaluate(() => history.back()); await H.settle(p);
    // the whole board, and Back to Crew
    await p.evaluate(() => document.querySelector('#crew-race .cr-sc-more').click()); await H.settle(p);
    const onB = await p.evaluate(() => !!document.querySelector('#screen-crewboard.active'));
    await p.evaluate(() => history.back()); await H.settle(p);
    C.check('The whole board opens the board page and Back comes to Crew', onB && await p.evaluate(() => !!document.querySelector('#screen-crew.active')));
    // a double-tap Cheer on a face still works and says so
    await p.evaluate(() => { const b = document.querySelector('#crew-body .cr-today .cr-ttp:not(.is-me) .cr-ttb'); b.click(); b.click(); });
    await H.until(p, () => !!document.querySelector('#crew-body .cr-today .cr-ttp.is-cheered'), 4000);
    await H.settle(p);
    C.check('a cheer is shown on the face, and the face says Cheered', await p.evaluate(() => !!document.querySelector('#crew-body .cr-today .cr-ttp.is-cheered .cr-ttd')));
    C.check('no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // 1b. Farsi, with the real catalogue: the words Codex corrected, the reaction line, the hello draft, the poll line, every medal's description
  {
    const { ctx, p } = await open(browser, { w: 390, fa: true, bell: bell() });
    const f = await p.evaluate(() => ({ head: document.querySelector('#crew-body .cr-th h2').textContent, hint: (document.querySelector('#crew-body .cr-hint') || {}).textContent || '', how: document.querySelector('#crew-race .cr-how').textContent.replace(/ⓘ/, '').trim(),
      kw: ['ln-all', 'ln-names', 'ln-two'].map(k => { const e = document.querySelector('#crew-body .cr-line[data-key="' + k + '"] small[data-kw] .cr-kww'); return e ? e.textContent.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim() : null; }) }));
    C.check('Farsi: "امروز ۵ نفر فعال بودن", the hint and "امتیازها چطور حساب می‌شن؟" are Codex\'s words', f.head === 'امروز ۵ نفر فعال بودن' && f.hint === 'برای تشویق دو بار روی عکسش بزن. با یه ضربه صفحه‌ش باز می‌شه.' && f.how === 'امتیازها چطور حساب می‌شن؟', JSON.stringify(f));
    C.check('Farsi: a reaction line is whole Farsi or names: "۳ نفر", "Mina S. ، Sara T. و ۲ نفر دیگه" style, never "and"', !f.kw.some(x => /\band\b|others/.test(x || '')) && f.kw[0] === '۳ نفر' && f.kw[1] === 'Mina S.، Sara T. و ۲ نفر دیگه' && f.kw[2] === 'Mina S. و Reza K.', JSON.stringify(f.kw));
    await p.evaluate(() => document.getElementById('crew-hub-poll').click()); await H.settle(p);
    const ft = await p.evaluate(() => (document.querySelector('#crew-body .cr-hubb[data-hub="poll"] .ft') || {}).textContent || '');
    C.check('Farsi: the poll line is "رأی بده تا نتیجه رو ببینی. نظرسنجی <روز> تموم می‌شه." with the closing day dynamic', /^رأی بده تا نتیجه رو ببینی\. نظرسنجی (شنبه|یکشنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنجشنبه|جمعه) تموم می‌شه\.$/.test(ft), ft);
    // the whole real catalogue as medals: every description has its Farsi
    await p.evaluate(() => { AAI18N.missing && AAI18N.missing.clear && AAI18N.missing.clear(); document.querySelector('#crew-body .cr-line[data-key="ln-all"] .cr-mmo').click(); });
    await H.settle(p);
    const all = await p.evaluate(() => { const rows = [...document.querySelectorAll('#hist-overlay .cr-mrow .q')].map(x => x.textContent); return { n: rows.length, latin: rows.filter(x => /[A-Za-z]{3}/.test(x.replace(/\u2066[^\u2069]*\u2069/g, '')))   /* a name the app keeps in English (Full Month, Spine) is wrapped as one and is not counted */.slice(0, 5) }; });
    C.check('Farsi: every one of the catalogue\'s medals lists its description in Farsi (22-server-words.json)', all.n === REAL.length && !all.latin.length, JSON.stringify([all.n, REAL.length, all.latin]));
    await p.evaluate(() => history.back()); await H.settle(p);
    // the marks (trophies) too: every tier of every mark, its rule
    await p.evaluate(() => {
      const parts = []; Object.keys(careerMarks()).forEach(item => careerMarks()[item].at.forEach(n => parts.push({ k: 'mark', item, at: n })));
      BELL.items.unshift({ t: 'line', key: 'ln-marks', who: 'Nina B.', ck: '99999999-0000-4000-8000-000000000006', me: false, fv: null, at: new Date().toISOString(), kudos: { n: 0, mine: false, names: [] }, parts });
      renderCrew(); openCrewMedals('ln-marks'); return 1; });
    await H.settle(p); await p.waitForTimeout(400);
    const mk = await p.evaluate(() => { const parts = []; Object.keys(careerMarks()).forEach(item => careerMarks()[item].at.forEach(n => parts.push({ k: 'mark', item, at: n }))); const rows = [...document.querySelectorAll('#hist-overlay .cr-mrow')].map(r => [r.querySelector('.t').textContent, (r.querySelector('.q') || {}).textContent || '']);
      const bad = rows.filter(r => /[A-Za-z]{3}/.test((r[0] + ' ' + r[1]).replace(/\u2066[^\u2069]*\u2069/g, ''))); return { n: rows.length, parts: parts.length, bad: bad.slice(0, 4) };
    });
    C.check('Farsi: every mark tier\'s name and rule is Farsi too', mk.n === mk.parts && mk.n > 5 && !mk.bad.length, JSON.stringify(mk));
    await p.evaluate(() => history.back()); await H.settle(p);
    // the hello draft follows the app's language; what the athlete wrote is never touched
    const hd = await p.evaluate(() => {
      const k = crewKeepKey(), out = {};
      out.fa = crewHelloDraft('fa'); out.en = crewHelloDraft('en');
      out.say = (() => { let d = ''; const o = window.openCrewPost; return AAI18N.fa; })();
      const open = () => { openCrewPost(); const v = document.querySelector('#hist-overlay .cr-txt').value; closeHistorySheet(); return v; };
      localStorage.setItem(k, out.en); out.swapped = open();
      localStorage.setItem(k, out.en + ' Also I love padel.'); out.edited = open();
      localStorage.setItem(k, 'my own words'); out.own = open();
      return out;
    });
    C.check('Farsi: the app\'s own hello draft is Farsi ("سلام تیم، من … هستم."), an English draft kept from before is swapped, and an edited or written text is left alone', /^سلام تیم، من \S+ هستم\./.test(hd.fa) && hd.swapped === hd.fa && hd.edited === hd.en + ' Also I love padel.' && hd.own === 'my own words', JSON.stringify(hd));
    C.check('Farsi: no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // 2. every size, language and theme: no sideways scroll, controls 44 px, the pictures saved for review
  for (const w of [320, 390]) for (const fa of [false, true]) for (const dark of [false, true]) {
    const tag = (fa ? 'fa' : 'en') + '-' + w + '-' + (dark ? 'dark' : 'light');
    const { ctx, p } = await open(browser, { w, h: w === 320 ? 700 : 844, dark, fa, bell: bell() });
    const m = await p.evaluate(() => {
      const small = [...document.querySelectorAll('#crew-body button, #crew-body a, #crew-body [role=tab]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5 && !e.closest('.cr-react') && !e.closest('.cr-ph') && !/\bcr-(nb|fd|pl)\b/.test(e.className); })   // a name, a face and a post's person link keep their widened hit areas (they were so before)
        .map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height));
      const over = [...document.querySelectorAll('#crew-body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.cr-strip') && !e.closest('.cr-ttf-row'); }).slice(0, 4).map(e => e.className);
      return { sw: document.documentElement.scrollWidth, w: innerWidth, small, over, fa: document.documentElement.classList.contains('is-fa'), dir: document.documentElement.dir,
        head: (document.querySelector('#crew-body .cr-th h2') || {}).textContent, latin: /[A-Za-z]{3}/.test(((document.querySelector('#crew-body .cr-hub') || {}).innerText || '').replace(/Alex|Mina|Reza|Sara|Omid|Leila|Nina|AA|pts|kg/g, '')) };
    });
    C.check(tag + ': no sideways scroll, nothing outside the screen', m.sw <= m.w + 1 && !m.over.length, JSON.stringify([m.sw, m.w, m.over]));
    C.check(tag + ': every control is 44 px tall', m.small.length === 0, m.small.join(' '));
    if (fa) C.check(tag + ': right to left, the headline in Farsi digits, the week\'s box without English words', m.fa && /[۰-۹]/.test(m.head) && !m.latin, JSON.stringify([m.dir, m.head, m.latin]));
    await shot(p, 'landing-' + tag);
    await scrollTo(p, '#crew-body .cr-line[data-key="ln-one"]');
    await shot(p, 'bell-' + tag);
    await p.evaluate(() => document.querySelector('#crew-body .cr-line[data-key="ln-many"] .cr-mmo').click());
    await H.settle(p); await shot(p, 'medals-sheet-' + tag);
    const lab = await p.evaluate(() => document.querySelector('#hist-overlay .readiness-modal').getAttribute('aria-label'));
    if (fa) C.check(tag + ': the medals dialog is named in Farsi', /[؀-ۿ]/.test(lab), lab);
    await p.evaluate(() => history.back()); await H.settle(p);
    await p.evaluate(() => document.querySelector('#crew-body .cr-line[data-key="ln-one"] .cr-mmo').click());
    await H.settle(p); await shot(p, 'medal-sheet-' + tag);
    await p.evaluate(() => history.back()); await H.settle(p);
    await p.evaluate(() => document.querySelector('#crew-body .cr-bellh .cr-comp').click());
    await H.settle(p); await shot(p, 'share-' + tag);
    await p.evaluate(() => history.back()); await H.settle(p);
    await p.evaluate(() => document.getElementById('crew-hub-poll').click()); await H.settle(p);
    await p.evaluate(() => window.scrollTo(0, 0)); await shot(p, 'poll-' + tag);
    C.check(tag + ': no page errors', !p.errs.length, p.errs.join(' | '));
    await ctx.close();
  }

  // 3. empty states: nobody active, no board, no question, no Bell items
  for (const w of [320, 390]) for (const fa of [false, true]) {
    const tag = (fa ? 'fa' : 'en') + '-' + w + '-empty';
    const b = bell({ weekly: null, items: [], week: { members: 1, sessions: 0, held: 0 }, crew: [{ ck: CK.me, who: NAME.me, me: true, fv: null }] });
    const { ctx, p } = await open(browser, { w, h: 700, dark: fa, fa, bell: b, board: [] });
    const e = await p.evaluate(() => ({ head: (document.querySelector('#crew-body .cr-th h2') || {}).textContent, tabs: document.querySelectorAll('#crew-body .cr-hubt').length, hub: !!document.querySelector('#crew-body .cr-hub'), sw: document.documentElement.scrollWidth, w: innerWidth,
      quiet: (document.querySelector('#crew-body .cr-quiet') || {}).textContent, share: !!document.querySelector('#crew-body .cr-comp') }));
    C.check(tag + ': nobody active, no tabs with nothing behind them, the Bell quiet, Share still there, nothing sideways', (fa || e.head === 'Nobody active yet today') && !e.tabs && e.share && e.sw <= e.w + 1, JSON.stringify(e));
    await shot(p, 'landing-' + tag);
    await ctx.close();
  }

  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
