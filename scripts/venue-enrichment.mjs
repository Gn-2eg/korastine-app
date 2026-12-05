import {validMetadata} from "./source-evidence.mjs";
const DAY=86400000;
const compMap={egy:[519,"Premier League","EGY"],egylc:[10270,"League Cup","EGY"],egycup:[9941,"Egypt Cup","EGY"],egysuper:[10314,"Super Cup","EGY"],"tur.1":[71,"Süper Lig","TUR"],uae:[538,"Pro League","UAE"],"usa.1":[130,"MLS","USA"]};
const id=v=>String(v??"");
const time=v=>Date.parse(v);
function sameFixture(row,raw){
 return row&&raw&&id(row.fotmobId)===id(raw.id)&&id(row.providerHomeId)===id(raw.home?.id)&&id(row.providerAwayId)===id(raw.away?.id)&&row.date===time(raw.status?.utcTime)&&["ft","upcoming","live"].includes(row.status)&&!raw.status?.cancelled&&!raw.status?.awarded;
}
function score(s){const m=/^(\d+)\s*-\s*(\d+)$/.exec(String(s??""));return m?[Number(m[1]),Number(m[2])]:null}
export function regionalVenue(row,raw,p,now=Date.now()){
 if(!sameFixture(row,raw)||id(p?.general?.matchId)!==id(raw.id)||id(p.general?.homeTeam?.id)!==id(raw.home.id)||id(p.general?.awayTeam?.id)!==id(raw.away.id)||time(p.header?.status?.utcTime)!==row.date)return null;
 const status=p.header.status;
 if(status.cancelled||status.awarded)return null;
 if(row.status==="ft"){const a=score(raw.status.scoreStr),b=score(status.scoreStr);if(raw.status.finished!==true||status.finished!==true||!a||!b||a[0]!==row.hs||a[1]!==row.as||b[0]!==row.hs||b[1]!==row.as)return null;}
 else if(row.status==="upcoming"){if(status.started||status.finished||raw.status.started||raw.status.finished||row.date<now-5*60000)return null;}
 else return null;
 const box=p.content?.matchFacts?.infoBox;
 // Only explicit match information; never team home ground or league default.
 const v=box?.Stadium??box?.stadium;
 const name=[v?.name,v?.fullName,typeof v==="string"?v:null,p.general?.matchVenue?.name].find(validMetadata);
 return name?{name:name.trim(),source:"public-match-page",observedAt:now}:null;
}
export async function enrichRegionalVenues(competitions,reader,{now=Date.now(),limit=12,leagueRows={}}={}){
 const out=structuredClone(competitions),keys=Object.keys(out).filter(k=>compMap[k]&&out[k]?.matches?.some(m=>!validMetadata(m.venue)&&["ft","upcoming"].includes(m.status)&&Math.abs(m.date-now)<=32*DAY));
 // Rotate competitions across hourly cycles; prioritize each competition's nearest matches.
 const shift=keys.length?Math.floor(now/3600000)%keys.length:0,order=keys.slice(shift).concat(keys.slice(0,shift));
 const results=[],queues=[];let checked=0,filled=0;
 for(const comp of order){
  if(reader.refused)break;
  try{
   const [leagueId,name,country]=compMap[comp],data=leagueRows[comp]??await reader.league({id:leagueId,name,country});
   if(data.details?.selectedSeason!==out[comp].season)throw Error("season mismatch");
   const index=new Map((data.fixtures?.allMatches||[]).map(x=>[id(x.id),x]));
   const rows=out[comp].matches.filter(m=>!validMetadata(m.venue)&&["ft","upcoming"].includes(m.status)&&Math.abs(m.date-now)<=32*DAY).map(row=>({row,raw:index.get(id(row.fotmobId))})).filter(x=>sameFixture(x.row,x.raw)&&typeof x.raw.pageUrl==="string"&&x.raw.pageUrl.startsWith("/matches/")).sort((a,b)=>Math.abs(a.row.date-now)-Math.abs(b.row.date-now));
   const n=rows.length?Math.floor(now/3600000)%rows.length:0;
   queues.push({comp,rows:rows.slice(n).concat(rows.slice(0,n))});
   results.push({comp,candidates:rows.length});
  }catch(e){results.push({comp,error:String(e.message).slice(0,120)})}
 }
 while(checked<limit&&queues.some(q=>q.rows.length)&&!reader.refused){
  for(const q of queues){
   if(checked>=limit||reader.refused)break;
   const x=q.rows.shift();if(!x)continue;
   checked++;
   try{
    const p=await reader.match(x.raw),proof=regionalVenue(x.row,x.raw,p,now);
    if(proof){x.row.venue=proof.name;x.row.venueEvidence=proof;filled++;results.push({comp:q.comp,id:x.row.fotmobId,venue:proof.name});}
    else results.push({comp:q.comp,id:x.row.fotmobId,reason:"no verified venue",infoBoxKeys:Object.keys(p.content?.matchFacts?.infoBox??{}).slice(0,15),generalVenue:!!p.general?.matchVenue});
   }catch(e){results.push({comp:q.comp,id:x.row.fotmobId,error:String(e.message).slice(0,120)})}
  }
 }
 return {competitions:out,checked,filled,refused:reader.refused,results};
}
