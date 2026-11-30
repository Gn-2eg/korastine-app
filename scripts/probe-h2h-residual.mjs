import fs from "node:fs";
import {audit} from "./audit-h2h.mjs";
const report=await audit("h2h-residual-before.json");
const targets=report.targets.filter(m=>m.count===0);
const counts={};for(const m of targets){const k=m.source+"|"+m.comp;counts[k]=(counts[k]||0)+1}
console.log("RESIDUAL_COUNTS",JSON.stringify(counts));console.log("RESIDUAL_SAMPLE",JSON.stringify(targets.slice(0,35)));
for(const m of targets.filter(x=>x.providerHomeId&&x.providerAwayId).slice(0,4)){
 try{const r=await fetch("https://www.fotmob.com/api/data/teams?id="+m.providerHomeId,{signal:AbortSignal.timeout(10000)});const d=await r.json();const f=d.fixtures;console.log("TEAM_PROBE",m.comp,m.home,m.away,JSON.stringify({status:r.status,keys:Object.keys(d),details:d.details,fixtureKeys:Object.keys(f||{}),arrays:Object.entries(f||{}).filter(([k,v])=>Array.isArray(v)).map(([k,v])=>({k,count:v.length,sample:v[0]}))}).slice(0,6000))}catch(e){console.log("TEAM_PROBE_ERROR",e.message)}
}
