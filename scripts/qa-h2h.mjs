import assert from "node:assert/strict";
import fs from "node:fs";
import {normalizeHistory,assemble} from "./fetch-h2h.mjs";
const source=fs.readFileSync("mc.js","utf8"),start=source.indexOf("  function h2hTeamKey("),end=source.indexOf("  function fetchH2H(",start);
const select=new Function("ratingTeamKey",source.slice(start,end)+";return h2hSelect")((c,n)=>String(n).trim().toLowerCase());
const now=Date.now(),m={comp:"egy",date:now,home:"National Bank of Egypt",away:"Smouha SC"};
const data={source:"FotMob",version:1,competition:"egy",at:now,teams:{"10":["National Bank"],"11":["Smouha SC"],"12":["Other"]},matches:[["1",now-1000,"11","10",1,2,"egylc"],["2",now-2000,"10","11",1,1,"egy"],["3",now,"10","11",9,0,"egy"],["4",now-1000,"10","12",5,0,"egy"],["5",now-1000,"10","11",-1,0,"egy"]]};
const r=select(data,m);assert.equal(r.rows.length,2);assert.equal(r.hw,1);assert.equal(r.draw,1);assert.equal(r.hg,3);assert.equal(r.ag,2);
assert.equal(select({...data,teams:{...data.teams,"99":["National Bank"]}},m),null);
assert.equal(select({...data,competition:"egylc"},m),null);
assert.equal(select(data,{...m,home:"Unknown"}),null);
assert.equal(select(data,{...m,providerHomeId:"10",providerAwayId:"11"}).rows.length,2);
const raw={details:{id:519,country:"EGY",name:"Premier League",selectedSeason:"2026/2027",latestSeason:"2026/2027"},allAvailableSeasons:["2026/2027","2025/2026"],fixtures:{allMatches:[{id:"100",home:{id:"10",name:"National Bank"},away:{id:"11",name:"Smouha SC"},status:{utcTime:new Date(now-3600000).toISOString(),finished:true,scoreStr:"2 - 0"}},{id:"101",home:{id:"10",name:"National Bank"},away:{id:"11",name:"Smouha SC"},status:{utcTime:new Date(now+3600000).toISOString(),finished:false,scoreStr:"0 - 0"}}]}};
const normalized=normalizeHistory(raw,"egy",null,now);assert.equal(normalized.matches.length,1);assert.throws(()=>normalizeHistory(raw,"egylc"));const assembled=assemble({egy:[normalized],egylc:[{...normalized,matches:[["200",now-7200000,"11","10",3,1,"egylc"]]}]});assert.equal(assembled.egy.matches.length,2);assert.equal(select(assembled.egy,m).rows.length,2);
if(process.env.KS_REAL_H2H==="1"){const real=JSON.parse(fs.readFileSync("provider-data/h2h.egy.json","utf8"));const realCup=JSON.parse(fs.readFileSync("provider-data/h2h.egylc.json","utf8"));for(const d of [real,realCup]){assert.ok(d.coverage.length>0&&d.matches.length>0);const x=select(d,{...m,comp:d.competition,date:Date.parse("2026-12-01T15:00:00Z")});assert.ok(x?.rows.length,"National Bank vs Smouha no prior real results");console.log("H2H_REAL_PASS",d.competition,x.rows.length,x.rows.map(r=>r[0]).join(","))}const files=fs.readdirSync("provider-data").filter(x=>x.startsWith("h2h."));assert.ok(files.length>=25,"insufficient source coverage "+files.length);console.log("H2H_REAL_COVERAGE",files.length)}
console.log("H2H QA PASS");
