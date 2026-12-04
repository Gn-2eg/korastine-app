import { chromium,webkit,devices } from "playwright";
import assert from "node:assert/strict";
const root="https://korastine.de5.net/";
for(const [engine,options,name] of [[chromium,{},"chromium"],[webkit,devices["iPhone 13"],"webkit"]]){
 const browser=await engine.launch();
 try{
  const ctx=await browser.newContext({...options,timezoneId:"Africa/Cairo"});
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("requestfailed",r=>{if(/scoreboard|fixtures|mirror-index|live\.js/i.test(r.url()))requests.push({url:r.url().split("?")[0],failure:r.failure()?.errorText})});
  page.on("response",r=>{if(/scoreboard|fixtures|live\.js/i.test(r.url()))requests.push({url:r.url().split("?")[0],status:r.status()})});
  await page.goto(root,{waitUntil:"domcontentloaded",timeout:30000});
  await page.waitForFunction(()=>window.KS_LIVE&&document.querySelector("#dataStatus")&&!document.querySelector("#dataStatus").textContent.includes("بنحمّل"),{},{timeout:35000}).catch(()=>{});
  const report=await page.evaluate(async()=>{
   const L=window.KS_LIVE;if(!L)return {noLive:true};
   const day=new Date();day.setHours(12,0,0,0);
   const r=await L.loadDay(day,true);
   const raw=await Promise.all(["scoreboards-slim/"+L.dkey(day)+".json","scoreboards/"+L.dkey(day)+".json","egypt-fixtures.json"].map(async p=>{try{const r=await fetch(p,{cache:"no-cache"});const v=await r.json();return {p,status:r.status,keys:Object.keys(v).slice(0,4),boards:Object.keys(v.boards||v.competitions||{}).length}}catch(e){return {p,error:String(e)}}}));
   return {day:L.dkey(day),status:document.querySelector("#dataStatus")?.textContent,rows:r.matches.length,errors:r.errors,failed:r.failed,diagnostics:L.diagnostics(),raw,sw:!!navigator.serviceWorker?.controller,scripts:[...document.scripts].filter(s=>s.src.includes("live.js")).map(s=>s.src)};
  });
  console.log("PRODUCTION_BOARD",name,JSON.stringify({report,errors,requests:requests.slice(-85)}));
  await page.reload({waitUntil:"domcontentloaded",timeout:30000});
  const warm=await page.evaluate(async()=>{const L=window.KS_LIVE;const d=new Date();d.setHours(12,0,0,0);const r=await L.loadDay(d,true);return {day:L.dkey(d),rows:r.matches.length,errors:r.errors,failed:r.failed,sw:!!navigator.serviceWorker?.controller,diagnostics:L.diagnostics()}});
  console.log("PRODUCTION_WARM_BOARD",name,JSON.stringify(warm));
  assert.ok(!report.noLive&&report.rows>0&&report.errors===0&&warm.rows>0&&warm.errors===0,"live production failure "+name);
 }finally{await browser.close()}
}
