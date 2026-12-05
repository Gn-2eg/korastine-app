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

t("attribution gate exists (CC/agency photos never render)", /ATTR_REQUIRED/.test(js) && /needsAttribution/.test(js));
t("gate covers CC licenses and agencies", /CC\[\\s-\]\?BY/.test(js) && /Getty\|AFP\|Reuters/.test(js));
t("card thumb is gated", /it\.image\.thumb && !needsAttribution/.test(js));
t("article hero is gated", /it\.image\.hero && !needsAttribution/.test(js));
t("one small archive line under the image", (js.match(/صورة أرشيفية/g) || []).length >= 2);
t("credit span is no longer rendered", !/nw-a-credit", " · "/.test(js));
t("error fallback removes the archive line with the image", /querySelector\("\.nw-arch"\)/.test(js));
t("source-link fallback summary is reworded", /التفاصيل الكاملة متاحة عبر رابط الخبر/.test(js));
t("archive line styled small and muted", /\.nw-arch\{[^}]*font-size:9px/.test(css));
t("news.js and news.css versions bumped together", /news\.js\?v=5/.test(idx) && /news\.js\?v=5/.test(sw) && /news\.css\?v=3/.test(idx) && /news\.css\?v=3/.test(sw));

if (fail) { console.error("news card: " + fail + " failed"); process.exit(1); }
console.log("news card: all passed");
