import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {mapping} from "./fetch-fotmob.mjs";
const id=v=>/^\d+$/.test(String(v||""))?String(v):"";
export function normalizeMomentum(raw,anchor,now=Date.now()){
 const g=raw?.general,s=raw?.header?.status,teams=raw?.header?.teams,points=raw?.content?.momentum?.main?.data,date=Date.parse(g?.matchTimeUTC);
 if(id(g?.matchId)!==anchor.id||!Number.isFinite(date)||Math.abs(date-anchor.date)>300000||id(g.homeTeam?.id)!==anchor.h||id(g.awayTeam?.id)!==anchor.a||id(teams?.[0]?.id)!==anchor.h||id(teams?.[1]?.id)!==anchor.a||!Array.isArray(points)||points.length<3||points.length>250||s?.started!==true||s.cancelled===true||s.awarded===true)throw Error("unverified or unavailable momentum");
 if(!anchor.leagues.includes(String(g.leagueId)))throw Error("competition identity mismatch");
 if(typeof g.homeTeam.name!=="string"||typeof g.awayTeam.name!=="string")throw Error("missing teams");
 const seen=new Set(),rows=[];
 for(const p of points){if(!Number.isFinite(p?.minute)||p.minute<0||p.minute>130||!Number.isFinite(p.value)||Math.abs(p.value)>100||seen.has(p.minute))throw Error("invalid momentum reading");seen.add(p.minute);rows.push([p.minute,p.value])}
 rows.sort((a,b)=>a[0]-b[0]);
 return {id:anchor.id,date,homeId:anchor.h,awayId:anchor.a,home:g.homeTeam.name,away:g.awayTeam.name,status:s.finished===true?"ft":"live",at:now,points:rows};
}
export async function refresh(){
 const now=Date.now(),past=now-30*86400000,near=now+5*60000,groups={},anchors=new Map(),report={requests:0,verified:0,unavailable:0,reused:0,skipped:0};
 for(const [comp,info] of Object.entries(mapping)){
  const k=comp.startsWith("uefa.nations.")?"uefa.nations":comp;
  let d;try{d=JSON.parse(fs.readFileSync("provider-data/h2h."+k+".json","utf8"))}catch{continue}
  // Only rows in the actual competition cache, not inferred cross-competition pair IDs.
  let seasons=[];try{seasons=JSON.parse(fs.readFileSync("h2h-cache/"+comp+".json","utf8"))}catch{}
  for(const season of seasons)for(const f of season.fixtures||[]){if(!Array.isArray(f)||f.length!==4||!id(f[0])||!id(f[2])||!id(f[3])||f[1]<past||f[1]>near)continue;const a={id:id(f[0]),date:f[1],h:id(f[2]),a:id(f[3]),comp:k,leagues:[String(info.id)]};anchors.set(k+"|"+a.id,a)}
  if(!groups[k]){let prior;try{prior=JSON.parse(fs.readFileSync("provider-data/momentum."+k+".json","utf8"))}catch{}groups[k]={version:1,competition:k,matches:(prior?.competition===k&&Array.isArray(prior.matches)?prior.matches:[]).filter(m=>m.date>=past),checks:prior?.checks||{}}}
 }
 // Regional live fixtures have explicit verified identifiers.
 try{const regional=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));for(const [comp,c] of Object.entries(regional.competitions)){if(!mapping[comp]||!groups[comp])continue;for(const m of c.matches||[]){if(!id(m.fotmobId)||!id(m.providerHomeId)||!id(m.providerAwayId)||m.date<past||m.date>near)continue;const key=comp+"|"+m.fotmobId;if(!anchors.has(key))anchors.set(key,{id:id(m.fotmobId),date:m.date,h:id(m.providerHomeId),a:id(m.providerAwayId),comp,leagues:[String(mapping[comp].id)]})}}}catch{}
 const all=[...anchors.values()].sort((a,b)=>Math.abs(a.date-now)-Math.abs(b.date-now));const limit=Number(process.env.KS_MOMENTUM_LIMIT||160);let cursor=0;
 async function work(){
  while(cursor<all.length){const a=all[cursor++],g=groups[a.comp];if(!g)continue;const old=g.matches.find(m=>m.id===a.id&&m.date===a.date&&m.homeId===a.h&&m.awayId===a.a);
   if(old?.status==="ft"){report.reused++;continue}
   const last=g.checks[a.id];if(last&&now-last.at<(a.date>now-4*3600000?8*60000:24*3600000)){report.skipped++;continue}
   if(report.requests>=limit)continue;report.requests++;
   try{const r=await fetch("https://www.fotmob.com/api/data/matchDetails?matchId="+a.id,{headers:{accept:"application/json"},signal:AbortSignal.timeout(10000),redirect:"error"});if(!r.ok||!(r.headers.get("content-type")||"").includes("json"))throw Error("unavailable response");const d=await r.json(),m=normalizeMomentum(d,a,now);if(!old||m.points.length>=old.points.length||m.status==="ft"){g.matches=g.matches.filter(x=>x.id!==a.id);g.matches.push(m)}g.checks[a.id]={at:now,status:"available"};report.verified++}
   catch(e){g.checks[a.id]={at:now,status:"unavailable"};report.unavailable++}
  }
 }
 await Promise.all(Array.from({length:3},work));
 for(const [comp,g] of Object.entries(groups)){g.matches.sort((a,b)=>b.date-a.date);g.checks=Object.fromEntries(Object.entries(g.checks).filter(([k,v])=>v&&now-v.at<7*86400000));const file="provider-data/momentum."+comp+".json";fs.writeFileSync(file+".tmp",JSON.stringify(g)+"\n");fs.renameSync(file+".tmp",file)}
 console.log("MOMENTUM_REFRESH",JSON.stringify({...report,competitions:Object.keys(groups).length,snapshots:Object.values(groups).reduce((n,g)=>n+g.matches.length,0)}));
 if(!Object.values(groups).some(g=>g.matches.length))throw Error("no real momentum data");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
