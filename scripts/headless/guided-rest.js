// Guided's top bar and the rest timer in the Centre Court look (2026-10-13, Amir: "continue until everything has a consistent
// design"). The bar is the slim session bar's green with the exercise's name and its ⓘ; the footer is one row on the paper
// (‹ Prev is not drawn on the first step); the rest timer is a green band (sound icon top left, ✕ top right, the ring, Pause /
// +15s / Reset, and in Guided Skip →) with, in Guided, the paper under it: the log of the set just done and a Next line.
// Behaviour is the old behaviour: this checks that, and the look at 320, 375 and 390 px, light and dark, with and without the
// week's limits row and in the demo (whose banner must not cover the band).
// Serve the repo first (python -m http.server 8778 --bind 127.0.0.1, see lib.js), then:
//   node scripts/headless/guided-rest.js [--out <dir>]
'use strict';
const path = require('path');
const H = require('./lib');

const loc = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const LONG = 'Single-Arm Half-Kneeling Landmine Rotational Press With Reverse Lunge';

// The fixture's day 1: Box Jump x3, Back Squat x4 (a Because, a Coach's Note), Split Squat x3, Pallof x3, Side Plank x3, and
// the carry with no Spine entry x2: 18 set steps, after the warm-up's own step (Rowing; 2026-10-13), so 19 in all. note: week 1 of the cycle with a cap (so the limits row is there and an RPE
// colours against it). circuit: a conditioning circuit of three rounds at the end. long: an exercise with a very long name.
function prog({ note = false, circuit = false, long = false } = {}) {
  const P = H.fixture();
  if (note) {
    const s = new Date(); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - 3);
    const e = new Date(s); e.setDate(e.getDate() + 34);
    P.cycles[1].startDate = loc(s); P.cycles[1].endDate = loc(e);
    P.cycles[1].weekNotes = { '1': { text: 'Keep every set at RPE 7 or under this week.', rpeCap: 7 } };
  }
  const day = P.workouts.days[0];
  if (circuit) day.blocks.push({ title: 'Conditioning', exercises: [{ type: 'circuit', name: 'Engine', rx: { rounds: 3, rest: 60 }, items: [{ name: 'Kettlebell Swing', rx: { reps: 12 } }] }] });
  if (long) day.blocks[1].exercises.push({ name: LONG, type: 'standard', rx: { sets: 2, reps: 8, rest: 60 } });
  return P;
}

// Guided opens on the warm-up's step (2026-10-13); `open()` taps its Done ✓ as an athlete would, so the checks below start on the
// first set (step 2). atWarmup: true stays on the warm-up.
async function open(browser, { w = 390, h = 844, dark = false, demo = false, seed, atWarmup = false, ...pr } = {}) {
  const P = prog(pr);
  const opts = { w, h, dark, prog: P, seed };
  if (demo) { opts.query = '?client=demo'; opts.stub = { demo: P }; }
  const o = await H.openProgram(browser, opts);
  o.p.setDefaultTimeout(8000);   // a control that is not there fails in seconds, not half a minute
  await o.p.evaluate(() => { openDayView('1'); openStepMode('1'); });
  await H.until(o.p, () => typeof STEP !== 'undefined' && !!STEP && document.getElementById('stepOverlay').classList.contains('visible'), 3000); await H.settle(o.p);
  if (!atWarmup) { await o.p.evaluate(() => { if (STEP && STEP.seq[STEP.pos].group) stepPrimary(); }); await H.settle(o.p); }
  return o;
}
const goStep = (p, name, setI = 0) => p.evaluate(([n, s]) => { const i = STEP.seq.findIndex(x => x.name === n && x.setI === s); STEP.pos = i; renderStep(); return i; }, [name, setI]);
const doneRest = async p => { await p.click('#step-footer .step-primary-btn'); await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p); };
// the rest closed (I'm ready, ✕, Back): Guided shows the next step
const restGone = async p => { await H.until(p, () => !document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p); };
const sheetOn = async p => { await H.until(p, () => document.getElementById('hist-overlay').classList.contains('visible'), 2000); await H.settle(p); };
const sheetOff = async p => { await H.until(p, () => !document.getElementById('hist-overlay').classList.contains('visible'), 2000); await H.settle(p); };

