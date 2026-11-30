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

const fixtures=[{comp:"ita.1",day:"20261130",id:"401875095"},{comp:"eng.1",day:"20261129",id:"401879229",finished:true}];
for(const f of fixtures){
 const route="/scoreboard/"+f.comp+"?dates="+f.day;
 const response=await req(route,h);
 if(!response.ok)console.log("NONEMPTY PROBE ERROR",f.comp,response.status,await response.clone().text());
 assert.equal(response.status,200);
 const data=await response.json(),event=data.events?.find(e=>String(e.id)===f.id);
 assert.ok(event,"known fixture missing: "+f.id);
 assert.equal(data.ksStale,false);
 assert.ok(Number.isFinite(data.ksFetchedAt));
 const teams=event.competitions?.[0]?.competitors||[];
 assert.equal(teams.length,2);
 if(f.finished){assert.equal(event.status.type.state,"post");assert.ok(teams.every(t=>t.score!==null&&t.score!==undefined&&String(t.score).trim()!==""&&Number.isFinite(Number(t.score))))}
 const repeat=await req(route,h);assert.equal(repeat.status,200);const cached=await repeat.json();assert.equal(cached.ksFetchedAt,data.ksFetchedAt);
 console.log("VERIFIED NONEMPTY SCOREBOARD",JSON.stringify({comp:f.comp,day:f.day,count:data.events.length,state:event.status.type.state,cacheMs:data.ksCacheMs}));
}
