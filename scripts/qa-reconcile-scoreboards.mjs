import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {reconcileSnapshots,reconcileScoreboards} from "./reconcile-scoreboards.mjs";
const now=Date.parse("2026-12-02T07:00:00Z");
const event=(id,date,detail="Scheduled",state="pre",away="2")=>({id,date,status:{type:{state,detail}},competitions:[{competitors:[{homeAway:"home",team:{id:"1",displayName:"A"}},{homeAway:"away",team:{id:away,displayName:"B"}}]}]});
const snap=(day,at,events)=>({data:{day,boards:{"eng.1":{at,events}}}});
const a="2026-12-18T20:00:00Z",b="2026-12-20T16:00:00Z";
let x=snap("20261218",now-100,[event("1",a,"TBD"),event("2",a)]),y=snap("20261220",now-200,[event("1",b),event("3",b)]);
let result=reconcileSnapshots([x,y],now);
assert.equal(result.removed.length,1);assert.deepEqual(x.data.boards["eng.1"].events.map(e=>e.id),["2"]);assert.equal(y.data.boards["eng.1"].events.length,2);assert.equal(x.data.boards["eng.1"].at,now-100);
assert.equal(reconcileSnapshots([x,y],now).removed.length,0);
x=snap("20261218",now-200,[event("1",a)]);y=snap("20261220",now-100,[event("1",b)]);
assert.equal(reconcileSnapshots([x,y],now).removed.length,1);
for(const pair of [[event("1",a,"Scheduled","post"),event("1",b)],[event("1",a,"Scheduled","in"),event("1",b)],[event("1",a),event("1",b,"Scheduled","pre","3")],[event("1",a,"TBD"),event("1",b,"TBD")]]){
 x=snap("20261218",now-200,[pair[0]]);y=snap("20261220",now-100,[pair[1]]);
 const r=reconcileSnapshots([x,y],now);assert.equal(r.removed.length,0);assert.equal(r.unresolved.length,1);
}
x=snap("20261218",now-100,[event("1",a)]);y=snap("20261220",now-100,[event("1",b)]);
assert.equal(reconcileSnapshots([x,y],now).unresolved.length,1);
console.log("RECONCILIATION_UNIT_PASS");
const dir=await fs.mkdtemp(path.join(os.tmpdir(),"ks-board-reconcile-"));
try{
 await fs.cp("scoreboards",dir,{recursive:true});
 const r=await reconcileScoreboards(dir,now);
 console.log("ACTUAL_RECONCILIATION",JSON.stringify(r));
 const count=new Map();
 for(const name of (await fs.readdir(dir)).filter(x=>/^\d{8}\.json$/.test(x))){
  const data=JSON.parse(await fs.readFile(path.join(dir,name),"utf8"));
  for(const [comp,board] of Object.entries(data.boards))for(const e of board.events??[]){const k=comp+"|"+e.id;count.set(k,(count.get(k)||0)+1)}
 }
 assert.equal(count.get("caf.champions|401932155"),1);
 for(const id of ["401882758","401882757","401882760","401882762","401882765"])assert.equal(count.get("esp.1|"+id),1);
 const again=await reconcileScoreboards(dir,now);assert.equal(again.removed.length,0);
 console.log("ACTUAL_RECONCILIATION_PASS six known fixtures unique; idempotent");
}finally{await fs.rm(dir,{recursive:true,force:true})}
