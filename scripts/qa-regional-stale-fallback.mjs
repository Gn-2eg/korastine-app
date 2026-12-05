import assert from "node:assert/strict";
import fs from "node:fs";
const src=fs.readFileSync("live.js","utf8");
const L=new Function("window","localStorage",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const now=Date.parse("2026-12-04T00:00:00Z"),h=3600000,day=24*h;
const f=now-day,end=now+day;
const row=(id,date,status,hs=null,as=null)=>({comp:"uae",source:"fotmob",sourceId:"fotmob:"+id,fotmobId:id,home:"Test Home "+id,away:"Test Away "+id,date,status,hs,as,minute:"57",goalIds:["x"]});
const original=[row("1",now-h,"upcoming"),row("2",now-2*h,"live",2,1),row("3",now-5*h,"ft",3,2),row("4",now+4*h,"upcoming")];
const old={at:now-3*day,matches:original};
const rows=L.regionalFallbackForQA(old,"uae",f,end,now);
assert.equal(rows.length,4);
assert.equal(rows.ksStale,true);
for(const x of rows.slice(0,2)){assert.equal(x.status,"unverified");assert.ok(Number.isNaN(x.hs)&&Number.isNaN(x.as));assert.equal(x.minute,"");assert.equal(x.goalIds,null)}
// A result observed before kickoff is impossible and must never be trusted.
assert.equal(rows[2].status,"unverified");assert.ok(Number.isNaN(rows[2].hs)&&Number.isNaN(rows[2].as));
const verifiedFinal=L.regionalFallbackForQA({at:now-3*day,matches:[row("5",now-4*day,"ft",3,2)]},"uae",now-5*day,now-3*day,now);
assert.equal(verifiedFinal[0].status,"ft");assert.equal(verifiedFinal[0].hs,3);assert.equal(verifiedFinal[0].as,2);assert.equal(verifiedFinal[0].ksStale,false);
assert.equal(rows[3].status,"upcoming");
const samePair=original.map(m=>({...m,home:"Al-Wahda",away:"Al-Wasl"}));
assert.equal(L.regionalFallbackForQA({...old,matches:samePair},"uae",f,end,now).length,4,"distinct provider IDs must not be collapsed by same-team heuristic");assert.equal(original[1].status,"live");
assert.equal(L.statusLabel("unverified"),"الحالة غير مؤكدة");
assert.equal(L.regionalFallbackForQA({...old,at:now-8*day},"uae",f,end,now),null);
assert.equal(L.regionalFallbackForQA({...old,at:now+5*60000},"uae",f,end,now),null);
assert.equal(L.regionalFallbackForQA({...old,matches:[]},"uae",f,end,now).ksIncomplete,true);
const saved=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8")).competitions.uae;
const dec3Start=Date.parse("2026-12-02T22:00:00Z"),dec3End=Date.parse("2026-12-03T22:00:00Z");
const realNow=saved.at+2*h;
const real=L.regionalFallbackForQA(saved,"uae",dec3Start,dec3End,realNow);
assert.ok(real&&real.length>=2);
assert.equal(new Set(real.map(m=>m.sourceId)).size,real.length);
assert.ok(real.every(m=>m.status!=="live"));
for(const m of real){const valid=m.status==="ft"&&m.date<=saved.at&&Number.isFinite(m.hs)&&Number.isFinite(m.as);assert.equal(m.ksStale,!valid,"confirmed finals stay valid; unresolved old observations stay stale");}
console.log("REGIONAL_STALE_FALLBACK_PASS",JSON.stringify({actualRows:real.length,fixtures:real.map(m=>({id:m.sourceId,home:m.home,away:m.away,status:m.status})),expiryDays:7,protectedResults:true}));
