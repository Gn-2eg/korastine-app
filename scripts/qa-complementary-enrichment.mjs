import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {performance} from "node:perf_hooks";
import {parseBtolatDetail,inspectWinwin} from "./complementary-parsers.mjs";
import {enrichExisting} from "./complementary-enrichment.mjs";
const date=Date.parse("2026-12-02T15:00:00Z");
const row={comp:"egylc",sourceId:"test-1",home:"Ceramica Cleopatra",away:"Ghazl Al Mahalla",date,status:"upcoming"};
const obs={comp:"كأس الرابطة المصرية",source:"btolat",id:"1",home:"سيراميكا كليوباترا",away:"غزل المحلة",date,venue:"Stadium",channel:"ON Sport"};
assert.equal(enrichExisting([row],[obs]).rows[0].venue,"Stadium");
assert.equal(enrichExisting([row],[{...obs,date:date+86400000}]).filled.length,0);
assert.equal(enrichExisting([row],[{...obs,home:obs.away,away:obs.home}]).filled.length,0);
assert.equal(enrichExisting([row,row],[obs]).filled.length,0);
assert.equal(enrichExisting([row],[obs,{...obs,source:"winwin",venue:"Other"}]).rows[0].venue,undefined);
assert.equal(enrichExisting([{...row,venue:"Existing"}],[obs]).rows[0].venue,"Existing");
assert.equal(enrichExisting([{...row,status:"ft",hs:2,as:0}],[{...obs,hs:1,as:0}]).filled.length,0);
assert.equal(enrichExisting([row],[obs]).rows.length,1);
console.log("ENRICHMENT_UNIT_PASS");
const blocked=new Set();
async function read(url){const u=new URL(url);if(blocked.has(u.origin))throw Error("Source refused");const t=performance.now(),r=await fetch(u,{signal:AbortSignal.timeout(15000)});if([401,403,429].includes(r.status))blocked.add(u.origin);if(!r.ok||new URL(r.url).origin!==u.origin)throw Error("HTTP "+r.status);const h=await r.text();console.log("FETCH",JSON.stringify({host:u.host,ms:Math.round(performance.now()-t),bytes:Buffer.byteLength(h)}));return h}
const base=JSON.parse(await fs.readFile("egypt-fixtures.json","utf8"));
const rows=base.competitions.egylc.matches;
const observations=[];
for(const id of ["235413","235418"]){
 const o=parseBtolatDetail(await read("https://mobile.btolat.com/matches/details/"+id),id);observations.push(o);console.log("BTOLAT_PARSED",JSON.stringify(o));await new Promise(r=>setTimeout(r,1500));
}
const start=performance.now(),result=enrichExisting(rows,observations);
assert.equal(result.rows.length,rows.length);
for(let i=0;i<rows.length;i++)for(const k of ["sourceId","comp","date","home","away","status","hs","as"])assert.deepEqual(result.rows[i][k],rows[i][k]);
console.log("ACTUAL_ENRICHMENT",JSON.stringify({rows:rows.length,filled:result.filled,review:result.review,ms:Math.round((performance.now()-start)*100)/100}));
const w=inspectWinwin(await read("https://www.winwin.com/كرة-قدم/مباراة/شباب-بلوزداد-ضد-الجمارك-2026-12-01"));
console.log("WINWIN_SCHEMA",JSON.stringify(w));
assert.ok(w.length===1,"Expected a public SportsEvent");
console.log("SUMMARY",JSON.stringify({productionWrites:0,sourceObservations:observations.length,fieldsAdded:result.filled.length,winwinSchema:w.length,winwinMerged:false}));
