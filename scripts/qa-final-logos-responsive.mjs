import fs from 'node:fs';
import path from 'node:path';
import {chromium,webkit} from 'playwright';
const out='qa-final-results';fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8766/';
const index=JSON.parse(fs.readFileSync('logos/mirror-index.json','utf8'));
const files=[...new Set([...index.files,...Object.values(index.urls)])];
const missing=files.filter(p=>!fs.existsSync(p)||!fs.statSync(p).isFile()||fs.statSync(p).size===0);
const result={logos:{indexed:files.length,missing},screens:[],findings:[]};
const configs=[['small-android',chromium,320,640,true],['mobile',chromium,390,844,true],['tablet',chromium,768,1024,false],['desktop',chromium,1440,900,false],['ios-webkit',webkit,390,844,true]];
for(const [name,engine,width,height,mobile] of configs){
 const browser=await engine.launch();
 try{
 const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,timezoneId:'Africa/Cairo',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e.message)));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.KS_LIVE,{timeout:15000});
 const views=['scores','news','highlights','predict','more','leagues','lockers'];
 for(const theme of ['dark','light']){
  if(await page.locator('html').getAttribute('data-theme')!==theme){
   await page.locator('#themeBtn').click();await page.waitForTimeout(200);
  }
  for(const view of views){
   try{
    await page.evaluate(v=>{location.hash='#/'+v},view);
    await page.locator('#view-'+view).waitFor({state:'visible',timeout:6000});
    await page.waitForTimeout(350);
    const s=await page.evaluate(v=>{
     const e=document.getElementById('view-'+v);
     const imgs=[...e.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().width&&i.getBoundingClientRect().height);
     return {theme:document.documentElement.dataset.theme,viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,viewWidth:e.clientWidth,viewScrollWidth:e.scrollWidth,visibleImages:imgs.length,brokenLocal:imgs.filter(i=>i.complete&&!i.naturalWidth&&i.src.startsWith(location.origin+'/')).map(i=>i.getAttribute('src')).slice(0,50)};
    },view);
    const row={device:name,view,requestedTheme:theme,...s};result.screens.push(row);
    if(s.documentWidth>s.viewport+2||s.viewScrollWidth>s.viewWidth+2)result.findings.push({type:'overflow',...row});
    if(s.theme!==theme)result.findings.push({type:'theme-mismatch',...row});
    if(s.brokenLocal.length)result.findings.push({type:'broken-local-image',...row});
    await page.screenshot({path:out+'/'+name+'-'+theme+'-'+view+'.png',animations:'disabled',timeout:8000});
   }catch(e){result.findings.push({type:'view-check',device:name,theme,view,error:String(e.message).slice(0,350)});}
  }
 }
 for(const route of ['login/','about/','privacy/','terms/','admin/']){
  try{
   const r=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:12000});
   const row=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,title:document.title}));
   const x={device:name,route,status:r?.status(),...row};result.screens.push(x);
   if(r?.status()!==200||row.documentWidth>row.viewport+2)result.findings.push({type:'standalone',...x});
   await page.screenshot({path:out+'/'+name+'-'+route.replace('/','')+'.png',animations:'disabled',timeout:8000});
  }catch(e){result.findings.push({type:'standalone-check',device:name,route,error:String(e.message).slice(0,350)});}
 }
 if(errors.length)result.findings.push({type:'pageerrors',device:name,errors:[...new Set(errors)].slice(0,25)});
 await ctx.close();
 }catch(e){result.findings.push({type:'browser-check',device:name,error:String(e.message).slice(0,350)});}
 finally{await browser.close();}
}
fs.writeFileSync(out+'/report.json',JSON.stringify(result,null,2));
console.log('FINAL_QA_RESULT',JSON.stringify({logos:result.logos,screens:result.screens.length,findings:result.findings}));
if(missing.length||result.findings.length)process.exitCode=1;
