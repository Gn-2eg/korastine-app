import fs from "node:fs/promises";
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
async function read(m,season){const url=new URL("https://www.fotmob.com/api/data/leagues");url.searchParams.set("id",String(m.id));if(season)url.searchParams.set("season",season);const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!response.ok)throw Error("HTTP "+response.status);if(!(response.headers.get("content-type")||"").includes("json"))throw Error("not JSON");return response.json()}
export function fullRatings(deep,raw,baseline){
 const teams=new Map((raw.fixtures?.fixtureInfo?.teams||[]).map(t=>[String(t.id),str(t.name)]));
 const rows=Array.isArray(deep?.statsData)?deep.statsData:[],seen=new Set(),out=[];
 for(const r of rows){const val=r?.statValue?.value;if(r?.type!=="players"||r.statValue?.name!=="rating"||!Number.isSafeInteger(r.id)||r.id<=0||seen.has(r.id)||!str(r.name)||!Number.isFinite(val)||val<0||val>10||!Number.isInteger(r.rank)||r.rank<1||!teams.has(String(r.teamId)))continue;seen.add(r.id);out.push({id:r.id,name:str(r.name),team:teams.get(String(r.teamId)),value:val,rank:r.rank})}
 out.sort((a,b)=>a.rank-b.rank);
 if(out.length<=baseline.length||!baseline.length||!baseline.every(p=>out.some(r=>r.id===p.id&&Math.abs(r.value-p.value)<=0.015)))return baseline;
 return out.slice(0,50);
}
async function enrichRatings(data,raw,m){
 const link=raw.stats?.seasonStatLinks?.find(s=>s.Name===data.season&&s.TemplateId===m.id);
 if(!data.ratings.length||!Number.isSafeInteger(link?.TournamentId))return data;
 try{const u=new URL("https://www.fotmob.com/api/data/leagueseasondeepstats");u.searchParams.set("id",String(m.id));u.searchParams.set("season",String(link.TournamentId));u.searchParams.set("type","players");u.searchParams.set("stat","rating");const r=await fetch(u,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok)throw Error("HTTP "+r.status);data.ratings=fullRatings(await r.json(),raw,data.ratings);console.log("RATINGS_COUNT",data.competition,data.ratings.length)}catch(e){console.log("RATINGS_FALLBACK",data.competition,e.message)}
 return data;
}
export function normalizeTotw(players,raw,round){
 if(!Array.isArray(players)||players.length!==11||typeof round!=="string"||!round.trim())throw Error("incomplete team");
 const fixtures=new Map((raw.fixtures?.allMatches||[]).filter(m=>m?.status?.finished===true&&[m.round,m.roundName].some(r=>String(r)===round)).map(m=>[String(m.id),m]));
 const teams=new Map((raw.fixtures?.fixtureInfo?.teams||[]).map(t=>[String(t.id),str(t.name)]));
 const seen=new Set(),out=[];
 for(const p of players){const match=fixtures.get(String(p?.matchId)),id=p?.id,teamId=String(p?.teamId),rating=Number(p?.rating?.num),name=str(p?.name?.fullName);if(!match||![match.home?.id,match.away?.id].some(v=>String(v)===teamId)||!teams.has(teamId)||!Number.isSafeInteger(id)||id<=0||seen.has(id)||!name||typeof p.rating?.num!=="string"||!p.rating.num.trim()||!Number.isFinite(rating)||rating<=0||rating>10)throw Error("team identity or rating invalid");seen.add(id);out.push({id,name,team:teams.get(teamId),rating})}
 return {round,players:out};
}
async function addTotw(data,raw,m,prior){
 if(!data.hasTotw)return;
 try{const q="leagueId="+m.id+"&season="+encodeURIComponent(data.season);
 const fetchJson=async path=>{const r=await fetch("https://www.fotmob.com/api/data/"+path,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok||!(r.headers.get("content-type")||"").includes("json"))throw Error("HTTP "+r.status);return r.json()};
 const rounds=await fetchJson("team-of-the-week/rounds?"+q);const last=rounds?.last;if(last?.isCompleted!==true||typeof last.roundId!=="string"||!Array.isArray(rounds.rounds)||!rounds.rounds.some(r=>r.roundId===last.roundId&&r.isCompleted===true))throw Error("no completed round");
 if(prior?.season===data.season&&prior?.totw?.round===last.roundId&&prior.totw.players?.length===11){data.totw=prior.totw;return}
 data.totw={...normalizeTotw(await fetchJson("team-of-the-week/team?"+q+"&roundId="+encodeURIComponent(last.roundId)),raw,last.roundId),at:Date.now()};console.log("TOTW_VALIDATED",data.competition,data.totw.round,data.totw.players.length);
 }catch(e){console.log("TOTW_SKIP",data.competition,e.message);if(prior?.season===data.season&&prior?.totw?.players?.length===11)data.totw=prior.totw}
}
export function normalizeMatchRatings(v,m,fixture,key){
 const id=String(fixture.id),date=Date.parse(fixture.status?.utcTime),g=v?.general,h=v?.header,l=v?.content?.lineup,ht=h?.teams?.[0],at=h?.teams?.[1],home=l?.homeTeam,away=l?.awayTeam;
 if(!Number.isFinite(date)||fixture.status?.finished!==true||h?.status?.finished!==true||String(g?.matchId)!==id||g?.leagueId!==m.id||String(l?.matchId)!==id||Date.parse(h.status.utcTime)!==date||String(g.homeTeam?.id)!==String(fixture.home?.id)||String(g.awayTeam?.id)!==String(fixture.away?.id)||String(home?.id)!==String(fixture.home?.id)||String(away?.id)!==String(fixture.away?.id)||String(ht?.id)!==String(home.id)||String(at?.id)!==String(away.id))throw Error("match identity mismatch");
 const hs=ht.score,as=at.score;if(!Number.isInteger(hs)||hs<0||!Number.isInteger(as)||as<0||!str(fixture.home?.name)||!str(fixture.away?.name))throw Error("invalid score or team");
 const seen=new Set();function players(team){return [...(Array.isArray(team.starters)?team.starters:[]),...(Array.isArray(team.subs)?team.subs:[])].flatMap(p=>{const rating=p?.performance?.rating;if(!Number.isSafeInteger(p?.id)||p.id<=0||seen.has(p.id)||!str(p.name)||typeof rating!=="number"||!Number.isFinite(rating)||rating<=0||rating>10)return [];seen.add(p.id);return [{id:p.id,name:str(p.name),rating,starter:(team.starters||[]).some(x=>x.id===p.id),best:p.performance?.playerOfTheMatch===true}]})}
 const hp=players(home),ap=players(away);if(!hp.length||!ap.length)throw Error("missing rated players");return {id,competition:key,date,home:str(fixture.home.name),away:str(fixture.away.name),hs,as,homePlayers:hp,awayPlayers:ap};
}
let ratingRequests=0;
async function saveMatchRatings(raw,m,key,dir){
 const dest=dir+"/matches."+key+".json";let prior;try{prior=JSON.parse(await fs.readFile(dest,"utf8"))}catch{}
 const now=Date.now(),rows=(prior?.competition===key&&Array.isArray(prior.matches)?prior.matches:[]).filter(r=>r.competition===key&&r.date>=now-30*86400000&&r.date<=now);
 const seen=new Set(rows.map(r=>r.id));const candidates=(raw.fixtures?.allMatches||[]).filter(x=>x?.status?.finished===true&&Date.parse(x.status.utcTime)>=now-3*86400000&&Date.parse(x.status.utcTime)<=now&&!seen.has(String(x.id))).sort((a,b)=>Date.parse(b.status.utcTime)-Date.parse(a.status.utcTime)).slice(0,8);
 for(const fixture of candidates){if(ratingRequests>=80)break;ratingRequests++;try{const response=await fetch("https://www.fotmob.com/api/data/matchDetails?matchId="+encodeURIComponent(fixture.id),{headers:{accept:"application/json"},signal:AbortSignal.timeout(8000),redirect:"error"});if(!response.ok)throw Error("HTTP "+response.status);rows.push(normalizeMatchRatings(await response.json(),m,fixture,key));}catch(e){console.log("MATCH_RATING_SKIP",key,fixture.id,e.message)}}
 if(rows.length){const tmp=dest+".tmp";await fs.writeFile(tmp,JSON.stringify({source:"FotMob",competition:key,at:now,matches:rows})+"\n");await fs.rename(tmp,dest);console.log("MATCH_RATING_COUNT",key,rows.length)}
}
async function main(){
 const dir="provider-data";await fs.mkdir(dir,{recursive:true});let ok=0;
 for(const [key,m] of Object.entries(mapping)){try{
 const raw=await read(m);const data=await enrichRatings(normalize(raw,key),raw,m);const dest=dir+"/"+key+".json";let prior;try{prior=JSON.parse(await fs.readFile(dest,"utf8"))}catch{}
 const availableIndex=data.availableSeasons.indexOf(data.season);const past=availableIndex>=0?data.availableSeasons.slice(availableIndex+1,availableIndex+3):[];data.past=[];for(const previous of past){
  const cached=[...(Array.isArray(prior?.past)?prior.past:[]),prior?.previous].find(s=>s?.season===previous&&s.competition===key&&s.providerId===m.id);if(cached&&Array.isArray(cached.ratings)&&Array.isArray(cached.stats)&&cached.stats.length>=Math.min(5,data.stats.length))data.past.push(cached);
  else try{const hist=normalize(await read(m,previous),key,Date.now(),previous);data.past.push({source:hist.source,providerId:hist.providerId,competition:key,season:hist.season,at:hist.at,ratings:hist.ratings,stats:hist.stats});}catch(e){console.log("HISTORY_SKIP",key,e.message)}
 }
 if(data.past.length)data.previous=data.past[0];
 await addTotw(data,raw,m,prior);
 try{await saveMatchRatings(raw,m,key,dir)}catch(e){console.log("MATCH_RATING_ERROR",key,e.message)}
 const tmp=dest+".tmp";await fs.writeFile(tmp,JSON.stringify(data)+"\n");await fs.rename(tmp,dest);
 console.log("FOTMOB_VALIDATED",key,data.season,"ratings",data.ratings.length,"stats",data.stats.length,"history",data.history.length,"previous",data.previous?.season||"unavailable");ok++;
 }catch(e){console.log("FOTMOB_SKIP",key,e.message)}}
 if(!ok)process.exitCode=1;console.log("FOTMOB_COVERAGE",ok,Object.keys(mapping).length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
