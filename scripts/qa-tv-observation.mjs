import assert from "node:assert/strict";
import {mergeTvObservation} from "./tv-observation.mjs";
import {cachedMetadata} from "./cached-source-evidence.mjs";
const now=Date.parse("2026-12-05T03:00:00Z"),hour=3600000;
const row={id:"123",lg:"كأس عاصمة مصر",home:"الأهلي",away:"الزمالك",kick:now+hour,url:"https://www.filgoal.com/matches/123/x",listedAt:now,ch:"ON Sport",venue:"Cairo Stadium"};
const prior={...row,ch:"Older channel",cm:"Commentator",fetchedAt:now-hour};
const listing=mergeTvObservation(row,null,null,now);
assert.equal(listing.ch,row.ch);assert.equal(listing.venue,row.venue);assert.equal(listing.cm,null);assert.equal(listing.fetchedAt,now);
const mixed=mergeTvObservation(row,prior,null,now);
assert.equal(mixed.cm,prior.cm);assert.equal(mixed.fetchedAt,prior.fetchedAt);
assert.equal(mergeTvObservation(row,{...prior,fetchedAt:now-25*hour},null,now).cm,null);
for(const changed of [{kick:row.kick+hour},{home:"Pyramids"},{away:"Pyramids"},{lg:"الدوري المصري"}]){
 const changedRow={...row,...changed};
 assert.equal(mergeTvObservation(changedRow,prior,null,now).cm,null);
}
assert.equal(mergeTvObservation(row,null,{ch:"Verified channel",cm:"Verified commentator",fetchedAt:now},now).ch,"Verified channel");
assert.equal(mergeTvObservation({...row,ch:"unknown",venue:"<script>"},null,null,now),null);
assert.equal(mergeTvObservation({...row,listedAt:now+180000},null,null,now),null);
const evidence=cachedMetadata({tv:{source:{name:"FilGoal"},matches:[listing]}},now);
assert.equal(evidence.length,1);assert.equal(evidence[0].venue,row.venue);assert.equal(evidence[0].channel,row.ch);
console.log("TV_OBSERVATION_PASS listing-only metadata, exact identity, freshness, field priority and regional evidence");
