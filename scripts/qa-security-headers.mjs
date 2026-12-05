// KORASTINE security header and policy audit.
//
// Static half: every page that ships must carry the policy its surface owns,
// and the codebase must stay free of the sinks and secrets that turn a small
// bug into an incident.
//
// Live half: compares the headers the site actually sends with
// security/headers-baseline.json. GitHub Pages sends none of the hardening
// headers, so the baseline records that fact instead of pretending otherwise.
// Flip "mode" to "proxied" once korastine.de5.net is served through the proxy
// in security/cloudflare/ and the same command starts enforcing every header.
//
// Usage: node scripts/qa-security-headers.mjs [--offline] [--require-generated] [--json]

import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {POLICIES, cspString, cspDiff, readPageCsp, readPageReferrer, REFERRER_BY_PAGE} from "./security-policies.mjs";

const args = new Set(process.argv.slice(2));
const offline = args.has("--offline");
const requireGenerated = args.has("--require-generated");

const tracked = execFileSync("git", ["ls-files", "-z"], {encoding: "utf8"}).split("\0").filter(Boolean);
const baseline = JSON.parse(fs.readFileSync("security/headers-baseline.json", "utf8"));
const failures = [], warnings = [], notes = [];

// ---------------------------------------------------------------- pages ----
// Hand-maintained pages own an explicit policy; generated SEO pages are
// rewritten by the scheduled SEO refresh, so they are reported as coverage
// until --require-generated is passed.
const PAGES = {
  "index.html": "app",
  "about/index.html": "generated",
  "privacy/index.html": "generated",
  "terms/index.html": "generated",
  "login/index.html": "login",
  "admin/index.html": "admin"
};
const generatedPages = tracked.filter(p => /^(?:matches|scores)\/[^/]+\/index\.html$/.test(p));

for (const [file, policy] of Object.entries(PAGES)) {
  const html = fs.readFileSync(file, "utf8");
  const expected = cspString(policy, {meta: true});
  const diff = cspDiff(readPageCsp(html), expected);
  if (diff) failures.push({kind: "page-policy", file, detail: diff});
  const referrer = readPageReferrer(html);
  if (referrer !== REFERRER_BY_PAGE[policy]) failures.push({kind: "page-referrer", file, detail: "expected " + REFERRER_BY_PAGE[policy] + ", got " + referrer});
}

let generatedWithPolicy = 0;
const generatedWrong = [];
for (const file of generatedPages) {
  const csp = readPageCsp(fs.readFileSync(file, "utf8"));
  if (!csp) continue;
  const diff = cspDiff(csp, cspString("generated", {meta: true}));
  if (diff) generatedWrong.push({file, detail: diff});
  else generatedWithPolicy++;
}
if (generatedWrong.length) failures.push({kind: "generated-policy", detail: generatedWrong.length + " generated page(s) carry a different policy", sample: generatedWrong.slice(0, 3)});
if (requireGenerated && generatedWithPolicy !== generatedPages.length) {
  failures.push({kind: "generated-coverage", detail: generatedWithPolicy + "/" + generatedPages.length + " generated pages carry the policy"});
} else if (generatedWithPolicy !== generatedPages.length) {
  warnings.push({kind: "generated-coverage", detail: generatedWithPolicy + "/" + generatedPages.length + " generated pages carry the policy; the scheduled SEO refresh applies the rest"});
}

