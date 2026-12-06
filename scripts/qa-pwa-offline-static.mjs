/* Static guards for the PWA/offline stage: manifest identity untouched, install UI opt-in only, excluded pages never cached, offline wording honest. */
import fs from "node:fs";
import { execSync } from "node:child_process";
const manifest = fs.readFileSync("manifest.webmanifest", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const ksoff = fs.readFileSync("ks-offline.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const hl = fs.readFileSync("highlights.js", "utf8");
const tl = fs.readFileSync("tab-loader.js", "utf8");
let fail = 0;
const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };

// 1. Manifest: start_url and scope identical to HEAD, shortcuts valid.
const cur = JSON.parse(manifest);
const base = JSON.parse(execSync("git show HEAD:manifest.webmanifest", { encoding: "utf8" }));
t("start_url unchanged vs HEAD", cur.start_url === base.start_url);
t("scope unchanged vs HEAD", cur.scope === base.scope);
t("name/icons unchanged vs HEAD", cur.name === base.name && JSON.stringify(cur.icons) === JSON.stringify(base.icons));
t("shortcuts exist with name, url and icons", Array.isArray(cur.shortcuts) && cur.shortcuts.length >= 1 && cur.shortcuts.every(s => s.name && s.url && Array.isArray(s.icons) && s.icons.length));

// 2. Install UI: hidden by default, appears only on a captured prompt or iOS hint, prompt() only from the tap handler.
t("index.html has #ksInstall hidden by default", /<section id="ksInstall"[^>]*\shidden(?:\s|>)/.test(index));
t("ks-offline captures beforeinstallprompt with preventDefault", /addEventListener\("beforeinstallprompt"/.test(ksoff) && /preventDefault\(\)/.test(ksoff));
t("prompt() called once, from the tap handler only", (ksoff.match(/\.prompt\(\)/g) || []).length === 1 && /addEventListener\("click"[\s\S]{0,300}ev\.prompt\(\)/.test(ksoff));
t("no auto prompt on load (no prompt call at top level)", !/^\s*deferred\.prompt/m.test(ksoff.replace(/btn\.addEventListener[\s\S]*$/,"")));
t("install section hides when installed/standalone", /appinstalled|display-mode:\s*standalone/.test(ksoff));

// 3. Service worker: excluded pages network-only with offline.html fallback for navigations, never cached.
t("excluded-paths rule present", /login\(\?:\\\/\|\$\)\|admin\(\?:\\\/\|\$\)\|privacy\(\?:\\\/\|\$\)\|terms\(\?:\\\/\|\$\)\|scores\\\/\|matches\\\/\|team\\\/\|sitemap\\.xml\$/.test(sw));
t("excluded navigations fall back to cached offline.html", /request\.mode === "navigate"\)\s*\{\s*event\.respondWith\(fetch\(request\)\.catch\(async \(\) => \(await \(await caches\.open\(CACHE\)\)\.match\(new URL\("\.\/offline\.html", ROOT\)\.href\)\) \|\| Response\.error\(\)\)\)/.test(sw));
t("offline.html is in the precache shell", /\.\/offline\.html/.test(sw));
const exclStart = sw.indexOf('sitemap\\.xml$)/.test');
const exclEnd = sw.indexOf("// Only content-addressed", exclStart);
t("no cache.put inside the excluded-paths branch", exclStart > 0 && exclEnd > exclStart && !/cache\.put|caches\.open\([^)]*\)\.then\(.*put/.test(sw.slice(exclStart, exclEnd).replace(/caches\.open\(CACHE\)\)\.match/g,"")));
t("CACHE name bumped for this stage", /pwa-offline-v1/.test(sw));

// 4. Offline wording: never claims more than it can deliver.
t("matches: never-opened day offline says not saved, not an empty list", app.includes("مفيش اتصال، واليوم ده مش محفوظ على الجهاز. هيظهر لما ترجع أونلاين."));
t("highlights: offline message replaces the misleading one", hl.includes("الملخصات محتاجة اتصال بالإنترنت ومش محفوظة على الجهاز. هتظهر لما ترجع أونلاين.") && /isOff\(\)/.test(hl));

// 5. Version bumps consistent across index.html, tab-loader.js and the SW shell.
const v = (file, name) => (file.match(new RegExp(name.replace(".", "\\.") + "\\?v=(\\d+)")) || [])[1];
t("app.js version identical in index.html and sw.js", v(index, "app.js") && v(index, "app.js") === v(sw, "app.js"));
t("ks-offline.js version identical in index.html and sw.js", v(index, "ks-offline.js") && v(index, "ks-offline.js") === v(sw, "ks-offline.js"));
t("highlights.js version identical in tab-loader.js and sw.js", v(tl, "highlights.js") && v(tl, "highlights.js") === v(sw, "highlights.js"));
t("manifest version identical in index.html and sw.js", v(index, "manifest.webmanifest") === v(sw, "manifest.webmanifest"));

if (fail) process.exit(1);
console.log("pwa-offline static: all passed");
