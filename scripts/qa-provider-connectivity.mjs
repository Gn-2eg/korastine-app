// Read-only schema discovery, no scraping loops, credentials or anti-bot workarounds.
const url="https://www.fotmob.com/api/data/leagues?id=47";
function shape(v,depth=0){if(v===null)return null;if(Array.isArray(v))return {length:v.length,first:depth<4?shape(v[0],depth+1):typeof v[0]};if(typeof v==="object"){if(depth>=4)return Object.keys(v);return Object.fromEntries(Object.keys(v).slice(0,60).map(k=>[k,shape(v[k],depth+1)]))}return typeof v}
try{
 const r=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),redirect:"error"});
 console.log("FOTMOB_STATUS",r.status);
 if(r.ok&&(r.headers.get("content-type")||"").includes("json")){
 const v=await r.json();
 console.log("FOTMOB_SHAPE",JSON.stringify(shape(v)));
 console.log("FOTMOB_SEASON",JSON.stringify({details:v.details,season:v.season,seasonStatLinks:v.stats?.seasonStatLinks,historyKeys:Object.keys(v.history||{})}).slice(0,18000));
 }
}catch(e){console.log("FOTMOB_ERROR",e.message)}
