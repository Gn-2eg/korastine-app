import fs from "node:fs";
import assert from "node:assert/strict";
import {validMetadata} from "./source-evidence.mjs";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8"),app=fs.readFileSync("app.js","utf8");
const requests={external:0,local:0};
const fetchLocal=async url=>{if(/^https?:/.test(url)){requests.external++;throw Error("external blocked in snapshot audit")}requests.local++;try{return {ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404,json:async()=>null}}};
const L=new Function("window","localStorage","fetch",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetchLocal);
const ja=app.indexOf("function j(e){"),jb=app.indexOf("function P(",ja),ta=app.indexOf("function KSVerifiedTVMatch("),tb=app.indexOf("function KSTvLoad(",ta);
assert.ok(ja>=0&&jb>ja&&ta>=0&&tb>ta);
const metadata=new Function(app.slice(ja,jb)+app.slice(ta,tb)+";return KSCardMetadata")();
const normalize=new Function(app.slice(ja,jb)+";return j")();
const ma=app.indexOf("p={egy:"),mb=app.indexOf("},h={}",ma);
assert.ok(ma>=0&&mb>ma,"existing TV competition map");
const aliases=new Function("return ("+app.slice(ma+2,mb+1)+")")();
const compByName=new Map(Object.entries(aliases).flatMap(([comp,names])=>names.map(name=>[normalize(name),comp])));
const tv=JSON.parse(fs.readFileSync("tv.json","utf8")),tvByComp=new Map();
for(const r of tv.matches||[]){const comp=compByName.get(normalize(r.lg));if(comp){const a=tvByComp.get(comp)||[];a.push(r);tvByComp.set(comp,a)}}
const fields=["venue","channel","commentator","referee"];
const tally=()=>({matches:0,known:Object.fromEntries(fields.map(k=>[k,0])),missing:Object.fromEntries(fields.map(k=>[k,0]))});
const overall=tally(),near=tally(),byCompetition={},days=[],missingSamples=[];
function count(t,values){t.matches++;for(const k of fields)t[validMetadata(values[k])?"known":"missing"][k]++}
const now=Date.now();
for(let offset=-30;offset<=30;offset++){
 const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);
 const board=await L.loadDay(d,false),day=L.dkey(d),stats=tally();
 for(const m of board.matches){
  if(/^(cancelled|abandoned|notneeded|conditional|unverified)$/.test(m.status))continue;
  const meta=metadata(m,tvByComp.get(m.comp==="egycap"?"egylc":m.comp),now,(comp,name)=>L.teamIn(comp,name));
  const values={venue:m.venue,referee:m.referee,...meta};
  count(overall,values);count(stats,values);count(byCompetition[m.comp]??=tally(),values);
  if(offset>=-1&&offset<=2){count(near,values);const missing=fields.filter(k=>!validMetadata(values[k]));if(missing.length&&missingSamples.length<200)missingSamples.push({day,comp:m.comp,id:m.eid||m.sourceId,home:m.home,away:m.away,status:m.status,missing})}
 }
 days.push({day,offset,errors:board.errors||0,stale:!!board.stale,...stats});
 console.log("METADATA_COVERAGE_DAY",JSON.stringify(days.at(-1)));
}
assert.equal(days.length,61);assert.ok(overall.matches>0);
const report={generatedAt:new Date().toISOString(),scope:"61-day local snapshot and actual TV card resolver; excluded cancelled/abandoned/conditional/notneeded/unverified fixtures; not proof that unpublished fields exist elsewhere",overall,near,byCompetition,days,missingSamples,requests};
fs.writeFileSync("metadata-coverage-report.json",JSON.stringify(report,null,2)+"\n");
console.log("METADATA_COVERAGE_SUMMARY",JSON.stringify({overall,near,competitions:Object.keys(byCompetition).length,days:days.length,daysWithErrors:days.filter(x=>x.errors).length}));
