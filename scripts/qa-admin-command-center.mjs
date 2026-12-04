#!/usr/bin/env node
/* QA for KORASTINE COMMAND CENTER.
 *
 * Two halves:
 *   1. Structure - imports the same modules the browser loads and checks that
 *      registry, sections, contracts and translations agree, that nothing can
 *      fabricate data, and that every admin action is gated.
 *   2. Browser   - serves the admin directory over a local HTTP server, opens
 *      every route in headless Chrome and checks the rendered DOM. Skipped with
 *      --no-browser or when Chrome is not installed (CI runs structure only).
 *
 * Usage:
 *   node scripts/qa-admin-command-center.mjs [--no-browser] [--screenshots DIR]
 *
 * Exit code 0 means every check passed.
 */

import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { spawn } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ADMIN = join(ROOT, "admin");

const argv = process.argv.slice(2);
const NO_BROWSER = argv.includes("--no-browser");
const SHOT_DIR = (() => {
  const i = argv.indexOf("--screenshots");
  return i > -1 && argv[i + 1] ? argv[i + 1] : null;
})();

/* ------------------------------------------------------------- test harness */
let passed = 0;
const failures = [];
const groups = [];

function group(name) {
  groups.push({ name, checks: 0, failed: 0 });
  return groups[groups.length - 1];
}
function ok(g, name, condition, detail) {
  g.checks++;
  if (condition) { passed++; return true; }
  g.failed++;
  failures.push({ group: g.name, name, detail: detail == null ? "" : String(detail) });
  return false;
}
function eq(g, name, actual, expected) {
  return ok(g, name, actual === expected, "expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
}

/* ------------------------------------------------------------------- imports */
const { REGISTRY, GROUPS, DEFAULT_SECTION, sectionMeta } = await import("../admin/js/registry.js");
const { DICT, isBilingual } = await import("../admin/js/i18n.js");
const { CONTRACTS, contract } = await import("../admin/js/api.js");
const { nodeTypes } = await import("../admin/js/render.js");

const modules = new Map();
for (const meta of REGISTRY) {
  if (!modules.has(meta.module)) modules.set(meta.module, await import("../admin/js/" + meta.module.replace("./", "")));
}
const SECTIONS = [];
for (const mod of modules.values()) for (const s of mod.sections || []) SECTIONS.push(s);

const TEXT_FIELDS = ["title", "desc", "label", "text", "empty", "hint", "placeholder", "unit", "slotLabel", "state", "purpose"];

/* Walks a blueprint and yields every { key, value, path } text field. */
function walk(node, path, out) {
  if (Array.isArray(node)) {
    node.forEach((child, i) => walk(child, path + "[" + i + "]", out));
    return out;
  }
  if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      const here = path + "." + key;
      if (TEXT_FIELDS.includes(key)) out.push({ key, value, path: here });
      if (value && typeof value === "object") walk(value, here, out);
    }
  }
  return out;
}

/* ============================================================ 1. structure */
const gReg = group("registry and sections agree");
{
  eq(gReg, "24 sections registered", REGISTRY.length, 24);
  const ids = REGISTRY.map(s => s.id);
  eq(gReg, "section ids are unique", new Set(ids).size, ids.length);
  eq(gReg, "blueprints are unique", new Set(SECTIONS.map(s => s.id)).size, SECTIONS.length);
  ok(gReg, "every registered section has a blueprint", ids.every(id => SECTIONS.some(s => s.id === id)),
    ids.filter(id => !SECTIONS.some(s => s.id === id)).join(", "));
  ok(gReg, "no blueprint is unregistered", SECTIONS.every(s => ids.includes(s.id)),
    SECTIONS.filter(s => !ids.includes(s.id)).map(s => s.id).join(", "));
  ok(gReg, "default section exists", !!sectionMeta(DEFAULT_SECTION));
  ok(gReg, "every group has at least one section",
    GROUPS.every(gr => REGISTRY.some(s => s.group === gr.id)));
  ok(gReg, "every group label is translated",
    GROUPS.every(gr => DICT[gr.label] && DICT[gr.label].ar && DICT[gr.label].en));
  ok(gReg, "every section icon is defined", REGISTRY.every(s => typeof s.icon === "string" && s.icon.length));
}

