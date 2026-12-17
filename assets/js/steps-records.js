/* steps-records.js — Steps records, comparisons and progress since starting coaching (2026-12-17; Amir and Codex; local, not released).
 *
 * PURE ARITHMETIC, NO DOM, NO STORAGE: program.html feeds it the athlete's numbers and draws what it returns; scripts/headless/steps-records.js holds it to
 * synthetic athletes. There are two kinds of number here, and they are never mixed (Amir and Codex: "Step volume comparisons and records use actual recorded
 * steps, without additional virtual exercise credits"; "Daily goal completion and streaks use each day's historical personal goal and applicable scoring rules"):
 *
 *   VOLUME   the steps the athlete typed (the habit log, HAB_LOG): averages, trends, best day / week / month / 7 days, the lifetime total, progress since
 *            starting coaching. Never a credit, never scaled to a goal.
 *   GOAL DAYS  whether each day's own goal was reached, as the scorers decided it (the server's get_steps_history(): hab_log_credited() with that day's personal
 *            number and its credit). From it: the longest run, the most goal days in a month, the goal days in all. Without that answer these are LEFT OUT
 *            (null), never worked out from the typed number alone and never shown as 0.
 *
 * What counts as a number: a day the athlete typed a steps number for. A day with no number is MISSING, never a 0; a typed 0 is a 0 (as the Steps sheet's 7-day
 * average already treats it). Today is not a completed day: averages, windows and "best before today" read the days before it; the best day, the lifetime total
 * and the goal days include today so far. A number above CEILING (60,000) is not counted and the answer says how many were left out.
 *
 * Every record needs a minimum of recorded days (MIN) so a thin history is never presented as a record, and every answer carries its own coverage: the first day it
 * can speak for and how many days that holds. Ties are not new records: the record keeps the EARLIER day.
 */
