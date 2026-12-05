#!/usr/bin/env node
/* KORASTINE — what a cold visit actually downloads, so the cache model has numbers.
 *
 * Loads the live site once in a real browser, no cache, and totals the responses
 * by kind. The split matters: only the static, versioned files can be cached at
 * the edge (security/cloudflare/cache-rules.md). Everything else — the HTML and
 * the .json data — must stay uncached, so it keeps coming from the origin on
 * every visit. The numbers this prints are measured; the "after" figure built
 * from them is a model, and it is labelled as one.
 *
 * Usage: node scripts/qa-performance-baseline.mjs [--base https://korastine.de5.net] [--json]
 */
const args = new Set(process.argv.slice(2));
const baseArg = process.argv.find(a => a.startsWith("--base="));
const BASE = (baseArg ? baseArg.split("=")[1] : "https://korastine.de5.net").replace(/\/$/, "");

const CACHEABLE = /\.(?:png|webp|jpg|jpeg|svg|css|js|woff2)$/i;

function kindOf(url) {
  const path = new URL(url).pathname;
  if (path === "/" || path.endsWith(".html")) return "html";
  if (path.endsWith(".json")) return "data";
  if (/\.(?:js)$/i.test(path)) return "js";
  if (/\.css$/i.test(path)) return "css";
  if (/\.(?:png|webp|jpg|jpeg|svg)$/i.test(path)) return "image";
  if (/\.woff2$/.test(path)) return "font";
  return "other";
}

async function main() {
  const {chromium} = await import("playwright");
  const browser = await chromium.launch();
  const rows = [];
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const started = Date.now();
    page.on("response", async r => {
      const url = r.url();
      if (!url.startsWith(BASE) && !/^(?:https:\/\/[^/]+\.gn-acc\.workers\.dev|https:\/\/snzbpzsuezieumkgjhyq\.supabase\.co|https:\/\/site\.(?:web\.)?api\.espn\.com)/.test(url)) return;
      let bytes = 0;
      try { bytes = (await r.body()).byteLength; } catch { bytes = Number(r.headers()["content-length"] || 0); }
      rows.push({url, path: new URL(url).pathname, kind: kindOf(url), bytes, status: r.status(), thirdParty: !url.startsWith(BASE)});
    });
    await page.goto(BASE + "/", {waitUntil: "load", timeout: 45000});
    await page.waitForTimeout(7000);
    const loadMs = Date.now() - started;

    const byKind = {};
    for (const row of rows) {
      const bucket = byKind[row.kind] || (byKind[row.kind] = {requests: 0, bytes: 0});
      bucket.requests++;
      bucket.bytes += row.bytes;
    }
    const total = {requests: rows.length, bytes: rows.reduce((n, r) => n + r.bytes, 0)};
    const own = rows.filter(r => !r.thirdParty);
    const cacheable = own.filter(r => CACHEABLE.test(r.path) && !r.path.endsWith(".json"));
    const uncacheable = own.filter(r => !cacheable.includes(r));

    const model = {
      coldBytes: total.bytes,
      repeatVisitBytesFromOrigin: uncacheable.reduce((n, r) => n + r.bytes, 0),
      repeatVisitBytesFromEdge: cacheable.reduce((n, r) => n + r.bytes, 0),
      repeatVisitRequestsFromOrigin: uncacheable.length,
      repeatVisitRequestsFromEdge: cacheable.length,
      savedFraction: Number(((cacheable.reduce((n, r) => n + r.bytes, 0) / (total.bytes || 1)) * 100).toFixed(1))
    };

    console.log("PERF_BASELINE " + JSON.stringify({base: BASE, loadMs, total, byKind, model}));
    for (const row of rows.sort((a, b) => b.bytes - a.bytes).slice(0, 12)) {
      console.log("PERF_ASSET " + JSON.stringify({path: row.path, kind: row.kind, bytes: row.bytes, status: row.status, thirdParty: row.thirdParty}));
    }
    console.log("NOTE the 'after' figure is a model built from these measured bytes: it assumes the four cache rules are applied and that the second visit finds the static files at the edge. It is not a measurement of the proxied site.");
    if (args.has("--json")) console.log(JSON.stringify({rows, byKind, total, model}, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(e => { console.error(e); process.exitCode = 2; });