const gLabels = group("bilingual labels");
{
  let missing = [];
  const arabic = /[\u0600-\u06FF]/;
  const latinWord = /[A-Za-z]{4,}/;
  const TECHNICAL = /^(Guardian 360|Guardian AI|\/ 100|XP|admin-ui v1|preview|GET|POST|PATCH)$/;
  let englishInArabicSlot = [];
  let suspiciousCopy = [];
  for (const section of SECTIONS) {
    const fields = walk(section, section.id, []);
    for (const field of fields) {
      const v = field.value;
      if (isBilingual(v)) {
        if (!v.ar.trim() || !v.en.trim()) missing.push(field.path);
        else if (v.ar !== v.en && !arabic.test(v.ar) && latinWord.test(v.ar)) englishInArabicSlot.push(field.path + " (" + v.ar + ")");
        else if (v.ar === v.en && !TECHNICAL.test(v.ar) && latinWord.test(v.ar) && v.ar.length > 14) suspiciousCopy.push(field.path + " (" + v.ar + ")");
      } else if (typeof v === "string") {
        if (!DICT[v]) missing.push(field.path + " (" + v + ")");
      } else if (v != null) {
        missing.push(field.path + " (not a label)");
      }
    }
  }
  ok(gLabels, "every label has Arabic and English", missing.length === 0, missing.slice(0, 8).join(" | "));
  ok(gLabels, "the Arabic slot is written in Arabic", englishInArabicSlot.length === 0, englishInArabicSlot.slice(0, 8).join(" | "));
  ok(gLabels, "no long English sentence left in both slots", suspiciousCopy.length === 0, suspiciousCopy.slice(0, 8).join(" | "));
  const dictMissing = Object.entries(DICT).filter(([, v]) => !v.ar || !v.en).map(([k]) => k);
  ok(gLabels, "dictionary entries are complete", dictMissing.length === 0, dictMissing.join(", "));
}

const gNodes = group("layout vocabulary");
{
  const known = new Set(nodeTypes());
  const unknown = [];
  const badShape = [];
  for (const section of SECTIONS) {
    if (!Array.isArray(section.layout) || !section.layout.length) badShape.push(section.id + " has no layout");
    const visit = (node) => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== "object") return;
      if (node.type && !known.has(node.type)) unknown.push(section.id + ":" + node.type);
      if (node.type === "grid" && !Array.isArray(node.items)) badShape.push(section.id + " grid without items");
      if (node.type === "table" && !Array.isArray(node.columns)) badShape.push(section.id + " table without columns");
      for (const value of Object.values(node)) if (value && typeof value === "object") visit(value);
    };
    visit(section.layout);
  }
  ok(gNodes, "no unknown node type", unknown.length === 0, unknown.join(", "));
  ok(gNodes, "every section has a layout", badShape.length === 0, badShape.join(" | "));
}

