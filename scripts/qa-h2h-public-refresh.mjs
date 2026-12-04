import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import {mergeCurrentSeason,refresh} from "./fetch-h2h.mjs";
import {createPublicReader} from "./public-page-reader.mjs";
const root=await fs.mkdtemp(path.join(os.tmpdir(),"ks-h2h-refresh-"));
try{
 for(const dir of ["h2h-cache","provider-data"])await fs.cp(dir,path.join(root,dir),{recursive:true});
 const p=path.join(root,"provider-data/h2h.egy.json"),prior=await fs.readFile(p,"utf8");
 let requests=0;
 const reader=createPublicReader({pause:0,fetcher:async()=>{requests++;return new Response("",{status:401})}});
 const result=await refresh({root,reader,targets:["egy","egylc","eng.1"],requireFresh:false});
 assert.equal(requests,1);assert.equal(result.refused,true);assert.equal(result.fresh,0);assert.equal(await fs.readFile(p,"utf8"),prior);
 const a={season:"2026/2027",teams:{"1":["A"],"2":["B"]},matches:[["1",100,"1","2",1,0,"egy"]],fixtures:[["1",100,"1","2"]]};
 const b={...a,matches:[["1",100,"1","2",2,0,"egy"],["2",200,"2","1",0,0,"egy"]],fixtures:[...a.fixtures,["2",200,"2","1"]]};
 const merged=mergeCurrentSeason(a,b);assert.equal(merged.matches.length,2);assert.equal(merged.matches[0][4],1);assert.equal(merged.conflicts,1);
 console.log("H2H_REFUSAL_AND_RETENTION_PASS",JSON.stringify({requests,previousPreserved:true,conflictPreserved:true}));
 const live=await refresh({root,targets:["egy","egylc","egycup","eng.1","esp.1","ita.1","ger.1","fra.1","tur.1","uae","caf.champions","caf.confed"]});
 assert.ok(live.fresh>0);
 for(const file of (await fs.readdir("provider-data")).filter(n=>/^h2h\.[a-z0-9.]+\.json$/.test(n))){
  const old=JSON.parse(await fs.readFile(path.join("provider-data",file),"utf8")),next=JSON.parse(await fs.readFile(path.join(root,"provider-data",file),"utf8"));
  const m=new Map(next.matches.map(r=>[String(r[0]),r]));
  for(const r of old.matches)assert.deepEqual(m.get(String(r[0]))?.slice(1,6),r.slice(1,6),file+" lost/changed "+r[0]);
 }
 console.log("H2H_REAL_REFRESH_PASS",JSON.stringify({...live,productionWrites:0,oldRowsPreserved:true}));
}finally{await fs.rm(root,{recursive:true,force:true})}
