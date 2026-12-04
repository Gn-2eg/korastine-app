import {chromium} from "playwright";
import fs from "node:fs/promises";import zlib from "node:zlib";import {createServer} from "node:http";import {resolve,extname,sep} from "node:path";import assert from "node:assert/strict";
const base=process.cwd(),roots={baseline:"/tmp/ks-data-baseline",candidate:base};
const mime={".js":"application/javascript",".html":"text/html; charset=utf-8",".json":"application/json",".css":"text/css",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".webmanifest":"application/manifest+json",".woff2":"font/woff2"};
const fixtures=JSON.parse(await fs.readFile("fixtures.json","utf8")),idx=JSON.parse(await fs.readFile("logos/mirror-index.json","utf8"));
const gzCache=new Map();const boardCache=new Map(),delay=ms=>new Promise(r=>setTimeout(r,ms));async function board(day,comp){if(!boardCache.has(day)){try{boardCache.set(day,JSON.parse(await fs.readFile(resolve(base,"scoreboards",day+".json"),"utf8")).boards)}catch{boardCache.set(day,{})}}return boardCache.get(day)[comp]}
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost"),m=/^\/(baseline|candidate)\/(.*)$/.exec(u.pathname);if(!m)throw Error("path");let file=decodeURIComponent(m[2])||"index.html",root=/^(?:scoreboards\/\d{8}\.json|fixtures\.json|egypt-fixtures\.json|tv\.json|logos\/mirror-index\.json)$/.test(file)?base:roots[m[1]],p=resolve(root,file);if(!p.startsWith(root+sep))throw Error("path");if((await fs.stat(p)).isDirectory())p=resolve(p,"index.html");const b=await fs.readFile(p);const ct=mime[extname(p)]||"application/octet-stream";const gz=/^(?:application\/(?:javascript|json)|text\/(?:css|html))/.test(ct)&&/\bgzip\b/.test(String(req.headers["accept-encoding"]||""));if(gz){let z=gzCache.get(p);if(!z){z=zlib.gzipSync(b,{level:6});gzCache.set(p,z)}res.writeHead(200,{"Content-Type":ct,"Content-Encoding":"gzip","Cache-Control":"no-store"});res.end(z)}else{res.writeHead(200,{"Content-Type":ct,"Cache-Control":"no-store"});res.end(b)}}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(8770,"127.0.0.1",r));const browser=await chromium.launch(),results=[],date=new Date("2026-11-30T18:40:00Z");
const own=u=>u.hostname==="127.0.0.1";const json=body=>({json:body,headers:{"Access-Control-Allow-Origin":"*","Content-Type":"application/json"}});
async function run(version,trial,network){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:"Africa/Cairo",serviceWorkers:"block"});const page=await ctx.newPage();await page.clock.setFixedTime(date);
 let requests=0,external=0,images=0,boards=0,bytes=0,errors=[],requestURLs=new Map(),bytesByType={},todayKeys=[],historyKeys=[];page.on("request",r=>{requests++;if(!own(new URL(r.url())))external++;if(r.resourceType()==="image")images++});page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>{window.__perf={long:0,longMs:0,mutations:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__perf.long++;window.__perf.longMs+=e.duration}}).observe({type:"longtask",buffered:true})}catch{};document.addEventListener("DOMContentLoaded",()=>{const host=document.querySelector("#leagueBlocks");if(host)new MutationObserver(()=>window.__perf.mutations++).observe(host,{childList:true})})});
 await page.route("**/*",async route=>{const u=new URL(route.request().url());if(own(u))return route.continue();
 const m=/\/soccer\/([a-z0-9.]+)\/scoreboard$/.exec(u.pathname)||/^\/scoreboard\/([a-z0-9.]+)$/.exec(u.pathname);
 if(m){boards++;await delay(network.latency);const b=await board(u.searchParams.get("dates"),m[1]);if(!b)return route.fulfill({status:503,...json({})});return route.fulfill(json({...b,ksFetchedAt:date.getTime(),ksStale:false,ksCacheMs:10000}))}
 if(route.request().resourceType()==="image"){let key=u.href;if(u.pathname==="/combiner/i"&&u.searchParams.get("img"))key=u.origin+u.searchParams.get("img");const local=idx.urls[key];if(local){await delay(network.latency);return route.fulfill({body:await fs.readFile(resolve(base,local)),contentType:mime[extname(local)],headers:{"Access-Control-Allow-Origin":"*"}})}}
 return route.fulfill({status:503,...json({})});
 });
 const cdp=await ctx.newCDPSession(page);await cdp.send("Network.enable");cdp.on("Network.requestWillBeSent",x=>requestURLs.set(x.requestId,{url:x.request.url,type:x.type}));cdp.on("Network.loadingFinished",x=>{bytes+=x.encodedDataLength;const info=requestURLs.get(x.requestId)||{},kind=info.type==="Image"?"images":/scoreboards\//.test(info.url||"")?"snapshots":info.type==="Script"?"scripts":"other";bytesByType[kind]=(bytesByType[kind]||0)+x.encodedDataLength});await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:network.latency,downloadThroughput:network.down*1000/8,uploadThroughput:network.up*1000/8});
 const begin=Date.now();let first=null,logos=null,settled=null,rows=0,history=null,historyRows=0;
 try{await page.goto("http://127.0.0.1:8770/"+version+"/",{waitUntil:"domcontentloaded",timeout:45000});
 await page.locator(".match-row").first().waitFor({timeout:45000});first=Date.now()-begin;
 const imageReady=page.waitForFunction(()=>{const row=document.querySelector(".match-row");const a=[...row?.querySelectorAll(".team img")||[]];return a.length===2&&a.every(i=>i.complete&&i.naturalWidth>0&&!/unknown|placeholder|default-team-logo/i.test(i.src))},null,{timeout:15000}).then(()=>{logos=Date.now()-begin}).catch(()=>{});
 await page.waitForFunction(()=>{const s=document.querySelector("#dataStatus")?.textContent||"";return s&&!/بنحمّل|بنحمل|جارى|جاري/.test(s)&&document.querySelectorAll(".match-row").length>0},null,{timeout:50000}).then(()=>{settled=Date.now()-begin}).catch(()=>{});
 await imageReady;rows=await page.locator(".match-row").count();await page.waitForFunction(()=>{const s=document.querySelector("#dataStatus")?.textContent||"";return s.includes("آخر تحديث")},null,{timeout:50000}).catch(()=>{});todayKeys=await page.locator(".match-row").evaluateAll(rs=>rs.map(r=>[...r.querySelectorAll(".team")].map(t=>t.textContent.trim()).join("|")).sort());
 const selected=page.locator("#dayStrip [aria-current=date]");const offset=await selected.evaluate(e=>Array.from(e.parentElement.children).indexOf(e));const t=Date.now();await page.locator("#dayStrip .day").nth(offset-1).evaluate(e=>e.click());
 await page.waitForFunction(()=>{const s=document.querySelector("#dataStatus")?.textContent||"";return s&&!/بنحمّل|بنحمل|جارى|جاري/.test(s)&&document.querySelectorAll(".match-row").length>0},null,{timeout:50000});history=Date.now()-t;await page.waitForFunction(()=>{const s=document.querySelector("#dataStatus")?.textContent||"";return s.includes("آخر تحديث")},null,{timeout:50000}).catch(()=>{});historyRows=await page.locator(".match-row").count();historyKeys=await page.locator(".match-row").evaluateAll(rs=>rs.map(r=>[...r.querySelectorAll(".team")].map(t=>t.textContent.trim()).join("|")).sort());
 }catch(e){errors.push(String(e.message).slice(0,300))}
 const perf=await page.evaluate(()=>window.__perf||{}).catch(()=>({}));const out={version,trial,network:network.name,firstRowMs:first,firstLogosMs:logos,completeMs:settled,rows,previousDayMs:history,previousDayRows:historyRows,requests,externalRequests:external,boardRequests:boards,imageRequests:images,encodedBytes:bytes,bytesByType,todayKeys,historyKeys,...perf,errors};results.push(out);console.log("PERF SAMPLE",JSON.stringify(out));await fs.writeFile("performance-baseline.json",JSON.stringify({conditions:"same archived match data; simulated source responses, not live origin latency; current layout and feature differences retained",baseline:"65fb02c470eff7bf65f1bb44e4f16c0b5d4c8fb4",results},null,2));await ctx.close();
}
try{
 for(const net of [{name:"mobile-1.5Mbps",latency:150,down:1500,up:750},{name:"wifi-20Mbps",latency:35,down:20000,up:5000}])
  for(let trial=1;trial<=3;trial++)for(const version of (trial%2?["baseline","candidate"]:["candidate","baseline"]))await run(version,trial,net);
 const median=a=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.ceil((b.length-1)/2)])/2:null};
 const summary={};
 for(const net of ["mobile-1.5Mbps","wifi-20Mbps"])for(const v of Object.keys(roots)){
  const a=results.filter(x=>x.network===net&&x.version===v);
  summary[net+"/"+v]=Object.fromEntries(["firstRowMs","firstLogosMs","completeMs","previousDayMs","rows","previousDayRows","requests","externalRequests","boardRequests","imageRequests","encodedBytes","longMs","mutations"].map(k=>[k,median(a.map(x=>x[k]))]));
 }
 console.log("INTEGRATED_PERF_COMPARISON",JSON.stringify(summary));
 await fs.writeFile("performance-baseline.json",JSON.stringify({conditions:"identical archived data, simulated upstream responses, gzip, 3 independent cold trials per variant per network, Chromium emulated mobile",baseline:"65fb02c470eff7bf65f1bb44e4f16c0b5d4c8fb4",results,summary},null,2));
 assert.ok(results.every(x=>!x.errors.length&&Number.isFinite(x.firstRowMs)&&Number.isFinite(x.firstLogosMs)&&Number.isFinite(x.completeMs)&&Number.isFinite(x.previousDayMs)),"all trials must finish");
 for(const c of results.filter(x=>x.version==="candidate")){
  const r=results.find(x=>x.network===c.network&&x.trial===c.trial&&x.version==="baseline");
  assert.deepEqual(c.todayKeys,r.todayKeys,"current-day identity parity");
  assert.deepEqual(c.historyKeys,r.historyKeys,"historical identity parity");
 }
 const b=summary["mobile-1.5Mbps/baseline"],c=summary["mobile-1.5Mbps/candidate"];
 console.log("INTEGRATED_PERF_GATE",JSON.stringify({matchesPreserved:true,firstRowChangePct:Math.round(100*(c.firstRowMs/b.firstRowMs-1)),logosChangePct:Math.round(100*(c.firstLogosMs/b.firstLogosMs-1)),previousDayChangePct:Math.round(100*(c.previousDayMs/b.previousDayMs-1)),bytesChangePct:Math.round(100*(c.encodedBytes/b.encodedBytes-1)),releaseEligible:false,scope:"simulated sources, not actual device or live origin"}));
 assert.ok(c.firstRowMs<=b.firstRowMs*1.05&&c.firstLogosMs<=b.firstLogosMs*1.10,"mobile first paint or logos regression");
}finally{await browser.close();await new Promise(r=>server.close(r))}
