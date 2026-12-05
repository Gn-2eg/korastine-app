import fs from "node:fs";import assert from "node:assert/strict";
const src=fs.readFileSync("live.js","utf8"),w={};new Function("window","localStorage",src)(w,{getItem:()=>null});const L=w.KS_LIVE;
const now=Date.now(),at=now-15000,prior={status:"live",minute:"81′",hs:1,as:0,ksBoardAt:at,source:"espn",ksLiveSource:"espn",goalIds:["h:11"]};
const row=(p,x)=>({...p,...x});const merge=(p,x)=>L.reconcileLive(p,row(p,x),now);
for(const c of L.COMPS){
 const p={...prior,comp:c.id};
 assert.equal(merge(p,{minute:"80′",ksBoardAt:at+1000}).minute,"81′",c.id+" minute regression");
 assert.equal(merge(p,{minute:"82′",hs:2,ksBoardAt:at-1}).hs,1,c.id+" older goal");
 assert.equal(merge(p,{status:"ft",ksBoardAt:at-1}).status,"live",c.id+" old final");
 assert.equal(merge(p,{minute:"82′",hs:2,ksBoardAt:at+1000,ksStale:true}).hs,1);
 const goal=merge(p,{minute:"82′",hs:2,goalIds:["h:11","h:12"],ksBoardAt:at+1000});assert.equal(goal.hs,2);
 const cancelled=merge(goal,{minute:"83′",hs:1,goalIds:["h:11"],ksBoardAt:at+2000});assert.equal(cancelled.hs,1,c.id+" verified cancellation");
 const pending=merge(goal,{minute:"83′",hs:1,goalIds:null,ksBoardAt:at+2000});assert.equal(pending.hs,2);assert.ok(pending.ksPendingCorrection);
 assert.equal(merge(pending,{minute:"84′",hs:1,goalIds:null,ksBoardAt:at+2000}).hs,2);
 assert.equal(merge(pending,{minute:"84′",hs:1,goalIds:null,ksBoardAt:at+6500}).hs,1);
 const half={...p,minute:"45+7′"};assert.equal(merge(half,{minute:"HT",ksBoardAt:at+2000}).minute,"HT");assert.equal(merge({...half,minute:"HT"},{minute:"45+8′",ksBoardAt:at+2000}).minute,"HT");assert.equal(merge(half,{minute:"46′",ksBoardAt:at+2000}).minute,"46′");
 const end=merge(p,{status:"ft",minute:"",ksBoardAt:at+1000});assert.equal(merge(end,{status:"live",minute:"90′",ksBoardAt:at+2000}).status,"ft");
}
console.log("LIVE_ORDER_ALL_COMPETITIONS_PASS",JSON.stringify({competitions:L.COMPS.length,scenarios:12}));
