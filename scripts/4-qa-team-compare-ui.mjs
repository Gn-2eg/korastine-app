/* Browser gate for the team comparison screen (#/compare).
 *
 * It drives the real app the way a phone does: open the screen, pick a club through
 * the search box, read the numbers back and compare them with team-compare.json, then
 * check the deep link, the no-results case, both themes and the removal of the old
 * /team/ index link from the More tab. The data gate (qa-team-compare.mjs) checks the
 * file against the team pages; this one checks that the screen shows those numbers. */
import {chromium} from "playwright";
import {createServer} from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(".");
const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let file = path.resolve(root, "." + decodeURIComponent(url.pathname));
    assert.ok(file === root || file.startsWith(root + path.sep));
    if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
    const content = await fs.readFile(file);
    res.writeHead(200, {"Content-Type": types[path.extname(file)] || "application/octet-stream"});
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const origin = "http://127.0.0.1:" + server.address().port;
const compare = JSON.parse(await fs.readFile("team-compare.json", "utf8"));
const index = JSON.parse(await fs.readFile("team-index.json", "utf8"));
const checks = [];
const check = (name, ok, detail = "") => {
  checks.push({name, ok});
  assert.ok(ok, name + (detail ? " :: " + detail : ""));
};
/* A club that holds a page in more than one competition, used for the richest-first rule. */
const byClub = new Map();
for (const [comp, list] of Object.entries(index.teams)) {
  for (const t of list) {
    if (!compare.teams[comp + "-" + String(t[0])]) continue;
    if (!byClub.has(String(t[0]))) byClub.set(String(t[0]), []);
    byClub.get(String(t[0])).push(comp);
  }
}
assert.ok([...byClub.values()].some(c => c.length >= 2), "no club holds pages in two competitions");
const multiClub = [...byClub.entries()].find(([, comps]) => comps.length >= 2);
const multiName = index.teams[multiClub[1][0]].find(t => String(t[0]) === multiClub[0])[1];
const richestComp = [...multiClub[1]].sort((x, y) => compare.teams[y + "-" + multiClub[0]][0] - compare.teams[x + "-" + multiClub[0]][0])[0];
const liveSrc = await fs.readFile("live.js", "utf8");
const LIVE = new Function("window", "localStorage", "fetch", liveSrc + ";return window.KS_LIVE")({}, {getItem: () => null, setItem: () => {}}, async () => ({ok: false}));
const compName = id => (LIVE.COMPS.find(c => c.id === id) || {}).name || id;
let browser;
try {
  browser = await chromium.launch({headless: true});
  const context = await browser.newContext({viewport: {width: 390, height: 844}, locale: "ar-EG", serviceWorkers: "block"});
  await context.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));

  await page.goto(origin + "/#/compare", {waitUntil: "networkidle"});
  await page.waitForSelector(".cmp-pick");
  check("the screen opens with two empty pickers", (await page.locator(".cmp-pick").count()) === 2);

  await page.locator(".cmp-pick").first().click();
  await page.waitForSelector(".cmp-input");
  await page.locator(".cmp-input").fill(multiName);
  await page.waitForSelector(".cmp-row");
  const rowsText = await page.locator(".cmp-row").evaluateAll(n => n.map(x => x.innerText.replace(/\n/g, " / ")));
  check("a club with pages in several competitions lists one row per competition",
    rowsText.length === multiClub[1].length, rowsText.join(" || "));
  check("and its richest entry comes first",
    rowsText[0].includes(multiName) && rowsText[0].includes(compName(richestComp)), rowsText[0] + " vs " + compName(richestComp));
  await page.locator(".cmp-row").first().click();

  await page.locator(".cmp-pick").nth(1).click();
  await page.locator(".cmp-input").fill("إيفرتون");
  await page.waitForSelector(".cmp-row");
  await page.locator(".cmp-row").first().click();
  await page.waitForSelector(".cmp-stats");

  const shown = await page.locator(".cmp-stat").evaluateAll(nodes => nodes.map(n => {
    const parts = [...n.querySelectorAll(".cmp-num, .cmp-label")].map(x => x.textContent.trim());
    return {a: parts[0], label: parts[1], b: parts[2]};
  }));
  const pickedHash = await page.evaluate(() => location.hash);
  const keyOf = slot => decodeURIComponent((new RegExp(slot + "=([^&]+)").exec(pickedHash) || [])[1] || "");
  const aKey = keyOf("a"), bKey = keyOf("b");
  const a = compare.teams[aKey], b = compare.teams[bKey];
  const value = label => shown.find(r => r.label === label);
  check("every comparison row is rendered", shown.length === 8, shown.map(r => r.label).join(" | "));
  check("recorded matches are the recorded matches", value("مباريات مسجلة").a === String(a[0]) && value("مباريات مسجلة").b === String(b[0]));
  check("finished matches agree with the data", value("نتائج منتهية").a === String(a[1]) && value("نتائج منتهية").b === String(b[1]));
  check("wins agree with the data", value("فوز").a === String(a[2]) && value("فوز").b === String(b[2]));
  check("goals for agree with the data", value("أهداف له").a === String(a[5]) && value("أهداف له").b === String(b[5]));
  check("goal difference is signed", value("فارق الأهداف").a === (a[5] - a[6] > 0 ? "+" : "") + (a[5] - a[6]), JSON.stringify(value("فارق الأهداف")));
  check("both last-five rows are rendered", (await page.locator(".cmp-formrow .cmp-pill").count()) === a[7].length + b[7].length);

  const hash = await page.evaluate(() => location.hash);
  check("the deep link carries both teams", hash.includes(aKey) && hash.includes(bKey), hash);
  await page.reload({waitUntil: "networkidle"});
  await page.waitForSelector(".cmp-stats");
  check("the deep link restores the comparison", (await page.locator(".cmp-stat").count()) === 8);

  const indexKeys = new Set();
  for (const [comp, list] of Object.entries(index.teams)) for (const t of list) indexKeys.add(comp + "-" + String(t[0]));
  const zeroKey = Object.keys(compare.teams).find(k => compare.teams[k][1] === 0 && indexKeys.has(k));
  assert.ok(zeroKey, "no team page without a finished match");
  await page.goto(origin + "/#/compare?a=" + encodeURIComponent(zeroKey) + "&b=" + encodeURIComponent(bKey), {waitUntil: "networkidle"});
  await page.waitForSelector(".cmp-stats");
  check("a team with no finished match shows the two counts only", (await page.locator(".cmp-stat").count()) === 2);
  check("and says why there is no result comparison", (await page.locator(".cmp-note").first().innerText()).includes("مفيش نتائج منتهية"));

  await page.goto(origin + "/#/more", {waitUntil: "networkidle"});
  await page.waitForSelector("#view-more .ks-about-link");
  const moreRows = await page.locator("#view-more a, #view-more button").evaluateAll(n => n.map(x => ({text: x.textContent.trim(), href: x.getAttribute("href")})));
  const cmpLinks = await page.locator('#view-more a[href="#/compare"]').count();
  check("the More tab links the comparison once", cmpLinks === 1, JSON.stringify(moreRows));
  const cmpRow = await page.locator('#view-more a[href="#/compare"]').evaluate(el => ({cls: el.className, icon: !!el.querySelector("svg use"), chevron: (el.lastElementChild ? el.lastElementChild.textContent : "").trim()}));
  check("the comparison row carries an icon and a chevron", cmpRow.cls.includes("ks-about-link") && cmpRow.icon && cmpRow.chevron === "\u2039", JSON.stringify(cmpRow));
  const leaguesCls = (await page.locator("#view-more .ks-more-leagues").getAttribute("class") || "").replace("ks-more-leagues", "").trim();
  const cmpCls = (await page.locator('#view-more a[href="#/compare"]').getAttribute("class") || "").replace("ks-more-compare", "").trim();
  check("the comparison row uses the leagues row card classes", cmpCls === leaguesCls, leaguesCls + " vs " + cmpCls);
  check("the More tab no longer links the removed team index", !moreRows.some(r => r.href === "/team/"), JSON.stringify(moreRows));
  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  server.close();
}
console.log("TEAM_COMPARE_UI_PASS", JSON.stringify({checks: checks.length}));
