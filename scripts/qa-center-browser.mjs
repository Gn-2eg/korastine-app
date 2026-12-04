// Isolated browser regression using actual validated public match data; no repository data writes.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {chromium,webkit,devices} from "playwright";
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
for(const [name,engine,options] of [["chromium",chromium,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],["webkit",webkit,devices["iPhone 13"]]]){
 const browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext({...options,serviceWorkers:"block",timezoneId:"Africa/Cairo"});
  const page=await ctx.newPage(),errors=[];let requests=0;
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>{
   const u=new URL(route.request().url());
   if(u.hostname!=="qa.local")return route.abort();
   if(u.pathname==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/mc.css"></head><body><button id="qa">QA</button><script src="/live.js"></script><script src="/mc.js"></script></body></html>'});
   const key=u.pathname.slice(1);
   if(assets.has(key))return route.fulfill({contentType:key.endsWith(".css")?"text/css":"application/javascript",body:assets.get(key)});
   if(key==="provider-data/center.egy.json"){requests++;return route.fulfill({json:{version:1,competition:comp,matches:[saved]}})}
   return route.fulfill({status:404,body:"Not found"});
  });
  await page.goto("http://qa.local/");
  assert.equal(requests,0,"center data must not load before opening");
  await page.evaluate(m=>window.KSMC.open(m,{},"events"),m);
  await page.locator("#mc-panel-events .mc-event").first().waitFor();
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
