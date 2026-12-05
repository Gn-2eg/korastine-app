import fs from "node:fs";
import {pathToFileURL} from "node:url";
const repo="gn-2eg/korastine-app";
const upstream=new Map([
 ["KORASTINE targeted freshness fallback",".github/workflows/freshness-fallback.yml"],
 ["Refresh same-origin scoreboards",".github/workflows/scoreboards.yml"],
 ["Regional season fixtures",".github/workflows/egypt-season-fixtures.yml"]
]);
export function permitted(event,payload,repository,ref){
 if(String(repository).toLowerCase()!==repo||ref!=="refs/heads/main")return false;
 if(["push","schedule","workflow_dispatch"].includes(event))return true;
 if(event!=="workflow_run")return false;
 const r=payload?.workflow_run;
 return !!r&&r.conclusion==="success"&&r.status==="completed"&&r.head_branch==="main"&&String(r.head_repository?.full_name).toLowerCase()===repo&&String(r.repository?.full_name).toLowerCase()===repo&&String(r.head_repository?.id)==="1474007864"&&String(r.repository?.id)==="1474007864"&&upstream.get(r.name)===r.path&&["schedule","workflow_dispatch","push","workflow_run"].includes(r.event);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const event=process.env.GITHUB_EVENT_NAME,payload=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,"utf8"));
 if(!permitted(event,payload,process.env.GITHUB_REPOSITORY,process.env.GITHUB_REF))throw Error("Untrusted prediction trigger");
 console.log("TRUSTED_PREDICTION_TRIGGER");
}
