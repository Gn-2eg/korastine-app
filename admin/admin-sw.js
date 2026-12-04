/* KORASTINE COMMAND CENTER - admin-only pass-through service worker.
 *
 * The public site registers sw.js at scope "/" with a cache-first shell. That
 * worker also controls /admin/ navigations for anyone who has the PWA
 * installed, which would serve a stale admin shell after a deploy. Registering
 * this worker at scope "/admin/" takes over that scope only.
 *
 * It has no fetch handler on purpose: every request goes straight to the
 * network, so the command center is never served from a cache, and the public
 * site's caching behaviour is untouched.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
