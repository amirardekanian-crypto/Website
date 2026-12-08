/* Players' words on the public site (2026-12-08).
   Asks the server for the live cards (site_words) and adds them to the end of the testimonial rail.
   Server values are text: every card is built with createElement + textContent, never innerHTML.
   Fails silently: the hand-written cards always stay. */
(function () {
  'use strict';
  var SB_URL = 'https://bvipfipbdcyqnbczjmaq.supabase.co';
  var SB_KEY = 'sb_publishable_BuDVTTC1E0eg3wc7F1Pcig_1A_tqYCy';

  var fa = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('fa') === 0;
  var track = document.querySelector('.testimonials-track') || document.querySelector('.ttrack');
  if (!track || !window.fetch) return;

  function num(n) {
    n = parseInt(n, 10);
    if (!(n >= 0)) n = 0;
    if (!fa) return String(n);
    return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(+d); });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function pillText(c) {
    var cy = parseInt(c.cycles, 10) || 0, ss = parseInt(c.sessions, 10) || 0;
    if (fa) return 'آنلاین با امیر — ' + num(cy) + ' سیکل — ' + num(ss) + ' جلسه';
    return 'Online with Amir · ' + cy + (cy === 1 ? ' cycle' : ' cycles') + ' · ' + ss + (ss === 1 ? ' session' : ' sessions');
  }
  function card(c) {
    if (!c || typeof c.text !== 'string' || !c.text || typeof c.name !== 'string' || !c.name) return null;
    var a = el('article', (fa ? 'tcard ' : 'testimonial-card ') + 'tc-words');
    a.appendChild(el('p', 'tcw-quote', fa ? '«' + c.text + '»' : '“' + c.text + '”'));
    var by = el('div', 'tcw-by');
    if (typeof c.photo === 'string' && c.photo.indexOf('data:image/') === 0) {
      var img = el('img', 'tcw-face');
      img.alt = '';
      img.width = 48; img.height = 48;
      img.decoding = 'async';
      img.src = c.photo;
      by.appendChild(img);
    }
    var who = el('div', 'tcw-who');
    who.appendChild(el('div', 'tcw-name', c.name));
    if (typeof c.role === 'string' && c.role) who.appendChild(el('div', 'tcw-role', c.role));
    by.appendChild(who);
    a.appendChild(by);
    a.appendChild(el('div', 'tcw-pill', pillText(c)));
    return a;
  }

  function run() {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch(SB_URL + '/rest/v1/rpc/site_words', {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_lang: fa ? 'fa' : 'en' }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error('no');
      return r.json();
    }).then(function (list) {
      if (!Array.isArray(list)) return;
      var added = 0;
      for (var i = 0; i < list.length && i < 24; i++) {
        var a = card(list[i]);
        if (a) { track.appendChild(a); added++; }
      }
      /* The rail measures its cards when an arrow is clicked, so nothing needs re-running; nudge anything listening. */
      if (added) { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }
    })['catch'](function () { clearTimeout(timer); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
