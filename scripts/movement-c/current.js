// TODAY's rules, as they run live (2026-12-15). Local and read-only: nothing here is used by the app.
//
// Steps: the phone's own functions, cut out of program.html (MOVE_MET, moveMet, moveCapOn, moveCreditOf, stepsScored), so a change
// there changes these results. The server's copy (move_steps_credit() / hab_log_credited()) is held equal to them by check_twins.js.
// Move minutes have no phone copy: moveItems() below mirrors move_items() in supabase/stage168_activity_edit.sql, and SQL_PINS refuse
// to run if that SQL (or the step-credit SQL) is no longer the text this mirror was written from.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function fnSrc(src, name) {
  const m = new RegExp('^function ' + name + '\\(', 'm').exec(src);
  if (!m) throw new Error('program.html: function ' + name + '() not found');
  const eol = src.indexOf('\n', m.index), first = src.slice(m.index, eol);
  try { new vm.Script(first); return first; } catch (e) { /* multi-line */ }
  let end = m.index;
  for (;;) {
    end = src.indexOf('\n}', end + 1);
    if (end < 0) throw new Error(name + '() never closes');
    const code = src.slice(m.index, end + 2);
    try { new vm.Script(code); return code; } catch (e) { /* keep looking */ }
  }
}
function lineSrc(src, start) { const i = src.indexOf('\n' + start); if (i < 0) throw new Error(start + ' not found'); return src.slice(i + 1, src.indexOf('\n', i + 1)); }
function constSrc(src, name) {
  const i = src.indexOf('\nconst ' + name + ' = ');
  if (i < 0) throw new Error(name + ' not found');
  let j = i;
  for (;;) { j = src.indexOf(';\n', j + 1); const code = src.slice(i + 1, j + 1); try { new vm.Script(code); return code; } catch (e) { /* on */ } }
}
const A = read('program.html').replace(/\r/g, '');
const box = {};
vm.runInNewContext([constSrc(A, 'MOVE_MET'), lineSrc(A, 'const MOVE_FROM'), lineSrc(A, 'const MOVE_FULL_FROM'),
  fnSrc(A, 'moveCapOn'), fnSrc(A, 'moveMet'), fnSrc(A, 'moveCreditOf'), fnSrc(A, 'stepsScored'),
  'Object.assign(out, { MOVE_MET, moveCapOn, moveMet, moveCreditOf, stepsScored });'].join('\n'), { out: box });

// ── the SQL this mirror copies ──────────────────────────────────────────────────────────────────────────────────────────────
function sqlFn(file, name) {
  const s = read(file), i = s.search(new RegExp('create or replace function public\\.' + name + '\\(', 'i'));
  if (i < 0) throw new Error(file + ': ' + name + ' not found');
  const j = s.indexOf('$function$;', i);
  return s.slice(i, j).replace(/\r/g, '');
}
const SQL_PINS = [   // [file, function, md5 of its text]: a mismatch means re-read the SQL and update the mirror, never just the hash
  ['supabase/stage168_activity_edit.sql', 'move_items', 'f087cb230c0c50f05ee28e048acbc80f'],
  ['supabase/stage154_watch_steps.sql', 'move_steps_credit', '46ad96c7330b01f70dcb5a782576dec1'],
  ['supabase/stage127_whole_week.sql', 'hab_log_credited', '305fb19efb1d48f0918b3e7e5073ba26'],
];
function sqlPins() {
  return SQL_PINS.map(([f, n, h]) => ({ f, n, want: h, got: crypto.createHash('md5').update(sqlFn(f, n)).digest('hex') }));
}

// ── one day, today's rules ──────────────────────────────────────────────────────────────────────────────────────────────────
// Input (shared with option-c.js): { day, target, recorded (number | null), sessions: [{ id, src: 'plan'|'lib'|'act', kind, mins,
//   effort, met, slug, counted, stepsIn, estimated, dupOf }] }. Today has no steps-in-session field: `counted` is activity_log.watch,
//   and only Activity Log rows carry it (plan and Library sessions are never counted, never credited).
const G = 10000, STEPS_W = 60, BONUS = 1.2;
const RUN_SLUGS = ['workouts/conditioning/steady-run', 'workouts/conditioning/run-warm-up'];
const COURT = ['tennis', 'padel', 'match', 'beach_tennis', 'pickleball', 'squash', 'badminton'];
const K = { per: 4, floor: 3, wf: 5000, spm: 100, wcap: 60, wmet: 4 };   // career/rulebook.toml [fact.move_week]

