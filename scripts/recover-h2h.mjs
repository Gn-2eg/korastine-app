import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {mapping} from "./fetch-fotmob.mjs";
import {parseDirect} from "./enrich-h2h.mjs";
const id=v=>/^\d+$/.test(String(v||""))?String(v):"";
const pair=(h,a)=>[h,a].sort().join("|");
const codes=Object.fromEntries(Object.entries(mapping).map(([k,v])=>[String(v.id),k.startsWith("uefa.nations.")?"uefa.nations":k]));
export function teamRows(d,expected){
 if(id(d?.details?.id)!==expected||d.details.type!=="team"||!Array.isArray(d.fixtures?.allFixtures?.fixtures))throw Error("team identity or fixture schema");
 return d.fixtures.allFixtures.fixtures.filter(f=>id(f?.id)&&id(f?.home?.id)&&id(f?.away?.id)&&id(f.home.id)!==id(f.away.id)&&[id(f.home.id),id(f.away.id)].includes(expected)&&id(f?.tournament?.leagueId)&&Number.isFinite(Date.parse(f.status?.utcTime)));
}
export function teamHistory(rows,h,a,limit){
 const matches=[],labels={};for(const f of rows){
  const x=id(f.home?.id),y=id(f.away?.id),s=f.status||{},mid=id(f.id),date=Date.parse(s.utcTime),l=id(f.tournament?.leagueId);
  if(!x||!y||!mid||!l||pair(x,y)!==pair(h,a)||s.finished!==true||s.cancelled===true||s.awarded===true||s.started===false||!Number.isFinite(date)||date>=limit)continue;
  const m=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));if(!m||Number(m[1])>99||Number(m[2])>99)continue;
  if(Number(f.home.score)!==Number(m[1])||Number(f.away.score)!==Number(m[2]))continue;
  const code=codes[l]||"ext."+l;labels[code]=String(f.tournament.name||"بطولة أخرى").slice(0,100);matches.push([mid,date,x,y,+m[1],+m[2],code]);
 }return {matches,labels};
}
export function mergeRows(rows,h,a,limit){
 const seen=new Map(),bad=new Set();
 for(const r of rows){if(!Array.isArray(r)||r.length!==7||!id(r[0])||!Number.isFinite(r[1])||r[1]>=limit||pair(r[2],r[3])!==pair(h,a)||!r.slice(4,6).every(n=>Number.isInteger(n)&&n>=0&&n<=99)||!/^([a-z0-9]+\.)*[a-z0-9]+$/.test(r[6]))continue;
 const old=seen.get(r[0]);if(old&&old.slice(1,6).join("|")!==r.slice(1,6).join("|"))bad.add(r[0]);else if(!old)seen.set(r[0],r)}
 return [...seen.values()].filter(r=>!bad.has(r[0])).sort((x,y)=>y[1]-x[1]).slice(0,5);
}
export function translateRows(rows,h,a,home,away){
 if(![h,a,home,away].every(v=>id(v))||h===a||home===away)throw Error("invalid identity mapping");
 return rows.map(r=>{if(pair(r[2],r[3])!==pair(h,a))throw Error("wrong pair");return [r[0],r[1],r[2]===h?home:away,r[3]===h?home:away,r[4],r[5],r[6]]});
}
async function read(url){
 const r=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(10000),redirect:"error"});if(!r.ok)throw Error("HTTP "+r.status);if(!(r.headers.get("content-type")||"").includes("json"))throw Error("invalid content");return r.json();
}
export async function recover(path){
 const report=JSON.parse(fs.readFileSync(path,"utf8")),now=Date.now(),targets=report.targets.filter(x=>x.count===0);
 const anchors=new Map(),groups=new Map(),teamCache=new Map(),detailCache=new Map();
 const outcome={targets:targets.length,requests:0,validated:0,recovered:0,noHistory:0,noIdentity:0,unavailable:0,existing:0},remaining=[];
 for(const [comp,info] of Object.entries(mapping)){
  let seasons=[];try{seasons=JSON.parse(fs.readFileSync("h2h-cache/"+comp+".json","utf8"))}catch{}
  for(const season of seasons)for(const f of season.fixtures||[]){
   if(!Array.isArray(f)||f.length!==4||!id(f[0])||!id(f[2])||!id(f[3])||!Number.isFinite(f[1]))continue;
   const k=pair(String(f[2]),String(f[3])),arr=anchors.get(k)||[];if(!arr.some(x=>x.id===String(f[0])))arr.push({id:String(f[0]),date:f[1],h:String(f[2]),a:String(f[3]),leagueId:info.id});anchors.set(k,arr);
  }
 }
 for(const c of report.competitions){const f="provider-data/h2h-pairs."+c.competition+".json";try{groups.set(c.competition,JSON.parse(fs.readFileSync(f,"utf8")))}catch{groups.set(c.competition,{version:1,competition:c.competition,entries:{}})}}
 const budget=Number(process.env.KS_H2H_RESIDUAL_LIMIT||450);
 async function cached(cache,key,fn){if(!cache.has(key)){if(outcome.requests>=budget)return {ok:false,error:"request budget"};outcome.requests++;cache.set(key,Promise.resolve().then(fn).then(data=>({ok:true,data}),e=>({ok:false,error:e.message})))}return cache.get(key)}
 const team=h=>cached(teamCache,h,async()=>teamRows(await read("https://www.fotmob.com/api/data/teams?id="+h),h));
 let i=0;
 async function job(m){
  const group=groups.get(m.comp);if(!group||!m.key)return;
  const h=id(m.providerHomeId),a=id(m.providerAwayId),old=group.entries[m.key];
  if(old?.matches?.length){outcome.existing++;return}
  if(!h||!a||h===a){outcome.noIdentity++;remaining.push({key:m.key,comp:m.comp,home:m.home,away:m.away,reason:"identity not verified"});return}
  // Never infer first-ever meetings from an incomplete archive.
  const eh=m.source==="espn"?id(m.homeId):h,ea=m.source==="espn"?id(m.awayId):a;
  if(!eh||!ea||eh===ea){outcome.noIdentity++;return}
  const k=pair(h,a),limit=Math.min(m.date,now),options=(anchors.get(k)||[]).slice(),labels={};let rows=[],verified=false;
  // A team-specific list may supply matches outside the tracked league set.
  const ts=await Promise.all([team(h),team(a)]);
  for(const t of ts){if(!t.ok)continue;verified=true;const r=teamHistory(t.data,h,a,limit);rows.push(...r.matches);Object.assign(labels,r.labels);
   for(const f of t.data){const x=id(f.home.id),y=id(f.away.id);if(pair(x,y)!==k)continue;const mid=id(f.id),date=Date.parse(f.status.utcTime);if(!options.some(x=>x.id===mid))options.push({id:mid,date,h:x,a:y,leagueId:id(f.tournament.leagueId)})}
  }
  // Prefer the exact event, then nearest verified pair. A later anchor can expose older meetings.
  options.sort((x,y)=>(m.fotmobId&&x.id===String(m.fotmobId)?-1:m.fotmobId&&y.id===String(m.fotmobId)?1:Math.abs(x.date-m.date)-Math.abs(y.date-m.date)));
  for(const anchor of options.slice(0,3)){
   if(mergeRows(rows,h,a,limit).length>=5)break;
   const r=await cached(detailCache,anchor.id,async()=>parseDirect(await read("https://www.fotmob.com/api/data/matchDetails?matchId="+anchor.id),anchor,now));
   if(r.ok){verified=true;rows.push(...r.data.matches);Object.assign(labels,r.data.labels)}
  }
  rows=mergeRows(rows,h,a,limit);
  if(!rows.length){const reason=verified?"no earlier result found in checked records":"source unavailable";if(verified)outcome.noHistory++;else outcome.unavailable++;remaining.push({key:m.key,comp:m.comp,home:m.home,away:m.away,reason});return}
  // The audit's primary selector has already uniquely matched the provider team identities.
  // Translate the verified historical pair into the current fixture namespace, not mixed source IDs.
  const translated=translateRows(rows,h,a,eh,ea);
  group.entries[m.key]={source:m.source,date:m.date,home:m.home,away:m.away,homeId:eh,awayId:ea,at:now,matches:translated,labels,verifiedPair:{homeId:h,awayId:a,method:"matched-team-history"}};
  outcome.validated++;outcome.recovered++;
 }
 await Promise.all(Array.from({length:4},async()=>{while(i<targets.length)await job(targets[i++])}));
 for(const [c,g] of groups){const f="provider-data/h2h-pairs."+c+".json";fs.writeFileSync(f+".tmp",JSON.stringify(g)+"\n");fs.renameSync(f+".tmp",f)}
 fs.writeFileSync("h2h-residual-report.json",JSON.stringify({at:new Date(now).toISOString(),outcome,remaining},null,2)+"\n");
 console.log("H2H_RESIDUAL",JSON.stringify(outcome));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await recover(process.argv[2]||"h2h-residual-targets.json");
