import fs from "node:fs";import crypto from "node:crypto";import assert from "node:assert/strict";
const path="logos/mirror-index.json",idx=JSON.parse(fs.readFileSync(path,"utf8")),source="https://a.espncdn.com/i/teamlogos/soccer/500/789.png";
const fixture=JSON.parse(fs.readFileSync("scoreboards/20261130.json","utf8")).boards["tur.1"].events.flatMap(e=>e.competitions.flatMap(c=>c.competitors)).find(c=>String(c.team.id)==="789");
assert.ok(fixture&&fixture.team.displayName==="Goztepe"&&fixture.team.logo===source,"verified fixture team identity");
if(idx.urls[source]){assert.ok(fs.existsSync(idx.urls[source]));console.log("GOZTEPE LOGO ALREADY LOCAL",idx.urls[source]);process.exit(0)}
const res=await fetch(source,{redirect:"error",signal:AbortSignal.timeout(15000),headers:{"User-Agent":"KORASTINE-Sports/1.0 (logo cache; https://korastine.de5.net/)"}});assert.equal(res.status,200);assert.ok(/^image\/png/i.test(res.headers.get("content-type")||""));const b=Buffer.from(await res.arrayBuffer());assert.ok(b.length>128&&b.length<=1500000);assert.ok(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));assert.ok(b.readUInt32BE(16)>=24&&b.readUInt32BE(20)>=24);const digest=crypto.createHash("sha256").update(b).digest("hex").slice(0,24),local="logos/mirror/"+digest+".png";
const other=Object.entries(idx.urls).filter(([url,p])=>p===local&&url!==source);assert.equal(other.length,0,"reject shared/default badge");
if(!fs.existsSync(local))fs.writeFileSync(local,b);
idx.urls[source]=local;idx.urls=Object.fromEntries(Object.entries(idx.urls).sort(([a],[b])=>a.localeCompare(b)));idx.files=[...new Set([...idx.files,local])].sort();fs.writeFileSync(path,JSON.stringify(idx)+"\n");
console.log("GOZTEPE LOCAL LOGO VERIFIED",JSON.stringify({teamId:789,bytes:b.length,width:b.readUInt32BE(16),height:b.readUInt32BE(20),path:local}));
