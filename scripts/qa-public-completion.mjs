import {chromium,webkit,devices} from "playwright";
import assert from "node:assert/strict";
const root="https://korastine.de5.net/";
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
   assert.ok(v.rows>0&&v.errors===0,"production coverage failure");
   assert.equal(errors.length,0);
  }
 }finally{await browser.close()}
}
