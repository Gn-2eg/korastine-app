import fs from "node:fs";
import assert from "node:assert/strict";
const window={}, localStorage={getItem:()=>null};
new Function("window","localStorage",fs.readFileSync("live.js","utf8"))(window,localStorage);
const app=fs.readFileSync("app.js","utf8"), start=app.indexOf("  function favIdentity("), end=app.indexOf("  function mk(en",start);
assert(start>=0&&end>start);
const {favLogo}=new Function("window",app.slice(start,end)+";return {favLogo}")(window);
const old="https://old.example/logo.png";
for(const name of ["Al Ahly","الأهلي","الأهلي المصري"])assert.equal(favLogo(name,old,"",""),"logos/alahly-v3.png");
assert.equal(favLogo("Al Ahli",old,"ksa.1","8346"),"https://a.espncdn.com/i/teamlogos/soccer/500/8346.png");
assert.equal(favLogo("Al Ittihad",old,"ksa.1","2276"),"https://a.espncdn.com/i/teamlogos/soccer/500/2276.png");
assert.equal(favLogo("Al Ittihad","https://media.api-sports.io/football/teams/1572.png","",""),"https://semedia.filgoal.com/Photos/Team/Medium/13.png");
for(const t of JSON.parse(fs.readFileSync("scripts/approved-logo-manifest.json","utf8"))){assert.equal(favLogo(t.team,old,t.comp,t.espn_id),t.path);assert(fs.existsSync(t.path))}
assert(app.includes('var LS="ks_favs"'));
assert(app.includes('var LSA="ks_allteams4"'));
assert(fs.readFileSync("index.html","utf8").includes("app.js?v=222"));
assert(fs.readFileSync("sw.js","utf8").includes("app.js?v=222"));
console.log("PASS: legacy Ahly, Saudi/Egyptian identity, all 42 approved logos and cache versions");

assert.equal(window.KS_LIVE.compLogo("egy"),"lg/egy-ora.svg");
assert(fs.existsSync(window.KS_LIVE.compLogo("egy")));
assert(fs.readFileSync("sw.js","utf8").includes("./lg/egy-ora.svg"));
