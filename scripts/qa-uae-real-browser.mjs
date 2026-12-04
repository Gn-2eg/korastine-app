import {chromium,webkit,devices} from "playwright";
import {createServer} from "node:http";import fs from "node:fs/promises";import path from "node:path";import assert from "node:assert/strict";
const root=process.cwd(),mime={".js":"application/javascript",".html":"text/html",".json":"application/json",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png"};
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,"http://localhost"),p=path.resolve(root,"."+u.pathname);if(p===root)p=path.join(root,"index.html");if(!p.startsWith(root+path.sep))throw Error("path");res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream","Cache-Control":"no-store"});res.end(await fs.readFile(p))}catch{if(!res.headersSent)res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(8766,"127.0.0.1",r));
try{
 const snapshot=JSON.parse(await fs.readFile("egypt-fixtures.json","utf8")).competitions.uae;
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date("2026-12-05T12:00:00Z"));
 const expected=snapshot.matches.filter(m=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(m.date))===day);
 assert.ok(expected.length>=3);
 for(const [name,engine,opts] of [["chromium",chromium,devices["Pixel 7"]],["webkit",webkit,devices["iPhone 13"]]]){
  const b=await engine.launch();
  try{
   const c=await b.newContext({...opts,timezoneId:"Africa/Cairo",serviceWorkers:"block"}),p=await c.newPage(),direct=[],errors=[];
   p.on("request",r=>{if(r.url().includes("thesportsdb.com")&&r.url().includes("id=4678"))direct.push(r.url())});
   p.on("pageerror",e=>errors.push(e.message));
   await p.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:8766/")?r.continue():r.fulfill({status:503,contentType:"application/json",body:"{}"}));
   await p.goto("http://127.0.0.1:8766/",{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>!!window.KS_LIVE);
   const result=await p.evaluate(async()=>{const r=await window.KS_LIVE.loadDay(new Date(2026,11,5,12),false);return {rows:r.matches.filter(m=>m.comp==="uae").map(m=>({id:m.sourceId,date:m.date})),failed:r.failed}});
   assert.equal(result.rows.length,expected.length);assert.ok(result.rows.every(m=>expected.some(e=>e.sourceId===m.id&&e.date===m.date)));
   assert.ok(!result.failed.includes("uae"));assert.deepEqual(direct,[]);assert.ok(!errors.some(e=>/thesportsdb|4678/i.test(e)),JSON.stringify(errors));
   console.log("UAE_BROWSER_PASS",JSON.stringify({name,rows:result.rows.length,direct:direct.length,errors}));
  }finally{await b.close()}
 }
}finally{await new Promise(r=>server.close(r))}
