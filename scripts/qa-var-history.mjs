import fs from "node:fs";
const raw=fs.readFileSync("live.js","utf8");
const ids=new Function(raw.slice(raw.indexOf("function KSGoalIds"),raw.indexOf("function KE("))+";return KSGoalIds;")();
const stats={scoreboards:0,failed:0,scoredMatches:0,scoreboardUsable:0,scoreboardGoals:0,summaryChecked:0,summaryUsable:0,summaryGoals:0,varEvents:0,explicitDisallowed:0};
const candidates=[], samples=[], visited=new Set();
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
function inspect(list,source,match){if(!Array.isArray(list))return;const types=[...new Set(list.map(x=>String(x?.type?.text||"")).filter(Boolean))];for(const x of list){const label=String(x?.type?.text||"");if(/\bvar\b|disallow|overturn|video review/i.test(label)){stats.varEvents++;if(/disallow|overturn/i.test(label))stats.explicitDisallowed++;console.log("REVIEW EVENT",JSON.stringify({source,match,type:label,scoringPlay:x.scoringPlay,hasId:x.id!=null}));}}return types}
for(const offset of [-1,-2]){
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+offset*86400000)).replaceAll("-","");
 for(const league of ["eng.1","ita.1","esp.1"]){
  try{const j=await get("https://site.api.espn.com/apis/site/v2/sports/soccer/"+league+"/scoreboard?dates="+day);stats.scoreboards++;
   for(const e of j.events||[]){const c=e.competitions?.[0],h=c?.competitors?.find(x=>x.homeAway==="home"),a=c?.competitors?.find(x=>x.homeAway==="away"),key=league+":"+e.id;if(visited.has(key)||!h||!a||e.status?.type?.state!=="post"||!/^\d+$/.test(String(h.score))||!/^\d+$/.test(String(a.score))||Number(h.score)+Number(a.score)===0)continue;visited.add(key);stats.scoredMatches++;const match={league,id:e.id,home:h.team?.displayName,away:a.team?.displayName,hs:Number(h.score),as:Number(a.score),homeId:h.team?.id,awayId:a.team?.id};const list=ids(c.details,match.homeId,match.awayId,match.hs,match.as);if(list){stats.scoreboardUsable++;stats.scoreboardGoals+=list.length}const types=inspect(c.details,"scoreboard",key);samples.push({match:key,score:[match.hs,match.as],goalIdsUsable:!!list,details:Array.isArray(c.details)?c.details.length:null,types});candidates.push({...match,usable:!!list});}
  }catch(e){stats.failed++;console.log("SOURCE SKIP",league,day,e.message)}
 }
}
for(const m of candidates.sort((a,b)=>Number(a.usable)-Number(b.usable)).slice(0,8)){
 try{const j=await get("https://site.api.espn.com/apis/site/v2/sports/soccer/"+m.league+"/summary?event="+encodeURIComponent(m.id));stats.summaryChecked++;const ev=j.keyEvents;const list=ids(ev,m.homeId,m.awayId,m.hs,m.as);if(list){stats.summaryUsable++;stats.summaryGoals+=list.length}const types=inspect(ev,"summary",m.league+":"+m.id);console.log("SUMMARY SAMPLE",JSON.stringify({match:m.league+":"+m.id,home:m.home,away:m.away,score:[m.hs,m.as],events:Array.isArray(ev)?ev.length:null,goalIdsUsable:!!list,types,goalFields:(ev||[]).filter(x=>x.scoringPlay===true).slice(0,1).map(x=>Object.keys(x))}));}catch(e){console.log("SUMMARY SKIP",m.league,m.id,e.message)}
}
console.log("SCOREBOARD SAMPLES",JSON.stringify(samples));
console.log("VAR AUDIT",JSON.stringify(stats));
if(!stats.scoreboards||!stats.scoredMatches)process.exitCode=1;
