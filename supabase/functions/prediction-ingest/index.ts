import {authorize,issuer} from "./auth.mjs";
import {validateBatch} from "./catalog.mjs";
const reply=(status:number,data:unknown)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
let cached:unknown=null,until=0;
async function keys(){if(cached&&Date.now()<until)return cached;const r=await fetch(issuer+"/.well-known/jwks",{signal:AbortSignal.timeout(5000),redirect:"error"});if(!r.ok)throw Error("JWKS");const data=await r.json();if(!Array.isArray(data.keys))throw Error("JWKS");cached=data;until=Date.now()+60000;return cached}
async function bounded(req:Request){if(!req.body)throw Error("body");const reader=req.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,s="";try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>700000){await reader.cancel();throw Error("body limit")}s+=decoder.decode(value,{stream:true})}return JSON.parse(s+decoder.decode())}finally{reader.releaseLock()}}
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"method"});
 try{await authorize(/^Bearer ([^\s]+)$/.exec(req.headers.get("authorization")||"")?.[1],keys)}catch{return reply(401,{error:"unauthorized workload"})}
 let rows,settle:boolean;
 try{const body=await bounded(req);if(body.version!==1||typeof body.settle!=="boolean")throw Error("version");rows=validateBatch(body.rows);settle=body.settle;if(settle&&rows.length)throw Error("separate settlement")}catch{return reply(400,{error:"invalid batch"})}
 const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!base||!key)return reply(503,{error:"storage unavailable"});
 try{const rpc=settle?"korastine_settle_account_picks":"korastine_import_prediction_fixtures";const r=await fetch(base+"/rest/v1/rpc/"+rpc,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(settle?{}:{p_rows:rows}),signal:AbortSignal.timeout(20000)});if(!r.ok)return reply(502,{error:"operation rejected"});return reply(200,{ok:true,result:await r.json()})}catch{return reply(502,{error:"storage unavailable"})}
});
