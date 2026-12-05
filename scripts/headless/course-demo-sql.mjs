// parity:demo-locks (course move, step 8a; course/parity.json DEMO-01): the course demo's server side keeps its promise, proven on a throwaway PostgreSQL.
//
// supabase/stage135_course_demo.sql is loaded into PGlite (PostgreSQL compiled to WebAssembly) with a minimal `programs` table and a MADE-UP master
// (nothing here is a real athlete or a real course word; every word that must never reach the phone contains SECRET). Nothing touches the live project.
//
//     node scripts/headless/course-demo-sql.mjs        (PGLITE=<folder of @electric-sql/pglite>, else $TEMP/pglite/node_modules/@electric-sql/pglite;
//                                                       install: npm install @electric-sql/pglite --prefix "$TEMP/pglite", see scripts/restore/README.md)
// Exit 0 when every assertion holds. Prints one line per assertion and, last, `RESULT n passed, m failed`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SQL = path.join(HERE, '..', '..', 'supabase', 'stage135_course_demo.sql');
if (!process.env.PGLITE) {
  const guess = path.join(process.env.TEMP || os.tmpdir(), 'pglite', 'node_modules', '@electric-sql', 'pglite');
  if (fs.existsSync(guess)) process.env.PGLITE = guess;
}

let passed = 0, failed = 0;
const ok = (c, what, detail) => { if (c) { passed++; console.log('  ok   ' + what); } else { failed++; console.log('  FAIL ' + what + (detail ? ' :: ' + detail : '')); } };
const J = x => JSON.stringify(x);

// ── the made-up master ─────────────────────────────────────────────────────────
const ex = (name, rx) => ({ type: 'standard', name, exId: name.toLowerCase().replace(/\W+/g, '-'), rx, cues: [name.startsWith('SECRET') ? 'SECRET cue' : 'open cue'], note: name.startsWith('SECRET') ? 'SECRET note' : 'open note', steps: ['a step'] });
const day = (id, title, weeks, names, extra) => Object.assign({ id, title, weeks, place: 'gym', minutes: 45, focusTag: 'Tag ' + id, art: 'lower', completionMessage: names[0].startsWith('SECRET') ? 'SECRET done' : 'done',
  blocks: [{ title: 'Block', exercises: names.map(n => ex(n, { sets: 3, reps: 8, rpe: 6, weeks: { '1': { reps: 5 }, '2': { reps: 777 }, '3': { reps: 888 } } })) }] }, extra || {});
