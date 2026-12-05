/* Static guards for the news-cover resolver: every current feed story has a
   manifest cover, tier-1 licenses are provably attribution-free, referenced
   files exist, and the front end wires the manifest with the caption rule. */
import fs from "node:fs";
import path from "node:path";
let fail = 0;
const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };

const m = JSON.parse(fs.readFileSync("assets/news-covers/manifest.json", "utf8"));
t("manifest schema", m.schema === "korastine.news-covers.v1" && m.items && typeof m.items === "object");

const feedIds = new Set();
for (let n = 1; n <= 7; n++) {
  const p = `news/feed/page-${n}.json`;
  if (!fs.existsSync(p)) break;
  const d = JSON.parse(fs.readFileSync(p, "utf8"));
  for (const it of d.items || []) feedIds.add(it.id);
  if (n >= (d.total_pages || 1)) break;
}
const missing = [...feedIds].filter(id => !m.items[id]);
t("every feed story has a cover (" + feedIds.size + " stories)", missing.length === 0);
if (missing.length) console.log("  missing: " + missing.join(", "));

let t1 = 0, t2 = 0, badFile = [], badLic = [], stale = [];
for (const [id, e] of Object.entries(m.items)) {
  if (e.tier === 1) { t1++; if (!/^(public domain|cc0)$/i.test(e.license || "")) badLic.push(id + " " + e.license); }
  else if (e.tier === 2) t2++;
  else badLic.push(id + " tier=" + e.tier);
  for (const k of ["thumb", "hero"]) if (!e[k] || !fs.existsSync(e[k])) badFile.push(id + "/" + k);
  if (!feedIds.has(id)) stale.push(id);
}
t("tier-1 covers are public domain or CC0 only (" + t1 + " photos)", badLic.length === 0);
if (badLic.length) console.log("  bad: " + badLic.join(", "));
t("every referenced file exists (" + t2 + " graphics)", badFile.length === 0);
if (badFile.length) console.log("  " + badFile.join(", "));
t("no stale covers for stories that left the feed", stale.length === 0);
if (stale.length) console.log("  stale: " + stale.join(", "));

const js = fs.readFileSync("news.js", "utf8");
t("front end fetches the manifest once", /assets\/news-covers\/manifest\.json/.test(js) && /coversPromise/.test(js));
t("covers applied on list and article", (js.match(/applyCover\(cv/g) || []).length >= 2);
t("archive line only on real photos", /isArchivePhoto/.test(js) && /if \(isArchivePhoto\(it\)\) box\.appendChild/.test(js) && /if \(isArchivePhoto\(it\)\) fig\.appendChild/.test(js));
t("fail-closed gate kept", /SAFE_CREDIT/.test(js) && /attributionFree/.test(js));
const idx = fs.readFileSync("index.html", "utf8"), sw = fs.readFileSync("sw.js", "utf8");
t("news.js version bumped to v7 in shell and worker", /news\.js\?v=7/.test(idx) && /news\.js\?v=7/.test(sw));

const py = fs.readFileSync("scripts/build-news-covers.py", "utf8");
t("resolver accepts only PD/CC0", /SAFE_LICENSES = \{"public domain", "cc0"\}/.test(py));
t("resolver filters non-photos and non-football files", /non_photo/.test(py) && /football\.search/.test(py));
t("resolver never edits news data files", !/news[\\/](feed|articles|images).*open\([^)]*\"w/.test(py));

if (fail) { console.error("news covers: " + fail + " failed"); process.exit(1); }
console.log("news covers: all passed");
