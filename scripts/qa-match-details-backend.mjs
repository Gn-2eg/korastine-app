import fs from "node:fs";import assert from "node:assert/strict";
const origin="https://korastine.de5.net",api="https://korastine-match-details-preview.gn-acc.workers.dev";
const src=fs.readFileSync("mc.js","utf8"),slice=src.slice(src.indexOf("function num("),src.indexOf("  /* ===== كارت القايمة"));
const parse=new Function(slice+";return {summaryMatches,parseStats,parseEvents,parsePlayers,parseLineup}")();
async function request(url,opts={}){const r=await fetch(url,{headers:{Origin:origin},signal:AbortSignal.timeout(15000),...opts});return {status:r.status,cors:r.headers.get("access-control-allow-origin"),body:await r.json()}}
assert.equal((await request(api+"/health")).status,200);
assert.equal((await request(api+"/v1/match/invalid/401879229")).status,400);
assert.equal((await request(api+"/v1/match/eng.1/401879229?url=example.org")).status,400);
assert.equal((await request(api+"/health",{method:"POST"})).status,405);
assert.equal((await request(api+"/health",{headers:{Origin:"https://example.invalid"}})).status,403);
const samples=[{comp:"eng.1",eid:"401879229",homeId:"368",awayId:"364"},{comp:"ita.1",eid:"401875031",homeId:"118",awayId:"109"},{comp:"esp.1",eid:"401882787",homeId:"94",awayId:"97"}];
let stats=0,lineups=0,events=0,players=0;
for(const m of samples){
 const r=await request(api+"/v1/match/"+m.comp+"/"+m.eid);
 if(r.status!==200)console.log("DETAIL API FAILURE",m.comp,r.status,r.body);
 assert.equal(r.status,200);assert.equal(r.cors,origin);const n=r.body;
 assert.equal(n.competition,m.comp);assert.equal(n.eventId,m.eid);assert.equal(n.version,1);assert.ok(Number.isFinite(n.fetchedAt));assert.equal(n.status,"ft");assert.ok(parse.summaryMatches(n.data,m));
 assert.ok(!parse.summaryMatches(n.data,{...m,homeId:m.awayId,awayId:m.homeId}));
 const raw=await request("https://site.api.espn.com/apis/site/v2/sports/soccer/"+m.comp+"/summary?event="+m.eid);assert.equal(raw.status,200);assert.ok(parse.summaryMatches(raw.body,m));
 const a=parse.parseStats(raw.body),b=parse.parseStats(n.data);assert.deepEqual(b,a);if(b)stats++;
 const e=parse.parseEvents(raw.body,m),f=parse.parseEvents(n.data,m);assert.deepEqual(f,e);if(f.rows.length)events++;
 const lr=["home","away"].map(side=>{const rawPlayers=parse.parsePlayers(raw.body,side),newPlayers=parse.parsePlayers(n.data,side);assert.deepEqual(newPlayers,rawPlayers);const l=parse.parseLineup(n.data,side);assert.deepEqual(l,parse.parseLineup(raw.body,side));return {count:newPlayers.length,starters:l?.players?.length||l?.count||0}});if(lr.every(x=>x.starters===11))lineups++;if(lr.every(x=>x.count>0))players++;
 const repeat=await request(api+"/v1/match/"+m.comp+"/"+m.eid);assert.equal(repeat.status,200);assert.equal(repeat.body.fetchedAt,n.fetchedAt);
 console.log("MATCH DETAILS VERIFIED",JSON.stringify({comp:m.comp,id:m.eid,stats:b?.rows.length||0,events:f.rows.length,lineups:lr,cache:true}));
}
assert.ok(stats>0&&events>0&&lineups>0&&players>0,"nonempty sample coverage required");
console.log("MATCH DETAIL BACKEND PARITY PASS",JSON.stringify({samples:samples.length,stats,events,lineups,players}));
