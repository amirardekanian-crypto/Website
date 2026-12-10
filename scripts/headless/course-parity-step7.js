// The course move's step-7 parity checks (docs/record/COURSE-MOVE-PLAN.md, step 7; course/parity.json rows EXER-01, EXER-02, EXER-04, LOOK-14).
// course-parity.js merges CHECKS7 into its registry, so `node scripts/course_parity.js --run` runs them with the rest.
//
// A made-up Spine (nothing here is a real entry or real course words): a bodyweight squat, a wall sit, a barbell squat that has a
// no-equipment swap (and an id the Spine does not hold) and an under-16 line, a machine with neither, a dumbbell curl, a cone drill, a cable row,
// a kettlebell swing whose alias is written with a ZWNJ. The harness answers no get_exercises, so the fixture is the phone's spinecache (and
// spinecache_fa, seeded by an init script, for the Farsi phone). One browser serves all four; requiring this file launches nothing.
//
// Run on its own (serve the repo first, PLAYWRIGHT and CHROMIUM as in lib.js):  node scripts/headless/course-parity-step7.js
'use strict';

const fs = require('fs'), path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const { prog } = require('./course-parity-step4.js');

const ROOT = path.join(__dirname, '..', '..');
const STEPS = ['Stand tall.', 'Sit back.', 'Stand up.'];
const SPINE7 = [
  { id: 'bw-squat', name: 'Bodyweight Squat', aliases: [], pattern: 'squat', equipment: ['floor'], loads: ['knee', 'hip-groin'], purpose: 'Leg strength.', cues: { good: ['Chest up'], bad: [] }, steps: STEPS },
  { id: 'wall-sit', name: 'Wall Sit', aliases: [], pattern: 'squat', equipment: ['wall'], loads: ['knee'], purpose: 'Hold it.', cues: { good: ['Back flat'], bad: [] }, steps: STEPS },
  { id: 'bb-squat', name: 'Barbell Back Squat', aliases: [], pattern: 'squat', equipment: ['barbell', 'rack'], loads: ['knee', 'low-back'], purpose: 'Heavy legs.', cues: { good: ['Brace'], bad: [] }, steps: STEPS,
    video: 'https://www.youtube.com/watch?v=ultWZbUMPL8', noEquip: ['bw-squat', 'ghost-id'], teen: 'Capped: RPE 7 at most, 6 reps at least.' },
  { id: 'hip-machine', name: 'Machine Hip Thrust', aliases: [], pattern: 'hinge', equipment: ['hip thrust machine'], loads: ['hip-groin'], purpose: 'Glutes.', cues: { good: ['Ribs down'], bad: [] }, steps: STEPS },
  { id: 'db-curl', name: 'Dumbbell Curl', aliases: [], pattern: 'isolation', equipment: ['dumbbells', 'bench or floor'], loads: ['elbow-forearm-wrist'], purpose: 'Arms.', cues: { good: ['Elbows still'], bad: [] }, steps: STEPS },
  { id: 'cone-shuffle', name: 'Cone Shuffle', aliases: [], pattern: 'sprint-cod', equipment: ['cones'], loads: ['ankle-foot'], purpose: 'Quick feet.', cues: { good: ['Low hips'], bad: [] }, steps: STEPS },
  { id: 'cable-row', name: 'Cable Row', aliases: [], pattern: 'pull-horizontal', equipment: ['cable'], loads: ['trunk', 'shoulder'], purpose: 'Back.', cues: { good: ['Pull to ribs'], bad: [] }, steps: STEPS },
  { id: 'kb-swing', name: 'Kettlebell Swing', aliases: ['کتل‌بل سوئینگ'], pattern: 'hinge', equipment: ['kettlebell'], loads: ['hamstring'], purpose: 'Hips.', cues: { good: ['Snap'], bad: [] }, steps: STEPS },
];
const FA7 = [{ id: 'bb-squat', teen: 'حداکثر فشار ۷ از ۱۰ و دست‌کم ۶ تکرار.', steps: ['راست بایستید.', 'بنشینید.', 'بلند شوید.'] }];
const ID = id => SPINE7.find(e => e.id === id).name;
// The equipment words the live Spine holds (2026-12-05, approved entries), each of which needs a Farsi word on a pill and in the About sheet.
const EQUIP = ('floor, bench, cable, dumbbells, dumbbell, band, wall, barbell, cones, medicine ball, foam roller, pull-up bar, landmine, box, partner, ball, mini band, light dumbbells, rack, box or bench, incline bench, mat, step, rope, leg press, leg curl machine, suspension trainer, ankle strap, kettlebell, treadmill, dumbbell or kettlebell, trap bar, floor or treadmill, handle, seated calf machine, floor or wall, line, dip bars, bench or box, smith machine, row machine, space, none, wall or rail, dip belt, back extension bench, low box, low step, bike, bench or floor, floor or bench, leg extension machine, phone app or partner, sled, shoulder press machine, bench or chair, straight bar, towel, flat space, incline press machine, light plates, cable or band, elliptical, adduction machine, handles, pull-up bar with parallel handles, racket, jump rope, arm bike or ski erg, assault bike, tennis balls, box or step, pec deck machine, plate, abduction machine, dowel, ez bar, bar or sturdy table, bar or rack, assisted pull-up machine, seat, floor or rail, two lines, standing calf machine, post or rack, sliders, line or cones, reverse fly machine, doorway, optional weight, strap or handles, barbell or bodyweight, bar pad, chest press machine, two kettlebells, heavy long loop band, step or box, partner or fixed anchor, rower, dumbbells or kettlebells, wedge or plate, hack squat, low hurdles, lat bar, cable machine, stability ball, chair or bench, glute kickback machine, strap or band, ab wheel, cones or lines, two cables, low hurdle, coloured cones, tennis ball, hip thrust machine').split(', ');

