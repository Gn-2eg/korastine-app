/* Static guards for the ad-slot preparation stage: the switch is off, the
   module can contact no network while off, slots are hidden, and no ads.txt
   exists. The functional proof (zero ad-network requests) is the headless
   network-log test, not this script. */
import fs from "node:fs";
import { execSync } from "node:child_process";
let fail = 0;
const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };

const cfg = fs.readFileSync("ads-config.js", "utf8");
const mod = fs.readFileSync("ks-ads.js", "utf8");
const idx = fs.readFileSync("index.html", "utf8");

// The switch is off and no identity or loader URL is configured.
t("config switch is off", /enabled:\s*false/.test(cfg));
t("no publisher id configured", /publisherId:\s*""/.test(cfg));
t("no script url configured", /scriptUrl:\s*""/.test(cfg));

// Neither file contains any URL, so off cannot phone anywhere even by accident.
t("ads-config.js contains no URL", !/https?:\/\//.test(cfg));
t("ks-ads.js contains no URL", !/https?:\/\//.test(mod));

// The inert path runs before any DOM or network work.
t("inert path hides and empties slots then returns", /\.hidden = true/.test(mod) && /return;/.test(mod));
t("inert path precedes activation path", mod.indexOf("return;") < mod.indexOf("createElement(\"script\")"));

// Slots exist in the app shell, hidden, with no children.
const slots = [...idx.matchAll(/<div class="ks-ad-slot"[^>]*>/g)].map(m => m[0]);
t("app shell has exactly the scores and news slots", slots.length === 2 && idx.includes('data-ks-ad-slot="scores"') && idx.includes('data-ks-ad-slot="news"'));
t("every app-shell slot is hidden", slots.every(s => / hidden>/.test(s)));

// The two module files are loaded same-origin, deferred, and unversioned-bumped.
t("index.html loads ads-config.js and ks-ads.js deferred", /<script src="ads-config\.js\?v=1" defer><\/script>/.test(idx) && /<script src="ks-ads\.js\?v=1" defer><\/script>/.test(idx));

// No ads.txt without a real publisher id.
t("no ads.txt while there is no publisher id", !fs.existsSync("ads.txt"));

// No ad network anywhere in tracked source.
const tracked = execSync("git ls-files", { encoding: "utf8" }).split("\n").filter(f => f && !f.startsWith("scripts/qa-") && f !== "ks-ads.js" && f !== "ads-config.js");
let leaks = [];
for (const f of tracked) {
  let s; try { s = fs.readFileSync(f, "utf8"); } catch { continue; }
  if (/googlesyndication|doubleclick|adsbygoogle|googletagservices|amazon-adsystem|taboola|outbrain/i.test(s)) leaks.push(f);
}
t("no ad-network references outside the prepared module", leaks.length === 0);
if (leaks.length) console.log("  leaks: " + leaks.join(", "));

// Generated match pages: hidden slot + only the two whitelisted scripts.
fs.rmSync("seo-preview", { recursive: true, force: true });
execSync("node scripts/build-seo-preview.mjs", { encoding: "utf8" });
const walk = (dir, acc = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = dir + "/" + e.name; e.isDirectory() ? walk(p, acc) : acc.push(p); } return acc; };
let bad = [], matchChecked = 0;
for (const p of walk("seo-preview")) {
  if (!p.endsWith("index.html")) continue;
  const s = fs.readFileSync(p, "utf8");
  const isMatch = /\/matches\/[a-f0-9]{24}\/index\.html$/.test(p);
  if (isMatch) {
    matchChecked++;
    if (!s.includes('<div class="ks-ad-slot" data-ks-ad-slot="match" hidden></div>')) bad.push(p + " slot missing or not hidden");
    const stripped = s.replace(/<script type="application\/ld\+json">.*?<\/script>/gs, "").replace(/<script src="\/(ads-config|ks-ads)\.js\?v=1" defer><\/script>/g, "");
    if (/<script\b/i.test(stripped)) bad.push(p + " unexpected script");
  } else if (p !== "seo-preview/index.html") {
    if (s.includes("ks-ad-slot") || s.includes("ks-ads")) bad.push(p + " ad markup on a non-match page");
  }
}
t("every generated match page carries the hidden slot and only whitelisted scripts", bad.length === 0 && matchChecked > 300);
if (bad.length) console.log("  " + bad.slice(0, 5).join("\n  "));

fs.rmSync("seo-preview", { recursive: true, force: true });
if (fail) { console.error("ads inert: " + fail + " failed"); process.exit(1); }
console.log("ads inert: all passed");
