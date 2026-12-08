// The rest, folded into the session bar (Amir, 2026-11-02: "i want to add a minimise funtion to rest timer, so the athlete can minimise the rest, and check
// other training without losing rest time"; stage 3b: the rest is a half sheet, a swipe down or the handle folds it into the black session bar, which then
// shows the countdown; a tap on it opens the sheet again. The small pill (#restMini) is kept for a Library workout and for Home.)
//   M1  folding takes the sheet away and leaves the countdown on the bar; the clock does not stop or restart (timerEndsAt is the same)
//   M2  the bar counts down and stays inside a 320 px phone; on Home the pill takes over, above the tab bar
//   M3  a tap on the bar's countdown opens the sheet again, still running, at the same clock
//   M4  at zero, folded: the beep, the bar says Go, then it goes with the rest
//   M5  Paused shows on the bar; I'm ready ends a rest; a new rest opens whole
//   M6  Guided's rest has no fold
// Serve the repo first (python -m http.server 8851 --bind 127.0.0.1; BASE=http://127.0.0.1:8851; PLAYWRIGHT and CHROMIUM, see lib.js), then:
//   node scripts/headless/rest-mini.js
'use strict';
const H = require('./lib');
const t = H.checker();

const open = async (browser, w = 390) => {
  const o = await H.openProgram(browser, { w, h: 844, prog: H.fixture(), hist: [], stub: { library: H.library() } });
  o.p.setDefaultTimeout(8000);
  await o.p.evaluate(() => { openDayView('1'); document.querySelectorAll('#day-view .checklist-item.collapsed').forEach(c => toggleExpand(c)); });
  await o.p.waitForTimeout(400);
  // the session has started: the black bar is on
  await o.p.evaluate(() => { const t0 = Date.now() - 300000; localStorage.setItem(timerKey('1'), JSON.stringify({ running: true, resumeAt: t0, acc: 0, sessionStart: t0 })); renderTimer('1'); });
  await o.p.waitForTimeout(300);
  return o;
};
// The card's own Rest button, a real click.
async function restOn(p, nm) {
  await p.evaluate(nm => {
    const c = [...document.querySelectorAll('#day-view .checklist-item')].find(c => c.querySelector('.item-name').textContent.trim() === nm);
    const b = c.querySelector('.rest-btn'); b.classList.add('__r'); b.scrollIntoView({ block: 'center' });
  }, nm);
  await p.click('.rest-btn.__r');
  await p.evaluate(() => document.querySelectorAll('.__r').forEach(b => b.classList.remove('__r')));
  await p.waitForTimeout(200);
}
const st = p => p.evaluate(() => {
  const ov = document.getElementById('timerOverlay'), pill = document.getElementById('restMini'), rc = document.querySelector('#timer-1 .stb-rest-clock');
  const r = rc ? rc.getBoundingClientRect() : { left: 0, right: 0, width: 0, height: 0 };
  const onBar = !!(rc && !rc.hidden && r.height > 0);
  const tb = document.getElementById('global-tabs').getBoundingClientRect(), pr = pill.getBoundingClientRect();
  return { over: ov.classList.contains('visible'), bar: onBar, pill: !pill.hidden && pr.height > 0, time: onBar ? rc.querySelector('.src-t').textContent : (pill.hidden ? '' : document.getElementById('restMiniTime').textContent),
    k: onBar ? rc.querySelector('.src-k').textContent : (pill.hidden ? '' : pill.querySelector('.rm-k').textContent), running: timerRunning, ends: timerEndsAt, mini: timerMini,
    left: r.left, right: r.right, vw: innerWidth, tabsTop: tb.height ? tb.top : null, pillBottom: pr.bottom };
});
const secs = s => { const m = String(s).match(/^(\d+):(\d\d)$/); return m ? +m[1] * 60 + +m[2] : NaN; };

