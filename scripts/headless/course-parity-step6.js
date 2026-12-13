// The course move's step-6 parity checks (docs/record/COURSE-MOVE-PLAN.md, step 6; course/parity.json rows LEARN-01, LEARN-02, LOOK-13).
// course-parity.js merges CHECKS6 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// One made-up course programme (course(), from the step-3 fixture: nothing here is real athlete data or real course words) with a `learn` field: three groups, a
// string lesson, a slug-object with a summary and an audience, two lessons only the course has (with blocks and their Farsi twins), and one slug the library does not
// hold. The library is the repo's own (H.library()), with a Farsi copy added to one article. Every check is a fact the athlete would see or a key the app writes.
// One browser serves all four; requiring this file launches nothing.
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step6.js
'use strict';

const wait = ms => new Promise(r => setTimeout(r, ms));
const { course } = require('./course-parity-step3.js');

const K1 = 'training/what-tennis-demands', K2 = 'training/why-strength-training', K4 = 'training/strength-for-tennis', K5 = 'recovery/what-helps-recovery';
const LONG = 'Read the card from the top. The name is first, then the numbers, then the pill. '.repeat(3);

function readCardBlocks(fa) {
  const t = (en, f) => fa ? f : en;
  const paras = [];
  for (let i = 1; i <= 14; i++) paras.push({ type: 'p', text: t(LONG + i, 'کارت را از بالا بخوانید. ' + i) });
  return [].concat(paras.slice(0, 2),
    [{ type: 'h', text: t('The numbers', 'عددها') },
      { type: 'list', items: t(['Sets', 'Reps', 'Rest'], ['ست', 'تکرار', 'استراحت']) },
      { type: 'ol', items: t(['Read the name.', 'Read the numbers.', 'Start the set.'], ['نام را بخوانید.', 'عددها را بخوانید.', 'ست را شروع کنید.']) },
      { type: 'warn', text: t('Stop if a joint hurts.', 'اگر مفصلی درد گرفت، بایستید.') },
      { type: 'callout', label: t('Rule', 'قانون'), text: t('The card is the plan.', 'کارت همان برنامه است.') }],
    paras.slice(2));
}
function learnFixture() {
  return { groups: [
    { title: 'The basics', title_fa: 'پایه‌ها', lessons: [K1, 'training/not-in-the-library', { slug: K2, summary: 'Why lifting helps.', summary_fa: 'چرا وزنه کمک می‌کند.', audience: 'Parents', audience_fa: 'والدین' }] },
    { title: 'Training', title_fa: 'تمرین', lessons: [
      { id: 'read-card', title: 'Read your card', title_fa: 'کارت خود را بخوانید', readMins: 3, blocks: readCardBlocks(false), blocks_fa: readCardBlocks(true) }, K4] },
    { title: 'Recovery', title_fa: 'ریکاوری', lessons: [K5,
      { id: 'level-3', title: 'Ready for level 3', title_fa: 'آمادهٔ سطح ۳', readMins: 2, blocks: [{ type: 'p', text: 'You are ready when the numbers say so.' }], blocks_fa: [{ type: 'p', text: 'وقتی عددها بگویند آماده‌اید.' }] }] },
  ] };
}
function lprog(H, lang, noLearn) {
  const P = course(H, 'adult');
  if (!noLearn) P.learn = learnFixture();
  if (lang) P.athlete.lang = lang;
  return P;
}
// The repo's library, with a Farsi copy of the first lesson (a full copy: only the words differ).
function lib(H) {
  const L = H.library();
  L.article.forEach(c => (c.items || []).forEach(it => {
    if (c.id + '/' + it.id === K1) it.fa = Object.assign({}, it, { title: 'نیازهای تنیس', readMins: 5, fa: undefined });
  }));
  return L;
}

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');";
    const open = extra => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], stub: { library: lib(H) } }, extra));
    const T1 = '2026-12-01T09:00:00.000Z', T2 = '2026-12-02T09:00:00.000Z';
    const SEED = { _lessons: { [K1]: T1, [K2]: T2 } };
    const key = p => p.evaluate(() => JSON.parse(localStorage.getItem(ATHLETE_ID + '_lessons') || 'null'));
    const pane = async p => { await p.evaluate(() => { goTo('workouts'); return setLibPane('playbook'); }); await wait(500); };
    const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
    try {
      // ── the track, in English ──
      {
        const { ctx, p } = await open({ prog: lprog(H), seed: SEED });
        await pane(p);
        const t = await p.evaluate(() => ({
          host: !!document.getElementById('pb-course'),
          head: (document.querySelector('#pb-course .lib-sec-t') || {}).textContent, count: (document.querySelector('#pb-course .lib-sec-n') || {}).textContent,
          bar: (document.querySelector('#pb-course .lz-bar i') || {}).style && document.querySelector('#pb-course .lz-bar i').style.width,
          nums: Array.from(document.querySelectorAll('#pb-course .lz-row .lz-n')).map(e => e.textContent),
          names: Array.from(document.querySelectorAll('#pb-course .lz-row .sr-name')).map(e => e.textContent.replace(/\s+/g, ' ').trim()),
          ticks: Array.from(document.querySelectorAll('#pb-course .lz-row')).filter(r => r.querySelector('.lz-tick')).map(r => r.dataset.key),
          nexts: Array.from(document.querySelectorAll('#pb-course .lz-row.is-next')).map(r => r.dataset.key + ':' + r.querySelector('.lz-tag').textContent),
          exp: Array.from(document.querySelectorAll('#pb-course .lz-grp')).map(b => b.getAttribute('aria-expanded')),
          gtx: Array.from(document.querySelectorAll('#pb-course .lz-grp')).map(b => b.textContent.replace(/\s+/g, ' ').trim()),
          shown: Array.from(document.querySelectorAll('#pb-course .lz-list')).map(l => !l.hidden),
          cover: (() => { const c = document.querySelector('#pb-course .lz-cover'); return c && { key: c.dataset.key, eb: c.querySelector('.pb-eb').textContent.replace(/\s+/g, ' ').trim(), title: c.querySelector('.pb-title').textContent, min: c.querySelector('.pb-min').textContent, img: !!c.querySelector('.pb-img') }; })(),
          aud: Array.from(document.querySelectorAll('#pb-course .lz-row')).map(r => (r.querySelector('.lz-for') || {}).textContent || '').map(x => x.replace(/\s+/g, ' ').trim()),
          sum: Array.from(document.querySelectorAll('#pb-course .lz-row')).map(r => (r.querySelector('.sr-for') || {}).textContent || ''),
          all: (document.querySelector('.lz-all') || {}).textContent,
          after: document.getElementById('pb-course') && document.getElementById('pb-course').nextElementSibling && document.getElementById('pb-course').nextElementSibling.className,
          pbRows: document.querySelectorAll('#lib-playbook .pb-list .pb-row').length, pbCats: document.querySelectorAll('#lib-playbook > .lib-sec').length,
          pbLib: (_readManifest.categories || []).reduce((n, c) => n + (c.articles || []).length, 0),
          tall: Array.from(document.querySelectorAll('#pb-course .lz-grp, #pb-course .lz-row, #pb-course .lz-cover')).filter(b => b.getBoundingClientRect().height > 0).every(b => b.getBoundingClientRect().height >= 44),
          wide: document.documentElement.scrollWidth <= window.innerWidth + 1,
        }));
        note('lessons-track', t.host && t.head === 'Your course' && t.count === '2 of 6 read' && t.bar === '33%', 'the header says 2 of 6 read with a third of a bar: ' + JSON.stringify([t.head, t.count, t.bar]));
        note('lessons-track', JSON.stringify(t.nums) === '["1.","2.","3.","4.","5.","6."]' && !t.names.some(n => /not-in-the-library/.test(n)), 'numbered 1 to 6 across the groups, the slug the library lacks skipped: ' + JSON.stringify(t.names));
        note('lessons-track', JSON.stringify(t.ticks) === JSON.stringify([K1, K2]), 'ticks on the two read lessons only: ' + JSON.stringify(t.ticks));
        note('lessons-track', t.cover && t.cover.key === 'course/read-card' && /Next · Lesson 3/.test(t.cover.eb) && /Training/.test(t.cover.eb) && t.cover.title === 'Read your card' && /3 min read/.test(t.cover.min), 'the cover is the first unread lesson (3), with its group and minutes: ' + JSON.stringify(t.cover));
        note('lessons-track', JSON.stringify(t.nexts) === '["course/read-card:Next"]', 'one row is marked Next: ' + JSON.stringify(t.nexts));
        note('lessons-track', JSON.stringify(t.exp) === '["false","true","false"]' && JSON.stringify(t.shown) === '[false,true,false]' && /^1The basics2 of 2/.test(t.gtx[0]) && /^3Recovery0 of 2/.test(t.gtx[2]), 'the next lesson\'s group is open, the others one line each (n · title · x of y): ' + JSON.stringify([t.exp, t.gtx]));
        note('lessons-track', /^For: Parents$/.test(t.aud[1]) && t.aud.filter(Boolean).length === 1 && t.sum[1] === 'Why lifting helps.' && t.sum.filter(Boolean).length === 1, 'the audience tag and the summary only where the lesson has them: ' + JSON.stringify([t.aud, t.sum]));
        note('lessons-track', t.all === 'All Playbook articles' && t.after === 'lz-all' && t.pbRows === t.pbLib - 1 && t.pbCats >= 3, 'the Playbook is whole below its label, the latest one shown once, as the cover (' + t.pbRows + ' of ' + t.pbLib + ' articles): ' + JSON.stringify([t.all, t.pbRows, t.pbLib]));
        note('lessons-track', t.tall && t.wide, 'every tap target 44 px and nothing wider than the phone: ' + JSON.stringify([t.tall, t.wide]));
        // a closed group opens in place
        await p.evaluate(() => document.querySelectorAll('#pb-course .lz-grp')[2].click());
        const g3 = await p.evaluate(() => ({ e: document.querySelectorAll('#pb-course .lz-grp')[2].getAttribute('aria-expanded'), v: !document.querySelectorAll('#pb-course .lz-list')[2].hidden, rows: document.querySelectorAll('#pb-course .lz-list')[2].querySelectorAll('.lz-row').length }));
        note('lessons-track', g3.e === 'true' && g3.v && g3.rows === 2, 'a closed group opens in place: ' + JSON.stringify(g3));
        // opening the course-only lesson 3
        await p.evaluate(() => document.querySelector('#pb-course .lz-cover').click()); await wait(700);
        const a = await p.evaluate(() => ({
          eb: (document.querySelector('#ar-eyebrow .hm-chip') || {}).textContent, title: document.getElementById('ar-title').textContent, meta: Array.from(document.querySelectorAll('#ar-eyebrow .hm-chip')).slice(1).map(c => c.textContent).join(' ') + ' ' + document.getElementById('ar-plain').textContent,
          ol: document.querySelectorAll('#ar-body .ar-ol li').length, warn: document.querySelectorAll('#ar-body .ar-warn').length,
          next: (document.querySelector('#ar-body .lz-nextrow .hrow-v') || {}).textContent, nextL: (document.querySelector('#ar-body .lz-nextrow .hrow-l') || {}).textContent,
          readHidden: document.getElementById('lz-read').hidden, y: window.scrollY,
        }));
        note('lessons-track', a.eb === 'Your course · Lesson 3 of 6' && a.title === 'Read your card' && /3 min read/.test(a.meta) && /Training/.test(a.meta), 'a course-only lesson opens in lesson mode: ' + JSON.stringify([a.eb, a.title, a.meta]));
        note('lessons-track', a.ol === 3 && a.warn === 1 && a.nextL === 'Next lesson' && /Lift for the Court/.test(a.next || ''), 'its blocks draw and the Next lesson door names lesson 4: ' + JSON.stringify([a.ol, a.warn, a.nextL, a.next]));
        const k0 = await key(p);
        note('lessons-track', a.readHidden && !k0['course/read-card'], 'not read before the end of the page: ' + JSON.stringify(k0));
        await p.evaluate(() => document.getElementById('lz-sentinel').scrollIntoView()); await wait(600);
        const k1 = await key(p);
        note('lessons-track', !!k1['course/read-card'] && !!k1[K1] && k1[K1] === T1 && !(await p.evaluate(() => document.getElementById('lz-read').hidden)), 'reaching the end writes <id>_lessons and shows "Lesson read": ' + JSON.stringify(k1));
        // Next lesson
        await p.evaluate(() => document.querySelector('#ar-body .lz-nextrow').click()); await wait(700);
        const n4 = await p.evaluate(() => ({ eb: (document.querySelector('#ar-eyebrow .hm-chip') || {}).textContent, title: document.getElementById('ar-title').textContent, y: window.scrollY, read: document.getElementById('lz-read').hidden }));
        note('lessons-track', n4.eb === 'Your course · Lesson 4 of 6' && /Lift for the Court/.test(n4.title) && n4.y === 0 && n4.read, 'the Next lesson door opens lesson 4 at the top, not yet read: ' + JSON.stringify(n4));
        const k2 = await key(p);
        note('lessons-track', !k2[K4] && !!k2['course/read-card'], 'opening a lesson does not mark it: ' + JSON.stringify(Object.keys(k2)));
        // the last lesson has no Next lesson
        await p.evaluate(() => openLesson('course/level-3')); await wait(600);
        const last = await p.evaluate(() => ({ eb: (document.querySelector('#ar-eyebrow .hm-chip') || {}).textContent, next: document.querySelectorAll('#ar-body .lz-nextrow').length, p: document.querySelectorAll('#ar-body .ar-p').length }));
        note('lessons-track', last.eb === 'Your course · Lesson 6 of 6' && last.next === 0 && last.p === 1, 'the last lesson has no Next lesson row: ' + JSON.stringify(last));
        // back: the ticks are fresh and the cover moved on
        await p.evaluate(() => arBack()); await wait(600);
        const b = await p.evaluate(() => ({ ticks: document.querySelectorAll('#pb-course .lz-row .lz-tick').length, count: (document.querySelector('#pb-course .lib-sec-n') || {}).textContent, cover: (document.querySelector('#pb-course .lz-cover') || {}).dataset.key }));
        note('lessons-track', b.ticks === 4 && b.count === '4 of 6 read' && b.cover === K4, 'back in the Playbook the track is repainted (lessons 1, 2, 3 and the short last one, which is read the moment it opens; the cover is lesson 4): ' + JSON.stringify(b));
        // all read: the cover says so and starts again
        await p.evaluate(() => { const o = {}; lessonsPlan().list.forEach(l => { o[l.key] = '2026-12-03T00:00:00.000Z'; }); lessonsSave(o); paintLessonTrack(); });
        const all = await p.evaluate(() => { const c = document.querySelector('#pb-course .lz-cover'); return { key: c.dataset.key, title: c.querySelector('.pb-title').textContent, min: c.querySelector('.pb-min').textContent, count: document.querySelector('#pb-course .lib-sec-n').textContent, next: document.querySelectorAll('#pb-course .lz-row.is-next').length, exp: Array.from(document.querySelectorAll('#pb-course .lz-grp')).map(x => x.getAttribute('aria-expanded')).join() }; });
        note('lessons-track', all.key === K1 && /all the lessons/.test(all.title) && /Lesson 1 again/.test(all.min) && all.count === '6 of 6 read' && all.next === 0 && all.exp === 'true,false,false', 'all read: the cover says so and opens lesson 1 again: ' + JSON.stringify(all));
        note('lessons-track', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── the track, in Farsi ──
      {
        const { ctx, p } = await open({ prog: lprog(H, 'fa'), seed: SEED, init: FARSI });
        const fa = await p.evaluate(() => !!(window.AAI18N && AAI18N.fa));
        await pane(p);
        const t = await p.evaluate(() => ({
          head: document.querySelector('#pb-course .lib-sec-t').textContent, count: document.querySelector('#pb-course .lib-sec-n').textContent,
          groups: Array.from(document.querySelectorAll('#pb-course .lz-gt')).map(e => e.textContent),
          names: Array.from(document.querySelectorAll('#pb-course .lz-row .sr-name')).map(e => e.textContent.replace(/\s+/g, ' ').trim()),
          sum: (document.querySelectorAll('#pb-course .lz-row')[1].querySelector('.sr-for') || {}).textContent, aud: (document.querySelectorAll('#pb-course .lz-row')[1].querySelector('.lz-for') || {}).textContent,
          eb: document.querySelector('#pb-course .lz-cover .pb-eb').textContent.replace(/\s+/g, ' ').trim(), tag: (document.querySelector('#pb-course .lz-tag') || {}).textContent,
          all: document.querySelector('.lz-all').textContent,
        }));
        note('lessons-track', fa && t.groups.join() === 'پایه‌ها,تمرین,ریکاوری' && /کارت خود را بخوانید/.test(t.names[2]) && /آمادهٔ سطح/.test(t.names[5]), 'Farsi: the group titles and a course-only lesson come from the _fa twins: ' + JSON.stringify([t.groups, t.names]));
        note('lessons-track', /نیازهای تنیس/.test(t.names[0]) && /چرا وزنه کمک می‌کند/.test(t.sum) && /والدین/.test(t.aud) && /برای/.test(t.aud), 'Farsi: a library lesson takes the library\'s Farsi copy, the summary and audience their twins: ' + JSON.stringify([t.names[0], t.sum, t.aud]));
        note('lessons-track', t.head === 'دورهٔ شما' && /از/.test(t.count) && /خوانده/.test(t.count) && /بعدی/.test(t.eb) && t.tag === 'بعدی' && /راهنمای بازی/.test(t.all), 'Farsi: the app\'s own words are translated: ' + JSON.stringify([t.head, t.count, t.eb, t.tag, t.all]));
        await p.evaluate(() => document.querySelector('#pb-course .lz-cover').click()); await wait(700);
        const a = await p.evaluate(() => ({ eb: (document.querySelector('#ar-eyebrow .hm-chip') || {}).textContent, title: document.getElementById('ar-title').textContent, ol: Array.from(document.querySelectorAll('#ar-body .ar-ol li')).map(l => l.textContent), warn: (document.querySelector('#ar-body .ar-warn') || {}).textContent, wl: (document.querySelector('#ar-body .ar-wl') || {}).textContent, nextL: (document.querySelector('#ar-body .lz-nextrow .hrow-l') || {}).textContent }));
        note('lessons-track', /دورهٔ شما/.test(a.eb) && /درس/.test(a.eb) && a.title === 'کارت خود را بخوانید' && a.ol[0] === 'نام را بخوانید.' && /مفصلی/.test(a.warn) && /مراقب/.test(a.wl) && a.nextL === 'درس بعدی', 'Farsi: a lesson\'s page uses blocks_fa, the warning label and the Next lesson door: ' + JSON.stringify(a));
        note('lessons-track', p.errs.length === 0, 'no page errors in Farsi: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── the coach's preview keeps it in memory ──
      {
        const { ctx, p } = await open({ prog: lprog(H) });
        await p.evaluate(() => { window.IS_PREVIEW = true; lessonsLoad.mem = null; lessonMarkRead('training/what-tennis-demands'); });
        const w = await p.evaluate(() => ({ ls: localStorage.getItem(ATHLETE_ID + '_lessons'), mem: Object.keys(lessonsLoad()) }));
        note('lessons-track', w.ls === null && w.mem.join() === K1, 'the coach preview writes no key and holds the tick in memory: ' + JSON.stringify(w));
        await ctx.close();
      }
      // ── the page's blocks ──
      {
        const { ctx, p } = await open({ prog: H.fixture() });
        await p.evaluate(() => {
          _libItems['t/sections'] = { id: 'sections', title: 'Sections', category: 'Test', readMins: 2, blocks: [
            { type: 'p', text: 'A first paragraph.' }, { type: 'h', text: 'A heading' }, { type: 'list', items: ['One', 'Two'] },
            { type: 'ol', items: ['Step one', 'Step two <img src=x onerror="window.__pwn=1">', 'Step three'] },
            { type: 'warn', text: 'Never <img src=x onerror="window.__pwn=2"> do this.' },
            { type: 'warn', label: 'Stop <b>now</b>', text: 'A second warning.' },
            { type: 'callout', label: 'Rule', text: 'Keep it simple.' }] };
          openArticle('t/sections');
        }); await wait(600);
        const s = await p.evaluate(() => {
          const li = document.querySelectorAll('#ar-body ol.ar-ol li'), w = document.querySelectorAll('#ar-body .ar-warn');
          const cs = getComputedStyle(w[0]), clay = (() => { const t = document.createElement('i'); t.style.borderTop = '1px solid var(--clay)'; document.body.appendChild(t); const c = getComputedStyle(t).borderTopColor; t.remove(); return c; })();   // --clay resolved (the redesign made it the Look orange, 2026-12-08)
          return { li: Array.from(li).map(l => l.textContent), ulLi: document.querySelectorAll('#ar-body ul.ar-list li').length, warn: w.length, w0: w[0].textContent, lab: Array.from(w).map(x => x.querySelector('.ar-wl').textContent),
            imgs: document.querySelectorAll('#ar-body img').length, pwn: window.__pwn, bold: document.querySelectorAll('#ar-body .ar-wl b').length, callout: document.querySelectorAll('#ar-body .ar-callout').length,
            border: cs.borderTopColor, bg: cs.backgroundColor, clay, num: getComputedStyle(li[1], '::before').content, labCol: getComputedStyle(w[0].querySelector('.ar-wl')).color,
            h: document.querySelectorAll('#ar-body .ar-h').length, lead: document.querySelectorAll('#ar-body .ar-lead').length };
        });
        note('lesson-sections', s.li.length === 3 && s.li[0] === 'Step one' && s.warn === 2 && s.callout === 1 && s.ulLi === 2 && s.h === 1, 'p, h, list, ol, warn and callout all draw (3 numbered items, 2 warnings): ' + JSON.stringify([s.li, s.warn, s.callout, s.ulLi]));
        note('lesson-sections', s.lab[0] === 'Careful' && s.lab[1] === 'Stop <b>now</b>' && s.bold === 0, 'a warning\'s label defaults to Careful and a label is text, not markup: ' + JSON.stringify(s.lab));
        note('lesson-sections', s.imgs === 0 && s.pwn === undefined && /<img src=x onerror=/.test(s.w0) && /<img src=x onerror=/.test(s.li[1]), 'a text with <img onerror> is shown as text, in a warning and in a numbered item: ' + JSON.stringify([s.imgs, s.pwn, s.w0]));
        note('lesson-sections', s.border === s.clay && s.bg !== 'rgba(0, 0, 0, 0)' && s.num === 'counter(ar-ol)' && s.labCol !== s.border, 'the warning has a clay edge and a tint (label in clay ink), the numbers come from a counter: ' + JSON.stringify([s.border, s.bg, s.num, s.labCol]));
        note('lesson-sections', p.errs.length === 0, 'no page errors: ' + p.errs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── a programme without `learn` ──
      {
        const { ctx, p } = await open({ prog: lprog(H, null, true) });
        await pane(p);
        const d = await p.evaluate(() => {
          const host = document.getElementById('lib-playbook');
          // what renderPlaybook() drew before step 6, rebuilt here from the same manifest with the old template
          const cats = (_readManifest.categories || []).filter(c => (c.articles || []).length);
          const mins = n => n ? esc(String(n)) + ' min read' : '';
          const lr = latestRead(cats), first = lr.cat, latest = lr.art;
          // 2026-12-08: the plain line under an English title (its seoTitle without the site tail), and the latest read not listed again
          const plain = (a, cls) => { const d = libPlain(a); return d ? `<span class="${cls}" translate="no">${esc(d)}</span>` : ''; };   // the plain line under an English title (libPlain())
          // 2026-12-11 (e98cafb8): every row starts with its article's own cover, pbThumb()
          const rowOf = a => `<button type="button" class="pb-row" data-file="${esc(a.file || '')}" onclick="openArticle(this.dataset.file)">${pbThumb(a.file)}<span class="sr-b"><span class="sr-name">${esc(a.title || '')}</span>${plain(a, 'sr-for pb-dek')}<span class="sr-meta">${mins(a.readMins)}</span></span><span class="sr-go" aria-hidden="true">›</span></button>`;
          // 2026-12-08 (Library redesign, stage 6): the latest read is a picture card (.lc-tile.pb-latest), the lesson's own picture or the glossy star
          const art = articleArt(latest.file);
          const cover = `<button type="button" class="lc-tile pb-latest" data-file="${esc(latest.file || '')}" onclick="openArticle(this.dataset.file)">`
            + `<span class="hm-pic hk-hab">${art ? tpsPic(art, 'hm-img') : libPicInner({ obj: 'star' })}</span>`
            + `<span class="lc-info"><span class="lc-info-b"><span class="lc-count"><span>Latest</span> · <span>${esc(first.title || '')}</span></span><span class="lc-name">${esc(latest.title || '')}</span>${plain(latest, 'lc-count')}<span class="lc-count">${mins(latest.readMins)}</span></span><span class="sr-go" aria-hidden="true">›</span></span></button>`;
          const sections = cats.map(c => {
            const list = c.articles.filter(a => a !== latest), n = list.length;
            if (!n) return '';
            const rows = list.map(rowOf).join('');
            return `<div class="lib-sec"><span class="lib-sec-t">${esc(c.title || '')}</span><span class="lib-sec-n">${n} ${n === 1 ? 'article' : 'articles'}</span></div><div class="pb-list">${rows}</div>`;
          }).join('');
          const want = '<p class="pb-lead">Articles from me</p>' + cover + sections;
          const tmp = document.createElement('div'); tmp.innerHTML = want;
          const noPic = h => h.replace(/<img[^>]*>/g, '');   // the cover's picture is the lesson's own since 2026-12-06 (every athlete): compare without it
          return { same: noPic(tmp.innerHTML) === noPic(host.innerHTML), len: host.innerHTML.length, host: !!document.getElementById('pb-course'), lz: /lz-|pb-course/.test(host.innerHTML), all: !!document.querySelector('.lz-all'), learn: learnOf() };
        });
        note('lessons-dormant', d.learn === null && !d.host && !d.lz && !d.all, 'no track host, no label, no lesson markup: ' + JSON.stringify([d.learn, d.host, d.lz, d.all]));
        note('lessons-dormant', d.same && d.len > 500, 'the Playbook\'s HTML is what the old template made from the same library, its cover picture aside (' + d.len + ' characters)');
        // an article still opens as it did: its category in the eyebrow, no lesson foot, no ol/warn artefacts
        await p.evaluate(() => openArticle('training/what-tennis-demands')); await wait(600);
        const ar = await p.evaluate(() => ({ eb: (document.querySelector('#ar-eyebrow .hm-chip') || {}).textContent, foot: document.querySelectorAll('#ar-body .lz-read, #ar-body .lz-nextrow, #ar-body .lz-sentinel').length, meta: Array.from(document.querySelectorAll('#ar-eyebrow .hm-chip')).slice(1).map(c => c.textContent).join(' ') + ' ' + document.getElementById('ar-plain').textContent, blocks: document.querySelectorAll('#ar-body > *').length }));
        note('lessons-dormant', ar.eb === 'Training' && ar.foot === 0 && /min read/.test(ar.meta) && ar.blocks > 5, 'an article opens as it did, with no lesson foot: ' + JSON.stringify(ar));
        const wrote = await p.evaluate(() => localStorage.getItem(ATHLETE_ID + '_lessons'));
        note('lessons-dormant', wrote === null && p.errs.length === 0, 'nothing is written and no page errors: ' + JSON.stringify([wrote, p.errs.slice(0, 3)]));
        await ctx.close();
      }
      // ── the sync merge ──
      {
        const { ctx, p } = await open({ prog: lprog(H) });
        const m = await p.evaluate(() => {
          const A = { a: '2026-01-05T00:00:00.000Z', b: '2026-01-02T00:00:00.000Z' }, B = { b: '2026-01-09T00:00:00.000Z', c: '2026-01-03T00:00:00.000Z', a: '2026-01-01T00:00:00.000Z' };
          const run = (l, c, pl) => JSON.parse(mergeStoredValue(ATHLETE_ID + '_lessons', JSON.stringify(l), JSON.stringify(c), pl));
          return { x: run(A, B, false), y: run(B, A, true), none: mergeStoredValue(ATHLETE_ID + '_lessons', null, JSON.stringify(A), false), bad: mergeStoredValue(ATHLETE_ID + '_lessons', '{', JSON.stringify(A), false) };
        });
        const want = { a: '2026-01-01T00:00:00.000Z', b: '2026-01-02T00:00:00.000Z', c: '2026-01-03T00:00:00.000Z' };
        note('lessons-merge', JSON.stringify(Object.keys(m.x).sort()) === '["a","b","c"]', 'two phones\' lessons are the union of their keys: ' + JSON.stringify(Object.keys(m.x)));
        note('lessons-merge', m.x.a === want.a && m.x.b === want.b && m.x.c === want.c, 'the earlier `at` wins each key: ' + JSON.stringify(m.x));
        note('lessons-merge', JSON.stringify(m.y) === JSON.stringify(m.x) || JSON.stringify(Object.entries(m.y).sort()) === JSON.stringify(Object.entries(m.x).sort()), 'the same either way round and whichever side prefers itself: ' + JSON.stringify(m.y));
        note('lessons-merge', JSON.parse(m.none).a === A_AT() && typeof m.bad === 'string', 'a missing side returns the other; a broken blob does not crash: ' + JSON.stringify([m.none, m.bad]));
        await ctx.close();
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}
function A_AT() { return '2026-01-05T00:00:00.000Z'; }

function check(name) {
  return async () => {
    const R = await suite();
    const rows = R[name] || [];
    const bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}

const NAMES = ['lessons-track', 'lesson-sections', 'lessons-dormant', 'lessons-merge'];
const CHECKS6 = {};
NAMES.forEach(n => { CHECKS6[n] = check(n); });
module.exports = { CHECKS6, lprog, learnFixture };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS6[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 2500) + ']'); if (!r.pass) process.exitCode = 1; }
  })().catch(e => { console.error(e); process.exit(1); });
}
