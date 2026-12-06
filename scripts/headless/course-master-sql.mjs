// parity:course-master (course move, step 10; course/parity.json): the course's content becomes one programme in program.html's shape, proven on a
// throwaway PostgreSQL.
//
// supabase/stage138_course_master.sql is loaded into PGlite (PostgreSQL compiled to WebAssembly) with minimal tables and a MADE-UP course in the
// old app's shape (tps_content: programme, programme-2/3/4, tests, learn, start, exercises-1; course_en's English lessons, tests and test day).
// Nothing here is a real course word or a real athlete; nothing touches the live project.
//
//     node scripts/headless/course-master-sql.mjs      (PGLITE=<folder of @electric-sql/pglite>, else $TEMP/pglite/node_modules/@electric-sql/pglite;
//                                                       install: npm install @electric-sql/pglite --prefix "$TEMP/pglite", see scripts/restore/README.md)
// Exit 0 when every assertion holds. Prints one line per assertion and, last, `RESULT n passed, m failed`.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SQL = path.join(HERE, '..', '..', 'supabase', 'stage138_course_master.sql');
if (!process.env.PGLITE) {
  const guess = path.join(process.env.TEMP || os.tmpdir(), 'pglite', 'node_modules', '@electric-sql', 'pglite');
  if (fs.existsSync(guess)) process.env.PGLITE = guess;
}

let passed = 0, failed = 0;
const ok = (c, what, detail) => { if (c) { passed++; console.log('  ok   ' + what); } else { failed++; console.log('  FAIL ' + what + (detail ? ' :: ' + detail : '')); } };
const J = x => JSON.stringify(x);

