import fs from "node:fs/promises";
import {partitionReviewedRetained} from "./reviewed-fixture-exclusions.mjs";
import {mergeBoardObservations} from "./board-observations.mjs";
import {reconcileScoreboards} from "./reconcile-scoreboards.mjs";
import {applyWinwinChannel,refreshWinwinBoards} from "./winwin-enrichment.mjs";
import {retainSummaryVenue,enrichSummaryVenues} from "./venue-enrichment.mjs";
export const leagues=["uefa.champions","eng.1","ksa.1","ksa.kings.cup","esp.1","ita.1","ger.1","fra.1","tur.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","afc.champions","fifa.world","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","uefa.nations","fifa.friendly","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","usa.1"];
const initial=process.env.KS_INITIAL==="1",now=new Date(),days=[],targets=process.env.KS_REPAIR_BOARDS?new Set(JSON.parse(process.env.KS_REPAIR_BOARDS)):null;
const key=d=>d.toISOString().slice(0,10).replaceAll("-","");
for(let offset=-32;offset<=32;offset++){const d=new Date(now);d.setUTCDate(d.getUTCDate()+offset);days.push({day:key(d),offset})}
await fs.mkdir("scoreboards",{recursive:true});
let errors=0,ok=0,missing=0;
for(const {day,offset} of days){
 const path="scoreboards/"+day+".json";let prior;
 try{prior=JSON.parse(await fs.readFile(path,"utf8"))}catch{}
 const boards=prior?.day===day&&prior.boards?prior.boards:{};
 const todo=leagues.filter(league=>{
  if(targets)return targets.has(day+"|"+league);
  const b=boards[league];if(!b||!Array.isArray(b.events)||!Number.isFinite(b.at))return true;
  if(initial)return false;
  if(offset>=-2&&offset<=2)return true;
  if(offset>2)return process.env.KS_REFRESH_FUTURE==="1"||Date.now()-b.at>=6*3600000;
  const boardEnd=Date.UTC(Number(day.slice(0,4)),Number(day.slice(4,6))-1,Number(day.slice(6,8))+1,6);
  // A historical board captured before the provider day ended cannot prove complete coverage, even if empty.
  if(b.at<boardEnd&&Date.now()-b.at>=3600000)return true;
  return b.events.some(e=>(e.status?.type?.state==="in"||e.status?.type?.state==="pre")&&!/CANCEL|POSTPON|ABANDON|FORFEIT/i.test(e.status?.type?.name||""))&&Date.now()-b.at>=6*3600000;
 });
 let index=0;
 await Promise.all(Array.from({length:6},async()=>{while(index<todo.length){const league=todo[index++];let last;
 for(let attempt=0;attempt<2;attempt++){try{
 const response=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+league+"/scoreboard?dates="+day,{signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error("HTTP "+response.status);const v=await response.json();if(!Array.isArray(v.events))throw Error("invalid response");
 const events=v.events.map(e=>({id:e.id,date:e.date,status:e.status,ifNecessary:e.ifNecessary,competitions:(e.competitions||[]).slice(0,1).map(c=>({competitors:c.competitors,details:c.details,venue:c.venue,ifNecessary:c.ifNecessary}))}));
 const observedAt=Date.now(),merged=mergeBoardObservations(boards[league],events,observedAt);if(merged.retained.length)console.log("RETAINED_OBSERVATIONS",day,league,JSON.stringify(merged.retained));
 const previous=new Map((boards[league]?.events??[]).map(e=>[String(e.id),e]));
 const reviewed=partitionReviewedRetained(league,merged.events);if(reviewed.excluded.length)console.log("REVIEWED_FIXTURE_EXCLUSION",day,JSON.stringify(reviewed.excluded));
 const enriched=reviewed.events.map(e=>retainSummaryVenue(applyWinwinChannel(e,previous.get(String(e.id))?.ksComplement),previous.get(String(e.id)),observedAt));
 boards[league]={at:observedAt,events:enriched,leagues:(v.leagues||[]).slice(0,1).map(l=>({logos:l.logos}))};ok++;last=null;break;
 }catch(e){last=e;if(attempt===0)await new Promise(r=>setTimeout(r,350))}}
 if(last){errors++;console.log("SOURCE_SKIP",day,league,last.message)}
 }}));
 const covered=leagues.filter(l=>Array.isArray(boards[l]?.events)&&Number.isFinite(boards[l]?.at)).length;
 missing+=leagues.length-covered;
 if(todo.length&&covered)await fs.writeFile(path,JSON.stringify({day,boards})+"\n");
 console.log("DAY_SNAPSHOT",day,covered,leagues.reduce((n,l)=>n+(boards[l]?.events?.length||0),0));
}
const reconciliation=await reconcileScoreboards("scoreboards");
console.log("CROSS_DAY_RECONCILIATION",JSON.stringify(reconciliation));
if(!targets&&!initial)try{console.log("WINWIN_REFRESH",JSON.stringify(await refreshWinwinBoards("scoreboards")))}catch(e){console.log("WINWIN_SKIP",e.message)}
if(!targets&&!initial)try{console.log("VENUE_REFRESH",JSON.stringify(await enrichSummaryVenues("scoreboards")))}catch(e){console.log("VENUE_SKIP",e.message)}
console.log("SNAPSHOT_REFRESH",JSON.stringify({days:days.length,ok,errors,missing}));
if(initial&&missing||!ok&&errors||targets&&errors)process.exitCode=1;
