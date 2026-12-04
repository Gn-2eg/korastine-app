import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {slimBoards} from "./build-slim-boards.mjs";
const code=await fs.readFile("live.js","utf8");
const needle="return{COMPS:a,TEAMS:o,uniqueFixtures:";
assert.ok(code.includes(needle));
const L=new Function("window","localStorage",code.replace(needle,"return{boardRowsQA:KSBoardRows,COMPS:a,TEAMS:o,uniqueFixtures:")+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
let fullBytes=0,compactBytes=0,events=0,boards=0,files=0;
for(const f of (await fs.readdir("scoreboards")).filter(n=>/^\d{8}\.json$/.test(n))){
 const raw=await fs.readFile("scoreboards/"+f,"utf8"),data=JSON.parse(raw),slim=slimBoards(data);
 assert.equal(slim.slim,2);assert.equal(slim.day,data.day);
 for(const [key,b] of Object.entries(data.boards)){
  if(!Array.isArray(b.events)||!Number.isFinite(b.at))continue;
  const comp=L.COMPS.find(c=>c.id===key);assert.ok(comp,key);
  assert.deepEqual(L.boardRowsQA(comp,slim.boards[key]),L.boardRowsQA(comp,b),f+":"+key);
  boards++;events+=b.events.length;
 }
 fullBytes+=Buffer.byteLength(raw);compactBytes+=Buffer.byteLength(JSON.stringify(slim));files++;
}
assert.ok(events>0&&compactBytes<fullBytes);
const html=await fs.readFile("index.html","utf8"),sw=await fs.readFile("sw.js","utf8");
for(const file of ["live.js","app.js","mc.js"]){const m=sw.match(new RegExp(file.replace(".","\\.")+"\\?v=[^\\\"']+"));assert.ok(m,file);if(file!=="mc.js")assert.ok(html.includes(m[0]),"shell mismatch "+file)}
assert.ok(sw.includes("scoreboards(?:-slim)?"),"compact boards must remain network-only");
assert.ok(html.includes("script-src 'self'"),"CSP must be preserved");
console.log("COMPACT_BOARD_PARITY_PASS",JSON.stringify({files,boards,events,fullBytes,compactBytes,reductionPct:Math.round(100*(1-compactBytes/fullBytes)),fullRowParity:true}));
