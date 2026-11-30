import assert from "node:assert/strict";
const base="https://korastine-data-api-preview.gn-acc.workers.dev";
const headers={Origin:"https://korastine.de5.net"};
async function get(path,opts={}){return fetch(base+path,{headers,signal:AbortSignal.timeout(15000),...opts})}
const health=await get("/health");assert.equal(health.status,200);assert.equal((await health.json()).version,"normalized-preview-1");
assert.equal((await get("/v1/scoreboard/nope?day=20261130")).status,400);
assert.equal((await get("/v1/scoreboard/ita.1?day=20260230")).status,400);
assert.equal((await get("/v1/scoreboard/ita.1?day=20261130&url=https://example.invalid")).status,400);
assert.equal((await get("/health",{headers:{Origin:"https://example.invalid"}})).status,403);
assert.equal((await get("/health",{method:"POST"})).status,405);
const fields=["awayId","awayPenalties","awayScore","clock","homeId","homePenalties","homeScore","id","kickoff","status"].sort();
for(const sample of [{comp:"ita.1",day:"20261130",id:"401875095"},{comp:"eng.1",day:"20261129",id:"401879229",finished:true}]){
 const path="/v1/scoreboard/"+sample.comp+"?day="+sample.day;
 const r=await get(path);if(!r.ok)console.log("NORMALIZED API ERROR",r.status,await r.clone().text());assert.equal(r.status,200);
 assert.equal(r.headers.get("access-control-allow-origin"),headers.Origin);const d=await r.json();
 assert.deepEqual(Object.keys(d).sort(),["version","competition","day","fetchedAt","stale","cacheMs","matches"].sort());
 assert.equal(d.competition,sample.comp);assert.equal(d.day,sample.day);assert.equal(d.stale,false);assert.ok(Number.isFinite(d.fetchedAt));assert.ok(d.matches.length>0);
 for(const m of d.matches){assert.deepEqual(Object.keys(m).sort(),fields);assert.ok(Number.isFinite(m.kickoff));assert.ok(/^\d+$/.test(m.homeId));assert.ok(/^\d+$/.test(m.awayId));assert.notEqual(m.homeId,m.awayId);if(m.status==="live"||m.status==="ft"){assert.ok(Number.isInteger(m.homeScore));assert.ok(Number.isInteger(m.awayScore))}}
 const fixture=d.matches.find(m=>m.id===sample.id);assert.ok(fixture);if(sample.finished)assert.equal(fixture.status,"ft");
 console.log("NORMALIZED API VERIFIED",JSON.stringify({competition:d.competition,day:d.day,matches:d.matches.length,fixtureStatus:fixture.status,cacheMs:d.cacheMs}));
}

for(const sample of [{comp:"ita.1",day:"20261130"},{comp:"eng.1",day:"20261129"},{comp:"tur.1",day:"20261130"}]){
 const path="/v2/scoreboard/"+sample.comp+"?day="+sample.day;
 const start=Date.now(),r=await get(path);assert.equal(r.status,200);const d=await r.json();assert.equal(d.version,2);assert.equal(d.competition,sample.comp);assert.equal(d.day,sample.day);assert.equal(d.stale,false);assert.ok(d.matches.length>0);
 for(const m of d.matches){assert.equal(typeof m.detail,"string");assert.ok(m.goalIds===null||Array.isArray(m.goalIds));if(m.goalIds!==null){assert.equal(m.goalIds.filter(g=>g.startsWith("h:")).length,m.homeScore);assert.equal(m.goalIds.filter(g=>g.startsWith("a:")).length,m.awayScore)}}
 console.log("NORMALIZED V2 VERIFIED",JSON.stringify({competition:sample.comp,matches:d.matches.length,requestMs:Date.now()-start,sourceAgeMs:Date.now()-d.fetchedAt,cacheMs:d.cacheMs,live:d.matches.filter(m=>m.status==="live").map(m=>({id:m.id,clock:m.clock,score:[m.homeScore,m.awayScore]}))}));
 if(d.matches.some(m=>m.status==="live")){await new Promise(resolve=>setTimeout(resolve,11000));const t=Date.now(),again=await get(path);assert.equal(again.status,200);const second=await again.json();assert.equal(second.stale,false);assert.ok(second.fetchedAt>=d.fetchedAt);console.log("LIVE REFRESH OBSERVATION",JSON.stringify({competition:sample.comp,requestMs:Date.now()-t,sourceAgeMs:Date.now()-second.fetchedAt,sourceAdvanced:second.fetchedAt>d.fetchedAt,cacheMs:second.cacheMs,live:second.matches.filter(m=>m.status==="live").map(m=>({id:m.id,clock:m.clock,score:[m.homeScore,m.awayScore]}))}))}
}
