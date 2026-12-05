/* Static guards for the news-card stage: no source shown anywhere, one small
   archive line under every rendered image, and no image that requires
   attribution is ever rendered. */
import fs from "node:fs";
let fail = 0;
const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };

const js = fs.readFileSync("news.js", "utf8");
const css = fs.readFileSync("news.css", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");

t("fail-closed gate: only known-safe credit renders", /SAFE_CREDIT/.test(js) && /attributionFree/.test(js));
t("safe markers are editorial graphics and PD/CC0", /\^KORASTINE/.test(js) && /public\[\\s-\]\?domain/.test(js) && /CC0/.test(js));
t("card thumb is gated", /it\.image\.thumb && attributionFree/.test(js));
t("article hero is gated", /it\.image\.hero && attributionFree/.test(js));
t("one small archive line under the image", (js.match(/صورة أرشيفية/g) || []).length >= 2);
t("credit span is no longer rendered", !/nw-a-credit", " · "/.test(js));
t("error fallback removes the archive line with the image", /querySelector\("\.nw-arch"\)/.test(js));
t("source-link fallback summary is reworded", /التفاصيل الكاملة متاحة عبر رابط الخبر/.test(js));
t("archive line styled small and muted", /\.nw-arch\{[^}]*font-size:9px/.test(css));
t("news.js and news.css versions bumped together", /news\.js\?v=7/.test(idx) && /news\.js\?v=7/.test(sw) && /news\.css\?v=4/.test(idx) && /news\.css\?v=4/.test(sw));

if (fail) { console.error("news card: " + fail + " failed"); process.exit(1); }
console.log("news card: all passed");
