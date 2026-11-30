import fs from "node:fs/promises";
import {assertSafeReplacement} from "./fixture-safety.mjs";
import {pathToFileURL} from "node:url";
export const leagues={egy:[519,"Premier League"],egylc:[10270,"League Cup"],egycup:[9941,"Egypt Cup"],egysuper:[10314,"Super Cup"],"tur.1":[71,"Süper Lig","TUR"],uae:[538,"Pro League","UAE"],"usa.1":[130,"MLS","USA"]};
const aliases={"National Bank":"National Bank of Egypt","Wadi Degla FC":"Wadi Degla","Al Ahly SC":"Al Ahly","Al Sharkeyah-ENPPI":"Enppi","Petrojet-Suez":"Petrojet","Abo Qir Semad":"Abu Qair Semad","Asyut Petroleum":"Asyut Petrol","Al Mokawloon Al Arab":"El Mokawloon","Tala'ea El Gaish":"El Geish","Ghazl Al Mahalla":"Ghazl El Mehalla","Al Masry SC":"AL Masry","Al Qanah":"Olympic El Qanah","Al Qanah FC":"Olympic El Qanah","ZED FC":"Masr","Modern Sport FC":"Future FC","Al Ittihad Alexandria":"Al Ittihad"};
const str=x=>typeof x==="string"?x.trim().slice(0,120):"";
export function normalizeEgypt(raw,comp,now=Date.now()){
 const league=leagues[comp],d=raw?.details,rows=raw?.fixtures?.allMatches;
 if(!league||d?.id!==league[0]||d.country!==(league[2]||"EGY")||d.name!==league[1]||!/^\d{4}(?:\/\d{4})?$/.test(d.selectedSeason||"")||d.selectedSeason!==d.latestSeason||!Array.isArray(rows))throw Error("invalid Egyptian competition or season");
 const seen=new Set(),matches=[];
 for(const m of rows){const id=String(m?.id||""),s=m?.status||{},date=Date.parse(s.utcTime),hn=str(m?.home?.name),an=str(m?.away?.name),hid=String(m?.home?.id||""),aid=String(m?.away?.id||"");
 if(!/^\d+$/.test(id)||seen.has(id)||!/^\d+$/.test(hid)||!/^\d+$/.test(aid)||hid===aid||!hn||!an||!Number.isFinite(date)||date<now-33*86400000||date>now+33*86400000)continue;
 // Only this MLS fixture is independently confirmed by the club; kickoff is still TBD.
 if(comp==="usa.1"&&(id!=="6833961"||hid!=="1323940"||aid!=="722265"||!s.utcTime.startsWith("2026-12-06")||s.started||s.finished||s.cancelled))continue;
 let status="upcoming",hs=null,as=null;const reason=String(s.reason?.short||"").toUpperCase(),score=/^(\d+)\s*-\s*(\d+)$/.exec(String(s.scoreStr||""));
 if(s.cancelled===true)status=/POSTP|PST|PP/.test(reason)?"pp":"cancelled";
 else if(s.awarded===true)status="awarded";
 else if(s.finished===true){if(!score)continue;status="ft";hs=Number(score[1]);as=Number(score[2])}
 else if(s.started===true){if(!score)continue;status="live";hs=Number(score[1]);as=Number(score[2])}
 else if(date<now-3*3600000)continue;
 if(comp==="usa.1")status="timeTbd";
 if((hs!==null&&(!Number.isSafeInteger(hs)||hs>99))||(as!==null&&(!Number.isSafeInteger(as)||as>99)))continue;
 seen.add(id);
 matches.push({comp,source:"fotmob",sourceId:"fotmob:"+id,fotmobId:id,date,home:league[2]?hn:aliases[hn]||hn,away:league[2]?an:aliases[an]||an,homeRaw:league[2]?hn:aliases[hn]||hn,awayRaw:league[2]?an:aliases[an]||an,providerHomeId:hid,providerAwayId:aid,homeLogo:"https://images.fotmob.com/image_resources/logo/teamlogo/"+hid+".png",awayLogo:"https://images.fotmob.com/image_resources/logo/teamlogo/"+aid+".png",status,hs,as,minute:"",detail:str(String(m.roundName||""))});
 }
 return {season:d.selectedSeason,at:now,matches:matches.sort((a,b)=>a.date-b.date)};
}
export async function refresh(){
 const file="egypt-fixtures.json";let prior;try{prior=JSON.parse(await fs.readFile(file,"utf8"))}catch{}
 const competitions={...prior?.competitions};let success=0;const targets=process.env.KS_REPAIR_REGIONAL?new Set(JSON.parse(process.env.KS_REPAIR_REGIONAL)):null;
 for(const [comp,[id]] of Object.entries(leagues)){if(targets&&!targets.has(comp))continue;try{
 const res=await fetch("https://www.fotmob.com/api/data/leagues?id="+id,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!res.ok||!(res.headers.get("content-type")||"").includes("json"))throw Error("HTTP "+res.status);
 const data=normalizeEgypt(await res.json(),comp);const old=prior?.competitions?.[comp];
 if(!data.matches.length&&old?.matches?.some(m=>m.date>=Date.now()&&m.date<=Date.now()+33*86400000)&&old.season===data.season)throw Error("unexpected empty season snapshot");
 if(old?.season===data.season)assertSafeReplacement(old.matches,data.matches,{id:m=>m.sourceId,status:m=>m.status,retain:m=>m.date>=Date.now()-32*86400000&&m.date<=Date.now()+32*86400000&&(m.status!=="timeTbd"&&!(m.status==="upcoming"&&m.date<Date.now()-3*3600000)),terminal:v=>v==="ft"||v==="awarded"||v==="cancelled",active:v=>v==="upcoming"||v==="live"});
 competitions[comp]=data;success++;console.log("EGYPT_FIXTURES",comp,data.season,data.matches.length);
 }catch(e){console.log("EGYPT_SOURCE_SKIP",comp,e.message);const old=prior?.competitions?.[comp];if(old&&Array.isArray(old.matches))competitions[comp]=old}}
 if(!success)throw Error("all Egypt fixture sources failed; keep existing snapshot");
 await fs.writeFile(file,JSON.stringify({source:"FotMob",version:1,competitions})+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
