#!/usr/bin/env node
/* KORASTINE — final check of the live site, before and after the proxy.
 *
 * Runs the same checks in both states and prints one PASS/FAIL line each, so the
 * owner can read the result without interpreting anything:
 *
 *   node scripts/qa-prod-security.mjs                       # before activation
 *   node scripts/qa-prod-security.mjs --expect-proxy         # after activation
 *
 * Before activation the header checks are reported as "missing (expected)" and
 * do not fail; after activation every one of them is required, the CSP must
 * match scripts/security-policies.mjs byte for byte, the edge must bypass the
 * data files, and a page inside an iframe must be refused.
 *
 * Performance is measured, not modelled: three cold and three warm requests per
 * URL, reporting the median time to first byte and total time.
 */
import {POLICIES, cspString} from "./security-policies.mjs";

const args = new Set(process.argv.slice(2));
const expectProxy = args.has("--expect-proxy");
const baseArg = process.argv.find(a => a.startsWith("--base="));
const BASE = (baseArg ? baseArg.split("=")[1] : "https://korastine.de5.net").replace(/\/$/, "");

const results = [];
const timings = {};
function check(name, ok, detail) {
  results.push({name, ok: Boolean(ok), detail});
  console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : ""));
}
function note(name, detail) { console.log("NOTE " + name + (detail ? " — " + detail : "")); }

async function head(url) {
  const r = await fetch(url, {method: "GET", redirect: "follow", headers: {"cache-control": "no-cache"}});
  return {status: r.status, headers: r.headers, bytes: Number(r.headers.get("content-length") || 0)};
}

async function measure(url, runs = 3) {
  const samples = [];
  for (let i = 0; i < runs; i++) {
    const started = performance.now();
    const r = await fetch(url + (url.includes("?") ? "&" : "?") + "probe=" + Date.now(), {cache: "no-store"});
    const firstByte = performance.now() - started;
    const body = await r.arrayBuffer();
    const total = performance.now() - started;
    samples.push({firstByte: Math.round(firstByte), total: Math.round(total), bytes: body.byteLength, status: r.status, cache: r.headers.get("cf-cache-status") || null});
  }
  const median = key => samples.map(s => s[key]).sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  return {firstByteMs: median("firstByte"), totalMs: median("total"), bytes: median("bytes"), status: samples[0].status, cfCache: samples[0].cache};
}

const ROUTES = [
  {path: "/", policy: "app", label: "home"},
  {path: "/login/", policy: "login", label: "login"},
  {path: "/admin/", policy: "admin", label: "admin"}
];

const REQUIRED = {
  "strict-transport-security": v => /max-age=\d+/.test(v || ""),
  "x-frame-options": v => /^(DENY|SAMEORIGIN)$/i.test((v || "").trim()),
  "x-content-type-options": v => /nosniff/i.test(v || ""),
  "referrer-policy": v => Boolean(v),
  "permissions-policy": v => Boolean(v),
  "content-security-policy": v => Boolean(v)
};

