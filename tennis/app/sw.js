/* Tennis Performance System app: its LAST service worker (course move step 12, 2026-12-07; Amir: "start the main move").
   The course lives in program.html now; index.html here only sends people there. A phone that has the old app installed
   still opens it from the old worker's cache, so this worker is the update that ends it: the browser fetches it on the next
   open, it takes over at once, deletes the old app's own caches (tps-shell-*, tps-art; never program.html's aap-* or
   art-aap-v1), takes itself off and reloads every open window of the old app. With no worker left, the reload reaches
   index.html from the network, which clears the rest (the offline book in IndexedDB, the sign-in keys) and goes on to
   program.html. No fetch handler: from now on every request in this folder goes to the network.
   VERSION is kept so scripts/stamp_tps_app.py and the root sw.js comments still find it; it means nothing now. */
const VERSION = 'moved-2026-12-07';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k.startsWith('tps-shell-') || k === 'tps-art').map(k => caches.delete(k)));
    } catch (err) { /* nothing to clear */ }
    try { await self.registration.unregister(); } catch (err) { /* index.html tries again */ }
    try {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      wins.forEach(w => { try { w.navigate(w.url); } catch (err) { /* it lands on the next open */ } });
    } catch (err) { /* no windows */ }
  })());
});
