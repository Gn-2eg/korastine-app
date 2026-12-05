import fs from "node:fs/promises";
import {validMetadata} from "./source-evidence.mjs";
const HOUR=3600000,DAY=24*HOUR;
const blockedStatus=e=>/CANCEL|POSTPON|SUSPEND|ABANDON|FORFEIT|UNVERIFIED|TBD/i.test(e?.status?.type?.name||"");
const venueName=v=>[v?.fullName,v?.name].find(validMetadata)?.trim();
function identity(e){
 const cs=e?.competitions?.[0]?.competitors;
 const t=e?.status?.type;
 if(!t||!["pre","in","post"].includes(t.state)||blockedStatus(e)||e.ksRetained||e.ifNecessary||e.competitions?.[0]?.ifNecessary||!Array.isArray(cs)||cs.length!==2)return null;
 const h=cs.find(c=>c.homeAway==="home"),a=cs.find(c=>c.homeAway==="away"),kick=Date.parse(e.date);
 if(!/^\d+$/.test(String(e.id??""))||!/^\d+$/.test(String(h?.team?.id??""))||!/^\d+$/.test(String(a?.team?.id??""))||String(h.team.id)===String(a.team.id)||!Number.isFinite(kick))return null;
 return {id:String(e.id),kick,home:String(h.team.id),away:String(a.team.id),state:t.state,hs:h.score,as:a.score};
}
function same(a,b){return a&&b&&a.id===b.id&&a.kick===b.kick&&a.home===b.home&&a.away===b.away&&a.state===b.state&&(a.state!=="post"||(String(a.hs)===String(b.hs)&&String(a.as)===String(b.as)))}
export function verifiedVenue(summary,e,now=Date.now()){
 const a=identity(e),header=summary?.header,c=header?.competitions?.[0];
 if(!a||!header||!c||String(header.id??c.id)!==a.id||String(c.id)!==a.id)return null;
 const b=identity({id:c.id,date:c.date,status:c.status,competitions:[c]});
 if(!same(a,b))return null;
 const name=venueName(summary.gameInfo?.venue)||venueName(c.venue);
 if(!name)return null;
 return {name,observedAt:now,source:"espn-summary"};
}
function withVenue(e,proof){
 if(!proof||venueName(e.competitions?.[0]?.venue))return e;
 return {...e,ksVenueEvidence:proof,competitions:e.competitions.map((c,i)=>i===0?{...c,venue:{...c.venue,fullName:proof.name}}:c)};
}
export function retainSummaryVenue(e,old,now=Date.now()){
 if(!same(identity(e),identity(old)))return e;
 const p=old?.ksVenueEvidence;
 if(p?.source!=="espn-summary"||!validMetadata(p.name)||venueName(old.competitions?.[0]?.venue)!==p.name||!Number.isFinite(p.observedAt)||p.observedAt>now+120000)return e;
 if(identity(e).state!=="post"&&now-p.observedAt>24*HOUR)return e;
 return withVenue(e,p);
}
export async function enrichSummaryVenues(dir,{fetcher=fetch,now=Date.now(),limit=16,pause=900}={}){
 const files=[],tasks=[],seen=new Set();
 for(const file of (await fs.readdir(dir)).filter(n=>/^\d{8}\.json$/.test(n)).sort()){
  const p=dir+"/"+file,data=JSON.parse(await fs.readFile(p,"utf8"));if(data.day!==file.slice(0,8))continue;
  const item={p,data,dirty:false};files.push(item);
  for(const [comp,b] of Object.entries(data.boards||{})){
   if(!/^[a-z0-9.]+$/.test(comp))continue;
   for(const [i,e] of (b.events||[]).entries()){
    const a=identity(e);if(!a||venueName(e.competitions?.[0]?.venue)||Math.abs(a.kick-now)>32*DAY)continue;
    const key=comp+"|"+a.id;if(seen.has(key))continue;seen.add(key);
    tasks.push({item,b,i,e,a,comp,key});
   }
  }
 }
 // Keep a small rotating budget: prioritize the next/past 72 hours but reserve half for older/future gaps.
 tasks.sort((a,b)=>Math.abs(a.a.kick-now)-Math.abs(b.a.kick-now)||a.key.localeCompare(b.key));
 const near=tasks.filter(x=>Math.abs(x.a.kick-now)<=72*HOUR),far=tasks.filter(x=>Math.abs(x.a.kick-now)>72*HOUR);
 const rotate=a=>{const n=a.length?Math.floor(now/HOUR)*Math.max(1,Math.floor(limit/2))%a.length:0;return a.slice(n).concat(a.slice(0,n))};
 const first=rotate(near).slice(0,Math.ceil(limit/2)),selected=[...first,...rotate(far).slice(0,limit-first.length)];
 if(selected.length<limit)selected.push(...rotate(near).filter(x=>!selected.includes(x)).slice(0,limit-selected.length));
 let checked=0,blocked=false,filled=0;const results=[];
 for(const x of selected){
  if(blocked)break;
  if(pause&&checked)await new Promise(r=>setTimeout(r,pause));
  checked++;
  try{
   const url="https://site.api.espn.com/apis/site/v2/sports/soccer/"+x.comp+"/summary?event="+x.a.id;
   const r=await fetcher(url,{redirect:"error",signal:AbortSignal.timeout(10000)});
   if([401,403,429].includes(r.status))blocked=true;
   if(!r.ok)throw Error("HTTP "+r.status);
   const raw=await r.text();if(Buffer.byteLength(raw)>4_000_000)throw Error("oversized summary");
   const proof=verifiedVenue(JSON.parse(raw),x.e,Date.now());
   if(!proof){results.push({key:x.key,reason:"no exact verified venue"});continue}
   x.b.events[x.i]=withVenue(x.e,proof);x.item.dirty=true;filled++;
   results.push({key:x.key,name:proof.name});
  }catch(e){results.push({key:x.key,reason:String(e.message).slice(0,100)})}
 }
 for(const f of files.filter(x=>x.dirty)){await fs.writeFile(f.p+".venue.tmp",JSON.stringify(f.data)+"\n");await fs.rename(f.p+".venue.tmp",f.p)}
 return {candidates:tasks.length,near:near.length,checked,filled,blocked,results};
}
