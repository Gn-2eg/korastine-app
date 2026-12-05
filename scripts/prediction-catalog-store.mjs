import fs from "node:fs";import assert from "node:assert/strict";
const endpoint="https://snzbpzsuezieumkgjhyq.supabase.co/functions/v1/prediction-ingest";
const {ACTIONS_ID_TOKEN_REQUEST_URL:url,ACTIONS_ID_TOKEN_REQUEST_TOKEN:requestToken}=process.env;
assert.ok(url&&requestToken,"OIDC required");
const u=new URL(url);u.searchParams.set("audience",endpoint);
const tr=await fetch(u,{headers:{Authorization:"Bearer "+requestToken},signal:AbortSignal.timeout(10000)});
if(!tr.ok)throw Error("OIDC failed "+tr.status);const token=(await tr.json()).value;assert.ok(token);
const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
async function send(rows){const r=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({version:1,rows,settle:false}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error("Prediction sync failed "+r.status);const body=await r.json();assert.equal(body.ok,true);return body.result}
const rows=JSON.parse(fs.readFileSync("prediction-catalog.json","utf8"));assert.ok(Array.isArray(rows));
for(let i=0;i<rows.length;i+=300)console.log("PREDICTION_IMPORT",JSON.stringify(await send(rows.slice(i,i+300))));
// Settlement is owned exclusively by the independent Supabase Cron job.
console.log("PREDICTION_IMPORT_COMPLETE",JSON.stringify({rows:rows.length,settlement:"independent-supabase-cron"}));
