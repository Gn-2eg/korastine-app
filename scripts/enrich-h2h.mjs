import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {mapping} from "./fetch-fotmob.mjs";
const id=v=>/^\d+$/.test(String(v||""))?String(v):"";
const pair=(a,b)=>[String(a),String(b)].sort().join("|");
const num=v=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=99?v:typeof v==="string"&&/^\d+$/.test(v)&&Number(v)<=99?Number(v):null;
const safeLabel=v=>typeof v==="string"?v.replace(/[\u0000-\u001f]/g,"").trim().slice(0,100):"";
const leagueCodes=Object.fromEntries(Object.entries(mapping).map(([k,v])=>[String(v.id),k.startsWith("uefa.nations.")?"uefa.nations":k]));
const finished=s=>s?.completed===true&&s.state==="post"&&/^STATUS_(FULL_TIME|FINAL|FINAL_AET|FINAL_PEN|AFTER_EXTRA_TIME|FINAL_PENALTIES)$/.test(s.name);
function clean(rows,now){
 const by=new Map(),bad=new Set();for(const r of rows){if(!id(r[0])||!Number.isFinite(r[1])||r[1]>=now||!id(r[2])||!id(r[3])||r[2]===r[3]||num(r[4])===null||num(r[5])===null)continue;const old=by.get(r[0]);if(old&&old.slice(1,6).join("|")!==r.slice(1,6).join("|"))bad.add(r[0]);else if(!old)by.set(r[0],r)}
 return [...by.values()].filter(r=>!bad.has(r[0])).sort((a,b)=>b[1]-a[1]).slice(0,100);
}
export function parseDirect(d,anchor,now=Date.now()){
 const g=d?.general,h=d?.content?.h2h;
 if(id(g?.matchId)!==anchor.id||String(g?.leagueId)!==String(anchor.leagueId)||id(g?.homeTeam?.id)!==anchor.h||id(g?.awayTeam?.id)!==anchor.a||Math.abs(Date.parse(g?.matchTimeUTC)-anchor.date)>300000||!Number.isFinite(Date.parse(g?.matchTimeUTC))||!Array.isArray(h?.matches))throw Error("unverified pair response");
 const labels={},rows=[];for(const m of h.matches){
  const x=id(m?.home?.id),y=id(m?.away?.id),s=m?.status,mid=id(String(m?.matchUrl||"").split("#").pop()),date=Date.parse(s?.utcTime),l=id(m?.league?.id);
  if(pair(x,y)!==pair(anchor.h,anchor.a)||!x||!y||mid===anchor.id||!l||s?.finished!==true||s.cancelled===true||s.awarded===true||s.started===false||!Number.isFinite(date)||date>=now)continue;
  const sc=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));if(!sc||num(sc[1])===null||num(sc[2])===null)continue;
  const code=leagueCodes[l]||"ext."+l;labels[code]=safeLabel(m.league.name)||"بطولة أخرى";rows.push([mid,date,x,y,Number(sc[1]),Number(sc[2]),code]);
 }
 return {matches:clean(rows,now),labels};
}
export function parseEspn(d,m,now=Date.now()){
 const h=d?.header,c=h?.competitions?.[0],cs=c?.competitors||[],home=cs.find(x=>x.homeAway==="home"),away=cs.find(x=>x.homeAway==="away"),hi=id(home?.team?.id),ai=id(away?.team?.id);
 if(id(h?.id||c?.id)!==id(m.eid)||!hi||!ai||hi!==id(m.homeId)||ai!==id(m.awayId)||!Number.isFinite(Date.parse(c?.date))||Math.abs(Date.parse(c.date)-m.date)>300000)throw Error("unverified event identity");
 const series=(Array.isArray(d.seasonseries)?d.seasonseries:[]).filter(x=>x?.type==="head-to-head"&&Array.isArray(x.events));
 if(!series.length)throw Error("no verified history section");
 const rows=[],labels={};for(const e of series.flatMap(x=>x.events)){
  const h=e.competitors?.find(x=>x.homeAway==="home"),a=e.competitors?.find(x=>x.homeAway==="away"),x=id(h?.team?.id),y=id(a?.team?.id),mid=id(e.id),date=Date.parse(e.date),hs=num(h?.score),as=num(a?.score);
  if(!x||!y||pair(x,y)!==pair(hi,ai)||mid===id(m.eid)||!finished(e.statusType)||e.status!=="post"||!Number.isFinite(date)||date>=now||hs===null||as===null)continue;
  const raw=(e.links||[]).map(l=>String(l.href||"").match(/[?&]leagueAbbrev=([a-z0-9.]+)(?:&|$)/)?.[1]).find(Boolean),league=id(String(e.uid||"").match(/~l:(\d+)~/)?.[1]),code=raw||("ext."+(league||"0"));
  labels[code]=safeLabel(e.competitionName)||"بطولة أخرى";rows.push([mid,date,x,y,hs,as,code]);
 }
 return {matches:clean(rows,now),labels};
}
async function read(url){const r=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok)throw Error("HTTP "+r.status);if(!(r.headers.get("content-type")||"").includes("json"))throw Error("not JSON");return r.json()}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
export async function enrich(reportPath="h2h-before.json"){
 const now=Date.now(),report=JSON.parse(fs.readFileSync(reportPath,"utf8")),targets=Array.isArray(report.targets)?report.targets:[];
 const byComp={},anchors=new Map(),cache=new Map(),outcome={requests:0,validated:0,nonempty:0,empty:0,failed:0,noAnchor:0,cached:0,limited:0},errors=[];
 for(const [comp,info] of Object.entries(mapping)){
  let seasons=[];try{seasons=JSON.parse(fs.readFileSync("h2h-cache/"+comp+".json","utf8"))}catch{}
  for(const s of seasons)for(const f of s.fixtures||[]){
   if(!Array.isArray(f)||f.length!==4||!id(f[0])||!id(f[2])||!id(f[3])||!Number.isFinite(f[1]))continue;
   const k=pair(f[2],f[3]),a={id:String(f[0]),date:f[1],h:String(f[2]),a:String(f[3]),leagueId:info.id};
   let arr=anchors.get(k);if(!arr)anchors.set(k,arr=[]);if(!arr.some(v=>v.id===a.id))arr.push(a);
  }
 }
 for(const c of report.competitions.map(x=>x.competition)){
  let prev;try{prev=JSON.parse(fs.readFileSync("provider-data/h2h-pairs."+c+".json","utf8"))}catch{}
  byComp[c]={version:1,competition:c,entries:prev?.version===1&&prev.competition===c&&prev.entries?Object.fromEntries(Object.entries(prev.entries).filter(([k,e])=>Number.isFinite(e.date)&&Math.abs(e.date-now)<100*86400000)):{}};
 }
 // Missing matches first, then partial histories. Never discard an older validated row on request failure.
 targets.sort((a,b)=>a.count-b.count||Math.abs(a.date-now)-Math.abs(b.date-now));
 const espnOnly=process.env.KS_H2H_ESPN_ONLY==="1",max=Math.min(1000,Math.max(0,Number(process.env.KS_H2H_REQUEST_LIMIT||1000)));let next=0,refused=false;
 async function job(m){
  if(refused&&espnOnly){outcome.limited++;return}
  const group=byComp[m.comp];if(!group||!m.key||!Number.isFinite(m.date))return;
  const old=group.entries[m.key];if(old&&old.date===m.date&&now-old.at<(old.matches.length?86400000:7*86400000)){outcome.cached++;return}
  let anchor=null,url,key,h,a,mode;
  if(m.source==="espn"&&id(m.eid)&&id(m.homeId)&&id(m.awayId)&&/^[a-z0-9.]+$/.test(m.comp)){
   h=id(m.homeId);a=id(m.awayId);mode="espn";key="espn:"+m.comp+":"+m.eid;url="https://site.api.espn.com/apis/site/v2/sports/soccer/"+m.comp+"/summary?event="+id(m.eid);
  }else{
   if(espnOnly){outcome.noAnchor++;return}
   h=id(m.providerHomeId);a=id(m.providerAwayId);if(!h||!a||h===a){outcome.noAnchor++;return}
   const candidates=(anchors.get(pair(h,a))||[]).slice().sort((x,y)=>Math.abs(x.date-m.date)-Math.abs(y.date-m.date));
   anchor=candidates.find(x=>m.fotmobId&&x.id===String(m.fotmobId))||candidates[0];
   if(!anchor&&id(m.fotmobId)&&mapping[m.comp])anchor={id:id(m.fotmobId),date:m.date,h,a,leagueId:mapping[m.comp].id};
   if(!anchor){outcome.noAnchor++;return}
   mode="direct";key="direct:"+anchor.id;url="https://www.fotmob.com/api/data/matchDetails?matchId="+anchor.id;
  }
  try{
   let p=cache.get(key);if(!p){if(outcome.requests>=max){outcome.limited++;return}outcome.requests++;p=read(url).then(d=>({ok:true,data:mode==="espn"?parseEspn(d,m,now):parseDirect(d,anchor,now)})).catch(e=>({ok:false,error:e.message}));cache.set(key,p);await pause(100)}
   const result=await p;if(!result.ok)throw Error(result.error);const parsed=result.data;
   const rows=parsed.matches.filter(r=>pair(r[2],r[3])===pair(h,a)&&r[1]<Math.min(m.date,now)).slice(0,5);
   if(old&&old.matches.length>rows.length){outcome.cached++;return}
   group.entries[m.key]={source:m.source,date:m.date,home:m.home,away:m.away,homeId:h,awayId:a,anchor:mode==="espn"?id(m.eid):anchor.id,at:now,matches:rows,labels:parsed.labels};
   outcome.validated++;if(rows.length)outcome.nonempty++;else outcome.empty++;
  }catch(e){if(espnOnly&&/HTTP (401|403|429)\b/.test(e.message))refused=true;outcome.failed++;if(errors.length<100)errors.push({comp:m.comp,key:m.key,error:e.message});}
 }
 await Promise.all(Array.from({length:espnOnly?1:4},async()=>{while(next<targets.length)await job(targets[next++])}));
 for(const [c,d] of Object.entries(byComp)){const f="provider-data/h2h-pairs."+c+".json";fs.writeFileSync(f+".tmp",JSON.stringify(d)+"\n");fs.renameSync(f+".tmp",f)}
 fs.writeFileSync("h2h-enrichment-report.json",JSON.stringify({at:new Date(now).toISOString(),targets:targets.length,outcome,errors},null,2)+"\n");
 console.log("H2H_ENRICHMENT",JSON.stringify({targets:targets.length,...outcome}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await enrich(process.argv[2]);
