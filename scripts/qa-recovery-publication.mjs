import assert from "node:assert/strict";
import {checkReport,checkPaths} from "./validate-recovery-publication.mjs";
const now=Date.now(),r={generatedAt:new Date(now).toISOString(),issues:[],independentSources:39};
assert.doesNotThrow(()=>checkReport(r,now));
for(const bad of [{...r,issues:["missing"]},{...r,independentSources:38},{...r,generatedAt:new Date(now-21*60000).toISOString()},{...r,generatedAt:"bad"},{...r,generatedAt:new Date(now+61000).toISOString()}])assert.throws(()=>checkReport(bad,now));
assert.doesNotThrow(()=>checkPaths(["egypt-fixtures.json","scoreboards/20261201.json"]));
for(const bad of [[],["app.js"],["scoreboards/../app.js"],["scoreboards/20261201.json.bak"],[".github/workflows/guardian-recovery.yml"]])assert.throws(()=>checkPaths(bad));
console.log("RECOVERY PUBLICATION GUARDS PASS");
