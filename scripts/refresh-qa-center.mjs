// Persist verified match details only on the isolated QA branch; never request a Pages build.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {refreshCenterOnly,mapping} from "./fetch-fotmob.mjs";
const priority=["egy","egylc","egycup","egysuper","caf.champions","caf.confed","caf.supercup","eng.1","uae","tur.1","ksa.1"];
const targets=[...new Set([...priority,...Object.keys(mapping)])];
const result=await refreshCenterOnly({targets,lookbackDays:14,maxPerCompetition:4,maxRequests:80});
const read=async p=>{try{return JSON.parse(await fs.readFile(p,"utf8"))}catch(e){if(e.code==="ENOENT")return null;throw e}};
const coverage=[];
for(const key of targets){
 const d=await read("provider-data/center."+key+".json"),ratings=await read("provider-data/matches."+key+".json");
 const rows=d?.matches??[],seen=new Set();
 if(d){assert.equal(d.version,1);assert.equal(d.competition,key)}
 for(const m of rows){
  assert.equal(m.competition,key);assert.equal(m.version,1);assert.ok(!seen.has(String(m.id)));seen.add(String(m.id));
  assert.ok(Number.isFinite(m.date)&&Number.isInteger(m.hs)&&Number.isInteger(m.as));
  if(m.events){assert.equal(m.events.hs,m.hs);assert.equal(m.events.as,m.as);assert.equal(m.events.tally,true)}
  assert.ok(m.events||m.stats);
 }
 coverage.push({key,center:rows.length,events:rows.filter(m=>m.events?.rows?.length).length,stats:rows.filter(m=>Object.keys(m.stats??{}).length).length,ratings:ratings?.matches?.length??0});
}
console.log("QA_CENTER_SNAPSHOT",JSON.stringify({sourceGroups:targets.length,requests:result.requests,sourceRefused:result.sourceRefused,checked:result.results.filter(x=>x.status==="checked").length,center:coverage.reduce((a,c)=>a+c.center,0),events:coverage.reduce((a,c)=>a+c.events,0),stats:coverage.reduce((a,c)=>a+c.stats,0),coverage}));
assert.ok(coverage.some(c=>c.key==="egy"&&c.center>0),"Missing validated Egyptian center snapshots");
