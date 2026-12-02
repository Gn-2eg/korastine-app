import fs from "node:fs";import assert from "node:assert/strict";
const src=fs.readFileSync("live.js","utf8"),chunk=src.slice(src.indexOf("function KSDeadline("),src.indexOf("function KSBoardRows("));
const day=d=>new Date(Date.now()+d*86400000).toISOString().slice(0,10).replaceAll("-",""),now=Date.now();
async function check(delta,state,age,mode){const k=day(delta),b={at:now-age,events:[{id:"1",status:{type:{state}}}]},calls=[];
const api=new Function("c","u","fetch",chunk+";return KSBoard")((k,t,f)=>f(),async url=>{calls.push(url);if(mode==="blocked"||mode==="direct"&&url.includes("workers.dev"))throw Error("blocked");return {events:[{id:"1",status:{type:{state:"post"}}}],ksStale:false,ksFetchedAt:Date.now()}},async()=>({ok:true,json:async()=>({day:k,boards:{"ita.1":b}})}));
return {result:await api("ita.1",k),calls}}
let r=await check(0,"in",7200000,"server");assert.ok(r.calls[0].includes("workers.dev"));assert.equal(r.result.events[0].status.type.state,"post");assert.equal(r.result.ksStale,false);
r=await check(1,"pre",72000000,"direct");assert.ok(r.calls[0].includes("scoreboard?dates="));assert.equal(r.result.ksStale,false);
r=await check(-1,"in",7200000,"server");assert.ok(r.calls[0].includes("workers.dev"));assert.equal(r.result.ksStale,false);
r=await check(0,"in",7200000,"blocked");assert.equal(r.calls.length,2);assert.equal(r.result.ksStale,true);
r=await check(-10,"post",7200000,"blocked");assert.equal(r.calls.length,0);assert.equal(r.result.events[0].id,"1");
r=await check(0,"in",7200000,"direct");assert.equal(r.calls.length,2);assert.equal(r.result.ksStale,false);
console.log("FRESHNESS ALL DATE TYPES AND SERVER FAILOVER PASS");
