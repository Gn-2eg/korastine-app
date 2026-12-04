import assert from "node:assert/strict";
const origins=["https://korastine.de5.net","https://gn-2eg.github.io"];
for(const name of ["korastine-scoreboard-pilot","korastine-data-api-preview"]){
 const {default:w}=await import("../qa/scoreboard-workers/"+name+".mjs");
 const url="https://example.invalid/health";
 for(const origin of origins){
  const r=await w.fetch(new Request(url,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"cache-control, pragma"}}),{},{});assert.equal(r.status,204);assert.equal(r.headers.get("Access-Control-Allow-Origin"),origin);assert.match(r.headers.get("Access-Control-Allow-Methods"),/GET/);
  const g=await w.fetch(new Request(url,{headers:{Origin:origin}}),{},{});assert.equal(g.status,200);assert.equal(g.headers.get("Access-Control-Allow-Origin"),origin);
  for(const headers of [{"Access-Control-Request-Method":"POST"},{"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"authorization"}]){const r=await w.fetch(new Request(url,{method:"OPTIONS",headers:{Origin:origin,...headers}}),{},{});assert.equal(r.status,403)}
 }
 const bad=await w.fetch(new Request(url,{method:"OPTIONS",headers:{Origin:"https://example.org","Access-Control-Request-Method":"GET"}}),{},{});assert.equal(bad.status,403);assert.equal(bad.headers.get("Access-Control-Allow-Origin"),null);
 const denied=await w.fetch(new Request(url,{method:"POST",headers:{Origin:origins[0]}}),{},{});assert.equal(denied.status,405);
 console.log("SCOREBOARD_CORS_PASS",name);
}
