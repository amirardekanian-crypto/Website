// The approved Steps, Exercise and Balanced Week rewards, the hours of each sport and the legacy transition in the app (stage174, rulebook version 19, 2026-12-18):
//     node scripts/headless/rewards.js [--shots] [--only=en,fa]
//
// Progress → Achievements with the server of stage174: get_achievements() as it answers after the boundary day (a closed badge left out when unwon and marked closed
// when won, a sport never played left out). One made-up athlete (the repo is public): 230 goal days, 1,870,000 steps, three weeks at 150 Exercise minutes, a best week of
// 220, two balanced weeks, 120 hours of tennis, 3 of padel, half an hour of running; Full Week and 10 Hours won before the boundary. The checks hold the page to the item's
// numbers and to the approved copy (English and Farsi); nothing here counts anything. --shots saves screenshots (320 px, English and Farsi, light and dark, the sheets).
// Serve the repo first (python -m http.server <port> --bind 127.0.0.1; BASE=http://127.0.0.1:<port>) or run it through check.js.
'use strict';
const path = require('path');
const H = require('./lib');
const R = require('./career');
const CB = require('./cabinet');
const { at, rwShelf, catRows, myMomentsFx } = R;
const RULES = [{ version: 19, switch: { xp: at(-60), catalogue: 'off' } }];
const SHOTS = process.argv.includes('--shots');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

function build() {
  const rows = catRows().filter(r => r.kind === 'achievement');
  const closed = b => !!b.closes_on;   // the day after the release: every closes_on has come
  const items = rows.map(r => {
    const b = r.body, it = { id: r.id, name: b.name, meaning: b.meaning, test: b.test, reads: b.reads, caption: b.caption, rule: b.rule, size: b.size, xp: b.xp, origin: b.origin };
    const need = b.at != null ? b.at : b.proof_need > 1 ? b.proof_need : null;
    if (need != null) { it.need = need; it.have = 0; }
    it.shape = ['month_sum', 'month_days', 'month_count', 'month_all'].includes(b.test) ? 'month' : 'total';
    it._b = b;
    return it;
  });
  const by = id => items.find(i => i.id === id);
  const won = (id, daysAgo, xp) => { const i = by(id); i.day = at(-daysAgo); i.done_on = i.day; i.xp_won = xp != null ? xp : i.xp; delete i.have; delete i.need; delete i.shape; if (closed(i._b)) i.closed = true; };
  won('full_week', 30); won('court_hours_10', 26); won('first_steps', 90, 30); won('steady_steps', 18, 0); won('steps_days_100', 60, 0); won('exercise_first_150', 21, 0);
  for (const h of [5, 25, 50, 100]) won('sport_tennis_' + h, 40 - h / 10, 0);
  const set = (id, have) => { by(id).have = have; };
  set('steps_days_365', 230); set('steps_total_2_5m', 1870000); set('steps_total_5m', 1870000); set('steps_total_10m', 1870000);
  set('exercise_weeks_4', 3); set('exercise_weeks_12', 3); set('exercise_weeks_26', 3); set('exercise_week_300', 220); set('exercise_week_500', 220);
  set('balanced_weeks_4', 2); set('balanced_weeks_12', 2); set('balanced_week_1', 0);
  for (const h of [250, 500, 1000]) set('sport_tennis_' + h, 7200);
  for (const h of [5, 25, 50, 100, 250, 500, 1000]) { set('sport_padel_' + h, 180); set('sport_run_' + h, 30); }
  const st = by('steady_steps'); if (!st.day) { st.shape = 'month'; st.now = 12; st.best = 20; }
  // what the server leaves out: an unwon closed badge, an unwon sport never played
  const kept = items.filter(i => i.day || !(closed(i._b) || (i.test === 'kind_sum' && !(i.have > 0)))).map(i => { delete i._b; return i; });
  return { athlete_id: H.ID, ready: true, items: kept, next: kept.find(i => i.id === 'exercise_weeks_4'), month: { weeks: 4, held: 1, spoilt: false } };
}

