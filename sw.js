/* KORASTINE: versioned, atomic app shell. Live data stays network-only. */
const PREFIX = "korastine-app-";
const CACHE = PREFIX + "live-v3-client-2026-12-05-pwa-offline-v1-news-auto-writer-v12-team-v1-banner-align-v1-team-compare-v2";
const LOGO_CACHE = "korastine-immutable-logos-v1";
const LOGO_LIMIT=256;
const SHELL = [
  "./",
  "./index.html",
  "./bootstrap.js?v=2",
  "./ui-init.js?v=1",
  "./tab-loader.js?v=1",
  "./app.css?v=200",
  "./fonts.css?v=1",
  "./ks-extra.css?v=2",
  "./ks-offline.js?v=2",
  "./ks-prefs.js?v=2",
  "./offline.html",
  "./news.css?v=5",
  "./live.js?v=196",
  "./predict.js?v=137",
  "./highlights.js?v=128",
  "./lockers.js?v=99",
  "./news.js?v=12",
  "./app.js?v=252",
  "./mc.css?v=10",
  "./mc.js?v=18",
  "./manifest.webmanifest",
  "./logos/as-roma.png",
  "./lg/egy-ora.svg",
  "./assets-brand.svg",
  "./assets-crest-logo.png",
  "./favicon-v3-32.png",
  "./favicon-v3-48.png",
  "./favicon-v3-192.png",
  "./app-192.png",
  "./app-256.png",
  "./app-512.png",
  "./pwa-maskable-512.png",
  "./apple-touch-icon-v2.png"
];
const ROOT = new URL("./", self.location.href);
const SHELL_URLS = new Set(SHELL.map(path => new URL(path, ROOT).href));

self.addEventListener("install", event => {
  // addAll is atomic: a failed required download rejects installation.
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(SHELL.map(path => new Request(new URL(path, ROOT), { cache: "reload" }))))
    .then(() => maybeSkipWaiting()));
});

// A new worker waits so the page can offer "update now". Pages from before this prompt existed
// cannot answer the ping, so for them the worker still activates at once (the old behaviour).
async function maybeSkipWaiting() {
  const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (!list.length) return self.skipWaiting();
  const ready = await Promise.all(list.map(client => new Promise(resolve => {
    const ch = new MessageChannel();
    const timer = setTimeout(() => resolve(false), 800);
    ch.port1.onmessage = e => { clearTimeout(timer); resolve(!!(e.data && e.data.type === "KS_PROMPT_READY")); };
    try { client.postMessage({ type: "KS_PING" }, [ch.port2]); } catch (_) { clearTimeout(timer); resolve(false); }
  })));
  if (ready.some(ok => !ok)) return self.skipWaiting();
}

self.addEventListener("message", event => {
  if (event.data && event.data.type === "KS_SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

async function fromNetwork(request, cache, useFallback) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      try { await cache.put(request, response.clone()); } catch (_) {}
      return response;
    }
    if (useFallback && (response.status >= 500 || response.status === 429)) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    return response;
  } catch (_) {
    return (useFallback && await cache.match(request)) || Response.error();
  }
}

/* لمس إشعار هدف: يفتح الصفحة المفتوحة أو يفتح الموقع */
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow("./");
  }));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  if (/^(?:login(?:\/|$)|admin(?:\/|$)|privacy(?:\/|$)|terms(?:\/|$)|scores\/|matches\/|team\/|sitemap\.xml$)/.test(url.pathname.slice(ROOT.pathname.length))) {
    /* الصفحات دي دايمًا من الشبكة ومش بتتخزن؛ لو مفيش اتصال بس بنعرض صفحة "غير متصل" بدل خطأ المتصفح */
    if (request.mode === "navigate") {
      event.respondWith(fetch(request).catch(async () => (await (await caches.open(CACHE)).match(new URL("./offline.html", ROOT).href)) || Response.error()));
    }
    return;
  }
  // Only content-addressed, immutable images survive shell-version changes.
  if (/^logos\/(?:mirror\/[a-f0-9]{24}\.(?:png|webp|jpg)|thumb-v2\/[a-f0-9]{24}\.webp)$/.test(url.pathname.slice(ROOT.pathname.length))&&!url.search) {
    event.respondWith((async()=>{
      const cache=await caches.open(LOGO_CACHE),hit=await cache.match(request);
      if(hit)return hit;
      const response=await fetch(request);
      if(response.ok&&/^image\//.test(response.headers.get("Content-Type")||"")){
        const copy=response.clone();
        event.waitUntil((async()=>{try{await cache.put(request,copy);const keys=await cache.keys();if(keys.length>LOGO_LIMIT)await Promise.all(keys.slice(0,keys.length-LOGO_LIMIT).map(k=>cache.delete(k)))}catch(_){}})());
      }
      return response;
    })());return;
  }
  if (/\/(?:fixtures|egypt-fixtures|tv|tables|team-index|team-compare)\.json$/.test(url.pathname) || /\/scoreboards(?:-slim)?\/\d{8}\.json$/.test(url.pathname) || /\/logos\/mirror-index\.json$/.test(url.pathname) || /\/provider-data\/[a-z0-9.-]+\.json$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Serve the installed HTML and its exact asset versions together.
    if (request.mode === "navigate" && (url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + "index.html")) {
      return (await cache.match(new URL("./index.html", ROOT).href)) || (await cache.match(new URL("./offline.html", ROOT).href)) || Response.error();
    }
    if (SHELL_URLS.has(url.href)) {
      return (await cache.match(request)) || fromNetwork(request, cache, true);
    }
    // An unknown JS/CSS version must never fall back to another version.
    if (/\.(?:js|css)$/i.test(url.pathname)) {
      try { return await fetch(request); } catch (_) { return Response.error(); }
    }
    const hit = await cache.match(request);
    return hit || fromNetwork(request, cache, true);
  })());
});
