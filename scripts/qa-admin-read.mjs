import assert from "node:assert/strict";import {handle} from "../supabase/functions/admin-read/handler.mjs";
const base="https://example.invalid",key="public-test",id="11111111-1111-4111-8111-111111111111",now=Date.parse("2026-12-04T20:00:00Z");
let reads=0;
async function run(path,{role="admin",token="test",method="GET",origin="https://korastine.de5.net"}={}){
 const headers={origin,...(token?{authorization:"Bearer "+token}:{})};
 return handle(new Request(base+"/functions/v1/admin-read"+path,{method,headers}),{base,key,now,fetcher:async(url,opts)=>{
 assert.equal(opts.headers.Authorization,"Bearer "+token);assert.equal(opts.headers.apikey,key);
 const p=new URL(url).pathname;if(p==="/auth/v1/user")return token==="bad"?new Response(null,{status:401}):Response.json({id});
 if(p==="/rest/v1/profiles")return Response.json([{role,id,display_name:"Admin"}]);
 reads++;if(p.endsWith("korastine_admin_operational_health"))return Response.json({watchdog:{state:"healthy"},scan:{state:"stale"},predictions:{state:"stale",openFresh:0,openStale:9}});if(p.endsWith("guardian_scan_runs"))return Response.json([{generated_at:"2026-12-04T19:59:00Z",received_at:"2026-12-04T19:59:10Z",status:"warning",report:{counts:{warning:2},metrics:{calendarDays:61,identityMatched:193,identityExpected:193},findings:[]}}]);
 if(p.endsWith("guardian_incidents"))return Response.json([{incident_id:"KS-FRESHNESS-test",message:"source detail",status:"open"}]);
 if(p.endsWith("guardian_incident_events"))return Response.json([{incident_id:"KS-FRESHNESS-test",notify:true}]);
 throw Error("unexpected request");
 }});
}
for(const [options,status] of [[{token:null},401],[{token:"bad"},401],[{role:"fan"},403],[{method:"POST"},405],[{origin:"https://evil.invalid"},403]])assert.equal((await run("/guardian/status",options)).status,status);
assert.equal(reads,0);const session=await (await run("/session")).json();assert.deepEqual(session.capabilities,{});assert.ok(session.reads.includes("/guardian/status"));
const s=await (await run("/guardian/status")).json();assert.equal(s.heartbeat,"healthy");assert.equal(s.ingestLagSeconds,10);assert.equal(s.counts.warning,2);assert.equal(s.operational.watchdog.state,"healthy");assert.equal(s.operational.scan.state,"stale");assert.equal(s.operational.predictions.openFresh,0);
assert.equal((await (await run("/guardian/incidents")).json()).rows.length,1);assert.equal((await (await run("/notifications")).json()).rows.length,1);assert.equal((await run("/repair/run")).status,501);
console.log("ADMIN_READ_AUTH_CONTRACTS_PASS");
