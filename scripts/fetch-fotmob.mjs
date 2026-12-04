import fs from "node:fs/promises";
import {createPublicReader} from "./public-page-reader.mjs";
import {normalizeCenterEvents} from "./center-events.mjs";
import {pathToFileURL} from "node:url";
export const mapping={"eng.1":{"id":47,"country":"ENG","name":"Premier League"},"egy":{"id":519,"country":"EGY","name":"Premier League"},"esp.1":{"id":87,"country":"ESP","name":"LaLiga"},"ita.1":{"id":55,"country":"ITA","name":"Serie A"},"ger.1":{"id":54,"country":"GER","name":"Bundesliga"},"fra.1":{"id":53,"country":"FRA","name":"Ligue 1"},"ksa.1":{"id":536,"country":"KSA","name":"Saudi Pro League"},"uefa.champions":{"id":42,"country":"INT","name":"Champions League"},"uefa.europa":{"id":73,"country":"INT","name":"Europa League"},"uefa.europa.conf":{"id":10216,"country":"INT","name":"Conference League"},"usa.1":{"id":130,"country":"USA","name":"MLS"},"afc.champions":{"id":525,"country":"INT","name":"AFC Champions League Elite"},"caf.champions":{"id":526,"country":"INT","name":"CAF Champions League"},"caf.confed":{"id":9468,"country":"INT","name":"CAF Confed Cup"},"caf.supercup":{"id":9467,"country":"INT","name":"CAF Super Cup"},"egycup":{"id":9941,"country":"EGY","name":"Egypt Cup"},"egysuper":{"id":10314,"country":"EGY","name":"Super Cup"},"eng.fa":{"id":132,"country":"ENG","name":"FA Cup"},"esp.copa_del_rey":{"id":138,"country":"ESP","name":"Copa del Rey"},"ita.coppa_italia":{"id":141,"country":"ITA","name":"Coppa Italia"},"ksa.kings.cup":{"id":9942,"country":"KSA","name":"King's Cup"},"fifa.world":{"id":77,"country":"INT","name":"World Cup"},"caf.nations":{"id":289,"country":"INT","name":"Africa Cup of Nations"},"uefa.euro":{"id":50,"country":"INT","name":"EURO"},"afc.asian.cup":{"id":290,"country":"INT","name":"Asian Cup"},"conmebol.america":{"id":44,"country":"INT","name":"Copa America"},"uae":{"id":538,"country":"UAE","name":"Pro League"},"eng.league_cup":{"id":133,"country":"ENG","name":"EFL Cup"},"fifa.worldq.caf":{"id":10196,"country":"INT","name":"World Cup Qualification CAF"},"fifa.worldq.uefa":{"id":10195,"country":"INT","name":"World Cup Qualification UEFA"},"fifa.worldq.afc":{"id":10197,"country":"INT","name":"World Cup Qualification AFC"},"fifa.worldq.conmebol":{"id":10199,"country":"INT","name":"World Cup Qualification CONMEBOL"},"arab.cup":{"id":10242,"country":"INT","name":"FIFA Arab Cup"},"egylc":{"id":10270,"country":"EGY","name":"League Cup"},"tur.1":{"id":71,"country":"TUR","name":"Süper Lig"},"uefa.nations.a":{"id":9806,"country":"INT","name":"UEFA Nations League A"},"uefa.nations.b":{"id":9807,"country":"INT","name":"UEFA Nations League B"},"uefa.nations.c":{"id":9808,"country":"INT","name":"UEFA Nations League C"},"uefa.nations.d":{"id":9809,"country":"INT","name":"UEFA Nations League D"}};
const labels={rating_team:"تقييم الفرق",goals_team_match:"الأهداف لكل مباراة",goals_conceded_team_match:"الأهداف المستقبلة لكل مباراة",possession_percentage_team:"الاستحواذ (%)",clean_sheet_team:"الشباك النظيفة",expected_goals_team:"الأهداف المتوقعة (xG)",ontarget_scoring_att_team:"التسديدات على المرمى",big_chance_team:"الفرص الكبيرة",total_red_card_team:"البطاقات الحمراء"};
const str=v=>typeof v==="string"?v.trim().slice(0,160):"";
const season=v=>typeof v==="string"&&/^(?:[0-9]{4}\/[0-9]{4}|[0-9]{4}(?: [\p{L}\p{M} .,'’/-]{1,80})?)$/u.test(v);
function ranked(rows){const seen=new Set();return (Array.isArray(rows)?rows:[]).flatMap(p=>{if(!p||!Number.isSafeInteger(p.id)||p.id<=0||seen.has(p.id)||!str(p.name))return [];const val=p.stat?.value??p.rating??p.value;if(typeof val!=="number"||!Number.isFinite(val)||val<0||val>10)return [];seen.add(p.id);return [{id:p.id,name:str(p.name),team:str(p.teamName),value:val}] }).slice(0,3)}
export function normalize(v,key,now=Date.now(),requestedSeason=null){
 const m=mapping[key],d=v?.details;
 if(!m||d?.id!==m.id||d?.country!==m.country||d?.name!==m.name||!season(d.selectedSeason)||d.selectedSeason!==(requestedSeason||d.latestSeason))throw Error("league or current season identity mismatch");
 const ratings=ranked(v.overview?.topPlayers?.byRating?.players);
 const stats=(Array.isArray(v.stats?.teams)?v.stats.teams:[]).flatMap(s=>{if(!Object.hasOwn(labels,s?.name)||!str(s.participant?.name))return [];const p=s.participant,val=p.stat?.value??p.value;if(typeof val!=="number"||!Number.isFinite(val)||val<0||(s.name==="rating_team"&&val>10)||(s.name==="possession_percentage_team"&&val>100))return [];return [{key:s.name,label:labels[s.name],team:str(p.name),value:val}]});
 const edition=v=>v.split(" ")[0];const fixtures=v.fixtures?.allMatches;const completed=d.selectedSeason===d.latestSeason&&Array.isArray(fixtures)&&fixtures.length>0&&fixtures.every(m=>m?.status?.finished===true||m?.status?.cancelled===true);const history=[],seen=new Set();for(const s of Array.isArray(v.seasons)?v.seasons:[]){const k=s?.seasonName;if(!season(k)||(edition(k)===edition(d.latestSeason)&&!completed)||seen.has(edition(k))||s.winner?.winner!==true||s.winner.seasonName!==k||!str(s.winner.name))continue;seen.add(edition(k));history.push({season:k,winner:str(s.winner.name)})}
 const available=[...new Set((Array.isArray(v.allAvailableSeasons)?v.allAvailableSeasons:[]).filter(season))];
 if(!ratings.length&&!stats.length&&!history.length)throw Error("no validated data");
 return {source:"FotMob",providerId:m.id,competition:key,season:d.selectedSeason,at:now,ratings,stats,history,availableSeasons:available,hasTotw:v.overview?.hasTotw===true};
}
const reader=createPublicReader();
async function read(m,season){if(season)throw Error("Historical edition requires separately validated public page");return reader.league(m)}
export function fullRatings(deep,raw,baseline){
 const teams=new Map((raw.fixtures?.fixtureInfo?.teams||[]).map(t=>[String(t.id),str(t.name)]));
 const rows=Array.isArray(deep?.statsData)?deep.statsData:[],seen=new Set(),out=[];
 for(const r of rows){const val=r?.statValue?.value;if(r?.type!=="players"||r.statValue?.name!=="rating"||!Number.isSafeInteger(r.id)||r.id<=0||seen.has(r.id)||!str(r.name)||!Number.isFinite(val)||val<0||val>10||!Number.isInteger(r.rank)||r.rank<1||!teams.has(String(r.teamId)))continue;seen.add(r.id);out.push({id:r.id,name:str(r.name),team:teams.get(String(r.teamId)),value:val,rank:r.rank})}
 out.sort((a,b)=>a.rank-b.rank);
 if(out.length<=baseline.length||!baseline.length||!baseline.every(p=>out.some(r=>r.id===p.id&&Math.abs(r.value-p.value)<=0.015)))return baseline;
 return out.slice(0,50);
}
export function normalizeTotw(players,raw,round){
 if(!Array.isArray(players)||players.length!==11||typeof round!=="string"||!round.trim())throw Error("incomplete team");
 const fixtures=new Map((raw.fixtures?.allMatches||[]).filter(m=>m?.status?.finished===true&&[m.round,m.roundName].some(r=>String(r)===round)).map(m=>[String(m.id),m]));
 const teams=new Map((raw.fixtures?.fixtureInfo?.teams||[]).map(t=>[String(t.id),str(t.name)]));
 const seen=new Set(),out=[];
 for(const p of players){const match=fixtures.get(String(p?.matchId)),id=p?.id,teamId=String(p?.teamId),rating=Number(p?.rating?.num),name=str(p?.name?.fullName);if(!match||![match.home?.id,match.away?.id].some(v=>String(v)===teamId)||!teams.has(teamId)||!Number.isSafeInteger(id)||id<=0||seen.has(id)||!name||typeof p.rating?.num!=="string"||!p.rating.num.trim()||!Number.isFinite(rating)||rating<=0||rating>10)throw Error("team identity or rating invalid");seen.add(id);out.push({id,name,team:teams.get(teamId),rating})}
 return {round,players:out};
}
export function normalizeMatchRatings(v,m,fixture,key){
 const id=String(fixture.id),date=Date.parse(fixture.status?.utcTime),g=v?.general,h=v?.header,l=v?.content?.lineup,ht=h?.teams?.[0],at=h?.teams?.[1],home=l?.homeTeam,away=l?.awayTeam;
 if(!Number.isFinite(date)||fixture.status?.finished!==true||h?.status?.finished!==true||String(g?.matchId)!==id||(g?.leagueId!==m.id&&g?.parentLeagueId!==m.id)||String(l?.matchId)!==id||Date.parse(h.status.utcTime)!==date||String(g.homeTeam?.id)!==String(fixture.home?.id)||String(g.awayTeam?.id)!==String(fixture.away?.id)||String(home?.id)!==String(fixture.home?.id)||String(away?.id)!==String(fixture.away?.id)||String(ht?.id)!==String(home.id)||String(at?.id)!==String(away.id))throw Error("match identity mismatch");
 const hs=ht.score,as=at.score;if(!Number.isInteger(hs)||hs<0||!Number.isInteger(as)||as<0||!str(fixture.home?.name)||!str(fixture.away?.name))throw Error("invalid score or team");
 // A completed public page must not attach ratings to a contradictory final score.
 const fixtureScore=String(fixture.status?.scoreStr??"").trim();
 if(fixtureScore){const score=/^(\d+)\s*-\s*(\d+)$/.exec(fixtureScore);if(!score||Number(score[1])!==hs||Number(score[2])!==as)throw Error("fixture score mismatch")}
 const seen=new Set();function players(team){return [...(Array.isArray(team.starters)?team.starters:[]),...(Array.isArray(team.subs)?team.subs:[])].flatMap(p=>{const rating=p?.performance?.rating;if(!Number.isSafeInteger(p?.id)||p.id<=0||seen.has(p.id)||!str(p.name)||typeof rating!=="number"||!Number.isFinite(rating)||rating<=0||rating>10)return [];seen.add(p.id);return [{id:p.id,name:str(p.name),rating,starter:(team.starters||[]).some(x=>x.id===p.id),best:p.performance?.playerOfTheMatch===true}]})}
 const hp=players(home),ap=players(away);if(!hp.length||!ap.length)throw Error("missing rated players");return {id,competition:key,date,home:str(fixture.home.name),away:str(fixture.away.name),hs,as,homePlayers:hp,awayPlayers:ap};
}
let ratingRequests=0;
async function saveMatchRatings(raw,m,key,dir,{lookbackDays=3,maxPerCompetition=8,maxRequests=80}={}){
 const dest=dir+"/matches."+key+".json",centerDest=dir+"/center."+key+".json";
 async function read(file){try{return JSON.parse(await fs.readFile(file,"utf8"))}catch{return null}}
 const prior=await read(dest),previousCenter=await read(centerDest),now=Date.now();
 const current=x=>x.competition===key&&x.date>=now-30*86400000&&x.date<=now;
 const rows=(prior?.competition===key&&Array.isArray(prior.matches)?prior.matches:[]).filter(current);
 const center=(previousCenter?.competition===key&&previousCenter.version===1&&Array.isArray(previousCenter.matches)?previousCenter.matches:[]).filter(current);
 const seen=new Set(rows.map(r=>String(r.id))),seenCenter=new Set(center.map(r=>String(r.id)));
 const beforeCount=rows.length,beforeCenter=center.length;
 const candidates=(raw.fixtures?.allMatches||[]).filter(x=>x?.status?.finished===true&&Date.parse(x.status.utcTime)>=now-lookbackDays*86400000&&Date.parse(x.status.utcTime)<=now&&(!seen.has(String(x.id))||!seenCenter.has(String(x.id)))).sort((a,b)=>Date.parse(b.status.utcTime)-Date.parse(a.status.utcTime)).slice(0,maxPerCompetition);
 for(const fixture of candidates){
  if(ratingRequests>=maxRequests||reader.refused)break;ratingRequests++;let page;
  try{page=await reader.match(fixture)}catch(e){console.log("MATCH_PAGE_SKIP",key,fixture.id,e.message);continue}
  if(!seen.has(String(fixture.id)))try{rows.push(normalizeMatchRatings(page,m,fixture,key))}catch(e){console.log("MATCH_RATING_SKIP",key,fixture.id,e.message)}
  if(!seenCenter.has(String(fixture.id)))try{const detail=normalizeCenterEvents(page,m,fixture,key);if(detail)center.push(detail)}catch(e){console.log("CENTER_EVENT_SKIP",key,fixture.id,e.message)}
 }
 async function save(file,data){const tmp=file+".tmp";await fs.writeFile(tmp,JSON.stringify(data)+"\n");await fs.rename(tmp,file)}
 if(rows.length>beforeCount){await save(dest,{source:"FotMob",competition:key,at:now,matches:rows});console.log("MATCH_RATING_COUNT",key,rows.length)}
 if(center.length>beforeCenter){await save(centerDest,{version:1,competition:key,at:now,matches:center});console.log("CENTER_EVENT_COUNT",key,center.length)}
}
// Match-center-only refresh: do not alter the competition, fixture or ranking snapshots.
export async function refreshCenterOnly({targets,dir="provider-data",lookbackDays=14,maxPerCompetition=4,maxRequests=80}={}){
 if(!Array.isArray(targets)||!targets.length||targets.some(k=>!Object.hasOwn(mapping,k))||!Number.isInteger(lookbackDays)||lookbackDays<1||lookbackDays>30||!Number.isInteger(maxPerCompetition)||maxPerCompetition<1||maxPerCompetition>12||!Number.isInteger(maxRequests)||maxRequests<1||maxRequests>80)throw Error("Invalid center refresh options");
 await fs.mkdir(dir,{recursive:true});ratingRequests=0;
 const results=[];
 for(const key of [...new Set(targets)]){
  if(reader.refused){results.push({key,status:"source-refused"});break}
  if(ratingRequests>=maxRequests){results.push({key,status:"budget-exhausted"});continue}
  try{const m=mapping[key],raw=await read(m);await saveMatchRatings(raw,m,key,dir,{lookbackDays,maxPerCompetition,maxRequests});results.push({key,status:"checked"})}
  catch(e){results.push({key,status:"unavailable",reason:String(e.message).slice(0,150)})}
 }
 console.log("CENTER_REFRESH_SUMMARY",JSON.stringify({requests:ratingRequests,results,sourceRefused:reader.refused}));
 return {requests:ratingRequests,results,sourceRefused:reader.refused};
}
export async function main({targets=null,dir="provider-data",lookbackDays=3,maxPerCompetition=8,maxRequests=80}={}){
 if(!Number.isInteger(lookbackDays)||lookbackDays<1||lookbackDays>30||!Number.isInteger(maxPerCompetition)||maxPerCompetition<1||maxPerCompetition>12||!Number.isInteger(maxRequests)||maxRequests<1||maxRequests>80)throw Error("Invalid bounded refresh options");
 ratingRequests=0;
 await fs.mkdir(dir,{recursive:true});let ok=0;
 const entries=targets?[...new Set(targets)].filter(k=>Object.hasOwn(mapping,k)).map(k=>[k,mapping[k]]):Object.entries(mapping);
 for(const [key,m] of entries){try{
 const raw=await read(m);const data=normalize(raw,key);const dest=dir+"/"+key+".json";let prior;try{prior=JSON.parse(await fs.readFile(dest,"utf8"))}catch{}
 const availableIndex=data.availableSeasons.indexOf(data.season);const past=availableIndex>=0?data.availableSeasons.slice(availableIndex+1,availableIndex+3):[];data.past=[];for(const previous of past){
  const cached=[...(Array.isArray(prior?.past)?prior.past:[]),prior?.previous].find(s=>s?.season===previous&&s.competition===key&&s.providerId===m.id);if(cached&&Array.isArray(cached.ratings)&&Array.isArray(cached.stats)&&cached.stats.length>=Math.min(5,data.stats.length))data.past.push(cached);
  else try{const hist=normalize(await read(m,previous),key,Date.now(),previous);data.past.push({source:hist.source,providerId:hist.providerId,competition:key,season:hist.season,at:hist.at,ratings:hist.ratings,stats:hist.stats});}catch(e){console.log("HISTORY_SKIP",key,e.message)}
 }
 if(data.past.length)data.previous=data.past[0];
 if(prior?.season===data.season&&prior?.totw?.players?.length===11)data.totw=prior.totw;
 try{await saveMatchRatings(raw,m,key,dir,{lookbackDays,maxPerCompetition,maxRequests})}catch(e){console.log("MATCH_RATING_ERROR",key,e.message)}
 if(prior?.season===data.season&&((prior.ratings?.length??0)>data.ratings.length||(prior.stats?.length??0)>data.stats.length||(prior.past?.length??0)>data.past.length||(prior.history?.length??0)>data.history.length)){console.log("PRESERVE_RICHER_SNAPSHOT",key,"current public page has less coverage");continue}
 const tmp=dest+".tmp";await fs.writeFile(tmp,JSON.stringify(data)+"\n");await fs.rename(tmp,dest);
 console.log("FOTMOB_VALIDATED",key,data.season,"ratings",data.ratings.length,"stats",data.stats.length,"history",data.history.length,"previous",data.previous?.season||"unavailable");ok++;
 }catch(e){console.log("FOTMOB_SKIP",key,e.message)}}
 if(!ok)process.exitCode=1;console.log("FOTMOB_COVERAGE",ok,entries.length);return {ok,total:entries.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
