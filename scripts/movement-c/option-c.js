// OPTION C, as a reference (the approved brief and Amir's answers, 2026-12-15). Local only: no app reads this.
//
// Revision 2 (Amir, 2026-12-15: "every eligible exercise earns the same standardised exercise credit regardless of watch status").
// Revision 3 (Amir, 2026-12-16: "duration-based exercise credits"): 100 a minute, whatever the sport or effort. SUPERSEDED.
// Revision 4 (Amir and Codex, 2026-12-16): back to the original MET conversion, with the 50% daily cap kept.
//   credit    = round(min × MET ÷ 3.5) × 100 for EVERY eligible (MET ≥ 3) session, counted by the device or not
//               (day(d, 'duration') still scores revision 3, for comparison in the tests only)
//   captured  = the steps the device counted inside an eligible session (`stepsIn`), cut to the day's recorded steps (D5)
//   outside   = recorded − captured                 (the watch only decides what is taken off; captured steps are never added back)
//   progress  = outside + min(50% of that day's target, Σ credit)
//   Exercise  = Σ min × MET ÷ 4 for eligible sessions (MET table unchanged; swim 8.0: D1)
//   Total     = Exercise + outside ÷ 100           (no credit, no bonus, no cap)
// A session under 3 MET (mobility, recovery, breath) earns no credit, and its steps are NOT taken off: they are everyday movement,
// whatever the watch did (otherwise a watch would cost a recovery day its steps).
//
// Overlap is CONFIRMED (stepsIn typed), ESTIMATED (no number: rate × minutes, overlap_rate(); or stepsIn with estimated: true) or UNKNOWN
// (counted, no number and no rate: an old Other row).
//   · Revision 5 (Amir, 2026-12-16, decision 3): an estimate counts exactly like a typed number toward progress, completion, streaks and XP.
//     No pending state, no protective view (D2 retired).
//   · An unknown session counts ONCE, through the device: nothing is taken off and its credit is withheld (no double count).
//   · Total's status: 'confirmed' · 'estimated' · 'incomplete' (no day count, or an unknown overlap). An incomplete total gives a
//     floor (`total`: Exercise plus only the outside steps that are certain) and a ceiling (`totalMax`).
// Duplicates (D7, revised): a session confirmed as the programme session (`dupOf`) drops out; a gym activity or a strength Library
// session on a programme day that is neither confirmed nor marked `separate` is KEPT and flagged 'possible_duplicate' for UX review.
// Days before the switch-over date keep today's rules (scoreDay). Precision is kept; only display() rounds (D9).
'use strict';
const cur = require('./current');
const M = cur.phone;
const G = 10000, STEPS_W = 60, BONUS = 1.2, SHARE = 0.5, PER = 4, FLOOR = 3;

function metOf(s) {
  if (s.src === 'plan') return M.moveMet('gym', s.rpe == null ? 'normal' : s.rpe <= 4 ? 'easy' : s.rpe <= 7 ? 'normal' : 'hard');
  if (s.src === 'lib') return s.met;
  return M.moveMet(s.kind, s.effort);
}
const CREDIT = {
  met: s => Math.round(s.mins * metOf(s) / 3.5) * 100,   // revision 4, the approved rule (move_steps_credit()'s conversion)
  duration: s => s.mins * 100,                            // revision 3, superseded: kept only to compare
};
const creditOf = (s, rule) => metOf(s) >= FLOOR ? CREDIT[rule || 'met'](s) : 0;
// Steps a device records in a minute of each kind: supabase/stage169_movement.sql overlap_rate() (Codex's trial rates). 0 = never counted.
const RATE = { tennis: 73, match: 73, padel: 60, beach_tennis: 50, pickleball: 50, squash: 75, badminton: 70, run: 165, football: 85, gym: 15, cycling: 0, swim: 0 };
const rateOf = s => s.src === 'plan' ? RATE.gym : s.src === 'lib' ? (/conditioning\/(steady-run|run-warm-up)$/.test(s.slug || '') ? RATE.run : RATE.gym)
  : (Object.prototype.hasOwnProperty.call(RATE, s.kind) ? RATE[s.kind] : null);
