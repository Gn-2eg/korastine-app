import fs from "node:fs";import assert from "node:assert/strict";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8"),storage={getItem:()=>null,setItem:()=>{}},window={};let direct=0;
const mockFetch=async url=>{if(url.includes("espn.com")){direct++;throw Error("direct blocked")}if(url.startsWith("https:"))throw Error("external blocked");try{const data=JSON.parse(fs.readFileSync(url,"utf8"));return {ok:true,status:200,json:async()=>data}}catch{return {ok:false,status:404,json:async()=>null}}};
const L=new Function("window","localStorage","fetch",src+";return window.KS_LIVE")(window,storage,mockFetch),espn=new Set(L.COMPS.filter(c=>!c.src).map(c=>c.id));
const now=new Date();let matches=0,nonEmpty=0;
for(let offset=-30;offset<=30;offset++){
 const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);const f=new Date(d);f.setHours(0,0,0,0);const h=new Date(f);h.setDate(h.getDate()+1);
 const r=await L.loadDay(d,false);assert.ok(!r.failed.some(id=>espn.has(id)),L.dkey(d)+" ESPN coverage "+r.failed.join(","));
 for(const m of r.matches)assert.ok(m.date>=+f&&m.date<+h,"wrong date "+L.dkey(d));
 const count=r.matches.filter(m=>m.source==="espn").length;matches+=count;if(count)nonEmpty++;console.log("CALENDAR_DAY",L.dkey(d),count);
}
assert.ok(matches>0);console.log("FULL CALENDAR QA PASS",JSON.stringify({days:61,matches,nonEmpty,directAttempts:direct}));
