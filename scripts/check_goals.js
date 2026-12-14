// check_goals.js — the cycle goals' evidence (assets/js/goals-core.js), the one copy program.html and coach.html share.
//
//     node scripts/check_goals.js
//
// 1. GoalsCore.weight() reads every weight of MEASURE_CASES (scripts/check_twins.js, the table program.html's weightOf() is held to)
//    to the same answer: the goals never read a weight differently from the rest of the app.
// 2. The brief's cases (docs/progress-goals-brief.md §6) on made-up logs: plan weeks early and late, a repeated day, a two-lift goal with
//    incomplete evidence, a week-2 goal with a week-1 baseline, higher effort, another unit, fewer reps, name-only entries (never matched),
//    a coach-assessed goal, an unknown type, a cycle not started, and note links (unique tag, missing, ambiguous, after reordering).
// Never a suggestion of "not reached"; never a suggestion on missing evidence. Exit code 1 if anything failed.
'use strict';
const fs = require('fs');
const path = require('path');
const G = require(path.join(__dirname, '..', 'assets', 'js', 'goals-core.js'));

let passed = 0, failed = 0;
const ok = (c, what, d) => { if (c) passed++; else { failed++; console.log('  FAIL ' + what + (d !== undefined ? '\n         ' + JSON.stringify(d) : '')); } };

// 1. weights
const tw = fs.readFileSync(path.join(__dirname, 'check_twins.js'), 'utf8');
const mc = JSON.parse(tw.slice(tw.indexOf('{', tw.indexOf('const MEASURE_CASES')), tw.indexOf('// MEASURE_CASES:end')).trim().replace(/;\s*$/, ''));
mc.weights.forEach(c => { const w = G.weight(c.w); ok(w.n === c.n && w.unit === c.u, 'weight ' + JSON.stringify(c.w), w); });

// 2. a five-week cycle from Monday 2026-01-05; four plan days, one optional day 9.
const cycle = { startDate: '2026-01-05', endDate: '2026-02-08' };
const day = (wk, d) => { const t = new Date(Date.UTC(2026, 0, 5 + (wk - 1) * 7 + d)); return t.toISOString().slice(0, 10); };
const today = (wk, d = 3) => G.dayNo(day(wk, d));
const sess = (wk, d, dayId, entries = []) => ({ date: day(wk, d), day: dayId, entries });
const planIds = ['1', '2', '3', '4'];
const fullWeek = wk => [sess(wk, 0, 1), sess(wk, 1, 2), sess(wk, 3, 3), sess(wk, 4, 4)];
const ev = (g, rows, t) => G.evidence(g, { cycle, today: t, planIds, rows, nameOf: id => ({ gob: 'Goblet Squat', rdl: 'Dumbbell RDL', bss: 'Bulgarian Split Squat' })[id] || '' });

// plan
let e = ev({ type: 'plan' }, [sess(1, 0, 1), sess(1, 1, 2)], today(1));
ok(e.weeks[0].state === 'now' && e.weeks[0].done === 2 && e.weeks[1].state === 'future' && !e.suggest, 'plan, week 1: 2 of 4 now, the rest to come', e.weeks);
e = ev({ type: 'plan' }, [...fullWeek(1), ...fullWeek(2), sess(3, 0, 1), sess(3, 1, 1), sess(3, 2, 1), sess(3, 3, 2), sess(4, 0, 1)], today(4));
ok(e.weeks[0].state === 'full' && e.weeks[2].state === 'short' && e.weeks[2].done === 2 && e.weeks[3].state === 'now', 'plan: a repeated day is one day; a past week short; this week now', e.weeks);
ok(e.full === 2 && e.suggest === null && e.review, 'plan: no suggestion while weeks are short');
e = ev({ type: 'plan' }, [1, 2, 3, 4, 5].flatMap(fullWeek).concat([sess(2, 5, 9)]), today(6));
ok(e.full === 5 && e.suggest === 'reached', 'plan: every week full suggests reached; an optional day changes nothing', e);
e = ev({ type: 'plan' }, [1, 2, 3, 4].flatMap(fullWeek), today(6));
ok(e.weeks[4].state === 'short' && e.suggest === null, 'plan: over with a short last week: review, no "not reached"', e.weeks[4]);

