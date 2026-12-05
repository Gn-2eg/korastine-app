#!/usr/bin/env node
/* KORASTINE — edge cache vs Service Worker, proved rather than asserted.
 *
 * The site has two caches: the browser's Service Worker and (once the domain is
 * behind Cloudflare) the edge. Either one holding a stale copy is silent: the
 * app gets a 200 OK with old numbers and nothing logs an error.
 *
 * This runs the real sw.js in a real browser against a local origin behind a
 * simulated edge, in two configurations:
 *
 *   rules  the cache rules in security/cloudflare/cache-rules.json (data and HTML
 *          bypass the edge, only versioned or hashed assets get a long TTL)
 *   naive  the misconfiguration those rules exist to prevent: a rule that makes
 *          .json and .html eligible, which freezes the live numbers silently.
 *          This is a control, not Cloudflare's default — Cloudflare does not
 *          cache HTML or JSON out of the box, and the point is that the rules
 *          keep it that way even if someone later adds a cache-everything rule.
 *
 * For each configuration it changes a data file and the HTML on the origin, then
 * reloads and asks the page what it sees. "rules" must show the new content and
 * "naive" must show the old one: the second half is the control that proves the
 * test can actually detect staleness.
 *
 * Usage: node scripts/qa-cache-consistency.mjs [--json]
 */
import {createServer} from "node:http";
import {readFile, writeFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import path from "node:path";

const args = new Set(process.argv.slice(2));
const OUT = "qa-security-artifacts";
const REPORT = "qa-cache-consistency.json";
const MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon"};

const root = process.cwd();
const overlay = new Map();      // path -> Buffer, stands in for "a deploy happened"
const hits = new Map();         // path -> origin request count
const DATA = "/egypt-fixtures.json";
const ASSET = "/app-512.png";

async function originFile(urlPath) {
  if (overlay.has(urlPath)) return overlay.get(urlPath);
  let file = decodeURIComponent(urlPath);
  if (file.endsWith("/")) file += "index.html";
  const full = path.join(root, file);
  if (!full.startsWith(root)) throw new Error("outside root");
  return readFile(full);
}

// ------------------------------------------------------------------ origin
function startOrigin() {
  return new Promise(resolve => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url, "http://x");
      hits.set(url.pathname, (hits.get(url.pathname) || 0) + 1);
      try {
        const body = await originFile(url.pathname);
        // GitHub Pages' real behaviour, measured 2026-12-05.
        const served = url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname;
        res.writeHead(200, {"content-type": MIME[path.extname(served)] || "application/octet-stream", "cache-control": "max-age=600", "x-origin": "github-pages-like"});
        res.end(body);
      } catch { res.writeHead(404, {"cache-control": "max-age=600"}).end("not found"); }
    });
    server.listen(0, "127.0.0.1", () => resolve({server, port: server.address().port}));
  });
}

// -------------------------------------------------------------------- edge
function startEdge(originPort, mode) {
  const store = new Map(); // key -> {body, type, storedAt, ttl}
  const status = [];       // cf-cache-status log
  const isData = p => p.endsWith(".json");
  const isDoc = p => p === "/" || p.endsWith(".html") || p.endsWith(".webmanifest") || p.endsWith("sw.js") || p.endsWith("admin-sw.js");
  const isAsset = p => /\.(?:png|webp|jpg|svg|css|js|woff2)$/.test(p);

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const key = url.pathname + url.search;
    const bypass = mode === "rules" ? (isData(url.pathname) || isDoc(url.pathname)) : false;
    const cacheable = isAsset(url.pathname) || (mode === "naive" && (isData(url.pathname) || url.pathname.endsWith(".html")));
    const ttl = isAsset(url.pathname) ? 31536000 : 600;

    if (!bypass && cacheable && store.has(key)) {
      const hit = store.get(key);
      if (Date.now() - hit.storedAt < hit.ttl * 1000) {
        status.push({path: url.pathname, status: "HIT", age: Math.round((Date.now() - hit.storedAt) / 1000)});
        res.writeHead(200, {"content-type": hit.type, "cf-cache-status": "HIT", "age": String(Math.round((Date.now() - hit.storedAt) / 1000)), "cache-control": "max-age=" + hit.ttl});
        res.end(hit.body);
        return;
      }
    }
    const upstream = await fetch("http://127.0.0.1:" + originPort + req.url);
    const body = Buffer.from(await upstream.arrayBuffer());
    const type = upstream.headers.get("content-type") || "application/octet-stream";
    const label = bypass ? "BYPASS" : cacheable ? "MISS" : "DYNAMIC";
    status.push({path: url.pathname, status: label});
    if (!bypass && cacheable) store.set(key, {body, type, storedAt: Date.now(), ttl});
    const headers = {"content-type": type, "cf-cache-status": label, "cache-control": "max-age=" + (cacheable ? ttl : 600)};
    res.writeHead(upstream.status, headers);
    res.end(body);
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve({server, port: server.address().port, status, store})));
}

// ------------------------------------------------------------------- run
const results = [];
function check(mode, name, ok, detail) {
  results.push({mode, name, ok: Boolean(ok), detail});
  console.log((ok ? "PASS " : "FAIL ") + mode + " " + name + (detail ? " — " + detail : ""));
}

