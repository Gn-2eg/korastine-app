import assert from "node:assert/strict";
import fs from "node:fs";
const code=fs.readFileSync("live.js","utf8");
const w={};
const L=new Function("window","localStorage",code+";return window.KS_LIVE")(w,{getItem:()=>null,setItem:()=>{}});
const t=Date.parse("2026-12-02T15:00:00Z");
const m={comp:"egylc",source:"espn",eid:"10",date:t,home:"Pyramids",away:"Modern Sport",status:"ft",hs:4,as:2};
const b={comp:"egycap",source:"other",sourceId:"20",date:t,home:"Pyramids",away:"Modern Sport",status:"upcoming",venue:"Stadium"};
const rows=L.uniqueFixtures([m,b]);
assert.equal(rows.length,1);assert.equal(rows[0].comp,"egylc");assert.equal(rows[0].eid,"10");assert.equal(rows[0].status,"ft");assert.equal(rows[0].venue,"Stadium");assert.equal(m.venue,undefined);
assert.equal(L.uniqueFixtures([m,{...b,comp:"egy"}]).length,2);
assert.equal(L.uniqueFixtures([m,{...b,date:t+86400000}]).length,2);
assert.equal(L.uniqueFixtures([m,{...b,home:m.away,away:m.home}]).length,2);
assert.equal(L.uniqueFixtures([m,{...m,date:t+60000}]).length,1);
assert.equal(L.uniqueFixtures([{...m,home:"TBD",away:"B"},{...b,home:"TBD",away:"B"}]).length,2);
const c={comp:"caf.confed",source:"espn",eid:"111",home:"CR Belouizdad",away:"Douanes",date:t};
assert.equal(L.uniqueFixtures([c,{...c,source:"other",eid:undefined,sourceId:"222",away:"AS Douanes"}]).length,1);
assert.equal(new Set(L.COMPS.map(x=>x.id)).size,L.COMPS.length);
assert.ok(!L.COMPS.some(x=>x.id==="egycap"));
console.log("DEDUP PASS cross-source IDs, aliases, legacy competition, metadata, distinct dates and competitions, placeholders, reversed teams");

const midnight=Date.parse("2026-12-03T00:00:00+02:00"),before=midnight-15*60000,after=midnight+15*60000;
const early={comp:"eng.1",source:"espn",eid:"90001",home:"Arsenal",away:"Chelsea",date:before,status:"upcoming",ksBoardAt:100};
const moved={...early,date:after,ksBoardAt:200};
for(const pair of [[early,moved],[moved,early]]){
 const yesterday=L.canonicalDayForQA(pair,null,midnight-86400000,midnight);
 const today=L.canonicalDayForQA(pair,null,midnight,midnight+86400000);
 assert.equal(yesterday.length,0);
 assert.equal(today.length,1);
 assert.equal(today[0].eid,"90001");
 assert.equal(today[0].date,after);
}
const finished={...early,status:"ft",hs:2,as:0,ksBoardAt:100};
assert.equal(L.uniqueFixtures([finished,moved])[0].status,"ft");
assert.equal(L.uniqueFixtures([moved,finished])[0].status,"ft");
const replay={...moved,eid:"90002",date:after+86400000};
assert.equal(L.uniqueFixtures([moved,replay]).length,2);
const reverse={...moved,eid:"90003",home:"Chelsea",away:"Arsenal"};
assert.equal(L.uniqueFixtures([moved,reverse]).length,2);
const conflicting={...moved,source:"other",eid:undefined,sourceId:"abc",date:before};
assert.equal(L.uniqueFixtures([moved,conflicting]).length,2,"different source IDs and disputed kickoff need independent corroboration");
const boards=new Map();let occurrences=0;
for(const file of fs.readdirSync("scoreboards").filter(x=>/^\d{8}\.json$/.test(x))){
 const v=JSON.parse(fs.readFileSync("scoreboards/"+file,"utf8"));
 for(const [comp,board] of Object.entries(v.boards??{})){
  for(const e of board.events??[]){
   const date=Date.parse(e.date);if(!e.id||!Number.isFinite(date))continue;
   const key=comp+"|"+e.id,entry=boards.get(key)||new Set();entry.add(date);boards.set(key,entry);occurrences++;
  }
 }
}
const conflicts=[...boards].filter(([,dates])=>dates.size>1);
console.log("CROSS_DAY_PASS latest same-ID kickoff, both input orders, terminal status, replay and reversed teams");
console.log("SNAPSHOT_SCAN",JSON.stringify({occurrences,uniqueIds:boards.size,conflictingKickoffs:conflicts.length,examples:conflicts.slice(0,5).map(([key,dates])=>({key,dates:[...dates].map(x=>new Date(x).toISOString())}))}));

const verifiedDates={"401882758":"2026-12-19T13:00:00Z","401882757":"2026-12-19T15:15:00Z","401882760":"2026-12-19T17:30:00Z","401882762":"2026-12-19T20:00:00Z","401882765":"2026-12-21T20:00:00Z"};
for(const [id,date] of Object.entries(verifiedDates)){
 const set=boards.get("esp.1|"+id);
 assert.ok(set&&set.size===1,"verified LaLiga fixture must have one date "+id);
 assert.ok(set.has(Date.parse(date)),"wrong verified date "+id);
 let count=0;
 for(const file of ["20261219","20261220","20261221"]){
  const board=JSON.parse(fs.readFileSync("scoreboards/"+file+".json","utf8")).boards["esp.1"];
  count+=board.events.filter(e=>e.id===id).length;
 }
 assert.equal(count,1,"duplicate LaLiga stored row "+id);
}
console.log("OFFICIAL_LALIGA_REPAIR_PASS five confirmed fixtures appear exactly once");