function planMet(s) { return box.moveMet('gym', s.rpe == null ? 'normal' : s.rpe <= 4 ? 'easy' : s.rpe <= 7 ? 'normal' : 'hard'); }

// move_items(): one row per counted thing, Move minutes unrounded
function moveItems(d) {
  const ss = d.sessions || [];
  const plan = ss.filter(s => s.src === 'plan').map(s => ({ src: 'plan', mins: s.mins, met: planMet(s) }));
  const lib = ss.filter(s => s.src === 'lib').map(s => ({ src: 'lib', mins: s.mins, met: s.met, slug: s.slug }));
  const al = ss.filter(s => s.src === 'act' && !(s.kind === 'gym' && plan.length))   // a gym row on a plan day counts once (the plan's)
    .map(s => ({ src: COURT.includes(s.kind) ? 'court' : 'other', mins: s.mins, met: box.moveMet(s.kind, s.effort), kind: s.kind, watch: !!s.counted }));
  const runMins = al.filter(a => a.kind === 'run' || a.watch).reduce((n, a) => n + a.mins, 0)
    + lib.filter(l => RUN_SLUGS.includes(l.slug)).reduce((n, l) => n + l.mins, 0);
  const items = plan.concat(lib, al);
  if (typeof d.recorded === 'number')
    items.push({ src: 'walk', mins: Math.min(K.wcap, Math.max(0, Math.floor((d.recorded - runMins * K.spm - K.wf) / K.spm))), met: K.wmet });
  return items.map(i => Object.assign(i, { m: i.met >= K.floor ? i.mins * i.met / K.per : 0 }));
}

function day(d) {
  const t = d.target || G;
  // move_steps_credit(): every Activity Log row that is not `watch`, gym on a plan day included (it has no plan check)
  const acts = (d.sessions || []).filter(s => s.src === 'act').map(s => ({ kind: s.kind, mins: s.mins, effort: s.effort, watch: !!s.counted }));
  const cr = box.moveCreditOf(acts, t, d.day);
  const typed = typeof d.recorded === 'number' ? d.recorded : 0;   // hab_log_credited(): a day with no steps typed reads 0, plus the credit
  const sc = box.stepsScored(typed, cr.raw, t, G, d.day);
  const scored = sc == null ? (typeof d.recorded === 'number' ? d.recorded : (cr.steps > 0 ? cr.steps : null)) : sc;
  const v = scored || 0;
  const items = moveItems(d), part = s => items.filter(i => i.src === s).reduce((n, i) => n + i.m, 0);
  return {
    shown: typed + cr.raw,                       // mvAll: typed plus all the credit, uncapped
    credit: cr.steps, scored,                    // what the log holds once credited, scaled to 10,000
    pct: v / G,
    met: v >= G,
    stepsXp: v >= G ? Math.round(STEPS_W * BONUS) : Math.round(STEPS_W * (v / G)),   // hab_xp()
    move: items.reduce((n, i) => n + i.m, 0),
    parts: { plan: part('plan'), lib: part('lib'), court: part('court'), other: part('other'), walk: part('walk') },
  };
}

// move_week(): each part rounded, then added; the legacy award is 150 XP at 300 in a plan week
function week(days) {
  const r = days.map(day), sum = k => Math.round(r.reduce((n, x) => n + x.parts[k], 0));
  const total = ['plan', 'lib', 'court', 'other', 'walk'].reduce((n, k) => n + sum(k), 0);
  return { move: total, awardXp: total >= 300 ? 150 : 0, stepTotal: r.reduce((n, x) => n + (x.scored || 0), 0) };
}

module.exports = { day, week, moveItems, sqlPins, phone: box };
