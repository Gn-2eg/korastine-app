import fs from "node:fs";
import {audit} from "./audit-h2h.mjs";
const a=await audit("probe-report.json");
const targets=a.missing.filter(x=>x.source==="espn");let count=0;
for(const m of targets){
 if(count>=6)break;const key=m.date.slice(0,10).replaceAll("-","");let boards;try{boards=JSON.parse(fs.readFileSync("scoreboards/"+key+".json"))}catch{continue}
 const e=boards.boards[m.comp]?.events?.find(e=>Date.parse(e.date)===Date.parse(m.date)&&e.competitions?.[0]?.competitors?.some(c=>c.homeAway==="home"&&c.team.displayName===m.home));if(!e)continue;
 count++;
 try{const r=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+m.comp+"/summary?event="+e.id,{signal:AbortSignal.timeout(12000)});const j=await r.json();console.log("ESPN_PAIR_PROBE",m.comp,e.id,m.home,m.away,JSON.stringify({keys:Object.keys(j),header:{id:j.header?.id,competitors:j.header?.competitions?.[0]?.competitors?.map(c=>({side:c.homeAway,id:c.team?.id}))},seasonseries:j.seasonseries}).slice(0,16000))}catch(e){console.log("ESPN_PAIR_PROBE_ERROR",e.message)}
}