let _suite = null;
async function suite() {
  if (_suite) return _suite;
  _suite = (async () => {
    const H = require('./lib');
    const R = {};
    const note = (k, ok, d) => { (R[k] = R[k] || []).push({ ok: !!ok, d: String(d) }); };
    const browser = await H.launch();
    const FARSI = "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa'); localStorage.setItem('spinecache_fa', " + JSON.stringify(JSON.stringify(FA7)) + ');';
    const open = extra => H.openProgram(browser, Object.assign({ w: 390, h: 844, hist: [], spine: SPINE7, stub: { library: H.library() } }, extra));
    const pane = async p => { await p.evaluate(() => { goTo('workouts'); return setLibPane('exercises'); }); await wait(500); };
    const ids = p => p.evaluate(() => Array.from(document.querySelectorAll('#xl-list .xl-row')).map(r => r.dataset.id).sort());
    const type = async (p, v) => { await p.evaluate(v => { const q = document.getElementById('lib-q'); q.value = v; q.dispatchEvent(new Event('input')); }, v); await wait(250); };
    const chip = (p, k) => p.evaluate(k => { const b = document.querySelector('#xl-chips .xl-chip[data-k="' + k + '"]'); b.click(); }, k);
    const J = x => JSON.stringify(x);
    try {
      // ── Library → Exercises, Farsi phone ──
      {
        const { ctx, p } = await open({ init: FARSI });
        await pane(p);
        const all = SPINE7.map(e => e.id).sort();
        note('library-search-fa', J(await ids(p)) === J(all), 'every entry is listed: ' + J(await ids(p)));
        const chipsTxt = await p.evaluate(() => Array.from(document.querySelectorAll('#xl-chips .xl-chip')).slice(0, 4).map(b => b.textContent.replace(/\s+/g, ' ').trim()));
        note('library-search-fa', /^[؀-ۿ\s]+$/.test(chipsTxt.join(' ')) && chipsTxt.length === 4, 'the first four chips read in Farsi (All, In your plan, No equipment, Body part): ' + J(chipsTxt));
        // search: letter variants find the one entry
        for (const [label, q] of [['ZWNJ, Persian kaf and yeh', 'کتل‌بل سوئینگ'], ['Arabic kaf, no ZWNJ', 'كتلبل'], ['Arabic yeh', 'سوئينگ']]) {
          await type(p, q);
          note('library-search-fa', J(await ids(p)) === '["kb-swing"]', label + ' finds the kettlebell swing: ' + J(await ids(p)));
        }
        await type(p, 'زانو');   // زانو
        note('library-search-fa', J(await ids(p)) === J(['bb-squat', 'bw-squat', 'wall-sit']), 'a Farsi body part (knee) finds the three entries that load it: ' + J(await ids(p)));
        await type(p, 'دمبل');   // دمبل
        note('library-search-fa', J(await ids(p)) === '["db-curl"]', 'a Farsi equipment word (dumbbell) finds the curl: ' + J(await ids(p)));
        await type(p, 'باشگاه کابل');   // باشگاه کابل : every word must match (Gym, cable)
        note('library-search-fa', J(await ids(p)) === '["cable-row"]', 'every word must match (Farsi Gym + Farsi cable): ' + J(await ids(p)));
        await type(p, 'zzzz');
        const empty = await p.evaluate(() => (document.querySelector('#xl-list .xl-empty') || {}).textContent);
        note('library-search-fa', /نشد/.test(empty || '') || /zzzz/.test(empty || ''), 'the empty-result line still shows: ' + empty);
        await type(p, '');
        // No equipment
        await chip(p, 'noeq');
        note('library-search-fa', J(await ids(p)) === J(['bb-squat', 'bw-squat', 'wall-sit']), 'No equipment: floor, wall, and the barbell squat that only has a swap: ' + J(await ids(p)));
        const on1 = await p.evaluate(() => document.querySelector('#xl-chips .xl-chip[data-k="noeq"]').getAttribute('aria-pressed'));
        note('library-search-fa', on1 === 'true', 'the chip is pressed');
        // Body part sheet, with No equipment still on
        await chip(p, 'body'); await wait(400);
        const sh = await p.evaluate(() => ({ vis: document.getElementById('hist-overlay').classList.contains('visible'), rows: Array.from(document.querySelectorAll('#hist-overlay .xl-bp')).map(b => b.dataset.r) }));
        note('library-search-fa', sh.vis && J(sh.rows) === J(['ankle-foot', 'knee', 'hip-groin', 'hamstring', 'low-back', 'trunk', 'shoulder', 'elbow-forearm-wrist']), 'the sheet lists the body parts the library has, in SPINE_REGION order: ' + J(sh.rows));
        await p.evaluate(() => document.querySelector('#hist-overlay .xl-bp[data-r="knee"]').click()); await wait(400);
        const closed = await p.evaluate(() => !document.getElementById('hist-overlay').classList.contains('visible'));
        note('library-search-fa', closed && J(await ids(p)) === J(['bb-squat', 'bw-squat', 'wall-sit']), 'picking knee closes the sheet and filters by loads: ' + J(await ids(p)));
        const bc = await p.evaluate(() => { const b = document.querySelector('#xl-chips .xl-chip[data-k="body"]'); return { t: b.textContent.trim(), x: !!b.querySelector('svg'), on: b.classList.contains('on') }; });
        note('library-search-fa', bc.t === 'زانو' && bc.x && bc.on, 'the chip reads the body part in Farsi, with a ✕: ' + J(bc));
        await chip(p, 'noeq'); await chip(p, 'body');   // noeq off, region cleared by the ✕
        note('library-search-fa', J(await ids(p)) === J(all), 'the ✕ clears the body part (and No equipment toggled off) and every entry is back: ' + J(await ids(p)));
        await chip(p, 'body'); await wait(300); await p.evaluate(() => document.querySelector('#hist-overlay .xl-bp[data-r="ankle-foot"]').click()); await wait(300);
        note('library-search-fa', J(await ids(p)) === '["cone-shuffle"]', 'one body part at a time: ankle & foot alone: ' + J(await ids(p)));
        await chip(p, 'all');
        // pills
        const pills = await p.evaluate(() => {
          const row = id => document.querySelector('#xl-list .xl-row[data-id="' + id + '"]');
          const t = id => Array.from(row(id).querySelectorAll('.xl-pill')).map(x => x.textContent.trim());
          return { cone: t('cone-shuffle'), cable: t('cable-row'), curl: t('db-curl'), bw: t('bw-squat'), all: Array.from(document.querySelectorAll('#xl-list .xl-pill')).map(x => x.textContent).join(' ') };
        });
        note('library-search-fa', pills.cone[1] === 'زمین' && pills.cone.length === 2, 'a cone drill (2026-12-08: the movement, then where, no body parts): the movement pill then the Court pill: ' + J(pills.cone));
        note('library-search-fa', pills.cable.length === 2 && pills.cable[1] === 'باشگاه', 'a cable row: its movement then Gym, no body parts: ' + J(pills.cable));
        note('library-search-fa', pills.curl[1] === 'خانه' && pills.curl[2] === 'باشگاه' && pills.curl.length === 3, 'a curl with "bench or floor": its movement, then Home and Gym: ' + J(pills.curl));
        note('library-search-fa', !/[A-Za-z]/.test(pills.all), 'no English letter left on a Farsi phone\'s pills: ' + pills.all.slice(0, 120));
        note('library-search-fa', p.errs.length === 0, 'no page errors: ' + J(p.errs.slice(0, 3)));
        await ctx.close();
      }
      // ── Library → Exercises, English phone ──
      {
        const { ctx, p } = await open();
        await pane(p);
        const rows = await p.evaluate(() => {
          const row = id => document.querySelector('#xl-list .xl-row[data-id="' + id + '"]');
          const t = id => Array.from(row(id).querySelectorAll('.xl-pill')).map(x => x.textContent.trim());
          return { cone: t('cone-shuffle'), bw: t('bw-squat'), wall: t('wall-sit'), bb: t('bb-squat'), chips: Array.from(document.querySelectorAll('#xl-chips .xl-chip')).slice(0, 4).map(b => b.textContent.trim()), fold: xlFold('۱۲٣ كةي أ a‌bَ B'),
            places: { cone: xlPlaces(SPINE.find(e => e.id === 'cone-shuffle')), cable: xlPlaces(SPINE.find(e => e.id === 'cable-row')), curl: xlPlaces(SPINE.find(e => e.id === 'db-curl')), bw: xlPlaces(SPINE.find(e => e.id === 'bw-squat')) } };
        });
        note('library-search-fa', rows.cone.length === 2 && rows.cone[1] === 'Court' && rows.bw.length === 2 && rows.bw[1] === 'Home' && rows.bb.length === 2 && rows.bb[1] === 'Gym' && ![].concat(rows.cone, rows.bw, rows.bb).some(x => /Ankle|Knee|Hip|Low back/.test(x)), 'English pills (2026-12-08): the movement, then where it is done, and no body part: ' + J([rows.cone, rows.bw, rows.bb]));
        note('library-search-fa', J(rows.chips) === '["All","In your plan","No equipment","Body part"]', 'English chips: ' + J(rows.chips));
        note('library-search-fa', rows.fold === '123 کهی ا ab b', 'the fold: digits, kaf, heh, yeh, alef, ZWNJ and marks: ' + J(rows.fold));
        await type(p, 'زانو');
        await p.waitForFunction(() => document.querySelectorAll('#xl-list .xl-row').length < 8, null, { timeout: 6000 }).catch(() => null);
        note('library-search-fa', J(await ids(p)) === J(['bb-squat', 'bw-squat', 'wall-sit']), 'an English phone finds a Farsi body part too (the word list loads when Farsi letters are typed): ' + J(await ids(p)));
        await type(p, 'دمبل');
        note('library-search-fa', J(await ids(p)) === '["db-curl"]', 'and a Farsi equipment word: ' + J(await ids(p)));
        await type(p, 'knee');
        note('library-search-fa', J(await ids(p)) === J(['bb-squat', 'bw-squat', 'wall-sit']), 'English "knee" finds the body part as well: ' + J(await ids(p)));
        const dict = await p.evaluate(() => typeof window.AAI18N.addFa === 'function' && Object.keys(AAI18N.exact).length === 0);
        note('library-search-fa', dict, 'the English app\'s own word table stays empty (the lazy list is kept apart)');
        await ctx.close();
      }
      // ── The About sheet's course rows ──
      {
        // The exercise page has three tabs now (How, Why, History): the course's two rows sit on Why, the equipment line and the steps on How.
        const about = (p, id) => p.evaluate(async id => {
          openExerciseSheet(id, null, true, 'why'); await new Promise(r => setTimeout(r, 300));
          const m = document.querySelector('#hist-overlay .readiness-modal'), q = s => m.querySelector(s);
          const out = { swaps: Array.from(m.querySelectorAll('.ax-swap')).map(b => b.textContent.replace(/\s+/g, ' ').replace('›', '').trim()), swapIds: Array.from(m.querySelectorAll('.ax-swap')).map(b => b.dataset.id),
            lbl: (q('.ax-noeq .ax-lbl') || {}).textContent, teen: q('.ax-teen') ? q('.ax-teen').textContent.replace(/\s+/g, ' ').trim() : null, name: (q('.ex-name') || {}).textContent };
          const how = q('.ex-seg [data-tab="how"]'); if (how) { how.click(); await new Promise(r => setTimeout(r, 200)); }
          out.kit = (q('.ex-kit') || {}).textContent || '';
          return out;
        }, id);
        // English, under 16
        {
          const { ctx, p } = await open({ prog: prog(H, 'u16') });
          const a = await about(p, 'bb-squat');
          note('about-course-fields', J(a.swaps) === J([ID('bw-squat')]) && J(a.swapIds) === '["bw-squat"]', 'one swap row, the Spine name; the id the Spine lacks is skipped: ' + J(a.swaps));
          note('about-course-fields', a.lbl === 'No equipment? Do this instead', 'the row\'s label: ' + a.lbl);
          note('about-course-fields', a.teen === 'Under 16Capped: RPE 7 at most, 6 reps at least.', 'the Under 16 row shows on an under-16 account: ' + a.teen);
          note('about-course-fields', /You need: barbell, rack/.test(a.kit), 'English equipment: ' + a.kit);
          await p.evaluate(() => { document.querySelector('#hist-overlay .ex-seg [data-tab="why"]').click(); document.querySelector('#hist-overlay .ax-swap').click(); }); await wait(300);
          const n2 = await p.evaluate(() => ({ name: document.querySelector('#hist-overlay .ex-name').textContent, steps: document.querySelectorAll('#hist-overlay .ax-steps li').length }));
          note('about-course-fields', n2.name === 'Bodyweight Squat' && n2.steps === 3, 'tapping the swap opens that exercise\'s About sheet, whole: ' + J(n2));
          const b = await about(p, 'bw-squat');
          note('about-course-fields', J(b.swaps) === '[]' && b.teen === null && b.lbl === undefined, 'an entry with neither line shows neither row: ' + J(b));
          // parentNeeded() goes false once a parent has signed: the Under 16 row is about the age, so it stays
          await p.evaluate(() => safetySave({ answer: 'none', at: new Date().toISOString(), parent: { name: 'Sam Rivera', at: new Date().toISOString() } }));
          const pn = await p.evaluate(() => [parentNeeded(), isUnder16()]);
          const c = await about(p, 'bb-squat');
          note('about-course-fields', J(pn) === '[false,true]' && c.teen !== null, 'a parent has signed (parentNeeded() false, isUnder16() true): the row still shows ' + J(pn));
          note('about-course-fields', p.errs.length === 0, 'no page errors: ' + J(p.errs.slice(0, 3)));
          await ctx.close();
        }
        // English, adult: the swap, never the Under 16 row
        {
          const { ctx, p } = await open({ prog: prog(H, 'adult') });
          const a = await about(p, 'bb-squat');
          note('about-course-fields', a.swaps.length === 1 && a.teen === null, 'an adult account: the swap yes, the Under 16 row no: ' + J([a.swaps, a.teen]));
          await ctx.close();
        }
        // stage141's tag (Amir's direction A, 2026-12-07): the chip, the filter, the Limited pill, and the sheet row for everyone
        {
          const TAGS = { 'bw-squat': ['allowed'], 'bb-squat': ['limited', 'RPE 7 at most, at least 6 reps.'], 'kb-swing': ['no', 'Use a Glute Bridge instead.'] };
          const sp = SPINE7.map(e => TAGS[e.id] ? Object.assign({}, e, { u16: TAGS[e.id][0], teen: TAGS[e.id][1] || null }) : e);
          const { ctx, p } = await open({ spine: sp });
          await pane(p);
          const c0 = await p.evaluate(() => Array.from(document.querySelectorAll('#xl-chips .xl-chip')).slice(0, 5).map(b => b.textContent.trim()));
          await chip(p, 'u16'); await wait(250);
          const on = await p.evaluate(() => ({ ids: Array.from(document.querySelectorAll('#xl-list .xl-row')).map(r => r.dataset.id).sort(),
            pills: Array.from(document.querySelectorAll('#xl-list .xl-pill.lim')).map(x => x.closest('.xl-row').dataset.id + ':' + x.textContent),
            pressed: document.querySelector('#xl-chips .xl-chip[data-k="u16"]').getAttribute('aria-pressed') }));
          note('u16-tag', J(c0) === '["All","In your plan","No equipment","Under 16","Body part"]', 'the Under 16 chip sits beside No equipment once an entry is tagged: ' + J(c0));
          note('u16-tag', J(on.ids) === '["bb-squat","bw-squat"]' && J(on.pills) === '["bb-squat:U16 · Limited"]' && on.pressed === 'true', 'on: Allowed and Limited only (No leaves), the Limited row alone gets the pill: ' + J(on));
          await chip(p, 'all'); await wait(250);
          const off = await p.evaluate(() => ({ n: document.querySelectorAll('#xl-list .xl-row').length, pills: document.querySelectorAll('#xl-list .xl-pill.lim').length }));
          note('u16-tag', off.n === 8 && off.pills === 0, 'All turns it off: every entry back, no pill: ' + J(off));
          const a = await about(p, 'bb-squat'), b = await about(p, 'bw-squat'), n = await about(p, 'kb-swing'), u = await about(p, 'cable-row');
          note('u16-tag', a.teen === 'Under 16 · LimitedRPE 7 at most, at least 6 reps.' && b.teen === 'Under 16 · Allowed' && n.teen === 'Under 16 · NoUse a Glute Bridge instead.' && u.teen === null,
            'the sheet shows the tag to an adult 1:1 athlete, its condition under Limited and No, nothing on an untagged entry: ' + J([a.teen, b.teen, n.teen, u.teen]));
          note('u16-tag', p.errs.length === 0, 'no page errors: ' + J(p.errs.slice(0, 3)));
          await ctx.close();
          const f = await open({ spine: sp, init: "localStorage.setItem('aa_lang_beta', '1'); localStorage.setItem('aa_lang', 'fa');" });
          await pane(f.p);
          await chip(f.p, 'u16'); await wait(300);
          const fa = await f.p.evaluate(() => ({ chip: document.querySelector('#xl-chips .xl-chip[data-k="u16"]').textContent.trim(), pill: (document.querySelector('#xl-list .xl-pill.lim') || {}).textContent }));
          const fs2 = await about(f.p, 'bb-squat');
          note('u16-tag', fa.chip === 'زیر ۱۶ سال' && /^زیر ۱۶\s*[·،]\s*\u200f?\s*محدود$/.test(fa.pill || '') && /^زیر ۱۶ سال\s*[·،]\s*\u200f?\s*محدود/.test(fs2.teen || ''), 'in Farsi: ' + J([fa, fs2.teen]));
          await f.ctx.close();
        }
        // a programme with no course at all (a 1:1 athlete): the swap still shows, the Under 16 row never
        {
          const { ctx, p } = await open();
          const a = await about(p, 'bb-squat');
          note('about-course-fields', a.swaps.length === 1 && a.teen === null, 'a 1:1 athlete: the swap yes, the Under 16 row no: ' + J([a.swaps, a.teen]));
          await ctx.close();
        }
        // Farsi, under 16
        {
          const { ctx, p } = await open({ prog: prog(H, 'u16', 'fa'), init: FARSI });
          const a = await about(p, 'bb-squat');
          note('about-course-fields', a.teen === 'زیر ۱۶ سالحداکثر فشار ۷ از ۱۰ و دست‌کم ۶ تکرار.', 'the Under 16 row on a Farsi phone is the Spine\'s Farsi line: ' + a.teen);
          note('about-course-fields', /^[^A-Za-z]*$/.test(a.kit) && /هالتر/.test(a.kit) && /،/.test(a.kit), 'the equipment is in Farsi, with the Persian comma: ' + a.kit);
          note('about-course-fields', a.lbl && /[؀-ۿ]/.test(a.lbl) && J(a.swaps) === J([ID('bw-squat')]), 'the swap row\'s label is Farsi and the swap\'s name stays English: ' + J([a.lbl, a.swaps]));
          await ctx.close();
        }
      }
      // ── The VPN line ──
      {
        const vpn = (p, id) => p.evaluate(async id => {
          openExerciseSheet(id, null, true); await new Promise(r => setTimeout(r, 300));
          const v = document.querySelector('#hist-overlay .ex-vunit'), n = v && v.querySelector('.ex-vpn'), y = v && v.querySelector('.ex-yt');
          return { unit: !!v, line: n ? n.textContent.trim() : null, before: !!(n && y && n.nextElementSibling === y), after: !!(n && v.querySelector('.ex-video') && v.querySelector('.ex-video').nextElementSibling === n), n: v ? v.querySelectorAll('.ex-vpn').length : 0 };
        }, id);
        { const { ctx, p } = await open({ init: FARSI }); const a = await vpn(p, 'bb-squat');
          note('video-vpn-note', a.unit && a.n === 1 && a.before && a.after && /[؀-ۿ]/.test(a.line) && /VPN|فیلترشکن/.test(a.line), 'a Farsi phone: one line between the player and the Open in YouTube bar: ' + J(a));
          const none = await vpn(p, 'bw-squat'); note('video-vpn-note', !none.unit && none.n === 0, 'an entry with no video draws no player and no line');
          await ctx.close(); }
        { const { ctx, p } = await open(); const a = await vpn(p, 'bb-squat');
          note('video-vpn-note', a.unit && a.n === 0 && !a.line, 'an English phone: the player has no VPN line: ' + J(a));
          await ctx.close(); }
      }
      // ── Farsi words for every pill ──
      {
        let D = null;
        const g = { AAI18N: { addFa: e => { D = e; } } };
        new Function('AAI18N', fs.readFileSync(path.join(ROOT, 'assets', 'js', 'i18n-fa.js'), 'utf8'))(g.AAI18N);
        const src = fs.readFileSync(path.join(ROOT, 'program.html'), 'utf8');
        const reg = (src.match(/const SPINE_REGION = \{([\s\S]*?)\};/) || [])[1] || '';
        const regions = Array.from(reg.matchAll(/:\s*'([^']+)'/g)).map(m => m[1]);
        const pat = (src.match(/const SPINE_PATTERN = \{([\s\S]*?)\};/) || [])[1] || '';
        const patterns = Array.from(pat.matchAll(/:\s*'([^']+)'/g)).map(m => m[1]);
        const miss = (list) => list.filter(w => !D || !D[w] || !/[؀-ۿ]/.test(D[w]));
        note('fa-pill-words', regions.length === 10 && miss(regions).length === 0, regions.length + ' body-part words, missing: ' + J(miss(regions)));
        note('fa-pill-words', miss(['Home', 'Court', 'Gym']).length === 0, 'the three place words, missing: ' + J(miss(['Home', 'Court', 'Gym'])));
        note('fa-pill-words', EQUIP.length >= 100 && miss(EQUIP).length === 0, EQUIP.length + ' equipment words, missing: ' + J(miss(EQUIP)));
        note('fa-pill-words', patterns.length === 18 && miss(patterns).length === 0, patterns.length + ' pattern words, missing: ' + J(miss(patterns)));
        note('fa-pill-words', miss(['No equipment', 'Body part', 'No equipment? Do this instead', 'Clear body part', "If the video won't play, you may need a VPN in Iran."]).length === 0, 'the step-7 sentences and chips have their Farsi');
      }
    } finally { await browser.close(); }
    return R;
  })();
  return _suite;
}

function check(name) {
  return async () => {
    const R = await suite();
    const rows = R[name] || [];
    const bad = rows.filter(r => !r.ok);
    if (!rows.length) return { pass: false, detail: 'nothing was checked' };
    return { pass: bad.length === 0, detail: bad.length ? `${bad.length} of ${rows.length} failed: ` + bad.map(r => r.d).join(' | ') : `ok, ${rows.length} facts` };
  };
}
const J = x => JSON.stringify(x);

const NAMES = ['library-search-fa', 'about-course-fields', 'video-vpn-note', 'fa-pill-words', 'u16-tag'];
const CHECKS7 = {};
NAMES.forEach(n => { CHECKS7[n] = check(n); });
module.exports = { CHECKS7 };

if (require.main === module) {
  (async () => {
    for (const n of NAMES) { const r = await CHECKS7[n](); console.log((r.pass ? 'PASS ' : 'FAIL ') + n + '  [' + r.detail.slice(0, 2500) + ']'); if (!r.pass) process.exitCode = 1; }
  })().catch(e => { console.error(e); process.exit(1); });
}
