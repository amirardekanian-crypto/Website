// Sends the reminders that are due. Deliberately dumb.
//
// The DECISION — who is due a reminder, which kind, in which language, with what words — lives in
// public.push_due() in supabase/stage84_push.sql, because that is the part worth testing, and the
// rehearsal (scripts/push/rehearse_push.mjs) runs it. This function asks that question, carries the
// answers to Google and Apple, and writes down what happened. It decides nothing of its own.
//
// Called once an hour by pg_cron (through pg_net). An athlete's reminder goes at THEIR local hour, so
// an hourly run is what makes every time zone work from one job: push_due() only returns the phones
// for whom it is their hour right now.
//
// ⚠️ verify_jwt must be OFF for this function, for the reason athlete-login explains: the platform's
// check accepts the publishable key as a valid JWT, and every visitor to the site holds that. The real
// check is below — a shared secret in a header that only the cron job knows (PUSH_CRON_SECRET).
// A service-role key is NOT used for that, because the cron command is stored in the database and the
// key would be sitting in cron.job in plain text.
// ⚠️ A DEPLOY MUST SAY verify_jwt false. It defaults to TRUE, and then pg_net's call is refused at the
// gateway with a 401 before a line of this runs — every reminder, the crew and the cycle all silent,
// with nothing in the database looking wrong. It happened on 2026-10-20 with stage86's deploy; the
// check that catches it is firing push_fire() and crew_push_fire() by hand and reading
// net._http_response for a 200.
//
//   POST /push-send            send what is due: the reminders, the crew AND a published cycle
//   POST /push-send?only=crew  the crew only. What the 15-minute job calls (stage86).
//   POST /push-send?dry=1      say what WOULD go, send nothing. Safe to run any time.
//   POST /push-send?only=rest  the rest alert (stage107, 2026-11-02): "10 seconds left" on a phone whose athlete left the app
//                              mid-rest. Two callers. The PHONE, with { endpoint, end, token } as a text/plain body (token =
//                              the athlete's own sign-in): this arms that phone's row AS THE ATHLETE (push_rest_arm(), which
//                              refuses anyone else's phone), so the sign-in is the check here and not x-push-key. And the
//                              every-minute job (push_rest_fire(), x-push-key, no body), only when a phone is due within 70 s.
//                              Either way the answer goes back at once and the wait runs in the background
//                              (EdgeRuntime.waitUntil): every alert waits 75 s at most, far inside the 150 s wall clock.
//                              push_rest_take() is the one door to sending, so two callers that saw the same rest send it once,
//                              and a rest the athlete came back to (push_rest_disarm()) sends nothing.
//                              stage108 (2026-11-02): the same road carries a second kind, { kind: 'finish', endpoint, at, token }
//                              from the phone: "Your session is still open", 10 minutes after the last set of a session left
//                              open (push_finish_arm()). The job's list and the one door to sending are push_alert_due() and
//                              push_alert_take(), which answer for both kinds with each kind's words, tag, TTL and urgency.
//   POST /push-send?only=coach the coach's doorbell (stage123, 2026-11-23): a new workout or application rings coach.html on the
//                              coach's own devices (coach_push_subs). Asked by the trigger that filed it (coach_push_fire(), x-push-key)
//                              and by the every-minute job while a line is owed (coach_push_tick()). coach_push_take() is the one door:
//                              a line is taken for 2 minutes, so two callers at once send it once; the words are coach_push_words()'s.
//
// THE FIVE KINDS, and where each one is decided: habits and workout in push_due() (stage84, hourly,
// at the athlete's own hour), crew in crew_push_due() (stage86, every 15 minutes), cycle in
// cycle_push_due() (stage87, hourly), and From Amir in amir_push_due() (stage155, hourly: his week note
// and his answer to a question). All five answer in the same columns, so the loop below carries
// them without knowing which is which; the only places this file can tell them apart are the
// `kind ===` tests at the end, because each kind writes down what it sent in its own way.
//
// TWO A DAY IN ALL (stage154, Amir 2026-12-08: «همه، تیم هم»). However many kinds are owed, an athlete is
// sent at most two of them on their local day, and the crew at most one of the two. push_cap_take() is
// the one door: asked before a group is sent, it locks the athlete's rows, so this run and the crew's
// 15-minute run, which meet at :00, can never both take the last place. A group it refuses is simply
// not sent and its own mark is not moved, so it stays owed (the crew's news and a cycle until tomorrow;
// a reminder, which belongs to its hour, is not sent that day). Groups go in the order of PRIORITY below,
// so when two places are left and four kinds are owed, Amir's own words and a new cycle go first.
// Every phone failed: push_cap_back() gives the place back. The rest alert, the "still open" reminder
// and the coach's doorbell are not counted and do not pass this door.
// A row may carry `url`, where a tap lands (stage154: the crew's, since sw.js can no longer tell a folded
// crew notification by its title); sw.js reads it before its own guess.
//
// THE CREW (stage86). public.crew_push_due() answers in exactly the same columns as push_due(), so
// everything below carries both without knowing the difference. Two things do differ, and they are
// the only two `kind === 'crew'` tests in this file: the crew's answer comes back from
// crew_push_done(), which moves a watermark rather than writing a day to a ledger; and a dry run asks
// for it with p_mark false, so saying what WOULD go never swallows an event.
// Until stage86 is applied that function does not exist, which is not a failure of the reminders: the
// error is read and ignored, and the hourly run carries on.
//
// WHERE THE KEYS LIVE. In public.push_config, a one-row table only the service role can read, NOT in
// Edge Function secrets. Two reasons: the hourly job needs the same shared secret, so one place means
// the two can never disagree; and it is one fewer thing for Amir to set by hand in a dashboard.
// Environment variables of the same names still win if they are set, so the keys can be moved into
// Supabase's own secret store later without touching this code.
//   url / secret                the sender's address and the shared secret the hourly job sends
//   vapid_public / vapid_private / vapid_subject
//
// ⚠️ push_config is deliberately NOT in BACKUP_TABLES: a weekly backup file on Amir's PC holding the
// private key and the shared secret is worse than losing them. Losing them is recoverable — generate
// a new pair, and each app re-subscribes silently the next time it opens, because the PERMISSION is
// already granted and only the key changes. That is the one thing that must not be lost.
// ⚠️ vapid_public must be the key the apps subscribe with (assets/js/push.js). If they ever disagree,
// every push is refused with 403 and nothing else looks wrong.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { sendPush } from './webpush.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-push-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// The rest alert (stage107) and the "still open" reminder (stage108). Waits until it is due, takes it (only while its token is live),
// sends it with its own kind's tag, TTL and urgency (push_alert_take() decides them: the rest 30 s and high, the reminder an hour).
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const REST_WINDOW = 75;   // seconds; the every-minute job's window is 70, so every alert is in some run's
interface AlertDue { endpoint: string; kind: string; due_at: string; token: string }
// deno-lint-ignore no-explicit-any
async function restSend(db: any, vapid: { subject: string; publicKey: string; privateKey: string }, d: AlertDue) {
  const wait = Math.min(REST_WINDOW * 1000, Math.max(0, Date.parse(d.due_at) - Date.now()));
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  const { data, error } = await db.rpc('push_alert_take', { p_endpoint: d.endpoint, p_kind: d.kind, p_token: d.token });
  if (error || !data || !data.length) return 'not owed';
  const t = data[0];
  const payload = JSON.stringify({ title: t.title, body: t.body, tag: t.tag, sent: Date.now() });
  const r = await sendPush({ endpoint: t.endpoint, p256dh: t.p256dh, auth: t.auth }, payload, vapid, { ttl: t.ttl, urgency: t.urgency });
  if (r.gone) await db.rpc('push_drop', { p_endpoint: t.endpoint });
  return r.ok ? 'sent' : 'failed ' + r.status;
}
function inBackground(p: Promise<unknown>) {
  const safe = p.catch(e => console.error('rest alert:', e));
  if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(safe);
  return safe;
}

