// Read-only match-center audit: real public pages, exact match identity, no production writes.
import fs from "node:fs/promises";
import {mapping,normalizeMatchRatings} from "./fetch-fotmob.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
import {normalizeCenterEvents} from "./center-events.mjs";
const reader=createPublicReader(),now=Date.now(),out=[];
const code=await fs.readFile("live.js","utf8");
const L=new Function("window","localStorage",code+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const files=await fs.readdir("provider-data");
for(const c of L.COMPS){
 const keys=c.id==="uefa.nations"?["uefa.nations.a","uefa.nations.b","uefa.nations.c","uefa.nations.d"]:[c.id];
 const coverage=[];
 for(const key of keys){
  const read=async n=>{try{return JSON.parse(await fs.readFile("provider-data/"+n,"utf8"))}catch{return null}};
  const d=await read(key+".json"),r=await read("matches."+key+".json");
  coverage.push({key,season:d?.season??null,at:d?.at??null,ratings:d?.ratings?.length??0,teamStats:d?.stats?.length??0,matchRatings:r?.matches?.length??0,history:d?.history?.length??0});
 }
 console.log("ARCHIVED_COVERAGE",JSON.stringify({comp:c.id,coverage}));
}
const keys=["egy","egylc","caf.champions","caf.confed","eng.1","uae","tur.1"];
const shape=(x,d=0)=>{
 if(d>4)return Array.isArray(x)?{length:x.length}:typeof x;
 if(Array.isArray(x))return {length:x.length,first:x.length?shape(x[0],d+1):null};
 if(x&&typeof x==="object")return Object.fromEntries(Object.entries(x).slice(0,32).map(([k,v])=>[k,shape(v,d+1)]));
 return typeof x==="string"?x.slice(0,100):x;
};
for(const key of keys){
 if(reader.refused)break;
 try{
  const league=await reader.league(mapping[key]),rows=league.fixtures.allMatches;
  const recent=rows.filter(m=>m.status?.finished===true&&Date.parse(m.status.utcTime)<=now&&Date.parse(m.status.utcTime)>now-30*86400000&&typeof m.pageUrl==="string").sort((a,b)=>Date.parse(b.status.utcTime)-Date.parse(a.status.utcTime));
  console.log("LEAGUE_SHAPE",JSON.stringify({key,season:league.details.selectedSeason,overview:shape(league.overview?.topPlayers,1),table:shape(league.table,1),recent:recent.length}).slice(0,10000));
  if(!recent.length){out.push({key,reason:"no recent completed fixture"});continue}
  const m=recent[0],d=await reader.match(m),c=d.content??{},events=c.matchFacts?.events?.events??[],stats=c.stats?.Periods??{};
  let ratings=0;try{const r=normalizeMatchRatings(d,mapping[key],m,key);ratings=r.homePlayers.length+r.awayPlayers.length}catch(e){console.log("RATING_REVIEW",key,m.id,e.message)}
  let normalized=0;try{const e=normalizeCenterEvents(d,mapping[key],m,key);normalized=e?.events?.rows.length??0;if(e)console.log("VERIFIED_CENTER",JSON.stringify({key,id:e.id,rows:normalized,hs:e.hs,as:e.as,tally:e.events?.tally??false,stats:Object.keys(e.stats??{}).length}));}catch(e){console.log("EVENT_REVIEW",key,m.id,e.message)}
  const groups=Array.isArray(stats.All?.stats)?stats.All.stats:[];
  console.log("STAT_FIELDS",JSON.stringify({key,fields:groups.flatMap(g=>(Array.isArray(g.stats)?g.stats:[]).map(s=>({key:s.key,title:s.title,stats:s.stats,keys:Object.keys(s)}))).slice(0,65)}).slice(0,15000));
  const record={normalized,key,id:String(m.id),date:m.status.utcTime,score:m.status.scoreStr,events:events.length,ratings,periods:Object.keys(stats),players:Object.keys(c.playerStats??{}).length};
  out.push(record);
  console.log("MATCH_DETAIL_COVERAGE",JSON.stringify(record));
  console.log("MATCH_DETAIL_SHAPE",JSON.stringify({key,id:m.id,general:shape(d.general,2),header:shape(d.header,2),events:shape(events,1),stats:shape(stats,0),eventTypes:[...new Set(events.map(e=>e.type))],eventExamples:events.filter((e,i,a)=>a.findIndex(x=>x.type===e.type)===i).slice(0,12).map(e=>shape(e,1)),lineup:shape(c.lineup,2)}).slice(0,23000));
 }catch(e){out.push({key,error:e.message});console.log("DETAIL_REVIEW",key,e.message)}
}
console.log("DETAIL_AUDIT_SUMMARY",JSON.stringify({archivedCompetitions:L.COMPS.length,sampled:out.length,results:out,productionWrites:0,sourceRefused:reader.refused}));
if(!out.some(x=>x.id))process.exitCode=1;
