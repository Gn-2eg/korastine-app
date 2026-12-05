import fs from "node:fs";
import assert from "node:assert/strict";
import {validMetadata} from "./source-evidence.mjs";
process.env.TZ="Africa/Cairo";
const base="https://korastine.de5.net";
const get=async url=>fetch(url,{signal:AbortSignal.timeout(15000),redirect:"error"});
const root=await get(base+"/");assert.equal(root.status,200);
const html=await root.text();
const app=await get(base+"/app.js?v=240");assert.equal(app.status,200);
const code=await app.text();
const worker=await get(base+"/sw.js");assert.equal(worker.status,200);
const sw=await worker.text();
const release={index:html.includes("app.js?v=240"),app:code.includes("SCOPED_TV_ALIAS_AND_VENUE_PASS")||code.includes('W(f,"الملعب",g.venue)')&&code.includes('"tur.1":["الدوري التركي"'),worker:sw.includes("integrated-release-251-metadata")&&sw.includes("app.js?v=240"),cache:app.headers.get("cache-control")};
console.log("LIVE_METADATA_RELEASE",JSON.stringify(release));
const now=Date.now(),candidates=[],seen=new Set();
for(let offset=-3;offset<=2;offset++){
 const d=new Date(now+offset*86400000),day=d.toISOString().slice(0,10).replaceAll("-","");
 let board;try{board=JSON.parse(fs.readFileSync("scoreboards/"+day+".json","utf8"))}catch{continue}
 for(const [comp,b] of Object.entries(board.boards??{}))for(const e of b.events??[]){
  const c=e.competitions?.[0],h=c?.competitors?.find(x=>x.homeAway==="home"),a=c?.competitors?.find(x=>x.homeAway==="away");
  if(!/^\d+$/.test(String(e.id))||!h?.team?.id||!a?.team?.id||!Number.isFinite(Date.parse(e.date))||seen.has(comp+"|"+e.id))continue;
  if(!["post","pre"].includes(e.status?.type?.state))continue;
  seen.add(comp+"|"+e.id);
  candidates.push({comp,id:String(e.id),date:Date.parse(e.date),home:String(h.team.id),away:String(a.team.id),state:e.status.type.state,hasVenue:validMetadata(c.venue?.fullName||c.venue?.name)});
 }
}
candidates.sort((a,b)=>Number(a.hasVenue)-Number(b.hasVenue)||Number(b.state==="post")-Number(a.state==="post")||Math.abs(a.date-now)-Math.abs(b.date-now));
const selected=[],leagueCount=new Map();
for(const c of candidates){if((leagueCount.get(c.comp)||0)>=3)continue;selected.push(c);leagueCount.set(c.comp,(leagueCount.get(c.comp)||0)+1);if(selected.length===16)break}
const samples=[];let refused=false;
for(const c of selected){
 if(refused)break;
 let result={...c};
 try{
  const r=await get("https://site.api.espn.com/apis/site/v2/sports/soccer/"+encodeURIComponent(c.comp)+"/summary?event="+c.id);
  result.http=r.status;
  if([401,403,429].includes(r.status))refused=true;
  if(!r.ok)throw Error("HTTP "+r.status);
  const x=await r.json(),header=x.header,game=header?.competitions?.[0],h=game?.competitors?.find(t=>t.homeAway==="home"),a=game?.competitors?.find(t=>t.homeAway==="away");
  const identity=String(header?.id??game?.id)===c.id&&String(h?.team?.id??h?.id)===c.home&&String(a?.team?.id??a?.id)===c.away&&Date.parse(game?.date)===c.date;
  result.identity=identity;
  if(identity){
   result.venue=x.gameInfo?.venue?.fullName??x.gameInfo?.venue?.name??null;
   result.officials=(Array.isArray(x.gameInfo?.officials)?x.gameInfo.officials:[]).map(o=>({name:o.fullName??o.displayName??o.name??null,position:o.position?.displayName??o.position?.name??null,role:o.role??null})).filter(o=>validMetadata(o.name));
   result.broadcastKeys=Object.keys(x).filter(k=>/broadcast|television/i.test(k));
  }
 }catch(e){result.error=String(e.message).slice(0,140)}
 samples.push(result);console.log("DETAIL_SOURCE_SAMPLE",JSON.stringify(result));
 await new Promise(r=>setTimeout(r,900));
}
const summary={tested:samples.length,identityVerified:samples.filter(x=>x.identity).length,newVenueCandidates:samples.filter(x=>x.identity&&!x.hasVenue&&validMetadata(x.venue)).length,withOfficials:samples.filter(x=>x.identity&&x.officials?.length).length,refused};
console.log("DETAIL_SOURCE_SUMMARY",JSON.stringify(summary));
fs.writeFileSync("metadata-source-probe.json",JSON.stringify({release,summary,samples},null,2)+"\n");
assert.ok(selected.length>0,"No candidates in snapshot");