async function runMode(browser, mode) {
  overlay.clear();
  hits.clear();
  const {server: origin, port: originPort} = await startOrigin();
  const edge = await startEdge(originPort, mode);
  const base = "http://127.0.0.1:" + edge.port;
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto(base + "/", {waitUntil: "load", timeout: 45000});
    await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return;
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 5000);
          navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(timer); resolve(); });
        });
      }
    });

    const before = await page.evaluate(async () => (await (await fetch("/egypt-fixtures.json", {cache: "no-store"})).json()).__probe || null);
    check(mode, "data loads before the change", before === null || before === undefined, "probe=" + String(before));

    // Warm the edge for the document too, so the control has an old copy to
    // serve. Without this a first-ever request could never be stale.
    await page.request.get(base + "/about/index.html");

    // "A deploy happened": data and HTML change on the origin.
    const data = JSON.parse(await readFile(path.join(root, "egypt-fixtures.json"), "utf8"));
    data.__probe = "changed-" + mode;
    overlay.set(DATA, Buffer.from(JSON.stringify(data)));
    const html = await readFile(path.join(root, "about/index.html"), "utf8");
    const marked = Buffer.from(html.replace("<head>", '<head>\n<meta name="cache-probe" content="changed-' + mode + '">'));
    overlay.set("/about/index.html", marked);
    overlay.set("/about/", marked);

    await page.reload({waitUntil: "load", timeout: 45000});
    const after = await page.evaluate(async () => (await (await fetch("/egypt-fixtures.json", {cache: "no-store"})).json()).__probe || null);
    // The app shell is served from the Service Worker's versioned cache on
    // purpose, so HTML freshness is measured at the edge with the worker out of
    // the path (page.request bypasses the page entirely).
    const htmlSeen = await page.request.get(base + "/about/index.html").then(async r => /cache-probe" content="([^"]+)"/.exec(await r.text())?.[1] || null);

    if (mode === "rules") {
      check(mode, "live data is fresh after the change", after === "changed-rules", "probe=" + String(after));
      check(mode, "HTML is fresh after the change", htmlSeen === "changed-rules", "probe=" + String(htmlSeen));
    } else {
      check(mode, "control: data goes stale at the edge", after === null, "probe=" + String(after));
      check(mode, "control: HTML goes stale at the edge", htmlSeen === null, "probe=" + String(htmlSeen));
    }

    // The worker must never hold a data file.
    const inWorkerCache = await page.evaluate(async () => {
      const names = await caches.keys();
      for (const name of names) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        if (keys.some(r => new URL(r.url).pathname === "/egypt-fixtures.json")) return name;
      }
      return null;
    });
    check(mode, "Service Worker holds no data file", inWorkerCache === null, "cache=" + String(inWorkerCache));

    // A versioned asset should be cached at the edge, not fetched every time.
    const assetHitsBefore = hits.get(ASSET) || 0;
    await page.request.get(base + ASSET + "?v=probe");
    await page.request.get(base + ASSET + "?v=probe");
    const assetHitsAfter = hits.get(ASSET) || 0;
    const assetStatuses = edge.status.filter(s => s.path === ASSET).map(s => s.status);
    check(mode, "versioned asset served from the edge on the second request", assetStatuses.includes("HIT"), "statuses=" + assetStatuses.join(",") + " originHits=" + (assetHitsAfter - assetHitsBefore));
  } finally {
    await context.close();
    edge.server.close();
    origin.close();
  }
}

async function specCheck() {
  // The simulated edge below mirrors the shipped rules. These assertions catch a
  // drift between the two: a widened rule 1 or a rule 4 that forgets to exclude
  // the hashed paths would silently reintroduce the staleness the rules prevent.
  const spec = JSON.parse(await readFile("security/cloudflare/cache-rules.json", "utf8"));
  const byName = Object.fromEntries(spec.rules.map(r => [r.name, r]));
  const immutable = byName["Immutable versioned and hashed assets"];
  const other = byName["Other static files keep the origin TTL"];
  check("spec", "rule 1 requires a version query", /query contains "v="/.test(immutable.expression), "expression checked");
  check("spec", "rule 1 covers only hashed logo paths", /\/logos\/mirror\//.test(immutable.expression) && /\/logos\/thumb-v2\//.test(immutable.expression), "paths checked");
  check("spec", "rule 1 never matches the workers", /not ends_with\(http\.request\.uri\.path, "sw\.js"\)/.test(immutable.expression), "sw.js excluded");
  check("spec", "rule 4 excludes the hashed paths", /not starts_with\(http\.request\.uri\.path, "\/logos\/mirror\/"\)/.test(other.expression), "exclusion present");
  check("spec", "rule 4 excludes versioned URLs", /not \(http\.request\.uri\.query contains "v="\)/.test(other.expression), "exclusion present");
  check("spec", "data and documents are bypassed", byName["Live data is never cached"]?.cache_eligibility === "bypass" && byName["Documents, the worker and crawler files"]?.cache_eligibility === "bypass", "both bypass");
  check("spec", "only versioned assets get a long TTL", immutable.edge_ttl?.default === 31536000 && other.edge_ttl?.mode === "respect_origin", "edge TTLs checked");
}

async function main() {
  const {chromium} = await import("playwright");
  const browser = await chromium.launch();
  try {
    await specCheck();
    await runMode(browser, "rules");
    await runMode(browser, "naive");
  } finally {
    await browser.close();
  }
  const failures = results.filter(r => !r.ok);
  console.log("CACHE_CONSISTENCY " + JSON.stringify({
    checks: results.length,
    passed: results.length - failures.length,
    failures: failures.map(f => f.mode + ":" + f.name)
  }));
  await writeFile(REPORT, JSON.stringify({ranAt: new Date().toISOString(), results}, null, 2));
  if (args.has("--json")) console.log(JSON.stringify(results, null, 2));
  process.exitCode = failures.length ? 1 : 0;
}

main().catch(e => { console.error(e); process.exitCode = 2; });
