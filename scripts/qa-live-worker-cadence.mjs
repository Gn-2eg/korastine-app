import assert from "node:assert/strict";
import core from "../workers/live-cadence/scoreboard-core.mjs";
import api from "../workers/live-cadence/data-adapter.mjs";
const original=Date.now;let now=original(),calls=0,age=0,minute="81'",score="1";
Date.now=()=>now;const day=new Date(now).toISOString().slice(0,10).replaceAll("-","");
const store=new Map();globalThis.caches={default:{match:async k=>store.get(k.url)?.clone(),put:async(k,v)=>store.set(k.url,v.clone())}};
globalThis.fetch=async()=>{calls++;return Response.json({events:[{id:"123",date:new Date(now-7200000).toISOString(),status:{type:{state:"in",name:"STATUS_SECOND_HALF",shortDetail:minute},displayClock:minute},competitions:[{competitors:[{homeAway:"home",team:{id:"1"},score},{homeAway:"away",team:{id:"2"},score:"0"}]}]}]},{headers:{Age:String(age)}})};
const env={CORE:{fetch:u=>core.fetch(new Request(u),{}, {})}};
const get=async(version,league="eng.1")=>{const r=await api.fetch(new Request("https://test.invalid/v"+version+"/scoreboard/"+league+"?day="+day),env);assert.equal(r.status,200);return r.json()};
try{
 const x=await get(3);assert.equal(x.cacheMs,4000);assert.equal(calls,1);assert.equal(x.matches[0].clock,"81'");
 now+=3999;assert.equal((await get(3)).fetchedAt,x.fetchedAt);assert.equal(calls,1);
 now+=2;minute="82'";score="2";const y=await get(3);assert.equal(calls,2);assert.equal(y.matches[0].homeScore,2);assert.equal(y.cacheMs,4000);
 const legacy=await get(2);assert.equal(legacy.cacheMs,10000);assert.equal(legacy.matches[0].homeScore,2);assert.equal(calls,2);
 now+=4001;age=20;minute="80'";score="1";const z=await get(3);assert.equal(z.stale,true);assert.equal(z.fetchedAt,y.fetchedAt);assert.equal(z.matches[0].homeScore,2);
 const n=calls;await get(3);assert.equal(calls,n,"No tight retry against stale origin");
 age=0;now+=4001;minute="83'";score="1";const corrected=await get(3);assert.equal(corrected.stale,false);assert.equal(corrected.matches[0].homeScore,1);
 console.log("LIVE_WORKER_CADENCE_PASS",{legacy:10000,active:4000,upstreamCalls:calls,staleRejected:true});
}finally{Date.now=original}
