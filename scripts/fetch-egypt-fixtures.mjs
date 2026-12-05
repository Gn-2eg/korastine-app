import fs from "node:fs/promises";
import {createPublicReader} from "./public-page-reader.mjs";
import {assertSafeReplacement} from "./fixture-safety.mjs";
import {pathToFileURL} from "node:url";
import {retainVerifiedMetadata} from "./complementary-enrichment.mjs";
import {complementRegional} from "./refresh-complementary.mjs";
import {saveVerifiedLineups} from "./complementary-lineups.mjs";
import {readCachedMetadata} from "./cached-source-evidence.mjs";
import {enrichRegionalVenues} from "./venue-enrichment.mjs";
export const leagues={egy:[519,"Premier League"],egylc:[10270,"League Cup"],egycup:[9941,"Egypt Cup"],egysuper:[10314,"Super Cup"],"tur.1":[71,"Süper Lig","TUR"],uae:[538,"Pro League","UAE"],"usa.1":[130,"MLS","USA"]};
const aliases={"National Bank":"National Bank of Egypt","Wadi Degla FC":"Wadi Degla","Al Ahly SC":"Al Ahly","Al Sharkeyah-ENPPI":"Enppi","Petrojet-Suez":"Petrojet","Abo Qir Semad":"Abu Qair Semad","Asyut Petroleum":"Asyut Petrol","Al Mokawloon Al Arab":"El Mokawloon","Tala'ea El Gaish":"El Geish","Ghazl Al Mahalla":"Ghazl El Mehalla","Al Masry SC":"AL Masry","Al Qanah":"Olympic El Qanah","Al Qanah FC":"Olympic El Qanah","ZED FC":"Masr","Modern Sport FC":"Future FC","Al Ittihad Alexandria":"Al Ittihad"};
const str=x=>typeof x==="string"?x.trim().slice(0,120):"";
export function normalizeEgypt(raw,comp,now=Date.now()){
 const league=leagues[comp],d=raw?.details,rows=raw?.fixtures?.allMatches;
 if(!league||d?.id!==league[0]||d.country!==(league[2]||"EGY")||d.name!==league[1]||!/^\d{4}(?:\/\d{4})?$/.test(d.selectedSeason||"")||d.selectedSeason!==d.latestSeason||!Array.isArray(rows))throw Error("invalid Egyptian competition or season");
 const seen=new Set(),matches=[];
 for(const m of rows){const id=String(m?.id||""),s=m?.status||{},date=Date.parse(s.utcTime),hn=str(m?.home?.name),an=str(m?.away?.name),hid=String(m?.home?.id||""),aid=String(m?.away?.id||"");
 if(!/^\d+$/.test(id)||seen.has(id)||!/^\d+$/.test(hid)||!/^\d+$/.test(aid)||hid===aid||!hn||!an||!Number.isFinite(date)||date<now-33*86400000||date>now+33*86400000)continue;
 // Official MLS schedule, 2026-11-30. Only independently corroborated named fixtures.
 const confirmedMLS={
 "6833961":["Charlotte FC","FC Cincinnati","2026-12-06T17:00:00Z"],
 "6833996":["New England Revolution","Philadelphia Union","2026-12-03T00:00:00Z"],
 "6833997":["St. Louis City","Los Angeles FC","2026-12-03T01:30:00Z"],
 "6833998":["San Jose Earthquakes","Houston Dynamo FC","2026-12-03T03:00:00Z"]
 };
 if(comp==="usa.1"){const verified=confirmedMLS[id];if(!verified||hn!==verified[0]||an!==verified[1]||date!==Date.parse(verified[2])||s.cancelled)continue;}
 let status="upcoming",hs=null,as=null;const reason=String(s.reason?.short||"").toUpperCase(),score=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));
 if(s.cancelled===true)status=/POSTP|PST|PP/.test(reason)?"pp":"cancelled";
 else if(s.awarded===true)status="awarded";
 else if(s.finished===true){if(!score)continue;status="ft";hs=Number(score[1]);as=Number(score[2])}
 else if(s.started===true){if(!score)continue;status="live";hs=Number(score[1]);as=Number(score[2])}
 else if(date<now-3*3600000)continue;

 if((hs!==null&&(!Number.isSafeInteger(hs)||hs>99))||(as!==null&&(!Number.isSafeInteger(as)||as>99)))continue;
 seen.add(id);
 matches.push({comp,source:"fotmob",sourceId:"fotmob:"+id,fotmobId:id,date,home:league[2]?hn:aliases[hn]||hn,away:league[2]?an:aliases[an]||an,homeRaw:league[2]?hn:aliases[hn]||hn,awayRaw:league[2]?an:aliases[an]||an,providerHomeId:hid,providerAwayId:aid,homeLogo:"https://images.fotmob.com/image_resources/logo/teamlogo/"+hid+".png",awayLogo:"https://images.fotmob.com/image_resources/logo/teamlogo/"+aid+".png",status,hs,as,minute:"",detail:str(String(m.roundName||""))});
 }
 return {season:d.selectedSeason,at:now,matches:matches.sort((a,b)=>a.date-b.date)};
}
export async function refresh(){
 const file="egypt-fixtures.json";let prior;try{prior=JSON.parse(await fs.readFile(file,"utf8"))}catch{}
 const competitions={...prior?.competitions};const reader=createPublicReader();let success=0;const refreshed=new Set(),leagueRows={};const targets=process.env.KS_REPAIR_REGIONAL?new Set(JSON.parse(process.env.KS_REPAIR_REGIONAL)):null;
 for(const [comp,[id,name,country="EGY"]] of Object.entries(leagues)){if(targets&&!targets.has(comp))continue;try{
 const raw=await reader.league({id,name,country});const data=normalizeEgypt(raw,comp);const old=prior?.competitions?.[comp];
 if(!data.matches.length&&old?.matches?.some(m=>m.date>=Date.now()&&m.date<=Date.now()+33*86400000)&&old.season===data.season)throw Error("unexpected empty season snapshot");
 if(old?.season===data.season)assertSafeReplacement(old.matches,data.matches,{id:m=>m.sourceId,status:m=>m.status,retain:m=>m.date>=Date.now()-32*86400000&&m.date<=Date.now()+32*86400000&&(m.status!=="timeTbd"&&!(m.status==="upcoming"&&m.date<Date.now()-3*3600000)),terminal:v=>v==="ft"||v==="awarded"||v==="cancelled",active:v=>v==="upcoming"||v==="live"});
 data.matches=retainVerifiedMetadata(data.matches,old?.matches);competitions[comp]=data;leagueRows[comp]=raw;refreshed.add(comp);success++;console.log("EGYPT_FIXTURES",comp,data.season,data.matches.length);
 }catch(e){console.log("EGYPT_SOURCE_SKIP",comp,e.message);const old=prior?.competitions?.[comp];if(old&&Array.isArray(old.matches))competitions[comp]=old}}
 if(!success)throw Error("all Egypt fixture sources failed; keep existing snapshot");
 // Only fresh snapshots may receive new observations. Complementary failure never blocks scores.
 try{
  const eligible=Object.fromEntries(Object.entries(competitions).filter(([k])=>refreshed.has(k)&&/^(egy|egylc|egycup|egysuper)$/.test(k)));
  if(Object.keys(eligible).length){
   const result=await complementRegional(eligible,{cached:await readCachedMetadata()});Object.assign(competitions,result.competitions);
   const lineups=await saveVerifiedLineups(result.competitions,result.lineups);
   console.log("VERIFIED_LINEUPS",JSON.stringify(lineups));
   console.log("COMPLEMENTARY_REFRESH",JSON.stringify({observations:result.observations,filled:result.filled,review:result.review}));
  }
 }catch(e){console.log("COMPLEMENTARY_SKIP",e.message)}
 if(!targets)try{
  const eligible=Object.fromEntries(Object.entries(competitions).filter(([k])=>refreshed.has(k)));
  const result=await enrichRegionalVenues(eligible,reader,{leagueRows});Object.assign(competitions,result.competitions);
  console.log("REGIONAL_VENUE_REFRESH",JSON.stringify({checked:result.checked,filled:result.filled,refused:result.refused,results:result.results}));
 }catch(e){console.log("REGIONAL_VENUE_SKIP",e.message)}
 await fs.writeFile(file,JSON.stringify({source:"FotMob",version:1,competitions})+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
