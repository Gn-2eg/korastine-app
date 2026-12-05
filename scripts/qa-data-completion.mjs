import assert from "node:assert/strict";
import fs from "node:fs";
import {mergeBoardObservations} from "./board-observations.mjs";
import {reconcileSnapshots} from "./reconcile-scoreboards.mjs";
import {planFreshness} from "./freshness-refresh-plan.mjs";
import {parseWinwinMatch,matchWinwinEvent,applyWinwinChannel,winwinPublicLinks} from "./winwin-enrichment.mjs";
const now=Date.parse("2026-12-06T08:00:00Z"),h=3600000;
const priorDate="2026-12-04T12:40Z",nextDate="2026-12-07T12:40Z";
const event=(name,state,date=priorDate,team="22028")=>({id:"401900863",date,status:{type:{name,state,completed:state==="post"}},competitions:[{competitors:[{homeAway:"home",team:{id:"130899",displayName:"Neom SC"},score:"1"},{homeAway:"away",team:{id:team,displayName:"Al Kholood"},score:"3"}]}]});
const postponed=event("STATUS_POSTPONED","post"),scheduled=event("STATUS_SCHEDULED","pre",nextDate),cancelled=event("STATUS_CANCELED","post"),final=event("STATUS_FULL_TIME","post"),suspended=event("STATUS_SUSPENDED","post");
for(const e of [postponed,suspended]){
 const x=mergeBoardObservations({at:now-h,events:[e]},[scheduled],now);
 assert.equal(x.events[0].date,nextDate);assert.equal(x.retained.length,0);
}
for(const e of [cancelled,final]){
 const x=mergeBoardObservations({at:now-h,events:[e]},[scheduled],now);
 assert.equal(x.events[0].ksRetained,true);assert.equal(x.events[0].date,priorDate);
}
assert.equal(mergeBoardObservations({at:now-h,events:[postponed]},[event("STATUS_SCHEDULED","pre",nextDate,"99")],now).events[0].ksRetained,true);
const snapshot=(day,at,e)=>({data:{day,boards:{"ksa.1":{at,events:[e]}}}});
const reconcile=(old,next,oldAt=now-h,nextAt=now)=>reconcileSnapshots([snapshot("20261204",oldAt,old),snapshot("20261207",nextAt,next)],now);
assert.equal(reconcile(postponed,scheduled).removed.length,1);
for(const e of [final,cancelled,suspended])assert.equal(reconcile(e,scheduled).removed.length,0);
assert.equal(reconcile(postponed,{...scheduled,ksRetained:true}).removed.length,0);
assert.equal(reconcile(postponed,scheduled,now,now-h).removed.length,0);
assert.equal(reconcile(postponed,event("STATUS_SCHEDULED","pre",nextDate,"99")).removed.length,0);
const plan=planFreshness({now,leagues:["ksa.1"],regions:[],readBoard:day=>({day,boards:{"ksa.1":{at:day==="20261203"?now-2*h:now,events:day==="20261203"?[{...postponed,date:"2026-12-03T12:40Z"}]:[]}}})});
assert.equal(plan.boards.find(b=>b.key==="20261203|ksa.1")?.reason,"interrupted_fixture_recheck");
const url="/كرة-قدم/مباراة/نيوم-ضد-الخلود-2026-12-04";
const m={id:3297989,link:url,league:{id:2980},team1:{id:1,name:"نيوم"},team2:{id:2,name:"الخلود"},status:"ended",team1Score:1,team2Score:3,date:"2026-12-04T00:00:00.000Z",kickoffTime:"12:40",matchChannels:[{name:"QA channel"}]};
const html=(v)=>'<script id="ng-state">'+JSON.stringify({"api-https---www-winwin-com-api-matches-3297989-v-01":v})+'</script>';
const obs=parseWinwinMatch(html(m),url);assert.equal(obs.comp,"ksa.1");
const ref=matchWinwinEvent([final],"ksa.1",obs);assert.equal(ref.channel,"QA channel");assert.equal(applyWinwinChannel(final,ref).ksComplement.channel,"QA channel");
for(const e of [cancelled,postponed,suspended,{...final,ksRetained:true}]){assert.equal(matchWinwinEvent([e],"ksa.1",obs),null);assert.equal(applyWinwinChannel(e,ref).ksComplement,undefined);}
assert.equal(matchWinwinEvent([final,final],"ksa.1",obs),null);
assert.equal(matchWinwinEvent([final],"caf.confed",obs),null);
assert.equal(matchWinwinEvent([final],"ksa.1",{...obs,clock:"12:41"}),null);
assert.equal(parseWinwinMatch(html({...m,league:{id:999}}),url),null);
const listing='<script id="ng-state">'+JSON.stringify({"page-info-/matches":{structuredData:[{"@type":"SportsEvent",organizer:{name:"دوري روشن السعودي"},url}]}})+'</script>';
assert.equal(winwinPublicLinks(listing).length,1);
console.log("DATA_COMPLETION_REGRESSION_PASS",JSON.stringify({reschedules:true,cancellationPreserved:true,interruptedFreshness:true,saudiVerifiedMetadata:true}));