const master = idx => {
  const c0days = [{ id: 90, title: 'Baseline test day', weeks: [0], testDay: true, place: 'court', minutes: 50,
    blocks: [{ title: 'Tests', exercises: [Object.assign(ex('SECRET Jump', { sets: 3 }), { testId: 'broad-jump' })] }] }];
  const c1days = [
    day(1, 'Day one', [1, 2, 3], ['Open Squat', 'Open Row']),
    day(1, 'Day one test', [4], ['SECRET Test Card'], { testDay: true }),
    day(2, 'Day two', null, ['Open Lunge']),
    day(3, 'Day three', [2, 3, 4], ['SECRET Hinge']),
    day(4, 'Optional extra', [1, 2], ['Open Carry'], { optional: true, forWhom: 'For a free afternoon', forWhom_fa: 'twin' }),
  ];
  c1days[2].weeks = undefined;
  const c2days = [day(5, 'Block two day', [1, 2, 3, 4], ['SECRET Press'])];
  const cycles = [
    { num: 0, name: 'Baseline', weeks: 'Week 0', baseline: true, startDate: '2030-01-01', endDate: '2030-01-08', message: { paragraphs: ['SECRET message'] }, weekNotes: { '1': { text: 'SECRET baseline note' } } },
    { num: 1, name: 'Block One', name_fa: 'بلوک', tagline: 'Goal one', weeks: 'Weeks 1–4', focuses: ['Goal A', 'Goal B'], startDate: '2030-01-08', endDate: '2030-02-05',
      addonGuide: { text: 'Do one extra', text_fa: 'یکی' }, message: { paragraphs: ['SECRET message'] }, teaser: { paragraphs: ['SECRET teaser'] },
      weekNotes: { '1': { text: 'Week one note' }, first: { text: 'Week one alias' }, '2': { text: 'SECRET week two' }, last: { text: 'SECRET last' } } },
    { num: 2, name: 'Block Two', tagline: 'Goal two', weeks: 'Weeks 5–8', focuses: ['Goal C'], weekNotes: { '1': { text: 'SECRET c2 note' } } },
  ];
  const own = [c0days, c1days, c2days];
  const w = own[idx];
  cycles.forEach((c, i) => { if (i !== idx) c.days = own[i]; });
  return {
    athlete: { id: 'tps-master', firstName: 'SECRET', lastName: 'Person', email: 'secret@example.invalid', key: 'SECRET-KEY', version: 'adult' },
    versions: ['adult', 'u16'], currentCycleIndex: idx, sport: { badge: 'SECRET' },
    start: { title: 'Start here', safety: { title: 'Safety', items: ['One'] } },
    coachNotes: 'SECRET coach notes',
    cycles, workouts: { label: 'Course', days: w },
    tests: { day: { title: 'Test day', ready: ['Rested'] }, why: 'Why we test', list: [
      { id: 'broad-jump', name: 'Broad jump', name_fa: 'پرش', unit: 'cm', guide: { why: 'Open guide', steps: ['Jump'] } },
      { id: 'agility', name: 'Agility', unit: 's', guide: { why: 'SECRET guide', steps: ['SECRET step'] }, player: 'SECRET', real: { n: 1 } },
      { id: 'height', name: 'Height', unit: 'cm', optional: true, guide: { why: 'SECRET guide' } } ] },
    learn: { groups: [
      { title: 'Group one', title_fa: 'گروه', banner: 'assets/x.webp', lessons: [
        'read-your-card', 'secret-lib-key',
        { id: 'rpe-weights', title: 'Free course lesson', blocks: [{ type: 'p', text: 'Open body' }], blocks_fa: [{ type: 'p', text: 'متن' }] },
        { id: 'locked-one', title: 'Locked lesson', summary: 'What is inside', readMins: 4, blocks: [{ type: 'p', text: 'SECRET body' }], blocks_fa: [{ type: 'p', text: 'SECRET fa' }] },
        { slug: 'another-lib', summary: 'A library lesson with words', audience: 'Everyone', summary_fa: 'x' },
        { slug: 'articles/training/what-tennis-demands', summary: 'Picked by its library key' } ] } ] },
  };
};

// ── a walk of the whole JSON ───────────────────────────────────────────────────
const FORBIDDEN = ['blocks', 'blocks_fa', 'exercises', 'rx', 'notes', 'note', 'cues', 'steps', 'guide', 'items', 'completionMessage'];
const DAY_STUB = ['id', 'title', 'title_fa', 'focusTag', 'focusTag_fa', 'subtitle', 'subtitle_fa', 'art', 'optional', 'forWhom', 'forWhom_fa', 'place', 'minutes', 'versions', 'weeks', 'testDay', 'locked'];
const TEST_STUB = ['id', 'name', 'name_fa', 'optional', 'locked'];
const LESSON_STUB = ['slug', 'id', 'title', 'title_fa', 'summary', 'summary_fa', 'audience', 'audience_fa', 'readMins', 'locked'];
function walk(o, fn, p = '') { fn(o, p); if (Array.isArray(o)) o.forEach((v, i) => walk(v, fn, p + '[' + i + ']')); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, fn, p + '.' + k)); }
const lockedItems = d => { const out = []; walk(d, (o, p) => { if (o && typeof o === 'object' && !Array.isArray(o) && o.locked === true) out.push([p, o]); }); return out; };

