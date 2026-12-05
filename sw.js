/* KORASTINE: versioned, atomic app shell. Live data stays network-only. */
const PREFIX = "korastine-app-";
const CACHE = PREFIX + "perf-v138-tabdefer-fonts";
const LOGO_CACHE = "korastine-immutable-logos-v1";
const LOGO_LIMIT=256;
const SHELL = [
  "./",
  "./index.html",
  "./bootstrap.js?v=2",
  "./ui-init.js?v=1",
  "./tab-loader.js?v=1",
  "./app.css?v=191",
  "./fonts.css?v=1",
  "./live.js?v=193",
  "./predict.js?v=135",
  "./highlights.js?v=126",
  "./lockers.js?v=99",
  "./app.js?v=240",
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
    .then(() => self.skipWaiting()));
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

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  if (/^(?:login(?:\/|$)|admin(?:\/|$)|privacy(?:\/|$)|terms(?:\/|$)|scores\/|matches\/|sitemap\.xml$)/.test(url.pathname.slice(ROOT.pathname.length))) return;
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
  if (/\/(?:fixtures|egypt-fixtures|tv|tables)\.json$/.test(url.pathname) || /\/scoreboards(?:-slim)?\/\d{8}\.json$/.test(url.pathname) || /\/logos\/mirror-index\.json$/.test(url.pathname) || /\/provider-data\/[a-z0-9.-]+\.json$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Serve the installed HTML and its exact asset versions together.
    if (request.mode === "navigate" && (url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + "index.html")) {
      return (await cache.match(new URL("./index.html", ROOT).href)) || Response.error();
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
