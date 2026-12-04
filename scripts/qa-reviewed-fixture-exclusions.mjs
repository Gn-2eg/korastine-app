import assert from "node:assert/strict";import {partitionReviewedRetained} from "./reviewed-fixture-exclusions.mjs";
const old={id:"401930339",date:"2026-12-05T17:30Z",ksRetained:true,ksObservedAt:1796190103743,status:{type:{state:"pre",name:"STATUS_SCHEDULED"}},competitions:[{competitors:[{homeAway:"home",team:{id:"448"}},{homeAway:"away",team:{id:"457"}}]}]};
const result=partitionReviewedRetained("fifa.friendly",[old,{...old,id:"999"}]);assert.equal(result.events.length,1);assert.equal(result.excluded.length,1);
for(const row of [{...old,ksRetained:false},{...old,date:"2026-12-06T17:30Z"},{...old,status:{type:{state:"post",name:"STATUS_FULL_TIME"}}},{...old,status:{type:{state:"in",name:"STATUS_FIRST_HALF"}}},{...old,competitions:[{competitors:[{homeAway:"home",team:{id:"5159"}},{homeAway:"away",team:{id:"457"}}]}]}])assert.equal(partitionReviewedRetained("fifa.friendly",[row]).events.length,1);
assert.equal(partitionReviewedRetained("eng.1",[old]).events.length,1);
assert.equal(old.ksRetained,true);console.log("REVIEWED_EXCLUSION_PASS");
