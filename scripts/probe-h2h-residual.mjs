for(const id of [96498,139526]){
try{const d=await (await fetch("https://www.fotmob.com/api/data/teams?id="+id,{signal:AbortSignal.timeout(10000)})).json();const u=new URL(d.fixtures.previousFixturesUrl);const r=await fetch(u,{signal:AbortSignal.timeout(10000)});const p=await r.json();console.log("OLDER_TEAM",id,r.status,JSON.stringify({keys:Object.keys(p),fields:Object.entries(p).map(([k,v])=>({k,type:typeof v,array:Array.isArray(v),len:v?.length,sample:Array.isArray(v)?v[0]:typeof v==="object"?Object.keys(v||{}):v}))}).slice(0,10000))}catch(e){console.log("OLDER_ERROR",e.message)}
}