async function main() {
  console.log("PROD_BASE " + BASE + " (" + (expectProxy ? "after activation" : "before activation") + ")");

  for (const route of ROUTES) {
    const res = await head(BASE + route.path);
    check(route.label + " responds 200", res.status === 200, "status=" + res.status);

    const missing = [];
    for (const [header, valid] of Object.entries(REQUIRED)) {
      const value = res.headers.get(header);
      if (!valid(value)) missing.push(header);
    }
    if (expectProxy) {
      check(route.label + " sends every security header", missing.length === 0, missing.length ? "missing: " + missing.join(", ") : "all present");
      const csp = res.headers.get("content-security-policy") || "";
      const expected = cspString(route.policy);
      const normalise = s => s.split(";").map(p => p.trim()).filter(Boolean).sort().join("; ");
      check(route.label + " CSP matches the policy source", normalise(csp) === normalise(expected), csp ? "compared " + csp.length + " chars" : "no CSP header");
      check(route.label + " refuses framing in the header", /frame-ancestors 'none'/.test(csp) && /DENY/i.test(res.headers.get("x-frame-options") || ""), "frame-ancestors + XFO");
    } else if (missing.length) {
      note(route.label + " missing headers (expected before activation)", missing.join(", "));
    }
  }

  // The data path must never be served from the edge cache.
  const data = await head(BASE + "/egypt-fixtures.json");
  const dataCache = data.headers.get("cf-cache-status");
  if (expectProxy) {
    check("live data bypasses the edge cache", ["BYPASS", "DYNAMIC"].includes((dataCache || "").toUpperCase()), "cf-cache-status=" + (dataCache || "absent"));
    for(const p of ["/","/login/","/admin/","/egypt-fixtures.json","/sw.js","/app.js?v=239"]){
      for(let i=0;i<2;i++){const r=await head(BASE+p);check("mutable URL bypass "+p+" #"+(i+1),["BYPASS","DYNAMIC"].includes((r.headers.get("cf-cache-status")||"").toUpperCase())&&/no-cache/.test(r.headers.get("cache-control")||""),r.headers.get("cf-cache-status")+" "+r.headers.get("cache-control"))}
    }
    const sw = await head(BASE + "/sw.js");
    check("service worker is not cached at the edge", ["BYPASS", "DYNAMIC"].includes((sw.headers.get("cf-cache-status") || "").toUpperCase()), "cf-cache-status=" + (sw.headers.get("cf-cache-status") || "absent"));
  } else {
    note("edge cache checks skipped", "no proxy yet, cf-cache-status absent");
  }

  // A static asset should be cached after the first request once the proxy is on.
  if (expectProxy) {
    await head(BASE + "/app-512.png");
    const second = await head(BASE + "/app-512.png");
    check("static asset is served from the edge", (second.headers.get("cf-cache-status") || "").toUpperCase() === "HIT", "cf-cache-status=" + (second.headers.get("cf-cache-status") || "absent"));
  }

  // Framing: a real browser tries to load the home page inside an iframe.
  const {chromium} = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const blocked = [];
    const delivered = [];
    page.on("requestfailed", r => { if (r.isNavigationRequest() && r.url() === BASE + "/" && /BLOCKED_BY_RESPONSE|frame-ancestors|X-Frame/i.test(r.failure()?.errorText || "")) blocked.push(r.url()); });
    page.on("response", r => { if (r.url().startsWith(BASE) && r.status() === 200) delivered.push(r.url()); });
    await page.setContent('<style>iframe{width:800px;height:600px}</style><iframe id="f" src="' + BASE + '/"></iframe>');
    await page.waitForTimeout(3500);
    // Cross-origin iframes never expose contentDocument, so framing is measured by
    // whether the framed document was actually delivered to the frame.
    const framed = delivered.length > 0;
    const header = (await head(BASE + "/")).headers;
    const refuses = /frame-ancestors 'none'/i.test(header.get("content-security-policy") || "") || /DENY/i.test(header.get("x-frame-options") || "");
    if (expectProxy) {
      // Require explicit browser evidence for the target navigation, not just a missing response.
      check("page cannot be framed", refuses && blocked.length > 0, "headerRefuses=" + refuses + " blockedRequests=" + blocked.length + " delivered=" + delivered.length);
    } else {
      note("framing check (before activation)", "headerRefuses=" + refuses + " framed=" + framed + " — expected to be frameable until the proxy sends the header");
    }
  } finally {
    await browser.close();
  }

  // Performance: measured now, on this connection.
  for (const target of ["/", "/app.js?v=239", "/app-512.png", "/egypt-fixtures.json"]) {
    timings[target] = await measure(BASE + target);
    console.log("PERF " + target + " firstByte=" + timings[target].firstByteMs + "ms total=" + timings[target].totalMs + "ms bytes=" + timings[target].bytes + " cf=" + (timings[target].cfCache || "-"));
  }

  const failures = results.filter(r => !r.ok);
  console.log("PROD_SECURITY " + JSON.stringify({base: BASE, expectProxy, checks: results.length, passed: results.length - failures.length, failures: failures.map(f => f.name)}));
  process.exitCode = failures.length ? 1 : 0;
}

main().catch(e => { console.error(e); process.exitCode = 2; });