// ------------------------------------------------------------- code sinks ----
// Runtime code only: build scripts legitimately use new Function to sandbox
// live.js, and generated pages contain no script at all.
const runtimeCode = tracked.filter(p => /^(?:[^/]+\.js|login\/[^/]+\.js|admin\/js\/[^/]+\.js|admin\/js\/sections\/[^/]+\.js|admin\/admin-sw\.js|sw\.js)$/.test(p));
const SINKS = [
  ["eval", /\beval\s*\(/],
  ["new Function", /\bnew\s+Function\s*\(/],
  ["document.write", /document\.write\s*\(/],
  ["inline handler", /\son[a-z]+\s*=\s*["'][^"']/i],
  ["javascript: url", /["']javascript:/i],
  ["srcdoc", /\bsrcdoc\s*=/i]
];
for (const file of [...runtimeCode, ...Object.keys(PAGES)]) {
  const text = fs.readFileSync(file, "utf8");
  for (const [name, re] of SINKS) {
    const m = re.exec(text);
    if (!m) continue;
    failures.push({kind: "code-sink", file, detail: name + " at offset " + m.index});
  }
}

// ------------------------------------------------------------------ secrets ----
const SECRETS = [
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ["github-token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/],
  ["supabase-secret", /\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
  ["live-payment-key", /\b(?:sk_live|rk_live)_[A-Za-z0-9]{16,}\b/],
  ["cloud-access-key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/]
];
let scanned = 0;
for (const file of tracked) {
  if (!/\.(?:js|mjs|ts|html|css|json|yml|yaml|sql|md|txt|webmanifest|xml)$/i.test(file)) continue;
  let stat;
  try { stat = fs.statSync(file); } catch { continue; }
  if (stat.size > 4 * 1024 * 1024) continue;
  const text = fs.readFileSync(file, "utf8");
  scanned++;
  for (const [name, re] of SECRETS) if (re.test(text)) failures.push({kind: "secret", file, detail: name});
  for (const m of text.matchAll(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g)) {
    try {
      const payload = JSON.parse(Buffer.from(m[0].split(".")[1], "base64url").toString("utf8"));
      if (payload.role === "service_role") failures.push({kind: "secret", file, detail: "service_role JWT"});
    } catch {}
  }
}

// ------------------------------------------------------ proxy configuration ----
// The Cloudflare configuration is what turns these policies into headers, so it
// must not drift from the module either.
{
  const file = "security/cloudflare/response-headers.json";
  if (fs.existsSync(file)) {
    const config = JSON.parse(fs.readFileSync(file, "utf8"));
    const byName = Object.fromEntries((config.rules || []).map(rule => [rule.name, rule.headers || {}]));
    const expected = {
      "CSP app": cspString("app"),
      "CSP login": cspString("login"),
      "CSP admin": cspString("admin")
    };
    for (const [name, policy] of Object.entries(expected)) {
      const actual = byName[name]?.["content-security-policy"];
      if (!actual) failures.push({kind: "proxy-config", file, detail: name + " is missing"});
      else {
        const diff = cspDiff(actual, policy);
        if (diff) failures.push({kind: "proxy-config", file, detail: name + ": " + diff});
      }
    }
    const rules = (config.rules || []).length;
    if (config.plan === "free" && rules > 10) failures.push({kind: "proxy-config", file, detail: rules + " rules exceed the Cloudflare Free limit of 10"});

    // The browser side of the freshness rule cannot live in a bypass Cache Rule
    // (Cloudflare exposes Browser TTL only for eligible responses), so it is a
    // response header here. Losing it would let a browser hold the HTML shell
    // for the origin's ten minutes.
    const cacheRule = (config.rules || []).find(rule => /no-cache/.test(rule.headers?.["cache-control"] || ""));
    if (!cacheRule) failures.push({kind: "proxy-config", file, detail: "no rule sets cache-control: no-cache for documents and data"});
    else if (!/\.json/.test(cacheRule.expression) || !/\.html/.test(cacheRule.expression)) {
      failures.push({kind: "proxy-config", file, detail: cacheRule.name + " does not cover both .html and .json"});
    }
    const hstsRule = (config.rules || []).find(rule => rule.headers?.["strict-transport-security"]);
    const hstsValue = hstsRule?.headers["strict-transport-security"];
    if (config.hsts && hstsValue !== config.hsts.header_value) {
      failures.push({kind: "proxy-config", file, detail: "HSTS header " + hstsValue + " does not match hsts.header_value " + config.hsts.header_value});
    }
  }
}

// ------------------------------------------------------------ live headers ----
const live = {};
if (!offline) {
  for (const route of ["/", "/login/", "/admin/"]) {
    try {
      const r = await fetch(baseline.origin.replace(/\/$/, "") + route, {redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000)});
      const h = {};
      for (const [k, v] of r.headers) h[k.toLowerCase()] = v;
      live[route] = {status: r.status, headers: h};
    } catch (error) {
      live[route] = {error: String(error.message || error).slice(0, 120)};
      failures.push({kind: "live-probe", route, detail: "request failed: " + live[route].error});
    }
  }
  for (const [route, result] of Object.entries(live)) {
    if (!result.headers) continue;
    for (const name of baseline.required) {
      const value = result.headers[name];
      if (!value) { failures.push({kind: "header-missing", route, detail: name}); continue; }
      if (name === "content-security-policy") {
        const diff = cspDiff(value, cspString(route === "/login/" ? "login" : route === "/admin/" ? "admin" : "app"));
        if (diff) failures.push({kind: "header-policy", route, detail: diff});
      }
    }
    for (const name of baseline.forbidden || []) {
      if (result.headers[name]) failures.push({kind: "header-forbidden", route, detail: name + ": " + result.headers[name]});
    }
    if (baseline.mode === "pages-only") {
      const present = Object.keys(result.headers).filter(n => (baseline.optional || []).includes(n));
      if (present.length) warnings.push({kind: "header-unexpected", route, detail: "hardening headers already present: " + present.join(", ")});
    }
  }
}

// ------------------------------------------------------------------ report ----
const report = {
  generatedAt: new Date().toISOString(),
  scope: "repository policy conformance, runtime sinks, secret patterns and public response headers; not a penetration test",
  baseline: {mode: baseline.mode, origin: baseline.origin, required: baseline.required},
  filesScanned: scanned,
  pages: {handMaintained: Object.keys(PAGES).length, generated: generatedPages.length, generatedWithPolicy},
  live,
  failures,
  warnings,
  notes
};
fs.writeFileSync("security-report.json", JSON.stringify(report, null, 2) + "\n");
if (args.has("--json")) console.log(JSON.stringify(report, null, 2));
else {
  console.log("SECURITY_HEADERS " + JSON.stringify({mode: baseline.mode, files: scanned, pages: report.pages, failures: failures.length, warnings: warnings.length}));
  for (const f of failures) console.log("FAIL " + f.kind + " " + (f.file || f.route || "") + " " + (f.detail || ""));
  for (const w of warnings) console.log("WARN " + w.kind + " " + (w.file || w.route || "") + " " + (w.detail || ""));
}
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Security headers (" + baseline.mode + ")\n\n" + JSON.stringify(report.pages) + "\n\n" + failures.map(f => "- FAIL " + f.kind + " " + (f.file || f.route || "") + " " + (f.detail || "")).join("\n") + "\n");
}
if (failures.length) process.exitCode = 1;
