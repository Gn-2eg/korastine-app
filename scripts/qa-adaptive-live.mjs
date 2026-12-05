import fs from "node:fs";import assert from "node:assert/strict";
const src=fs.readFileSync("live.js","utf8"),chunk=src.slice(src.indexOf("function KSRegionalFast"),src.indexOf("var KSLogoIndex=null;"));
const guard=src.slice(src.indexOf("function KSLiveFields"),src.indexOf("function KSFastInterval"));
const api=new Function("KSFastEligible","KSScore","KSStatus","KSGoalIds","u",guard+chunk+";return {KSApplyInternational,KSHasFastLive,KSFastBoardFetch,KSRefreshLive,KSNormalizedBoard}")((m)=>["live","upcoming"].includes(m.status),v=>v==null?NaN:Number(v),(s,f)=>f,()=>[],()=>Promise.reject(Error("unavailable")));
const now=Date.now(),m={comp:"eng.1",eid:"123",source:"espn",status:"live",date:now-90000,homeId:"1",awayId:"2",hs:0,as:0,homeLogo:"local-logo"};
const event={id:"123",date:new Date(m.date).toISOString(),status:{type:{state:"in",shortDetail:"12'"},displayClock:"12'"},competitions:[{competitors:[{homeAway:"home",team:{id:"1"},score:"1"},{homeAway:"away",team:{id:"2"},score:"0"}]}]};
const board={events:[event],ksFetchedAt:now,ksStale:false,ksCacheMs:10000};
assert.equal(api.KSHasFastLive([m],now),true);assert.equal(api.KSHasFastLive([{...m,comp:"tur.1"}],now),true);
const n=api.KSApplyInternational(m,board,now);assert.equal(n.hs,1);assert.equal(n.homeLogo,"local-logo");assert.equal(m.hs,0);
for(const b of [{...board,ksStale:true},{...board,ksFetchedAt:now-31000},{...board,events:[event,event]},{...board,events:[{...event,id:"999"}]},{...board,events:[{...event,date:new Date(now-999999).toISOString()}]}])assert.equal(api.KSApplyInternational(m,b,now),null);
assert.equal(api.KSApplyInternational({...m,homeId:"9"},board,now),null);
assert.equal(api.KSApplyInternational({...m,status:"ft"},board,now),null);
assert.equal((await api.KSRefreshLive([m])).changed,false);
const app=fs.readFileSync("app.js","utf8"),p=app.slice(app.indexOf("function KSKeepFastState"),app.indexOf("function Y(e){"));
const guardApi=new Function(guard+";return {reconcileLive:KSReconcileLive,liveFields:KSLiveFields}")();
const keep=new Function("KSGoalKey","n",p+";return KSKeepFastState")(m=>m.comp+"|"+m.eid,guardApi);
const prior={matches:[{...n,home:"H",away:"A"}]},fresh={matches:[{...m,home:"H",away:"A",ksBoardAt:now-10000}]};assert.equal(keep(fresh,prior).matches[0].hs,1);
assert.equal(keep({matches:[{...fresh.matches[0],ksBoardAt:now+1,minute:"12\u0027"}]},prior).matches[0].hs,1);
assert.equal(keep({matches:[{...fresh.matches[0],status:"pp",ksBoardAt:now+1}]},prior).matches[0].status,"pp");
console.log("ADAPTIVE LIVE INTEGRATION QA PASS");

const normalized={version:2,competition:"eng.1",day:"20261130",fetchedAt:now,stale:false,cacheMs:10000,matches:[{id:"123",kickoff:m.date,homeId:"1",awayId:"2",status:"live",homeScore:1,awayScore:0,homePenalties:null,awayPenalties:null,clock:"12'",detail:"12'",goalIds:["h:42"]}]};
const nb=api.KSNormalizedBoard(normalized,"eng.1","20261130");const nn=api.KSApplyInternational(m,nb,now);assert.equal(nn.hs,1);assert.deepEqual(nn.goalIds,["h:42"]);assert.equal(nn.homeLogo,"local-logo");assert.equal(nn.minute,"12'");
for(const v of [{...normalized,day:"20261201"},{...normalized,stale:true},{...normalized,matches:[normalized.matches[0],normalized.matches[0]]},{...normalized,matches:[{...normalized.matches[0],goalIds:["a:42"]}]}])assert.throws(()=>api.KSNormalizedBoard(v,"eng.1","20261130"));
const calls=[];const build=new Function("KSFastEligible","KSScore","KSStatus","KSGoalIds","u",guard+chunk+";return {KSFastBoardFetch}")((m)=>true,Number,(s,f)=>f,()=>null,(url)=>{calls.push(url);return Promise.resolve(url.includes("/v2/")?{...normalized,stale:true}:board)});
assert.equal((await build.KSFastBoardFetch("eng.1|20261130")).events.length,1);assert.equal(calls.length,2);assert.ok(calls[0].includes("/v2/"));assert.ok(calls[1].includes("/scoreboard/"));
console.log("NORMALIZED LIVE ADAPTER AND FAILOVER QA PASS");

assert.equal(keep({matches:[{...fresh.matches[0],ksFastAt:now+1,minute:"12\u0027"}]},prior).matches[0].hs,1);console.log("CONCURRENT LIVE FRESHNESS PASS");