async function main() {
  const db = await openDb();
  await db.exec(`create role anon; create role authenticated;
    create table public.programs (athlete_id text not null, data jsonb not null);
    grant usage on schema public to anon, authenticated;`);
  await runSql(db, read(SQL), 'stage135');
  await runSql(db, read(SQL), 'stage135 again');   // safe to re-run
  ok(true, 'the stage file loads, twice');

  const callFrom = async (d, v) => (await db.query('select public.course_demo_from($1::jsonb, $2) as r', [J(d), v || 'adult'])).rows[0].r;

  // no master row
  let r = (await db.query('select public.course_demo() as r')).rows[0].r;
  ok(J(r) === '{"ready":false}', 'course_demo() with no master row is {"ready": false}', J(r));

  for (const idx of [0, 1]) {
    console.log('\nmaster with currentCycleIndex = ' + idx + (idx ? ' (week 1\'s own cycle is the current one)' : ' (the baseline is the current cycle)'));
    const M = master(idx);
    await db.query('delete from public.programs');
    await db.query('insert into public.programs values ($1, $2::jsonb)', ['tps-master', J(M)]);
    // as the public: anon may call it, and the definer reads the table
    await db.exec('set role anon');
    r = (await db.query('select public.course_demo($1) as r', ['adult'])).rows[0].r;
    let denied = false;
    try { await db.query('select count(*) from public.programs'); } catch (e) { denied = true; }
    await db.exec('reset role');
    ok(r.ready === true, 'as anon, course_demo() answers ready: true');
    ok(denied, 'as anon, the programs table itself stays unreadable');
    const text = J(r);

    ok(!/SECRET/.test(text), 'no SECRET word anywhere in the payload', (text.match(/.{20}SECRET.{20}/) || [''])[0]);
    ok(!/777|888/.test(text), "no other week's dose (777, 888) in the payload");
    ok(r.athlete.id === 'course-demo' && r.athlete.firstName === 'Demo' && !r.athlete.email && !r.athlete.key && r.athlete.version === 'adult', 'the athlete is a demo header with nothing personal', J(r.athlete));
    ok(r.currentCycleIndex === 1, 'currentCycleIndex is the cycle holding week 1', String(r.currentCycleIndex));
    ok(!r.coachNotes && !r.sport, 'fields off the whitelist (coachNotes, sport) are not sent');

    const days = r.workouts.days;
    const open = days.filter(d => !d.locked), stubs = days.filter(d => d.locked);
    ok(J(open.map(d => d.title)) === J(['Day one', 'Day two', 'Optional extra']), 'week 1 days are whole (the ones that exist in week 1, one with no weeks list)', J(open.map(d => d.title)));
    ok(open.every(d => (d.blocks || []).length), 'every whole day still has its blocks');
    const doses = []; walk(open, (o, p) => { if (o && o.rx && o.rx.weeks) doses.push(o.rx); });
    ok(doses.length === 4 && doses.every(rx => J(Object.keys(rx.weeks)) === '["1"]' && rx.weeks['1'].reps === 5), 'a whole day keeps only week 1 of rx.weeks (4 cards)', J(doses.map(rx => rx.weeks)));
    ok(J(stubs.map(d => d.title).sort()) === J(['Day one test', 'Day three']), 'the rest of the cycle\'s days are stubs (the shared-id test day, the week 2+ day)', J(stubs.map(d => d.title)));
    ok(stubs.every(d => Object.keys(d).every(k => DAY_STUB.includes(k))), 'every stub day\'s keys are a subset of the stub keys', J(stubs.map(d => Object.keys(d))));
    ok(stubs.some(d => d.id === 1 && J(d.weeks) === '[4]' && d.testDay === true), 'the test day that shares id 1 is a stub keeping its weeks and testDay');

    // other cycles
    const c0 = r.cycles[0], c1 = r.cycles[1], c2 = r.cycles[2];
    ok(c0.baseline === true && c0.name === 'Baseline' && c0.days.length === 1 && c0.days[0].locked === true, 'the baseline cycle\'s test day is a stub', J(c0.days));
    ok(c2.days.length === 1 && c2.days[0].locked === true && c2.name === 'Block Two' && c2.tagline === 'Goal two', 'another cycle: name and goal kept, its day a stub');
    ok(c1.days === undefined, 'the open cycle\'s days live in workouts.days only');
    ok(c1.name === 'Block One' && c1.name_fa === 'بلوک' && c1.tagline === 'Goal one' && J(c1.focuses) === '["Goal A","Goal B"]' && c1.addonGuide.text === 'Do one extra', 'cycle name, goal, tagline and the add-on guide are kept (with _fa)');
    ok(!c1.startDate && !c0.startDate && !c1.message && !c1.teaser, 'no dates, no message, no teaser on a cycle');
    ok(J(Object.keys(c1.weekNotes || {}).sort()) === '["1","first"]' && c1.weekNotes['1'].text === 'Week one note', 'only week 1\'s notes (keys 1 and first)', J(c1.weekNotes));
    ok(!c0.weekNotes && !c2.weekNotes, 'other cycles carry no week notes');
    ok(r.start.safety.title === 'Safety' && r.versions.length === 2, 'the start page and versions are kept');

    // walk: nothing forbidden under any locked item
    const locks = lockedItems(r);
    let bad = [];
    locks.forEach(([p, o]) => walk(o, (v, pp) => { if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(k => { if (FORBIDDEN.includes(k)) bad.push(p + pp + '.' + k); }); }));
    ok(locks.length === 9 && bad.length === 0, 'walking the whole JSON: no blocks, exercises, rx, notes, cues or steps under any of the ' + locks.length + ' locked items', J(bad));
    let outsideLock = 0;
    walk(r.cycles, (o, p) => { if (o && o.locked === true) outsideLock++; });
    ok(outsideLock === 2, 'locked days in the cycles array: 2 (the baseline and block two; the open cycle two stubs are in workouts.days)', String(outsideLock));

    // tests
    const tl = r.tests.list;
    ok(tl[0].id === 'broad-jump' && !tl[0].locked && tl[0].guide.steps[0] === 'Jump', 'broad-jump is whole');
    ok(tl.slice(1).every(t => t.locked === true && Object.keys(t).every(k => TEST_STUB.includes(k))), 'every other test is a stub of id, name, optional, locked', J(tl.slice(1)));
    ok(tl[2].optional === true && r.tests.day.title === 'Test day' && r.tests.why === 'Why we test', 'the optional flag, tests.day and tests.why stay');

    // lessons
    const ls = r.learn.groups[0].lessons;
    ok(ls[0] === 'read-your-card', 'a free library key stays as it is');
    ok(J(ls[1]) === '{"slug":"secret-lib-key","locked":true}', 'a locked library key is {slug, locked}', J(ls[1]));
    ok(ls[2].id === 'rpe-weights' && ls[2].blocks[0].text === 'Open body' && ls[2].blocks_fa.length === 1 && !ls[2].locked, 'a free course-only lesson keeps its blocks');
    ok(ls[3].locked === true && !('blocks' in ls[3]) && !('blocks_fa' in ls[3]) && ls[3].title === 'Locked lesson' && ls[3].summary === 'What is inside' && ls[3].readMins === 4, 'a locked course-only lesson: title and summary only, no blocks', J(ls[3]));
    ok(ls[4].locked === true && ls[4].slug === 'another-lib' && ls[4].summary === 'A library lesson with words' && Object.keys(ls[4]).every(k => LESSON_STUB.includes(k)), 'a locked object lesson keeps only its stub keys', J(ls[4]));
    ok(!ls[5].locked && ls[5].summary === 'Picked by its library key', 'a pick named by its library key (tennis-demands|articles/training/what-tennis-demands) stays free', J(ls[5]));
    ok(r.learn.groups[0].title === 'Group one' && r.learn.groups[0].title_fa === 'گروه' && r.learn.groups[0].banner === 'assets/x.webp', 'the group keeps title, _fa and banner');

    // counts
    const d = r.demo;
    ok(d.open.weeks === 1 && d.total.weeks === 8, 'counts, weeks: 1 of 8 (the baseline is not a course week)', J([d.open, d.total]));
    ok(d.open.lessons === 3 && d.total.lessons === 6, 'counts, lessons: 3 of 6', J([d.open, d.total]));
    ok(d.open.tests === 1 && d.total.tests === 3, 'counts, tests: 1 of 3', J([d.open, d.total]));
    ok(J(d.cycleWeeks) === '[1,4,4]' && d.openCycle === 1 && d.openWeek === 1, 'cycleWeeks [1,4,4], the open week is week 1 of cycle 1', J([d.cycleWeeks, d.openCycle, d.openWeek]));
    ok(J(d.missing) === '[]', 'demo.missing is empty: every pick found, one of them by its library key', J(d.missing));
  }

  // the version
  const v = await callFrom(master(1), 'u16');
  ok(v.athlete.version === 'u16', 'p_version u16 is the demo\'s version');
  const w = await callFrom(master(1), 'nonsense');
  ok(w.athlete.version === 'adult', 'a version the programme does not name falls back to its first');

  // a master with no week 1 and no learn / tests still answers, and says what is missing
  const empty = await callFrom({ athlete: { id: 'x' }, cycles: [{ num: 0, name: 'Baseline', baseline: true, weeks: 'Week 0', days: [{ id: 1, title: 'T', weeks: [0], blocks: [{ exercises: [ex('SECRET', {})] }] }] }], workouts: { days: [] } });
  ok(!/SECRET/.test(J(empty)) && empty.demo.open.weeks === 0 && empty.demo.missing.includes('week 1'), 'a master with no course week 1 opens nothing and says so', J(empty.demo));

  console.log('\nRESULT ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.log('  FAIL crashed :: ' + String(e && e.message || e).split('\n').slice(0, 3).join(' | ')); console.log('\nRESULT ' + passed + ' passed, ' + (failed + 1) + ' failed'); process.exit(1); });
