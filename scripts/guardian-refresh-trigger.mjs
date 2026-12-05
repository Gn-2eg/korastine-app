import fs from "node:fs";
import {pathToFileURL} from "node:url";
const repo="gn-2eg/korastine-app";
const allowed=new Map([
 ["KORASTINE Data Guardian",{path:".github/workflows/data-guardian.yml",events:["schedule"]}],
 ["KORASTINE Guardian safe recovery",{path:".github/workflows/guardian-recovery.yml",events:["schedule","workflow_dispatch"]}],
 ["KORASTINE targeted freshness fallback",{path:".github/workflows/freshness-fallback.yml",events:["schedule","push","workflow_dispatch","workflow_run"]}]
]);
export function permitted(payload,repository,ref){
 if(String(repository).toLowerCase()!==repo||ref!=="refs/heads/main")return false;
 const r=payload?.workflow_run,rule=allowed.get(r?.name);
 return !!rule&&r.path===rule.path&&rule.events.includes(r.event)&&r.status==="completed"&&r.conclusion==="success"&&r.head_branch==="main"&&[r.repository,r.head_repository].every(x=>String(x?.id)==="1474007864"&&String(x?.full_name).toLowerCase()===repo);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.GITHUB_EVENT_NAME!=="workflow_run"||!permitted(JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,"utf8")),process.env.GITHUB_REPOSITORY,process.env.GITHUB_REF))throw Error("Untrusted Guardian trigger");
 console.log("GUARDIAN_REFRESH_TRIGGER_AUTHORIZED");
}