interface Due {
  endpoint: string; p256dh: string; auth: string; athlete_id: string; kind: string;
  title: string; body: string; tag: string; ttl: number; day: string; url?: string | null;
}
// stage154: the order groups are sent in, so the two places of the day go to what matters most.
const PRIORITY: Record<string, number> = { amir: 0, cycle: 1, workout: 2, habits: 3, crew: 4 };
const missing = (m: string) => /does not exist|could not find|schema cache/i.test(m);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const db = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  );

  // The keys and the shared secret, from the table the hourly job also reads. An environment
  // variable of the same name wins, so they can be moved into Supabase's secret store later.
  const { data: cfgRow } = await db.from('push_config').select('*').eq('id', true).maybeSingle();
  const cfg = (cfgRow ?? {}) as Record<string, string | null>;
  const pick = (env: string, col: string) => Deno.env.get(env) || cfg[col] || '';

  const secret = pick('PUSH_CRON_SECRET', 'secret');
  const given = req.headers.get('x-push-key') ?? '';
  // Constant-time-ish: compare lengths first, then every character, so a wrong key cannot be found
  // one character at a time by timing the answer.
  const same = secret.length > 0 && given.length === secret.length &&
    given.split('').reduce((a, c, i) => a | (c.charCodeAt(0) ^ secret.charCodeAt(i)), 0) === 0;

  const params = new URL(req.url).searchParams;
  const dry = params.get('dry') === '1';
  const only = params.get('only') ?? '';

  const publicKey = pick('VAPID_PUBLIC', 'vapid_public');
  const privateKey = pick('VAPID_PRIVATE', 'vapid_private');
  const subject = pick('VAPID_SUBJECT', 'vapid_subject') || 'mailto:amirardekanian@gmail.com';

  // The rest alert (stage107). The phone's call is checked by the athlete's own sign-in, inside push_rest_arm().
  if (only === 'rest') {
    if (!publicKey || !privateKey) return json({ error: 'the VAPID keys are not set' }, 500);
    const vapid = { subject, publicKey, privateKey };
    if (same) {
      const { data, error } = await db.rpc('push_alert_due', { p_within: REST_WINDOW });
      if (error) return json({ error: 'push_alert_due: ' + error.message }, 500);
      const due = (data ?? []) as AlertDue[];
      inBackground(Promise.all(due.map(d => restSend(db, vapid, d))));
      return json({ rest: due.length });
    }
    // The body is text/plain JSON with the athlete's token in it, NOT an Authorization header: the phone sends it as the page is
    // being hidden (fetch keepalive), and a custom header would need a CORS preflight first, which a page going to sleep may
    // never finish. A plain-text POST is a simple request and goes in one trip.
    let body: { kind?: string; endpoint?: string; end?: string; at?: string; token?: string } = {};
    try { body = JSON.parse(await req.text()); } catch { /* no body: nothing to arm */ }
    const jwt = body.token || (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const kind = body.kind === 'finish' ? 'finish' : 'rest';
    if (!jwt || !body.endpoint || !(kind === 'finish' ? body.at : body.end)) return json({ error: 'no' }, 401);
    const asAthlete = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data, error } = kind === 'finish'
      ? await asAthlete.rpc('push_finish_arm', { p_endpoint: body.endpoint, p_at: body.at })
      : await asAthlete.rpc('push_rest_arm', { p_endpoint: body.endpoint, p_end: body.end });
    if (error) return json({ error: 'arm: ' + error.message }, 400);
    if (!data) return json({ armed: false });
    const d = { endpoint: body.endpoint, kind, due_at: data.at, token: data.token } as AlertDue;
    if (Date.parse(d.due_at) - Date.now() <= REST_WINDOW * 1000) inBackground(restSend(db, vapid, d));
    return json({ armed: true });   // a longer rest is the every-minute job's
  }

  if (!same) return json({ error: 'no' }, 401);
  if (!publicKey || !privateKey) return json({ error: 'the VAPID keys are not set' }, 500);

  // The coach's doorbell (stage123). Every device of the coach's gets every line; one taking it is enough to call it sent.
  if (only === 'coach') {
    const vapid = { subject, publicKey, privateKey };
    const { data: items, error } = await db.rpc('coach_push_take');
    if (error) return json({ error: 'coach_push_take: ' + error.message }, 500);
    const { data: subs, error: e2 } = await db.rpc('coach_push_targets');
    if (e2) return json({ error: 'coach_push_targets: ' + e2.message }, 500);
    const live = (subs ?? []) as { endpoint: string; p256dh: string; auth: string; gone?: boolean }[];
    let sent = 0, failed = 0, dropped = 0;
    for (const it of (items ?? []) as { id: number; title: string | null; body: string | null; url: string | null }[]) {
      if (!it.title) { await db.rpc('coach_push_done', { p_id: it.id, p_ok: true }); continue; }   // its row is gone: nothing to say
      const payload = JSON.stringify({ title: it.title, body: it.body || '', tag: 'coach-' + it.id, url: it.url || '/coach.html', sent: Date.now() });
      let anyOk = false;
      for (const s of live) {
        if (s.gone) continue;
        const r = await sendPush({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth }, payload, vapid, { ttl: 86400, urgency: 'high' });
        if (r.ok) { anyOk = true; sent++; await db.rpc('coach_push_mark', { p_endpoint: s.endpoint, p_result: 'ok' }); }
        else if (r.gone) { s.gone = true; dropped++; await db.rpc('coach_push_mark', { p_endpoint: s.endpoint, p_result: 'gone' }); }
        else { failed++; await db.rpc('coach_push_mark', { p_endpoint: s.endpoint, p_result: 'fail' }); }
      }
      await db.rpc('coach_push_done', { p_id: it.id, p_ok: anyOk });
    }
    return json({ coach: (items ?? []).length, sent, failed, dropped });
  }

  const due: Due[] = [];
  if (only !== 'crew') {
    const { data, error } = await db.rpc('push_due');
    if (error) return json({ error: 'push_due: ' + error.message }, 500);
    due.push(...((data ?? []) as Due[]));
  }
  if (only === '' || only === 'crew') {
    // p_mark false on a dry run: decide everything, move no watermark.
    const { data, error } = await db.rpc('crew_push_due', dry ? { p_mark: false } : {});
    // Before stage86 is applied there is no such function. Anything else is a real error.
    if (error && !/does not exist|could not find|schema cache/i.test(error.message)) {
      return json({ error: 'crew_push_due: ' + error.message }, 500);
    }
    due.push(...((data ?? []) as Due[]));
  }
  if (only === '') {
    // "Your next cycle is ready" (stage87). On the HOURLY run only: a published cycle is a state that
    // stays true, so there is nothing to catch quickly, and the crew's 15-minute tick is left alone.
    const { data, error } = await db.rpc('cycle_push_due', dry ? { p_mark: false } : {});
    if (error && !missing(error.message)) {
      return json({ error: 'cycle_push_due: ' + error.message }, 500);
    }
    due.push(...((data ?? []) as Due[]));
    // From Amir (stage155): his week note, his answer to a question. Hourly, like the cycle; until stage155
    // is applied there is no such function, which is read and ignored like the crew's before stage86.
    const a = await db.rpc('amir_push_due', dry ? { p_mark: false } : {});
    if (a.error && !missing(a.error.message)) {
      return json({ error: 'amir_push_due: ' + a.error.message }, 500);
    }
    due.push(...((a.data ?? []) as Due[]));
  }

  // One notification per athlete per kind, however many phones they have: the ledger is marked once,
  // after every one of their phones has been tried.
  const groups = new Map<string, Due[]>();
  for (const d of due) {
    const k = `${d.athlete_id}|${d.kind}|${d.day}`;
    const g = groups.get(k);
    if (g) g.push(d); else groups.set(k, [d]);
  }
  // stage154: the most important kind first, so the cap's two places go to it.
  const ordered = [...groups.values()].sort((x, y) => (PRIORITY[x[0].kind] ?? 9) - (PRIORITY[y[0].kind] ?? 9));

  if (dry) {
    return json({
      dry: true, phones: due.length, people: groups.size,
      // No athlete id and no endpoint: this answer is read from a browser.
      would: ordered.map(g => ({ kind: g[0].kind, title: g[0].title, phones: g.length })),
    });
  }

  let sent = 0, failed = 0, dropped = 0, capped = 0;
  const trouble: { status: number; body?: string }[] = [];

  for (const phones of ordered) {
    const who = { p_athlete_id: phones[0].athlete_id, p_kind: phones[0].kind, p_day: phones[0].day };
    // Two a day in all (stage154). No answer is no send, so the cap is never passed by a hiccup; before
    // stage154 is applied there is no such function and nothing is capped.
    const cap = await db.rpc('push_cap_take', who);
    if (cap.error && !missing(cap.error.message)) { if (trouble.length < 5) trouble.push({ status: 0, body: 'push_cap_take: ' + cap.error.message }); continue; }
    if (!cap.error && cap.data === false) { capped++; continue; }
    const payload = JSON.stringify({
      title: phones[0].title, body: phones[0].body, tag: phones[0].tag, sent: Date.now(),
      ...(phones[0].url ? { url: phones[0].url } : {}),
    });
    let anyOk = false;
    for (const p of phones) {
      const r = await sendPush(
        { endpoint: p.endpoint, p256dh: p.p256dh, auth: p.auth },
        payload, { subject, publicKey, privateKey }, { ttl: p.ttl },
      );
      if (r.ok) { anyOk = true; sent++; }
      else if (r.gone) {
        // The subscription is dead: uninstalled, permission withdrawn, or the browser rotated it.
        // Deleting it is the whole handling — retrying it for ever is how a sender rots.
        dropped++;
        await db.rpc('push_drop', { p_endpoint: p.endpoint });
      } else {
        failed++;
        if (trouble.length < 5) trouble.push({ status: r.status, body: r.body });
      }
    }
    // One phone taking it is enough to call the day done: a second phone failing should not make the
    // same reminder arrive again an hour later. If EVERY phone failed, push_done(ok => false) stamps
    // the failure but writes no ledger row, so the next run tries once more — and since push_due()
    // still only fires at the athlete's own hour, "once more" is that evening, not a retry storm.
    // The crew's ledger is a watermark instead of a day, so it has its own one-line answer; a total
    // failure leaves the watermark where it was and the next 15-minute tick sends the same news.
    if (!anyOk && !cap.error) await db.rpc('push_cap_back', who);   // nothing arrived: the place is given back
    if (phones[0].kind === 'crew') {
      await db.rpc('crew_push_done', { p_athlete_id: phones[0].athlete_id, p_ok: anyOk });
    } else if (phones[0].kind === 'cycle') {
      // stage87's mark is which cycle they were told about, not a day in a ledger.
      await db.rpc('cycle_push_done', { p_athlete_id: phones[0].athlete_id, p_ok: anyOk });
    } else if (phones[0].kind === 'amir') {
      // stage155's marks: the week note they were told about, and the answers up to the one just sent.
      await db.rpc('amir_push_done', { p_athlete_id: phones[0].athlete_id, p_ok: anyOk });
    } else {
      await db.rpc('push_done', {
        p_athlete_id: phones[0].athlete_id, p_kind: phones[0].kind, p_day: phones[0].day, p_ok: anyOk,
      });
    }
  }

  return json({ people: groups.size, sent, failed, dropped, capped, trouble });
});
