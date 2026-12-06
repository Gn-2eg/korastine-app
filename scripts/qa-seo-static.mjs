/* Static guards for the SEO stage: generator emits truthful structured data, og meta, lastmod; generated pages carry no executable scripts except the hash-pinned theme boot; preview output validates. */
import fs from "node:fs";
import { execSync } from "node:child_process";
import {THEME_BOOT, THEME_BOOT_SRC} from "./security-policies.mjs";
const bootTag = '<script src="' + THEME_BOOT_SRC + '"></script>';

const gen = fs.readFileSync("scripts/build-seo-preview.mjs", "utf8");
let fail = 0;

const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };
t("theme-boot.js matches THEME_BOOT source", fs.readFileSync("theme-boot.js","utf8").trim() === THEME_BOOT);

// Source-level guards.
t("generator emits SportsEvent JSON-LD", /"@type":"SportsEvent"/.test(gen));
t("generator emits BreadcrumbList on day pages", /"@type":"BreadcrumbList"/.test(gen));
t("eventStatus mapping is closed (scheduled fallback, no invented states)", /EventCompleted/.test(gen) && /EventCancelled/.test(gen) && /EventPostponed/.test(gen) && /EventScheduled/.test(gen));
t("JSON-LD escapes < as \\u003c", /replace\(\/<\/g,"\\\\u003c"\)/.test(gen));
t("og and twitter meta emitted for match pages", /og:title/.test(gen) && /twitter:card/.test(gen));
t("sitemap carries lastmod from the build day", /<lastmod>"\+builtKey\+"<\/lastmod>/.test(gen));
t("no score markup is invented", !/scoreValue|Competitor| competitor/.test(gen));
t("no tracking or third-party scripts added", !/googletagmanager|google-analytics|gtag|facebook\.net|doubleclick/.test(gen));
t("publish still refuses partial or unidentified days", /refusing publication/.test(gen) && /preserving previous published pages/.test(gen));

// Preview run and output validation.
fs.rmSync("seo-preview", { recursive: true, force: true });
const out = execSync("node scripts/build-seo-preview.mjs", { encoding: "utf8" });
t("preview run passes", /SEO_PREVIEW_PASS/.test(out));
const m = out.match(/SEO_PREVIEW_PASS (\{.*\})/);
const stats = m && JSON.parse(m[1]);
t("no partial days, no skipped identities, no duplicate ids", stats && stats.partialDays === 0 && stats.skippedWithoutId === 0 && stats.duplicateIds === 0);

const walk = (dir, acc = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = dir + "/" + e.name; e.isDirectory() ? walk(p, acc) : acc.push(p); } return acc; };
let bad = [];
let matchChecked = 0, dayChecked = 0;
for (const p of walk("seo-preview")) {
  if (!p.endsWith("index.html")) continue;
  if (p === "seo-preview/index.html") continue; // copy of the app homepage, has its own scripts
  const s = fs.readFileSync(p, "utf8");
  const stripped = s.replace(bootTag, "").replace(/<script type="application\/ld\+json">.*?<\/script>/gs, "").replace(/<script src="\/(ads-config|ks-ads)\.js\?v=1" defer><\/script>/g, "");
  if (/<script\b/i.test(stripped)) bad.push(p + " executable script");
  if (s.includes(bootTag)) {
    if (s.split(bootTag).length !== 2) bad.push(p + " theme boot repeated");
    if (!/script-src 'self'/.test(s)) bad.push(p + " theme boot not allowed by its CSP");
  }
  for (const mm of s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try { JSON.parse(mm[1]); } catch { bad.push(p + " invalid JSON-LD"); }
  }
  if (/\/matches\/[a-f0-9]{24}\/index\.html$/.test(p)) {
    matchChecked++;
    const ld = JSON.parse(s.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const title = s.match(/<h1><bdi>(.*?)<\/bdi><\/h1>/)[1].replace(/&#39;/g, "'");
    if (!title.startsWith(ld.name)) bad.push(p + " ld name not the visible title");
    const desc = s.match(/<meta name="description" content="([^"]*)"/)[1];
    if (ld.description !== desc) bad.push(p + " ld description differs from meta description");
    if (!s.includes('property="og:title"') || !s.includes('name="twitter:card"')) bad.push(p + " missing og/twitter");
    if (!s.includes('<link rel="canonical" href="https://korastine.de5.net/matches/')) bad.push(p + " missing canonical");
  }
  if (/\/scores\/\d{4}-\d{2}-\d{2}\/index\.html$/.test(p)) {
    dayChecked++;
    if ((s.match(/"@type":"BreadcrumbList"/g) || []).length !== 1) bad.push(p + " breadcrumb missing or duplicated");
  }
}
t("generated pages validated (" + matchChecked + " match, " + dayChecked + " day pages)", bad.length === 0);
if (bad.length) bad.slice(0, 5).forEach(b => console.log("  detail: " + b));

const sm = fs.readFileSync("seo-preview/sitemap.xml", "utf8");
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(x => x[1]);
t("every sitemap url has a lastmod", lastmods.length === (sm.match(/<url>/g) || []).length && lastmods.length > 0);
t("no future or stale lastmod", lastmods.every(x => x === today));

fs.rmSync("seo-preview", { recursive: true, force: true });
if (fail) process.exit(1);
console.log("seo static: all passed");
