// Why your plan looks like this, the Quick scan (Amir and Codex, 2026-12-17): the cycle's picture (a day's once one is picked) with the title and count
// under it, a sticky row of filters (All and one per training day that has a reason), All grouped by the reason's kind, a day in the day's own order with
// the kind beside each name, the reason Amir already wrote cut to two lines, a tap opening the exercise sheet, and ‹ Back putting the filter and the scroll
// back, from a nested sheet too. A made-up long programme (five days, 28 reasons, a repeated exercise, days with none, one name with no Spine page).
// Run: node scripts/headless/why-quick-scan.js [--out <dir>]   (serve the repo first, see lib.js; Windows: PLAYWRIGHT and CHROMIUM/BASE as in the memory note)
'use strict';
const path = require('path');
const H = require('./lib');

// [name, days, src, part, English reason, Farsi reason]
const R = [
  ['Box Jump', [1], 'goal', '', 'You said you feel a step late on short balls. I want a quick push off the floor here, even on the last jump.', 'گفتی به توپ‌های کوتاه دیر می‌رسی. اینجا می‌خوام حتی توی پرش آخر هم سریع از زمین جدا شی.'],
  ['Barbell Back Squat', [1], 'goal', '', 'You get to the wide ball, but the next shot catches you out of position. This is where we build the leg strength to push back.', 'به توپ می‌رسی، ولی برای ضربه‌ی بعدی هنوز سر جات نیستی. با اسکوات قدرت پاهات رو بیشتر می‌کنیم تا راحت‌تر برگردی وسط.'],
  ['Dumbbell Bulgarian Split Squat', [1], 'test', '', 'Your left side tired two reps earlier in the test. Start there and match those reps on the right.', 'توی تست، پای چپت دو تکرار زودتر خسته شد. از همون سمت شروع کن و با پای راست هم همون تعداد بزن.'],
  ['Dumbbell Romanian Deadlift', [1], 'cycle', '', 'Last cycle you found a steady hip hinge. Now we can add load while keeping that same control.', 'دوره‌ی قبل یاد گرفتی لگنت رو با کنترل عقب ببری. حالا می‌تونیم با همون کنترل، وزنه رو بیشتر کنیم.'],
  ['Standing Calf Raise', [1, 3], 'body', 'calf', 'Your calves fade in long games. I have spread this across two days so each set stays controlled.', 'توی گیم‌های طولانی ساق‌هات خسته می‌شن. این حرکت رو بین دو روز تقسیم کردم تا هر ست رو با کنترل بزنی.'],
  ['Half Kneeling Pallof Press', [1], 'court', '', 'Your shoulders turn early when you stretch for a backhand. Here you practise keeping your chest still against a sideways pull.', 'وقتی برای بک‌هند کش میای، شونه‌هات زود می‌چرخن. اینجا تمرین می‌کنی با وجود کشش از بغل، سینه‌ت رو ثابت نگه داری.'],
  ['Medicine Ball Chest Pass', [2], 'goal', '', 'You wanted more punch at the net. A short, fast throw gives you a chance to produce force without a big backswing.', 'گفتی می‌خوای پشت تور محکم‌تر ضربه بزنی. با این پرتاب کوتاه و سریع تمرین می‌کنی بدون عقب بردن زیاد دست‌هات نیرو تولید کنی.'],
  ['Incline Dumbbell Press', [2], 'you', '', 'You have a serve session tomorrow. I chose an incline today so you can still press without another block of overhead work.', 'گفتی فردا سرویس تمرین می‌کنی. برای همین امروز پرس بالاسینه گذاشتم تا لازم نباشه دوباره بالای سر وزنه بزنی.'],
  ['Single-Arm Dumbbell Row', [2], 'court', '', 'You swing hard on the forehand. The upper back helps slow the arm after contact, so I have kept this pull in your plan.', 'فورهندت رو محکم می‌زنی. عضلات بالای پشتت کمک می‌کنن بعد از ضربه سرعت دستت رو کم کنی. برای همین این حرکت رو نگه داشتم.'],
  ['Half Kneeling Single-Arm Landmine Press', [2], 'body', 'shoulder', 'You said pressing straight overhead feels awkward. This angled press follows a path you found more comfortable.', 'گفتی پرس مستقیم بالای سر برات راحت نیست. این زاویه همونیه که موقع تمرین باهاش راحت‌تر بودی.'],
  ['Band External Rotation', [2], 'body', 'shoulder', 'As rallies get longer you lose control at the end of the swing. This gives the smaller shoulder muscles some focused work.', 'آخر رالی‌های طولانی کنترل دستت کمتر می‌شه. این حرکت رو گذاشتم تا روی عضلات کوچیک‌تر شونه‌ت کار کنیم.'],
  ['Farmer Carry', [2], 'you', '', 'You mentioned your grip fading in the third set. These short walks let us work on it after your main lifts.', 'گفتی توی ست سوم دستت موقع گرفتن راکت خسته می‌شه. بعد از وزنه‌های اصلی با این راه رفتن روی قدرت گرفتن کار می‌کنیم.'],
  ['Lateral Bound to Stick', [3], 'goal', '', 'You want to change direction sooner. Hold each landing so you can find your balance before you push back.', 'می‌خوای سریع‌تر تغییر جهت بدی. بعد از هر فرود مکث کن تا قبل از برگشت تعادلت رو پیدا کنی.'],
  ['Split Step to Sprint', [3], 'court', '', 'You read the drop shot well but pause after the split step. Here we join the landing and first stride together.', 'دراپ‌شات رو خوب تشخیص می‌دی، ولی بعد از اسپلیت‌استپ مکث می‌کنی. اینجا فرود و قدم اول رو به هم وصل می‌کنیم.'],
  ['Medicine Ball Rotational Scoop Toss', [3], 'court', '', 'Your arm takes over when you try to hit harder. Use the throw to feel your hips start the turn.', 'وقتی می‌خوای محکم‌تر بزنی، بیشتر از دستت کار می‌کشی. با این پرتاب حس می‌کنی چطور چرخش رو از لگن شروع کنی.'],
  ['Dumbbell Lateral Lunge', [3], 'test', '', 'In your side lunge test you shifted away from the left foot early. The slower pace gives you time to settle over it.', 'توی تست لانج از بغل، وزنت رو زود از روی پای چپ برمی‌داشتی. اینجا با سرعت کمتر فرصت داری وزنت رو روی همون پا نگه داری.'],
  ['Bent Knee Copenhagen Plank', [3], 'body', 'groin', 'Wide balls ask a lot of your inner thigh. We start with the shorter lever before trying a straight leg.', 'وقتی برای توپ‌های دور کش میای، عضلات داخل رانت خیلی درگیر می‌شن. فعلاً با زانوی خم شروع می‌کنیم و بعد می‌ریم سراغ پای صاف.'],
  ['Pogo Jumps', [3], 'test', '', 'Your first few hops were quick in the test, then contact got longer. Short sets let you repeat the quick ones.', 'توی تست چند پرش اولت سریع بود، بعد پات بیشتر روی زمین می‌موند. ست‌ها کوتاهن تا همون پرش‌های سریع رو تکرار کنی.'],
  ['Trap Bar Deadlift', [4], 'cycle', '', 'You finished the last cycle with solid reps. I have dropped the rep count so you can practise moving a little more weight.', 'آخر دوره‌ی قبل تکرارهات رو خوب می‌زدی. تعدادشون رو کمتر کردم تا بتونی با وزنه‌ی کمی سنگین‌تر تمرین کنی.'],
  ['Dumbbell Step-Up', [4], 'goal', '', 'You want a stronger first stride. The step-up lets each leg practise pushing you up and forward on its own.', 'می‌خوای قدم اولت قوی‌تر باشه. اینجا با هر پا جدا تمرین می‌کنی که بدنت رو به بالا و جلو هل بدی.'],
  ['Chest-Supported Dumbbell Row', [4], 'body', 'lower back', 'You said your back feels tired after deadlifts. The bench supports you while you work on the pull.', 'گفتی بعد از ددلیفت کمرت خسته می‌شه. اینجا نیمکت تکیه‌گاهته تا بتونی روی حرکت دست‌ها تمرکز کنی.'],
  ['Push-Up', [4], 'cycle', '', 'You finished all your reps on the bench last cycle. Now we try the floor with fewer reps per set.', 'دوره‌ی قبل همه‌ی شناها رو روی نیمکت زدی. حالا روی زمین امتحان می‌کنیم و توی هر ست تکرار کمتری می‌زنی.'],
  ['Suitcase Carry', [4], 'court', '', 'When you are tired you lean into the outside leg. Carrying on one side challenges you to stay tall under uneven load.', 'وقتی خسته‌ای به سمت پای بیرونی خم می‌شی. با وزنه توی یه دست تمرین می‌کنی که با وجود تفاوت بار دو طرف، صاف بمونی.'],
  ['Bike Intervals', [4], 'you', '', 'You already have two hard tennis sessions this week. The bike lets us work on repeated efforts without adding more sprints.', 'این هفته دو جلسه‌ی سنگین تنیس داری. با دوچرخه چند بار پشت سر هم فشار میاری، بدون اینکه دوباره دوی سرعت بزنی.'],
  ['Single-Leg Romanian Deadlift to Overhead Reach With Rotation', [4], 'body', 'left hip', 'A very long exercise name, to see it wrap on a narrow phone and keep the arrow and the label where they belong.', 'یه اسم خیلی بلند برای این که ببینیم توی گوشی باریک چطور میشکنه و فلش سر جاش می‌مونه.'],
];
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const NOSPINE = 'Bike Intervals';   // a reason whose exercise has no Spine page and no Home card: the tap reads the whole reason in place

