// Verify the GitHub-signed workload identity before touching the database.
export const issuer="https://token.actions.githubusercontent.com";
export const audience="https://snzbpzsuezieumkgjhyq.supabase.co/functions/v1/guardian-ingest";
const workflow="gn-2eg/korastine-app/.github/workflows/guardian360-core.yml@refs/heads/main";
const dec=s=>{if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error("encoding");return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))};
const parse=s=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(dec(s)));
export async function authorize(token,loadKeys,now=Date.now()){
 if(typeof token!=="string"||token.length>16000)throw Error("invalid token");
 const parts=token.split(".");if(parts.length!==3)throw Error("invalid token");
 const h=parse(parts[0]),p=parse(parts[1]),t=Math.floor(now/1000);
 if(h.alg!=="RS256"||typeof h.kid!=="string"||h.kid.length>200)throw Error("invalid header");
 if(p.iss!==issuer||p.aud!==audience||String(p.repository_id)!=="1474007864"||String(p.repository_owner_id)!=="328501195"||String(p.repository).toLowerCase()!=="gn-2eg/korastine-app"||p.ref!=="refs/heads/main"||String(p.workflow_ref).toLowerCase()!==workflow||!["schedule","workflow_dispatch","push","workflow_run"].includes(p.event_name)||!Number.isInteger(p.exp)||!Number.isInteger(p.iat)||!Number.isInteger(p.nbf)||p.exp<=t||p.nbf>t+30||p.iat>t+30||t-p.iat>600||p.exp-p.iat>600||!/^\d{1,24}$/.test(String(p.run_id))||!/^\d{1,6}$/.test(String(p.run_attempt)))throw Error("invalid workload claims");
 const jwks=await loadKeys();const keys=jwks.keys.filter(k=>k.kid===h.kid&&k.kty==="RSA"&&(!k.alg||k.alg==="RS256")&&(!k.use||k.use==="sig"));
 if(keys.length!==1)throw Error("unknown signing key");
 const key=await crypto.subtle.importKey("jwk",keys[0],{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,dec(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1])))throw Error("invalid signature");
 return {runKey:"github:"+p.run_id+":"+p.run_attempt};
}
export function validateReport(r,now=Date.now()){
 const stamp=Date.parse(r?.generatedAt),levels=["critical","error","warning","info"];
 if(r?.version!==1||!Number.isFinite(stamp)||stamp>now+60000||now-stamp>15*60000||!["healthy","warning","degraded"].includes(r.status)||!Array.isArray(r.findings)||r.findings.length>1000||!Array.isArray(r.checks)||!Array.isArray(r.probes))throw Error("invalid report");
 if(r.sourceCommit!==undefined&&!/^[a-f0-9]{40}$/.test(r.sourceCommit))throw Error("invalid source commit");
 const ids=new Set();
 for(const f of r.findings){if(!/^KS-[A-Z]+-[0-9a-f]{12}$/.test(f?.id)||ids.has(f.id)||!levels.includes(f.severity)||typeof f.message!=="string"||f.message.length>2000)throw Error("invalid finding");ids.add(f.id)}
 const counts=Object.fromEntries(levels.map(s=>[s,r.findings.filter(f=>f.severity===s).length]));
 if(levels.some(s=>r.counts?.[s]!==counts[s]))throw Error("count mismatch");
 if(r.status!==(counts.critical||counts.error?"degraded":counts.warning?"warning":"healthy"))throw Error("status mismatch");
 return {generated_at:new Date(stamp).toISOString(),status:r.status,report:r};
}
