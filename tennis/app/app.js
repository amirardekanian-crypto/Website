/* Tennis Performance System, Level 2 · app logic.
   A content reader, not a fitness app. Nothing about the player is stored or sent.
   Three choices are kept, in localStorage, on this phone only and never sent: the chosen version,
   "tps.prefs": { age: "adult" | "u16" }; whether the guided tour has run, "tps.toured" (see "The tour
   and the guide"); and the last week opened, "tps.lastweek": { week }, so Start's button can say
   «ادامه: هفتهٔ ۵» (Amir, 2026-10-13). The tour is kept out of tps.prefs on purpose: a prefs object
   existing before a version is chosen would read as "already chosen" everywhere in this file. The
   last week is NOT "tps.last", which is the buyer's offline sign-in record ({ uid, username }).
   The look is Centre Court in Farsi (app.css says how; FARSI-PRODUCTS.md → The course app's look).
   Signed in (the default): the handbook comes from Supabase and is kept on the phone in IndexedDB,
   so it opens with no connection (see "Account and the offline copy" below). ?local=1 or
   ?content=<folder> reads the JSON files next to the app instead (needs a content folder, which the
   website does not have). ?demo=1 is the demo: no sign-in, only the free parts (see "Demo" below).
   Routes are hash-based.
   This file is edited in the website repo (its permanent home since 2026-10-02; the old private tps-content
   repo is retired and must never deploy over it). After any edit run: python scripts/stamp_tps_app.py */
