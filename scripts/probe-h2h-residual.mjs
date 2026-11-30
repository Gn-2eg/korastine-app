for(const id of [96498,101897,139526]){
 try{const r=await fetch("https://www.fotmob.com/api/data/teams?id="+id,{signal:AbortSignal.timeout(10000)});const d=await r.json(),f=d.fixtures;console.log("TEAM_ROWS",id,JSON.stringify({previous:f.previousFixturesUrl,seasons:d.allAvailableSeasons,allKeys:Object.keys(f.allFixtures||{}),sample:Object.entries(f.allFixtures||{}).slice(0,5).map(([k,v])=>({k,array:Array.isArray(v),len:v?.length,value:Array.isArray(v)?v[0]:v}))}).slice(0,9000))}catch(e){console.log("TEAM_ERROR",e.message)}
}