(async () => {
  const browser = await H.launch();
  for (const w of [390, 320]) {
    const { ctx, p } = await open(browser, w);
    await p.evaluate(() => { window.__beeps = 0; const b = restBeep; window.restBeep = () => { window.__beeps++; b(); }; });
    await restOn(p, 'Barbell Back Squat');
    let s0 = await st(p);
    t.check(`(${w}) the card's Rest opens the rest sheet, running, with no countdown on the bar`, s0.over && s0.running && !s0.bar && !s0.pill, JSON.stringify(s0));
    const hd = await p.evaluate(() => { const b = document.getElementById('timerHandle').getBoundingClientRect(); return { w: b.width, h: b.height, inView: b.right <= innerWidth && b.left >= 0 }; });
    t.check(`(${w}) the handle is on the sheet, 44 px to hit, on the screen`, hd.w >= 44 && hd.h >= 44 && hd.inView, JSON.stringify(hd));
    await p.click('#timerHandle');
    await p.waitForTimeout(300);
    let s = await st(p);
    t.check(`(${w}) folding: the sheet goes and the bar shows the countdown`, !s.over && s.bar && !s.pill && s.mini, JSON.stringify(s));
    t.check(`(${w}) …and the clock is the same one, still running`, s.running && s.ends === s0.ends, JSON.stringify([s0.ends, s.ends]));
    t.check(`(${w}) …the bar says Rest, inside the screen side to side`, s.k === 'Rest' && s.left >= 0 && s.right <= s.vw, JSON.stringify(s));
    const a = secs(s.time);
    await p.waitForTimeout(2200);
    s = await st(p);
    t.check(`(${w}) the bar counts down`, secs(s.time) <= a - 1 && secs(s.time) >= a - 3, JSON.stringify([a, s.time]));
    // M3
    const before = secs(s.time);
    await p.click('#timer-1 .stb-rest-clock');
    await p.waitForTimeout(300);
    s = await st(p);
    const clock = await p.evaluate(() => document.getElementById('timerDisplay').textContent);
    t.check(`(${w}) a tap on the bar's countdown opens the sheet again, still running, no countdown left on the bar`, s.over && !s.bar && s.running && s.ends === s0.ends, JSON.stringify(s));
    t.check(`(${w}) …at the same clock`, Math.abs(secs(clock.includes(':') ? clock : '0:' + String(clock).padStart(2, '0')) - before) <= 1, JSON.stringify([clock, before]));
    // M5: Pause shows on the bar
    await p.evaluate(() => pauseTimer());
    await p.click('#timerHandle');
    await p.waitForTimeout(250);
    s = await st(p);
    t.check(`(${w}) a paused rest, folded, says Paused and does not count`, s.bar && s.k === 'Paused' && !s.running, JSON.stringify(s));
    const pausedAt = s.time;
    await p.waitForTimeout(1300);
    t.check(`(${w}) …and stays put`, (await st(p)).time === pausedAt);
    await p.click('#timer-1 .stb-rest-clock'); await p.waitForTimeout(150);
    await p.evaluate(() => startTimer());
    // M4: run it out while folded
    await p.click('#timerHandle');
    await p.evaluate(() => { timerEndsAt = Date.now() + 1200; });
    await p.waitForTimeout(1500);
    s = await st(p);
    t.check(`(${w}) at zero, folded: the bar says Go`, s.bar && s.time === 'Go', JSON.stringify(s));
    t.check(`(${w}) …and the rest beeped`, (await p.evaluate(() => window.__beeps)) >= 1);
    await p.waitForTimeout(1300);
    s = await st(p);
    t.check(`(${w}) …then the countdown goes with the rest, and the sheet does not come back`, !s.bar && !s.over && !s.mini, JSON.stringify(s));
    // M5: a new rest opens whole; I'm ready ends it
    await restOn(p, 'Box Jump');
    await p.click('#timerHandle'); await p.waitForTimeout(150);
    await restOn(p, 'Barbell Back Squat');
    s = await st(p);
    t.check(`(${w}) a new rest while one is folded opens whole, with no countdown on the bar`, s.over && !s.bar && !s.mini && /Back Squat/.test(await p.evaluate(() => document.getElementById('timer-exercise-name').textContent)), JSON.stringify(s));
    await p.click('#startStopBtn'); await p.waitForTimeout(250);
    s = await st(p);
    t.check(`(${w}) I'm ready ends the rest: no sheet, no countdown`, !s.over && !s.bar && !s.running, JSON.stringify(s));
    // M2: Home takes the pill
    await restOn(p, 'Box Jump');
    await p.click('#timerHandle'); await p.waitForTimeout(200);
    await p.evaluate(() => closeDayView());
    await p.waitForTimeout(700);
    s = await st(p);
    t.check(`(${w}) on Home the small pill is there, above the tab bar`, s.pill && s.tabsTop !== null && s.pillBottom <= s.tabsTop, JSON.stringify(s));
    t.check(`(${w}) no page errors`, p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  // M6: Guided
  {
    const { ctx, p } = await open(browser);
    await p.evaluate(() => { openStepMode('1'); });
    await p.waitForTimeout(300);
    await p.evaluate(() => openTimerAuto(60, 'Box Jump', () => {}, null));
    await p.waitForTimeout(200);
    const g = await p.evaluate(() => ({ over: document.getElementById('timerOverlay').classList.contains('visible') }));
    await p.evaluate(() => minimiseTimer());
    t.check('Guided: its rest is a sheet, and minimiseTimer() does nothing there', g.over && await p.evaluate(() => document.getElementById('timerOverlay').classList.contains('visible') && document.getElementById('restMini').hidden && !timerMini));
    t.check('no page errors (Guided)', p.errs.length === 0, p.errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  process.exit(t.report() ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
