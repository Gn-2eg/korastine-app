import {authorize,validateReport,issuer} from "./auth.mjs";
const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
let cachedKeys=null,cacheUntil=0;
async function keys(){
 if(cachedKeys&&Date.now()<cacheUntil)return cachedKeys;
 const r=await fetch(issuer+"/.well-known/jwks",{signal:AbortSignal.timeout(5000),redirect:"error"});
 if(!r.ok)throw Error("key service unavailable");
 const body=await r.json();if(!Array.isArray(body.keys))throw Error("bad keys");
 cachedKeys=body;cacheUntil=Date.now()+60000;return body;
}
async function readBounded(req){
 if(!req.body)throw Error("missing body");
 const reader=req.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,text="";
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>200000){await reader.cancel();throw Error("too large")}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}finally{reader.releaseLock()}
}
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"method"});
 let identity;
 try{const token=/^Bearer ([^\s]+)$/.exec(req.headers.get("authorization")||"")?.[1];identity=await authorize(token,keys)}catch{return reply(401,{error:"unauthorized workload"})}
 let row;try{row={run_key:identity.runKey,...validateReport(await readBounded(req))}}catch{return reply(400,{error:"invalid report"})}
 try{
  const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!base||!key)return reply(503,{error:"storage unavailable"});
  const r=await fetch(base+"/rest/v1/guardian_scan_runs?on_conflict=run_key",{method:"POST",signal:AbortSignal.timeout(8000),headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(row)});
  if(!r.ok)return reply(502,{error:"storage write failed"});
  return reply(200,{ok:true,run_key:identity.runKey});
 }catch{return reply(502,{error:"storage write failed"})}
});
