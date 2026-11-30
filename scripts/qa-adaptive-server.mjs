import assert from "node:assert/strict";
const url="https://korastine-scoreboard-pilot.gn-acc.workers.dev";
const day=new Date().toISOString().slice(0,10).replaceAll("-","");
async function req(path,opts={}){return fetch(url+path,{...opts,signal:AbortSignal.timeout(15000)})}
const health=await req("/health");assert.equal(health.status,200);assert.equal((await health.json()).version,"adaptive-pilot-1");
assert.equal((await req("/scoreboard/not-allowed?dates="+day)).status,400);
assert.equal((await req("/scoreboard/eng.1?dates=20260230")).status,400);
assert.equal((await req("/health",{method:"POST"})).status,405);
assert.equal((await req("/health",{headers:{Origin:"https://example.invalid"}})).status,403);
const h={headers:{Origin:"https://korastine.de5.net"}};
const path="/scoreboard/eng.1?dates="+day;
const [a,b]=await Promise.all([req(path,h),req(path,h)]);
if(a.status!==200||b.status!==200){
 console.log("PILOT RESPONSE",a.status,await a.clone().text(),b.status,await b.clone().text());
 for(const [label,u] of [["DIRECT SOURCE","https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates="+day],["PUBLIC SNAPSHOT","https://gn-2eg.github.io/korastine-app/scoreboards/"+day+".json"]]){
 try{const baseline=await fetch(u,{signal:AbortSignal.timeout(12000)});console.log(label,baseline.status);
 if(baseline.ok){const d=await baseline.json(),events=d.events||d.boards?.["eng.1"]?.events;console.log(label+" SHAPE",JSON.stringify({count:events?.length,invalid:events?.filter(e=>!e.id||!Number.isFinite(Date.parse(e.date))||!e.status?.type?.state).map(e=>({id:e.id,date:e.date,state:e.status?.type?.state}))}))}
 }catch(e){console.log(label+" ERROR",e.name,e.message)}
 }
}
assert.equal(a.status,200);assert.equal(b.status,200);assert.equal(a.headers.get("access-control-allow-origin"),"https://korastine.de5.net");
const [x,y]=await Promise.all([a.json(),b.json()]);
for(const d of [x,y]){assert.ok(Array.isArray(d.events));assert.ok(Number.isFinite(d.ksFetchedAt));assert.equal(d.ksStale,false);assert.ok([10000,20000,60000,180000].includes(d.ksCacheMs))}
const z=await (await req(path,h)).json();assert.ok(z.ksFetchedAt>=Math.min(x.ksFetchedAt,y.ksFetchedAt));assert.ok(z.ksFetchedAt<=Math.max(x.ksFetchedAt,y.ksFetchedAt),"immediate repeat should use the cached response");
console.log("ADAPTIVE SERVER REAL PROBE PASS",JSON.stringify({events:z.events.length,cacheMs:z.ksCacheMs,fetchedAt:z.ksFetchedAt}));