const countedOf = s => !!s.counted && metOf(s) >= FLOOR && rateOf(s) !== 0;
const overlapOf = s => !countedOf(s) ? 'none' : typeof s.stepsIn === 'number' ? (s.estimated ? 'estimated' : 'confirmed') : rateOf(s) > 0 ? 'estimated' : 'unknown';
const capturedOf = s => typeof s.stepsIn === 'number' ? s.stepsIn : Math.round((rateOf(s) || 0) * s.mins);

// The day's steps: captured steps come off the device count; every eligible session's credit counts, except an unknown one's.
function view(recorded, ss, t, rule) {
  let captured = 0, credit = 0, unknown = false, capped = false;
  ss.forEach(s => {
    const o = overlapOf(s);
    if (o === 'unknown') { unknown = true; return; }   // counted once, through the device
    credit += creditOf(s, rule);
    if (o !== 'none') captured += capturedOf(s);
  });
  const known = typeof recorded === 'number';
  if (known && captured > recorded) { capped = true; captured = recorded; }   // D5
  if (!known) captured = 0;
  const outside = known ? recorded - captured : null;
  const sport = Math.min(SHARE * t, credit);
  return { captured, credit, outside, sport, progress: (outside || 0) + sport, unknown, capped };
}

function day(d, rule) {
  const t = d.target || G;
  const all = d.sessions || [];
  const plans = all.filter(s => s.src === 'plan');
  const ss = all.filter(s => !(s.dupOf && plans.some(p => p.id === s.dupOf)));   // D7: confirmed matches drop out
  const flags = [];
  if (plans.length && ss.some(s => s.src !== 'plan' && !s.separate && (s.kind === 'gym' || (s.src === 'lib' && /\/strength\//.test(s.slug || '')))))
    flags.push('possible_duplicate');

  const known = typeof d.recorded === 'number';
  const shown = view(d.recorded, ss, t, rule);
  const hasEst = ss.some(s => overlapOf(s) === 'estimated');
  const xpOf = p => { const v = p * G / t; return v >= G ? Math.round(STEPS_W * BONUS) : Math.round(STEPS_W * (v / G)); };   // hab_xp, scaled as today
  if (shown.capped) flags.push('overlap_exceeds_recorded');
  if (shown.unknown) flags.push('overlap_unknown');
  if (!known) flags.push('steps_unknown');

  const exercise = ss.reduce((n, s) => { const m = metOf(s); return n + (m >= FLOOR ? s.mins * m / PER : 0); }, 0);
  const status = !known || shown.unknown ? 'incomplete' : hasEst ? 'estimated' : 'confirmed';
  // An unknown overlap: every recorded step beyond what is confirmed could have been the session's, so the floor counts none of them.
  const total = exercise + (known && !shown.unknown ? shown.outside / 100 : 0);
  const totalMax = exercise + (known ? shown.outside / 100 : 0);
  return {
    recorded: known ? d.recorded : null,            // raw, never changed
    captured: shown.captured, outside: known && !shown.unknown ? shown.outside : null, credit: shown.credit, sport: shown.sport,
    progress: shown.progress, pct: shown.progress / t,                    // what is shown
    met: shown.progress >= t,                                            // what the streak and the day gate read (estimates count: decision 3)
    stepsXp: xpOf(shown.progress),
    exercise, total, totalMax, status,
    stepTotal: known ? d.recorded : 0,                                   // D10: actual recorded steps only
    adaptSteps: status === 'confirmed' ? shown.outside : null,          // D10: reliable outside steps only
    flags,
  };
}

// Days before the switch-over keep today's rules (forward only, D20); from it, Option C.
function scoreDay(d, cFrom) { return cFrom && d.day >= cFrom ? Object.assign({ rules: 'C' }, day(d)) : Object.assign({ rules: 'today' }, cur.day(d)); }

// D8: a plan week, summed with full precision; its status is the weakest of its days
function week(days) {
  const r = days.map(x => day(x)), sum = k => r.reduce((n, x) => n + x[k], 0);
  const status = r.some(x => x.status === 'incomplete') ? 'incomplete' : r.some(x => x.status === 'estimated') ? 'estimated' : 'confirmed';
  return { exercise: sum('exercise'), total: sum('total'), totalMax: sum('totalMax'), status, stepTotal: sum('stepTotal') };
}
const display = n => Math.round(n);   // D9: rounding happens here only

module.exports = { day, week, scoreDay, display, creditOf, RATE, rateOf, capturedOf, overlapOf };