// ── the made-up course ─────────────────────────────────────────────────────────
const item = (ex, o) => Object.assign({ ex, per: null, rpe: null, note: null, reps: null, rest: null, sets: null, time: null }, o);
function session(code, ver, wk) {
  const u16 = ver === 'u16';
  if (code === 'A') return { id: `w${wk}-${ver}-A`, code: 'A', kind: 'core', place: 'gym', title: 'باشگاه A', titleEn: 'Gym A · Made Up', minutes: 50 + wk, groups: [
    { slot: 'W', title: 'گرم کردن (۸ دقیقه)', items: [item('jog', { time: '2 min', note: u16 ? 'زیر ۱۶: یک بزرگسال' : null })] },
    { slot: 'L1', title: 'حرکت اصلی', items: [item('goblet', Object.assign({ alt: 'row', sets: 3, reps: '8', rpe: 6 + (wk > 1 ? 1 : 0), rest: 90, note: wk === 3 ? 'یادداشت هفته سه' : 'یادداشت' },
      wk === 4 && !u16 ? { sets: 1, reps: 'RM', rpe: 10, rest: 240, test: 'strength-check' } : {}))] },
    { slot: 'R1', title: 'ساق', items: [item('lunge', { sets: 2, reps: '20 s', per: 'each side', rest: 30 })] } ] };
  if (code === 'B') return { id: `w${wk}-${ver}-B`, code: 'B', kind: 'core', place: 'court', title: 'زمین B', titleEn: 'Court B · Made Up', minutes: 33, groups: [
    { slot: 'S1', title: 'سرعت', items: [item('sprint', { sets: 4, reps: '10 m', rest: 60, note: 'با تمام توان' })] } ] };
  if (code === 'T') return { id: `w${wk}-${ver}-T`, code: 'T', kind: 'core', type: 'test', place: 'court', title: 'روز آزمون', titleEn: 'Test day', minutes: 75,
    tests: ['broad-jump', 'height'], note: 'روز آزمون جای زمین B را می‌گیرد', groups: [] };
  if (code === 'COND') return { id: `w${wk}-${ver}-COND`, code: 'COND', kind: 'addon', place: 'court', title: 'استقامت', titleEn: '+ Conditioning', minutes: 30,
    forWhom: 'برای بازیکنی که خسته می‌شود', groups: [
    { slot: 'K', title: 'استقامت در زمین', items: [item('shadow', { sets: 6, reps: '15 s', rest: 20, rpe: 8, rounds: 3, roundName: 'گیم', roundRest: 90 })] } ] };
}
function programme(b) {
  const weeks = [1, 2, 3, 4].map(r => {
    const wk = (b - 1) * 4 + r;
    const plans = {};
    for (const ver of ['adult', 'u16']) plans[ver] = { core: [session('A', ver, r), session(r === 4 ? 'T' : 'B', ver, r)], addons: [session('COND', ver, r)] };
    return { week: wk, block: 'b' + b, title: 'هفتهٔ ' + wk, note: 'یادداشت هفته ' + wk, plans };
  });
  const body = { weeks, _notes: ['made up'] };
  if (b === 1) {
    body.blocks = [1, 2, 3, 4].map(i => ({ id: 'b' + i, name: 'بلوک ' + i, nameEn: ['Build', 'Develop', 'Express', 'Transfer'][i - 1], goal: 'هدف ' + i, weeks: '' }));
    body.addonGuide = { intro: 'راهنما', note: 'یادداشت راهنما' };
  }
  return body;
}
const CONTENT = {
  programme: programme(1), 'programme-2': programme(2), 'programme-3': programme(3), 'programme-4': programme(4),
  'exercises-1': { _notes: [], exercises: { jog: { spine: 'easy-run', nameEn: 'Jog' }, goblet: { spine: 'goblet-squat', nameEn: 'Goblet' }, row: { spine: 'dumbbell-row' },
    lunge: { spine: 'split-squat-hold', nameEn: 'Split Squat Hold' }, shadow: { spine: 'shadow-points', nameEn: 'Shadow Points' } } },
  tests: { _notes: [], day: { title: 'روز آزمون', intro: 'مقدمه', ready: ['آماده'], warmup: ['Easy Jog · ۲ دقیقه', 'Broad Jump · ۳ تا'] },
    tests: [{ id: 'broad-jump', title: 'پرش طول', why: 'چرا', steps: ['قدم یک', 'قدم دو'], icon: 'x', sheet: { cols: ['a'] } }, { id: 'height', title: 'قد', why: 'قد چرا', optional: true }] },
  start: { _notes: ['made up'], title: 'شروع', intro: ['یک', 'دو'], safety: { title: 'ایمنی', items: ['الف'], redFlags: ['ب'] }, howToUse: [{ icon: 'i', title: 'عنوان', text: 'متن' }] },
  learn: { _notes: [], lessons: [
    { id: 'read-your-card', group: 'شروع', order: 1, title: 'کارت', summary: 'خلاصه', audience: 'همه',
      sections: [{ h: 'سر', p: ['پ یک'], list: [], ol: ['۱', '۲'], callout: 'نکته‌ای', warn: '' }] },
    { id: 'rpe-weights', group: 'شروع', order: 2, title: 'آر پی ای', summary: 'خلاصه دو', audience: 'همه', sections: [] } ] },
};
const EN = [
  ['read-your-card', 'lesson', { title: 'Your card', group: 'Start here', summary: 'Summary', audience: 'Everyone', sections: [{ h: 'Head', p: ['P one'], list: [], ol: ['1', '2'], callout: 'A point', warn: '' }] }],
  ['rpe-weights', 'lesson', { title: 'RPE', group: 'Start here', summary: 'Summary two', audience: 'Everyone', sections: [] }],
  ['broad-jump', 'test', { title: 'Broad jump', why: 'Why', steps: ['Step one', 'Step two'] }],
  ['test-day', 'testday', { title: 'Test day', intro: 'Intro', ready: ['Ready'], warmup: ['Easy Jog · 2 min', 'Broad Jump · 3'] }],
];

