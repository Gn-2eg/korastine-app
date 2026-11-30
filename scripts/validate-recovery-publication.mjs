import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
export function checkReport(r,now=Date.now()){
 const t=Date.parse(r?.generatedAt);
 if(!Number.isFinite(t)||t>now+60000||now-t>20*60000||!Array.isArray(r?.issues)||r.issues.length||r.independentSources!==39)throw Error("Incomplete or stale independent verification");
}
export function checkPaths(files){
 if(!Array.isArray(files)||!files.length||files.some(f=>f!=="egypt-fixtures.json"&&!(typeof f==="string"&&f.startsWith("scoreboards/")&&/^[0-9]{8}[.]json$/.test(f.slice(12)))))throw Error("Unexpected repair file");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==="report")checkReport(JSON.parse(fs.readFileSync(process.argv[3],"utf8")));
 else if(process.argv[2]==="staged")checkPaths(execFileSync("git",["diff","--cached","--name-only","-z"]).toString().split(String.fromCharCode(0)).filter(Boolean));
 else throw Error("unknown validation mode");
}
