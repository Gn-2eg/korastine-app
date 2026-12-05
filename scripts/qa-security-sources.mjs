#!/usr/bin/env node
/* KORASTINE — CSP vs the real data sources.
 *
 * The earlier suites proved the pages render and the flows work with mocked
 * responses. That says nothing about whether the policy allows the *real*
 * endpoints the app calls in production, including the fallback providers that
 * only fire when the primary one fails. This script closes that gap:
 *
 *   1. static inventory: every host literal in runtime code, classified as a
 *      network source (connect-src) or an image source (img-src), checked
 *      against the policy that is actually shipped;
 *   2. live probes: each real endpoint, primary and fallback, is called from a
 *      page that carries the final CSP, so the browser itself decides. A probe
 *      counts as blocked only when the browser reports a CSP violation — a
 *      provider 4xx/5xx or a CORS refusal is recorded but is not a CSP block;
 *   3. fallback payload: the fallback provider's own JSON is read, the image
 *      hosts inside that payload are extracted and probed too, because a
 *      provider can hand back badges on a host the policy never saw;
 *   4. the real app, loaded with real traffic and no request interception, to
 *      record which sources actually served it and whether anything was blocked.
 *
 * Usage: node scripts/qa-security-sources.mjs [--offline] [--json]
 *   --offline  run only the static inventory (no network at all)
 */
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { POLICIES } from "./security-policies.mjs";

const args = new Set(process.argv.slice(2));
const offline = args.has("--offline");
const probesOnly = args.has("--probes-only");
const appOnly = args.has("--app-only");
const OUT = "qa-security-artifacts";
const REPORT = "qa-security-sources.json";

// ---------------------------------------------------------------- static scan
const RUNTIME = [
  "app.js", "live.js", "mc.js", "predict.js", "sw.js",
  "login/page.js", "login/session.js", "login/favorites.js", "login/favorites-store.js",
  "login/prediction-account.js", "login/prediction-ui.js",
  "admin/js/config.js", "admin/js/api.js", "admin/js/ui.js"
];

// Hosts that are only ever navigated to (news links, canonical/SEO URLs). A
// top-level navigation is not restricted by CSP, so these need no directive.
const NAVIGATION_ONLY = new Set([
  "www.mlssoccer.com", "korastine.de5.net", "www.w3.org", "schema.org",
  "www.youtube.com"
]);

const HOST = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi;

