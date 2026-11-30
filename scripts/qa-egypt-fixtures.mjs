import assert from "node:assert/strict";
import fs from "node:fs";
import {normalizeEgypt} from "./fetch-egypt-fixtures.mjs";
process.env.TZ="Africa/Cairo";
const source=fs.readFileSync("live.js","utf8");
const now=Date.parse("2026-11-30T07:00Z"),sample={details:{id:10270,country:"EGY",name:"League Cup",selectedSeason:"2026/2027",latestSeason:"2026/2027"},fixtures:{allMatches:[{id:"6019556",home:{id:"687954",name:"National Bank"},away:{id:"205189",name:"Smouha SC"},status:{utcTime:"2026-12-01T15:00:00Z",started:false,finished:false,cancelled:false}}]}};
assert.equal(normalizeEgypt(sample,"egylc",now).matches[0].home,"National Bank of Egypt");
assert.throws(()=>normalizeEgypt(sample,"egy",now));
const dataset=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
const cup=dataset.competitions.egylc.matches.filter(m=>new Date(m.date).toISOString().slice(0,10)==="2026-12-01");
assert.ok(cup.some(m=>m.fotmobId==="6019556"&&m.date===Date.parse("2026-12-01T15:00Z")));
assert.ok(cup.some(m=>m.fotmobId==="6019557"&&m.date===Date.parse("2026-12-01T18:00Z")));
const win={},store={getItem:()=>null,setItem:()=>{}};
const fetcher=async url=>{if(url.startsWith("https:"))throw Error("external blocked in test");try{return {ok:true,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404,json:async()=>null}}};
const L=new Function("window","localStorage","fetch",source+";return window.KS_LIVE")(win,store,fetcher);
for(const [day,comp,min] of [[1,"egylc",2],[22,"egy",1],[23,"egy",1],[24,"egy",1],[26,"eng.1",7],[29,"eng.1",3],[30,"eng.1",7]]){const date=new Date(2026,11,day,12),result=await L.loadDay(date,false);const rows=result.matches.filter(m=>m.comp===comp);assert.ok(rows.length>=min,"missing "+comp+" December "+day+" "+rows.length);assert.equal(new Set(rows.map(m=>[m.home,m.away,m.date].join("|"))).size,rows.length);console.log("FIXTURE COVERAGE PASS",day,comp,rows.length)}
console.log("EGYPT FIXTURE COVERAGE QA PASS");
