import assert from "node:assert/strict";
const get=async(url)=>{const r=await fetch(url,{signal:AbortSignal.timeout(20000),cache:"no-store"});assert.ok(r.ok,url+" HTTP "+r.status);return r};
const home=await get("https://korastine.de5.net/");assert.match(await home.text(),/KORASTINE/);
const admin=await get("https://korastine.de5.net/admin/");assert.match(await admin.text(),/COMMAND CENTER/);
const preview=await (await get("https://korastine-preview.gn-acc.workers.dev/api/health")).json();assert.equal(preview.authConfigured,false);assert.equal(preview.predictionConfigured,false);
const proxy=await (await get("https://korastine-live-proxy.gn-acc.workers.dev/")).json();assert.ok(Array.isArray(proxy.matches));
const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).replaceAll("-","");
const paths=["https://korastine-data-api-preview.gn-acc.workers.dev/v2/scoreboard/eng.1?day="+day,"https://korastine-scoreboard-pilot.gn-acc.workers.dev/scoreboard/eng.1?dates="+day];for(const url of paths){const r=await get(url);const body=await r.json();assert.ok(body&&typeof body==="object");console.log("PUBLIC_SCOREBOARD_REACHABLE",new URL(url).hostname)}
const endpoint=await fetch("https://snzbpzsuezieumkgjhyq.supabase.co/functions/v1/admin-read/session",{signal:AbortSignal.timeout(12000)});assert.equal(endpoint.status,401);
console.log("LEGACY_ISOLATION_SMOKE_PASS",{previewAuth:preview.authConfigured,previewPredictions:preview.predictionConfigured,proxyRows:proxy.matches.length,adminEndpoint:endpoint.status});
