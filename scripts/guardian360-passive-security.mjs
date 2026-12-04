import fs from "node:fs";
import {execFileSync} from "node:child_process";
// Passive inspection: tracked public assets only, no active attack, no credential disclosure.
const origin="https://korastine.de5.net/";
const tracked=execFileSync("git",["ls-files","-z"],{encoding:"utf8"}).split("\0").filter(p=>p&&!p.includes("/")&&/\.(?:js|html|css|json|webmanifest|map)$/i.test(p));
const patterns=[
 ["private-key",/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
 ["github-secret",/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/],
 ["supabase-secret",/\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
 ["live-payment-secret",/\b(?:sk_live|rk_live)_[A-Za-z0-9]{16,}\b/],
 ["cloud-access-key",/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/]
];
const findings=[];
for(const file of tracked){
 const stat=fs.statSync(file);if(stat.size>10*1024*1024){findings.push({kind:"size-review",file});continue}
 const lines=fs.readFileSync(file,"utf8").split("\n");
 for(let i=0;i<lines.length;i++){
  const line=lines[i];for(const [kind,re] of patterns)if(re.test(line))findings.push({kind,file,line:i+1});
  for(const m of line.matchAll(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g)){
   try{const p=JSON.parse(Buffer.from(m[0].split(".")[1],"base64url").toString("utf8"));if(p.role==="service_role")findings.push({kind:"privileged-jwt",file,line:i+1})}catch{}
  }
 }
}
const r=await fetch(origin,{redirect:"error",signal:AbortSignal.timeout(15000)}),body=await r.text();
const csp=r.headers.get("content-security-policy")||"",metaCsp=/<meta\b[^>]*http-equiv=["']Content-Security-Policy["']/i.test(body);
const headers={http:r.status,https:new URL(r.url).protocol==="https:",cspHeader:!!csp,cspMeta:metaCsp,frameProtection:!!r.headers.get("x-frame-options")||/(?:^|;)\s*frame-ancestors\b/i.test(csp),hsts:!!r.headers.get("strict-transport-security"),nosniff:/nosniff/i.test(r.headers.get("x-content-type-options")||""),referrerPolicy:!!r.headers.get("referrer-policy"),permissionsPolicy:!!r.headers.get("permissions-policy")};
const report={generatedAt:new Date().toISOString(),scope:"passive tracked root public asset pattern scan and public HTTP response headers; not penetration test",filesScanned:tracked.length,findings,headers,review:Object.entries(headers).filter(([k,v])=>v===false&&!["cspHeader","cspMeta"].includes(k)).map(([key])=>key).concat(!headers.cspHeader&&!headers.cspMeta?["csp"]:[])};
fs.writeFileSync("guardian360-passive-security.json",JSON.stringify(report,null,2)+"\n");
console.log("GUARDIAN_PASSIVE_SECURITY",JSON.stringify(report));
if(!r.ok||findings.some(f=>f.kind!=="size-review"))process.exitCode=1;
