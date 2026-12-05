// Read existing same-origin snapshots. No new external requests, no invented freshness.
import fs from "node:fs/promises";
const validTime=(at,now,ttl)=>Number.isFinite(at)&&at<=now+120000&&now-at<=ttl;
const ttl=24*3600000;
export function cachedMetadata({curva,tv},now=Date.now()){
 const out=[];
 if(curva?.source==="curvaegypt.com"&&validTime(Date.parse(curva.updatedAt),now,ttl)){
  for(const m of Array.isArray(curva.matches)?curva.matches:[]){
   if(m?.country!=="Egypt"||!Number.isFinite(m.date))continue;
   const comp=m.leagueId===233&&m.league==="Premier League"?"egy":/^(League Cup|Capital Cup)$/i.test(m.league)?"egylc":/^Egypt Cup$/i.test(m.league)?"egycup":/^Super Cup$/i.test(m.league)?"egysuper":null;
   if(!comp)continue;
   // Only use completed rows; the file-level timestamp does not prove a future row was refreshed.
   if(!/^(FT|AET|PEN)$/.test(m.status)||!Number.isInteger(m.hs)||!Number.isInteger(m.as))continue;
   out.push({source:"curva",id:String(m.id),comp,home:m.home,away:m.away,date:m.date,hs:m.hs,as:m.as,venue:m.venue});
  }
 }
 if(tv?.source?.name==="FilGoal"){
  for(const m of Array.isArray(tv.matches)?tv.matches:[]){
   if(!validTime(m?.fetchedAt,now,ttl)||!Number.isFinite(m.kick)||!m.lg)continue;
   if(!/^(كأس عاصمة مصر|كأس الرابطة المصرية|الدوري المصري الممتاز|الدوري المصري|كأس مصر|كأس السوبر المصري)$/.test(m.lg))continue;
   out.push({source:"filgoal",id:String(m.id),comp:m.lg,home:m.home,away:m.away,date:m.kick,channel:m.ch,commentator:m.cm,venue:m.venue});
  }
 }
 return out;
}
export async function readCachedMetadata(now=Date.now(),dir="."){
 const read=async name=>{try{return JSON.parse(await fs.readFile(dir+"/"+name,"utf8"))}catch{return null}};
 return cachedMetadata({curva:await read("fixtures.json"),tv:await read("tv.json")},now);
}
