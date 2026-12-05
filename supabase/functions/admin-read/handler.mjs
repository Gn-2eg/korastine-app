// Read-only API: all data queries run under the verified caller's JWT and RLS.
export const routes=["/session","/guardian/status","/guardian/incidents","/guardian/coverage","/guardian/identities","/health/overview","/health/services","/health/incidents","/notifications"];
const origins=new Set(["https://korastine.de5.net","https://gn-2eg.github.io"]);
const message=s=>String(s??"").replace(/\bfotmob\s*:/gi,"provider:").slice(0,2000);
export async function handle(req,{base,key,fetcher=fetch,now=Date.now()}){
 const origin=req.headers.get("origin"),headers={"Content-Type":"application/json","Cache-Control":"private, no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
 if(origin&&origins.has(origin))Object.assign(headers,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type"});
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!origins.has(origin))return reply(403,{error:"origin denied"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="GET")return reply(405,{error:"read only"});
 const path=new URL(req.url).pathname.split("/admin-read")[1]||"";
 const token=/^Bearer ([^\s]+)$/.exec(req.headers.get("authorization")||"")?.[1];
 if(!token||token.length>16000)return reply(401,{error:"authentication required"});
 if(!base||!key)return reply(503,{error:"configuration unavailable"});
 const auth={apikey:key,Authorization:"Bearer "+token};
 async function db(table,params){
  const r=await fetcher(base+"/rest/v1/"+table+"?"+new URLSearchParams(params),{headers:auth,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)});
  if(!r.ok)throw Error("read failed");const rows=await r.json();if(!Array.isArray(rows))throw Error("invalid data");return rows;
 }
 try{
  const who=await fetcher(base+"/auth/v1/user",{headers:auth,redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!who.ok)return reply(401,{error:"invalid session"});
  const user=await who.json();if(!/^[0-9a-f-]{36}$/i.test(user.id||""))return reply(401,{error:"invalid user"});
  const profiles=await db("profiles",{select:"id,role,display_name",id:"eq."+user.id,limit:"1"});
  if(profiles[0]?.role!=="admin")return reply(403,{error:"admin required"});
  if(!routes.includes(path))return reply(501,{error:"not connected"});
  let operational=null;
  if(path==="/session")return reply(200,{user:{id:user.id,role:"admin",display_name:profiles[0].display_name},capabilities:{},reads:routes});
  if(path==="/guardian/status"){
   // Independent monitoring remains distinguishable from report receipt.
   try{const r=await fetcher(base+"/rest/v1/rpc/korastine_admin_operational_health",{method:"POST",headers:{...auth,"Content-Type":"application/json"},body:"{}",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)});if(r.ok){const data=await r.json();if(data?.watchdog&&data?.scan&&data?.predictions)operational=data}}catch{}
  }
  const latest=(await db("guardian_scan_runs",{select:"run_key,generated_at,received_at,status,report",order:"generated_at.desc",limit:"1"}))[0]||null;
  const r=latest?.report||{},age=latest?now-Date.parse(latest.received_at):null;
  const heartbeat=age===null?"missing":!Number.isFinite(age)||age< -300000?"unknown":age>7200000?"stale":"healthy";
  const lag=latest?(Date.parse(latest.received_at)-Date.parse(latest.generated_at))/1000:null;
  const status={operational,lastScan:latest?.generated_at??null,lastReceived:latest?.received_at??null,sourceCommit:r.sourceCommit??null,heartbeat,heartbeatBasis:"last received report, not independent cron execution",status:latest?.status??"unknown",stale:heartbeat!=="healthy",ingestLagSeconds:Number.isFinite(lag)?Math.max(0,Math.round(lag)):null,counts:r.counts??null,metrics:r.metrics??{},checks:Array.isArray(r.checks)?r.checks.map(c=>({name:c.name,ok:c.ok,ms:c.ms})):[],probes:Array.isArray(r.probes)?r.probes.map(c=>({name:c.name,ok:c.ok,ms:c.ms,http:c.http})):[]};
  if(path==="/guardian/status"||path==="/health/overview"||path==="/health/services")return reply(200,status);
  if(path==="/guardian/coverage")return reply(200,{lastScan:status.lastScan,stale:status.stale,calendarDays:r.metrics?.calendarDays??null,independentPayloads:r.metrics?.independentSources??null,identityMatched:r.metrics?.identityMatched??null,identityExpected:r.metrics?.identityExpected??null});
  if(path==="/guardian/identities")return reply(200,{lastScan:status.lastScan,stale:status.stale,findings:(Array.isArray(r.findings)?r.findings:[]).filter(f=>f.code==="IDENTITY").map(f=>({id:f.id,severity:f.severity,message:message(f.message)})),matched:r.metrics?.identityMatched??null,expected:r.metrics?.identityExpected??null});
  if(path==="/notifications"){
   const rows=await db("guardian_incident_events",{select:"incident_id,event_type,severity,observed_at,notify",notify:"eq.true",order:"observed_at.desc",limit:"100"});
   return reply(200,{rows,scope:"in-console notification candidates only",limit:100});
  }
  const rows=await db("guardian_incidents",{select:"incident_id,code,severity,status,message,first_seen_at,last_seen_at,occurrences,resolved_at",order:"last_seen_at.desc",limit:"201"});
  return reply(200,{rows:rows.slice(0,200).map(x=>({...x,message:message(x.message)})),truncated:rows.length>200,lastScan:status.lastScan});
 }catch{return reply(502,{error:"read unavailable"})}
}
