import assert from "node:assert/strict";
const base="https://korastine-scoreboard.gn-acc.workers.dev/scoreboard/",origin="https://korastine.de5.net";
for(const league of ["eng.1","caf.champions"]){
 const r=await fetch(base+league+"?dates=20261127",{headers:{Origin:origin},signal:AbortSignal.timeout(15000)});
 const data=await r.json();console.log("PROXY_PROBE",JSON.stringify({league,status:r.status,cors:r.headers.get("access-control-allow-origin"),events:data.events?.length}));
 assert.equal(r.status,200);assert.equal(r.headers.get("access-control-allow-origin"),origin);assert.ok(Array.isArray(data.events));if(league==="eng.1")assert.ok(data.events.length>0);
}
const bad=await fetch(base+"not-allowed?dates=20261127",{headers:{Origin:origin}});assert.equal(bad.status,400);
const denied=await fetch(base+"eng.1?dates=20261127",{headers:{Origin:"https://example.com"}});assert.equal(denied.status,403);
console.log("SCOREBOARD PROXY QA PASS");
