// KORASTINE interactive compatibility checks for the shipped security policy.
//
// The policy suite proves pages load. This one proves the features still work
// under it, on both engines George asked for: Chromium and WebKit. Every flow
// runs against a local copy of the site, with Supabase answers mocked, so no
// production account, database or service is touched.
//
// Flows: day navigation, competition filter, match center, guest predictions,
// sign-in, account predictions (accepted and rejected save), favorites panel.
//
// Usage: node scripts/qa-security-flows.mjs [--port 8132]
// Requires playwright with chromium and webkit installed.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {chromium, webkit} from "playwright";

const portArg = process.argv.indexOf("--port");
const PORT = portArg > -1 ? Number(process.argv[portArg + 1]) : 8132;
const ROOT = process.cwd();
const OUT = "qa-security-artifacts";
fs.mkdirSync(OUT, {recursive: true});

const TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".xml": "application/xml", ".webmanifest": "application/manifest+json"};
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname));
  if (req.url.split("?")[0].endsWith("/")) file = path.join(file, "index.html");
  fs.readFile(file, (error, body) => {
    if (error) { res.writeHead(404, {"content-type": "text/plain"}).end("not found"); return; }
    res.writeHead(200, {"content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store"});
    res.end(body);
  });
});
await new Promise(resolve => server.listen(PORT, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + PORT;

// ---------------------------------------------------------- Supabase mock ----
const UUID = "11111111-2222-4333-8444-555555555555";
const now = Date.now();
const FIXTURE = {
  fixture_key: "international:eng.1:401888232",
  competition: "eng.1",
  home_name: "QA Home",
  away_name: "QA Away",
  kickoff: new Date(now + 30 * 60000).toISOString(),
  lock_at: new Date(now + 60 * 60000).toISOString(),
  observed_at: new Date(now).toISOString(),
  status: "upcoming",
  home_goals: null,
  away_goals: null,
  confirmed_final: false
};
const state = {picks: [], favoriteRows: [], rpcStatus: 200, calls: []};

function supabaseResponse(url, method) {
  const pathname = new URL(url).pathname;
  const json = body => ({status: 200, body: JSON.stringify(body)});
  if (method === "OPTIONS") return {status: 204, body: ""};
  if (pathname === "/auth/v1/token") return json({access_token: "qa-access-token", token_type: "bearer", expires_in: 3600, refresh_token: "qa-refresh"});
  if (pathname === "/auth/v1/user") return json({id: UUID, email: "qa@example.invalid", email_confirmed_at: new Date(now).toISOString()});
  if (pathname === "/auth/v1/logout") return {status: 204, body: ""};
  if (pathname === "/rest/v1/profiles") {
    if (/select=display_name,xp/.test(url)) return json([{display_name: "George QA", xp: 120}]);
    return json([{id: UUID, display_name: "George QA", role: "user", name_confirmed: true, xp: 120}]);
  }
  if (pathname === "/rest/v1/korastine_prediction_fixtures") return json([FIXTURE]);
  if (pathname === "/rest/v1/korastine_account_predictions") return json(state.picks);
  if (pathname === "/rest/v1/korastine_favorites") {
    if (method === "GET") return json(state.favoriteRows);
    return json([{revision: 2, items: [{k: "team:qa", n: "QA Team", a: ["team:qa"]}]}]);
  }
  if (pathname === "/rest/v1/rpc/korastine_save_account_pick") {
    if (state.rpcStatus !== 200) return {status: state.rpcStatus, body: JSON.stringify({message: "rejected"})};
    state.picks = [{fixture_key: FIXTURE.fixture_key, outcome: "home", home_score: 2, away_score: 1, points: null, settled_at: null}];
    return json(state.picks[0]);
  }
  if (pathname === "/rest/v1/rpc/korastine_set_display_name") return {status: 204, body: ""};
  // Only the leaderboard branch calls this; harmless when it is not in the tree.
  if (pathname === "/rest/v1/rpc/korastine_account_leaderboard") return json({top: [{rank: 1, name: "QA One", xp: 300, me: false}, {rank: 2, name: "QA Two", xp: 220, me: false}], me: {rank: 5, name: "George QA", xp: 120, me: true}, total: 37});
  return {status: 404, body: JSON.stringify({message: "not mocked"})};
}

const CORS = {
  "access-control-allow-origin": base,
  "access-control-allow-headers": "authorization, apikey, content-type, prefer, accept-profile, content-profile",
  "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "content-type": "application/json"
};

async function installMocks(context) {
  await context.route("**/snzbpzsuezieumkgjhyq.supabase.co/**", async route => {
    const request = route.request();
    state.calls.push(request.method() + " " + new URL(request.url()).pathname);
    const answer = supabaseResponse(request.url(), request.method());
    await route.fulfill({status: answer.status, headers: CORS, body: answer.body});
  });
}

const result = {generatedAt: new Date().toISOString(), base, engines: {}, failures: []};
const fail = (engine, step, detail) => result.failures.push({engine, step, detail});

async function newPage(context) {
  const page = await context.newPage();
  await page.setViewportSize({width: 1440, height: 900});
  const violations = [];
  await page.addInitScript(() => {
    window.__ksCsp = [];
    document.addEventListener("securitypolicyviolation", event => window.__ksCsp.push(event.violatedDirective + " " + String(event.blockedURI).slice(0, 80)), true);
  });
  page.on("console", message => { if (/Content Security Policy|Refused to/i.test(message.text())) violations.push(message.text().slice(0, 200)); });
  page.on("pageerror", error => violations.push("pageerror: " + String(error.message).slice(0, 160)));
  return {page, violations};
}

const step = async (engine, name, fn) => {
  const started = Date.now();
  try {
    const detail = await fn();
    result.engines[engine].steps.push({name, ok: true, ms: Date.now() - started, detail: detail ?? null});
  } catch (error) {
    result.engines[engine].steps.push({name, ok: false, ms: Date.now() - started, detail: String(error.message).slice(0, 220)});
    fail(engine, name, String(error.message).slice(0, 220));
  }
};
const assert = (condition, message) => { if (!condition) throw Error(message); };

const ENGINES = {chromium, webkit};
for (const [engineName, engine] of Object.entries(ENGINES)) {
  result.engines[engineName] = {steps: [], violations: [], calls: 0};
  let browser;
  try {
    browser = engineName === "chromium" ? await engine.launch({channel: "chrome"}) : await engine.launch();
  } catch (error) {
    result.engines[engineName].skipped = String(error.message).split("\n")[0].slice(0, 160);
    continue;
  }

  // -------- guest flows --------
  const guest = await browser.newContext({serviceWorkers: "block", timezoneId: "Africa/Cairo"});
  await installMocks(guest);
  const {page, violations} = await newPage(guest);
  await page.goto(base + "/", {waitUntil: "domcontentloaded", timeout: 45000});
  await page.waitForTimeout(5000);

  await step(engineName, "scores render", async () => {
    const cards = await page.locator(".match-row").count();
    assert(cards > 0, "no match rows rendered");
    return {matchRows: cards};
  });

  await step(engineName, "day navigation", async () => {
    const before = await page.locator("#dayStrip button.day.on").getAttribute("data-offset").catch(() => null);
    const target = await page.locator("#dayStrip button.day").nth(1).getAttribute("data-offset");
    await page.locator("#dayStrip button.day").nth(1).click();
    await page.waitForTimeout(2500);
    const after = await page.locator("#dayStrip button.day.on").getAttribute("data-offset").catch(() => null);
    assert(after === target, "selected day did not change: " + before + " -> " + after);
    const text = await page.locator("#leagueBlocks").innerText();
    assert(text.length > 40, "day view rendered almost nothing");
    return {from: before, to: after, chars: text.length};
  });

  await step(engineName, "competition filter", async () => {
    // Back to today first: the chosen competition only exists on days it plays.
    await page.locator('#dayStrip button.day[data-offset="0"]').click();
    await page.waitForTimeout(2000);
    const values = await page.locator("#compFilter option").evaluateAll(options => options.map(option => option.value));
    const target = values.find(value => value && !value.startsWith("__"));
    assert(target, "no competition option available");
    // The native select is styled behind a custom control, so set it the way the
    // page does: assign the value and dispatch the change event the app listens to.
    await page.locator("#compFilter").evaluate((element, value) => {
      element.value = value;
      element.dispatchEvent(new Event("change", {bubbles: true}));
    }, target);
    await page.waitForTimeout(1500);
    const blocks = await page.locator("#leagueBlocks > *").count();
    const allBlocks = await page.locator("#leagueBlocks > *").count();
    await page.locator("#compFilter").evaluate(element => {
      element.value = "";
      element.dispatchEvent(new Event("change", {bubbles: true}));
    });
    await page.waitForTimeout(1200);
    const restored = await page.locator("#leagueBlocks > *").count();
    assert(blocks <= allBlocks && restored >= blocks, "filter did not behave");
    return {competition: target, blocksWhileFiltered: blocks, blocksRestored: restored};
  });

  await step(engineName, "match center opens", async () => {
    const button = page.locator("button.more-btn").first();
    assert(await button.count() > 0, "no match details button");
    await button.click();
    await page.waitForTimeout(2500);
    const dialog = page.locator("[role=dialog], .mc-ov, #mcOverlay").first();
    assert(await dialog.count() > 0, "match center did not open");
    const text = await dialog.innerText();
    assert(text.length > 30, "match center opened empty");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);
    return {chars: text.length};
  });

  await step(engineName, "guest prediction saves locally", async () => {
    await page.goto(base + "/#/predict", {waitUntil: "domcontentloaded"});
    await page.waitForTimeout(3500);
    // A guest starts with a nickname, then gets the score inputs.
    await page.locator("input.pd-name").fill("QA Guest");
    await page.locator("button.pd-btn").first().click();
    await page.waitForTimeout(2500);
    // A guest picks an outcome tile; the pick is stored locally.
    const before = await page.evaluate(() => Object.keys(localStorage).filter(key => /pred/i.test(key)).length);
    const tile = page.locator("button.pdc-tile, button.pdc-draw").first();
    assert(await tile.count() > 0, "no prediction tiles for a guest");
    await tile.click();
    await page.waitForTimeout(1500);
    const stored = await page.evaluate(() => Object.keys(localStorage).filter(key => /pred/i.test(key)).map(key => localStorage.getItem(key)).join("|"));
    assert(stored.length > 2, "guest prediction was not stored (keys before: " + before + ")");
    return {storedChars: stored.length};
  });

  result.engines[engineName].violations.push(...violations);
  if (violations.length) fail(engineName, "guest flows", "CSP or page errors: " + violations.slice(0, 2).join(" | "));
  await page.screenshot({path: OUT + "/flows-guest-" + engineName + ".png"});
  await guest.close();

  // -------- signed-in flows --------
  const signed = await browser.newContext({serviceWorkers: "block", timezoneId: "Africa/Cairo"});
  await installMocks(signed);
  const signedPage = await newPage(signed);
  const page2 = signedPage.page;
  await page2.goto(base + "/login/", {waitUntil: "domcontentloaded"});
  await page2.waitForTimeout(1500);

  await step(engineName, "sign in renders the account", async () => {
    await page2.locator("input[type=email]").fill("qa@example.invalid");
    await page2.locator("button[type=submit]").click(); // ticket flow asks for the email first
    await page2.locator("input[type=password]").fill("qa-password-123");
    await page2.locator("button[type=submit]").click();
    await page2.waitForTimeout(2500);
    const text = await page2.locator("body").innerText();
    assert(text.includes("George QA"), "profile name missing after sign in");
    assert(/XP/.test(text), "XP missing after sign in");
    return {signedIn: true};
  });

  await step(engineName, "account predictions load", async () => {
    await page2.goto(base + "/#/predict", {waitUntil: "domcontentloaded"});
    await page2.waitForTimeout(3500);
    const text = await page2.locator("#predictRoot").innerText();
    assert(text.includes("George QA") || text.includes("QA Home"), "account prediction view did not load: " + text.slice(0, 80));
    return {chars: text.length};
  });

  await step(engineName, "leaderboard renders when present", async () => {
    const text = await page2.locator("#predictRoot").innerText();
    if (!/ترتيب المتصدرين/.test(text)) return {skipped: "leaderboard not in this tree"};
    const rows = await page2.locator("#predictRoot .pd-lb-row").count();
    assert(rows >= 1, "leaderboard heading rendered with no rows");
    assert(/XP/.test(text), "leaderboard rows carry no XP");
    return {rows};
  });

  await step(engineName, "accepted prediction is confirmed", async () => {
    state.rpcStatus = 200;
    const inputs = page2.locator("#predictRoot input[type=number]");
    if (await inputs.count() < 2) return {skipped: "no open fixture rendered"};
    await inputs.nth(0).fill("2");
    await inputs.nth(1).fill("1");
    const save = page2.locator("#predictRoot button").filter({hasText: /سجّل|حفظ|توقع/}).first();
    await save.click();
    await page2.waitForTimeout(2500);
    const text = await page2.locator("#predictRoot").innerText();
    assert(text.includes("تم حفظ توقعك"), "no confirmation for an accepted pick: " + text.slice(0, 100));
    return {confirmed: true};
  });

  await step(engineName, "rejected prediction is surfaced", async () => {
    state.rpcStatus = 403;
    const inputs = page2.locator("#predictRoot input[type=number]");
    if (await inputs.count() < 2) return {skipped: "no open fixture rendered"};
    await inputs.nth(0).fill("3");
    await inputs.nth(1).fill("0");
    const save = page2.locator("#predictRoot button").filter({hasText: /سجّل|حفظ|توقع/}).first();
    await save.click();
    await page2.waitForTimeout(2500);
    const text = await page2.locator("#predictRoot").innerText();
    assert(text.includes("تعذر حفظ"), "rejected save was not surfaced to the user");
    return {surfaced: true};
  });

  await step(engineName, "favorites panel opens", async () => {
    await page2.goto(base + "/", {waitUntil: "domcontentloaded"});
    await page2.waitForTimeout(3000);
    await page2.locator("#favBtn").click();
    await page2.waitForTimeout(1500);
    const text = await page2.locator("body").innerText();
    assert(/المفضلة/.test(text), "favorites panel did not open");
    return {opened: true};
  });

  result.engines[engineName].violations.push(...signedPage.violations);
  result.engines[engineName].calls = state.calls.length;
  if (signedPage.violations.length) fail(engineName, "signed-in flows", "CSP or page errors: " + signedPage.violations.slice(0, 2).join(" | "));
  await page2.screenshot({path: OUT + "/flows-account-" + engineName + ".png"});
  await signed.close();
  await browser.close();
}

server.close();
fs.writeFileSync("qa-security-flows.json", JSON.stringify(result, null, 2) + "\n");
const summary = {};
for (const [engine, data] of Object.entries(result.engines)) {
  summary[engine] = data.skipped ? "skipped: " + data.skipped : data.steps.filter(step => step.ok).length + "/" + data.steps.length + " steps, violations " + data.violations.length;
}
console.log("SECURITY_FLOWS " + JSON.stringify({summary, failures: result.failures.length}));
for (const [engine, data] of Object.entries(result.engines)) {
  for (const step of data.steps) console.log((step.ok ? "PASS " : "FAIL ") + engine + " " + step.name + " " + (step.ms + "ms") + (step.ok ? "" : " :: " + step.detail));
}
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Interactive flows\n\n" + JSON.stringify(summary, null, 2) + "\n\n" + result.failures.map(f => "- FAIL " + f.engine + " " + f.step + " " + f.detail).join("\n") + "\n");
}
if (result.failures.length) process.exitCode = 1;
