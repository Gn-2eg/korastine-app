import fs from "node:fs";import assert from "node:assert/strict";
import {plannerMaxAgeMs,GATE_SLACK_MS} from "./freshness-refresh-plan.mjs";
process.env.TZ="Africa/Cairo";
const src=fs.readFileSync("live.js","utf8");
const requests={external:0,local:0};
const fetchLocal=async url=>{if(/^https?:/.test(url)){requests.external++;throw Error("external blocked in snapshot audit")}requests.local++;try{return {ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404,json:async()=>null}}};
const L=new Function("window","localStorage","fetch",src+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}},fetchLocal);
// Publication times of the feeds that stamp their own payload. A row from one of these is only
// allowed to pass while stale when its feed has published nothing since the row was observed,
// so the row is old because the upstream went quiet, not because we failed to fetch it.
const feedAt=()=>{const out={};
 try{const f=JSON.parse(fs.readFileSync("fixtures.json","utf8"));if(f.updatedAt)out.curva=Date.parse(f.updatedAt)}catch{}
 try{const e=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));for(const [k,v] of Object.entries(e.competitions||{}))if(v&&v.at)out["fotmob:"+k]=v.at}catch{}
 return out};
const feeds=feedAt();
const feedPublishedAt=m=>m.source==="curva"?feeds.curva:null;
const days=[];const now=new Date();const nowMs=now.getTime();const letThrough=[];
for(let offset=-30;offset<=30;offset++){
 const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);
 const r=await L.loadDay(d,false);const staleRows=r.matches.filter(m=>m.ksStale);
 // A row only counts against the gate once its observation is older than the cadence the
 // planner itself promises for that day, plus a small slack. The tolerance is derived from
 // the planner's exported constants, so the gate can never demand freshness the planner
 // never schedules. Today's and tomorrow's boards keep the tight near-day cadence.
 const maxAgeMs=plannerMaxAgeMs(offset)+GATE_SLACK_MS;
 const rowInfo=m=>({comp:m.comp,id:m.eid||m.sourceId,status:m.status,source:m.source||null,kickoff:m.date||null,observedAt:m.ksBoardAt||null,ageMs:nowMs-(Number(m.ksBoardAt)||0)});
 const overdue=staleRows.filter(m=>{const at=Number(m.ksBoardAt)||0;return !(at>0)||nowMs-at>maxAgeMs});
 // Pre-match metadata may pass while its own upstream is quiet: kickoff still ahead, so there is
 // no score to show as fresh, and the feed that owns the row has published nothing newer.
 const exempt=m=>{const at=Number(m.ksBoardAt)||0;const pub=feedPublishedAt(m);
  return Number(m.date)>nowMs&&pub!=null&&pub<=at+60000};
 const passedRows=overdue.filter(exempt);passedRows.forEach(m=>letThrough.push(Object.assign(rowInfo(m),{upstreamPublishedAt:feedPublishedAt(m),maxAgeMs})));
 const overdueRows=overdue.filter(m=>!exempt(m));
 const out={day:L.dkey(d),offset,rows:r.matches.length,stale:!!r.stale,errors:r.errors||0,failed:r.failed||[],observedAt:r.at||null,maxAgeMs,staleRows:staleRows.map(rowInfo),overdueRows:overdueRows.map(rowInfo),preMatchStaleRows:passedRows.map(rowInfo),unverified:r.matches.filter(m=>m.status==="unverified").length,coverageFlag:!!r.stale&&!staleRows.length};
 days.push(out);console.log("CALENDAR_FRESHNESS_DAY",JSON.stringify(out));
}
const summary={days:days.length,staleDays:days.filter(d=>d.stale).length,daysWithErrors:days.filter(d=>d.errors).length,staleRows:days.reduce((n,d)=>n+d.staleRows.length,0),overdueRows:days.reduce((n,d)=>n+d.overdueRows.length,0),preMatchStaleRows:letThrough.length,preMatchStaleIds:letThrough.map(m=>m.id),unverified:days.reduce((n,d)=>n+d.unverified,0),coverageOnlyDays:days.filter(d=>d.coverageFlag).map(d=>d.day),requests};
const report={generatedAt:new Date().toISOString(),scope:"61-day actual local snapshot consumer; upstream blocked intentionally; not a live-feed availability test",summary,days};
fs.writeFileSync(process.argv[2]||"calendar-freshness-report.json",JSON.stringify(report,null,2)+"\n");
console.log("CALENDAR_FRESHNESS_PREMETCH_STALE",JSON.stringify({count:letThrough.length,rows:letThrough}));
console.log("CALENDAR_FRESHNESS_SUMMARY",JSON.stringify(summary));assert.equal(days.length,61);
const failing=days.filter(d=>d.errors||d.unverified||d.coverageFlag||d.overdueRows.length);
if(process.env.KS_FRESHNESS_GATE==="1"&&failing.length)process.exitCode=1;
