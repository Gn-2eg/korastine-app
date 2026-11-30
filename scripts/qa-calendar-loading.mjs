import fs from "node:fs";import assert from "node:assert/strict";
process.env.TZ="Africa/Cairo";
const w={},source=fs.readFileSync("live.js","utf8"),started=Date.now(),progress=[];
const never=new Promise(()=>{});
const mock=async(url)=>{if(/^https?:/.test(url))return never;try{return {ok:true,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}}catch{return {ok:false,status:404}}};
const L=new Function("window","localStorage","fetch",source+";return window.KS_LIVE")(w,{getItem:()=>null,setItem:()=>{}},mock);
const day=new Date(2026,10,22,12);const d=await Promise.race([L.loadDay(day,true,p=>progress.push({ms:Date.now()-started,count:p.matches.length})),new Promise((_,reject)=>setTimeout(()=>reject(Error("calendar failed to settle")),45000))]);assert.ok(progress.length&&progress[0].count>0&&progress[0].ms<3000,JSON.stringify(progress));assert.ok(d.matches.length>=19,JSON.stringify({count:d.matches.length,errors:d.errors}));assert.ok(d.matches.some(m=>m.comp==="eng.1"&&m.status==="ft"));assert.ok(d.matches.every(m=>new Date(m.date).getDate()===22));assert.equal(new Set(d.matches.map(m=>m.comp+"|"+m.eid+"|"+m.home+"|"+m.away+"|"+m.date)).size,d.matches.length);console.log("HISTORICAL CALENDAR SLOW SOURCE PASS",JSON.stringify({firstMs:progress[0].ms,firstCount:progress[0].count,count:d.matches.length,errors:d.errors,totalMs:Date.now()-started}));process.exit(0);
