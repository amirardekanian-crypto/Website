/* goals-core.js — the evidence behind a cycle goal, ONE copy for the athlete's app and the coach's dashboard (2026-12-14,
 * docs/progress-goals-brief.md). program.html and coach.html both load this file: what a goal's evidence IS, and when it justifies
 * suggesting Reached, is decided here and nowhere else, so the coach and the athlete never see two different numbers.
 *
 * A goal is `cycles[n].message.outcome_goals[k]` (SCHEMA.md), beside `outcomes[k]`, its words. Three types:
 *   plan  — every plan day, every week of the cycle. Counted the way cycleProgress() counts (program.html): weeks of 7 days from the
 *           cycle's startDate, the distinct plan days finished in each, capped at the number of plan days (a day done twice is one).
 *   lift  — more weight on each named exercise (`exIds`), at the same or more reps and no higher effort, in the same unit. `base` is the
 *           week the starting result may come from (default 1), `from` the week the comparison window opens (default 1). Only a logged
 *           entry's OWN exId counts (records Phase 1A, logExId()): a name-only entry is never given an identity here, it is counted as
 *           `unlinked` and sends the goal to Amir's review.
 *   coach — Amir judges it. Its `exIds`, if any, show the last logged set of each, nothing more.
 * Nothing here saves anything, scores anything or decides a verdict: `suggest` is 'reached' or null, never 'not reached' (Amir,
 * 2026-12-14). Missing or uncertain evidence is `review`, never a failure.
 */
