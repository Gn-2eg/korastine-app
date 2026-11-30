import fs from "node:fs";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
const path="egypt-fixtures.json",original=fs.readFileSync(path,"utf8"),data=JSON.parse(original);
const cup=data.competitions.egylc;
const row=cup.matches.find(m=>m.status==="upcoming"&&m.date>Date.now()+3600000&&m.date<Date.now()+7*86400000);
assert.ok(row,"No upcoming Cup match for recovery fixture");
try{
 cup.matches=cup.matches.filter(m=>m.sourceId!==row.sourceId);
 fs.writeFileSync(path,JSON.stringify(data));
 const run=spawnSync(process.execPath,["scripts/fetch-egypt-fixtures.mjs"],{env:{...process.env,KS_REPAIR_REGIONAL:'["egylc"]'},stdio:"inherit",timeout:30000});
 assert.equal(run.status,0,"targeted repair failed");
 const repaired=JSON.parse(fs.readFileSync(path,"utf8"));
 assert.ok(repaired.competitions.egylc.matches.some(m=>m.sourceId===row.sourceId),"missing fixture not restored");
 for(const key of Object.keys(data.competitions))if(key!=="egylc")assert.deepEqual(repaired.competitions[key],data.competitions[key]);
 console.log("REAL TARGETED RECOVERY PASS",row.sourceId);
}finally{fs.writeFileSync(path,original)}
