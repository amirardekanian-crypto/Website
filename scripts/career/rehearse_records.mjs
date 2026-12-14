// Personal records, the count, rehearsed away from the live project (records Phase 0, 2026-12-13; docs/progress-records-brief.md).
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/career/rehearse_records.mjs
//
// The career counts and pays a personal_best fact, worked out by career_derive() from the Personal Records list a phone saves
// (supabase/schema_snapshot.sql, the Personal Records CTE). A phone with no career profile counts the same thing itself (program.html
// recordEvents() / recordCount()). scripts/check_twins.js section 16 holds the phone to the table RECORD_CASES; this holds the DATABASE to the
// same table, so the two counts are one (online and offline parity):
//   1. a bare database: scripts/restore/stand_in_supabase.sql, then supabase/schema_snapshot.sql (the live project's functions), the xp_rules
//      and a season as scripts/career/rehearse.mjs makes them, and the phase 1 rulebook seeded as rehearse.mjs seeds it (PHASE1_REV: which facts
//      exist does not depend on the XP or catalogue switch, and career_derive() is the snapshot's, the live project's own);
//   2. each case's list saved through save_progress() as its own made-up athlete (zz_rec_N), as a phone saves it, then career_derive()'s
//      personal_best facts read back and held to the case's answer; every case saved a second time changes nothing (idempotent);
//   3. the same lists through program.html's recordEvents(), cut out of the file by name, and the two answers compared.
// Nothing here touches a real project and nothing is written outside the system's temp folder. Exit code 1 if anything failed.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { openDb, runSql, read } from '../restore/lib.mjs';
import { filesAt, seedFrom, seedSql, PHASE1_REV } from './rehearse_lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
let passed = 0, failed = 0;
function ok(cond, what, detail) {
  if (cond) { passed++; console.log('  ok   ' + what); }
  else { failed++; console.log('  FAIL ' + what + (detail ? '\n         ' + String(detail).split('\n').join('\n         ') : '')); }
}
const q = async (db, sql, params) => (await db.query(sql, params)).rows;

// RECORD_CASES, read out of scripts/check_twins.js between its two markers (one table for both guards)
const twins = read(path.join(ROOT, 'scripts', 'check_twins.js')).replace(/\r\n/g, '\n');
const m = twins.match(/\/\/ RECORD_CASES:begin\nconst RECORD_CASES = ([\s\S]*?);\n\/\/ RECORD_CASES:end/);
if (!m) { console.error('scripts/check_twins.js has no RECORD_CASES block'); process.exit(2); }
const CASES = JSON.parse(m[1]);

// program.html's recordEvents() and its helpers, cut out by name
const prog = read(path.join(ROOT, 'program.html')).replace(/\r\n/g, '\n');
function fnSrc(name) {
  const i = prog.search(new RegExp('^function ' + name + '\\(', 'm'));
  if (i < 0) throw new Error('program.html has no function ' + name + '()');
  for (let end = i; ;) {
    const nl = prog.indexOf('\n', end + 1);
    const code = prog.slice(i, nl < 0 ? prog.length : nl);
    try { new vm.Script(code); return code; } catch (e) { /* keep reading */ }
    if (nl < 0) throw new Error(name + '() never closes');
    end = nl;
  }
}
const ctx = vm.createContext({});
vm.runInContext(['recTruthy', 'recDay', 'recNum', 'recordEvents'].map(fnSrc).join('\n'), ctx);
const appEvents = recs => vm.runInContext('recordEvents', ctx)(JSON.parse(JSON.stringify(recs))).map(e => e.lift + '|' + e.d + (e.u ? '|' + e.u : '')).sort();

async function main() {
  const db = await openDb();
  console.log('\n1. the database from the snapshot, the career seeded');
  await runSql(db, read(path.join(ROOT, 'scripts', 'restore', 'stand_in_supabase.sql')), 'stand-in');
  await runSql(db, read(path.join(ROOT, 'supabase', 'schema_snapshot.sql')), 'snapshot');
  const rules = JSON.parse(read(path.join(ROOT, 'supabase', 'xp_rules_snapshot.json'))).rules;
  await db.query(`insert into public.xp_rules (id, rules) values (1, $1::jsonb)`, [JSON.stringify({ ...rules, questRuns: [] })]);
  await db.query(`insert into public.seasons (name, starts_on) values ('Pre-Season', current_date - 60)`);
  const seeded = (await q(db, seedSql(seedFrom(filesAt(PHASE1_REV)))))[0].r;
  ok(seeded && seeded.version === 1, `the phase 1 rulebook (${PHASE1_REV}) seeded: version ${seeded && seeded.version}`, JSON.stringify(seeded && { ...seeded, backfill: undefined }));

  console.log(`\n2. ${CASES.length} cases (scripts/check_twins.js RECORD_CASES) through save_progress() and career_derive()`);
  const refs = async id => (await q(db, `select ref from public.career_facts where athlete_id = $1 and kind = 'personal_best' and void_at is null order by ref`, [id])).map(r => r.ref).sort();
  let i = 0;
  for (const c of CASES) {
    const id = 'zz_rec_' + (++i), want = c.want.slice().sort(), sub = '10000000-0000-4000-8000-' + String(i).padStart(12, '0');
    // signed in as that athlete, as a phone is (save_progress() refuses anyone else): its user, its identity, its claims
    await q(db, `insert into auth.users (id, email) values ($1, $2)`, [sub, `athlete.${id}@amirardekani.com`]);
    await q(db, `insert into public.athlete_identities (user_id, athlete_id, email) values ($1, $2, null)`, [sub, id]);
    await q(db, `select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub, role: 'authenticated', email: `athlete.${id}@amirardekani.com` })]);
    await q(db, `select public.save_progress($1, 'Zed Rec', $2::jsonb, null, null)`, [id, JSON.stringify({ [id + '_1rm']: JSON.stringify(c.recs) })]);
    await q(db, `select public.career_derive($1)`, [id]);   // the save already derives; once more by hand is the refresh a sign-in makes
    const got = await refs(id), app = appEvents(c.recs);
    ok(JSON.stringify(got) === JSON.stringify(want) && JSON.stringify(app) === JSON.stringify(want),
       `${c.name}: server ${got.length}, phone ${app.length}`, JSON.stringify({ want, server: got, phone: app }));
    await q(db, `select public.save_progress($1, 'Zed Rec', $2::jsonb, null, null)`, [id, JSON.stringify({ [id + '_1rm']: JSON.stringify(c.recs) })]);
    const again = await refs(id), n = (await q(db, `select count(*)::int as n from public.career_facts where athlete_id = $1 and kind = 'personal_best'`, [id]))[0].n;
    if (JSON.stringify(again) !== JSON.stringify(got) || n !== got.length) ok(false, `${c.name}: saved again, the facts moved`, JSON.stringify({ got, again, rows: n }));
  }
  const total = (await q(db, `select count(*)::int as n from public.career_facts where athlete_id like 'zz_rec_%' and kind = 'personal_best' and void_at is null`))[0].n;
  ok(total === CASES.reduce((s, c) => s + c.want.length, 0), `in all, ${total} personal_best facts, the table's own sum, and none written twice`);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