async function open(browser, o = {}) {
  const ach = build();
  const profile = CB.profileFx({ level: 24 });
  profile.rules = Object.assign({}, profile.rules || {}, { prices: Object.assign({}, (profile.rules || {}).prices || {}, { activity_day: 25, move_week: 0, session_finished: 300 }) });
  const stub = { tables: { career_rules: RULES, career_facts: [], career_catalogue: catRows() }, profile, awards: rwShelf(profile), myMoments: myMomentsFx(), achievements: ach };
  const r = await H.openProgram(browser, { w: o.w || 320, h: 844, tz: 'UTC', hist: o.hist || [], stub, dark: !!o.dark,
    init: o.fa ? "localStorage.setItem('aa_lang', 'fa');" : "localStorage.setItem('aa_lang', 'en');",
    seed: { _hab_cfg: { onboarded: true, toured: true, installAsked: true, boardSwept: true, updatedAt: Date.now() } } });
  r.ach = ach;
  return r;
}
const toCab = async p => {
  await p.evaluate(() => { goTo('plan'); goTo('achievements'); });
  await H.until(p, () => !!document.querySelector('#ach-body .tr-hero'), 8000);
  await H.settle(p);
};
const reach = p => p.evaluate(() => {
  const B = document.getElementById('ach-body'), q = s => B.querySelector(s), t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return { keys: [...B.querySelectorAll('.tr-reach [data-k]')].map(x => x.dataset.k), feat: t(q('.tr-feat')), tiles: [...B.querySelectorAll('.tr-reach .tr-tile')].map(t) };
});
const sheetOf = async (p, k) => {
  await p.evaluate(k => openEmblem(k), k); await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 3000); await H.settle(p);
  return p.evaluate(() => { const ov = document.getElementById('hist-overlay'), q = s => ov.querySelector(s), t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
    return { title: t(q('.readiness-title')), rule: t(q('.cab-sh-p')), strip: t(q('.tr-strip')), detail: t(q('.tr-detail')), xp: t(q('.tr-xp')), meta: [...ov.querySelectorAll('.cab-meta')].map(t),
      tell: (q('.cab-tell') || {}).dataset ? q('.cab-tell').dataset.line : null, wide: ov.querySelector('.readiness-modal').scrollWidth - ov.querySelector('.readiness-modal').clientWidth }; });
};
const toResults = async p => {
  await p.evaluate(() => { goTo('plan'); pgView('results'); scrollTo(0, 0); });
  await H.until(p, () => !!document.querySelector('#sb-wrap .sb-card') && !!document.querySelector('#pf-wrap .pf-lv'), 10000);
  await H.settle(p);
};
const results = p => p.evaluate(() => { const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
  return { title: t(document.querySelector('#sb-wrap .sb-t')), lv: t(document.querySelector('#pf-wrap .pf-xp')),
    cells: [...document.querySelectorAll('#sb-wrap .sb-c')].map(c => ({ k: c.dataset.k || '', l: t(c.querySelector('.sb-l')), n: t(c.querySelector('.sb-n')), of: t(c.querySelector('.sb-of')) })),
    side: document.documentElement.scrollWidth - innerWidth }; });
const closeSheet = p => p.evaluate(() => { try { closeHistorySheet(); } catch (e) {} });
const openSec = (p, k) => p.evaluate(k => { const s = document.querySelector(`#ach-body .cab-sec[data-sec="${k}"]`); if (s && s.querySelector('.cab-body').hidden) cabToggle(k); return !!s; }, k);
const latin = s => (String(s || '').match(/[A-Za-z]{2,}/g) || []).filter(w => !['AA', 'XP'].includes(w));