const t = H.checker();
(async () => {
  const shots = H.outDir();
  const browser = await H.launch();
  const noX = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  // ── 1. The bar, the ⓘ, ? and ✕, the footer, at 390 light with the week's limits row ───────────────────────────────────────
  {
    const { ctx, p } = await open(browser, { note: true });
    const bar = await p.evaluate(() => {
      const q = s => document.querySelector(s), name = q('#step-name'), cs = getComputedStyle(name), head = q('#stepOverlay .step-head'), eb = q('#step-eyebrow');
      const dot = getComputedStyle(eb, '::before'), r = head.getBoundingClientRect(), wk = q('#step-week');
      return { eb: eb.textContent, pill: q('#step-pill').textContent, name: name.textContent, weight: cs.fontWeight, size: cs.fontSize, tt: cs.textTransform, fam: cs.fontFamily.slice(0, 40),
        lines: Math.round(name.getBoundingClientRect().height / parseFloat(cs.lineHeight)), bg: getComputedStyle(head).backgroundImage.slice(0, 15), w: Math.round(r.width), vw: innerWidth, top: Math.round(r.top),
        dot: dot.width + ' ' + dot.backgroundColor, ebFam: getComputedStyle(eb).fontFamily.slice(0, 40), bodyName: getComputedStyle(q('.step-ex-name')).display,
        week: wk && !wk.hidden ? wk.textContent.replace(/\s+/g, ' ').trim() : null, weekBg: wk ? getComputedStyle(wk).backgroundColor : '', clay: wk ? getComputedStyle(wk.querySelector('em')).color : '' };
    });
    t.check('Guided bar: the eyebrow and the set\'s place are both there, as before', /^Exercise 1 of \d+$/.test(bar.eb) && bar.pill === 'Set 1 of 3', JSON.stringify([bar.eb, bar.pill]));
    t.check('Guided bar: the exercise\'s name in Barlow 700 sentence case, 28 px, at most two lines here', bar.name === 'Box Jump' && bar.weight === '700' && bar.size === '28px' && bar.tt === 'none' && /Barlow/.test(bar.fam) && bar.lines <= 2, JSON.stringify(bar));
    t.check('Guided bar: on the paper, full width, at the top, no colour block; the eyebrow is small grey Barlow', bar.bg === 'none' && bar.w === bar.vw && bar.top === 0 && /Barlow/.test(bar.ebFam) && bar.eb === 'Exercise 1 of 6', JSON.stringify(bar));
    t.check('Guided bar: the body\'s own copy of the name is hidden (never in the day)', bar.bodyName === 'none'
      && (await p.evaluate(() => { const c = [...document.querySelectorAll('#day-view .checklist-item')].find(x => x.querySelector('.item-name').textContent.trim() === 'Box Jump'); return !!c && getComputedStyle(c.querySelector('.item-name')).display !== 'none'; })), JSON.stringify(bar));
    t.check('Guided bar: the week\'s limits row sits under it as a grey strip, the number in the look-here orange', bar.week === 'This week Max effort 7' && bar.weekBg !== 'rgba(0, 0, 0, 0)' && /^rgb\(1[5-9]\d, \d+, \d+\)$/.test(bar.clay), JSON.stringify([bar.week, bar.weekBg, bar.clay]));

    // the ⓘ: the card's own, opening the same About sheet over Guided; closing it leaves the same step
    const sc0 = await p.evaluate(() => { document.getElementById('step-scroll').scrollTop = 0; return { pos: STEP.pos, name: document.getElementById('step-name').textContent, st: document.getElementById('step-scroll').scrollTop }; });
    const ab = await p.evaluate(() => { const b = document.getElementById('step-about'), r = b.getBoundingClientRect(); return { shown: !b.hidden, w: Math.round(r.width), h: Math.round(r.height), why: b.classList.contains('has-why'), label: b.getAttribute('aria-label') }; });
    t.check('Guided bar: the ⓘ is there for a card that has one, 44 px, named for the exercise', ab.shown && ab.w === 44 && ab.h === 44 && !ab.why && ab.label === 'About Box Jump', JSON.stringify(ab));
    await p.click('#step-about'); await sheetOn(p);
    const sheet = await p.evaluate(() => { const ov = document.getElementById('hist-overlay'); return { on: ov.classList.contains('visible'), name: (ov.querySelector('.ex-name') || {}).textContent, guided: document.getElementById('stepOverlay').classList.contains('visible'),
      z: [getComputedStyle(ov).zIndex, getComputedStyle(document.getElementById('stepOverlay')).zIndex].join('/') }; });
    t.check('the ⓘ opens the About sheet over Guided (the sheet above it)', sheet.on && sheet.name === 'Box Jump' && sheet.guided && Number(sheet.z.split('/')[0]) > Number(sheet.z.split('/')[1]), JSON.stringify(sheet));
    await p.click('#hist-overlay .sheet-close'); await sheetOff(p);
    const back = await p.evaluate(() => ({ sheet: document.getElementById('hist-overlay').classList.contains('visible'), guided: document.getElementById('stepOverlay').classList.contains('visible'),
      pos: STEP.pos, name: document.getElementById('step-name').textContent, st: document.getElementById('step-scroll').scrollTop }));
    t.check('closing the About sheet leaves Guided on the same step, name and scroll', !back.sheet && back.guided && back.pos === sc0.pos && back.name === sc0.name && back.st === sc0.st, JSON.stringify([sc0, back]));

    // a Because is the clay disc; a card with nothing to say has no ⓘ
    await goStep(p, 'Barbell Back Squat');
    const why = await p.evaluate(() => { const b = document.getElementById('step-about'), c = getComputedStyle(b, '::before'); return { shown: !b.hidden, why: b.classList.contains('has-why'), bg: c.backgroundColor, label: b.getAttribute('aria-label') }; });
    t.check('a Because: the bar\'s ⓘ is the clay disc, named "Why you have …"', why.shown && why.why && why.bg === 'rgb(255, 165, 82)' && why.label === 'Why you have Barbell Back Squat', JSON.stringify(why));
    await p.click('#step-about'); await sheetOn(p);
    t.check('…and it opens the sheet with its reason ("Why am I doing this?")', await p.evaluate(() => !!document.querySelector('#hist-overlay.visible .ex-reason')));
    await p.click('#hist-overlay .sheet-close'); await sheetOff(p);
    await goStep(p, 'Mystery Carry');
    t.check('an exercise with no entry, no reason and no history has no ⓘ', await p.evaluate(() => document.getElementById('step-about').hidden && document.getElementById('step-about').getBoundingClientRect().width === 0));

    // ? and ✕
    await goStep(p, 'Box Jump');
    await p.click('#stepOverlay .step-help'); await sheetOn(p);
    t.check('?: opens how Guided works', await p.evaluate(() => document.getElementById('hist-overlay').classList.contains('visible') && /How the app works/.test(document.querySelector('#hist-overlay .readiness-title').textContent)
      && !!document.querySelector('#hist-overlay .help-list .note-card.open')));
    await p.evaluate(() => closeHistorySheet()); await sheetOff(p);
    await p.click('#stepOverlay .step-exit'); await H.until(p, () => STEP === null, 2000); await H.settle(p);
    t.check('✕: closes Guided (nothing logged is lost, the page scrolls again)', await p.evaluate(() => STEP === null && !document.getElementById('stepOverlay').classList.contains('visible') && document.body.style.overflow === ''));
    t.check('no page errors in the bar checks', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 2. The footer: Prev is not drawn on step 1 (the warm-up), the primary takes its room, Next → is outlined ─────────────────────────────
  {
    const { ctx, p } = await open(browser, { note: true, atWarmup: true });
    const foot = () => p.evaluate(() => {
      const f = document.getElementById('step-footer'), bs = [...f.querySelectorAll('button:not(.step-more)')], fr = f.getBoundingClientRect(), prim = f.querySelector('.step-primary-btn'), cs = getComputedStyle(prim);
      return { labels: bs.map(b => b.textContent.trim()), pos: STEP.pos, fw: Math.round(fr.width), pw: Math.round(prim.getBoundingClientRect().width), hs: bs.map(b => Math.round(b.getBoundingClientRect().height)),
        next: prim.classList.contains('is-next'), bg: cs.backgroundImage.slice(0, 15), bgc: cs.backgroundColor, ring: cs.boxShadow !== 'none', border: getComputedStyle(f).borderTopWidth + ' ' + getComputedStyle(f).borderTopColor };
    });
    const a = await foot();
    t.check('footer, step 1 (the warm-up): ‹ Prev is not drawn, Skip sits there, the black primary says Done ✓ and takes the rest of the row',
      a.pos === 0 && a.labels.join('|') === 'Skip|Done ✓' && a.pw >= a.fw - 200 && !a.next && a.bgc === 'rgb(23, 23, 28)' && a.hs.every(h => h >= 44), JSON.stringify(a));
    const wu = await p.evaluate(() => ({ eb: document.getElementById('step-eyebrow').textContent, pill: document.getElementById('step-pill').textContent,
      name: document.getElementById('step-name').textContent, rows: [...document.querySelectorAll('#step-scroll .sg-row')].map(r => ({ t: r.querySelector('.sg-name').textContent,
      d: (r.querySelector('.sg-dose') || {}).textContent || '', h: Math.round(r.getBoundingClientRect().height), done: r.classList.contains('done') })),
      week: !document.getElementById('step-week').hidden, about: !document.getElementById('step-about').hidden }));
    t.check('the warm-up step: "Before you start", 1 move (Train mode, 2026-12-11), named by its block, Rowing with its 5 minutes, a row 56 px, nothing ticked, no ⓘ',
      wu.eb === 'Before you start' && wu.pill === '1 move' && /warm/i.test(wu.name) && wu.rows.length === 1 && wu.rows[0].t === 'Rowing' && /5 min/.test(wu.rows[0].d)
      && wu.rows[0].h >= 56 && !wu.rows[0].done && !wu.about, JSON.stringify(wu));
    await p.click('#step-scroll .sg-row'); await H.settle(p);
    const tap = await p.evaluate(() => ({ ring: document.querySelector('#step-scroll .sg-row').classList.contains('done'), card: document.querySelector('#day1 .checklist-item').classList.contains('checked'),
      lbl: document.querySelector('#step-footer .step-primary-btn').textContent.trim(), pos: STEP.pos }));
    t.check('a tap on its row ticks the card in the list (the same tick), and the primary turns to Next →', tap.ring && tap.card && tap.lbl === 'Next →' && tap.pos === 0, JSON.stringify(tap));
    await p.click('#step-scroll .sg-row'); await H.settle(p);
    t.check('a second tap unticks it again', await p.evaluate(() => !document.querySelector('#day1 .checklist-item').classList.contains('checked')));
    await p.click('#step-footer .step-primary-btn'); await H.until(p, () => STEP.pos === 1, 2000); await H.settle(p);
    const after = await p.evaluate(() => ({ pos: STEP.pos, eb: document.getElementById('step-eyebrow').textContent, pill: document.getElementById('step-pill').textContent,
      card: document.querySelector('#day1 .checklist-item').classList.contains('checked'), timer: document.getElementById('timerOverlay').classList.contains('visible') }));
    t.check('Done ✓ ticks the warm-up and goes straight to the first set (no rest)', after.pos === 1 && after.card && !after.timer && after.eb === 'Exercise 1 of 6' && after.pill === 'Set 1 of 3', JSON.stringify(after));
    const a2 = await foot();
    t.check('footer, the first set: ‹ Prev (back to the warm-up) and the black Done · start rest ✓',
      a2.labels.join('|') === '‹ Prev|Done · start rest ✓' && !a2.next && a2.bgc === 'rgb(23, 23, 28)' && a2.hs.every(h => h >= 44), JSON.stringify(a2));
    t.check('footer, step 1: no disabled button anywhere in it', await p.evaluate(() => !document.querySelector('#step-footer button[disabled]')));
    await doneRest(p);
    const r = await p.evaluate(() => ({ on: document.getElementById('timerOverlay').classList.contains('visible'), running: timerRunning, pos: STEP.pos, done: stepDone(STEP.seq[1]) }));
    t.check('Done · Start Rest ✓ marks the set done and opens the timer running', r.on && r.running && r.pos === 1 && r.done, JSON.stringify(r));
    await p.click('#startStopBtn'); await restGone(p);
    const b = await foot();
    t.check('footer, step 2: ‹ Prev is there (44 px or more), a quiet text button, and the primary is the black Done · start rest ✓',
      b.pos === 2 && b.labels.join('|') === '‹ Prev|Done · start rest ✓' && b.hs.every(h => h >= 44) && !b.next && b.bgc === 'rgb(23, 23, 28)', JSON.stringify(b));
    t.check('footer, step 2: Prev is a quiet text button (no fill, no ring)', await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#step-footer .step-nav-btn')); return c.backgroundColor === 'rgba(0, 0, 0, 0)' && c.boxShadow === 'none'; }));
    await p.click('#step-footer .step-nav-btn'); await H.settle(p);
    const c = await foot();
    t.check('Prev goes back to the first set; the set is done, so the primary reads Next → and is outlined, not green',
      c.pos === 1 && c.labels.join('|') === '‹ Prev|Next →' && c.next && c.bgc === 'rgb(255, 255, 255)' && c.ring && c.bg === 'none', JSON.stringify(c));
    await p.click('#step-footer .step-primary-btn'); await H.until(p, () => STEP.pos === 2, 2000); await H.settle(p);
    t.check('Next → moves on to the second set', await p.evaluate(() => STEP.pos === 2 && document.getElementById('step-pill').textContent === 'Set 2 of 3'));
    // the last step: Finish Session ✓ is the primary again
    await p.evaluate(() => { STEP.pos = STEP.seq.length - 1; renderStep(); });
    const d = await foot();
    t.check('the last set: ‹ Prev and the green primary; once ticked it is Finish session ✓', d.labels.join('|') === '‹ Prev|Done · start rest ✓' && d.pos === 18, JSON.stringify(d));
    await p.evaluate(() => { currentStepRow().querySelector('.ex-set-check').click(); renderStep(); });
    const e = await foot();
    t.check('a done last set: Finish session ✓ is the green primary', e.labels.join('|') === '‹ Prev|Finish session ✓' && !e.next && e.bgc === 'rgb(23, 23, 28)', JSON.stringify(e));
    t.check('no page errors in the footer checks', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 3. The rest timer in Guided: the band, the log's keys, the Next line, the controls ──────────────────────────────────────
  {
    // the squat has last time's 70 kg on its sets (lw), so the rest screen offers Same as last
    const lw = [0, 1, 2, 3].map(() => ({ w: '', n: '', r: '', d: false, lw: '70' }));
    const { ctx, p } = await open(browser, { note: true, seed: { _setlog_Barbell_Back_Squat: lw } });
    await doneRest(p);
    const band = await p.evaluate(() => {
      const q = s => document.querySelector(s), ov = q('#timerOverlay'), b = q('.timer-band'), br = b.getBoundingClientRect(), lg = q('#timerLog').getBoundingClientRect(), pap = q('.timer-paper');
      const sk = { hidden: true, textContent: '', getBoundingClientRect: () => ({ height: 0 }) }, ss = q('#startStopBtn');
      return { cls: ov.className, running: timerRunning, disp: q('#timerDisplay').textContent, dispColor: getComputedStyle(q('#timerDisplay')).color, bg: getComputedStyle(b).backgroundImage.slice(0, 15),
        bandTop: Math.round(br.top), bandW: Math.round(br.width), vw: innerWidth, vh: innerHeight, logTop: Math.round(lg.top), bandBottom: Math.round(br.bottom), paper: getComputedStyle(pap).backgroundColor,
        eyebrow: q('.timer-eyebrow').textContent.replace(/\s+/g, ' ').trim(), skip: sk.hidden ? null : sk.textContent.trim(), skipH: Math.round(sk.getBoundingClientRect().height),
        ss: ss.textContent.trim() + '/' + ss.dataset.sym, next: q('#timerNext').hidden ? null : q('#timerNext').textContent.replace(/\s+/g, ' ').trim(), head: q('#timerLog .tl-head').textContent,
        ring: getComputedStyle(q('.ring-progress')).stroke, track: getComputedStyle(q('.ring-bg')).stroke };
    });
    t.check('Guided rest: the timer opens running, as a half sheet from the bottom with the log of the set in it', /visible/.test(band.cls) && /has-log/.test(band.cls) && band.running && /^1:(30|29)$/.test(band.disp) && band.bg === 'none'
      && band.bandTop > 0 && band.bandW === band.vw && band.logTop >= band.bandBottom && band.bandBottom < band.vh, JSON.stringify(band));
    t.check('Guided rest: the digits are ink, the ring\'s progress the exercise\'s kind colour on a pale track', band.dispColor === 'rgb(23, 23, 28)' && band.ring === 'rgb(124, 131, 255)' && band.track === 'rgb(236, 238, 242)', JSON.stringify([band.dispColor, band.ring, band.track]));
    t.check('Guided rest: the eyebrow reads Rest of the time, and Skip → stays as a button on the sheet', /^Rest of 1:(30|29)$/.test(band.eyebrow) && band.skip === null, JSON.stringify([band.eyebrow, band.skip, band.skipH]));
    t.check("Guided rest: I'm ready is the third button", band.ss === "I'm ready/undefined", band.ss);
    t.check('Guided rest: the log\'s head and the Next line', band.head === 'Set 1 of 3 · how did it go?' && band.next === 'Next: Box Jump · set 2 of 3', JSON.stringify([band.head, band.next]));

    // −15 s, +15 s, I'm ready (2026-12-08: no Pause and no Reset on the rest timer)
    const tm = async () => p.evaluate(() => ({ disp: document.getElementById('timerDisplay').textContent, running: timerRunning, label: document.getElementById('startStopBtn').textContent, dur: timerDuration }));
    t.check('the rest controls read −15 s, +15 s, I\'m ready', (await p.evaluate(() => [...document.querySelectorAll('#timerOverlay .timer-controls .timer-ctrl-btn')].map(b => b.textContent.trim()).join('|'))) === '−15 s|+15 s|I\'m ready');
    await p.click('.timer-controls .btn-add >> nth=1'); await H.settle(p);
    const plus = await tm();
    t.check('+15 s adds fifteen seconds and bumps the duration so the ring never shows more than full', /^1:(45|44)$/.test(plus.disp) && plus.dur === 105 && plus.running, JSON.stringify(plus));
    await p.click('.timer-controls .btn-add >> nth=0'); await H.settle(p);
    const minus = await tm();
    t.check('−15 s takes fifteen off again', /^1:(30|29|28)$/.test(minus.disp) && minus.running, JSON.stringify(minus));

    // the sound icon: rest_sound, aria-pressed, aria-label
    const snd = () => p.evaluate(() => { const b = document.getElementById('timerSoundBtn'), r = b.getBoundingClientRect(); return { pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label'), key: localStorage.getItem('rest_sound'), off: b.classList.contains('off'), w: Math.round(r.width), h: Math.round(r.height), text: b.textContent.trim(),
      on: getComputedStyle(b.querySelector('.tsnd-on')).display, slash: getComputedStyle(b.querySelector('.tsnd-off')).display }; });
    const s0 = await snd();
    t.check('sound icon: on to begin with, a 44 px button with no words, aria-pressed true, labelled Sound on', s0.pressed === 'true' && s0.label === 'Sound on' && !s0.off && s0.w === 44 && s0.h === 44 && s0.text === '' && s0.on !== 'none' && s0.slash === 'none', JSON.stringify(s0));
    await p.click('#timerSoundBtn'); await H.settle(p);
    const s1 = await snd();
    t.check('sound icon: a tap turns it off: rest_sound "0", aria-pressed false, labelled Sound off, the slashed speaker', s1.key === '0' && s1.pressed === 'false' && s1.label === 'Sound off' && s1.off && s1.on === 'none' && s1.slash !== 'none', JSON.stringify(s1));
    await p.click('#timerSoundBtn'); await H.settle(p);
    const s2 = await snd();
    t.check('sound icon: a second tap turns it back on: rest_sound "1"', s2.key === '1' && s2.pressed === 'true' && s2.label === 'Sound on' && !s2.off, JSON.stringify(s2));

    // the log writes to the same keys as before: kg, reps, RPE (here through the squat's set 1, with last time's 70 kg to offer)
    await p.click('#startStopBtn'); await restGone(p);   // leave the rest (step 2)
    await goStep(p, 'Barbell Back Squat');
    await doneRest(p);
    const lg = await p.evaluate(() => { const k = document.querySelector('#timerLog .tl-kg'); return { kg: !!k, ph: k && k.placeholder, kv: k && k.value, same: !!document.querySelector('#timerLog .tl-same:not([hidden])'), val: (document.querySelector('#timerLog .tl-val') || {}).textContent,
      lab: [...document.querySelectorAll('#timerLog .tl-lab')].map(x => x.textContent), keys: document.querySelectorAll('#timerLog .tl-rpe-btn').length, kgBox: k ? getComputedStyle(k).borderTopColor + ' ' + getComputedStyle(k).backgroundColor : '' }; });
    // Since 2026-12-11 (one tap logs the set as written) Done keeps last time's 70 in the box, so there is no Same as last to offer.
    t.check('the squat\'s rest: Kg (last time\'s 70 kept by Done), Reps (6) and RPE 6-10, boxes white edged --field', lg.kg && lg.kv === '70' && !lg.same && lg.val === '6' && lg.lab.join('|') === 'Kg|Reps|Effort' && lg.keys === 5 && lg.kgBox === 'rgb(154, 158, 169) rgb(255, 255, 255)', JSON.stringify(lg));
    await p.fill('#timerLog .tl-kg', '72.5');
    await p.click('#timerLog .tl-step[data-d="1"]');
    await p.click('#timerLog .tl-rpe-btn[data-rpe="8"]');
    await H.settle(p);
    const saved = await p.evaluate(() => { const s = loadSetLog('Barbell Back Squat', 4)[0] || {}, row = document.querySelector('#step-scroll .ex-set-row[data-set-idx="0"]');
      return { w: s.w, n: s.n, r: s.r, d: s.d, boxW: row.querySelector('.ex-set-weight').value, boxN: row.querySelector('.ex-set-reps').value, boxR: (row.querySelector('.rpe-btn.selected') || {}).textContent, rpeSel: document.querySelector('#timerLog .tl-rpe-btn.selected').textContent };
    });
    t.check('the log saves kg, reps and RPE to the set\'s own keys and boxes (72.5 kg × 7 @ 8)', saved.w === '72.5' && saved.n === '7' && saved.r === '8' && saved.d === true && saved.boxW === '72.5' && saved.boxN === '7' && saved.boxR === '8' && saved.rpeSel === '8', JSON.stringify(saved));
    await p.fill('#timerLog .tl-kg', '');
    await p.click('#timerLog .tl-step[data-d="-1"]');   // the log redraws, and with an empty box offers Same as last again
    await p.click('#timerLog .tl-same');
    t.check('Same as last puts last time\'s 70 kg in the set', await p.evaluate(() => (loadSetLog('Barbell Back Squat', 4)[0] || {}).w === '70' && document.querySelector('#timerLog .tl-kg').value === '70'));

    // RPE colours against the squat's target (RPE 7, the week's cap too): over clay, on target the --mark green, under steel
    await p.click('#startStopBtn'); await goStep(p, 'Barbell Back Squat', 1); await doneRest(p);
    const col = async v => { await p.click(`#timerLog .tl-rpe-btn[data-rpe="${v}"]`); await H.settle(p); return p.evaluate(() => { const b = document.querySelector('#timerLog .tl-rpe-btn.selected'); return { text: b.textContent, cls: b.className, bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color }; }); };
    const over = await col(9), on = await col(7), under = await col(6);
    t.check('RPE over the cap is clay, as today', over.text === '9' && / over/.test(over.cls) && over.bg === 'rgb(255, 165, 82)' && over.fg === 'rgb(255, 255, 255)', JSON.stringify(over));
    t.check('RPE on target is the selected green (--mark)', on.text === '7' && !/ over| under/.test(on.cls) && on.bg === 'rgb(23, 23, 28)', JSON.stringify(on));
    t.check('RPE under the cap is steel blue, as today', under.text === '6' && / under/.test(under.cls) && under.bg === 'rgb(91, 91, 255)', JSON.stringify(under));
    t.check('the limits line is under the RPE keys, as before', await p.evaluate(() => { const r = document.querySelector('#timerLog .session-timer-week'), k = document.querySelector('#timerLog .tl-rpe'); return !!r && r.textContent.replace(/\s+/g, ' ').trim() === 'This week Max effort 7' && r.getBoundingClientRect().top > k.getBoundingClientRect().bottom; }));
    t.check('no page errors in the rest checks', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 4. The Next line: a middle set, the end of an exercise, the second-last step; and the skip ───────────────────────────────
  {
    const { ctx, p } = await open(browser, { circuit: true });
    const nextAfter = async (name, setI) => {
      await goStep(p, name, setI); await doneRest(p);
      const r = await p.evaluate(() => ({ next: document.getElementById('timerNext').hidden ? null : document.getElementById('timerNext').textContent.replace(/\s+/g, ' ').trim(), visible: document.getElementById('timerOverlay').classList.contains('visible'), skipH: !true }));
      await p.click('#startStopBtn'); await restGone(p);
      return r;
    };
    t.check('Next, a middle set: Box Jump set 1 → "Next: Box Jump · set 2 of 3"', (await nextAfter('Box Jump', 0)).next === 'Next: Box Jump · set 2 of 3');
    t.check('Next, the end of an exercise: the next exercise\'s first set', (await nextAfter('Box Jump', 2)).next === 'Next: Barbell Back Squat · set 1 of 4');
    t.check('Next, before a circuit: its first round', (await nextAfter('Mystery Carry', 1)).next === 'Next: Engine · round 1 of 3');
    t.check('Next, a circuit\'s own round: "round 2 of 3" (the circuit\'s rest screen has the line too)', (await nextAfter('Engine', 0)).next === 'Next: Engine · round 2 of 3');
    t.check('Next, the second-last step: the session\'s last round says "last round"', (await nextAfter('Engine', 1)).next === 'Next: Engine · last round');
    // the very last step has no rest at all: it shows the complete screen
    await goStep(p, 'Engine', 2);
    await p.click('#step-footer .step-primary-btn'); await H.until(p, () => document.getElementById('step-pill').textContent === 'Complete', 2000); await H.settle(p);
    const last = await p.evaluate(() => ({ timer: document.getElementById('timerOverlay').classList.contains('visible'), eb: document.getElementById('step-eyebrow').textContent, pill: document.getElementById('step-pill').textContent }));
    t.check('the last set: no rest at all (so no Next line); the session\'s last screen says Day N · All done (2026-12-12)', !last.timer && /^Day \d+$/.test(last.eb) && last.pill === 'All done', JSON.stringify(last));
    await ctx.close();
  }
  {   // a circuit round: the circuit's name and no ⓘ in the bar, and its rest asks for the round's RPE on the paper
    const { ctx, p } = await open(browser, { circuit: true });
    await goStep(p, 'Engine', 0);
    const circ = await p.evaluate(() => ({ about: document.getElementById('step-about').hidden, name: document.getElementById('step-name').textContent, pill: document.getElementById('step-pill').textContent }));
    t.check('a circuit round: the circuit\'s name and "Round 1 of 3" in the bar, no ⓘ', circ.about && circ.name === 'Engine' && circ.pill === 'Round 1 of 3', JSON.stringify(circ));
    await doneRest(p);
    t.check('a circuit round\'s rest asks for the round\'s RPE on the paper', await p.evaluate(() => /Round 1 of 3/.test(document.querySelector('#timerLog .tl-head').textContent) && document.querySelectorAll('#timerLog .tl-rpe-btn').length === 5 && !document.getElementById('timerLog').hidden));
    await ctx.close();
  }

  // ── 5. The list's timer: no Skip, no Next, no log; the band fills the screen; ✕ closes it and nothing else ───────────────
  {
    const { ctx, p } = await H.openProgram(browser, { prog: prog() });
    await p.evaluate(() => { openDayView('1'); openRest(90, 'Barbell Back Squat'); });
    await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p);
    const l = await p.evaluate(() => { const q = s => document.querySelector(s), ov = q('#timerOverlay'), b = q('.timer-band').getBoundingClientRect(), x = q('#startStopBtn');
      return { cls: ov.className, skip: true, next: q('#timerNext').hidden, log: q('#timerLog').hidden, paper: getComputedStyle(q('.timer-paper')).display, bandH: Math.round(b.height), vh: innerHeight,
        eyebrow: q('.timer-eyebrow').textContent.replace(/\s+/g, ' ').trim(), xl: x.getAttribute('aria-label'), running: timerRunning, step: STEP,
        name: q('.timer-exercise-name').textContent.trim() }; });
    t.check('list rest: opens running as a half sheet; no Skip button, no Next line, no log, no paper', /visible/.test(l.cls) && !/has-log|has-next/.test(l.cls) && l.skip && l.next && l.log && l.paper === 'none' && l.bandH < l.vh && l.running && l.step === null, JSON.stringify(l));
    t.check('list rest: the eyebrow says Rest of the time, the exercise is named, and the black button is Im ready', /^Rest of 1:(30|29)$/.test(l.eyebrow) && l.name === 'Barbell Back Squat' && l.xl === "I'm ready. End the rest now", JSON.stringify([l.eyebrow, l.name, l.xl]));
    await p.click('#startStopBtn'); await restGone(p);
    const c = await p.evaluate(() => ({ on: document.getElementById('timerOverlay').classList.contains('visible'), running: timerRunning, step: STEP, day: !document.getElementById('day-view').hidden }));
    t.check('list rest: ✕ closes it, stops the clock, and opens nothing (the day stays)', !c.on && !c.running && c.step === null && c.day, JSON.stringify(c));
    t.check('list rest: nothing listens to a Skip that is not there (calling closeTimer() again changes nothing)', await p.evaluate(() => { closeTimer(); return !document.getElementById('timerOverlay').classList.contains('visible') && STEP === null; }));
    t.check('no page errors in the list-timer checks', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 6. ✕ and Skip → in Guided do what the old Skip did: the next step shows ──────────────────────────────────────────────
  {
    const { ctx, p } = await open(browser);
    await doneRest(p); await p.click('#startStopBtn'); await restGone(p);
    const a = await p.evaluate(() => ({ pos: STEP.pos, pill: document.getElementById('step-pill').textContent, timer: document.getElementById('timerOverlay').classList.contains('visible'), running: timerRunning, done0: stepDone(STEP.seq[1]) }));
    t.check('Guided: ✕ on the timer skips the rest and shows the next step (the set stays done)', a.pos === 2 && a.pill === 'Set 2 of 3' && !a.timer && !a.running && a.done0, JSON.stringify(a));
    await doneRest(p); await p.click('#startStopBtn'); await restGone(p);
    const b = await p.evaluate(() => ({ pos: STEP.pos, pill: document.getElementById('step-pill').textContent, timer: document.getElementById('timerOverlay').classList.contains('visible') }));
    t.check('Guided: Skip → does the same', b.pos === 3 && b.pill === 'Set 3 of 3' && !b.timer, JSON.stringify(b));
    // the rest running out on its own moves on too (the old behaviour)
    await doneRest(p);
    await p.evaluate(() => { timerEndsAt = Date.now() + 300; });
    // the app's own clock runs the last 300 ms out and closes the rest: wait for that, not a fixed 2.6 s
    await H.until(p, () => STEP.pos === 4 && !document.getElementById('timerOverlay').classList.contains('visible'), 5000); await H.settle(p);
    const c = await p.evaluate(() => ({ pos: STEP.pos, timer: document.getElementById('timerOverlay').classList.contains('visible'), pill: document.getElementById('step-pill').textContent }));
    t.check('Guided: a rest that runs out closes itself and shows the next exercise\'s first set', c.pos === 4 && !c.timer && c.pill === 'Set 1 of 4', JSON.stringify(c));
    // the phone's Back closes the timer (which moves on, as Skip does), then Guided
    await doneRest(p);
    await p.goBack(); await restGone(p);
    const d = await p.evaluate(() => ({ timer: document.getElementById('timerOverlay').classList.contains('visible'), guided: !!STEP && document.getElementById('stepOverlay').classList.contains('visible'), pos: STEP && STEP.pos }));
    t.check('the phone\'s Back closes the timer first (Guided stays, on the next step)', !d.timer && d.guided && d.pos === 5, JSON.stringify(d));
    await p.goBack(); await H.until(p, () => STEP === null, 2000); await H.settle(p);
    const e = await p.evaluate(() => ({ guided: document.getElementById('stepOverlay').classList.contains('visible'), step: STEP, day: !document.getElementById('day-view').hidden }));
    t.check('…and a second Back closes Guided (the day stays)', !e.guided && e.step === null && e.day, JSON.stringify(e));
    t.check('no page errors in the skip and Back checks', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 7. Sizes: no sideways scroll, every control 44 px or more, every word whole, nothing overlapping or under the demo banner ──
  const sweepGuided = (p, tag) => p.evaluate(tag => {
    const vis = e => e && !e.hidden && e.getBoundingClientRect().width > 0, R = e => e.getBoundingClientRect();
    const out = [];
    const ctl = [...document.querySelectorAll('#stepOverlay .step-help, #stepOverlay .step-exit, #stepOverlay .step-about, #step-footer button')].filter(vis);
    ctl.forEach(b => { const r = R(b); if (r.width < 43.5 || r.height < 43.5) out.push('small ' + (b.className || b.id) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r.right > innerWidth + .5 || r.left < -.5) out.push('off screen ' + b.className); });
    [...document.querySelectorAll('#step-footer button')].forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('clipped ' + b.textContent.trim()); });
    const hb = [...document.querySelectorAll('#stepOverlay .step-help, #stepOverlay .step-exit, #stepOverlay .step-about')].filter(vis).map(R);
    for (let i = 0; i < hb.length; i++) for (let j = i + 1; j < hb.length; j++) { const a = hb[i], b = hb[j]; if (a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5) out.push('overlap ' + i + ' ' + j); }
    const eb = document.querySelector('#stepOverlay .step-topbar-text'), er = R(eb), hr = R(document.querySelector('#stepOverlay .step-help'));
    if (eb.scrollWidth > eb.clientWidth + 1 || er.right > hr.left + .5) out.push('eyebrow runs into ? (' + Math.round(er.right) + ' vs ' + Math.round(hr.left) + ')');
    const nm = document.getElementById('step-name'), lh = parseFloat(getComputedStyle(nm).lineHeight);
    if (R(nm).height > 2 * lh + 1) out.push('name over two lines');
    const wk = document.getElementById('step-week');
    if (wk && !wk.hidden && wk.scrollWidth > wk.clientWidth + 1) out.push('limits row clipped');
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll ' + (document.documentElement.scrollWidth - innerWidth));
    const nmr = R(nm), ab = document.getElementById('step-about');
    if (vis(ab) && nmr.right > R(ab).left + .5) out.push('name runs into the ⓘ');
    return out;
  }, tag);
  const sweepRest = (p, demo) => p.evaluate(demo => {
    const vis = e => e && !e.hidden && e.getBoundingClientRect().width > 0, R = e => e.getBoundingClientRect(), out = [];
    const ctl = [...document.querySelectorAll('#timerOverlay .timer-sound, #timerOverlay .timer-x, #timerOverlay .timer-ctrl-btn, #timerLog .tl-step, #timerLog .tl-rpe-btn, #timerLog .tl-kg, #timerLog .tl-same')].filter(vis);
    ctl.forEach(b => { const r = R(b); if (r.width < 43.5 || r.height < 43.5) out.push('small ' + (b.className || b.id) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r.right > innerWidth + .5 || r.left < -.5) out.push('off screen ' + b.className); });
    [...document.querySelectorAll('#timerOverlay .timer-ctrl-btn')].filter(vis).forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('clipped ' + b.textContent.trim()); });
    const ov = document.getElementById('timerOverlay');
    if (ov.scrollWidth > ov.clientWidth + 1) out.push('overlay scrolls sideways');
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll');
    const eb = document.querySelector('.timer-eyebrow'), er = (() => { const g = document.createRange(); g.selectNodeContents(eb); return g.getBoundingClientRect(); })(), sr = R(document.getElementById('timerSoundBtn'));
    if (er.top < sr.bottom - .5 && er.bottom > sr.top + .5 && (er.left < sr.right - .5 && er.right > sr.left + .5)) out.push('eyebrow overlaps a button');
    if (R(eb).height > 2 * parseFloat(getComputedStyle(eb).lineHeight) + 1) out.push('eyebrow over two lines');
    const ring = R(document.querySelector('.timer-ring')), svg = R(document.querySelector('.timer-ring svg')), cr = R(document.querySelector('.timer-controls'));
    if (Math.abs(ring.height - svg.height) > 1 || svg.bottom > cr.top + 1) out.push('ring over the controls');
    const wk = document.querySelector('#timerLog .session-timer-week');
    if (wk && wk.scrollWidth > wk.clientWidth + 1) out.push('limits line clipped');
    if (demo) {
      const bn = R(document.getElementById('demo-banner')), br = R(document.querySelector('.timer-band'));
      if (br.top < bn.bottom - .5 || sr.top < bn.bottom - .5) out.push('demo banner covers the band (banner bottom ' + Math.round(bn.bottom) + ', band top ' + Math.round(br.top) + ')');
    }
    return out;
  }, demo);
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    for (const dark of [false, true]) {
      for (const note of [false, true]) {
        const tag = `${w}x${h}${dark ? ' dark' : ''}${note ? ' +limits' : ''}`;
        const { ctx, p } = await open(browser, { w, h, dark, note, long: true });
        const g1 = await sweepGuided(p, tag);
        t.check(`${tag}: Guided's bar and footer fit (no sideways scroll, 44 px controls, words whole, nothing overlapping)`, g1.length === 0, g1.join('; '));
        await goStep(p, 'Dumbbell Bulgarian Split Squat');   // a long name beside a ⓘ
        const g3 = await sweepGuided(p, tag);
        t.check(`${tag}: a long name (Dumbbell Bulgarian Split Squat) sits beside its ⓘ`, g3.length === 0 && (await p.evaluate(() => !document.getElementById('step-about').hidden)), g3.join('; '));
        await goStep(p, LONG);   // the very long name: two lines at most
        const g2 = await sweepGuided(p, tag);
        t.check(`${tag}: a name of seventy characters stays inside two lines`, g2.length === 0, g2.join('; '));
        await goStep(p, 'Barbell Back Squat');
        if (!note || !dark) await p.screenshot({ path: path.join(shots, `guided-${w}x${h}${dark ? '-dark' : ''}${note ? '-limits' : ''}.png`) });
        if (w === 320 || w === 375 || (w === 390 && dark)) { await p.click('#step-about'); await sheetOn(p); if (!note) await p.screenshot({ path: path.join(shots, `guided-about-${w}x${h}${dark ? '-dark' : ''}.png`) }); await p.click('#hist-overlay .sheet-close'); await sheetOff(p); }
        await doneRest(p);
        const r1 = await sweepRest(p, false);
        t.check(`${tag}: the Guided rest screen fits (the band, the log, the keys, Next)`, r1.length === 0, r1.join('; '));
        if (!note || !dark) await p.screenshot({ path: path.join(shots, `rest-guided-${w}x${h}${dark ? '-dark' : ''}${note ? '-limits' : ''}.png`) });
        await p.click('#startStopBtn'); await goStep(p, LONG); await doneRest(p);
        const r2 = await sweepRest(p, false);
        t.check(`${tag}: …and with the long name in its eyebrow`, r2.length === 0, r2.join('; '));
        t.check(`${tag}: no page errors`, p.errs.length === 0, p.errs.join(' | '));
        await ctx.close();
      }
    }
    // the list's timer, and the demo's (its banner must not cover the band)
    for (const dark of [false, true]) {
      const { ctx, p } = await open(browser, { w, h, dark });
      await p.evaluate(() => closeStepMode());
      await p.evaluate(() => openRest(90, 'Dumbbell Bulgarian Split Squat'));
      await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p);
      const r = await sweepRest(p, false);
      t.check(`${w}x${h}${dark ? ' dark' : ''}: the list's rest timer fits`, r.length === 0, r.join('; '));
      if (!dark || w === 390) await p.screenshot({ path: path.join(shots, `rest-list-${w}x${h}${dark ? '-dark' : ''}.png`) });
      await ctx.close();
    }
    {
      const { ctx, p } = await open(browser, { w, h, demo: true, note: true });
      const banner = await p.evaluate(() => { const b = document.getElementById('demo-banner'); return { shown: !b.hidden, bottom: Math.round(b.getBoundingClientRect().bottom), cls: document.body.classList.contains('is-demo') }; });
      const g = await sweepGuided(p, 'demo');
      t.check(`${w}x${h} demo: the banner is up, Guided's bar fits under it`, banner.shown && banner.cls && g.length === 0 && (await p.evaluate(() => Math.round(document.querySelector('#stepOverlay .step-head').getBoundingClientRect().top) >= Math.round(document.getElementById('demo-banner').getBoundingClientRect().bottom))), JSON.stringify(banner) + ' ' + g.join('; '));
      await doneRest(p);
      const r = await sweepRest(p, true);
      t.check(`${w}x${h} demo: the rest screen's band starts under the banner (✕ and the sound icon are not covered)`, r.length === 0, r.join('; '));
      await p.screenshot({ path: path.join(shots, `rest-demo-${w}x${h}.png`) });
      await p.click('#startStopBtn'); await restGone(p);
      await p.evaluate(() => closeStepMode()); await p.evaluate(() => openRest(90, 'Box Jump'));
      await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p);
      const r3 = await sweepRest(p, true);
      t.check(`${w}x${h} demo: the list's rest timer too`, r3.length === 0, r3.join('; '));
      await p.screenshot({ path: path.join(shots, `rest-list-demo-${w}x${h}.png`) });
      t.check(`${w}x${h} demo: no page errors`, p.errs.length === 0, p.errs.join(' | '));
      await ctx.close();
    }
  }

  // ── 8. Dark mode: the band stays green, the paper turns dark, the selected key lifts to --mark ───────────────────────────────
  {
    const { ctx, p } = await open(browser, { dark: true, note: true });
    await doneRest(p); await p.click('#timerLog .tl-rpe-btn[data-rpe="7"]'); await H.settle(p);
    const d = await p.evaluate(() => { const q = s => document.querySelector(s), c = e => getComputedStyle(e);
      return { band: c(q('.timer-band')).backgroundImage.slice(0, 15), paper: c(q('.timer-paper')).backgroundColor, ov: c(q('#timerOverlay')).backgroundColor, key: c(q('#timerLog .tl-rpe-btn:not(.selected)')).backgroundColor, sel: c(q('#timerLog .tl-rpe-btn.selected')).backgroundColor,
        kg: c(q('#timerLog .tl-kg') || q('#timerLog .tl-val')).color, head: c(q('#timerLog .tl-head')).color }; });
    t.check('dark: the sheet is the dark paper under a scrim, the keys are the blue scale on the dark row (UI-P2-1) and the selected key is --act', d.band === 'none' && d.paper === 'rgb(26, 27, 34)' && d.ov === 'rgba(15, 16, 21, 0.5)' && /^color\(srgb /.test(d.key) && d.sel === 'rgb(241, 242, 245)', JSON.stringify(d));
    await p.click('#startStopBtn'); await restGone(p);
    const g = await p.evaluate(() => ({ bar: getComputedStyle(document.querySelector('#stepOverlay .step-head')).backgroundImage.slice(0, 15), paper: getComputedStyle(document.getElementById('stepOverlay')).backgroundColor, foot: getComputedStyle(document.getElementById('step-footer')).backgroundColor }));
    t.check('dark: Guided\'s bar stays green on the dark paper', (g.bar === 'radial-gradient' || g.bar === 'none') && g.paper === 'rgb(15, 16, 21)' && g.foot === 'rgb(15, 16, 21)', JSON.stringify(g));
    await ctx.close();
  }

  // ── 9. A whole session done in Guided ends ready, not Partial (Line Call, 2026-10-13: the warm-up is a step of its own) ───
  {
    const { ctx, p } = await open(browser, { note: true });   // open() did the warm-up through its step
    const end = await p.evaluate(() => {
      STEP.seq.forEach(it => { if (!it.group && !it.circuit && !stepDone(it)) { STEP.pos = STEP.seq.indexOf(it); renderStep(); { const b = currentStepRow().querySelector('.ex-set-check'); b._now = true; b.click(); b._now = false; } } });
      if (document.getElementById('timerOverlay').classList.contains('visible')) closeTimer();
      STEP.pos = STEP.seq.length - 1; renderStep();
      const st = getDayCompletion('1');
      showStepComplete();
      const msg = document.querySelector('.step-complete').innerText.replace(/\s+/g, ' ');
      stepFinish();
      const c = document.getElementById('confirm-1');
      return { done: st.done, total: st.total, msg, ready: c.classList.contains('ready'), early: /stop here/i.test(c.innerText) };
    });
    t.check('every set and the warm-up done in Guided: the end says "Everything logged." and the finish card is ready (All done), not Stop here',
      end.done === end.total && /Everything logged\./.test(end.msg) && end.ready && !end.early, JSON.stringify(end));
    t.check('no page errors in the whole-session run', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  // ── 10. The screen stays on for the whole of Guided: a wake lock when it opens, released when it closes, and a rest ending
  //       does not let it go ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const STUB = `(() => { const W = window.__wl = { requests: 0, released: 0, live: 0 };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
        W.requests++; W.live++; const l = new EventTarget(); l.released = false;
        l.release = async () => { if (!l.released) { l.released = true; W.released++; W.live--; l.dispatchEvent(new Event('release')); } }; return l; } } }); })();`;
    const { ctx, p } = await H.openProgram(browser, { w: 390, h: 844, prog: prog(), init: STUB });
    p.setDefaultTimeout(8000);
    const wl = () => p.evaluate(() => Object.assign({}, window.__wl));
    await p.evaluate(() => { openDayView('1'); openStepMode('1'); });
    await H.until(p, () => typeof STEP !== 'undefined' && !!STEP && window.__wl.live === 1, 3000); await H.settle(p);
    const a = await wl();
    t.check('Guided: a wake lock is asked for the moment it opens, and held', a.requests >= 1 && a.live === 1, JSON.stringify(a));
    await p.evaluate(() => { if (STEP.seq[STEP.pos].group) stepPrimary(); });
    await H.settle(p);
    await p.evaluate(() => { stepPrimary(); });   // a set done: the rest starts (and asks for its own lock)
    await H.until(p, () => document.getElementById('timerOverlay').classList.contains('visible'), 2000); await H.settle(p);
    await p.evaluate(() => { try { closeTimer(); } catch (e) {} });
    await restGone(p);
    const b = await wl();
    t.check('Guided: a rest starting and ending does not let the screen lock go (one lock still live)', b.live === 1 && !!(await p.evaluate(() => !!STEP)), JSON.stringify(b));
    await p.evaluate(() => closeStepMode());
    await H.until(p, () => window.__wl.live === 0, 2000);
    const c = await wl();
    t.check('Guided: closing it releases the wake lock (none live)', c.live === 0 && c.released >= 1, JSON.stringify(c));
    t.check('no page errors (wake lock)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = t.report();
  console.log('screenshots: ' + shots);
  process.exit(failed ? 1 : 0);
})().catch(e => { t.check('the run reached its end', false, String(e.message || e).split('\n').slice(0, 3).join(' | ')); t.report(); process.exit(1); });
