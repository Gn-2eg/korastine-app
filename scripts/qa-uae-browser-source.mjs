import fs from "node:fs";import assert from "node:assert/strict";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8"),raw=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
const snapshot=raw.competitions.uae;
const fixed=Date.now(),RealDate=Date;
class TestDate extends RealDate{constructor(...args){super(...(args.length?args:[fixed]))}static now(){return fixed}}
async function load(mode){
 let direct=0,local=0;
 const fetcher=async url=>{
  if(url.includes("thesportsdb.com")&&url.includes("id=4678")){direct++;throw Error("429 CORS")}
  if(/^https?:/.test(url))throw Error("upstream blocked");
  if(url==="egypt-fixtures.json"){
   local++;
   if(mode==="missing")return {ok:false,status:503};
   const data=structuredClone(raw);
   if(mode==="expired")data.competitions.uae.at=fixed-8*86400000;
   return {ok:true,json:async()=>data};
  }
  try{return {ok:true,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404}}
 };
 const L=new Function("window","localStorage","fetch","Date",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetcher,TestDate);
 const days=mode==="good"?[...new Set(snapshot.matches.map(m=>L.dkey(new Date(m.date))))].filter(k=>Math.abs(Date.parse(k.slice(0,4)+"-"+k.slice(4,6)+"-"+k.slice(6,8)+"T12:00:00Z")-fixed)<=30*86400000):[L.dkey(new Date(fixed))];
 let matches=0;
 for(const day of days){
  const d=new Date(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6,8),12),r=await L.loadDay(d,false),rows=r.matches.filter(m=>m.comp==="uae");
  if(mode==="good"){
   const expected=snapshot.matches.filter(m=>L.dkey(new Date(m.date))===day);
   assert.equal(rows.length,expected.length,day+" UAE fixture loss");
   assert.equal(new Set(rows.map(m=>m.sourceId)).size,rows.length);
   for(const m of rows){const p=expected.find(x=>x.sourceId===m.sourceId);assert.ok(p);assert.equal(m.date,p.date);if(p.status==="ft"){assert.equal(m.status,"ft");assert.equal(m.hs,p.hs);assert.equal(m.as,p.as)}}
   assert.ok(!r.failed.includes("uae"),day+" UAE coverage failure");matches+=rows.length;
  }else{assert.ok(r.failed.includes("uae"),"missing or expired snapshot must report failure");assert.equal(rows.length,0)}
 }
 assert.equal(direct,0,"UAE browser requested rate-limited source");assert.ok(local>0);return {mode,days:days.length,matches,direct,local};
}
const good=await load("good");assert.ok(good.matches>0);
console.log("UAE_SOURCE_QA_PASS",JSON.stringify([good,await load("missing"),await load("expired")]));