async function staticInventory() {
  const found = new Map(); // host -> {files:Set, network:bool, image:bool}
  for (const file of RUNTIME) {
    if (!existsSync(file)) continue;
    const raw = await readFile(file, "utf8");
    // Hosts mentioned inside comments are not sources; strip them so a comment
    // cannot create a phantom policy gap (or hide one).
    const text = raw
      .replace(/\/\*[\s\S]*?\*\//g, m => " ".repeat(m.length))
      .replace(/(^|[\s;{}])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(m.length - p1.length));
    for (const m of text.matchAll(HOST)) {
      const host = m[1].toLowerCase();
      const before = text.slice(Math.max(0, m.index - 120), m.index);
      const after = text.slice(m.index, m.index + 200);
      const rec = found.get(host) || {files: new Set(), network: false, image: false};
      rec.files.add(file);
      // A URL is a network source when it is handed to fetch()/u()/api(), a
      // string of an API call, or a worker base; it is an image source when it
      // sits in a logo map, a src assignment, or a *Logo field.
      const network = /fetch\(|api\(|u\(|\.php\?|new URL\(|worker|supabase\.co|apis\/|rest\/v1|auth\/v1/.test(after + before);
      const image = /Logo|logo|\.png|\.webp|\.jpg|\.svg|img|src=/.test(after);
      if (network) rec.network = true;
      if (image && !network) rec.image = true;
      if (!network && !image) rec.image = true; // default: treat as media reference
      found.set(host, rec);
    }
  }
  return found;
}

function policyHosts(directive) {
  return new Set(
    (POLICIES.app[directive] || [])
      .filter(v => v.startsWith("https://"))
      .map(v => v.replace("https://", "").replace(/\/$/, ""))
  );
}

function covered(host, set) {
  if (set.has(host)) return true;
  for (const entry of set) {
    if (entry.startsWith("*.")) {
      const base = entry.slice(2);
      if (host === base || host.endsWith("." + base)) return true;
    }
  }
  return false;
}

async function inventory() {
  const found = await staticInventory();
  const connect = policyHosts("connect-src");
  const img = policyHosts("img-src");
  const rows = [];
  for (const [host, rec] of [...found].sort()) {
    if (NAVIGATION_ONLY.has(host)) {
      rows.push({host, kind: "navigation", ok: true, files: [...rec.files]});
      continue;
    }
    const needsConnect = rec.network;
    const needsImg = rec.image;
    const okConnect = !needsConnect || covered(host, connect);
    const okImg = !needsImg || covered(host, img);
    rows.push({
      host,
      kind: needsConnect && needsImg ? "network+image" : needsConnect ? "network" : "image",
      ok: okConnect && okImg,
      inConnect: covered(host, connect),
      inImg: covered(host, img),
      files: [...rec.files]
    });
  }
  return rows;
}

// ------------------------------------------------------------------ live probes
// Real endpoints, primary and fallback, exactly as the app calls them. The
// league ids are the ones the app uses for the Egyptian league (233 / egy.1).
const CONNECT_PROBES = [
  {id: "worker-live-proxy", url: "https://korastine-live-proxy.gn-acc.workers.dev/", role: "primary: live match overlay"},
  {id: "worker-live-proxy-confed", url: "https://korastine-live-proxy.gn-acc.workers.dev/confed", role: "primary: confederation overlay"},
  {id: "worker-scoreboard-pilot", url: "https://korastine-scoreboard-pilot.gn-acc.workers.dev/scoreboard/233?dates=20261205", role: "primary: scoreboard pilot", mode: "opaque"},
  {id: "worker-data-api-preview", url: "https://korastine-data-api-preview.gn-acc.workers.dev/v2/scoreboard/233?day=20261205", role: "primary: data api preview", mode: "opaque"},
  {id: "espn-site-api", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/egy.1/scoreboard", role: "primary: ESPN", mode: "opaque"},
  {id: "espn-site-web-api", url: "https://site.web.api.espn.com/apis/site/v2/sports/soccer/egy.1/scoreboard", role: "fallback: ESPN alternate host"},
  {id: "thesportsdb-events", url: "https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=233", role: "fallback: TheSportsDB when ESPN fails"},
  {id: "supabase-rest", url: "https://snzbpzsuezieumkgjhyq.supabase.co/rest/v1/fixtures?select=*&limit=1", role: "primary: Supabase REST (public read)"},
  {id: "self-data", url: "/egypt-fixtures.json", role: "primary: own data file"}
];

// One real image per host the app can render, taken from the code's own maps.
const IMAGE_PROBES = [
  {id: "espncdn", url: "https://a.espncdn.com/i/teamlogos/soccer/500/1.png"},
  {id: "fotmob", url: "https://images.fotmob.com/image_resources/logo/teamlogo/8256.png"},
  {id: "filgoal", url: "https://semedia.filgoal.com/Photos/Team/Medium/13.png"},
  {id: "wikimedia-thumb", url: "https://thumb.wikimedia.org/wikipedia/en/thumb/5/54/Al_Masry_SC.png/120px-Al_Masry_SC.png"},
  {id: "wikimedia-upload", url: "https://upload.wikimedia.org/wikipedia/en/4/4a/Azam_F.C._logo.png"},
  {id: "wikipedia-en-filepath", url: "https://en.wikipedia.org/wiki/Special:FilePath/Tractor_S.C._Logo.svg?width=250"},
  {id: "wikipedia-fr-filepath", url: "https://fr.wikipedia.org/wiki/Special:FilePath/Djoliba_AC_blason2.png?width=250"},
  {id: "thesportsdb-badge-r2", url: "https://r2.thesportsdb.com/images/media/team/badge/tgekj81580930027.png", role: "fallback payload image host"}
];

const MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon"};

function serve(root) {
  return new Promise(resolve => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url, "http://localhost");
        let file = decodeURIComponent(url.pathname);
        if (file.endsWith("/")) file += "index.html";
        const full = path.join(root, file);
        if (!full.startsWith(root)) { res.writeHead(403).end(); return; }
        const body = await readFile(full);
        res.writeHead(200, {"content-type": MIME[path.extname(full)] || "application/octet-stream", "cache-control": "no-store"});
        res.end(body);
      } catch { res.writeHead(404).end("not found"); }
    });
    server.listen(0, "127.0.0.1", () => resolve({server, port: server.address().port}));
  });
}

async function probe(page, items, kind) {
  return page.evaluate(async ({items, kind}) => {
    const violations = [];
    const onViolation = e => violations.push({directive: e.violatedDirective, blocked: e.blockedURI});
    document.addEventListener("securitypolicyviolation", onViolation);
    const out = [];
    for (const item of items) {
      const started = Date.now();
      const before = violations.length;
      let status = null, bytes = null, error = null, opaque = false;
      try {
        if (kind === "image") {
          await new Promise((resolve, reject) => {
            const img = new Image();
            const timer = setTimeout(() => reject(new Error("timeout")), 7000);
            img.onload = () => { clearTimeout(timer); bytes = (img.naturalWidth || 0) * (img.naturalHeight || 0); resolve(); };
            img.onerror = () => { clearTimeout(timer); reject(new Error("image error")); };
            img.src = item.url;
          });
        } else {
          const ctl = new AbortController();
          const timer = setTimeout(() => ctl.abort(), 7000);
          // Opaque probes exist because a worker can answer a CORS-refused 400 to
          // a localhost origin while serving the production origin normally. The
          // question here is only "does the CSP allow the request to leave", and
          // no-cors answers exactly that without needing the body.
          const r = await fetch(item.url, {mode: item.mode === "opaque" ? "no-cors" : "cors", cache: "no-store", credentials: "omit", signal: ctl.signal});
          clearTimeout(timer);
          status = r.type === "opaque" ? 0 : r.status;
          if (r.type !== "opaque") { const text = await r.text(); bytes = text.length; }
          else opaque = true;
        }
      } catch (e) { error = String(e && e.message || e); }
      const blocked = violations.length > before;
      out.push({
        id: item.id, url: item.url, role: item.role || null, kind,
        csp: blocked ? "blocked" : "allowed",
        status, bytes, error, opaque,
        violations: violations.slice(before).map(v => v.directive + " " + v.blocked),
        ms: Date.now() - started
      });
    }
    document.removeEventListener("securitypolicyviolation", onViolation);
    return out;
  }, {items, kind});
}

async function main() {
  const root = process.cwd();
  const result = {startedAt: new Date().toISOString(), inventory: [], probes: [], app: null, failures: [], warnings: []};

  result.inventory = await inventory();
  for (const row of result.inventory) {
    if (row.ok) continue;
    result.failures.push({kind: "policy-gap", host: row.host, needs: row.kind, files: row.files});
  }
  console.log("SOURCE_INVENTORY " + JSON.stringify({
    hosts: result.inventory.length,
    uncovered: result.inventory.filter(r => !r.ok).map(r => r.host + " (" + r.kind + ")")
  }));

  if (!offline) {
    const {chromium} = await import("playwright");
    const {server, port} = await serve(root);
    const base = "http://127.0.0.1:" + port;
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const violations = [];
      page.on("console", m => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
      await page.goto(base + "/", {waitUntil: "domcontentloaded", timeout: 45000});
      await page.waitForTimeout(600);

      if (!appOnly) result.probes.push(...await probe(page, CONNECT_PROBES, "connect"));

      // TheSportsDB hands back badge URLs on a host no literal in the code
      // mentions. Read its own payload and probe what it returns.
      const tsdb = result.probes.find(p => p.id === "thesportsdb-events");
      if (!appOnly && tsdb && tsdb.status === 200 && tsdb.bytes > 200) {
        const badges = await page.evaluate(async () => {
          const r = await fetch("https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=233", {mode: "cors", cache: "no-store"});
          const j = await r.json();
          const list = (j && j.events) || [];
          const urls = [];
          for (const e of list) for (const k of ["strHomeTeamBadge", "strAwayTeamBadge", "strLeagueBadge"]) if (e && e[k] && !urls.includes(e[k])) urls.push(e[k]);
          return urls.slice(0, 4);
        });
        if (badges.length) {
          result.probes.push(...await probe(page, badges.map((url, i) => ({id: "thesportsdb-badge-" + i, url, role: "fallback payload image"})), "image"));
        } else {
          result.warnings.push("TheSportsDB returned no badge URLs, so its image host was not probed");
        }
      } else {
        result.warnings.push("TheSportsDB fallback probe did not return a payload; its badge host was not probed live");
      }

      if (!appOnly) result.probes.push(...await probe(page, IMAGE_PROBES, "image"));

      for (const p of result.probes) {
        if (p.csp === "blocked") result.failures.push({kind: "csp-blocked", id: p.id, url: p.url, violations: p.violations});
      }

      // Real app, real traffic, no interception: which sources served it?
      if (!probesOnly) {
      const app = await browser.newPage();
      const requests = new Map();
      const blocked = [];
      app.on("request", r => {
        const host = new URL(r.url()).host || "self";
        requests.set(host, (requests.get(host) || 0) + 1);
      });
      app.on("requestfailed", r => {
        if (/csp|Content Security Policy/i.test(r.failure()?.errorText || "")) blocked.push({url: r.url(), why: r.failure().errorText});
      });
      const appViolations = [];
      app.on("console", m => { if (/Content Security Policy/i.test(m.text())) appViolations.push(m.text().slice(0, 200)); });
      const started = Date.now();
      await app.goto(base + "/", {waitUntil: "domcontentloaded", timeout: 45000});
      await app.waitForTimeout(6000);
      const state = await app.evaluate(() => ({
        scoreCards: document.querySelectorAll("[data-m],.card,.match").length,
        rows: document.querySelectorAll("article,li").length,
        text: (document.body.innerText || "").slice(0, 400)
      }));
      result.app = {
        ms: Date.now() - started,
        requests: Object.fromEntries([...requests].sort((a, b) => b[1] - a[1])),
        blockedRequests: blocked,
        consoleViolations: appViolations.slice(0, 10),
        rendered: state
      };
      if (blocked.length || appViolations.length) {
        result.failures.push({kind: "app-traffic-blocked", blocked: blocked.slice(0, 10), violations: appViolations.slice(0, 5)});
      }
      if (!state.rows) result.failures.push({kind: "app-rendered-nothing", state});
      }
    } finally {
      await browser.close();
      server.close();
    }
  }

  const blockedProbes = result.probes.filter(p => p.csp === "blocked").length;
  console.log("SOURCE_PROBES " + JSON.stringify({
    probes: result.probes.length,
    blocked: blockedProbes,
    reachable: result.probes.filter(p => p.status >= 200 && p.status < 400).map(p => p.id),
    providerErrors: result.probes.filter(p => p.error || (p.status && p.status >= 400)).map(p => p.id + (p.status ? ":" + p.status : "")),
    failures: result.failures.length
  }));
  console.log("SOURCE_FAILURES " + JSON.stringify(result.failures.map(f => f.kind + ":" + (f.host || f.id || f.url || ""))));

  await mkdir(OUT, {recursive: true}).catch(() => {});
  await writeFile(REPORT, JSON.stringify(result, null, 2));
  if (args.has("--json")) console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.failures.length ? 1 : 0;
}

main().catch(e => { console.error(e); process.exitCode = 2; });
