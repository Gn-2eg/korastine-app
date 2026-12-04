import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
process.env.TZ="Africa/Cairo";
const day="20261204",current=JSON.parse(fs.readFileSync("scoreboards-slim/"+day+".json","utf8"));
const regional=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
const now=Math.max(...Object.values(current.boards).map(b=>b.at),...Object.values(regional.competitions).map(b=>b.at))+10*60000;
assert.equal(new Date(now).toISOString().slice(0,10).replaceAll("-",""),day,"fixture baseline is 4 December");
const realDate=Date;
class FixedDate extends realDate{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
const source=fs.readFileSync("live.js","utf8"),baseline=execFileSync("git",["show","75aeaa9d7801c022b6f727932d3ad955528aa975:live.js"],{encoding:"utf8"});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function run(src,networkDelay=500){
 const counts={direct:0,local:0,other:0};
 const fetchMock=async url=>{
  if(/^https?:/.test(url)){
   if(url.includes("site.api.espn.com")&&url.includes("/scoreboard")){counts.direct++;await delay(networkDelay);throw Error("simulated slow blocked cross-origin scoreboard")}
   counts.other++;throw Error("simulated unavailable external service")
  }
  counts.local++;
  try{return {ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404}}
 };
 const L=new Function("window","localStorage","fetch","Date",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetchMock,FixedDate);
 const d=new FixedDate(2026,11,4,12),start=performance.now(),out=await L.loadDay(d,false);
 const ms=Math.round(performance.now()-start);
 return {ms,counts,rows:out.matches.map(m=>[m.comp,m.eid||m.sourceId,m.date,m.status,String(m.hs),String(m.as)]),errors:out.errors,stale:out.stale,failed:out.failed};
}
const a=await run(baseline),b=await run(source);
console.log("FAST_COMPLETION_COMPARISON",JSON.stringify({baseline:{...a,rows:a.rows.length},candidate:{...b,rows:b.rows.length}}));
assert.deepEqual(b.rows,a.rows,"no matches/scores removed or changed in fallback");
assert.equal(b.errors,0);assert.equal(b.stale,a.stale);
assert.ok(a.counts.direct>=20,"baseline should reproduce excess calls");
assert.ok(b.counts.direct<=a.counts.direct/3,"must eliminate most redundant scoreboard requests");
assert.ok(b.ms<a.ms*0.75,"must measurably reduce slow cross-origin completion time");
console.log("FAST_CALENDAR_COMPLETION_PASS");