(function (root) {
  'use strict';
  var DAY = 86400000;
  function dayNo(v) {
    var m = String(v == null ? '' : v).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY;
    var d = new Date(v);
    return isNaN(d) ? NaN : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
  }
  function todayNo() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY; }
  // A weight as the athlete typed it, read the way program.html's weightOf() reads it (scripts/check_twins.js holds the two together
  // on MEASURE_CASES): Persian and Arabic digits, a comma for a point, "2×20" a pair of 20s, "lb"/"pounds", "plates"; no number, null.
  function weight(v) {
    var t = String(v == null ? '' : v).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(',', '.');
    var pair = t.match(/^\s*([1-4])\s*[×xX*]\s*(\d+(?:\.\d+)?)/);
    var m = pair ? null : t.match(/\d+(?:\.\d+)?/);
    var n = parseFloat(pair ? pair[2] : (m ? m[0] : ''));
    if (!(n > 0)) return { n: null, unit: 'kg' };
    var unit = /\d\s*(?:lbs?|pounds?)(?![a-z])/i.test(t) ? 'lb' : (/\d\s*plates?(?![a-z])/i.test(t) ? 'plates' : 'kg');
    return { n: n, unit: unit };
  }
  function logged(s) { return !!(s && (s.w || s.r || s.d)); }
  function norm(n) { return String(n || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function goalOf(c, k) {
    var g = c && c.message && Array.isArray(c.message.outcome_goals) ? c.message.outcome_goals[k] : null;
    return g && typeof g === 'object' && typeof g.type === 'string' ? g : null;
  }

  // The cycle's weeks: { s, total, cur, over }. cur is the week we are in (1..total), total + 1 once the cycle is over, 0 before it.
  function weeksOf(cycle, today) {
    if (!cycle || !cycle.startDate || !cycle.endDate) return null;
    var s = dayNo(cycle.startDate), e = dayNo(cycle.endDate);
    if (isNaN(s) || isNaN(e)) return null;
    var t = today == null ? todayNo() : today, total = Math.max(1, Math.round((e - s) / 7));
    var cur = t < s ? 0 : t > e ? total + 1 : Math.min(Math.floor((t - s) / 7) + 1, total);
    return { s: s, e: e, total: total, cur: cur, over: t > e };
  }
  function weekOfDate(W, date) {
    var d = dayNo(date);
    if (isNaN(d) || d < W.s || d > W.e) return 0;
    return Math.min(Math.floor((d - W.s) / 7), W.total - 1) + 1;
  }

  // plan: [{ n, done, need, state: 'full' | 'short' | 'now' | 'future' }]. A week still running is 'now', never short.
  function planEvidence(ctx) {
    var W = ctx.weeks, ids = (ctx.planIds || []).map(String), need = ids.length;
    if (!W || !need) return { type: 'plan', review: true, why: 'noplan', weeks: [], full: 0, total: W ? W.total : 0 };
    var by = {};
    (ctx.rows || []).forEach(function (r) {
      var k = weekOfDate(W, r && r.date);
      if (!k || ids.indexOf(String(r.day)) < 0) return;
      (by[k] = by[k] || {})[String(r.day)] = 1;
    });
    var weeks = [], full = 0;
    for (var k = 1; k <= W.total; k++) {
      var done = Math.min(Object.keys(by[k] || {}).length, need);
      var state = k > W.cur ? 'future' : (done >= need ? 'full' : (k === W.cur && !W.over ? 'now' : 'short'));
      if (state === 'full') full++;
      weeks.push({ n: k, done: done, need: need, state: state });
    }
    return { type: 'plan', weeks: weeks, full: full, total: W.total, need: need, cur: W.cur, over: W.over,
      suggest: full === W.total ? 'reached' : null, review: full !== W.total };
  }

  // One exercise's sets in the cycle, by its explicit exId: [{ date, week, w, n, r, u, text }], oldest first, and how many sessions hold
  // an entry with no id under the plan's name for it (unlinked: never matched, only counted).
  function setsOf(exId, ctx) {
    var W = ctx.weeks, out = [], unlinked = 0, name = norm(ctx.nameOf ? ctx.nameOf(exId) : '');
    (ctx.rows || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).forEach(function (r) {
      var wk = W ? weekOfDate(W, r.date) : 0;
      if (!wk) return;
      var noId = false;
      (r.entries || []).forEach(function (e) {
        if (!e || e.circuit || e.test) return;   // a test card is no training history (the app's histFromRows() drops it; the coach's raw log keeps it)
        if (!e.exId) { if (name && norm(e.ex) === name) noId = true; return; }
        if (String(e.exId) !== String(exId)) return;
        (e.sets || []).filter(logged).forEach(function (s) {
          var wt = weight(s.w), n = s.n != null && s.n !== '' ? Number(s.n) : (e.reps ? Number(e.reps) : null);
          out.push({ date: r.date, week: wk, w: wt.n, u: wt.unit, n: n > 0 ? n : null, r: s.r ? Number(s.r) : null, text: String(s.w || '') });
        });
      });
      if (noId) unlinked++;
    });
    return { sets: out, unlinked: unlinked };
  }
  function usable(s) { return s.w != null && s.n != null; }
  function heavier(a, b) { return !b || a.w > b.w || (a.w === b.w && (a.n > b.n || (a.n === b.n && a.r != null && (b.r == null || a.r < b.r)))); }

  // lift: one row per named exercise: { exId, status: 'none' | 'start' | 'up' | 'held' | 'unclear', base, best, gain, unlinked, sets }.
  //   start   — a starting result, nothing to compare yet;  up — a comparable set is heavier;  held — comparable sets, none heavier;
  //   unclear — later sets exist but none is comparable (another unit, fewer reps, higher or unlogged effort);  none — nothing logged.
  function liftEvidence(g, ctx) {
    var base = Math.max(1, Number(g.base) || 1), from = Math.max(1, Number(g.from) || 1);
    var rows = (Array.isArray(g.exIds) ? g.exIds : []).map(function (id) {
      var got = setsOf(id, ctx), sets = got.sets.filter(function (s) { return s.week >= Math.min(base, from); });
      var first = null;
      for (var i = 0; i < sets.length && !first; i++) if (usable(sets[i])) first = sets[i].date;
      if (!first) return { exId: id, status: 'none', unlinked: got.unlinked, sets: sets };
      var b = null;
      sets.forEach(function (s) { if (s.date === first && usable(s) && heavier(s, b)) b = s; });
      var later = sets.filter(function (s) { return s.date > first && s.week >= from; });
      var comp = later.filter(function (s) {
        return usable(s) && s.u === b.u && s.n >= b.n && (b.r == null ? true : (s.r != null && s.r <= b.r));
      });
      var best = null;
      comp.forEach(function (s) { if (heavier(s, best)) best = s; });
      var status = !later.length ? 'start' : !best ? 'unclear' : best.w > b.w ? 'up' : 'held';
      return { exId: id, status: status, base: b, best: best, gain: best ? Math.round((best.w - b.w) * 2) / 2 : 0,
        effortKnown: b.r != null && !!best && best.r != null, unlinked: got.unlinked, sets: sets };
    });
    var all = rows.length > 0 && rows.every(function (x) { return x.status === 'up' && x.effortKnown && !x.unlinked; });
    return { type: 'lift', lifts: rows, from: from, base: base, suggest: all ? 'reached' : null, review: !all };
  }

  function coachEvidence(g, ctx) {
    var rows = (Array.isArray(g.exIds) ? g.exIds : []).map(function (id) {
      var sets = setsOf(id, ctx).sets, last = null;
      if (sets.length) { var d = sets[sets.length - 1].date; sets.forEach(function (s) { if (s.date === d && usable(s) && heavier(s, last)) last = s; }); }
      return { exId: id, last: last };
    });
    return { type: 'coach', lifts: rows, suggest: null, review: true };
  }

  // The one entry point. ctx: { cycle, today (day number, optional), planIds, rows: [{ date, day, entries }], nameOf(exId) }.
  function evidence(g, ctx) {
    if (!g) return null;
    var c = Object.assign({}, ctx, { weeks: weeksOf(ctx.cycle, ctx.today) });
    if (!c.weeks) return { type: g.type, review: true, why: 'nodates', suggest: null };
    if (c.weeks.cur === 0) return { type: g.type, review: true, why: 'before', suggest: null, weeks: [] };
    if (g.type === 'plan') return planEvidence(c);
    if (g.type === 'lift') return liftEvidence(g, c);
    if (g.type === 'coach') return coachEvidence(g, c);
    return { type: g.type, review: true, why: 'unknown', suggest: null };
  }

  // A goal's coaching note: the ONE notes card whose tags hold the goal's `note`; none, or two, is no link (the row is left out).
  function noteIndex(g, cards) {
    if (!g || !g.note || !Array.isArray(cards)) return -1;
    var hits = [];
    cards.forEach(function (c, i) { if (c && Array.isArray(c.tags) && c.tags.indexOf(g.note) >= 0) hits.push(i); });
    return hits.length === 1 ? hits[0] : -1;
  }

  var api = { evidence: evidence, goalOf: goalOf, noteIndex: noteIndex, weight: weight, weeksOf: weeksOf, dayNo: dayNo };
  root.GoalsCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
