import fs from "node:fs";import assert from "node:assert/strict";
const source=fs.readFileSync("live.js","utf8"), now=Date.parse("2026-12-05T10:00:00Z"), RealDate=Date;
class FixedDate extends RealDate{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
async function scenario({age,offline=false,day="20261206"}) {
 let direct=0;
 const board={at:now-age,events:[]};
 const fetcher=async url=>{
   if(String(url).includes("site.api.espn.com")&&String(url).includes("/scoreboard")){direct++;if(offline)throw Error("upstream unavailable");return {ok:true,json:async()=>({events:[{id:"fresh-observation"}]})}}
   if(String(url).includes("scoreboards"))return {ok:true,json:async()=>({day,boards:{"eng.1":board}})};
   return {ok:false,status:404};
 };
 const L=new Function("window","localStorage","fetch","Date",source+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetcher,FixedDate);
 const r=await L.boardForQA("eng.1",day);
 return {r,direct};
}
const hr=3600000;
const fresh=await scenario({age:hr});assert.equal(fresh.direct,0);assert.equal(fresh.r.ksStale,false);
const expired=await scenario({age:7*hr});assert.equal(expired.direct,1);assert.equal(expired.r.ksBoardAt,now);assert.equal(expired.r.events[0].id,"fresh-observation");
const unavailable=await scenario({age:7*hr,offline:true});assert.equal(unavailable.direct,1);assert.equal(unavailable.r.ksStale,true);assert.equal(unavailable.r.at,now-7*hr);
const recentToday=await scenario({age:hr/4,day:"20261205"});assert.equal(recentToday.direct,0);assert.equal(recentToday.r.ksStale,false);
console.log("STALE_FUTURE_REFRESH_PASS",JSON.stringify({freshRequests:fresh.direct,expiredRequests:expired.direct,retainsHonestStaleState:unavailable.r.ksStale,todayRequests:recentToday.direct}));