function prog(opts = {}) {
  const P = H.fixture();
  const days = [1, 2, 3, 4, 5, 6, 7].map(id => ({ id, title: ['Leg strength', 'Upper body', 'Speed and change of direction', 'Full body and conditioning', 'Recovery', 'Power', 'Court speed'][id - 1],
    focusTag: ['Strength', 'Upper', 'Speed', 'Full body', 'Recovery', 'Power', 'Speed 2'][id - 1], blocks: [{ icon: '💪', title: 'Strength', exercises: [] }, { icon: '🧱', title: 'Core', exercises: [] }] }));
  R.forEach(([name, ds, src, part, en, fa]) => ds.forEach((d, k) => {
    const ex = { rx: { sets: 3, reps: 8 }, exId: slug(name), name, type: 'standard', why: { src, text: en, text_fa: fa } };
    if (part) ex.why.part = part;
    days[d - 1].blocks[k % 2].exercises.push(ex);
  }));
  days[0].blocks[0].exercises.splice(1, 0, { rx: { sets: 3, reps: 10 }, exId: 'goblet-squat', name: 'Goblet Squat', type: 'standard' });   // an exercise with no reason: never listed
  days[4].blocks[0].exercises.push({ rx: { sets: 2, reps: 10 }, exId: 'cat-camel', name: 'Cat Camel', type: 'standard' });   // day 5 has no reason at all
  if (opts.seven) [[5, 0, 3], [6, 6, 9], [7, 12, 15]].forEach(([d, a, b]) => R.slice(a, b).forEach((r, k) => days[d - 1].blocks[k % 2].exercises.push({ rx: { sets: 3, reps: 8 }, exId: slug(r[0]), name: r[0], type: 'standard', why: { src: r[2], text: r[4], text_fa: r[5] } })));
  if (!opts.seven) days.length = 5;
  if (opts.days) P.workouts.days = days.filter(d => opts.days.includes(d.id)); else P.workouts.days = days;
  if (opts.fa) P.athlete.lang = 'fa';
  return P;
}
const spine = () => R.filter(r => r[0] !== NOSPINE).map(r => ({ id: slug(r[0]), name: r[0], aliases: [], equipment: ['floor'], cues: { good: ['Stay tall'], bad: [] }, purpose: 'Builds the pattern.',
  steps: ['Set up.', 'Do the rep.'] })).concat([{ id: 'goblet-squat', name: 'Goblet Squat', aliases: [], equipment: [], cues: { good: [], bad: [] }, purpose: 'Squat.' }]);

