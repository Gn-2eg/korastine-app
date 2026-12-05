import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
const file=path.resolve("scripts/prediction-catalog-store.mjs"),dir=fs.mkdtempSync(path.join(os.tmpdir(),"ks-import-")),old=process.cwd();
const calls=[];
try{
 process.chdir(dir);
 fs.writeFileSync("prediction-catalog.json",JSON.stringify(Array.from({length:301},(_,i)=>({fixture_key:"qa:"+i}))));
 process.env.ACTIONS_ID_TOKEN_REQUEST_URL="https://oidc.example.invalid/token";
 process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN="test-request";
 globalThis.fetch=async(u,opts)=>{
  if(String(u).startsWith("https://oidc.example.invalid/"))return {ok:true,json:async()=>({value:"test-token"})};
  assert.ok(String(u).endsWith("/prediction-ingest"));
  assert.equal(opts.headers.Authorization,"Bearer test-token");
  const body=JSON.parse(opts.body);calls.push(body);
  assert.equal(body.settle,false);
  assert.ok(body.rows.length>0&&body.rows.length<=300);
  return {ok:true,json:async()=>({ok:true,result:{imported:body.rows.length}})};
 };
 await import(pathToFileURL(file).href);
 assert.deepEqual(calls.map(x=>x.rows.length),[300,1]);
 console.log("PREDICTION_IMPORT_ONLY_PASS");
}finally{process.chdir(old);fs.rmSync(dir,{recursive:true,force:true})}
