import assert from "node:assert/strict";
import {pickBody,isOpen,dayRange,loadAccountPredictions,submitPick,loadLeaderboard} from "../login/prediction-account.js";
const now=Date.now(),key="international:eng.1:123",f={fixture_key:key,status:"upcoming",observed_at:new Date(now).toISOString(),lock_at:new Date(now+3600000).toISOString()};
assert.equal(isOpen(f,now),true);assert.equal(isOpen({...f,lock_at:new Date(now).toISOString()},now),false);assert.equal(isOpen({...f,observed_at:new Date(now-2700001).toISOString()},now),false);
assert.deepEqual(pickBody(key,"draw",null,null),{p_key:key,p_outcome:"draw",p_home:null,p_away:null});
for(const args of [[key,"home",1,2],[key,"draw",null,1],[key,"home",21,1],["fake","draw",null,null]])assert.throws(()=>pickBody(...args));
let token="synthetic",requests=[];
globalThis.sessionStorage={getItem:()=>JSON.stringify({token,expires:now+3600000}),removeItem:()=>{}};
globalThis.fetch=async(url,init)=>{requests.push({url,init});let rows=url.includes("korastine_account_leaderboard")?{top:[],me:null,total:0}:url.includes("profiles?")?[{display_name:"QA",xp:7}]:url.includes("korastine_prediction_fixtures?")?[f]:url.includes("korastine_account_predictions?")?[]:null;return new Response(rows===null?null:JSON.stringify(rows),{status:rows===null?204:200})};
const result=await loadAccountPredictions(0);assert.equal(result.profile.xp,7);assert.equal(result.fixtures.length,1);
assert.equal(requests.length,3);assert.equal(requests.every(x=>x.init.headers.Authorization==="Bearer synthetic"),true);
await submitPick(key,"home",2,1);assert.deepEqual(JSON.parse(requests.at(-1).init.body),{p_key:key,p_outcome:"home",p_home:2,p_away:1});
assert.equal(Object.hasOwn(JSON.parse(requests.at(-1).init.body),"points"),false);
const bounds=dayRange(0);assert.ok(Date.parse(bounds[1])>Date.parse(bounds[0]));
console.log("ACCOUNT_PREDICTION_CLIENT_PASS");

assert.deepEqual(await loadLeaderboard(),{top:[],me:null,total:0});
console.log("ACCOUNT_LEADERBOARD_CLIENT_PASS");