(function () {
  'use strict';

  /* ── Helpers ───────────────────────────────────────────────────────── */
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const fa = v => String(v == null ? '' : v).replace(/[0-9]/g, d => FA[d]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  // Units in dose strings ("2 min", "10 m", "20 s") → Farsi, digits → Persian.
  const faU = s => fa(esc(s)
    .replace(/(\d)\s*min\b/gi, '$1 دقیقه')
    .replace(/(\d)\s*s\b/gi, '$1 ثانیه')
    .replace(/(\d)\s*m\b/gi, '$1 متر')
    .replace(/(\d)\s*kg\b/gi, '$1 کیلوگرم'));
  const PER = { 'each side': 'هر طرف', 'each leg': 'هر پا', 'each arm': 'هر دست', 'per side': 'هر طرف' };
  const faPer = p => (p ? (PER[String(p).toLowerCase()] || esc(p)) : '');
  const norm = s => String(s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ');

  const PLAN_LABEL = { '2x': '۲ جلسه در هفته', '3x': '۳ جلسه در هفته' };
  const AGE_LABEL = { adult: '۱۶ سال و بالاتر', u16: 'زیر ۱۶ سال' };
  const REGION_FA = { 'ankle-foot': 'مچ پا و پا', 'calf-achilles': 'ساق و آشیل', knee: 'زانو', 'hip-groin': 'لگن و کشاله ران',
    hamstring: 'همسترینگ', 'low-back': 'پایین کمر', trunk: 'تنه', shoulder: 'شانه', 'elbow-forearm-wrist': 'آرنج، ساعد و مچ دست' };
  const IMPACT_FA = { plyometric: 'پرشی', landing: 'فرود (تکنیک)', running: 'دویدن', none: 'بدون ضربه' };
  const GROUPS = [
    { key: 'all', label: 'همه' }, { key: 'W', label: 'گرم کردن' }, { key: 'P', label: 'پرش و توان' },
    { key: 'S', label: 'سرعت و ترمز' }, { key: 'A', label: 'چابکی' }, { key: 'L', label: 'قدرت پا' },
    { key: 'U', label: 'بالاتنه' }, { key: 'R', label: 'مقاوم‌سازی' }, { key: 'C', label: 'مرکز بدن' }, { key: 'K', label: 'آمادگی' }
  ];
  const family = slot => /^W/.test(slot) ? 'f-warm' : /^P/.test(slot) ? 'f-power' : /^(S|A|K)/.test(slot) ? 'f-speed' : 'f-strength';

  /* ── Content + the one stored preference ──────────────────────────── */
  const C = { start: null, programme: null, exercises: {}, learn: null, tests: null };
  const PREF_KEY = 'tps.prefs';
  const readPrefs = () => { try { return JSON.parse(localStorage.getItem(PREF_KEY)); } catch (e) { return null; } };
  const writePrefs = p => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) { /* private mode: fine */ } };
  let prefs = readPrefs();
  // ?plan=2x&age=adult presets the version (handy for sharing a link to one version, and for screenshots).
  (() => { const ag = new URLSearchParams(location.search).get('age');
    if (AGE_LABEL[ag]) { prefs = { age: ag }; writePrefs(prefs); } })();
  let draft = prefs ? Object.assign({}, prefs) : { age: null };
  // The last week opened, so Start's button says «ادامه: هفتهٔ ۵» (Amir, 2026-10-13). On this phone only, like the version;
  // never sent. viewWeek() and viewSession() call rememberWeek() for a week that is open (never a locked one).
  const LAST_KEY = 'tps.lastweek';   // NOT 'tps.last': that key is the buyer's offline sign-in record ({uid, username}, bootCloud())
  const lastWeek = () => { try { const v = JSON.parse(localStorage.getItem(LAST_KEY)); return v && v.week > 0 ? v.week : 0; } catch (e) { return 0; } };
  const rememberWeek = w => { try { localStorage.setItem(LAST_KEY, JSON.stringify({ week: +w })); } catch (e) { /* private mode: fine */ } };
  const cur = () => ({ age: (prefs && prefs.age) || 'adult' });

  // ?content=_fixtures loads a test set instead of the real content, and ?local=1 the real files
  // (developer use only: the website has no content folder).
  const qDir = new URLSearchParams(location.search).get('content');
  const CONTENT_DIR = qDir && /^[a-z0-9_-]+$/i.test(qDir) ? qDir : 'content';

  // One content file into C, by file name or by its key (the name without .json), in manifest order.
  function ingest(f, d) {
    if (f.startsWith('start')) C.start = d;
    else if (f.startsWith('programme')) {
      C.programme = C.programme || { blocks: [], weeks: [] };
      if (d.blocks && d.blocks.length) C.programme.blocks = d.blocks;
      Object.keys(d).forEach(k => { if (!['weeks', 'blocks', '_notes'].includes(k)) C.programme[k] = d[k]; });   // e.g. addonGuide
      (d.weeks || []).forEach(w => C.programme.weeks.push(w));
    }
    else if (f.startsWith('exercises')) Object.assign(C.exercises, d.exercises || {});
    else if (f.startsWith('learn')) { C.learn = C.learn || { lessons: [] }; (d.lessons || []).forEach(l => C.learn.lessons.push(l)); }
    else if (f.startsWith('tests')) C.tests = d;
    else if (f.startsWith('library')) C.library = d;   // Amir's exercise library: name -> video URL
  }
  function finishContent() {
    if (C.programme) C.programme.weeks.sort((x, y) => x.week - y.week);
    if (C.library) { C.libIndex = {}; Object.keys(C.library).forEach(k => { if (C.library[k]) C.libIndex[libKey(k)] = C.library[k]; }); }
  }

  async function loadLocalContent() {
    const mr = await fetch(CONTENT_DIR + '/manifest.json', { cache: 'no-store' });
    if (!mr.ok) throw new Error(CONTENT_DIR + '/manifest.json (' + mr.status + ')');
    const man = await mr.json();
    for (const f of man.files) {
      const r = await fetch(CONTENT_DIR + '/' + f, { cache: 'no-store' });
      if (!r.ok) throw new Error(f + ' (' + r.status + ')');
      ingest(f, await r.json());
    }
    finishContent();
  }

  /* ── Account and the offline copy (Supabase + IndexedDB) ───────────── */
  // Signed in (everything except the local modes): the handbook comes from tps_content, one row per
  // content file plus a "manifest" row with the file order. Each row's version is a hash of its body,
  // so an online open downloads only the files that changed, one at a time, and every finished file
  // is kept even if the connection drops halfway. The copy lives in IndexedDB, not localStorage: it is
  // about 2.3 MB, and localStorage is ~5 MB shared by the whole website (program.html, AA Proof).
  // Access is checked on every online open. Offline, the copy on the phone opens with no time limit
  // (Amir: buy once, keep it). A revoked login deletes the copy the next time it is seen online.
  const SB_URL = 'https://bvipfipbdcyqnbczjmaq.supabase.co';
  const SB_KEY = 'sb_publishable_BuDVTTC1E0eg3wc7F1Pcig_1A_tqYCy';   // public key, same as program.html
  const LOGIN_DOMAIN = 'amirardekani.com', LOGIN_PREFIX = 'tps.';
  // Persian (۰-۹) and Arabic-Indic (٠-٩) digits, typed on a Farsi keyboard, as 0-9. Every login id
  // and every password is plain English (the server allows nothing else, and generated passwords end
  // in digits), so a sign-in typed with Farsi digits always failed. Same fold as coach.html's
  // typedPassword(), where the passwords are made (2026-10-10).
  function foldDigits(v) {
    return String(v || '').replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
                          .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660));
  }
  const NO_ACCESS = 'این حساب به سیستم آمادگی جسمانی تنیس دسترسی ندارد. اگر فکر می‌کنید اشتباه شده، به امیر پیام بدهید.';
  const NO_NET = 'الان ورود ممکن نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.';
  const ACC = { userId: '', username: '' };
  let sbClient = null, READY = false;

  const withTimeout = (p, ms) => Promise.race([p, new Promise(res => setTimeout(() => res(null), ms))]);
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked */ } };
  // A full-screen notice (the book is not on this phone yet): the paper header and one clay card, no emoji.
  const showMessage = (h, p) => { view().innerHTML = banner({ kicker: 'سیستم آمادگی جسمانی تنیس', title: h }) + `<div class="section"><div class="card clay"><p>${p}</p></div></div>`; };

  // Every key supabase-js keeps for this app ("tps-auth", and any "tps-auth-…" beside it).
  function clearAuth() {
    try { Object.keys(localStorage).filter(k => /^tps-auth/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* blocked */ }
  }
  // The user id of the session supabase-js keeps, readable with no connection.
  function storedUserId() {
    const s = lsGet('tps-auth'), last = lsGet('tps.last');
    return (s && s.user && s.user.id) || (s && last && last.uid) || '';
  }

  // The offline copy: one IndexedDB store, keyed "<user id>/<content key>" -> { version, body }.
  const DOCS = {
    db: null,
    open() {
      return this.db || (this.db = new Promise((res, rej) => {
        const r = indexedDB.open('tps', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('docs');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      }));
    },
    async run(mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction('docs', mode), req = fn(tx.objectStore('docs'));
        tx.oncomplete = () => res(req.result);
        tx.onerror = tx.onabort = () => rej(tx.error);
      });
    },
    get(uid, key) { return this.run('readonly', st => st.get(uid + '/' + key)); },
    put(uid, key, doc) { return this.run('readwrite', st => st.put(doc, uid + '/' + key)); },
    wipe(uid) { return this.run('readwrite', st => st.delete(IDBKeyRange.bound(uid + '/', uid + '/￿'))); }
  };

  // The Supabase library loads with defer; wait up to ~3 s for it. Its own storage key keeps this app's
  // session apart from program.html's, coach.html's and the testing app's on the same website.
  // ?stub=1 (local testing only) swaps in _dev/stub-supabase.js, a fake backend.
  const sbLib = () => (window.STUB_SUPABASE && new URLSearchParams(location.search).get('stub') === '1') ? window.STUB_SUPABASE : window.supabase;
  // A wrong phone clock breaks sign-in (SITE-AUDIT 25b; the 2026-10-04 reach reports: an Irancell iPhone 89 minutes behind). supabase-js decides by the phone's
  // clock whether a token has expired, so a clock that runs behind keeps sending an hour-old token and the server answers 401 "JWT expired". That used to read
  // as a refusal: "Plan not available", and the saved plan thrown away. This fetch is handed to createClient. On that answer it refreshes the session ONCE and
  // repeats the call with the new token. A sign-in or refresh call, every other status and every other 401 pass through untouched, and a call is never repeated
  // twice. The same function sits in program.html, habits.html and both tennis apps; scripts/test_fetch_retry.js runs the real library through all four.
  function fetchRetryExpired(getClient) {
    return async function (input, init) {
      const res = await fetch(input, init);
      if (res.status !== 401 || typeof input !== 'string' || input.indexOf('/auth/v1/') !== -1) return res;
      let said = '';
      try { said = await res.clone().text(); } catch (e) { /* unreadable: leave it */ }
      if (!/JWT expired|PGRST301/.test(said)) return res;
      let token = null, noAnswer = false;
      try {
        const client = getClient();
        // Capped at 10 s: supabase-js retries a refresh that gets no answer for about 25 s before it gives up.
        const r = client ? await Promise.race([client.auth.refreshSession(), new Promise(ok => setTimeout(() => ok({ timedOut: true }), 10000))]) : null;
        token = r && r.data && r.data.session ? r.data.session.access_token : null;
        // NO ANSWER IS NOT A REFUSAL (2026-10-20). A refresh that timed out, could not connect or met a 5xx is no signal, and the app must
        // keep its saved plan: the stale 401 read as "the server said no", so the plan was thrown away. Only a refresh the server refused
        // (a 4xx: the refresh token is gone) lets the 401 stand. scripts/test_fetch_retry.js, scenario 12.
        const err = r && r.error, st = err ? Number(err.status) || 0 : 0;
        noAnswer = !token && !!r && (!!r.timedOut || (!!err && !(st >= 400 && st < 500)));
      } catch (e) { /* no session to refresh: the 401 stands */ }
      if (!token) { if (noAnswer) throw new TypeError('Failed to fetch'); return res; }
      const headers = new Headers((init && init.headers) || undefined);
      headers.set('Authorization', 'Bearer ' + token);
      return fetch(input, Object.assign({}, init, { headers }));
    };
  }
  async function sbReady() {
    for (let i = 0; i < 120 && !(sbLib() && sbLib().createClient); i++) await new Promise(r => setTimeout(r, 25));
    const lib = sbLib();
    if (!lib || !lib.createClient) return null;
    if (!sbClient) sbClient = lib.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'tps-auth', persistSession: true, autoRefreshToken: true }, global: { fetch: fetchRetryExpired(() => sbClient) } });
    return sbClient;
  }

  // program.html's sign-in, in Farsi: password-manager auto-submit, reveal toggle, remembered username.
  function showSignIn(message) {
    $('#signin-screen').classList.add('visible');
    const form = $('#signin-form'), errBox = $('#si-err'), btn = $('#si-go'), userEl = $('#si-user'), passEl = $('#si-pass'), eye = $('#si-eye');
    if (message) { errBox.textContent = message; errBox.hidden = false; }
    // When the phone has filled both fields, submit for them; once only, and never after a refusal.
    let autoDone = !!message;
    const stopAuto = () => { autoDone = true; clearInterval(poll); };
    const poll = setInterval(() => {
      if (autoDone || !(userEl.value.trim() && passEl.value)) return;
      stopAuto();
      btn.textContent = 'در حال ورود…';
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 250);
    setTimeout(stopAuto, 6000);
    ['keydown', 'paste'].forEach(ev => { userEl.addEventListener(ev, stopAuto, { once: true }); passEl.addEventListener(ev, stopAuto, { once: true }); });
    if (window.LAST_USER && !userEl.value) userEl.value = window.LAST_USER;
    const setReveal = show => {
      passEl.type = show ? 'text' : 'password';
      eye.classList.toggle('on', show);
      eye.setAttribute('aria-pressed', show ? 'true' : 'false');
      eye.setAttribute('aria-label', show ? 'پنهان کردن رمز' : 'نمایش رمز');
    };
    eye.onclick = e => { e.preventDefault(); setReveal(passEl.type === 'password'); stopAuto(); try { passEl.focus(); } catch (err) { /* a nicety */ } };
    form.onsubmit = async e => {
      e.preventDefault();
      setReveal(false);   // a password field must be in the form when it submits, or the save prompt won't come
      const user = foldDigits((userEl.value || '').trim().toLowerCase()), pass = passEl.value || '';
      if (!user || !pass) return;
      errBox.hidden = true; btn.disabled = true; btn.textContent = 'در حال ورود…';
      try {
        const sb = await sbReady();
        if (!sb) throw new Error('offline');
        let { error } = await sb.auth.signInWithPassword({ email: LOGIN_PREFIX + user + '@' + LOGIN_DOMAIN, password: pass });
        // As typed first (an old password is never touched); then with Farsi digits as 0-9 and no stray spaces at the ends.
        const alt = foldDigits(pass).trim();
        if (error && alt && alt !== pass) ({ error } = await sb.auth.signInWithPassword({ email: LOGIN_PREFIX + user + '@' + LOGIN_DOMAIN, password: alt }));
        if (error) throw error;
        try { localStorage.setItem('tps_last_user', user); } catch (err) { /* storage blocked */ }
        try {
          if (window.PasswordCredential && navigator.credentials && navigator.credentials.store)
            await withTimeout(navigator.credentials.store(new PasswordCredential({ id: user, password: pass })), 1200);
        } catch (err) { /* unsupported or refused: carry on */ }
        btn.textContent = 'وارد شدید';
        setTimeout(() => location.replace(location.pathname + location.search), 400);
      } catch (err) {
        const m = (err && err.message) || '';
        if (/banned/i.test(m)) { const last = lsGet('tps.last'); if (last && last.uid) DOCS.wipe(last.uid).catch(() => {}); }
        errBox.textContent = /banned/i.test(m) ? NO_ACCESS
          : /invalid|credentials/i.test(m) ? 'نام کاربری یا رمز درست نیست. پیامی را که امیر فرستاده بررسی کنید.' : NO_NET;
        errBox.hidden = false; btn.disabled = false; btn.textContent = 'ورود';
      }
    };
  }

  // Signs out on this phone only; the handbook stays here for the next sign-in.
  async function signOut() {
    if (!confirm('از حساب خارج می‌شوید؟ کتاب روی همین گوشی می‌ماند و بعد از ورود دوباره، بدون دانلود دوباره باز می‌شود.')) return;
    try { const sb = await sbReady(); if (sb) await withTimeout(sb.auth.signOut({ scope: 'local' }), 4000); } catch (e) { /* signing out locally is enough */ }
    clearAuth();
    location.replace(location.pathname + location.search);
  }

  // The server says this login is gone or revoked: delete the phone's copy, sign out, say why.
  async function revokeHere(sb, uid) {
    if (uid) { try { await DOCS.wipe(uid); } catch (e) { /* no copy, or storage blocked */ } }
    try { localStorage.removeItem('tps.last'); } catch (e) { /* blocked */ }
    if (sb) await withTimeout(sb.auth.signOut({ scope: 'local' }), 4000);
    clearAuth();
    showSignIn(NO_ACCESS);
  }

  // Brings the phone's copy up to date (when online) and fills C from it.
  // Returns false when there is not yet a complete copy on this phone.
  async function syncContent(sb, uid, online) {
    const local = async key => { try { return await DOCS.get(uid, key); } catch (e) { return null; } };
    const fresh = {};
    let fetched = 0;
    const list = online ? await withTimeout(sb.from('tps_content').select('key, version'), 15000) : null;
    if (list && !list.error && list.data && list.data.length) {
      // The file list comes last, as publish.py sends it: an interrupted download keeps the old list.
      const rows = list.data.filter(r => r.key !== 'manifest').concat(list.data.filter(r => r.key === 'manifest'));
      const need = [];
      for (const r of rows) {
        const d = await local(r.key);
        if (d && d.version === r.version) fresh[r.key] = d; else need.push(r.key);
      }
      for (let i = 0; i < need.length; i++) {
        view().innerHTML = `<div class="loading">در حال دریافت کتاب… ${fa(i + 1)} از ${fa(need.length)}</div>`;
        const got = await withTimeout(sb.from('tps_content').select('key, body, version').eq('key', need[i]).maybeSingle(), 60000);
        if (!got || got.error || !got.data) break;   // the connection dropped: everything finished so far is kept
        fresh[need[i]] = { version: got.data.version, body: got.data.body };
        fetched++;
        try { await DOCS.put(uid, need[i], fresh[need[i]]); } catch (e) { /* storage blocked: this open still works */ }
      }
    }
    const man = fresh.manifest || await local('manifest');
    const files = man && man.body && Array.isArray(man.body.files) ? man.body.files : null;
    if (!files) return false;
    const docs = [];
    for (const key of files) {
      const d = fresh[key] || await local(key);
      if (!d) return false;
      docs.push([key, d.body]);
    }
    docs.forEach(([key, body]) => ingest(key, body));
    finishContent();
    // Ask the browser not to clear the copy when the phone runs low on space.
    if (fetched && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return true;
  }

  async function bootCloud(startApp) {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* the app still works online */ });
    if (window.NEEDS_SIGNIN) { showSignIn(); return; }
    const sb = await sbReady();
    const got = sb ? await withTimeout(sb.auth.getSession(), 8000) : null;
    const session = got && got.data && got.data.session;
    const why = got && got.error ? (got.error.name || '') + ' ' + (got.error.message || '') : '';
    let uid = session ? session.user.id : '';
    if (!session) {
      if (/banned/i.test(why)) { const last = lsGet('tps.last'); await revokeHere(sb, last && last.uid); return; }
      // With no connection supabase-js cannot refresh an expired token, but it keeps the session
      // stored. That is still this buyer, so the copy on the phone opens. A real sign-out removes it.
      const noNet = !sb || !got || /fetch|network|retryable|timeout/i.test(why);
      uid = noNet ? storedUserId() : '';
      if (!uid) { showSignIn(noNet ? NO_NET : ''); return; }
    }
    ACC.userId = uid;
    let online = false;
    if (session) {
      const acct = await withTimeout(sb.from('tps_accounts').select('username, revoked_at').eq('user_id', uid).maybeSingle(), 8000);
      if (acct && !acct.error) {
        if (!acct.data || acct.data.revoked_at) { await revokeHere(sb, uid); return; }
        online = true;
        ACC.username = acct.data.username;
        lsSet('tps.last', { uid, username: ACC.username });
      }
    }
    if (!ACC.username) { const last = lsGet('tps.last'); if (last && last.uid === uid) ACC.username = last.username; }
    if (!(await syncContent(sb, uid, online))) {
      showMessage('کتاب هنوز روی این گوشی نیست', 'بار اول، اپ باید به اینترنت وصل باشد تا کتاب را دریافت کند. اتصال را بررسی کنید و صفحه را دوباره باز کنید.');
      return;
    }
    startApp();
  }

  // The setup page's account block: who is signed in, how to install, and sign-out. Nothing in the local modes.
  function accountBlock() {
    if (window.LOCAL) return '';
    if (DEMO) return `<div class="section"><div class="sec">نسخهٔ نمایشی</div>
      <p class="lead">در نسخهٔ نمایشی فقط بخشی از دوره باز است.</p>${buyActions('setup')}</div>`;
    const lat = s => `<bdi>${s}</bdi>`;   // the phone's own English button names sit inside the Farsi sentence
    return `<div class="section"><div class="sec">حساب</div>
      <div class="acct"><span class="who">وارد شده با <b dir="ltr">${esc(ACC.username || '—')}</b></span><button class="btn ghost" data-signout>خروج</button></div>
      <p class="lead">نصب روی گوشی: در آیفون، در ${lat('Safari')} دکمهٔ ${lat('Share')} و بعد ${lat('Add to Home Screen')}. در اندروید، از منوی ⋮ مرورگر گزینهٔ ${lat('Install app')} یا ${lat('Add to Home screen')}. کتاب روی همین گوشی می‌ماند و بدون اینترنت هم باز می‌شود.</p></div>`;
  }

  /* ── Demo (?demo=1) ────────────────────────────────────────────────── */
  // The link that shows people what the course contains before they buy. No sign-in. tps_demo() in
  // Supabase sends week 1, one test, a few lessons and the exercises week 1 uses, and for everything
  // else only its card (name, icon, one line) marked locked: true. So a lock is real, with nothing
  // behind it on the phone. The picks live in that function (supabase/tps_02_demo.sql), not here.
  // No service worker and no offline copy: the demo needs the connection anyway.
  // This mode, and only this mode, counts anonymous Plausible events (index.html loads the script):
  // Demo opened · Demo failed · Demo locked {kind, item} · Demo buy {from}. Each needs a goal in Plausible.
  const DEMO = !!window.DEMO;
  const COURSE = 'سیستم آمادگی جسمانی تنیس · سطح ۲';   // the name in the product page's buy message (tennis/level-test.js)
  const BUY_URL = 'https://wa.me/447435363461?text=' + encodeURIComponent('سلام امیر، نسخه‌ی نمایشی رو دیدم و می‌خوام «' + COURSE + '» رو بخرم.');
  const LOCK = '<span class="lock" role="img" aria-label="قفل"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>';
  const isLocked = o => !!(o && o.locked);
  const lockedCount = list => list.filter(isLocked).length;
  const openWeeksText = () => fa(((C.programme && C.programme.weeks) || []).map(w => w.week).join('، '));
  function track(name, props) {
    if (!DEMO) return;
    try { window.plausible(name, props ? { props } : undefined); } catch (e) { /* stats are optional */ }
  }

  async function bootDemo(startApp) {
    view().innerHTML = `<div class="loading">در حال باز کردن نسخهٔ نمایشی…</div>`;
    let d = null;
    try {
      const r = await withTimeout(fetch(SB_URL + '/rest/v1/rpc/tps_demo', { method: 'POST', cache: 'no-store',
        headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' }), 20000);
      if (r && r.ok) d = await withTimeout(r.json(), 20000);
    } catch (e) { /* no connection, or Supabase unreachable: the screen below says so */ }
    if (!d || !d.programme) { track('Demo failed'); demoFailed(); return; }
    ['start', 'programme', 'exercises', 'learn', 'tests', 'library'].forEach(k => { if (d[k]) ingest(k, d[k]); });
    finishContent();
    track('Demo opened');
    startApp();
  }

  function demoFailed() {
    view().innerHTML = banner({ kicker: 'نسخهٔ نمایشی', title: 'الان باز نشد' }) +
      `<div class="section"><div class="card clay"><h3>اتصال برقرار نشد</h3>
        <p class="lead">اینترنت را بررسی کنید و دوباره امتحان کنید. اگر باز نشد، با فیلترشکن امتحان کنید.</p>
        <button class="btn primary" data-retry>دوباره امتحان کنید</button></div>
        <div class="sec">سیستم آمادگی جسمانی تنیس</div>${buyActions('failed', true)}</div>`;
  }

  // Buy on WhatsApp (the message already typed), read the product page, or sign in if already bought. The buy button is the screen's one
  // green button; `quiet` makes it the outlined one on a screen whose main job is another button (the retry, the guide's replay).
  const buyActions = (from, quiet) => `<div class="demo-actions">
      <a class="btn ${quiet ? 'ghost' : 'primary'}" href="${BUY_URL}" target="_blank" rel="noopener" data-buy="${from}">خرید نسخهٔ کامل از واتساپ</a>
      <a class="btn ghost" href="/tennis/">دربارهٔ دوره و قیمت</a>
      <p class="lead">قبلاً خریده‌اید؟ <a class="link-btn" href="./">ورود</a></p></div>`;

  // Line icons for the door rows (.d-ic) and the guide's rows (.g-ic): a 24 box, stroke currentColor, drawn by the CSS. Never an emoji.
  const IC = {
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>',
    timer: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M18.5 6.5l1.5-1.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    calc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M9 11.5h.01M12 11.5h.01M15 11.5h.01M9 15h.01M12 15h.01M15 15h.01M9 18h.01M12 18h.01M15 18h.01"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/></svg>'
  };

  // The phone draws an emoji its own way, so none is drawn: a lesson's or test's `icon`, a 🔊 in a pill, a 🔒 in a kicker. Whatever calls
  // viewLocked() (they pass these in o.kicker, o.title, o.pills) loses its emoji, with the space it left. Digits (also "emoji" to Unicode) stay.
  const EMO_MOD = '[\\uFE0E\\uFE0F\\u20E3\\p{Emoji_Modifier}]*';
  const EMOJI_RE = new RegExp('(?:\\p{Extended_Pictographic}|\\p{Regional_Indicator}|\\p{Emoji_Modifier})' + EMO_MOD +
    '(?:\\u200D\\p{Extended_Pictographic}' + EMO_MOD + ')*|[0-9#*]\\uFE0F?\\u20E3', 'gu');
  const noEmoji = s => String(s == null ? '' : s).replace(EMOJI_RE, '').replace(/[ \t]{2,}/g, ' ').trim();

  // A locked item: its card, and the way to unlock it. Everything else about it stayed on the server.
  function viewLocked(o) {
    track('Demo locked', { kind: o.kind, item: o.item });
    const pills = noEmoji(o.pills);
    view().innerHTML = banner({ back: o.back, kicker: noEmoji(o.kicker).replace(/\s+·\s+/g, '، ') + '، قفل', title: dots(noEmoji(o.title)),
        sub: dots(noEmoji(o.sub)), art: artFor('locked', '*') }) +
      `<div class="section"><div class="card clay"><h3>این بخش در نسخهٔ کامل باز می‌شود</h3>
        ${pills ? `<div class="tags" style="margin:2px 0 8px">${pills}</div>` : ''}${o.why ? `<p>${dots(esc(noEmoji(o.why)))}</p>` : ''}
        <p class="lead" style="margin-top:8px">${dots(o.line)}</p>${buyActions(o.kind)}</div></div>`;
  }

  // The Start page's demo door: what is open, counted from the content itself. It leads to the buy message in WhatsApp, as the demo bar does.
  function demoIntro() {
    const L = (C.learn && C.learn.lessons) || [], T = (C.tests && C.tests.tests) || [];
    const weeks = (((C.programme && C.programme.weeks) || []).length > 1 ? 'هفته‌های ' : 'هفتهٔ ') + openWeeksText();
    return `<a class="door" href="${BUY_URL}" target="_blank" rel="noopener" data-buy="start"><span class="d-ic">${IC.lock}</span>
      <span class="d-b"><span class="d-l">نسخهٔ نمایشی</span><span class="d-v">${weeks}، ${fa(T.length - lockedCount(T))} آزمون و ${fa(L.length - lockedCount(L))} درس باز است</span></span>${GO}</a>`;
  }

  /* ── Pictures (the demo) ───────────────────────────────────────────── */
  // Amir's AI pictures for the course (2026-09-19), made in GPT Image 2 and Higgsfield, then graded and
  // exported by scripts/grade_tps_art.py into assets/tps/. The ?art=1 flag they were built behind came off
  // on 2026-09-19, once all 13 of the demo's pictures existed: this is the demo everyone opens now.
  // A picture that fails to load takes its own layer away and leaves the green banner, so a missing file
  // costs nothing.
  //
  // EVERYONE SEES EVERYTHING (Amir, 2026-09-20). All 22 lessons and all 7 tests have a cover now, so the demo
  // and a paying buyer see the same pictures: block covers, week banners, session cards and pages, test day,
  // lessons, tests, the locked pages and the session-complete screen. A new lesson or test needs its cover
  // added here (by its id), or its card stays the plain green banner: never half a list of pictures.
  // Pictures are kept for offline use by sw.js, in its own tps-art cache, the first time each one is shown.
  // Every picture has its subject on the LEFT and the right and bottom left calm: this app is
  // right-to-left, so titles sit at the right and the bottom. Keep to that when adding more.
  // Bump ART_V after regrading a file: the site's root worker keeps /assets/ files cache-first, by full URL.
  const ART_V = 2;   // rally-map and last-ball were regraded on 2026-09-19
  const ART = {
    block: {                                                               // its cover, on the block card and every week banner inside it
      1: { f: 'first-light', pos: '50% 40%' },
      2: { f: 'morning-load', pos: '50% 45%' },
      3: { f: 'full-acceleration', pos: '50% 45%' },
      4: { f: 'under-lights', pos: '50% 38%' }                             // keeps her lit shoulders in a short crop
    },
    place: {                                                               // session cards, by where the session happens
      gym: { f: 'gym-room', pos: '50% 50%' },
      court: { f: 'court-room', pos: '50% 55%' },
      home: { f: 'home-room', pos: '50% 55%' }
    },
    lesson: {                                                              // by lesson id
      'growth': { f: 'door-frame', pos: '50% 55%' },
      'agility-reaction': { f: 'the-split-second', pos: '50% 25%' },
      'jumps-power': { f: 'impact', pos: '50% 50%' },
      'speed-braking': { f: 'braking-mark', pos: '50% 45%' },
      'strength': { f: 'the-row', pos: '50% 50%' },
      'tennis-demands': { f: 'rally-map', pos: '50% 50%' },
      'read-your-card': { f: 'clock-and-chalk', pos: '50% 50%' },
      'recovery-adaptation': { f: 'ice-and-clay', pos: '50% 62%' },
      'what-helps-recovery': { f: 'the-roller', pos: '50% 55%' },          // its own cover, 2026-12-12 (it shared ice-and-clay)
      'recovery-between-matches': { f: 'one-down', pos: '50% 55%' },       // its own cover, 2026-12-12 (it shared the-bag)
      'robustness': { f: 'armour', pos: '50% 50%' },
      'rpe-weights': { f: 'which-one', pos: '50% 55%' },
      'sleep-recovery': { f: 'lights-out', pos: '50% 55%' },
      'tennis-fitness': { f: 'tennis-fitness', pos: '50% 18%' },
      'missed-sessions': { f: 'still-by-the-door', pos: '50% 60%' },
      'pain-red-flags': { f: 'ice-and-tape', pos: '50% 45%' },
      'parents-guide': { f: 'from-the-chair', pos: '50% 50%' },
      'ready-level-3': { f: 'five-signs', pos: '50% 55%' },
      'tennis-tournaments': { f: 'the-bag', pos: '50% 45%' },
      'warmup-ramp': { f: 'first-turn', pos: '50% 55%' },
      'fuel-competition': { f: 'match-day-box', pos: '50% 60%' },
      'fuel-training': { f: 'before-and-after', pos: '50% 45%' },
      'hydration-heat': { f: 'steam', pos: '50% 60%' },
      'why-strength': { f: 'iron-pair', pos: '50% 55%' },
      'training-on-period': { f: 'warm-seat', pos: '50% 35%' },
      'training-with-injury': { f: 'long-way-back', pos: '50% 55%' },
      'match-reflection': { f: 'ball-row', pos: '50% 50%' },               // the bench alt-spider-drill, 2026-11-19
      'practice-ladder': { f: 'court-room', pos: '50% 50%' },              // reused: the court session cards' basket and ladder, 2026-11-24
      'drill-to-match': { f: 'high-chair', pos: '50% 50%' },                // its own cover, 2026-12-12 (it reused the-split-second)
      'pressure-practice': { f: 'last-ball', pos: '50% 45%' }              // reused: the session-complete picture, 2026-11-24
    },
    test: {                                                                // by test id
      'broad-jump': { f: 'the-coin', pos: '50% 45%' },
      'height': { f: 'against-the-wall', pos: '50% 50%' },
      'jump-and-reach': { f: 'chalk-bowl', pos: '50% 55%' },
      'spider-drill': { f: 'five-points', pos: '50% 50%' },
      'sprint-20m': { f: 'twenty-metres', pos: '50% 55%' },
      'strength-check': { f: 'the-heavy-set', pos: '50% 45%' },
      'yo-yo-ir1': { f: 'the-lane', pos: '50% 45%' }
    },
    testday: { '*': { f: 'test-day', pos: '50% 50%' } },                   // the test-day card and its page (weeks 4, 8, 12, 16)
    done: { '*': { f: 'last-ball', pos: '50% 50%' } },                     // the session-complete screen
    start: { '*': { f: 'walk-on', pos: '22% 30%' } },                      // the Start screen's cover (the sign-in picture too, index.html)
    locked: { '*': { f: 'under-covers', pos: '50% 55%' } }                 // every locked item's page
  };
  const artFor = (kind, key) => (ART[kind] && ART[kind][key]) || null;
  const artLayer = a => a ? `<div class="ph"><img src="../../assets/tps/${a.f}.webp?v=${ART_V}" alt="" decoding="async" style="object-position:${a.pos || '50% 50%'}" onload="this.classList.add('in')" onerror="var p=this.closest('.has-art');if(p)p.classList.remove('has-art');this.parentNode.remove()"></div>` : '';

  /* ── Small renderers ───────────────────────────────────────────────── */
  const exName = ex => (ex && (ex.nameEn || ex.name)) || '';   // English only (Amir, 2026-09-14)
  // Same loose match as the coaching app: case, accents and punctuation don't matter; words and digits do.
  function libKey(n) { return String(n || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); }
  // The Spine's video first (stage65: the course reads its exercises from the Spine), then the old name list, then the file.
  const videoFor = ex => (ex && ex.spineVideo) || (C.libIndex && C.libIndex[libKey(exName(ex))]) || (ex && ex.video) || '';
  const pill = (t, cls) => `<span class="pill ${cls || ''}">${t}</span>`;
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>';   // → : back points right in RTL

  /* Centre Court's small parts (app.css, section 3). Each is a string or a tiny function, so a screen never redraws one by hand. */
  // The separator. NEVER a middle dot next to a Persian digit: in Vazirmatn "·" is the Persian zero "۰", so
  // «۱۶ هفته · ۴ بلوک» reads «۴۰ بلوک». SEP is a short drawn bar; sepJoin() joins the non-empty parts with it;
  // dots() turns the " · " inside a content string (session and week titles) into it, after esc().
  const SEP = '<span class="sep" aria-hidden="true"></span>';
  const sepJoin = parts => parts.filter(Boolean).join(SEP);
  const dots = html => String(html == null ? '' : html).replace(/\s+·\s+/g, SEP);
  // The numeral (P24): Persian digits, outlined; cls 'solid' when done or open, 'off' when locked, 'sm' smaller.
  const pnum = (n, cls) => `<span class="pnum ${cls || ''}" aria-hidden="true">${fa(n)}</span>`;
  const CHEV = '<span class="chev" aria-hidden="true"></span>';     // ⌄ a fold opens; turns over when open
  const GO = '<span class="lr-go" aria-hidden="true"></span>';      // the go chevron, pointing left
  const GO_TRI = '<span class="go-tri" aria-hidden="true"></span>'; // after a cover button's words

  // The screen's head (app.css 3.3). A picture earns a COVER: o.art (or o.cover for the green with no picture). No picture:
  // the PAPER HEADER. o.kicker is the eyebrow (plain Farsi, no "·"), o.title the title, o.sub a sentence, o.meta one line
  // (sepJoin its parts), o.foot anything that belongs inside the cover under them (its one green button), o.tall a tall
  // cover (Start). .banner, .back, .gear and .bhelp are the tour's and the tests' selectors: keep them.
  function banner(o) {
    const cover = !!(o.art || o.cover);
    return `<header class="banner ${cover ? 'is-cover' : 'is-paper'} ${o.back ? 'has-back' : ''} ${o.art ? 'has-art' : ''} ${o.tall ? 'is-tall' : ''}">
      ${artLayer(o.art)}
      ${o.back ? `<button class="back" data-back="${esc(o.back)}" aria-label="بازگشت">${BACK}</button>` : ''}
      ${o.gear || o.help ? `<div class="bnav">
        ${o.gear ? `<a class="gear" href="#/setup" aria-label="تنظیم نسخه">${GEAR}</a>` : ''}
        ${o.help ? `<a class="bhelp" href="#/guide" aria-label="راهنما">؟</a>` : ''}</div>` : ''}
      ${o.kicker ? `<div class="kicker">${o.kicker}</div>` : ''}
      <h1>${o.title}</h1>
      ${o.sub ? `<div class="sub">${o.sub}</div>` : ''}
      ${o.meta ? `<div class="meta">${o.meta}</div>` : ''}
      ${o.foot || ''}
    </header>`;
  }

  function fmtRest(sec) {
    if (!sec) return '';
    if (sec % 60 === 0) return fa(sec / 60) + ' دقیقه';
    if (sec > 60) return fa(Math.floor(sec / 60)) + ':' + fa(String(sec % 60).padStart(2, '0'));
    return fa(sec) + ' ثانیه';
  }
  const mmss = s => fa(Math.floor(s / 60)) + ':' + fa(String(s % 60).padStart(2, '0'));

  const roundName = it => (it && it.roundName) || 'دور';   // e.g. «گیم» for point games
  const totalSets = it => (it.sets || 1) * (it.rounds || 1);
  // The dose as one line: "۳ × ۸ هر طرف | RPE ۶ | استراحت ۲:۳۰" (the bars are SEP). The first part is bold. The sets × reps keep
  // the course's own right-to-left order (sets first, read from the right), as its lessons teach the card.
  function doseLine(it) {
    const p = [];
    if (it.rounds && it.sets && it.reps) p.push(fa(it.rounds) + ' ' + roundName(it) + ' × ' + fa(it.sets) + ' × ' + faU(it.reps));
    else if (it.sets && it.reps) p.push(fa(it.sets) + ' × ' + faU(it.reps) + (it.per ? ' ' + faPer(it.per) : ''));
    else if (it.reps) p.push(faU(it.reps) + (it.per ? ' ' + faPer(it.per) : ''));
    if (it.time) p.push(faU(it.time));
    if (p.length) p[0] = `<b>${p[0]}</b>`;
    if (it.rpe) p.push('RPE ' + fa(it.rpe));
    if (it.rest) p.push('استراحت ' + fmtRest(it.rest));
    if (it.rounds && it.roundRest) p.push('بین ' + roundName(it) + '\u200cها ' + fmtRest(it.roundRest));
    return sepJoin(p);
  }
  function dosePills(it) {
    const p = [];
    if (it.rounds && it.sets && it.reps) p.push(pill(fa(it.rounds) + ' ' + roundName(it) + ' × ' + fa(it.sets) + ' × ' + faU(it.reps)));
    else if (it.sets && it.reps) p.push(pill(fa(it.sets) + ' × ' + faU(it.reps) + (it.per ? ' ' + faPer(it.per) : '')));
    else if (it.reps) p.push(pill(faU(it.reps) + (it.per ? ' ' + faPer(it.per) : '')));
    if (it.time) p.push(pill(faU(it.time)));
    if (it.rpe) p.push(pill('RPE ' + fa(it.rpe), 'green'));
    if (it.rest) p.push(pill('استراحت ' + fmtRest(it.rest)));
    if (it.rounds && it.roundRest) p.push(pill('بین ' + roundName(it) + '\u200cها ' + fmtRest(it.roundRest)));
    return p.join('');
  }

  // Every YouTube shape plays here: watch?v=, youtu.be/, shorts/, embed/, live/. Kept in step
  // with ytVideoId() in program.html. The ▶ plays the clip INSIDE the app (www.youtube.com/embed,
  // never youtube-nocookie.com: in Iran the nocookie player hits YouTube's sign-in wall, and many
  // VPN apps only route the youtube.com names). The bar under it, «باز کردن در یوتیوب» (Amir, 2026-10-05,
  // red), hands the clip to the phone: a plain youtube.com link, so the phone picks the YouTube app or
  // the browser, for whoever has a VPN on those and not on this window. It is outside .video on
  // purpose: the iframe fills that box, so a bar inside it would be covered the moment the embed loads.
  const ytId = u => { const m = String(u || '').match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|\/v\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : null; };
  const ytShort = u => /\/shorts\//.test(String(u || ''));
  // The clip's own YouTube page: watch?v= (a Short keeps /shorts/), '' unless the link is a YouTube address.
  // Kept in step with ytWatchUrl() in program.html and the pop-up in assets/js/shared.js.
  const ytWatch = u => {
    if (!/^\s*(?:(?:https?:)?\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtube-nocookie\.com|youtu\.be)(?:[/?#:]|$)/i.test(String(u || ''))) return '';
    const id = ytId(u);
    return !id ? '' : ytShort(u) ? 'https://www.youtube.com/shorts/' + id : 'https://www.youtube.com/watch?v=' + id;
  };
  const YT_MARK = '<svg width="18" height="13" viewBox="0 0 28 20" aria-hidden="true" focusable="false"><rect width="28" height="20" rx="6" fill="#FF0000"/><path d="M11.2 5.4v9.2L19.2 10z" fill="#FFFFFF"/></svg>';
  const YT_ARROW = '<svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 7.5l5-5M3 2.5h4.5V7"/></svg>';
  function videoBlock(url) {
    const id = ytId(url);
    if (!id) return '';   // no demo yet: show nothing (Amir, step 2)
    const short = ytShort(url), watch = ytWatch(url);
    return `<div class="vunit${short ? ' short' : ''}"><div class="video${short ? ' short' : ''}" data-yt="${id}"><button class="play" aria-label="پخش ویدیو">▶</button>
      <div class="vnote">ویدیو از یوتیوب، در ایران ممکن است فیلترشکن لازم باشد</div></div>${watch
        ? `<a class="vyt" href="${watch}" target="_blank" rel="noopener noreferrer">${YT_MARK}<span>باز کردن در یوتیوب</span>${YT_ARROW}</a>` : ''}</div>`;
  }

  function statsGrid(it) {
    if (!it) return '';
    const timeOnly = it.time && !it.reps;
    return `<div class="stats">
      <div class="stat"><span>${it.rounds ? roundName(it) + ' × تکرار' : 'ست'}</span><b>${it.rounds ? fa(it.rounds) + ' × ' + fa(it.sets || 1) : (it.sets ? fa(it.sets) : '—')}</b></div>
      <div class="stat"><span>${timeOnly ? 'زمان' : 'تکرار'}</span><b>${timeOnly ? faU(it.time) : (it.reps ? faU(it.reps) : '—')}</b></div>
      <div class="stat rpe"><span>RPE</span><b>${it.rpe ? fa(it.rpe) : '—'}</b></div>
      <div class="stat"><span>استراحت</span><b>${it.rest ? fmtRest(it.rest) : '—'}</b></div>
    </div>${it.rounds && it.roundRest ? `<div class="lead" style="margin:6px 2px 0">بین ${roundName(it)}\u200cها: ${fmtRest(it.roundRest)} آرام راه بروید</div>` : ''}${it.per ? `<div class="lead" style="margin:6px 2px 0">${faPer(it.per)}</div>` : ''}`;
  }

  // What an exercise says, on its row in a session (with `it`: the numbers first, then the coach's line) and on its own page
  // (opts.full: the video first, then the equipment and the body parts). Labels are .label; the reading is on the paper.
  function exFacts(ex, it, opts) {
    const o = opts || {};
    const para = t => `<p class="fact">${esc(t)}</p>`;
    const video = videoBlock(videoFor(ex));
    let h = it ? statsGrid(it) + (it.note ? `<div class="note">${esc(it.note)}</div>` : '') + video : video;
    if (ex.purpose) h += `<div class="label">چرا این تمرین؟</div>${para(ex.purpose)}`;
    if (ex.tennis) h += `<div class="label">در تنیس</div>${para(ex.tennis)}`;
    // How to do it (stage65), from the exercise's Spine entry: numbered, before the cues, which finish it (CUE-7).
    if (ex.steps && ex.steps.length) h += `<div class="label">روش انجام</div><ol class="steps">${ex.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
    if ((ex.cues && ex.cues.length) || ex.avoid) {
      h += `<div class="label">نکته‌های اجرا</div>`;
      (ex.cues || []).forEach(c => { h += `<div class="cue">${esc(c)}</div>`; });
      if (ex.avoid) h += `<div class="cue bad">${esc(ex.avoid)}</div>`;
    }
    if (ex.mistakes && ex.mistakes.length) h += `<div class="label">اشتباه‌های رایج</div><ul class="list">${ex.mistakes.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`;
    if (ex.easier || ex.harder) h += `<div class="label">ساده‌تر یا سخت‌تر</div><div class="alt">
      <div><b>ساده‌تر</b>${esc(ex.easier || '—')}</div><div><b>سخت‌تر</b>${esc(ex.harder || '—')}</div></div>`;
    if (!it && o.full) {
      if (ex.equipment) h += `<div class="label">وسایل</div>${para(ex.equipment)}${ex.noEquipment ? `<p class="fact quiet">بدون وسیله: ${esc(ex.noEquipment)}</p>` : ''}`;
      if (ex.tags && ex.tags.length) h += `<div class="label">بخش‌هایی از بدن که درگیر است</div><div class="tags">${ex.tags.map(t => pill(esc(REGION_FA[t] || t))).join('')}${ex.impact ? pill(esc(IMPACT_FA[ex.impact] || ex.impact), 'clay') : ''}</div>`;
    }
    if (ex.u16) h += `<div class="label">زیر ۱۶ سال</div>${para(ex.u16)}`;
    return h;
  }

  const altEx = it => (it && it.alt && C.exercises[it.alt]) || null;   // the other main-lift choice
  // «یا Barbell Back Squat»: the English name sits in a <bdi> INSIDE the block, so the block stays right-aligned.
  const altLine = it => { const a = altEx(it); return a ? `<span class="ex-alt">یا <bdi>${esc(exName(a))}</bdi></span>` : ''; };
  // One exercise: a paper row (the numeral at the start, the name, the dose, the ⌄ at the end) that opens in place. .ex, .ex-main
  // and .ex-detail are the tour's and the click handler's selectors (the handler toggles .open on .ex).
  function exRow(it, n) {
    const ex = C.exercises[it.ex] || { name: it.ex, slot: '' };
    const alt = altEx(it);
    return `<div class="ex">
      <button class="ex-main" aria-expanded="false">
        ${pnum(n, n > 9 ? 'sm' : '')}
        <span class="ex-body">
          <span class="ex-name"><bdi>${esc(exName(ex))}</bdi></span>${altLine(it)}
          <span class="ex-dose">${doseLine(it)}</span>
        </span>
        ${CHEV}
      </button>
      <div class="ex-detail">${exFacts(ex, it)}<div class="ex-links">
        <a class="link-btn" href="#/exercises/${encodeURIComponent(it.ex)}">صفحهٔ کامل این تمرین</a>${alt ? `
        <a class="link-btn" href="#/exercises/${encodeURIComponent(it.alt)}"><bdi>${esc(exName(alt))}</bdi></a>` : ''}${it.test ? `
        <a class="link-btn" href="#/tests/${encodeURIComponent(it.test)}">راهنمای آزمون</a>` : ''}</div></div>
    </div>`;
  }

  // The version picker: a label line and the two-way switch. data-k / data-v are what the click handler reads.
  function setupControls(p) {
    const b = (v, t) => `<button data-k="age" data-v="${v}" class="${p.age === v ? 'on' : ''}">${t}</button>`;
    return `<div class="setup-row"><div class="lbl">چند سالته؟</div>
        <div class="seg">${b('adult', '۱۶ سال و بالاتر')}${b('u16', 'زیر ۱۶ سال')}</div></div>
      <p class="lead" style="margin:8px 0 0">هر هفته ۳ جلسهٔ اصلی داری؛ جلسه‌های انتخابی را بر اساس نیازت اضافه کن.</p>`;
  }
  // Short, because Programme and Week draw it too (only when no version is chosen yet): a pill that opens Setup, or a banner that asks.
  const versionLine = () => prefs && prefs.age
    ? `<a class="pill green" href="#/setup">نسخهٔ ${AGE_LABEL[prefs.age] || AGE_LABEL.adult}</a>`
    : `<div class="card clay"><h3>هنوز نسخه‌ات را انتخاب نکرده‌ای</h3><p>الان نسخهٔ «۱۶ سال و بالاتر» نشان داده می‌شود.</p><a class="link-btn" href="#/setup">انتخاب نسخه</a></div>`;

  const PLACE = { gym: 'باشگاه', court: 'زمین تنیس', home: 'خانه' };
  const placePill = (s, cls) => (s && s.place ? pill(PLACE[s.place] || esc(s.place), cls) : '');
  const addonTitle = s => esc(String((s && s.title) || '').replace(/^\+\s*/, ''));   // the app adds its own "+"
  const sessionShort = s => (s.type === 'test' ? 'روز آزمون' : s.kind === 'addon' ? addonTitle(s) : `جلسهٔ ${esc(s.code)}`);

  /* ── Programme lookups ─────────────────────────────────────────────── */
  const blockRange = bl => { const [a, b] = String(bl.weeks).split('-').map(Number); return [a, b || a]; };
  const blockOf = week => (C.programme.blocks || []).find(bl => { const [a, b] = blockRange(bl); return week >= a && week <= b; });
  const weekData = week => (C.programme.weeks || []).find(w => w.week === week);
  function sessionsFor(week) {
    const w = weekData(week); if (!w) return null;
    const v = cur();
    const P = (w.plans || {})[v.age] || {};
    return { w, v, core: P.core || [], addons: P.addons || [] };
  }

  /* ── Views ─────────────────────────────────────────────────────────── */
  const view = () => $('#view');

  function acc(id, cls, title, body, open) {
    return `<div class="acc ${cls || ''} ${open ? 'open' : ''}" id="${id}">
      <button class="acc-head" aria-expanded="${open ? 'true' : 'false'}"><span>${title}</span>${CHEV}</button>
      <div class="acc-body">${body}</div></div>`;
  }

  // START: the cover (the walk-on picture, the level in the eyebrow, the one green button), then the intro, the version, the folds, how the book works.
  // The anchors #/start/safety, #/start/howto, #/start/u16 and #/start/whofor scroll to those ids (a fold opens too).
  function viewStart(anchor) {
    const s = C.start || {};
    const ul = a => `<ul class="list">${(a || []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
    // «سیستم آمادگی جسمانی تنیس · سطح ۲»: the name is the title, the level goes in the eyebrow with the length of the plan.
    const tp = String(s.title || '').split(' · '), lvl = tp.slice(1).join('، ');
    const kicker = lvl ? `${fa(16)} هفته، ${fa(esc(lvl))}` : 'کتاب راهنمای آمادگی جسمانی تنیس';   // number then word: «۱۶ هفته، سطح ۲», never «سطح ۲، ۱۶»
    // The one button: carry on where this phone left off (a week that exists), else week 1.
    const last = lastWeek(), N = last && C.programme && weekData(last) ? last : 0;
    const go = `<a class="btn primary big" href="#/programme/week/${N || 1}">${N ? 'ادامه: هفتهٔ ' + fa(N) : 'شروع هفتهٔ ۱'}${GO_TRI}</a>`;
    let h = banner({ art: artFor('start', '*'), tall: true, gear: true, help: true, kicker, title: esc(tp[0]), sub: dots(esc(s.subtitle || '')), foot: go });
    h += `<div class="section">`;
    if ((s.intro || []).length) h += `<p class="intro">${esc(s.intro[0])}</p>`;
    // The version: a door once chosen (it opens Setup); until then the picker itself, so the first tap is the choice.
    h += prefs
      ? `<a class="door" data-tour="version" href="#/setup"><span class="d-ic">${IC.person}</span><span class="d-b"><span class="d-l">نسخهٔ تو</span><span class="d-v">${AGE_LABEL[cur().age]}</span></span>${GO}</a>`
      : `<div class="card" data-tour="version"><h3>اول نسخهٔ خودت را انتخاب کن</h3><p class="lead">یک بار انتخاب کن؛ هر وقت خواستی عوضش کن. این انتخاب فقط روی همین گوشی می‌ماند.</p>${setupControls(draft)}</div>`;
    if (DEMO) h += demoIntro();
    // Before you start: three folds. The safety one asks the reader to look (the clay dot); so does the under-16 one for an under-16.
    let folds = '';
    if (s.safety) {
      const sf = s.safety;
      const body = `${sf.intro ? `<p class="acc-p">${esc(sf.intro)}</p>` : ''}${ul(sf.items)}
        ${(sf.redFlags || []).length ? `<div class="label" style="color:var(--clay-ink)">فوراً دست نگه دار و به پزشک مراجعه کن اگر…</div>${ul(sf.redFlags)}` : ''}`;
      folds += acc('safety', 'clay', esc(sf.title), body, anchor === 'safety');
    }
    if (s.whoFor) folds += acc('whofor', '', esc(s.whoFor.title), ul(s.whoFor.items), anchor === 'whofor');
    if (s.u16) folds += acc('u16', prefs && prefs.age === 'u16' ? 'clay' : '', esc(s.u16.title), ul(s.u16.items), anchor === 'u16');
    if (folds) h += `<div class="sec">قبل از شروع</div>${folds}`;
    // How the book works: numbered rows (not links), then the rest of the intro.
    const how = s.howToUse || [];
    if (how.length) h += `<div class="sec" id="howto">این کتاب چطور کار می‌کند</div>` + how.map((c, i) =>
      `<div class="list-row has-num">${pnum(i + 1)}<div class="lr-body"><span class="lr-title">${dots(esc(c.title))}</span><span class="lr-sub">${dots(esc(c.text))}</span></div></div>`).join('');
    const more = (s.intro || []).slice(1).map(p => `<p class="lead">${esc(p)}</p>`).join('');
    if (more) h += `<div class="more">${more}</div>`;
    h += `</div>`;
    view().innerHTML = h;
    if (anchor) { const el = document.getElementById(anchor); if (el) el.scrollIntoView({ block: 'start' }); }
  }

  // SETUP: the paper header, the picker, the account block (the buy block in the demo).
  function viewSetup() {
    viewSetupBase();
    const acc = accountBlock();
    if (acc) view().insertAdjacentHTML('beforeend', acc);
  }
  function viewSetupBase() {
    view().innerHTML = banner({ back: '#/start', kicker: 'تنظیم', title: 'نسخهٔ تو', sub: 'برنامه فقط نسخه‌ای را نشان می‌دهد که انتخاب کنی.' }) +
      `<div class="section">${setupControls(draft)}
       <p class="lead" style="margin-top:14px">این انتخاب فقط روی همین گوشی ذخیره می‌شود و به هیچ جا فرستاده نمی‌شود. هر وقت خواستی عوضش کن.</p>
       <a class="btn ghost setup-go" href="#/programme">رفتن به برنامه</a></div>`;
  }

  // The 16 weeks: four blocks, each a picture band, its goal as a grey line and four week tiles (a link each). An open week is a
  // white tile with the numeral solid; a locked one (the demo) is outlined grey on the paper; one not written yet is faded. The
  // last week of every block is its test week, captioned «آزمون». .block-card .weeks is the tour's selector.
  function viewProgramme() {
    const P = C.programme;
    let h = banner({ kicker: '۱۶ هفته، ۴ بلوک', title: 'برنامه', gear: true, help: true, meta: prefs ? versionLine() : '' });
    h += `<div class="section">${prefs ? '' : versionLine()}
      <p class="lead">هر هفته ۳ جلسهٔ اصلی: دو جلسه در باشگاه و یک جلسه روی زمین تنیس. اگر لازم داری، جلسه‌های انتخابی را هم اضافه کن.</p>`;
    (P.blocks || []).forEach((bl, i) => {
      const [a, b] = blockRange(bl);
      let weeks = '';
      for (let w = a; w <= b; w++) {
        const test = w === b, cap = `<span class="wl${test ? ' test' : ''}">${test ? 'آزمون' : 'هفته'}</span>`;
        const name = `هفتهٔ ${fa(w)}${test ? '، آزمون' : ''}`;
        weeks += weekData(w) ? `<a class="week open" href="#/programme/week/${w}" aria-label="${name}">${cap}${pnum(w, 'solid sm')}</a>`
          : DEMO ? `<a class="week locked" href="#/programme/week/${w}" aria-label="${name}، قفل">${cap}${pnum(w, 'off sm')}</a>`
          : `<span class="week soon" title="به‌زودی">${cap}${pnum(w, 'off sm')}</span>`;
      }
      const art = artFor('block', i + 1);
      h += `<div class="block-card"><div class="band ${art ? 'has-art' : ''}">${artLayer(art)}<div class="b-cap">
          <div class="eb">${a === b ? `بلوک ${fa(i + 1)}، هفتهٔ ${fa(a)}` : `بلوک ${fa(i + 1)}، هفته‌های ${fa(a)} تا ${fa(b)}`}</div><div class="b-t">${esc(bl.name)}</div></div></div>
        ${bl.goal ? `<p class="bc-goal">${esc(bl.goal)}</p>` : ''}<div class="weeks">${weeks}</div></div>`;
    });
    const ready = (P.weeks || []).map(w => w.week);
    h += DEMO ? `<p class="lead">در نسخهٔ نمایشی فقط هفتهٔ ${openWeeksText()} باز است. همهٔ ۱۶ هفته در نسخهٔ کامل است.</p></div>`
      : ready.length < 16 ? `<p class="lead">در این نسخهٔ نمونه این هفته‌ها آماده است: ${fa(ready.join('، '))}</p></div>` : `</div>`;
    view().innerHTML = h;
  }

  // A session on a week page: one paper row that opens the session. A core session's code is its numeral (an outlined letter);
  // an add-on has none; the test day wears a small stopwatch where the numeral would be. .session-card is the tour's selector.
  function sessionCard(week, s) {
    const href = `#/programme/week/${week}/${encodeURIComponent(s.code)}`;
    const mins = s.minutes ? fa(s.minutes) + ' دقیقه' : '';
    const place = s.place ? (PLACE[s.place] || esc(s.place)) : '';
    if (s.type === 'test') {
      const glyph = '<span class="lr-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M18.5 6.5l1.5-1.5"/></svg></span>';
      return `<a class="list-row has-num session-card test" href="${href}">${glyph}<span class="lr-body"><span class="lr-title">روز آزمون</span>
        <span class="lr-sub">${sepJoin([dots(esc(s.title || '')), fa((s.tests || []).length) + ' آزمون'])}</span></span>${GO}</a>`;
    }
    if (s.kind === 'addon') {
      return `<a class="list-row session-card addon" href="${href}"><span class="lr-body"><span class="lr-title">${addonTitle(s)}</span>
        <span class="lr-sub">${sepJoin([mins, esc(s.forWhom || '')])}</span></span>${GO}</a>`;
    }
    const count = (s.groups || []).filter(g => g.slot !== 'W').reduce((n, g) => n + (g.items || []).length, 0);
    return `<a class="list-row has-num session-card" href="${href}">${pnum(s.code)}<span class="lr-body"><span class="lr-title">${dots(esc(s.title))}</span>
      <span class="lr-sub">${sepJoin([place, mins, count ? 'گرم کردن و ' + fa(count) + ' تمرین' : ''])}</span></span>${GO}</a>`;
  }

  // One week: the block's picture as a cover, the week's note (Amir's line), the three core sessions, then the optional ones.
  function viewWeek(week) {
    const r = sessionsFor(week);
    if (!r && DEMO && blockOf(week)) {
      return viewLocked({ kind: 'week', item: String(week), back: '#/programme', kicker: 'برنامه', title: `هفتهٔ ${fa(week)}`,
        sub: esc('بلوک ' + (blockOf(week).name || '')),
        line: `در نسخهٔ نمایشی فقط هفتهٔ ${openWeeksText()} باز است. همهٔ ۱۶ هفته، با جلسه‌های اصلی و انتخابی، در نسخهٔ کامل است.` });
    }
    if (!r) { view().innerHTML = banner({ back: '#/programme', title: 'این هفته هنوز آماده نیست' }); return; }
    rememberWeek(week);
    const bl = blockOf(week) || {}, bi = (C.programme.blocks || []).indexOf(bl);
    let h = banner({ back: '#/programme', kicker: bi >= 0 ? `بلوک ${fa(bi + 1)}، ${esc(bl.name || '')}` : '', title: `هفتهٔ ${fa(week)}`,
      sub: dots(esc(String(r.w.title || '').replace(/^هفت(?:ه\u0654|\u06C0|ه)\s*[0-9۰-۹]+\s*[·،:\-–—]?\s*/, ''))), meta: AGE_LABEL[r.v.age], art: artFor('block', bi + 1), cover: true });
    h += `<div class="section">${prefs ? '' : versionLine()}`;
    if (r.w.note) h += `<div class="note">${esc(r.w.note)}</div>`;
    h += `<div class="sec">جلسه‌های اصلی</div>`;
    r.core.forEach(s => { h += sessionCard(week, s); });
    if (r.addons.length) {
      const g = C.programme.addonGuide;
      h += `<div class="sec">جلسه‌های انتخابی، بر اساس نیازت</div>`;
      if (g) h += acc('addonguide', '', esc(g.title || 'کدام جلسهٔ انتخابی؟'),
        `${g.intro ? `<p class="fact">${esc(g.intro)}</p>` : ''}<ul class="list">${(g.rules || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${g.note ? `<p class="lead">${esc(g.note)}</p>` : ''}`, false);
      r.addons.forEach(s => { h += sessionCard(week, s); });
    }
    h += `</div>`;
    view().innerHTML = h;
  }

  // The warm-up group (slot W) is ONE card with a tick list (ticks are never saved).
  function warmRows(items, stepMode) {
    return items.map((it, k) => {
      const ex = C.exercises[it.ex] || { name: it.ex };
      const name = stepMode ? `<span class="wname"><bdi>${esc(exName(ex))}</bdi></span>` : `<a class="wname" href="#/exercises/${encodeURIComponent(it.ex)}"><bdi>${esc(exName(ex))}</bdi></a>`;
      return `<div class="wrow ${stepMode && ST.wDone.has(k) ? 'done' : ''}" data-wi="${k}"><button class="wchk" aria-label="تیک: ${fa(k + 1)}">${fa(k + 1)}</button><span>${name}<span class="wdose">${doseLine(it)}</span></span></div>`;
    }).join('');
  }
  // The warm-up is ONE row that opens into the tick list. It keeps the exercise row's parts (.ex, .ex-main, .ex-detail), so the
  // same click toggles it; the thirteen movements and their ticks are warmRows().
  function warmCard(g) {
    const items = g.items || [];
    return `<div class="ex warm">
      <button class="ex-main" aria-expanded="false">
        <span class="ex-body"><span class="ex-name">${fa(items.length)} حرکت، به ترتیب</span><span class="ex-sub">تیک زدن فقط برای راحتی خودت است</span></span>
        ${CHEV}
      </button>
      <div class="ex-detail"><div class="wlist">${warmRows(items, false)}</div></div>
    </div>`;
  }

  function findSession(week, code) {
    const r = sessionsFor(week); if (!r) return null;
    const s = r.core.concat(r.addons).find(x => String(x.code) === String(code));
    return s ? { r, s } : null;
  }

  // Test day (replaces the last session of weeks 4, 8, 12 and 16). Links to the test pages.
  function viewTestDay(week, r, s) {
    const T = (C.tests && C.tests.tests) || [];
    let h = banner({ back: `#/programme/week/${week}`, kicker: `هفتهٔ ${fa(week)}، ${AGE_LABEL[r.v.age]}`, title: 'روز آزمون', sub: dots(esc(s.title || '')),
      art: artFor('testday', '*'), cover: true, meta: sepJoin([s.place ? (PLACE[s.place] || esc(s.place)) : '', s.minutes ? fa(s.minutes) + ' دقیقه' : '']) });
    h += `<div class="section">${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}<div class="sec">آزمون‌های این روز</div>`;
    (s.tests || []).forEach((id, k) => {
      const t = T.find(x => x.id === id);
      const name = t ? t.title : ((s.testTitles || {})[id] || id);
      h += t ? `<a class="list-row has-num" href="#/tests/${encodeURIComponent(id)}">${pnum(k + 1)}<span class="lr-body"><span class="lr-title">${esc(name)}</span>${t.record ? `<span class="lr-sub">${esc(t.record)}</span>` : ''}</span>${GO}</a>`
             : `<div class="list-row has-num soon">${pnum(k + 1, 'off')}<span class="lr-body"><span class="lr-title">${esc(name)}</span><span class="lr-sub">راهنمای این آزمون به‌زودی</span></span></div>`;
    });
    h += `<p class="lead closing">نتیجه‌ها را روی برگهٔ نتایج بنویس. اینجا چیزی ذخیره نمی‌شود.</p></div>`;
    view().innerHTML = h;
  }

  // A session: the room's picture as a cover with the one green button (step by step) inside it, then the warm-up and each
  // group of exercises as a titled list of paper rows. The groups' slot codes (P1, L2…) sit quiet at the end of the title line.
  function viewSession(week, code) {
    const f = findSession(week, code);
    if (!f && DEMO && !weekData(week) && blockOf(week)) return viewWeek(week);   // a locked week
    if (!f) { view().innerHTML = banner({ back: `#/programme/week/${week}`, title: 'این جلسه پیدا نشد' }); return; }
    const { r, s } = f;
    rememberWeek(week);
    if (s.type === 'test') return viewTestDay(week, r, s);
    const addon = s.kind === 'addon';
    let n = 0;
    let h = banner({ back: `#/programme/week/${week}`, kicker: `هفتهٔ ${fa(week)}، ${addon ? 'جلسهٔ انتخابی' : 'جلسهٔ ' + esc(s.code)}`,
      title: addon ? addonTitle(s) : dots(esc(s.title)), art: artFor('place', s.place), cover: true,
      meta: sepJoin([s.minutes ? fa(s.minutes) + ' دقیقه' : '', s.place ? (PLACE[s.place] || esc(s.place)) : '', AGE_LABEL[r.v.age]]),
      foot: `<div class="cta-bar"><button class="btn primary" data-step-open="${week}|${esc(s.code)}">شروع جلسه، قدم‌به‌قدم${GO_TRI}</button></div>` });
    h += `<div class="section">`;
    (s.groups || []).forEach(g => {
      if (g.slot === 'W') { h += `<div class="sec">${dots(esc(g.title))}</div>` + warmCard(g); return; }
      h += `<div class="sec">${dots(esc(g.title))}${g.slot ? `<span class="sec-code" dir="ltr">${esc(g.slot)}</span>` : ''}</div>`;
      (g.items || []).forEach(it => { n++; h += exRow(it, n); });
    });
    h += `</div>`;
    view().innerHTML = h;
  }

  let exFilter = 'all', exQuery = '';
  function exMatches(id, ex) {
    if (exFilter !== 'all' && !String(ex.slot || '').startsWith(exFilter)) return false;
    if (!exQuery) return true;
    const hay = norm([ex.name, ex.nameEn, ex.slotTitle, ex.purpose, (ex.tags || []).map(t => REGION_FA[t] || t).join(' ')].join(' '));
    return norm(exQuery).split(/\s+/).every(q => hay.includes(q));
  }
  function exListHtml() {
    const rows = Object.entries(C.exercises).filter(([id, ex]) => exMatches(id, ex))
      .sort((a, b) => (isLocked(a[1]) - isLocked(b[1])) || String(a[1].slot).localeCompare(String(b[1].slot)));   // demo: open ones first
    if (!rows.length) return `<div class="empty">تمرینی پیدا نشد.</div>`;
    return rows.map(([id, ex]) => `<a class="list-row ${isLocked(ex) ? 'locked' : ''}" href="#/exercises/${encodeURIComponent(id)}">
      <span class="lr-body"><span class="lr-title"><bdi>${esc(exName(ex))}</bdi></span><span class="lr-sub">${esc(ex.slotTitle || '')}</span></span>
      ${isLocked(ex) ? LOCK : GO}</a>`).join('');
  }
  function viewExercises() {
    const all = Object.values(C.exercises), open = all.filter(ex => !isLocked(ex)).length;
    view().innerHTML = banner({ kicker: 'کتابخانهٔ حرکت‌ها', title: 'تمرین‌ها', help: true,
      sub: sepJoin([fa(all.length) + ' تمرین', DEMO ? `${fa(open)} تمرین هفتهٔ ${openWeeksText()} باز است` : 'جست‌وجو کن یا یک دسته انتخاب کن']) }) +
      `<div class="section"><input class="search" id="exq" type="search" placeholder="جست‌وجو: زانو، پرش، اسکوات…" value="${esc(exQuery)}">
       <div class="chips">${GROUPS.map(g => `<button class="chip ${exFilter === g.key ? 'on' : ''}" data-filter="${g.key}">${g.label}</button>`).join('')}</div>
       <div id="exlist">${exListHtml()}</div></div>`;
  }

  function viewExercise(id) {
    const ex = C.exercises[id];
    if (!ex) { view().innerHTML = banner({ back: '#/exercises', title: 'این تمرین پیدا نشد' }); return; }
    if (isLocked(ex)) return viewLocked({ kind: 'exercise', item: id, back: '#/exercises', kicker: esc(ex.slotTitle || 'تمرین'),
      title: `<bdi>${esc(exName(ex))}</bdi>`, line: 'نکته‌های اجرا و اشتباه‌های رایج این تمرین در نسخهٔ کامل است.' });
    const v = cur(), uses = [];
    const seen = new Set();
    (C.programme.weeks || []).forEach(w => { const P = (w.plans || {})[v.age] || {};
      (P.core || []).concat(P.addons || []).forEach(s => (s.groups || []).forEach(g => (g.items || []).forEach(it => {
        const key = w.week + '|' + s.code;
        if ((it.ex === id || it.alt === id) && !seen.has(key)) { seen.add(key); uses.push({ w: w.week, s }); }
      }))); });
    let h = banner({ back: '#/exercises', kicker: esc(ex.slotTitle || ''), title: `<bdi>${esc(exName(ex))}</bdi>` });
    h += `<div class="section">${exFacts(ex, null, { full: true })}`;
    if (uses.length) {
      h += `<div class="sec">در برنامهٔ تو</div>` + uses.map(u =>
        `<a class="list-row" href="#/programme/week/${u.w}/${encodeURIComponent(u.s.code)}"><span class="lr-body"><span class="lr-title">هفتهٔ ${fa(u.w)}، ${sessionShort(u.s)}</span><span class="lr-sub">${u.s.kind === 'addon' ? 'جلسهٔ انتخابی' : dots(esc(u.s.title))}</span></span>${GO}</a>`).join('');
    }
    view().innerHTML = h + `</div>`;
  }

  // The lessons in reading order (by `order`); a lesson's number is its place here, on Learn's rows and in its own kicker.
  const lessonsOrdered = () => ((C.learn && C.learn.lessons) || []).slice().sort((x, y) => (x.order || 999) - (y.order || 999));
  const lessonGroup = l => l.group || 'درس‌ها';
  // Lesson and test TEXT is content: esc() it, and draw a " · " in it as the short bar (never a dot next to a Persian digit).
  const tx = s => dots(esc(s));

  // Learn (Centre Court): the paper header, then one shelf per group: a photo band over its lessons as numbered rows. Locked rows
  // keep their numeral (grey) and a drawn lock. The tour rings the first `.section .list-row`.
  function viewLearn() {
    const L = lessonsOrdered();
    const groups = [];
    L.forEach(l => { const name = lessonGroup(l); let g = groups.find(x => x.name === name); if (!g) groups.push(g = { name, items: [] }); g.items.push(l); });
    // 'For: …' only where a lesson is for someone other than the usual reader (the parents' guide): on every row it was noise.
    const usual = (() => { const n = {}; L.forEach(l => { if (l.audience) n[l.audience] = (n[l.audience] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; })();
    const row = l => { const pos = L.indexOf(l) + 1, lk = isLocked(l);
      const sub = [tx(l.summary || ''), l.audience && l.audience !== usual ? `برای: ${tx(l.audience)}` : ''].filter(Boolean).join(' ');
      // two digits at the full numeral size are exactly the 44 px column, so a lesson numbered 10 or more takes the small numeral
      return `<a class="list-row has-num ${lk ? 'locked' : ''}" href="#/learn/${encodeURIComponent(l.id)}">${pnum(pos, [lk ? 'off' : '', pos > 9 ? 'sm' : ''].filter(Boolean).join(' '))}<span class="lr-body"><span class="lr-title">${esc(l.title)}</span>${sub ? `<span class="lr-sub clamp">${sub}</span>` : ''}</span>${lk ? LOCK : GO}</a>`; };
    const shelf = (g, i) => (groups.length > 1
      ? `<div class="band">${artLayer(artFor('lesson', g.items[0].id))}<div class="b-cap"><div class="eb">بخش ${fa(i + 1)}</div><div class="b-t">${esc(g.name)}</div></div></div>` : '') + g.items.map(row).join('');
    view().innerHTML = banner({ kicker: `${fa(L.length)} درس کوتاه`, title: 'آموزش', help: true, sub: 'هر چیزی که برای تمرین درست باید بدانی، کوتاه و ساده.' }) +
      `<div class="section">${groups.map(shelf).join('')}</div>`;
  }

  // A lesson: a cover with its picture, then the prose on the paper (app.css, "Lessons & tests").
  function viewLesson(id) {
    const L = lessonsOrdered(), at = L.findIndex(x => x.id === id), l = L[at];
    if (!l) { view().innerHTML = banner({ back: '#/learn', title: 'این درس پیدا نشد' }); return; }
    const kicker = `درس ${fa(at + 1)}، ${esc(lessonGroup(l))}`;
    if (isLocked(l)) return viewLocked({ kind: 'lesson', item: id, back: '#/learn', kicker, title: esc(l.title),
      sub: tx(l.summary || ''), line: `این درس و ${fa(lockedCount(L) - 1)} درس دیگر در نسخهٔ کامل است.` });
    let h = banner({ back: '#/learn', kicker, title: esc(l.title), sub: tx(l.summary || ''), art: artFor('lesson', id) }) + `<div class="section prose">`;
    (l.sections || []).forEach(sec => {
      if (sec.h) h += `<h3>${tx(sec.h)}</h3>`;
      (sec.p || []).forEach(p => { h += `<p>${tx(p)}</p>`; });
      if (sec.list && sec.list.length) h += `<ul class="list">${sec.list.map(i => `<li>${tx(i)}</li>`).join('')}</ul>`;
      if (sec.ol && sec.ol.length) h += `<ol class="steps">${sec.ol.map(i => `<li>${tx(i)}</li>`).join('')}</ol>`;
      if (sec.callout) h += `<div class="callout">${tx(sec.callout)}</div>`;
      if (sec.warn) h += `<div class="card warn"><p>${tx(sec.warn)}</p></div>`;
    });
    view().innerHTML = h + `</div>`;
  }

  /* ── The Ceiling (سقف) — copied from program.html, in Farsi. Nothing is saved. ── */
  // RPE 8 on a set of 5 means 2 reps were left, so the set in you was 7.
  //   reps in reserve = 10 − RPE      effective reps = reps + reps in reserve
  // Past 10 effective reps the rep-max maths loses its accuracy, so it says so instead.
  const ORM_MAX_EFFECTIVE = 10;
  const ORM_ROUND_KG = 2.5;   // the smallest real plate jump
  function toNum(v) {
    const t = String(v == null ? '' : v)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[٫,]/g, '.');
    const m = t.match(/\d+(?:\.\d+)?/);
    const n = m ? parseFloat(m[0]) : NaN;
    return n > 0 ? n : null;
  }
  // Epley on effective reps. A true single at RPE 10 estimates as itself.
  function estimateOneRM(kg, reps, rpe) {
    const w = Number(kg), r = Number(reps), e = Number(rpe);
    if (!(w > 0) || !(r > 0) || !(e > 0)) return null;
    const effective = r + Math.max(0, 10 - e);
    if (effective > ORM_MAX_EFFECTIVE) return null;
    const raw = effective <= 1 ? w : w * (1 + effective / 30);
    return Math.round(raw / ORM_ROUND_KG) * ORM_ROUND_KG;
  }
  function ormQuality(eff) {
    if (eff <= 3) return { label: 'دقیق', cls: 'g1', hint: 'سنگین، و نزدیک به حدت متوقف شدی. بهتر از این نمی‌شود.' };
    if (eff <= 6) return { label: 'خوب', cls: 'g2', hint: 'خوب است. نزدیک‌تر به یک تکرار دقیق‌تر می‌شود، اگر سن و تجربه‌ات اجازه بدهد.' };
    return { label: 'تقریبی', cls: 'g3', hint: 'ست طولانی بود، پس فقط یک راهنمای کلی است. تکرار کمتر دقیق‌تر است، اگر سن و تجربه‌ات اجازه بدهد.' };
  }
  function ormCalc(t) {
    const help = (t.calcHelp || []).map(x => `<p>${x.b ? `<b>${esc(x.b)}</b> ` : ''}${esc(x.t || '')}</p>`).join('');
    const field = (f, label, mode, cls) => `<label class="orm-field ${cls || ''}"><input data-f="${f}" type="text" inputmode="${mode}" autocomplete="off" aria-label="${label}"><span>${label}</span></label>`;
    return `<div class="card orm">
      <h3>${esc(t.calcTitle || 'سقف')}</h3>
      ${t.calcIntro ? `<p class="lead">${esc(t.calcIntro)}</p>` : ''}
      <div class="orm-inputs">${field('kg', 'کیلوگرم', 'decimal')}${field('rp', 'تکرار', 'numeric')}${field('rpe', 'RPE', 'decimal')}</div>
      <div class="orm-out"><b>—</b></div>
      <div class="orm-grade"></div>
      <div class="orm-from">وزنه، تکرار و RPE را وارد کن.</div>
      ${field('bw', 'وزن بدن (اختیاری)', 'decimal', 'wide')}
      <div class="orm-ratio"></div>
      <p class="orm-note">اینجا چیزی ذخیره نمی‌شود. عدد را روی برگهٔ نتایج بنویس.</p>
    </div>` + (help ? acc('ormhelp', '', esc(t.calcHelpTitle || 'این چطور کار می‌کند؟'), help, false) : '');
  }
  // Live recompute; tells "not filled in yet" apart from "too many reps to be honest about".
  const faN = v => fa(v).replace(/\./g, '٫');   // Persian decimal separator
  function paintOrm(box) {
    const val = f => { const i = $(`input[data-f="${f}"]`, box); return i ? toNum(i.value) : null; };
    const kg = val('kg'), rp = val('rp'), rpe = val('rpe'), bw = val('bw');
    const out = $('.orm-out', box), grade = $('.orm-grade', box), from = $('.orm-from', box), ratio = $('.orm-ratio', box);
    const est = estimateOneRM(kg, rp, rpe);
    if (est == null) {
      out.innerHTML = '<b>—</b>'; grade.textContent = ''; grade.className = 'orm-grade'; ratio.textContent = '';
      if (kg > 0 && rp > 0 && rpe > 0) {
        const rir = Math.max(0, 10 - rpe), eff = rp + rir;
        from.innerHTML = `${faN(rp)} تکرار با ${faN(rir)} تکرار باقی یعنی <b>${faN(eff)} تکرار تا ناتوانی</b>.<br>بیشتر از ${faN(ORM_MAX_EFFECTIVE)}، حساب فقط یک حدس است، نه تخمین. ستی با تکرار کمتر لازم است.`;
      } else from.textContent = 'وزنه، تکرار و RPE را وارد کن.';
      return;
    }
    const rir = Math.max(0, 10 - rpe), eff = rp + rir, q = ormQuality(eff);
    const tank = rir === 0 ? 'هیچ تکراری در تو نمانده بود' : `${faN(rir)} تکرار دیگر در تو مانده بود`;
    out.innerHTML = `<b>≈ ${faN(est)}</b><i>کیلوگرم برای یک تکرار</i>`;
    grade.innerHTML = `${q.label}${SEP}<em>چقدر به آن اعتماد کنی</em>`;
    grade.className = 'orm-grade ' + q.cls;
    from.innerHTML = `${tank}<br>${q.hint}`;
    ratio.textContent = bw > 0 ? `یعنی ${faN((est / bw).toFixed(2))} برابر وزن بدنت. در زمین تنیس، قدرت نسبت به جثه از خودِ کیلوها مهم‌تر است.` : '';
  }
  document.addEventListener('input', e => { const box = e.target && e.target.closest && e.target.closest('.orm'); if (box) paintOrm(box); });

  /* ── Yo-Yo IR1 player: beeps on the published timetable (Bangsbo 2008). Nothing is saved. ── */
  // [level, km/h, runs]. One run = 2 × 20 m, then 10 s active recovery (2 × 5 m jog).
  const YOYO_LEVELS = [[5, 10, 1], [9, 12, 1], [11, 13, 2], [12, 13.5, 3], [13, 14, 4],
    [14, 14.5, 8], [15, 15, 8], [16, 15.5, 8], [17, 16, 8], [18, 16.5, 8], [19, 17, 8],
    [20, 17.5, 8], [21, 18, 8], [22, 18.5, 8], [23, 19, 8]];
  const YOYO_RECOVERY = 10, YOYO_COUNTDOWN = 5;
  const faD = v => fa(v).replace(/\./g, '٫');
  const YY = { running: false, ctx: null, gain: null, t0: 0, runs: [], events: [], next: 0, tick: null, lock: null, result: 0, finished: false, armed: 0 };
  function yoyoPlan() {
    const runs = []; let t = YOYO_COUNTDOWN, dist = 0;
    YOYO_LEVELS.forEach(([lv, kmh, n]) => {
      const leg = 72 / kmh;   // seconds per 20 m at this speed
      for (let b = 1; b <= n; b++) {
        dist += 40;
        runs.push({ lv, b, n, kmh, go: t, turn: t + leg, home: t + 2 * leg, dist, newLevel: b === 1 });
        t += 2 * leg + YOYO_RECOVERY;
      }
    });
    return runs;
  }
  function yoyoEvents(runs) {
    const ev = [];
    runs.forEach(r => {
      [3, 2, 1].forEach(k => ev.push({ t: r.go - k, f: 520, d: 0.08, v: 0.25 }));   // get ready
      if (r.newLevel) { ev.push({ t: r.go, f: 1175, d: 0.16, v: 0.9 }); ev.push({ t: r.go + 0.2, f: 1175, d: 0.16, v: 0.9 }); }
      else ev.push({ t: r.go, f: 880, d: 0.3, v: 0.9 });
      ev.push({ t: r.turn, f: 880, d: 0.3, v: 0.9 });
      ev.push({ t: r.home, f: 880, d: 0.3, v: 0.9 });
    });
    return ev.sort((a, b) => a.t - b.t);
  }
  function yyTone(at, freq, dur, vol) {
    const o = YY.ctx.createOscillator(), g = YY.ctx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(YY.gain);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
    g.gain.setValueAtTime(vol, at + dur - 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.start(at); o.stop(at + dur + 0.02);
  }
  async function yyKeepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) YY.lock = await navigator.wakeLock.request('screen');
      else if (!on && YY.lock) { await YY.lock.release(); YY.lock = null; }
    } catch (e) { /* not supported: fine */ }
  }
  function yyAudio() {
    unlockAudio(); YY.ctx = ST.audio; if (!YY.ctx) return false;
    YY.gain = YY.ctx.createGain(); YY.gain.gain.value = 1; YY.gain.connect(YY.ctx.destination);
    return true;
  }
  function yyTestSound() {
    if (!yyAudio()) return;
    const now = YY.ctx.currentTime + 0.05;
    [0, 0.45, 0.9].forEach(k => yyTone(now + k, 880, 0.3, 0.9));
  }
  function yyState(now) {
    const R = YY.runs;
    if (now < R[0].go) return { phase: 'count', left: R[0].go - now, r: R[0], done: 0 };
    let i = 0; while (i + 1 < R.length && R[i + 1].go <= now) i++;
    const r = R[i], done = now >= r.home ? i + 1 : i;
    if (now < r.turn) return { phase: 'out', left: r.turn - now, r, done };
    if (now < r.home) return { phase: 'back', left: r.home - now, r, done };
    const nx = R[i + 1];
    return { phase: 'rest', left: nx ? nx.go - now : 0, r: nx || r, next: !!nx, done };
  }
  const yyLevelText = (r, next) => `${next ? 'بعدی: ' : ''}سطح ${fa(r.lv)}، رفت‌وبرگشت ${fa(r.b)} از ${fa(r.n)}`;
  function yyPaint(now) {
    const el = $('#yoyo'); if (!el || !YY.running) return;
    const st = yyState(now);
    const label = { count: 'آماده، پشت خط شروع', out: 'بدو تا خط ۲۰ متر', back: 'برگرد به خط شروع', rest: 'ریکاوری: آرام تا خط ۵ متر و برگرد' }[st.phase];
    el.dataset.phase = st.phase;
    $('.yy-phase', el).textContent = label;
    $('.yy-left', el).textContent = faD(Math.max(0, st.left).toFixed(1));
    $('.yy-level', el).textContent = yyLevelText(st.r, st.phase === 'rest' && st.next);
    $('.yy-speed', el).textContent = `${faD(st.r.kmh)} کیلومتر بر ساعت`;
    $('.yy-dist', el).textContent = `${fa(st.done * 40)} متر`;
  }
  function yyLoop() {
    if (!YY.running) return;
    const now = YY.ctx.currentTime - YY.t0;
    while (YY.next < YY.events.length && YY.events[YY.next].t < now + 1.5) {
      const e = YY.events[YY.next++];
      if (e.t >= now - 0.05) yyTone(YY.t0 + e.t, e.f, e.d, e.v);
    }
    yyPaint(now);
    if (now > YY.runs[YY.runs.length - 1].home + 1) yyStop(true);
  }
  function yyStart() {
    if (!yyAudio()) return;
    YY.runs = yoyoPlan(); YY.events = yoyoEvents(YY.runs); YY.next = 0;
    YY.t0 = YY.ctx.currentTime + 0.3; YY.running = true; YY.finished = false; YY.armed = 0;
    yyKeepAwake(true);
    YY.tick = setInterval(yyLoop, 100); yyLoop();
  }
  // After the second miss, the last run whose end beep has passed was the missed one: count one less.
  function yyStop(finished) {
    if (!YY.running) return;
    const now = YY.ctx.currentTime - YY.t0;
    YY.running = false; clearInterval(YY.tick); YY.tick = null;
    try { YY.gain.gain.setValueAtTime(0, YY.ctx.currentTime); YY.gain.disconnect(); } catch (e) { /* already gone */ }
    yyKeepAwake(false);
    const done = now < YY.runs[0].go ? 0 : yyState(now).done;
    YY.finished = !!finished;
    YY.result = finished ? done : Math.max(0, done - 1);
    yyRenderResult();
  }
  function yyShell(inner, closable) {
    let el = $('#yoyo');
    if (!el) { el = document.createElement('div'); el.id = 'yoyo'; el.className = 'yoyo'; document.body.appendChild(el); }
    el.hidden = false; el.dataset.phase = ''; document.body.style.overflow = 'hidden';
    el.innerHTML = (closable ? `<div class="yy-top"><button class="yy-x" data-yy="close" aria-label="بستن">✕</button></div>` : '') + `<div class="yy-body">${inner}</div>`;
  }
  function yyOpen() {
    yyShell(`<div class="yy-level">آزمون یو-یو (Yo-Yo IR1)</div>
      <div class="yy-phase">پشت خط شروع بایست</div>
      <p class="yy-hint">صدای گوشی را تا آخر زیاد کن و صدا را امتحان کن. صفحه تا آخر آزمون روشن می‌ماند؛ از این صفحه بیرون نرو. کمک‌کننده اخطارها را می‌شمارد و بعد از دومین دیر رسیدن، «پایان آزمون» را دو بار می‌زند.</p>
      <button class="btn ghost" data-yy="testsound">امتحان صدا</button>
      <button class="btn primary" data-yy="start">شروع آزمون${GO_TRI}</button>`, true);
  }
  function yyRenderRunning() {
    yyShell(`<div class="yy-level"></div><div class="yy-speed"></div>
      <div class="yy-left"></div><div class="yy-phase"></div>
      <div class="yy-dist-l">مسافتِ تمام‌شده</div><div class="yy-dist"></div>
      <button class="btn stop" data-yy="stop">پایان آزمون</button>`, false);
  }
  function yyRenderResult() {
    const R = YY.runs, n = YY.result, r = n > 0 ? R[n - 1] : null, dist = n * 40;
    yyShell(`<div class="yy-phase">${YY.finished ? 'همهٔ سطح‌ها تمام شد!' : 'آزمون تمام شد'}</div>
      <p class="yy-hint">مسافت را روی آخرین رفت‌وبرگشتی بگذار که سر وقت تمام شد.</p>
      <div class="yy-adj"><button data-yy="minus" aria-label="۴۰ متر کمتر">− ۴۰</button><div class="yy-big">${fa(dist)}<small> متر</small></div><button data-yy="plus" aria-label="۴۰ متر بیشتر">+ ۴۰</button></div>
      <div class="yy-level">${r ? `آخرین سطح: ${fa(r.lv)}٫${fa(r.b)}` : 'هنوز هیچ رفت‌وبرگشتی تمام نشده'}</div>
      ${r ? `<div class="yy-vo2">VO2max تخمینی ≈ ${faD((dist * 0.0084 + 36.4).toFixed(1))}</div><div class="yy-unit">میلی‌لیتر اکسیژن برای هر کیلوگرم در دقیقه</div>` : ''}
      <p class="yy-note">این تخمین از فرمول Bangsbo است و برای یک نفر ممکن است چند واحد اشتباه باشد. برای مقایسه با خودت، مسافت را بنویس. اینجا چیزی ذخیره نمی‌شود.</p>
      <button class="btn primary" data-yy="close">بستن</button>`, true);
  }
  const yoyoCard = () => `<div class="card yy-card"><h3>صدای آزمون</h3><p>بوق‌ها طبق جدول منتشرشدهٔ Yo-Yo IR1 پخش می‌شوند: هر رفت‌وبرگشت ۲ × ۲۰ متر، بعد ۱۰ ثانیه ریکاوری، و هر سطح سریع‌تر. در پایان، مسافت و VO2max تخمینی را نشان می‌دهد. چیزی ذخیره نمی‌شود.</p><button class="btn primary" data-yy="open">باز کردن صفحهٔ آزمون${GO_TRI}</button></div>`;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-yy]'); if (!b) return;
    const a = b.dataset.yy;
    if (a === 'open') yyOpen();
    else if (a === 'testsound') yyTestSound();
    else if (a === 'start') { yyRenderRunning(); yyStart(); }
    else if (a === 'stop') {
      // Two taps, so a brush against the screen can't end a test.
      if (YY.armed && Date.now() - YY.armed < 3000) { YY.armed = 0; yyStop(false); }
      else { YY.armed = Date.now(); b.textContent = 'برای پایان، دوباره بزن'; setTimeout(() => { if (YY.running && b.isConnected) b.textContent = 'پایان آزمون'; }, 3000); }
    }
    else if (a === 'minus' || a === 'plus') { YY.result = Math.min(YY.runs.length, Math.max(0, YY.result + (a === 'plus' ? 1 : -1))); yyRenderResult(); }
    else if (a === 'close' && !YY.running) { const el = $('#yoyo'); if (el) { el.hidden = true; el.innerHTML = ''; } document.body.style.overflow = ''; }
  });
  document.addEventListener('visibilitychange', () => {
    if (!YY.running || document.visibilityState !== 'visible') return;
    yyKeepAwake(true); if (YY.ctx && YY.ctx.state === 'suspended') YY.ctx.resume();
  });

  const ulist = a => (a && a.length) ? `<ul class="list">${a.map(i => `<li>${tx(i)}</li>`).join('')}</ul>` : '';
  const olist = a => (a && a.length) ? `<ol class="steps">${a.map(i => `<li>${tx(i)}</li>`).join('')}</ol>` : '';

  function testDayBody(D) {
    let b = '';
    if (D.intro) b += `<p>${tx(D.intro)}</p>`;
    if (D.ready) b += `<div class="label">فقط اگر همهٔ این‌ها درست است، امروز آزمون بده</div>${ulist(D.ready)}`;
    if (D.readyNote) b += `<p class="lead">${tx(D.readyNote)}</p>`;
    if (D.order) b += `<div class="label">ترتیب و استراحت</div>${olist(D.order)}`;
    if (D.orderNote) b += `<p class="lead">${tx(D.orderNote)}</p>`;
    if (D.warmup) b += `<div class="label">گرم کردن روز آزمون، هر بار همین، به همین ترتیب</div>${ulist(D.warmup)}`;
    if (D.split) b += `<p>${tx(D.split)}</p>`;
    return b;
  }

  // Tests (Centre Court): a cover with the test-day picture; the why as a quiet sand note; the test-day fold; the tests as numbered
  // rows (a numeral for the ones on test day, none for the optional ones). The tour rings the first `.section .list-row`, and the
  // last tour step rings the cover's ؟ (.bhelp) here.
  function viewTests() {
    const T = (C.tests && C.tests.tests) || [], D = C.tests && C.tests.day;
    const row = (t, k) => { const lk = isLocked(t), sub = sepJoin([t.badge ? `<b>${tx(t.badge)}</b>` : '', tx(t.why || '')]);
      return `<a class="list-row ${k ? 'has-num' : ''} ${lk ? 'locked' : ''}" href="#/tests/${encodeURIComponent(t.id)}">${k ? pnum(k, lk ? 'off' : '') : ''}<span class="lr-body"><span class="lr-title">${esc(t.title)}</span>${sub ? `<span class="lr-sub clamp">${sub}</span>` : ''}</span>${lk ? LOCK : GO}</a>`; };
    const onDay = T.filter(t => !t.optional), extra = T.filter(t => t.optional);
    let h = banner({ kicker: 'آزمون‌های ساده', title: 'آزمون', help: true, sub: 'با متر، کرنومتر و یک همراه. ببین تمرین‌ها جواب می‌دهند یا نه.', art: artFor('testday', '*') }) +
      `<div class="section"><div class="card green"><h3>چرا آزمون می‌دهیم؟</h3><p>قبل از شروع، و در هفتهٔ کم‌حجم هر بلوک (هفته‌های ۴، ۸، ۱۲ و ۱۶)، چند آزمون ساده بده. اگر هر بار شرایط را یکسان نگه داری، می‌بینی بدنت واقعاً بهتر می‌شود یا نه. آزمون اختیاری است؛ برنامه بدون آن هم کار می‌کند.</p></div>`;
    if (D) h += acc('testday', '', esc(D.title || 'روز آزمون'), testDayBody(D), false);
    if (onDay.length) h += `<div class="sec">روز آزمون، به همین ترتیب</div>${onDay.map((t, k) => row(t, k + 1)).join('')}`;
    if (extra.length) h += `<div class="sec">بیرون از روز آزمون</div>${extra.map(t => row(t, 0)).join('')}`;
    view().innerHTML = h + `</div>`;
  }

  // One test: a cover with its picture, then the prose on the paper (the same as a lesson's), the calculator or the Yo-Yo card where
  // the test has one, and the two tables (the RM guide, the results sheet) as clean tables that scroll sideways inside their own box.
  function viewTest(id) {
    const T = (C.tests && C.tests.tests) || [], t = T.find(x => x.id === id);
    if (!t) { view().innerHTML = banner({ back: '#/tests', title: 'این آزمون پیدا نشد' }); return; }
    if (isLocked(t)) return viewLocked({ kind: 'test', item: id, back: '#/tests', kicker: 'آزمون', title: esc(t.title),
      why: t.why, pills: (t.player ? pill('صدای آزمون داخل اپ', 'green') : '') + (t.calc ? pill('ماشین‌حساب سقف داخل اپ', 'green') : ''),
      line: `این آزمون و ${fa(lockedCount(T) - 1)} آزمون دیگر، با راهنمای کامل و برگهٔ نتایج، در نسخهٔ کامل است.` });
    const sh = t.sheet || {};
    const cols = sh.cols || ['تلاش ۱', 'تلاش ۲', 'تلاش ۳', 'عدد نهایی'];
    const rows = sh.rows || ['هفتهٔ ۰، روز اول', 'هفتهٔ ۰، روز دوم', 'هفتهٔ ۴', 'هفتهٔ ۸', 'هفتهٔ ۱۲', 'هفتهٔ ۱۶'];
    let h = banner({ back: '#/tests', kicker: t.badge ? `آزمون، ${tx(t.badge)}` : 'آزمون', title: esc(t.title), art: artFor('test', id) }) + `<div class="section prose">`;
    if (t.why) h += `<h3>چرا این آزمون؟</h3><p>${tx(t.why)}</p>`;
    if (t.caution) h += `<div class="card warn"><h3>${tx(t.cautionTitle || 'احتیاط')}</h3><p>${tx(t.caution)}</p></div>`;
    if (t.rmGuide) h += `<h3>${tx(t.rmTitle || 'کدام RM؟')}</h3><div class="table-wrap"><table class="rmg"><thead><tr><th>شما</th><th>آزمون</th><th>برچسب</th></tr></thead><tbody>${t.rmGuide.map(r => `<tr><td>${tx(r.who)}</td><td><bdi>${esc(r.rm)}</bdi></td><td>${tx(r.note || '')}</td></tr>`).join('')}</tbody></table></div>`;
    if (t.rmWhy) h += t.rmWhy.map(x => `<p>${x.b ? `<b>${tx(x.b)}</b> ` : ''}${tx(x.t || '')}</p>`).join('');
    if (t.equipment) h += `<h3>وسایل</h3>${ulist(t.equipment)}`;
    if (t.setup) h += `<h3>آماده‌سازی</h3>${olist(t.setup)}`;
    if (t.helper) h += `<div class="card green"><h3>${tx(t.helperTitle || 'کار همراه تو')}</h3><p>${tx(t.helper)}</p></div>`;
    if (t.steps) h += `<h3>انجام آزمون</h3>${olist(t.steps)}`;
    if (t.tries) h += `<h3>چند بار؟</h3><p>${tx(t.tries)}</p>`;
    if (t.record) h += `<div class="callout">چه عددی یادداشت کنی: ${tx(t.record)}</div>`;
    if (t.calc === 'one-rep-max') h += ormCalc(t);
    if (t.player === 'yo-yo-ir1') h += yoyoCard();
    if (t.mistakes) h += `<h3>اشتباه‌هایی که نتیجه را خراب می‌کند</h3>${ulist(t.mistakes)}`;
    if (t.standard) h += `<h3>هر بار یکسان</h3>${ulist(t.standard)}`;
    if (t.clearChange) h += `<h3>${tx(t.clearTitle || 'تغییر واقعی چقدر است؟')}</h3><div class="callout">${tx(t.clearChange)}</div>`;
    if (t.when) h += `<h3>کِی آزمون بدهی؟</h3><p>${tx(t.when)}</p>`;
    h += `<h3>برگهٔ نتایج</h3><p class="lead">این جدول را روی کاغذ بکش یا چاپ کن. اینجا چیزی ذخیره نمی‌شود.</p>
      <div class="table-wrap"><table class="sheet"><thead><tr><th>${tx(sh.first || 'روز')}</th>${cols.map(c => `<th>${tx(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr><td>${tx(r)}</td>${cols.map(() => '<td></td>').join('')}</tr>`).join('')}</tbody></table></div>
      <button class="btn ghost print-btn" data-print>چاپ این صفحه</button>`;
    view().innerHTML = h + `</div>`;
  }

  /* ── Step-by-step mode ─────────────────────────────────────────────── */
  const ST = { open: false, week: 0, s: null, items: [], i: 0, set: 1, phase: 'work', end: 0, total: 0, tick: null, lock: null, audio: null };
  const stepEl = () => $('#step');

  function openStep(week, code, startAt) {
    const f = findSession(week, code); if (!f || f.s.type === 'test') return;
    ST.open = true; ST.week = week; ST.s = f.s; ST.i = 0; ST.set = 1; ST.phase = 'work';
    ST.items = [];
    (f.s.groups || []).forEach(g => {
      if (g.slot === 'W') { ST.items.push({ warm: true, g }); return; }
      (g.items || []).forEach(it => ST.items.push({ g, it, ex: C.exercises[it.ex] || { name: it.ex } }));
    });
    ST.wEnd = null; ST.wLeft = null; ST.wDone = new Set();
    ST.i = Math.min(Math.max(startAt || 0, 0), Math.max(ST.items.length - 1, 0));
    stepEl().hidden = false; document.body.style.overflow = 'hidden';
    keepAwake(true);
    renderStep();
  }
  function closeStep() {
    stopTick(); keepAwake(false);
    ST.open = false; stepEl().hidden = true; stepEl().innerHTML = ''; document.body.style.overflow = '';
  }
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) ST.lock = await navigator.wakeLock.request('screen');
      else if (!on && ST.lock) { await ST.lock.release(); ST.lock = null; }
    } catch (e) { /* not supported or refused: fine */ }
  }
  document.addEventListener('visibilitychange', () => { if (ST.open && document.visibilityState === 'visible') { keepAwake(true); if (ST.phase === 'rest') tickRest(); else if (ST.wEnd) tickWarm(); } });

  function beep() {
    try {
      const a = ST.audio || (ST.audio = new (window.AudioContext || window.webkitAudioContext)());
      [0, 0.28, 0.56].forEach(t => {
        const o = a.createOscillator(), gn = a.createGain();
        o.frequency.value = 880; o.connect(gn); gn.connect(a.destination);
        gn.gain.setValueAtTime(0.0001, a.currentTime + t);
        gn.gain.exponentialRampToValueAtTime(0.35, a.currentTime + t + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.18);
        o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.2);
      });
    } catch (e) { /* no audio: fine */ }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  const unlockAudio = () => { try { if (!ST.audio) ST.audio = new (window.AudioContext || window.webkitAudioContext)(); if (ST.audio.state === 'suspended') ST.audio.resume(); } catch (e) { } };

  function stopTick() { if (ST.tick) { clearInterval(ST.tick); ST.tick = null; } }
  function startRest(sec) {
    ST.phase = 'rest'; ST.total = sec; ST.end = Date.now() + sec * 1000;
    stopTick(); ST.tick = setInterval(tickRest, 250); renderStep();
  }
  function tickRest() {
    const left = Math.max(0, Math.ceil((ST.end - Date.now()) / 1000));
    const t = $('.ring .time', stepEl()), c = $('.ring .prog', stepEl());
    if (t) t.textContent = mmss(left);
    if (c) { const L = 2 * Math.PI * 85; c.style.strokeDashoffset = String(L * (1 - left / Math.max(ST.total, 1))); }
    if (left <= 0) { stopTick(); beep(); ST.phase = 'work'; ST.set++; renderStep(); }
  }

  function nextExercise() { stopTick(); ST.wEnd = null; ST.wLeft = null; ST.wDone = new Set(); ST.phase = 'work'; ST.set = 1; if (ST.i < ST.items.length - 1) ST.i++; else ST.phase = 'done'; renderStep(); }
  function prevExercise() { stopTick(); ST.wEnd = null; ST.wLeft = null; ST.wDone = new Set(); ST.phase = 'work'; ST.set = 1; if (ST.i > 0) ST.i--; renderStep(); }
  function setDone() {
    unlockAudio();
    const e = ST.items[ST.i];
    if (e.warm) { nextExercise(); return; }
    const { it } = e;
    const sets = totalSets(it);
    const between = it.rounds && ST.set % (it.sets || 1) === 0;   // end of a round: the longer walk
    const rest = between ? (it.roundRest || it.rest) : it.rest;
    if (ST.set < sets) { if (rest) startRest(rest); else { ST.set++; renderStep(); } }
    else nextExercise();
  }

  const warmSeconds = g => {
    const t = String(g.title || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    const m = t.match(/(\d+)\s*(دقیقه|min)/);
    return (m ? +m[1] : 10) * 60;
  };
  function warmLeft(total) {
    if (ST.wEnd) return Math.max(0, Math.ceil((ST.wEnd - Date.now()) / 1000));
    return ST.wLeft != null ? ST.wLeft : total;
  }
  function toggleWarm() {
    unlockAudio();
    const e = ST.items[ST.i]; if (!e || !e.warm) return;
    const total = warmSeconds(e.g);
    if (ST.wEnd) { ST.wLeft = warmLeft(total); ST.wEnd = null; stopTick(); }
    else { let left = warmLeft(total); if (left <= 0) left = total; ST.wEnd = Date.now() + left * 1000; ST.wLeft = null; stopTick(); ST.tick = setInterval(tickWarm, 250); }
    renderStep();
  }
  function tickWarm() {
    const e = ST.items[ST.i]; if (!e || !e.warm || !ST.wEnd) return;
    const total = warmSeconds(e.g), left = warmLeft(total);
    const t = $('.ring .time', stepEl()), c = $('.ring .prog', stepEl());
    if (t) t.textContent = mmss(left);
    if (c) c.style.strokeDashoffset = String(2 * Math.PI * 85 * (1 - left / total));
    if (left <= 0) { stopTick(); ST.wEnd = null; ST.wLeft = 0; beep(); renderStep(); }
  }
  // The foot's two outlined buttons under the primary one: → back (right), next ← (left). Back is off on the first exercise.
  const stepNav = () => `<div class="step-nav"><button class="btn ghost" data-step="prev" ${ST.i === 0 ? 'disabled' : ''}>→ قبلی</button><button class="btn ghost" data-step="next">بعدی ←</button></div>`;
  // The countdown ring both timers share (app.css, "Step by step"): the drawing is 190 units, and tickRest()/tickWarm() redraw `.ring .time` and `.ring .prog`.
  const ringHtml = (L, offset, text) => `<div class="ring"><svg viewBox="0 0 190 190" aria-hidden="true"><circle class="track" cx="95" cy="95" r="85"/><circle class="prog" cx="95" cy="95" r="85" stroke-dasharray="${L}" stroke-dashoffset="${offset}"/></svg><div class="time">${text}</div></div>`;

  function renderWarmStep(top) {
    const e = ST.items[ST.i], items = e.g.items || [], total = warmSeconds(e.g), left = warmLeft(total);
    const L = 2 * Math.PI * 85;
    const label = ST.wEnd ? 'مکث' : left === 0 ? 'دوباره' : left < total ? 'ادامه' : `شروع ${fa(Math.round(total / 60))} دقیقه`;
    stepEl().innerHTML = top + `<div class="step-body">
        <div class="eb">${fa(items.length)} حرکت، به ترتیب</div><div class="step-name">${esc(e.g.title)}</div>
        <div class="rest">
          ${ringHtml(L, L * (1 - left / total), mmss(left))}
          <div class="rest-actions"><button class="chip" data-step="wtimer">${label}</button></div></div>
        <div class="label">حرکت‌ها</div><div class="wlist">${warmRows(items, true)}</div>
      </div>
      <div class="step-foot"><button class="btn primary" data-step="done">✓ گرم کردن تمام شد، بعدی</button>${stepNav()}</div>`;
  }

  function renderStep() {
    const n = ST.items.length;
    const where = sepJoin([`هفتهٔ ${fa(ST.week)}`, sessionShort(ST.s), ST.phase === 'done' ? 'تمام شد' : `تمرین ${fa(ST.i + 1)} از ${fa(n)}`]);
    // The slim green bar (the training app's Guided): where you are at the start (right), ✕ at the end (left), the progress line along its foot.
    const top = `<div class="step-top"><div class="row"><div class="where">${where}</div><button class="x" data-step="close" aria-label="بستن">✕</button></div>
      <div class="bar"><i style="width:${ST.phase === 'done' ? 100 : Math.round((ST.i / n) * 100)}%"></i></div></div>`;
    if (ST.phase === 'done') {
      // The last ball: a green band in the cover treatment (the classes of app.css 3.3's cover, written here because banner() has no
      // class of its own to add), the sentence on the paper, one button. If the picture fails, the band is simply the green.
      const dart = artFor('done', '*');
      stepEl().innerHTML = top + `<header class="banner is-cover done-cover ${dart ? 'has-art' : ''}">${artLayer(dart)}<div class="kicker">هفتهٔ ${fa(ST.week)}، ${sessionShort(ST.s)}</div><h1>جلسه تمام شد</h1></header>
        <div class="step-body"><p class="done-line">آفرین. چیزی ذخیره نمی‌شود؛ هر وقت خواستی جلسهٔ بعدی را از برنامه باز کن.</p></div>
        <div class="step-foot"><button class="btn primary" data-step="close">بستن</button></div>`;
      return;
    }
    if (ST.items[ST.i].warm) { renderWarmStep(top); return; }
    const { g, it, ex } = ST.items[ST.i];
    const per = it.sets || 1, R = it.rounds || 0, sets = R ? totalSets(it) : (it.sets || 0);
    const pos = k => ({ r: Math.ceil(k / per), k: ((k - 1) % per) + 1 });
    const setText = k => R ? `${roundName(it)} ${fa(pos(k).r)} از ${fa(R)}، تکرار ${fa(pos(k).k)} از ${fa(per)}` : `ست ${fa(k)} از ${fa(sets)}`;
    const curDot = R ? pos(ST.set).k : ST.set;
    if (ST.phase === 'rest') {
      const L = 2 * Math.PI * 85;
      const nextLabel = sepJoin([setText(ST.set + 1), `<bdi>${esc(exName(ex))}</bdi>`]);
      stepEl().innerHTML = top + `<div class="step-body"><div class="rest"><div class="rest-label">${R && ST.set % per === 0 ? `استراحت بین ${roundName(it)}\u200cها، آرام راه بروید` : 'استراحت'}</div>
        ${ringHtml(L, 0, mmss(ST.total))}
        <div class="rest-actions"><button class="chip" data-step="add15">+۱۵ ثانیه</button></div>
        <p class="rest-next">بعدی: ${nextLabel}</p></div></div>
        <div class="step-foot"><button class="btn ghost" data-step="skip">رد کردن استراحت</button></div>`;
      tickRest();
      return;
    }
    // The sets as numerals: done = solid green, now = a green disc with a white numeral, still to come = outlined.
    const dots = sets > 1 ? `<div class="set-dots">${Array.from({ length: R ? per : sets }, (_, k) => `<i class="${k + 1 < curDot ? 'done' : k + 1 === curDot ? 'now' : ''}">${fa(k + 1)}</i>`).join('')}</div>
      <div class="set-label">${setText(ST.set)}</div>` : '';
    const cues = (ex.cues || []).slice(0, 3).map(c => `<div class="cue">${esc(c)}</div>`).join('') + (ex.avoid ? `<div class="cue bad">${esc(ex.avoid)}</div>` : '');
    const doneLabel = sets > 1 ? (R ? '✓ تکرار انجام شد' : '✓ ست انجام شد') : '✓ انجام شد، بعدی';
    stepEl().innerHTML = top + `<div class="step-body">
        <div class="eb">${esc(g.title || '')}</div>
        <div class="step-name"><bdi>${esc(exName(ex))}</bdi></div>
        ${altEx(it) ? `<div class="step-alt">${altLine(it)}</div>` : ''}
        ${statsGrid(it)}
        ${dots}
        ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
        ${cues ? `<div class="label">نکته‌ها</div>${cues}` : ''}
        ${videoBlock(videoFor(ex))}
      </div>
      <div class="step-foot"><button class="btn primary" data-step="done">${doneLabel}</button>${stepNav()}</div>`;
  }

  /* ── The tour and the guide (راهنما) ───────────────────────────────── */
  // Two halves of one answer to "where is everything?".
  //
  //   THE TOUR  — a clay ring around a real control, a card beside it, the rest
  //               dimmed. It walks all five tabs AND opens step-by-step mode for
  //               real, because the green step-by-step button (in the session's cover since 2026-10-13) is the
  //               part nobody finds on their own. Runs once on a first open,
  //               replayable for ever from the guide or ?tour=1.
  //   THE GUIDE — #/guide, the map the tour leaves behind: every section, every
  //               control that hides (the version gear, the warm-up timer, the
  //               Yo-Yo beeps, the one-rep-max calculator), each row a real link.
  //               This is what somebody opens in week 9, not a tour.
  //
  // Built on habits.html's tour, with the three differences this app forces:
  //   1. #view is REPLACED on every route, so targets are resolved live, per
  //      paint, and a step that changes screen waits for the router (TOUR.wait,
  //      released by the hashchange listener) instead of guessing a delay.
  //   2. The dimmer is four panes with a real hole. On a step marked `act` the
  //      tap lands on the app's own button and really opens the session.
  //   3. RTL costs nothing: the geometry is in viewport coordinates and the card
  //      is centred. Only the arrows are handed — → back, ← next, the way the
  //      app's own .back button and .lr-go rows already point.
  //
  // Whether it has run is the one thing kept besides the version, under its own
  // localStorage key: folding it into tps.prefs would make a prefs object exist
  // before a version is chosen, and every `!prefs` test in this file reads that
  // as "already chosen".
  const TOUR_KEY = 'tps.toured';
  const toured = () => { try { return localStorage.getItem(TOUR_KEY) === '1'; } catch (e) { return true; } };
  const markToured = () => { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) { /* private mode: fine */ } };

  const TOUR = { on: false, i: 0, steps: [], wait: null, opened: false, raf: 0, ch: 0, vw: 0, key: null };
  const tq = sel => document.querySelector(sel);
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  // The session the tour opens in step-by-step mode: the first real (non-test)
  // session of the first week that is actually loaded. Week 1 for a buyer, and
  // week 1 in the demo too — but read from the content, never hard-coded, so a
  // demo that opens a different week still tours.
  function tourSession() {
    const weeks = (C.programme && C.programme.weeks) || [];
    for (let k = 0; k < weeks.length; k++) {
      const r = sessionsFor(weeks[k].week);
      if (!r) continue;
      const s = r.core.concat(r.addons).find(x => x.type !== 'test');
      if (!s) continue;
      // Where the first real exercise sits in the flat list openStep() builds: a
      // warm-up group is ONE item there, however many movements it holds. Without
      // this the step that talks about sets is shown over the warm-up card, whose
      // button says "warm-up done" and has no sets at all.
      const groups = s.groups || [];
      let at = 0;
      while (at < groups.length && groups[at].slot === 'W') at++;
      return { week: weeks[k].week, code: s.code, at: at, warm: groups.length > 0 && groups[0].slot === 'W',
               hash: `#/programme/week/${weeks[k].week}/${encodeURIComponent(s.code)}` };
    }
    return null;
  }

  function tourSteps() {
    const S = [], sess = tourSession();
    // Always re-enter step mode at the item this step is about. Closing and
    // reopening in one task never paints in between, so there is no flash, and
    // it keeps the tour to openStep()'s own front door.
    const openAt = at => { if (ST.open) closeStep(); openStep(sess.week, sess.code, at); };
    const L = (C.learn && C.learn.lessons) || [], T = (C.tests && C.tests.tests) || [];
    const openL = L.length - lockedCount(L), openT = T.length - lockedCount(T);

    S.push({
      title: 'این راهنما یک دقیقه است',
      body: `هر بخش اپ را نشان می‌دهد و می‌گوید چه چیزی کجاست. هر جا خواستی رد کن —
             همیشه پشت دکمهٔ <b>؟</b> بالای صفحه می‌ماند.`,
      hash: '#/start', cta: 'شروع کن'
    });

    S.push({
      title: 'کل اپ، همین پنج بخش',
      body: `<b>شروع</b> همین‌جاست، <b>برنامه</b> تمرین‌های ۱۶ هفته است، <b>تمرین‌ها</b> کتابخانهٔ
             حرکت‌هاست، <b>آموزش</b> درس‌هاست و <b>آزمون</b> تست‌ها. صفحهٔ ششمی جایی پنهان نشده.`,
      hash: '#/start', sel: () => tq('#tabs'), pad: 0
    });

    S.push({
      title: 'اول نسخه‌ات را انتخاب کن',
      body: `دوره دو نسخه دارد: <b>۱۶ سال و بالاتر</b> و <b>زیر ۱۶ سال</b>. یک بار انتخاب کن؛
             از آن به بعد برنامه فقط نسخهٔ تو را نشان می‌دهد. هر وقت خواستی با چرخ‌دندهٔ بالای
             صفحه عوضش کن. این انتخاب فقط روی همین گوشی می‌ماند.`,
      hash: '#/start', sel: () => tq('[data-tour="version"]')
    });

    S.push({
      title: 'قبل از اولین جلسه، این را بخوان',
      body: `چه وقت تمرین نکن، و با چه علامت‌هایی باید همان‌جا دست نگه داری و پیش پزشک بروی.
             یک بار خواندنش کافی است.`,
      // ⚠️ `when` runs when the step list is BUILT, which is wherever the tour was
      // started from — the guide screen, on a replay. So it asks the content
      // whether viewStart() will draw this accordion, never the DOM: testing the
      // DOM silently dropped the one step that names the red flags, on the one
      // path somebody took deliberately. `sel` stays lazy; only this is eager.
      hash: '#/start', sel: () => tq('#safety'), when: () => !!(C.start && C.start.safety)
    });

    S.push({
      title: '۱۶ هفته، ۴ بلوک',
      body: `هر بلوک چهار هفته است و یک هدف دارد. روی شمارهٔ هفته بزن تا باز شود.` +
            (DEMO ? ` در نسخهٔ نمایشی هفتهٔ ${openWeeksText()} باز است و بقیه قفل.` : ''),
      hash: '#/programme', sel: () => tq('.block-card .weeks')
    });

    if (sess) S.push({
      title: 'هر هفته، سه جلسهٔ اصلی',
      body: `دو جلسه در باشگاه و یک جلسه روی زمین تنیس. زیر آن‌ها <b>جلسه‌های انتخابی</b> است —
             اگر وقت و نیازش را داشتی اضافه کن. هفته‌های ۴، ۸، ۱۲ و ۱۶ به‌جای جلسهٔ آخر
             <b>روز آزمون</b> دارند.`,
      hash: `#/programme/week/${sess.week}`, sel: () => tq('.session-card')
    });

    if (sess) S.push({
      title: 'هر ردیف یک تمرین است',
      body: `رویش بزن تا باز شود: ست و تکرار، نکته‌های اجرا، اشتباه‌های رایج، حرکت جایگزین و ویدیو.
             اولین کارت هر جلسه هم همیشه <b>گرم کردن</b> است.`,
      hash: sess.hash, sel: () => tq('.ex:not(.warm)') || tq('.ex')
    });

    if (sess) S.push({
      title: 'جلسه را قدم‌به‌قدم ببر',
      body: `دکمهٔ سبز بالای هر جلسه. تمرین‌ها را یکی‌یکی جلویت می‌گذارد، ست‌ها را می‌شمارد و
             استراحت را خودش نگه می‌دارد. بیشترِ آدم‌ها همین را باز می‌کنند و گوشی را کنار می‌گذارند.`,
      hash: sess.hash, sel: () => tq('.cta-bar .btn.primary'),
      act: true, hint: 'بزنش — یا «بعدی» را بزن، خودم بازش می‌کنم.'
    });

    if (sess && sess.warm) S.push({
      title: 'اول گرم کردن',
      body: `هر جلسه با همین شروع می‌شود. تایمر ده دقیقه‌ای را برایت می‌گیرد و می‌توانی
             حرکت‌ها را پایین‌تر تیک بزنی. تیک‌ها فقط برای خودت است و جایی ذخیره نمی‌شود.`,
      hash: sess.hash, before: () => openAt(0), sel: () => tq('.step-body .rest')
    });

    if (sess) S.push({
      title: 'فقط همین یک دکمه',
      body: `ستت که تمام شد بزنش. اگر آن تمرین استراحت داشته باشد تایمر خودش شروع می‌شود و
             ته آن <b>زنگ می‌زند</b>، حتی اگر گوشی در جیبت باشد. تا وقتی این حالت باز است
             صفحهٔ گوشی هم خاموش نمی‌شود.`,
      hash: sess.hash, before: () => openAt(sess.at), sel: () => tq('.step-foot .btn.primary')
    });

    if (sess) S.push({
      title: 'کجای جلسه‌ای',
      body: `نوار بالا می‌گوید تمرین چندم از چند، و <b>✕</b> از این حالت بیرونت می‌آورد.
             هیچ چیزی ذخیره نمی‌شود — هر وقت برگردی از اول شروع می‌کند.`,
      hash: sess.hash, before: () => openAt(sess.at), sel: () => tq('.step-top')
    });

    S.push({
      title: 'دنبال یک حرکت می‌گردی؟',
      body: `کتابخانهٔ تمرین‌ها: هر حرکتی که در دوره می‌آید، یک‌جا. اسمش را بنویس یا از
             دسته‌های زیرش انتخاب کن — گرم کردن، پرش و توان، سرعت، چابکی، قدرت پا و بقیه.
             هر تمرین هم می‌گوید در کدام هفته‌ها و جلسه‌ها از آن استفاده می‌کنی.`,
      before: () => { if (ST.open) closeStep(); },
      hash: '#/exercises', sel: () => tq('.search')
    });

    S.push({
      title: 'درس‌ها',
      body: `چرا قدرت، چطور گرم کنی، خواب، تغذیه، درد و علائم خطر، راهنمای پدر و مادر…
             ${DEMO ? `${fa(openL)} درس در نسخهٔ نمایشی باز است` : `${fa(L.length)} درس`}، هر کدام دو-سه دقیقه.
             اگر جایی از برنامه برایت سؤال شد، جوابش معمولاً اینجاست.`,
      hash: '#/learn', sel: () => tq('.section .list-row')
    });

    S.push({
      title: 'ببین تمرین جواب داده یا نه',
      body: `${DEMO ? `${fa(openT)} آزمون از ${fa(T.length)} آزمون` : `${fa(T.length)} آزمون`} ساده، با متر و کرنومتر و یک همراه.
             هر کدام روش دقیق اجرا و <b>برگهٔ نتایج</b> دارد. آزمون یو-یو زنگ‌هایش را خود اپ می‌زند،
             و آزمون قدرت <b>سقفت</b> (یک‌تکرار بیشینه) را برایت حساب می‌کند.`,
      hash: '#/tests', sel: () => tq('.section .list-row')
    });

    // The last step rings the way back IN — the "؟" — so the tour ends pointing at
    // its own door rather than spending a step of its own on it.
    S.push(DEMO ? {
      title: 'تا اینجا نسخهٔ نمایشی بود',
      body: `هفتهٔ ${openWeeksText()}، ${fa(openT)} آزمون و ${fa(openL)} درس باز است و بقیه قفل.
             نسخهٔ کامل هر ۱۶ هفته، ${fa(L.length)} درس و ${fa(T.length)} آزمون را باز می‌کند.
             این راهنما و نقشهٔ کامل اپ هم همیشه پشت دکمهٔ <b>؟</b> بالای صفحه می‌ماند.`,
      extra: `<a class="btn clay" href="${BUY_URL}" target="_blank" rel="noopener" data-buy="tour">خرید نسخهٔ کامل از واتساپ</a>`,
      hash: '#/tests', sel: () => tq('.bhelp'), cta: 'تمام', last: true
    } : {
      title: 'همین بود',
      body: `پشت این دکمه هر وقت خواستی برمی‌گردی: هم <b>نقشهٔ کامل اپ</b>، هم همین راهنما دوباره.
             حالا از <b>شروع هفتهٔ ۱</b> در صفحهٔ شروع راه بیفت — اپ بعد از اولین ورود
             <b>بدون اینترنت</b> هم باز می‌شود، پس در باشگاه و روی زمین هم در دسترس است.`,
      hash: '#/tests', sel: () => tq('.bhelp'), cta: 'برویم سراغ برنامه', last: true
    });

    return S.filter(st => !st.when || st.when());
  }

  function startTour() {
    if (!C.programme) return;                       // nothing loaded: nothing to point at
    TOUR.steps = tourSteps();
    if (!TOUR.steps.length) return;
    TOUR.i = 0; TOUR.on = true; TOUR.opened = false; TOUR.key = null;
    markToured();
    track('Tour opened');
    document.addEventListener('click', tourTap, true);
    // Capture: a scroll inside .step-body does not bubble, and the ring is drawn
    // in viewport coordinates.
    addEventListener('scroll', tourReflow, true);
    addEventListener('resize', tourReflow);
    addEventListener('orientationchange', tourReflow);
    tourShow();
  }

  function endTour(finished) {
    if (!TOUR.on) return;
    TOUR.on = false; TOUR.wait = null;
    document.removeEventListener('click', tourTap, true);
    removeEventListener('scroll', tourReflow, true);
    removeEventListener('resize', tourReflow);
    removeEventListener('orientationchange', tourReflow);
    cancelAnimationFrame(TOUR.raf); TOUR.raf = 0;
    track(finished ? 'Tour finished' : 'Tour skipped');
    paintTour();                                    // tears the layer down
    if (ST.open) closeStep();
    if (finished) location.hash = '#/start';        // the screen with the "start week 1" button
  }

  function tourGo(d) {
    if (!TOUR.on) return;
    const n = TOUR.i + d;
    if (n < 0) return;
    if (n >= TOUR.steps.length) { endTour(true); return; }
    TOUR.i = n;
    tourShow();
  }

  function tourShow() {
    const st = TOUR.steps[TOUR.i];
    if (!st) { endTour(true); return; }
    // `before` runs AFTER the router, never before it: route() closes step mode on
    // its way past, so a step that opens step mode and also names a screen would
    // otherwise have its own work undone a moment later.
    const run = () => { if (st.before) st.before(); tourSettle(); };
    const here = location.hash || '#/start';
    if (st.hash && st.hash !== here) { TOUR.wait = run; location.hash = st.hash; return; }
    if (st.hash) route();                           // same screen, rebuilt so the step measures a fresh view
    run();
  }

  // Released by the hashchange listener once route() has repainted #view.
  function tourAfterRoute() { const f = TOUR.wait; if (f) { TOUR.wait = null; f(); } }

  // One frame for the new screen to lay out, then bring the target into view,
  // then measure. Measuring before the scroll settles rings the wrong place.
  function tourSettle() {
    requestAnimationFrame(() => {
      const st = TOUR.on && TOUR.steps[TOUR.i];
      if (!st) return;
      const el = st.sel ? st.sel() : null;
      let scrolled = false;
      if (el && el.scrollIntoView) {
        const b = el.getBoundingClientRect();
        // Already fully on screen — which is every fixed thing, the tab bar and
        // the step-mode chrome included — so scrolling would only shove the page
        // about for nothing.
        if (b.top < 0 || b.bottom > innerHeight) {
          scrolled = !reduced();
          el.scrollIntoView({
            // Tall targets keep their top (centring scrolls away the only part
            // that identifies them), and so does a short phone, where a centred
            // target leaves room for the card on neither side.
            block: (b.height > innerHeight * 0.45 || innerHeight < 700) ? 'start' : 'center',
            behavior: reduced() ? 'auto' : 'smooth'
          });
        }
      }
      setTimeout(paintTour, scrolled ? 340 : 40);
    });
  }

  function tourReflow() {
    if (!TOUR.on || TOUR.raf) return;
    TOUR.raf = requestAnimationFrame(() => { TOUR.raf = 0; if (TOUR.on) placeTour(); });
  }

  // A step marked `act` leaves its target tappable. When it is used for real,
  // let the app finish what the tap started, then move on.
  function tourTap(ev) {
    if (!TOUR.on) return;
    const st = TOUR.steps[TOUR.i];
    if (!st || !st.act || !st.sel) return;
    const el = st.sel();
    if (!el || !(el === ev.target || el.contains(ev.target))) return;
    setTimeout(() => { if (TOUR.on) tourGo(1); }, 420);
  }

  // PAINTING IS SPLIT IN TWO, and that split is the point:
  //   paintTour() decides whether the layer exists and builds its DOM once per
  //   STEP; placeTour() only writes geometry onto nodes that already exist.
  // Smooth scrolling fires scroll ~25 times per step, and a phone keeps firing
  // on momentum after the finger is gone. Rebuilding on each one restarts the
  // card's entrance animation over and over — that is the jumping and ticking
  // habits.html's tour was built to cure.
  function paintTour() {
    const lay = tq('#tour');
    if (!lay) return;
    const st = TOUR.on ? TOUR.steps[TOUR.i] : null;
    if (!st) { lay.hidden = true; lay.className = 'tour'; lay.innerHTML = ''; TOUR.key = null; return; }
    const key = TOUR.i + ':' + st.title;
    if (key !== TOUR.key) { buildTour(lay, st); TOUR.key = key; }
    placeTour();
  }

  function buildTour(lay, st) {
    const n = TOUR.i + 1, total = TOUR.steps.length;
    lay.hidden = false;
    // `opening` on the first build of a run only, so the dimmer fades in once
    // and then simply stays dark as the athlete steps through it.
    lay.className = 'tour' + (TOUR.opened ? '' : ' opening');
    TOUR.opened = true;
    lay.innerHTML =
      `<div class="tourmask" data-m="t"></div><div class="tourmask" data-m="b"></div>
       <div class="tourmask" data-m="l"></div><div class="tourmask" data-m="r"></div>
       ${st.act ? '' : '<div class="tourblock" data-m="k"></div>'}
       <div class="tourring" data-m="ring"></div>
       <div class="tourcard" data-m="card" style="top:-9999px">
         <span class="tourtip" style="display:none"></span>
         <div class="tourtop"><h4>${esc(st.title)}</h4><span class="tourn num">${fa(n)}/${fa(total)}</span></div>
         <div class="tourbody"><p>${st.body}</p>${st.hint ? `<p class="tourhint">${esc(st.hint)}</p>` : ''}${st.extra || ''}</div>
         <div class="tournav">
           ${TOUR.i > 0 ? '<button class="btn ghost tourback" data-t="back" aria-label="قبلی">→</button>' : ''}
           <button class="btn primary" data-t="next">${esc(st.cta || (st.last ? 'تمام' : 'بعدی ←'))}</button>
         </div>
         ${st.last ? '' : '<button class="tourskip" data-t="skip">رد کردن راهنما</button>'}
       </div>`;
    lay.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      const k = b.getAttribute('data-t');
      if (k === 'next') tourGo(1); else if (k === 'back') tourGo(-1); else endTour(false);
    }));
    // Swallow taps on the dimmed area: wandering off mid-tour is how a tutorial
    // ends up half read with no way back into it.
    lay.querySelectorAll('.tourmask, .tourblock').forEach(m => m.addEventListener('click', ev => ev.stopPropagation()));
    TOUR.ch = 0;                                    // force a re-measure in placeTour
  }

  function placeTour() {
    const lay = tq('#tour'), st = TOUR.on ? TOUR.steps[TOUR.i] : null;
    if (!lay || !st || TOUR.key === null) return;
    const cEl = lay.querySelector('[data-m="card"]');
    if (!cEl) return;

    const vw = innerWidth, vh = innerHeight;
    const cw = Math.min(vw - 28, 460), cx0 = Math.round((vw - cw) / 2), gap = 14;
    // Width drives height, so height is only re-measured when the step or the
    // viewport width changes. offsetHeight forces synchronous layout; doing it
    // on every scroll frame is the expensive part.
    if (TOUR.ch === 0 || TOUR.vw !== vw) {
      cEl.style.width = cw + 'px'; cEl.style.left = cx0 + 'px';
      TOUR.ch = cEl.offsetHeight; TOUR.vw = vw;
    }
    const ch = TOUR.ch, pad = st.pad == null ? 5 : st.pad;

    let r = null;
    const el = st.sel ? st.sel() : null;
    if (el) {
      const b = el.getBoundingClientRect();
      // A target scrolled right out of the viewport rings nothing — better a
      // plain centred card than a clay box jammed against the top edge.
      if (b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < vh) {
        const t = Math.max(0, b.top - pad), l = Math.max(0, b.left - pad);
        r = { t: t, l: l, w: Math.min(vw - l, b.width + pad * 2), h: Math.min(vh - t, b.height + pad * 2) };
      }
    }

    // The card must never cover the thing it describes, and the ring must never
    // be squeezed to nothing, so the two are solved together: card BELOW the
    // ring when what is left above it still leaves a usable ring, card ABOVE
    // when the ring starts low enough, and on a short phone with a tall target,
    // card pinned to whichever edge leaves more of the target showing.
    const EDGE = 12, MINRING = 36;
    let top, tip = null;
    if (!r) { top = Math.round((vh - ch) / 2); }
    else {
      const hA = vh - EDGE - gap - ch - r.t;
      if (hA >= MINRING) { r.h = Math.min(r.h, hA); top = r.t + r.h + gap; tip = 'up'; }
      else if (r.t - gap - ch >= EDGE) { r.h = Math.min(r.h, vh - r.t - EDGE); top = r.t - gap - ch; tip = 'down'; }
      else {
        const cardAtBottom = vh - ch - EDGE, hCardBottom = cardAtBottom - gap - r.t;
        const ringBelowCard = EDGE + ch + gap, hCardTop = (r.t + r.h) - ringBelowCard;
        if (hCardTop > hCardBottom) { top = EDGE; r.h = Math.max(MINRING, Math.min(hCardTop, vh - ringBelowCard - EDGE)); r.t = ringBelowCard; }
        else { top = cardAtBottom; r.h = Math.max(MINRING, hCardBottom); }
      }
    }
    cEl.style.top = top + 'px';

    const tEl = cEl.querySelector('.tourtip');
    if (tip && r) {
      tEl.className = 'tourtip ' + tip; tEl.style.display = '';
      tEl.style.left = Math.max(14, Math.min(cw - 32, Math.round(r.l + r.w / 2 - cx0 - 9))) + 'px';
    } else { tEl.style.display = 'none'; }

    // Style writes only, on nodes that already exist. A pane that comes out
    // empty is hidden, never removed, so the node set is stable for the step.
    const put = (m, x, y, w, h) => {
      const node = lay.querySelector('[data-m="' + m + '"]');
      if (!node) return;
      if (!(w > 0 && h > 0)) { node.style.display = 'none'; return; }
      node.style.display = '';
      node.style.left = x + 'px'; node.style.top = y + 'px';
      node.style.width = w + 'px'; node.style.height = h + 'px';
    };
    if (r) {
      const rb = r.t + r.h, rr = r.l + r.w;
      put('t', 0, 0, vw, r.t); put('b', 0, rb, vw, vh - rb);
      put('l', 0, r.t, r.l, r.h); put('r', rr, r.t, vw - rr, r.h);
      put('k', r.l, r.t, r.w, r.h);                 // absent on an `act` step
      put('ring', r.l, r.t, r.w, r.h);
    } else {
      put('t', 0, 0, vw, vh);
      ['b', 'l', 'r', 'k', 'ring'].forEach(m => put(m, 0, 0, 0, 0));
    }
  }

  /* ── The guide screen (#/guide) ────────────────────────────────────── */
  // A map, not an essay: every row is a real link, so reading where something
  // lives and going there are the same tap.
  // One row of the map: a line icon at the start, the name, a grey line, and (when it goes somewhere) the go chevron at the end.
  function gRow(href, icon, title, sub) {
    const inner = `<span class="g-ic">${icon}</span><span class="lr-body"><span class="lr-title">${title}</span><span class="lr-sub">${sub}</span></span>${href ? GO : ''}`;
    return href ? `<a class="list-row guide-row" href="${href}">${inner}</a>` : `<div class="list-row guide-row">${inner}</div>`;
  }

  // Link straight at a test when the content has it open, and at the list when
  // it does not — a demo visitor must never be sent into a lock by the guide.
  function testHref(id) {
    const t = ((C.tests && C.tests.tests) || []).find(x => x.id === id);
    return t && !isLocked(t) ? `#/tests/${encodeURIComponent(id)}` : '#/tests';
  }

  function viewGuide() {
    const L = (C.learn && C.learn.lessons) || [], T = (C.tests && C.tests.tests) || [];
    const tabIcon = tab => { const a = tq(`#tabs a[data-tab="${tab}"] svg`); return a ? a.outerHTML : ''; };
    let h = banner({ back: '#/start', kicker: 'راهنما', title: 'نقشهٔ اپ',
      sub: 'چه چیزی کجاست، و آن چند چیزی که معمولاً پیدا نمی‌شود.' });
    h += `<div class="section">
      <div class="card"><h3>راهنمای تصویری، یک دقیقه</h3>
        <p>خود اپ را نشانت می‌دهد: هر دکمه را می‌گیرد و می‌گوید چه کار می‌کند.</p>
        <button class="btn primary" style="margin-top:12px" data-tour-start>پخش راهنما${GO_TRI}</button></div>

      <div class="sec">پنج بخش</div>
      ${gRow('#/start', tabIcon('start'), 'شروع', 'نسخه‌ات را انتخاب کن، ایمنی را بخوان، و از همین‌جا وارد هفتهٔ ۱ شو.')}
      ${gRow('#/programme', tabIcon('programme'), 'برنامه', '۱۶ هفته در ۴ بلوک. هر هفته سه جلسهٔ اصلی، به‌علاوهٔ جلسه‌های انتخابی. هفته‌های ۴، ۸، ۱۲ و ۱۶ روز آزمون دارند.')}
      ${gRow('#/exercises', tabIcon('exercises'), 'تمرین‌ها', 'کتابخانهٔ حرکت‌ها. جست‌وجو کن یا دسته انتخاب کن؛ هر تمرین نکته‌ها، اشتباه‌های رایج، جایگزین و ویدیو دارد.')}
      ${gRow('#/learn', tabIcon('learn'), 'آموزش', `${fa(L.length)} درس کوتاه: چرا قدرت، گرم کردن، خواب، تغذیه، درد و علائم خطر، راهنمای پدر و مادر.`)}
      ${gRow('#/tests', tabIcon('tests'), 'آزمون', `${fa(T.length)} آزمون ساده با روش دقیق اجرا و برگهٔ نتایج.`)}

      <div class="sec">چیزهایی که دیر پیدا می‌شوند</div>
      ${gRow('#/setup', GEAR, 'عوض کردن نسخه', 'چرخ‌دندهٔ بالای صفحهٔ شروع و برنامه. بین «۱۶ سال و بالاتر» و «زیر ۱۶ سال» جابه‌جا شو؛ برنامه همان لحظه عوض می‌شود.')}
      ${gRow(null, IC.play, 'حالت قدم‌به‌قدم', 'دکمهٔ سبز بالای هر جلسه. تمرین‌ها را یکی‌یکی جلو می‌برد، ست‌ها را می‌شمارد، تایمر استراحت را نگه می‌دارد و ته آن زنگ می‌زند. صفحهٔ گوشی هم خاموش نمی‌شود.')}
      ${gRow(null, IC.timer, 'تایمر گرم کردن', 'داخل همان حالت، روی کارت گرم کردن. ده دقیقه را برایت می‌گیرد و می‌توانی حرکت‌ها را تیک بزنی.')}
      ${gRow('#/exercises', IC.search, 'جست‌وجوی تمرین', 'اسم حرکت، یا اسم ناحیه مثل «زانو». هر تمرین می‌گوید در کدام هفته‌ها و جلسه‌ها می‌آید.')}
      ${gRow(testHref('strength-check'), IC.calc, 'حساب‌گر سقف', 'یک‌تکرار بیشینه‌ات را از وزن، تکرار و RPE حساب می‌کند. داخل صفحهٔ آزمون قدرت.')}
      ${gRow(testHref('yo-yo-ir1'), IC.speaker, 'صدای آزمون یو-یو', 'زنگ‌های آزمون یو-یو را خود اپ می‌زند. بلندگو را بلند کن و گوشی را کنار زمین بگذار.')}
      ${gRow(null, IC.print, 'چاپ برگهٔ نتایج', 'پایین هر صفحهٔ آزمون. جدول را چاپ کن یا روی کاغذ بکش؛ اپ نتیجه‌ای ذخیره نمی‌کند.')}`;

    h += DEMO
      ? `<div class="card clay" style="margin-top:26px"><h3>این نسخهٔ نمایشی است</h3>
           <p>هفتهٔ ${openWeeksText()}، ${fa(T.length - lockedCount(T))} آزمون و ${fa(L.length - lockedCount(L))} درس باز است.
              نسخهٔ کامل هر ۱۶ هفته، ${fa(L.length)} درس و ${fa(T.length)} آزمون را باز می‌کند.</p>
           ${buyActions('guide', true)}</div>`
      : `<div class="card green" style="margin-top:26px"><h3>بدون اینترنت هم باز می‌شود</h3>
           <p>بعد از اولین ورود، کل کتاب روی گوشی می‌ماند. در باشگاه و روی زمین، با یا بدون اینترنت، باز می‌شود.
              اپ هیچ چیزی دربارهٔ تو ذخیره یا ارسال نمی‌کند؛ تنها چیزی که روی گوشی می‌ماند نسخه‌ای است که انتخاب کرده‌ای.</p></div>`;

    view().innerHTML = h + `</div>`;
  }

  // First open: run the tour once, for a buyer and a demo visitor alike. Not
  // when they arrived on a deep link — that person came for a particular page,
  // not for a tour of the furniture. ?tour=1 always plays it.
  function maybeTour() {
    const forced = new URLSearchParams(location.search).get('tour') === '1';
    const here = location.hash || '#/start';
    if (!forced && (toured() || !here.startsWith('#/start'))) return;
    setTimeout(() => { if (!TOUR.on) startTour(); }, 700);
  }

  /* ── Router + events ───────────────────────────────────────────────── */
  function setTab(tab) {
    const t = tab === 'setup' ? 'start' : tab;
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('active', a.dataset.tab === t));
  }
  function route() {
    if (ST.open) closeStep();
    const parts = (location.hash || '#/start').replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const [tab, a, b, c, d, e] = parts;
    setTab(tab || 'start');
    window.scrollTo(0, 0);
    switch (tab) {
      case 'setup': return viewSetup();
      case 'guide': return viewGuide();
      case 'programme':
        if (a !== 'week' || !b) return viewProgramme();
        if (!c) return viewWeek(+b);
        viewSession(+b, c);
        if (d === 'step') openStep(+b, c, +e || 0);   // deep link, e.g. #/programme/week/1/A/step/9
        return;
      case 'exercises': return a ? viewExercise(a) : viewExercises();
      case 'learn': return a ? viewLesson(a) : viewLearn();
      case 'tests': return a ? viewTest(a) : viewTests();
      default: return viewStart(a);
    }
  }

  document.addEventListener('click', e => {
    const t = e.target;
    const buy = t.closest('[data-buy]');
    if (buy) { track('Demo buy', { from: buy.dataset.buy }); return; }   // the link itself opens WhatsApp
    if (t.closest('[data-retry]')) { location.reload(); return; }
    const accHead = t.closest('.acc-head');
    if (accHead) { const box = accHead.parentElement; box.classList.toggle('open'); accHead.setAttribute('aria-expanded', box.classList.contains('open')); return; }
    const chk = t.closest('.wchk');
    if (chk) {
      const row = chk.closest('.wrow'); row.classList.toggle('done');
      if (ST.open && ST.wDone) { const k = +row.dataset.wi; if (ST.wDone.has(k)) ST.wDone.delete(k); else ST.wDone.add(k); }
      return;
    }
    const exMain = t.closest('.ex-main');
    if (exMain) { const box = exMain.closest('.ex'); box.classList.toggle('open'); exMain.setAttribute('aria-expanded', box.classList.contains('open')); return; }
    const play = t.closest('.video .play');
    if (play) {
      const v = play.closest('.video');
      if (v.classList.contains('playing')) return;
      v.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube.com/embed/${v.dataset.yt}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="ویدیو"></iframe>`);
      v.classList.add('playing'); return;
    }
    const seg = t.closest('.seg button');
    if (seg) {
      draft[seg.dataset.k] = seg.dataset.v;
      seg.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === seg));
      if (draft.age) {
        const first = !prefs;
        prefs = { age: draft.age }; writePrefs(prefs);
        if (first && (location.hash || '#/start').startsWith('#/start')) viewStart();
      }
      return;
    }
    if (t.closest('[data-tour-start]')) { startTour(); return; }
    if (t.closest('[data-signout]')) { signOut(); return; }
    const back = t.closest('[data-back]');
    if (back) { if (history.length > 1) history.back(); else location.hash = back.dataset.back; return; }
    const filt = t.closest('.chip[data-filter]');
    if (filt) { exFilter = filt.dataset.filter; document.querySelectorAll('.chip[data-filter]').forEach(x => x.classList.toggle('on', x === filt)); $('#exlist').innerHTML = exListHtml(); return; }
    if (t.closest('[data-print]')) { window.print(); return; }
    const so = t.closest('[data-step-open]');
    if (so) { const [w, code] = so.dataset.stepOpen.split('|'); unlockAudio(); openStep(+w, code); return; }
    const st = t.closest('[data-step]');
    if (st) {
      const act = st.dataset.step;
      if (act === 'close') closeStep();
      else if (act === 'done') setDone();
      else if (act === 'next') nextExercise();
      else if (act === 'prev') prevExercise();
      else if (act === 'skip') { stopTick(); ST.phase = 'work'; ST.set++; renderStep(); }
      else if (act === 'add15') { ST.end += 15000; ST.total += 15; tickRest(); }
      else if (act === 'wtimer') toggleWarm();
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'exq') { exQuery = e.target.value; $('#exlist').innerHTML = exListHtml(); } });
  // route() repaints #view wholesale, so a tour step that changed screen waits here
  // for the new view rather than guessing how long the router takes.
  window.addEventListener('hashchange', () => { if (READY) { route(); tourAfterRoute(); } });

  /* ── The Spine (stage65, 2026-10-12; Amir: "fed from spine", one source) ──
     Each course exercise names its Spine entry (`spine`, else its own id). The entry's Farsi steps, cues, purpose and
     court line, and its video, come live from get_exercises_fa() and replace the course's own copies, so a fix on the
     Spine reaches every buyer. The last answer is kept on the phone (tps.spinefa) and used first, so the course opens
     offline with it. With no entry, or nothing in Farsi on it yet, the course's own text stays. The Spine's one fault
     replaces the old list of common mistakes: CUE-7, each thing said once. Local test modes never call the server. */
  const SPINE_KEY = 'tps.spinefa';
  function spineCached() { try { const v = JSON.parse(localStorage.getItem(SPINE_KEY) || 'null'); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
  function applySpine(list) {
    if (!list || !C.exercises) return;
    const byId = {}; list.forEach(e => { if (e && e.id) byId[e.id] = e; });
    Object.keys(C.exercises).forEach(k => {
      const ex = C.exercises[k];
      if (!ex) return;
      if (!ex._own) ex._own = { purpose: ex.purpose, tennis: ex.tennis, cues: ex.cues, avoid: ex.avoid, mistakes: ex.mistakes };
      const o = ex._own, sp = byId[ex.spine || k];
      const cues = sp && sp.cues && typeof sp.cues === 'object' ? sp.cues : null;
      ex.purpose = (sp && sp.purpose) || o.purpose;
      ex.tennis = (sp && sp.tennis) || o.tennis;
      ex.cues = cues && cues.good && cues.good.length ? cues.good : o.cues;
      ex.avoid = cues && cues.bad && cues.bad.length ? cues.bad[0] : o.avoid;
      ex.mistakes = cues ? null : o.mistakes;
      ex.steps = sp && Array.isArray(sp.steps) && sp.steps.length ? sp.steps : null;
      ex.spineVideo = (sp && sp.video) || '';
    });
  }
  async function refreshSpine() {
    if (window.LOCAL) return;
    try {
      const r = await withTimeout(fetch(SB_URL + '/rest/v1/rpc/get_exercises_fa', { method: 'POST', cache: 'no-store',
        headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' }), 15000);
      if (!r || !r.ok) return;
      const list = await withTimeout(r.json(), 15000);
      if (!Array.isArray(list)) return;
      const txt = JSON.stringify(list);
      if (txt === localStorage.getItem(SPINE_KEY)) return;
      try { localStorage.setItem(SPINE_KEY, txt); } catch (e) { /* storage full: still used for this open */ }
      applySpine(list);
      if (READY && (!stepEl() || stepEl().hidden)) route();
    } catch (e) { /* offline: the copy on the phone stays */ }
  }

  const startApp = () => { if (!window.LOCAL) applySpine(spineCached()); READY = true; route(); maybeTour(); refreshSpine(); };
  document.querySelectorAll('a[data-buy]').forEach(a => { a.href = BUY_URL; });   // the demo bar in index.html
  (window.LOCAL ? loadLocalContent().then(startApp) : DEMO ? bootDemo(startApp) : bootCloud(startApp)).catch(err => {
    view().innerHTML = `<div class="section"><div class="card clay"><h3>محتوا بارگذاری نشد</h3><p class="lead" dir="ltr">${esc(err.message)}</p></div></div>`;
  });
})();
