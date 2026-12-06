// Single source of truth for every KORASTINE security policy.
//
// GitHub Pages cannot send response headers, so the browser-readable policies
// (Content-Security-Policy, Referrer-Policy) travel as <meta> tags, and the
// header-only directives live in security/cloudflare/response-headers.json for
// the day the site is served through a proxy.
//
// `frame-ancestors` is deliberately dropped from meta output: browsers ignore
// the directive inside <meta>, so shipping it there would only look like
// clickjacking protection. The header configuration carries the real one.
//
// Run `node scripts/qa-security-headers.mjs` after editing any value here: it
// re-reads every page and fails when a page and this file disagree.

import {createHash} from "node:crypto";

// Runs before first paint on the static SEO pages, so a visitor who chose the
// light theme in the app never sees a dark flash on /scores/ or a match page.
// Same rule the app shell runs in bootstrap.js; the policy below allows exactly
// this one inline script by its hash and nothing else.
export const THEME_BOOT = 'try{if(localStorage.getItem("ks_theme")==="light")document.documentElement.setAttribute("data-theme","light")}catch(e){}';
export const THEME_BOOT_HASH = "'sha256-" + createHash("sha256").update(THEME_BOOT, "utf8").digest("base64") + "'";

export const REFERRER_POLICY = "strict-origin-when-cross-origin";

// Account and console pages never leak a URL, not even the origin.
export const REFERRER_BY_PAGE = {
  app: REFERRER_POLICY,
  generated: REFERRER_POLICY,
  login: "no-referrer",
  admin: "no-referrer",
  docs: REFERRER_POLICY
};

// Hosts observed in live traffic (browser trace of every route on 2026-12-05).
// Keep them explicit: a wildcard hides a whole provider behind one line.
const APP = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "script-src-attr": ["'none'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  // Cairo and Changa are served from this origin (fonts.css), so no page loads a
  // third-party font and no external font host is allowed.
  "font-src": ["'self'"],
  "img-src": [
    "'self'",
    "https://*.espncdn.com",
    "https://images.fotmob.com",
    "https://thumb.wikimedia.org",
    "https://upload.wikimedia.org",
    "https://semedia.filgoal.com",
    "https://www.thesportsdb.com",
    "https://r2.thesportsdb.com",
    "https://en.wikipedia.org",
    "https://fr.wikipedia.org"
  ],
  "connect-src": [
    "'self'",
    "https://snzbpzsuezieumkgjhyq.supabase.co",
    "https://korastine-live-proxy.gn-acc.workers.dev",
    "https://korastine-scoreboard-pilot.gn-acc.workers.dev",
    "https://korastine-data-api-preview.gn-acc.workers.dev",
    "https://site.api.espn.com",
    "https://site.web.api.espn.com",
    "https://www.thesportsdb.com"
  ],
  "manifest-src": ["'self'"],
  "worker-src": ["'self'"],
  "media-src": ["'self'"],
  "frame-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"]
};

// Static SEO pages: inline <style>, and the single inline theme boot script
// above, pinned by hash. No other script may run on them.
const GENERATED = {
  "default-src": ["'none'"],
  "script-src": [THEME_BOOT_HASH],
  "style-src": ["'unsafe-inline'"],
  // The archive and match pages carry their styling inline but load the site's
  // self-hosted Cairo/Changa files, so fonts must come from our own origin only.
  "font-src": ["'self'"],
  "img-src": ["'self'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
  "frame-ancestors": ["'none'"]
};

// Account pages: no third-party code, one Supabase origin, no frames.
const LOGIN = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "script-src-attr": ["'none'"],
  "style-src": ["'self'"],
  "img-src": ["'self'"],
  "font-src": ["'self'"],
  "connect-src": ["'self'", "https://snzbpzsuezieumkgjhyq.supabase.co"],
  "manifest-src": ["'self'"],
  "frame-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
  "frame-ancestors": ["'none'"]
};

// Command center: read-only console, same policy as login. Its fonts come from
// ../fonts.css on this origin, so no external font host appears here either.
const ADMIN = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "script-src-attr": ["'none'"],
  "style-src": ["'self'"],
  "font-src": ["'self'"],
  "img-src": ["'self'", "data:"],
  "connect-src": ["'self'", "https://snzbpzsuezieumkgjhyq.supabase.co"],
  "manifest-src": ["'self'"],
  "frame-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
  "frame-ancestors": ["'none'"]
};

// Legal documents: hand-maintained pages with no scripts. Styles and fonts come
// from this origin, so no external host is allowed on them.
const DOCS = {
  "default-src": ["'none'"],
  "style-src": ["'self'"],
  "font-src": ["'self'"],
  "img-src": ["'self'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
  "frame-ancestors": ["'none'"]
};

export const POLICIES = {app: APP, generated: GENERATED, login: LOGIN, admin: ADMIN, docs: DOCS};

// Directives a browser refuses to read from <meta>.
const HEADER_ONLY = new Set(["frame-ancestors", "report-uri", "report-to"]);

export function cspString(name, {meta = false} = {}) {
  const policy = POLICIES[name];
  if (!policy) throw Error("Unknown policy: " + name);
  return Object.entries(policy)
    .filter(([directive]) => !(meta && HEADER_ONLY.has(directive)))
    .map(([directive, values]) => directive + " " + values.join(" "))
    .join("; ");
}

export function referrerTag(policy = REFERRER_POLICY) {
  return '<meta name="referrer" content="' + policy + '">';
}

// The exact tags a page should carry, newline separated, ready to insert in <head>.
export function metaTags(name, {referrer = REFERRER_BY_PAGE[name]} = {}) {
  return '<meta http-equiv="Content-Security-Policy" content="' + cspString(name, {meta: true}) + '">\n' + referrerTag(referrer);
}

// Order-insensitive parse, so hand-written pages can keep their own ordering.
export function parseCsp(text) {
  const map = new Map();
  for (const part of String(text || "").split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const directive = tokens.shift().toLowerCase();
    map.set(directive, [...new Set(tokens)].sort());
  }
  return map;
}

// Returns null when equal, or a short human readable difference.
export function cspDiff(actual, expected) {
  const a = parseCsp(actual), b = parseCsp(expected), problems = [];
  for (const [directive, values] of b) {
    const got = a.get(directive);
    if (!got) problems.push("missing " + directive);
    else if (got.join(" ") !== values.join(" ")) problems.push(directive + ": expected [" + values.join(" ") + "] got [" + got.join(" ") + "]");
  }
  for (const directive of a.keys()) if (!b.has(directive)) problems.push("unexpected " + directive);
  return problems.length ? problems.join("; ") : null;
}

// CSP values contain single quotes, so read the attribute with its own quote.
function attribute(tag, name) {
  const quoted = new RegExp(name + '=("([^"]*)"|\'([^\']*)\')', "i").exec(tag);
  if (!quoted) return null;
  return quoted[2] !== undefined ? quoted[2] : quoted[3];
}

// Pull the policy out of an HTML document (first meta wins, as in browsers).
export function readPageCsp(html) {
  const meta = /<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i.exec(html);
  return meta ? attribute(meta[0], "content") : null;
}

export function readPageReferrer(html) {
  const meta = /<meta\b[^>]*name=["']referrer["'][^>]*>/i.exec(html);
  return meta ? attribute(meta[0], "content") : null;
}
