#!/usr/bin/env node
/* KORASTINE — apply the policy source of truth to every artifact.
 *
 * scripts/security-policies.mjs is the single source. This script writes it out
 * so nobody edits a CSP by hand: the meta tag in each hand-maintained page, and
 * the CSP values in security/cloudflare/response-headers.json.
 *
 * Usage: node scripts/apply-security-policies.mjs [--check]
 *   --check  report what would change and exit 1 if anything is out of date
 */
import fs from "node:fs";
import {POLICIES, cspString, REFERRER_BY_PAGE} from "./security-policies.mjs";

const check = process.argv.includes("--check");
const PAGES = {
  "index.html": "app",
  "about/index.html": "generated",
  "login/index.html": "login",
  "admin/index.html": "admin",
  "terms/index.html": "docs",
  "privacy/index.html": "docs"
};
const HEADERS = "security/cloudflare/response-headers.json";
const CSP_RULES = {"CSP app": "app", "CSP docs": "docs", "CSP login": "login", "CSP admin": "admin"};

const changes = [];

for (const [file, policy] of Object.entries(PAGES)) {
  if (!fs.existsSync(file)) { changes.push({file, note: "missing"}); continue; }
  const before = fs.readFileSync(file, "utf8");
  let after = before;
  const csp = cspString(policy, {meta: true});
  const referrer = REFERRER_BY_PAGE[policy];

  if (/<meta http-equiv="Content-Security-Policy"[^>]*>/.test(after)) {
    after = after.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
  } else {
    after = after.replace(/<head>/, '<head>\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
  }
  if (/<meta name="referrer"[^>]*>/.test(after)) {
    after = after.replace(/<meta name="referrer"[^>]*>/, '<meta name="referrer" content="' + referrer + '">');
  } else {
    after = after.replace(/<head>/, '<head>\n<meta name="referrer" content="' + referrer + '">');
  }
  if (after !== before) {
    changes.push({file, policy});
    if (!check) fs.writeFileSync(file, after);
  }
}

if (fs.existsSync(HEADERS)) {
  const before = fs.readFileSync(HEADERS, "utf8");
  const doc = JSON.parse(before);
  for (const rule of doc.rules) {
    const policy = CSP_RULES[rule.name];
    if (!policy) continue;
    const next = cspString(policy);
    if (rule.headers["content-security-policy"] !== next) {
      rule.headers["content-security-policy"] = next;
      changes.push({file: HEADERS, rule: rule.name});
    }
  }
  const after = JSON.stringify(doc, null, 2) + "\n";
  if (!check && changes.some(c => c.file === HEADERS)) fs.writeFileSync(HEADERS, after);
}

console.log("POLICY_APPLY " + JSON.stringify({check, changes, policies: Object.keys(POLICIES)}));
process.exitCode = check && changes.length ? 1 : 0;