async function main() {
  const db = await openDb();
  await db.exec(`create role anon; create role authenticated; grant usage on schema public to anon, authenticated;
    create table public.tps_content (key text primary key, body jsonb not null);
    create table public.course_en (id text primary key, kind text not null, sort numeric default 999 not null, body jsonb not null, updated_at timestamptz default now() not null,
      constraint course_en_kind_check check (kind = any (array['lesson','test','testday'])));
    create table public.exercises (id text primary key, name text not null);
    create table public.programs (athlete_id text primary key, data jsonb not null, updated_at timestamptz default now() not null);
    create function public.is_coach() returns boolean language sql as $$ select false $$;`);
  for (const [k, v] of Object.entries(CONTENT)) await db.query('insert into public.tps_content values ($1, $2::jsonb)', [k, J(v)]);
  for (const [id, kind, body] of EN) await db.query('insert into public.course_en (id, kind, body) values ($1, $2, $3::jsonb)', [id, kind, J(body)]);
  for (const [id, name] of [['easy-run', 'Easy Run'], ['goblet-squat', 'Goblet Squat'], ['dumbbell-row', 'Dumbbell Row'], ['broad-jump', 'Broad Jump'], ['shadow-points', 'Shadow Points']])
    await db.query('insert into public.exercises values ($1, $2)', [id, name]);

  await runSql(db, read(SQL), 'stage138');
  await runSql(db, read(SQL), 'stage138 again');
  ok(true, 'the stage file loads, twice');
  const E = t => 'EN ' + createHash('md5').update(t).digest('hex');
  const one = async (q, p) => (await db.query(q, p || [])).rows[0];

  // the seed: English that already existed became twins
  const seeded = await one(`select count(*)::int n from public.course_en where kind = 'twin'`);
  ok(seeded.n >= 15, 'course_en\'s English lessons, tests and test day are seeded as twins', J(seeded));
  ok((await one(`select public.course_en_of('شروع') e`)).e === 'Start here', 'a lesson group\'s English comes from course_en');

  // gaps before translation
  const g0 = (await db.query(`select * from public.course_master_gaps(public.course_master_build())`)).rows;
  ok(g0.length > 0 && g0.some(r => r.fa === 'یادداشت هفته 4'), 'untranslated Farsi is listed as a gap', g0.length);
  ok(g0.every(r => /_fa/.test(r.path)), 'no Farsi sits in an English key (every gap is under a _fa key)', J(g0.filter(r => !/_fa/.test(r.path)).slice(0, 3)));
  let refused = false; try { await db.query('select public.course_master_publish()'); } catch (e) { refused = /English twin/.test(e.message); }
  ok(refused, 'publish refuses while a Farsi text has no English');
  ok(!(await one(`select 1 x from public.programs where athlete_id = 'tps-master'`)), 'nothing was written');

  // translate everything (made up: "EN " + md5 of the Farsi, Latin only), then publish
  const ins = await db.query(`insert into public.course_en (id, kind, sort, body) select public.course_twin_id(g.fa), 'twin', 0, jsonb_build_object('fa', g.fa, 'en', 'EN ' || md5(g.fa), 'src', 'test')
                    from public.course_master_gaps(public.course_master_build()) g on conflict (id) do update set body = excluded.body`);
  const pub = (await one('select public.course_master_publish() r')).r;
  ok(pub.ok && pub.gaps === 0, 'with every twin written, publish writes tps-master', J(pub));
  const at1 = (await one(`select updated_at from public.programs where athlete_id = 'tps-master'`)).updated_at;
  await db.query('select public.course_master_publish()');
  const at2 = (await one(`select updated_at from public.programs where athlete_id = 'tps-master'`)).updated_at;
  ok(String(at1) === String(at2), 'publishing the same master again changes nothing (no new version for buyers)');
  const M = (await one(`select data from public.programs where athlete_id = 'tps-master'`)).data;

  // the shape
  ok(J(M.versions) === '["adult","u16"]' && M.currentCycleIndex === 0 && M.athlete.id === 'tps-master', 'top: versions, currentCycleIndex 0, the master athlete');
  ok(J(M.cycles.map(c => c.name)) === J(['Build', 'Develop', 'Express', 'Transfer']), 'four cycles, the blocks, names in English (no Week 0)', J(M.cycles.map(c => c.name)));
  ok(M.cycles.every(c => !c.baseline), 'no cycle is a baseline cycle');
  ok(J(M.workouts.days) === J(M.cycles[0].days) && M.workouts.label === 'Build', 'workouts is Build\'s days');
  const B = M.cycles[0];
  ok(B.weeks === 'Weeks 1–4' && B.weeks_fa === 'هفته‌های ۱ تا ۴' && M.cycles[3].weeks === 'Weeks 13–16', 'block labels: Weeks 1–4 … 13–16, with Persian digits in Farsi');
  ok(B.tagline === E('هدف 1') && B.tagline_fa === 'هدف 1' && B.addonGuide.text_fa === 'راهنما یادداشت راهنما', 'tagline and add-on guide carry both languages', J([B.tagline, B.addonGuide]));
  ok(B.weekNotes['1'].title_fa === 'هفتهٔ 1' && B.weekNotes['4'].text === E('یادداشت هفته 4'), 'week notes keyed by the block\'s own week', J(B.weekNotes['4']));
  ok(/روز آزمون تمرینی جای زمین B/.test(B.weekNotes['1'].text_fa) && /Court B/.test(B.weekNotes['1'].text) && /عددهای شروع/.test(B.weekNotes['2'].text_fa) && /اولین جلسهٔ زمین/.test(B.weekNotes['3'].text_fa) && /first court session/.test(B.weekNotes['3'].text),
     'weeks 1 and 2\'s notes say the test day takes Court B\'s place, in both languages; week 3\'s says its Court B is the first court session', J([B.weekNotes['1'], B.weekNotes['2']]));

  const A = B.days.filter(d => d.id === 1);
  ok(A.length === 4 && A.every(d => d.versions && d.versions.length === 1), 'Gym A: an adult and an under-16 copy (their notes differ), each with its versions', J(A.map(d => [d.weeks, d.versions])));
  const Aad = A.filter(d => d.versions[0] === 'adult');
  ok(J(Aad.map(d => d.weeks)) === J([[1, 2, 4], [3]]), 'a week whose note differs is a variant of the same id; the rest is one day', J(Aad.map(d => d.weeks)));
  const main = Aad[0].blocks[1].exercises[0];
  ok(main.name === 'Goblet Squat' && main.exId === 'goblet-squat', 'a card carries the Spine\'s exact name and id (through the course\'s spine map)', J([main.name, main.exId]));
  ok(main.alt && main.alt.name === 'Dumbbell Row' && main.alt.exId === 'dumbbell-row', 'the choice of lift is an alt with its Spine name', J(main.alt));
  ok(main.rx.sets === 3 && main.rx.reps === 8 && main.rx.rpe === 6 && main.rx.rest === 90 && J(main.rx.weeks['2']) === '{"rpe":7}'
     && main.rx.weeks['4'].reps === 'RM' && main.rx.weeks['4'].sets === 1 && main.rx.weeks['4'].rest === 240, 'week 1 is the base dose, later weeks name only what changes, week 4 the RM', J(main.rx));
  ok(main.guideTest === 'strength-check', 'the RM card links to the strength-check guide');
  ok(main.note === E('یادداشت') && main.note_fa === 'یادداشت', 'the card\'s note in both languages');
  const warm = Aad[0].blocks[0];
  ok(warm.minutes === 8 && warm.title_fa === 'گرم کردن (۸ دقیقه)' && warm.exercises[0].type === 'simple' && warm.exercises[0].warmup === true && warm.exercises[0].name === 'Easy Run',
     'the warm-up: its minutes from the title, lines that log nothing, jog is Easy Run', J(warm));
  const calf = Aad[0].blocks[2].exercises[0];
  ok(calf.rx.time === '20s' && calf.rx.side === true && calf.name === 'Split Squat Hold', '"20 s" each side is a time per side; an id the Spine lacks keeps the course\'s English name', J(calf));

  const B2 = B.days.filter(d => d.id === 2);
  const court = B2.find(d => !d.testDay), test = B2.find(d => d.testDay && J(d.weeks) === '[4]');
  ok(court && J(court.weeks) === '[3]' && court.blocks[0].exercises[0].rx.distance === '10m', 'Court B is in week 3 only; "10 m" is a distance', J(court && [court.weeks, court.blocks[0].exercises[0].rx]));
  ok(test && test.id === 2 && test.title === 'Test day' && !test.practice && !test.baseline, 'the test day shares Court B\'s id in week 4', J(test && [test.id, test.weeks]));
  ok(!court.versions, 'identical adult and under-16 days are one day, with no versions', J(court.versions));
  const prac = B2.filter(d => d.practice), st = B2.filter(d => d.baseline);
  ok(prac.length === 2 && prac.every(d => d.testDay && J(d.weeks) === '[1]' && d.title === 'Practice test day' && !d.optional) && J(prac.map(d => d.versions[0])) === '["adult","u16"]',
     'week 1: a practice test day in Court B\'s place, per version', J(prac.map(d => [d.weeks, d.title, d.versions])));
  ok(st.length === 2 && st.every(d => d.testDay && J(d.weeks) === '[2]' && d.title === 'Test day' && !d.practice), 'week 2: the start test day (baseline: true) in Court B\'s place', J(st.map(d => [d.weeks, d.versions])));
  const pn = prac.find(d => d.versions[0] === 'u16').blocks[1].exercises[0];
  ok(/۸۰٪/.test(pn.note_fa) && /زیر ۱۶ سال/.test(pn.note_fa) && /80%/.test(pn.note) && /Under 16/.test(pn.note), 'the practice day\'s note: 80%, not counted, the under-16 line, twinned', J(pn));
  const tcards = test.blocks[1].exercises;
  ok(tcards.length === 1 && tcards[0].testId === 'broad-jump' && tcards[0].exId === 'broad-jump' && tcards[0].name === 'Broad jump' && tcards[0].note_fa === 'روز آزمون جای زمین B را می‌گیرد',
     'test cards: one per test (height is not a card), the English name, the course\'s note on the first', J(tcards));
  ok(test.blocks[0].title === 'Test-day warm-up' && test.blocks[0].exercises.map(e => e.name).join() === 'Easy Run,Broad Jump' && test.blocks[0].exercises[0].note === 'Easy Jog · 2 min',
     'the shared test-day warm-up: a line per move, its English from course_en', J(test.blocks[0].exercises));

  const cond = B.days.find(d => d.id === 4);
  ok(cond.optional === true && cond.forWhom_fa === 'برای بازیکنی که خسته می‌شود' && !cond.weeks, 'an add-on is optional with forWhom, in every week');
  const circ = cond.blocks[0].exercises[0];
  ok(circ.type === 'circuit' && J(circ.rx) === '{"rest":90,"rounds":3,"roundName":"game"}' && J(circ.items[0].rx) === '{"rpe":8,"rest":20,"sets":6,"time":"15s"}',
     'work done in games is a circuit: games are rounds named game, the reps of a game the item', J(circ));

  // tests, start, learn
  const bj = M.tests.list.find(t => t.id === 'broad-jump'), ht = M.tests.list.find(t => t.id === 'height');
  ok(bj.name === 'Broad jump' && bj.name_fa === 'پرش طول' && bj.unit === 'cm' && bj.rule === 'best' && bj.real.n === 10 && bj.guide.why === 'Why' && J(bj.guide.steps) === '["Step one","Step two"]' && !bj.guide.icon && !bj.guide.sheet,
     'a test: its numbers written here, its guide twinned from course_en', J(bj));
  ok(ht.optional === true, 'height stays an optional test');
  ok(M.tests.day.title === 'Test day' && J(M.tests.day.warmup_fa) === J(CONTENT.tests.day.warmup), 'the test day\'s rules in both languages');
  ok(M.start.title === 'Start here' && J(M.start.intro_fa) === '["یک","دو"]' && J(M.start.intro) === J([E('یک'), E('دو')]) && M.start.howToUse[0].icon === undefined && !M.start._notes,
     'the start page: a list twins a list of the same length; icons and _notes are left out', J(M.start));
  const G = M.learn.groups;
  ok(G.length === 1 && G[0].title === 'Start here' && G[0].lessons.length === 2, 'the lessons: the course\'s group in English and Farsi', J(G.map(g => g.title)));
  const rc = G[0].lessons[0], rpe = G[0].lessons[1];
  ok(rc.id === 'read-your-card' && rc.title === 'Your card' && rc.title_fa === 'کارت' && rc.blocks[0].text === "Today's session" && rc.blocks_fa[0].text === 'جلسهٔ امروز' && rc.blocks.length === rc.blocks_fa.length
     && !JSON.stringify(rc.blocks).includes('D1') && JSON.stringify(rc.blocks).includes('saved to your account'),
     'read-your-card is the app\'s own lesson (course_read_card_sections()), both languages the same shape, no D1 tabs', J(rc.blocks.slice(0, 2)));
  ok(rpe.slug === 'training/rpe-explained' && rpe.summary === 'Summary two' && !rpe.blocks, 'a lesson the Playbook has is its library key, with the lesson\'s words', J(rpe));

  // nothing for anon
  const priv = await one(`select has_function_privilege('anon', 'public.course_master_build()', 'execute') a, has_function_privilege('authenticated', 'public.course_master_build()', 'execute') b,
                                 has_function_privilege('anon', 'public.course_master_publish(boolean)', 'execute') c`);
  ok(!priv.a && !priv.b && !priv.c, 'anon and athletes cannot run the build (it reads paid content) and anon cannot publish', J(priv));

  console.log('\nRESULT ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.log('  FAIL crashed :: ' + String(e && e.message || e).split('\n').slice(0, 3).join(' | ')); console.log('\nRESULT ' + passed + ' passed, ' + (failed + 1) + ' failed'); process.exit(1); });