(function (root) {
  'use strict';
  const CEILING = 60000;
  const MIN = { d7: 4, d28: 14, w: 4, m30: 15, weekRec: 5, monthShare: 0.7, near: 14, base: 14, pct: 1000, exc: 28 };
  const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365];   // habRunMilestone() in program.html

  const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  function add(iso, n) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return '';
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n)).toISOString().slice(0, 10);
  }
  const diff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
  const monthOf = d => d.slice(0, 7);
  const monthLen = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  const addMonth = (m, n) => { const t = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)); return t.toISOString().slice(0, 7); };

  function compute(input) {
    const today = input.today, hist = input.hist && Array.isArray(input.hist.days) ? input.hist : null;
    const ceil = input.ceiling || CEILING, yesterday = add(today, -1);
    // ── the typed numbers ─────────────────────────────────────────────────────────────────────────────────
    const rec = {};
    let excluded = 0;
    Object.keys(input.rec || {}).forEach(d => {
      const v = input.rec[d];
      if (!isDay(d) || d > today || typeof v !== 'number' || !isFinite(v) || v < 0) return;
      if (v > ceil) { excluded++; return; }
      rec[d] = v;
    });
    const days = Object.keys(rec).sort();
    const first = days[0] || null;
    const win = (a, b) => {   // the recorded days of [a, b], as one answer
      let sum = 0, n = 0;
      for (let d = a; d <= b; d = add(d, 1)) if (rec[d] != null) { sum += rec[d]; n++; }
      return { from: a, to: b, len: diff(a, b) + 1, n, sum, avg: n ? sum / n : null };
    };
    const okAvg = (w, min) => (w && w.n >= min && w.avg != null ? w : null);
    const delta = (a, b) => {   // a now, b before: both must hold enough days; a percentage only on a base that is not (near) zero
      if (!a || !b || a.avg == null || b.avg == null) return null;
      const abs = a.avg - b.avg;
      return { abs, pct: b.avg >= MIN.pct ? abs / b.avg * 100 : null };
    };
    const out = { today, first, excluded, rec: days.length };
    out.cov = first && first < today ? { from: first, days: diff(first, yesterday) + 1, recorded: days.filter(d => d < today).length } : { from: first, days: 0, recorded: 0 };
    out.todayV = rec[today] != null ? rec[today] : null;
    out.yesterdayV = rec[yesterday] != null ? rec[yesterday] : null;

    // ── averages and the windows beside them ──────────────────────────────────────────────────────────────
    const d7 = win(add(today, -7), yesterday), p7 = win(add(today, -14), add(today, -8));
    const d28 = win(add(today, -28), yesterday), p28 = win(add(today, -56), add(today, -29));
    out.avg = { d7, p7, d28, p28 };
    out.cmp = { w7: delta(okAvg(d7, MIN.d7), okAvg(p7, MIN.d7)), w28: delta(okAvg(d28, MIN.d28), okAvg(p28, MIN.d28)) };

    // ── best day (today so far included), and the best before today, which "a new record" is judged against ─
    let best = null, bestBefore = null, ties = 0;
    days.forEach(d => {
      const v = rec[d];
      if (!best || v > best.v) { best = { v, d }; ties = 1; } else if (v === best.v) ties++;
      if (d < today && (!bestBefore || v > bestBefore.v)) bestBefore = { v, d };
    });
    out.bestDay = best ? Object.assign({ ties }, best) : null;
    out.bestBefore = bestBefore && days.filter(d => d < today).length >= MIN.near ? bestBefore : null;   // a first result is a baseline, not a record

    // ── best rolling 7 days: seven completed days in a row, every one with a number ──────────────────────
    let roll = null;
    for (let i = 0; i < days.length; i++) {
      const end = add(days[i], 6);
      if (end >= today) break;
      let sum = 0, all = true;
      for (let k = 0; k < 7; k++) { const v = rec[add(days[i], k)]; if (v == null) { all = false; break; } sum += v; }
      if (all && (!roll || sum / 7 > roll.avg)) roll = { from: days[i], to: end, avg: sum / 7 };
    }
    out.bestRoll7 = roll;

    // ── best calendar month (a month that is over, with most of its days recorded) ───────────────────────
    let bm = null;
    const curMonth = monthOf(today), months = {};
    days.forEach(d => { const m = monthOf(d); if (m < curMonth) { (months[m] = months[m] || { sum: 0, n: 0 }); months[m].sum += rec[d]; months[m].n++; } });
    Object.keys(months).sort().forEach(m => {
      const len = monthLen(m), x = months[m];
      if (x.n >= Math.ceil(len * MIN.monthShare) && (!bm || x.sum / x.n > bm.avg)) bm = { month: m, avg: x.sum / x.n, n: x.n, len };
    });
    out.bestMonth = bm;

    // ── best training week: a finished full week of a cycle (the server's career_weeks()), five or more days recorded ───
    let bw = null;
    if (hist && Array.isArray(hist.weeks)) hist.weeks.forEach(w => {
      if (!w || !isDay(w[0]) || !isDay(w[1]) || w[1] >= today) return;
      const x = win(w[0], w[1]);
      if (x.len === 7 && x.n >= MIN.weekRec && (!bw || x.avg > bw.avg)) bw = { from: w[0], to: w[1], avg: x.avg, n: x.n };
    });
    out.bestWeek = hist ? bw : null;
    out.hasHist = !!hist;

    // ── goal days: each day's own verdict, never from the typed number alone ─────────────────────────────
    const met = {};
    let known = false;
    if (hist) {
      const g = Number(hist.g) || 10000;
      hist.days.forEach(r => { if (r && isDay(r[0]) && r[0] <= today && typeof r[2] === 'number') { met[r[0]] = r[2] >= g; known = true; } });
      if (typeof input.metNow === 'function') {   // the days the phone can still change are judged by the phone's own engine
        const from = input.liveFrom || add(today, -4);
        for (let d = from; d <= today; d = add(d, 1)) { const m = input.metNow(d); if (typeof m === 'boolean') { met[d] = m; known = true; } }
      }
    }
    if (known) {
      const ds = Object.keys(met).sort(), start = ds[0];
      let total = 0, run = 0, bestRun = 0, bestRunEnd = null;
      const perMonth = {};
      for (let d = start; d <= today; d = add(d, 1)) {
        if (met[d]) { total++; run++; perMonth[monthOf(d)] = (perMonth[monthOf(d)] || 0) + 1; if (run > bestRun) { bestRun = run; bestRunEnd = d; } } else if (d !== today) run = 0;
        // today still open: an unmet today does not break the run that ended yesterday
      }
      // the run now: back from today when today is met, else from yesterday
      let now = 0, d = met[today] ? today : yesterday;
      while (d >= start && met[d]) { now++; d = add(d, -1); }
      let bmg = null;
      Object.keys(perMonth).sort().forEach(m => { if (!bmg || perMonth[m] > bmg.n) bmg = { month: m, n: perMonth[m] }; });
      out.goal = {
        from: start, total, best: bestRun, bestEnd: bestRunEnd, bestFrom: bestRunEnd ? add(bestRunEnd, -(bestRun - 1)) : null, now,
        monthBest: bmg, monthNow: perMonth[curMonth] || 0, firstDay: ds.find(x => met[x]) || null
      };
    } else out.goal = null;

    // ── the lifetime total of RECORDED steps ──────────────────────────────────────────────────────────────
    out.lifetime = days.length ? { steps: days.reduce((s, d) => s + rec[d], 0), days: days.length, from: first } : null;

    // ── trends: 7 days, four weeks, three months (each block needs half its days, else it is a gap, never a 0) ───
    const w4 = [], m3 = [];
    for (let k = 3; k >= 0; k--) { const b = win(add(today, -7 * (k + 1)), add(today, -1 - 7 * k)); w4.push(Object.assign({}, b, { avg: b.n >= MIN.w ? b.avg : null })); }
    for (let k = 2; k >= 0; k--) { const b = win(add(today, -30 * (k + 1)), add(today, -1 - 30 * k)); m3.push(Object.assign({}, b, { avg: b.n >= MIN.m30 ? b.avg : null })); }
    out.trends = {
      d7: { now: okAvg(d7, MIN.d7), prev: okAvg(p7, MIN.d7), delta: out.cmp.w7 }, w4, m3,
      w4d: w4[3].avg != null && w4[0].avg != null ? delta(w4[3], w4[0]) : null, m3d: m3[2].avg != null && m3[0].avg != null ? delta(m3[2], m3[0]) : null
    };

    // ── the same elapsed days of an unfinished month or week ─────────────────────────────────────────────
    const toDate = (from, prevFrom) => {
      const k = diff(from, yesterday) + 1;   // completed days elapsed
      if (k < 2 || k > 366) return null;
      const a = win(from, yesterday), b = win(prevFrom, add(prevFrom, k - 1));
      const need = Math.ceil(k / 2);
      return { k, from, now: a, prev: b, ok: a.n >= need && b.n >= need && a.n >= 2 && b.n >= 2, delta: a.n >= need && b.n >= need ? delta(a, b) : null };
    };
    const mFrom = curMonth + '-01', pm = addMonth(curMonth, -1);
    const mtd = toDate(mFrom, pm + '-01');
    out.monthToDate = mtd && mtd.k <= monthLen(pm) ? mtd : null;   // the month before must be as long as the days elapsed, or the periods are not equal
    out.weekToDate = input.weekStart && isDay(input.weekStart) && input.weekStart < today ? toDate(input.weekStart, add(input.weekStart, -7)) : null;

    // ── progress since starting coaching: the first 28 days against the latest 28 completed days ────────
    out.since = sinceOf(win, hist, first, today, yesterday);
    out.stats = stats(rec, days, today, d28);
    return out;
  }

  function sinceOf(win, hist, first, today, yesterday) {
    const L = win(add(yesterday, -27), yesterday);
    const cs = hist && isDay(hist.coach) ? hist.coach : null;
    if (!first) return { status: 'none', latest: L };
    let kind = 'coaching', reason = '', B = null, start = cs;
    if (cs) {
      B = win(cs, add(cs, 27));
      if (B.n < MIN.base) { kind = 'earliest'; reason = first > add(cs, 13) ? 'logged-late' : 'thin'; }   // late: the first two weeks of coaching hold no steps log at all
    } else { kind = 'earliest'; reason = 'no-date'; }
    if (kind === 'earliest') {   // the earliest 28 days that hold enough numbers, found by moving the window a week at a time
      B = null;
      for (let s = cs && first < cs ? cs : first; add(s, 27) < L.from; s = add(s, 7)) { const w = win(s, add(s, 27)); if (w.n >= MIN.base) { B = w; break; } }
      start = B ? B.from : null;
    }
    if (!B) {
      const tooSoon = !cs ? diff(first, yesterday) + 1 < 56 : diff(cs, yesterday) + 1 < 56;
      return { status: tooSoon ? 'soon' : 'thin', kind, reason, latest: L, base: win(start || first, add(start || first, 27)), startsOn: start };
    }
    if (B.to >= L.from) {   // the two periods would overlap
      return { status: 'soon', kind, reason, latest: L, base: B, availableOn: add(B.to, 29) };
    }
    if (L.n < MIN.base) return { status: 'thin-latest', kind, reason, latest: L, base: B };
    const abs = L.avg - B.avg;
    return { status: 'ok', kind, reason, base: B, latest: L, abs, pct: B.avg >= MIN.pct ? abs / B.avg * 100 : null, coachStart: cs };
  }

  // What the message after a reached goal compares today with: the completed days only.
  function stats(rec, days, today, d28) {
    const done = days.filter(d => d < today).map(d => rec[d]).sort((a, b) => a - b);
    const p90 = done.length >= MIN.exc ? done[Math.ceil(done.length * 0.9) - 1] : null;
    return { n: done.length, p90, avg28: d28.n >= 7 ? d28.avg : null, n28: d28.n };
  }

  // ONE message after the goal is reached, or null. Quiet by design: no message at all is a fine answer. `c`: { value (today so far), goal, done (the goal is reached),
  // r (compute() without today's own number inside the windows: compute() already excludes today), run (the run now, today counted) }.
  function motivation(c) {
    const r = c.r;
    if (!c.done || c.value == null || !r) return null;
    const v = c.value, goal = Number(c.goal) || 10000, bb = r.bestBefore, s = r.stats;
    if (bb) {
      if (v > bb.v) return { kind: 'record', value: v, prev: bb.v, prevDay: bb.d };
      if (v === bb.v) return { kind: 'tie', value: v, day: bb.d };
      const gap = bb.v - v;
      if (gap <= Math.min(2500, bb.v * 0.2) && v < 30000) return { kind: 'near', gap, best: bb.v };
    }
    if (s.avg28 != null && s.n >= MIN.d28 && v >= 1.5 * s.avg28 && v >= 1.25 * goal && (s.p90 == null || v >= s.p90)) return { kind: 'exceptional', value: v, avg: Math.round(s.avg28) };
    if (s.avg28 != null && v - s.avg28 >= Math.max(500, 0.05 * s.avg28)) return { kind: 'avg', diff: Math.round(v - s.avg28), avg: Math.round(s.avg28) };
    const run = Number(c.run) || 0;
    if (run >= 1) {
      const next = MILESTONES.find(m => m > run);
      if (next && next - run <= 7) return { kind: 'milestone', left: next - run, next, run };
    }
    return null;
  }

  // Which record moment, if any, this save is worth. `seen` is what the athlete has already been told: { day: { v, d } } or null (never set up).
  // The first time it is null the records are taken as they are, silently: nothing is celebrated for what was already true. A best day is celebrated once a
  // calendar day: a later, higher number the same day only moves the mark. A correction down and up again never repeats a moment (the mark only rises).
  function recordMoment(r, seen, today, done) {
    const bb = r.bestBefore, cur = r.todayV;
    const mark = r.bestDay ? { v: r.bestDay.v, d: r.bestDay.d } : null;
    if (!seen || !seen.day) return { pop: false, next: Object.assign({}, seen || {}, mark ? { day: mark } : {}), init: true };
    if (!done || !bb || cur == null || cur <= bb.v || cur <= seen.day.v) return { pop: false, next: seen };
    const sameDay = seen.day.d === today;
    return { pop: !sameDay, value: cur, prev: bb.v, next: Object.assign({}, seen, { day: { v: cur, d: today } }) };
  }

  // The two phones' marks: the higher number per kind wins (the cfg merge is newest-wins, which would hand an old mark back).
  function mergeSeen(a, b) {
    const o = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => { const x = o[k], y = b[k]; if (!x || (y && typeof y.v === 'number' && y.v > x.v)) o[k] = y; });
    return o;
  }

  const api = { compute, motivation, recordMoment, mergeSeen, add, diff, CEILING, MIN, MILESTONES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AASteps = api;
})(typeof window !== 'undefined' ? window : globalThis);