// lifts
const ent = (id, sets, ex) => ({ ex: ex || id, exId: id, sets: sets.map(([w, n, r]) => ({ w: String(w), n, r, d: true })) });
const two = { type: 'lift', exIds: ['gob', 'rdl'], from: 2, base: 1 };
e = ev(two, [sess(1, 0, 1, [ent('gob', [[14, 8, 7], [16, 8, 8]]), ent('rdl', [[20, 8, 8]])])], today(1));
ok(e.lifts[0].status === 'start' && e.lifts[0].base.w === 16 && e.lifts[1].base.w === 20 && !e.suggest, 'lift, week 1: starting weights, no comparison', e.lifts);
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(3, 0, 1, [ent('gob', [[20, 8, 8]])])], today(3));
ok(e.lifts[0].status === 'up' && e.lifts[0].gain === 4 && e.lifts[1].status === 'start' && e.suggest === null, 'two lifts, one moved: no suggestion on one', e.lifts.map(x => x.status));
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(3, 0, 1, [ent('gob', [[20, 8, 8]]), ent('rdl', [[24, 8, 7]])])], today(4));
ok(e.suggest === 'reached' && e.lifts[1].gain === 4, 'two lifts, both heavier at same reps and no higher effort: reached', e.lifts);
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(3, 0, 1, [ent('gob', [[20, 8, 9]]), ent('rdl', [[24, 6, 8]])])], today(4));
ok(e.lifts[0].status === 'unclear' && e.lifts[1].status === 'unclear' && !e.suggest, 'higher effort or fewer reps is not comparable', e.lifts.map(x => x.status));
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(3, 0, 1, [ent('gob', [['40 lb', 8, 8]]), ent('rdl', [[24, 8, null]])])], today(4));
ok(e.lifts[0].status === 'unclear' && e.lifts[1].status === 'unclear', 'another unit, or effort not logged, is not comparable', e.lifts.map(x => x.status));
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(1, 3, 2, [ent('gob', [[20, 8, 8]]), ent('rdl', [[24, 8, 8]])])], today(2));
ok(e.lifts[0].status === 'start' && !e.suggest, 'a heavier set before the window opens (week 1) does not count', e.lifts);
e = ev({ type: 'lift', exIds: ['gob'], from: 2, base: 1 }, [sess(2, 0, 1, [ent('gob', [[16, 8, 8]])]), sess(3, 0, 1, [ent('gob', [[18, 8, 8]])])], today(3));
ok(e.lifts[0].base.date === day(2, 0) && e.lifts[0].status === 'up', 'no week-1 set: the first in the window is the start', e.lifts[0]);
const noId = (ex, sets) => ({ ex, sets: sets.map(([w, n, r]) => ({ w: String(w), n, r, d: true })) });
e = ev(two, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]]), ent('rdl', [[20, 8, 8]])]), sess(3, 0, 1, [ent('gob', [[20, 8, 8]]), ent('rdl', [[24, 8, 8]])]), sess(4, 0, 1, [noId('Dumbbell RDL', [[30, 8, 8]])])], today(4));
ok(e.lifts[1].unlinked === 1 && e.lifts[1].best.w === 24 && !e.suggest, 'a name-only entry is never matched; it sends the goal to review', e.lifts[1]);
e = ev(two, [sess(1, 0, 1, [noId('Goblet Squat', [[16, 8, 8]]), noId('Dumbbell RDL', [[20, 8, 8]])])], today(2));
ok(e.lifts.every(x => x.status === 'none' && x.unlinked === 1), 'old name-only logs: nothing, counted as unlinked', e.lifts);

e = ev({ type: 'lift', exIds: ['gob'] }, [sess(1, 0, 1, [ent('gob', [[16, 8, 8]])]), sess(2, 0, 1, [Object.assign(ent('gob', [[24, 3, 9]]), { test: true })]), sess(3, 0, 1, [ent('gob', [[18, 8, 8]])])], today(3));
ok(e.lifts[0].best.w === 18 && e.lifts[0].sets.length === 2, 'a test card is not training evidence (the app and the coach read the same)', e.lifts[0]);
// coach-assessed, unknown, not started, no dates
e = ev({ type: 'coach', exIds: ['bss'] }, [sess(2, 0, 1, [ent('bss', [[10, 8, 8]])]), sess(3, 0, 1, [ent('bss', [[12, 8, 8], [12, 6, 9]])])], today(4));
ok(e.review && !e.suggest && e.lifts[0].last.w === 12 && e.lifts[0].last.n === 8, 'coach goal: the last set shown, never a suggestion', e);
ok(ev({ type: 'coach' }, [], today(2)).review, 'coach goal without exercises: review');
ok(ev({ type: 'speed' }, [], today(2)).review && !ev({ type: 'speed' }, [], today(2)).suggest, 'an unknown type: review');
ok(ev({ type: 'plan' }, [], G.dayNo('2026-01-01')).why === 'before', 'before the cycle starts: nothing');
ok(G.evidence({ type: 'plan' }, { cycle: {}, planIds, rows: [] }).why === 'nodates', 'a cycle with no dates: review');
ok(G.evidence(null, {}) === null, 'no goal: null (the text-only checklist)');

// goalOf and notes
const c = { message: { outcomes: ['a', 'b', 'c'], outcome_goals: [{ type: 'plan', key: 'p' }, null, { key: 'x' }] } };
ok(G.goalOf(c, 0).type === 'plan' && G.goalOf(c, 1) === null && G.goalOf(c, 2) === null && G.goalOf({ message: { outcomes: ['a'] } }, 0) === null, 'goalOf: an entry, null, no type, a legacy cycle');
const cards = [{ title: 'Tennis', tags: ['goal-tennis'] }, { title: 'Weight', tags: ['film', 'goal-weight'] }, { title: 'Dup', tags: ['dup'] }, { title: 'Dup2', tags: ['dup'] }];
ok(G.noteIndex({ note: 'goal-weight' }, cards) === 1, 'a note by its unique tag');
ok(G.noteIndex({ note: 'goal-weight' }, [cards[3], cards[1], cards[0]]) === 1, 'the link follows the card when notes are reordered');
ok(G.noteIndex({ note: 'dup' }, cards) === -1 && G.noteIndex({ note: 'gone' }, cards) === -1 && G.noteIndex({}, cards) === -1, 'ambiguous, missing or no note: no row');

console.log(`check_goals: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
