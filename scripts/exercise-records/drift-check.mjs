// How far can a session with no minutes drift? (a read-only study on made-up athletes; it changes no rule and touches no real project)
//
//     PGLITE=<scratch>/node_modules/@electric-sql/pglite node scripts/exercise-records/drift-check.mjs
//
// move_items() gives a programme session with no minutes the athlete's median session length over the last 120 days (60 if they have none), worked out
// as of the end of the window asked for. So the same past day's Exercise can change as the median moves: new sessions enter it, old ones leave the 120 days.
// This plays three made-up athletes forward day by day, with one session whose minutes were never entered, and reports what that day's Exercise was on each
// later date (the number the card and the records would have shown), against the minutes it would have had if they had been entered.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..');
const { openDb, runSql, read } = await import(pathToFileURL(path.join(ROOT, 'scripts/restore/lib.mjs')).href);
const db = await openDb();
await runSql(db, read(path.join(ROOT, 'scripts/restore/stand_in_supabase.sql')), 'stand-in');
await runSql(db, read(path.join(ROOT, 'supabase/schema_snapshot.sql')), 'snapshot');
const q = async (sql, a) => (await db.query(sql, a || [])).rows;
const add = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const D0 = '2026-01-05', DAYS = 230, MISS = 40, REAL = 55;   // the athlete's first day, the days played, which session has no minutes, what it really was
const patterns = {
  'steady (always 60)': i => 60,
  'varied (40 to 75)': i => [45, 60, 50, 75, 60, 55, 70, 40][i % 8],
  'growing (45 → 80 over 230 days)': i => Math.round(45 + 35 * i / (DAYS / 2)),
};
for (const [name, mins] of Object.entries(patterns)) {
  const id = 'dr' + Object.keys(patterns).indexOf(name);
  await q(`insert into public.athlete_progress (athlete_id, data) values ($1, '{}')`, [id]);
  const seen = [], atDay = {};
  let ses = 0;
  for (let d = 0; d < DAYS; d++) {
    if (d % 2 === 0) {
      const day = add(D0, d), isMiss = ses === MISS / 2 * 1 && d === MISS;
      await q(`insert into public.career_facts (athlete_id, kind, ref, day, value, source) values ($1, 'session_finished', $2, $3, $4, 'training')`,
        [id, 'p|' + d, day, JSON.stringify(isMiss ? { plan_day: '1' } : { minutes: String(d === MISS ? REAL : mins(ses)), plan_day: '1' })]);
      ses++;
    }
    if (d > MISS && (d - MISS) % 7 === 0) {
      const asOf = add(D0, d);
      const r = await q(`select exercise::float as x from public.movement_day($1, $2::date, $3::date) where day = $2::date`, [id, add(D0, MISS), asOf]);
      atDay[d - MISS] = r[0] ? r[0].x : null;
    }
  }
  const vals = Object.values(atDay).filter(v => v != null), truth = REAL * 5 / 4;
  const steps = vals.slice(1).map((v, i) => Math.abs(v - vals[i]));
  console.log(`\n${name}: that session's Exercise (minutes × 5.0 MET ÷ 4), as the card would show it each week after; entered, it would be ${truth}`);
  console.log('  days after:  ' + Object.keys(atDay).map(k => String(k).padStart(5)).join(''));
  console.log('  Exercise:    ' + vals.map(v => v.toFixed(1).padStart(5)).join(''));
  console.log(`  range ${Math.min(...vals).toFixed(1)} to ${Math.max(...vals).toFixed(1)} (${(Math.max(...vals) - Math.min(...vals)).toFixed(1)} min); largest change in one week ${Math.max(...steps).toFixed(1)}; ` +
    `error against the real ${truth}: ${Math.min(...vals.map(v => v - truth)).toFixed(1)} to ${Math.max(...vals.map(v => v - truth)).toFixed(1)}`);
}
