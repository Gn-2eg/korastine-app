import assert from "node:assert/strict";
import fs from "node:fs";
import {normalizeTvRows,readTvFixtures,matchTvFixture,restoreTvSourceNames} from "./tv-canonical.mjs";
import {parseTvObservation,mergeWinwinTv,refreshWinwinTv} from "./tv-winwin-fallback.mjs";
const now=Date.parse("2026-12-06T08:00:00Z"),kick=Date.parse("2026-12-06T17:00:00Z");
const f={comp:"ita.1",id:"401875006",home:"Juventus",away:"Udinese",kick,state:"pre"};
const r={id:"12",lg:"الدوري الإيطالي",home:"يوفنتوس",away:"أودينيزي",kick,fetchedAt:now,ch:null,cm:null};
assert.equal(matchTvFixture(r,[f]),f);
assert.equal(matchTvFixture({...r,kick:kick+60000},[f]),null);
assert.equal(matchTvFixture({...r,home:r.away,away:r.home},[f]),null);
assert.equal(matchTvFixture({...r,lg:"الدوري الفرنسي"},[f]),null);
assert.equal(matchTvFixture(r,[f,f]),null);
const canon=normalizeTvRows([r],[f]).rows[0];assert.equal(canon.home,f.home);assert.deepEqual(restoreTvSourceNames(canon),r);
assert.equal(canon.fetchedAt,r.fetchedAt);
const path="/كرة-قدم/مباراة/يوفنتوس-ضد-أودينيزي-2026-12-06";
const m={id:3260231,link:path,league:{id:2375},team1:{id:1,name:r.home},team2:{id:2,name:r.away},date:"2026-12-06T00:00:00.000Z",kickoffTime:"17:00",status:"upcoming",stadium:"QA Stadium",matchChannels:[{name:"تطبيق شاشا",logo:"a"},{name:"STARZPLAY",logo:"b"},{name:"DAZN Italia",logo:"c"}]};
const state={"api-https---www-winwin-com-api-matches-3260231-v-01":m,"component-data-match-summary-section-test":{matchId:m.id,match:{id:m.id},broadcastingChannels:[{channelLogo:"a",commentatorsList:[{name:"QA Commentator"}]}]}};
const html=()=>'<script id="ng-state">'+JSON.stringify(state)+'</script>';
const obs=parseTvObservation(html(),path,[f],now);assert.equal(obs.ch,"تطبيق شاشا / STARZPLAY");assert.equal(obs.cm,"QA Commentator");
assert.equal(parseTvObservation(html(),path,[{...f,kick:kick+60000}],now),null);
assert.equal(parseTvObservation(html(),path,[{...f,state:"post"}],now),null);
const merged=mergeWinwinTv([{...canon,ch:"Existing channel",fetchedAt:now-60000}],obs,[f],now);
assert.equal(merged.rows.length,1);assert.equal(merged.rows[0].ch,"Existing channel");assert.equal(merged.rows[0].cm,"QA Commentator");assert.equal(merged.rows[0].fetchedAt,now-60000);
assert.equal(mergeWinwinTv([canon,canon],obs,[f],now).filled,0);
let calls=0;const refused=await refreshWinwinTv([r],[f],{now,pause:0,fetcher:async()=>{calls++;return {ok:false,status:403}}});assert.equal(calls,1);assert.equal(refused.blocked,true);assert.deepEqual(refused.rows,[r]);
console.log("TV_CANONICAL_UNIT_PASS");
if(process.argv.includes("--actual")){
 const payload=JSON.parse(fs.readFileSync("tv.json","utf8"));
 const at=Date.now(),fixtures=await readTvFixtures(payload.matches,at);
 const result=normalizeTvRows(payload.matches,fixtures);
 const fallback=await refreshWinwinTv(result.rows,fixtures,{now:at});
 assert.equal(new Set(fallback.rows.map(r=>String(r.id))).size,fallback.rows.length);
 assert.ok(result.matched>0);
 assert.ok(result.changed>0||result.rows.some(r=>r.sourceHome));
 for(const r of payload.matches){const v=fallback.rows.find(x=>x.id===r.id);assert.ok(v);for(const k of ["ch","cm","venue"])if(r[k])assert.equal(v[k],r[k]);}
 fs.writeFileSync("tv.json",JSON.stringify({...payload,matches:fallback.rows})+"\n");
 console.log("TV_CANONICAL_ACTUAL",JSON.stringify({matched:result.matched,changed:result.changed,checked:fallback.checked,winwinMatched:fallback.matched,fieldsAdded:fallback.filled,blocked:fallback.blocked,errors:fallback.errors}));
}
