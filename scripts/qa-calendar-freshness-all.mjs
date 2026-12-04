import fs from "node:fs";import assert from "node:assert/strict";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8").replace("if(q.v.ksStale)stale=true;","if(q.v.ksStale){stale=true;console.log(\"STALE_COMP\",l,a.id,JSON.stringify({cached:true,observedAt:q.v.ksObservedAt||null,rows:q.v.length}));}").replace("if(v.ksStale)stale=true;","if(v.ksStale){stale=true;console.log(\"STALE_COMP\",l,a.id,JSON.stringify({coverage:!!v.ksCoverageStale,observedAt:v.ksObservedAt||null,rows:v.length,staleRows:v.filter(m=>m.ksStale).length}));}");
const requests={external:0,local:0};
const fetchLocal=async url=>{if(/^https?:/.test(url)){requests.external++;throw Error("external blocked in snapshot audit")}requests.local++;try{return {ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404,json:async()=>null}}};
const L=new Function("window","localStorage","fetch",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetchLocal);
const days=[];const now=new Date();
for(let offset=-30;offset<=30;offset++){
 const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);
 const r=await L.loadDay(d,false);const staleRows=r.matches.filter(m=>m.ksStale);
 const out={day:L.dkey(d),offset,rows:r.matches.length,stale:!!r.stale,errors:r.errors||0,failed:r.failed||[],observedAt:r.at||null,staleRows:staleRows.map(m=>({comp:m.comp,id:m.eid||m.sourceId,status:m.status,observedAt:m.ksBoardAt||null})),unverified:r.matches.filter(m=>m.status==="unverified").length,coverageFlag:!!r.stale&&!staleRows.length};
 days.push(out);console.log("CALENDAR_FRESHNESS_DAY",JSON.stringify(out));
}
const summary={days:days.length,staleDays:days.filter(d=>d.stale).length,daysWithErrors:days.filter(d=>d.errors).length,staleRows:days.reduce((n,d)=>n+d.staleRows.length,0),unverified:days.reduce((n,d)=>n+d.unverified,0),coverageOnlyDays:days.filter(d=>d.coverageFlag).map(d=>d.day),requests};
const report={generatedAt:new Date().toISOString(),scope:"61-day actual local snapshot consumer; upstream blocked intentionally; not a live-feed availability test",summary,days};
fs.writeFileSync(process.argv[2]||"calendar-freshness-report.json",JSON.stringify(report,null,2)+"\n");
console.log("CALENDAR_FRESHNESS_SUMMARY",JSON.stringify(summary));assert.equal(days.length,61);
if(process.env.KS_FRESHNESS_GATE==="1"&&days.some(d=>d.stale||d.errors||d.unverified))process.exitCode=1;
