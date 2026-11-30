import fs from "node:fs";
import assert from "node:assert/strict";
const app=fs.readFileSync("app.js","utf8");
const fn=app.slice(app.indexOf("function KSRecoverDay"),app.indexOf("function Y(e){",app.indexOf("function KSRecoverDay")));
const recover=new Function("function KSGoalKey(m){return m.comp+'|'+m.eid}"+fn+";return KSRecoverDay")();
const r=recover({matches:[{comp:"eng.1",eid:"1",hs:2}],errors:1,failed:["ita.1"]},{matches:[{comp:"eng.1",eid:"1",hs:0},{comp:"ita.1",eid:"2",hs:1}]});
assert.equal(r.matches.length,2);assert.equal(r.matches[0].hs,2);assert.equal(r.stale,true);
console.log("SOURCE RESILIENCE QA PASS");
