import assert from "node:assert/strict";
import {verifiedVenue,retainSummaryVenue,enrichSummaryVenues} from "./venue-enrichment.mjs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const now=Date.parse("2026-12-06T08:00:00Z"),kick="2026-12-05T15:00Z";
const competitors=[{homeAway:"home",team:{id:"11"},score:"1"},{homeAway:"away",team:{id:"22"},score:"0"}];
const status={type:{state:"post",name:"STATUS_FULL_TIME",completed:true}};
const event={id:"123",date:kick,status,competitions:[{competitors}]};
const summary={header:{id:"123",competitions:[{id:"123",date:kick,status,competitors}]},gameInfo:{venue:{fullName:"QA Stadium"}}};
const proof=verifiedVenue(summary,event,now);assert.equal(proof.name,"QA Stadium");
for(const patch of [{date:"2026-12-05T15:01Z"},{id:"124"},{ksRetained:true},{status:{type:{state:"post",name:"STATUS_CANCELLED"}}},{competitions:[{competitors:competitors.map((c,i)=>({...c,team:{id:String(i+33)}}))}]}])assert.equal(verifiedVenue(summary,{...event,...patch},now),null);
assert.equal(verifiedVenue({...summary,gameInfo:{venue:{fullName:"TBD"}}},event,now),null);
const dir=await fs.mkdtemp(path.join(os.tmpdir(),"venue-qa-"));
try{
 const file=path.join(dir,"20261205.json");
 await fs.writeFile(file,JSON.stringify({day:"20261205",boards:{"eng.1":{at:now,events:[event]}}}));
 const result=await enrichSummaryVenues(dir,{now,pause:0,fetcher:async()=>({ok:true,text:async()=>JSON.stringify(summary)})});
 assert.equal(result.filled,1);
 const saved=JSON.parse(await fs.readFile(file,"utf8")).boards["eng.1"].events[0];
 assert.equal(saved.competitions[0].venue.fullName,"QA Stadium");
 assert.equal(saved.id,event.id);assert.equal(saved.date,event.date);assert.deepEqual(saved.status,event.status);
 assert.deepEqual(saved.competitions[0].competitors,event.competitions[0].competitors);
 assert.equal(retainSummaryVenue(event,saved,Date.now()).competitions[0].venue.fullName,"QA Stadium");
 assert.equal(retainSummaryVenue({...event,date:"2026-12-05T16:00Z"},saved,Date.now()).competitions[0].venue,undefined);
 const existing={...event,competitions:[{competitors,venue:{fullName:"New official venue"}}]};
 assert.deepEqual(retainSummaryVenue(existing,saved,Date.now()),existing);
}finally{await fs.rm(dir,{recursive:true,force:true})}
console.log("VENUE_UNIT_PASS");
if(process.argv.includes("--actual")){
 const r=await enrichSummaryVenues("scoreboards",{limit:20});
 console.log("VENUE_REAL_RESULT",JSON.stringify(r));
}
