import assert from "node:assert/strict";
import fs from "node:fs";
import {chromium,webkit} from "playwright";
const d=JSON.parse(fs.readFileSync("provider-data/match-details/401900863.json","utf8"));
const m={comp:d.competition,eid:d.eventId,date:d.date,hs:d.hs,as:d.as,status:"ft",homeId:d.home.teamId,awayId:d.away.teamId,home:"NEOM",away:"Al Kholood"};
for(const engine of [chromium,webkit]){
 const browser=await engine.launch({headless:true});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:800}});
   await page.route("https://qa.invalid/**",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/provider-data/match-details/401900863.json")return route.fulfill({json:d});
    if(path==="/")return route.fulfill({contentType:"text/html",body:"<!doctype html><html lang='ar' dir='rtl'><body></body></html>"});
    return route.fulfill({status:404,body:""});
   });
   await page.goto("https://qa.invalid/");
   await page.addStyleTag({path:"mc.css"});
   await page.evaluate(()=>{window.KS_LIVE={statusLabel:()=>"انتهت المباراة",penaltyLabel:()=>"",teamIn:(c,s)=>s};window.KSLineup={render:(m,box)=>{box.textContent="التشكيلة الحالية"}}});
   await page.addScriptTag({path:"mc.js"});
   await page.evaluate(m=>KSMC.open(m,{},"lineup"),m);
   await page.locator(".mc-supplement-host .mc-player-detail").first().waitFor();
   assert.equal(await page.locator(".mc-supplement-host .mc-player-detail").count(),40);
   const expandable=page.locator(".mc-supplement-host .mc-player-detail").filter({has:page.locator(".mc-player-stats")}).first();
   await expandable.locator("summary").click();
   assert.equal(await expandable.getAttribute("open"),"");
   await page.locator("#mc-tab-ratings").click();
   await page.locator("#mc-panel-ratings .mc-player-rating").first().waitFor();
   assert.equal(await page.locator("#mc-panel-ratings .mc-player-rating").count(),27);
   assert.ok(!(await page.locator(".mc-supplement-host").isVisible()));
   await page.locator("#mc-tab-lineup").click();
   assert.ok(await page.locator(".mc-supplement-host").isVisible());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.evaluate(m=>KSMC.open({...m,hs:m.hs+1},{},"lineup"),m);
   await page.waitForTimeout(400);
   assert.equal(await page.locator(".mc-supplement-host").count(),0);
   await page.close();
   console.log("MATCH_DETAILS_BROWSER_PASS",engine.name(),width);
  }
 }finally{await browser.close()}
}
