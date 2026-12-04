// Isolated browser regression using actual validated public match data; no repository data writes.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {chromium,webkit,devices} from "playwright";
import {createServer} from "node:http";
import {createPublicReader} from "./public-page-reader.mjs";
import {mapping} from "./fetch-fotmob.mjs";
import {normalizeCenterEvents} from "./center-events.mjs";
const reader=createPublicReader(),comp="egy",league=mapping[comp];
const raw=await reader.league(league),fixture=raw.fixtures.allMatches.find(m=>String(m.id)==="5996770");
assert.ok(fixture,"Missing audited Egyptian fixture");
const saved=normalizeCenterEvents(await reader.match(fixture),league,fixture,comp);
assert.ok(saved?.events?.rows?.length>1&&Object.keys(saved.stats??{}).length>=10);
const m={comp,status:"ft",date:saved.date,home:saved.home,away:saved.away,hs:saved.hs,as:saved.as,fotmobId:saved.id,providerHomeId:saved.homeId,providerAwayId:saved.awayId};
const assets=new Map(await Promise.all(["live.js","mc.js","mc.css"].map(async name=>[name,await fs.readFile(name,"utf8")])));
const code=assets.get("mc.js"),start=code.indexOf("  function ratingTeamKey"),end=code.indexOf("  function getSummary",start),st=code.indexOf("  var STATS ="),se=code.indexOf("  function teamSide",st);
const L=new Function("window","localStorage",assets.get("live.js")+";return window.KS_LIVE")({}, {getItem:()=>null,setItem:()=>{}});
const choose=new Function("window",code.slice(start,end)+code.slice(st,se)+";return chooseSavedCenter")({KS_LIVE:L});
const selected=choose([saved],m);
console.log("REAL_SELECTOR",JSON.stringify({events:selected?.events?.rows.length??0,stats:selected?.stats?.rows.length??0,expected:saved.events.rows.length,invalidRows:saved.events.rows.filter(e=>typeof e.min!=="string"||!/^\d{1,3}(?:\+\d{1,2})?′$/.test(e.min)||typeof e.sub!=="string").length}));
assert.ok(selected?.events?.rows.length,"Real match rejected by client selector");
const server=createServer((req,res)=>{
 const key=new URL(req.url,"http://localhost").pathname.slice(1);
 if(!key){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end('<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/mc.css"></head><body><button id="qa">QA</button><script src="/live.js"></script><script src="/mc.js"></script></body></html>')}
 if(assets.has(key)){res.writeHead(200,{"Content-Type":key.endsWith(".css")?"text/css":"application/javascript"});return res.end(assets.get(key))}
 if(key==="provider-data/center.egy.json"){res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"});return res.end(JSON.stringify({version:1,competition:comp,matches:[saved]}))}
 res.writeHead(404);res.end("Not found");
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const base="http://127.0.0.1:"+server.address().port;
try{
for(const [name,engine,options] of [["chromium",chromium,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],["webkit",webkit,devices["iPhone 13"]]]){
 const browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext({...options,serviceWorkers:"block",timezoneId:"Africa/Cairo"});
  const page=await ctx.newPage(),errors=[];let requests=0;
  page.on("pageerror",e=>errors.push(e.message));
  const network=[];
  page.on("request",req=>{if(req.url().includes("/provider-data/center."))requests++});
  page.on("response",res=>{if(res.url().includes("/provider-data/center."))network.push({url:res.url(),status:res.status()})});
  page.on("requestfailed",req=>network.push({url:req.url(),error:req.failure()?.errorText}));
  await page.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
  await page.goto(base+"/");
  assert.equal(requests,0,"center data must not load before opening");
  await page.evaluate(m=>window.KSMC.open(m,{},"events"),m);
  try{await page.locator("#mc-panel-events .mc-event").first().waitFor({timeout:12000})}
  catch(e){console.log("CENTER_BROWSER_DIAGNOSTIC",JSON.stringify({name,requests,network,errors,dom:await page.evaluate(()=>({panel:document.querySelector("#mc-panel-events")?.innerText,hidden:document.querySelector("#mc-panel-events")?.hidden,rows:document.querySelectorAll("#mc-panel-events .mc-event").length,dialogHidden:document.querySelector(".mc-ov")?.hidden,tab:document.querySelector("#mc-tab-events")?.getAttribute("aria-selected")}))}));throw e}
  assert.equal(await page.locator("#mc-panel-events .mc-event").count(),saved.events.rows.filter(e=>e.k!=="ht").length);
  const goal=saved.events.rows.find(e=>e.k==="goal");
  assert.ok((await page.locator("#mc-panel-events").innerText()).includes(goal.label));
  await page.locator("#mc-tab-stats").click();
  await page.locator("#mc-panel-stats .mc-stat-row").first().waitFor();
  assert.equal(await page.locator("#mc-panel-stats .mc-stat-row").count(),Object.keys(saved.stats).filter(k=>k!=="possessionPct").length);
  assert.equal(requests,1,"events and stats share one saved-data request");
  await page.locator(".mc-back").click();
  await page.evaluate(m=>window.KSMC.open({...m,hs:m.hs+1},{},"events"),m);
  await page.locator("#mc-panel-events .mc-state").waitFor();
  assert.equal(await page.locator("#mc-panel-events .mc-event").count(),0);
  assert.deepEqual(errors,[]);
  console.log("CENTER_BROWSER_PASS",JSON.stringify({name,events:saved.events.rows.length,stats:Object.keys(saved.stats).length,noEidFallback:true,sharedRequest:true,wrongScoreRejected:true,scope:"isolated match center"}));
 }finally{await browser.close()}
}

}finally{await new Promise(resolve=>server.close(resolve))}