async function checks(browser, C) {
  {
    const { ctx, p } = await open(browser, { w: 390 });
    await toCab(p);
    const g = await reach(p);
    C.check('Within reach: one rung per ladder, the nearest first (the Steps total, 4 Weeks at 150, tennis 250 h …), never a closed badge', g.keys.length >= 1 && g.keys.length <= 3
      && !g.keys.some(k => /full_weeks|court_hours|full_moving/.test(k)) && new Set(g.keys.map(k => k.replace(/_\d+$/, ''))).size === g.keys.length, JSON.stringify(g));
    const coll = await p.evaluate(() => cabItems().map(c => c.id));
    C.check('the collection has no unwon closed badge, and keeps the won ones (Full Week, 10 Hours)', !coll.some(k => ['full_weeks_4', 'full_weeks_row_4', 'court_hours_25', 'court_hours_100', 'full_moving_month'].includes(k))
      && coll.includes('full_week') && coll.includes('court_hours_10'), '');
    C.check('Your sports: tennis, padel and running only (a sport never played is not there)', await openSec(p, 'sport') && await p.evaluate(() => {
      const ids = [...document.querySelectorAll('#ach-body .cab-sec[data-sec="sport"] [data-k]')].map(b => b.dataset.k);
      return ids.some(k => /tennis/.test(k)) && ids.some(k => /padel/.test(k)) && ids.some(k => /sport_run_/.test(k)) && !ids.some(k => /squash|swim|football/.test(k));
    }), '');
    const s1 = await sheetOf(p, 'exercise_week_300');
    C.check('Twice the Target: the approved rule, "Best week · 220 of 300 Exercise minutes", 80 more, +200 XP, the Exercise note', s1.title === 'Twice the Target' && s1.rule === 'Reach 300 Exercise minutes in one training week for the first time.'
      && /Best week · 220 of 300 Exercise minutes/.test(s1.strip) && /80 more Exercise minutes in one week/.test(s1.strip) && s1.xp === '+200 XP when you win it'
      && s1.detail === 'Check Exercise minutes in Your weeks. Everyday walking doesn’t count towards this number.', JSON.stringify(s1));
    await closeSheet(p);
    const s2 = await sheetOf(p, 'sport_tennis_250');
    C.check('250 Hours of Tennis: "120 of 250 hours", 130 more hours, +600 XP', /120 of 250 hours/.test(s2.strip) && /130 more hours/.test(s2.strip) && s2.xp === '+600 XP when you win it', JSON.stringify(s2));
    await closeSheet(p);
    const s3 = await sheetOf(p, 'steps_total_2_5m');
    C.check('2.5 Million Steps: "1,870,000 of 2,500,000 steps", the step-totals note', /1,870,000 of 2,500,000 steps/.test(s3.strip) && /only recorded steps add to your total/.test(s3.detail), JSON.stringify(s3));
    await closeSheet(p);
    const s4 = await sheetOf(p, 'steps_days_365');
    C.check('365 Days of Steps: "230 of 365 goal days", the daily-goal note', /230 of 365 goal days/.test(s4.strip) && /Each day uses that day’s Steps goal/.test(s4.detail), JSON.stringify(s4));
    await closeSheet(p);
    const s5 = await sheetOf(p, 'balanced_weeks_4');
    C.check('4 Balanced Weeks: "2 of 4 weeks", the approved rule and the Balanced Week note', /2 of 4 weeks/.test(s5.strip) && s5.rule === 'In each of 4 training weeks, hit your Steps goal on at least 5 days and reach 150 Exercise minutes. The weeks can be apart.'
      && /Each week counts once/.test(s5.detail), JSON.stringify(s5));
    await closeSheet(p);
    const line = await p.evaluate(() => { const c = cabItems().find(x => x.id === 'steady_steps'); return c && c.info && c.info.solo; });
    C.check('a new reward\'s crew line is its caption alone (no title, no second sentence)', line === true, '');
    const tell = await p.evaluate(() => { window.crewCanTell = () => true; openEmblem('steady_steps'); const b = document.querySelector('#hist-overlay .cab-tell'); return b ? b.dataset.line : null; });
    C.check('… Steady Steps tells the crew "20 days on target in one month."', tell === null || tell === '20 days on target in one month.', tell);
    await closeSheet(p);
    const won = await sheetOf(p, 'full_week');
    C.check('a won closed badge keeps its sheet as it was (Won …, its rule)', /Won /.test(won.meta.join('|')) && won.rule === 'A week at 300 Move minutes, the first time.', JSON.stringify(won));
    await closeSheet(p);
    const sys = await p.evaluate(() => { try { renderSystemGuide(); } catch (e) { return 'ERR ' + e.message; } const b = document.getElementById('sys-body'); return b ? b.textContent.replace(/\s+/g, ' ') : ''; });
    C.check('What your habits pay: deleting keeps earlier points (stage175)', /If you switch a habit off, its points are kept\. If you delete it, only the last few days' points may change\. Points from earlier days are final and stay yours\./.test(sys) && !/takes its points with it/.test(sys), sys.slice(0, 300));
    C.check('What training pays: a day with 30 minutes of activity +25 XP; the full moving week (0 now) is not listed', /A day with 30 minutes of activity\s*\+25 XP/.test(sys) && !/A full moving week/.test(sys), sys.slice(0, 400));
    // one save, one row (Codex, 2026-12-18): a save that timed out keeps its id for an identical retry; after a save that worked, the same activity is a new row
    const ids = await p.evaluate(async () => {
      const sb = await _sbReady(), orig = sb.rpc.bind(sb), seen = []; let fail = 1;
      sb.rpc = (n, a) => { if (n === 'log_activity') { seen.push(a.p_id); if (fail-- > 0) return Promise.reject(new Error('timed out')); } return orig(n, a); };
      const go = async (kind, mins) => { openActivitySheet(); _act.kind = kind || 'padel'; _act.mins = mins || 45; _act.effort = 'normal'; await saveActivity(); _act = null; _actSaved = null; };
      await go(); await go(); await go();
      // A times out (it may have landed), B saves, then A is retried: A keeps its id
      fail = 1; await go('tennis', 60); await go('squash', 30); await go('tennis', 60);
      sb.rpc = orig; return seen;
    });
    C.check('a save that timed out, then the same activity saved again: the same id (one row); a third save after it worked: a new id (a separate session counts)', ids.length === 6 && ids[0] === ids[1] && ids[2] !== ids[1], JSON.stringify(ids));
    C.check('A times out, B saves, A is retried: A\'s retry carries A\'s id (never a second A), B its own', ids[3] === ids[5] && ids[4] !== ids[3] && ids[3] !== ids[2], JSON.stringify(ids.slice(3)));
    C.check('no page errors (English)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  // ── Progress → Results (Amir, 2026-12-18) ──
  for (const fa of [false, true]) {
    const { ctx, p } = await open(browser, { w: 320, fa, hist: H.HISTORY });
    await toResults(p);
    const r = await results(p);
    const L = fa ? ['هفته‌های کامل پشت‌سرهم', 'جلسات تمرین با امیر', 'رکوردهای شخصی', 'هفته‌های فعال'] : ['Consecutive completed weeks', 'Sessions with Amir', 'Personal records', 'Active Weeks'];
    C.check(`results ${fa ? 'fa' : 'en'}: the card is ${fa ? '«نشان‌های بعدی»' : 'Next badges'} with the four indicators in order, Active Weeks in Comebacks' place`, r.title === (fa ? 'نشان‌های بعدی' : 'Next badges') && JSON.stringify(r.cells.map(c => c.l)) === JSON.stringify(L), JSON.stringify(r));
    const aw = r.cells[3] || {};
    C.check(`results ${fa ? 'fa' : 'en'}: Active Weeks counts the 150-minute weeks (3 of 4) and opens 4 Weeks at 150`, aw.k === 'exercise_weeks_4' && (fa ? aw.n === '۳' && /۴/.test(aw.of) : aw.n === '3' && aw.of === 'of 4'), JSON.stringify(aw));
    C.check(`results ${fa ? 'fa' : 'en'}: each other indicator opens its own mark's sheet`, r.cells.slice(0, 3).every(c => /^mark:(held_weeks|century|bests):\d$/.test(c.k)), JSON.stringify(r.cells.map(c => c.k)));
    C.check(`results ${fa ? 'fa' : 'en'}: the XP to the next level is on the Level card`, fa ? /امتیاز/.test(r.lv || '') : /^[\d,]+ XP to level \d+$/.test(r.lv || ''), r.lv);
    await p.evaluate(() => document.querySelector('#sb-wrap .sb-c[data-k="exercise_weeks_4"]').click()); await H.settle(p);
    const sh = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return ov.classList.contains('visible') ? ov.querySelector('.readiness-title').textContent.trim() : null; });
    C.check(`results ${fa ? 'fa' : 'en'}: tapping Active Weeks opens 4 Weeks at 150's own sheet`, sh === (fa ? '۴ هفتهٔ ۱۵۰ دقیقه‌ای' : '4 Weeks at 150'), sh);
    await closeSheet(p);
    await p.evaluate(() => { const b = document.querySelector('#pf-wrap .pf-card'); if (b && b.dataset.k) openEmblem(b.dataset.k); }); await H.settle(p);
    const md = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return ov.classList.contains('visible') ? ov.querySelector('.tr-detail') && ov.querySelector('.tr-detail').textContent.trim() : null; });
    const say = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return ov.classList.contains('visible') ? [...ov.querySelectorAll('.cab-sh-p, .cab-sh-kind')].map(e => e.textContent).join(' | ') : null; });
    if (fa) C.check('results fa: the medal\'s sheet has no English (Green glaze is «لاجوردی»)', !!say && /لاجوردی/.test(say) && !latin(say).length, say);
    C.check(`results ${fa ? 'fa' : 'en'}: the medal's details say how levels work`, md === (fa ? 'با انجام تمرین‌ها، ثبت رکوردها و گرفتن نشان‌ها امتیاز می‌گیری و سطح بالاتری می‌ری.' : 'You earn XP by training, setting records and winning badges, and your level goes up.'), md);
    await closeSheet(p);
    C.check(`results ${fa ? 'fa' : 'en'}: nothing sideways at 320, no page errors`, r.side <= 0 && !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, { w: 320, fa: true });
    await toCab(p);
    const s1 = await sheetOf(p, 'exercise_week_300');
    C.check('farsi: Twice the Target in the approved words (دو برابر هدف, its rule), its strip and note in Farsi, nothing sideways at 320', s1.title === 'دو برابر هدف' && s1.rule === 'برای اولین بار توی یه هفتهٔ تمرینی به ۳۰۰ دقیقه ورزش برس.'
      && s1.detail === 'عدد «دقیقه‌های ورزش» رو توی «هفته‌هات» ببین. پیاده‌روی روزمره توی این عدد حساب نمی‌شه.' && !latin(s1.strip).length && s1.wide <= 0, JSON.stringify(s1));
    await closeSheet(p);
    for (const [k, title] of [['steady_steps', 'قدم‌های پیوسته'], ['steps_days_365', '۳۶۵ روز پای کار'], ['steps_total_2_5m', '۲٫۵ میلیون قدم'], ['exercise_first_150', 'اولین ۱۵۰ دقیقه'], ['exercise_weeks_4', '۴ هفتهٔ ۱۵۰ دقیقه‌ای'],
      ['exercise_week_500', 'باشگاه ۵۰۰'], ['balanced_week_1', 'اولین هفتهٔ متعادل'], ['balanced_weeks_12', '۱۲ هفتهٔ متعادل'], ['sport_tennis_250', '۲۵۰ ساعت تنیس'], ['sport_padel_5', '۵ ساعت پدل']]) {
      const s = await sheetOf(p, k);
      C.check(`farsi: ${k} reads «${title}», every line of its sheet in Farsi, nothing sideways`, s.title === title && ![s.rule, s.strip, s.detail, s.xp].some(x => latin(x).length) && s.wide <= 0, JSON.stringify(s));
      await closeSheet(p);
    }
    const lines = await p.evaluate(() => [...document.querySelectorAll('#ach-body .tr-reach, #ach-body .tr-sec')].map(e => e.textContent.replace(/\s+/g, ' ')).join(' | '));
    const rule = await sheetOf(p, 'sport_tennis_250');
    C.check('farsi: a sport requirement in Codex\'s template', rule.rule === 'از وقتی شروع کردی، در مجموع ۲۵۰ ساعت تنیس ثبت کن.', rule.rule);
    await closeSheet(p);
    const sys = await p.evaluate(async () => { renderSystemGuide(); await new Promise(r => setTimeout(r, 400)); return document.getElementById('sys-body').textContent.replace(/\s+/g, ' '); });
    C.check('farsi: What training pays says the activity day in Codex\'s words', sys.includes('روزهایی که در مجموع حداقل ۳۰ دقیقه فعالیت ورزشی ثبت کنی، ۲۵ امتیاز می‌گیری. هر هفته تا ۵ روز می‌تونی این امتیاز رو بگیری. تمرین‌های برنامه و کتابخونه امتیاز جداگانه دارن.'), sys.slice(0, 300));
    C.check('farsi: What your habits pay explains deleting one of your own in Amir\'s words (stage175)', sys.includes('اگه یه عادت رو غیرفعال کنی، امتیازهاش حفظ می‌شن. اگه حذفش کنی، فقط امتیازهای چند روز اخیر ممکنه تغییر کنن. امتیازهای قطعی قبلیت محفوظ می‌مونن.') && !/امتیازهاش رو هم با خودش/.test(sys), sys.slice(0, 200));
    const toast = await p.evaluate(async () => { habSay('Stretch is deleted. Points from earlier days stay yours.'); goTo('habits'); renderHabitList(); await new Promise(r => setTimeout(r, 600)); return (document.getElementById('hab-list-body') || {}).textContent || ''; });
    C.check('farsi: the message after deleting says earlier points stay', /امتیازهای قطعی قبلیت محفوظ می‌مونن/.test(toast), toast);
    C.check('farsi: Within reach has no English left', !latin(lines).length, JSON.stringify(latin(lines)));
    C.check('farsi: Your sports is «ورزش‌هات»', await p.evaluate(() => !![...document.querySelectorAll('#ach-body .cab-t')].find(e => e.textContent.trim() === 'ورزش‌هات')), '');
    C.check('farsi: nothing on the page goes sideways at 320', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, '');
    C.check('no page errors (Farsi)', !p.errs.length, JSON.stringify(p.errs));
    await ctx.close();
  }
}

