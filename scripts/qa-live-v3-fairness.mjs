import fs from "node:fs";import assert from "node:assert/strict";
const s=fs.readFileSync("live.js","utf8"),c=s.slice(s.indexOf("var KSFastCursor=0;"),s.indexOf("function KSRefreshLive("));
const pick=new Function("KSInternationalFast","KSFastBoardKey",c+";return KSFastKeys")(()=>true,m=>m.comp);
const rows=Array.from({length:37},(_,i)=>({comp:"comp"+i,status:"live"})),seen=new Set();
for(let i=0;i<5;i++){const keys=pick(rows);assert.equal(keys.length,8);assert.equal(new Set(keys).size,8);keys.forEach(k=>seen.add(k))}
assert.equal(seen.size,37);assert.equal(pick(rows.slice(0,3)).length,3);
console.log("FAST_BOARD_FAIRNESS_PASS",{competitions:seen.size,maxConcurrent:8});
