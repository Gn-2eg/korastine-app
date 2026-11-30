import fs from "node:fs";
const regional=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
for(const comp of ["egy","egylc","egycup","tur.1","uae"]){
 const rows=regional.competitions[comp]?.matches||[];
 for(const m of rows.filter(x=>x.status==="ft"&&x.fotmobId).slice(-2)){
 try{const r=await fetch("https://www.fotmob.com/api/data/matchDetails?matchId="+m.fotmobId,{signal:AbortSignal.timeout(12000)});const j=await r.json(),c=j.content||{};console.log("MOMENTUM_DIRECT",comp,m.fotmobId,JSON.stringify({general:{matchId:j.general?.matchId,homeTeam:j.general?.homeTeam,awayTeam:j.general?.awayTeam,leagueId:j.general?.leagueId,matchTimeUTC:j.general?.matchTimeUTC},momentum:c.momentum,shotmap:{keys:Object.keys(c.shotmap||{}),sample:c.shotmap?.shots?.slice(0,2)},headerStatus:j.header?.status}).slice(0,10000))}catch(e){console.log("PROBE_ERROR",e.message)}
 }
}
const board=JSON.parse(fs.readFileSync("scoreboards/20261129.json","utf8"));
for(const comp of ["eng.1","esp.1","ger.1","ita.1"]){
 const e=board.boards[comp]?.events?.find(e=>e.status?.type?.completed);
 if(!e)continue;
 try{const r=await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/"+comp+"/summary?event="+e.id,{signal:AbortSignal.timeout(12000)});const j=await r.json();const c=j.commentary;console.log("MOMENTUM_ESPN",comp,e.id,JSON.stringify({keys:Object.keys(j),commentaryCount:Array.isArray(c)?c.length:0,commentarySample:Array.isArray(c)?c.slice(0,8):c,plays:j.plays?.slice?.(0,2),keyEvents:j.keyEvents?.slice(0,2),stats:j.boxscore?.teams?.map(t=>({id:t.team?.id,stats:t.statistics?.filter(s=>["totalShots","shotsOnTarget","wonCorners"].includes(s.name))}))}).slice(0,18000))}catch(e){console.log("PROBE_ERROR",e.message)}
}
