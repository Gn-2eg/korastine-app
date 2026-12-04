import fs from "node:fs";
import {buildCatalog,validateBatch} from "../supabase/functions/prediction-ingest/catalog.mjs";
const now=Date.now(),snapshots=[];
for(let offset=-7;offset<=2;offset++){const d=new Date(now+offset*86400000),key=d.toISOString().slice(0,10).replaceAll("-","");const path="scoreboards-slim/"+key+".json";if(fs.existsSync(path))snapshots.push(JSON.parse(fs.readFileSync(path,"utf8")))}
const region=JSON.parse(fs.readFileSync("egypt-fixtures.json","utf8"));
const out=buildCatalog(snapshots,region,now);
for(let i=0;i<out.rows.length;i+=1000)validateBatch(out.rows.slice(i,i+1000),now);
console.log("PREDICTION_CATALOG",JSON.stringify({days:snapshots.length,rows:out.rows.length,open:out.rows.filter(r=>r.status==="upcoming"&&Date.parse(r.kickoff)>now&&now-Date.parse(r.observed_at)<=2700000).length,final:out.rows.filter(r=>r.status==="final").length,skips:out.skips}));
fs.writeFileSync("prediction-catalog.json",JSON.stringify(out.rows));
