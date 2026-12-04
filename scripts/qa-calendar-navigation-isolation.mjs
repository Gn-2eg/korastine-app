import fs from "node:fs";import assert from "node:assert/strict";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8");
const day=n=>new Date(2026,11,n,12);
const clock=Math.max(Date.now(),...Object.values(JSON.parse(fs.readFileSync("scoreboards/20261220.json","utf8")).boards).map(b=>b.at))+1000;
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[clock]))}static now(){return clock}}
const now=clock,requests=[],local=path=>JSON.parse(fs.readFileSync(path,"utf8"));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let release;const gate=new Promise(r=>release=r);
const response=body=>({ok:true,json:async()=>body});
const mock=async url=>{requests.push(url);
 if(/^https?:/.test(url))throw Error("external blocked");
 if(/^scoreboards-slim\/202612(?:16|17)\.json$/.test(url))await gate;
 try{const j=local(url);if(url==="scoreboards-slim/20261220.json")delete j.boards["esp.1"];return response(j)}catch{return {ok:false,status:404}}
};
const L=new Function("window","localStorage","fetch","Date",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},mock,FixedDate);
L.selectDay(day(17));let oldProgress=0;const old=L.loadDay(day(17),true,()=>oldProgress++);
await sleep(20);
L.selectDay(day(20));const t=Date.now();const selected=await L.loadDay(day(20),true,()=>{});
assert.ok(Date.now()-t<2500,"obsolete day blocked selected day");
assert.equal(selected.errors,0,JSON.stringify(selected.failed));
assert.ok(selected.matches.length>0);assert.ok(selected.matches.every(m=>new Date(m.date).getDate()===20));
assert.ok(requests.includes("scoreboards/20261220.json"),"missing compact league must recover from full published board");
assert.ok(!requests.some(u=>/^https?:/.test(u)),"future calendar should not need external provider for complete published snapshots");
const before=oldProgress;release();const abandoned=await old;
assert.equal(abandoned.cancelled,true);assert.equal(oldProgress,before);assert.equal(L.peekDay(day(17)),null,"cancelled partial data must not enter day cache");
L.selectDay(day(17));const revisit=await L.loadDay(day(17),true,()=>{});assert.ok(!revisit.cancelled);assert.equal(revisit.errors,0,JSON.stringify(revisit.failed));
const days=Array.from({length:30},(_,i)=>new FixedDate(clock+(i+1)*86400000));
for(const d of days){d.setHours(12,0,0,0);L.selectDay(d);const data=await L.loadDay(d,false,()=>{});assert.ok(!data.cancelled);assert.equal(data.errors,0,JSON.stringify({day:L.dkey(d),failed:data.failed}));assert.ok(data.matches.every(m=>new Date(m.date).toDateString()===d.toDateString()));}
console.log("RAPID_CALENDAR_NAVIGATION_PASS",JSON.stringify({days:days.length,obsoleteCancelled:true,fullSnapshotRecovery:true,externalRequests:requests.filter(u=>/^https?:/.test(u)).length}));
