import fs from "node:fs";
import {pathToFileURL} from "node:url";
export const LEAGUES=["uefa.champions","eng.1","ksa.1","ksa.kings.cup","esp.1","ita.1","ger.1","fra.1","tur.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","afc.champions","fifa.world","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","uefa.nations","fifa.friendly","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","usa.1"];
export const REGIONAL=["egy","egylc","egycup","egysuper","tur.1","uae","usa.1"];
const MIN=60000,HOUR=60*MIN,DAY=24*HOUR;
// Refresh cadences the planner promises. The freshness gate derives its tolerance
// from these so a threshold can never drift away from what the planner actually does.
export const NEAR_REFRESH_MS=45*MIN,NEAR_LIVE_REFRESH_MS=20*MIN,FUTURE_REFRESH_MS=5*HOUR,GATE_SLACK_MS=15*MIN;
export const plannerMaxAgeMs=offset=>offset>2?FUTURE_REFRESH_MS:NEAR_REFRESH_MS;
const valid=(b,rows,now)=>b&&Array.isArray(b[rows])&&Number.isFinite(b.at)&&b.at>0&&b.at<=now+120000;
const interrupted=e=>/POSTPON|SUSPEND/i.test(e?.status?.type?.name||"");
const pending=e=>["pre","in"].includes(e?.status?.type?.state)&&!/CANCEL|POSTPON|ABANDON|FORFEIT/i.test(e?.status?.type?.name||"");
const recentFinal=(e,now)=>{const t=Date.parse(e?.date);return Number.isFinite(t)&&t<=now&&t>=now-8*HOUR&&e?.status?.type?.state==="post"&&e.status.type.completed===true&&!/CANCEL|POSTPON|ABANDON|FORFEIT|SUSPEND|UNVERIFIED/i.test(e.status.type.name||"")&&e.ksRetained!==true;};
export function planFreshness({now,readBoard,regional,leagues=LEAGUES,regions=REGIONAL,forceProbe=false}){
 if(!Number.isFinite(now))throw Error("invalid clock");
 const boards=[],regionalTargets=[],today=new Date(now),seen=new Set();
 for(let offset=-32;offset<=32;offset++){
  const date=new Date(today);date.setUTCDate(date.getUTCDate()+offset);
  const day=date.toISOString().slice(0,10).replaceAll("-","");
  const data=readBoard(day),end=Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+1,6);
  for(const league of leagues){
   const b=data?.day===day?data.boards?.[league]:null;let reason=null;
   if(!valid(b,"events",now))reason="missing_or_invalid";
   // Start refreshing before the consumer's 45-minute coverage deadline.
   // Today's and still-open historical boards need more lead time; future boards
   // have a six-hour consumer limit, so preserve their existing refresh cadence.
   // A day closes at 06:00Z the following morning. The consumer treats a closed day as
   // covered only by a board stamped at or after that close, so refresh a just-closed
   // day once after its close instead of waiting for the historical cadence.
   else if(offset===-1&&end<=now&&b.at<end)reason="post_close_coverage";
   else if(offset>=-1&&offset<=0&&now-b.at>=10*MIN&&now-b.at<20*MIN&&b.events.some(e=>recentFinal(e,now)))reason="recent_final_recheck";
   else if(offset>=-2&&offset<=2&&now-b.at>=((offset<=0&&end>now)||b.events.some(e=>pending(e)&&(e.status.type.state==="in"||Number.isFinite(Date.parse(e.date))&&Date.parse(e.date)>now))?NEAR_LIVE_REFRESH_MS:NEAR_REFRESH_MS))reason="near_day_due";
   else if(offset>2&&now-b.at>=FUTURE_REFRESH_MS)reason="future_due";
   else if(offset>=-7&&offset<0&&b.events.some(interrupted)&&now-b.at>=HOUR)reason="interrupted_fixture_recheck";
   else if(offset< -2&&b.at<end&&now-b.at>=HOUR)reason="historical_coverage_due";
   else if(offset< -2&&b.events.some(pending)&&now-b.at>=5*HOUR)reason="historical_pending_due";
   if(reason){const key=day+"|"+league;boards.push({key,reason});seen.add(key)}
  }
 }
 for(const comp of regions){const b=regional?.competitions?.[comp];if(!valid(b,"matches",now)||now-b.at>=20*MIN)regionalTargets.push(comp)}
 if(forceProbe){
  const day=today.toISOString().slice(0,10).replaceAll("-","");
  const key=day+"|eng.1";
  if(!seen.has(key))boards.push({key,reason:"qa_probe"});
  if(!regionalTargets.includes("uae"))regionalTargets.push("uae");
 }
 return {plannedAt:now,boards,regional:regionalTargets,needed:!!(boards.length||regionalTargets.length)};
}
export function verifyRefreshed(plan,readBoard,regional,now=Date.now()){
 if(!Number.isFinite(plan.plannedAt)||plan.plannedAt>now+120000)throw Error("invalid plan timestamp");
 for(const {key} of plan.boards){const [day,comp]=key.split("|"),b=readBoard(day)?.boards?.[comp];if(!valid(b,"events",now)||b.at<plan.plannedAt)throw Error("Target not refreshed: "+key)}
 for(const comp of plan.regional){const b=regional?.competitions?.[comp];if(!valid(b,"matches",now)||b.at<plan.plannedAt)throw Error("Regional target not refreshed: "+comp)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const read=path=>{try{return JSON.parse(fs.readFileSync(path,"utf8"))}catch{return null}};
 if(process.argv.includes("--verify")){verifyRefreshed(read("freshness-plan.json"),day=>read("scoreboards/"+day+".json"),read("egypt-fixtures.json"));console.log("ALL_TARGETS_REFRESHED_PASS");process.exit(0)}
 const plan=planFreshness({now:Date.now(),readBoard:day=>read("scoreboards/"+day+".json"),regional:read("egypt-fixtures.json"),forceProbe:process.argv.includes("--qa-probe")});
 fs.writeFileSync("freshness-plan.json",JSON.stringify(plan,null,2)+"\n");
 console.log("FRESHNESS_PLAN",JSON.stringify({needed:plan.needed,boardCount:plan.boards.length,regional:plan.regional,reasonCounts:plan.boards.reduce((a,x)=>(a[x.reason]=(a[x.reason]||0)+1,a),{})}));
 if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,"needed="+plan.needed+"\nboards="+JSON.stringify(plan.boards.map(x=>x.key))+"\nregional="+JSON.stringify(plan.regional)+"\n");
}
