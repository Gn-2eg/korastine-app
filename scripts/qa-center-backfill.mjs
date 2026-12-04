// QA only: exercise the real snapshot pipeline on a disposable copy, never publish.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import {main,mapping} from "./fetch-fotmob.mjs";
const targets=["egy","egylc","egycup","egysuper","caf.champions","caf.confed","caf.supercup","eng.1","uae","tur.1","ksa.1","esp.1","ita.1","ger.1","fra.1"];
const dir=await fs.mkdtemp(path.join(os.tmpdir(),"ks-center-backfill-"));
try{
 for(const k of targets)for(const name of [k+".json","matches."+k+".json","center."+k+".json"]){
  try{await fs.copyFile("provider-data/"+name,path.join(dir,name))}catch(e){if(e.code!=="ENOENT")throw e}
 }
 const result=await main({targets,dir,lookbackDays:14,maxPerCompetition:4,maxRequests:60});
 let total=0,withEvents=0,withStats=0,withRatings=0;const coverage=[];
 const read=async n=>{try{return JSON.parse(await fs.readFile(path.join(dir,n),"utf8"))}catch(e){if(e.code==="ENOENT")return null;throw e}};
 for(const key of targets){
  const d=await read("center."+key+".json"),ratings=await read("matches."+key+".json");
  const rows=d?.matches??[],seen=new Set();
  if(d){assert.equal(d.version,1);assert.equal(d.competition,key)}
  for(const m of rows){
   assert.equal(m.competition,key);assert.equal(m.version,1);assert.ok(!seen.has(String(m.id)));seen.add(String(m.id));
   assert.ok(Number.isFinite(m.date)&&Number.isInteger(m.hs)&&Number.isInteger(m.as));
   if(m.events){assert.equal(m.events.hs,m.hs);assert.equal(m.events.as,m.as);assert.equal(m.events.tally,true)}
   assert.ok(m.events||m.stats);
  }
  const e=rows.filter(m=>m.events?.rows?.length).length,s=rows.filter(m=>Object.keys(m.stats??{}).length).length,r=ratings?.matches?.length??0;
  total+=rows.length;withEvents+=e;withStats+=s;withRatings+=r;
  coverage.push({key,center:rows.length,events:e,stats:s,ratings:r});
  console.log("CENTER_BACKFILL_COMP",JSON.stringify(coverage.at(-1)));
 }
 assert.ok(total>0&&withEvents>0&&withStats>0,"No validated center data written");
 assert.ok(coverage.find(c=>c.key==="egy")?.center>0,"Egyptian match center data missing");
 console.log("CENTER_BACKFILL_PASS",JSON.stringify({requested:targets.length,sourceCount:Object.keys(mapping).length,center:total,events:withEvents,stats:withStats,ratings:withRatings,competitionSnapshotUpdates:result.ok,productionWrites:0,coverage}));
}finally{await fs.rm(dir,{recursive:true,force:true})}
