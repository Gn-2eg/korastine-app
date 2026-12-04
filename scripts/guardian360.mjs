// Guardian 360 phase 1: read-only orchestration; public-safe operational telemetry only.
import fs from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
export function issue(code,key,severity,message){
 return {id:"KS-"+code+"-"+createHash("sha256").update(code+"|"+key).digest("hex").slice(0,12),code,severity,message};
}
export function classify({calendar,identity,checks,probes,now=Date.now()}){
 const findings=[],add=(...a)=>findings.push(issue(...a));
 for(const c of checks)if(!c.ok)add("CHECK",c.name,"error","Check did not complete successfully: "+c.name);
 for(const p of probes)if(!p.ok)add("HTTP",p.name,"critical","Public endpoint unavailable or invalid: "+p.name);
 else if(p.ms>5000)add("LATENCY",p.name,"warning","Public endpoint response exceeded 5 seconds: "+p.name);
 if(!calendar||!Array.isArray(calendar.days)||calendar.days.length!==61)add("AUDIT","calendar","error","Full calendar audit missing or incomplete");
 else for(const d of calendar.days){
  if(d.errors)add("COVERAGE",d.day,"error","Competition coverage incomplete: "+d.day+" ("+d.errors+")");
  for(const m of d.staleRows||[])add("FRESHNESS",d.day+"|"+m.comp+"|"+m.id,"warning","Retained or stale fixture: "+d.day+" "+m.comp+" "+m.id);
  if(d.coverageFlag)add("FRESHNESS",d.day+"|coverage","warning","Stale coverage observation: "+d.day);
  if(d.unverified)add("STATUS",d.day,"error","Unverified match status: "+d.day+" ("+d.unverified+")");
 }
 if(!identity||!Array.isArray(identity.issues)||!Array.isArray(identity.identity?.findings))add("AUDIT","identity","error","Independent fixture audit missing or invalid");
 else{
  if(identity.independentSources!==39)add("SOURCE","coverage","warning","Independent source coverage "+identity.independentSources+"/39");
  for(const d of identity.discrepancies||[])add("COUNT",d.key,"error","Fixture count discrepancy: "+d.key+" expected "+d.expected+", displayed "+d.actual);
  for(const m of identity.identity.findings)add("IDENTITY",m.day+"|"+m.comp+"|"+m.home+"|"+m.away,m.kind==="final-score-differs"||m.kind==="finished-vs-upcoming"?"error":"warning","Fixture review: "+m.kind+" "+m.day+" "+m.comp+" "+m.home+" vs "+m.away);
  for(const m of identity.pendingReference||[])add("PENDING",m.day+"|"+m.comp+"|"+m.home+"|"+m.away,"info","Bracket participants not confirmed: "+m.day+" "+m.comp+" "+m.home+" vs "+m.away);
  for(const x of identity.issues)if(!x.startsWith("Fixture count discrepancy"))add("DATA",x,"error",x);
  for(const x of identity.warnings||[])if(/^(Unknown logo|Offline source unavailable|Independent source unavailable)/.test(x))add("SOURCE",x,"warning",x);
 }
 const unique=[...new Map(findings.map(f=>[f.id,f])).values()];
 const counts=Object.fromEntries(["critical","error","warning","info"].map(s=>[s,unique.filter(f=>f.severity===s).length]));
 return {version:1,generatedAt:new Date(now).toISOString(),scope:"public endpoint probes, repository snapshot and independent data audit; not a full security or live browser scan",status:counts.critical||counts.error?"degraded":counts.warning?"warning":"healthy",counts,checks,probes,findings:unique,metrics:{calendarDays:calendar?.days?.length??null,identityMatched:identity?.identity?.matched??null,identityExpected:identity?.identity?.expected??null,independentSources:identity?.independentSources??null}};
}
function run(name,args,timeout){
 const started=Date.now(),r=spawnSync(process.execPath,args,{encoding:"utf8",timeout,maxBuffer:16*1024*1024});
 // Existing diagnostic scripts produce detailed public-fixture logs; retain them in CI only.
 if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);
 return {name,ok:r.status===0&&!r.error,ms:Date.now()-started,exit:r.status,timeout:r.error?.code==="ETIMEDOUT"};
}
function report(path){try{return JSON.parse(fs.readFileSync(path,"utf8"))}catch{return null}}
async function probe(name,path,valid){
 const started=Date.now();try{
  const r=await fetch("https://korastine.de5.net/"+path,{signal:AbortSignal.timeout(10000),redirect:"error",cache:"no-store"});
  const body=await r.text();return {name,ok:r.ok&&valid(body),http:r.status,ms:Date.now()-started};
 }catch{return {name,ok:false,http:null,ms:Date.now()-started}}
}
export async function main(){
 for(const path of ["guardian-report.json","guardian360-calendar.json"])fs.rmSync(path,{force:true});
 const checks=[
 run("approved-logos",["scripts/qa-approved-logos.mjs"],30000),
 run("compact-parity",["scripts/qa-integrated-compact.mjs"],30000),
 run("calendar-freshness",["scripts/qa-calendar-freshness-all.mjs","guardian360-calendar.json"],60000),
 run("independent-fixture-audit",["scripts/data-guardian.mjs"],180000),
 run("security-headers",["scripts/qa-security-headers.mjs"],120000)];
 const probes=await Promise.all([probe("homepage","",s=>s.includes("KORASTINE")&&s.includes("live.js")),probe("service-worker","sw.js",s=>s.includes("korastine-app-")),probe("manifest","manifest.webmanifest",s=>{try{return !!JSON.parse(s).name}catch{return false}})]);
 const result=classify({calendar:report("guardian360-calendar.json"),identity:report("guardian-report.json"),checks,probes});
 const commit=process.env.GUARDIAN_SOURCE_COMMIT;
 if(commit){if(!/^[a-f0-9]{40}$/.test(commit))throw Error("Invalid source commit");result.sourceCommit=commit;}
 fs.writeFileSync("guardian360-report.json",JSON.stringify(result,null,2)+"\n");
 console.log("GUARDIAN360_REPORT",JSON.stringify(result));
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,"## Guardian 360 — "+result.status+"\n\n"+JSON.stringify(result.counts)+"\n\n"+result.findings.map(f=>"- "+f.severity+" "+f.id+": "+f.message.replace(/[<>]/g,"")).join("\n")+"\n");
 if(result.status==="degraded")process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
