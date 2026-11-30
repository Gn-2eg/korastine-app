import { chromium, webkit, devices } from "playwright";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import assert from "node:assert/strict";
const root=process.cwd(), prefix="/korastine-app/";
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".webmanifest":"application/manifest+json"};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost");if(!u.pathname.startsWith(prefix)){res.writeHead(404);res.end();return}let p=resolve(root,decodeURIComponent(u.pathname.slice(prefix.length))||"index.html");if(!p.startsWith(root+sep))throw Error("path");if((await stat(p)).isDirectory())p=resolve(p,"index.html");res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"});res.end(await readFile(p));}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(8765,"127.0.0.1",r));
const url="http://127.0.0.1:8765"+prefix;
// The mock browser and fixture use the same instant, independent of runner TZ and midnight.
const date=new Date("2026-11-29T10:00:00.000Z");
const events=[{id:"qa-live",date:date.toISOString(),status:{type:{state:"in",name:"STATUS_IN_PROGRESS",shortDetail:"45+1'"},displayClock:"45+1'"},competitions:[{competitors:[{homeAway:"home",team:{id:"1",displayName:"Arsenal"},score:"1"},{homeAway:"away",team:{id:"2",displayName:"Chelsea"},score:"0"}],details:[{id:"qa-goal-1",scoringPlay:true,team:{id:"1"}}]}]},{id:"qa-final",date:date.toISOString(),status:{type:{state:"post",name:"STATUS_FULL_TIME",shortDetail:"FT"}},competitions:[{competitors:[{homeAway:"home",team:{id:"3",displayName:"Liverpool"},score:"2"},{homeAway:"away",team:{id:"4",displayName:"Everton"},score:"0"}],details:[]}]}];
try {
for(const [name,engine,opts] of [["chromium",chromium,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],["webkit",webkit,devices["iPhone 13"]]]){
  const browser=await engine.launch({headless:true});
  try{
    const context=await browser.newContext({...opts,timezoneId:"Africa/Cairo",serviceWorkers:"block"});
    const page=await context.newPage(),errors=[],violations=[];
    page.on("pageerror",e=>errors.push(e.stack||e.message));
    await page.clock.setFixedTime(date);
    await page.addInitScript(()=>{window.__qaCsp=[];document.addEventListener("securitypolicyviolation",e=>window.__qaCsp.push({directive:e.effectiveDirective,blocked:e.blockedURI}));});
    await page.route("**/*",async route=>{const u=new URL(route.request().url());if(/\/provider-data\/uefa\.nations\.[abcd]\.json$/.test(u.pathname)){const level=u.pathname.match(/\.([abcd])\.json$/)[1];return route.fulfill({json:{source:"FotMob",providerId:9806+"abcd".indexOf(level),competition:"uefa.nations."+level,season:"2026/2027",at:date.getTime(),ratings:[{name:"QA Division "+level.toUpperCase(),team:"QA Team",value:7.82}],stats:[],history:[]}})}if(u.pathname.endsWith("/provider-data/h2h.eng.1.json"))return route.fulfill({json:{source:"FotMob",version:1,competition:"eng.1",at:date.getTime(),teams:{"1":["Arsenal"],"2":["Chelsea"],"3":["Liverpool"],"4":["Everton"]},matches:[["100",date.getTime()-86400000,"4","3",1,2,"eng.1"],["101",date.getTime()-172800000,"3","4",0,0,"eng.1"],["102",date.getTime(),"3","4",8,0,"eng.1"],["103",date.getTime()-86400000,"1","2",4,0,"eng.1"]]}});if(u.pathname.endsWith("/provider-data/matches.eng.1.json"))return route.fulfill({json:{source:"FotMob",competition:"eng.1",matches:[{competition:"eng.1",date:date.getTime(),home:"Liverpool",away:"Everton",hs:2,as:0,homePlayers:[{name:"QA Match Rating",rating:8.4,starter:true}],awayPlayers:[{name:"QA Away Rating",rating:7.1,starter:false}]}]}});if(u.pathname.endsWith("/provider-data/egy.json"))return route.fulfill({json:{source:"FotMob",providerId:519,competition:"egy",season:"2026/2027",at:date.getTime(),ratings:[{name:"QA Rating",team:"QA Team",value:7.82}],stats:[{label:"QA Stat",team:"QA Team",value:0}],history:[{season:"2025/2026",winner:"QA Champion"}],availableSeasons:["2026/2027"],hasTotw:true}});if(u.pathname.endsWith("/egypt-fixtures.json")){try{const data=JSON.parse(await readFile(resolve(root,"egypt-fixtures.json"),"utf8"));for(const cp of Object.values(data.competitions))cp.at=date.getTime();return route.fulfill({json:data})}catch{return route.fulfill({status:404,json:{}})}}if(u.hostname==="127.0.0.1")return route.continue();if(u.pathname.includes("/scoreboard"))return route.fulfill({json:{events:u.pathname.includes("/eng.1/")?events:[],leagues:[]}});if(u.pathname.includes("/summary"))return route.fulfill({json:{header:{competitions:[{competitors:[{homeAway:"home",team:{id:"3"},score:"2"},{homeAway:"away",team:{id:"4"},score:"0"}]}]},keyEvents:[],boxscore:{teams:[]}}});if(route.request().resourceType()==="image"||route.request().resourceType()==="font"||route.request().resourceType()==="stylesheet")return route.abort();return route.fulfill({json:{matches:[],items:[],leagues:{}}});});
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.KS_LIVE&&window.KSGoalUpdate&&document.documentElement.classList.contains("cssready"));
    try { await page.locator(".match-row.is-live .ks-live-minute").first().waitFor({timeout:30000}); }
    catch(e){console.log("LIVE DIAGNOSTICS",name,await page.evaluate(()=>({date:new Date().toString(),status:document.querySelector("#dataStatus")?.textContent,rows:document.querySelectorAll(".match-row").length,live:document.querySelectorAll(".match-row.is-live").length,day:document.querySelector("#dayStrip")?.textContent})),errors);throw e;}
    assert.equal(await page.locator("#dayStrip .day").count(),61);
    assert.equal(await page.locator("#dayStrip .day").first().getAttribute("data-offset"),"-30");
    assert.equal(await page.locator("#dayStrip .day").last().getAttribute("data-offset"),"30");
    const clock=page.locator(".match-row.is-live .ks-live-clock").first();
    assert.equal(await clock.locator(".ks-live-main").textContent(),"45");
    assert.equal(await clock.locator(".ks-live-extra").textContent(),"+1′");
    assert.equal(await clock.getAttribute("dir"),"ltr");
    // Partial calendar loads and TV metadata can replace the card between two locator calls.
    // Read both rectangles from the same attached DOM node after the calendar settles.
    await page.waitForFunction(()=>{
      const status=document.querySelector("#dataStatus")?.textContent||"";
      const clock=document.querySelector(".match-row.is-live .ks-live-clock");
      const main=clock?.querySelector(".ks-live-main"),extra=clock?.querySelector(".ks-live-extra");
      return !status.includes("بنحمّل")&&!!main&&!!extra&&main.getClientRects().length>0&&extra.getClientRects().length>0;
    },null,{timeout:30000});
    const geometry=await clock.evaluate(el=>{
      const main=el.querySelector(".ks-live-main"),extra=el.querySelector(".ks-live-extra");
      if(!main||!extra)return null;
      const a=main.getBoundingClientRect(),b=extra.getBoundingClientRect();
      return {mainBox:{x:a.x,y:a.y,width:a.width,height:a.height},extraBox:{x:b.x,y:b.y,width:b.width,height:b.height},direction:getComputedStyle(el).direction,mainText:main.textContent,extraText:extra.textContent};
    });
    assert.ok(geometry,name+" missing live clock geometry");
    const {mainBox,extraBox}=geometry;
    assert.ok(mainBox.width>0&&mainBox.height>0&&extraBox.width>0&&extraBox.height>0,name+" hidden live clock "+JSON.stringify(geometry));
    assert.equal(geometry.direction,"ltr");assert.equal(geometry.mainText,"45");assert.equal(geometry.extraText,"+1′");
    assert.ok(extraBox.x>=mainBox.x+mainBox.width-2,"added time must appear to the right of the minute "+JSON.stringify(geometry));
    assert.ok(Math.abs(extraBox.y-mainBox.y)<20,"added time should not wrap to a new line "+JSON.stringify(geometry));
    console.log("LIVE CLOCK GEOMETRY PASS",name);
    await page.locator('#dayStrip [data-offset="-30"]').evaluate(b=>b.click());
    assert.equal(await page.locator("#dayStrip [aria-current=date]").getAttribute("data-offset"),"-30");
    assert.equal(await page.locator(".match-row.is-live").count(),0,"old matches must clear immediately");
    await page.locator('#dayStrip [data-offset="30"]').evaluate(b=>b.click());
    assert.equal(await page.locator("#dayStrip [aria-current=date]").getAttribute("data-offset"),"30");
    await page.locator('#dayStrip [data-offset="0"]').evaluate(b=>b.click());
    await page.locator(".match-row.is-live .ks-live-minute").first().waitFor({timeout:30000});
    assert.equal(await page.locator("#dayStrip [aria-current=date]").getAttribute("data-offset"),"0");
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#dayStrip [aria-current=date]").getAttribute("data-offset"),"0");
    for(const section of (await page.locator('nav.tabbar [data-nav="leagues"]').count() ? ["predict","highlights","leagues","more","scores"] : ["predict","lockers","highlights","scores"])){
      await page.locator('nav.tabbar [data-nav="'+section+'"]').click();
      await page.locator("#view-"+section).waitFor({state:"visible"});
      await page.waitForTimeout(300);
      const dims=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth}));
      assert.ok(dims.w<=dims.v+2,name+" overflow "+section+" "+JSON.stringify(dims));
    }
    if(await page.locator('nav.tabbar [data-nav="leagues"]').count()){
      const row=page.locator(".match-wrap").first();
      await row.locator(".more-btn").click();
      await row.locator(".mc-tab").first().waitFor({timeout:12000});
      assert.deepEqual(await row.locator(".mc-tab").allTextContents(),["التشكيلة","الأحداث","الإحصائيات","تقييم اللاعبين"]);
      assert.equal(await row.locator(".mc-score").count(),0,"no repeated score in match card");
      await row.locator(".mc-tab").first().click();
      await page.locator(".mc-ov").waitFor({state:"visible"});
      assert.equal(await page.locator(".mc-ov .mc-tab").count(),5);
      await page.locator(".mc-ov #mc-tab-stats").click();
      assert.equal(await page.locator(".mc-ov #mc-tab-stats").getAttribute("aria-selected"),"true");
      await page.locator(".mc-ov .mc-back").click();
      await page.locator(".mc-ov").waitFor({state:"hidden"});
      await page.evaluate(d=>window.KSMC.open({comp:"eng.1",status:"ft",date:d,home:"Liverpool",away:"Everton",hs:2,as:0,eid:"qa-final"},{},"ratings"),date.getTime());await page.locator("#mc-panel-ratings").getByText("QA Match Rating",{exact:true}).waitFor();assert.ok(!/fotmob/i.test(await page.locator("#mc-panel-ratings").innerText()));assert.equal(await page.locator("#mc-panel-ratings").getByText("8.4",{exact:true}).count(),1);await page.locator(".mc-ov .mc-back").click();
      await page.locator('nav.tabbar [data-nav="highlights"]').click();
      await page.locator("#hlRoot .hl-links").first().waitFor({timeout:15000});
      assert.equal(await page.locator("#hlRoot .mc-root").count(),0,"highlights-only page");
      await page.locator('nav.tabbar [data-nav="leagues"]').click();
      if(await page.locator("#leaguesRoot .league-category").count()){
        assert.deepEqual(await page.locator("#leaguesRoot .league-category > h3").allTextContents(),["الدوريات المحلية","البطولات القارية للأندية","الكؤوس المحلية","بطولات المنتخبات","التصفيات الدولية","المباريات الودية"]);
        const actual=await page.locator("#leaguesRoot .fx-row").evaluateAll(nodes=>nodes.map(n=>n.dataset.comp));
        assert.deepEqual(actual,["egy","eng.1","esp.1","ita.1","ger.1","fra.1","ksa.1","tur.1","uae","usa.1","uefa.champions","caf.champions","caf.confed","uefa.europa","uefa.europa.conf","afc.champions","caf.supercup","egycup","egysuper","egylc","eng.fa","esp.copa_del_rey","ita.coppa_italia","eng.league_cup","ksa.kings.cup","fifa.world","caf.nations","uefa.euro","arab.cup","conmebol.america","afc.asian.cup","uefa.nations","fifa.worldq.caf","fifa.worldq.uefa","fifa.worldq.afc","fifa.worldq.conmebol","fifa.friendly"]);
        assert.equal(new Set(actual).size,actual.length);
      }
      await page.locator("#leaguesRoot .fx-row").first().click();
      await page.locator("#ksDash").waitFor({state:"visible"});
      if(await page.locator("#ksDash [data-comp-tab=matches]").count()){
        assert.equal(await page.locator("#ksDash .dash-comp-tabs .dash-tab").count(),9);
        for(const tab of ["matches","highlights","teams","stats","scorers","assists","ratings","history","table"]){await page.locator("#ksDash [data-comp-tab="+tab+"]").click();assert.equal(await page.locator("#ksDash [data-comp-tab="+tab+"]").getAttribute("aria-pressed"),"true");assert.ok(await page.locator("#ksDash .dash-body").count());const dim=await page.locator("#ksDash .dash").evaluate(e=>({w:e.scrollWidth,v:e.clientWidth}));assert.ok(dim.w<=dim.v+2,"competition center overflow "+tab);}
      }
      if(await page.locator("#ksDash [data-comp-tab=ratings]").count()){await page.locator("#ksDash [data-comp-tab=ratings]").click();await page.locator("#ksDash .dash-provider").getByText("7.82",{exact:true}).waitFor();assert.ok(!/fotmob/i.test(await page.locator("#ksDash .dash-provider").innerText()));await page.locator("#ksDash [data-comp-tab=history]").click();await page.locator("#ksDash .dash-provider").getByText("QA Champion",{exact:true}).waitFor();}
      await page.locator("#ksDash .dash-x").click();
      await page.locator("#leaguesRoot [data-comp=\"uefa.nations\"]").click();await page.locator("#ksDash [data-comp-tab=ratings]").click();await page.getByText("QA Division D",{exact:false}).waitFor();assert.equal(await page.locator("#ksDash .dash-provider-division").count(),4);await page.locator("#ksDash .dash-x").click();
      await page.locator('nav.tabbar [data-nav="scores"]').click();
    }
    // Old saved favorites must render the current approved logo without deleting selections.
    await page.evaluate(()=>localStorage.setItem("ks_favs",JSON.stringify([{k:"الاهلي",n:"الأهلي",l:"https://old.example/old.png",a:["الاهلي"]}])));
    await page.locator("#favBtn").click();
    const ahly=page.locator("#favSheet .fav-row.on img[src='logos/alahly-v3.png']").first();
    await ahly.waitFor({state:"visible"});
    assert.ok(await ahly.evaluate(im=>im.decode().then(()=>im.naturalWidth>0)));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("ks_favs")).length),1);
    await page.locator("#favSheet .fav-x").click();
    assert.ok(await page.evaluate(async()=>{const im=new Image();im.src=window.KS_LIVE.compLogo("egy");await im.decode();return im.naturalWidth>0&&im.naturalHeight>0;}));
    // New locally stored white badges are detected without a hard-coded filename.
    await page.route("**/lg/qa-new-white.webp",route=>route.fulfill({path:"lg/1-eng.1.webp",contentType:"image/webp"}));
    await page.evaluate(async()=>{const box=document.createElement("div");box.id="qa-theme-logos";document.body.appendChild(box);for(const comp of ["eng.1","fra.1","uefa.champions","egy","esp.1","uefa.europa","uefa.europa.conf","caf.nations","new-white"]){const im=document.createElement("img");im.src=comp==="new-white"?"lg/qa-new-white.webp":window.KS_LIVE.compLogo(comp);im.dataset.comp=comp;box.appendChild(im);await im.decode();if(!im.naturalWidth)throw Error("missing badge "+comp)}});
    await page.waitForFunction(()=>document.querySelector('#qa-theme-logos [data-comp="new-white"]').getAttribute("data-ks-league-contrast")==="mono");
    const filters=()=>page.locator("#qa-theme-logos img").evaluateAll(ims=>ims.map(im=>getComputedStyle(im).filter));
    const originalFilters=await filters();
    assert.deepEqual(originalFilters,Array(9).fill("none"),"dark mode retains original artwork");
    await page.locator("#themeBtn").click();
    assert.equal(await page.locator("html").getAttribute("data-theme"),"light");
    const lightFilters=await filters();
    assert.deepEqual(lightFilters.slice(0,5),["brightness(0)","brightness(0)","brightness(0)","none","none"]);
    assert.ok(lightFilters.slice(5,8).every(f=>f.startsWith("drop-shadow(")),"mixed badges keep colors with contrast");
    assert.equal(lightFilters[8],"brightness(0)","new white league asset automatically darkens");
    await page.locator("#themeBtn").click();
    assert.deepEqual(await filters(),originalFilters,"theme switch restores original logos");
    await page.locator("#qa-theme-logos").evaluate(el=>el.remove());
    console.log("THEME LOGO PASS",name,"automatic white badge detection; mixed and colored logos preserved");
    if(process.env.KS_QA_EGYPT==="1"){
      for(const [offset,comp,count] of [[2,"egylc",2],[23,"egy",4],[24,"egy",3],[25,"egy",3]]){
        await page.locator('#dayStrip [data-offset="'+offset+'"]').evaluate(b=>b.click());
        const matches=page.locator('#leagueBlocks .match-row[data-comp="'+comp+'"]');
        await matches.first().waitFor({timeout:40000});
        await page.waitForFunction(({comp,count})=>document.querySelectorAll('#leagueBlocks .match-row[data-comp="'+comp+'"]').length===count,{comp,count});
        assert.equal(await page.locator("#dayStrip [aria-current=date]").getAttribute("data-offset"),String(offset));
        console.log("EGYPT BROWSER PASS",name,offset,comp,count);
      }
      await page.locator('#dayStrip [data-offset="0"]').evaluate(b=>b.click());
    }
    const seo=await page.evaluate(async()=>{const icons=[...document.querySelectorAll('link[rel="icon"]')];const im=new Image();im.src=icons[0].href;await im.decode();const cv=document.createElement("canvas");cv.width=im.naturalWidth;cv.height=im.naturalHeight;const ctx=cv.getContext("2d");ctx.drawImage(im,0,0);return {count:icons.length,width:im.naturalWidth,height:im.naturalHeight,alpha:ctx.getImageData(0,0,1,1).data[3],schema:JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)}});assert.equal(seo.count,1);assert.equal(seo.width,192);assert.equal(seo.height,192);assert.equal(seo.alpha,0);assert.equal(seo.schema["@graph"][0].name,"كورهسطين");assert.equal(seo.schema["@graph"][0].url,"https://korastine.de5.net/");console.log("SEARCH IDENTITY PASS",name);
    await page.evaluate(d=>window.KSMC.open({comp:"eng.1",status:"ft",date:d,home:"Liverpool",away:"Everton",hs:2,as:0,eid:"qa-final"},{}, "h2h"),date.getTime());
    await page.locator("#mc-panel-h2h .mc-h2h-result").first().waitFor();assert.equal(await page.locator("#mc-panel-h2h .mc-h2h-result").count(),2);assert.deepEqual(await page.locator("#mc-panel-h2h .mc-h2h-summary strong").allTextContents(),["١","١","٠"]);assert.equal(await page.locator("#mc-tab-h2h").getAttribute("aria-selected"),"true");
    assert.equal(await page.locator("#mc-panel-h2h .mc-h2h-score").first().textContent(),"1 – 2");const h2hDims=await page.evaluate(()=>({w:document.querySelector(".mc-ov").scrollWidth,v:innerWidth}));assert.ok(h2hDims.w<=h2hDims.v+2);await page.locator(".mc-ov .mc-back").click();console.log("H2H BROWSER PASS",name);
    if(process.env.KS_QA_H2H_REAL==="1"){
      await page.locator('#dayStrip [data-offset="1"]').evaluate(b=>b.click());
      const realRow=page.locator('.match-wrap').filter({has:page.locator('.match-row[data-comp="tur.1"]')}).filter({hasText:/طرابزون|Trabzonspor/}).first();
      await realRow.waitFor({timeout:40000});
      await realRow.locator(".more-btn").click();
      await realRow.locator(".mc-tab").first().waitFor({timeout:12000});
      await realRow.locator(".mc-tab").first().click();
      await page.locator("#mc-tab-h2h").click();
      await page.locator("#mc-panel-h2h .mc-h2h-result").first().waitFor({timeout:15000});
      assert.ok([4,5].includes(await page.locator("#mc-panel-h2h .mc-h2h-result").count()));
      await page.locator(".mc-ov .mc-back").click();console.log("TRABZON REAL CARD H2H PASS",name);
    }
    // Actual chart renderer: mocked deterministic event log and explicit no-data state.
    await page.route("**/provider-data/momentum.eng.1.json",route=>route.fulfill({json:{version:1,competition:"eng.1",matches:[{id:"qa-native",date:date.getTime(),at:date.getTime(),home:"Liverpool",away:"Everton",homeId:"3",awayId:"4",status:"ft",points:[[0,0],[1,40],[3,-30],[45.5,22],[90,-60]]}]}}));
    await page.evaluate(d=>window.KSMC.open({comp:"eng.1",status:"ft",date:d,home:"Liverpool",away:"Everton",hs:2,as:0,eid:"qa-final",homeId:"3",awayId:"4"},{}, "stats"),date.getTime());
    await page.locator(".mc-momentum-chart").waitFor();assert.equal(await page.locator(".mc-momentum-bar.home").count(),2);assert.equal(await page.locator(".mc-momentum-bar.away").count(),2);assert.ok(await page.locator(".mc-momentum-chart").evaluate(e=>e.getBoundingClientRect().width<=innerWidth));await page.locator(".mc-ov .mc-back").click();
    await page.evaluate(d=>window.KSMC.open({comp:"egy",status:"upcoming",date:d+86400000,home:"A",away:"B"},{}, "stats"),date.getTime());
    await page.locator(".mc-momentum").waitFor();assert.equal(await page.locator(".mc-momentum-chart").count(),0);await page.locator(".mc-ov .mc-back").click();console.log("MOMENTUM BROWSER PASS",name);
    const normal=await page.evaluate(()=>window.__qaCsp);
    assert.equal(normal.length,0,name+" normal CSP violations "+JSON.stringify(normal));
    // Harmless injected script in this disposable local page must be blocked by CSP.
    await page.evaluate(()=>{window.__qaInjected=false;const s=document.createElement("script");s.textContent="window.__qaInjected=true";document.body.appendChild(s);});
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>window.__qaInjected),false);
    assert.ok((await page.evaluate(()=>window.__qaCsp)).some(x=>x.directive.startsWith("script-src")));
    assert.deepEqual(errors,[],name+" uncaught exceptions");
    console.log("BROWSER PASS",name,"mobile navigation, live minute, theme, no horizontal overflow, CSP inline blocked");
    await context.close();
  }finally{await browser.close()}
}
}finally{server.close()}
