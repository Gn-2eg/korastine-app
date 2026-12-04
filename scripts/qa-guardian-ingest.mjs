import assert from "node:assert/strict";
import {authorize,validateReport,audience,issuer} from "../supabase/functions/guardian-ingest/auth.mjs";
const kp=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const key={...await crypto.subtle.exportKey("jwk",kp.publicKey),kid:"test",alg:"RS256",use:"sig"};
const now=1796390000000,t=Math.floor(now/1000),claims={iss:issuer,aud:audience,repository_id:"1474007864",repository_owner_id:"328501195",repository:"Gn-2eg/korastine-app",ref:"refs/heads/main",workflow_ref:"Gn-2eg/korastine-app/.github/workflows/guardian360-core.yml@refs/heads/main",event_name:"schedule",iat:t,nbf:t-1,exp:t+300,run_id:"123",run_attempt:"1"};
const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
async function sign(p=claims,h={alg:"RS256",kid:"test"}){const s=enc(h)+"."+enc(p);return s+"."+Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",kp.privateKey,Buffer.from(s))).toString("base64url")}
const keys=async()=>({keys:[key]});
assert.deepEqual(await authorize(await sign({...claims,event_name:"workflow_run"}),keys,now),{runKey:"github:123:1"});
await assert.rejects(authorize(await sign({...claims,event_name:"workflow_run",ref:"refs/heads/untrusted"}),keys,now));
await assert.rejects(authorize(await sign({...claims,event_name:"workflow_run",workflow_ref:"Gn-2eg/korastine-app/.github/workflows/other.yml@refs/heads/main"}),keys,now));
assert.deepEqual(await authorize(await sign(),keys,now),{runKey:"github:123:1"});
for(const p of [{aud:"wrong"},{repository_id:"0"},{repository_owner_id:"0"},{ref:"refs/heads/qa"},{workflow_ref:"other"},{event_name:"pull_request"},{exp:t-1},{iat:t-700},{nbf:t+60},{run_id:"bad"}])await assert.rejects(authorize(await sign({...claims,...p}),keys,now));
const good=await sign();await assert.rejects(authorize(good.slice(0,good.lastIndexOf(".")+1)+Buffer.alloc(256).toString("base64url"),keys,now));
await assert.rejects(authorize(await sign(claims,{alg:"none",kid:"test"}),keys,now));
const report={version:1,generatedAt:new Date(now).toISOString(),status:"healthy",counts:{critical:0,error:0,warning:0,info:0},findings:[],checks:[],probes:[]};assert.equal(validateReport(report,now).status,"healthy");assert.throws(()=>validateReport({...report,status:"degraded"},now));assert.throws(()=>validateReport({...report,generatedAt:new Date(now-3600000).toISOString()},now));
assert.equal(validateReport({...report,sourceCommit:"a".repeat(40)},now).report.sourceCommit,"a".repeat(40));assert.throws(()=>validateReport({...report,sourceCommit:"invalid"},now));
console.log("GUARDIAN_INGEST_AUTH_PASS");