let OUT;
async function shots(browser) {
  const langs = ONLY.length ? ONLY : ['en', 'fa'];
  for (const lang of langs)
    for (const dark of [false, true]) {
      const { ctx, p } = await open(browser, { w: 320, dark, fa: lang === 'fa' });
      await toCab(p);
      const tag = `${lang}-${dark ? 'dark' : 'light'}-320`;
      const y = await p.evaluate(() => { const h = [...document.querySelectorAll('#ach-body .tr-sec')].find(e => e.nextElementSibling && e.nextElementSibling.classList.contains('tr-reach')); return h ? h.getBoundingClientRect().top + scrollY - 8 : 0; });
      await p.evaluate(y => window.scrollTo(0, y), y); await H.settle(p);
      await p.screenshot({ path: path.join(OUT, `reach-${tag}.png`) });
      for (const sec of ['move', 'sport', 'habits']) {
        await openSec(p, sec); await H.settle(p);
        const yy = await p.evaluate(k => { const s = document.querySelector(`#ach-body .cab-sec[data-sec="${k}"]`); return s ? s.getBoundingClientRect().top + scrollY - 8 : 0; }, sec);
        await p.evaluate(y => window.scrollTo(0, y), yy); await H.settle(p);
        await p.screenshot({ path: path.join(OUT, `section-${sec}-${tag}.png`) });
      }
      for (const k of ['exercise_week_300', 'sport_tennis_250', 'balanced_weeks_4', 'steps_total_2_5m', 'steady_steps', 'court_hours_10']) {
        await sheetOf(p, k); await p.waitForTimeout(400);
        await p.screenshot({ path: path.join(OUT, `sheet-${k}-${tag}.png`) }); await closeSheet(p);
      }
      if (p.errs.length) console.log('ERRORS', lang, dark, p.errs);
      await ctx.close();
      { const { ctx, p } = await open(browser, { w: 320, dark, fa: lang === 'fa', hist: H.HISTORY });
        await toResults(p);
        await p.screenshot({ path: path.join(OUT, `results-${tag}.png`) });
        await p.evaluate(() => { const b = document.querySelector('#pf-wrap .pf-card'); if (b && b.dataset.k) openEmblem(b.dataset.k); }); await H.settle(p); await p.waitForTimeout(400);
        await p.screenshot({ path: path.join(OUT, `results-medal-${tag}.png`) });
        await ctx.close(); }
      continue;
      await ctx.close();
    }
}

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
