import fs from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const mapping={"eng.1":{"id":47,"country":"ENG","name":"Premier League"},"egy":{"id":519,"country":"EGY","name":"Premier League"},"esp.1":{"id":87,"country":"ESP","name":"LaLiga"},"ita.1":{"id":55,"country":"ITA","name":"Serie A"},"ger.1":{"id":54,"country":"GER","name":"Bundesliga"},"fra.1":{"id":53,"country":"FRA","name":"Ligue 1"},"ksa.1":{"id":536,"country":"KSA","name":"Saudi Pro League"},"uefa.champions":{"id":42,"country":"INT","name":"Champions League"},"uefa.europa":{"id":73,"country":"INT","name":"Europa League"},"uefa.europa.conf":{"id":10216,"country":"INT","name":"Conference League"},"usa.1":{"id":130,"country":"USA","name":"MLS"},"afc.champions":{"id":525,"country":"INT","name":"AFC Champions League Elite"},"caf.champions":{"id":526,"country":"INT","name":"CAF Champions League"},"caf.confed":{"id":9468,"country":"INT","name":"CAF Confed Cup"},"caf.supercup":{"id":9467,"country":"INT","name":"CAF Super Cup"},"egycup":{"id":9941,"country":"EGY","name":"Egypt Cup"},"egysuper":{"id":10314,"country":"EGY","name":"Super Cup"},"eng.fa":{"id":132,"country":"ENG","name":"FA Cup"},"esp.copa_del_rey":{"id":138,"country":"ESP","name":"Copa del Rey"},"ita.coppa_italia":{"id":141,"country":"ITA","name":"Coppa Italia"},"ksa.kings.cup":{"id":9942,"country":"KSA","name":"King's Cup"},"fifa.world":{"id":77,"country":"INT","name":"World Cup"},"caf.nations":{"id":289,"country":"INT","name":"Africa Cup of Nations"},"uefa.euro":{"id":50,"country":"INT","name":"EURO"},"afc.asian.cup":{"id":290,"country":"INT","name":"Asian Cup"},"conmebol.america":{"id":44,"country":"INT","name":"Copa America"}};
const labels={rating_team:"تقييم الفرق",goals_team_match:"الأهداف لكل مباراة",goals_conceded_team_match:"الأهداف المستقبلة لكل مباراة",possession_percentage_team:"الاستحواذ (%)",clean_sheet_team:"الشباك النظيفة"};
const str=v=>typeof v==="string"?v.trim().slice(0,160):"";
const season=v=>typeof v==="string"&&new RegExp("^[0-9]{4}(/[0-9]{4})?$").test(v);
function ranked(rows){const seen=new Set();return (Array.isArray(rows)?rows:[]).flatMap(p=>{if(!p||!Number.isSafeInteger(p.id)||p.id<=0||seen.has(p.id)||!str(p.name))return [];const val=p.stat?.value??p.rating??p.value;if(typeof val!=="number"||!Number.isFinite(val)||val<0||val>10)return [];seen.add(p.id);return [{id:p.id,name:str(p.name),team:str(p.teamName),value:val}] }).slice(0,3)}
export function normalize(v,key,now=Date.now(),requestedSeason=null){
 const m=mapping[key],d=v?.details;
 if(!m||d?.id!==m.id||d?.country!==m.country||d?.name!==m.name||!season(d.selectedSeason)||d.selectedSeason!==(requestedSeason||d.latestSeason))throw Error("league or current season identity mismatch");
 const ratings=ranked(v.overview?.topPlayers?.byRating?.players);
 const stats=(Array.isArray(v.stats?.teams)?v.stats.teams:[]).flatMap(s=>{if(!Object.hasOwn(labels,s?.name)||!str(s.participant?.name))return [];const p=s.participant,val=p.stat?.value??p.value;if(typeof val!=="number"||!Number.isFinite(val)||val<0||(s.name==="rating_team"&&val>10)||(s.name==="possession_percentage_team"&&val>100))return [];return [{key:s.name,label:labels[s.name],team:str(p.name),value:val}]});
 const history=[],seen=new Set();for(const s of Array.isArray(v.seasons)?v.seasons:[]){const k=s?.seasonName;if(!season(k)||k===d.latestSeason||seen.has(k)||s.winner?.winner!==true||s.winner.seasonName!==k||!str(s.winner.name))continue;seen.add(k);history.push({season:k,winner:str(s.winner.name)})}
 const available=[...new Set((Array.isArray(v.allAvailableSeasons)?v.allAvailableSeasons:[]).filter(season))];
 if(!ratings.length&&!stats.length&&!history.length)throw Error("no validated data");
 return {source:"FotMob",providerId:m.id,competition:key,season:d.selectedSeason,at:now,ratings,stats,history,availableSeasons:available,hasTotw:v.overview?.hasTotw===true};
}
async function read(m,season){const url=new URL("https://www.fotmob.com/api/data/leagues");url.searchParams.set("id",String(m.id));if(season)url.searchParams.set("season",season);const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});if(!response.ok)throw Error("HTTP "+response.status);if(!(response.headers.get("content-type")||"").includes("json"))throw Error("not JSON");return response.json()}
async function main(){
 const dir="provider-data";await fs.mkdir(dir,{recursive:true});let ok=0;
 for(const [key,m] of Object.entries(mapping)){try{
 const data=normalize(await read(m),key);const dest=dir+"/"+key+".json";let prior;try{prior=JSON.parse(await fs.readFile(dest,"utf8"))}catch{}
 const previous=data.availableSeasons[data.availableSeasons.indexOf(data.season)+1];if(data.availableSeasons.includes(data.season)&&previous&&previous!==data.season){
  const cached=prior?.previous;if(cached?.season===previous&&cached.competition===key&&cached.providerId===m.id)data.previous=cached;
  else try{const hist=normalize(await read(m,previous),key,Date.now(),previous);data.previous={source:hist.source,providerId:hist.providerId,competition:key,season:hist.season,at:hist.at,ratings:hist.ratings,stats:hist.stats};}catch(e){console.log("HISTORY_SKIP",key,e.message)}
 }
 const tmp=dest+".tmp";await fs.writeFile(tmp,JSON.stringify(data)+"\n");await fs.rename(tmp,dest);
 console.log("FOTMOB_VALIDATED",key,data.season,"ratings",data.ratings.length,"stats",data.stats.length,"history",data.history.length,"previous",data.previous?.season||"unavailable");ok++;
 }catch(e){console.log("FOTMOB_SKIP",key,e.message)}}
 if(!ok)process.exitCode=1;console.log("FOTMOB_COVERAGE",ok,Object.keys(mapping).length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
