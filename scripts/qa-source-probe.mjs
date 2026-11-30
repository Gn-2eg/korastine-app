const day="20261127";
for(const host of ["site.api.espn.com","site.web.api.espn.com"]){
 for(const league of ["eng.1","caf.champions"]){
  try{const r=await fetch("https://"+host+"/apis/site/v2/sports/soccer/"+league+"/scoreboard?dates="+day,{headers:{Origin:"https://korastine.de5.net"},signal:AbortSignal.timeout(12000)});let data;try{data=await r.json()}catch{};console.log("SOURCE_PROBE",JSON.stringify({host,league,status:r.status,cors:r.headers.get("access-control-allow-origin"),events:Array.isArray(data?.events)?data.events.length:null}));}catch(e){console.log("SOURCE_PROBE",JSON.stringify({host,league,error:e.message,cause:e.cause?.code}));}
 }
}
