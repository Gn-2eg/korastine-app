import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {verifiedLineup,saveVerifiedLineups} from "./complementary-lineups.mjs";
import {performance} from "node:perf_hooks";
import {parseBtolatDetail,parseBtolatLineup,inspectWinwin} from "./complementary-parsers.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
import {normalizeEgypt} from "./fetch-egypt-fixtures.mjs";
import {enrichExisting} from "./complementary-enrichment.mjs";
const date=Date.parse("2026-12-02T15:00:00Z");
const row={comp:"egylc",sourceId:"test-1",home:"Ceramica Cleopatra",away:"Ghazl Al Mahalla",date,status:"upcoming"};
const obs={comp:"كأس الرابطة المصرية",source:"btolat",id:"1",home:"سيراميكا كليوباترا",away:"غزل المحلة",date,venue:"Stadium",channel:"ON Sport"};
assert.equal(enrichExisting([row],[obs]).rows[0].venue,"Stadium");
assert.equal(enrichExisting([row],[{...obs,date:date+86400000}]).filled.length,0);
assert.equal(enrichExisting([row],[{...obs,home:obs.away,away:obs.home}]).filled.length,0);
assert.equal(enrichExisting([row,row],[obs]).filled.length,0);
const disputed=enrichExisting([row],[obs,{...obs,source:"winwin",venue:"Other"}]);
assert.ok(["Stadium","Other"].includes(disputed.rows[0].venue));
assert.ok(disputed.review.some(x=>x.field==="venue"));
assert.equal(enrichExisting([{...row,venue:"Existing"}],[obs]).rows[0].venue,"Existing");
assert.equal(enrichExisting([{...row,status:"ft",hs:2,as:0}],[{...obs,hs:1,as:0}]).filled.length,0);
assert.equal(enrichExisting([row],[obs]).rows.length,1);
console.log("ENRICHMENT_UNIT_PASS");
const blocked=new Set();
async function read(url){const u=new URL(url);if(blocked.has(u.origin))throw Error("Source refused");const t=performance.now(),r=await fetch(u,{signal:AbortSignal.timeout(15000)});if([401,403,429].includes(r.status))blocked.add(u.origin);if(!r.ok||new URL(r.url).origin!==u.origin)throw Error("HTTP "+r.status);const h=await r.text();console.log("FETCH",JSON.stringify({host:u.host,ms:Math.round(performance.now()-t),bytes:Buffer.byteLength(h)}));return h}
const base=JSON.parse(await fs.readFile("egypt-fixtures.json","utf8"));
const oldRows=base.competitions.egylc.matches;
const raw=await createPublicReader().league({id:10270,country:"EGY",name:"League Cup"});
const rows=normalizeEgypt(raw,"egylc").matches;
for(const id of ["6019557","6019579"]){
 const old=oldRows.find(m=>m.fotmobId===id),fresh=rows.find(m=>m.fotmobId===id);
 assert.ok(fresh,"Missing fixture "+id);
 console.log("FRESH_FIXTURE",JSON.stringify({id,old:old&&{date:new Date(old.date).toISOString(),status:old.status},fresh:{date:new Date(fresh.date).toISOString(),status:fresh.status,hs:fresh.hs,as:fresh.as}}));
}
const observations=[];
for(const id of ["235413","235418"]){
 const o=parseBtolatDetail(await read("https://mobile.btolat.com/matches/details/"+id),id);observations.push(o);console.log("BTOLAT_PARSED",JSON.stringify(o));await new Promise(r=>setTimeout(r,1500));
}
const start=performance.now(),result=enrichExisting(rows,observations);
assert.equal(result.rows.length,rows.length);
for(let i=0;i<rows.length;i++)for(const k of ["sourceId","comp","date","home","away","status","hs","as"])assert.deepEqual(result.rows[i][k],rows[i][k]);
console.log("ACTUAL_ENRICHMENT",JSON.stringify({rows:rows.length,filled:result.filled,review:result.review,ms:Math.round((performance.now()-start)*100)/100}));
const lineup=parseBtolatLineup(await read("https://mobile.btolat.com/matches/lineup/235413"),"235413");
assert.equal(lineup.date,rows.find(m=>m.fotmobId==="6019557").date);
assert.deepEqual(lineup.lineupSections.map(s=>s.starters.length),[11,11]);
assert.equal(lineup.lineup.home.id,"23165");assert.equal(lineup.lineup.away.id,"34496");
assert.equal(lineup.lineup.home.name,"بيراميدز");assert.equal(lineup.lineup.away.name,"مودرن سبورت");
console.log("LINEUP_IDENTITY_PASS",JSON.stringify({home:lineup.lineup.home.name,away:lineup.lineup.away.name,homeStarters:lineup.lineup.home.starters.length,awayStarters:lineup.lineup.away.starters.length}));
console.log("LINEUP_EXTRACTED",JSON.stringify({id:lineup.id,sections:lineup.lineupSections.map(s=>({starters:s.starters.length,substitutes:s.substitutes.length,firstStarter:s.starters[0].name})),sideAssignment:"verified public teamHome/teamAway labels and IDs"}));
const roster=verifiedLineup(rows,lineup);
assert.ok(roster);assert.equal(roster.id,"6019557");assert.equal(roster.hs,4);assert.equal(roster.as,2);
assert.equal(verifiedLineup(rows,{...lineup,date:lineup.date+86400000}),null);
assert.equal(verifiedLineup([...rows,rows.find(m=>m.fotmobId==="6019557")],lineup),null);
assert.equal(verifiedLineup(rows,{...lineup,lineup:{home:lineup.lineup.away,away:lineup.lineup.home}}),null);
const temp=await fs.mkdtemp(path.join(os.tmpdir(),"ks-lineup-"));
try{
 const comp={egylc:{matches:rows.map(x=>({...x}))}};
 assert.deepEqual(await saveVerifiedLineups(comp,[lineup],temp),["6019557"]);
 const m=comp.egylc.matches.find(x=>x.fotmobId==="6019557");
 assert.equal(m.lineupRef,"6019557");
 const saved=JSON.parse(await fs.readFile(path.join(temp,"6019557.json"),"utf8"));
 const win={KS_LIVE:{COMPS:[],teamIn:(c,x)=>x},addEventListener:()=>{}};
 const node=()=>({appendChild:()=>{},addEventListener:()=>{},querySelector:()=>null,setAttribute:()=>{}});
 const doc={getElementById:()=>node(),createElement:node,addEventListener:()=>{}};
 new Function("window","document","location",await fs.readFile("lockers.js","utf8"))(win,doc,{hash:""});
 const validate=win.KSLineup.validateSaved;
 assert.equal(validate(m,saved).teams.home.starters.length,11);
 assert.equal(validate(m,saved).teams.away.bench.length,9);
 assert.equal(validate({...m,date:m.date+1},saved),null);
 assert.equal(validate({...m,hs:3},saved),null);
 // The display label may be translated; raw fixture identity and stable IDs must not change.
 assert.ok(validate({...m,home:"بيراميدز"},saved));
 assert.equal(validate({...m,home:"Other",homeRaw:"Other"},saved),null);
 assert.equal(validate({...m,awayRaw:"Other"},saved),null);
 assert.equal(validate({...m,providerHomeId:"999999999"},saved),null);
 assert.equal(validate({...m,providerAwayId:"999999999"},saved),null);
 assert.equal(validate({...m,lineupRef:"../../secret"},saved),null);
 const duplicate=structuredClone(saved);duplicate.teams.away.starters[0].id=duplicate.teams.home.starters[0].id;
 assert.equal(validate(m,duplicate),null);
 console.log("LINEUP_PIPELINE_PASS",JSON.stringify({id:saved.id,home:saved.home,away:saved.away,starters:22,substitutes:18,bytes:Buffer.byteLength(JSON.stringify(saved)),lazy:true}));
}finally{await fs.rm(temp,{recursive:true,force:true})}
const w=inspectWinwin(await read("https://www.winwin.com/كرة-قدم/مباراة/شباب-بلوزداد-ضد-الجمارك-2026-12-01"));
console.log("WINWIN_SCHEMA",JSON.stringify(w));
assert.ok(w.length===1,"Expected a public SportsEvent");
console.log("SUMMARY",JSON.stringify({productionWrites:0,sourceObservations:observations.length,fieldsAdded:result.filled.length,winwinSchema:w.length,winwinMerged:false}));