const gContracts = group("integration points");
{
  const ids = CONTRACTS.map(c => c.id);
  eq(gContracts, "contract ids are unique", new Set(ids).size, ids.length);
  ok(gContracts, "every contract path is relative", CONTRACTS.every(c => c.path.startsWith("/")),
    CONTRACTS.filter(c => !c.path.startsWith("/")).map(c => c.id).join(", "));
  ok(gContracts, "no contract points at an absolute URL", CONTRACTS.every(c => !/^[a-z]+:\/\//i.test(c.path)));
  ok(gContracts, "every contract is GET or a write verb", CONTRACTS.every(c => /^(GET|POST|PATCH|PUT|DELETE)$/.test(c.method)));
  ok(gContracts, "every contract is owned", CONTRACTS.every(c => c.owner === "admin" || c.owner === "guardian"));
  ok(gContracts, "every contract carries a bilingual purpose",
    CONTRACTS.every(c => isBilingual(c.purpose) && c.purpose.ar && c.purpose.en));

  const unknownRefs = [];
  const emptySections = [];
  for (const section of SECTIONS) {
    if (!section.contracts || !section.contracts.length) emptySections.push(section.id);
    for (const id of section.contracts || []) if (!contract(id)) unknownRefs.push(section.id + " -> " + id);
  }
  ok(gContracts, "every section lists at least one contract", emptySections.length === 0, emptySections.join(", "));
  ok(gContracts, "no section references an unknown contract", unknownRefs.length === 0, unknownRefs.join(", "));

  const unused = CONTRACTS.filter(c => !SECTIONS.some(s => (s.contracts || []).includes(c.id))).map(c => c.id);
  ok(gContracts, "no contract is orphaned", unused.length === 0, unused.join(", "));
}

const gGate = group("admin actions are gated");
{
  const badCapabilities = [];
  const walkActions = (section, node, path) => {
    if (Array.isArray(node)) return node.forEach((n, i) => walkActions(section, n, path + "[" + i + "]"));
    if (!node || typeof node !== "object") return;
    if (node.capability != null) {
      const c = contract(node.capability);
      const declared = (section.contracts || []).includes(node.capability);
      if (!c || !c.mutating || !declared) {
        badCapabilities.push(section.id + path + " -> " + node.capability);
      }
    }
    if (node.read === true) {
      const c = contract(node.contract);
      if (!c || c.mutating || !(section.contracts || []).includes(node.contract)) {
        badCapabilities.push(section.id + path + " read -> " + node.contract);
      }
    }
    for (const [k, v] of Object.entries(node)) if (v && typeof v === "object") walkActions(section, v, path + "." + k);
  };
  for (const section of SECTIONS) walkActions(section, section, section.id);
  ok(gGate, "every write button names a declared mutating contract", badCapabilities.length === 0, badCapabilities.join(" | "));
  const reads = [];
  const collectReads = (node) => {
    if (Array.isArray(node)) return node.forEach(collectReads);
    if (!node || typeof node !== "object") return;
    if (node.read === true) reads.push(node.contract);
    for (const v of Object.values(node)) if (v && typeof v === "object") collectReads(v);
  };
  SECTIONS.forEach(s => collectReads(s));
  ok(gGate, "read buttons exist and need no capability", reads.length >= 3, reads.join(", "));

  const api = readFileSync(join(ADMIN, "js", "api.js"), "utf8");
  ok(gGate, "api.js refuses a mutation without a granted capability",
    /if \(c\.mutating && !canMutate\(contractId\)\) throw new AdminLocked/.test(api));
  ok(gGate, "api.js refuses every request when no API is configured",
    /if \(!state\.apiBase\) throw new NotConnected/.test(api));
  ok(gGate, "capabilities only come from the server session",
    /state\.capabilities = Object\.assign\(\{\}, \(data && data\.capabilities\) \|\| \{\}\)/.test(api));

  const config = readFileSync(join(ADMIN, "js", "config.js"), "utf8");
  ok(gGate, "shipped config grants no capability", /capabilities:\s*\{\s*\}/.test(config));
  ok(gGate, "shipped config has fixed HTTPS API base and only publishable key", /apiBase:\s*"https:\/\/snzbpzsuezieumkgjhyq\.supabase\.co"/.test(config) && /publishableKey:\s*"sb_publishable_/.test(config));

  const app = readFileSync(join(ADMIN, "js", "app.js"), "utf8");
  ok(gGate, "locked buttons report instead of acting",
    /addEventListener\("admin:locked"/.test(app));
  ok(gGate, "every locked button is marked disabled for assistive tech",
    /"aria-disabled":\s*"true"/.test(readFileSync(join(ADMIN, "js", "ui.js"), "utf8")));
}

const gHonest = group("no fabricated data");
{
  const kpiWithValue = [];
  const tableWithRows = [];
  const numericValues = [];
  const allowedStatic = new Set(["KORASTINE · كورهسطين", "م / جورج نبيل", "korastine.de5.net", "green · navy · gold", "ar · RTL", "admin-ui v1", "preview", "feature/admin-command-center", "—"]);

  const visit = (section, node) => {
    if (Array.isArray(node)) return node.forEach(n => visit(section, n));
    if (!node || typeof node !== "object") return;
    if (node.type === "kpis" && Array.isArray(node.items)) {
      node.items.forEach((item, i) => { if (item.value != null) kpiWithValue.push(section.id + " kpi " + i); });
    }
    if (node.type === "table" && Array.isArray(node.rows) && node.rows.length) tableWithRows.push(section.id);
    if (Array.isArray(node.items)) {
      node.items.forEach((item, i) => {
        if (item && item.value != null && !allowedStatic.has(String(item.value))) {
          numericValues.push(section.id + " item " + i + " = " + item.value);
        }
      });
    }
    for (const v of Object.values(node)) if (v && typeof v === "object") visit(section, v);
  };
  for (const section of SECTIONS) visit(section, section.layout);

  ok(gHonest, "no KPI carries a number", kpiWithValue.length === 0, kpiWithValue.join(", "));
  ok(gHonest, "no table ships sample rows", tableWithRows.length === 0, tableWithRows.join(", "));
  ok(gHonest, "no invented metric value", numericValues.length === 0, numericValues.join(", "));

  const jsFiles = ["app.js", "live-data.js", "api.js", "ui.js", "render.js", "registry.js", "i18n.js", "config.js",
    "sections/overview.js", "sections/guardian.js", "sections/editorial.js", "sections/people.js",
    "sections/growth.js", "sections/data.js", "sections/ops.js"];
  const fetchOutsideApi = jsFiles
    .filter(f => f !== "api.js")
    .filter(f => /\bfetch\s*\(/.test(readFileSync(join(ADMIN, "js", f), "utf8")));
  ok(gHonest, "only api.js can reach the network", fetchOutsideApi.length === 0, fetchOutsideApi.join(", "));

  const stripComments = src => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const SVG_NS = "http://www.w3.org/2000/svg";
  const absoluteUrls = jsFiles.filter(f => {
    const code = stripComments(readFileSync(join(ADMIN, "js", f), "utf8")).split(SVG_NS).join("").split("https://snzbpzsuezieumkgjhyq.supabase.co").join("");
    return /["'`]https?:\/\//.test(code);
  });
  ok(gHonest, "no hard-coded external endpoint", absoluteUrls.length === 0, absoluteUrls.join(", "));
}

const gShell = group("shell, CSP and isolation");
{
  const html = readFileSync(join(ADMIN, "index.html"), "utf8");
  ok(gShell, "CSP meta is present", /http-equiv="Content-Security-Policy"/.test(html));
  ok(gShell, "scripts are same-origin only", /script-src 'self'/.test(html));
  ok(gShell, "connect-src limits to same origin and approved API", /connect-src 'self' https:\/\/snzbpzsuezieumkgjhyq\.supabase\.co;/.test(html));
  ok(gShell, "the admin area is not indexable", /noindex/.test(html));
  ok(gShell, "no inline script", !/<script(?![^>]*src=)[^>]*>[\s\S]*?<\/script>/.test(html));
  ok(gShell, "one module entrypoint", (html.match(/<script[^>]*type="module"/g) || []).length === 1);
  ok(gShell, "no remote script or iframe", !/<(script|iframe)[^>]+src="https?:/.test(html));
  ok(gShell, "language and direction are set on the root", /<html lang="ar" dir="rtl"/.test(html));

  const sw = readFileSync(join(ADMIN, "admin-sw.js"), "utf8");
  ok(gShell, "admin worker has no fetch handler", !/addEventListener\("fetch"/.test(sw));
  ok(gShell, "admin worker claims its own scope", /clients\.claim/.test(sw));

  const app = readFileSync(join(ADMIN, "js", "app.js"), "utf8");
  ok(gShell, "the admin worker is scoped to /admin/", /register\("admin-sw\.js", \{ scope: "\.\/" \}\)/.test(app));
  ok(gShell, "storage failures cannot break the shell", /catch \(_\)/.test(app));

  /* Nothing in admin/ may reference a public-site file for writing, and the
   * public site must not reference admin/. */
  const publicRefs = [];
  for (const file of ["index.html", "app.js", "app.css", "sw.js", "live.js", "mc.js", "predict.js", "highlights.js", "lockers.js", "ui-init.js"]) {
    const path = join(ROOT, file);
    if (existsSync(path) && /admin\//.test(readFileSync(path, "utf8"))) publicRefs.push(file);
  }
  ok(gShell, "the public site does not reference admin/", publicRefs.length === 0, publicRefs.join(", "));
}

const gDesign = group("design system");
{
  const css = readFileSync(join(ADMIN, "admin.css"), "utf8");
  ok(gDesign, "green token", /--green:\s*#35e07d/.test(css));
  ok(gDesign, "gold token", /--gold:\s*#f3c455/.test(css));
  ok(gDesign, "navy ramp", /--navy-900:\s*#071120/.test(css));
  ok(gDesign, "light theme block", /html\[data-theme="light"\]/.test(css));
  ok(gDesign, "mobile breakpoints", /@media \(max-width:900px\)/.test(css) && /@media \(max-width:620px\)/.test(css));
  ok(gDesign, "tablet breakpoint", /@media \(max-width:1180px\)/.test(css));
  ok(gDesign, "reduced motion respected", /prefers-reduced-motion/.test(css));
  ok(gDesign, "print styles", /@media print/.test(css));
  ok(gDesign, "logical properties used for direction", /inset-inline-start/.test(css) && /border-inline-end/.test(css));
  ok(gDesign, "only RTL/LTR-specific overrides use left/right", (css.match(/(?<![-\w])(left|right)\s*:/g) || []).length === 0,
    (css.match(/(?<![-\w])(left|right)\s*:/g) || []).join(","));
  ok(gDesign, "locked buttons are visibly distinct", /\.btn\[data-locked="true"\]/.test(css));
}

const gCoverage = group("spec coverage");
{
  const required = {
    dashboard: ["dashboard"],
    health: ["dashboard"],
    guardian360: ["guardian360"],
    users: ["users"],
    matches: ["matches"],
    competitions: ["competitions"],
    logos: ["logos"],
    sources: ["sources"],
    streaming: ["streaming"],
    predictions: ["predictions"],
    liveMonitoring: ["live"],
    performance: ["performance"],
    security: ["security"],
    notifications: ["notifications"],
    analytics: ["analytics"],
    ads: ["ads"],
    seo: ["content"],
    support: ["support"],
    content: ["content"],
    backups: ["backups"],
    audit: ["backups"],
    simulation: ["simulation"],
    autoRepair: ["autoRepair"],
    scheduling: ["scheduling"],
    flags: ["scheduling"],
    guardianAi: ["guardianAi"],
    emergency: ["emergency"],
    settings: ["settings"]
  };
  const ids = new Set(REGISTRY.map(s => s.id));
  const missing = Object.entries(required).filter(([, secs]) => !secs.some(id => ids.has(id))).map(([k]) => k);
  ok(gCoverage, "every requested area has a screen", missing.length === 0, missing.join(", "));
  ok(gCoverage, "read-only Guardian screens are marked", REGISTRY.filter(s => s.readonly).every(s => ["guardian360", "guardianAi"].includes(s.id)));
}

/* ============================================================== 2. browser */
let browserGroup = null;

async function runBrowser() {
  const chrome = findChrome();
  browserGroup = group("browser: every route renders");
  if (!chrome) {
    ok(browserGroup, "headless Chrome available", false, "not found - structural checks only");
    return;
  }
  ok(browserGroup, "headless Chrome available", true);

  const server = await serve(ADMIN);
  const base = "http://127.0.0.1:" + server.port + "/index.html";
  try {
    const routes = REGISTRY.map(s => s.id);
    for (const route of routes) {
      const dom = await dump(chrome, base + "#/" + route);
      const meta = sectionMeta(route);
      const title = labelOf(SECTIONS.find(s => s.id === route).head.title, "ar");
      ok(browserGroup, route + ": app booted", /data-admin-ready="1"/.test(dom));
      ok(browserGroup, route + ": connection reported as not connected", /data-admin-state="not_connected"/.test(dom));
      ok(browserGroup, route + ": title rendered", dom.includes(escapeHtml(title)));
      ok(browserGroup, route + ": integration points rendered", dom.includes("نقاط الربط"));
      ok(browserGroup, route + ": nothing stringified", !dom.includes("[object Object]") && !dom.includes("undefined<"));
      ok(browserGroup, route + ": no unknown node", !dom.includes("Unknown node"));
      const blueprint = SECTIONS.find(s => s.id === route);
      const hasWrites = (blueprint.head.actions || []).some(a => a.capability)
        || /"submit":\s*\{[^}]*"capability"/.test(JSON.stringify(blueprint.layout));
      ok(browserGroup, route + (hasWrites ? ": locked write controls present" : ": awaiting state present"),
        hasWrites ? /data-locked="true"/.test(dom) : /class="await"/.test(dom));
      ok(browserGroup, route + ": nav marks the current page", new RegExp('data-nav="' + route + '"[^>]*aria-current="page"|aria-current="page"[^>]*data-nav="' + route + '"').test(dom));
      const remote = (dom.match(/(?:src|href)="https?:\/\/[^"]+"/g) || [])
        .filter(url => !/fonts\.(googleapis|gstatic)\.com/.test(url));
      ok(browserGroup, route + ": no remote asset beyond the brand fonts", remote.length === 0, remote.slice(0, 3).join(", "));
    }

    const english = await dump(chrome, base + "?lang=en&theme=light#/dashboard");
    ok(browserGroup, "english renders", english.includes("Dashboard") && english.includes("Not connected"));
    ok(browserGroup, "english sets dir=ltr", /<html[^>]+dir="ltr"/.test(english));
    ok(browserGroup, "light theme applied", /data-theme="light"/.test(english));
    ok(browserGroup, "no Arabic-only labels leak into english nav", !english.includes("لوحة القيادة"));

    if (SHOT_DIR) {
      mkdirSync(SHOT_DIR, { recursive: true });
      const shots = [
        ["01-dashboard-ar-dark", base + "#/dashboard", "1440,1500"],
        ["02-dashboard-en-light", base + "?lang=en&theme=light#/dashboard", "1440,1500"],
        ["03-guardian360-ar-dark", base + "#/guardian360", "1440,1500"],
        ["04-emergency-ar-dark", base + "#/emergency", "1440,1500"],
        ["05-simulation-ar-dark", base + "#/simulation", "1440,1500"],
        ["06-mobile-ar-dark", base + "#/dashboard", "420,1400"],
        ["07-mobile-en-light", base + "?lang=en&theme=light#/sources", "420,1400"]
      ];
      for (const [name, url, size] of shots) {
        const out = join(SHOT_DIR, name + ".png");
        await screenshot(chrome, url, size, out);
        ok(browserGroup, "screenshot " + name, existsSync(out) && readFileSync(out).length > 20000);
      }
    }
  } finally {
    server.close();
  }
}

function labelOf(value, lang) {
  if (value && typeof value === "object") return value[lang] || value.ar;
  return DICT[value] ? DICT[value][lang] : value;
}

function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].filter(Boolean);
  return candidates.find(p => existsSync(p)) || null;
}

function serve(dir) {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
  return new Promise(resolve => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent((req.url || "/").split("?")[0]);
      const file = join(dir, path === "/" ? "index.html" : path);
      if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404).end("not found"); return; }
      try {
        const body = readFileSync(file);
        res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" }).end(body);
      } catch (_) {
        res.writeHead(500).end("error");
      }
    });
    server.listen(0, "127.0.0.1", () => resolve({ port: server.address().port, close: () => server.close() }));
  });
}

function run(cmd, args) {
  return new Promise(resolve => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    child.stdout.on("data", chunk => { out += chunk; });
    const timer = setTimeout(() => child.kill("SIGKILL"), 60000);
    child.on("close", () => { clearTimeout(timer); resolve(out); });
  });
}

async function dump(chrome, url) {
  return run(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
    "--virtual-time-budget=5000", "--dump-dom", url]);
}

async function screenshot(chrome, url, size, out) {
  await run(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
    "--hide-scrollbars", "--virtual-time-budget=5000", "--window-size=" + size, "--screenshot=" + out, url]);
}

if (!NO_BROWSER) await runBrowser();

/* ------------------------------------------------------------------ report */
const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
console.log("\nKORASTINE COMMAND CENTER - QA\n" + "=".repeat(52));
for (const g of groups) {
  const state = g.failed === 0 ? "PASS" : "FAIL";
  console.log(pad(g.name, 40) + pad(state, 6) + g.checks + " checks" + (g.failed ? ", " + g.failed + " failed" : ""));
}
console.log("-".repeat(52));
console.log("checks: " + (passed + failures.length) + "   passed: " + passed + "   failed: " + failures.length);
if (failures.length) {
  console.log("\nfailures:");
  for (const f of failures) console.log("  [" + f.group + "] " + f.name + (f.detail ? " :: " + f.detail : ""));
}
process.exit(failures.length ? 1 : 0);
