import fs from "node:fs";
const raw=fs.readFileSync("live.js","utf8");
const extract=raw.slice(raw.indexOf("function KSGoalIds"),raw.indexOf("function KE("));
const ids=new Function(extract+";return KSGoalIds;")();
let total=0, usable=0, goals=0, varMentions=0, failed=0;
const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).replaceAll("-","");
for(const league of ["eng.1","ita.1","esp.1"]){
 try{
 const r=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+league+"/scoreboard?dates="+day,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();
 for(const e of j.events||[]){const c=e.competitions?.[0],h=c?.competitors?.find(x=>x.homeAway==="home"),a=c?.competitors?.find(x=>x.homeAway==="away");if(!h||!a||!/^\d+$/.test(String(h.score))||!/^\d+$/.test(String(a.score)))continue;total++;const list=ids(c.details,h.team?.id,a.team?.id,Number(h.score),Number(a.score));if(list){usable++;goals+=list.length}varMentions+=(c.details||[]).filter(x=>/var|disallow|overturn/i.test(String(x.type?.text||""))).length;}
 }catch(e){failed++;console.log("SOURCE SKIP",league,e.message)}
}
console.log("EVENT AUDIT",JSON.stringify({total,usable,goals,varMentions,failed}));
if(failed===3)process.exitCode=1;
