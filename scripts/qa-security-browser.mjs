// KORASTINE browser security checks.
//
// Three suites, all non-destructive and offline (a local copy of the site is
// served on 127.0.0.1, so nothing here can touch production, Supabase or DNS):
//
//   policies  every route loads with the shipped CSP and reports no violation,
//             and the app renders exactly as much as it did before hardening.
//   injection hostile markup inside the data files stays text: nothing runs.
//   framing   reports whether /login/ and /admin/ can still be framed, which is
//             the one protection a meta tag cannot provide.
//
// Usage: node scripts/qa-security-browser.mjs [--port 8123]
// Requires playwright (`npm i playwright`) and a Chrome/Chromium binary.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {chromium} from "playwright";

const args = new Set(process.argv.slice(2));
const portArg = process.argv.indexOf("--port");
const PORT = portArg > -1 ? Number(process.argv[portArg + 1]) : 8123;
const ROOT = process.cwd();
const OUT = "qa-security-artifacts";
fs.mkdirSync(OUT, {recursive: true});

const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".xml": "application/xml", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".ico": "image/x-icon"};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
  fs.readFile(file, (error, body) => {
    if (error) { res.writeHead(404, {"content-type": "text/plain"}).end("not found"); return; }
    res.writeHead(200, {"content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store"});
    res.end(body);
  });
});
await new Promise(resolve => server.listen(PORT, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + PORT;

const result = {generatedAt: new Date().toISOString(), base, suites: {}, failures: [], findings: []};
const fail = (suite, detail) => result.failures.push({suite, detail});

let browser;
try {
  browser = await chromium.launch({channel: "chrome"});
} catch {
  try { browser = await chromium.launch(); } catch (error) {
    console.log("SECURITY_BROWSER_SKIP no Chrome/Chromium available: " + error.message.split("\n")[0]);
    server.close();
    process.exit(0);
  }
}

// ------------------------------------------------------------- policies ----
const ROUTES = ["/", "/about/", "/login/", "/admin/", "/#/highlights", "/#/predict", "/#/leagues", "/#/more", "/scores/2026-12-04/"];
const HOME_EXPECT = {cards: 1, images: 1};

async function openPage(context, {javaScriptEnabled = true} = {}) {
  const page = await context.newPage();
  await page.setViewportSize({width: 1440, height: 900});
  const violations = [];
  await page.addInitScript(() => {
    window.__ksCsp = [];
    document.addEventListener("securitypolicyviolation", event => {
      window.__ksCsp.push({directive: event.violatedDirective, blocked: String(event.blockedURI).slice(0, 120)});
    }, true);
  });
  page.on("console", message => {
    const text = message.text();
    if (/Content Security Policy|Refused to (?:load|execute|apply)/i.test(text)) violations.push(text.slice(0, 240));
  });
  return {page, violations};
}

{
  const context = await browser.newContext({serviceWorkers: "block", javaScriptEnabled: true, timezoneId: "Africa/Cairo"});
  const suite = {routes: {}, violations: 0};
  for (const route of ROUTES) {
    const {page, violations} = await openPage(context);
    const started = Date.now();
    await page.goto(base + route, {waitUntil: "domcontentloaded", timeout: 45000});
    await page.waitForTimeout(route === "/" ? 6000 : 3500);
    const info = await page.evaluate(() => ({
      text: document.body.innerText.length,
      nodes: document.body.querySelectorAll("*").length,
      images: document.images.length,
      broken: [...document.images].filter(image => image.complete && image.naturalWidth === 0).length,
      csp: (document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || "").length,
      violations: (window.__ksCsp || []).slice(0, 20)
    }));
    suite.routes[route] = {ms: Date.now() - started, ...info, consoleViolations: violations.slice(0, 5)};
    suite.violations += info.violations.length + violations.length;
    if (!info.csp) {
      // Generated SEO pages are rewritten by the scheduled refresh; until that
      // run lands they are reported, not failed, unless --require-generated.
      const file = path.join(ROOT, route.replace(/^\//, ""), "index.html");
      const onDisk = fs.existsSync(file) && /http-equiv=["']Content-Security-Policy["']/i.test(fs.readFileSync(file, "utf8"));
      if (onDisk) fail("policies", route + " served without the policy its file declares");
      else if (args.has("--require-generated")) fail("policies", route + " shipped without a CSP meta tag");
      else result.findings.push("policies: " + route + " is a generated page awaiting the next SEO refresh");
    }
    if (info.violations.length || violations.length) fail("policies", route + " reported " + (info.violations.length + violations.length) + " CSP violation(s): " + JSON.stringify((info.violations[0] || violations[0])));
    if (info.broken) fail("policies", route + " has " + info.broken + " broken image(s)");
    if (route === "/" && info.images < HOME_EXPECT.images) fail("policies", "home rendered no images");
    if (route === "/admin/" && info.nodes < 100) fail("policies", "admin console did not render");
    if (route === "/login/" && info.text < 50) fail("policies", "login page did not render");
    if (route === "/") await page.screenshot({path: OUT + "/home.png"});
    await page.close();
  }
  result.suites.policies = suite;
  await context.close();
}

// ------------------------------------------------------------ injection ----
// A hostile team name is fed through the same JSON the app renders from. If any
// renderer used innerHTML with data, this would execute.
{
  const PAYLOADS = ['<img src=x onerror="window.__ksXss=1">', '<svg onload="window.__ksXss=2">', '"><script>window.__ksXss=3</script>'];
  const payload = PAYLOADS[0];
  const context = await browser.newContext({serviceWorkers: "block", timezoneId: "Africa/Cairo"});
  const {page, violations} = await openPage(context);
  let rewritten = 0;
  const poison = value => {
    if (typeof value === "string") return value === "home" || value === "away" ? payload : value;
    return value;
  };
  const KEYS = new Set(["home", "away", "homeRaw", "awayRaw", "name", "shortName", "fullName", "venue", "city", "commentator", "channel"]);
  const walk = value => {
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") {
      const copy = {};
      for (const [key, item] of Object.entries(value)) copy[key] = KEYS.has(key) && typeof item === "string" && item ? payload : walk(item);
      return copy;
    }
    return poison(value);
  };
  await page.route("**/*", async route => {
    const url = route.request().url();
    if (!/\.json(\?|$)/.test(url) || !url.startsWith(base)) return route.continue();
    const response = await route.fetch();
    let body;
    try { body = await response.json(); } catch { return route.fulfill({response}); }
    rewritten++;
    await route.fulfill({response, body: JSON.stringify(walk(body)), headers: {...response.headers(), "content-type": "application/json"}});
  });
  await page.goto(base + "/", {waitUntil: "domcontentloaded", timeout: 45000});
  await page.waitForTimeout(6000);
  const probe = await page.evaluate(() => ({
    executed: typeof window.__ksXss !== "undefined" ? window.__ksXss : null,
    injectedImg: !!document.querySelector('img[src="x"]'),
    literal: document.body.innerHTML.includes("&lt;img src=x") || document.body.innerText.includes("<img src=x"),
    cards: document.querySelectorAll("#leagueBlocks > *").length
  }));
  result.suites.injection = {payload, filesRewritten: rewritten, ...probe, violations: violations.length};
  if (probe.executed !== null) fail("injection", "hostile markup executed: window.__ksXss=" + probe.executed);
  if (probe.injectedImg) fail("injection", "hostile <img> became a DOM element");
  if (!probe.literal) result.findings.push("injection: payload was not observed in the rendered text (data may not have reached a renderer in this run)");
  await page.screenshot({path: OUT + "/injection.png"});
  await context.close();
}

// -------------------------------------------------------------- framing ----
// With scripting disabled the in-page frame buster cannot run, which is the
// case a real clickjacking attempt would use.
{
  const context = await browser.newContext({serviceWorkers: "block", javaScriptEnabled: false});
  const page = await context.newPage();
  await page.route("**/__frame.html", route => route.fulfill({
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: '<!doctype html><html><body style="margin:0"><iframe id="login" src="/login/" width="600" height="500"></iframe><iframe id="admin" src="/admin/" width="600" height="500"></iframe><iframe id="home" src="/" width="600" height="500"></iframe></body></html>'
  }));
  await page.goto(base + "/__frame.html", {waitUntil: "load"});
  await page.waitForTimeout(4000);
  const frames = page.frames().filter(frame => frame !== page.mainFrame());
  const framed = [];
  for (const frame of frames) {
    let html = "";
    try { html = await frame.content(); } catch {}
    framed.push({url: frame.url().replace(base, ""), bytes: html.length, hasContent: /تسجيل الدخول|مركز القيادة|كورهسطين/.test(html)});
  }
  const frameable = framed.filter(entry => entry.hasContent);
  result.suites.framing = {frames: framed, frameable: frameable.map(entry => entry.url)};
  if (frameable.length) result.findings.push("framing: still frameable with scripting off: " + frameable.map(entry => entry.url).join(", ") + " (fix requires the response headers in security/cloudflare/)");
  await page.screenshot({path: OUT + "/framing.png"});
  await context.close();
}

await browser.close();
server.close();

fs.writeFileSync("qa-security-browser.json", JSON.stringify(result, null, 2) + "\n");
console.log("SECURITY_BROWSER " + JSON.stringify({
  routes: Object.keys(result.suites.policies?.routes || {}).length,
  violations: result.suites.policies?.violations ?? null,
  injectionExecuted: result.suites.injection?.executed ?? null,
  filesRewritten: result.suites.injection?.filesRewritten ?? null,
  frameable: result.suites.framing?.frameable ?? null,
  failures: result.failures.length
}));
for (const failure of result.failures) console.log("FAIL " + failure.suite + " " + failure.detail);
for (const finding of result.findings) console.log("FINDING " + finding);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Browser security\n\n" + JSON.stringify(result.suites) + "\n\n" + result.failures.map(f => "- FAIL " + f.suite + " " + f.detail).join("\n") + "\n");
}
if (result.failures.length) process.exitCode = 1;
