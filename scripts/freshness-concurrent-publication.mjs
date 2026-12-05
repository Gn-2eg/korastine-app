import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import {checkPaths} from "./validate-recovery-publication.mjs";
const git=(args,cwd)=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
export function checkConcurrent(base,latest,cwd){
 for(const id of [base,latest])if(!/^[a-f0-9]{40}$/.test(id))throw Error("Invalid commit identity");
 const changed=git(["diff","--name-only","-z",base,latest],cwd).split("\0").filter(Boolean);
 // Reports are bound to the audited data and algorithms. A concurrent SEO,
 // tables or shell-only commit does not invalidate that evidence.
 const critical=changed.filter(p=>/^(?:scoreboards(?:-slim)?\/|scripts\/|egypt-fixtures\.json$|live\.js$|fixtures\.json$|logos\/mirror-index\.json$)/.test(p));
 if(critical.length)throw Error("Concurrent audited input change: "+critical.slice(0,10).join(", "));
 return changed;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [base,latest]=process.argv.slice(2);
 const changed=checkConcurrent(base,latest);
 console.log("FRESHNESS_CONCURRENT_INPUTS_PASS",JSON.stringify({unrelatedChanges:changed.length}));
}