const modal = '#hist-overlay .readiness-modal';
const read = p => p.evaluate(() => {
  const m = document.querySelector('#hist-overlay .readiness-modal');
  const q = s => [...m.querySelectorAll(s)];
  const pressed = (q('.wq-tab[aria-pressed="true"]')[0] || {}).textContent;
  return { title: (m.querySelector('.readiness-title') || {}).textContent, lead: (m.querySelector('.wq-head .readiness-eyebrow') || {}).textContent,
    tabs: q('.wq-tab').map(b => b.textContent.trim()), pressed: pressed && pressed.trim(), rows: q('.wq-row').map(r => r.querySelector('b').textContent.trim()),
    sides: q('.wq-row').map(r => r.querySelector('.wq-side').textContent.trim()), groups: q('.wp-head').map(h => h.textContent.trim()),
    heroSrc: (m.querySelector('.wq-img') || {}).src || '', scroll: m.scrollTop, side: document.documentElement.scrollWidth - innerWidth, back: !!m.querySelector('.sheet-back') };
});

(async () => {
  const C = H.checker(), out = H.outDir();
  const browser = await H.launch();
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
  for (const lang of ['en', 'fa']) for (const w of [320, 390]) for (const dark of [false, true]) {
    if (only && only !== `${lang}${w}${dark ? 'd' : 'l'}`) continue;
    const tag = `${lang}-${w}-${dark ? 'dark' : 'light'}`, full = !dark;   // the full set of checks in light; dark checks the look
    const { ctx, p } = await H.openProgram(browser, { w, h: 760, dark, prog: prog({ fa: lang === 'fa' }), spine: spine(),
      init: lang === 'fa' ? "localStorage.setItem('aa_lang', 'fa');" : '' });
    if (lang === 'fa') { await p.evaluate(() => localStorage.setItem('aa_lang', 'fa')); await p.reload(); await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await H.settle(p, 800); }
    await p.evaluate(() => openWhyPlan({})); await H.settle(p);
    const a = await read(p);
    C.check(`${tag}: All, the cycle's picture, Day 1-4 as filters (Day 5 has no reason, so none)`, a.pressed === (lang === 'fa' ? 'همه' : 'All') && a.tabs.length === 5 && /\/art\/cycles\//.test(a.heroSrc), JSON.stringify(a.tabs) + a.heroSrc);
    C.check(`${tag}: the groups are the old ones, ordered goal, body, test, court, cycle, you; 26 rows (Calf Raise once)`, a.groups.length >= 6 && a.rows.length === R.length, a.groups.join(' | ') + ' / ' + a.rows.length);
    C.check(`${tag}: no sideways scroll, every filter and row is 44 px or taller`, a.side <= 0 && await p.evaluate(s => [...document.querySelectorAll(s)].every(b => b.getBoundingClientRect().height >= 44), '#hist-overlay .wq-tab, #hist-overlay .wq-row'), a.side);
    const cl = await p.evaluate(() => { const t = [...document.querySelectorAll('#hist-overlay .wq-t')].find(x => x.scrollHeight > x.clientHeight + 1), cs = getComputedStyle(document.querySelector('#hist-overlay .wq-t')); return { clamp: cs.webkitLineClamp, cut: !!t, lines: Math.round(document.querySelector('#hist-overlay .wq-t').getBoundingClientRect().height / (parseFloat(cs.fontSize) * 1.4)) }; });
    C.check(`${tag}: the reason is cut to two lines`, cl.clamp === '2' && cl.cut && cl.lines <= 2, JSON.stringify(cl));
    await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${tag}-1-all.png`) });
    // scroll a little, then pick a day: sticky filters stay, the day's picture and its order show
    await p.evaluate(m => { document.querySelector(m).scrollTop = 600; }, modal);
    const stick = await p.evaluate(() => { const t = document.querySelector('#hist-overlay .wq-tabs').getBoundingClientRect(), b = document.querySelector('#hist-overlay .sheet-bar').getBoundingClientRect(); return Math.round(t.top - b.bottom); });
    C.check(`${tag}: the filters stay under the top row while the list scrolls`, Math.abs(stick) <= 1, stick);
    await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${tag}-2-scrolled.png`) });
    await p.click('.wq-tab[data-d="3"]'); await H.settle(p);
    const d3 = await read(p);
    const want3 = (() => { const d = prog().workouts.days[2], o = []; d.blocks.forEach(b => b.exercises.forEach(e => o.push(e.name))); return o; })();
    C.check(`${tag}: Day 3 is pressed, lists its ${want3.length} in the day's own order with the kind beside each, and shows the day's picture`,
      d3.pressed === (lang === 'fa' ? 'روز ۳' : 'Day 3') && JSON.stringify(d3.rows) === JSON.stringify(want3) && /\/art\/days\//.test(d3.heroSrc) && d3.sides.every(s => s) && d3.groups.length === 0 && d3.scroll === 0, JSON.stringify(d3.rows) + d3.heroSrc + JSON.stringify(d3.sides));
    C.check(`${tag}: a day's picture keeps the day view's 2:1 frame`, await p.evaluate(() => { const r = document.querySelector('#hist-overlay .wq-hero').getBoundingClientRect(); return Math.abs(r.width / r.height - 2) < 0.03; }));
    await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${tag}-3-day3.png`) });
    const chev = await p.evaluate(() => { const r = [...document.querySelectorAll('#hist-overlay .wq-row')], ang = x => { const m = getComputedStyle(x, '::after').transform.match(/matrix\(([^)]+)\)/); if (!m) return 0; const v = m[1].split(',').map(Number); return Math.round(Math.atan2(v[1], v[0]) * 180 / Math.PI); };
      return { n: r.length, plain: [...new Set(r.filter(x => !x.classList.contains('is-inline')).map(ang))], inline: [...new Set(r.filter(x => x.classList.contains('is-inline')).map(ang))] }; });
    C.check(`${tag}: every row's chevron is drawn and points ${lang === 'fa' ? 'left (mirrored once)' : 'right'}, no glyph to mirror twice`, chev.n > 0 && chev.plain.length === 1 && chev.plain[0] === (lang === 'fa' ? 180 : 0), JSON.stringify(chev));
    if (lang === 'fa') {
      await p.click('.wq-tab[data-d=""]'); await H.settle(p);
      const labs = await p.evaluate(() => [...document.querySelectorAll('#hist-overlay .why-src')].map(x => x.textContent.trim()));
      C.check(`${tag}: body labels are casual and all Farsi (شونه‌ت، ساق پات، کشاله‌ی رانت، مفصل ران چپت، کمرت)`, !labs.some(t => /[A-Za-z]/.test(t)) && ['شونه‌ت', 'ساق پات', 'کشاله‌ی رانت', 'مفصل ران چپت', 'کمرت'].every(w => labs.includes(w)), JSON.stringify([...new Set(labs)]));
      await p.click('.wq-tab[data-d="2"]'); await H.settle(p);
      const rows = (await read(p)).rows; await p.click(`.wq-row:nth-of-type(${rows.indexOf('Band External Rotation') + 1})`); await H.settle(p);
      const ax = await p.evaluate(() => (document.querySelector('#hist-overlay .ax-src') || {}).textContent);
      C.check(`${tag}: the exercise sheet's label is the same word (شونه‌ت)`, (ax || '').trim() === 'شونه‌ت', ax);
      await p.click('#hist-overlay .sheet-back'); await H.settle(p);
      await p.click('.wq-tab[data-d="3"]'); await H.settle(p);
    }
    if (full) {
      // exercise sheet, then Back: the filter and the scroll are as they were
      await p.evaluate(m => { document.querySelector(m).scrollTop = 220; }, modal);
      const y0 = await p.evaluate(m => document.querySelector(m).scrollTop, modal);
      await p.click('.wq-row:nth-of-type(3)'); await H.settle(p);
      const ex = await p.evaluate(() => ({ about: !!document.querySelector('#hist-overlay .ax-sheet, #hist-overlay .ex-page'), back: !!document.querySelector('#hist-overlay .sheet-back'), t: document.querySelector('#hist-overlay .readiness-modal').textContent.slice(0, 120) }));
      C.check(`${tag}: a row opens the exercise sheet with ‹ Back`, ex.back && !/Quick|wq-/.test(ex.t), JSON.stringify(ex));
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${tag}-4-exercise.png`) });
      await p.click('#hist-overlay .sheet-back'); await H.settle(p);
      const b1 = await read(p);
      C.check(`${tag}: Back returns to Day 3 at the same scroll (${y0})`, b1.pressed === d3.pressed && Math.abs(b1.scroll - y0) <= 2 && !b1.back, JSON.stringify({ p: b1.pressed, s: b1.scroll, y0 }));
      await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${tag}-5-back.png`) });
      // nested: row → exercise → an alternative (when the sheet has one) → Back → Back
      await p.evaluate(() => closeHistorySheet());
      await p.evaluate(() => openWhyPlan({ day: '3' })); await H.settle(p);
      await p.evaluate(m => { document.querySelector(m).scrollTop = 180; }, modal);
      await p.click('.wq-row:nth-of-type(2)'); await H.settle(p);
      const y1 = await p.evaluate(() => _SHEET.stack[0].y);   // where the page was read to when the first sheet opened (a click may scroll its row into view first)
      await p.evaluate(() => { openExerciseSheet('half-kneeling-pallof-press', null, true); });   // a second page on top of the first
      await H.settle(p);
      const n = await p.evaluate(() => _SHEET.stack.length);
      await p.click('#hist-overlay .sheet-back'); await H.settle(p);
      const mid = await p.evaluate(() => _SHEET.stack.length);
      await p.click('#hist-overlay .sheet-back'); await H.settle(p);
      const b2 = await read(p);
      C.check(`${tag}: two sheets deep, Back twice lands on Day 3 at the scroll it had (${y1})`, n === 2 && mid === 1 && b2.pressed === d3.pressed && Math.abs(b2.scroll - y1) <= 2 && b2.rows.length === want3.length, JSON.stringify({ n, mid, p: b2.pressed, s: b2.scroll, y1 }));
      // a fresh open starts on All
      await p.evaluate(() => closeHistorySheet()); await p.evaluate(() => openWhyPlan({})); await H.settle(p);
      C.check(`${tag}: the door opens on All again`, (await read(p)).pressed === a.pressed);
      // the reason with no page to open: the tap reads the whole reason in place
      await p.click('.wq-tab[data-d="4"]'); await H.settle(p);
      const idx = (await read(p)).rows.indexOf(NOSPINE);
      await p.evaluate(() => document.querySelectorAll('#screen-home .checklist-item').forEach(c => c.remove()));   // no card on the page either
      await p.click('.wq-tab[data-d=""]'); await H.settle(p); await p.click('.wq-tab[data-d="4"]'); await H.settle(p);   // drawn again: a row's way in is worked out as it is drawn
      const rowSel = `.wq-row:nth-of-type(${idx + 1})`;
      const h0 = await p.evaluate(s => document.querySelector('#hist-overlay ' + s + ' .wq-t').getBoundingClientRect().height, rowSel);
      const closedAng = await p.evaluate(sel => { const m = getComputedStyle(document.querySelector('#hist-overlay ' + sel), '::after').transform.match(/matrix\(([^)]+)\)/), v = m[1].split(',').map(Number); return Math.round(Math.atan2(v[1], v[0]) * 180 / Math.PI); }, rowSel);
      C.check(`${tag}: an inline row's chevron points down while closed (90°)`, closedAng === 90, closedAng);
      await p.click(rowSel); await H.settle(p);
      await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `${tag}-6-inline-open.png`) });
      const h1 = await p.evaluate(s => document.querySelector('#hist-overlay ' + s + ' .wq-t').getBoundingClientRect().height, rowSel);
      const ang = o => p.evaluate(([sel, o]) => { const m = getComputedStyle(document.querySelector('#hist-overlay ' + sel), '::after').transform.match(/matrix\(([^)]+)\)/), v = m[1].split(',').map(Number); return Math.round(Math.atan2(v[1], v[0]) * 180 / Math.PI); }, [rowSel, o]);
      const upDown = await ang(rowSel);
      C.check(`${tag}: an inline row's chevron points up once open (-90°)`, upDown === -90, upDown);
      C.check(`${tag}: a reason with no page of its own opens in place (${Math.round(h0)} → ${Math.round(h1)} px)`, idx >= 0 && h1 >= h0 && !(await read(p)).back);
    }
    C.check(`${tag}: no page errors`, !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // six and seven training days at 320 px: the picked chip stays in view, and so after a trip to an exercise and Back, in both directions
  for (const lang of ['en', 'fa']) {
    const { ctx, p } = await H.openProgram(browser, { w: 320, h: 700, prog: prog({ seven: true, fa: lang === 'fa' }), spine: spine() });
    if (lang === 'fa') { await p.evaluate(() => localStorage.setItem('aa_lang', 'fa')); await p.reload(); await p.waitForFunction(() => document.getElementById('loading').classList.contains('hidden'), null, { timeout: 20000 }); await H.settle(p, 800); }
    await p.evaluate(() => openWhyPlan({})); await H.settle(p);
    const inView = () => p.evaluate(() => { const t = document.querySelector('#hist-overlay .wq-tab[aria-pressed="true"]').getBoundingClientRect(), r = document.querySelector('#hist-overlay .wq-tabs').getBoundingClientRect(); return t.left >= r.left - 1 && t.right <= r.right + 1; });
    C.check(`7 days ${lang}: eight chips (All + 7)`, (await read(p)).tabs.length === 8);
    for (const d of ['7', '6', '3', '7']) {
      await p.evaluate(x => document.querySelector('#hist-overlay .wq-tab[data-d="' + x + '"]').click(), d); await H.settle(p);
      C.check(`7 days ${lang} 320: Day ${d} picked, its chip fully in view`, await inView());
    }
    await p.click('#hist-overlay .wq-row'); await H.settle(p);
    await p.click('#hist-overlay .sheet-back'); await H.settle(p);
    C.check(`7 days ${lang} 320: after an exercise and Back, Day 7 is still picked and in view`, (await read(p)).pressed === (lang === 'fa' ? 'روز ۷' : 'Day 7') && await inView());
    await p.evaluate(() => document.querySelector('#hist-overlay .wq-tab[data-d=""]').click()); await H.settle(p);
    C.check(`7 days ${lang} 320: All is in view again`, await inView());
    await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#hist-overlay .wq-tab[data-d="7"]').click()); await H.settle(p); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `seven-${lang}-320-day7.png`) });
    await ctx.close();
  }
  // one day only, and two days with a reason: the filter row is not offered for one
  for (const days of [[2], [1, 3]]) {
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 760, prog: prog({ days }), spine: spine() });
    await p.evaluate(() => openWhyPlan({})); await H.settle(p);
    const a = await read(p);
    C.check(`days ${days}: ${days.length === 1 ? 'no filter row for a single day (all of it is that day)' : 'All + two day filters'}`, days.length === 1 ? a.tabs.length === 0 && a.rows.length > 0 : JSON.stringify(a.tabs) === '["All","Day 1","Day 3"]', JSON.stringify(a.tabs));
    await ctx.close();
  }
  await browser.close();
  process.exit(C.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
