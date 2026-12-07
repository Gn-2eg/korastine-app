/* Gate for the comparison data the app reads (team-compare.json).
 *
 * It checks the file against the pages it is supposed to agree with, not against
 * itself: every team in team-index.json must have a row, the counts must equal the
 * stat band on that team's own page, wins + draws + losses must equal the finished
 * matches, the last-five string must equal the page's form pills, and the goals must
 * add up to the scores printed in the page's results list. A number that disagrees
 * with the page fails the gate instead of shipping. */
import fs from "node:fs/promises";
import assert from "node:assert/strict";

const index = JSON.parse(await fs.readFile("team-index.json", "utf8"));
const compare = JSON.parse(await fs.readFile("team-compare.json", "utf8"));
assert.ok(compare && compare.v === 1, "team-compare.json must be version 1");
assert.match(String(compare.at), /^\d{4}-\d{2}-\d{2}$/, "team-compare.json needs a build day");
assert.ok(compare.teams && typeof compare.teams === "object", "team-compare.json needs a teams map");

const indexKeys = new Set((index.keys || []).map(String));
const compareKeys = Object.keys(compare.teams);
assert.ok(indexKeys.size > 0, "team-index.json has no keys");
assert.equal(compareKeys.length, indexKeys.size, "every team page needs exactly one comparison row");
for (const key of compareKeys) assert.ok(indexKeys.has(key), "comparison row without a team page: " + key);

const strip = s => String(s).replace(/<[^>]*>/g, "").trim();
const number = s => {
  const t = strip(s);
  assert.match(t, /^\d+$/, "expected a plain count, got: " + t);
  return Number(t);
};

const checks = {teams: 0, withResults: 0, withoutResults: 0, goalsVerified: 0};
for (const key of compareKeys) {
  const row = compare.teams[key];
  assert.ok(Array.isArray(row) && row.length === 8, "comparison row must be [recorded,finished,wins,draws,losses,gf,ga,form]: " + key);
  const [recorded, finished, wins, draws, losses, gf, ga, form] = row;
  for (const n of [recorded, finished, wins, draws, losses, gf, ga]) {
    assert.ok(Number.isInteger(n) && n >= 0, "counts must be non-negative integers: " + key);
  }
  assert.ok(finished <= recorded, "finished matches cannot exceed recorded matches: " + key);
  assert.equal(wins + draws + losses, finished, "every finished match must be a win, a draw or a loss: " + key);
  assert.ok(typeof form === "string" && /^[فتخ]*$/.test(form), "form must be win/draw/loss letters only: " + key);
  assert.equal(form.length, Math.min(5, finished), "form must hold the last five finished matches: " + key);

  const html = await fs.readFile("team/" + key + "/index.html", "utf8");
  const band = /<ul class="t-stats">([\s\S]*?)<\/ul>/.exec(html);
  assert.ok(band, "team page has no stat band: " + key);
  const pairs = [...band[1].matchAll(/<li><b>([^<]*)<\/b><span>([^<]*)<\/span><\/li>/g)]
    .map(m => [strip(m[2]), number(m[1])]);
  const stat = Object.fromEntries(pairs);
  assert.equal(stat["مسجلة"], recorded, "recorded matches disagree with the page: " + key);
  assert.equal(stat["منتهية"], finished, "finished matches disagree with the page: " + key);
  if (finished > 0) {
    assert.equal(stat["فوز"], wins, "wins disagree with the page: " + key);
    assert.equal(stat["تعادل"], draws, "draws disagree with the page: " + key);
    assert.equal(stat["خسارة"], losses, "losses disagree with the page: " + key);
    checks.withResults++;
  } else {
    assert.equal(stat["فوز"], undefined, "a team with no finished match must show no result band: " + key);
    checks.withoutResults++;
  }

  const formLine = /<p class="t-formline">[\s\S]*?<\/p>/.exec(html);
  const pills = formLine ? [...formLine[0].matchAll(/t-pill--(w|d|l)">([^<]*)</g)].map(m => ({w: "ف", d: "ت", l: "خ"})[m[1]]) : [];
  assert.equal(pills.join(""), form, "form pills disagree with the page: " + key);

  /* The page prints at most ten results; when every finished match is printed, the
   * goals must add up to the numbers the comparison uses. */
  if (finished > 0 && finished <= 10) {
    let forGoals = 0, againstGoals = 0, seen = 0;
    for (const m of html.matchAll(/<span class="t-score"><bdi dir="ltr">(\d+) – (\d+)<\/bdi><\/span>/g)) {
      forGoals += Number(m[1]); againstGoals += Number(m[2]); seen++;
    }
    assert.equal(seen, finished, "page must print every finished match inside the ten-row list: " + key);
    assert.equal(forGoals, gf, "goals for disagree with the printed scores: " + key);
    assert.equal(againstGoals, ga, "goals against disagree with the printed scores: " + key);
    checks.goalsVerified++;
  }
  checks.teams++;
}

const bytes = (await fs.stat("team-compare.json")).size;
assert.ok(bytes < 200 * 1024, "team-compare.json must stay small enough for a phone: " + bytes);
console.log("TEAM_COMPARE_PASS", JSON.stringify({...checks, bytes, at: compare.at}));
