import fs from "node:fs";
const snapshot=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
const samples=[...snapshot.competitions["tur.1"].matches.filter(m=>m.fotmobId==="5904816"),...snapshot.competitions.egy.matches.slice(0,2),...snapshot.competitions.egycup.matches.slice(0,2)];
for(const m of samples){
 try{
 const r=await fetch("https://www.fotmob.com/api/data/matchDetails?matchId="+encodeURIComponent(m.fotmobId),{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});
 if(!r.ok)throw Error("HTTP "+r.status);const d=await r.json();console.log("PAIR_PROBE",m.comp,m.fotmobId,JSON.stringify({general:d.general,contentKeys:Object.keys(d.content||{}),h2h:d.content?.h2h||d.h2h}).slice(0,18000));
 }catch(e){console.log("PAIR_PROBE_ERROR",m.fotmobId,e.message)}
}
