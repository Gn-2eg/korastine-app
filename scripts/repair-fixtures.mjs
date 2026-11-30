import fs from "node:fs";
import {spawnSync} from "node:child_process";
import {repairTargets} from "./fixture-safety.mjs";
const report=JSON.parse(fs.readFileSync("guardian-report.json","utf8"));
if(Date.now()-Date.parse(report.generatedAt)>15*60000||!Array.isArray(report.discrepancies))throw Error("stale or malformed guardian report");
const allowed=new Set(["uefa.champions","eng.1","ksa.1","ksa.kings.cup","esp.1","ita.1","ger.1","fra.1","tur.1","uefa.europa","uefa.europa.conf","caf.champions","caf.confed","afc.champions","fifa.world","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","caf.nations","uefa.euro","conmebol.america","afc.asian.cup","uefa.nations","fifa.friendly","eng.fa","eng.league_cup","esp.copa_del_rey","ita.coppa_italia","usa.1"]);
const targets=repairTargets(report.discrepancies,allowed);console.log("REPAIR_TARGETS",JSON.stringify(targets));
for(const [key,path,env] of [["boards","scripts/fetch-scoreboards.mjs","KS_REPAIR_BOARDS"],["regional","scripts/fetch-egypt-fixtures.mjs","KS_REPAIR_REGIONAL"]]){
 if(!targets[key].length)continue;
 const r=spawnSync(process.execPath,[path],{stdio:"inherit",env:{...process.env,[env]:JSON.stringify(targets[key]),KS_INITIAL:"0"},timeout:120000});
 if(r.status!==0)throw Error("targeted refresh failed: "+key);
}
