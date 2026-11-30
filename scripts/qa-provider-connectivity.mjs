// One-time read-only connectivity probe. No credential discovery, retries or anti-bot workarounds.
const probes=[
 {name:"Sofascore seasons",url:"https://www.sofascore.com/api/v1/unique-tournament/17/seasons",validate:v=>Array.isArray(v.seasons)&&v.seasons.some(s=>Number.isInteger(s.id)&&typeof s.year==="string")},
 {name:"FotMob league",url:"https://www.fotmob.com/api/leagues?id=47",validate:v=>v&&typeof v==="object"&&v.details&&Number(v.details.id)===47}
];
for(const p of probes){
 try{
 const res=await fetch(p.url,{signal:AbortSignal.timeout(12000),redirect:"error",headers:{accept:"application/json"}});
 const type=res.headers.get("content-type")||"";
 if(!res.ok){console.log(JSON.stringify({source:p.name,status:res.status,result:"unavailable"}));continue}
 if(!type.includes("json")){console.log(JSON.stringify({source:p.name,status:res.status,result:"not JSON"}));continue}
 const v=await res.json();console.log(JSON.stringify({source:p.name,status:res.status,result:p.validate(v)?"schema verified":"unexpected schema"}));
 }catch(e){console.log(JSON.stringify({source:p.name,result:"request failed",error:String(e.message).slice(0,160)}))}
}
