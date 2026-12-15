/* ═══════════════════════════════════════════════════════════════════════════
   habits-core.js — THE HABIT ENGINE. One copy, read by program.html.

   THE ONE COPY. Edit this file by hand: it is the source of truth for the
   habits — the roster, the log, the verdict, the day streak, the backfill.
   It was cut out of AA Proof (habits.html) function by function while that app
   was being retired (2026-10-19); AA Proof was deleted on 2026-12-01 (Amir:
   "remove everything related to proof"), and this file now stands on its own.
   The server twin of the day's arithmetic is hab_xp() / career_observe_proof();
   scripts/check_xp_rules.py holds XP_RULES below equal to public.xp_rules.

   WHAT IT NEEDS from the page that loads it, as globals:
     CFG   the athlete's habit config  (<id>_hab_cfg), defaultCfg() shaped
     LOG   the athlete's habit log     (<id>_hab_log), { 'YYYY-MM-DD': { id: n } }
     UI    an object with a `day` field: the day being filled in, null for today
   It reads them and never writes them: saving, syncing and drawing belong to
   the app.

   WHAT IT IS NOT. No XP ladder, no badges, no quests, no board: the career's
   numbers are the server's (get_profile) and program.html already draws them.
   A day's weight is in here only because the verdict and the day streak are
   computed from it.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  // The page's own state. Set by habitsCoreBind() before anything else is called.
  let CFG = null, LOG = {}, UI = { day: null };

  let _rosterCache = null;

  const XP_RULES = {
    base: 300,              // XP for level 1 → 2 (one full day of habits)
    growth: 0.55,           // cost(n) = base × n^growth — higher = steeper climb
    completionBonus: 1.2,   // multiplier once a habit's target is met
    customXp: 25,           // per-completion value of an athlete-added habit
    // A day counts toward the day-streak at this % of the WEIGHT it could earn —
    // see dayParts(). 75, not 80, and the five points are load-bearing: the gate's
    // denominator on a rest day is the seven daily habits (250), so the worst
    // single miss is steps at 190/250 = 76%. At 80 that fails and steps quietly
    // becomes a second precondition alongside the session; at 75 the old promise
    // — "miss any one thing and the day still counts" — survives on every roster
    // on the board.
    //
    // ⚠️ RAISED BACK TO 80 (Amir, 2026-08-02: "I think 75% is very low. Make it
    // 80."). The paragraph above is the reasoning from when this went 80 → 75,
    // and it is now OUT OF DATE in the one way that matters: it predates the
    // GATE'S SECOND DOOR. dayQualifies() no longer asks the percentage alone —
    // `missing <= 1 && done > 0` passes a day that left at most one thing
    // undone, whatever the arithmetic says. So the exact failure this comment
    // was written to prevent (miss steps alone on a rest day and lose the day)
    // cannot happen at 80 either: one miss is one miss, and it goes through the
    // second door. What 80 actually tightens is the day that missed THREE
    // things by a little each — Amir's own Fri 31 Jul, 79% on partial credit
    // for steps, sleep and protein, which is precisely the day he looked at and
    // said the bar was too low. Do not "restore" 75 from the paragraph above
    // without re-reading dayQualifies() first.
    streakQualifyPct: 80,
    // The most a counter habit will accept in one day, as a multiple of its target
    // (steps 30,000 · water 24 · sleep 22.5h). Daily XP was always capped by
    // xpFor(), but a `total:` quest counts RAW UNITS — so without a ceiling one
    // tap-and-hold on the stepper logged 9,999,999 steps and cleared "50,000 steps
    // across the run" on the spot, on the board as well as on the phone. Raising
    // this above 5 makes the two steps quests one-day work again.
    dailyCap: 3,
    // Scoring runs in SEASONS. Only days on or after this date earn XP — for the
    // athlete's own level and for the leaderboards alike. The server is the
    // authority (public.seasons); this is the fallback used offline or before the
    // first fetch. Amir starts a new season with one SQL command — see XP_SYSTEM.md.
    seasonStart: '2026-07-26',
    seasonName: 'Pre-Season',
    // Per-completion value, ranked by health impact.
    weights: {
      strength: 100,
      steps:     60,
      sleep:     50,
      fuel:      40,
      water:     30,
      mobility:  30,
      breathe:   20,
      supps:     20
    }
  };

  const HABITS = [
    // The id stays 'strength' so nobody's history or XP is orphaned by the
    // rename. LOCKED: it cannot be ticked by hand — finishing a session in
    // program.html is the only thing that earns it. See lockedHint below.
    // ── Names are TASKS, not nouns ─────────────────────────────────────────
    // They used to be labels — WORKOUT, STEPS, WATER — which is what the thing
    // IS, not what the athlete has to do about it. A list of nouns reads as a
    // filing system; a list of instructions reads as a day's work, and the target
    // is in the name so the row states the job before you tap anything.
    //
    // The `id` never changes. Every log entry, every level and every leaderboard
    // row is keyed on it, so renaming is display-only and costs nobody a point.
    // `goal` is the second line, so it must NOT restate the name — on check-off
    // habits it now carries the coaching detail the name has no room for.
    { id:'strength', core:true, name:'🏋 Finish your session', short:'Session', code:'WO', kind:'check', target:1,     unit:'session', goal:'45 min · from your programme',   source:'From your programme', locked:true,
      lockedHint:'Finish any session in your programme and this ticks itself.',
      careerHint:'Finish a session in your programme and this ticks itself. The session pays the XP. This keeps your day streak.',
      freeHint:'Coached athletes earn this from their programme. It is the biggest habit on the list.' },
    { id:'steps', core:true,    name:'🚶 Walk 10,000 steps', short:'Steps',   code:'SP', kind:'count', target:10000, unit:'steps',   goal:'10,000 steps',                   source:'Enter daily', step:500 },
    { id:'sleep', core:true,    name:'🛏 Sleep 7.5+ hours', short:'Sleep',    code:'SL', kind:'count', target:7.5,   unit:'hours',   goal:'7.5 hours',                      source:'Enter daily', step:0.5, dec:1 },
    { id:'fuel', core:true,     name:'🍗 3 protein meals', short:'Protein', code:'FU', kind:'count', target:3,     unit:'meals',   goal:'3 meals, protein in each',       source:'Manual' },
    { id:'water', core:true,    name:'💧 Drink 8 glasses', short:'Water',     code:'WA', kind:'count', target:8,     unit:'glasses', goal:'8 glasses',                      source:'Manual' },
    { id:'mobility', name:'🧘 Stretch 10 minutes', short:'Stretch',  code:'MO', kind:'check', target:1,     unit:'session', goal:'Hips, ankles, T-spine',          source:'Manual' },
    { id:'breathe',  name:'💨 Breathe 10 minutes', short:'Breathe',  code:'BR', kind:'check', target:1,     unit:'session', goal:'Slow, about 6 breaths a minute',  source:'Manual' },
    { id:'supps',    name:'💊 Take your supplements', short:'Supps', code:'SU', kind:'check', target:1,   unit:'dose',    goal:'What Amir or your doctor said',  source:'Manual' }
  ];

  // ── WHAT COUNTS (2026-12-08, Amir: "im ok with your picks") ─────────────────
  // Athletes could not tell what counts as a glass, a protein meal or a night's
  // sleep: the only words were `goal`. Each habit now says it, ONCE, here, and
  // every screen reads it (the habits page and the start screen today; the
  // redesign's habit sheet, direction b of the board, when it is built). The
  // targets did NOT change: XP, the perfect day and every achievement read the
  // target, and a change there is forward only (D20). Only the meaning is written.
  //   line  one sentence: what one of it is
  //   yes   what counts            no   what does not
  //   u18 / u16  replace a field for a younger athlete (program.html picks by
  //   age, athleteUnder()): no supplement, protein shake or coffee is suggested
  //   to the young (trust fix 5).
  // Evidence and the three directions: Content/habits-what-counts/board.html.
  // Farsi: scripts/i18n/fa/54-what-counts.json (the habit list's تو).
  const COUNTS = {
    strength: { line: 'Any session in your programme, once you press Done.',
      yes: ['Stopped early? It still counts.', 'A Library workout that ticks your Session habit.'],
      no:  ['Tennis and padel: use Add activity. They add to your steps.'] },
    steps:    { line: 'The whole day’s number on your phone or watch.',
      yes: ['Every step today, morning to night.', 'Tennis, padel or any sport: use Add activity, and it adds its own steps.', 'Watch on while you played? Pick Yes, counted when you add it, so it counts once.'],
      no:  ['Typing your sport in as steps. It would count twice.'] },
    sleep:    { line: 'The hours you actually slept, not the hours in bed.',
      yes: ['Last night’s sleep goes on today.', 'Add today’s nap.', 'Use your watch’s number, or your best guess.'],
      no:  ['Time awake in bed, or on your phone.'],
      u16: { yes: ['Last night’s sleep goes on today.', 'Add today’s nap.', 'Use your watch’s number, or your best guess.', 'At your age, aim for 9 hours. 7.5 ticks it.'] } },
    fuel:     { line: 'A meal with a palm-sized serving of protein: about 20 g or more.',
      yes: ['A palm of chicken, meat or fish', '4 eggs', 'A bowl of Greek yoghurt (200 g)', 'A protein shake', 'A snack counts if it has as much.'],
      no:  ['Bread and cheese on its own', 'Rice with a stew that has little meat'],
      u18: { yes: ['A palm of chicken, meat or fish', '4 eggs', 'A bowl of Greek yoghurt (200 g)', 'A snack counts if it has as much.'] } },
    water:    { line: 'A glass is 250 ml. 8 glasses is 2 litres.',
      yes: ['Water, tea, coffee, milk, sparkling water', 'A 500 ml bottle is 2. Two small cups of tea are 1.', 'A sports drink at training'],
      no:  ['Soft drinks, juice, energy drinks. They have water, but too much sugar.'],
      u16: { yes: ['Water, milk, a little tea', 'A 500 ml bottle is 2. Two small cups of tea are 1.', 'A sports drink at training'],
             no:  ['Coffee and energy drinks', 'Soft drinks and juice. They have water, but too much sugar.'] } },
    mobility: { line: '10 minutes of stretching or mobility, apart from your session.',
      yes: ['Stretching, mobility drills, yoga, foam rolling', 'A Library mobility session (it ticks itself)'],
      no:  ['Your session’s warm-up. That belongs to the session.'] },
    breathe:  { line: '10 minutes of slow breathing, sitting or lying down: about 6 breaths a minute, out longer than in.',
      yes: ['Any time of day', 'A meditation app, if it guides slow breathing', 'A Library breathing session (it ticks itself)'],
      no:  ['A few deep breaths during training', 'Meditation with no breathing practice'] },
    supps:    { line: 'What Amir or your doctor told you to take, in that amount.',
      yes: ['Creatine, 3 to 5 g, if Amir told you to', 'Vitamin D, if a blood test showed it low'],
      no:  ['Something you picked up online or at the gym'],
      u18: { line: 'Only what your doctor gave you.', yes: [], no: ['Anything your doctor did not give you'] } }
  };
  HABITS.forEach(h => { if (COUNTS[h.id]) h.counts = COUNTS[h.id]; });

  const HABIT_HUES = {
    strength: ['#6C5CE7', '#EFECFB'],
    steps:    ['#FF8A5B', '#FFE9DF'],
    sleep:    ['#5B8DEF', '#E3ECFD'],
    fuel:     ['#2FAE66', '#DDF3E6'],   // gold until 2026-09-26
    water:    ['#3EC6E0', '#DFF4FA'],
    mobility: ['#C77DE0', '#F6E8FA'],
    breathe:  ['#F27DA8', '#FCE7EF'],
    supps:    ['#89C540', '#EDF6DC']
  };

  const HUE_CYCLE = Object.values(HABIT_HUES);

  const MAX_CUSTOM = 3;

  const BACKFILL_DAYS = 3;                                 // today plus this many days back

  const TKEY = () => fmtKey(today());

  const AKEY = () => (canLog(UI.day) ? UI.day : TKEY());   // the day being edited

  function today() { const d = new Date(); d.setHours(0,0,0,0); return d; }

  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

  function fmtKey(d) { return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }

  function parseKey(k) { return new Date(k + 'T00:00:00'); }

  function oldestLoggable() { return fmtKey(addDays(today(), -BACKFILL_DAYS)); }

  function canLog(dayKey) { return !!dayKey && dayKey <= TKEY() && dayKey >= oldestLoggable(); }

  function editingPast() { return AKEY() !== TKEY(); }

  function dayShort(k) {
    return k === TKEY() ? 'TODAY' : parseKey(k).toLocaleDateString('en-GB', { weekday:'short' }).toUpperCase();
  }

  function dayLong(k) {
    if (k === TKEY()) return 'today';
    if (k === fmtKey(addDays(today(), -1))) return 'yesterday';
    return parseKey(k).toLocaleDateString('en-GB', { weekday:'long' });
  }

  function customCount() { return ((CFG && CFG.custom) || []).length; }

  function customRoom()  { return Math.max(0, MAX_CUSTOM - customCount()); }

  function habitHue(h) {
    if (HABIT_HUES[h.id]) return HABIT_HUES[h.id];
    let n = 0; for (const ch of String(h.id)) n = (n * 31 + ch.codePointAt(0)) >>> 0;
    return HUE_CYCLE[n % HUE_CYCLE.length];
  }

  function splitEmoji(s) {
    const m = String(s || '').match(/^(\p{Extended_Pictographic}(?:[\uFE0F\u200D]\p{Extended_Pictographic}?|\uFE0F)*)\s*(.*)$/u);
    return m && m[2] ? [m[1], m[2]] : [null, String(s || '')];
  }

  function allHabits() {
    return HABITS.concat((CFG.custom || []).map(c => Object.assign({
      kind:'check', target:1, unit:'session', source:'Custom', code:(c.name||'??').slice(0,2).toUpperCase()
    }, c)));
  }

  function habitById(id) { return allHabits().find(h => h.id === id) || HABITS[0]; }

  function shortName(h) { return h.short || h.name; }

  function live() { return allHabits().filter(h => h.core || CFG.on[h.id] !== false); }

  function offHabits() { return allHabits().filter(h => !h.core && CFG.on[h.id] === false); }

  function addOnHabits() { return allHabits().filter(h => !h.core); }

  function lockedOnToday(h) {
    if (h.core) return false;
    const t = (CFG && CFG.roster) || [];
    if (!t.length) return false;
    let cur = t[0];
    for (let i = 0; i < t.length && t[i].from <= TKEY(); i++) cur = t[i];
    return cur.ids.indexOf(h.id) >= 0;
  }

  function firstLoggedDay() {
    const ks = Object.keys(LOG || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    return ks[0] || null;
  }

  function rosterHabits(ids) {
    if (!_rosterCache) _rosterCache = new Map();
    let hs = _rosterCache.get(ids);
    if (!hs) { hs = allHabits().filter(h => ids.indexOf(h.id) >= 0); _rosterCache.set(ids, hs); }
    return hs;
  }

  function rosterOn(dayKey) {
    const t = CFG && CFG.roster;
    if (!t || !t.length) return live();          // nothing stamped yet — behave as before
    let cur = t[0];                              // a day older than the timeline reads its first entry
    for (let i = 0; i < t.length && t[i].from <= dayKey; i++) cur = t[i];
    return rosterHabits(cur.ids);
  }

  function rosterAt(t, dayKey) {
    let cur = t[0];
    for (let i = 0; i < t.length && t[i].from <= dayKey; i++) cur = t[i];
    return cur.ids.slice();
  }

  function sameIds(a, b) { return a.length === b.length && a.every((v, i) => v === b[i]); }

  function rosterPut(t, from, ids) {
    const i = t.findIndex(e => e.from === from);
    if (i >= 0) t[i].ids = ids; else t.push({ from, ids });
    t.sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : 0));
  }

  function rosterDrop(t, from) {
    const i = t.findIndex(e => e.from === from);
    if (i >= 0) t.splice(i, 1);
  }

  function anchorRoster() {
    const t = CFG && CFG.roster;
    if (!t || !t.length) return;
    const first = firstLoggedDay();
    if (first && first < t[0].from) { t[0].from = first; _rosterCache = null; }
  }

  function stampRoster() {
    if (!CFG) return;
    const want = live().map(h => h.id).sort();
    const t = CFG.roster || (CFG.roster = []);
    // ⚠️ ONBOARDING DECIDES THE STARTING SET — nothing on that screen is a
    // "removal". The rule below dates removals to TOMORROW so nobody can switch a
    // habit off at 23:00 to erase a miss they already made; but the roster is
    // stamped before onboarding is ever seen (migrateOld() ends in saveCfg()),
    // so declining one of the suggestions on the first screen used to leave it
    // sitting on TODAY's roster. Day one was then scored against a habit the
    // athlete had explicitly said no to and could never have ticked.
    // Guarded on an empty log as well as the flag: no logged day at all is the
    // proof that there is no closed day here to re-judge, which is the only
    // thing the tomorrow rule exists to protect.
    if (!CFG.onboarded && !Object.keys(LOG).length) {
      CFG.roster = [{ from: TKEY(), ids: want }];
      _rosterCache = null;
      return;
    }
    // First stamp is dated from the first logged day, so an athlete who already
    // has history scores exactly as they did before any of this existed.
    if (!t.length) { t.push({ from: firstLoggedDay() || TKEY(), ids: want }); return; }

    const TK = TKEY(), TOM = fmtKey(addDays(today(), 1));
    const held = rosterAt(t, TK);
    // Today = what today already had, PLUS anything just switched on. Removals are
    // deliberately not applied here.
    const todayIds = held.slice();
    want.forEach(id => { if (todayIds.indexOf(id) < 0) todayIds.push(id); });
    todayIds.sort();

    rosterPut(t, TK, todayIds);
    // Tomorrow only needs an entry when it differs from today — i.e. when
    // something was removed. Switching it back on before midnight deletes that
    // entry again, so the timeline never fills with no-ops.
    if (sameIds(todayIds, want)) rosterDrop(t, TOM); else rosterPut(t, TOM, want);

    // Collapse any entry that says the same as the one before it.
    for (let i = t.length - 1; i > 0; i--) if (sameIds(t[i].ids, t[i - 1].ids)) t.splice(i, 1);
    _rosterCache = null;
  }

  function valOf(dayKey, id) { const d = LOG[dayKey]; return (d && typeof d[id] === 'number') ? d[id] : 0; }

  function isDone(h, dayKey) { return valOf(dayKey || TKEY(), h.id) >= h.target; }

  function fmtVal(h, v) { return h.dec ? Number(v).toFixed(h.dec) : Math.round(v).toLocaleString(); }

  function baseXp(h) {
    const w = XP_RULES.weights[h.id];
    return typeof w === 'number' ? w : XP_RULES.customXp;
  }

  function dayParts(dayKey, mode) {
    let done = 0, total = 0, missing = 0;
    rosterOn(dayKey).forEach(h => {
      const hit = isDone(h, dayKey), w = baseXp(h);
      if (mode === 'gate' && h.locked && !hit) return;
      total += w;
      if (hit) { done += w; return; }
      missing++;
      // PART OF A COUNTER IS PART OF THE JOB, in both modes now. 9,500 of
      // 10,000 steps is 95% of the job, not zero, whether the question is "did
      // this day qualify" (gate) or "what was this day worth" (score).
      if (h.target > 0) {
        const v = valOf(dayKey, h.id);
        if (v > 0) done += w * Math.min(1, v / h.target);
      }
    });
    return { done, total, missing };
  }

  function dayPct(dayKey)  { const p = dayParts(dayKey, 'score'); return p.total ? Math.round(p.done / p.total * 100) : 0; }

  function gatePct(dayKey) { const p = dayParts(dayKey, 'gate');  return p.total ? Math.round(p.done / p.total * 100) : 0; }

  // A perfect day is every habit but the session (Amir, 2026-12-07): the session pays its own XP, and a rest day the coach wrote
  // has to be able to be perfect, or THREE / SEVEN / TEN PERFECT DAYS and CLEAN SWEEP ask an athlete to train every day. From
  // PERFECT_SKIPS_SESSION_FROM on (D20: forward only); a day before it keeps the old rule, every habit on its list. A list that
  // holds only the session is never perfect. The server's career_habit_days() reads the same day from career_perfect_skip_from()
  // (supabase/stage151_trust_fixes.sql); scripts/check_xp_rules.py holds the two equal.
  const PERFECT_SKIPS_SESSION_FROM = '2026-12-08';
  function isPerfect(dayKey) {
    let hs = rosterOn(dayKey);
    if (dayKey >= PERFECT_SKIPS_SESSION_FROM) hs = hs.filter(h => h.id !== 'strength');
    return hs.length > 0 && hs.every(h => isDone(h, dayKey));
  }

  function gatePasses(done, total) {
    return total > 0 && Math.round(done * 100 / total) >= XP_RULES.streakQualifyPct;
  }

  function dayQualifies(dayKey) {
    const p = dayParts(dayKey, 'gate');
    if (!p.total) return false;
    if (gatePasses(p.done, p.total)) return true;
    return p.missing <= 1 && p.done > 0;
  }

  function lackOf(h, k) { return baseXp(h) * (1 - (h.target > 0 ? Math.min(1, valOf(k, h.id) / h.target) : 0)); }

  function dayToGo(k) {
    if (dayQualifies(k)) return 0;
    const p = dayParts(k, 'gate');
    const lack = rosterOn(k).filter(h => !h.locked && !isDone(h, k)).map(h => lackOf(h, k)).sort((a, b) => b - a);
    let have = p.done, missing = p.missing;
    for (let n = 1; n <= lack.length; n++) {
      have += lack[n - 1]; missing--;
      if (gatePasses(have, p.total) || (missing <= 1 && have > 0)) return n;
    }
    return Math.max(1, lack.length);
  }

  function verdictOf(k) {
    if (dayQualifies(k)) return { state: isPerfect(k) ? 'perfect' : 'on', n: 0 };
    return { state: 'togo', n: dayToGo(k) };
  }

  function dayStreakAt(dayKey) {
    let d = !dayQualifies(dayKey) ? addDays(parseKey(dayKey), -1) : parseKey(dayKey);
    let n = 0;
    while (dayQualifies(fmtKey(d))) { n++; d = addDays(d, -1); }
    return n;
  }

  function currentDayStreak() { return dayStreakAt(TKEY()); }

  // RUNS (2026-12-13; the phone had them from 2026-12-12, moved here so coach.html reads the same numbers). A habit's run is the days in a
  // row it was DONE on a day it was on the list, back from today when today is done, else from yesterday (today is still open); the session
  // has none (done on training days only). The best runs scan from the first logged day. One copy: program.html and coach.html call these.
  function habitDoneOn(h, k) { return rosterOn(k).some(x => x.id === h.id) && isDone(h, k); }
  function habitRun(id) {
    const h = allHabits().find(x => x.id === id);
    if (!h || h.locked) return 0;
    let d = habitDoneOn(h, TKEY()) ? today() : addDays(today(), -1), n = 0;
    while (n < 3660 && habitDoneOn(h, fmtKey(d))) { n++; d = addDays(d, -1); }
    return n;
  }
  function bestRunOf(test) {
    const first = firstLoggedDay(), t = TKEY();
    let best = 0, run = 0;
    if (first) for (let x = parseKey(first), i = 0; fmtKey(x) <= t && i < 3660; x = addDays(x, 1), i++) {
      if (test(fmtKey(x))) { run++; if (run > best) best = run; } else if (fmtKey(x) !== t) run = 0;
    }
    return best;
  }
  function habitBest(id) {
    const h = allHabits().find(x => x.id === id);
    if (!h || h.locked) return 0;
    return Math.max(bestRunOf(k => habitDoneOn(h, k)), habitRun(id));
  }
  function dayBest() { return Math.max(bestRunOf(dayQualifies), currentDayStreak()); }

  function defaultCfg() {
    // ⚠️ ADD-ONS START OFF. The five core habits are on regardless — live() honours
    // `core` and never reads this — so what this line actually decides is whether a
    // new athlete is opted INTO the add-ons before they have chosen anything.
    // They used to be, which sat badly against the rule the add-ons run on: once
    // one is on it COUNTS, and missing it costs the same as missing anything else.
    // An athlete tapping straight through onboarding was signed up to three habits
    // they had never agreed to and would be marked down for. Opt-in is the honest
    // default for something that can only cost you.
    // Existing athletes are unaffected: loadCfg() merges the saved `on` over this,
    // so every choice already made wins. It also means any add-on introduced in
    // future arrives OFF for everyone rather than silently starting to score.
    const on = {}; HABITS.forEach(h => on[h.id] = !!h.core);
    // `toured` is separate from `onboarded` on purpose: everyone who already has
    // the app skipped onboarding long ago, and the tour is the thing they never
    // got. Leaving it false by default means it offers itself once to them too.
    return { v:3, on, custom:[], onboarded:false, toured:false, installAsked:false, dark:false, seen:null, rulesSig:null,
             pass:{ owned:[], title:null, card:null },
             seenTiers:null, seenAch:null, seenPerfect:null, seenQuests:null, seenStreak:null,
             seenComeback:null, seenSeasons:null,
             // careerSeen: the day of the XP switch whose reveal ("Your career: level N") this athlete has
             // had, on any phone (kept through the cloud merge like `seen`). See checkLevelUps().
             careerSeen:null,
             // Phase 3 (the catalogue switch): seenAwards, every award id that has had its moment or was recorded without
             // one (union only, like seenAch); catalogueSeen, the switch day whose reveal this athlete has had; heldBefore,
             // Proof's own tiers and milestones as they stood at the switch (the "Earned before" lines). All three survive
             // the cloud merge. See checkCatalogueReveal().
             seenAwards:null, catalogueSeen:null, heldBefore:null,
             questPool:null, questRuns:null, seasons:null, seasonNames:null, sound:false, lbSeen:null,
             onBoard:false, boardName:null, notes:null, updatedAt:0,
             // Everyone is on the board (2026-09-12) — see autoJoinBoard().
             // boardSwept: the one-time sweep has run. boardNoticed: they have
             // met the on-screen notice saying they are on it.
             boardSwept:false, boardNoticed:true,
             // ON by default (Amir, 2026-09-05: "should be on for everyone
             // automatically ... they can turn it off") — and still unrelated to
             // everything else in here (Amir, 2026-09-03: "this is not in any way
             // related to other habits"). Weight earns no XP, sits in no roster,
             // and cannot move a day score — switching it on or off costs a point
             // either way, which is what makes defaulting it on safe.
             // `range` is just which tab of the chart they last looked at.
             // `touched` is true the moment the athlete taps the Settings switch
             // themselves, in EITHER direction — see migrateOld(), which uses it
             // to tell "never decided" from "decided", so a future default flip
             // can only ever move a stale default, never overwrite a real choice.
             // `seenNotice` gated the one-time disclosure banner on Today
             // (renderWtNotice()). The banner went with the rest of body weight on
             // 2026-09-12 and did not come across to program.html; the field stays
             // because every athlete's synced config carries it.
             wt:{ on:true, range:'30', allReads:false, touched:false, seenNotice:false },
             // Milestone tier open/closed, keyed by tier — missing key reads as
             // open. See msTierHeader().
             msOpen:null };
  }

  // ── The one way in ──────────────────────────────────────────────────────
  // The app hands over its three objects; everything above reads them live, so a
  // later CFG or LOG replacement (a cloud merge, a sign-out) only needs binding again.
  function habitsCoreBind(cfg, log, ui) {
    CFG = cfg; LOG = log; UI = ui || { day: null };
    _rosterCache = null;
  }

  root.AAHabits = {
    bind: habitsCoreBind,
    // the catalogue
    HABITS: HABITS, COUNTS: COUNTS, XP_RULES: XP_RULES, MAX_CUSTOM: MAX_CUSTOM, BACKFILL_DAYS: BACKFILL_DAYS, PERFECT_SKIPS_SESSION_FROM: PERFECT_SKIPS_SESSION_FROM,
    all: allHabits, byId: habitById, live: live, addOns: addOnHabits, off: offHabits,
    shortName: shortName, splitEmoji: splitEmoji, hue: habitHue, lockedOnToday: lockedOnToday,
    customCount: customCount, customRoom: customRoom,
    // dates and the window
    today: today, addDays: addDays, fmtKey: fmtKey, parseKey: parseKey, TKEY: TKEY, AKEY: AKEY,
    canLog: canLog, oldestLoggable: oldestLoggable, editingPast: editingPast,
    dayShort: dayShort, dayLong: dayLong,
    // the log
    valOf: valOf, isDone: isDone, fmtVal: fmtVal, firstLoggedDay: firstLoggedDay,
    // the roster timeline
    rosterOn: rosterOn, stampRoster: stampRoster, anchorRoster: anchorRoster,
    // the day
    dayParts: dayParts, dayPct: dayPct, isPerfect: isPerfect, dayQualifies: dayQualifies,
    dayToGo: dayToGo, verdict: verdictOf, dayStreakAt: dayStreakAt, dayStreak: currentDayStreak, habitRun: habitRun, habitBest: habitBest, dayBest: dayBest,
    // the config
    defaultCfg: defaultCfg,
  };
})(typeof window !== 'undefined' ? window : globalThis);
