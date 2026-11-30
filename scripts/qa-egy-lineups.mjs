import assert from "node:assert/strict";
import fs from "node:fs";
const source=fs.readFileSync("live.js","utf8"),win={},L=new Function("window","localStorage",source+";return window.KS_LIVE")(win,{getItem:()=>null,setItem:()=>{}});
assert.equal(L.teamIn("egy","Masr"),"زد");assert.equal(L.teamIn("egycup","FC Masr"),"زد");assert.equal(L.teamIn("caf.nations","Egypt"),L.team("Egypt"));
const data=JSON.parse(fs.readFileSync("fixtures.json","utf8")),base="https://korastine-live-proxy.gn-acc.workers.dev";
const origin="https://korastine.de5.net";
for(const [o,expect] of [[origin,200],["https://gn-2eg.github.io",200],["https://untrusted.example",403]]){
 const r=await fetch(base+"/health",{headers:{Origin:o},signal:AbortSignal.timeout(20000)});console.log("ORIGIN_PROBE",o,r.status,r.headers.get("access-control-allow-origin"));assert.equal(r.status,expect);if(expect===200)assert.equal(r.headers.get("access-control-allow-origin"),o);
}
let covered=0;for(const m of data.matches.filter(m=>m.leagueId===233)){
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(m.date));
 const q=new URLSearchParams({date:day,home:L.teamIn("egy",m.home),away:L.teamIn("egy",m.away)});
 try{const r=await fetch(base+"/lineup?"+q,{headers:{Origin:origin},signal:AbortSignal.timeout(25000)});const d=await r.json();const hs=d.home?.starters?.length||0,as=d.away?.starters?.length||0;console.log("EGY_LINEUP",JSON.stringify({fixture:m.id,home:q.get("home"),away:q.get("away"),http:r.status,ok:d.ok,reason:d.reason,source:d.source,hs,as,match:d.id}));if(r.ok&&d.ok&&hs===11&&as===11)covered++;}catch(e){console.log("EGY_LINEUP_FAILURE",m.id,e.message)}
}
console.log("EGY_LINEUP_COVERAGE",covered,data.matches.filter(m=>m.leagueId===233).length);
