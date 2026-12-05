import {parseWinwinState} from "./winwin-enrichment.mjs";
import {publicMatchSummary} from "./winwin-public-details.mjs";
import {matchTvFixture,tvLabel} from "./tv-canonical.mjs";
import {validMetadata,metadataKey} from "./source-evidence.mjs";
const origin="https://www.winwin.com",listing="/كرة-قدم/مواعيد-ونتائج-مباريات-اليوم-بث-مباشر";
const competitions={2375:"ita.1",2980:"ksa.1"};
const leagueNames=new Set(["الدوري الإيطالي","دوري روشن السعودي","الدوري السعودي"].map(metadataKey));
const hours=3600000;
function publicPath(v){
 try{const u=new URL(v,origin),p=decodeURIComponent(u.pathname);return u.origin===origin&&!u.search&&!u.hash&&p.startsWith("/كرة-قدم/مباراة/")&&p.split("/").length===4?u.pathname:null}catch{return null}
}
export function discoverTvLinks(html){
 const state=parseWinwinState(html),events=state["page-info-/matches"]?.structuredData;
 return [...new Set((Array.isArray(events)?events:[]).filter(x=>x?.["@type"]==="SportsEvent"&&leagueNames.has(metadataKey(x.organizer?.name))).map(x=>publicPath(x.url)).filter(Boolean))].slice(0,8);
}
const allowed=(comp,n)=>comp==="ksa.1"?/^تطبيق ثمانية$|^ثمانية(?: [1-8])?$/.test(n):/^(?:تطبيق شاشا|STARZPLAY)$/i.test(n);
export function parseTvObservation(html,path,fixtures,now=Date.now()){
 const wanted=publicPath(path);if(!wanted)return null;
 const state=parseWinwinState(html);
 const hits=Object.entries(state).filter(([k,v])=>/^api-https---www-winwin-com-api-matches-\d+-v-01$/.test(k)&&v&&String(v.id)===k.match(/matches-(\d+)/)[1]&&publicPath(v.link)===wanted);
 if(hits.length!==1)return null;
 const m=hits[0][1],comp=competitions[m.league?.id];
 if(!comp||!/^\d+$/.test(String(m.team1?.id))||!/^\d+$/.test(String(m.team2?.id))||String(m.team1.id)===String(m.team2.id)||!validMetadata(m.team1.name)||!validMetadata(m.team2.name))return null;
 if(!/^\d{4}-\d\d-\d\dT00:00:00\.000Z$/.test(m.date||"")||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(m.kickoffTime||""))return null;
 const kick=Date.parse(m.date.slice(0,10)+"T"+m.kickoffTime+"Z");
 if(!Number.isFinite(kick)||kick<now-72*hours||kick>now+72*hours)return null;
 const raw={lg:tvLabel(comp),home:m.team1.name,away:m.team2.name,kick};
 const f=matchTvFixture(raw,fixtures);if(!f)return null;
 if(m.status==="ended"){if(f.state!=="post"||!Number.isInteger(m.team1Score)||!Number.isInteger(m.team2Score)||Number(f.hs)!==m.team1Score||Number(f.as)!==m.team2Score)return null}
 else if(m.status==="upcoming"){if(f.state!=="pre"||kick<now-5*60000)return null}
 else return null;
 const channels=(Array.isArray(m.matchChannels)?m.matchChannels:[]).filter(x=>validMetadata(x?.name)&&allowed(comp,x.name.trim()));
 const ch=[...new Set(channels.map(c=>c.name.trim()))].slice(0,3).join(" / ")||null;
 const detail=publicMatchSummary(state,m.id)?.sections;
 const broadcasts=Array.isArray(detail?.broadcastingChannels)?detail.broadcastingChannels:[];
 const names=[];
 for(const c of channels){
  if(typeof c.logo!=="string"||!c.logo)continue;
  const found=broadcasts.filter(b=>b.channelLogo===c.logo);
  if(found.length!==1||!Array.isArray(found[0].commentatorsList))continue;
  for(const p of found[0].commentatorsList){
   const n=typeof p==="string"?p:p?.name??p?.commentatorName;
   if(validMetadata(n))names.push(n.trim());
  }
 }
 const cm=[...new Set(names)].slice(0,2).join(" / ")||null;
 const venue=validMetadata(m.stadium)?m.stadium.trim():null;
 if(!ch&&!cm&&!venue)return null;
 return {id:"winwin:"+m.id,lg:tvLabel(comp),home:f.home,away:f.away,kick,ch,cm,venue,url:origin+wanted,fetchedAt:now,provider:"winwin",sourceHome:m.team1.name,sourceAway:m.team2.name};
}
function usable(r,now){return Number.isFinite(r.fetchedAt)&&r.fetchedAt<=now+120000&&(r.kick<=now?Math.abs(r.fetchedAt-r.kick)<=72*hours:now-r.fetchedAt<=24*hours)}
// Only fill missing fields. Keep the older observation time if combining sources, so no false freshness.
export function mergeWinwinTv(rows,obs,fixtures,now=Date.now()){
 const f=matchTvFixture(obs,fixtures);if(!f||!usable(obs,now))return {rows,filled:0};
 const hits=rows.map((r,i)=>({r,i})).filter(({r})=>{const t=matchTvFixture(r,fixtures);return t&&t.comp===f.comp&&t.id===f.id&&t.kick===f.kick});
 if(hits.length>1)return {rows,filled:0};
 if(!hits.length)return {rows:[...rows,obs],filled:["ch","cm","venue"].filter(k=>validMetadata(obs[k])).length};
 const {r,i}=hits[0],next={...r},fields=[];
 // An expired primary observation is not refreshed by a fallback. Keep it separate until
 // the primary source returns new evidence; do not create duplicate UI rows.
 if(r.provider==="winwin"&&r.id===obs.id){return {rows:rows.map((x,j)=>j===i?obs:x),filled:["ch","cm","venue"].filter(k=>!validMetadata(r[k])&&validMetadata(obs[k])).length};}
 if(!usable(r,now))return {rows,filled:0};
 for(const k of ["ch","cm","venue"]){if(!validMetadata(r[k])&&validMetadata(obs[k])){next[k]=obs[k];fields.push(k)}}
 if(!fields.length)return {rows,filled:0};
 next.fetchedAt=Math.min(r.fetchedAt,obs.fetchedAt);
 next.complement={provider:"winwin",url:obs.url,fields:[...new Set([...(r.complement?.fields||[]),...fields])],observedAt:obs.fetchedAt};
 return {rows:rows.map((x,j)=>j===i?next:x),filled:fields.length};
}
export async function refreshWinwinTv(rows,fixtures,{fetcher=fetch,now=Date.now(),pause=1500}={}){
 let blocked=false,checked=0,matched=0,filled=0,out=rows,errors=[];
 async function read(path){
  if(blocked)throw Error("source refused");
  const r=await fetcher(origin+path,{redirect:"error",signal:AbortSignal.timeout(12000)});
  if([401,403,429].includes(r.status))blocked=true;
  if(!r.ok)throw Error("HTTP "+r.status);
  const body=await r.text();if(Buffer.byteLength(body)>4000000)throw Error("oversized source page");return body;
 }
 try{
  for(const path of discoverTvLinks(await read(listing))){
   if(blocked)break;
   if(pause)await new Promise(r=>setTimeout(r,pause));
   try{const html=await read(path);checked++;const obs=parseTvObservation(html,path,fixtures,now);if(!obs)continue;matched++;const res=mergeWinwinTv(out,obs,fixtures,now);out=res.rows;filled+=res.filled}catch(e){errors.push(String(e.message).slice(0,120))}
  }
 }catch(e){errors.push(String(e.message).slice(0,120))}
 return {rows:out,checked,matched,filled,blocked,errors};
}
