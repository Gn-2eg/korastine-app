import {webkit,devices} from "playwright";
import fs from "node:fs/promises";import {createServer} from "node:http";import {resolve,extname,sep} from "node:path";import assert from "node:assert/strict";
const root=process.cwd(),mime={".js":"application/javascript",".html":"text/html",".json":"application/json",".css":"text/css",".png":"image/png",".svg":"image/svg+xml",".webp":"image/webp",".webmanifest":"application/manifest+json"};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost");let p=resolve(root,decodeURIComponent(u.pathname.slice(1))||"index.html");if(!p.startsWith(root+sep))throw Error("path");if((await fs.stat(p)).isDirectory())p=resolve(p,"index.html");const b=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"});res.end(b)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const browser=await webkit.launch();
try{
 const ctx=await browser.newContext({...devices["iPhone 13"],timezoneId:"Africa/Cairo",serviceWorkers:"block"}),page=await ctx.newPage();
 const snapshot=JSON.parse(await fs.readFile("scoreboards/20261220.json","utf8"));
 const clock=Math.max(Date.parse("2026-12-04T21:00:00Z"),...Object.values(snapshot.boards).map(b=>b.at))+1000;
 await page.clock.setFixedTime(new Date(clock));const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",async route=>{const u=new URL(route.request().url());if(u.hostname!=="127.0.0.1")return route.fulfill({status:503,json:{}});if(/scoreboards-slim\/202612(?:1[67])\.json$/.test(u.pathname))await new Promise(r=>setTimeout(r,1800));try{return await route.continue()}catch{}});
 await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>!!window.KS_LIVE&&!!document.querySelector("#dayStrip [data-offset]"));
 const offset=await page.evaluate(()=>{const d=new Date();d.setHours(12,0,0,0);return Math.round((new Date(2026,11,20,12)-d)/86400000)});
 for(const o of [offset-3,offset-2,offset-3,offset+1,offset]){await page.locator('#dayStrip [data-offset="'+o+'"]').evaluate(b=>b.click());await page.waitForTimeout(60)}
 await page.waitForFunction(o=>{const d=new Date();d.setDate(d.getDate()+o);const data=window.KS_LIVE.peekDay(d),label=document.querySelector("#dataStatus")?.textContent||"";return document.querySelector('#dayStrip [aria-current="date"]')?.dataset.offset===String(o)&&data&&data.matches.length>0&&!data.errors&&!/بنحمّل|تعذّر|تعذر/.test(label)&&document.querySelectorAll(".match-row").length>0},offset,{timeout:30000});
 const result=await page.evaluate(o=>{const d=new Date();d.setDate(d.getDate()+o);const data=window.KS_LIVE.peekDay(d);return {day:window.KS_LIVE.dkey(d),rows:data.matches.length,allSameDay:data.matches.every(m=>new Date(m.date).toDateString()===d.toDateString()),status:document.querySelector("#dataStatus").textContent}},offset);
 assert.equal(result.day,"20261220");assert.ok(result.allSameDay);assert.deepEqual(errors,[]);console.log("IOS_WEBKIT_RAPID_NAVIGATION_PASS",JSON.stringify(result));
}finally{await browser.close();await new Promise(r=>server.close(r))}
