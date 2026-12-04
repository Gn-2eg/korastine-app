import {chromium,webkit,devices} from "playwright";
import assert from "node:assert/strict";
const root="https://korastine.de5.net/";
for(const host of ["korastine-scoreboard-pilot","korastine-data-api-preview"]){
 const path=host.endsWith("pilot")?"/scoreboard/caf.champions?dates="+new Date().toISOString().slice(0,10).replaceAll("-",""):"/v2/scoreboard/caf.champions?day="+new Date().toISOString().slice(0,10).replaceAll("-","");
 const url="https://"+host+".gn-acc.workers.dev"+path;
 const r=await fetch(url,{method:"OPTIONS",headers:{Origin:"https://korastine.de5.net","Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"cache-control, pragma"}});
 const bad=await fetch(url,{method:"OPTIONS",headers:{Origin:"https://example.org","Access-Control-Request-Method":"GET"}});
 console.log("PUBLIC_CORS_CHECK",JSON.stringify({host,allowed:r.status,origin:r.headers.get("access-control-allow-origin"),denied:bad.status}));
 assert.equal(r.status,204);assert.equal(r.headers.get("access-control-allow-origin"),"https://korastine.de5.net");assert.equal(bad.status,403);assert.equal(bad.headers.get("access-control-allow-origin"),null);
}
const failures=[];
for(const [engine,options,name] of [[chromium,{},"chromium"],[webkit,devices["iPhone 13"],"webkit"]]){
 const browser=await engine.launch();
 try{
  const ctx=await browser.newContext({...options,timezoneId:"Africa/Cairo"});
  const page=await ctx.newPage(),errors=[],direct=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().includes("site.api.espn.com")&&r.url().includes("/scoreboard"))direct.push(r.url())});
  for(const kind of ["cold","warm"]){
   direct.length=0;
   await page.addInitScript(()=>{window.__qaTiming={first:null,done:null};const tick=()=>{const s=document.getElementById("dataStatus"),blocks=document.getElementById("leagueBlocks");if(!s||!blocks)return;const t=performance.now();if(window.__qaTiming.first===null&&blocks.querySelector(".match,.match-card,.match-row,[data-match],.team,.mrow"))window.__qaTiming.first=t;if(window.__qaTiming.done===null&&s.textContent.includes("آخر تحديث")&&!s.textContent.includes("بنحمّل"))window.__qaTiming.done=t};new MutationObserver(tick).observe(document,{childList:true,subtree:true,characterData:true});});
   await page.goto(root,{waitUntil:"domcontentloaded",timeout:30000});
   await page.waitForFunction(()=>window.__qaTiming?.done!==null&&window.__qaTiming?.done!==undefined,{},{timeout:35000});
   const v=await page.evaluate(async()=>{const L=window.KS_LIVE,d=new Date();d.setHours(12,0,0,0);const r=L.peekDay(d);return {timing:window.__qaTiming,status:document.getElementById("dataStatus").textContent,rows:r?.matches.length??null,errors:r?.errors??null,version:[...document.scripts].find(s=>s.src.includes("live.js"))?.src,controlled:!!navigator.serviceWorker?.controller}});
   console.log("PUBLIC_COMPLETION",JSON.stringify({name,kind,...v,direct:direct.length,pageErrors:errors}));
   assert.ok(v.version?.includes("v=191"),"production version mismatch");
   assert.ok(v.rows!==null&&v.errors===0,"production coverage failure");
   assert.ok(!v.status.includes("بيانات محفوظة"),"calendar observations stale");
   assert.equal(errors.length,0);
  }
 }catch(e){failures.push(name+": "+e.message);console.error("PUBLIC_CHECK_FAILURE",name,e.message)}finally{await browser.close()}
}

assert.deepEqual(failures,[]);
